import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { K, n3 } from "../look/art.js";
import { Icon } from "../look/ui";
import { Axes, Instrument, Shape, gridAt, outline } from "./Figure";
import { NumberField } from "./GeoPanel";
import {
  angle,
  arcOf,
  away,
  bent,
  buttonsAt,
  crossing,
  depth,
  dist,
  foot,
  lines,
  mid,
  middle,
  onPaper,
  reach,
  reflected,
  same,
  shape,
  show,
  snap,
  straight,
  turn,
  within,
  written,
  type Fig,
  type Inst,
  type Item,
  type P,
} from "./geo";
import {
  NONE,
  add,
  addPoint,
  aimed,
  angleAt,
  anglesBetween,
  bisect,
  border,
  drag as dragTo,
  drop,
  fit,
  framed,
  get,
  inRoom,
  inside as within1,
  joined,
  lift,
  lineOf,
  partAt,
  pickOf,
  place,
  pointsOn,
  rimOf,
  sameArea,
  tangentsFrom,
  through,
  tied,
  type Area,
  type Pick,
} from "./parts";

type Drag =
  | { k: "new"; a: P; b: P }
  | { k: "point"; id: number; was: Fig }
  | { k: "move"; from: P; ids: number[]; was: Fig; part?: Pick; area?: Area }
  | { k: "handle"; id: number; i: number }
  | { k: "frame"; from: P; had: number[] }
  | { k: "bend"; id: number }
  | { k: "inst"; id: number; from: P; was: Inst }
  | { k: "turn"; id: number; from: number; was: Inst };
const HOW: Record<string, string> = {
  "c:mid": "Click a line: its midpoint is marked.",
  "c:bis": "Click inside an angle: the line that halves it is drawn.",
  "c:perp": "Click the point the perpendicular goes through. It stays perpendicular.",
  "c:parl": "Click the point the parallel goes through. It stays parallel.",
  "c:tang": "Click a point on the circle or outside of it.",
  "t:refl": "Click the line that is the mirror.",
  "m:ruler": "Click a line to see how long it is.",
  "m:prot": "Click two lines that meet to see the angle.",
};
const DRAWS = ["pt", "seg", "circ", "rect", "tri", "poly", "reg", "para", "trap", "ell", "arc", "sect", "vec", "ang", "lab"];
/** The edges of an instrument along which one can draw, where it lies on the figure. */
function edges(i: Inst): [P, P][] {
  const l: Record<string, [P, P][]> = {
    ruler: [[[0, 0], [13, 0]]],
    prot: [[[-4.9, 0], [4.9, 0]]],
    sq45: [[[0, 0], [6.8, 0]], [[0, 0], [0, -6.8]], [[6.8, 0], [0, -6.8]]],
    sq30: [[[0, 0], [9.6, 0]], [[0, 0], [0, -5.543]], [[9.6, 0], [0, -5.543]]],
  }; // prettier-ignore
  return (l[i.k] ?? []).map((e) => e.map((p) => turn([p[0] + i.x, p[1] + i.y], [i.x, i.y], -i.r)) as [P, P]);
}

/** How wide the light behind a chosen line is: a thin rim around the line itself. */
const THIN = 0.18;
/** Half as wide as the words of a label, without its round ends. */
const wide = (s: Item) => Math.max(0, (s.n ?? "").length * 0.105 - 0.15);

export type GeoState = { tool: string; setTool: (t: string) => void; at: Pick; pick: (k: Pick) => void };
/** Where a right click was: in the window, and in the figure. */
export type GeoMenu = { x: number; y: number; p: P };
/** The figure one works on, on a paper of its own. edit changes it as one thing that can be undone; with live it goes on with the change before. */
export function GeoEditor({
  fig: own,
  edit: change,
  tool,
  setTool,
  at: now,
  pick,
  menu,
  hint,
  squares,
  snaps,
  zoom,
  stuck,
}: {
  fig: Fig;
  edit: (f: (g: Fig) => void, live?: boolean | string) => boolean;
  /** Opens the menu of what was chosen with a right click. */
  menu: (m: GeoMenu) => void;
  /** What one points at in the panel. */
  hint: Pick | null;
  squares?: boolean;
  /** Is it drawn to the corners of the squares? */
  snaps?: boolean;
  /** How large the figure is shown. */
  zoom: number;
  /** Why the last change was not done: a size that stays was in its way. */
  stuck?: string;
} & GeoState) {
  const svg = useRef<SVGSVGElement>(null),
    drag = useRef<Drag | null>(null),
    begun = useRef(false),
    lifted = useRef<number[]>([]),
    [ghost, setGhost] = useState<Item | null>(null),
    [frame, setFrame] = useState<[P, P] | null>(null),
    [word, setWord] = useState<{ p: P; word: string } | null>(null),
    [picks, setPicks] = useState<{ id: number; line?: [P, P]; p: P }[]>([]),
    [value, setValue] = useState<{ p: P; t: string } | null>(null),
    [held, setHeld] = useState<number | null>(null),
    [room, setRoom] = useState<P>([0, 0]),
    u = own.u ?? 1,
    // at 100% the figure is as large as on the sheet, or smaller if the paper has no room for that; zoomed in, the paper scrolls
    base = room[0] ? Math.min(1, Math.max(0.2, Math.min(room[0] / (own.w * u * K), room[1] / (own.h * u * K)))) : 1,
    size = zoom * base,
    // one can draw wherever there is paper, not only where the figure is so far; with numbers it ends where they end
    [wide1, high1] = own.o ? [own.w, own.h] : [0, 1].map((k) => Math.max([own.w, own.h][k], Math.floor(room[k] / (base * u * K)))),
    fig = useMemo(() => ({ ...own, w: wide1, h: high1 }), [own, wide1, high1]),
    edit: typeof change = (f, live) => change((g) => inRoom(g, [wide1, high1], f), live),
    sel = aimed(now),
    between = anglesBetween(fig, now),
    // the figure is counted in squares; on the paper everything has its size in centimeters
    page = useMemo(() => onPaper(fig), [fig]),
    lay1 = (p: P): P => [p[0] * u, p[1] * u],
    count = (p: P) => p.map((v) => (Math.abs(v / u - Math.round(v / u)) < 1e-9 ? Math.round(v / u) : v / u)) as P;
  useLayoutEffect(() => {
    const paper = svg.current!.closest<HTMLElement>(".paper"),
      wide = svg.current!.closest<HTMLElement>(".geoed");
    if (!paper || !wide) return;
    const fit = () =>
      setRoom((was) => (was[0] == wide.clientWidth && was[1] == paper.clientHeight - 64 ? was : [wide.clientWidth, paper.clientHeight - 64]));
    fit();
    const o = new ResizeObserver(fit);
    o.observe(paper);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    setPicks([]);
    setValue(null);
  }, [tool]);
  // an instrument that was just put here shows what it can do
  const lay = useRef(fig.items.length ? fig.inst.length : 0);
  useEffect(() => {
    if (fig.inst.length > lay.current) setHeld(fig.inst.at(-1)!.id);
    lay.current = fig.inst.length;
  }, [fig.inst]);

  const at = (e: { clientX: number; clientY: number }): P => {
    // of the box around it: the drawing itself has room for letters outside of it
    const r = svg.current!.parentElement!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * fig.w, ((e.clientY - r.top) / r.height) * fig.h];
  };
  // with numbers there is only what is right of zero and above it
  const inside = (p: P): P => [Math.min(fig.w, Math.max(fig.o?.[0] ?? 0, p[0])), Math.min(fig.o?.[1] ?? fig.h, Math.max(0, p[1]))];
  /** The pointer is drawn to what is near; Alt turns that off for the moment. It is never hidden: a small word names it. */
  const drawn = (e: PointerEvent, except: number[] = [], from?: P): P => {
    const p = inside(at(e));
    if (e.altKey) {
      setWord(null);
      return p;
    }
    const s = snap(page, lay1(p), except, from && lay1(from), snaps && tool != "lab" && u);
    if (s && !["", "level", "90°"].includes(s.word)) {
      setWord(s);
      return count(s.p);
    }
    for (const i of fig.inst)
      for (const [a, b] of edges(i)) {
        const f = foot(p, a, b);
        if (dist(f, p) * u < 0.45) {
          setWord({ p: lay1(f), word: "along the edge" });
          return f;
        }
      }
    setWord(s);
    return s ? count(s.p) : p;
  };
  const near = (p: P): Item | null => {
    const l = page.items
      // a note between two points and the shade of an area have no lines of their own to take
      .filter((s) => !(s.bare && (s.t == "seg" || s.t == "poly")))
      .map((s) => ({ s: get(fig, s.id)!, d: away(s, lay1(p)) }))
      .sort((a, b) => a.d - b.d);
    const small = l.find((x) => x.s.t == "pt" && x.d < 0.25);
    return small?.s ?? l.find((x) => x.s.t != "pt" && x.d < 0.28)?.s ?? null;
  };
  /** The side of a shape that is nearest: its number, or -1 for a round one. */
  const sideAt = (s: Item, p: P) => {
    const l = lines(s).map((x) => dist(p, foot(p, ...x)));
    return l.indexOf(Math.min(...l));
  };
  const lineAt = (s: Item, p: P): [P, P] | undefined => lines(s)[sideAt(s, p)];
  /** Everything in the same group is chosen together. */
  /** Lines that are joined end to end are chosen together: they are one shape. */
  const whole = (s: Item) => joined(fig, s.id);
  const put = (g: Fig, x: Omit<Item, "id">) => void g.items.push({ ...x, id: g.next++ });

  /** Tools that take what is already drawn: measuring, and what the menu of a line, a circle or a shape begins. */
  function use(p: P, snapped: P) {
    const s = near(p),
      line = s && lineAt(s, p),
      first = picks[0];
    if (tool == "m:ruler" && s && line && straight(s)) {
      const l = partAt(fig, s, p).map((i) => get(fig, i)!.p[0]) as [P, P];
      return setValue({ p: [mid(...l)[0], mid(...l)[1] + 0.55 / u], t: `${show(dist(...l))} cm` });
    }
    if (tool == "m:ruler") return setValue(line ? { p: [mid(...line)[0], mid(...line)[1] + 0.55 / u], t: `${show(dist(...line))} cm` } : null);
    if (tool == "t:refl") {
      // beside every line the tool stays, for another try
      if (line && sel.length) (edit((g) => (place(g, sel, (q) => reflected(q, line), line), fit(g))), setTool("sel"));
      return;
    }
    // of a shape it is the side below the pointer, and of a line with points on it the section
    const take = () =>
      s && straight(s) && pick(s.t == "poly" || pointsOn(fig, s).length > 2 ? { sel: [s.id], part: partAt(fig, s, p) } : { sel: [s.id], part: [] });
    if (tool == "c:mid") {
      if (!s || !straight(s)) return;
      const [a, b] = partAt(fig, s, p).map((i) => get(fig, i)!.p[0]);
      edit((g) => void addPoint(g, mid(a, b)));
      return setTool("sel");
    }
    if (tool == "c:bis") {
      const k = angleAt(fig, p, 2 / u);
      if (!k) return;
      edit((g) => bisect(g, k));
      return setTool("sel");
    }
    if (tool == "c:perp" || tool == "c:parl") {
      // first the line, then the point it goes through; from the menu of a line the line is chosen already
      if (!lineOf(fig, now)) return void take();
      edit((g) => through(g, now, tool == "c:perp" ? "perp" : "parl", snapped));
      return setTool("sel");
    }
    if (tool == "c:tang") {
      const c = one && get(fig, one.id);
      if (c?.t != "circ") return void (s?.t == "circ" && pick({ sel: [s.id], part: [] }));
      edit((g) => tangentsFrom(g, c.id, snapped));
      return setTool("sel");
    }
    // an angle is measured between two lines that are clicked one after the other
    if (!first) {
      if (s && line) setPicks([{ id: s.id, line, p }]);
      return;
    }
    if (line) {
      const [a, b] = first.line!,
        [c, d] = line,
        v = crossing([a, b], [c, d], false);
      if (!v || dist(v, foot(v, a, b)) > 0.05 || dist(v, foot(v, c, d)) > 0.05) return setPicks([]);
      // of a line that goes on beyond the corner, the end counts that is nearer to the click
      const end = (x: P, y: P, q: P) => (same(x, v) ? y : same(y, v) ? x : dist(x, q) < dist(y, q) ? x : y),
        [m, n] = [end(a, b, first.p), end(c, d, p)],
        // between the two lines, a little away from the corner
        on = (q: P): P => [v[0] + (q[0] - v[0]) / dist(q, v), v[1] + (q[1] - v[1]) / dist(q, v)],
        h = mid(on(m), on(n)),
        k = dist(h, v) || 1;
      setValue({ p: [v[0] + ((h[0] - v[0]) / k) * (1.5 / u), v[1] + ((h[1] - v[1]) / k) * (1.5 / u)], t: `${show(angle(v, m, n))}°` });
    }
    setPicks([]);
  }
  /** A right click, or a long press of a finger: what is below it is chosen, and its menu opens. */
  function ask(e: { clientX: number; clientY: number; preventDefault: () => void }) {
    e.preventDefault();
    drag.current = null;
    setGhost(null);
    setTool("sel");
    const p = inside(at(e)),
      s = near(p),
      // inside the area that is chosen it stays that one; otherwise near a corner it is the angle, and further in the area
      inner = s ? NONE : within1(fig, p),
      corner = s || (inner.area && now.area && sameArea(inner.area, now.area)) ? null : angleAt(fig, p, 2 / u),
      it = s ? pickOf(fig, s.id) : NONE;
    pick(
      !s
        ? corner
          ? { sel: [corner[1]], part: corner }
          : inner
        : // one of several that are chosen stands for all of them
          sel.length > 1 && sel.includes(s.id) && !now.part.length
          ? now
          : // of a shape it is the side below the pointer, and of a line with points on it the section
            !it.part.length && straight(s) && (s.t == "poly" || pointsOn(fig, s).length > 2)
            ? { sel: [s.id], part: partAt(fig, s, p) }
            : it.part.length
              ? it
              : // of joined lines it is the one line: its menu leads to the whole
                { sel: [s.id], part: [] },
    );
    menu({ x: e.clientX, y: e.clientY, p });
  }

  function down(e: PointerEvent) {
    if (e.button) return;
    const p = inside(at(e));
    setHeld(null);
    begun.current = false;
    if (DRAWS.includes(tool)) {
      const a = drawn(e);
      drag.current = { k: "new", a, b: a };
      svg.current!.setPointerCapture(e.pointerId);
      return;
    }
    if (tool != "sel") return use(p, drawn(e));
    const s = near(p);
    if (!s) {
      // inside a closed area it is that area, or the shape that it is
      const it = e.shiftKey ? NONE : within1(fig, p),
        // lines that alone are around an area are moved with it; any other area that is pulled comes out as a shape of its own
        rim = it.area && rimOf(fig, it.area);
      if (!e.shiftKey) pick(it);
      setValue(null);
      svg.current!.setPointerCapture(e.pointerId);
      // on empty paper a frame is drawn: what lies in it is chosen, with Shift in addition to what was
      if (it.sel.length || it.area)
        drag.current = { k: "move", from: p, ids: rim || it.sel, was: structuredClone(fig), area: rim ? undefined : it.area };
      else drag.current = { k: "frame", from: p, had: e.shiftKey ? sel : [] };
      return;
    }
    svg.current!.setPointerCapture(e.pointerId);
    const ids = whole(s),
      was = structuredClone(fig);
    // with Shift it is one thing more or less, also one line of a shape
    if (e.shiftKey) return pick({ sel: sel.includes(s.id) ? sel.filter((x) => x != s.id) : [...sel, s.id], part: [] });
    if (s.t == "pt") {
      if (sel.length > 1 && sel.includes(s.id)) return void (drag.current = { k: "move", from: p, ids: sel, was });
      // of a shape that is chosen it is one of its points
      const of = now.sel.length == 1 && get(fig, now.sel[0]);
      pick(of && of.t != "pt" && of.at?.includes(s.id) ? { sel: now.sel, part: [s.id] } : { sel: [s.id], part: [] });
      drag.current = { k: "point", id: s.id, was };
      return;
    }
    const it = pickOf(fig, s.id);
    if (it.part.length) return pick(it);
    // the first click takes the whole, a second one the side or section below the pointer; of joined lines it takes the one line, and one more the whole again
    const again = now.sel.length == 1 && now.sel[0] == s.id,
      all = !now.part.length && ids.length > 1 && sel.length == ids.length && ids.every((i) => sel.includes(i)),
      side = straight(s) ? partAt(fig, s, p) : null,
      part = side && (s.t == "poly" || pointsOn(fig, s).length > 2) ? { sel: [s.id], part: side } : undefined,
      next = all ? { sel: [s.id], part: [] } : again ? (part ?? (ids.length > 1 ? { sel: ids, part: [] } : undefined)) : undefined,
      // from one line of a shape, a click on another line of it takes that one
      take = !now.part.length && sel.length == 1 && sel[0] != s.id && ids.includes(sel[0]) ? [s.id] : ids;
    if (!again && !sel.includes(s.id)) pick({ sel: take, part: [] });
    drag.current = { k: "move", from: p, ids: sel.includes(s.id) ? sel : take, was, part: next };
  }
  const live = (f: (g: Fig) => void) => {
    begun.current = edit(f, begun.current) || begun.current;
  };
  function move(e: PointerEvent) {
    const d = drag.current;
    if (!d) {
      if (DRAWS.includes(tool) || tool.startsWith("c:")) drawn(e);
      return;
    }
    if (d.k == "new") {
      d.b = drawn(e, [], d.a);
      if (dist(d.a, d.b) * u > 0.2) setGhost({ id: -1, ...shape(tool, d.a, d.b) });
    } else if (d.k == "point") {
      const q = get(d.was, d.id)!,
        raw = at(e);
      if (!begun.current && dist(raw, q.p[0]) * u < 0.12) return;
      // what a point follows from can't be pulled by it
      if (q.x) return setWord({ p: lay1(q.p[0]), word: "a crossing: move its lines" });
      const lines = d.was.items.filter((s) => s.t == "seg" && !s.bare && s.at!.includes(d.id)),
        end =
          lines.length == 1
            ? get(
                d.was,
                lines[0].at!.find((i) => i != d.id)!,
              )?.p[0]
            : undefined,
        to = q.on && !e.altKey ? inside(raw) : drawn(e, tied(d.was, d.id), end);
      live((g) => {
        Object.assign(g, structuredClone(d.was));
        dragTo(g, d.id, to, e.altKey);
      });
    } else if (d.k == "move") {
      const p = at(e),
        by: P = [p[0] - d.from[0], p[1] - d.from[1]];
      if (!begun.current && Math.hypot(...by) * u < 0.12) return;
      const own = d.area
          ? [{ id: 0, t: "poly" as const, p: d.area.at.map((i) => get(d.was, i)!.p[0]) }]
          : d.was.items.filter((s) => d.ids.includes(s.id)),
        all = own.filter((s) => s.t != "lab").flatMap((s) => s.p),
        q = all.find((x) => same(x, x.map(Math.round) as P)) ?? all[0],
        // what lies on a corner of the squares comes to lie on another one
        to = within(
          fig.o ? { w: fig.w, h: fig.o[1] } : fig,
          own,
          snaps && !e.altKey && q ? [Math.round(q[0] + by[0]) - q[0], Math.round(q[1] + by[1]) - q[1]] : by,
        );
      live((g) => {
        Object.assign(g, structuredClone(d.was));
        // an area that hasn't left its place yet is not taken out: two shapes would lie on each other
        if (d.area && !to[0] && !to[1]) return;
        place(g, d.area ? (lifted.current = lift(g, d.area)) : d.ids, (x) => [x[0] + to[0], x[1] + to[1]]);
      });
    } else if (d.k == "frame") {
      const to = inside(at(e));
      setFrame([d.from, to]);
      pick({ sel: [...new Set([...d.had, ...framed(fig, d.from, to)])], part: [] });
    } else if (d.k == "handle") {
      const p = drawn(e, [d.id], get(fig, d.id)!.p[0]);
      live((g) => {
        const s = get(g, d.id)!;
        s.p = s.p.with(d.i, p);
      });
    } else if (d.k == "bend") {
      const me = fig.items.find((s) => s.id == d.id)!,
        long = dist(me.p[0], me.p[1]),
        by = bent(me, inside(at(e))),
        near = (v: number) => !e.altKey && Math.abs(Math.abs(by) - v) * long * u < 0.2,
        // to straight and to half a circle it is drawn; otherwise it is bent by tenths of a centimeter, with squares by halves
        step = snaps ? 2 : 10,
        bend = near(0) ? 0 : near(0.5) ? Math.sign(by) / 2 : e.altKey ? by : Math.round(by * long * step) / step / long;
      setWord(near(0) || near(0.5) ? { p: lay1(middle({ ...me, bend })), word: bend ? "half a circle" : "straight" } : null);
      live((g) => (g.items = g.items.map((s) => (s.id == d.id ? { ...s, bend: bend || undefined } : s))));
    } else if (d.k == "inst") {
      const p = at(e),
        // a part of it always stays on the figure, so that it can be taken again; of a compass it is the needle
        needle = d.was.open != null,
        all = needle ? [[d.was.x, d.was.y] as P] : reach(d.was),
        least = needle ? 0 : 1,
        [x, y] = [0, 1].map((k) => {
          const l = all.map((q) => q[k]);
          return Math.min([fig.w, fig.h][k] - least - Math.min(...l), Math.max(least - Math.max(...l), p[k] - d.from[k]));
        });
      live((g) => (g.inst = g.inst.map((i) => (i.id == d.id ? { ...i, x: d.was.x + x, y: d.was.y + y } : i))));
    } else {
      const p = at(e),
        a = (Math.atan2(p[1] - d.was.y, p[0] - d.was.x) * 180) / Math.PI;
      let r = d.was.r + a - d.from;
      if (!e.altKey && Math.abs(r - Math.round(r / 45) * 45) < 1.5) r = Math.round(r / 45) * 45;
      live((g) => (g.inst = g.inst.map((i) => (i.id == d.id ? { ...i, r } : i))));
    }
  }
  /** The system took the pointer away: what was begun is dropped. */
  const cancel = () => {
    if (drag.current?.k == "new") drag.current = null;
    up();
  };
  function up() {
    const d = drag.current;
    drag.current = null;
    setGhost(null);
    setFrame(null);
    setWord(null);
    // let go on another point it becomes that one, and on a line it stays there
    if (d?.k == "point" && begun.current) {
      let id = d.id;
      edit((g) => void (id = drop(g, d.id)), true);
      if (id != d.id) pick({ sel: [id], part: [] });
      return;
    }
    // what was pulled out of an area is the shape that is chosen now
    if (d?.k == "move" && d.area && begun.current && lifted.current.every((i) => get(fig, i))) return pick({ sel: lifted.current, part: [] });
    if (d?.k == "move" && !begun.current && d.part) return pick(d.part.part.every((i) => now.part.includes(i)) ? { ...d.part, part: [] } : d.part);
    if (d?.k != "new") return;
    const plain = dist(d.a, d.b) * u < 0.2,
      round = ["circ", "arc", "sect"].includes(tool),
      b: P = plain
        ? inside([d.a[0] + Math.round((round ? 2 : 4) / u), d.a[1] + (round || ["seg", "vec", "ang"].includes(tool) ? 0 : Math.round(3 / u))])
        : d.b;
    if (dist(d.a, b) < 0.1 && !["pt", "lab"].includes(tool)) return;
    let id = 0;
    edit((g) => void (id = add(g, tool, d.a, b)));
    made.current = id;
    // lines and points come in rows, so their tool stays
    if (tool != "seg" && tool != "pt") setTool("sel");
  }
  // what was drawn is chosen once the figure has it
  const made = useRef<number | null>(null);
  useEffect(() => {
    if (made.current == null) return;
    pick(pickOf(fig, made.current));
    made.current = null;
  });
  const lay2 = (k: string, p: P) => {
    let id = 0;
    edit((g) => g.inst.push({ id: (id = g.next++), k, x: p[0], y: p[1], r: 0, ...(k == "comp" || k == "div" ? { open: 3 } : {}) }));
    setHeld(id);
    setTool("sel");
  };
  const onInst = (e: PointerEvent, i: Inst) => {
    e.stopPropagation();
    setHeld(i.id);
    begun.current = false;
    const p = at(e),
      turning = (e.target as Element).closest(".turn");
    drag.current = turning
      ? { k: "turn", id: i.id, from: (Math.atan2(p[1] - i.y, p[0] - i.x) * 180) / Math.PI, was: i }
      : { k: "inst", id: i.id, from: p, was: i };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const chosen = page.items.filter((s) => sel.includes(s.id)),
    one = chosen.length == 1 && !now.part.length ? chosen[0] : null,
    inst = fig.inst.find((i) => i.id == held);
  /** The light behind what is chosen, or what one points at in the panel. */
  const light = (k: Pick, key: string) => {
    const l: [string, number][] = [],
      of = k.part.map((i) => get(page, i)?.p[0]).filter((p) => p != null);
    if (k.area) l.push([outline({ id: 0, t: "poly", p: border(fig, k.area).map(lay1) }), THIN]);
    else if (k.part.length > 1 && of.length == k.part.length) {
      const [a, v, b] = of;
      if (of.length == 2) l.push([`M${a}L${v}`, THIN]);
      else l.push([outline(arcOf({ id: 0, t: "ang", bare: true, p: k.out ? [v, b, a] : [v, a, b] })), THIN]);
    } else
      for (const s of page.items.filter((x) => aimed(k).includes(x.id)))
        l.push([outline(s) || (s.t == "lab" ? `M${s.p[0][0] - wide(s)} ${s.p[0][1]}h${2 * wide(s) + 0.01}` : `M${s.p[0]}h.01`), s.t == "pt" ? 0.4 : s.t == "lab" ? 0.62 : THIN + 0.055 * ((s.w ?? 1) - 1)]); // prettier-ignore
    return l.map(([d, w], i) => (
      <path key={key + i} d={d} fill="none" stroke="#22e06b" strokeOpacity=".35" strokeWidth={w} strokeLinecap="round" pointerEvents="none" />
    ));
  };
  return (
    <div className={`geoed ${squares ? "squares" : ""}`}>
      <div
        className="geo live"
        onDragStart={(e) => e.preventDefault()}
        style={
          {
            width: n3(page.w * K),
            height: n3(page.h * K),
            zoom: size,
            "--u": u,
            "--gw": `${n3(1 / size)}px`,
            ...gridAt(page.o, 0, 0, page.h),
          } as CSSProperties
        }
        onDragOver={(e) => e.dataTransfer.types.includes("instrument") && e.preventDefault()}
        onDrop={(e) => {
          const k = e.dataTransfer.getData("instrument");
          if (k) lay2(k, at(e));
        }}
      >
        <svg
          ref={svg}
          viewBox={`0 0 ${page.w} ${page.h}`}
          width={n3(page.w * K)}
          height={n3(page.h * K)}
          style={{ cursor: tool == "sel" ? "default" : "crosshair" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onContextMenu={ask}
        >
          <rect width={page.w} height={page.h} fill="transparent" />
          {page.o && <Axes o={page.o} to={[page.w - 0.3, 0.3]} u={u} />}
          {light(now, "at")}
          {/* two chosen lines that end in the same point show their angle */}
          {between.length == 1 && light({ sel: [between[0][1]], part: between[0] }, "between")}
          {picks.flatMap((q) => light({ sel: [q.id], part: [] }, "q" + q.id))}
          {hint && light(hint, "hint")}
          {/* the points that are not seen in the finished figure are pale here, so that one can take them */}
          <g opacity=".45" pointerEvents="none">
            {page.items.flatMap((s) => {
              if (s.t != "pt" || !s.hide) return [];
              const [l] = written({ ...s, hide: false }, page.items);
              return (
                <g key={s.id}>
                  <circle cx={s.p[0][0]} cy={s.p[0][1]} r=".09" fill="#9cc9b0" />
                  {l && (
                    <text x={n3(l.at[0])} y={n3(l.at[1] + 0.14)} fontFamily="Oxanium" fontSize=".4" fill="#9cc9b0" textAnchor="middle">
                      {l.n}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
          {page.items.map((s) => (
            <Shape key={s.id} s={s} all={page.items} />
          ))}
          {page.items.map(
            (s) => s.t == "pt" && s.auto && !s.hide && <circle key={"d" + s.id} cx={s.p[0][0]} cy={s.p[0][1]} r=".09" fill="var(--ink,#fff)" />,
          )}
          {ghost && <Shape s={{ ...ghost, p: ghost.p.map(lay1) }} />}
          {frame && (
            <rect
              x={n3(Math.min(frame[0][0], frame[1][0]) * u)}
              y={n3(Math.min(frame[0][1], frame[1][1]) * u)}
              width={n3(Math.abs(frame[1][0] - frame[0][0]) * u)}
              height={n3(Math.abs(frame[1][1] - frame[0][1]) * u)}
              fill="#2b62dc"
              fillOpacity=".06"
              stroke="#2b62dc"
              strokeWidth=".04"
              strokeDasharray=".16 .12"
              pointerEvents="none"
            />
          )}
          {tool == "sel" &&
            one &&
            // what hangs on points is pulled by them; only round shapes and curves have places of their own
            !["pt", "lab"].includes(one.t) &&
            one.p.map(
              (p, i) =>
                one.at?.[i] == null && (
                  <rect
                    key={i}
                    x={n3(p[0] - 0.13)}
                    y={n3(p[1] - 0.13)}
                    width=".26"
                    height=".26"
                    rx=".04"
                    fill="#fff"
                    stroke="#0f9d45"
                    strokeWidth=".05"
                    style={{ cursor: "grab" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      begun.current = false;
                      drag.current = { k: "handle", id: one.id, i };
                      svg.current!.setPointerCapture(e.pointerId);
                    }}
                  />
                ),
            )}
          {tool == "sel" && one?.t == "seg" && dist(one.p[0], one.p[1]) > 0.8 && pointsOn(page, one).length == 2 && (
            <rect
              x={n3(middle(one)[0] - 0.15)}
              y={n3(middle(one)[1] - 0.15)}
              width=".3"
              height=".3"
              rx=".15"
              fill="#fff"
              stroke="#0f9d45"
              strokeWidth=".05"
              style={{ cursor: "grab" }}
              onPointerDown={(e) => {
                e.stopPropagation();
                begun.current = false;
                drag.current = { k: "bend", id: one.id };
                svg.current!.setPointerCapture(e.pointerId);
              }}
            >
              <title>{one.bend ? "Pull to bend it, or to make it straight" : "Pull to bend the line"}</title>
            </rect>
          )}
          {word && (
            <g pointerEvents="none">
              <circle cx={word.p[0]} cy={word.p[1]} r=".5" fill="#22e06b" fillOpacity=".2" />
              <circle cx={word.p[0]} cy={word.p[1]} r=".1" fill="#fff" />
            </g>
          )}
        </svg>
        {fig.inst.map((i, n) => (
          <Instrument
            key={i.id}
            i={page.inst[n]}
            u={u}
            onPointerDown={(e) => onInst(e, i)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={cancel}
            pointerEvents={tool == "sel" ? undefined : "none"}
          />
        ))}
        {word?.word && (
          <span className="snapw" style={{ left: n3((word.p[0] + 0.5) * K), top: n3((word.p[1] - 1) * K), pointerEvents: "none" }}>
            {word.word}
          </span>
        )}
        {value && (
          <div className="meas" style={{ left: n3(value.p[0] * u * K), top: n3((value.p[1] * u - 0.05) * K) }}>
            {value.t}
            <button
              title="Keep it on the sheet"
              aria-label="Keep it on the sheet"
              onClick={() => (edit((g) => put(g, { t: "lab", p: [value.p], n: value.t })), setValue(null))}
            >
              <Icon k="pin" />
            </button>
          </div>
        )}
        {inst && (
          <div
            className="bubble"
            style={{
              left: n3(Math.min(page.w - (inst.open == null ? 5 : 8), Math.max(0.2, buttonsAt(inst, fig.h, 1.2 / u)[0] * u)) * K),
              top: n3((buttonsAt(inst, fig.h, 1.2 / u)[1] * u + 0.12) * K),
            }}
          >
            {inst.open != null && (
              <>
                <label className="field" style={{ height: 30, width: 86, padding: "0 8px" }}>
                  <NumberField
                    v={inst.open}
                    label="How far it is open"
                    set={(v) => edit((g) => (g.inst = g.inst.map((i) => (i.id == inst.id ? { ...i, open: Math.min(14, Math.max(0.2, v)) } : i))))}
                  />
                  <span className="dim">cm</span>
                </label>
                <button
                  className="hot"
                  onClick={() =>
                    edit((g) => {
                      const o: P = [inst.x, inst.y],
                        to = turn([o[0] + inst.open!, o[1]], o, -inst.r);
                      if (inst.k == "comp") put(g, { t: "circ", p: [o, to] });
                      else addPoint(g, to);
                      // the whole circle has its place on the figure
                      g.h = Math.max(g.h, Math.ceil(depth(g)));
                    })
                  }
                >
                  <Icon k={inst.k == "comp" ? "circ" : "pt"} />
                  {inst.k == "comp" ? "Full circle" : "Mark the point"}
                </button>
              </>
            )}
            {inst.k == "curve" && (
              <button
                className="hot"
                onClick={() =>
                  edit((g) =>
                    put(g, {
                      t: "curve",
                      p: (
                        [
                          [0, 1.6],
                          [3, 0.4],
                          [6.5, 1.8],
                          [9.5, 0.6],
                          [12, 1.5],
                        ] as P[]
                      ).map((p) => turn([p[0] + inst.x, p[1] + inst.y], [inst.x, inst.y], -inst.r)),
                    }),
                  )
                }
              >
                {" "}
                {/* prettier-ignore */}
                <Icon k="pencil" />
                Draw along it
              </button>
            )}
            <button onClick={() => (edit((g) => (g.inst = g.inst.filter((i) => i.id != inst.id))), setHeld(null))}>
              <Icon k="x" />
              Put it away
            </button>
          </div>
        )}
      </div>
      <p className={`drawhow ${stuck ? "no" : ""}`} role={stuck ? "status" : undefined}>
        {stuck
          ? stuck
          : (tool == "c:perp" || tool == "c:parl") && !lineOf(fig, now)
            ? `Click the line it is ${tool == "c:perp" ? "perpendicular" : "parallel"} to.`
            : tool == "c:tang" && one?.t != "circ"
              ? "Click the circle."
              : HOW[tool]
                ? picks.length
                  ? "Now click the second one."
                  : HOW[tool]
                : DRAWS.includes(tool)
                  ? "Click or drag on the paper. Alt turns snapping off."
                  : !fig.items.length
                    ? "Choose a shape at the left, then click here."
                    : "Click a point, line, shape or area. Right click: what it can do. Shift or a frame: several."}
      </p>
    </div>
  );
}
