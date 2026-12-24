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
    let room = 0, wide = 0, mid = 0, frame = 0, last = 0, x = null, turned = 9, idle = 0, rest = 0, hop = null, px = 0, py = 0, at = null, wait = 1, timer = 0, stamp = 0, put = '', arriving = '', look = 0, showing = null, base = 0, perch = null;
    const told = new Map(); // when each tip was last given
    // what is drawn at a point, leaving out the cat itself
    const under = (x, y) => document.elementsFromPoint(x, y).find((e) => !walker.current.contains(e));
    // the thing on screen, not under another card, and its own card not still sliding in
    const shown = (el) => {
      const low = window.innerHeight - 100, card = el.closest('.stage'), c = card?.getBoundingClientRect(), css = card && getComputedStyle(card);
      if (c && (c.top > low / 2 || c.bottom < low / 2 || (css.position === 'sticky' && c.top > parseFloat(css.top) + 4))) return false;
      const b = el.getBoundingClientRect(), top = Math.max(0, b.top), end = Math.min(low, b.bottom);
      return end - top > 0.6 * Math.min(b.height, low) && [top + 12, end - 12].every((y) => el.contains(under(b.left + b.width / 2, y)));
    };
    const inView = ([what]) => [...document.querySelectorAll(what)].some(shown);
    const tell = (tip, wait) => {
      const line = tip[1];
      const now = performance.now() / 1000;
      if (document.documentElement.dataset.cat !== 'dock' || bubble.current.textContent || !mayTalk(now + wait)) return;
      told.set(line, now); showing = tip; setSays(line);
      if (!still && !hop && !arriving) set('cheer'); // a paw up: over here
      wake();
    };
    // pointing at something asks about it, so that does not wait out the whole silence
    const ask = (e) => {
      if (idle < 0.25) return; // the page is moving under the pointer
      const tip = TIPS.find(([what]) => e.target.closest?.(what));
      if (tip && performance.now() / 1000 - (told.get(tip[1]) ?? -99) > 40 && inView(tip)) tell(tip, 4);
    };
    // px and py are how far it is from its spot on the bar
    const jump = (dx, dy, then) => { hop = { fx: px, fy: py, dx, dy, then, t: 0 }; if (Math.abs(dx - px) > 4) cat.dir = dx < px ? -1 : 1; };
    const findPerch = () => {
      const r = walker.current.getBoundingClientRect(), high = window.innerHeight;
      const free = [...document.querySelectorAll(PERCHES)].map((el) => [el, el.getBoundingClientRect()])
        .filter(([, b]) => b.top > 150 && b.top < high - 190 && b.right > 30 && b.left < window.innerWidth - 30)
        .filter(([el, b]) => el.contains(under(b.left + b.width / 2, b.top + 24))); // not under another card
      const [el, b] = free[Math.floor(Math.random() * free.length)] ?? [];
      perch = b && { el, x: b.left, y: b.top };
      return b && [b.left + b.width * (0.2 + Math.random() * 0.6) - (r.left + W / 2), b.top - r.bottom + 3];
    };
    const perchMoved = () => { const b = perch.el.getBoundingClientRect(); return Math.hypot(b.left - perch.x, b.top - perch.y) > 14; }; // more than a hover tilt
    const measure = () => {
      room = document.documentElement.scrollHeight - window.innerHeight;
      const el = walker.current.parentElement;
      const b = el.getBoundingClientRect();
      const shifted = perch && b.top !== base;
      if (shifted) { py += base - b.top; perch.x = Infinity; } // the bar moved, so the way home did too
      wide = el.offsetWidth; mid = b.left; base = b.top; put = '';
      if (shifted) { cancelAnimationFrame(frame); clearTimeout(timer); loop(performance.now()); } // before it is painted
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
      cancelAnimationFrame(frame); clearTimeout(timer);
      queueMicrotask(() => loop(performance.now())); // drawn in this same frame, so it never shows up where it last was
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
      if (scrolled) idle = 0;
      const lost = (scrolled || where !== 'dock' || (perch && perchMoved())) && (hop ? hop.dy : px || py); // whatever it sat on, or was jumping to, is leaving
      if (lost) { jump(0, 0, 'sit'); hop.t = 0.26; perch = null; }
      if (hop) {
        hop.t += dt;
        const k = Math.min(1, Math.max(0, (hop.t - 0.26) / 0.5)), dy = hop.dy - hop.fy, high = Math.max(20, dy < 0 ? -dy * 0.42 : 0);
        cat.k = k; cat.pitch = k > 0 && k < 1 ? Math.max(-0.75, Math.min(0.6, Math.atan2(dy - 4 * high * (1 - 2 * k), Math.max(60, Math.abs(hop.dx - hop.fx))) * 0.75)) : 0;
        px = hop.fx + (hop.dx - hop.fx) * k;
        py = hop.fy + dy * k - 4 * high * k * (1 - k);
        set(hop.t < 0.26 ? 'crouch' : k < 1 ? 'leap' : 'land');
        if (hop.t > 0.98) { px = hop.dx; py = hop.dy; set(hop.then); hop = null; idle = 0; }
      }
      const place = `translate3d(${(x + px).toFixed(1)}px, ${py.toFixed(1)}px, 0)`, moved = place !== put;
      if (moved) {
        walker.current.style.transform = put = place;
        // the hint follows it, leans inwards near either end of the bar, and stays 8px inside the window
        const sx = mid + x + px, w = document.documentElement.clientWidth;
        bubble.current.style.transform = `translate(${(x + px).toFixed(1)}px, max(${py.toFixed(1)}px, calc(${74 - base}px + 100%))) translateX(clamp(${(8 - sx).toFixed(1)}px, ${(-100 * Math.min(1, Math.max(0, (sx - mid) / (wide || 1)))).toFixed(1)}%, calc(${(w - 8 - sx).toFixed(1)}px - 100%)))`;
      }
      if (where !== 'dock') { px = py = 0; hop = null; return; } // it is somewhere else on the page, and will be handed back
      const speed = Math.abs(step) / dt / SIZE;
      cat.speedNow = cat.speedNow + (speed - cat.speedNow) * 0.2;
      const gap = goal - x;
      if (Math.abs(gap) > 3 && turned > 0.4 && Math.sign(gap) !== cat.dir) { cat.dir = Math.sign(gap); turned = 0; }
      if (hop || arriving) { cat.speedNow = 0; }
      else if (petted.current) { set(petted.current > 2 ? 'belly' : 'pet'); idle = 0; if (cat.t > (petted.current > 2 ? 3.4 : 2.4)) petted.current = 0; }
      else if (Math.abs(gap) > 0.8 && !py && !arriving) { idle = 0; rest = 0; cat.speedNow = Math.max(30, cat.speedNow); cat.walked += Math.max(Math.abs(step) / SIZE, 40 * dt); set(cat.speedNow > (cat.state === 'run' ? 120 : 180) ? 'run' : 'walk'); }
      else if (idle > 0.25) {
        const plan = still ? ['sit'] : ['sit', 'groom', 'watch', 'knead', 'loaf', 'scratch', 'dance', 'cheer', 'rake', 'sneeze', 'belly', 'yawn', 'nap', 'stretch'], time = { knead: 3.2, scratch: 2.4, dance: 3, cheer: 2.4, rake: 2.5, belly: 3.4, sit: 2.5, groom: 4.2, watch: 3, loaf: 6, sneeze: 1.3, yawn: 1.6, nap: 12, stretch: 1.8 };
        if (!still && document.querySelector('.prompter-go')?.textContent === 'Pause') { if (cat.t > 3) cat.t = 0; set('dance'); }
        else if (!plan.includes(cat.state)) set(plan[rest = 0]);
        else if (cat.t > time[cat.state]) {
          rest = (rest + 1) % plan.length; cat.t = 0; set(plan[rest]);
          if (--wait <= 0 && !still) {
            wait = py ? 5 : 3; // longer on the bar than off it
            const spot = py ? [0, 0] : findPerch();
            if (py) perch = null;
            if (spot) jump(...spot, 'sit');
          }
        }
      }
      mouse.idle += dt;
      // left that card: the words go with it, and the next one need not wait long
      if (showing && bubble.current.textContent === showing[1] && !inView(showing)) { showing = null; setSays(''); talking(now / 1000 - 4.5); }
      if (now > look) {
        look = now + 200;
        if (!hop && idle > 1 && !document.activeElement?.matches('input, textarea, select')) {
          for (const tip of TIPS) if (told.has(tip[1]) && !inView(tip)) told.delete(tip[1]); // come back and it says it again
          const tip = TIPS.find((t) => !told.has(t[1]) && inView(t));
          if (tip) tell(tip, 0);
        }
      }
      const seen = gaze(dt, [mid + x + px + cat.dir * 18, window.innerHeight - 110 + py], cat.dir, mouse, null, 110);
      const rate = skin(ctx, cat, dt, ratio, { edge: 7, gaze: seen });
      next(moved || hop || scrolled || Math.abs(goal - x) > 0.8 ? 0 : rate);
    };
    measure();
    const size = new ResizeObserver(measure);
    size.observe(document.body); size.observe(walker.current.closest('.dock')); // the bar grows when the phone menu opens
    const move = (e) => {
      if (e.pointerType === 'touch') return;
      mouse.fast = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) / Math.max(4, e.timeStamp - stamp);
      stamp = e.timeStamp; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; mouse.idle = 0;
    };
    const events = { scroll: wake, pointermove: move, pointerdown: wake, pointerover: ask, focusin: ask, resize: measure };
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
