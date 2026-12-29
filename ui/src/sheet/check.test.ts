import { expect, test } from "vitest";
import { fromTex } from "../math/tex";
import type { Step } from "../model";
import { newAri, start } from "./ari";
import { canCheckHere, checkHere, filled } from "./check";
import { newFig } from "./geo";

const alg = (t: string, id = 1): Step => ({ id, k: "alg", row: fromTex(t) }),
  text: Step = { id: 9, k: "text", row: ["S", "o"] };

test("plain calculations are judged without an AI", () => {
  expect(checkHere({ no: null, steps: [alg("3+5=8"), text] })?.state).toBe("right");
  expect(checkHere({ no: null, steps: [alg("3+5=8"), alg("2+2=5")] })).toMatchObject({ state: "wrong", wrong_step: 2 });
  expect(checkHere({ no: null, steps: [alg("x=5")] })).toBeNull();
  expect(checkHere({ no: 7, steps: [alg("3+5=8")] })).toBeNull();
});
test("whether the check is offered never says if the work is right", () => {
  for (const [right, wrong] of [
    ["3+5=8", "3+5=9"],
    ["x=5,3+5=8", "x=5,3+5=9"],
  ])
    // prettier-ignore
    for (const no of [null, 7]) {
      const can = (t: string) => canCheckHere({ no, steps: t.split(",").map((x) => alg(x)) });
      expect(can(right)).toBe(can(wrong));
    }
  expect(canCheckHere({ no: null, steps: [text] })).toBe(false);
  expect(canCheckHere({ no: null, steps: [] })).toBe(false);
});

test("only what was begun and left empty counts as empty", () => {
  expect([alg(""), { ...text, row: [] }, { id: 1, k: "geo", fig: newFig() }, { id: 1, k: "ari", ari: newAri() }].some((s) => filled(s as Step))).toBe(
    false,
  );
  expect(filled(text)).toBe(true);
  expect(filled({ id: 1, k: "geo", fig: { ...newFig(), items: [{ id: 1, t: "pt", p: [[1, 1]] }] } })).toBe(true);
  // numbers without a sign between them are work too
  expect(filled({ id: 1, k: "ari", ari: { ...newAri(), nums: ["12", ""] } })).toBe(true);
});

test("a row the app can't judge is never called right", () => {
  const a = start("×", ["12", "34"]),
    row = (t: string) => ({ t: "d" as const, c: [...t.padStart(a.rows[0].c.length)].map((x) => x.trim()) }),
    of = (first: string) =>
      checkHere({ no: null, steps: [{ id: 1, k: "ari", ari: { ...a, rows: [...a.rows, row(first), row("36 "), { t: "l", c: [] }, row("408")] } }] });
  expect(of("48")).toMatchObject({ state: "right", say: "" });
  expect(of("49")?.say).toContain("rows between");
});
test("unfinished work with a row the app can't judge is not called right so far", () => {
  const a = start("×", ["12", "34"]),
    row = { t: "d" as const, c: ["", "", "", "4", "9"] };
  expect(checkHere({ no: null, steps: [{ id: 1, k: "ari", ari: { ...a, rows: [...a.rows, row] } }] })).toMatchObject({
    state: "unfinished",
    say: expect.stringContaining("can't be checked"),
  });
});
