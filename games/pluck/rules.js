// The rules of Pluck: plain data in, plain data out. Every jump leaves a string between where you left and where you landed.
import { moveBody, newBody } from '../../shelf/platform.js';
import { LEVELS, tileOf } from './levels.js';

const { min, max, abs, hypot, floor, sin, cos, PI, sign } = Math;
export const W = 0.86, H = 0.86;                           // the spider, in squares
export const YANK = 0.42;                                  // seconds the safety line takes to pull her back
const clamp = (v, a, b) => max(a, min(b, v));

export const lineY = (s, x) => s.ay + (s.by - s.ay) * clamp((x - s.ax) / (s.bx - s.ax || 1e-6), 0, 1);
export const slopeOf = (s) => (s.by - s.ay) / (abs(s.bx - s.ax) < 1e-3 ? 1e-3 : s.bx - s.ax);
const steep = (s) => abs(slopeOf(s)) > 1.35;
const near = (s, x, y) => { const dx = s.bx - s.ax, dy = s.by - s.ay, k = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return { k, d: hypot(s.ax + dx * k - x, s.ay + dy * k - y) }; };
export const flyAt = (f, t) => ({ x: f.cx + f.rx * sin(t * f.sp + f.ph), y: f.cy + f.ry * sin(t * f.sp * 1.7 + f.ph * 2.1) });

/** Where a moving thing is at a moment. The rules and the robots ask the same sum. */
export function moverAt(m, t) {
  if (m.kind === 'swing') { const a = m.amp * sin((t / m.period) * 2 * PI + (m.ph ?? 0)); return { x: m.px + sin(a) * m.long - m.w / 2, y: m.py + cos(a) * m.long, a }; }
  if (m.kind === 'tick') { const a = m.amp * sin((t / m.period) * 2 * PI + (m.ph ?? 0)); return { x: m.px + sin(a) * m.long - m.w / 2, y: m.py - cos(a) * m.long, a }; }
  const k = (1 - cos((t / m.period) * 2 * PI + (m.ph ?? 0))) / 2;                 // there and back, slow at both ends
  return { x: m.x1 + (m.x2 - m.x1) * k, y: m.y1 + (m.y2 - m.y1) * k, a: 0 };
}

export function begin({ options }) {
  const level = clamp(options.level ?? 0, 0, LEVELS.length - 1), L = LEVELS[level], me = newBody(L.start[0], L.start[1], W, H);
  const w = {
    level, t: 0, clock: 0, going: false, done: 0, harp: 0,
    me: { ...me, face: L.start[2] ?? 1, str: 0, was: 0, cling: 0, wallLate: 0, wallSide: 0, buf: 0, lock: 0, same: 0, lastSide: 0, ignore: 0, ignoreT: 0, sag: 0, sagT: 9, air: false, stood: 0, from: { x: L.start[0], y: L.start[1], kind: 'floor', ref: 0 } },
    firm: { x: L.start[0], y: L.start[1] }, safe: { x: L.start[0], y: L.start[1], str: 0 }, yank: null,
    strings: [], next: 1, spun: 0, slips: 0, leaps: 0, tune: [],
    flies: L.flies.map(([cx, cy, rx, ry, sp], i) => ({ cx, cy, rx, ry, sp, ph: i * 1.9, x: cx, y: cy, at: null, k: 0 })),
    movers: (L.movers ?? []).map((m) => ({ ...moverAt(m, 0), w: m.w, h: m.h ?? 0.4, vx: 0, vy: 0, ledge: m.ledge ?? true })),
    spouts: (L.spouts ?? []).map((s) => ({ next: s.first ?? 1 })), drops: [], bubbles: [], blown: 0,
    flames: (L.flames ?? []).map(() => ({ out: false })),
    cat: L.cat ? { state: 'sleep', t: 0, temper: 0, ax: L.cat.x, ay: L.cat.y, calm: 0 } : null,
    snips: (L.snips ?? []).map(() => ({ x: 0, y: 0, open: 0, shut: false })),
    gust: 0, ready: 0,
  };
  for (const [ax, ay, bx, by] of L.lines ?? []) w.strings.push({ id: w.next++, ax, ay, bx, by, am: -1, bm: -1, adx: 0, bdx: 0, ady: 0, bdy: 0, note: noteOf(hypot(bx - ax, by - ay)), given: true, soft: 0 });
  return w;
}

const noteOf = (long) => clamp(Math.round(15 - long * 1.05), 0, 14);         // the longer the lower, on a scale of the room's own
const solidOf = (w) => (tx, ty) => tileOf(w.level, tx, ty);

function pluck(w, s, power, say, x, y, by) { if (s.soft > 0 && by !== 'land') return; s.soft = 0.16; say('pluck', { id: s.id, note: s.note, power, x, y, by }); if (w.cat) stir(w, x, y, 0.16 + power * 0.14, say); }

/** The cat hears strings. */
function stir(w, x, y, by, say) {
  const c = w.cat, L = LEVELS[w.level].cat; if (!c || c.state !== 'sleep') return;
  if (hypot(x - L.x, y - L.y) > L.reach + 2.5) return; c.temper += by; if (c.temper >= 1) { c.state = 'watch'; c.t = 0; c.calm = 0; say('wake', { x: L.x, y: L.y }); }
}

export function lay(w, A, B, say) {
  const solid = solidOf(w), a = { ...A }, b = { ...B };
  for (const p of [a, b]) if (p.kind === 'floor' && !solid(floor(p.x), floor(p.y + 0.1))) for (const o of [0.45, -0.45]) if (solid(floor(p.x + o), floor(p.y + 0.1))) { p.x = o > 0 ? floor(p.x + o) + 0.04 : floor(p.x + o) + 0.96; break; }      // tied to the edge, not to the air beside it
  if (hypot(a.x - b.x, a.y - b.y) < 1.3) return null;
  if (a.kind === 'str' && b.kind === 'str' && a.ref === b.ref) return null;
  // a string that would dive into the block it starts on is tied to that block's edge instead
  const tie = (p, q) => { if (p.kind !== 'floor') return; const way = sign(q.x - p.x); for (let i = 0; i < 60; i++) { const d = hypot(q.x - p.x, q.y - p.y) || 1, u = 0.5 / d, x = p.x + (q.x - p.x) * u, y = p.y + (q.y - p.y) * u; if (q.y <= p.y + 0.05 || solid(floor(x), floor(y - 0.02)) !== 1) return; const nx = p.x + way * 0.1; if (!solid(floor(nx), floor(p.y + 0.1))) { p.x = way > 0 ? floor(nx) : floor(nx) + 1; return; } if (solid(floor(nx), floor(p.y - 0.1)) === 1) return; p.x = nx; } };
  tie(a, b); tie(b, a);
  const long = hypot(a.x - b.x, a.y - b.y); if (long < 1.3) return null;
  let lies = true; for (let i = 0; i <= 10 && lies; i++) { const x = a.x + ((b.x - a.x) * i) / 10, y = a.y + ((b.y - a.y) * i) / 10; if (!solid(floor(x), floor(y + 0.12)) || (a.kind !== 'floor' && b.kind !== 'floor')) lies = false; }
  if (lies) return null;
  for (const s of w.strings) if ((hypot(s.ax - a.x, s.ay - a.y) < 0.7 && hypot(s.bx - b.x, s.by - b.y) < 0.7) || (hypot(s.bx - a.x, s.by - a.y) < 0.7 && hypot(s.ax - b.x, s.ay - b.y) < 0.7)) { pluck(w, s, 0.5, say, b.x, b.y, 'again'); return s; }
  const s = { id: w.next++, ax: a.x, ay: a.y, bx: b.x, by: b.y, am: a.kind === 'mover' ? a.ref : -1, bm: b.kind === 'mover' ? b.ref : -1, adx: 0, ady: 0, bdx: 0, bdy: 0, note: noteOf(long), given: false, soft: 0 };
  if (s.am >= 0) { s.adx = a.x - w.movers[s.am].x; s.ady = a.y - w.movers[s.am].y; }
  if (s.bm >= 0) { s.bdx = b.x - w.movers[s.bm].x; s.bdy = b.y - w.movers[s.bm].y; }
  w.strings.push(s); w.spun++; w.tune.push(s.note); if (w.tune.length > 60) w.tune.shift();
  if (w.strings.length > 44) cut(w, w.strings.find((q) => !q.given && q.id !== w.me.str) ?? w.strings[0], say, 'old');
  say('string', { id: s.id, note: s.note, long, x: b.x, y: b.y, x2: a.x, y2: a.y });
  if (w.cat) stir(w, (a.x + b.x) / 2, (a.y + b.y) / 2, 0.3, say);
  return s;
}
function cut(w, s, say, why, x = (s.ax + s.bx) / 2, y = (s.ay + s.by) / 2) {
  w.strings.splice(w.strings.indexOf(s), 1); if (w.me.str === s.id) { w.me.str = 0; w.me.ground = false; }
  for (const f of w.flies) if (f.at === s.id) f.at = 'me';
  for (const d of w.drops) if (d.str === s.id) d.str = 0;
  if (why !== 'old') say('snap', { id: s.id, note: s.note, x, y, why, ax: s.ax, ay: s.ay, bx: s.bx, by: s.by });
}

export function step(w, { seats, n, dt, say, end }) {
  const L = LEVELS[w.level], solid = solidOf(w), me = w.me, seat = seats[0];
  w.t += dt; for (const s of w.strings) s.soft = max(0, s.soft - dt);
  things(w, L, dt, say);
  if (w.done) {                                            // the lamp is on: the web plays itself, in the order it was spun
    if (w.done > 1.2 && seat.pressed('jump')) w.skip = true;      // whoever has heard enough
    const was = w.done; w.done += dt; const long = clamp(1.5 / max(1, w.strings.length), 0.05, 0.13), i = floor((w.done - 0.55) / long);
    if (was > 0.55 - dt && i !== w.harp && i >= 0 && i < w.strings.length) { w.harp = i; const s = w.strings[i]; say('harp', { id: s.id, note: s.note, i, x: (s.ax + s.bx) / 2, y: (s.ay + s.by) / 2 }); }
    me.vx *= 0.8; me.vy = min(9, me.vy + 20 * dt); if (me.ground || me.y < L.lamp[1] + 1.4) { /* she hangs on the cord */ me.x += (L.lamp[0] - me.x) * min(1, dt * 14); me.y += (L.lamp[1] + 0.75 - me.y) * min(1, dt * 14); me.vy = 0; }
    return;
  }
  if (w.yank) {
    const y = w.yank; y.t += dt; const k = min(1, y.t / YANK), e = k * k * (3 - 2 * k); me.x = y.x + (y.tx - y.x) * e; me.y = y.y + (y.ty - y.y) * e - sin(k * PI) * 0.9; me.vx = (y.tx - y.x) * 2; me.vy = 0;
    if (k >= 1) { w.yank = null; me.x = y.tx; me.y = y.ty; me.vx = me.vy = 0; me.ground = true; me.air = false; me.str = y.str; me.ignoreT = 0; me.from = { x: me.x, y: me.y, kind: y.str ? 'str' : 'floor', ref: y.str }; say('back', { x: me.x, y: me.y }); }
    return;
  }

  // ---- what the hands want ----
  const stick = seat.stick('move'), pressed = seat.pressed('jump'), held = seat.down('jump'), down = stick.y > 0.62 && abs(stick.x) < 0.75;
  let x = abs(stick.x) < 0.2 ? 0 : clamp(stick.x * 1.15, -1, 1);
  if (!w.going && (x || pressed)) w.going = true; if (w.going) w.clock += dt;
  if (x) me.face = sign(x);
  me.buf = pressed ? 0.12 : max(0, me.buf - dt); me.ignoreT = max(0, me.ignoreT - dt); me.sagT += dt; me.lock = max(0, me.lock - dt);
  if (me.lock > 0) x = -me.lastSide * max(0.35, 1 - me.lock * 2);

  // ---- walls ----
  let kicked = false;
  me.wallLate = max(0, me.wallLate - dt);
  if (!me.ground && me.late <= 0 && me.wallLate > 0 && me.buf > 0) {
    const side = me.wallSide; me.same = side === me.lastSide ? me.same + 1 : 0; me.lastSide = side;
    me.vx = -side * n.kick; me.vy = -max(6, n.kickUp - me.same * 4.2); me.lock = 0.17; me.buf = 0; me.wallLate = 0; me.cling = 0; me.rising = true; me.face = -side; kicked = true; w.leaps++; say('kick', { x: me.x + side * W / 2, y: me.y - H / 2, side });
  }

  // ---- one step of the body ----
  const on = me.str ? w.strings.find((s) => s.id === me.str) : null, before = { x: me.x, y: me.y }, springy = me.str || (me.late > 0 && me.was);
  if (me.str && !on) me.str = 0;
  const power = springy ? n.spring + n.more * clamp(me.sag * (1 - me.sagT / 0.34), 0, 1) : n.jump;
  const go = { speed: n.run, go: 74, stop: 82, air: 0.62, jump: power, fall: me.vy < 0 || held ? n.fall : n.fall * 1.12, drop: 21, cut: 0.48, late: 0.1, early: 0.12, nudge: 0.34 };
  if (w.gust && me.lock <= 0) x += w.gust * (me.ground ? 0.16 : 0.5);      // the draught carries whoever is in the air
  const wasAir = me.air, wasVy = me.vy;
  const got = moveBody(me, { x, jump: pressed || (me.buf > 0 && !kicked && me.ground), held: held || kicked && me.lock > 0, down }, solid, dt, go, w.movers);
  if (me.lock > 0 && me.rising) me.rising = held || me.lock > 0.05;
  let landed = got.landed;
  if (got.jumped) { me.buf = 0; me.was = 0; w.leaps++; say('jump', { x: before.x, y: before.y, spring: !!springy, power: springy ? clamp((power - n.spring) / n.more, 0, 1) : 0, id: me.str }); if (on) pluck(w, on, 0.7 + 0.3 * me.sag, say, before.x, before.y, 'land'); me.str = 0; me.sag = 0; me.sagT = 9; me.ignoreT = 0; }

  // ---- strings underfoot ----
  let stands = me.ground ? (me.on >= 0 ? 'mover' : 'floor') : null;
  if (stands) { if (me.str && stands === 'floor') me.str = 0; me.same = 0; me.lastSide = 0; }
  if (!got.jumped && !stands && me.str) {                  // walking along one
    const s = w.strings.find((q) => q.id === me.str), lo = min(s.ax, s.bx) - 0.12, hi = max(s.ax, s.bx) + 0.12;
    if (down) { me.str = 0; me.ignore = s.id; me.ignoreT = 0.3; me.vy = 3; }
    else if (me.x < lo || me.x > hi) { me.str = 0; me.y = lineY(s, me.x); me.vy = 0; me.was = 1; me.late = 0.1; }
    else {
      const y = lineY(s, me.x), side = sign(x), tx = floor(me.x + side * (W / 2 + 0.05));
      if (me.wall && side) { for (let ty = floor(y - 1e-3); ty >= y - 1.05; ty--) if (solid(tx, ty) === 1 && solid(tx, ty - 1) !== 1 && solid(floor(me.x), ty - 1) !== 1) { me.y = ty; me.x += side * 0.12; me.str = 0; me.ground = true; stands = 'floor'; break; } }
      if (!stands) { if (solid(floor(me.x), floor(y - H + 0.05)) === 1) { me.x = before.x; me.y = lineY(s, me.x); } else me.y = y; me.vy = 0; me.ground = true; stands = 'str'; }
    }
  }
  if (!got.jumped && !stands && !down) {                   // falling on to one, or up through one
    let best = null;
    for (const s of w.strings) {
      const lo = min(s.ax, s.bx) - 0.08, hi = max(s.ax, s.bx) + 0.08; if (me.x < lo || me.x > hi || (me.ignoreT > 0 && me.ignore === s.id)) continue;
      const was = lineY(s, before.x), y = lineY(s, me.x);
      if (me.vy >= 0 && before.y <= was + 0.12 && me.y >= y) { if (steep(s)) pluck(w, s, 0.3, say, me.x, y, 'brush'); else if (!best || y < best.y) best = { s, y }; }
      else if (me.vy < 0 && before.y - H * 0.5 >= was && me.y - H * 0.5 < y) pluck(w, s, 0.32, say, me.x, y, 'brush');
    }
    if (best) { landed = me.vy; me.y = best.y; me.vy = 0; me.ground = true; me.str = best.s.id; me.sag = clamp((landed - 8.5) / 11, 0, 1); me.sagT = 0; stands = 'str'; me.same = 0; me.lastSide = 0; pluck(w, best.s, clamp(landed / 16, 0.25, 1), say, me.x, me.y, 'land'); }
  }
  if (stands) { me.ground = true; me.was = stands === 'str' ? 1 : 0; me.late = 0.1; }

  // ---- bubbles: she bounces, they burst ----
  if (!stands && me.vy > 0) for (const b of w.bubbles) if (!b.burst && abs(me.x - b.x) < b.r + 0.25 && me.y > b.y - b.r - 0.15 && before.y < b.y + 0.1) { b.burst = true; me.vy = -n.bubble; me.rising = false; me.buf = 0; say('pop', { x: b.x, y: b.y, r: b.r }); break; }

  // ---- a ledge she only just missed: she scrambles up ----
  if (!stands && !got.jumped && !kicked && me.wall && x * me.wall > 0.3 && me.vy > -4) {
    const tx = floor(me.x + me.wall * (W / 2 + 0.1)), ty = floor(me.y - 0.62) + 1;
    if (solid(tx, ty) === 1 && !solid(tx, ty - 1) && me.y - ty < 0.62 && solid(floor(me.x), ty - 1) !== 1) { me.y = ty; me.x += me.wall * 0.16; me.vy = 0; me.ground = true; me.was = 0; me.late = 0.1; me.same = 0; me.lastSide = 0; stands = 'floor'; landed = 4; }
  }
  // ---- walls to hold ----
  const holds = L.climb || (me.x > 0.6 && me.x < L.w - 0.6), pushing = me.wall && x * me.wall > 0.3 && holds; me.cling = 0;      // wallpaper is too slippery to hold, wood isn't
  if (!stands && !got.jumped && !kicked && pushing && me.vy > -1 && solid(floor(me.x + me.wall * (W / 2 + 0.1)), floor(me.y - H * 0.5)) === 1) { me.cling = me.wall; me.vy = min(me.vy, 2.3); me.wallLate = 0.13; me.wallSide = me.wall; stands = 'wall'; }
  else if (me.wall && !stands && holds) { me.wallLate = 0.1; me.wallSide = me.wall; }

  // ---- where she is tied, and what a landing spins ----
  if (stands) {
    const here = stands === 'wall' ? { x: me.x + me.cling * W / 2, y: me.y - H / 2, kind: 'wall', ref: 0 } : { x: me.x, y: me.y, kind: stands, ref: stands === 'str' ? me.str : stands === 'mover' ? me.on : 0 };
    if (wasAir) {
      if (stands !== 'wall' || wasVy > -1) { const s = lay(w, me.from, here, say); if (s && stands === 'wall') { me.ignore = s.id; me.ignoreT = 0.35; } }      // the string she ties to a wall doesn't catch her there: a wall is for kicking
      if (stands === 'wall') say('hold', { x: here.x, y: here.y, side: me.cling }); else say('land', { x: me.x, y: me.y, v: max(landed, wasVy > 0 ? wasVy : 0), on: stands, key: keyAt(L, me) });
    } else if (stands === 'floor' && L.keys && floor(me.x) !== floor(before.x)) { const k = keyAt(L, me); if (k !== null) say('key', { n: k, x: me.x, y: me.y }); }
    me.from = here; me.air = false; me.stood += dt;
    if (stands === 'floor' && me.stood > 0.08 && !bad(w, L, me.x, me.y, 0.55)) { w.firm = { x: me.x, y: me.y }; w.safe = { x: me.x, y: me.y, str: 0 }; }
    else if (stands === 'str' && me.stood > 0.2) { const s = w.strings.find((q) => q.id === me.str); if (s && s.am < 0 && s.bm < 0) w.safe = { x: me.x, y: me.y, str: me.str }; }
  } else { me.air = true; me.stood = 0; }

  // ---- what hurts ----
  const hurt = bad(w, L, me.x, me.y, 0); if (hurt) return yank(w, say, hurt);
  for (const s of w.snips) if (s.shut && hypot(s.x - me.x, s.y - (me.y - H / 2)) < 0.95) return yank(w, say, 'snip');
  for (const d of w.drops) if (!d.gone && !d.str && hypot(d.x - me.x, d.y - (me.y - H / 2)) < 0.55) { d.gone = true; say('wet', { x: me.x, y: me.y - H }); if (me.str) { me.ignore = me.str; me.ignoreT = 0.25; me.str = 0; me.ground = false; } me.vy = max(me.vy, 5); }

  // ---- fireflies she runs into, and the cord ----
  for (const f of w.flies) if (f.at === null && hypot(f.x - me.x, f.y - (me.y - H / 2)) < 0.95) found(w, f, 'me', 0, say);
  const left = w.flies.filter((f) => f.at === null).length, by = hypot(L.lamp[0] - me.x, L.lamp[1] - (me.y - H / 2)); w.shy = max(0, (w.shy ?? 0) - dt);
  if (!left && !w.ready) { w.ready = w.t; say('ready', { x: L.lamp[0], y: L.lamp[1] }); }
  if (left && by < n.reach && !w.shy) { w.shy = 1.2; say('notyet', { x: L.lamp[0], y: L.lamp[1], left }); }      // no light in it yet: the fireflies bring that
  if (!left && by < n.reach) {
    w.done = 1e-6; w.harp = -1; const time = Math.round(w.clock * 100) / 100;
    say('light', { x: L.lamp[0], y: L.lamp[1] }); end({ won: true, level: w.level, time, quick: time <= L.par, strings: w.spun, thrifty: w.spun <= L.few, slips: w.slips, score: max(0, 1000 - Math.round(time * 5) - w.spun * 5) });
  }
}

const keyAt = (L, me) => (L.keys && abs(me.y - L.keys.y) < 0.1 && me.x > L.keys.x && me.x < L.keys.x + L.keys.w ? floor((me.x - L.keys.x) * 1.6) : null);
function found(w, f, at, k, say) { f.at = at; f.k = k; say('fly', { x: f.x, y: f.y, n: w.flies.filter((q) => q.at !== null).length, of: w.flies.length, by: at === 'me' ? 'her' : 'string' }); }
function yank(w, say, why) {
  const me = w.me, s = w.safe.str && w.strings.some((q) => q.id === w.safe.str) ? w.safe : { ...w.firm, str: 0 }; w.slips++;
  w.yank = { t: 0, x: me.x, y: me.y, tx: s.x, ty: s.str ? lineY(w.strings.find((q) => q.id === s.str), s.x) : s.y, str: s.str }; me.str = 0; me.ground = false; me.cling = 0; me.stood = 0; me.buf = 0; me.early = 0; me.late = 0;
  say('ouch', { x: me.x, y: me.y - H / 2, kind: why });
}
/** What hurts at a place, or null. */
export function bad(w, L, x, y, more) {
  for (const h of L.hurts ?? []) if (x > h.x + 0.1 - more && x < h.x + h.w - 0.1 + more && y > h.y + 0.12 && y - H < h.y + h.h) return h.kind;
  for (let i = 0; i < w.flames.length; i++) { const f = L.flames[i]; if (!w.flames[i].out && abs(x - f.x) < 0.62 + more && y > f.y - 0.95 && y - H < f.y) return 'flame'; }
  return null;
}

/** Everything in the room that moves by itself. */
function things(w, L, dt, say) {
  const me = w.me;
  (L.movers ?? []).forEach((m, i) => { const to = moverAt(m, w.t), o = w.movers[i]; o.vx = (to.x - o.x) / dt; o.vy = (to.y - o.y) / dt; o.x = to.x; o.y = to.y; o.a = to.a; });
  for (const s of [...w.strings]) if (s.am >= 0 || s.bm >= 0) {
    const a = w.movers[s.am], b = w.movers[s.bm]; if (a) { s.ax = a.x + s.adx; s.ay = a.y + s.ady; } if (b) { s.bx = b.x + s.bdx; s.by = b.y + s.bdy; }
    if (hypot(s.ax - s.bx, s.ay - s.by) > 14) cut(w, s, say, 'long');
  }
  // a string in a flame burns through
  (L.flames ?? []).forEach((f, i) => { if (!w.flames[i].out) for (const s of [...w.strings]) if (near(s, f.x, f.y - 0.5).d < 0.36) { s.burn = (s.burn ?? 0) + dt; if (s.burn > 0.7) cut(w, s, say, 'burn', f.x, f.y - 0.4); } });
  // fireflies go their rounds until a string crosses their way
  for (const f of w.flies) {
    if (f.at === null) { const p = flyAt(f, w.t); f.x = p.x; f.y = p.y; if (w.done) continue; for (const s of w.strings) { const q = near(s, f.x, f.y); if (q.d < 0.42) { found(w, f, s.id, clamp(q.k, 0.06, 0.94), say); pluck(w, s, 0.2, say, f.x, f.y, 'fly'); break; } } }
    else if (f.at === 'me') { const i = w.flies.indexOf(f), a = w.t * 2.6 + i * 1.7, tx = me.x + cos(a) * (0.75 + i * 0.09), ty = me.y - 0.9 + sin(a * 1.3) * 0.42; f.x += (tx - f.x) * min(1, dt * 9); f.y += (ty - f.y) * min(1, dt * 9); }
    else { const s = w.strings.find((q) => q.id === f.at); if (s) { f.x += (s.ax + (s.bx - s.ax) * f.k - f.x) * min(1, dt * 16); f.y += (s.ay + (s.by - s.ay) * f.k + 0.12 - f.y) * min(1, dt * 16); } }
  }
  // drops fall, run down strings, put flames out
  (L.spouts ?? []).forEach((p, i) => { const s = w.spouts[i]; s.next -= dt; if (s.next <= 0) { s.next += p.every; w.drops.push({ x: p.x, y: p.y, vx: 0, vy: 0, str: 0, run: 0, gone: false, t: 0 }); say('drip', { x: p.x, y: p.y }); } });
  for (const d of w.drops) {
    d.t += dt; const y0 = d.y;
    if (d.str) {
      const s = w.strings.find((q) => q.id === d.str); if (!s) { d.str = 0; continue; }
      const m = slopeOf(s), a = 15 * m / hypot(1, m); d.vx += (a - d.vx * 0.5) * dt; d.x += d.vx * dt / hypot(1, m) ; d.y = lineY(s, d.x); d.hang += dt;
      if (d.x <= min(s.ax, s.bx) || d.x >= max(s.ax, s.bx) || (abs(m) < 0.06 && d.hang > 0.7)) { d.str = 0; d.last = s.id; d.vy = max(0, d.vx * m); d.y += 0.05; }
    } else {
      d.vy = min(15, d.vy + 24 * dt); d.x += d.vx * dt; d.y += d.vy * dt;
      for (const s of w.strings) if (s.id !== d.last && d.x > min(s.ax, s.bx) + 0.05 && d.x < max(s.ax, s.bx) - 0.05 && !steep(s)) { const y = lineY(s, d.x); if (y0 <= y && d.y >= y) { d.str = s.id; d.y = y; d.vx *= 0.4; d.vy = 0; d.hang = 0; pluck(w, s, 0.35, say, d.x, y, 'drop'); break; } }
      if (!d.str) { const ty = floor(d.y), t = tileOf(w.level, floor(d.x), ty); if (t === 1 || (t === 2 && y0 <= ty)) { if (abs(d.vx) > 1.2 && d.run < 1.6 && y0 <= ty + 0.3) { d.y = ty; d.vy = 0; d.run += dt; d.vx *= 1 - dt * 0.9; } else { d.gone = true; say('splash', { x: d.x, y: min(ty, d.y) }); } } }
    }
    (L.flames ?? []).forEach((f, i) => { if (!w.flames[i].out && abs(d.x - f.x) < 0.7 && d.y > f.y - 1 && d.y < f.y + 0.3) { w.flames[i].out = true; d.gone = true; say('hiss', { x: f.x, y: f.y }); } });
    const c = w.cat, C = L.cat; if (c && c.state !== 'gone' && abs(d.x - C.x) < 2.1 && d.y > C.y - 1.2 && d.y < C.y + 1.2) { d.gone = true; c.state = 'gone'; c.t = 0; say('meow', { x: C.x, y: C.y }); }
  }
  w.drops = w.drops.filter((d) => !d.gone && d.t < 9);
  // soap bubbles
  if (L.bubbles) {
    w.blown -= dt; if (w.blown <= 0) { const B = L.bubbles, i = w.next2 = (w.next2 ?? 0) + 1, [bx, by] = B.from[i % B.from.length]; w.blown += B.every; w.bubbles.push({ id: i, x: bx, y: by, r: 0.2, big: 0.72 + (i * 0.37 % 1) * 0.35, t: 0, burst: false }); say('blow', { x: bx, y: by }); }
    for (const b of w.bubbles) { b.t += dt; b.r = min(b.big, b.r + dt * 0.9); b.y -= dt * (b.r < b.big ? 0.5 : L.bubbles.rise); b.x += sin(b.t * 1.7 + b.id) * dt * 0.5; if (b.y < L.bubbles.top) { b.burst = true; say('pop', { x: b.x, y: b.y, r: b.r, by: 'itself' }); } }
    w.bubbles = w.bubbles.filter((b) => !b.burst);
  }
  // the cat
  if (w.cat) cat(w, L, dt, say);
  // scissors go along a rail and shut on a beat
  (L.snips ?? []).forEach((p, i) => {
    const s = w.snips[i], at = moverAt(p, w.t), beat = (w.t + (p.off ?? 0)) % p.beat, was = s.shut; s.x = at.x; s.y = at.y; s.open = beat < p.beat - 0.5 ? min(1, beat / 0.6) : beat < p.beat - 0.12 ? 1.25 : 0; s.shut = beat >= p.beat - 0.12;
    if (s.shut && !was) { let hit = 0; for (const q of [...w.strings]) if (!q.given && near(q, s.x, s.y).d < 0.62) { cut(w, q, say, 'snip', s.x, s.y); hit++; } say('snip', { x: s.x, y: s.y, hit }); }
  });
  // the draught
  if (L.wind) { const g = L.wind, k = (w.t + (g.off ?? 0)) % g.period, on = k < g.long ? min(1, k * 3, (g.long - k) * 3) : 0, was = w.gust; const way = g.turns && floor((w.t + (g.off ?? 0)) / g.period) % 2 ? -1 : 1; w.gust = on * g.push * way; if (!was && w.gust) say('gust', { x: 13, y: 7, way: sign(w.gust) }); }
}

function cat(w, L, dt, say) {
  const c = w.cat, C = L.cat, me = w.me; c.t += dt; if (c.state === 'gone' || w.done) return;
  const inReach = hypot(me.x - C.x, me.y - H / 2 - C.y) < C.reach && me.y < C.y + 1.4;
  if (c.state === 'sleep') { if (me.ground && me.on < 0 && abs(me.x - C.x) < 2.2 && abs(me.y - C.y + 1) < 0.8) c.temper += dt * 0.8; c.temper = max(0, c.temper - dt * 0.05); if (c.temper >= 1) { c.state = 'watch'; c.t = 0; say('wake', { x: C.x, y: C.y }); } return; }
  if (c.state === 'watch') {
    let hit = null; if (inReach && c.t > 1.1) hit = { x: me.x, y: me.y - H / 2 };
    else if (c.t > 1.7) for (const s of w.strings) { const q = near(s, C.x, C.y - 1.5); if (q.d < C.reach - 1.4) { hit = { x: s.ax + (s.bx - s.ax) * q.k, y: s.ay + (s.by - s.ay) * q.k }; break; } }
    if (hit) { c.state = 'raise'; c.t = 0; c.ax = hit.x; c.ay = hit.y; c.calm = 0; say('raise', { x: C.x, y: C.y }); } else { c.calm += dt; if (c.calm > 5) { c.state = 'sleep'; c.temper = 0; c.t = 0; } }
  } else if (c.state === 'raise') {
    if (inReach && c.t < 0.38) { c.ax += (me.x - c.ax) * min(1, dt * 8); c.ay += (me.y - H / 2 - c.ay) * min(1, dt * 8); }
    if (c.t > 0.72) { c.state = 'swipe'; c.t = 0; let hit = 0; for (const q of [...w.strings]) if (near(q, c.ax, c.ay).d < 0.75) { cut(w, q, say, 'cat', c.ax, c.ay); hit++; } say('swipe', { x: c.ax, y: c.ay, hit }); if (hypot(me.x - c.ax, me.y - H / 2 - c.ay) < 1.15 && !w.yank) yank(w, say, 'cat'); }
  } else if (c.state === 'swipe' && c.t > 0.5) { c.state = 'watch'; c.t = 0; }
}
