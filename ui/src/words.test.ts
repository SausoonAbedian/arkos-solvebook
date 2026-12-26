import { expect, test } from "vitest";
import { describe, heard, situation } from "./words";

test("what an AI draws and writes becomes steps, and nonsense is left out", () => {
  const s = heard({
    kind: "figure",
    body: "",
    shapes: [
      { type: "circle", points: [3, 3, 5, 3], name: "" },
      { type: "polygon", points: [0, 0, 1], name: "" },
      { type: "line", points: [0, NaN, 1, 1], name: "" },
      { type: "script", points: [0, 0], name: "" },
      { type: "label", points: [1, 1], name: "5 cm" },
    ],
  });
  expect(s.k == "geo" && s.fig.items.map((x) => x.t)).toEqual(["circ", "lab"]);
  expect(describe(s)).toContain('circle around (3, 3) through (5, 3); label "5 cm"');
  expect(describe(heard({ kind: "formula", body: "$x=\\frac{1}{2}$" }))).toBe("formula: x=\\frac{1}{2}");
});
test("a question to an AI holds the problem, the steps with their numbers, and the known result", () => {
  const steps = [heard({ kind: "formula", body: "2x=4" }), heard({ kind: "text", body: "So $x$ is 2." })];
  expect(situation({ at: "", steps: [heard({ kind: "text", body: "Solve it." })], end: ["2"] }, steps)).toBe(
    "PROBLEM\n1. text: Solve it.\nIts known result: 2\n\nSOLUTION SO FAR\n1. formula: 2x=4\n2. text: So $x$ is 2.",
  );
});
