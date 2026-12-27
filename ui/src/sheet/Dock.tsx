import { useEffect, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { ART } from "../look/art.js";
import { Btn, Frame, Icon, Sq } from "../look/ui";
import { Formula } from "../math/Formula";
import type { Piece, Row } from "../math/row";
import type { StepKind } from "../model";
import { COLORS } from "./Figure";

/** What the tools do. Which of them are there depends on the step that is worked on. */
export type Bench = {
  kind: StepKind | null;
  /** Every toolbox is there, not only the one of the open step. */
  all?: boolean;
  /** There is nothing to work on yet: the tools are seen, but none can be used. */
  off?: boolean;
  add: (k: StepKind) => void;
  tool: string;
  setTool: (t: string) => void;
  /** Buttons of formulas. */
  key: (...p: Piece[]) => void;
  /** Buttons of written arithmetic. */
  digit: (v: string) => void;
  back: () => void;
  move: (d: -1 | 1) => void;
  ari: (what: "row" | "small" | "line" | "cross" | "help" | "unit", v?: string) => void;
  mark: (what: string, v?: number) => void;
  transform: (what: string, a: number, b: number) => void;
  place: (inst: string) => void;
  chart: (what: string) => void;
  aid: (k: string) => void;
  zoom: number;
  setZoom: (z: number) => void;
};
const e: Row = [];
const FRAC: Piece = { k: "frac", a: e, b: e };
type Key = [Piece[], string?, ReactNode?];
const S = (...l: string[]): Key[] => l.map((s) => [[s]]);
const KEYS: Record<string, [Key[], number, string?][]> = {
  nums: [[S(..."123456789.0="), 3], [S("+", "−", "×", "÷", "x", "y"), 3]],
  struct: [[[
    [[FRAC], "Fraction"], [[{ k: "root", a: e }], "Square root"], [[{ k: "root", n: e, a: e }], "Any root"], [[{ k: "sup", a: e }], "Power"], [[{ k: "sub", a: e }], "Index"],
    [[{ k: "brk", l: "|", r: "|", a: e }], "Absolute value"], [[{ k: "brk", l: "(", r: ")", a: e }], "Round brackets"], [[{ k: "brk", l: "[", r: "]", a: e }], "Square brackets"], [[{ k: "brk", l: "{", r: "}", a: e }], "Curly brackets"],
    [[{ k: "cases", rows: [[e], [e]] }], "System of equations"], [[{ k: "cases", rows: [[e, e], [e, e]] }], "Piecewise function"], [[{ k: "vec", a: e }], "Vector"],
  ], 3]],
  rel: [[S("≠", "≈", "≡", "<", ">", "≤", "≥", "±", "∞", "°", "%", "∠", "△", "⊥", "∥", "∈", "∉", "⊂", "∪", "∩", "∅", "→", "⇒", "⇔", "∼", "·", ",", ":"), 4]],
  abc: [[S(..."abcdefghijklmnopqrstuvwxyz"), 5], [S(..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"), 5, "Capitals"]],
  trig: [[[
    ...["sin", "cos", "tan", "cot"].map((s): Key => [[s]]), ...["sin", "cos", "tan"].map((s): Key => [[s, { k: "sup", a: ["−", "1"] }], `Inverse ${s}`]),
    [["π"]], [["log"], "Logarithm"], [["log", { k: "sub", a: e }], "Logarithm with a base"], [["ln"], "Natural logarithm"], [["°"], "Degrees"],
  ], 3]],
  calc: [[[
    [["lim", { k: "sub", a: e }], "Limit"], [[{ k: "frac", a: ["d"], b: ["d", "x"] }], "Derivative"], [["′"], "Prime"], [[{ k: "frac", a: ["∂"], b: ["∂", "x"] }], "Partial derivative"], [["d", "x"], "dx"],
    [["∫"], "Integral"], [[{ k: "big", s: "∫", lo: e, hi: e }], "Integral with limits"], [[{ k: "big", s: "∑", lo: e, hi: e }], "Sum"], [[{ k: "big", s: "∏", lo: e, hi: e }], "Product"], [["∞"], "Infinity"],
  ], 3]],
  greek: [[S(..."αβγδεζηθικλμνξπρστφχψω"), 5], [S(..."ΓΔΘΛΞΠΣΦΨΩ"), 5, "Capitals"]],
}; // prettier-ignore
const NAMES: Record<string, string> = { nums: "Numbers", struct: "Structures", rel: "Relations", abc: "Letters", trig: "Trig", calc: "Calculus", greek: "Greek", matrix: "Matrices", shapes: "Shapes", construct: "Construct", marks: "Marks", transform: "Transform", graphs: "Graphs", stats: "Statistics", helps: "Pictures", aids: "Aids", case: "Instruments" }; // prettier-ignore
const m = (s: string, size = 16) => (
  <span className="m" style={{ fontSize: size }}>
    {s}
  </span>
);
const GROUPS: Record<"geo" | "alg" | "chart", [string, ReactNode][]> = {
  geo: [["shapes", <Icon k="rect" />], ["construct", <Icon k="perp" />], ["marks", <Icon k="ticks" />], ["transform", <Icon k="rot" />]],
  alg: [["nums", m("123", 12)], ["struct", m("x²", 14)], ["rel", m("≤")], ["abc", m("ab")], ["trig", m("sin", 13)], ["calc", m("∫")], ["greek", m("απ")], ["matrix", <Icon k="grid-3x3" />]],
  chart: [["graphs", <Icon k="fx" />], ["stats", <Icon k="bars" />]],
}; // prettier-ignore
type Tool = [string, string, string];
const T = (l: string): Tool[] => l.split("|").map((x) => x.split(",") as Tool);
const TOOLS: Record<string, Tool[]> = {
  shapes: T("pt,pt,Point|seg,seg,Line|circ,circ,Circle|rect,rect,Rectangle|tri,tri,Triangle|poly,poly,Polygon|reg,reg,Regular polygon|para,para,Parallelo­gram|trap,trap,Trapezoid|ell,ell,Ellipse|arc,arc,Arc|sect,sect,Sector|vec,vec,Vector|ang,ang,Angle|lab,lab,Label"),
  construct: T("c:mid,mid,Midpoint|c:perp,perp,Perpen­dicular|c:parl,parl,Parallel|c:bis,bis,Bisector|c:tang,tang,Tangent|c:inter,inter,Intersection"),
  marks: T("k:tick,ticks,Equal sides|k:right,right,Right angle|k:arrow,arrows,Parallel|k:shade,shade,Shaded area|k:dash,dash,Dashed line|k:w,thick,Thickness"),
  graphs: T("fx,fx,From an equation|line,tab,From a value table|pts,pts,Points by hand|roots,roots,Roots|cross,cross,Crossings|shade,under,Shaded area|nline,nline,Number line"),
  stats: T("bars,bars,Bar chart|hist,hist,Histogram|pie,pie,Pie chart|box,box,Box plot|scat,scat,Scatter plot"),
  helps: T("blocks,blocks,Blocks|jumps,jumps,Number line|dots,dots,Groups and rows of dots|place,place,Place value names"),
  aids: T("calc,calculator,Calculator|times,mul,Multiplica­tion table|add,addh,Addition table|frac,fbar,Fraction bars|dice,dices,Dice"),
}; // prettier-ignore
TOOLS.helps[0] = ["blocks", "blocks", "Blocks of 1, 10 and 100"];
export const INSTRUMENTS: [string, string, string, string, () => string][] = [
  ["prot", "Protractor, 180°", "1/1/2/9", "-5.2 -5.2 10.4 6.1", () => ART.prot()],
  ["prot360", "Protractor, 360°", "1/9/2/15", "-4.7 -4.7 9.4 9.4", () => ART.prot(1)],
  ["sq45", "Set square, 45°", "1/15/2/21", "-.4 -7.1 7.6 7.5", () => ART.square(6.8, 6.8, 1.1)],
  ["comp", "Compass", "1/21/2/25", "-.8 -9.4 4.2 9.7", () => ART.compass(2.6)],
  ["sq30", "Set square, 30° and 60°", "2/1/3/10", "-.4 -5.8 10.4 6.1", () => ART.square(9.6, 5.543, 1.05)],
  ["curve", "Curve ruler", "2/10/3/18", "-.4 -.4 13 4", () => ART.bend([[0, 1.6], [3, 0.4], [6.5, 1.8], [9.5, 0.6], [12, 1.5]]).body], // prettier-ignore
  ["div", "Dividers", "2/18/3/25", "-1.1 -9.4 4.2 9.7", () => ART.dividers(2)],
  ["ruler", "Ruler", "3/1/4/19", "-.6 -.1 14.2 1.5", () => ART.ruler(13)],
  [
    "trace",
    "Tracing paper",
    "3/19/4/25",
    "-.2 -.2 7 6",
    () => `<path d="M0 0H5.6L6.6 1V5.6H0z" fill="#d6ffe4" fill-opacity=".14" stroke="#b6ffd0" stroke-width=".08"/>`,
  ],
];

const FTool = ({ i, n, on, act }: { i: string; n: string; on?: boolean; act: () => void }) => (
  <button className={`ftool ${on ? "on" : ""}`} onClick={act}>
    <Icon k={i} />
    {n}
  </button>
);
const Grid = ({ n, children }: { n: number; children: ReactNode }) => (
  <div className="fgrid" style={{ gridTemplateColumns: `repeat(${n},minmax(0,1fr))` }}>
    {children}
  </div>
);
function Matrix({ b }: { b: Bench }) {
  const [[r, c], set] = useState([2, 2]);
  const put = (l: string, x: string) => b.key({ k: "mx", l, r: x, rows: Array.from({ length: r }, () => Array.from({ length: c }, () => e)) });
  return (
    <>
      <div className="mpick">
        {Array.from({ length: 24 }, (_, i) => (
          <i
            key={i}
            className={i % 6 < c && i < r * 6 ? "on" : ""}
            onPointerEnter={(ev) => ev.buttons && set([Math.floor(i / 6) + 1, (i % 6) + 1])}
            onPointerDown={() => set([Math.floor(i / 6) + 1, (i % 6) + 1])}
          />
        ))}
      </div>
      <p className="dim" style={{ fontSize: 14, textAlign: "center", margin: "8px 0 12px" }}>
        {r} {r == 1 ? "row" : "rows"}, {c} {c == 1 ? "column" : "columns"}
      </p>
      <Grid n={2}>
        {(
          [
            ["(", ")", "Round brackets"],
            ["[", "]", "Square brackets"],
            ["|", "|", "Determinant"],
            ["", "", "No brackets"],
          ] as const
        ).map(([l, x, t]) =>
          // prettier-ignore
          <button key={t} className="key" title={t} aria-label={t} onClick={() => put(l, x)}>
            <span className="m">{l || x ? `${l} ${x}` : "–"}</span>
          </button>,
        )}
      </Grid>
    </>
  );
}
function Transform({ b }: { b: Bench }) {
  const [t, setT] = useState("rot"),
    [v, setV] = useState({ rot: ["30", ""], trans: ["2", "0"], enl: ["2", ""] } as Record<string, string[]>),
    n = (i: number) => Number((v[t]?.[i] ?? "").replace(",", ".").replace("−", "-")); // prettier-ignore
  const field = (i: number, unit: string, label: string) => (
    <label className="field" style={{ height: 36 }}>
      <input
        value={v[t][i]}
        aria-label={label}
        title={label}
        onChange={(ev) => setV({ ...v, [t]: v[t].map((x, k) => (k == i ? ev.target.value : x)) })}
      />
      <span className="dim">{unit}</span>
    </label>
  );
  return (
    <>
      <Grid n={2}>
        {T("rot,rot,Rotate|refl,refl,Reflect|trans,trans,Move|enl,enl,Enlarge").map(([k, i, name]) => (
          <FTool key={k} i={i} n={name} on={t == k} act={() => (setT(k), k == "refl" && b.setTool("t:refl"))} />
        ))}
      </Grid>
      {t == "refl" ? (
        <p className="dim sml" style={{ marginTop: 10 }}>
          Click the line that is the mirror.
        </p>
      ) : (
        <div style={{ display: "grid", gap: 7, marginTop: 10 }}>
          {t == "rot" && field(0, "°", "Angle, against the clock")}
          {t == "enl" && field(0, "×", "How many times as large")}
          {t == "trans" && (
            <>
              {field(0, "cm →", "To the right")}
              {field(1, "cm ↑", "Up")}
            </>
          )}
          {t != "trans" && <p className="dim sml">Around a point that is selected too, or the middle.</p>}
          <Btn c="go" disabled={!Number.isFinite(n(0)) || (t == "enl" && n(0) <= 0)} onClick={() => b.transform(t, n(0), n(1) || 0)}>
            {{ rot: "Rotate", trans: "Move", enl: "Enlarge" }[t]}
          </Btn>
        </div>
      )}
    </>
  );
}
function Panel({ k, b, close }: { k: string; b: Bench; close: () => void }) {
  if (KEYS[k])
    return KEYS[k].map(([l, n, t], i) => (
      <div key={i} style={{ marginTop: i ? 9 : 0 }}>
        {t && <h6>{t}</h6>}
        <Grid n={n}>
          {l.map(([p, name], j) => (
            <button
              key={j}
              className={`key ${k == "trig" || k == "calc" ? "t" : ""}`}
              title={name}
              aria-label={name ?? String(p[0])}
              onClick={() => b.key(...p)}
            >
              <span className="m">
                <Formula row={typeof p[0] == "object" && ["sup", "sub"].includes(p[0].k) ? ["x", ...p] : p} />
              </span>
            </button>
          ))}
        </Grid>
      </div>
    ));
  if (k == "matrix") return <Matrix b={b} />;
  if (k == "transform") return <Transform b={b} />;
  if (k == "case")
    return (
      <>
        <div className="casebox">
          {INSTRUMENTS.map(([id, n, area, box, art]) => (
            <button
              key={id}
              className="bed"
              style={{ gridArea: area }}
              draggable
              onDragStart={(ev) => ev.dataTransfer.setData("instrument", id)}
              onClick={() => (b.place(id), close())}
            >
              <svg viewBox={box} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art() }} />
              <span>{n}</span>
            </button>
          ))}
        </div>
        <p className="dim" style={{ fontSize: 14, margin: "12px 4px 0" }}>
          <b style={{ fontWeight: 600 }}>Click</b> one or <b style={{ fontWeight: 600 }}>drag</b> it onto the figure, and read it yourself.
        </p>
      </>
    );
  const act = (id: string) => {
    if (k == "helps") b.ari("help", id);
    else if (k == "aids") b.aid(id);
    else if (k == "graphs" || k == "stats") b.chart(id);
    else b.setTool(id);
    if (k == "aids") close();
  };
  return (
    <>
      {k == "aids" && (
        <p className="dim" style={{ fontSize: 13.5, lineHeight: 1.4, margin: "0 2px 10px" }}>
          They help you think. They never fill in a step.
        </p>
      )}
      <Grid n={2}>
        {TOOLS[k].map(([id, i, n]) => (
          <FTool key={id} i={i} n={n} on={b.tool == id} act={() => act(id)} />
        ))}
      </Grid>
      {k == "marks" && (
        <>
          <h6>Color</h6>
          <div className="swatches">
            {COLORS.map((c, i) => (
              <button key={i} aria-label={`Color ${i + 1}`} style={{ background: c || "#2b62dc" }} onClick={() => b.mark("c", i)} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function Dock({ b, fly, setFly }: { b: Bench; fly: string; setFly: (f: string) => void }) {
  const at = useRef<HTMLElement>(null),
    panel = useRef<HTMLDivElement>(null),
    [peek, setPeek] = useState(""),
    { kind } = b,
    mine = kind == "text" ? "alg" : kind;
  // in a window of another size the tools find their place again
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    addEventListener("resize", again);
    return () => removeEventListener("resize", again);
  }, []);
  useLayoutEffect(() => {
    // the tools never run past the bottom: they move closer together first, and only then the groups lose their names
    const d = at.current!;
    d.classList.remove("tight", "icons");
    for (const c of ["tight", "icons"]) if (d.scrollHeight > d.clientHeight) d.classList.add(c);
    const f = panel.current,
      from = d.querySelector(`[data-fly="${fly}"]`);
    if (!f || !from) return;
    const z = d.getBoundingClientRect().width / d.offsetWidth || 1,
      top = (from.getBoundingClientRect().top - d.getBoundingClientRect().top) / z - 10;
    f.style.top = Math.max(8, Math.min(top, d.clientHeight - f.offsetHeight - 8)) + "px";
  });
  const open = (k: string) => setFly(fly == k ? "" : k),
    groups = (k: keyof typeof GROUPS) =>
      GROUPS[k].map(([g, i]) => (
        <button key={g} className="grow" data-fly={g} aria-expanded={fly == g} title={NAMES[g]} onClick={() => open(g)}>
          {i}
          <span className="lb">{NAMES[g]}</span>
          <Icon k="chevron-right" />
        </button>
      )),
    tool = (i: string, n: string, act: () => void, on = false) => (
      <button key={n} className={`tool ${on ? "on" : ""}`} title={n} aria-label={n} onClick={act}>
        <Icon k={i} />
      </button>
    ),
    key = (s: string) => (
      <button key={s} className="key" onClick={() => b.digit(s)}>
        <span className="m">{s}</span>
      </button>
    ),
    group = (t: string, h: ReactNode) => (
      <div className="grp">
        <h4>{t}</h4>
        {h}
      </div>
    ),
    /** The toolbox of one kind of step. Where all of them are there, the others are closed while one is in use. */
    box = (k: StepKind, t: string, h: ReactNode) =>
      mine == k || (b.all && !mine)
        ? group(t, h)
        : b.all && (
            <div className="grp">
              <button className="boxh" aria-expanded={peek == k} onClick={() => setPeek(peek == k ? "" : k)}>
                {t}
                <Icon k={peek == k ? "chevron-up" : "chevron-down"} />
              </button>
              {peek == k && h}
            </div>
          ),
    pictures = (
      <button className="grow" data-fly="helps" aria-expanded={fly == "helps"} title="Pictures" onClick={() => open("helps")}>
        <Icon k="blocks" />
        <span className="lb">Pictures</span>
        <Icon k="chevron-right" />
      </button>
    );
  return (
    <nav
      className="dock"
      inert={b.off}
      aria-label="Tools"
      ref={at}
      // a click on a tool leaves the keyboard where it was: a space then goes on in the text and doesn't press the tool again
      onMouseDown={(ev) => (ev.target as Element).closest("input,[draggable=true]") || ev.preventDefault()}
    >
      {(kind == "geo" || kind == "alg" || kind == "text") && (
        <div className="g3">
          {kind == "geo" ? (
            tool("sel", "Select", () => b.setTool("sel"), b.tool == "sel")
          ) : (
            <>
              {tool("arrow-left", "Back in the formula", () => b.move(-1))}
              {tool("arrow-right", "On in the formula", () => b.move(1))}
              {tool("delete", "Take out what is before the cursor", b.back)}
            </>
          )}
          {kind == "geo" && tool("grp", "Group, or take a group apart", () => b.mark("g"))}
          {kind == "geo" && tool("trash-2", "Delete what is selected", () => b.mark("delete"))}
        </div>
      )}
      {box("geo", "Geometry", <div className="gtiles">{groups("geo")}</div>)}
      {box("alg", "Algebra", <div className="gtiles">{groups("alg")}</div>)}
      {kind != "ari" &&
        box(
          "ari",
          "Arithmetic",
          <div className="gtiles">
            <button className="grow" title="Written calculation" onClick={() => b.add("ari")}>
              <Icon k="s-ari" />
              <span className="lb">Calculation</span>
            </button>
            {pictures}
          </div>,
        )}
      {kind == "ari" && (
        <>
          <div className="kids">
            {group(
              "Digits",
              <div className="g3">
                {[..."123456789.0"].map(key)}
                <button className="key" title="Take out the last digit" aria-label="Take out the last digit" onClick={b.back}>
                  <Icon k="delete" />
                </button>
              </div>,
            )}
          </div>
          {group("Signs", <div className="g3">{["+", "−", "(", ")"].map(key)}</div>)}
          {group(
            "Write",
            <>
              {(
                [
                  ["row", <Icon k="plus" />, "Add a row"],
                  ["line", <Icon k="minus" />, "Draw a line"],
                  ["small", m("1", 11), "Small digit"],
                  ["cross", <span className="m crossd">5</span>, "Cross out"],
                ] as const
              ).map(([k, i, n]) =>
                // prettier-ignore
                <button key={k} className="grow" onClick={() => b.ari(k)}>
                  {i}
                  <span className="lb">{n}</span>
                </button>,
              )}
              {pictures}
            </>,
          )}
        </>
      )}
      {box("chart", "Charts", <div className="gtiles">{groups("chart")}</div>)}
      <div className="dsp" />
      {(kind == "geo" || (b.all && (!kind || peek == "geo"))) && (
        <div className="grp">
          <h4>Instruments</h4>
          <div className="g3">
            {(
              [
                ["ruler", "ruler", "Measure a line"],
                ["prot", "prot", "Measure an angle"],
                ["comp", "comp", "Compass"],
              ] as const
            ).map(([k, i, n]) =>
              // prettier-ignore
              <button key={k} className={`instb ${b.tool == "m:" + k ? "on" : ""}`} title={k == "comp" ? n : `${n}, or drag it onto the figure`} aria-label={n} draggable onDragStart={(ev) => ev.dataTransfer.setData("instrument", k)} onClick={() => (k == "comp" ? b.place("comp") : b.setTool(b.tool == "m:" + k ? "sel" : "m:" + k))}>
                <Icon k={i} />
              </button>,
            )}
          </div>
          <button className="allin" data-fly="case" aria-expanded={fly == "case"} onClick={() => open("case")}>
            <Icon k="case" />
            All instruments
          </button>
        </div>
      )}
      <button className="aidb" data-fly="aids" aria-expanded={fly == "aids"} onClick={() => open("aids")}>
        <Icon k="lamp" />
        Aids
      </button>
      <div className="zoom">
        <button title="Zoom out" aria-label="Zoom out" onClick={() => b.setZoom(Math.max(0.5, b.zoom - 0.25))}>
          <Icon k="minus" />
        </button>
        <b>{Math.round(b.zoom * 100)}%</b>
        <button title="Zoom in" aria-label="Zoom in" onClick={() => b.setZoom(Math.min(2, b.zoom + 0.25))}>
          <Icon k="plus" />
        </button>
      </div>
      {fly && (
        <div className={`fly ${fly}`} data-for={fly} ref={panel}>
          <Frame>
            <div className="ft">
              <span className="plate">{NAMES[fly]}</span>
              <span className="rule" />
              <Sq c="quiet" i="x" t="Close" onClick={() => setFly("")} />
            </div>
            <div className="bd2">
              <Panel k={fly} b={b} close={() => setFly("")} />
            </div>
          </Frame>
        </div>
      )}
    </nav>
  );
}
