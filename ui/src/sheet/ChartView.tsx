import type { Chart } from "../model";
import { classes, five, named, numbers, pairs, spread, ticks, value, zeros } from "./chart";

const INK = "#c4f6d8",
  AXIS = "#2fae69",
  GRID = "#0f3421",
  LINE = ["#7dffae", "#c4560b", "#7346d4", "#0f9aa0"];
const say = (v: number) => String(Math.round(v * 100) / 100).replace("-", "−");
const text = { fontFamily: "Oxanium", fontSize: 12.5, fill: "#8fbca3" };

/** A plane with squares, the functions on it, and what is marked. */
export function Plane({ c, on, children }: { c: Chart; on?: (x: number, y: number) => void; children?: React.ReactNode }) {
  const [x0, x1, y0, y1] = c.view,
    u = Math.min(32, 420 / (x1 - x0), 420 / (y1 - y0)),
    [W, H] = [(x1 - x0) * u, (y1 - y0) * u],
    X = (x: number) => +((x - x0) * u).toFixed(2),
    Y = (y: number) => +((y1 - y) * u).toFixed(2),
    every = Math.ceil(22 / u),
    axisX = Math.min(H, Math.max(0, Y(0))),
    axisY = Math.min(W, Math.max(0, X(0)));
  const curve = (f: Chart["fs"][0]) => {
    let d = "",
      up = false,
      last = 0;
    for (let i = 0; i <= 480; i++) {
      const x = x0 + ((x1 - x0) * i) / 480,
        y = value(f, x, c.abc);
      if (y == null || y > y1 + 2 * (y1 - y0) || y < y0 - 2 * (y1 - y0) || (up && Math.abs(y - last) > (y1 - y0) * 1.5)) {
        up = false;
        last = y ?? 0;
        continue;
      }
      d += (up ? "L" : "M") + X(x) + " " + Y(y);
      up = true;
      last = y;
    }
    return d;
  };
  const fs = c.fs.filter((f) => f.length),
    at = (f: Chart["fs"][0]) => (x: number) => value(f, x, c.abc);
  const marks: [number, number, string][] = [];
  if (c.roots) for (const f of fs) for (const x of zeros(at(f), x0, x1).slice(0, 12)) marks.push([x, 0, say(x)]);
  if (c.cross)
    for (let i = 0; i < fs.length; i++)
      for (let j = 0; j < i; j++)
        for (const x of zeros((x) => { const [a, b] = [at(fs[i])(x), at(fs[j])(x)]; return a == null || b == null ? null : a - b; }, x0, x1).slice(0, 12)) marks.push([x, at(fs[i])(x) ?? 0, `${say(x)}, ${say(at(fs[i])(x) ?? 0)}`]); // prettier-ignore
  const places = spread(marks.map(([x, y, t]) => ({ x: X(x), y: Y(y), half: t.length * 4 + 6 })), W, H); // prettier-ignore
  const steps = (a: number, b: number) => Array.from({ length: Math.floor(b) - Math.ceil(a) + 1 }, (_, i) => Math.ceil(a) + i);
  let under = "";
  if (c.shade && fs[0]) {
    const r = zeros(at(fs[0]), x0, x1),
      [a, b] = r.length > 1 ? [r[0], r[1]] : [Math.max(0, x0), x1];
    under = `M${X(a)} ${Y(0)}`;
    for (let i = 0; i <= 80; i++) {
      const x = a + ((b - a) * i) / 80;
      under += `L${X(x)} ${Y(at(fs[0])(x) ?? 0)}`;
    }
    under += `L${X(b)} ${Y(0)}z`;
  }
  return (
    <svg
      viewBox={`-2 -2 ${W + 4} ${H + 4}`}
      width={W + 4}
      height={H + 4}
      {...text}
      onClick={
        on &&
        ((e) => {
          const r = e.currentTarget.getBoundingClientRect(),
            k = (W + 4) / r.width;
          on(x0 + ((e.clientX - r.left) * k - 2) / u, y1 - ((e.clientY - r.top) * k - 2) / u);
        })
      }
    >
      <rect width={W} height={H} fill="transparent" />
      {steps(x0, x1).map((i) => (
        <g key={i}>
          <path d={`M${X(i)} 0V${H}`} stroke={GRID} />
          {i != 0 && i > x0 && i < x1 && i % every == 0 && (
            <text x={X(i)} y={Math.min(H - 4, axisX + 16)} textAnchor="middle">
              {say(i)}
            </text>
          )}
        </g>
      ))}
      {steps(y0, y1).map((i) => (
        <g key={i}>
          <path d={`M0 ${Y(i)}H${W}`} stroke={GRID} />
          {i != 0 && i > y0 && i < y1 && i % every == 0 && (
            <text x={Math.max(20, axisY - 8)} y={Y(i) + 4} textAnchor="end">
              {say(i)}
            </text>
          )}
        </g>
      ))}
      <path d={`M0 ${axisX}H${W}M${axisY} ${H}V0M${W - 8} ${axisX - 4}l8 4-8 4M${axisY - 4} 8l4-8 4 8`} fill="none" stroke={AXIS} strokeWidth="1.4" />
      <text x={W - 10} y={axisX - 9} fill={INK} fontSize="15">
        {c.head[0] || "x"}
      </text>
      <text x={axisY + 10} y="13" fill={INK} fontSize="15">
        {c.head[1] || "y"}
      </text>
      <svg x="0" y="0" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {under && <path d={under} fill="#2b62dc" fillOpacity=".18" />}
        {fs.map((f, i) => (
          <path key={i} d={curve(f)} fill="none" stroke={LINE[i % 4]} strokeWidth="2.4" strokeLinejoin="round" />
        ))}
        {
          c.pts.length > 1 && <path d={"M" + [...c.pts].sort((a, b) => a[0] - b[0]).map((p) => `${X(p[0])} ${Y(p[1])}`).join("L")} fill="none" stroke="#7dffae" strokeWidth="2" /> /* prettier-ignore */
        }
        {c.pts.map((p, i) => (
          <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="4.500" fill="#23262b" />
        ))}
      </svg>
      {marks.map(([x, y, t], i) => {
        const half = t.length * 4 + 6,
          [dx, dy] = places[i];
        return (
          <g key={i} transform={`translate(${X(x)} ${Y(y)})`}>
            <circle r="4.400" style={{ fill: "#fff" }} stroke="#23262b" strokeWidth="2" />
            <rect x={dx - half} y={dy} width={2 * half} height="20" rx="5" style={{ fill: "#fff" }} stroke="#23262b" />
            <text x={dx} y={dy + 14.5} textAnchor="middle" fontSize="13" fontWeight="600" fill="#23262b">
              {t}
            </text>
          </g>
        );
      })}
      {children}
    </svg>
  );
}

/** Axes with round numbers for the other charts. */
function Axes({
  xs,
  ys,
  X,
  Y,
  head,
  W,
  H,
  low = 40,
}: {
  xs?: number[];
  ys: number[];
  X?: (x: number) => number;
  Y: (y: number) => number;
  head: [string, string];
  W: number;
  H: number;
  /** The room below, for names. */
  low?: number;
}) {
  return (
    <>
      {ys.map((v) => (
        <g key={v}>
          <path d={`M48 ${Y(v)}H${W - 16}`} stroke={GRID} />
          <text x="40" y={Y(v) + 4} textAnchor="end">
            {say(v)}
          </text>
        </g>
      ))}
      {xs?.map((v) => (
        <text key={v} x={X!(v)} y={H - 22} textAnchor="middle">
          {say(v)}
        </text>
      ))}
      <path d={`M48 16V${H - low}H${W - 12}`} fill="none" stroke={AXIS} strokeWidth="1.4" />
      <text x="56" y="16" fill={INK}>
        {head[1]}
      </text>
      <text x={W - 14} y={H - 5} textAnchor="end" fill={INK}>
        {head[0]}
      </text>
    </>
  );
}
export function ChartView({ c, on }: { c: Chart; on?: (x: number, y: number) => void }) {
  const [W, H] = [410, 290];
  const wrap = (h: React.ReactNode, w = W, high = H) => (
    <svg viewBox={`0 0 ${w} ${high}`} width={w} height={high} {...text}>
      {h}
    </svg>
  );
  const none = wrap(
    <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="15">
      Write numbers into the table
    </text>,
  );
  if (c.t == "fx") return <Plane c={c} on={on} />;
  if (c.t == "nline") {
    const [a, b] = [c.view[0], c.view[1]],
      X = (v: number) => 20 + ((v - a) / (b - a)) * 370;
    return (
      <svg
        viewBox="0 0 410 90"
        width="410"
        height="90"
        {...text}
        onClick={
          on &&
          ((e) => {
            const r = e.currentTarget.getBoundingClientRect();
            on(a + ((((e.clientX - r.left) / r.width) * 410 - 20) / 370) * (b - a), 0);
          })
        }
      >
        <rect width="410" height="90" fill="transparent" />
        <path d="M6 45H404M396 40l8 5-8 5" fill="none" stroke={AXIS} strokeWidth="1.600" />
        {ticks(a, b, 10)
          .filter((v) => v >= a && v <= b)
          .map((v) => (
            <g key={v}>
              <path d={`M${X(v)} 39v12`} stroke={AXIS} strokeWidth="1.400" />
              <text x={X(v)} y="70" textAnchor="middle">
                {say(v)}
              </text>
            </g>
          ))}
        {c.pts.map((p, i) => (
          <circle key={i} cx={X(p[0])} cy="45" r="6" fill="#23262b" />
        ))}
      </svg>
    );
  }
  if (c.t == "line" || c.t == "scat") {
    const p = pairs(c);
    if (!p.length) return none;
    const whole = (k: 0 | 1) => p.every((q) => Number.isInteger(q[k])),
      xs = ticks(Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), 6, whole(0)),
      ys = ticks(Math.min(0, ...p.map((q) => q[1])), Math.max(...p.map((q) => q[1])), 6, whole(1)),
      X = (v: number) => 58 + ((v - xs[0]) / (xs.at(-1)! - xs[0])) * (W - 90),
      Y = (v: number) => H - 40 - ((v - ys[0]) / (ys.at(-1)! - ys[0])) * (H - 66);
    return wrap(
      <>
        <Axes {...{ xs, ys, X, Y, W, H }} head={c.head} />
        {c.t == "line" && (
          <path d={"M" + p.map((q) => `${X(q[0])} ${Y(q[1])}`).join("L")} fill="none" stroke="#7dffae" strokeWidth="2.4" strokeLinejoin="round" />
        )}
        {p.map((q, i) => (
          <circle key={i} cx={X(q[0])} cy={Y(q[1])} r="4.600" fill="#7dffae" stroke="#050d09" strokeWidth="2" />
        ))}
      </>,
    );
  }
  if (c.t == "box") {
    const f = five(numbers(c, 1).length ? numbers(c, 1) : numbers(c, 0));
    if (!f) return none;
    const xs = ticks(f[0], f[4]),
      X = (v: number) => 30 + ((v - xs[0]) / (xs.at(-1)! - xs[0])) * (W - 60),
      [a, q, m, r, b] = f.map(X);
    return (
      <svg viewBox="0 0 410 150" width="410" height="150" {...text}>
        <path d={`M20 110H${W - 20}`} stroke={AXIS} strokeWidth="1.400" />
        {xs.map((v) => (
          <text key={v} x={X(v)} y="130" textAnchor="middle">
            {say(v)}
          </text>
        ))}
        <path d={`M${a} 58H${q}M${r} 58H${b}M${a} 44v28M${b} 44v28`} stroke="#23262b" strokeWidth="1.800" />
        <rect x={q} y="34" width={Math.max(1, r - q)} height="48" fill="#2b62dc" fillOpacity=".18" stroke="#2b62dc" strokeWidth="2" />
        <path d={`M${m} 34v48`} stroke="#23262b" strokeWidth="3" />
      </svg>
    );
  }
  if (c.t == "pie") {
    const l = named(c).filter((x) => x[1] > 0),
      all = l.reduce((a, x) => a + x[1], 0);
    if (!all) return none;
    let from = 0;
    const at = (t: number, r: number) => `${(130 + r * Math.sin(t * 2 * Math.PI)).toFixed(2)} ${(140 - r * Math.cos(t * 2 * Math.PI)).toFixed(2)}`;
    return wrap(
      l.map(([n, v], i) => {
        const a = from,
          b = (from += v / all),
          k = LINE[i % 4];
        return (
          <g key={i}>
            <path
              d={l.length == 1 ? "M130 30a110 110 0 1 0 .01 0z" : `M130 140L${at(a, 110)}A110 110 0 ${b - a > 0.5 ? 1 : 0} 1 ${at(b, 110)}z`}
              fill={k == "#7dffae" ? "#2b62dc" : k}
              fillOpacity={0.55 - 0.1 * Math.floor(i / 4)}
              stroke="#fff"
              strokeWidth="2"
            />
            <rect
              x="268"
              y={30 + i * 24}
              width="13"
              height="13"
              rx="3"
              fill={k == "#7dffae" ? "#2b62dc" : k}
              fillOpacity={0.55 - 0.1 * Math.floor(i / 4)}
            />
            <text x="290" y={41 + i * 24} fontSize="14">
              {n || "–"}, {Math.round((v / all) * 100)}%
            </text>
          </g>
        );
      }),
      // every part has its line at the right, however many there are
      Math.max(W, 340 + 8 * Math.max(...l.map((x) => x[0].length))),
      Math.max(H, 40 + 24 * l.length),
    );
  }
  // bars and histogram
  const k = c.t == "hist" ? classes(c) : [],
    // the last class is as wide as the one before it
    end = k.length > 1 ? 2 * k.at(-1)![0] - k.at(-2)![0] : null,
    l: [string, number][] = c.t == "hist" ? k.map(([a, n]) => [say(a), n]) : named(c);
  if (!l.length) return none;
  const ys = ticks(
      Math.min(0, ...l.map((x) => x[1])),
      Math.max(...l.map((x) => x[1])),
      6,
      l.every((x) => Number.isInteger(x[1])),
    ),
    Y = (v: number) => H - 40 - ((v - ys[0]) / (ys.at(-1)! - ys[0])) * (H - 66),
    room = (W - 70) / l.length,
    cut = (n: string) => (n.length > 14 ? n.slice(0, 13) + "…" : n),
    long = Math.max(...l.map((x) => cut(x[0]).length)),
    // names that are wider than their bar are written slanting
    lean = long * 7.4 > room,
    high = H + (lean ? long * 4.8 + (c.head[0] ? 14 : 0) : 0),
    wide = c.t == "hist" ? room - 1 : Math.min(34, room * 0.6);
  return wrap(
    <>
      <Axes ys={ys} Y={Y} W={W} H={high} low={40 + high - H} head={c.head} />
      {l.map(([n, v], i) => {
        const x = 54 + i * room + (c.t == "hist" ? 0 : (room - wide) / 2);
        return (
          <g key={i}>
            <rect x={x} y={Math.min(Y(v), Y(0))} width={wide} height={Math.abs(Y(v) - Y(0))} rx="2" fill="#2b62dc" fillOpacity=".7" />
            <text x={x + wide / 2} y={Y(Math.max(0, v)) - 7} textAnchor="middle" fontSize="14">
              {say(v)}
            </text>
            <text
              textAnchor={lean ? "end" : "middle"}
              transform={`translate(${c.t == "hist" ? x : x + wide / 2} ${H - (lean ? 26 : 22)})${lean ? " rotate(-40)" : ""}`}
              fill={INK}
            >
              {cut(n)}
            </text>
          </g>
        );
      })}
      {end != null && !lean && (
        <text x={54 + l.length * room} y={H - 22} textAnchor="middle" fill={INK}>
          {say(end)}
        </text>
      )}
    </>,
    W,
    high,
  );
}
