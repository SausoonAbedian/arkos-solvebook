import type { Row } from "./math/row";
import { fromTex, textFromTex, textToTex, toTex } from "./math/tex";
import type { Problem, Step } from "./model";
import type { Ari } from "./sheet/ari";
import { arcEnd, middle, newFig, said, seen, show, sweep, type Inst, type Item, type P } from "./sheet/geo";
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
function item(s: Item): string {
  const p = s.p.map(at),
    n = s.n ? ` "${s.n}"` : "",
    marks = [s.dash && "dashed", s.shade && "shaded", sides(s.tick, "equality ticks"), sides(s.arrow, "parallel marks")].filter(Boolean).join(", ");
  const what = {
    pt: `point${n} at ${p[0]}`,
    lab: `label${n} at ${p[0]}`,
    seg: s.bend ? `arc${n} from ${p[0]} through ${at(middle(s))} to ${p[1]}` : `line${n} from ${p[0]} to ${p[1]}`,
    vec: `vector${n} from ${p[0]} to ${p[1]}`,
    poly: `polygon${n} with corners ${p.join(", ")}`,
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
const written = (a: Ari) => (a.op ? `written calculation ${a.nums.join(` ${a.op} `)}\n${a.rows.map((r) => (r.t == "l" ? "-----" : r.c.map((c) => c || " ").join(""))).join("\n")}${a.op == "÷" ? `\nresult: ${a.q.join("")}` : ""}${a.unit ? `\nunit: ${a.unit}` : ""}` : "an empty calculation"); // prettier-ignore
/** A step in words that an AI can read. */
export function describe(s: Step): string {
  if (s.k == "text") return `text: ${textToTex(s.row, true)}`;
  if (s.k == "alg") return `formula: ${toTex(s.row)}`;
  if (s.k == "geo") return `figure, in cm, y pointing down: ${[...seen(said(s.fig)).map(item), ...s.fig.inst.map(lies)].join("; ") || "empty"}`;
  if (s.k == "ari") return written(s.ari);
  const c = s.chart;
  if (c.t == "fx") return `graph of ${c.fs.map(toTex).join(" and ")}${Object.entries(c.abc).map(([k, v]) => `, ${k} = ${v}`).join("")}`; // prettier-ignore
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
