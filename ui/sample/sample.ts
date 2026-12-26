/** Makes a backup file full of made-up work, to see the app as it looks after months. Run it with "npm run sample". */
import armenia from "../src/data/armenia.json";
import type { Row } from "../src/math/row";
import { fromTex } from "../src/math/tex";
import { put, under, type Chart, type Entry, type Group, type Problem, type Step, type StepKind } from "../src/model";
import { packAll } from "../src/pages/bundle";
import { played, solve } from "../src/sheet/ari";
import { newChart } from "../src/sheet/chart";
import { db, newEntry, newId, newProblem } from "../src/store";
import { heard } from "../src/words";
import { KINDS, type Made } from "./problems";

let seed = 41;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  pick = <T>(l: T[]) => l[Math.floor(rnd() * l.length)],
  ago = (days: number) => new Date(Date.now() - days * 864e5 - rnd() * 3e7).toISOString();
/** A line that begins with a dollar sign and doesn't end with one is a formula, any other a text. */
const step = (s: string): Step => (/^\$[^$]*$/.test(s) ? heard({ kind: "formula", body: s }) : heard({ kind: "text", body: s }));
const group = (n: string, kids: Group[] = [], l: number[] = []): Group => ({ k: newId(), n, l, kids });
const SOURCES = ["Made by hand", "Made by hand", "Made by AI", "Made by AI", "Geometry workbook, page 12", "Photo of a page", "Homework.pdf"];

export function build() {
  Object.assign(db, { sheets: [], problems: new Map(), next: 1 });
  db.groups.kids = [];
  const grades = armenia as [string, [string, string[]][]][];
  db.curs.kids = [group("Armenian school", grades.map(([n, l]) => group(n, l.map(([s, m]) => group(s, m.map((x) => group(x)))))))]; // prettier-ignore
  const made = new Map<number, Made>(),
    byGrade: number[][] = Array.from({ length: 13 }, () => []);
  for (const [grade, lessons, many, d, make] of KINDS) {
    const places = under(db.curs.kids[0].kids[grade - 1]).filter((g) => lessons.includes(g.n) && !g.kids.length);
    if (!lessons.every((n) => places.some((g) => g.n == n))) throw new Error(`Grade ${grade} has no lesson ${lessons}`);
    const seen = new Set<string>();
    for (let i = 0; i < many; i++) {
      const m = make(i);
      if (seen.has(m.t)) continue;
      seen.add(m.t);
      const steps = [...m.q.map(step), ...(m.fig ? [heard({ kind: "figure", body: "", shapes: m.fig })] : [])],
        p = newProblem({ t: m.t, d: Math.min(3, d + (i % 6 == 5 ? 1 : 0)) as 1 | 2 | 3, src: pick(SOURCES), steps, end: fromTex(m.end) });
      p.vers[0].at = ago(20 + rnd() * 160);
      // some were changed since
      if (i % 23 == 7)
        p.vers.push({
          ...structuredClone(p.vers[0]),
          at: ago(rnd() * 15),
          steps: [...structuredClone(steps), step("Write down how you got there.")],
        });
      made.set(p.no, m);
      byGrade[grade].push(p.no);
      places[i % places.length].l.push(p.no);
    }
  }
  const find = (n: string, k: number, from = 0) => under(db.curs.kids[0]).filter((g) => g.n == n).flatMap((g) => g.l).slice(from, from + k); // prettier-ignore
  const lessons = (l: [string, string[], number][]) =>
    l.map(([n, from, k]) =>
      group(
        n,
        [],
        from.flatMap((x) => find(x, k)),
      ),
    );
  db.curs.kids.push(
    group("Competition math", [
      group("Book 1: Numbers and counting", lessons([["Primes", ["Prime numbers"], 90], ["What divides both", ["Greatest common divisor", "Least common multiple"], 60], ["Counting without listing", ["Combinations"], 60], ["Sums of a row", ["Arithmetic progression", "Geometric progression"], 60]])), // prettier-ignore
      group("Book 2: Shapes", lessons([["Right triangles", ["Pythagoras"], 120], ["The hidden pair", ["Similar triangles"], 60], ["Over the same arc", ["Inscribed angles"], 90], ["Areas", ["Areas", "Trapezium"], 60]])), // prettier-ignore
    ]),
    group("Five weeks of fractions", lessons([["Week 1: What a fraction is", ["A part of a number"], 25], ["Week 2: Adding", ["Common denominator", "Adding and subtracting fractions"], 25], ["Week 3: Multiplying", ["Multiplying fractions"], 40], ["Week 4: Dividing", ["Dividing fractions"], 40], ["Week 5: All together", ["The number from its part", "Average"], 20]])), // prettier-ignore
  );
  const some = (g: number, k: number) => Array.from(new Set(Array.from({ length: k }, () => pick(byGrade[g]))));
  db.groups.kids = [
    group(
      "Team A",
      [
        group(
          "Homework",
          Array.from({ length: 12 }, (_, i) => group(`Week ${i + 1}`, [], some(7 + (i % 2), 9))),
        ),
        group("Hard ones", [], some(9, 14)),
      ],
      some(8, 8),
    ),
    group(
      "Team B",
      [
        group(
          "Homework",
          Array.from({ length: 8 }, (_, i) => group(`Week ${i + 1}`, [], some(6, 8))),
        ),
      ],
      some(6, 12),
    ),
    group("For the test on Friday", [], some(8, 22)),
    group("Ones I got wrong", [], some(8, 11)),
    group("For my little brother", [group("Counting"), group("Times tables", [], some(2, 20))], some(1, 16)),
    group("Try again later", [], []),
  ];
  for (const g of under(db.groups)) for (const no of [...g.l]) put(db.groups, no, g.k);

  /* sheets of the last months: old ones are finished, new ones are being worked on */
  const words: [string, number][] = [["Homework", 7], ["Quadratic equations", 8], ["Before the test", 8], ["Fractions again", 5], ["Percent", 6], ["Right triangles", 8], ["Team A, week", 7], ["Morning practice", 6], ["Equations", 7], ["With grandfather", 4], ["Areas and angles", 8], ["Below zero", 6], ["Long division", 4], ["Rows of numbers", 9], ["Circles", 9], ["What I missed", 8]]; // prettier-ignore
  for (let i = 0; i < 160; i++) {
    const [n, g] = words[i % words.length],
      old = i * 0.75,
      s = { id: newId(), n: i < words.length ? n : `${n} ${Math.floor(i / words.length) + 1}`, at: ago(old), entries: [] as Entry[], open: 0 };
    for (const no of some(g, 2 + Math.floor(rnd() * 7))) {
      const e = newEntry(no),
        sol = made.get(no)!.sol.map(step),
        x = rnd(),
        begun = i > 6 || rnd() < 0.6;
      if (begun) {
        e.state = x < 0.62 ? 0 : x < 0.82 ? 1 : x < 0.92 ? 2 : i > 30 ? 0 : 4;
        e.steps = e.state == 4 ? sol.slice(0, Math.ceil(sol.length / 2)) : sol;
        if (e.state == 1) e.hints = ["What do you know already, and what is asked for?"];
        if (e.state == 2) e.failed = true;
        if (e.state < 3) for (const q of e.steps) q.mark = "ok";
        if (e.state < 2) e.done = s.at;
        if (e.state == 2) for (const q of e.steps) q.ai = true;
        if (e.state == 0 && rnd() < 0.15) e.person = true;
      }
      s.entries.push(e);
    }
    s.open = Math.max(0, s.entries.findIndex((e) => e.state > 2)); // prettier-ignore
    db.sheets.push(s);
  }

  /* the years before: whoever is in grade 8 has solved most of what came earlier */
  [0.97, 0.94, 0.9, 0.8, 0.66, 0.5].forEach((much, g) => {
    const nos = byGrade[g + 1].filter(() => rnd() < much);
    for (let i = 0; i < nos.length; i += 40) {
      const at = ago(130 + (6 - g) * 60 - i / 20);
      const entries = nos.slice(i, i + 40).map((no): Entry => {
        const state = rnd() < 0.8 ? 0 : 1,
          steps = made.get(no)!.sol.map((x): Step => ({ ...step(x), mark: "ok" }));
        return { ...newEntry(no), state, steps, done: at, hints: state ? ["Look at the numbers once more. What do you know?"] : [] };
      });
      db.sheets.push({ id: newId(), n: `Grade ${g + 1}, part ${i / 40 + 1}`, at, entries, open: 0 });
    }
  });

  /* three sheets that show what a step can be */
  const own = (n: string, days: number, ...steps: Step[][]) =>
    db.sheets.push({ id: newId(), n, at: ago(days), open: 0, entries: steps.map((l) => ({ ...newEntry(null), steps: l })) });
  const chart = (t: Chart["t"], x: Partial<Chart>): Step => ({ id: newId(), k: "chart" satisfies StepKind, chart: { ...newChart(t), ...x } }) as Step,
    f = (s: string): Row => fromTex(s);
  own(
    "Charts of every kind",
    0,
    [
      step("For which $x$ is $x^2-4x+3$ below zero?"),
      chart("fx", { fs: [f("ax^2+bx+c")], abc: { a: 1, b: -4, c: 3 }, roots: true, shade: true }),
      step("$1<x<3"),
    ],
    [step("Where do they meet?"), chart("fx", { fs: [f("x^2-2"), f("x")], cross: true })],
    [step("24 children were asked which fruit they like best."), chart("bars", { head: ["Fruit", "Children"], cells: [["Apple", "9"], ["Grape", "6"], ["Melon", "4"], ["Pear", "3"], ["Plum", "2"]] }), chart("pie", { head: ["Fruit", "Children"], cells: [["Apple", "9"], ["Grape", "6"], ["Melon", "4"], ["Pear", "3"], ["Plum", "2"]] })], // prettier-ignore
    [step("A plant grows."), chart("line", { head: ["Week", "Height, cm"], cells: [["0", "2"], ["1", "3"], ["2", "5"], ["3", "8"], ["4", "10"]] }), chart("box", { head: ["", "Points"], cells: [["", "12"], ["", "15"], ["", "9"], ["", "18"], ["", "14"], ["", "11"]] })], // prettier-ignore
  );
  const ari = (op: "+" | "−" | "×" | "÷", a: string, b: string, moves = 99): Step => ({
    id: newId(),
    k: "ari",
    ari: played(solve(op, [a, b])!, moves),
  });
  own(
    "Written arithmetic",
    0,
    [ari("+", "478", "256"), ari("−", "523", "178"), ari("×", "348", "26")],
    [ari("÷", "156", "12"), ari("÷", "1764", "42")],
    [ari("×", "705", "38", 1)],
  );
  own("A circle in a rectangle", 0, [
    step("A circle with radius 3 cm sits in the middle of a rectangle, 12 cm by 8 cm."),
    heard({ kind: "figure", body: "", shapes: [{ type: "polygon", points: [1, 0.6, 13, 0.6, 13, 8.6, 1, 8.6], name: "ABCD" }, { type: "circle", points: [7, 4.6, 10, 4.6], name: "" }, { type: "line", points: [1, 0.6, 7, 4.6], name: "" }, { type: "line", points: [13, 0.6, 7, 4.6], name: "" }, { type: "point", points: [7, 4.6], name: "O" }] }), // prettier-ignore
    step("$x=\\frac{1}{2}\\angle AOB"),
    step("$\\tan x=\\frac{6}{4}"),
    step("$x=56.3^\\circ"),
    step("$\\angle AOB=2\\cdot 56.3^\\circ"),
    step("$\\angle AOB=112.6^\\circ"),
  ]);
  return { text: packAll(), made, problems: db.problems as Map<number, Problem> };
}
