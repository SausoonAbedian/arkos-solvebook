import { expect, test, vi } from "vitest";
import { door } from "./door";
import type { Step } from "./model";
import { change, db, flush, forget, keepProblem, load, newEntry, newProblem, removeAll, saveToClose, trouble } from "./store";

test("work is saved in a pause, and also when there is never one", async () => {
  vi.useFakeTimers();
  const save = vi.spyOn(door, "save").mockResolvedValue(undefined as never);
  // somebody who changes something every 200 ms, for 10 seconds
  for (let i = 0; i < 50; i++) {
    change(() => db.next++);
    await vi.advanceTimersByTimeAsync(200);
  }
  expect(save.mock.calls.length).toBeGreaterThanOrEqual(2);
  expect(save.mock.calls.length).toBeLessThan(6);
  await vi.advanceTimersByTimeAsync(500);
  expect(JSON.parse(save.mock.calls.at(-1)![0].set.next)).toBe(db.next);
  vi.useRealTimers();
});

const words = (t: string): Step[] => [{ id: 1, k: "text", row: [...t] }];
test("a problem is kept while one changes it: one visit makes one new version", () => {
  removeAll();
  const p = newProblem({ t: "Ladder", d: 2, src: "", steps: words("a") }),
    said = () => p.vers.map((v) => (v.steps[0]?.k == "text" ? v.steps[0].row.join("") : "")),
    visit = { version: false };
  keepProblem(p, "Ladder", words("a"), visit);
  expect(said()).toEqual(["a"]);
  for (const t of ["ab", "abc"]) keepProblem(p, "Ladder", words(t), visit);
  // the version a sheet may use stays as it was
  expect(said()).toEqual(["a", "abc"]);
  // all taken back: no version is left of it
  keepProblem(p, "Ladder", words("a"), visit);
  expect(said()).toEqual(["a"]);
  keepProblem(p, "High ladder", words("ad"), visit);
  keepProblem(p, "High ladder", words("adx"), { version: false });
  expect([p.t, ...said()]).toEqual(["High ladder", "a", "ad", "adx"]);
});
test("a new problem that is empty again is gone, everywhere", () => {
  removeAll();
  const p = newProblem({ t: "X", d: 2, src: "", steps: words("a") });
  db.groups.kids.push({ k: 1, n: "G", l: [p.no], kids: [] });
  db.sheets.push({ id: 2, n: "S", at: "", entries: [newEntry(p.no), newEntry(null)], open: 1 });
  forget(p.no);
  expect([db.problems.size, db.groups.kids[0].l.length, db.sheets[0].entries.length, db.sheets[0].open]).toEqual([0, 0, 1, 0]);
});
test("what waited to be saved in an earlier version of the app comes into the bank", async () => {
  removeAll();
  const old = { no: 5, t: "Old", d: 2, src: "", vers: [{ at: "", steps: words("a"), end: [] }] };
  vi.spyOn(door, "ais").mockResolvedValue([]);
  vi.spyOn(door, "load").mockResolvedValue({
    "problem:5": JSON.stringify(old),
    next: "50",
    curriculums: JSON.stringify(db.curs),
    drafts: JSON.stringify({ new: { t: "Begun", steps: words("b") }, "5": { t: "Old", steps: words("c") }, x: { t: "Only a name", steps: [] } }),
  });
  await load();
  expect([...db.problems.values()].map((p) => [p.t, p.vers.length])).toEqual([["Old", 2], ["Begun", 1]]); // prettier-ignore
});

test("a save that fails keeps the work, writes it later, and does not let the window close as if saved", async () => {
  const save = vi.spyOn(door, "save").mockRejectedValue(new Error("disk full"));
  change(() => db.next++);
  await expect(saveToClose()).rejects.toThrow("disk full");
  expect(trouble.save).toBe("disk full");
  save.mockReset().mockResolvedValue(undefined as never);
  await flush();
  expect(JSON.parse(save.mock.calls[0][0].set.next)).toBe(db.next);
  await expect(saveToClose()).resolves.toBeUndefined();
});
test("one damaged sheet or problem hides nothing else, is said, and is never deleted", async () => {
  const sheet = (id: number) => ({ id, n: "S" + id, at: "", entries: [{ ...newEntry(null), steps: words("a") }], open: 0 }),
    problem = (no: number) => ({ no, t: "P" + no, d: 2, src: "", vers: [{ at: "", steps: words("a"), end: [] }] }),
    school = { ...db.curs, kids: [{ k: 90, n: "School", l: [21], kids: [] }] };
  removeAll();
  db.problems.clear();
  const docs: Record<string, string> = {
    // cut off in the middle, readable but without its problems, and with a step of no kind
    "sheet:11": JSON.stringify(sheet(11)).slice(0, 40),
    "sheet:12": JSON.stringify({ id: 12, n: "S12", at: "", open: 0 }),
    "sheet:13": JSON.stringify(sheet(13)),
    "problem:21": JSON.stringify(problem(21)),
    "problem:22": JSON.stringify({ ...problem(22), vers: [{ at: "", steps: [{ id: 1, k: "?" }], end: [] }] }),
    curriculums: JSON.stringify(school).slice(0, 30),
    next: "",
  };
  vi.spyOn(door, "ais").mockResolvedValue([]);
  vi.spyOn(door, "load").mockResolvedValue(docs);
  const save = vi
    .spyOn(door, "save")
    .mockReset()
    .mockResolvedValue(undefined as never);
  await load();
  expect([db.sheets.map((s) => s.id), [...db.problems.keys()]]).toEqual([[13], [21]]);
  expect(trouble.load).toMatch(/^Damaged and not shown: 2 sheets, 1 problem, the curriculums\. Nothing of it was deleted/);
  // a new number is never one that is already in the file, also when the counter is what was damaged
  expect(db.next).toBeGreaterThan(22);
  change(() => db.sheets.pop());
  await flush();
  const { set, del } = save.mock.calls.at(-1)![0];
  // the healthy sheet that was taken away is deleted, the damaged ones are left as they are
  expect(del).toEqual(["sheet:13"]);
  expect(Object.keys(set).filter((k) => /^(sheet|problem):/.test(k))).toEqual([]);
  // the curriculums begin anew, so what was there is kept beside them, in the same save
  const [aside] = Object.keys(set).filter((k) => k.startsWith("damaged:curriculums:"));
  expect(JSON.parse(set[aside])).toBe(docs.curriculums);
  // at the next start it is still there, and is not said again
  save.mockClear();
  removeAll();
  vi.spyOn(door, "load").mockResolvedValue({ ...set, "problem:21": docs["problem:21"] });
  await load();
  expect(trouble.load).toBe("");
  change(() => db.next++);
  await flush();
  expect(save.mock.calls.flatMap((c) => c[0].del)).toEqual([]);
});
