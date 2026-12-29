import { expect, test, vi } from "vitest";
import { door } from "./door";
import type { Step } from "./model";
import { change, db, flush, forget, keepProblem, load, newEntry, newProblem, newSheet, removeAll, unkept, saveToClose, trouble } from "./store";

test("work is saved in a pause, and also when there is never one", async () => {
  vi.spyOn(door, "ais").mockResolvedValue([]);
  vi.spyOn(door, "load").mockResolvedValue({});
  await load();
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
test("what is typed while the last save before closing runs is saved too", async () => {
  const free: (() => void)[] = [],
    save = vi.spyOn(door, "save").mockImplementation(() => new Promise<void>((yes) => free.push(yes))),
    go = async () => (await vi.waitFor(() => expect(free.length).toBeGreaterThan(0)), free.shift()!()),
    last = () => JSON.parse(save.mock.calls.at(-1)![0].set.next);
  save.mockClear();
  change(() => db.next++);
  let closed = false;
  const closing = saveToClose().then(() => (closed = true));
  await vi.waitFor(() => expect(free.length).toBe(1));
  change(() => db.next++);
  await go();
  await vi.waitFor(() => expect(free.length).toBe(1));
  expect(closed).toBe(false);
  await go();
  await closing;
  expect(last()).toBe(db.next);
  // one stays after all, types on, and closes again: the first try must not say that all is saved
  closed = false;
  change(() => db.next++);
  void saveToClose().then(() => (closed = true));
  await vi.waitFor(() => expect(free.length).toBe(1));
  change(() => db.next++);
  const again = saveToClose();
  await go();
  await vi.waitFor(() => expect(free.length).toBe(1));
  expect(closed).toBe(false);
  await go();
  await again;
  expect(last()).toBe(db.next);
  save.mockReset().mockResolvedValue(undefined as never);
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

/** The work file as it is given to load(), and what is written into it afterwards. */
async function open(docs: Record<string, string>) {
  removeAll();
  await flush();
  Object.assign(db.curs, { kids: [] });
  db.next = 1;
  vi.spyOn(door, "ais").mockResolvedValue([]);
  vi.spyOn(door, "load").mockResolvedValue(docs);
  const save = vi
    .spyOn(door, "save")
    .mockReset()
    .mockResolvedValue(undefined as never);
  await load();
  return async () => {
    await flush();
    return {
      set: Object.assign({}, ...save.mock.calls.map((c) => c[0].set)) as Record<string, string>,
      del: save.mock.calls.flatMap((c) => c[0].del),
    };
  };
}
const sheet = (id: number, more = {}) => JSON.stringify({ id, n: "S" + id, at: "", entries: [], open: 0, ...more }),
  bare = { curriculums: '{"k":-2,"n":"","l":[],"kids":[]}' };
test("a window that is closed before the work is there, or when it could not be opened, writes nothing", async () => {
  vi.resetModules();
  const { door } = await import("./door"),
    store = await import("./store"),
    save = vi.spyOn(door, "save").mockResolvedValue(undefined as never);
  await store.saveToClose();
  vi.spyOn(door, "ais").mockResolvedValue([]);
  vi.spyOn(door, "load").mockRejectedValue(new Error("database is locked"));
  await expect(store.load()).rejects.toThrow("locked");
  await store.saveToClose();
  expect(save).not.toHaveBeenCalled();
});
test("a new sheet never gets the number of one that is there, whatever happened to the counter", async () => {
  const files: Record<string, string>[] = [
    { "sheet:2": sheet(2) },
    { next: "2", "sheet:2": '{"id":2,' },
    { next: "", "sheet:12": '{"id":1' },
    { next: "", "sheet:400": "" },
    { next: "1e300", "sheet:7": sheet(7) },
  ];
  for (const docs of files) {
    const written = await open({ ...bare, ...docs }),
      there = Object.keys(docs).find((k) => k.startsWith("sheet:"))!,
      made = Array.from({ length: 420 }, () => newSheet().id);
    expect(made).not.toContain(+there.slice(6));
    expect(new Set(made).size).toBe(420);
    expect((await written()).del).toEqual([]);
  }
});
test("work whose number was damaged is found by its name in the file, and nothing is deleted", async () => {
  const written = await open({ ...bare, next: "50", "sheet:11": sheet(12), "sheet:12": sheet(12), "problem:21": JSON.stringify({ no: 22, t: "P", d: 2, src: "", vers: [{ at: "", steps: [], end: [] }] }) }); // prettier-ignore
  expect([db.sheets.map((s) => s.id), [...db.problems.keys()], db.problems.get(21)?.no]).toEqual([[11, 12], [21], 21]);
  change(() => {});
  expect((await written()).del).toEqual([]);
});
test("what would break the lists or every change is damaged, and so are drafts that can't be read", async () => {
  const entry = { id: 1, no: null, v: 0, steps: [], state: 4, hints: [], past: [], next: [] };
  await open({ ...bare, next: "50", "sheet:1": sheet(1, { at: undefined }), "sheet:2": sheet(2, { n: 5 }), "sheet:3": sheet(3, { entries: [{ ...entry, past: undefined }] }), "sheet:4": sheet(4, { entries: [entry] }), "sheet:x9": sheet(9), drafts: '{"21":{"t":"x"}}' }); // prettier-ignore
  expect(db.sheets.map((s) => s.id)).toEqual([4]);
  expect(trouble.load).toMatch("4 sheets, what was being made");
});
test("who removes everything also removes what is damaged", async () => {
  const written = await open({ ...bare, next: "50", "sheet:2": "{", "damaged:groups:1": '"{"' });
  removeAll();
  expect(trouble.load).toBe("");
  expect((await written()).del.sort()).toEqual(["damaged:groups:1", "sheet:2"]);
});
test("a number that is too large to count on from is no number", async () => {
  for (const docs of [
    { ...bare, next: "9007199254740990" },
    {
      ...bare,
      next: "5",
      "sheet:3": sheet(3, { entries: [{ id: 9007199254740989, no: null, v: 0, steps: [], state: 4, hints: [], past: [], next: [] }] }),
    },
  ]) {
    await open(docs);
    const there = db.sheets.map((s) => s.id),
      made = Array.from({ length: 5 }, () => newSheet().id);
    expect(new Set([...there, ...made]).size).toBe(there.length + 5);
  }
});
test("drafts that are damaged further inside don't lock anybody out", async () => {
  for (const s of [
    { id: 1, k: "geo", fig: { items: [null], inst: [] } },
    { id: 1, k: "chart", chart: { t: "pie", fs: [], cells: [null] } },
  ]) {
    await open({ ...bare, next: "50", "sheet:4": sheet(4), drafts: JSON.stringify({ new: { t: "x", steps: [s] } }) });
    expect(db.sheets.map((x) => x.id)).toEqual([4]);
    expect(trouble.load).toMatch("what was being made");
  }
});
test("removing everything while a save is still running leaves nothing behind", async () => {
  const written = await open({ ...bare, next: "50", "sheet:2": "{", "sheet:4": sheet(4) });
  let go = () => {};
  vi.spyOn(door, "save").mockImplementationOnce(() => new Promise<void>((y) => (go = y)) as never);
  change(() => db.next++);
  const running = flush();
  await Promise.resolve();
  removeAll();
  go();
  await running;
  expect((await written()).del.sort()).toEqual(["sheet:2", "sheet:4"]);
});

test("who removes everything also removes what AI made and nobody has kept yet", () => {
  unkept.set("making", { talk: [{ me: "Three problems" }] });
  removeAll();
  expect(unkept.size).toBe(0);
});
