import type { CSSProperties, ReactNode } from "react";
import { ART, HAND, K, TYPED, n3, turner } from "../look/art.js";
import {
  arcEnd,
  arcOf,
  bowed,
  dotted,
  lettersOf,
  markLines,
  lines,
  marksOn,
  middle,
  nameAt,
  cropped,
  onPaper,
  seen,
  smooth,
  sweep,
  turn,
  wordsAt,
  written,
  type Fig,
  type Inst,
  type Item,
  type P,
} from "./geo";

const [handFont, typedFont] = [HAND, TYPED].map((s: string) => s.slice(13, -1));
/** The colors of the drawing pencils. The first is each shape's own: blue for straight ones, orange for round ones. */
export const COLORS = ["", "#23262b", "#0f9aa0", "#c4560b", "#c93f6d", "#7346d4"];

const M = (...p: P[]) => "M" + p.map((q) => q.map(n3).join(" ")).join("L");
/** The outline of a shape as a path. */
export function outline(shape: Item): string {
  const s = bowed(shape),
    [o, a, b] = s.p;
  if (s.t == "seg" || s.t == "vec") return M(o, a);
  // the shade of an area with round sides goes along its rim
  if (s.t == "poly") return M(...(s.rim ?? s.p)) + "z";
  if (s.t == "curve") return smooth(s.p);
  if (s.t == "ang") return M(a, o, b);
  if (s.t == "right") {
    const k = 0.42,
      to = (p: P): P => {
        const l = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
        return [o[0] + ((p[0] - o[0]) / l) * k, o[1] + ((p[1] - o[1]) / l) * k];
      },
      [u, v] = [to(a), to(b)];
    return M(u, [u[0] + v[0] - o[0], u[1] + v[1] - o[1]], v);
  }
  const r = n3(Math.hypot(a?.[0] - o[0], a?.[1] - o[1]));
  if (s.t == "circ") return `M${o[0] - r} ${o[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  if (s.t == "arc" || s.t == "sect")
    return `${s.t == "sect" ? M(o, a) : M(a)}A${r} ${r} 0 ${sweep(o, a, b) > 180 ? 1 : 0} 0 ${arcEnd(s).map(n3).join(" ")}${s.t == "sect" ? "z" : ""}`;
  if (s.t == "ell") {
    const q = n3(Math.hypot(b[0] - o[0], b[1] - o[1])),
      lean = n3((Math.atan2(a[1] - o[1], a[0] - o[0]) * 180) / Math.PI),
      z = turn(a, o, 180);
    return `${M(a)}A${r} ${q} ${lean} 0 0 ${z.map(n3).join(" ")}A${r} ${q} ${lean} 0 0 ${a.map(n3).join(" ")}z`;
  }
  return "";
}
/** all: the figure it belongs to, so that no letter is written twice. */
export function Shape({ s, all = [s] }: { s: Item; all?: Item[] }) {
  const color = COLORS[s.c ?? 0],
    round = ["circ", "arc", "sect", "ell"].includes(s.t) || !!s.bend,
    own = color || (round ? "var(--org,#c4560b)" : "#7dffae"),
    [o, a] = s.p;
  const text = (x: number, y: number, t: string, hand = true) => (
    <text
      x={n3(x)}
      y={n3(y)}
      fontFamily={hand ? handFont : typedFont}
      fontSize={hand ? 0.55 : 0.42}
      fill={color || "var(--ink,#fff)"}
      textAnchor="middle"
    >
      {t}
    </text>
  );
  if (s.t == "lab") return text(o[0], o[1] + 0.15, s.n ?? "", false);
  if (s.t == "pt") {
    const [l] = written(s, all);
    return (
      <g>
        {dotted(s, all) && <circle cx={o[0]} cy={o[1]} r=".09" fill={color || "var(--ink,#fff)"} />}
        {l && text(l.at[0], l.at[1] + 0.18, l.n)}
      </g>
    );
  }
  const vec = s.t == "vec" ? (Math.atan2(a[1] - o[1], a[0] - o[0]) * 180) / Math.PI : null;
  return (
    <g>
      {/* of what is bare the lines are already there: only its shade is drawn */}
      <path
        d={s.bare && !s.shade ? "" : outline(s)}
        fill={s.shade ? color || (round ? "#e0701f" : "#2b62dc") : "none"}
        fillOpacity={s.shade ? 0.16 : undefined}
        stroke={s.bare ? "none" : s.t == "right" ? "#fff" : own}
        strokeWidth={n3(0.055 * (s.w ?? 1))}
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeDasharray={s.dash ? ".2 .16" : undefined}
      />
      {vec != null && (
        <path
          d="M-.3 -.14L0 0L-.3 .14"
          transform={`translate(${a.map(n3).join(" ")}) rotate(${n3(vec)})`}
          fill="none"
          stroke={own}
          strokeWidth={n3(0.055 * (s.w ?? 1))}
          strokeLinejoin="round"
        />
      )}
      {s.t == "ang" && <path d={outline(arcOf(s))} fill="none" stroke="#fff" strokeWidth=".05" />}
      {(s.t == "circ" || s.t == "sect") && <circle cx={o[0]} cy={o[1]} r=".06" fill="var(--ink,#fff)" />}
      {(s.tick || s.arrow) &&
        lines(s).map(([p, q], i) => {
          const t = marksOn(s.tick, i),
            n = t || marksOn(s.arrow, i);
          return n ? (
            <path
              key={i}
              d={markLines(p, q, n, !t)
                .map((l) => M(...l))
                .join("")}
              fill="none"
              stroke="#fff"
              strokeWidth=".055"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null;
        })}
      {s.n && (s.t == "seg" || s.t == "vec") && s.at && text(...wordsAt(s, all), s.n)}
      {s.n && (s.t == "seg" || s.t == "vec") && !s.at && !lettersOf(s).length && text(middle(s)[0] + 0.1, middle(s)[1] - 0.25, s.n)}
      {s.n && s.t == "ang" && text(...nameAt(s), s.n)}
      {written(s, all).map((l) => (
        <g key={l.n + l.p}>
          {s.t == "seg" && <circle cx={l.p[0]} cy={l.p[1]} r=".09" fill={color || "var(--ink,#fff)"} />}
          {text(l.at[0], l.at[1] + 0.18, l.n)}
        </g>
      ))}
    </g>
  );
}
const TURN: Record<string, [number, number]> = { ruler: [13.95, 0.65], prot: [4.9, -1.7], prot360: [3.11, -3.11], sq45: [6.2, -1.35], sq30: [8.9, -0.6], comp: [0, 0.75], div: [0, 0.75], curve: [12.4, 2.6], trace: [5.6, 5] }; // prettier-ignore
export function instrument(i: Inst): string {
  const art: Record<string, () => string> = {
    ruler: () => ART.ruler(13),
    prot: () => ART.prot(),
    prot360: () => ART.prot(1),
    sq45: () => ART.square(6.8, 6.8, 1.1),
    sq30: () => ART.square(9.6, 5.543, 1.05),
    comp: () => ART.compass(i.open ?? 3),
    div: () => ART.dividers(i.open ?? 3),
    curve: () => ART.bend([[0, 1.6], [3, 0.4], [6.5, 1.8], [9.5, 0.6], [12, 1.5]]).body, // prettier-ignore
    trace: () =>
      `<path d="M0 0H5.6L6.6 1V5.6H0z" fill="#d6ffe4" fill-opacity=".14" stroke="#b6ffd0" stroke-width=".05"/><path d="M5.6 0V1H6.6" fill="#d6ffe4" fill-opacity=".3" stroke="#b6ffd0" stroke-width=".05"/>`,
  };
  return art[i.k]() + turner(...TURN[i.k]);
}
/** u: how large a square is; an instrument measures in squares. */
export function Instrument({ i, u = 1, ...o }: { i: Inst; u?: number } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      className="inst"
      viewBox="0 0 1 1"
      style={{ width: n3(K * u), height: n3(K * u), left: n3(i.x * K), top: n3(i.y * K), transformOrigin: "0 0", rotate: `${i.r}deg` }}
      dangerouslySetInnerHTML={{ __html: instrument(i) }}
      {...o}
    />
  );
}

/** Numbers along x and y, from zero to where the figure ends. */
export function Axes({ o: [x, y], to: [r, t], u = 1 }: { o: P; to: P; u?: number }) {
  const say = (u: number, v: number, w: string, big?: boolean) => (
    <text key={w + u} x={n3(u)} y={n3(v)} fontFamily={typedFont} fontSize={big ? 0.42 : 0.32} fill="#9cc9b0" textAnchor="middle">
      {w}
    </text>
  );
  const upTo = (n: number) => Array.from({ length: Math.max(0, Math.ceil(n / u - 1e-6) - 1) }, (_, i) => i + 1),
    // between small squares there is not room for every number, and none stands where the x or the y is
    every = [1, 2, 5].find((n) => n * u > 0.55) ?? 10,
    said = (n: number) => upTo(n).filter((i) => i % every == 0 && i * u < n - 0.45);
  return (
    <g pointerEvents="none">
      <path
        d={`M${x} ${y}H${r}M${r - 0.2} ${y - 0.12}L${r} ${y}L${r - 0.2} ${y + 0.12}M${x} ${y}V${t}M${x - 0.12} ${t + 0.2}L${x} ${t}L${x + 0.12} ${t + 0.2}${upTo(
          r - x,
        )
          .map((i) => `M${n3(x + i * u)} ${y - 0.07}v.14`)
          .join("")}${upTo(y - t)
          .map((i) => `M${x - 0.07} ${n3(y - i * u)}h.14`)
          .join("")}`}
        fill="none"
        stroke="#fff"
        strokeWidth=".04"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {said(r - x).map((i) => say(x + i * u, y + 0.45, String(i)))}
      {said(y - t).map((i) => say(x - 0.34, y - i * u + 0.11, String(i)))}
      {say(x - 0.28, y + 0.4, "0")}
      {say(r - 0.1, y + 0.5, "x", true)}
      {say(x - 0.4, t + 0.25, "y", true)}
    </g>
  );
}
/** Where the squares lie in a figure whose upper left is at x and y. With numbers they begin at zero: the numbers stand outside of them. */
export const gridAt = (o: P | undefined, x: number, y: number, h: number): Record<string, string> =>
  o
    ? { "--x": "0px", "--y": "100%", "--gl": `${n3((o[0] - x) * K)}px`, "--gb": `${n3((y + h - o[1]) * K)}px` }
    : { "--x": `${n3(-x * K)}px`, "--y": `${n3(-y * K)}px` };
/** A finished figure, as large as what is drawn on it. whole: with all of its paper, because its squares are seen. */
export function Figure({ fig, whole, children }: { fig: Fig; whole?: boolean; children?: ReactNode }) {
  const u = fig.u ?? 1,
    f = onPaper(whole ? fig : cropped(fig)),
    items = seen(f),
    { w, h, o } = f;
  if (!items.length && !f.inst.length && !o) return <p className="dim">An empty figure</p>;
  return (
    <div className="geo" style={{ width: n3(w * K), height: n3(h * K), "--u": u, ...gridAt(o, 0, 0, h) } as CSSProperties}>
      <svg viewBox={`0 0 ${n3(w)} ${n3(h)}`} width={n3(w * K)} height={n3(h * K)}>
        {o && <Axes o={o} to={[w - 0.3, 0.3]} u={u} />}
        {items.map((s) => (
          <Shape key={s.id} s={s} all={items} />
        ))}
      </svg>
      {f.inst.map((i) => (
        <Instrument key={i.id} u={u} i={i} />
      ))}
      {children}
    </div>
  );
}
