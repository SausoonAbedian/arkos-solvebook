import { expect, test, vi } from "vitest";
import { door } from "./door";
import { getUpdate } from "./update";

test("an update restarts the app only for somebody who still waits for it, and is fetched once", async () => {
  let there = () => {};
  const get = vi.spyOn(door, "update").mockImplementation(() => new Promise<void>((yes) => (there = yes))),
    restart = vi.spyOn(door, "restart").mockResolvedValue(undefined);
  // one went to another page while it was fetched: something could be open there that is not saved
  const left = getUpdate(() => false);
  there();
  await left;
  expect(restart).not.toHaveBeenCalled();
  // away and back again: the second click waits for the same download
  const first = getUpdate(() => false),
    second = getUpdate(() => true);
  there();
  await Promise.all([first, second]);
  expect([get.mock.calls.length, restart.mock.calls.length]).toEqual([2, 1]);
  // one that fails can be tried again
  get.mockRejectedValueOnce(new Error("offline"));
  await expect(getUpdate(() => true)).rejects.toThrow("offline");
  const third = getUpdate(() => true);
  there();
  await third;
  expect(restart).toHaveBeenCalledTimes(2);
});
