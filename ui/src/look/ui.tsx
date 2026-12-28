import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { note, tell, useDb } from "../store";
import { iconArt } from "./art.js";
import { arrowP, crestP, folderP, headingPic, icon, kit, nameP, pieP, signPic, tabPic, whenReady } from "./drawings.js";

/** Where one can be in the app. */
export type Page =
  | { p: "home" | "sheets" | "progress" | "settings" | "file" | "curai" }
  | { p: "sheet"; id: number; save?: boolean }
  | { p: "bank" | "curs" | "ask"; at?: number }
  | { p: "problem"; no: number; from: Page }
  | { p: "edit"; no: number | null; from: Page; own?: number };
export const Go = createContext<(p: Page) => void>(() => {});
export const useGo = () => useContext(Go);

export function Icon({ k, c = "" }: { k: string; c?: string }) {
  const art = iconArt(k);
  // the pencil drawing of an icon is a mask that is made the first time it is needed
  useLayoutEffect(() => icon(k, art), [k, art]);
  return <svg className={`ico pz ${c}`} data-i={k} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />;
}
export const Btn = ({ i, c = "", children, ...o }: { i?: string; c?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button className={`btn ${c}`} {...o}>
    {i && <Icon k={i} />}
    {children}
  </button>
);
/** A button that is only a sign; its name is told on hover and to screen readers. */
export const Sq = ({ i, t, c = "", ...o }: { i: string; t: string; c?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button className={`btn sq ${c}`} title={t} aria-label={t} {...o}>
    <Icon k={i} />
  </button>
);
export const Item = ({
  i,
  s,
  c = "",
  go,
  children,
  ...o
}: { i: string; s?: string; c?: string; go?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button className={`item ${c}`} data-go={go} {...o}>
    <Icon k={i} />
    {children}
    {s && <small>{s}</small>}
  </button>
);
export const Plate = ({ children, extra }: { children: ReactNode; extra?: ReactNode }) => (
  <div className="ph">
    <span className="plate">{children}</span>
    <span className="rule" />
    {extra}
  </div>
);
export const Frame = ({ children, c = "" }: { children: ReactNode; c?: string }) => (
  <div className={`fr ${c}`}>
    <div className="in">{children}</div>
  </div>
);
export const Socket = ({ children, c = "" }: { children: ReactNode; c?: string }) => (
  <div className={`socket ${c}`}>
    <div className="st">
      <div className="op">
        <div className="in">{children}</div>
      </div>
    </div>
  </div>
);
export const Panel = ({ t, children }: { t: string; children: ReactNode }) => (
  <section className="panel">
    <Socket c="slim quiet">
      <Plate>{t}</Plate>
      <div className="pb">{children}</div>
    </Socket>
  </section>
);
/** The drawn signs of the ways in. */
export const Sign = ({ k, ink }: { k: "pen" | "make" | "open" | "bank" | "sheet"; ink: "blue" | "green" | "orange" }) => (
  <svg className="sign" data-k={k} viewBox="0 0 64 64" aria-hidden="true">
    <image href={signPic(k, ink)} x="-4" y="-4" width="72" height="72" />
  </svg>
);
export const Pie = ({ s, t }: { s: number; t: number }) => <img className="ringp" src={pieP(s, t)} alt="" width="25" height="25" />;
export const Folder = ({ full }: { full: boolean }) => <img className="folderp" src={folderP(full)} alt="" width="28" height="28" />;
export const Arrow = () => <img className="arrowp" src={arrowP()} alt="" width="18" height="18" />;
/** The AI's face: it breathes while the AI works. */
export const Stat = ({ c = "", t, children }: { c?: "" | "on" | "no" | "busy"; t: string; children: ReactNode }) => (
  // the same small A and plain words as where the AI makes a curriculum
  <div className={`its ${c == "busy" ? "busy" : ""}`} role="status">
    <img className="itsa" src={crestP()} alt="" />
    <div>
      <b>{t}</b>
      <p>{children}</p>
    </div>
  </div>
);
/** A heading, written by hand. */
export function H1({ children }: { children: string }) {
  const p = headingPic(children);
  return (
    <h1 className={p ? "byhand" : ""} style={p ? ({ width: p.w, "--pic": `url(${p.src})` } as CSSProperties) : undefined}>
      {children}
    </h1>
  );
}

type TabOf = [Page["p"], string, string];
const TABS: TabOf[] = [
  ["home", "Home", "house"],
  ["sheets", "My sheets", "files"],
  ["bank", "Problem bank", "layers"],
  ["progress", "Progress", "chart-column"],
  ["settings", "Settings", "settings"],
];
function Tab({ k, t, i, on }: { k: Page["p"]; t: string; i: string; on: boolean }) {
  const go = useGo();
  const [ready, setReady] = useState(false);
  useEffect(() => void whenReady()?.then(() => setReady(true)), []);
  const { w, src } = tabPic(k, t, on, false);
  const style = {
    width: w,
    "--pic": `url(${src})`,
    ...(ready && !on ? { "--pic2": `url(${tabPic(k, t, false, true).src})` } : {}),
  } as CSSProperties;
  return (
    <button data-go={k} aria-current={on ? "page" : undefined} style={style} onClick={() => go({ p: k } as Page)}>
      <Icon k={i} />
      {t}
    </button>
  );
}
/** The tabs of the app, or, with a list of its own, those inside a page. */
export const Nav = ({ on, of = TABS, c = "", label }: { on: Page["p"]; of?: TabOf[]; c?: string; label?: string }) => (
  <nav className={`nav ${c}`} aria-label={label}>
    {of.map(([k, t, i]) => (
      <Tab key={k} k={k} t={t} i={i} on={k == on} />
    ))}
  </nav>
);
export function Brand() {
  const go = useGo();
  kit();
  return (
    <button className="brand" aria-label="Arkos Solvebook: home" onClick={() => go({ p: "home" })}>
      <img className="crestp" src={crestP()} alt="" width="44" height="52" />
      <img className="wordp" src={nameP()} alt="" height="40" />
    </button>
  );
}
export const Head = ({ on, doc }: { on?: Page["p"]; doc?: ReactNode }) => (
  <header className="head" id="head">
    <Brand />
    {doc}
    <div className="hr">{on && <Nav on={on} />}</div>
  </header>
);

/** A field to search in. */
export const Search = ({ q, set, hint }: { q: string; set: (q: string) => void; hint: string }) => {
  const at = useRef<HTMLInputElement>(null);
  return (
    <label className="field">
      <Icon k="search" />
      <input ref={at} value={q} placeholder={hint} aria-label={hint} onChange={(e) => set(e.target.value)} />
      {q && (
        <button
          className="x"
          aria-label="Clear"
          onClick={() => {
            set("");
            at.current?.focus();
          }}
        >
          <Icon k="x" />
        </button>
      )}
    </label>
  );
};
/** A small menu. It closes with a click anywhere else and with Escape, opens upward where it would leave the window, and to the left where it would leave the paper. */
export function Menu({ close, children, c = "" }: { close: () => void; children: ReactNode; c?: string }) {
  const at = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false),
    [left, setLeft] = useState(false);
  useLayoutEffect(() => {
    const r = at.current!.getBoundingClientRect();
    if (r.bottom > innerHeight - 8) setUp(true);
    if (r.right > (at.current!.closest(".work, #view")?.getBoundingClientRect().right ?? innerWidth) - 8) setLeft(true);
  }, []);
  const end = useRef(close);
  end.current = close;
  useEffect(() => {
    const click = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!at.current?.contains(t) && !at.current?.parentElement?.contains(t)) end.current();
    };
    const key = (e: KeyboardEvent) => e.key == "Escape" && end.current();
    addEventListener("pointerdown", click);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("pointerdown", click);
      removeEventListener("keydown", key);
    };
  }, []);
  return (
    <div className={`menu ${up ? "up" : ""} ${left ? "toleft" : ""} ${c}`} ref={at}>
      {children}
    </div>
  );
}
export const Entry = ({ i, children, ...o }: { i?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button {...o}>
    {i && <Icon k={i} />}
    {children}
  </button>
);
/** A button with a menu of choices. */
export function Choice<T extends string | number>({ v, of, set, c = "" }: { v: T; of: [T, string][]; set: (v: T) => void; c?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className={`selw ${c}`}>
      <button className={`btn sel ${c}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="ell">{of.find((x) => x[0] == v)?.[1] ?? v}</span>
        <Icon k="chevron-down" />
      </button>
      {open && (
        <Menu close={() => setOpen(false)}>
          {of.map(([k, t]) => (
            <Entry
              key={k}
              onClick={() => {
                set(k);
                setOpen(false);
              }}
            >
              {t}
            </Entry>
          ))}
        </Menu>
      )}
    </span>
  );
}
export const Seg = <T extends string | number>({
  v,
  of,
  set,
  label,
  c = "",
}: {
  v: T;
  of: [T, string][];
  set: (v: T) => void;
  label: string;
  c?: string;
}) => (
  <div className={`seg ${c}`} role="group" aria-label={label}>
    {of.map(([k, t]) => (
      <button key={k} aria-pressed={k == v} onClick={() => set(k)}>
        {t}
      </button>
    ))}
  </div>
);
export function Toast() {
  useDb();
  if (!note.say) return null;
  const undo = note.undo;
  return (
    <div className="toast" role="status">
      {note.say}
      {undo ? (
        <Btn
          c="go"
          i="undo-2"
          onClick={() => {
            undo();
            tell("");
          }}
        >
          Undo
        </Btn>
      ) : (
        <Sq c="quiet" i="x" t="Close" onClick={() => tell("")} />
      )}
    </div>
  );
}
