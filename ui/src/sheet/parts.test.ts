import { expect, test } from "vitest";
import {
  angle,
  cropped,
  dist,
  foot,
  lines,
  newFig,
  onPaper,
  said,
  same,
  seen,
  snap,
  straight,
  wordsAt,
  written,
  type Fig,
  type Item,
  type P,
  buttonsAt,
  reach,
} from "./geo";
import {
  NONE,
  add,
  addPoint,
  allLines,
  angleAt,
  areaAt,
  areaSize,
  areas,
  anglesBetween,
  anglesAt,
  apart,
  area,
  attach,
  bisect,
  canJoin,
  corners,
  drag,
  drop,
  ends,
  erase,
  fillOf,
  fit,
  framed,
  get,
  inside,
  joined,
  lift,
  lineOf,
  lineWith,
  makeLine,
  makeShape,
  markAngle,
  markOf,
  marksAt,
  marksBetween,
  nameOf,
  note,
  noteOf,
  numbers,
  place,
  partAt,
  pointsOn,
  ready,
  relabel,
  relabelAll,
  rimOf,
  separate,
  setAngle,
  setFill,
  setMarks,
  setSays,
  setSaysBetween,
  saysBetween,
  setLength,
  setSlope,
  slope,
  setSpan,
  shapeOf,
  span,
  squareSize,
  still,
  type Area,
  work,
  hold,
  inRoom,
  heldAt,
  release,
  through,
  stuckNow,
  tangentsFrom,
  unsized,
  type Pick,
} from "./parts";

const line = (f: Fig, a: P, b: P) => {
  let id = 0;
  work(f, (g) => (id = add(g, "seg", a, b)));
  return id;
};
const by = (f: Fig, n: string) => f.items.find((s) => s.t == "pt" && s.n == n)!.id;
const at = (f: Fig, n: string) => get(f, by(f, n))!.p[0];
const near = (p: P, q: P) => expect(dist(p, q)).toBeLessThan(1e-6);
const old = (...items: Omit<Item, "id">[]): Fig => ({ ...newFig(), items: items.map((s, i) => ({ ...s, id: i + 1 })), next: items.length + 1 });

test("two lines that cross stay whole, and the crossing has four angles", () => {
  const f = newFig(),
    ab = line(f, [2, 4], [10, 4]),
    cd = line(f, [6, 1], [6, 9]);
  expect(f.items.filter(straight)).toHaveLength(2);
  expect(nameOf(f, get(f, ab)!)).toBe("Line AB");
  expect(pointsOn(f, get(f, ab)!).map((i) => get(f, i)!.n)).toEqual(["A", "E", "B"]);
  expect(anglesAt(f, by(f, "E"))).toHaveLength(4);
  // it is a point like any other: its dot and its letter are seen in the finished figure too
  expect(seen(f).some((s) => s.n == "E")).toBe(true);
  // when an end moves, the line stays straight and the crossing goes along
  work(f, (g) => drag(g, by(g, "A"), [2, 8]));
  near(at(f, "E"), [6, 6]);
  expect(get(f, cd)!.p).toEqual([[6, 1], [6, 9]]); // prettier-ignore
  // apart from each other there is no crossing any more, and back again there is
  work(f, (g) => place(g, [cd], ([x, y]) => [x + 9, y]));
  expect(f.items.some((s) => s.n == "E")).toBe(false);
  work(f, (g) => place(g, [cd], ([x, y]) => [x - 9, y]));
  near(at(f, "E"), [6, 6]);
});
test("a line is attached as it is, and closing a gap moves only the point", () => {
  const f = newFig();
  work(f, (g) => void ["Q", "W"].forEach((n, i) => relabel(g, addPoint(g, [3 + 4 * i, 3]), n)));
  work(f, (g) => makeLine(g, by(g, "Q"), by(g, "W")));
  const ab = line(f, [10, 5], [13, 9]);
  expect(nameOf(f, get(f, ab)!)).toBe("Line AB");
  work(f, (g) => attach(g, by(g, "A"), by(g, "Q")));
  expect(nameOf(f, get(f, ab)!)).toBe("Line QB");
  near(at(f, "B"), [6, 7]);
  expect(f.items.some((s) => s.n == "A")).toBe(false);
  const [[a, v, b]] = anglesAt(f, by(f, "Q"));
  expect(angle(...([v, a, b].map((i) => get(f, i)!.p[0]) as [P, P, P]))).toBeCloseTo(53.13, 2);
  // a third line closes it: now both ends belong together
  const c = line(f, [6, 7], [8, 6]);
  work(f, (g) => attach(g, get(g, c)!.at![1]!, by(g, "W")));
  near(at(f, "B"), [6, 7]);
  near(at(f, "W"), [7, 3]);
  let id = 0;
  work(f, (g) => (id = makeShape(g, [by(g, "Q"), by(g, "W"), by(g, "B")])));
  expect(nameOf(f, get(f, id)!)).toBe("Triangle QWB");
  expect(f.items.filter((s) => s.t == "seg")).toEqual([]);
  expect(area(get(f, id)!.p)).toBeCloseTo(8);
  // the ends of one line can't be put on each other
  expect(canJoin(f, by(f, "Q"), by(f, "W"))).toBe(false);
});
test("a side, a corner or a section is taken away without the rest", () => {
  const f = newFig();
  let t = 0;
  work(f, (g) => (t = add(g, "tri", [2, 2], [8, 8])));
  expect(nameOf(f, get(f, t)!)).toBe("Triangle ABC");
  expect(corners(f, get(f, t)!)).toHaveLength(3);
  work(f, (g) => note(g, by(g, "A"), by(g, "B"), "5 cm"));
  work(f, (g) => erase(g, [t], [by(g, "B"), by(g, "C")]));
  expect(f.items.filter(straight).map((s) => nameOf(f, s))).toEqual(["Line AB", "Line CA"]);
  expect(noteOf(f, by(f, "A"), by(f, "B"))?.n).toBe("5 cm");
  // words go with their line, and its point with it
  work(f, (g) => erase(g, [lineWith(g, by(g, "A"), by(g, "B"))!.s.id]));
  expect(f.items.map((s) => s.t).sort()).toEqual(["pt", "pt", "seg"]);

  const h = newFig(),
    ab = line(h, [1, 4], [9, 4]);
  line(h, [3, 1], [3, 7]);
  line(h, [6, 1], [6, 7]);
  const on = pointsOn(h, get(h, ab)!);
  expect(on).toHaveLength(4);
  work(h, (g) => erase(g, [ab], [on[1], on[2]]));
  const level = h.items.filter((s) => straight(s) && s.p[0][1] == 4 && s.p[1][1] == 4);
  expect(level.map((s) => s.p.map((p) => p[0]).sort((a, b) => a - b))).toEqual([[1, 3], [6, 9]]); // prettier-ignore
  // a corner of four leaves three
  const q = newFig();
  let r = 0;
  work(q, (g) => (r = add(g, "rect", [1, 1], [5, 4])));
  work(q, (g) => erase(g, [r], [by(g, "C")]));
  expect(q.items.find((s) => s.t == "poly")!.p).toHaveLength(3);
});
test("sizes that are typed: length, slope and angle", () => {
  const f = newFig(),
    ab = line(f, [2, 8], [6, 5]);
  line(f, [2, 8], [7, 8]);
  const [a, b] = ends(get(f, ab)!);
  expect(slope(at(f, "A"), at(f, "B"))).toBeCloseTo(0.75);
  expect(slope([1, 1], [1, 5])).toBeNull();
  work(f, (g) => setLength(g, a, b, 10));
  near(at(f, "B"), [10, 2]);
  work(f, (g) => setSlope(g, a, b, -1));
  expect([slope(at(f, "A"), at(f, "B")), dist(at(f, "A"), at(f, "B"))].map((v) => +v!.toFixed(6))).toEqual([-1, 10]);
  const part = anglesAt(f, a)[0];
  work(f, (g) => setAngle(g, part, 60));
  expect(angle(...([a, part[0], part[2]].map((i) => get(f, i)!.p[0]) as [P, P, P]))).toBeCloseTo(60);
  // where lines cross, the whole line turns, and the crossing stays
  const h = newFig();
  line(h, [2, 5], [10, 5]);
  line(h, [6, 1], [6, 9]);
  const e = by(h, "E");
  work(h, (g) => setAngle(g, anglesAt(g, e)[0], 30));
  near(at(h, "E"), [6, 5]);
  expect(h.items.filter(straight)).toHaveLength(2);
  expect(anglesAt(h, e).map((p) => Math.round(angle(at(h, "E"), get(h, p[0])!.p[0], get(h, p[2])!.p[0]))).sort((x, y) => x - y)).toEqual([30, 30, 150, 150]); // prettier-ignore
});
test("an inner and an outer angle are marked each on its own, and a right angle only while it is one", () => {
  const f = newFig();
  line(f, [2, 8], [8, 8]);
  line(f, [2, 8], [2, 2]);
  const part = anglesAt(f, by(f, "A"))[0],
    p = (g: Fig) => [part[1], part[0], part[2]].map((i) => get(g, i)!.p[0]);
  work(f, (g) => void g.items.push({ id: g.next++, t: "ang", bare: true, out: true, p: p(g), n: "270°" }, { id: g.next++, t: "right", p: p(g) }));
  expect(markOf(f, part, true)?.n).toBe("270°");
  expect(markOf(f, part)?.t).toBe("right");
  work(f, (g) => drag(g, by(g, "C"), [5, 2]));
  expect(markOf(f, part)?.t).toBe("ang");
  expect(markOf(f, part, true)?.n).toBe("270°");
});
test("a letter that is taken is traded", () => {
  const f = newFig(),
    ab = line(f, [1, 1], [5, 1]);
  work(f, (g) => relabel(g, by(g, "A"), "B"));
  expect(nameOf(f, get(f, ab)!)).toBe("Line BA");
  work(f, (g) => relabelAll(g, get(g, ab)!.at as number[], "A₁K"));
  expect(nameOf(f, get(f, ab)!)).toBe("Line A₁K");
  work(f, (g) => relabelAll(g, get(g, ab)!.at as number[], "XYZ"));
  expect(nameOf(f, get(f, ab)!)).toBe("Line A₁K");
});
test("a point on a line slides, comes off, and lines that end in one point get their own", () => {
  const f = newFig(),
    ab = line(f, [2, 5], [10, 5]);
  line(f, [4, 5], [4, 1]);
  const c = by(f, "C");
  expect(get(f, c)!.on?.[0]).toBe(ab);
  work(f, (g) => drag(g, c, [7, 3]));
  near(at(f, "C"), [7, 5]);
  work(f, (g) => separate(g, c));
  expect(allLines(f).every(({ s }) => pointsOn(f, s).length == 2)).toBe(true);
  const h = newFig();
  line(h, [2, 2], [6, 2]);
  line(h, [2, 2], [2, 6]);
  expect(h.items.filter((s) => s.t == "pt")).toHaveLength(3);
  work(h, (g) => separate(g, by(g, "A")));
  expect(h.items.filter((s) => s.t == "pt")).toHaveLength(4);
  // dropped on each other they are one again
  work(h, (g) => (drag(g, by(g, "D"), [2, 2]), drop(g, by(g, "D"))));
  expect(h.items.filter((s) => s.t == "pt")).toHaveLength(3);
});
test("marks are set on a section, a side or a whole line, and taking them away leaves nothing behind", () => {
  const f = newFig(),
    ab = line(f, [2, 5], [10, 5]);
  work(f, (g) => addPoint(g, [6, 5]));
  for (const x of [3, 9]) work(f, (g) => setMarks(g, partAt(g, get(g, ab)!, [x, 5]), "tick", 2));
  expect(f.items.filter((s) => s.bare).map((s) => [s.tick, ...s.p.map((p) => p[0])])).toEqual([[2, 2, 6], [2, 6, 10]]); // prettier-ignore
  work(f, (g) => drag(g, by(g, "B"), [14, 5]));
  near(at(f, "C"), [8, 5]);
  // a whole line with a point between its ends has no place for marks, each section has
  expect(marksAt(f, { sel: [ab], part: [] })).toEqual([]);
  const ac = [by(f, "A"), by(f, "C")];
  work(f, (g) => setMarks(g, ac, "arrow", 1));
  expect([marksBetween(f, ac, "tick"), marksBetween(f, ac, "arrow")]).toEqual([0, 1]);
  work(f, (g) => setMarks(g, ac, "arrow", 0));
  expect(f.items.filter((s) => s.bare).length).toBe(1);
  // a side keeps its marks itself, and so does a line without a point between its ends
  let tri = 0;
  work(f, (g) => (tri = add(g, "tri", [2, 8], [8, 14])));
  const side = ends(get(f, tri)!, 1),
    de = line(f, [16, 8], [20, 8]);
  work(f, (g) => [side, ...marksAt(g, { sel: [de], part: [] })].forEach((e) => setMarks(g, e, "tick", 3)));
  expect([get(f, tri)!.tick, get(f, de)!.tick, f.items.filter((s) => s.bare).length]).toEqual([[0, 3, 0], 3, 1]);
  expect(lineOf(f, { sel: [tri], part: side })).toEqual(lines(get(f, tri)!)[1]);
  expect(lineOf(f, { sel: [tri], part: [] })).toBeNull();
});

test("two lines that were joined have one angle between them, crossing lines four, and lines apart none", () => {
  const f = newFig(),
    ab = line(f, [2, 8], [8, 8]),
    cd = line(f, [12, 4], [15, 1]);
  expect(anglesBetween(f, { sel: [ab, cd], part: [] })).toEqual([]);
  // C is let go on B: it is gone, and the lines end in the same point
  work(f, (g) => (drag(g, by(g, "C"), [8, 8]), void drop(g, by(g, "C"))));
  const [x, more] = anglesBetween(f, { sel: [ab, cd], part: [] });
  expect(more).toBeUndefined();
  expect([x[1], new Set(x)]).toEqual([by(f, "B"), new Set([by(f, "A"), by(f, "B"), by(f, "D")])]);
  near([angle(at(f, "B"), at(f, "A"), at(f, "D")), 0], [135, 0]);
  const ef = line(f, [3, 6], [3, 12]);
  expect(anglesBetween(f, { sel: [ab, ef], part: [] }).length).toBe(4);
  // only two whole lines have an angle between them
  expect(anglesBetween(f, { sel: [ab], part: [] })).toEqual([]);
  expect(anglesBetween(f, { sel: [ab, by(f, "A")], part: [] })).toEqual([]);
});

test("lines that are joined end to end are one shape; a line that only touches another is not part of it", () => {
  const f = newFig(),
    ab = line(f, [2, 8], [8, 8]),
    cd = line(f, [12, 4], [15, 1]),
    ef = line(f, [5, 8], [5, 12]);
  expect(joined(f, ab)).toEqual([ab]);
  work(f, (g) => (drag(g, by(g, "C"), [8, 8]), void drop(g, by(g, "C"))));
  // E lies on AB, but AB doesn't end there
  expect([joined(f, ab), joined(f, cd), joined(f, ef)]).toEqual([[ab, cd], [ab, cd], [ef]]);
  const gh = line(f, [15, 1], [18, 5]);
  expect(joined(f, ab)).toEqual([ab, cd, gh]);
  expect(joined(f, by(f, "A"))).toEqual([by(f, "A")]);
});

test("a line writes its name, length and slope, a point where it is, an angle its size, and all stay true", () => {
  const f = newFig(),
    ab = line(f, [2, 8], [6, 5]),
    text = (id: number) => get(said(f), id)?.n;
  work(f, (g) => (["name", "len"].forEach((w) => setSaysBetween(g, ends(get(g, ab)!), w, true)), numbers(g, true)));
  expect(text(ab)).toBe("AB = 5 cm");
  work(f, (g) => (setSaysBetween(g, ends(get(g, ab)!), "slope", true), void (get(g, ab)!.n = "c")));
  expect(text(ab)).toBe("AB = c = 5 cm, m = 0.75");
  // it follows the line
  work(f, (g) => drag(g, by(g, "B"), [at(g, "A")[0], at(g, "A")[1] - 2]));
  expect(text(ab)).toBe("AB = c = 2 cm, upright");
  work(f, (g) => ["name", "len", "slope"].forEach((w) => setSaysBetween(g, ends(get(g, ab)!), w, false)));
  expect([text(ab), get(f, ab)!.say]).toEqual(["c", undefined]);
  // a point says where it is, counted from zero, also with its letter hidden; without the numbers it can't
  const a = by(f, "A"),
    [x, y] = [at(f, "A")[0] - f.o![0], f.o![1] - at(f, "A")[1]];
  work(f, (g) => setSays(g, get(g, a)!, "xy", true));
  expect(text(a)).toBe(`A (${x}, ${y})`);
  work(f, (g) => void (get(g, a)!.hide = true));
  expect([text(a), get(said(f), a)!.hide]).toEqual([`(${x}, ${y})`, undefined]);
  work(f, (g) => numbers(g, false));
  expect(text(a)).toBe("A");
  // between the points of a side it is a note, which goes when it says nothing any more
  let tri = 0;
  work(f, (g) => (tri = add(g, "rect", [8, 8], [12, 11])));
  const side = ends(get(f, tri)!, 0);
  work(f, (g) => setSaysBetween(g, side, "len", true));
  expect([saysBetween(f, side, "len"), said(f).items.find((s) => s.bare)?.n]).toEqual([true, "4 cm"]);
  work(f, (g) => setSaysBetween(g, side, "len", false));
  expect(f.items.some((s) => s.bare)).toBe(false);
  // the mark of an angle: on, with its size, as the outer one, and off again
  const corner = corners(f, get(f, tri)!)[0];
  work(f, (g) => markAngle(g, corner, false, "ang", true));
  expect([markOf(f, corner)?.t, get(said(f), markOf(f, corner)!.id)?.n]).toEqual(["ang", "90°"]);
  work(f, (g) => (markAngle(g, corner, true, "ang", true), markAngle(g, corner, false, null)));
  expect([markOf(f, corner), get(said(f), markOf(f, corner, true)!.id)?.n]).toEqual([undefined, "270°"]);
});

test("crossing shapes cut out closed areas; a click inside finds one, and its shade follows its corners", () => {
  const f = newFig(),
    size = (a: Area) => Math.round(areaSize(f, a) * 100) / 100,
    sizes = () =>
      areas(f)
        .map(size)
        .sort((a, b) => a - b);
  let abcd = 0;
  work(f, (g) => (abcd = add(g, "rect", [1, 3], [9, 7])));
  // one shape alone is one area, and it is the shape itself
  expect([sizes(), shapeOf(f, areas(f)[0])?.id]).toEqual([[32], abcd]);
  work(f, (g) => void add(g, "rect", [5, 1], [7, 10]));
  // the two rectangles of the cross, cut into five: left, top, right, bottom and the middle
  expect(sizes()).toEqual([4, 6, 8, 8, 16]);
  const middle = areaAt(f, [6, 5])!;
  expect([size(middle), middle.at.length, middle.arc, shapeOf(f, middle), areaAt(f, [0.5, 0.5])]).toEqual([8, 4, undefined, undefined, null]);
  expect(size(areaAt(f, [2, 5])!)).toBe(16);
  // shaded, it is a fill on the crossing points: it has no lines of its own
  work(f, (g) => setFill(g, middle, { shade: true, c: 3 }));
  const fill = fillOf(f, middle)!;
  expect([fill.bare, fill.shade, fill.c, allLines(f).some((l) => l.s.id == fill.id)]).toEqual([true, true, 3, false]);
  // the large rectangle gets higher: the middle area and its shade go along
  work(f, (g) => drag(g, by(g, "D"), [1, 9]));
  expect([area(fillOf(f, middle)!.p), still(f, { sel: [], part: [], area: middle }).area]).toEqual([12, middle]);
  // without its shade there is no fill, and when the shapes don't cross any more the area is gone
  work(f, (g) => setFill(g, middle, { shade: false }));
  expect(f.items.some((s) => s.bare)).toBe(false);
  work(f, (g) => setFill(g, middle, { shade: true }));
  work(f, (g) => place(g, [abcd], (q) => [q[0] + 20, q[1]]));
  expect([f.items.some((s) => s.bare), still(f, { sel: [], part: [], area: middle }), sizes()]).toEqual([false, NONE, [18, 48]]);
});

test("an area that is taken out is a shape of its own; what it was cut out of stays whole", () => {
  const f = newFig();
  let abcd = 0,
    out = 0;
  work(f, (g) => ((abcd = add(g, "rect", [1, 3], [9, 7])), void add(g, "rect", [5, 1], [7, 10])));
  const middle = areaAt(f, [6, 5])!,
    before = JSON.stringify(f.items.filter((s) => s.t == "poly"));
  work(f, (g) => setFill(g, middle, { shade: true, c: 3 }));
  // taken out and moved away: a rectangle with four points of its own, and the shade went along
  work(f, (g) => (([out] = lift(g, middle)), place(g, [out], (q) => [q[0] + 10, q[1] + 6])));
  const s = get(f, out)!;
  expect([s.t, s.bare, s.shade, s.c, area(s.p), s.at!.some((i) => middle.at.includes(i!)), f.items.some((x) => x.bare)]).toEqual(["poly", undefined, true, 3, 8, false, false]); // prettier-ignore
  near(s.p[0], [get(f, middle.at[0])!.p[0][0] + 10, get(f, middle.at[0])!.p[0][1] + 6]);
  expect(new Set(s.at!.map((i) => get(f, i!)!.n)).size).toBe(4);
  // the two rectangles are as they were, with their five areas, and the new shape is one more
  expect(JSON.stringify(f.items.filter((x) => x.t == "poly" && x.id != out))).toBe(before);
  expect([areas(f).length, shapeOf(f, areaAt(f, [16, 11])!)?.id, get(f, abcd)!.at!.length]).toEqual([6, out, 4]);
});

test("a frame chooses what lies in it as a whole: shapes, lines, labels and points that stand alone", () => {
  const f = newFig();
  let tri = 0,
    circ = 0;
  const ab = line(f, [2, 2], [6, 2]);
  work(f, (g) => ((tri = add(g, "tri", [2, 4], [6, 8])), (circ = add(g, "circ", [12, 6], [14, 6])), void addPoint(g, [8, 3])));
  work(f, (g) => (setMarks(g, ends(get(g, tri)!, 0), "tick", 1), setFill(g, areaAt(g, [4, 7])!, { shade: true })));
  const alone = f.items.find((s) => s.t == "pt" && same(s.p[0], [8, 3]))!.id;
  // the line, the triangle and the point alone lie in it; the circle only in part, and corners go with their shape
  expect(framed(f, [1, 1], [11, 9])).toEqual([ab, tri, alone]);
  // a line across the triangle is in it too, but the points where it crosses are not counted
  const cut = line(f, [1.5, 6], [8, 6]);
  expect([f.items.some((s) => s.x), framed(f, [1, 1], [11, 9])]).toEqual([true, [ab, tri, alone, cut]]);
  work(f, (g) => erase(g, [cut]));
  // drawn from any corner it is the same frame, and around the circle it is the circle
  expect([framed(f, [11, 9], [1, 1]), framed(f, [9.5, 3.5], [14.5, 8.5]), framed(f, [20, 12], [22, 14])]).toEqual([[ab, tri, alone], [circ], []]);
});

test("lines that close up are around an area; a line that ends in nothing, or an open row of lines, is around none", () => {
  const f = newFig();
  line(f, [2, 8], [8, 8]);
  line(f, [8, 8], [8, 2]);
  expect(areas(f)).toEqual([]);
  line(f, [8, 2], [2, 8]);
  line(f, [8, 8], [12, 12]);
  expect(areas(f).map((l) => l.at.map((i) => get(f, i)!.n).sort())).toEqual([["A", "B", "C"]]);
  // a line through the middle cuts it in two, and a point on a side is no corner
  work(f, (g) => void addPoint(g, [5, 8]));
  line(f, [8, 8], [5, 5]);
  expect(areas(f).map((l) => l.at.length)).toEqual([3, 3]);
});

test("circles cut out areas too: their sides are arcs, between the points where the circle is crossed", () => {
  const f = newFig(),
    sizes = () =>
      areas(f)
        .map((a) => areaSize(f, a))
        .sort((a, b) => a - b),
    // a round side is followed in short steps, so a size is right to a tenth
    about = (got: number[], want: number[]) => (expect(got.length).toBe(want.length), got.forEach((v, i) => expect(v).toBeCloseTo(want[i], 1)));
  let one = 0,
    two = 0;
  work(f, (g) => (one = add(g, "circ", [8, 10], [13, 10])));
  // a circle alone is cut by nothing: a click inside is the circle itself, and outside of it nothing
  expect([areas(f), inside(f, [8, 8]), inside(f, [20, 16])]).toEqual([[], { sel: [one], part: [] }, NONE]);
  // a line across it: the points where it crosses come by themselves, and there are a cap and the rest
  const chord = line(f, [1, 7], [15, 7]);
  // they are points like any other, with a dot and a letter
  expect(f.items.filter((s) => s.x).map((s) => [s.p[0], s.hide, !!s.n, seen(f).includes(s)])).toEqual([[[4, 7], undefined, true, true], [[12, 7], undefined, true, true]]); // prettier-ignore
  about(sizes(), [11.18, 67.36]);
  const cap = areaAt(f, [8, 6])!;
  about([areaSize(f, cap), areaSize(f, areaAt(f, [8, 12])!)], [11.18, 67.36]);
  expect([cap.at.length, cap.arc!.map(Math.abs).sort(), inside(f, [8, 6]).area]).toEqual([2, [0, one], cap]);
  // its shade goes around the arc, and follows when the line moves
  work(f, (g) => setFill(g, cap, { shade: true }));
  about([area(fillOf(f, cap)!.rim!)], [11.18]);
  work(f, (g) => place(g, [chord], (q) => [q[0], q[1] + 3]));
  about([...sizes(), area(fillOf(f, cap)!.rim!)], [39.27, 39.27, 39.27]);
  expect(still(f, { sel: [], part: [], area: cap }).area).toBe(cap);
  // the line leaves the circle: its crossings go, and the shade with them
  work(f, (g) => place(g, [chord], (q) => [q[0], q[1] + 9]));
  expect([f.items.some((s) => s.x), f.items.some((s) => s.bare), areas(f)]).toEqual([false, false, []]);
  // two circles: a lens between two crescents
  work(f, (g) => (two = add(g, "circ", [14, 10], [19, 10])));
  about(sizes(), [22.36, 56.18, 56.18]);
  const lens = areaAt(f, [10.5, 10])!;
  about([areaSize(f, lens), areaSize(f, areaAt(f, [5, 10])!)], [22.36, 56.18]);
  expect(lens.arc!.map(Math.abs).sort((a, b) => a - b)).toEqual([one, two].sort((a, b) => a - b));
  // taken out, the lens is two bent lines joined at both ends, with its shade, and the circles stay
  work(f, (g) => setFill(g, lens, { shade: true, c: 2 }));
  let out: number[] = [];
  work(f, (g) => ((out = lift(g, lens)), place(g, out, (q) => [q[0] + 12, q[1] + 5])));
  const moved = areaAt(f, [22.5, 15])!;
  expect([out.map((i) => get(f, i)!.t), out.every((i) => !!get(f, i)!.bend), joined(f, out[0]), fillOf(f, moved)?.c, rimOf(f, moved), rimOf(f, lens)]).toEqual([["seg", "seg"], true, out, 2, out, null]); // prettier-ignore
  about(sizes(), [22.36, 22.36, 56.18, 56.18]);
  expect([fillOf(f, lens), get(f, one)!.t, get(f, two)!.t]).toEqual([undefined, "circ", "circ"]);
});

test("every kind of shape cuts and is cut: where two cross there is a point, and what they close in is an area", () => {
  const about = (got: number[], want: number[]) => (expect(got.length).toBe(want.length), got.forEach((v, i) => expect(v).toBeCloseTo(want[i], 1)));
  // each one lies across the line y = 8: how many crossings, and how large the areas are
  const kinds: [Omit<Item, "id">, number, number[]][] = [
    [{ t: "ell", p: [[8, 7.5], [12, 7.5], [8, 5]] }, 2, [11.73, 19.68]],
    [{ t: "arc", p: [[8, 10], [12, 10], [4, 10]] }, 2, [9.83]],
    [{ t: "sect", p: [[8, 10], [12, 10], [4, 10]] }, 2, [9.83, 15.3]],
    [{ t: "seg", p: [[4, 10], [12, 10]], bend: -0.5 }, 2, [9.83]],
    [{ t: "curve", p: [[2, 10], [6, 4], [10, 12], [14, 4]] }, 3, []],
  ]; // prettier-ignore
  for (const [shape, crossings, sizes] of kinds) {
    const f = newFig();
    line(f, [1, 8], [23, 8]);
    work(f, (g) => void g.items.push({ ...shape, id: g.next++ }));
    const cut = f.items.filter((s) => s.x),
      found = areas(f)
        .map((a) => areaSize(f, a))
        .sort((a, b) => a - b);
    expect([shape.t, cut.length, cut.every((s) => Math.abs(s.p[0][1] - 8) < 1e-6)]).toEqual([shape.t, crossings, true]);
    // the curve swings through the line three times: two areas, one on each side
    if (sizes.length) about(found, sizes);
    else expect(found.length).toBe(2);
    // each area is found by pointing into it, and shaded along its curved side
    const a = areas(f)[0];
    work(f, (g) => setFill(g, a, { shade: true }));
    about([area(fillOf(f, a)!.rim!)], [areaSize(f, a)]);
  }
  // two round shapes cut each other: an ellipse and a circle have a lens between them
  const f = newFig();
  let ell = 0;
  work(f, (g) => ((ell = add(g, "ell", [4, 5], [12, 10])), void add(g, "circ", [12, 7.5], [15, 7.5])));
  expect([f.items.filter((s) => s.x).length, areas(f).length]).toEqual([2, 3]);
  // the lens taken out: its side along the ellipse is a curve of its own, and the ellipse stays
  const lens = areaAt(f, [10.5, 7.5])!,
    size = areaSize(f, lens);
  let out: number[] = [];
  work(f, (g) => ((out = lift(g, lens)), place(g, out, (q) => [q[0] + 8, q[1] + 6])));
  expect([out.map((i) => get(f, i)!.t).sort(), get(f, ell)!.t]).toEqual([["curve", "seg"], "ell"]);
  const moved = areaAt(f, [18.5, 13.5])!;
  about([areaSize(f, moved)], [size]);
  expect(rimOf(f, moved)).toEqual(out);
  // a sector that nothing cuts is itself when one points into it
  const g = newFig();
  work(
    g,
    (x) =>
      void x.items.push({
        id: x.next++,
        t: "sect",
        p: [
          [8, 10],
          [12, 10],
          [4, 10],
        ],
      }),
  );
  expect(inside(g, [8, 8]).sel).toEqual([g.items.find((s) => s.t == "sect")!.id]);
});

test("an angle is found by pointing into it, and its bisector halves it", () => {
  const f = newFig();
  let tri = 0;
  work(f, (g) => (tri = add(g, "rect", [2, 2], [10, 8])));
  const [a, b, c] = get(f, tri)!.at as number[];
  // inside the corner at B it is the angle of the rectangle; far from every point it is none
  expect(angleAt(f, [9.3, 2.7], 1.5)?.[1]).toBe(b);
  expect(new Set(angleAt(f, [9.3, 2.7], 1.5))).toEqual(new Set([a, b, c]));
  expect(angleAt(f, [6, 5], 1.5)).toBeNull();
  work(f, (g) => bisect(g, [a, b, c]));
  const h = f.items.at(-2)!;
  expect([h.t, h.dash]).toEqual(["seg", true]);
  near([angle(h.p[0], h.p[1], at(f, "A")), angle(h.p[0], h.p[1], at(f, "C"))], [45, 45]);
  // the outer angle is halved on its other side
  work(f, (g) => bisect(g, [a, b, c], true));
  near([angle(at(f, "B"), f.items.at(-2)!.p[1], at(f, "A")), 0], [135, 0]);
});

const BEFORE: [string, () => Fig][] = [
  ["a triangle with letters and marks", () => old({ t: "poly", p: [[1, 5], [5, 5], [1, 1]], n: "ABC", tick: [1, 0, 2] }, { t: "circ", p: [[8, 4], [10, 4]] }, { t: "lab", p: [[3, 6]], n: "5 cm" })], // prettier-ignore
  ["a line without a name, and one with a word", () => old({ t: "seg", p: [[1, 1], [5, 1]] }, { t: "seg", p: [[1, 4], [5, 4]], n: "g" }, { t: "seg", p: [[1, 7], [5, 8]], n: "PQ", bend: 0.2 })], // prettier-ignore
  ["lines that were cut", () => old({ t: "seg", p: [[1, 4], [5, 4]] }, { t: "seg", p: [[5, 4], [9, 4]] }, { t: "seg", p: [[5, 1], [5, 4]] }, { t: "seg", p: [[5, 4], [5, 8]] }, { t: "pt", p: [[1, 4]], n: "A" })], // prettier-ignore
  ["marks for angles, an arc and a vector", () => old({ t: "ang", p: [[2, 6], [8, 6], [6, 2]], n: "60°" }, { t: "arc", p: [[12, 5], [14, 5], [12, 1]] }, { t: "vec", p: [[1, 1], [4, 1]], n: "v" }, { t: "pt", p: [[10, 9]] })], // prettier-ignore
];
test("a figure from before looks the same with its points, and doing it again changes nothing", () => {
  for (const [name, make] of BEFORE) {
    const was = make(),
      f = ready(make());
    // every line that was drawn is still there, and nothing beside it
    const on = (a: Fig, b: Fig) => a.items.flatMap(lines).every((l) => [0, 0.3, 0.7, 1].every((k) => b.items.some((s) => lines(s).some((m) => { const p: P = [l[0][0] + (l[1][0] - l[0][0]) * k, l[0][1] + (l[1][1] - l[0][1]) * k]; return dist(p, foot(p, ...m)) < 1e-6; })))); // prettier-ignore
    expect([name, on(was, f), on(f, was)]).toEqual([name, true, true]);
    const said = (g: Fig) => seen(g).flatMap((s) => (s.t == "pt" || !s.n ? [] : s.t == "poly" || written(s, g.items).length ? [] : [s.n]).concat(written(s, seen(g)).map((l) => l.n + l.p.map((v) => v.toFixed(3))).filter((x) => /^\D/.test(x)))).sort(); // prettier-ignore
    expect([name, said(f)]).toEqual([name, said(was)]);
    const once = JSON.stringify(f);
    expect(JSON.stringify(ready(f))).toBe(once);
    work(f, () => {});
    expect(JSON.stringify(f)).toBe(once);
  }
  // a mark takes the points that are there, and brings none of its own
  const ladder = ready(old({ t: "seg", p: [[5, 1], [5, 5]] }, { t: "seg", p: [[1, 5], [5, 5]] }, { t: "right", p: [[5, 5], [5, 4], [4, 5]] })); // prettier-ignore
  expect(ladder.items.filter((s) => s.t == "pt")).toHaveLength(3);
  expect(anglesAt(ladder, by(ladder, "B")).map((a) => markOf(ladder, a)?.t)).toEqual(["right"]);
  // what was cut is one line again
  expect(ready(BEFORE[2][1]()).items.filter(straight)).toHaveLength(2);
});
test("numbers bring everything to the positive side, and a figure that grows takes its zero along", () => {
  const f = newFig();
  line(f, [0, 3], [4, 15]);
  work(f, (g) => numbers(g, true));
  expect(f.o![0]).toBe(1);
  for (const p of f.items.flatMap((s) => s.p)) {
    expect(p[0]).toBeGreaterThanOrEqual(f.o![0]);
    expect(p[1]).toBeLessThanOrEqual(f.o![1]);
  }
  const y = () => f.o![1] - at(f, "A")[1],
    was = y();
  work(f, (g) => (drag(g, by(g, "B"), [9, -3]), fit(g)));
  expect(y()).toBeCloseTo(was);
  expect(at(f, "B")[1]).toBeGreaterThanOrEqual(0);
});
test("smaller squares change how large a figure lies on the paper, and none of its sizes", () => {
  const f = newFig(),
    ab = line(f, [2, 3], [6, 6]);
  work(f, (g) => numbers(g, true));
  const said = () => [dist(at(f, "A"), at(f, "B")), at(f, "A")[0] - f.o![0], f.o![1] - at(f, "A")[1]],
    was = said();
  for (const u of [0.25, 0.5, 1.25, 1]) {
    work(f, (g) => squareSize(g, u));
    said().forEach((v, i) => expect(v).toBeCloseTo(was[i]));
    // zero has room for its numbers and no more, and there are as many squares as before
    expect(f.o![0] * u).toBeGreaterThanOrEqual(1);
    expect(f.o![0]).toBe(Math.ceil(1 / u));
    expect(f.h - f.o![1]).toBe(Math.ceil(1 / u));
    expect(span(f)).toEqual([24, 18]);
    const [p, q] = onPaper(f).items.find((s) => s.id == ab)!.p;
    expect(dist(p, q)).toBeCloseTo(5 * u);
    // what is drawn is drawn to the corners of these squares
    expect(snap(onPaper(f), [10.05 * u, 9.9 * u], [], undefined, u)!.p.map((v) => v / u)).toEqual([10, 10]);
    expect(JSON.stringify(ready(structuredClone(f)))).toBe(JSON.stringify(f));
  }
});
test("one chooses how many squares there are, but never fewer than what is drawn needs", () => {
  const f = newFig();
  line(f, [2, 3], [6, 6]);
  work(f, (g) => setSpan(g, [10, 8]));
  expect([f.w, f.h]).toEqual([10, 8]);
  work(f, (g) => setSpan(g, [3, 1000]));
  expect([f.w, f.h]).toEqual([6, 200]);
  work(f, (g) => setSpan(g, [10, 8]));
  // numbers get a margin of their own, and take it along when they go
  const a = at(f, "A");
  work(f, (g) => numbers(g, true));
  expect(span(f)).toEqual([10, 8]);
  expect([f.w, f.h]).toEqual([11, 9]);
  // counted from zero, the line goes up to 5 and to the right up to 6
  work(f, (g) => setSpan(g, [1, 1]));
  expect(span(f)).toEqual([6, 5]);
  expect(Math.min(...f.items.flatMap((s) => s.p).map((p) => p[1]))).toBeGreaterThanOrEqual(0);
  work(f, (g) => (setSpan(g, [10, 8]), numbers(g, false)));
  expect([f.w, f.h, ...at(f, "A")]).toEqual([10, 8, ...a]);
});
test("thousands of random changes keep lines straight and points joined", () => {
  let seed = 7;
  const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n,
    spot = (): P => [1 + rnd(22), 1 + rnd(13)];
  for (let run = 0; run < 60; run++) {
    const f = newFig();
    for (let n = 0; n < 50; n++) {
      const pts = f.items.filter((s) => s.t == "pt").map((s) => s.id),
        shapes = f.items.filter((s) => s.t != "pt").map((s) => s.id),
        p = pts[rnd(pts.length || 1)],
        q = pts[rnd(pts.length || 1)],
        s = shapes[rnd(shapes.length || 1)],
        to = spot(),
        what = pts.length && shapes.length && f.items.length < 45 ? rnd(14) : f.items.length < 45 ? 0 : 5 + rnd(4);
      work(f, (g) => {
        if (what < 2) {
          const b = spot();
          if (dist(to, b) > 0.5) add(g, "seg", to, b);
        } else if (what == 2) add(g, ["tri", "rect", "circ", "ang", "ell"][rnd(5)], to, [to[0] + 3, to[1] + 2]);
        else if (what == 3) addPoint(g, to);
        else if (what < 7) (drag(g, p, to), what == 5 && drop(g, p));
        else if (what == 7) place(g, [s], ([x, y]) => [x + 1, y - 1]);
        else if (what == 8) erase(g, [s]);
        else if (what == 9) attach(g, p, q);
        else if (what == 10) separate(g, p);
        else if (what == 11 && p != q) makeLine(g, p, q);
        else if (what == 12 && get(g, s)?.t == "poly") apart(g, s);
        else if (what == 13) {
          const l = allLines(g).find((x) => x.s.id == s);
          if (l) erase(g, [s], pointsOn(g, l.s, l.side).slice(0, 2));
        }
      });
      const ids = new Set(f.items.map((x) => x.id));
      expect(ids.size).toBe(f.items.length);
      for (const x of f.items) {
        expect(x.p.flat().every(Number.isFinite)).toBe(true);
        for (const i of [...(x.at ?? []), x.on?.[0], ...(x.x ?? [])]) if (i != null) expect([run, n, what, ids.has(i)]).toEqual([run, n, what, true]);
        x.at?.forEach((i, k) => i != null && expect([run, n, what, dist(x.p[k], get(f, i)!.p[0]) < 1e-6]).toEqual([run, n, what, true]));
      }
      const letters = f.items.filter((x) => x.t == "pt").map((x) => x.n);
      expect([run, n, what, new Set(letters).size]).toEqual([run, n, what, letters.length]);
    }
    const once = JSON.stringify(f);
    expect(JSON.stringify(ready(f))).toBe(once);
  }
});

test("typed sizes stay: three sides make the triangle, and a fourth size that can't fit moves nothing", () => {
  const f = newFig();
  work(f, (g) => add(g, "tri", [6, 6], [14, 14]));
  for (const [s, l] of [["AB", 3], ["BC", 4], ["CA", 5]] as const) work(f, (g) => (setLength(g, by(g, s[0]), by(g, s[1]), l), hold(g, { k: "len", at: [by(g, s[0]), by(g, s[1])], v: l }))); // prettier-ignore
  const len = (s: string) => dist(at(f, s[0]), at(f, s[1]));
  expect([len("AB"), len("BC"), len("CA")].map((v) => +v.toFixed(5))).toEqual([3, 4, 5]);
  // a point that is pulled takes the others along: the sides stay as long as they are
  work(f, (g) => drag(g, by(g, "A"), [9, 9]));
  near(at(f, "A"), [9, 9]);
  expect([len("AB"), len("BC"), len("CA")].map((v) => +v.toFixed(5))).toEqual([3, 4, 5]);
  // 3, 4 and 9 are no triangle: it says which size is in the way, and nothing moves
  const was = JSON.stringify(f);
  const no = work(f, (g) => (setLength(g, by(g, "C"), by(g, "A"), 9), hold(g, { k: "len", at: [by(g, "C"), by(g, "A")], v: 9 })));
  expect(no).toMatch(/^(AB = 3|BC = 4) cm$/);
  expect(JSON.stringify(f)).toBe(was);
  // let go, a side changes again
  work(f, (g) => release(g, heldAt(g, [by(g, "A"), by(g, "B")])!));
  work(f, (g) => setLength(g, by(g, "A"), by(g, "B"), 6));
  expect(+len("AB").toFixed(5)).toBe(6);
  expect(+len("BC").toFixed(5)).toBe(4);
});
test("a typed angle stays when a point of it is pulled, and goes with its line", () => {
  const f = newFig();
  work(f, (g) => add(g, "tri", [6, 6], [14, 14]));
  const part = (g: Fig) => anglesAt(g, by(g, "B"))[0],
    size = () => angle(at(f, "B"), at(f, "A"), at(f, "C"));
  work(f, (g) => (setAngle(g, part(g), 90), hold(g, { k: "ang", at: part(g), v: 90 })));
  expect(size()).toBeCloseTo(90, 5);
  work(f, (g) => drag(g, by(g, "A"), [3, 4]));
  near(at(f, "A"), [3, 4]);
  expect(size()).toBeCloseTo(90, 5);
  expect(heldAt(f, part(f))?.v).toBe(90);
  work(f, (g) => erase(g, [], [by(g, "A"), by(g, "B")]));
  expect(f.hold ?? []).toEqual([]);
});
test("a perpendicular and a parallel stay what they are when the line they belong to turns", () => {
  const f = newFig();
  line(f, [2, 8], [10, 8]);
  const ab = (g: Fig): Pick => ({ sel: [g.items.find((s) => s.t == "seg")!.id], part: [] });
  // from a point beside the line it goes to the line, and through a point on the line it crosses it
  work(f, (g) => through(g, ab(g), "perp", [5, 3]));
  work(f, (g) => through(g, ab(g), "parl", [6, 12]));
  const right = () => angle(at(f, "D"), at(f, "C"), at(f, "B")),
    lean = () => {
      const [a, b, e, g] = ["A", "B", "E", "F"].map((n) => at(f, n));
      return Math.abs((b[0] - a[0]) * (g[1] - e[1]) - (b[1] - a[1]) * (g[0] - e[0]));
    };
  expect(right()).toBeCloseTo(90, 5);
  work(f, (g) => drag(g, by(g, "B"), [10, 11]));
  near(at(f, "B"), [10, 11]);
  near(at(f, "C"), [5, 3]);
  expect(right()).toBeCloseTo(90, 5);
  expect(lean()).toBeLessThan(1e-5);
  // a figure without any of this is left as it is
  expect(newFig().hold).toBeUndefined();
});
test("a lock is named without its size for someone who has not asked to see sizes", () => {
  expect(unsized("BC = 8 cm")).toBe("BC");
  expect(unsized("∠ABC = 90°")).toBe("∠ABC");
  expect(unsized("CD ⊥ AB")).toBe("CD ⊥ AB");
});
test("a parallel or a perpendicular through a point keeps going through it, and a bisector goes on halving its angle", () => {
  const f = newFig();
  work(f, (g) => add(g, "tri", [6, 6], [14, 14]));
  const ab = (g: Fig): Pick => ({ sel: [g.items.find((s) => s.t == "poly")!.id], part: [by(g, "A"), by(g, "B")] }),
    off = (n: string, m: string, o: string) => dist(at(f, n), foot(at(f, n), at(f, m), at(f, o), false)),
    lean = (a: string, b: string, c: string, d: string) => {
      const [p, q, r, s] = [a, b, c, d].map((n) => at(f, n));
      return Math.abs((q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0])) / dist(p, q) / dist(r, s);
    };
  // through the corner C, parallel to AB: its ends are D and E
  work(f, (g) => through(g, ab(g), "parl", at(g, "C")));
  work(f, (g) =>
    bisect(
      g,
      corners(
        g,
        g.items.find((s) => s.t == "poly")!,
      ).find((x) => x[1] == by(g, "B"))!,
    ),
  );
  const halves = () => Math.abs(angle(at(f, "B"), at(f, "A"), at(f, "F")) - angle(at(f, "B"), at(f, "C"), at(f, "F")));
  expect(halves()).toBeLessThan(1e-4);
  for (const [n, to] of [
    ["B", [16, 9]],
    ["C", [3, 12]],
    ["A", [9, 3]],
  ] as [string, P][]) {
    work(f, (g) => drag(g, by(g, n), to));
    near(at(f, n), to);
    expect(lean("A", "B", "D", "E")).toBeLessThan(1e-6);
    expect(off("C", "D", "E")).toBeLessThan(1e-6);
    expect(halves()).toBeLessThan(1e-4);
  }
});
test("tangents from a point stay tangents when the point is moved, and it can't go into the circle", () => {
  const f = newFig();
  let c = 0;
  work(f, (g) => (c = add(g, "circ", [10, 10], [13, 10])));
  work(f, (g) => tangentsFrom(g, c, [18, 10]));
  const circle = () => get(f, c)!,
    touch = () => f.items.filter((s) => s.t == "pt" && s.on?.[0] == c),
    out = () => f.items.find((s) => s.t == "pt" && !s.on && s.id != circle().at![0])!,
    right = () => touch().map((t) => +angle(t.p[0], circle().p[0], out().p[0]).toFixed(4));
  expect(right()).toEqual([90, 90]);
  work(f, (g) => drag(g, out().id, [16, 16]));
  near(out().p[0], [16, 16]);
  expect(right()).toEqual([90, 90]);
  expect(work(f, (g) => drag(g, out().id, [10.5, 10]))).toMatch(/touches the circle/);
  near(out().p[0], [16, 16]);
});
test("why something could not be done stays said until something is done", () => {
  // refused: it is said. Nothing changed, as when the pointer is let go: it stays said. Something changed: it is gone
  expect(stuckNow("", "AB = 3 cm", false)).toBe("AB = 3 cm");
  expect(stuckNow("AB = 3 cm", undefined, false)).toBe("AB = 3 cm");
  expect(stuckNow("AB = 3 cm", undefined, true)).toBe("");
});

test("one can draw wherever there is paper, and the figure grows only as far as it is used", () => {
  const f: Fig = { ...newFig(), w: 48, h: 36, u: 0.5 },
    was = JSON.stringify(f);
  inRoom(f, [70, 60], () => {});
  expect(JSON.stringify(f)).toBe(was);
  inRoom(f, [70, 60], (g) => {
    expect([g.w, g.h]).toEqual([70, 60]);
    add(g, "pt", [50.5, 55], [50.5, 55]);
  });
  expect([f.w, f.h]).toEqual([51, 55]);
  // an instrument that lies there counts too
  inRoom(f, [70, 60], (g) => void g.inst.push({ id: 99, k: "comp", x: 60, y: 58, r: 0 }));
  expect([f.w, f.h]).toEqual([60, 58]);
});
test("a finished figure is as large as what is drawn on it, and nothing of it is cut off", () => {
  const f: Fig = { ...newFig(), w: 48, h: 36, u: 0.5 };
  work(f, (g) => add(g, "tri", [20, 10], [26, 16]));
  const c = cropped(f),
    p = c.items.flatMap((s) => s.p);
  expect(c.w).toBeLessThan(14);
  expect(c.h).toBeLessThan(14);
  for (const [x, y] of p) expect(x > 0 && y > 0 && x < c.w && y < c.h).toBe(true);
  // the squares stay where they are under the shapes
  expect(c.items[0].p[0].map((v, k) => (f.items[0].p[0][k] - v) % 1)).toEqual([0, 0]);
  // a long label has its room
  const l = cropped({ ...newFig(), items: [{ id: 1, t: "lab", p: [[12, 9]], n: "A label with quite a lot of words" }] });
  expect(l.w).toBeGreaterThan(6);
  // words beside a slanted side stand outside of the shape
  const w: Fig = { ...newFig(), w: 48, h: 36, u: 0.5 };
  work(w, (g) => add(g, "tri", [15, 5], [31, 16]));
  const [C, A] = [by(w, "C"), by(w, "A")];
  work(w, (g) => ["name", "len", "slope"].forEach((x) => setSaysBetween(g, [C, A], x, true)));
  const paper = onPaper(cropped(w)),
    said1 = paper.items.find((x) => x.t == "seg")!,
    [x] = wordsAt(said1, paper.items);
  expect(said1.n!.length).toBeGreaterThan(15);
  expect(x - said1.n!.length * 0.135).toBeGreaterThan(0);
  // a line that an AI has named has no points of its own
  expect(cropped({ ...newFig(), items: [{ id: 1, t: "seg", p: [[5, 1], [5, 4]], n: "a line with a long name" }] }).w).toBeGreaterThan(6); // prettier-ignore
  // with numbers at its axes, or an instrument on it, it stays whole
  const o: Fig = { ...f, o: [2, 34] },
    i: Fig = { ...f, inst: [{ id: 50, k: "ruler", x: 1, y: 1, r: 0 }] };
  expect(cropped(o)).toBe(o);
  expect(cropped(i)).toBe(i);
});
test("the buttons of an instrument never lie on it, however it is turned", () => {
  for (const k of ["prot", "prot360", "sq45", "sq30", "comp", "div", "curve", "ruler", "trace"])
    for (const r of [0, 45, 90, 180, 270])
      for (const y of [12, 22]) {
        const i = { id: 1, k, x: 24, y, r, ...(k == "comp" || k == "div" ? { open: 3 } : {}) },
          l = reach(i).map((p) => p[1]),
          [, at] = buttonsAt(i, 36, 2.4);
        expect([k, r, y, at >= Math.max(...l) - 1e-9 || at + 2.4 <= Math.min(...l) + 1e-9, at >= 0 && at + 2.4 <= 36]).toEqual([k, r, y, true, true]);
      }
});
test("what goes beyond the paper that is seen makes the figure larger, so that nothing disappears", () => {
  const f: Fig = { ...newFig(), w: 48, h: 36, u: 0.5 };
  inRoom(f, [60, 40], (g) => void work(g, (x) => add(x, "tri", [30, 10], [44, 20])));
  // mirrored in an upright line at 45: it reaches to 60, and further
  inRoom(f, [60, 40], (g) => place(g, g.items.filter((s) => s.t == "poly").map((s) => s.id), (p) => [2 * 50 - p[0], p[1]])); // prettier-ignore
  const x = Math.max(...f.items.flatMap((s) => s.p.map((p) => p[0])));
  expect(x).toBeGreaterThan(60);
  expect(f.w).toBeGreaterThanOrEqual(x);
});
