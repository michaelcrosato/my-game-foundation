// The rules of the wedding: plain data in, plain data out. x goes right, y comes down the screen, metres, 0,0 is the middle of the lawn.
import { KINDS, OBJECTIONS, AGAIN, ACTS, COUNT, GIFTS, GUNS, STRANGE, ASKS } from './heap.js';
import { think, spawn, hazards, beginBoss } from './foes.js';

/** Half the lawn, across and down: a wide one, or on an upright phone a long one, so that the whole of it is always in the picture. */
export const LAWNS = { wide: [14.6, 8.6], tall: [8.4, 13] };
const TAU = Math.PI * 2, { hypot, atan2, cos, sin, min, max, abs, PI, sign } = Math;
export const turn = (a, b) => atan2(sin(b - a), cos(b - a));
export const near = (list, x, y, far = 1e9, ok = null) => { let best = null, d2 = far * far; for (const f of list) { const d = (f.x - x) ** 2 + (f.y - y) ** 2; if (d < d2 && (!ok || ok(f))) { d2 = d; best = f; } } return best; };

export function begin({ rng, options }) {
  const act = options.act ?? 0, have = {};
  for (const k of options.have ?? []) have[k] = (have[k] ?? 0) + 1;
  const flowers = 5 + (have.casserole ?? 0) * 2, [W, H] = LAWNS[options.tall ? 'tall' : 'wide'];
  const w = {
    W, H, gone: [], marks: [],
    act, i: act * 5, phase: 'walk', pt: 0, scale: 1, id: 1, love: options.first ? 1 : 0,
    me: { x: 0, y: act ? 0 : -H * 0.28, vx: 0, vy: 0, a: -PI / 2, face: -PI / 2, hp: flowers, most: flowers, safe: 1, fizz: 1, gush: 0, sa: 0, twirl: 0, cool: 0, chain: 0, spray: false, shot: 0, shots: 0, zap: 0, dx: 0, dy: -1, moved: 0, aimed: false, spare: true },
    foes: [], shots: [], bad: [], zones: [], gifts: [], tables: [], pets: [], queue: [], rules: {}, pool: [], tally: {},
    have, order: [], now: null, news: [], score: 0, combo: 0, comboT: 0, bestCombo: 0, kills: 0, cuckoo: 0, asked: 0, opened: [], seen: [], done: act * 5, atAct: { act, have: [...(options.have ?? [])] }, boss: null, wind: { x: 0, y: 0 }, beat: 0, married: 0, taught: {},
  };
  if (act < 4) planAct(w, rng, act); else w.order[w.i] = null;
  for (let a = 0; a < Math.min(act, 4); a++) {                              // starting later: what objected before is still about
    const A = ACTS[a]; if (A.first) w.rules[A.first] = 1;
    for (const k of A.knows) { const o = OBJECTIONS[k]; if (o.spawn && !w.pool.includes(o.spawn)) w.pool.push(o.spawn); if (o.rule) w.rules[o.rule] = 1; }
  }
  if (act >= 3) w.rules.rocks = 0;
  for (const [x, y] of [[-0.46, -0.46], [0.46, -0.46], [-0.4, 0.55], [0.4, 0.55], [-0.78, 0.05], [0.78, 0.05]].map(([a, b]) => [a * W, b * H])) w.tables.push({ x, y, vx: 0, vy: 0, r: 1.05, a: 0, va: 0, hot: 0 });
  pets(w);
  return w;
}

function planAct(w, rng, act) {
  const A = ACTS[act], used = w.order.filter(Boolean), news = rng.shuffle(A.news.filter((k) => !used.includes(k))); let mid;
  if (act === 0) {                                          // geese, and then straight away the ones nobody expects
    const opener = w.love ? 'geese' : rng.pick(['geese', 'wasps', 'goats']), odd = w.love ? ['dinosaurs', 'rocks'] : rng.shuffle([...STRANGE]).slice(0, 2);
    mid = [opener, ...odd, news.find((k) => k !== opener)];
  } else mid = news.slice(0, A.take);
  for (let i = 0; i < A.again; i++) mid.splice(1 + i * 2, 0, 'again');
  [A.first, ...mid, A.last].filter(Boolean).forEach((k, i) => { w.order[act * 5 + i] = k; });
}
/** What an objection is called, and what comes with it. In the honeymoon it is two things at once. */
function plan(w, rng) {
  const twice = () => { const kind = rng.pick(w.pool.length ? w.pool : ['goose']), how = rng.pick(Object.keys(AGAIN)); return { kind, how, say: `${KINDS[kind].many} AGAIN`, then: AGAIN[how].say }; };
  if (w.act >= 4) {
    const n = w.i - 20, one = twice();
    if (n % 5 === 4) { const b = rng.pick(['mower', 'cake', 'ufo', 'you', 'moon']), c = rng.pick(['mower', 'cake', 'you']); return { id: 'both', say: `${KINDS[b].many} AND ${KINDS[c].many}`, then: b === c ? 'TWICE' : 'TOGETHER', bosses: [b, c], spawns: [[one.kind, null]] }; }
    const two = rng.pick(w.pool.filter((k) => k !== one.kind)); return { id: 'both', say: `${KINDS[one.kind].many} AND ${KINDS[two].many}`, then: one.then, spawns: [[one.kind, one.how], [two, rng.chance(0.5) ? one.how : null]] };
  }
  const k = w.order[w.i];
  if (k === 'again') { const t = twice(); return { id: 'again', say: t.say, then: t.then, spawns: [[t.kind, t.how]] }; }
  const o = OBJECTIONS[k]; return { id: k, say: o.say, then: o.then ?? null, rule: o.rule ?? null, bosses: o.boss ? [o.boss] : null, ghosts: !!o.ghosts, spawns: o.spawn ? [[o.spawn, null]] : null };
}

/** Fills the queue of who comes when. Each entry: [seconds from now, kind, how, ghost] */
function fill(w, p, rng) {
  const lvl = w.i, long = p.bosses ? 34 : lvl === 0 ? 8 : lvl < 5 ? 11 + lvl * 0.5 : min(23, 13 + lvl * 0.55), q = [];
  const add = (budget, kind, how, ghost, from = 0, to = long) => {
    const K = KINDS[kind], n = max(1, Math.round((budget / K.cost) * (how ? AGAIN[how].count : 1))), packs = max(1, Math.round(n / (kind === 'wasp' ? 8 : K.cost > 1.5 ? 3 : 5))), surges = lvl < 1 ? 2 : lvl < 5 ? 3 : 4;   // they come in surges, each through a few gaps in the hedge
    for (let i = 0; i < n; i++) { const s = Math.floor((i / n) * surges); q.push([from + (s / surges) * (to - from) + (i % packs) * 0.35 + (i % 5) * 0.12, kind, how ?? null, !!ghost, i % packs]); }
  };
  const power = (17 + lvl * 11.5 + lvl * lvl * 0.72 + max(0, lvl - 9) * 13 + (w.act >= 4 ? (w.i - 19) * 14 : 0)) * (w.H > w.W ? 0.84 : 1);      // a long lawn has less room to run in
  if (p.ghosts) { const all = Object.entries(w.tally).filter(([k]) => !KINDS[k].boss).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = all.reduce((s, [, n]) => s + n, 0) || 1; if (!all.length) all.push(['goose', 1], ['ex', 1]); for (const [k, n] of all) add(power * max(0.2, n / sum), k, null, true); }
  else if (p.spawns) { p.spawns.forEach(([k, how], i) => add(power * (p.bosses ? 0.5 : p.spawns.length > 1 ? 0.6 : w.pool.length ? 0.72 : 1), k, how, false, i * 0.6)); if (w.i && !p.bosses) for (const k of rng.shuffle([...w.pool]).filter((k) => !p.spawns.some((s) => s[0] === k)).slice(0, 2)) add(power * 0.17, k, null, false, long * 0.35); }
  else { const some = rng.shuffle([...(w.pool.length ? w.pool : ['goose'])]).slice(0, 3); for (const k of some) add((power * (p.bosses ? 0.62 : 0.85)) / some.length, k, p.bosses ? null : rng.chance(0.25) && w.act > 0 ? rng.pick(['tiny', 'drunk', 'fire']) : null, false, p.bosses ? 5 : 1); }
  q.sort((a, b) => a[0] - b[0]);
  w.queue = q; w.qt = 0; w.long = long;
}

function pets(w) {                                          // the ones on your side: doves, gnomes, a goose
  const want = { dove: (w.have.doves ?? 0) * 2, gnome: w.have.gnome ?? 0, pet: w.have.goose ?? 0 };
  for (const k in want) while (w.pets.filter((p) => p.k === k).length < want[k]) { const n = w.pets.filter((p) => p.k === k).length; w.pets.push({ k, n, x: w.me.x + 1, y: w.me.y, vx: 0, vy: 0, a: 0, t: n * 0.7, wait: 0 }); }
}

// ---- what everything may do to everything ----
export function hurtFoe(w, c, f, dmg, vx = 0, vy = 0, how = 'cork') {
  if (f.dead || f.safe > 0) return;
  if (f.love && how !== 'time') return;
  f.hp -= dmg; f.hit = 0.09;
  const k = KINDS[f.k].heavy ? 0.12 : 1 / f.s; f.vx += vx * k; f.vy += vy * k;
  if (f.hp > 0) { c.say('hit', { kind: f.k, x: f.x, y: f.y, how, big: dmg > 3 }); return; }
  f.dead = true; w.kills++; w.combo++; w.comboT = 2.4; w.bestCombo = max(w.bestCombo, w.combo); if (!f.ghost) w.tally[f.k] = (w.tally[f.k] ?? 0) + 1;
  const pts = Math.round(KINDS[f.k].pts * (f.how === 'giant' ? 3 : 1) * (['twirl', 'fling', 'fizz', 'table', 'plug', 'back'].includes(how) ? 2.5 : 1) * (1 + min(w.combo, 100) / 10)); w.score += pts; if (!(w.me.gush > 0)) w.me.fizz = min(1, w.me.fizz + (w.act > 1 ? 0.026 : 0.04) * (1 + 0.5 * (w.have.siphon ?? 0)));
  c.say('die', { kind: f.k, x: f.x, y: f.y, vx: f.vx, vy: f.vy, pts, s: f.s, ghost: f.ghost, how, combo: w.combo });
  if ([10, 25, 50, 100, 200].includes(w.combo)) c.say('cheer', { n: w.combo });
  if (w.have.cuckoo && w.combo % max(8, 22 - w.have.cuckoo * 4) === 0) { w.cuckoo = 1.6 + 0.5 * w.have.cuckoo; c.say('cuckoo', { x: w.me.x, y: w.me.y }); }
  if (w.have.fondue && w.zones.length < 40) w.zones.push({ k: 'cheese', x: f.x, y: f.y, r: 1 + 0.25 * w.have.fondue, t: 0, life: 5, lit: 0 });
  if (w.have.poppers && (how === 'cork' || how === 'fork' || how === 'fling') && c.rng.chance(0.42 + 0.12 * w.have.poppers)) boom(w, c, f.x, f.y, 2 + 0.3 * w.have.poppers, 2 + w.have.poppers, 'popper');
  if (f.how === 'boom') w.zones.push({ k: 'rocket', x: f.x, y: f.y, r: 1.9, t: 0, life: 1.1 });
  if (f.how === 'kids') for (let i = 0; i < 2; i++) { const g = spawn(w, c, f.k, f.x + (i - 0.5) * 0.8, f.y, 'tiny'); g.vx = (i - 0.5) * 9; g.vy = -4; g.fl = 0.25; }
  if (f.k === 'hedge') for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5, g = spawn(w, c, 'sprig', f.x + cos(a) * 0.7, f.y + sin(a) * 0.7); g.vx = cos(a) * 9; g.vy = sin(a) * 9; g.fl = 0.3; g.ghost = !!f.ghost; }
  if (f.gift) { w.gifts.push({ kind: f.gift, x: f.x, y: f.y, t: 0, lone: true }); }
  if (KINDS[f.k].boss) { if (w.boss === f.id) w.boss = null; c.say('bossdown', { kind: f.k, x: f.x, y: f.y }); for (const b of w.bad) c.say('pop', { x: b.x, y: b.y }); w.bad.length = 0; w.combo += 5; }
}
export function boom(w, c, x, y, r, dmg, kind, hurtsMe = false) {
  c.say('boom', { kind, x, y, r });
  for (const f of w.foes) { const d = hypot(f.x - x, f.y - y); if (d < r + f.r) { const a = atan2(f.y - y, f.x - x); hurtFoe(w, c, f, dmg, cos(a) * 11, sin(a) * 11, 'boom'); f.fl = max(f.fl, 0.25); } }
  for (const t of w.tables) { const d = hypot(t.x - x, t.y - y); if (d < r + 1) { const a = atan2(t.y - y, t.x - x); t.vx += cos(a) * 8; t.vy += sin(a) * 8; } }
  for (const z of w.zones) if (z.k === 'cheese' && hypot(z.x - x, z.y - y) < r + z.r) z.lit = max(z.lit, 0.01);
  if (hurtsMe && hypot(w.me.x - x, w.me.y - y) < r + 0.2) hurtMe(w, c, x, y, kind);
}
export function hurtMe(w, c, x, y, by) {
  const m = w.me; if (m.safe > 0 || w.married || w.over) return;
  if (m.twirl > 0) return;
  m.hp--; m.safe = 1.5; w.combo = 0;
  const a = atan2(m.y - y, m.x - x); m.vx += cos(a) * 9; m.vy += sin(a) * 9;
  c.say('hurt', { kind: by, x: m.x, y: m.y, hp: m.hp });
  for (const f of w.foes) { const d = hypot(f.x - m.x, f.y - m.y); if (d < 3.6) { const b = atan2(f.y - m.y, f.x - m.x), k = KINDS[f.k].heavy ? 3 : 12; f.vx += cos(b) * k; f.vy += sin(b) * k; f.fl = max(f.fl, KINDS[f.k].heavy ? 0 : 0.3); } }
  w.bad = w.bad.filter((b) => hypot(b.x - m.x, b.y - m.y) > 3.4);
  if (m.hp > 0) return;
  if (m.spare) { m.spare = false; m.hp = Math.ceil(m.most * 0.6); m.safe = 2.6; c.say('spare', { x: m.x, y: m.y }); boom(w, c, m.x, m.y, 6, 4, 'spare'); return; }
  w.over = true; c.say('off', { x: m.x, y: m.y });
  c.end({ won: false, score: w.score, act: min(w.act, 4), done: w.done, kills: w.kills, bestCombo: w.bestCombo, gifts: [...w.opened], seen: [...w.seen], at: w.atAct, by });
}
export function shoot(w, x, y, a, sp, kind, life = 6) { if (w.bad.length < 170) w.bad.push({ x, y, vx: cos(a) * sp, vy: sin(a) * sp, r: kind === 'crater' ? 0.8 : 0.26, kind, life }); }

export function open(w, c, g) {
  const k = g.kind; w.have[k] = (w.have[k] ?? 0) + 1; w.opened.push(k); g.dead = true;
  if (k === 'casserole') { w.me.most += 2; w.me.hp = min(w.me.most, w.me.hp + 3); }
  w.me.fizz = min(1, w.me.fizz + (k === 'siphon' ? 1 : 0.3));
  pets(w); c.say('gift', { kind: k, x: g.x, y: g.y, n: w.have[k] });
}

// ---- one step ----
export function step(w, c) {
  const { n, rng, say, seats } = c, dt = c.dt, seat = seats[0], m = w.me, H_ = w.have;
  if (w.over) { m.vx *= 0.9; m.vy *= 0.9; return; }
  w.pt += dt; if (w.comboT > 0) { w.comboT -= dt; if (w.comboT <= 0) w.combo = 0; }
  if (w.cuckoo > 0) w.cuckoo -= dt;
  const slow = w.cuckoo > 0 ? 0.12 : 1, space = !!w.rules.gravity;
  c.dtf = dt * slow; c.space = space;

  // -- the bride --
  const quick = 1 + 0.1 * (H_.espresso ?? 0), mv = seat.stick('move');
  if (mv.len > 0.15) { m.dx = mv.x / mv.len; m.dy = mv.y / mv.len; m.moved += dt; }
  let aim = seat.aim('aim', m.x, m.y), firing = false;
  const stick = aim && seat.device !== 'keys';
  if (aim) { m.a = atan2(aim.y, aim.x); firing = seat.down('fire') || (stick && aim.len > 0.35); }
  const quiet = w.phase === 'gift' && !w.foes.length; if (quiet) firing = false;                                    // nobody left to shoot, and presents on the grass: the bottle waits
  if (!stick && !firing && seat.assist && !quiet) { const f = near(w.foes, m.x, m.y, 10.5, (q) => !q.love && !q.dead); if (f) { m.a = atan2(f.y - m.y, f.x - m.x); firing = true; } }   // touch help
  m.aimed = firing;
  const spd = n.speed * quick, tx = mv.x * spd, ty = mv.y * spd;
  if (m.twirl > 0) { m.twirl -= dt; const s = n.twirlSpeed * quick * (0.55 + 0.45 * (m.twirl / n.twirlTime)); m.vx = m.tx * s; m.vy = m.ty * s; if (m.twirl <= 0) { m.vx = m.tx * spd; m.vy = m.ty * spd; } }
  else { const k = 1 - Math.exp(-dt * (mv.len > 0.15 ? n.grip : n.stop) * (space ? 0.55 : 1)); m.vx += (tx - m.vx) * k; m.vy += (ty - m.vy) * k; }
  if (m.cool > 0) m.cool -= dt; if (m.safe > 0) m.safe -= dt; if (m.zap > 0) m.zap -= dt;
  if (seat.pressed('twirl')) m.wants = 0.16; else if (m.wants > 0) m.wants -= dt;
  if (m.wants > 0 && m.cool <= 0 && !w.married) {
    m.wants = 0; const go = mv.len > 0.15; m.tx = go ? m.dx : cos(m.a); m.ty = go ? m.dy : sin(m.a);
    m.twirl = n.twirlTime; m.cool = n.twirlCool / quick; m.safe = max(m.safe, n.twirlTime + 0.06); m.struck = 0; w.taught.twirl = 1; m.touched = {};
    say('twirl', { x: m.x, y: m.y, n: m.chain });
    if (H_.disco) for (let i = 0; i < 10 + 6 * H_.disco; i++) { const a = (i / (10 + 6 * H_.disco)) * TAU; w.shots.push({ k: 'beam', x: m.x, y: m.y, vx: cos(a) * 20, vy: sin(a) * 20, d: 1 + 0.5 * H_.disco, life: 0.42, r: 0.3, go: 9, hit: [] }); }
  }
  if (m.twirl > 0) sweep(w, c); else if (m.cool <= 0) m.chain = 0;

  if (w.married) { const k = Math.min(1, dt * 2.6); m.vx = (0.55 - m.x) * 2.6; m.vy = (-w.H - 1.6 - m.y) * 2.6; m.a += turn(m.a, atan2(-w.H - 2.5 - m.y, -1.05 - m.x)) * k; m.face = m.a; m.twirl = 0; }
  // the fizz: once the bottle is full, one press lets all of it go
  if (m.gush > 0) spray(w, c); else m.fizz = min(1, m.fizz + dt * 0.016 * (1 + (H_.siphon ?? 0)));
  if (seat.pressed('fizz')) m.pops = 0.25; else if (m.pops > 0) m.pops -= dt;
  if (m.pops > 0 && m.fizz >= 1 && !(m.gush > 0) && !w.married) {
    m.pops = 0; m.gush = m.gushes = n.pour + 0.45 * (H_.siphon ?? 0); m.sa = m.a; w.taught.fizz = 1;
    w.shots.push({ k: 'plug', x: m.x + cos(m.a), y: m.y + sin(m.a), vx: cos(m.a) * 25, vy: sin(m.a) * 25, d: 9, life: 1.3, r: 0.95, go: 999, b: 0, hit: [] });
    for (const b of w.bad) if (hypot(b.x - m.x, b.y - m.y) < 5) { b.dead = true; say('pop', { x: b.x, y: b.y }); }
    say('fizz', { x: m.x, y: m.y, a: m.a });
  }
  m.spray = m.gush > 0;

  // corks
  m.shot -= dt;
  if (firing && !m.spray && m.shot <= 0 && !w.married) {
    m.shot = n.every / (1 + 0.36 * (H_.espresso ?? 0)); m.shots++; w.taught.fire = 1;
    const a = m.a + rng.range(-0.03, 0.03), x = m.x + cos(m.a) * 0.9, y = m.y + sin(m.a) * 0.9, big = H_.magnum ?? 0;
    const put = (k, a, o = {}) => w.shots.push({ k, x, y, vx: cos(a) * n.cork + m.vx * 0.25, vy: sin(a) * n.cork + m.vy * 0.25, d: 0.8 + 0.6 * big, life: 0.74, r: 0.24 + 0.17 * big, go: big * 2, b: H_.trampoline ?? 0, hit: [], zap: m.zap > 0, ...o });
    put('cork', a); if (H_.forks) for (let i = 0; i < H_.forks + 1; i++) for (const s of [-1, 1]) put('fork', a + s * (0.15 + i * 0.15), { d: 0.42, r: 0.24, go: 0, life: 0.62 });
    if (H_.toaster && m.shots % max(2, 7 - H_.toaster * 2) === 0) for (const s of [-1, 1]) put('toast', a + s * 1.3, { d: 2.4, life: 2.2, r: 0.34, b: 0, go: 0 });
    if (H_.bowling && m.shots % max(4, 12 - H_.bowling * 3) === 0) { put('ball', a, { d: 5, life: 2.6, r: 0.55, go: 99, b: 2 + (H_.trampoline ?? 0), vx: cos(a) * 14, vy: sin(a) * 14 }); say('ball', { x, y }); }
    m.vx -= cos(m.a) * 0.55; m.vy -= sin(m.a) * 0.55; say('shot', { x, y, a: m.a, n: m.shots });
  }
  if (w.wind.x || w.wind.y) { m.vx += w.wind.x * dt * 0.7; m.vy += w.wind.y * dt * 0.7; }
  m.x += m.vx * dt; m.y += m.vy * dt; m.x = max(-w.W + 0.6, min(w.W - 0.6, m.x)); m.y = max(w.married ? -w.H - 2 : -w.H + 0.6, min(w.H - 0.5, m.y));
  for (const t of w.tables) { const dx = m.x - t.x, dy = m.y - t.y, d = hypot(dx, dy) || 1, r = t.r + 0.45; if (d < r && m.twirl <= 0) { m.x = t.x + (dx / d) * r; m.y = t.y + (dy / d) * r; const v = m.vx * dx / d + m.vy * dy / d; if (v < 0) { t.vx += (dx / d) * v * 0.5; t.vy += (dy / d) * v * 0.5; } } }
  if (m.twirl > 0 || hypot(m.vx, m.vy) > 1) m.face = m.face + turn(m.face, atan2(m.vy, m.vx)) * 0.2;

  move(w, c); petsStep(w, c); hazards(w, c); director(w, c);
}

/** What the train does to whatever it touches. Four strikes, and she catches a flower back. */
function sweep(w, c) {
  const m = w.me, bl = w.have.blender ?? 0, R = c.n.train * (1 + 0.22 * bl), { say } = c; let n = 0;
  for (const f of w.foes) {
    if (m.touched[f.id] || f.love) continue; const dx = f.x - m.x, dy = f.y - m.y, d = hypot(dx, dy); if (d > R + f.r) continue;
    m.touched[f.id] = 1; n++; const K = KINDS[f.k], a = atan2(dy, dx), k = 11, vx = cos(a) * k * 0.6 + m.tx * 15, vy = sin(a) * k * 0.6 + m.ty * 15;
    if (!K.heavy) { f.vx = vx / Math.sqrt(f.s); f.vy = vy / Math.sqrt(f.s); f.fl = 0.75; f.by = 1; f.m = null; f.mt = 0; f.butt = 0; } else { f.vx += vx * 0.16; f.vy += vy * 0.16; }
    hurtFoe(w, c, f, 1.5 + bl * 1.6 + (K.heavy ? 2 : 0), 0, 0, 'twirl');
  }
  for (const b of w.bad) if (!b.dead && hypot(b.x - m.x, b.y - m.y) < R + b.r + 0.3) { b.dead = true; const s = hypot(b.vx, b.vy), f = near(w.foes, b.x, b.y, 16, (q) => !q.love), a = f ? atan2(f.y - b.y, f.x - b.x) : atan2(-b.vy, -b.vx); n += 0.34; w.shots.push({ k: 'back', kind: b.kind, x: b.x, y: b.y, vx: cos(a) * max(16, s * 1.6), vy: sin(a) * max(16, s * 1.6), d: b.kind === 'crater' ? 12 : 3, life: 1.6, r: b.r + 0.12, go: b.kind === 'crater' ? 5 : 0, hit: [] }); say('back', { x: b.x, y: b.y, kind: b.kind }); }
  for (const t of w.tables) if (!m.touched[`t${t.x0 ?? w.tables.indexOf(t)}`]) { const dx = t.x - m.x, dy = t.y - m.y, d = hypot(dx, dy); if (d < R + t.r) { m.touched[`t${w.tables.indexOf(t)}`] = 1; const a = atan2(dy, dx); t.vx = m.tx * 15 + cos(a) * 5; t.vy = m.ty * 15 + sin(a) * 5; t.va = c.rng.range(-8, 8); t.hot = 1.5; n += 0.5; say('table', { x: t.x, y: t.y, v: 1 }); } }
  if (n) { const was = m.struck ?? 0; m.struck = was + n; m.cool = min(m.cool, m.twirl + 0.04 + min(0.5, max(0, m.chain - 3) * 0.08)); if (!(m.gush > 0)) m.fizz = min(1, m.fizz + 0.02 * n); if (was < 3 && m.struck >= 3) { m.chain++; w.score += 100 * m.chain * (w.act + 1); say('strike', { x: m.x, y: m.y, n: Math.floor(m.struck), chain: m.chain }); m.strikes = (m.strikes ?? 0) + 1; if (m.strikes % 4 === 0 && m.hp < m.most) { m.hp++; say('flower', { x: m.x, y: m.y }); } } }
}

/** All of it at once: a wall of foam as long as half the lawn. Nobody can touch her while it lasts. Twirled, it goes all the way round. */
function spray(w, c) {
  const m = w.me, si = w.have.siphon ?? 0, far = 13 + si * 1.5, { dt, n, rng } = c;
  m.gush -= dt; m.fizz = max(0, m.gush / m.gushes); m.safe = max(m.safe, 0.15); if (m.gush <= 0) { m.gush = 0; m.fizz = 0; c.say('spent', { x: m.x, y: m.y }); return; }
  if (m.twirl > 0) m.sa += (TAU / n.twirlTime) * dt * 1.1; else m.sa += turn(m.sa, m.a) * min(1, dt * 14);
  const ca = cos(m.sa), sa = sin(m.sa), top = n.speed * 1.45; if (m.twirl <= 0) { m.vx -= ca * n.kick * dt; m.vy -= sa * n.kick * dt; } const v = hypot(m.vx, m.vy); if (m.twirl <= 0 && v > top) { m.vx *= top / v; m.vy *= top / v; }
  const inside = (o, r) => { const dx = o.x - m.x, dy = o.y - m.y, l = dx * ca + dy * sa; return l > -0.4 && l < far + r && abs(dx * sa - dy * ca) < 1 + l * 0.2 + r; };
  for (const f of w.foes) if (!f.love && inside(f, f.r)) {
    const K = KINDS[f.k]; if (!f.wet) c.say('wet', { x: f.x, y: f.y }); f.wet = 5; if (f.burn) { f.burn = 0; c.say('hiss', { x: f.x, y: f.y }); } if (f.how === 'fire') f.how = null;
    if (K.heavy) { f.vx += ca * 9 * dt; f.vy += sa * 9 * dt; } else { const k = min(1, dt * 9), s = 19 / Math.sqrt(f.s); f.vx += (ca * s - f.vx) * k; f.vy += (sa * s - f.vy) * k; f.fl = max(f.fl, 0.4); f.by = 1; f.m = null; f.mt = 0; }
    f.soak = (f.soak ?? 0) + dt * (12 + si * 6 + w.act * 4); if (f.soak > 1) { f.soak -= 1; hurtFoe(w, c, f, 1, 0, 0, 'fizz'); }
  }
  for (const b of w.bad) if (!b.dead && inside(b, b.r)) { b.dead = true; c.say('pop', { x: b.x, y: b.y }); }
  for (const z of w.zones) if (z.k === 'fire' && inside(z, z.r)) { z.life = 0; c.say('hiss', { x: z.x, y: z.y }); }
  for (const t of w.tables) if (inside(t, t.r)) { t.vx += ca * 34 * dt; t.vy += sa * 34 * dt; }
  m.pud = (m.pud ?? 0) - dt; if (m.pud <= 0) { m.pud = 0.055; const l = rng.range(2.5, far), x = m.x + ca * l + rng.range(-1, 1) * l * 0.2, y = m.y + sa * l + rng.range(-1, 1) * l * 0.2; if (abs(x) < w.W && abs(y) < w.H && w.zones.filter((z) => z.k === 'foam').length < 40) w.zones.push({ k: 'foam', x, y, r: rng.range(0.9, 1.6), t: 0, life: 7 }); }
}

function choose(w, c, g) {                                  // one of three: the others go back to the shop
  open(w, c, g); if (!g.lone) for (const o of w.gifts) if (o !== g && !o.lone && !o.dead) { o.dead = true; c.say('gone', { x: o.x, y: o.y }); }
}
/** Sparks from one to the next. Those who are wet all get it. */
export function zap(w, c, from, dmg, many) {
  const pts = [[from.x, from.y]], got = new Set([from]); let at = from;
  for (let i = 0; i < many; i++) { const f = near(w.foes, at.x, at.y, at.wet ? 7 : 4.6, (q) => !got.has(q) && !q.dead && !q.love); if (!f) break; got.add(f); pts.push([f.x, f.y]); at = f; hurtFoe(w, c, f, dmg, 0, 0, 'zap'); if (f.wet) many++; if (i > 14) break; }
  if (pts.length > 1) c.say('zap', { pts, n: pts.length });
}

function move(w, c) {
  const { rng, say } = c, dt = c.dtf, m = w.me, { have } = w, space = c.space, tl = have.lights ?? 0;
  // foes
  for (const f of w.foes) {
    f.t += dt; if (f.hit > 0) f.hit -= c.dt; if (f.safe > 0) f.safe -= dt; if (f.wet > 0) f.wet = max(0, f.wet - dt); if (f.bump > 0) f.bump -= dt; const K = KINDS[f.k];
    if (f.fl > 0) { f.fl -= dt; const d = space ? 0.995 : 0.965; f.vx *= d; f.vy *= d; if (f.fl <= 0) { f.vx *= 0.4; f.vy *= 0.4; f.by = 0; } }
    else think(f, w, c);
    if (f.burn > 0) { f.burn -= dt; f.hp -= dt * 3; if (f.hp <= 0) { f.hp = 0.01; hurtFoe(w, c, f, 1, 0, 0, 'fire'); } }
    if (f.how === 'fire' && !f.dead) { f.trail = (f.trail ?? 0) - dt; if (f.trail <= 0) { f.trail = 0.5; if (w.zones.filter((z) => z.k === 'fire').length < 44) w.zones.push({ k: 'fire', x: f.x, y: f.y, r: 0.5, t: 0, life: 2.6 }); } }
    const wk = (K.flies ? 1.5 : 1) * (K.heavy ? 0.2 : 0.8); f.vx += w.wind.x * dt * wk; f.vy += w.wind.y * dt * wk;
    f.x += f.vx * dt; f.y += f.vy * dt;
    const out = abs(f.x) > w.W - f.r * 0.5 || abs(f.y) > w.H - f.r * 0.5;
    if (f.fl > 0 && f.by && !f.inside) f.inside = true;
    if (space && f.fl > 0 && f.by && !K.boss && (abs(f.x) > w.W + 1.5 || abs(f.y) > w.H + 1.5)) { f.safe = 0; f.hp = 0; say('overboard', { x: f.x, y: f.y, vx: f.vx, vy: f.vy }); hurtFoe(w, c, f, 1, 0, 0, 'fling'); continue; }
    if (out && f.in && f.k !== 'moon' && !(space && f.fl > 0)) { const hard = f.fl > 0 && hypot(f.vx, f.vy) > 7; if (abs(f.x) > w.W - f.r * 0.5) { f.x = sign(f.x) * (w.W - f.r * 0.5); f.vx *= -0.5; f.wall = 1; } if (abs(f.y) > w.H - f.r * 0.5) { f.y = sign(f.y) * (w.H - f.r * 0.5); f.vy *= -0.5; f.wall = 1; } if (hard) { say('wall', { x: f.x, y: f.y }); hurtFoe(w, c, f, 2, 0, 0, 'fling'); } }
    if (!out) f.in = true;
  }
  const L = w.foes, N = L.length;
  for (let i = 0; i < N; i++) {                             // they push past each other, and a flung one is a bowling ball
    const f = L[i]; if (f.dead || f.k === 'moon') continue;
    for (let j = i + 1; j < N; j++) {
      const g = L[j]; if (g.dead || g.k === 'moon' || f.ghost !== g.ghost) continue; const dx = g.x - f.x, dy = g.y - f.y, r = (f.r + g.r) * 0.92; if (abs(dx) > r || abs(dy) > r) continue; const d = hypot(dx, dy) || 0.01; if (d > r) continue;
      const ff = f.fl > 0 && f.by, gf = g.fl > 0 && g.by;
      if (ff !== gf) { const a = ff ? f : g, b = ff ? g : f, v = hypot(a.vx, a.vy); if (v > 5 && !b.love) { say('bowl', { x: b.x, y: b.y }); if (!KINDS[b.k].heavy) { b.vx = a.vx * 0.85; b.vy = a.vy * 0.85; b.fl = 0.55; b.by = 1; } hurtFoe(w, c, b, 2 * a.s, 0, 0, 'fling'); a.vx *= 0.8; a.vy *= 0.8; continue; } }
      if (!!f.love !== !!g.love) { const a = f.love ? f : g, b = f.love ? g : f; if (!(a.wait > 0)) { a.wait = 0.45; hurtFoe(w, c, b, 2.5 * a.s, dx * 3, dy * 3, 'ally'); say('peck', { x: b.x, y: b.y }); } }
      if (f.how === 'drunk' && g.how === 'drunk' && rng.chance(0.02)) { hurtFoe(w, c, g, 1, dx * 8, dy * 8, 'drunk'); hurtFoe(w, c, f, 1, -dx * 8, -dy * 8, 'drunk'); }
      const hf = KINDS[f.k].heavy ? 0.1 : 0.5, hg = KINDS[g.k].heavy ? 0.1 : 0.5, p = (r - d) * 0.35; f.x -= (dx / d) * p * hf * 2; f.y -= (dy / d) * p * hf * 2; g.x += (dx / d) * p * hg * 2; g.y += (dy / d) * p * hg * 2;
      if (f.k === 'mower' && !g.safe && f.m === 'charge') { hurtFoe(w, c, g, 6, dx * 9, dy * 9, 'mower'); say('mown', { x: g.x, y: g.y }); } else if (g.k === 'mower' && g.m === 'charge') { hurtFoe(w, c, f, 6, -dx * 9, -dy * 9, 'mower'); say('mown', { x: f.x, y: f.y }); }
    }
    if (!f.love && !f.dead && f.in && f.fl <= 0 && !(f.k === 'ufo') && !(f.calm > 0) && hypot(f.x - m.x, f.y - m.y) < f.r * 0.85 + 0.42) hurtMe(w, c, f.x, f.y, f.k);
  }
  // tables: curling stones with cutlery
  for (const t of w.tables) {
    if (t.hot > 0) t.hot -= dt; const d = Math.exp(-dt * (space ? 0.25 : 1.7)); t.vx = t.vx * d + w.wind.x * dt * 0.22; t.vy = t.vy * d + w.wind.y * dt * 0.22; t.va *= d; t.x += t.vx * dt; t.y += t.vy * dt; t.a += t.va * dt; const v = hypot(t.vx, t.vy);
    if (abs(t.x) > w.W - t.r) { t.x = sign(t.x) * (w.W - t.r); t.vx *= -0.7; if (v > 3) say('table', { x: t.x, y: t.y, v: v / 15 }); } if (abs(t.y) > w.H - t.r) { t.y = sign(t.y) * (w.H - t.r); t.vy *= -0.7; if (v > 3) say('table', { x: t.x, y: t.y, v: v / 15 }); }
    for (const f of L) { if (f.dead || f.ghost || f.love || KINDS[f.k].flies) continue; const dx = f.x - t.x, dy = f.y - t.y, dd = hypot(dx, dy) || 1, r = t.r + f.r * 0.8; if (dd > r) continue;
      if (v > 4.5) { if (!(f.bump > 0)) { f.bump = 0.25; hurtFoe(w, c, f, 2 + v * 0.22, t.vx * 0.9, t.vy * 0.9, 'table'); if (!KINDS[f.k].heavy) { f.fl = 0.5; f.by = 1; } t.vx *= 0.93; t.vy *= 0.93; say('table', { x: t.x, y: t.y, v: v / 15 }); } }
      else { f.x = t.x + (dx / dd) * r; f.y = t.y + (dy / dd) * r; f.wall = 1; if (hypot(f.vx, f.vy) > 7 || KINDS[f.k].heavy) { t.vx = f.vx * 1.1 - (dx / dd) * 2; t.vy = f.vy * 1.1 - (dy / dd) * 2; t.va = rng.range(-5, 5); say('table', { x: t.x, y: t.y, v: 0.6 }); } } }
    for (const u of w.tables) if (u !== t) { const dx = u.x - t.x, dy = u.y - t.y, dd = hypot(dx, dy) || 1; if (dd < t.r + u.r) { const p = (t.r + u.r - dd) / 2; t.x -= (dx / dd) * p; t.y -= (dy / dd) * p; u.x += (dx / dd) * p; u.y += (dy / dd) * p; const vn = ((t.vx - u.vx) * dx + (t.vy - u.vy) * dy) / dd; if (vn > 0) { t.vx -= (dx / dd) * vn; t.vy -= (dy / dd) * vn; u.vx += (dx / dd) * vn; u.vy += (dy / dd) * vn; } } }
  }
  // what you've fired
  for (const s of w.shots) {
    s.life -= c.dt; if (s.life <= 0) { s.dead = true; if (s.k === 'plug') boom(w, c, s.x, s.y, 3.6, 6, 'plug'); continue; }
    if (s.k === 'toast') { const f = near(L, s.x, s.y, 9, (q) => !q.love && !q.dead); if (f) { const a = atan2(s.vy, s.vx), b = a + turn(a, atan2(f.y - s.y, f.x - s.x)) * min(1, c.dt * 9); s.vx = cos(b) * 17; s.vy = sin(b) * 17; } }
    s.vx += w.wind.x * c.dt * 1.2; s.vy += w.wind.y * c.dt * 1.2; s.x += s.vx * c.dt; s.y += s.vy * c.dt;
    if (abs(s.x) > w.W + 0.6 || s.y > w.H + 0.6 || s.y < -w.H - (w.boss ? 3 : 0.8)) { if (s.b > 0) { s.b--; if (abs(s.x) > w.W) s.vx *= -1; else s.vy *= -1; s.life = max(s.life, 0.5); s.hit = []; continue; } s.dead = true; if (s.k === 'plug') boom(w, c, max(-w.W, min(w.W, s.x)), max(-w.H, min(w.H, s.y)), 3.6, 6, 'plug'); continue; }
    if (s.dead) continue;
    for (const t of w.tables) if (s.k !== 'beam' && s.k !== 'back' && hypot(t.x - s.x, t.y - s.y) < 0.35) { t.vx += s.vx * 0.05; t.vy += s.vy * 0.05; }
    for (const f of L) {
      if (f.dead || f.love || f.safe > 0 || (s.hit.length && s.hit.includes(f.id))) continue; const dx = f.x - s.x, dy = f.y - s.y, r = f.r + s.r + 0.12; if (abs(dx) > r || abs(dy) > r || hypot(dx, dy) > r) continue;
      if (s.k === 'back' && s.kind === 'rose' && f.k === 'ex') { f.dead = true; w.score += 60; w.combo++; w.comboT = 2.4; say('happy', { kind: 'ex', x: f.x, y: f.y }); s.dead = true; break; }
      if (s.k === 'back' && s.kind === 'arrow' && !KINDS[f.k].boss) { f.love = 14; say('love', { kind: f.k, x: f.x, y: f.y }); s.dead = true; break; }
      s.hit.push(f.id); const v = hypot(s.vx, s.vy) || 1, k = s.k === 'ball' || s.k === 'plug' ? 13 : 2.6 + (w.have.magnum ?? 0) * 1.6; hurtFoe(w, c, f, s.d, (s.vx / v) * k, (s.vy / v) * k, s.k);
      if ((s.k === 'ball' || s.k === 'plug') && !KINDS[f.k].heavy) { f.fl = 0.5; f.by = 1; }
      if (s.k === 'toast' && !f.wet) { f.burn = 1.6; }
      if (s.zap || (tl && rng.chance(0.3 + 0.1 * tl))) zap(w, c, f, 1 + tl * 0.5, 1 + tl + (s.zap ? 3 : 0));
      if (s.go > 0) { s.go--; continue; }
      if (s.b > 0) { s.b--; const g = near(L, s.x, s.y, 8, (q) => !q.love && !q.dead && !s.hit.includes(q.id)); if (g) { const a = atan2(g.y - s.y, g.x - s.x), sp = hypot(s.vx, s.vy); s.vx = cos(a) * sp; s.vy = sin(a) * sp; s.life = max(s.life, 0.5); break; } }
      s.dead = true; break;
    }
  }
  // what's fired at you
  const vac = have.vacuum ?? 0; if (vac) w.suck = min(2 + vac * 2, (w.suck ?? 0) + c.dt * (0.7 + 0.8 * vac));
  for (const b of w.bad) {
    if (b.dead) continue; b.life -= dt; if (b.life <= 0 || abs(b.x) > w.W + 4 || abs(b.y) > w.H + 9) { b.dead = true; continue; }
    if (b.kind === 'rose' || b.kind === 'cherry') { b.vx += w.wind.x * dt * 0.5; b.vy += w.wind.y * dt * 0.5; }
    b.x += b.vx * dt; b.y += b.vy * dt; const d = hypot(b.x - m.x, b.y - m.y);
    if (vac && w.suck >= 1 && b.kind !== 'crater' && d < 2.6) { w.suck--; b.dead = true; m.fizz = min(1, m.fizz + 0.02); say('suck', { x: b.x, y: b.y }); continue; }
    if (b.kind === 'crater') for (const f of L) if (!f.dead && !KINDS[f.k].boss && !b.hit?.includes(f.id) && hypot(f.x - b.x, f.y - b.y) < b.r + f.r) { (b.hit ??= []).push(f.id); hurtFoe(w, c, f, 5, b.vx * 0.9, b.vy * 0.9, 'crater'); f.fl = 0.4; }      // the moon doesn't look where it throws
    if (b.kind === 'arrow') { const f = near(L, b.x, b.y, 1, (q) => q.id !== b.from && !q.love && !KINDS[q.k].boss && q.k !== 'cupid' && hypot(q.x - b.x, q.y - b.y) < q.r + 0.2); if (f) { f.love = 14; b.dead = true; say('love', { kind: f.k, x: f.x, y: f.y }); continue; } }
    if (d < b.r + 0.4 && m.safe <= 0) { b.dead = true; hurtMe(w, c, b.x - b.vx * 0.1, b.y - b.vy * 0.1, b.kind); }
  }
  // what lies about
  for (const z of w.zones) {
    z.t += dt; if (z.t > z.life) { if (z.k === 'rocket') boom(w, c, z.x, z.y, z.r, 5, 'firework', true); if (z.k === 'bolt') { boom(w, c, z.x, z.y, z.r, 5, 'lightning', false); const f = near(L, z.x, z.y, 3); if (f) zap(w, c, f, 2.5, 4); if (hypot(m.x - z.x, m.y - z.y) < z.r + 0.3) { if (m.twirl > 0 || m.safe > 1.2) { m.zap = 6; say('charged', { x: m.x, y: m.y }); } else hurtMe(w, c, z.x, z.y, 'lightning'); } } if (z.k === 'pounce') { /* only a mark on the grass */ } z.dead = true; continue; }
    if (z.k === 'fire') { if (hypot(m.x - z.x, m.y - z.y) < z.r + 0.15) hurtMe(w, c, z.x, z.y, 'fire'); for (const q of w.zones) if (q.k === 'cheese' && !q.lit && hypot(q.x - z.x, q.y - z.y) < q.r + z.r) q.lit = 0.01; }
    if (z.k === 'cheese' || z.k === 'foam') for (const f of L) if (!f.dead && !f.love && !KINDS[f.k].flies && f.fl <= 0 && hypot(f.x - z.x, f.y - z.y) < z.r + f.r * 0.5) { f.vx *= 1 - dt * (z.k === 'foam' ? 3 : 6); f.vy *= 1 - dt * (z.k === 'foam' ? 3 : 6); if (z.k === 'foam') f.wet = max(f.wet || 0, 1); else { f.cook = (f.cook ?? 0) + dt * (have.fondue ?? 1) * (z.lit ? 12 : 3); if (f.cook > 1) { f.cook -= 1; hurtFoe(w, c, f, 1, 0, 0, 'cheese'); } if (f.burn && !z.lit) z.lit = 0.01; } }
    if (z.lit) { z.lit += dt; if (z.lit > 2.2) z.life = z.t; }
  }
  for (const g of w.gifts) { g.t += c.dt; if (!g.dead && g.t > 0.55 && !w.married && hypot(g.x - m.x, g.y - m.y) < 1.35) choose(w, c, g); }      // run to one and it's yours
  for (const f of w.gone) { f.fl -= dt * 0.62; f.x += f.vx * dt; f.y += f.vy * dt; if (f.fl <= 0) f.dead = true; } for (const q of w.marks) if ((q.t += dt) > 1.15) q.dead = true;
  for (const k of ['foes', 'shots', 'bad', 'zones', 'gifts', 'gone', 'marks']) if (w[k].some((o) => o.dead)) w[k] = w[k].filter((o) => !o.dead);
}

function petsStep(w, c) {
  const m = w.me, { dt } = c;
  for (const p of w.pets) {
    p.t += dt; if (p.wait > 0) p.wait -= dt;
    if (p.k === 'dove') {                                      // they circle, and dive at whatever comes near
      const n = max(1, (w.have.doves ?? 1) * 2), a = p.t * 2.6 + (p.n * TAU) / n, f = p.wait <= 0 ? near(w.foes, m.x, m.y, 7.5, (q) => !q.love && !q.dead && q.id % n === p.n % n) ?? near(w.foes, m.x, m.y, 6, (q) => !q.love && !q.dead) : null, tx = f ? f.x : m.x + cos(a) * 2.4, ty = f ? f.y : m.y + sin(a) * 2.4, l = hypot(tx - p.x, ty - p.y) || 1, sp = f ? 17 : min(16, l * 6);
      p.vx += (((tx - p.x) / l) * sp - p.vx) * min(1, dt * 9); p.vy += (((ty - p.y) / l) * sp - p.vy) * min(1, dt * 9); p.x += p.vx * dt; p.y += p.vy * dt; if (hypot(p.vx, p.vy) > 1) p.a = atan2(p.vy, p.vx); if (f && l < f.r + 0.6) { p.wait = 0.55; hurtFoe(w, c, f, 2.2, p.vx * 0.3, p.vy * 0.3, 'dove'); c.say('peck', { x: p.x, y: p.y }); }
    }
    if (p.k === 'gnome') { if (!p.set) { p.set = 1; p.x = m.x; p.y = m.y; } const f = near(w.foes, p.x, p.y, 12, (q) => !q.love); if (hypot(p.x - m.x, p.y - m.y) > 9) { p.x += (m.x - p.x) * dt; p.y += (m.y - p.y) * dt; } if (f) { p.a = atan2(f.y - p.y, f.x - p.x); if (p.wait <= 0) { p.wait = 0.5; w.shots.push({ k: 'stone', x: p.x, y: p.y, vx: cos(p.a) * 20, vy: sin(p.a) * 20, d: 2.2, life: 0.8, r: 0.25, go: 0, b: w.have.trampoline ?? 0, hit: [] }); c.say('sling', { x: p.x, y: p.y }); } } }
    if (p.k === 'pet') { const f = near(w.foes, p.x, p.y, 9, (q) => !q.love), a = f ? atan2(f.y - p.y, f.x - p.x) : atan2(m.y - p.y, m.x - p.x), go = f || hypot(m.x - p.x, m.y - p.y) > 2 ? 8 : 0; p.vx += (cos(a) * go - p.vx) * dt * 6; p.vy += (sin(a) * go - p.vy) * dt * 6; p.x += p.vx * dt; p.y += p.vy * dt; p.a = a; if (f && p.wait <= 0 && hypot(f.x - p.x, f.y - p.y) < f.r + 0.8) { p.wait = 0.4; hurtFoe(w, c, f, 3 + w.have.goose, cos(a) * 9, sin(a) * 9, 'goose'); c.say('honk', { x: p.x, y: p.y, pet: 1 }); } }
  }
}

// ---- who comes next ----
function director(w, c) {
  const { rng, say } = c, m = w.me;
  if (w.phase === 'walk' && w.pt > (w.i % 5 ? 0.4 : 0.9)) { w.phase = 'ask'; w.pt = 0; say('ask', { n: w.i, words: ASKS[w.i % ASKS.length] }); }
  else if (w.phase === 'ask' && w.pt > 1.5) {
    const p = plan(w, rng); w.now = p; w.gate = {}; w.phase = 'fight'; w.pt = 0; w.seen.push(p.id); fill(w, p, rng);
    if (p.rule) { w.rules[p.rule] = 1; w.fresh = p.rule; w.freshT = 14; }
    for (const [k] of p.spawns ?? []) if (!w.pool.includes(k)) w.pool.push(k);
    for (const b of p.bosses ?? []) beginBoss(w, c, b);
    say('objection', { kind: p.id, say: p.say, then: p.then, n: w.i, again: p.id === 'again' ? p.spawns[0][1] : null, boss: !!p.bosses });
  } else if (w.phase === 'fight') {
    w.qt += c.dtf; const foes = w.foes.filter((f) => !f.love).length; let k = 0;
    for (const q of w.queue) { if (q[0] > w.qt + 0.9) break; gate(w, c, q[4]); }
    while (w.queue.length && w.queue[0][0] <= w.qt && foes + k < 84) { const [, kind, how, ghost, pack] = w.queue.shift(); k++; enter(w, c, kind, how, ghost, pack); }
    if (!w.boss && w.now?.bosses && w.queue.length) w.queue.length = 0;                       // the rest see how it's going, and don't come
    if (w.queue.length && foes < 1 + lvlLeft(w) && w.pt > 3 && !w.boss) w.qt = max(w.qt, w.queue[0][0] - 0.9);                      // never make anyone wait
    if (!w.queue.length && !w.boss && (foes <= 2 || w.pt > w.long + 9)) overruled(w, c);
  } else if (w.phase === 'gift') {
    if (!w.gifts.some((g) => !g.lone) && w.pt > 0.7) next(w, c);
    else if (w.pt > 16) { const g = near(w.gifts, m.x, m.y); if (g) choose(w, c, g); }
    else if (w.pt > 5.5 && !w.thief && w.pool.includes('goat') && w.gifts.length > 1) { w.thief = true; enter(w, c, 'goat', null, false, 0); }      // presents left lying about get eaten
  } else if (w.phase === 'up' && w.pt > (w.act === 3 ? 4.2 : 2.6)) { w.phase = 'walk'; w.pt = 0; }
  if (w.married) { w.married += c.dt; if (w.married > 5.2) c.end({ won: true, score: w.score, act: 4, done: w.done, kills: w.kills, bestCombo: w.bestCombo, gifts: [...w.opened], seen: [...w.seen], at: { act: 4, have: Object.entries(w.have).flatMap(([k, n]) => Array(n).fill(k)) } }); }
}
const lvlLeft = (w) => min(9, w.i * 0.6);
/** Which gap in the hedge a pack comes through. It shakes for most of a second before they do. */
function gate(w, c, pack = 0) {
  const { rng } = c, m = w.me; w.gate ??= {}; const g = w.gate[pack] ?? (w.gate[pack] = {}); if (g.t !== undefined && w.pt - g.t < 2.4) { return g; }
  let far = -1; for (let i = 0; i < 4; i++) { const b = rng() * TAU, k = min((w.W + 1.3) / abs(cos(b) || 0.01), (w.H + 1.3) / abs(sin(b) || 0.01)), x = cos(b) * k, y = sin(b) * k, d = hypot(x - m.x, y - m.y) * rng.range(0.6, 1); if (d > far) { far = d; g.x = x; g.y = y; } }
  g.t = w.pt; w.marks.push({ x: g.x, y: g.y, t: 0 }); c.say('rustle', { x: g.x, y: g.y }); return g;
}
function enter(w, c, kind, how, ghost, pack = 0) {
  const { rng } = c, g = gate(w, c, pack); g.t = w.pt; const side = abs(g.x) > w.W + 1, off = rng.range(-1.3, 1.3);
  const f = spawn(w, c, kind, g.x + (side ? 0 : off), g.y + (side ? off : 0), how); f.ghost = ghost; if (ghost) f.hp *= 0.75;
}
function overruled(w, c) {
  const m = w.me; w.done = w.i + 1; w.score += 100 * (w.act + 1); w.gate = {};
  c.say('overruled', { n: w.i, kind: w.now?.id, boss: !!w.now?.bosses });
  for (const f of w.foes) if (f.love) f.love = min(f.love, 3);
  for (const f of w.foes) if (!f.love) { const a = atan2(f.y + w.H + 2, f.x); f.dead = true; w.gone.push({ ...f, dead: false, vx: cos(a) * 17, vy: sin(a) * 13, fl: 0.75, by: 1 }); }      // the gavel: whoever is left goes over the hedge
  for (const b of w.bad) c.say('pop', { x: b.x, y: b.y }); w.bad.length = 0; w.zones = w.zones.filter((z) => z.k === 'foam' || z.k === 'cheese'); w.lanes = []; w.thief = false;
  if (w.act <= 1 && m.hp < m.most) { m.hp++; c.say('flower', { x: m.x, y: m.y }); }
  if (w.i === COUNT - 1) { w.married = 0.01; w.phase = 'done'; w.boss = null; w.queue.length = 0; w.bad.length = 0; w.zones.length = 0; for (const f of w.foes) { f.dead = true; c.say('die', { kind: f.k, x: f.x, y: f.y, vx: 0, vy: 0, pts: 0, s: f.s, how: 'fling' }); } w.foes.length = 0; m.safe = 99; for (const t of w.tables) if (t.y < 0) { t.vy = 15; t.vx = t.x < 0 ? -7 : 7; } c.say('ido', { x: m.x, y: m.y }); return; }
  let keys = c.rng.shuffle(Object.keys(GIFTS).filter((k) => (w.have[k] ?? 0) < (k === 'gnome' || k === 'cuckoo' || k === 'vacuum' ? 3 : 4))); const gun = (k) => GUNS.includes(k); if (w.opened.length < 4) keys = keys.filter((k) => !w.have[k]); if (w.opened.length < 2 && w.act === 0) keys = keys.filter(gun); else { const g = keys.find(gun); if (g) keys = [g, ...keys.filter((k) => k !== g)]; }      // the first two always change what the bottle does, and one of three does ever after
  const three = c.rng.shuffle(keys.slice(0, 3));
  if (m.hp <= 2 && !three.includes('casserole') && c.rng.chance(0.6)) three[three.findIndex((k) => !gun(k))] = 'casserole';
  const apart = min(6, w.W * 0.6), cx = max(-w.W + apart + 1.8, min(w.W - apart - 1.8, m.x)), up = m.y > 0 ? -1 : 1, cy = max(-w.H + 2, min(w.H - 3.2, m.y + up * 4.4));
  three.forEach((kind, i) => w.gifts.push({ kind, x: cx + (i - 1) * apart, y: cy, n: i, t: -i * 0.12 }));
  w.phase = 'gift'; w.pt = 0; c.say('gifts', { kinds: three });
}
function next(w, c) {
  w.i++; w.phase = 'walk'; w.pt = 0;
  const act = min(4, Math.floor(w.i / 5));
  if (act > w.act) {
    w.act = act; w.phase = 'up'; w.bad.length = 0; const m = w.me; if (act < 4) planAct(w, c.rng, act);
    m.hp = max(m.hp, Math.ceil(m.most * 0.8)); if (m.hp < m.most) m.hp++; m.spare = true; w.atAct = { act, have: Object.entries(w.have).flatMap(([k, n]) => Array(n).fill(k)) };
    if (act === 3) { w.rules.dj = 0; w.rules.lawn = 0; w.rules.rocks = 0; }
    c.say('act', { act, title: ACTS[act]?.name ?? 'The honeymoon' });
  }
}
