import { expect, test } from "vitest";
import { inside, type Group } from "../model";
import { change, db, newEntry, newProblem, removeAll } from "../store";
import { bringIn, pack, packAll } from "./bundle";

test("a file adds its work beside what is here and overwrites nothing", () => {
  change(() => {
    const p = newProblem({ t: "Ladder", d: 2, src: "Made by hand", steps: [] });
    db.sheets.push({ id: 90, n: "One", at: "2026-12-26T10:00:00Z", entries: [newEntry(p.no)], open: 0 });
    db.curs.kids.push({ k: 91, n: "Mine", l: [p.no], kids: [] });
  });
  let file = pack(db.sheets[0]);
  change(() => {
    db.sheets[0].n = "One, changed";
    [...db.problems.values()][0].vers.push({ at: "", steps: [], end: ["1"] });
  });
  const { id } = bringIn(file);
  expect(db.sheets.length).toBe(2);
  const [a, b] = db.sheets;
  expect(b.id).toBe(id);
  expect(b.entries[0].no).not.toBe(a.entries[0].no);
  expect(db.problems.get(b.entries[0].no!)!.t).toBe("Ladder");
  file = packAll();
  change(() => {
    for (const s of db.sheets) s.n += "!";
    for (const p of db.problems.values()) p.t += "!";
  });
  expect(bringIn(file)).toMatchObject({ id: null, sheets: 2, problems: 2 });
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

test("a file that is opened twice comes in once, and it can be undone", () => {
  removeAll();
  let id = 5000;
  const g = (n: string, l: number[], kids: Group[] = []): Group => ({ k: id++, n, l, kids });
  const all = () => JSON.stringify([db.sheets, [...db.problems.values()], db.curs, db.groups]),
    size = () => [db.sheets.length, db.problems.size, db.groups.kids.length, inside(db.groups).length, db.curs.kids.length];
  change(() => {
    const [a, b] = ["A", "B"].map((t) => newProblem({ t, d: 2, src: "", steps: [{ id: 1, k: "text", row: [t] }] }).no);
    db.sheets.push({ id: 7, n: "S", at: "x", entries: [newEntry(a)], open: 0 });
    db.groups.kids.push(g("Shapes", [a], [g("Round", [b])]));
    db.curs.kids.push(g("Grade 5", [b]));
  });
  const file = packAll();
  removeAll();
  change(() => db.groups.kids.push(g("Shapes", [])));
  const before = all();
  const r = bringIn(file);
  expect(r).toMatchObject({ sheets: 1, problems: 2, twice: 0, more: true });
  // a group of the same name is one group
  expect(size()).toEqual([1, 2, 1, 2, 2]);
  const once = all();
  expect(bringIn(file)).toMatchObject({ sheets: 0, problems: 0, twice: 3, more: false });
  expect(all()).toBe(once);
  // a sheet that is here already is the one that opens
  expect(bringIn(pack(db.sheets[0])).id).toBe(db.sheets[0].id);
  // only what is missing comes back, and to its place; what was changed here stays, and the other comes beside it
  change(() => {
    const [a, b] = db.problems.values();
    db.problems.delete(b.no);
    db.groups.kids[0].kids[0].l = [];
    a.t = "A, mine";
  });
  expect(bringIn(file)).toMatchObject({ problems: 2 });
  expect([...db.problems.values()].map((p) => p.t).sort()).toEqual(["A", "A, mine", "B"]);
  expect([db.groups.kids.length, db.groups.kids[0].kids.length, inside(db.groups).length]).toEqual([1, 1, 3]);
  removeAll();
  change(() => db.groups.kids.push(...(JSON.parse(before)[3] as Group).kids));
  const start = all(),
    back = bringIn(file);
  change(back.undo);
  expect(all()).toBe(start);
});
