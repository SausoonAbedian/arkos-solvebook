import { expect, test } from "vitest";
import { toTex } from "../math/tex";
import { solution, type Op } from "./ari";
import { checkFractions, halfWritten, isFraction, lineOf, nextBox, simplest, solveFractions, soundFractions, type Fr, type Part } from "./fractions";

/** "1 1/2" as its three boxes. */
const fr = (s: string): Fr => {
  const m = s.match(/^(−?\d*)(?:\s*(\d*)\/(\d*))?$/)!;
  return s.includes("/") && !s.includes(" ")
    ? [s.startsWith("−") ? "−" : "", s.replace("−", "").split("/")[0], s.split("/")[1]]
    : [m[1], m[2] ?? "", m[3] ?? ""];
};
const part = (s: string): Part => {
  const op = (s.match(/ ([+×÷−]) /)?.[1] ?? null) as Op | null;
  return { op, t: (op ? s.split(` ${op} `) : [s]).map(fr) };
};
const line = (s: string) => s.split(" = ").map(part);
const is = (s: string) => checkFractions(line(s)).state;

test("a calculation with fractions is right when every part is worth the same", () => {
  expect(is("1/2 + 1/3 = 3/6 + 2/6 = 5/6")).toBe("right");
  expect(is("1/2 + 1/3 = 5/6")).toBe("right");
  expect(is("1/2 + 1/3 = 10/12")).toBe("right");
  expect(is("1 1/2 + 2/3 = 3/2 + 2/3 = 9/6 + 4/6 = 13/6 = 2 1/6")).toBe("right");
  expect(is("3/4 ÷ 2/5 = 3/4 × 5/2 = 15/8")).toBe("right");
  expect(is("1/3 − 1/2 = −1/6")).toBe("right");
  expect(is("1/2 + 1/2 = 1")).toBe("right");
  expect(is("2 × 3/4 = 6/4 = 1 1/2")).toBe("right");
  // the parts can be split in another way
  expect(is("5/4 + 1/4 = 1 + 2/4 = 6/4")).toBe("right");
});
test("a mistake is found where it stands, and unfinished work is not called wrong", () => {
  expect(checkFractions(line("1/2 + 1/3 = 3/6 + 3/6"))).toEqual({ state: "wrong", at: { r: 1, c: 4 } });
  expect(checkFractions(line("1/2 + 1/3 = 3/6 + 2/6 = 5/12"))).toEqual({ state: "wrong", at: { r: 2, c: 1 } });
  expect(is("1/2 + 1/3 = 2/5")).toBe("wrong");
  expect(is("3/4 ÷ 2/5 = 4/3 × 2/5")).toBe("wrong");
  expect(is("1/2 + 1/3 = 5/0")).toBe("wrong");
  for (const s of ["1/2 + 1/3", "1/2 + 1/3 = 3/6 + 2/6", "1/2 + 1/3 = 3/ + /", "1/2 + 1/3 = /", "1/2 + 1/3 = 7/"])
    expect([s, is(s)]).toEqual([s, "sofar"]);
  expect(halfWritten(line("1/2 + 1/3 = 7/"))).toBe(true);
  expect(halfWritten(line("1/2 + 1/3 = /"))).toBe(false);
  expect(halfWritten(line("1/2 + 1/3 = 5/6"))).toBe(false);
});
test("the simplest form is known", () => {
  expect(["5/6", "10/12", "2", "1 2/4", "0/3"].map((s) => simplest([part(s)]))).toEqual([true, false, true, false, false]);
  expect(["1/2", "2", "1 1/2", "1/0", "1/", "", "0/3"].map((s) => isFraction(fr(s)))).toEqual([true, true, true, false, false, false, true]);
});
test("the full solution is right after every part, ends in its simplest form, and has words for each", () => {
  const some = ["1/2", "1/3", "5/6", "3/4", "7/4", "2", "1 1/2", "2 3/4", "9/3", "10", "0/5", "12/18"];
  for (const op of ["+", "−", "×", "÷"] as Op[])
    for (const a of some)
      for (const b of some) {
        if (op == "÷" && b.startsWith("0")) continue;
        const { l, says } = solveFractions({ op, t: [fr(a), fr(b)] });
        expect(says).toHaveLength(l.length - 1);
        for (let k = 1; k <= l.length; k++) expect([a, op, b, k, checkFractions(l.slice(0, k)).state]).not.toContain("wrong");
        expect([a, op, b, checkFractions(l).state, simplest(l)]).toEqual([a, op, b, "right", true]);
      }
  expect(toTex(lineOf(solveFractions(part("1 1/2 + 2/3")).l))).toBe(
    "1\\frac{1}{2}+\\frac{2}{3}=\\frac{3}{2}+\\frac{2}{3}=\\frac{9}{6}+\\frac{4}{6}=\\frac{13}{6}=2\\frac{1}{6}",
  );
  expect(checkFractions(solveFractions(part("1/2 + 1/3 + 1/6")).l).state).toBe("right");
});
test("the cursor goes from box to box, and past a whole number that is not there", () => {
  const l = line("1/2 + 1/3 = / + 2 /");
  expect(nextBox(l, { r: 1, c: 1 }, 1)).toEqual({ r: 1, c: 2 });
  expect(nextBox(l, { r: 1, c: 2 }, 1)).toEqual({ r: 1, c: 3 });
  expect(nextBox(l, { r: 0, c: 2 }, 1)).toEqual({ r: 0, c: 4 });
  expect(nextBox(l, { r: 0, c: 5 }, 1)).toEqual({ r: 0, c: 5 });
  expect(nextBox(l, { r: 0, c: 1 }, -1, true)).toEqual({ r: 0, c: 0 });
});
test("what a second reviewer found in the fractions", () => {
  // the whole number of a mixed one is written first, and that is no mistake yet
  for (const s of ["1 1/2 + 2/3 = 2 /", "1/2 + 1 1/3 = 3/6 + 1 /"]) expect([s, is(s), halfWritten(line(s))]).toEqual([s, "sofar", true]);
  // but this can never become right
  for (const s of ["3/4 + 1/4 = 2", "1 1/2 + 2/3 = 3 /", "1 1/2 + 2/3 = 1 /"]) expect([s, is(s)]).toEqual([s, "wrong"]);
  expect(is("1/3 − 3/2 = −1 /")).toBe("sofar");
  expect(["1 7/6", "5/1", "13/6", "2 1/6"].map((s) => simplest([part(s)]))).toEqual([false, false, true, true]);
  // below zero, also turned over
  const end = (s: string) => toTex(lineOf([solveFractions(part(s)).l.at(-1)!]));
  expect([end("1/2 ÷ −3/4"), end("−1/2 × 3/4"), end("−1 1/2 ÷ −1/2")]).toEqual(["-\\frac{2}{3}", "-\\frac{3}{8}", "3"]);
  expect(JSON.stringify(solveFractions(part("−1/2 × 3/4")))).not.toContain("-");
  expect(solveFractions(part("2 + 3")).says).toEqual(["Add the numbers."]);
  expect(solveFractions(part("2 × 3")).says).toEqual(["Multiply the numbers."]);
  // the part with the cursor may have gone with an undo
  expect(nextBox(line("1/2 + 1/3"), { r: 1, c: 1 }, 1)).toEqual({ r: 0, c: 1 });
  const all = { op: "+" as const, nums: [], rows: [], q: [] };
  expect(solution({ ...all, fr: line("1/ + 2/3") })).toBeNull();
  expect(solution({ ...all, fr: line("1/0 + 2/3") })).toBeNull();
  expect(solution({ ...all, op: "÷", fr: line("1/2 ÷ 0/3") })).toBeNull();
});
test("a damaged calculation with fractions is known as damaged", () => {
  const ok = (fr: unknown, op: Op | null = "+") => soundFractions(fr, op);
  expect([ok(line("1/2 + 1/3")), ok(line("1/2 + 1/3 = 5/")), ok([{ op: null, t: [["", "", ""], ["", "", ""]] }], null)]).toEqual([true, true, true]); // prettier-ignore
  for (const bad of [
    null,
    [],
    [{ op: "+", t: [] }],
    [{ op: "+", t: [[], []] }],
    [
      {
        op: "+",
        t: [
          [1, 2, 3],
          ["", "1", "2"],
        ],
      },
    ],
    [
      {
        op: "+",
        t: [
          ["", "a", "2"],
          ["", "1", "2"],
        ],
      },
    ],
    line("1/0 + 1/2"),
    line("1/2"),
    line("1/ + 1/2"),
    [
      ...line("1/2 + 1/3"),
      {
        op: null,
        t: [
          ["", "5", "6"],
          ["", "1", "2"],
        ],
      },
    ],
    [...line("1/2 + 1/3"), null],
  ])
    // prettier-ignore
    expect([JSON.stringify(bad), ok(bad)]).toEqual([JSON.stringify(bad), false]);
  expect(ok(line("1/2 ÷ 0/3"), "÷")).toBe(false);
});
