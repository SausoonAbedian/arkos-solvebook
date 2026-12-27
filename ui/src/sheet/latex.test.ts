import { expect, test } from "vitest";
import type { Step } from "../model";
import { newAri, start } from "./ari";
import { newChart } from "./chart";
import { printed } from "./check";
import { newFig } from "./geo";
import { latex } from "./latex";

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
