import { useState, type ReactNode } from "react";
import { Arrow, Btn, Entry, Head, Icon, Menu, Plate, Sign, Socket, Sq, useGo, type Page, H1, Nav } from "../look/ui";
import { CURS, TOP, drop, groupsOf, inside, many, moveGroup, pathTo, put, under, type Group } from "../model";
import { bank, change, db, needsAi, newId, tell, undoable, useDb } from "../store";
import { here, lookup, named } from "../find";
import { Crumbs, Dots, Finder, GroupRow, NameField, Pages, ProblemRow, Stepper, draggable, dropOn, useClosed, useView, type Seen } from "./Tree";
import { ask } from "../ask";

/** A page with a frame in the middle and a panel at the right, as beside a sheet. */
export const Framed = ({ top, side, children, busy }: { top: ReactNode; side: ReactNode; children: ReactNode; busy?: boolean }) => (
  <>
    <Head on="bank" />
    <main id="view">
      <div className="onep">
        <section className="work">
          <div className="sheetw">
            <Socket c={busy ? "busy" : ""}>
              <div className="ph">{top}</div>
              <div className="paper scrolls">{children}</div>
            </Socket>
          </div>
        </section>
        <aside className="ai">
          <div className="sh">
            <Socket c={`slim ${busy ? "busy" : ""}`}>{side}</Socket>
          </div>
        </aside>
      </div>
    </main>
  </>
);
export const Back = ({ t = "Problems", to = { p: "bank" } }: { t?: string; to?: Page }) => {
  const go = useGo();
  return (
    <Btn c="quiet bk" i="chevron-left" onClick={() => go(to)}>
      {t}
    </Btn>
  );
};
export const Side = ({ t, children }: { t: string; children: ReactNode }) => (
  <>
    <Plate>{t}</Plate>
    <div className="aib">{children}</div>
  </>
);
export const Fact = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="fact">
    <span>{k}</span>
    <b>{children}</b>
  </div>
);

type WayIn = ["pen" | "make" | "open", "blue" | "green" | "orange", string, string, () => void, "ai"?];
const Ways = ({ l, big }: { l: WayIn[]; big?: boolean }) => (
  <div className={`ways ${big ? "bigw" : ""}`}>
    {l.map(([k, ink, t, s, act, ai]) => (
      <button className="way" key={k} onClick={act} {...(ai && needsAi())}>
        <Sign k={k} ink={ink} />
        <span>
          <b>{t}</b>
          <small>{s}</small>
        </span>
      </button>
    ))}
  </div>
);
/** The two pages of the Problem bank, each with a tab under the heading. */
const Page1 = ({ on, children }: { on: "bank" | "curs"; children: ReactNode }) => (
  <>
    <Head on="bank" />
    <main id="view">
      <div className="pagep scrolls">
        <div className="wrapk">
          <div className="ptop btop">
            <H1>Problem bank</H1>
            <Arrow />
            <H1>{on == "bank" ? "Problems" : "Curriculums"}</H1>
          </div>
          <Nav
            c="sub"
            label="Problem bank"
            on={on}
            of={[
              ["bank", "Problems", "layers"],
              ["curs", "Curriculums", "book-open"],
            ]}
          />
          {children}
        </div>
      </div>
    </main>
  </>
);
const nothing = (q: string, root: Group, x: Group, looking: boolean) => (
  <div className="none">
    {q ? (
      <>
        <b>Nothing fits that</b>Try a shorter word.
      </>
    ) : x == root && root.k == CURS ? (
      <>
        <b>No curriculum yet</b>Make one yourself, or let AI make it.
      </>
    ) : (
      <>
        <b>Nothing in it yet</b>
        {!looking && "Add problems from the bank, or make a group."}
      </>
    )}
  </div>
);

/** What a deletion says: with how many below it, and where the problems are now. */
function gone(root: Group, g: Group) {
  const up = pathTo(root, g.k)!.at(-2)!,
    n = under(g).length,
    c = inside(g).length,
    cur = root.k == CURS;
  const rest = !c
    ? ""
    : !cur
      ? ` Its problems are now in “${named(up)}”.`
      : ` Its ${many(c, "problem")} ${c == 1 ? "is" : "are"} ${up == root ? "" : "out of the curriculum, but "}still in the bank.`;
  return `“${named(g)}” is deleted${n ? `, with ${many(n, "subgroup")}` : ""}.${rest}`;
}
export const newGroup = (into: Group, n: string, l: number[] = [], last = false) => {
  const g: Group = { k: newId(), n, l, kids: [] };
  into.kids[last ? "push" : "unshift"](g);
  return g;
};

/** The list of groups and problems that can be changed: one's own groups in the bank, and the curriculums. top: what stands above it, and can make a new one. */
function Editable({ root, v, into, top }: { root: Group; v: Seen; into: (g: Group) => void; top: (make: () => void) => ReactNode }) {
  const go = useGo(),
    [menu, setMenu] = useState(""),
    [naming, setNaming] = useState<{ k: number; fresh: boolean } | null>(null),
    cur = root.k == CURS,
    { x, groups, problems } = lookup(root, v),
    isCur = db.curs.kids.includes(x),
    from: Page = { p: cur ? "curs" : "bank", at: x.k };
  useClosed(v.at, () => setMenu(""));
  const name = (g: Group) => (n: string | null) => {
    // a new group without a name is not kept
    if (n) change(() => (g.n = n));
    else if (naming?.fresh)
      change(() => {
        const up = pathTo(root, g.k)!.at(-2)!;
        up.kids.splice(up.kids.indexOf(g), 1);
        up.l = [...up.l, ...(up == root ? [] : g.l)];
      });
    setNaming(null);
  };
  const add = (no?: number, to = x) => {
    let g!: Group;
    setMenu("");
    change(() => {
      if (no != null) x.l = x.l.filter((n) => n != no);
      g = newGroup(to, "", no == null ? [] : [no], cur);
    });
    // a new one comes last in a curriculum: the page with it is shown
    v.set({ at: to.k, q: "", from: cur ? to.kids.length - 1 : 0 });
    setNaming({ k: g.k, fresh: true });
  };
  const act = (f: () => void) => {
    setMenu("");
    change(f);
  };
  const dropped = (what: string, k: number, where: "in" | "pre" | "post") => {
    const id = +what.slice(1),
      to = named(here(root, { at: k }));
    if (what[0] == "p") moveTo(id, k);
    // a curriculum never becomes a group of another one
    else if (where == "in" && cur && root.kids.some((g) => g.k == id)) return;
    else if (pathTo(here(root, { at: id }), k)) return;
    else if (where == "in") undoable(`“${named(here(root, { at: id }))}” is now in “${to}”.`, () => moveGroup(root, id, k));
    else change(() => moveGroup(root, id, k, where));
  };
  const moveTo = (no: number, k: number) => {
    setMenu("");
    undoable(`“${db.problems.get(no)!.t}” is now in “${named(here(root, { at: k }))}”.`, () => {
      if (!v.q) x.l = x.l.filter((n) => n != no);
      put(root, no, k);
    });
  };
  const groupMenu = (g: Group, at = false) => {
    const up = pathTo(root, g.k)!.at(-2)!,
      l = up.kids,
      i = l.indexOf(g),
      swap = (d: number) => act(() => l.splice(i + d, 0, ...l.splice(i, 1)));
    if (menu == "m" + g.k)
      return (
        <Stepper
          root={root}
          not={g.k}
          off={[up.k]}
          min={2}
          close={() => setMenu("")}
          put={(k) => (setMenu(""), undoable(`“${named(g)}” is now in “${named(here(root, { at: k }))}”.`, () => moveGroup(root, g.k, k)))}
          head={
            <>
              <span className="lab">Move to</span>
              {up != root && !cur && <Entry onClick={() => (setMenu(""), change(() => moveGroup(root, g.k, root.k)))}>{named(root)}</Entry>}
            </>
          }
        />
      );
    if (menu != "g" + g.k) return null;
    return (
      <Menu close={() => setMenu("")}>
        {!at && (
          <Entry i="plus" onClick={() => (setMenu(""), into(g))}>
            Add problems
          </Entry>
        )}
        <Entry i="pencil" onClick={() => (setMenu(""), setNaming({ k: g.k, fresh: false }))}>
          Rename
        </Entry>
        {!at && !v.q && l.length > 1 && (
          <>
            <Entry i="chevron-up" disabled={!i} onClick={() => swap(-1)}>
              Move up
            </Entry>
            <Entry i="chevron-down" disabled={i == l.length - 1} onClick={() => swap(1)}>
              Move down
            </Entry>
          </>
        )}
        {!(cur && up == root) && (
          <Entry i="folder-input" onClick={() => setMenu("m" + g.k)}>
            Move to
          </Entry>
        )}
        <hr />
        <Entry
          i="trash-2"
          onClick={() => {
            setMenu("");
            if (at) v.set({ at: up.k, from: 0 });
            undoable(gone(root, g), () => drop(root, g.k, !cur));
          }}
        >
          {cur && up == root ? "Delete curriculum" : "Delete group"}
        </Entry>
      </Menu>
    );
  };
  const lines = [
    ...groups.map((g) => () => (
      <GroupRow
        key={"g" + g.k}
        g={g}
        enter={() => v.set({ at: g.k, q: "", from: 0 })}
        name={naming?.k == g.k ? <NameField n={g.n} done={name(g)} /> : undefined}
        end={<Dots of={named(g)} open={menu == "g" + g.k} set={(o) => setMenu(o ? "g" + g.k : "")} />}
        menu={groupMenu(g)}
        drag={{ ...draggable("g" + g.k), ...dropOn(g.k, dropped, !v.q) }}
      />
    )),
    ...problems.map((p) => () => (
      <ProblemRow
        key={p.no}
        p={p}
        except={cur ? named(pathTo(root, v.at)?.[1] ?? root) : undefined}
        open={() => go({ p: "problem", no: p.no, from })}
        end={<Dots of={p.t} open={menu == "p" + p.no} set={(o) => setMenu(o ? "p" + p.no : "")} />}
        drag={draggable("p" + p.no)}
        menu={
          menu == "p" + p.no && (
            <Stepper
              root={root}
              off={groupsOf(root, p.no).map((g) => g.k)}
              close={() => setMenu("")}
              put={(k) => moveTo(p.no, k)}
              head={
                <>
                  {!v.q && x != root && (
                    <>
                      <Entry
                        i="x"
                        onClick={() => (setMenu(""), undoable(`“${p.t}” is no longer in “${named(x)}”.`, () => (x.l = x.l.filter((n) => n != p.no))))}
                      >
                        <span className="ell">Take out of “{named(x)}”</span>
                      </Entry>
                      <hr />
                    </>
                  )}
                  {root.kids.length > 0 && <span className="lab">{v.q ? "Put in" : "Move to"}</span>}
                </>
              }
              foot={() => (
                <>
                  <hr />
                  <Entry i="plus" onClick={() => add(p.no)}>
                    {x != root ? "New subgroup" : cur ? "New curriculum" : "New group"}
                  </Entry>
                </>
              )}
            />
          )
        }
      />
    )),
  ];
  return (
    <>
      {top(() => add(undefined, root))}
      <div id="finder">
        <Finder root={root} v={v} hint={cur ? "Find in curriculums" : "Find a problem"}>
          <span className="newg">
            {x != root && (
              <Btn c="quiet" i="plus" onClick={() => into(x)}>
                Add problems
              </Btn>
            )}
            {cur && x != root && <Suggest g={x} />}
            {!(cur && x == root) && (
              <Btn c="quiet" i="folder-plus" onClick={() => add()}>
                {x == root || isCur ? "New group" : "New subgroup"}
              </Btn>
            )}
          </span>
        </Finder>
      </div>
      <div id="blist" className="plist">
        {(root.kids.length > 0 || x != root) && (
          <Crumbs
            root={root}
            v={v}
            drop={(k) => dropOn(k, dropped, false)}
            tail={
              x != root && (
                <i className={`hered ${menu.slice(1) == String(x.k) ? "open" : ""}`}>
                  <Dots of={named(x)} open={menu == "g" + x.k} set={(o) => setMenu(o ? "g" + x.k : "")} />
                  {naming?.k == x.k ? (
                    <Menu close={() => setNaming(null)}>
                      <NameField n={x.n} done={name(x)} />
                    </Menu>
                  ) : (
                    groupMenu(x, true)
                  )}
                </i>
              )
            }
          />
        )}
        {lines.length ? <Pages lines={lines} v={v} /> : nothing(v.q, root, x, false)}
      </div>
    </>
  );
}
/** AI chooses problems of the bank that fit into a group of a curriculum. They go in at once, with a way back. */
function Suggest({ g }: { g: Group }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    const free = bank().filter((p) => !g.l.includes(p.no));
    if (!free.length) return tell("The bank has no other problems yet.");
    setBusy(true);
    try {
      const way = pathTo(db.curs, g.k)!.slice(1).map(named).join(" › "); // prettier-ignore
      const { numbers } = await ask<{ numbers: number[] }>("suggest", `Group: ${way}\n\nProblems:\n${free.slice(0, 1500).map((p) => `${p.no}: ${p.t}`).join("\n")}`); // prettier-ignore
      const nos = [...new Set(numbers)].filter((n) => free.some((p) => p.no == n));
      if (!nos.length) tell("AI found no problem in the bank that fits here.");
      else undoable(`AI put ${many(nos.length, "problem")} into “${named(g)}”.`, () => nos.forEach((n) => put(db.curs, n, g.k)));
    } catch (e) {
      tell((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <Btn c="quiet" i="sparkles" disabled={busy} onClick={run} {...needsAi()}>
      {busy ? "Looking…" : "Problems from AI"}
    </Btn>
  );
}

/** Picking problems from the bank, right at the place where they are needed. */
export function Picker({
  title,
  button,
  have = [],
  done,
  close,
  make,
}: {
  title: string;
  button: string;
  have?: number[];
  done: (nos: number[]) => void;
  close: () => void;
  make?: () => void;
}) {
  const v = useView(TOP),
    [sel, setSel] = useState<number[]>([]),
    { x, groups, problems } = lookup(db.groups, v, bank().filter((p) => !have.includes(p.no))); // prettier-ignore
  const lines = [
    ...groups.map((g) => () => <GroupRow key={"g" + g.k} g={g} enter={() => v.set({ at: g.k, q: "", from: 0 })} end={<i className="more on"><Icon k="chevron-right" /></i>} />), // prettier-ignore
    ...problems.map((p) => () => (
      <ProblemRow
        key={p.no}
        p={p}
        tick={sel.includes(p.no)}
        open={() => setSel(sel.includes(p.no) ? sel.filter((n) => n != p.no) : [...sel, p.no])}
      />
    )),
  ];
  return (
    <div className="picker">
      <div className="phd">
        <Sign k="bank" ink="orange" />
        <b>{title}</b>
        <Sq c="quiet" i="x" t="Close" onClick={close} />
      </div>
      <Finder root={db.groups} v={v} hint="Find a problem" />
      <div className="plist scrolls" id="blist">
        {db.groups.kids.length > 0 && <Crumbs root={db.groups} v={v} />}
        {lines.length ? (
          <Pages lines={lines} v={v} room={400} />
        ) : bank().length ? (
          nothing(v.q, db.groups, x, true)
        ) : (
          <div className="none">
            <b>Your bank is empty</b>Make a problem first, by hand, with AI or from a file.
          </div>
        )}
      </div>
      <div className="pft">
        <span>
          {sel.length ? (
            <>
              <b>{sel.length}</b> {sel.length == 1 ? "problem" : "problems"} chosen
            </>
          ) : (
            "Click the ones you want"
          )}
        </span>
        {make && (
          <button className="link" onClick={make}>
            Make a new one
          </button>
        )}
        <Btn c="pri" disabled={!sel.length} onClick={() => done(sel)}>
          <span className="ell">{button}</span>
          <Icon k="arrow-right" />
        </Btn>
      </div>
    </div>
  );
}
const Into = ({ root, g, close }: { root: Group; g: Group; close: () => void }) => (
  <Picker
    title={`Problems for “${named(g)}”`}
    button={`Add to “${named(g)}”`}
    have={g.l}
    close={close}
    done={(nos) => {
      change(() => [...nos].reverse().forEach((n) => put(root, n, g.k)));
      close();
    }}
  />
);

export function Bank({ at = TOP }: { at?: number }) {
  useDb();
  const go = useGo(),
    v = useView(pathTo(db.groups, at) ? at : TOP),
    [into, setInto] = useState<Group | null>(null),
    empty = !bank().length && !db.groups.kids.length;
  const ways: WayIn[] = [
    [
      "pen",
      "blue",
      "Make one yourself",
      "On a sheet, with every tool",
      () => go({ p: "edit", no: null, from: { p: "bank", at: v.at }, own: v.at == TOP ? undefined : v.at }),
    ],
    ["make", "green", "Ask AI", "Say what to practice", () => go({ p: "ask" }), "ai"],
    ["open", "orange", "From a file", "A picture, PDF, Word or LaTeX", () => go({ p: "file" }), "ai"],
  ];
  return (
    <Page1 on="bank">
      {empty ? (
        <div className="bempty">
          <h2>Your bank is empty</h2>
          <p>Every problem you make or find stays here, ready for any sheet.</p>
          <Ways l={ways} big />
        </div>
      ) : into ? (
        <Into root={db.groups} g={into} close={() => setInto(null)} />
      ) : (
        <Editable root={db.groups} v={v} into={setInto} top={() => <Ways l={ways} />} />
      )}
    </Page1>
  );
}

/** The curriculums. They are looked through and changed exactly like the problems. */
export function Curriculums({ at = CURS }: { at?: number }) {
  useDb();
  const go = useGo(),
    v = useView(pathTo(db.curs, at) ? at : CURS),
    [into, setInto] = useState<Group | null>(null);
  const ways = (make: () => void): WayIn[] => [
    ["pen", "blue", "Make a curriculum", "Groups as deep as you like", make],
    ["make", "green", "Curriculum from AI", "Say what it should cover", () => go({ p: "curai" }), "ai"],
    ["open", "orange", "Curriculum from a document", "A program, a book's contents", () => go({ p: "curai" }), "ai"],
  ];
  return (
    <Page1 on="curs">
      {into ? (
        <Into root={db.curs} g={into} close={() => setInto(null)} />
      ) : (
        <Editable root={db.curs} v={v} into={setInto} top={(make) => <Ways l={ways(make)} />} />
      )}
    </Page1>
  );
}
