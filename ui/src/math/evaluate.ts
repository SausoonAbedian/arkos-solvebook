import type { Piece, Row } from "./row";

/** Works out what a formula is worth. deg: angles are in degrees, as on a calculator for school; everywhere else they are not, except with a °. Only numbers, the letters it is given, and what is written here count; for all else the answer is null. */
export function evaluate(row: Row, letters: Record<string, number> = {}, deg = false): number | null {
  try {
    const v = parse(row, letters, deg ? Math.PI / 180 : 1);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
const FUNCTIONS: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  cot: (x) => 1 / Math.tan(x),
  ln: Math.log,
  log: Math.log10,
};
const INVERSE: Record<string, (x: number) => number> = { sin: Math.asin, cos: Math.acos, tan: Math.atan, cot: (x) => Math.PI / 2 - Math.atan(x) };
const no = (): never => {
  throw new Error("not a number");
};
const is = <K extends string>(p: Piece | undefined, k: K): p is Extract<Piece, { k: K }> => typeof p == "object" && p.k == k;

/** unit: what an angle of 1 is worth. */
function parse(row: Row, letters: Record<string, number>, unit: number): number {
  const t = row.filter((p) => p != " ");
  let i = 0;
  const inner = (r: Row) => (r.length ? parse(r, letters, unit) : no());
  const sum = (): number => {
    let v = product();
    while (t[i] == "+" || t[i] == "−") v = t[i++] == "+" ? v + product() : v - product();
    return v;
  };
  const starts = (p: Piece | undefined) =>
    typeof p == "string" ? /^[\d.a-zα-ωπ(√]/i.test(p) && !")".includes(p) : is(p, "frac") || is(p, "root") || is(p, "brk");
  const product = (): number => {
    let v = signed();
    for (;;) {
      if (t[i] == "×" || t[i] == "·") {
        i++;
        v *= signed();
      } else if (t[i] == "÷" || t[i] == "/" || t[i] == ":") {
        i++;
        v /= signed();
      } else if (starts(t[i])) v *= power();
      else return v;
    }
  };
  const signed = (): number => {
    if (t[i] == "−") {
      i++;
      return -signed();
    }
    if (t[i] == "+") i++;
    return power();
  };
  const power = (): number => {
    let v = atom();
    for (;;) {
      const p = t[i];
      if (is(p, "sup")) {
        i++;
        v = v ** inner(p.a);
      } else if (p == "°") {
        i++;
        v = (v * Math.PI) / 180 / unit;
      } else if (p == "%") {
        i++;
        v /= 100;
      } else if (p == "!" && Number.isInteger(v) && v >= 0 && v < 171) {
        i++;
        let f = 1;
        for (let k = 2; k <= v; k++) f *= k;
        v = f;
      } else return v;
    }
  };
  const atom = (): number => {
    const p = t[i++];
    if (p === undefined) return no();
    if (typeof p == "string") {
      if (/^[\d.]/.test(p)) {
        let s = p;
        while (typeof t[i] == "string" && /^[\d.]$/.test(t[i] as string)) s += t[i++];
        return /^(\d+\.?\d*|\.\d+)$/.test(s) ? +s : no();
      }
      if (p == "(") {
        const v = sum();
        return t[i++] == ")" ? v : no();
      }
      if (p == "√") return Math.sqrt(power());
      if (p in FUNCTIONS) {
        const plain = FUNCTIONS[p];
        // sin 180° is 0 and tan 90° is nothing: what is left over from rounding doesn't count
        let f =
          unit == 1 || !INVERSE[p]
            ? plain
            : (x: number) => {
                const y = Math.round(plain(x * unit) * 1e14) / 1e14;
                return Math.abs(y) > 1e14 ? no() : y;
              };
        let raise: number | null = null;
        const n = t[i];
        if (is(n, "sup")) {
          i++;
          const e = inner(n.a);
          if (e == -1 && INVERSE[p]) f = (x) => INVERSE[p](x) / unit;
          else raise = e;
        } else if (is(n, "sub")) {
          i++;
          const base = inner(n.a);
          f = (x) => Math.log(x) / Math.log(base);
        }
        const v = f(argument());
        return raise == null ? v : v ** raise;
      }
      if (Object.hasOwn(letters, p)) return letters[p];
      return p == "π" ? Math.PI : p == "e" ? Math.E : no();
    }
    if (p.k == "frac") return inner(p.a) / inner(p.b);
    if (p.k == "root") {
      const n = p.n ? inner(p.n) : 2,
        v = inner(p.a);
      return v < 0 && n % 2 == 1 ? -((-v) ** (1 / n)) : v ** (1 / n);
    }
    if (p.k == "brk") return p.l == "|" ? Math.abs(inner(p.a)) : p.l == "(" || p.l == "[" ? inner(p.a) : no();
    return no();
  };
  /** sin 2x takes "2x", sin x cos x only "x". */
  const argument = (): number => {
    let v = signed();
    while (starts(t[i]) && !(typeof t[i] == "string" && (t[i] as string) in FUNCTIONS)) v *= power();
    return v;
  };
  const v = sum();
  return i == t.length ? v : no();
}

/** The parts of a row between its equals signs. */
export const sides = (row: Row): Row[] => {
  const out: Row[] = [[]];
  for (const p of row) if (p == "=") out.push([]); else out.at(-1)!.push(p); // prettier-ignore
  return out;
};
const digitsAfterPoint = (r: Row) => {
  const s = r.filter((p) => typeof p == "string").join("");
  return /^−?\d+\.\d+$/.test(s) ? s.split(".")[1].length : null;
};
/** Is a plain calculation right? null when it holds letters or no equals sign, so that only an AI or a person can say. A decimal may be rounded where it ends. */
export function plainlyTrue(row: Row): boolean | null {
  const s = sides(row);
  if (s.length < 2) return null;
  const v = s.map((r) => evaluate(r));
  if (v.some((x) => x == null)) return null;
  const n = v as number[];
  return s.every((r, i) => {
    if (!i) return true;
    const d = [digitsAfterPoint(r), digitsAfterPoint(s[i - 1])].filter((x) => x != null) as number[];
    const room = d.length ? 0.5 * 10 ** -Math.min(...d) + 1e-9 : 1e-9 * Math.max(1, Math.abs(n[0]));
    return Math.abs(n[i] - n[i - 1]) <= room;
  });
}
