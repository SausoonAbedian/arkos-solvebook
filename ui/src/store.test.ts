import { expect, test, vi } from "vitest";
import { door } from "./door";
import { change, db } from "./store";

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
