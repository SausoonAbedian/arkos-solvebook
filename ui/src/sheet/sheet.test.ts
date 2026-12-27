import { expect, test } from "vitest";
import { check, played, read, result, solve, start, type Ari } from "./ari";
import { addLine, angle, away, bent, bowed, dist, extent, isRect, loop, marked, marksOn, meet, middle, mirror, mirrored, nameAt, named, nearlyRect, nextLetter, newFig, reach, shape, sizes, snap, straighten, sweep, tangents, within, written, type Item, type P } from "./geo"; // prettier-ignore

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
test("the name of a line names its two points, and a point has one letter", () => {
  const f = newFig(),
    [ab] = addLine(f, [0, 0], [4, 0]),
    [bc] = addLine(f, [4, 3], [4, 0]),
    of = (id: number) => f.items.find((s) => s.id == id)!,
    all = () => f.items.flatMap((s) => written(s, f.items).map((l) => [l.n, ...l.p]));
  named(f, of(ab), "AB");
  expect(all()).toEqual([["A", 0, 0], ["B", 4, 0]]); // prettier-ignore
  // B is already there, so the line that was drawn from C to B can be called BC; B is not written again
  named(f, of(bc), "BC");
  expect(all()).toEqual([["A", 0, 0], ["B", 4, 0], ["C", 4, 3]]); // prettier-ignore
  expect(nextLetter(f)).toBe("D");
  // another letter for the point counts for both lines
  named(f, of(ab), "AK");
  expect(of(bc).n).toBe("KC");
  // points that were there before are renamed, and the line doesn't write their letters again
  f.items.push({ id: 50, t: "pt", p: [[0, 0]], n: "X" });
  named(f, of(ab), "PK");
  expect(of(50).n).toBe("P");
  expect(all().filter((l) => l[0] == "P")).toHaveLength(1);
  // any other name stands at the middle and leaves the points alone
  for (const n of ["a", "5 cm", "A", ""]) {
    named(f, of(ab), n);
    expect(written(of(ab), f.items)).toEqual([]);
    expect([of(50).n, of(bc).n]).toEqual(["P", "KC"]);
  }
});
test("a line with letters that is cut keeps them at its ends", () => {
  const f = newFig(),
    [ab] = addLine(f, [0, 2], [6, 2]);
  named(
    f,
    f.items.find((s) => s.id == ab)!,
    "AB",
  );
  addLine(f, [3, 0], [3, 5]);
  expect(f.items.flatMap((s) => written(s, f.items).map((l) => [l.n, ...l.p]))).toEqual([["A", 0, 2], ["B", 6, 2]]); // prettier-ignore
  expect(f.items.filter((s) => s.t == "seg" && s.n)).toEqual([]);
  // and they stand beside the ends, not on the line
  const at = f.items.flatMap((s) => written(s, f.items).map((l) => l.at[0]));
  expect(at[0]).toBeLessThan(-0.3);
  expect(at[1]).toBeGreaterThan(6.3);
});
test("with squares everything is drawn to their corners, but what is there comes first", () => {
  const f = newFig();
  expect(snap(f, [3.4, 2.6], [], undefined, true)?.p).toEqual([3, 3]);
  expect(snap(f, [3.4, 2.6])).toBeNull();
  addLine(f, [1, 1], [4.5, 4.4]);
  expect(snap(f, [4.4, 4.3], [], undefined, true)?.p).toEqual([4.5, 4.4]);
  // on a line that runs along the squares it is still their corner
  addLine(f, [1, 7], [9, 7]);
  expect(snap(f, [3.4, 7.1], [], undefined, true)?.p).toEqual([3, 7]);
});
test("a line that is bent is an arc between its two ends", () => {
  const line: Item = { id: 1, t: "seg", p: [[1, 5], [7, 5]], n: "AB" }; // prettier-ignore
  expect(bowed(line)).toBe(line);
  for (const way of [
    [4, 2],
    [4, 8],
    [4, 4],
    [4, 0],
  ] as P[]) {
    const s = { ...line, bend: bent(line, way) },
      [o, a, b] = bowed(s).p,
      r = dist(o, a);
    middle(s).forEach((v, i) => expect(v).toBeCloseTo(way[i]));
    // both ends and the middle lie on one circle, and the arc runs through the middle
    for (const p of [b, way]) expect(dist(o, p)).toBeCloseTo(r);
    expect(sweep(o, a, way)).toBeCloseTo(sweep(o, a, b) / 2);
    expect(away(s, way)).toBeCloseTo(0);
    expect(away(s, [4, 5])).toBeGreaterThan(0.3);
    expect(extent(s).some((p) => dist(p, way) < 0.01)).toBe(true);
    expect(written(s, [s]).map((l) => l.p)).toEqual(line.p);
  }
  // pulled as far as half its length it is half a circle
  const half = { ...line, bend: bent(line, [4, 2]) };
  expect(sizes(half)[0].v).toBeCloseTo(3 * Math.PI);
  expect(sizes({ ...half, p: sizes(half)[0].set(6 * Math.PI) })[0].v).toBeCloseTo(6 * Math.PI);
  // what is only for straight lines leaves it alone
  const f = newFig();
  f.items.push(half);
  addLine(f, [4, 0], [4, 8]);
  expect(f.items).toHaveLength(2);
  expect(loop([half, { id: 2, t: "seg", p: [[7, 5], [4, 9]] }, { id: 3, t: "seg", p: [[4, 9], [1, 5]] }])).toBeNull(); // prettier-ignore
});
test("a bent line that is turned by its name, or mirrored, keeps its form", () => {
  const f = newFig(),
    s: Item = { id: 1, t: "seg", p: [[1, 5], [7, 5]], bend: 0.25 }, // prettier-ignore
    top = middle(s);
  f.items.push(s, { id: 2, t: "pt", p: [[7, 5]], n: "A" }); // prettier-ignore
  named(f, s, "AB");
  expect(s.p[0]).toEqual([7, 5]);
  middle(s).forEach((v, i) => expect(v).toBeCloseTo(top[i]));
  const m = mirror(s, [[0, 5], [9, 5]]); // prettier-ignore
  expect(m.p).toEqual(s.p);
  expect(middle(m)[1]).toBeCloseTo(10 - top[1]);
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
test("a shape that is dragged straight sideways or down is still a shape", () => {
  for (const tool of ["rect", "tri", "poly", "reg", "para", "trap", "ell"])
    for (const to of [
      [6, 4],
      [2, 8],
    ] as P[]) {
      const p = extent({ id: 1, ...shape(tool, [2, 4], to) }),
        size = [0, 1].map((k) => Math.max(...p.map((q) => q[k])) - Math.min(...p.map((q) => q[k])));
      expect([tool, Math.min(...size) > 1]).toEqual([tool, true]);
    }
});
test("the room a round shape takes is all of it, not only its points", () => {
  const box = (s: Omit<Item, "id">) => {
    const p = extent({ id: 1, ...s });
    return [0, 1].flatMap((k) => [Math.min(...p.map((q) => q[k])), Math.max(...p.map((q) => q[k]))]).map((v) => Math.round(v * 100) / 100);
  };
  expect(box({ t: "ell", p: [[5, 5], [8, 5], [5, 3]] })).toEqual([2, 8, 3, 7]); // prettier-ignore
  expect(box({ t: "circ", p: [[5, 5], [5, 7]] })).toEqual([3, 7, 3, 7]); // prettier-ignore
  // half a circle, from right to left over the top
  expect(box({ t: "arc", p: [[5, 5], [7, 5], [3, 5]] })).toEqual([3, 7, 3, 5]); // prettier-ignore
  expect(box({ t: "seg", p: [[1, 2], [3, 4]] })).toEqual([1, 3, 2, 4]); // prettier-ignore
  // a ruler that stands upright reaches down as far as it was wide
  const r = reach({ id: 1, k: "ruler", x: 5, y: 2, r: 90 });
  expect(Math.max(...r.map((q) => q[1])) - Math.min(...r.map((q) => q[1]))).toBeGreaterThan(13);
});
test("a mark belongs to the side that was clicked", () => {
  let s: Item = { id: 1, t: "poly", p: [[0, 0], [4, 0], [4, 3], [0, 3]] }; // prettier-ignore
  s = { ...s, ...marked(s, "tick", 1) };
  expect([0, 1, 2, 3].map((i) => marksOn(s.tick, i))).toEqual([0, 1, 0, 0]);
  s = { ...s, ...marked(s, "arrow", 1) };
  expect([marksOn(s.tick, 1), marksOn(s.arrow, 1), marksOn(s.arrow, 0)]).toEqual([0, 1, 0]);
  for (let i = 0; i < 3; i++) s = { ...s, ...marked(s, "arrow", 1) };
  expect(s.arrow).toBeUndefined();
  // figures from before have one number for all sides, and one more click changes only one of them
  const old = { ...s, tick: 2 };
  expect(marksOn(old.tick, 3)).toBe(2);
  expect([0, 1].map((i) => marksOn(marked(old, "tick", 0).tick, i))).toEqual([3, 2]);
});

test("the measure of an angle never touches its arc, wherever the angle opens", () => {
  for (const n of ["x", "65°", "120.5°"])
    for (let deg = 0; deg < 360; deg += 15) {
      const at = (d: number): P => [5 + 3 * Math.cos((d * Math.PI) / 180), 5 - 3 * Math.sin((d * Math.PI) / 180)],
        [x, y] = nameAt({ id: 1, t: "ang", p: [[5, 5], at(deg - 30), at(deg + 30)], n }),
        // the text is written from its middle, on its baseline; a letter is about 0.27 cm wide and 0.36 cm high
        far = [Math.max(0, Math.abs(x - 5) - n.length * 0.135), Math.max(0, Math.abs(y - 0.18 - 5) - 0.18)];
      expect(Math.hypot(...far)).toBeGreaterThan(0.95);
      expect(Math.hypot(x - 5, y - 5)).toBeLessThan(2.4);
    }
});

test("a mirror keeps an arc as long as it is", () => {
  const at = (deg: number): P => [5 + 2 * Math.cos((deg * Math.PI) / 180), 5 - 2 * Math.sin((deg * Math.PI) / 180)];
  for (const t of ["arc", "sect", "ang"] as const) {
    // the third point only says where it ends; it can lie further out
    const s: Item = { id: 1, t, p: [[5, 5], at(10), [5, -1]] },
      m = mirrored(s, [[0, 9], [9, 9]]); // prettier-ignore
    expect(sweep(m[0], m[1], m[2])).toBeCloseTo(80, 6);
    if (t != "ang") expect(Math.hypot(m[1][0] - m[0][0], m[1][1] - m[0][1])).toBeCloseTo(2, 6);
    expect(m[0]).toEqual([5, 13]);
  }
  expect(mirrored({ id: 1, t: "seg", p: [[1, 1], [2, 1]] }, [[0, 0], [9, 0]])).toEqual([[1, -1], [2, -1]]); // prettier-ignore
});
test("what is moved stays on the figure", () => {
  const f = { ...newFig(), w: 16, h: 9 },
    s: Item = { id: 1, t: "circ", p: [[3, 3], [4, 3]] }; // prettier-ignore
  expect(within(f, [s], [0, 20])).toEqual([0, 5]);
  expect(within(f, [s], [-9, 1])).toEqual([-2, 1]);
  // what is larger than the figure moves freely
  expect(within(f, [{ id: 1, t: "seg", p: [[-3, 1], [20, 1]] }], [2, 0])).toEqual([2, 0]); // prettier-ignore
});
