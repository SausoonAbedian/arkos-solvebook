import { createRoot } from "react-dom/client";
import { App } from "./App";
import { door } from "./door";
import "./look/fonts.css";
import "./look/style.css";
import "./look/home.css";
import "./look/buttons.css";
import "./look/bank.css";
import "./look/pages.css";
import "./look/sheet.css";
import "./look/work.css";
import "./look/light.css";
import "./look/handmade.css";
import "./look/app.css";
import type { Page } from "./look/ui";
import { bringIn } from "./pages/bundle";
import { load, tell } from "./store";

// The headings, tabs and formulas are drawn on canvases, so their fonts have to be there first.
const root = createRoot(document.getElementById("app")!);
await load().catch((e: Error) => {
  root.render(
    <div className="trouble" role="alert">
      Your work could not be opened: {e.message} Nothing was changed. Close the app and open it again.
    </div>,
  );
  throw e;
});
await Promise.all([...['20px "Playpen Sans"', "700 20px Tektur", "16px Oxanium"].map((f) => document.fonts.load(f))]);
let first: Page = { p: "home" };
const file = await door.opened().catch(() => null);
if (file) {
  try {
    const { id } = bringIn(file);
    if (id != null) first = { p: "sheet", id };
  } catch (e) {
    tell((e as Error).message);
  }
}
root.render(<App first={first} />);
