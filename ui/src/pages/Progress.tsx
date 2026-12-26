import { useState } from "react";
import { crestP } from "../look/drawings.js";
import { Btn, Folder, H1, Head, Panel, Seg, useGo } from "../look/ui";
import { count, inside, many, percent, solved, stateOf, type Group } from "../model";
import { bank, db, newSheet, useDb } from "../store";
import { lookup, named } from "../find";
import { Crumbs, Finder, Pages, useView } from "./Tree";

const STATES = ["Without help", "With hints", "Failed", "Not solved yet"],
  ALL = -3;
type Count = number[];
type Sort = "own" | "most" | "least" | "help";
const helped = (c: Count) => c[2] / (c[1] + c[2] || 1);
const SORT: Record<Sort, (a: Count, b: Count) => number> = {
  own: () => 0,
  most: (a, b) => solved(b) - solved(a),
  least: (a, b) => solved(a) - solved(b),
  help: (a, b) => helped(b) - helped(a),
};
const says = (c: Count) => [many(c[0], "problem"), ...STATES.map((s, i) => `${s}: ${c[i + 1].toLocaleString("en-US")}`)].join("\n");
/** One unbroken bar, as long as all problems of the group: without help, with hints, failed. */
const Bar = ({ c }: { c: Count }) => (
  <div className="hbar">{c.slice(1, 4).map((v, k) => v > 0 && <i key={k} className={`h${k}`} style={{ width: `${(v / c[0]) * 100}%` }} />)}</div>
);

/** How much is solved in each curriculum: the bank's list, one group at a time. */
export function Progress() {
  useDb();
  const go = useGo(),
    [sort, setSort] = useState<Sort>("own"),
    v = useView(ALL);
  // each problem is looked up once, however many groups it stands in
  const states = new Map(bank().map((p) => [p.no, stateOf(db.sheets, p.no)])),
    how = (no: number) => states.get(no) ?? 3,
    of = (g: Group) => count(inside(g).filter((n) => states.has(n)), how), // prettier-ignore
    placed = new Set(inside(db.curs)),
    root: Group = { k: ALL, n: "Overall", l: [], kids: [...db.curs.kids, { k: -4, n: "In no curriculum", l: bank().filter((p) => !placed.has(p.no)).map((p) => p.no), kids: [] }] }; // prettier-ignore
  const { x, groups, problems } = lookup(root, v),
    total = of(x),
    rows = groups
      .map((g) => ({ g, c: of(g) }))
      .filter((r) => r.c[0])
      .sort((a, b) => SORT[sort](a.c, b.c)),
    single = [...problems].sort((a, b) => SORT[sort](count([a.no], how), count([b.no], how)));
  const lines = [
    ...rows.map(({ g, c }) => () => (
      <div className="mysheet gset prog" key={"g" + g.k} title={says(c)}>
        <button className="hit" aria-label={`${named(g)}, ${percent(c)} solved`} onClick={() => v.set({ at: g.k, q: "", from: 0 })} />
        <div className="pn">
          <Folder full />
          <b>{named(g)}</b>
        </div>
        <Bar c={c} />
        <em>{percent(c)}</em>
      </div>
    )),
    ...single.map((p) => () => (
      <div className="mysheet prog prob" key={p.no}>
        <button className="hit" aria-label={`${p.t}, ${STATES[how(p.no)]}`} onClick={() => go({ p: "problem", no: p.no, from: { p: "progress" } })} />
        <div className="pn">
          <b title={p.t}>{p.t}</b>
        </div>
        <div className="pst">
          <i className={`h${how(p.no)}`} />
          {STATES[how(p.no)]}
        </div>
      </div>
    )),
  ];
  return (
    <>
      <Head on="progress" />
      <main id="view">
        <div className="pagep scrolls">
          {!bank().length ? (
            <div className="wrapp">
              <div className="ptop">
                <div>
                  <h1>Nothing solved yet</h1>
                  <p>Solve your first problem, and your progress starts here.</p>
                </div>
              </div>
              <Panel t="Solved">
                <div className="noprog">
                  <div className="stat">
                    <span className="aia">
                      <img className="crestp" src={crestP()} alt="" />
                    </span>
                    <b>No problems yet</b>
                  </div>
                  <Btn c="pri" i="plus" onClick={() => go({ p: "sheet", id: newSheet().id })}>
                    New sheet
                  </Btn>
                </div>
              </Panel>
            </div>
          ) : (
            <div className="wrapk">
              <div className="ptop">
                <div>
                  <H1>Progress</H1>
                  <p>How much is solved. 100% is every problem.</p>
                </div>
                <div className="legend">
                  {STATES.map((t, i) => (
                    <span key={t}>
                      <i className={`h${i}`} />
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div id="finder">
                <Finder root={root} v={v} hint="Find a group or problem">
                  <div className="grpb">
                    <span>Sort by</span>
                    <Seg
                      label="Sort by"
                      v={sort}
                      set={setSort}
                      of={[
                        ["own", "Curriculum's order"],
                        ["most", "Most solved"],
                        ["least", "Least solved"],
                        ["help", "Most hints"],
                      ]}
                    />{" "}
                    {/* prettier-ignore */}
                  </div>
                </Finder>
              </div>
              <div id="blist" className="plist">
                <Crumbs root={root} v={v} />
                {total[0] > 0 && (
                  <div className="prog sumup" title={says(total)}>
                    <div className="pn">
                      <span>
                        {(total[1] + total[2]).toLocaleString("en-US")} of {many(total[0], "problem")} solved
                      </span>
                    </div>
                    <Bar c={total} />
                    <em>{percent(total)}</em>
                  </div>
                )}
                {lines.length ? (
                  <Pages lines={lines} v={v} />
                ) : (
                  <div className="none">
                    <b>{v.q ? "Nothing fits that" : "Nothing in it yet"}</b>
                    {v.q && "Try a shorter word."}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
