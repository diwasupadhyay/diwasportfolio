import { useEffect, useRef, useState } from 'react';
import { bar, createGaze } from '@/cat/brain';
import { TIPS, mayTalk, reading, talking } from '@/cat/lines';
import { VIEW, createSkin } from '@/cat/draw';
import { calm } from '@/knit/useFabric';

const SIZE = bar.size, W = 32, H = 34; // the button is W by H, the drawing hangs out of it
const PERCHES = '.demo, .swatch, .shirt, .papers article, .care, .photo'; // things with a top edge worth sitting on

// one for each pet, in turn
const PETTED = ['Meow. Now try ↑ ↑ ↓ ↓ ← → ← → on your keyboard.', 'Purr. Point at a demo and I will explain it', 'There is a box at the bottom that knits your name'];

/* The same cat, walking along the top of the menu bar. How far along is how far down the page you are.
   It runs only while you scroll. Stop for a moment and it washes, dozes off, or jumps up onto something you are looking at. */
export default function Cat() {
  const walker = useRef(null), bubble = useRef(null);
  const [says, setSays] = useState('');
  const petted = useRef(0), pets = useRef(0);

  useEffect(() => {
    const canvas = walker.current.querySelector('canvas'), ctx = canvas.getContext('2d'), skin = createSkin(), gaze = createGaze(), mouse = { x: 0, y: 0, on: false, idle: 9, fast: 0 }, still = calm();
    const cat = { state: 'sit', t: 0, dir: 1, walked: 0, speedNow: 0, liftNow: 0 };
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * SIZE;
    canvas.width = VIEW.w * ratio; canvas.height = VIEW.h * ratio;
    canvas.style.cssText = `width:${VIEW.w * SIZE}px;height:${VIEW.h * SIZE}px;left:${W / 2 - VIEW.x * SIZE}px;top:${H - VIEW.y * SIZE}px`;
    let room = 0, wide = 0, mid = 0, frame = 0, last = 0, x = null, turned = 9, idle = 0, rest = 0, hop = null, px = 0, py = 0, at = null, wait = 1, timer = 0, stamp = 0, put = '', arriving = '', look = 0;
    const told = new Map(); // when each tip was last given
    // the thing on screen, and not under another card
    const shown = (el) => {
      const b = el.getBoundingClientRect(), y = Math.max(b.top + 20, Math.min(window.innerHeight / 2, b.bottom - 20));
      return b.top < window.innerHeight - 220 && b.bottom > 220 && el.contains(document.elementFromPoint(b.left + b.width / 2, y));
    };
    const tell = ([, line], wait) => {
      const now = performance.now() / 1000;
      if (document.documentElement.dataset.cat !== 'dock' || bubble.current.textContent || !mayTalk(now + wait)) return;
      told.set(line, now); setSays(line); wake();
    };
    // pointing at something asks about it, so that does not wait out the whole silence
    const ask = (e) => {
      const tip = TIPS.find(([what]) => e.target.closest?.(what));
      if (tip && performance.now() / 1000 - (told.get(tip[1]) ?? -99) > 40) tell(tip, 4);
    };
    // px and py are how far it is from its spot on the bar
    const jump = (dx, dy, then) => { hop = { fx: px, fy: py, dx, dy, then, t: 0 }; if (Math.abs(dx - px) > 4) cat.dir = dx < px ? -1 : 1; };
    const findPerch = () => {
      const r = walker.current.getBoundingClientRect(), high = window.innerHeight;
      const free = [...document.querySelectorAll(PERCHES)].map((el) => [el, el.getBoundingClientRect()])
        .filter(([, b]) => b.top > 70 && b.top < high - 190 && b.right > 30 && b.left < window.innerWidth - 30)
        .filter(([el, b]) => el.contains(document.elementFromPoint(b.left + b.width / 2, b.top + 24))).map(([, b]) => b); // not under another card
      const b = free[Math.floor(Math.random() * free.length)];
      return b && [b.left + b.width * (0.2 + Math.random() * 0.6) - (r.left + W / 2), b.top - r.bottom + 3];
    };
    const measure = () => {
      room = document.documentElement.scrollHeight - window.innerHeight;
      const el = walker.current.parentElement;
      wide = el.offsetWidth; mid = el.getBoundingClientRect().left;
    };
    const set = (state) => { if (cat.state !== state) { cat.state = state; cat.t = 0; } };
    const next = (ms) => {
      if (ms) timer = setTimeout(() => { frame = requestAnimationFrame(loop); }, ms - 8);
      else frame = requestAnimationFrame(loop);
    };
    const wake = () => { cancelAnimationFrame(frame); clearTimeout(timer); next(0); };
    // a room hands the cat over: where it is on the bar, and whether it landed there or has to climb up from behind
    bar.take = (at, dir, how) => {
      if (at !== null) x = at;
      cat.dir = dir; cat.act = null; cat.speedNow = 0; cat.t = 0; idle = turned = 0;
      cat.state = arriving = how ?? 'sit'; cat.snap = true;
      wake();
    };
    const loop = (now) => {
      const where = document.documentElement.dataset.cat;
      const dt = Math.min(0.09, Math.max(0.001, (now - last) / 1000));
      last = now;
      const goal = room > 0 ? Math.min(1, window.scrollY / room) * wide : 0;
      x ??= goal;
      if (arriving && cat.t > (arriving === 'hoist' ? 1 : 0.34)) arriving = '';
      const most = 460 * SIZE * dt; // it runs, it does not fly
      const step = arriving ? 0 : Math.max(-most, Math.min(most, (goal - x) * (1 - Math.exp(-dt * 9))));
      x += step;
      turned += dt; cat.t += dt; idle += dt;
      const scrolled = window.scrollY !== at;
      at = window.scrollY;
      if (hop) {
        hop.t += dt;
        const k = Math.min(1, Math.max(0, (hop.t - 0.26) / 0.5)), dy = hop.dy - hop.fy, high = Math.max(20, dy < 0 ? -dy * 0.42 : 0);
        cat.k = k; cat.pitch = k > 0 && k < 1 ? Math.max(-0.75, Math.min(0.6, Math.atan2(dy - 4 * high * (1 - 2 * k), Math.max(60, Math.abs(hop.dx - hop.fx))) * 0.75)) : 0;
        px = hop.fx + (hop.dx - hop.fx) * k;
        py = hop.fy + dy * k - 4 * high * k * (1 - k);
        set(hop.t < 0.26 ? 'crouch' : k < 1 ? 'leap' : 'land');
        if (hop.t > 0.98) { px = hop.dx; py = hop.dy; set(hop.then); hop = null; idle = 0; }
      } else if (px || py) {
        if (scrolled || where !== 'dock') jump(0, 0, 'sit'); // whatever it sat on is leaving
      }
      const place = `translate3d(${(x + px).toFixed(1)}px, ${py.toFixed(1)}px, 0)`, moved = place !== put;
      if (moved) walker.current.style.transform = put = place;
      // the hint follows it, and leans inwards near either end of the bar
      if (bubble.current.textContent) bubble.current.style.transform = `${place} translateX(${-100 * Math.min(1, Math.max(0, x / (wide || 1)))}%)`;
      if (where !== 'dock') { px = py = 0; hop = null; return; } // it is somewhere else on the page, and will be handed back
      const speed = Math.abs(step) / dt / SIZE;
      cat.speedNow = cat.speedNow + (speed - cat.speedNow) * 0.2;
      const gap = goal - x;
      if (Math.abs(gap) > 3 && turned > 0.4 && Math.sign(gap) !== cat.dir) { cat.dir = Math.sign(gap); turned = 0; }
      if (hop || arriving) { cat.speedNow = 0; }
      else if (petted.current) { set(petted.current > 2 ? 'belly' : 'pet'); idle = 0; if (cat.t > (petted.current > 2 ? 3.4 : 2.4)) petted.current = 0; }
      else if (Math.abs(gap) > 0.8 && !py && !arriving) { idle = 0; rest = 0; cat.speedNow = Math.max(30, cat.speedNow); cat.walked += Math.max(Math.abs(step) / SIZE, 40 * dt); set(cat.speedNow > 180 ? 'run' : 'walk'); }
      else if (idle > 0.25) {
        const plan = still ? ['sit'] : ['sit', 'groom', 'watch', 'spin', 'loaf', 'rake', 'sneeze', 'belly', 'yawn', 'nap', 'stretch'], time = { spin: 2.2, rake: 2.5, belly: 3.4, sit: 2.5, groom: 4.2, watch: 3, loaf: 6, sneeze: 1.3, yawn: 1.6, nap: 12, stretch: 1.8 };
        if (!plan.includes(cat.state)) set(plan[rest = 0]);
        else if (cat.t > time[cat.state]) {
          rest = (rest + 1) % plan.length; cat.t = 0; set(plan[rest]);
          if (--wait <= 0 && !still) {
            wait = py ? 1 : 4;
            const spot = py ? [0, 0] : findPerch();
            if (spot) jump(...spot, 'sit');
          }
        }
      }
      mouse.idle += dt;
      if (!hop && idle > 1 && now > look && !document.activeElement?.matches('input, textarea, select')) {
        look = now + 1500;
        const tip = TIPS.find(([what, line]) => !told.has(line) && [...document.querySelectorAll(what)].some(shown));
        if (tip) tell(tip, 0);
      }
      const seen = gaze(dt, [mid + x + px + cat.dir * 18, window.innerHeight - 110 + py], cat.dir, mouse, null, 110);
      const rate = skin(ctx, cat, dt, ratio, { edge: 7, gaze: seen });
      next(moved || hop || scrolled || Math.abs(goal - x) > 0.8 ? 0 : rate);
    };
    measure();
    const size = new ResizeObserver(measure);
    size.observe(document.body);
    const move = (e) => {
      if (e.pointerType === 'touch') return;
      mouse.fast = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) / Math.max(4, e.timeStamp - stamp);
      stamp = e.timeStamp; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; mouse.idle = 0;
    };
    const events = { scroll: wake, pointermove: move, pointerdown: wake, pointerover: ask, focusin: ask };
    for (const [name, fn] of Object.entries(events)) window.addEventListener(name, fn, { passive: true });
    next(0);
    return () => {
      cancelAnimationFrame(frame); clearTimeout(timer); size.disconnect();
      bar.take = null;
      for (const [name, fn] of Object.entries(events)) window.removeEventListener(name, fn);
    };
  }, []);

  useEffect(() => {
    if (!says) return;
    talking(performance.now() / 1000 + reading(says));
    const id = setTimeout(() => setSays(''), reading(says) * 1000);
    return () => clearTimeout(id);
  }, [says]);

  return (
    <div className="dock-cat">
      <button type="button" ref={walker} onClick={() => { petted.current++; if (mayTalk(performance.now() / 1000)) setSays(PETTED[pets.current++ % PETTED.length]); }} aria-label="Pet the cat"><canvas /></button>
      <p ref={bubble} role="status">{says}</p>
    </div>
  );
}
