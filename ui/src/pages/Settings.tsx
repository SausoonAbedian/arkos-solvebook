import { useRef, useState } from "react";
import { door, type Ai } from "../door";
import { Btn, Choice, Entry, Frame, H1, Head, Icon, Menu, Panel, Sq, useGo } from "../look/ui";
import { bank, change, db, tell, useDb } from "../store";
import { bringIn, packAll } from "./bundle";
import { Hero } from "./Home";

/** A key is all it takes: the company shows in how the key begins. Only for one the app doesn't know it asks for the address. */
function KeyForm({ id, go, cancel, done, big }: { id?: string; go: string; cancel?: () => void; done: (l: Ai[]) => void; big?: boolean }) {
  const [key, setKey] = useState(""),
    [see, setSee] = useState(false),
    [address, setAddress] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [bad, setBad] = useState("");
  const send = async () => {
    if (!key.trim() || busy) return;
    setBusy(true);
    setBad("");
    try {
      const l = await door.addAi({ key, id, ...(address ? { address } : {}) });
      setKey("");
      done(l);
    } catch (e) {
      const m = (e as Error).message;
      if (m == "ADDRESS") setAddress("https://");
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
            onChange={(e) => (setKey(e.target.value), setBad(""), setAddress(null))}
            onKeyDown={enter}
          />
          {key && <Sq i={see ? "eye-off" : "eye"} t={see ? "Hide the key" : "Show the key"} onClick={() => setSee(!see)} />}
        </label>
        <Btn c={big ? "pri" : "go"} disabled={busy} onClick={send}>
          {busy ? "Trying it…" : go}
        </Btn>
        {cancel && (
          <Btn c="quiet" onClick={cancel}>
            Cancel
          </Btn>
        )}
      </div>
      {address != null && (
        <label className="field" style={{ marginTop: 10 }}>
          <input aria-label="Address of the AI" spellCheck={false} value={address} onChange={(e) => setAddress(e.target.value)} onKeyDown={enter} />
        </label>
      )}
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

/** Without a key the A is only begun. The right one finishes it, and Home opens. */
export function Start() {
  const go = useGo(),
    [how, setHow] = useState(false),
    [gone, setGone] = useState(false);
  return (
    <>
      <Head />
      <main id="view">
        <div className="homep start">
          <Hero unlit />
          <div className={`keyp sh ${gone ? "gone" : ""}`} id="keyp">
            <Frame>
              <h1>Connect an AI to begin</h1>
              <p>It checks your work, gives hints and makes problems. You bring the key.</p>
              <KeyForm
                big
                go="Connect"
                done={(l) => {
                  setGone(true);
                  setTimeout(() => {
                    change(() => (db.ais = l));
                    go({ p: "home" });
                  }, 350);
                }}
              />
              <div className="under">
                Each check or hint costs a few cents.
                <button className="link" aria-expanded={how} onClick={() => setHow(!how)}>
                  Where do I get a key?
                </button>
              </div>
              {how && (
                <div className="how">
                  <div>
                    <i>1</i>
                    <span>
                      Open the website of an AI company, such as <b>platform.claude.com</b>, and sign in.
                    </span>
                  </div>
                  <div>
                    <i>2</i>
                    <span>Add some credit under Billing. $5 is enough to begin.</span>
                  </div>
                  <div>
                    <i>3</i>
                    <span>Create a key, copy it and paste it above.</span>
                  </div>
                </div>
              )}
            </Frame>
          </div>
        </div>
      </main>
    </>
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
                              {ais.length > 1 && (
                                <>
                                  <hr />
                                  <Entry i="trash-2" onClick={() => act(a.id, "delete")}>
                                    Remove {a.name}
                                  </Entry>
                                </>
                              )}
                            </Menu>
                          )}
                        </span>
                      </div>
                      {form == a.id && (
                        <div className="mod form">
                          <KeyForm id={a.id} go="Change the key" cancel={() => setForm(null)} done={keep} />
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
                      Add another AI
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
                    i="archive"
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
