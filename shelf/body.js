// Bodies in motion, without a look: people, beasts, birds and insects of any proportions. You say where it is, which way it
// faces and what it wants; it says where every joint is, this frame. It knows joints and time, never meshes, colours or faces.
//   const b = new Body({ ...BIPED, tall: 1.2, head: 0.3 }, { seed: 4, bounce: 0.8, swagger: 0.3 });      // a build, and a character
//   b.step(dt, { x, y, z, face, ground: true, look: { x, y, z }, reach: [null, { x, y, z }] }, floor);     // every drawn frame. floor(x, z) -> height
//   mesh.position.copy(b.head); mesh.quaternion.copy(b.head.q);                                           // or canvas: shelf/hang.js has limbs and views
// Units are metres and seconds. Facing 0 looks along -z and grows to the right, as everywhere on the shelf; the front of every part is its -z.
// How fast it goes is measured from the places you give, never believed: against a wall it doesn't run. Feet stand still in the world while they
// carry weight, at any speed and in any direction; everything else follows from where the feet are.
// It belongs to the show, not to the rules: feed it what you draw, let no rule read it. Its dice come from the seed.
// Leave it when: bodies tumble in heaps or are dragged (a ragdoll in Rapier), hands carry the weight (climbing, swinging, parkour), two bodies
// hold each other, or you have a rigged model with its own clips (THREE.AnimationMixer).

const { sin, cos, atan2, asin, sqrt, min, max, abs, exp, floor: down, ceil, PI } = Math, TAU = PI * 2, G = 9.8;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const wrap = (a) => (a > PI || a < -PI ? a - TAU * down((a + PI) / TAU) : a), frac = (v) => v - down(v), len = (a, b) => sqrt(a * a + b * b), len3 = (a, b, c) => sqrt(a * a + b * b + c * c);
const dice = (seed) => { let a = (Math.imul((seed * 2654435761) | 0, 1597334677) ^ 0x6d2b79f5) | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---- builds: plain numbers. `tall` is in metres and all the rest are shares of it, so one number makes it bigger ----
/** Two legs, two arms. tall: sole to crown. What is left over between the hips, the neck and the head is the trunk. */
export const BIPED = {
  tall: 1.75, legs: 2, arms: 2,
  leg: 0.5, hips: 0.1, foot: 0.15, stance: 1,              // height of the hip joints, how far apart they are, a foot's length, how far apart the feet stand (in hip widths)
  arm: 0.32, shoulders: 0.2, girth: 0.07,                  // shoulder to wrist, between the shoulder joints, half as thick as the trunk is: arms hang clear of it
  head: 0.13, neck: 0.05,
};
/** Four legs. tall: the height of its back. toes: how upright the foot stands, in radians: a paw 0.9, a hoof 1.3, a bear 0. */
export const BEAST = { tall: 0.62, legs: 4, leg: 0.86, long: 1.12, hips: 0.3, foot: 0.3, toes: 1, stance: 0.8, girth: 0.19, neck: 0.42, nod: 0.75, head: 0.36, tail: 0.9, rise: 0 };
/** Two legs and two wings. wings: one wing's length. rise: how steep the trunk stands. In the air it flies: ground false is all it takes. */
export const BIRD = { tall: 0.4, legs: 2, wings: 1.5, leg: 0.55, long: 0.55, hips: 0.2, foot: 0.22, toes: 1.05, stance: 1, bent: 0.82, girth: 0.2, neck: 0.3, nod: 1.1, head: 0.24, tail: 0.4, rise: 0.45, quick: 6 };
/** Six legs or eight, knees up. splay: how far out the feet stand. Give it wings too if you like. */
export const BUG = { tall: 0.16, legs: 6, leg: 0.8, long: 1.9, hips: 0.7, foot: 0.12, splay: 1.9, girth: 0.4, neck: 0.1, nod: 0, head: 0.6, rise: 0, quick: 11 };

function measure(b) {
  const T = b.tall, n = b.legs ?? 2, rise = b.rise ?? PI / 2, foot = (b.foot ?? 0.15) * T, toes = b.toes ?? 0, flat = toes < 0.3, hip = (b.leg ?? 0.5) * T;
  const ah = flat ? min(b.ankle !== undefined ? b.ankle * T : 0.28 * foot, 0.3 * hip) : 0.12 * foot, ball = flat ? 0.6 * foot : foot, heel = 0.3 * foot;
  const rest = flat ? ah : ball * sin(toes) + ah * cos(toes), bug = !!b.splay, splay = (b.splay ?? 0) * T;
  const L = bug ? 1.25 * len(hip, splay) : (hip - rest) / (b.bent ?? (flat ? 0.99 : 0.9)), l1 = L * (b.thigh ?? (bug ? 0.42 : 0.51));
  const head = (b.head ?? 0.13) * T, neck = (b.neck ?? 0.05) * T, trunk = b.long !== undefined ? b.long * T : T - hip - neck - head;
  const hw = ((b.hips ?? 0.1) * T) / 2, sw = ((b.shoulders ?? 0.2) * T) / 2, arm = (b.arms ? b.arm ?? 0.32 : 0) * T, girth = (b.girth ?? 0.07) * T, four = n === 4 && !bug;
  const legs = []; for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, row = i >> 1, rows = n / 2, at = rows < 2 ? 0 : (row / (rows - 1) - 0.5) * trunk;
    // when each foot comes down in a round: walk, trot, gallop. Bugs go on alternate threes
    const off = n === 2 ? [i / 2] : four ? [[0, 0.5, 0.75, 0.25][i], [0, 0.5, 0.5, 0][i], [0, 0.88, 0.5, 0.38][i]] : [((row + (side > 0 ? 1 : 0)) % 2) / 2];
    legs.push({ i, side, row, at, off, bend: four && row ? -1 : 1, fan: bug ? at * 1.1 : 0 });
  }
  return { T, n, rise, foot, toes, flat, hip, ah, ball, heel, rest, bug, splay, L, l1, l2: L - l1, head, neck, trunk, hw, sw, arm, a1: arm * 0.51, a2: arm * 0.49, girth, four, legs,
    rock: flat ? 0 : toes, mid: n === 2 && rise < 1 ? 0.38 * trunk : 0, half: bug ? splay : hw * (b.stance ?? 1), l: bug ? len(hip, splay) * 0.6 : hip, nod: b.nod ?? 0, tail: (b.tail ?? 0) * T, wing: (b.wings ?? 0) * T, quick: b.quick ?? 3.3, twist: n === 2 && rise > 1 ? 1 : 0, beat: b.beat ?? 1.1 / sqrt(max(0.02, (b.wings ?? 1) * T)) + 1 };
}

// ---- springs that come out the same at any frame rate: the exact answer, not a step towards it ----
const K = () => ({ a: 0, b: 0, c: 0, d: 0 });
function tune(k, w, z, dt) { z = min(z, 0.995); const e = exp(-z * w * dt), r = w * sqrt(1 - z * z), c = cos(r * dt), s = sin(r * dt) / r; k.a = e * (c + z * w * s); k.b = e * s; k.c = -e * w * w * s; k.d = e * (c - z * w * s); return k; }
/** The springs of a character, by how quick and how tight it is. Bodies that are alike share a set, so a crowd works its springs out a handful of times a frame. */
const SETS = new Map(), WHICH = { kHip: [13, 0.85], kChest: [15, 0.72], kHead: [19, 0.7], kLean: [11, 1, true], kDip: [12.5, 0.9, true], kPush: [7, 0.62], kElbow: [15, 0.7], kSoft: [9, 0.9], kSlow: [5.5, 0.95] };
function springs(quick, give) { const q = Math.round(quick * 20) / 20, z = Math.round(give * 20) / 20, key = q * 1000 + z; let s = SETS.get(key); if (!s) { s = { dt: 0, q, z, kLift: K(), kTail: K() }; for (const n in WHICH) s[n] = K(); SETS.set(key, s); } return s; }
function retune(s, dt) { s.dt = dt; for (const n in WHICH) { const [w, z, own] = WHICH[n]; tune(s[n], w * s.q, own ? z * s.z : z, dt); } tune(s.kLift, 15, 0.95, dt); tune(s.kTail, 10, 0.5, dt); }
const S = (x = 0) => ({ x, v: 0 });
const pull = (o, to, k) => { const x = o.x - to, v = o.v; o.x = to + k.a * x + k.b * v; o.v = k.c * x + k.d * v; return o.x; };

// ---- places and turns ----
const point = () => ({ x: 0, y: 0, z: 0 }), part = () => ({ x: 0, y: 0, z: 0, q: { x: 0, y: 0, z: 0, w: 1 } });
/** Turned to `yaw`, then leaning `a` forward and `b` to the right, both at once. */
function lean(q, yaw, a, b) { const h = len(a, b), s = h > 1e-6 ? -sin(h / 2) / h : -0.5, tx = a * s, tz = b * s, tw = cos(h / 2), sy = -sin(yaw / 2), cw = cos(yaw / 2); q.x = cw * tx + sy * tz; q.y = sy * tw; q.z = cw * tz - sy * tx; q.w = cw * tw; }
/** o = from + q turned (x, y, z) */
function out(o, from, q, x, y, z) { const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x); o.x = from.x + x + q.w * tx + q.y * tz - q.z * ty; o.y = from.y + y + q.w * ty + q.z * tx - q.x * tz; o.z = from.z + z + q.w * tz + q.x * ty - q.y * tx; return o; }
/** A part that runs from a to b along its +y, with its front (-z) towards (fx, fy, fz). */
function along(p, a, b, fx, fy, fz) {
  let yx = b.x - a.x, yy = b.y - a.y, yz = b.z - a.z, n = 1 / (len3(yx, yy, yz) || 1); yx *= n; yy *= n; yz *= n; p.x = a.x; p.y = a.y; p.z = a.z;
  const d = fx * yx + fy * yy + fz * yz; fx -= d * yx; fy -= d * yy; fz -= d * yz; n = len3(fx, fy, fz); if (n < 1e-6) { fx = yz; fy = 0; fz = -yx; n = len(fx, fz) || 1; } n = -1 / n; const zx = fx * n, zy = fy * n, zz = fz * n;
  const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx, t = xx + yy + zz, q = p.q;
  if (t > 0) { const s = 0.5 / sqrt(t + 1); q.w = 0.25 / s; q.x = (yz - zy) * s; q.y = (zx - xz) * s; q.z = (xy - yx) * s; }
  else if (xx > yy && xx > zz) { const s = 2 * sqrt(1 + xx - yy - zz); q.w = (yz - zy) / s; q.x = 0.25 * s; q.y = (yx + xy) / s; q.z = (zx + xz) / s; }
  else if (yy > zz) { const s = 2 * sqrt(1 + yy - xx - zz); q.w = (zx - xz) / s; q.x = (yx + xy) / s; q.y = 0.25 * s; q.z = (zy + yz) / s; }
  else { const s = 2 * sqrt(1 + zz - xx - yy); q.w = (xy - yx) / s; q.x = (zx + xz) / s; q.y = (zy + yz) / s; q.z = 0.25 * s; }
}
/** The middle joint of two bones from a to c, bending towards (px, py, pz). If c is out of reach it is pulled in: bones never stretch. */
function bend(a, c, l1, l2, px, py, pz, mid, fold = 1e-4, soft = 0) {
  let dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, d = len3(dx, dy, dz) || 1e-6; const most = (l1 + l2) * 0.998, least = max(abs(l1 - l2) * 1.001, fold); let to = d > most ? most : d < least ? least : d;
  dx /= d; dy /= d; dz /= d; if (soft > 0 && d > 0.92 * (l1 + l2)) { const M = l1 + l2; to = lerp(to, M * (0.92 + 0.075 * (1 - exp((0.92 - d / M) / 0.075))), soft); }                       // a leg that swings never snaps straight
  if (to !== d) { c.x = a.x + dx * to; c.y = a.y + dy * to; c.z = a.z + dz * to; d = to; }
  const e = px * dx + py * dy + pz * dz; px -= e * dx; py -= e * dy; pz -= e * dz; const n = len3(px, py, pz) || 1, x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - x * x)) / n;
  mid.x = a.x + dx * x + px * h; mid.y = a.y + dy * x + py * h; mid.z = a.z + dz * x + pz * h;
}

const NEED = { want: 0, pace: 0 }, V = point(), O = point();                               // scratch, used and forgotten within a line

export class Body {
  /**
   * @param {object} build one of the builds above, changed as you like
   * @param {{ seed?:number, bounce?:number, weight?:number, swagger?:number, timid?:number, tired?:number }} how 0 to 1 each. bounce and weight are ordinary at 0.5, the others at 0
   */
  constructor(build = BIPED, { seed = 1, bounce = 0.5, weight = 0.5, swagger = 0, timid = 0, tired = 0 } = {}) {
    const s = (this.size = measure(build)), r = (this.roll = dice(seed)), any = (k) => 1 + (r() * 2 - 1) * k;
    this.how = { bounce, weight, swagger, timid, tired }; const slow = 1.2 - 0.4 * weight - 0.15 * tired;
    this.m = {                                             // the character, worked out once
      stride: (1 + 0.1 * swagger - 0.2 * timid - 0.14 * tired) * any(0.08), lift: (0.55 + 0.9 * bounce) * (1 - 0.55 * tired) * any(0.12), sway: (0.6 + 0.8 * weight + 0.9 * swagger) * (1 - 0.4 * timid) * any(0.15), list: (0.7 + 0.6 * bounce + 1.3 * swagger) * any(0.15), bob: (0.4 + 1.2 * bounce) * (1 - 0.4 * tired),
      quick: slow, give: 0.78 - 0.36 * bounce + 0.1 * tired, droop: 0.2 * tired + 0.12 * timid - 0.09 * swagger, arms: max(0.25, 0.75 + 0.5 * bounce + 0.35 * swagger - 0.5 * timid - 0.25 * tired) * any(0.12), wide: 0.16 * swagger - 0.03 * timid, toes: (0.1 + 0.2 * swagger - 0.12 * timid) * any(0.4), knees: 0.002 + 0.05 * tired + 0.035 * timid, duty: 0.05 * (weight - 0.5) + 0.04 * tired, uneven: (r() - 0.5) * 0.12,
    };
    this.tuned = springs(slow, this.m.give); for (const n in this.tuned) if (n[0] === 'k') this[n] = this.tuned[n]; this.kArm = K();
    /** The parts. Each is a place and a turn, q; three.js can copy both. */
    this.hips = part(); this.belly = part(); this.chest = part(); this.neck = part(); this.head = part(); this.held = part();
    /** 0 left, 1 right; on four legs the back ones come first. thigh and shin run along +y from joint to joint; load is how much weight it carries, 0 to 1. */
    this.legs = s.legs.map((d) => ({ ...d, now: d.off[0], hip: point(), knee: point(), ankle: point(), toe: point(), thigh: part(), shin: part(), foot: part(), load: 1, down: true, arm: false, set: false, high: 1, err: 0, e: 0, ex: 0, ez: 0, jx: 0, jy: 0, jz: 0, u: 0, span: 0.4, x: 0, y: 0, z: 0, yaw: 0, p: 0, slope: 0, fx: 0, fy: 0, fz: 0, fyaw: 0, fp: 0, tx: 0, ty: 0, tz: 0, tyaw: 0, ts: 0, over: 0, ox: 0, oy: 0, oz: 0, hard: 0 }));
    this.arms = s.arm ? [-1, 1].map((side) => ({ side, shoulder: point(), elbow: point(), hand: part(), upper: part(), fore: part(), a: S(), e: S(0.25), g: S(0.1), w: S(), tx: 0, ty: 0, tz: 0, set: false })) : [];
    this.wings = s.wing ? [-1, 1].map((side) => ({ side, root: point(), wrist: point(), tip: point(), inner: part(), outer: part() })) : [];
    this.tail = s.tail ? Array.from({ length: 6 }, () => ({ ...point(), a: S(), b: S() })) : [];
    /** Where the eyes look beside the head's own way, in radians right and up, and how far they're open. For the game's own eyes. */
    this.eyes = { x: 0, y: 0, open: 1 };
    /** The legs that came down this frame, each with `hard`, 0 to 1: for a sound, dust, a print. */
    this.landed = [];
    this.armQ = part().q; this.set = false; this.dt = 0; this.t = r() * 50; this.ph = r(); this.blink = 1 + r() * 4; this.glance = r() * 3; this.shiftAt = r() * 4; this.breath = r(); this.flow = r() * TAU;
  }

  /** Stands it there at once, with no steps in between: a new place, a new life. step() does it by itself after a long jump. */
  place(x, y, z, face = 0, floor = null) {
    const s = this.size; Object.assign(this, { x, y, z, f: face, vx: 0, vy: 0, vz: 0, sx: 0, sz: 0, go: 0, freq: 0, moving: false, needing: false, on: true, effort: 0, run: 0, back: false, shift: 0, shiftTo: this.roll() < 0.5 ? -1 : 1, lead: this.roll() < 0.5 ? 0 : 1, duty: 0.6, fold: 1, gx: 0, gy: 0, sy: sin(face), cy: cos(face), vf: 0, vr: 0, side: 0, way: 0, stand: 0.5, ahead: 0.41, sitOut: 0, swing: 0, puff: 0, seat: 0.45, kind: 0, fallen: null, spread: 1, free: false, glide: null, tuck: 0, carry: 0, wv: 0, apart: 0, flapping: 0, sat: 0, turnTo: 0, wish: { f: 0, r: 0, low: 0 }, set: true });
    Object.assign(this, { yh: S(face), yc: S(face), yd: S(face), pd: S(), la: S(), lb: S(), px: S(), pz: S(), dip: S(), lift: S(), sit: S(), low: S(), hb: S() });
    this.gird = (s.four ? [-1, 1] : [0]).map((k) => ({ k, h: s.hip, sway: S(), open: 0, diff: 0, sup: 0, x: 0, y: 0, z: 0 }));
    const c = cos(face), n = sin(face); for (const q of this.legs) { const w = q.side * s.half, a = q.at + q.fan; q.x = x + c * w + n * a; q.z = z + n * w - c * a; q.y = floor ? floor(q.x, q.z, y) : y; q.yaw = face + q.side * this.m.toes; q.p = 0; q.down = true; q.arm = false; q.load = 1; q.now = q.off[0]; q.hip.x = q.x; q.hip.z = q.z; q.jx = c * q.side * s.hw; q.jy = 0; q.jz = n * q.side * s.hw; }
    for (const a of this.arms) { a.a = S(); a.e = S(0.25); a.g = S(0.1); a.w = S(); a.set = false; } for (const t of this.tail) { t.a = S(face + PI); t.b = S(0.3); }
    this.seen = false; this.fresh = true; return this;
  }

  /** A blow that pushes it that way (world x and z). power 1 makes it stagger, 0.3 is a nudge, 2 nearly fells it. */
  hit(dx, dz, power = 1) {
    if (!this.set) return; const n = len(dx, dz) || 1, T = this.size.T; dx /= n; dz /= n; const c = cos(this.yc.x), s = sin(this.yc.x), f = dx * s - dz * c, r = dx * c + dz * s;
    this.px.v += dx * power * 3 * sqrt(T); this.pz.v += dz * power * 3 * sqrt(T); this.la.v += f * power * 6.5; this.lb.v += r * power * 6.5; this.pd.v -= f * power * 6; this.hb.v -= r * power * 6; this.dip.v -= power * 0.6 * T ** 0.5; this.yc.v += (this.roll() - 0.5) * power * 5;
    for (const a of this.arms) { a.g.v += power * 7; a.a.v -= f * power * 6; } this.blink = 0;
  }

  /**
   * One drawn frame. `now` is what the game has and wants:
   *   x, y, z, face        where its feet are and which way it faces
   *   ground               false in the air. A build with wings flies then
   *   look                 { x, y, z } or null. Eyes go first, then the head, then the chest
   *   reach                [left, right], each { x, y, z } or null. It leans, turns and bends down for what is too far.
   *                        With hold: true the hand is on it at once and goes with it: a tool that you place yourself. hold can be a function,
   *                        called as hold(body) once the chest is where it will be in this frame: set the point's x, y and z in there
   *   carry                { wide, heavy, up } in both hands: metres, 0 to 1, and 0 at the belly to 1 over the head. b.held is where the thing is
   *   sit                  how high the seat is over the floor under it, or null
   *   crouch, stance, wave 0 to 1; how far apart the feet stand, 1 as built, 2 twice that; 'left' or 'right'
   *   bend                 { f, r, turn }: the trunk forward, to the right, and the chest turned on the hips, in radians: an aim, a swing
   *   glide                feet that don't step but slide along with it, on ice, a board, in a skid. A number says how far ahead of it they are, in leg lengths
   *   tuck                 0 to 1: knees up in the air
   *   fall                 { x, z } the way it falls, for as long as it lies there. Take it away and it gets up
   *   ride                 { x, z } how fast the ground itself moves: a belt, a raft
   *   far                  true for the cheap form: no look, no hands, no springs in the arms
   */
  step(dt, now, floor = null) {
    this.landed.length = 0; if (!(dt > 0)) return this;
    if (!this.set || len3(now.x - this.x, (now.y ?? 0) - this.y, now.z - this.z) > 4 * this.size.T + 25 * dt) this.place(now.x, now.y ?? 0, now.z, now.face ?? 0, floor);
    const n = dt > 0.026 ? ceil(dt / 0.0201) : 1, x = this.x, y = this.y, z = this.z, h = dt / n; if (abs(h - this.dt) > 1e-7) this._tune(h);
    for (let i = 1; i <= n; i++) { const k = i / n; this._go(h, lerp(x, now.x, k), lerp(y, now.y ?? 0, k), lerp(z, now.z, k), now, floor); this._pose(h, now, floor); }      // a long frame goes in pieces: feet would miss their moments
    return this;
  }

  _tune(dt) {
    this.dt = dt; if (this.tuned.dt !== dt) retune(this.tuned, dt);
    this.k2 = this.half(0.02); this.k3 = this.half(0.03); this.k4 = this.half(0.045); this.k6 = this.half(0.06); this.k12 = this.half(0.12); this.k90 = this.half(0.9);
  }

  /** How much of the way to go this frame to cover half of it in h seconds. As good as 1 - 2 ** (-dt / h), and much cheaper. */
  half(h) { const x = (0.6931 * this.dt) / h; return 1 - 1 / (1 + x + 0.5 * x * x + 0.18 * x * x * x); }

  /** Where this foot should come down, `soon` seconds from now: under the hip that will be over it halfway through its stand. */
  _aim(q, soon) {
    const s = this.size, m = this.m, st = this.stand, tm = this.moving ? soon + st * this.ahead : 0, w = clamp(this.yh.v, -7, 7), turn = clamp(w * (soon + (this.moving ? st * 0.4 : 0.05)), -1, 1), yaw = this.yh.x + turn * (this.size.four && !q.row ? 0.6 : 1);
    const wide = q.side * (s.half * this.spread * (1 - 0.45 * this.run * (s.n === 2 ? 1 : 0.3)) + this.apart + 0.12 * s.hw * this.how.swagger), a = q.at + q.fan + this.sitOut, c = cos(yaw), n = sin(yaw), b = clamp(this.wv * tm * 0.5, -0.8, 0.8), cb = cos(b), sb = sin(b);
    this.hx = this.x + this.px.x + (this.vx * cb - this.vz * sb) * tm + c * wide + n * a; this.hz = this.z + this.pz.x + (this.vz * cb + this.vx * sb) * tm + n * wide - c * a; this.hyaw = yaw + q.side * m.toes * (1 - 0.6 * this.run);
  }
  _lift(q, span, high) { q.high = high; q.down = false; q.arm = false; q.u = 0; q.span = max(0.12, span); q.fx = q.x; q.fy = q.y; q.fz = q.z; q.fyaw = q.yaw; q.fp = q.p; q.set = false; q.over = 0; }
  _land(q, hard) { q.down = true; q.u = 1; q.hard = hard; this.landed.push(q); }
  /** The floor under a foot that will stand at (x, z), its slope along the foot, and a small shift so that a step's edge isn't under the arch. */
  _fit(q, x, z, yaw, floor) {
    const s = this.size, fx = sin(yaw), fz = -cos(yaw), t = s.flat ? s.foot * 0.62 : s.foot * 0.2, b = s.flat ? s.foot * 0.25 : s.foot * 0.2; let best = Infinity, sh = 0, y = 0, sl = 0;
    for (const k of s.flat ? [0, -0.45, 0.4, -0.8] : [0]) { const o = k * s.foot, at = (d) => floor(x + fx * (o + d), z + fz * (o + d), this.y), h = at(0), ht = at(t), hh = at(-b), jump = abs(ht - h) + abs(h - hh), bad = (jump > s.foot * 0.75 ? 1 + max(0, ht - h) * 3 : 0) + abs(k) * 0.3; if (bad < best) { best = bad; sh = o; y = h; sl = jump > s.foot * 0.75 ? 0 : atan2(ht - hh, t + b); } if (best === 0) break; }
    q.ty = y; q.ts = clamp(sl, -0.6, 0.6); q.ex = fx * sh; q.ez = fz * sh;
  }

  /** One small piece of time for the feet: how it moves, what the round of steps is, and where each foot is. */
  _go(dt, X, Y, Z, now, floor) {
    const s = this.size, on = now.ground !== false, was = this.on, wasFree = this.free, ride = now.ride, slide = now.glide ?? false, fallen = this.fallen;
    this.glide = !on || slide === false ? null : slide === true ? 0 : slide; const free = (this.free = !on || this.glide !== null);       // free: these feet hang or slide, they don't step
    this.tuck = now.tuck ?? 0; this.spread = now.stance ?? 1; this.sitOut = (now.sit ?? null) === null ? 0 : s.l1 * 0.95;
    if (ride && !this.fresh) for (const q of this.legs) { const x = ride.x * dt, z = ride.z * dt; q.x += x; q.z += z; q.fx += x; q.fz += z; q.tx += x; q.tz += z; }
    // ---- how it really moves ----
    const vx = this.fresh ? 0 : (X - this.x) / dt - (ride?.x ?? 0), vz = this.fresh ? 0 : (Z - this.z) / dt - (ride?.z ?? 0); this.fresh = false; let vy = (Y - this.y) / dt;
    if (on && was && abs(vy) > 1.5 * len(vx, vz) + 1.5) { this.lift.x += this.y - Y; vy = 0; }          // the ground jumped under it: a step. It takes a moment to come up
    this.x = X; this.y = Y; this.z = Z; const a0 = atan2(this.vx, -this.vz); this.vx += (vx - this.vx) * this.k2; this.vz += (vz - this.vz) * this.k2; if (!on) this.vy = now.vy ?? lerp(this.vy, vy, this.k3); else if (was) this.vy = 0;
    const go = (this.go = len(this.vx, this.vz)), a1 = atan2(this.vx, -this.vz), slow = 0.035 * sqrt(G * s.l), stood = !this.moving; this.moving = !free && !fallen && go > slow * (stood ? 1 : 0.5);
    this.sx += (this.vx - this.sx) * this.k12; this.sz += (this.vz - this.sz) * this.k12; pull(this.lift, 0, this.kLift); pull(this.px, 0, this.kPush); pull(this.pz, 0, this.kPush);
    this.wv = this.moving && go > slow * 3 ? lerp(this.wv, clamp(wrap(a1 - a0) / dt, -9, 9), this.k4) : 0; this.effort += (min(1, go / (4.5 * sqrt(s.l))) - this.effort) * this.k90 * (go > 1 ? 1 : 0.3);
    // hips turn part of the way towards where it goes, so that a body that runs sideways or backwards still has legs to do it with
    this.f += wrap((now.face ?? 0) - this.f); let twist = 0;
    if (s.twist && this.moving) { const a = wrap(a1 - this.f); this.back = abs(a) > (this.back ? 1.45 : 1.85); twist = clamp(this.back ? wrap(a - PI) : a, -1.15, 1.15) * lerp(0.3, 0.9, smooth(go / (3.4 * sqrt(s.l)))); }
    pull(this.yh, this.f + twist, s.four ? this.kPush : this.kHip); pull(this.yc, this.f, s.four ? this.kSoft : this.kChest); this.sy = sin(this.yh.x); this.cy = cos(this.yh.x);
    const f = this._pace(now), need = this._stands(f, stood, fallen); this.freq = need.want === 0 ? 0 : lerp(this.freq, need.want, this.k4); this.ph = frac(this.ph + this.freq * dt); this.stand = this.duty / max(this.freq, 0.4);
    if (free && (!wasFree || on !== was)) {                // off the ground, or onto the ice: from where the feet are to where they hang
      this.lead = (this.legs.find((q) => !q.down) ?? this.legs[1 - this.lead] ?? this.legs[0]).i; for (const q of this.legs) { q.down = on; this._float(q, floor); q.ox = q.x - this.hx; q.oy = q.y - this.hy; q.oz = q.z - this.hz; }
    } else if (!free && wasFree) this._touch(was, f, need.pace, floor);
    this.on = on; const turn = clamp(1.5 * dt * max(1, this.freq)), gait = min(this.kind, this.legs[0].off.length - 1);
    for (const q of this.legs) {
      const d = frac(q.off[gait] - q.now + 0.5) - 0.5; q.now += abs(d) < 0.002 ? d : clamp(d, -turn, turn) * sqrt(abs(d));                          // from one gait into another, or back into step
      if (fallen) this._loose(q); else if (free) this._hang(q, on, floor); else this._foot(q, dt, now.far, floor);
    }
  }

  /** The round of steps: how long, how many a second, and how much of it a foot stands. Alexander's rule for everything that walks: speed against the length of the leg. */
  _pace(now) {
    const s = this.size, m = this.m, l = s.l, go = this.go, vf = (this.vf = this.vx * this.sy - this.vz * this.cy), vr = (this.vr = this.vx * this.cy + this.vz * this.sy), side = (this.side = go > 1e-3 ? abs(vr) / go : 0), fr = (go * go) / (G * l); this.way = go > 1e-3 ? vf / go : 0;
    let stride = 2.3 * l * max(1e-4, fr) ** 0.3 * m.stride * (1 - 0.4 * side) * (vf < 0 ? 0.82 : 1) * (1 - 0.15 * (now.carry?.heavy ?? 0)) * (1 - 0.25 * (now.crouch ?? 0)), duty = clamp((0.92 * l) / stride + m.duty, 0.2, 0.64);
    if (s.bug) { duty = 0.56; stride = min(stride, (0.6 * s.splay) / duty); } let f = go / stride; if (f > s.quick) { f = s.quick; stride = go / f; duty = clamp((s.bug ? 0.7 * s.splay : 1.02 * l) / stride, 0.16, duty); }
    this.duty += (duty - this.duty) * this.k6; const R = (this.run = this.moving ? clamp((0.53 - this.duty) / 0.18) : this.run * (1 - this.k6)); this.ahead = 0.41;           // run: 0 walks, 1 flies between the steps
    // sideways at a walk the feet stand wider, so that they close up and never cross
    const apart = s.n === 2 ? clamp((0.83 * this.duty * stride * side - 2 * s.half) / 2 + 0.03 * l, 0, 0.28 * l) * smooth(side * 2) * (1 - 0.8 * R) : 0; this.apart = lerp(this.apart, apart, this.k6);
    this.kind = !s.four || !this.moving ? 0 : fr > (this.kind === 2 ? 2 : 2.8) ? 2 : fr > (this.kind ? 0.35 : 0.5) ? 1 : 0;                              // four legs: walk, trot, gallop
    this.stand = this.duty / max(f, 0.4); return f;
  }

  /** Standing: does a foot stand where it shouldn't? Then it steps, and the foot that is furthest out goes first, as it does from a stand. */
  _stands(f, stood, fallen) {
    const s = this.size, l = s.l, N = NEED; let worst = null, most = 0, swinging = false; const still = !this.moving && !this.free && !fallen;
    for (const q of this.legs) { if (!q.down) swinging = true; if (!still) continue; this._aim(q, 0); q.err = len(this.hx - q.x, this.hz - q.z) / l + abs(wrap(this.hyaw - q.yaw)) * 0.3; if (q.down && q.err > most) { most = q.err; worst = q; } }
    this.needing = still && (most > (this.needing ? 0.07 : 0.17) || (swinging && !this.needing));
    N.pace = clamp(max((s.bug ? 3.5 : 1.55) * sqrt(0.9 / max(0.1, l)) ** 0.7 * (0.75 + 0.5 * this.how.bounce), abs(this.yh.v) / 0.95), 0.9, s.quick); N.want = this.moving ? max(f, swinging ? 0.8 : 0) : this.needing || swinging ? N.pace : 0;
    if (this.freq >= 0.05 || N.want === 0 || swinging) return N;
    if (this.moving) { let low = Infinity; for (const q of this.legs) { this._aim(q, 0); const d = ((q.x - this.hx) * this.vx + (q.z - this.hz) * this.vz) / max(this.go, 1e-3) - (q.side * this.vr > 0 ? 0.1 * l * this.side : 0) + (q.i === this.lead ? 0.01 * l : 0); if (d < low) { low = d; worst = q; } } }
    if (worst) { this.ph = this.duty - worst.now; this.lead = worst.i; for (const q of this.legs) q.arm = true; } this.freq = N.want; if (stood && this.moving) this.dip.v -= 0.35 * sqrt(l) * this.m.bob;       // it gathers itself
    return N;
  }

  /** Down again: the lowest foot takes the weight and the knees take the blow. */
  _touch(was, f, pace, floor) {
    const s = this.size, v = was ? 0 : max(0, -this.vy), hard = clamp(v / 9); this.dip.v -= min(v, 14) * 0.62 * (0.7 + 0.6 * this.how.weight); let low = this.legs[0]; for (const q of this.legs) if (q.y < low.y - 1e-3) low = q; this.ph = frac(-low.now);
    for (const q of this.legs) {
      const y = floor ? floor(q.x, q.z, this.y) : this.y, up = q.y - y; if (q !== low && !(up < 0.15 * s.l && !this.moving) && !(up < 0.2 * s.l && s.n > 2)) { this._lift(q, this.moving ? 1 - frac(this.ph + q.now) : 0.2, 0.3); continue; }
      q.y = y; if (was) { q.down = true; q.u = 1; } else this._land(q, hard);
    }
    this.freq = max(this.freq, this.moving ? f : pace);
  }

  /** One foot that steps: it stands, rolls from the heel to the toes, swings, and comes down where the hip will want it. */
  _foot(q, dt, far, floor) {
    const s = this.size, l = s.l, R = this.run, way = this.way, duty = this.duty, fq = this.freq, moving = this.moving, ph = frac(this.ph + q.now); let want = 0, pitch = 0;
    const off = moving ? lerp(0.8, 0.95, R) * max(0, way) - 0.22 * max(0, -way) : 0.3, toe = (moving ? lerp(-0.32, 0.02, R) * max(0, way) + 0.4 * max(0, -way) : 0.05) * (1 - 0.5 * this.how.tired);       // how far it has rolled as it leaves, and as it lands
    if (q.down) {
      if (ph < duty) q.arm = true; const x = q.x - q.hip.x, z = q.z - q.hip.z, r = len(x, z), behind = smooth((-2 * (x * this.sy - z * this.cy)) / (r || 1)), leaving = !moving || x * this.vx + z * this.vz < 0;
      const up = q.arm && ph >= duty && ph < (1 + duty) / 2 && (moving || (this.needing && q.err > 0.06)), tight = (leaving && r > s.L * (s.bug ? 0.95 : 0.52 + 0.11 * behind)) || abs(wrap(q.yaw - this.yh.x)) > (s.twist ? 1.05 : 1.5);
      if (up || (tight && (moving || this.needing) && (R > 0 || r > s.L * 0.72 || this.legs.some((o) => o !== q && o.down)))) this._lift(q, max(1 - ph, (1 - duty) * 0.6), 1);       // its turn, or the leg is too short to wait for it
      else { const e = ph / duty; if (moving && e < 1) { want = smooth(min(e / 0.22, (1 - e) / 0.2)); pitch = e < 0.16 ? toe * (1 - e / 0.16) : off * smooth((e - lerp(0.6, 0.5, R)) / lerp(0.4, 0.5, R)) ** lerp(1.5, 1, R) * (off > 0 ? 1 : 0.5); } else want = this.needing && q.arm && e < 1 && q.err > 0.06 ? smooth((1 - e) * 4) : 1; }
    }
    if (!q.down) {
      q.u = min(1, q.u + (dt * fq) / q.span); const u = q.u, first = !q.set; this._aim(q, ((1 - u) * q.span) / max(fq, 0.4)); if (first && s.n === 2 && this.side > 0.5) q.over = (q.side * this.vr < 0 ? -1 : 1) * 0.1 * l * this.side;
      // it aims better and better, and in the last quarter it has made up its mind
      const k = first ? 1 : this.k4 * (1 - smooth((u - 0.7) / 0.22)); q.tx += (this.hx - q.tx) * k; q.tz += (this.hz - q.tz) * k; q.tyaw = first ? q.fyaw + wrap(this.hyaw - q.fyaw) : q.tyaw + wrap(this.hyaw - q.tyaw) * k; q.set = true;
      if (!floor || far) { if (!floor) q.ty = this.y; else if (first || u >= 1) q.ty = floor(q.tx, q.tz, this.y); q.ts = q.ex = q.ez = 0; } else if (first || u < 0.72) this._fit(q, q.tx, q.tz, q.tyaw, floor);
      const m = 0.35 * R, e = u * (m + u * (3 - 2 * m + u * (m - 2))), w = u + 0.45 * u * (1 - u), rise = q.ty - q.fy, up = rise > 0 ? smooth(u / 0.62) : smooth((u - 0.3) / 0.7), step = min(0.2, len(q.tx - q.fx, q.tz - q.fz) / l);
      let h = sin(PI * w) ** 1.35 * l * this.m.lift * q.high * lerp(moving ? 0.055 + 0.05 * min(1, this.go / sqrt(G * l)) : 0.03 + 0.35 * step, 0.4, R) * (1 - 0.3 * this.side); if (abs(rise) > 0.04 * l) h += sin(PI * min(1, w * 1.15)) * 0.045 * l; if (rise > 0) h *= max(0.35, 1 - (rise / l) * 2.2);
      const gx = q.tx + q.ex, gz = q.tz + q.ez, ov = sin(PI * u) * q.over; q.x = lerp(q.fx, gx, e) + this.sy * ov; q.z = lerp(q.fz, gz, e) - this.cy * ov; q.y = q.fy + rise * up + max(0, h); q.yaw = q.fyaw + (q.tyaw - q.fyaw) * smooth(u * 1.1); q.slope = lerp(q.slope, q.ts, this.k4);
      const over = q.y - (q.hip.y - 0.44 * s.L - s.rest); if (over > 0 && !s.bug) q.y -= over * 0.85 * (1 - smooth((u - 0.6) / 0.3));                    // never so high that the leg folds up on itself
      const high = moving ? lerp(0.75, 1.25, R) * max(0.25, way) : 0.35; pitch = u < 0.25 ? lerp(max(off, q.fp), high, u * 4) : lerp(high, toe, smooth((u - 0.25) / 0.6));
      if (u >= 1) { q.x = gx; q.z = gz; q.y = q.ty; q.slope = q.ts; q.now -= frac(ph + 0.5) - 0.5; q.arm = false; this._land(q, clamp(0.12 + 0.35 * R + 0.1 * this.go)); }     // one that comes down late still stands its full time
    }
    q.p += (pitch - q.p) * this.half(0.012 + 0.02 / max(1, fq * 1.6)); const most = dt * 9 * max(1, fq); q.load += clamp((q.down ? want : 0) - q.load, -most, most);
  }

  /** A foot in the air or on the ice goes along with the body. */
  _hang(q, on, floor) {
    const k = this.k4, k6 = this.k6; q.ox -= q.ox * k6; q.oy -= q.oy * k6; q.oz -= q.oz * k6; this._float(q, floor); q.x = this.hx + q.ox; q.y = this.hy + q.oy; q.z = this.hz + q.oz;
    q.yaw += wrap(this.yh.x - q.yaw) * k; q.p += (this.hp - q.p) * k; q.slope -= q.slope * k; q.load += ((on ? 1 : 0) - q.load) * this.k3;
  }

  /** A foot in the air: one knee up and the other leg behind on the way up, both reaching for the ground on the way down. */
  _float(q, floor) {
    const s = this.size, c = cos(this.yh.x), n = sin(this.yh.x), lead = q.i === this.lead || (s.n > 2 && q.row === 1), run = min(1, this.go / (2.5 * sqrt(s.l))), fly = this.wings.length ? this.fold < 0.5 : false, falling = smooth((0.4 - this.vy) / 4);
    let f = lead ? lerp(0.12, 0.42, run) : lerp(-0.1, -0.5, run), u = lead ? lerp(0.24, 0.36, run) : lerp(0.14, 0.2, run), p = lead ? 0.35 : 0.8;
    if (this.glide !== null) { f = this.glide + (lead ? 0.2 : -0.2); u = 0; p = 0.1; }
    else { f = lerp(f, lead ? 0.1 + 0.2 * run : -0.02 - 0.16 * run, falling); u = lerp(u, lead ? 0.02 : 0.07 + 0.1 * run, falling); p = lerp(p, lead ? 0.25 : 0.5, falling); if (fly) { f = -0.35; u = 0.42; p = 0.9; } if (s.bug) { f = 0; u = fly ? 0.5 : 0.1; } const k = this.tuck; f = lerp(f, lead ? 0.32 : 0.2, k); u = lerp(u, lead ? 0.5 : 0.42, k); }
    const w = q.side * s.half * (s.bug && fly ? 0.75 : 1.05), a = q.at + q.fan + f * s.L * (s.bug ? 0.2 : 1); this.hx = this.x + this.px.x + c * w + n * a; this.hz = this.z + this.pz.x + n * w - c * a; this.hy = (this.glide !== null && floor ? floor(this.hx, this.hz, this.y) : this.y) + u * s.L; this.hp = p;
  }
  /** A foot of somebody who lies on the floor or is getting up from it. */
  _loose(q) {
    const F = this.fallen, s = this.size, c = cos(this.yh.x), n = sin(this.yh.x), lie = F.lie, w = q.side * s.half * 1.15, h = this.gird[q.row && s.four ? 1 : 0], a = -F.f * (F.f > 0 ? 0.95 * s.L + 1.8 * s.ball : (0.86 - 0.05 * q.side) * s.L), r = -F.r * s.L * 0.85 + w;
    const X = lerp(this.x + c * w + n * (q.at + q.fan), h.x + c * r + n * (a + q.at * 0.2), lie), Z = lerp(this.z + n * w - c * (q.at + q.fan), h.z + n * r - c * (a + q.at * 0.2), lie), k = lie > 0.25 || F.up > 0 ? this.k6 : 0; q.x += (X - q.x) * k; q.z += (Z - q.z) * k; const y = F.floor; q.y += (y + (F.up > 0 && F.up < 0.5 ? sin(F.up * TAU) * 0.08 * s.L : 0) - q.y) * this.k3;
    q.p += (lie * (F.f > 0 ? 2.5 * F.f : 1.1 * F.f) - q.p) * this.k6; q.yaw += wrap(this.yh.x + q.side * 0.15 - q.yaw) * k; q.down = true; q.load = 1 - lie; q.slope *= 1 - this.k6; q.arm = false;
  }

  /** Everything above the feet, from where the feet are. */
  _pose(dt, now, floor) {
    this.t += dt; const far = !!now.far, F = this._fallen(dt, now, floor);
    const seat = now.sit ?? null; if (seat !== null) this.seat = seat;                         // it sits once its feet are where they belong
    this.sat = smooth(pull(this.sit, seat !== null && !(this.needing && this.sit.x < 0.05) ? 1 : 0, this.kSlow));
    this._lean(dt, now, far, floor); this._hips(now, F); this._trunk(F); this._head(dt, now, far, F); this._legs(far, F);
    if (this.arms.length) this._arms(dt, now, far, F); if (this.wings.length) this._wings(dt); if (this.tail.length) this._tail(); this.seen = true;
  }

  /** Falling, lying, getting up: how far over it is, and how deep it squats on the way up. */
  _fallen(dt, now, floor) {
    const s = this.size;
    if (now.fall && !this.fallen) {
      const n = len(now.fall.x, now.fall.z) || 1, c = cos(this.yh.x), q = sin(this.yh.x), dx = now.fall.x / n, dz = now.fall.z / n;
      this.fallen = { f: dx * q - dz * c, r: dx * c + dz * q, a: 0.06, v: 0.9, up: 0, lie: 0, squat: 0, e: 0, floor: this.y };
    }
    const F = this.fallen; if (!F) return null;
    F.floor = floor ? floor(this.hips.x, this.hips.z, this.y) : this.y;
    if (now.fall && F.up < 0.2) {                          // it tips like a stick, with one small bounce
      F.up = 0; F.v += (G / (0.75 * s.hip + 0.35 * s.trunk)) * sin(F.a + 0.05) * dt; F.a += F.v * dt;
      if (F.a > PI / 2) { F.a = PI / 2; if (F.v > 1.2) { this.dip.v += min(0.5, F.v * 0.12); this.pd.v += F.v * 0.8; } F.v = F.v > 1.2 ? -F.v * 0.16 : 0; }
    } else F.up = min(1, F.up + (dt * this.m.quick) / 1.5);
    F.e = F.a / (PI / 2); F.lie = smooth(F.e) * (1 - smooth(F.up / 0.55)); F.squat = smooth(F.up / 0.45) * (1 - smooth((F.up - 0.5) / 0.5));
    if (F.up < 1) return F; this.fallen = null; for (const q of this.legs) { q.down = true; q.arm = false; } return null;
  }

  /** Which way the trunk leans and how low it goes: into speed, into a start, back from a stop, into a turn, towards what it reaches for. */
  _lean(dt, now, far, floor) {
    const s = this.size, m = this.m, R = this.run, go = this.go, H = this.how, on = this.on, c = cos(this.yc.x), n = sin(this.yc.x), root = sqrt(G * s.l), k = this.k4;
    // too far for the arm: lean, bend the knees, turn that shoulder. It feels its way there and back
    let busy = false, turn = 0; const wish = this.wish;
    if (!far && now.reach && this.seen) for (const a of this.arms) {
      const p = now.reach[a.side > 0 ? 1 : 0]; if (!p || p.hold) continue; const dx = p.x - a.shoulder.x, dy = p.y - a.shoulder.y, dz = p.z - a.shoulder.z, miss = len3(dx, dy, dz) - s.arm * 0.94, f = dx * n - dz * c, r = dx * c + dz * n, h = len(f, r) || 1; busy = true;
      wish.f += (clamp(wish.f + (miss / s.trunk) * 0.35 * (f / h), -0.4, 1.1) - wish.f) * k; wish.r += (clamp(wish.r + (miss / s.trunk) * 0.35 * (r / h), -0.6, 0.6) - wish.r) * k;
      wish.low += (clamp(wish.low + (dy < -0.3 * s.arm ? miss * 0.5 : -0.02 * s.T), 0, 0.62 * s.L) - wish.low) * k; turn -= a.side * 0.35 * clamp(miss / (0.3 * s.arm) + 1) * clamp(f / s.arm);
    }
    this.turnTo += (turn - this.turnTo) * this.k6; if (!busy) { const k2 = 1 - this.k12; wish.f *= k2; wish.r *= k2; wish.low *= k2; }
    const crouch = now.crouch ?? 0, heavy = now.carry ? now.carry.heavy ?? 0.3 : 0; this.carry += ((now.carry ? 1 : 0) - this.carry) * this.k12; pull(this.low, crouch * 0.42 * s.L + wish.low + heavy * 0.05 * s.L, this.kSoft);
    const steep = (0.075 + 0.02 * R) * (s.rise > 1 ? 1 : 0.35), lx = (this.vx * steep + (this.vx - this.sx) * 0.34) / root, lz = (this.vz * steep + (this.vz - this.sz) * 0.34) / root;
    const inward = go > 1e-3 ? (clamp((this.wv * go) / G, -0.75, 0.75) * (s.four ? 0.35 : 0.55)) / go : 0, ix = lx - this.vz * inward, iz = lz + this.vx * inward; let f = clamp(ix * n - iz * c, -0.5, 0.75), r = clamp(ix * c + iz * n, -0.6, 0.6);
    if (on && !this.fallen && floor && s.n === 2) f += clamp((this.legs[0].slope + this.legs[1].slope) / 2, -0.5, 0.5) * 0.35;
    f += m.droop * 0.7 + wish.f + crouch * 0.45 - heavy * 0.13 * this.carry + clamp(-this.dip.x / (0.3 * s.L)) * 0.35 + (on ? 0 : clamp(-this.vy * 0.02, -0.12, 0.25));
    const B = now.bend; this.swing = B?.turn ?? 0; pull(this.la, f + (B?.f ?? 0), this.kLean); pull(this.lb, r + wish.r + (B?.r ?? 0), this.kLean); pull(this.dip, 0, this.kDip); if (this.dip.x < -0.62 * s.L) { this.dip.x = -0.62 * s.L; this.dip.v = max(0, this.dip.v); }
    this.breath = frac(this.breath + dt * (0.24 + 0.1 * H.timid + 0.05 * H.tired + 0.55 * this.effort)); this.puff = sin(this.breath * TAU) * (0.012 + 0.022 * this.effort + 0.012 * H.tired);
    // idle: the weight goes from one leg to the other now and then
    if (!this.moving && !this.needing && on && !this.fallen && s.n === 2) { this.shiftAt -= dt; if (this.shiftAt < 0) { this.shiftTo = -this.shiftTo; this.shiftAt = 3 + this.roll() * 6; } this.shift += (this.shiftTo * (1 - this.sat) - this.shift) * this.half(0.35); } else this.shift -= this.shift * this.k12;
  }

  /** Each pair of legs carries its end of the trunk: how high, how far over the foot that stands, and which way it tips. */
  _hips(now, F) {
    const s = this.size, m = this.m, l = s.l, L = s.L, R = this.run, on = this.on, bug = s.bug, yh = this.yh.x, ch = cos(yh), sh = sin(yh), base = this.y + this.lift.x, top = s.hip - ((0.07 - 0.05 * this.how.bounce) * R + m.knees) * L - this.low.x, sat = this.sat;
    for (const g of this.gird) {
      const cx = this.x + this.px.x + sh * g.k * s.trunk * 0.5, cz = this.z + this.pz.x - ch * g.k * s.trunk * 0.5; let sup = 0, w = 0, open = 0, diff = 0;
      for (const q of this.legs) { if (s.four && (q.row ? 1 : -1) !== g.k) continue; const dx = q.x - cx, dz = q.z - cz; sup += (dx * ch + dz * sh) * q.load; w += q.load; open += q.side * (dx * sh - dz * ch); diff += q.side * q.load; }
      g.open += (open / l - g.open) * this.k2; g.diff += (diff - g.diff) * this.k2; g.sup += ((w > 0.05 ? sup / w : 0) - g.sup) * this.k4;
      const sway = pull(g.sway, on && s.n < 6 ? (g.sup * 0.42 * (1 - 0.7 * R) + this.shift * s.half * 0.55) * m.sway : 0, this.kSoft); g.x = cx + ch * sway; g.z = cz + sh * sway;
    }
    // the hips turn with the step, the side whose foot is in the air drops, and the trunk above does the opposite
    const g0 = this.gird[0], la = this.la.x, lb = this.lb.x, up = s.rise > 1; this.osc = g0.open * 0.24 * (1 - 0.35 * R); this.list = (-0.075 * g0.diff * (1 - 0.5 * R) + 0.09 * this.shift) * m.list * (s.four ? 0.5 : 1);
    let a = la * (up ? 0.42 : 1) + 0.05 - sat * 0.12, b = lb * 0.5 + this.list; if (F) { a = lerp(a + F.squat * 0.55, (F.f * PI) / 2, F.lie); b = lerp(b, (F.r * PI) / 2, F.lie); }
    const fly = (this.flying = this.wings.length && !on ? 1 - this.fold : 0); this.bank = fly * clamp((this.wv * this.go) / G, -0.9, 0.9) * 0.8; this.nosing = fly * clamp(0.35 - this.go / (6 * sqrt(s.T)), -0.35, 0.4);
    if (!s.four) { lean(this.hips.q, yh - this.osc, a - this.nosing, b + this.bank); if (!bug) for (const q of this.legs) { out(V, O, this.hips.q, q.side * s.hw, 0, 0); q.jx = V.x; q.jy = V.y; q.jz = V.z; } }
    this.gal = s.four && this.kind === 2 ? sin(TAU * (this.ph + 0.18)) * 0.16 * R : 0;
    for (const g of this.gird) {
      let lim = Infinity, hard = Infinity;
      if (!bug && on && !F) for (const q of this.legs) {
        if (s.four && (q.row ? 1 : -1) !== g.k) continue;
        // how high the hips may be for this leg to reach the ground. It counts while the foot is down and already when it is about to land, or the leg would come up short
        const grip = q.down ? 1 : q.u < 0.12 ? 1 - q.u / 0.12 : smooth((q.u - 0.55) / 0.35); if (grip <= 0) continue;
        const fx = sin(q.yaw), fz = -cos(q.yaw), dx = g.x + q.jx - q.x, dz = g.z + q.jz - q.z, back = clamp((dx * fx + dz * fz + 0.4 * abs(dx * fz - dz * fx) - (s.flat ? 0 : s.rest * 0.5)) / (0.45 * L)); this._ankle(q, s.rock + (q.p < 0 && s.flat ? q.p : (s.flat ? 1 : 0.35) * smooth(back)), fx, fz);
        const hx = q.ankle.x - q.x - dx, hz = q.ankle.z - q.z - dz, hh = hx * hx + hz * hz, d = L * 0.988, D = L * 0.992, y0 = q.ankle.y - q.jy;
        lim = min(lim, y0 + sqrt(max(0.3 * d * d, d * d - hh)) + (1 - grip) * 0.35 * L); if (q.down) hard = min(hard, y0 + sqrt(max(0.3 * D * D, D * D - hh)));
      }
      // running it is lowest over the foot and flies between; walking it vaults over the foot, which the length of the leg does by itself
      const mid = this.ph + this.legs[s.four && g.k > 0 ? 2 : 0].now - this.duty / 2, gallop = this.kind === 2; let h = base + top;
      if (this.moving && !bug) h += l * m.bob * (-cos(TAU * 2 * mid) * R * (gallop ? 0.018 : 0.045) + (gallop ? cos(TAU * (mid - 0.1)) * 0.05 : 0)) + g.k * this.gal * 0.3 * s.trunk;
      h = min(h, lim); if (bug) { let y = 0; for (const q of this.legs) y += q.down ? q.y : q.fy; h = lerp(h, y / s.n + top + (this.moving ? sin(TAU * 2 * this.ph) * 0.03 * s.T : 0), 0.7); }
      const to = h - base; g.h += (to - g.h) * this.half(!on ? 0.05 : to < g.h ? 0.016 : 0.034);          // down at once, up gently: the leg that held it down has just let go
      g.y = min(base + g.h + this.dip.x, hard);
      if (sat > 0.001) { const y = this.y + this.seat + s.girth * 0.55 + s.ah * 0.3; g.y = lerp(g.y, y, sat); }
      if (F) { const k = smooth(F.e * 1.2) * (1 - smooth((F.up - 0.08) / 0.5)), away = F.lie * 0.42 * s.hip; g.y = lerp(lerp(g.y, F.floor + s.rest + 0.42 * L, F.squat), F.floor + s.girth * 0.95, k); g.x += (sh * F.f + ch * F.r) * away; g.z += (sh * F.r - ch * F.f) * away; }
    }
  }

  _trunk(F) {
    const s = this.size, m = this.m, R = this.run, [g0, g1] = this.gird, la = this.la.x, lb = this.lb.x, yh = this.yh.x, lie = F?.lie ?? 0, tf = F ? (F.f * PI) / 2 : 0, tr = F ? (F.r * PI) / 2 : 0, H = this.hips, C = this.chest, B = this.belly;
    if (s.four) {                                          // hips and shoulders each ride on their own legs, and the spine joins them
      const p = asin(clamp((g1.y - g0.y) / s.trunk, -0.8, 0.8)), roll = tr || (F ? 1.4 : 0), gal = this.gal, my = lerp(yh, this.yc.x, 0.5), cp = cos(p) * s.trunk * 0.5, sp = sin(p) * s.trunk * 0.5;
      B.x = (g0.x + g1.x) / 2; B.y = (g0.y + g1.y) / 2; B.z = (g0.z + g1.z) / 2; H.x = B.x - sin(my) * cp; H.z = B.z + cos(my) * cp; H.y = B.y - sp; C.x = B.x + sin(my) * cp; C.z = B.z - cos(my) * cp; C.y = B.y + sp;
      const nose = (this.nose = -asin(clamp((2 * sp) / s.trunk, -0.9, 0.9))); lean(H.q, yh, lerp(nose - gal, tf * 0.1, lie), lerp(lb * 0.6 + this.list, roll, lie)); lean(C.q, this.yc.x, lerp(nose + gal * 0.6, tf * 0.1, lie), lerp(lb * 0.6 - 0.05 * g1.diff * m.list, roll, lie)); lean(B.q, my, nose, lerp(lb * 0.6, roll, lie)); return;
    }
    const osc = this.osc, hy = yh - osc, sat = this.sat; let a = la + this.puff * 0.6 + sin(PI * sat) * 0.5 + sat * 0.06, b = lb - this.list * 1.15; const y = hy + clamp(this.yc.x + g0.open * -0.26 * (0.6 + 0.4 * R) + this.turnTo + this.swing - hy, -1.3, 1.3);
    if (F) { const late = F.f < 0 ? smooth((lie - 0.2) / 0.8) : lie; a = lerp(a + F.squat * 0.95, tf * 0.98, late); b = lerp(b, tr, late); } a -= this.nosing; b += this.bank;       // falling backwards it sits down first
    const mid = s.mid * cos(s.rise); H.x = g0.x - sin(hy) * mid; H.y = (F ? max(g0.y, F.floor + s.girth * 0.7) : g0.y) - s.mid * sin(s.rise); H.z = g0.z + cos(hy) * mid;          // a bird's legs stand under the middle of it
    if (this.flying) H.y -= cos(this.flow) * 0.05 * s.wing * this.flying * this.flapping;
    let ha = la * (s.rise > 1 ? 0.42 : 1) + 0.05 - sat * 0.12 - this.nosing, hb = lb * 0.5 + this.list + this.bank; if (F) { ha = lerp(ha + F.squat * 0.55, tf, lie); hb = lerp(hb, tr, lie); }
    lean(B.q, (hy + y) / 2, (ha + a) / 2, (hb + b) / 2); lean(C.q, y, a, b); const up = sin(s.rise), fw = -cos(s.rise), k = s.trunk; out(B, H, H.q, 0, up * k * 0.4, fw * k * 0.4); out(C, B, C.q, 0, up * k * 0.6, fw * k * 0.6); this.nose = a; this.leanB = b; this.chestY = y;
  }

  /** The head goes first in a turn, looks where it is told, and stays level while the rest leans. Eyes go before the head. */
  _head(dt, now, far, F) {
    const s = this.size, m = this.m, H = this.how, L = now.look, la = this.la.x, lie = F?.lie ?? 0, yc = this.yc.x, nk = this.neck, hd = this.head;
    if (far && s.rise > 1) { const C = this.chest; nk.x = C.x; nk.y = C.y; nk.z = C.z; nk.q = C.q; hd.q = C.q; out(hd, nk, C.q, 0, s.neck + s.head * 0.5, 0); return; } if (hd.q === this.chest.q) { hd.q = part().q; nk.q = part().q; }
    let yaw = this.f, pit = 0.1 * la + m.droop * 0.9;
    if (L && this.seen) { const dx = L.x - hd.x, dy = L.y - hd.y, dz = L.z - hd.z; yaw += wrap(atan2(dx, -dz) - yaw); pit = -atan2(dy, max(0.05, len(dx, dz))); }
    else if (!far) {
      this.glance -= dt; if (this.glance < 0) { const r = this.roll, k = 0.6 + 0.8 * H.timid, ahead = r() < 0.45; this.glance = (0.7 + r() * 3.5) / (1 + 1.5 * H.timid); this.gx = ahead ? 0 : (r() * 2 - 1) * k; this.gy = ahead ? 0 : (r() * 2 - 1.2) * 0.35 * k; }       // a look about, by the dice
      if (!this.moving) yaw += this.gx * 0.6; pit += this.gy * 0.4; yaw += clamp(this.yh.v * 0.05, -0.35, 0.35);
    }
    pull(this.yd, yc + clamp(yaw - yc, -1.25, 1.25) * (L ? 0.86 : 1), this.kHead); pull(this.pd, clamp(pit, -0.75, 0.8) * (L ? 0.8 : 1) + min(0.22, abs(this.yd.v) * 0.022), this.kHead); pull(this.hb, this.lb.x * 0.3 - clamp(this.yd.v * 0.012, -0.12, 0.12), this.kHead);
    const y = clamp(this.yd.x, yc - 1.35, yc + 1.35), a = F ? lerp(this.pd.x, F.f * 1.25, lie) : this.pd.x, b = F ? lerp(this.hb.x, F.r * 1.3, lie) : this.hb.x; nk.x = this.chest.x; nk.y = this.chest.y; nk.z = this.chest.z; lean(hd.q, y, a, b);
    if (s.rise > 1) { lean(nk.q, (this.chestY + y) / 2, lerp((this.nose + a) / 2, this.nose, lie), (this.leanB + b) / 2); out(hd, nk, nk.q, 0, s.neck, 0); out(hd, hd, hd.q, 0, s.head * 0.5, -s.head * 0.06); }
    else { const nod = s.nod * (1 - lie) - this.nose * 0.3 - (this.moving ? 0.05 * cos(TAU * (this.kind === 2 ? 1 : 2) * this.ph) * m.bob : 0) - (s.four ? 0.25 * this.run : 0) - m.droop; lean(nk.q, lerp(yc, y, 0.5), 0, 0); out(hd, nk, nk.q, 0, sin(nod) * s.neck, -cos(nod) * s.neck); if (s.bug) out(hd, hd, hd.q, 0, 0, -s.head * 0.5); }
    const ex = L ? clamp(yaw - this.yd.x, -0.6, 0.6) : this.gx * 0.5, ey = L ? clamp(this.pd.x - pit, -0.45, 0.45) : this.gy * 0.4, e = this.eyes, k = this.half(0.012);
    if (abs(ex - e.x) > 0.45 && this.blink > 0.25 && this.roll() < dt * 8) this.blink = 0; e.x += (ex - e.x) * k; e.y += (ey - e.y) * k;                    // a big jump of the eyes often comes with a blink
    this.blink -= dt; if (this.blink < -0.15) this.blink = 1.6 + this.roll() * 4.5; e.open = (this.blink < 0 ? smooth(abs(this.blink + 0.075) / 0.07) : 1) * (1 - 0.45 * H.tired);
  }

  _legs(far, F) {
    const s = this.size, fr = out(V, O, this.hips.q, 0, 0, -1), hx = fr.x, hy = fr.y, hz = fr.z, c = cos(this.yh.x), n = sin(this.yh.x);
    for (const q of this.legs) {
      const g = s.four && q.row ? this.chest : this.hips; out(q.hip, g, g.q, q.side * s.hw, s.mid * sin(s.rise), s.bug ? -q.at * 0.8 : -s.mid * cos(s.rise)); if (s.four) { const o = this.gird[q.row]; q.jx = q.hip.x - o.x; q.jy = q.hip.y - o.y; q.jz = q.hip.z - o.z; }
      const fx = sin(q.yaw), fz = -cos(q.yaw), L = s.L * 0.9935, d0 = this._ankle(q, q.p + s.rock, fx, fz);
      if (q.down && !s.bug && !F && d0 > L) {              // the leg is too short for a flat foot: the heel comes up as far as it must
        const was = q.p + s.rock; let lo = max(was, 0), hi = s.flat ? 1.2 : 1.95, p = hi; if (this._ankle(q, hi, fx, fz) > d0) hi = p = was; else for (let i = 0; i < 9; i++) { p = (lo + hi) / 2; if (this._ankle(q, p, fx, fz) > L) lo = p; else hi = p; } this._ankle(q, hi, fx, fz); q.p = hi - s.rock;
      }
      let px, py, pz; if (s.bug) { px = c * q.side * 0.5; py = 1; pz = n * q.side * 0.5; } else { const w = q.side * (0.12 + 0.25 * this.how.swagger + (F ? F.lie : 0)); px = (hx + fx + c * w) * q.bend; py = (F ? max(hy, hy * (1 - F.lie)) : hy) * q.bend; pz = (hz + fz + n * w) * q.bend; }
      bend(q.hip, q.ankle, s.l1, s.l2, px, py, pz, q.knee, q.down ? 1e-4 : s.L * 0.4, q.down || s.bug ? 0 : this.on ? smooth(q.u / 0.15) * (1 - smooth((q.u - 0.75) / 0.25)) : 1);
      if (F) for (let i = 0; i < 4 && q.knee.y < F.floor + 0.035 * s.T; i++) { const k = ((F.floor + 0.035 * s.T - q.knee.y) / s.L) * 14; px += c * q.side * k; py += 0.6 * k; pz += n * q.side * k; bend(q.hip, q.ankle, s.l1, s.l2, px, py, pz, q.knee); }     // on its knees, not through the floor
      if (!far) { along(q.thigh, q.hip, q.knee, px, py, pz); along(q.shin, q.knee, q.ankle, px, py, pz); } q.foot.x = q.ankle.x; q.foot.y = q.ankle.y; q.foot.z = q.ankle.z; lean(q.foot.q, q.yaw, q.e, 0); out(q.toe, q.ankle, q.foot.q, 0, -s.ah, -s.ball);
    }
  }

  /** Puts the ankle over a foot that has rolled by p, from the heel to the toes. Says how far that is from the hip. */
  _ankle(q, p, fx, fz) {
    const s = this.size, toe = p > 0, b = toe ? (s.flat ? s.ball : 0) : -s.heel, back = toe ? -s.ball : s.heel, ce = cos(p), se = sin(p), f = b + back * ce + s.ah * se, u = -back * se + s.ah * ce, cs = cos(q.slope), ss = sin(q.slope), F = f * cs - u * ss;
    q.ankle.x = q.x + fx * F; q.ankle.z = q.z + fz * F; q.ankle.y = q.y + f * ss + u * cs; q.e = p - q.slope; return len3(q.ankle.x - q.hip.x, q.ankle.y - q.hip.y, q.ankle.z - q.hip.z);
  }

  /** Arms swing against the legs and hang after them; hands go where they are wanted. Both ways end in the same two bones. */
  _arms(dt, now, far, F) {
    const s = this.size, m = this.m, H = this.how, T = s.T, R = this.run, open = this.gird[0].open, ch = this.chest, on = this.on, carry = far ? null : now.carry, c = cos(this.yc.x), n = sin(this.yc.x), lie = F?.lie ?? 0, sat = this.sat, tw = this.armQ;
    const amp = clamp(this.go / (0.5 * sqrt(G * s.l))), root = clamp(asin(clamp((s.girth * 1.05 + 0.02 * T - s.sw) / s.arm, 0, 0.7)) + 0.1, 0.08, 0.8), land = clamp(this.dip.v * 0.12, -0.5, 0.5), up = on ? 0 : clamp(0.35 - this.vy * 0.05, 0.1, 0.9), lag = ((this.vx - this.sx) * n - (this.vz - this.sz) * c) * 0.1;
    if (!far) tune(this.kArm, max(9, 2.4 * TAU * this.freq), 0.5 + 0.15 * H.tired - 0.1 * H.bounce, dt); lean(tw, this.yc.x + clamp(wrap(this.yh.x - this.yc.x), -0.5, 0.5) * 0.3 - open * 0.2, this.la.x * 0.55 * (1 - lie), this.lb.x * 0.6 * (1 - lie));
    if (carry) {                                           // what it carries hangs between the chest and the hips, and follows a little late
      const h = this.held, hi = smooth(carry.up ?? 0), wide = (this.wide = carry.wide ?? 0.3 * T); out(V, ch, tw, 0, lerp(-0.62 * s.trunk, s.neck + s.head + wide * 0.35 + 0.02 * T, hi), -lerp(s.girth + wide * 0.42 + 0.05 * T, 0.02 * T, hi));
      h.x = V.x; h.z = V.z; h.y = this.held.set && abs(h.y - V.y) < 0.15 * T ? h.y + (V.y - h.y) * this.half(0.014) : V.y; h.set = true; lean(h.q, this.yc.x - open * 0.1, this.la.x * 0.3, this.lb.x * 0.4);
    } else this.held.set = false;
    for (const a of this.arms) {
      const sd = a.side, i = sd > 0 ? 1 : 0, el = a.elbow, h = a.hand, sh = a.shoulder; out(sh, ch, ch.q, sd * s.sw * (1 - 0.06 * H.timid), (0.025 * H.timid + 0.02 * up + 0.004 * sin(this.breath * TAU)) * T, 0);
      const swing = (-sd * open * lerp(0.62, 0.78, R) * m.arms - 0.12 * R) * amp, leap = 0.35 * sd * (this.lead ? 1 : -1) * min(1, this.go / 3) + 0.15;
      let A = (on ? swing - 0.06 - lag * 0.8 : leap) + m.droop * 0.4 + m.uneven * sd, E = lerp(0.2 + 0.18 * H.timid + (on ? 0.35 * max(0, swing) : 0.5), 1.45 + 0.25 * max(0, swing), R) * (1 - 0.35 * H.tired) + 0.5 * H.timid, W = root + m.wide * (1 + 0.6 * amp) + 0.1 * R + up * 0.85 - land * 0.8;
      if (!far) { A = pull(a.a, A, this.kArm); E = clamp(pull(a.e, E, this.kElbow), 0.04, 2.5); W = pull(a.g, W, this.kElbow); }
      const cg = cos(W), g2 = W * 0.35 - 0.3 * R - 0.25 * H.timid, c2 = cos(g2); out(el, sh, tw, sd * sin(W) * s.a1, -cg * cos(A) * s.a1, -cg * sin(A) * s.a1); out(h, el, tw, sd * sin(g2) * s.a2, -c2 * cos(A + E) * s.a2, -c2 * sin(A + E) * s.a2);
      if (far) { a.upper.x = sh.x; a.upper.y = sh.y; a.upper.z = sh.z; continue; }
      const w = this._hand(a, i, now, carry, F, sat);      // how much of this hand is wanted elsewhere, and a.tx, ty, tz where
      if (w > 0.002) {
        const arc = now.reach?.[i]?.hold ? 0 : w * (1 - w) * 0.55 * s.arm, ox = c * sd * 0.75 - n * 0.35, oz = n * sd * 0.75 + c * 0.35, px = lerp(-n * 0.8, ox, w), py = lerp(-0.5, -0.75, w), pz = lerp(c * 0.8, oz, w);
        h.x = lerp(h.x, a.tx, w) + (n + c * sd * 0.6) * arc; h.y = lerp(h.y, a.ty, w); h.z = lerp(h.z, a.tz, w) + (n * sd * 0.6 - c) * arc; bend(sh, h, s.a1, s.a2, px, py, pz, el);
      }
      along(a.upper, sh, el, n, 0.001, -c); along(a.fore, el, h, n, 0.35, -c); const k = 0.35 * (1 - w) * s.a2, hx = h.x, hy = h.y, hz = h.z; V.x = 2 * hx - el.x + n * k; V.y = 2 * hy - el.y - 0.3 * k; V.z = 2 * hz - el.z - c * k; along(h, h, V, n, 0.3, -c);
    }
  }
  /** Where a hand is wanted: the floor when it falls, what it carries, what it reaches for, a wave, its knee when it sits. */
  _hand(a, i, now, carry, F, sat) {
    const s = this.size, ch = this.chest, sh = a.shoulder, sd = a.side, c = cos(this.yc.x), n = sin(this.yc.x), p = now.reach?.[i]; let to = 0, x = 0, y = 0, z = 0;
    if (F) { const fwd = F.f > 0.3, o = (fwd ? 0.55 : 0.02) * s.arm, w = sd * (s.sw + (fwd ? 0.12 : 0.55) * s.arm); to = smooth(F.e * 1.8) * (1 - smooth((F.up - 0.35) / 0.3)); x = ch.x + c * w + n * o; z = ch.z + n * w - c * o; y = F.floor + 0.035 * s.T; }
    else if (carry) { to = 1; out(V, this.held, this.held.q, sd * this.wide * 0.48, -this.wide * 0.12, this.wide * 0.1); x = V.x; y = V.y; z = V.z; }
    else if (p) { if (typeof p.hold === 'function') p.hold(this); to = 1; x = p.x; y = p.y; z = p.z; }
    else if (now.wave && (now.wave === 'left' ? 0 : 1) === i) { to = 1; const o = sin(this.t * 13.5) * 0.26 * s.arm, w = sd * 0.42 * s.arm + o; x = sh.x + c * w + n * 0.22 * s.arm; z = sh.z + n * w - c * 0.22 * s.arm; y = sh.y + 0.62 * s.arm - abs(o) * 0.25; }
    else if (sat > 0.3) { const q = this.legs[i]; to = smooth((sat - 0.3) / 0.6) * 0.92; x = lerp(q.hip.x, q.knee.x, 0.72); z = lerp(q.hip.z, q.knee.z, 0.72); y = lerp(q.hip.y, q.knee.y, 0.72) + s.girth * 0.75; }
    const hold = p?.hold && !F && !carry; if (hold) { a.w.x += (1 - a.w.x) * this.half(0.025); a.w.v = 0; } else pull(a.w, to, this.kSoft); const w = clamp(a.w.x); if (to > 0) { const k = hold ? 1 : a.set ? lerp(0.3, this.k3, min(1, w * 2.5)) : 1; a.tx += (x - a.tx) * k; a.ty += (y - a.ty) * k; a.tz += (z - a.tz) * k; a.rx = a.tx - ch.x; a.ry = a.ty - ch.y; a.rz = a.tz - ch.z; a.set = true; }
    else if (a.set) { a.tx = ch.x + a.rx; a.ty = ch.y + a.ry; a.tz = ch.z + a.rz; if (w < 0.01) a.set = false; } return a.set ? w : 0;
  }

  /** Wings: they beat harder the more there is to lift, glide when it goes fast or down, and fold on the ground. A bird that flaps goes up on the beat down. */
  _wings(dt) {
    const s = this.size, on = this.on, ch = this.chest, c = cos(this.yc.x), n = sin(this.yc.x), W = s.wing; this.fold += ((on ? 1 : 0) - this.fold) * this.half(on ? 0.09 : 0.05); const f = this.fold;
    const work = on ? 0 : clamp(0.75 + this.vy * 0.25 - this.go / (9 * sqrt(s.T)) + 0.25 * len(this.vx - this.sx, this.vz - this.sz), s.bug ? 0.9 : 0.12, 1.25); this.flapping += (work - this.flapping) * this.k12; this.flow = (this.flow + dt * s.beat * (s.bug ? 4 : 1) * (0.7 + 0.4 * this.flapping) * TAU) % TAU;
    const A = this.flapping * 0.85, t1 = A * cos(this.flow) + 0.14, t2 = t1 + A * 0.75 * sin(this.flow) - 0.08, back = 0.12 + 0.35 * clamp(this.go / 12);
    const ax = lerp(cos(t1), 0.22, f), ay = lerp(sin(t1), -0.12, f), az = lerp(-0.12, 0.95, f), bx = lerp(cos(t2), -0.08, f), by = lerp(sin(t2), 0.06, f), bz = lerp(back, 0.98, f), la = (W * 0.45 * lerp(1, 0.55, f)) / len3(ax, ay, az), lb = (W * 0.55 * lerp(1, 0.5, f)) / len3(bx, by, bz);
    for (const w of this.wings) { out(w.root, ch, ch.q, w.side * s.girth * 0.75, s.girth * 0.35, s.trunk * 0.15); out(w.wrist, w.root, ch.q, w.side * ax * la, ay * la, az * la); out(w.tip, w.wrist, ch.q, w.side * bx * lb, by * lb, bz * lb); along(w.inner, w.root, w.wrist, n, 0, -c); along(w.outer, w.wrist, w.tip, n, 0, -c); }
  }
  /** A tail: each piece follows the one before it a little late. */
  _tail() {
    const s = this.size, seg = s.tail / this.tail.length, wag = sin(this.t * (this.moving ? 4 : 1.7)) * 0.1, kick = clamp(-this.dip.v * 0.08, -0.4, 0.4); let y = this.yh.x + PI, p = s.four ? 0.35 - 0.75 * this.run - 0.9 * this.how.timid + 0.5 * this.how.swagger : 0.1, from = this.hips;
    for (const t of this.tail) { y = pull(t.a, y + wag, this.kTail); p = pull(t.b, p + (s.four ? 0.16 : 0) + kick, this.kTail); const c = cos(p) * seg; t.x = from.x + sin(y) * c; t.y = from.y + sin(p) * seg; t.z = from.z - cos(y) * c; from = t; }
  }
}
