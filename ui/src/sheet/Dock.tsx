import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { ART } from "../look/art.js";
import { Frame, Icon, Sq } from "../look/ui";
import { Formula } from "../math/Formula";
import type { Piece, Row } from "../math/row";
import type { StepKind } from "../model";
import { LIES } from "./geo";

/** What the tools do. Which of them are there depends on the step that is worked on. */
export type Bench = {
  kind: StepKind | null;
  /** Every toolbox is there, not only the one of the open step. */
  all?: boolean;
  /** A step is open on its own page: only what fits it is there. */
  alone?: boolean;
  /** There is nothing to work on yet: the tools are seen, but none can be used. */
  off?: boolean;
  /** A calculation still needs its numbers: only the digits are of use. */
  asks?: boolean;
  /** Only a division has brackets, for digits that repeat: 3.(3). */
  divides?: boolean;
  /** The calculation is one with fractions. */
  fractions?: boolean;
  /** Other signs than the usual ones. */
  signs?: string[];
  add: (k: StepKind) => void;
  tool: string;
  setTool: (t: string) => void;
  /** Is this tool of a group chosen, or turned on? */
  on: (group: string, id: string) => boolean;
  /** The open step has a formula to write in: a formula, a text, or the function of a graph. */
  writes: boolean;
  /** Buttons of formulas. */
  key: (...p: Piece[]) => void;
  /** Buttons of written arithmetic. */
  digit: (v: string) => void;
  back: () => void;
  move: (d: -1 | 1) => void;
  ari: (what: "row" | "small" | "line" | "cross" | "help" | "unit" | "next" | "parts" | "result" | "whole", v?: string) => void;
  mark: (what: string, v?: number) => void;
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
const NAMES: Record<string, string> = { nums: "Numbers", struct: "Structures", rel: "Relations", abc: "Letters", trig: "Trig", calc: "Calculus", greek: "Greek", matrix: "Matrices", shapes: "Shapes", construct: "Construct", graphs: "Graphs", stats: "Statistics", helps: "Pictures", aids: "Aids", case: "Instruments" }; // prettier-ignore
const GROUPS = {
  geo: ["shapes", "construct"],
  alg: ["nums", "struct", "rel", "abc", "trig", "calc", "greek", "matrix"],
  chart: ["graphs", "stats"],
};
type Tool = [string, string, string];
const T = (l: string): Tool[] => l.split("|").map((x) => x.split(",") as Tool);
const TOOLS: Record<string, Tool[]> = {
  shapes: T("pt,pt,Point|seg,seg,Line|circ,circ,Circle|rect,rect,Rectangle|tri,tri,Triangle|poly,poly,Polygon|reg,reg,Regular polygon|para,para,Parallelo­gram|trap,trap,Trapezoid|ell,ell,Ellipse|arc,arc,Arc|sect,sect,Sector|vec,vec,Vector|ang,ang,Angle|lab,lab,Label"),
  construct: T("c:mid,mid,Midpoint|c:perp,perp,Perpen­dicular|c:parl,parl,Parallel|c:bis,bis,Bisector|c:tang,tang,Tangent"),
  graphs: T("fx,fx,From an equation|line,tab,From a value table|pts,pts,Points by hand|roots,roots,Roots|cross,cross,Crossings|shade,under,Shaded area|nline,nline,Number line"),
  stats: T("bars,bars,Bar chart|hist,hist,Histogram|pie,pie,Pie chart|box,box,Box plot|scat,scat,Scatter plot"),
  helps: T("bars,fbar,Fraction bars|blocks,blocks,Blocks|jumps,jumps,Number line|dots,dots,Groups and rows of dots|place,place,Place value names"),
  aids: T("calc,calculator,Calculator|times,mul,Multiplica­tion table|add,addh,Addition table|frac,fbar,Fraction bars|dice,dices,Dice"),
}; // prettier-ignore
TOOLS.helps[1] = ["blocks", "blocks", "Blocks of 1, 10 and 100"];
export const INSTRUMENTS: [string, string, string, () => string][] = [
  ["prot", "Protractor, 180°", "1/1/2/9", () => ART.prot()],
  ["prot360", "Protractor, 360°", "1/9/2/15", () => ART.prot(1)],
  ["sq45", "Set square, 45°", "1/15/2/21", () => ART.square(6.8, 6.8, 1.1)],
  ["comp", "Compass", "1/21/2/25", () => ART.compass(2.6)],
  ["sq30", "Set square, 30° and 60°", "2/1/3/10", () => ART.square(9.6, 5.543, 1.05)],
  ["curve", "Curve ruler", "2/10/3/18", () => ART.bend([[0, 1.6], [3, 0.4], [6.5, 1.8], [9.5, 0.6], [12, 1.5]]).body], // prettier-ignore
  ["div", "Dividers", "2/18/3/25", () => ART.dividers(2)],
  ["ruler", "Ruler", "3/1/4/19", () => ART.ruler(13)],
  [
    "trace",
    "Tracing paper",
    "3/19/4/25",
    () => `<path d="M0 0H5.6L6.6 1V5.6H0z" fill="#d6ffe4" fill-opacity=".14" stroke="#b6ffd0" stroke-width=".08"/>`,
  ],
];

const FTool = ({ i, n, on, act }: { i: string; n: string; on?: boolean; act: () => void }) => (
  <button className={`ftool ${on ? "on" : ""}`} aria-pressed={!!on} onClick={act}>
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
            <span className="m mxs">
              {l}
              <i />
              {x}
            </span>
          </button>,
        )}
      </Grid>
    </>
  );
}
function Panel({ k, b, close }: { k: string; b: Bench; close: () => void }) {
  if (KEYS[k])
    return KEYS[k].map(([l, n, t], i) => (
      <div key={i} style={{ marginTop: i ? 9 : 0 }}>
        {t && <h6>{t}</h6>}
        <Grid n={b.all ? ({ 4: 6, 5: 7 }[n] ?? n) : n}>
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
  if (k == "case" && b.all)
    return (
      <Grid n={3}>
        {INSTRUMENTS.map(([id, n, , art]) => (
          <button
            key={id}
            className="bed"
            title="Click it, or drag it onto the figure"
            draggable
            onDragStart={(ev) => ev.dataTransfer.setData("instrument", id)}
            onClick={() => b.place(id)}
          >
            <svg viewBox={LIES[id].join(" ")} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art() }} />
            <span>{n.replace("30° and ", "")}</span>
          </button>
        ))}
      </Grid>
    );
  if (k == "case")
    return (
      <>
        <div className="casebox">
          {INSTRUMENTS.map(([id, n, area, art]) => (
            <button
              key={id}
              className="bed"
              style={{ gridArea: area }}
              draggable
              onDragStart={(ev) => ev.dataTransfer.setData("instrument", id)}
              onClick={() => (b.place(id), close())}
            >
              <svg viewBox={LIES[id].join(" ")} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art() }} />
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
    // the one that is chosen is put away with a second click
    else b.setTool(b.on(k, id) ? "sel" : id);
    if (k == "aids") close();
  };
  return (
    <>
      {k == "aids" && !b.all && (
        <p className="dim" style={{ fontSize: 13.5, lineHeight: 1.4, margin: "0 2px 10px" }}>
          They help you think. They never fill in a step.
        </p>
      )}
      <Grid n={b.all ? 3 : 2}>
        {TOOLS[k]
          .filter(([id]) => k != "helps" || (id == "bars") == !!b.fractions)
          .map(([id, i, n]) => (
            <FTool key={id} i={i} n={n} on={b.on(k, id)} act={() => act(id)} />
          ))}
      </Grid>
    </>
  );
}
export function Dock({
  b,
  fly,
  setFly,
  top,
}: {
  b: Bench;
  fly: string;
  setFly: (f: string) => void;
  /** A group of its own above the tools, which is there also when the tools are not. */
  top?: { hand: string; body: ReactNode };
}) {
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
    // where they open in place, one scrolls instead
    if (b.all) return;
    for (const c of ["tight", "icons"]) if (d.scrollHeight > d.clientHeight) d.classList.add(c);
    const f = panel.current,
      from = d.querySelector(`[data-fly="${fly}"]`);
    if (!f || !from) return;
    // a panel that is higher than the window gets closer together, and what is still too much can be scrolled
    f.classList.remove("tall");
    f.classList.toggle("tall", f.offsetHeight > d.clientHeight - 16);
    f.style.setProperty("--room", d.clientHeight - 66 + "px");
    const z = d.getBoundingClientRect().width / d.offsetWidth || 1,
      top = (from.getBoundingClientRect().top - d.getBoundingClientRect().top) / z - 10;
    f.style.top = Math.max(8, Math.min(top, d.clientHeight - f.offsetHeight - 8)) + "px";
  });
  // what was opened in place is seen as a whole, as far as there is room
  useEffect(() => {
    if (!b.all) return;
    at.current!.querySelector(".tray")?.scrollIntoView({ block: "nearest" });
    // in a long list of problems the open one is seen
    const l = at.current!.querySelector<HTMLElement>(".plines"),
      now = l?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    if (l && now) l.scrollTop = now.offsetTop - l.offsetTop - (l.clientHeight - now.offsetHeight) / 2;
  }, [fly, kind, b.all]);
  const open = (k: string) => setFly(fly == k ? "" : k),
    tray = (g: string) =>
      b.all && fly == g ? (
        <div className={`tray ${g}`} data-for={g}>
          <Panel k={g} b={b} close={() => {}} />
        </div>
      ) : null,
    /** A group of tools. In the designer it opens in place, and closed it still says which of its tools is chosen. */
    group1 = (g: string, icon: string) => {
      const hand = b.all && fly != g && TOOLS[g]?.find(([id]) => b.on(g, id))?.[2];
      return (
        <Fragment key={g}>
          <button className="grow" data-fly={g} aria-expanded={fly == g} title={NAMES[g]} onClick={() => open(g)}>
            <Icon k={icon} />
            <span className="lb">{NAMES[g]}</span>
            {hand && <span className="hand">{hand.replaceAll("\u00ad", "")}</span>}
            <Icon k={b.all && fly == g ? "chevron-up" : b.all ? "chevron-down" : "chevron-right"} />
          </button>
          {tray(g)}
        </Fragment>
      );
    },
    groups = (k: keyof typeof GROUPS) => GROUPS[k].map((g) => group1(g, `g-${g}`)),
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
      <div className="grp" inert={!!top && b.off}>
        <h4>{t}</h4>
        {h}
      </div>
    ),
    /** The toolbox of one kind of step. Where all of them are there, the others are closed while one is in use. */
    box = (k: StepKind, t: string, h: ReactNode) =>
      mine == k || (k == "alg" && b.writes) || (b.all && !mine)
        ? group(t, h)
        : b.all &&
          !b.alone && (
            <div className="grp">
              <button className="boxh" aria-expanded={peek == k} onClick={() => setPeek(peek == k ? "" : k)}>
                {t}
                <Icon k={peek == k ? "chevron-up" : "chevron-down"} />
              </button>
              {peek == k && h}
            </div>
          ),
    pictures = group1("helps", "blocks");
  return (
    <nav
      className="dock"
      inert={b.off && !top}
      aria-label="Tools"
      ref={at}
      // a click on a tool leaves the keyboard where it was: a space then goes on in the text and doesn't press the tool again
      onMouseDown={(ev) => (ev.target as Element).closest("input,[draggable=true]") || ev.preventDefault()}
    >
      {(kind == "geo" || b.writes) && (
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
          {kind == "geo" && tool("trash-2", "Delete what is selected", () => b.mark("delete"))}
        </div>
      )}
      <div className="boxes">
        {top && !b.alone && (
          <div className="grp">
            <h4>Sheet</h4>
            <div className="gtiles">
              <button className="grow" data-fly="probs" aria-expanded={fly == "probs"} title="Problems" onClick={() => open("probs")}>
                <Icon k="layers" />
                <span className="lb">Problems</span>
                {fly != "probs" && <span className="hand">{top.hand}</span>}
                <Icon k={fly == "probs" ? "chevron-up" : "chevron-down"} />
              </button>
              {fly == "probs" && (
                <div className="tray plist" data-for="probs">
                  {top.body}
                </div>
              )}
            </div>
          </div>
        )}
        {box("geo", "Geometry", <div className="gtiles">{groups("geo")}</div>)}
        {box("alg", "Algebra", <div className="gtiles">{groups("alg")}</div>)}
        {kind != "ari" &&
          !b.alone &&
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
                  {[..."123456789"].map(key)}
                  {b.fractions ? (
                    <button className="key" title="To the next box" aria-label="To the next box" onClick={() => b.ari("next")}>
                      <Icon k="arrow-right" />
                    </button>
                  ) : (
                    key(".")
                  )}
                  {key("0")}
                  <button className="key" title="Take out the last digit" aria-label="Take out the last digit" onClick={b.back}>
                    <Icon k="delete" />
                  </button>
                </div>,
              )}
            </div>
            {!b.asks &&
              (!b.fractions || b.signs) &&
              group("Signs", <div className="g3">{(b.signs ?? (b.divides ? ["−", "(", ")"] : ["+", "−"])).map(key)}</div>)}
            {!b.asks &&
              group(
                "Write",
                <>
                  {(b.fractions
                    ? ([
                        ["parts", <Icon k="plus" />, "New fractions"],
                        ["result", <span className="m">=</span>, "Result"],
                        [
                          "whole",
                          <span className="m" style={{ fontSize: 13 }}>
                            1½
                          </span>,
                          "Whole number",
                        ],
                      ] as const)
                    : ([
                        ["row", <Icon k="plus" />, "Add a row"],
                        ["line", <Icon k="minus" />, "Draw a line"],
                        [
                          "small",
                          <span className="m" style={{ fontSize: 11 }}>
                            1
                          </span>,
                          "Small digit",
                        ],
                        ["cross", <span className="m crossd">5</span>, "Cross out"],
                      ] as const)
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
      </div>
      <div className="dsp" />
      {(kind == "geo" || (b.all && !b.alone && (!kind || peek == "geo"))) && (
        <div className="grp" inert={!!top && b.off}>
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
          {tray("case")}
        </div>
      )}
      <button className="aidb" data-fly="aids" aria-expanded={fly == "aids"} onClick={() => open("aids")}>
        <Icon k="lamp" />
        Aids
      </button>
      {tray("aids")}
      <div className="zoom">
        <button title="Zoom out" aria-label="Zoom out" onClick={() => b.setZoom(Math.max(0.5, b.zoom - 0.25))}>
          <Icon k="minus" />
        </button>
        <b>{Math.round(b.zoom * 100)}%</b>
        <button title="Zoom in" aria-label="Zoom in" onClick={() => b.setZoom(Math.min(2, b.zoom + 0.25))}>
          <Icon k="plus" />
        </button>
      </div>
      {fly && !b.all && (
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
