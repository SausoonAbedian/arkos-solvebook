import { expect, test } from "vitest";
import { soFar } from "./ask";

test("an answer can be read while it is still being written", () => {
  const whole = JSON.stringify({
    say: 'Two weeks, "Ա" and\nmore.',
    name: "Fractions",
    groups: [
      { depth: 0, name: 'Week 1: "Halves" {a}' },
      { name: "Quarters", depth: 1 },
    ],
  });
  expect(soFar("")).toEqual({ say: "", groups: [] });
  expect(soFar('{"say":"Two we')).toEqual({ say: "Two we", groups: [] });
  // cut in the middle of a sign that is written with several letters
  expect(soFar('{"say":"Two \\u05').say).toBe("Two ");
  expect(soFar('{"say":"Two \\').say).toBe("Two ");
  expect(soFar(whole)).toEqual({ say: 'Two weeks, "Ա" and\nmore.', groups: JSON.parse(whole).groups });
  expect(soFar(whole.slice(0, -4)).groups.length).toBe(1);
  // however far it is, reading it never fails and never shows less than before
  let n = 0;
  for (let i = 0; i <= whole.length; i++) {
    const s = soFar(whole.slice(0, i));
    expect(s.say.length + s.groups.length).toBeGreaterThanOrEqual(n);
    n = s.say.length + s.groups.length;
  }
});
test("the words may stand before or after the list", () => {
  expect(soFar('{"name":"F","groups":[{"name":"A","depth":0}],"say":"It is d')).toEqual({ say: "It is d", groups: [{ name: "A", depth: 0 }] });
});
