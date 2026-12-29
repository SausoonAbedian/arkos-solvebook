import { expect, test } from "vitest";
import { evaluate, plainlyTrue } from "./evaluate";
import { ahead, back, end, held, insert, lineEnd, left, nextEmpty, right, type Cursor, type Row } from "./row";
import { fromTex, textFromTex, textToTex, toTex } from "./tex";

test("a formula is built with buttons and the cursor goes to the next empty place", () => {
  let root: Row = [];
  let c: Cursor = end(root);
  [root, c] = insert(root, c, "x", "=", { k: "frac", a: [], b: [] });
  expect(c).toEqual({ path: [2, "a"], at: 0 });
  [root, c] = insert(root, c, "5");
  c = nextEmpty(root, c);
  expect(c).toEqual({ path: [2, "b"], at: 0 });
  [root, c] = insert(root, c, "2");
  expect(toTex(root)).toBe("x=\\frac{5}{2}");
  c = right(root, c);
  expect(c).toEqual({ path: [], at: 3 });
  c = left(root, c);
  expect(c).toEqual({ path: [2, "b"], at: 1 });
  [root, c] = back(root, c);
  [root, c] = back(root, c); // goes into the upper part, which is not empty
  expect(c).toEqual({ path: [2, "a"], at: 1 });
  [root, c] = back(root, c);
  [root, c] = back(root, c); // now the fraction is empty and goes
  expect(root).toEqual(["x", "="]);
});
test("the cursor walks through every place of a matrix and out again", () => {
  const root: Row = [{ k: "mx", l: "(", r: ")", rows: [[[], []], [[], []]] }]; // prettier-ignore
  let c: Cursor = { path: [], at: 0 };
  const seen: string[] = [];
  for (let i = 0; i < 5; i++) seen.push((c = right(root, c)).path.join());
  expect(seen).toEqual(["0,rows,0,0", "0,rows,0,1", "0,rows,1,0", "0,rows,1,1", ""]);
  expect(left(root, { path: [0, "rows", 1, 0], at: 0 }).path.join()).toBe("0,rows,0,1");
});
test("LaTeX goes in and out", () => {
  for (const t of [
    "\\frac{1}{2}",
    "x^{2}-5x+6=0",
    "\\sqrt[3]{8}",
    "\\int_{1}^{4} x^{2}dx",
    "\\left(a+b\\right)^{2}",
    "\\begin{pmatrix}1 & 2 \\\\ 3 & 4\\end{pmatrix}",
    "\\angle AOB=112.6^\\circ",
  ])
    expect(toTex(fromTex(toTex(fromTex(t))))).toBe(toTex(fromTex(t)));
  expect(toTex(fromTex("\\sin(30^\\circ) \\le \\tfrac12"))).toBe("\\sin \\left(30^\\circ\\right)\\le \\frac{1}{2}");
  expect(textToTex(textFromTex("Solve $x^2=4$."))).toBe("Solve $x^{2}=4$.");
  expect(textToTex(textFromTex("5% & more"))).toBe("5\\% \\& more");
  // signs that LaTeX doesn't take in a text
  expect(textToTex([..."−4 ≤ π"])).toBe("$-$4 $\\le$ $\\pi$");
  expect(textToTex([..."−4 ≤ π"], true)).toBe("−4 ≤ π");
  // broken input ends, and nothing throws
  for (const t of ["\\frac{1", "\\left(", "{{{", "\\begin{pmatrix} 1 &", "^", "\\sqrt["]) expect(() => fromTex(t)).not.toThrow();
});
test("formulas are worked out", () => {
  const v = (t: string, l?: Record<string, number>) => evaluate(fromTex(t), l);
  expect(v("2+3\\times 4")).toBe(14);
  expect(v("-2^2")).toBe(-4);
  expect(v("2x^2-1", { x: 3 })).toBe(17);
  expect(v("\\frac{1}{2}x", { x: 4 })).toBe(2);
  expect(v("\\sin 30^\\circ")).toBeCloseTo(0.5);
  expect(v("\\tan^{-1}\\frac{6}{4}")).toBeCloseTo(Math.atan(1.5));
  expect(v("\\sin x\\cos x", { x: 1 })).toBeCloseTo(Math.sin(1) * Math.cos(1));
  expect(v("|{-3}|")).toBeNull(); // loose lines are not brackets
  expect(v("\\left|-3\\right|")).toBe(3);
  for (const t of ["", "2+", "y", "1.2.3", "\\frac{1}{0}", "constructor"]) expect(v(t)).toBeNull();
});
test("plain calculations are checked without an AI, and only those", () => {
  const p = (t: string) => plainlyTrue(fromTex(t));
  expect(p("3+5=15")).toBe(false);
  expect(p("3+5=8")).toBe(true);
  expect(p("10\\div 3=3.33")).toBe(true);
  expect(p("10\\div 3=3.34")).toBe(false);
  expect(p("x=5")).toBeNull();
  expect(p("3+5")).toBeNull();
});
test("the places of a structure are filled one by one, also when a button made them from the same empty row", () => {
  const nothing: Row = [];
  const [root, c] = insert([], end([]), { k: "frac", a: nothing, b: nothing });
  expect(toTex(insert(root, c, "5")[0])).toBe("\\frac{5}{}");
});
test("a calculator for school counts angles in degrees", () => {
  const deg = (s: string) => evaluate(fromTex(s), {}, true);
  expect(deg("\\sin 30")).toBeCloseTo(0.5, 12);
  expect(deg("\\cos 60")).toBeCloseTo(0.5, 12);
  expect(deg("\\sin 180")).toBe(0);
  expect(deg("\\tan 45")).toBeCloseTo(1, 12);
  expect(deg("\\tan 90")).toBeNull();
  expect(deg("\\sin^{-1} 0.5")).toBeCloseTo(30, 10);
  expect(deg("\\sin 30^\\circ")).toBeCloseTo(0.5, 12);
  // everywhere else nothing changes
  expect(evaluate(fromTex("\\sin 30"))).toBeCloseTo(Math.sin(30), 12);
});

test("the spaces an AI writes on purpose are kept, and the others are not", () => {
  const seen = (s: string) =>
    fromTex(s)
      .filter((p) => typeof p == "string")
      .join("");
  expect(seen("5\\text{ cm}")).toBe("5 cm");
  expect(seen("35\\,\\text{cents}")).toBe("35 cents");
  expect(seen("x = 2 \\text{ or } x = 3")).toBe("x=2 or x=3");
  expect(seen("x=1,\\quad y=2")).toBe("x=1, y=2");
  expect(seen("20\\text{\\%}")).toBe("20%");
  // and they are still there after the way to the AI and back
  expect(toTex(fromTex(toTex(fromTex("5\\text{ cm}"))))).toBe(toTex(fromTex("5\\text{ cm}")));
  expect(seen(toTex(fromTex("5\\text{ cm}")))).toBe("5 cm");
  expect(evaluate(fromTex("3\\,000+1"))).toBe(3001);
});

test("a cursor whose place is gone, as after an undo, goes to the end", () => {
  const f: Row = ["1", { k: "frac", a: ["2"], b: [] }];
  expect(held(f, { path: [1, "a"], at: 1 })).toEqual({ path: [1, "a"], at: 1 });
  expect(held(["1"], { path: [1, "a"], at: 1 })).toEqual({ path: [], at: 1 });
  expect(held(["1"], { path: [], at: 4 })).toEqual({ path: [], at: 1 });
  expect(held(["1", "2"], { path: [1, "a"], at: 0 })).toEqual({ path: [], at: 2 });
});

test("in a text one can go to the ends of a line and delete ahead", () => {
  const t: Row = [..."ab\ncde\nf"];
  expect(lineEnd(t, { path: [], at: 5 }, -1).at).toBe(3);
  expect(lineEnd(t, { path: [], at: 5 }, 1).at).toBe(6);
  expect(lineEnd(t, { path: [], at: 0 }, -1).at).toBe(0);
  expect(lineEnd(t, { path: [], at: 8 }, 1).at).toBe(8);
  expect(ahead(t, { path: [], at: 0 })).toEqual([[..."b\ncde\nf"], { path: [], at: 0 }]);
  expect(ahead(t, { path: [], at: 8 })).toEqual([t, { path: [], at: 8 }]);
  // a structure is never deleted while something is in it: one goes into it
  const f: Row = [{ k: "frac", a: ["1"], b: [] }];
  expect(ahead(f, { path: [], at: 0 })).toEqual([f, { path: [0, "a"], at: 0 }]);
  expect(ahead([{ k: "sup", a: [] }], { path: [], at: 0 })).toEqual([[], { path: [], at: 0 }]);
});
test("a decimal may only be rounded where it has to be", () => {
  const is = (t: string) => plainlyTrue(fromTex(t));
  // what comes out even has to be written exactly
  for (const t of ["1.2+1.24=2.4", "0.5+0.04=0.5", "3.04=3.0", "1.5\\times 1.5=2.3", "2.4=2.36", "10-0.04=10.0", "7=7.4"])
    expect([t, is(t)]).toEqual([t, false]);
  for (const t of ["1.2+1.24=2.44", "1.5\\times 1.5=2.25", "2.50=2.5", "\\frac{1}{2}=0.5", "0.5=\\frac{1}{2}", "0.1+0.2=0.3", "50\\%=0.5"])
    expect([t, is(t)]).toEqual([t, true]);
  // a division, a root or pi may be rounded
  for (const t of ["10\\div 3=3.33", "\\frac{2}{3}=0.67", "\\sqrt{2}=1.41", "\\pi=3.14", "7\\div 8=0.88", "3\\times\\frac{1}{3}=1.0"])
    expect([t, is(t)]).toEqual([t, true]);
  for (const t of ["10\\div 3=3.34", "\\sqrt{2}=1.42", "\\frac{1}{2}=0.6"]) expect([t, is(t)]).toEqual([t, false]);
});
test("plain calculations are compared exactly, however large, and a number before a fraction is a mixed number", () => {
  const is = (t: string) => plainlyTrue(fromTex(t));
  const wrong = ["88291^{2}=7795300682", "123456789\\times 10=1234567891", "1000000000=1000000001", "10\\div 4=2.5=2.46", "1\\div 2=0.5=0.54", "6\\div 2=3.0=2.96", "2\\frac{1}{2}=1", "\\frac{3}{10}=0.5^{2}", "3!+0.04=6.0", "\\frac{1}{3}=34\\%"]; // prettier-ignore
  const right = ["88291^{2}=7795300681", "123456789\\times 10=1234567890", "100000000.1-100000000=0.1", "0.1+0.7=0.8", "2\\frac{1}{2}=2.5", "2\\frac{1}{2}=\\frac{5}{2}", "1\\frac{1}{2}+2\\frac{1}{3}=3\\frac{5}{6}", "10\\div 4=2.5=5\\div 2", "\\frac{1}{3}=0.33=0.3333", "0.67=\\frac{2}{3}", "\\frac{1}{3}=33.3\\%", "2^{10}=1024", "2^{-1}=0.5", "3!=6", "(2+3)\\times 4=20", "2(3+4)=14", "-3+5=2", "\\sqrt{16}=4", "\\frac{\\frac{1}{2}}{3}=\\frac{1}{6}"]; // prettier-ignore
  expect(wrong.filter((t) => is(t) !== false)).toEqual([]);
  expect(right.filter((t) => is(t) !== true)).toEqual([]);
  expect(evaluate(fromTex("2\\frac{1}{2}"))).toBe(2.5);
  // with a letter it stays a product
  expect(evaluate(fromTex("2\\frac{x}{2}"), { x: 3 })).toBe(3);
  expect(is("1\\div 0=1")).toBeNull();
});
