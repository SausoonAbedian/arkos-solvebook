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
type Fraction = Extract<Piece, { k: "frac" }>;
const whole = (r: Row) => r.length > 0 && r.every((p) => typeof p == "string" && /^\d$/.test(p));
/** 2½ is a number of its own, and not 2 × ½. */
const mixed = (s: string, p: Piece | undefined) => /^\d+$/.test(s) && is(p, "frac") && whole(p.a) && whole(p.b);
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
        if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) no();
        return mixed(s, t[i]) ? +s + inner((t[i] as Fraction).a) / inner((t[i++] as Fraction).b) : +s;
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
/** After how many places a written decimal ends. A percent sign moves it by two. */
const digitsAfterPoint = (r: Row) => {
  const s = r.every((p) => typeof p == "string") ? r.join("") : "",
    m = s.match(/^−?\d+(?:\.(\d+))?(%?)$/);
  return m && (m[1] || m[2]) ? (m[1]?.length ?? 0) + (m[2] ? 2 : 0) : null;
};
type Q = [bigint, bigint];
const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a < 0n ? -a : a);
const q = (a: bigint, b: bigint): Q => {
  const g = (b < 0n ? -1n : 1n) * (gcd(a, b) || 1n);
  return b ? [a / g, b / g] : no();
};
/** The same value as evaluate, as an exact fraction. null: it is none, or it is too large. */
function exactly(row: Row): Q | null {
  const t = row.filter((p) => p != " ");
  let i = 0;
  const inner = (r: Row) => exactly(r) ?? no(),
    mul = ([a, b]: Q, [c, d]: Q) => q(a * c, b * d),
    div = (a: Q, [c, d]: Q) => mul(a, [d, c]),
    add = ([a, b]: Q, [c, d]: Q) => q(a * d + c * b, b * d),
    starts = (p: Piece | undefined) => (typeof p == "string" ? /^[\d.(]/.test(p) : is(p, "frac") || is(p, "brk"));
  const sum = (): Q => {
    let v = product();
    while (t[i] == "+" || t[i] == "−") {
      const minus = t[i++] == "−",
        [a, b] = product();
      v = add(v, [minus ? -a : a, b]);
    }
    return v;
  };
  const product = (): Q => {
    let v = signed();
    for (;;) {
      if (t[i] == "×" || t[i] == "·") (i++, (v = mul(v, signed())));
      else if (t[i] == "÷" || t[i] == "/" || t[i] == ":") (i++, (v = div(v, signed())));
      else if (starts(t[i])) v = mul(v, power());
      else return v;
    }
  };
  const signed = (): Q => {
    if (t[i] == "−") {
      i++;
      const [a, b] = signed();
      return [-a, b];
    }
    if (t[i] == "+") i++;
    return power();
  };
  const power = (): Q => {
    let v = atom();
    for (;;) {
      const p = t[i];
      if (is(p, "sup")) {
        const [e, one] = inner(p.a);
        if (one != 1n || e > 200n || e < -200n) no();
        i++;
        v = e < 0n ? q(v[1] ** -e, v[0] ** -e) : [v[0] ** e, v[1] ** e];
      } else if (p == "%") (i++, (v = q(v[0], v[1] * 100n)));
      else if (p == "!" && v[1] == 1n && v[0] >= 0n && v[0] < 171n) {
        i++;
        let f = 1n;
        for (let k = 2n; k <= v[0]; k++) f *= k;
        v = [f, 1n];
      } else return v;
    }
  };
  const atom = (): Q => {
    const p = t[i++];
    if (typeof p == "string") {
      if (/^[\d.]/.test(p)) {
        let s = p;
        while (typeof t[i] == "string" && /^[\d.]$/.test(t[i] as string)) s += t[i++];
        const m = s.match(/^(\d*)\.?(\d*)$/);
        if (!m || !(m[1] || m[2])) return no();
        const v = q(BigInt(m[1] + m[2]), 10n ** BigInt(m[2].length));
        if (!mixed(s, t[i])) return v;
        const f = t[i++] as Fraction;
        return add(v, div(inner(f.a), inner(f.b)));
      }
      if (p != "(") return no();
      const v = sum();
      return t[i++] == ")" ? v : no();
    }
    if (is(p, "frac")) return div(inner(p.a), inner(p.b));
    if (!is(p, "brk")) return no();
    const v = inner(p.a);
    return p.l == "|" ? [v[0] < 0n ? -v[0] : v[0], v[1]] : p.l == "(" || p.l == "[" ? v : no();
  };
  try {
    const v = sum();
    return i == t.length ? v : null;
  } catch {
    return null;
  }
}
/** Does it hold something that need not come out even, such as a division, a root or π? What is only added, subtracted and multiplied always does. */
const uneven = (r: Row): boolean =>
  r.some((p) => (typeof p == "string" ? !/^[\d.+−×·()%! ]$/.test(p) : p.k == "brk" ? uneven(p.a) : p.k == "sup" ? !p.a.every((x) => typeof x == "string" && /^\d$/.test(x)) : true)); // prettier-ignore
/** Is a plain calculation right? null when it holds letters or no equals sign, so that only an AI or a person can say. A decimal may be rounded where it ends, but only if what stands before it need not come out even: 1.2 + 1.24 is not 2.4. */
export function plainlyTrue(row: Row): boolean | null {
  const s = sides(row);
  if (s.length < 2) return null;
  const v = s.map((r) => evaluate(r));
  if (v.some((x) => x == null)) return null;
  const n = v as number[],
    e = s.map(exactly),
    places = s.map(digitsAfterPoint),
    // is one worth the same as the other, or, with places, does it round to it?
    near = (i: number, k: number, d: number | null) => {
      const [a, b] = [e[i], e[k]];
      if (!a || !b) return Math.abs(n[i] - n[k]) <= (d == null ? 1e-9 * Math.max(1, Math.abs(n[k])) : 0.5 * 10 ** -d + 1e-9);
      const up = a[0] * b[1] - b[0] * a[1],
        low = a[1] * b[1];
      return d == null ? up == 0n : 2n * (up < 0n ? -up : up) * 10n ** BigInt(d) <= low;
    };
  // what is rounded is measured against what was calculated, not against an earlier rounding
  const from = Math.max(0, s.findIndex(uneven));
  return s.every((r, i) => {
    if (!i || near(i, i - 1, null)) return true;
    if (!s.slice(0, i + 1).some(uneven)) return false;
    if (places[i] != null) return near(i, Math.min(from, i - 1), places[i]);
    return places[i - 1] != null && uneven(r) && near(i - 1, i, places[i - 1]);
  });
}
