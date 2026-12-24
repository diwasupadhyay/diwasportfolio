import { useEffect, useRef } from 'react';
import { calm } from '@/knit/useFabric';
import { SHAPES, pen } from './route';
import { paintYarn } from './yarn';

const BLEED = 134; // room around the box for antennas, stands and speech tails

/* Draws an object around whatever it wraps, in one length of yarn, when it scrolls into view.
   The yarn only ever grows, so each frame paints just the new piece. */
export default function YarnFrame({ shape, children }) {
  const box = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    const el = box.current, ctx = canvas.current.getContext('2d');
    let pts = [], frame = 0, done = calm() ? 1 : 0, start = 0, painted = 0, ink = '', shade = '';

    const draw = () => {
      const to = Math.floor((pts.length - 1) * done);
      for (; painted < to; painted = Math.min(to, painted + 20)) paintYarn(ctx, pts, painted, Math.min(to, painted + 20), 9, ink, shade);
    };
    const step = (now) => {
      start ||= now;
      const k = Math.min(1, (now - start) / 1900);
      done = 1 - (1 - k) ** 2.2;
      draw();
      if (k < 1) frame = requestAnimationFrame(step);
    };
    const measure = () => {
      const w = el.offsetWidth, h = el.offsetHeight, ratio = Math.min(window.devicePixelRatio || 1, w > 420 ? 1.5 : 2);
      canvas.current.width = (w + BLEED * 2) * ratio;
      canvas.current.height = (h + BLEED * 2) * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, BLEED * ratio, BLEED * ratio);
      const style = getComputedStyle(el);
      ink = style.getPropertyValue('--ink');
      shade = style.getPropertyValue('--shade');
      const p = pen(), q = { l: -4, t: -4, r: w + 4, b: h + 4, rad: parseFloat(style.borderTopLeftRadius) + 4 }; // the yarn lies 4px outside the edge
      p.start(w / 2, q.t);
      SHAPES[shape](p, q, window.innerWidth < 900);
      pts = p.pts;
      painted = 0;
      draw();
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || done) return;
      seen.disconnect();
      frame = requestAnimationFrame(step);
    }, { threshold: 0.35 });
    seen.observe(el);
    return () => { cancelAnimationFrame(frame); size.disconnect(); seen.disconnect(); };
  }, [shape]);

  return (
    <div ref={box} className={`demo demo-${shape}`}>
      {children}
      <canvas ref={canvas} className="yarn-frame" aria-hidden="true" />
    </div>
  );
}
