/* ===== the pencil of the light look =====
   A drawing is made of single strokes, each of small spots of graphite or color that only catch on the raised parts of the paper. Strokes can be laid
   whole or little by little. sketch.js draws the A on Home with it, handmade.js everything else there. */
/** Paper of W x H points, drawn R times as large. wrap: what leaves it at one side comes in at the other, for a pattern that repeats. */
export function pencil(W, H, R = 2, wrap = 0) {
  const w2 = W * R,
    h2 = H * R;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    some = (v) => (rnd() - 0.5) * 2 * v;

  /* how much graphite lies at every point. Made when it is first needed */
  let c,
    img,
    D,
    fresh = true,
    dirt = [w2, h2, 0, 0],
    rgb;
  const wipe = () => {
    if (!D) {
      c = Object.assign(document.createElement("canvas"), { width: w2, height: h2 }).getContext("2d", { willReadFrequently: true });
      img = c.createImageData(w2, h2);
      D = img.data;
    }
    new Uint32Array(D.buffer).fill((52 << 16) | (46 << 8) | 43);
    dirt = [0, 0, w2, h2];
    fresh = true;
  };
  /* how high the paper stands at every point: two sizes of grain */
  const G = 128,
    grain = Array.from({ length: G * G }, () => rnd()),
    at = (i, j) => grain[(j & (G - 1)) * G + (i & (G - 1))],
    rough = (x, y) => {
      const a = x / 1.7,
        b = y / 1.7,
        i = Math.floor(a),
        j = Math.floor(b),
        u = a - i,
        v = b - j;
      return (
        0.74 * ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v) +
        0.26 * at(Math.floor(x / 5) + 31, Math.floor(y / 5) + 57)
      );
    };
  const spot = (x, y, m, a) => {
    x |= 0;
    y |= 0;
    if (wrap) {
      x = (x + w2) % w2;
      y = (y + h2) % h2;
    }
    if (x < 0 || y < 0 || x >= w2 || y >= h2) return;
    const h = (rough(x, y) - 0.74 + 0.72 * m) / 0.36;
    if (h <= 0) return;
    const k = (y * w2 + x) * 4 + 3,
      more = (255 - D[k]) * m * (h < 1 ? h : 1) * a;
    if (rgb && more > 0) {
      const q = more / (D[k] + more);
      for (let i = 0; i < 3; i++) D[k - 3 + i] += (rgb[i] - D[k - 3 + i]) * q;
    }
    D[k] += more;
    if (x < dirt[0]) dirt[0] = x;
    if (x >= dirt[2]) dirt[2] = x + 1;
    if (y < dirt[1]) dirt[1] = y;
    if (y >= dirt[3]) dirt[3] = y + 1;
    fresh = true;
  };
  const strokes = [];
  /** A stroke through points of the scene. w: how wide, d: how hard it is pressed, tone: how black it gets, bow: how far a straight one bends, over: how far it runs past its ends, flick: it gets lighter towards its end, ink: its color, graphite if there is none, full: over how many points a long line gets its full strength; otherwise it is a part of its length. */
  function stroke(pts, { w = 2, d = 0.5, tone = 0.55, bow = 0, over = 0, off = 0.3, flick = 0, part = 5, ink, full } = {}) {
    pts = pts.map(([x, y]) => [(x + some(off)) * R, (y + some(off)) * R]);
    const n = pts.length;
    for (const [i, j] of [
      [0, 1],
      [n - 1, n - 2],
    ]) {
      const [a, b] = [pts[i], pts[j]],
        l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
        o = over * R * (0.5 + rnd());
      pts[i] = [a[0] + ((a[0] - b[0]) / l) * o, a[1] + ((a[1] - b[1]) / l) * o];
    }
    const q = [];
    let l = 0;
    for (let i = 1; i < n; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        s = Math.hypot(b[0] - a[0], b[1] - a[1]),
        m = Math.max(1, Math.round(s / 2));
      for (let k = i > 1 ? 1 : 0; k <= m; k++) q.push([a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]);
      l += s;
    }
    if (q.length < 2) return;
    const ph = rnd() * 9,
      sd = 1 + Math.floor(rnd() * 1e9),
      last = q.length - 1;
    strokes.push({
      l,
      part,
      x: pts[0][0],
      y: pts[0][1],
      lay(from, to) {
        rgb = ink;
        let r = sd + Math.floor(from) * 7919;
        const n = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647;
        for (let p = Math.floor(from); p < to; p++) {
          const t = p / l,
            f = t * last,
            i = Math.min(last - 1, f | 0),
            u = f - i,
            a = q[i],
            b = q[i + 1],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            h = Math.hypot(dx, dy) || 1,
            press =
              (full ? Math.min(1, 0.35 + p / full / R, 0.35 + (l - p) / full / R) : Math.min(1, 0.35 + t * 9, 0.25 + (1 - t) * (flick ? 1.5 : 9))) *
              (0.86 + 0.14 * Math.sin(p * 0.045 + ph)),
            o = bow * R * Math.sin(Math.PI * t) + 0.5 * Math.sin(p * 0.021 + ph) + 0.3 * Math.sin(p * 0.083 + ph * 2),
            x = a[0] + dx * u - (dy / h) * o,
            y = a[1] + dy * u + (dx / h) * o,
            m = d * press;
          for (let k = Math.ceil(w * 2.4); k--;) {
            const s = (n() + n() - 1) * w * 0.66,
              X = x - (dy / h) * s + n() - 0.5,
              Y = y + (dx / h) * s + n() - 0.5;
            spot(X, Y, m, tone);
          }
        }
      },
    });
  }
  const line = (a, b, o) => stroke([a, b], o),
    round = (x, y, r, a0 = 0, a1 = 360, o = {}, ry = r) => {
      const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 6));
      stroke(
        Array.from({ length: n + 1 }, (_, i) => {
          const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
          return [x + r * Math.cos(a), y - ry * Math.sin(a)];
        }),
        { off: 0.12, ...o },
      );
    };
  const circle = (x, y, r, o) => {
    const a = rnd() * 360;
    round(x, y, r, a, a + 372, o);
  };
  const dashed = (a, b, o = {}) => {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)),
      p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let i = 0; i < n; i++) line(p(i / n), p((i + 0.55) / n), o);
  };
  const shape = (pts, o) => pts.forEach((p, i) => line(p, pts[(i + 1) % pts.length], { bow: some(0.4), ...o }));
  const arrow = (a, b, o = {}) => {
    line(a, b, o);
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const s of [2.7, -2.7]) line(b, [b[0] + 7 * Math.cos(t + s), b[1] + 7 * Math.sin(t + s)], o);
  };
  /** Parallel lines inside a plate, or inside several outlines where the inner ones are holes. */
  const hatch = (poly, deg, gap, o = {}) => {
    const rings = Array.isArray(poly[0][0]) ? poly : [poly],
      a = (deg * Math.PI) / 180,
      dx = Math.cos(a),
      dy = -Math.sin(a),
      nx = -dy,
      ny = dx,
      far = rings.flat().map(([x, y]) => x * nx + y * ny);
    for (let v = Math.min(...far) + gap * 0.5; v < Math.max(...far); v += gap * (0.8 + rnd() * 0.4)) {
      const hit = [];
      for (const r of rings)
        r.forEach((p, i) => {
          const q = r[(i + 1) % r.length],
            e = p[0] * nx + p[1] * ny - v,
            f = q[0] * nx + q[1] * ny - v;
          if (e * f < 0) {
            const t = e / (e - f);
            hit.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
          }
        });
      hit.sort((p, q) => (p[0] - q[0]) * dx + (p[1] - q[1]) * dy);
      for (let i = 0; i + 1 < hit.length; i += 2) {
        const [a, b] = [hit[i], hit[i + 1]],
          m = o.fade ? o.fade((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) : 1,
          d = (o.d || 0.5) * m;
        if (d > 0.05) line(a, b, { ...o, w: o.w || 1.6, d, bow: some(0.3), over: o.over ?? 0.4, flick: o.flick ?? 1 });
      }
    }
  };
  /** Pieces of a formula: w wide, u above its line and b below it. put draws it, at the size z of its letters. */
  const pen2 = new OffscreenCanvas(8, 8).getContext("2d"),
    font = (z) => `${z}px "Playpen Sans"`,
    T = (s, z) => {
      pen2.font = font(z);
      return {
        w: pen2.measureText(s).width,
        u: z * 0.8,
        b: z * 0.24,
        put(g, x, y) {
          g.font = font(z);
          g.fillText(s, x, y);
        },
      };
    };
  const sign = (z, w, u, b, pts) => ({
      w,
      u,
      b,
      put(g, x, y) {
        g.lineWidth = z * 0.075;
        g.lineCap = g.lineJoin = "round";
        g.beginPath();
        pts(g, x, y);
        g.stroke();
      },
    }),
    up = (p, h) => ({ w: p.w, u: p.u + h, b: p.b - h, put: (g, x, y) => p.put(g, x, y - h) });
  const row = (...l) => ({
    w: l.reduce((a, p) => a + p.w, 0),
    u: Math.max(...l.map((p) => p.u)),
    b: Math.max(...l.map((p) => p.b)),
    put(g, x, y) {
      for (const p of l) {
        p.put(g, x, y);
        x += p.w;
      }
    },
  });
  const over = (z, n, m) => {
    const w = Math.max(n.w, m.w) + z * 0.24,
      a = z * 0.3;
    return {
      w,
      u: a + z * 0.12 + n.b + n.u,
      b: m.u + m.b + z * 0.16 - a,
      put(g, x, y) {
        n.put(g, x + (w - n.w) / 2, y - a - z * 0.12 - n.b);
        m.put(g, x + (w - m.w) / 2, y - a + z * 0.16 + m.u);
        sign(z, 0, 0, 0, (g) => {
          g.moveTo(x + z * 0.03, y - a);
          g.lineTo(x + w - z * 0.03, y - a - z * 0.03);
        }).put(g, x, y);
      },
    };
  };
  const root = (z, p) => {
    const k = z * 0.62,
      h = p.u + z * 0.06;
    return {
      w: p.w + k + z * 0.08,
      u: h + z * 0.06,
      b: p.b,
      put(g, x, y) {
        p.put(g, x + k, y);
        sign(z, 0, 0, 0, (g) => {
          g.moveTo(x + z * 0.06, y - z * 0.26);
          g.lineTo(x + z * 0.2, y - z * 0.36);
          g.lineTo(x + z * 0.36, y + z * 0.12);
          g.lineTo(x + k, y - h);
          g.lineTo(x + p.w + k + z * 0.06, y - h - z * 0.02);
        }).put(g, x, y);
      },
    };
  };
  const integral = (z, lo, hi) =>
    row(
      sign(z, z * 0.62, z * 1.35, z * 0.75, (g, x, y) => {
        g.moveTo(x + z * 0.62, y - z * 1.12);
        g.bezierCurveTo(x + z * 0.5, y - z * 1.42, x + z * 0.34, y - z * 1.2, x + z * 0.32, y - z * 0.8);
        g.lineTo(x + z * 0.27, y + z * 0.2);
        g.bezierCurveTo(x + z * 0.24, y + z * 0.68, x + z * 0.06, y + z * 0.76, x - z * 0.04, y + z * 0.46);
      }),
      {
        w: Math.max(lo.w, hi.w) + z * 0.1,
        u: 0,
        b: 0,
        put(g, x, y) {
          hi.put(g, x + z * 0.08, y - z * 0.92);
          lo.put(g, x - z * 0.06, y + z * 0.62);
        },
      },
    );
  const sum = (z, lo, hi) => {
    const w = Math.max(z * 0.95, lo.w, hi.w);
    return {
      w: w + z * 0.2,
      u: z * 1.75,
      b: z * 0.95,
      put(g, x, y) {
        const m = x + w / 2;
        hi.put(g, m - hi.w / 2, y - z * 1.12);
        lo.put(g, m - lo.w / 2, y + z * 0.78);
        sign(z, 0, 0, 0, (g) => {
          g.moveTo(m + z * 0.42, y - z * 0.78);
          g.lineTo(m - z * 0.4, y - z * 0.86);
          g.lineTo(m + z * 0.1, y - z * 0.3);
          g.lineTo(m - z * 0.42, y + z * 0.28);
          g.lineTo(m + z * 0.44, y + z * 0.22);
        }).put(g, x, y);
      },
    };
  };
  const below = (z, p, q) => {
    const w = Math.max(p.w, q.w);
    return {
      w: w + z * 0.2,
      u: p.u,
      b: q.u + q.b + z * 0.1,
      put(g, x, y) {
        p.put(g, x + (w - p.w) / 2, y);
        q.put(g, x + (w - q.w) / 2, y + z * 0.1 + q.u);
      },
    };
  };
  /** Writes a formula, from left to right. */
  function write(p, x, y, { deg = 0, d = 0.95, part = 6, ink, tone = 0.8 } = {}) {
    const r = (deg * Math.PI) / 180,
      co = Math.cos(r),
      si = Math.sin(r),
      box = [
        [-8, -p.u],
        [p.w + 8, -p.u],
        [p.w + 8, p.b],
        [-8, p.b],
      ].map(([u, v]) => [x + u * co - v * si, y + u * si + v * co]),
      lim = (f, k) => Math.round(f(...box.map((q) => q[k])) * R),
      x0 = lim(Math.min, 0) - 8,
      y0 = lim(Math.min, 1) - 8,
      w = lim(Math.max, 0) + 8 - x0,
      h = lim(Math.max, 1) + 8 - y0,
      g = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
    g.setTransform(R * co, R * si, -R * si, R * co, x * R - x0, y * R - y0);
    p.put(g, 0, 0);
    const a = g.getImageData(0, 0, w, h).data,
      l = (p.w + 8) * R;
    strokes.push({
      l,
      part,
      x: x * R,
      y: y * R,
      tip: (q) => [x * R + q * co, y * R + q * si],
      lay(from, to) {
        rgb = ink;
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const v = a[(j * w + i) * 4 + 3];
            if (!v) continue;
            const u = (i + x0 - x * R) * co + (j + y0 - y * R) * si;
            if ((from <= 0 || u >= from) && (to >= l - 1 || u < to)) spot(i + x0, j + y0, (d * v) / 255, tone);
          }
      },
    });
  }
  return {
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
    /** All strokes at once, as a picture. */
    all() {
      wipe();
      for (const s of strokes) s.lay(0, s.l);
      return this.flush();
    },
    /** What was drawn since the last time comes onto the picture. */
    flush() {
      if (dirt[2] > dirt[0]) c.putImageData(img, 0, 0, dirt[0], dirt[1], dirt[2] - dirt[0], dirt[3] - dirt[1]);
      dirt = [w2, h2, 0, 0];
      fresh = false;
      return c.canvas;
    },
    get begun() {
      return !!D;
    },
    get fresh() {
      return fresh;
    },
  };
}
