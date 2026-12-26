import { useRef, useState } from "react";
import { door, type Ai } from "../door";
import { Btn, Choice, Entry, H1, Head, Icon, Menu, Panel, Sq } from "../look/ui";
import { bank, change, db, tell, useDb } from "../store";
import { bringIn, packAll } from "./bundle";

/** A key is all it takes: the company shows in how the key begins. Only an AI on this PC, or one the app doesn't know, needs its address too. */
function KeyForm({ id, was, go, cancel, done }: { id?: string; was?: string | null; go: string; cancel?: () => void; done: (l: Ai[]) => void }) {
  const [key, setKey] = useState(""),
    [see, setSee] = useState(false),
    [address, setAddress] = useState(was ?? ""),
    [busy, setBusy] = useState(false),
    [bad, setBad] = useState("");
  const send = async () => {
    if (!key.trim() || busy) return;
    setBusy(true);
    setBad("");
    try {
      const l = await door.addAi({ key, id, ...(address.trim() ? { address } : {}) });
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
        <label className={`field ${bad ? "bad" : ""}`}>
          <Icon k="key-round" />
          <input
            type={see ? "text" : "password"}
            placeholder="Paste your key"
            aria-label="Your key"
            autoComplete="off"
            spellCheck={false}
            autoFocus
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

/** What an AI is for, and how one gets a key. It stands in Settings until there is one. */
function NoAi() {
  const [how, setHow] = useState(false);
  return (
    <div>
      <p>
        The app works without an AI. With one it also checks your work, gives hints and makes problems. You bring the key; each check or hint costs a
        few cents.
      </p>
      <button className="link" aria-expanded={how} onClick={() => setHow(!how)}>
        Where do I get a key?
      </button>
      {how && (
        <ol style={{ paddingLeft: 24, marginTop: 6 }}>
          <li>
            Open the website of an AI company, such as <b>platform.claude.com</b>, and sign in.
          </li>
          <li>Add some credit under Billing. $5 is enough to begin.</li>
          <li>Create a key, copy it and paste it below.</li>
        </ol>
      )}
    </div>
  );
}

export function Settings() {
  const { ais } = useDb(),
    [menu, setMenu] = useState<string | null>(null),
    [form, setForm] = useState<string | null>(null),
    [test, setTest] = useState<{ id: string; say: string } | null>(null),
    file = useRef<HTMLInputElement>(null);
  const keep = (l: Ai[]) => {
    change(() => (db.ais = l));
    setForm(null);
  };
  const act = async (id: string, what: "first" | "delete" | "model", model?: string) => {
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
                  {!ais.length && <NoAi />}
                  {ais.map((a, i) => (
                    <div key={a.id} style={{ display: "contents" }}>
                      <div className={`mod ${i ? "" : "live"}`} style={{ zIndex: menu == a.id ? 5 : undefined }}>
                        {ais.length > 1 && <span className="mno">{i + 1}</span>}
                        <div className="mt">
                          <b>{a.name}</b>
                          <small>{test?.id == a.id ? test.say : i ? `Steps in when ${ais[i - 1].name} fails` : "Answers now"}</small>
                        </div>
                        <span className="mkey">
                          <Icon k="key-round" />
                          ••••&thinsp;{a.tail}
                        </span>
                        <Choice v={a.model} of={a.models.map((m) => [m, m])} set={(m) => act(a.id, "model", m)} />
                        <span style={{ position: "relative" }}>
                          <Sq
                            c="quiet"
                            i="ellipsis"
                            t={`More for ${a.name}`}
                            aria-expanded={menu == a.id}
                            onClick={() => setMenu(menu == a.id ? null : a.id)}
                          />
                          {menu == a.id && (
                            <Menu close={() => setMenu(null)} c="r">
                              <Entry i="zap" onClick={() => tryIt(a.id)}>
                                Test it now
                              </Entry>
                              <Entry i="key-round" onClick={() => (setMenu(null), setForm(a.id))}>
                                Change the key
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
                      {form == a.id && (
                        <div className="mod form">
                          <KeyForm id={a.id} was={a.address} go="Change the key" cancel={() => setForm(null)} done={keep} />
                        </div>
                      )}
                    </div>
                  ))}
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
                <div className="mod">
                  <div className="mt">
                    <b>All my work in one file</b>
                    <small>
                      {db.sheets.length} sheets, {bank().length} problems, curriculums and progress. Not your AI keys.
                    </small>
                  </div>
                  <Btn
                    c="quiet"
                    onClick={async () =>
                      (await door
                        .saveFile({ name: `Solvebook ${new Date().toISOString().slice(0, 10)}.arkos`, data: packAll(), text: true })
                        .catch((e: Error) => tell(e.message))) && tell("The backup is saved.")
                    }
                  >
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
                      if (!f) return;
                      try {
                        bringIn(await f.text());
                        tell("Everything in the file is now beside your work here.");
                      } catch (x) {
                        tell((x as Error).message);
                      }
                    }}
                  />
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
