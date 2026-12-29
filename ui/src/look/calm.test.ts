import { expect, test } from "vitest";
import css from "./style.css?raw";

test("without animations nothing is on its way to its place", () => {
  const calm = css.slice(css.indexOf("(prefers-reduced-motion: reduce)"));
  // every property that changes would take one picture more to get there: on a slow PC a button then moves away under a click
  expect(calm.match(/transition: ([^;]+);/)?.[1], "In calm mode transitions have to be off, not only short: transition: none !important").toBe(
    "none !important",
  );
});
