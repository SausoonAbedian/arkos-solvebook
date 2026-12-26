import { useRef, useState } from "react";
import { ask, stopped } from "../ask";
import { door } from "../door";
import { Btn, Icon, Stat, useGo } from "../look/ui";
import { many, type Group } from "../model";
import { change, db, newId } from "../store";
import { Back, Framed, Side } from "./Bank";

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

export function CurriculumFromAi() {
  const go = useGo(),
    file = useRef<HTMLInputElement>(null),
    [wish, setWish] = useState(""),
    [doc, setDoc] = useState<{ name: string; text: string } | null>(null),
    [name, setName] = useState(""),
    [l, setL] = useState<Line[]>([]),
    [out, setOut] = useState(new Set<number>()),
    [busy, setBusy] = useState(false),
    [bad, setBad] = useState("");
  const make = async () => {
    setBusy(true);
    setBad("");
    try {
      const a = await ask<{ name: string; groups: Line[] }>(
        "curriculum",
        `${wish || "Take over the curriculum from this document."}${doc ? `\n\nDocument:\n${doc.text.slice(0, 150_000)}` : ""}`,
      );
      setL(a.groups.filter((g) => g.name.trim()));
      setName(a.name);
      setOut(new Set());
    } catch (e) {
      if (!stopped(e)) setBad((e as Error).message);
    }
    setBusy(false);
  };
  const add = async (f: File) => {
    setBad("");
    try {
      let text: string;
      if (/\.docx$/i.test(f.name)) {
        let t = "";
        for (const x of new Uint8Array(await f.arrayBuffer())) t += String.fromCharCode(x);
        text = await door.wordText({ data: btoa(t) });
      } else text = await f.text();
      if (!text.trim()) throw new Error("There is no text in this file.");
      setDoc({ name: f.name, text });
    } catch (e) {
      setBad((e as Error).message);
    }
  };
  return (
    <Framed
      busy={busy}
      top={
        <>
          <Back t="Curriculums" to={{ p: "curs" }} />
          <span className="plate">New curriculum from AI</span>
          <span className="rule" />
        </>
      }
      side={
        <Side t="Arkos AI">
          <Stat
            c={busy ? "busy" : bad ? "no" : l.length ? "on" : ""}
            t={busy ? "Designing it…" : bad ? "That didn't work" : l.length ? many(l.length - out.size, "group") : "What should it cover?"}
          >
            {bad ||
              (busy
                ? "This can take a minute."
                : l.length
                  ? "Take out what doesn't fit. You can change everything later."
                  : "Say it in your own words, or add a document.")}
          </Stat>
          {busy && <Btn onClick={() => void door.stop()}>Stop</Btn>}
          {l.length > 0 && !busy && (
            <>
              <label className="lab" htmlFor="cn">
                Name
              </label>
              <label className="field">
                <input id="cn" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <Btn
                c="pri"
                i="check"
                disabled={out.size == l.length}
                onClick={() => {
                  let k = 0;
                  change(() => {
                    k = newId();
                    db.curs.kids.push({ k, n: name.trim() || "New curriculum", l: [], kids: grow(l, out) });
                  });
                  go({ p: "curs", at: k });
                }}
              >
                Keep this curriculum
              </Btn>
            </>
          )}
        </Side>
      }
    >
      <div className="solo tall">
        <div className="ask">
          <textarea
            rows={2}
            autoFocus
            aria-label="Describe the curriculum"
            placeholder="Five weeks of fractions for my son, 10 years old. A little every day, and a small test at the end."
            value={wish}
            onChange={(e) => setWish(e.target.value)}
          />
          <div className="askb">
            <Btn i="paperclip" onClick={() => file.current!.click()}>
              {doc ? doc.name : "Add a document"}
            </Btn>
            {doc && (
              <Btn c="quiet" onClick={() => setDoc(null)}>
                Remove it
              </Btn>
            )}
            <input
              ref={file}
              type="file"
              hidden
              accept=".docx,.txt,.md,.tex"
              onChange={(e) => (e.target.files?.[0] && void add(e.target.files[0]), (e.target.value = ""))}
            />
            <Btn c="quiet" style={{ marginLeft: "auto", color: "var(--ink)" }} disabled={busy || (!wish.trim() && !doc)} onClick={() => void make()}>
              {l.length ? "Make it again" : "Make it"}
              <Icon k="arrow-right" />
            </Btn>
          </div>
        </div>
        <div className="gap" />
        <div className="tree">
          {l.map((x, i) => (
            <div key={i} className={`tr d${x.depth} ${out.has(i) ? "out" : ""}`} style={{ "--d": x.depth } as React.CSSProperties}>
              <i className="pad" />
              <b>{x.name}</b>
              <span className="tg">
                <button
                  className={`tk ${out.has(i) ? "" : "on"}`}
                  aria-pressed={!out.has(i)}
                  aria-label={`Keep ${x.name}`}
                  onClick={() => setOut(toggle(l, out, i))}
                >
                  {!out.has(i) && <Icon k="check" />}
                </button>
              </span>
            </div>
          ))}
        </div>
      </div>
    </Framed>
  );
}
