/** Figures, in centimeters. A shape is only its points; all else follows from them. */
export type P = [number, number];
export type Kind = "pt" | "seg" | "vec" | "poly" | "circ" | "ell" | "arc" | "sect" | "ang" | "lab" | "curve" | "right";
export type Item = {
  id: number;
  t: Kind;
  p: P[];
  /** What is written at it: the letter of a point, or the words of a label. */
  n?: string;
  c?: number;
  w?: number;
  dash?: boolean;
  shade?: boolean;
  /** Marks for equal and for parallel lines: how many every side has. One number counts for all sides. */
  tick?: number | number[];
  arrow?: number | number[];
  /** How far the middle of a line is pulled to its side, in lengths from end to end. A line without it is straight. */
  bend?: number;
  /** Shapes with the same number are one group. */
  g?: number;
};
export type Inst = { id: number; k: string; x: number; y: number; r: number; open?: number };
export type Fig = { w: number; h: number; items: Item[]; inst: Inst[]; next: number };
export const newFig = (): Fig => ({ w: 15, h: 9, items: [], inst: [], next: 1 });

export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const EPS = 1e-6;
export const same = (a: P, b: P) => dist(a, b) < EPS;
const plus = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const minus = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const times = (a: P, k: number): P => [a[0] * k, a[1] * k];
/** Turned around o; a positive angle turns against the clock, as on paper. */
export const turn = (p: P, o: P, deg: number): P => {
  const r = (-deg * Math.PI) / 180,
    [x, y] = minus(p, o);
  return [o[0] + x * Math.cos(r) - y * Math.sin(r), o[1] + x * Math.sin(r) + y * Math.cos(r)];
};
const heading = (o: P, a: P) => (Math.atan2(o[1] - a[1], a[0] - o[0]) * 180) / Math.PI;
/** The angle from oa to ob, against the clock, 0 to 360. */
export const sweep = (o: P, a: P, b: P) => (heading(o, b) - heading(o, a) + 720) % 360;
/** The angle between two lines that meet, 0 to 180. */
export const angle = (o: P, a: P, b: P) => {
  const s = sweep(o, a, b);
  return s > 180 ? 360 - s : s;
};

/** What a tool puts on the sheet, drawn from one corner to the other. */
export function shape(tool: string, a: P, b: P): Pick<Item, "t" | "p"> {
  let [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])],
    [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
  // drawn straight sideways or down it gets its other side too, around the line that was drawn
  const wide = (u: number, l: number): [number, number] => [Math.max(0, u - l / 2), Math.max(0, u - l / 2) + l];
  if (y1 - y0 < 0.3) [y0, y1] = wide(mid(a, b)[1], (x1 - x0) * 0.75);
  else if (x1 - x0 < 0.3) [x0, x1] = wide(mid(a, b)[0], (y1 - y0) * 0.75);
  const at = (...l: P[]): P[] => l.map(([u, v]) => [x0 + u * (x1 - x0), y0 + v * (y1 - y0)]);
  const m: P = mid([x0, y0], [x1, y1]);
  if (tool == "rect") return { t: "poly", p: at([0, 0], [1, 0], [1, 1], [0, 1]) };
  if (tool == "tri") return { t: "poly", p: at([0.4, 0], [1, 1], [0, 1]) };
  if (tool == "poly") return { t: "poly", p: at([0.1, 0.25], [0.55, 0], [1, 0.4], [0.8, 1], [0.1, 0.9]) };
  if (tool == "para") return { t: "poly", p: at([0.25, 0], [1, 0], [0.75, 1], [0, 1]) };
  if (tool == "trap") return { t: "poly", p: at([0.25, 0], [0.75, 0], [1, 1], [0, 1]) };
  if (tool == "reg") return { t: "poly", p: regular(m, [m[0] + Math.min(x1 - x0, y1 - y0) / 2, m[1]], 6) };
  if (tool == "ell") return { t: "ell", p: [m, [x1, m[1]], [m[0], y0]] };
  if (tool == "circ") return { t: "circ", p: [a, b] };
  if (tool == "arc" || tool == "sect") return { t: tool, p: [a, b, turn(b, a, 60)] };
  if (tool == "ang") return { t: "ang", p: [a, b, turn(b, a, 45)] };
  if (tool == "pt" || tool == "lab") return { t: tool, p: [a] };
  return { t: tool == "vec" ? "vec" : "seg", p: [a, b] };
}
export const regular = (o: P, first: P, n: number): P[] => Array.from({ length: n }, (_, i) => turn(first, o, (i * 360) / n));

/** How far a line has to be bent, so that its middle comes as near to a point as it can. */
export const bent = (s: Item, to: P): number => {
  const [a, b] = s.p,
    [x, y] = minus(b, a),
    [u, v] = minus(to, mid(a, b));
  return (v * x - u * y) / (x * x + y * y || 1);
};
/** The middle of a line, also of one that is bent. */
export const middle = ({ p: [a, b], bend = 0 }: Item): P => plus(mid(a, b), [(a[1] - b[1]) * bend, (b[0] - a[0]) * bend]);
/** A bent line as the arc that it is; any other shape as it stands. */
export function bowed(s: Item): Item {
  const [a, b] = s.p;
  if (!s.bend || same(a, b)) return s;
  const m = middle(s),
    // from its middle, the center lies on the other side of what connects the ends
    o = plus(m, times(minus(mid(a, b), m), (0.25 + s.bend ** 2) / (2 * s.bend ** 2)));
  return { ...s, t: "arc", p: sweep(o, a, m) < sweep(o, a, b) ? [o, a, b] : [o, b, a] };
}
/** The straight lines of a shape. */
export const lines = (s: Item): [P, P][] =>
  (s.t == "seg" && !s.bend) || s.t == "vec"
    ? [[s.p[0], s.p[1]]]
    : s.t == "poly"
      ? s.p.map((a, i) => [a, s.p[(i + 1) % s.p.length]])
      : s.t == "ang" || s.t == "sect"
        ? [[s.p[0], s.p[1]], [s.p[0], s.t == "ang" ? s.p[2] : arcEnd(s)]] // prettier-ignore
        : [];
/** How many marks a side has. */
export const marksOn = (v: number | number[] | undefined, side: number) => (Array.isArray(v) ? (v[side] ?? 0) : (v ?? 0));
/** One more mark on one side, and after the third none. A side has marks of one kind only. */
export function marked(s: Item, what: "tick" | "arrow", side: number): Pick<Item, "tick" | "arrow"> {
  const all = (v: Item["tick"], to: number) => {
    const l = lines(s).map((_, i) => (i == side ? to : marksOn(v, i)));
    return l.some(Boolean) ? (l.length == 1 ? l[0] : l) : undefined;
  };
  const n = (marksOn(s[what], side) + 1) % 4;
  return what == "tick" ? { tick: all(s.tick, n), arrow: all(s.arrow, 0) } : { arrow: all(s.arrow, n), tick: all(s.tick, 0) };
}
/** The marks across the middle of a line: ticks for equal sides, arrows for parallel ones. */
export function markLines(a: P, b: P, n: number, arrow: boolean): P[][] {
  const m = mid(a, b),
    raw = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    // the arrows of parallel lines point the same way, wherever each line begins
    deg = raw > 90 ? raw - 180 : raw <= -90 ? raw + 180 : raw,
    one: P[] = arrow ? [[-0.1, -0.15], [0.08, 0], [-0.1, 0.15]] : [[0, -0.17], [0, 0.17]]; // prettier-ignore
  return Array.from({ length: n }, (_, i) => one.map(([x, y]) => turn(plus(m, [x + (i - (n - 1) / 2) * 0.17, y]), m, -deg)));
}
/** The middle of the letter of a corner: it stands outside of the figure. */
export function cornerAt(p: P[], i: number): P {
  const m = times(p.reduce(plus, [0, 0]), 1 / p.length),
    l = dist(p[i], m) || 1;
  return plus(p[i], times(minus(p[i], m), 0.42 / l));
}
const LETTER = "(\\p{Lu}[\\d₀-₉'′]*)",
  ONE = new RegExp(`^${LETTER}$`, "u"),
  ENDS = new RegExp(`^${LETTER}${LETTER}$`, "u");
/** The letters a shape has at its own points. A line has them when it is named by its two ends, "AB"; any other name stands at its middle. */
export const lettersOf = (s: Item): string[] =>
  s.t == "pt"
    ? [s.n ?? ""]
    : s.t == "poly"
      ? [...(s.n ?? "")].slice(0, s.p.length)
      : s.t == "seg" || s.t == "vec"
        ? (ENDS.exec(s.n ?? "")?.slice(1) ?? [])
        : [];
/** The letters a shape writes: the point, the letter, and where its middle is. What a point, a polygon or an earlier line already writes there is left out. */
export function written(s: Item, all: Item[]): { p: P; n: string; at: P }[] {
  const place = (x: Item) => ["pt", "poly"].indexOf(x.t) + 1 || 3,
    before = all.filter((x) => place(x) < place(s) || (place(x) == place(s) && all.indexOf(x) < all.indexOf(s)));
  return lettersOf(s).flatMap((n, i) =>
    !n || before.some((x) => lettersOf(x).some((m, j) => m == n && same(x.p[j], s.p[i])))
      ? []
      : [{ p: s.p[i], n, at: s.t == "poly" ? cornerAt(s.p, i) : beside(s.p[i], all) }],
  );
}
/** The middle of the letter of a point: away from the lines that end there. */
function beside(p: P, all: Item[]): P {
  const ways = all
      .flatMap((s) => (s.bend ? s.p.map((q) => [q, middle(s)]) : lines(s)))
      .flatMap(([a, b]) => (same(a, p) ? [minus(b, p)] : same(b, p) ? [minus(a, p)] : []))
      .map((w) => times(w, 1 / (Math.hypot(...w) || 1))),
    sum = ways.reduce(plus, [0, 0]),
    l = Math.hypot(...sum);
  if (!ways.length) return plus(p, [-0.3, -0.43]);
  // where a line goes straight on, the letter stands beside it
  return plus(p, l > 0.2 ? times(sum, -0.45 / l) : times(turn(ways[0], [0, 0], 90), 0.45));
}
/** Gives a shape its name. A point has only one letter, so everything that has a letter there takes the new one. */
export function named(f: Fig, s: Item, n: string) {
  s.n = n;
  const mine = lettersOf(s),
    rest = f.items.filter((x) => x != s),
    has = (p: P, c: string) => rest.some((x) => lettersOf(x).some((m, i) => m == c && same(x.p[i], p)));
  // a line is the same from both ends: it is turned so that its name fits the letters that are there
  if (s.t == "seg" && mine.length && (has(s.p[1], mine[0]) || has(s.p[0], mine[1]))) {
    s.p = [s.p[1], s.p[0]];
    if (s.bend) s.bend = -s.bend;
  }
  for (const x of rest) {
    const l = lettersOf(x);
    x.p.forEach((q, i) => {
      const c = mine[s.p.findIndex((p) => same(p, q))] ?? "";
      if (!ONE.test(c) || (!l[i] && x.t != "pt") || (x.t == "poly" && c.length > 1)) return;
      l[i] = c;
      x.n = l.join("");
    });
  }
}
/** Where the name of an angle is written: in the middle of it, behind the arc, and further out where the name lies along the way. */
export function nameAt(s: Item): P {
  const [o, a, b] = s.p,
    way = minus(turn([o[0] + 1, o[1]], o, heading(o, a) + sweep(o, a, b) / 2), o),
    // a letter is about 0.27 cm wide and 0.36 cm high, and a text is placed by its baseline
    far = 1.05 + Math.abs(way[0]) * (s.n ?? "").length * 0.135 + Math.abs(way[1]) * 0.18;
  return plus(o, [way[0] * far, way[1] * far + 0.18]);
}
/** Points around all that is drawn of a shape: a round one goes beyond its own points. */
export function extent(shape: Item): P[] {
  const s = bowed(shape),
    [o, a, b] = s.p;
  if (s.t == "circ" || s.t == "ell") {
    const u = minus(a, o),
      k = s.t == "ell" ? dist(o, b) / (dist(o, a) || 1) : 1,
      // the other axis stands upright on the first
      half: P = [Math.hypot(u[0], u[1] * k), Math.hypot(u[1], u[0] * k)];
    return [minus(o, half), plus(o, half)];
  }
  if (s.t == "arc" || s.t == "sect") {
    const all = sweep(o, a, b);
    return [...(s.t == "sect" ? [o] : []), ...Array.from({ length: 25 }, (_, i) => turn(a, o, (all * i) / 24))];
  }
  return s.p;
}
/** The room of every instrument around its own zero: from where, how wide and how high. */
export const LIES: Record<string, [number, number, number, number]> = {
  prot: [-5.2, -5.2, 10.4, 6.1],
  prot360: [-4.7, -4.7, 9.4, 9.4],
  sq45: [-0.4, -7.1, 7.6, 7.5],
  comp: [-0.8, -9.4, 4.2, 9.7],
  sq30: [-0.4, -5.8, 10.4, 6.1],
  curve: [-0.4, -0.4, 13, 4],
  div: [-1.1, -9.4, 4.2, 9.7],
  ruler: [-0.6, -0.1, 14.2, 1.5],
  trace: [-0.2, -0.2, 7, 6],
};
/** The corners of an instrument where it lies. */
export function reach(i: Inst): P[] {
  const [x, y, w, h] = LIES[i.k],
    more = i.open == null ? 0 : i.open - 2.6;
  return ([[x, y], [x + w + more, y], [x + w + more, y + h], [x, y + h]] as P[]).map((p) => turn(plus(p, [i.x, i.y]), [i.x, i.y], -i.r)); // prettier-ignore
}
/** The end of an arc lies on its circle, wherever its handle is. */
export const arcEnd = (s: Item): P => {
  const r = dist(s.p[0], s.p[1]),
    l = dist(s.p[0], s.p[2]) || 1;
  return plus(s.p[0], times(minus(s.p[2], s.p[0]), r / l));
};
export const foot = (p: P, a: P, b: P, within = true): P => {
  const d = minus(b, a),
    l = d[0] ** 2 + d[1] ** 2 || 1;
  let t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l;
  if (within) t = Math.max(0, Math.min(1, t));
  return plus(a, times(d, t));
};
export function crossing([a, b]: [P, P], [c, d]: [P, P], within = true): P | null {
  const r = minus(b, a),
    s = minus(d, c),
    det = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(det) < 1e-9) return null;
  const q = minus(c, a),
    t = (q[0] * s[1] - q[1] * s[0]) / det,
    u = (q[0] * r[1] - q[1] * r[0]) / det;
  return within && (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) ? null : plus(a, times(r, t));
}
const lineCircle = ([a, b]: [P, P], o: P, r: number): P[] => {
  const f = foot(o, a, b, false),
    h = dist(o, f);
  if (h > r + EPS) return [];
  const k = Math.sqrt(Math.max(0, r * r - h * h)),
    l = dist(a, b) || 1,
    u = times(minus(b, a), k / l);
  const both = k < EPS ? [f] : [minus(f, u), plus(f, u)];
  return both.filter((p) => dist(p, foot(p, a, b)) < 1e-5);
};
const circles = (o: P, r: number, q: P, s: number): P[] => {
  const d = dist(o, q);
  if (d < EPS || d > r + s + EPS || d < Math.abs(r - s) - EPS) return [];
  const x = (d * d + r * r - s * s) / 2 / d,
    h = Math.sqrt(Math.max(0, r * r - x * x)),
    u = times(minus(q, o), 1 / d),
    m = plus(o, times(u, x));
  return h < EPS ? [m] : [plus(m, [-u[1] * h, u[0] * h]), plus(m, [u[1] * h, -u[0] * h])];
};
/** Where two shapes meet. */
export function meet(a: Item, b: Item): P[] {
  const round = (s: Item) => (s.t == "circ" ? dist(s.p[0], s.p[1]) : 0);
  const out: P[] = [];
  for (const l of lines(a)) for (const m of lines(b)) out.push(...[crossing(l, m)].filter((p) => p != null));
  if (round(b)) for (const l of lines(a)) out.push(...lineCircle(l, b.p[0], round(b)));
  if (round(a)) for (const l of lines(b)) out.push(...lineCircle(l, a.p[0], round(a)));
  if (round(a) && round(b)) out.push(...circles(a.p[0], round(a), b.p[0], round(b)));
  return out.filter((p, i) => out.findIndex((q) => dist(p, q) < 1e-5) == i);
}

/** The tangents from a point to a circle: one if it lies on it, two from outside. */
export function tangents(o: P, r: number, p: P): [P, P][] {
  const d = dist(o, p);
  if (Math.abs(d - r) < 0.05) {
    const u = times(minus(p, o), 1 / (d || 1)),
      v: P = [-u[1] * 3, u[0] * 3];
    return [[minus(p, v), plus(p, v)]];
  }
  if (d < r) return [];
  return circles(o, r, mid(o, p), d / 2).map((t) => [p, t]);
}

/** The letters of a line become points of their own, so that they stay when the line is cut or becomes a side. */
export function loosen(f: Fig, s: Item) {
  const l = lettersOf(s);
  l.forEach((n, i) => {
    if (!f.items.some((x) => x.t == "pt" && same(x.p[0], s.p[i]))) f.items.push({ id: f.next++, t: "pt", p: [s.p[i]], n });
  });
  if (l.length) delete s.n;
}
/** Puts a new line on the sheet. Where lines cross, each is cut, so that every section can be chosen on its own. */
export function addLine(f: Fig, a: P, b: P, more: Partial<Item> = {}) {
  const cuts: P[] = [];
  for (const s of [...f.items]) {
    if (s.t != "seg" || s.bend) continue;
    const x = crossing([a, b], [s.p[0], s.p[1]]);
    if (!x) continue;
    cuts.push(x);
    if (dist(x, s.p[0]) < 1e-4 || dist(x, s.p[1]) < 1e-4) continue;
    loosen(f, s);
    f.items.push({ ...s, id: f.next++, p: [x, s.p[1]] });
    s.p = [s.p[0], x];
  }
  const at = [a, ...cuts.sort((p, q) => dist(a, p) - dist(a, q)), b].filter((p, i, l) => !i || dist(p, l[i - 1]) > 1e-4);
  const ids: number[] = [];
  for (let i = 1; i < at.length; i++) {
    ids.push(f.next);
    f.items.push({ id: f.next++, t: "seg", p: [at[i - 1], at[i]], ...more });
  }
  return ids;
}
/** The corners, in order, if these lines close up to one figure. */
export function loop(l: Item[]): P[] | null {
  if (l.length < 3 || l.some((s) => s.t != "seg" || s.bend)) return null;
  const rest = l.slice(1),
    out: P[] = [l[0].p[0]];
  let now = l[0].p[1];
  while (rest.length) {
    out.push(now);
    const i = rest.findIndex((s) => dist(s.p[0], now) < 1e-4 || dist(s.p[1], now) < 1e-4);
    if (i < 0) return null;
    const [s] = rest.splice(i, 1);
    now = dist(s.p[0], now) < 1e-4 ? s.p[1] : s.p[0];
  }
  return dist(now, out[0]) < 1e-4 && out.every((p, i) => out.findIndex((q) => dist(p, q) < 1e-4) == i) ? out : null;
}
export const isRect = (p: P[]) => p.length == 4 && p.every((_, i) => Math.abs(angle(p[i], p[(i + 3) % 4], p[(i + 1) % 4]) - 90) < 1e-4);
/** Four corners that are nearly those of a rectangle. */
export const nearlyRect = (p: P[]) =>
  p.length == 4 && !isRect(p) && p.every((_, i) => Math.abs(angle(p[i], p[(i + 3) % 4], p[(i + 1) % 4]) - 90) < 9);
export function straighten(p: P[]): P[] {
  const o = times(p.reduce(plus), 1 / 4),
    lean = Math.atan2(p[1][1] - p[0][1] + p[2][1] - p[3][1], p[1][0] - p[0][0] + p[2][0] - p[3][0]),
    w = (dist(p[0], p[1]) + dist(p[2], p[3])) / 4,
    h = (dist(p[1], p[2]) + dist(p[3], p[0])) / 4,
    u: P = [Math.cos(lean), Math.sin(lean)],
    v: P = times([-u[1], u[0]], Math.sign((p[1][0] - p[0][0]) * (p[2][1] - p[1][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[1][0])) || 1);
  return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => plus(o, plus(times(u, x), times(v, y)))); // prettier-ignore
}

/** The next letter that no point has: A to Z, then A1. */
export const nextLetter = (f: Fig) => {
  const used = new Set(f.items.flatMap((s) => [s.n, ...lettersOf(s)]));
  for (let i = 0; ; i++) {
    const n = String.fromCharCode(65 + (i % 26)) + (i > 25 ? Math.floor(i / 26) : "");
    if (!used.has(n)) return n;
  }
};
/** Where the pointer is drawn to, and the word for it. */
export function snap(f: Fig, p: P, except: number[] = [], from?: P, squares = false): { p: P; word: string } | null {
  const near = 0.32,
    // one square is one centimeter; they are seen, so their corners need no word
    corner = squares && { p: p.map(Math.round) as P, word: "" },
    all = f.items.filter((s) => !except.includes(s.id)),
    found: { p: P; word: string; d: number }[] = [];
  const add = (q: P, word: string, less = 0) => {
    const d = dist(p, q);
    if (d < near) found.push({ p: q, word, d: d + less });
  };
  for (const s of all) {
    if (s.t == "lab" || s.t == "right") continue;
    s.p.forEach((q, i) => add(q, !i && ["circ", "ell", "arc", "sect"].includes(s.t) ? "center" : "point"));
    for (const [a, b] of lines(s)) add(mid(a, b), "midpoint", 0.05);
    if (s.bend) add(middle(s), "midpoint", 0.05);
  }
  const shapes = all.filter((s) => lines(s).length || s.t == "circ");
  // shortcut: every pair of shapes is looked at; with some hundred shapes on one figure, only those near the pointer should be
  for (let i = 0; i < shapes.length; i++) for (let j = 0; j < i; j++) for (const q of meet(shapes[i], shapes[j])) add(q, "crossing", 0.02);
  const best = found.sort((a, b) => a.d - b.d)[0];
  if (best) return best;
  for (const s of all)
    for (const [a, b] of lines(s))
      if (dist(p, foot(p, a, b)) < 0.18) return corner && same(corner.p, foot(corner.p, a, b)) ? corner : { p: foot(p, a, b), word: "on the line" };
  for (const s of all)
    if (s.t == "circ" && Math.abs(dist(p, s.p[0]) - dist(s.p[0], s.p[1])) < 0.18)
      return { p: plus(s.p[0], times(minus(p, s.p[0]), dist(s.p[0], s.p[1]) / dist(p, s.p[0]))), word: "on the circle" };
  if (corner) return corner;
  if (from && dist(p, from) > 0.5) {
    if (Math.abs(p[1] - from[1]) < 0.15) return { p: [p[0], from[1]], word: "level" };
    if (Math.abs(p[0] - from[0]) < 0.15) return { p: [from[0], p[1]], word: "90°" };
  }
  return null;
}
/** How far a point is from what is drawn of a shape. */
export function away(shape: Item, p: P): number {
  const s = bowed(shape);
  if (s.t == "pt" || s.t == "lab" || s.t == "right") return dist(s.p[0], p) - (s.t == "lab" ? 0.35 : 0);
  const straight = lines(s).map(([a, b]) => dist(p, foot(p, a, b)));
  if (s.t == "circ") straight.push(Math.abs(dist(p, s.p[0]) - dist(s.p[0], s.p[1])));
  if (s.t == "arc" || s.t == "sect") {
    const inside = sweep(s.p[0], s.p[1], p) <= sweep(s.p[0], s.p[1], s.p[2]);
    straight.push(inside ? Math.abs(dist(p, s.p[0]) - dist(s.p[0], s.p[1])) : Math.min(dist(p, s.p[1]), dist(p, arcEnd(s))));
  }
  if (s.t == "ell") {
    const a = dist(s.p[0], s.p[1]) || 1,
      b = dist(s.p[0], s.p[2]) || 1,
      q = turn(p, s.p[0], -heading(s.p[0], s.p[1]));
    straight.push(Math.abs(Math.hypot((q[0] - s.p[0][0]) / a, (q[1] - s.p[0][1]) / b) - 1) * Math.min(a, b));
  }
  if (s.t == "curve") for (let i = 1; i < s.p.length; i++) straight.push(dist(p, foot(p, s.p[i - 1], s.p[i])));
  return Math.min(...straight);
}

/** What can be typed for a shape: its name, how big it is, and how it takes a new size. */
export function sizes(s: Item): { n: string; unit: string; v: number; set: (v: number) => P[] }[] {
  const [o, a, b] = s.p,
    far = (from: P, to: P, l: number) => plus(from, times(minus(to, from), l / (dist(from, to) || 1)));
  if (s.t == "seg" || s.t == "vec") {
    const [c, u, w] = bowed(s).p,
      long = s.bend ? (dist(c, u) * sweep(c, u, w) * Math.PI) / 180 : dist(o, a);
    return [{ n: "Length", unit: "cm", v: long, set: (v) => [o, far(o, a, (dist(o, a) * v) / (long || 1))] }];
  }
  if (s.t == "circ") return [{ n: "Radius", unit: "cm", v: dist(o, a), set: (v) => [o, far(o, a, v)] }];
  if (s.t == "arc" || s.t == "sect")
    return [
      { n: "Radius", unit: "cm", v: dist(o, a), set: (v) => [o, far(o, a, v), far(o, b, v)] },
      { n: "Angle", unit: "°", v: sweep(o, a, b), set: (v) => [o, a, turn(a, o, v)] },
    ];
  if (s.t == "ang") return [{ n: "Angle", unit: "°", v: sweep(o, a, b), set: (v) => [o, a, far(o, turn(a, o, v), dist(o, b))] }];
  if (s.t == "ell")
    return [
      { n: "Half width", unit: "cm", v: dist(o, a), set: (v) => [o, far(o, a, v), b] },
      { n: "Half height", unit: "cm", v: dist(o, b), set: (v) => [o, a, far(o, b, v)] },
    ];
  if (s.t == "poly" && isRect(s.p))
    return [
      { n: "Width", unit: "cm", v: dist(o, a), set: (v) => [o, far(o, a, v), plus(far(o, a, v), minus(b, a)), s.p[3]] },
      { n: "Height", unit: "cm", v: dist(a, b), set: (v) => [o, a, far(a, b, v), far(o, s.p[3], v)] },
    ];
  return [];
}
export const moved = (s: Item, d: P): P[] => s.p.map((p) => plus(p, d));
export const reflected = (p: P, [a, b]: [P, P]): P => minus(times(foot(p, a, b, false), 2), p);
/** A shape in the mirror. What is counted against the clock then runs the other way, so its two ends change places. */
export function mirrored(s: Item, line: [P, P]): P[] {
  const [o, a, b] = (s.t == "arc" || s.t == "sect" ? [s.p[0], s.p[1], arcEnd(s)] : s.p).map((p) => reflected(p, line));
  return ["arc", "sect", "ang"].includes(s.t) ? [o, b, a] : s.p.map((p) => reflected(p, line));
}
/** The same for all of the shape: a bent line then bends to the other side. */
export const mirror = (s: Item, line: [P, P]): Item => ({ ...s, p: mirrored(s, line), ...(s.bend ? { bend: -s.bend } : {}) });
/** How far shapes can be moved, so that they stay on their figure. */
export function within(f: Pick<Fig, "w" | "h">, l: Item[], by: P): P {
  const all = l.flatMap(extent);
  return by.map((d, k) => {
    const lo = -Math.min(...all.map((p) => p[k])),
      hi = [f.w, f.h][k] - Math.max(...all.map((p) => p[k]));
    return lo > hi ? d : Math.min(hi, Math.max(lo, d));
  }) as P;
}
/** What of a figure is seen: a label that nobody wrote on is not. */
export const seen = (f: Fig) => f.items.filter((s) => s.t != "lab" || s.n?.trim());
/** How far down the shapes go. */
export const depth = (f: Fig) =>
  Math.max(
    0,
    ...seen(f)
      .flatMap(extent)
      .map((p) => p[1]),
  );
export const enlarged = (p: P, o: P, k: number): P => plus(o, times(minus(p, o), k));
export const center = (l: Item[]): P => {
  const all = l.flatMap((s) => s.p);
  return times(all.reduce(plus, [0, 0]), 1 / (all.length || 1));
};
/** A smooth line through points, as the curve ruler draws it. */
export const smooth = (p: P[]): string => {
  if (p.length < 2) return "";
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    d += `C${plus(b, times(minus(c, a), 1 / 6))} ${minus(c, times(minus(e, b), 1 / 6))} ${c}`;
  }
  return d;
};
/** Numbers as the app shows them: at most one place after the point, none when it is whole. */
export const show = (v: number) => String(Math.round(v * 10) / 10);
