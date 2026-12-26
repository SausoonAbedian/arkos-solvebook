import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Brand, Btn, Icon, Item, Nav, Plate, Seg, Sign, Socket, Sq, useGo, type Page } from "../look/ui";
import type { Row } from "../math/row";
import { fromTex, toTex } from "../math/tex";
import { STATUS, TOP, inside, pathTo, put, under, type Entry, type Step, type StepKind } from "../model";
import { Picker, Side } from "../pages/Bank";
import { Places } from "../pages/Places";
import { LEVEL } from "../pages/Tree";
import { change, db, newEntry, newId, newProblem, numberOf, undoable, useDb, type Draft } from "../store";
import { useAi } from "./AiPanel";
import { SaveAs } from "./SaveAs";
import { KINDS, StepBox } from "./Steps";
import { useWork } from "./Work";

/** The page of the sheet and of the editor: tools, what is in the middle, and the panel at the right. */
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
  open,
  won,
}: {
  head: ReactNode;
  dock: ReactNode;
  list?: ReactNode;
  plate: ReactNode;
  top?: ReactNode;
  side: ReactNode;
  children: ReactNode;
  zoom: number;
  frame?: string;
  open?: boolean;
  won?: boolean;
}) => {
  const paper = useRef<HTMLDivElement>(null);
  // a figure or chart that is wider than the sheet gets smaller, so that nothing of it is cut off
  useLayoutEffect(() => {
    for (const n of paper.current!.querySelectorAll<HTMLElement>(".step .bd>:is(.geo,.chart,.chartrow,.arx),.step .bd>div>.geo")) {
      n.style.zoom = "";
      const t = n.closest<HTMLElement>(".step")!,
        room = t.querySelector<HTMLElement>(".bd")!.clientWidth,
        k = room / Math.max(parseFloat(n.style.width) || 0, n.scrollWidth);
      if (k < 0.995 && room) n.style.zoom = String(k);
    }
  });
  return (
    <>
      {head}
      <main id="view">
        <div className={`sheetp ${list ? "" : "nolist"} ${open ? "open" : ""} ${won ? "won" : ""}`}>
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
                <div className="ph">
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
          <aside className="ai">
            <div className="sh">
              <Socket c={`slim ${frame}`}>{side}</Socket>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
};

export function SheetPage({ id, save }: { id: number; save?: boolean }) {
  useDb();
  const go = useGo(),
    s = db.sheets.find((x) => x.id == id),
    [picking, setPicking] = useState(false),
    [saving, setSaving] = useState(!!save),
    [name, setName] = useState<string | null>(null);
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
  const keepName = () => {
    if (name?.trim()) touch(() => (s.n = name.trim()));
    setName(null);
  };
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
        {name == null ? (
          <button title="Rename" onClick={() => setName(s.n)} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {s.n}
          </button>
        ) : (
          <input
            className="field"
            style={{ height: 34, width: 300 }}
            autoFocus
            value={name}
            aria-label="Name of the sheet"
            onFocus={(x) => x.target.select()}
            onChange={(x) => setName(x.target.value)}
            onBlur={keepName}
            onKeyDown={(x) => (x.key == "Enter" ? keepName() : x.key == "Escape" && setName(null))}
          />
        )}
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
  const newer = p && !p.gone && !over && e.v < p.vers.length - 1;
  return (
    <Layout
      head={head}
      dock={w.dock}
      list={list}
      plate="Sheet"
      zoom={w.zoom}
      open={w.wide}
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
            <button
              className="link"
              onClick={() => go({ p: "edit", no: p!.no, from: { p: "sheet", id: db.sheets.find((s) => s.entries.includes(e))!.id } })}
            >
              Edit
            </button>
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
      </section>
      {ai.below}
    </Layout>
  );
}

/** Making or changing a problem: a sheet that is the editor of a single one. Saving a change makes a new version. */
export function ProblemEditor({ no, from, own, cur }: Extract<Page, { p: "edit" }>) {
  useDb();
  const go = useGo(),
    p = no == null ? null : db.problems.get(no)!,
    k = String(no ?? "new"),
    where = (root: typeof db.curs) => (no == null ? [] : [root, ...under(root)].filter((g) => g.l.includes(no)).map((g) => g.k)),
    last = p?.vers.at(-1),
    [d, setD] = useState<Draft>(
      () =>
        db.drafts[k] ?? {
          t: p?.t ?? "",
          d: p?.d ?? 2,
          steps: structuredClone(last?.steps ?? []),
          end: last?.end.length ? [{ id: newId(), k: "alg", row: last.end }] : [],
          cur: p ? where(db.curs) : cur != null ? [cur] : [],
          own: p ? where(db.groups).filter((x) => x != TOP) : own != null && own != TOP ? [own] : [],
        },
    ),
    past = useRef<Step[][]>([]),
    next = useRef<Step[][]>([]);
  const set = (x: Partial<Draft>) => {
    const n = { ...d, ...x };
    setD(n);
    change(() => (db.drafts[k] = n));
  };
  const swap = (a: Step[][], b: Step[][]) => {
    const s = a.pop();
    if (s) (b.push(d.steps), set({ steps: s }));
  };
  const w = useWork({
    steps: d.steps,
    next: "Next part",
    save: (steps, live) => {
      if (!live || !past.current.length) past.current.push(d.steps);
      next.current = [];
      set({ steps });
    },
    undo: () => swap(past.current, next.current),
    redo: () => swap(next.current, past.current),
  });
  const end = d.end[0]?.k == "alg" ? d.end[0].row : [],
    leave = () => (change(() => delete db.drafts[k]), go(from));
  const saveIt = () => {
    const steps = d.steps.filter((s) => (s.k != "text" && s.k != "alg") || s.row.length),
      t = d.t.trim() || "A problem without a name";
    let q = p;
    change(() => {
      const same = p && JSON.stringify([last!.steps, last!.end]) == JSON.stringify([steps, end]);
      if (!p) q = newProblem({ t, d: d.d, src: "Made by hand", steps, end, hand: true });
      else {
        Object.assign(p, { t, d: d.d });
        if (!same) p.vers.push({ at: new Date().toISOString(), steps, end });
      }
      for (const [root, l] of [
        [db.curs, d.cur],
        [db.groups, d.own],
      ] as const) {
        // prettier-ignore
        for (const g of [root, ...under(root)]) if (!l.includes(g.k)) g.l = g.l.filter((n) => n != q!.no);
        for (const x of l) if (pathTo(root, x) && !inside(pathTo(root, x)!.at(-1)!).includes(q!.no)) put(root, q!.no, x);
      }
      delete db.drafts[k];
      // made from a sheet, it goes right onto it
      if (from.p == "sheet") {
        const s = db.sheets.find((x) => x.id == from.id);
        if (s && !p) {
          if (!s.entries.length && s.n == "New sheet") s.n = t;
          s.open = s.entries.length;
          s.entries.push(newEntry(q!.no));
        }
      }
    });
    go(p && from.p != "sheet" ? { p: "problem", no: p.no, from } : from);
  };
  return (
    <Layout
      head={
        <header className="head" id="head">
          <Brand />
          <div className="doc">
            <span>{p ? p.t : "New problem"}</span>
            <small>{p ? "" : "Not in the bank yet"}</small>
          </div>
          <div className="hr">
            <Nav on="bank" />
          </div>
        </header>
      }
      dock={w.dock}
      open={w.wide}
      zoom={w.zoom}
      plate={
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Btn c="quiet bk" i="chevron-left" onClick={leave}>
            Cancel
          </Btn>
          {p ? `Problem ${numberOf(p.no)}` : "New problem"}
        </span>
      }
      top={p && <span className="chip">Version {p.vers.length}</span>}
      side={
        <Side t="About this problem">
          <label className="lab" htmlFor="en">
            Name
          </label>
          <label className="field">
            <input id="en" value={d.t} placeholder="A name for it" onChange={(x) => set({ t: x.target.value })} />
          </label>
          <Places cur={d.cur} own={d.own} setCur={(l) => set({ cur: l })} setOwn={(l) => set({ own: l })} />
          <div className="lab">Difficulty</div>
          <Seg c="full" label="Difficulty" v={d.d} set={(x) => set({ d: x })} of={([1, 2, 3] as const).map((x) => [x, LEVEL[x]])} />
          <EndValue v={end} set={(row) => set({ end: row.length ? [{ id: 0, k: "alg", row }] : [] })} />
          <div className="end2">
            <Btn c="pri" i="check" disabled={!d.steps.length} onClick={saveIt}>
              {p ? "Save" : "Save to the bank"}
            </Btn>
            {p && <p className="dim sml">A change makes version {p.vers.length + 1}. Sheets that use an older one keep it.</p>}
          </div>
        </Side>
      }
    >
      <section>
        {!d.steps.length && (
          <p className="dim" style={{ margin: "6px 28px 14px 46px" }}>
            What does the problem say? Begin with a text, a figure or a formula.
          </p>
        )}
        {w.list}
      </section>
    </Layout>
  );
}
/** The end value is typed: a number, or LaTeX for more. */
function EndValue({ v, set }: { v: Row; set: (r: Row) => void }) {
  const [t, setT] = useState(() => toTex(v));
  return (
    <>
      <label className="lab" htmlFor="ev">
        End value, if there is one
      </label>
      <label className="field">
        <input
          id="ev"
          value={t}
          placeholder="4"
          onChange={(x) => {
            setT(x.target.value);
            set(fromTex(x.target.value.replaceAll("$", "")));
          }}
        />
      </label>
      <p className="dim sml">Only this is kept, never the steps. Nobody sees it before the problem is solved.</p>
    </>
  );
}
