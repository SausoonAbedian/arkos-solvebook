import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Btn, Icon, Plate, Sq } from "../look/ui";
import { Formula, Words } from "../math/Formula";
import { ahead, back, end, held, inFormula, insert, left, lineEnd, right, type Cursor, type Piece, type Row } from "../math/row";
import type { Chart, Step, StepKind } from "../model";
import { newId, tell } from "../store";
import { AriView, Help, dotted } from "./AriView";
import { Q, borrowed, columnFor, isNumber, newAri, played, solution, start, typed, width, type Ari, type Op, type Spot } from "./ari";
import { ChartView } from "./ChartView";
import { FractionBoxes } from "./FractionView";
import { frAt, isFraction, nextBox, valueOf, type Fr } from "./fractions";
import { letters, turned } from "./chart";
import { Dock, type Bench } from "./Dock";
import { GeoEditor, type GeoMenu } from "./GeoEditor";
import { GeoPanel } from "./GeoPanel";
import { center, enlarged, turn, type Fig, type Inst, type P } from "./geo";
import { NONE, aimed, erase, fit, markOf, place as placeShapes, ready, still, stuckNow, unsized, work, type Pick } from "./parts";
import { Beside, KINDS, StepBox, newBody } from "./Steps";
import { filled } from "./check";
import { Aids } from "./Aids";

export const AddRow = ({ t = "Next step", add, mid }: { t?: string; add: (k: StepKind) => void; mid?: boolean }) => (
  <div className={`addrow ${mid ? "mid" : ""}`}>
    <span>{t}</span>
    {(Object.keys(KINDS) as StepKind[]).map((k) => (
      <button key={k} className="addb" data-kind={k} onClick={() => add(k)}>
        <Icon k={KINDS[k][1]} />
        {KINDS[k][0]}
      </button>
    ))}
  </div>
);

/** The workbench: the steps one works on and the tools for them. A sheet and the editor of a problem are both made of it. */
export function useWork({
  steps,
  save,
  undo,
  redo,
  locked,
  next,
  all,
  maker,
  above,
  given,
}: {
  steps: Step[];
  /** Keeps the steps as they are now. With live it belongs to the change before, so that one undo takes back both. */
  save: (s: Step[], live?: boolean) => void;
  undo: () => void;
  redo: () => void;
  locked?: boolean;
  next?: string;
  /** Every toolbox is there from the start, and a tool that doesn't fit the open step begins one of its own. */
  all?: boolean;
  /** A problem is made here, not solved: every size is seen, and the parts are parts, not steps. */
  maker?: boolean;
  /** What stands above the tools as a group of its own: on a sheet its problems. hand: what it says while it is closed. */
  above?: { hand: string; body: ReactNode };
  /** The problem, to read it while one works on a step. */
  given?: Step[];
}) {
  // prettier-ignore
  const [active, setActive] = useState<number | null>(null),
    [kept, setCursor] = useState<Cursor>({ path: [], at: 0 }),
    [chosen, setWhich] = useState(0),
    [spot, setSpot] = useState<Spot | null>(null),
    [small, setSmall] = useState(false),
    [tool, setTool] = useState("sel"),
    [picked, pick] = useState<Pick>(NONE),
    [hint, setHint] = useState<Pick | null>(null),
    [menu, setMenu] = useState<GeoMenu | null>(null),
    [stuck, setStuck] = useState(""),
    [fly, setFly] = useState(above ? "probs" : ""),
    [zoom, setZoom] = useState(1),
    // a figure is zoomed by itself: the sheet around it stays as large as it was
    [figZoom, setFigZoom] = useState(1),
    [aid, setAid] = useState<string[]>([]),
    [at, setAt] = useState<{ id: number; mid: boolean } | null>(null);
  const s = locked ? undefined : steps.find((x) => x.id == active);
  // what was open may have gone with an undo
  useEffect(() => {
    if (active != null && !steps.some((x) => x.id == active)) setActive(null);
  }, [steps, active]);

  /* ----- a figure is worked on in an editor of its own, with everything in it hanging on its points ----- */
  const raw = s?.k == "geo" ? s.fig : null,
    fig = useMemo(() => raw && ready(structuredClone(raw)), [raw]),
    it = fig ? still(fig, picked) : NONE,
    sel = aimed(it);
  // what was refused is no longer said once one turns to something else
  useEffect(() => setStuck(""), [picked, tool]);
  const geo = (f: (g: Fig) => void, live?: boolean | string) => {
    if (!fig) return false;
    const g = structuredClone(fig),
      no = work(g, f),
      // a figure from before that gets its points is not changed by that alone
      changed = JSON.stringify(g) != JSON.stringify(fig);
    setStuck((was) => stuckNow(was, no && `Locked: ${maker ? no : unsized(no)}. So this can't be done. Open that lock to change it.`, changed));
    return changed && change((x) => x.k == "geo" && (x.fig = g), live);
  };
  // back from the editor, the sheet is where one left it
  const left0 = useRef(0),
    drawing = !!s;
  useLayoutEffect(() => {
    if (!drawing) return;
    return () => void requestAnimationFrame(() => document.querySelector(".paper")?.scrollTo(0, left0.current));
  }, [drawing]);

  /** What was changed last, by its name: only what goes on with the same thing is taken back together with it. */
  const last = useRef("");
  /** Changes the open step. What changes nothing is not kept, and it says so. */
  const change = (f: (x: Step) => void, live: boolean | string = false, anew?: boolean): boolean => {
    const l = structuredClone(steps),
      x = l.find((y) => y.id == active);
    if (!x) return false;
    const was = JSON.stringify(x);
    f(x);
    if (JSON.stringify(x) == was) return false;
    delete x.mark;
    save(l, live === true || (!!live && live == last.current && !anew));
    last.current = typeof live == "string" ? live : "";
    return true;
  };
  const open = (x: Step) => {
    if (x.id == active) return;
    if (!s) left0.current = document.querySelector(".paper")?.scrollTop ?? 0;
    // the keyboard now writes in the step, and a space doesn't press the button again that opened it
    (document.activeElement as HTMLElement | null)?.blur();
    last.current = "";
    setActive(x.id);
    fold();
    setTool("sel");
    pick(NONE);
    setAt(null);
    setWhich(0);
    setCursor(end(x.k == "alg" || x.k == "text" ? x.row : x.k == "chart" ? (x.chart.fs[0] ?? []) : []));
    setSpot(x.k == "ari" ? firstSpot(x.ari) : null);
  };
  // where the tools open in place, they cover nothing and stay as one left them
  const inPlace = all || drawing,
    fold = () => void (inPlace || setFly(""));
  /** Out of the step one works on. One that is still empty goes. */
  const close = () => {
    if (s && !filled(s)) save(steps.filter((x) => x != s), true); // prettier-ignore
    last.current = "";
    setActive(null);
    if (!all) setFly("");
    setTool("sel");
    pick(NONE);
    setHint(null);
  };
  const add = (k: StepKind, after?: number, f?: (x: Step) => void) => {
    const x: Step = { ...newBody(k), id: newId() },
      // one that was begun and left empty makes room for the next one
      stays = (y: Step) => filled(y) || (!all && y != s),
      to = after == null ? steps.length : steps.findIndex((y) => y.id == after) + 1,
      l = steps.filter(stays);
    f?.(x);
    l.splice(steps.slice(0, to).filter(stays).length, 0, x);
    save(l);
    open(x);
  };
  /** What a tool does: to the open step, or to a new one. */
  const using = (k: StepKind, f: (x: Step) => void) => (s?.k == k ? change(f) : all && !locked && add(k, undefined, f));

  /* ----- formulas: the row one writes in is a step's, or a function of a graph ----- */
  const which = s?.k == "chart" ? Math.min(chosen, Math.max(0, s.chart.fs.length - 1)) : 0;
  const rowOf = (x: Step): Row | null =>
    x.k == "alg" || x.k == "text" ? x.row : x.k == "chart" && x.chart.t == "fx" ? (x.chart.fs[which] ?? null) : null;
  const row = s ? rowOf(s) : null;
  const cursor = row ? held(row, kept) : kept;
  /** The cursor goes somewhere else: what is written there is a new change. */
  const place = (c: Cursor) => {
    last.current = "";
    setCursor(c);
  };
  const write = ([r, c]: [Row, Cursor], live?: string, anew?: boolean) => {
    change(
      (x) => {
        if (x.k == "alg" || x.k == "text") x.row = r;
        else if (x.k == "chart") {
          x.chart.fs[which] = r;
          x.chart.abc = sliders(x.chart);
        }
      },
      live,
      anew,
    );
    setCursor(c);
  };
  const key = (...p: Piece[]) => {
    if (!s || !row) {
      add("alg", undefined, (x) => x.k == "alg" && (x.row = insert([], { path: [], at: 0 }, ...p)[0]));
      setCursor(insert([], { path: [], at: 0 }, ...p)[1]);
      // the buttons stay open, for the next sign
      return setFly(fly);
    }
    if (s.k == "text" && !inFormula(row, cursor)) {
      // in a text the buttons begin a formula
      const [r, c] = insert(row, cursor, { k: "m", a: [] });
      write(insert(r, c, ...p));
    } else write(insert(row, cursor, ...p));
  };
  const type = (c: string) => {
    if (!row) return;
    // typing goes on with the text, behind the formula one was in
    const at = inFormula(row, cursor) ? { path: [], at: (cursor.path[0] as number) + 1 } : cursor;
    // word by word it can be taken back
    write(insert(row, at, c), "words", c == " ");
  };

  /* ----- written arithmetic ----- */
  const ari = (f: (a: Ari) => void, live?: string) => change((x) => x.k == "ari" && f(x.ari), live);
  /** The number that is being typed: the one with the cursor, or that had it last. */
  const number = useRef(0);
  const numberAt = (a: Ari) => {
    number.current = Number((document.activeElement as HTMLElement | null)?.dataset.number ?? number.current);
    return Math.min(number.current, a.nums.length - 1);
  };
  const digit = (v: string) => {
    if (s?.k != "ari") return;
    if (s.ari.fr) {
      // once the calculation has begun, its numbers stay
      if (!spot || (!spot.r && s.ari.op)) return;
      const p = s.ari.fr[spot.r];
      if (!p) return;
      const [k, b] = [Math.floor(spot.c / 3), spot.c % 3];
      // only between new fractions a division can become a multiplication
      if (v == "×" || v == "÷") return void (spot.r && p.op && ari((a) => (a.fr![spot.r].op = v)));
      if (v == "−") return void ari((a) => (a.fr![spot.r].t[k][0] = p.t[k][0].startsWith("−") ? p.t[k][0].slice(1) : "−" + p.t[k][0]));
      if (/^\d$/.test(v) && p.t[k][b].length < 6) ari((a) => (a.fr![spot.r].t[k][b] += v), `box${spot.r},${spot.c}`);
      return;
    }
    if (!s.ari.op) {
      const i = numberAt(s.ari);
      return void ari((a) => (a.nums[i] = typed(a.nums[i], v)), "number" + i);
    }
    if (!spot) return;
    if (!/^[\d.()+−]$/.test(v)) return;
    if (spot.r == Q) {
      ari((a) => (a.q[spot.c] = v));
      return setSpot({ r: Q, c: spot.c + 1 });
    }
    if (v == "(" || v == ")") return;
    const at = columnFor(s.ari, spot.c, v),
      line = s.ari.rows[spot.r],
      old = line.c[at],
      // only in the numbers above the line one borrows
      ten = old.endsWith("/1") && spot.r < s.ari.rows.findIndex((x) => x.t == "l");
    ari((a) => (a.rows[spot.r].c[at] = /\d/.test(old) && /\d/.test(v) && (small || ten) ? borrowed(old, v) : v));
    setSmall(false);
    // on paper one goes from right to left in columns, and in a division from left to right
    // a minus in front of a row leaves the cursor where it was
    if (s.ari.op == "÷" && v == "−") return;
    const c = at + (s.ari.op == "÷" ? 1 : -1);
    if (!small && line.t == "d" && c >= 0 && c < width(s.ari)) setSpot({ r: spot.r, c });
  };
  const bench: Bench = {
    kind: s?.k ?? null,
    writes: !!row,
    all: inPlace,
    alone: !!s,
    off: all && locked,
    asks: s?.k == "ari" && !s.ari.op,
    divides: s?.k == "ari" && s.ari.op == "÷",
    fractions: s?.k == "ari" && !!s.ari.fr,
    signs: s?.k == "ari" && s.ari.fr ? (s.ari.op == "÷" ? ["×", "÷"] : s.ari.op == "−" ? ["−"] : undefined) : undefined,
    add,
    tool,
    on(group, id) {
      if (group == "aids") return aid.includes(id);
      if (group == "helps") return s?.k == "ari" && s.ari.help == id;
      if (group == "graphs" || group == "stats") {
        if (s?.k != "chart") return false;
        const c = s.chart;
        if (id == "roots" || id == "cross" || id == "shade") return c.t == "fx" && !!c[id];
        return id == "pts" ? c.t == "fx" && !c.fs.length : c.t == id && (id != "fx" || c.fs.length > 0);
      }
      return s?.k == "geo" && tool == id;
    },
    setTool: (t) => {
      if (s?.k != "geo") using("geo", () => {});
      setTool(t);
      fold();
      // only a mirror needs to know what was chosen before
      if (t != "sel" && t != "t:refl") pick(NONE);
    },
    key,
    digit,
    move: (d) => row && place((d < 0 ? left : right)(row, cursor)),
    back() {
      if (s?.k == "ari" && s.ari.fr) {
        // once the calculation has begun, its numbers stay
        if (!spot || (!spot.r && s.ari.op)) return;
        const p = s.ari.fr[spot.r];
        if (!p) return;
        const [k, b] = [Math.floor(spot.c / 3), spot.c % 3];
        if (p.t[k][b]) return void ari((a) => (a.fr![spot.r].t[k][b] = p.t[k][b].slice(0, -1)));
        // what is empty goes: a part one has begun, or a number too many
        if (spot.r && !p.t.flat().some(Boolean)) {
          ari((a) => a.fr!.splice(spot.r, 1));
          return setSpot(null);
        }
        if (!spot.r && p.t.length > 2 && !p.t[k].some(Boolean)) {
          ari((a) => a.fr![0].t.splice(k, 1));
          return setSpot({ r: 0, c: frAt(Math.max(0, k - 1), 2) });
        }
        return setSpot(nextBox(s.ari.fr, spot, -1, !spot.r));
      }
      if (s?.k == "ari") {
        if (!s.ari.op) {
          const i = numberAt(s.ari);
          return void ari((a) => (a.nums[i] = a.nums[i].slice(0, -1)), "number" + i);
        }
        if (!spot) return;
        if (spot.r == Q) {
          const c = s.ari.q[spot.c] ? spot.c : Math.max(0, spot.c - 1);
          ari((a) => a.q.splice(c, 1));
          return setSpot({ r: Q, c });
        }
        const l = s.ari.rows[spot.r];
        if (!l.c[spot.c] && l.c.every((v) => !v)) {
          // a row with nothing in it goes
          ari((a) => a.rows.splice(spot.r, 1));
          return setSpot(null);
        }
        if (l.c[spot.c])
          return ari((a) => (a.rows[spot.r].c[spot.c] = a.rows[spot.r].c[spot.c].includes("/") ? a.rows[spot.r].c[spot.c].split("/")[0] : ""));
        const c = Math.min(width(s.ari) - 1, Math.max(0, spot.c + (s.ari.op == "÷" ? -1 : 1)));
        ari((a) => (a.rows[spot.r].c[c] = ""));
        return setSpot({ r: spot.r, c });
      }
      if (row) write(back(row, cursor), "back");
    },
    ari(what, v) {
      if (what == "help") return void using("ari", (x) => x.k == "ari" && (x.ari.help = x.ari.help == v ? undefined : v));
      if (s?.k == "ari" && s.ari.fr) {
        const l = s.ari.fr;
        if (what == "next") return spot ? setSpot(nextBox(l, spot, 1, !s.ari.op)) : undefined;
        if (!s.ari.op) return;
        if (what == "whole") return spot ? setSpot({ r: spot.r, c: frAt(Math.floor(spot.c / 3), 0) }) : undefined;
        const t = (what == "parts" ? l[0].t : [0]).map((): Fr => ["", "", ""]);
        ari((a) => a.fr!.push({ op: what == "parts" ? s.ari.op : null, t }));
        return setSpot({ r: l.length, c: 1 });
      }
      if (s?.k != "ari" || !s.ari.op) return;
      const n = width(s.ari),
        empty = Array.from({ length: n }, () => "");
      if (what == "row") {
        ari((a) => a.rows.push({ t: "d", c: empty }));
        setSpot({ r: s.ari.rows.length, c: s.ari.op == "÷" ? 1 : n - 1 });
      } else if (what == "line") ari((a) => a.rows.push({ t: "l", c: empty }));
      else if (what == "small") {
        if (s.ari.rows[0].t != "s") ari((a) => a.rows.unshift({ t: "s", c: empty }));
        setSpot({ r: 0, c: Math.max(0, spot?.c ?? n - 2) });
      } else if (what == "cross") {
        setSmall(!small);
      }
    },
    mark(what, v) {
      if (!fig || !sel.length) return;
      if (what == "delete") {
        geo((g) => erase(g, it.sel, it.part, it.out));
        return pick(it.part.length ? { sel: it.sel, part: [] } : NONE);
      }
      // of an angle it is its mark that has a color
      const own = it.part.length == 3 ? [markOf(fig, it.part, it.out)?.id] : sel;
      geo((g) => {
        const on = g.items.filter((i) => own.includes(i.id));
        if (what == "c") on.forEach((i) => (i.c = v));
        if (what == "w") on.forEach((i) => (i.w = v));
        if (what == "dash" || what == "shade") on.forEach((i) => (i[what] = v ? true : undefined));
      });
    },
    place(k) {
      const lay = (f: Fig) => {
        const i: Inst = {
          id: f.next++,
          k,
          x: ["prot", "prot360", "comp", "div"].includes(k) ? f.w / 2 : 1.5,
          y: k == "comp" || k == "div" ? f.h - 1 : f.h / 2 + 1,
          r: 0,
        };
        f.inst.push(k == "comp" || k == "div" ? { ...i, open: 3 } : i);
      };
      if (fig) geo(lay);
      else using("geo", (x) => x.k == "geo" && lay(x.fig));
      setTool("sel");
    },
    chart(what) {
      using("chart", (x) => {
        if (x.k != "chart") return;
        const c = x.chart;
        if (what == "roots" || what == "cross" || what == "shade") c[what] = !c[what];
        else if (what == "pts") {
          Object.assign(c, { t: "fx", fs: c.t == "fx" ? c.fs.filter((f) => f.length && String(f) != "x") : [] });
          c.abc = sliders(c);
        } else x.chart = turned(c, what as Chart["t"]);
      });
    },
    aid: (k) => setAid(aid.includes(k) ? aid.filter((x) => x != k) : [...aid, k]),
    zoom: fig ? figZoom : zoom,
    setZoom: fig ? setFigZoom : setZoom,
  };

  /** Turns, moves or enlarges what is chosen in the figure. */
  const transform = (what: string, a: number, b: number) => {
    if (!fig || !sel.length) return tell("Select something in the figure first.");
    geo((g) => {
      const on = g.items.filter((i) => sel.includes(i.id)),
        o: P = on.length > 1 ? (on.find((i) => i.t == "pt")?.p[0] ?? center(on)) : center(on);
      placeShapes(g, sel, (p) => (what == "trans" ? [p[0] + a, p[1] - b] : what == "rot" ? turn(p, o, a) : enlarged(p, o, a)));
      fit(g);
    });
  };

  /* ----- the keyboard: words in texts, the arrows, and shortcuts. Formulas are made with the buttons ----- */
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    const t = e.target as HTMLElement;
    // out of a field of the panel, and no further: what is chosen stays chosen
    if (e.key == "Escape" && t.closest?.(".gpan input")) return void t.blur();
    if (e.key == "Escape" && t.closest?.(".step.on input")) t.blur();
    else if (t.closest?.("input,textarea,.over")) return;
    // what comes after a way back is a new change
    if (e.ctrlKey) last.current = "";
    const ctrl = e.ctrlKey && !e.altKey;
    if (ctrl && e.key.toLowerCase() == "z") return (e.preventDefault(), e.shiftKey ? redo() : undo());
    if (ctrl && e.key.toLowerCase() == "y") return (e.preventDefault(), redo());
    // first the menu closes, then what is chosen is let go, then the step
    if (e.key == "Escape" && menu) return setMenu(null);
    if (e.key == "Escape")
      return (fly && !inPlace) || at || tool != "sel" || sel.length || it.area ? (fold(), setAt(null), setTool("sel"), pick(NONE)) : close();
    if (!s || ctrl) return;
    const done = () => e.preventDefault();
    if (s.k == "geo" && (e.key == "Delete" || e.key == "Backspace") && sel.length) return (done(), bench.mark("delete"));
    if (s.k == "ari" && s.ari.fr && spot && e.key.startsWith("Arrow"))
      return (done(), setSpot(nextBox(s.ari.fr, spot, e.key == "ArrowLeft" || e.key == "ArrowUp" ? -1 : 1, !s.ari.op)));
    if (s.k == "ari" && spot && e.key.startsWith("Arrow")) {
      const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]!;
      return (done(), setSpot({ r: Math.max(Q, Math.min(s.ari.rows.length - 1, spot.r + d[0])), c: Math.max(0, spot.c + d[1]) }));
    }
    if (e.key == "Backspace") return (done(), bench.back());
    if (row && e.key == "Delete") return (done(), write(ahead(row, cursor), "back"));
    if (row && (e.key == "Home" || e.key == "End")) return (done(), place(lineEnd(row, cursor, e.key == "Home" ? -1 : 1)));
    if (s.k == "text" && (e.key == "ArrowUp" || e.key == "ArrowDown")) {
      // to what is seen a line above or below, as if it was clicked
      const c = document.querySelector(".step.on .cur")?.getBoundingClientRect(),
        spot = c && { clientX: c.x + 1, clientY: c.y + c.height / 2 + (e.key == "ArrowUp" ? -1 : 1) * c.height * 1.5 };
      const to = spot && document.elementFromPoint(spot.clientX, spot.clientY)?.closest(".step.on .txt, .step.on .pc");
      to?.dispatchEvent(new MouseEvent("click", { bubbles: true, ...spot }));
      return done();
    }
    if (e.key == "ArrowLeft" || e.key == "ArrowRight") return (done(), bench.move(e.key == "ArrowLeft" ? -1 : 1));
    // shortcut: no input methods or dead keys; the app is in English, for other languages a hidden text field has to take the words
    if (s.k == "text" && (e.key.length == 1 || e.key == "Enter") && !(t.closest?.("button") && (e.key == " " || e.key == "Enter")))
      return (done(), type(e.key == "Enter" ? "\n" : e.key));
  };
  const paste = useRef<(e: ClipboardEvent) => void>(() => {});
  paste.current = (e) => {
    const t = e.clipboardData?.getData("text/plain").replace(/\r/g, "").trim().slice(0, 20_000);
    if (!t || !row || s?.k != "text" || (e.target as HTMLElement).closest?.("input,textarea,.over")) return;
    e.preventDefault();
    write(insert(row, inFormula(row, cursor) ? { path: [], at: (cursor.path[0] as number) + 1 } : cursor, ...t));
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => keys.current(e),
      p = (e: ClipboardEvent) => paste.current(e);
    addEventListener("keydown", f);
    addEventListener("paste", p);
    return () => {
      removeEventListener("keydown", f);
      removeEventListener("paste", p);
    };
  }, []);

  /* ----- the steps ----- */
  const i = at ? steps.findIndex((x) => x.id == at.id) : -1,
    after = steps.length - i - 1,
    span = after == 1 ? `step ${i + 2}` : `steps ${i + 2} to ${steps.length}`;
  const edit = { cursor, place };
  /** A step while it is worked on. A figure has more than its paper, see below. */
  const body = (x: Step): ReactNode => {
    if (x.k == "alg")
      return (
        <div className="math" onClick={() => place(end(x.row))}>
          <Formula row={x.row} e={edit} />
          {!x.row.length && <span className="hold">&ensp;Use the buttons at the left</span>}
        </div>
      );
    if (x.k == "text")
      return (
        <div
          className="txt"
          onClick={(ev) => {
            // beside a line: to the end of that line, or to its beginning
            const l = [...ev.currentTarget.querySelectorAll<HTMLElement>(":scope > .wd > .pc")]
                .map((el) => ({ el, r: el.getBoundingClientRect() }))
                .filter(({ r }) => r.top <= ev.clientY && r.bottom >= ev.clientY),
              to = l.findLast(({ r }) => r.left <= ev.clientX) ?? l[0];
            if (!to) return place(end(x.row));
            const clientX = to.r.left > ev.clientX ? to.r.left : to.r.right - 0.5;
            to.el.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX, clientY: ev.clientY }));
          }}
        >
          <Words row={x.row} e={edit} />
        </div>
      );
    if (x.k == "geo") return null;
    if (x.k == "ari") return <AriEditor a={x.ari} spot={spot} setSpot={setSpot} edit={ari} cross={small} />;
    return (
      <ChartEditor
        c={x.chart}
        which={which}
        setWhich={(n, r) => (setWhich(n), place(end(r)))}
        e={edit}
        edit={(f, live) => change((y) => y.k == "chart" && f(y.chart), live)}
      />
    );
  };
  const copy = (x: Step) => {
    const c = { ...structuredClone(x), id: newId(), mark: undefined };
    save(steps.toSpliced(steps.indexOf(x) + 1, 0, c));
  };
  // what one needs to see while one works: the problem, and on a sheet the steps before this one
  const nth = s ? steps.indexOf(s) : 0,
    rest = maker ? steps.filter((x) => x != s && filled(x)) : steps.slice(0, nth).filter(filled),
    restName = maker ? "The rest of the problem" : "Before this step",
    read = (!!given?.length || rest.length > 0) && (
      <>
        {given?.map((x) => (
          <Beside key={x.id} s={x} />
        ))}
        {!!given?.length && rest.length > 0 && <hr />}
        {rest.map((x) => (
          <Beside key={x.id} s={x} n={steps.indexOf(x) + 1} />
        ))}
      </>
    );
  /** The step one works on, on a page of its own. */
  const editor = s && {
    // a figure is zoomed alone: the paper around it, with its red line, stays as it is
    zoom: fig ? 1 : zoom,
    paper: fig ? (
      <GeoEditor
        fig={fig}
        edit={geo}
        at={it}
        pick={pick}
        menu={setMenu}
        hint={hint}
        tool={tool}
        setTool={setTool}
        squares={s.sq}
        snaps={fig.snap ?? s.sq}
        zoom={figZoom}
        stuck={stuck}
      />
    ) : (
      <>
        <StepBox n={nth + 1} s={s} on>
          {body(s)}
        </StepBox>
        <AddRow t={next} add={(k) => add(k, s.id)} />
      </>
    ),
    side: fig ? (
      <GeoPanel
        fig={fig}
        edit={geo}
        at={it}
        pick={(k) => (setTool("sel"), pick(k))}
        setHint={setHint}
        maker={maker}
        squares={!!s.sq}
        setSquares={(on) => change((x) => (x.sq = on || undefined))}
        zoom={figZoom}
        setZoom={setFigZoom}
        about={read}
        aboutName={restName}
        mark={bench.mark}
        transform={transform}
        setTool={setTool}
        menu={menu}
        setMenu={setMenu}
      />
    ) : (
      read && (
        <>
          <Plate>{restName}</Plate>
          <div className="aib">{read}</div>
        </>
      )
    ),
    back: (
      <Btn c="quiet bk" i="chevron-left" onClick={close}>
        Back
      </Btn>
    ),
    // everything is kept by itself, so a figure needs only the way back
    top: !fig && (
      <span className="eacts">
        <Sq
          c={`quiet ${s.sq ? "on" : ""}`}
          i="sq"
          t="Squares behind it"
          aria-pressed={!!s.sq}
          onClick={() => change((x) => (x.sq = !x.sq || undefined))}
        />
        <Sq c="quiet" i="sheets" t={`Copy this ${maker ? "part" : "step"}`} onClick={() => copy(s)} />
        <Sq c="quiet" i="bin" t={`Delete this ${maker ? "part" : "step"}`} onClick={() => (save(steps.filter((x) => x != s)), setActive(null))} />
        <Btn c="go" i="check" onClick={close}>
          Done
        </Btn>
      </span>
    ),
  };
  const aids = aid.length > 0 && <Aids l={aid} close={(k) => setAid(aid.filter((x) => x != k))} />;
  const list = (
    <>
      {steps.map((x, n) => {
        const here = at && !at.mid && n == i,
          later = at && !at.mid && n > i;
        return (
          <div key={x.id} style={{ display: "contents" }}>
            {n > 0 && !locked && (
              <div className={`ins ${later ? "later" : ""}`}>
                <button title="Insert a step here" aria-label="Insert a step here" onClick={() => setAt({ id: steps[n - 1].id, mid: true })}>
                  <Icon k="plus" />
                </button>
              </div>
            )}
            <StepBox
              n={n + 1}
              s={x}
              fixed={locked}
              open={locked ? undefined : () => open(x)}
              cls={here ? "here" : later ? "later" : ""}
              end={
                !locked && (
                  <>
                    {(
                      [
                        ["sheets", "Copy", () => copy(x)],
                        ["bin", "Delete", () => (save(steps.filter((y) => y != x)), x == s && setActive(null))],
                      ] as const
                    ).map(([i, t, f]) => (
                      <button
                        key={i}
                        className={`backb act a-${i}`}
                        title={`${t} this ${maker ? "part" : "step"}`}
                        aria-label={`${t} ${maker ? "part" : "step"} ${n + 1}`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={f}
                      >
                        <Icon k={i} />
                      </button>
                    ))}
                    {n < steps.length - 1 && (
                      <button
                        className="backb"
                        title="Go back to this step"
                        aria-label={`Go back to step ${n + 1}`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => (setActive(null), setAt({ id: x.id, mid: false }))}
                      >
                        <Icon k="history" />
                      </button>
                    )}
                  </>
                )
              }
            />
            {here && after > 0 && (
              <div className="backp">
                <b>You are back at step {n + 1}</b>
                <div>
                  <button className="btn go" autoFocus onClick={() => (save(steps.slice(0, n + 1)), setAt(null))}>
                    <span>
                      Continue from here
                      <small>
                        Takes out {span}. Ctrl + Z brings {after == 1 ? "it" : "them"} back.
                      </small>
                    </span>
                  </button>
                  <button className="btn" onClick={() => setAt({ id: x.id, mid: true })}>
                    <span>
                      Add a step in between<small>Keeps {span}</small>
                    </span>
                  </button>
                  <Btn c="quiet" onClick={() => setAt(null)}>
                    Cancel
                  </Btn>
                </div>
              </div>
            )}
            {at?.mid && n == i && <AddRow mid t="New step" add={(k) => (add(k, x.id), setAt(null))} />}
          </div>
        );
      })}
      {!locked && !(at && !at.mid) && <AddRow t={next} add={(k) => add(k)} />}
      {aids}
    </>
  );
  return { dock: <Dock b={bench} fly={fly} setFly={setFly} top={above} />, list, editor, aids, add, zoom, leave: close };
}

const firstSpot = (a: Ari): Spot | null => {
  if (a.fr) return a.op && a.fr.length < 2 ? null : { r: a.fr.length - 1, c: 1 };
  if (!a.op) return null;
  if (a.op == "÷") return { r: Q, c: a.q.length };
  const r = a.rows.findLastIndex((x) => x.t == "d");
  return r >= a.nums.length ? { r, c: width(a) - 1 } : null;
};
/** A slider for every letter in the functions, where it stood. */
const sliders = (c: Chart) => Object.fromEntries(letters(c.fs).map((n) => [n, c.abc[n] ?? 1]));
const OPS: Op[] = ["+", "−", "×", "÷"];
/** First the numbers and what to do with them; then the app lines them up, and the learner goes on. */
function AriEditor({
  a,
  spot,
  setSpot,
  edit,
  cross,
}: {
  a: Ari;
  spot: Spot | null;
  setSpot: (s: Spot | null) => void;
  edit: (f: (a: Ari) => void, live?: string) => void;
  cross: boolean;
}) {
  const [play, setPlay] = useState<number | null>(null),
    [run, setRun] = useState(false),
    nums = a.nums,
    given = a.fr?.[0].t,
    ready = given ? given.every(isFraction) : nums.every(isNumber) && nums.length > 1,
    many = (given ?? nums).length,
    nothing = given ? !valueOf(given[1])?.[0] : !Number(nums[1]),
    s = play == null || !a.op ? null : solution(a);
  useEffect(() => {
    if (!run || !s) return;
    if (play! >= s.moves.length) return setRun(false);
    const t = setTimeout(() => setPlay(play! + 1), 2600);
    return () => clearTimeout(t);
  });
  if (!a.op)
    return (
      <div style={{ padding: "12px 0 16px 4px" }}>
        <p className="dim" style={{ marginBottom: 14 }}>
          Which numbers, and what do you want to do with them?
        </p>
        {a.fr && <FractionBoxes l={a.fr} on={spot} click={setSpot} choosing />}
        <div className="sizebar">
          {(a.fr ? [] : nums).map((n, i) => (
            <label key={i} className={`field ${n && !isNumber(n) ? "bad" : ""}`} style={{ height: 48, fontSize: 20 }}>
              <input
                style={{ width: 130 }}
                inputMode="decimal"
                autoFocus={!i}
                aria-label={`Number ${i + 1}`}
                data-number={i}
                value={n}
                onChange={(e) => edit((x) => (x.nums[i] = e.target.value.replace(",", ".").trim()), "number" + i)}
              />
            </label>
          ))}
          {many < 6 && (
            <Sq
              c="quiet"
              i="plus"
              t="One more number to add"
              onClick={() => {
                edit((x) => (x.fr ? x.fr[0].t.push(["", "", ""]) : x.nums.push("")));
                if (a.fr) setSpot({ r: 0, c: frAt(many, 1) });
              }}
            />
          )}
          <Btn
            c="quiet kindb"
            onClick={() => {
              edit((x) => {
                // a whole number stays, whichever way one goes
                if (x.fr) ((x.nums = x.fr[0].t.map(([w, n]) => (n ? "" : w))), delete x.fr);
                else x.fr = [{ op: null, t: x.nums.map((n): Fr => [/^\d+$/.test(n) ? n : "", "", ""]) }];
              });
              setSpot(a.fr ? null : { r: 0, c: 1 });
            }}
          >
            {a.fr ? "Without fractions" : "With fractions"}
          </Btn>
        </div>
        <div className="signs">
          {OPS.map((op) => (
            <button
              key={op}
              className="key"
              aria-label={{ "+": "Add", "−": "Subtract", "×": "Multiply", "÷": "Divide" }[op]}
              disabled={!ready || (op != "+" && many > 2) || (op == "÷" && nothing)}
              onClick={() => {
                const n = a.fr
                  ? { op, nums: given!.map((f) => `${f[0]} ${f[1] && `${f[1]}/${f[2]}`}`.trim()), fr: [{ op, t: given! }] }
                  : start(op, nums);
                edit((x) => Object.assign(x, n));
                setSpot(op == "÷" && !a.fr ? { r: Q, c: 0 } : null);
              }}
            >
              <span className="m">{op}</span>
            </button>
          ))}
        </div>
      </div>
    );
  const can = solution(a);
  return (
    <>
      <div className="arx">
        {s ? (
          <>
            <AriView a={played(s, play!)} fresh={play ? s.moves[play - 1].put.map((x) => x[0]) : []} hot={play ? s.moves[play - 1].look : []} />
            <div className="play">
              {play ? s.moves[play - 1].say : "Watch it, move by move."}
              <div className="player">
                <Sq i="skip-back" t="Back" disabled={!play} onClick={() => (setRun(false), setPlay(play! - 1))} />
                <Sq
                  c="go"
                  i={run ? "pause" : "play"}
                  t={run ? "Pause" : "Play"}
                  onClick={() => (play == s.moves.length && setPlay(0), setRun(!run))}
                />
                <Sq i="skip-forward" t="Next" disabled={play == s.moves.length} onClick={() => (setRun(false), setPlay(play! + 1))} />
                <span>
                  {play} of {s.moves.length}
                </span>
              </div>
              <div className="pbar">
                <i style={{ width: `${(play! / s.moves.length) * 100}%` }} />
              </div>
              <Btn onClick={() => setPlay(null)}>Back to my own</Btn>
            </div>
          </>
        ) : (
          <>
            <div>
              {a.fr ? <FractionBoxes l={a.fr} on={spot} click={setSpot} /> : <AriView a={a} on={spot} click={setSpot} />}
              {cross && <p className="dim sml">Click a digit, then the button of the new one.</p>}
            </div>
            {a.help && (
              <div className="help">
                <h5>
                  <Icon k={a.help == "bars" ? "fbar" : a.help} />
                  {
                    {
                      bars: "Fraction bars",
                      blocks: "Blocks",
                      jumps: "Number line",
                      dots: dotted(a) ? `${nums[0]} rows of ${nums[1]}` : "Dots",
                      place: "Place values",
                    }[a.help]
                  }
                  <button aria-label="Hide" title="Hide" onClick={() => edit((x) => (x.help = undefined))}>
                    <Icon k="x" />
                  </button>
                </h5>
                <Help k={a.help} a={a} />
              </div>
            )}
          </>
        )}
      </div>
      {!s && (
        <div className="ariend">
          <span className="dim">
            {a.fr
              ? a.fr.length < 2 && "“New fractions” or “Result” goes on."
              : a.op != "÷" && !a.rows.some((r, i) => r.t == "d" && i >= nums.length) && "“Add a row” begins the result."}
          </span>
          <label className="field">
            <span className="dim">Unit</span>
            <input
              aria-label="Unit of the result, if there is one"
              value={a.unit ?? ""}
              onChange={(e) => edit((x) => (x.unit = e.target.value || undefined), "unit")}
            />
          </label>
          <Btn
            c="quiet"
            i="undo-2"
            onClick={() => (
              edit((x) => Object.assign(x, newAri(), a.fr ? { fr: [{ op: null, t: given! }] } : { nums })),
              setSpot(a.fr ? { r: 0, c: 1 } : null)
            )}
          >
            Other numbers
          </Btn>
          {can && a.asked && (
            <Btn c="quiet" i="play" onClick={() => (setPlay(0), setRun(true))}>
              Watch the solution
            </Btn>
          )}
        </div>
      )}
    </>
  );
}

function ChartEditor({
  c,
  which,
  setWhich,
  e,
  edit,
}: {
  c: Chart;
  which: number;
  setWhich: (n: number, r: Row) => void;
  e: { cursor: Cursor; place: (c: Cursor) => void };
  edit: (f: (c: Chart) => void, live?: string) => void;
}) {
  const table = !["fx", "nline"].includes(c.t),
    cell = (r: number, k: 0 | 1, v: string) =>
      edit((x) => {
        x.cells[r][k] = v;
        if (x.cells.at(-1)!.some(Boolean) && x.cells.length < 60) x.cells.push(["", ""]);
      }, `cell${r},${k}`);
  const by = (x: number, y: number) =>
    edit((g) => {
      const near = g.pts.findIndex((p) => Math.hypot(p[0] - x, c.t == "nline" ? 0 : p[1] - y) < (g.view[1] - g.view[0]) / 40);
      const round = (v: number) => Math.round(v * 2) / 2;
      if (near >= 0) g.pts.splice(near, 1);
      else g.pts.push([round(x), c.t == "nline" ? 0 : round(y)]);
    });
  const view = (k: number) =>
    edit((x) => {
      const m = (x.view[0] + x.view[1]) / 2,
        n = (x.view[2] + x.view[3]) / 2,
        [w, h] = [Math.max(1, ((x.view[1] - x.view[0]) / 2) * k), Math.max(1, ((x.view[3] - x.view[2]) / 2) * k)];
      if (w <= 60) x.view = [Math.round(m - w), Math.round(m + w), Math.round(n - h), Math.round(n + h)];
    });
  const shift = (dx: number, dy: number) =>
    edit((x) => {
      const w = Math.max(1, Math.round((x.view[1] - x.view[0]) / 5));
      x.view = [x.view[0] + dx * w, x.view[1] + dx * w, x.view[2] + dy * w, x.view[3] + dy * w];
    });
  return (
    <div className="chartrow">
      {table && (
        <table className="vtab">
          <tbody>
            <tr>
              {([0, 1] as const).map((k) => (
                <th key={k}>
                  <input
                    aria-label={k ? "Name of the second column" : "Name of the first column"}
                    placeholder={c.t == "hist" ? (k ? "How many" : "From") : k ? "Number" : c.t == "line" || c.t == "scat" ? "x" : "Name"}
                    value={c.head[k]}
                    onChange={(ev) => edit((x) => (x.head[k] = ev.target.value), "head" + k)}
                  />
                </th>
              ))}
            </tr>
            {c.cells.map((r, i) => (
              <tr key={i}>
                {([0, 1] as const).map((k) => (
                  <td key={k}>
                    <input aria-label={`Row ${i + 1}, column ${k + 1}`} value={r[k]} onChange={(ev) => cell(i, k, ev.target.value)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="chart">
        <ChartView c={c} on={table ? undefined : by} />
      </div>
      {!table && (
        <div style={{ minWidth: 200 }}>
          {c.t == "fx" &&
            c.fs.map((f, i) => (
              <div key={i} className="math sm" onClick={() => setWhich(i, f)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {f[0] != "y" && "y ="}{" "}
                {f.length || i == which ? (
                  <Formula row={f} e={i == which ? e : { cursor: null, place: (x) => (setWhich(i, f), e.place(x)) }} />
                ) : (
                  <span className="hold">…</span>
                )}
                {c.fs.length > 1 && (
                  <Sq
                    c="quiet"
                    i="x"
                    t="Take this function off"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      edit((x) => {
                        x.fs.splice(i, 1);
                        x.abc = sliders(x);
                      });
                      setWhich(0, c.fs[i ? 0 : 1]);
                    }}
                  />
                )}
              </div>
            ))}
          {c.t == "fx" && c.fs.length < 4 && (
            <Btn c="quiet" i="plus" onClick={() => (edit((x) => x.fs.push([])), setWhich(c.fs.length, []))}>
              Another function
            </Btn>
          )}
          <div className="sliders">
            {(c.t == "fx" ? Object.entries(c.abc) : []).map(([k, v]) => (
              <label key={k}>
                <span className="m">
                  {k} = {String(v).replace("-", "−")}
                </span>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  step=".5"
                  value={v}
                  aria-label={k}
                  style={{ "--p": `${((v + 10) / 20) * 100}%` } as React.CSSProperties}
                  onChange={(ev) => edit((x) => (x.abc[k] = +ev.target.value), "slider" + k)}
                />
              </label>
            ))}
          </div>
          <p className="dim sml">
            {c.t == "fx" && "Letters other than x get a slider. "}A click on the {c.t == "fx" ? "squares" : "line"} sets a point, another one takes it
            off.
          </p>
          <div style={{ display: "flex", gap: 2, marginTop: 8 }}>
            <Sq c="quiet" i="minus" t="Show more" onClick={() => view(1.5)} />
            <Sq c="quiet" i="plus" t="Show less" onClick={() => view(1 / 1.5)} />
            <Sq c="quiet" i="arrow-left" t="To the left" onClick={() => shift(-1, 0)} />
            <Sq c="quiet" i="arrow-right" t="To the right" onClick={() => shift(1, 0)} />
            {c.t == "fx" && (
              <>
                <Sq c="quiet" i="chevron-up" t="Up" onClick={() => shift(0, 1)} />
                <Sq c="quiet" i="chevron-down" t="Down" onClick={() => shift(0, -1)} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
