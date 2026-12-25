// The rules: a round plate, things that want to be on it, and you. No page, no pictures, no clock.
import { GOODS, DEPTS, GIFTS, TWISTS, R, FLOORS, ROOF } from './goods.js';

const PI2 = Math.PI * 2, hyp = Math.hypot, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const G = 26;

export function begin({ rng, n, options }) {
  const d = clamp(options.start ?? 0, 0, DEPTS.length);
  const w = {
    me: { x: 0, y: 1.5, vx: 0, vy: 0, face: -Math.PI / 2, hearts: n.hearts, most: n.hearts, safe: 0, dash: 0, dashX: 0, dashY: -1, wait: 0, gun: 0, shotN: 0, firing: 0, brolly: 0, hurtT: 9 },
    gifts: {}, helpers: [], yo: 0,
    goods: [], balls: [], shots: [], marks: [], crates: [],
    d, floor: d * FLOORS, ph: 'ride', phT: 0, load: 0, limit: n.limit, speed: 0, rise: 0, heavy: false, groan: 0,
    lever: 1, lurch: 0, twists: [], spin: 0, wind: 0, beat: 0, packT: 1.2, packN: 0, half: false, bigId: 0, big: null,
    id: 1, off: 0, chain: { n: 0, t: 0, w: 0 }, best: 0, roofAt: null, fired: 0, usedLever: 0, usedDash: 0, t: 0, over: false, first: d === 0,
  };
  for (let i = 0; i < d * 2; i++) { const g = pickGift(w, rng); if (g) give(w, g, n); }        // presents for the floors you skipped
  w.me.hearts = w.me.most; arrive(w, rng, () => {});
  return w;
}

const dept = (w) => DEPTS[w.d] ?? DEPTS[(w.d * 5 + 2) % DEPTS.length];
const lv = (w, g) => w.gifts[g] ?? 0;
const tw = (w, name) => w.twists.includes(name);
const hard = (w) => (1 + w.d * 0.4) * 1.42 ** past(w);
const past = (w) => Math.max(0, w.d - DEPTS.length + 1);      // how far above the roof
const hurry = (w) => 1 + w.d * 0.045 + past(w) * 0.09;
const crowd = (w) => 1 + w.d * 0.24 + Math.max(0, w.d - 3) * 0.12 + past(w) * 0.2;                 // packs grow with every department

function arrive(w, rng, say) {
  const beyond = w.d >= DEPTS.length;
  w.ph = 'ride'; w.phT = 0; w.packT = w.d === 0 && w.t === 0 ? 0.4 : 1.4; w.packN = 0; w.half = false; w.bigId = 0; w.big = null; w.crates = [];
  w.twists = beyond ? rng.shuffle([...TWISTS]).slice(0, Math.min(5, 2 + ((w.d - DEPTS.length) >> 1))) : [DEPTS[w.d].twist].filter(Boolean);
  w.wind = rng() * PI2; w.beat = 0;
  say('arrive', { d: w.d, beyond });
  if (beyond && w.roofAt === null && w.t > 0 && w.d === DEPTS.length) { w.roofAt = w.t; say('roof', { t: w.t }); }
}
function pickGift(w, rng, not = null) { return rng.pick(Object.keys(GIFTS).filter((g) => g !== not && lv(w, g) < GIFTS[g].most)) ?? null; }
function give(w, g, n) {
  w.gifts[g] = lv(w, g) + 1;
  if (g === 'heart') { w.me.most++; w.me.hearts = w.me.most; }
  if (g === 'helper') w.helpers.push({ x: w.me.x, y: w.me.y, face: -1.57 });
}

export function make(w, k, x, y, more = {}) {
  const def = GOODS[k], big = def.does === 'big', hp = big ? def.hp * 1.4 ** past(w) : Math.max(1, Math.round(def.hp * (def.hp > 2 ? hard(w) : 1 + (hard(w) - 1) * 0.4)));
  const e = { id: w.id++, k, x, y, vx: 0, vy: 0, h: 0, vh: 0, hp, full: hp, st: 'up', t: 0, ai: '', aiT: 0.4 + (w.id % 7) * 0.13, face: 0, ax: 0, ay: 0, roll: 0, spin: 0, hitT: 9, stun: 0, blown: 0, hot: 0, ...more };
  w.goods.push(e); return e;
}
/** Things hop aboard together from one balcony, or from all round. */
function pack(w, k, count, rng, say) {
  const all = count > 6 && rng.chance(0.4), at = w.packN === 0 && w.d === 0 && w.t < 2 ? -Math.PI / 2 : rng() * PI2;
  for (let i = 0; i < count; i++) {
    const a = all ? at + (i / count) * PI2 : at + (i - (count - 1) / 2) * 0.17, land = R - 1.4 - (i % 2) * 1.1;
    make(w, k, Math.cos(a) * (R + 5), Math.sin(a) * (R + 5), { st: 'perch', t: -(i % 5) * 0.1, tx: Math.cos(a) * land, ty: Math.sin(a) * land, sx: Math.cos(a) * (R + 5), sy: Math.sin(a) * (R + 5), h: 1.6, face: a + Math.PI });
  }
  say('perch', { x: Math.cos(at) * (R + 4), y: Math.sin(at) * (R + 4), k, count });
}

export function step(w, o) {
  const { seats, n, dt, rng, say, end } = o, me = w.me, seat = seats[0];
  if (w.over) return;
  w.t += dt; w.phT += dt; me.hurtT += dt; me.safe = Math.max(0, me.safe - dt); me.wait = Math.max(0, me.wait - dt); w.lurch = Math.max(0, w.lurch - dt); me.brolly = Math.max(0, me.brolly - dt);
  const float = tw(w, 'float'), grav = G * (float ? 0.28 : 1), grip = tw(w, 'butter') ? 0.42 : float ? 0.5 : 1;

  // ---- the lift ----
  let load = 0; for (const e of w.goods) if (e.st !== 'fall' && e.st !== 'perch' && e.st !== 'leap') load += GOODS[e.k].w;
  w.load = load * 0.8 ** lv(w, 'helium');
  const k = w.load / w.limit, want = w.ph === 'express' ? 9 : k < 1 ? 1 - k * 0.92 : -clamp((k - 1) * 1.5, 0.12, 0.6);
  w.speed += (want - w.speed) * Math.min(1, dt * (w.ph === 'express' ? 1.6 : 3.2));
  if (w.lurch > 0.9) w.speed = -3;
  w.rise += w.speed * 4 * dt;
  const base = w.d * FLOORS, stop = base + FLOORS - 1;
  if (w.ph !== 'express') w.floor = clamp(w.floor + w.speed * n.climb * dt, base, stop);
  const was = w.heavy; w.heavy = w.ph !== 'express' && k >= 1;
  if (w.heavy && !was) say('heavy'); if (w.heavy && (w.groan -= dt) <= 0) { w.groan = 0.75; say('groan', {}); }

  // ---- what's wrong with it here ----
  w.spin += ((tw(w, 'turn') ? 0.42 : 0) - w.spin) * Math.min(1, dt);
  if (tw(w, 'wind')) w.wind += dt * 0.35;
  if (tw(w, 'thump')) { const b = w.beat; w.beat += dt / 2; if (Math.floor(b) !== Math.floor(w.beat)) { say('thump'); for (const e of w.goods) if (e.st === 'up' && !(GOODS[e.k].does === 'big' && e.hp > 0)) { const r = hyp(e.x, e.y) || 1; e.vh = 6; e.h = Math.max(e.h, 0.01); e.vx += e.x / r * 3.2; e.vy += e.y / r * 3.2; } } }

  // ---- who comes aboard ----
  const D = dept(w), beyond = w.d >= DEPTS.length;
  if (w.ph === 'ride') {
    w.packT -= dt;
    const room = w.load < w.limit * 1.1 && w.goods.length < 24 + w.d * 10;
    if (w.packT <= 0 && room) {
      const list = beyond ? rng.pick(DEPTS).packs : D.packs, [kind, many] = !beyond && D.first[w.packN] ? D.first[w.packN] : rng.pick(list);
      pack(w, kind, Math.max(1, Math.round(many * crowd(w))), rng, say);
      w.packN++; const part = (w.floor - base) / FLOORS; w.packT = D.every * 1 / (1 + past(w) * 0.2) * (1.12 - part * 0.5) * (w.d ? clamp(0.24 + w.load / w.limit, 0.24, 1.1) : 1);      // a light lift is a popular lift
      if (w.goods.length < 3) w.packT = Math.min(w.packT, 1.2);
    }
    if (w.goods.length === 0 && w.packT > 0.7) w.packT = 0.7;
    if (!w.half && w.floor > base + 2) { w.half = true; const g = pickGift(w, rng); if (g) drop(w, [g], say); }
    if (w.floor >= stop) {
      w.ph = 'big'; w.phT = 0; const kind = beyond ? rng.pick(DEPTS).big : D.big, a = -Math.PI / 2;
      const e = make(w, kind, 0, -(R + 5), { st: 'perch', t: -0.6, tx: 0, ty: -R * 0.55, sx: 0, sy: -(R + 5), h: 2, face: a + Math.PI }); w.bigId = e.id; w.packT = 6; say('bigIn', { k: kind, words: GOODS[kind].say });
    }
  } else if (w.ph === 'big') {
    w.packT -= dt; if (w.packT <= 0 && w.goods.length < 16 + w.d * 3 && w.big?.hp > 0) { const [kind, many] = rng.pick(D.packs); pack(w, kind, Math.max(1, Math.round(many * 0.6 * crowd(w))), rng, say); w.packT = Math.max(2.6, 6.5 - w.d * 0.5); }
  } else if (w.phT > 2.6 && (!w.crates.length || w.phT > 9)) { w.d++; w.floor = w.d * FLOORS; arrive(w, rng, say); }
  else if (w.ph === 'express') w.floor = Math.min((w.d + 1) * FLOORS, w.floor + dt * 0.4);

  // above the roof there's weather, and more of it with every department
  if (past(w) > 1 && w.ph !== 'express') { w.hail = (w.hail ?? 2) - dt; if (w.hail <= 0) { w.hail = 1.5 / (past(w) - 1) ** 1.8; const a = rng() * PI2, q = rng() * 3.4; w.marks.push({ x: me.x + me.vx * 0.4 + Math.cos(a) * q, y: me.y + me.vy * 0.4 + Math.sin(a) * q, r: 1.2 + rng() * 0.5, t: 0, long: 0.95, bolt: true }); say('mark', { x: me.x, y: me.y }); } }

  // ---- you ----
  const s = seat.stick('move'), wind = tw(w, 'wind'), gust = wind ? 3.4 + Math.sin(w.t * 1.7) * 1.6 : 0;
  if (seat.pressed('dash')) me.ask = 0.28; else me.ask = Math.max(0, (me.ask ?? 0) - dt);      // a press that comes early is kept
  if (me.ask > 0 && me.wait <= 0) {
    me.ask = 0;
    const l = s.len > 0.2 ? s.len : 0; me.dashX = l ? s.x / l : Math.cos(me.face); me.dashY = l ? s.y / l : Math.sin(me.face);
    me.dash = n.dashLong; me.wait = n.dashWait; w.usedDash++; say('dash', { x: me.x, y: me.y, dx: me.dashX, dy: me.dashY });
  }
  if (me.dash > 0) { me.dash -= dt; me.vx = me.dashX * n.dash; me.vy = me.dashY * n.dash; me.safe = Math.max(me.safe, 0.12); if (me.dash <= 0) { me.vx *= 0.42; me.vy *= 0.42; } }
  else { const pull = s.len > 0.1 ? n.push : n.brake; me.vx += clamp(s.x * n.speed - me.vx, -pull * dt, pull * dt); me.vy += clamp(s.y * n.speed - me.vy, -pull * dt, pull * dt); if (wind) { me.vx += Math.cos(w.wind) * gust * 0.9 * dt; me.vy += Math.sin(w.wind) * gust * 0.9 * dt; } }
  me.x += me.vx * dt; me.y += me.vy * dt;
  if (w.spin) { const c = Math.cos(w.spin * dt), q = Math.sin(w.spin * dt); [me.x, me.y] = [me.x * c - me.y * q, me.x * q + me.y * c]; }
  const mr = hyp(me.x, me.y); if (mr > R - 0.5) { me.x *= (R - 0.5) / mr; me.y *= (R - 0.5) / mr; }

  // where to, and whether to fire
  const aim = seat.aim('aim', me.x, me.y); let fire = seat.down('fire') || (aim && seat.device !== 'keys' && aim.len > 0.3);
  let fx = Math.cos(me.face), fy = Math.sin(me.face);
  if (aim) { fx = aim.x; fy = aim.y; } else if (s.len > 0.2 && !seat.assist) { fx = s.x / s.len; fy = s.y / s.len; }
  if (seat.assist && !aim) { let best = null, bd = 12; for (const e of w.goods) if ((e.st === 'up' || e.st === 'down') && !(e.st === 'down' && GOODS[e.k].does !== 'big')) { const d = hyp(e.x - me.x, e.y - me.y); if (d < bd) { bd = d; best = e; } } if (best) { fx = (best.x - me.x) / bd; fy = (best.y - me.y) / bd; fire = true; } }
  if (aim || seat.assist) {                               // a near miss is a hit: the aim leans toward what it almost points at
    let off = seat.device === 'keys' ? 0.07 : 0.2, to = null;
    for (const e of w.goods) if (e.st === 'up' || e.st === 'down') { const dx = e.x - me.x, dy = e.y - me.y, d = hyp(dx, dy) || 1, a = Math.abs(Math.atan2(fx * dy - fy * dx, fx * dx + fy * dy)); if (a < off && d < 16) { off = a; to = [dx / d, dy / d]; } }
    if (to) { fx = fx * 0.3 + to[0] * 0.7; fy = fy * 0.3 + to[1] * 0.7; const l = hyp(fx, fy); fx /= l; fy /= l; }
  }
  me.face = Math.atan2(fy, fx); me.firing = Math.max(0, me.firing - dt); me.gun -= dt;
  if (fire && me.gun <= 0 && me.dash <= 0) {
    me.gun = Math.max(0, me.gun) + 1 / (n.rate * 1.32 ** lv(w, 'quick')); me.firing = 0.14; w.fired++; me.shotN++;
    const f = lv(w, 'fan'), bl = lv(w, 'bowl'), bowl = bl && me.shotN % [9, 7, 5, 3][bl] === 0;
    const from = (x, y, a, weak) => { for (let i = -f; i <= f; i++) ball(w, x, y, a + i * 0.15, n, bowl && i === 0, weak); };
    from(me.x, me.y, me.face); const b = lv(w, 'back'); if (b > 0) ball(w, me.x, me.y, me.face + Math.PI, n); if (b > 1) { ball(w, me.x, me.y, me.face + 1.57, n); ball(w, me.x, me.y, me.face - 1.57, n); }
    for (const h of w.helpers) ball(w, h.x, h.y, h.face, n);
    me.vx -= fx * n.kick * (bowl ? 3 : 1); me.vy -= fy * n.kick * (bowl ? 3 : 1); say('fire', { x: me.x, y: me.y, a: me.face, bowl, i: me.shotN, many: 1 + f * 2 });
  }
  w.helpers.forEach((h, i) => { const a = me.face + Math.PI + (i ? -0.9 : 0.9), tx = me.x + Math.cos(a) * 1.9, ty = me.y + Math.sin(a) * 1.9; h.x += (tx - h.x) * Math.min(1, dt * 7); h.y += (ty - h.y) * Math.min(1, dt * 7); let bd = 13, b = null; for (const e of w.goods) if (e.st === 'up') { const d = hyp(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; b = e; } } h.face = b ? Math.atan2(b.y - h.y, b.x - h.x) : me.face; });

  // the lever
  if (seat.pressed('lever')) {
    if (w.lever >= 1) {
      w.lever = 0; w.lurch = 1.15; w.usedLever++; w.shots.length = 0; say('lurch');
      for (const e of w.goods) if (e.st === 'up' || e.st === 'down') {
        const r = hyp(e.x, e.y) || 1, big = GOODS[e.k].does === 'big', p = big ? 1.5 : 3.5 + 3.5 * (r / R);
        e.vx += e.x / r * p; e.vy += e.y / r * p; e.vh = big ? 5 : 8.5 + (e.id % 5) * 0.7; e.h = Math.max(e.h, 0.05); e.stun = big ? 1.2 : 2.1; e.ai = ''; e.aiT = 1.2; e.airy = 1; hit(w, e, big ? 9 : 1, 0, 0, 0, o);
      }
    } else say('notyet');
  }

  // ---- balls ----
  const grow = lv(w, 'dough'), popR = lv(w, 'pop') ? 1.3 + 0.55 * lv(w, 'pop') : 0;
  for (const b of w.balls) {
    b.t += dt; if (wind) { b.vx += Math.cos(w.wind) * gust * 1.6 * dt; b.vy += Math.sin(w.wind) * gust * 1.6 * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt; const r = b.r * (1 + (grow ? Math.min(0.55 + grow * 0.35, b.t * (1.4 + grow * 1.1)) : 0)); b.now = r;
    if (b.t > b.life || hyp(b.x, b.y) > R + 5) { b.dead = true; continue; }
    for (const q of w.shots) if (!q.dead && hyp(q.x - b.x, q.y - b.y) < r + q.r + 0.1) { q.dead = true; say('swat', { x: q.x, y: q.y }); if (!b.bowl) b.dead = true; }
    if (b.dead) continue;
    for (const e of w.goods) {
      if (e.st === 'perch' || e.st === 'leap' || e.st === 'fall' || (e.st === 'loose' && b.t < 0.15) || b.last === e.id) continue;
      const er = GOODS[e.k].r, dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy > (er + r + 0.12) ** 2) continue;
      const l = hyp(b.vx, b.vy) || 1, away = hyp(dx, dy) || 1, ux = b.vx / l * 0.8 + dx / away * 0.2, uy = b.vy / l * 0.8 + dy / away * 0.2;
      if (b.bowl) { if (b.seen.includes(e.id)) continue; b.seen.push(e.id); hit(w, e, 5, ux, uy, n.power * 3, o); say('bowl', { x: b.x, y: b.y }); continue; }
      hit(w, e, 1 + (grow ? b.t * 1.2 : 0), ux, uy, n.power * (1 + (r / b.r - 1) * 0.7), o); b.last = e.id;
      if (popR) splash(w, b.x, b.y, popR, 1, n.power * 0.8, o, e.id, true);
      if (b.hops > 0) { b.hops--; let bd = 7.5, to = null; for (const q of w.goods) if (q.id !== e.id && q.st === 'up') { const d = hyp(q.x - b.x, q.y - b.y); if (d < bd) { bd = d; to = q; } } if (to) { b.vx = (to.x - b.x) / bd * l; b.vy = (to.y - b.y) / bd * l; b.t = Math.min(b.t, b.life - 0.4); say('hop', { x: b.x, y: b.y }); break; } }
      b.dead = true; break;
    }
  }
  w.balls = w.balls.filter((b) => !b.dead);

  // ---- yo-yos ----
  const yo = lv(w, 'yoyo') * 2; w.yo += dt * 4.2;
  for (let i = 0; i < yo; i++) {
    const a = w.yo + (i / yo) * PI2, rr = 2.7 + Math.sin(w.yo * 0.7) * 0.7, x = me.x + Math.cos(a) * rr, y = me.y + Math.sin(a) * rr;
    for (const e of w.goods) if ((e.st === 'up' || e.st === 'down') && w.t - (e.yoT ?? -9) > 0.35 && hyp(e.x - x, e.y - y) < GOODS[e.k].r + 0.5) { e.yoT = w.t; const l = hyp(e.x - me.x, e.y - me.y) || 1; hit(w, e, 2, (e.x - me.x) / l, (e.y - me.y) / l, n.power * 1.5, o); }
    for (const q of w.shots) if (hyp(q.x - x, q.y - y) < 0.7) q.dead = true;
  }

  // ---- goods ----
  for (const e of w.goods) if (!e.gone) one(w, e, o, { grav, grip, gust, wind });
  apart(w);
  // tumbling things bowl others over
  for (const e of w.goods) if (e.st === 'loose' && !e.gone && e.h < 1.8) {
    const v = hyp(e.vx, e.vy), er = GOODS[e.k].r; if (v < 4) continue;
    for (const q of w.goods) if (q !== e && (q.st === 'up' || q.st === 'down') && q.id !== e.lastHit && hyp(q.x - e.x, q.y - e.y) < er + GOODS[q.k].r) {
      e.lastHit = q.id; const l = hyp(q.x - e.x, q.y - e.y) || 1; hit(w, q, GOODS[e.k].w >= 2 ? 3 : 2, e.vx / v * 0.6 + (q.x - e.x) / l * 0.4, e.vy / v * 0.6 + (q.y - e.y) / l * 0.4, n.power * (0.8 + GOODS[e.k].w * 0.35), o); e.vx *= 0.84; e.vy *= 0.84; say('knock', { x: q.x, y: q.y, k: q.k });
      if (e.hot || GOODS[e.k].does === 'bomb' || GOODS[e.k].blows) { boom(w, e, o); break; }
    }
  }
  w.goods = w.goods.filter((e) => !e.gone);
  w.big = w.goods.find((e) => e.id === w.bigId) ?? null;

  // ---- their shots, and marks on the floor ----
  for (const q of w.shots) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (hyp(q.x, q.y) > R + 6 || q.t > 6) q.dead = true; else if (hyp(q.x - me.x, q.y - me.y) < q.r + 0.42) { if (me.dash > 0) q.dead = true; else if (hurt(w, q.vx, q.vy, o)) q.dead = true; } }
  w.shots = w.shots.filter((q) => !q.dead);
  for (const m of w.marks) { m.t += dt; if (m.t >= m.long && !m.done) { m.done = true; if (m.bolt) { say('bolt', { x: m.x, y: m.y, r: m.r }); if (hyp(m.x - me.x, m.y - me.y) < m.r + 0.3) hurt(w, me.x - m.x, me.y - m.y, o); splash(w, m.x, m.y, m.r + 0.5, 2, n.power * 1.2, o); } } }
  w.marks = w.marks.filter((m) => !m.done);

  // ---- presents ----
  for (const c of w.crates) { c.t += dt; if (c.t > 0.5 && hyp(c.x - me.x, c.y - me.y) < 1.5) { give(w, c.g, n); say('gift', { g: c.g, x: c.x, y: c.y, n: lv(w, c.g) }); w.crates = []; break; } if (w.spin) { const co = Math.cos(w.spin * dt), q = Math.sin(w.spin * dt); [c.x, c.y] = [c.x * co - c.y * q, c.x * q + c.y * co]; } }

  if (w.chain.t > 0 && (w.chain.t -= dt) <= 0) { if (w.chain.n >= 4) say('chain', { n: w.chain.n }); w.best = Math.max(w.best, w.chain.n); w.chain.n = 0; }
  if (me.hearts <= 0) { w.over = true; w.best = Math.max(w.best, w.chain.n); say('dead', { x: me.x, y: me.y }); end({ won: w.d >= DEPTS.length + ((o.options.start ?? 0) >= DEPTS.length ? 1 : 0), score: Math.floor(w.floor) + 1, floor: Math.floor(w.floor) + 1, d: w.d, off: w.off, best: w.best, roofAt: w.roofAt, start: o.options.start ?? 0 }); }
}

function ball(w, x, y, a, n, bowl = false) {
  const v = bowl ? n.ball * 0.72 : n.ball;
  w.balls.push({ x: x + Math.cos(a) * 0.95, y: y + Math.sin(a) * 0.95, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: bowl ? 0.75 : 0.32, now: bowl ? 0.75 : 0.32, t: 0, life: 0.85, hops: bowl ? 0 : (w.gifts.hops ?? 0) * 2, bowl, seen: [], last: 0, dead: false });
}
function drop(w, list, say) { list.forEach((g, i) => { const a = Math.atan2(w.me.y, w.me.x) + Math.PI, x = list.length > 1 ? (i ? 3.4 : -3.4) : Math.cos(a) * 3.2, y = list.length > 1 ? -1.5 : Math.sin(a) * 3.2; w.crates.push({ g, x, y, t: 0 }); }); say('crates', { n: list.length }); }

/** Everything that hurts or shoves goods goes through here. */
function hit(w, e, dmg, ux, uy, power, o) {
  if (e.st === 'fall' || e.st === 'perch' || e.st === 'leap' || e.gone) return;
  const def = GOODS[e.k], big = def.does === 'big', light = (e.h > 0.3 && e.airy ? 2.4 : 1) * 1.18 ** (w.gifts.helium ?? 0);
  if (power) { const p = power * light / (big ? (e.hp > 0 ? 26 : 2.6) : Math.max(0.7, def.w) ** 0.75); e.vx += ux * p; e.vy += uy * p; }
  e.hitT = 0; o.say('hit', { x: e.x, y: e.y, k: e.k, mat: def.mat, ux, uy, id: e.id });
  if (e.st === 'loose') { return; }
  const had = e.hp; e.hp = Math.max(0, e.hp - dmg); if (!big && dmg) e.stun = Math.max(e.stun, 0.12);
  if (e.hp > 0 || had <= 0) return;
  e.hp = 0;
  if (big) { e.st = 'down'; e.t = 0; e.ai = ''; o.say('bigDown', { x: e.x, y: e.y, k: e.k }); splash(w, e.x, e.y, 5, 2, o.n.power * 1.4, o, e.id); w.shots.length = 0; }
  else loose(w, e, ux, uy, o);
}
function loose(w, e, ux, uy, o) {
  const def = GOODS[e.k], l = hyp(ux, uy), r = hyp(e.x, e.y) || 1; if (l < 0.1) { ux = e.x / r; uy = e.y / r; } else { ux /= l; uy /= l; }
  const v = o.n.launch * (def.w > 3 ? 0.82 : 1) + o.rng() * 3; e.st = 'loose'; e.t = 0; e.vx = ux * v; e.vy = uy * v; e.vh = 4 + o.rng() * 3.5; e.h = Math.max(e.h, 0.05); e.spin = (o.rng() - 0.5) * 16; e.lastHit = 0; if (w.twists.includes('bang')) e.hot = 1;
  o.say('ko', { x: e.x, y: e.y, k: e.k, mat: def.mat, ux, uy });
  if (def.into) for (const [i, k] of def.into.entries()) { const a = Math.atan2(uy, ux) + Math.PI + (i - (def.into.length - 1) / 2) * 1.1; make(w, k, e.x + Math.cos(a) * 0.7, e.y + Math.sin(a) * 0.7, { vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, vh: 5, h: 0.1, stun: 0.5 }); }
}
function splash(w, x, y, rad, dmg, power, o, not = 0, soft = false) {
  for (const e of [...w.goods]) if (e.id !== not) { const dx = e.x - x, dy = e.y - y, d = hyp(dx, dy); if (d < rad + GOODS[e.k].r) hit(w, e, dmg, dx / (d || 1), dy / (d || 1), power * (1 - 0.5 * d / (rad + 1)), o); }
  if (soft) o.say('pop', { x, y, r: rad });
}
function boom(w, e, o) {
  if (e.gone) return; e.gone = true; const rad = GOODS[e.k].does === 'bomb' ? 3.4 : 2.6; o.say('boom', { x: e.x, y: e.y, r: rad, k: e.k }); count(w, e, o);
  splash(w, e.x, e.y, rad, 3, o.n.power * 2, o, e.id);
  if (e.angry && hyp(e.x - w.me.x, e.y - w.me.y) < rad) hurt(w, w.me.x - e.x, w.me.y - e.y, o);
}
function count(w, e, o) { w.off++; w.chain.n++; w.chain.t = 0.6; w.lever = Math.min(1, w.lever + 1 / o.n.charge); if (w.chain.n >= 4) o.say('chainUp', { n: w.chain.n }); }
function hurt(w, dx, dy, o) {
  const me = w.me; if (me.safe > 0) return false; const l = hyp(dx, dy) || 1;
  me.safe = 1.6; splash(w, me.x, me.y, 3.6, 1, o.n.power * 2.2, o); w.shots = w.shots.filter((q) => hyp(q.x - me.x, q.y - me.y) > 4);
  if ((w.gifts.umbrella ?? 0) && me.brolly <= 0) { me.brolly = [0, 16, 11, 7][w.gifts.umbrella]; o.say('brolly', { x: me.x, y: me.y }); return true; }
  me.hearts--; me.hurtT = 0; me.vx = dx / l * 13; me.vy = dy / l * 13; o.say('hurt', { x: me.x, y: me.y, left: me.hearts }); return true;
}
function shoot(w, x, y, a, v, o, r = 0.34) { v *= hurry(w); w.shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, t: 0, dead: false }); }

function one(w, e, o, { grav, grip, gust, wind }) {
  const { dt, rng, say, n } = o, def = GOODS[e.k], me = w.me, big = def.does === 'big'; e.t += dt; e.hitT += dt;
  if (e.st === 'perch') { e.x = e.sx; e.y = e.sy; e.h = 1.6 + Math.abs(Math.sin(e.t * 9)) * 0.35; if (e.t > 0.55) { e.st = 'leap'; e.t = 0; } return; }
  if (e.st === 'leap') { const q = Math.min(1, e.t / 0.6); e.x = e.sx + (e.tx - e.sx) * q; e.y = e.sy + (e.ty - e.sy) * q; e.h = 1.6 * (1 - q) + Math.sin(q * Math.PI) * 2.6; if (q >= 1) { e.st = 'up'; e.t = 0; e.h = 0; e.aiT = 0.35 + rng() * 0.4; if (w.first && w.off < 6 && !big) e.stun = 1.1 + rng() * 0.5; say('land', { x: e.x, y: e.y, k: e.k, w: def.w }); if (big) { splash(w, e.x, e.y, 4, 1, n.power * 2, o, e.id); say('thud', { x: e.x, y: e.y }); } } return; }
  if (e.st === 'fall') { e.vh -= G * 0.75 * dt; e.h += e.vh * dt; e.x += e.vx * dt; e.y += e.vy * dt; const r = hyp(e.x, e.y); if (r > R + 3.6) { e.x *= (R + 3.6) / r; e.y *= (R + 3.6) / r; e.vx *= -0.3; e.vy *= -0.3; } if (e.h < -60) e.gone = true; return; }

  // on the plate, or in the air above it
  if (w.spin) { const c = Math.cos(w.spin * dt), q = Math.sin(w.spin * dt); [e.x, e.y] = [e.x * c - e.y * q, e.x * q + e.y * c]; }
  const fly = def.does === 'fly' || e.k === 'Storm', air = e.h > 0.02 && !fly; e.stun = Math.max(0, e.stun - dt);
  if (e.h > 0 || e.vh > 0) { e.vh -= grav * (e.airy ? 0.5 : 1) * dt; e.h += e.vh * dt; if (e.h <= 0) { e.h = 0; if (e.st === 'loose' && e.vh < -4) { e.vh *= -0.42; } else { if (e.airy || def.does === 'hop') say('land', { x: e.x, y: e.y, k: e.k, w: def.w }); e.vh = 0; } if (!(e.vh > 0)) e.airy = 0; } }
  const drag = (e.st === 'loose' ? (air ? 0.4 : 5.5 * grip) : e.st === 'down' ? 7 * grip : (air ? 2 : 26 * grip)) * dt, v = hyp(e.vx, e.vy); if (v > 0) { const q = Math.max(0, v - drag) / v; e.vx *= q; e.vy *= q; }
  if (wind) { const p = gust * (fly ? 0.3 : air || e.st === 'loose' ? 2 : 0) * dt; e.vx += Math.cos(w.wind) * p; e.vy += Math.sin(w.wind) * p; }
  let wx = 0, wy = 0; const dx = me.x - e.x, dy = me.y - e.y, d = hyp(dx, dy) || 1, r = hyp(e.x, e.y);
  if (e.st === 'loose') {
    e.roll += e.spin * dt;
    if (v < 1.4 && !air) { if (def.does === 'bomb' || def.blows || e.hot) { boom(w, e, o); return; } e.st = 'up'; e.hp = Math.max(1, Math.ceil(e.full * 0.4)); e.stun = 1.4; e.roll = 0; say('upagain', { x: e.x, y: e.y }); }
  } else if (e.st === 'down') { e.roll = Math.min(1, e.t * 4) * 0.5; if (e.t > 9) { e.st = 'up'; e.hp = Math.ceil(e.full * 0.25); e.ai = ''; e.aiT = 1; e.roll = 0; say('bigIn', { k: e.k, words: def.say, again: true }); } }
  else if (e.stun <= 0 && !(air && def.does !== 'hop')) {
    if (def.does !== 'spin') e.face = turnTo(e.face, Math.atan2(dy, dx), dt * (big ? 3 : 9)); e.aiT -= dt; [wx, wy] = think(w, e, def, o, dx / d, dy / d, d, r);
  }
  e.x += (e.vx + wx) * dt; e.y += (e.vy + wy) * dt;
  const now = hyp(e.x, e.y), out = R + 0.15;
  if (now > out - def.r * 0.4) {
    const shoved = e.st !== 'up' || v > 3.2 || (e.ai === 'go' && !big);
    if (e.st === 'up' && !shoved) { const m = (out - def.r * 0.4) / now; e.x *= m; e.y *= m; }
    else if (big && e.hp > 0) { const m = (out - def.r * 0.4) / now; e.x *= m; e.y *= m; e.vx *= -0.2; e.vy *= -0.2; }
    else if (now > out + (big ? 0.2 : 0)) {
      if (e.hot || (def.blows && e.st === 'loose')) say('bang', { x: e.x, y: e.y });
      const q = hyp(e.vx + wx, e.vy + wy); e.vx = (e.vx + wx) * (q > 9 ? 9 / q : 1); e.vy = (e.vy + wy) * (q > 9 ? 9 / q : 1); if (q < 3) { e.vx += e.x / now * 3; e.vy += e.y / now * 3; }
      e.st = 'fall'; e.t = 0; e.spin ||= (rng() - 0.5) * 10; count(w, e, o); say('off', { id: e.id, x: e.x, y: e.y, k: e.k, w: def.w, big, mat: def.mat });
      if (big) { w.ph = 'express'; w.phT = 0; w.shots.length = 0; w.marks.length = 0; sweep(w, o); const a = pickGift(w, rng), b = pickGift(w, rng, a); drop(w, [a, b].filter(Boolean), say); if (w.me.hearts < w.me.most) { w.me.hearts = Math.min(w.me.most, w.me.hearts + (w.d < 2 ? 2 : 1)); say('heal'); } say('express', { k: e.k }); }
      return;
    }
  }
  // touching you
  if (e.st === 'up' && e.stun <= 0 && e.h < 1 && (d < def.r + 0.42 || (def.moons && Math.abs(d - 2.1) < 0.35 && moonNear(w, e, def, dx, dy))) && !fly) { if (me.dash > 0) ram(w, e, o); else hurt(w, dx, dy, o); }
  else if (me.dash > 0 && e.h < 2 && d < def.r + 0.9 && e.ramT !== w.usedDash) ram(w, e, o);
}
function ram(w, e, o) { if (e.ramT === w.usedDash) return; e.ramT = w.usedDash; const big = GOODS[e.k].does === 'big'; hit(w, e, big ? 3 : 3, w.me.dashX, w.me.dashY, o.n.power * (big ? 4 : 2.6), o); o.say('ram', { x: e.x, y: e.y }); if (big) { w.me.vx = -w.me.dashX * 6; w.me.vy = -w.me.dashY * 6; w.me.dash = 0; w.me.safe = Math.max(w.me.safe, 0.35); } }
const moonNear = (w, e, def, dx, dy) => { for (let i = 0; i < def.moons; i++) { const a = e.t * 2.1 + (i / def.moons) * PI2; if (hyp(Math.cos(a) * 2.1 - dx, Math.sin(a) * 2.1 - dy) < 0.62) return true; } return false; };
/** The Big One went over and the lift shot up: whoever is left goes too. */
function sweep(w, o) { for (const e of w.goods) if (e.st === 'up' || e.st === 'down' || e.st === 'loose') { const r = hyp(e.x, e.y) || 1, a = r < 1 ? o.rng() * PI2 : Math.atan2(e.y, e.x); e.st = 'loose'; e.t = 0; e.vx = Math.cos(a) * 15; e.vy = Math.sin(a) * 15; e.vh = 9; e.h = 0.1; e.spin = 9; e.hot = 0; } else if (e.st === 'perch' || e.st === 'leap') e.gone = true; }
const turnTo = (a, b, k) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -k, k);

/** What a thing does with itself. Answers how it walks. */
function think(w, e, def, o, ux, uy, d, r) {
  const { rng, say, dt } = o, sp = def.speed * hurry(w), me = w.me;
  switch (def.does) {
    case 'walk': return [ux * sp, uy * sp];
    case 'swarm': { const a = Math.atan2(uy, ux) + Math.sin(e.t * 3 + e.id * 1.7) * 0.75 * Math.min(1, d / 5); return [Math.cos(a) * sp, Math.sin(a) * sp]; }
    case 'charge':
      if (e.ai === 'wind') { if (e.aiT <= 0) { e.ai = 'go'; e.aiT = 0.62; say('charge', { x: e.x, y: e.y }); } return [-e.ax * 1.2, -e.ay * 1.2]; }
      if (e.ai === 'go') { if (e.aiT <= 0) { e.ai = ''; e.aiT = 1.1 + rng() * 0.6; } return [e.ax * 15 * hurry(w), e.ay * 15 * hurry(w)]; }
      if (d < 7.5 && e.aiT <= 0) { e.ai = 'wind'; e.aiT = 0.6; e.ax = ux; e.ay = uy; say('windup', { x: e.x, y: e.y }); return [0, 0]; }
      return d > 4 ? [ux * sp, uy * sp] : [0, 0];
    case 'spit': {
      if (e.ai === 'aim') { if (e.aiT <= 0) { e.ai = ''; e.aiT = def.every * (0.8 + rng() * 0.4); const a = Math.atan2(uy, ux), k = def.shots; for (let i = 0; i < k; i++) shoot(w, e.x + ux * 0.7, e.y + uy * 0.7, a + (k > 1 ? (i / (k - 1) - 0.5) * def.round : 0), k > 4 ? 5.6 : 7.4, o); say('spit', { x: e.x, y: e.y, k: e.k }); } return [0, 0]; }
      if (e.aiT <= 0) { e.ai = 'aim'; e.aiT = 0.45; }
      const side = e.id % 2 ? 1 : -1, near = d < 5 ? -1 : d > 8 ? 1 : 0; return [(ux * near - uy * side * 0.6) * sp, (uy * near + ux * side * 0.6) * sp];
    }
    case 'hop':
      if (e.h > 0 && e.ai === 'go') return [e.ax, e.ay];
      if (e.ai === 'go') { e.ai = ''; e.aiT = 0.55 + rng() * 0.4; }
      if (e.aiT <= 0 && e.h <= 0) { const go = Math.min(d, 4.6), long = 2 * 9.5 / (G * (w.twists.includes('float') ? 0.28 : 1)); e.ai = 'go'; e.vh = 9.5; e.h = 0.03; e.ax = ux * go / long; e.ay = uy * go / long; w.marks.push({ x: e.x + ux * go, y: e.y + uy * go, r: def.r + 0.25, t: 0, long }); say('jump', { x: e.x, y: e.y, k: e.k }); }
      return [0, 0];
    case 'bomb':
      if (e.ai === 'lit') { if (e.aiT <= 0) { e.angry = 1; boom(w, e, o); } return [0, 0]; }
      if (d < 1.9 && !(w.me.safe > 0.5)) { e.ai = 'lit'; e.aiT = 0.75; say('lit', { x: e.x, y: e.y }); }
      return [ux * sp, uy * sp];
    case 'spin': {
      e.face += dt * 3.4; if (e.aiT <= 0) { e.aiT = 0.3; shoot(w, e.x + Math.cos(e.face), e.y + Math.sin(e.face), e.face, 5.4, o, 0.3); say('fizz', { x: e.x, y: e.y }); }
      const to = R * 0.6, a = Math.atan2(e.y, e.x) + 0.5, x = Math.cos(a) * to - e.x, y = Math.sin(a) * to - e.y, l = hyp(x, y) || 1; return [x / l * sp, y / l * sp];
    }
    case 'fly': e.h = 2.3; if (e.aiT <= 0) { e.aiT = 2.6 + rng(); w.marks.push({ x: me.x + me.vx * 0.3, y: me.y + me.vy * 0.3, r: 1.25, t: 0, long: 0.95, bolt: true, from: e.id }); say('mark', { x: me.x, y: me.y }); } return d > 1.5 ? [ux * sp, uy * sp] : [-uy * sp, ux * sp];
    case 'big': return bigDoes(w, e, def, o, ux, uy, d, sp);
  }
  return [0, 0];
}
function bigDoes(w, e, def, o, ux, uy, d, sp) {
  const { rng, say, dt } = o, beyond = 1 + w.d * 0.05, A = e.ai; if (e.k === 'Storm') e.h = 1.1;
  if (A === '') { if (e.aiT <= 0) { e.step = (e.step ?? -1) + 1; e.next = def.moves[e.step % def.moves.length]; e.ai = 'ready'; e.aiT = 0.8 - Math.min(0.25, w.d * 0.03); e.ax = ux; e.ay = uy; say('windup', { x: e.x, y: e.y, big: true, move: e.next }); } return [ux * sp, uy * sp]; }
  if (A === 'ready') { if (e.next === 'charge') { e.ax = ux; e.ay = uy; } if (e.aiT <= 0) { e.ai = e.next; e.aiT = { charge: 0.85, ring: 0.7, fan: 1.5, spray: 2.6, bolts: 1.4, call: 0.4 }[e.next]; e.n = 0; if (e.next === 'ring') { e.vh = 9; e.h = 0.05; } if (e.next === 'charge') say('charge', { x: e.x, y: e.y, big: true }); } return [-ux * 0.6, -uy * 0.6]; }
  const done = () => { e.ai = ''; e.aiT = 1.5 - Math.min(0.5, w.d * 0.06); };
  if (A === 'charge') { if (e.aiT <= 0) done(); return [e.ax * 12, e.ay * 12]; }
  if (A === 'ring') { if (e.h <= 0) { const c = 13 + w.d; for (let i = 0; i < c; i++) shoot(w, e.x, e.y, (i / c) * PI2 + e.t, 6.2, o); say('thud', { x: e.x, y: e.y }); e.n++; if (e.n > 1) done(); else { e.vh = 9; e.h = 0.05; } } return [ux * 3, uy * 3]; }
  if (A === 'fan') { const at = Math.floor((1.5 - e.aiT) / 0.5); const easy = w.d === 0, k = easy ? 1 : 2; if (at > e.n - 1 && e.n < (easy ? 1 : 3)) { e.n++; const a = Math.atan2(uy, ux); for (let i = -k; i <= k; i++) shoot(w, e.x + ux * 1.6, e.y + uy * 1.6, a + i * (easy ? 0.42 : 0.28), (easy ? 5 : 6.6) * beyond, o); say('spit', { x: e.x, y: e.y, k: e.k }); } if (e.aiT <= 0) done(); return [0, 0]; }
  if (A === 'spray') { e.face += dt * 2.2; e.n += dt; if (e.n > 0.14) { e.n = 0; const arms = 2 + (w.d > 4 ? 1 : 0); for (let i = 0; i < arms; i++) shoot(w, e.x, e.y, e.face * 1.4 + (i / arms) * PI2, 6, o); say('fizz', { x: e.x, y: e.y }); } if (e.aiT <= 0) done(); return [0, 0]; }
  if (A === 'bolts') { const at = Math.floor((1.4 - e.aiT) / 0.28); if (at > e.n - 1) { e.n++; const m = w.me, a = rng() * PI2, q = e.n % 2 ? 0 : 2.4; w.marks.push({ x: m.x + m.vx * 0.35 + Math.cos(a) * q, y: m.y + m.vy * 0.35 + Math.sin(a) * q, r: 1.35, t: 0, long: 0.95, bolt: true, from: e.id }); say('mark', { x: m.x, y: m.y }); } if (e.aiT <= 0) done(); return [ux * sp, uy * sp]; }
  if (A === 'call') { if (e.aiT <= 0) { pack(w, def.calls, 4 + Math.floor(w.d / 2), rng, say); done(); } return [0, 0]; }
  return [0, 0];
}
/** Nobody stands inside anybody. */
function apart(w) {
  const g = w.goods, m = g.length;
  for (let i = 0; i < m; i++) { const a = g[i]; if (a.st !== 'up' && a.st !== 'down') continue; const ar = GOODS[a.k].r, aw = GOODS[a.k].w; for (let j = i + 1; j < m; j++) { const b = g[j]; if (b.st !== 'up' && b.st !== 'down') continue; const dx = b.x - a.x, dy = b.y - a.y, s = (ar + GOODS[b.k].r) * 0.95; if (dx > s || dx < -s || dy > s || dy < -s) continue; const d2 = dx * dx + dy * dy; if (d2 >= s * s || d2 === 0) continue; const d = Math.sqrt(d2), p = (s - d) * 0.35, bw = GOODS[b.k].w, k = bw / (aw + bw); a.x -= dx / d * p * k; a.y -= dy / d * p * k; b.x += dx / d * p * (1 - k); b.y += dy / d * p * (1 - k); } }
}
