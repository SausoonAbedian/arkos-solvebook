import { TOP, inside, pathTo, under, type Group, type Problem } from "./model";
import { bank, changes, db } from "./store";

export const LEVEL = ["", "Easy", "Medium", "Hard"];
export const named = (g: Group) => g.n || (db.curs.kids.includes(g) ? "New curriculum" : "No name yet");
/** The curriculums a problem stands in. */
export const curriculumsOf = (no: number) => places().get(no) ?? [];
/** For every problem its curriculums, looked up at once and kept until something changes. */
function places() {
  if (kept.of == db.curs && kept.at == changes()) return kept.map;
  const map = new Map<number, string[]>();
  for (const c of db.curs.kids) for (const no of inside(c)) map.set(no, [...(map.get(no) ?? []), named(c)]);
  kept = { of: db.curs, at: changes(), map };
  return map;
}
let kept = { of: null as Group | null, at: -1, map: new Map<number, string[]>() };

/** What is seen of a tree: the group one is in, the search, and the page. */
export type View = { at: number; q: string; from: number };
export const here = (root: Group, v: { at: number }) => pathTo(root, v.at)?.at(-1) ?? root;

/** The groups and problems to list: those in the group one is in, or with a search all below it that fit. At the root of one's own groups the problems stand that are in none. */
export function lookup(root: Group, v: View, all = bank()) {
  const x = here(root, v),
    q = v.q.trim().toLowerCase(),
    top = x.k == TOP,
    within = new Set(top || q ? inside(x) : x.l);
  const fits = (p: Problem) => [p.t, p.src, LEVEL[p.d], ...(q ? curriculumsOf(p.no) : [])].join(" ").toLowerCase().includes(q);
  const list = all.filter((p) => (top ? q || !within.has(p.no) : within.has(p.no)) && fits(p));
  return {
    x,
    groups: q ? under(x).filter((g) => named(g).toLowerCase().includes(q)) : x.kids,
    problems: list.sort((a, b) => (top || q ? b.no - a.no : x.l.indexOf(a.no) - x.l.indexOf(b.no))),
  };
}
