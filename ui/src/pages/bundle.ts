import { inside, under, type Group, type Problem, type Sheet } from "../model";
import { WHOLE, change, db, newId } from "../store";

/** A sheet file and a backup are the same thing: sheets with the problems they use, and in a backup also all the rest. AI keys are never in it. */
type Bundle = { app: "Arkos Solvebook"; v: 1; sheets: Sheet[]; problems: Problem[]; curs?: Group; groups?: Group };

export const pack = (s: Sheet): string => {
  const nos = new Set(s.entries.map((e) => e.no));
  return JSON.stringify({
    app: "Arkos Solvebook",
    v: 1,
    sheets: [s],
    problems: [...db.problems.values()].filter((p) => nos.has(p.no)),
  } satisfies Bundle);
};
export const packAll = (): string =>
  JSON.stringify({
    app: "Arkos Solvebook",
    v: 1,
    sheets: db.sheets,
    problems: [...db.problems.values()],
    curs: db.curs,
    groups: db.groups,
  } satisfies Bundle);

/** A sheet or problem without its numbers, which are new in every app: two that say the same are the same. */
const said = {
  problem: (p: Problem) => JSON.stringify([p.t, p.vers, !!p.gone]),
  sheet: (s: Sheet) => JSON.stringify([s.n, s.at, s.entries.map((e) => ({ ...e, id: 0 }))]),
};
/** What came in with a file. id: the sheet to open, if there is only one in it. twice: how many sheets and problems were here already and were left out. more: groups or curriculums came in. undo is called inside of change(). */
export type Arrived = { id: number | null; sheets: number; problems: number; twice: number; more: boolean; undo: () => void };

/** Adds what is in a file to what is here. Everything gets new numbers, so nothing that is here is ever overwritten, and what is here already does not come again. */
export function bringIn(text: string): Arrived {
  let b: Bundle;
  try {
    b = JSON.parse(text);
    if (b.app != "Arkos Solvebook" || b.v != 1 || !Array.isArray(b.sheets) || !Array.isArray(b.problems)) throw 0;
    if (!b.sheets.every(WHOLE.sheet) || !b.problems.every(WHOLE.problem) || [b.curs, b.groups].some((g) => g && !WHOLE.groups(g))) throw 0;
  } catch {
    throw new Error("This is not a file of Arkos Solvebook, or it is damaged.");
  }
  const was = JSON.stringify([db.curs, db.groups]),
    problems = new Set<number>(),
    sheets = new Set<number>();
  let id: number | null = null;
  change(() => {
    const nos = new Map<number, number>(),
      here = new Map([...db.problems.values()].map((p) => [said.problem(p), p.no]));
    for (const p of b.problems) {
      const old = here.get(said.problem(p)),
        no = old ?? newId();
      nos.set(p.no, no);
      if (old != null) continue;
      problems.add(no);
      db.problems.set(no, { ...p, no });
    }
    const open = new Map(db.sheets.map((s) => [said.sheet(s), s.id]));
    for (const s of b.sheets) {
      const entries = s.entries
          // whose problem is not in the file is steps of one's own from now on, if anything is written there
          .filter((e) => e.no == null || nos.has(e.no) || e.steps.length)
          .map((e) => ({ ...e, id: newId(), no: nos.get(e.no!) ?? null, v: nos.has(e.no!) ? e.v : 0 })),
        n = { ...s, id: newId(), entries, open: Math.max(0, Math.min(s.open, entries.length - 1)) },
        old = open.get(said.sheet(n));
      id = old ?? n.id;
      if (old != null) continue;
      sheets.add(n.id);
      db.sheets.push(n);
    }
    const renew = (g: Group): Group => ({ ...g, k: newId(), l: g.l.flatMap((n) => nos.get(n) ?? []), kids: g.kids.map(renew) });
    /** Is all of it here already, under the same names? */
    const holds = (mine: Group, g: Group): boolean =>
      mine.n == g.n && g.l.every((n) => !nos.has(n) || mine.l.includes(nos.get(n)!)) && g.kids.every((x) => mine.kids.some((y) => holds(y, x)));
    for (const g of b.curs?.kids ?? []) {
      if (db.curs.kids.some((x) => holds(x, g))) continue;
      // a curriculum that is here too and still untouched makes room for the one from the file
      const i = db.curs.kids.findIndex((x) => x.n == g.n && !inside(x).length && under(x).length <= under(g).length);
      if (i >= 0) db.curs.kids[i] = renew(g);
      else db.curs.kids.push(renew(g));
    }
    // one's own groups are like folders: those of the same name become one. A problem that was here stays where it is
    const placed = new Set(inside(db.groups));
    const join = (mine: Group, g: Group) => {
      mine.l.push(...g.l.flatMap((n) => nos.get(n) ?? []).filter((n) => !placed.has(n) && !mine.l.includes(n)));
      for (const x of g.kids) {
        let to = mine.kids.find((y) => y.n == x.n);
        if (!to) mine.kids.push((to = { k: newId(), n: x.n, l: [], kids: [] }));
        join(to, x);
      }
    };
    if (b.groups) join(db.groups, b.groups);
  });
  const fresh = [...problems].filter((n) => !db.problems.get(n)!.gone).length;
  return {
    id: b.sheets.length == 1 ? id : null,
    sheets: sheets.size,
    problems: fresh,
    twice: b.sheets.length - sheets.size + b.problems.filter((p) => !p.gone).length - fresh,
    more: JSON.stringify([db.curs, db.groups]) != was,
    undo: () => {
      db.sheets = db.sheets.filter((s) => !sheets.has(s.id));
      for (const n of problems) db.problems.delete(n);
      [db.curs, db.groups] = JSON.parse(was);
    },
  };
}
