import type { Row } from "./math/row";
import { fromTex, textFromTex, textToTex, toTex } from "./math/tex";
import type { Problem, Sheet, Step } from "./model";
import type { Ari } from "./sheet/ari";
import { filled } from "./sheet/check";
import { lineOf } from "./sheet/fractions";
import { arcEnd, dist, marksOn, middle, newFig, seen, show, slope, steep, sweep, type Fig, type Inst, type Item, type P } from "./sheet/geo";
import { allLines, ends, get, kindOf, nameOf } from "./sheet/parts";
import { db, newId } from "./store";

const at = (p: P) => `(${show(p[0])}, ${show(p[1])})`;
const sides = (v: Item["tick"], what: string) =>
  Array.isArray(v)
    ? v
        .map((n, i) => n && `${n} ${what} on side ${i + 1}`)
        .filter(Boolean)
        .join(" and ")
    : v && `${v} ${what}`;
const TOOL: Record<string, string> = { ruler: "ruler", prot: "protractor", prot360: "round protractor", sq45: "set square of 45°", sq30: "set square of 30° and 60°", comp: "compass", div: "dividers", curve: "curve ruler", trace: "tracing paper" }; // prettier-ignore
const lies = (i: Inst) =>
  `${TOOL[i.k]} with its zero at ${at([i.x, i.y])}${i.r ? `, turned ${show(i.r)}° clockwise` : ""}${i.open ? `, open ${show(i.open)} cm` : ""}`;
/** The letters of points, one after the other, if every one of them has a letter that is seen. */
const abc = (f: Fig, ids?: (number | null)[]) => {
  const l = (ids ?? []).map((i) => {
    const q = i == null ? undefined : get(f, i);
    return q && !q.hide ? (q.n ?? "") : "";
  });
  return l.length && l.every(Boolean) ? l.join("") : "";
};
/** One thing of a figure with its letters and where it is drawn. What only marks or measures something is told after all of them. */
function item(s: Item, f: Fig): string {
  const p = s.p.map(at),
    n = s.n ? ` "${s.n}"` : "",
    l = s.t == "pt" ? "" : abc(f, s.at),
    of = l ? ` ${l}` : "",
    marks = [s.dash && "dashed", s.shade && "shaded", !l && sides(s.tick, "equality ticks"), !l && sides(s.arrow, "parallel marks")]
      .filter(Boolean)
      .join(", ");
  // words between two points, without a line of their own
  if (s.t == "seg" && s.bare) return s.n ? `${n.trim()} is written beside ${l || `the way from ${p[0]} to ${p[1]}`}` : "";
  const what = {
    pt: `point${n} at ${p[0]}`,
    lab: `label${n} at ${p[0]}`,
    seg: s.bend ? `arc${of}${n} from ${p[0]} through ${at(middle(s))} to ${p[1]}` : `line${of}${n} from ${p[0]} to ${p[1]}`,
    vec: `vector${of}${n} from ${p[0]} to ${p[1]}`,
    poly: `${s.bare ? "area" : l ? kindOf(s).toLowerCase() : "polygon"}${of}${n} with corners ${p.join(", ")}`,
    circ: `circle${n} around ${p[0]} through ${p[1]}`,
    ell: `ellipse${n} around ${p[0]}, half axes to ${p[1]} and ${p[2]}`,
    arc: `arc${n} around ${p[0]} from ${p[1]} against the clock to ${s.t == "arc" ? at(arcEnd(s)) : ""}`,
    sect: `sector${n} around ${p[0]} from ${p[1]} against the clock to ${s.t == "sect" ? at(arcEnd(s)) : ""}`,
    ang: `angle${n} at ${p[0]} between ${p[1]} and ${p[2]}`,
    right: `right-angle mark at ${p[0]}`,
    curve: `smooth curve through ${p.join(", ")}`,
  }[s.t];
  return what + (marks ? ` (${marks})` : "");
}
const lower = (t: string) => t.replace(/^./, (c) => c.toLowerCase());
/** What a figure means beyond where it is drawn: which point lies on what, and where lines cross. */
function lying(f: Fig): string[] {
  return f.items.flatMap((q) => {
    if (q.t != "pt" || q.hide || !q.n) return [];
    const s = q.on && get(f, q.on[0]),
      [a, b] = (q.x ?? []).map((i) => get(f, i));
    if (s) return [`${q.n} lies on ${s.t == "poly" ? `side ${abc(f, ends(s, Math.floor(q.on![1])))} of ` : ""}${lower(nameOf(f, s))}`];
    return a && b ? [`${q.n} is where ${lower(nameOf(f, a))} and ${lower(nameOf(f, b))} cross`] : [];
  });
}
/** The sizes and marks that are shown in a figure: only these are given, whatever the drawing measures. A size that only stays as it is, is not among them. */
function marked(f: Fig): string[] {
  const out: string[] = [];
  for (const s of f.items) {
    const [a, b, c] = s.p;
    if ((s.t == "seg" || s.t == "vec") && !s.bend && s.say) {
      const l = abc(f, s.at) || `the line from ${at(a)} to ${at(b)}`,
        m = slope(a, b);
      if (s.say.includes("len")) out.push(`${l} = ${show(dist(a, b))} cm`);
      if (s.say.includes("slope")) out.push(m == null ? `${l} is upright` : `the slope of ${l} = ${steep(m)}`);
    }
    const angle = s.at ? abc(f, [s.at[1], s.at[0], s.at[2]]) : "";
    if (s.t == "ang" && s.say?.includes("deg"))
      out.push(`${s.out ? "outer " : ""}${angle ? "∠" + angle : `the angle at ${at(a)}`} = ${show(sweep(a, b, c))}°`);
    if (s.t == "right") out.push(`${angle ? "∠" + angle : `the angle at ${at(a)}`} = 90° (marked as a right angle)`);
    if (s.t == "pt" && f.o && s.say?.includes("xy")) out.push(`${s.n ?? "a point"} is at x = ${steep(a[0] - f.o[0])}, y = ${steep(f.o[1] - a[1])}`);
  }
  for (const what of ["tick", "arrow"] as const) {
    const by = new Map<number, string[]>(),
      add = (n: number, l: string) => n && l && by.set(n, [...(by.get(n) ?? []), l]);
    for (const { s, side, e } of f.items.some((s) => s.at) ? allLines(f) : []) add(marksOn(s[what], side), abc(f, e));
    for (const s of f.items) if (s.t == "seg" && s.bare) add(marksOn(s[what], 0), abc(f, s.at));
    for (const l of by.values())
      if (l.length > 1) out.push(`${l.join(what == "tick" ? " = " : " ∥ ")} (marked as ${what == "tick" ? "equal" : "parallel"})`);
  }
  return out;
}
const written = (a: Ari) => (a.op && a.fr ? `written calculation with fractions, part by part: ${toTex(lineOf(a.fr))}${a.unit ? `\nunit: ${a.unit}` : ""}` : a.op ? `written calculation ${a.nums.join(` ${a.op} `)}\n${a.rows.map((r) => (r.t == "l" ? "-----" : r.c.map((c) => c || " ").join(""))).join("\n")}${a.op == "÷" ? `\nresult: ${a.q.join("")}` : ""}${a.unit ? `\nunit: ${a.unit}` : ""}` : "an empty calculation"); // prettier-ignore
/** A step in words that an AI can read. */
export function describe(s: Step): string {
  if (s.k == "text") return `text: ${textToTex(s.row, true)}`;
  if (s.k == "alg") return `formula: ${toTex(s.row)}`;
  if (s.k == "geo") {
    const f = s.fig,
      more = [["In it", lying(f)] as const, ["Marked in it", marked(f)] as const].flatMap(([t, l]) => (l.length ? [`. ${t}: ${l.join("; ")}`] : []));
    return `figure, in cm, y pointing down: ${
      [
        ...seen(f)
          .map((x) => item(x, f))
          .filter(Boolean),
        ...f.inst.map(lies),
      ].join("; ") || "empty"
    }${more.join("")}`;
  }
  if (s.k == "ari") return written(s.ari);
  const c = s.chart;
  if (c.t == "fx") return `a drawn graph, with axes x and y, of ${c.fs.map(toTex).join(" and ")}${Object.entries(c.abc).map(([k, v]) => `, ${k} = ${v}`).join("")}`; // prettier-ignore
  return `${{ line: "line chart", bars: "bar chart", hist: "histogram", pie: "pie chart", box: "box plot", scat: "scatter plot", nline: "number line" }[c.t]} of ${c.t == "nline" ? c.pts.map((p) => show(p[0])).join(", ") : [c.head, ...c.cells].filter((r) => r.some(Boolean)).map((r) => r.join(" | ")).join("; ")}`; // prettier-ignore
}
export const tell = (steps: Step[]) => steps.map((s, i) => `${i + 1}. ${describe(s)}`).join("\n") || "(nothing yet)";
/** The problem and the work on it, as every question to an AI begins. A step on a sheet without a problem stands alone. */
export const situation = (p: Problem["vers"][0] | null, steps: Step[]) =>
  `${p ? `PROBLEM\n${tell(p.steps)}${p.end.length ? `\nIts known result: ${toTex(p.end)}` : ""}` : "There is no given problem. Judge only what is written."}\n\nSOLUTION SO FAR\n${tell(steps)}`;

/* ----- what comes back from an AI is data: it becomes steps of the app, and what doesn't fit is left out ----- */
export type Told = { kind: string; body: string; shapes?: { type: string; points: number[]; name: string }[] };
const KIND: Record<string, [Item["t"], number]> = {
  line: ["seg", 2],
  polygon: ["poly", 3],
  circle: ["circ", 2],
  right_angle: ["right", 3],
  angle: ["ang", 3],
  vector: ["vec", 2],
  point: ["pt", 1],
  label: ["lab", 1],
};
export function heard(t: Told, ai = false): Step {
  const id = newId(),
    more = ai ? { ai } : {};
  if (t.kind == "figure") {
    const fig = newFig();
    for (const s of t.shapes ?? []) {
      const k = KIND[s.type],
        p = Array.from({ length: Math.floor(s.points.length / 2) }, (_, i): P => [s.points[2 * i], s.points[2 * i + 1]]);
      if (!k || p.length < k[1] || p.flat().some((v) => !Number.isFinite(v) || Math.abs(v) > 100)) continue;
      // the angle inside is meant, whichever side comes first; the name of a polygon is one letter for every corner
      if (k[0] == "ang" && sweep(p[0], p[1], p[2]) > 180) [p[1], p[2]] = [p[2], p[1]];
      const n = k[0] == "poly" && [...(s.name ?? "")].length != p.length ? "" : s.name;
      fig.items.push({
        id: fig.next++,
        t: k[0],
        p: k[0] == "poly" ? p.slice(0, 40) : p.slice(0, k[1]),
        ...(n ? { n: n.slice(0, 60) } : {}),
      });
    }
    return { k: "geo", fig, id, ...more };
  }
  return t.kind == "formula"
    ? { id, k: "alg", row: fromTex(t.body.replace(/^\$+|\$+$/g, "")), ...more }
    : { id, k: "text", row: textFromTex(t.body), ...more };
}
export const endOf = (s: string): Row => (s.trim() ? fromTex(s.replace(/^\$+|\$+$/g, "")) : []);
export type Found = { name: string; level: number; steps: Told[]; end: string };
export type Card = { t: string; d: 1 | 2 | 3; steps: Step[]; end: string; no?: number };
export const card = (f: Found): Card => ({
  t: f.name.trim() || "A problem",
  d: Math.min(3, Math.max(1, Math.round(f.level) || 2)) as 1 | 2 | 3,
  steps: f.steps.map((s) => heard(s)),
  end: f.end,
});
export type Answer = { say: string; problems: (Partial<Found> & { old?: number })[] };
const sound = (s: Told) => typeof s.kind == "string" && typeof s.body == "string" && (s.shapes ?? []).every((x) => Array.isArray(x.points));
/** The problems of an answer. One that stays as it is comes only as its number in the list now. */
export function readProblems(a: Partial<Answer>, now: Found[], half: boolean): Found[] {
  const l = a.problems ?? [];
  return l.flatMap((p, i) => {
    const writing = half && a.say == null && i == l.length - 1,
      // the last step can still be half a formula
      steps = (p.steps ?? []).slice(0, writing ? -1 : undefined).filter(sound);
    if (p.old && !p.steps?.length) return now[p.old - 1] ?? [];
    return steps.length || (writing && p.name) ? [{ name: p.name ?? "", level: p.level ?? 2, end: p.end ?? "", steps }] : [];
  });
}

export const versionOf = (no: number | null, v: number) => (no == null ? null : (db.problems.get(no)?.vers[v] ?? null));

/* ----- a sheet at a glance ----- */
const HIGH: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "−": "⁻" };
/** A formula in one plain line, for the eye: x² − 5x + 6 = 0. */
function glance(row: Row, inText = false): string {
  const all = (r: Row) => glance(r),
    // what is more than one number or letter needs brackets
    one = (r: Row) => (r.length < 2 || r.every((p) => typeof p == "string" && /^[\d.]$/.test(p)) || (r.length < 4 && r.every((p) => typeof p == "string" && /^[\da-z]$/i.test(p))) ? all(r) : `(${all(r)})`), // prettier-ignore
    t = row
      .map((p, i): string => {
        if (typeof p == "string") return p;
        if (p.k == "m") return glance(p.a);
        // 1 1/2, and not 11/2
        if (p.k == "frac") return (typeof row[i - 1] == "string" && /\d/.test(row[i - 1] as string) ? " " : "") + `${one(p.a)}/${one(p.b)}`;
        if (p.k == "root") return `√${one(p.a)}`;
        if (p.k == "sup") return p.a.every((x) => typeof x == "string" && x in HIGH) ? p.a.map((x) => HIGH[x as string]).join("") : `^${one(p.a)}`;
        if (p.k == "sub") return `_${one(p.a)}`;
        if (p.k == "vec") return all(p.a);
        if (p.k == "brk") return p.l + all(p.a) + p.r;
        if (p.k == "big") return `${p.s} `;
        return `(${p.rows.map((r) => r.map(all).join(" ")).join("; ")})`;
      })
      .join("");
  return inText ? t : t.replace(/\s*([=≠≈<>≤≥+×÷])\s*/g, " $1 ").replace(/([^\s(=+×÷−])\s*−\s*/g, "$1 − ").trim(); // prettier-ignore
}
function stepAtAGlance(s: Step): string {
  if (!filled(s)) return "";
  if (s.k == "text" || s.k == "alg") return glance(s.row, s.k == "text");
  if (s.k == "ari") return !s.ari.op ? "" : s.ari.fr ? glance(lineOf(s.ari.fr.slice(0, 1))) : s.ari.nums.join(` ${s.ari.op} `);
  if (s.k == "geo") {
    const l = seen(s.fig),
      x = l.find((i) => i.t != "pt" && !i.bare) ?? l[0];
    return !x ? "" : x.at || ["pt", "lab"].includes(x.t) ? nameOf(s.fig, x) : kindOf(x);
  }
  const c = s.chart;
  return c.t == "fx" ? `Graph of y = ${c.fs.map((f) => glance(f[0] == "y" ? f.slice(2) : f)).join(", ")}` : CHART[c.t];
}
const CHART = { line: "Line chart", bars: "Bar chart", hist: "Histogram", pie: "Pie chart", box: "Box plot", scat: "Scatter plot", nline: "Number line", fx: "Graph" }; // prettier-ignore
/** What stands on a sheet, in one line beside its name: one's first own steps, or the names of its problems. */
export function firstWords(s: Sheet): string {
  let t = "";
  for (const e of s.entries) {
    const title = e.no == null ? null : db.problems.get(e.no)?.t;
    for (const x of e.no == null ? e.steps.slice(0, 12).map(stepAtAGlance) : [title == s.n ? "" : title]) {
      const w = x?.replace(/\s+/g, " ").trim();
      if (w) t += (t ? ", " : "") + w;
      if (t.length > 120) return t.slice(0, 120) + "…";
    }
  }
  return t;
}
