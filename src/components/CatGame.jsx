import { useCallback, useEffect, useRef, useState } from 'react';
import Critters from './Critters';
import { looseEnd, useFabric } from '@/knit/useFabric';
import { BUTTER, CHALK, JUMPER, fill, word } from '@/knit/chart';
import { wear } from '@/knit/wear';
import { loose } from '@/thread/state';

const GROUND = 112;

/* The last piece of knitting, made from the yarn that ran down the page: a word, a floor, and a post to scratch. */
const makeRoom = (canvas, text, marks, space) => ({ still }) => {
  let written = '', shape = '', since = 0, area = null, cols = 0, cell = null, floor = 0, was = '';
  return {
    layout(base, size, box) {
      area = box; cols = base.cols; cell = size;
      floor = Math.round((box.height - 8 - GROUND) / size.h); // the canvas bleeds 8px past the section
      fill(base, 0, floor, cols, base.rows - floor, JUMPER);
      const wide = Math.max(3, Math.round(30 / size.w)), tall = Math.round((box.width < 900 ? 84 : 160) / size.h), x = cols - Math.round((box.width < 700 ? 58 : 150) / size.w);
      fill(base, x, floor - tall, wide, tall, BUTTER);
      for (let r = floor - tall + 2; r < floor; r += 4) fill(base, x, r, wide, 1, CHALK);
      fill(base, x - wide, floor - 2, wide * 3, 2, JUMPER);
      fill(base, x - 1, floor - tall - 2, wide + 2, 2, JUMPER);
      marks.current.ledges = box.width < 900 ? [] : [{ l: (x + wide / 2) * size.w - 8, r: (x + wide / 2) * size.w - 8, y: (floor - tall - 2) * size.h - 6 }];
      marks.current.stems = [{ x: (x + wide / 2) * size.w - 8, dir: 1, foot: floor * size.h - 28, top: (floor - tall) * size.h }];
    },
    step(chart, dt) {
      since += dt;
      if (written !== text.current) { written = text.current; since = 0; }
      // the word is worked in row by row each time it changes
      const side = Math.max(2, Math.round((area.width * 0.045) / cell.w)), room = cols - side * 2, n = written.length;
      const each = room / n, tall = Math.round(space.current.offsetHeight / cell.h), top = Math.round((space.current.offsetTop + 8) / cell.h);
      const rows = still ? tall : Math.min(tall, Math.round(since * 46));
      word({ ...chart, rows: top + rows }, written, side, top, room, tall, Math.max(1, Math.min(Math.round(cols / 18), Math.floor(each / 3.4))), Math.max(1, Math.round(each / 9)), CHALK);
      const letters = `${written} ${rows}`, now = wear(chart, marks.current, cell, dt);
      const changed = letters !== shape || (now !== was && 'slow');
      shape = letters; was = now;
      return changed;
    },
    loops: () => marks.current.snags.length > 0,
    left(total) {
      const box = canvas.current.getBoundingClientRect();
      const typing = document.activeElement?.closest('.knit-name');
      const p = still || typing || text.current !== 'HELLO' ? 1 : // somebody is typing, so finish the row
         Math.min(1, Math.max(0, (window.innerHeight - box.top) / (area.height - 110))) ** 1.5; // done just short of the end of the page
      const knitted = p > 0.985 ? 1 : p;
      const end = looseEnd(total * knitted, cols, cell);
      Object.assign(loose.foot, { x: end.x, y: box.top + window.scrollY + end.y, wound: knitted, on: knitted > 0 && knitted < 1 });
      return total * knitted;
    },
  };
};

export default function CatGame({ name, label, space }) {
  const canvas = useRef(null), critters = useRef(null);
  const text = useRef('HELLO');
  const marks = useRef({ prints: [], snags: [], stems: [], ledges: [] });
  const [caught, setCaught] = useState(0);
  const [plain, setPlain] = useState(false);
  const scene = useCallback((env) => makeRoom(canvas, text, marks, space)(env), [space]);
  const fail = useCallback(() => setPlain(true), []);
  useFabric(canvas, scene, fail);
  useEffect(() => {
    text.current = name || 'HELLO';
    if (!name) return;
    // give them a moment to finish typing, then the cat comes to see
    const id = setTimeout(() => {
      critters.current?.greet(name);
    }, 1100);
    return () => clearTimeout(id);
  }, [name]);
  // the cat comes in once there is a floor to land on
  const open = useCallback(() => loose.foot.wound > (document.documentElement.dataset.cat === 'foot' ? 0.9 : 0.999), []);
  const caughtIt = useCallback(() => setCaught((n) => n + 1), []);

  if (plain) return null;
  return (
    <>
      <canvas ref={canvas} className="foot-knit" aria-hidden="true" />
      <Critters room="foot" ground={GROUND} label={label} marks={marks} open={open} onCatch={caughtIt} apiRef={critters} />
      <p className="foot-score">
        Throw the ball or pet the cat. {caught > 0 && `The cat has caught it ${caught === 1 ? 'once' : `${caught} times`}.`}
      </p>
    </>
  );
}
