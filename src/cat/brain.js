/* What the cat is up to. No drawing and no DOM in here, so it can be run for hours in a test (see brain.test.js).

   Every state has a time limit. `run` may name the next state, and when the limit passes `then` decides.
   That is the whole guarantee: there is no way to stay anywhere for good. `leave` waits for the room to
   take it away, or for `stay`. */
export const LIMIT = {
  arrive: 2.5, leave: 1.3, look: 1.6, walk: 14, sit: 4, watch: 4.5, groom: 4.2, stretch: 1.9, yawn: 1.7, nap: 10,
  follow: 5, chase: 14, stalk: 20, pounce: 0.75, bat: 0.75, maul: 2.6, go: 9, rake: 2.8, climb: 5, claw: 2.8, drop: 1.4, pet: 6,
  near: 9, crouch: 0.42, leap: 0.95, land: 0.34, hail: 2.4, reach: 3,
  scale: 7, tear: 2.2, proud: 2.4, startle: 0.8,
  loaf: 8, belly: 3.4, knead: 3.2, dance: 3, scratch: 2.4, sneeze: 1.3, zoom: 5, beg: 5.2, seek: 9, show: 5.4, teach: 6, cheer: 3.4, hug: 7, dribble: 5,
  mount: 0.62, slip: 1.1, fumble: 1.2, tangled: 3.6,
};
const TURN_REST = 0.45; // seconds before it may turn round again
const REACH = 40;
const HIGH = 190, WIDE = 250; // the furthest it will jump, up and across. It is about 90 tall
const TRAVEL = new Set(['near', 'crouch', 'leap', 'land', 'scale', 'mount', 'slip', 'fumble']);
const OOPS = 0.12; // how often a climb or a jump goes wrong

/* The cat that lives on the menu bar (Cat.jsx) puts `take` here, and a room calls it when the cat comes home. */
export const bar = { size: 0.6, take: null };
export const STEPS = [0.055, 0.25, 0.5, 0.9]; // how much of the name has to be coloured before it says something
const TIRED = new Set(['sit', 'look', 'watch', 'loaf', 'groom', 'nap', 'yawn', 'walk', 'go', 'knead', 'dance', 'scratch']); // what it will get up from to ask for a name

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* world: { size, floor (y, or null when it can go anywhere), box() -> {l, r, t, b}, blocked(x, y),
            posts() -> [{ x, dir, foot, top }], ledges() -> [{ l, r, y, low, sides, reach }],
            where low is the bottom of a solid card, and sides are the two edges it can be climbed by,
            invite() -> [x, y] of the empty name box, or null when nobody should be asked,
            teach() -> a post to show the colouring on, or null, dye(x, y, n),
            share() -> how much of the name the visitor has coloured, busy() -> they are at it right now,
            tip() -> { x, y, ledge } of a button to point out, from the card's top edge or from the floor under it, or null,
            engaged() -> somebody is busy with the buttons or the name box,
            talks() -> may a bubble go up now,
            snag(x, y), print(x, y, angle) }
   dock() -> [x, y, l, r]: where the menu bar cat is, and the two ends of the bar */
export function createCat(world, random = Math.random) {
  const between = (a, b) => a + random() * (b - a);
  const cat = {
    x: 0, y: 0, dir: 1, lift: 0, speed: 0, walked: 0, state: 'sit', t: 0, span: 1.5, turned: 9,
    goal: null, post: null, stroke: 0, from: null, dock: null, forced: 0, ledge: null, hop: null, path: [], then: 'look', cling: false, away: false, ask: false, act: null, k: 0, pitch: 0, small: 0, begIn: 5, tipIn: 2, tip: null, teachIn: 9, step: 0, pets: 0, errand: false, interest: 1, asked: 9, petted: 9, there: false, queue: ['stalk', 'rake', 'groom', 'perch', 'watch', 'climb', 'stretch', 'nap'],
  };
  // no two visits alike: another order of events, and another temper
  cat.queue.sort(() => random() - 0.5);
  const temper = {}, mood = (what) => (temper[what] ??= between(0.4, 1.9));
  const ball = { x: 0, y: 0, vx: 0, vy: 0, held: false, wear: 0.45, torn: 0 }; // wear: 0 to 1, how much it would like to tear it
  const mouse = { x: 0, y: 0, on: false, idle: 99, fast: 0 };

  // what it is standing on, and how far it can go there
  const under = () => (cat.cling ? null : cat.ledge ? cat.ledge.y : world.floor());
  const room = () => (cat.ledge ? { l: cat.ledge.l, r: cat.ledge.r, t: cat.ledge.y, b: cat.ledge.y } : world.box());

  const spot = () => {
    const { l, r, t, b } = room();
    let p = [cat.x, cat.y];
    for (let i = 0; i < 20; i++) {
      p = [between(l, r), under() ?? between(t, b)];
      if (!world.blocked(...p) && Math.abs(p[0] - cat.x) > REACH * 2) break;
    }
    return p;
  };

  const behind = (x) => (x < cat.x ? -1 : 1) !== cat.dir && Math.abs(x - cat.x) >= 26 * world.size();
  const face = (x, rest = TURN_REST) => {
    if (!behind(x) || cat.turned < rest) return;
    cat.dir = -cat.dir;
    cat.turned = 0;
  };

  /* walks with a little weight: speeds up, slows down before it gets there. True on arrival. */
  const steer = (x, y, pace, stop, dt, rest) => {
    const { l, r, t, b } = room(), s = world.size();
    x = clamp(x, l, r);
    y = under() ?? clamp(y, t, b);
    const dx = x - cat.x, dy = y - cat.y, gap = Math.hypot(dx, dy) - stop;
    if (gap < 3) { cat.speed = 0; return true; }
    face(x, rest);
    if (!cat.turned) cat.speed = 0;
    if (behind(x)) { cat.speed = 0; return false; } // too soon to turn round, and it does not walk backwards
    cat.speed += (Math.min(pace * s, 30 * s + gap * 3.2) - cat.speed) * (1 - Math.exp(-dt * 6));
    const step = Math.min(gap, cat.speed * dt), d = gap + stop;
    cat.x += (dx / d) * step;
    cat.y += (dy / d) * step;
    cat.walked += step / s;
    world.print(cat, dx / d, dy / d);
    return false;
  };
  /* goes up to something that is waved about, and stays put until that is well away again. True when it is there. */
  const heel = (x, y, gap, pace, dt) => {
    const s = world.size(), off = Math.hypot(x - cat.x, under() === null ? y - cat.y : 0) / s;
    cat.there = off < (cat.there ? 170 : gap) || steer(x, y, pace, (gap - 6) * s, dt, 1.2);
    if (cat.there) { cat.speed = 0; face(x, 1.2); } // not worth spinning round for
    return cat.there;
  };

  const gap = (x, a) => Math.max(a.l - x, x - a.r, 0);
  /* Off a card it pushes away from the edge and lands clear of it. A card as wide as a phone has no
     clear side, so there it drops in front. */
  const down = (from, to) => {
    if (to) return null; // to the floor first, whatever comes after
    const s = world.size(), { l, r } = world.box(), y = world.floor();
    const side = from.sides.map((x, i) => [i ? from.r : from.l, x + (i ? 1 : -1) * between(80, 130) * s]).filter(([, x]) => x >= l && x <= r)
      .sort((m, n) => Math.abs(m[0] - cat.x) - Math.abs(n[0] - cat.x))[0];
    if (side) return [{ off: side[1], from: side[0], y }];
    const x = clamp(between(from.l, (from.l + from.r) / 2), cat.x - 170 * s, cat.x + 170 * s);
    return [{ off: x, from: null, y }];
  };
  /* How to get straight from one thing to another, or null. Under a card the way up is its side. */
  const link = (from, to) => {
    const s = world.size(), ground = { ...world.box(), y: world.floor() }, a = from ?? ground, b = to ?? ground;
    const up = a.y >= b.y, [high, low] = up ? [b, a] : [a, b];
    if (high.low === undefined || low.y < high.low) {
      const wide = Math.max(a.l - b.r, b.l - a.r, 0);
      return Math.abs(a.y - b.y) <= HIGH * s && wide <= WIDE * s ? [{ ledge: to }] : null;
    }
    if (!up) return down(from, to);
    const x = [...high.sides].sort((m, n) => gap(m, low) - gap(n, low))[0], grab = Math.min(high.low + 24 * s, low.y);
    if (low.y - grab > HIGH * s || gap(x, low) > WIDE * s) return null;
    return [{ cling: true, x, y: grab }, { scale: high.y + 34 * s }, { mount: to, x }];
  };
  /* Off it goes, by the fewest steps. On a wall it can walk anywhere, so there it only has to get close. */
  const travel = (to, then = 'look') => {
    const s = world.size();
    let path = null;
    if (world.floor() === null) {
      path = [{ ledge: to }];
      if (cat.ledge && to && Math.hypot(clamp(cat.x, to.l, to.r) - cat.x, to.y - cat.y) > HIGH * s) path.unshift({ ledge: null });
    } else {
      const ways = [[cat.ledge, []]], seen = new Set([cat.ledge]);
      for (const [at, steps] of ways) {
        if (at === to) { path = steps; break; }
        for (const next of [null, ...world.ledges()]) {
          const more = !seen.has(next) && link(at, next);
          if (more) { seen.add(next); ways.push([next, [...steps, ...more]]); }
        }
      }
      if (!path && cat.ledge) path = [{ ledge: null }];
    }
    if (!path) return enter('walk');
    const top = path.findIndex((p, i) => p.scale !== undefined && path[i + 1].mount === to);
    if (then === 'beg' && top >= 0) { // it can reach the box from the side of the card, on the way up
      const y = world.invite()?.[1] ?? cat.y;
      path.splice(top, 0, { scale: Math.max(path[top].scale, y + 62 * s) }, { beg: true });
      then = 'sit';
    }
    cat.path = path;
    cat.then = then;
    advance();
  };
  const advance = () => {
    const step = cat.path.shift(), s = world.size();
    if (!step) return enter(cat.then, rest()[cat.then]);
    if (step.beg) return enter('beg');
    if (step.scale !== undefined) { cat.goal = [cat.x, step.scale]; return enter('scale'); }
    const lip = (k, x) => (Math.abs(x - k.l) < Math.abs(x - k.r) ? k.l : k.r); // the end of the top edge nearest to x
    if (step.mount) { cat.hop = { ledge: step.mount, x: lip(step.mount, step.x), y: step.mount.y }; return enter('mount'); }
    if (step.off !== undefined) {
      cat.hop = { ledge: null, x: step.off, y: step.y, out: true };
      cat.goal = [step.from ?? cat.x, cat.y];
      return enter('near');
    }
    const { l, r, t, b } = world.box(), from = room();
    let { x, y } = step;
    if (step.ledge) { x = clamp(cat.x, step.ledge.l, step.ledge.r); x += (between(step.ledge.l, step.ledge.r) - x) * 0.3; y = step.ledge.y; }
    else if (!step.cling) { // down to the ground, beside whatever it was on
      const out = 80 * s, was = cat.ledge ?? { l: cat.x, r: cat.x };
      const side = cat.dir > 0 ? [was.r + out, was.l - out] : [was.l - out, was.r + out];
      x = side.find((v) => v >= l && v <= r) ?? clamp(cat.x + cat.dir * 40 * s, l, r);
      y = world.floor() ?? clamp(cat.y + 60 * s, t, b);
      if (world.blocked(x, y)) y = clamp(cat.y - 40 * s, t, b);
    }
    cat.hop = { ledge: step.ledge ?? null, cling: !!step.cling, x, y };
    if (cat.ledge && !step.ledge && !step.cling && random() < OOPS) return enter('fumble'); // loses its footing on the way down
    if (cat.cling) return enter('leap'); // already hanging on, so just let go
    // a run up: never from straight underneath
    const away = 85 * s, spots = [x - away, x + away].filter((v) => v >= from.l && v <= from.r).sort((m, n) => Math.abs(m - cat.x) - Math.abs(n - cat.x));
    cat.goal = [y < cat.y - 20 * s ? spots[0] ?? clamp(x, from.l, from.r) : clamp(x, from.l, from.r), under() ?? clamp(cat.y, y - 40 * s, y + 130 * s)];
    if (step.ledge && !cat.ledge && world.blocked(...cat.goal)) { // not in front of the words on it: from beside the card, or from above
      const out = [step.ledge.r + 95 * s, step.ledge.l - 95 * s].find((v) => v <= from.r && v >= from.l && !world.blocked(v, cat.goal[1]));
      if (out) { cat.goal[0] = out; cat.hop.x = clamp(out, step.ledge.l, step.ledge.r); } else cat.goal[1] = y - 40 * s;
    }
    if (Math.abs(cat.goal[0] - cat.hop.x) < Math.abs(cat.x - cat.hop.x) - 4 || Math.abs(cat.x - cat.hop.x) < 40 * s || cat.goal[1] !== cat.y) return enter('near');
    enter('crouch');
  };
  /* off a wall it is hanging on, back to where it came from, and then it washes as if that was the plan */
  const fall = () => { cat.path = [{ ledge: cat.below ?? null }]; cat.then = 'groom'; cat.miss = true; advance(); };

  const enter = (state, span) => {
    if (cat.ledge && ['chase', 'stalk', 'follow', 'go', 'zoom'].includes(state)) return travel(null, state);
    if (!TRAVEL.has(state)) { cat.errand = false; if (state !== 'beg' || !cat.cling) { cat.path = []; cat.cling = false; } }
    cat.act = null; cat.pitch = 0; cat.there = false;
    if (cat.state === 'climb' || cat.state === 'claw') { if (state !== 'climb' && state !== 'claw' && state !== 'slip' && state !== 'leave') { cat.after = state === 'chase' || state === 'pet' ? state : 'look'; state = 'drop'; } }
    cat.state = state;
    cat.t = 0;
    cat.stroke = 0;
    cat.lift = 0;
    cat.span = Math.min(LIMIT[state], span ?? LIMIT[state]);
    if (!MOVES.has(state)) cat.speed = 0;
    if (state === 'show') { cat.how = cat.tip.ledge ? 'down' : 'up'; cat.tipIn = between(45, 90); }
    if (state === 'seek') cat.goal = [cat.tip.x - (cat.tip.x < cat.x ? -1 : 1) * 32 * world.size(), cat.y];
    if (state === 'teach') cat.teachIn = between(40, 95);
    if (state === 'beg') { cat.begIn = between(45, 100); cat.how = Math.floor(random() * 3); } // taps, scratches, or sways and stares
    if (state === 'walk') cat.goal = spot();
    if (state === 'zoom') cat.goal = [spot(), spot(), spot(), spot()].sort((a, b) => Math.abs(b[0] - cat.x) - Math.abs(a[0] - cat.x))[0]; // right across the room
    if (state === 'go') {
      const posts = world.posts();
      cat.post = cat.want === 'teach' ? cat.lesson : posts[Math.floor(random() * posts.length)] ?? null;
    }
    if (state === 'leap') {
      cat.below = cat.ledge;
      if (Math.abs(cat.hop.x - cat.x) > 6 * world.size()) cat.dir = cat.hop.x < cat.x ? -1 : 1; // never backwards
      cat.hop.short = !cat.cling && cat.hop.ledge && cat.y - cat.hop.y > 90 * world.size() && random() < OOPS;
      if (cat.hop.cling) cat.slips = cat.hop.y > cat.path[0]?.scale + 40 * world.size() && random() < OOPS * 1.6;
    }
    if (state === 'fumble') { const k = cat.ledge ?? cat.hop.ledge; cat.goal = [cat.hop.short ? cat.x : clamp(cat.x + cat.dir * 20 * world.size(), k.l, k.r), k.y + 94 * world.size()]; cat.below = cat.hop.short ? cat.below : null; cat.ledge = null; cat.cling = true; }
    if (state === 'mount') cat.dir = cat.hop.x < cat.x ? -1 : 1;
    if (state === 'crouch') { cat.dir = cat.hop.x < cat.x ? -1 : 1; cat.turned = 0; }
    if (['mount', 'fumble', 'tangled'].includes(state) || state === 'drop' || state === 'leap' || state === 'pounce' || state === 'arrive' || state === 'leave') cat.from = [cat.x, cat.y];
    if (state === 'pounce') { const x = ball.x - cat.dir * REACH * 0.7 * world.size(); cat.goal = [(x - cat.x) * cat.dir > 0 ? x : cat.x, world.floor() ?? ball.y + 20 * world.size()]; }
    if (state === 'pounce' && (cat.miss = random() < 0.14)) cat.goal[0] += cat.dir * 90 * world.size(); // right over it
    if (state === 'dribble') { const { l, r } = world.box(), far = 90 * world.size(); cat.goal = [clamp(cat.x + cat.dir * between(160, 420) * world.size(), l + far, r - far), cat.y]; }
    if (state === 'drop') { cat.dir = -cat.dir; cat.turned = 0; cat.goal = [cat.x + cat.dir * 26 * world.size(), clamp(cat.post.foot + 24 * world.size(), 0, world.box().b)]; }
  };
  const MOVES = new Set(['zoom', 'dribble', 'seek', 'near', 'walk', 'follow', 'chase', 'stalk', 'go']);
  const rest = () => ({ sit: between(1.6, 3.6), groom: between(2.4, 4.2), nap: between(6, 10), loaf: between(4, 8), watch: between(2.2, 4.4), look: between(0.6, 1.4), reach: between(1.8, 3) });

  const begging = () => cat.begIn <= 0 && !cat.ask && world.talks?.() && world.invite?.();

  const pointing = () => cat.tipIn <= 0 && world.talks?.() && !world.busy?.() && !world.engaged?.();
  /* off to give a lesson, ask for a name or point at a button. False when there is nothing to do, and then whatever it was at goes on */
  const help = () => {
    // at the start of the visit, and then once in a long while
    if (cat.state !== 'go' && cat.teachIn <= 0 && world.talks?.() && !world.busy?.()) {
      if ((cat.lesson = world.teach?.())) { cat.want = 'teach'; enter('go'); return true; }
      cat.teachIn = 3; // no letter close enough
    }
    if (begging()) {
      const [x] = world.invite(), at = world.ledges().find((k) => k.reach && k.l - 60 <= x && k.r + 60 >= x);
      cat.begIn = between(45, 75);
      if (at) { if (cat.ledge === at) enter('beg'); else travel(at, 'beg'); return true; }
    }
    if (cat.state === 'go' || !pointing()) return false;
    cat.tip = world.tip?.();
    cat.tipIn = cat.tip ? between(45, 90) : 3; // no button on screen yet
    if (!cat.tip) return false;
    if (cat.ledge === cat.tip.ledge) enter('seek'); else travel(cat.tip.ledge, 'seek');
    return true;
  };

  /* makes up its mind. Rests come after effort, and the ball and the mouse are only two of many ideas. */
  const decide = () => {
    const ledges = world.ledges();
    if (cat.ask) { // somebody has just had their name knitted
      cat.ask = false;
      const at = ledges.filter((k) => k.reach).sort((a, b) => Math.abs((a.l + a.r) / 2 - cat.x) - Math.abs((b.l + b.r) / 2 - cat.x))[0];
      if (at) { if (cat.ledge === at) return enter('hail'); travel(at, 'hail'); cat.errand = true; return; }
    }
    if (help()) return;
    if (!cat.ledge && world.blocked(cat.x, cat.y)) return enter('walk');
    let next = cat.queue.shift();
    if (!next) {
      const odds = [['walk', cat.ledge ? 8 : 22], ['sit', 12], ['groom', 12], ['rake', 11], ['climb', world.floor() === null ? 18 : 0], ['look', 7], ['stretch', 7], ['yawn', 5], ['nap', 6], ['loaf', 9], ['sneeze', 4], ['knead', 8], ['scratch', 7], ['dance', 4], ['zoom', 5], ['stalk', ball.torn ? 0 : 9 + 22 * ball.wear], ['perch', ledges.length > (cat.ledge ? 1 : 0) ? (cat.ledge ? 7 : 16) : 0], ['down', cat.ledge ? 16 : 0], ['reach', cat.ledge?.reach ? 16 : 0], ['follow', mouse.on && mouse.idle < 5 ? 5 : 0], ['watch', 6]];
      for (const o of odds) o[1] *= mood(o[0]);
      let roll = random() * odds.reduce((sum, [, n]) => sum + n, 0);
      next = odds.find(([, n]) => (roll -= n) < 0)?.[0] ?? 'sit';
      if (next === cat.last) next = 'walk'; // never the same thing twice in a row
    }
    cat.last = next;
    if (next === 'perch') {
      const others = ledges.filter((k) => k !== cat.ledge);
      if (others.length) return travel(others[Math.floor(random() * others.length)], random() < 0.5 ? 'sit' : 'look');
      next = 'walk';
    }
    if (next === 'down') return travel(null);
    if (next === 'climb' && world.floor() !== null) next = 'rake';
    cat.want = next;
    if (next === 'rake' || next === 'climb') return enter('go');
    enter(next, rest()[next]);
  };

  const push = (hit, up) => {
    ball.vx = cat.dir * hit * world.size();
    ball.vy = world.floor() === null ? between(-0.6, 0.6) * hit * world.size() : -up * world.size();
  };
  const near = () => !ball.torn && Math.abs(ball.x - cat.x) < REACH * 2.1 * world.size() && Math.abs(ball.y - cat.y) < REACH * 1.9 * world.size();
  const beside = () => [ball.x - Math.sign(ball.x - cat.x || 1) * REACH * world.size(), ball.y + 16 * world.size()];
  /* one drag of the claws, `every` seconds apart */
  const claws = (every, x, y) => {
    const n = Math.floor(cat.t / every);
    if (n <= cat.stroke) return;
    cat.stroke = n;
    world.snag(x + between(-3, 3), y + between(-8, 8));
  };

  /* one jump: a real arc, nose up on the way up and down on the way down */
  const fly = (fx, fy, x, y, k, out) => {
    const s = world.size(), rise = y - fy, high = Math.max(16 * s, rise < 0 ? -rise * 0.32 + 8 * s : 0) + Math.abs(x - fx) * 0.08;
    cat.x = fx + (x - fx) * (out ? 1 - (1 - k) ** 1.5 : k); // pushing off an edge, it is clear of it before it drops
    cat.y = fy + rise * k - 4 * high * k * (1 - k);
    cat.k = k;
    cat.pitch = clamp(Math.atan2(rise - 4 * high * (1 - 2 * k), Math.max(Math.abs(x - fx), 60 * s)) * 0.6, -0.7, 0.35);
  };
  const airtime = (dx, dy) => clamp(0.34 + Math.hypot(dx, dy) / 1000, 0.42, 0.92);
  const phase = (act) => { cat.act = act; cat.t = 0; cat.speed = 0; };
  /* a run in a straight line, on the bar or towards it. True on arrival. */
  const dash = (x, pace, dt) => {
    const unit = cat.small ? bar.size : world.size(), step = pace * unit * dt, gap = x - cat.x;
    if (Math.abs(gap) <= step) { cat.x = x; return true; }
    cat.speed = pace * world.size();
    cat.dir = gap < 0 ? -1 : 1;
    cat.x += cat.dir * step;
    cat.walked += step / unit;
    return false;
  };

  const RUN = {
    /* off the menu bar: to the end of it, crouch, jump. It grows on the way, because the bar is further off. */
    arrive(dt) {
      const [bx, by] = cat.dock(), [gx, gy] = cat.goal;
      if (cat.act === 'duck') { // the floor is out of sight below the bar, so it slips down behind
        if (cat.t < 0.4) { cat.x = bx; cat.y = by; return; }
        cat.small = 0; cat.x = gx; cat.y = world.floor();
        return 'look';
      }
      if (cat.act !== 'leap') cat.y = by;
      if (cat.act === 'walk' && dash(cat.exit, 360, dt)) { phase('crouch'); cat.dir = gx < cat.x ? -1 : 1; }
      if (cat.act === 'crouch' && cat.t > 0.36) phase('leap');
      if (cat.act !== 'leap') return;
      const [fx, fy] = cat.air ? cat.from : [cat.exit, by], k = clamp(cat.t / airtime(gx - fx, gy - fy), 0, 1);
      fly(fx, fy, gx, gy, k);
      cat.small = cat.was * (1 - k);
      if (k === 1) { cat.then = 'look'; return 'land'; }
    },
    /* and back: to the near end of the bar. The jump is measured from the bar, which stays put while the page moves. */
    leave(dt) {
      const [, by, l, r] = cat.dock(), x = clamp(cat.x, l, r), s = world.size(), low = cat.y - by;
      if (cat.act !== 'leap' && world.floor() !== null && low > 80 * s) { cat.away = 'hoist'; cat.x = x; return; } // too late, it climbs up from behind
      if (cat.act === 'run' && (cat.ledge || world.floor() === null || Math.abs(x - cat.x) < 190 * s || low > 20 * s || dash(x, 420, dt))) { phase('crouch'); cat.dir = x < cat.x || (x === cat.x && cat.dir < 0) ? -1 : 1; }
      if (cat.act === 'crouch' && cat.t > 0.16) { phase('leap'); cat.ledge = null; cat.from = [cat.x, low]; cat.goal = [x, 0]; }
      if (cat.act !== 'leap') return;
      const k = clamp(cat.t / airtime(cat.goal[0] - cat.from[0], cat.from[1]), 0, 1);
      fly(cat.from[0], by + cat.from[1], cat.goal[0], by, k);
      cat.small = cat.was + (1 - cat.was) * k;
      if (k === 1) cat.away = 'land';
    },
    walk: (dt) => steer(...cat.goal, 105, 0, dt) && 'next',
    zoom: (dt) => (steer(...cat.goal, 330, 0, dt) ? 'look' : undefined), // no reason at all
    follow(dt) {
      if (!mouse.on) return 'next';
      if (heel(mouse.x, mouse.y + 40 * world.size(), 72, 150, dt) && mouse.idle > 1.2) return 'watch';
    },
    chase(dt) {
      if (ball.torn) return 'look';
      if (ball.held) return heel(ball.x, ball.y + 16 * world.size(), 62, 210, dt) && cat.t > 2.5 ? 'watch' : undefined;
      cat.there = false; // thrown, so down on all fours and after it
      cat.span = LIMIT.chase; // it only gives up on a ball that somebody is holding
      if (!near() && !steer(...beside(), 240, 10, dt)) return;
      cat.speed = 0;
      face(ball.x);
      if (!behind(ball.x)) return random() < 0.5 ? 'pounce' : 'bat';
    },
    stalk(dt) {
      if (ball.torn) return 'look';
      if (ball.held) return 'chase';
      const far = Math.hypot(ball.x - cat.x, ball.y - cat.y) > 260 * world.size(); // trots up, then creeps the last bit
      if (steer(...beside(), far ? 150 : 62, REACH * 1.1 * world.size(), dt) || (near() && cat.t > 0.8)) { face(ball.x); if (!behind(ball.x)) return 'pounce'; }
    },
    pounce() {
      const k = clamp((cat.t - 0.34) / 0.32, 0, 1); // a wiggle, then the jump
      cat.x = cat.from[0] + (cat.goal[0] - cat.from[0]) * k;
      cat.y = cat.from[1] + (cat.goal[1] - cat.from[1]) * k;
      cat.lift = Math.sin(k * Math.PI) * 34 * world.size();
      if (k === 1 && cat.miss) return 'groom'; // nothing happened, it meant to do that
      if (k === 1) return near() && !ball.held ? (random() < 0.6 ? 'maul' : 'bat') : 'look';
    },
    bat() {
      if (!cat.stroke) face(ball.x, 1.2);
      if (!cat.stroke && cat.t > 0.28) { cat.stroke = 1; if (near() && !ball.held) push(between(260, 420), between(180, 420)); }
    },
    maul() { // both paws on it
      if (!near() || ball.held) return 'look';
      const s = world.size(), n = Math.floor(cat.t / 0.17);
      if (n > cat.stroke) { cat.stroke = n; ball.vx = (n % 2 ? 1 : -1) * 46 * s; ball.vy = 0; }
      if (cat.t > cat.span - 0.12) {
        if (random() < 0.1 + 0.55 * ball.wear) return 'tear';
        ball.wear = Math.min(1, ball.wear + 0.15);
        // or the game ends some other way: it gets bored, falls asleep on it, or rolls it off somewhere
        let roll = random();
        if ((roll -= 0.3) < 0) return 'hug';
        if ((roll -= 0.27) < 0) return 'dribble';
        if ((roll -= 0.16) < 0) return 'yawn';
        push(between(200, 380), between(140, 320));
        return 'look';
      }
    },
    hug() { ball.vx = ball.vy = 0; if (!near() || ball.held) return 'look'; },
    dribble(dt) { // pushes it along with its nose
      const s = world.size();
      if (ball.held || !near()) return 'look';
      if (behind(cat.goal[0])) return 'sit'; // up against the end of the room
      if (steer(...cat.goal, 95, 0, dt)) return 'sit';
      ball.vx = ball.vy = 0;
      ball.x += (cat.x + cat.dir * 52 * s - ball.x) * (1 - Math.exp(-dt * 10));
    },
    teach() { // a couple of colours, a look at you, and that was the lesson
      if (world.busy()) return 'look';
      const s = world.size(), n = Math.floor(cat.t / 0.16);
      if (n === cat.stroke || cat.t % 2.4 > 1.6) return;
      cat.stroke = n;
      world.dye(cat.x + cat.dir * between(30, 62) * s, cat.y - between(62, 122) * s, Math.floor(cat.t / 2.4));
    },
    go(dt) {
      if (cat.want === 'teach' && world.busy()) return 'look';
      if (!cat.post) return 'walk';
      const s = world.size(), { x, dir, foot } = cat.post;
      if (!steer(x - dir * 40 * s, foot + 20 * s, cat.want === 'teach' ? 210 : 120, 0, dt)) return;
      if (cat.dir !== dir && cat.turned < TURN_REST) return;
      if (cat.dir !== dir) { cat.dir = dir; cat.turned = 0; }
      return cat.want;
    },
    rake() { claws(0.27, cat.x + cat.dir * 44 * world.size(), cat.y - 84 * world.size()); },
    climb(dt) {
      const s = world.size(), { x, foot, top } = cat.post, up = Math.max(top + 112 * s, foot - (foot - top) * 0.62);
      cat.x += (x - cat.x) * (1 - Math.exp(-dt * 12));
      if (cat.t < 0.25) return;
      cat.y -= 88 * s * dt;
      cat.walked += 88 * dt;
      if (cat.y <= up) return random() < OOPS * 1.6 ? 'slip' : 'claw';
    },
    claw() { claws(0.25, cat.post.x + cat.dir * 15 * world.size(), cat.y - 88 * world.size()); },
    drop() {
      const k = clamp(cat.t / 0.42, 0, 1);
      cat.x = cat.from[0] + (cat.goal[0] - cat.from[0]) * k;
      cat.y = cat.from[1] + (cat.goal[1] - cat.from[1]) * k * k;
      if (k === 1) return cat.after;
    },
    near: (dt) => (steer(...cat.goal, 150, 0, dt) ? 'crouch' : undefined),
    leap() {
      const { x, y, ledge, cling } = cat.hop, [fx, fy] = cat.from;
      const k = clamp(cat.t / airtime(x - fx, y - fy), 0, 1);
      if (cling) { cat.x = fx + (x - fx) * k; cat.y = fy + (y - fy) * (1 - (1 - k) ** 2); } // straight up the wall, arms out
      else fly(fx, fy, x, cat.hop.short ? y + 60 * world.size() : y, k, cat.hop.out);
      if (k < 1) return;
      if (cat.hop.short) return 'fumble';
      cat.ledge = ledge;
      cat.cling = cling;
      cat.lift = 0;
      if (!cling) return 'land';
      advance();
    },
    /* hand over hand along the side of a card */
    scale(dt) {
      if (cat.slips && cat.t > 0.7) { cat.slips = false; return 'slip'; }
      const to = cat.goal[1], step = 170 * world.size() * dt, left = to - cat.y;
      cat.y += clamp(left, -step, step);
      cat.walked += Math.min(step, Math.abs(left)) / world.size();
      if (Math.abs(left) <= step) advance();
    },
    /* hauls itself over the edge: up first, then in */
    mount() {
      const k = clamp(cat.t / 0.55, 0, 1), up = clamp(k / 0.5, 0, 1), over = clamp((k - 0.4) / 0.6, 0, 1);
      cat.y = cat.from[1] + (cat.hop.y - cat.from[1]) * up;
      cat.x = cat.from[0] + (cat.hop.x - cat.from[0]) * over * (2 - over);
      if (k === 1) { cat.cling = false; cat.ledge = cat.hop.ledge; cat.y = cat.hop.y; advance(); }
    },
    /* the claws do not hold: down it slides, and either it hangs on and tries again, or it lets go */
    slip(dt) {
      const s = world.size(), low = cat.cling ? cat.y + 1e3 : cat.post.foot;
      claws(0.12, cat.x + between(-20, 20) * s, cat.y - 90 * s);
      if (cat.t < 0.55) cat.y = Math.min(low, cat.y + 150 * s * dt);
      if (cat.t < 1) return;
      if (!cat.cling) return 'groom';
      if (random() < 0.5 && Math.abs((cat.below?.y ?? world.floor()) - cat.y) < 230 * s) return void fall();
      cat.path.unshift({ scale: cat.goal[1] });
      advance();
    },
    /* hanging off an edge by the front paws, legs going */
    fumble() {
      const k = clamp(cat.t / 0.2, 0, 1);
      cat.x = cat.from[0] + (cat.goal[0] - cat.from[0]) * k;
      cat.y = cat.from[1] + (cat.goal[1] - cat.from[1]) * k;
      if (cat.t > 1) fall();
    },
    tangled(dt) { // the wool won
      const step = 200 * world.size() * dt;
      cat.x += clamp(ball.x - cat.x, -step, step);
      if (world.floor() === null) cat.y += clamp(ball.y + 22 * world.size() - cat.y, -step, step);
    },
    tear() { // it has had enough of that ball
      if (cat.t > 2.1) return random() < 0.4 ? 'tangled' : 'proud';
      if (cat.t > 0.35 && !ball.torn) { ball.torn = 0.001; ball.vx = ball.vy = 0; }
    },
    reach() { claws(0.25, cat.x, cat.y - 92 * world.size()); },
    watch() { if (cat.t > 0.8) return; if (mouse.on) face(mouse.x, 1.2); else if (ball.held) face(ball.x, 1.2); }, // one look, then it stares at nothing
    seek(dt) { // along the edge or the floor, to where the button is
      if (world.engaged() || cat.ledge !== cat.tip.ledge) return 'look';
      if (steer(...cat.goal, 120, 6, dt)) return 'show';
    },
    show() { if (world.engaged()) return 'look'; face(cat.tip.x); }, // they have seen it, or are busy
    beg() { // taps the empty box, then looks up at you
      if (!world.invite?.()) cat.t = cat.span;
      else face(world.invite()[0]);
    },
  };
  /* what follows when the time is simply up */
  const THEN = { nap: 'stretch', climb: 'claw', claw: 'drop', drop: 'look', pounce: 'look', bat: 'look', maul: 'sit', rake: 'sit', chase: 'sit', near: 'look', crouch: 'leap', leap: 'land', scale: 'look', mount: 'look', slip: 'look', fumble: 'look', tangled: 'sit', tear: 'proud', proud: 'sit', startle: 'chase', hail: 'reach', reach: 'sit', seek: 'look', show: 'sit', teach: 'sit', cheer: 'sit', hug: 'stretch', dribble: 'sit', belly: 'sit', knead: 'sit', dance: 'sit', scratch: 'sit', zoom: 'look', leave: 'leave' };

  return {
    cat, ball, mouse,
    box: () => world.invite?.(),
    /* somebody is playing with the ball. It is often in the mood, never always. */
    tempt() {
      if (['tear', 'proud', 'startle', 'tangled', 'mount', 'slip', 'fumble', 'scale', 'near', 'crouch', 'leap', 'land', 'hail', 'reach', 'arrive', 'leave', 'pounce', 'maul', 'bat', 'chase', 'drop', 'pet', 'belly', 'beg', 'teach', 'cheer'].includes(cat.state)) return;
      if (ball.torn || cat.asked < 2.5) return; // it is asked now and then, not every frame
      cat.asked = 0;
      if (cat.state === 'nap') return enter('startle'); // woken by a flying ball
      if (random() > cat.interest) return;
      ball.wear = Math.min(1, ball.wear + 0.15); // a game makes it wild
      cat.interest = Math.max(0.2, cat.interest - 0.35); // the novelty wears off, then comes back
      enter('chase', between(2.5, 5));
    },
    /* a name has been knitted: go up, wave, and try it out with the claws */
    greet() { cat.ask = true; if (['sit', 'look', 'walk', 'go', 'rake', 'groom', 'nap', 'yawn', 'stretch', 'watch', 'loaf', 'knead', 'dance', 'scratch', 'zoom', 'sneeze', 'follow', 'stalk', 'chase'].includes(cat.state)) decide(); },
    pet() {
      if (['leap', 'mount', 'slip', 'fumble', 'tangled', 'scale', 'crouch', 'arrive', 'leave', 'drop', 'startle', 'beg', 'belly', 'pounce', 'tear'].includes(cat.state)) return;
      cat.pets = cat.petted < 7 ? cat.pets + 1 : 1;
      cat.petted = 0;
      if (cat.pets >= 3) { cat.pets = 0; enter('belly'); } else enter('pet', 2.4); // keep going and it rolls over
    },
    leave(dock) {
      if (cat.state === 'leave') return;
      const air = cat.cling || ['leap', 'arrive', 'climb', 'claw', 'pounce', 'drop'].includes(cat.state), on = cat.ledge;
      cat.dock = dock; cat.away = false; cat.was = cat.small;
      cat.hop = null; cat.cling = false; cat.ledge = null;
      if (cat.state === 'climb' || cat.state === 'claw') cat.state = 'sit';
      enter('leave');
      cat.ledge = on;
      const [, by, l, r] = dock();
      phase(air ? 'leap' : 'run');
      if (air) { cat.ledge = null; cat.from = [cat.x, cat.y - by]; cat.goal = [clamp(cat.x, l, r), 0]; }
    },
    /* from the menu bar, or from mid air when somebody scrolls off and straight back again */
    arrive(dock, air = false) {
      const [bx, by, bl, br] = dock();
      if (!air) { cat.x = bx; cat.y = by; cat.small = 1; }
      const s = world.size(), { l, r, t, b } = world.box(), floor = world.floor();
      cat.dock = dock; cat.air = air; cat.was = cat.small; cat.exit = cat.x;
      cat.ledge = cat.hop = null; cat.cling = false;
      cat.state = 'sit';
      enter('arrive');
      phase(air ? 'leap' : 'walk');
      let way = cat.x > (l + r) / 2 ? -1 : 1;
      if (floor === null) {
        cat.goal = [clamp(cat.x + way * between(90, 190) * s, l, r), clamp(cat.y - between(40, 150) * s, t, b)];
        if (world.blocked(...cat.goal)) cat.goal[0] = clamp(cat.x + between(260, 380) * s, l, r);
        while (world.blocked(...cat.goal) && cat.goal[1] > t) cat.goal[1] -= 20 * s; // a card right across a phone: clear it
      } else {
        if (!air) { // off the near end if there is floor beyond it, or else straight up onto the floor behind
          const end = [[br, 1, r - br], [bl, -1, bl - l]].filter(([, , free]) => free > 120 * s).sort((m, n) => Math.abs(m[0] - cat.x) - Math.abs(n[0] - cat.x))[0];
          if (end) [cat.exit, way] = end;
        }
        let x = clamp(cat.exit + way * between(125, 165) * s, l, r);
        if (Math.abs(x - ball.x) < 90 * s) x = ball.x + way * 95 * s; // not on top of the ball
        if (x < l || x > r) x = ball.x - way * 95 * s;
        cat.goal = [x, floor];
        if (!air && by < floor - 14) { phase('duck'); const post = world.posts()[0]; cat.goal[0] = clamp((post?.x ?? x) - 90 * s, l, r); }
      }
      if (cat.act !== 'walk') cat.dir = cat.goal[0] < cat.x ? -1 : 1;
    },
    place(x, y) { cat.x = x; cat.y = y; cat.state = 'sit'; cat.t = 0; cat.span = 1.4; },
    /* called while the room is open: somebody scrolled off and straight back again, so turn round in mid air */
    stay() {
      if (cat.state !== 'leave') return;
      if (cat.act === 'leap') this.arrive(cat.dock, true); else enter('look');
    },
    /* the room changed size: everything has to fit in it again */
    refit() {
      cat.ledge = cat.hop = null; cat.path = []; cat.cling = false;
      const { l, r, t, b } = world.box();
      cat.x = clamp(cat.x, l, r); cat.y = world.floor() ?? clamp(cat.y, t, b);
      ball.x = clamp(ball.x, l, r); ball.y = clamp(ball.y, t, b);
      if (cat.state !== 'leave') { cat.post = null; cat.small = 0; cat.act = null; cat.pitch = 0; cat.state = 'sit'; cat.t = 0; cat.span = 1; cat.speed = 0; cat.lift = 0; }
    },
    step(dt, quiet = false) {
      cat.t += dt; cat.turned += dt; cat.asked += dt; cat.petted += dt; cat.begIn -= dt; cat.tipIn -= dt; cat.teachIn -= dt; mouse.idle += dt;
      cat.interest = Math.min(1, cat.interest + dt * 0.04);
      if (!ball.torn) ball.wear = Math.min(1, ball.wear + dt / 110);
      // with motion off it only ever sits, unless you play with it
      if (quiet && !['chase', 'pet', 'leave', 'arrive', 'sit'].includes(cat.state)) { cat.path = []; cat.cling = false; cat.state = 'sit'; cat.t = 0; cat.lift = 0; }
      if (!quiet && TIRED.has(cat.state) && cat.t > 0.6) help();
      if (!quiet && TIRED.has(cat.state) && world.share?.() >= STEPS[cat.step] && world.talks() && !world.busy() && !world.blocked(cat.x, cat.y)) {
        while (world.share() >= STEPS[cat.step]) cat.step++;
        enter('cheer');
      }
      const next = RUN[cat.state]?.(dt);
      if (next === 'next') { if (quiet) enter('sit'); else decide(); }
      else if (next) enter(next, rest()[next]);
      else if (cat.t >= cat.span) {
        if (cat.t > LIMIT[cat.state] + 0.1) cat.forced++;
        const then = THEN[cat.state];
        if (quiet && cat.state !== 'leave') enter('sit');
        else if (then === 'leave') cat.t = cat.span;
        else if (cat.state === 'land' || (cat.state === 'beg' && cat.path.length)) advance();
        else if (then) enter(then, rest()[then]);
        else decide();
      }
      if (!['leave', 'arrive', 'leap'].includes(cat.state) && !cat.cling) {
        const { l, r, t, b } = room();
        cat.x = clamp(cat.x, l, r);
        cat.y = under() ?? clamp(cat.y, t, b);
      }
    },
  };
}

/* Where it is looking, from its head, in px. It has a life of its own: mostly it looks about, now and then it
   glances at a pointer that rushes past or comes close, and then it loses interest for a while. */
export function createGaze(random = Math.random) {
  let aim = [60, 6], left = 0, glance = 0, bored = 2;
  return (dt, [x, y], dir, mouse, focus, near) => {
    left -= dt; glance -= dt; bored -= dt;
    if (focus) return [focus[0] - x, focus[1] - y];
    const dx = mouse.x - x, dy = mouse.y - y;
    if (bored < 0 && mouse.on && (mouse.fast > 1.6 || (mouse.idle < 0.3 && Math.hypot(dx, dy) < near))) { glance = 0.6 + random() * 0.8; bored = glance + 4 + random() * 6; }
    mouse.fast = 0;
    if (glance > 0 && mouse.on) return [dx, dy];
    if (left < 0) {
      left = 1.2 + random() * 3;
      aim = [[60, 6], [60, 6], [50, -34], [54, 34], [-20, -6], [4, 4]][Math.floor(random() * 6)];
    }
    return [aim[0] * dir, aim[1]];
  };
}
