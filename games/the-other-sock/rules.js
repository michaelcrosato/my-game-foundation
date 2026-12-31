// The Other Sock, the rules. You are red. Everything white that you touch is pink from then on.
import { moveBody, newBody } from '../../shelf/platform.js';
import { LEVELS, yard, W, H } from './levels.js';

const { min, max, abs, sin, cos, hypot, PI, sign } = Math, clamp = (v, a, b) => min(b, max(a, v));
const PEG = 0.12;                                          // how far over the head the peg's teeth are

function load(w, i) {
  const { L, whites } = yard(i), [x, y] = L.start;
  w.level = i; w.mode = 'play'; w.clock = 0; w.t = 0; w.time = 0; w.moved = false; w.falls = 0; w.row = 0; w.wind = 0; w.soon = 0;
  w.me = { ...newBody(x, y - 3.2, 0.8, 1.15), vy: 2, face: x > 14 ? -1 : 1, float: 0, puffed: false, wet: 0, drip: 0, wire: -1, slide: 0, speed: 0, free: 0, back: null, air: 0, sprang: 9, blow: 0, hot: 0 };
  w.safe = { x, y };
  w.whites = whites.map((o) => ({ ...o })); w.pink = 0;
  w.lines = (L.lines ?? []).map(([a, ly, b]) => ({ x: a, y: ly, w: b - a, sag: 0, v: 0, on: false, blow: 0, since: 9 }));
  w.awnings = (L.awnings ?? []).map(([a, ay, aw]) => ({ x: a, y: ay, w: aw, hit: 9, hard: 0, at: 0 }));
  w.cats = (L.cats ?? []).map(([a, b, cy, asleep], id) => ({ id, x: asleep ? (a + b) / 2 : a, y: cy, a, b, dir: 1, asleep: !!asleep, stun: 0, angry: 0, pink: 0 }));
  w.moths = (L.moths ?? []).map(([a, b, c, d, s], id) => ({ id, a, b, c, d, s, x: a, y: b, dead: 0 }));
  w.doves = (L.doves ?? []).map(([cx, cy, rx, ry, s], id) => ({ id, cx, cy, rx, ry, s, x: cx, y: cy, dir: 1, dip: 0, pink: 0 }));
  w.boats = (L.boats ?? []).map(([a, b, by, bw, s]) => ({ a, b, x: a, y: by, w: bw, h: 0.7, vx: 0, vy: 0, s, ledge: true }));
  w.pots = (L.pots ?? []).map(([px, py]) => ({ x: px, y: py, vx: 0, vy: 0, state: 0, turn: 0 }));
  w.drops = [];
  w.twin = { x: L.twin[0], y: L.twin[1], k: 0, fly: null, pegs: whites.length, tug: 0 };
}

export function begin({ options }) {
  const w = { only: options.only ? 1 : 0, all: 0, done: [] };
  load(w, clamp(options.level | 0, 0, LEVELS.length - 1));
  return w;
}

export function step(w, { seats: [seat], n, dt, say, end }) {
  const { L, solid } = yard(w.level), p = w.me; w.t += dt; w.clock += dt;
  const stick = seat.stick('move'), x = abs(stick.x) < 0.2 ? 0 : clamp(stick.x * 1.25, -1, 1), jump = seat.pressed('jump'), held = seat.down('jump');
  if (x || jump) w.moved = true;
  things(w, L, solid, p, n, dt, say);

  if (w.mode === 'out') {                                  // the wind takes both of you to the next yard
    const s = min(1, w.clock / 0.5); p.vx += (9 * s - p.vx) * min(1, dt * 4); p.vy += (-7 * s - p.vy) * min(1, dt * 4); p.x += p.vx * dt; p.y += p.vy * dt; p.float = min(1, p.float + dt * 6); p.face = 1;
    w.twin.x += (8 + w.clock * 16) * dt; w.twin.y -= (5 + w.clock * 7) * dt;
    if (w.clock > 1.55) { if (w.only || w.level + 1 >= LEVELS.length) return end(tally(w, false)); load(w, w.level + 1); say('yard', { level: w.level }); }
    return;
  }
  if (w.mode === 'fin') {                                  // the pair, at last
    const at = L.chase.at(-1); p.x += (at[0] - 0.62 - p.x) * min(1, dt * 6); p.y = at[1] - abs(sin(w.clock * 5.2)) * 0.9 * (w.clock > 0.5 ? 1 : 0); p.face = 1; p.float = 0; p.vy = 0;
    w.twin.x += (at[0] + 0.62 - w.twin.x) * min(1, dt * 6); w.twin.y = at[1] - abs(sin(w.clock * 5.2 + 0.5)) * 0.9 * (w.clock > 0.5 ? 1 : 0);
    if (w.clock > 0.5 && floorBeat(w.clock) !== floorBeat(w.clock - dt)) { say('hop', { x: at[0], y: at[1] }); }
    if (w.clock > 5.2) end(tally(w, true));
    return;
  }
  if (w.moved) { w.time += dt; w.all += dt; }

  if (p.back) {                                            // something got you: back to where you last stood, in half a second
    const b = p.back; b.t += dt; const k = min(1, b.t / 0.5), e = k * k * (3 - 2 * k); p.x = b.x + (w.safe.x - b.x) * e; p.y = b.y + (w.safe.y - b.y) * e - sin(k * PI) * 2.2;
    if (k >= 1) { p.back = null; p.x = w.safe.x; p.y = w.safe.y; p.vx = p.vy = 0; p.float = 0; p.ground = false; p.hot = 0.7; p.early = 0; say('back', { x: p.x, y: p.y }); }
    return;
  }
  p.hot = max(0, p.hot - dt); p.free = max(0, p.free - dt); p.sprang += dt; if (x) p.face = sign(x);
  const feet = p.y, wasGround = p.ground;

  if (p.wire >= 0) wire(w, L, p, x, jump, n, dt, say);
  else {
    const lines = w.lines, movers = [...lines.map((l) => ({ x: l.x, y: lineY(l, p.x), w: l.w, h: 0.1, vx: 0, vy: 0, ledge: true })), ...w.boats];
    const down = stick.y > 0.75 && p.on >= 0 && p.on < lines.length, was = p.on;
    const m = moveBody(p, { x, jump, held, down }, solid, dt, { speed: n.speed, go: 62, stop: 80, air: 0.72, jump: n.jump, fall: n.fall, drop: 19, cut: 0.42, late: 0.1, early: 0.14, nudge: 0.36 }, movers);
    p.x = clamp(p.x, 0.4, W - 0.4);
    if (m.jumped) {
      const l = was >= 0 && was < lines.length ? lines[was] : null; let extra = 0;
      if (l) { extra = l.since < 0.2 ? clamp(l.hard * n.spring, 2.2, 7.2) : 2.2; if (p.wet > 0) extra *= 1.25; p.vy -= extra; l.v = -9 - extra; l.on = false; p.sprang = 0; }
      say('jump', { x: p.x, y: p.y, line: !!l, spring: extra > 3 ? extra : 0 });
    }
    if (m.landed > 0) {
      const l = p.on >= 0 && p.on < lines.length ? lines[p.on] : null; if (l) { l.v += m.landed * 0.72; l.hard = m.landed; l.since = 0; }
      say('land', { x: p.x, y: p.y, hard: m.landed, line: !!l, id: p.on, long: l ? l.w : 0 });
    }
    // awnings: they throw you by themselves
    if (p.vy >= 0) for (const a of w.awnings) if (p.x + 0.4 > a.x && p.x - 0.4 < a.x + a.w && feet <= a.y + 0.06 && p.y >= a.y) { p.y = a.y; const high = held || p.early > 0; p.vy = high ? -n.awning * 1.3 : -n.awning; p.rising = high; p.ground = false; p.late = p.early = 0; a.hit = 0; a.hard = high ? 1 : 0.7; a.at = p.x; p.float = 0; p.puffed = false; say('boing', { x: p.x, y: a.y, high }); break; }
    // in the air
    p.air = p.ground ? 0 : p.air + dt;
    const lift = (L.vents ?? []).find(([vx, vw, top, bottom]) => p.x > vx - 0.35 && p.x < vx + vw + 0.35 && p.y > top && p.y < bottom + 0.2);
    const puff = !p.ground && held && (p.vy > 0 || (lift && p.air > 0.12));
    if (puff && !p.puffed) { p.puffed = true; say('puff', { x: p.x, y: p.y }); }
    p.float = clamp(p.float + (puff ? dt * 9 : -dt * 9), 0, 1);
    if (p.ground || !held) p.puffed = false;
    if (puff) { const to = lift ? -n.lift : n.float * (p.wet > 0 ? 1.35 : 1); p.vy += (to - p.vy) * min(1, dt * (lift ? 7 : 16)); }
    else if (lift && !p.ground) p.vy -= n.fall * 0.45 * dt;
    if (lift && lift[4] === 'jet') { if (p.wet <= 0) say('soaked', { x: p.x, y: p.y }); p.wet = n.wet; } else if (lift && lift[4] === 'steam') p.wet = 0;
    if (w.wind && !p.ground) { const by = w.wind * (p.float > 0.4 ? 1 : 0.3) * dt, nx = p.x + by, side = sign(by), tx = Math.floor(nx + side * 0.4); if (!solid(tx, Math.floor(p.y - 0.2)) && !solid(tx, Math.floor(p.y - 1))) p.x = clamp(nx, 0.4, W - 0.4); if (p.float > 0.5) p.blow += dt; if (p.blow > 0.5) { p.blow = -99; say('blown', { x: p.x, y: p.y }); } }
    // the peg
    if (!p.ground && p.free <= 0) (L.wires ?? []).forEach((q, i) => { if (p.wire >= 0 || p.x < q[0] + 0.1 || p.x > q[2] - 0.1) return; const at = q[1] + (q[3] - q[1]) * (p.x - q[0]) / (q[2] - q[0]); if (abs(p.y - p.h - PEG - at) < 0.5) { p.wire = i; p.slide = p.x; p.speed = max(3, p.vx * dirOf(q)); p.float = 0; p.puffed = false; say('zip', { x: p.x, y: at }); } });
  }
  // the ends of the world
  if (p.y > H + 1.2) return hurt(w, L.water ? 'water' : 'fall', say);
  if (p.ground && !wasGround) w.row = 0;
  // somewhere safe to come back to
  if (p.ground && p.on < 0) { const tx = Math.floor(p.x), ty = Math.floor(p.y + 0.01); if (solid(tx, ty) && solid(Math.floor(p.x - 0.3), ty) && solid(Math.floor(p.x + 0.3), ty) && !(L.cacti ?? []).some(([cx, cy]) => cy === ty && abs(cx + 0.5 - p.x) < 1.5) && !w.cats.some((c) => abs(c.y - p.y) < 0.5 && p.x > c.a - 0.8 && p.x < c.b + 0.8 && !c.asleep)) w.safe = { x: p.x, y: ty }; }

  // what is white gets pink
  for (const o of w.whites) if (!o.pink && p.x + 0.45 > o.x && p.x - 0.45 < o.x + o.w && p.y + 0.12 > o.y && p.y - p.h < o.y + o.h && o.cat === undefined) dye(w, o, say);
  if (p.wet > 0) { p.wet -= dt; p.drip -= dt; if (p.drip <= 0) { p.drip = 0.11; w.drops.push({ x: p.x + sin(w.t * 37) * 0.25, y: p.y, vy: max(1, p.vy) }); } }
  for (const d of w.drops) { d.vy = min(16, d.vy + 30 * dt); d.y += d.vy * dt; if (solid(Math.floor(d.x), Math.floor(d.y)) === 1 || d.y > H) d.gone = 1; for (const o of w.whites) if (!o.pink && d.x > o.x && d.x < o.x + o.w && d.y > o.y && d.y < o.y + o.h) { d.gone = 1; dye(w, o, say, true); } }
  if (w.drops.some((d) => d.gone)) w.drops = w.drops.filter((d) => !d.gone);

  // who else is about
  if (p.hot <= 0) for (const [cx, cy] of L.cacti ?? []) if (abs(cx + 0.5 - p.x) < 0.62 && p.y > cy - 0.95 && p.y - p.h < cy) return hurt(w, 'cactus', say);
  for (const c of w.cats) {
    if (abs(c.x - p.x) > 0.95 || p.y < c.y - 1 || p.y - p.h > c.y) continue;
    if (p.vy > 0 && p.y < c.y - 0.25 || c.asleep) { if (p.vy <= 0 && c.asleep) continue; p.y = min(p.y, c.y - 0.9); p.vy = held ? -n.awning * 1.2 : -n.awning * 0.9; p.rising = held; p.ground = false; p.puffed = false; const o = w.whites.find((q) => q.cat === c.id); if (!o.pink) dye(w, o, say); c.stun = 1.6; c.asleep = false; c.pink = 1; say('cat', { x: c.x, y: c.y }); }
    else if (c.stun <= 0 && p.hot <= 0) { c.angry = 0.6; return hurt(w, 'cat', say); }
  }
  for (const m of w.moths) { if (m.dead || abs(m.x - p.x) > 0.75 || p.y < m.y - 0.45 || p.y - p.h > m.y + 0.4) continue; if (p.vy > 0 && p.y < m.y + 0.45) { m.dead = w.t; p.vy = held ? -17 : -13; p.rising = held; p.puffed = false; say('moth', { x: m.x, y: m.y }); } else if (p.hot <= 0) return hurt(w, 'moth', say); }
  for (const d of w.doves) if (p.vy > 0 && abs(d.x - p.x) < 0.95 && p.y > d.y - 0.5 && p.y < d.y + 0.5) { p.vy = held ? -17.5 : -13; p.rising = held; p.puffed = false; d.dip = 1; const o = w.whites.find((q) => q.dove === d.id); if (!o.pink) dye(w, o, say); say('dove', { x: d.x, y: d.y }); }
  for (const q of w.pots) if (!q.state && abs(q.x + 0.5 - p.x) < 0.75 && p.y > q.y - 0.8 && p.y - p.h < q.y) { q.state = 1; q.vx = sign(q.x + 0.5 - p.x) * max(2.5, abs(p.vx) * 0.7); q.vy = -6; say('knock', { x: q.x, y: q.y }); }

  // the other one
  const T = w.twin; T.pegs = w.whites.length - w.pink; T.tug = max(0, T.tug - dt); if (!T.fly && hypot(T.x - p.x, T.y - p.y) < 1.45) {
    if (T.pegs) { if (!T.tug) say('stuck', { x: T.x, y: T.y, left: T.pegs }); T.tug = 1.2; }
    else if (L.chase && T.k < L.chase.length - 1) { const to = L.chase[++T.k]; T.fly = { t: 0, x: T.x, y: T.y, tx: to[0], ty: to[1] }; say('slip', { x: T.x, y: T.y, left: L.chase.length - 1 - T.k }); }
    else { w.done.push({ level: w.level, pink: w.pink, of: w.whites.length, time: w.time, falls: w.falls }); w.clock = 0; w.mode = L.chase ? 'fin' : 'out'; p.wire = -1; p.wet = 0; say(L.chase ? 'pair' : 'home', { x: T.x, y: T.y, level: w.level, pink: w.pink, of: w.whites.length, time: w.time, falls: w.falls, last: w.level === LEVELS.length - 1 }); }
  }
}
const floorBeat = (t) => Math.floor(t * 5.2 / PI), dirOf = (q) => (q[3] > q[1] ? 1 : -1);
/** Where a line is under somebody at x: it hangs lowest in its middle. */
export const lineY = (l, x) => { const k = clamp((x - l.x) / l.w, 0, 1); return l.y + l.sag * clamp(4 * k * (1 - k) * 1.35, 0.12, 1); };

function wire(w, L, p, x, jump, n, dt, say) {
  const q = L.wires[p.wire], dir = dirOf(q), long = hypot(q[2] - q[0], q[3] - q[1]), run = (q[2] - q[0]) / long;
  p.speed = min(n.wire, p.speed + (9 + 26 * abs(q[3] - q[1]) / long) * dt); p.x += dir * p.speed * run * dt; p.face = dir; p.vx = dir * p.speed; p.vy = 0; p.air += dt; p.ground = false;
  const at = q[1] + (q[3] - q[1]) * clamp((p.x - q[0]) / (q[2] - q[0]), 0, 1); p.y = at + PEG + p.h;
  if (jump) { p.wire = -1; p.free = 0.35; p.vy = -12.5; p.rising = true; say('jump', { x: p.x, y: p.y, off: true }); }
  else if (dir > 0 ? p.x > q[2] - 0.15 : p.x < q[0] + 0.15) { p.wire = -1; p.free = 0.4; p.vy = -7; p.rising = false; say('off', { x: p.x, y: p.y }); }
}

function dye(w, o, say, quiet) { o.pink = w.t || 0.01; w.pink++; w.row++; const all = w.pink === w.whites.length; say('dye', { x: o.x + o.w / 2, y: o.y + o.h / 2, kind: o.kind, row: w.row, drip: !!quiet, all }); if (o.cat !== undefined) w.cats[o.cat].pink = 1; if (o.dove !== undefined) w.doves[o.dove].pink = 1; }
function hurt(w, by, say) { const p = w.me; w.falls++; p.wire = -1; p.wet = 0; p.vx = p.vy = 0; p.back = { t: 0, x: p.x, y: min(p.y, H + 0.6), by }; say('ouch', { x: p.x, y: min(p.y, H), by }); }

/** All that moves by itself. */
function things(w, L, solid, p, n, dt, say) {
  const G = L.gust; if (G) { const at = (w.t + 1.5) % G.every, on = G.every - G.long, k = at > on ? min(1, (at - on) * 3, (G.every - at) * 4) : 0, was = w.wind; w.wind = k * G.power; w.soon = at > on - 0.7 && at < on ? 1 : 0; if (!was && w.wind) say('gust', { long: G.long }); }
  w.lines.forEach((l, i) => { const on = p.on === i && p.ground; l.on = on; l.since += dt; const rest = on ? 0.32 + (p.wet > 0 ? 0.14 : 0) : 0; l.v += ((rest - l.sag) * 190 - l.v * (on ? 9 : 7)) * dt; l.sag = clamp(l.sag + l.v * dt, -0.5, 1.15); });
  for (const a of w.awnings) a.hit += dt;
  for (const b of w.boats) { const k = (1 - cos((w.t / b.s) * PI * 2)) / 2, x = b.a + (b.b - b.a) * k; b.vx = (x - b.x) / dt; if (abs(b.vx) > 9) b.vx = 0; b.x = x; }
  for (const o of w.whites) { if (o.boat !== undefined) o.x = w.boats[o.boat].x + o.dx; }
  for (const c of w.cats) { c.angry = max(0, c.angry - dt); if (c.stun > 0) c.stun -= dt; else if (!c.asleep && !c.angry) { const sees = abs(p.y - c.y) < 0.6 && sign(p.x - c.x) === c.dir && abs(p.x - c.x) < 5, v = sees ? n.cat * 1.7 : n.cat; c.sees = sees ? 1 : 0; c.x += c.dir * v * dt; if (c.x > c.b) { c.x = c.b; c.dir = -1; } if (c.x < c.a) { c.x = c.a; c.dir = 1; } } const o = w.whites.find((q) => q.cat === c.id); o.x = c.x - 0.5; o.y = c.y - 0.9; }
  for (const m of w.moths) { if (m.dead) continue; const k = (1 - cos((w.t / m.s) * PI)) / 2; m.x = m.a + (m.c - m.a) * k + sin(w.t * 3.1 + m.id) * 0.25; m.y = m.b + (m.d - m.b) * k + sin(w.t * 5.3 + m.id * 2) * 0.3; }
  for (const d of w.doves) { const a = (w.t / d.s) * PI * 2, x = d.cx + cos(a) * d.rx; d.dir = x > d.x ? 1 : -1; d.dip = max(0, d.dip - dt * 2); d.x = x; d.y = d.cy + sin(a * 2) * d.ry + d.dip * 0.7; const o = w.whites.find((q) => q.dove === d.id); o.x = d.x - 0.45; o.y = d.y - 0.3; }
  for (const q of w.pots) if (q.state === 1) { q.vy += 34 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.turn += q.vx * dt * 1.6; if (q.vy > 0 && (solid(Math.floor(q.x + 0.5), Math.floor(q.y)) || q.y > H + 1)) { q.state = 2; q.y = Math.floor(q.y); say('crash', { x: q.x + 0.5, y: q.y }); for (const c of w.cats) if (abs(c.x - q.x) < 2.5 && abs(c.y - q.y) < 1.5) { c.stun = 2; c.asleep = false; say('cat', { x: c.x, y: c.y }); } } }
  const T = w.twin; if (T.fly) { const f = T.fly; f.t += dt; const k = min(1, f.t / 1), e = k * k * (3 - 2 * k); T.x = f.x + (f.tx - f.x) * e; T.y = f.y + (f.ty - f.y) * e - sin(k * PI) * 1.6; if (k >= 1) { T.fly = null; T.x = f.tx; T.y = f.ty; } }
}

function tally(w, won) {
  const pink = w.done.reduce((s, d) => s + d.pink, 0), of = w.done.reduce((s, d) => s + d.of, 0);
  return { won: true, paired: won, level: w.done[0]?.level ?? w.level, to: w.level, pink, of, took: w.all, falls: w.done.reduce((s, d) => s + d.falls, 0), yards: w.done, score: pink };
}
