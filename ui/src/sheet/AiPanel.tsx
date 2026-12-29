import { useEffect, useRef, useState, type ReactNode } from "react";
import { ask, stopped } from "../ask";
import { door } from "../door";
import { Btn, Icon, Item, Plate, Sq, Stat, useGo } from "../look/ui";
import { Words } from "../math/Formula";
import { textFromTex } from "../math/tex";
import type { Entry, Step } from "../model";
import { answering, needsAi } from "../store";
import { heard, situation, versionOf, type Told } from "../words";
import { canCheckHere, checkHere, type Verdict } from "./check";
import { StepBox } from "./Steps";

type Mode =
  | { m: "before" | "where" | "hint" | "shown" | "me" | "meno" }
  | { m: "busy"; t: string; s: string }
  | { m: "wrong"; at: number }
  | { m: "sofar"; say: string }
  | { m: "right"; say: string; shorter: string; open?: boolean }
  | { m: "off"; say: string; again: () => void }
  | { m: "full"; steps: { s: Step; why: string }[]; n: number; run: boolean };
/** The AI at the right: it judges, hints and shows, but never gives anything away unasked. It also hands back what the sheet shows below the solution. */
export function useAi({ e, set, next, similar }: { e: Entry; set: (f: (e: Entry) => void) => void; next: () => void; similar: () => void }): {
  panel: ReactNode;
  below: ReactNode;
  busy: boolean;
  mode: string;
} {
  const go = useGo(),
    [mode, setMode] = useState<Mode>({ m: e.state == 2 && e.failed ? "shown" : e.hints.length && e.state > 2 ? "hint" : "before" }),
    here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const over = e.state < 3 && !(mode.m == "right" || mode.m == "full" || mode.m == "meno"),
    text = situation(versionOf(e.no, e.v), e.steps),
    empty = !e.steps.length,
    now = useRef(text);
  now.current = text;
  // a verdict is about what was read; when the work changes, it says nothing any more
  useEffect(() => setMode((m) => (["right", "sofar", "wrong"].includes(m.m) ? { m: "before" } : m)), [text]);

  /** Asks, and shows what came back, unless one has gone elsewhere in between. */
  async function run<T>(t: string, s: string, task: string, more: string, then: (a: T) => void) {
    const back = mode.m == "busy" ? ({ m: "before" } as Mode) : mode;
    setMode({ m: "busy", t, s });
    try {
      const a = await ask<T>(task, text + more);
      if (here.current) then(a);
    } catch (x) {
      if (!here.current) return;
      if (stopped(x)) setMode(back);
      else setMode({ m: "off", say: (x as Error).message, again: () => void run(t, s, task, more, then) });
    }
  }
  /** own: the app itself has judged. What an AI says to unfinished work is not shown, because it could give something away. */
  const judged = (v: Verdict, own = false) => {
    const bad = v.state == "wrong" ? Math.min(Math.max(1, v.wrong_step), e.steps.length) - 1 : -1;
    set((x) => x.steps.forEach((s) => (s.mark = v.state == "wrong" || (own && v.say) ? undefined : "ok")));
    setMode(
      v.state == "wrong"
        ? { m: "wrong", at: bad }
        : v.state == "unfinished"
          ? { m: "sofar", say: own ? v.say : "" }
          : { m: "right", say: v.say, shorter: v.shorter },
    );
  };
  const checkIt = () => {
    const v = checkHere(e);
    if (v) return judged(v, true);
    void run<Verdict>(
      "Checking…",
      `${answering()?.name} reads your ${e.steps.length == 1 ? "step" : `${e.steps.length} steps`}.`,
      "check",
      "",
      (v) => (now.current == text ? judged(v) : setMode({ m: "before" })),
    );
  };
  const hint = () => {
    const n = e.hints.length + 1;
    void run<{ say: string }>(
      "A hint…",
      "It looks at what you have.",
      "hint",
      `\n\nStrength of the hint: ${n}${e.hints.length ? `\nEarlier hints:\n${e.hints.join("\n")}` : ""}`,
      (a) => {
        set((x) => {
          x.hints.push(a.say);
          if (x.state == 3) x.state = 4;
        });
        setMode({ m: "hint" });
      },
    );
  };
  const full = () => {
    void run<{ steps: (Told & { why: string })[] }>("The full solution…", `${answering()?.name} works it out.`, "solve", "", (a) => {
      if (!a.steps.length) return setMode({ m: "off", say: "It found nothing to solve here.", again: full });
      set((x) => {
        x.failed = true;
        x.state = 2;
        for (const s of x.steps) if (s.k == "ari") s.ari.asked = true;
      });
      setMode({ m: "full", steps: a.steps.map((t) => ({ s: heard(t, true), why: t.why })), n: 1, run: true });
    });
  };
  const finish = (person = false) => {
    set((x) => {
      x.state = x.failed ? 2 : x.hints.length ? 1 : 0;
      x.steps.forEach((s) => (s.mark = "ok"));
      if (person) x.person = true;
      if (x.state < 2) x.done = new Date().toISOString();
    });
    setMode({ m: "before" });
  };
  const keep = (mine: boolean) => {
    if (mode.m != "full") return;
    const l = mode.steps.map((x) => x.s);
    set((x) => {
      x.past.push(JSON.stringify(x.steps));
      x.steps = mine ? [...x.steps, ...l] : l;
    });
    setMode({ m: "shown" });
  };
  // the full solution writes itself, step by step
  useEffect(() => {
    if (mode.m != "full" || !mode.run) return;
    if (mode.n >= mode.steps.length) return setMode({ ...mode, run: false });
    const t = setTimeout(() => setMode({ ...mode, n: mode.n + 1 }), 2400);
    return () => clearTimeout(t);
  }, [mode]);

  const checkBtn = (t = "Check again") => (
    <Btn i="a-check" disabled={empty} onClick={checkIt} {...(!empty && !canCheckHere(e) && needsAi())}>
      {t}
    </Btn>
  );
  const hintItem = (hot = false) =>
    e.hints.length < 3 && (
      <Item i="a-hint" go="ai-hint" c={hot ? "hot" : ""} s={e.hints.length ? `${e.hints.length + 1} of 3` : undefined} onClick={hint} {...needsAi()}>
        {e.hints.length ? "A stronger hint" : "Give me a hint"}
      </Item>
    );
  const fullItem = (
    <Item i="a-full" go="ai-full" onClick={full} {...needsAi()}>
      Full solution
    </Item>
  );
  const nextBtn = (
    <Btn i="a-next" onClick={next}>
      Next problem
    </Btn>
  );
  const Say = ({ t }: { t: string }) => (
    <p>
      <Words row={textFromTex(t)} />
    </p>
  );
  /** The first step that is marked as wrong. */
  const bad = e.steps.findIndex((s) => s.mark == "bad") + 1;
  let h: ReactNode;
  if (over && e.state < 2)
    h = (
      <>
        <Stat c="on" t="Solved">
          {e.person ? "A person checked it." : e.state ? "With hints." : "Without help."}
        </Stat>
        {nextBtn}
      </>
    );
  else if (mode.m == "busy")
    h = (
      <>
        <Stat c="busy" t={mode.t}>
          {mode.s}
        </Stat>
        <Btn style={{ height: 42 }} onClick={() => void door.stop()}>
          Stop
        </Btn>
      </>
    );
  else if (mode.m == "off")
    h = (
      <>
        <Stat c="no" t="That didn't work">
          Your work is saved. You can go on without the AI.
        </Stat>
        <div className="cardx" role="alert">
          <p>{mode.say}</p>
        </div>
        <Btn i="a-again" onClick={mode.again}>
          Try again
        </Btn>
        <div className="list">
          <Item i="a-me" onClick={() => setMode({ m: "me" })}>
            Check it myself
          </Item>
          <Item i="a-key" go="settings" onClick={() => go({ p: "settings" })}>
            Look at the AI settings
          </Item>
        </div>
      </>
    );
  else if (mode.m == "full")
    h = (
      <>
        <Stat c={mode.run ? "busy" : "on"} t="The full solution">
          It stands below yours.
        </Stat>
        <div className="cardx">
          <div className="player">
            <Sq i="skip-back" t="Back" disabled={mode.n < 2} onClick={() => setMode({ ...mode, n: mode.n - 1, run: false })} />
            <Sq
              i={mode.run ? "pause" : "play"}
              t={mode.run ? "Pause" : "Play"}
              onClick={() => setMode({ ...mode, n: mode.n == mode.steps.length ? 1 : mode.n, run: !mode.run })}
            />
            <Sq i="skip-forward" t="Next" disabled={mode.n == mode.steps.length} onClick={() => setMode({ ...mode, n: mode.n + 1, run: false })} />
            <span>
              Step {mode.n} of {mode.steps.length}
            </span>
          </div>
          <div className="pbar">
            <i style={{ width: `${(mode.n / mode.steps.length) * 100}%` }} />
          </div>
          <div style={{ marginTop: 12 }}>
            <Say t={mode.steps[mode.n - 1].why} />
          </div>
        </div>
        <div className="row">
          <Btn onClick={() => keep(true)}>Keep mine too</Btn>
          <Btn onClick={() => keep(false)}>Replace mine</Btn>
        </div>
        <div className="foot">With the full solution shown, this problem counts as failed.</div>
      </>
    );
  else if (mode.m == "shown" || (over && e.state == 2))
    h = (
      <>
        <Stat t="The solution is shown">This problem counts as failed. On a new sheet you can try it again.</Stat>
        <Btn i="a-other" onClick={similar}>
          Another problem
        </Btn>
        <div className="list">
          <Item i="a-next" onClick={next}>
            Next problem
          </Item>
        </div>
      </>
    );
  else if (mode.m == "right")
    h = (
      <>
        <Stat c="on" t="Right!">
          {mode.say ? <Words row={textFromTex(mode.say)} /> : "Everything fits."}
        </Stat>
        {mode.shorter && (
          <div className="cardx glow">
            <div className="lab">There is a shorter way</div>
            {mode.open ? <Say t={mode.shorter} /> : <p>Do you want to look for it yourself first?</p>}
            {!mode.open && (
              <div className="row" style={{ marginTop: 12 }}>
                <Btn onClick={() => setMode({ m: "before" })}>I will look</Btn>
                <Btn onClick={() => setMode({ ...mode, open: true })}>Show it</Btn>
              </div>
            )}
          </div>
        )}
        <Btn i="a-check" onClick={() => finish()}>
          Finish the problem
        </Btn>
      </>
    );
  else if (mode.m == "sofar")
    h = (
      <>
        <Stat c={mode.say ? "" : "on"} t={mode.say ? "Not finished yet" : "Right so far"}>
          {mode.say || "Everything you wrote is right. It is not finished yet."}
        </Stat>
        {checkBtn()}
        <div className="list">
          {hintItem()}
          {fullItem}
        </div>
      </>
    );
  else if (mode.m == "wrong")
    h = (
      <>
        <Stat c="no" t="Not right yet">
          Something in it is wrong. What would help you?
        </Stat>
        <div className="list">
          {hintItem(true)}
          <Item
            i="a-where"
            s="counts as failed"
            onClick={() => {
              set((x) => {
                x.failed = true;
                x.steps.forEach((s, i) => (s.mark = i < mode.at ? "ok" : i == mode.at ? "bad" : undefined));
              });
              setMode({ m: "where" });
            }}
          >
            Show where
          </Item>
          {fullItem}
        </div>
        {checkBtn()}
      </>
    );
  else if (mode.m == "where") {
    const n = bad;
    h = (
      <>
        <Stat c="no" t={n ? `It is in step ${n}` : "Try it again"}>
          {n > 1 ? "The steps before it are right." : "Look at it once more."}
        </Stat>
        {checkBtn()}
        <div className="list">
          {hintItem()}
          {fullItem}
        </div>
      </>
    );
  } else if (mode.m == "hint" && e.hints.length)
    h = (
      <>
        <Stat t={e.hints.length < 3 ? "A hint" : "The last hint"}>
          {e.hints.length < 3 ? "The next one says more." : "After this only the full solution is left."}
        </Stat>
        <div className="list">
          {e.hints.map((t, i) => (
            <div className="cardx" key={i}>
              <div className="lab">
                {["A nudge", "The rule", "The first move"][i]}
                {i == e.hints.length - 1 && (
                  <span className="lamps" title={`Hint ${i + 1} of 3`}>
                    {[0, 1, 2].map((k) => (
                      <i key={k} className={k <= i ? "on" : ""} />
                    ))}
                  </span>
                )}
              </div>
              <Say t={t} />
            </div>
          ))}
        </div>
        <div className="list">
          {hintItem()}
          {fullItem}
        </div>
        {checkBtn("Check my solution")}
        <div className="foot">Hints are counted in your progress.</div>
      </>
    );
  else if (mode.m == "me")
    h = (
      <>
        <div className="stat">
          <div className="who">
            <Icon k="user-round-check" />
          </div>
          <div>
            <b>Is it right?</b>
            <span>You decide. No AI is asked.</span>
          </div>
        </div>
        <div className="judge">
          <button className="y" onClick={() => finish(true)}>
            <Icon k="check" />
            Right
          </button>
          <button className="n" onClick={() => setMode({ m: "meno" })}>
            <Icon k="x" />
            Not right
          </button>
        </div>
        <p className="dim sml">Or mark single steps on the sheet.</p>
        <div className="list">
          <Item i="a-check" onClick={checkIt} {...needsAi()}>
            Ask AI instead
          </Item>
        </div>
      </>
    );
  else if (mode.m == "meno")
    h = (
      <>
        <Stat c="no" t={bad ? `It is in step ${bad}` : "Not right yet"}>
          A person checked it.
        </Stat>
        <Btn i="a-me" onClick={() => setMode({ m: "me" })}>
          Check again
        </Btn>
        <div className="list">
          {hintItem()}
          {fullItem}
        </div>
      </>
    );
  else
    h = (
      <>
        <Stat t={empty ? "Nothing to check yet" : "Not checked yet"}>
          {empty ? "Write your first step. A hint helps you to begin." : "Check it whenever you like, finished or not."}
        </Stat>
        <div className="two2">
          {checkBtn(answering() || !canCheckHere(e) ? "Check with AI" : "Check it")}
          <Btn i="a-me" disabled={empty} onClick={() => setMode({ m: "me" })}>
            Check it myself
          </Btn>
        </div>
        {(e.no != null || !empty) && (
          <div className="list">
            {hintItem()}
            {fullItem}
          </div>
        )}
      </>
    );
  return {
    panel: (
      <>
        <Plate>{mode.m == "me" || mode.m == "meno" ? "Your check" : "Arkos AI"}</Plate>
        <div className="aib">{h}</div>
      </>
    ),
    below: mode.m == "full" && (
      <>
        <hr className="thin" />
        <section>
          <div className="cap">
            <span className="plate">Full solution</span>
            <span className="by">by AI</span>
          </div>
          {mode.steps.slice(0, mode.n).map((x, i) => (
            <StepBox key={x.s.id} n={i + 1} s={x.s} fixed cls={i == mode.n - 1 ? "on" : ""} />
          ))}
        </section>
      </>
    ),
    busy: mode.m == "busy",
    mode: mode.m,
  };
}
