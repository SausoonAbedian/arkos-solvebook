import { CURS, TOP, inside, under, type Group, type Problem, type Sheet } from "../model";
import { change, db, newId } from "../store";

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

/** Adds what is in a file to what is here. Everything gets new numbers, so nothing that is here is ever overwritten. Returns the sheet if there is only one. */
export function bringIn(text: string): number | null {
  let b: Bundle;
  try {
    b = JSON.parse(text);
    if (b.app != "Arkos Solvebook" || b.v != 1 || !Array.isArray(b.sheets) || !Array.isArray(b.problems)) throw 0;
    if (b.sheets.some((s) => !Array.isArray(s.entries)) || b.problems.some((p) => !p.vers?.length)) throw 0;
  } catch {
    throw new Error("This is not a file of Arkos Solvebook, or it is damaged.");
  }
  let first: number | null = null;
  change(() => {
    const nos = new Map<number, number>();
    for (const p of b.problems) {
      const no = newId();
      nos.set(p.no, no);
      db.problems.set(no, { ...p, no });
    }
    for (const s of b.sheets) {
      const id = newId();
      first ??= id;
      db.sheets.push({
        ...s,
        id,
        entries: s.entries.filter((e) => e.no == null || nos.has(e.no)).map((e) => ({ ...e, id: newId(), no: e.no == null ? null : nos.get(e.no)! })),
      });
    }
    const renew = (g: Group): Group => ({ ...g, k: newId(), l: g.l.flatMap((n) => nos.get(n) ?? []), kids: g.kids.map(renew) });
    for (const [mine, theirs, k] of [
      [db.curs, b.curs, CURS],
      [db.groups, b.groups, TOP],
    ] as const) {
      // prettier-ignore
      if (!theirs) continue;
      for (const g of theirs.kids.map(renew)) {
        // a curriculum that is here too and still untouched makes room for the one from the file
        const i = k == CURS ? mine.kids.findIndex((x) => x.n == g.n && !inside(x).length && under(x).length <= under(g).length) : -1;
        if (i >= 0) mine.kids[i] = g;
        else mine.kids.push(g);
      }
    }
  });
  return b.sheets.length == 1 ? first : null;
}
