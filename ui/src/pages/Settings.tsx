import { useRef, useState } from "react";
import { door, type Ai } from "../door";
import { Btn, Choice, Entry, H1, Head, Icon, Menu, Panel, Sq, useGo } from "../look/ui";
import { many } from "../model";
import { bank, change, db, removeAll, tell, useDb } from "../store";
import { bringIn, packAll } from "./bundle";

/** A key is all it takes: the company shows in how the key begins. Only an AI on this PC, or one the app doesn't know, needs its address too. */
function KeyForm({ was, go, cancel, done }: { was?: Ai; go: string; cancel?: () => void; done: (l: Ai[]) => void }) {
  const [key, setKey] = useState(""),
    [name, setName] = useState(was?.name ?? ""),
    [see, setSee] = useState(false),
    [address, setAddress] = useState(was?.address ?? ""),
    [busy, setBusy] = useState(false),
    [bad, setBad] = useState("");
  const send = async () => {
    if ((!key.trim() && !was) || busy) return;
    setBusy(true);
    setBad("");
    try {
      const l = await door.addAi({ key, id: was?.id, ...(address.trim() ? { address } : {}), ...(name.trim() != was?.name ? { name } : {}) });
      setKey("");
      done(l);
    } catch (e) {
      const m = (e as Error).message;
      setBad(m == "ADDRESS" ? "The app doesn't know this kind of key. What is the address of the AI?" : m);
    }
    setBusy(false);
  };
  const enter = (e: React.KeyboardEvent) => e.key == "Enter" && void send();
  return (
    <>
      <div className="keyrow">
        <label className="field ainame">
          <input
            placeholder="Name"
            aria-label="Name of the AI"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
            autoFocus={!!was}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={enter}
          />
        </label>
        <label className={`field ${bad ? "bad" : ""}`}>
          <Icon k="key-round" />
          <input
            type={see ? "text" : "password"}
            placeholder={was ? `•••• ${was.tail} stays, or paste another key` : "Paste your key"}
            aria-label="Your key"
            autoComplete="off"
            spellCheck={false}
            autoFocus={!was}
            value={key}
            onChange={(e) => (setKey(e.target.value), setBad(""))}
            onKeyDown={enter}
          />
          {key && <Sq i={see ? "eye-off" : "eye"} t={see ? "Hide the key" : "Show the key"} onClick={() => setSee(!see)} />}
        </label>
        <Btn c="quiet" disabled={busy} onClick={send}>
          {busy ? "Trying it…" : go}
        </Btn>
        {cancel && (
          <Btn c="quiet" onClick={cancel}>
            Cancel
          </Btn>
        )}
      </div>
      <label className="field" style={{ marginTop: 10 }}>
        <input
          placeholder="Address, only for an AI on this PC or another company: http://localhost:1234/v1"
          aria-label="Address of the AI, only for an AI on this PC or another company"
          autoComplete="off"
          spellCheck={false}
          value={address}
          onChange={(e) => (setAddress(e.target.value), setBad(""))}
          onKeyDown={enter}
        />
      </label>
      {bad && (
        <div className="under" role="alert">
          <span className="say-bad">
            <Icon k="triangle-alert" />
            {bad}
          </span>
        </div>
      )}
    </>
  );
}

/** Asks where the backup should go. False when there is none in the end. */
const backUp = async () => {
  // Sweden writes a date as 2026-12-27, and this is the day on this PC's clock
  const name = `Solvebook ${new Date().toLocaleDateString("sv")}.arkos`,
    saved = await door.saveFile({ name, data: packAll(), text: true }).catch((e: Error) => tell(e.message));
  if (saved) tell("The backup is saved.");
  return !!saved;
};

/** Removing everything asks for a backup first. If that backup is not saved, nothing is removed. */
function RemoveAll() {
  const [ask, setAsk] = useState(false),
    [busy, setBusy] = useState(false);
  const remove = () => {
    removeAll();
    setAsk(false);
    tell("All your data is removed.");
  };
  if (!ask)
    return (
      <div className="mod">
        <div className="mt">
          <b>Remove all my data</b>
          <small>Sheets, problems, curriculums and progress. Your AI models stay.</small>
        </div>
        <Btn c="quiet" onClick={() => setAsk(true)}>
          Remove
        </Btn>
      </div>
    );
  return (
    <div className="mod" role="alertdialog" aria-label="Do you want to back up first?" onKeyDown={(e) => e.key == "Escape" && setAsk(false)}>
      <div className="mt">
        <b>Do you want to back up first?</b>
        <small>
          Then everything is removed, and that can't be undone.
          {Object.keys(db.drafts).length > 0 && " A problem you are still making is not in the backup. Save it first."}
        </small>
      </div>
      <Btn
        c="quiet"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          if (await backUp()) remove();
          setBusy(false);
        }}
      >
        Yes, back up
      </Btn>
      <Btn c="quiet" disabled={busy} onClick={remove}>
        No, just remove
      </Btn>
      <Btn c="quiet" disabled={busy} autoFocus onClick={() => setAsk(false)}>
        Cancel
      </Btn>
    </div>
  );
}

export function Settings() {
  const { ais } = useDb(),
    [menu, setMenu] = useState<string | null>(null),
    [form, setForm] = useState<string | null>(null),
    [test, setTest] = useState<{ id: string; say: string } | null>(null),
    [double, setDouble] = useState<string | null>(null),
    go = useGo(),
    file = useRef<HTMLInputElement>(null),
    on = ais.filter((a) => !a.off);
  /** Opens a backup, shows where its work is now, and warns when there was nothing new in it. */
  const open = async (f: File) => {
    setDouble(null);
    try {
      const a = bringIn(await f.text()),
        came = [a.problems && many(a.problems, "problem"), a.sheets && many(a.sheets, "sheet")].filter(Boolean).join(" and ");
      if (!came && !a.more) return setDouble(f.name.replace(/\.arkos$/i, ""));
      go({ p: a.sheets && !a.problems ? "sheets" : "bank" });
      tell(
        `${came || "Groups and curriculums"} came in.${a.twice ? ` ${a.twice} ${a.twice == 1 ? "was" : "were"} here already and did not come again.` : ""}`,
        a.undo,
      );
    } catch (x) {
      tell((x as Error).message);
    }
  };
  const keep = (l: Ai[]) => {
    change(() => (db.ais = l));
    setForm(null);
  };
  const act = async (id: string, what: "first" | "delete" | "on" | "off" | "model", model?: string) => {
    setMenu(null);
    try {
      keep(await door.setAi({ id, do: what, ...(model ? { model } : {}) }));
    } catch (e) {
      tell((e as Error).message);
    }
  };
  const tryIt = async (id: string) => {
    setMenu(null);
    setTest({ id, say: "Testing it…" });
    setTest({ id, say: await door.testAi({ id }).then(() => "Tested just now, it works", (e: Error) => e.message) }); // prettier-ignore
  };
  return (
    <>
      <Head on="settings" />
      <main id="view">
        <div className="pagep scrolls">
          <div className="wrapp">
            <div className="setp">
              <div className="ptop">
                <div>
                  <H1>Settings</H1>
                </div>
              </div>
              <Panel t="AI">
                <div className="mods">
                  {ais.map((a, i) => {
                    const n = on.indexOf(a);
                    return form == a.id ? (
                      <div className="mod form" key={a.id}>
                        <KeyForm was={a} go="Save" cancel={() => setForm(null)} done={keep} />
                      </div>
                    ) : (
                      <div className={`mod ${a.off ? "off" : ""}`} key={a.id} style={{ zIndex: menu == a.id ? 5 : undefined }}>
                        {ais.length > 1 && <span className="mno">{a.off ? "" : n + 1}</span>}
                        <div className="mt">
                          <b>{a.name}</b>
                          <small>{test?.id == a.id ? test.say : a.off ? "Off" : n ? `Steps in when ${on[n - 1].name} fails` : "Answers now"}</small>
                        </div>
                        <span className="mkey">
                          <Icon k="key-round" />
                          ••••&thinsp;{a.tail}
                        </span>
                        <Choice v={a.model} of={a.models.map((m) => [m, m])} set={(m) => act(a.id, "model", m)} />
                        <Btn c="quiet onoff" aria-label={`Turn ${a.name} ${a.off ? "on" : "off"}`} onClick={() => act(a.id, a.off ? "on" : "off")}>
                          Turn {a.off ? "on" : "off"}
                        </Btn>
                        <span style={{ position: "relative" }}>
                          <Sq
                            c="quiet"
                            i="ellipsis"
                            t={`More for ${a.name}`}
                            aria-expanded={menu == a.id}
                            onClick={() => setMenu(menu == a.id ? null : a.id)}
                          />
                          {menu == a.id && (
                            <Menu close={() => setMenu(null)}>
                              <Entry i="zap" onClick={() => tryIt(a.id)}>
                                Test it now
                              </Entry>
                              <Entry i="pencil" onClick={() => (setMenu(null), setForm(a.id))}>
                                Edit
                              </Entry>
                              {i > 0 && (
                                <Entry i="chevron-up" onClick={() => act(a.id, "first")}>
                                  Make it the first
                                </Entry>
                              )}
                              <hr />
                              <Entry i="trash-2" onClick={() => act(a.id, "delete")}>
                                Remove {a.name}
                              </Entry>
                            </Menu>
                          )}
                        </span>
                      </div>
                    );
                  })}
                  {form == "new" ? (
                    <div className="mod form">
                      <KeyForm go="Connect" cancel={() => setForm(null)} done={keep} />
                    </div>
                  ) : (
                    <button className="mod plus" onClick={() => setForm("new")}>
                      <Icon k="plus" />
                      {ais.length ? "Add another AI model" : "Add an AI model"}
                    </button>
                  )}
                </div>
              </Panel>
              <Panel t="Backup">
                <div className="mods">
                  <div className="mod">
                    {double != null && <Icon k="triangle-alert" />}
                    <div className="mt" role={double == null ? undefined : "alert"}>
                      <b>{double == null ? "All my work in one file" : "You have this backup already"}</b>
                      <small>
                        {double == null
                          ? `${many(db.sheets.length, "sheet")}, ${many(bank().length, "problem")}, curriculums and progress. Not your AI keys.`
                          : `Everything in “${double}” is here. Nothing was added, so nothing is double.`}
                      </small>
                    </div>
                    <Btn c="quiet" onClick={backUp}>
                      Back up all my work
                    </Btn>
                    <Btn c="quiet" onClick={() => file.current!.click()}>
                      Open a backup
                    </Btn>
                    <input
                      ref={file}
                      type="file"
                      accept=".arkos"
                      hidden
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) await open(f);
                      }}
                    />
                  </div>
                  <RemoveAll />
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
