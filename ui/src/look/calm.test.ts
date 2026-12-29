import { expect, test } from "vitest";
import app from "./app.css?raw";
import css from "./style.css?raw";

test("without animations nothing is on its way to its place", () => {
  const calm = css.slice(css.indexOf("(prefers-reduced-motion: reduce)"));
  // every property that changes would take one picture more to get there: on a slow PC a button then moves away under a click
  expect(calm.match(/transition: ([^;]+);/)?.[1], "In calm mode transitions have to be off, not only short: transition: none !important").toBe(
    "none !important",
  );
});
test("a printed page is as wide as the paper", () => {
  const print = app.slice(app.indexOf("@media print"));
  // the page is at least 1280 wide on the screen; on paper that made everything print at 62% of its size
  expect(print.slice(0, print.indexOf("\n}")), "While printing, body needs min-width: 0 !important").toMatch(/body \{[^}]*min-width: 0 !important/);
});
