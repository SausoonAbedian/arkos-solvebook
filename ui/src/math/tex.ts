import type { Piece, Row } from "./row";

/** Signs that LaTeX writes with a command. */
const SIGNS: Record<string, string> = {
  "×": "\\times", "÷": "\\div", "·": "\\cdot", "−": "-", "±": "\\pm", "∓": "\\mp", "≠": "\\neq", "≈": "\\approx", "≡": "\\equiv", "≤": "\\le", "≥": "\\ge",
  "∞": "\\infty", "°": "^\\circ", "%": "\\%", "∠": "\\angle", "△": "\\triangle", "⊥": "\\perp", "∥": "\\parallel", "∈": "\\in", "∉": "\\notin", "⊂": "\\subset",
  "∪": "\\cup", "∩": "\\cap", "∅": "\\emptyset", "→": "\\to", "⇒": "\\Rightarrow", "⇔": "\\Leftrightarrow", "∼": "\\sim", "∂": "\\partial", "′": "'", "∫": "\\int",
  α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\varepsilon", ζ: "\\zeta", η: "\\eta", θ: "\\theta", ι: "\\iota", κ: "\\kappa", λ: "\\lambda", μ: "\\mu",
  ν: "\\nu", ξ: "\\xi", π: "\\pi", ρ: "\\rho", σ: "\\sigma", τ: "\\tau", φ: "\\varphi", χ: "\\chi", ψ: "\\psi", ω: "\\omega",
  Γ: "\\Gamma", Δ: "\\Delta", Θ: "\\Theta", Λ: "\\Lambda", Ξ: "\\Xi", Π: "\\Pi", Σ: "\\Sigma", Φ: "\\Phi", Ψ: "\\Psi", Ω: "\\Omega",
}; // prettier-ignore
export const WORDS = ["sin", "cos", "tan", "cot", "log", "ln", "lim"];
const BIG: Record<string, string> = { "∫": "\\int", "∑": "\\sum", "∏": "\\prod" };
const ENV: Record<string, string> = { "(": "pmatrix", "[": "bmatrix", "|": "vmatrix", "{": "Bmatrix", "": "matrix" };
const TEXT: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "{": "\\{",
  "}": "\\}",
  $: "\\$",
  "&": "\\&",
  "#": "\\#",
  _: "\\_",
  "%": "\\%",
  "^": "\\^{}",
  "~": "\\~{}",
};

const side = (c: string) => (c == "{" || c == "}" ? "\\" + c : c || ".");
function one(p: Piece): string {
  if (p == " ") return "\\;";
  if (typeof p == "string") return WORDS.includes(p) ? `\\${p} ` : SIGNS[p] ? SIGNS[p] + (/[a-z]$/i.test(SIGNS[p]) ? " " : "") : p;
  if (p.k == "frac") return `\\frac{${toTex(p.a)}}{${toTex(p.b)}}`;
  if (p.k == "root") return `\\sqrt${p.n ? `[${toTex(p.n)}]` : ""}{${toTex(p.a)}}`;
  if (p.k == "sup") return `^{${toTex(p.a)}}`;
  if (p.k == "sub") return `_{${toTex(p.a)}}`;
  if (p.k == "vec") return `\\vec{${toTex(p.a)}}`;
  if (p.k == "brk") return `\\left${side(p.l)}${toTex(p.a)}\\right${side(p.r)}`;
  if (p.k == "big") return `${BIG[p.s]}_{${toTex(p.lo)}}^{${toTex(p.hi)}} `;
  if (p.k == "m") return `$${toTex(p.a)}$`;
  const body = p.rows.map((r) => r.map(toTex).join(" & ")).join(" \\\\ ");
  return p.k == "cases" ? `\\begin{cases}${body}\\end{cases}` : `\\begin{${ENV[p.l] ?? "matrix"}}${body}\\end{${ENV[p.l] ?? "matrix"}}`;
}
export const toTex = (r: Row): string => r.map(one).join("").trim();
/** A text with formulas in it. */
export const textToTex = (r: Row, plain = false): string =>
  r.map((p) => (typeof p == "string" ? (plain ? p : (TEXT[p] ?? (SIGNS[p] ? `$${SIGNS[p]}$` : p))) : one(p))).join("");

const BACK: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SIGNS).filter(([, t]) => t.startsWith("\\")).map(([s, t]) => [t.slice(1), s])),
  leq: "≤", geq: "≥", ne: "≠", rightarrow: "→", implies: "⇒", iff: "⇔", epsilon: "ε", phi: "φ", circ: "°", degree: "°", div: "÷", ast: "·", mid: "|", prime: "′", sim: "∼", lvert: "|", rvert: "|", ldots: "…", dots: "…", cdots: "…",
}; // prettier-ignore
const CLOSE: Record<string, string> = { "(": ")", "[": "]", "{": "}", "|": "|" };

/** Reads the LaTeX of a formula, as an AI writes it. What it doesn't know is kept as letters, so nothing is lost silently. */
export function fromTex(source: string): Row {
  // spaces mean nothing in LaTeX, except inside of \text
  const t = source.match(/\\text\s*\{[^{}]*\}|\\[a-zA-Z]+|\\.|[^\s]/g) ?? [];
  let i = 0;
  const group = (): Row => {
    if (t[i] == "{") {
      i++;
      const r = row((x) => x == "}");
      i++;
      return r;
    }
    return i < t.length ? piece() : [];
  };
  const word = () => {
    let s = "";
    if (t[i] == "{") for (i++; i < t.length && t[i] != "}"; i++) s += t[i];
    i++;
    return s;
  };
  const table = (env: string): Row[][] => {
    const rows: Row[][] = [[]];
    while (i < t.length && t[i] != "\\end") {
      rows.at(-1)!.push(row((x) => x == "&" || x == "\\\\" || x == "\\end"));
      if (t[i] == "&") i++;
      else if (t[i] == "\\\\") {
        i++;
        if (t[i] != "\\end") rows.push([]);
      }
    }
    i++;
    word();
    if (env == "array") rows[0][0] = rows[0][0].slice(0);
    const wide = Math.max(...rows.map((r) => r.length));
    return rows.map((r) => [...r, ...Array.from({ length: wide - r.length }, () => [] as Row)]);
  };
  const delimiter = () => {
    const c = t[i++] ?? "";
    return c == "." ? "" : c == "\\{" || c == "\\}" ? c[1] : c == "\\lvert" || c == "\\rvert" || c == "\\|" ? "|" : c;
  };
  /** \sum_{a}^{b}: the limits, in either order. */
  const limits = (s: string): Row => {
    let lo: Row | null = null,
      hi: Row | null = null;
    while (t[i] == "_" || t[i] == "^") {
      const low = t[i++] == "_";
      if (low) lo = group();
      else hi = group();
    }
    return s == "∫" && !lo && !hi ? ["∫"] : [{ k: "big", s, lo: lo ?? [], hi: hi ?? [] }];
  };
  function piece(): Row {
    const c = t[i++];
    if (c == "{") {
      i--;
      return group();
    }
    if (c == "^" || c == "_") {
      const a = group();
      return a.length == 1 && a[0] == "°" ? ["°"] : [{ k: c == "^" ? "sup" : "sub", a }];
    }
    if (c == "-") return ["−"];
    if (c == "*") return ["·"];
    if (c == "'") return ["′"];
    if (c == "(" || c == "[") {
      const a = row((x) => x == CLOSE[c]);
      const closed = t[i] == CLOSE[c];
      i++;
      return closed ? [{ k: "brk", l: c, r: CLOSE[c], a }] : [c, ...a];
    }
    if (c[0] != "\\") return [c];
    if (c.endsWith("}") && c.length > 2)
      return [
        ...c
          .slice(c.indexOf("{") + 1, -1)
          .replace(/\\(?=[%&#_$ ])/g, "")
          .replace(/\s+/g, " "),
      ];
    const n = c.slice(1);
    if (n == "frac" || n == "tfrac" || n == "dfrac") return [{ k: "frac", a: group(), b: group() }];
    if (n == "sqrt") {
      if (t[i] != "[") return [{ k: "root", a: group() }];
      i++;
      const deg = row((x) => x == "]");
      i++;
      return [{ k: "root", n: deg, a: group() }];
    }
    if (n == "vec" || n == "overrightarrow") return [{ k: "vec", a: group() }];
    if (n == "text" || n == "mathrm" || n == "operatorname" || n == "mathbf" || n == "overline") return group();
    if (n == "left") {
      const l = delimiter(),
        a = row((x) => x == "\\right");
      i++;
      return [{ k: "brk", l, r: delimiter(), a }];
    }
    if (n == "begin") {
      const env = word().replace("*", "");
      if (env == "array") word();
      const rows = table(env);
      if (env == "cases") return [{ k: "cases", rows }];
      const l = Object.keys(ENV).find((k) => ENV[k] == env) ?? "";
      return [{ k: "mx", l, r: CLOSE[l] ?? "", rows }];
    }
    const s = Object.keys(BIG).find((k) => BIG[k] == c);
    if (s) return limits(s);
    if (WORDS.includes(n)) return [n];
    if (BACK[n]) return [BACK[n]];
    if (/^[,;: ]$/.test(n) || n == "quad" || n == "qquad") return [" "];
    if (n == "!" || n == "displaystyle" || n == "limits" || n == "right") return [];
    return [...n];
  }
  function row(stop: (x: string) => boolean): Row {
    const out: Row = [];
    while (i < t.length && !stop(t[i])) out.push(...piece());
    return out;
  }
  return row(() => false);
}
/** Reads a text in which formulas stand between dollar signs. */
export const textFromTex = (s: string): Row =>
  s.split(/(?<!\\)\$/).flatMap((part, i): Row => (i % 2 ? [{ k: "m", a: fromTex(part) }] : [...part.replaceAll("\\$", "$")]));
