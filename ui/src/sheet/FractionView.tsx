import { Fragment } from "react";
import { Formula } from "../math/Formula";
import type { Spot } from "./ari";
import { frAt, lineOf, valueOf, type Fr, type Part } from "./fractions";

const Bar = () => (
  <svg className="bar" viewBox="0 0 100 4" preserveAspectRatio="none">
    <path d="M1 2.400Q40 1 99 2" />
  </svg>
);
const BOXES = ["Whole number", "Top number", "Bottom number"];
/** A calculation with fractions, to look at. */
export const FractionLine = ({ l }: { l: Part[] }) => (
  <div className="math frline">
    <Formula row={lineOf(l)} />
  </div>
);
/** The same with boxes to write in. While the numbers are chosen, all of their boxes are there; later only the parts one writes. */
export function FractionBoxes({ l, on, click, choosing }: { l: Part[]; on: Spot | null; click: (s: Spot) => void; choosing?: boolean }) {
  const box = (f: Fr, r: number, k: number, b: number) => {
    const c = frAt(k, b),
      here = on?.r == r && on.c == c;
    return (
      <button key={b} className={`fb1 ${here ? "on" : ""} ${b ? "" : "w"}`} aria-label={`${BOXES[b]} ${k + 1}`} onClick={() => click({ r, c })}>
        {f[b]}
        {here && <i className="cur" />}
      </button>
    );
  };
  return (
    <div className="fre">
      {l.map((p, r) => (
        <Fragment key={r}>
          {r > 0 && <span className="s">=</span>}
          {!r && !choosing ? (
            <span className="math">
              <Formula row={lineOf([p])} />
            </span>
          ) : (
            p.t.map((f, k) => (
              <Fragment key={k}>
                {k > 0 && <span className="s">{p.op ?? ","}</span>}
                <span className="fr1">
                  {(choosing || f[0] || (on?.r == r && on.c == frAt(k, 0))) && box(f, r, k, 0)}
                  <span className="f">
                    {box(f, r, k, 1)}
                    <Bar />
                    {box(f, r, k, 2)}
                  </span>
                </span>
              </Fragment>
            ))
          )}
        </Fragment>
      ))}
    </div>
  );
}
/** The given fractions as bars, each as long as a whole. They show the numbers, never the result. */
export function FractionBars({ l }: { l: Part[] }) {
  const all = l[0].t.map(valueOf);
  if (all.some((v) => !v || v[1] > 24n || v[1] < 1n || v[0] > v[1] * 5n)) return <p>Bars show fractions up to 5, with bottom numbers up to 24.</p>;
  let y = 0;
  const rows = all.map((v) => {
    const [n, d] = [Math.abs(Number(v![0])), Number(v![1])],
      at = y,
      wholes = Math.max(1, Math.ceil(n / d));
    y += wholes * 34 + 12;
    return { n, d, at, wholes };
  });
  return (
    <svg viewBox={`0 0 306 ${y - 8}`} width="306" height={y - 8} fontSize="17">
      {rows.map(({ n, d, at, wholes }, k) => (
        <g key={k} transform={`translate(0 ${at})`}>
          <text x="0" y="20" fill="#f4fff8">
            {d > 1 ? `${n}/${d}` : n}
          </text>
          {Array.from({ length: wholes * d }, (_, i) => (
            <rect
              key={i}
              x={56 + ((i % d) * 246) / d}
              y={Math.floor(i / d) * 34 + 1}
              width={246 / d}
              height="27"
              style={{ fill: i < n ? ["#2b62dc", "#1f8f52", "#c93f6d"][k % 3] : "transparent", stroke: "#5b6470" }}
              fillOpacity=".7"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
