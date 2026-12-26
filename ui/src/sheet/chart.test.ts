import { expect, test } from "vitest";
import { fromTex } from "../math/tex";
import { five, letters, newChart, numbers, pairs, ticks, value, zeros } from "./chart";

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
