import { expect, test } from "vitest";
import { count, drop, inside, moveGroup, pathTo, percent, put, stateOf, when, type Entry, type Group, type Sheet } from "./model";

const g = (k: number, l: number[], kids: Group[] = []): Group => ({ k, n: "g" + k, l, kids });
const tree = () => g(-1, [], [g(1, [10], [g(2, [11], [g(3, [12, 10])])]), g(4, [13])]);

test("deleting one's own group keeps its problems in the group around it, deleting from a curriculum does not", () => {
  const own = tree();
  drop(own, 2, true);
  expect(pathTo(own, 1)!.at(-1)!.l.sort()).toEqual([10, 11, 12]);
  const cur = tree();
  drop(cur, 2, false);
  expect(inside(cur).sort()).toEqual([10, 13]);
  const top = tree();
  drop(top, 4, true); // at the root they are simply in no group
  expect(top.l).toEqual([]);
});
test("a group never goes into itself, and nothing is lost when it moves", () => {
  const t = tree();
  expect(moveGroup(t, 1, 3)).toBe(false);
  expect(moveGroup(t, 1, 1)).toBe(false);
  expect(moveGroup(t, 3, 4)).toBe(true);
  expect(pathTo(t, 3)!.map((x) => x.k)).toEqual([-1, 4, 3]);
  expect(moveGroup(t, 4, 1, "pre")).toBe(true);
  expect(t.kids.map((x) => x.k)).toEqual([4, 1]);
  expect(inside(t).sort()).toEqual([10, 11, 12, 13]);
});
test("a problem stands in a group or around it, not in both", () => {
  const t = tree();
  put(t, 10, 2);
  expect(pathTo(t, 1)!.at(-1)!.l).toEqual([]);
  expect(pathTo(t, 2)!.at(-1)!.l).toEqual([10, 11]);
});
test("progress takes the best of all tries", () => {
  const e = (no: number, state: Entry["state"]): Entry => ({ id: 1, no, v: 0, steps: [], state, hints: [], past: [], next: [] });
  const s = (...entries: Entry[]): Sheet => ({ id: 1, n: "", at: "", entries, open: 0 });
  const sheets = [s(e(1, 2), e(2, 4)), s(e(1, 1))];
  expect([1, 2, 3].map((n) => stateOf(sheets, n))).toEqual([1, 3, 3]);
  expect(count([1, 2, 3], (n) => stateOf(sheets, n))).toEqual([3, 0, 1, 0, 2]);
  expect([percent([300, 1, 0, 0, 299]), percent([300, 299, 0, 0, 1]), percent([0, 0, 0, 0, 0])]).toEqual(["<1%", "99%", "0%"]);
});
test("dates are said as people say them", () => {
  const now = new Date(2026, 11, 26, 12);
  expect(when(new Date(2026, 11, 26, 9, 5).toISOString(), now)).toBe("Today, 9:05");
  expect(when(new Date(2026, 11, 25, 23).toISOString(), now)).toBe("Yesterday");
  expect(when(new Date(2025, 11, 19).toISOString(), now)).toBe("19 December 2025");
});
