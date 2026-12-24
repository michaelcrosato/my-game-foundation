// The rules: plain data in, plain data out. No page, no pictures, no clock.
import { walk, newWalker, byCamera } from '../../shelf/walker.js';
import { PIPES, ROWS, SOLIDS, DOOR, ground, roomAt, sunAt, inSun } from './place.js';

export const TRUE = 3, NEAR = 8, COLD = 1.6;                  // cents: true enough for a hymn, nearly, and how little warmth counts as cold
const WALK = { speed: 2.5, sprint: 1, go: 16, stop: 20, air: 0.3, jump: 0, fall: 14, step: 0.45, steep: 1.3, r: 0.27, tall: 1.7, late: 0, early: 0 };
/** Shakes a second between a pipe this many cents out and the one it is heard against. */
export const beatOf = (p, cents) => (Math.abs(cents) / 1200) * Math.LN2 * p.f * p.harm;
export const heard = (w, i) => { const s = w.pipes[i]; return s.off + s.hand + s.sun + (PIPES[i].room === 'swell' ? w.box : 0); };
export const warmth = (w, i) => { const s = w.pipes[i]; return s.hand + s.sun + (PIPES[i].room === 'swell' ? w.box : 0); };

export function begin({ rng, n }) {
  const pipes = PIPES.map(() => ({ off: 0, given: false, hand: 0, sun: 0, out: false, found: false, proved: false, taps: 0, hot: false, cooled: false, seen: -99 }));
  const row = (id) => PIPES.map((p, i) => [p, i]).filter(([p]) => ROWS[p.row].id === id).map(([, i]) => i);
  const sour = (i) => { const s = pipes[i]; s.out = s.given = true; s.off = Math.round(rng.range(9, 19)) * (rng.chance(0.62) ? -1 : 1); };
  const gl = row('gl'), first = gl[9];
  pipes[first].out = pipes[first].given = true; pipes[first].off = -13;             // one is always beside you when you start
  sour(rng.pick(gl.slice(2, 7)));
  for (const [id, many] of [['gr', 1], ['bl', 1], ['br', 2], ['sb', 1], ['sf', 1], ['pd', 2]]) for (const i of rng.shuffle(row(id).slice(1)).slice(0, many)) sour(i);
  return {
    me: { ...newWalker(-0.75, 3.72), yaw: -0.5, pitch: -0.03, gone: 0, wait: 0 },
    pipes, box: 0, focus: -1, since: 0, hears: null, listen: 0,
    stuck: null, next: 118 + rng.range(0, 24), stuckTimes: 0, offer: null, hold: 0,
    line: null, told: {}, quiet: 0, minute: 0, done: null, total: 10,
  };
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** The pipe in front of these eyes that a hand could reach, or -1. */
export function facing(w, wide = 0.3) {
  const { me } = w; let best = -1, low = wide;
  for (let i = 0; i < PIPES.length; i++) {
    const p = PIPES[i], dx = p.x - me.x, dz = p.z - me.z;
    if (Math.abs(dz) > 2.1 || Math.abs(dx) > 1.6 || -dz * p.face < 0.2) continue;
    if (p.room !== roomAt(me.x, me.z)) continue;
    const d = Math.hypot(dx, dz); if (d > 2.1) continue;
    let a = Math.abs(wrap(Math.atan2(dx, -dz) - me.yaw));
    if (i === w.focus) a -= 0.035;                             // it doesn't flicker between two
    if (a < low) { low = a; best = i; }
  }
  return best;
}
const tell = (w, say, id, once = true) => { if (once && w.told[id]) return; w.told[id] = 1; w.line = { id, left: 6.5 }; say('line', { id }); };

export function step(w, { seats, n, dt, t, rng, say, end }) {
  const s = seats[0], me = w.me, day = n.day;
  // ---- your eyes and feet ----
  const turn = s.look('look'), m = s.stick('move');
  me.yaw = wrap(me.yaw + turn.x); me.pitch = Math.max(-1.25, Math.min(1.25, me.pitch - turn.y));
  const go = byCamera(m, me.yaw), ox = me.x, oz = me.z;
  walk(me, go, ground, SOLIDS, dt, { ...WALK, speed: n.speed });
  me.gone += Math.hypot(me.x - ox, me.z - oz);
  if (me.gone > 0.72) { me.gone = 0; say('step', { on: roomAt(me.x, me.z), gain: 0.8 + rng() * 0.4, pitch: 0.9 + rng() * 0.2 }); }
  const room = roomAt(me.x, me.z);
  if (s.assist && w.focus >= 0 && !turn.x && m.len < 0.2) { const p = PIPES[w.focus]; me.yaw = wrap(me.yaw + wrap(Math.atan2(p.x - me.x, -(p.z - me.z)) - me.yaw) * Math.min(1, dt * 3)); }

  // ---- warmth: the sun, your hands, the stuffy box ----
  const sun = sunAt(t, day);
  w.box += ((room === 'swell' ? n.box : 0) - w.box) * dt / (room === 'swell' ? 55 : 22);
  for (let i = 0; i < PIPES.length; i++) {
    const q = w.pipes[i], p = PIPES[i], lit = inSun(p, sun);
    q.sun += ((lit ? n.sun : 0) - q.sun) * dt / (lit ? 11 : p.cool);
    q.hand *= 1 - dt / p.cool;
  }

  // ---- which pipe, and what you hear ----
  const f = facing(w);
  if (f !== w.focus) { w.focus = f; w.since = 0; w.listen = 0; if (f >= 0) say('speak', { pipe: f, pan: panOf(me, PIPES[f]) }); } else w.since += dt;
  w.hears = null;
  if (f >= 0) {
    const p = PIPES[f], q = w.pipes[f]; q.hand += n.breath * dt; q.seen = t;
    const cents = heard(w, f), warm = warmth(w, f), beat = beatOf(p, cents);
    w.hears = { beat, warm, clear: !w.stuck };
    if (w.since > 0.45 && !w.stuck) {
      if (!q.found && q.out && beat > 0.35) { q.found = true; w.quiet = 0; say('found', { pipe: f }); tell(w, say, 'found'); }
      if (q.out && !q.proved && q.sun > 4) tell(w, say, 'sun');
      const still = Math.abs(cents) <= TRUE;
      if (q.out && still && q.taps) {
        if (warm > COLD) tell(w, say, 'warm');
        else if ((w.listen += dt) > 0.8 && !q.proved) { q.proved = true; q.found = true; say('true', { pipe: f, left: left(w) }); if (left(w)) tell(w, say, 'true'); else tell(w, say, 'all'); }
      } else w.listen = 0;
      if (q.out && !q.proved && q.taps && !still && warm < COLD && q.cooled) tell(w, say, 'flat');
    }
  }
  for (const q of w.pipes) if (q.taps) { if (q.hand + q.sun > COLD) q.hot = true; else if (q.hot) { q.hot = false; q.cooled = true; } }

  // ---- the knife ----
  const dir = s.down('sharp') ? 1 : s.down('flat') ? -1 : 0, fresh = s.pressed('sharp') || s.pressed('flat');
  me.wait = Math.max(0, me.wait - dt);
  if (dir && f >= 0 && (fresh || (me.wait === 0 && s.held(dir > 0 ? 'sharp' : 'flat') > 0.38))) {
    const p = PIPES[f], q = w.pipes[f];
    q.off = Math.max(-40, Math.min(40, q.off + dir * n.tap)); q.hand = Math.min(16, q.hand + (p.wood ? n.warm * 0.35 : n.warm)); q.taps++; q.cooled = false; q.proved = false; q.out = true; q.found = true;
    me.wait = 0.17; w.listen = 0; say('tap', { pipe: f, dir, pan: panOf(me, p), pitch: dir > 0 ? 1.06 : 0.94, wood: p.wood });
  } else if (fresh && f < 0) say('air', {});

  // ---- a stuck note: it sings until someone frees it, and nothing can be heard past it ----
  if (!w.stuck && t > w.next && t < day - 45 && w.stuckTimes < 2) {
    const far = PIPES.map((p, i) => i).filter((i) => !w.pipes[i].out && PIPES[i].room !== room && Math.hypot(PIPES[i].x - me.x, PIPES[i].z - me.z) > 4 && !(PIPES[i].wood));
    if (!far.length) w.next = t + 30;                          // someone has tapped everything out of reach: the masher found this
    else { const i = rng.pick(far); w.stuck = { pipe: i, t: 0 }; w.stuckTimes++; say('stuck', { pipe: i }); tell(w, say, `stuck-${PIPES[i].room}`, false); }
  }
  w.offer = null;
  if (w.stuck) { w.stuck.t += dt; const p = PIPES[w.stuck.pipe]; if (p.room === room && Math.hypot(p.x - me.x, p.z - me.z) < 2.1) w.offer = 'free'; }
  if (!w.offer && Math.hypot(DOOR.x - me.x, DOOR.z - me.z) < 1.0) w.offer = 'leave';
  if (w.offer === 'free' && s.pressed('use')) { say('freed', { pipe: w.stuck.pipe }); w.stuck = null; w.next = t + 150 + rng.range(0, 30); w.offer = null; w.hold = 0; }
  w.hold = w.offer === 'leave' && s.down('use') ? w.hold + dt : 0;

  // the one at the keys can hear what you have not found
  w.quiet += dt; if (w.stuck) w.quiet = 0;
  if (w.quiet > n.hint && !w.line && t < day - 40) { const lost = w.pipes.findIndex((q) => q.given && !q.found); w.quiet = 0; if (lost >= 0) tell(w, say, `hint-${ROWS[PIPES[lost].row].id}`, false); }

  // ---- the afternoon ----
  if (t > 0.8) tell(w, say, 'start');
  const minute = Math.floor((t / day) * 120);
  for (const at of [60, 90, 110]) if (w.minute < at && minute >= at) { say('bell', { at }); if (at > 60) tell(w, say, `at-${at}`); }
  w.minute = minute;
  if (w.line && (w.line.left -= dt) <= 0) w.line = null;
  if (!w.done && (t >= day || w.hold > 0.7)) { w.done = tally(w, t, day); say('six', {}); end(w.done); }
}
export const left = (w) => w.pipes.filter((q) => q.out && !q.proved).length;
const panOf = (me, p) => Math.max(-0.9, Math.min(0.9, Math.sin(Math.atan2(p.x - me.x, -(p.z - me.z)) - me.yaw)));
/** What the church will hear: every pipe cold. */
export function tally(w, t, day) {
  const marks = w.pipes.map((q, i) => ({ i, off: q.off, q })).filter(({ q }) => q.out).map(({ i, off, q }) => ({ i, off, given: q.given, how: Math.abs(off) <= TRUE ? 'true' : Math.abs(off) <= NEAR ? 'near' : 'sour' }));
  const count = (h, g = true) => marks.filter((m) => m.how === h && m.given === g).length, trues = count('true'), near = count('near'), sour = count('sour');
  const spoiled = count('near', false) + count('sour', false), spare = Math.max(0, Math.round((1 - t / day) * 120));   // spoiled: good pipes tuned while they were warm
  return { won: trues >= 8 && spoiled <= 2 && !w.stuck, score: Math.max(0, trues * 10 + near * 4 - spoiled * 5 - (w.stuck ? 20 : 0) + (trues === 10 && !spoiled && !w.stuck ? Math.round(spare / 3) : 0)), trues, near, sour, spoiled, spare, stuck: w.stuck?.pipe, marks };
}
