import test from 'node:test';
import assert from 'node:assert/strict';
import { Body, BIPED, BEAST, BIRD, BUG } from '../shelf/body.js';
import { limbs, view, taper, span, Pegs } from '../shelf/hang.js';

const far3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turned = (p, q, x, y, z) => { const a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x); return { x: p.x + x + q.w * a + q.y * c - q.z * b, y: p.y + y + q.w * b + q.z * a - q.x * c, z: p.z + z + q.w * c + q.x * b - q.y * a }; };
const ROUND = { ...BIPED, tall: 1.4, leg: 0.28, girth: 0.17, hips: 0.2, shoulders: 0.3, neck: 0, head: 0.24 }, CHILD = { ...BIPED, tall: 1, leg: 0.32, head: 0.36, neck: 0.01, arm: 0.26 };
/** Goes from a stand to v metres a second as games do, in a tenth of a second or so. */
const line = (v) => (t) => { const h = Math.abs(v) / 30; return t < h ? Math.sign(v) * 15 * t * t : v * (t - h / 2); };
const stairs = (x, z) => (-z < 1.5 ? 0 : Math.min(6, Math.floor((-z - 1.5) / 0.32) + 1) * 0.17), hill = (x, z) => Math.max(0, -z - 0.5) * 0.35;

/** Plays a body and measures it: how far a foot slides while it's down, how hard a joint is jerked, how far a bone is from its length. */
function film(go, { build = BIPED, how = {}, floor = null, secs = 3, fps = 60, each = () => {} } = {}) {
  const b = new Body(build, { seed: 3, ...how }), s = b.size, held = new Map(), out = { slide: 0, jerk: 0, fast: 0, who: '', bone: 0, steps: 0, b }; let was = null, speed = null;
  for (let i = 0; i < secs * fps; i++) {
    const t = i / fps, now = { x: 0, y: 0, z: 0, face: 0, ground: true, ...go(t, b) }; if (floor && now.ground) now.y = floor(now.x, now.z); b.step(1 / fps, now, floor); each(b, t, now); out.steps += b.landed.length;
    for (const q of b.legs) {
      const toes = q.p + (s.flat ? 0 : s.toes) > 0, at = turned(q.ankle, q.foot.q, 0, -s.ah, toes ? -s.ball : s.heel), h = held.get(q.i);       // it stands on the ball of the foot once the heel is up, and on the heel before the sole is down
      if (!q.down || !b.on || b.fallen || b.landed.includes(q)) held.delete(q.i); else if (h && h.toes === toes) out.slide = Math.max(out.slide, far3(h, at)); else held.set(q.i, { ...at, toes });
      out.bone = Math.max(out.bone, Math.abs(far3(q.hip, q.knee) - s.l1), Math.abs(far3(q.knee, q.ankle) - s.l2));
    }
    for (const a of b.arms) out.bone = Math.max(out.bone, Math.abs(far3(a.shoulder, a.elbow) - s.a1), Math.abs(far3(a.elbow, a.hand) - s.a2));
    const J = Object.entries({ hips: b.hips, chest: b.chest, head: b.head }).concat(b.legs.flatMap((q) => [[`knee${q.i}`, q.knee], [`ankle${q.i}`, q.ankle]]), b.arms.flatMap((a) => [[`elbow${a.side}`, a.elbow], [`hand${a.side}`, a.hand]])).map(([n, p]) => [n, p.x, p.y, p.z]);
    for (const j of J) assert.ok(Number.isFinite(j[1] + j[2] + j[3]), `${j[0]} got lost at ${t}`);
    const V = was && J.map((j, k) => [j[1] - was[k][1], j[2] - was[k][2], j[3] - was[k][3]]); if (V && speed) V.forEach((v, k) => { const d = Math.hypot(v[0] - speed[k][0], v[1] - speed[k][1], v[2] - speed[k][2]) / s.T; if (d > out.jerk) { out.jerk = d; out.who = `${J[k][0]} at ${t.toFixed(2)}`; } }); if (was) out.fast = Math.max(out.fast, Math.hypot(b.vx, b.vz) / s.T); was = J; speed = V;
  }
  return out;
}
const WAYS = {
  creeping: [(t) => ({ z: -line(0.35)(t) })], walking: [(t) => ({ z: -line(1.4)(t) })], jogging: [(t) => ({ z: -line(2.6)(t) })], running: [(t) => ({ z: -line(4.5)(t) })], sprinting: [(t) => ({ z: -line(8)(t) })],
  backwards: [(t) => ({ z: line(1.2)(t) })], sideways: [(t) => ({ x: line(1.3)(t) })], 'sideways fast': [(t) => ({ x: line(4)(t) })], 'at an angle': [(t) => ({ x: line(2)(t), z: -line(2)(t) })],
  'in a circle': [(t) => ({ x: Math.sin(t * 1.6) * 1.5, z: -Math.cos(t * 1.6) * 1.5, face: Math.PI / 2 + t * 1.6 })], 'round on the spot': [(t) => ({ face: t * 2.5 })], 'about face': [(t) => ({ face: t < 0.5 ? 0 : Math.PI })],
  'start and stop': [(t) => ({ z: t < 1 ? -line(4.5)(t) : -line(4.5)(1) - 4.5 * Math.min(t - 1, 0.11) * (1 - Math.min(t - 1, 0.11) / 0.22) })],
  uphill: [(t) => ({ z: -line(1.4)(t) }), { floor: hill }], downhill: [(t) => ({ z: -5 + line(1.3)(t), face: Math.PI }), { floor: hill }], upstairs: [(t) => ({ z: -line(1.2)(t) }), { floor: stairs }], downstairs: [(t) => ({ z: -4 + line(1)(t), face: Math.PI }), { floor: stairs }], 'upstairs at a run': [(t) => ({ z: -line(3.5)(t) }), { floor: stairs }],
};
test('body: a foot that carries weight stands still, no joint snaps and no bone stretches, whichever way it goes', () => {
  for (const [name, [go, o]] of Object.entries(WAYS)) for (const [who, build] of Object.entries({ grown: BIPED, round: ROUND, child: CHILD })) {
    if (build !== BIPED && name === 'upstairs at a run') continue;       // for them the treads are half as high as a leg, and eleven a second go by
    const r = film(go, { ...o, build }); assert.ok(r.slide < 0.01, `${who} ${name}: a foot slides ${(r.slide * 100).toFixed(1)} cm`); assert.ok(r.bone < 1e-4, `${who} ${name}: a bone is ${r.bone} off`); assert.ok(r.jerk < 0.1 + r.fast / 45, `${who} ${name}: ${r.who} is jerked by ${(r.jerk * 100).toFixed(1)}% of its height in one frame`);
  }
});
test('body: four legs, wings and many legs keep to the same', () => {
  for (const [name, build, go] of [['a beast walks', BEAST, (t) => ({ z: -line(0.9)(t) })], ['a beast trots', BEAST, (t) => ({ z: -line(2.2)(t) })], ['a beast gallops', BEAST, (t) => ({ z: -line(6)(t) })], ['a horse walks', { ...BEAST, tall: 1.5, toes: 1.3 }, (t) => ({ z: -line(1.6)(t) })], ['a bear on its soles', { ...BEAST, tall: 1.1, toes: 0, foot: 0.25 }, (t) => ({ z: -line(1.5)(t) })], ['a bird walks', BIRD, (t) => ({ z: -line(0.5)(t) })], ['a bug runs', BUG, (t) => ({ z: -line(0.35)(t) })], ['a spider', { ...BUG, legs: 8 }, (t) => ({ x: line(0.3)(t) })]]) {
    const r = film(go, { build }); assert.ok(r.slide < 0.01, `${name}: a foot slides ${(r.slide * 100).toFixed(1)} cm`); assert.ok(r.bone < 1e-4, `${name}: a bone is ${r.bone} off`); assert.ok(r.steps > 6, `${name}: ${r.steps} steps`);
  }
  const b = film((t) => ({ y: Math.min(1, t), z: -2 * t, ground: t < 0.1 }), { build: BIRD, secs: 2 }).b; assert.ok(b.wings[0].tip.x < b.hips.x - 0.2 && b.wings[1].tip.x > b.hips.x + 0.2, 'in the air the wings are out');
});
test('body: the steps cover the ground it covers, longer and quicker the faster it goes', () => {
  let long = 0, often = 0;
  for (const v of [0.5, 1.4, 3, 6]) { const marks = []; const r = film((t) => ({ z: -line(v)(t) }), { secs: 5, each: (b, t) => { for (const q of b.landed) if (q.i === 0 && t > 1.5) marks.push([t, -q.z]); } }), n = marks.length - 1, dz = (marks[n][1] - marks[0][1]) / n, dt = (marks[n][0] - marks[0][0]) / n; assert.ok(r.b.size && Math.abs(dz / dt - v) < v * 0.03, `at ${v} the feet go ${(dz / dt).toFixed(2)}`); assert.ok(dz > long && 1 / dt > often, `${v}: ${dz} m, ${1 / dt} a second`); long = dz; often = 1 / dt; }
  const wall = film(() => ({ vx: 5, vz: 5 }), { secs: 2 }); assert.equal(wall.steps, 0, 'against a wall it does not run');
  const belt = film((t) => ({ x: t * 2, ride: { x: 2, z: 0 } }), { secs: 2, each: (b, t) => { if (t > 0.1) assert.ok(Math.abs(b.legs[0].x - b.x + 0.09) < 0.05); } }); assert.equal(belt.steps, 0, 'a belt carries it standing');
});
test('body: the same at 30, 60 and 144 frames a second, the same for the same seed, and a crowd is not in step', () => {
  const go = (t) => ({ z: -line(3)(t), look: { x: 2, y: 1, z: -9 } }), a = film(go, { fps: 60 }).b, b = film(go, { fps: 144 }).b, c = film(go, { fps: 30 }).b, d = film(go).b; assert.deepEqual([a.head.x, a.head.y, a.head.z], [d.head.x, d.head.y, d.head.z]);
  for (const o of [b, c]) { assert.ok(Math.abs(o.head.y - a.head.y) < 0.06 && Math.abs(o.head.x - a.head.x) < 0.06, `${o.head.y} ${a.head.y}`); } for (const fps of [30, 144]) assert.ok(film(go, { fps }).slide < 0.01);
  const crowd = Array.from({ length: 12 }, (_, i) => film((t) => ({ z: -line(1.4)(t) }), { how: { seed: i, bounce: (i % 4) / 4, tired: (i % 3) / 3 } }).b); const at = new Set(crowd.map((o) => Math.floor(((o.ph + o.legs[0].now + 1) % 1) * 8))); assert.ok(at.size >= 5, `only ${at.size} of 8 parts of the round`);
});
test('body: does what it is asked: looks, reaches, stoops, carries, sits, lies down and gets up', () => {
  const p = { x: 0.35, y: 1.7, z: -0.45 }, r = film(() => ({ reach: [null, p], look: p }), { secs: 1.5 }).b; assert.ok(far3(r.arms[1].hand, p) < 0.02, `the hand is ${far3(r.arms[1].hand, p)} away`); const nose = turned({ x: 0, y: 0, z: 0 }, r.head.q, 0, 0, -1); assert.ok(nose.x > 0.2, 'the head turns to it');
  const low = { x: 0.2, y: 0.15, z: -0.55 }, s = film(() => ({ reach: [null, low] }), { secs: 2 }); assert.ok(far3(s.b.arms[1].hand, low) < 0.05, `stooping, the hand is ${far3(s.b.arms[1].hand, low)} away`); assert.ok(s.b.hips.y < 0.75 && s.slide < 0.01);
  const box = film((t) => ({ z: -t, carry: { wide: 0.4, heavy: 0.5 } }), { secs: 2 }).b; assert.ok(Math.abs(far3(box.arms[0].hand, box.arms[1].hand) - 0.384) < 0.02 && box.held.z < box.hips.z - 0.2);
  const own = { x: 0, y: 0, z: 0, hold(b) { own.x = b.chest.x + 0.2; own.y = b.chest.y - 0.2; own.z = b.chest.z - 0.3; } }, tool = film((t) => ({ z: -5 * t, reach: [null, own] }), { secs: 1 }).b; assert.ok(far3(tool.arms[1].hand, own) < 1e-6, 'a tool stays in the hand at a run');
  const sat = film(() => ({ sit: 0.45 }), { secs: 2.5 }).b; assert.ok(Math.abs(sat.hips.y - 0.45) < 0.12 && sat.legs[0].knee.z < sat.hips.z - 0.3 && sat.legs[0].down, `${sat.hips.y}`);
  for (const [x, z] of [[0, 1], [0, -1], [1, 0]]) { let lowest = 9; const f = film((t) => ({ fall: t > 0.3 && t < 1.8 ? { x, z } : null }), { secs: 4.5, each: (b) => { lowest = Math.min(lowest, b.head.y); for (const q of b.legs) assert.ok(q.knee.y > -0.03, 'no knee goes through the floor'); } }); assert.ok(lowest < 0.35 && f.b.head.y > 1.5, `down to ${lowest}, up to ${f.b.head.y}`); assert.ok(f.jerk < 0.12, f.who); }
});
test('body: a blow throws it and it steps to catch itself; a hard landing goes deep into the knees', () => {
  let back = 0; const r = film((t, b) => { if (Math.abs(t - 0.5) < 1e-6) b.hit(0, 1, 1); return {}; }, { secs: 3, each: (b) => { back = Math.max(back, b.chest.z); } }); assert.ok(back > 0.15 && r.steps >= 2, `${back} ${r.steps}`); assert.ok(Math.abs(r.b.chest.z) < 0.08, 'and it is back');
  const deep = (v) => { let low = 9; film((t) => { const y = Math.max(0, v * t - 6 * t * t); return { y, ground: t === 0 || y <= 0 }; }, { secs: 2.5, each: (b, t, now) => { if (now.ground) low = Math.min(low, b.hips.y); } }); return low; }; assert.ok(deep(6) < deep(3) - 0.05, `${deep(6)} ${deep(3)}`);
});
test('body: a hundred of them are cheap', () => {
  const B = Array.from({ length: 100 }, (_, i) => new Body(BIPED, { seed: i })); let ms = 0; for (let k = 0; k < 240; k++) { const t0 = performance.now(); B.forEach((b, i) => b.step(1 / 60, { x: i, y: 0, z: -k * 0.03, face: 0, far: true })); if (k >= 120) ms += (performance.now() - t0) / 120; } assert.ok(ms < 8, `${ms.toFixed(2)} ms a frame`);       // 1 ms on a quiet computer; the test only catches a disaster
});
test('hang: limbs on a flat canvas, an object between two joints, and capsules for a crowd', () => {
  const b = film(() => ({}), { secs: 0.1 }).b, L = limbs(b), look = view({ yaw: Math.PI / 2, scale: 100, x: 200, y: 300 }); assert.ok(L.length > 14); assert.ok(Math.abs(look.py(b.legs[0].toe) - 300) < 12 && look.py(b.head) < 150, 'feet at the bottom, head at the top'); assert.ok(look.px({ x: 0, y: 0, z: -1 }) < 200, 'seen from its left, it faces left');
  const pts = [], c = { moveTo: (x, y) => pts.push([x, y]), arc: (x, y, r, a, z) => pts.push([x + Math.cos(z) * r, y + Math.sin(z) * r]), closePath() {} }; for (const l of L) taper(c, l, look); assert.ok(pts.every((p) => Number.isFinite(p[0] + p[1])));
  const o = { position: { set(x, y, z) { Object.assign(this, { x, y, z }); } }, quaternion: { copy(q) { this.q = { ...q }; } }, scale: { y: 1 } }, q = b.legs[1]; span(o, q.thigh, q.hip, q.knee); const end = turned(o.position, o.quaternion.q, 0, o.scale.y, 0); assert.ok(far3(end, q.knee) < 1e-3, 'its far end is on the knee'); const front = turned({ x: 0, y: 0, z: 0 }, q.thigh.q, 0, 0, -1); assert.ok(front.z < -0.8, 'its front looks forward');
  const T3 = { InstancedMesh: class { constructor(g, m, n) { this.instanceMatrix = { array: new Float32Array(n * 16) }; } }, CapsuleGeometry: class {} }, pegs = new Pegs(T3, null, 4); pegs.begin(); pegs.put({ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }, 0.1); pegs.put({ x: 1, y: 1, z: 1 }, { x: 2, y: 1, z: 1 }, 0.1); pegs.end(); assert.equal(pegs.mesh.count, 2);
  for (const k of [0, 16]) { const m = pegs.m, A = [m[k], m[k + 1], m[k + 2]], B = [m[k + 4], m[k + 5], m[k + 6]], C = [m[k + 8], m[k + 9], m[k + 10]], det = A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); assert.ok(det > 0, 'not inside out'); } void clamp;
});
