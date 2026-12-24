// Players made of code. They find the sour pipes the way a person does: they walk along the rows and listen.
import { PIPES, ROWS, roomAt } from './place.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LANE = { front: 3.7, back: 0.12, swell: -2.62, loft: -2.55 };
// from each place, the corners to go round to the middle of the back passage
const WAY = { front: [[0, 3.7]], back: [], aisle: [], swell: [[1.75, -2.62], [0, -2.62]], loft: [[-4.3, -2.55], [-4.3, -1.25], [-0.5, -1.25]] };
const HUB = [0, 0.12];
function route(me, room, x) {
  const from = roomAt(me.x, me.z), z = LANE[room];
  if (from === room) return [[x, z]];
  const out = from === 'aisle' ? [] : WAY[from].slice();
  if (from === 'loft' && me.z > -1.8) out.shift();
  return [...out, ...(room === 'front' || from === 'front' || room === 'back' || from === 'back' ? [HUB] : [[0, -1.6]]), ...WAY[room].slice().reverse(), [x, z]];
}
/** ways: how it hears (noise), how long it dwells, whether it lets things cool, whether it knows the sun lies. */
function mind({ careful = 0, noise, knows, back, slow, sun, lead }) {
  return (w, _, { t, rng, memory: M }) => {
    const me = w.me, act = {};
    M.rows ??= ['gl', 'gr', 'br', 'bl', 'sb', 'sf', 'pd']; M.visits ??= {}; M.job ??= null; M.rest ??= 0;
    const goTo = (room, x, look, far = 1.4) => {
      if (M.key !== `${room}${x.toFixed(2)}`) { M.key = `${room}${x.toFixed(2)}`; M.path = route(me, room, x); }
      while (M.path.length > 1 && Math.hypot(M.path[0][0] - me.x, M.path[0][1] - me.z) < 0.22) M.path.shift();
      const [px, pz] = M.path[0], dx = px - me.x, dz = pz - me.z, d = Math.hypot(dx, dz), last = M.path.length === 1;
      const near = last && d < 0.1; let want = look !== undefined && last && d < far ? look : Math.atan2(dx, -dz);
      if (near && look === undefined) want = me.yaw;
      const by = wrap(want - me.yaw); act.look = [Math.max(-slow.turn, Math.min(slow.turn, by)), 0];
      if (!near) { const k = Math.min(1, d / 0.35) * (Math.abs(by) > 1 && !(last && look !== undefined) ? 0.25 : 1) * (M.pace ?? 1), c = Math.cos(me.yaw), s = Math.sin(me.yaw), ux = dx / d, uz = dz / d; act.move = [(ux * c + uz * s) * k, -(ux * s - uz * c) * k]; }
      return near && Math.abs(by) < 0.05;
    };
    const faceYaw = (p) => Math.atan2(p.x - me.x, -(p.z - me.z));
    const raw = w.hears ? w.hears.beat * (1 + (rng() - 0.5) * noise) : 0;
    if (M.ear !== w.focus) { M.ear = w.focus; M.avg = raw; } M.avg += (raw - M.avg) * 0.12;   // an ear takes a moment
    const beat = M.avg;
    if (M.rest > 0) { M.rest -= 1 / 60; return {}; }
    // a stuck note first: nothing can be heard past it
    if (w.stuck) {
      M.react = (M.react ?? 0) + 1 / 60; if (M.react < slow.react * 4) return {};
      const p = PIPES[w.stuck.pipe]; M.pace = 1; if (goTo(p.room, p.x, faceYaw(p)) || w.offer === 'free') { M.tick = !M.tick; act.use = M.tick ? 1 : 0; } return act;
    }
    M.react = 0;
    // the pipe in hand
    if (M.job) {
      const J = M.job, p = PIPES[J.i]; M.pace = 1;
      if (!J.there) { J.there = goTo(p.room, Math.max(-5.3, Math.min(5.3, p.x)), faceYaw(p)); J.wait = 0; if (J.there) J.t = 0; return act; }
      act.look = [Math.max(-0.05, Math.min(0.05, wrap(faceYaw(p) - me.yaw))), 0];
      J.wait -= 1 / 60; J.t += 1 / 60;
      if (w.focus !== J.i) { if (J.t > 3) M.job = null; return act; }
      if (J.t < 0.9 + slow.react || J.wait > 0) return act;
      const v = (M.visits[J.i] ??= { n: 0, at: 0, done: false }), fast = beat > J.still;
      if (J.extra > 0) { act.sharp = 1; J.extra--; J.wait = 0.2; J.made++; return act; }
      if (!fast) {
        if (J.made && knows && !J.led) { J.led = true; J.extra = Math.round(J.made * lead); if (J.extra) return act; }
        v.n++; v.at = t; v.done = !J.made || !back || v.n >= back; M.job = null; M.rest = slow.react; return act;
      }
      if (J.last !== null && beat > J.last * 1.015) J.dir = -J.dir;           // it shakes faster: the wrong way
      J.last = beat; act[J.dir > 0 ? 'sharp' : 'flat'] = 1; J.made++; J.wait = slow.react + 0.14;
      if (J.made > 40) { v.done = true; M.job = null; }
      return act;
    }
    const take = (i) => { M.job = { i, there: false, dir: (M.visits[i]?.n ?? 0) > 0 ? 1 : rng.chance(0.5) ? 1 : -1, last: null, made: 0, wait: 0, still: PIPES[i].f * PIPES[i].harm * 5.776e-4 * 1.75 }; };
    // something heard on the way
    if (w.focus >= 0 && w.since > 0.3 && beat > 0.6 && !M.visits[w.focus] && !(sun && w.pipes[w.focus].sun > 2) && (w.pipes[w.focus].out || !careful || ((M.fooled ??= {})[w.focus] ??= rng()) > careful)) { take(w.focus); return act; }
    // one that has had time to cool, if it is near or there is nothing else
    const cooled = Object.entries(M.visits).filter(([, v]) => !v.done && t - v.at > 34).map(([i]) => +i), here = roomAt(me.x, me.z);
    const near = cooled.find((i) => PIPES[i].room === here) ?? (M.rows.length ? undefined : cooled[0]);
    if (near !== undefined && !(sun && w.pipes[near].sun > 2)) { take(near); return act; }
    // walk the next row and listen
    if (M.rows.length) {
      const row = ROWS.find((r) => r.id === M.rows[0]), first = Math.abs(row.x0 - me.x) < Math.abs(row.x1 - me.x) ? row.x0 : row.x1;
      M.from ??= first; const to = M.from === row.x0 ? row.x1 : row.x0, look = row.face > 0 ? 0 : Math.PI;
      if (!M.at) { M.pace = 1; if (goTo(row.room, M.from, look)) M.at = true; return act; }
      M.pace = slow.pace; if (goTo(row.room, to, look, 99)) { M.rows.shift(); M.from = undefined; M.at = false; }
      return act;
    }
    // a second listen to rows, once, for what the sun hid
    if (sun && !M.again && t < 400) { M.again = true; M.rows = ['gl', 'gr', 'br', 'bl']; return act; }
    const waiting = Object.values(M.visits).some((v) => !v.done);
    if (!waiting && back && sun) { if (goTo('front', -5.3)) act.use = 1; return act; }     // finished early: down to the church
    return act;
  };
}
export const bots = {
  /** Knows what warmth does: taps a little past still, leaves, comes back. */
  able: mind({ careful: 0.97, noise: 0.1, knows: true, lead: 0.42, back: 4, sun: true, slow: { turn: 0.07, react: 0.12, pace: 0.24 } }),
  /** Late, half deaf, comes back only once, and now and then tunes a good pipe because it sounded wrong while warm. */
  clumsy: mind({ careful: 0.9, noise: 0.5, knows: false, lead: 0, back: 2, sun: false, slow: { turn: 0.045, react: 0.42, pace: 0.22 } }),
  /** Tunes each pipe until it is still and never thinks of it again, as if warmth did nothing. */
  without: mind({ noise: 0.1, knows: false, lead: 0, back: 0, sun: false, slow: { turn: 0.07, react: 0.12, pace: 0.24 } }),
  /** Presses everything everywhere. It once broke the rules by tapping every pipe that could have stuck. */
  masher: (w, _, { rng, t }) => ({ move: [Math.sin(t * 0.7), -Math.cos(t * 0.31)], look: [(rng() - 0.5) * 0.3, (rng() - 0.5) * 0.1], sharp: rng() < 0.5 ? 1 : 0, flat: rng() < 0.5 ? 1 : 0, use: rng() < 0.02 ? 1 : 0 }),
  idle: () => ({}),
};
