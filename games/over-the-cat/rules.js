// Over the Cat: volleyball for two socks, with a cat for a net. Plain data in, plain data out.
// Lengths are in the picture's own units: the couch is 1600 wide (1040 on an upright phone), the seat is at y = FLOOR, y goes down.

export const FLOOR = 690, HEAD = 92, HR = 46, WALL = 64, CEIL = 34, TO = 5, ROUNDS = 2;
const { sin, cos, min, max, abs, hypot, sqrt, sign, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k;

/** How she sits: half her width, her height at the shoulders, where her head is, how wide her chest is, and how far her paws are up. */
export const POSES = {
  loaf: { bw: 205, bh: 150, hy: 142, hr: 76, cw: 75, paw: 0 },
  sit: { bw: 162, bh: 262, hy: 290, hr: 78, cw: 96, paw: 0 },
  beg: { bw: 146, bh: 318, hy: 352, hr: 78, cw: 90, paw: 1 },
  crouch: { bw: 214, bh: 126, hy: 104, hr: 76, cw: 70, paw: 0 },
};
const KEYS = ['bw', 'bh', 'hy', 'hr', 'cw', 'paw'];
export const CHANNELS = ['space', 'storm', 'film', 'twins'];
export const THINGS = ['remote', 'balloon', 'mouse', 'spring'];

/** What the ball and the socks bump into: capsules, x1 y1 x2 y2 r. The picture is drawn from the same numbers. */
export function shapes(c, W = 1600) {
  const k = W < 1300 ? 0.84 : 1, y = FLOOR + c.y, bw = c.bw * k, bh = c.bh * k, hr = c.hr * k * 1.06, rb = min(bh * 0.5, 92 * k), cw = c.cw * k;
  return [[c.x - (bw - rb), y - rb, c.x + (bw - rb), y - rb, rb], [c.x, y - rb, c.x, y - max(rb, bh - cw), cw], [c.x + c.lean * 24, y - c.hy * k, c.x + c.lean * 24, y - c.hy * k, hr]];
}
const near = ([x1, y1, x2, y2], x, y) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? clamp(((x - x1) * dx + (y - y1) * dy) / l, 0, 1) : 0; return [x1 + dx * t, y1 + dy * t]; };
export function touchCat(list, x, y, r) { let best = null, deep = 0; for (const s of list) { const [cx, cy] = near(s, x, y), d = hypot(x - cx, y - cy) || 0.01, o = s[4] + r - d; if (o > deep) { deep = o; best = { nx: (x - cx) / d, ny: (y - cy) / d, deep: o }; } } return best; }

export const G = 1150;
export const gravityOf = (w) => G * (w.channel?.k === 'space' ? 0.42 : 1);
export const headOf = (p) => { const l = p.reach; return { x: p.x + p.face * 10 + p.lx * l, y: p.y - HEAD + p.ly * l }; };
const middle = (w, i) => (i ? (w.W - WALL + w.cat.x + 170) / 2 : (WALL + w.cat.x - 170) / 2);

const sock = (W, i) => ({ x: i ? W - W * 0.2 : W * 0.2, y: FLOOR, vx: 0, vy: 0, face: i ? -1 : 1, ground: true, reach: 0, lx: 0, ly: 0, lunge: 0, cool: 0, tired: 0, buffer: 0, coyote: 0, glee: 0, glum: 0, hits: 0, smashes: 0, walk: 0 });
const ballAt = (x, y, vx, vy) => ({ x, y, vx, vy, r: 40, last: -1, live: true, turn: 0, spin: 0, trail: 0 });

export function begin({ rng, options }) {
  const W = options.tall ? 1040 : 1600, order = ['remote', ...rng.shuffle(['balloon', 'mouse', 'spring'])];
  return {
    W, phase: 'serve', left: 1.1, server: rng.int(2), round: 1, score: [0, 0], rounds: [0, 0], rally: 0, best: 0, bestBy: null, touch: { side: -1, n: 0 }, points: 0, hard: 0,
    cat: { x: W / 2, y: 0, vy: 0, home: W / 2, ...POSES.loaf, pose: 'loaf', lean: 0, grump: 0, cross: 0, foe: -1, swat: 0, side: 1, cool: 0, ready: 0, pounce: 0, stay: 0, bonks: 0 },
    p: [sock(W, 0), sock(W, 1)], balls: [], order, things: [], channel: null, reel: rng.shuffle(CHANNELS), shown: 0, wind: 0, won: null,
  };
}

// ---- where a ball goes ----
/** Does it get past the cat, thrown like this? */
function clears(w, list, b, vx, vy, g) {
  let x = b.x, y = b.y; const goal = FLOOR - b.r;
  for (let i = 0; i < 70; i++) { vy += g * 0.03; x += vx * 0.03; y += vy * 0.03; if (y > goal) return true; if (touchCat(list, x, y, b.r + 7)) return false; }
  return true;
}
/** A high ball that comes down at tx. It goes up until it clears her. */
function lob(w, b, tx, top) {
  const g = gravityOf(w), list = shapes(w.cat, w.W); let up = max(60, b.y - (FLOOR - top));
  for (let i = 0; i < 12; i++) {
    up = min(up, max(40, b.y - CEIL - b.r)); const vy = -sqrt(2 * g * up), t = -vy / g + sqrt((2 * max(10, FLOOR - b.r - (b.y - up))) / g), vx = (tx - b.x) / t;
    if (clears(w, list, b, vx, vy, g) || i === 11) return [vx, vy]; up += 45;
  }
}
/** A hard one, as straight as she lets it. From higher up it can be harder: that is what the jump is for. */
function drive(w, b, tx, speed) {
  const g = gravityOf(w), list = shapes(w.cat, w.W); let t = max(0.2, abs(tx - b.x) / speed);
  for (let i = 0; i < 22; i++) { const vx = (tx - b.x) / t, vy = (FLOOR - b.r - b.y) / t - 0.5 * g * t; if (vy > -900 && clears(w, list, b, vx, vy, g)) return [vx, vy, t]; t *= 1.09; }
  return [...lob(w, b, tx, 470), 1.2];
}
const setBall = (b, vx, vy) => { b.vx = vx; b.vy = vy; b.spin = clamp(vx * 0.012, -14, 14); };

export function step(w, ctx) {
  const { seats, n, dt, rng, say, end } = ctx;
  const { cat, W } = w; w.hard = max(0, w.hard - dt);
  w.left -= dt;
  // ---- the match ----
  if (w.phase === 'serve' && w.left <= 0) {
    const i = w.server, b = ballAt(middle(w, i), FLOOR - 20, 0, 0); b.vy = -sqrt(2 * gravityOf(w) * 400); b.vx = (i ? 1 : -1) * 14; b.spin = 2; b.last = -1; w.balls = [b]; w.rally = 0; w.touch = { side: i, n: 0 }; w.phase = 'rally'; say('serve', { x: b.x, y: b.y, i });
  } else if (w.phase === 'point' && w.left <= 0) {
    const i = w.score.findIndex((s) => s >= TO);
    if (i >= 0) {
      w.rounds[i]++; if (w.rounds[i] >= ROUNDS) { w.phase = 'over'; w.won = i; w.channel = null; w.p[i].glee = 99; w.p[1 - i].glum = 99; cat.cross = 0; say('match', { i }); end({ winner: i, won: i === 0, score: w.rounds[0], rounds: [...w.rounds], best: w.best, bonks: cat.bonks, smashes: w.p.map((p) => p.smashes) }); }
      else { w.phase = 'rest'; w.left = 4.6; w.server = 1 - i; w.last = [...w.score]; say('round', { i, round: w.round }); }
    } else { w.phase = 'serve'; w.left = 0.25; }
  } else if (w.phase === 'rest' && w.left <= 3 && !w.turned) {
    w.turned = true; w.round++; w.score = [0, 0]; cat.grump = 0; cat.cross = 0; say('dawn', { round: w.round });
  } else if (w.phase === 'rest' && w.left <= 0) { w.phase = 'serve'; w.left = 0.2; w.turned = false; }

  // ---- the television ----
  if (w.channel && (w.channel.left -= dt) <= 0) { w.channel = null; say('channel', { k: 'home' }); }
  w.wind = w.channel?.k === 'storm' ? sin(ctx.t * 1.1) * 420 + sin(ctx.t * 2.7) * 160 : w.wind * 0.95;

  w.p.forEach((p, i) => sockStep(w, p, i, seats[i], ctx));
  catStep(w, ctx);
  for (const t of w.things) thingStep(w, t, ctx);
  for (const b of w.balls) { ballStep(w, b, ctx, dt / 2); ballStep(w, b, ctx, dt / 2); }
}

const rateOf = (w, n) => min(n.quickest, 1 + w.rally * n.quicker);

function sockStep(w, p, i, seat, { n, dt, say }) {
  const { x: sx, y: sy } = seat.stick('move'), f = p.face, joy = w.phase === 'over' || w.phase === 'rest';
  p.cool = max(0, p.cool - dt); p.tired = max(0, p.tired - dt); p.glee = max(0, p.glee - dt); p.glum = max(0, p.glum - dt); p.buffer = max(0, p.buffer - dt); p.coyote = p.ground ? 0.09 : max(0, p.coyote - dt);
  const slow = p.tired > 0 && p.ground ? 0.45 : 1, want = sx * n.walk * slow;
  p.vx += clamp(want - p.vx, -n.push * dt, n.push * dt) * (p.ground ? 1 : 0.8);
  if (seat.pressed('jump')) p.buffer = 0.12;
  if (p.buffer > 0 && p.coyote > 0) { p.vy = -n.jump; p.ground = false; p.buffer = p.coyote = 0; say('jump', { i, x: p.x }); }
  if (!p.ground) {
    const g = p.vy < 0 ? (seat.down('jump') || p.sprung ? n.rise : n.rise * 1.95) : n.fall; p.vy += g * dt * (w.channel?.k === 'space' ? 0.5 : 1); p.y += p.vy * dt; if (p.y < 250) { p.y = 250; p.vy = max(p.vy, 0); }
    if (p.y >= FLOOR) {
      const hard = p.vy; p.y = FLOOR; p.vy = 0; p.ground = true; p.sprung = false; say('land', { i, x: p.x, power: clamp(hard / 1300, 0, 1) });
      for (const t of w.things) if (t.k === 'spring' && t.up >= 1 && abs(t.x - p.x) < 58) { p.vy = -1340; p.ground = false; p.sprung = true; t.boing = 1; say('boing', { x: t.x, i }); } else if (t.k === 'remote' && t.up >= 1 && abs(t.x - p.x) < 74 && hard > 200) zap(w, t, say);
    }
  }
  p.x += p.vx * dt; if (p.ground) p.walk += abs(p.vx) * dt;
  // the arm of the couch on one side, the cat on the other
  p.x = i ? clamp(p.x, w.cat.x + 46, w.W - WALL - 34) : clamp(p.x, WALL + 34, w.cat.x - 46);
  for (const s of shapes(w.cat, w.W)) for (const up of [38, HEAD]) { const y = p.y - up, [cx, cy] = near(s, p.x, y), d = hypot(p.x - cx, y - cy), o = s[4] + 34 - d; if (o > 0) { p.x += (i ? 1 : -1) * min(o, 900 * dt + 2); if (p.vx * (i ? 1 : -1) < 0) p.vx = 0; } }
  p.x = clamp(p.x, WALL + 34, w.W - WALL - 34);

  // the head shoots out after the ball
  if (seat.pressed('hit') && p.lunge <= 0 && p.tired <= 0) {
    let best = null, way = 330; for (const b of w.balls) { const bx = b.x + b.vx * 0.06, by = b.y + b.vy * 0.06, d = hypot(bx - p.x, by - (p.y - HEAD)); if (d < way) { way = d; best = [bx - p.x - f * 10, by - (p.y - HEAD)]; } }
    const q = w.things.find((g) => g.k === 'balloon' && g.gone <= 0 && g.up >= 1); if (q && way > 210) { const d = hypot(q.x - p.x, q.y - (p.y - HEAD)); if (d < 250) { way = d; best = [q.x - p.x - f * 10, q.y - (p.y - HEAD)]; } }
    const [lx, ly] = best ?? [f * 0.8, -0.6], l = hypot(lx, ly) || 1; p.lx = lx / l; p.ly = min(0.75, ly / l); p.lunge = 0.34; p.far = best ? clamp(way - 40, 34, n.reach) : 70; p.landed = false; say('swing', { i, x: p.x });
  }
  if (p.lunge > 0) { p.lunge -= dt; const k = 1 - max(0, p.lunge) / 0.34; p.reach = p.far * (k < 0.3 ? k / 0.3 : max(0, 1 - (k - 0.3) / 0.7) ** 1.4); if (p.lunge <= 0) { p.reach = 0; if (!p.landed) p.tired = 0.16; } }
  const h = headOf(p), swinging = p.lunge > 0.12 && !p.landed;
  if (swinging) for (const q of w.things) if (q.k === 'balloon' && q.gone <= 0 && q.up >= 1 && hypot(q.x - h.x, q.y - h.y) < q.r + HR + 8) { burstIt(w, q, say); p.landed = true; }
  for (const b of w.balls) {
    if (!b.live || w.phase !== 'rally') continue;
    const [bx, by] = near([p.x, p.y - 26, h.x, h.y], b.x, b.y), dh = hypot(b.x - h.x, b.y - h.y), db = hypot(b.x - bx, b.y - by);
    if (swinging && (dh < HR + b.r + 26 || db < 36 + b.r + 12)) { strike(w, p, i, b, sx * f, sy, n, say); continue; }
    if (p.cool <= 0 && (dh < HR + b.r || db < 34 + b.r)) bump(w, p, i, b, h, n, say);
  }
  if (joy && p.glee > 0 && p.ground && !seat.stick('move').len) { p.vy = -520; p.ground = false; }
}

function count(w, i) { for (const b of w.balls) b.saves = 0; if (w.touch.side === i) w.touch.n++; else w.touch = { side: i, n: 1 }; w.rally++; w.shownRally = w.rally; return w.touch.n; }
/** Just touched: it stays up over your own side, a little the way you were going. The third one goes over by itself. */
function bump(w, p, i, b, h, n, say) {
  const nth = count(w, i), f = p.face; p.cool = 0.22; p.hits++; b.last = i;
  if (nth >= 3) { setBall(b, ...lob(w, b, middle(w, 1 - i), 470)); say('bump', { i, x: b.x, y: b.y, nth }); return; }
  const wild = clamp((hypot(b.vx, b.vy) * rateOf(w, n) - 1050) / 900 + max(0, w.rally - 12) * 0.035, 0, 1);         // a hard one isn't caught, it is survived; and a small ball is a wild one
  const side = clamp((b.x - h.x) * 3.4 + p.vx * 0.32 + f * 30 - f * wild * (p.ground ? 330 : 480), -620, 620), g = gravityOf(w), up = max(120, b.y - (FLOOR - 385)) * (1 - wild * 0.35); setBall(b, w.rally === 1 ? clamp(side * 0.3, -70, 70) : side, -sqrt(2 * g * (w.rally === 1 ? up * 1.12 : up)));       // the first one goes straight up: time to look say('bump', { i, x: b.x, y: b.y, nth, wild });
}
/** Hit. From the ground a lob, from the air a smash; forward goes deep, back or down goes just over her. */
function strike(w, p, i, b, ahead, down, n, say) {
  const nth = count(w, i), f = p.face, { cat, W } = w, far = i ? WALL + 60 : W - WALL - 60, close = cat.x + f * (cat.bw * (W < 1300 ? 0.84 : 1) + 70); p.landed = true; p.cool = 0.25; p.hits++; b.last = i;
  const deep = down > 0.45 ? 0.05 : ahead > 0.35 ? 0.95 : ahead < -0.35 ? 0.08 : 0.55, tx = mix(close, far, deep), high = FLOOR - p.y;
  if (high > 60) { const [vx, vy, t] = drive(w, b, tx, n.smash), power = clamp(abs(vx) / n.smash, 0.3, 1); setBall(b, vx, vy); p.smashes++; w.hard = 0.7; say('smash', { i, x: b.x, y: b.y, power, vx, vy, nth }); }
  else { setBall(b, ...lob(w, b, tx, deep < 0.3 ? 400 : deep > 0.8 ? 440 : 480)); say('lob', { i, x: b.x, y: b.y, nth }); }
}

function catStep(w, { n, dt, rng, say, t }) {
  const { cat, W } = w, b = w.balls.find((q) => q.live), base = w.phase === 'over' ? 'loaf' : ['loaf', 'sit', 'beg'][w.round - 1] ?? 'beg';
  cat.cool = max(0, cat.cool - dt); cat.cross = max(0, cat.cross - dt); cat.swat = max(0, cat.swat - dt);
  let pose = base; if (cat.cross > 0 && base === 'loaf') pose = 'sit'; if (cat.pounce > 0) pose = 'crouch'; cat.pose = pose;
  for (const k of KEYS) cat[k] += (POSES[pose][k] - cat[k]) * min(1, dt * (cat.pounce > 0 ? 12 : 5));
  cat.lean += (clamp(b && pose !== 'loaf' ? (b.x - cat.x) / 500 : 0, -1, 1) - cat.lean) * min(1, dt * 5);
  if (cat.y < 0 || cat.vy < 0) { cat.vy += 2300 * dt; cat.y += cat.vy * dt; if (cat.y >= 0) { cat.y = 0; cat.vy = 0; say('thump', { x: cat.x }); } }
  // the mouse: she waits, she wiggles, she jumps, and the net is somewhere else
  const mouse = w.things.find((q) => q.k === 'mouse' && q.up >= 1), room = W * 0.115;
  if (cat.pounce > 0) { cat.pounce -= dt; if (cat.pounce <= 0) { const to = clamp(mouse?.x ?? cat.home, cat.home - room, cat.home + room); cat.from = cat.x; cat.vx = (to - cat.x) / 0.5; cat.vy = -575; cat.y = -1; cat.stay = 6; say('pounce', { x: cat.x }); if (mouse) { mouse.run = 1.6; mouse.way = mouse.x < cat.home ? 1 : -1; } } }
  else if (cat.y < 0) cat.x += (cat.vx ?? 0) * dt;
  else { cat.vx = 0; if (cat.stay > 0) cat.stay -= dt; else cat.x += clamp(cat.home - cat.x, -46 * dt, 46 * dt); if (mouse && cat.stay <= 0 && abs(cat.x - cat.home) < 4 && abs(mouse.x - cat.x) < 330 && abs(mouse.x - cat.x) > 215 && w.phase === 'rally' && rng.chance(dt * 0.9)) { cat.pounce = 0.55; say('wiggle', { x: cat.x }); } }
  // her paw
  cat.ready = max(0, cat.ready - dt);
  const cares = cat.cross > 0 || w.round >= 3;
  if (cares && b && cat.cool <= 0 && cat.y === 0 && w.phase === 'rally') {
    const k = W < 1300 ? 0.84 : 1, hx = cat.x, hy = FLOOR - cat.hy * k, d = hypot(b.x - hx, b.y - hy);
    if (d < 250 * k && abs(b.x - hx) > 20) { cat.side = b.x > hx ? 1 : -1; cat.swat = 0.42; cat.cool = cat.cross > 0 ? 2.2 : 5 + rng() * 4; const to = cat.cross > 0 && cat.foe >= 0 ? cat.foe : rng.int(2); cat.px = b.x; cat.py = b.y;
      setBall(b, ...lob(w, b, middle(w, to) + rng.range(-110, 110), 455)); w.rally++; w.touch = { side: to, n: 0 }; b.last = -1; say('swat', { x: b.x, y: b.y, side: cat.side, to }); if (cat.cross > 0 && (cat.shots = (cat.shots ?? 0) + 1) >= 2) { cat.cross = 0.6; cat.shots = 0; cat.grump = 0; } }
  }
}
function annoy(w, by, much, say) { const { cat } = w; cat.bonks++; cat.grump += much; if (cat.cross <= 0 && cat.grump >= 3) { cat.cross = 11; cat.shots = 0; cat.foe = by; cat.grump = 0; cat.cool = 0.7; say('wake', { x: cat.x, by }); } }

export function addThing(w, k, rng, say = () => {}) {
  const W = w.W, half = (i, u) => (i ? W - WALL - (W / 2 - 250) * u : WALL + (W / 2 - 250) * u);
  if (k === 'remote') { const i = rng.int(2); w.things.push({ k, x: half(i, 0.42), i, up: 0 }); }
  if (k === 'balloon') w.things.push({ k, x: W * 0.5, y: FLOOR - 40, vx: 60, vy: 0, r: 52, up: 0, gone: 0, hue: rng.int(4) });
  if (k === 'mouse') w.things.push({ k, x: half(1, 0.3), way: -1, up: 0, run: 0, flat: 0 });
  if (k === 'spring') for (const i of [0, 1]) w.things.push({ k, x: half(i, 0.7), i, up: 0, boing: 0 });
  say('thing', { kind: k, x: w.things.at(-1).x });
}
function zap(w, t, say) {
  if (t.hop > 0) return; const k = w.reel[w.shown++ % w.reel.length], W = w.W; w.channel = { k, left: 13, of: 13 }; t.i = 1 - t.i; t.from = t.x; t.x = t.i ? W - WALL - (W / 2 - 250) * 0.42 : WALL + (W / 2 - 250) * 0.42; t.hop = 0.7; say('channel', { k, x: t.from });
  if (k === 'twins' && w.balls.length < 2 && w.phase === 'rally') { const b = w.balls[0], x = W - (b?.x ?? W / 2), q = ballAt(abs(x - w.cat.x) < 220 ? w.cat.x + 330 * (x < w.cat.x ? -1 : 1) : x, CEIL + 40, 0, 0); q.r = b?.r ?? 40; w.balls.push(q); }
}
/** Bang. She is off the couch before she is awake, and for a second and a half there is no net. */
function burstIt(w, t, say) { const { cat } = w; t.gone = 11; say('bang', { x: t.x, y: t.y, hue: t.hue }); if (cat.y === 0) { cat.vy = -1560; cat.y = -1; cat.vx = 0; cat.pounce = 0; } cat.grump = 0; cat.cross = 0; }
function thingStep(w, t, { dt, rng, say, n }) {
  t.up = min(1, t.up + dt * 1.6); t.hop = max(0, (t.hop ?? 0) - dt); const { W, cat } = w;
  if (t.k === 'spring') t.boing = max(0, t.boing - dt * 1.6);
  if (t.k === 'balloon') {
    if (t.gone > 0) { t.gone -= dt; if (t.gone <= 0) { t.up = 0; t.x = rng.range(W * 0.25, W * 0.75); t.y = FLOOR; t.vy = 0; t.vx = 0; t.hue = (t.hue + 1) % 4; say('thing', { kind: 'balloon', x: t.x, again: true }); } return; }
    const k = min(1, dt * 1.4), hx = cat.home + sin(t.age = (t.age ?? 0) + dt * 0.45) * W * 0.2, hy = max(140, min(285, FLOOR - (cat.hy + cat.hr) - 150)) + sin(t.age * 3.1) * 16; t.vx += (hx - t.x) * 1.1 * dt + w.wind * dt; t.vy += (hy - t.y) * 1.6 * dt; t.vx -= t.vx * k; t.vy -= t.vy * k * 1.3; t.x = clamp(t.x + t.vx * dt, WALL + t.r, W - WALL - t.r); t.y = clamp(t.y + t.vy * dt, CEIL + 30, FLOOR);
  }
  if (t.k === 'mouse') { t.flat = max(0, t.flat - dt); t.hush = max(0, (t.hush ?? 0) - dt); t.run = max(0, t.run - dt); if (t.flat <= 0) t.x += t.way * dt * (t.run > 0 ? 520 : 165); if (t.x < WALL + 40) t.way = 1; if (t.x > W - WALL - 40) t.way = -1;
    w.p.forEach((p, i) => { if (p.ground && abs(p.x - t.x) < 46 && t.flat <= 0 && (p.x - t.x) * t.way > 0) { t.way *= -1; t.run = 0.5; if (!(t.hush > 0)) say('squeak', { x: t.x }); t.hush = 2.5; } }); }
}

function ballStep(w, b, { n, dt: whole, rng, say }, dt) {
  const { cat, W } = w, g = gravityOf(w);
  if (!b.live) { b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.985; b.turn += (b.vx * dt) / b.r; if (b.y > FLOOR - b.r) { b.y = FLOOR - b.r; if (b.vy > 120) b.vy *= -0.42; else b.vy = 0; } b.x = clamp(b.x, WALL + b.r, W - WALL - b.r); const c = touchCat(shapes(cat, W), b.x, b.y, b.r); if (c) { b.x += c.nx * c.deep; b.vx = c.nx * 120; } return; }
  b.r += (max(24, 40 - w.rally * 0.75) - b.r) * 0.05;
  const q = dt * rateOf(w, n); b.vy += g * q; b.vx += w.wind * q * 0.55; b.x += b.vx * q; b.y += b.vy * q; b.turn += b.spin * q;
  if (b.x < WALL + b.r && b.vx < 0) { b.x = WALL + b.r; b.vx *= -0.72; say('wall', { x: b.x, y: b.y, side: 0, power: min(1, abs(b.vx) / 900) }); }
  if (b.x > W - WALL - b.r && b.vx > 0) { b.x = W - WALL - b.r; b.vx *= -0.72; say('wall', { x: b.x, y: b.y, side: 1, power: min(1, abs(b.vx) / 900) }); }
  if (b.y < CEIL + b.r && b.vy < 0) { b.y = CEIL + b.r; b.vy *= -0.2; }
  if (w.phase !== 'rally') return;
  const c = touchCat(shapes(cat, W), b.x, b.y, b.r);
  if (c) {
    const vn = b.vx * c.nx + b.vy * c.ny; b.x += c.nx * c.deep; b.y += c.ny * c.deep;
    if (vn < 0) { b.vx -= 1.62 * vn * c.nx; b.vy -= 1.62 * vn * c.ny; if (c.ny < -0.35) b.vy = min(b.vy, -330); const out = abs(c.nx) > 0.12 ? sign(c.nx) : sign(b.vx) || 1; if (abs(b.vx) < 130) b.vx = out * 130; b.spin = b.vx * 0.01; if (vn < -60) { say('fur', { x: b.x - c.nx * b.r, y: b.y - c.ny * b.r, power: min(1, -vn / 1100), top: c.ny < -0.4 }); annoy(w, b.last, -vn > 900 ? 2 : 1, say); } }
  }
  for (const t of w.things) {
    if (t.up < 1) continue;
    if (t.k === 'balloon' && t.gone <= 0) { const dx = b.x - t.x, dy = b.y - t.y, d = hypot(dx, dy) || 1; if (d < b.r + t.r) { const fast = hypot(b.vx, b.vy);
      if (w.hard > 0 && fast > 400) burstIt(w, t, say);
      else { const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.7 * vn * nx; b.vy -= 1.7 * vn * ny; t.vx += vn * nx * 0.9; t.vy += vn * ny * 0.9; say('squish', { x: b.x - nx * b.r, y: b.y - ny * b.r }); } b.x = t.x + nx * (b.r + t.r + 1); b.y = t.y + ny * (b.r + t.r + 1); } } }
  }
  if (b.y > FLOOR - b.r && b.vy > 0) {
    for (const t of w.things) {
      if (t.up < 1 || t.hop > 0) continue; const wide = { spring: 50, remote: 66, mouse: 46 }[t.k]; if (!wide || abs(t.x - b.x) > wide + b.r * 0.5 || (b.saves ?? 0) >= 2) continue;
      b.saves = (b.saves ?? 0) + 1;                     // twice, and then a sock has to do something about it
      b.y = FLOOR - b.r; b.vy = -sqrt(2 * g * (t.k === 'spring' ? 430 : 300)); b.vx = b.vx * 0.3 + (t.k === 'mouse' ? t.way * 60 : 0);
      if (t.k === 'spring') { t.boing = 1; say('boing', { x: t.x, i: -1 }); } if (t.k === 'remote') zap(w, t, say); if (t.k === 'mouse') { t.flat = 0.5; t.way *= -1; t.run = 0.9; say('squeak', { x: t.x, hit: true }); }
      return;
    }
    // it is down
    const i = b.x < cat.x ? 1 : 0, by = b.last; b.y = FLOOR - b.r; w.score[i]++; w.points++; w.phase = 'point'; w.left = w.score[i] >= TO ? 1.9 : 1.2; w.server = 1 - i;
    for (const q2 of w.balls) q2.live = false; b.vy *= -0.4; b.vx *= 0.5; if (w.rally > w.best) { w.best = w.rally; w.bestBy = i; }
    const p = w.p[i], o = w.p[1 - i]; p.glee = 1.5; o.glum = 1.5; say('point', { i, x: b.x, y: FLOOR, rally: w.rally, power: w.hard > 0 ? 1 : 0.4, last: w.score[i] >= TO });
    if ([1, 3, 6, 9].includes(w.points) && w.order.length) addThing(w, w.order.shift(), rng, say);
  }
}

// ---- players made of code ----
/** Where the ball will be when it has come down to this height. */
function falls(w, b, height, n) {
  const g = gravityOf(w), rate = rateOf(w, n); let { x, y, vx, vy } = b, t = 0; const goal = FLOOR - height; const list = shapes(w.cat, w.W);
  for (let i = 0; i < 90; i++) { vy += g * 0.03; x += vx * 0.03; y += vy * 0.03; t += 0.03; if (x < WALL + b.r || x > w.W - WALL - b.r) { vx *= -0.72; x = clamp(x, WALL + b.r, w.W - WALL - b.r); } if (vy > 0 && y > goal) break; const c = i % 2 ? null : touchCat(list, x, y, b.r); if (c && c.ny < 0) { vx = abs(c.nx) > 0.12 ? sign(c.nx) * max(150, abs(vx)) : vx || 150; vy = -330; } }
  return { x, t: t / rate };
}
const player = ({ out = 0, smash = 1, lazy = 0, blunder = 0 }) => (w, me, { memory: m, rng, n }) => {
  const p = w.p[me], f = p.face, mine = (x) => (me ? x > w.cat.x : x < w.cat.x); let b = null, land = null, soon = 9;
  for (const q of w.balls) { if (!q.live) continue; const l = falls(w, q, HEAD + 40, n); if (mine(l.x) && l.t < soon) { soon = l.t; b = q; land = l; } }
  if (w.rally !== m.rally) { m.rally = w.rally; m.off = (rng() * 2 - 1) * out; m.wait = lazy * (0.4 + rng()); m.up = rng() < smash; m.fluff = rng() < blunder; m.way = rng.int(3); }
  m.wait = max(0, (m.wait ?? 0) - 1 / 60);
  const home = middle(w, me), want = { move: [0, 0] }; let tx = home;
  if (b && m.wait <= 0) {
    tx = land.x - f * 16 + (m.off ?? 0) + (m.fluff ? 150 * f : 0);
    const h = headOf(p), dx = b.x - h.x, dy = b.y - h.y, d = hypot(dx, dy), high = FLOOR - b.y, ripe = w.touch.side === me && w.touch.n >= 1;
    if (ripe && m.up && p.ground && b.vy > -60 && high > 250 && high < 395 && abs(b.x - p.x) < 95) m.jump = 0.3;
    if (!p.ground && d < 135 && p.y < FLOOR - 95) want.hit = 1;
    if (p.ground && ripe && !m.up && high < 260 && d < 150 && b.vy > 0) want.hit = 1;
    if (p.ground && high < 150 && b.vy > 0 && d < 250 && d > 80) want.hit = 1;
  }
  m.jump = max(0, (m.jump ?? 0) - 1 / 60); if (m.jump > 0) want.jump = 1;
  const gap = tx - p.x; let mx = abs(gap) < 12 ? 0 : clamp(gap / 60, -1, 1);
  if (want.hit) { const foe = w.p[1 - me], deepFoe = abs(foe.x - w.cat.x) > w.W * 0.27; mx = m.way === 2 ? 0 : deepFoe ? -f : f; if (m.last) want.hit = 0; m.last = !m.last; } else m.last = false;
  want.move = [mx, 0]; return want;
};
export const bots = {
  able: player({ out: 30, smash: 0.95 }),
  sleepy: player({ out: 98, smash: 0.08, lazy: 0.58, blunder: 0.3 }),
  steady: player({ out: 80, smash: 0.28, lazy: 0.44, blunder: 0.2 }),
  sharp: player({ out: 50, smash: 0.6, lazy: 0.22, blunder: 0.07 }),
  idle: () => ({}),
};
