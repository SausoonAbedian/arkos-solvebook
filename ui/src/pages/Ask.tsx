import { useRef, useState } from "react";
import { ask, stopped } from "../ask";
import { door, type Picture } from "../door";
import { Btn, Choice, Icon, Sign, Stat, useGo } from "../look/ui";
import { put, type Step } from "../model";
import { StepBox } from "../sheet/Steps";
import { change, db, newProblem, useDb } from "../store";
import { endOf, heard, tell as said, type Told } from "../words";
import { Back, Fact, Framed, Side } from "./Bank";
import { Level } from "./OneProblem";
import { Places } from "./Places";
import { LEVEL } from "../find";

type Found = { name: string; level: number; steps: Told[]; end: string };
type Card = { t: string; d: 1 | 2 | 3; steps: Step[]; end: string; no?: number };
const card = (f: Found): Card => ({
  t: f.name.trim() || "A problem",
  d: Math.min(3, Math.max(1, Math.round(f.level) || 2)) as 1 | 2 | 3,
  steps: f.steps.map((s) => heard(s)),
  end: f.end,
});
const problems = async (text: string, pictures: Picture[] = []) =>
  (await ask<{ problems: Found[] }>("problems", text, pictures)).problems.filter((p) => p.steps.length).map(card);

/** What AI made or found, to be looked at one by one. Only what is accepted goes into the bank. */
function Cards({ first, src, back, again }: { first: Card[]; src: string; back: () => void; again?: (c: Card) => Promise<Card[]> }) {
  useDb();
  const go = useGo(),
    [l, setL] = useState(first),
    [cur, setCur] = useState<number[]>([]),
    [own, setOwn] = useState<number[]>([]),
    [busy, setBusy] = useState(-1),
    [bad, setBad] = useState(""),
    n = l.filter((c) => c.no).length;
  const accept = (which: Card[]) =>
    change(() => {
      const no = new Map(which.map((c) => [c, newProblem({ t: c.t, d: c.d, src, steps: c.steps, end: endOf(c.end) }).no]));
      for (const x of no.values()) {
        for (const k of cur) put(db.curs, x, k);
        for (const k of own) put(db.groups, x, k);
      }
      setL(l.map((c) => (no.has(c) ? { ...c, no: no.get(c) } : c)));
    });
  const takeBack = (c: Card) =>
    change(() => {
      db.problems.delete(c.no!);
      const out = (g: typeof db.curs) => {
        g.l = g.l.filter((x) => x != c.no);
        g.kids.forEach(out);
      };
      out(db.curs);
      out(db.groups);
      setL(l.map((x) => (x == c ? { ...c, no: undefined } : x)));
    });
  const another = async (c: Card, i: number) => {
    setBusy(i);
    setBad("");
    try {
      const [x] = await again!(c);
      if (x) setL((l) => l.map((y) => (y == c ? x : y)));
    } catch (e) {
      if (!stopped(e)) setBad((e as Error).message);
    }
    setBusy(-1);
  };
  return (
    <Framed
      top={
        <>
          <Btn c="quiet bk" i="chevron-left" onClick={back}>
            Back
          </Btn>
          <span className="plate">Look at each one</span>
          <span className="rule" />
          <span className="chip">
            {n} of {l.length} in the bank
          </span>
        </>
      }
      side={
        <Side t="Arkos AI">
          <Stat c="on" t={`${l.length} ${l.length == 1 ? "problem" : "problems"} found`}>
            Only what you accept goes into the bank.
          </Stat>
          {bad && <p role="alert">{bad}</p>}
          <Places {...{ cur, own, setCur, setOwn }} />
          <div className="end2">
            {n < l.length ? (
              <Btn c="pri" i="check" onClick={() => accept(l.filter((c) => !c.no))}>
                {n ? "Accept the others" : l.length == 1 ? "Accept it" : `Accept all ${l.length}`}
              </Btn>
            ) : (
              <Btn c="pri" i="layers" onClick={() => go({ p: "bank" })}>
                Go to the bank
              </Btn>
            )}
          </div>
        </Side>
      }
    >
      {!l.length && (
        <div className="none">
          <b>No math problem was found</b>Try another page, or say it in other words.
        </div>
      )}
      {l.map((c, i) => (
        <article key={i} className={`found one ${c.no ? "yes" : ""}`} style={{ display: "block" }}>
          <div className="res">
            <div className="facts">
              <Fact k={c.t}>
                <Level d={c.d} />
              </Fact>
            </div>
            {c.steps.map((s, j) => (
              <StepBox key={s.id} n={j + 1} s={s} fixed />
            ))}
            <div className="fb">
              {c.no ? (
                <>
                  <span className="chip on">
                    <Icon k="check" />
                    In the bank
                  </span>
                  <Btn c="quiet" i="undo-2" onClick={() => takeBack(c)}>
                    Take back
                  </Btn>
                </>
              ) : (
                <>
                  <Btn c="go" i="check" onClick={() => accept([c])}>
                    Accept
                  </Btn>
                  {again && (
                    <Btn i="refresh-cw" disabled={busy >= 0} onClick={() => void another(c, i)}>
                      {busy == i ? "Making it…" : "Make another"}
                    </Btn>
                  )}
                  <Btn c="quiet" i="x" onClick={() => setL(l.filter((x) => x != c))}>
                    Remove
                  </Btn>
                </>
              )}
            </div>
          </div>
        </article>
      ))}
    </Framed>
  );
}

const IDEAS = ["A word problem with money", "Five quick ones about percent", "Right triangles where one side is missing, whole numbers only"];
export function AskAi() {
  const [wish, setWish] = useState(""),
    [n, setN] = useState(3),
    [d, setD] = useState(2),
    [busy, setBusy] = useState(false),
    [bad, setBad] = useState(""),
    [found, setFound] = useState<Card[] | null>(null);
  const want = (k: number) =>
    `Make ${k} ${k == 1 ? "problem" : "problems"}, difficulty ${LEVEL[d].toLowerCase()}. What they should be about: ${wish}`;
  const make = async () => {
    setBusy(true);
    setBad("");
    try {
      setFound(await problems(want(n)));
    } catch (e) {
      if (!stopped(e)) setBad((e as Error).message);
    }
    setBusy(false);
  };
  if (found)
    return (
      <Cards
        first={found}
        src="Made by AI"
        back={() => setFound(null)}
        again={(c) => problems(`${want(1)}\nMake it different from this one:\n${said(c.steps)}`)}
      />
    );
  return (
    <Framed
      busy={busy}
      top={
        <>
          <Back />
          <span className="plate">New problems from AI</span>
          <span className="rule" />
        </>
      }
      side={
        <Side t="Arkos AI">
          <Stat c={busy ? "busy" : bad ? "no" : ""} t={busy ? "Making them…" : "What should they be about?"}>
            {bad || (busy ? "This can take a minute." : "Say it in your own words.")}
          </Stat>
          {busy && <Btn onClick={() => void door.stop()}>Stop</Btn>}
        </Side>
      }
    >
      <div className="solo tall">
        <div className="ask">
          <textarea
            rows={3}
            autoFocus
            aria-label="Describe the problems"
            placeholder="Right triangles where one side is missing. Whole numbers only, and the last one harder than the others."
            value={wish}
            onChange={(e) => setWish(e.target.value)}
          />
          <div className="askb">
            <Choice v={n} set={setN} of={[1, 2, 3, 5, 8].map((x) => [x, x == 1 ? "1 problem" : `${x} problems`])} />
            <Choice v={d} set={setD} of={[1, 2, 3].map((x) => [x, LEVEL[x]])} />
            <Btn c="pri" disabled={!wish.trim() || busy} onClick={() => void make()}>
              Make them
              <Icon k="arrow-right" />
            </Btn>
          </div>
        </div>
        <div className="ideas">
          {IDEAS.map((t) => (
            <button key={t} className="chip" onClick={() => setWish(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>
    </Framed>
  );
}

type Leaf = { url: string; n: number };
const base64 = (b: ArrayBuffer) => {
  let t = "";
  for (const x of new Uint8Array(b)) t += String.fromCharCode(x);
  return btoa(t);
};
/** A picture small enough for an AI, as JPEG on white. */
async function shrink(f: Blob): Promise<Picture> {
  const b = await createImageBitmap(f),
    k = Math.min(1, 2000 / Math.max(b.width, b.height)),
    c = Object.assign(document.createElement("canvas"), { width: Math.round(b.width * k), height: Math.round(b.height * k) }),
    g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(b, 0, 0, c.width, c.height);
  return { type: "image/jpeg", data: c.toDataURL("image/jpeg", 0.88).split(",")[1] };
}
type Pdf = {
  numPages: number;
  getPage(
    n: number,
  ): Promise<{ getViewport(o: { scale: number }): { width: number; height: number }; render(o: object): { promise: Promise<void> } }>;
};
async function openPdf(b: ArrayBuffer): Promise<Pdf> {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  return (await pdf.getDocument({ data: b }).promise) as unknown as Pdf;
}
async function drawPage(p: Pdf, n: number, wide: number): Promise<string> {
  const page = await p.getPage(n),
    one = page.getViewport({ scale: 1 }),
    v = page.getViewport({ scale: wide / Math.max(one.width, one.height) }),
    c = Object.assign(document.createElement("canvas"), { width: Math.round(v.width), height: Math.round(v.height) });
  await page.render({ canvas: c, canvasContext: c.getContext("2d"), viewport: v }).promise;
  return c.toDataURL("image/jpeg", 0.88);
}
const MOST = 10;

export function FromFile() {
  const file = useRef<HTMLInputElement>(null),
    [name, setName] = useState(""),
    [pdf, setPdf] = useState<Pdf | null>(null),
    [leaves, setLeaves] = useState<Leaf[]>([]),
    [on, setOn] = useState<number[]>([]),
    [busy, setBusy] = useState(""),
    [bad, setBad] = useState(""),
    [found, setFound] = useState<Card[] | null>(null);
  const read = async (text: string, pictures: Picture[]) => {
    setBusy("It looks for problems and draws their figures again.");
    setFound(await problems(text, pictures));
  };
  const safely = async (f: () => Promise<void>) => {
    setBad("");
    try {
      await f();
    } catch (e) {
      if (!stopped(e)) setBad((e as Error).message);
    }
    setBusy("");
  };
  const take = (f: File) =>
    safely(async () => {
      setName(f.name);
      const kind = f.name.split(".").at(-1)!.toLowerCase();
      if (f.size > 60_000_000) throw new Error("This file is too large. 60 MB is the most.");
      if (kind == "pdf") {
        setBusy("Opening the file…");
        const p = await openPdf(await f.arrayBuffer()).catch(() => {
          throw new Error("This PDF can't be opened. Is it protected with a password?");
        });
        setPdf(p);
        setOn(p.numPages == 1 ? [1] : []);
        setLeaves([]);
        // shortcut: at most 200 pages are shown; for whole books the pages should be drawn while one scrolls
        for (let n = 1; n <= Math.min(200, p.numPages); n++) {
          const url = await drawPage(p, n, 320);
          setLeaves((l) => [...l, { url, n }]);
          setBusy("");
        }
      } else if (["png", "jpg", "jpeg", "webp", "gif", "bmp"].includes(kind))
        await read("Take over the problems on this picture.", [await shrink(f)]);
      else if (["docx", "txt", "md", "tex"].includes(kind)) {
        const text = kind == "docx" ? await door.wordText({ data: base64(await f.arrayBuffer()) }) : await f.text();
        if (!text.trim()) throw new Error("There is no text in this file.");
        await read(`Take over the problems in this text:\n\n${text.slice(0, 120_000)}`, []);
      } else throw new Error("This kind of file can't be read. Pictures, PDF, Word, LaTeX, MD and TXT can.");
    });
  const send = () =>
    safely(async () => {
      setBusy("Reading…");
      const l: Picture[] = [];
      for (const n of [...on].sort((a, b) => a - b)) l.push({ type: "image/jpeg", data: (await drawPage(pdf!, n, 1800)).split(",")[1] });
      await read("Take over the problems on these pages, in their order.", l);
    });
  if (found) return <Cards first={found} src={name} back={() => setFound(null)} />;
  const paged = pdf && !(busy && !leaves.length);
  return (
    <Framed
      busy={!!busy}
      top={
        <>
          {pdf ? (
            <Btn c="quiet bk" i="chevron-left" onClick={() => (setPdf(null), setLeaves([]), setBad(""))}>
              From a file
            </Btn>
          ) : (
            <Back />
          )}
          <span className="plate">{pdf ? "Choose the pages" : "Problems from a file"}</span>
          <span className="rule" />
          {name && (
            <span className="chip">
              <Icon k="file-text" />
              {name}
            </span>
          )}
        </>
      }
      side={
        <Side t="Arkos AI">
          <Stat c={busy ? "busy" : bad ? "no" : ""} t={busy ? "Reading…" : bad ? "That didn't work" : pdf ? "Which pages?" : "It reads your file"}>
            {bad || busy || (pdf ? `Only these are sent to ${db.ais[0].name}.` : "Figures are drawn again with the app's own tools.")}
          </Stat>
          {busy && <Btn onClick={() => void door.stop()}>Stop</Btn>}
        </Side>
      }
    >
      {paged ? (
        <div className="pages">
          <div className="pgs">
            {leaves.map(({ url, n }) => {
              const yes = on.includes(n);
              return (
                <button
                  key={n}
                  className={`pg ${yes ? "on" : ""}`}
                  aria-pressed={yes}
                  title={`Page ${n}`}
                  disabled={!yes && on.length >= MOST}
                  onClick={() => setOn(yes ? on.filter((x) => x != n) : [...on, n])}
                >
                  <img src={url} alt={`Page ${n}`} style={{ width: "100%", display: "block" }} />
                  <i>{yes && <Icon k="check" />}</i>
                  <span>{n}</span>
                </button>
              );
            })}
          </div>
          <div className="askb">
            <span className="dim">
              <b>
                {on.length} {on.length == 1 ? "page" : "pages"}
              </b>{" "}
              of {pdf.numPages} chosen, {MOST} at most
            </span>
            <Btn c="pri" disabled={!on.length || !!busy} onClick={() => void send()}>
              Find the problems
              <Icon k="arrow-right" />
            </Btn>
          </div>
        </div>
      ) : (
        <div className="solo tall">
          <button
            className="dropz"
            disabled={!!busy}
            onClick={() => file.current!.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files[0]) void take(e.dataTransfer.files[0]);
            }}
          >
            <Sign k="open" ink="orange" />
            <b>Drop a file here</b>
            <small>or click to choose one</small>
          </button>
          <input
            ref={file}
            type="file"
            hidden
            accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.pdf,.docx,.tex,.md,.txt"
            onChange={(e) => (e.target.files?.[0] && void take(e.target.files[0]), (e.target.value = ""))}
          />
          <div className="fkinds">
            {(
              [
                ["image", "A picture", "A photo of a page works too"],
                ["file-text", "PDF or Word", "You choose the pages"],
                ["file-code", "LaTeX, MD or TXT", "Formulas stay formulas"],
              ] as const
            ).map(([i, t, s]) =>
              // prettier-ignore
              <button key={t} disabled={!!busy} onClick={() => file.current!.click()}>
                <Icon k={i} />
                <span>
                  <b>{t}</b>
                  <small>{s}</small>
                </span>
              </button>,
            )}
          </div>
        </div>
      )}
    </Framed>
  );
}
