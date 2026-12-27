import { pencil } from "./pencil.js";
/* ===== Home in the light look: the A of the crest, sketched with a pencil and measured, with formulas and figures around it =====
   It stands where the dark look has the processor and answers to the same calls. It is drawn stroke by stroke
   (pencil.js) while the app opens; no pencil or hand is seen. */
export const Sketch = (() => {
  const W = 1100,
    H = 522,
    R = 2,
    E = 80; // the scene in points at full size, with the A in the middle of W and E more at the right; it is drawn twice as large
  const el = document.createElement("section");
  el.id = "hero";
  el.setAttribute("aria-label", "Arkos");
  el.innerHTML = `<div class="skw"><canvas></canvas></div>`;
  const view = el.querySelector("canvas"),
    paper = pencil(W + E, H, R),
    {
      rnd,
      some,
      strokes,
      stroke,
      line,
      round,
      circle,
      dashed,
      shape,
      arrow,
      hatch,
      T,
      sign,
      up,
      row,
      over,
      root,
      integral,
      sum,
      below,
      write,
      wipe,
    } = paper;

  /* ----- the A, in the units of the crest: 1.6 points each ----- */
  const U = 1.6,
    C = ([x, y]) => [(x - 200) * U + W / 2, (y - 190) * U + 256],
    PL = (...a) => a.map(C),
    L = (a, b, o) => line(C(a), C(b), o);
  const P = {
      body: PL(
        [200, 97],
        [224.01, 117.5],
        [237.38, 158],
        [225.34, 170],
        [264.28, 288],
        [247.28, 288],
        [200, 144.73],
        [152.72, 288],
        [135.72, 288],
        [174.66, 170],
        [162.62, 158],
        [175.99, 117.5],
      ),
      bar: PL([181.14, 214], [176.85, 227], [223.15, 227], [218.86, 214]),
      under: PL([175.2, 232], [174.04, 235.5], [225.96, 235.5], [224.8, 232]),
      tip: PL([200, 92], [177.8, 112], [191, 72], [209, 72], [222.2, 112]),
      left: PL([158.99, 169], [168.02, 178], [137, 272], [125, 272]),
      right: PL([241.01, 169], [231.98, 178], [263, 272], [275, 272]),
    },
    plates = ["tip", "body", "bar", "left", "right"];
  /** The A is drawn with a soft, dark pencil (2B). */
  function letter() {
    // 1: thin lines to build it on, longer than needed, as with a ruler
    const thin = { w: 1.6, d: 0.66, tone: 0.4, part: 1 },
      up = (y, s) => 200 + s * (64.28 - (288 - y) * 0.33);
    for (const [a, b] of [
      [50, 143],
      [148, 186],
      [205, 306],
    ])
      L([200, a], [200, b], thin);
    L([82, 288], [312, 288], thin);
    for (const s of [-1, 1]) L([up(304, s), 304], [up(56, s), 56], thin);
    L([150, 214], [250, 214], thin);
    L([150, 227], [250, 227], thin);
    // 2 and 3: the outlines, twice, the second time dark
    for (const k of plates) shape(P[k], { w: 2.6, d: 0.8, tone: 0.55, over: 5, off: 1.1, part: 2 });
    for (const k of plates) shape(P[k], { w: 4.4, d: 1, tone: 0.9, over: 2.2, off: 0.4, part: 3 });
    // 4: the shadow. The light comes from the upper left
    const X = (x) => (x - W / 2) / U + 200,
      Y = (y) => (y - 256) / U + 190,
      by = (f) => (x, y) => f(X(x), Y(y)),
      deep = by((x, y) => Math.max(0.16, 0.12 + ((x - 196) / 64) * 0.62 + ((y - 150) / 138) * 0.42)),
      h = (k, deg, gap, o) => hatch(P[k], deg, gap * U, { part: 4, tone: 0.8, ...o });
    for (const k of ["left", "right"]) h(k, 58, 2.6, { d: 0.4, w: 9, flick: 0 });
    h("body", 58, 3, { d: 0.42, w: 11, flick: 0, fade: deep });
    h("tip", 58, 3, { d: 0.3, w: 9, flick: 0, fade: by((x) => Math.max(0, (x - 192) / 26)) }); // soft tone below the lines
    for (const k of ["left", "right"]) {
      h(k, 58, 1.9, { d: 0.85, w: 2.7 });
      h(k, -28, 2.6, { d: 0.55, w: 2.3 });
    }
    h("under", 0, 1.1, { d: 0.85, w: 2.4, flick: 0 });
    h("body", 58, 3.3, { d: 0.95, fade: deep });
    h("body", 72, 4, { d: 0.8, fade: by((x, y) => Math.max(0, ((x - 204) / 60) * 0.8 + ((y - 215) / 73) * 0.35)) });
    h("tip", 58, 3, { d: 0.85, fade: by((x) => Math.max(0.12, (x - 190) / 26)) });
    h("bar", 58, 3.2, { d: 0.7, fade: by((x) => Math.max(0.2, (x - 176) / 46)) });
    for (let i = 0; i < 11; i++) {
      const x = 134 + rnd() * 56;
      L([x, 290 + i * 0.8], [Math.min(284, x + 56 + rnd() * 66), 290 + i * 0.8 + some(0.7)], {
        w: 2.4,
        d: 0.6 - 0.035 * i,
        bow: some(0.6),
        flick: 1,
        part: 4,
      });
    }
  }
  /** Everything around the A is written with a hard, light pencil (2H), so that the A stands out. */
  const faint = (p, x, y, k) => write(p, x, y, { tone: 0.5, d: 0.92, ...k });
  /** Its measures, true to the drawing: one unit is a millimeter. The legs lean by atan 0.33, so they open by 36.5 degrees and stand at 71.7. */
  function measures() {
    const o = { part: 5, w: 1.7, d: 0.88, tone: 0.3 },
      thin = { ...o, w: 1.4, d: 0.74, tone: 0.27 },
      deg = 36.52,
      foot = 90 - deg / 2,
      say = (s, x, y, z = 17, k = {}) => {
        const p = T(s, z),
          [a, b] = C([x, y]);
        faint(p, a - p.w / 2, b, { part: 5, ...k });
      },
      arc = (x, y, r, a, b, k = o) => round(...C([x, y]), r * U, a, b, k);
    const ends = (a, b) => {
      const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (const [p, r] of [
        [a, t],
        [b, t + Math.PI],
      ])
        for (const s of [0.34, -0.34]) L(p, [p[0] + 6 * Math.cos(r + s), p[1] + 6 * Math.sin(r + s)], o);
    };
    /* a line with arrows at both ends, open in the middle for its number */
    const span = (a, b, gap) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      L(a, at(0.5 - gap / l / 2), o);
      L(at(0.5 + gap / l / 2), b, o);
      ends(a, b);
    };
    // the angle between the legs, and the two at the feet, equal and so with the same double arc
    arc(200, 144.73, 33, 270 - deg / 2, 270 + deg / 2);
    say(deg.toFixed(1) + "°", 201, 200, 14.5);
    for (const s of [0, 1]) {
      const x = s ? 247.28 : 152.72,
        a = s ? 180 - foot : 0,
        b = s ? 180 : foot;
      arc(x, 288, 19, a, b);
      arc(x, 288, 22, a, b);
    }
    say(foot.toFixed(1) + "°", 184.5, 277, 15);
    L([200, 281], [207, 281], o);
    L([207, 281], [207, 288], o); // the middle line stands at a right angle
    // the height at the left; at the right what the bar makes of it; the width below
    L([188, 72], [84, 72], thin);
    span([90, 72], [90, 288], 46);
    {
      const [x, y] = C([90, 180]),
        p = T("21.6 cm", 18);
      faint(p, x + 6, y + p.w / 2, { deg: -90, part: 5 });
    }
    L([212, 72], [314, 72], thin);
    L([256, 214], [314, 214], thin);
    span([308, 72], [308, 214], 18);
    span([308, 214], [308, 288], 16);
    say("14.2", 308, 146.5);
    say("7.4", 308, 254.5);
    L([125, 276], [125, 319], thin);
    L([275, 276], [275, 319], thin);
    span([125, 314], [275, 314], 34);
    say("15 cm", 200, 317.5, 18);
    // the tip from outside
    L([191, 69], [191, 55], thin);
    L([209, 69], [209, 55], thin);
    for (const s of [-1, 1]) {
      const x = 200 + s * 9;
      L([x + s * 20, 59], [x, 59], o);
      for (const v of [0.34, -0.34]) L([x, 59], [x + s * 6 * Math.cos(v), 59 + 6 * Math.sin(v)], o);
    }
    say("1.8", 242, 62.5, 16);
  }

  /* ----- around the A: what one scribbles beside a drawing, small and well away from it: nothing between 320 and 780 ----- */
  function around() {
    const o = { part: 6, w: 1.8, d: 0.9, tone: 0.31 },
      thin = { ...o, w: 1.4, d: 0.74 },
      bold = { ...o, w: 2 },
      t = (s, x, y, z = 15, k = {}) => faint(T(s, z), x, y, k);
    // left of the A
    let z = 20;
    faint(
      row(
        integral(z, T("0", z * 0.6), T("∞", z * 0.62)),
        T("e", z),
        up(T("−x²", z * 0.62), z * 0.44),
        T(" dx = ", z),
        over(z, root(z, T("π", z)), T("2", z)),
      ),
      84,
      80,
      { deg: -5 },
    );
    const A = [66, 234],
      B = [190, 226],
      K = [116, 144],
      f = ((K[0] - A[0]) * (B[0] - A[0]) + (K[1] - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2),
      N = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];
    shape([A, B, K], { ...bold, over: 2 });
    dashed(K, N, thin);
    shape([N, [N[0] + 8, N[1] - 0.5], [N[0] + 7.5, N[1] - 8.5], [N[0] - 0.5, N[1] - 8]], thin);
    round(...A, 21, 4, 60, thin);
    round(...B, 19, 133, 176, thin);
    round(...B, 22.5, 133, 176, thin);
    t("A", 47, 246, 14);
    t("B", 197, 238, 14);
    t("C", 111, 137, 14);
    t("h", 122, 196, 13);
    t("a² + b² = c²", 206, 138, 18, { deg: 4 });
    t("π ≈ 3.1416", 232, 204, 16, { deg: 3 });
    arrow([40, 384], [182, 384], o);
    arrow([104, 396], [104, 280], o);
    stroke(
      Array.from({ length: 41 }, (_, i) => {
        const v = ((i - 20) / 20) * 1.88;
        return [104 + v * 28, 384 - v * v * 26.5];
      }),
      { ...bold, tone: 0.36 },
    );
    line([104 + 0.42 * 28, 384 + 0.16 * 26.5], [104 + 1.85 * 28, 384 - 2.7 * 26.5], thin);
    for (const v of [-2, -1, 1, 2]) line([104 + v * 28, 381], [104 + v * 28, 387], thin);
    circle(132, 357.5, 2, { ...o, d: 1 });
    t("y = x²", 160, 298, 15);
    z = 19;
    faint(
      row(sum(z, T("n = 1", z * 0.55), T("∞", z * 0.62)), over(z, T("1", z), T("n²", z)), T(" = ", z), over(z, T("π²", z), T("6", z))),
      208,
      356,
      { deg: -3 },
    );
    z = 21;
    faint(row(T("e", z), up(T("iπ", z * 0.62), z * 0.44), T(" + 1 = 0", z)), 46, 464, { deg: 4 });
    z = 18;
    faint(row(T("φ = ", z), over(z, row(T("1 + ", z), root(z, T("5", z))), T("2", z))), 204, 458, { deg: -4 });
    // right of it
    z = 19;
    faint(row(T("x = ", z), over(z, row(T("−b ± ", z), root(z, T("b² − 4ac", z))), T("2a", z))), 840, 86, { deg: 4 });
    const c1 = [1090, 158],
      r1 = 40,
      p1 = [c1[0] + r1 * Math.cos(0.7), c1[1] - r1 * Math.sin(0.7)],
      tg = [Math.sin(0.7), Math.cos(0.7)];
    circle(...c1, r1, bold);
    line(c1, p1, o);
    line([p1[0] - tg[0] * 36, p1[1] - tg[1] * 36], [p1[0] + tg[0] * 40, p1[1] + tg[1] * 40], o);
    circle(...c1, 1.8, { ...o, d: 1 });
    line([c1[0] - r1, c1[1]], [c1[0] + r1, c1[1]], thin);
    round(...c1, 12, 0, 40, thin);
    t("r", 1100, 141, 14);
    t("O", 1077, 174, 13);
    t("sin²α + cos²α = 1", 806, 196, 17, { deg: -3 });
    t("i² = −1", 1074, 268, 18, { deg: -4 });
    arrow([826, 298], [1000, 298], o);
    arrow([840, 330], [840, 260], o);
    stroke(
      Array.from({ length: 61 }, (_, i) => [840 + i * 2.45, 298 - 22 * Math.sin((i / 60) * Math.PI * 3)]),
      { ...bold, tone: 0.36 },
    );
    for (let i = 1; i < 4; i++) line([840 + i * 49, 295], [840 + i * 49, 301], thin);
    t("y = sin x", 902, 264, 15, { deg: 2 });
    z = 18;
    faint(
      row(
        below(z, T("lim", z), T("n→∞".replace("→", "-›"), z * 0.55)),
        T("(1 + ", z),
        over(z, T("1", z * 0.9), T("n", z * 0.9)),
        T(")", z),
        up(T("n", z * 0.62), z * 0.5),
        T(" = e", z),
      ),
      984,
      364,
      { deg: 3 },
    );
    {
      const x = 836,
        y = 462,
        r = 33,
        h = 78;
      round(x, y, r, 180, 360, o, 9);
      for (let a = 6; a < 180; a += 22) round(x, y, r, a, a + 12, thin, 9);
      line([x - r, y], [x, y - h], bold);
      line([x + r, y], [x, y - h], bold);
      dashed([x, y - h], [x, y], thin);
      dashed([x, y], [x + r, y], thin);
      hatch(
        [
          [x, y - h],
          [x + r, y],
          [x + 10, y + 8],
        ],
        70,
        4,
        { ...o, d: 0.6 },
      );
      t("h", x - 15, y - 30, 13);
      t("r", x + 12, y + 24, 13);
    }
    z = 17;
    faint(row(T("V = ", z), over(z * 0.8, T("1", z * 0.72), T("3", z * 0.72)), T(" πr²h", z)), 916, 470, { deg: -2 });
    let [x, y, w, h] = [1048, 418, 96, 59.3];
    shape(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      o,
    );
    for (let k = 0; k < 7; k++) {
      const q = k % 2 ? w : h,
        m = k % 4;
      if (m == 0) {
        round(x + q, y + q, q, 180, 90, bold);
        x += q;
        w -= q;
        line([x, y], [x, y + h], thin);
      } else if (m == 1) {
        round(x, y + q, q, 90, 0, bold);
        y += q;
        h -= q;
        line([x, y], [x + w, y], thin);
      } else if (m == 2) {
        round(x + w - q, y, q, 0, -90, bold);
        w -= q;
        line([x + w, y], [x + w, y + h], thin);
      } else {
        round(x + w, y + h - q, q, -90, -180, bold);
        h -= q;
        line([x, y + h], [x + w, y + h], thin);
      }
    }
  }
  /* ----- when each stroke is drawn: the pencil finds the form, draws it dark and shades it; the measures and the formulas come by themselves ----- */
  const TIME = [0, 0.35, 0.35, 0.65, 0.75],
    HAND = TIME.reduce((a, b) => a + b);
  let END = 0,
    now = 0,
    last = 0,
    runs = false,
    wait = 0,
    then = null,
    begun = false;
  const plan = () => {
    if (strokes.length) return;
    wipe();
    letter();
    measures();
    around();
    const long = TIME.map((_, p) => strokes.filter((s) => s.part == p).reduce((a, s) => a + s.l, 0));
    let t = 0;
    const inner = strokes.filter((s) => s.part == 5);
    for (const s of strokes) {
      s.done = 0;
      if (s.part < 5) {
        s.t = t;
        s.dur = (s.l / long[s.part]) * TIME[s.part];
        t += s.dur;
      }
    }
    inner.forEach((s, i) => {
      s.t = 0.9 + (i / inner.length) * 1.1;
      s.dur = 0.25;
    });
    for (const s of strokes)
      if (s.part == 6) {
        s.t = 1.35 + (Math.max(0, Math.abs(s.x / R - W / 2) - 150) / 400) * 1.15;
        s.dur = 0.4;
      }
    END = Math.max(...strokes.map((s) => s.t + s.dur));
  };
  const draw = (t) => {
    for (const s of strokes) {
      if (s.done >= s.l || s.t > t) continue;
      const to = Math.min(s.l, ((t - s.t) / s.dur) * s.l);
      if (to > s.done) s.lay(s.done, to);
      s.done = to;
    }
  };
  const showIt = () => {
    if (!paper.begun) return;
    const w = Math.round(view.getBoundingClientRect().width * (devicePixelRatio || 1));
    if (!w || (!paper.fresh && w == view.width)) return;
    const pic = paper.flush();
    view.width = w;
    view.height = Math.round((w * H) / (W + E));
    const g = view.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(pic, 0, 0, view.width, view.height);
  };
  const clear = () => {
    if (strokes.length) wipe();
    else plan();
    for (const s of strokes) s.done = 0;
    now = 0;
    runs = begun = false;
  };
  const begin = (f) => {
    then = f;
    runs = true;
    wait = 0.15;
  };
  return {
    el,
    /** f: what follows when the A is done; the last formulas come while the page appears */
    play(f) {
      clear();
      begin(f);
    },
    wake: begin,
    still() {
      plan();
      runs = false;
      draw((now = END));
    },
    /** without a key it is only begun */
    dark() {
      clear();
      draw((now = TIME[1] + TIME[2]));
      begun = true;
    },
    get lit() {
      return END > 0 && now >= END;
    },
    get unlit() {
      return begun && !runs && now < HAND;
    },
    /** ms: the time on the clock. On a slow computer more is drawn in each picture, so that it doesn't take longer. */
    step(_, ms) {
      const dt = Math.min(0.3, (ms - last) / 1000);
      last = ms;
      if (!el.isConnected) return;
      if (!runs || (wait -= dt) > 0) return showIt();
      now += dt;
      draw(now);
      showIt();
      if (now >= HAND && then) {
        const f = then;
        then = null;
        f();
      }
      if (now >= END) runs = false;
    },
  };
})();
