import { useState } from "react";
import { Btn, Icon, useGo, type Page } from "../look/ui";
import { Formula } from "../math/Formula";
import { groupsOf, when } from "../model";
import { change, db, newEntry, newSheet, numberOf, undoable, useDb } from "../store";
import { StepBox } from "../sheet/Steps";
import { Back, Fact, Framed, Side } from "./Bank";
import { LEVEL, curriculumsOf } from "../find";

/** How hard, as three slits. */
export const Level = ({ d }: { d: number }) => (
  <span className="lvl" title={LEVEL[d]}>
    {[1, 2, 3].map((i) => (
      <i key={i} className={i <= d ? "on" : ""} />
    ))}
    <em>{LEVEL[d]}</em>
  </span>
);

/** One problem and its versions. */
export function OneProblem({ no, from }: { no: number; from: Page }) {
  useDb();
  const go = useGo(),
    p = db.problems.get(no)!,
    last = p.vers.length - 1,
    [v, setV] = useState(last),
    [end, setEnd] = useState(false),
    at = Math.min(v, last),
    ver = p.vers[at],
    // the kept result stays hidden before the problem is solved; one can ask for it
    names = { curs: "Curriculums", design: "Curriculum designer", progress: "Progress" } as Record<string, string>;
  const users = (i: number) => db.sheets.filter((s) => s.entries.some((e) => e.no == no && e.v == i)).map((s) => s.n);
  return (
    <Framed
      on={from.p == "curs" || from.p == "design" ? "curs" : "bank"}
      top={
        <>
          <Back t={names[from.p] ?? "Problems"} to={from} />
          <span className="plate">Problem {numberOf(no)}</span>
          <span className="rule" />
          {at < last && <span className="chip">An older version</span>}
        </>
      }
      side={
        <Side t={p.t}>
          <div className="facts">
            <Fact k="Difficulty">
              <Level d={p.d} />
            </Fact>
            <Fact k="From">{p.src}</Fact>
            <Fact k="Curriculum">{curriculumsOf(no).join(", ") || "None"}</Fact>
            <Fact k="My groups">
              {groupsOf(db.groups, no)
                .map((g) => g.n)
                .join(", ") || "None"}
            </Fact>
            {ver.end.length > 0 && (
              <Fact k="End value">
                {end ? (
                  <span className="m">
                    <Formula row={ver.end} />
                  </span>
                ) : (
                  <button className="link" onClick={() => setEnd(true)}>
                    Show it
                  </button>
                )}
              </Fact>
            )}
          </div>
          <div className="lab">Versions</div>
          <div className="vers">
            {p.vers
              .map((x, i) => (
                <button key={i} className="ver" aria-pressed={i == at} onClick={() => setV(i)}>
                  <i />
                  <span>
                    <b>Version {i + 1}</b>
                    <small>{when(x.at)}</small>
                    {users(i).length > 0 && (
                      <small className="us">
                        <Icon k="lock" />
                        Used on “{users(i)[0]}”{users(i).length > 1 && ` and ${users(i).length - 1} more`}
                      </small>
                    )}
                  </span>
                </button>
              ))
              .reverse()}
          </div>
          <div className="end2">
            {at == last ? (
              <>
                <Btn
                  c="pri"
                  i="plus"
                  onClick={() => {
                    const s = newSheet();
                    change(() => {
                      s.n = p.t;
                      s.entries.push(newEntry(no));
                    });
                    go({ p: "sheet", id: s.id });
                  }}
                >
                  Put it on a sheet
                </Btn>
                <div className="row">
                  <Btn c="go" i="pencil" onClick={() => go({ p: "edit", no, from })}>
                    Edit
                  </Btn>
                  <Btn
                    i="trash-2"
                    onClick={() => {
                      go(from);
                      undoable(`“${p.t}” is deleted from the bank. Sheets that use it keep it.`, () => {
                        p.gone = true;
                        const out = (g: typeof db.curs) => {
                          g.l = g.l.filter((n) => n != no);
                          g.kids.forEach(out);
                        };
                        out(db.curs);
                        out(db.groups);
                      });
                    }}
                  >
                    Delete
                  </Btn>
                </div>
              </>
            ) : (
              <>
                <Btn
                  c="go"
                  i="undo-2"
                  style={{ height: 42 }}
                  onClick={() => (change(() => p.vers.push({ ...structuredClone(ver), at: new Date().toISOString() })), setV(last + 1))}
                >
                  Bring version {at + 1} back
                </Btn>
                <p className="dim">It becomes version {last + 2}. Nothing is lost.</p>
              </>
            )}
          </div>
        </Side>
      }
    >
      <div className="solo one">
        {ver.steps.map((s, i) => (
          <StepBox key={s.id} n={i + 1} s={s} fixed />
        ))}
      </div>
    </Framed>
  );
}
