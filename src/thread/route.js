/* Lays one continuous line through the page. Elements marked data-yarn are its way points. */
const STEP = 6;

export function pen() {
  const pts = [];
  let x = 0, y = 0, dx = 0, dy = 1;
  const put = (nx, ny) => {
    const d = Math.hypot(nx - x, ny - y);
    if (d > 0.5) { dx = (nx - x) / d; dy = (ny - y) / d; }
    x = nx; y = ny;
    pts.push([x, y]);
  };
  return {
    pts,
    start(sx, sy) { x = sx; y = sy; pts.push([x, y]); },
    line(nx, ny) {
      const n = Math.max(1, Math.round(Math.hypot(nx - x, ny - y) / STEP)), ox = x, oy = y;
      for (let i = 1; i <= n; i++) put(ox + ((nx - ox) * i) / n, oy + ((ny - oy) * i) / n);
    },
    curve(ax, ay, bx, by, nx, ny) {
      const ox = x, oy = y;
      const n = Math.max(6, Math.round((Math.hypot(ax - ox, ay - oy) + Math.hypot(bx - ax, by - ay) + Math.hypot(nx - bx, ny - by)) / STEP));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        put(u * u * u * ox + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * nx, u * u * u * oy + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * ny);
      }
    },
    /* carries on in the direction it was going and arrives heading (hx, hy) */
    flow(nx, ny, hx, hy, pull = 0.45) {
      const k = Math.hypot(nx - x, ny - y) * pull;
      this.curve(x + dx * k, y + dy * k, nx - hx * k, ny - hy * k, nx, ny);
    },
    arc(cx, cy, r, from, to) {
      const n = Math.max(6, Math.round((Math.abs(to - from) * r) / STEP));
      for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; put(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    },
    corner(nx, ny, r) { // round the corner at (nx, ny), leaving the caller to continue
      const d = Math.hypot(nx - x, ny - y) || 1;
      this.line(nx - ((nx - x) / d) * r, ny - ((ny - y) / d) * r);
      return (tx, ty) => { const e = Math.hypot(tx - nx, ty - ny) || 1; const c = 0.4477; // how far a handle sits from the corner to make a quarter circle
        this.curve(nx - ((nx - x) / r) * r * c, ny - ((ny - y) / r) * r * c, nx + ((tx - nx) / e) * r * c, ny + ((ty - ny) / e) * r * c, nx + ((tx - nx) / e) * r, ny + ((ty - ny) / e) * r); };
    },
    loop(r, turn = 1) { // a curl in the direction of travel
      const a = Math.atan2(dy, dx) - (Math.PI / 2) * turn;
      this.arc(x - Math.cos(a) * r, y - Math.sin(a) * r, r, a, a + Math.PI * 2 * turn);
    },
  };
}

/* Each shape starts at the middle of its top edge, goes round clockwise, and returns to where it started. */
const box = (p, { l, t, r, b, rad }, extra) => {
  p.corner(r, t, rad)(r, b);
  p.corner(r, b, rad)(l, b);
  extra?.bottom?.();
  p.corner(l, b, rad)(l, t);
  extra?.left?.();
  p.corner(l, t, rad)(r, t);
};

/* an ear of wheat growing up from (x, y), then back down its own stalk */
const ear = (p, x, y, h) => {
  const grains = 5, g = (h * 0.62) / grains;
  p.line(x, y - h * 0.38);
  for (let i = 0; i < grains; i++) {
    const at = y - h * 0.38 - g * i;
    for (const s of [1, -1]) {
      p.curve(x + s * g * 0.9, at - g * 0.05, x + s * g * 0.95, at - g * 0.75, x + s * 4, at - g * 0.95);
      p.curve(x - s * 4, at - g * 0.6, x - s * 2, at - g * 0.3, x, at);
    }
    p.line(x, at - g);
  }
  p.curve(x + g * 0.7, y - h - g * 0.3, x + g * 0.3, y - h - g * 1.1, x, y - h - g * 1.3);
  p.curve(x - g * 0.3, y - h - g * 1.1, x - g * 0.7, y - h - g * 0.3, x, y - h);
  p.line(x, y);
};

export const SHAPES = {
  tv(p, q) {
    const m = (q.l + q.r) / 2, h = Math.min(120, (q.r - q.l) * 0.16);
    p.line(m, q.t);
    p.line(m + h * 0.8, q.t - h); p.arc(m + h * 0.8 + 8, q.t - h - 8, 11, 2.3, 2.3 + Math.PI * 2); p.line(m + 14, q.t);
    box(p, q, {
      bottom() {
        const f = (x) => { p.line(x + 26, q.b); p.line(x + 10, q.b + 30); p.line(x - 14, q.b + 30); p.line(x - 6, q.b); };
        f(q.r - (q.r - q.l) * 0.18); f(q.l + (q.r - q.l) * 0.2);
      },
    });
    p.line(m - 14, q.t);
    p.line(m - h * 0.55, q.t - h * 0.8); p.arc(m - h * 0.55 - 7, q.t - h * 0.8 - 8, 11, 0.8, 0.8 - Math.PI * 2); p.line(m, q.t);
  },
  pad(p, q) {
    // spiral binding along the top, half of it either side of the middle
    const n = 2 * Math.max(2, Math.round((q.r - q.l) / 124)), gap = (q.r - q.l - 60) / n;
    const m = (q.l + q.r) / 2;
    const rings = (from, to) => {
      const count = Math.round((to - from) / gap);
      for (let i = 0; i < count; i++) {
        const x = from + gap * (i + 0.5);
        p.line(x, q.t);
        p.curve(x + 20, q.t + 24, x + 17, q.t - 34, x, q.t - 30);
        p.curve(x - 14, q.t - 27, x - 12, q.t + 8, x + 12, q.t);
      }
    };
    rings(m, q.r - 30);
    box(p, q);
    rings(q.l + 30, m);
    p.line(m, q.t);
  },
  bubble(p, q) {
    const w = q.r - q.l;
    box(p, q, {
      bottom() {
        const x = q.l + w * 0.2;
        p.line(x + 58, q.b); p.curve(x + 50, q.b + 40, x + 20, q.b + 66, x - 26, q.b + 74); p.curve(x - 4, q.b + 50, x + 2, q.b + 26, x, q.b);
      },
    });
    p.line((q.l + q.r) / 2, q.t);
  },
  screen(p, q) {
    const m = (q.l + q.r) / 2, w = Math.min(120, (q.r - q.l) * 0.2);
    box(p, q, {
      bottom() { p.line(m + w * 0.4, q.b); p.line(m + w * 0.5, q.b + 50); p.line(m + w, q.b + 58); p.line(m - w, q.b + 58); p.line(m - w * 0.5, q.b + 50); p.line(m - w * 0.4, q.b); },
    });
    p.line(m, q.t);
  },
  chart(p, q) {
    // the top edge climbs like a bar chart
    const m = (q.l + q.r) / 2, bars = [0.35, 0.2, 0.6, 0.45, 1], h = Math.min(120, (q.r - q.l) * 0.17), w = (q.r - m - 20) / bars.length;
    p.corner(m, q.t, 1)(q.r, q.t);
    bars.forEach((v, i) => { p.line(m + w * i, q.t); p.line(m + w * i, q.t - h * v); p.line(m + w * (i + 0.72), q.t - h * v); p.line(m + w * (i + 0.72), q.t); });
    box(p, q);
    p.line(m, q.t);
  },
  wheat(p, q, small) {
    box(p, q, {
      left() { // the stalk leaves the side, clear of the rounded corner
        if (small) return;
        const y = q.b - q.rad - 34, x = q.l - 44;
        p.line(q.l, y);
        p.curve(q.l - 20, y, x, y, x, y - 34);
        ear(p, x, y - 34, (q.b - q.t) * 0.68);
        p.curve(x, y - 12, q.l - 20, y - 12, q.l, y - 12);
      },
    });
    p.line((q.l + q.r) / 2, q.t);
  },
};

/* the signal in the research section: quiet, then something is wrong, then quiet again */
const signal = (p, q) => {
  const w = q.r - q.l, m = (q.t + q.b) / 2, h = (q.b - q.t) / 2;
  const beats = [[0.08, 0.1], [0.11, -0.12], [0.14, 0], [0.24, 0], [0.265, 0.13], [0.29, -0.1], [0.315, 0], [0.4, 0], [0.42, -0.2], [0.44, 0.35], [0.462, -0.95], [0.484, 0.9], [0.505, -0.7], [0.522, 1], [0.545, -1], [0.565, 0.55], [0.58, -0.25], [0.6, 0], [0.72, 0], [0.745, -0.12], [0.77, 0.1], [0.795, 0], [0.9, 0], [0.92, 0.08], [0.94, 0], [1, 0]];
  p.flow(q.r - 60, m, -1, 0, 0.45);
  beats.forEach(([x, y]) => p.line(q.r - 60 - (w - 90) * x, m + h * y));
};

export function buildRoute(root, view) {
  const base = root.getBoundingClientRect();
  const width = root.clientWidth;
  const small = width < 900;
  const rect = (el, grow = 0) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - base.left - grow, r: r.right - base.left + grow, t: r.top - base.top - grow, b: r.bottom - base.top + grow };
  };
  const p = pen();
  const marks = []; // [point index, scroll position at which the ball gets there]
  const mark = (scroll) => {
    const [i, s] = marks.at(-1) ?? [-1, -1];
    marks.push([Math.max(i + 1, p.pts.length - 1), Math.max(s + 1, scroll)]);
  };
  const one = (name) => root.querySelector(`[data-yarn="${name}"]`);

  const hero = rect(one('hero'));
  const sx = width * (small ? 0.84 : 0.88);
  p.start(sx, hero.b - 60);
  mark(hero.b - view);

  // past the heading with a curl, then down the margin beside the cards
  const deck = rect(one('deck')), edge = small ? 6 : deck.l / 2;
  p.flow(width - edge, hero.b + 160, 0, 1, 0.45);
  p.line(width - edge, deck.t - (small ? 80 : 150));
  p.flow(width * 0.72, deck.t - 30, -1, 0, 0.5);
  p.loop(small ? 14 : 34, 1);
  p.line(edge + 90, deck.t - 30);
  p.flow(edge, deck.t + 70, 0, 1, 0.5);
  mark(deck.t - view * 0.5);
  p.line(edge, deck.b - 60);
  mark(deck.b - view * 0.75);

  // across the gap under the cards and down the other margin
  const more = rect(one('more')), gapY = (deck.b + more.t) / 2;
  p.flow(width * 0.42, gapY, 1, 0, 0.45);
  p.loop(small ? 18 : 40, -1);
  p.flow(width - edge, more.t + 110, 0, 1, 0.45);
  mark(more.t - view * 0.35);
  p.line(width - edge, more.b);
  mark(more.b - view * 0.6);

  // the signal is read right to left, so the yarn can carry on down the left margin
  const wave = rect(one('signal'));
  p.line(width - edge, wave.t);
  signal(p, wave);
  mark((wave.t + wave.b) / 2 - view * 0.42);
  p.flow(edge, wave.b + 60, 0, 1, 0.4);

  // the washing line: one long line on wide screens, one per shirt on narrow ones
  const shirts = [...one('line').children].map((c) => rect(c)).map((q) => [(q.l + q.r) / 2, q.t + 5]);
  (small ? shirts.map((s) => [s]) : [shirts]).forEach((pegs, row) => {
    const way = row % 2 ? -1 : 1, from = way > 0 ? -24 : width + 24, to = width - from;
    const [, y0] = pegs[0], [, y1] = pegs.at(-1);
    if (row === 0) p.line(edge, y0 - 210);
    p.flow(from, y0 - 34, way, 0.15, 0.6);
    pegs.forEach(([x, y], i) => {
      const next = pegs[i + 1] ?? [to, y - 34], prev = pegs[i - 1] ?? [from, y - 34];
      const slope = (next[1] - prev[1]) / Math.abs(next[0] - prev[0]), n = Math.hypot(1, slope);
      p.flow(x, y, way / n, slope / n, 0.36);
    });
    p.flow(to, y1 - 34, way, -0.15, 0.36);
    mark(y1 - view * 0.4);
  });

  const foot = rect(one('foot'));
  const last = p.pts.at(-1);
  p.flow(width - edge, last[1] + 160, 0, 1, 0.45);
  p.line(width - edge, foot.t + 80);
  mark(foot.t - view * 0.55);

  return { pts: p.pts, marks, hero: { x: sx, bottom: hero.b, top: hero.t }, foot };
}

/* where the ball should be for a scroll position */
export const reached = (marks, scroll) => {
  if (scroll <= marks[0][1]) return 0;
  for (let i = 1; i < marks.length; i++) {
    if (scroll < marks[i][1]) {
      const [i0, s0] = marks[i - 1], [i1, s1] = marks[i];
      return i0 + ((i1 - i0) * (scroll - s0)) / (s1 - s0);
    }
  }
  return marks.at(-1)[0];
};
