// Packs the design's parts into one file that opens without a server or network: docs/design/arkos-solvebook.html
// Run: node docs/design/app/build.mjs, then check it: node docs/design/app/walk.mjs
import { readFileSync, writeFileSync } from "node:fs";
const here = new URL("./", import.meta.url), read = (f) => readFileSync(new URL(f, here), "utf8");
const font = (f) => `url(data:font/woff2;base64,${readFileSync(new URL("fonts/" + f, here)).toString("base64")}) format("woff2")`;
const STYLES = ["style.css", "home.css", "buttons.css", "bank.css", "pages.css", "sheet.css", "work.css", "light.css", "handmade.css"];
const SCRIPTS = ["icons.js", "core.js", "hero.js", "pencil.js", "sketch.js", "home.js", "buttons.js", "handmade.js", "armenia.js", "progress.js", "settings.js", "tools.js", "figures.js", "sheet.js", "scenes.js", "assist.js", "arithmetic.js", "sample.js", "bank.js", "download.js", "main.js"];
const script = SCRIPTS.map(read).join("\n");
new Function(script); // stops here when a part has a mistake in its writing
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arkos Solvebook: all screens</title>
<!-- Made by docs/design/app/build.mjs from the parts beside it. Change the parts, not this file. -->
<style>
/* Tektur, Oxanium and Playpen Sans: SIL Open Font License 1.1 */
@font-face{font-family:Tektur;font-weight:400 900;src:${font("tektur-latin.woff2")}}
@font-face{font-family:Oxanium;font-weight:200 800;src:${font("oxanium-latin.woff2")};ascent-override:85%;descent-override:15%} /* its own numbers put every text above the middle of its button */
@font-face{font-family:"Playpen Sans";font-weight:400;src:${font("playpen-math.woff2")}}
${STYLES.map(read).join("\n")}
</style></head><body>
<script>
${script.replaceAll("</script", "<\\/script")}
</script></body></html>
`;
writeFileSync(new URL("../arkos-solvebook.html", here), html);
console.log("arkos-solvebook.html", Math.round(html.length / 1024) + " KB");
