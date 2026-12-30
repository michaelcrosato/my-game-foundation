// Loose things with weight, in two dimensions: piles, towers that lean and go over, chains, rope bridges, ragdolls, a crane
// with a load, a catapult, dominoes, a car on springs. Seen from the side, or from above with no gravity and a floor that rubs.
//
//   import * as Piles from '../../shelf/piles.js';
//   world.pile = Piles.newPile();                                            // in begin(): plain data, and nothing else is kept anywhere
//   Piles.add(world.pile, { line: [[0, 9], [16, 9]] });                      // the ground, drawn from left to right
//   const crate = Piles.add(world.pile, { x: 8, y: 2, w: 1, h: 1, kind: 'crate' });    // your own words on it are kept
//   for (const e of Piles.step(world.pile, dt)) say(e.name, e);              // in step(): hit, landed, toppled, broke, rest
//   c.translate(b.x, b.y); c.rotate(b.a); c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);    // in the show, for each b of pile.bodies
//   for (const b of world.pile.bodies) blend.keep(b.id, [b.x, b.y, b.a]);    // in stepped(), for smooth drawing: a goes on past a whole turn, so it blends
//
// x goes right, y goes DOWN, a grows clockwise: as on a canvas, and as in platform.js. x, y is the middle of a thing's weight.
// Keep a thing's `id`, never the thing itself, in the rest of your world: one thing in one place, or a saved play has it twice.
//
// It plays the same in every browser, and goes on the same from a saved play. So in here only + - * / and Math.sqrt touch a number:
// the standard fixes those to the last bit, and leaves Math.sin, cos, atan2, hypot, exp and ** to each browser. Sine, cosine and
// the angle of a direction are our own, below. Do the same in rules that must match between two people's browsers.
//
// Leave it when
// - it has to be piles in 3D: use Rapier (@dimforge/rapier3d-compat, a build of the base knows it). Its state isn't plain data, but
//   world.takeSnapshot() gives bytes: keep them in your world as text (btoa) when a play is saved, and World.restoreSnapshot() goes
//   on the same with the same handles, about 2,300 letters a box. Its -deterministic-compat build is the one that promises the same
//   in every browser.
// - it is soft (jelly, cloth, dough) or runs (water, sand by the thousand): that is another sum altogether.
// - somebody runs and jumps: platform.js feels better than any box with friction. Put them together with a fixed body that you move.
// - things only fly and burst: a few lines of your own are cheaper.
//
// What it costs, measured in Node on a 2.1 GHz server: 200 awake in one heap 0.8 ms a step, 1000 asleep nothing, 1000 asleep beside one that
// moves 0.5 to 0.9 ms. A phone is four to six times slower: 200 awake there are 3 to 5 ms of a frame's 16, so keep it to 150 to 200 awake, 100 if
// the show is dear. A saved thing is about 480 letters.
//
// How it works, if you have to change it: every step is cut in parts. In each, speeds are solved softly against touches and joints,
// places move, and the speed that the softness added is taken out again (the "soft step" of Erin Catto's Box2D 3, written anew here).

/** Everything worth tuning. Give step() the ones you change: { gravity: 30 }. */
export const PILE = {
  gravity: 20,        // units a second a second, down; or { x, y }. 0 from above. Real is 10 for metres, which looks slow on a screen
  grip: 0,            // from above: how fast the floor stops what slides. 0: no floor. 8 is a carpet, 1 is ice
  air: 0.05,          // the part of its speed a thing loses in a second
  size: 1,            // how big an ordinary thing is in your units: 1 for metres or squares, 40 for pixels
  parts: 4,           // small steps in a step. More is stiffer and dearer: 8 for long chains with heavy loads
  firm: 45,           // how hard things are to press into each other, in swings a second. Lower is softer; more than 60 shakes
  apart: 3,           // the fastest that things are pushed out of each other: higher pops, lower sinks
  top: 100,           // nothing goes faster
  bounce: 1,          // knocks slower than this don't bounce, or nothing would come to rest
  hear: 1,            // knocks slower than this aren't told
  tip: 0.9,           // turned this far (radians) from how it last lay, a thing has toppled
  still: 0.05,        // slower than this ...
  doze: 0.5,          // ... for so many seconds and it sleeps until something touches it. Infinity: never
};

export const newPile = () => ({ bodies: [], joints: [], floors: [], touch: [], seq: 0, rest: false, pull: [0, 0], size: 1 });

// ---- sine and cosine ----------------------------------------------------------------------------------------------------------
let sn = 0, cs = 1;
/** Sets sn and cs. A quarter turn at most, by the first terms of the series: right to 14 digits, and the same 14 everywhere. */
function turn(a) {
  const k = Math.floor(a * 0.6366197723675814 + 0.5), r = a - k * 1.5707963267341256 - k * 6.077100506506192e-11, q = r * r;
  const s = r * (1 - q * (1 / 6 - q * (1 / 120 - q * (1 / 5040 - q * (1 / 362880 - q * (1 / 39916800 - q / 6227020800))))));
  const c = 1 - q * (1 / 2 - q * (1 / 24 - q * (1 / 720 - q * (1 / 40320 - q * (1 / 3628800 - q * (1 / 479001600 - q / 87178291200))))));
  switch (k & 3) { case 0: sn = s; cs = c; break; case 1: sn = c; cs = -s; break; case 2: sn = -s; cs = -c; break; default: sn = -c; cs = s; }
}
export const sin = (a) => { turn(a); return sn; };
export const cos = (a) => { turn(a); return cs; };
/** Which way (x, y) points: Math.atan2(y, x), but the same in every browser. A guess, and three corrections. */
export function angle(x, y) {
  const l = Math.sqrt(x * x + y * y); if (!(l > 0)) return 0; x /= l; y /= l;
  const ax = Math.abs(x), ay = Math.abs(y), g = ax > ay ? (ay / ax) * 0.8 : 1.5708 - (ax / ay) * 0.8; let a = x < 0 ? 3.1416 - g : g; if (y < 0) a = -a;
  for (let i = 0; i < 3; i++) { turn(a); const e = y * cs - x * sn; a += e * (1 + e * e / 6); }
  return a;
}

// ---- putting things in and taking them out -------------------------------------------------------------------------------------
const wrong = (words) => { throw new Error(`piles: ${words}`); };
const idOf = (b) => (b && typeof b === 'object' ? b.id : b ?? 0);

/**
 * Adds a thing and returns it; its place in pile.bodies is where it lives. One of these gives its shape:
 *   r                      a ball
 *   w, h                   a box
 *   pts: [[x, y], ...]     corners round (x, y), up to 8; what is between them is filled, so a dent needs parts
 *   parts: [{ x, y, a, r | w, h | pts }, ...]   several shapes that are one thing: a cup, a hook, a basket
 *   line: [[x, y], ...]    ground, always fixed. Things lie on the side that is up when it is drawn from left to right, and may come
 *                          through it from below. Once round clockwise is a hill, the other way a bowl. The first point again at the end closes it
 * and any of
 *   x, y, a, vx, vy, va    where it is and how it moves (va: radians a second)
 *   fixed: true            never moves by itself. Give it vx, vy or va and it goes that way and nothing stops it: a lift, a door, a drum
 *   m, or density: 1       its weight, or how much of it there is in a square unit
 *   friction: 0.6          0 is ice. For two things it's the root of both multiplied, so a slope of tan = that is where they start to slide
 *   bounce: 0              to 1. The bouncier of the two counts
 *   roll: 0.02             what slows a ball that rolls
 *   belt: 0                how fast its skin runs: along the top to the right when it's more than 0
 *   upright: true          it never turns
 *   pass: 3                things with the same number go through each other
 *   ghost: true            it touches nothing, and nothing it
 *   grip: 1                from above: how much of the floor's grip it feels
 * To read: `still` seconds it has lain still, `sleep` 0 while it's awake, `air` seconds since something was under it. x, y, a, the speeds and the
 * shape may be changed at any time; after a change to a sleeping thing call wake(). What falls out of your world falls on: remove() it.
 */
export function add(p, { fixed = false, density = 1, m, ...what }) {
  const b = { id: ++p.seq, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, m: 0, friction: 0.6, bounce: 0, roll: 0.02, belt: 0, sleep: 0, still: 0, air: 0, lay: 0, over: false, ...what };
  b.id = p.seq; b.lay = b.a;                                // lay: how it lay when it last came to rest; over: toppled since then
  const shapes = b.parts ? (b.parts = b.parts.map((s) => ({ ...s }))) : [b]; let area = 0, mx = 0, my = 0, spin = 0;
  if (b.line) { if (b.line.length < 2) wrong('a line needs two points'); b.line = b.line.map(([x, y]) => [x, y]); }
  else {
    for (const s of shapes) {
      let A, I, x = 0, y = 0;
      if (s.pts) { s.pts = hull(s.pts); [A, x, y, I] = weigh(s.pts); if (!(A > 0)) wrong('these pts are on one line'); s.pts = s.pts.map(([px, py]) => [px - x, py - y]); }
      else if (s.r > 0) { A = 3.141592653589793 * s.r * s.r; I = s.r * s.r / 2; } else if (s.w > 0 && s.h > 0) { A = s.w * s.h; I = (s.w * s.w + s.h * s.h) / 12; }
      else wrong(`a thing needs r, w and h, pts, parts or line; this has ${Object.keys(what).join(', ')}`);
      if (s !== b) { turn(s.a ?? 0); s.x = (s.x ?? 0) + x * cs - y * sn; s.y = (s.y ?? 0) + x * sn + y * cs; s.a ??= 0; } else if (s.pts) { mx = x * A; my = y * A; }
      const ox = s === b ? 0 : s.x, oy = s === b ? 0 : s.y; area += A; if (s !== b) { mx += ox * A; my += oy * A; } spin += A * (I + ox * ox + oy * oy);
    }
    mx /= area; my /= area; spin = spin / area - (b.parts ? mx * mx + my * my : 0);        // x, y was the middle of the drawing: from here on it is the middle of the weight
    if (b.parts) for (const s of shapes) { s.x -= mx; s.y -= my; }
    turn(b.a); b.x += mx * cs - my * sn; b.y += mx * sn + my * cs;
    if (b.parts || b.pts) b.spin = spin;                                                  // how hard it is to turn, for a weight of 1. A ball's and a box's come from r, w and h, so those may be changed at any time
    b.m = fixed ? 0 : m ?? density * area;
    if (!(b.m >= 0)) wrong(`a weight of ${b.m}`);
  }
  p.bodies.push(b); p.rest = false; return b;
}
/** The corners in order, dents filled: always round the same way, whichever way they were given. */
function hull(pts) {
  const P = pts.map(([x, y]) => [x, y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const o = []; for (const q of list) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 1e-9) o.pop(); o.push(q); } o.pop(); return o; };
  const out = [...half(P), ...half(P.reverse())]; if (out.length < 3) wrong('these pts are on one line'); if (out.length > 8) wrong(`${out.length} corners: 8 at most, or use parts`); return out;
}
function weigh(P) {                                         // area, middle, and how hard it is to turn round its middle
  let A = 0, x = 0, y = 0, I = 0; const [ox, oy] = P[0];
  for (let i = 1; i + 1 < P.length; i++) { const ax = P[i][0] - ox, ay = P[i][1] - oy, bx = P[i + 1][0] - ox, by = P[i + 1][1] - oy, c = (ax * by - ay * bx) / 2; A += c; x += c * (ax + bx) / 3; y += c * (ay + by) / 3; I += c * (ax * ax + ax * bx + bx * bx + ay * ay + ay * by + by * by) / 6; }
  x /= A; y /= A; return [A, x + ox, y + oy, I / A - x * x - y * y];
}
/** The thing with this id, or null. */
export function get(p, id) { const i = find(p.bodies, idOf(id)); return i < 0 ? null : p.bodies[i]; }
function find(B, id) { let lo = 0, hi = B.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1, v = B[m].id; if (v === id) return m; if (v < id) lo = m + 1; else hi = m - 1; } return -1; }
/** Takes a thing out, its joints as well, and wakes what lay on it. Never cut it out of pile.bodies yourself, or what lay on it hangs in the air. */
export function remove(p, id) {
  id = idOf(id); const i = find(p.bodies, id); if (i < 0) return false;
  const T = p.touch; wake(p, id); for (let o = 0; o < T.length; o += 5) if (T[o] === id || T[o + 1] === id) wake(p, T[o] === id ? T[o + 1] : T[o]);
  p.bodies.splice(i, 1); p.rest = false; for (const j of p.joints.filter((j) => j.a === id || j.b === id)) cut(p, j); return true;
}
/** Wakes a thing and all that slept with it. Do it after you moved something by hand, or changed a joint. A push, a new speed and a touch wake by themselves. */
export function wake(p, id) { const b = get(p, id); if (!b?.sleep) { if (b) b.still = 0; return; } const s = b.sleep; for (const o of p.bodies) if (o.sleep === s) { o.sleep = 0; o.still = 0; } p.rest = false; }

// ---- joints ----------------------------------------------------------------------------------------------------------------------
// a and b are things or their ids; 0 is the world itself, which never moves. Each returns the joint, plain data in pile.joints with an id of its
// own. All take { breaks }: the pull that parts them. A thing of weight m hangs with a pull of m times gravity; a fall pulls many times that.
// Two things that are joined don't touch each other, unless { meet: true }.
const local = (b, x, y) => { if (!b) return [x, y]; turn(b.a); const dx = x - b.x, dy = y - b.y; return [dx * cs + dy * sn, dy * cs - dx * sn]; };
const world = (b, x, y) => { if (!b) return [x, y]; turn(b.a); return [b.x + x * cs - y * sn, b.y + x * sn + y * cs]; };
function join(p, kind, a, b, A, B, more) {
  a = idOf(a); b = idOf(b); const oa = get(p, a), ob = get(p, b); if ((a && !oa) || (b && !ob)) wrong(`a ${kind} between ${a} and ${b}, and one of them isn't there`); if (a === b) wrong(`a ${kind} from a thing to itself`);
  const [ax, ay] = local(oa, ...(A ?? (oa ? [oa.x, oa.y] : [0, 0]))), [bx, by] = local(ob, ...(B ?? (ob ? [ob.x, ob.y] : [0, 0])));
  const j = { id: ++p.seq, kind, a, b, ax, ay, bx, by, ...more, f: [0, 0, 0, 0, 0] }; p.joints.push(j); wake(p, a); wake(p, b); return j;
}
/**
 * A pin through both at (x, y): a hinge. { lo, hi } how far it turns, in radians from how it is now (0 and 0: it doesn't, they are one
 * piece until it breaks). { speed, power } a motor: radians a second, and how strong. A speed of 0 with some power is a stiff hinge.
 */
export const pin = (p, a, b, x, y, more = {}) => join(p, 'pin', a, b, [x, y], [x, y], { ref: (get(p, b)?.a ?? 0) - (get(p, a)?.a ?? 0), ...more });
const apart = (p, a, b, from, to) => { const A = from ?? spot(p, a), B = to ?? spot(p, b), x = B[0] - A[0], y = B[1] - A[1]; return Math.sqrt(x * x + y * y); }, spot = (p, id) => { const b = get(p, id); return b ? [b.x, b.y] : [0, 0]; };
/** No further apart than `long`. { from, to } the two ends, [x, y] in the world (else the middles); { long } else as far as it is now; { rod: true } no nearer either. */
export const rope = (p, a, b, { from, to, ...more } = {}) => join(p, 'rope', a, b, from, to, { long: apart(p, a, b, from, to), ...more });
/** Pulls and pushes towards `long`. { hz } how many times a second it swings, whatever hangs on it; { damp } 0 swings on, 1 doesn't swing. */
export const spring = (p, a, b, { from, to, ...more } = {}) => join(p, 'spring', a, b, from, to, { long: apart(p, a, b, from, to), hz: 3, damp: 0.3, ...more });
/** A wheel b on a car a: it moves only along `way` ([0, 1] is up and down), on a spring, and turns. { lo, hi } how far it moves, { speed, power } the motor. */
export const wheel = (p, a, b, { at, way = [0, 1], ...more } = {}) => { const B = at ?? spot(p, b), o = get(p, a), l = Math.sqrt(way[0] * way[0] + way[1] * way[1]), wx = way[0] / l, wy = way[1] / l, [ux, uy] = o ? local(o, o.x + wx, o.y + wy) : [wx, wy]; return join(p, 'wheel', a, b, B, B, { ux, uy, hz: 4, damp: 0.7, lo: -0.3, hi: 0.3, ...more }); };
/**
 * A hand, a magnet, a mouse: takes hold of b at (x, y) and pulls that spot softly to joint.x, joint.y, which you move. { power } the most it
 * pulls: without it a hand lifts anything; with it heavy things drag. { turn } an angle to hold it at: 'level' is the nearest quarter turn to
 * how it lies, null lets it swing. cut() lets go, and it flies on as fast as it was.
 */
export const grab = (p, b, x, y, { turn = null, ...more } = {}) => join(p, 'grab', 0, b, [0, 0], [x, y], { x, y, hz: 6, damp: 1, power: null, ...more, turn: turn === 'level' ? Math.floor((get(p, b)?.a ?? 0) / QUARTER + 0.5) * QUARTER : turn });
const QUARTER = 1.5707963267948966;
/** The joint with this id, or null: it may have broken. Keep the id in your world, not the joint. */
export const joint = (p, id) => { id = idOf(id); return p.joints.find((j) => j.id === id) ?? null; };
/** Takes a joint out. */
export function cut(p, joint) { const id = idOf(joint), i = p.joints.findIndex((j) => j.id === id); if (i < 0) return false; const [j] = p.joints.splice(i, 1); wake(p, j.a); wake(p, j.b); return true; }
/** Where a joint's two ends are now: [[x, y], [x, y]], to draw a rope or a spring. */
export const ends = (p, j) => [j.kind === 'grab' ? [j.x, j.y] : world(get(p, j.a), j.ax, j.ay), world(get(p, j.b), j.bx, j.by)];
/**
 * A row of links with pins between, from one point to another: a chain, a rope bridge, a whip. a and b are what its ends hang on: 0 the world,
 * null nothing. { slack: 0.1 } a tenth longer than the way, so it sags. The rest goes to the links ({ density, kind }) and `breaks` to the pins.
 * @returns {{ links: number[], pins: number[] }} ids
 */
export function chain(p, a, b, { from, to, links = 10, h = 0.2, slack = 0, breaks, over = h * 0.5, ...more }) {
  const x = to[0] - from[0], y = to[1] - from[1], d = Math.sqrt(x * x + y * y), long = (d * (1 + slack)) / links, down = Math.sqrt(Math.max(0, long * links * long * links - d * d)) / 2, s = x < 0 ? -1 : 1;
  const way = (k) => { const t = k / links, low = (t < 0.5 ? t : 1 - t) * 2 * down; return [from[0] + x * t - (y / d) * low * s, from[1] + y * t + (x / d) * low * s]; };    // two straight halves, the middle hanging down
  const ids = [], pins = []; let last = a, was = way(0);
  for (let k = 1; k <= links; k++) { const at = way(k), l = add(p, { x: (was[0] + at[0]) / 2, y: (was[1] + at[1]) / 2, a: angle(at[0] - was[0], at[1] - was[1]), w: long + over, h, ...more }); ids.push(l.id); if (last !== null) pins.push(pin(p, last, l, was[0], was[1], { breaks }).id); last = l.id; was = at; }
  if (b !== null) pins.push(pin(p, last, b, to[0], to[1], { breaks }).id); return { links: ids, pins };
}

// ---- pushing ---------------------------------------------------------------------------------------------------------------------
/** A knock at (x, y), else in the middle: weight times speed, so (3 * b.m, 0) makes it 3 faster. */
export function push(p, id, ix, iy, x, y) { const b = get(p, id); if (!b || !(b.m > 0)) return; wake(p, b); b.vx += ix / b.m; b.vy += iy / b.m; if (x !== undefined && !b.upright) b.va += ((x - b.x) * iy - (y - b.y) * ix) / (b.m * spinOf(b)); }
const spinOf = (b) => b.spin ?? (b.r > 0 ? (b.r * b.r) / 2 : (b.w * b.w + b.h * b.h) / 12);
/** Air that moves at (vx, vy): call it every step. Broad and light things go first. { hold } how hard it blows, { within: [x0, y0, x1, y1] } where. What it couldn't move sleeps on. */
export function wind(p, vx, vy, dt, { hold = 1, within } = {}) {
  look(p); const g = Math.sqrt(p.pull[0] * p.pull[0] + p.pull[1] * p.pull[1]);
  p.bodies.forEach((b, i) => {
    if (!(b.m > 0) || b.ghost || (within && (b.x < within[0] || b.x > within[2] || b.y < within[1] || b.y > within[3]))) return;
    const dx = vx - b.vx, dy = vy - b.vy, l = Math.sqrt(dx * dx + dy * dy); if (!(l > 0)) return;
    const k = (hold * broad(i + 1, dx / l, dy / l)) / b.m; if (b.sleep) { if (k * l < g * 0.25) return; wake(p, b); }
    const f = Math.min(1, k * dt); b.vx += dx * f; b.vy += dy * f;
  });
}
/** How broad thing i is to something that comes along (ux, uy). Needs look(). */
function broad(i, ux, uy) { let s = 0; for (let k = FROM[i]; k < FROM[i + 1]; k++) s += KIND[k] === 1 && HW[k] ? 2 * (HW[k] * Math.abs(ux * KS[k] - uy * KC[k]) + HH[k] * Math.abs(ux * KC[k] + uy * KS[k])) : 2 * (HW[k] || IN[k]); return s; }
/** A bang at (x, y): full in the middle, nothing at r. `power` is the speed it gives a box of 1 by 1 that weighs 1. @returns {number[]} the ids it moved */
export function blast(p, x, y, r, power) {
  look(p); const out = [];
  p.bodies.forEach((b, i) => {
    if (!(b.m > 0) || b.ghost) return; const q = nearest(i + 1, x, y), fall = 1 - q.d / r; if (!(fall > 0)) return;
    let dx = b.x - x, dy = b.y - y; const l = Math.sqrt(dx * dx + dy * dy); if (l > 1e-9) { dx /= l; dy /= l; } else { dx = 0; dy = -1; }
    const I = power * fall * broad(i + 1, dx, dy); push(p, b, dx * I, dy * I, q.x, q.y); out.push(b.id);
  });
  return out;
}
/**
 * Sends a fixed thing to (x, y), and to angle a, by the end of the next step: what stands on it is carried, what stands in the way is pushed.
 * Call it every step while it moves; when you stop, it stops. Writing b.x yourself is a jump: nothing is carried, and what sleeps on it sleeps on
 * in the air.
 */
export function moveTo(p, id, x, y, dt, a) { const b = get(p, id); if (!b) return; b.vx = (x - b.x) / dt; b.vy = (y - b.y) / dt; if (a !== undefined) b.va = (a - b.a) / dt; b.once = true; }
/** From above: a piece of floor of its own, from (x0, y0) to (x1, y1): { grip: 1 } ice, { grip: 20 } mud, { vx, vy } a belt that carries. The last one laid counts. */
export const floor = (p, x0, y0, x1, y1, { grip = null, vx = 0, vy = 0 } = {}) => { const f = { x0, y0, x1, y1, grip, vx, vy }; p.floors.push(f); return f; };

// ---- asking ----------------------------------------------------------------------------------------------------------------------
/** The thing under a point, the one added last if there are several, or null. { near: 0.4 } takes the nearest within that, for thumbs. { any: true } fixed things too. { skip } an id to leave out. */
export function at(p, x, y, { near: r = 0, any = false, skip = 0 } = {}) {
  look(p); let best = null, d = r;
  p.bodies.forEach((b, i) => { if (b.id === skip || b.line || (!any && !(b.m > 0))) return; const q = nearest(i + 1, x, y).d; if (q <= 0 || q < d || (q <= d && !best && r > 0)) { best = b; d = Math.max(0, q); } }); return best;
}
/** Everything that reaches into a circle, in the order it was added. @returns {{ body, d }[]} d: how far its skin is from the middle, 0 when the middle is in it */
export function within(p, x, y, r) { look(p); const out = []; p.bodies.forEach((b, i) => { const d = nearest(i + 1, x, y).d; if (d <= r) out.push({ body: b, d: Math.max(0, d) }); }); return out; }
/** The first thing on the way from (x0, y0) to (x1, y1), or null. { r } a thick ray. { skip } an id, or (body) => true to look through. What it starts in doesn't count. @returns {{ body, x, y, nx, ny, t }} t: 0 to 1 along the way */
export function ray(p, x0, y0, x1, y1, { r = 0, skip = null } = {}) {
  look(p); const dx = x1 - x0, dy = y1 - y0, no = typeof skip === 'function' ? skip : (b) => b.id === idOf(skip); let best = null, t = 1 + 1e-12;
  for (let k = 0; k < cols; k++) { const b = p.bodies[OWN[k] - 1]; if (b.ghost || no(b)) continue; if (cast(k, x0, y0, dx, dy, r) && hitT < t) { t = hitT; best = { body: b, x: x0 + dx * t, y: y0 + dy * t, nx: hitX, ny: hitY, t }; } }
  return best;
}
/** What touches it, and how hard. @returns {{ body, x, y, nx, ny, force }[]} the place, the way it is pushed, and with how much: a thing of weight m that lies on it pushes with m times gravity */
export function touching(p, id) {
  id = idOf(id); const T = p.touch, by = new Map(), out = []; for (let o = 0; o < T.length; o += 5) if (T[o] === id || T[o + 1] === id) { const other = T[o] === id ? T[o + 1] : T[o]; by.set(other, (by.get(other) ?? 0) + T[o + 3]); }
  if (!by.size) return out; look(p); slop = 0.005 * p.size; const me = find(p.bodies, id) + 1;
  for (const [other, force] of by) {
    const i = find(p.bodies, other) + 1; if (!i) continue; let x = 0, y = 0, nx = 0, ny = 0, c = 0;
    for (let k = FROM[me]; k < FROM[me + 1]; k++) for (let q = FROM[i]; q < FROM[i + 1]; q++) { meet(q, k, 0.05 * p.size); for (let e = 0; e < mN; e++) { x += MX[e]; y += MY[e]; nx += mX; ny += mY; c++; } }
    if (!c) continue; const l = Math.sqrt(nx * nx + ny * ny) || 1; out.push({ body: p.bodies[i - 1], x: x / c, y: y / c, nx: nx / l, ny: ny / l, force });
  }
  return out;
}
/** The box round a thing as it lies now: { x0, y0, x1, y1 }. y0 is how high it reaches. */
export function around(p, id) { look(p); const i = find(p.bodies, idOf(id)) + 1; if (!i) return null; const o = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }; for (let k = FROM[i]; k < FROM[i + 1]; k++) { o.x0 = Math.min(o.x0, AX[k]); o.y0 = Math.min(o.y0, AY[k]); o.x1 = Math.max(o.x1, BX[k]); o.y1 = Math.max(o.y1, BY[k]); } return o; }
/** All that presses on it added up: a scale, a plate that opens a door, an egg under a pile. */
export function load(p, id) { id = idOf(id); const T = p.touch; let s = 0; for (let o = 0; o < T.length; o += 5) if (T[o] === id || T[o + 1] === id) s += T[o + 3]; return s; }
/** Has everything that can move come to rest? Also told once as the event 'rest'. */
export const resting = (p) => p.rest;

// ---- the room the sums are done in ---------------------------------------------------------------------------------------------------
// Nothing in here is remembered from one step to the next: all that matters is in the pile. It is here so that a step makes no rubbish.
let cap = 0, X, Y, A, C, S, VX, VY, VA, DX, DY, DA, DC, DS, IM, II, FROM, LIVE, ISLE, TIED, ROUND, UP, CALM, IDS;            // things. Number 0 is the world itself
let capK = 0, cols = 0, KIND, OWN, PART, CX, CY, KC, KS, HW, HH, IN, AX, AY, BX, BY, VS, VN, KEYS; const REF = [];                                 // shapes
let capV = 0, tops = 0, WX, WY, NX, NY;                                                                          // corners
let capQ = 0, Q, QA, QB, QK, QF, QW, count = 0;                                                                  // points that touch
const grown = (old, kind, n) => { const a = new kind(n); if (old) a.set(old); return a; }, F = Float64Array, I32 = Int32Array;
function roomFor(n) { if (n < cap) return; cap = n * 2 + 64; [X, Y, A, C, S, VX, VY, VA, DX, DY, DA, DC, DS, IM, II, UP, IDS] = Array.from({ length: 17 }, () => new F(cap)); [FROM, LIVE, ISLE, TIED, ROUND, CALM] = Array.from({ length: 6 }, () => new I32(cap)); }
function roomForShapes() { capK = capK * 2 + 128; [CX, CY, KC, KS, HW, HH, IN, AX, AY, BX, BY, KEYS] = [CX, CY, KC, KS, HW, HH, IN, AX, AY, BX, BY, KEYS].map((a) => grown(a, F, capK)); [KIND, OWN, PART, VS, VN] = [KIND, OWN, PART, VS, VN].map((a) => grown(a, I32, capK)); }
function roomForCorners() { capV = capV * 2 + 512; [WX, WY, NX, NY] = [WX, WY, NX, NY].map((a) => grown(a, F, capV)); }
function roomForPoints() { capQ = capQ * 2 + 512; Q = grown(Q, F, capQ * WIDE); QK = grown(QK, F, capQ); [QA, QB, QF, QW] = [QA, QB, QF, QW].map((a) => grown(a, I32, capQ)); }

/** Lays out all things and their shapes as they stand now. */
function look(p) {
  const B = p.bodies, N = B.length + 1; if (N > 8191) wrong('8190 things at most'); roomFor(N + 1); cols = 0; tops = 0; REF.length = 0; let last = 0;
  X[0] = Y[0] = A[0] = S[0] = DX[0] = DY[0] = DA[0] = DS[0] = VX[0] = VY[0] = VA[0] = IM[0] = II[0] = 0; C[0] = DC[0] = 1; LIVE[0] = ISLE[0] = 0; FROM[0] = FROM[1] = 0;
  for (let i = 1; i < N; i++) {
    const b = B[i - 1]; if (!(b.id > last)) { B.sort((a, c) => a.id - c.id); if (B.some((c, k) => k && c.id === B[k - 1].id)) wrong('two things with one id. Is one of them a copy?'); return look(p); } last = b.id;     // the order they were added in is the order they are solved in
    turn(b.a); IDS[i] = b.id; X[i] = b.x; Y[i] = b.y; A[i] = b.a; C[i] = cs; S[i] = sn; FROM[i] = cols;
    if (b.parts) for (let q = 0; q < b.parts.length; q++) { const s = b.parts[q]; if (s.a) { turn(b.a + s.a); } else { cs = C[i]; sn = S[i]; } shape(i, q, s, b.x + s.x * C[i] - s.y * S[i], b.y + s.x * S[i] + s.y * C[i], cs, sn); }
    else if (b.line) { for (let q = 0; q + 1 < b.line.length; q++) segment(i, q, b.line, b); }
    else shape(i, 0, b, b.x, b.y, cs, sn);
  }
  FROM[N] = cols; return N;
}
function shape(i, part, s, x, y, c, q) {
  if (cols >= capK) roomForShapes(); const k = cols++; OWN[k] = i; PART[k] = part; CX[k] = x; CY[k] = y; KC[k] = c; KS[k] = q; VS[k] = -1; VN[k] = 0; REF[k] = s; let ex, ey;
  if (s.pts) { KIND[k] = 1; HW[k] = HH[k] = 0; corners(k); ex = Infinity; ey = Infinity; let bx = -Infinity, by = -Infinity, inn = Infinity; for (let v = VS[k]; v < VS[k] + VN[k]; v++) { if (WX[v] < ex) ex = WX[v]; if (WY[v] < ey) ey = WY[v]; if (WX[v] > bx) bx = WX[v]; if (WY[v] > by) by = WY[v]; const d = NX[v] * (WX[v] - x) + NY[v] * (WY[v] - y); if (d < inn) inn = d; } AX[k] = ex; AY[k] = ey; BX[k] = bx; BY[k] = by; IN[k] = inn; return; }
  if (s.r > 0) { KIND[k] = 0; ex = ey = IN[k] = s.r; HW[k] = HH[k] = 0; }
  else { KIND[k] = 1; const w = s.w / 2, h = s.h / 2; HW[k] = w; HH[k] = h; IN[k] = w < h ? w : h; ex = Math.abs(c) * w + Math.abs(q) * h; ey = Math.abs(q) * w + Math.abs(c) * h; }
  AX[k] = x - ex; AY[k] = y - ey; BX[k] = x + ex; BY[k] = y + ey;
}
function segment(i, part, line, b) {
  if (cols >= capK) roomForShapes(); const k = cols++, [x0, y0] = line[part], [x1, y1] = line[part + 1], c = C[i], s = S[i]; OWN[k] = i; PART[k] = part; KIND[k] = 2; KC[k] = c; KS[k] = s; VS[k] = -1; REF[k] = line; HW[k] = HH[k] = IN[k] = 0;
  const ax = b.x + x0 * c - y0 * s, ay = b.y + x0 * s + y0 * c, bx = b.x + x1 * c - y1 * s, by = b.y + x1 * s + y1 * c; CX[k] = (ax + bx) / 2; CY[k] = (ay + by) / 2;
  AX[k] = ax < bx ? ax : bx; BX[k] = ax < bx ? bx : ax; AY[k] = ay < by ? ay : by; BY[k] = ay < by ? by : ay;
}
/** Puts a shape's corners in the world, and which way each side faces. Only for shapes that something is near to. */
function corners(k) {
  if (VS[k] >= 0) return; while (tops + 8 > capV) roomForCorners(); const v = (VS[k] = tops), c = KC[k], s = KS[k], x = CX[k], y = CY[k], ref = REF[k];
  if (KIND[k] === 2) {                                      // a piece of ground: its two ends, its own facing, and how the pieces before and after face
    const q = PART[k], n = ref.length - 1, b = OWN[k], round = ref[0][0] === ref[n][0] && ref[0][1] === ref[n][1], spot = (j) => { WX[v + 4] = X[b] + ref[j][0] * c - ref[j][1] * s; WY[v + 4] = Y[b] + ref[j][0] * s + ref[j][1] * c; };
    tops += 8; VN[k] = 2; spot(q); WX[v] = WX[v + 4]; WY[v] = WY[v + 4]; spot(q + 1); WX[v + 1] = WX[v + 4]; WY[v + 1] = WY[v + 4];
    const face = (o, x0, y0, x1, y1) => { const ex = x1 - x0, ey = y1 - y0, l = Math.sqrt(ex * ex + ey * ey) || 1; NX[o] = ey / l; NY[o] = -ex / l; }; face(v, WX[v], WY[v], WX[v + 1], WY[v + 1]);
    const before = q > 0 ? q - 1 : round ? n - 1 : -1, after = q + 2 <= n ? q + 2 : round ? 1 : -1;                    // WX[v + 2], WX[v + 3]: 0 it ends here, 1 the ground turns away, 2 it goes straight on or up
    if (before >= 0) { spot(before); face(v + 2, WX[v + 4], WY[v + 4], WX[v], WY[v]); WX[v + 2] = NX[v + 2] * NY[v] - NY[v + 2] * NX[v] > 1e-3 ? 1 : 2; } else WX[v + 2] = 0;
    if (after >= 0) { spot(after); face(v + 3, WX[v + 1], WY[v + 1], WX[v + 4], WY[v + 4]); WX[v + 3] = NX[v] * NY[v + 3] - NY[v] * NX[v + 3] > 1e-3 ? 1 : 2; } else WX[v + 3] = 0;
    return;
  }
  if (ref.pts) {
    const P = ref.pts, n = P.length; tops += n; VN[k] = n; for (let i = 0; i < n; i++) { WX[v + i] = x + P[i][0] * c - P[i][1] * s; WY[v + i] = y + P[i][0] * s + P[i][1] * c; }
    for (let i = 0; i < n; i++) { const j = i + 1 < n ? i + 1 : 0, ex = WX[v + j] - WX[v + i], ey = WY[v + j] - WY[v + i], l = Math.sqrt(ex * ex + ey * ey); NX[v + i] = ey / l; NY[v + i] = -ex / l; }
    return;
  }
  const wc = HW[k] * c, ws = HW[k] * s, hc = HH[k] * c, hs = HH[k] * s; tops += 4; VN[k] = 4;                               // from the top left, clockwise on the screen
  WX[v] = x - wc + hs; WY[v] = y - ws - hc; WX[v + 1] = x + wc + hs; WY[v + 1] = y + ws - hc; WX[v + 2] = x + wc - hs; WY[v + 2] = y + ws + hc; WX[v + 3] = x - wc - hs; WY[v + 3] = y - ws + hc;
  NX[v] = s; NY[v] = -c; NX[v + 1] = c; NY[v + 1] = s; NX[v + 2] = -s; NY[v + 2] = c; NX[v + 3] = -c; NY[v + 3] = -s;
}

// ---- where two shapes touch ------------------------------------------------------------------------------------------------------------
// Sets mN points: MX, MY the place, MS the gap (less than 0: how deep), MF a number that stays the same while the same corners touch.
// (mX, mY) points from the first shape to the second.
let mN = 0, mX = 0, mY = 0, slop = 0.005; const MX = new F(2), MY = new F(2), MS = new F(2), MF = new I32(2);
function meet(k1, k2, most) {
  mN = 0; const a = KIND[k1], b = KIND[k2]; if (a === 2 && b === 2) return;
  if (a) corners(k1); if (b) corners(k2);
  if (a === 1 && b === 1) return boxes(k1, k2, most);
  if (a >= b) { if (b) ground(k1, k2, most); else if (a === 2) groundBall(k1, k2, most); else if (a) boxBall(k1, k2, most); else balls(k1, k2, most); return; }
  meet(k2, k1, most); mX = -mX; mY = -mY;
}
function balls(k1, k2, most) {
  const dx = CX[k2] - CX[k1], dy = CY[k2] - CY[k1], r = IN[k1] + IN[k2]; if (dx * dx + dy * dy > (r + most) * (r + most)) return;
  const d = Math.sqrt(dx * dx + dy * dy); if (d > 1e-9) { mX = dx / d; mY = dy / d; } else { mX = 0; mY = -1; }
  const at = IN[k1] + (d - r) / 2; mN = 1; MX[0] = CX[k1] + mX * at; MY[0] = CY[k1] + mY * at; MS[0] = d - r; MF[0] = 0;
}
function boxBall(k1, k2, most) {
  const v = VS[k1], n = VN[k1], x = CX[k2], y = CY[k2], r = IN[k2]; let best = -Infinity, e = 0;
  for (let i = 0; i < n; i++) { const d = NX[v + i] * (x - WX[v + i]) + NY[v + i] * (y - WY[v + i]); if (d > best) { best = d; e = i; } }
  if (best > r + most) return; const a = v + e, b = v + (e + 1 < n ? e + 1 : 0); touchSide(a, b, x, y, r, best, most, 1, 1);
}
/** A ball against the side from corner a to corner b, or against one of the two corners if it is past the end and may touch it. */
function touchSide(a, b, x, y, r, best, most, first, second) {
  const ex = WX[b] - WX[a], ey = WY[b] - WY[a], u = (x - WX[a]) * ex + (y - WY[a]) * ey, w = u > ex * ex + ey * ey ? b : u < 0 ? a : -1; let d = best; mX = NX[a]; mY = NY[a];
  if (w >= 0 && best > 1e-9) { if (w === a ? !first : !second) return; const dx = x - WX[w], dy = y - WY[w]; d = Math.sqrt(dx * dx + dy * dy); if (d > r + most) return; mX = dx / d; mY = dy / d; }
  const at = (d + r) / 2; mN = 1; MX[0] = x - mX * at; MY[0] = y - mY * at; MS[0] = d - r; MF[0] = 0;
}
function groundBall(k1, k2, most) {
  const v = VS[k1], x = CX[k2], y = CY[k2], r = IN[k2], d = NX[v] * (x - WX[v]) + NY[v] * (y - WY[v]); if (d > r + most || d < -r) return;
  const ex = WX[v + 1] - WX[v], ey = WY[v + 1] - WY[v], u = (x - WX[v]) * ex + (y - WY[v]) * ey;
  if (d <= 1e-9 && (u < 0 || u > ex * ex + ey * ey)) return;
  // a corner between two pieces belongs to the one before it, and only where the ground turns away: else a ball that rolls over a seam would trip
  touchSide(v, v + 1, x, y, r, d, most, WX[v + 2] === 0, WX[v + 3] === 0 || (WX[v + 3] === 1 && NX[v + 3] * (y - WY[v + 1]) - NY[v + 3] * (x - WX[v + 1]) <= 0));
}
let sepD = 0, sepE = 0;
/** The side of k1 that k2 is furthest in front of. */
function sides(k1, k2) {
  const a = VS[k1], n = VN[k1], b = VS[k2], m = b + VN[k2]; let best = -Infinity, e = 0;
  for (let i = a; i < a + n; i++) { const nx = NX[i], ny = NY[i], x = WX[i], y = WY[i]; let low = Infinity; for (let j = b; j < m; j++) { const d = nx * (WX[j] - x) + ny * (WY[j] - y); if (d < low) low = d; } if (low > best) { best = low; e = i - a; } }
  sepD = best; sepE = e;
}
function boxes(k1, k2, most) {
  sides(k1, k2); const d1 = sepD, e1 = sepE; if (d1 > most) return; sides(k2, k1); if (sepD > most) return;
  const flip = sepD > d1 + slop * 0.1, r = flip ? k2 : k1, o = flip ? k1 : k2, e = flip ? sepE : e1, a = VS[r], b = VS[o], n = VN[r], m = VN[o], nx = NX[a + e], ny = NY[a + e];
  let i = 0, low = Infinity; for (let j = 0; j < m; j++) { const d = nx * NX[b + j] + ny * NY[b + j]; if (d < low) { low = d; i = j; } }          // the side of the other that faces it most
  clip(nx, ny, a, e, e + 1 < n ? e + 1 : 0, b, i, i + 1 < m ? i + 1 : 0, flip, most);
}
/** Cuts side i1-i2 of the shape at b to the width of side e1-e2 of the shape at a, which faces (nx, ny). */
function clip(nx, ny, a, e1, e2, b, i1, i2, flip, most) {
  const x = WX[a + e1], y = WY[a + e1], tx = -ny, ty = nx, wide = (WX[a + e2] - x) * tx + (WY[a + e2] - y) * ty;
  let x1 = WX[b + i1], y1 = WY[b + i1], x2 = WX[b + i2], y2 = WY[b + i2]; const hi = (x1 - x) * tx + (y1 - y) * ty, lo = (x2 - x) * tx + (y2 - y) * ty; if (hi < 0 || lo > wide) return;
  const ax = x1, ay = y1, bx = x2, by = y2, w = hi - lo;
  if (lo < 0 && w > 1e-12) { const t = -lo / w; x2 = bx + (ax - bx) * t; y2 = by + (ay - by) * t; }
  if (hi > wide && w > 1e-12) { const t = (wide - lo) / w; x1 = bx + (ax - bx) * t; y1 = by + (ay - by) * t; }
  mX = flip ? -nx : nx; mY = flip ? -ny : ny;
  const s2 = (x2 - x) * nx + (y2 - y) * ny, s1 = (x1 - x) * nx + (y1 - y) * ny, one = flip ? 1 : 0;                       // always told in the first shape's order, so that a flip doesn't change the points' names
  const put = (s, px, py, i, j) => { if (s > most) return; const q = mN++; MX[q] = px - nx * s * 0.5; MY[q] = py - ny * s * 0.5; MS[q] = s; MF[q] = flip ? j * 16 + i : i * 16 + j; };
  if (one) { put(s1, x1, y1, e2, i1); put(s2, x2, y2, e1, i2); } else { put(s2, x2, y2, e1, i2); put(s1, x1, y1, e2, i1); }
}
/** A box on a piece of ground. The box may only be pushed the way the ground faces there, never by the seam between two pieces. */
function ground(k1, k2, most) {
  const v = VS[k1], nx = NX[v], ny = NY[v], b = VS[k2], m = VN[k2], front = nx * (CX[k2] - WX[v]) + ny * (CY[k2] - WY[v]); if (front < -IN[k2]) return;
  let d0 = Infinity; for (let j = b; j < b + m; j++) { const d = nx * (WX[j] - WX[v]) + ny * (WY[j] - WY[v]); if (d < d0) d0 = d; } if (d0 > most) return;
  let best = -Infinity, e = -1, no = -Infinity; const tx = -ny, ty = nx;
  for (let j = 0; j < m; j++) {
    const px = -NX[b + j], py = -NY[b + j], d1 = px * (WX[b + j] - WX[v]) + py * (WY[b + j] - WY[v]), d2 = px * (WX[b + j] - WX[v + 1]) + py * (WY[b + j] - WY[v + 1]), d = d1 < d2 ? d1 : d2; if (d > most) return;
    const end = px * tx + py * ty > 0 ? 3 : 2, how = WX[v + end], may = px * nx + py * ny > 0.05 && how !== 2 && (how === 0 || (end === 3 ? px * NY[v + 3] - py * NX[v + 3] > -1e-3 : NX[v + 2] * py - NY[v + 2] * px > -1e-3));
    if (!may) { if (d > no) no = d; } else if (d > best) { best = d; e = j; }
  }
  if (no > d0 + slop * 4 && no > best) return;               // it is beside this piece, not on it: a box against the step below an upper floor
  if (e >= 0 && best > d0 + slop * 0.1) { clip(NX[b + e], NY[b + e], b, e, e + 1 < m ? e + 1 : 0, v, 0, 1, true, most); return; }
  let i = 0, low = Infinity; for (let j = 0; j < m; j++) { const d = nx * NX[b + j] + ny * NY[b + j]; if (d < low) { low = d; i = j; } }
  clip(nx, ny, v, 0, 1, b, i, i + 1 < m ? i + 1 : 0, false, most);
}
/** How far thing i is from a point, and its nearest place: { d, x, y }, d below 0 inside. */
function nearest(i, x, y) {
  let best = Infinity, bx = x, by = y;
  for (let k = FROM[i]; k < FROM[i + 1]; k++) {
    if (KIND[k] === 0) { const dx = x - CX[k], dy = y - CY[k], l = Math.sqrt(dx * dx + dy * dy), d = l - IN[k]; if (d < best) { best = d; const q = l > IN[k] ? IN[k] / l : 1; bx = CX[k] + dx * q; by = CY[k] + dy * q; } continue; }
    corners(k); const v = VS[k], n = VN[k]; let out = -Infinity, near = Infinity, qx = x, qy = y;
    for (let j = 0; j < (KIND[k] === 2 ? 1 : n); j++) {
      const a = v + j, b = v + (j + 1 < n ? j + 1 : 0), ex = WX[b] - WX[a], ey = WY[b] - WY[a], u = Math.max(0, Math.min(1, ((x - WX[a]) * ex + (y - WY[a]) * ey) / (ex * ex + ey * ey))), px = WX[a] + ex * u, py = WY[a] + ey * u, dd = (x - px) * (x - px) + (y - py) * (y - py);
      const s = NX[a] * (x - WX[a]) + NY[a] * (y - WY[a]); if (s > out) out = s; if (dd < near) { near = dd; qx = px; qy = py; }
    }
    const d = KIND[k] === 1 && out <= 0 ? out : Math.sqrt(near); if (d < best) { best = d; if (d > 0) { bx = qx; by = qy; } else { bx = x; by = y; } }
  }
  return { d: best, x: bx, y: by };
}
let hitT = 0, hitX = 0, hitY = 0;
/** Does a ball of size r that goes from (x, y) by (dx, dy) run into shape k? Sets hitT, 0 to 1, and the way the shape faces there. What it is in already doesn't stop it. */
function cast(k, x, y, dx, dy, r) {
  const ex = dx > 0 ? x + dx : x, ey = dy > 0 ? y + dy : y; if (ex + r < AX[k] || ex - Math.abs(dx) - r > BX[k] || ey + r < AY[k] || ey - Math.abs(dy) - r > BY[k]) return false;
  hitT = Infinity; const round = (cx, cy, R) => { const mx = x - cx, my = y - cy, a = dx * dx + dy * dy, b = mx * dx + my * dy, c = mx * mx + my * my - R * R; if (c <= 0 || b >= 0 || !(a > 0)) return; const q = b * b - a * c; if (q < 0) return; const t = (-b - Math.sqrt(q)) / a; if (t >= 0 && t <= 1 && t < hitT) { hitT = t; hitX = (mx + dx * t) / R; hitY = (my + dy * t) / R; } };
  if (KIND[k] === 0) { round(CX[k], CY[k], IN[k] + r); return hitT <= 1; }
  corners(k); const v = VS[k], n = VN[k], line = KIND[k] === 2; let inside = !line;
  for (let j = 0; j < (line ? 1 : n); j++) {
    const a = v + j, b = v + (j + 1 < n ? j + 1 : 0), s = NX[a] * (x - WX[a]) + NY[a] * (y - WY[a]) - r, go = NX[a] * dx + NY[a] * dy; if (s > 0) inside = false; if (go >= 0 || s < 0) continue;
    const t = -s / go; if (t > 1 || t >= hitT) continue; const px = x + dx * t - WX[a], py = y + dy * t - WY[a], u = px * -NY[a] + py * NX[a], l = (WX[b] - WX[a]) * -NY[a] + (WY[b] - WY[a]) * NX[a]; if (u >= 0 && u <= l) { hitT = t; hitX = NX[a]; hitY = NY[a]; }
  }
  if (inside) return false; if (r > 0) for (let j = v; j < v + n; j++) round(WX[j], WY[j], r); if (line && hitT <= 1 && hitX * NX[v] + hitY * NY[v] <= 0) return false; return hitT <= 1;
}

// ---- a step ------------------------------------------------------------------------------------------------------------------------------
// one row of Q for each point that touches
const nX = 0, nY = 1, aX = 2, aY = 3, bXx = 4, bYy = 5, GAP = 6, mNn = 7, mTt = 8, jN = 9, jT = 10, jR = 11, MU = 12, V0 = 13, EL = 14, BELT = 15, ROLL = 16, MOST = 17, mR = 18, FAST = 19, WIDE = 20;
const E13 = 8192;                                           // a pair's number: 13 bits for each thing and 13 for each of its shapes. 52 bits are still exact
/** How soft: a spring that swings hz times a second, and what to do with it in a part of h seconds. */
const soft = (hz, damp, h) => { if (!(hz > 0)) return { rate: 0, mass: 1, back: 0 }; const w = 6.283185307179586 * hz, a = 2 * damp + h * w, b = h * w * a, c = 1 / (1 + b); return { rate: w / a, mass: b * c, back: c }; };

/** One step of dt seconds. @returns {{ name: string }[]} what happened:
 *  hit      { a, b, x, y, nx, ny, speed, force }  two things that weren't touching met at `speed`; force is that times the weight behind it
 *  landed   { id, on, speed, x, y }               a thing that was in the air has something under it
 *  toppled  { id, x, y }                          turned over from how it last lay. Balls don't, nor what is on a joint or in a hand
 *  broke    { joint, kind, a, b, x, y, force }    a joint gave way, and is gone
 *  rest     { }                                   all that moved has come to rest
 */
export function step(p, dt, numbers = PILE) {
  const out = []; if (!(dt > 0)) return out;
  const n = numbers === PILE ? PILE : { ...PILE, ...numbers }, B = p.bodies, gx = n.gravity.x ?? 0, gy = n.gravity.y ?? +n.gravity, size = n.size, parts = Math.max(1, Math.round(n.parts)), h = dt / parts, base = 0.02 * size; slop = 0.005 * size;
  if (Math.abs(gx - p.pull[0]) + Math.abs(gy - p.pull[1]) > 1e-9) { for (const b of B) { b.sleep = 0; b.still = 0; } p.pull = [gx, gy]; } p.size = size;       // the world was tipped
  if (p.rest && asleep(p)) return out;                      // nothing moves and nobody moved anything: it costs next to nothing
  const N = look(p);

  // ---- who is awake ----
  for (let i = 1; i < N; i++) {
    const b = B[i - 1], moves = b.vx !== 0 || b.vy !== 0 || b.va !== 0, can = b.m > 0 && !b.line;
    if (can && b.sleep && moves) rouse(p, b.sleep);
    VX[i] = b.vx; VY[i] = b.vy; VA[i] = b.va; DX[i] = DY[i] = DA[i] = DS[i] = 0; DC[i] = 1; TIED[i] = 0; ROUND[i] = b.r > 0 ? 1 : 0;
    IM[i] = can ? 1 / b.m : 0; II[i] = can && !b.upright ? 1 / (b.m * spinOf(b)) : 0;
  }
  for (const f of p.floors) if (f.vx || f.vy) for (const b of B) if (b.sleep && b.x > f.x0 && b.x < f.x1 && b.y > f.y0 && b.y < f.y1) rouse(p, b.sleep);
  let J = joints(p, h);
  for (let more = true; more;) {
    more = false; for (let i = 1; i < N; i++) { const b = B[i - 1]; LIVE[i] = b.m > 0 && !b.line ? (b.sleep ? 0 : 1) : VX[i] || VY[i] || VA[i] || b.belt ? 2 : 0; ISLE[i] = i; }
    for (const w of J) if ((LIVE[w.i] === 1 && B[w.k - 1]?.sleep) || (LIVE[w.k] === 1 && B[w.i - 1]?.sleep) || (w.runs && (B[w.i - 1]?.sleep || B[w.k - 1]?.sleep))) { rouse(p, B[w.i - 1]?.sleep); rouse(p, B[w.k - 1]?.sleep); more = true; }
    if (!more) more = touches(p, N, dt, h, base);              // something awake ran into a sleeper: it wakes with all it slept with, and we look again
  }

  J = J.filter((w) => LIVE[w.i] === 1 || LIVE[w.k] === 1);    // what sleeps keeps what its joints carried

  // ---- the solving ----
  const firm = Math.min(n.firm, 0.25 / h), free = soft(firm, 10, h), hard = soft(0.25 / h, 10, h), tight = soft(0.25 / h, 2, h), out1 = n.apart * size, slow = 1 / (1 + h * n.air), top = n.top * size, floors = p.floors.length > 0;
  for (const w of J) readyJoint(w, h, n, tight);
  for (let part = 0; part < parts; part++) {
    const there = part % 2 === 0;                           // from the first touch to the last, back, back, there: always the same way round leans every tower to one side, and one of 25 falls
    for (let i = 1; i < N; i++) if (LIVE[i] === 1) {
      let vx = (VX[i] + h * gx) * slow, vy = (VY[i] + h * gy) * slow, va = VA[i] * slow;
      if (n.grip > 0 || floors) {                           // the floor, seen from above: it takes away what speed it can
        const b = B[i - 1]; let grip = n.grip, fx = 0, fy = 0; if (floors) for (const f of p.floors) if (b.x > f.x0 && b.x < f.x1 && b.y > f.y0 && b.y < f.y1) { grip = f.grip ?? n.grip; fx = f.vx; fy = f.vy; }
        const most = grip * (b.grip ?? 1) * h, dx = vx - fx, dy = vy - fy, l = Math.sqrt(dx * dx + dy * dy), k = l > most ? 1 - most / l : 0; vx = fx + dx * k; vy = fy + dy * k;
        if (II[i]) { const m2 = most / Math.sqrt(IM[i] / II[i]); va = va > m2 ? va - m2 : va < -m2 ? va + m2 : 0; }
      }
      const v2 = vx * vx + vy * vy; if (v2 > top * top) { const k = top / Math.sqrt(v2); vx *= k; vy *= k; }
      if (!ROUND[i]) va = va > SPIN ? SPIN : va < -SPIN ? -SPIN : va;
      VX[i] = vx; VY[i] = vy; VA[i] = va;
    }
    for (let q = 0; q < J.length; q++) warmJoint(J[q]); warm();
    for (let q = 0; q < J.length; q++) solveJoint(J[q], h, true); for (let q = J.length - 1; q >= 0; q--) solveJoint(J[q], h, true); solve(1 / h, true, free, hard, out1, there);
    for (let i = 1; i < N; i++) if (LIVE[i]) { DX[i] += h * VX[i]; DY[i] += h * VY[i]; const a = (DA[i] += h * VA[i]); if (a) { turn(a); DC[i] = cs; DS[i] = sn; } }
    for (let q = J.length - 1; q >= 0; q--) solveJoint(J[q], h, false); for (let q = 0; q < J.length; q++) solveJoint(J[q], h, false); solve(1 / h, false, free, hard, out1, !there);
    for (const w of J) { w.sum += Math.sqrt(w.jx * w.jx + w.jy * w.jy); }
  }
  bounceBack(n.bounce * size);
  stopAtWalls(p, N);
  remember(p, h);
  return after(p, dt, n, N, J, out, gx, gy);
}
function asleep(p) {
  for (const j of p.joints) if (j.kind === 'grab' || j.speed) return false;
  for (const b of p.bodies) if (b.vx !== 0 || b.vy !== 0 || b.va !== 0 || b.belt || (b.m > 0 && !b.sleep)) return false; for (const f of p.floors) if (f.vx || f.vy) return false; return true;
}
function rouse(p, isle) { if (isle) for (const b of p.bodies) if (b.sleep === isle) { b.sleep = 0; b.still = 0; } }

/** Finds every pair that is near, and where they touch. True when that woke somebody. */
function touches(p, N, dt, h, base) {
  const B = p.bodies; count = 0;
  // ---- sorted from left to right, only neighbours are compared ----
  let lo = Infinity, hi = -Infinity;
  for (let k = 0; k < cols; k++) { if (LIVE[OWN[k]]) grow(k, dt, base); if (AX[k] < lo) lo = AX[k]; if (BX[k] > hi) hi = BX[k]; }
  const fine = 1e9 / (hi - lo + 1), order = KEYS; for (let k = 0; k < cols; k++) order[k] = Math.floor((AX[k] - lo) * fine) * 65536 + k;
  if (cols > 65535) wrong('too many shapes'); order.subarray(0, cols).sort(); let pairs = 0;
  for (let a = 0; a < cols; a++) {
    const k = order[a] % 65536, i = OWN[k], live = LIVE[i], end = Math.floor((BX[k] - lo) * fine) + 1, y0 = AY[k], y1 = BY[k], sleeper = live === 0 && IM[i] > 0;
    for (let b = a + 1; b < cols; b++) {
      const key = order[b]; if (key > end * 65536 + 65535) break; const q = key % 65536; if (AY[q] > y1 || BY[q] < y0) continue; const j = OWN[q], lj = LIVE[j];
      if (!(live === 1 || lj === 1 || (live === 2 && IM[j] > 0) || (lj === 2 && sleeper)) || i === j) continue;
      const bi = B[i - 1], bj = B[j - 1]; if (bi.ghost || bj.ghost || (bi.pass && bi.pass === bj.pass)) continue;
      if (TIED[i] && TIED[j] && tied(p, bi.id, bj.id)) continue;
      if (pairs >= PAIRS.length) PAIRS = grown(PAIRS, F, pairs * 2); PAIRS[pairs++] = i < j ? ((i * E13 + j) * E13 + PART[k]) * E13 + PART[q] : ((j * E13 + i) * E13 + PART[q]) * E13 + PART[k];
    }
  }
  PAIRS.subarray(0, pairs).sort();                         // and then in the order they were added, or the sorting above would decide who is solved first
  // ---- what each pair pressed with last time, to start from ----
  let o = 0, woke = false; old(p, N);
  for (let e = 0; e < pairs; e++) {
    const key = PAIRS[e], pb = key % E13, r1 = (key - pb) / E13, pa = r1 % E13, r2 = (r1 - pa) / E13, j = r2 % E13, i = (r2 - j) / E13, k1 = FROM[i] + pa, k2 = FROM[j] + pb;
    const reach = (LIVE[i] === 1 || LIVE[j] === 1) ? Math.min(IN[k1] || Infinity, IN[k2] || Infinity) : 0, cx = VX[j] - VX[i], cy = VY[j] - VY[i], ahead = Math.min(reach, (Math.sqrt(cx * cx + cy * cy) + spun(i, k1) + spun(j, k2)) * dt);
    meet(k1, k2, base + ahead); if (!mN) continue;
    if (MS[0] > base && (KIND[k1] === 0 ? !cast(k2, CX[k1], CY[k1], -cx * dt * 1.5, -cy * dt * 1.5, IN[k1]) : KIND[k2] === 0 && !cast(k1, CX[k2], CY[k2], cx * dt * 1.5, cy * dt * 1.5, IN[k2]))) continue;      // a ball that will fly past
    const asleep = (LIVE[i] !== 1 && IM[i] > 0) || (LIVE[j] !== 1 && IM[j] > 0);
    if (asleep) { let g = MS[0]; if (mN > 1 && MS[1] < g) g = MS[1]; const near = -(cx * mX + cy * mY) * dt; if (g - (near > 0 ? near : 0) < slop * 0.25) { rouse(p, B[i - 1].sleep); rouse(p, B[j - 1].sleep); woke = true; } continue; }
    if (woke) continue;
    while (o < oldN && OLD[o] < key) o++;
    const bi = B[i - 1], bj = B[j - 1], mu = Math.sqrt(bi.friction * bj.friction), el = bi.bounce > bj.bounce ? bi.bounce : bj.bounce, belt = (bi.belt || 0) + (bj.belt || 0), ma = IM[i], mb = IM[j], ia = II[i], ib = II[j];
    const roll = (KIND[k1] === 0 ? bi.roll * IN[k1] : 0) + (KIND[k2] === 0 ? bj.roll * IN[k2] : 0);
    for (let m = 0; m < mN; m++) {
      if (count >= capQ) roomForPoints(); const c = count++, w = c * WIDE, rax = MX[m] - X[i], ray = MY[m] - Y[i], rbx = MX[m] - X[j], rby = MY[m] - Y[j]; QA[c] = i; QB[c] = j; QK[c] = key; QF[c] = MF[m];
      const ca = rax * mY - ray * mX, cb = rbx * mY - rby * mX, ta = rax * mX + ray * mY, tb = rbx * mX + rby * mY, kn = ma + mb + ia * ca * ca + ib * cb * cb, kt = ma + mb + ia * ta * ta + ib * tb * tb;
      Q[w + nX] = mX; Q[w + nY] = mY; Q[w + aX] = rax; Q[w + aY] = ray; Q[w + bXx] = rbx; Q[w + bYy] = rby; Q[w + GAP] = MS[m]; Q[w + mNn] = kn > 0 ? 1 / kn : 0; Q[w + mTt] = kt > 0 ? 1 / kt : 0; Q[w + jN] = Q[w + jT] = Q[w + jR] = Q[w + MOST] = 0;
      Q[w + MU] = mu; Q[w + EL] = el; Q[w + BELT] = belt; Q[w + ROLL] = roll; Q[w + mR] = roll > 0 && ia + ib > 0 ? 1 / (ia + ib) : 0; Q[w + FAST] = ma === 0 || mb === 0 ? 1 : 0;
      Q[w + V0] = (VX[j] - VA[j] * rby - VX[i] + VA[i] * ray) * mX + (VY[j] + VA[j] * rbx - VY[i] - VA[i] * rax) * mY; QW[c] = 0;
      for (let q = o; q < oldN && OLD[q] === key; q++) if (OLDS[q * 3] === MF[m]) { QW[c] = 1; Q[w + jN] = OLDS[q * 3 + 1] * h; Q[w + jT] = OLDS[q * 3 + 2] * h; break; }
    }
  }
  return woke;
}
const SPIN = 45;                                            // radians a second: a box that turns faster looks as if it went backwards, and its corners jump over things. A ball may
let PAIRS = new F(2048), OLD = new F(1024), OLDS = new F(3072), oldN = 0;
/** How fast the end of a long thing goes because it spins. */
const spun = (i, k) => Math.abs(VA[i]) * (HW[k] + HH[k]);
/** The room round a shape that it may need in this step. */
function grow(k, dt, base) { const i = OWN[k], v = (Math.sqrt(VX[i] * VX[i] + VY[i] * VY[i]) + spun(i, k)) * dt, by = base + Math.min(v, IN[k] || 0); AX[k] -= by; AY[k] -= by; BX[k] += by; BY[k] += by; }
/** Last step's touches by pair, in the order of the things. Those of things that are gone are left out. */
function old(p, N) {
  const T = p.touch, ids = IDS; oldN = 0; let i = 1;
  for (let o = 0; o < T.length; o += 5) {
    while (i < N && ids[i] < T[o]) i++; if (i >= N) break; const b = T[o + 1]; if (ids[i] !== T[o]) continue;
    let lo = i + 1, hi = N - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (ids[m] < b) lo = m + 1; else hi = m; } if (lo >= N || ids[lo] !== b) continue;
    if (oldN >= OLD.length) { OLD = grown(OLD, F, oldN * 2); OLDS = grown(OLDS, F, oldN * 6); } const which = Math.floor(T[o + 2] / 256), w = oldN * 3;
    OLD[oldN++] = (i * E13 + lo) * E13 * E13 + which; OLDS[w] = T[o + 2] - which * 256; OLDS[w + 1] = T[o + 3]; OLDS[w + 2] = T[o + 4];
  }
}
const tied = (p, a, b) => { for (const j of p.joints) if (!j.meet && ((j.a === a && j.b === b) || (j.a === b && j.b === a))) return true; return false; };

function warm() {
  for (let c = 0, w = 0; c < count; c++, w += WIDE) {
    const n = Q[w + jN], t = Q[w + jT]; if (n === 0 && t === 0) continue;
    const i = QA[c], j = QB[c], nx = Q[w + nX], ny = Q[w + nY], px = n * nx - t * ny, py = n * ny + t * nx, r = Q[w + jR];
    VX[i] -= IM[i] * px; VY[i] -= IM[i] * py; VA[i] -= II[i] * (Q[w + aX] * py - Q[w + aY] * px + r); VX[j] += IM[j] * px; VY[j] += IM[j] * py; VA[j] += II[j] * (Q[w + bXx] * py - Q[w + bYy] * px + r);
  }
}
/** Friction first and the push apart last, because not going through each other matters most. */
function solve(per, push, free, hard, most, there) {
  const q = Q, vx = VX, vy = VY, va = VA, im = IM, ii = II;
  for (let m = 0; m < count; m++) {
    const c = there ? m : count - 1 - m, w = c * WIDE, i = QA[c], j = QB[c], nx = q[w + nX], ny = q[w + nY], ax = q[w + aX], ay = q[w + aY], bx = q[w + bXx], by = q[w + bYy], mi = im[i], mj = im[j], ii1 = ii[i], ij = ii[j];
    let xi = vx[i], yi = vy[i], ai = va[i], xj = vx[j], yj = vy[j], aj = va[j], jn = q[w + jN];
    const roll = q[w + ROLL]; if (roll > 0) { const o = q[w + jR], lim = roll * jn; let r = o - q[w + mR] * (aj - ai); r = r > lim ? lim : r < -lim ? -lim : r; q[w + jR] = r; ai -= ii1 * (r - o); aj += ij * (r - o); }
    if (jn > 0) {                                           // along the skin: (-ny, nx)
      const vt = (xj - aj * by - xi + ai * ay) * -ny + (yj + aj * bx - yi - ai * ax) * nx - q[w + BELT], o = q[w + jT], lim = q[w + MU] * jn; let t = o - q[w + mTt] * vt; t = t > lim ? lim : t < -lim ? -lim : t; q[w + jT] = t;
      const px = -(t - o) * ny, py = (t - o) * nx; xi -= mi * px; yi -= mi * py; ai -= ii1 * (ax * py - ay * px); xj += mj * px; yj += mj * py; aj += ij * (bx * py - by * px);
    } else q[w + jT] = 0;
    const ci = DC[i], si = DS[i], cj = DC[j], sj = DS[j];
    const gap = q[w + GAP] + (DX[j] - DX[i] + bx * cj - by * sj - bx - ax * ci + ay * si + ax) * nx + (DY[j] - DY[i] + bx * sj + by * cj - by - ax * si - ay * ci + ay) * ny;
    let bias = 0, mass = 1, back = 0; if (gap > 0) bias = gap * per; else if (push) { const s = q[w + FAST] ? hard : free; bias = s.rate * gap; if (bias < -most) bias = -most; mass = s.mass; back = s.back; }
    const vn = (xj - aj * by - xi + ai * ay) * nx + (yj + aj * bx - yi - ai * ax) * ny; let d = -q[w + mNn] * mass * (vn + bias) - back * jn, to = jn + d; if (to < 0) to = 0; d = to - jn; q[w + jN] = to; if (to > q[w + MOST]) q[w + MOST] = to;
    const px = d * nx, py = d * ny; vx[i] = xi - mi * px; vy[i] = yi - mi * py; va[i] = ai - ii1 * (ax * py - ay * px); vx[j] = xj + mj * px; vy[j] = yj + mj * py; va[j] = aj + ij * (bx * py - by * px);
  }
}
function bounceBack(least) {
  for (let c = 0, w = 0; c < count; c++, w += WIDE) {
    if (!(Q[w + EL] > 0) || Q[w + V0] > -least || !(Q[w + MOST] > 0)) continue;
    const i = QA[c], j = QB[c], nx = Q[w + nX], ny = Q[w + nY], ax = Q[w + aX], ay = Q[w + aY], bx = Q[w + bXx], by = Q[w + bYy], vn = (VX[j] - VA[j] * by - VX[i] + VA[i] * ay) * nx + (VY[j] + VA[j] * bx - VY[i] - VA[i] * ax) * ny;
    const o = Q[w + jN], to = Math.max(0, o - Q[w + mNn] * (vn + Q[w + EL] * Q[w + V0])), px = (to - o) * nx, py = (to - o) * ny; Q[w + jN] = to;
    VX[i] -= IM[i] * px; VY[i] -= IM[i] * py; VA[i] -= II[i] * (ax * py - ay * px); VX[j] += IM[j] * px; VY[j] += IM[j] * py; VA[j] += II[j] * (bx * py - by * px);
  }
}
/** What went further than its own half in one step may have gone through something thin. Then it stops where it met it, keeps its speed, and the next step does the rest. */
function stopAtWalls(p, N) {
  const B = p.bodies;
  for (let i = 1; i < N; i++) if (LIVE[i] === 1 && !B[i - 1].ghost) { stopAt(p, i, true); stopAt(p, i, false); }           // what is fixed has the last word, or something behind it would push it through
}
function stopAt(p, i, loose) {
  const B = p.bodies, b = B[i - 1]; let first = 2, nx = 0, ny = 0, back = 0, by = 0;
  for (let k = FROM[i]; k < FROM[i + 1]; k++) {
    const inn = IN[k], far = HW[k] ? Math.abs(HW[k] - HH[k]) : 0, tips = far > inn ? 1 : 0, alongX = HW[k] > HH[k] ? KC[k] : -KS[k], alongY = HW[k] > HH[k] ? KS[k] : KC[k];
    if (Math.sqrt(DX[i] * DX[i] + DY[i] * DY[i]) + Math.abs(DA[i]) * (far + inn) < inn * 0.8) continue;
    for (let tip = -tips; tip <= tips; tip++) {             // a plank is looked after at both its ends too
      const ox = CX[k] + alongX * far * tip - X[i], oy = CY[k] + alongY * far * tip - Y[i], x0 = X[i] + ox, y0 = Y[i] + oy, x1 = X[i] + DX[i] + ox * DC[i] - oy * DS[i], y1 = Y[i] + DY[i] + ox * DS[i] + oy * DC[i];
      for (let q = 0; q < cols; q++) {
        const j = OWN[q]; if (j === i || (IM[j] > 0) !== loose) continue; const dx = x1 - x0 - DX[j], dy = y1 - y0 - DY[j]; if (dx * dx + dy * dy < inn * inn * 0.64) continue;
        const o = B[j - 1]; if (o.ghost || (b.pass && b.pass === o.pass) || !cast(q, x0, y0, dx, dy, inn * 0.5) || hitT >= first || (TIED[i] && TIED[j] && tied(p, b.id, o.id))) continue;
        if (tip && hitX * (X[i] - x0 - dx * hitT) + hitY * (Y[i] - y0 - dy * hitT) < 0) continue;                       // an end that got through may come back
        first = hitT; nx = hitX; ny = hitY; by = j;
        // so far only its core has met it. It stops where its foremost corner does, but no further back than it came from
        back = Math.max(0, Math.min(reachOf(k, nx, ny, DA[i] * hitT) + (alongX * nx + alongY * ny) * far * tip - inn * 0.5, -(dx * nx + dy * ny) * hitT));
      }
    }
  }
  if (first > 1) return; const rx = DX[i] - DX[by], ry = DY[i] - DY[by]; DX[i] = DX[by] + rx * first + nx * back; DY[i] = DY[by] + ry * first + ny * back; DA[i] *= first; turn(DA[i]); DC[i] = cs; DS[i] = sn;
}
/** How far shape k reaches from its middle against the way (nx, ny), once it has turned by a. */
function reachOf(k, nx, ny, a) {
  if (KIND[k] === 0) return IN[k]; turn(a); const c = KC[k] * cs - KS[k] * sn, s = KS[k] * cs + KC[k] * sn; if (HW[k]) return HW[k] * Math.abs(nx * c + ny * s) + HH[k] * Math.abs(ny * c - nx * s);
  let most = 0; for (const [x, y] of REF[k].pts) most = Math.max(most, -(x * c - y * s) * nx - (x * s + y * c) * ny); return most;
}
/** Writes down what presses on what: the next step starts from there, and it can be asked. What sleeps keeps its own. */
function remember(p, h) {
  const T = p.touch, ids = IDS; let o = 0, c = 0, n = 0;
  while (o < oldN || c < count) {
    const mine = c >= count || (o < oldN && OLD[o] < QK[c]), key = mine ? OLD[o] : QK[c], which = key % (E13 * E13), r = (key - which) / (E13 * E13), j = r % E13, i = (r - j) / E13, w = c * WIDE;
    if (mine ? LIVE[i] !== 1 && LIVE[j] !== 1 : Q[w + jN] > 0) { T[n] = ids[i]; T[n + 1] = ids[j]; T[n + 2] = which * 256 + (mine ? OLDS[o * 3] : QF[c]); T[n + 3] = mine ? OLDS[o * 3 + 1] : Q[w + jN] / h; T[n + 4] = mine ? OLDS[o * 3 + 2] : Q[w + jT] / h; n += 5; }
    if (mine) o++; else c++;
  }
  T.length = n;
}
/** Puts everything back into the pile, says what happened, and lets what is still go to sleep. */
function after(p, dt, n, N, J, out, gx, gy) {
  const B = p.bodies, size = n.size, g = Math.sqrt(gx * gx + gy * gy), ux = g > 0 ? gx / g : 0, uy = g > 0 ? gy / g : 0, root = (i) => { while (ISLE[i] !== i) i = ISLE[i] = ISLE[ISLE[i]]; return i; }, link = (i, j) => { i = root(i); j = root(j); if (i !== j) { if (i < j) ISLE[j] = i; else ISLE[i] = j; } };
  for (let i = 1; i < N; i++) { UP[i] = 0; CALM[i] = 1; }
  for (let c = 0; c < count;) {                             // all points of one pair together
    const i = QA[c], j = QB[c]; let best = -1, speed = 0, on = false; for (; c < count && QA[c] === i && QB[c] === j; c++) {
      const w = c * WIDE; if (Q[w + MOST] > 0) { on = true; const v = -Q[w + V0]; if (!QW[c] && v > speed) { speed = v; best = c; } const down = Q[w + nX] * ux + Q[w + nY] * uy; if (down > 0.5) UP[i] = j; else if (down < -0.5) UP[j] = i; } else if (Q[w + GAP] < slop) on = true;
    }
    if (!on) continue; if (LIVE[i] === 1 && LIVE[j] === 1) link(i, j); else if (LIVE[i] === 2) CALM[j] = 0; else if (LIVE[j] === 2) CALM[i] = 0;
    const a = B[i - 1], b = B[j - 1], w = best * WIDE;
    if (g > 0) { const t = a.air > 0.1 && UP[i] === j ? a : b.air > 0.1 && UP[j] === i ? b : null; if (t) { out.push({ id: t.id, on: t === a ? b.id : a.id, speed, x: best < 0 ? t.x : X[i] + Q[w + aX], y: best < 0 ? t.y : Y[i] + Q[w + aY], name: 'landed' }); t.air = 0; } }
    if (best >= 0 && speed > n.hear * size) out.push({ a: a.id, b: b.id, x: X[i] + Q[w + aX], y: Y[i] + Q[w + aY], nx: Q[w + nX], ny: Q[w + nY], speed, force: speed * Q[w + mNn], name: 'hit' });
  }
  const gone = [];
  for (const w of J) {
    const j = w.j, m = 1 / w.h; j.f[0] = w.jx * m; j.f[1] = w.jy * m; j.f[2] = w.jm * m; j.f[3] = w.jl * m; j.f[4] = w.jh * m;
    if (LIVE[w.i] === 1 && LIVE[w.k] === 1) link(w.i, w.k); if (w.runs) { CALM[w.i] = 0; CALM[w.k] = 0; }
    const pull = w.sum / dt; if (j.breaks > 0 && pull > j.breaks) gone.push([j, pull]);
  }
  let awake = false;
  for (let i = 1; i < N; i++) {
    if (!LIVE[i]) continue; const b = B[i - 1]; b.x = X[i] + DX[i]; b.y = Y[i] + DY[i]; b.a = A[i] + DA[i]; if (LIVE[i] === 2) { if (b.once) { b.vx = b.vy = b.va = 0; b.once = false; } continue; }
    b.vx = VX[i]; b.vy = VY[i]; b.va = VA[i]; if (g > 0) b.air = UP[i] ? 0 : b.air + dt;
    const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) + Math.abs(b.va) * Math.sqrt(spinOf(b)); b.still = CALM[i] && v < n.still * size ? b.still + dt : 0;
    if (TIED[i]) { b.lay = b.a; b.over = false; } else if (!b.r && !b.over && Math.abs(b.a - b.lay) > n.tip) { b.over = true; out.push({ id: b.id, x: b.x, y: b.y, name: 'toppled' }); }
  }
  // ---- things that lean on each other fall asleep together, or not at all ----
  for (let i = 1; i < N; i++) if (LIVE[i] === 1) { const r = root(i); if (B[i - 1].still < n.doze) CALM[r] = -1; }
  for (let i = 1; i < N; i++) if (LIVE[i] === 1) { const b = B[i - 1], r = root(i); if (CALM[r] < 0) { awake = true; continue; } b.sleep = B[r - 1].id; b.vx = b.vy = b.va = 0; b.lay = b.a; b.over = false; }
  for (const [j, force] of gone) { const [[x, y]] = ends(p, j); out.push({ joint: j.id, kind: j.kind, a: j.a, b: j.b, x, y, force, name: 'broke' }); cut(p, j); awake = true; }
  if (!awake && !p.rest) { p.rest = true; if (B.some((b) => b.m > 0)) out.push({ name: 'rest' }); } else if (awake) p.rest = false;
  return out;
}

// ---- joints at work ------------------------------------------------------------------------------------------------------------------------
/** Takes the joints out of the pile for this step; one whose thing is gone goes too. */
function joints(p, h) {
  const out = []; let lost = false;
  for (const j of p.joints) {
    const i = j.a ? find(p.bodies, j.a) + 1 : 0, k = j.b ? find(p.bodies, j.b) + 1 : 0; if ((j.a && !i) || (j.b && !k)) { lost = true; j.gone = true; continue; }
    TIED[i] = TIED[k] = 1; if (IM[i] + IM[k] === 0) continue; const f = j.f; out.push({ j, i, k, h, kind: j.kind, runs: j.kind === 'grab' || !!j.speed, rax: j.ax * C[i] - j.ay * S[i], ray: j.ax * S[i] + j.ay * C[i], rbx: j.bx * C[k] - j.by * S[k], rby: j.bx * S[k] + j.by * C[k], ex: 0, ey: 0, mt: 0, jx: f[0] * h, jy: f[1] * h, jm: f[2] * h, jl: f[3] * h, jh: f[4] * h, sum: 0, soft: null, own: null, most: 0, strong: 0, ux: 0, uy: 0, off: 0 });
  }
  if (lost) p.joints = p.joints.filter((j) => !j.gone); return out;
}
function readyJoint(w, h, n, tight) {
  const { j, i, k } = w, turnI = II[i] + II[k]; w.ex = X[k] - X[i]; w.ey = Y[k] - Y[i]; w.mt = turnI > 0 ? 1 / turnI : 0; w.soft = tight; w.off = A[k] - A[i] - (j.ref ?? 0); w.most = (j.power ?? 0) * h;
  if (w.kind === 'spring' || w.kind === 'wheel') w.own = soft(j.hz, j.damp, h);
  if (w.kind === 'wheel') { w.ux = j.ux * C[i] - j.uy * S[i]; w.uy = j.ux * S[i] + j.uy * C[i]; }
  if (w.kind === 'grab') { const m = 1 / (IM[k] || 1), g = Math.max(10 * n.size, Math.sqrt(p2(n))); w.own = soft(j.hz, j.damp, h); w.ex = X[k] - j.x; w.ey = Y[k] - j.y; w.most = (j.power ?? m * g * 12) * h; w.strong = w.most * Math.sqrt(II[k] > 0 ? IM[k] / II[k] : 0); w.off = j.turn === null ? 0 : A[k] - j.turn; w.soft = j.turn === null ? soft(0.7, 0.15, h) : soft(j.hz * 0.7, 1, h); }
}
const p2 = (n) => { const x = n.gravity.x ?? 0, y = n.gravity.y ?? +n.gravity; return x * x + y * y; };
const pushBy = (w, ax, ay, bx, by, px, py) => { const { i, k } = w; VX[i] -= IM[i] * px; VY[i] -= IM[i] * py; VA[i] -= II[i] * (ax * py - ay * px); VX[k] += IM[k] * px; VY[k] += IM[k] * py; VA[k] += II[k] * (bx * py - by * px); };
function warmJoint(w) {
  const { i, k } = w, ax = w.rax * DC[i] - w.ray * DS[i], ay = w.rax * DS[i] + w.ray * DC[i], bx = w.rbx * DC[k] - w.rby * DS[k], by = w.rbx * DS[k] + w.rby * DC[k];
  if (w.kind === 'pin' || w.kind === 'grab') { pushBy(w, ax, ay, bx, by, w.jx, w.jy); const t = w.jm + w.jl - w.jh; VA[i] -= II[i] * t; VA[k] += II[k] * t; return; }
  if (w.kind === 'wheel') {
    const dx = w.ex + DX[k] - DX[i] + bx, dy = w.ey + DY[k] - DY[i] + by, ux = w.ux * DC[i] - w.uy * DS[i], uy = w.ux * DS[i] + w.uy * DC[i], a = w.jy + w.jl - w.jh, px = a * ux - w.jx * uy, py = a * uy + w.jx * ux;
    VX[i] -= IM[i] * px; VY[i] -= IM[i] * py; VA[i] -= II[i] * (dx * py - dy * px + w.jm); VX[k] += IM[k] * px; VY[k] += IM[k] * py; VA[k] += II[k] * (bx * py - by * px + w.jm); return;
  }
  const dx = w.ex + DX[k] - DX[i] + bx - ax, dy = w.ey + DY[k] - DY[i] + by - ay, l = Math.sqrt(dx * dx + dy * dy); if (l > 1e-9) pushBy(w, ax, ay, bx, by, (w.jx * dx) / l, (w.jx * dy) / l);
}
/** One-sided: a limit on something that is `room` away from it, and closes at -v. Returns the new push. */
const limit = (now, room, v, mass, s, h, push) => { let bias = 0, m = 1, back = 0; if (room > 0) bias = room / h; else if (push) { bias = s.rate * room; m = s.mass; back = s.back; } return Math.max(0, now - mass * m * (v + bias) - back * now); };
function solveJoint(w, h, push) {
  const { j, i, k, kind, soft: s } = w, ax = w.rax * DC[i] - w.ray * DS[i], ay = w.rax * DS[i] + w.ray * DC[i], bx = w.rbx * DC[k] - w.rby * DS[k], by = w.rbx * DS[k] + w.rby * DC[k], mi = IM[i], mk = IM[k], ii = II[i], ik = II[k];
  const spin = (t) => { VA[i] -= ii * t; VA[k] += ik * t; };
  if (kind === 'grab') {
    if (ik > 0) { const c = w.off + (j.turn === null ? 0 : DA[k]), o = w.jm; let t = o - (s.mass / ik) * (VA[k] + s.rate * c) - s.back * o; t = Math.max(-w.strong, Math.min(w.strong, t)); w.jm = t; VA[k] += ik * (t - o); }
    const q = w.own, cx = w.ex + DX[k] + bx, cy = w.ey + DY[k] + by, vx = VX[k] - VA[k] * by + q.rate * cx, vy = VY[k] + VA[k] * bx + q.rate * cy, k1 = mk + ik * by * by, k2 = -ik * bx * by, k3 = mk + ik * bx * bx, d = 1 / (k1 * k3 - k2 * k2), ox = w.jx, oy = w.jy;
    let x = ox - q.mass * d * (k3 * vx - k2 * vy) - q.back * ox, y = oy - q.mass * d * (k1 * vy - k2 * vx) - q.back * oy; const l = Math.sqrt(x * x + y * y); if (l > w.most) { x *= w.most / l; y *= w.most / l; } w.jx = x; w.jy = y; pushBy(w, 0, 0, bx, by, x - ox, y - oy); return;
  }
  const dx = w.ex + DX[k] - DX[i] + bx - ax, dy = w.ey + DY[k] - DY[i] + by - ay;
  if ((kind === 'pin' || kind === 'wheel') && w.most > 0) { const o = w.jm, t = Math.max(-w.most, Math.min(w.most, o - w.mt * (VA[k] - VA[i] - (j.speed ?? 0)))); w.jm = t; spin(t - o); }
  if (kind === 'pin') {
    if (j.lo !== undefined && j.lo !== null) { const c = w.off + DA[k] - DA[i], o = w.jl, t = limit(o, c - j.lo, VA[k] - VA[i], w.mt, s, h, push); w.jl = t; spin(t - o); }
    if (j.hi !== undefined && j.hi !== null) { const c = w.off + DA[k] - DA[i], o = w.jh, t = limit(o, j.hi - c, VA[i] - VA[k], w.mt, s, h, push); w.jh = t; spin(o - t); }
    let vx = VX[k] - VA[k] * by - VX[i] + VA[i] * ay, vy = VY[k] + VA[k] * bx - VY[i] - VA[i] * ax, m = 1, back = 0; if (push) { vx += s.rate * dx; vy += s.rate * dy; m = s.mass; back = s.back; }
    const k1 = mi + mk + ii * ay * ay + ik * by * by, k2 = -ii * ax * ay - ik * bx * by, k3 = mi + mk + ii * ax * ax + ik * bx * bx, det = k1 * k3 - k2 * k2, d = det > 0 ? 1 / det : 0;
    const x = -m * d * (k3 * vx - k2 * vy) - back * w.jx, y = -m * d * (k1 * vy - k2 * vx) - back * w.jy; w.jx += x; w.jy += y; pushBy(w, ax, ay, bx, by, x, y); return;
  }
  if (kind === 'wheel') {
    const ux = w.ux * DC[i] - w.uy * DS[i], uy = w.ux * DS[i] + w.uy * DC[i], ex = dx + ax, ey = dy + ay, a1 = ex * uy - ey * ux, a2 = bx * uy - by * ux, b1 = ex * ux + ey * uy, b2 = bx * ux + by * uy, along = dx * ux + dy * uy, side = -dx * uy + dy * ux;
    const ka = 1 / (mi + mk + ii * a1 * a1 + ik * a2 * a2), kb = 1 / (mi + mk + ii * b1 * b1 + ik * b2 * b2), go = () => (VX[k] - VX[i]) * ux + (VY[k] - VY[i]) * uy + a2 * VA[k] - a1 * VA[i];
    const alongBy = (t) => { VX[i] -= mi * t * ux; VY[i] -= mi * t * uy; VA[i] -= ii * t * a1; VX[k] += mk * t * ux; VY[k] += mk * t * uy; VA[k] += ik * t * a2; }, q = w.own;
    if (j.hz > 0) { const t = -ka * q.mass * (go() + q.rate * along) - q.back * w.jy; w.jy += t; alongBy(t); }
    if (j.lo !== null) { const o = w.jl, t = limit(o, along - j.lo, go(), ka, s, h, push); w.jl = t; alongBy(t - o); }
    if (j.hi !== null) { const o = w.jh, t = limit(o, j.hi - along, -go(), ka, s, h, push); w.jh = t; alongBy(o - t); }
    const v = (VX[k] - VX[i]) * -uy + (VY[k] - VY[i]) * ux + b2 * VA[k] - b1 * VA[i], t = push ? -kb * s.mass * (v + s.rate * side) - s.back * w.jx : -kb * v; w.jx += t;
    VX[i] += mi * t * uy; VY[i] -= mi * t * ux; VA[i] -= ii * t * b1; VX[k] -= mk * t * uy; VY[k] += mk * t * ux; VA[k] += ik * t * b2; return;
  }
  // a rope, a rod or a spring: everything goes along the line between the ends
  const l = Math.sqrt(dx * dx + dy * dy); if (!(l > 1e-9)) return; const ux = dx / l, uy = dy / l, ra = ax * uy - ay * ux, rb = bx * uy - by * ux, mass = 1 / (mi + mk + ii * ra * ra + ik * rb * rb), v = (VX[k] - VX[i]) * ux + (VY[k] - VY[i]) * uy + rb * VA[k] - ra * VA[i], c = l - j.long; let t;
  if (kind === 'spring') { const q = w.own; t = -mass * q.mass * (v + q.rate * c) - q.back * w.jx; }
  else if (j.rod) t = push ? -mass * s.mass * (v + s.rate * c) - s.back * w.jx : -mass * v;
  else t = -(limit(-w.jx, -c, -v, mass, s, h, push) + w.jx);
  w.jx += t; pushBy(w, ax, ay, bx, by, t * ux, t * uy);
}
