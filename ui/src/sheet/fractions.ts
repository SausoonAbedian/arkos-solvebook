import type { Row } from "../math/row";
import type { Op, Spot, Verdict } from "./ari";

/** A fraction as it is written: the whole number in front, with its minus, then the top and the bottom number. */
export type Fr = [string, string, string];
/** One part of the line between two equals signs: the sign, and the fractions it stands between. The first one is what is given. */
export type Part = { op: Op | null; t: Fr[] };
/** Where the cursor is: r is the part, c counts three boxes for every fraction. */
export const frAt = (term: number, box: number) => term * 3 + box;

type Value = [bigint, bigint];
const none = (f: Fr) => !f.some(Boolean);
/** What it is worth. null: something is still missing. */
export function valueOf([w, n, d]: Fr): Value | null {
  const whole = w.replace("−", "");
  if (!n != !d || (!whole && !n)) return null;
  const low = BigInt(d || 1),
    v = BigInt(whole || 0) * low + BigInt(n || 0);
  return [w.startsWith("−") ? -v : v, low];
}
const count = (op: Op, [a, b]: Value, [c, d]: Value): Value =>
  op == "+" ? [a * d + c * b, b * d] : op == "−" ? [a * d - c * b, b * d] : op == "×" ? [a * c, b * d] : [a * d, b * c];
const total = (p: Part): Value | null => {
  const l = p.t.map(valueOf);
  return l.some((x) => !x) ? null : (l as Value[]).reduce((a, b) => count(p.op!, a, b));
};
const same = (a: Value, b: Value) => a[1] != 0n && b[1] != 0n && a[0] * b[1] == b[0] * a[1];
const abs = (v: bigint) => (v < 0n ? -v : v);
const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : abs(a));

/** Can one calculate with it? A bottom number of zero is no fraction. */
export const isFraction = (f: Fr) => {
  const v = valueOf(f);
  return !!v && v[1] != 0n;
};
/** A whole number whose fraction is still empty can become a mixed number: can the part then be worth as much as it should? */
function canBecome(p: Part, want: Value) {
  if (!p.t.some((f) => f[0].replace("−", "") && !f[1])) return false;
  if (p.op && p.op != "+") return true;
  const reach = (minus: boolean) =>
    p.t
      .map((f): Value => {
        const [n, d] = valueOf(f)!;
        return f[1] || f[0].startsWith("−") != minus ? [n, d] : [n + (minus ? -d : d), d];
      })
      .reduce((a, b) => count("+", a, b));
  const less = (a: Value, b: Value) => a[0] * b[1] < b[0] * a[1];
  return less(reach(true), want) && less(want, reach(false));
}
/** Every part has to be worth the same as what is given. */
export function checkFractions(l: Part[]): Verdict {
  const want = total(l[0]);
  if (!want) return { state: "sofar" };
  let open = l.length < 2;
  for (const [r, p] of l.entries()) {
    const v = r ? total(p) : want;
    if (!v) open = true;
    else if (!same(v, want) && canBecome(p, want)) open = true;
    else if (!same(v, want)) {
      // of new fractions it is the first one that is not worth what stood there
      const alike = p.op == l[0].op && p.t.length == l[0].t.length,
        k = alike ? p.t.findIndex((f, i) => !same(valueOf(f)!, valueOf(l[0].t[i])!)) : 0,
        at = Math.max(0, k);
      return { state: "wrong", at: { r, c: frAt(at, p.t[at][1] ? 1 : 0) } };
    }
  }
  return { state: open || l.at(-1)!.t.length > 1 ? "sofar" : "right" };
}
/** Was something begun and not finished, so that nothing can be said about it? */
export function halfWritten(l: Part[]) {
  const want = total(l[0]);
  return l.slice(1).some((p) => {
    const v = total(p);
    return v ? !!want && !same(v, want) && canBecome(p, want) : !p.t.every(none);
  });
}
/** Is the result in its simplest form? */
export function simplest(l: Part[]) {
  const [w, n, d] = l.at(-1)!.t[0];
  return !d || (d != "1" && gcd(BigInt(n), BigInt(d)) == 1n && !(w.replace("−", "") && BigInt(n) >= BigInt(d)));
}

/** With its bottom number, also where one would not write it. */
const over = ([n, d]: Value): Fr => [n < 0n ? "−" : "", String(abs(n)), String(d)];
const text = (v: Value): Fr => (v[1] == 1n ? [String(v[0]).replace("-", "−"), "", ""] : over(v));
/** 7/6 is 1 1/6. */
const mixed = ([n, d]: Value): Fr => {
  const w = abs(n) / d,
    rest = abs(n) % d;
  return [(n < 0n ? "−" : "") + (w || !rest ? w : ""), rest ? String(rest) : "", rest ? String(d) : ""];
};
/** The full solution, part by part, each with the words for it. */
export function solveFractions(given: Part): { l: Part[]; says: string[] } {
  const l = [given],
    says: string[] = [],
    op = given.op!,
    put = (p: Part, say: string) => {
      if (JSON.stringify(p) == JSON.stringify(l.at(-1))) return;
      l.push(p);
      says.push(say);
    };
  // a whole number is a fraction over 1, but it is only written so where that helps
  const v = given.t.map((f) => valueOf(f)!);
  if (given.t.some((f) => f[0] && f[1]))
    put({ op, t: v.map(text) }, "Write the mixed numbers as fractions: whole number times bottom number, plus the top number.");
  let r: Value;
  if (op == "+" || op == "−") {
    const low = v.reduce((a, [, d]) => (a * d) / gcd(a, d), 1n),
      up = v.map(([n, d]): Value => [(n * low) / d, low]);
    if (low > 1n && v.some(([, d]) => d != low))
      put({ op, t: up.map(over) }, `${low} is a common bottom number. Multiply the top and the bottom of each fraction by the same number.`); // prettier-ignore
    r = [up.map(([n]) => n).reduce((a, b) => (op == "+" ? a + b : a - b)), low];
    put({ op: null, t: [text(r)] }, `${op == "+" ? "Add" : "Subtract"} the ${low == 1n ? "numbers." : "top numbers. The bottom number stays."}`);
  } else {
    let [a, b] = v;
    if (op == "÷") {
      // the minus stays with the top number
      b = b[0] < 0n ? [-b[1], -b[0]] : [b[1], b[0]];
      put({ op: "×", t: [text(a), text(b)] }, "To divide by a fraction, multiply by it turned over.");
    }
    r = [a[0] * b[0], a[1] * b[1]];
    put(
      { op: null, t: [text(r)] },
      a[1] == 1n && b[1] == 1n ? "Multiply the numbers." : "Multiply the top numbers, and multiply the bottom numbers.",
    );
  }
  const g = gcd(r[0], r[1]);
  if (g > 1n && r[1] > 1n) {
    r = [r[0] / g, r[1] / g];
    put({ op: null, t: [text(r)] }, `The top and the bottom number can both be divided by ${g}.`);
  }
  if (r[1] > 1n && abs(r[0]) > r[1]) put({ op: null, t: [mixed(r)] }, `${r[1]} fits ${abs(r[0]) / r[1]} ${abs(r[0]) / r[1] == 1n ? "time" : "times"} into ${abs(r[0])}. ${abs(r[0]) % r[1]} is left over.`); // prettier-ignore
  return { l, says };
}
/** The box behind or before this one. A whole number in front is only there when it is written, or asked for. */
export function nextBox(l: Part[], { r, c }: Spot, by: 1 | -1, whole = false): Spot {
  // it may have gone with an undo
  if (!l[r]) return { r: l.length - 1, c: 1 };
  for (let k = c + by; k >= 0 && k < l[r].t.length * 3; k += by) if (whole || k % 3 || l[r].t[Math.floor(k / 3)][0]) return { r, c: k };
  return { r, c };
}
/** The whole line as one formula: to look at, to print, and for an AI. */
export const lineOf = (l: Part[]): Row =>
  l.flatMap((p, i) => [
    ...(i ? ["="] : []),
    ...p.t.flatMap((f, k): Row => [
      ...(k ? [p.op ?? "+"] : []),
      ...f[0],
      ...(f[1] || f[2] || !f[0] ? [{ k: "frac" as const, a: [...f[1]], b: [...f[2]] }] : []),
    ]),
  ]);
/** Can the calculation begin with these numbers? */
export const canStart = (p: Part, op: Op) => p.t.length > 1 && p.t.every(isFraction) && (op != "÷" || !!valueOf(p.t[1])![0]);
/** Has what was saved all that the page needs of it? */
export const soundFractions = (l: unknown, op: Op | null): boolean =>
  Array.isArray(l) &&
  l.length > 0 &&
  l.every(
    (p: Part) =>
      Array.isArray(p?.t) &&
      p.t.length > 0 &&
      (p.t.length < 2 || !op || ["+", "−", "×", "÷"].includes(p.op!)) &&
      p.t.every((f) => Array.isArray(f) && f.length == 3 && f.every((x, i) => typeof x == "string" && (i ? /^\d*$/ : /^−?\d*$/).test(x))),
  ) &&
  (!op || canStart(l[0], op));
