import { plainlyTrue } from "../math/evaluate";
import type { Entry, Step } from "../model";
import { check, sure } from "./ari";
import { simplest } from "./fractions";
import { seen } from "./geo";

export type Verdict = { state: "right" | "unfinished" | "wrong"; wrong_step: number; say: string; shorter: string };

/** What the app itself can say about a step. null: nothing, only an AI or a person can. */
const judge = (s: Step) => {
  if (s.k == "ari") return check(s.ari).state;
  if (s.k == "text") return "text";
  const t = s.k == "alg" ? plainlyTrue(s.row) : null;
  return t == null ? null : t ? "right" : "wrong";
};
/** Plain calculations are checked by the app itself: it is exact, at once, and costs nothing. */
export function checkHere(e: Pick<Entry, "no" | "steps">): Verdict | null {
  const v = e.steps.map(judge),
    wrong = v.indexOf("wrong");
  if (wrong >= 0) return { state: "wrong", wrong_step: wrong + 1, say: "", shorter: "" };
  if (!canCheckHere(e)) return null;
  const open = v.includes("sofar"),
    ari = e.steps.flatMap((s) => (s.k == "ari" ? [s.ari] : [])),
    unsure = ari.find((a) => !sure(a)),
    rows = unsure?.fr ? "One fraction is only half written." : "The rows between can't be checked here: look at them once more.",
    say = unsure
      ? open
        ? rows
        : `The result is right. ${rows}`
      : !open && ari.some((a) => a.fr && !simplest(a.fr))
        ? "The result is right. It can also be written in a simpler way."
        : "";
  return { state: open ? "unfinished" : "right", wrong_step: 0, say, shorter: "" };
}
/** Can the app judge all of it without an AI? Whether a given problem is solved it can't say. The answer never depends on whether the work is right, because a button that follows it would give that away. */
export const canCheckHere = (e: Pick<Entry, "no" | "steps">) =>
  e.no == null && e.steps.some((s) => s.k != "text") && e.steps.every((s) => judge(s) != null);
/** Is there anything in it? */
export const filled = (s: Step) =>
  s.k == "text" || s.k == "alg"
    ? s.row.length > 0
    : s.k == "geo"
      ? seen(s.fig).length + s.fig.inst.length > 0 || !!s.fig.o
      : s.k == "ari"
        ? !!(s.ari.op || s.ari.help || s.ari.nums.some(Boolean) || s.ari.fr?.some((p) => p.t.flat().some(Boolean)))
        : ["fx", "nline"].includes(s.chart.t) || s.chart.cells.some((r) => r.some(Boolean));
/** Is there anything to print? Numbers without a sign are no calculation yet. */
export const printed = (s: Step) => filled(s) && (s.k != "ari" || !!s.ari.op);
