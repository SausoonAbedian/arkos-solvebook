import { useEffect, useRef, useState, type PointerEvent } from "react";
import { K, n3 } from "../look/art.js";
import { Icon, Sq } from "../look/ui";
import { Instrument, Shape, outline } from "./Figure";
import {
  addLine,
  angle,
  away,
  bent,
  crossing,
  depth,
  dist,
  foot,
  isRect,
  lettersOf,
  lines,
  loop,
  loosen,
  marked,
  meet,
  mid,
  middle,
  mirror,
  moved,
  named,
  nearlyRect,
  nextLetter,
  reach,
  same,
  shape,
  show,
  sizes,
  snap,
  straighten,
  tangents,
  turn,
  within,
  type Fig,
  type Inst,
  type Item,
  type P,
} from "./geo";

type Drag =
  | { k: "new"; a: P; b: P }
  | { k: "move"; from: P; was: Item[] }
  | { k: "handle"; id: number; i: number; at: P; was: Item[] }
  | { k: "bend"; id: number }
  | { k: "inst"; id: number; from: P; was: Inst }
  | { k: "turn"; id: number; from: number; was: Inst };
const HOW: Record<string, string> = {
  "c:mid": "Click a line. Its middle becomes a point.",
  "c:perp": "Click a line, then the point the perpendicular goes through.",
  "c:parl": "Click a line, then the point the parallel goes through.",
  "c:bis": "Click two lines that meet.",
  "c:tang": "Click a circle, then a point on it or outside.",
  "c:inter": "Click two shapes. Where they meet, points appear.",
  "k:tick": "Click lines of the same length. Another click adds a tick.",
  "k:right": "Click two lines that meet at a right angle.",
  "k:arrow": "Click lines that are parallel.",
  "k:shade": "Click the shapes to shade.",
  "k:dash": "Click the lines to dash.",
  "k:w": "Click a line to make it thicker.",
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

const CALLED: Partial<Record<Item["t"], string>> = { pt: "Point", lab: "Label", seg: "Line", vec: "Vector", circ: "Circle", ell: "Ellipse", arc: "Arc", sect: "Sector", ang: "Angle", right: "Right angle", curve: "Curve" }; // prettier-ignore
/** What a shape is, in a word. */
const called = (s: Item) => (s.bend ? "Arc" : CALLED[s.t]) ?? (s.p.length == 3 ? "Triangle" : isRect(s.p) ? "Rectangle" : "Polygon");
/** Half as wide as the words of a label, without its round ends. */
const wide = (s: Item) => Math.max(0, (s.n ?? "").length * 0.105 - 0.15);

export type GeoState = { tool: string; setTool: (t: string) => void; sel: number[]; setSel: (l: number[]) => void };
/** The figure of the step that is worked on. edit changes it as one thing that can be undone; with live it goes on with the change before. */
export function GeoEditor({
  fig,
  edit,
  tool,
  setTool,
  sel,
  setSel,
  zoom,
  squares,
  maker,
}: {
  fig: Fig;
  edit: (f: (g: Fig) => void, live?: boolean | string) => boolean;
  zoom: number;
  /** With squares behind it, everything is drawn to their corners. */
  squares?: boolean;
  /** Who makes a problem sees how long a line is; a learner measures it. */
  maker?: boolean;
} & GeoState) {
  const svg = useRef<SVGSVGElement>(null),
    drag = useRef<Drag | null>(null),
    begun = useRef(false),
    [ghost, setGhost] = useState<Item | null>(null),
    [word, setWord] = useState<{ p: P; word: string } | null>(null),
    [picks, setPicks] = useState<{ id: number; line?: [P, P] }[]>([]),
    [value, setValue] = useState<{ p: P; t: string } | null>(null),
    [held, setHeld] = useState<number | null>(null);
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
  const inside = (p: P): P => [Math.min(fig.w, Math.max(0, p[0])), Math.min(fig.h, Math.max(0, p[1]))];
  /** The pointer is drawn to what is near; Alt turns that off for the moment. It is never hidden: a small word names it. */
  const drawn = (e: PointerEvent, except: number[] = [], from?: P): P => {
    const p = inside(at(e));
    if (e.altKey) {
      setWord(null);
      return p;
    }
    const s = snap(fig, p, except, from, squares && tool != "lab");
    if (s && !["", "level", "90°"].includes(s.word)) {
      setWord(s);
      return s.p;
    }
    for (const i of fig.inst)
      for (const [a, b] of edges(i)) {
        const f = foot(p, a, b);
        if (dist(f, p) < 0.45) {
          setWord({ p: f, word: "along the edge" });
          return f;
        }
      }
    setWord(s);
    return s?.p ?? p;
  };
  const near = (p: P): Item | null => {
    const l = fig.items.map((s) => ({ s, d: away(s, p) })).sort((a, b) => a.d - b.d);
    const small = l.find((x) => x.s.t == "pt" && x.d < 0.25);
    return small?.s ?? (l[0]?.d < 0.28 ? l[0].s : null);
  };
  /** The side of a shape that is nearest: its number, or -1 for a round one. */
  const sideAt = (s: Item, p: P) => {
    const l = lines(s).map((x) => dist(p, foot(p, ...x)));
    return l.indexOf(Math.min(...l));
  };
  const lineAt = (s: Item, p: P): [P, P] | undefined => lines(s)[sideAt(s, p)];
  /** Everything in the same group is chosen together. */
  const withGroup = (s: Item) => (s.g ? fig.items.filter((x) => x.g == s.g).map((x) => x.id) : [s.id]);
  const add = (g: Fig, x: Omit<Item, "id">) => {
    g.items.push({ ...x, id: g.next });
    return g.next++;
  };

  /** Tools that take what is already drawn: constructions, marks, mirrors and measuring. */
  function use(p: P, snapped: P) {
    const s = near(p),
      line = s && lineAt(s, p),
      first = picks[0],
      other = first && fig.items.find((x) => x.id == first.id);
    const [kind, what] = tool.split(":");
    if (kind == "k" && what != "right") {
      if (!s) return;
      return edit((g) => {
        const x = g.items.find((y) => y.id == s.id)!;
        if ((what == "tick" || what == "arrow") && line) Object.assign(x, marked(x, what, sideAt(x, p)));
        if (what == "shade") x.shade = !x.shade;
        if (what == "dash") x.dash = !x.dash;
        if (what == "w") x.w = ((x.w ?? 1) % 4) + 1;
      });
    }
    if (tool == "m:ruler") return setValue(line ? { p: [mid(...line)[0], mid(...line)[1] + 0.55], t: `${show(dist(...line))} cm` } : null);
    if (tool == "t:refl") {
      if (line && sel.length) edit((g) => void (g.items = g.items.map((x) => (sel.includes(x.id) ? mirror(x, line) : x))));
      return;
    }
    if (tool == "c:mid") return void (line && edit((g) => add(g, { t: "pt", p: [mid(...line)], n: nextLetter(g) })));
    // the others need two clicks
    if (!first) {
      if (s && (tool == "c:tang" ? s.t == "circ" : tool == "c:inter" || line)) setPicks([{ id: s.id, line: line ?? undefined }]);
      return;
    }
    if (tool == "c:inter") {
      if (s && other && s.id != other.id) edit((g) => meet(other, s).forEach((q) => add(g, { t: "pt", p: [q], n: nextLetter(g) })));
    } else if (tool == "c:tang") {
      if (other) edit((g) => tangents(other.p[0], dist(other.p[0], other.p[1]), snapped).forEach((t) => add(g, { t: "seg", p: t })));
    } else if (tool == "c:perp" || tool == "c:parl") {
      const [a, b] = first.line!,
        d = dist(a, b) || 1,
        u: P = tool == "c:parl" ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : [-(b[1] - a[1]) / d, (b[0] - a[0]) / d],
        f = foot(snapped, a, b, false),
        far: P = tool == "c:perp" && dist(f, snapped) > 0.2 ? f : [snapped[0] + u[0] * 3, snapped[1] + u[1] * 3],
        from: P = tool == "c:perp" && dist(f, snapped) > 0.2 ? snapped : [snapped[0] - u[0] * 3, snapped[1] - u[1] * 3];
      edit((g) => addLine(g, from, far));
    } else if (line) {
      const [a, b] = first.line!,
        [c, d] = line,
        v = crossing([a, b], [c, d], false);
      if (!v || dist(v, foot(v, a, b)) > 0.05 || dist(v, foot(v, c, d)) > 0.05) return setPicks([]);
      // of a line that goes on beyond the corner, the end counts that is nearer to the click
      const end = (x: P, y: P, q: P) => (same(x, v) ? y : same(y, v) ? x : dist(x, q) < dist(y, q) ? x : y),
        [m, n] = [end(a, b, a), end(c, d, p)];
      if (tool == "m:prot") {
        // between the two lines, a little away from the corner
        const on = (q: P): P => [v[0] + (q[0] - v[0]) / dist(q, v), v[1] + (q[1] - v[1]) / dist(q, v)],
          h = mid(on(m), on(n)),
          k = dist(h, v) || 1;
        setValue({ p: [v[0] + ((h[0] - v[0]) / k) * 1.5, v[1] + ((h[1] - v[1]) / k) * 1.5], t: `${show(angle(v, m, n))}°` });
      }
      if (tool == "k:right") edit((g) => add(g, { t: "right", p: [v, m, n] }));
      if (tool == "c:bis") {
        const on = (q: P): P => [v[0] + ((q[0] - v[0]) / dist(q, v)) * 4, v[1] + ((q[1] - v[1]) / dist(q, v)) * 4],
          h = mid(on(m), on(n)),
          k = dist(h, v);
        if (k > 1e-6) edit((g) => add(g, { t: "seg", p: [v, [v[0] + ((h[0] - v[0]) / k) * 4.5, v[1] + ((h[1] - v[1]) / k) * 4.5]], dash: true }));
      }
    }
    setPicks([]);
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
      setSel([]);
      setValue(null);
      return;
    }
    const ids = withGroup(s),
      now = e.shiftKey ? (sel.includes(s.id) ? sel.filter((x) => !ids.includes(x)) : [...sel, ...ids]) : sel.includes(s.id) ? sel : ids;
    setSel(now);
    drag.current = { k: "move", from: p, was: structuredClone(fig.items) };
    svg.current!.setPointerCapture(e.pointerId);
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
      if (dist(d.a, d.b) > 0.2) setGhost({ id: -1, ...shape(tool, d.a, d.b) });
    } else if (d.k == "move") {
      const p = at(e),
        by: P = [p[0] - d.from[0], p[1] - d.from[1]];
      if (!begun.current && Math.hypot(...by) < 0.12) return;
      const own = d.was.filter((s) => sel.includes(s.id)),
        // the points at the ends of a line go with it
        go = d.was.filter((s) => own.includes(s) || (s.t == "pt" && own.some((x) => x.t == "seg" && x.p.some((q) => same(q, s.p[0]))))),
        all = own.filter((s) => s.t != "lab").flatMap((s) => s.p),
        q = all.find((x) => same(x, x.map(Math.round) as P)) ?? all[0],
        // what lies on a corner of the squares comes to lie on another one
        to = within(fig, go, squares && !e.altKey && q ? [Math.round(q[0] + by[0]) - q[0], Math.round(q[1] + by[1]) - q[1]] : by);
      live((g) => (g.items = d.was.map((s) => (go.includes(s) ? { ...s, p: moved(s, to) } : s))));
    } else if (d.k == "handle") {
      const me = d.was.find((s) => s.id == d.id)!;
      const joined = e.altKey
        ? []
        : d.was.filter((s) => (s.t == "seg" || s.t == "pt") && s.id != d.id && me.t == "seg" && s.p.some((q) => same(q, d.at))).map((s) => s.id);
      const p = drawn(e, [d.id, ...joined], me.p[me.t == "seg" ? 1 - d.i : 0]);
      live((g) => {
        // lines whose ends meet are joined: both follow
        g.items = d.was.map((s) => {
          if (s.id == d.id) {
            if (isRect(s.p) && s.t == "poly") {
              const o = s.p[(d.i + 2) % 4],
                [u, v] = [s.p[(d.i + 1) % 4], s.p[(d.i + 3) % 4]];
              return {
                ...s,
                p: s.p.map((q, i) => (i == d.i ? p : i == (d.i + 1) % 4 ? foot(p, o, u, false) : i == (d.i + 3) % 4 ? foot(p, o, v, false) : q)),
              };
            }
            const by: P = [p[0] - s.p[0][0], p[1] - s.p[0][1]];
            // the center takes the whole shape along
            if (d.i == 0 && ["circ", "ell", "arc", "sect"].includes(s.t)) return { ...s, p: moved(s, by) };
            return { ...s, p: s.p.map((q, i) => (i == d.i ? p : q)) };
          }
          return joined.includes(s.id) ? { ...s, p: s.p.map((q) => (same(q, d.at) ? p : q)) } : s;
        });
      });
    } else if (d.k == "bend") {
      const me = fig.items.find((s) => s.id == d.id)!,
        long = dist(me.p[0], me.p[1]),
        by = bent(me, inside(at(e))),
        near = (v: number) => !e.altKey && Math.abs(Math.abs(by) - v) * long < 0.2,
        // to straight and to half a circle it is drawn; otherwise it is bent by tenths of a centimeter, with squares by halves
        step = squares ? 2 : 10,
        bend = near(0) ? 0 : near(0.5) ? Math.sign(by) / 2 : e.altKey ? by : Math.round(by * long * step) / step / long;
      setWord(near(0) || near(0.5) ? { p: middle({ ...me, bend }), word: bend ? "half a circle" : "straight" } : null);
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
    setWord(null);
    if (d?.k != "new") return;
    const plain = dist(d.a, d.b) < 0.2,
      round = ["circ", "arc", "sect"].includes(tool),
      b: P = plain ? inside([d.a[0] + (round ? 2 : 4), d.a[1] + (round || ["seg", "vec", "ang"].includes(tool) ? 0 : 3)]) : d.b;
    if (dist(d.a, b) < 0.1 && !["pt", "lab"].includes(tool)) return;
    let ids: number[] = [];
    edit((g) => {
      if (tool == "seg") ids = addLine(g, d.a, b);
      else ids = [add(g, { ...shape(tool, d.a, b), ...(tool == "pt" ? { n: nextLetter(g) } : tool == "lab" ? { n: "" } : {}) })];
    });
    setSel(ids);
    // lines and points come in rows, so their tool stays
    if (tool != "seg" && tool != "pt") setTool("sel");
  }
  const place = (k: string, p: P) => {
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

  const chosen = fig.items.filter((s) => sel.includes(s.id)),
    one = chosen.length == 1 ? chosen[0] : null,
    ring = loop(chosen),
    inst = fig.inst.find((i) => i.id == held),
    set = (f: (s: Item) => Partial<Item>) => edit((g) => (g.items = g.items.map((s) => (sel.includes(s.id) ? { ...s, ...f(s) } : s)))),
    remove = () => (edit((g) => (g.items = g.items.filter((s) => !sel.includes(s.id)))), setSel([])),
    // red, and it says what goes: the bin of the whole part is on the screen too
    bin = <Sq c="quiet del" i="trash-2" t={one ? `Delete the ${called(one).toLowerCase()}` : "Delete the chosen shapes"} onClick={remove} />;
  const join = (p: P[]) => {
    let id = 0;
    edit((g) => {
      const sides = g.items.filter((s) => sel.includes(s.id)),
        l = p.map((q) => sides.flatMap((s) => lettersOf(s).filter((_, i) => same(s.p[i], q)))[0]);
      // with a letter at every corner they are its name
      const full = l.every((c) => c?.length == 1);
      if (!full) sides.forEach((s) => loosen(g, s));
      g.items = g.items.filter((s) => !sel.includes(s.id));
      id = add(g, { t: "poly", p, ...(full ? { n: l.join("") } : {}) });
    });
    setSel([id]);
  };
  const box = chosen.flatMap((s) => s.p),
    spot = box.length
      ? {
          left: n3(Math.min(fig.w - 6, Math.max(0.2, Math.min(...box.map((p) => p[0])))) * K),
          top: n3(Math.min(fig.h - 0.9, Math.max(...box.map((p) => p[1])) + 0.6) * K),
        }
      : null;
  return (
    <div>
      <div
        className="geo live"
        onDragStart={(e) => e.preventDefault()}
        style={{ width: n3(fig.w * K), height: n3(fig.h * K) }}
        onDragOver={(e) => e.dataTransfer.types.includes("instrument") && e.preventDefault()}
        onDrop={(e) => {
          const k = e.dataTransfer.getData("instrument");
          if (k) place(k, at(e));
        }}
      >
        <svg
          ref={svg}
          viewBox={`0 0 ${fig.w} ${fig.h}`}
          width={n3(fig.w * K)}
          height={n3(fig.h * K)}
          style={{ cursor: tool == "sel" ? "default" : "crosshair" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
        >
          <rect width={fig.w} height={fig.h} fill="transparent" />
          {[...chosen, ...fig.items.filter((s) => picks.some((q) => q.id == s.id))].map((s) => (
            <g key={"sel" + s.id}>
              <path
                d={outline(s) || (s.t == "lab" ? `M${s.p[0][0] - wide(s)} ${s.p[0][1]}h${2 * wide(s) + 0.01}` : `M${s.p[0]}h.01`)}
                fill="none"
                stroke="#22e06b"
                strokeOpacity=".35"
                strokeWidth={s.t == "pt" ? 0.7 : s.t == "lab" ? 0.62 : 0.28}
                strokeLinecap="round"
              />
            </g>
          ))}
          {fig.items.map((s) => (
            <Shape key={s.id} s={s} all={fig.items} />
          ))}
          {ghost && <Shape s={ghost} />}
          {tool == "sel" &&
            one &&
            // a point or label is taken itself, and must stay seen
            !["right", "pt", "lab"].includes(one.t) &&
            one.p.map((p, i) => (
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
                  drag.current = { k: "handle", id: one.id, i, at: p, was: structuredClone(fig.items) };
                  svg.current!.setPointerCapture(e.pointerId);
                }}
              />
            ))}
          {tool == "sel" && one?.t == "seg" && dist(one.p[0], one.p[1]) > 0.8 && (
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
        {fig.inst.map((i) => (
          <Instrument
            key={i.id}
            i={i}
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
          <div className="meas" style={{ left: n3(value.p[0] * K), top: n3((value.p[1] - 0.3) * K) }}>
            {value.t}
            <button
              title="Keep it on the sheet"
              aria-label="Keep it on the sheet"
              onClick={() => (edit((g) => add(g, { t: "lab", p: [value.p], n: value.t })), setValue(null))}
            >
              <Icon k="pin" />
            </button>
          </div>
        )}
        {spot && tool == "sel" && (ring || (one && nearlyRect(one.p) && one.t == "poly") || chosen.length > 1) && (
          <div className="bubble" style={spot}>
            {ring && (
              <button className="hot" onClick={() => join(ring)}>
                <Icon k={ring.length == 3 ? "tri" : isRect(ring) ? "rect" : "poly"} />
                {ring.length == 3 ? "Make triangle" : isRect(ring) ? "Make rectangle" : "Make polygon"}
              </button>
            )}
            {one && nearlyRect(one.p) && (
              <button className="hot" onClick={() => set((s) => ({ p: straighten(s.p) }))}>
                <Icon k="rect" />
                Straighten to rectangle
              </button>
            )}
            {bin}
          </div>
        )}
        {inst && (
          <div
            className="bubble"
            style={{
              left: n3(Math.min(fig.w - (inst.open == null ? 5 : 8), Math.max(0.2, inst.x)) * K),
              top: n3(Math.min(fig.h - 1, Math.max(0.2, inst.y + (inst.k == "ruler" ? 1.5 : 0.5))) * K),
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
                      if (inst.k == "comp") add(g, { t: "circ", p: [o, to] });
                      else add(g, { t: "pt", p: [to], n: nextLetter(g) });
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
                    add(g, {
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
      <div className="sizebar" style={{ zoom: 1 / zoom }}>
        {HOW[tool] ? (
          <span className="dim">
            {picks.length && /c:(perp|parl|tang)/.test(tool) ? "Now click the point." : picks.length ? "Now click the second one." : HOW[tool]}
          </span>
        ) : one ? (
          <>
            <b className="what">{called(one)}</b>
            {one.t != "right" && one.t != "curve" && (
              <label className={`field ${one.t == "lab" ? "wide" : ""}`}>
                <span className="dim">{one.t == "lab" ? "Words" : one.t == "poly" ? "Corners" : "Name"}</span>
                <input
                  key={one.id}
                  value={one.n ?? ""}
                  autoFocus={one.t == "lab" && !one.n}
                  placeholder={["poly", "seg", "vec"].includes(one.t) ? "ABCD".slice(0, Math.min(4, one.p.length)) : ""}
                  aria-label="Name"
                  onChange={(e) =>
                    edit(
                      (g) =>
                        named(
                          g,
                          g.items.find((s) => s.id == one.id)!,
                          e.target.value,
                        ),
                      "name" + one.id,
                    )
                  }
                />
              </label>
            )}
            {/* a size is only typed, not shown: the app never gives an angle or length away. Only who makes a problem sees the length of a line, and only sees it */}
            {sizes(one).map((z) =>
              maker && z.n == "Length" ? (
                <span key={z.n}>
                  <span className="dim">{z.n}</span> {show(z.v)} {z.unit}
                </span>
              ) : (
                <label className="field" key={z.n + one.id}>
                  <span className="dim">{z.n}</span>
                  <NumberField
                    label={z.n}
                    v={null}
                    set={(v) =>
                      v > 0 &&
                      v < 100 &&
                      edit((g) => {
                        const s = g.items.find((x) => x.id == one.id)!;
                        s.p = sizes(s)
                          .find((x) => x.n == z.n)!
                          .set(v);
                        g.h = Math.max(g.h, Math.ceil(depth(g)));
                      })
                    }
                  />
                  <span className="dim">{z.unit}</span>
                </label>
              ),
            )}
            {bin}
          </>
        ) : chosen.length ? (
          <>
            <b className="what">{chosen.length} shapes are chosen</b>
            {bin}
          </>
        ) : (
          <span className="dim">
            {DRAWS.includes(tool)
              ? "Click or drag on the figure. Alt turns snapping off."
              : !fig.items.length && "Choose a shape at the left, then click here."}
          </span>
        )}
      </div>
    </div>
  );
}
/** A number that counts once it is typed: with Enter, or when one leaves the field. */
function NumberField({ v, set, label }: { v: number | null; set: (v: number) => void; label: string }) {
  const say = v == null ? "" : show(v),
    [t, setT] = useState(say),
    typed = useRef(false);
  useEffect(() => setT(say), [say]);
  const done = () => {
    const n = Number(t.replace(",", "."));
    // with Enter it is done, and leaving the field doesn't do it again
    if (!typed.current) return;
    typed.current = false;
    if (t.trim() && t != say && Number.isFinite(n)) set(n);
  };
  return (
    <input
      inputMode="decimal"
      aria-label={label}
      value={t}
      onChange={(e) => ((typed.current = true), setT(e.target.value))}
      onBlur={done}
      onKeyDown={(e) => e.key == "Enter" && done()}
    />
  );
}
