// The main path in the real Windows app, with real clicks and keys: make a problem, solve it on a sheet, close the app, open it again. All of it is still there.
// Run: npm --prefix ui run build && dotnet build src/Solvebook.App && node --test tests/main-path.mjs
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";

const exe = process.env.SOLVEBOOK_EXE ?? join(import.meta.dirname, "../src/Solvebook.App/bin/Debug/net10.0-windows/Arkos Solvebook.exe");

/** Tries again until it is so. What the screens do takes a moment, longer on a slow PC. */
async function until(what, f, seconds = 15) {
  const end = Date.now() + seconds * 1000;
  for (;;) {
    const v = await f();
    if (v) return v;
    if (Date.now() > end) throw new Error(`Waited ${seconds} seconds for: ${what}`);
    await wait(100);
  }
}
async function freePort() {
  const s = createServer().listen(0, "127.0.0.1");
  await once(s, "listening");
  const { port } = s.address();
  s.close();
  await once(s, "close");
  return port;
}
/** Opens the app on a folder of its own, never on the person's work. */
async function open(folder) {
  // as an administrator, as on GitHub, WebView2 doesn't take the port from here: there a policy of Windows names it
  const port = Number(process.env.SOLVEBOOK_PORT) || (await freePort()),
    app = spawn(exe, [], {
      env: {
        ...process.env,
        SOLVEBOOK_FOLDER: folder,
        WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}`,
      },
    });
  /** Ends the app and the browser inside its window, which would hold its files. */
  const kill = () => {
    try {
      if (app.exitCode == null) execFileSync("taskkill", ["/F", "/T", "/PID", String(app.pid)], { stdio: "ignore" });
    } catch {
      // it was gone already
    }
  };
  // the very first start on a PC takes long: the browser inside the window sets itself up
  const page = await until(
    "the window",
    () => {
      if (app.exitCode != null) throw new Error(`The app ended by itself, with ${app.exitCode}`);
      return fetch(`http://127.0.0.1:${port}/json`).then(
        async (r) => (await r.json()).find((p) => p.url.includes("solvebook.example")),
        () => null,
      );
    },
    60,
  ).catch((e) => {
    // an app that is left open would keep the test from ever ending
    kill();
    throw e;
  });
  const socket = new WebSocket(page.webSocketDebuggerUrl),
    waiting = new Map(),
    errors = [];
  let next = 1;
  await once(socket, "open");
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method == "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  };
  const send = (method, params = {}) => new Promise((yes) => (waiting.set(next, yes), socket.send(JSON.stringify({ id: next++, method, params }))));
  await send("Runtime.enable");
  const run = async (js) => {
    const { result } = await send("Runtime.evaluate", {
      expression: js,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const text = () => run("document.body.innerText.replace(/\\s+/g, ' ')");
  return {
    errors,
    /** A real click in the middle of the button with this name, in this part of the page. */
    async click(name, part = "body") {
      const at = await until(`the button “${name}”`, () =>
        run(`(() => {
          const said = (b) => [b.getAttribute("aria-label"), b.title, b.innerText].map((t) => (t ?? "").replace(/\\s+/g, " ").trim()),
            b = [...document.querySelectorAll(${JSON.stringify(part + " button")})].find((b) => b.offsetParent && !b.disabled && said(b).some((t) => t == ${JSON.stringify(name)} || t.startsWith(${JSON.stringify(name + ", ")})));
          if (!b) return null;
          b.scrollIntoView({ block: "nearest" });
          // Home slides into place when the app opens: a click on what still moves, or is about to, misses it
          if (document.getAnimations().some((a) => a.transitionProperty == "translate" && a.playState != "finished" && a.effect.target.contains(b))) return null;
          const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
          // nothing lies over it
          return b.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
        })()`),
      );
      for (const type of ["mousePressed", "mouseReleased"])
        await send("Input.dispatchMouseEvent", {
          type,
          ...at,
          button: "left",
          clickCount: 1,
        });
      await wait(60);
    },
    async type(t) {
      for (const text of t) {
        await send("Input.dispatchKeyEvent", {
          type: "keyDown",
          key: text,
          text,
        });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: text });
      }
    },
    /** Waits for these words. If they don't come, it says what is there instead. */
    see: (t) =>
      until(`the words “${t}”`, async () => (await text()).includes(t)).catch(async (e) => {
        throw new Error(`${e.message}. The page says: ${await text()}`);
      }),
    /** Closes the window as a person does, so that the app first saves what is not saved yet. */
    async close() {
      const gone = once(app, "exit");
      execFileSync("taskkill", ["/PID", String(app.pid)]);
      await Promise.race([gone, wait(20_000, null, { ref: false }).then(() => assert.fail("The app did not close"))]);
      socket.close();
    },
    kill,
  };
}

test("what one makes and solves is there again after closing the app", { timeout: 180_000 }, async () => {
  assert.ok(existsSync(exe), `Build the app first: ${exe}`);
  const folder = mkdtempSync(join(tmpdir(), "solvebook-"));
  let app;
  try {
    app = await open(folder);
    // a problem of one's own
    await app.click("Problem bank");
    await app.click("Make one yourself On a sheet, with every tool");
    await app.type("Apples");
    await app.click("Continue");
    await app.click("Text");
    await app.type("Ann has 3 apples and gets 5. How many?");
    await app.click("Done");
    await app.click("More for Apples");
    await app.click("Put it on a sheet");
    // solved with a formula and a text, and judged by a person
    await app.see("My solution");
    await app.click("Algebra");
    await app.click("Numbers");
    for (const k of "3+5=8") await app.click(k);
    await app.click("Text");
    await app.type("So she has 8.");
    await app.click("Done");
    await app.click("Check it myself");
    await app.click("Right", ".judge");
    await app.see("Next problem");
    // closed at once: the last change was not saved yet
    await app.close();
    assert.deepEqual(app.errors, []);

    app = await open(folder);
    await app.see("1 solved");
    await app.click("Open Apples");
    await app.see("Ann has 3 apples and gets 5. How many?");
    await app.see("So she has 8.");
    await app.see("3 + 5 = 8".replaceAll(" ", " "));
    await app.see("Checked by a person");
    await app.close();
    assert.deepEqual(app.errors, []);
  } finally {
    app?.kill();
    // the browser inside the window lets go of its files a moment later
    await until("the test folder to be free", () =>
      rm(folder, { recursive: true, force: true }).then(
        () => true,
        () => false,
      ),
    )
      // no fault of the app, and it must not hide one
      .catch((e) => console.warn(`${e.message}: ${folder}`));
  }
});
