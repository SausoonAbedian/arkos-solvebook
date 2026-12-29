import { canStart, checkFractions, halfWritten, solveFractions, type Part } from "./fractions";

/** Written arithmetic. A calculation is a grid of single digits, as children write it. */
export type Op = "+" | "−" | "×" | "÷";
/** d: digits, s: the small places above, l: a drawn line. A cell holds a digit, a sign, "" or "5/4": the 5 is crossed out and a 4 is written above it. */
export type Line = { t: "d" | "s" | "l"; c: string[] };
export type Ari = {
  op: Op | null;
  nums: string[];
  rows: Line[];
  q: string[];
  /** With fractions there is no grid: the line of parts that are worth the same. The first one holds the numbers. */ fr?: Part[];
  help?: string;
  unit?: string;
  asked?: boolean;
};
export type Spot = { r: number; c: number };
/** The row of the quotient. */
export const Q = -1;
export const newAri = (): Ari => ({ op: null, nums: ["", ""], rows: [], q: [] });
export const isNumber = (s: string) => /^\d{1,24}(\.\d{1,12})?$/.test(s);

const blank = (n: number) => Array.from({ length: n }, () => "");
const digits = (s: string, n: number, after = 0) => [...blank(n - s.length - after), ...s, ...blank(after)];
const places = (s: string) => (s.includes(".") ? s.length - s.indexOf(".") : 0);

/** The app lines up the numbers and draws the line, nothing more. */
export function start(op: Op, nums: string[]): Ari {
  const [a, b] = nums;
  if (op == "÷") return { op, nums, rows: [{ t: "d", c: ["", ...a, ""] }], q: [] };
  const point = op == "×" ? 0 : Math.max(...nums.map(places)),
    whole = Math.max(...nums.map((s) => s.length - (op == "×" ? 0 : places(s)))),
    n = op == "×" ? a.length + b.length + 1 : whole + point + 2;
  const rows: Line[] = nums.map((s, i) => {
    const c = digits(s, n, op == "×" ? 0 : point - places(s));
    if (i) c[0] = op;
    return { t: "d", c };
  });
  return { op, nums, rows: [...rows, { t: "l", c: blank(n) }], q: [] };
}
export const width = (a: Ari) => a.rows[0]?.c.length ?? 0;
/** The value of a row of cells: what is crossed out no longer counts. */
export const read = (c: string[]) =>
  c
    .map((x) => x.split("/").at(-1)!)
    .filter((x) => /^[\d.]$/.test(x))
    .join("");

/** A decimal as a whole number and how many places it has. */
const big = (s: string): [bigint, number] => [BigInt(s.replace(".", "") || "0"), Math.max(0, places(s) - 1)];
const decimal = (v: bigint, p: number) => {
  const neg = v < 0n,
    s = String(neg ? -v : v).padStart(p + 1, "0");
  return (neg ? "−" : "") + (p ? (s.slice(0, -p) + "." + s.slice(-p)).replace(/\.?0+$/, "") : s);
};
/** The exact result of an addition, a subtraction or a multiplication, and how many decimals it is written with. */
function exact(op: Op, nums: string[]): [bigint, number] {
  const l = nums.map(big);
  if (op == "×") return [l.reduce((v, [x]) => v * x, 1n), l.reduce((p, [, q]) => p + q, 0)];
  const p = Math.max(...l.map((x) => x[1])),
    v = l.map(([x, q]) => x * 10n ** BigInt(p - q));
  return [op == "+" ? v.reduce((a, b) => a + b) : v.slice(1).reduce((a, b) => a - b, v[0]), p];
}
export const result = (op: Op, nums: string[]): string => decimal(...exact(op, nums));
const tidy = (s: string) => {
  const [a, b = ""] = s.split(".");
  const f = b.replace(/0+$/, "");
  return (a.replace(/^0+(?=\d)/, "") || "0") + (f ? "." + f : "");
};

export type Verdict = { state: "right" | "sofar" } | { state: "wrong"; at: Spot | null };
/** The full solution of any calculation, if the app knows it. */
export function solution(a: Ari): { ari: Ari; moves: Move[] } | null {
  if (!a.op) return null;
  if (!a.fr) return solve(a.op, a.nums);
  if (!canStart(a.fr[0], a.op)) return null;
  const { l, says } = solveFractions(a.fr[0]);
  return { ari: { ...a, fr: l }, moves: says.map((say) => ({ put: [], say })) };
}
/** What is written in a row, without the empty boxes. A plus in front only says that the row is added. */
const text = (c: string[]) =>
  c
    .map((x) => x.split("/").at(-1)!)
    .join("")
    .replace(/^\+/, "");
/** Where lines are drawn. */
const linesOf = (a: Ari) => a.rows.flatMap((x, i) => (x.t == "l" ? [i] : []));
/** The rows a learner has written: below the first line, and in a division below the number. */
const worked = (a: Ari) => a.rows.slice(a.op == "÷" ? 1 : linesOf(a)[0] + 1).filter((x) => x.t == "d" && text(x.c));

/** The app checks written arithmetic itself, without an AI. */
export function check(a: Ari): Verdict {
  if (!a.op) return { state: "sofar" };
  if (a.fr) return checkFractions(a.fr);
  if (a.op == "÷") return checkDivision(a);
  const all = worked(a),
    row = all.at(-1);
  if (!row) return { state: "sofar" };
  const want = result(a.op, a.nums),
    below = want.startsWith("−"),
    plain = want.replace("−", ""),
    said = text(row.c);
  if (/^−?\d+\.?\d*$/.test(said) && said.startsWith("−") == below && tidy(said.replace("−", "")) == plain) return { state: "right" };
  const lines = linesOf(a),
    r = a.rows.indexOf(row);
  // rows that are only added later are no result yet: with a second line it stands below that one
  if (lines.length > 1 ? r < lines.at(-1)! : all.length > 1 || (a.op == "×" && a.nums[1].replace(".", "").length > 1)) return { state: "sofar" };
  // from the right, digit by digit, against what should stand there; 1.5 + 1.5 may be written as 3.0
  const [v, p] = exact(a.op, a.nums),
    raw = String(v < 0n ? -v : v).padStart(p + 1, "0"),
    full = p ? `${raw.slice(0, -p)}.${raw.slice(-p)}` : raw,
    // in a multiplication the end can stand anywhere: 25.00, 25.0 or 25, and the point may come last of all
    ways = a.op == "×" && p ? [full, ...Array.from({ length: full.length - plain.length }, (_, i) => full.slice(0, -i - 1)), raw] : [full],
    first = row.c.findIndex(Boolean),
    last = row.c.findLastIndex((x) => x && x != "."),
    off = ways.map((s) => {
      const should = digits(s, row.c.length);
      return row.c.findLastIndex((x, i) => {
        const now = x.split("/").at(-1)!;
        return now && i <= last && !(i == first && (now == "+" || (now == "−" && below))) && now != (should[i] || "0");
      });
    });
  return off.includes(-1) && said.split(".").length < 3 ? { state: "sofar" } : { state: "wrong", at: { r, c: off[0] < 0 ? last : off[0] } };
}
/** Does the app know every row between the numbers and the result? There are more ways than one, so a row it doesn't know is not wrong, but it can't be called right either. */
export function sure(a: Ari): boolean {
  if (a.fr) return !halfWritten(a.fr);
  const rows = worked(a);
  if (!a.op || !rows.length) return true;
  if (a.op == "÷") return known(a.nums).some((l) => rows.every((x, i) => (i < rows.length - 1 ? l[i] == rest(x.c) : l[i]?.startsWith(rest(x.c)))));
  const [n, m] = a.nums.map((x) => x.replace(".", "")),
    several = a.op == "×" && m.length > 1;
  // one row is the result, which check judges
  if (rows.length == 1 && (!several || check(a).state == "right")) return true;
  if (!several) return false;
  const lines = linesOf(a),
    summed = lines.length > 1,
    // what stands below a second line is the sum
    parts = summed ? rows.filter((x) => a.rows.indexOf(x) < lines.at(-1)!) : rows;
  // each digit has a row of its own, further left each time; the numbers can change places
  return [
    [n, m],
    [m, n],
  ].some(([x, by]) => {
    const left = [...by].reverse().map((d, i) => ({ d, s: String(BigInt(x) * BigInt(d)) + "0".repeat(i) }));
    const fits = parts.every((row, k) => {
      const c = row.c.map((y) => y.split("/").at(-1)!),
        sign = c.findIndex(Boolean);
      if (c[sign] == "+") c[sign] = "";
      const from = c.findIndex(Boolean),
        to = c.findLastIndex(Boolean),
        // only the last one can still be half written
        half = !summed && k == parts.length - 1,
        i = left.findIndex(({ s }) =>
          digits(s, c.length).every((y, j) => (c[j] ? c[j] == (y || "0") : j < from ? half || !y || !+s : j > to && (!y || y == "0"))),
        );
      return i >= 0 && left.splice(i, 1).length;
    });
    return fits && (!summed || left.every((y) => y.d == "0"));
  });
}
/** A row of a division without the zeros in front. */
const rest = (c: string[]) => read(c).replace(/^0+(?=\d)/, "");
/** The rows of a division, as one writes them: with those of a zero in the result, and without. */
function known(nums: string[]): string[][] {
  const s = solve("÷", nums);
  if (!s) return [];
  const done = played(s, s.moves.length),
    all = worked(done).map((x) => rest(x.c)),
    short: string[] = [];
  done.q.forEach((d, i) => {
    // without them the next digit is brought down into the row before
    if (d == "0" && i) short[short.length - 1] = all[2 * i + 1];
    else short.push(all[2 * i], all[2 * i + 1]);
  });
  return [all, short];
}
/** Where a digit or sign goes. In a division the first column is only for the minus, so that the digits stand under those of the number. */
export const columnFor = (a: Ari, c: number, v: string) => (a.op != "÷" ? c : v == "−" ? 0 : Math.max(1, c));
/** A number of a calculation, with one more sign behind it. */
export const typed = (n: string, v: string) => (/^\d$/.test(v) ? n + v : v == "." && !n.includes(".") ? (n || "0") + v : n);
/** What is written above a crossed out digit. A 1 there can become a ten, as when one borrows. */
export const borrowed = (old: string, v: string) => (/\/1$/.test(old) ? old : old.split("/")[0] + "/") + v;
function checkDivision(a: Ari): Verdict {
  // a bracket that is still open: its digits count like any others, but it is not finished
  const all = a.q.join(""),
    open = all.includes("(") && !all.includes(")"),
    q = open ? all.replace("(", "") : all;
  if (!q || a.nums.some((s) => !isNumber(s))) return { state: "sofar" };
  const [x, p] = big(a.nums[0]),
    [y, r] = big(a.nums[1]);
  if (y == 0n) return { state: "sofar" };
  const top = x * 10n ** BigInt(r),
    low = y * 10n ** BigInt(p),
    m = q.match(/^(\d+)(?:\.(\d*)(?:\((\d+)\))?)?$/);
  if (!m) return { state: "sofar" };
  const [, i, f = "", rep = ""] = m,
    den = 10n ** BigInt(f.length);
  if (rep) {
    const nines = 10n ** BigInt(rep.length) - 1n,
      num = BigInt(i + f) * nines + BigInt(rep);
    return num * low == top * den * nines ? { state: "right" } : { state: "wrong", at: { r: Q, c: q.length - 2 } };
  }
  const v = BigInt(i + f);
  if (v * low == top * den) return { state: open ? "sofar" : "right" };
  // so far right if these are the first digits of the true result
  const full = (top * den) / low;
  if (v == full) {
    const left = top - v * low,
      last = a.rows.findLast((x) => x.t == "d" && read(x.c));
    return !f &&
      !q.includes(".") &&
      a.rows.length > 1 &&
      last &&
      left % 10n ** BigInt(p + r) == 0n &&
      BigInt(read(last.c).replace(".", "") || 0) == left / 10n ** BigInt(p + r)
      ? { state: "right" }
      : { state: "sofar" };
  }
  const whole = String(top / low),
    // some write a zero as long as the number doesn't fit yet
    zeros = q.includes(".") ? 0 : i.match(/^0*/)![0].length;
  for (let k = zeros; k < i.length; k++) if (whole[k - zeros] != i[k]) return { state: "wrong", at: { r: Q, c: k } };
  return f || q.includes(".") ? { state: "wrong", at: { r: Q, c: q.length - 1 } } : { state: "sofar" };
}

/** One move of the full solution: what is written where, and the words for it. */
export type Move = { put: [Spot, string][]; say: string; look?: Spot[] };
/** The full solution of a calculation with whole numbers, move by move. The grid already has all its rows, still empty. */
export function solve(op: Op, nums: string[]): { ari: Ari; moves: Move[] } | null {
  if (nums.some((s) => !/^\d{1,9}$/.test(s)) || (op != "+" && nums.length != 2)) return null;
  const ari = start(op, nums),
    moves: Move[] = [];
  const n = width(ari);
  const row = (t: "d" | "s" | "l" = "d", c = blank(n)) => ari.rows.push({ t, c }) - 1;
  if (op == "+") {
    ari.rows.unshift({ t: "s", c: blank(n) });
    const r = row();
    let carry = 0;
    for (let c = n - 1; c > 0; c--) {
      const ds = nums.map((_, i) => ari.rows[i + 1].c[c]).filter((x) => /\d/.test(x));
      if (!ds.length && !carry) break;
      const all = [...ds, ...(carry ? [String(carry)] : [])],
        s = all.reduce((v, x) => v + +x, 0),
        look = nums.map((_, i) => ({ r: i + 1, c }));
      carry = Math.floor(s / 10);
      moves.push({
        look,
        put: [[{ r, c }, String(s % 10)], ...(carry ? [[{ r: 0, c: c - 1 }, String(carry)] as [Spot, string]] : [])],
        say: (all.length > 1 ? `${all.join(" + ")} = ${s}. ` : "") + `Write the ${s % 10}` + (carry ? ` and carry the ${carry}.` : "."),
      });
    }
    return { ari, moves };
  }
  if (op == "−") {
    if (+nums[0] < +nums[1]) return null;
    const r = row(),
      up = ari.rows[0].c.map((x) => (x ? +x : NaN)),
      low = ari.rows[1].c.map((x) => (/\d/.test(x) ? +x : 0)),
      ends = String(+nums[0] - +nums[1]).length;
    for (let c = n - 1; c > 0 && n - c <= Math.max(ends, nums[1].length); c--) {
      const put: Move["put"] = [];
      let say = "";
      if (up[c] < low[c]) {
        let j = c - 1;
        while (!up[j]) j--;
        put.push([{ r: 0, c: j }, `${ari.rows[0].c[j]}/${--up[j]}`]);
        for (let k = j + 1; k < c; k++) put.push([{ r: 0, c: k }, `${ari.rows[0].c[k]}/${(up[k] = 9)}`]);
        say = `${up[c]} is less than ${low[c]}, so borrow 1 from the left. `;
        up[c] += 10;
        put.push([{ r: 0, c }, `${ari.rows[0].c[c]}/${up[c]}`]);
      }
      const d = up[c] - low[c];
      if (n - c <= ends) put.push([{ r, c }, String(d)]);
      moves.push({ put, say: `${say}${up[c]} − ${low[c]} = ${d}.`, look: [{ r: 0, c }, { r: 1, c }] }); // prettier-ignore
    }
    return { ari, moves };
  }
  if (op == "×") {
    const [a, b] = nums,
      parts = [...b].reverse().map((d, i) => ({ d, i, s: String(+a * +d) }));
    const at = parts.map(() => row());
    for (const { d, i, s } of parts)
      moves.push({
        put: [...s].map((x, k) => [{ r: at[i], c: n - i - s.length + k }, x]),
        say: `${a} × ${d} = ${s}.` + (i ? ` It starts ${i == 1 ? "one place" : `${i} places`} further left.` : ""),
      });
    if (parts.length > 1) {
      row("l");
      const r = row(),
        s = String(+a * +b);
      moves.push({ put: [...s].map((x, k) => [{ r, c: n - s.length + k }, x]), say: `Add the rows: ${s}.` });
    }
    return { ari, moves };
  }
  const by = +nums[1];
  if (!by) return null;
  let rest = 0;
  let first = true;
  [...nums[0]].forEach((x, i) => {
    rest = rest * 10 + +x;
    const c = i + 1,
      d = Math.floor(rest / by);
    if (first && !d && i < nums[0].length - 1) return;
    const was = rest;
    rest -= d * by;
    const p = String(d * by),
      m = row(),
      sign = c - Math.max(p.length, String(was).length);
    row("l");
    const next = nums[0][i + 1] ?? "",
      r = row(),
      s = String(rest);
    ari.q.push("");
    const down = next ? ` Bring down the ${next}.` : "";
    moves.push({
      put: [
        [{ r: Q, c: ari.q.length - 1 }, String(d)],
        [{ r: m, c: Math.max(0, sign) }, "−"],
        ...[...p].map((y, k) => [{ r: m, c: c - p.length + 1 + k }, y] as [Spot, string]),
        ...[...s].map((y, k) => [{ r, c: c - s.length + 1 + k }, y] as [Spot, string]),
        ...(next ? [[{ r, c: c + 1 }, next] as [Spot, string]] : []),
      ],
      say: `${by} fits ${d} ${d == 1 ? "time" : "times"} into ${was}. ${d} × ${by} = ${p}, and ${was} − ${p} = ${rest}.${down}`,
    });
    first = false;
  });
  return { ari, moves };
}
export const write = (a: Ari, s: Spot, v: string) => {
  if (s.r == Q) a.q[s.c] = v;
  else a.rows[s.r].c[s.c] = v;
};
/** The grid after the first few moves. */
export function played(s: { ari: Ari; moves: Move[] }, n: number): Ari {
  const a = structuredClone(s.ari);
  if (a.fr) a.fr = a.fr.slice(0, n + 1);
  for (const m of s.moves.slice(0, n)) for (const [at, v] of m.put) write(a, at, v);
  return a;
}
