import { useState } from "react";
import { Icon, Sq } from "../look/ui";
import { TOP, pathTo, type Group } from "../model";
import { change, db } from "../store";
import { newGroup } from "./Bank";
import { named } from "../find";
import { Stepper } from "./Tree";

/** One place a problem is in: the name at the top, and below it the way down. */
const Placed = ({ way, out }: { way: Group[]; out: () => void }) => (
  <div className="inc">
    <span>
      <b>{named(way[0])}</b>
      {way.length > 1 && <small>{way.slice(1).map(named).join(" › ")}</small>}
    </span>
    <Sq c="quiet" i="x" t={`Take it out of ${named(way.at(-1)!)}`} onClick={out} />
  </div>
);
/** Where a problem belongs, chosen while it is made: in curriculums, and in one's own groups. The two have nothing to do with each other. */
export function Places({ cur, own, setCur, setOwn }: { cur: number[]; own: number[]; setCur: (l: number[]) => void; setOwn: (l: number[]) => void }) {
  const [open, setOpen] = useState(""),
    [fresh, setFresh] = useState("");
  const part = (k: "cur" | "own", t: string, root: Group, l: number[], set: (l: number[]) => void) => (
    <>
      <div className="lab">{t}</div>
      {l
        .map((x) => pathTo(root, x)?.slice(1))
        .filter((w) => w?.length)
        .map((w) => (
          <Placed key={w!.at(-1)!.k} way={w!} out={() => set(l.filter((x) => x != w!.at(-1)!.k))} />
        ))}
      <span className="selw wide2">
        <button className="btn sel wide2" aria-expanded={open == k} onClick={() => setOpen(open == k ? "" : k)}>
          <span className="ell">{l.length ? "Add another" : "None"}</span>
          <Icon k="chevron-down" />
        </button>
        {open == k && (
          <Stepper
            root={root}
            off={l}
            close={() => setOpen("")}
            put={(x) => (set([...l, x]), setOpen(""))}
            head={k == "cur" && !root.kids.length ? <p className="dim">No curriculum yet.</p> : null}
            foot={
              k == "own"
                ? (at) => {
                    const add = () => {
                      if (!fresh.trim()) return;
                      let g!: Group;
                      change(() => (g = newGroup(at, fresh.trim())));
                      set([...l, g.k]);
                      setFresh("");
                      setOpen("");
                    };
                    return (
                      <div className="newin">
                        <label className="field">
                          <input
                            aria-label="Name of a new group"
                            placeholder={at.k == TOP ? "A new group" : "A new subgroup"}
                            value={fresh}
                            onChange={(e) => setFresh(e.target.value)}
                            onKeyDown={(e) => e.key == "Enter" && add()}
                          />
                        </label>
                        <Sq i="plus" t="Make this group" onClick={add} />
                      </div>
                    );
                  }
                : undefined
            }
          />
        )}
      </span>
    </>
  );
  return (
    <div id="eat">
      {part("cur", "Curriculum", db.curs, cur, setCur)}
      {part("own", "My groups", db.groups, own, setOwn)}
    </div>
  );
}
