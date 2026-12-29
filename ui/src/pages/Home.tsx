import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { door } from "../door";
import { waySign } from "../look/drawings.js";
import { Sketch } from "../look/sketch.js";
import { calmly } from "../look/art.js";
import { Btn, Entry, H1, Head, Icon, Menu, Pie, Search, useGo } from "../look/ui";
import { when, type Sheet } from "../model";
import { byDate, change, db as data, done, newId, newSheet, undoable, useDb } from "../store";
import { getUpdate } from "../update";
import { firstWords } from "../words";

let played = false;
/** The A of the crest, sketched with a pencil. When the app opens it draws itself, and then the rest of the page comes. */
function Hero() {
  const at = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    at.current!.append(Sketch.el);
    const c = document.body.classList;
    if (played || calmly) Sketch.still();
    else {
      c.add("opening");
      // coming from another page, the bar fades away; when the app starts here, there is nothing yet that could
      if (![...c].some((x) => x.startsWith("p-"))) c.add("fresh");
      const come = () => {
        c.remove("opening", "fresh");
        c.add("opened");
        setTimeout(() => c.remove("opened"), 1500);
      };
      Sketch.play(come);
    }
    played = true;
    let id = 0;
    const frame = (t: number) => {
      Sketch.step(0, t);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      c.remove("opening", "opened", "fresh");
    };
  }, []);
  return <div ref={at} style={{ alignSelf: "stretch" }} />;
}

/** How many problems were solved on each of the last seven days, today last. */
function week(sheets: Sheet[]) {
  const days = [0, 0, 0, 0, 0, 0, 0],
    today = new Date().setHours(0, 0, 0, 0);
  for (const s of sheets)
    for (const e of s.entries) {
      if (!e.done || e.no == null) continue;
      const ago = Math.round((today - new Date(e.done).setHours(0, 0, 0, 0)) / 864e5);
      if (ago >= 0 && ago < 7) days[6 - ago]++;
    }
  return days;
}

function Way({
  k,
  t,
  s,
  days,
  main,
  act,
}: {
  k: "new" | "bank" | "progress";
  t: string;
  s: string;
  days: number[];
  main?: boolean;
  act: () => void;
}) {
  const { src, ink } = waySign(k, days);
  return (
    <button
      className={`bt ${main ? "main" : ""}`}
      aria-label={`${t}, ${s}`}
      onClick={act}
      style={{ "--wash": `var(--pz-b-${ink})` } as React.CSSProperties}
    >
      <svg viewBox="0 0 318 132" width="318" height="132" aria-hidden="true">
        <g transform="translate(129.500 8) scale(.922)">
          <image href={src} x="-4" y="-4" width="72" height="72" />
        </g>
        <text x="159" y="93" textAnchor="middle" className="t1">
          {t}
        </text>
        <text x="159" y="115" textAnchor="middle" className="t2">
          {s}
        </text>
      </svg>
    </button>
  );
}

let looked = 0,
  newer: Promise<string | null> = Promise.resolve(null);
/** Looks for a newer version, at most every six hours: the app can stay open for days. Without the internet nothing is said. */
function useNewer() {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    if (Date.now() - looked > 6 * 36e5) {
      looked = Date.now();
      newer = door.newVersion().catch(() => ((looked = 0), null));
    }
    void newer.then(setV);
  }, []);
  return v;
}
/** Nothing is fetched or changed before one says so. */
function NewVersion({ v }: { v: string }) {
  const [say, setSay] = useState(`Version ${v} is ready. Your work stays.`),
    [busy, setBusy] = useState(false),
    line = useRef<HTMLDivElement>(null);
  const get = async () => {
    setBusy(true);
    await getUpdate(() => !!line.current).catch(() => setSay(`Version ${v} could not be fetched. Is the internet there?`));
    setBusy(false);
  };
  return (
    <div className="newver" role="status" ref={line}>
      {say}
      <button className="toall" disabled={busy} onClick={get}>
        {busy ? "Getting it…" : "Update and restart"}
      </button>
    </div>
  );
}

export function Home() {
  const db = useDb(),
    newest = useNewer(),
    go = useGo(),
    list = useRef<HTMLElement>(null),
    days = week(db.sheets),
    n = days.reduce((a, b) => a + b),
    last = byDate(db.sheets).slice(0, 8);
  /** As many of the last sheets as fit into the window without scrolling, but at least three. */
  useEffect(() => {
    const fit = () => {
      const l = list.current!,
        r = [...l.querySelectorAll<HTMLElement>(".mysheet")];
      for (const x of r) x.hidden = false;
      for (let i = r.length - 1; i > 2 && l.getBoundingClientRect().bottom > innerHeight - 10; i--) r[i].hidden = true;
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  });
  return (
    <>
      <Head on="home" />
      <main id="view">
        <div className="homep scrolls">
          <Hero />
          <div className="wrap">
            <div className="tiles">
              <Way k="new" t="New sheet" s="Starts empty" days={days} main act={() => go({ p: "sheet", id: newSheet().id })} />
              <Way k="bank" t="Problem bank" s="Make them, collect them, pick from them" days={days} act={() => go({ p: "bank" })} />
              <Way
                k="progress"
                t={n ? `${n} solved` : "Progress"}
                s={n ? "in the last 7 days" : "Nothing solved yet"}
                days={days}
                act={() => go({ p: "progress" })}
              />
            </div>
            {newest && <NewVersion v={newest} />}
            <section className="recent rows" aria-label="Recent sheets" ref={list}>
              {last.length ? (
                <>
                  {last.map((s) => (
                    <SheetRow key={s.id} s={s} />
                  ))}
                  <button className="toall" onClick={() => go({ p: "sheets" })}>
                    All my sheets
                    <Icon k="chevron-right" />
                  </button>
                </>
              ) : (
                <p>No sheets yet. The last ones you work on will stand here.</p>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}

function Marked({ t, q }: { t: string; q: string }) {
  const i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return t;
  return (
    <>
      {t.slice(0, i)}
      <mark>{t.slice(i, i + q.length)}</mark>
      {t.slice(i + q.length)}
    </>
  );
}
/** One sheet: how much of it is solved, its name, when it was last worked on. */
function SheetRow({ s, q = "", menu, setMenu }: { s: Sheet; q?: string; menu?: boolean; setMenu?: (open: boolean) => void }) {
  const go = useGo(),
    [name, setName] = useState<string | null>(null),
    [ok, all] = [done(s), s.entries.length],
    // on Home a line only has its name
    first = setMenu ? firstWords(s) : "",
    open = () => go({ p: "sheet", id: s.id });
  const keep = () => {
    const n = name?.trim();
    if (n && n != s.n) change(() => (s.n = n));
    setName(null);
  };
  return (
    <div className={`mysheet ${menu ? "open" : ""}`} data-id={s.id}>
      <button className="hit" aria-label={`Open ${s.n}, ${first && `${first}, `}${ok} of ${all} solved`} onClick={open} />
      <Pie s={ok} t={all || 1} />
      {name != null ? (
        <input
          value={name}
          aria-label="Name of the sheet"
          autoFocus
          onFocus={(e) => e.target.select()}
          onChange={(e) => setName(e.target.value)}
          onBlur={keep}
          onKeyDown={(e) => (e.key == "Enter" ? keep() : e.key == "Escape" && setName(null))}
        />
      ) : (
        <div className="named">
          <b title={s.n}>
            <Marked t={s.n} q={q} />
          </b>
          {first && (
            <small title={first}>
              <Marked t={first} q={q} />
            </small>
          )}
        </div>
      )}
      {setMenu && <span>{all ? `${ok} of ${all} solved` : "Empty"}</span>}
      <time>{when(s.at)}</time>
      {setMenu && (
        <button className="more" aria-expanded={menu} aria-label={`More for ${s.n}`} title="More" onClick={() => setMenu(!menu)}>
          <Icon k="ellipsis" />
        </button>
      )}
      {setMenu && menu && (
        <Menu close={() => setMenu(false)}>
          <Entry i="pencil" onClick={() => (setName(s.n), setMenu(false))}>
            Rename
          </Entry>
          <Entry
            i="copy"
            onClick={() => {
              setMenu(false);
              change(() => copySheet(s));
            }}
          >
            Duplicate
          </Entry>
          <Entry i="save" onClick={() => go({ p: "sheet", id: s.id, save: true })}>
            Save as
          </Entry>
          <hr />
          <Entry
            i="trash-2"
            onClick={() => {
              setMenu(false);
              undoable(`“${s.n}” was deleted.`, () => dropSheet(s.id));
            }}
          >
            Delete
          </Entry>
        </Menu>
      )}
    </div>
  );
}
const copySheet = (s: Sheet) => {
  const c = structuredClone(s);
  data.sheets.push({ ...c, id: newId(), n: s.n + ", copy", at: new Date().toISOString(), entries: c.entries.map((e) => ({ ...e, id: newId() })) });
};
const dropSheet = (id: number) => (data.sheets = data.sheets.filter((x) => x.id != id));

/** How many lines are drawn at first, and how many more each time one comes near the end. */
const SOME = 60;
export function Sheets() {
  const db = useDb(),
    go = useGo(),
    [q, setQ] = useState(""),
    [menu, setMenu] = useState<number | null>(null),
    // with thousands of sheets only those are drawn that one can have scrolled to
    [most, setMost] = useState(SOME),
    end = useRef<HTMLDivElement>(null),
    list = byDate(db.sheets).filter((s) => [s.n, q.trim() && firstWords(s)].some((t) => t.toLowerCase().includes(q.trim().toLowerCase()))),
    over = (s: Sheet) => s.entries.length > 0 && done(s) == s.entries.length,
    working = list.filter((s) => !over(s)),
    create = () => go({ p: "sheet", id: newSheet().id });
  useEffect(() => {
    if (!end.current || most >= list.length) return;
    const o = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setMost(most + SOME), { rootMargin: "800px" });
    o.observe(end.current);
    return () => o.disconnect();
  }, [most, list.length]);
  const part = (t: string, l: Sheet[], show: number) =>
    l.length > 0 && (
      <>
        <h2>
          {t}
          <i>{l.length}</i>
        </h2>
        <div className="rows">
          {l.slice(0, show).map((s) => (
            <SheetRow key={s.id} s={s} q={q.trim()} menu={menu == s.id} setMenu={(o) => setMenu(o ? s.id : null)} />
          ))}
        </div>
      </>
    );
  return (
    <>
      <Head on="sheets" />
      <main id="view">
        <div className="homep scrolls">
          <div className="sheets">
            <div className="ptop">
              <div>
                <H1>My sheets</H1>
              </div>
              {db.sheets.length > 0 && (
                <div className="find">
                  <Btn c="quiet" i="plus" onClick={create}>
                    New sheet
                  </Btn>
                  <Search q={q} set={(q) => (setQ(q), setMost(SOME))} hint="Find a sheet" />
                </div>
              )}
            </div>
            <div id="sheetList">
              {!db.sheets.length ? (
                <div className="none">
                  <b>No sheets yet</b>Everything you work on is kept here.
                  <Btn c="go" i="plus" onClick={create}>
                    New sheet
                  </Btn>
                </div>
              ) : list.length ? (
                <>
                  {part("Working on", working, most)}
                  {most > working.length && part("Finished", list.filter(over), most - working.length)}
                  <div ref={end} />
                </>
              ) : (
                <div className="none">
                  <b>No sheet has “{q}” in it</b>Try a shorter word.
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
