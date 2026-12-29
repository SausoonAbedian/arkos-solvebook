import { expect, test } from "vitest";
import type { Step } from "../model";
import { newAri, start } from "./ari";
import { newChart } from "./chart";
import { printed } from "./check";
import { newFig, type Fig } from "./geo";
import { latex } from "./latex";
import { add, work } from "./parts";

test("the LaTeX of a figure keeps its letters, marks and angles", () => {
  const fig = newFig();
  fig.items.push(
    { id: 1, t: "poly", p: [[1, 5], [5, 5], [1, 1]], n: "ABC", tick: [1, 0, 2] }, // prettier-ignore
    { id: 2, t: "ang", p: [[1, 5], [5, 5], [5, 1]], n: "45°" }, // prettier-ignore
    { id: 3, t: "lab", p: [[8, 8]], n: "" },
  );
  const t = latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: [{ id: 1, k: "geo", fig }], state: 4, hints: [], past: [], next: [] }] }); // prettier-ignore
  for (const c of "ABC") expect(t).toMatch(new RegExp(`\\\\node at \\([-\\d.,]+\\) \\{${c}\\}`));
  // one tick on the first side and two on the last
  expect(t.match(/\\draw \([-\d.,]+\) -- \([-\d.,]+\);/g)).toHaveLength(3);
  expect(t).toContain("arc[start angle=0, end angle=-45, radius=0.9]");
  expect(t).toContain("{45$^\\circ$}");
  expect(t).not.toContain("(8,8)");
});
test("the LaTeX of a line has the letters at its ends, and any other name at its middle", () => {
  const fig = newFig();
  fig.items.push(
    { id: 1, t: "seg", p: [[1, 1], [5, 1]], n: "AB" }, // prettier-ignore
    { id: 2, t: "seg", p: [[1, 4], [5, 4]], n: "g" }, // prettier-ignore
  );
  const t = latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: [{ id: 1, k: "geo", fig }], state: 4, hints: [], past: [], next: [] }] }); // prettier-ignore
  for (const c of "AB") expect(t).toMatch(new RegExp(`\\\\node at \\([-\\d.,]+\\) \\{${c}\\}`));
  expect(t).not.toContain("{AB}");
  expect(t).toContain("\\node[above] at (3,4) {g};");
  // bent up to half a circle, with its name on top of it
  fig.items[1].bend = -0.5;
  const bow = latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: [{ id: 1, k: "geo", fig }], state: 4, hints: [], past: [], next: [] }] }); // prettier-ignore
  expect(bow).toContain("\\draw (5,4) arc[start angle=0, end angle=-180, radius=2];");
  expect(bow).toContain("\\node[above] at (3,2) {g};");
});
test("letters that LaTeX has no font for bring one along", () => {
  const of = (s: string) => latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: [{ id: 1, k: "text", row: [...s] }], state: 4, hints: [], past: [], next: [] }] }); // prettier-ignore
  expect(of("Անին ունի 3 խնձոր")).toContain("fontspec");
  expect(of("Äpfel – 3 π …")).not.toContain("fontspec");
});
test("a step that was begun and left empty is not printed", () => {
  const l: Step[] = [
    { id: 1, k: "text", row: [] },
    { id: 2, k: "alg", row: [] },
    { id: 3, k: "geo", fig: newFig() },
    { id: 4, k: "ari", ari: { ...newAri(), nums: ["12", ""] } },
    { id: 5, k: "chart", chart: newChart("bars") },
  ];
  expect(l.filter(printed)).toEqual([]);
  const full: Step[] = [
    { id: 6, k: "chart", chart: { ...newChart("bars"), cells: [["a", "1"]] } },
    { id: 7, k: "chart", chart: newChart("nline") },
    { id: 8, k: "ari", ari: start("+", ["1", "2"]) },
    { id: 9, k: "alg", row: ["x"] },
  ];
  expect(full.filter(printed)).toEqual(full);
  const t = latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: l, state: 4, hints: [], past: [], next: [] }] }); // prettier-ignore
  expect(t).not.toContain("subsection");
});

test("the shade of an area with a round side is filled without lines, along its rim", () => {
  const fig: Fig = { ...newFig(), items: [{ id: 1, t: "poly", bare: true, shade: true, p: [[4, 7], [12, 7]], arc: [0, 9], rim: [[4, 7], [12, 7], [8, 5]] }] }; // prettier-ignore
  const t = latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: [{ id: 1, k: "geo", fig }], state: 4, hints: [], past: [], next: [] }] }); // prettier-ignore
  expect(t).toContain("\\path[fill=black!10] (4,7) -- (12,7) -- (8,5) -- cycle;");
});
test("a figure is as large in LaTeX as on the sheet, and its letters stand outside of it", () => {
  const fig: Fig = { ...newFig(), w: 48, h: 36, u: 0.5 };
  work(fig, (g) => add(g, "rect", [8, 6], [24, 16]));
  const t = latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: [{ id: 1, k: "geo", fig }], state: 4, hints: [], past: [], next: [] }] }); // prettier-ignore
  // 16 squares of half a centimeter
  expect(t).toContain("\\draw (4,3) -- (12,3) -- (12,8) -- (4,8) -- cycle;");
  const at = (c: string) =>
    t
      .match(new RegExp(`node at \\(([-\\d.]+),([-\\d.]+)\\) \\{${c}\\}`))!
      .slice(1)
      .map(Number);
  expect([at("A")[1] < 3, at("B")[1] < 3, at("C")[1] > 8, at("D")[1] > 8, at("A")[0] < 4, at("C")[0] > 12]).toEqual([
    true,
    true,
    true,
    true,
    true,
    true,
  ]);
  // the corners of a shape have no dots, a point of its own has one
  expect(t).not.toContain("\\fill");
  work(fig, (g) => add(g, "pt", [30, 20], [30, 20]));
  expect(latex({ id: 1, n: "s", at: "", open: 0, entries: [{ id: 1, no: null, v: 0, steps: [{ id: 1, k: "geo", fig }], state: 4, hints: [], past: [], next: [] }] })).toContain("\\fill (15,10) circle (0.06);"); // prettier-ignore
});
