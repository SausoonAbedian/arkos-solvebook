import { expect, test } from "vitest";
import { soFar } from "./ask";
import { fromTex } from "./math/tex";
import { newChart } from "./sheet/chart";
import { newFig } from "./sheet/geo";
import { add, addPoint, anglesAt, hold, markAngle, note, setMarks, setSaysBetween, work } from "./sheet/parts";
import { describe, heard, readProblems, situation } from "./words";

test("an AI can mark an angle, name the corners and draw a vector", () => {
  const s = heard({
    kind: "figure",
    body: "",
    shapes: [
      { type: "polygon", points: [0, 4, 4, 4, 0, 0], name: "ABC" },
      { type: "polygon", points: [0, 4, 4, 4, 0, 0], name: "triangle" },
      { type: "angle", points: [0, 4, 4, 4, 0, 0], name: "90°" },
      { type: "angle", points: [0, 4, 0, 0, 4, 4], name: "x" },
      { type: "vector", points: [1, 1, 3, 1], name: "" },
    ],
  });
  if (s.k != "geo") throw Error("no figure");
  const [abc, other, angle, turned, vector] = s.fig.items;
  // the letters stand at the corners, so a word has no place there
  expect([abc.n, other.n]).toEqual(["ABC", undefined]);
  // the angle that is meant is the one inside, whichever side is told first
  expect([angle.p, turned.p]).toEqual([angle.p, angle.p]);
  expect([angle.t, angle.n, vector.t]).toEqual(["ang", "90°", "vec"]);
});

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

const p = (name: string, ...bodies: string[]) => ({ name, level: 2, end: "4", steps: bodies.map((body) => ({ kind: "text", body, shapes: [] })) }),
  now = [p("A", "a"), p("B", "b")],
  stays = (old: number) => ({ old, name: "", level: 0, end: "", steps: [] });

test("a problem that stays comes only as its number, and is taken over whole", () => {
  const l = readProblems(
    { say: "", problems: [stays(2), { old: 0, ...p("C", "c") }, { old: 1, ...p("A", "easier") }, stays(7), stays(0)] },
    now,
    false,
  );
  // the one that was written although it has a number is a changed one; numbers and problems that don't exist are left out
  expect(l).toEqual([now[1], p("C", "c"), p("A", "easier")]);
  expect(l[0]).toBe(now[1]);
});
test("what is still being written never breaks the page, and nothing half is shown as a step", () => {
  const a = { problems: [stays(1), { old: 0, ...p("C", "one", "two") }], say: "Done." },
    t = JSON.stringify(a);
  for (let i = 0; i <= t.length; i++)
    for (const f of readProblems(soFar<typeof a>(t.slice(0, i)), now, true)) for (const s of f.steps) expect(["a", "one", "two"]).toContain(s.body);
  expect(readProblems(a, now, true)[1].steps.length).toBe(2);
});
test("a step without its words is left out", () => {
  const bad = { name: "D", level: 1, end: "", steps: [{ kind: "text" }, { kind: "figure", body: "", shapes: [{ type: "line", name: "" }] }] };
  expect(readProblems({ say: "", problems: [bad as never] }, [], false)).toEqual([]);
});
test("a figure is told with its letters, what lies on what, and the sizes that are marked in it", () => {
  const f = newFig(),
    id = (n: string) => f.items.find((s) => s.t == "pt" && s.n == n)!.id;
  work(f, (g) => add(g, "seg", [2, 8], [8, 8]));
  work(f, (g) => add(g, "seg", [2, 8], [2, 2]));
  work(f, (g) => addPoint(g, [5, 8]));
  work(f, (g) => {
    setSaysBetween(g, [id("A"), id("B")], "len", true);
    markAngle(g, anglesAt(g, id("A"))[0], false, "right");
    for (const n of ["B", "C"]) setMarks(g, [id("A"), id(n)], "tick", 1);
    // a size that only stays is not a given one
    hold(g, { k: "len", at: [id("A"), id("C")], v: 6 });
  });
  const t = describe({ id: 1, k: "geo", fig: f });
  expect(t).toContain("line AB from (2, 8) to (8, 8)");
  expect(t).toContain("D lies on line AB");
  expect(t).toMatch(/Marked in it: .*AB = 6 cm/);
  expect(t).toMatch(/∠(BAC|CAB) = 90°/);
  expect(t).toMatch(/A[BC] = A[BC] \(marked as equal\)/);
  expect(t).not.toContain("AC = 6 cm");
  // words that are written beside a line are told as words, whatever the drawing measures
  work(f, (g) => note(g, id("A"), id("C"), "7 cm"));
  expect(describe({ id: 1, k: "geo", fig: f })).toContain('"7 cm" is written beside AC');
});
test("a graph is told as one that is drawn, so that an AI doesn't ask for the drawing", () => {
  const chart = { ...newChart("fx"), fs: [fromTex("y=2x+1")] };
  expect(describe({ id: 1, k: "chart", chart })).toBe("a drawn graph, with axes x and y, of y=2x+1");
});
