import {
  LETTERS,
  angle,
  bent,
  center,
  dist,
  extent,
  foot,
  heading,
  isRect,
  lettersOf,
  lines,
  marked,
  marksOn,
  meet,
  mirror,
  moved,
  nextLetter,
  same,
  show,
  shape as drawn,
  straight,
  sweep,
  tangents,
  trace,
  turn,
  crossing,
  type Fig,
  type Hold,
  type Item,
  type P,
} from "./geo";

/* Everything in a figure hangs on its points: two of them make a line, two lines that share one make an angle, and lines that close up make a shape. */

/** This near, a point lies on a line. */
const NEAR = 1e-4;
const ROUND = ["circ", "ell", "arc", "sect"];
const hangs = (s: Item) => s.t != "pt" && s.t != "lab" && s.t != "curve";
export const get = (f: Fig, id: number) => f.items.find((s) => s.id == id);
const spot = (f: Fig, id: number): P => get(f, id)!.p[0];
const pointAt = (f: Fig, p: P, but?: number) => f.items.find((s) => s.t == "pt" && s.id != but && dist(s.p[0], p) < NEAR);
const holders = (f: Fig, id: number) => f.items.filter((s) => s.at?.includes(id));
const put = (f: Fig, s: Omit<Item, "id">): Item => {
  const x = { ...s, id: f.next++ };
  f.items.push(x);
  return x;
};
/** Does what is at one place follow from a point? Then that point can't follow from it. */
export function leans(f: Fig, id: number, on: number, seen = new Set<number>()): boolean {
  if (id == on) return true;
  if (seen.has(id)) return false;
  seen.add(id);
  const s = get(f, id);
  return !!s && [...(s.at ?? []), s.on?.[0], ...(s.x ?? [])].some((i) => i != null && leans(f, i, on, seen));
}

/* ----- where a point is on what it slides on ----- */
/** The place on a shape that is nearest: the number of the side and how far along it, or the angle on a circle. */
function along(s: Item, p: P): number {
  if (s.t == "circ") return (heading(s.p[0], p) + 360) % 360;
  const all = lines(s).map(([a, b]) => {
    const q = foot(p, a, b);
    return { d: dist(p, q), t: Math.min(0.999, Math.max(0.001, dist(a, q) / (dist(a, b) || 1))) };
  });
  const i = all.reduce((n, x, k) => (x.d < all[n].d ? k : n), 0);
  return i + all[i].t;
}
function there(s: Item, t: number): P {
  if (s.t == "circ") return turn([s.p[0][0] + dist(s.p[0], s.p[1]), s.p[0][1]], s.p[0], t);
  const [a, b] = lines(s)[Math.min(lines(s).length - 1, Math.floor(t))],
    k = t % 1;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
/** A point can slide along a line, a side or a circle; where it crossed anything else round it stays where it is. */
const slides = (s: Item) => s.t == "circ" || straight(s);
const lies = (s: Item, p: P) =>
  s.t == "circ" ? Math.abs(dist(p, s.p[0]) - dist(s.p[0], s.p[1])) < NEAR : straight(s) && lines(s).some((l) => dist(p, foot(p, ...l)) < NEAR);
/** A point that lies on a line or a circle stays on it from now on. */
function settleOn(f: Fig, q: Item) {
  if (q.on || q.x) return;
  const l = f.items.filter((s) => !s.at?.includes(q.id) && lies(s, q.p[0]) && !leans(f, s.id, q.id));
  if (l.length > 1 && meet(l[0], l[1]).some((p) => dist(p, q.p[0]) < NEAR)) q.x = [l[0].id, l[1].id];
  else if (l[0]) q.on = [l[0].id, along(l[0], q.p[0])];
}
/** What was on one shape is on those that came in its place. */
function rehang(f: Fig, from: number, to: Item[]) {
  for (const q of f.items) {
    if (q.on?.[0] != from && !q.x?.includes(from)) continue;
    const s = to.find((x) => lies(x, q.p[0]) && !x.at?.includes(q.id));
    if (q.on) q.on = s && [s.id, along(s, q.p[0])];
    else if (s) q.x = q.x!.map((i) => (i == from ? s.id : i)) as [number, number];
    else {
      const other = get(
        f,
        q.x!.find((i) => i != from)!,
      );
      delete q.x;
      if (other && slides(other) && !other.at?.includes(q.id)) q.on = [other.id, along(other, q.p[0])];
    }
    if (!q.on) delete q.on;
  }
}

/* ----- a figure gets its points ----- */
/** Everything hangs on points. What is new gets letters; in a figure from before nothing changes that can be seen. */
function link(f: Fig, fresh: boolean) {
  const old = f.items.filter((s) => hangs(s) && !s.at);
  const made: Item[] = [];
  if (!fresh) for (const s of f.items) if (s.t == "pt" && !s.n) Object.assign(s, { n: nextLetter(f), hide: true });
  if (!old.length) return;
  for (const s of [...old]) {
    if (s.t != "ang" || s.bare) continue;
    // an angle is the two lines and a mark between them
    [1, 2].forEach((i) => {
      if (f.items.some((x) => straight(x) && lines(x).some((l) => [s.p[0], s.p[i]].every((q) => dist(q, foot(q, ...l)) < NEAR)))) return;
      const arm: Item = { id: f.next++, t: "seg", p: [s.p[0], s.p[i]] };
      for (const k of ["c", "w", "dash"] as const) if (s[k] != null) Object.assign(arm, { [k]: s[k] });
      for (const k of ["tick", "arrow"] as const) if (marksOn(s[k], i - 1)) arm[k] = marksOn(s[k], i - 1);
      f.items.splice(f.items.indexOf(s), 0, arm);
      old.push(arm);
    });
    delete s.tick;
    delete s.arrow;
    s.bare = true;
    if (sweep(s.p[0], s.p[1], s.p[2]) > 180 + 1e-6) s.out = true;
  }
  const mark = (s: Item) => s.t == "right" || !!s.bare,
    first = old.filter((s) => !mark(s));
  const hang = (s: Item) => {
    const l = lettersOf(s),
      round = ROUND.includes(s.t);
    s.at = s.p.map((p, i) => {
      if (round && i) return null;
      let q = pointAt(f, p);
      if (!q && i && mark(s)) {
        // a mark only needs the way its line goes: the end of the line is a point already
        const o = s.p[0],
          to = allLines(f).find(({ l }) => [o, p].every((x) => dist(x, foot(x, ...l)) < NEAR));
        q = to && f.items.find((x) => to.e.includes(x.id) && dist(x.p[0], o) > NEAR && angle(o, p, x.p[0]) < 1);
        if (q) s.p = s.p.with(i, q.p[0]);
      }
      if (!q) {
        q = put(f, { t: "pt", p: [p], n: l[i] || nextLetter(f), auto: true });
        if (round || (!fresh && !l[i])) q.hide = true;
        made.push(q);
      } else if (l[i] && q.hide && q.auto) ((q.n = l[i]), delete q.hide);
      return q.id;
    });
    if (l.length) delete s.n;
  };
  first.forEach(hang);
  if (!fresh) whole(f, first);
  old.filter(mark).forEach(hang);
  for (const q of fresh ? made : f.items.filter((s) => s.t == "pt" && !f.items.some((x) => x.t == "poly" && x.at?.includes(s.id)))) settleOn(f, q);
}
/** Lines were cut where they cross. Sections that look the same are one line again; what is marked on one of them stays there. */
function whole(f: Fig, l: Item[]) {
  const alike = (a: Item, b: Item) =>
    (["c", "w", "dash"] as const).every((k) => (a[k] || 0) == (b[k] || 0) || (k == "w" && (a.w ?? 1) == (b.w ?? 1)));
  const segs = l.filter((s) => s.t == "seg" && !s.bend && !s.bare && s.at![0] != s.at![1]);
  for (let again = true; again;) {
    again = false;
    for (const a of segs)
      for (const b of segs) {
        if (a == b || !alike(a, b)) continue;
        const v = a.at!.find((i) => b.at!.includes(i));
        if (v == null) continue;
        const [m, n] = [a, b].map((s) => s.at!.find((i) => i != v)!);
        if (m == n || angle(spot(f, v), spot(f, m), spot(f, n)) < 180 - 1e-4) continue;
        for (const s of [a, b]) apartMarks(f, s);
        a.at = [m, n];
        a.p = [spot(f, m), spot(f, n)];
        f.items.splice(f.items.indexOf(b), 1);
        segs.splice(segs.indexOf(b), 1);
        again = true;
        break;
      }
  }
}
/** The marks and words of a line become something of their own, between the same points. */
function apartMarks(f: Fig, s: Item, side = 0) {
  const tick = marksOn(s.tick, side),
    arrow = marksOn(s.arrow, side),
    [a, b] = ends(s, side);
  const own = s.t != "poly" && (s.n || s.say);
  if (tick || arrow || own)
    put(f, {
      t: "seg",
      bare: true,
      at: [a, b],
      p: [spot(f, a), spot(f, b)],
      ...(tick ? { tick } : {}),
      ...(arrow ? { arrow } : {}),
      ...(own && s.n ? { n: s.n } : {}),
      ...(own && s.say ? { say: s.say } : {}),
    });
  if (s.t != "poly") for (const k of ["tick", "arrow", "n", "say"] as const) delete s[k];
}

/** What follows from other points finds its place. Returns the crossings that are no longer there. */
function follow(f: Fig) {
  const by = new Map(f.items.map((s) => [s.id, s]));
  const lost = new Set<Item>();
  for (const q of f.items) {
    if (q.on && !by.has(q.on[0])) delete q.on;
    if (q.x?.some((i) => !by.has(i))) (delete q.x, lost.add(q));
  }
  const go = (s: Item, i: number, p: P) => {
    if (dist(s.p[i], p) < 1e-10) return false;
    s.p = s.p.with(i, p);
    return true;
  };
  // shortcut: at most 30 rounds; only a figure where 30 lines in a row end on one another would need more
  for (let n = 0, again = true; again && n < 30; n++) {
    again = false;
    for (const s of f.items) {
      if (s.on) again = go(s, 0, there(by.get(s.on[0])!, s.on[1])) || again;
      if (s.x) {
        const [p] = meet(by.get(s.x[0])!, by.get(s.x[1])!).sort((a, b) => dist(a, s.p[0]) - dist(b, s.p[0]));
        if (p) again = go(s, 0, p) || again;
        if (p) lost.delete(s);
        else lost.add(s);
      }
      if (!s.at) continue;
      if (ROUND.includes(s.t)) {
        // the center takes the whole shape along
        const c = by.get(s.at[0]!)!.p[0],
          d: P = [c[0] - s.p[0][0], c[1] - s.p[0][1]];
        if (Math.hypot(...d) > 1e-10) ((s.p = [c, ...moved(s, d).slice(1)]), (again = true));
      } else s.at.forEach((i, k) => (again = go(s, k, by.get(i!)!.p[0]) || again));
    }
  }
  return lost;
}
/** After every change: what follows from other points finds its place, and crossings come and go. */
export function settle(f: Fig) {
  const lost = follow(f);
  for (const s of f.items) {
    if (s.t != "ang" || !s.bare) continue;
    const w = sweep(s.p[0], s.p[1], s.p[2]);
    if (s.out ? w < 180 - 1e-6 : w > 180 + 1e-6) ((s.p = [s.p[0], s.p[2], s.p[1]]), (s.at = [s.at![0], s.at![2], s.at![1]]));
  }
  // crossings that are gone, and points that nothing hangs on any more
  const held = new Set(f.items.flatMap((s) => (s.bare || s.t == "right" ? [] : (s.at ?? [])))),
    marks = new Set(f.items.flatMap((s) => (s.bare || s.t == "right" ? s.at! : [])));
  const gone = new Set<number>();
  for (const q of f.items) {
    if (q.t != "pt") continue;
    if (lost.has(q)) delete q.x;
    if (q.auto && !held.has(q.id) && !q.x && (lost.has(q) || !marks.has(q.id))) gone.add(q.id);
    // two crossings that came to the same place are one
    else if (q.auto && q.x && !held.has(q.id) && f.items.some((x) => x.t == "pt" && x != q && !gone.has(x.id) && same(x.p[0], q.p[0])))
      gone.add(q.id);
  }
  if (gone.size) f.items = f.items.filter((s) => !gone.has(s.id) && !((s.bare || s.t == "right") && s.at!.some((i) => gone.has(i!))));
  // the shade of an area stays while lines run around it
  if (f.items.some(fill))
    f.items = f.items.filter((s) => {
      if (!fill(s)) return true;
      if (!s.at!.every((_, i) => sideHolds(f, areaOf(s), i))) return false;
      // the way around it follows from what its sides run along
      if (s.arc) s.rim = round3(border(f, areaOf(s)));
      return true;
    });
  // shortcut: every pair of lines is looked at; with some hundred lines in one figure, only those that moved should be
  const round = (s: Item) => !straight(s) && s.t != "pt" && !!trace(s),
    l = f.items.filter((s) => straight(s) || round(s));
  for (let i = 0; i < l.length; i++)
    for (let j = 0; j < i; j++) {
      // where something round is crossed there is a point too; straight lines that only share an end don't cross there
      const cuts =
        round(l[i]) || round(l[j])
          ? meet(l[j], l[i])
          : lines(l[i]).flatMap((m) => lines(l[j]).flatMap((n) => [crossing(m, n)].filter((p) => p != null && ![...m, ...n].some((q) => dist(p, q) < NEAR)))); // prettier-ignore
      for (const p of cuts) {
        const q = pointAt(f, p!);
        // a crossing is a point like any other, with its dot and its letter; it goes when the crossing goes
        if (!q) put(f, { t: "pt", p: [p!], n: nextLetter(f), x: [l[j].id, l[i].id], auto: true });
        // a point that slides on one of the two is held by both now
        else if (q.on && (q.on[0] == l[i].id || q.on[0] == l[j].id) && !leans(f, l[i].id, q.id) && !leans(f, l[j].id, q.id))
          ((q.x = [l[j].id, l[i].id]), delete q.on);
      }
    }
}
/** A figure as the editor works on it. Doing it again changes nothing. */
export function ready(f: Fig): Fig {
  link(f, false);
  settle(f);
  return f;
}
/** One change of a figure, and all that follows from it. */
export function work(f: Fig, change: (f: Fig) => void): string | undefined {
  const right = new Map(f.items.filter((s) => s.t == "right").map((s) => [s.id, turnOf(s)])),
    was = structuredClone(f);
  pins = new Set();
  change(f);
  link(f, true);
  settle(f);
  const put = pins;
  pins = null;
  if (f.hold) {
    const no = keep(f, put, was.hold ?? []);
    // what can't be without breaking a size that stays is not done at all
    if (no) {
      for (const k of Object.keys(f)) delete f[k as keyof Fig];
      return (Object.assign(f, was), no);
    }
  }
  // what is no right angle any more is not marked as one
  for (const s of f.items)
    if (s.t == "right" && right.has(s.id) && Math.abs(turnOf(s) - right.get(s.id)!) > 1e-6 && Math.abs(turnOf(s) - 90) > 0.01) {
      Object.assign(s, { t: "ang", bare: true });
      if (sweep(s.p[0], s.p[1], s.p[2]) > 180) ((s.p = [s.p[0], s.p[2], s.p[1]]), (s.at = [s.at![0], s.at![2], s.at![1]]));
    }
}
const turnOf = (s: Item) => angle(s.p[0], s.p[1], s.p[2]);

/* ----- sizes and directions that stay ----- */
/** The points that the change itself has put somewhere: they stay there, and the others give way. */
let pins: Set<number> | null = null;
const pin = (...ids: number[]) => ids.forEach((i) => pins?.add(i));
/** The lock on a length (two points) or an angle (three), or with dir the one that keeps the line between two points perpendicular or parallel. */
export const heldAt = (f: Fig, at: number[], dir = false) =>
  f.hold?.find((h) =>
    dir
      ? h.k != "len" && h.k != "ang" && at.every((i) => h.at.slice(2, 4).includes(i))
      : at.length == 2
        ? h.k == "len" && at.every((i) => h.at.includes(i))
        : h.k == "ang" && h.at[1] == at[1] && [at[0], at[2]].every((i) => i == h.at[0] || i == h.at[2]),
  );
export function release(f: Fig, h: Hold) {
  f.hold = f.hold?.filter((x) => x != h);
  if (!f.hold?.length) delete f.hold;
}
/** From now on it stays as it is. Of an angle the inner one is meant. */
export function hold(f: Fig, h: Hold) {
  const old = heldAt(f, h.k == "len" || h.k == "ang" ? h.at : h.at.slice(2, 4), h.k != "len" && h.k != "ang");
  if (old) release(f, old);
  f.hold = [...(f.hold ?? []), h];
}
export const holdName = (f: Fig, h: Hold) =>
  h.k == "len"
    ? `${letters(f, h.at)} = ${show(h.v!)} cm`
    : h.k == "ang"
      ? `∠${letters(f, h.at)} = ${show(h.v!)}°`
      : h.k == "tang"
        ? `${letters(f, h.at.slice(2))} touches the circle around ${letters(f, h.at.slice(0, 1))}`
        : h.k == "bis"
          ? `${letters(f, h.at.slice(2))} halves ∠${letters(f, [h.at[0], h.at[2], h.at[1]])}`
          : `${letters(f, h.at.slice(2, 4))} ${h.k == "perp" ? "⊥" : "∥"} ${letters(f, h.at.slice(0, 2))}`;
/** What is said about a change that was refused: it stays said until a change is done, also when the pointer is only let go. */
export const stuckNow = (was: string, no: string | undefined, changed: boolean) => no ?? (changed ? "" : was);
/** The name of a lock without its size: a learner is not told a size that was not asked for. */
export const unsized = (name: string) => name.split(" = ")[0];
/** The points that turn with one side of an angle: its end, or both ends of a line that goes on beyond the point. */
const arm = (f: Fig, v: number, i: number) => {
  const l = lineWith(f, v, i);
  return l && !l.e.includes(v) ? l.e : [i];
};
/** Brings everything to where the sizes that stay are right again. The points in put stay where they are. Returns the name of a lock that can't be kept, and then nothing is right. */
function keep(f: Fig, put: Set<number>, before: Hold[]): string | undefined {
  // a lock goes with the line it was on
  const there = (a: number, b: number) => !!get(f, a) && !!get(f, b) && !!lineWith(f, a, b);
  f.hold = f.hold!.filter((h) => (h.k == "tang" ? get(f, h.v!)?.t == "circ" && get(f, h.at[2])?.on?.[0] == h.v && there(h.at[2], h.at[3]) : h.k == "len" ? there(h.at[0], h.at[1]) : h.k == "ang" ? there(h.at[1], h.at[0]) && there(h.at[1], h.at[2]) : h.k == "bis" ? [0, 1, 3].every((i) => there(h.at[2], h.at[i])) : there(h.at[0], h.at[1]) && there(h.at[2], h.at[3]))); // prettier-ignore
  // a line that was drawn through a point that is gone only keeps its direction
  for (const h of f.hold) if (h.at.length > 4 && !get(f, h.at[4])) h.at = h.at.slice(0, 4);
  if (!f.hold.length) return void delete f.hold;
  const can = (i: number) => free(f, i) && !put.has(i),
    to = (i: number, p: P) => void (get(f, i)!.p = [p]),
    around = (p: P, o: P, rad: number): P => [o[0] + (p[0] - o[0]) * Math.cos(rad) - (p[1] - o[1]) * Math.sin(rad), o[1] + (p[0] - o[0]) * Math.sin(rad) + (p[1] - o[1]) * Math.cos(rad)]; // prettier-ignore
  let moved = false;
  /** One step towards a lock. Returns how far off it was, as a length. */
  const steps = f.hold.map((h) => {
    if (h.k == "len")
      return () => {
        const [a, b] = h.at,
          [p, q] = [spot(f, a), spot(f, b)],
          d = dist(p, q) || 1e-9,
          off = d - h.v!,
          [wa, wb] = [+can(a), +can(b)];
        if (Math.abs(off) < 1e-10 || !(wa + wb)) return Math.abs(off);
        const k = off / d / (wa + wb);
        if (wa) to(a, [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
        if (wb) to(b, [q[0] - (q[0] - p[0]) * k, q[1] - (q[1] - p[1]) * k]);
        return Math.abs(off);
      };
    if (h.k == "ang") {
      const [a, v, b] = h.at,
        arms = [arm(f, v, a), arm(f, v, b)],
        w = arms.map((l) => +l.every(can));
      return () => {
        const o = spot(f, v),
          s = sweep(o, spot(f, a), spot(f, b)),
          by = (s <= 180 ? h.v! : 360 - h.v!) - s,
          off = ((Math.abs(by) * Math.PI) / 180) * Math.min(dist(o, spot(f, a)), dist(o, spot(f, b)));
        if (off < 1e-10 || !(w[0] + w[1])) return off;
        arms.forEach((l, n) => w[n] && l.forEach((i) => to(i, turn(spot(f, i), o, ((n ? by : -by) * w[n]) / (w[0] + w[1])))));
        return off;
      };
    }
    if (h.k == "tang") {
      const [, , t, o] = h.at;
      return () => {
        const c = get(f, h.v!)!,
          [m, T, O] = [c.p[0], spot(f, t), spot(f, o)],
          r = dist(m, c.p[1]),
          side = (q: P) => Math.sign((O[0] - m[0]) * (q[1] - m[1]) - (O[1] - m[1]) * (q[0] - m[0]));
        // from on the circle or from inside it there is no such line
        if (dist(m, O) < r + 0.05) return 1;
        // of the two places it touches, the one on its side
        const goal = tangents(m, r, O)
            .map((x) => x[1])
            .find((q) => side(q) == side(T)),
          off = goal ? dist(T, goal) : 1;
        if (goal && off > 1e-10) get(f, t)!.on = [c.id, along(c, goal)];
        return off;
      };
    }
    if (h.k == "bis") {
      const [a, b, v, e] = h.at;
      return () => {
        const [A, B, V, E] = [a, b, v, e].map((i) => spot(f, i)),
          one = (p: P) => [(p[0] - V[0]) / (dist(p, V) || 1e-9), (p[1] - V[1]) / (dist(p, V) || 1e-9)],
          [m, n, now] = [one(A), one(B), one(E)],
          sum = [m[0] + n[0], m[1] + n[1]],
          l = Math.hypot(sum[0], sum[1]);
        // of a straight angle no side is the inner one
        if (l < 1e-9) return 0;
        // the inner or the outer half: the one it is nearer to
        const k = ((sum[0] * now[0] + sum[1] * now[1] < 0 ? -1 : 1) * dist(E, V)) / l,
          goal: P = [V[0] + sum[0] * k, V[1] + sum[1] * k],
          off = dist(E, goal);
        if (off > 1e-10 && can(e)) to(e, goal);
        return off;
      };
    }
    const [a, b, c, d, via] = h.at,
      on = lineWith(f, a, b)!.s.id,
      // the foot of a perpendicular slides on the line it stands on
      slider = h.k == "perp" ? [c, d].find((i) => get(f, i)!.on?.[0] == on) : undefined;
    return () => {
      const [A, B, C, D] = [a, b, c, d].map((i) => spot(f, i)),
        l = dist(A, B) || 1e-9,
        u: P = [(B[0] - A[0]) / l, (B[1] - A[1]) / l],
        way: P = h.k == "perp" ? [-u[1], u[0]] : u,
        w: P = [D[0] - C[0], D[1] - C[1]],
        dot = w[0] * way[0] + w[1] * way[1],
        t: P = dot < 0 ? [-way[0], -way[1]] : way,
        cross = w[0] * t[1] - w[1] * t[0],
        off = Math.abs(cross);
      // through its point it goes on, with its ends as far from it and on the sides they were
      if (via != null && can(c) && can(d)) {
        const O = spot(f, via),
          end = (Q: P): P => {
            const far = (Q[0] - O[0]) * t[0] + (Q[1] - O[1]) * t[1];
            return [O[0] + t[0] * far, O[1] + t[1] * far];
          },
          gap = Math.max(dist(C, end(C)), dist(D, end(D)));
        if (gap > 1e-10) (to(c, end(C)), to(d, end(D)));
        return gap;
      }
      if (off < 1e-10) return off;
      if (slider != null) {
        const q = get(f, slider)!;
        q.on = [on, along(get(f, on)!, foot(slider == c ? D : C, A, B, false))];
        return off;
      }
      const rad = Math.atan2(cross, Math.abs(dot)),
        [wc, wd] = [can(c), can(d)],
        o: P = wc && wd ? [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2] : wc ? D : C;
      if (wc) to(c, around(C, o, rad));
      if (wd) to(d, around(D, o, rad));
      return off;
    };
  });
  // shortcut: every lock is put right in turn, at most 400 times; many locks that pull against each other would need a real solver
  let off: number[] = [];
  for (let n = 0; n < 400; n++) {
    off = steps.map((s) => s());
    if (Math.max(...off) < 1e-10) break;
    moved = true;
    follow(f);
  }
  off = steps.map((s) => s());
  if (Math.max(...off) > 1e-6) {
    // of those that were there before, the one that is off the most; what was just typed is never in its own way
    const old = (h: Hold) => before.some((x) => JSON.stringify(x) == JSON.stringify(h)),
      worst = (l: number[]) => l.reduce((m, i) => (m < 0 || off[i] > off[m] ? i : m), -1),
      all = f.hold.map((_, i) => i),
      i = worst(all.filter((i) => old(f.hold![i]) && off[i] > 1e-6));
    return holdName(f, f.hold[i < 0 ? worst(all) : i]);
  }
  if (moved) (settle(f), fit(f));
}
/** The lines from a place that touch a circle. From outside there are two, and they go on touching it. */
export function tangentsFrom(f: Fig, id: number, p: P) {
  const c = get(f, id);
  if (c?.t != "circ") return;
  for (const l of tangents(c.p[0], dist(c.p[0], c.p[1]), p)) {
    const at = l.map((q) => (pointAt(f, q) ?? put(f, { t: "pt", p: [q], n: nextLetter(f), auto: true })).id);
    put(f, { t: "seg", at, p: l });
    for (const i of at) settleOn(f, get(f, i)!);
    if (same(l[0], p) && c.at?.[0] != null) hold(f, { k: "tang", v: id, at: [c.at[0], c.at[0], at[1], at[0]] });
  }
}
/** A line through a place that is perpendicular or parallel to the chosen line, and stays so. From a place beside the line a perpendicular goes to the line. */
export function through(f: Fig, k: Pick, how: "perp" | "parl", p: P) {
  const s = !k.part.length && k.sel.length == 1 && get(f, k.sel[0]),
    e = k.part.length == 2 ? k.part : s && straight(s) && s.t != "poly" ? ends(s) : null;
  if (!e) return;
  const [a, b] = e.map((i) => spot(f, i)),
    d = dist(a, b) || 1,
    far = 3 / (f.u ?? 1),
    way: P = how == "parl" ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : [-(b[1] - a[1]) / d, (b[0] - a[0]) / d],
    ft = foot(p, a, b, false),
    down = how == "perp" && dist(ft, p) > 0.2,
    l: P[] = down ? [p, ft] : [[p[0] - way[0] * far, p[1] - way[1] * far], [p[0] + way[0] * far, p[1] + way[1] * far]], // prettier-ignore
    // a point that is there where one clicked: the line goes on through it
    via = down ? undefined : pointAt(f, p),
    at = l.map((q) => {
      const old = pointAt(f, q) ?? put(f, { t: "pt", p: [q], n: nextLetter(f), auto: true });
      return old.id;
    });
  put(f, { t: "seg", at, p: l });
  for (const i of at) settleOn(f, get(f, i)!);
  hold(f, { k: how, at: [...e, ...at, ...(via && !at.includes(via.id) ? [via.id] : [])] });
}
/** Everything has its place on the paper: what would lie outside takes the whole figure along. */
export function fit(f: Fig) {
  const all = f.items.flatMap(extent),
    [l, t, r, b] = [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1]))]; // prettier-ignore
  if (!all.length) return;
  const by: P = [Math.max(0, Math.ceil(-l - 1e-6)), Math.max(0, Math.ceil(-t - 1e-6))];
  if (by[0] || by[1]) shift(f, by);
  f.w = Math.max(f.w, Math.ceil(r + by[0] - 1e-6));
  f.h = Math.max(f.h, Math.ceil(b + by[1] - 1e-6) + (f.o ? edge(f) : 0));
}
/** Changes a figure on all the paper that is seen. It gets larger only as far as that room is used. */
export function inRoom(f: Fig, [w, h]: P, change: (f: Fig) => void) {
  const own = { w: f.w, h: f.h };
  Object.assign(f, { w, h });
  change(f);
  Object.assign(f, own);
  // only to the right and down, so that nothing moves away under the pointer
  for (const [x, y] of [...f.items.flatMap(extent), ...f.inst.map((i): P => [i.x, i.y])])
    ((f.w = Math.max(f.w, Math.min(w, Math.ceil(x - 1e-6)))), (f.h = Math.max(f.h, Math.min(h, Math.ceil(y - 1e-6)))));
}
function shift(f: Fig, by: P) {
  for (const s of f.items) s.p = moved(s, by);
  for (const i of f.inst) ((i.x += by[0]), (i.y += by[1]));
  if (f.o) f.o = [f.o[0] + by[0], f.o[1] + by[1]];
}
/** How many squares are left free beside zero, for the numbers. */
const edge = (f: Fig) => Math.ceil(1 / (f.u ?? 1));
/** How many squares there are across and up. With numbers they are counted from zero. */
export const span = (f: Fig): P => (f.o ? [f.w - f.o[0], f.o[1]] : [f.w, f.h]);
/** Sets how many squares there are across and up: at most 200, and never fewer than what is drawn needs. */
export function setSpan(f: Fig, to: P) {
  const all = f.items.flatMap(extent),
    [x0, y0] = f.o ?? [0, 0],
    // with numbers it is counted from zero: to the right, and up
    [nx, ny] = ([0, 1] as const).map((k) =>
      Math.max(Math.min(200, Math.max(1, Math.round(to[k]))), ...all.map((p) => Math.ceil((f.o && k ? y0 - p[1] : p[k] - (k ? 0 : x0)) - 1e-6))),
    );
  if (!f.o) return void ((f.w = nx), (f.h = ny));
  // zero stands as far from the edge as its numbers need, and no farther
  const e = edge(f);
  shift(f, [e - x0, ny - y0]);
  f.w = e + nx;
  f.h = ny + e;
}
/** How small and how large a square can be on the paper, in centimeters. */
export const SQUARE = [0.2, 3];
/** Makes the squares smaller or larger. There stay as many, and what is drawn stays on their corners, so all its sizes stay as they are. */
export function squareSize(f: Fig, u: number) {
  const n = span(f);
  f.u = Math.min(SQUARE[1], Math.max(SQUARE[0], Math.round(u * 100) / 100));
  setSpan(f, n);
}
/** Numbers along x and y, in a margin of their own beside the squares. There are only positive ones, so zero is at the lower left of everything. */
export function numbers(f: Fig, on: boolean) {
  if (on == !!f.o) return;
  const e = edge(f),
    [x, y] = f.o ?? [-e, f.h];
  delete f.o;
  shift(f, [-x, 0]);
  f.w -= x;
  f.h = on ? y + e : y;
  if (on) f.o = [e, y];
  fit(f);
}

/* ----- what is in a figure ----- */
/** The two points at the ends of a line, or of one side of a shape. */
export const ends = (s: Item, side = 0): [number, number] => [s.at![side]!, s.at![(side + 1) % s.at!.length]!];
/** All straight lines, also the sides of shapes. */
export const allLines = (f: Fig) => f.items.filter(straight).flatMap((s) => lines(s).map((l, side) => ({ s, side, l, e: ends(s, side) })));
/** The points on a line, in their order from one end to the other. */
export function pointsOn(f: Fig, s: Item, side = 0): number[] {
  const [a, b] = lines(s)[side] ?? s.p,
    [i, j] = ends(s, side);
  if (s.bend) return [i, j];
  const within = f.items.filter(
    (q) => q.t == "pt" && q.id != i && q.id != j && [a, b].every((e) => dist(q.p[0], e) > NEAR) && dist(q.p[0], foot(q.p[0], a, b)) < NEAR,
  );
  return [i, ...within.sort((p, q) => dist(a, p.p[0]) - dist(a, q.p[0])).map((q) => q.id), j];
}
/** The line on which both points lie. */
export const lineWith = (f: Fig, a: number, b: number) => allLines(f).find(({ s, side }) => [a, b].every((i) => pointsOn(f, s, side).includes(i)));
/** The section of a line, or the side of a shape, that is nearest to a place. */
export function partAt(f: Fig, s: Item, p: P): [number, number] {
  const l = lines(s).map((e) => dist(p, foot(p, ...e))),
    on = pointsOn(f, s, Math.max(0, l.indexOf(Math.min(...l)))),
    d = on.slice(1).map((b, i) => dist(p, foot(p, spot(f, on[i]), spot(f, b))));
  const i = d.indexOf(Math.min(...d));
  return [on[i], on[i + 1]];
}
/** The angles at a point, each as a point on its first side, the point itself, and one on its second side. Counted against the clock, it is the inner one. */
export function anglesAt(f: Fig, v: number): [number, number, number][] {
  const o = spot(f, v),
    rays: { i: number; deg: number }[] = [];
  for (const { e, l } of allLines(f)) {
    if (dist(o, foot(o, ...l)) > NEAR) continue;
    for (const i of e) {
      const p = spot(f, i),
        deg = (heading(o, p) + 360) % 360;
      if (i == v || dist(p, o) < NEAR || rays.some((r) => Math.abs(((r.deg - deg + 540) % 360) - 180) < 0.01)) continue;
      rays.push({ i, deg });
    }
  }
  rays.sort((a, b) => a.deg - b.deg);
  return rays.flatMap((a, k) =>
    rays.slice(k + 1).flatMap((b): [number, number, number][] => {
      const w = b.deg - a.deg;
      return Math.abs(w - 180) < 0.01 ? [] : [w < 180 ? [a.i, v, b.i] : [b.i, v, a.i]];
    }),
  );
}
/** The angles of a shape, at every corner between its own two sides. */
export const corners = (f: Fig, s: Item): [number, number, number][] =>
  s.at!.map((v, i) => {
    const [a, b] = [s.at!.at(i - 1)!, s.at![(i + 1) % s.at!.length]!];
    return sweep(spot(f, v!), spot(f, a), spot(f, b)) > 180 ? [b, v!, a] : [a, v!, b];
  });
/** The mark that an angle has. */
export const markOf = (f: Fig, [a, v, b]: number[], out = false) =>
  f.items.find((s) => {
    if (!(s.t == "right" || (s.t == "ang" && s.bare)) || s.at![0] != v || !!s.out != out) return false;
    const to = (i: number) => (heading(spot(f, v), spot(f, i)) + 360) % 360,
      like = (i: number, j: number) => Math.abs(((to(i) - to(j) + 540) % 360) - 180) < 0.01,
      [, m, n] = s.at! as number[];
    return (like(a, m) && like(b, n)) || (like(a, n) && like(b, m));
  });
/** What is written or marked on a side or a section. */
export const noteOf = (f: Fig, a: number, b: number) => f.items.find((s) => s.t == "seg" && s.bare && s.at!.includes(a) && s.at!.includes(b));
/** The letters of points, one after the other. */
export const letters = (f: Fig, l: (number | null)[]) => l.map((i) => (i == null ? "" : (get(f, i)?.n ?? ""))).join("");
const KIND: Partial<Record<Item["t"], string>> = { lab: "Label", ell: "Ellipse", curve: "Curve", circ: "Circle", arc: "Arc", sect: "Sector" };
/** What a shape is, in a word. */
export const kindOf = (s: Item) =>
  s.t == "pt" ? "Point" : s.t == "vec" ? "Vector" : s.t == "seg" ? (s.bend ? "Arc" : "Line") : s.t == "ang" || s.t == "right" ? "Angle" : (KIND[s.t] ?? (s.p.length == 3 ? "Triangle" : isRect(s.p) ? "Rectangle" : "Polygon")); // prettier-ignore
export function nameOf(f: Fig, s: Item): string {
  if (s.t == "lab") return `Label ${s.n ?? ""}`.trim();
  if (ROUND.includes(s.t)) return `${kindOf(s)} around ${letters(f, s.at!.slice(0, 1))}`;
  if (s.t == "ang" || s.t == "right") return `Angle ${letters(f, [s.at![1], s.at![0], s.at![2]])}`;
  return `${kindOf(s)} ${s.t == "pt" ? (s.n ?? "") : letters(f, s.at ?? [])}`.trim();
}

/** What a part of what is chosen is: one point, two for a side or a section, three for an angle. */
export type Part = number[];
export const partName = (f: Fig, p: Part) => `${["", "Point", "Line", "Angle"][p.length]} ${letters(f, p)}`;
/** How steep a line is: how far it goes up for one to the right. An upright one has no slope. */
export { slope } from "./geo";
export function area(p: P[]) {
  return Math.abs(p.reduce((n, a, i) => n + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0)) / 2;
}

/** What is chosen: shapes, or one part of a shape. out: of an angle, the outer one. area: a closed area between lines, by its corners. */
export type Pick = { sel: number[]; part: Part; out?: boolean; area?: Area };
export const NONE: Pick = { sel: [], part: [] };
/** The things themselves that are chosen: the shape, or the one point of it. */
export const aimed = (k: Pick) => (k.part.length == 1 ? k.part : k.sel);
/** The mark of an angle stands for the angle. */
export function pickOf(f: Fig, id: number): Pick {
  const s = get(f, id);
  if (!s) return NONE;
  if (s.t != "right" && !(s.t == "ang" && s.bare)) return { sel: [id], part: [] };
  const [v, a, b] = s.at as number[];
  return { sel: [v], part: s.out ? [b, v, a] : [a, v, b], out: s.out };
}
/** Only what is still there stays chosen. */
export const still = (f: Fig, k: Pick): Pick => {
  const has = (i: number) => !!get(f, i);
  if (k.area) return k.area.at.every(has) && (fillOf(f, k.area) || areas(f).some((a) => sameArea(a, k.area!))) ? k : NONE;
  return k.part.every(has) && k.sel.every(has) ? k : { sel: k.sel.filter(has), part: [] };
};
/** What follows from a point, and what it shares a line or shape with: it isn't drawn to that itself. */
export function tied(f: Fig, id: number): number[] {
  const near = holders(f, id).filter((s) => !s.bare && s.t != "right");
  return [...new Set([id, ...near.flatMap((s) => [s.id, ...(s.at ?? []).filter((i) => i != null)]), ...f.items.filter((s) => leans(f, s.id, id)).map((s) => s.id)])]; // prettier-ignore
}

/* ----- changing it ----- */
/** Can it be put anywhere, or does it follow from something else? */
export const free = (f: Fig, id: number) => !get(f, id)!.on && !get(f, id)!.x;
/** Puts a point somewhere else. One that lies on a line slides along it, and a rectangle stays one. */
export function drag(f: Fig, id: number, to: P, loose = false) {
  const q = get(f, id)!;
  pin(id);
  if (loose && q.on) delete q.on;
  if (q.x) return;
  if (q.on) return void (q.on = [q.on[0], along(get(f, q.on[0])!, to)]);
  const r = f.items.find((s) => s.t == "poly" && !s.bare && s.at!.includes(id) && isRect(s.p));
  if (!r || loose) return void (q.p = [to]);
  const i = r.at!.indexOf(id),
    [n, o, l] = [1, 2, 3].map((k) => (i + k) % 4),
    now = [...r.p];
  now[i] = to;
  now[n] = foot(to, r.p[o], r.p[n], false);
  now[l] = foot(to, r.p[o], r.p[l], false);
  setTo(f, r, now);
}
/** A shape takes these places, and its points with it. */
export function setTo(f: Fig, s: Item, p: P[]) {
  s.at?.forEach((i, k) => i != null && free(f, i) && (get(f, i)!.p = [p[k]]));
  if (!s.at || ROUND.includes(s.t)) s.p = p;
}
/** Moves, turns, enlarges or mirrors shapes. What shares a point with them follows. */
export function place(f: Fig, ids: number[], to: (p: P) => P, line?: [P, P]) {
  const own = f.items.filter((s) => ids.includes(s.id)),
    points = new Set([...own.filter((s) => s.t == "pt").map((s) => s.id), ...own.flatMap((s) => s.at ?? [])]);
  for (const id of points) {
    const q = id != null && get(f, id);
    if (!q) continue;
    const by = [q.on?.[0], ...(q.x ?? [])].filter((i) => i != null);
    if (by.length && by.every((i) => ids.includes(i))) continue;
    delete q.on;
    delete q.x;
    pin(q.id);
    q.p = [to(q.p[0])];
  }
  for (const s of own) {
    if (s.t == "pt") continue;
    if (line && s.bend) s.bend = -s.bend;
    if (!s.at || ROUND.includes(s.t)) s.p = line ? mirror(s, line).p : s.p.map(to);
  }
}
/** Everything that holds together with a point. */
export function piece(f: Fig, id: number): Set<number> {
  const out = new Set([id]);
  for (let n = 0; n != out.size;) {
    n = out.size;
    for (const s of f.items) {
      const l = [s.id, ...(s.at ?? []), s.on?.[0], ...(s.x ?? [])].filter((i): i is number => i != null);
      if (l.some((i) => out.has(i))) l.forEach((i) => out.add(i));
    }
  }
  return out;
}
/** Can one point be put on another? Not when both belong to the same line or shape. */
export const canJoin = (f: Fig, a: number, b: number) =>
  a != b && !holders(f, a).some((s) => s.at!.includes(b)) && !lineWith(f, a, b) && !leans(f, b, a);
/** One point goes to another and is that one from now on; its letter goes. */
function join(f: Fig, a: number, b: number) {
  for (const s of holders(f, a)) s.at = s.at!.map((i) => (i == a ? b : i));
  if (f.hold)
    f.hold = f.hold
      .map((h) => ({ ...h, at: h.at.map((i) => (i == a ? b : i)) }))
      .filter((h) => (h.k == "tang" ? h.at[2] != h.at[3] : new Set(h.at).size == h.at.length));
  const p = spot(f, b);
  for (const s of f.items) if (s.at?.includes(b) && ROUND.includes(s.t)) s.p = [p, ...moved(s, [p[0] - s.p[0][0], p[1] - s.p[0][1]]).slice(1)];
  const q = get(f, b)!;
  if (!get(f, a)!.hide) delete q.hide;
  // two lines between the same two points are one
  const twice = new Set<number>();
  f.items.forEach((s, i) => {
    if (
      s.t == "seg" &&
      !s.bend &&
      !s.bare &&
      f.items.slice(0, i).some((x) => x.t == "seg" && !x.bend && !x.bare && s.at!.every((k) => x.at!.includes(k)))
    )
      twice.add(s.id);
  });
  f.items = f.items.filter((s) => s.id != a && !twice.has(s.id));
}
/** Attaches a point to another one: what hangs on it moves along as it is. In one and the same piece only the point goes. */
export function attach(f: Fig, a: number, b: number) {
  if (!canJoin(f, a, b)) return;
  const l = piece(f, a),
    [p, q] = [spot(f, a), spot(f, b)];
  if (!l.has(b)) for (const s of f.items) if (l.has(s.id)) s.p = moved(s, [q[0] - p[0], q[1] - p[1]]);
  join(f, a, b);
  settle(f);
}
/** A point was let go here: on another one it becomes that one, and on a line it stays on it. */
export function drop(f: Fig, id: number): number {
  const q = get(f, id)!,
    other = f.items.find((s) => s.t == "pt" && s.id != id && dist(s.p[0], q.p[0]) < NEAR && canJoin(f, id, s.id));
  if (other) return (join(f, id, other.id), other.id);
  settleOn(f, q);
  return id;
}
/** A new point. Where there already is one it is shown. */
export function addPoint(f: Fig, p: P): number {
  const old = pointAt(f, p);
  if (old) return (delete old.hide, old.id);
  const q = put(f, { t: "pt", p: [p], n: nextLetter(f) });
  settleOn(f, q);
  return q.id;
}
/** The lines that end in one point get points of their own, a little apart. */
export function separate(f: Fig, id: number) {
  const q = get(f, id)!,
    before = marksHold(f);
  holders(f, id)
    .filter((s) => !s.bare && s.t != "right")
    .slice(q.on || q.x ? 0 : 1)
    .forEach((s) => {
      const c = ROUND.includes(s.t) ? null : center([{ ...s, p: s.p.filter((_, i) => s.at![i] != id) }]),
        p = q.p[0],
        l = c ? dist(p, c) : 1,
        k = Math.min(0.6, l / 2) / (l || 1),
        n = put(f, { t: "pt", p: [c ? [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k] : [p[0] + 0.6, p[1]]], n: nextLetter(f), auto: true, ...(q.hide ? { hide: true } : {}) }); // prettier-ignore
      s.at = s.at!.map((i) => (i == id ? n.id : i));
    });
  settle(f);
  prune(f, before);
}
export function makeLine(f: Fig, a: number, b: number): number {
  const l = lineWith(f, a, b);
  return l ? l.s.id : put(f, { t: "seg", at: [a, b], p: [spot(f, a), spot(f, b)] }).id;
}
/** Points in their order around the middle, so that no two sides cross. */
export const around = (f: Fig, l: number[]) => {
  const c = center(l.map((i) => get(f, i)!));
  return [...l].sort((a, b) => heading(c, spot(f, a)) - heading(c, spot(f, b)));
};
/** One shape out of points. Lines that were already there become its sides. */
export function makeShape(f: Fig, at: number[]): number {
  const s = put(f, { t: "poly", at, p: at.map((i) => spot(f, i)) }),
    sides = f.items.filter(
      (x) => x.t == "seg" && !x.bare && !x.bend && at.some((a, i) => x.at!.includes(a) && x.at!.includes(at[(i + 1) % at.length])),
    );
  const c = sides[0]?.c;
  if (c && sides.every((x) => x.c == c)) s.c = c;
  for (const x of sides) {
    apartMarks(f, x);
    f.items.splice(f.items.indexOf(x), 1);
    rehang(f, x.id, [s]);
  }
  return s.id;
}
/** A shape becomes its sides again, as lines. */
export function apart(f: Fig, id: number): number[] {
  const s = get(f, id)!,
    l = s.at!.map((_, i) => {
      const e = ends(s, i),
        x = put(f, { t: "seg", at: e, p: e.map((k) => spot(f, k)) });
      for (const k of ["c", "w", "dash"] as const) if (s[k] != null) Object.assign(x, { [k]: s[k] });
      for (const k of ["tick", "arrow"] as const) if (marksOn(s[k], i)) x[k] = marksOn(s[k], i);
      return x;
    });
  f.items.splice(f.items.indexOf(s), 1);
  rehang(f, id, l);
  return l.map((x) => x.id);
}
/** Cuts one section out of a line, as a line of its own. */
export function cutOut(f: Fig, id: number, [a, b]: Part): number {
  const s = get(f, id)!,
    on = pointsOn(f, s),
    [i, j] = [on.indexOf(a), on.indexOf(b)].sort((x, y) => x - y);
  if (s.t != "seg" || s.bend || i < 0 || (i == 0 && j == on.length - 1)) return id;
  apartMarks(f, s);
  const { id: _, at: __, p: ___, ...look } = s,
    parts = [
      [on[0], on[i]],
      [on[i], on[j]],
      [on[j], on.at(-1)!],
    ],
    made = parts.map((e) => (e[0] == e[1] ? null : put(f, { ...look, at: e, p: e.map((k) => spot(f, k)) })));
  f.items.splice(f.items.indexOf(s), 1);
  for (const k of [on[i], on[j]]) {
    // it is held by what else goes through it, no longer by the line that ends here
    const q = get(f, k)!;
    if (q.on?.[0] == id) delete q.on;
    if (q.x?.includes(id)) {
      const other = get(
        f,
        q.x.find((n) => n != id)!,
      )!;
      delete q.x;
      if (slides(other)) q.on = [other.id, along(other, q.p[0])];
    }
  }
  rehang(f, id, made.filter((x) => x != null)); // prettier-ignore
  return made[1]!.id;
}
/** The marks that lie on lines, before something is taken away. */
const marksHold = (f: Fig) =>
  new Set(
    f.items
      .filter(
        (s) =>
          (s.bare || s.t == "right") && (s.t == "seg" ? lineWith(f, s.at![0]!, s.at![1]!) : [1, 2].every((i) => lineWith(f, s.at![0]!, s.at![i]!))),
      )
      .map((s) => s.id),
  );
/** Marks go with the lines they were on. */
function prune(f: Fig, before: Set<number>) {
  const now = marksHold(f);
  f.items = f.items.filter((s) => !before.has(s.id) || now.has(s.id));
  settle(f);
}
/** Deletes what is chosen: whole shapes, or only a side, a section, the mark of an angle or a point of them. */
export function erase(f: Fig, sel: number[], part: Part = [], out = false) {
  const before = marksHold(f);
  let ids = new Set(sel);
  if (part.length == 3) ids = new Set([markOf(f, part, out)?.id ?? -1]);
  if (part.length == 2) {
    const l = lineWith(f, part[0], part[1]);
    if (!l) return;
    const id = l.s.t == "poly" ? apart(f, l.s.id)[l.side] : l.s.id;
    ids = new Set([cutOut(f, id, part)]);
  }
  if (part.length == 1) ids = new Set(part);
  for (const id of [...ids])
    if (get(f, id)?.t == "pt")
      for (const s of holders(f, id)) {
        // a fill goes with any of its corners
        if (s.t != "poly" || s.bare) ids.add(s.id);
        else if (!ids.has(s.id)) {
          const at = s.at!.filter((i) => i != id);
          f.items.splice(f.items.indexOf(s), 1);
          const { id: _, tick: __, arrow: ___, ...look } = s,
            p = at.map((i) => spot(f, i!));
          put(f, at.length > 2 ? { ...look, at, p } : { ...look, t: "seg", shade: undefined, at, p });
        }
      }
  f.items = f.items.filter((s) => !ids.has(s.id));
  settle(f);
  prune(f, before);
}
/** Gives a point its letter. If another one has it, the two trade. */
export function relabel(f: Fig, id: number, n: string) {
  const q = get(f, id)!,
    t = n.trim().slice(0, 8);
  if (!t || t == q.n) return void (t && delete q.hide);
  const other = f.items.find((s) => s.t == "pt" && s.n == t);
  if (other) other.n = q.n;
  q.n = t;
  delete q.hide;
}
/** The letters of a line or shape, typed as one word. What doesn't have one letter for every point is not taken. */
export function relabelAll(f: Fig, ids: number[], word: string) {
  const l = word.trim().match(LETTERS) ?? [];
  if (l.join("") != word.trim() || l.length != ids.length || new Set(l).size != l.length) return;
  l.forEach((n, i) => relabel(f, ids[i], n));
}
/** Which of two points moves when what is between them changes. */
export const mover = (f: Fig, a: number, b: number) => (free(f, b) ? [a, b] : free(f, a) ? [b, a] : null);
export function setLength(f: Fig, a: number, b: number, l: number) {
  const m = mover(f, a, b);
  if (!m) return;
  const [p, q] = m.map((i) => spot(f, i)),
    k = l / (dist(p, q) || 1);
  // the line stays where it is at its other end
  pin(m[0]);
  drag(f, m[1], [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
}
export function setSlope(f: Fig, a: number, b: number, v: number) {
  const m = mover(f, a, b);
  if (!m) return;
  const [p, q] = m.map((i) => spot(f, i)),
    w = ((q[0] < p[0] ? -1 : 1) * dist(p, q)) / Math.hypot(1, v);
  pin(...m);
  get(f, m[1])!.p = [[p[0] + w, p[1] - w * v]];
}
/** The points that turn when an angle changes: those of its second side, or if they can't, of its first. */
export function turners(f: Fig, [a, v, b]: Part): { ids: number[]; back: boolean } | null {
  for (const [i, back] of [
    [b, false],
    [a, true],
  ] as const) {
    // prettier-ignore
    const l = lineWith(f, v, i);
    if (!l) continue;
    // a line that goes on beyond the point turns as a whole
    const ids = l.e.filter((k) => k != v && (k == i || !l.e.includes(v)));
    if (ids.every((k) => free(f, k)) && !ids.some((k) => l.e.includes(v) && leans(f, v, k))) return { ids, back };
  }
  return null;
}
export function setAngle(f: Fig, part: Part, deg: number) {
  const t = turners(f, part),
    [a, v, b] = part.map((i) => spot(f, i));
  if (!t) return;
  const by = deg - angle(v, a, b);
  pin(part[1], ...t.ids);
  for (const i of t.ids) get(f, i)!.p = [turn(spot(f, i), v, t.back ? -by : by)];
}
/** The straight line that is chosen, as the two places it runs between: a line, a side or a section. */
export function lineOf(f: Fig, k: Pick): [P, P] | null {
  if (k.part.length == 2) return [spot(f, k.part[0]), spot(f, k.part[1])];
  const s = !k.part.length && k.sel.length == 1 && get(f, k.sel[0]);
  return s && straight(s) && s.t != "poly" ? lines(s)[0] : null;
}
/** Where marks for equal and for parallel go, each as its two points: a side or a section, or whole lines without a point between their ends. */
export function marksAt(f: Fig, k: Pick): number[][] {
  if (k.part.length) return k.part.length == 2 ? [k.part] : [];
  const l = k.sel.map((i) => get(f, i));
  return l.every((s) => s && s.t != "poly" && straight(s) && pointsOn(f, s).length == 2) ? l.map((s) => ends(s!)) : [];
}
/** The line or side that ends in both points: it keeps the marks between them itself. Between other points they are a note. */
const ownLine = (f: Fig, a: number, b: number) => {
  const l = lineWith(f, a, b);
  return l && l.e.includes(a) && l.e.includes(b) ? l : null;
};
/** How many marks of a kind there are between two points. */
export function marksBetween(f: Fig, [a, b]: number[], what: "tick" | "arrow"): number {
  const l = ownLine(f, a, b);
  return (l ? marksOn(l.s[what], l.side) : 0) || marksOn(noteOf(f, a, b)?.[what], 0);
}
/** Sets how many marks for equal or for parallel there are between two points, 0 to 3. There are marks of one kind only. */
export function setMarks(f: Fig, [a, b]: number[], what: "tick" | "arrow", n: number) {
  const l = ownLine(f, a, b),
    x = noteOf(f, a, b) ?? (!l && n ? put(f, { t: "seg", bare: true, at: [a, b], p: [spot(f, a), spot(f, b)] }) : undefined);
  if (l) Object.assign(l.s, marked(l.s, what, l.side, n));
  if (!x) return;
  delete x.tick;
  delete x.arrow;
  if (!l && n) x[what] = n;
  else if (blank(x)) f.items.splice(f.items.indexOf(x), 1);
}
/** A note that says nothing any more is not kept. */
const blank = (x: Item) => !x.n && !x.tick && !x.arrow && !x.say;
/** Does it write this about itself: its name, its length, its slope, where it is, or how large it is? */
export const says = (x: Item | undefined, what: string) => !!x?.say?.includes(what);
/** Lets a line, a point or the mark of an angle write something about itself, or not any more. */
export function setSays(f: Fig, x: Item, what: string, on: boolean) {
  const l = [...(x.say ?? []).filter((w) => w != what), ...(on ? [what] : [])];
  if (l.length) x.say = l;
  else delete x.say;
  if (x.bare && x.t == "seg" && blank(x)) f.items.splice(f.items.indexOf(x), 1);
}
/** The lines that are chosen, each as its two points: a side or a section, or whole straight lines. */
export function linesAt(f: Fig, k: Pick): number[][] {
  if (k.part.length) return k.part.length == 2 ? [k.part] : [];
  const l = k.sel.map((i) => get(f, i));
  return l.every((s) => s && s.t != "poly" && straight(s)) ? l.map((s) => ends(s!)) : [];
}
/** What writes about the line between two points: the line that ends in both, or else a note between them. */
const sayer = (f: Fig, a: number, b: number) => {
  const l = ownLine(f, a, b);
  return l && l.s.t != "poly" ? l.s : noteOf(f, a, b);
};
export const saysBetween = (f: Fig, [a, b]: number[], what: string) => says(sayer(f, a, b), what);
export function setSaysBetween(f: Fig, [a, b]: number[], what: string, on: boolean) {
  const x = sayer(f, a, b) ?? (on ? put(f, { t: "seg", bare: true, at: [a, b], p: [spot(f, a), spot(f, b)] }) : undefined);
  if (x) setSays(f, x, what, on);
}
/** Marks an angle with an arc or as a right one, or takes its mark away. With deg its size is written at the arc. Its words stay. */
export function markAngle(f: Fig, [a, v, b]: Part, out: boolean, t: "ang" | "right" | null, deg = false) {
  const old = markOf(f, [a, v, b], out);
  if (old) f.items.splice(f.items.indexOf(old), 1);
  if (!t) return;
  const arc = t == "ang" ? { bare: true, ...(old?.n ? { n: old.n } : {}), ...(old?.c ? { c: old.c } : {}), ...(deg ? { say: ["deg"] } : {}) } : {};
  put(f, { t, p: [spot(f, v), spot(f, a), spot(f, b)], ...arc, ...(out ? { out: true } : {}) });
}
/** The lines that are joined end to end with a line, itself among them: together they are one shape. */
export function joined(f: Fig, id: number): number[] {
  const line = (s?: Item) => !!s && (s.t == "seg" || s.t == "vec") && !s.bare,
    all = new Set([id]);
  if (!line(get(f, id))) return [id];
  for (let n = 0; n != all.size;) {
    n = all.size;
    const ends = new Set(f.items.filter((s) => all.has(s.id)).flatMap((s) => s.at ?? []));
    for (const s of f.items) if (line(s) && s.at?.some((i) => ends.has(i))) all.add(s.id);
  }
  return f.items.filter((s) => all.has(s.id)).map((s) => s.id);
}
/** The line that halves an angle: dashed, from its point. */
export function bisect(f: Fig, [a, v, b]: Part, out = false) {
  const o = spot(f, v),
    to = (i: number) => dist(spot(f, i), o) || 1,
    h: P = [(spot(f, a)[0] - o[0]) / to(a) + (spot(f, b)[0] - o[0]) / to(b), (spot(f, a)[1] - o[1]) / to(a) + (spot(f, b)[1] - o[1]) / to(b)],
    k = ((out ? -1 : 1) * Math.hypot(...h)) / (4.5 / (f.u ?? 1));
  // of a straight angle no side is the inner one
  if (Math.abs(k) < 1e-6) return;
  const end: P = [o[0] + h[0] / k, o[1] + h[1] / k],
    q = pointAt(f, end) ?? put(f, { t: "pt", p: [end], n: nextLetter(f), auto: true });
  put(f, { t: "seg", at: [v, q.id], p: [o, end], dash: true });
  // the line stands before its point, as with every line that is drawn
  if (f.items.at(-2) == q) f.items.splice(-2, 2, f.items.at(-1)!, q);
  hold(f, { k: "bis", at: [a, b, v, q.id] });
}
/** The angles between two chosen lines that share a point: one where they end in it, four where they cross. */
export function anglesBetween(f: Fig, k: Pick): Part[] {
  const l = k.part.length || k.sel.length != 2 ? [] : k.sel.map((i) => get(f, i)).filter((s) => s != null && straight(s) && s.t != "poly");
  if (l.length != 2) return [];
  const [p, q] = l.map((s) => ({ on: pointsOn(f, s!), e: ends(s!) as number[] })),
    v = p.on.find((i) => q.on.includes(i));
  return v == null ? [] : anglesAt(f, v).filter((x) => [[p, q], [q, p]].some(([m, n]) => m.e.includes(x[0]) && n.e.includes(x[2]))); // prettier-ignore
}
/** What lies in a frame as a whole: shapes, lines and labels, and points that belong to none of them. Marks, shades and crossings go with what they are on. */
export function framed(f: Fig, a: P, b: P): number[] {
  const within = (p: P) => [0, 1].every((k) => p[k] >= Math.min(a[k], b[k]) - NEAR && p[k] <= Math.max(a[k], b[k]) + NEAR),
    held = new Set(f.items.flatMap((s) => (s.t == "pt" ? [] : (s.at ?? []))));
  // a crossing follows from what crosses there: it is not a thing of its own to choose
  return f.items.filter((s) => !s.bare && s.t != "right" && !held.has(s.id) && !(s.x && s.auto) && extent(s).every(within)).map((s) => s.id);
}
/* ----- the closed areas between lines ----- */
/** A closed area: the points at its corners in their order around it, and for every side what it runs along, as arc says it of a shade. */
export type Area = { at: number[]; arc?: number[] };
/** The shade of an area: a shape without lines of its own, on the corners of the area. */
const fill = (s: Item) => s.t == "poly" && !!s.bare;
const areaOf = (s: Item): Area => ({ at: s.at as number[], ...(s.arc ? { arc: s.arc } : {}) });
/** An area in one way of writing it, wherever one begins to count its corners. */
const key = (a: Area) => a.at.map((_, k) => a.at.map((_, i) => `${a.at[(i + k) % a.at.length]}:${a.arc?.[(i + k) % a.at.length] ?? 0}`).join()).sort()[0]; // prettier-ignore
export const sameArea = (a: Area, b: Area) => a.at.length == b.at.length && key(a) == key(b);
/** This near to the way along something round, a point lies on it. */
const ON = 3e-3;
/** Where a place lies along a way of short steps: the number of the step and how far along it. Beside the way it lies nowhere. */
function placeOn({ path, closed }: { path: P[]; closed: boolean }, p: P): number | null {
  let best = ON,
    at: number | null = null;
  for (let i = closed ? 0 : 1; i < path.length; i++) {
    const [a, b] = [path.at(i - 1)!, path[i]],
      q = foot(p, a, b);
    if (dist(p, q) < best) ((best = dist(p, q)), (at = (i + path.length - 1 + Math.min(1, dist(a, q) / (dist(a, b) || 1))) % path.length));
  }
  return at;
}
/** The steps between two places along a way, forward; around a closed one it goes on past its beginning. */
function stretch({ path, closed }: { path: P[]; closed: boolean }, from: number, to: number): P[] | null {
  if (to < from + 1e-9 && !closed) return null;
  const end = to < from + 1e-9 ? to + path.length : to,
    out: P[] = [];
  for (let k = Math.floor(from + 1e-9) + 1; k < end - 1e-9; k++) out.push(path[k % path.length]);
  return out;
}
/** The way along the side of an area from one corner to the next, without the next: one place if it is straight, short steps if it runs along something round. */
function sideWay(f: Fig, a: Area, i: number): P[] {
  const [u, v] = [spot(f, a.at[i]), spot(f, a.at[(i + 1) % a.at.length])],
    way = a.arc?.[i] ?? 0,
    s = way ? get(f, Math.abs(way)) : null,
    t = s ? trace(s) : null,
    [from, to] = t ? [placeOn(t, u), placeOn(t, v)] : [null, null];
  if (!t || from == null || to == null) return [u];
  // with its number below zero it is walked against the way the shape is drawn
  return [u, ...((way > 0 ? stretch(t, from, to) : stretch(t, to, from)?.reverse()) ?? [])];
}
/** The way around an area, with every round side in short straight steps. */
export const border = (f: Fig, a: Area): P[] => a.at.flatMap((_, i) => sideWay(f, a, i));
const twice = (p: P[]) => p.reduce((n, q, i) => n + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0);
const inPath = (p: P, l: P[]) => l.reduce((n, u, i) => { const v = l[(i + 1) % l.length]; return u[1] > p[1] != v[1] > p[1] && p[0] < u[0] + ((p[1] - u[1]) / (v[1] - u[1])) * (v[0] - u[0]) ? !n : n; }, false); // prettier-ignore
export const areaSize = (f: Fig, a: Area) => Math.abs(twice(border(f, a))) / 2;
/** How long the way around an area is. */
export const areaRound = (f: Fig, a: Area) => border(f, a).reduce((n, q, i, p) => n + dist(q, p[(i + 1) % p.length]), 0);
/** The closed areas that the lines and shapes of a figure cut out. A straight line is cut at the points on it, and so is everything round: a circle, an ellipse, an arc, a sector, a bent line, a curve. */
export function areas(f: Fig): Area[] {
  type Half = { from: number; to: number; way: number; path: P[]; back: Half };
  const halves: Half[] = [],
    had = new Set<string>(),
    edge = (a: number, b: number, way: number, path: P[]) => {
      const h = { from: a, to: b, way, path } as Half;
      h.back = { from: b, to: a, way: -way, path: [...path].reverse(), back: h };
      halves.push(h, h.back);
    };
  for (const { s, side } of allLines(f))
    pointsOn(f, s, side).forEach((b, i, on) => {
      const a = on[i - 1];
      // two lines that lie on each other are one way
      if (!i || had.has(a + ">" + b)) return;
      had.add(a + ">" + b).add(b + ">" + a);
      edge(a, b, 0, [spot(f, a), spot(f, b)]);
    });
  for (const s of f.items) {
    const t = straight(s) || s.t == "pt" ? null : trace(s);
    if (!t) continue;
    // along it from every point on it to the next; around a closed one from the last on to the first
    const on = f.items.flatMap((q) => (q.t == "pt" ? [{ q, at: placeOn(t, q.p[0]) }] : [])).filter((x) => x.at != null).sort((x, y) => x.at! - y.at!); // prettier-ignore
    on.forEach((x, i) => {
      const y = on[(i + 1) % on.length];
      if (on.length > 1 && (t.closed || i < on.length - 1)) edge(x.q.id, y.q.id, s.id, [x.q.p[0], ...stretch(t, x.at!, y.at!)!, y.q.p[0]]);
    });
  }
  // a line that ends in nothing is around no area
  for (let again = true; again;) {
    again = false;
    for (const v of new Set(halves.map((h) => h.from))) {
      const out = halves.filter((h) => h.from == v);
      if (out.length > 1) continue;
      for (const h of out) halves.splice(0, halves.length, ...halves.filter((x) => x != h && x != h.back));
      again = true;
    }
  }
  // around every point the ways that leave it, against the clock: who always takes the next one to the right walks around one area
  const round = new Map<number, Half[]>(),
    leaves = (h: Half) => (heading(h.path[0], h.path[1]) + 360) % 360;
  for (const h of halves) round.set(h.from, [...(round.get(h.from) ?? []), h]);
  for (const l of round.values()) l.sort((a, b) => leaves(a) - leaves(b));
  const gone = new Set<Half>(),
    out: Area[] = [];
  for (const first of halves) {
    const walk: Half[] = [];
    for (let h = first; !gone.has(h);) {
      gone.add(h);
      walk.push(h);
      const n = round.get(h.to)!;
      h = n[(n.indexOf(h.back) + n.length - 1) % n.length];
    }
    // the walk around the outside of everything turns the other way; shortcut: an area with a line across to something inside it is left out
    if (!walk.length || new Set(walk.map((h) => h.from)).size != walk.length || twice(walk.flatMap((h) => h.path.slice(0, -1))) > -1e-9) continue;
    // a point where the way goes straight on, or on along the same round shape, is no corner
    const p = walk.map((h) => h.path[0]),
      at = (i: number) => p[(i + p.length) % p.length],
      corner = walk.filter(
        (h, i) => h.way != walk[(i + walk.length - 1) % walk.length].way || (!h.way && angle(at(i), at(i - 1), at(i + 1)) < 180 - 1e-6),
      );
    if (corner.length > 1) out.push({ at: corner.map((h) => h.from), ...(corner.some((h) => h.way) ? { arc: corner.map((h) => h.way) } : {}) });
  }
  return out;
}
/** The area one points into: the smallest one around that place, also a shaded one that lines have cut since. */
export function areaAt(f: Fig, p: P): Area | null {
  const all = [...areas(f), ...f.items.filter(fill).map(areaOf)].filter((a) => inPath(p, border(f, a)));
  return all.sort((a, b) => areaSize(f, a) - areaSize(f, b))[0] ?? null;
}
/** The shape that an area is, if its lines are those of one shape alone. */
export const shapeOf = (f: Fig, a: Area) =>
  a.arc ? undefined : f.items.find((s) => s.t == "poly" && !s.bare && s.at!.length == a.at.length && a.at.every((i) => s.at!.includes(i)));
export const fillOf = (f: Fig, a: Area) => f.items.find((s) => fill(s) && sameArea(areaOf(s), a));
/** What a click inside something chooses: the smallest area around that place, or the shape that it is. A circle, an ellipse or a sector that nothing cuts there is itself. */
export function inside(f: Fig, p: P): Pick {
  const a = areaAt(f, p),
    size = (s: Item) => Math.abs(twice(trace(s)!.path)) / 2,
    [round] = f.items.filter((s) => s.t != "pt" && trace(s)?.closed && inPath(p, trace(s)!.path)).sort((x, y) => size(x) - size(y)),
    s = a && shapeOf(f, a);
  if (round && (!a || size(round) < areaSize(f, a) - 1e-9)) return { sel: [round.id], part: [] };
  return s ? { sel: [s.id], part: [] } : a ? { sel: [], part: [], area: a } : NONE;
}
/** The lines and curves that alone are around an area, when nothing else cuts it out: they are moved with it. */
export function rimOf(f: Fig, a: Area): number[] | null {
  const ids = a.at.map((u, i) => {
    const v = a.at[(i + 1) % a.at.length],
      l = a.arc?.[i] ? null : lineWith(f, u, v),
      s = a.arc?.[i] ? get(f, Math.abs(a.arc[i])) : l && l.e.includes(u) && l.e.includes(v) && pointsOn(f, l.s).length == 2 ? l.s : null;
    return s?.t == "seg" || s?.t == "curve" ? s.id : -1;
  });
  const lines = ids.filter((i) => get(f, i)?.t == "seg"),
    all = lines.length ? joined(f, lines[0]) : [];
  return !ids.includes(-1) && all.length == lines.length && lines.every((i) => all.includes(i)) ? [...new Set(ids)].sort((x, y) => x - y) : null;
}
/** Does the side of an area still run along what it ran along? */
function sideHolds(f: Fig, a: Area, i: number): boolean {
  const [u, v] = [a.at[i], a.at[(i + 1) % a.at.length]],
    way = a.arc?.[i] ?? 0,
    s = way ? get(f, Math.abs(way)) : null,
    t = s ? trace(s) : null,
    [from, to] = t ? [placeOn(t, spot(f, u)), placeOn(t, spot(f, v))] : [null, null];
  if (!way) return !!lineWith(f, u, v);
  return from != null && to != null && (t!.closed || (way > 0 ? from < to : to < from));
}
const round3 = (p: P[]) => p.map((q) => q.map((v) => Math.round(v * 1000) / 1000) as P);
/** Shades an area and gives the shade its color, or takes the shade away. */
export function setFill(f: Fig, a: Area, look: { shade?: boolean; c?: number }) {
  const old = fillOf(f, a),
    bent = a.arc ? { arc: a.arc, rim: round3(border(f, a)) } : {};
  if (look.shade == false) return void (old && f.items.splice(f.items.indexOf(old), 1));
  Object.assign(
    old ?? put(f, { t: "poly", bare: true, shade: true, at: a.at, p: a.at.map((i) => spot(f, i)), ...bent }),
    look.c == null ? {} : { c: look.c },
  );
}
/** How far a line from the first to the last of some places has to be bent to go through all of them; null if they don't lie on one circle. */
function bendOf(path: P[]): number | null {
  const [a, q, b] = [path[0], path[path.length >> 1], path[path.length - 1]],
    d = 2 * (a[0] * (q[1] - b[1]) + q[0] * (b[1] - a[1]) + b[0] * (a[1] - q[1]));
  if (Math.abs(d) < 1e-9) return null;
  const sq = (p: P) => p[0] ** 2 + p[1] ** 2,
    o: P = [
      (sq(a) * (q[1] - b[1]) + sq(q) * (b[1] - a[1]) + sq(b) * (a[1] - q[1])) / d,
      (sq(a) * (b[0] - q[0]) + sq(q) * (a[0] - b[0]) + sq(b) * (q[0] - a[0])) / d,
    ],
    r = dist(o, a);
  if (path.some((p) => Math.abs(dist(p, o) - r) > ON)) return null;
  // the middle of the arc lies straight across from the middle between its ends, on the side the places are on
  const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    l = dist(m, o),
    way: P = l > 1e-9 ? [(m[0] - o[0]) / l, (m[1] - o[1]) / l] : [(a[1] - b[1]) / (2 * r), (b[0] - a[0]) / (2 * r)],
    side = (p: P) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])),
    top: P = [o[0] + way[0] * r, o[1] + way[1] * r];
  return bent({ id: 0, t: "seg", p: [a, b] }, side(top) == side(q) ? top : [o[0] - way[0] * r, o[1] - way[1] * r]);
}
/** An area becomes a shape of its own, with points of its own on the corners; it takes the shade of the area along. What it was cut out of stays as it is. With round sides it is lines joined end to end, bent where a side is an arc, and a curve of its own where a side is rounder than that: a shape has straight sides only. */
export function lift(f: Fig, a: Area): number[] {
  const old = fillOf(f, a),
    look = { ...(old ? { shade: true } : {}), ...(old?.c ? { c: old.c } : {}) },
    dot = (p: P) => put(f, { t: "pt", p: [p], n: nextLetter(f), auto: true }).id,
    // every side as it runs, and where it turns a sharp corner it is two
    ways = a.at.flatMap((_, i) => {
      const p = [...sideWay(f, a, i), spot(f, a.at[(i + 1) % a.at.length])],
        cut = [0, ...p.flatMap((_, k) => (k && k < p.length - 1 && angle(p[k], p[k - 1], p[k + 1]) < 155 ? [k] : [])), p.length - 1];
      return cut.slice(1).map((k, n) => p.slice(cut[n], k + 1));
    });
  if (old) f.items.splice(f.items.indexOf(old), 1);
  if (!a.arc) {
    const at = a.at.map((i) => dot(spot(f, i)));
    return [put(f, { t: "poly", at, p: at.map((i) => spot(f, i)), ...look }).id];
  }
  const at = ways.map((p) => dot(p[0])),
    ids = ways.map((p, i) => {
      const ends = { at: [at[i], at[(i + 1) % at.length]], p: [p[0], p[p.length - 1]] },
        bend = p.length > 2 ? bendOf(p) : 0;
      if (bend != null) return put(f, { t: "seg", ...ends, ...(bend ? { bend } : {}) }).id;
      // a curve through some of its places, both ends among them
      const every = Math.ceil(p.length / 24);
      return put(f, { t: "curve", p: p.filter((_, k) => k % every == 0 || k == p.length - 1) }).id;
    }),
    made: Area = { at, arc: ids.map((id, i) => (ways[i].length > 2 ? id : 0)) };
  if (old) put(f, { t: "poly", bare: true, at, p: at.map((i) => spot(f, i)), ...look, arc: made.arc, rim: round3(border(f, made)) });
  return ids;
}
/** The angle one points into: near a point, between two of its lines. */
export function angleAt(f: Fig, p: P, reach: number): Part | null {
  const near = f.items.filter((s) => s.t == "pt" && dist(s.p[0], p) < reach).sort((a, b) => dist(a.p[0], p) - dist(b.p[0], p));
  for (const {
    id,
    p: [o],
  } of near) {
    const wide = (x: number[]) => sweep(o, spot(f, x[0]), spot(f, x[2])),
      [found] = anglesAt(f, id).filter((x) => sweep(o, spot(f, x[0]), p) < wide(x)).sort((x, y) => wide(x) - wide(y)); // prettier-ignore
    if (found) return found;
  }
  return null;
}
/** Writes words beside a side or a section, or takes them away. */
export function note(f: Fig, a: number, b: number, n: string) {
  const x = noteOf(f, a, b);
  if (x) {
    x.n = n;
    if (blank(x)) f.items.splice(f.items.indexOf(x), 1);
  } else if (n) put(f, { t: "seg", bare: true, at: [a, b], p: [spot(f, a), spot(f, b)], n });
}
/** What a tool draws, from one place to another. Returns what is chosen then. */
export function add(f: Fig, tool: string, a: P, b: P): number {
  if (tool == "pt") return addPoint(f, a);
  return put(f, { ...drawn(tool, a, b), ...(tool == "lab" ? { n: "" } : {}) }).id;
}
