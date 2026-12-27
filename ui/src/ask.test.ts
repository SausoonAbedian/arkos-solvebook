import { expect, test } from "vitest";
import { soFar } from "./ask";

const whole = {
  name: "Fractions",
  groups: [
    { depth: 0, name: 'Week 1: "Halves" {a}' },
    { name: "[Quarters]", depth: 1, steps: [{ body: "\\frac{1}{2} \u0531", points: [1.5, -2] }] },
  ],
  say: 'Two weeks, "Ա" 😀 and\nmore.',
};
test("an answer can be read while it is still being written", () => {
  expect(soFar("")).toEqual({});
  expect(soFar("Here it is")).toEqual({});
  expect(soFar('{"say":"Two we')).toEqual({ say: "Two we" });
  // cut in the middle of a sign that is written with several letters
  expect(soFar('{"say":"Two \\u05')).toEqual({ say: "Two " });
  expect(soFar('{"say":"Two \\')).toEqual({ say: "Two " });
  expect(soFar('{"a":[1,2],"sa')).toEqual({ a: [1, 2] });
  const t = JSON.stringify(whole);
  expect(soFar(t)).toEqual(whole);
  // however far it is, reading it never fails and never shows less than before
  let n = 0;
  for (let i = 1; i <= t.length; i++) {
    const s = soFar<typeof whole>(t.slice(0, i)),
      now = (s.name ?? "").length + (s.groups ?? []).map((g) => 1 + (g.name ?? "").length).reduce((a, b) => a + b, 0) + (s.say ?? "").length;
    expect(now).toBeGreaterThanOrEqual(n);
    n = now;
  }
});
