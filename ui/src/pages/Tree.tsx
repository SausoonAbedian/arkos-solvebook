import { useEffect, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Arrow, Entry, Folder, Icon, Menu, Search } from "../look/ui";
import { CURS, TOP, inside, many, pathTo, under, type Group, type Problem } from "../model";
import { bank, db } from "../store";

export const LEVEL = ["", "Easy", "Medium", "Hard"];
export const named = (g: Group) => g.n || (db.curs.kids.includes(g) ? "New curriculum" : "No name yet");
/** The curriculums a problem stands in. */
export const curriculumsOf = (no: number) => db.curs.kids.filter((c) => inside(c).includes(no)).map(named);

/** What is seen of a tree: the group one is in, the search, and the page. */
export type View = { at: number; q: string; from: number };
export const useView = (at: number) => {
  const [v, set] = useState<View>({ at, q: "", from: 0 });
  return { ...v, set: (x: Partial<View>) => set((v) => ({ ...v, ...x })) };
};
export type Seen = ReturnType<typeof useView>;
export const here = (root: Group, v: { at: number }) => pathTo(root, v.at)?.at(-1) ?? root;

/** The groups and problems to list: those in the group one is in, or with a search all below it that fit. At the root of one's own groups the problems stand that are in none. */
export function lookup(root: Group, v: View, all = bank()) {
  const x = here(root, v),
    q = v.q.trim().toLowerCase(),
    top = x.k == TOP,
    within = new Set(top || q ? inside(x) : x.l);
  const fits = (p: Problem) => [p.t, p.src, LEVEL[p.d], ...(q ? curriculumsOf(p.no) : [])].join(" ").toLowerCase().includes(q);
  const list = all.filter((p) => (top ? q || !within.has(p.no) : within.has(p.no)) && fits(p));
  return {
    x,
    groups: q ? under(x).filter((g) => named(g).toLowerCase().includes(q)) : x.kids,
    problems: list.sort((a, b) => (top || q ? b.no - a.no : x.l.indexOf(a.no) - x.l.indexOf(b.no))),
  };
}

/** The way from the root to where one is. Every name but the last leads back there. */
export function Crumbs({ root, v, tail, drop }: { root: Group; v: Seen; tail?: ReactNode; drop?: (k: number) => DropProps }) {
  const p = pathTo(root, v.at) ?? [root];
  return (
    <nav className="crumbs" aria-label="Where you are">
      {p.map((x, i) =>
        i < p.length - 1 ? (
          <span key={x.k} style={{ display: "contents" }}>
            <button onClick={() => v.set({ at: x.k, q: "", from: 0 })} {...(x.k == CURS ? {} : drop?.(x.k))}>
              <span>{named(x)}</span>
            </button>
            <Arrow />
          </span>
        ) : (
          <i className="last" key={x.k}>
            <b aria-current="page">
              <span>{named(x)}</span>
            </b>
            {tail}
          </i>
        ),
      )}
    </nav>
  );
}
type DropProps = Pick<React.HTMLAttributes<HTMLElement>, "onDragOver" | "onDragLeave" | "onDrop">;

/** Pages with as many lines as fit into the window, so that nothing has to be scrolled, however many problems there are. */
export function Pages({ lines, v, room }: { lines: (() => ReactNode)[]; v: Seen; room?: number }) {
  const at = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ all: 12, some: 11, h: 46 });
  useLayoutEffect(() => {
    const measure = () => {
      const l = at.current,
        row = l?.querySelector<HTMLElement>(".mysheet"),
        box = l?.closest<HTMLElement>(".pagep,.paper");
      if (!l || !row || !box) return;
      const h = row.offsetHeight,
        z = row.getBoundingClientRect().height / h || 1,
        top = room ?? (l.getBoundingClientRect().top - box.getBoundingClientRect().top) / z + box.scrollTop + 16,
        few = (n: number) => Math.max(5, Math.floor(n / h)),
        left = box.clientHeight - top,
        now = { all: few(left), some: few(left - 54), h };
      setFit((f) => (f.all == now.all && f.some == now.some && f.h == now.h ? f : now));
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  });
  const n = lines.length;
  if (n <= fit.all)
    return (
      <div className="rows" ref={at}>
        {lines.map((f) => f())}
      </div>
    );
  const pages = Math.ceil(n / fit.some),
    now = Math.min(pages - 1, Math.floor(v.from / fit.some)),
    go = (p: number) => v.set({ from: p * fit.some });
  const l =
    pages < 8
      ? [...Array(pages).keys()]
      : now < 4
        ? [0, 1, 2, 3, 4, -1, pages - 1]
        : now > pages - 5
          ? [0, -1, pages - 5, pages - 4, pages - 3, pages - 2, pages - 1]
          : [0, -1, now - 1, now, now + 1, -2, pages - 1];
  return (
    <>
      <div className="rows" ref={at} style={{ minHeight: fit.some * fit.h }}>
        {lines.slice(now * fit.some, (now + 1) * fit.some).map((f) => f())}
      </div>
      <nav className="pager" aria-label="Pages">
        <button className="prev" aria-label="The page before" title="The page before" disabled={!now} onClick={() => go(now - 1)}>
          <Arrow />
        </button>
        {l.map((i) =>
          i < 0 ? (
            <span key={i}>…</span>
          ) : (
            <button key={i} aria-label={`Page ${i + 1} of ${pages}`} aria-current={i == now ? "page" : undefined} onClick={() => go(i)}>
              <b>{(i + 1).toLocaleString("en-US")}</b>
            </button>
          ),
        )}
        <button className="next" aria-label="The next page" title="The next page" disabled={now == pages - 1} onClick={() => go(now + 1)}>
          <Arrow />
        </button>
      </nav>
    </>
  );
}
export const Finder = ({ root, v, hint, children }: { root: Group; v: Seen; hint: string; children?: ReactNode }) => (
  <div className="bfil">
    <Search q={v.q} set={(q) => v.set({ q, from: 0 })} hint={here(root, v) == root ? hint : `Find in “${named(here(root, v))}”`} />
    {children}
  </div>
);

export const Dots = ({ of, open, set }: { of: string; open: boolean; set: (o: boolean) => void }) => (
  <button className="more" aria-expanded={open} aria-label={`More for ${of}`} title="More" onClick={() => set(!open)}>
    <Icon k="ellipsis" />
  </button>
);
/** A name that is changed right where it stands. */
export function NameField({ n, done }: { n: string; done: (n: string | null) => void }) {
  const [t, setT] = useState(n),
    over = useRef(false);
  const end = (v: string | null) => {
    if (over.current) return;
    over.current = true;
    done(v);
  };
  return (
    <input
      value={t}
      autoFocus
      placeholder="A name for the group"
      aria-label="Name"
      onFocus={(e) => e.target.select()}
      onChange={(e) => setT(e.target.value)}
      onBlur={() => end(t.trim() || null)}
      onKeyDown={(e) => (e.key == "Enter" ? end(t.trim() || null) : e.key == "Escape" && end(null))}
    />
  );
}
/** A tree as a menu that goes in step by step. min: how deep a place has to be, off: where it is already, not: what can't go into itself. */
export function Stepper({
  root,
  put,
  min = 2,
  off = [],
  not,
  head,
  foot,
  close,
}: {
  root: Group;
  put: (k: number) => void;
  min?: number;
  off?: number[];
  not?: number;
  head?: ReactNode;
  foot?: (at: Group) => ReactNode;
  close: () => void;
}) {
  const [step, setStep] = useState(root.k),
    p = pathTo(root, step) ?? [root],
    x = p.at(-1)!,
    top = p.length == 1;
  return (
    <Menu c="gm" close={close}>
      {top ? (
        head
      ) : (
        <>
          <button className="up1" onClick={() => setStep(p.at(-2)!.k)}>
            <Icon k="chevron-left" />
            <span className="ell">{named(x)}</span>
          </button>
          <hr />
          {p.length >= min && !off.includes(x.k) && (
            <Entry i="check" onClick={() => put(x.k)}>
              <span className="ell">Put it here</span>
            </Entry>
          )}
        </>
      )}
      {x.kids
        .filter((y) => y.k != not)
        .map((y) => {
          const deep = y.kids.some((z) => z.k != not) || p.length + 1 < min;
          return (
            <button key={y.k} disabled={!deep && off.includes(y.k)} onClick={() => (deep ? setStep(y.k) : put(y.k))}>
              <span className="ell">{named(y)}</span>
              {deep && <Icon k="chevron-right" />}
            </button>
          );
        })}
      {foot?.(x)}
    </Menu>
  );
}

export function GroupRow({
  g,
  enter,
  end,
  menu,
  name,
  drag,
}: {
  g: Group;
  enter: () => void;
  end?: ReactNode;
  menu?: ReactNode;
  name?: ReactNode;
  drag?: React.HTMLAttributes<HTMLElement>;
}) {
  const n = inside(g).length;
  return (
    <div className={`mysheet prow mine gset ${menu ? "open" : ""} ${name ? "ed" : ""}`} data-n={n} {...drag}>
      {!name && <button className="hit" aria-label={`Open ${named(g)}, ${many(n, "problem")}`} onClick={enter} />}
      <Folder full={n > 0} />
      {name ?? <b title={named(g)}>{named(g)}</b>}
      <span>{many(n, "problem")}</span>
      {end ?? <i />}
      {menu}
    </div>
  );
}
/** A problem is one line: its name, and in light words the curriculums it stands in, without the one it is listed under. */
export function ProblemRow({
  p,
  open,
  tick,
  except,
  end,
  menu,
  drag,
}: {
  p: Problem;
  open: () => void;
  tick?: boolean;
  except?: string;
  end?: ReactNode;
  menu?: ReactNode;
  drag?: React.HTMLAttributes<HTMLElement>;
}) {
  const w = curriculumsOf(p.no)
    .filter((c) => c != except)
    .join(", ");
  return (
    <div className={`mysheet prow ${tick == null ? "" : "picks"} ${end ? "mine" : ""} ${menu ? "open" : ""}`} {...drag}>
      <button className="hit" aria-label={[p.t, w].filter(Boolean).join(", ")} aria-pressed={tick} onClick={open} />
      {tick != null && <i className={`tk ${tick ? "on" : ""}`}>{tick && <Icon k="check" />}</i>}
      <b title={p.t}>{p.t}</b>
      <span title={w}>{w}</span>
      {end}
      {menu}
    </div>
  );
}

/* dragging: a group onto the upper or lower edge of another one changes the order, onto its middle puts it inside, as a problem does */
let dragged = "";
export const draggable = (what: string) => ({
  draggable: true,
  onDragStart: (e: DragEvent) => {
    dragged = what;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", what);
  },
  onDragEnd: () => (dragged = ""),
});
export function dropOn(k: number, act: (what: string, k: number, where: "in" | "pre" | "post") => void, edges = true): DropProps {
  const where = (e: DragEvent) => {
    const r = e.currentTarget.getBoundingClientRect(),
      y = (e.clientY - r.top) / r.height;
    return edges && dragged[0] == "g" ? (y < 0.28 ? "pre" : y > 0.72 ? "post" : "in") : "in";
  };
  const clean = (e: DragEvent) => e.currentTarget.classList.remove("in", "pre", "post");
  return {
    onDragOver: (e) => {
      if (!dragged || dragged == "g" + k) return;
      e.preventDefault();
      clean(e);
      e.currentTarget.classList.add(where(e));
    },
    onDragLeave: clean,
    onDrop: (e) => {
      e.preventDefault();
      clean(e);
      if (dragged) act(dragged, k, where(e));
      dragged = "";
    },
  };
}
/** Something is shown for a moment and then no longer true: a menu of a row that is gone. */
export const useClosed = (key: unknown, close: () => void) => {
  const f = useRef(close);
  f.current = close;
  useEffect(() => f.current(), [key]);
};
