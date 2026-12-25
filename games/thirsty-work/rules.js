// The rules: plain data in, plain data out. Water does everything here: it hurts what is hot, it grows what is green,
// it turns ground slippery, and what is left of it in the puddle is how you are doing.
import { W, H, CELL, GW, GH, PLANTS, ORDER, HOT, LEVELS, landOf, along, moreWaves } from './levels.js';

const { hypot, min, max, abs, exp, atan2, cos, sin, PI, floor, round } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const cellOf = (x, y) => clamp(floor(y / CELL), 0, GH - 1) * GW + clamp(floor(x / CELL), 0, GW - 1);
const angle = (a, b) => atan2(sin(a - b), cos(a - b));
/** 0 dried up, 1 small, 2 big, 3 huge */
export const sizeOf = (p) => (p.water < 6 ? 0 : p.water < 42 ? 1 : p.water < 78 ? 2 : 3);
export const pondR = (w) => { const r = landOf(w.level).pond.r; return r * (0.42 + 0.58 * Math.sqrt(max(0, w.pond) / w.most)); };
export const plantAt = (w, id) => w.plants.find((p) => p.id === id);

export function begin({ options, count, people }) {
  const level = options.level ?? 0, land = landOf(level), L = land.L;
  const w = {
    level, forever: !!options.forever, wave: 0, phase: 'calm', clock: L.first, pond: 20, most: 20, seeds: L.seeds, id: 1, t: 0, rain: 0, over: false,
    plants: [], hot: [], drops: [], shots: [], bits: [], queue: [], wet: Array(GW * GH).fill(0), green: Array(GW * GH).fill(0), who: [],
    used: { spray: 0, slide: 0, plant: 0, fill: 0, call: 0 }, out: 0, let: 0, best: 0, tough: L.tough * (count > 1 ? 1.8 : 1), waves: L.waves.length,
  };
  for (const [kind, x, y, water] of L.gift) w.plants.push(sprout(w, kind, x, y, water));
  for (let i = 0; i < count; i++) w.who.push({ x: L.start[0] + i * 1.6, y: L.start[1] + i * 0.8, vx: 0, vy: 0, face: 0, ax: 1, ay: 0, tank: 100, spray: 0, to: null, on: 0, slide: false, slid: 0, rest: 0, hurt: 0, safe: 0, pick: 0, spot: null, dig: 0, in: false, drip: 0, row: 0, jet: 0, far: 0, ran: 0, dry: 0 });
  if (options.snap) {                                         // the same wave again, with the garden as it was
    const s = options.snap; w.wave = s.wave; w.seeds = s.seeds + 3; w.pond = max(12, s.pond); w.plants = s.plants.map((p) => ({ ...p, water: max(p.water, 50) })); w.green = s.green.slice(); w.id = s.id; w.clock = 8; w.used = { ...s.used }; w.let = s.let; w.out = s.out;
  }
  w.snap = snapOf(w);
  for (let i = 0; i < 40; i++) soak(w, land, land.pond.x + cos(i * 0.157) * land.pond.r, land.pond.y + sin(i * 0.157) * land.pond.r, 0.8, 0.5, 0.5);
  return w;
}
const snapOf = (w) => ({ wave: w.wave, seeds: w.seeds, pond: w.pond, plants: w.plants.map((p) => ({ ...p })), green: w.green.slice(), id: w.id, used: { ...w.used }, let: w.let, out: w.out });
const sprout = (w, kind, x, y, water) => ({ id: w.id++, kind, x, y, water, cool: 0.4, aim: 0, turbo: 0, born: w.t, size: 0, fired: -9, fed: -9 });
/** Which kinds of seed are in the bag by now. */
export const kindsOf = (w) => { const o = LEVELS[w.level].opens; return ORDER.filter((k) => o[k] !== undefined && w.wave >= o[k]); };

/** Water on the ground: slippery for a while, and green for good, except where they walk. */
function soak(w, land, x, y, r, wet, green) {
  const n = Math.ceil(r / CELL), cx = floor(x / CELL), cy = floor(y / CELL);
  for (let gy = max(0, cy - n); gy <= min(GH - 1, cy + n); gy++) for (let gx = max(0, cx - n); gx <= min(GW - 1, cx + n); gx++) {
    const d = hypot((gx + 0.5) * CELL - x, (gy + 0.5) * CELL - y); if (d > r) continue;
    const i = gy * GW + gx, k = 1 - (d / r) ** 2 * 0.6;
    w.wet[i] = min(1, w.wet[i] + wet * k); w.green[i] = min(land.near[i] < 0.75 ? 0.12 : 1, w.green[i] + green * k);
  }
}
/** How much of the ground that can be green is. */
export function greenPart(w) { const near = landOf(w.level).near; let all = 0, on = 0; for (let i = 0; i < near.length; i++) if (near[i] >= 0.75) { all++; if (w.green[i] > 0.4) on++; } return on / all; }

const freeAt = (w, land, x, y) => x > 0.9 && y > 1.1 && x < W - 0.9 && y < H - 0.7 && land.near[cellOf(x, y)] > 1.02 && hypot(x - land.pond.x, y - land.pond.y) > land.pond.r + 0.75 && !w.plants.some((p) => hypot(p.x - x, p.y - y) < 1.28);

export function step(w, ctx) {
  const { seats, n, dt, rng, say, end, offer } = ctx, land = landOf(w.level), { pond, L } = land;
  w.t += dt;
  if (w.over) return after(w, land, ctx);
  const pr = pondR(w), kinds = kindsOf(w);

  w.who.forEach((me, i) => player(w, land, me, seats[i], i, pr, kinds, ctx));

  if (w.who.length > 1) { const [a, b] = w.who, dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy) || 0.1; if (d < 1.15) { const k = (1.15 - d) * 0.2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } }

  // ---- water in the air ----
  for (const d of w.drops) {
    d.t += dt; if (d.t < d.T) continue;
    d.done = true;
    soak(w, land, d.x1, d.y1, 0.95, 0.3, 0.16);
    let hit = false;
    for (const h of w.hot) {
      const q = hypot(h.x - d.x1, h.y - d.y1); if (q > h.r + 0.5) continue;
      hit = true; hurt(w, h, n.spray * (h.open ? 2 : 1), say); h.slow = 0.3;
      const k = n.push * dt * 3 / h.mass; h.d = max(0, h.d - k); if (h.off || h.flies) { h.x += d.dx * k; h.y += d.dy * k; }
    }
    for (const p of w.plants) if (hypot(p.x - d.x1, p.y - d.y1) < 0.95) { feed(w, p, n.give, say); hit = true; }
    say('land', { x: d.x1, y: d.y1, hit });
  }
  if (w.drops.length) w.drops = w.drops.filter((d) => !d.done);

  for (const h of w.hot) hot(w, land, h, pr, ctx);
  crowd(w);
  for (const p of w.plants) grow(w, land, p, ctx);

  for (const s of w.shots) {
    s.t += dt; if (s.t < s.T) continue;
    s.done = true;
    if (s.kind === 'berry') { const h = w.hot.find((q) => q.id === s.at); if (h) { hurt(w, h, s.hurt * (h.open ? 2 : 1), say); h.slow = max(h.slow, 0.08); say('berry', { x: h.x, y: h.y }); } }
    else { for (const h of w.hot) if (!h.flies && hypot(h.x - s.x1, h.y - s.y1) < s.r + h.r * 0.6) { hurt(w, h, s.hurt * (h.open ? 2 : 1), say); h.slow = max(h.slow, 0.4); } soak(w, land, s.x1, s.y1, s.r, 0.35, 0.1); say('splat', { x: s.x1, y: s.y1, r: s.r }); }
  }
  if (w.shots.length) w.shots = w.shots.filter((s) => !s.done);

  // ---- what went out ----
  for (const h of w.hot) if (h.hp <= 0 && !h.gone) {
    h.gone = true; w.out++;
    soak(w, land, h.x, h.y, 1.1 + h.r, 0.5, 0.5);
    let k = HOT[h.type].seeds; k = floor(k) + (rng.chance(k % 1) ? 1 : 0);
    for (let j = 0; j < k; j++) { const a = rng() * 2 * PI; w.bits.push({ id: w.id++, x: clamp(h.x, 0.6, W - 0.6), y: clamp(h.y, 0.8, H - 0.6), vx: cos(a) * 2.2, vy: sin(a) * 2.2, t: 0 }); }
    say('quench', { x: h.x, y: h.y, type: h.type, r: h.r });
  }
  w.hot = w.hot.filter((h) => !h.gone);

  for (const b of w.bits) {
    b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= exp(-4 * dt); b.vy *= exp(-4 * dt);
    let me = null, q = 99; for (const e of w.who) { const d = hypot(e.x - b.x, e.y - b.y); if (d < q) { q = d; me = e; } }
    if (b.t > 0.35 && (q < 2.6 || b.t > 7)) { const s = (b.t > 7 ? 9 : 6) + max(0, 2.6 - q) * 5; b.x += (me.x - b.x) / q * s * dt; b.y += (me.y - b.y) / q * s * dt; if (q < 0.6) { b.done = true; w.seeds++; say('seed', { x: b.x, y: b.y }); } }
  }
  if (w.bits.length) w.bits = w.bits.filter((b) => !b.done);

  if (ctx.tick % 6 === 0) for (let i = 0; i < w.wet.length; i++) if (w.wet[i] > 0) w.wet[i] = max(0, w.wet[i] - dt * 6 / n.dries);

  waves(w, land, ctx);
}

function player(w, land, me, s, i, pr, kinds, { n, dt, say, offer, end }) {
  const { pond } = land, mv = s.stick('move'), wet = w.wet[cellOf(me.x, me.y)] > 0.15 || me.in;
  me.hurt = max(0, me.hurt - dt); me.safe = max(0, me.safe - dt); me.rest = max(0, me.rest - dt); me.drip = max(0, me.drip - dt);
  if (mv.len > 0.15 && !me.hurt) me.face += angle(atan2(mv.y, mv.x), me.face) * (1 - exp(-dt * (me.slide ? 5 : 22)));

  // the belly
  if (s.pressed('slide') && !me.slide && !me.rest && !me.hurt) {
    const a = mv.len > 0.15 ? atan2(mv.y, mv.x) : me.face, v = n.slide + hypot(me.vx, me.vy) * 0.25;
    me.slide = true; me.slid = 0; me.row = 0; me.face = a; me.vx = cos(a) * v; me.vy = sin(a) * v; w.used.slide++; say('flop', { x: me.x, y: me.y, who: i });
  }
  if (me.slide) {
    me.slid += dt;
    let v = hypot(me.vx, me.vy), a = atan2(me.vy, me.vx);
    if (mv.len > 0.15) a += clamp(angle(atan2(mv.y, mv.x), a), -1, 1) * n.turn * dt;
    const held = s.down('slide') || me.slid < 0.22;
    if (wet) v = v < n.fast ? v + n.gain * dt : v - 2 * dt; else v -= n.grip * dt;
    if (!held) v -= 26 * dt;
    me.vx = cos(a) * v; me.vy = sin(a) * v;
    if (v < 4.2 || me.slid > 6) { me.slide = false; me.rest = 0.12; if (me.row > 2) { w.seeds++; say('strike', { x: me.x, y: me.y, n: me.row }); } }
  } else if (!me.hurt) {
    const v = n.run * (0.55 + 0.45 * mv.len), k = 1 - exp(-dt * (mv.len > 0.15 ? 15 : 12)), go = mv.len > 0.08 ? mv.len * v : 0;
    me.vx += ((mv.len ? mv.x / mv.len : 0) * go - me.vx) * k; me.vy += ((mv.len ? mv.y / mv.len : 0) * go - me.vy) * k;
  } else { me.vx *= exp(-5 * dt); me.vy *= exp(-5 * dt); }
  me.x += me.vx * dt; me.y += me.vy * dt; me.ran += hypot(me.vx, me.vy) * dt;
  for (const [c, vc, lo, hi] of [['x', 'vx', 0.7, W - 0.7], ['y', 'vy', 1, H - 0.7]]) if (me[c] < lo || me[c] > hi) { me[c] = clamp(me[c], lo, hi); if (me.slide && abs(me[vc]) > 3) { say('bonk', { x: me.x, y: me.y, power: abs(me[vc]) }); me[vc] *= -0.75; } else me[vc] = 0; }
  if (me.drip && me.slide) soak(w, land, me.x, me.y, 0.7, 0.5, 0.25);

  // the puddle: run in and it fills the trunk, slide in and it throws a wave
  const q = hypot(me.x - pond.x, me.y - pond.y), was = me.in; me.in = q < pr;
  if (me.in) {
    const before = me.tank; me.tank = min(100, me.tank + n.fill * dt); me.drip = 1.1;
    if (!was) {
      const v = hypot(me.vx, me.vy), big = me.slide && v > 6;
      if (before < 60) w.used.fill++;
      say(big ? 'dive' : 'wade', { x: me.x, y: me.y, who: i, power: v, thirsty: before < 90 });
      if (big) {
        me.tank = 100; me.far = 0;
        for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI, r = pr + 0.4 + (k % 3) * 0.7; soak(w, land, pond.x + cos(a) * r, pond.y + sin(a) * r, 0.9, 0.7, 0.3); }
        for (const h of w.hot) { const dx = h.x - pond.x, dy = h.y - pond.y, d = hypot(dx, dy); if (d < pr + n.wave) { hurt(w, h, n.dive, say); if (h.mass < 3 && !h.flies) fling(h, dx / d * 7, dy / d * 7, 0.6); } }
        for (const p of w.plants) if (hypot(p.x - pond.x, p.y - pond.y) < pr + n.wave) feed(w, p, 30, say);
      }
    } else if (before < 100 && me.tank >= 100) say('full', { x: me.x, y: me.y, who: i });
  }

  // bowling, and being burnt
  for (const h of w.hot) {
    if (h.flies || h.hp <= 0) continue;
    const dx = h.x - me.x, dy = h.y - me.y, d = hypot(dx, dy) || 0.01;
    if (d > h.r + (me.slide ? 0.75 : 0.42)) continue;
    if (me.slide) {
      if (w.t - h.struck < 0.35) continue;
      h.struck = w.t; const v = hypot(me.vx, me.vy); me.row++; w.best = max(w.best, me.row);
      hurt(w, h, n.bowl * (h.open ? 2 : 1), say); say('bowl', { x: h.x, y: h.y, n: me.row, power: v, who: i });
      if (h.mass > 3) { const k = -0.8; me.vx = -dx / d * v * 0.8; me.vy = -dy / d * v * 0.8; h.stun = h.mass > 10 ? 0 : 0.7; if (h.mass < 10) h.d = max(0, h.d - 0.6); }
      else { const side = angle(atan2(dy, dx), atan2(me.vy, me.vx)), a = atan2(me.vy, me.vx) + clamp(side, -0.9, 0.9) * 0.6; fling(h, cos(a) * v * 1.12, sin(a) * v * 1.12, 0.75); }
    } else if (!me.safe && h.tumble <= 0) {
      me.safe = 1; me.hurt = 0.22; me.vx = -dx / d * 7; me.vy = -dy / d * 7; me.tank = max(0, me.tank - 15);
      hurt(w, h, 6, say); soak(w, land, h.x, h.y, 0.8, 0.3, 0.1); say('ouch', { x: me.x, y: me.y, who: i });
    }
  }

  // the trunk
  const aim = s.aim('aim', me.x, me.y), stick = aim && s.device !== 'keys' && aim.len > 0.45;
  let pull = max(s.value('spray'), stick ? 1 : 0), ax = cos(me.face), ay = sin(me.face), wide = 0.75;
  if (aim && (s.device === 'keys' || stick)) { ax = aim.x; ay = aim.y; wide = 0.3; }
  if (s.auto('spray')) { pull = 0; let low = 6.3; for (const h of w.hot) { const d = hypot(h.x - me.x, h.y - me.y); if (d < low) { low = d; pull = 1; ax = (h.x - me.x) / d; ay = (h.y - me.y) / d; } } if (!pull) { low = 4.6; for (const p of w.plants) { const d = hypot(p.x - me.x, p.y - me.y); if (p.water < (p.id === me.on ? 97 : 62) && d < low) { low = d; pull = 1; ax = (p.x - me.x) / (d || 1); ay = (p.y - me.y) / (d || 1); } } } }
  let to = null, low = 9; const from = atan2(ay, ax);
  const look = (x, y, id, like) => { const d = hypot(x - me.x, y - me.y); if (d > n.far + 0.4) return; const off = d < 0.8 ? 0.2 : abs(angle(atan2(y - me.y, x - me.x), from)); if (off > wide + 0.5 / max(1, d)) return; const c = off * 2.2 + d * 0.16 - like - (id === me.on ? 0.35 : 0); if (c < low) { low = c; to = { x, y, id, d }; } };
  for (const h of w.hot) look(h.x, h.y, h.id, 0.35);
  for (const p of w.plants) look(p.x, p.y, p.id, p.water < 90 ? 0.1 + (1 - p.water / 100) * 0.3 : -0.5);
  const reach = n.far * (0.5 + 0.35 * pull);
  me.on = to?.id ?? 0;
  me.to = to ? { x: to.x, y: to.y, id: to.id } : { x: me.x + ax * reach, y: me.y + ay * reach, id: 0 };
  const want = atan2(me.to.y - me.y, me.to.x - me.x), now = atan2(me.ay, me.ax), turned = now + angle(want, now) * (1 - exp(-dt * 30)); me.ax = cos(turned); me.ay = sin(turned);
  me.spray = pull > 0.08 && me.tank > 0 && !me.hurt ? pull : 0;
  if (pull > 0.08 && me.tank <= 0) { me.dry += dt; if (me.dry > 0.5) { me.dry = 0; say('empty', { x: me.x, y: me.y, who: i }); } } else me.dry = 0.45;
  if (me.spray) {
    w.used.spray += dt; if (!me.in) me.tank = max(0, me.tank - n.uses * (0.4 + 0.6 * pull) * dt); me.jet += dt * 20;
    while (me.jet >= 1) {
      me.jet--; const d = hypot(me.to.x - me.x, me.to.y - me.y) || 1, x0 = me.x + me.ax * 0.95, y0 = me.y + me.ay * 0.95, wob = ((w.id * 7919) % 100) / 100 - 0.5; w.id++;
      w.drops.push({ x0, y0, x1: clamp(me.to.x - me.ay * wob * 0.5, 0.2, W - 0.2), y1: clamp(me.to.y + me.ax * wob * 0.5, 0.2, H - 0.2), dx: me.ax, dy: me.ay, t: 0, T: 0.14 + d * 0.042, id: w.id, who: i });
    }
  } else me.jet = 0.9;

  // seeds
  me.pick = clamp(me.pick, 0, kinds.length - 1);
  const turn = (s.pressed('next') ? 1 : 0) - (s.pressed('prev') ? 1 : 0);
  if (turn) { me.pick = (me.pick + turn + kinds.length) % kinds.length; say('pick', { who: i, kind: kinds[me.pick] }); }
  const kind = kinds[me.pick], cost = PLANTS[kind].cost, px = me.x + cos(me.face) * 1.15, py = me.y + sin(me.face) * 1.15;
  const over = w.plants.find((p) => hypot(p.x - px, p.y - py) < 0.72);
  me.spot = null;
  if (over) me.spot = { x: over.x, y: over.y, id: over.id, ok: false };
  else {
    let best = 1.9;
    for (let gy = -3; gy <= 3; gy++) for (let gx = -3; gx <= 3; gx++) { const x = round(px / CELL + gx) * CELL, y = round(py / CELL + gy) * CELL, d = hypot(x - px, y - py); if (d < best && freeAt(w, land, x, y)) { best = d; me.spot = { x, y, id: 0, ok: w.seeds >= cost }; } }
  }
  if (s.pressed('plant')) {
    if (me.spot && !me.spot.id && w.seeds >= cost) { w.seeds -= cost; w.used.plant++; w.plants.push(sprout(w, kind, me.spot.x, me.spot.y, 14)); soak(w, land, me.spot.x, me.spot.y, 0.9, 0.3, 0.6); say('plant', { x: me.spot.x, y: me.spot.y, kind }); }
    else say('nope', { x: me.x, y: me.y, who: i, why: !me.spot ? 'room' : me.spot.id ? 'dig' : 'seeds' });
  }
  if (over && s.held('plant') > 0.15) { me.dig = min(1, me.dig + dt / 0.5); if (me.dig >= 1) { me.dig = 0; w.plants.splice(w.plants.indexOf(over), 1); w.seeds += PLANTS[over.kind].cost; say('dug', { x: over.x, y: over.y, kind: over.kind, n: PLANTS[over.kind].cost }); } } else me.dig = 0;
  if (w.phase === 'calm' && s.pressed('call') && (w.t > 2)) { const k = round(max(0, w.clock) / 4); w.seeds += k; w.clock = 0; w.used.call++; say('call', { n: k, x: me.x, y: me.y }); }
  offer(i, 'call', w.phase === 'calm' && w.clock > 1 ? 'Next wave' : null);
  offer(i, 'next', kinds.length > 1 ? 'Next seed' : null);
}

const fling = (h, vx, vy, t) => { h.vx = vx; h.vy = vy; h.tumble = max(h.tumble, t); h.off = true; h.eats = 0; };
function hurt(w, h, by, say) { if (h.hp <= 0) return; h.hp -= by; if (by > 2.5) h.hit = w.t; }
function feed(w, p, by, say) {
  const was = sizeOf(p), full = p.water >= 97;
  p.water = min(100, p.water + by); p.fed = w.t;
  if (full) { if (!p.turbo) { w.used.wild = (w.used.wild ?? 0) + 1; say('wild', { x: p.x, y: p.y, kind: p.kind, n: w.used.wild }); } p.turbo = 0.45; }
  if (sizeOf(p) > was) say('grow', { x: p.x, y: p.y, size: sizeOf(p), kind: p.kind });
}

function hot(w, land, h, pr, { n, dt, say, end, rng }) {
  const trail = land.trails[h.trail], T = HOT[h.type], wet = !h.flies && w.wet[cellOf(h.x, h.y)] > 0.2;
  h.slow = max(0, h.slow - dt); h.stun = max(0, h.stun - dt);
  if (wet) hurt(w, h, 1 * dt, say);
  if (h.tumble > 0) {                                           // sent flying: straight on, through its friends
    h.tumble -= dt; h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= exp(-1.9 * dt); h.vy *= exp(-1.9 * dt);
    const v = hypot(h.vx, h.vy);
    if (v > 3) for (const o of w.hot) if (o !== h && !o.flies && o.tumble <= 0 && o.hp > 0 && hypot(o.x - h.x, o.y - h.y) < o.r + h.r + 0.1) {
      const k = min(1, h.mass / o.mass); if (o.mass < 3) fling(o, h.vx * 0.85 + (rng() - 0.5) * 2, h.vy * 0.85 + (rng() - 0.5) * 2, 0.55); hurt(w, o, 5, say); hurt(w, h, 2, say); h.vx *= 1 - 0.35 * k; h.vy *= 1 - 0.35 * k; o.struck = w.t; say('clack', { x: o.x, y: o.y });
    }
    if (h.x < -1 || h.x > W + 1) h.vx *= -0.6;
    if (h.y < 0.3 || h.y > H) h.vy *= -0.6;
    h.x = clamp(h.x, -1.5, W + 1.5); h.y = clamp(h.y, 0.3, H);
    const dx = h.x - land.pond.x, dy = h.y - land.pond.y, d = hypot(dx, dy); if (d < pr + 0.3) { h.vx = dx / d * 4; h.vy = dy / d * 4; }
    if (h.tumble <= 0) {                                         // up again: on from the nearest bit of trail, never further than it had come by much
      let best = 1e9, at = h.d; for (let i = 0; i < trail.pts.length; i += 3) { if (i / 10 > h.d + 2.5) break; const q = hypot(trail.pts[i][0] - h.x, trail.pts[i][1] - h.y); if (q < best) { best = q; at = i / 10; } } h.d = at;
    }
    return;
  }
  if (h.stun) return;
  let sp = T.speed * (h.slow ? (h.mass > 3 ? 0.85 : 0.7) : 1) * (wet ? 0.8 : 1);
  if (h.flies) {
    const dx = land.pond.x - h.x, dy = land.pond.y - h.y, d = hypot(dx, dy), s = sin(w.t * 2.2 + h.id) * 0.55; h.x += (dx / d - dy / d * s) * sp * dt; h.y += (dy / d + dx / d * s) * sp * dt; h.d = trail.end - d; h.face = atan2(dy, dx);
    if (d < pr) sip(w, h, say, end); return;
  }
  if (h.type === 'leech') {
    let p = h.eats && plantAt(w, h.eats);
    if (p && p.water < 2) { h.eats = 0; h.bored = w.t; p = null; }
    if (!p && w.t - (h.bored ?? -9) > 1.5) { let low = 4.4; for (const q of w.plants) { const d = hypot(q.x - h.x, q.y - h.y); if (q.water > 12 && d < low && !w.hot.some((o) => o !== h && o.eats === q.id)) { low = d; p = q; } } h.eats = p ? p.id : 0; if (p) say('sneak', { x: h.x, y: h.y }); }
    if (p) {
      const dx = p.x - h.x, dy = p.y + 0.35 - h.y, d = hypot(dx, dy); h.off = true;
      if (d > 0.35) { h.x += dx / d * sp * 1.2 * dt; h.y += dy / d * sp * 1.2 * dt; h.face = atan2(dy, dx); } else { p.water = max(0, p.water - 13 * dt); h.sip = w.t; }
      return;
    }
  }
  if (h.type === 'furnace') {                                   // it walks, stops, opens its door, coughs sparks, shuts it
    h.clock -= dt;
    if (h.clock <= 0) { h.open = h.open ? 0 : 1; h.clock = h.open ? 3.2 : 5.5; say(h.open ? 'open' : 'shut', { x: h.x, y: h.y }); if (h.open) { for (let k = 0; k < 4; k++) { const s = spawn(w, land, 'spark', h.trail); s.d = h.d; s.x = h.x; s.y = h.y; const a = rng() * 6.28; fling(s, cos(a) * 6, sin(a) * 6, 0.6); } for (const p of w.plants) if (hypot(p.x - h.x, p.y - h.y) < 3.6) p.water = max(0, p.water - 30); } }
    if (h.open) return;
  }
  const at = along(trail, h.d), tx = at[0] - at[3] * h.lane, ty = at[1] + at[2] * h.lane, dx = tx - h.x, dy = ty - h.y, d = hypot(dx, dy);
  if (d < 0.9) { h.d += sp * dt; h.off = false; }
  if (d > 0.02) { const v = min(d, sp * (h.off ? 1.25 : 1.6) * dt); h.x += dx / d * v; h.y += dy / d * v; h.face = h.off ? atan2(dy, dx) : atan2(at[3], at[2]); }
  if (hypot(h.x - land.pond.x, h.y - land.pond.y) < pr + 0.1) sip(w, h, say, end);
}
/** One got in: it goes out, and takes its share of the puddle with it. */
function sip(w, h, say, end) {
  if (h.gone) return; h.gone = true; w.pond = max(0, w.pond - HOT[h.type].cost); w.let += HOT[h.type].cost;
  say('leak', { x: h.x, y: h.y, r: h.r, n: HOT[h.type].cost, left: w.pond });
  if (w.pond <= 0) { w.over = true; say('dry', {}); end({ won: false, level: w.level, wave: w.wave + 1, waves: w.waves, forever: w.forever, score: w.wave, snap: w.snap }); }
}
function crowd(w) {                                             // nobody stands in anybody
  const a = w.hot; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
    const p = a[i], q = a[j]; if (p.flies !== q.flies || p.tumble > 0 || q.tumble > 0) continue;
    const dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy), r = (p.r + q.r) * 0.85; if (d > r || d < 1e-4) continue;
    const k = (r - d) * 0.12 / d; if (p.mass <= q.mass) { p.x -= dx * k; p.y -= dy * k; } if (q.mass <= p.mass) { q.x += dx * k; q.y += dy * k; }
  }
}

function grow(w, land, p, { n, dt, say }) {
  const P = PLANTS[p.kind], z = sizeOf(p); p.turbo = max(0, p.turbo - dt);
  if (z < p.size) say('shrink', { x: p.x, y: p.y, kind: p.kind, size: z }); p.size = z;
  if (!z) return;
  p.cool -= dt * (p.turbo ? 2 : 1); if (p.cool > 0) return;
  const k = z - 1, reach = P.reach[k];
  if (p.kind === 'fountain') {
    if (w.phase === 'calm' && !w.hot.length) { p.cool = 0.5; return; }
    p.cool = P.every[k]; p.water = max(0, p.water - P.drain * 0.5); p.fired = w.t;
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + w.t * 1.7, r = reach * (0.35 + 0.6 * ((i * 0.37 + w.t * 0.23) % 1)); soak(w, land, p.x + cos(a) * r, p.y + sin(a) * r, 0.9, 0.16, 0.04); }
    for (const q of w.plants) if (q !== p && q.kind !== 'fountain' && hypot(q.x - p.x, q.y - p.y) < reach) { if (q.water < 74) feed(w, q, P.gives[k], say); }
    for (const h of w.hot) if (hypot(h.x - p.x, h.y - p.y) < reach + h.r) { hurt(w, h, P.hurt[k], say); h.slow = max(h.slow, 0.3); }
    return;
  }
  let at = null, far = -1;
  for (const h of w.hot) { if (h.hp <= 0 || h.x < -0.5 || h.x > W + 0.5 || (h.flies && p.kind !== 'berry')) continue; const d = hypot(h.x - p.x, h.y - p.y); if (d < reach + h.r * 0.5 && h.d + (h.flies ? 100 : 0) > far && !(p.kind === 'melon' && h.tumble > 0)) { far = h.d + (h.flies ? 100 : 0); at = h; } }
  if (!at) { p.cool = 0.05; return; }
  p.cool = P.every[k]; p.water = max(0, p.water - P.drain); p.aim = atan2(at.y - p.y, at.x - p.x); p.fired = w.t;
  const d = hypot(at.x - p.x, at.y - p.y);
  if (p.kind === 'berry') w.shots.push({ kind: 'berry', x0: p.x, y0: p.y, at: at.id, x1: at.x, y1: at.y, t: 0, T: 0.06 + d / 15, hurt: P.hurt[k], size: z, id: w.id++ });
  if (p.kind === 'melon') { const T = 0.75, tr = land.trails[at.trail], a = at.off || at.open || at.stun ? [at.x, at.y] : along(tr, at.d + HOT[at.type].speed * T * (at.slow ? 0.5 : 1)); w.shots.push({ kind: 'melon', x0: p.x, y0: p.y, x1: a[0], y1: a[1], t: 0, T, hurt: P.hurt[k], r: P.splash[k], size: z, id: w.id++ }); }
  if (p.kind === 'slap') for (const h of w.hot) {
    const dx = h.x - p.x, dy = h.y - p.y, q = hypot(dx, dy) || 1; if (h.flies || q > reach + h.r * 0.5) continue;
    hurt(w, h, P.hurt[k] * (h.open ? 2 : 1), say); const t = along(land.trails[h.trail], h.d), v = P.power[k] / Math.sqrt(h.mass);
    if (h.mass > 10) h.slow = 0.4; else if (h.mass > 3) h.d = max(0, h.d - 1.1 - k * 0.4); else fling(h, (-t[2] * 0.85 + dx / q * 0.4) * v, (-t[3] * 0.85 + dy / q * 0.4) * v, 0.6);
  }
  say('shoot', { x: p.x, y: p.y, kind: p.kind, size: z, id: p.id });
}

function spawn(w, land, type, trail) {
  const T = HOT[type], tr = land.trails[trail], hp = T.hp * w.tough * (w.wave >= w.waves ? 1.15 ** (w.wave - w.waves) : 1), lane = T.r > 1 ? 0 : (((w.id * 37) % 100) / 100 - 0.5) * 0.9;
  const h = { id: w.id++, type, trail, d: 0, x: tr.pts[0][0], y: tr.pts[0][1] + lane, vx: 0, vy: 0, hp, full: hp, r: T.r, mass: T.mass, flies: !!T.flies, lane, face: 0, slow: 0, stun: 0, tumble: 0, off: false, struck: -9, hit: -9, eats: 0, open: 0, clock: 6, sip: -9, born: w.t };
  w.hot.push(h); return h;
}
const wavesOf = (w, L, rng) => (w.wave < L.waves.length ? L.waves[w.wave] : moreWaves(w.wave, L, rng));
/** What comes next, for the sign: [[what, how many]] */
export function comingUp(w) { const L = LEVELS[w.level]; if (w.wave >= L.waves.length) return []; const m = {}; for (const [k, c] of L.waves[w.wave]) m[k] = (m[k] ?? 0) + c; return Object.entries(m); }

function waves(w, land, { dt, rng, say, end }) {
  const { L } = land;
  if (w.phase === 'calm') {
    w.clock -= dt; if (w.clock > 0) return;
    w.snap = snapOf(w); w.phase = 'wave'; w.queue = []; let t = 0;
    for (const [what, many, gap, wait, trail = 0] of wavesOf(w, L, rng)) { t += wait; for (let k = 0; k < many; k++) w.queue.push({ t: t + k * gap, what, trail }); }
    w.queue.sort((a, b) => a.t - b.t); w.clock = 0; w.all = w.queue.length; say('wave', { n: w.wave + 1, last: w.wave + 1 === w.waves });
    return;
  }
  w.clock += dt;
  while (w.queue.length && w.queue[0].t <= w.clock) { const q = w.queue.shift(), h = spawn(w, land, q.what, q.trail); say('come', { x: h.x, y: h.y, type: q.what }); }
  if (w.queue.length || w.hot.length) return;
  w.wave++; w.seeds += 2;
  if (w.wave >= w.waves && !w.forever) {
    w.over = true; w.kept = w.pond; w.part = greenPart(w); say('rain', {});
    end({ won: true, level: w.level, pond: w.pond, most: w.most, green: w.part, wave: w.wave, waves: w.waves, score: round(w.pond * 50 + w.part * 1000), out: w.out, best: w.best });
    return;
  }
  const had = ORDER.filter((k) => L.opens[k] !== undefined && w.wave - 1 >= L.opens[k]).length, has = kindsOf(w);
  w.phase = 'calm'; w.clock = 14; say('clear', { n: w.wave, left: w.waves - w.wave });
  if (has.length > had) { w.fresh = has.at(-1); w.freshAt = w.t; say('new', { kind: has.at(-1) }); }
}

/** The end. Rain: it all goes green, from the puddle out. Or dust. */
function after(w, land, { dt, seats, n, rng }) {
  w.who.forEach((me, i) => { const mv = seats[i].stick('move'); me.slide = false; me.spray = 0; me.vx += (mv.x * n.run - me.vx) * 0.2; me.vy += (mv.y * n.run - me.vy) * 0.2; me.x = clamp(me.x + me.vx * dt, 0.7, W - 0.7); me.y = clamp(me.y + me.vy * dt, 1, H - 0.7); if (mv.len > 0.15) me.face = atan2(mv.y, mv.x); });
  w.drops = []; w.shots = [];
  if (w.pond <= 0) { for (const h of w.hot) h.tumble = 0; return; }
  w.rain += dt; w.pond = min(w.most, w.pond + dt * 6);
  const r = w.rain * 9;
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) { const i = gy * GW + gx, d = hypot((gx + 0.5) * CELL - land.pond.x, (gy + 0.5) * CELL - land.pond.y); if (d < r) { w.wet[i] = min(1, w.wet[i] + dt * 1.2); w.green[i] = min(land.near[i] < 0.75 ? 0.5 : 1, w.green[i] + dt * 0.9); } }
  for (const p of w.plants) if (hypot(p.x - land.pond.x, p.y - land.pond.y) < r) { p.water = min(100, p.water + dt * 60); p.size = sizeOf(p); }
}
