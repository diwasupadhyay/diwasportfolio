import { useEffect } from 'react';
import { createFabric } from './fabric';
import { makeChart } from './chart';

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Runs a scene on a canvas. A scene is a plain object:
   layout(base, cell)            draws the parts that stay put
   step(chart, dt, input)        draws the parts that move, on a fresh copy of the base.
                                 Returns false when nothing in it has changed, 'slow' when
                                 only the wear and tear has, which does not need every frame
   left(total)                   how many stitches are still knitted
   press(input) / drag / release pointer hooks, in stitches. A press that returns false hit nothing */
export function useFabric(ref, makeScene, onFail) {
  useEffect(() => {
    let stop = null, begun = false;
    const start = () => {
      if (begun) return;
      begun = true;
      near.disconnect();
      stop = run(ref.current, makeScene, onFail);
    };
    // compiling the shader is slow, so it waits until the canvas is close or the browser has nothing else to do
    const near = new IntersectionObserver(([entry]) => entry.isIntersecting && start(), { rootMargin: '100% 0px' });
    near.observe(ref.current);
    const idle = window.requestIdleCallback?.(start);
    return () => { begun = true; near.disconnect(); window.cancelIdleCallback?.(idle); stop?.(); };
  }, [ref, makeScene, onFail]);
}

function run(canvas, makeScene, onFail) {
  const fabric = createFabric(canvas);
  if (!fabric) { onFail?.(); return null; }
  const still = calm();
  const scene = makeScene({ still });
  const pointer = { x: -999, y: -999, tx: -999, ty: -999, pullX: 0, pullY: 0, inside: false, down: false };
  let base, chart, cell, frame = 0, timer = 0, last = 0, gone = false, shown = -1, stale = true, seen = false, poke = [0, 0, 99];

  const layout = () => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const cols = Math.round(Math.max(72, Math.min(136, width / (width < 700 ? 5 : 14))));
    const w = width / cols;
    cell = { w, h: w * 0.8 };
    const rows = Math.ceil(height / cell.h);
    base = makeChart(cols, rows);
    chart = makeChart(cols, rows);
    fabric.resize(width, height, Math.min(window.devicePixelRatio || 1, width < 900 ? 2 : 1.5));
    scene.layout(base, cell, { width, height });
    stale = true;
  };

  const input = () => ({ col: pointer.tx / cell.w, row: pointer.ty / cell.h, inside: pointer.inside, down: pointer.down });

  const halt = () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  const next = () => { frame = requestAnimationFrame(loop); };
  const wake = () => { if (seen) { halt(); next(); } };
  const loop = (now) => {
    const dt = Math.min(0.12, Math.max(0.001, (now - last) / 1000)); // the first frame can predate the timer
    last = now;
    const ease = 1 - Math.exp(-dt * 12);
    const dx = pointer.tx - pointer.x, dy = pointer.ty - pointer.y;
    if (Math.abs(dx) > 400 || pointer.x < -900) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
    else { pointer.x += dx * ease; pointer.y += dy * ease; }
    pointer.pullX += ((still ? 0 : dx * 0.35) - pointer.pullX) * ease;
    pointer.pullY += ((still ? 0 : dy * 0.35) - pointer.pullY) * ease;
    poke[2] += dt;

    // a still jumper costs nothing: draw only when a stitch, the pointer or the loose edge has moved
    chart.cells.set(base.cells);
    const changed = scene.step(chart, dt, input()), fresh = changed !== false || stale;
    const left = scene.left(chart.cols * chart.rows);
    const busy = Math.abs(dx) + Math.abs(dy) + Math.abs(pointer.pullX) + Math.abs(pointer.pullY) > 0.3 || poke[2] < 2.5;
    // marks that fade and yarn that lies still are only looked at now and then
    if (busy || left !== shown || changed === true || stale) next();
    else timer = setTimeout(next, 75);
    if (!fresh && !busy && left === shown) return;
    shown = left;
    stale = false;
    fabric.draw(chart, cell, {
      left,
      fresh,
      loops: scene.loops?.() ?? false,
      moving: !still,
      pointer: [pointer.x, pointer.y, pointer.pullX, pointer.pullY],
      poke,
    });
  };

  const place = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = e.clientX - r.left;
    pointer.ty = e.clientY - r.top;
  };
  const move = (e) => {
    place(e);
    pointer.inside = true;
    if (pointer.down) { scene.drag?.(base, input()); stale = true; }
  };
  const down = (e) => {
    place(e);
    pointer.inside = true;
    if (e.pointerType === 'touch') return; // it may be the start of a scroll, so wait for the finger to lift
    if (press() === false) return;
    pointer.down = true;
    if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId);
  };
  const press = () => {
    if (scene.press?.(base, input()) === false) return false;
    poke = [pointer.tx, pointer.ty, 0];
    stale = true;
  };
  const up = (e) => {
    pointer.down = false;
    if (e.type === 'pointerup' && e.pointerType === 'touch') { place(e); press(); wake(); }
    if (e.pointerType !== 'mouse') leave();
    scene.release?.();
  };
  const leave = () => {
    if (pointer.down) return;
    pointer.inside = false;
    pointer.tx = pointer.ty = pointer.x = pointer.y = -999;
    stale = true;
  };
  // a finger only holds on when the scene says there is something to hold, otherwise the page scrolls
  const touch = (e) => {
    const r = canvas.getBoundingClientRect(), t = e.touches[0];
    if (scene.grabs?.({ col: (t.clientX - r.left) / cell.w, row: (t.clientY - r.top) / cell.h })) e.preventDefault();
  };
  const lost = (e) => { e.preventDefault(); seen = false; halt(); onFail?.(); };

  const size = new ResizeObserver(layout);
  size.observe(canvas);
  layout();
  document.fonts.ready.then(() => !gone && layout());
  const watcher = new IntersectionObserver(([entry]) => {
    halt();
    seen = entry.isIntersecting;
    if (seen) { last = performance.now(); next(); }
  });
  watcher.observe(canvas);
  const events = { pointermove: move, pointerdown: down, pointerup: up, pointercancel: up, pointerleave: leave, touchstart: touch, webglcontextlost: lost };
  for (const [name, fn] of Object.entries(events)) canvas.addEventListener(name, fn, { passive: false });
  window.addEventListener('scroll', wake, { passive: true });
  canvas.addEventListener('pointermove', wake);
  canvas.addEventListener('pointerdown', wake);
  return () => {
    gone = true; seen = false;
    halt();
    window.removeEventListener('scroll', wake);
    canvas.removeEventListener('pointermove', wake);
    canvas.removeEventListener('pointerdown', wake);
    size.disconnect();
    watcher.disconnect();
    for (const [name, fn] of Object.entries(events)) canvas.removeEventListener(name, fn);
  };
}

/* Where the loose end is, in px inside the canvas. Rows are worked left to right, then back. */
export const looseEnd = (left, cols, cell) => {
  const n = Math.max(0, Math.ceil(left) - 1);
  const row = Math.floor(n / cols), along = n % cols;
  return { x: ((row % 2 ? cols - 1 - along : along) + 0.5) * cell.w, y: (row + 1.6) * cell.h };
};
