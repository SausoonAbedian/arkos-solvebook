import { useEffect, useLayoutEffect, useState } from "react";
import { DEFS } from "./look/art.js";
import { later, lay, setZoom } from "./look/drawings.js";
import { Go, Toast, type Page } from "./look/ui";
import { AskAi, FromFile } from "./pages/Ask";
import { Bank, Curriculums, Designer } from "./pages/Bank";
import { CurriculumFromAi } from "./pages/CurriculumFromAi";
import { Home, Sheets } from "./pages/Home";
import { OneProblem } from "./pages/OneProblem";
import { Progress } from "./pages/Progress";
import { Settings, Start } from "./pages/Settings";
import { ProblemEditor, SheetPage } from "./sheet/SheetPage";
import { trouble, useDb } from "./store";

/** Smaller windows show everything smaller, instead of cutting it off. */
function fit() {
  const z = Math.min(1, innerWidth / 1280),
    w = innerWidth / z,
    h = innerHeight / z,
    root = document.documentElement.style;
  document.body.style.zoom = z == 1 ? "" : String(z);
  document.body.classList.toggle("small", w < 1500);
  setZoom(z);
  root.setProperty("--hs", Math.min(1, Math.max(0.54, 0.54 + ((h - 720) / 360) * 0.46)).toFixed(3));
  root.setProperty("--ts", String((Math.min(1320, w - (w < 1500 ? 64 : 96)) - 48) / 4 / 318));
}

function Shown({ page }: { page: Page }) {
  if (page.p == "home") return <Home />;
  if (page.p == "sheets") return <Sheets />;
  if (page.p == "sheet") return <SheetPage key={page.id} id={page.id} save={page.save} />;
  if (page.p == "bank") return <Bank at={page.at} />;
  if (page.p == "curs") return <Curriculums at={page.at} />;
  if (page.p == "design") return <Designer at={page.at} />;
  if (page.p == "problem") return <OneProblem key={page.no} no={page.no} from={page.from} />;
  if (page.p == "edit") return <ProblemEditor key={page.no} {...page} />;
  if (page.p == "ask") return <AskAi />;
  if (page.p == "file") return <FromFile />;
  if (page.p == "curai") return <CurriculumFromAi />;
  if (page.p == "progress") return <Progress />;
  if (page.p == "settings") return <Settings />;
  return <Start />;
}

export function App({ first }: { first: Page }) {
  const db = useDb();
  const [page, go] = useState<Page>(first);
  const shown: Page = db.ais.length ? page : { p: "start" };
  useEffect(() => {
    const resized = () => {
      fit();
      later(lay);
    };
    fit();
    lay();
    addEventListener("resize", resized);
    return () => removeEventListener("resize", resized);
  }, []);
  useLayoutEffect(() => {
    document.body.classList.forEach((c) => c.startsWith("p-") && document.body.classList.remove(c));
    document.body.classList.add(
      "p-" + ({ sheet: "sheet", edit: "sheet", home: "home", sheets: "sheets", start: "start" }[shown.p as string] ?? "bank"),
    );
    lay();
  });
  return (
    <Go value={go}>
      <div dangerouslySetInnerHTML={{ __html: DEFS }} />
      <div id="root">
        <Shown page={shown} />
      </div>
      <Toast />
      {trouble.save && (
        <div className="trouble" role="alert">
          Your last changes could not be saved: {trouble.save} The app keeps trying. Please don't close it.
        </div>
      )}
    </Go>
  );
}
