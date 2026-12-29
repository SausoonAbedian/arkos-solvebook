import { evaluate } from "../math/evaluate";
import type { Row } from "../math/row";
import type { Chart, ChartKind } from "../model";

export const newChart = (t: ChartKind): Chart => ({
  t,
  fs: t == "fx" ? [["x"]] : [],
  abc: {},
  view: [-3, 6, -3, 6],
  pts: [],
  head: t == "fx" || t == "nline" ? ["x", "y"] : t == "line" || t == "scat" ? ["x", "y"] : ["", ""],
  cells: Array.from({ length: 5 }, () => ["", ""]),
});
/** The same chart as another kind: its table and its equations stay, for the way back. */
export const turned = (c: Chart, t: ChartKind): Chart => {
  const n = newChart(t);
  return { ...n, cells: c.cells, head: c.t == "fx" || c.t == "nline" ? n.head : c.head, ...(c.fs.length && { fs: c.fs, abc: c.abc }) };
};
export const value = (f: Row, x: number, abc: Record<string, number>) => evaluate(f[0] == "y" && f[1] == "=" ? f.slice(2) : f, { ...abc, x });
/** Letters in a function that are not x stand for sliders. */
export const letters = (fs: Row[]): string[] => {
  const out = new Set<string>();
  const look = (r: unknown) => {
    if (typeof r == "string") {
      if (/^[a-wz]$/.test(r) && r != "e") out.add(r);
    } else if (r && typeof r == "object") for (const x of Object.entries(r)) if (!["k", "l", "r", "s"].includes(x[0])) look(x[1]);
  };
  look(fs);
  return [...out].sort();
};
/** Where a curve changes its sign: its roots, or with g the crossings of two curves. */
export function zeros(f: (x: number) => number | null, x0: number, x1: number): number[] {
  const out: number[] = [],
    n = 600,
    // a little beyond the view, so that nothing at its edges is missed
    at = Array.from({ length: n + 5 }, (_, i) => x0 + ((x1 - x0) * (i - 2)) / n),
    y = at.map(f);
  // a curve that lies on the axis has no single roots
  if (y.filter((v) => v == 0).length > n / 2) return [];
  /** Between a and b the sign changes. */
  const cross = (a: number, b: number) => {
    const [l, r] = [f(a)!, f(b)!];
    for (let k = 0; k < 60; k++) {
      const m = (a + b) / 2,
        v = f(m);
      if (v == null) return;
      if (v * l > 0) a = m;
      else b = m;
    }
    // a jump, as of tan x, is no root
    if (Math.abs(f(b) ?? 1) < 1e-3 * Math.max(Math.min(1, Math.abs(l) + Math.abs(r)), Math.abs(l), Math.abs(r))) out.push((a + b) / 2);
  };
  for (let i = 1; i < at.length; i++) {
    const [was, v] = [y[i - 1], y[i]];
    if (v == 0) out.push(at[i]);
    if ((v == null) != (was == null)) {
      // the curve begins or ends here, as a root does: is it zero there?
      let [there, gone] = v == null ? [at[i - 1], at[i]] : [at[i], at[i - 1]];
      for (let k = 0; k < 60; k++) {
        const m = (there + gone) / 2;
        if (f(m) == null) gone = m;
        else there = m;
      }
      if (f(there) != 0 || !out.includes(there)) if (Math.abs(f(there)!) < 1e-6) out.push(there);
    } else if (v && was && v * was < 0) cross(at[i - 1], at[i]);
    else if (i > 1 && v && was && y[i - 2]! * v > 0 && Math.abs(was) <= Math.abs(y[i - 2]!) && Math.abs(was) <= Math.abs(v)) {
      // where it comes near zero and turns back, it may touch it, or go through it twice
      let [l, r] = [at[i - 2], at[i]];
      const s = Math.sign(v);
      for (let k = 0; k < 90; k++) {
        const [p, q] = [l + (r - l) / 3, r - (r - l) / 3];
        if (s * (f(p) ?? Infinity) < s * (f(q) ?? Infinity)) r = q;
        else l = p;
      }
      const low = f((l + r) / 2);
      if (low == null) continue;
      if (Math.abs(low) < 1e-9 * Math.max(Math.abs(y[i - 2]!), Math.abs(v))) out.push((l + r) / 2);
      else if (low * v < 0) (cross(at[i - 2], (l + r) / 2), cross((l + r) / 2, at[i]));
    }
  }
  const eps = (x1 - x0) * 1e-9;
  return out
    .map((x) => Math.round(x * 1e6) / 1e6 || 0)
    .filter((x) => x >= x0 - eps && x <= x1 + eps)
    .sort((a, b) => a - b)
    .filter((x, i, l) => !i || x - l[i - 1] > 1.5e-6);
}
export const numbers = (c: Chart, k: 0 | 1) => c.cells.map((r) => r[k].trim().replace(",", ".").replace("−", "-")).filter(Boolean).map(Number).filter(Number.isFinite); // prettier-ignore
/** Pairs of numbers from the table, in the order of x. */
export const pairs = (c: Chart): [number, number][] =>
  c.cells
    .filter((r) => r[0].trim() && r[1].trim())
    .map((r) => r.map((s) => Number(s.replace(",", ".").replace("−", "-"))) as [number, number])
    .filter((r) => r.every(Number.isFinite))
    .sort((a, b) => a[0] - b[0]);
export const named = (c: Chart): [string, number][] =>
  c.cells
    .map((r) => [r[0].trim(), Number(r[1].replace(",", ".").replace("−", "-"))] as [string, number])
    .filter((r, i) => c.cells[i][1].trim() && Number.isFinite(r[1]));
/** What a histogram shows: where every class begins, and how many are in it. Numbers in both columns are the classes and how many; a single column is values that are counted here. */
export function classes(c: Chart): [number, number][] {
  const l = pairs(c);
  if (l.length) {
    const from = [...new Set(l.map((r) => r[0]))],
      many = (x: number) => l.reduce((n, r) => (Math.abs(r[0] - x) < step / 1000 ? n + r[1] : n), 0),
      step = from.length > 1 ? Math.min(...from.slice(1).map((x, i) => x - from[i])) : 1,
      at = from.map((x) => (x - from[0]) / step);
    // classes that nobody is in are shown empty, where all are equally wide
    const even = at.at(-1)! <= 40 && at.every((v) => Math.abs(v - Math.round(v)) < 1e-3);
    const all = even ? Array.from({ length: Math.round(at.at(-1)!) + 1 }, (_, i) => +(from[0] + i * step).toPrecision(12)) : from;
    return all.map((x) => [x, many(x)]);
  }
  const v = numbers(c, 1).length ? numbers(c, 1) : numbers(c, 0);
  if (!v.length) return [];
  const t = ticks(Math.min(...v), Math.max(...v) + 1e-9, Math.max(3, Math.ceil(Math.sqrt(v.length))));
  return t.slice(0, -1).map((a, i) => [a, v.filter((x) => x >= a && (x < t[i + 1] || (i == t.length - 2 && x == t[i + 1]))).length]);
}
/** The five numbers of a box plot: least, first quarter, middle, third quarter, greatest. */
export function five(l: number[]): number[] | null {
  if (!l.length) return null;
  const s = [...l].sort((a, b) => a - b),
    m = (a: number[]) => (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2),
    h = Math.floor(s.length / 2);
  return h ? [s[0], m(s.slice(0, h)), m(s), m(s.slice(-h)), s.at(-1)!] : [s[0], s[0], s[0], s[0], s[0]];
}
/** Round steps for an axis, about n of them. */
/** whole: no marks between whole numbers. */
export function ticks(lo: number, hi: number, n = 6, whole = false): number[] {
  if (!(hi > lo)) hi = lo + 1;
  const raw = (hi - lo) / n,
    p = 10 ** Math.floor(Math.log10(raw)),
    step = Math.max([1, 2, 5, 10].find((k) => k * p >= raw)! * p, whole ? 1 : 0),
    from = Math.floor(lo / step + 1e-9);
  return Array.from({ length: Math.ceil(hi / step - 1e-9) - from + 1 }, (_, i) => +((from + i) * step).toPrecision(12));
}
/** Where the labels of points stand, so that all can be read: how far to the side of the point, and how far down their upper edge is. They are 20 high. */
export function spread(l: { x: number; y: number; half: number }[], W: number, H: number): [number, number][] {
  const put: number[][] = [];
  return l.map(({ x, y, half }) => {
    // above it, below, at its sides, and then further away
    const ways = [0, 1, 2, 3, 4].flatMap(
      (k) =>
      [[0, -31 - k * 22], [0, 11 + k * 22], [half + 10, -10 - k * 22], [-half - 10, -10 - k * 22], [half + 10, -10 + k * 22], [-half - 10, -10 + k * 22]], // prettier-ignore
    );
    let best: { by: [number, number]; b: number[]; bad: number } | undefined;
    for (const [dx, dy] of ways) {
      // at the edges it moves in
      const mid = Math.min(W - half, Math.max(half, x + dx)),
        b = [mid - half, y + dy, mid + half, y + dy + 20],
        over = (o: number[]) => Math.max(0, Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * Math.max(0, Math.min(b[3], o[3]) - Math.max(b[1], o[1])),
        bad = put.reduce((n, o) => n + over(o), 0) + l.reduce((n, p) => n + over([p.x - 5, p.y - 5, p.x + 5, p.y + 5]), 0) + (b[1] < 0 || b[3] > H ? 1e6 : 0); // prettier-ignore
      if (!best || bad < best.bad) best = { by: [mid - x, dy], b, bad };
      if (!bad) break;
    }
    put.push(best!.b);
    return best!.by;
  });
}
