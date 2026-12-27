import { Fragment, type MouseEvent, type ReactNode } from "react";
import { penPath } from "../look/art.js";
import type { Cursor, Piece, Row } from "./row";

/** Where the cursor stands, and what a click on a place does. Without it a formula is only looked at. */
export type Editing = { cursor: Cursor | null; place: (c: Cursor) => void };
type Path = Cursor["path"];

const Caret = () => <i className="cur" />;
/** A sign the handwritten font lacks is drawn with the same pen. */
const Glyph = ({ c }: { c: string }) => {
  const d = penPath(c);
  return d ? (
    <svg className="gl" viewBox="0 0 24 24" aria-label={c}>
      <path d={d} />
    </svg>
  ) : (
    c
  );
};
const Bar = () => (
  <svg className="bar" viewBox="0 0 100 4" preserveAspectRatio="none">
    <path d="M1 2.400Q40 1 99 2" />
  </svg>
);
const SIDES: Record<string, string> = {
  "(": "M9 1Q-5 30 9 59", ")": "M1 1Q15 30 1 59", "[": "M9 1H2V59H9", "]": "M1 1H8V59H1", "{": "M9 1Q4 1 4.500 12T1 30Q5 31 4.500 46T9 59", "}": "M1 1Q6 1 5.500 12T9 30Q5 31 5.500 46T1 59", "|": "M5 1V59",
}; // prettier-ignore
const Side = ({ c }: { c: string }) =>
  c ? (
    <span className="brk">
      <svg viewBox="0 0 10 60" preserveAspectRatio="none">
        <path d={SIDES[c]} />
      </svg>
    </span>
  ) : null;
const Brackets = ({ l, r, children }: { l: string; r: string; children: ReactNode }) => (
  <span className="brkd">
    <Side c={l} />
    <span>{children}</span>
    <Side c={r} />
  </span>
);

const here = (e: Editing | undefined, path: Path) => {
  const c = e?.cursor;
  return c && c.path.length == path.length && c.path.every((x, i) => x == path[i]) ? c.at : -1;
};
/** A click on the left half of a piece goes before it, one on the right half behind it. */
const click = (e: Editing | undefined, path: Path, i: number) =>
  e &&
  ((ev: MouseEvent) => {
    ev.stopPropagation();
    const r = ev.currentTarget.getBoundingClientRect();
    e.place({ path, at: i + (ev.clientX > r.left + r.width / 2 ? 1 : 0) });
  });

export function Formula({ row, e, path = [] }: { row: Row; e?: Editing; path?: Path }) {
  const at = here(e, path);
  if (!row.length)
    return path.length ? (
      <span
        className={`slot ${at >= 0 ? "on" : ""}`}
        onClick={(ev) => {
          ev.stopPropagation();
          e?.place({ path, at: 0 });
        }}
      />
    ) : at >= 0 ? (
      <Caret />
    ) : null;
  return (
    <>
      {row.map((p, i) => (
        <Fragment key={i}>
          {at == i && <Caret />}
          <span className="pc" onClick={click(e, path, i)}>
            <One p={p} e={e} path={[...path, i]} />
          </span>
        </Fragment>
      ))}
      {at == row.length && <Caret />}
    </>
  );
}
function One({ p, e, path }: { p: Piece; e?: Editing; path: Path }) {
  const F = (row: Row, ...k: Path) => <Formula row={row} e={e} path={[...path, ...k]} />;
  if (p == " ") return <>&nbsp;</>;
  if (typeof p == "string") return p.length > 1 ? <>{p}&thinsp;</> : "=+−×÷<>≤≥≈≠±→⇒⇔·".includes(p) ? <span style={{ margin: "0 .18em" }}><Glyph c={p} /></span> : <Glyph c={p} />; // prettier-ignore
  if (p.k == "m") return <span className="m">{F(p.a, "a")}</span>;
  if (p.k == "frac")
    return (
      <span className="frac">
        <span>{F(p.a, "a")}</span>
        <Bar />
        <span>{F(p.b, "b")}</span>
      </span>
    );
  if (p.k == "root")
    return (
      <span className="root">
        {p.n && <sup>{F(p.n, "n")}</sup>}
        <svg viewBox="0 0 20 40" preserveAspectRatio="none">
          <path d="M1 24L6 21L12 38L20 1" />
        </svg>
        <span>{F(p.a, "a")}</span>
      </span>
    );
  if (p.k == "sup") return <sup>{F(p.a, "a")}</sup>;
  if (p.k == "sub") return <sub>{F(p.a, "a")}</sub>;
  if (p.k == "vec")
    return (
      <span style={{ position: "relative" }}>
        {F(p.a, "a")}
        <svg
          viewBox="0 0 20 6"
          preserveAspectRatio="none"
          style={{ position: "absolute", left: 0, top: "-.12em", width: "100%", height: 6, fill: "none", stroke: "currentColor", strokeWidth: 1.5 }}
        >
          <path d="M1 4H18M14 1l4 3-4 2" />
        </svg>
      </span>
    );
  if (p.k == "brk")
    return (
      <Brackets l={p.l} r={p.r}>
        {F(p.a, "a")}
      </Brackets>
    );
  if (p.k == "big")
    return p.s == "∫" ? (
      <span className="bigop">
        <svg viewBox="0 0 20 60" preserveAspectRatio="none">
          <path d="M19 5Q14-2 11 9L8 50Q6 62 1 55" />
        </svg>
        <span className="lim">
          <span>{F(p.hi, "hi")}</span>
          <span>{F(p.lo, "lo")}</span>
        </span>
      </span>
    ) : (
      <span className="sum">
        <span>{F(p.hi, "hi")}</span>
        <b>{p.s}</b>
        <span>{F(p.lo, "lo")}</span>
      </span>
    );
  const table = (
    <span className="mx" style={{ gridTemplateColumns: `repeat(${p.rows[0].length},auto)` }}>
      {p.rows.map((r, i) => r.map((c, j) => <span key={`${i},${j}`}>{F(c, "rows", i, j)}</span>))}
    </span>
  );
  return p.k == "cases" ? (
    <Brackets l="{" r="">
      {table}
    </Brackets>
  ) : (
    <Brackets l={p.l} r={p.r}>
      {table}
    </Brackets>
  );
}

/** A text with formulas in it. Lines break only between words. */
export function Words({ row, e }: { row: Row; e?: Editing }) {
  const at = here(e, []);
  const words: { from: number; row: Row }[] = [];
  row.forEach((p, i) => {
    if (p == "\n") words.push({ from: i, row: [p] });
    else if (!i || row[i - 1] == " " || row[i - 1] == "\n") words.push({ from: i, row: [p] });
    else words.at(-1)!.row.push(p);
  });
  return (
    <>
      {words.map(({ from, row }) => (
        <span className={row[0] == "\n" ? "" : "wd"} key={from}>
          {row.map((p, k) => (
            <Fragment key={k}>
              {at == from + k && <Caret />}
              {p == "\n" ? (
                <br />
              ) : (
                <span className="pc" onClick={click(e, [], from + k)} style={p == " " ? { whiteSpace: "pre-wrap" } : undefined}>
                  {typeof p == "string" ? p : <One p={p} e={e} path={[from + k]} />}
                </span>
              )}
            </Fragment>
          ))}
        </span>
      ))}
      {at == row.length && <Caret />}
    </>
  );
}
