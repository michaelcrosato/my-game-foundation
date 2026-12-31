// The rules: plain data in, plain data out. x goes right, y goes down the picture (z in the show). The middle of the pool is 0, 0.
const { sin, cos, atan2, hypot, min, max, abs, PI, floor, sign, round } = Math, TAU = PI * 2;
const clamp = (v, a, b) => min(b, max(a, v)), d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** What can go in the pool. It never comes out again; a second time there are two. */
export const MAD = {
  uncle: { name: 'Uncle Bernard', floor: 'CANNON|BALL!', say: 'Watch for his shadow' },
  ducks: { name: 'Rubber ducks', floor: 'SO MANY|DUCKS', say: 'Shots bounce off them, at someone' },
  plug: { name: 'The plug', floor: 'IT CAME|OUT', say: 'Everything goes round' },
  fireworks: { name: 'Fireworks', floor: 'IT GOES|BANG', say: 'One in everything you pop' },
  shark: { name: 'A shark', floor: 'NOT|A TOY', say: 'A real one. It eats anybody' },
  jelly: { name: 'Jelly powder', floor: 'WOBBLE', say: 'What flies, flies twice as far' },
  ice: { name: 'The ice bucket', floor: 'ICE|ICE', say: 'Shoot a cube and off it goes' },
  toaster: { name: 'A toaster', floor: 'BZZZZT', say: 'Each pop shocks the next' },
  bubbles: { name: 'Bubble bath', floor: 'BLUB|BLUB', say: 'It catches them. Burst it' },
  sister: { name: 'My sister', floor: 'TWO OF|US', say: 'Does what I do, backwards' },
  disco: { name: 'Disco', floor: 'DANCE!', say: 'They only move on the beat' },
  pump: { name: 'The air pump', floor: 'BIGGER', say: 'Everyone swells. Then bursts' },
  wave: { name: 'Wave machine', floor: 'SURF’S|UP', say: 'Every shot goes along' },
  thing: { name: 'The Thing', floor: 'WHAT|WAS THAT', say: 'It lived in the drain. It slaps' },
};
export const HEAP = Object.keys(MAD);
export const LOLLY = { fan: 'Two more at once', fast: 'Faster', big: 'Bigger', bounce: 'They bounce', pierce: 'Right through', back: 'Behind me too', seek: 'They follow' };
export const KIND = {
  donut: { r: 0.78, hp: 1, v: 2.1, pts: 10, from: 0 }, swan: { r: 0.66, hp: 1, v: 3.5, pts: 10, from: 0 }, flam: { r: 1.0, hp: 4, v: 2.2, pts: 40, from: 1 }, ball: { r: 0.9, hp: 2, v: 6, pts: 30, from: 1 },
  croc: { r: 1.0, hp: 5, v: 1.8, pts: 50, from: 3 }, pine: { r: 0.9, hp: 3, v: 1.7, pts: 40, from: 4 }, uni: { r: 1.1, hp: 7, v: 1.6, pts: 80, from: 6 },
};
const DEEP = [1.2, 1.8, 3, 5, 8, 12, 20, 35, 60, 100, 180, 320, 600, 1100, 2000, 3700, 6500, 11000];
export const depthAt = (r) => (r < DEEP.length ? DEEP[r] : round(11000 * 1.6 ** (r - DEEP.length + 1) / 1000) * 1000);
export const BOSS = { swan: 'The Big Swan', flam: 'Flamingo Grande', uni: 'Her Majesty', croc: 'The Lilo King' };
const BOSSES = ['swan', 'flam', 'uni', 'croc'];
/** The deepest place there is. Whoever pops what waits there has touched the bottom. */
export const BOTTOM = 17;
export const chapterOf = (r) => floor(r / 3);
const has = (w, k) => w.heap[k] ?? 0;

export function begin({ rng, options }) {
  const tall = !!options.tall, w = {
    hw: tall ? 7.7 : 12.4, hh: tall ? 9.7 : 7, tall, t: 0, id: 1, round: 0, phase: 'play', left: 15, next: 0.2, score: 0, combo: 0, comboT: 0, best: 0, pops: 0, drop: 0, gift: 0,
    me: { x: 0, y: 1, vx: 0, vy: 0, a: -PI / 2, rings: 3, safe: 1.2, dive: 0, cool: 0, gun: 0, sunk: 0, shotN: 0 }, gun: {}, heap: {}, order: [],
    foes: [], shots: [], stars: [], items: [], signs: [], ducks: [], ices: [], bubbles: [], sharks: [], uncles: [], arms: [], armT: 3, bubT: 0, wave: { t: 5, p: 0, d: 0 }, toaster: { x: 0, y: 0 }, beat: 0, later: [], calm: 0,
  };
  if (options.from) {                                       // straight in at a chapter you have been to
    w.round = options.from; const list = rng.shuffle([...HEAP]); for (let i = 0; i < w.round; i++) add(w, list[i % list.length], rng);
    for (let i = 0; i < w.round + 1; i++) lick(w, rng.pick(Object.keys(LOLLY)));
    w.left = 20;
  }
  // the first ten seconds are already a pleasure: a heap of them, close together, and a line of swans behind
  for (let i = 0; i < 7; i++) spawn(w, 'donut', (i - 3) * 1.7, -w.hh + 1.9 + (i % 2) * 1.2, rng).in = 0.05 + i * 0.07;
  return w;
}

/** Puts one more thing in the pool. */
export function add(w, kind, rng) {
  w.heap[kind] = has(w, kind) + 1; w.order.push(kind); const n = w.heap[kind], any = () => ({ x: rng.range(-w.hw + 1, w.hw - 1), y: rng.range(-w.hh + 1, w.hh - 1) });
  if (kind === 'ducks') for (let i = 0; i < (n === 1 ? 44 : 22); i++) w.ducks.push({ id: w.id++, ...any(), vx: 0, vy: 0, a: rng.range(0, TAU), h: 4 + rng() * 6 });
  if (kind === 'ice') for (let i = 0; i < (n === 1 ? 5 : 3); i++) w.ices.push({ id: w.id++, ...any(), vx: 0, vy: 0, a: rng.range(0, TAU), va: 0, r: rng.range(0.85, 1.15), h: 6 + i * 1.4 });
  if (kind === 'shark') w.sharks.push({ id: w.id++, x: w.hw * 0.8, y: -w.hh * 0.8, vx: 0, vy: 0, a: PI, bite: 2, sulk: 0, hits: 0 });
  if (kind === 'uncle') w.uncles.push({ id: w.id++, t: 1.2, s: 'aim', x: 0, y: 0 });
  if (kind === 'toaster') Object.assign(w.toaster, { x: rng.range(-3, 3), y: rng.range(-2, 2) });
  if (kind === 'wave') w.wave.t = 1.5;
  if (kind === 'thing') w.armT = 1;
}
export function addToNew(w, kind, { rng }) { add(w, kind, rng); w.round = 2; }
function lick(w, kind) { w.gun[kind] = (w.gun[kind] ?? 0) + 1; }

function spawn(w, kind, x, y, rng, more = {}) {
  const K = KIND[kind], f = { id: w.id++, kind, x, y, vx: 0, vy: 0, a: 0, hp: K.hp + (K.hp > 1 ? floor(w.round / 3) : floor(w.round / 6)), r: K.r, r0: K.r, in: 0.75, z: 0, curl: 0, bub: 0, t: rng.range(0, 3), ...more };
  f.a = atan2(w.me.y - y, w.me.x - x); w.foes.push(f); return f;
}
/** A place at the edge, not beside me. */
function edge(w, rng) {
  for (let i = 0; i < 12; i++) { const s = rng() * (w.hw + w.hh) * 2, H = w.hw - 1.2, V = w.hh - 1.2, p = s < w.hw * 2 ? { x: s - w.hw, y: rng.chance(0.5) ? -V : V } : { x: rng.chance(0.5) ? -H : H, y: rng.range(-V, V) }; p.x = clamp(p.x, -H, H); if (d2(p, w.me) > 30 || i === 11) return p; }
}
function group(w, kind, rng, say) {
  const r = w.round, p = edge(w, rng), many = { donut: 4 + floor(r * 0.8), swan: 6 + floor(r * 0.6), flam: 1 + floor(r / 3), ball: 1 + floor(r / 4), croc: 1 + floor(r / 4), pine: 2 + floor(r / 4), uni: 1 + floor((r - 5) / 4) }[kind], n = clamp(many, 1, kind === 'donut' || kind === 'swan' ? 14 : 5);
  let lead = 0;
  for (let i = 0; i < n; i++) {
    const wide = kind === 'swan' ? 0 : 1, f = spawn(w, kind, clamp(p.x + rng.range(-2.2, 2.2) * wide, -w.hw + 1, w.hw - 1), clamp(p.y + rng.range(-2.2, 2.2) * wide, -w.hh + 1, w.hh - 1), rng, { in: 0.75 + i * (kind === 'swan' ? 0.24 : 0.08), lead }); lead = f.id;
    if (kind === 'ball') { const a = rng.range(0, TAU); f.vx = cos(a) * 6; f.vy = sin(a) * 6; }
  }
  say('arrive', { kind, x: p.x, y: p.y, many: n });
}
const alive = (w) => { let n = 0; for (const f of w.foes) if (!f.z && !f.boss) n++; return n; };

// ---- hurting ----
/** Hands off for a while: what the pool pops by itself is hardly worth anything, and everybody comes for you. A stranger once won from a corner without a shot. */
const idle = (w) => (w.me.still ?? 0) > 2.5;
export function pop(w, f, a, gen, ctx) {
  if (f.z) return; const { rng, say } = ctx, jelly = has(w, 'jelly'), size = f.boss ? 3 : f.r0 > 0.85 ? 1.5 : 1;
  f.z = (f.boss ? 2.4 : 0.6 + size * 0.22) * (jelly ? 1.6 + jelly * 0.2 : 1); f.a = a; f.curl = rng.range(1.5, 5) * (rng.chance(0.5) ? 1 : -1); f.hp = 0; f.bub = 0; f.gen = gen;
  w.pops++; w.combo++; w.comboT = 1.6; w.best = max(w.best, w.combo); const mul = min(10, 1 + floor(w.combo / 5)), pts = max(10, 10 * round(KIND[f.kind].pts * (f.boss ? 40 : 1) * mul * (idle(w) ? 0.01 : 0.1))); w.score += pts;
  say('pop', { id: f.id, kind: f.kind, x: f.x, y: f.y, r: f.r, boss: !!f.boss, combo: w.combo, pts, a, gen });
  const at = { x: f.x, y: f.y };
  if (has(w, 'toaster') && gen < 4) { const near = w.foes.filter((o) => o !== f && !o.z && o.in <= 0 && d2(o, f) < 30).sort((p, q) => d2(p, f) - d2(q, f)).slice(0, 1 + has(w, 'toaster')); near.forEach((o, i) => w.later.push({ t: 0.07 + i * 0.05, id: o.id, x: at.x, y: at.y, gen: gen + 1 })); }
  if (has(w, 'fireworks') && gen < 3 && w.shots.length < 190) { const n = 5 + has(w, 'fireworks') * 2 - gen * 2, o = rng.range(0, TAU); for (let i = 0; i < n; i++) shoot(w, f.x, f.y, o + (i / n) * TAU, { v: rng.range(9, 13), life: 0.42, dmg: 1, spark: 1 + (f.id + i) % 5, gen: gen + 1, skip: f.id }); say('bang', { x: f.x, y: f.y, id: f.id }); }
  if (f.r > f.r0 * 1.25 && gen < 4) blast(w, f.x, f.y, f.r * 1.9, { dmg: 1, push: 7, gen: gen + 1 }, ctx);
  if (f.kind === 'pine') { for (let i = 0; i < 9; i++) shoot(w, f.x, f.y, (i / 9) * TAU + f.id, { v: 12, life: 0.45, dmg: 2, spike: true, gen: gen + 1, skip: f.id }); say('spikes', { x: f.x, y: f.y }); }
  if (f.boss) { w.bossUp--; ctx.say('bossdown', { x: f.x, y: f.y, kind: f.kind }); for (let i = 0; i < 3; i++) item(w, i === 0 ? 'ring' : null, f.x, f.y, ctx); }
  else if ((w.drop += size) >= 11 + w.gift * 6) { w.drop = 0; w.gift++; item(w, w.me.rings < 2 && rng.chance(0.4) ? 'ring' : null, f.x, f.y, ctx); }
}
export function dmg(w, f, n, a, gen, ctx) {
  if (f.z || f.in > 0.15) return false; f.hp -= n; const k = (f.boss ? 0.25 : 3.4) / f.r; f.vx += cos(a) * k; f.vy += sin(a) * k; f.hit = 0.12;
  if (f.hp <= 0) pop(w, f, a, gen, ctx); else ctx.say('hit', { id: f.id, x: f.x, y: f.y, a, boss: !!f.boss }); return true;
}
export function blast(w, x, y, r, { dmg: n = 1, push = 8, gen = 1 }, ctx) {
  const all = (list, k = 1) => { for (const b of list) { const dx = b.x - x, dy = b.y - y, d = hypot(dx, dy); if (d < r + (b.r ?? 0.4)) { const q = (push * k * (1.25 - d / (r + 1.5))) / max(d, 0.3); b.vx += dx * q; b.vy += dy * q; } } };
  all(w.ducks); all(w.ices, 0.8); all(w.foes.filter((f) => !f.boss), 0.8); if (w.me.dive <= 0) all([w.me], 0.6);
  for (const f of [...w.foes]) if (!f.z && hypot(f.x - x, f.y - y) < r + f.r * 0.6) dmg(w, f, n, atan2(f.y - y, f.x - x), gen, ctx);
}
function hurt(w, x, y, by, ctx) {
  const m = w.me; if (m.safe > 0 || m.dive > 0 || m.sunk || w.phase === 'over') return false; const a = atan2(m.y - y, m.x - x);
  m.safe = 2.1; m.hurt = true; m.vx += cos(a) * 9; m.vy += sin(a) * 9; ctx.say('ouch', { x: m.x, y: m.y, by, rings: m.rings });
  if (m.rings <= 0) { m.sunk = 0.001; m.safe = 9; ctx.say('sunk', { x: m.x, y: m.y, by }); w.by = by; return true; }
  m.rings--; const f = { id: w.id++, kind: 'ring', x: m.x, y: m.y, vx: 0, vy: 0, a: a + PI, r: 0.95, r0: 0.95, in: 0, z: 1.3, curl: 4, gen: 0, hp: 0, t: 0, bub: 0, n: m.rings }; w.foes.push(f);
  blast(w, m.x, m.y, 3.2, { dmg: 2, push: 12, gen: 1 }, ctx); if (!m.rings && (w.mercies = (w.mercies ?? 0) + 1) < 3) w.mercy = 4; return true;
}
function item(w, kind, x, y, { rng, say }) {
  if (!kind) { const list = Object.keys(LOLLY).filter((k) => (w.gun[k] ?? 0) < { fan: 4, fast: 5, big: 3, bounce: 2, pierce: 3, back: 2, seek: 2 }[k]); kind = w.gift <= 1 && !w.gun.fan ? 'fan' : list.length ? rng.pick(list) : 'ring'; }
  const a = rng.range(0, TAU); w.items.push({ id: w.id++, kind, x: clamp(x, -w.hw + 1, w.hw - 1), y: clamp(y, -w.hh + 1, w.hh - 1), vx: cos(a) * 3, vy: sin(a) * 3, t: 0 }); say('gift', { x, y, what: kind });
}
function shoot(w, x, y, a, o = {}) { if (w.shots.length < 240) w.shots.push({ id: w.id++, x, y, vx: cos(a) * (o.v ?? 17), vy: sin(a) * (o.v ?? 17), life: o.life ?? 1.15, dmg: o.dmg ?? 1, r: o.r ?? 0.2, hits: o.hits ?? 0, walls: o.walls ?? 0, seek: o.seek ?? 0, spark: o.spark ?? 0, spike: !!o.spike, gen: o.gen ?? 0, skip: o.skip ?? 0, own: !!o.own }); }
function fire(w, x, y, a, who, say) {
  const g = w.gun, n = 1 + (g.fan ?? 0) * 2, big = g.big ?? 0, o = { own: true, dmg: 1 + big * 0.6, r: 0.22 + big * 0.1, hits: g.pierce ?? 0, walls: g.bounce ?? 0, seek: g.seek ?? 0, life: 1.1 + (g.bounce ?? 0) * 0.3 }, gap = min(0.16, 1.5 / n);
  for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * gap; shoot(w, x + cos(b) * 0.9, y + sin(b) * 0.9, b, o); }
  for (let i = 0; i < (g.back ?? 0); i++) shoot(w, x - cos(a) * 0.7, y - sin(a) * 0.7, a + PI + (i ? 0.2 : 0), o);
  say('shot', { x, y, a, n, who });
}

// ---- what moves the water ----
function field(w, b, dt, k = 1) {
  if (has(w, 'plug')) { const d = hypot(b.x, b.y) + 0.01, R = w.tall ? 7.5 : 8.5; if (d < R) { const s = (1 - d / R) * (9 + has(w, 'plug') * 5) * k * dt; b.vx += (-b.x / d * 0.75 - b.y / d) * s; b.vy += (-b.y / d * 0.75 + b.x / d) * s; } }
  const W = w.wave; if (W.d) { const p = w.tall ? b.y : b.x, near = 1 - abs(p - W.p) / 1.7; if (near > 0) { const f = W.d * near * 46 * k * dt; if (w.tall) b.vy += f; else b.vx += f; } }
}
function walls(w, b, r, back) {
  const X = w.hw - r, Y = w.hh - r; let hit = false;
  if (b.x < -X) { b.x = -X; b.vx = abs(b.vx) * back; hit = true; } else if (b.x > X) { b.x = X; b.vx = -abs(b.vx) * back; hit = true; }
  if (b.y < -Y) { b.y = -Y; b.vy = abs(b.vy) * back; hit = true; } else if (b.y > Y) { b.y = Y; b.vy = -abs(b.vy) * back; hit = true; } return hit;
}
const apart = (a, b, ra, rb, share, soft = 1) => { const dx = b.x - a.x, dy = b.y - a.y, R = ra + rb, q = dx * dx + dy * dy; if (q >= R * R) return 0; const d = Math.sqrt(q) || 0.01, o = (R - d) * soft; a.x -= (dx / d) * o * share; a.y -= (dy / d) * o * share; b.x += (dx / d) * o * (1 - share); b.y += (dy / d) * o * (1 - share); return o; };

export function step(w, ctx) {
  const { seats, n: N, dt, rng, say, end } = ctx, seat = seats[0], m = w.me, jelly = has(w, 'jelly'), disco = has(w, 'disco'); w.t += dt;
  // ---- me ----
  if (m.sunk) { m.sunk += dt; if (m.sunk > 1.7) { w.phase = 'over'; end(tally(w, false)); } }
  const s = m.sunk ? { x: 0, y: 0, len: 0 } : seat.stick('move'), under = m.dive > 0, go = (under ? N.dive : N.speed) * (m.rings ? 1 : 0.92);
  const pull = under ? 12 : 8.5; m.vx += (s.x * go - m.vx) * min(1, pull * dt * (s.len ? 1 : 0.42)); m.vy += (s.y * go - m.vy) * min(1, pull * dt * (s.len ? 1 : 0.42)); if (!under) field(w, m, dt, 0.8);
  m.x += m.vx * dt; m.y += m.vy * dt; const fast = hypot(m.vx, m.vy); if (walls(w, m, 0.85, jelly ? 1.6 : 0.5) && fast > 5) say('bump', { x: m.x, y: m.y, v: fast });
  m.safe = max(0, m.safe - dt); m.cool = max(0, m.cool - dt); m.gun = max(0, m.gun - dt);
  if (!m.sunk && seat.pressed('dive') && !m.cool && !under) { m.dive = 0.5; m.cool = 1.25; if (s.len > 0.2) { m.vx = s.x * N.dive; m.vy = s.y * N.dive; } say('dive', { x: m.x, y: m.y }); }
  else if (under && (m.dive -= dt) <= 0) { m.dive = 0; m.safe = max(m.safe, 0.35); say('up', { x: m.x, y: m.y }); blast(w, m.x, m.y, 2, { dmg: 2, push: 10, gen: 0 }, ctx); }
  if (has(w, 'plug') && m.x * m.x + m.y * m.y < 0.8 && !under && !m.sunk) { const a = rng.range(0, TAU); m.vx = cos(a) * 30; m.vy = sin(a) * 30; m.safe = max(m.safe, 0.9); say('spat', { x: m.x, y: m.y }); }
  // ---- aim and fire ----
  const aim = seat.aim('aim', m.x, m.y); let shooting = seat.down('fire') || (!!aim && seat.device !== 'keys' && aim.len > 0.3), a = aim ? atan2(aim.y, aim.x) : s.len > 0.3 && !seat.down('fire') ? atan2(s.y, s.x) : m.a;
  if (!aim && seat.auto('fire')) { let t = null, q = 90; const look = (o, far) => { const d = d2(o, m); if (d < q && d < far) { q = d; t = o; } }; for (const f of w.foes) if (!f.z && f.in <= 0.1) look(f, 90); if (w.phase === 'choose') { t = null; for (const g of w.signs) look(g, 30); } if (t) { a = atan2(t.y - m.y, t.x - m.x); shooting = true; } }
  m.a = a; m.shoots = shooting && !under && !m.sunk; m.still = s.len > 0.2 || shooting || under || w.phase !== 'play' ? 0 : (m.still ?? 0) + dt;
  if (m.shoots && !m.gun) {
    m.gun = 1 / (N.rate * (1 + (w.gun.fast ?? 0) * 0.22)); fire(w, m.x, m.y, a, 0, say); m.vx -= cos(a) * 0.35; m.vy -= sin(a) * 0.35; m.shotN++;
    for (let i = 0; i < has(w, 'sister') && i < 3; i++) { const p = sisterAt(w, i); fire(w, p.x, p.y, atan2(sin(a) * p.sy, cos(a) * p.sx), 1 + i, say); }
  }
  // ---- the round ----
  w.comboT -= dt; if (w.comboT <= 0 && w.combo) { if (w.combo >= 5) say('row', { n: w.combo, x: m.x, y: m.y }); w.combo = 0; }
  if (w.mercy && (w.mercy -= dt) <= 0) { w.mercy = 0; const p = edge(w, rng); item(w, 'ring', p.x * 0.8, p.y * 0.8, ctx); }
  rounds(w, ctx);
  for (const l of w.later) if ((l.t -= dt) <= 0) { const f = w.foes.find((o) => o.id === l.id); if (f && !f.z) { say('zap', { x: l.x, y: l.y, x2: f.x, y2: f.y }); dmg(w, f, 2, atan2(f.y - l.y, f.x - l.x), l.gen, ctx); } } w.later = w.later.filter((l) => l.t > 0);
  mad(w, ctx); foes(w, ctx); shots(w, ctx);
  // ---- lollies and rings ----
  for (const i of w.items) { i.t += dt; field(w, i, dt, 0.4); const d = hypot(m.x - i.x, m.y - i.y); if (d < 3.2 && !m.sunk) { i.vx += ((m.x - i.x) / d) * 40 * dt; i.vy += ((m.y - i.y) / d) * 40 * dt; } i.vx *= 1 - 1.8 * dt; i.vy *= 1 - 1.8 * dt; i.x += i.vx * dt; i.y += i.vy * dt; walls(w, i, 0.7, 0.7);
    if (d < 1.35 && !m.sunk) { i.t = 99; if (i.kind === 'ring') { if (m.rings < 4) m.rings++; w.mercy = 0; } else lick(w, i.kind); w.score += 50; say('lick', { what: i.kind, x: m.x, y: m.y }); } }
  w.items = w.items.filter((i) => i.t < 16);
}
const tally = (w, won) => ({ won, score: w.score, depth: depthAt(w.round), round: w.round, pops: w.pops, combo: w.best, order: [...w.order], by: w.by, seconds: round(w.t) });
export const sisterAt = (w, i) => { const [sx, sy] = [[-1, -1], [-1, 1], [1, -1]][i % 3]; return { x: w.me.x * sx, y: w.me.y * sy, sx, sy }; };

function rounds(w, ctx) {
  const { dt, rng, say, end } = ctx, r = w.round, boss = r % 3 === 2, m = w.me;
  if (m.sunk) return;
  if (w.phase === 'play') {
    w.left -= dt; w.next -= dt;
    if (boss && !w.bossUp && !w.bossDone) { w.bossDone = true; const c = chapterOf(r), n = r === BOTTOM ? 4 : 1 + floor(c / 4); w.bossUp = n; for (let i = 0; i < n; i++) { const kind = BOSSES[(c + i) % 4], f = spawn(w, kind, n < 2 ? 0 : ((i / (n - 1)) * 2 - 1) * (w.hw - 3), -w.hh + 3.6 + (n > 2 ? (i % 2) * 6 : 0), rng, { boss: true, r: 2.5, r0: 2.5, in: 1.6 }); f.hp = f.full = round((85 + c * 65) * (1 + 0.42 * (w.gun.fan ?? 0)) * (1 + 0.2 * (w.gun.fast ?? 0)) * (1 + 0.35 * (w.gun.big ?? 0)) * (n > 1 ? 0.6 : 1)); f.t = 0; say('boss', { kind, x: f.x, y: f.y, who: BOSS[kind] }); } }
    const cap = min(64, 15 + r * 4) * (boss ? 0.55 : 1);
    if (w.next <= 0 && alive(w) < cap) {
      const kinds = Object.keys(KIND).filter((k) => KIND[k].from <= r), fresh = kinds.find((k) => KIND[k].from === r && !w[`met_${k}`] && r); let kind = fresh ?? rng.weighted(kinds.map((k) => [k, { donut: 5, swan: 4, flam: 2.4, ball: 2, croc: 2, pine: 2.2, uni: 1.8 }[k]]));
      if (!r && w.left > 9.5) kind = w.left > 12.5 ? 'donut' : 'swan'; if (fresh) w[`met_${fresh}`] = true; group(w, kind, rng, say); w.next = max(0.6, (r ? 2.4 : 1.7) - r * 0.14) * (boss ? 1.7 : 1) * rng.range(0.8, 1.15);
    }
    if (boss ? w.bossDone && !w.bossUp && !w.foes.some((f) => f.boss) : w.left <= 0) {
      w.phase = 'whistle'; w.calm = 1; w.bossDone = false; say('whistle', { round: r }); w.stars = []; if (r === BOTTOM) { w.phase = 'won'; w.calm = 4.5; w.score += 11000; m.safe = 99; say('won', { x: 0, y: 0 }); }
      let i = 0; for (const f of w.foes) if (!f.z) { f.in = 0; w.later.push({ t: 0.05 + 0.035 * i++, id: f.id, x: f.x, y: f.y - 1, gen: 5 }); }
    }
  } else if (w.phase === 'whistle') {
    if ((w.calm -= dt) <= 0 && !w.foes.some((f) => !f.z)) {
      w.phase = 'choose'; const low = min(...HEAP.map((k) => has(w, k))), list = rng.shuffle(HEAP.filter((k) => has(w, k) === low)); if (list.length < 2) list.push(rng.pick(HEAP.filter((k) => k !== list[0])));
      const first = r === 0 ? rng.shuffle(['uncle', 'ducks', 'shark', 'fireworks', 'jelly']).slice(0, 2) : r === 1 ? [...rng.shuffle(['uncle', 'ducks', 'shark', 'fireworks', 'jelly', 'sister', 'plug'].filter((k) => !has(w, k))).slice(0, 2)] : list, far = w.tall ? 3.8 : 5.2, up = w.tall ? -4 : -2.4;
      w.signs = [-1, 1].map((s, i) => ({ kind: first[i], x: s * far, y: up, r: 1.45, t: 0 })); say('choose', { a: first[0], b: first[1] });
    }
  } else if (w.phase === 'won') { m.hurt = false; if ((w.calm -= dt) <= 0) { w.phase = 'over'; end(tally(w, true)); } }
  else if (w.phase === 'choose') { for (const g of w.signs) { g.t += dt; if (m.dive <= 0) apart(g, m, 1.9 * min(1, g.t * 3), 0.9, 0); } }
  else if (w.phase === 'enter') { if ((w.calm -= dt) <= 0) { w.phase = 'play'; w.left = 17 + min(10, r * 0.7); w.next = 0.2; say('round', { round: r, boss }); } }
}
function choose(w, g, ctx) {
  add(w, g.kind, ctx.rng); w.round++; w.signs = []; w.phase = 'enter'; w.calm = 1.5; ctx.say('chosen', { kind: g.kind, many: w.heap[g.kind], x: g.x, y: g.y, round: w.round, depth: depthAt(w.round), chapter: w.round % 3 === 0 ? chapterOf(w.round) : 0 });
  blast(w, g.x, g.y, 4, { dmg: 0, push: 9 }, ctx);
}

/** Everything that was let in, each by itself. They meet in the water. */
function mad(w, ctx) {
  const { dt, rng, say } = ctx, m = w.me, fight = w.phase === 'play' || w.phase === 'enter';
  if (has(w, 'disco')) { const was = floor(w.beat); w.beat += dt * 2.1; if (floor(w.beat) !== was) { say('beat', { n: floor(w.beat) }); if (floor(w.beat) % 4 === 0 && fight && !m.sunk) { const k = 6 + has(w, 'disco') * 6; for (let i = 0; i < k; i++) shoot(w, m.x, m.y, (i / k) * TAU + w.beat, { v: 13, life: 0.5, spark: 1 + (i % 5) }); say('drop', { x: m.x, y: m.y }); } } }
  if (has(w, 'wave')) { const W = w.wave, L = (w.tall ? w.hh : w.hw) + 1.5; if (W.d) { W.p += W.d * 10.5 * dt; if (abs(W.p) > L) { W.t = 6.5 / has(w, 'wave'); W.d = 0; } } else if ((W.t -= dt) <= 0) { W.d = W.p > 0 ? -1 : 1; W.p = -W.d * L; say('wave', { d: W.d, x: w.tall ? 0 : W.p * 0.8, y: 0 }); } }
  for (const u of w.uncles) {
    u.t -= dt; if (u.s === 'rest') { if (u.t <= 0 && fight) { u.s = 'aim'; u.t = 1.7; u.x = m.x + rng.range(-1, 1); u.y = m.y + rng.range(-1, 1); say('uncle', { x: u.x, y: u.y }); } }
    else { if (u.t > 0.55) { u.x += (m.x - u.x) * 2.6 * dt; u.y += (m.y - u.y) * 2.6 * dt; } u.x = clamp(u.x, -w.hw + 1.6, w.hw - 1.6); u.y = clamp(u.y, -w.hh + 1.6, w.hh - 1.6);
      if (u.t <= 0) { u.s = 'rest'; u.t = rng.range(3.6, 5.2); say('flop', { x: u.x, y: u.y }); if (d2(u, m) < 3.4) hurt(w, u.x, u.y, 'uncle', ctx); blast(w, u.x, u.y, 3.7, { dmg: 5, push: 15, gen: 0 }, ctx); } }
  }
  for (const d of w.ducks) { d.h = max(0, d.h - dt * 9); if (d.h) continue; field(w, d, dt, 0.8); d.vx *= 1 - 1.5 * dt; d.vy *= 1 - 1.5 * dt; d.x += d.vx * dt; d.y += d.vy * dt; walls(w, d, 0.42, 0.8); const v = hypot(d.vx, d.vy); if (v > 0.6) d.a += clamp(atan2(sin(atan2(d.vy, d.vx) - d.a), cos(atan2(d.vy, d.vx) - d.a)), -1, 1) * 6 * dt; if (m.dive <= 0 && apart(d, m, 0.4, 0.85, 1)) { d.vx += m.vx * 0.12; d.vy += m.vy * 0.12; } }
  for (let i = 0; i < w.ducks.length; i++) for (let j = i + 1; j < w.ducks.length; j++) { const a = w.ducks[i], b = w.ducks[j]; if (abs(a.x - b.x) < 0.8 && abs(a.y - b.y) < 0.8) apart(a, b, 0.4, 0.4, 0.5, 0.5); }
  for (const c of w.ices) {
    if (c.h > 0) { c.h = max(0, c.h - dt * 11); if (!c.h) { say('clunk', { x: c.x, y: c.y, v: 9 }); blast(w, c.x, c.y, 2, { dmg: 2, push: 6 }, ctx); } continue; }
    field(w, c, dt, 0.6); c.vx *= 1 - 0.45 * dt; c.vy *= 1 - 0.45 * dt; const v = hypot(c.vx, c.vy); if (v > 15) { c.vx *= 15 / v; c.vy *= 15 / v; } c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; c.va *= 1 - 0.5 * dt; if (walls(w, c, c.r, 0.9) && v > 3) say('clunk', { x: c.x, y: c.y, v });
    if (m.dive <= 0) { const o = apart(c, m, c.r, 0.8, 0.45); if (o) { c.vx += m.vx * 0.06; c.vy += m.vy * 0.06; } }
    for (const o of w.ices) if (o.id > c.id && apart(c, o, c.r, o.r, 0.5)) { const x = c.vx, y = c.vy; c.vx = o.vx * 0.95; c.vy = o.vy * 0.95; o.vx = x * 0.95; o.vy = y * 0.95; }
    if (v > 3.5) for (const f of w.foes) if (!f.z && f.in <= 0 && d2(f, c) < (f.r + c.r) ** 2 && !(f.iced > w.t)) { f.iced = w.t + 0.5; dmg(w, f, v > 8 ? 4 : 2, atan2(c.vy, c.vx), 0, ctx); if (f.boss) { c.vx *= -0.6; c.vy *= -0.6; } }
  }
  if (has(w, 'bubbles')) {
    if ((w.bubT -= dt) <= 0 && w.bubbles.length < 7 + has(w, 'bubbles') * 4) { w.bubT = 0.9 / has(w, 'bubbles'); w.bubbles.push({ id: w.id++, x: rng.range(-w.hw + 1.5, w.hw - 1.5), y: rng.range(-w.hh + 1.5, w.hh - 1.5), vx: 0, vy: 0, r: rng.range(1.0, 1.45), t: 0, has: 0 }); }
    for (const b of w.bubbles) {
      b.t += dt; field(w, b, dt, 0.35); b.vx += sin(b.id + w.t) * dt; b.vy += cos(b.id * 1.7 + w.t * 0.8) * dt; b.vx *= 1 - 0.8 * dt; b.vy *= 1 - 0.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; walls(w, b, b.r, 0.8);
      if (!b.has && b.t > 0.5) for (const f of w.foes) if (!f.z && !f.boss && !f.bub && f.in <= 0 && d2(f, b) < 0.8) { f.bub = b.id; b.has = f.id; say('caught', { x: b.x, y: b.y, kind: f.kind }); break; }
      if (m.dive <= 0 && !m.sunk && b.t > 0.4 && d2(b, m) < (b.r + 0.75) ** 2) b.t = 99; if (b.has && b.t > 9 && b.t < 90) { const f = w.foes.find((o) => o.id === b.has); if (f) f.bub = 0; b.t = 200; }
      if (b.t > 90) { if (b.t < 150) burst(w, b, ctx); b.dead = true; }
    } w.bubbles = w.bubbles.filter((b) => !b.dead && b.t < 40);
  }
  for (const k of w.sharks) {
    k.bite = max(0, k.bite - dt); k.sulk = max(0, k.sulk - dt); let t = null, q = 1e9; const mine = (w.t + k.id) % 13 > 10.2; for (const f of w.foes) if (!f.z && !f.bub && f.in <= 0) { const d = d2(f, k) + (f.boss ? 20 : 0); if (d < q) { q = d; t = f; } } if (!m.sunk && m.dive <= 0 && mine && fight) t = m;
    const v = k.sulk ? 7 : k.bite ? 3 : t === m ? 4.6 : 7; if (t) { const want = atan2(t.y - k.y, t.x - k.x) + (k.sulk ? PI : 0), turn = atan2(sin(want - k.a), cos(want - k.a)); k.a += clamp(turn, -(t === m ? 1.9 : 3.1) * dt, (t === m ? 1.9 : 3.1) * dt); } else k.a += sin(w.t) * dt;
    k.vx += (cos(k.a) * v - k.vx) * 4 * dt; k.vy += (sin(k.a) * v - k.vy) * 4 * dt; field(w, k, dt, 0.5); k.x += k.vx * dt; k.y += k.vy * dt; if (walls(w, k, 1.1, 0.3)) k.a = atan2(-k.y, -k.x); k.mine = t === m;
    const mx = k.x + cos(k.a) * 1.2, my = k.y + sin(k.a) * 1.2; if (!k.bite && !k.sulk) { for (const f of w.foes) if (!f.z && f.in <= 0 && hypot(f.x - mx, f.y - my) < f.r + 0.6) { k.bite = f.boss ? 1.2 : 0.55; say('bite', { x: mx, y: my }); dmg(w, f, 5, k.a, 0, ctx); break; } if (hypot(m.x - mx, m.y - my) < 1.15 && hurt(w, k.x, k.y, 'shark', ctx)) k.sulk = 4; }
  }
  if (has(w, 'thing') && fight && (w.armT -= dt) <= 0) { w.armT = 3.4 / has(w, 'thing'); let t = m; const near = w.foes.filter((f) => !f.z && f.in <= 0); if (near.length && rng.chance(0.6)) t = rng.pick(near); const a = rng.range(0, TAU); w.arms.push({ id: w.id++, x: clamp(t.x - cos(a) * 3.4, -w.hw + 1, w.hw - 1), y: clamp(t.y - sin(a) * 3.4, -w.hh + 1, w.hh - 1), a: 0, t: 0, down: false }); const z = w.arms.at(-1); z.a = atan2(t.y - z.y, t.x - z.x); say('arm', { x: z.x, y: z.y }); }
  for (const z of w.arms) { z.t += dt; if (z.t > 1.05 && !z.down) { z.down = true; say('slap', { x: z.x + cos(z.a) * 3, y: z.y + sin(z.a) * 3, a: z.a }); const on = (o, r) => { const dx = o.x - z.x, dy = o.y - z.y, l = dx * cos(z.a) + dy * sin(z.a), q = abs(-dx * sin(z.a) + dy * cos(z.a)); return l > -0.5 && l < 6.8 + r && q < 0.65 + r; }; for (const f of [...w.foes]) if (!f.z && on(f, f.r * 0.7)) dmg(w, f, 5, z.a + (ctx.rng.chance(0.5) ? 1.5 : -1.5), 0, ctx); for (const d of [...w.ducks, ...w.ices]) if (on(d, 0.6)) { const s = -(d.x - z.x) * sin(z.a) + (d.y - z.y) * cos(z.a) > 0 ? 1 : -1; d.vx += -sin(z.a) * s * 9; d.vy += cos(z.a) * s * 9; } if (on(m, 0.45)) hurt(w, m.x - cos(z.a), m.y - sin(z.a), 'thing', ctx); } } w.arms = w.arms.filter((z) => z.t < 1.75);
  if (has(w, 'toaster')) { const o = w.toaster; o.x = clamp(o.x + sin(w.t * 0.31) * dt * 0.7, -w.hw + 1.5, w.hw - 1.5); o.y = clamp(o.y + cos(w.t * 0.23) * dt * 0.5, -w.hh + 1.5, w.hh - 1.5); }
}
function burst(w, b, ctx) { ctx.say('burst', { x: b.x, y: b.y, r: b.r }); b.dead = true; const f = b.has && w.foes.find((o) => o.id === b.has); if (f) { f.bub = 0; if (!f.z) pop(w, f, ctx.rng.range(0, TAU), 0, ctx); } blast(w, b.x, b.y, b.r + 1.3, { dmg: 2, push: 9, gen: 1 }, ctx); }

function foes(w, ctx) {
  const { dt, rng, say } = ctx, m = w.me, disco = has(w, 'disco'), pump = has(w, 'pump'), beat = disco ? (w.beat % 1 < 0.42 ? 2.7 : 0.06) : 1, tune = beat * (has(w, 'jelly') ? 0.86 : 1) * (1 + min(1.0, w.round * 0.045)), by = new Map(w.foes.map((f) => [f.id, f]));
  for (const f of w.foes) {
    f.hit = max(0, (f.hit ?? 0) - dt); f.t += dt;
    if (f.in > 0) { f.in -= dt; if (f.in <= 0) { f.in = 0; say('plop', { x: f.x, y: f.y, r: f.r, boss: !!f.boss }); if (f.boss) blast(w, f.x, f.y, 4, { dmg: 0, push: 12 }, ctx); } continue; }
    if (f.z) { zip(w, f, ctx); continue; }
    if (f.bub) { const b = w.bubbles.find((o) => o.id === f.bub); if (b) { f.x += (b.x - f.x) * 8 * dt; f.y += (b.y - f.y) * 8 * dt; f.vx = f.vy = 0; continue; } f.bub = 0; }
    if (pump && !f.boss) f.r = min(f.r0 * (1.7 + pump * 0.15), f.r + f.r0 * 0.11 * dt * pump);
    const K = KIND[f.kind], dx = m.x - f.x, dy = m.y - f.y, d = hypot(dx, dy) || 1, ang = atan2(dy, dx); let tx = dx / d, ty = dy / d, v = K.v * tune, grip = 3;
    if (f.boss) { v = 1.7 * tune; bossy(w, f, ctx, d, ang); if (f.rush > 0) { f.rush -= dt; if (f.rush > 0.6) { v = -0.6; } else { if (f.dash === undefined || f.dash === null) f.dash = ang; tx = cos(f.dash); ty = sin(f.dash); v = 14; grip = 7; } } else f.dash = null; }
    else if (f.kind === 'swan') { const l = by.get(f.lead); if (l && !l.z && !l.bub) { const lx = l.x - f.x, ly = l.y - f.y, q = hypot(lx, ly) || 1; tx = lx / q; ty = ly / q; v = q > 1.3 ? K.v * 1.25 * tune : 0.4; } else { const s = sin(f.t * 2.4 + f.id) * 0.85, x = tx; tx = tx * cos(s) - ty * sin(s); ty = x * sin(s) + ty * cos(s); } }
    else if (f.kind === 'flam') { const c = (f.t % 3.2); if (c > 2.1 && c < 2.7) { v = -0.5; if (!f.ready) { f.ready = 1; say('ready', { id: f.id, x: f.x, y: f.y }); } f.dash = ang; } else if (c >= 2.7) { tx = cos(f.dash ?? ang); ty = sin(f.dash ?? ang); v = 9.5 * min(1.3, tune + 0.2); grip = 8; } else f.ready = 0; }
    else if (f.kind === 'ball') { const q = hypot(f.vx, f.vy) || 1; tx = f.vx / q; ty = f.vy / q; v = K.v * tune; grip = 1.2; if (q < 0.3) { tx = cos(ang); ty = sin(ang); } }
    else if (f.kind === 'croc') { const turn = atan2(sin(ang - f.a), cos(ang - f.a)); f.a += clamp(turn, -1.5 * dt, 1.5 * dt); tx = cos(f.a); ty = sin(f.a); v = (abs(turn) < 0.35 && d < 9 ? 6.2 : K.v) * tune; grip = 2.5; }
    else if (f.kind === 'uni') { if (d < 6) { v *= -0.6; } if ((f.gun = (f.gun ?? 1.6) - dt) <= 0) { f.gun = 2.3; for (let i = -1; i <= 1; i++) star(w, f.x + cos(ang) * 1.1, f.y + sin(ang) * 1.1, ang + i * 0.24, 5.2); say('star', { x: f.x, y: f.y }); } }
    if (idle(w) && !f.boss && f.kind !== 'ball') { tx = dx / d; ty = dy / d; v = max(v, K.v * tune) * 1.7; grip = 5; }
    f.vx += (tx * v - f.vx) * min(1, grip * dt); f.vy += (ty * v - f.vy) * min(1, grip * dt); field(w, f, dt, f.boss ? 0.15 : 0.75); f.x += f.vx * dt; f.y += f.vy * dt; walls(w, f, min(f.r, 2.4), f.kind === 'ball' ? 1 : 0.6);
    if (f.kind !== 'croc') { const face = f.kind === 'ball' ? atan2(f.vy, f.vx) : f.rush > 0 || (f.kind === 'flam' && f.ready) ? f.dash ?? ang : ang; f.a += atan2(sin(face - f.a), cos(face - f.a)) * min(1, 7 * dt); }
    if (has(w, 'plug') && !f.boss && f.x * f.x + f.y * f.y < 0.7) { say('gulp', { x: 0, y: 0 }); pop(w, f, rng.range(0, TAU), 1, ctx); continue; }
    if (d < f.r * 0.86 + 0.62 && !m.sunk && m.dive <= 0) { hurt(w, f.x, f.y, f.boss ? 'boss' : f.kind, ctx); }
    for (let i = 0; i < has(w, 'sister') && i < 3; i++) { const p = sisterAt(w, i); if (d2(p, f) < (f.r + 0.8) ** 2 && !(f.bumped > w.t)) { f.bumped = w.t + 0.4; dmg(w, f, 2, atan2(f.y - p.y, f.x - p.x), 0, ctx); } }
    for (const k of w.ducks) if (!k.h && abs(k.x - f.x) < f.r + 0.4 && abs(k.y - f.y) < f.r + 0.4) apart(k, f, 0.38, f.r * 0.9, f.boss ? 1 : 0.8);
    for (const c of w.ices) if (!c.h) apart(c, f, c.r, f.r * 0.9, f.boss ? 0.9 : 0.35);
  }
  const L = w.foes; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.z || a.in > 0) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.z || b.in > 0 || abs(a.x - b.x) > 3.6 || abs(a.y - b.y) > 3.6) continue; apart(a, b, a.r * 0.92, b.r * 0.92, a.boss ? 0.05 : b.boss ? 0.95 : 0.5, 0.35); } }
  w.foes = w.foes.filter((f) => !f.gone);
}
function star(w, x, y, a, v) { if (w.stars.length < 90) w.stars.push({ id: w.id++, x, y, vx: cos(a) * v, vy: sin(a) * v, t: 0 }); }
function bossy(w, f, ctx, d, ang) {
  const { dt, rng, say } = ctx, half = f.hp < f.full * 0.5; f.act = (f.act ?? 2.2) - dt; if (f.act > 0 || f.rush > 0) return; f.turn = (f.turn ?? 0) + 1; f.act = half ? 2.1 : 2.9;
  if (f.kind === 'swan') { if (f.turn % 2) { let lead = 0; for (let i = 0; i < (half ? 7 : 5); i++) { const o = spawn(w, 'swan', f.x - cos(f.a) * 2.2, clamp(f.y - sin(f.a) * 2.2, -w.hh + 1, w.hh - 1), rng, { in: 0.25 + i * 0.2, lead }); lead = o.id; } say('lay', { x: f.x, y: f.y }); } else rush(f, say, ang); }
  else if (f.kind === 'flam') { rush(f, say, ang); f.act = half ? 0.9 : 1.6; }
  else if (f.kind === 'uni') { const n = half ? 16 : 12; for (let i = 0; i < n; i++) star(w, f.x, f.y, (i / n) * TAU + f.turn * 0.3, 4.6); say('star', { x: f.x, y: f.y }); f.act = half ? 1.1 : 1.6; if (f.turn % 4 === 0) rush(f, say, ang); }
  else { for (let i = -2; i <= 2; i++) star(w, f.x + cos(ang) * 2, f.y + sin(ang) * 2, ang + i * 0.22, 6); if (f.turn % 2) rush(f, say, ang); else { for (let i = 0; i < 2; i++) spawn(w, 'croc', f.x + (i ? 2 : -2), clamp(f.y - 2, -w.hh + 1, w.hh), rng, { in: 0.5 }); say('lay', { x: f.x, y: f.y }); } }
}
function rush(f, say, ang) { f.rush = 1.15; f.dash = null; say('ready', { id: f.id, x: f.x, y: f.y, boss: true }); }
/** Let go: a popped one tears about on its own air and goes through the others. */
function zip(w, f, ctx) {
  const { dt, say } = ctx, jelly = has(w, 'jelly'), v = (f.boss ? 15 : 17) * (jelly ? 1.25 : 1); f.z -= dt; f.age = (f.age ?? 0) + dt; f.a += f.curl * dt * min(1, f.age * 2.2); f.vx = cos(f.a) * v; f.vy = sin(f.a) * v; field(w, f, dt, 3); f.x += f.vx * dt; f.y += f.vy * dt; const vx = f.vx, vy = f.vy;
  if (walls(w, f, 0.5, 1)) { f.a = atan2(f.vy, f.vx); f.curl *= -1; say('boing', { x: f.x, y: f.y }); } else f.a = atan2(vy, vx);
  const r = f.boss ? 2.4 : f.r * 0.85; for (const o of w.foes) if (!o.z && o !== f && o.in <= 0 && d2(o, f) < (r + o.r) ** 2 && !(o.zipped === f.id && o.zipT > w.t)) { o.zipped = f.id; o.zipT = w.t + 0.35; dmg(w, o, f.boss ? 6 : 2, f.a, min(2, f.gen), ctx); }
  for (const k of w.ducks) if (!k.h && d2(k, f) < (r + 0.4) ** 2) { k.vx += vx * 0.25; k.vy += vy * 0.25; } for (const c of w.ices) if (!c.h && d2(c, f) < (r + c.r) ** 2) { c.vx += vx * 0.16; c.vy += vy * 0.16; c.va += 2; f.a += 2.6; }
  if (f.z <= 0) { f.gone = true; say('skin', { id: f.id, kind: f.kind, x: f.x, y: f.y, a: f.a, r: f.r0 }); }
}

function shots(w, ctx) {
  const { dt, say } = ctx, m = w.me;
  for (const s of w.shots) {
    s.life -= dt; if (s.seek && s.life > 0.1 && (s.id + ctx.tick) % 3 === 0) { let t = null, q = 30; for (const f of w.foes) if (!f.z && f.in <= 0 && !f.bub) { const d = d2(f, s); if (d < q && (f.x - s.x) * s.vx + (f.y - s.y) * s.vy > 0) { q = d; t = f; } } if (t) { const v = hypot(s.vx, s.vy), a = atan2(s.vy, s.vx), b = atan2(t.y - s.y, t.x - s.x), c = a + clamp(atan2(sin(b - a), cos(b - a)), -1, 1) * min(1, s.seek * 9.6 * dt); s.vx = cos(c) * v; s.vy = sin(c) * v; } }
    field(w, s, dt, s.spark ? 0.6 : 1.5); s.x += s.vx * dt; s.y += s.vy * dt; if (s.duck) s.duck -= dt;
    if (abs(s.x) > w.hw || abs(s.y) > w.hh) { if (s.walls > 0) { s.walls--; walls(w, s, 0.05, 1); } else { s.life = 0; if (s.own) say('stuck', { x: s.x, y: s.y, a: atan2(s.vy, s.vx), id: s.id }); continue; } }
    if (!s.spark) {
      for (const d of w.ducks) if (!d.h && !(s.duck > 0) && abs(d.x - s.x) < 0.5 && abs(d.y - s.y) < 0.5) { let t = null, q = 160; for (const f of w.foes) if (!f.z && f.in <= 0) { const o = d2(f, s); if (o < q) { q = o; t = f; } } const v = max(15, hypot(s.vx, s.vy)); const a = t ? atan2(t.y - s.y, t.x - s.x) : atan2(-s.vy, s.vx + 0.1); d.vx += s.vx * 0.12; d.vy += s.vy * 0.12; s.vx = cos(a) * v; s.vy = sin(a) * v; s.duck = 0.12; s.life = max(s.life, 0.6) - 0.03; if ((s.quacks = (s.quacks ?? 0) + 1) > 4) s.life = 0; say('quack', { x: d.x, y: d.y, id: d.id }); break; }
      for (const c of w.ices) if (!c.h && d2(c, s) < (c.r + s.r) ** 2) { c.vx += s.vx * 0.1 * s.dmg; c.vy += s.vy * 0.1 * s.dmg; c.va += ((s.x - c.x) * s.vy - (s.y - c.y) * s.vx) * 0.03; s.life = 0; say('tink', { x: s.x, y: s.y }); break; }
    }
    if (s.life <= 0) continue;
    for (const b of w.bubbles) if (!b.dead && b.t > 0.3 && d2(b, s) < b.r * b.r) { if (!s.spark || b.has) burst(w, b, ctx); s.life = s.hits-- > 0 ? s.life : 0; break; }
    for (const g of w.signs) if (s.own && d2(g, s) < (g.r + 0.3) ** 2) { choose(w, g, ctx); s.life = 0; break; }
    if (s.own) for (const k of w.sharks) if (!k.sulk && d2(k, s) < 1.3) { s.life = 0; k.vx += s.vx * 0.05; k.vy += s.vy * 0.05; say('thud', { x: s.x, y: s.y }); if ((k.hits += s.dmg) > 6) { k.hits = 0; k.sulk = 4; } break; }
    if (s.life > 0) for (const f of w.foes) if (!f.z && f.in <= 0.15 && f.id !== s.skip && f.id !== s.last && !f.bub && abs(f.x - s.x) < f.r + s.r && d2(f, s) < (f.r + s.r) ** 2) { s.last = f.id; dmg(w, f, s.dmg, atan2(s.vy, s.vx), s.gen, ctx); if (s.hits-- <= 0) s.life = 0; break; }
    if (s.spike && s.life > 0 && s.life < 0.4 && d2(m, s) < 0.6) { if (hurt(w, s.x, s.y, 'pine', ctx)) s.life = 0; }
  } w.shots = w.shots.filter((s) => s.life > 0);
  for (const s of w.stars) { s.t += dt; field(w, s, dt, 0.4); s.x += s.vx * dt; s.y += s.vy * dt; if (abs(s.x) > w.hw || abs(s.y) > w.hh || s.t > 7) s.t = 99; else if (w.ducks.some((d) => !d.h && d2(d, s) < 0.35) || w.ices.some((c) => !c.h && d2(c, s) < c.r * c.r)) { s.t = 99; say('tink', { x: s.x, y: s.y }); } else if (d2(s, m) < 0.72 && m.dive <= 0) { if (hurt(w, s.x, s.y, 'star', ctx)) s.t = 99; } }
  w.stars = w.stars.filter((s) => s.t < 90);
}

// Players made of code. They press the same actions a person does.
const dodge = (w, m, near) => { let fx = 0, fy = 0; const from = (o, r, k) => { const dx = m.x - o.x, dy = m.y - o.y, d = hypot(dx, dy) || 0.1; if (d < r) { const q = (k * (r - d)) / r / d; fx += dx * q; fy += dy * q; } return d; }; let close = 99;
  for (const f of w.foes) if (!f.z && !f.bub && f.in < 0.4) close = min(close, from(f, near + f.r, f.boss ? 3 : 1.4) - f.r); for (const s of w.stars) from(s, 2.4, 2); for (const u of w.uncles) if (u.s === 'aim' && u.t < 1.2) from(u, 4.2, 4); for (const k of w.sharks) if (!k.sulk) close = min(close, from(k, 4.5, 2.2) - 0.8); for (const z of w.arms) if (!z.down) for (const l of [1.5, 3.5, 5.5]) from({ x: z.x + cos(z.a) * l, y: z.y + sin(z.a) * l }, 2.2, 3);
  const ex = m.x / w.hw, ey = m.y / w.hh; fx -= ex * abs(ex) * 1.3; fy -= ey * abs(ey) * 1.3; if (w.heap.plug) from({ x: 0, y: 0 }, 3, 2); return { fx, fy, close }; };
export const bots = {
  able(w, me, { t }) {
    const m = w.me, out = { move: [0, 0] }; let { fx, fy, close } = dodge(w, m, 3.6);
    let g = null, q = 200; for (const i of w.items) { const d = d2(i, m); if (d < q) { q = d; g = i; } } if (g) { const d = Math.sqrt(q) || 1; fx += ((g.x - m.x) / d) * 0.9; fy += ((g.y - m.y) / d) * 0.9; }
    let target = null, best = 1e9; for (const f of w.foes) if (!f.z && !f.bub && f.in <= 0.1) { const d = d2(f, m) * (f.boss ? 1.6 : 1); if (d < best) { best = d; target = f; } }
    if (w.phase === 'choose' && w.signs.length && w.signs[0].t > 0.8) { target = w.signs[(w.round + (floor(w.id) % 2)) % 2]; const d = hypot(target.x - m.x, target.y - m.y); if (d > 7) { fx += (target.x - m.x) / d; fy += (target.y - m.y) / d; } }
    if (target) { const d = Math.sqrt(d2(target, m)), l = d / 17; out.aim = { x: target.x + (target.vx ?? 0) * l - m.x, y: target.y + (target.vy ?? 0) * l - m.y }; const k = hypot(out.aim.x, out.aim.y) || 1; out.aim.x /= k; out.aim.y /= k; out.fire = 1; }
    const len = hypot(fx, fy); if (len > 0.12) out.move = [fx / max(1, len), fy / max(1, len)]; if (close < 0.75 && !m.cool && Math.floor(t * 10) % 2) out.dive = 1; return out;
  },
  /** Plays well and never picks a direction: it only shoots straight up. */
  without(w, me, c) { return { ...bots.able(w, me, c), aim: { x: 0, y: -1 } }; },
  idle: () => ({}),
};
