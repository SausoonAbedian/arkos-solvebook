import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Btn, Entry, Icon, Menu, Plate } from "../look/ui";
import { COLORS } from "./Figure";
import { angle, dist, isRect, lines, loop, mid, nearlyRect, show, sizes, steep, straighten, type Fig, type Item, type P } from "./geo";
import {
  NONE,
  SQUARE,
  add,
  addPoint,
  aimed,
  allLines,
  anglesAt,
  anglesBetween,
  apart,
  areaRound,
  areaSize,
  areas,
  area,
  around,
  attach,
  bisect,
  canJoin,
  corners,
  drag,
  ends,
  erase,
  fillOf,
  fit,
  free,
  get,
  heldAt,
  hold,
  joined,
  kindOf,
  letters,
  lineOf,
  lineWith,
  linesAt,
  makeLine,
  makeShape,
  markAngle,
  markOf,
  marksAt,
  marksBetween,
  mover,
  nameOf,
  note,
  noteOf,
  numbers,
  partName,
  pointsOn,
  relabel,
  relabelAll,
  release,
  sameArea,
  separate,
  setAngle,
  setFill,
  setMarks,
  setSays,
  setSaysBetween,
  says,
  saysBetween,
  setLength,
  setSlope,
  setSpan,
  setTo,
  shapeOf,
  slope,
  span,
  squareSize,
  turners,
  type Area,
  type Part,
  type Pick,
} from "./parts";

/** A number that counts once it is typed: with Enter, or when one leaves the field. */
export function NumberField({
  v,
  set,
  label,
  say = show,
  off,
}: {
  v: number | null;
  set: (v: number) => void;
  label: string;
  say?: (v: number) => string;
  off?: boolean;
}) {
  return (
    <WordField
      v={v == null ? "" : say(v)}
      label={label}
      number
      off={off}
      set={(t) => {
        const n = Number(t.replace(",", ".").replace("−", "-"));
        if (t.trim() && Number.isFinite(n)) set(n);
      }}
    />
  );
}
function WordField({
  v,
  set,
  label,
  number,
  off,
  focus,
}: {
  v: string;
  set: (v: string) => void;
  label: string;
  number?: boolean;
  off?: boolean;
  focus?: boolean;
}) {
  const [t, setT] = useState(v),
    typed = useRef(false);
  useEffect(() => {
    setT(v);
    typed.current = false;
  }, [v]);
  const done = () => {
    // with Enter it is done, and leaving the field doesn't do it again
    if (!typed.current) return;
    typed.current = false;
    if (t != v) set(t);
    // what was not taken doesn't stay there as if it was
    setT(v);
  };
  return (
    <input
      inputMode={number ? "decimal" : undefined}
      aria-label={label}
      value={t}
      disabled={off}
      autoFocus={focus}
      onChange={(e) => ((typed.current = true), setT(e.target.value))}
      onBlur={done}
      // Esc leaves the field as it was: what was typed is not taken
      onKeyDown={(e) => (e.key == "Enter" ? done() : e.key == "Escape" && ((typed.current = false), setT(v)))}
    />
  );
}
/** The small pictures of a choice: a line with its marks, dashed, or thick. */
const G = (h: ReactNode) => (
  <svg viewBox="0 0 24 16" aria-hidden="true">
    {h}
  </svg>
);
const N4 = [0, 1, 2, 3],
  row = (n: number, d: (x: number) => string) =>
    G([<path key="l" d="M1 8H23" />, ...Array.from({ length: n }, (_, i) => <path key={i} d={d(i - (n - 1) / 2)} />)]),
  TICKS = N4.map((n) => row(n, (x) => `M${12 + x * 4} 3V13`)),
  ARROWS = N4.map((n) => row(n, (x) => `M${10 + x * 5} 4l4 4-4 4`)),
  DASH = [row(0, String), G(<path d="M1 8H23" strokeDasharray="4 4" />)],
  THICK = [1.4, 2.6, 4, 5.6].map((w) => G(<path d="M2 8H22" strokeWidth={w} />)),
  SHADE = ["", "M9 13L17 5M6 10L13 3M12 14L18 8"].map((d) => G(<path d={`M6 2H18V14H6z${d}`} />));
type How = "rot" | "trans" | "enl";
const HOW: Record<How, [name: string, first: string[], fields: [unit: string, label: string][]]> = {
  rot: ["Rotate", ["30"], [["°", "Angle, against the clock"]]],
  trans: ["Move", ["2", "0"], [["cm →", "To the right"], ["cm ↑", "Up"]]], // prettier-ignore
  enl: ["Enlarge", ["2"], [["×", "How many times as large"]]],
};
/** How far it is turned, moved or enlarged: typed, then done with the button or with Enter. */
function HowFar({ t, go }: { t: How; go: (a: number, b: number) => void }) {
  const [name, first, fields] = HOW[t],
    [v, setV] = useState(first),
    n = v.map((x) => Number(x.replace(",", ".").replace("−", "-"))),
    ok = v.every((x, i) => x.trim() && Number.isFinite(n[i])) && (t != "enl" || n[0] > 0);
  return (
    <form
      className="howfar"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        go(n[0], n[1] ?? 0);
        // the keyboard goes back to the figure: Ctrl + Z then takes this back, and not what was typed
        (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      {fields.map(([unit, label], i) => (
        <label className="field" key={label}>
          <input value={v[i]} aria-label={label} title={label} onChange={(e) => setV(v.with(i, e.target.value))} />
          <span className="dim">{unit}</span>
        </label>
      ))}
      <Btn c="quiet" disabled={!ok}>
        {name}
      </Btn>
    </form>
  );
}
/** Something that can be done: its sign, its name, what it does, and how its button looks. */
type Act = [i: string, t: string, f: () => void, c: string] | false | null | undefined | 0 | "";

/** What is chosen in the figure: what it belongs to, what is in it, its sizes, and what can be done with it. A right click shows the same things to do in a menu. */
export function GeoPanel({
  fig,
  edit,
  at,
  pick,
  setHint,
  maker,
  squares,
  setSquares,
  zoom,
  setZoom,
  about,
  aboutName,
  mark,
  transform,
  setTool,
  menu,
  setMenu,
}: {
  fig: Fig;
  edit: (f: (g: Fig) => void, live?: boolean | string) => boolean;
  at: Pick;
  pick: (k: Pick) => void;
  setHint: (k: Pick | null) => void;
  /** Who makes a problem sees all sizes; a learner has to ask for them. */
  maker?: boolean;
  squares: boolean;
  setSquares: (on: boolean) => void;
  /** How large the paper is shown: the same as at the lower left. */
  zoom: number;
  setZoom: (z: number) => void;
  /** What else there is to read, and what it is called. */
  about?: ReactNode;
  aboutName: string;
  /** Colors, thickness, dashes, shade and groups of what is chosen. */
  mark: (what: string, v?: number) => void;
  transform: (what: string, a: number, b: number) => void;
  setTool: (t: string) => void;
  /** Where the menu of a right click is open, in the window and in the figure. */
  menu: { x: number; y: number; p: P } | null;
  setMenu: (m: null) => void;
}) {
  const [how, setHow] = useState<How | "">(""),
    placed = useRef<HTMLDivElement>(null),
    turnBox = useRef<HTMLDetailsElement>(null);
  // asked for in the menu, the field for how far is seen in the panel, ready to be typed in
  useEffect(() => {
    const box = turnBox.current;
    if (!how || !box) return;
    box.open = true;
    box.querySelector(".howfar")?.scrollIntoView({ block: "nearest" });
    box.querySelector("input")?.select();
  }, [how]);
  // the menu opens where one clicked, as far as the window has room for it; it never stays behind when the figure is left
  useLayoutEffect(() => {
    const m = placed.current;
    if (!m || !menu) return;
    const r = m.getBoundingClientRect(),
      z = r.width / m.offsetWidth || 1;
    m.style.left = Math.max(8, Math.min(menu.x, innerWidth - r.width - 8)) / z + "px";
    m.style.top = Math.max(8, Math.min(menu.y, innerHeight - r.height - 8)) / z + "px";
  });
  useEffect(() => () => setMenu(null), [setMenu]);
  const [asked, setAsked] = useState(false),
    sized = maker || asked,
    { part } = at,
    ids = aimed(at),
    chosen = ids.map((i) => get(fig, i)).filter((s) => s != null),
    one = chosen.length == 1 ? chosen[0] : null,
    whole = at.sel.length == 1 ? get(fig, at.sel[0]) : undefined,
    n = (...l: (number | null)[]) => letters(fig, l),
    where = (i: number) => get(fig, i)!.p[0],
    change = (f: (g: Fig) => void) => edit((g) => (f(g), fit(g))),
    // who types a size works with sizes: it is not hidden again
    typed = (f: (g: Fig) => void) => (setAsked(true), change(f));
  const [across, high] = span(fig);
  // the light in the figure goes with the name one pointed at
  useEffect(() => () => (setHint(null), setHow("")), [at, setHint]);

  /** A name that chooses what it names. It is drawn in place, not as a part of its own: a part made anew at every drawing would be taken away below the pointer before a click is done. */
  const name = (k: Pick, children: ReactNode, key?: string) => (
    <button
      key={key}
      className="nm"
      onPointerEnter={() => setHint(k)}
      onPointerLeave={() => setHint(null)}
      onFocus={() => setHint(k)}
      onBlur={() => setHint(null)}
      onClick={() => pick(k)}
    >
      {children}
    </button>
  );
  const list = (t: string, l: { k: Pick; n: string }[]) =>
    l.length > 0 && (
      <div className="nms" key={t}>
        <h6>{t}</h6>
        <div>{l.map((x) => name(x.k, x.n, x.n + x.k.sel + "." + x.k.part + x.k.out + (x.k.area ? x.k.area.at + "/" + x.k.area.arc : "")))}</div>
      </div>
    ); // prettier-ignore
  const field = (t: string, h: ReactNode, unit = "", wide = false, more?: ReactNode) => (
    <label className={`val ${wide ? "wide" : ""}`} key={t + ids + part}>
      <span>{t}</span>
      <span className="field">
        {h}
        {unit && <i>{unit}</i>}
        {more}
      </span>
    </label>
  );
  /** The lock beside a size: closed, the size stays whatever else is moved. */
  const lock = (at: number[], k: "len" | "ang", v: number, what: string) => {
    const on = heldAt(fig, at);
    return (
      <button
        type="button"
        className="lk"
        aria-pressed={!!on}
        title={on ? `${what} stays as it is. Click to let it change` : `Keep ${what} as it is`}
        aria-label={on ? `${what} stays as it is. Click to let it change` : `Keep ${what} as it is`}
        onClick={(e) => (e.preventDefault(), edit((g) => (on ? release(g, heldAt(g, at)!) : hold(g, { k, at, v }))))}
      >
        <Icon k={on ? "lock" : "lock-open"} />
      </button>
    );
  };
  const only = (t: string, v: string) => (
    <div className="val" key={t}>
      <span>{t}</span>
      <b>{v}</b>
    </div>
  );
  const act = (i: string, t: string, f: () => void, c = "quiet"): Act => [i, t, f, c],
    btn = (a: Act) =>
      a && (
        <Btn key={a[1]} c={a[3]} i={a[0]} onClick={a[2]}>
          {a[1]}
        </Btn>
      ),
    entry = (a: Act) =>
      a && (
        <Entry key={a[1]} i={a[0]} className={a[3].includes("del") ? "del" : ""} onClick={() => (a[2](), setMenu(null))}>
          {a[1]}
        </Entry>
      );
  const colors = (on: (i: number) => boolean, set: (i: number) => void) => (
    <div className="val opts" key="Color" role="group" aria-label="Color">
      <span>Color</span>
      <span className="swatches">
        {COLORS.map((c, i) => (
          <button key={i} className={on(i) ? "on" : ""} aria-label={`Color ${i + 1}`} aria-pressed={on(i)} style={{ background: c || "#2b62dc" }} onClick={() => set(i)} />
        ))}
      </span>
    </div>
  ); // prettier-ignore
  /** One of a few: how many marks, which kind of line. */
  const opts = (t: string, l: ReactNode[], on: number | null, set: (n: number) => void, say: (n: number) => string) => (
    <div className="val opts" key={t} role="group" aria-label={t}>
      <span>{t}</span>
      <span className="o">
        {l.map((h, n) => (
          <button key={n} title={say(n)} aria-label={say(n)} aria-pressed={n == on} onClick={() => set(n)}>
            {h}
          </button>
        ))}
      </span>
    </div>
  );
  const point = (i: number) => ({ k: { sel: [i], part: [] }, n: n(i) }),
    mine = (p: Part, of = at.sel) => ({ k: { sel: of, part: p }, n: (p.length == 3 ? "∠" : "") + n(...p) }),
    lineAt = ({ s, e }: { s: Item; e: [number, number] }) => ({
      k: s.t == "poly" ? { sel: [s.id], part: e } : { sel: [s.id], part: [] },
      n: n(...e),
    });

  /** The two sides of an angle to choose from, the inner and the outer one. Pointing at one shows it in the figure. */
  const sides = (k: Pick) => {
    const [a, v, b] = k.part.map(where),
      inner = angle(v, a, b);
    return (
      <div className="inout" key="io" role="group" aria-label="Which side of the angle">
        {([false, true] as const).map((o) => (
          <button key={String(o)} aria-pressed={k == at && !!at.out == o} onClick={() => pick({ ...k, out: o || undefined })} onPointerEnter={() => setHint({ ...k, out: o })} onPointerLeave={() => setHint(null)}>
            {o ? "Outer" : "Inner"}
            {sized && <b>{show(o ? 360 - inner : inner)}°</b>}
          </button>
        ))}
      </div>
    ); // prettier-ignore
  };
  /** Lines that are joined end to end are one shape: two of them are an angle. */
  const shapeName = (l: number[]) => {
    const [x, more] = anglesBetween(fig, { sel: l, part: [] });
    return x && !more && l.length == 2 ? `Angle ${n(...x)}` : `${l.length} joined lines`;
  };
  const chain = !part.length && chosen.length > 0 ? joined(fig, chosen[0].id) : [],
    // all of it is chosen, or one line of it
    shape = chain.length > 1 && chain.length == chosen.length && chosen.every((s) => chain.includes(s.id)),
    of = chain.length > 1 && chosen.length == 1 ? chain : null;
  /** What is shown or not, each on its own. */
  const shows = (t: string, l: [name: string, on: boolean, set: (on: boolean) => void][]) => (
    <div className="val opts" key={t} role="group" aria-label={t}>
      <span>{t}</span>
      <span className="o words">
        {l.map(([name, on, set]) => (
          <button key={name} aria-pressed={on} onClick={() => set(!on)}>
            {name}
          </button>
        ))}
      </span>
    </div>
  );
  /** The mark of one side of an angle, and its size written at it. */
  const angleRow = (t: string, k: Part, out: boolean) => {
    const m = markOf(fig, k, out);
    return shows(t, [
      ["mark", !!m, (on) => edit((g) => markAngle(g, k, out, on ? "ang" : null))],
      ["size", says(m, "deg"), (on) => edit((g) => markAngle(g, k, out, "ang", on))],
    ]);
  };
  let title = "Nothing is chosen",
    lists: ReactNode[] = [],
    values: ReactNode[] = [],
    acts: Act[] = [],
    // what it belongs to: the menu leads there, from a point to its lines, and from a line to its shape
    ups: { k: Pick; n: string }[] = [],
    bin = "";
  /** The size, slope and words of a line, a side or a section. */
  const lineValues = (a: number, b: number, s: Item | null) => {
    const off = !mover(fig, a, b),
      [p, q] = [where(a), where(b)],
      m = slope(p, q),
      bend = s?.bend ? sizes(s)[0] : null,
      // a perpendicular or a parallel that was constructed stays one
      turns = heldAt(fig, [a, b], true);
    values.push(
      field("Letters", <WordField label="Letters" v={n(a, b)} set={(t) => edit((g) => relabelAll(g, [a, b], t))} />),
      field("Length", <NumberField label="Length" off={off} v={sized ? (bend?.v ?? dist(p, q)) : null} set={(v) => v > 0 && v < 100 && typed((g) => (setLength(g, a, b, bend ? (dist(p, q) * v) / bend.v : v), !bend && hold(g, { k: "len", at: [a, b], v })))} />, "cm", false, !bend && lock([a, b], "len", dist(p, q), n(a, b))),
      !bend && field("Slope", <NumberField label="Slope" off={off} say={steep} v={sized ? m : null} set={(v) => Math.abs(v) <= 1000 && change((g) => setSlope(g, a, b, v))} />, sized && m == null ? "upright" : ""),
      turns && shows("Stays", [[turns.k == "tang" ? `touching the circle around ${n(turns.at[0])}` : turns.k == "bis" ? `halving ∠${n(turns.at[0], turns.at[2], turns.at[1])}` : `${turns.k == "perp" ? "at 90°" : "parallel"} to ${n(turns.at[0], turns.at[1])}`, true, () => edit((g) => release(g, heldAt(g, [a, b], true)!))]]),
      field("Words", <WordField label="Words beside it" v={(s ? s.n : noteOf(fig, a, b)?.n) ?? ""} set={(t) => edit((g) => (s ? void (get(g, s.id)!.n = t.trim() || undefined) : note(g, a, b, t.trim())))} />, "", true),
    ); // prettier-ignore
  };
  const area0 = at.area,
    shade = area0 && fillOf(fig, area0);
  if (area0) {
    // a closed area between lines: it has sides and corners, but no lines of its own
    const p = area0.at.map(where);
    title = `${area0.arc ? "Area" : p.length == 3 ? "Triangle" : isRect(p) ? "Rectangle" : "Area"} ${n(...area0.at)}`;
    lists = [
      // a straight side is a part of its line; one that is an arc leads to its circle or bent line
      list("Sides", area0.at.flatMap((a, i) => { const b = area0.at[(i + 1) % area0.at.length], way = area0.arc?.[i], l = way ? null : lineWith(fig, a, b); return way ? [{ k: { sel: [Math.abs(way)], part: [] }, n: `⌒${n(a, b)}` }] : l ? [{ k: { sel: [l.s.id], part: [a, b] }, n: n(a, b) }] : []; })),
      list("Points", area0.at.map(point)),
    ]; // prettier-ignore
    if (sized) values = [only("Perimeter", `${show(areaRound(fig, area0))} cm`), only("Area", `${show(areaSize(fig, area0))} cm²`)];
  } else if (part.length == 3) {
    const [a, v, b] = part,
      inner = angle(where(v), where(a), where(b)),
      size = at.out ? 360 - inner : inner,
      mark = markOf(fig, part, at.out),
      side = (x: number) => {
        const l = lineWith(fig, v, x);
        return l && { k: l.s.t == "poly" ? { sel: [l.s.id], part: l.e } : { sel: [l.s.id], part: [] }, n: n(...l.e) };
      };
    title = `Angle ${n(a, v, b)}`;
    lists = [
      list("Point", [point(v)]),
      list(
        "Its two lines",
        [side(a), side(b)].filter((x) => x != null),
      ),
    ];
    ups = [side(a), side(b)].filter((x) => x != null);
    values = [
      sides(at),
      field("Size", <NumberField label="Size" off={!turners(fig, part)} v={sized ? size : null} set={(x) => { const w = at.out ? 360 - x : x; if (w > 0 && w < 180) typed((g) => (setAngle(g, part, w), hold(g, { k: "ang", at: part, v: w }))); }} />, "°", false, lock(part, "ang", inner, `∠${n(a, v, b)}`)),
      mark && mark.t != "right" && field("Words", <WordField label="Words at it" v={mark.n ?? ""} set={(t) => edit((g) => void (get(g, mark.id)!.n = t.trim() || undefined))} />, "", true),
    ]; // prettier-ignore
    acts = [
      // whether it is one is not told unasked
      !at.out &&
        mark?.t != "right" &&
        (!sized || Math.abs(inner - 90) < 0.01) &&
        act("right", "Mark it as a right angle", () => edit((g) => markAngle(g, part, false, "right"))),
    ];
  } else if (part.length == 2) {
    const [a, b] = part,
      l = lineWith(fig, a, b);
    title = `${whole?.t == "poly" && l?.e.every((i) => part.includes(i)) ? "Side" : "Section"} ${n(a, b)}`;
    lists = [
      list("Points", part.map(point)),
      list("Angles", [...new Set(part)].flatMap((v) => anglesAt(fig, v).filter((x) => x[0] == (v == a ? b : a) || x[2] == (v == a ? b : a) || (l && (l.e.includes(x[0]) || l.e.includes(x[2])))).map((x) => mine(x, [v])))),
    ]; // prettier-ignore
    lineValues(a, b, null);
    bin = `Delete ${title.toLowerCase().replace(n(a, b).toLowerCase(), n(a, b))}`;
  } else if (!chosen.length) {
    title = "The whole figure";
    if (fig.items.length || fig.inst.length) bin = "Clear the figure";
    // the areas that lines cut out, without those that are a shape anyway
    const cut = [...areas(fig), ...fig.items.filter((s) => s.t == "poly" && s.bare).map((s): Area => ({ at: s.at as number[], arc: s.arc }))].filter((l, i, all) => !shapeOf(fig, l) && all.findIndex((x) => sameArea(x, l)) == i); // prettier-ignore
    lists = [
      list("Shapes", fig.items.filter((s) => !s.bare && s.t != "pt" && s.t != "seg" && s.t != "vec" && s.t != "ang" && s.t != "right").map((s) => ({ k: { sel: [s.id], part: [] }, n: nameOf(fig, s) }))),
      list("Areas between lines", cut.map((l) => ({ k: { sel: [], part: [], area: l }, n: n(...l.at) }))),
      // every line and every angle, also the sides and corners of shapes; the angles where lines only cross are found at their point
      list("Lines", [...allLines(fig).map(lineAt), ...fig.items.filter((s) => s.bend && !s.bare).map((s) => ({ k: { sel: [s.id], part: [] }, n: n(...ends(s)) }))]),
      list("Angles", fig.items.filter((s) => s.t == "pt" && !s.hide).flatMap((s) => anglesAt(fig, s.id).map((x) => mine(x, [s.id])))),
      list("Points", fig.items.filter((s) => s.t == "pt").map((s) => point(s.id))),
    ]; // prettier-ignore
    if (!fig.items.length) lists = [<p className="dim sml" key="e">Two points make a line, two lines that share a point make an angle, and lines that close up make a shape.</p>]; // prettier-ignore
  } else if (one?.t == "pt") {
    const i = one.id,
      through = allLines(fig).filter((l) => pointsOn(fig, l.s, l.side).includes(i)),
      on = one.on && get(fig, one.on[0]);
    title = `Point ${one.n}`;
    const its = [...through.map(lineAt), ...fig.items.filter((s) => s.bend && !s.bare && s.at?.includes(i)).map((s) => ({ k: { sel: [s.id], part: [] }, n: n(...ends(s)) }))]; // prettier-ignore
    ups = its;
    lists = [
      list("Its lines", its),
      list("Its angles", anglesAt(fig, i).map((x) => mine(x, [i]))),
      list("Together with another point", fig.items.filter((s) => s.t == "pt" && s.id != i).map((s) => ({ k: { sel: [i, s.id], part: [] }, n: s.n ?? "" }))),
    ]; // prettier-ignore
    values = [field("Letter", <WordField label="Letter" v={one.n ?? ""} set={(t) => edit((g) => relabel(g, i, t))} />)];
    if (fig.o) {
      const [x, y] = [one.p[0][0] - fig.o[0], fig.o[1] - one.p[0][1]],
        to = (u: number, v: number) => u >= 0 && v >= 0 && u <= 100 && v <= 100 && change((g) => drag(g, i, [g.o![0] + u, g.o![1] - v]));
      values.push(
        field("x", <NumberField label="x" say={steep} off={!free(fig, i)} v={sized ? x : null} set={(v) => to(v, y)} />),
        field("y", <NumberField label="y" say={steep} off={!free(fig, i)} v={sized ? y : null} set={(v) => to(x, v)} />),
      );
    }
    const held = fig.items.filter((s) => !s.bare && s.t != "right" && s.at?.includes(i));
    acts = [
      held.length > (one.on || one.x ? 0 : 1) && act("unplug", on && held.length == 1 ? `Take it off ${nameOf(fig, on).replace(/^./, (c) => c.toLowerCase())}` : "Separate the lines here", () => change((g) => separate(g, i))),
    ]; // prettier-ignore
    if (!(one.x && one.auto)) bin = held.length ? `Delete point ${one.n} and its lines` : `Delete point ${one.n}`;
  } else if (one && (one.t == "seg" || one.t == "vec")) {
    const e = ends(one),
      on = pointsOn(fig, one);
    title = nameOf(fig, one);
    lists = [
      list("Points", on.map(point)),
      list("Sections", on.length > 2 ? on.slice(1).map((b, i) => mine([on[i], b])) : []),
      list("Angles", one.bend ? [] : on.flatMap((v) => anglesAt(fig, v).filter((x) => e.includes(x[0]) || e.includes(x[2])).map((x) => mine(x, [v])))),
    ]; // prettier-ignore
    lineValues(...e, one);
    acts = [one.bend && act("seg", "Make it straight", () => edit((g) => void delete get(g, one.id)!.bend))];
    bin = `Delete ${title.replace(/^./, (c) => c.toLowerCase())}`;
  } else if (one) {
    title = nameOf(fig, one);
    bin = `Delete ${kindOf(one).toLowerCase()}`;
    if (one.t == "poly") {
      const at2 = one.at as number[];
      lists = [
        list("Sides", lines(one).map((_, i) => mine(ends(one, i)))),
        list("Angles", corners(fig, one).map((x) => mine(x))),
        list("Points", at2.map((i) => mine([i]))),
      ]; // prettier-ignore
      values = [field("Letters", <WordField label="Letters" v={n(...at2)} set={(t) => edit((g) => relabelAll(g, at2, t))} />, "", true)];
      if (sized)
        values.push(only("Perimeter", `${show(lines(one).reduce((v, l) => v + dist(...l), 0))} cm`), only("Area", `${show(area(one.p))} cm²`));
      acts = [
        nearlyRect(one.p) && act("rect", "Straighten to rectangle", () => edit((g) => setTo(g, get(g, one.id)!, straighten(one.p)))),
        act("seg", "Take it apart into lines", () => edit((g) => void apart(g, one.id))),
      ];
    } else if (one.at) lists = [list("Center", [mine([one.at[0]!])])];
    if (one.t == "lab")
      values = [
        field("Words", <WordField label="Words" focus={!one.n} v={one.n ?? ""} set={(t) => edit((g) => void (get(g, one.id)!.n = t))} />, "", true),
      ];
    for (const z of sizes(one))
      values.push(field(z.n, <NumberField label={z.n} v={sized ? z.v : null} set={(v) => v > 0 && v < (z.unit == "°" ? 360 : 100) && change((g) => { const s = get(g, one.id)!; setTo(g, s, sizes(s).find((x) => x.n == z.n)!.set(v)); })} />, z.unit)); // prettier-ignore
  } else {
    const pts = chosen.every((s) => s.t == "pt") ? ids : [],
      ring = chosen.every((s) => s.t == "seg") ? loop(chosen) : null,
      called = (l: number) => (l == 3 ? "triangle" : "shape");
    title = pts.length
      ? `Points ${pts.map((i) => n(i)).join(", ")}`
      : shape || (chosen.length == 2 && anglesBetween(fig, at).length == 1)
        ? shapeName(ids)
        : `${chosen.length} things are chosen`;
    if (pts.length == 2) {
      const [a, b] = pts,
        l = lineWith(fig, a, b);
      if (l) lists = [list("The line between them", [l.e.every((i) => pts.includes(i)) ? lineAt(l) : { k: { sel: [l.s.id], part: pts }, n: n(a, b) }])];
      else acts.push(act("seg", `Make line ${n(a, b)}`, () => { let id = 0; edit((g) => void (id = makeLine(g, a, b))); pick({ sel: [id], part: [] }); }, "go")); // prettier-ignore
      for (const [x, y] of [[a, b], [b, a]]) if (canJoin(fig, x, y)) acts.push(act("arrow-right", `Move ${n(x)} to ${n(y)}`, () => (change((g) => attach(g, x, y)), pick({ sel: [y], part: [] })))); // prettier-ignore
    } else if (pts.length > 2 && pts.length <= 26) {
      const l = around(fig, pts);
      acts = [act(l.length == 3 ? "tri" : "poly", `Make ${called(l.length)} ${n(...l)}`, () => { let id = 0; edit((g) => void (id = makeShape(g, l))); pick({ sel: [id], part: [] }); }, "go")]; // prettier-ignore
    } else if (ring) {
      const l = ring.map((p) => chosen.flatMap((s) => s.at!.map((i) => i!)).find((i) => dist(where(i), p) < 1e-4)!),
        t = l.length == 3 ? "triangle" : isRect(ring) ? "rectangle" : "shape";
      acts = [act(l.length == 3 ? "tri" : isRect(ring) ? "rect" : "poly", `Make ${t} ${n(...l)}`, () => { let id = 0; edit((g) => void (id = makeShape(g, l))); pick({ sel: [id], part: [] }); }, "go")]; // prettier-ignore
    } else {
      // two lines that end in the same point are an angle: both of its sides are there to choose; where they cross there are four
      const l = anglesBetween(fig, at);
      lists = [
        l.length == 1 ? (
          <div key="between">
            <h6>The angle between them</h6>
            {sides({ sel: [l[0][1]], part: l[0] })}
          </div>
        ) : (
          list(
            "The angles between them",
            l.map((x) => mine(x, [x[1]])),
          )
        ),
      ];
    }
    // the lines of a shape can each be chosen here, for what belongs to one line alone: its marks, its name, its bend
    if (shape) lists.unshift(list("Its lines", chosen.map((s) => ({ k: { sel: [s.id], part: [] }, n: n(...ends(s)) })))); // prettier-ignore
    bin = pts.length
      ? `Delete ${pts.length} points and their lines`
      : shape
        ? `Delete ${title.replace(/^./, (c) => c.toLowerCase())}`
        : `Delete these ${chosen.length}`;
  }
  const up = whole && part.length > 0;

  /* ----- marks, constructions and transformations: the same in this panel and in the menu of a right click ----- */
  const same = (l: number[]) => (l.every((v) => v == l[0]) ? l[0] : null),
    // of an angle it is its mark that has a look; a side or a section has none of its own
    looks = part.length == 3 ? [markOf(fig, part, at.out)].filter((s) => s != null) : part.length == 2 ? [] : chosen,
    drawn = looks.filter((s) => s.t != "pt" && s.t != "lab" && s.t != "right" && !s.bare),
    closed = looks.filter((s) => ["poly", "circ", "ell", "sect"].includes(s.t)),
    between = marksAt(fig, at),
    line = lineOf(fig, at),
    written = linesAt(fig, at),
    dots = chosen.length > 0 && part.length < 2 && chosen.every((s) => s.t == "pt") ? chosen : [],
    [corner, more] = anglesBetween(fig, at);
  const rows = [
    written.length > 0 &&
      shows(
        "Show",
        (["name", "len", "slope"] as const).map((w) => [
          w == "len" ? "length" : w,
          written.every((e) => saysBetween(fig, e, w)),
          (on) => edit((g) => written.forEach((e) => setSaysBetween(g, e, w, on))),
        ]),
      ),
    dots.length > 0 &&
      shows("Show", [
        ["letter", dots.every((s) => !s.hide), (on) => edit((g) => dots.forEach((s) => void (get(g, s.id)!.hide = on ? undefined : true)))],
        // where a point is, is counted from zero: the numbers come with it
        ["position", !!fig.o && dots.every((s) => says(s, "xy")), (on) => edit((g) => (on && numbers(g, true), dots.forEach((s) => setSays(g, get(g, s.id)!, "xy", on))))],
      ]),
    part.length == 3 && angleRow("Show", part, !!at.out),
    ...(corner && !more ? [angleRow("Inner", corner, false), angleRow("Outer", corner, true)] : []),
    ...(["tick", "arrow"] as const).map(
      (what) =>
        between.length > 0 &&
        opts(
          what == "tick" ? "Equal" : "Parallel",
          what == "tick" ? TICKS : ARROWS,
          same(between.map((e) => marksBetween(fig, e, what))),
          (n) => edit((g) => between.forEach((e) => setMarks(g, e, what, n))),
          (n) => (n ? `${n} ${what == "tick" ? "mark" : "arrow"}${n > 1 ? "s" : ""}: ${what == "tick" ? "as long as others with as many" : "parallel to others with as many"}` : `No ${what == "tick" ? "marks" : "arrows"}`), // prettier-ignore
        ),
    ),
    drawn.length > 0 && opts("Line", DASH, same(drawn.map((s) => (s.dash ? 1 : 0))), (n) => mark("dash", n), (n) => (n ? "Dashed" : "Solid")),
    drawn.length > 0 && opts("Thickness", THICK, same(drawn.map((s) => (s.w ?? 1) - 1)), (n) => mark("w", n + 1), (n) => ["Thin", "Medium", "Thick", "Very thick"][n]),
    closed.length > 0 && opts("Shade", SHADE, same(closed.map((s) => (s.shade ? 1 : 0))), (n) => mark("shade", n), (n) => (n ? "Shaded" : "Not shaded")),
    looks.length > 0 && colors((i) => looks.some((s) => (s.c ?? 0) == i), (i) => mark("c", i)),
    // an area has only its shade, and a color makes it shaded
    area0 && opts("Shade", SHADE, shade ? 1 : 0, (n) => edit((g) => setFill(g, area0, { shade: !!n })), (n) => (n ? "Shaded" : "Not shaded")),
    area0 && colors((i) => !!shade && (shade.c ?? 0) == i, (i) => edit((g) => setFill(g, area0, { shade: true, c: i }))),
  ].filter(Boolean); // prettier-ignore
  const builds: Act[] = [
    line && act("mid", "Mark the midpoint", () => edit((g) => void addPoint(g, mid(...line)))),
    line && act("perp", "Perpendicular through…", () => setTool("c:perp")),
    line && act("parl", "Parallel through…", () => setTool("c:parl")),
    part.length == 3 && act("bis", "Draw the bisector", () => change((g) => bisect(g, part, at.out))),
    one?.t == "circ" && !part.length && act("tang", "Tangent through…", () => setTool("c:tang")),
  ].filter(Boolean); // prettier-ignore
  const turning = (t: How) => act(t, `${HOW[t][0]}${t == "trans" ? " by" : ""}…`, () => setHow(how == t && !menu ? "" : t)),
    turns: Act[] = !part.length && chosen.some((s) => s.t != "pt" && s.t != "lab")
      ? [turning("rot"), act("refl", "Reflect in a line…", () => setTool("t:refl")), turning("trans"), turning("enl")]
      : []; // prettier-ignore
  /** A new point or label where one clicked on the empty paper. */
  const here = (t: string) => {
    let id = 0;
    edit((g) => void (id = add(g, t, menu!.p, menu!.p)));
    pick({ sel: [id], part: [] });
  };
  const others = acts.filter(Boolean),
    // with nothing chosen it is everything that goes: the paper is empty again, and one step back brings it all back
    wipe = !chosen.length && !part.length && !area0,
    bins = [bin && act("trash-2", bin, () => (edit((g) => (wipe ? void ((g.items = []), (g.inst = [])) : erase(g, at.sel, part, at.out))), pick(part.length == 3 ? at : up ? { sel: at.sel, part: [] } : NONE)), "quiet del")].filter(Boolean), // prettier-ignore
    kind = whole && (whole.t != "poly" ? "seg" : whole.p.length == 3 ? "tri" : isRect(whole.p) ? "rect" : "poly"),
    groups = [
      rows,
      others.map(entry),
      builds.map(entry),
      turns.map(entry),
      wipe && [entry(act("pt", "Point here", () => here("pt"))), entry(act("lab", "Label here", () => here("lab")))],
      bins.map(entry),
    ].filter((l) => l && l.length > 0);
  const fold = (t: string, i: string, h: ReactNode) => (
    <details className="what can" key={t} ref={t == "Transform" ? turnBox : undefined}>
      <summary>
        <Icon k={i} />
        {t}
        <Icon k="chevron-down" />
      </summary>
      <div className={t == "Marks" ? "vals" : "does"}>{h}</div>
    </details>
  );
  return (
    <>
      <Plate>{title}</Plate>
      <div className="aib gpan">
        {about && (
          <details className="what">
            <summary>
              {aboutName}
              <Icon k="chevron-down" />
            </summary>
            <div>{about}</div>
          </details>
        )}
        {(at.sel.length > 0 || part.length > 0 || area0) && (
          <nav className="path" aria-label="What it belongs to">
            {name(NONE, "Figure")}
            {of && (
              <>
                <Icon k="chevron-right" />
                {name({ sel: of, part: [] }, shapeName(of))}
              </>
            )}
            {up && (
              <>
                <Icon k="chevron-right" />
                {name({ sel: at.sel, part: [] }, nameOf(fig, whole))}
              </>
            )}
            <Icon k="chevron-right" />
            <b>{part.length == 1 ? partName(fig, part) : title}</b>
          </nav>
        )}
        <div className="gsc">
          {/* clearing the whole figure stands above its long lists, where it is found at once */}
          {wipe && bins.length > 0 && <div className="does">{bins.map(btn)}</div>}
          {values.some(Boolean) && <div className="vals">{values}</div>}
          {!sized && (chosen.length > 0 || area0) && one?.t != "lab" && (
            <div className="does">{btn(act("eye", "Show sizes", () => setAsked(true)))}</div>
          )}
          {lists}
          {others.length > 0 && <div className="does">{others.map(btn)}</div>}
          {rows.length > 0 && fold("Marks", "g-marks", rows)}
          {builds.length > 0 && fold("Construct", "g-construct", builds.map(btn))}
          {turns.length > 0 &&
            fold(
              "Transform",
              "g-transform",
              <>
                {turns.map((a) => (
                  <Fragment key={a ? a[1] : ""}>
                    {btn(a)}
                    {a && how && how == a[0] && <HowFar t={how} go={(x, y) => transform(how, x, y)} />}
                  </Fragment>
                ))}
              </>,
            )}
          {!wipe && bins.length > 0 && <div className="does">{bins.map(btn)}</div>}
        </div>
        <details className="what can gridf">
          <summary>
            <Icon k="sq" />
            Grid
            <Icon k="chevron-down" />
          </summary>
          <div className="grid3">
            {(
              [
                ["Squares", squares, () => setSquares(!squares)],
                ["Snap to the grid", fig.snap ?? squares, () => edit((g) => void (g.snap = !(fig.snap ?? squares)))],
                ["Numbers for x and y", !!fig.o, () => edit((g) => numbers(g, !fig.o))],
              ] as [string, boolean, () => void][]
            ).map(([t, on, f]) => (
              <label key={t}>
                <input type="checkbox" checked={on} onChange={f} />
                {t}
              </label>
            ))}
            {field("Squares across", <NumberField v={across} label="How many squares across" set={(v) => edit((g) => setSpan(g, [v, high]))} />)}
            {field("Squares up", <NumberField v={high} label="How many squares up" set={(v) => edit((g) => setSpan(g, [across, v]))} />)}
            {field(
              "Size of a square",
              <NumberField
                v={fig.u ?? 1}
                say={(v) => String(v)}
                label={`Size of a square in centimeters, from ${SQUARE[0]} to ${SQUARE[1]}`}
                set={(v) => edit((g) => squareSize(g, v))}
              />,
              "cm",
            )}
            {field(
              "Zoom",
              <NumberField
                v={Math.round(zoom * 100)}
                label="Zoom in percent, from 50 to 200"
                set={(v) => setZoom(Math.min(2, Math.max(0.5, Math.round(v) / 100)))}
              />,
              "%",
            )}
          </div>
        </details>
      </div>
      {menu &&
        createPortal(
          <div className="cxw" ref={placed} onContextMenu={(e) => e.preventDefault()}>
            <Menu c="cx" close={() => setMenu(null)}>
              <h5>{title}</h5>
              {ups.map((x) => (
                <Entry key={x.n} i="seg" className="up" onClick={() => pick(x.k)}>
                  {x.k.part.length ? "Side" : "Line"} {x.n}
                  <Icon k="chevron-right" />
                </Entry>
              ))}
              {of && (
                <Entry i="ang" className="up" onClick={() => pick({ sel: of, part: [] })}>
                  {shapeName(of)}
                  <Icon k="chevron-right" />
                </Entry>
              )}
              {up && whole.t != "pt" && (
                <Entry i={kind || undefined} className="up" onClick={() => pick({ sel: at.sel, part: [] })}>
                  {nameOf(fig, whole)}
                  <Icon k="chevron-right" />
                </Entry>
              )}
              {groups.map((l, i) => (
                <Fragment key={i}>
                  {i > 0 && <hr />}
                  {l}
                </Fragment>
              ))}
            </Menu>
          </div>,
          document.body,
        )}
    </>
  );
}
