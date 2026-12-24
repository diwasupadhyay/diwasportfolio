/* node src/cat/brain.test.js : hours of cat in a few seconds. */
import { LIMIT, STEPS, createCat } from './brain.js';
import { LINES, createVoice, reading, talking } from './lines.js';

const seeded = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const LEDGES = (w, h, ground) => (ground
  ? (w < 700
    ? [{ l: 50, r: w - 50, y: h - 326, low: h - 204, sides: [22, w - 22], reach: true }]
    : h < 700 ? [{ l: 110, r: 570, y: h - 432, low: h - 155, sides: [58, 630], reach: true }, { l: w - 150, r: w - 150, y: h - 272 }, { l: w - 310, r: w - 110, y: h - 432, low: h - 310, sides: [w - 370, w - 58], reach: true }]
    : [{ l: 110, r: 570, y: h - 508, low: h - 231, sides: [58, 630], reach: true }, { l: w - 150, r: w - 150, y: h - 272 }, { l: w - 310, r: w - 110, y: h - 508, low: h - 410, sides: [w - 370, w - 58], reach: true }])
  : [{ l: w * 0.08, r: w * 0.3, y: h - 270 }, { l: w * 0.5, r: w * 0.5, y: 260 }]);
const same = new Map(); // the room hands back the same ledges until it changes size
const ledgesOf = (...k) => same.get(`${k}`) ?? same.set(`${k}`, LEDGES(...k)).get(`${k}`);
const fail = (why, cat) => { throw new Error(`${why} ${JSON.stringify(cat)}`); };

for (const [name, w0, h0, ground] of [['hero 1440', 1440, 900, false], ['hero 390', 390, 844, false], ['footer 1440', 1440, 900, true], ['footer 1280', 1280, 620, true], ['footer 390', 390, 866, true]]) {
  for (const fps of [60, 144, 14]) {
    const random = seeded(7 + w0 + fps);
    let w = w0, h = h0, turns = [], stuckAt = [0, 0], still = 0, snags = 0, away = 0, asked = 0, typing = 0, begs = 0, tips = 0, lastTip = -99, share = 0, lessons = [], cheers = [], regrown = 0, lastBeg = -99, highest = 0, furthest = 0;
    const size = () => (w < 700 ? 0.7 : 1.05), floor = () => (ground ? h - 112 : null);
    const box = () => ({ l: 60 * size(), r: w - 60 * size(), t: 100 * size(), b: h - 90 });
    const brain = createCat({
      size, floor, box, blocked: (x, y) => !ground && x < 500 * size() && y > h - 280,
      invite: () => (ground && typing <= 0 ? [w < 700 ? w / 2 : w - 210, ledgesOf(w, h, true).at(-1).y + 80] : null),
      tip: () => { const at = ledgesOf(w, h, ground)[0]; return { x: at.l + 60, y: h - 260, ledge: random() < 0.5 && ground ? null : at }; },
      engaged: () => typing > 0,
      teach: () => (!ground ? { x: w * 0.7, dir: 1, foot: h * 0.5, top: 40 } : null), dye() {}, busy: () => typing > 0, talks: () => true, share: () => (ground ? 0 : share),
      posts: () => (ground ? [{ x: w * 0.8, dir: 1, foot: h - 112, top: h - 300 }] : [{ x: w * 0.05, dir: 1, foot: h * 0.5, top: 40 }, { x: w * 0.7, dir: -1, foot: h * 0.5, top: 40 }]),
      ledges: () => ledgesOf(w, h, ground),
      snag: () => { snags++; }, print() {},
    }, random);
    const { cat, ball, mouse } = brain, seen = {};
    brain.place(w / 2, floor() ?? h / 2);
    brain.refit();
    let dir = cat.dir, clock = 0;
    for (let i = 0; i < 3 * 3600 * fps; i++) {
      const dt = random() < 0.0005 ? 0.05 : 1 / fps;
      clock += dt;
      if (random() < 0.4 / fps) { mouse.on = random() < 0.8; mouse.x = random() * w; mouse.y = random() * h; mouse.idle = 0; }
      if (random() < 0.12 / fps) { ball.held = !ball.held; if (!ball.held) { ball.vx = (random() - 0.5) * 2000; ball.vy = (random() - 0.5) * 2000; } }
      if (ball.held) { ball.x += (mouse.x - ball.x) * 0.1; ball.y += (mouse.y - ball.y) * 0.1; }
      else { ball.x = Math.max(20, Math.min(w - 20, ball.x + ball.vx * dt)); ball.y = floor() ? floor() - 20 : Math.max(20, Math.min(h - 90, ball.y + ball.vy * dt)); ball.vx *= 0.97; ball.vy *= 0.97; }
      if (ball.held || Math.hypot(ball.vx, ball.vy) > 200) brain.tempt();
      if (random() < 0.01 / fps || (cat.petted < 1.5 && random() < 2 / fps)) brain.pet();
      if (random() < 0.008 / fps) typing = random() * 40; // somebody is in the name box
      typing -= dt;
      if (random() < 0.01 / fps) { brain.greet(); asked++; }
      if (random() < 0.004 / fps) { w = Math.round(w0 * (0.8 + random() * 0.5)); h = Math.round(h0 * (ground ? 1 : 0.8 + random() * 0.4)); brain.refit(); }
      if (random() < 0.004 / fps) brain.arrive(() => [w * 0.6, h - 60, w * 0.3, w * 0.7]);
      if (random() < 0.02 / fps) away = random() * 0.45; // scrolls off and straight back
      if (away > 0) { away -= dt; brain.leave(() => [w * 0.4, h - 100, w * 0.3, w * 0.7]); } else brain.stay();
      if (ball.torn && (ball.torn += dt) > 7.6) { ball.torn = ball.wear = 0; regrown++; }
      const before = [cat.x, cat.y], was = cat.state;
      brain.step(dt);
      seen[cat.state] = (seen[cat.state] ?? 0) + dt;
      if (cat.t > LIMIT[cat.state] + 0.06) fail('over its time limit', cat);
      if (![cat.x, cat.y, cat.lift, cat.speed].every(Number.isFinite)) fail('not a number', cat);
      const b = cat.ledge ? { l: cat.ledge.l, r: cat.ledge.r, t: cat.ledge.y, b: cat.ledge.y } : box();
      if (!['arrive', 'leave', 'leap'].includes(cat.state) && !cat.cling && (cat.x < b.l - 1 || cat.x > b.r + 1 || cat.y < b.t - 1 || cat.y > (cat.ledge ? b.b : floor() ?? b.b) + 1)) fail('out of bounds', cat);
      if (Math.hypot(cat.x - before[0], cat.y - before[1]) > 1600 * dt + 2 && !['arrive', 'leave', 'leap'].includes(cat.state) && cat.t > dt) fail(`jumped from ${before}`, cat);
      if (typing > 0) share = Math.min(1, share + dt * 0.003); // the visitor colours a bit now and then
      if (cat.state === 'teach' && was !== 'teach') { if (typing > 0) fail('teaches somebody who is busy colouring', cat); if (clock - (lessons.at(-1) ?? -99) < 40) fail('reminds too often', cat); lessons.push(clock); }
      if (cat.state === 'cheer' && was !== 'cheer') { if (share < STEPS[cheers.length]) fail('cheers too early', cat); cheers.push(share); }
      if (cat.state === 'beg' && was !== 'beg') { begs++; if (clock - lastBeg < 40) fail('begs too often', cat); lastBeg = clock; }
      if (cat.state === 'show' && was !== 'show') { tips++; if (clock - lastTip < 40) fail('points too often', cat); lastTip = clock; }
      if (['show', 'seek'].includes(cat.state) && was === cat.state && typing > 0.2) fail('still pointing while somebody types', cat);
      if (cat.state === 'beg' && was === 'beg' && typing > 0.2) fail('still begging while somebody types', cat);
      if (cat.cling && cat.hop && !cat.hop.cling && cat.y > cat.from[1] + 1 && was === 'near') fail('climbs down the side', cat);
      if (was === 'land' && ground && !cat.ledge && Math.abs(cat.y - floor()) > 2) fail('landed on nothing', cat);
      if (cat.state === 'leap' && was !== 'leap') { // no superhuman jumps, except letting go and dropping
        const up = cat.from[1] - cat.hop.y, wide = Math.abs(cat.hop.x - cat.from[0]);
        if (up > 215 * size() || wide > 370 * size()) fail(`jump of ${up | 0} up, ${wide | 0} across`, cat);
        highest = Math.max(highest, up / size()); furthest = Math.max(furthest, wide / size());
      }
      if (cat.dir !== dir) { dir = cat.dir; turns = [...turns.filter((t) => clock - t < 2), clock]; if (turns.length > 5) fail('keeps turning round', cat); }
      still = Math.hypot(cat.x - stuckAt[0], cat.y - stuckAt[1]) < 4 ? still + dt : 0;
      if (!still) stuckAt = [cat.x, cat.y];
      if (still > 60) fail('has not moved for a minute', cat);
    }
    const total = Object.values(seen).reduce((a, b) => a + b);
    if (!ground && (lessons[0] > 90 || lessons.length < 20 || cheers.length !== STEPS.length || cheers[0] > 0.2)) fail(`lessons from ${lessons[0]}s, ${lessons.length} in all, cheers at ${cheers}`, cat);
    if (cat.forced) fail('states were cut off late', cat);
    if (Object.keys(LIMIT).some((s) => !seen[s] && !(ground && ['climb', 'claw', 'drop', 'teach', 'cheer'].includes(s)) && !(ground && w0 < 700 && s === 'fumble') && !(!ground && ['hail', 'reach', 'scale', 'beg', 'mount', 'slip'].includes(s)))) fail(`never did: ${Object.keys(LIMIT).filter((s) => !seen[s])}`, cat);
    console.log(`${name} at ${fps}fps, 3h ok.`, snags, 'scratches,', regrown, 'balls torn,', tips, 'buttons shown, highest jump', highest.toFixed(0), 'furthest', furthest.toFixed(0), asked && ground ? `${asked} names, ${(seen.hail / 2.4).toFixed(0)} hellos, asked for a name ${begs} times.` : '', Object.entries(seen).sort((a, b) => b[1] - a[1]).map(([s, t]) => `${s} ${((t / total) * 100).toFixed(0)}%`).join(', '));
  }
}

/* a hunt that nobody disturbs always ends at the ball, however far away it is. Now and then it misses by a paw, on purpose */
for (const [w, ground] of [[1920, true], [1440, true], [1920, false], [1440, false], [390, false]]) for (const hunt of ['stalk', 'chase']) for (const fps of [60, 14]) for (let n = 0; n < 40; n++) {
  const random = seeded(n * 77 + w), size = () => (w < 700 ? 0.74 : 1.1), h = 900, floor = () => (ground ? h - 112 : null);
  const { cat, ball, ...brain } = createCat({ size, floor, box: () => ({ l: 70 * size(), r: w - 70 * size(), t: 118 * size(), b: floor() ?? h - 84 }), blocked: () => false, posts: () => [], ledges: () => [], snag() {}, print() {} }, random);
  brain.place(n % 2 ? 80 : w - 80, floor() ?? 200 + random() * 500);
  ball.x = 45 + random() * (w - 90); ball.y = ground ? h - 137 : 60 + random() * 750;
  cat.queue = [hunt]; cat.t = 9;
  let started = false, was = '', caught = false;
  for (let i = 0; i < 25 * fps && !caught; i++) {
    was = cat.state;
    brain.step(1 / fps);
    started ||= cat.state === hunt;
    const gap = Math.hypot(ball.x - cat.x, ball.y - cat.y);
    caught = started && (['maul', 'bat'].includes(cat.state) || (was === 'pounce' && cat.state === 'groom' && gap < 130 * size()));
    if (started && !caught && !['stalk', 'chase', 'pounce'].includes(cat.state)) fail(`gave up a ${hunt} with the ball ${gap | 0}px away`, cat);
  }
  if (!caught) fail(`never got to the ball, ${hunt}`, cat);
}
console.log('every hunt ends at the ball');

/* what it says: plain and short, and never one bubble on the heels of another, whichever cat is speaking */
{
  const random = seeded(5), voices = [createVoice(random), createVoice(random)], moments = Object.keys(LINES), chat = [[], []];
  for (const line of Object.values(LINES).flat()) if (line.length > 55 || /[;\u2013\u2014-]/.test(line)) fail(`bad line: ${line}`);
  let said = -99, until = 0, last = '';
  for (let t = 0; t < 72000; t += 0.25) {
    const who = random() < 0.5 ? 0 : 1, moment = moments[Math.floor(random() * moments.length)], line = voices[who](moment, t);
    if (!line) continue;
    const busy = said >= 0 && t < until;
    if (busy) fail(`${line} cut another one off`);
    until = t + reading(line); talking(until);
    if (t - said < 6) fail(`said ${line} only ${t - said}s after another`);
    if (line === last && LINES[moment].length > 1) fail(`said twice: ${line}`);
    said = t; last = line;
    if (['stalk', 'sit hero', 'sit foot', 'loaf', 'bat', 'watch'].includes(moment)) { if (t - (chat[who].at(-1) ?? -99) < 16) fail('chats too much'); chat[who].push(t); }
  }
  if (chat[0].length < 50) fail('hardly ever chats');
  console.log('lines ok');
}
