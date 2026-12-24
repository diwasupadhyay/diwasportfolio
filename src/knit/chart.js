/* Everything that gets knitted is a chart: a grid of colour numbers. 0 is the yarn itself. */
export const YARN = 0, CHALK = 1, JUMPER = 2, BUTTER = 3, SKY = 4, DEEP = 5;

export const makeChart = (cols, rows) => ({ cols, rows, cells: new Uint8Array(cols * rows) });

export const fill = (g, x, y, w, h, colour) => {
  for (let r = Math.max(0, y); r < Math.min(g.rows, y + h); r++) {
    for (let c = Math.max(0, x); c < Math.min(g.cols, x + w); c++) g.cells[r * g.cols + c] = colour;
  }
};

/* the right hand end of a round letter: two bars joined by cut corners, mirrored for the left */
const curve = (b, w, h, t, y = 0, left = false) => {
  const k = Math.max(1, Math.round(t * 0.6)), at = (x, r, n) => b(left ? w - x - n : x, y + r, n, 1);
  for (let r = 0; r < h; r++) {
    const cut = Math.max(0, k - r, k - (h - 1 - r));
    if (r < t || r >= h - t) at(w >> 1, r, w - (w >> 1) - cut);
    else at(w - t, r, t);
    if (r === t || r === h - t - 1) at(w - t - 1, r, t);
  }
};

/* Block letters built from bars, so they stay crisp at any stitch count. */
const LETTERS = {
  D: (b, w, h, t) => { b(0, 0, t, h); b(0, 0, (w >> 1) + 1, t); b(0, h - t, (w >> 1) + 1, t); curve(b, w, h, t); },
  I: (b, w, h, t) => { const m = (w - t) >> 1; b(0, 0, w, t); b(0, h - t, w, t); b(m, 0, t + ((w - t) % 2), h); },
  W: (b, w, h, t) => { const n = Math.max(1, t - 1 - ((w - t) % 2 ? 0 : 1)), m = Math.round((w - n) / 2); b(0, 0, t, h - 1); b(w - t, 0, t, h - 1); b(m, Math.round(h * 0.38), n, h); b(1, h - t, w - 2, t); },
  A: (b, w, h, t) => { for (const x of [0, w - t]) b(x, 1, t, h); b(1, 0, w - 2, t); b(0, Math.round(h * 0.52), w, t); },
  S: (b, w, h, t) => { const m = (h - t) >> 1; b(1, 0, w - 1, t); b(0, 1, t, m + t - 2); b(1, m, w - 2, t); b(w - t, m + 1, t, h - m - 2); b(0, h - t, w - 1, t); },
  U: (b, w, h, t) => { b(0, 0, t, h - 1); b(w - t, 0, t, h - 1); b(1, h - t, w - 2, t); },
  P: (b, w, h, t) => { b(0, 0, t, h); const m = Math.round(h * 0.52) + t; b(0, 0, (w >> 1) + 1, t); b(0, m - t, (w >> 1) + 1, t); curve(b, w, m, t); },
  H: (b, w, h, t) => { b(0, 0, t, h); b(w - t, 0, t, h); b(0, (h - t) >> 1, w, t); },
  Y: (b, w, h, t) => { const m = h >> 1; b(0, 0, t, m); b(w - t, 0, t, m); b(1, m - 1, w - 2, t); b((w - t) >> 1, m, t + ((w - t) % 2), h - m); },
  E: (b, w, h, t) => { b(0, 0, t, h); b(0, 0, w, t); b(0, (h - t) >> 1, w - 1, t); b(0, h - t, w, t); },
  L: (b, w, h, t) => { b(0, 0, t, h); b(0, h - t, w, t); },
  C: (b, w, h, t) => { curve(b, w, h, t, 0, true); b((w >> 1) - 1, 0, w, t); b((w >> 1) - 1, h - t, w, t); },
  G: (b, w, h, t) => { const m = h >> 1; LETTERS.C(b, w, h, t); b(w - t, m, t, h - m); b(w >> 1, m, w - (w >> 1), t); },
  F: (b, w, h, t) => { b(0, 0, t, h); b(0, 0, w, t); b(0, (h - t) >> 1, w - 1, t); },
  J: (b, w, h, t) => { b(w - t, 0, t, h - 1); b(1, h - t, w - 2, t); b(0, h - Math.round(h * 0.35), t, Math.round(h * 0.35) - 1); },
  T: (b, w, h, t) => { b(0, 0, w, t); b((w - t) >> 1, 0, t + ((w - t) % 2), h); },
  B: (b, w, h, t) => { const m = (h + t) >> 1; b(0, 0, t, h); for (const y of [0, m - t, h - t]) b(0, y, (w >> 1) + 1, t); curve(b, w, m, t); curve(b, w, h - m + t, t, m - t); },
  R: (b, w, h, t) => { const m = Math.round(h * 0.52); LETTERS.P(b, w, h, t); b(w - t, m + t, t, h); b(w - t - 1, m + t - 1, t, 2); },
  M: (b, w, h, t) => { const m = (w - t) >> 1; b(0, 1, t, h); b(w - t, 1, t, h); b(1, 0, w - 2, t); b(m, 0, t + ((w - t) % 2), Math.round(h * 0.7)); },
  N: (b, w, h, t) => { b(0, 0, t, h); b(w - t, 0, t, h); const n = Math.max(1, w - 2 * t); for (let i = 0; i < n; i++) b(t + i, Math.round((h * 0.65 * i) / n), 1, Math.round(h * 0.35)); },
  // stem, then two slanted arms that meet it halfway up
  K: (b, w, h, t) => { b(0, 0, t, h); const half = (h - 1) / 2, from = t >> 1; for (let i = 0; i < h; i++) b(from + Math.round((w - t - from) * Math.abs(i - half) / half), i, t, 1); },
  Q: (b, w, h, t) => { LETTERS.O(b, w, h - 1, t); b(w >> 1, h - t - t, t, t + t); },
  V: (b, w, h, t) => { const m = Math.round(h * 0.68); b(0, 0, t, m); b(w - t, 0, t, m); b(1, m - 1, w - 2, t); b((w - t) >> 1, m, t + ((w - t) % 2), h - m); },
  X: (b, w, h, t) => { const m = (h - t) >> 1; b(0, 0, t, m); b(w - t, 0, t, m); b(1, m, w - 2, t); b(0, m + t, t, h); b(w - t, m + t, t, h); },
  Z: (b, w, h, t) => { b(0, 0, w, t); b(0, h - t, w, t); const n = Math.max(1, h - 2 * t); for (let i = 0; i < n; i++) b(Math.round(((w - t) * (n - 1 - i)) / n), t + i, t, 1); },
  O: (b, w, h, t) => { curve(b, w, h, t); curve(b, w, h, t, 0, true); },
};

/* Stretches a word to fill `width` stitches exactly. */
export const word = (g, text, x, y, width, height, stroke, gap, colour) => {
  const n = text.length;
  const room = width - gap * (n - 1);
  const boxes = [];
  let at = x;
  for (let i = 0; i < n; i++) {
    const w = Math.floor((room * (i + 1)) / n) - Math.floor((room * i) / n);
    LETTERS[text[i]]((bx, by, bw, bh) => {
      const right = Math.min(bx + bw, w), low = Math.min(by + bh, height);
      fill(g, at + bx, y + by, right - bx, low - by, colour);
    }, w, height, stroke);
    boxes.push({ letter: text[i], x: at, w });
    at += w + gap;
  }
  return boxes;
};

/* Pictures. '#' takes the main colour, 'o' the second one, '.' is left alone. */
export const stamp = (g, art, x, y, main, second = YARN, flip = false) => {
  art.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      const ch = line[flip ? line.length - 1 - c : c];
      const col = x + c, row = y + r;
      if (ch === '.' || col < 0 || row < 0 || col >= g.cols || row >= g.rows) continue;
      g.cells[row * g.cols + col] = ch === '#' ? main : second;
    }
  });
};


/* Small pictures for the project swatches, 15 stitches wide. */
export const MOTIFS = {
  chat: ['.#############.', '###############', '###ooo###ooo###', '###ooo###ooo###', '###ooo###ooo###', '###############', '###ooooooooo###', '###############', '.#############.', '...###.........', '..###..........', '..#............'],
  line: ['............###', '.............##', '............#.#', '...........#...', '...##.....#....', '..#..#...#.....', '.#....#.#......', '#......#.......', '...............', 'ooooooooooooooo', '...............', 'ooooooooooooooo'],
  bag: ['.....#####.....', '....#.....#....', '....#.....#....', '.#############.', '.#############.', '.##o#######o##.', '.##o#######o##.', '.###o#####o###.', '.####ooooo####.', '.#############.', '.#############.', '.#############.'],
  bars: ['............###', '............###', '............###', '....ooo.....###', '....ooo.....###', '....ooo.###.###', '....ooo.###.###', '###.ooo.###.###', '###.ooo.###.###', '###.ooo.###.###', '...............', '###############'],
};
