import { useEffect, useRef, useState } from "react";
import { askAloud, soFar, stopped } from "../ask";
import { door } from "../door";
import { Btn, Icon, Sq, Stat, useGo } from "../look/ui";
import { Words } from "../math/Formula";
import { textFromTex } from "../math/tex";
import { many, type Group } from "../model";
import { change, db, needsAi, newId } from "../store";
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

/** The curriculum as it is on the paper. fresh: which lines the last answer brought. */
type Paper = { name: string; l: Line[]; out: Set<number>; fresh: Set<number> };
type Turn = { me: string } | { say: string; thought: string; secs: number; bad?: boolean; was?: Paper; undone?: boolean };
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
/** What an AI thought. While it thinks its last lines are seen; later it is one line that can be opened. */
function Thought({ t, secs }: { t: string; secs?: number }) {
  const [open, setOpen] = useState(false),
    at = useRef<HTMLParagraphElement>(null),
    live = secs == null;
  useEffect(() => {
    if (live && at.current) at.current.scrollTop = at.current.scrollHeight;
  }, [t, live]);
  if (!t) return null;
  return (
    <div className="thought">
      {!live && (
        <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>
          Thought for {secs < 60 ? `${secs} s` : clock(secs)}
          <Icon k={open ? "chevron-up" : "chevron-down"} />
        </button>
      )}
      {(live || open) && (
        <p ref={at} className={live ? "live" : ""}>
          {t.trim()}
        </p>
      )}
    </div>
  );
}

/** A curriculum is made and changed in a conversation at the right, and grows on the paper meanwhile. */
export function CurriculumFromAi() {
  const go = useGo(),
    file = useRef<HTMLInputElement>(null),
    said = useRef<HTMLDivElement>(null),
    [wish, setWish] = useState(""),
    [doc, setDoc] = useState<Doc | null>(null),
    [paper, setPaper] = useState(EMPTY),
    [talk, setTalk] = useState<Turn[]>([]),
    [live, setLive] = useState<{ who: string; thought: string; text: string } | null>(null),
    [secs, setSecs] = useState(0),
    [bad, setBad] = useState(""),
    busy = !!live,
    now = live && soFar(live.text),
    shown = now?.groups.length ? { ...EMPTY, l: now.groups } : paper;
  const here = useRef({ busy, on: true });
  here.current.busy = busy;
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
        before = paper.l.filter((_, i) => !paper.out.has(i)).map((x) => `${x.depth} ${x.name}`),
        after = lines.map((x) => `${x.depth} ${x.name}`),
        same = !lines.length || (after.join("\n") == before.join("\n") && a.name == paper.name);
      if (!same && here.current.on)
        setPaper({
          name: a.name,
          l: lines,
          out: new Set(),
          fresh: new Set(before.length ? after.flatMap((x, i) => (before.includes(x) ? [] : [i])) : []),
        });
      done({ say: a.say.trim() || "Done.", thought: l.thought, secs: took(), was: same ? undefined : paper });
    } catch (e) {
      done({ say: stopped(e) ? "Stopped." : (e as Error).message, thought: l.thought, secs: took(), bad: true });
    }
  };
  const undo = (i: number, was: Paper) => {
    setPaper(was);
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
    <Framed
      busy={busy}
      top={
        <>
          <Back t="Curriculums" to={{ p: "curs" }} />
          <span className="plate">New curriculum from AI</span>
          <span className="rule" />
          {paper.l.length > 0 && (
            <Btn c="quiet" i="check" style={{ color: "var(--ink)" }} disabled={busy || !left} onClick={keep}>
              Keep this curriculum
            </Btn>
          )}
        </>
      }
      side={
        <Side t="Arkos AI">
          <div className="talk scrolls" ref={said} role="log" aria-label="What was said">
            {!talk.length && (
              <Stat t="What should it cover?">Say it in your own words, or add a document. You can change everything afterwards by telling me.</Stat>
            )}
            {talk.map((t, i) =>
              "me" in t ? (
                <p className="mine" key={i}>
                  {t.me}
                </p>
              ) : (
                <div className={`its ${t.bad ? "bad" : ""} ${t.undone ? "undone" : ""}`} key={i}>
                  <Thought t={t.thought} secs={t.secs} />
                  <p>
                    <Words row={textFromTex(t.say)} />
                  </p>
                  {i == last && !busy && (
                    <Btn c="quiet" i="undo-2" onClick={() => undo(i, (t as { was: Paper }).was)}>
                      Undo
                    </Btn>
                  )}
                  {t.undone && <small>Undone</small>}
                  {t.bad && i == talk.length - 1 && !busy && (
                    <Btn c="quiet" i="refresh-cw" onClick={() => void send((talk[i - 1] as { me: string }).me)}>
                      Try again
                    </Btn>
                  )}
                </div>
              ),
            )}
            {live && now && (
              <div className="its">
                <Stat c="busy" t={`${live.text ? "Writing" : live.thought ? "Thinking" : "Starting"}… ${clock(secs)}`}>
                  {now.groups.length ? many(now.groups.length, "group") : live.who}
                </Stat>
                {!live.text && <Thought t={live.thought} />}
                {now.say && (
                  <p>
                    <Words row={textFromTex(now.say)} />
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="ask">
            {doc && (
              <span className="chip">
                <span className="ell">{doc.name}</span>
                <Sq c="quiet" i="x" t="Remove the document" onClick={() => setDoc(null)} />
              </span>
            )}
            <textarea
              rows={3}
              autoFocus
              aria-label={paper.l.length ? "What should change?" : "Describe the curriculum"}
              placeholder={talk.length ? "What should I change?" : "Five weeks of fractions for my son, 10 years old, with a small test at the end."}
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              onKeyDown={(e) => {
                if (e.key != "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                void send();
              }}
            />
            <div className="askb">
              <Sq c="quiet" i="paperclip" t="Add a document: Word, TXT, MD or LaTeX" disabled={busy} onClick={() => file.current!.click()} />
              <input
                ref={file}
                type="file"
                hidden
                accept=".docx,.txt,.md,.tex"
                onChange={(e) => (e.target.files?.[0] && void add(e.target.files[0]), (e.target.value = ""))}
              />
              {busy ? (
                <Btn c="quiet" onClick={() => void door.stop()}>
                  Stop
                </Btn>
              ) : (
                <Btn c="quiet" disabled={!wish.trim() && !doc} onClick={() => void send()} {...needsAi()}>
                  {paper.l.length ? "Change it" : "Make it"}
                  <Icon k="arrow-right" />
                </Btn>
              )}
            </div>
            {bad && (
              <span className="say-bad" role="alert">
                <Icon k="triangle-alert" />
                {bad}
              </span>
            )}
          </div>
        </Side>
      }
    >
      <div className="solo grown">
        {paper.l.length > 0 && !now?.groups.length && (
          <label className="field cname">
            <input
              aria-label="Name of the curriculum"
              value={paper.name}
              disabled={busy}
              onChange={(e) => setPaper({ ...paper, name: e.target.value })}
            />
          </label>
        )}
        {!shown.l.length && (
          <div className="none">
            <b>{busy ? "It begins soon" : "Nothing here yet"}</b>
            {busy ? "Every group appears here as soon as it is written." : "Tell the AI at the right what you want. The curriculum grows here."}
          </div>
        )}
        <div className="tree">
          {shown.l.map((x, i) => (
            <div
              key={i}
              className={`tr d${x.depth} ${shown.out.has(i) ? "out" : ""} ${shown.fresh.has(i) ? "fresh" : ""}`}
              style={{ "--d": x.depth } as React.CSSProperties}
            >
              <i className="pad" />
              <b>{x.name}</b>
              {shown.fresh.has(i) && <small>new</small>}
              {!busy && (
                <span className="tg">
                  <button
                    className={`tk ${paper.out.has(i) ? "" : "on"}`}
                    aria-pressed={!paper.out.has(i)}
                    aria-label={`Keep ${x.name}`}
                    onClick={() => setPaper({ ...paper, out: toggle(paper.l, paper.out, i) })}
                  >
                    {!paper.out.has(i) && <Icon k="check" />}
                  </button>
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </Framed>
  );
}
