import { useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { lay } from "../look/drawings.js";
import { Brand, Btn, Entry as MenuEntry, Head, Icon, Item, Menu, Plate, Sign, Socket, Sq, useGo, type Page } from "../look/ui";
import { STATUS, TOP, put, type Entry, type Step, type StepKind } from "../model";
import { Picker } from "../pages/Bank";
import { Dots } from "../pages/Tree";
import { change, db, dropProblem, forget, keepProblem, newEntry, newProblem, sheetWith, undoable, useDb } from "../store";
import { useAi } from "./AiPanel";
import { SaveAs } from "./SaveAs";
import { KINDS, StepBox } from "./Steps";
import { filled } from "./check";
import { useWork } from "./Work";

/** A name that can be changed right where it stands. */
function Title({ n, set, label }: { n: string; set: (n: string) => void; label: string }) {
  const [name, setName] = useState<string | null>(null);
  const keep = () => {
    if (name?.trim()) set(name.trim());
    setName(null);
  };
  return name == null ? (
    <button className="title" title="Rename" onClick={() => setName(n)}>
      <span className="ell">{n}</span>
    </button>
  ) : (
    <input
      className="field"
      style={{ height: 34, width: 300 }}
      autoFocus
      value={name}
      aria-label={label}
      onFocus={(x) => x.target.select()}
      onChange={(x) => setName(x.target.value)}
      onBlur={keep}
      onKeyDown={(x) => (x.key == "Enter" ? keep() : x.key == "Escape" && setName(null))}
    />
  );
}

/** The page of the sheet and of the editor: tools, what is in the middle, and on a sheet the panel at the right. */
const Layout = ({
  head,
  dock,
  list,
  plate,
  top,
  side,
  children,
  zoom,
  frame = "",
  won,
  cls = "",
}: {
  head: ReactNode;
  dock: ReactNode;
  list?: ReactNode;
  plate: ReactNode;
  top?: ReactNode;
  side?: ReactNode;
  children: ReactNode;
  zoom: number;
  frame?: string;
  won?: boolean;
  cls?: string;
}) => {
  const paper = useRef<HTMLDivElement>(null);
  // in a window of another size it is worked out again
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    addEventListener("resize", again);
    return () => removeEventListener("resize", again);
  }, []);
  // a figure, chart or formula that is wider than the sheet gets smaller, so that nothing of it is cut off
  useLayoutEffect(() => {
    for (const n of paper.current!.querySelectorAll<HTMLElement>(".step .bd>:is(.geo,.chart,.chartrow,.arx,.math),.step .bd>div>.geo")) {
      n.style.zoom = "";
      n.style.removeProperty("--gw");
      n.classList.remove("lines");
      const t = n.closest<HTMLElement>(".step")!,
        room = t.querySelector<HTMLElement>(".bd")!.clientWidth,
        k = room / Math.max(parseFloat(n.style.width) || 0, n.scrollWidth);
      if (k > 0.995 || !room) continue;
      // a formula stays large enough to be read; what is then still too long goes on in the next line
      const least = n.classList.contains("math") ? 0.6 : 0;
      n.style.zoom = String(Math.max(least, k));
      // the squares keep lines of one pixel, however small the figure is shown
      n.style.setProperty("--gw", `${1 / Math.max(least, k)}px`);
      n.classList.toggle("lines", k < least);
    }
  });
  // the pages of the notebook lie elsewhere when a figure is open
  useLayoutEffect(() => {
    lay();
    return () => void requestAnimationFrame(lay);
  }, [cls]);
  return (
    <>
      {head}
      <main id="view">
        <div className={`sheetp ${list ? "" : "nolist"} ${won ? "won" : ""} ${cls}`}>
          {dock}
          {list && (
            <aside className="probs">
              <div className="sh">
                <Socket c="slim">{list}</Socket>
              </div>
            </aside>
          )}
          <section className="work">
            <div className="sheetw">
              <Socket c={frame}>
                <div className="ph" style={{ "--z": zoom } as CSSProperties}>
                  <span className="plate">{plate}</span>
                  <span className="rule" />
                  {top}
                </div>
                <div className="paper scrolls" ref={paper}>
                  <div className="sc" style={{ zoom }}>
                    {children}
                  </div>
                </div>
              </Socket>
            </div>
          </section>
          {side && (
            <aside className="ai">
              <div className="sh">
                <Socket c={`slim ${frame}`}>{side}</Socket>
              </div>
            </aside>
          )}
        </div>
      </main>
    </>
  );
};

/** A step in its editor: its tools, a paper that is all its own, and at the right what is chosen or what one needs to read. */
const Drawing = ({ w, head }: { w: ReturnType<typeof useWork>; head: ReactNode }) =>
  w.editor && (
    <Layout key="drawing" cls="drawing" head={head} dock={w.dock} zoom={w.editor.zoom} plate={w.editor.back} top={w.editor.top} side={w.editor.side}>
      {w.editor.paper}
      {w.aids}
    </Layout>
  );

export function SheetPage({ id, save }: { id: number; save?: boolean }) {
  useDb();
  const go = useGo(),
    s = db.sheets.find((x) => x.id == id),
    [picking, setPicking] = useState(false),
    [saving, setSaving] = useState(!!save);
  useEffect(() => {
    // the sheet may have gone with an undo
    if (!s) go({ p: "sheets" });
  }, [s, go]);
  if (!s) return null;
  const at = Math.min(s.open, s.entries.length - 1),
    e = s.entries[at];
  const touch = (f: () => void) =>
    change(() => {
      f();
      s.at = new Date().toISOString();
    });
  const add = (nos: number[]) => {
    touch(() => {
      if (!s.entries.length && s.n == "New sheet") s.n = db.problems.get(nos[0])!.t;
      s.open = s.entries.length;
      s.entries.push(...nos.map(newEntry));
    });
    setPicking(false);
  };
  const next = () => {
    const n = s.entries.findIndex((x, i) => i > at && x.state > 2),
      m = n < 0 ? s.entries.findIndex((x) => x.state > 2) : n;
    if (m < 0) setPicking(true);
    else change(() => (s.open = m));
  };
  const head = (
    <header className="head" id="head">
      <Brand />
      <div className="doc">
        <Sq c="quiet" i="house" t="Home" onClick={() => go({ p: "home" })} />
        <Title n={s.n} label="Name of the sheet" set={(n) => touch(() => (s.n = n))} />
      </div>
      <div className="hr">
        <Btn i="layers" onClick={() => go({ p: "bank" })}>
          Problem bank
        </Btn>
        <Btn i="save" disabled={!s.entries.length} onClick={() => setSaving(true)}>
          Save as
        </Btn>
        <Sq i="settings" t="Settings" onClick={() => go({ p: "settings" })} />
      </div>
    </header>
  );
  const title = (x: Entry) => (x.no == null ? "My own steps" : (db.problems.get(x.no)?.t ?? "A problem"));
  const list = (
    <>
      <Plate>Problems</Plate>
      <div className="aib">
        {s.entries.length ? (
          <div className="plines">
            {s.entries.map((x, i) => (
              <div className="plw" key={x.id}>
                <button
                  className="pl"
                  aria-current={i == at && !picking ? "true" : undefined}
                  onClick={() => (setPicking(false), change(() => (s.open = i)))}
                >
                  <span>
                    <b>
                      {s.entries.length > 1 && `${i + 1}. `}
                      {title(x)}
                    </b>
                    <small>{STATUS[x.state]}</small>
                  </span>
                </button>
                <button
                  className="plx"
                  title="Take it off the sheet"
                  aria-label={`Take ${title(x)} off the sheet`}
                  onClick={() =>
                    undoable(`“${title(x)}” is off the sheet.`, () => {
                      s.entries.splice(i, 1);
                      if (s.open > i || s.open >= s.entries.length) s.open = Math.max(0, s.open - 1);
                    })
                  }
                >
                  <Icon k="x" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="dim sml">No problems yet.</p>
        )}
        <div className="list">
          <Item i="plus" onClick={() => setPicking(true)}>
            Add from the bank
          </Item>
        </div>
      </div>
    </>
  );
  const picker = picking && (
    <Picker
      title="From the bank"
      button="Put them on the sheet"
      have={s.entries.flatMap((x) => (x.no != null && x.state > 2 ? [x.no] : []))}
      done={add}
      close={() => setPicking(false)}
      make={() => go({ p: "edit", no: null, from: { p: "sheet", id } })}
    />
  );
  const own = (k: StepKind) => {
    touch(() => {
      s.open = s.entries.length;
      s.entries.push(newEntry(null));
    });
    setFirst(k);
  };
  return (
    <>
      {e && !picking ? (
        <Solving
          key={e.id}
          e={e}
          n={s.entries.length > 1 ? at + 1 : 0}
          touch={touch}
          next={next}
          similar={() => setPicking(true)}
          head={head}
          list={list}
          first={first}
        />
      ) : (
        <Idle head={head} list={list}>
          {picker || (
            <div className="blank">
              <h2>What comes first?</h2>
              <div className="two">
                <button className="bigb" data-go="sheet-pick" onClick={() => setPicking(true)}>
                  <Sign k="bank" ink="orange" />
                  <b>From the bank</b>
                  <small>Pick one problem or several</small>
                </button>
                <div className="bigb still2">
                  <b>A step of my own</b>
                  <small>Without any problem</small>
                  <div className="kinds">
                    {(Object.keys(KINDS) as StepKind[]).map((k) => (
                      <button key={k} className="addb" data-kind={k} onClick={() => own(k)}>
                        <Icon k={KINDS[k][1]} />
                        {KINDS[k][0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </Idle>
      )}
      {saving && <SaveAs s={s} close={() => setSaving(false)} />}
    </>
  );
}
/** The kind of step that was chosen for a new, empty sheet; the workbench takes it once. */
let first: StepKind | null = null;
const setFirst = (k: StepKind | null) => (first = k);

/** The sheet while nothing is worked on: empty, or while problems are picked. */
function Idle({ head, list, children }: { head: ReactNode; list: ReactNode; children: ReactNode }) {
  const w = useWork({ steps: [], save: () => {}, undo: () => {}, redo: () => {} });
  return (
    <Layout
      head={head}
      dock={w.dock}
      list={list}
      plate="Sheet"
      zoom={w.zoom}
      side={
        <>
          <Plate>Arkos AI</Plate>
          <div className="aib">
            <p className="dim">It checks your steps here, whenever you ask.</p>
          </div>
        </>
      }
    >
      {children}
      {w.aids}
    </Layout>
  );
}

function Solving({
  e,
  n,
  touch,
  next,
  similar,
  head,
  list,
  first,
}: {
  e: Entry;
  n: number;
  touch: (f: () => void) => void;
  next: () => void;
  similar: () => void;
  head: ReactNode;
  list: ReactNode;
  first: StepKind | null;
}) {
  const p = e.no == null ? null : db.problems.get(e.no),
    ver = p?.vers[e.v],
    over = e.state < 3,
    go = useGo();
  const step = (from: string[], to: string[]) => {
    if (over || !from.length) return;
    touch(() => {
      to.push(JSON.stringify(e.steps));
      e.steps = JSON.parse(from.pop()!);
    });
  };
  const w = useWork({
    steps: e.steps,
    locked: over,
    given: ver?.steps,
    save: (l, live) =>
      touch(() => {
        // shortcut: the history keeps the last 200 states as they were; with large figures, only what changed should be kept
        if (!live || !e.past.length) e.past = [...e.past.slice(-199), JSON.stringify(e.steps)];
        e.next = [];
        e.steps = l;
        if (e.state == 3) e.state = 4;
      }),
    undo: () => step(e.past, e.next),
    redo: () => step(e.next, e.past),
  });
  const ai = useAi({ e, set: (f) => touch(() => f(e)), next, similar });
  useEffect(() => {
    if (first && !e.steps.length) w.add(first);
    setFirst(null);
    // only when the problem is opened
  }, []);
  useEffect(() => {
    // while a person judges the steps, none of them is open for the tools
    if (ai.mode == "me") w.leave();
  }, [ai.mode]);
  if (w.editor) return <Drawing w={w} head={head} />;
  const newer = p && !p.gone && !over && e.v < p.vers.length - 1;
  return (
    <Layout
      head={head}
      dock={w.dock}
      list={list}
      plate="Sheet"
      zoom={w.zoom}
      won={e.state < 2}
      frame={ai.busy ? "busy" : e.state < 2 ? "won" : ""}
      side={ai.panel}
    >
      {ver && (
        <section>
          <div className="cap">
            <span className="plate">{n ? `Problem ${n}` : "Problem"}</span>
            <span className="chip">
              <Icon k="lock" />
              Locked
            </span>
            {!p!.gone && (
              <button
                className="link"
                onClick={() => go({ p: "edit", no: p!.no, from: { p: "sheet", id: db.sheets.find((s) => s.entries.includes(e))!.id } })}
              >
                Edit
              </button>
            )}
          </div>
          {newer && (
            <div className="newer">
              <Icon k="layers" />
              <span>The bank has a newer version of this problem.</span>
              <Btn onClick={() => go({ p: "problem", no: p.no, from: { p: "sheet", id: db.sheets.find((s) => s.entries.includes(e))!.id } })}>
                Look at it
              </Btn>
              <Btn c="go" onClick={() => touch(() => (e.v = p.vers.length - 1))}>
                Use version {p.vers.length}
              </Btn>
            </div>
          )}
          {ver.steps.map((x, i) => (
            <StepBox key={x.id} n={i + 1} s={x} fixed />
          ))}
          <hr className="thin" />
        </section>
      )}
      <section id="sol" className={e.state < 2 ? "done" : ""}>
        <div className="cap">
          <span className="plate">{ver ? "My solution" : "My steps"}</span>
          {e.state < 2 ? (
            <span className="chip on">
              <Icon k="check" />
              Solved
            </span>
          ) : (
            <span className="chip cnt">{e.steps.length ? `${e.steps.length} ${e.steps.length == 1 ? "step" : "steps"}` : "Not started"}</span>
          )}
          {e.person && (
            <span className="chip">
              <Icon k="user-round-check" />
              Checked by a person
            </span>
          )}
        </div>
        {ai.mode == "me"
          ? e.steps.map((x, i) => (
              <div key={x.id} style={{ position: "relative" }}>
                <StepBox n={i + 1} s={x} fixed />
                <div className="marks2">
                  {(["ok", "bad"] as const).map((k) => (
                    <button
                      key={k}
                      className={`${k == "ok" ? "y" : "n"} ${x.mark == k ? "on" : ""}`}
                      title={k == "ok" ? "Right" : "Wrong"}
                      aria-label={k == "ok" ? "Right" : "Wrong"}
                      aria-pressed={x.mark == k}
                      onClick={() => touch(() => (e.steps[i] = { ...x, mark: x.mark == k ? undefined : k }))}
                    >
                      <Icon k={k == "ok" ? "check" : "x"} />
                    </button>
                  ))}
                </div>
              </div>
            ))
          : w.list}
        {ai.mode == "me" && w.aids}
      </section>
      {ai.below}
    </Layout>
  );
}

/** Making or changing a problem: a sheet that is the editor of a single one. A new one gets its name first. Everything is kept at once: a problem is in the bank as soon as something is written in it, and what is changed in one visit is one new version. */
export function ProblemEditor({ no, from, own = TOP }: Extract<Page, { p: "edit" }>) {
  useDb();
  const go = useGo(),
    mine = useRef({ no, version: false, made: false }),
    p = mine.current.no == null ? undefined : db.problems.get(mine.current.no),
    [t, setT] = useState(p?.t ?? ""),
    // the parts as they are here, also those that are still empty
    [steps, setSteps] = useState<Step[]>(() => structuredClone(p?.vers.at(-1)!.steps ?? [])),
    [name, setName] = useState(""),
    [menu, setMenu] = useState(false),
    past = useRef<Step[][]>([]),
    next = useRef<Step[][]>([]);
  const keep = (n: string, l: Step[]) => {
    setT(n);
    setSteps(l);
    const full = l.filter(filled),
      me = mine.current;
    change(() => {
      const q = me.no == null ? undefined : db.problems.get(me.no);
      if (q && me.made && !full.length) (forget(q.no), Object.assign(me, { no: null }));
      else if (q) keepProblem(q, n, full, me);
      else if (full.length) {
        const q = newProblem({ t: n, d: 2, src: "Made by hand", steps: full, hand: true });
        Object.assign(me, { no: q.no, version: true, made: true });
        put(db.groups, q.no, own);
        // made from a sheet, it goes right onto it
        const s = from.p == "sheet" && db.sheets.find((x) => x.id == from.id);
        if (s) {
          if (!s.entries.length && s.n == "New sheet") s.n = n;
          s.open = s.entries.length;
          s.entries.push(newEntry(q.no));
        }
      }
    });
  };
  const swap = (a: Step[][], b: Step[][]) => {
    const s = a.pop();
    if (s) (b.push(steps), keep(t, s));
  };
  const w = useWork({
    steps,
    next: "Next part",
    all: true,
    // it gets its name first
    locked: !t,
    save: (l, live) => {
      if (!live || !past.current.length) past.current.push(steps);
      next.current = [];
      keep(t, l);
    },
    undo: () => swap(past.current, next.current),
    redo: () => swap(next.current, past.current),
  });
  const back = (
    <Btn c="quiet bk" i="chevron-left" onClick={() => go(from)}>
      Back
    </Btn>
  );
  if (!t)
    return (
      <Layout head={<Head on="bank" />} dock={w.dock} zoom={1} plate={back}>
        <form className="nameit" onSubmit={(e) => (e.preventDefault(), name.trim() && keep(name.trim(), steps))}>
          <label htmlFor="pname">What is the name of the problem?</label>
          <div>
            <span className="field">
              <input id="pname" autoFocus autoComplete="off" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
            </span>
            <Btn c="quiet" disabled={!name.trim()}>
              Continue
              <Icon k="arrow-right" />
            </Btn>
          </div>
        </form>
      </Layout>
    );
  if (w.editor) return <Drawing w={w} head={<Head on="bank" />} />;
  return (
    <Layout
      head={<Head on="bank" />}
      dock={w.dock}
      zoom={w.zoom}
      plate={
        <span className="naming">
          {back}
          <Title n={t} label="Name of the problem" set={(n) => keep(n, steps)} />
        </span>
      }
      top={
        p && (
          <span className={`hered ${menu ? "open" : ""}`}>
            <Dots of={p.t} open={menu} set={setMenu} />
            {menu && (
              <Menu close={() => setMenu(false)}>
                <MenuEntry i="plus" onClick={() => go({ p: "sheet", id: sheetWith(p).id })}>
                  Put it on a sheet
                </MenuEntry>
                {p.vers.length > 1 && (
                  <MenuEntry i="history" onClick={() => go({ p: "problem", no: p.no, from })}>
                    Older versions
                  </MenuEntry>
                )}
                <hr />
                <MenuEntry i="trash-2" onClick={() => (go(from), dropProblem(p))}>
                  Delete problem
                </MenuEntry>
              </Menu>
            )}
          </span>
        )
      }
    >
      <section>
        {!steps.length && <p className="dim begin">What does the problem say? Begin with a text, a figure or a formula.</p>}
        {w.list}
      </section>
    </Layout>
  );
}
