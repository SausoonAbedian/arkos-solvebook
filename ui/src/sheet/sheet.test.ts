import src from "./AiPanel.tsx?raw";
import { tools } from "../look/tools.js";
import { expect, test } from "vitest";
import { borrowed, check, columnFor, played, read, result, solve, start, sure, typed, type Ari, type Op } from "./ari";
import { angle, away, bent, bowed, dist, extent, isRect, loop, marked, marksOn, meet, middle, mirror, mirrored, nameAt, nearlyRect, nextLetter, newFig, reach, shape, sizes, snap, straighten, sweep, tangents, within, written, type Item, type Fig, type P } from "./geo"; // prettier-ignore
import { add, makeShape, ready, work } from "./parts";

const addLine = (f: Fig, a: P, b: P) => work(f, (g) => add(g, "seg", a, b));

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
test("lines that close up can become a shape, and what is drawn is drawn to their crossing", () => {
  const f = newFig();
  addLine(f, [0, 0], [4, 4]);
  addLine(f, [0, 4], [4, 0]);
  expect(snap(f, [2.1, 2.05])?.word).toBe("point");
  addLine(f, [0, 4], [2, 2]);
  const g = newFig();
  addLine(g, [0, 4], [4, 4]);
  addLine(g, [4, 4], [2, 2]);
  expect(loop(g.items.filter((s) => s.t == "seg"))).toBeNull();
  addLine(g, [2, 2], [0, 4]);
  const ring = loop(g.items.filter((s) => s.t == "seg"))!;
  expect(ring).toHaveLength(3);
  work(g, (h) => makeShape(h, ring.map((p) => h.items.find((s) => s.t == "pt" && dist(s.p[0], p) < 1e-6)!.id))); // prettier-ignore
  expect(g.items.filter((s) => s.t != "pt").map((s) => s.t)).toEqual(["poly"]);
});
test("a line from before that is named by its two points gives them its letters, once", () => {
  const f = newFig();
  f.items.push({ id: 1, t: "seg", p: [[0, 0], [4, 0]], n: "AB" }, { id: 2, t: "seg", p: [[4, 3], [4, 0]], n: "CB" }, { id: 3, t: "seg", p: [[0, 0], [4, 3]], n: "5 cm" }); // prettier-ignore
  f.next = 4;
  const all = () => f.items.flatMap((s) => written(s, f.items).map((l) => [l.n, ...l.p])).sort();
  const was = all();
  expect(was).toEqual([["A", 0, 0], ["B", 4, 0], ["C", 4, 3]]); // prettier-ignore
  ready(f);
  expect(all()).toEqual(was);
  expect(nextLetter(f)).toBe("D");
  expect(f.items.find((s) => s.id == 3)!.n).toBe("5 cm");
  // the letters stand beside the ends, not on the line
  const at = f.items.flatMap((s) => written(s, f.items).map((l) => l.at));
  expect(at[0][0]).toBeLessThan(0);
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
  expect(loop([half, { id: 2, t: "seg", p: [[7, 5], [4, 9]] }, { id: 3, t: "seg", p: [[4, 9], [1, 5]] }])).toBeNull(); // prettier-ignore
});
test("a bent line that is mirrored keeps its form", () => {
  const s: Item = { id: 1, t: "seg", p: [[1, 5], [7, 5]], bend: 0.25 }, // prettier-ignore
    m = mirror(s, [[0, 5], [9, 5]]); // prettier-ignore
  expect(m.p).toEqual(s.p);
  expect(middle(m)[1]).toBeCloseTo(10 - middle(s)[1]);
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
test("a mark belongs to one side, and a side has marks of one kind only", () => {
  let s: Item = { id: 1, t: "poly", p: [[0, 0], [4, 0], [4, 3], [0, 3]] }; // prettier-ignore
  s = { ...s, ...marked(s, "tick", 1, 2) };
  expect([0, 1, 2, 3].map((i) => marksOn(s.tick, i))).toEqual([0, 2, 0, 0]);
  s = { ...s, ...marked(s, "arrow", 1, 1) };
  expect([marksOn(s.tick, 1), marksOn(s.arrow, 1), marksOn(s.arrow, 0)]).toEqual([0, 1, 0]);
  s = { ...s, ...marked(s, "arrow", 1, 0) };
  expect(s.arrow).toBeUndefined();
  // figures from before have one number for all sides, and a change changes only one of them
  const old = { ...s, tick: 2 };
  expect(marksOn(old.tick, 3)).toBe(2);
  expect([0, 1].map((i) => marksOn(marked(old, "tick", 0, 3).tick, i))).toEqual([3, 2]);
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

test("every button with words in the AI panel has a sign that is drawn, not a thin one", () => {
  const thin = [...src.matchAll(/<(?:Btn|Item)\s+i="([^"]+)"/g)].map((m) => m[1]).filter((k) => !(k in tools));
  expect(thin, `Thin signs are not seen in this panel. Use a sign drawn in look/tools.js, like "a-check", in place of: ${thin.join(", ")}`).toEqual(
    [],
  );
});

/** A calculation with what a learner has written under it: a text for each row, as it stands from the right, and "line". */
const wrote = (op: Op, nums: string[], ...rows: string[]): Ari => {
  const a = start(op, nums),
    n = a.rows[0].c.length;
  for (const t of rows) a.rows.push(t == "line" ? { t: "l", c: [] } : { t: "d", c: [...t.padStart(n)].map((x) => x.trim()) });
  return a;
};
test("right work is never called wrong, however far it is", () => {
  // every right solution, after every move
  for (const op of ["+", "−", "×", "÷"] as const)
    for (const nums of [
      ["47", "38"],
      ["1000", "999"],
      ["52", "17"],
      ["12", "34"],
      ["120", "305"],
      ["999", "99"],
      ["156", "12"],
      ["7", "3"],
      ["100", "4"],
    ]) {
      const s = solve(op, nums);
      for (let k = 0; s && k <= s.moves.length; k++) expect([op, ...nums, k, check(played(s, k)).state]).not.toContain("wrong");
    }
  // the rows of a multiplication, before there is a sum
  expect(check(wrote("×", ["12", "34"], "48")).state).toBe("sofar");
  expect(check(wrote("×", ["12", "34"], "48", "36 ")).state).toBe("sofar");
  expect(check(wrote("×", ["12", "34"], "48", "360")).state).toBe("sofar");
  expect(check(wrote("×", ["12", "34"], "48", "36 ", "line", "408")).state).toBe("right");
  expect(check(wrote("×", ["12", "34"], "48", "36 ", "line", "418")).state).toBe("wrong");
  // decimals that end in zeros, from the right
  for (const [op, a, b, w] of [
    ["+", "1.5", "1.5", "3.0"],
    ["+", "0.75", "0.25", "1.00"],
    ["−", "5.5", "2.5", "3.0"],
    ["×", "1.5", "2", "3.0"],
    ["×", "2.5", "4", "10.0"],
    ["×", "2.5", "4", "10"],
    ["+", "2.35", "1.15", "3.50"],
  ] as const)
    for (let k = 1; k <= w.length; k++) expect([op, a, b, w.slice(-k), check(wrote(op, [a, b], w.slice(-k))).state]).not.toContain("wrong");
  expect(check(wrote("+", ["1.5", "1.5"], "4.0")).state).toBe("wrong");
  expect(check(wrote("×", ["1.5", "2"], "4.0")).state).toBe("wrong");
});
test("the app knows which rows of a calculation it can't judge", () => {
  expect(sure(wrote("×", ["12", "34"], "48", "36 ", "line", "408"))).toBe(true);
  expect(sure(wrote("×", ["12", "34"], "36 ", "48", "line", "408"))).toBe(true);
  expect(sure(wrote("×", ["12", "34"], "49", "36 ", "line", "408"))).toBe(false);
  expect(sure(wrote("+", ["12", "34"], "46"))).toBe(true);
  const s = solve("÷", ["156", "12"])!;
  for (let k = 0; k <= s.moves.length; k++) expect(sure(played(s, k))).toBe(true);
  const bad = played(s, 9);
  bad.rows[1].c = ["", "1", "3", "", ""];
  expect(sure(bad)).toBe(false);
});
test("the buttons write the numbers of a calculation, and a crossed out digit can get a ten", () => {
  expect(["1", "2", ".", "5", "."].reduce(typed, "")).toBe("12.5");
  expect(typed("", ".")).toBe("0.");
  expect(typed("4", "+")).toBe("4");
  expect(borrowed("2", "1")).toBe("2/1");
  expect(borrowed("2/1", "2")).toBe("2/12");
  expect(borrowed("5/4", "3")).toBe("5/3");
});
test("what a second reviewer found in the checking of calculations", () => {
  const is = (state: string, known: boolean | null, op: Op, nums: string[], ...rows: string[]) => {
    const a = wrote(op, nums, ...rows);
    expect([op, ...nums, ...rows, check(a).state, known == null ? null : sure(a)]).toEqual([op, ...nums, ...rows, state, known]);
  };
  // a result below zero, with its sign
  is("right", true, "−", ["3", "5"], "−2");
  is("sofar", null, "−", ["3", "5"], "2");
  is("right", true, "−", ["12", "30"], "−18");
  is("wrong", null, "+", ["47", "38"], "−85");
  // signs and points where none belong
  is("wrong", null, "+", ["47", "38"], "8+5");
  is("wrong", null, "+", ["1.5", "1.0"], "2.5.");
  // other ways to calculate are not wrong, but not known either
  is("sofar", false, "×", ["23", "4"], "12", "80");
  is("sofar", false, "+", ["47", "38"], "15", "70");
  is("sofar", false, "×", ["12", "34"], "8", "40", "60", "300");
  is("right", false, "+", ["47", "38"], "16", "70", "line", "85");
  is("right", false, "×", ["23", "4"], "13", "80", "line", "92");
  // rows in the wrong place, twice, or missing
  is("right", false, "×", ["12", "34"], "48", "36", "line", "408");
  is("right", false, "×", ["12", "34"], "48", "48", "line", "408");
  is("right", false, "×", ["12", "34"], "48", "line", "408");
  is("sofar", false, "×", ["12", "34"], "48", "48");
  is("sofar", false, "×", ["12", "34"], "48", "36");
  is("sofar", false, "×", ["12", "34"], "6");
  is("sofar", false, "×", ["12", "34"], "480");
  is("sofar", false, "×", ["12", "10"], "1200");
  // a zero in the number: its row can be there or not
  is("right", true, "×", ["12", "304"], "48", "36  ", "line", "3648");
  is("right", true, "×", ["12", "304"], "48", "00 ", "36  ", "line", "3648");
  is("right", true, "×", ["1.2", "3.4"], "48", "36 ", "line", "4.08");
  is("right", true, "×", ["12", "34"], "408");
  // a zero at the end that is dropped or not yet a point
  for (const w of ["0", ".0", "5.0", "25.0", "25.00", "25"]) expect([w, check(wrote("×", ["10", "2.50"], w)).state]).not.toContain("wrong");
  is("sofar", true, "×", ["1.5", "5"], "75");
  // a line or an empty row under a finished result
  is("right", true, "+", ["47", "38"], "85", "line");
  is("right", true, "+", ["47", "38"], "85", " ");
  is("sofar", true, "×", ["12", "34"], "48", "36 ", "line");
  const div = (a: string, b: string, q: string, ...rows: string[]): Ari => ({
    op: "÷",
    nums: [a, b],
    q: [...q],
    rows: [a, ...rows].map((r) => ({ t: "d", c: [...r] })),
  });
  for (const q of ["0", "01", "013", "1", "13"]) expect([q, check(div("156", "12", q)).state]).not.toContain("wrong");
  expect(check(div("156", "12", "02"))).toEqual({ state: "wrong", at: { r: -1, c: 1 } });
  expect(check(div("1", "7", "0.(9")).state).toBe("wrong");
  expect(check(div("1", "6", "0.1(6")).state).toBe("sofar");
  expect(sure(div("7", "2", "3", "6", "0"))).toBe(false);
  expect(sure(div("7", "2", "3", "6", "1"))).toBe(true);
  // 612 ÷ 6: the zero in the middle has rows of its own, or none
  expect(sure(div("612", "6", "102", "6", "01", "0", "12", "12", "0"))).toBe(true);
  expect(sure(div("612", "6", "102", "6", "012", "12", "0"))).toBe(true);
  expect(sure(div("612", "6", "102", "6", "012", "13", "0"))).toBe(false);
});
test("in a division the first column is for the sign, and the digits stand under the number", () => {
  const d = start("÷", ["156", "12"]);
  // 156 itself begins in column 1
  expect(d.rows[0].c.slice(0, 2)).toEqual(["", "1"]);
  expect(columnFor(d, 0, "1")).toBe(1);
  expect(columnFor(d, 2, "5")).toBe(2);
  expect(columnFor(d, 2, "−")).toBe(0);
  expect(columnFor(d, 3, ".")).toBe(3);
  // everywhere else a sign or digit goes where the cursor is
  const m = start("×", ["12", "34"]);
  expect([columnFor(m, 0, "1"), columnFor(m, 3, "−")]).toEqual([0, 3]);
});
