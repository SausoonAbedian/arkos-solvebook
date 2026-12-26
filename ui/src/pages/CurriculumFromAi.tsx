import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { askAloud, soFar, stopped } from "../ask";
import { door } from "../door";
import { crestP } from "../look/drawings.js";
import { Btn, Head, Icon, Sq, useGo } from "../look/ui";
import { Words } from "../math/Formula";
import { textFromTex } from "../math/tex";
import type { Group } from "../model";
import { change, db, needsAi, newId } from "../store";
import { Back } from "./Bank";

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

/** The curriculum as it is on the paper. fresh: which lines the last answer brought. */
type Paper = { name: string; l: Line[]; out: Set<number>; fresh: Set<number> };
type Turn = { me: string } | { say: string; thought: string; secs: number; open: boolean; bad?: boolean; was?: Paper; undone?: boolean };
type Doc = { name: string; text: string };
const EMPTY: Paper = { name: "", l: [], out: new Set(), fresh: new Set() };

/** Everything the AI has to know for the next answer: the document, the curriculum as it is now, and what was said. */
export const question = (p: Paper, talk: Turn[], doc: Doc | null, wish: string) =>
  [
    doc && `Document:\n${doc.text.slice(0, 150_000)}`,
    p.l.length > 0 && `The curriculum now, “${p.name}”, every line with its depth:\n${p.l.filter((_, i) => !p.out.has(i)).map((x) => `${x.depth} ${x.name}`).join("\n")}`, // prettier-ignore
    talk.length > 0 && `What was said before:\n${talk.map((t) => ("me" in t ? `The person: ${t.me}` : t.bad ? "" : `You: ${t.say}${t.undone ? " (The person undid this.)" : ""}`)).filter(Boolean).join("\n")}`, // prettier-ignore
    `The person says: ${wish || "Take over the curriculum from this document."}`,
  ]
    .filter(Boolean)
    .join("\n\n");

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** What an AI thinks. While it thinks its last lines are seen; all of it can be opened and closed at any time. */
function Thought({ t, now, open, set }: { t: string; now: string; open: boolean; set: (open: boolean) => void }) {
  const at = useRef<HTMLParagraphElement>(null),
    tail = now == "Thinking" && !open;
  useEffect(() => {
    if (tail && at.current) at.current.scrollTop = at.current.scrollHeight;
  }, [t, tail]);
  return (
    <div className="thought">
      <button className="link" aria-expanded={open} onClick={() => set(!open)}>
        {tail ? "Show all it thinks" : now == "Thinking" ? "Show only the last lines" : now}
        <Icon k={open ? "chevron-up" : "chevron-down"} />
      </button>
      {(tail || open) && (
        <p ref={at} className={tail ? "live" : ""}>
          {t.trim()}
        </p>
      )}
    </div>
  );
}

/** What the AI says, with its small sign beside it. */
const Its = ({ c = "", children }: { c?: string; children: ReactNode }) => (
  <div className={`its ${c}`}>
    <img className="itsa" src={crestP()} alt="AI" />
    <div>{children}</div>
  </div>
);
const line = (x: Line) => `${x.depth} ${x.name}`;
/** The curriculum in the middle of the conversation. set: how it can be changed by hand, not while it is being written. */
function Outline({ p, set }: { p: Paper; set?: (p: Paper) => void }) {
  return (
    <div className="outline">
      {set && (
        <label className="field cname">
          <input aria-label="Name of the curriculum" value={p.name} onChange={(e) => set({ ...p, name: e.target.value })} />
        </label>
      )}
      {p.l.map((x, i) => (
        <div
          key={i}
          className={`tr d${x.depth} ${p.out.has(i) ? "out" : ""} ${p.fresh.has(i) ? "fresh" : ""}`}
          style={{ "--d": x.depth } as CSSProperties}
        >
          <b>{x.name}</b>
          {p.fresh.has(i) && <small>new</small>}
          {set && (
            <span className="tg">
              <button
                className={`tk ${p.out.has(i) ? "" : "on"}`}
                aria-pressed={!p.out.has(i)}
                aria-label={`Keep ${x.name}`}
                onClick={() => set({ ...p, out: toggle(p.l, p.out, i) })}
              >
                {!p.out.has(i) && <Icon k="check" />}
              </button>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** A curriculum is made and changed in one conversation: it stands under the answer that brought it, and grows there while it is written. */
export function CurriculumFromAi() {
  const go = useGo(),
    file = useRef<HTMLInputElement>(null),
    said = useRef<HTMLDivElement>(null),
    [wish, setWish] = useState(""),
    [doc, setDoc] = useState<Doc | null>(null),
    [paper, setPaper] = useState(EMPTY),
    // under which answer the curriculum stands
    [place, setPlace] = useState(-1),
    [talk, setTalk] = useState<Turn[]>([]),
    [live, setLive] = useState<{ who: string; thought: string; text: string } | null>(null),
    [secs, setSecs] = useState(0),
    // whether all of the thoughts are seen; an answer keeps it as it was while it came
    [open, setOpen] = useState(false),
    [bad, setBad] = useState(""),
    busy = !!live,
    now = live && soFar(live.text),
    kept = paper.l.filter((_, i) => !paper.out.has(i)).map(line),
    // as long as only what is there already is written once more, it stays where it is
    growing = !!now && now.groups.some((g, i) => line(g) != kept[i]);
  const here = useRef({ busy, open, on: true });
  Object.assign(here.current, { busy, open });
  useEffect(() => {
    here.current.on = true;
    return () => {
      here.current.on = false;
      if (here.current.busy) void door.stop();
    };
  }, []);
  useEffect(() => {
    if (!busy) return;
    const from = Date.now(),
      t = setInterval(() => setSecs(Math.floor((Date.now() - from) / 1000)), 250);
    return () => clearInterval(t);
  }, [busy]);
  // the end is in sight, unless one is reading further up
  useEffect(() => {
    said.current!.scrollTop = said.current!.scrollHeight;
  }, [talk]);
  useEffect(() => {
    const e = said.current!;
    if (e.scrollHeight - e.scrollTop - e.clientHeight < 140) e.scrollTop = e.scrollHeight;
  }, [live]);

  const send = async (say = wish.trim()) => {
    if (busy || (!say && !doc)) return;
    const from = Date.now();
    let till = 0;
    const took = () => Math.max(1, Math.round(((till || Date.now()) - from) / 1000)),
      l = { who: db.ais[0]?.name ?? "AI", thought: "", text: "" };
    let drawing = 0;
    setTalk([...talk, { me: say || `Take over “${doc!.name}”.` }]);
    setWish("");
    setBad("");
    setSecs(0);
    setLive({ ...l });
    const done = (t: Turn) => {
      cancelAnimationFrame(drawing);
      if (!here.current.on) return;
      setTalk((x) => [...x, t]);
      setLive(null);
    };
    try {
      const a = await askAloud<{ say: string; name: string; groups: Line[] }>("curriculum", question(paper, talk, doc, say), (p) => {
        if (p.kind == "begin") Object.assign(l, { who: p.text, thought: "", text: "" });
        else if (p.kind == "think") l.thought += p.text;
        else {
          till ||= Date.now();
          l.text += p.text;
        }
        // the pieces come faster than the screen can show them
        drawing ||= requestAnimationFrame(() => {
          drawing = 0;
          setLive({ ...l });
        });
      });
      const lines = a.groups.filter((g) => g.name.trim()),
        after = lines.map(line),
        same = !lines.length || (after.join("\n") == kept.join("\n") && a.name == paper.name);
      if (!same && here.current.on) {
        setPaper({
          name: a.name,
          l: lines,
          out: new Set(),
          fresh: new Set(kept.length ? after.flatMap((x, i) => (kept.includes(x) ? [] : [i])) : []),
        });
        setPlace(talk.length + 1);
      }
      done({ say: a.say.trim() || "Done.", thought: l.thought, secs: took(), open: here.current.open, was: same ? undefined : paper });
    } catch (e) {
      done({ say: stopped(e) ? "Stopped." : (e as Error).message, thought: l.thought, secs: took(), open: here.current.open, bad: true });
    }
  };
  const undo = (i: number, was: Paper) => {
    setPaper(was);
    setPlace(i);
    setTalk(talk.map((t, j) => (j == i ? { ...t, undone: true } : t)));
  };
  const keep = () => {
    let k = 0;
    change(() => {
      k = newId();
      db.curs.kids.push({ k, n: paper.name.trim() || "New curriculum", l: [], kids: grow(paper.l, paper.out) });
    });
    go({ p: "curs", at: k });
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
  const last = talk.findLastIndex((t) => !("me" in t) && !!t.was && !t.undone),
    left = paper.l.length - paper.out.size;
  return (
    <>
      <Head on="bank" />
      <main id="view">
        <div className="pagep">
          <div className={`wrapk chatp ${talk.length ? "" : "begin"}`}>
            <div className="chattop">
              <Back t="Curriculums" to={{ p: "curs" }} />
              <span className="plate">New curriculum from AI</span>
              {paper.l.length > 0 && (
                <Btn c="quiet" i="check" disabled={busy || !left} onClick={keep}>
                  Keep this curriculum
                </Btn>
              )}
            </div>
            <div className="talk" ref={said} role="log" aria-label="The conversation">
              {!talk.length && (
                <Its>
                  <b>What should it cover?</b>
                  <p>Say it in your own words, or add a document. You can change everything afterwards by telling me.</p>
                </Its>
              )}
              {talk.map((t, i) =>
                "me" in t ? (
                  <p className="mine" key={i}>
                    {t.me}
                  </p>
                ) : (
                  <Its key={i} c={`${t.bad ? "bad" : ""} ${t.undone ? "undone" : ""}`}>
                    {t.thought ? (
                      <Thought
                        t={t.thought}
                        now={`Thought for ${t.secs < 60 ? `${t.secs} s` : clock(t.secs)}`}
                        open={t.open}
                        set={(open) => setTalk(talk.map((x, j) => (j == i ? { ...t, open } : x)))}
                      />
                    ) : (
                      !t.bad && <small>This AI sent no thoughts, only its answer.</small>
                    )}
                    {!t.undone && i == place && !growing && paper.l.length > 0 && <Outline p={paper} set={busy ? undefined : setPaper} />}
                    <p>
                      <Words row={textFromTex(t.say)} />
                    </p>
                    {t.undone && <small>Undone</small>}
                    {t.undone && i == place && !growing && paper.l.length > 0 && <Outline p={paper} set={busy ? undefined : setPaper} />}
                    {i == last && !busy && (
                      <Btn c="quiet" i="undo-2" onClick={() => undo(i, (t as { was: Paper }).was)}>
                        Undo
                      </Btn>
                    )}
                    {t.bad && i == talk.length - 1 && !busy && (
                      <Btn c="quiet" i="refresh-cw" onClick={() => void send((talk[i - 1] as { me: string }).me)}>
                        Try again
                      </Btn>
                    )}
                  </Its>
                ),
              )}
              {live && now && (
                <Its c="busy">
                  <b role="status">
                    {live.text ? "Writing" : live.thought ? "Thinking" : "Starting"}… {clock(secs)}
                  </b>
                  {live.thought && <Thought t={live.thought} now={live.text ? "What it thought" : "Thinking"} open={open} set={setOpen} />}
                  {growing && (
                    <Outline
                      p={{
                        ...EMPTY,
                        l: now.groups,
                        fresh: new Set(kept.length ? now.groups.flatMap((g, i) => (kept.includes(line(g)) ? [] : [i])) : []),
                      }}
                    />
                  )}
                  {now.say && (
                    <p>
                      <Words row={textFromTex(now.say)} />
                    </p>
                  )}
                </Its>
              )}
            </div>
            <div className="ask">
              <textarea
                rows={2}
                autoFocus
                aria-label={paper.l.length ? "What should change?" : "Describe the curriculum"}
                placeholder={
                  talk.length ? "What should I change?" : "Five weeks of fractions for my son, 10 years old, with a small test at the end."
                }
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key != "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  void send();
                }}
              />
              <div className="askb">
                <Btn c="quiet" i="file-up" title="Word, TXT, MD or LaTeX" disabled={busy} onClick={() => file.current!.click()}>
                  <span className="ell">{doc ? doc.name : "Add a document"}</span>
                </Btn>
                {doc && !busy && <Sq c="quiet" i="x" t="Remove the document" onClick={() => setDoc(null)} />}
                <input
                  ref={file}
                  type="file"
                  hidden
                  accept=".docx,.txt,.md,.tex"
                  onChange={(e) => (e.target.files?.[0] && void add(e.target.files[0]), (e.target.value = ""))}
                />
                {bad && (
                  <span className="say-bad" role="alert">
                    <Icon k="triangle-alert" />
                    {bad}
                  </span>
                )}
                {busy ? (
                  <Btn c="quiet end" onClick={() => void door.stop()}>
                    Stop
                  </Btn>
                ) : (
                  <Btn c="quiet end" disabled={!wish.trim() && !doc} onClick={() => void send()} {...needsAi()}>
                    {paper.l.length ? "Change it" : "Make it"}
                    <Icon k="arrow-right" />
                  </Btn>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
