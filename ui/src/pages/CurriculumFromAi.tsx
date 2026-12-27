import type { CSSProperties } from "react";
import type { Group } from "../model";
import { change, db, newId } from "../store";
import { Chat, Named, Tick, type Kind, type Shown } from "./Chat";

export type Line = { name: string; depth: number };
/** A flat list with depths becomes a tree. A depth can't jump by more than one. */
export function grow(l: Line[], out: Set<number>): Group[] {
  const top: Group = { k: 0, n: "", l: [], kids: [] },
    at = [top];
  l.forEach((x, i) => {
    const d = Math.min(Math.max(0, Math.round(x.depth) || 0), at.length - 1),
      g: Group = { k: newId(), n: x.name, l: [], kids: [] };
    if (!out.has(i)) at[d].kids.push(g);
    at.length = d + 1;
    at.push(g);
  });
  return top.kids;
}
/** Taking out a group takes out what is in it; keeping one keeps the groups around it. */
export function toggle(l: Line[], out: Set<number>, i: number): Set<number> {
  const now = new Set(out),
    gone = !out.has(i);
  for (let j = i; j < l.length && (j == i || l[j].depth > l[i].depth); j++) gone ? now.add(j) : now.delete(j);
  if (!gone)
    for (let j = i - 1, d = l[i].depth; j >= 0 && d > 0; j--)
      if (l[j].depth < d) {
        now.delete(j);
        d = l[j].depth;
      }
  return now;
}

function Outline({ p, on, set, select }: Shown<Line>) {
  return (
    <div className={`outline ${on ? "" : "off"}`}>
      {set ? (
        <label className="field cname">
          <input aria-label="Name of the curriculum" value={p.name} onChange={(e) => set({ ...p, name: e.target.value })} />
        </label>
      ) : (
        p.name && <Named t={p.name} select={select} />
      )}
      {p.l.map((x, i) => (
        <div
          key={i}
          className={`tr d${x.depth} ${p.out.has(i) ? "out" : ""} ${p.fresh.has(i) ? "fresh" : ""}`}
          style={{ "--d": x.depth } as CSSProperties}
        >
          <b>{x.name}</b>
          {p.fresh.has(i) && <small>new</small>}
          <Tick t={x.name} on={on && !p.out.has(i)} set={set && (() => set({ ...p, out: toggle(p.l, p.out, i) }))} />
        </div>
      ))}
    </div>
  );
}

const line = (x: Line) => `${x.depth} ${x.name}`;
const curriculum: Kind<Line, { say: string; name: string; groups: Line[] }> = {
  task: "curriculum",
  title: "New curriculum from AI",
  back: { t: "Curriculums", to: { p: "curs" } },
  example: "Five weeks of fractions, age 10, with a small test at the end.",
  takeOver: "Take over the curriculum from what was added.",
  it: "it",
  same: "No line of the curriculum was changed.",
  keepIt: () => "Do you want to keep this curriculum?",
  id: line,
  told: (name, l) => `The curriculum now, “${name}”, every line with its depth:\n${l.map(line).join("\n")}`,
  // the last line can still be half a word
  read: (a, _, half) => ({
    name: a.name ?? "",
    l: (a.groups ?? []).slice(0, half && a.say == null ? -1 : undefined).filter((g) => typeof g.depth == "number" && g.name?.trim()),
  }),
  Show: Outline,
  keep: (p) => {
    const k = newId();
    change(() => db.curs.kids.push({ k, n: p.name.trim() || "New curriculum", l: [], kids: grow(p.l, p.out) }));
    return { p: "curs", at: k };
  },
};
export const CurriculumFromAi = () => <Chat of={curriculum} />;
