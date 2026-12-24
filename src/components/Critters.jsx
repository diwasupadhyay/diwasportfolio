import { useEffect, useRef, useState } from 'react';
import { bar, createCat, createGaze } from '@/cat/brain';
import { LINES, createVoice, mayTalk, reading, talking } from '@/cat/lines';
import { VIEW, createSkin, drawBall } from '@/cat/draw';
import { calm } from '@/knit/useFabric';

const WAITS = new Set(['nap', 'hug', 'pet', 'belly', 'beg', 'hail', 'cheer', 'teach', 'show', 'proud', 'tangled', 'fumble']); // worth waiting a moment for
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* One cat and one ball of yarn, loose in a knitted room. The cat decides for itself (src/cat/brain.js) and is drawn
   by src/cat/draw.js. There is only ever one cat on the page: when the room is not `open` it hops onto the menu bar.
   room    who it is: 'hero' or 'foot'
   ground  px from the bottom to the floor, or 0 when the cat can walk all over the wall
   label   something it should not settle down in front of
   marks   { prints, snags, stems } shared with the knitting behind it */
export default function Critters({ room, label, marks, open, ground = 0, shadow, onCatch, apiRef }) {
  const box = useRef(null), catEl = useRef(null), ballEl = useRef(null), strand = useRef(null), tangle = useRef(null), sayEl = useRef(null);
  const [touched, setTouched] = useState(false);
  const [says, setSays] = useState('');
  const latest = useRef({});
  useEffect(() => { latest.current = { open, onCatch, ground }; });

  useEffect(() => {
    const root = box.current, page = document.documentElement, still = calm();
    const sprite = catEl.current.querySelector('canvas'), ink = sprite.getContext('2d'), skin = createSkin(), gaze = createGaze(), field = ground ? root.parentElement.querySelector('input') : null;
    const yarn = ballEl.current.querySelector('canvas');
    drawBall(yarn);
    let w = 0, h = 0, size = 1, ratio = 1, avoid = [0, 0, 0, 0], frame = 0, timer = 0, last = 0, home = true, near = false, trail = [];
    let printed = 0, side = 1, name = '', rolled = null, turn = 0, word = '', dash = '', before = '', when = 0, settled = true, tops = [], links = [], tipped = '', hidden = false, grip = null, put = '', words = '', moment = '', until = 0, taught = 0, halted = true, rolledTo = '', from = null, where = null, whereAt = '', rise = 0, beside = false;
    const tap = window.matchMedia('(hover: none)').matches ? 'Tap' : 'Click';
    const voice = createVoice();
    const talk = (line) => line.replace(/\bT\b/g, (m, at) => (at && line[at - 2] !== '.' ? tap.toLowerCase() : tap)).replace('NAME', name);
    const lean = () => -50 - 38 * clamp((cat.x - w / 2) / (w / 2 - 80), -1, 1) ** 3; // the words stay on screen
    // would the words cover something you can click, or be off the top? Those asked for by the room know where they stand
    const free = (state) => {
      if (['beg', 'hail', 'teach', 'show'].includes(state)) return true;
      const o = root.getBoundingClientRect(), wide = Math.min(272, w * 0.62), l = o.left + cat.x + (wide * lean()) / 100 - 45, b = o.top + cat.y - 105 * size + 45, t = b - 155;
      return t > -40 && ![...root.parentElement.querySelectorAll('a, button, input')].some((el) => {
        const k = !root.contains(el) && el.getBoundingClientRect();
        return k && k.left < l + wide + 90 && k.right > l && k.top < b && k.bottom > t;
      });
    };
    const radius = () => 25 * size;
    const floor = () => (ground ? h - latest.current.ground : null);
    // the cat's feet stay in here
    const space = () => ({ l: Math.min(70 * size, w * 0.2), r: w - Math.min(70 * size, w * 0.2), t: 118 * size, b: floor() ?? h - 84 });

    const brain = createCat({
      size: () => size, floor, box: space,
      blocked: (x, y) => x > avoid[0] && x < avoid[2] && y > avoid[1] && y < avoid[3],
      invite() { // the name box, when it is empty, on screen and nobody is in it
        if (!field || field.value || document.activeElement === field) return null;
        const f = field.getBoundingClientRect(), o = root.getBoundingClientRect();
        return f.top > 8 && f.bottom < window.innerHeight - 90 ? [f.left - o.left + f.width / 2, f.top - o.top + f.height / 2] : null;
      },
      tip() { // one of the buttons on screen, never the same one twice running
        const top = -root.getBoundingClientRect().top, on = links.filter((k) => k.t > top + 8 && k.b < top + window.innerHeight - 80 && k.name !== tipped).map((k) => {
          const x = (k.l + k.r) / 2, air = ground ? floor() - k.b : 0;
          const ledge = air > 95 * size && air < 200 * size ? null : tops.find((o) => o.el === k.card);
          return ledge !== undefined && { x, y: k.b, name: k.name, ledge };
        }).filter(Boolean), pick = (!tipped && on.find((k) => k.name === 'resume')) || on[Math.floor(Math.random() * on.length)]; // the resume goes first
        if (pick) tipped = pick.name;
        return pick;
      },
      engaged: () => ball.held || root.parentElement.querySelector('[data-perch]:is(:hover, :focus-within)') !== null,
      talks: () => mayTalk(performance.now() / 1000), // no point in asking for something without words
      share: () => marks.current.share,
      busy: () => ball.held || performance.now() - marks.current.touched < 2500,
      teach() { // a short lesson, on a letter that is not too far off
        const { stems } = marks.current;
        if (ground || still) return null;
        const close = stems.filter((k) => Math.abs(k.x - cat.x) < w * 0.45 && k.x - k.dir * 40 * size > space().l), k = close[Math.floor(Math.random() * close.length)];
        return k && { ...k, shade: Math.floor(Math.random() * 3), foot: k.foot - Math.random() * (k.foot - k.top) * 0.35 };
      },
      dye(x, y, n) { marks.current.dyes.push({ x, y, n: n + cat.lesson.shade, age: 0 }); },
      posts: () => marks.current.stems,
      ledges: () => [...tops, ...marks.current.ledges],
      snag(x, y) { // three claws down through the stitches
        for (const c of [-13, 0, 13]) for (let i = 0; i < 4; i++) marks.current.snags.push({ x: x + c * size, y: y - 20 * size + i * 12, age: -i * 0.03 });
      },
      print(c, dx, dy) {
        if (ground || c.walked - printed < 42) return;
        printed = c.walked; side = -side;
        marks.current.prints.push({ x: c.x + 8 - dy * side * 11 * size, y: c.y + 8 + dx * side * 7 * size, age: 0 });
      },
    });
    const { cat, ball, mouse } = brain;

    const measure = () => {
      const wide = root.clientWidth, high = root.clientHeight, el = label.current;
      size = wide < 700 ? 0.74 : clamp(wide / 1300, 0.9, 1.3);
      if (el) avoid = [el.offsetLeft - 60 * size, el.offsetTop - 20, el.offsetLeft + el.offsetWidth + 60 * size, el.offsetTop + el.offsetHeight + 110 * size];
      tops = [...root.parentElement.querySelectorAll('[data-perch]')].map((k) => {
        const pad = Math.min(46 * size, k.offsetWidth / 2);
        return { el: k, l: k.offsetLeft + pad, r: k.offsetLeft + k.offsetWidth - pad, y: k.offsetTop + 2, low: k.offsetTop + k.offsetHeight, sides: [Math.max(22, k.offsetLeft - 8 * size), Math.min(wide - 22, k.offsetLeft + k.offsetWidth + 8 * size)] };
      });
      links = [...root.parentElement.querySelectorAll('[data-tip]')].map((k) => {
        const card = k.closest('[data-perch]'), x = card.offsetLeft + k.offsetLeft, y = card.offsetTop + k.offsetTop;
        return { name: k.dataset.tip, card, l: x, t: y, r: x + k.offsetWidth, b: y + k.offsetHeight };
      });
      // only a card under the letters can reach them, and a card above the letters is too far up
      const word = root.parentElement.querySelector('.word-space');
      tops = ground ? tops.filter((k) => !word || k.y > word.offsetTop).map((k) => ({ ...k, reach: true })) : tops.map(({ el, l, r, y }) => ({ el, l, r, y }));
      if (wide === w && high === h) return;
      const first = !w;
      w = wide; h = high;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      sprite.width = VIEW.w * size * ratio; sprite.height = VIEW.h * size * ratio;
      sprite.style.cssText = `width:${VIEW.w * size}px;height:${VIEW.h * size}px;left:${-VIEW.x * size}px;top:${-VIEW.y * size}px`;
      root.style.setProperty('--size', size);
      const { l, r, b } = space();
      if (first) {
        ball.x = ground ? w * 0.56 : w < 900 ? w * 0.72 : r - (r - l) * 0.08;
        ball.y = ground ? b - radius() : w < 900 ? h * 0.46 : b - h * 0.08;
        brain.place(w < 900 ? w * 0.4 : clamp(avoid[2] + 60, l, r), ground ? b : w < 900 ? h * 0.52 : b - 20);
      } else brain.refit();
    };
    const dock = () => {
      if (whereAt === (whereAt = `${window.scrollY} ${w} ${window.innerHeight}`) && !home) return where;
      const el = document.querySelector('.dock-cat'), r = el.querySelector('button').getBoundingClientRect(), k = el.getBoundingClientRect(), o = root.getBoundingClientRect();
      return where = [r.left - o.left + r.width / 2, r.bottom - o.top, k.left - o.left, k.right - o.left];
    };
    // in the footer it stays while its feet are above the bar, and comes back once the floor is
    const wanted = () => {
      if (!latest.current.open()) return false;
      if (!ground || cat.ask || cat.errand || (!home && document.activeElement === field)) return true;
      const y = dock()[1];
      if (home || cat.state === 'leave') return floor() < y + 8; // its floor has all but cleared the bar
      return cat.state === 'arrive' || (cat.y < y + 32);
    };
    const say = (text) => { if (text !== word) { word = text; setSays(text); } };
    // lost sight of it in mid air? Then it climbs up from behind the bar
    const goHome = (how = still ? null : 'hoist') => {
      home = true;
      const [, , l, r] = dock();
      bar.take?.(how && clamp(cat.x, l, r) - l, cat.dir, how);
      if (page.dataset.cat === room) page.dataset.cat = 'dock';
      catEl.current.style.transition = 'visibility 0s 50ms'; // the one on the bar needs a frame or two to be drawn
      catEl.current.style.visibility = 'hidden';
      words = '';
      say('');
    };

    /* a torn ball lies there as a tangle for a while, then winds itself up again */
    const mend = (dt) => {
      if (!ball.torn) return;
      if (ball.torn < 0.01) {
        const wide = 92 * size, high = (ground ? 26 : 58) * size, base = ground ? radius() - 6 : 0;
        let d = 'M0 0', a = 0;
        for (let i = 0; i < 22; i++) {
          a += 1.9 + Math.random() * 1.6;
          const pt = (k) => `${(Math.cos(a + k) * wide * Math.random() ** 0.5) | 0} ${(base + (ground ? -Math.random() * high : Math.sin(a + k) * high * Math.random() ** 0.5)) | 0}`;
          d += `S${pt(0.7)} ${pt(0)}`;
        }
        tangle.current.setAttribute('d', d);
        ballEl.current.dataset.torn = 'true';
      }
      ball.torn += dt;
      const t = ball.torn, k = t < 1.5 ? t / 1.5 : t < 6 ? 1 : Math.max(0, 1 - (t - 6) / 1.5);
      const pop = t > 7.2 ? 1 + Math.sin(Math.min(1, (t - 7.2) / 0.4) * Math.PI) * 0.18 : 1;
      turn += dt * (t < 1.5 ? -900 : t > 6 ? 900 : 0);
      tangle.current.setAttribute('transform', `translate(${ball.x} ${ball.y})`);
      tangle.current.style.strokeDashoffset = 1 - k;
      yarn.style.scale = Math.max(0, 1 - k) ** 0.6 * size * pop;
      if (t > 7.6) {
        ball.torn = ball.wear = 0;
        yarn.style.scale = '';
        delete ballEl.current.dataset.torn;
      }
    };

    const roll = (dt) => {
      mend(dt);
      const { l, r, t, b } = space(), rad = radius(), left = l - 30 * size, right = r + 30 * size, top = ground ? rad : t - 60 * size, low = ground ? b - rad : b;
      if (!ball.held) {
        if (ground) ball.vy += 1500 * dt;
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        const slow = Math.exp((near && !ground ? -14 : ground && ball.y < low - 2 ? -0.1 : -1.5) * dt); // settles when a hand comes to pick it up
        ball.vx *= slow;
        if (!ground) ball.vy *= slow;
        if (ball.x < left || ball.x > right) ball.vx *= -0.75;
        if (ball.y < top || ball.y > low) ball.vy = Math.abs(ball.vy) < 70 ? 0 : ball.vy * -0.6;
        ball.x = clamp(ball.x, left, right); ball.y = clamp(ball.y, top, low);
        if (Math.abs(ball.vx) < 3) ball.vx = 0;
      }
      turn += ((ball.x - (rolled ?? ball.x)) / rad) * 57.3;
      rolled = ball.x;
      const tail = trail.at(-1), speed = Math.hypot(ball.vx, ball.vy);
      if (!tail || Math.hypot(ball.x - tail[0], ball.y - tail[1]) > 9) trail.push([ball.x, ball.y]);
      else if (trail.length > 1 && speed < 30 && !ball.held) trail.shift();
      if (trail.length > 34) trail.shift();
      const spot = `translate3d(${ball.x}px, ${ball.y}px, 0)`;
      if (spot !== rolledTo || ball.torn) { ballEl.current.style.transform = rolledTo = spot; yarn.style.rotate = `${turn}deg`; }
      let d = '';
      if (trail.length > 1) trail.forEach(([x, y], i) => {
        const [nx, ny] = trail[i + 1] ?? [ball.x, ball.y];
        d += i ? `Q${x | 0} ${y | 0} ${(x + nx) >> 1} ${(y + ny) >> 1}` : `M${x | 0} ${y | 0}`;
      });
      if (d !== dash) strand.current.setAttribute('d', dash = d);
      return speed;
    };

    const next = (ms) => { // a cat that sits still is only looked at now and then
      if (ms) timer = setTimeout(() => { frame = requestAnimationFrame(loop); }, ms - 8);
      else frame = requestAnimationFrame(loop);
    };
    const halt = () => { cancelAnimationFrame(frame); clearTimeout(timer); };
    const wake = () => { if (!halted) { halt(); next(0); } };
    const loop = (now) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.09); // back from another tab is one ordinary frame
      last = now;
      const isOpen = wanted();
      if (!ground && isOpen === hidden) { // the ball goes with the wall it was lying on
        hidden = !isOpen;
        ballEl.current.style.visibility = strand.current.style.visibility = hidden ? 'hidden' : '';
      }
      if (home) {
        if (!isOpen) return next(ball.torn || ball.held || Math.abs(ball.vx) + Math.abs(ball.vy) > 1 ? (roll(dt), 0) : 120);
        home = false;
        if (ground) cat.tipIn = Math.min(cat.tipIn, 5 + Math.random() * 5);
        if (!settled) { brain.arrive(dock); cat.snap = true; }
        settled = false;
        page.dataset.cat = room;
        catEl.current.style.transition = catEl.current.style.visibility = '';
      }
      const speed = roll(dt);
      if (!isOpen) {
        if (still || Math.abs(dock()[1] - cat.y) > h * 1.5) { goHome(); return next(120); }
        brain.leave(dock);
      } else brain.stay();
      if (isOpen && (ball.held || (speed > 140 && !['bat', 'maul', 'pounce'].includes(cat.state)))) brain.tempt();
      brain.step(dt, still);
      if (!isOpen && cat.away) { goHome(cat.away); return next(120); }
      // on the bar it is as small as the one that lives there
      const shrink = 1 + (bar.size / size - 1) * cat.small;
      cat.speedNow = cat.speed / size;
      cat.liftNow = cat.lift / size / shrink;
      if (cat.state !== before) {
        const was = before;
        if (cat.state === 'maul' || cat.state === 'bat') latest.current.onCatch?.();
        before = cat.state;
        moment = { land: '', leap: '', crouch: '', teach: taught ? (marks.current.share ? 'more' : 'remind') : 'first', cheer: `cheer${cat.step}`, show: `show ${cat.tip?.name}`, slip: cat.cling || !ground ? 'slip' : '', groom: cat.miss ? 'miss' : '', stretch: was === 'nap' ? 'wake' : '', sit: name && ground ? 'sit named' : `sit ${room}` }[before] ?? (ball.held && before === 'chase' ? 'held' : before);
        cat.miss = false;
        if (before === 'teach') taught++;
        catEl.current.dataset.act = before; // it never gets in the way of a click on the name box
      }
      const eyes = [cat.x + cat.dir * 30 * size, cat.y - 65 * size];
      const clock = now / 1000;
      if (still) words = !ground && !marks.current.share ? talk(LINES.first[0]) : ''; // with motion off it is just a sign
      else if (words && (clock < until || (cat.state === 'nap' && words === 'z z z'))) talking(clock); // it stays up until it has been read, whatever the cat does next
      else {
        words = '';
        if (!name && (moment === 'hail' || moment === 'sit named')) moment = ''; // it was rubbed out again
        if (moment && cat.t < cat.span - 0.6) { // if somebody has only just spoken it waits, and if that takes too long it lets it go
          if (mayTalk(clock) && free(cat.state)) words = talk(voice(moment, clock));
          if (words || !WAITS.has(cat.state)) moment = '';
        }
      }
      const fresh = words !== word;
      if (fresh) {
        until = clock + reading(words);
        beside = cat.state === 'show' && !cat.ledge; // the button is overhead
        rise = beside ? 34 : ({ teach: 138, climb: 190 }[cat.state] ?? 110);
        say(words);
      }
      const box = cat.state === 'beg' && cat.t % 2.6 < 1.5 && brain.box();
      const target = ['chase', 'stalk', 'pounce', 'bat', 'maul', 'tear', 'dribble'].includes(cat.state) ? [ball.x, ball.y] : cat.state === 'follow' ? [mouse.x, mouse.y] : cat.state === 'teach' && cat.t % 2.4 < 1.6 ? [cat.x + cat.dir * 50 * size, cat.y - 90 * size] : cat.state === 'show' && cat.t % 2.6 < 1.5 ? [cat.tip.x, cat.tip.y] : ['beg', 'teach', 'show'].includes(cat.state) ? box || [eyes[0], eyes[1] + 3] : null;
      const place = `translate3d(${cat.x}px, ${cat.y}px, 0) scale(${shrink})`, moved = place !== put;
      if (moved) {
        catEl.current.style.transform = put = place;
        // it may walk past a button, but a click there is for the button
        catEl.current.toggleAttribute('data-over', links.some((k) => k.l < cat.x + 44 * size && k.r > cat.x - 44 * size && k.t < cat.y && k.b > cat.y - 88 * size));
      }
      // and the words go where the cat goes
      if (word && (moved || fresh)) sayEl.current.style.transform = `translate3d(${cat.x | 0}px, ${Math.max(70, cat.y - rise * size) | 0}px, 0) translate(${beside ? 22 : lean()}%, -100%)`;
      const wait = skin(ink, cat, dt, size * ratio, { shadow: cat.small > 0 ? null : shadow, edge: 7 * cat.small, gaze: gaze(dt, eyes, cat.dir, mouse, target, 150 * size) });
      next(moved || speed || ball.held || ball.torn || trail.length > 1 ? 0 : wait);
    };

    // only the ball itself holds on to a finger, everywhere else the page scrolls
    const at = (e) => { const o = root.getBoundingClientRect(); return [e.clientX - o.left, e.clientY - o.top]; };
    const hold = ([x, y]) => {
      const { l, r, t, b } = space();
      ball.x = clamp(x, l - 30 * size, r + 30 * size); ball.y = clamp(y, ground ? radius() : t - 60 * size, ground ? b - radius() : b);
    };
    const down = (e) => {
      e.preventDefault();
      ballEl.current.setPointerCapture(e.pointerId);
      const [x, y] = at(e);
      grip = { x, y };
      wake();
    };
    const move = (e) => {
      if (!grip) return;
      let [x, y] = at(e);
      if (!ball.held) { // a click is not a drag
        if (ball.torn || Math.hypot(x - grip.x, y - grip.y) < 7) return;
        ball.held = true; ball.vx = ball.vy = 0; when = performance.now();
        grip.dx = ball.x - x; grip.dy = ball.y - y;
        setTouched(true);
      }
      x += grip.dx; y += grip.dy;
      const now = performance.now(), dt = Math.max(8, now - when) / 1000;
      ball.vx += ((x - ball.x) / dt - ball.vx) * 0.35; ball.vy += ((y - ball.y) / dt - ball.vy) * 0.35;
      when = now;
      hold([x, y]);
    };
    const up = () => {
      grip = null;
      if (!ball.held) return;
      ball.held = false;
      if (performance.now() - when > 90) ball.vx = ball.vy = 0;
      ball.vx = clamp(ball.vx, -1500, 1500); ball.vy = clamp(ball.vy, -1500, 1500);
    };
    const key = (e) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ' ': [0, -1] }[e.key];
      if (!way) return;
      e.preventDefault();
      if (ball.torn) return;
      wake();
      ball.vx = clamp(ball.vx + way[0] * 260, -900, 900);
      ball.vy = ground ? (way[1] < 0 ? -620 : ball.vy) : clamp(ball.vy + way[1] * 260, -900, 900);
      setTouched(true);
    };
    const hover = (e) => {
      if (e.pointerType === 'touch' || home) return;
      const [x, y] = at(e);
      mouse.fast = mouse.on ? Math.hypot(x - mouse.x, y - mouse.y) / Math.max(4, e.timeStamp - from) : 0; // px per ms
      from = e.timeStamp; mouse.x = x; mouse.y = y;
      mouse.idle = 0; mouse.on = mouse.y > 0 && mouse.y < h;
      near = Math.hypot(mouse.x - ball.x, mouse.y - ball.y) < 110;
    };
    const away = () => { mouse.on = near = false; };
    const pet = () => { brain.pet(); wake(); };
    const petted = catEl.current.querySelector('button');
    if (apiRef) apiRef.current = { greet(who) { name = who; if (!still) { brain.greet(); wake(); } } };
    if (import.meta.env.DEV) (window.cats ??= {})[room] = brain;

    measure();
    const node = ballEl.current;
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, lostpointercapture: up, keydown: key };
    for (const [name, fn] of Object.entries(events)) node.addEventListener(name, fn);
    petted.addEventListener('click', pet);
    window.addEventListener('pointermove', hover, { passive: true });
    page.addEventListener('pointerleave', away);
    const resized = new ResizeObserver(measure);
    resized.observe(root);
    if (label.current) resized.observe(label.current);
    settled = latest.current.open();
    catEl.current.style.visibility = 'hidden';
    const seen = new IntersectionObserver(([entry]) => {
      halt();
      halted = !entry.isIntersecting;
      if (!halted) { last = performance.now(); next(0); }
      else if (!home) goHome();
    });
    seen.observe(root);
    return () => {
      halted = true;
      halt();
      resized.disconnect(); seen.disconnect();
      for (const [name, fn] of Object.entries(events)) node.removeEventListener(name, fn);
      petted.removeEventListener('click', pet);
      window.removeEventListener('pointermove', hover);
      page.removeEventListener('pointerleave', away);
      if (page.dataset.cat === room) page.dataset.cat = 'dock';
    };
  }, [room, label, marks, ground, shadow, apiRef]);

  return (
    <div className="critters" ref={box}>
      <svg aria-hidden="true"><path ref={strand} /><path ref={tangle} className="tangle" pathLength="1" /></svg>
      <div ref={catEl} className="cat">
        <canvas aria-hidden="true" />
        <button type="button" aria-label="Pet the cat" />
      </div>
      <div ref={ballEl} className="yarn-ball" tabIndex={0} role="application" aria-label="Ball of yarn. Drag it or use the arrow keys, and the cat may chase it.">
        <canvas />
        <i />
        {!touched && <span>Drag me</span>}
      </div>
      <p ref={sayEl} className="says" aria-hidden="true" hidden={!says}>{says}</p>
    </div>
  );
}
