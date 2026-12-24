/* The one drawing of the cat, used everywhere it turns up. A small skeleton in px, facing right, feet on y = 0.
   Every pose is a list of numbers and the body always eases from the one it is in to the next, so nothing pops. */
const INK = '#0b3b30', FAR = '#062620', PINK = '#f0405e', BUTTER = '#ffc83d', CHALK = '#f8f7f2';
export const VIEW = { w: 250, h: 250, x: 125, y: 210 }; // drawing area at size 1, and where the feet are in it

// hip, shoulder, head, near hind, far hind, near fore, far fore, back arch, tail angle, curl, sway, eyes, mouth, face, head tilt
const KEYS = ['hx', 'hy', 'sx', 'sy', 'x', 'y', 'ax', 'ay', 'bx', 'by', 'cx', 'cy', 'dx', 'dy', 'arch', 'tail', 'curl', 'sway', 'eyes', 'mouth', 'face', 'tilt', 'ear', 'pupil', 'puff', 'roll'];
const make = (list, more) => ({ ...Object.fromEntries(KEYS.map((k, i) => [k, list[i] ?? 0])), ...more });
const STAND = make([-27, -38, 21, -39, 39, -60, -32, 0, -22, 0, 19, 0, 27, 0, -4, 2.5, 0.36, 0.1, 1, 0, 1, 0]);
const SIT = make([-15, -19, 7, -45, 15, -69, 2, 0, 8, 0, 15, 0, 21, 0, -5, 2.95, -0.62, 0.07, 1, 0, 1, 0]);
const LOAF = make([-19, -17, 13, -16, 30, -19, -6, 0, 0, 0, 24, 0, 30, 0, -8, 3.0, -0.72, 0.02, 0, 0, 1, 0.16]);
const AIR = make([-24, -36, 20, -46, 39, -60, -46, -20, -40, -14, 42, -24, 48, -32, -3, 2.9, 0.1, 0.05, 1, 0, 1, -0.1]);
const REAR = make([-10, -31, 9, -66, 11, -90, -15, 0, -3, 0, 45, -92, 43, -84, -2, 2.8, 0.3, 0.12, 1, 0, 1, -0.2]);
const BACK = make([0, -25, 0, -66, 0, -88, -21, -6, 21, -6, -27, -100, 27, -100, 0, 1.4, 0.12, 0.12, 1, 0, 0, 0]);

/* where a foot is through one step: planted and sliding back, then lifted and swung forward */
const foot = (phase, reach, lift) => {
  const p = ((phase % 1) + 1) % 1, stance = 0.62;
  if (p < stance) return [reach / 2 - (reach * p) / stance, 0];
  const k = (p - stance) / (1 - stance);
  return [-reach / 2 + reach * (k - Math.sin(k * 6.283) / 9), -Math.sin(k * Math.PI) * lift];
};
const stride = (base, phase, reach, lift, fast) => {
  const at = fast ? [0, 0.1, 0.55, 0.45] : [0, 0.5, 0.25, 0.75]; // a cat walks one side at a time, and bounds when it runs
  const [a, b, c, d] = at.map((o) => foot(phase + o, reach, lift));
  const bob = Math.sin(phase * (fast ? 6.283 : 12.566)) * (fast ? 4 : 1.3);
  return { ...base, ax: -31 + a[0], ay: a[1], bx: -25 + b[0], by: b[1], cx: 20 + c[0], cy: c[1], dx: 26 + d[0], dy: d[1],
    hy: base.hy + bob, sy: base.sy - bob, y: base.y - bob * 0.6 };
};

const wave = (t, speed) => Math.sin(t * speed * 6.283);
/* what its face says: ears from -1 flat back to 1 pricked, pupils from 0 slit to 1 round, fur on end */
const MOOD = {
  chase: [0.6, 0.8], stalk: [0.3, 1], pounce: [0.4, 1], crouch: [0.7, 0.7], bat: [0.5, 1], maul: [-0.7, 1], tear: [-1, 1], watch: [0.8, 0.5], look: [0.6, 0.3],
  startle: [-1, 1, 1], beg: [0.8, 1], show: [0.8, 1], teach: [0.8, 0.8], cheer: [0.9, 0.8], slip: [-0.9, 1], fumble: [-0.9, 1], tangled: [-0.6, 0.9], mount: [0.2, 0.6], hug: [-0.2, 0], dribble: [0.4, 0.9], loaf: [0.1, 0.1], belly: [-0.2, 0], zoom: [-0.5, 1], knead: [0.1, 0.6], dance: [0.9, 0.9], scratch: [-0.6, 0.4], sneeze: [-0.7, 0.2], hoist: [0.5, 1], duck: [-0.3, 0.6], hail: [0.8, 0.8], follow: [0.6, 0.5], leap: [-0.5, 0.6], rake: [-0.4, 0.5], nap: [-0.3, 0], pet: [-0.2, 0], proud: [0.4, 0],
};
/* the pose it is heading for, `t` seconds into what it is doing */
/* how far below the edge it still is, `t` seconds into climbing up or slipping down */
const sunk = (state, t) => {
  if (state === 'duck') return 96 * Math.min(1, t / 0.34) ** 2;
  if (t < 0.6) return 92 - 44 * Math.min(1, t / 0.2); // just the eyes and paws
  const k = Math.min(1, (t - 0.6) / 0.26);
  return 48 * (1 - k) ** 2;
};
/* squash and stretch, [wider, taller], about the feet */
const give = (state, t, far) => {
  if (state === 'land') { const a = Math.exp(-t * 7) * Math.cos(t * 15); return [1 + a * 0.13, 1 - a * 0.2]; }
  if (state === 'crouch') { const a = Math.min(1, t * 7); return [1 + a * 0.05, 1 - a * 0.08]; }
  if (state === 'leap') { const a = Math.sin(Math.min(1, far * 1.4) * Math.PI); return [1 + a * 0.09, 1 - a * 0.06]; }
  if (state === 'sneeze' && t > 0.62) { const a = Math.exp(-(t - 0.62) * 8) * Math.cos((t - 0.62) * 18); return [1 + a * 0.1, 1 - a * 0.12]; }
  return [1, 1];
};
const poseFor = (state, t, clock, phase, speed, { k: far = 0, there = false, cling = false, how = 0, hop = null } = {}) => {
  switch (state) {
    case 'walk': case 'go': case 'seek': case 'follow': case 'chase': case 'run': case 'zoom': case 'stalk': {
      if (there && state === 'chase') { const w = wave(t, 1.7); return { ...REAR, cx: 43 + w * 5, cy: -84 - w * 15, dx: 42 - w * 5, dy: -84 + w * 15, tilt: -0.24, sway: 0.24 }; } // up on its hind legs, after the ball in your hand
      if (speed < 6) return state === 'chase' || state === 'stalk' ? { ...STAND, y: -54, sway: 0.22 } : STAND;
      if (state === 'stalk' && speed < 100) return stride({ ...STAND, hy: -29, sy: -25, x: 42, y: -34, tail: 3.0, curl: 0.05, sway: 0.16 }, phase, 30, 7);
      return speed > 165 ? stride({ ...STAND, x: 43, y: -53, tail: 2.9, curl: 0.12 }, phase, 56, 15, true) : stride(STAND, phase, 37, 9);
    }
    case 'look': return { ...STAND, x: 38 + wave(t, 0.5) * 3, tilt: wave(t, 0.4) * 0.12 };
    case 'groom': { // licks a paw, then wipes its ear with it
      const lick = t % 2.2 < 1.3, w = wave(t, 1.7);
      return { ...SIT, cx: lick ? 28 : 22, cy: lick ? -54 + w * 4 : -72 + w * 10, x: 17, y: -64 + (lick ? w * 2.5 : 0), tilt: lick ? 0.3 : 0.42, eyes: 0, mouth: lick ? 0.25 : 0 };
    }
    case 'stretch': {
      const k = Math.sin(Math.min(1, t / 1.7) * Math.PI);
      return { ...STAND, hy: -38 - 7 * k, sy: -39 + 22 * k, x: 39 + 2 * k, y: -60 + 31 * k, cx: 19 + 33 * k, dx: 27 + 32 * k, sx: 21 + 3 * k, arch: -4 + 9 * k, tail: 2.5 - 0.5 * k, eyes: 1 - k, tilt: -0.2 * k };
    }
    case 'yawn': { const k = Math.sin(Math.min(1, t / 1.5) * Math.PI) ** 0.7; return { ...SIT, y: -69 - 3 * k, tilt: -0.34 * k, mouth: k, eyes: 1 - k }; }
    case 'nap': { const b = wave(clock, 0.28); return { ...LOAF, arch: -8 - b * 2, sy: -16 - b * 0.8 }; }
    case 'watch': return { ...SIT, sway: 0.16, y: -71 };
    case 'pet': return { ...SIT, eyes: 0, tilt: wave(t, 0.7) * 0.2 - 0.08, x: 15 + wave(t, 0.7) * 3, y: -71, tail: 2.3, curl: 0.3, sway: 0.15 };
    case 'pounce': return t < 0.34 ? { ...STAND, hx: -27 + wave(t, 8) * 3.5, hy: -32, sy: -21, y: -32, tail: 2.6 } : AIR;
    case 'drop': return AIR;
    case 'scale': { const w = Math.sin(phase * 6.283); return { ...BACK, hx: w * 3, sx: -w * 3, x: -w * 2, ay: -10 - w * 12, by: -10 + w * 12, cy: -92 + w * 13, dy: -92 - w * 13 }; }
    case 'startle': return { ...STAND, hy: -46, sy: -44, arch: -24, y: -58, x: 36, tilt: 0.1, tail: 1.7, curl: 0, sway: 0.04, hx: -20, sx: 15 };
    case 'tear': { const w = wave(t, 4); return { ...STAND, hy: -33, sy: -23, x: 32 + w * 4, y: -38 + Math.abs(w) * 4, cx: 41 + w * 8, cy: -15 - w * 11, dx: 43 - w * 8, dy: -15 + w * 11, tilt: 0.3 + w * 0.12, sway: 0.3 }; }
    case 'proud': return { ...SIT, eyes: 0, y: -74, tilt: -0.16 + wave(t, 0.8) * 0.05, tail: 2.2, curl: 0.28, sway: 0.18 };
    case 'crouch': return { ...STAND, hx: -25 + wave(t, 7) * 2.6, hy: -25, sy: -22, y: -42, tilt: -0.18, tail: 2.7, sway: 0.2 };
    case 'leap': if (hop?.cling && far > 0.15) return { ...BACK, ay: 8, by: 4, ax: -15, bx: 16, cy: -104, dy: -82 };
      return far < 0.2 ? { ...AIR, hy: -31, sx: 24, sy: -46, x: 43, y: -62, ax: -50, ay: -6, bx: -43, by: -3, cx: 46, cy: -42, dx: 51, dy: -48, tail: 2.6 }
      : far < 0.62 ? { ...AIR, hx: -28, sx: 25, sy: -42, x: 45, y: -58, ax: -57, ay: -28, bx: -50, by: -21, cx: 56, cy: -38, dx: 61, dy: -45, arch: 1 }
        : { ...AIR, hy: -41, sy: -40, y: -58, ax: -22, ay: -17, bx: -13, by: -13, cx: 40, cy: -4, dx: 46, dy: -9, arch: -8, tail: 2.3 };
    case 'mount': return t < 0.24 ? { ...BACK, cy: -52, dy: -52, cx: -25, dx: 25, ay: -16, by: -4 } : stride({ ...STAND, hy: -29, sy: -27, x: 41, y: -44 }, t * 2.2, 26, 8);
    case 'slip': { const w = wave(t, 7); return t < 0.55 ? { ...BACK, cy: -104, dy: -104, ax: -27, bx: 27, ay: 4 + w * 5, by: 4 - w * 5, x: w * 1.5 } : { ...BACK, face: 1, y: -86, cy: -102, dy: -102, ay: 4, by: 2, tilt: wave(t, 2.5) * 0.12 }; }
    case 'fumble': { const w = wave(t, 5); return { ...BACK, face: t > 0.55 ? 1 : 0, y: t > 0.55 ? -80 : -76, cy: -98, dy: -98, cx: -17, dx: 17, ax: -14 + w * 10, bx: 14 + w * 10, ay: 4 + w * 6, by: 4 - w * 6, sway: 0.3 }; }
    case 'tangled': { const w = wave(t, 2.6); return { ...poseFor('belly', t, clock, phase, speed), hx: -20 + w * 2, x: 35 - w * 2, ax: -28 + w * 6, bx: -14 - w * 6, cx: 10 + w * 7, dx: 23 - w * 7, eyes: 1, tilt: 1.15 + w * 0.2 }; }
    case 'teach': { const w = Math.max(0, wave(t, 1.8)); return t % 2.4 < 1.6 ? { ...REAR, cx: 45 - w * 3, cy: -76 - w * 16, dx: 30, dy: -52 } : { ...REAR, x: 7, y: -91, cy: -80, tilt: -0.02 }; }
    case 'hug': return { ...LOAF, sx: 16, x: 38, y: -47 - wave(clock, 0.28), cx: 52, cy: -16, dx: 57, dy: -12, tilt: 0.3 }; // chin on the ball
    case 'dribble': return stride({ ...STAND, x: 40, y: -43, sy: -34, tilt: 0.28 }, phase, 33, 8);
    case 'loaf': return { ...LOAF, eyes: 1, y: -27, x: 27, tilt: wave(clock, 0.11) * 0.08 };
    case 'belly': { const w = wave(t, 1.1); return { ...STAND, hx: -20, hy: -21, sx: 14, sy: -21, x: 35, y: -21, ax: -28 + w * 2, ay: 9 + w * 5, bx: -14 - w * 2, by: 12 - w * 5, cx: 10 + w * 3, cy: 10 - w * 6, dx: 23 - w * 3, dy: 8 + w * 6, arch: 5, tilt: 1.15 + w * 0.1, tail: 2.9, curl: 0.16, sway: 0.2, eyes: 0, roll: 1 }; }
    case 'knead': { const w = wave(t, 1.5); return { ...SIT, sy: -38, x: 27, y: -58, eyes: 0, tilt: 0.16 + w * 0.04, cx: 30, cy: -Math.max(0, w) * 13, dx: 42, dy: -Math.max(0, -w) * 13, tail: 2.4, curl: 0.3, sway: 0.2 }; } // making biscuits
    case 'dance': { const w = wave(t, 1.3); return { ...SIT, eyes: 0, x: 15 + w * 7, y: -71 - Math.abs(w) * 4, tilt: w * 0.3, cx: 28, cy: -Math.max(0, w) * 38, dx: 36, dy: -Math.max(0, -w) * 38, tail: 2.5, curl: 0.3, sway: 0.34 }; }
    case 'scratch': { const w = wave(t, 5); return { ...SIT, eyes: 0, x: 12, y: -64, sx: 11, sy: -42, tilt: -0.5 + w * 0.05, ax: -14 + w * 3, ay: -55 + w * 7, tail: 2.95 }; } // hind foot, behind the ear
    case 'sneeze': return t < 0.62 ? { ...SIT, y: -72 - 5 * t, x: 12, tilt: -0.5 * t, eyes: 0.35, mouth: t * 0.6 } : t < 0.84 ? { ...SIT, sx: 11, sy: -41, x: 27, y: -53, tilt: 0.55, eyes: 0, mouth: 0.9, tail: 2.5 } : { ...SIT, tilt: wave(t, 5) * 0.12 * Math.max(0, 1.2 - t) * 3 };
    case 'show': if (how === 'up') return poseFor('teach', t, clock, phase, speed); // or else tapping over the edge, like this
    // falls through
    case 'beg': { // three taps, then a look at you
      const tap = t % 2.6 < 1.5, w = tap ? Math.max(0, wave(t, 2)) : 0;
      if (cling && how === 1) { const s = wave(t, 3) * (tap ? 1 : 0); return { ...BACK, face: 1, x: 9, y: -84, sx: 4, cx: 40, cy: -70 + s * 9, dx: 33, dy: -70 - s * 9, tilt: tap ? 0.2 : -0.14, sway: 0.24 }; }
      if (cling && how === 2) return { ...BACK, face: 1, x: 6 + wave(t, 0.8) * 7, y: -84, sx: 2 + wave(t, 0.8) * 5, tilt: wave(t, 0.8) * 0.3, cx: 30, cy: -88, sway: 0.3 };
      if (cling) return { ...BACK, face: 1, x: 9, y: -84, sx: 4, cx: tap ? 40 + w * 5 : 26, cy: tap ? -66 + w * 13 : -92, tilt: tap ? 0.22 : -0.14, sway: 0.2 };
      return { ...LOAF, eyes: 1, hy: -21, sx: 17, sy: -18, x: 33, y: tap ? -18 : -31, cx: 36 + w * 3, cy: tap ? 14 + w * 11 : 6, tilt: tap ? 0.42 : -0.12, tail: 2.3, curl: 0.3, sway: 0.2 };
    }
    // up from behind the menu bar: paws on the edge, a look round, then the rest of it
    case 'hoist': case 'duck': { const d = sunk(state, t); return d > 8 ? { ...SIT, sx: 5, x: 11 + wave(t, 1.1) * 3, cx: -10, dx: 32, cy: -d, dy: -d } : { ...STAND, hy: -33, y: -57 }; }
    case 'land': return { ...STAND, hy: -27, sy: -24, y: -40, cx: 26, dx: 33 };
    case 'near': return stride(STAND, phase, 37, 9);
    case 'cheer': case 'hail': { const w = wave(t, 2.2); return { ...SIT, cx: 31 + w * 6, cy: -80 + Math.abs(w) * 3, tilt: -0.1 + w * 0.05, y: -71, tail: 2.4, curl: 0.3, sway: 0.16 }; }
    case 'reach': { const w = wave(t, 2); return { ...BACK, ay: 0, by: 0, cy: -96 - w * 15, dy: -96 + w * 15, sx: w * 2, sway: 0.24 }; }
    case 'bat': { const k = Math.sin(Math.min(1, Math.max(0, (t - 0.12) / 0.4)) * Math.PI); return { ...STAND, sy: -36, cx: 21 + 24 * k, cy: -28 * Math.min(1, k * 1.6) + 12 * k * k, y: -52, tilt: 0.12, sway: 0.24 }; }
    case 'maul': { const w = wave(t, 2.94); return { ...STAND, hy: -34, sy: -25, x: 33, y: -45 + w * 1.5, cx: 40 + w * 5, cy: -14 - w * 8, dx: 44 - w * 5, dy: -14 + w * 8, tilt: 0.22, sway: 0.26 }; }
    case 'rake': { const w = wave(t, 1.85); return { ...REAR, cx: 45 - w, cy: -80 - w * 15, dx: 45 + w, dy: -80 + w * 15, sy: -66 - w * 2, hx: -10 + w * 1.5 }; }
    case 'climb': { const w = Math.sin(phase * 6.283); return { ...BACK, hx: w * 3, sx: -w * 3, x: -w * 2, ay: -10 - w * 12, by: -10 + w * 12, cy: -92 + w * 13, dy: -92 - w * 13 }; }
    case 'claw': { const w = wave(t, 2); return { ...BACK, cy: -92 - w * 16, dy: -92 + w * 16, sx: w * 2, sway: 0.24 }; }
    default: return SIT;
  }
};

const knitted = (() => { // rows of stitches, one step lighter than the wool
  let tile;
  return (ctx) => {
    if (!tile) {
      tile = document.createElement('canvas');
      tile.width = 14; tile.height = 12;
      const c = tile.getContext('2d');
      c.strokeStyle = '#1a5346'; c.lineWidth = 2.2; c.lineCap = 'round';
      for (const y of [-12, 0]) { c.beginPath(); c.moveTo(2.5, y + 4); c.lineTo(7, y + 11); c.lineTo(11.5, y + 4); c.stroke(); }
    }
    const p = ctx.createPattern(tile, 'repeat');
    p.setTransform(new DOMMatrix().scale(0.5));
    return p;
  };
})();

const limb = (ctx, x0, y0, x1, y1, bone, bend, thick, colour) => {
  let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
  const far = Math.min(d, bone * 1.98), up = Math.sqrt(Math.max(0, bone * bone - (far * far) / 4)) * bend;
  dx /= d; dy /= d; d = far;
  const kx = x0 + (dx * d) / 2 - dy * up, ky = y0 + (dy * d) / 2 + dx * up;
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(kx, ky, x0 + dx * d, y0 + dy * d - 3);
  ctx.stroke();
  return [x0 + dx * d + 2, y0 + dy * d - 4, colour];
};
// white mittens, so you can see what the paws are up to
const mitten = (ctx, [x, y, colour], face) => {
  ctx.fillStyle = colour === INK ? CHALK : '#c3ccc0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(face > 0.5 ? x : x - 2, y, 6.6, 4.8, 0, 0, 7);
  ctx.fill(); ctx.stroke();
};

const CALM = new Set(['sit', 'nap', 'watch', 'loaf', 'look']);
const QUICK = new Set(['leap', 'land', 'crouch', 'run', 'zoom', 'chase', 'pounce', 'hoist', 'duck', 'startle', 'drop', 'dance', 'scratch', 'knead', 'sneeze', 'mount', 'slip', 'fumble', 'tangled']);

export function createSkin() {
  const pose = { ...SIT };
  let turn = 0, droop = 1, phase = 0, walked = 0, clock = 0, blink = 3, gx = 0, gy = 0;
  let wool = null, owed = 0, wait = 0, lid = 1, slow = 0.13, flick = 2, ear = 1, swish = 4;

  /* gaze: where it is looking, from its head, in px. edge: how thick an outline it needs, for when it sits on
     something dark. Returns how many ms can pass before it is worth drawing again. */
  return (ctx, cat, dt, scale, { gaze = null, edge = 0, shadow = null } = {}) => {
    const state = cat.act ?? cat.state, calm = CALM.has(state) && cat.t > 0.6;
    if (cat.snap) { turn = 0; for (const [key, v] of Object.entries(poseFor(state, 0, clock, phase, 0, cat))) pose[key] = v; droop = pose.face < 0.5 || pose.tail > 2.9 ? 1 : -1; cat.snap = false; owed = wait = 1; } // handed over, so no turning round
    owed += dt;
    if (!QUICK.has(state) && owed * 1000 < wait - 6) return wait;
    dt = Math.min(owed, 0.1);
    owed = 0;
    clock += dt;
    const moved = Math.max(0, cat.walked - walked);
    walked = cat.walked;
    phase += moved / (state === 'climb' || state === 'scale' ? 34 : cat.speedNow > 165 ? 90 : 60);
    const [ears = 0, pupil = 0.2, puff = 0] = MOOD[state] ?? [], glad = state === 'pet' || state === 'proud' || state === 'belly';
    const want = poseFor(state, cat.t, clock, phase, cat.speedNow, cat);
    const k = 1 - Math.exp(-dt * (state === 'hoist' || state === 'duck' ? 60 : moved || state === 'leap' ? 30 : 15));
    for (const key of KEYS) pose[key] += ((key === 'ear' ? ears : key === 'pupil' ? pupil : key === 'puff' ? puff : want[key]) - pose[key]) * k;
    droop += ((want.face < 0.5 || want.tail > 2.9 ? 1 : -1) - droop) * k; // the tail hangs down or stands up, and swings from one to the other
    turn = turn ? turn + (cat.dir - turn) * (1 - Math.exp(-dt * 16)) : cat.dir;
    // quick blinks, and slow ones when it feels at home. Ears and tail have small ideas of their own
    if (pose.face < 0.5) turn = cat.dir; // seen from behind there is nothing to turn
    blink -= dt; flick -= dt; swish -= dt;
    if (blink < -slow) { blink = 1.8 + Math.random() * 4; slow = calm && Math.random() < 0.55 ? 0.7 : 0.13; }
    if (flick < -0.24) { flick = 1.5 + Math.random() * 5; ear = Math.random() < 0.5 ? -1 : 1; }
    if (swish < -1.3) swish = 2.5 + Math.random() * 6;
    lid += ((calm && cat.t > 1.6 && (state === 'sit' || state === 'loaf') ? 0.55 : 1) - lid) * (1 - Math.exp(-dt * 3));
    const open = pose.eyes * lid * (blink < 0 ? Math.max(0.08, Math.abs(1 + (2 * blink) / slow) ** (slow > 0.2 ? 2 : 0.2)) : 1);
    const twitch = flick < 0 ? Math.sin((-flick / 0.24) * 6.283) * 7 : 0, lash = swish < 0 ? Math.sin((-swish / 1.3) * Math.PI) * 0.24 : 0;
    const g = gaze && Math.hypot(...gaze) > 1 ? gaze : [cat.dir * 60, 6], gl = Math.max(60, Math.hypot(...g));
    gx += ((g[0] * cat.dir) / gl - gx) * k * 0.5; gy += (g[1] / gl - gy) * k * 0.5;

    const p = pose, breathe = Math.sin(clock * 2.4) * 0.5;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);
    ctx.translate(VIEW.x, VIEW.y);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.save();
    const hidden = state === 'hoist' || state === 'duck' ? sunk(state, cat.t) : 0;
    if (hidden) { ctx.beginPath(); ctx.rect(-VIEW.x, -VIEW.y, VIEW.w, VIEW.y + 4); ctx.clip(); }
    ctx.translate(0, hidden - cat.liftNow);
    const [fat, tall] = give(state, cat.t, cat.k ?? 0);
    ctx.scale(Math.max(0.45, Math.abs(turn)) * (Math.sign(turn) || cat.dir) * fat, tall);
    if (cat.pitch || p.roll > 0.01) { const y = p.roll > 0.01 ? -20 : -36; ctx.translate(0, y); ctx.rotate((cat.pitch || 0) + p.roll * Math.PI); ctx.translate(0, -y); }

    // tail
    const back = p.face < 0.5, wide = 1 - p.face;
    const tx = p.hx - 13 * p.face, ty = p.hy - 5 + 9 * wide;
    let a = p.tail, x = tx, y = ty;
    const tail = [[x, y]];
    for (let i = 1; i <= 8; i++) {
      a += p.curl * 0.55 + Math.sin(clock * 2.6 - i * 0.6) * p.sway + Math.sin(clock * 9 - i * 0.7) * lash * (i / 8);
      x += Math.cos(a) * 7.2; y = Math.min(28 * wide - 4, y + Math.sin(a) * 7.2 * droop);
      tail.push([x, y]);
    }
    const raised = p.cy < -40 && !back;
    let paws = [];
    const arm = (g = 0, c = INK) => paws.push(limb(ctx, p.sx - wide * 10, p.sy + 6, p.cx, p.cy, 23, back ? -0.7 : 0.7, 11 + g, c));
    // the whole silhouette, `g` px fatter
    const shape = (g, ink, far) => {
      paws = [];
      ctx.strokeStyle = ink;
      ctx.lineWidth = 9 + g + p.puff * 9;
      ctx.beginPath();
      ctx.moveTo(...tail[0]);
      for (let i = 1; i < 8; i++) ctx.quadraticCurveTo(...tail[i], (tail[i][0] + tail[i + 1][0]) / 2, (tail[i][1] + tail[i + 1][1]) / 2);
      ctx.stroke();

      paws.push(limb(ctx, p.hx + 4 + wide * 6, p.hy + 4, p.bx, p.by, 21, -1, 11 + g, back ? ink : far));
      paws.push(limb(ctx, p.sx + 3 + wide * 8, p.sy + 6, p.dx, p.dy, 23, 0.7, 10 + g, back ? ink : far));

      // body
      ctx.strokeStyle = ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(p.hx, p.hy, 17.5 + g / 2, 17 + breathe + g / 2, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy + 1, 15 + g / 2, 16 + breathe + g / 2, 0, 0, 7); ctx.fill();
      ctx.lineWidth = 30 + g;
      ctx.beginPath(); ctx.moveTo(p.hx, p.hy); ctx.quadraticCurveTo((p.hx + p.sx) / 2, (p.hy + p.sy) / 2 + p.arch, p.sx, p.sy + 1); ctx.stroke();
      ctx.lineWidth = 20 + g;
      ctx.beginPath(); ctx.moveTo(p.sx + 2, p.sy - 2); ctx.lineTo(p.x - 3, p.y + 6); ctx.stroke();

      paws.push(limb(ctx, p.hx - wide * 9, p.hy + 4, p.ax, p.ay, 21, back ? 1 : -1, 13 + g, ink));
      if (!raised) arm(g, ink);

      // head
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.tilt);
      ctx.fillStyle = ctx.strokeStyle = ink;
      ctx.beginPath(); ctx.ellipse(0, 0, 19.5 + g / 2, 16.5 + g / 2, 0, 0, 7); ctx.fill();
      for (const s of [-1, 1]) {
        const e = s === ear ? twitch : 0;
        ctx.beginPath(); ctx.moveTo(s * 18.5, -3); ctx.lineTo(s * (16.5 + Math.max(0, -p.ear) * 10) + e, -27 + Math.abs(e) * 0.5 + Math.max(0, -p.ear) * 13 - p.ear * 1.5); ctx.lineTo(s * 3, -14); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 3 + g; ctx.stroke();
      }
      ctx.restore();
    };
    if (edge > 0.2) shape(edge, CHALK, CHALK);
    shape(0, INK, FAR);

    // the wool, only where the cat already is
    if (edge < 3) { // too small to see on the menu bar
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = wool ??= knitted(ctx);
      ctx.fillRect(-120, -200, 240, 236);
      ctx.globalCompositeOperation = 'source-over';
    }

    const front = raised ? null : paws.pop();
    for (const paw of paws) mitten(ctx, paw, p.face);
    if (front) mitten(ctx, front, p.face);

    if (p.face > 0.5) {
      // a strand of the same yarn for a collar
      ctx.strokeStyle = PINK; ctx.lineWidth = 4.5;
      const nx = p.x - 4, ny = p.y + 16;
      ctx.beginPath(); ctx.moveTo(nx - 9, ny - 2); ctx.quadraticCurveTo(nx + 1, ny + 5, nx + 11, ny - 1); ctx.stroke();
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.tilt);
      ctx.fillStyle = PINK;
      for (const s of [-1, 1]) { const e = s === ear ? twitch * 0.8 : 0; ctx.beginPath(); ctx.moveTo(s * 15.2, -12); ctx.lineTo(s * (14.6 + Math.max(0, -p.ear) * 9) + e, -21 + Math.abs(e) * 0.5 + Math.max(0, -p.ear) * 11 - p.ear * 1.5); ctx.lineTo(s * 8.5, -15); ctx.closePath(); ctx.fill(); }
      const fx = 2 + gx * 3, fy = gy * 2;
      for (const s of [-1, 1]) {
        const ex = fx + s * 8.2, ey = fy - 1.5;
        if (open < 0.2) {
          ctx.strokeStyle = BUTTER; ctx.lineWidth = 2;
          ctx.beginPath(); if (glad) ctx.arc(ex, ey + 3, 4.8, 3.5, 5.92); else ctx.arc(ex, ey - 1.5, 4.4, 0.4, 2.74); ctx.stroke(); // smiling or asleep
          continue;
        }
        ctx.fillStyle = BUTTER;
        ctx.beginPath(); ctx.ellipse(ex, ey, 5.4, 5.6 * open, 0, 0, 7); ctx.fill();
        ctx.fillStyle = FAR;
        ctx.beginPath(); ctx.ellipse(ex + gx * 2, ey + gy * 1.6, 1.5 + p.pupil * 2.4, (4 + p.pupil * 0.5) * open, 0, 0, 7); ctx.fill();
      }
      ctx.fillStyle = PINK;
      if (p.mouth > 0.1) { ctx.beginPath(); ctx.ellipse(fx, fy + 9.5, 4.6, 6 * p.mouth, 0, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(fx - 2.6, fy + 4); ctx.lineTo(fx + 2.6, fy + 4); ctx.lineTo(fx, fy + 6.8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = CHALK; ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (const s of [-1, 1]) for (const w of [-1, 1]) { ctx.moveTo(fx + s * 9, fy + 6 + w); ctx.lineTo(fx + s * 23, fy + 5 + w * 3.4); }
      ctx.stroke();
      ctx.restore();
    }
    if (raised) { arm(); mitten(ctx, paws.pop(), p.face); } // a paw in front of the face
    ctx.restore();

    ctx.globalCompositeOperation = 'destination-over';
    if (shadow && !cat.ledge && !['climb', 'claw', 'drop', 'reach', 'leap', 'scale', 'mount', 'slip', 'fumble'].includes(state)) {
      ctx.fillStyle = shadow;
      ctx.beginPath(); ctx.ellipse(-2 * cat.dir, 1, Math.max(24, 44 - cat.liftNow * 0.25), 5.5, 0, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // at rest it only breathes. A blink or a twitch is worth a few more frames
    return wait = QUICK.has(state) ? 0 : calm && !(blink < 0.07 || flick < 0.07 || swish < 0) ? 70 : 33;
  };
}

export const drawBall = (canvas, r = 25) => {
  const ctx = canvas.getContext('2d'), size = r * 2 + 6;
  canvas.width = canvas.height = size * 2;
  ctx.scale(2, 2);
  ctx.translate(size / 2, size / 2);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
  ctx.fillStyle = BUTTER; ctx.fill(); ctx.strokeStyle = '#d99c14'; ctx.lineWidth = 3; ctx.stroke();
  ctx.clip();
  ctx.lineWidth = 2;
  for (const [turn, off] of [[0.5, 12], [2.5, 14], [4.4, 15]]) {
    ctx.save(); ctx.rotate(turn);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-r * 1.1, 0, off + i * 6.5, -0.95, 0.95); ctx.stroke(); }
    ctx.restore();
  }
};
