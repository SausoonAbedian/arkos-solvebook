import { Q, width, type Ari, type Spot } from "./ari";
import { FractionBars, FractionLine } from "./FractionView";

const Bar = () => (
  <svg viewBox="0 0 100 4" preserveAspectRatio="none">
    <path d="M1 2.400Q40 1 99 2" />
  </svg>
);
/** One written calculation. on: the box being written in, bad: a wrong digit, fresh and hot: what the last move wrote and looked at. */
export function AriView({
  a,
  on,
  bad,
  fresh = [],
  hot = [],
  click,
}: {
  a: Ari;
  on?: Spot | null;
  bad?: Spot | null;
  fresh?: Spot[];
  hot?: Spot[];
  click?: (s: Spot) => void;
}) {
  if (!a.op) return <p className="dim">A calculation without numbers yet</p>;
  if (a.fr) return <FractionLine l={a.fr} />;
  const is = (s: Spot | null | undefined, r: number, c: number) => s?.r == r && s.c == c;
  const cell = (v: string, r: number, c: number, editable: boolean) => {
    const cls = [
      "c",
      v.includes("/") ? "x" : "",
      "+−×÷".includes(v) && v ? "sgn" : "",
      v == "." ? "p" : "",
      is(on, r, c) ? "b on" : !v && editable && click ? "b" : "",
      is(bad, r, c) ? "bad" : "",
      fresh.some((s) => is(s, r, c)) ? "new" : "",
      hot.some((s) => is(s, r, c)) ? "hot" : "",
    ].join(" ");
    const [old, now] = v.split("/");
    return (
      <i key={c} className={cls} onClick={click && (() => click({ r, c }))}>
        {now != null ? (
          <>
            <s>{old}</s>
            <b>{now}</b>
          </>
        ) : (
          v
        )}
      </i>
    );
  };
  const n = width(a),
    given = a.op == "÷" ? 1 : a.nums.length;
  const grid = (
    <div className="ar" style={{ "--n": n } as React.CSSProperties}>
      {a.rows.map((r, i) =>
        r.t == "l" ? (
          <div className="l" key={i}>
            <span style={{ gridColumn: `1/${n + 1}` }}>
              <Bar />
            </span>
          </div>
        ) : (
          <div className={`r ${r.t == "s" ? "sm" : ""}`} key={i}>
            {r.c.map((v, c) => cell(v, i, c, r.t == "s" ? false : i >= given))}
          </div>
        ),
      )}
    </div>
  );
  if (a.op != "÷") return grid;
  const q = click ? [...a.q, ""] : a.q;
  return (
    <div className="cornr">
      {grid}
      <div className="cr">
        <div className="ar" style={{ "--n": a.nums[1].length } as React.CSSProperties}>
          <div className="r">{[...a.nums[1]].map((v, c) => cell(v, -9, c, false))}</div>
        </div>
        <div className="ar" style={{ "--n": Math.max(1, q.length) } as React.CSSProperties}>
          <div className="r">{q.map((v, c) => cell(v, Q, c, true))}</div>
        </div>
      </div>
    </div>
  );
}

/** Can the numbers be shown as rows of dots? */
export const dotted = (a: Ari) => a.nums.slice(0, 2).every((s) => Number.isInteger(+s) && +s > 0 && +s < 13);
/** Pictures that help to think. They show the numbers, never the result. */
export function Help({ k, a }: { k: string; a: Ari }) {
  if (a.fr) return <FractionBars l={a.fr} />;
  const [x, y] = a.nums.map(Number);
  if (k == "place") {
    const names = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions"];
    return <p style={{ maxWidth: 280 }}>From the right: {names.slice(0, Math.max(2, ...a.nums.map((s) => s.split(".")[0].length))).join(", ")}.</p>;
  }
  if (k == "blocks") {
    if (Math.max(x, y) > 999 || !Number.isInteger(x) || !Number.isInteger(y)) return <p>Blocks show whole numbers up to 999.</p>;
    const tens = (v: number) => (v > 99 ? 148 + Math.floor(v / 100) * 9 : 48),
      // the ones of both numbers stand below each other, behind the longest row of tens
      ones = Math.max(...[x, y].map((v) => tens(v) + Math.floor((v % 100) / 10) * 13 + 10)),
      wide = ones + 44;
    return (
      <svg viewBox={`0 0 ${wide} 226`} width={wide} height="226" fontSize="13">
        {[x, y].map((v, row) => (
          <g key={row} transform={`translate(0 ${row * 112})`}>
            <text x="0" y="50" fontSize="20" fill="#f4fff8">
              {v}
            </text>
            {Array.from({ length: Math.floor(v / 100) }, (_, i) => (
              <Block key={i} x={44 + i * 9} y={i * 1.5} w={90} h={90} k="100" />
            ))}
            {Array.from({ length: Math.floor((v % 100) / 10) }, (_, i) => (
              <Block key={i} x={tens(v) + i * 13} y={0} w={9} h={90} k="10" />
            ))}
            {Array.from({ length: v % 10 }, (_, i) => (
              <Block key={i} x={ones + (i % 2) * 14} y={Math.floor(i / 2) * 14} w={9.5} h={9.5} k="1" />
            ))}
          </g>
        ))}
      </svg>
    );
  }
  if (k == "jumps") {
    const from = Math.max(0, Math.floor((a.op == "−" ? x - y : x) / 5) * 5 - 5) || 0,
      to = Math.min(from + 40, Math.max(from + 15, (a.op == "−" ? x : x + y) + 3)),
      X = (v: number) => 14 + ((v - from) / (to - from)) * 324;
    if (![x, y].every(Number.isInteger) || x > to) return <p>The line shows small whole numbers.</p>;
    return (
      <svg viewBox="0 0 352 96" width="352" height="96" fontSize="13" fill="#b9d8c4">
        <path d="M6 58H346" stroke="#2fae69" strokeWidth="2" />
        {Array.from({ length: to - from + 1 }, (_, i) => i + from).map((v) => (
          <g key={v}>
            <path d={`M${X(v)} ${v % 5 ? 53 : 49}V${v % 5 ? 63 : 67}`} stroke="#2fae69" strokeWidth="1.600" />
            {(to - from < 20 || v % 5 == 0) && (
              <text x={X(v)} y="84" textAnchor="middle">
                {v}
              </text>
            )}
          </g>
        ))}
        <circle cx={X(x)} cy="58" r="5.500" fill="#49dd92" />
      </svg>
    );
  }
  if (!dotted(a)) return <p>Dots show up to 12 rows of 12.</p>;
  const [rows, cols] = [x, y];
  return (
    <svg viewBox={`0 0 ${cols * 24 + 10} ${rows * 24 + 10}`} width={cols * 24 + 10} height={rows * 24 + 10}>
      {Array.from({ length: rows * cols }, (_, i) => (
        <circle key={i} cx={17 + (i % cols) * 24} cy={17 + Math.floor(i / cols) * 24} r="8" fill="#49dd92" />
      ))}
    </svg>
  );
}
const Block = ({ x, y, w, h, k }: { x: number; y: number; w: number; h: number; k: "1" | "10" | "100" }) => {
  const [n, m] = [Math.round(w / 9), Math.round(h / 9)];
  const color = { "1": "#1f8f52", "10": "#2b62dc", "100": "#c93f6d" }[k];
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx="2" style={{ fill: color, stroke: "#fff" }} fillOpacity=".75" />
      <path d={gridOf(n, m, w, h)} style={{ stroke: "#fff" }} strokeOpacity=".7" fill="none" />
    </g>
  );
};
const gridOf = (n: number, m: number, w: number, h: number) =>
  Array.from({ length: n - 1 }, (_, i) => `M${((i + 1) * w) / n} 0V${h}`).join("") +
  Array.from({ length: m - 1 }, (_, i) => `M0 ${((i + 1) * h) / m}H${w}`).join("");
