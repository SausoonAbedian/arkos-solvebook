import type { CSSProperties, ReactNode } from "react";
import { ART, HAND, K, TYPED, n3, turner } from "../look/art.js";
import {
  arcEnd,
  bowed,
  extent,
  lettersOf,
  markLines,
  lines,
  marksOn,
  middle,
  nameAt,
  reach,
  seen,
  smooth,
  sweep,
  turn,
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
  if (s.t == "poly") return M(...s.p) + "z";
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
    [o, a, b] = s.p;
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
        <circle cx={o[0]} cy={o[1]} r=".09" fill={color || "var(--ink,#fff)"} />
        {l && text(l.at[0], l.at[1] + 0.18, l.n)}
      </g>
    );
  }
  const vec = s.t == "vec" ? (Math.atan2(a[1] - o[1], a[0] - o[0]) * 180) / Math.PI : null;
  return (
    <g>
      <path
        d={outline(s)}
        fill={s.shade ? color || (round ? "#e0701f" : "#2b62dc") : "none"}
        fillOpacity={s.shade ? 0.16 : undefined}
        stroke={s.t == "right" ? "#fff" : own}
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
      {s.t == "ang" && (
        <path
          d={outline({ ...s, t: "arc", p: [o, turn([o[0] + 0.9, o[1]], o, (Math.atan2(o[1] - a[1], a[0] - o[0]) * 180) / Math.PI), b] })}
          fill="none"
          stroke="#fff"
          strokeWidth=".05"
        />
      )}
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
      {s.n && (s.t == "seg" || s.t == "vec") && !lettersOf(s).length && text(middle(s)[0] + 0.1, middle(s)[1] - 0.25, s.n)}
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
export function Instrument({ i, ...o }: { i: Inst } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      className="inst"
      viewBox="0 0 1 1"
      style={{ left: n3(i.x * K), top: n3(i.y * K), transformOrigin: "0 0", rotate: `${i.r}deg` }}
      dangerouslySetInnerHTML={{ __html: instrument(i) }}
      {...o}
    />
  );
}

/** A figure, only as large as what is drawn on it. */
export function Figure({ fig, children }: { fig: Fig; children?: ReactNode }) {
  const items = seen(fig),
    p = [...items.flatMap(extent), ...fig.inst.flatMap(reach)];
  if (!p.length) return <p className="dim">An empty figure</p>;
  const m = 0.8,
    [x0, y0] = [0, 1].map((k) => Math.min(...p.map((q) => q[k])) - m),
    [w, h] = [0, 1].map((k) => Math.max(...p.map((q) => q[k])) + m - [x0, y0][k]);
  return (
    <div className="geo" style={{ width: n3(w * K), height: n3(h * K), "--x": `${n3(-x0 * K)}px`, "--y": `${n3(-y0 * K)}px` } as CSSProperties}>
      <svg viewBox={`${n3(x0)} ${n3(y0)} ${n3(w)} ${n3(h)}`} width={n3(w * K)} height={n3(h * K)}>
        {items.map((s) => (
          <Shape key={s.id} s={s} all={items} />
        ))}
      </svg>
      {fig.inst.map((i) => (
        <Instrument key={i.id} i={{ ...i, x: i.x - x0, y: i.y - y0 }} />
      ))}
      {children}
    </div>
  );
}
