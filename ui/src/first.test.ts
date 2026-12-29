import { expect, test } from "vitest";
import { fromTex } from "./math/tex";
import type { Body, Entry, Sheet } from "./model";
import { newChart } from "./sheet/chart";
import { newFig } from "./sheet/geo";
import { newAri, start } from "./sheet/ari";
import { add, work } from "./sheet/parts";
import { db } from "./store";
import { firstWords } from "./words";

const sheet = (n: string, ...e: (Body[] | number)[]): Sheet => ({
  id: 1,
  n,
  at: "",
  open: 0,
  entries: e.map((x, i): Entry => ({ id: i, no: typeof x == "number" ? x : null, v: 0, steps: typeof x == "number" ? [] : x.map((b, k) => ({ ...b, id: k })), state: 4, hints: [], past: [], next: [] })), // prettier-ignore
});
const alg = (t: string): Body => ({ k: "alg", row: fromTex(t) }),
  text = (t: string): Body => ({ k: "text", row: [...t] });

test("the first words of a sheet say what is on it, in one plain line", () => {
  const of = (...b: Body[]) => firstWords(sheet("New sheet", b));
  expect(of(text("Ann has 3 apples.\nBob has 5."))).toBe("Ann has 3 apples. Bob has 5.");
  expect(of(alg("2+2=4"), alg("x^2-5x+6=0"))).toBe("2 + 2 = 4, x² − 5x + 6 = 0");
  expect(of(alg("x=\\frac{-b+\\sqrt{25}}{2a}"))).toBe("x = (−b + √25)/2a");
  expect(of(alg("\\frac{1}{2}"))).toBe("1/2");
  expect(of({ k: "ari", ari: start("×", ["23", "14"]) })).toBe("23 × 14");
  expect(of({ k: "ari", ari: { ...newAri(), op: "+", fr: [{ op: "+", t: [["", "1", "2"], ["1", "1", "3"]] }] } })).toBe("1/2 + 1 1/3"); // prettier-ignore
  expect(of({ k: "chart", chart: newChart("bars") }, { k: "chart", chart: { ...newChart("fx"), fs: [fromTex("x^2")] } })).toBe("Graph of y = x²");
  const fig = newFig();
  work(fig, (g) => add(g, "tri", [1, 1], [5, 5]));
  expect(of({ k: "geo", fig })).toBe("Triangle ABC");
  // from before figures hung on points, or from an AI
  expect(of({ k: "geo", fig: { ...newFig(), items: [{ id: 1, t: "circ", p: [[3, 3], [5, 3]] }] } })).toBe("Circle"); // prettier-ignore
  // what was begun and left empty says nothing
  expect(of(text(""), { k: "geo", fig: newFig() }, { k: "ari", ari: newAri() })).toBe("");
  expect(firstWords(sheet("New sheet"))).toBe("");
  expect(of(text("word ".repeat(100))).length).toBeLessThan(140);
});
test("of problems it is their names, but not the one the sheet is called after", () => {
  const p = (no: number, t: string) => db.problems.set(no, { no, t, d: 2, src: "", vers: [] });
  (p(1, "Apples"), p(2, "Pears"));
  expect(firstWords(sheet("Apples", 1, 2))).toBe("Pears");
  expect(firstWords(sheet("Homework", 1, 2))).toBe("Apples, Pears");
  expect(firstWords(sheet("Apples", 1))).toBe("");
  // a problem that is damaged or missing is passed over
  expect(firstWords(sheet("Homework", 99, [alg("3+5=8")]))).toBe("3 + 5 = 8");
});
