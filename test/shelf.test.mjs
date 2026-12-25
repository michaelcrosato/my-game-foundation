import test from 'node:test';
import assert from 'node:assert/strict';
import { path, spread } from '../shelf/paths.js';
import { newBody, moveBody, RUN } from '../shelf/platform.js';
import { newWalker, walk, byCamera, WALK } from '../shelf/walker.js';
import { newCar, drive, CAR } from '../shelf/vehicle.js';
import { ease } from '../shelf/camera.js';
import { Beat } from '../shelf/beat.js';
import { Band } from '../shelf/band.js';
import { makeCourse } from '../shelf/course.js';
const dt = 1 / 60;
test('paths: goes round walls, says when there is no way, never squeezes past a corner', () => {
  const map = ['.....', '.###.', '...#.', '##.#.', '.....'], cost = (x, y) => (map[y]?.[x] === '.' ? 1 : Infinity);
  const p = path(5, 5, [2, 2], [4, 0], cost); assert.equal(p.length - 1, 8); assert.equal(path(5, 5, [0, 0], [1, 1], cost), null); assert.equal(spread(5, 5, [[0, 0]], cost, { most: 2 }).at(4, 0), Infinity);
  const d = path(5, 5, [2, 3], [4, 4], cost, { diagonal: true }); assert.ok(d.length >= 3);
});
test('platform: lands, runs, jumps higher when held, forgives early and late presses, never falls through', () => {
  const solid = (x, y) => (y >= 10 || x < 0 || x > 40 ? 1 : 0), land = () => { const b = newBody(5, 9.9); for (let i = 0; i < 30; i++) moveBody(b, { x: 0, jump: false, held: false }, solid, dt); return b; };
  const top = (frames) => { const b = land(); let high = b.y; for (let i = 0; i < 60; i++) { moveBody(b, { x: 0, jump: i === 0, held: i < frames }, solid, dt); high = Math.min(high, b.y); } return 10 - high; };
  assert.equal(land().y, 10); assert.ok(top(30) > 2 && top(3) < top(30) * 0.6, `${top(3)} ${top(30)}`);
  const cliff = (x, y) => (y >= 10 && x < 8 ? 1 : 0), b = newBody(7, 10); let jumped = false; for (let i = 0; i < 60 && !jumped; i++) { const off = !b.ground && i > 2; jumped = moveBody(b, { x: 1, jump: off, held: true }, cliff, dt).jumped; } assert.ok(jumped, 'a late press off the edge');
  const e = land(); e.y = 9.6; e.ground = false; let j2 = false; for (let i = 0; i < 12; i++) j2 ||= moveBody(e, { x: 0, jump: i === 0, held: true }, solid, dt).jumped; assert.ok(j2, 'an early press before landing');
  const f = newBody(5, 0); f.vy = 400; for (let i = 0; i < 200; i++) moveBody(f, { x: 1, jump: false, held: false }, solid, dt, { ...RUN, drop: 200 }); assert.equal(f.y, 10); assert.ok(f.x < 41);
});
test('walker: stops at walls and slides along them, climbs steps not cliffs, jumps, lands on boxes', () => {
  const flat = () => 0, box = { x: 0, z: -3, hx: 5, hz: 0.5, top: 3 }, b = newWalker(0, 0); for (let i = 0; i < 180; i++) walk(b, { x: 0.3, z: -1 }, flat, [box], dt); assert.ok(b.z > -2.5 + WALK.r - 0.01 && b.x > 1, `${b.x} ${b.z}`);
  const s = newWalker(0, 0); for (let i = 0; i < 60; i++) walk(s, { x: 0, z: -1 }, flat, [{ x: 0, z: -3, hx: 5, hz: 1.5, top: 0.4 }], dt); assert.equal(s.y, 0.4);
  const c = newWalker(0, 0), hill = (x, z) => (z < -2 ? 4 : 0); for (let i = 0; i < 120; i++) walk(c, { x: 0, z: -1 }, hill, [], dt); assert.ok(c.z >= -2.05 && c.y === 0);
  const j = newWalker(0, 0); let high = 0; for (let i = 0; i < 90; i++) { walk(j, { x: 0, z: 0, jump: i === 0 }, flat, [], dt); high = Math.max(high, j.y); } assert.ok(high > 0.8 && j.y === 0 && j.ground);
  const f = byCamera({ x: 0, y: -1 }, 0); assert.ok(Math.abs(f.z + 1) < 1e-9 && Math.abs(f.x) < 1e-9); const r = byCamera({ x: 0, y: -1 }, Math.PI / 2); assert.ok(r.x > 0.99);
});
test('vehicle: reaches its speed, stops, turns the way it is steered, slides on ice', () => {
  const c = newCar(0, 0); for (let i = 0; i < 1200; i++) drive(c, { gas: 1 }, dt); assert.ok(c.speed > CAR.top * 0.7 && c.speed <= CAR.top); for (let i = 0; i < 240; i++) drive(c, { brake: c.vz < -0.5 ? 1 : 0 }, dt); assert.ok(Math.abs(c.speed) < 1); assert.ok(c.z < -100, 'face 0 goes along -z');
  const w = newCar(0, 0); for (let i = 0; i < 60; i++) drive(w, { push: { x: 30, z: 0 } }, dt); assert.ok(w.x > 1, 'a hard enough push drags it sideways');
  const run = (grip) => { const k = newCar(0, 0); k.vz = -18; let slid = 0; for (let i = 0; i < 60; i++) { drive(k, { gas: 0.6, steer: 1 }, dt, CAR, grip); slid += Math.abs(k.vx * Math.cos(k.face) + k.vz * Math.sin(k.face)); } return { k, slid }; };
  const dry = run(1), ice = run(0.15); assert.ok(dry.k.x > 2, `steering right goes right: ${dry.k.x}`); assert.ok(ice.slid > dry.slid * 2, `${ice.slid} ${dry.slid}`);
});
test('camera easing is the same at 30 and 144 frames a second', () => { const go = (fps) => { let v = 0; for (let i = 0; i < fps; i++) v = ease(v, 10, 0.2, 1 / fps); return v; }; assert.ok(Math.abs(go(30) - go(144)) < 1e-6); });
test('beat judges early and late', () => { const b = new Beat(120); assert.equal(b.judge(1.02).how, 'perfect'); assert.equal(b.judge(0.92).how, 'good'); assert.ok(b.judge(0.92).off < 0); assert.equal(b.judge(1.25).how, null); });

test('band: every step once and early, none late, and a long sleep skips instead of rattling', () => {
  const ac = { currentTime: 0, state: 'running' }, got = [], b = new Band({ bpm: 120, per: 4, play: (step, t) => got.push([step, t, ac.currentTime]) }); b.start(ac, null);
  for (let i = 0; i < 300; i++) { ac.currentTime += i % 50 === 0 ? 0.12 : 1 / 60; b.tick(); }
  got.forEach(([step, t, now], i) => { assert.equal(step, i); assert.ok(t >= now - 1e-9, 'never in the past'); }); assert.ok(Math.abs(b.beat - (ac.currentTime - 0.06) / 0.5) < 1e-6);
  const n = got.length; ac.currentTime += 60; b.tick(); assert.ok(got.length - n < 4); assert.ok(got.at(-1)[0] > n + 400);
});
test('course: along and across go there and back, round the join too, and a right-hander bends right', () => {
  const c = makeCourse([[0, 0], [0, -120], [90, -160], [150, -60], [80, 20]]);
  for (let s = 0; s < c.long; s += 7.3) for (const d of [-4, 0, 3]) { const p = c.place(s, d), f = c.find(p.x, p.z, s + 5); assert.ok(Math.abs(c.ahead(s, f.s)) < 0.4 && Math.abs(f.d - d) < 0.25, `${s} ${d} -> ${f.s} ${f.d}`); }
  assert.ok(c.at(60).bend > -0.01 && c.samples.length > 50); let sum = 0; for (let s = 0; s < c.long; s++) sum += c.at(s).bend; assert.ok(sum > 5.5 && sum < 7, `once round to the right: ${sum}`); assert.ok(c.ahead(c.long - 3, 4) > 6.9 && c.ahead(4, c.long - 3) < -6.9);
  const o = makeCourse([[0, 0], [0, -50], [30, -100]], { closed: false }); assert.ok(Math.abs(o.at(0).z) < 0.01 && Math.abs(o.at(o.long).x - 30) < 0.1 && Math.abs(o.at(0).face) < 0.2);
});

test('platform: a raft carries, a lift lifts, a door pushes, and a jump keeps the raft\'s speed', () => {
  const none = () => 0, raft = { x: 0, y: 5, w: 3, h: 0.5, vx: 2, vy: 0 }, b = newBody(1.5, 4.9), dt = 1 / 60, still = { x: 0, jump: false, held: false };
  for (let i = 0; i < 60; i++) { raft.x += raft.vx * dt; moveBody(b, still, none, dt, RUN, [raft]); }
  assert.equal(b.on, 0); assert.ok(Math.abs(b.x - raft.x - 1.5) < 0.2, `${b.x} ${raft.x}`); assert.equal(b.y, 5);
  moveBody(b, { x: 0, jump: true, held: true }, none, dt, RUN, [raft]); assert.ok(b.vx > 1.5 && !b.ground);
  const lift = { x: 0, y: 8, w: 3, h: 0.5, vx: 0, vy: -3 }, c = newBody(1, 8); for (let i = 0; i < 60; i++) { lift.y += lift.vy * dt; moveBody(c, still, none, dt, RUN, [lift]); } assert.ok(Math.abs(c.y - lift.y) < 1e-6 && c.ground);
  const floor = (x, y) => (y >= 5 ? 1 : 0), door = { x: 3, y: 2, w: 1, h: 3, vx: -2, vy: 0 }, d = newBody(2, 5); for (let i = 0; i < 60; i++) { door.x += door.vx * dt; moveBody(d, still, floor, dt, RUN, [door]); } assert.ok(d.x + d.w / 2 <= door.x + 1e-6 && d.ground, `${d.x} ${door.x}`);
});
test('walker: in the air a rise it could not climb stops it, a small one lifts it, and it slides along', () => {
  const at = (rise) => (x, z) => (z < -2 ? rise : 0), fly = (rise, want = { x: 0, z: -1 }) => { const b = newWalker(0, 0); let most = 0; for (let i = 0; i < 60; i++) { const y = b.y; walk(b, { ...want, jump: i === 10 }, at(rise), [], dt); most = Math.max(most, b.y - y); } return { b, most }; };
  const cliff = fly(4); assert.ok(cliff.b.z >= -2 && cliff.b.y === 0, `stopped at the foot: ${cliff.b.z} ${cliff.b.y}`); assert.ok(cliff.most < 0.1, `never lifted: ${cliff.most}`);
  const wall = fly(0.9); assert.equal(wall.b.y, 0.9, 'a jump that reaches the top gets there'); assert.ok(wall.most <= WALK.step + 0.1, `${wall.most}`);
  const small = fly(0.4); assert.ok(small.b.y === 0.4 && small.b.z < -2);
  const along = fly(4, { x: 1, z: -1 }); assert.ok(along.b.z >= -2 && along.b.x > 1.5, `${along.b.x}`);
});
test('walker: a belt and a lift carry whoever stands on them', () => {
  const flat = () => 0, still = { x: 0, z: 0 }, dt = 1 / 60, belt = { x: 0, z: 0, hx: 20, hz: 2, top: 0.3, belt: { x: 3, z: 0 } }, b = newWalker(0, 0, 0.3); for (let i = 0; i < 60; i++) walk(b, still, flat, [belt], dt); assert.ok(Math.abs(b.x - 3) < 0.15, String(b.x)); assert.equal(b.on, 0);
  const lift = { x: 0, z: 0, hx: 2, hz: 2, top: 0.3, vy: 2 }, c = newWalker(0, 0, 0.3); for (let i = 0; i < 60; i++) { lift.top += lift.vy * dt; walk(c, still, flat, [lift], dt); } assert.ok(Math.abs(c.y - lift.top) < 1e-6 && c.ground);
});

test('walker: climbs a gentle slope and stairs, slides off a steep one', () => {
  const dt = 1 / 60, go = (ground) => { const b = newWalker(0, 0, ground(0, 0)); for (let i = 0; i < 240; i++) walk(b, { x: 1, z: 0 }, ground, [], dt); return b.x; };
  assert.ok(go((x) => Math.max(0, x - 1) * 0.8) > 10); assert.ok(go((x) => Math.max(0, x - 1) * 2.5) < 1.6); assert.ok(go((x) => Math.floor(Math.max(0, x) / 0.6) * 0.3) > 10);
});
