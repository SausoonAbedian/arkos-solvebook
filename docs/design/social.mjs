// The pictures for X and LinkedIn, drawn by the design's own pencil (app/pencil.js, app/sketch.js):
//   node docs/design/social.mjs header     x-header.png, 1500 x 500, and refuses it when X would cut something
//   node docs/design/social.mjs x          x-post.mp4, 1920 x 1080: the pencil draws the A, then the measures and formulas come
//   node docs/design/social.mjs linkedin   linkedin-post.mp4, 1080 x 1350, the same
//   node docs/design/social.mjs check picture.png    only looks whether X would cut something off a header
// The A is drawn where it stays: the app draws it in the middle of the window and then moves it up.
// shortcut: sketch.js is changed by replacing pieces of its text; when it changes there, this stops with "not once" and the piece. Playwright comes from C:/arkos/frontend, as for walk.mjs.
import { createRequire } from "node:module"; import { readFileSync, writeFileSync } from "node:fs"; import { createServer } from "node:http"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire("C:/arkos/frontend/package.json")("@playwright/test");
const [, , kind, file] = process.argv, still = kind == "header", FPS = 60, HOLD = 2.4, here = (f) => new URL(f, import.meta.url);
if (!["header", "x", "linkedin", "check"].includes(kind)) throw Error("header, x, linkedin or check");
const SIZE = { x: { w: 1920, h: 1080, W: 1120, H: 630, U: 1.75, AX: 560, AY: 319 }, linkedin: { w: 1080, h: 1350, W: 720, H: 900, U: 1.65, AX: 360, AY: 458 }, header: { w: 1500, h: 500, W: 1500, H: 500, U: 1.45, AX: 750, AY: 253.6 } }[kind == "check" ? "header" : kind], LZ = kind == "header" ? 1.12 : 1;
let s = readFileSync(here("app/sketch.js"), "utf8");
const swap = (a, b) => { if (s.split(a).length != 2) throw Error("not once: " + a.slice(0, 60)); s = s.replace(a, () => b); }, part = (from, to, b) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) throw Error("missing " + from); s = s.slice(0, i) + b + s.slice(j); };
swap("const Sketch=(()=>{", "window.Post=(()=>{"); s = s.slice(0, s.indexOf("/** What stands on Home in each look. */"));
swap("W=1100,H=522,R=2,E=80", `W=${SIZE.W},H=${SIZE.H},R=2,E=0`);
swap("const U=1.6,C=([x,y])=>[(x-200)*U+W/2,(y-190)*U+256]", `const U=${SIZE.U},C=([x,y])=>[(x-200)*U+${SIZE.AX},(y-190)*U+${SIZE.AY}]`);
part(" function measures(){", " /* ----- around the A", ` function measures(){
  const o={part:5,w:2,d:.95,tone:.5},thin={...o,w:1.6,d:.8,tone:.42},deg=36.52,foot=90-deg/2,say=(s,x,y,z=21*${LZ},k={})=>{const p=T(s,z),[a,b]=C([x,y]);write(p,a-p.w/2,b,{part:5,d:1,...k})},arc=(x,y,r,a,b,k=o)=>round(...C([x,y]),r*U,a,b,k);
  const ends=(a,b)=>{const t=Math.atan2(b[1]-a[1],b[0]-a[0]);for(const [p,r] of[[a,t],[b,t+Math.PI]])for(const s of[.34,-.34])L(p,[p[0]+6*Math.cos(r+s),p[1]+6*Math.sin(r+s)],o)};
  const span=(a,b,gap)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];L(a,at(.5-gap/l/2),o);L(at(.5+gap/l/2),b,o);ends(a,b)};
  arc(200,144.73,33,270-deg/2,270+deg/2);say("36.5°",200.5,206,9.43*U);
  for(const s of[0,1]){const x=s?247.28:152.72,a=s?180-foot:0,b=s?180:foot;arc(x,288,19,a,b);arc(x,288,22,a,b)}say("71.7°",185,277,9.43*U);
  L([200,281],[207,281],o);L([207,281],[207,288],o);
  L([188,72],[82,72],thin);span([88,72],[88,288],${52*LZ*LZ});{const [x,y]=C([88,180]),p=T("21.6 cm",${22*LZ});write(p,x+${7*LZ},y+p.w/2,{deg:-90,part:5,d:1})}
  L([212,72],[316,72],thin);L([256,214],[316,214],thin);span([310,72],[310,214],${20*LZ*LZ});span([310,214],[310,288],${18*LZ*LZ});say("14.2",310,147);say("7.4",310,255);
  L([125,276],[125,319],thin);L([275,276],[275,319],thin);span([125,314],[275,314],${42*LZ*LZ});say("15 cm",200,318,${22*LZ});
  L([191,69],[191,55],thin);L([209,69],[209,55],thin);for(const s of[-1,1]){const x=200+s*9;L([x+s*20,59],[x,59],o);for(const v of[.34,-.34])L([x,59],[x+s*6*Math.cos(v),59+6*Math.sin(v)],o)}say("1.8",243,62.8,${19*LZ});
 }

`);
part(" function around(){", " /* ----- when each stroke is drawn", ` let group=0;const GROUPS=[];
 function around(){
  const o={part:6,w:2.2,d:1,tone:.46},thin={...o,w:1.7,d:.82,tone:.4},bold={...o,w:2.8,tone:.58},t=(s,x,y,z,deg=0)=>write(T(s,z),x,y,{d:1,deg}),F=(p,x,y,deg)=>write(p,x,y,{deg,d:1}),to=z=>sign(z,z*1.1,z*.5,0,(g,x,y)=>{g.moveTo(x+z*.14,y-z*.32);g.lineTo(x+z*.98,y-z*.32);g.moveTo(x+z*.72,y-z*.52);g.lineTo(x+z*.98,y-z*.32);g.lineTo(x+z*.72,y-z*.12)});
  /* every formula and figure once, for any place and size */
  const I={
   gauss:(x,y,z)=>F(row(integral(z,T("0",z*.6),T("∞",z*.62)),T("e",z),up(T("−x²",z*.62),z*.44),T(" dx = ",z),over(z,root(z,T("π",z)),T("2",z))),x,y,-4),
   pyth:(x,y,z)=>t("a² + b² = c²",x,y,z,3),pi:(x,y,z)=>t("π ≈ 3.1416",x,y,z,3),inf:(x,y,z)=>t("∞",x,y,z,-8),i2:(x,y,z)=>t("i² = −1",x,y,z,-4),sin2:(x,y,z)=>t("sin²α + cos²α = 1",x,y,z,-3),
   triangle(x,y,k){const A=[x,y],B=[x+148*k,y-10*k],K=[x+60*k,y-104*k],f=((K[0]-A[0])*(B[0]-A[0])+(K[1]-A[1])*(B[1]-A[1]))/((B[0]-A[0])**2+(B[1]-A[1])**2),N=[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f];shape([A,B,K],{...bold,over:2});dashed(K,N,thin);shape([N,[N[0]+9*k,N[1]-.6],[N[0]+8.4*k,N[1]-9.600*k],[N[0]-.6,N[1]-9*k]],thin);round(...A,24*k,4,60,thin);round(...B,22*k,133,176,thin);round(...B,26*k,133,176,thin);t("A",A[0]-${22*LZ},A[1]+12,${18*LZ});t("B",B[0]+7,B[1]+11,${18*LZ});t("C",K[0]-7,K[1]-7,${18*LZ});t("h",N[0]-15*k-2,(K[1]+N[1])/2+12,${15*LZ})},
   parabola(x,y,k,lx=66,ly=-92){arrow([x-72*k,y],[x+92*k,y],o);arrow([x,y+14*k],[x,y-116*k],o);stroke(Array.from({length:41},(_,i)=>{const v=(i-20)/20*1.88;return[x+v*32*k,y-v*v*30*k]}),bold);line([x+.42*32*k,y+.16*30*k],[x+1.85*32*k,y-2.7*30*k],thin);for(const v of[-2,-1,1,2])line([x+v*32*k,y-3.5],[x+v*32*k,y+3.5],thin);circle(x+32*k,y-30*k,2.2,o);t("y = x²",x+lx*k,y+ly*k,${17*LZ})},
   sum:(x,y,z)=>F(row(sum(z,T("n = 1",z*.55),T("∞",z*.62)),over(z,T("1",z),T("n²",z)),T(" = ",z),over(z,T("π²",z),T("6",z))),x,y,-3),
   euler:(x,y,z)=>F(row(T("e",z),up(T("iπ",z*.62),z*.44),T(" + 1 = 0",z)),x,y,4),
   phi:(x,y,z)=>F(row(T("φ = ",z),over(z,row(T("1 + ",z),root(z,T("5",z))),T("2",z))),x,y,-4),
   quad:(x,y,z)=>F(row(T("x = ",z),over(z,row(T("−b ± ",z),root(z,T("b² − 4ac",z))),T("2a",z))),x,y,3),
   ring(x,y,r){const p=[x+r*Math.cos(.7),y-r*Math.sin(.7)],g=[Math.sin(.7),Math.cos(.7)];circle(x,y,r,bold);line([x,y],p,o);line([p[0]-g[0]*r*.9,p[1]-g[1]*r*.9],[p[0]+g[0]*r,p[1]+g[1]*r],o);circle(x,y,2,o);line([x-r,y],[x+r,y],thin);round(x,y,r*.3,0,40,thin);t("r",x+r*.24,y-r*.44,${16*LZ});t("O",x-r*.32,y+r*.4,${16*LZ})},
   sine(x,y,k){arrow([x-16*k,y],[x+178*k,y],o);arrow([x,y+36*k],[x,y-42*k],o);stroke(Array.from({length:61},(_,i)=>[x+i*2.7*k,y-25*k*Math.sin(i/60*Math.PI*3)]),bold);for(let i=1;i<4;i++)line([x+i*54*k,y-3.5],[x+i*54*k,y+3.5],thin);t("y = sin x",x+66*k,y-37*k,${17*LZ},2)},
   lim:(x,y,z)=>F(row(below(z,T("lim",z),row(T("n",z*.55),to(z*.55),T("∞",z*.62))),T("(1 + ",z),over(z,T("1",z*.9),T("n",z*.9)),T(")",z),up(T("n",z*.62),z*.5),T(" = e",z)),x,y,3),
   cone(x,y,k){const r=38*k,h=90*k,b=10*k;round(x,y,r,180,360,o,b);for(let a=6;a<180;a+=22)round(x,y,r,a,a+12,thin,b);line([x-r,y],[x,y-h],bold);line([x+r,y],[x,y-h],bold);dashed([x,y-h],[x,y],thin);dashed([x,y],[x+r,y],thin);hatch([[x,y-h],[x+r,y],[x+12*k,y+9*k]],70,4,{...o,d:.65});t("h",x-17*k,y-34*k,${15*LZ});t("r",x+14*k,y+27*k,${15*LZ})},
   vol:(x,y,z)=>F(row(T("V = ",z),over(z*.8,T("1",z*.72),T("3",z*.72)),T(" πr²h",z)),x,y,-2),
   golden(x,y,k){let w=98*k,h=60.6*k;shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],o);for(let j=0;j<6;j++){const q=j%2?w:h,m=j%4;if(m==0){round(x+q,y+q,q,180,90,bold);x+=q;w-=q;line([x,y],[x,y+h],thin)}else if(m==1){round(x,y+q,q,90,0,bold);y+=q;h-=q;line([x,y],[x+w,y],thin)}else if(m==2){round(x+w-q,y,q,0,-90,bold);w-=q;line([x+w,y],[x+w,y+h],thin)}else{round(x+w,y+h-q,q,-90,-180,bold);h-=q;line([x,y+h],[x+w,y+h],thin)}}}};
  const PLACE=${JSON.stringify({
    x: [["pyth", 200, 212, 23], ["quad", 806, 106, 24], ["sin2", 794, 216, 21.5], ["pi", 214, 266, 21], ["gauss", 56, 108, 27], ["sine", 822, 366, 1], ["phi", 224, 548, 24], ["inf", 1062, 128, 34], ["triangle", 56, 302, 1], ["sum", 214, 454, 23.5], ["ring", 1044, 246, 45], ["lim", 906, 462, 22.5], ["cone", 838, 572, 1], ["vol", 890, 580, 20], ["parabola", 92, 470, .95], ["golden", 1010, 516, .93], ["euler", 40, 580, 31], ["i2", 706, 606, 24]],
    linkedin: [["pi", 292, 176, 21], ["inf", 338, 88, 36], ["triangle", 38, 340, .72], ["ring", 636, 300, 43], ["pyth", 54, 186, 25], ["sin2", 480, 190, 22], ["gauss", 40, 104, 28], ["quad", 440, 98, 26], ["golden", 586, 424, 1.12], ["parabola", 78, 540, .78, -40, 38], ["cone", 640, 636, .95], ["euler", 42, 758, 32], ["sum", 252, 758, 25], ["lim", 474, 756, 24], ["phi", 50, 848, 26], ["vol", 226, 850, 23], ["sine", 424, 836, .95], ["i2", 616, 856, 25]],
    // measured on x.com, 2026-12-26: the header is shown 2.5 : 1, on a computer and on a phone, so only x 125 to 1375 is seen. Everything stands between 155 and 1350.
    // The profile picture covers a circle around 308,497 (r 140 to 152): "pi" stands in its middle, whole for whoever sees the picture alone, and hidden whole on X
    header: [["gauss", 164, 116, 31], ["triangle", 184, 274, .98], ["sum", 362, 212, 26.5], ["pyth", 176, 326, 25], ["phi", 408, 338, 27], ["pi", 216, 432, 28], ["euler", 474, 440, 29.5], ["quad", 962, 106, 27], ["ring", 1284, 116, 45], ["sin2", 958, 196, 24], ["lim", 964, 262, 26], ["golden", 1220, 200, 1.26], ["sine", 982, 374, 1.05], ["cone", 1290, 418, 1], ["vol", 1098, 446, 22], ["i2", 872, 452, 24]],
  }[kind == "check" ? "header" : kind])};
  for(const [n,...a] of PLACE){const i=strokes.length;I[n](...a);group++;for(const s of strokes.slice(i))s.g=group}
 }
`);
// when: the pencil draws the A in about 4 seconds, so that one can follow it; the measures and then one formula after the other come by themselves, from the A outwards
swap("TIME=[0,.35,.35,.65,.75]", "TIME=[0,.5,.6,1.25,1.4]");
swap("inner.forEach((s,i)=>{s.t=.9+i/inner.length*1.1;s.dur=.25})", "inner.forEach((s,i)=>{s.t=HAND-.55+i/inner.length*1.2;s.dur=.3})");
swap("for(const s of strokes)if(s.part==6){s.t=1.35+Math.max(0,Math.abs(s.x/R-W/2)-150)/400*1.15;s.dur=.4}", "for(let g=1;g<=group;g++){const l=strokes.filter(s=>s.g==g),all=l.reduce((a,s)=>a+s.l,0),long=l.length>1?.75:.5;let t=HAND+.15+(g-1)*.135;for(const s of l){s.t=t;s.dur=Math.max(.1,s.l/all*long);t+=s.l/all*long}}");
swap(" return{el,", ` return{el,get end(){return END},get hand(){return HAND},W,H,R,begin(){plan();for(const s of strokes)s.done=0;const s=strokes.find(s=>s.part==1);tip=[s.x,s.y]},
  at(t,dt){draw(t);const pic=paper.flush();
   const s=strokes.findLast(s=>s.part<5&&s.t<=t);if(s&&t<HAND){const to=s.tip(Math.min(s.l,(t-s.t)/s.dur*s.l)),soft=1-Math.exp(-dt*(s.part==4?13:45));tip=tip.map((v,i)=>v+(to[i]-v)*soft)}return{pic,tip}},pen,clear,`);

/** X shows a header 2.5 : 1 and lays the profile picture over it (measured on x.com, 2026-12-26). Says what of the picture would be cut: at the sides, or half hidden behind the round picture. */
const cut = async (p, file) => p.evaluate(async (src) => {
  const im = new Image(); im.src = src; await im.decode(); if (im.width != 1500 || im.height != 500) return ["it is " + im.width + " x " + im.height + ". Make it 1500 x 500."]; const g = new OffscreenCanvas(1500, 500).getContext("2d"); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 1500, 500).data, n = { left: 0, right: 0, round: 0 };
  for (let y = 0; y < 500; y++) for (let x = 0; x < 1500; x++) if (d[(y * 1500 + x) * 4] < 200) { if (x < 135) n.left++; else if (x > 1365) n.right++; const r = Math.hypot(x - 308, y - 497); if (r > 130 && r < 160) n.round++; }
  return [n.left > 9 && "X cuts off what stands at the left. Move it to the right of x 135.", n.right > 9 && "X cuts off what stands at the right. Move it to the left of x 1365.", n.round > 9 && "The profile picture covers half of something at the lower left. Move it out of the circle around 308,497 with radius 160, or into its middle, radius 130."].filter(Boolean); }, "data:image/png;base64," + readFileSync(file).toString("base64"));
const judge = async (p, file) => { const l = await cut(p, file); console.log(l.length ? "BAD  " + l.join("\n     ") : "ok   X shows all of it"); if (l.length) process.exitCode = 1; };
if (kind == "check") { const b = await chromium.launch({ channel: "chrome" }); await judge(await b.newPage(), file); await b.close(); process.exit(); }

/* ----- the page draws picture after picture, and ffmpeg takes them ----- */
let sink, got = 0; const page = readFileSync(here("arkos-solvebook.html"));
const server = createServer((q, r) => { if (q.method != "POST") return r.setHeader("content-type", "text/html; charset=utf-8").end(page); const l = []; q.on("data", (d) => l.push(d)); q.on("end", () => { got++; const go = () => r.end("ok"); sink.write(Buffer.concat(l)) ? go() : sink.once("drain", go); }); });
await new Promise((f) => server.listen(0, "127.0.0.1", f));
const b = await chromium.launch({ channel: "chrome" }), p = await b.newPage({ viewport: { width: 800, height: 600 } }), err = []; p.on("pageerror", (e) => err.push(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/?still#settings~light`); await p.waitForTimeout(600); await p.addScriptTag({ content: s });
const out = here({ header: "x-header.png", x: "x-post.mp4", linkedin: "linkedin-post.mp4" }[kind]);
if (!still) { const f = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${SIZE.w}x${SIZE.h}`, "-r", FPS, "-i", "-", "-vf", `tpad=stop_mode=clone:stop_duration=${HOLD},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-maxrate", "18M", "-bufsize", "36M", "-profile:v", "high", "-g", FPS * 2, "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", fileURLToPath(out)], { stdio: ["pipe", "inherit", "inherit"] }); sink = f.stdin; sink.closed2 = new Promise((d) => f.on("close", d)); }
const r = await p.evaluate(async ([w, h, FPS, still, dark]) => {
  await document.fonts.load('20px "Playpen Sans"'); const P = Post; P.begin(); const canvas = (x, y) => Object.assign(document.createElement("canvas"), { width: x, height: y }).getContext("2d", { willReadFrequently: true });
  // plain white paper, as in the app: a shade towards the edges turns into steps when X and LinkedIn press the picture together
  const paper = canvas(w, h); paper.fillStyle = "#fdfefd"; paper.fillRect(0, 0, w, h);
  // the pencil, as it is in the app: 120 x 340 points, its tip at 60, 330
  const k = w / P.W, svg = P.pen.cloneNode(true); svg.removeAttribute("class"); svg.setAttribute("xmlns", "http://www.w3.org/2000/svg"); svg.setAttribute("width", 280 * k); svg.setAttribute("height", 380 * k); svg.setAttribute("viewBox", "-140 -350 280 380"); const pencil = new Image(); pencil.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg)); await pencil.decode();
  const g = canvas(w, h); g.imageSmoothingQuality = "high";
  const picture = (pic, much = 1) => { g.globalAlpha = 1; g.drawImage(paper.canvas, 0, 0); if (much > 0) { g.globalAlpha = much; g.drawImage(pic, 0, 0, w, h); g.globalAlpha = much * dark; g.drawImage(pic, 0, 0, w, h); g.globalAlpha = 1; } };
  const hand = (tip, there) => { if (there <= 0) return; const e = 1 - (1 - there) ** 3; g.save(); g.globalAlpha = Math.min(1, there * 1.6); g.translate((tip[0] / P.R + 46 * (1 - e)) * k, (tip[1] / P.R - 90 * (1 - e)) * k); g.rotate(36 * Math.PI / 180); g.drawImage(pencil, -140 * k, -350 * k, 280 * k, 380 * k); g.restore(); };
  if (still) { picture(P.at(P.end, 1).pic); return { url: g.canvas.toDataURL("image/png"), end: P.end, hand: P.hand }; }
  // the finished drawing comes first for a moment: it is the preview picture of the post, and a video that starts again has no jump
  const full = canvas(P.W * P.R, P.H * P.R); full.drawImage(P.at(P.end, 1).pic, 0, 0); P.clear(); P.begin();
  const send = () => fetch("/f", { method: "POST", body: g.getImageData(0, 0, w, h).data.buffer }), SHOW = .12, FADE = .34, WAIT = .3, dt = 1 / FPS; let n = 0;
  for (let t = 0; t < SHOW + FADE - 1e-6; t += dt) { picture(full.canvas, Math.min(1, Math.max(0, 1 - (t - SHOW) / FADE))); await send(); n++; }
  for (let t = -WAIT; t < P.end + .05; t += dt) { const { pic, tip } = P.at(t, dt); picture(pic); hand(tip, t < P.hand ? Math.min(1, (t + WAIT) / (WAIT * .8)) : 1 - (t - P.hand) / .4); await send(); n++; }
  return { n, end: P.end, hand: P.hand };
}, [SIZE.w, SIZE.h, FPS, !!still, kind == "header" ? .5 : .3]);
if (still) { writeFileSync(out, Buffer.from(r.url.split(",")[1], "base64")); await judge(await b.newPage(), out); } else { sink.end(); await sink.closed2; }
await b.close(); server.close(); console.log(kind, still ? "drawn" : got + " pictures, all drawn after " + r.end.toFixed(1) + " s", err.join("; "));
