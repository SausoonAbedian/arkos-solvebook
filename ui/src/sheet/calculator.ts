import { evaluate } from "../math/evaluate";
import type { Row } from "../math/row";

/** What is typed, and after = what it is worth. was: the first n signs are an earlier result, and v is its exact value. v: the value that stands there now. */
export type Calc = { row: Row; say: Row; v?: number; was?: { n: number; v: number } };
export const empty: Calc = { row: [], say: [] };
/** Degrees, as in school; with π in it the angle is meant the other way. */
export const inDegrees = (r: Row) => !r.includes("π");

const signs = (s: string): Row => [...s.replace("-", "−")];
/** Ten digits, and without a row of zeros: what is too large or too small gets fewer digits and a power of ten. */
function result(v: number): Row {
  const e = Number(v.toExponential(9).split("e")[1]);
  if (v && (e >= 12 || e < -9)) {
    const [m, p] = v.toExponential(5).split("e").map(Number);
    return [...signs(String(m)), "·", "1", "0", { k: "sup", a: signs(String(p)) }];
  }
  const s = v.toFixed(Math.max(0, 9 - e));
  return signs(s.includes(".") ? s.replace(/\.?0+$/, "") : s);
}
export function press(c: Calc, k: string): Calc {
  if (k == "C") return empty;
  if (k == "⌫") {
    const row = c.row.slice(0, -1);
    return { row, say: [], ...(c.was && row.length >= c.was.n && { was: c.was }) };
  }
  if (k == "=") {
    const v = evaluate(c.was ? ["a", ...c.row.slice(c.was.n)] : c.row, { a: c.was?.v ?? 0 }, inDegrees(c.row));
    return { ...c, say: v == null ? ["?"] : result(v), v: v ?? undefined };
  }
  // after a result a sign goes on with it, and everything else begins anew
  if (c.v == null) return { row: [...c.row, k], say: [], ...(c.was && { was: c.was }) };
  return "+−×÷".includes(k) ? { row: [...c.say, k], say: [], was: { n: c.say.length, v: c.v } } : { row: [k], say: [] };
}
