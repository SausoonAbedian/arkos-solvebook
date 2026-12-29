import { lineOf } from "./fractions";
import { textToTex, toTex } from "../math/tex";
import type { Sheet, Step } from "../model";
import { versionOf } from "../words";
import { printed } from "./check";
import {
  bowed,
  dist,
  dotted,
  lettersOf,
  lines,
  markLines,
  marksOn,
  middle,
  nameAt,
  onPaper,
  seen,
  sweep,
  written,
  type Fig,
  type Item,
  type P,
} from "./geo";

const n = (v: number) => String(Math.round(v * 1000) / 1000),
  at = (p: P) => `(${n(p[0])},${n(p[1])})`,
  plain = (s: string) => textToTex([...s]);
function item(s: Item, _: number, all: Item[]): string[] {
  const how = [s.dash && "dashed", (s.w ?? 1) > 1 && "thick", s.t == "vec" && "->", s.shade && "fill=black!10"].filter(Boolean).join(","),
    // the shade of an area has no lines of its own
    draw = `\\${s.bare && s.t == "poly" ? "path" : "draw"}${how ? `[${how}]` : ""}`,
    shape = bowed(s),
    [o, a, b] = shape.p,
    node = (p: P, t: string) => `\\node at ${at(p)} {${plain(t)}};`,
    name = !s.n
      ? []
      : lettersOf(s).length
        ? written(s, all).flatMap((l) => [...(s.t == "seg" ? [`\\fill ${at(l.p)} circle (0.06);`] : []), node(l.at, l.n)])
        : s.t == "ang"
          ? [node([nameAt(s)[0], nameAt(s)[1] - 0.18], s.n)]
          : s.t != "lab"
            ? [`\\node[above] at ${at(s.t == "seg" || s.t == "vec" ? middle(s) : o)} {${plain(s.n)}};`]
            : [];
  // the drawing hangs upside down, so an angle against the clock is counted backwards
  const from = () => (Math.atan2(a[1] - o[1], a[0] - o[0]) * 180) / Math.PI;
  const line: Record<Item["t"], () => string> = {
    pt: () => (dotted(s, all) ? `\\fill ${at(o)} circle (0.06);` : ""),
    lab: () => `\\node at ${at(o)} {${plain(s.n ?? "")}};`,
    seg: () => `${draw} ${at(o)} -- ${at(a)};`,
    vec: () => `${draw} ${at(o)} -- ${at(a)};`,
    // the shade of an area with round sides goes along its rim
    poly: () => `${draw} ${(s.rim ?? s.p).map(at).join(" -- ")} -- cycle;`,
    circ: () => `${draw} ${at(o)} circle (${n(dist(o, a))});`,
    ell: () => `${draw}[rotate around={${n(from())}:${at(o)}}] ${at(o)} ellipse (${n(dist(o, a))} and ${n(dist(o, b))});`.replace("][", ","),
    arc: () => `${draw} ${at(a)} arc[start angle=${n(from())}, end angle=${n(from() - sweep(o, a, b))}, radius=${n(dist(o, a))}];`,
    sect: () =>
      `${draw} ${at(o)} -- ${at(a)} arc[start angle=${n(from())}, end angle=${n(from() - sweep(o, a, b))}, radius=${n(dist(o, a))}] -- cycle;`,
    ang: () => {
      const k = 0.9 / (dist(o, a) || 1);
      return `${draw} ${at(a)} -- ${at(o)} -- ${at(b)};\n  \\draw ${at([o[0] + (a[0] - o[0]) * k, o[1] + (a[1] - o[1]) * k])} arc[start angle=${n(from())}, end angle=${n(from() - sweep(o, a, b))}, radius=0.9];`;
    },
    right: () => `\\draw pic[draw,angle radius=3mm]{right angle=A${s.id}--O${s.id}--B${s.id}};`,
    curve: () => `${draw} plot[smooth] coordinates {${s.p.map(at).join(" ")}};`,
  };
  const corners =
    s.t == "right" ? [`\\coordinate (A${s.id}) at ${at(a)}; \\coordinate (O${s.id}) at ${at(o)}; \\coordinate (B${s.id}) at ${at(b)};`] : [];
  const marks = lines(s).flatMap(([p, q], i) =>
    markLines(p, q, marksOn(s.tick, i) || marksOn(s.arrow, i), !marksOn(s.tick, i)).map((l) => `\\draw ${l.map(at).join(" -- ")};`),
  );
  return [...corners, line[shape.t](), ...marks, ...name];
}
const figure = (f: Fig) =>
  [
    "\\begin{tikzpicture}[yscale=-1]",
    // in centimeters, however large its squares are
    ...seen(onPaper(f))
      .flatMap(item)
      .filter(Boolean)
      .map((l) => "  " + l),
    "\\end{tikzpicture}",
  ].join("\n");
function step(s: Step): string {
  if (s.k == "text") return textToTex(s.row).replaceAll("\n", "\n\n");
  if (s.k == "alg") return `\\[ ${toTex(s.row)} \\]`;
  if (s.k == "geo") return figure(s.fig);
  if (s.k == "ari") {
    if (!s.ari.op) return "";
    if (s.ari.fr) return `\\[ ${toTex(lineOf(s.ari.fr))} \\]${s.ari.unit ? ` ${plain(s.ari.unit)}` : ""}`;
    const rows = s.ari.rows.map((r) => (r.t == "l" ? "\\hline" : r.c.map((c) => ({ "−": "$-$", "×": "$\\times$", "÷": "$\\div$", "+": "$+$" })[c] ?? c.split("/").at(-1)).join(" & ") + " \\\\")); // prettier-ignore
    return `\\begin{tabular}{${"c".repeat(s.ari.rows[0].c.length)}}\n${rows.join("\n")}\n\\end{tabular}${s.ari.op == "÷" ? `\\quad $\\div\\ ${s.ari.nums[1]} = ${s.ari.q.join("")}$` : ""}${s.ari.unit ? ` ${plain(s.ari.unit)}` : ""}`;
  }
  const c = s.chart;
  if (c.t == "fx") return c.fs.map((f) => `Graph of $y = ${toTex(f[0] == "y" ? f.slice(2) : f)}$`).join("\n\n");
  if (c.t == "nline") return `Number line with ${c.pts.map((p) => n(p[0])).join(", ")}`;
  const l = c.cells.filter((r) => r.some(Boolean));
  return `\\begin{tabular}{ll}\n${[c.head, ...l]
    .filter((r) => r.some(Boolean))
    .map((r) => r.map(plain).join(" & ") + " \\\\")
    .join("\n")}\n\\end{tabular}`;
}
/** The sheet as clean LaTeX. Figures become TikZ drawings; of a chart its values or its function are written. */
export function latex(s: Sheet): string {
  const body = s.entries.flatMap((e, i) => {
    const v = versionOf(e.no, e.v),
      own = e.steps.filter(printed);
    return [
      ...(v ? [`\\section*{Problem${s.entries.length > 1 ? ` ${i + 1}` : ""}}`, ...v.steps.filter(printed).map(step)] : []),
      ...(own.length ? [`\\subsection*{${v ? "Solution" : "Steps"}}`, ...own.map(step)] : []),
    ];
  });
  // the usual fonts of LaTeX have no letters such as the Armenian or Russian ones
  const other = /[\u0370-\u1fff\u2e80-\uffff]/.test(body.join(""));
  return [
    ...(other ? ["% !TeX program = xelatex"] : []),
    "\\documentclass{article}",
    ...(other ? ["\\usepackage{fontspec}", "\\setmainfont{DejaVuSans.ttf}"] : []),
    "\\usepackage{amsmath, amssymb, tikz}",
    "\\usetikzlibrary{angles}",
    "\\setlength{\\parindent}{0pt}",
    "\\begin{document}",
    "",
    body.filter(Boolean).join("\n\n"),
    "",
    "\\end{document}",
    "",
  ].join("\n");
}
