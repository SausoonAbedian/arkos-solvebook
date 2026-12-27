import { expect, test } from "vitest";
import { evaluate, plainlyTrue } from "../src/math/evaluate";
import { fromTex } from "../src/math/tex";
import { lookup } from "../src/find";
import { inside } from "../src/model";
import { db } from "../src/store";
import { build } from "./sample";

test("the sample is large, and no calculation in it is wrong", () => {
  const { problems, made } = build();
  expect(problems.size).toBeGreaterThan(5000);
  expect(db.sheets.length).toBeGreaterThan(150);
  const wrong: string[] = [];
  const look = (t: string, steps: { k: string; row?: unknown }[]) => {
    for (const s of steps) if (s.k == "alg" && plainlyTrue(s.row as never) === false) wrong.push(`${t}: ${JSON.stringify(s.row)}`);
  };
  for (const s of db.sheets) for (const e of s.entries) look(s.n, e.steps);
  for (const m of made.values())
    for (const x of m.sol) if (/^\$[^$]*$/.test(x) && plainlyTrue(fromTex(x.slice(1))) === false) wrong.push(`${m.t}: ${x}`);
  // where the last step is a plain calculation, its result is the one that is kept
  let compared = 0;
  for (const [no, m] of made) {
    const last = m.sol.findLast((x) => /^\$[^a-zA-Z\\]*=[\d.-]+$/.test(x)),
      end = evaluate(problems.get(no)!.vers[0].end);
    if (!last || end == null || m.sol.at(-1) != last) continue;
    compared++;
    if (Math.abs(Number(last.split("=")[1]) - end) > 1e-9) wrong.push(`${m.t}: ${last} but ${m.end}`);
  }
  expect(compared).toBeGreaterThan(500);
  expect(wrong).toEqual([]);
  expect(problems.size - new Set(inside(db.curs)).size).toBe(0);
  expect(JSON.stringify([...made.values()])).not.toMatch(/NaN|undefined|Infinity/);
});
test("a search through all of it is quick", () => {
  build();
  const from = performance.now(),
    found = lookup(db.groups, { at: db.groups.k, q: "armenian", from: 0 });
  expect(found.problems.length).toBeGreaterThan(5000);
  // it takes a few hundredths of a second; before every problem's curriculums were looked up at once, it took several seconds
  expect(performance.now() - from).toBeLessThan(700);
});
