import { expect, test } from "vitest";
import { fromTex } from "../math/tex";
import { classes, five, letters, named, newChart, numbers, pairs, spread, ticks, turned, value, zeros } from "./chart";

test("roots are found, also where the curve only touches a grid point, and jumps are no roots", () => {
  const f = fromTex("ax^2+bx+c");
  expect(letters([f])).toEqual(["a", "b", "c"]);
  expect(letters([fromTex("y=\\sin x+e")])).toEqual([]);
  expect(zeros((x) => value(f, x, { a: 1, b: -4, c: 3 }), -3, 6)).toEqual([1, 3]);
  expect(zeros((x) => value(fromTex("y=\\tan x"), x, {}), -2, 2)).toEqual([0]);
  expect(zeros((x) => value(fromTex("\\sqrt{x}"), x, {}), -3, 6)).toEqual([0]);
});
test("tables forgive what isn't a number", () => {
  const c = { ...newChart("line"), cells: [["2", "5"], ["1", "3,5"], ["x", "1"], ["", ""], ["3", ""]] as [string, string][] }; // prettier-ignore
  expect(pairs(c)).toEqual([[1, 3.5], [2, 5]]); // prettier-ignore
  expect(numbers(c, 1)).toEqual([5, 3.5, 1]);
});
test("box plot and axis", () => {
  expect(five([7, 1, 3, 5, 9])).toEqual([1, 2, 5, 8, 9]);
  expect(five([])).toBeNull();
  expect(ticks(0, 9)).toEqual([0, 2, 4, 6, 8, 10]);
  expect(ticks(0, 0.7).at(-1)).toBeGreaterThanOrEqual(0.7);
});
test("a histogram takes counted classes as well as single values", () => {
  const h = (...cells: [string, string][]) => classes({ ...newChart("hist"), cells });
  expect(h(["130", "6"], ["120", "2"], ["150", "4"], ["", ""])).toEqual([[120, 2], [130, 6], [140, 0], [150, 4]]); // prettier-ignore
  // only one column: every value counts once, whichever column it is
  expect(h(["", "1"], ["", "2"], ["", "2"], ["", "9"]).reduce((n, x) => n + x[1], 0)).toBe(4);
  expect(h(["1", ""], ["2", ""], ["9", ""]).reduce((n, x) => n + x[1], 0)).toBe(3);
  // names are no classes
  expect(h(["Ann", "3"], ["Ben", "5"]).reduce((n, x) => n + x[1], 0)).toBe(2);
  expect(h(["5", "8"])).toEqual([[5, 8]]);
  expect(h(["", ""])).toEqual([]);
});

test("a negative number counts, whichever minus is written", () => {
  const c = { ...newChart("bars"), cells: [["a", "−4"], ["b", "-2"], ["c", "3,5"]] as [string, string][] }; // prettier-ignore
  expect(named(c)).toEqual([["a", -4], ["b", -2], ["c", 3.5]]); // prettier-ignore
});

test("trying another kind of chart loses neither the equation nor the table", () => {
  const c = { ...newChart("fx"), fs: [fromTex("ax^2")], abc: { a: 3 } },
    bars = turned(c, "bars");
  expect(bars).toMatchObject({ t: "bars", head: ["", ""] });
  bars.cells[0] = ["Ann", "5"];
  expect(turned(turned(bars, "pie"), "fx")).toMatchObject({ t: "fx", fs: c.fs, abc: { a: 3 }, cells: bars.cells });
  expect(turned(newChart("bars"), "fx").fs).toEqual([["x"]]);
});
test("a root is found where the curve only touches the axis, and nothing that is only near it", () => {
  const f = (t: string) => (x: number) => value(fromTex(t), x, {});
  expect(zeros(f("x^2-2x+1"), -3, 6)).toEqual([1]);
  expect(zeros(f("-x^2+\\frac{2}{3}x-\\frac{1}{9}"), -3, 6).map((x) => x.toFixed(4))).toEqual(["0.3333"]);
  expect(zeros(f("x^2-2x+1.01"), -3, 6)).toEqual([]);
  expect(zeros(f("\\left|x-2.22\\right|"), -3, 6).map((x) => x.toFixed(3))).toEqual(["2.220"]);
  expect(zeros(f("x^2+1"), -3, 6)).toEqual([]);
  expect(zeros(f("\\frac{1}{x^2}"), -3, 6)).toEqual([]);
  expect(zeros(f("x^3-3x+2"), -3, 6)).toEqual([-2, 1]);
});
test("labels at a graph stand beside each other and inside", () => {
  const at = [[31, 180], [48, 200], [128, 198], [198, 210], [212, 224], [120, 20], [280, 100]].map(([x, y]) => ({ x, y, half: 40 })), // prettier-ignore
    l = spread(at, 288, 288),
    box = l.map(([dx, dy], i) => [at[i].x + dx - 40, at[i].y + dy, at[i].x + dx + 40, at[i].y + dy + 20]);
  for (const [i, a] of box.entries()) {
    expect(a[0] >= 0 && a[1] >= 0 && a[2] <= 288 && a[3] <= 288).toBe(true);
    for (const b of box.slice(i + 1)) expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]).toBe(false);
  }
  // alone, a label stands above its point
  expect(spread([{ x: 100, y: 100, half: 20 }], 288, 288)).toEqual([[0, -31]]);
});
test("whole numbers have whole marks at the axis", () => {
  expect(ticks(0, 3, 6, true)).toEqual([0, 1, 2, 3]);
  expect(ticks(0, 0.5, 5)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5]);
});
test("roots close together, at the edges and at the end of a curve are found, and none is invented", () => {
  const z = (t: string, a = -3, b = 6) => zeros((x) => value(fromTex(t), x, {}), a, b).map((x) => +x.toFixed(3));
  expect(z("(x-1.001)(x-1.004)")).toEqual([1.001, 1.004]);
  expect(z("(x+2.995)^2")).toEqual([-2.995]);
  expect(z("(x-5.995)^2")).toEqual([5.995]);
  expect(z("\\sqrt{x-1.234}")).toEqual([1.234]);
  expect(z("\\sqrt{4-x^2}", -3.1, 6)).toEqual([-2, 2]);
  expect(z("x^2+0.0000000001")).toEqual([]);
  expect(z("0.0000000001x^2+0.0000000001")).toEqual([]);
  expect(z("x-x")).toEqual([]);
  expect([z("\\ln x"), z("\\tan x", -2, 2), z("\\frac{1}{x}"), z("x^2-4")]).toEqual([[1], [0], [], [-2, 2]]);
});
