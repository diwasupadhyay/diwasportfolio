import { useCallback, useEffect, useRef, useState } from 'react';
import Critters from './Critters';
import { calm, looseEnd, useFabric } from '@/knit/useFabric';
import { BUTTER, CHALK, JUMPER, SKY, word } from '@/knit/chart';
import { wear } from '@/knit/wear';
import { loose } from '@/thread/state';
import { LINKS } from '@/data';

const PENS = [BUTTER, SKY, JUMPER, CHALK];

/* The jumper: his name, and everything the cat does to it.
   marks holds paw prints, pulled stitches, and where the climbable letters are, in px. */
const makeJumper = (canvas, section, label, hello, marks) => ({ still }) => {
  let cols = 0, cell = null, box = null, age = 0, pen = -1, name = null, total = 1, drop = 0, neck = 0, hand = false, was = '';
  // only the letters take colour. True when there was one under it
  const stitch = (chart, col, row, colour) => {
    let hit = false;
    for (let r = Math.round(row) - 2; r < Math.round(row) + 1; r++) for (let c = Math.round(col) - 2; c < Math.round(col) + 1; c++) {
      if (c < 0 || c >= cols || !name[r * cols + c]) continue;
      hit = true;
      if (colour !== undefined) chart.cells[r * cols + c] = colour;
    }
    return hit;
  };

  // colours what is under the pointer, and keeps count for the cat
  const paint = (base, { col, row }) => {
    if (!stitch(base, col + 0.5, row + 0.5, PENS[pen])) return;
    marks.current.touched = performance.now();
    marks.current.share = base.cells.reduce((n, c, i) => n + (name[i] && c !== CHALK), 0) / total;
  };

  return {
    layout(base, size, area) {
      cols = base.cols; cell = size; box = area;
      const small = area.width < 900;
      const side = Math.round((label.current.offsetLeft + 8) / size.w);
      const top = Math.round((hello.current.offsetTop + hello.current.offsetHeight + (small ? 22 : 24)) / size.h);
      const free = Math.floor((label.current.offsetTop - (small ? 96 : 30)) / size.h) - top;
      const tall = Math.max(12, Math.min(free, Math.round((area.width * (small ? 0.4 : 0.29)) / size.h)));
      const room = cols - side * 2, stroke = Math.max(3, Math.round(room / (small ? 23 : 21)));
      const letters = word(base, 'DIWAS', side, top, room, tall, stroke, Math.max(1, Math.round(room / 40)), CHALK);
      name = base.cells.map((c) => c === CHALK);
      total = name.reduce((n, c) => n + c, 0);
      marks.current.share = 0;
      // every letter but the S has a stem that runs all the way up
      marks.current.stems = letters.slice(0, 4).map(({ letter, x, w }, i) => ({
        x: (letter === 'I' ? x + w / 2 : x + stroke / 2) * size.w - 8, dir: i ? -1 : 1, top: top * size.h - 8, foot: (top + tall) * size.h - 8,
      }));
      // it also fits inside the D, on the middle of the W and on the bar of the A
      marks.current.ledges = [0, 2, 3].map((i) => {
        const { x, w, letter } = letters[i], mid = Math.floor(x + w / 2);
        let r = top + (letter === 'W' ? 0 : stroke + 1);
        while (r < top + tall && base.cells[r * cols + mid] !== CHALK) r++;
        return { l: mid * size.w - 4, r: mid * size.w - 4, y: r * size.h - 6 };
      });
    },
    step(chart, dt, at) {
      age += dt;
      // the cat's own colouring wears off again
      const { dyes } = marks.current;
      for (const d of dyes) { d.age += dt; stitch(chart, (d.x + 8) / cell.w + 0.5, (d.y + 8) / cell.h + 0.5, PENS[d.n % 3]); }
      marks.current.dyes = dyes.filter((d) => d.age < 6);
      const over = at.inside && stitch(chart, at.col + 0.5, at.row + 0.5);
      if (over !== hand) { hand = over; canvas.current.style.cursor = over ? 'pointer' : ''; }
      const now = `${dyes.length} ${wear(chart, marks.current, cell, dt)}`, changed = now !== was;
      was = now;
      return changed && 'slow';
    },
    loops: () => marks.current.snags.length > 0,
    left(total) {
      const room = section.current.offsetHeight - box.height;
      const p = still || room < 80 ? 0 : Math.min(1, Math.max(0, window.scrollY / (room * 0.74)));
      const knitted = still || p > 0 ? 1 : 1 - (1 - Math.min(1, age / 1.7)) ** 3;
      const left = total * (1 - p) * knitted;
      const end = looseEnd(left, cols, cell);
      Object.assign(loose.hero, { x: end.x - 8, y: Math.min(room, window.scrollY) + end.y - 8, wound: p, on: p > 0 && p < 1 });
      // the sewn label lets go once the rows holding it are gone
      const fall = Math.max(0, (p - 0.05) * 2.6);
      if (fall !== drop) {
        drop = fall;
        label.current.style.transform = fall ? `translateY(${fall * fall * box.height}px) rotate(${fall * -14}deg)` : '';
        label.current.style.visibility = fall > 1 ? 'hidden' : '';
      }
      const slip = Math.max(0, (p - 0.88) * 9); // the neck goes last
      if (slip !== neck) {
        neck = slip;
        hello.current.style.transform = slip ? `translateY(${slip * slip * box.height}px) rotate(${slip * 20}deg)` : '';
        hello.current.style.visibility = slip > 1 ? 'hidden' : '';
      }
      return left;
    },
    press(base, at) {
      if (!stitch(base, at.col + 0.5, at.row + 0.5)) return false;
      marks.current.dyes = [];
      pen = (pen + 1) % PENS.length;
      paint(base, at);
    },
    drag: paint,
  };
};

const atTop = () => window.scrollY < window.innerHeight * (document.documentElement.dataset.cat === 'hero' ? 0.06 : 0.03);

export default function Hero() {
  const section = useRef(null);
  const label = useRef(null), hello = useRef(null);
  const canvas = useRef(null);
  const marks = useRef({ prints: [], snags: [], stems: [], ledges: [], dyes: [], share: 0, touched: -1e9 });
  const [plain, setPlain] = useState(false);
  // refs are only read once the canvas is running
  const scene = useCallback((env) => makeJumper(canvas, section, label, hello, marks)(env), []);
  const fail = useCallback(() => setPlain(true), []);
  useFabric(canvas, scene, fail);

  // the scroll cue goes away once it has been understood
  useEffect(() => {
    let was = null;
    const scrolled = () => { const now = window.scrollY > 40; if (now !== was) document.documentElement.toggleAttribute('data-scrolled', was = now); };
    scrolled();
    window.addEventListener('scroll', scrolled, { passive: true });
    return () => window.removeEventListener('scroll', scrolled);
  }, []);

  return (
    <section id="top" className="hero" data-yarn="hero" data-plain={plain} data-still={calm()} ref={section}>
      <div className="hero-pin">
        <h1>Hi, I&rsquo;m Diwas</h1>

        {/* waits behind the knitting */}
        <div className="intro">
          <p className="intro-line">
            I build small tools that each take one chore off your hands, like skipping the intro or
            remembering which meeting a note came from.
          </p>
          <figure className="photo">
            <div><img src="/diwas.webp" alt="" width="800" height="1067" /></div>
            <img src="/diwas-cut.webp" alt="Diwas in a green jumper and glasses, laughing, with snowy mountains behind" width="800" height="1067" />
          </figure>
        </div>

        <canvas ref={canvas} className="hero-knit" aria-hidden="true" />

        {/* the label in the neck of the jumper. The knitted name finishes the sentence */}
        <p className="hero-hello" ref={hello} aria-hidden="true">Hi, I&rsquo;m</p>

        <div data-perch className="sewn hero-label" ref={label}>
          <p>Computer science student and developer. Available for internships and full time roles.</p>
          <div className="actions">
            <a data-tip="work" className="press" href="#work">
              See the work
              <svg viewBox="0 0 20 24" aria-hidden="true"><path d="M3 3L10 10L17 3M3 13L10 20L17 13" /></svg>
            </a>
            <a data-tip="resume" className="press press-plain" href={LINKS.resume} target="_blank" rel="noreferrer">Resume</a>
          </div>
        </div>

        {!plain && <Critters room="hero" label={label} marks={marks} open={atTop} shadow="#c9284a" />}
      </div>
      <p className="cue" aria-hidden="true">
        Scroll
        <span>{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 20 14"><path d="M3 3L10 10L17 3" /></svg>)}</span>
      </p>
    </section>
  );
}
