import { useMemo } from "react";
import { TOP, put } from "../model";
import { StepBox } from "../sheet/Steps";
import { change, db, newProblem } from "../store";
import { card, endOf, readProblems, type Answer, type Found } from "../words";
import { Chat, Named, Tick, type Kind, type Shown } from "./Chat";
import { Level } from "./OneProblem";

const id = (f: Found) => JSON.stringify([f.name, f.level, f.end, f.steps]);
function One({ f, fresh, on, set }: { f: Found; fresh: boolean; on: boolean; set?: () => void }) {
  const key = id(f),
    // while it is written, the same problem comes again and again as a new object
    c = useMemo(() => card(f), [key]);
  return (
    <article className={`made figs ${on ? "" : "out"}`}>
      <div className={`tr ${fresh ? "fresh" : ""} ${on ? "" : "out"}`}>
        <b>{c.t}</b>
        {fresh && <small>new</small>}
        <Level d={c.d} />
        <Tick t={c.t} on={on} set={set} />
      </div>
      {c.steps.map((s, i) => (
        <StepBox key={s.id} n={i + 1} s={s} fixed />
      ))}
    </article>
  );
}
function List({ p, on, set, select }: Shown<Found>) {
  return (
    <div className={`outline ${on ? "" : "off"}`}>
      <Named t={`${p.l.length} ${p.l.length == 1 ? "problem" : "problems"}`} select={select} />
      {p.l.map((f, i) => {
        const out = new Set(p.out);
        if (!out.delete(i)) out.add(i);
        return <One key={i} f={f} fresh={p.fresh.has(i)} on={on && !p.out.has(i)} set={set && (() => set({ ...p, out }))} />;
      })}
    </div>
  );
}

const about = (at: number): Kind<Found, Answer> => ({
  task: "making",
  title: "New problems from AI",
  back: { t: "Problems", to: { p: "bank", at } },
  example: "Three problems about right triangles where one side is missing. Whole numbers only, the last one harder.",
  takeOver: "Take over the problems from what was added.",
  it: "them",
  same: "No problem was changed.",
  keepIt: (n) => `Do you want to keep ${n == 1 ? "this problem" : "these problems"}?`,
  id,
  told: (_, l) => `The problems now, each with its number:\n${l.map((f, i) => `${i + 1}. ${JSON.stringify(f)}`).join("\n")}`,
  read: (a, now, half) => ({ name: "", l: readProblems(a, now, half) }),
  Show: List,
  keep: (p) => {
    change(() => {
      // the newest stands on top, so the first one comes last
      for (const c of p.l
        .filter((_, i) => !p.out.has(i))
        .map(card)
        .reverse())
        put(db.groups, newProblem({ t: c.t, d: c.d, src: "Made by AI", steps: c.steps, end: endOf(c.end) }).no, at);
    });
    return { p: "bank", at };
  },
});
/** at: the group one came from; what is kept goes into it. */
export function ProblemsFromAi({ at = TOP }: { at?: number }) {
  const of = useMemo(() => about(at), [at]);
  return <Chat of={of} />;
}
