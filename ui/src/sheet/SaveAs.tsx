import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { door } from "../door";
import { INK, crestP } from "../look/drawings.js";
import { K } from "../look/art.js";
import oxanium from "../look/oxanium-latin.woff2?url";
import playpen from "../look/playpen-math.woff2?url";
import { Btn, Icon, Plate, Socket, Sq } from "../look/ui";
import { many, type Sheet, type Step } from "../model";
import { pack } from "../pages/bundle";
import { tell } from "../store";
import { versionOf } from "../words";
import { filled, printed } from "./check";
import { latex } from "./latex";
import { StepBody } from "./Steps";

const SIZES = {
  a4: ["A4", "210 × 297 mm", 210, 297],
  letter: ["US Letter", "216 × 279 mm", 215.9, 279.4],
  legal: ["US Legal", "216 × 356 mm", 215.9, 355.6],
  rm2: ["reMarkable 2", "10.3 inches", 157.8, 210.4],
  rmpro: ["Paper Pro", "11.8 inches", 179.7, 239.6],
  rmmove: ["Paper Pro Move", "7.3 inches", 91.8, 163.2],
} as const;
type Size = keyof typeof SIZES;
const MM = 96 / 25.4;
/** What is printed, piece by piece: a page may only break between two pieces. room is space to write in, in points. k: how much smaller it is, so that it fits on the page. */
type Bit = { key: string; h?: ReactNode; room?: number; k?: number };

/** A page can also break between the lines of a text. */
const lines = (x: Step): Step[] => {
  if (x.k != "text") return [x];
  const at = [-1, ...x.row.flatMap((p, i) => (p == "\n" ? [i] : [])), x.row.length];
  // an empty line keeps its height
  return at.slice(1).map((to, i) => ({ ...x, row: to > at[i] + 1 ? x.row.slice(at[i] + 1, to) : [" "] }));
};
function bits(s: Sheet, only: boolean): Bit[] {
  return s.entries.flatMap((e, i): Bit[] => {
    const v = versionOf(e.no, e.v),
      part = (l: Step[], t: string, k: string): Bit[] => l.filter(printed).flatMap(lines).map((x, j) => ({ key: `${e.id}${k}${j}`, h: <>{!j && <h4>{t}</h4>}<StepBody s={x} /></> })); // prettier-ignore
    if (only && !v) return [];
    const asked = v ? part(v.steps, s.entries.length > 1 ? `Problem ${i + 1}` : "Problem", "p") : [];
    return only
      ? [...asked, { key: e.id + "room", room: Math.min(520, 110 + 55 * Math.max(2, e.steps.filter(printed).length)) }]
      : [...asked, ...part(e.steps, v ? "Solution" : "Steps", "s")];
  });
}
const Leaf = ({ l, w, h, m, zoom = 1 }: { l: Bit[]; w: number; h: number; m: number; zoom?: number }) => (
  <div className="pp" style={{ width: w, height: h, padding: m, zoom }}>
    {l.map((b) => (
      <div className="block" key={b.key} style={{ "--k": b.k } as CSSProperties}>
        {b.room ? <div className="room" style={{ height: b.room }} /> : b.h}
      </div>
    ))}
  </div>
);

/** A copy of an SVG that looks the same without the style of the app. */
function dressed(svg: SVGSVGElement): SVGSVGElement {
  const c = svg.cloneNode(true) as SVGSVGElement,
    [from, to] = [svg, c].map((x) => [x, ...x.querySelectorAll<SVGElement>("*")]);
  from.forEach((e, i) => {
    const s = getComputedStyle(e);
    for (const k of [
      "fill",
      "stroke",
      "fill-opacity",
      "stroke-opacity",
      "stroke-width",
      "opacity",
      "font-family",
      "font-size",
      "font-weight",
      "text-anchor",
    ])
      to[i].setAttribute(k, s.getPropertyValue(k));
    to[i].removeAttribute("style");
    to[i].removeAttribute("class");
    // such as the handle by which an instrument is turned
    if (i && s.display == "none") to[i].remove();
  });
  return c;
}
/** A drawing as it looks here, on its own: with its colors and fonts inside, and with the instruments that lie on it. */
async function alone(svg: SVGSVGElement, on: SVGSVGElement[]): Promise<string> {
  const c = dressed(svg),
    box = svg.viewBox.baseVal;
  for (const i of on) {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.append(...dressed(i).childNodes);
    const [x, y, r] = [i.style.left, i.style.top, i.style.rotate].map((v) => parseFloat(v) || 0);
    g.setAttribute("transform", `translate(${x / K + box.x} ${y / K + box.y}) rotate(${r})`);
    c.append(g);
  }
  const data = async (u: string) => {
    const b = new Uint8Array(await (await fetch(u)).arrayBuffer());
    let t = "";
    for (const x of b) t += String.fromCharCode(x);
    return `url(data:font/woff2;base64,${btoa(t)})`;
  };
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = `@font-face{font-family:"Playpen Sans";src:${await data(playpen)}}@font-face{font-family:Oxanium;src:${await data(oxanium)}}`;
  c.prepend(style);
  c.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return new XMLSerializer().serializeToString(c);
}
/** w and h: how large the drawing itself is. On the page it has more room around it, and would come out stretched. */
async function png(svg: string, w: number, h: number): Promise<string> {
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(w * 3), height: Math.round(h * 3) }),
    g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/png").split(",")[1];
}

export function SaveAs({ s, close }: { s: Sheet; close: () => void }) {
  const [kind, setKind] = useState<"pdf" | "tex" | "ark" | "pic">("pdf"),
    [what, setWhat] = useState<"sol" | "only">("sol"),
    [size, setSize] = useState<Size>("a4"),
    [chosen, setFig] = useState<number | null>(null),
    [fmt, setFmt] = useState<"png" | "svg">("png"),
    [pages, setPages] = useState<Bit[][]>([]),
    [fit, setFit] = useState(0.5),
    [printing, setPrinting] = useState(false),
    probe = useRef<HTMLDivElement>(null),
    view = useRef<HTMLDivElement>(null),
    shown = useRef<HTMLDivElement>(null);
  const [, , W, H] = SIZES[size],
    [w, h, m] = [W * MM, H * MM, (W < 120 ? 7 : 14) * MM],
    all = useMemo(() => bits(s, what == "only"), [s, what]),
    drawn = (e: Sheet["entries"][0]) => [...(versionOf(e.no, e.v)?.steps ?? []), ...e.steps].filter((x) => x.k == "geo" ? filled(x) : x.k == "chart"), // prettier-ignore
    pics = s.entries.flatMap(drawn),
    // it begins with a figure of the problem that is open, if there is one
    fig = chosen ?? Math.min(s.entries.slice(0, s.open).flatMap(drawn).length, Math.max(0, pics.length - 1));
  useLayoutEffect(() => {
    if (kind != "pdf") return;
    // every piece is measured at its real width, then laid onto pages
    const z = document.body.style.zoom ? Number(document.body.style.zoom) : 1,
      blocks = [...probe.current!.children] as HTMLElement[],
      small = blocks.map((x) => {
        x.style.setProperty("--k", "1");
        const n = x.querySelector<HTMLElement>(":scope > :is(.geo, .chart, .arx, .math)");
        return n ? Math.min(1, x.clientWidth / Math.max(parseFloat(n.style.width) || 0, n.scrollWidth), (h - 2 * m - 60) / n.offsetHeight) : 1;
      }),
      tall = blocks.map((x, i) => (x.style.setProperty("--k", String(small[i])), x.getBoundingClientRect().height / z + 4)),
      out: Bit[][] = [[]];
    let y = 0;
    all.forEach((b, i) => {
      if (y + tall[i] > h - 2 * m && out.at(-1)!.length) {
        out.push([]);
        y = 0;
      }
      out.at(-1)!.push({ ...b, k: small[i] });
      y += tall[i];
    });
    setPages(out);
    const box = view.current!.getBoundingClientRect();
    setFit(Math.min((box.height / z - 44) / h, (box.width / z - 86) / 2 / w, 1));
  }, [all, kind, size, w, h, m]);
  useEffect(() => {
    if (kind == "pic") document.querySelector(".figs [aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  }, [kind]);
  const say = async (f: () => Promise<boolean>) => {
    try {
      if (await f()) {
        tell("It is saved.");
        close();
      }
    } catch (e) {
      tell((e as Error).message);
    }
  };
  useLayoutEffect(() => {
    if (printing) void say(() => door.savePdf({ name: s.n + ".pdf", width: W, height: H })).finally(() => setPrinting(false));
  }, [printing]);
  const save = () => {
    if (kind == "pdf") return setPrinting(true);
    if (kind == "tex") return void say(() => door.saveFile({ name: s.n + ".tex", data: latex(s), text: true }));
    if (kind == "ark") return void say(() => door.saveFile({ name: s.n + ".arkos", data: pack(s), text: true }));
    void say(async () => {
      const svg = shown.current!.querySelector("svg")!,
        t = await alone(svg, [...shown.current!.querySelectorAll<SVGSVGElement>("svg.inst")]);
      return fmt == "svg"
        ? door.saveFile({ name: s.n + ".svg", data: t, text: true })
        : door.saveFile({ name: s.n + ".png", data: await png(t, svg.width.baseVal.value, svg.height.baseVal.value) });
    });
  };
  const press = (on: boolean, c: string, act: () => void, h: ReactNode, key?: string | number) => (
    <button key={key} className={c} aria-pressed={on} onClick={act}>
      {h}
    </button>
  );
  return (
    <div
      className="over"
      onPointerDown={(e) => e.target == e.currentTarget && close()}
      onKeyDown={(e) => e.key == "Escape" && close()}
      role="dialog"
      aria-label="Save as"
    >
      <div className="dl">
        <Socket>
          <Plate extra={<Sq c="quiet" i="x" t="Close" autoFocus onClick={close} />}>Save as</Plate>
          <div className="dlg">
            <div className="dlo">
              <div className="kinds4">
                {press(
                  kind == "pdf",
                  "k4",
                  () => setKind("pdf"),
                  <>
                    <Icon k="printer" />
                    PDF
                  </>,
                )}{" "}
                {/* prettier-ignore */}
                {press(
                  kind == "tex",
                  "k4",
                  () => setKind("tex"),
                  <>
                    <Icon k="file-code" />
                    LaTeX
                  </>,
                )}{" "}
                {/* prettier-ignore */}
                {press(
                  kind == "ark",
                  "k4",
                  () => setKind("ark"),
                  <>
                    <span className="crest">
                      <img src={crestP(INK.leaf)} alt="" />
                    </span>
                    Sheet
                  </>,
                )}{" "}
                {/* prettier-ignore */}
                {press(
                  kind == "pic",
                  "k4",
                  () => setKind("pic"),
                  <>
                    <Icon k="image" />
                    Picture
                  </>,
                )}{" "}
                {/* prettier-ignore */}
              </div>
              {kind == "pdf" && (
                <>
                  <h3>What to print</h3>
                  <div className="opt">
                    {press(
                      what == "sol",
                      "op2",
                      () => setWhat("sol"),
                      <>
                        With solutions<small>As on the sheet</small>
                      </>,
                    )}{" "}
                    {/* prettier-ignore */}
                    {press(
                      what == "only",
                      "op2",
                      () => setWhat("only"),
                      <>
                        Only the problems<small>With room to write</small>
                      </>,
                    )}{" "}
                    {/* prettier-ignore */}
                  </div>
                  <h3>Page</h3>
                  <div className="szs">
                    {(Object.keys(SIZES) as Size[]).map(
                      (k) =>
                      press(size == k, "szb", () => setSize(k), <><i style={{ "--pw": SIZES[k][2], "--ph": SIZES[k][3] } as CSSProperties} /><span>{SIZES[k][0]}<small>{SIZES[k][1]}</small></span></>, k), // prettier-ignore
                    )}
                  </div>
                </>
              )}
              {kind == "tex" && (
                <>
                  <h3>LaTeX</h3>
                  <p className="dim">
                    Clean code that you can go on with in any LaTeX editor. Figures become TikZ drawings; of a chart the values are written.
                  </p>
                </>
              )}
              {kind == "ark" && (
                <>
                  <h3>Arkos sheet</h3>
                  <p className="dim">
                    The sheet itself, with its whole history and the problems it uses. Arkos Solvebook opens it on any PC, under Settings, “Open a
                    backup”.
                  </p>
                </>
              )}
              {kind == "pic" && (
                <>
                  <h3>Which one</h3>
                  {pics.length ? (
                    <div className="figs">{pics.map((x, i) => press(fig == i, "fig", () => setFig(i), <StepBody s={x} />, x.id + "," + i))}</div>
                  ) : (
                    <p className="dim">There is no figure or chart on this sheet yet.</p>
                  )}
                  <h3>Kind of picture</h3>
                  <div className="opt">
                    {press(
                      fmt == "png",
                      "op2",
                      () => setFmt("png"),
                      <>
                        PNG<small>For chats and documents</small>
                      </>,
                    )}{" "}
                    {/* prettier-ignore */}
                    {press(
                      fmt == "svg",
                      "op2",
                      () => setFmt("svg"),
                      <>
                        SVG<small>Sharp at any size</small>
                      </>,
                    )}{" "}
                    {/* prettier-ignore */}
                  </div>
                </>
              )}
              <div className="dlb">
                <Btn c="pri" i="save" disabled={printing || (kind == "pic" && !pics[fig]) || (kind == "pdf" && !all.length)} onClick={save}>
                  Save {{ pdf: "PDF", tex: "LaTeX", ark: "the sheet", pic: "the picture" }[kind]}
                </Btn>
              </div>
            </div>
            <div className="pvw">
              <div className="pv" ref={view}>
                {kind == "pdf" && !all.length && (
                  <p className="dim">
                    {what == "only" && s.entries.some((e) => e.steps.some(printed))
                      ? "There is no problem from the bank on this sheet, only steps of your own."
                      : "There is nothing to print yet."}
                  </p>
                )}
                {kind == "pdf" &&
                  all.length > 0 &&
                  pages.map((l, i) => (
                    <div className="ppw" key={i} style={{ width: w * fit, height: h * fit }}>
                      <Leaf {...{ l, w, h, m }} zoom={fit} />
                    </div>
                  ))}
                {kind == "tex" && <pre className="code">{latex(s)}</pre>}
                {kind == "ark" && (
                  <div className="filep">
                    <img src={crestP(INK.leaf)} alt="" width="110" />
                    <b>{s.n}.arkos</b>
                    <p>{many(s.entries.length, "problem")}</p>
                  </div>
                )}
                {kind == "pic" && pics[fig] && (
                  <div className="ppw" style={{ padding: 30 }}>
                    <div className="paper" ref={shown} style={{ padding: 0, overflow: "visible", flex: "none" }}>
                      <StepBody s={pics[fig]} />
                    </div>
                  </div>
                )}
              </div>
              <div className="pvn">{kind == "pdf" && all.length > 0 && `${many(pages.length, "page")}, ${SIZES[size][0]}`}</div>
              {kind == "pdf" && (
                <div
                  className="pp"
                  ref={probe}
                  aria-hidden="true"
                  style={{ position: "absolute", visibility: "hidden", left: 0, top: 0, width: w - 2 * m, padding: 0, pointerEvents: "none" }}
                >
                  {all.map((b) => (
                    <div className="block" key={b.key}>
                      {b.room ? <div className="room" style={{ height: b.room }} /> : b.h}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Socket>
      </div>
      {printing &&
        createPortal(
          <div id="print">
            <style>{`@page{size:${W}mm ${H}mm;margin:0}`}</style>
            {pages.map((l, i) => (
              <Leaf key={i} {...{ l, w, h: h - 1, m }} />
            ))}
          </div>,
          document.getElementById("app")!,
        )}
    </div>
  );
}
