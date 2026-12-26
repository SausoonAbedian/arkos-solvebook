import { expect, test } from "vitest";
import { inside } from "../model";
import { change, db, newEntry, newProblem, removeAll } from "../store";
import { bringIn, pack, packAll } from "./bundle";

test("a file adds its work beside what is here and overwrites nothing", () => {
  change(() => {
    const p = newProblem({ t: "Ladder", d: 2, src: "Made by hand", steps: [] });
    db.sheets.push({ id: 90, n: "One", at: "2026-12-26T10:00:00Z", entries: [newEntry(p.no)], open: 0 });
    db.curs.kids.push({ k: 91, n: "Mine", l: [p.no], kids: [] });
  });
  const id = bringIn(pack(db.sheets[0]))!;
  expect(db.sheets.length).toBe(2);
  const [a, b] = db.sheets;
  expect(b.id).toBe(id);
  expect(b.entries[0].no).not.toBe(a.entries[0].no);
  expect(db.problems.get(b.entries[0].no!)!.t).toBe("Ladder");
  bringIn(packAll());
  expect([db.sheets.length, db.problems.size, db.curs.kids.length]).toEqual([4, 4, 2]);
  expect(inside(db.curs.kids[1]).length).toBe(1);
  for (const bad of ["", "{}", "[1]", '{"app":"Arkos Solvebook","v":1,"sheets":[{}],"problems":[]}'])
    expect(() => bringIn(bad)).toThrow("not a file");
  expect(db.sheets.length).toBe(4);
});
test("everything can be removed, and a backup brings it back", () => {
  db.ais = [{ id: "1", name: "Claude", tail: "3F7Q", model: "m", models: ["m"] }];
  change(() => db.groups.l.push(...db.problems.keys()));
  const file = packAll(),
    was = [db.sheets.length, db.problems.size, inside(db.curs).length];
  removeAll();
  expect([db.sheets.length, db.problems.size, inside(db.curs).length, inside(db.groups).length]).toEqual([0, 0, 0, 0]);
  expect(db.curs.kids.map((g) => g.n)).toEqual(["Armenian school"]);
  expect(db.ais.length).toBe(1);
  bringIn(file);
  expect([db.sheets.length, db.problems.size, inside(db.curs).length]).toEqual(was);
});
