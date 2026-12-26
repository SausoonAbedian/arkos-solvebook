import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "./sample";

/** Opens the app full of made-up work, in a folder of its own beside the one with the person's work. The first time it is filled, later it is as one left it. */
const folder = process.env.SOLVEBOOK_FOLDER ?? join(process.env.LOCALAPPDATA, "Arkos Solvebook sample"),
  file = join(folder, "sample.arkos"),
  fresh = !existsSync(join(folder, "solvebook.db"));
mkdirSync(folder, { recursive: true });
if (fresh) {
  const { text, problems } = build();
  writeFileSync(file, text);
  console.log(`${problems.size} problems, ${Math.round(text.length / 1e6)} MB`);
}
console.log(`The sample is kept in ${folder}. Delete that folder to begin anew.`);
const r = spawnSync("dotnet", ["run", "--project", join(import.meta.dirname, "../../../src/Solvebook.App"), ...(fresh ? ["--", file] : [])], {
  stdio: "inherit",
  env: { ...process.env, SOLVEBOOK_FOLDER: folder },
});
process.exit(r.status ?? 1);
