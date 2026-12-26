import { expect, test } from "vitest";
import { check, played, read, result, solve, start, type Ari } from "./ari";
import { addLine, angle, isRect, loop, meet, nearlyRect, newFig, sizes, snap, straighten, tangents, type Item, type P } from "./geo";

test("the full solution of every kind of calculation is right", () => {
  const cases: [string, string][] = [["478", "256"], ["999", "1"], ["523", "178"], ["1000", "1"], ["348", "26"], ["705", "10"], ["156", "12"], ["17", "5"], ["1000", "8"], ["3", "7"], ["4", "0"]]; // prettier-ignore
  for (const [a, b] of cases)
    for (const op of ["+", "−", "×", "÷"] as const) {
      const s = solve(op, [a, b]);
      if ((op == "−" && +a < +b) || (op == "÷" && !+b)) expect(s).toBeNull();
      else expect([a, op, b, check(played(s!, 99)).state]).toEqual([a, op, b, "right"]);
    }
  expect(played(solve("÷", ["156", "12"])!, 99).q.join("")).toBe("13");
});
test("a wrong digit is found where it stands", () => {
  const a = start("+", ["478", "256"]);
  expect(check(a).state).toBe("sofar");
  const put = (s: string): Ari => ({ ...a, rows: [...a.rows, { t: "d", c: [...s].map((c) => c.trim()) }] });
  expect(check(put("    4")).state).toBe("sofar");
  expect(check(put("  724"))).toEqual({ state: "wrong", at: { r: 3, c: 3 } });
  expect(check(put("  734")).state).toBe("right");
});
test("decimals, remainders and repeating digits", () => {
  expect(result("+", ["0.1", "0.2"])).toBe("0.3");
  expect(result("×", ["1.5", "0.4"])).toBe("0.6");
  expect(result("−", ["5", "0.75"])).toBe("4.25");
  const dec = start("+", ["1.5", "12.25"]);
  dec.rows.push({ t: "d", c: ["", "1", "3", ".", "7", "5"] });
  expect(check(dec).state).toBe("right");
  const q = (a: string, b: string, q: string, last = "") => check({ op: "÷", nums: [a, b], q: [...q], rows: [{ t: "d", c: [...a] }, { t: "d", c: [...last] }] }).state; // prettier-ignore
  expect(q("10", "3", "3.(3)")).toBe("right");
  expect(q("10", "3", "3.(4)")).toBe("wrong");
  expect(q("10", "3", "3.3")).toBe("sofar");
  expect(q("17", "5", "3", "2")).toBe("right");
  expect(q("17", "5", "3")).toBe("sofar");
  expect(q("17", "5", "4")).toBe("wrong");
  expect(read(["5/4", "2/11", "", "−"])).toBe("4"); // a borrowed ten has two digits and is no digit of the number
});
test("lines that cross are cut into sections that close up to shapes", () => {
  const f = newFig();
  addLine(f, [0, 0], [4, 4]);
  addLine(f, [0, 4], [4, 0]);
  addLine(f, [0, 4], [4, 4]);
  expect(f.items.length).toBe(5);
  const on = (p: P) => f.items.filter((s) => s.p.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6));
  const low = f.items.filter((s) => s.p.every((q) => q[1] >= 2 - 1e-9));
  expect(loop(low)?.length).toBe(3);
  expect(loop(f.items)).toBeNull();
  expect(on([2, 2]).length).toBe(4);
  expect(snap(f, [2.1, 2.05])?.word).toBe("point");
});
test("measuring, sizes, tangents and straightening", () => {
  expect(angle([0, 0], [1, 0], [0, -1])).toBeCloseTo(90);
  const rect: Item = { id: 1, t: "poly", p: [[0, 0], [4, 0], [4, 3], [0, 3]] }; // prettier-ignore
  rect.p = sizes(rect)[0].set(7.5);
  expect(isRect(rect.p)).toBe(true);
  expect(sizes(rect).map((s) => s.v)).toEqual([7.5, 3]);
  const circle: Item = { id: 2, t: "circ", p: [[0, 0], [3, 0]] }; // prettier-ignore
  expect(tangents([0, 0], 3, [5, 0]).length).toBe(2);
  expect(Math.hypot(...tangents([0, 0], 3, [5, 0])[0][1])).toBeCloseTo(3);
  expect(meet(circle, { id: 3, t: "seg", p: [[-5, 0], [5, 0]] }).length).toBe(2); // prettier-ignore
  const rough: P[] = [[1.5, 1.1], [10.2, 1.5], [9.95, 6], [1.35, 5.65]]; // prettier-ignore
  expect(nearlyRect(rough)).toBe(true);
  const s = straighten(rough);
  expect(isRect(s)).toBe(true);
  s.forEach((p, i) => expect(Math.hypot(p[0] - rough[i][0], p[1] - rough[i][1])).toBeLessThan(0.5));
});
