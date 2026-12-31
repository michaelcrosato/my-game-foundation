// The rules: a week of weather on a table. Plain data in, plain data out.
import { KINDS, onLand } from './words.js';
export { bots } from './robots.js';

const { hypot, atan2, cos, sin, min, max, PI, floor, abs, sign } = Math, G = 26;
const clamp = (v, a, b) => max(a, min(b, v)), turn = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + clamp(d, -k, k); };
export const LAST = [16, 24, 28, 30, 32, 34, 0];                                      // seconds of each day; Sunday lasts as long as the Low does
const FOE = {                                                                         // hp, half its width, what it is worth
  sun: [2, 0.6, 1], frog: [1, 0.5, 1], cloud: [4, 0.95, 3], flake: [2, 0.65, 2], brolly: [1, 0.65, 1], shark: [5, 0.85, 4], rival: [14, 0.6, 9], saucer: [6, 1.05, 6], low: [240, 2.3, 60],
};
export const has = (w, k) => w.heap.includes(k);
const lots = (w) => 1 + 0.35 * w.more;                                                 // how much more often, once 'more' came

const startOf = (w) => ({ day: w.day, heap: [...w.heap], more: w.more, viewers: w.viewers, lows: w.lows, came: w.came.map((c) => [...c]), cont: 1 });
export function begin({ rng, options }) {
  const tall = !!options.tall, w = {
    hw: tall ? 7.4 : 13, hh: tall ? 11.6 : 8.1, id: 1, t: 0, day: 0, phase: 'dawn', clock: 2.6, heap: [], more: 0, deck: rng.shuffle([...KINDS]), offer: [], beat: 1,
    me: { x: 0, y: tall ? 3 : 2, vx: 0, vy: 0, ax: 0, ay: -1, hp: 5, safe: 0, dash: 0, rest: 0, dx: 0, dy: 0, cool: 0, n: 0, fling: 0, z: 0, fire: 0, run: 0 },
    foes: [], shots: [], bad: [], cows: [], marks: [], lanes: [], cars: [], twisters: [], balls: [], beams: [], waves: [], ice: [], steaks: [], trail: [], turn: 0,
    wind: { a: 0, k: 0, t: 0 }, flood: 0, viewers: 11, streak: 0, best: 0, warm: 0, popped: 0, lows: 0, hurts: 0, every: {}, fresh: [], came: [[]], why: '', over: 0,
  };
  // the strange ones come early: the first evening always has a frog or a cow on offer, and something else that moves in from outside
  const front = rng.pick(['frogs', 'cows', 'sharks']); w.deck = [front, ...w.deck.filter((k) => k !== front)];
  if (options.from) { const f = options.from; w.day = f.day; w.heap = [...f.heap]; w.more = f.more ?? 0; w.deck = w.deck.filter((k) => !f.heap.includes(k)); w.viewers = f.viewers; w.lows = f.lows ?? 0; w.came = f.came ? f.came.map((c) => [...c]) : Array.from({ length: f.day + 1 }, (_, d) => (d === 0 || d === 6 ? [] : d === 1 ? f.heap.slice(0, 1) : d === 2 ? f.heap.slice(1, 3) : f.heap.slice(d, d + 1))); w.fresh = [...(w.came[f.day] ?? [])]; w.cont = f.cont ? 1 : 0; }
  else if (options.again) { const k = w.deck.find((q) => q !== front && ['thunder', 'snow', 'wind', 'sport', 'saucers', 'twister'].includes(q)); w.heap = [k]; w.deck = w.deck.filter((q) => q !== k); w.fresh = [k]; w.came = [[k]]; }      // never the same first minute twice
  if (!w.day) { w.clock = 2.4; for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + 0.3; foe(w, 'sun', clamp(w.me.x + cos(a) * (tall ? 5.4 : 7.4), -w.hw + 1, w.hw - 1), clamp(w.me.y + sin(a) * 5, -w.hh + 1, w.hh - 1), { fall: 0.35 + i * 0.07 }); } }      // something to shoot at once, that can't hurt yet
  w.start = startOf(w);
  return w;
}

// ---- small things everybody uses ----
const near = (list, x, y, r, but = null) => { let best = null, d = r; for (const f of list) { if (f === but || f.fall > 0 || f.gone) continue; const q = hypot(f.x - x, f.y - y) - (f.r ?? 0) * 0.5; if (q < d) { d = q; best = f; } } return best; };
const spot = (w, rng, away = 5) => { let x = 0, y = 0; for (let i = 0; i < 12; i++) { x = rng.range(-w.hw + 1, w.hw - 1); y = rng.range(-w.hh + 1, w.hh - 1); if (hypot(x - w.me.x, y - w.me.y) > away) break; } return [x, y]; };
const due = (w, name, gap, dt) => { w.every[name] = (w.every[name] ?? gap * 0.35) - dt; if (w.every[name] > 0) return false; w.every[name] += gap; return true; };
export function foe(w, kind, x, y, more = {}) {
  const [hp, r] = FOE[kind], tough = w.day > 6 ? 1 + (w.day - 6) * 0.16 : 1;
  const f = { id: w.id++, kind, x, y, z: 0, vx: 0, vy: 0, vz: 0, r, hp: hp > 1 ? hp * tough : 1, full: hp * tough, t: 0, a: 0, fall: 0.75, cold: 0, ice: 0, hit: 0, air: 0, spin: 0, ...more }; w.foes.push(f); return f;
}
const cow = (w, x, y, z = 13, more = {}) => { const c = { id: w.id++, x, y, z, vx: 0, vy: 0, vz: 0, a: 0, spin: 0, hot: 0, ...more }; w.cows.push(c); if (w.cows.length > 7) { const old = w.cows.find((q) => q.z <= 0); if (old) old.gone = 1; } return c; };
const shot = (w, kind, x, y, a, v, more = {}) => { if (w.shots.length > 260) return null; const s = { id: w.id++, kind, x, y, vx: cos(a) * v, vy: sin(a) * v, t: 1.15, d: 1, r: 0.22, hop: 0, wall: 0, seen: [], arc: false, bend: 0, ...more }; w.shots.push(s); return s; };

function cheer(w, n, say, x, y) { const many = 1 + min(8, floor(w.streak / 10)), got = n * 40 * many * (1 + w.heap.length); w.viewers += got; return got; }
function harm(w, f, d, say, vx = 0, vy = 0, how = 'shot') {
  if (f.fall > 0 || f.gone) return; f.hp -= d; f.hit = 0.12; const heavy = f.kind === 'low' ? 0 : 1 / (0.6 + f.r); f.vx += vx * heavy; f.vy += vy * heavy;
  if (f.hp > 0) { say('hit', { x: f.x, y: f.y, z: f.z, what: f.kind, how }); return; }
  f.gone = 1; w.popped++; w.streak++; w.best = max(w.best, w.streak); w.warm = 4; const got = cheer(w, FOE[f.kind][2], say, f.x, f.y);
  say(f.ice > 0 ? 'shatter' : 'pop', { x: f.x, y: f.y, z: f.z, kind: f.kind, how, got, streak: w.streak, vx, vy });
  if (f.ice > 0) for (let i = 0; i < 6; i++) shot(w, 'shard', f.x, f.y, f.a + (i * PI) / 3, 15, { t: 0.28, d: 1, seen: [f.id] });
  if (w.streak % 25 === 0) { say('surge', { x: w.me.x, y: w.me.y, n: w.streak }); for (let i = 0; i < 20; i++) shot(w, 'drop', w.me.x, w.me.y, (i * PI) / 10, 15, { hop: has(w, 'frogs') ? 1 : 0, d: 2 }); }
  if (f.kind === 'low') { w.lows++; w.phase = 'after'; w.clock = 14; w.lull = 2.4; clear(w, say); w.offer = [{ kind: 'home', hp: 5 }, { kind: 'week', hp: 5 }]; place(w); say('lowdown', { x: f.x, y: f.y }); }
}
function hurt(w, say, why, x, y) {
  const m = w.me; if (m.safe > 0 || m.dash > 0 || m.fling > 0 || w.over || w.phase !== 'day') return false;
  m.hp--; w.why = why; m.safe = 1.7; w.hurts++; w.streak = 0; say('hurt', { x: m.x, y: m.y, why, hp: m.hp }); const a = atan2(m.y - y, m.x - x); m.vx = cos(a) * 11; m.vy = sin(a) * 11;
  for (const f of w.foes) { const d = hypot(f.x - m.x, f.y - m.y); if (d < 5 && f.kind !== 'low') { f.vx += ((f.x - m.x) / (d || 1)) * 13; f.vy += ((f.y - m.y) / (d || 1)) * 13; f.a = 0; f.t = -0.5; } } w.bad = w.bad.filter((b) => hypot(b.x - m.x, b.y - m.y) > 5);
  if (m.hp <= 0) w.over = 0.001; return true;
}
const thrown = (w, say, x, y, v = 14) => { const m = w.me; if (m.fling > 0 || m.dash > 0) return; const a = atan2(m.y - y, m.x - x); m.fling = 0.75; m.dx = cos(a) * v; m.dy = sin(a) * v; m.safe = max(m.safe, 1.1); say('fling', { x: m.x, y: m.y }); };
/** The end of a day: whatever is loose goes off in a row of pops. */
function clear(w, say) {
  for (const f of w.foes) if (!f.gone) { f.gone = 1; if (f.fall <= 0.2 && f.kind !== 'low') { say('pop', { x: f.x, y: f.y, z: f.z, kind: f.kind, how: 'evening', got: 0, streak: 0, vx: 0, vy: 0, late: hypot(f.x, f.y) * 0.04 }); } }
  w.foes = []; w.bad = []; w.marks = []; w.lanes = []; w.beams = w.beams.filter((b) => b.mine); w.twisters = [];
}
const place = (w) => { const tall = w.hh > w.hw; w.offer.forEach((o, i) => { const s = i ? 1 : -1; o.id = w.id++; o.x = s * w.hw * (tall ? 0.48 : 0.42); o.y = -w.hh * (tall ? 0.3 : 0.28); o.full = o.hp; o.hit = 0; }); };

function evening(w, rng, say) {
  clear(w, say); w.me.hp = min(5, w.me.hp + 1); say('eve', { day: w.day, kind: 'evening' });
  if (w.day % 7 === 5) { w.phase = 'eve'; w.offer = []; w.clock = 3.4; return; }
  w.phase = 'eve'; w.clock = 14; const two = w.deck.slice(0, 2); while (two.length < 2) two.push('more');
  if (two[0] === two[1]) two.pop(); w.offer = two.map((kind) => ({ kind, hp: 5 })); w.lull = 0.9; place(w);
}
function morning(w, say, kinds) {
  w.day++; w.fresh = kinds; w.came.push([...kinds]); for (const k of kinds) { if (k === 'more') w.more++; else { w.heap.push(k); w.deck = w.deck.filter((q) => q !== k); } }
  w.offer = []; w.phase = 'dawn'; w.clock = 2.3; w.came1 = 0; w.every = {}; w.start = startOf(w); say('dawn', { day: w.day, kind: kinds[0] ?? 'low' });
}

// ---- one step ----
export function step(w, { seats: [seat], n, dt, rng, say, end }) {
  w.t += dt; const m = w.me;
  if (w.over) { w.over += dt; m.fire = 0; if (w.over > 1.5) end({ won: false, score: w.viewers, day: w.day, heap: [...w.heap], best: w.best, popped: w.popped, from: w.start, why: w.why, came: w.came }); }
  else you(w, seat, n, dt, rng, say);
  if (w.warm > 0 && (w.warm -= dt) <= 0) w.streak = 0;
  days(w, rng, dt, say, end);
  sky(w, rng, dt, say); shots(w, rng, dt, say); foes(w, rng, dt, say); loose(w, rng, dt, say);
  for (const k of ['foes', 'shots', 'bad', 'cows', 'marks', 'lanes', 'cars', 'beams', 'waves', 'ice', 'steaks']) if (w[k].some((o) => o.gone)) w[k] = w[k].filter((o) => !o.gone);
}

function days(w, rng, dt, say, end) {
  if (w.over) return; if (w.lull > 0) w.lull -= dt; w.clock -= dt;
  if (w.phase === 'dawn' && w.day && !w.came1 && w.clock < 1.25) { w.came1 = 1; for (const k of w.day % 7 === 6 ? [] : w.fresh) arrive(w, k, rng, say); }
  if (w.phase === 'dawn' && w.clock <= 0) { w.phase = 'day'; w.clock = LAST[w.day % 7] + (w.day > 6 ? 4 : 0); if (w.day % 7 === 6) { foe(w, 'low', 0, -w.hh * 0.45, { fall: 1.4, hp: 170 + 42 * w.heap.length + 200 * w.lows, full: 170 + 42 * w.heap.length + 200 * w.lows }); say('low', { x: 0, y: -w.hh * 0.45 }); } }
  else if (w.phase === 'day' && w.day % 7 !== 6 && w.clock <= 0) evening(w, rng, say);
  else if (w.phase === 'eve' || w.phase === 'after') {
    let took = w.offer.find((o) => o.hp <= 0) ?? null; for (const o of w.offer) o.hit = max(0, o.hit - dt);
    if (!took && w.clock <= 0) took = w.offer[0] ?? { kind: null };
    if (!took) return; if (took.kind === 'home') { if (!w.done) { w.done = 1; w.offer = []; say('home', {}); end({ won: true, score: w.viewers, day: w.day, heap: [...w.heap], best: w.best, popped: w.popped, came: w.came }); } return; }
    const both = w.phase === 'eve' && w.day % 7 === 1 && w.offer.length > 1; if (took.kind) say('chosen', { x: took.x, y: took.y, kind: took.kind, both });
    morning(w, say, took.kind === null || took.kind === 'week' ? [] : both ? w.offer.map((o) => o.kind) : [took.kind]);
  }
}

function you(w, seat, n, dt, rng, say) {
  const m = w.me, go = seat.stick('move'), aim = seat.aim('aim', m.x, m.y), slick = w.ice.some((i) => hypot(i.x - m.x, i.y - m.y) < i.r) ? 1.7 : 13;
  m.safe = max(0, m.safe - dt); m.rest = max(0, m.rest - dt); m.cool -= dt;
  if (m.fling > 0) { m.fling -= dt; m.x += m.dx * dt; m.y += m.dy * dt; m.dx *= 0.985; m.dy *= 0.985; m.z = sin(clamp(m.fling / 0.75, 0, 1) * PI) * 2.6; if (m.fling <= 0) { m.z = 0; m.vx = m.dx * 0.4; m.vy = m.dy * 0.4; say('land', { x: m.x, y: m.y, kind: 'you' }); } }
  else if (m.dash > 0) {
    m.dash -= dt; m.x += m.dx * dt; m.y += m.dy * dt; if (m.dash <= 0) { m.vx = m.dx * 0.35; m.vy = m.dy * 0.35; }
    for (const f of w.foes) if (!(f.fall > 0) && f.bump !== m.n + 1e6 && hypot(f.x - m.x, f.y - m.y) < f.r + 1) { f.bump = m.n + 1e6; harm(w, f, 2, say, m.dx * 0.7, m.dy * 0.7, 'dash'); }
    w.bad = w.bad.filter((b) => hypot(b.x - m.x, b.y - m.y) > 1.5);
  } else {
    m.vx += (go.x * n.speed - m.vx) * min(1, dt * slick); m.vy += (go.y * n.speed - m.vy) * min(1, dt * slick); m.x += m.vx * dt; m.y += m.vy * dt;
    if (seat.pressed('dash') && m.rest <= 0) { const l = go.len > 0.2 ? go : { x: m.ax, y: m.ay }, k = hypot(l.x, l.y) || 1; m.dash = 0.2; m.rest = n.rest; m.dx = (l.x / k) * n.dash; m.dy = (l.y / k) * n.dash; m.safe = max(m.safe, 0.32); m.n++; say('dash', { x: m.x, y: m.y, a: atan2(m.dy, m.dx) }); }
  }
  m.run += hypot(m.vx, m.vy) * dt; m.x = clamp(m.x, -w.hw + 0.5, w.hw - 0.5); m.y = clamp(m.y, -w.hh + 0.5, w.hh - 0.5);
  let fire = seat.down('fire'); if (aim) { m.ax = aim.x; m.ay = aim.y; if (seat.device !== 'keys' && aim.len > 0.25) fire = true; }
  if (seat.auto('fire') && !(aim && aim.len > 0.25)) { const o = w.offer.length && !(w.lull > 0) ? null : near(w.foes, m.x, m.y, 8.5); fire = !!o; if (o) { const a = turn(atan2(m.ay, m.ax), atan2(o.y - m.y, o.x - m.x), dt * 14); m.ax = cos(a); m.ay = sin(a); } }
  m.fire = fire ? 1 : 0;
  if (w.t * 60 % 3 < 1) { w.trail.push([m.x, m.y, m.ax, m.ay]); if (w.trail.length > 20) w.trail.shift(); }
  if (!fire || m.cool > 0) return; m.cool = max(0.02, m.cool + 1 / n.fire); volley(w, m.x, m.y, atan2(m.ay, m.ax), rng, say, 1);
  if (has(w, 'rival') && w.trail.length > 12) { const [x, y, ax, ay] = w.trail[0]; if (hypot(x - m.x, y - m.y) > 0.8) volley(w, x, y, atan2(ay, ax), rng, say, 0); }
}
const LOOKS = { frogs: 'frog', thunder: 'spark', snow: 'snow', saucers: 'ring', sport: 'ball' };
function volley(w, x, y, a, rng, say, mine) {
  const m = w.me; if (mine) m.n++; const looks = ['drop', ...w.heap.map((k) => LOOKS[k]).filter(Boolean)], kind = looks[m.n % looks.length];
  const more = () => ({ hop: has(w, 'frogs') ? 2 : 0, arc: has(w, 'thunder'), wall: has(w, 'sport') ? 3 : 0, bend: has(w, 'saucers') ? 5.5 : 0, cold: has(w, 'snow') ? 1 : 0, d: mine ? 1 : 0.6 });
  const px = x + cos(a) * 0.95, py = y + sin(a) * 0.95, b = a + rng.range(-0.035, 0.035); shot(w, kind, px, py, b, 18, more());
  if (has(w, 'wind')) for (const s of [-1, 1]) shot(w, kind, px, py, b + s * 0.2, 17, { ...more(), d: 0.6 });
  if (mine && has(w, 'cows') && m.n % 10 === 0) { shot(w, 'cow', px, py, a, 12, { d: 6, r: 0.8, t: 2.2, wall: has(w, 'sport') ? 2 : 0 }); m.vx -= cos(a) * 7; m.vy -= sin(a) * 7; say('moo', { x, y }); }
  if (mine) say('shoot', { x: px, y: py, a, what: kind });
}

/** What the umbrella does by itself, and what comes from outside. */
function sky(w, rng, dt, say) {
  const m = w.me, busy = w.phase === 'day' && !w.over, k = lots(w), live = busy || w.offer.length > 0;
  w.flood += ((has(w, 'sharks') ? 0.62 + 0.38 * sin(w.t * 0.5) : 0) - w.flood) * min(1, dt * 0.5);
  if (has(w, 'wind')) { if ((w.wind.t -= dt) <= 0) { w.wind.t = 7; w.wind.a = rng.pick([0, PI, PI / 2, -PI / 2]) + rng.range(-0.4, 0.4); say('gust', { a: w.wind.a }); } w.wind.k += (1 - w.wind.k) * dt; if (!m.fling && !m.dash && busy) { m.x = clamp(m.x + cos(w.wind.a) * 1.1 * dt, -w.hw + 0.5, w.hw - 0.5); m.y = clamp(m.y + sin(w.wind.a) * 1.1 * dt, -w.hh + 0.5, w.hh - 0.5); } }
  if (has(w, 'twister')) { w.turn += dt * 5; for (let i = 0; i < 3; i++) { const x = m.x + cos(w.turn + i * 2.094) * 2.1, y = m.y + sin(w.turn + i * 2.094) * 2.1; for (const f of w.foes) if (!(f.fall > 0) && !(f.orb > w.t) && hypot(f.x - x, f.y - y) < f.r + 0.4) { f.orb = w.t + 0.3; harm(w, f, 1, say, cos(w.turn + i * 2.094) * 5, sin(w.turn + i * 2.094) * 5, 'orbit'); } } }
  if (live && m.fire) {
    if (has(w, 'rainbow') && due(w, 'mybeam', 3.4 / k, dt)) { w.beams.push({ id: w.id++, x: m.x, y: m.y, a: atan2(m.ay, m.ax), warn: 0, t: 0.55, mine: 1, w: 0.75 }); say('beam', { x: m.x, y: m.y, mine: 1 }); }
    if (has(w, 'sharks') && due(w, 'mywave', 2.5 / k, dt)) { w.waves.push({ id: w.id++, x: m.x, y: m.y, a: atan2(m.ay, m.ax), r: 0.8, seen: [] }); say('surf', { x: m.x, y: m.y }); }
    if (has(w, 'traffic') && due(w, 'mycars', 1.4 / k, dt)) for (const s of [-1, 1]) shot(w, 'car', m.x, m.y, atan2(m.ay, m.ax) + s * 1.1, 9, { d: 3, r: 0.35, t: 2.6, bend: 7, boom: 1 });
  }
  for (const v of w.waves) { v.r += 11 * dt; if (v.r > 9) v.gone = 1; for (const f of w.foes) { if (f.fall > 0 || v.seen.includes(f.id)) continue; const d = hypot(f.x - v.x, f.y - v.y); if (d < v.r && abs(turn(0, atan2(f.y - v.y, f.x - v.x) - v.a, 9)) < 0.75) { v.seen.push(f.id); harm(w, f, 2, say, cos(v.a) * 14, sin(v.a) * 14, 'wave'); } } for (const c of w.cows) if (!v.seen.includes(c.id) && hypot(c.x - v.x, c.y - v.y) < v.r && abs(turn(0, atan2(c.y - v.y, c.x - v.x) - v.a, 9)) < 0.75) { v.seen.push(c.id); c.vx += cos(v.a) * 9; c.vy += sin(v.a) * 9; } }
  for (const b of w.beams) {
    if (b.warn > 0) { b.warn -= dt; if (b.warn <= 0) say('beam', { x: b.x, y: b.y }); continue; } b.t -= dt; if (b.t <= 0) { b.gone = 1; continue; } if (b.mine) { b.x = m.x; b.y = m.y; b.a = turn(b.a, atan2(m.ay, m.ax), dt * 5); } else { b.x += cos(b.a + PI / 2) * b.v * dt; b.y += sin(b.a + PI / 2) * b.v * dt; }
    const off = (o) => { const dx = o.x - b.x, dy = o.y - b.y, al = dx * cos(b.a) + dy * sin(b.a); return b.mine && al < 0 ? 99 : abs(-dx * sin(b.a) + dy * cos(b.a)); };
    for (const f of w.foes) if (!(f.fall > 0) && !(f.lit > w.t) && off(f) < f.r + b.w) { f.lit = w.t + 0.12; harm(w, f, b.mine ? 2 : 3, say, 0, 0, 'rainbow'); }
    for (const c of w.cows) if (c.z <= 0 && off(c) < 0.8 + b.w) cook(w, c, say, dt * 3); if (!b.mine && off(m) < 0.3 + b.w) hurt(w, say, 'a rainbow', b.x, b.y);
  }
  if (!busy) return;
  // foes, in handfuls, on a beat that quickens
  const day = w.day, boss = day % 7 === 6, cap = min(90, 16 + day * 11), pace = max(0.3, 0.86 - day * 0.11) / k * (boss ? 1.9 : 1);
  if (!boss && due(w, 'rush', max(5, 8.5 - day * 0.7), dt)) { rush(w, rng, say); if (day > 2) rush(w, rng, say); }
  if ((w.beat -= dt) <= 0) {
    w.beat = pace; if (w.foes.length < cap) {
      const list = [['sun', w.heap.length > 2 ? 2 : 3]]; for (const [h, f, c] of [['frogs', 'frog', 2.6], ['thunder', 'cloud', w.foes.filter((q) => q.kind === 'cloud').length < 3 ? 1.6 : 0], ['snow', 'flake', 1.7], ['wind', 'brolly', 2.2], ['sharks', 'shark', w.foes.filter((q) => q.kind === 'shark').length < 4 ? 1.4 : 0], ['saucers', 'saucer', w.foes.filter((q) => q.kind === 'saucer').length < 2 ? 1.3 : 0]]) if (has(w, h) && c) list.push([f, w.fresh.includes(h) ? c * 1.8 : c]);
      const kind = rng.weighted(list), [x, y] = spot(w, rng);
      if (kind === 'frog') for (let i = 0; i < 3; i++) foe(w, 'frog', clamp(x + rng.range(-1.6, 1.6), -w.hw + 0.6, w.hw - 0.6), clamp(y + rng.range(-1.6, 1.6), -w.hh + 0.6, w.hh - 0.6), { fall: 0.7 + i * 0.16, wait: rng.range(0.2, 0.7) });
      else if (kind === 'sun') for (let i = 0; i < 2 + min(3, floor(day / 2)); i++) foe(w, 'sun', clamp(x + rng.range(-2, 2), -w.hw + 0.7, w.hw - 0.7), clamp(y + rng.range(-2, 2), -w.hh + 0.7, w.hh - 0.7), { fall: 0.75 + i * 0.12 });
      else if (kind === 'brolly') { const a = w.wind.a, c = cos(a), s = sin(a), wide = rng.range(-1, 1), e = abs(c) > abs(s) ? [-sign(c) * (w.hw + 1.8), wide * w.hh * 0.9] : [wide * w.hw * 0.9, -sign(s) * (w.hh + 1.8)]; for (let i = 0; i < 2; i++) foe(w, 'brolly', e[0] - c * i * 1.6, e[1] - s * i * 1.6 + i * 1.2, { fall: 0, a: rng.range(0, 6) }); }
      else if (kind === 'shark') { const a = rng.range(0, 2 * PI); foe(w, 'shark', cos(a) * w.hw * 0.95, sin(a) * w.hh * 0.95, { fall: 0, a: a + PI / 2, up: 0, way: rng.chance(0.5) ? 1 : -1 }); }
      else foe(w, kind, x, y, { a: rng.range(0, 2 * PI), wait: rng.range(1, 2.4) });
    }
  }
  if (has(w, 'cows') && due(w, 'cow', 4.2 / k, dt)) { const [x, y] = rng.chance(0.4) ? [m.x + m.vx * 0.5, m.y + m.vy * 0.5] : spot(w, rng, 2); drop(w, 'cow', clamp(x, -w.hw + 1, w.hw - 1), clamp(y, -w.hh + 1, w.hh - 1)); }
  if (has(w, 'twister')) while (w.twisters.length < 1 + min(2, w.more)) { const [x, y] = spot(w, rng, 6); w.twisters.push({ id: w.id++, x, y, tx: 0, ty: 0, t: 0, up: 0 }); say('twist', { x, y }); }
  if (has(w, 'rainbow') && due(w, 'rainbow', 6 / k, dt)) { const a = rng.range(0, PI), v = rng.pick([-3, 3]); w.beams.push({ id: w.id++, x: m.x - cos(a + PI / 2) * v * 0.7 + rng.range(-1, 1), y: m.y - sin(a + PI / 2) * v * 0.7 + rng.range(-1, 1), a, v, warn: 1.15, t: 1.1, w: 0.7 }); say('warn', { x: m.x, y: m.y, kind: 'rainbow' }); }
  if (has(w, 'traffic') && due(w, 'lane', 5.5 / k, dt)) { const along = w.hw > w.hh ? rng.chance(0.65) : rng.chance(0.35); w.lanes.push({ id: w.id++, along, at: along ? clamp(m.y + rng.range(-2, 2), -w.hh + 1, w.hh - 1) : clamp(m.x + rng.range(-2, 2), -w.hw + 1, w.hw - 1), dir: rng.pick([-1, 1]), warn: 1.1, left: 5, t: 0 }); say('horn', { x: m.x, y: m.y, kind: 'traffic' }); }
  if (has(w, 'sport')) while (w.balls.length < 1 + min(2, w.more)) { const [x, y] = spot(w, rng, 5); w.balls.push({ id: w.id++, x, y, z: 14, vz: 0, vx: 0, vy: 0, r: 1.25 }); say('whistle', { x, y }); }
  if (has(w, 'rival') && w.foes.filter((f) => f.kind === 'rival').length < 1 + w.more && due(w, 'rival', 9 / k, dt)) { const [x, y] = spot(w, rng, 6); foe(w, 'rival', x, y, { fall: 1, wait: 1.2, way: rng.pick([-1, 1]) }); }
}
/** What is new makes an entrance while its name is still up. Until the day begins none of it can hurt. */
function arrive(w, kind, rng, say) {
  const some = (n, f, more = () => ({})) => { for (let i = 0; i < n; i++) { const [x, y] = spot(w, rng, 4.5); foe(w, f, x, y, { fall: 0.6 + i * 0.1, wait: 0.6 + i * 0.25, a: rng.range(0, 6), ...more(i) }); } };
  if (kind === 'frogs') some(9, 'frog'); else if (kind === 'snow') some(5, 'flake'); else if (kind === 'thunder') some(3, 'cloud'); else if (kind === 'saucers') some(2, 'saucer'); else if (kind === 'rival') some(1, 'rival', () => ({ way: 1 })); else if (kind === 'sharks') for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; foe(w, 'shark', cos(a) * w.hw * 0.95, sin(a) * w.hh * 0.95, { fall: 0, a: a + PI / 2, up: 0, way: 1, wait: 1 + i * 0.7 }); }
  else if (kind === 'cows') for (let i = 0; i < 4; i++) { const [x, y] = spot(w, rng, 2.5); drop(w, 'cow', clamp(x, -w.hw + 1.2, w.hw - 1.2), clamp(y, -w.hh + 1.2, w.hh - 1.2), 0.8 + i * 0.22); } else if (kind === 'wind') { w.wind.a = rng.pick([0, PI]); w.wind.t = 8; w.wind.k = 0.6; const s = cos(w.wind.a) > 0 ? -1 : 1; for (let i = 0; i < 7; i++) foe(w, 'brolly', s * (w.hw + 1.5 + (i % 3) * 1.2), (i / 6 - 0.5) * 1.7 * w.hh, { fall: 0, a: i }); say('gust', { a: w.wind.a }); }
  else if (kind === 'twister') { const [x, y] = spot(w, rng, 6); w.twisters.push({ id: w.id++, x, y, tx: 0, ty: 0, t: 0, up: 0 }); say('twist', { x, y }); } else if (kind === 'sport') { const [x, y] = spot(w, rng, 5); w.balls.push({ id: w.id++, x, y, z: 13, vz: 0, vx: 0, vy: 0, r: 1.25 }); say('whistle', { x, y }); }
  else if (kind === 'traffic') for (const d of [-1, 1]) { w.lanes.push({ id: w.id++, along: w.hw > w.hh, at: d * 3.4, dir: d, warn: 0.7, left: 6, t: 0 }); say('horn', { x: d * 5, y: 0, kind: 'traffic' }); } else if (kind === 'rainbow') { w.beams.push({ id: w.id++, x: -w.hw * 0.6, y: 0, a: 1.2, v: -8, warn: 0.6, t: 1.6, w: 1 }); say('warn', { x: 0, y: 0, kind: 'rainbow' }); }
}
/** Now and then they come in step: a ring round you, or a row along one side. */
function rush(w, rng, say) {
  const m = w.me, list = [['sun', 2], ...[['frogs', 'frog'], ['snow', 'flake']].filter(([h]) => has(w, h)).map(([, f]) => [f, 2])], kind = rng.weighted(list), n = 8 + min(12, w.day * 2), ring = rng.chance(0.55); say('rush', { kind, x: m.x, y: m.y });
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, x = ring ? m.x + cos(a) * 6.2 : (i / (n - 1) - 0.5) * 2 * (w.hw - 1), y = ring ? m.y + sin(a) * 6.2 : -sign(m.y || 1) * (w.hh - 1.2); if (abs(x) < w.hw - 0.5 && abs(y) < w.hh - 0.5) foe(w, kind, x, y, { fall: 0.95 + (ring ? 0 : i * 0.05), wait: 0.4 + (i % 3) * 0.15 }); }
}
const drop = (w, kind, x, y, t = 0.95) => { w.marks.push({ id: w.id++, kind, x, y, t, r: kind === 'bolt' ? 1.25 : 1.15 }); if (kind === 'cow') cow(w, x, y, 0.5 * G * t * t); };
function cook(w, c, say, k = 1) { if (c.gone) return; c.hot += k; if (c.hot >= 1) { c.gone = 1; if (w.t < (w.grill ?? 0)) { w.viewers += 1000 * w.heap.length; say('char', { x: c.x, y: c.y }); return; } w.grill = w.t + 14; w.steaks.push({ id: w.id++, x: c.x, y: c.y, t: 12 }); say('cook', { x: c.x, y: c.y, kind: 'steak' }); } }

function shots(w, rng, dt, say) {
  const gust = w.wind.k * 5; for (const s of w.shots) {
    s.t -= dt; if (s.t <= 0) { s.gone = 1; if (s.boom) burst(w, s, say); continue; }
    if (s.bend) { const f = near(w.foes, s.x, s.y, s.boom ? 14 : 4.5); if (f && !s.seen.includes(f.id)) { const v = hypot(s.vx, s.vy), a = turn(atan2(s.vy, s.vx), atan2(f.y - s.y, f.x - s.x), s.bend * dt); s.vx = cos(a) * v; s.vy = sin(a) * v; } }
    if (gust && s.kind !== 'car') { s.vx += cos(w.wind.a) * gust * dt; s.vy += sin(w.wind.a) * gust * dt; } s.x += s.vx * dt; s.y += s.vy * dt;
    if (abs(s.x) > w.hw || abs(s.y) > w.hh) { if (s.wall > 0) { s.wall--; if (abs(s.x) > w.hw) s.vx = -sign(s.x) * abs(s.vx); else s.vy = -sign(s.y) * abs(s.vy); s.r = min(0.9, s.r * 1.35); s.d += 0.7; s.t = max(s.t, 0.9); s.seen = []; say('boing', { x: s.x, y: s.y }); } else { s.gone = 1; if (s.boom) burst(w, s, say); else say('fizz', { x: s.x, y: s.y }); continue; } }
    for (const o of w.offer) if (!(w.lull > 0) && hypot(o.x - s.x, o.y - s.y) < 1.5 + s.r && o.hp > 0) { o.hp -= 1; o.hit = 0.15; s.gone = 1; say('knock', { x: o.x, y: o.y, kind: o.kind, left: o.hp }); break; } if (s.gone) continue;
    for (const f of w.foes) {
      if (f.fall > 0 || f.gone || f.air > 0.4 || (f.kind === 'shark' && f.up < 0.3) || hypot(f.x - s.x, f.y - s.y) > f.r + s.r || s.seen.includes(f.id)) continue; const v = hypot(s.vx, s.vy); if (s.boom) { s.gone = 1; burst(w, s, say); break; }
      if (s.cold && f.kind !== 'low') { f.cold += 0.36 * s.d; if (f.cold >= 1 && !(f.ice > 0)) { f.ice = 1.9; f.cold = 0; say('freeze', { x: f.x, y: f.y, what: f.kind }); } }
      harm(w, f, s.d, say, (s.vx / v) * 4 * s.d, (s.vy / v) * 4 * s.d); s.seen.push(f.id);
      if (s.arc) { s.arc = false; let from = f; for (let i = 0; i < 2; i++) { let g = null, d = 3.8; for (const q of w.foes) { if (q === f || q === from || q.fall > 0 || q.gone || s.seen.includes(q.id)) continue; const e = hypot(q.x - from.x, q.y - from.y); if (e < d) { d = e; g = q; } } if (!g) break; say('arc', { x: from.x, y: from.y, tx: g.x, ty: g.y }); s.seen.push(g.id); harm(w, g, 0.7, say, 0, 0, 'spark'); from = g; } }
      if (s.kind === 'cow') break; if (s.hop > 0) { let g = null, d = 6; for (const q of w.foes) { if (q.fall > 0 || q.gone || s.seen.includes(q.id)) continue; const e = hypot(q.x - s.x, q.y - s.y); if (e < d) { d = e; g = q; } } if (g) { s.hop--; s.t = max(s.t, 0.6); const a = atan2(g.y - s.y, g.x - s.x); s.vx = cos(a) * v; s.vy = sin(a) * v; say('hop', { x: s.x, y: s.y }); break; } }
      s.gone = 1; break;
    } if (s.gone) continue;
    if (s.kind !== 'cow') for (const c of w.cows) if (c.z < 1 && hypot(c.x - s.x, c.y - s.y) < 0.95 + s.r) { const v = hypot(s.vx, s.vy); c.vx += (s.vx / v) * 2.4 * s.d; c.vy += (s.vy / v) * 2.4 * s.d; if (s.arc) cook(w, c, say, 0.09); s.gone = 1; say('pat', { x: s.x, y: s.y }); break; } if (s.gone) continue;
    for (const b of w.balls) if (b.z < 1 && hypot(b.x - s.x, b.y - s.y) < b.r + s.r) { const v = hypot(s.vx, s.vy); b.vx += (s.vx / v) * 1.5 * s.d; b.vy += (s.vy / v) * 1.5 * s.d; s.gone = 1; say('pat', { x: s.x, y: s.y }); break; } if (s.gone) continue;
    for (const c of w.cars) if (hypot(c.x - s.x, c.y - s.y) < 0.8 + s.r) { c.hp -= s.d; s.gone = 1; say('clank', { x: s.x, y: s.y }); if (c.hp <= 0) wreck(w, c, say); break; }
  }
  for (const b of w.bad) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t <= 0 || abs(b.x) > w.hw + 0.5 || abs(b.y) > w.hh + 0.5) b.gone = 1; else if (hypot(b.x - w.me.x, b.y - w.me.y) < 0.62) { b.gone = 1; hurt(w, say, 'Channel 9', b.x, b.y); } }
}
function burst(w, s, say) { say('boom', { x: s.x, y: s.y }); for (const f of w.foes) if (!(f.fall > 0) && hypot(f.x - s.x, f.y - s.y) < 1.7 + f.r) harm(w, f, s.d, say, (f.x - s.x) * 4, (f.y - s.y) * 4, 'boom'); }
function wreck(w, c, say) { if (c.gone) return; c.gone = 1; w.viewers += 200 * (1 + w.heap.length); say('crash', { x: c.x, y: c.y, kind: 'car' }); for (const f of w.foes) if (!(f.fall > 0) && hypot(f.x - c.x, f.y - c.y) < 2.4 + f.r) harm(w, f, 4, say, (f.x - c.x) * 5, (f.y - c.y) * 5, 'boom'); for (const q of w.cows) if (q.z <= 0 && hypot(q.x - c.x, q.y - c.y) < 2.4) { q.vx += (q.x - c.x) * 4; q.vy += (q.y - c.y) * 4; q.vz = 9; q.z = 0.05; } }

function foes(w, rng, dt, say) {
  const m = w.me, day = w.day, quick = 1 + min(1.1, day * 0.095), at = w.phase === 'day';
  for (const f of w.foes) {
    f.hit = max(0, f.hit - dt); f.t += dt; if (f.fall > 0) { f.fall -= dt; f.z = max(0, 0.5 * 40 * f.fall * f.fall); if (f.fall <= 0) { f.z = 0; say('land', { x: f.x, y: f.y, kind: f.kind }); } continue; }
    if (f.air > 0) { f.air -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z = max(0, f.z + f.vz * dt); f.vz -= G * dt; f.spin += dt * 14; if (f.z <= 0 && f.vz < 0) { f.air = 0; f.vx *= 0.3; f.vy *= 0.3; f.x = clamp(f.x, -w.hw + 0.5, w.hw - 0.5); f.y = clamp(f.y, -w.hh + 0.5, w.hh - 0.5); harm(w, f, 2, say, 0, 0, 'fall'); } continue; }
    if (f.ice > 0) { f.ice -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt; f.vy *= 1 - dt; edge(w, f); continue; } f.cold = max(0, f.cold - dt * 0.12);
    const dx = m.x - f.x, dy = m.y - f.y, d = hypot(dx, dy) || 1, slow = 1 - min(0.6, f.cold * 0.7), push = min(1, dt * 5); let wx = 0, wy = 0, rub = 1, sting = true;
    if (f.kind === 'sun') { const v = (f.t < 0 ? -0.5 : w.phase === 'dawn' ? 0.7 : 2.8) * quick, a = sin(f.t * 2 + f.id) * 0.5; wx = ((dx / d) * cos(a) - (dy / d) * sin(a)) * v; wy = ((dy / d) * cos(a) + (dx / d) * sin(a)) * v; f.a += dt * 3; }
    else if (f.kind === 'frog') { f.wait -= dt; if (f.leap > 0) { f.leap -= dt; const k = 1 - f.leap / 0.42; f.z = sin(clamp(k, 0, 1) * PI) * 1.3; wx = f.lx; wy = f.ly; rub = 9; if (f.leap <= 0) { f.z = 0; f.wait = rng.range(0.25, 0.85) / quick; say('plop', { x: f.x, y: f.y }); } } else if (f.wait <= 0 && f.t > 0) { const a = atan2(dy, dx) + rng.range(-0.55, 0.55); f.leap = 0.42; f.lx = cos(a) * 7.4; f.ly = sin(a) * 7.4; f.a = a; } else sting = f.t > 0; }
    else if (f.kind === 'cloud') { f.z = 1.7; sting = false; wx = (dx / d) * 1.7 * min(1, d / 2); wy = (dy / d) * 1.7 * min(1, d / 2); f.wait -= dt; if (f.wait <= 0 && d < 7 && at) { f.wait = 3.1 / quick; f.zap = 0.85; drop(w, 'bolt', clamp(m.x + m.vx * 0.3, -w.hw, w.hw), clamp(m.y + m.vy * 0.3, -w.hh, w.hh), 0.85); say('rumble', { x: f.x, y: f.y }); } f.zap = max(0, (f.zap ?? 0) - dt); }
    else if (f.kind === 'flake') { const v = 4.4 * quick; if (!f.go) { f.go = 1; f.a = atan2(dy, dx) + rng.range(-0.7, 0.7); } wx = cos(f.a) * v; wy = sin(f.a) * v; f.spin += dt * 6; if (abs(f.x + wx * dt) > w.hw - 0.6) f.a = PI - f.a; if (abs(f.y + wy * dt) > w.hh - 0.6) f.a = -f.a; if ((f.lay = (f.lay ?? 0) - dt) <= 0) { f.lay = 0.34; w.ice.push({ id: w.id++, x: f.x, y: f.y, r: 1.05, t: 5 }); if (w.ice.length > 34) w.ice.shift(); } }
    else if (f.kind === 'brolly') { const a = w.wind.a + sin(f.t * 3 + f.id) * 0.6; wx = cos(a) * 6.4 * quick; wy = sin(a) * 6.4 * quick; f.spin += dt * 7; f.z = 0.3 + abs(sin(f.t * 4 + f.id)) * 0.7; if (f.t > 1 && (abs(f.x) > w.hw + 2.2 || abs(f.y) > w.hh + 2.2)) f.gone = 1; }
    else if (f.kind === 'shark') {
      const wet = !onLand(w, f.x, f.y); if (f.leap > 0) { f.leap -= dt; f.z = sin(clamp(1 - f.leap / 0.7, 0, 1) * PI) * 1.8; wx = cos(f.a) * 9.5; wy = sin(f.a) * 9.5; f.up = 1; rub = 9; if (f.leap <= 0) { f.z = 0; f.wait = 2.6; say('flop', { x: f.x, y: f.y }); } }
      else if (f.tell > 0) { f.tell -= dt; f.up = min(1, f.up + dt * 4); f.a = turn(f.a, atan2(dy, dx), dt * 6); if (f.tell <= 0) { f.leap = 0.7; say('leap', { x: f.x, y: f.y }); } sting = false; }
      else if (wet) { f.wait = (f.wait ?? 1.2) - dt; f.up += (0.55 - f.up) * min(1, dt * 3); const a0 = atan2(f.y / w.hh, f.x / w.hw), aim = atan2(m.y / w.hh, m.x / w.hw), go = turn(0, aim - a0, 9), s = sign(go) * min(1, abs(go) * 3), k = 0.965; const tx = cos(a0 + s * 0.25) * w.hw * k, ty = sin(a0 + s * 0.25) * w.hh * k, l = hypot(tx - f.x, ty - f.y) || 1; wx = ((tx - f.x) / l) * 4 * quick; wy = ((ty - f.y) / l) * 4 * quick; if (abs(go) < 0.12) { wx *= 0.3; wy *= 0.3; } if (hypot(wx, wy) > 0.5) f.a = turn(f.a, atan2(wy, wx), dt * 5); if (f.wait <= 0 && d < 7.2 && at) { f.tell = 0.6; say('fin', { x: f.x, y: f.y }); } }
      else { f.up = 1; const a = atan2(f.y / w.hh, f.x / w.hw), tx = cos(a) * w.hw, ty = sin(a) * w.hh, l = hypot(tx - f.x, ty - f.y) || 1; wx = ((tx - f.x) / l) * 2.1; wy = ((ty - f.y) / l) * 2.1; f.a = turn(f.a, atan2(wy, wx), dt * 3); f.flap = 1; }
      f.flap = !wet && !(f.leap > 0) && !(f.tell > 0) ? 1 : 0;
    }
    else if (f.kind === 'rival') { f.wait -= dt; const v = d > 7 ? 3.4 : d < 4.6 ? -3 : 0; wx = (dx / d) * v - (dy / d) * 2.4 * f.way; wy = (dy / d) * v + (dx / d) * 2.4 * f.way; f.a = turn(f.a, atan2(dy, dx), dt * 6); f.run = (f.run ?? 0) + hypot(f.vx, f.vy) * dt; if (abs(f.x) > w.hw - 1 || abs(f.y) > w.hh - 1) f.way = rng.chance(dt * 8) ? -f.way : f.way; if (f.wait <= 0 && at) { f.wait = 1.7 / quick; for (const s of [-0.24, 0, 0.24]) spit(w, f.x, f.y, f.a + s, 7); say('spit', { x: f.x, y: f.y }); } }
    else if (f.kind === 'saucer') {
      f.z = 3; sting = false; f.wait -= dt; f.spin += dt * 3; let to = m; if (!f.held) { const c = w.cows.filter((q) => q.z <= 0 && !q.gone).sort((a, b) => hypot(a.x - f.x, a.y - f.y) - hypot(b.x - f.x, b.y - f.y))[0], g = w.foes.find((q) => q.kind === 'frog' && !(q.fall > 0) && hypot(q.x - f.x, q.y - f.y) < 1.2); if (c) { to = c; if (hypot(c.x - f.x, c.y - f.y) < 0.8) { c.gone = 1; f.held = 'cow'; f.wait = 1; say('take', { x: f.x, y: f.y, kind: 'cow' }); } } else if (g) { g.gone = 1; f.held = 'frog'; f.wait = 1; say('take', { x: f.x, y: f.y, kind: 'frog' }); } }
      const ex = to.x - f.x, ey = to.y - f.y, l = hypot(ex, ey) || 1; wx = (ex / l) * 3.4 * min(1, l); wy = (ey / l) * 3.4 * min(1, l); if (f.wait <= 0 && d < 2.2 && at) { f.wait = 3; if (f.held === 'cow') drop(w, 'cow', m.x, m.y, 0.75); else if (f.held === 'frog') for (let i = 0; i < 4; i++) foe(w, 'frog', f.x + cos(i * 1.57) * 1.4, f.y + sin(i * 1.57) * 1.4, { fall: 0.55, wait: 0.5 }); else { drop(w, 'ray', m.x, m.y, 0.8); } f.held = null; }
    }
    else if (f.kind === 'low') low(w, f, rng, dt, say, at);
    if (f.kind !== 'low') {
      wx *= slow; wy *= slow; if (w.wind.k && f.kind !== 'brolly' && !f.leap) { wx += cos(w.wind.a) * 0.7; wy += sin(w.wind.a) * 0.7; }
      f.vx += (wx - f.vx) * push * rub; f.vy += (wy - f.vy) * push * rub; f.x += f.vx * dt; f.y += f.vy * dt;
      if (!['brolly', 'cloud', 'saucer'].includes(f.kind)) for (const g of w.foes) if (g.id > f.id && !(g.fall > 0) && g.kind !== 'cloud' && g.kind !== 'saucer') { const ex = g.x - f.x, ey = g.y - f.y, q = hypot(ex, ey), gap = (f.r + g.r) * 0.85; if (q < gap && q > 0) { const p = (gap - q) * 0.3; if (f.kind !== 'low') { f.x -= (ex / q) * p; f.y -= (ey / q) * p; } if (g.kind !== 'low') { g.x += (ex / q) * p; g.y += (ey / q) * p; } } }
      if (f.kind !== 'brolly') edge(w, f);
    }
    if (sting && d < f.r + 0.34 && f.z < 1.1 && !(f.t < 0)) hurt(w, say, { sun: 'a sunny spell', frog: 'a frog', flake: 'a snowflake', brolly: 'an umbrella', shark: 'a shark', rival: 'Channel 9', low: 'the Low' }[f.kind], f.x, f.y);
  }
}
const edge = (w, f) => { const x = clamp(f.x, -w.hw + 0.4, w.hw - 0.4), y = clamp(f.y, -w.hh + 0.4, w.hh - 0.4); if (x !== f.x) { f.x = x; f.vx *= -0.5; } if (y !== f.y) { f.y = y; f.vy *= -0.5; } };
const shore = (w, c) => { const x = clamp(c.x, 1.1 - w.hw, w.hw - 1.1), y = clamp(c.y, 1.1 - w.hh, w.hh - 0.9); if (x !== c.x) { c.x = x; c.vx *= -0.6; } if (y !== c.y) { c.y = y; c.vy *= -0.6; } };
const spit = (w, x, y, a, v) => w.bad.push({ id: w.id++, x: x + cos(a) * 0.7, y: y + sin(a) * 0.7, vx: cos(a) * v, vy: sin(a) * v, t: 4 });

/** Sunday. It throws the week back at you. */
function low(w, f, rng, dt, say, at) {
  const m = w.me, mad = f.hp < f.full * 0.5; f.spin += dt * (mad ? 2.6 : 1.5); f.x += (sin(f.t * 0.42) * w.hw * 0.5 - f.x) * dt * 1.2; f.y += (-w.hh * 0.28 + sin(f.t * 0.7) * w.hh * 0.3 - f.y) * dt * 1.2; f.wait = (f.wait ?? 1.2) - dt; if (!at || w.over) return;
  const d = hypot(f.x - m.x, f.y - m.y) || 1; if (!(m.dash > 0)) { const p = max(0, 1 - d / 11) * 2.6 * dt; m.x += ((f.x - m.x) / d) * p; m.y += ((f.y - m.y) / d) * p; }
  if (f.wait > 0) return; f.wait = mad ? 1.05 : 1.65; f.n = (f.n ?? 0) + 1;
  const list = ['ring', 'sun', ...w.heap.filter((k) => ['frogs', 'thunder', 'cows', 'snow', 'wind', 'rival', 'saucers'].includes(k))], what = list[f.n % list.length]; say('throw', { x: f.x, y: f.y, kind: what });
  const out = (kind, n, r = 3.4, more = {}) => { for (let i = 0; i < n && w.foes.length < 40; i++) { const a = f.spin + (i / n) * 2 * PI; foe(w, kind, clamp(f.x + cos(a) * r, -w.hw + 0.7, w.hw - 0.7), clamp(f.y + sin(a) * r, -w.hh + 0.7, w.hh - 0.7), { fall: 0.6 + i * 0.05, wait: 0.5, a, ...more }); } };
  if (what === 'frogs') out('frog', 6); else if (what === 'sun') out('sun', mad ? 5 : 4); else if (what === 'snow') out('flake', 3); else if (what === 'thunder') for (let i = 0; i < 6; i++) drop(w, 'bolt', clamp(m.x + cos(i * 1.05) * 2.7 * (i ? 1 : 0), -w.hw, w.hw), clamp(m.y + sin(i * 1.05) * 2.7 * (i ? 1 : 0), -w.hh, w.hh), 0.9 + i * 0.1);
  else if (what === 'cows') for (let i = 0; i < 3; i++) drop(w, 'cow', clamp(m.x + rng.range(-3.5, 3.5) * (i ? 1 : 0), -w.hw + 1, w.hw - 1), clamp(m.y + rng.range(-3.5, 3.5) * (i ? 1 : 0), -w.hh + 1, w.hh - 1), 0.95 + i * 0.12);
  else { const n = mad ? 18 : 13; for (let i = 0; i < n; i++) spit(w, f.x + cos((i / n) * 6.283) * 1.4, f.y + sin((i / n) * 6.283) * 1.4, (i / n) * 2 * PI + f.spin, 5.4); }
}

/** Cows, cars, twisters, the ball: they belong to nobody, and hit everybody. */
function loose(w, rng, dt, say) {
  const m = w.me, at = w.phase === 'day' && !w.over;
  for (const k of w.marks) { k.t -= dt; if (k.t > 0) continue; k.gone = 1; if (k.kind === 'cow') continue; say(k.kind === 'ray' ? 'ray' : 'strike', { x: k.x, y: k.y, kind: k.kind }); for (const f of w.foes) if (!(f.fall > 0) && f.kind !== 'cloud' && f.kind !== 'saucer' && hypot(f.x - k.x, f.y - k.y) < k.r + f.r * 0.6) harm(w, f, 4, say, 0, 0, 'lightning'); for (const c of w.cows) if (c.z < 1 && hypot(c.x - k.x, c.y - k.y) < k.r + 0.8) cook(w, c, say); for (const c of w.cars) if (hypot(c.x - k.x, c.y - k.y) < k.r + 0.6) wreck(w, c, say); if (hypot(m.x - k.x, m.y - k.y) < k.r + 0.12) { if (k.kind === 'ray') thrown(w, say, k.x - m.ax * 0.1, k.y - m.ay * 0.1); else hurt(w, say, 'lightning', k.x, k.y); } }
  for (const i of w.ice) { i.t -= dt; if (i.t <= 0) i.gone = 1; }
  for (const s of w.steaks) { s.t -= dt; if (s.t <= 0) s.gone = 1; else if (hypot(s.x - m.x, s.y - m.y) < 1.1 && !w.over) { s.gone = 1; m.hp = min(5, m.hp + 1); w.viewers += 500; say('eat', { x: s.x, y: s.y, kind: 'steak' }); } }
  for (const c of w.cows) {
    if (c.z > 0 || c.vz > 0) {
      c.vz -= G * dt; c.z += c.vz * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.spin * dt; shore(w, c); if (c.z > 0) continue; c.z = 0; const hard = c.vz < -7; c.vz = 0; c.spin = 0; c.squash = 0.35; if (!hard) continue; say('thud', { x: c.x, y: c.y, kind: 'cow' });
      for (const f of w.foes) if (!(f.fall > 0) && f.z < 1.2 && hypot(f.x - c.x, f.y - c.y) < 1.5 + f.r * 0.5) harm(w, f, 6, say, 0, 0, 'cow'); if (hypot(m.x - c.x, m.y - c.y) < 1.3) hurt(w, say, 'a cow', c.x, c.y); continue;
    }
    c.squash = max(0, (c.squash ?? 0) - dt); const slick = w.ice.some((i) => hypot(i.x - c.x, i.y - c.y) < i.r) ? 0.3 : 1.7; if (w.wind.k) { c.vx += cos(w.wind.a) * 1.6 * dt; c.vy += sin(w.wind.a) * 1.6 * dt; } c.vx *= max(0, 1 - slick * dt); c.vy *= max(0, 1 - slick * dt); c.x += c.vx * dt; c.y += c.vy * dt; shore(w, c); const v = hypot(c.vx, c.vy); if (v > 0.6) c.a = turn(c.a, atan2(c.vy, c.vx), dt * v);
    if (v > 3) for (const f of w.foes) if (!(f.fall > 0) && f.z < 1.2 && !(f.moo > w.t) && hypot(f.x - c.x, f.y - c.y) < 0.95 + f.r) { f.moo = w.t + 0.25; harm(w, f, 4, say, c.vx, c.vy, 'cow'); }
    const d = hypot(m.x - c.x, m.y - c.y); if (d < 1.25 && m.fling <= 0) { const k = (1.25 - d) / (d || 1); m.x += (m.x - c.x) * k; m.y += (m.y - c.y) * k; if (m.dash > 0) { c.vx = m.dx * 0.9; c.vy = m.dy * 0.9; m.dash = 0; say('kick', { x: c.x, y: c.y, kind: 'cow' }); } else { c.vx -= (m.x - c.x) * 0.6; c.vy -= (m.y - c.y) * 0.6; } }
  }
  for (const l of w.lanes) { if (l.warn > 0) { l.warn -= dt; continue; } l.t -= dt; if (l.t > 0) continue; l.t = 0.27; if (!l.left--) { l.gone = 1; continue; } const e = -l.dir * ((l.along ? w.hw : w.hh) + 2.2); w.cars.push({ id: w.id++, x: l.along ? e : l.at, y: l.along ? l.at : e, vx: l.along ? l.dir * 15 : 0, vy: l.along ? 0 : l.dir * 15, hp: 3, look: l.left % 4 }); }
  for (const c of w.cars) {
    c.x += c.vx * dt; c.y += c.vy * dt; if (abs(c.x) > w.hw + 3 || abs(c.y) > w.hh + 3) { c.gone = 1; continue; }
    for (const f of w.foes) if (!(f.fall > 0) && f.z < 1.4 && !(f.run2 > w.t) && hypot(f.x - c.x, f.y - c.y) < 0.75 + f.r) { f.run2 = w.t + 0.3; harm(w, f, 4, say, c.vx * 0.8 + (f.x - c.x) * 6, c.vy * 0.8 + (f.y - c.y) * 6, 'car'); }
    for (const q of w.cows) if (q.z < 0.8 && hypot(q.x - c.x, q.y - c.y) < 1.5) { q.vx += c.vx * 0.8; q.vy += c.vy * 0.8; q.vz = 8; q.z = 0.05; q.spin = 9; wreck(w, c, say); break; } for (const b of w.balls) if (b.z < 1 && hypot(b.x - c.x, b.y - c.y) < b.r + 0.6) { b.vx += c.vx * 1.1; b.vy += c.vy * 1.1; wreck(w, c, say); }
    if (!c.gone && hypot(m.x - c.x, m.y - c.y) < 1) hurt(w, say, 'the traffic', c.x, c.y);
  }
  for (const v of w.twisters) {
    v.t -= dt; v.up = min(1, v.up + dt); if (v.t <= 0) { [v.tx, v.ty] = spot(w, rng, 0); v.t = rng.range(2, 4); } const l = hypot(v.tx - v.x, v.ty - v.y) || 1; v.x += ((v.tx - v.x) / l) * min(l, 3 * dt); v.y += ((v.ty - v.y) / l) * min(l, 3 * dt); if (v.up < 1) continue;
    const pull = (o, k, r) => { const dx = v.x - o.x, dy = v.y - o.y, d = hypot(dx, dy) || 1; if (d > r) return 99; const p = (1 - d / r) * k; o.vx += ((dx / d) * p - (dy / d) * p * 0.9) * dt; o.vy += ((dy / d) * p + (dx / d) * p * 0.9) * dt; return d; };
    for (const f of w.foes) if (!(f.fall > 0) && f.kind !== 'low' && !(f.air > 0) && pull(f, 75, 4.2) < 0.95) { const a = rng.range(0, 2 * PI); f.air = 2; f.leap = 0; f.vx = cos(a) * 9; f.vy = sin(a) * 9; f.vz = 12; f.z = 0.2; say('whirl', { x: f.x, y: f.y, what: f.kind }); }
    for (const c of w.cows) if (c.z <= 0 && pull(c, 26, 4.2) < 1.1) { const a = rng.range(0, 2 * PI); c.vx = cos(a) * 9; c.vy = sin(a) * 9; c.vz = 14; c.z = 0.1; c.spin = 8; say('whirl', { x: c.x, y: c.y, what: 'cow' }); } for (const b of w.balls) if (b.z <= 0 && pull(b, 26, 4.2) < 1.3) { const a = rng.range(0, 2 * PI); b.vx = cos(a) * 12; b.vy = sin(a) * 12; b.vz = 12; b.z = 0.1; }
    if (at && !(m.dash > 0) && pull(m, 34, 3.4) < 0.9) thrown(w, say, v.x + rng.range(-1, 1), v.y + rng.range(-1, 1), 16);
  }
  for (const b of w.balls) {
    if (b.z > 0 || b.vz > 0) { b.vz -= G * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; const v = -b.vz; b.vz = v > 5 ? v * 0.45 : 0; if (v > 4) say('bump', { x: b.x, y: b.y, kind: 'ball' }); } }
    const d = hypot(m.x - b.x, m.y - b.y) || 1; if (at) { b.vx += ((m.x - b.x) / d) * 3.4 * dt; b.vy += ((m.y - b.y) / d) * 3.4 * dt; } b.vx *= 1 - 0.32 * dt; b.vy *= 1 - 0.32 * dt; const v = hypot(b.vx, b.vy); if (v > 19) { b.vx *= 19 / v; b.vy *= 19 / v; } b.x += b.vx * dt; b.y += b.vy * dt;
    if (abs(b.x) > w.hw - b.r) { b.x = sign(b.x) * (w.hw - b.r); b.vx *= -0.9; if (v > 3) say('bump', { x: b.x, y: b.y, kind: 'ball' }); } if (abs(b.y) > w.hh - b.r) { b.y = sign(b.y) * (w.hh - b.r); b.vy *= -0.9; if (v > 3) say('bump', { x: b.x, y: b.y, kind: 'ball' }); }
    if (b.z < 1 && v > 2) for (const f of w.foes) if (!(f.fall > 0) && f.kind !== 'cloud' && f.kind !== 'saucer' && !(f.ball > w.t) && hypot(f.x - b.x, f.y - b.y) < b.r + f.r * 0.8) { f.ball = w.t + 0.3; harm(w, f, 3, say, b.vx, b.vy, 'ball'); }
    if (b.z < 1) for (const c of w.cows) { const q = hypot(c.x - b.x, c.y - b.y); if (c.z <= 0 && q < b.r + 0.9 && v > 1) { c.vx += b.vx * 0.7; c.vy += b.vy * 0.7; b.vx *= -0.5; b.vy *= -0.5; b.x -= ((c.x - b.x) / q) * 0.15; b.y -= ((c.y - b.y) / q) * 0.15; say('bump', { x: b.x, y: b.y, kind: 'ball' }); } }
    if (b.z < 1 && d < b.r + 0.45) { const rx = (b.x - m.x) / d, ry = (b.y - m.y) / d; b.x = m.x + rx * (b.r + 0.46); b.y = m.y + ry * (b.r + 0.46); if (m.dash > 0) { b.vx = m.dx * 0.95; b.vy = m.dy * 0.95; say('kick', { x: b.x, y: b.y, kind: 'ball' }); } else if (v > 8.5 && at) { thrown(w, say, b.x, b.y, 13); b.vx *= -0.3; b.vy *= -0.3; } else { b.vx = rx * max(4, hypot(m.vx, m.vy) * 1.25); b.vy = ry * max(4, hypot(m.vx, m.vy) * 1.25); } }
  }
}
