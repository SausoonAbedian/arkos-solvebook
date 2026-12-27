import type { Row } from "./math/row";
import type { Ari } from "./sheet/ari";
import type { Fig, P } from "./sheet/geo";

export type ChartKind = "fx" | "line" | "bars" | "hist" | "pie" | "box" | "scat" | "nline";
export type Chart = {
  t: ChartKind;
  /** The functions of a graph, and the values of its sliders. */
  fs: Row[];
  abc: Record<string, number>;
  /** From where to where the graph goes: x, then y. */
  view: [number, number, number, number];
  roots?: boolean;
  cross?: boolean;
  shade?: boolean;
  pts: P[];
  head: [string, string];
  cells: [string, string][];
};
export type Body = { k: "alg"; row: Row } | { k: "text"; row: Row } | { k: "geo"; fig: Fig } | { k: "ari"; ari: Ari } | { k: "chart"; chart: Chart };
export type StepKind = Body["k"];
export type Step = Body & { id: number; sq?: boolean; mark?: "ok" | "bad"; ai?: boolean };

export type Version = { at: string; steps: Step[]; end: Row };
export type Problem = { no: number; t: string; d: 1 | 2 | 3; src: string; vers: Version[]; hand?: boolean; gone?: boolean };

/** How far a problem on a sheet is. The first three are over; Progress counts the last two together. */
export const STATUS = ["Solved", "Solved with hints", "Failed", "Not started", "Working on it"];
export type State = 0 | 1 | 2 | 3 | 4;
/** A problem on a sheet, or without a number steps of one's own. v is the version it uses. */
export type Entry = {
  id: number;
  no: number | null;
  v: number;
  steps: Step[];
  state: State;
  hints: string[];
  failed?: boolean;
  /** When it was solved. */
  done?: string;
  person?: boolean;
  past: string[];
  next: string[];
};
export type Sheet = { id: number; n: string; at: string; entries: Entry[]; open: number };

/** One's own groups and the groups of a curriculum are the same thing: a tree with problems in it. */
export type Group = { k: number; n: string; l: number[]; kids: Group[] };
export const TOP = -1,
  CURS = -2;

export const many = (n: number, w: string) => `${n.toLocaleString("en-US")} ${w}${n == 1 ? "" : "s"}`;
export const under = (g: Group): Group[] => g.kids.flatMap((x) => [x, ...under(x)]);
export const inside = (g: Group): number[] => [...new Set([...g.l, ...g.kids.flatMap(inside)])];
export function pathTo(g: Group, k: number): Group[] | null {
  if (g.k == k) return [g];
  for (const x of g.kids) {
    const p = pathTo(x, k);
    if (p) return [g, ...p];
  }
  return null;
}
export const groupsOf = (g: Group, no: number) => under(g).filter((x) => x.l.includes(no));
/** Puts a problem into a group. It is then no longer listed in the groups around that one. */
export function put(root: Group, no: number, k: number) {
  const p = pathTo(root, k);
  if (!p || p.length < 2) return;
  for (const x of p.slice(0, -1)) x.l = x.l.filter((n) => n != no);
  const g = p.at(-1)!;
  if (!g.l.includes(no)) g.l.unshift(no);
}
/** Deletes a group. One's own groups give their problems to the group around them; from a curriculum they are gone with it. */
export function drop(root: Group, k: number, keep: boolean) {
  const up = pathTo(root, k)?.at(-2);
  if (!up) return null;
  const i = up.kids.findIndex((x) => x.k == k),
    [g] = up.kids.splice(i, 1);
  if (keep && up.k != TOP) up.l = [...new Set([...up.l, ...inside(g)])];
  return { g, up };
}
/** Moves a group into another one, or before or after it. It can't go into itself. */
export function moveGroup(root: Group, k: number, to: number, where: "in" | "pre" | "post" = "in") {
  const from = pathTo(root, k),
    goal = pathTo(root, to);
  if (!from || !goal || from.length < 2 || goal.some((x) => x.k == k) || (where != "in" && goal.length < 2)) return false;
  const g = from.at(-1)!,
    up = from.at(-2)!;
  up.kids.splice(up.kids.indexOf(g), 1);
  if (where == "in") goal.at(-1)!.kids.push(g);
  else {
    const l = goal.at(-2)!.kids;
    l.splice(l.indexOf(goal.at(-1)!) + (where == "post" ? 1 : 0), 0, g);
  }
  return true;
}

/** How a problem stands in Progress: the best of what happened to it on any sheet. 3: not solved yet. */
export function stateOf(sheets: Sheet[], no: number): 0 | 1 | 2 | 3 {
  let best: 0 | 1 | 2 | 3 = 3;
  for (const s of sheets) for (const e of s.entries) if (e.no == no && e.state < best) best = e.state as 0 | 1 | 2;
  return best;
}
/** How many problems, and how many are without help, with hints, failed and not solved yet. */
export function count(nos: number[], how: (no: number) => number) {
  const c = [nos.length, 0, 0, 0, 0];
  for (const no of nos) c[how(no) + 1]++;
  return c;
}
export const solved = (c: number[]) => (c[0] ? (c[1] + c[2]) / c[0] : 0);
/** Rounded, but never 0% with something solved, and never 100% with something left. */
export const percent = (c: number[]) => {
  const v = solved(c) * 100;
  return v > 0 && v < 1 ? "<1%" : v > 99 && v < 100 ? "99%" : Math.round(v) + "%";
};

export function when(iso: string, now = new Date()) {
  const d = new Date(iso),
    day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(),
    ago = Math.round((day(now) - day(d)) / 864e5);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (ago <= 0) return `Today, ${time}`;
  if (ago == 1) return "Yesterday";
  if (ago < 7) return d.toLocaleDateString("en-GB", { weekday: "long" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(d.getFullYear() == now.getFullYear() ? {} : { year: "numeric" }) });
}
