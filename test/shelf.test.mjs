import test from 'node:test';
import assert from 'node:assert/strict';
import { path, spread } from '../shelf/paths.js';
import { newBody, moveBody, RUN } from '../shelf/platform.js';
import { newWalker, walk, byCamera, WALK } from '../shelf/walker.js';
import { newCar, drive, CAR } from '../shelf/vehicle.js';
import { ease } from '../shelf/camera.js';
import { Beat } from '../shelf/beat.js';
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
