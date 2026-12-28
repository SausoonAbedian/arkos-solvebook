import { useSyncExternalStore } from "react";
import armenia from "./data/armenia.json";
import { beforeClosing, door, type Ai } from "./door";
import { filled } from "./sheet/check";
import { CURS, TOP, type Entry, type Group, type Problem, type Sheet, type Step } from "./model";

/** Everything the app knows. It is changed only inside change(), which draws the screens again and saves. */
export const db = {
  sheets: [] as Sheet[],
  problems: new Map<number, Problem>(),
  curs: { k: CURS, n: "All curriculums", l: [], kids: [] } as Group,
  groups: { k: TOP, n: "All problems", l: [], kids: [] } as Group,
  ais: [] as Ai[],
  next: 1,
};
/** For a button that needs an AI: without one it is disabled and says what is missing. */
/** The AI that answers: the first one that is turned on. */
export const answering = () => db.ais.find((a) => !a.off);
export const needsAi = () =>
  answering() ? {} : { disabled: true, title: `${db.ais.length ? "Turn on" : "Add"} an AI model in Settings to use this` };
export const newId = () => db.next++;

let version = 0;
/** Grows with every change, so that what was worked out before can be kept until then. */
export const changes = () => version;
const listeners = new Set<() => void>();
export const useDb = () => {
  useSyncExternalStore(
    (f) => (listeners.add(f), () => listeners.delete(f)),
    () => version,
  );
  return db;
};
export function change(f: () => void) {
  // the way back puts everything as it was, so it ends with the next change: later work must never be lost by it
  Object.assign(note, { say: "", undo: null });
  f();
  version++;
  for (const l of listeners) l();
  clearTimeout(timer);
  // in a pause, but at the latest after 3 seconds, also when somebody never pauses
  since ||= Date.now();
  timer = setTimeout(() => void flush(), Math.max(0, Math.min(400, since + 3000 - Date.now())));
}

/* ----- saving: each sheet and each problem is a document of its own, and only what changed is written ----- */
let timer = 0,
  since = 0;
let stored: Record<string, string> = {};
const documents = (): Record<string, unknown> => ({
  ...Object.fromEntries(db.sheets.map((s) => ["sheet:" + s.id, s])),
  ...Object.fromEntries([...db.problems.values()].map((p) => ["problem:" + p.no, p])),
  curriculums: db.curs,
  groups: db.groups,
  next: db.next,
});
export const trouble = { save: "" };
let writing: Promise<void> = Promise.resolve();
/** Writes what is not written yet. */
export function flush(): Promise<void> {
  clearTimeout(timer);
  since = 0;
  return (writing = writing.then(async () => {
    // shortcut: all documents are compared as text; with tens of thousands of problems, change() should say what it touched
    const now = Object.fromEntries(Object.entries(documents()).map(([k, v]) => [k, JSON.stringify(v)]));
    const set = Object.fromEntries(Object.entries(now).filter(([k, v]) => stored[k] != v)),
      del = Object.keys(stored).filter((k) => !(k in now));
    if (!Object.keys(set).length && !del.length) return;
    const was = trouble.save;
    try {
      await door.save({ set, del });
      stored = now;
      trouble.save = "";
    } catch (e) {
      trouble.save = e instanceof Error ? e.message : String(e);
      timer = setTimeout(() => void flush(), 5000);
    }
    if (was != trouble.save) {
      version++;
      for (const l of listeners) l();
    }
  }));
}
/** The last save before the window closes: it fails loudly, so that the window can ask before work is lost. */
export const saveToClose = () =>
  flush().then(() => {
    if (trouble.save) throw new Error(trouble.save);
  });
beforeClosing(saveToClose);

const group = (n: string, kids: Group[] = []): Group => ({ k: newId(), n, l: [], kids });
/** The curriculum that is there from the beginning. */
const school = () =>
  group(
    "Armenian school",
    (armenia as [string, [string, string[]][]][]).map(([n, l]) =>
      group(
        n,
        l.map(([s, m]) =>
          group(
            s,
            m.map((x) => group(x)),
          ),
        ),
      ),
    ),
  );
export async function load() {
  const [docs, ais] = await Promise.all([door.load(), door.ais()]);
  let drafts: Record<string, { t: string; steps: Step[] }> = {};
  stored = docs;
  db.ais = ais;
  for (const [k, v] of Object.entries(docs)) {
    const d = JSON.parse(v);
    if (k.startsWith("sheet:")) db.sheets.push(d);
    else if (k.startsWith("problem:")) db.problems.set(d.no, d);
    else if (k == "curriculums") db.curs = d;
    else if (k == "groups") db.groups = d;
    else if (k == "drafts") drafts = d;
    else if (k == "next") db.next = d;
  }
  db.problems = new Map([...db.problems].sort((a, b) => a[0] - b[0]));
  if (!docs.curriculums) change(() => db.curs.kids.push(school()));
  // earlier, what was being made waited here until one saved it; now it belongs to the bank
  for (const [k, d] of Object.entries(drafts)) {
    const p = db.problems.get(Number(k)),
      steps = d.steps.filter(filled);
    if (p) change(() => keepProblem(p, d.t || p.t, steps, { version: false }));
    else if (d.t && steps.length) change(() => newProblem({ t: d.t, d: 2, src: "Made by hand", steps, hand: true }));
  }
}
/** Everything as on the first day. Only the AIs stay. */
export const removeAll = () =>
  change(() => {
    Object.assign(db, { sheets: [], problems: new Map() });
    Object.assign(db.curs, { l: [], kids: [school()] });
    Object.assign(db.groups, { l: [], kids: [] });
  });

/* ----- sheets ----- */
export const byDate = (l: Sheet[]) => [...l].sort((a, b) => b.at.localeCompare(a.at));
export const done = (s: Sheet) => s.entries.filter((e) => e.state < 2).length;
export const newEntry = (no: number | null): Entry => ({
  id: newId(),
  no,
  v: no == null ? 0 : db.problems.get(no)!.vers.length - 1,
  steps: [],
  state: no == null ? 4 : 3,
  hints: [],
  past: [],
  next: [],
});
export function newSheet(): Sheet {
  const s: Sheet = { id: newId(), n: "New sheet", at: new Date().toISOString(), entries: [], open: 0 };
  change(() => db.sheets.push(s));
  return s;
}
/** A new sheet with one problem on it. */
export function sheetWith(p: Problem): Sheet {
  const s = newSheet();
  change(() => {
    s.n = p.t;
    s.entries.push(newEntry(p.no));
  });
  return s;
}
/** Problems that are in the bank: a deleted one stays only for the sheets that use it. */
export const bank = () => [...db.problems.values()].filter((p) => !p.gone);
/** Problems are counted in the order in which they were made. */
export const numberOf = (no: number) => [...db.problems.keys()].indexOf(no) + 1;
export function newProblem(p: { t: string; d: 1 | 2 | 3; src: string; steps: Step[]; end?: Problem["vers"][0]["end"]; hand?: boolean }): Problem {
  const q: Problem = {
    no: newId(),
    t: p.t,
    d: p.d,
    src: p.src,
    hand: p.hand,
    vers: [{ at: new Date().toISOString(), steps: p.steps, end: p.end ?? [] }],
  };
  db.problems.set(q.no, q);
  return q;
}

/** Keeps a problem as it is now. The first change of a visit makes a new version, so that sheets keep the one they use, and the following ones go on in it. visit says whether that version is there already. */
export function keepProblem(p: Problem, t: string, steps: Step[], visit: { version: boolean }) {
  const now = JSON.stringify(steps),
    is = (v?: Problem["vers"][0]) => !!v && JSON.stringify(v.steps) == now,
    at = new Date().toISOString();
  p.t = t;
  if (!visit.version) {
    if (is(p.vers.at(-1))) return;
    p.vers.push({ at, steps, end: [] });
    visit.version = true;
  } else if (is(p.vers.at(-2))) {
    // everything was taken back
    p.vers.pop();
    visit.version = false;
  } else p.vers[p.vers.length - 1] = { at, steps, end: [] };
}

/* ----- the note at the bottom, with a way back until the next one ----- */
export const note = { say: "", undo: null as (() => void) | null };
export function tell(say: string, undo: (() => void) | null = null) {
  change(() => Object.assign(note, { say, undo }));
}
/** Does something that can be undone: the trees and sheets as they were are put back. */
export function undoable(say: string, f: () => void) {
  const was = JSON.stringify([db.curs, db.groups, db.sheets, [...db.problems.values()].filter((p) => p.gone).map((p) => p.no)]);
  change(f);
  tell(say, () => {
    const [curs, groups, sheets, gone] = JSON.parse(was);
    Object.assign(db, { curs, groups, sheets });
    for (const p of db.problems.values()) p.gone = gone.includes(p.no) || undefined;
  });
}
const takeOut = (g: Group, no: number) => {
  g.l = g.l.filter((n) => n != no);
  for (const x of g.kids) takeOut(x, no);
};
/** Takes a problem out of the bank, its groups and the curriculums. */
export const dropProblem = (p: Problem) =>
  undoable(`“${p.t}” is deleted from the bank. Sheets that use it keep it.`, () => {
    p.gone = true;
    takeOut(db.curs, p.no);
    takeOut(db.groups, p.no);
  });
/** A new problem in which nothing is written any more was never there. */
export function forget(no: number) {
  db.problems.delete(no);
  takeOut(db.curs, no);
  takeOut(db.groups, no);
  for (const s of db.sheets) {
    s.entries = s.entries.filter((e) => e.no != no);
    s.open = Math.max(0, Math.min(s.open, s.entries.length - 1));
  }
}
