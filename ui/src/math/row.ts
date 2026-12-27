/** A formula is a row of pieces. A piece is a sign, or a structure that holds rows of its own, as deep as one likes. */
export type Piece =
  | string
  | { k: "frac"; a: Row; b: Row }
  | { k: "root"; n?: Row; a: Row }
  | { k: "sup"; a: Row }
  | { k: "sub"; a: Row }
  | { k: "vec"; a: Row }
  | { k: "brk"; l: string; r: string; a: Row }
  | { k: "big"; s: string; lo: Row; hi: Row }
  | { k: "mx"; l: string; r: string; rows: Row[][] }
  | { k: "cases"; rows: Row[][] }
  /** A formula inside a text. */
  | { k: "m"; a: Row };
export type Row = Piece[];
type Key = string | number;
/** Where one writes: the way from the outermost row to the inner one, and before which of its pieces. */
export type Cursor = { path: Key[]; at: number };

const step = (x: unknown, k: Key) => (x as Record<Key, unknown>)[k];
export const rowAt = (root: Row, path: Key[]) => path.reduce<unknown>(step, root) as Row;

/** The rows inside a piece, in the order one fills them. */
export function rooms(p: Piece): Key[][] {
  if (typeof p == "string") return [];
  if (p.k == "frac") return [["a"], ["b"]];
  if (p.k == "root") return p.n ? [["n"], ["a"]] : [["a"]];
  if (p.k == "big") return [["lo"], ["hi"]];
  if (p.k == "mx" || p.k == "cases") return p.rows.flatMap((r, i) => r.map((_, j) => ["rows", i, j]));
  return [["a"]];
}
const roomOf = (p: Piece, r: Key[]) => r.reduce<unknown>(step, p) as Row;
const same = (a: Key[], b: Key[]) => a.length == b.length && a.every((x, i) => x == b[i]);

/** The piece around the row one is in, and which of its rooms that is. */
function around(root: Row, path: Key[]) {
  // the last number that is followed by the name of a room is the place of the piece
  for (let i = path.length - 1; i >= 0; i--) {
    const outer = path.slice(0, i);
    const row = rowAt(root, outer);
    if (!Array.isArray(row) || typeof path[i] != "number") continue;
    const piece = row[path[i] as number];
    if (!piece || typeof piece == "string" || Array.isArray(piece)) continue;
    const room = rooms(piece).findIndex((r) => same(r, path.slice(i + 1)));
    if (room >= 0) return { outer, at: path[i] as number, piece, room };
  }
  return null;
}

export function right(root: Row, c: Cursor): Cursor {
  const row = rowAt(root, c.path);
  const next = row[c.at];
  if (next !== undefined) {
    const r = rooms(next)[0];
    return r ? { path: [...c.path, c.at, ...r], at: 0 } : { ...c, at: c.at + 1 };
  }
  const o = around(root, c.path);
  if (!o) return c;
  const r = rooms(o.piece)[o.room + 1];
  return r ? { path: [...o.outer, o.at, ...r], at: 0 } : { path: o.outer, at: o.at + 1 };
}
export function left(root: Row, c: Cursor): Cursor {
  if (c.at > 0) {
    const row = rowAt(root, c.path);
    const before = row[c.at - 1];
    const r = rooms(before).at(-1);
    return r ? { path: [...c.path, c.at - 1, ...r], at: roomOf(before, r).length } : { ...c, at: c.at - 1 };
  }
  const o = around(root, c.path);
  if (!o) return c;
  const r = rooms(o.piece)[o.room - 1];
  return r ? { path: [...o.outer, o.at, ...r], at: roomOf(o.piece, r).length } : { path: o.outer, at: o.at };
}
export const end = (root: Row): Cursor => ({ path: [], at: root.length });

/** The cursor, if its place is still there: an undo can take away what one wrote in. */
export function held(root: Row, c: Cursor): Cursor {
  try {
    const r = rowAt(root, c.path);
    if (Array.isArray(r) && c.at <= r.length) return c;
  } catch {
    // the piece on the way there is gone
  }
  return end(root);
}
/** The next empty place after the cursor, or the end of the formula. */
export function nextEmpty(root: Row, c: Cursor): Cursor {
  let now = c;
  for (;;) {
    const n = right(root, now);
    if (same(n.path, now.path) && n.at == now.at) return end(root);
    if (n.path.length && !rowAt(root, n.path).length) return n;
    now = n;
  }
}

/** Puts pieces where the cursor is. The cursor goes into the first empty place of what was put there. */
export function insert(root: Row, c: Cursor, ...pieces: Piece[]): [Row, Cursor] {
  const next = structuredClone(root);
  // as text and back: structuredClone would keep two places that began as the same empty row as one
  rowAt(next, c.path).splice(c.at, 0, ...(JSON.parse(JSON.stringify(pieces)) as Piece[]));
  for (let i = 0; i < pieces.length; i++) {
    const r = rooms(pieces[i]).find((r) => !roomOf(pieces[i], r).length);
    if (r) return [next, { path: [...c.path, c.at + i, ...r], at: 0 }];
  }
  return [next, { ...c, at: c.at + pieces.length }];
}
const empty = (p: Piece) => typeof p != "string" && rooms(p).every((r) => !roomOf(p, r).length);
/** Takes out what stands before the cursor. A structure goes only when nothing is left in it. */
export function back(root: Row, c: Cursor): [Row, Cursor] {
  const next = structuredClone(root);
  if (c.at > 0) {
    const row = rowAt(next, c.path);
    const p = row[c.at - 1];
    if (typeof p != "string" && !empty(p)) return [root, left(root, c)];
    row.splice(c.at - 1, 1);
    return [next, { ...c, at: c.at - 1 }];
  }
  const o = around(root, c.path);
  if (!o) return [root, c];
  if (!empty(o.piece)) return [root, left(root, c)];
  rowAt(next, o.outer).splice(o.at, 1);
  return [next, { path: o.outer, at: o.at }];
}
/** Takes out what stands behind the cursor, or goes into it. */
export function ahead(root: Row, c: Cursor): [Row, Cursor] {
  const p = rowAt(root, c.path)[c.at];
  if (p === undefined) return [root, c];
  return typeof p == "string" || empty(p) ? back(root, { ...c, at: c.at + 1 }) : [root, right(root, c)];
}
/** The beginning or the end of the line one is in. */
export function lineEnd(root: Row, c: Cursor, way: -1 | 1): Cursor {
  const row = rowAt(root, c.path);
  let at = c.at;
  while (way < 0 ? at > 0 && row[at - 1] != "\n" : at < row.length && row[at] != "\n") at += way;
  return { ...c, at };
}
/** Is the cursor inside a formula that stands in a text? */
export const inFormula = (root: Row, c: Cursor) => {
  const p = root[c.path[0] as number];
  return c.path.length > 0 && typeof p == "object" && p.k == "m";
};
export const isBlank = (r: Row): boolean => r.every((p) => (typeof p == "string" ? !p.trim() : empty(p)));
