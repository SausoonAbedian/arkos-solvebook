import { pencil } from "./pencil.js";
import { Aart, plates, small } from "./art.js";
import { tools } from "./tools.js";
const $ = (s, r = document) => r.querySelector(s);
let zoom = 1;
export const setZoom = (v) => {
  zoom = v;
};
const INK = {
  gray: [43, 46, 52],
  blue: [39, 92, 208],
  orange: [222, 104, 24],
  violet: [112, 67, 208],
  green: [18, 134, 70],
  leaf: [14, 122, 62],
  red: [222, 88, 76],
  sky: [112, 152, 208],
  slate: [84, 102, 94],
  rose: [196, 48, 112],
};
/** The same colors, dark enough for light words on them. */
const DEEP = { blue: [34, 84, 196], orange: [174, 68, 8], violet: [102, 58, 196], slate: [74, 90, 83], rose: [168, 36, 94], green: [14, 112, 58] };
/** A short link to a picture. As a data URL it would be long, and the browser would read all of it again for every element that has it: opening Progress took 0.25 s. */
const link = (c) => {
  const b = atob(c.toDataURL().split(",")[1]);
  const a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return URL.createObjectURL(new Blob([a], { type: "image/png" }));
};
const paint = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d"),
  kept = {};
/** A drawing of W x H points as a picture for the page, made once. under: what lies below the pencil, rub: what an eraser takes out again, both in the same points. R: how fine the grain is. */
const pic = (key, W, H, f, { under, rub, wrap, R = 2, soft } = {}) =>
  (kept[key] ??= (() => {
    const p = pencil(W, H, R, wrap);
    f(p);
    const all = p.all();
    if (!under && !rub && !soft) return link(all);
    const g = paint(W * R, H * R);
    g.scale(R, R);
    g.save();
    under?.(g);
    g.restore();
    g.drawImage(all, 0, 0, W, H);
    if (soft) {
      const q = paint(W * R, H * R);
      q.globalAlpha = soft;
      q.drawImage(g.canvas, 0, 0);
      return link(q.canvas);
    }
    if (rub) {
      g.globalCompositeOperation = "destination-out";
      g.lineCap = g.lineJoin = "round";
      rub(g);
    }
    return link(g.canvas);
  })());

/* ----- two patterns that repeat, as masks: the grain of the paper for words, and pencil lines side by side to shade with any color ----- */
/* least: how much is left where the paper lies deepest, from and over: at which height the pencil catches, and how soon it is whole. Coarse is for words as rough as a heading drawn with the pencil */
const grain = (k = "grain", least = 0.5, from = 0.06, over = 0.34) =>
  (kept[k] ??= (() => {
    const n = 256,
      g = paint(n, n),
      d = g.createImageData(n, n);
    let s = 11;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
      A = Array.from({ length: 16384 }, r),
      B = Array.from({ length: 4096 }, r),
      at = (i, j) => A[(j & 127) * 128 + (i & 127)];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = x >> 1,
          j = y >> 1,
          u = x / 2 - i,
          v = y / 2 - j,
          h =
            0.74 * ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v) +
            0.26 * B[(y >> 2) * 64 + (x >> 2)];
        d.data[(y * n + x) * 4 + 3] = 255 * Math.min(1, Math.max(least, (h - from) / over));
      }
    g.putImageData(d, 0, 0);
    return link(g.canvas);
  })());
const shadeP = (p) => {
    for (let x = 0; x < 480; x += 5) {
      const f = p.rnd();
      p.line([x + 60 * f, 96 - 96 * f], [x + 60 * f + 60, -96 * f], { w: 3.8, d: 0.82, tone: 0.5 + p.some(0.1), off: 0.5, bow: p.some(0.4) });
    }
  },
  shade = () => {
    const p = pencil(480, 96, 2, 1);
    shadeP(p);
    masks.shade = p.all();
    return link(masks.shade);
  };

/* ----- the kit for all pages. As pictures for CSS, in each color: an outline (f), one with a shadow of pencil lines (float), a dense patch (p), a light shade (s) and a full one (d) ----- */
const KIT = {
  gray: [92, 102, 97],
  blue: [39, 92, 208],
  green: [18, 122, 62],
  orange: [206, 96, 22],
  violet: [112, 67, 208],
  gold: [196, 146, 20],
  ink: [43, 46, 52],
  slate: [92, 112, 103],
  mark: [255, 214, 64],
};
const boxP = (x, y, w, h, r) =>
  [
    [0, 180],
    [1, 90],
    [2, 0],
    [3, -90],
  ].flatMap(([i, a]) => {
    const cx = i == 0 || i == 3 ? x + r : x + w - r,
      cy = i < 2 ? y + r : y + h - r;
    return Array.from({ length: 5 }, (_, k) => {
      const t = ((a - k * 22.5) * Math.PI) / 180;
      return [cx + r * Math.cos(t), cy - r * Math.sin(t)];
    });
  });
const frameP = (k, dash) =>
  pic("f" + k + dash, 260, 120, (p) => {
    const ink = KIT[k],
      q = boxP(5, 5, 250, 110, 9),
      all = [...q, q[0]];
    if (dash) {
      for (let i = 0; i < all.length - 1; i++) {
        const [a, b] = [all[i], all[i + 1]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 8) {
          p.line(a, b, { ink, w: 2.4, d: 0.9, tone: 0.6, off: 0.1 });
          continue;
        }
        const n = Math.round(l / 11);
        for (let j = 0; j < n; j++)
          p.line(
            [a[0] + ((b[0] - a[0]) * (j + 0.1)) / n, a[1] + ((b[1] - a[1]) * (j + 0.1)) / n],
            [a[0] + ((b[0] - a[0]) * (j + 0.7)) / n, a[1] + ((b[1] - a[1]) * (j + 0.7)) / n],
            { ink, w: 2.4, d: 0.9, tone: 0.6, off: 0.2 },
          );
      }
      return;
    }
    for (const o of [
      { w: 2, d: 0.75, tone: 0.4, off: 0.5 },
      { w: 2.3, d: 0.95, tone: 0.62, off: 0.2 },
    ])
      p.stroke(all, { ink, ...o, full: 6 });
  });
const floatP = () =>
  pic("float", 260, 200, (p) => {
    const ink = KIT.gray;
    for (let v = 22; v < 184; v += 5.1) p.line([246, v + 9], [252 + p.rnd() * 5, v + p.some(1.2)], { ink, w: 2.4, d: 0.78, tone: 0.4, flick: 1 });
    for (let v = 22; v < 244; v += 5.1) p.line([v, 190 + 4 + p.rnd() * 3], [v + 7, 186], { ink, w: 2.4, d: 0.78, tone: 0.4, flick: 1 });
    const q = boxP(14, 14, 230, 170, 10),
      all = [...q, q[0]];
    for (const o of [
      { w: 2, d: 0.75, tone: 0.4, off: 0.5 },
      { w: 2.3, d: 0.95, tone: 0.62, off: 0.2 },
    ])
      p.stroke(all, { ink, ...o, full: 6 });
  });
const patchP = (k) =>
  pic(
    "p" + k,
    320,
    56,
    (p) => {
      const ink = KIT[k],
        q = boxP(5, 5, 310, 46, 7);
      p.hatch(q, 66, 1.7, { ink, w: 4.6, d: 0.95, tone: 0.62, flick: 0, off: 0.8, over: 1.4 });
      p.hatch(q, 60, 2.3, { ink, w: 3.6, d: 1, tone: 0.8, flick: 0, off: 0.7, over: 1.8 });
      p.hatch(q, 38, 3, { ink, w: 3, d: 0.9, tone: 0.5, flick: 0, off: 0.7 });
    },
    {
      under: (g) => {
        g.filter = "blur(1px)";
        g.globalAlpha = 0.72;
        g.fillStyle = `rgb(${KIT[k]})`;
        g.beginPath();
        g.roundRect(6, 6, 308, 44, 7);
        g.fill();
      },
    },
  );
/** What is pointed at or chosen: shaded lightly, stroke by stroke. No stroke ends where the next one does, and they fade out, so there is no straight edge. fine: for small things, closer and thinner strokes.
     w x h: the size it is meant for, with 10 points around it for the loose ends. A high one is filled like a hand does it, one band of the same short strokes under the other. */
const washP = (k, w, h, soft = 0.21, fine = 1) =>
  pic(
    "w" + k + w + soft,
    w + 20,
    h + 20,
    (p) => {
      const ink = KIT[k],
        lean = 0.52,
        bands = Math.max(1, Math.round(h / 46)),
        H = h / bands;
      for (let n = 0; n < bands; n++)
        for (const [gap, tone, d] of [
          [4.6 * fine, 0.5, 0.8],
          [9 * fine, 0.42, 0.72],
        ])
          for (let x = 6 - H * lean; x < w + 12; x += gap * (0.55 + p.rnd() * 0.9)) {
            const low = 10 + H * (n + 1),
              top = 10 + H * n,
              from = low + (n < bands - 1 ? (p.rnd() - 0.4) * 24 : (p.rnd() - 0.62) * 15 * fine),
              to = top - (n ? (p.rnd() - 0.4) * 24 : (p.rnd() - 0.62) * 15 * fine),
              at = (y) => x + (low - y) * lean,
              clip = (y) => Math.min(from, Math.max(to, y)),
              left = 2 + 5 * (1 - fine) + p.rnd() * 13 * fine,
              right = w + 18 - 5 * (1 - fine) - p.rnd() * 13 * fine,
              y0 = at(from) < left ? clip(low - (left - x) / lean) : from,
              y1 = at(to) > right ? clip(low - (right - x) / lean) : to;
            if (y0 - y1 < 5 || at(y0) > right || at(y1) < left) continue;
            const a = [at(y0), y0],
              b = [at(y1) + p.some(1.5), y1],
              o = { ink, w: (3.6 + p.rnd()) * (0.4 + 0.6 * fine), d: d * (0.75 + p.rnd() * 0.3), tone, off: 0.6, bow: p.some(0.7), flick: 1 };
            p.rnd() < 0.5 ? p.line(a, b, o) : p.line(b, a, o);
          }
    },
    {
      under: (g) => {
        g.filter = "blur(5px)";
        g.globalAlpha = 0.1;
        g.fillStyle = `rgb(${KIT[k]})`;
        g.fillRect(14, 14, w - 8, h - 8);
      },
      soft,
    },
  );
/** The yellow that says "here": a few letters gone over with the yellow pencil, light enough to read what stands under it. */
const markP = () =>
  pic(
    "mark",
    120,
    32,
    (p) => {
      const ink = KIT.mark,
        q = boxP(5, 5, 110, 22, 4);
      p.hatch(q, 64, 2.1, { ink, w: 4.2, d: 0.85, tone: 0.34, flick: 0, off: 0.8, over: 2.2 });
      p.hatch(q, 58, 3.4, { ink: [248, 192, 36], w: 2.6, d: 0.9, tone: 0.42, flick: 0, off: 0.7, over: 2.6 });
    },
    {
      under: (g) => {
        g.filter = "blur(1.500px)";
        g.globalAlpha = 0.3;
        g.fillStyle = `rgb(${KIT.mark})`;
        g.fillRect(6, 6, 108, 20);
      },
    },
  );
/** The pencil lines of shade() in a color. much: how strong all of it is, base: how much color lies between the lines */
const tileP = (k, much, base) =>
    (kept["t" + k + much] ??= (() => {
      const g = paint(960, 192);
      g.fillStyle = `rgb(${KIT[k]})`;
      g.globalAlpha = base;
      g.fillRect(0, 0, 960, 192);
      g.globalAlpha = much;
      g.drawImage(tint(masks.shade, `rgb(${KIT[k]})`), 0, 0);
      return link(g.canvas);
    })()),
  masks = {};
/** A mask that is nearly full, with the lighter lines of paper between the strokes: for bars. */
const denseP = () => {
  const g = paint(960, 192);
  g.globalAlpha = 0.68;
  g.fillRect(0, 0, 960, 192);
  g.globalAlpha = 1;
  g.drawImage(masks.shade, 0, 0);
  return link(g.canvas);
};
/** A box to tick, and the ticked one: shaded in blue, the tick taken out with the eraser. */
const tickP = (on) => {
  const q = boxP(2.5, 2.5, 19, 19, 3),
    all = [...q, q[0]],
    ink = on ? KIT.blue : KIT.gray;
  return pic(
    "tick" + on,
    24,
    24,
    (p) => {
      if (on) {
        p.hatch(q, 62, 1.5, { ink, w: 3.6, d: 1, tone: 0.75, flick: 0 });
        p.hatch(q, 30, 2, { ink, w: 3, d: 1, tone: 0.6, flick: 0 });
      }
      for (const o of [
        { w: 2.2, d: 0.8, tone: 0.5, off: 0.35 },
        { w: 2.6, d: 1, tone: 0.7, off: 0.12 },
      ])
        p.stroke(all, { ink, ...o });
    },
    {
      R: 4,
      ...(on
        ? {
            rub: (g) => {
              g.lineWidth = 2.7;
              g.beginPath();
              g.moveTo(6.6, 12.6);
              g.lineTo(10.4, 16.4);
              g.lineTo(17.6, 7.8);
              g.stroke();
            },
          }
        : {}),
    },
  );
};
const marginP = () =>
  pic("margin", 10, 240, (p) => {
    for (const o of [
      { off: 0.4, tone: 0.36 },
      { off: 0.12, tone: 0.6 },
    ])
      p.line([5, -30], [5, 270], { ink: INK.red, w: 2.3, d: 0.82, ...o });
  });
/** The points along a line of the page, one list for each of its pieces. */
const along = (d) =>
  d.split(/(?=M)/).map((one) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", "path");
    e.setAttribute("d", one);
    const L = e.getTotalLength(),
      n = Math.max(2, Math.ceil(L / 1.2));
    return Array.from({ length: n + 1 }, (_, i) => {
      const u = e.getPointAtLength((L * i) / n);
      return [u.x + 4, u.y + 4];
    });
  });
/** The sign of a tool: a clean line that is seen at any size, and the pencil over it. */
const WIDE = { l: 3, L: 4.4, d: 4, t: 2.4, g: 2.4 },
  toolP = (k) =>
    pic(
      "tool" + k,
      56,
      56,
      (p) => {
        for (const [m, d] of tools[k]) {
          if (m == "x" || m == "d" || m == "g") continue;
          for (const r of along(d)) {
            if (m == "f") p.hatch(r, 58, 4, { w: 2, d: 0.7, tone: 0.3, flick: 0 });
            else if (m == "o") p.hatch(r, 58, 2, { w: 2.4, d: 0.95, tone: 0.5, flick: 0 });
            else p.stroke(r, { w: WIDE[m] * 1.1, d: 0.95, tone: m == "t" ? 0.16 : 0.5, off: 0.2, over: 0.5 });
          }
        }
      },
      {
        R: 3,
        under(g) {
          g.translate(4, 4);
          g.lineCap = g.lineJoin = "round";
          g.textAlign = "center";
          for (const [m, d, x, y, z] of tools[k]) {
            g.globalAlpha = { f: 0.13, t: 0.42, g: 0.55 }[m] ?? 0.86;
            g.setLineDash(m == "d" ? [7, 7.5] : m == "g" ? [4.5, 5] : []);
            if (m == "x") {
              g.font = `600 ${z}px "Playpen Sans"`;
              g.fillText(d, x, y);
              g.lineWidth = 0.9;
              g.strokeText(d, x, y);
            } else if (m == "f" || m == "o") g.fill(new Path2D(d));
            else {
              g.lineWidth = WIDE[m];
              g.stroke(new Path2D(d));
            }
          }
        },
      },
    );
/** An icon: the lines of the usual one, drawn over with the pencil. Used as a mask, so that it takes the color of the words beside it. Every icon gets its rule in the page the first time it is needed. */
const own = document.head.appendChild(document.createElement("style")),
  known = new Set();
/** A button with a sign is colored in by hand when one points at it, all of it, in the color of its sign; sign and words are then as light as the paper. The picture is made when one first points at a button of that color: all of them at once would take too long. */
const fill = (b) => {
  const i = b?.querySelector(".ico[data-i]");
  // the bar at the top, with its tabs, stays as it is
  if (!i || b.dataset.fill || b.disabled || b.closest("#head")) return;
  const c = getComputedStyle(i).color.match(/\d+/g).map(Number),
    n = b.textContent.length % 3;
  // a white sign stands on a button that is filled already
  b.dataset.fill = Math.min(...c) > 225 ? "no" : "yes";
  b.style.setProperty("--fill", `url(${fillP(n, c.slice(0, 3))})`);
};
for (const on of ["pointerover", "focusin"]) addEventListener(on, (e) => fill(e.target.closest?.("button,summary")), true);
const icon = (k, art) => {
  if (known.has(k)) return;
  known.add(k);
  if (tools[k]) return void own.sheet.insertRule(`[data-i="${k}"]{--m:url(${toolP(k)})}`);
  if (small[k]) return void own.sheet.insertRule(`[data-i="${k}"]{--m:url(${sign(k, small[k], undefined, 1.8)})}`);
  const v = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  v.setAttribute("style", "position:absolute;width:0;height:0");
  v.innerHTML = art;
  document.body.append(v);
  const p = pencil(54, 54),
    heavy = /^(x|plus|minus)$/.test(k) ? 10.5 : /^(check|chevron-.*|arrow-.*)$/.test(k) ? 8.4 : 6.4;
  const walk = (n, fill) => {
    for (const e of n.children) {
      const f = e.getAttribute("fill") || fill;
      if (!e.getTotalLength) {
        walk(e, f);
        continue;
      }
      {
        const L = e.getTotalLength();
        if (!L) continue;
        const m = Math.max(2, Math.ceil(L / 0.9)),
          pts = [];
        let part = [];
        for (let i = 0; i <= m; i++) {
          const u = e.getPointAtLength((L * i) / m),
            w = [3 + u.x * 2, 3 + u.y * 2],
            o = part.at(-1);
          if (o && Math.hypot(o[0] - w[0], o[1] - w[1]) > ((2 * L) / m) * 2 + 0.6) {
            pts.push(part);
            part = [];
          }
          part.push(w);
        }
        pts.push(part);
        for (const r of pts) {
          if (L < 0.5 || r.length < 2) {
            p.circle(r[0][0], r[0][1], 1.1, { w: 3.4, d: 1, tone: 0.9 });
            continue;
          }
          if (f && f != "none") p.hatch(r, 60, 2, { w: 3.4, d: 1, tone: 0.8, flick: 0 });
          p.stroke(r, { w: heavy, d: 1, tone: 0.9, off: 0.12, over: 0.5 });
          p.stroke(r, { w: heavy * 0.8, d: 1, tone: 0.85, off: 0.3, over: 0.3 });
        }
      }
    }
  };
  walk(v, "");
  v.remove();
  if (k == "ellipsis")
    for (const x of [13, 27, 41]) {
      const y = 27 + p.some(1.4),
        dot = Array.from({ length: 10 }, (_, i) => {
          const a = (i * Math.PI) / 5,
            r = 4.6 + p.some(0.7);
          return [x + r * Math.cos(a), y + r * Math.sin(a)];
        });
      for (const [deg, gap] of [
        [62, 1.7],
        [28, 2.2],
      ])
        p.hatch(dot, deg + p.some(12), gap, { w: 4.2, d: 1, tone: 0.8, flick: 0, off: 0.5, over: 1.6 });
      p.circle(x, y, 4.4, { w: 3.4, d: 1, tone: 0.7, off: 0.4 });
    } // three dots, scribbled thick
  own.sheet.insertRule(`[data-i="${k}"]{--m:url(${link(p.all())})}`);
};

/* ----- the signs of the three ways to begin, in the square of 64 points they have in buttons.js, with 4 more around it ----- */
/** The corners of a path made of straight lines. */
const corners = (d) => {
  const out = [];
  let x = 0,
    y = 0,
    l;
  for (const [, k, a] of d.matchAll(/([MLHVZhvlz])([^MLHVZhvlz]*)/g)) {
    const n = (a.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (k == "M") l = out[out.push([]) - 1];
    if (k == "z" || k == "Z") continue;
    for (let i = 0; i < n.length;) {
      if (k == "H") x = n[i++];
      else if (k == "V") y = n[i++];
      else if (k == "h") x += n[i++];
      else if (k == "v") y += n[i++];
      else if (k == "l") {
        x += n[i++];
        y += n[i++];
      } else {
        x = n[i++];
        y = n[i++];
      }
      l.push([x, y]);
    }
  }
  return out;
};
/** hard: how hard the pencil is pressed, for a sign that is shown small; full: shaded, or only its lines */
const sign = (k, plates, ink, hard = 1, full = 1) =>
  pic("sign" + k + ink + hard + full, 72, 72, (p) => {
    const all = plates.map(([m, d]) => [m, corners(d).map((r) => r.map(([x, y]) => [x + 4, y + 4]))]),
      cut = all.filter(([m]) => m == "c").flatMap(([, r]) => r),
      big = (r) => Math.max(...r.map((q) => q[0])) - Math.min(...r.map((q) => q[0]));
    let first = true;
    for (const [m, rings] of all) {
      if (m == "c") continue;
      const r = rings[0],
        holes = m == "h" && first && cut.length ? cut : [];
      if (m == "h") first = false;
      if (!full);
      else if (m == "a") p.hatch(r, 58, 3.6, { ink, w: 2.6 * hard, d: 0.72, tone: 0.4, flick: 0 });
      else {
        p.hatch([r, ...holes], 58, 3.4, { ink, w: 7 * hard, d: 0.5, tone: 0.3, flick: 0 });
        p.hatch([r, ...holes], 58, 2.5, { ink, w: 2.8 * hard, d: 0.95, tone: 0.62, flick: 0 });
        if (big(r) < 20) p.hatch(r, -30, 2.8, { ink, w: 2.4, d: 0.9, tone: 0.6 });
      }
      for (const o of [
        { w: 2.2 * hard, d: 0.7, tone: 0.45, over: 2.2, off: 0.7 },
        { w: 3 * hard, d: 1, tone: 0.9, over: 1.2, off: 0.2 },
      ])
        p.shape(r, { ink, ...o });
      for (const h of holes) p.shape(h, { ink, w: 2.2, d: 0.9, tone: 0.6, off: 0.2, bow: 0 });
    }
  });
/** The week: one column for each day, today the darkest. */
const weekOf = (days, ink) => {
  const n = days.some((v) => v > 0),
    most = Math.max(6, ...days);
  return pic("week" + days.join(), 72, 72, (p) => {
    days.forEach((v, i) => {
      const h = !n ? 40 : v ? (v / most) * 51.6 : 2.6,
        x = 5.6 + i * 9.1,
        y = 61,
        r = [
          [x, y],
          [x, y - h],
          [x + 4.4, y - h],
          [x + 6.2, y - h + 1.8],
          [x + 6.2, y],
        ],
        on = i == 6;
      if (n && v) p.hatch(r, 58, on ? 1.9 : 3, { ink, w: on ? 3.2 : 2.6, d: on ? 1 : 0.8, tone: on ? 0.75 : 0.5, flick: 0 });
      p.shape(r, { ink, w: n ? 2.4 : 1.8, d: n ? 0.95 : 0.6, tone: n ? 0.7 : 0.4, over: 0.9, off: 0.3 });
    });
    p.line([2, 62.6], [70, 62.2], { ink, w: 2, d: 0.7, tone: 0.5 });
  });
};

/* ----- the list: how much of a sheet is solved, as a pie shaded in blue; a finished one is all green, with a tick taken out by the eraser ----- */
const pieP = (s, t) => {
  const c = 16,
    r = 12,
    ink = s == t ? INK.leaf : s ? [33, 84, 200] : INK.gray,
    arc = (part) =>
      Array.from({ length: 33 }, (_, i) => {
        const a = ((part * i) / 32 - 0.25) * 2 * Math.PI;
        return [c + r * Math.cos(a), c + r * Math.sin(a)];
      });
  return pic(
    `pie${s}/${t}`,
    32,
    32,
    (p) => {
      if (s) {
        const part = s == t ? arc(1) : [[c, c], ...arc(s / t)];
        p.hatch(part, 58, 1.9, { ink, w: 5.4, d: 0.62, tone: 0.4, flick: 0 });
        p.hatch(part, 58, 1.5, { ink, w: 3.2, d: 1, tone: 0.74, flick: 0 });
        p.hatch(part, 20, 3, { ink, w: 2.6, d: 0.85, tone: 0.42, flick: 0 });
        if (s < t) for (const q of [part[1], part.at(-1)]) p.line([c, c], q, { ink, w: 2.8, d: 1, tone: 0.8 });
      }
      const o = { ink: s == t ? ink : INK.gray },
        much = s ? 1 : 0.62;
      p.circle(c, c, r, { ...o, w: 2.4, d: 0.8, tone: 0.5 * much, off: 0.55 });
      p.circle(c, c, r, { ...o, w: 3, d: 1, tone: 0.86 * much, off: 0.15 });
    },
    s == t
      ? {
          rub: (g) => {
            for (const [a, w] of [
              [0.35, 3.7],
              [0.96, 2.7],
            ]) {
              g.globalAlpha = a;
              g.lineWidth = w;
              g.beginPath();
              g.moveTo(10.4, 16.6);
              g.lineTo(14.4, 20.9);
              g.lineTo(22, 11);
              g.stroke();
            }
          },
        }
      : {},
  );
};
/** A group in the bank: the open folder of "From a file", pressed harder because it is small. One with nothing in it is not shaded. And the arrow of the way to a group, shaded like a circle. */
const folderP = (full) => sign("open", plates.open, INK.orange, 1.8, full ? 1 : 0),
  arrowP = () =>
    pic("arrow", 32, 32, (p) => {
      const r = [
          [7.4, 4.6],
          [13.6, 4.6],
          [25, 16],
          [13.6, 27.4],
          [7.4, 27.4],
          [18.4, 16],
        ],
        ink = INK.gray;
      p.hatch(r, 58, 2, { ink, w: 4.6, d: 0.7, tone: 0.4, flick: 0 });
      p.hatch(r, 58, 1.7, { ink, w: 3, d: 1, tone: 0.6, flick: 0 });
      p.shape(r, { ink, w: 2.6, d: 1, tone: 0.75, off: 0.2, over: 0.3, bow: 0 });
    });
const rule = (ink = INK.sky) =>
  pic("rule" + ink, 1280, 5, (p) => {
    p.line([-90, 2.4], [1370, 2.5], { ink, w: 2.3, d: 0.78, tone: 0.52, full: 30 });
    p.line([-90, 2.6], [1370, 2.4], { ink, w: 1.6, d: 0.6, tone: 0.3, off: 0.4, full: 30 });
  });
const between = () =>
  pic("between", 8, 110, (p) => {
    const ink = INK.slate;
    for (const s of [1, -1]) p.line([4, 55], [4 + p.some(0.6), 55 - s * 51], { ink, w: 2.2, d: 0.8, tone: 0.5, flick: 1 });
  });

/* ----- the hand: the words of the header and the signs of its tabs are no font and no
    icons but strokes of the pencil, each letter written anew, so no two are the same. A new word there needs its letters here ----- */
/** A letter: how wide it is, then its strokes as points. x to the right, y up; small letters are 9 high, capitals 14. The signs are named after their icons. */
const HAND = {
  a: "8.4|7.3,7.4 4.7,9 1.3,6.8 .9,2.8 3.1,.1 5.9,1.9 7.3,5.6|7.4,8.8 7.1,3 7.7,.7 8.9,.5",
  b: "8.4|1.1,14.4 1,7 1.1,.4|1.1,5.2 3.7,8.8 7,7.4 7.6,3.6 5,.1 1.2,1.3",
  c: "7.2|6.8,7.2 4.6,9 1.5,6.9 1,2.8 3.6,0 7,1.5",
  e: "8|1.3,4.8 7.2,5.5 6.7,8.2 4.1,9.1 1.1,6.5 1.1,2.5 3.9,0 7.6,1.7",
  g: "8.6|7.3,7.4 4.7,9 1.3,6.9 .9,3 3.1,.5 5.9,2 7.3,5.6|7.4,8.8 7.3,1 6.7,-3.8 3.7,-5.2 .8,-3.5",
  h: "8.2|1.2,14.4 1,7 1,0|1.1,5 3.7,8.8 6.4,7.8 6.9,4 7,0",
  i: "2.9|1.2,9 1.1,3 1.3,0|1.4,12.4 1.5,13.2",
  k: "7.7|1.2,14.4 1,7 1,0|6.6,8.9 1.3,3.9|2.9,5.4 7.2,.1",
  v: "7.8|.8,8.9 2.2,4.6 3.9,.2|3.9,.2 5.6,4.8 7.3,9.1",
  l: "3.2|1.2,14.4 1,7 1.2,1.6 2.6,.2",
  m: "12|1.1,9 1,0|1.1,5.2 3.3,8.9 5.4,7.8 5.8,4 5.8,0|5.8,5.2 8.1,8.9 10.3,7.8 10.7,4 10.8,0",
  n: "8.2|1.1,9 1,0|1.1,5 3.7,8.8 6.4,7.8 6.9,4 7,0",
  o: "8.8|4.9,9 1.5,7 1,3 3.9,0 7.5,2.4 7.7,6.4 4.9,9.1 3.6,8.7",
  r: "6|1.1,9 1,0|1.1,5 3,8.3 5.7,8.9",
  s: "7.1|6.3,7.7 3.9,9.1 1.4,7.3 3.6,4.9 6.3,2.7 3.9,0 .7,1.4",
  t: "6.3|2.9,12.8 2.7,6 2.9,1.8 4.2,.1 6,.9|.2,8.7 5.9,9.2",
  u: "8.4|1.1,8.8 1.2,3.4 3.3,.1 6,2.1 7.1,5.8|7.2,8.8 7,3 7.5,.7 8.6,.5",
  y: "8|1,8.9 2.5,4.6 4.4,1.3|7.4,9 4.4,.6 2.7,-3.6 .8,-5.2",
  A: "11.4|5.7,14.3 3.2,7.2 .5,0|5.6,14.3 8.2,7.2 10.9,0|2.3,4.9 9.2,5.2",
  C: "10|9.1,11.8 6.5,14.2 2.8,12 1.1,7.2 2.2,2.3 5.7,0 9.3,2.2",
  H: "11.6|1.4,14.1 1.2,7 1.2,0|10.1,14.3 10,7 10.1,0|1.2,7.1 10,7.6",
  M: "14|1.9,14.1 1.4,7 1,0|1.9,14.1 6.7,4.3|6.7,4.3 11.8,14.3|11.8,14.3 12.3,7 12.9,0",
  P: "9.6|1.5,14 1.2,7 1.2,0|1.4,13.8 6.3,14 9,10.7 6.4,7 1.5,6.2",
  S: "10|8.9,12.1 5.7,14.2 1.8,11.5 4.5,7.8 8.8,4.2 5.4,-.1 .8,2.2",
};
/** A smooth line through a few points. */
const smooth = (q) =>
  q.length < 3
    ? q
    : q.slice(1).flatMap((c, i) => {
        const b = q[i],
          a = q[i - 1] || b,
          d = q[i + 2] || c,
          n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2) + 1;
        return Array.from({ length: n }, (_, k) => {
          const t = (k + (i ? 1 : 0)) / (n - 1 + (i ? 1 : 0));
          return [0, 1].map(
            (j) =>
              0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
          );
        });
      });
/** A word in this hand, z points for each unit of a letter: its strokes from its left end on the line, and how wide it is. */
const word = (t, z, { gap = 1.5, space = 6, wild = 1, seed = 5 } = {}) => {
  let x = 0;
  const some = (v) => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * v * wild,
    strokes = [];
  for (const c of t) {
    if (c == " ") {
      x += space;
      continue;
    }
    const [w, ...l] = HAND[c].split("|"),
      up = some(0.35),
      a = some(0.025),
      k = 1 + some(0.035);
    for (const s of l)
      strokes.push(
        smooth(
          s.split(" ").map((q) => {
            const [u, v] = q.split(",").map((n) => +n + some(0.3)),
              Y = (u * a + v) * k + up;
            return [(x + (u - v * a) * k + Y * 0.06) * z, -Y * z];
          }),
        ),
      );
    x += w * k + gap;
  }
  return { w: (x - gap) * z, strokes };
};
/** The signs of the tabs, in a square of 24 points. at: where a point of it lies on the paper. */
const SIGN = {
  home(p, at, o) {
    for (const [a, b] of [
      [
        [0.8, 11.8],
        [12.3, 1.8],
      ],
      [
        [11.7, 1.8],
        [23.2, 11.8],
      ],
      [
        [4.4, 9.4],
        [4.3, 21.8],
      ],
      [
        [3.8, 21.4],
        [20.2, 21.3],
      ],
      [
        [19.6, 21.8],
        [19.7, 9.4],
      ],
    ])
      p.line(at(...a), at(...b), o);
    p.stroke(
      [
        [9.2, 21],
        [9.2, 13.6],
        [14.8, 13.6],
        [14.8, 21],
      ].map((q) => at(...q)),
      o,
    );
  },
  sheets(p, at, o) {
    p.shape(
      [
        [8.2, 1.4],
        [16.6, 1.4],
        [21.9, 6.8],
        [21.9, 17.4],
        [8.2, 17.4],
      ].map((q) => at(...q)),
      o,
    );
    p.stroke(
      [
        [16.5, 1.8],
        [16.5, 6.9],
        [21.6, 6.9],
      ].map((q) => at(...q)),
      o,
    );
    p.stroke(
      [
        [7.6, 5.8],
        [2.8, 5.8],
        [2.8, 22.6],
        [16.2, 22.6],
        [16.2, 18.2],
      ].map((q) => at(...q)),
      o,
    );
    for (const [y, x] of [
      [10.6, 18.6],
      [13.8, 16.4],
    ])
      p.line(at(11.4, y), at(x, y), { ...o, w: o.w * 0.8 });
  },
  bank(p, at, o) {
    const top = [
      [12, 1.6],
      [23, 7.4],
      [12, 13.2],
      [1, 7.4],
    ].map((q) => at(...q));
    p.shape(top, o);
    p.hatch(top, 40, 1.9, { ...o, w: o.w * 0.7, flick: 0 });
    for (const y of [12.4, 17.2])
      p.stroke(
        [
          [1.2, y],
          [12, y + 5.8],
          [22.8, y],
        ].map((q) => at(...q)),
        o,
      );
  },
  curs(p, at, o) {
    for (const s of [1, -1])
      p.stroke(
        [
          [0, 5.8],
          [3.6, 3.4],
          [10.8, 3.2],
          [10.8, 18.4],
          [3.6, 18.6],
          [0, 21],
        ].map(([x, y]) => at(12 + s * x, y)),
        o,
      );
    p.line(at(12, 5.8), at(12, 21), o);
  },
  progress(p, at, o) {
    p.stroke(
      [
        [1.8, 1.4],
        [1.8, 22.2],
        [23, 22.2],
      ].map((q) => at(...q)),
      o,
    );
    for (const [x, y] of [
      [7, 13.4],
      [13.4, 3.4],
      [19.8, 8.6],
    ])
      p.line(at(x, 18), at(x, y), { ...o, w: o.w * 1.35 });
  },
  settings(p, at, o) {
    const r = (a, l) => at(12 + l * Math.cos(a), 12 + l * Math.sin(a));
    p.shape(
      Array.from({ length: 32 }, (_, i) => r(((Math.floor(i / 4) + [-0.27, -0.17, 0.17, 0.27][i % 4]) * Math.PI) / 4, [7.6, 10.9, 10.9, 7.6][i % 4])),
      { ...o, off: 0.12 },
    );
    p.circle(...at(12, 12), 3.4 * (at(1, 0)[0] - at(0, 0)[0]), o);
  },
};
/** What is written or drawn, as [what, how wide the stroke is]: with a pencil, or with an eraser into what is shaded there, a broad pass that only takes a little and two that take the rest. */
const written = (w, x, y) => (p, o) => {
    for (const s of w.strokes)
      p.stroke(
        s.map(([a, b]) => [x + a, y + b]),
        { ...o, off: 0.05 },
      );
  },
  drawn = (k, x, y, z) => (p, o) => SIGN[k](p, (u, v) => [x + u * z, y + v * z], { ...o, off: 0.2, over: 0.3 });
const rubber =
  (W, H, ...marks) =>
  (g) => {
    const p = pencil(W, H);
    for (const [k, tone] of [
      [1.5, 0.16],
      [1, 1],
      [0.8, 1],
    ])
      for (const [f, w] of marks) f(p, { w: w * k, tone, d: 1 });
    g.drawImage(p.all(), 0, 0, W, H);
  };

/* ----- the header: the A and the name in black pencil, and the tabs ----- */
/** The A of Home, small, without its measures, and a little shorter and wider than there: the light comes from the upper left, so its right side and the plates at its sides are dark. */
const crestP = (ink) =>
  pic(
    "crest" + (ink || ""),
    44,
    52,
    (p) => {
      const at = (l) => l.map(([x, y]) => [(x - 200) * 0.235 + 22, (y - 180) * 0.18 + 26]),
        P = [...Aart.matchAll(/points="([^"]+)"/g)].map((m) => at(m[1].split(" ").map((q) => q.split(",").map(Number)))),
        [left, right, under, body, bar, tip] = P;
      const right2 = (from, to) => (x) => Math.max(0.0, Math.min(1, (x - from) / (to - from)));
      for (const r of [left, right, under]) {
        p.hatch(r, 58, 1.15, { ink, w: 4.4, d: 1, tone: 0.75, flick: 0 });
        p.hatch(r, -30, 1.7, { ink, w: 3.4, d: 0.95, tone: 0.55 });
      }
      p.hatch(body, 58, 1.9, { ink, w: 3.6, d: 1, tone: 0.62, fade: right2(19, 31), flick: 0 });
      p.hatch(tip, 58, 1.9, { ink, w: 3.4, d: 1, tone: 0.6, fade: right2(20, 27) });
      p.hatch(bar, 58, 2.1, { ink, w: 3, d: 0.85, tone: 0.45 });
      for (const r of P)
        for (const o of [
          { ink, w: 2.6, d: 0.85, tone: 0.45, off: 0.3, over: 1 },
          { ink, w: 3.5, d: 1, tone: 0.9, off: 0.06, over: 0.35 },
        ])
          p.shape(r, { ...o, bow: 0 });
    },
    { R: 4 },
  );
/** The name: a patch shaded black with the side of the pencil, and the letters taken out of it with an eraser, by hand, so that the desk shows through them. */
const nameP = () => {
  const w = word("Arkos Solvebook", 1.08, { gap: 2.1, space: 5.5, wild: 1.3 }),
    W = Math.round(w.w) + 58,
    H = 40,
    at = (x, y) => [x + (H - y) * 0.445, y],
    patch = [at(6, 8), at(W - 23, 8), at(W - 23, H - 8), at(6, H - 8)];
  return pic(
    "name",
    W,
    H,
    (p) => {
      for (const [gap, w, d, tone, out] of [
        [1.7, 4.6, 0.95, 0.62, 2.4],
        [2.2, 3.6, 1, 0.78, 3.6],
      ])
        for (let x = 2; x < W - 19; x += gap * (0.7 + p.rnd() * 0.6))
          p.line(at(x, H - 5.5 + (p.rnd() - 0.4) * out), at(x + p.some(1.2), 5.5 - (p.rnd() - 0.4) * out), {
            w,
            d,
            tone,
            off: 0.6,
            bow: p.some(0.5),
          }); // no line ends where the next one does
      p.hatch(patch, 38, 3, { w: 3, d: 0.9, tone: 0.5, flick: 0, off: 0.8 });
    },
    {
      under: (g) => {
        g.filter = "blur(2px)";
        g.globalAlpha = 0.55;
        g.fillStyle = "#2b2e34";
        g.beginPath();
        for (const [x, y] of patch) g.lineTo(x, y);
        g.fill();
      }, // pressed that hard, the deep parts of the paper get gray too
      rub: rubber(W, H, [written(w, 27, 27.6), 3.8]),
    },
  );
};
/** What a button is colored in with when one points at it: by hand, pressed hard so that it is full, with the pencil going there and back across it, over the edge here and not up to it there, so that no edge of it is straight. Its middle is stretched to the size of the button, its edges are not. n: which of three, so that buttons side by side are not colored in alike. */
const fillP = (n, ink) => {
  const W = 84,
    H = 84;
  return pic(
    "fill" + n + ink,
    W,
    H,
    (p) => {
      // no two are colored in alike
      for (let i = n * 7; i > 0; i--) p.rnd();
      /** There and back between two edges that are nowhere straight. */
      const scribble = (from, to, step, at, o) => {
        let far = false;
        for (let v = from; v < to;) {
          const run = [];
          for (let n = 0; n < 3 && v < to; n++, far = !far, v += step * (0.6 + p.rnd() * 0.9)) {
            const end = far ? 74 + p.some(5) : 10 + p.some(5);
            // the hand swings, so a way across is a little round
            if (run.length) run.push(at((end + run.at(-1).u) / 2, v - step * 0.4 + p.some(1.6)));
            run.push(Object.assign(at(end, v + p.some(1.2)), { u: end }));
          }
          if (run.length > 1) p.stroke(run, { ...o, ink, off: 0.5, flick: 0, full: 3 });
          // the next one begins where this one ended
          v -= step * 0.5;
          far = !far;
        }
      };
      scribble(10, 76, 2.3, (u, v) => [u, v + (u - 42) * -0.13], { w: 9, d: 1, tone: 0.92 });
      scribble(14, 71, 3, (u, v) => [v + (u - 42) * 0.24, u], { w: 8, d: 1, tone: 0.8 });
    },
    {
      // pressed that hard, the paper between the strokes gets its color too; this lies inside the strokes, so the edge stays theirs
      under: (g) => {
        g.filter = "blur(2.5px)";
        g.globalAlpha = 0.8;
        g.fillStyle = `rgb(${ink})`;
        g.beginPath();
        for (let i = 0; i < 28; i++) {
          const t = (i / 28) * 2 * Math.PI,
            r = 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))),
            x = 42 + 25 * r * Math.cos(t) + 2.6 * Math.sin(i * 12.9 + n),
            y = 42 + 27 * r * Math.sin(t) + 2.6 * Math.sin(i * 7.3 + n);
          g.lineTo(x, y + (x - 42) * -0.13);
        }
        g.fill();
      },
    },
  );
};
/** A tab: no tab at all, only a sign and a word in its color. The open one is underlined, pressed hard; one that is pointed at (swap), lightly. */
const tab = (w, h, name, on, t, swap) => {
  const x = 6,
    y = 6,
    X = x + w,
    Y = y + h,
    ink = INK[name],
    dark = DEEP[name],
    m = y + h / 2,
    sign = drawn(t.sign, x + 13, m - 10, 20 / 24),
    text = written(t.word, x + 41, m + 6);
  return pic(`word${w}x${h}${name}${on}${swap}`, w + 12, h + 12, (p) => {
    for (const tone of [0.75, 0.65]) {
      sign(p, { ink: dark, w: 2.6, d: 1, tone });
      text(p, { ink: dark, w: 3, d: 1, tone });
    }
    for (const [d, tone] of on
      ? [
          [0, 0.6],
          [1.6, 0.8],
          [3, 0.55],
        ]
      : swap
        ? [[1.6, 0.45]]
        : [])
      // prettier-ignore
      p.line([x + 8, Y - 3 + d], [X - 8, Y - 3 + d + p.some(0.5)], { ink, w: 4, d: 0.95, tone, off: 0.6 });
  });
};

/* ----- the desk: a few formulas and figures, faint. Every one of them is true ----- */
const box = (w, u, b, f) => ({ w, u, b, figure: f }),
  low = (q, s, z) => q.up(q.T(s, z * 0.6), -z * 0.2),
  high = (q, s, z) => q.up(q.T(s, z * 0.68), z * 0.42),
  /* the font has no small raised digits */ say = (t) => (q, z) =>
    q.row(
      ...t
        .split(/([²³])/)
        .filter(Boolean)
        .map((s) => (s == "²" ? high(q, "2", z) : s == "³" ? high(q, "3", z) : q.T(s, z))),
    );
const F = {
  tan: (q, z) => q.row(q.T("tan α = ", z), q.over(z, q.T("sin α", z), q.T("cos α", z))),
  root2: (q, z) => q.row(q.root(z, q.T("2", z)), q.T(" ≈ 1.4142", z)),
  slope: (q, z) => q.row(q.over(z, q.T("d", z), q.T("dx", z)), q.T(" sin x = cos x", z)),
  ln: (q, z) => q.row(q.integral(z, q.T("", z * 0.6), q.T("", z * 0.6)), q.over(z, q.T("1", z), q.T("x", z)), q.T(" dx = ln|x| + C", z)),
  exp: (q, z) =>
    q.row(
      q.T("e", z),
      high(q, "x", z),
      q.T(" = ", z),
      q.sum(z, q.T("n = 0", z * 0.55), q.T("∞", z * 0.62)),
      q.over(z, q.row(q.T("x", z), high(q, "n", z)), q.T("n!", z)),
    ),
  gauss: (q, z) => q.row(q.sum(z, q.T("k = 1", z * 0.55), q.T("n", z * 0.62)), q.T("k = ", z), q.over(z, q.T("n(n + 1)", z), q.T("2", z))),
  halves: (q, z) =>
    q.row(q.sum(z, q.T("n = 1", z * 0.55), q.T("∞", z * 0.62)), q.over(z, q.T("1", z), q.row(q.T("2", z), high(q, "n", z))), q.T(" = 1", z)),
  half: (q, z) => q.row(q.T("sin 30° = ", z), q.over(z, q.T("1", z), q.T("2", z))),
  log2: (q, z) => q.row(q.T("log", z), low(q, "2", z), q.T(" 8 = 3", z)),
  times: (q, z) =>
    q.row(
      q.over(z, q.T("a", z), q.T("b", z)),
      q.T(" · ", z),
      q.over(z, q.T("c", z), q.T("d", z)),
      q.T(" = ", z),
      q.over(z, q.T("ac", z), q.T("bd", z)),
    ),
  back: (q, z) => q.row(q.T("e", z), high(q, "ln x", z), q.T(" = x", z)),
  ball: say("S = 4πr²"),
  euler: say("V − E + F = 2"),
  square: say("(a + b)² = a² + 2ab + b²"),
  cosine: say("c² = a² + b² − 2ab cos γ"),
  log: say("log(ab) = log a + log b"),
  fib: say("1, 1, 2, 3, 5, 8, 13"),
  double: say("sin 2α = 2 sin α cos α"),
  disc: say("A = πr²"),
  line: say("y = mx + b"),
  three: say("3² + 4² = 5²"),
  ratio: say("φ² = φ + 1"),
  fact: say("n! = n · (n − 1)!"),
  share: say("a(b + c) = ab + ac"),
  cubes: say("a³ − b³ = (a − b)(a² + ab + b²)"),
  around: say("U = 2πr"),
  polar: say("x = r cos φ"),
  cube: () =>
    box(112, 100, 8, (p, x, y, o) => {
      const s = 66,
        d = 34,
        a = [
          [x + 4, y - 70],
          [x + 4 + s, y - 70],
          [x + 4 + s, y - 4],
          [x + 4, y - 4],
        ],
        b = a.map(([u, v]) => [u + d, v - d + 6]);
      p.shape(a, o);
      for (const [i, j] of [
        [0, 1],
        [1, 2],
      ])
        p.line(b[i], b[j], o);
      for (const i of [0, 1, 2]) p.line(a[i], b[i], o);
      p.dashed(b[2], b[3], o);
      p.dashed(b[3], b[0], o);
      p.dashed(a[3], b[3], o);
    }),
  hexagon: () =>
    box(116, 108, 4, (p, x, y, o) => {
      const c = [x + 58, y - 52],
        h = [0, 1, 2, 3, 4, 5].map((i) => [c[0] + 50 * Math.cos((i * Math.PI) / 3), c[1] + 50 * Math.sin((i * Math.PI) / 3)]);
      p.circle(...c, 50, { ...o, tone: o.tone * 0.7 });
      p.shape(h, o);
      for (const i of [0, 1, 2]) p.dashed(h[i], h[i + 3], o);
    }),
  ellipse: () =>
    box(150, 88, 6, (p, x, y, o) => {
      const c = [x + 75, y - 42],
        m = [c[0] + 30, c[1] - 33];
      p.round(...c, 68, 0, 372, o, 38);
      for (const s of [-1, 1]) {
        p.circle(c[0] + s * 56, c[1], 2, o);
        p.line([c[0] + s * 56, c[1]], m, o);
      }
      p.dashed([c[0] - 68, c[1]], [c[0] + 68, c[1]], o);
    }),
  can: () =>
    box(96, 118, 4, (p, x, y, o) => {
      const c = x + 48,
        r = 36;
      p.round(c, y - 100, r, 0, 372, o, 10);
      p.round(c, y - 14, r, 180, 360, o, 10);
      p.round(c, y - 14, r, 0, 180, { ...o, tone: o.tone * 0.45 }, 10);
      for (const s of [-r, r]) p.line([c + s, y - 100], [c + s, y - 14], o);
      p.dashed([c, y - 100], [c, y - 14], o);
    }),
  pyramid: () =>
    box(128, 112, 6, (p, x, y, o) => {
      const t = [x + 62, y - 104],
        b = [
          [x + 6, y - 26],
          [x + 44, y - 4],
          [x + 120, y - 22],
          [x + 82, y - 44],
        ];
      for (const i of [0, 1, 2]) p.line(b[i], t, o);
      p.dashed(b[3], t, o);
      p.line(b[0], b[1], o);
      p.line(b[1], b[2], o);
      p.dashed(b[2], b[3], o);
      p.dashed(b[3], b[0], o);
    }),
  star: () =>
    box(112, 108, 4, (p, x, y, o) => {
      const c = [x + 56, y - 50],
        h = [0, 2, 4, 1, 3].map((i) => {
          const a = -Math.PI / 2 + i * Math.PI * 0.4;
          return [c[0] + 50 * Math.cos(a), c[1] + 50 * Math.sin(a)];
        });
      p.shape(h, o);
      p.circle(...c, 50, { ...o, tone: o.tone * 0.6 });
    }),
};
/** Thrown onto the desk at random: which ones, where, how they lie and how large. Of a few throws the best one counts:
     free of the others, and not under its neighbor, or they would stand in columns. None lies on another, and none is cut by the page or the window. New each time the app opens, the same as long as it is open. */
const Z = 13.5,
  made = {},
  of = (k) => (made[k] ??= F[k](pencil(1, 1), Z));
function scatter(W, H, from, to, seed) {
  const out = [],
    rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    names = Object.keys(F),
    rest = [];
  rnd();
  for (const [x0, x1] of [
    [0, from],
    [to, W],
  ]) {
    const room = x1 - x0,
      on = [],
      many = Math.round((H - 100) / Math.max(88, Math.min(132, H * 0.094))) * Math.max(1, Math.round(room / 620));
    if (room < 96) continue;
    for (let n = 0; n < many; n++) {
      let best = null;
      for (let i = 0; i < names.length && !best; i++) {
        if (!rest.length)
          rest.push(
            ...names
              .map((k) => [rnd(), k])
              .sort((a, b) => a[0] - b[0])
              .map((q) => q[1]),
          );
        const k = rest.shift(),
          f = of(k),
          s = (f.figure ? 0.5 : 1) * (0.86 + rnd() * 0.32); // all of them come before one comes again
        for (let t = 0; t < 7; t++) {
          const deg = (rnd() - 0.5) * 26,
            u = rnd(),
            v = rnd(),
            a = (Math.abs(deg) * Math.PI) / 180,
            w = (f.w * Math.cos(a) + (f.u + f.b) * Math.sin(a)) * s + 10,
            h = (f.w * Math.sin(a) + (f.u + f.b) * Math.cos(a)) * s + 10;
          if (w > room - 16) break;
          const x = x0 + 8 + w / 2 + u * (room - 16 - w),
            y = 72 + h / 2 + v * (H - 86 - h),
            free = on.length ? Math.min(...on.map((o) => Math.max(Math.abs(o.x - x) - (o.w + w) / 2, Math.abs(o.y - y) - (o.h + h) / 2))) : 1e4;
          if (free <= 8) continue;
          const next = on.reduce((a, o) => (!a || Math.abs(o.y - y) < Math.abs(a.y - y) ? o : a), null),
            good = Math.min(free, 90) + (next ? Math.min(80, Math.abs(next.x - x)) * 0.8 : 0);
          if (!best || good > best.good) best = { k, x, y, w, h, deg, s, good };
        }
        if (!best) rest.push(k);
      }
      if (best) on.push(best);
    }
    out.push(...on);
  }
  return out;
}
const dice = 1 + Math.floor(Math.random() * 1e9);
function onDesk(g, W, H, from, to) {
  for (const { k, x, y, deg, s } of (scatter.last = scatter(W, H, from, to, dice))) {
    const f = of(k),
      w = Math.ceil(f.w) + 40,
      t = Math.ceil(f.u + f.b) + 50,
      p = pencil(w, t);
    if (f.figure) f.figure(p, 20, 25 + f.u, { w: 4, d: 1, tone: 0.7 });
    else p.write(f, 20, 25 + f.u, { d: 1, tone: 1 });
    g.save();
    g.globalAlpha = 0.29;
    g.translate(x, y);
    g.rotate((deg * Math.PI) / 180);
    g.scale(s, s);
    g.drawImage(tint(p.all(), "#2f5a45"), -20 - f.w / 2, -25 - (f.u + f.b) / 2, w, t);
    g.restore();
  }
}
/** The same drawing in one color. */
const tint = (c, color) => {
  const g = paint(c.width, c.height);
  g.drawImage(c, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return g.canvas;
};

/* ----- a page lies on the desk: its outline, a shadow of pencil lines, four holes, and on most of them the margin line. hole: how far their middle is from the edge; where there is a margin line, halfway to it. end: where it ends, if that is to be seen ----- */
function page(g, { x, y, w, end, line, hole = 25 }, H, all) {
  const tall = end || all;
  const piece = (x, y, w, h, f) => {
      const p = pencil(w, h);
      f(p);
      g.drawImage(p.all(), x, y, w, h);
    },
    h = tall - y,
    gray = { ink: INK.gray };
  piece(x + w - 2, y + 16, 20, h, (p) => {
    for (let v = 4; v < h - (end ? 30 : 0); v += 5.2)
      p.line([1, v + 11], [9 + p.rnd() * 5, v + p.some(1.5)], { ink: INK.slate, w: 2.6, d: 0.8, tone: 0.4, flick: 1 });
  });
  g.fillStyle = "#fff";
  g.beginPath();
  g.roundRect(x, y, w, end ? h : h + 40, end ? 14 : [14, 14, 0, 0]);
  g.fill();
  const arc = (cx, a) =>
      Array.from({ length: 5 }, (_, i) => {
        const t = ((a - i * 22.5) * Math.PI) / 180;
        return [cx + 14 * Math.cos(t), 20 - 14 * Math.sin(t)];
      }),
    top = { ...gray, w: 2.2, d: 0.86, tone: 0.52, full: 24 };
  piece(x - 6, y - 6, w + 12, 30, (p) => {
    for (const o of [{ off: 0.8, tone: 0.34 }, { off: 0.2 }]) {
      p.line([18, 6], [w - 6, 6], { ...top, ...o });
      p.stroke([[6, 31], ...arc(20, 180), [26, 6]], { ...top, ...o });
      p.stroke([[w - 14, 6], ...arc(w - 8, 90), [w + 6, 31]], { ...top, ...o });
    }
  });
  for (const s of [0, 1])
    piece(x - 6 + s * w, y + 20, 12, end ? h - 34 : h, (p) => {
      for (const o of [{ off: 0.8, tone: 0.34 }, { off: 0.2 }]) p.line([6, -30], [6, h + 60], { ...top, ...o });
    });
  if (end)
    piece(x - 6, end - 20, w + 12, 28, (p) => {
      const low = (cx, a) =>
        Array.from({ length: 5 }, (_, i) => {
          const t = ((a + i * 22.5) * Math.PI) / 180;
          return [cx + 14 * Math.cos(t), 6 - 14 * Math.sin(t)];
        });
      for (const o of [{ off: 0.8, tone: 0.34 }, { off: 0.2 }]) {
        p.line([18, 20], [w - 6, 20], { ...top, ...o });
        p.stroke([[6, -4], ...low(20, 180), [26, 20]], { ...top, ...o });
        p.stroke([[w - 14, 20], ...low(w - 8, 270), [w + 6, -4]], { ...top, ...o });
      }
    });
  if (line)
    piece(x + line - 5, y + 1, 10, h, (p) => {
      for (const o of [
        { off: 0.5, tone: 0.36 },
        { off: 0.15, tone: 0.6 },
      ])
        p.line([4.8, 1], [4.8, h + 60], { ink: INK.red, w: 2.3, d: 0.82, full: 20, ...o });
    });
  // the small page beside an open step has none
  if (hole == null) return;
  const O = 10.5;
  page.holes.push(...[0.13, 0.38, 0.63, 0.88].map((v) => [x + hole, Math.round(y + v * ((end || H) - y)), O]));
  for (const [cx, cy] of page.holes.slice(-4))
    piece(cx - 16, cy - 16, 32, 32, (p) => {
      p.hatch(
        Array.from({ length: 16 }, (_, i) => [16 + (O - 0.3) * Math.cos((i * Math.PI) / 8), 16 + (O - 0.3) * Math.sin((i * Math.PI) / 8)]),
        58,
        2.4,
        { ink: INK.slate, w: 2.5, d: 0.85, tone: 0.5, flick: 0 },
      );
      p.round(16, 16, O, 60, 240, { ...gray, w: 3.2, d: 0.95, tone: 0.6 });
      p.circle(16, 16, O, { ...gray, w: 2.2, d: 0.85, tone: 0.5 });
    });
}

/** Two canvases under everything: the desk with its formulas, and the pages. The papers stand in the middle, so while the window is being resized they go along with it, and they are
     drawn again when it stands still. On a sheet no formulas lie on the desk: nothing there takes the eye from the work. */
let was = "",
  still = 0;
/** On a sheet the margin line belongs to what is written: 51 points into it. */
const half = (r) => {
  const p = $(".work .paper"),
    x = p.getBoundingClientRect().left / zoom + parseFloat(getComputedStyle(p).paddingLeft) + 51;
  return { ...r, hole: (x - r.x) / 2 };
};
const PAPERS = [
  [":is(.homep,.pagep)", (r) => ({ ...r, line: 75, hole: 37.5 }), 1],
  // the tools of the designer: the back of a smaller page, so its holes and its margin line are at the right
  [".sheetp.nolist .dock", (r) => ({ ...r, line: r.w - 44, hole: r.w - 22 }), 1],
  [".sheetp.nolist .work", half, 1],
  [":is(.drawing,.solving) .ai", (r) => ({ ...r, hole: null }), 1],
  [".onep", (r) => r, 1],
  [".sheetp:not(.nolist) .probs .op>.in", (r) => ({ ...r, end: r.y + r.h, hole: r.w - 22 })],
  [".sheetp:not(.nolist) .work .op>.in", (r) => half({ ...r, end: r.y + r.h })],
];
function lay() {
  clearTimeout(still);
  const z = zoom,
    W = innerWidth / z,
    H = innerHeight / z,
    k = Math.max(1, Math.min(2, devicePixelRatio * z)),
    papers = [];
  // from the first paper to the last one no formula lies
  let desk = 0;
  for (const [q, f, d] of PAPERS) {
    const n = $(q);
    if (!n) continue;
    const v = n.getBoundingClientRect(),
      r = f({ x: Math.round(v.left / z), y: Math.round(v.top / z), w: Math.round(v.width / z), h: Math.round(v.height / z) });
    papers.push(r);
    if (d) desk = [desk ? desk[0] : r.x, r.x + r.w];
  }
  if (!papers.length) return;
  if (!$("#desk"))
    document.body.insertAdjacentHTML("afterbegin", '<canvas id="desk" class="lies"></canvas><canvas id="ground" class="lies"></canvas>');
  const now = JSON.stringify([W, H, k, papers]);
  if (now == was) return;
  was = now;
  const tall = H + 260;
  for (const [id, key, f] of [
    ["#desk", [W, H, k, desk].join(), (g) => desk && onDesk(g, W, H, ...desk)],
    [
      "#ground",
      now,
      (g) => {
        page.holes = [];
        papers.forEach((r) => page(g, r, H, tall));
      },
    ],
  ]) {
    const c = $(id);
    if (c.dataset.k == key) continue;
    c.dataset.k = key;
    c.width = Math.round(W * k);
    c.height = Math.round(tall * k);
    c.style.width = W + "px";
    c.style.height = tall + "px";
    const g = c.getContext("2d");
    g.scale(k, k);
    g.imageSmoothingQuality = "high";
    f(g);
  }
}

const TABS = { home: "green", sheets: "blue", bank: "orange", curs: "rose", progress: "violet", settings: "slate" },
  WAYS = { new: ["sheet", "blue"], bank: ["bank", "orange"], progress: ["week", "violet"] };
/** The kit goes into the page once, as --pz-...: only what handmade.css uses. What every page needs comes before the first picture of the app; the shadings for what is pointed at (SOON) are drawn
     one after the other when the page stands, so that the app opens quickly. ready: when all of it is there. */
const strip =
    (k, w, ink, l, h = 240) =>
    () =>
      pic(k, w, h, (p) => {
        for (const o of l) p.line([w / 2, -30], [w / 2, h + 30], { ink, ...o });
      }),
  each = (l, f) => Object.fromEntries(l.map((k) => [k, () => f(k.slice(2), k)]));
const FIRST = {
  grain: () => grain(),
  coarse: () => grain("coarse", 0.24, 0.2, 0.24),
  shade,
  rule: () => rule(),
  rule2: () => rule([96, 104, 112]),
  between,
  margin: marginP,
  float: floatP,
  line: strip("line", 8, KIT.gray, [
    { w: 2, d: 0.8, off: 0.4, tone: 0.3 },
    { w: 2, d: 0.8, off: 0.12, tone: 0.42 },
  ]),
  dense: denseP,
  bar: strip("bar", 8, KIT.blue, [
    { w: 3.4, d: 1, tone: 0.6, off: 0.3 },
    { w: 3.4, d: 1, tone: 0.6, off: 0.3 },
  ]),
  tick0: () => tickP(0),
  tick1: () => tickP(1),
  dash: () => frameP("slate", "-"),
  mark: markP,
  ...each(["f-gray", "f-green", "f-blue", "f-gold", "f-orange"], (k) => frameP(k, "")),
  ...each(["s-green", "s-orange", "s-blue", "s-gold"], (k) => tileP(k, 0.2, 0.03)),
  ...each(["p-green"], patchP),
  ...each(["m-blue", "t-blue"], (k, n) => (n[0] == "m" ? washP(k, 200, 42) : washP(k, 38, 36))),
  ...each(["c-blue", "c-green"], (k) => washP(k, 96, 28, 0.4, 0.5)),
};
const SOON = {
  ...each(["b-blue", "b-orange", "b-violet", "b-green"], (k) => washP(k, 266, 142)),
  ...each(["w-blue", "w-orange"], (k) => washP(k, 900, 46)),
  ...each(["n-blue", "n-green"], (k) => washP(k, 97, 28, 0.2, 0.5)),
  ...each(["x-blue"], (k) => washP(k, 28, 26, 0.75, 0.55)),
  ...each(["i-blue"], (k) => washP(k, 84, 74, 0.2, 0.5)),
  ...each(["a-blue", "a-green", "a-orange"], (k) => washP(k, 300, 72)),
  ...each(["m-gray"], (k) => washP(k, 200, 42)),
  ...each(["t-gray"], (k) => washP(k, 38, 36)),
  ...each(["p-blue"], patchP),
  "dash-orange": () => frameP("orange", "-"),
  thumb: () =>
    pic("thumb", 12, 120, (p) => {
      for (const o of [
        { off: 0.5, tone: 0.4 },
        { off: 0.2, tone: 0.62 },
      ])
        p.line([6, 5], [6, 115], { ink: KIT.slate, w: 3.4, d: 0.95, bow: 0.5, full: 8, ...o });
    }),
};
let ready;
const put = (l) => {
  for (const [k, v] of l) document.documentElement.style.setProperty("--pz-" + k, `url(${v})`);
};
function kit() {
  ready ??=
    (put(Object.entries(FIRST).map(([k, f]) => [k, f()])),
    (async () => {
      const l = [];
      for (const [k, f] of Object.entries(SOON)) {
        await new Promise((r) => setTimeout(r, 8));
        l.push([k, f()]);
      }
      put(l);
    })());
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16)),
  image = (v, s) => `<image href="${v}" x="-4" y="-4" width="${s}" height="${s}"/>`;

export const later = (f) => {
  clearTimeout(still);
  still = setTimeout(f, 130);
};
export const whenReady = () => ready;
export const headingPic = (t) => {
  if (![...t].every((c) => c == " " || HAND[c])) return null;
  const w = word(t, 1.5, { gap: 1.7, wild: 1.2 }),
    W = Math.ceil(w.w) + 16;
  return {
    w: W,
    src: pic("h1" + t, W, 44, (p) => {
      for (const tone of [0.75, 0.6]) written(w, 6, 30)(p, { ink: INK.gray, w: 3.6, d: 1, tone });
    }),
  };
};
export const tabPic = (k, t, on, swap) => {
  const w = word(t, 0.86),
    W = Math.round(w.w) + 55;
  return { w: W, src: tab(W, 38, TABS[k], on, { sign: k, word: w }, swap) };
};
export const waySign = (k, days) => {
  const [s, ink] = WAYS[k];
  return { ink, src: s == "week" ? weekOf(days, INK[ink]) : sign(s, plates[s], INK[ink]) };
};
export const signPic = (k, ink) => sign(k, plates[k], KIT[ink]);
export { INK, kit, lay, icon, crestP, nameP, pieP, folderP, arrowP };
