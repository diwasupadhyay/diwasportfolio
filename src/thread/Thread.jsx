import { useEffect, useRef } from 'react';
import { calm } from '@/knit/useFabric';
import { buildRoute, reached } from './route';
import { loose } from './state';
import { paintYarn } from './yarn';

const INK = '#f0405e', SHADE = '#c9284a';

/* The yarn that leaves the jumper, runs the length of the page and is knitted up again at the end.
   The canvas is a window that travels down the page with the scroll, so it can never lag behind it. */
export default function Thread() {
  const ref = useRef(null), ballRef = useRef(null);

  useEffect(() => {
    const canvas = ref.current, root = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const still = calm();
    let route = null, off = null, tip = -1, spin = 0, frame = 0, last = 0, tall = 0, wide = 0, thick = 7, lastScroll = -1, busy = 0, visibleH = 0, high = 0, top = -1e6, stale = true, inked = 0, crimped = false;
    let mouse = null, rippling = false;

    const measure = () => {
      const width = root.clientWidth, view = window.innerHeight;
      // phone browsers change height as the address bar hides, that is not worth a redraw
      if (width !== wide || Math.abs(view - visibleH) > 140) {
        visibleH = view;
        wide = width;
        tall = Math.round(view * 1.7);
        const ratio = Math.min(window.devicePixelRatio || 1, width < 900 ? 2 : 1.5);
        canvas.style.height = `${tall}px`;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(tall * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        thick = width < 900 ? 5 : 8;
      }
      high = root.offsetHeight;
      stale = true;
      route = buildRoute(root, visibleH);
      tip = Math.min(tip, route.pts.length - 1);
      off = new Float32Array(route.pts.length * 4); // offset x, y and speed x, y
      wake();
    };

    // drawn once, after that it is only moved, turned and scaled
    const ballEl = ballRef.current;
    const wind = () => {
      const c = ballEl.getContext('2d'), r = 40;
      ballEl.width = ballEl.height = 192;
      c.setTransform(2, 0, 0, 2, 96, 96);
      c.fillStyle = INK; c.strokeStyle = SHADE;
      c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
      c.lineWidth = 3; c.stroke();
      c.clip();
      c.lineWidth = 2.4;
      c.beginPath();
      for (const turn of [0, 2.1, 4.2]) {
        for (let i = 0; i < 4; i++) {
          const a = r * (1.05 + i * 0.24), cx = Math.cos(turn) * r * 1.25, cy = Math.sin(turn) * r * 1.25;
          c.moveTo(cx + a * Math.cos(turn + 2.2), cy + a * Math.sin(turn + 2.2));
          c.arc(cx, cy, a, turn + 2.2, turn + 4.1);
        }
      }
      c.stroke();
    };
    wind();
    // while it rests at the bottom of the window it is pinned there, so the browser keeps it still
    const ball = (x, y, r, pinned = false) => {
      ballEl.style.position = pinned ? 'fixed' : '';
      ballEl.style.transform = r < 2 ? 'scale(0)' : `translate3d(${x}px, ${y}px, 0) rotate(${spin}rad) scale(${r / 40})`;
    };

    // yarn that has just been pulled out of a row still holds the shape of the stitches
    const crimp = (x0, y0, x1, y1, droop = 0.28) => {
      const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(8, Math.round(d / 4));
      const sag = Math.min(150, d * droop);
      const at = (i) => {
        const t = i / n, w = Math.sin(i * 0.85) * thick * 0.8 * (1 - t) ** 0.6;
        const nx = (y1 - y0) / (d || 1), ny = -(x1 - x0) / (d || 1);
        return [x0 + (x1 - x0) * t + nx * w, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag + ny * w];
      };
      ctx.lineJoin = 'round';
      for (const [w, c] of [[thick + 2, SHADE], [thick - 1, INK]]) {
        ctx.beginPath();
        for (let i = 0; i <= n; i++) ctx.lineTo(...at(i));
        ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke();
      }
    };

    const loop = (now) => {
      frame = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); // the first frame can predate the timer
      last = now;
      const scroll = window.scrollY;
      const { pts, marks } = route;
      const furthest = high - tall;
      let whole = stale || tip < 0;
      if (scroll < top + (top > 0 ? 40 : 0) || scroll + visibleH > top + tall - (top < furthest ? 40 : 0)) {
        const ahead = scroll < lastScroll ? 0.62 : 0.08; // more room on the side it is heading for
        top = Math.max(0, Math.min(furthest, scroll - visibleH * ahead));
        whole = true;
      }
      stale = false;
      const target = still ? pts.length - 1 : reached(marks, scroll);
      const before = tip;
      if (tip < 0 || Math.abs(target - tip) > 1600) tip = target;
      tip += (target - tip) * (1 - Math.exp(-dt * 8));
      if (Math.abs(target - tip) < 0.3) tip = target;
      spin += (tip - before) * 0.09;

      // pluck: a passing pointer drags nearby yarn, neighbours pull each other back
      let energy = 0;
      const end = Math.floor(tip);
      const fast = mouse && !still ? Math.hypot(mouse.dx, mouse.dy) : 0;
      for (let i = 1; (rippling || fast > 0.5) && i < end; i++) {
        const y = pts[i][1];
        if (y < top - 60 || y > top + tall + 60) continue;
        const j = i * 4;
        if (fast > 0.5) {
          const ex = pts[i][0] + off[j] - mouse.x, ey = y + off[j + 1] - mouse.y, d2 = ex * ex + ey * ey;
          if (d2 < 2600) { rippling = true; const f = (1 - d2 / 2600) * 0.32; off[j + 2] += mouse.dx * f; off[j + 3] += mouse.dy * f; }
        }
        if (!rippling) continue;
        const near = i + 1 < end ? j + 4 : j;
        off[j + 2] = (off[j + 2] + (off[j - 4] + off[near] - 2 * off[j]) * 0.42 - off[j] * 0.035) * 0.93;
        off[j + 3] = (off[j + 3] + (off[j - 3] + off[near + 1] - 2 * off[j + 1]) * 0.42 - off[j + 1] * 0.035) * 0.93;
        energy += Math.abs(off[j + 2]) + Math.abs(off[j + 3]);
      }
      for (let j = 4; rippling && j < end * 4; j += 4) {
        off[j] = Math.max(-46, Math.min(46, off[j] + off[j + 2]));
        off[j + 1] = Math.max(-46, Math.min(46, off[j + 1] + off[j + 3]));
      }
      if (rippling && energy < 0.6) { rippling = false; stale = true; off.fill(0); }
      if (mouse) mouse.dx = mouse.dy = 0;

      // usually only the few new inches of yarn need paint
      const { hero, foot } = loose;
      const loosened = !still && (hero.on || foot.on);
      if (whole || rippling || loosened || crimped || end < inked) {
        ctx.clearRect(0, 0, wide, tall);
        canvas.style.transform = `translate3d(0, ${top}px, 0)`;
        inked = 0;
      }
      crimped = loosened;
      const SIZE = 22; // short pieces, so a loop lies over itself properly
      for (let a = inked; a < end; a += SIZE) {
        const b = Math.min(end, a + SIZE), ya = pts[a][1], yb = pts[b][1];
        if (Math.max(ya, yb) < top - 60 || Math.min(ya, yb) > top + tall + 60) continue;
        paintYarn(ctx, pts, a, b, thick, INK, SHADE, top, off);
      }
      inked = end;

      if (!still) {
        const big = wide < 900 ? 22 : Math.max(24, Math.min(40, wide * 0.0215));
        const restY = Math.min(scroll + visibleH - big - 16, route.hero.bottom - big - 16);
        const done = tip / (pts.length - 1);
        if (hero.on) {
          const r = 8 + (big - 8) * hero.wound;
          // along the unravelling edge, then down the margin, so it never crosses the words or photo
          const margin = wide - (wide < 900 ? 8 : 22), edgeY = hero.y - top;
          crimp(hero.x, edgeY, margin, edgeY, 0);
          crimp(margin, edgeY, margin, restY - top, 0);
          crimp(margin, restY - top, route.hero.x, restY - top, 0.05);
          spin = hero.wound * 40;
          ball(route.hero.x, visibleH - big - 16, r, true);
        } else if (hero.wound >= 1 || scroll > route.hero.bottom - visibleH) {
          const i = Math.floor(tip), p = pts[i];
          const r = big - (big - 18) * done;
          if (foot.on) {
            const by = Math.min(foot.y + 90, route.foot.b - 40);
            crimp(foot.x, foot.y - top, wide * 0.82, by - top);
            ball(wide * 0.82, by, r * (1 - foot.wound));
          } else if (foot.wound < 1) {
            // hand over from the resting place to the line without a jump
            const mix = Math.min(1, tip / 14);
            ball(p[0], restY + (p[1] - restY) * mix, r);
          } else ball(0, 0, 0);
        } else ball(0, 0, 0);
      }

      const moving = scroll !== lastScroll || tip !== target || energy > 0.6;
      lastScroll = scroll;
      busy = moving ? 20 : busy - 1;
      if (busy > 0) frame = requestAnimationFrame(loop);
    };

    function wake() {
      busy = 20;
      if (!frame && route) { last = performance.now(); frame = requestAnimationFrame(loop); }
    }
    const move = (e) => {
      if (e.pointerType === 'touch') return;
      const x = e.clientX, y = e.clientY + window.scrollY;
      if (mouse) { mouse.dx += Math.max(-30, Math.min(30, x - mouse.x)); mouse.dy += Math.max(-30, Math.min(30, e.clientY - mouse.cy)); }
      else mouse = { dx: 0, dy: 0 };
      Object.assign(mouse, { x, y, cy: e.clientY });
      wake();
    };

    const size = new ResizeObserver(measure);
    size.observe(root);
    document.fonts.ready.then(() => route && measure());
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      route = null;
      size.disconnect();
      window.removeEventListener('scroll', wake);
      window.removeEventListener('pointermove', move);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} className="thread" aria-hidden="true" />
      <canvas ref={ballRef} className="thread-ball" aria-hidden="true" style={{ transform: 'scale(0)' }} />
    </>
  );
}
