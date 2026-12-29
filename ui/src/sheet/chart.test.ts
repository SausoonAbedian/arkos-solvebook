import { expect, test } from "vitest";
import { fromTex } from "../math/tex";
import { classes, five, letters, named, newChart, numbers, pairs, ticks, turned, value, zeros } from "./chart";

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
