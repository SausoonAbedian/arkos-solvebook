import { expect, test } from "vitest";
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
