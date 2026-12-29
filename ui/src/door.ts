/** The one door between the screens and the outside: storage, files and the AIs. The Windows app stands behind it; in a browser, a stand-in for working on the screens. */
export type Ai = { id: string; name: string; tail: string; model: string; models: string[]; address?: string | null; off?: boolean };
export type Picture = { type: string; data: string };
/** A piece of an answer while it comes: an AI begins (its name), its thoughts, or the answer itself. */
export type Piece = { kind: "begin" | "think" | "text"; text: string };
export type Door = {
  load(): Promise<Record<string, string>>;
  save(args: { set: Record<string, string>; del: string[] }): Promise<void>;
  ais(): Promise<Ai[]>;
  /** Tries the key first and keeps it only if it works. With an id it changes that AI; without a key only its name. */
  addAi(args: { key: string; address?: string; id?: string; name?: string }): Promise<Ai[]>;
  setAi(args: { id: string; do: "first" | "delete" | "on" | "off" | "model"; model?: string }): Promise<Ai[]>;
  testAi(args: { id: string }): Promise<void>;
  /** Asks the first AI that answers. What comes back is JSON in the shape of the task. With watch, every piece is told to listen() before. */
  ask(args: { task: string; text: string; pictures?: Picture[]; watch?: boolean }): Promise<string>;
  stop(): Promise<void>;
  saveFile(args: { name: string; data: string; text?: boolean }): Promise<boolean>;
  savePdf(args: { name: string; width: number; height: number }): Promise<boolean>;
  wordText(args: { data: string }): Promise<string>;
  /** The sheet file that was opened with a double click, once. */
  opened(): Promise<string | null>;
  /** The number of a newer version, if there is one. */
  newVersion(): Promise<string | null>;
  /** Fetches that version; nothing else happens yet. */
  update(): Promise<void>;
  /** Saves, closes the app and opens the version that was fetched. */
  restart(): Promise<void>;
};

let hearing: ((p: Piece) => void) | null = null;
export const listen = (f: typeof hearing) => void (hearing = f);
let closing = () => Promise.resolve();
/** What has to be done before the window closes. */
export const beforeClosing = (f: () => Promise<void>) => void (closing = f);

type Host = {
  postMessage(m: unknown): void;
  addEventListener(t: "message", f: (e: { data: { id: number; value?: unknown; error?: string; piece?: Piece } }) => void): void;
};
const host = (globalThis as unknown as { chrome?: { webview?: Host } }).chrome?.webview;

function windows(host: Host): Door {
  const waiting = new Map<number, [(v: unknown) => void, (e: Error) => void]>();
  let next = 1;
  host.addEventListener("message", ({ data: { id, value, error, piece } }) => {
    if (piece) return hearing?.(piece);
    // the window is about to close
    // after a failed save nothing is said: the window then asks before it closes
    if (!id) return void closing().then(() => host.postMessage({ id: 0, name: "closed", args: null }), () => {});
    const w = waiting.get(id);
    waiting.delete(id);
    if (error != null) w?.[1](new Error(error));
    else w?.[0](value);
  });
  return new Proxy({} as Door, {
    get: (_, name: string) => (args?: unknown) =>
      new Promise((yes, no) => {
        waiting.set(next, [yes, no]);
        host.postMessage({ id: next++, name, args: args ?? null });
      }),
  });
}

/** Only for working on the screens in a browser: this browser's storage, and an AI that always says the same. */
function browser(): Door {
  const K = "solvebook:",
    list = (): Ai[] => JSON.parse(localStorage.getItem(K + "ais") ?? "[]"),
    keep = (l: Ai[]) => (localStorage.setItem(K + "ais", JSON.stringify(l)), l),
    wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const download = (name: string, blob: Blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    return true;
  };
  let asked = 0;
  const SAY: Record<string, unknown> = {
    check: { state: "right", wrong_step: 0, say: "", shorter: null },
    hint: { say: "Look at the numbers you know. Which one is missing?" },
    solve: { steps: [{ kind: "formula", body: "x = \\frac{6}{4}", why: "Divide both sides by 4." }, { kind: "formula", body: "x = 1.5", why: "Work it out." }] }, // prettier-ignore
    problems: { problems: [1, 2, 3].map((i) => ({ name: `Missing side ${i}`, level: 2, steps: [{ kind: "text", body: `A right triangle has legs of ${3 * i} cm and ${4 * i} cm. How long is its third side?` }], end: `${5 * i}` })) }, // prettier-ignore
    making: { problems: [3, 6, 9].map((a, i) => ({ old: 0, name: `Missing side ${i + 1}`, level: Math.min(3, i + 1), end: `x = ${(a / 3) * 5}`, steps: [{ kind: "text", body: `A right triangle has legs of $${a}$ cm and $${(a / 3) * 4}$ cm. How long is its third side?`, shapes: [] }, i ? { kind: "formula", body: `x = \\sqrt{${a}^2 + ${(a / 3) * 4}^2}`, shapes: [] } : { kind: "figure", body: "", shapes: [{ type: "polygon", points: [1, 1, 1, 4, 5, 4], name: "" }, { type: "right_angle", points: [1, 4, 1, 1, 5, 4], name: "" }, { type: "label", points: [0.3, 2.6], name: "3 cm" }, { type: "label", points: [2.6, 4.7], name: "4 cm" }] }] })), say: "3 problems created: 1 easy, 1 medium, 1 hard." }, // prettier-ignore
    curriculum: { say: "Curriculum created: 2 of 5 weeks, 3 lessons. Weeks 3 to 5 are not written yet.", name: "Five weeks of fractions", groups: [["Week 1: What a fraction is", 0], ["Halves, quarters and more", 1], ["Which one is bigger?", 1], ["Week 2: Adding", 0], ["The same bottom number", 1]].map(([name, depth]) => ({ name, depth })) }, // prettier-ignore
  };
  return {
    load: async () =>
      Object.fromEntries(
        Object.keys(localStorage)
          .filter((k) => k.startsWith(K + "doc:"))
          .map((k) => [k.slice(K.length + 4), localStorage.getItem(k)!]),
      ),
    save: async ({ set, del }) => {
      for (const k in set) localStorage.setItem(K + "doc:" + k, set[k]);
      for (const k of del) localStorage.removeItem(K + "doc:" + k);
    },
    ais: async () => list(),
    addAi: async ({ key, address, id, name }) => {
      await wait(500);
      const was = list().find((x) => x.id == id);
      if (was && !key) return keep(list().map((x) => (x.id == id ? { ...x, name: name || x.name } : x)));
      if (key.length < 8) throw new Error("This key was not accepted. Did you copy all of it?");
      const l = list(),
        a: Ai = {
          id: id ?? String(Date.now()),
          name: name || (was?.name ?? "Test AI"),
          tail: key.slice(-4),
          model: "stand-in",
          models: ["stand-in"],
          address,
          off: was?.off,
        },
        i = l.findIndex((x) => x.id == id);
      if (i < 0) l.push(a);
      else l[i] = a;
      return keep(l);
    },
    setAi: async ({ id, do: what, model }) => {
      const l = list(),
        i = l.findIndex((x) => x.id == id);
      if (what == "delete") l.splice(i, 1);
      else if (what == "first") l.unshift(...l.splice(i, 1));
      else if (what == "on" || what == "off") l[i].off = what == "off";
      else l[i].model = model!;
      return keep(l);
    },
    testAi: () => wait(400).then(() => {}),
    ask: async ({ task, text, watch }) => {
      const a = structuredClone(SAY[task]) as { say: string; groups: { name: string; depth: number }[]; problems: object[] },
        id = ++asked;
      if (task == "curriculum" && text.endsWith("?")) a.say = "Halves can be seen: an apple cut into two equal parts.";
      else if (task == "curriculum" && text.includes("The curriculum now")) {
        a.say = "1 test added at the end.";
        a.groups.push({ name: "Week 3: A small test", depth: 0 });
      }
      if (task == "making" && text.endsWith("?")) Object.assign(a, { say: "The longest side lies across from the right angle.", problems: [] });
      else if (task == "making" && text.includes("The problems now")) {
        a.say = "Problem 2 made easier.";
        a.problems = a.problems.map((p, i) =>
          i == 1 ? { ...p, level: 1, name: "Missing side, small numbers" } : { old: i + 1, name: "", level: 0, end: "", steps: [] },
        );
      }
      const t = JSON.stringify(a);
      if (!watch) return wait(900).then(() => t);
      hearing?.({ kind: "begin", text: "Test AI" });
      const think = "The person wants something short. Halves and quarters come first, because they can be seen. Then comparing, then adding with the same bottom number. ".repeat(3); // prettier-ignore
      for (const [kind, all] of [
        ["think", think],
        ["text", t],
      ] as const)
        // prettier-ignore
        for (let i = 0; i < all.length; i += 6) {
          await wait(16);
          if (id != asked) throw new Error("STOPPED");
          hearing?.({ kind, text: all.slice(i, i + 6) });
        }
      return t;
    },
    stop: async () => void asked++,
    saveFile: async ({ name, data, text }) => download(name, new Blob([text ? data : Uint8Array.from(atob(data), (c) => c.charCodeAt(0))])),
    savePdf: async () => (window.print(), true),
    wordText: async () => "",
    opened: async () => null,
    newVersion: async () => null,
    update: async () => {},
    restart: async () => {},
  };
}
export const door: Door = host ? windows(host) : browser();
export const isBrowser = !host;
