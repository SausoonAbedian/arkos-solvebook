import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { askAloud, soFar, stopped } from "../ask";
import { door, type Picture } from "../door";
import { crestP } from "../look/drawings.js";
import { Btn, Head, Icon, Pie, Sign, useGo, type Page } from "../look/ui";
import { Words } from "../math/Formula";
import { textFromTex } from "../math/tex";
import { answering, needsAi, unkept } from "../store";
import { Back } from "./Bank";
import { MOST, base64, shrink } from "./FromFile";

/** One version of what is made. out: what was unticked, fresh: what came with this version. */
export type Paper<T> = { name: string; l: T[]; out: Set<number>; fresh: Set<number> };
export type Shown<T> = { p: Paper<T>; on: boolean; set?: (p: Paper<T>) => void; select?: () => void };
/** What a conversation is about: T is one line or one problem of it, A the answer of the AI. */
export type Kind<T, A> = {
  task: string;
  title: string;
  back: { t: string; to: Page };
  example: string;
  /** What is asked for when there are only documents or pictures. */
  takeOver: string;
  it: string;
  same: string;
  keepIt: (n: number) => string;
  /** Two of them are the same when this is. */
  id: (x: T) => string;
  /** The version now, as the AI is told of it. */
  told: (name: string, l: T[]) => string;
  /** half: the answer is still being written, so its end can be missing. */
  read: (a: Partial<A>, now: T[], half: boolean) => { name: string; l: T[] };
  /** Only the selected version can be changed by hand, by set; any other can be selected again, by select. */
  Show: ComponentType<Shown<T>>;
  /** Puts the version where it belongs, and says which page shows it. */
  keep: (p: Paper<T>) => Page;
};
type Turn<T> = { me: string } | { say: string; thought: string; secs: number; open: boolean; bad?: boolean; paper?: Paper<T>; same?: boolean };
/** A document as its text, or a picture as it is. */
type Added = { name: string; text: string; picture?: Picture };
const EMPTY = { name: "", l: [], out: new Set<number>(), fresh: new Set<number>() };

/** Everything the AI has to know for the next answer: the documents, the version as it is now, and what was said. */
const question = (now: string, talk: Turn<unknown>[], files: Added[], wish: string) =>
  [
    files.map((f) => (f.picture ? `Picture: ${f.name}` : `Document ${f.name}:\n${f.text}`)).join("\n\n").slice(0, 150_000), // prettier-ignore
    now,
    talk.length > 0 && `What was said before:\n${talk.map((t) => ("me" in t ? `The person: ${t.me}` : t.bad ? "" : `You: ${t.say}`)).filter(Boolean).join("\n")}`, // prettier-ignore
    `The person says: ${wish}`,
  ]
    .filter(Boolean)
    .join("\n\n");

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** What an AI thinks. While it thinks its last lines are seen; all of it can be opened and closed at any time. */
function Thought({ t, now, open, set }: { t: string; now: string; open: boolean; set: (open: boolean) => void }) {
  const at = useRef<HTMLParagraphElement>(null),
    tail = now == "Reasoning…" && !open;
  useEffect(() => {
    if (tail && at.current) at.current.scrollTop = at.current.scrollHeight;
  }, [t, tail]);
  return (
    <div className="thought">
      <button className="link" aria-expanded={open} onClick={() => set(!open)}>
        {tail ? "Show full reasoning" : now == "Reasoning…" ? "Show last lines only" : now}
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
/** The name of a version that can only be read, with the way to select it. */
export const Named = ({ t, select }: { t: string; select?: () => void }) => (
  <div className="oname">
    <b>{t}</b>
    {select && (
      <Btn c="quiet" onClick={select}>
        Select this version
      </Btn>
    )}
  </div>
);
export const Tick = ({ t, on, set }: { t: string; on: boolean; set?: () => void }) => (
  <span className="tg">
    <button className={`tk ${on ? "on" : ""}`} disabled={!set} aria-pressed={on} aria-label={`Keep ${t}`} onClick={set}>
      {on && <Icon k="check" />}
    </button>
  </span>
);

/** A conversation as it was left. */
type Left<T> = { talk: Turn<T>[]; sel: number; files: Added[]; wish: string };

/** Something is made and changed in one conversation. Every answer brings the whole of it again; the newest version is selected, the ones before stay to be read. */
export function Chat<T, A extends { say: string }>({ of }: { of: Kind<T, A> }) {
  const go = useGo(),
    file = useRef<HTMLInputElement>(null),
    said = useRef<HTMLDivElement>(null),
    was = unkept.get(of.task) as Left<T> | undefined,
    [wish, setWish] = useState(was?.wish ?? ""),
    [files, setFiles] = useState<Added[]>(was?.files ?? []),
    // the answer whose version is selected
    [sel, setSel] = useState(was?.sel ?? -1),
    [talk, setTalk] = useState<Turn<T>[]>(was?.talk ?? []),
    [live, setLive] = useState<{ who: string; thought: string; text: string } | null>(null),
    [secs, setSecs] = useState(0),
    // whether all of the thoughts are seen; an answer keeps it as it was while it came
    [open, setOpen] = useState(false),
    [bad, setBad] = useState(""),
    busy = !!live,
    chosen = talk[sel],
    paper: Paper<T> = (chosen && "paper" in chosen && chosen.paper) || EMPTY,
    kept = paper.l.filter((_, i) => !paper.out.has(i));
  /** What an answer holds, also one that is still being written. fresh: what was not there before. */
  const read = (a: Partial<A>, half: boolean): Paper<T> => {
    const before = kept.map(of.id),
      { name, l } = of.read(a, kept, half);
    return { name, l, out: new Set(), fresh: new Set(before.length ? l.flatMap((x, i) => (before.includes(of.id(x)) ? [] : [i])) : []) };
  };
  const now = live && soFar<A>(live.text),
    coming = now && read(now, true);
  const setPaper = (p: Paper<T>) => setTalk(talk.map((t, i) => (i == sel ? { ...t, paper: p } : t)));
  const here = useRef({ busy, open, on: true, kept: false, all: { talk, sel, files, wish } });
  Object.assign(here.current, { busy, open, all: { talk, sel, files, wish } });
  useEffect(() => {
    here.current.on = true;
    return () => {
      const { busy, kept, all } = here.current;
      here.current.on = false;
      if (busy) void door.stop();
      const stop: Turn<T> = { say: "Stopped.", thought: "", secs: 0, open: false, bad: true };
      if (kept || !(all.talk.length || all.files.length || all.wish.trim())) unkept.delete(of.task);
      else unkept.set(of.task, { ...all, talk: busy ? [...all.talk, stop] : all.talk } satisfies Left<T>);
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
    if (busy || (!say && !files.length)) return;
    const from = Date.now();
    let till = 0;
    const took = () => Math.max(1, Math.round(((till || Date.now()) - from) / 1000)),
      l = { who: answering()?.name ?? "AI", thought: "", text: "" };
    let drawing = 0;
    setTalk([...talk, { me: say || `Take over ${files.map((f) => `“${f.name}”`).join(", ")}.` }]);
    setWish("");
    setBad("");
    setSecs(0);
    setLive({ ...l });
    const done = (t: Turn<T>) => {
      cancelAnimationFrame(drawing);
      if (!here.current.on) return;
      setTalk((x) => [...x, t]);
      setLive(null);
    };
    try {
      const a = await askAloud<A>(
        of.task,
        question(kept.length ? of.told(paper.name, kept) : "", talk, files, say || of.takeOver),
        files.flatMap((f) => f.picture ?? []),
        (p) => {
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
        },
      );
      const p = read(a, false),
        same = p.name == paper.name && p.l.map(of.id).join("\n") == kept.map(of.id).join("\n");
      if (p.l.length && here.current.on) setSel(talk.length + 1);
      done({
        say: a.say.trim() || "Complete.",
        thought: l.thought,
        secs: took(),
        open: here.current.open,
        ...(p.l.length ? { paper: p, same } : {}),
      });
    } catch (e) {
      done({ say: stopped(e) ? "Stopped." : (e as Error).message, thought: l.thought, secs: took(), open: here.current.open, bad: true });
    }
  };
  const add = async (l: File[]) => {
    setBad("");
    try {
      let pictures = files.filter((f) => f.picture).length;
      for (const f of l) {
        let one: Added;
        if (f.type.startsWith("image/")) {
          if (++pictures > MOST) throw new Error(`${MOST} pictures are the most.`);
          const picture = await shrink(f).catch(() => {
            throw new Error(`“${f.name}” can't be opened. JPG, PNG and WebP pictures can.`);
          });
          one = { name: f.name, text: "", picture };
        } else {
          const text = /\.docx$/i.test(f.name) ? await door.wordText({ data: base64(await f.arrayBuffer()) }) : await f.text();
          if (!text.trim()) throw new Error(`There is no text in “${f.name}”.`);
          one = { name: f.name, text };
        }
        setFiles((x) => [...x, one]);
      }
    } catch (e) {
      setBad((e as Error).message);
    }
  };
  return (
    <>
      <Head on="bank" />
      <main id="view">
        <div className="pagep">
          <div className={`wrapk chatp ${talk.length ? "" : "begin"}`}>
            <div className="chattop">
              <Back {...of.back} />
              <span className="plate">{of.title}</span>
              {talk.length > 0 && !busy && (
                <Btn
                  c="quiet anew"
                  i="refresh-cw"
                  title="This conversation goes, and what was not kept with it"
                  onClick={() => (setTalk([]), setSel(-1), setFiles([]), setWish(""), setBad(""))}
                >
                  Begin anew
                </Btn>
              )}
            </div>
            <div className="talk" ref={said} role="log" aria-label="The conversation">
              {!talk.length && (
                <Its>
                  <b>Arkos AI is online.</b>
                  <p>Please write your command, or add a document or a picture.</p>
                </Its>
              )}
              {talk.map((t, i) =>
                "me" in t ? (
                  <p className="mine" key={i}>
                    {t.me}
                  </p>
                ) : (
                  <Its key={i} c={t.bad ? "bad" : ""}>
                    {t.thought ? (
                      <Thought
                        t={t.thought}
                        now={`Reasoning, ${t.secs < 60 ? `${t.secs} s` : clock(t.secs)}`}
                        open={t.open}
                        set={(open) => setTalk(talk.map((x, j) => (j == i ? { ...t, open } : x)))}
                      />
                    ) : (
                      !t.bad && <small>No reasoning received.</small>
                    )}
                    {t.paper && (
                      <of.Show
                        p={t.paper}
                        on={i == sel}
                        set={i == sel && !busy ? setPaper : undefined}
                        select={i != sel && !busy ? () => setSel(i) : undefined}
                      />
                    )}
                    <p>
                      <Words row={textFromTex(t.say)} />
                    </p>
                    {t.same && <small>{of.same}</small>}
                    {i == sel && !busy && (
                      <Btn c="quiet keepit" disabled={!kept.length} onClick={() => ((here.current.kept = true), go(of.keep(paper)))}>
                        {of.keepIt(kept.length)}
                        <Pie s={1} t={1} />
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
              {live && now && coming && (
                <Its c="busy">
                  <b role="status">
                    {live.text ? "Writing" : live.thought ? "Reasoning" : "Starting"}… {clock(secs)}
                  </b>
                  {live.thought && <Thought t={live.thought} now={live.text ? "Reasoning" : "Reasoning…"} open={open} set={setOpen} />}
                  {coming.l.length > 0 && <of.Show p={coming} on={false} />}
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
                aria-label="Command"
                placeholder={talk.length ? "Next command" : of.example}
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key != "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  if (!e.ctrlKey) return void send();
                  // a new line with Ctrl as well as with Shift
                  const t = e.currentTarget;
                  t.setRangeText("\n", t.selectionStart, t.selectionEnd, "end");
                  setWish(t.value);
                }}
              />
              {files.length > 0 && (
                <div className="files">
                  {files.map((f, i) => (
                    <span className="file" key={i}>
                      {f.picture ? <img src={`data:${f.picture.type};base64,${f.picture.data}`} alt="" /> : <Icon k="file-text" />}
                      <span className="ell" title={f.name}>
                        {f.name}
                      </span>
                      <button disabled={busy} title="Remove it" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((x) => x != f))}>
                        <Icon k="x" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="askb">
                <Btn c="quiet adddoc" title="Word, TXT, MD, LaTeX, JPG, PNG or WebP" disabled={busy} onClick={() => file.current!.click()}>
                  <Sign k="sheet" ink="blue" />
                  <span className="ell">Add a document or picture</span>
                </Btn>
                <input
                  ref={file}
                  type="file"
                  hidden
                  multiple
                  accept=".docx,.txt,.md,.tex,.png,.jpg,.jpeg,.webp,.gif,.bmp"
                  onChange={(e) => (void add([...(e.target.files ?? [])]), (e.target.value = ""))}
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
                  <Btn c="quiet end" disabled={!wish.trim() && !files.length} onClick={() => void send()} {...needsAi()}>
                    {paper.l.length ? "Change" : "Make"} {of.it}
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
