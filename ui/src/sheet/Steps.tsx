import type { ReactNode } from "react";
import { Icon } from "../look/ui";
import { Formula, Words } from "../math/Formula";
import type { Body, Step, StepKind } from "../model";
import { AriView, Help } from "./AriView";
import { newAri } from "./ari";
import { newChart } from "./chart";
import { ChartView } from "./ChartView";
import { Figure } from "./Figure";
import { newFig } from "./geo";

export const KINDS: Record<StepKind, [string, string]> = {
  geo: ["Geometry", "s-geo"],
  alg: ["Algebra", "s-alg"],
  ari: ["Arithmetic", "s-ari"],
  chart: ["Chart", "s-chart"],
  text: ["Text", "s-text"],
};
export const newBody = (k: StepKind): Body =>
  k == "geo" ? { k, fig: newFig() } : k == "ari" ? { k, ari: newAri() } : k == "chart" ? { k, chart: newChart("fx") } : { k, row: [] };

/** What a step says, only to look at. */
export function StepBody({ s }: { s: Step }) {
  if (s.k == "alg")
    return (
      <div className="math">
        <Formula row={s.row} />
      </div>
    );
  if (s.k == "text")
    return (
      <div className="txt">
        <Words row={s.row} />
      </div>
    );
  if (s.k == "geo") return <Figure fig={s.fig} />;
  if (s.k == "ari")
    return (
      <div className="arx">
        <AriView a={s.ari} />
        {s.ari.unit && <span className="m unit">{s.ari.unit}</span>}
        {s.ari.help && (
          <div className="help">
            <Help k={s.ari.help} a={s.ari} />
          </div>
        )}
      </div>
    );
  return (
    <div className="chart">
      <ChartView c={s.chart} />
    </div>
  );
}
/** The frame of a step: its number, what it says, and the signs at its right. */
export function StepBox({
  n,
  s,
  fixed,
  on,
  cls = "",
  end,
  acts,
  children,
  open,
}: {
  n: number;
  s: Step;
  fixed?: boolean;
  on?: boolean;
  cls?: string;
  end?: ReactNode;
  acts?: ReactNode;
  children?: ReactNode;
  open?: () => void;
}) {
  return (
    <div className={`step ${fixed ? "fixed" : "can"} ${on ? "on" : ""} ${s.mark == "bad" ? "bad" : ""} ${cls}`} onPointerDown={on ? undefined : open}>
      <span className="idx">
        {n < 10 && <span>0</span>}
        {n}
      </span>
      <div className={`bd ${s.sq ? "squares" : ""}`}>{children ?? <StepBody s={s} />}</div>
      <div className="end">
        {end}
        {s.ai && <span className="by">by AI</span>}
        {s.mark && (
          <span className={`ok ${s.mark == "bad" ? "x" : ""}`} title={s.mark == "bad" ? "The mistake is here" : "Checked: right"}>
            <Icon k={s.mark == "bad" ? "x" : "check"} />
          </span>
        )}
      </div>
      {acts}
    </div>
  );
}
