import { useState, type ReactNode } from "react";
import { Btn, Sq } from "../look/ui";
import { Formula } from "../math/Formula";
import { evaluate } from "../math/evaluate";
import type { Row } from "../math/row";

const KEYS = ["sin", "cos", "tan", "√", "(", ")", "π", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "C", "="];
function Calculator() {
  const [row, setRow] = useState<Row>([]),
    [say, setSay] = useState(""),
    // degrees, as in school; with π in it the angle is meant the other way
    deg = !row.includes("π");
  const press = (k: string) => {
    if (k == "C") return (setRow([]), setSay(""));
    if (k == "=") {
      const v = evaluate(row, {}, deg);
      return setSay(v == null ? "?" : String(+v.toPrecision(10)).replace("-", "−"));
    }
    setRow([...row, k]);
    setSay("");
  };
  return (
    <div className="calcu">
      <div className="cd">
        {row.some((p) => ["sin", "cos", "tan"].includes(p as string)) && <i>{deg ? "degrees" : "radians"}</i>}
        <small className="m">
          <Formula row={row} />
          &nbsp;
        </small>
        <b className="m">{say || " "}</b>
      </div>
      <div className="ck">
        {KEYS.map((k) => (
          <button key={k} className={`${/^[\d.]$/.test(k) ? "n" : ""} ${k == "=" ? "e" : ""}`} onClick={() => press(k)}>
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
function Table({ add }: { add?: boolean }) {
  const [at, setAt] = useState<[number, number]>([0, 0]);
  return (
    <div className="times">
      <div className="tt">
        {Array.from({ length: 121 }, (_, i) => {
          const [r, c] = [Math.floor(i / 11), i % 11],
            head = !r || !c,
            [y, x] = at;
          return (
            <i
              key={i}
              className={`m ${head ? "h" : ""} ${(c == x && r && r <= y) || (r == y && c && c <= x) ? "l" : ""} ${r == y && c == x && r ? "x" : ""}`}
              onPointerEnter={() => !head && setAt([r, c])}
            >
              {!r && !c ? (add ? "+" : "×") : !r ? c : !c ? r : add ? r + c : r * c}
            </i>
          );
        })}
      </div>
    </div>
  );
}
const Fractions = () => (
  <div style={{ width: 380, display: "grid", gap: 3 }}>
    {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
      <div key={n} style={{ display: "grid", gridTemplateColumns: `repeat(${n},1fr)`, gap: 2 }}>
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className="m"
            style={{ background: `hsl(${200 + n * 14} 60% 88%)`, borderRadius: 3, textAlign: "center", fontSize: 12.5, lineHeight: "22px" }}
          >
            {n == 1 ? 1 : `1/${n}`}
          </span>
        ))}
      </div>
    ))}
  </div>
);
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
function Dice() {
  const [l, setL] = useState([3, 5]);
  const roll = () => setL(l.map(() => 1 + (crypto.getRandomValues(new Uint8Array(1))[0] % 6))); // prettier-ignore
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
      {l.map((n, k) => (
        <svg key={k} viewBox="0 0 60 60" width="60" role="img" aria-label={String(n)}>
          <rect x="2" y="2" width="56" height="56" rx="10" fill="#fff" stroke="#23262b" strokeWidth="2" />
          {PIPS[n].map((p) => (
            <circle key={p} cx={15 + (p % 3) * 15} cy={15 + Math.floor(p / 3) * 15} r="5" fill="#23262b" />
          ))}
        </svg>
      ))}
      <Btn i="dices" onClick={roll}>
        Roll
      </Btn>
    </div>
  );
}
const ALL: Record<string, [string, () => ReactNode]> = {
  calc: ["Calculator", () => <Calculator />],
  times: ["Multiplication table", () => <Table />],
  add: ["Addition table", () => <Table add />],
  frac: ["Fraction bars", () => <Fractions />],
  dice: ["Dice", () => <Dice />],
};
/** They lie below the steps and never fill in one. */
export const Aids = ({ l, close }: { l: string[]; close: (k: string) => void }) => (
  <div className="lying">
    {l.map((k) => (
      <div key={k} className="help">
        <h5>
          {ALL[k][0]}
          <Sq c="quiet" i="x" t="Put it away" onClick={() => close(k)} />
        </h5>
        {ALL[k][1]()}
      </div>
    ))}
  </div>
);
