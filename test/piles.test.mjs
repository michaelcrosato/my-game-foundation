// shelf/piles.js: every promise in its header, measured. The scenes are the ones that test/piles-film.mjs films, the measuring is done with sums of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as P from '../shelf/piles.js';
import { hashOf, badNumber } from '../base/match.js';
import { makeRng } from '../base/rng.js';
import { SCENES } from './fixtures/piles-scenes.js';
import { deepest, widest } from './fixtures/piles-measure.js';

const dt = 1 / 60, land = (o = {}) => { const p = P.newPile(); P.add(p, { line: [[-50, 0], [50, 0]], ...o }); return p; }, box = (p, x, y, w = 1, h = w, o = {}) => P.add(p, { x, y, w, h, ...o });
/** Steps for so many seconds. @returns everything that happened, and when all came to rest for good */
const run = (p, seconds, n, each) => { const said = []; let rest = null; for (let t = 0; t < Math.round(seconds * 60); t++) { each?.(t); for (const e of P.step(p, dt, n)) said.push({ ...e, t }); if (p.rest) rest ??= t / 60; else rest = null; } return { said, rest, of: (name) => said.filter((e) => e.name === name) }; };
const near = (a, b, by, words = '') => assert.ok(Math.abs(a - b) <= by, `${words} ${a}, not ${b} give or take ${by}`);
const play = (name, seconds, n = {}) => { const s = SCENES[name](); return { ...s, ...run(s.pile, seconds ?? s.seconds, { ...s.numbers, ...n }, s.each) }; };

test('piles: only what is the same in every browser touches a number, and our own sine, cosine and angle are right', () => {
  const code = fs.readFileSync(new URL('../shelf/piles.js', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\/|\/\/.*/g, '');
  assert.deepEqual([...new Set(code.match(/Math\.\w+/g))].sort(), ['Math.abs', 'Math.floor', 'Math.max', 'Math.min', 'Math.round', 'Math.sqrt']); assert.ok(!code.includes('**') && !/Date|performance|random/.test(code));
  for (let i = -400; i < 400; i++) { const a = i * 0.137 + 0.01; near(P.sin(a), Math.sin(a), 1e-13); near(P.cos(a), Math.cos(a), 1e-13); const x = Math.cos(a) * (i + 900), y = Math.sin(a) * (i + 900); near(P.angle(x, y), Math.atan2(y, x), 1e-12, `angle of ${x} ${y}`); }
  near(P.angle(-1, 0), Math.PI, 1e-12); assert.equal(P.angle(0, 0), 0);
});
test('piles: the same with the compiler and without it, and the same again', () => {
  const code = `import * as P from './shelf/piles.js'; import { SCENES } from './test/fixtures/piles-scenes.js'; import { hashOf } from './base/match.js'; for (const k of ['stairs', 'wrecker', 'above', 'bridge']) { const s = SCENES[k](); for (let t = 0; t < 120; t++) { s.each?.(t); P.step(s.pile, 1 / 60, s.numbers); } console.log(hashOf(s.pile)); }`;
  const go = (...a) => { const r = spawnSync(process.execPath, [...a, '--input-type=module', '-e', code], { encoding: 'utf8', cwd: new URL('..', import.meta.url) }); assert.equal(r.status, 0, r.stderr); return r.stdout; }; const one = go(); assert.equal(one.trim().split('\n').length, 4); assert.equal(go('--jitless'), one);
});
test('piles: a play saved in the middle goes on the same for 600 steps, sleepers, joints, hands and all', () => {
  for (const [i, name] of Object.keys(SCENES).entries()) for (const cut of [[37, 200, 95][i % 3]]) {
    const s = SCENES[name](); for (let t = 0; t < cut; t++) { s.each?.(t); P.step(s.pile, dt, s.numbers); }
    const back = JSON.parse(JSON.stringify(s.pile)); assert.equal(hashOf(back), hashOf(s.pile)); for (let t = 0; t < 600; t++) assert.deepEqual(P.step(back, dt, s.numbers).length, P.step(s.pile, dt, s.numbers).length); assert.equal(hashOf(back), hashOf(s.pile), `${name}, saved at step ${cut}`); assert.equal(badNumber(s.pile), null);
  }
});
test('piles: a tower of ten stands a minute and sleeps; kept awake it stands as still; one of thirty stands too', () => {
  const a = play('tower'), top = a.pile.bodies.at(-1); assert.ok(a.rest < 2, `at rest after ${a.rest}`); near(top.x, 0, 0.02); near(top.y, -9.5, 0.05, 'sunk'); assert.ok(a.pile.bodies.slice(1).every((b) => b.sleep)); assert.equal(a.of('rest').length, 1); assert.equal(a.of('toppled').length, 0);
  const b = play('tower', 60, { doze: Infinity }), t = b.pile.bodies.at(-1); near(t.x, 0, 0.03); near(t.a, 0, 0.01); assert.ok(Math.hypot(t.vx, t.vy) < 1e-3); assert.ok(deepest(b.pile) < 0.01, `${deepest(b.pile)}`);
  const p = land(); for (let i = 0; i < 30; i++) box(p, 0, -0.5 - i); assert.ok(run(p, 20).rest < 5); near(p.bodies.at(-1).x, 0, 0.05); near(p.bodies.at(-1).y, -29.5, 0.4);
});
test('piles: a pyramid of fifty-five holds', () => { const was = SCENES.pyramid().pile.bodies, s = play('pyramid'); assert.ok(s.rest < 2); s.pile.bodies.forEach((b, i) => { near(b.x, was[i].x, 0.02); near(b.y, was[i].y, 0.03); }); });
test('piles: on a slope a box stays or slides as its friction says, and slides as fast as it should', () => {
  for (const [rub, slides] of [[0.45, true], [0.3, true], [0.55, false], [0.8, false]]) {
    const p = P.newPile(); P.add(p, { line: [[-40, -20], [0, 0]], friction: rub }); const b = P.add(p, { x: -30 + 0.5 * 0.4472, y: -15 - 0.5 * 0.8944, w: 1, h: 1, a: P.angle(2, 1), friction: rub }), x = b.x; run(p, 2);
    if (!slides) { near(b.x, x, 0.01, `friction ${rub} on a slope of 0.5`); assert.ok(b.sleep); } else near(Math.hypot(b.x - x, (b.x - x) / 2), 0.5 * 20 * (0.4472 - rub * 0.8944) * 4, 0.8, `friction ${rub}`);
  }
});
test('piles: a stack goes over when its weight is past its foot, and not when it isn\'t', () => {
  const stack = (off) => { const p = land(); for (let i = 0; i < 6; i++) box(p, i * off, -0.5 - i); run(p, 5); return p; };              // the five above the first lean out 3 times the shift
  const ok = stack(0.14), over = stack(0.19); near(ok.bodies.at(-1).y, -5.5, 0.1); assert.ok(over.bodies.at(-1).y > -2, `${over.bodies.at(-1).y}`); assert.ok(over.bodies.at(-1).x > 4, 'to the side it leaned to');
  const s = play('leaning'); assert.ok(s.of('toppled').length >= 5); const d = play('dominoes', 6); assert.equal(d.of('toppled').length, 18); const order = d.of('toppled').map((e) => e.id); assert.deepEqual(order, [...order].sort((a, b) => a - b), 'one after the other');
});
test('piles: small fast things don\'t pass through thin ones, fixed, loose or a line, whatever their shape', () => {
  const rng = makeRng('through'), shapes = [{ r: 0.06 }, { w: 0.12, h: 0.12 }, { w: 1, h: 0.08 }, { pts: [[0, -0.1], [0.1, 0.07], [-0.1, 0.07]] }];
  for (const wall of [{ w: 0.08, h: 200, fixed: true }, { w: 0.08, h: 200, m: 1e5 }, { line: [[0, 50], [0, -50]] }]) for (const [k, shape] of shapes.entries()) for (let i = 0; i < 40; i++) {
    const p = P.newPile(), w = P.add(p, wall), v = rng.range(10, 100), a = rng.range(-0.9, 0.9);
    const b = P.add(p, { x: -rng.range(1, 6), y: 0, a: rng.range(0, 6), va: rng.range(-30, 30), vx: v * P.cos(a), vy: v * P.sin(a), bounce: i % 2 * 0.8, ...shape }); run(p, 0.6, { gravity: 0 }, () => assert.ok(b.x < w.x + 0.05, `shape ${k} at ${v.toFixed(1)} through ${JSON.stringify(wall)}`));
  }
  const s = play('bullets'); assert.ok(s.pile.bodies.slice(1).every((b) => !b.m || b.x < 4), 'nor when others push from behind');
});
test('piles: two hundred poured into a box come to rest, none in another, none outside', () => {
  const s = play('pour', 14), things = s.pile.bodies.slice(1); assert.equal(things.length, 200); assert.ok(s.rest < 13, `${s.rest}`); assert.ok(deepest(s.pile) < 0.05, `${deepest(s.pile)}`); assert.ok(things.every((b) => Math.abs(b.x) < 6 && b.y < 0)); assert.ok(JSON.stringify(s.pile).length < 120000);
});
test('piles: ground in many pieces is one ground: nothing trips on a seam; and it is open from below', () => {
  const p = P.newPile(), line = []; for (let x = -10; x <= 70; x += 0.37) line.push([x, 0]); P.add(p, { line }); const b = box(p, 0, -0.5, 1, 1, { vx: 20, friction: 0.05, pass: 1 }), c = P.add(p, { x: 0, y: -0.4, r: 0.4, vx: 12, pass: 1, roll: 0 }); let hop = 0; run(p, 2.5, undefined, () => { hop = Math.max(hop, Math.abs(b.y + 0.5), Math.abs(c.y + 0.4), Math.abs(b.a)); });
  assert.ok(hop < 0.02, `${hop}`); assert.ok(b.x > 30 && c.x > 18);
  const q = P.newPile(); P.add(q, { line: [[-5, 0], [5, 0]] }); const u = box(q, 0, 3, 0.6, 0.6, { vy: -16 }); let high = 0; run(q, 3, undefined, () => { high = Math.min(high, u.y); }); assert.ok(high < -2, `came through: ${high}`); near(u.y, -0.3, 0.02, 'and stands on it');
});
test('piles: pins hold together, hinges stop at their limits, a motor turns as fast as it is told, a rope is no longer than it is', () => {
  for (const name of ['chain', 'bridge', 'stairs', 'wrecker', 'crane']) { const s = SCENES[name](); let most = 0, sum = 0, n = 0; run(s.pile, s.seconds, s.numbers, (t) => { s.each?.(t); if (t) { const g = widest(s.pile); most = Math.max(most, g); sum += g; n++; } }); assert.ok(most < 0.2 && sum / n < 0.03, `${name}: at worst ${most.toFixed(3)}, mostly ${(sum / n).toFixed(3)}`); }
  const p = P.newPile(), arm = box(p, 1, 0, 2, 0.2); P.pin(p, 0, arm, 0, 0, { lo: -0.5, hi: 0.8 }); let far = 0; run(p, 4, undefined, () => { far = Math.max(far, arm.a); }); near(arm.a, 0.8, 0.02, 'hangs in its limit'); assert.ok(far < 0.9);
  const m = P.newPile(), w = P.add(m, { x: 0, y: 0, r: 1 }), j = P.pin(m, 0, w, 0, 0, { speed: 5, power: 40 }); run(m, 2); near(w.va, 5, 0.01); j.speed = -2; run(m, 1); near(w.va, -2, 0.01); j.speed = 0; run(m, 2); assert.ok(w.sleep, 'a motor that stands sleeps'); j.speed = 3; run(m, 1); near(w.va, 3, 0.01, 'and wakes when it is switched on');
  const r = P.newPile(), a = box(r, 3, 0, 1, 1); P.rope(r, 0, a, { from: [0, 0], long: 5 }); run(r, 30, { air: 2 }, () => assert.ok(Math.hypot(a.x, a.y) < 5.1)); near(a.y, 5, 0.02);
});
test('piles: a spring swings as often as it says, whatever hangs on it, and comes to rest at its length', () => {
  for (const density of [0.5, 5]) { const p = P.newPile(), b = box(p, 0, 3.5, 1, 1, { density }); P.spring(p, 0, b, { from: [0, 0], long: 3, hz: 2, damp: 0 }); let turns = 0, was = 0; run(p, 5, { gravity: 0, air: 0 }, () => { if (was < 0 && b.vy >= 0) turns++; was = b.vy; }); near(turns, 10, 1, 'swings in five seconds'); }
  const q = P.newPile(), c = box(q, 0, 1); P.spring(q, 0, c, { from: [0, 0], long: 3, hz: 2, damp: 0.5 }); run(q, 10); near(c.y, 3 + 20 / (2 * Math.PI * 2) ** 2, 0.01, 'and its own weight pulls it a little further');
});
test('piles: a joint breaks at the pull it is given, and says so', () => {
  for (const [m, breaks] of [[4, false], [6, true]]) { const p = P.newPile(), b = box(p, 0, 1, 1, 1, { m }), j = P.pin(p, 0, b, 0, 0.5, { breaks: 100 }), s = run(p, 3); assert.equal(s.of('broke').length, breaks ? 1 : 0, `${m} hanging on 100`); if (breaks) { assert.equal(s.of('broke')[0].joint, j.id); near(s.of('broke')[0].force, 120, 30); assert.equal(P.joint(p, j.id), null); assert.ok(b.y > 10); } else assert.ok(P.joint(p, j.id)); }
});
test('piles: a hand takes hold softly, holds level, is as strong as it is given, and throws', () => {
  const p = land(), b = box(p, 0, -0.5, 1, 1, { a: 0.2 }), j = P.grab(p, b, 0.3, -0.7, { turn: 'level' }); assert.equal(j.turn, 0); j.x = 4; j.y = -5; run(p, 1.5); const [[x, y], [u, v]] = P.ends(p, j); near(u, 4, 0.05); near(v, -5, 0.05); assert.ok(x === 4 && y === -5); near(b.a, 0, 0.05);
  for (let i = 0; i < 12; i++) { j.x += 0.25; P.step(p, dt); } P.cut(p, j); assert.ok(b.vx > 5, `flies on: ${b.vx}`);
  const q = land(), h = box(q, 0, -1, 2, 2, { density: 5 }), g = P.grab(q, h, 0, -1.5, { power: 300 }); g.y = -5; run(q, 1); assert.ok(h.y > -1.1, '300 does not lift 400'); g.power = 600; run(q, 2); near(h.y, -4.5, 0.5, '600 does');
});
test('piles: hits say how fast and how hard, a landing is told once, and so is rest', () => {
  const p = land(), b = box(p, 0, -5.5, 1, 1, { m: 2 }), s = run(p, 3), hit = s.of('hit'); near(hit[0].speed, Math.sqrt(2 * 20 * 5), 0.7); near(hit[0].force, hit[0].speed * 2, hit[0].speed * 1.6); assert.deepEqual([hit[0].a, hit[0].b], [1, b.id]); near(hit[0].y, 0, 0.2); assert.equal(s.of('landed').length, 1); assert.equal(s.of('landed')[0].on, 1); assert.equal(s.of('landed')[0].id, b.id); assert.equal(s.of('rest').length, 1); assert.ok(P.resting(p));
  assert.equal(run(p, 5).said.length, 0, 'and then it is quiet');
});
test('piles: asking: what is under a point, on a ray, in a circle, touching, and with what weight', () => {
  const p = land(), a = box(p, 0, -0.5, 2, 1, { m: 3 }), b = box(p, 0.2, -1.5, 1, 1, { m: 2 }), c = P.add(p, { x: 6, y: -1, r: 1 }); run(p, 2);
  assert.equal(P.at(p, 0.3, -1.4), b); assert.equal(P.at(p, 3, -3), null); assert.equal(P.at(p, 4.8, -1, { near: 0.5 }), c); assert.equal(P.at(p, 0.3, -1.4, { skip: b.id }), null); assert.deepEqual(P.within(p, 0, -1, 0.3).map((x) => x.body.id), [a.id, b.id]); assert.equal(P.within(p, 0, -1, 1.5).length, 3, 'the ground too');
  const r = P.ray(p, 10, -1.2, -10, -1.2); assert.equal(r.body, c); near(r.x, 6 + Math.sqrt(1 - 0.04), 1e-2); near(r.nx, Math.sqrt(0.96), 1e-2); assert.equal(P.ray(p, 10, -1.2, -10, -1.2, { skip: c }).body, b); assert.equal(P.ray(p, 6, -5, 6, 5, { skip: (x) => x === c }).body.id, 1); assert.equal(P.ray(p, 10, -5, -10, -5), null); assert.equal(P.ray(p, 10, -2.05, -10, -2.05), null); assert.equal(P.ray(p, 10, -2.05, -10, -2.05, { r: 0.1 }).body, c, 'a thick one');
  const on = P.touching(p, a); assert.deepEqual(on.map((t) => t.body.id).sort(), [1, b.id]); near(on.find((t) => t.body === b).force, 40, 1); near(on.find((t) => t.body.id === 1).force, 100, 2); near(on.find((t) => t.body === b).ny, 1, 0.01, 'pushed down'); near(P.load(p, b), 40, 1); const o = P.around(p, a); near(o.y0, -1, 0.02); near(o.x1, 1, 0.02);
});
test('piles: pushed by a knock off its middle, by wind, by a bang and by a belt', () => {
  const p = P.newPile(), b = box(p, 0, 0, 1, 1, { m: 2 }); P.push(p, b, 6, 0, 0, -0.5); near(b.vx, 3, 1e-9); assert.ok(b.va > 1, 'pushed above, it turns to the right'); const up = box(p, 9, 9, 1, 1, { upright: true }); P.push(p, up, 1, 0, 9, 8.5); assert.equal(up.va, 0);
  const w = land(), light = box(w, 0, -0.5, 1, 1, { density: 0.1 }), heavy = box(w, -3, -0.5, 1, 1, { density: 3 }), lee = box(w, -20, -0.5, 1, 1, { density: 0.1 }); run(w, 2); assert.ok(heavy.sleep); run(w, 1, undefined, () => P.wind(w, 12, 0, dt, { within: [-5, -5, 40, 5] })); assert.ok(light.x > 2, `${light.x}`); assert.ok(heavy.sleep && lee.sleep, 'the heavy one sleeps on, and the one out of the wind');
  const g = P.newPile(), close = box(g, 1, 0), far = box(g, 0, 3), out = box(g, 0, -9); assert.deepEqual(P.blast(g, 0, 0, 5, 10), [close.id, far.id]); assert.ok(close.vx > 8 && far.vy > 3 && far.vy < close.vx && out.vy === 0);
  const m = land({ friction: 0 }), belt = box(m, 0, -0.5, 30, 1, { fixed: true, belt: 3 }), on = box(m, -5, -1.5); run(m, 2); near(on.vx, 3, 0.05); belt.belt = 0; run(m, 2); assert.ok(on.sleep); belt.belt = -2; run(m, 1); near(on.vx, -2, 0.05, 'it wakes when the belt starts again');
  const l = land(), lift = box(l, 0, -0.2, 4, 0.4, { fixed: true }), up1 = box(l, 0, -0.9), up2 = box(l, 0, -1.9); run(l, 1); assert.ok(up1.sleep); let y = -0.2; run(l, 3, undefined, () => { y -= 0.03; P.moveTo(l, lift, 0, y, dt); }); near(lift.y, y, 1e-6); near(up2.y, y - 1.7, 0.05, 'carried');
});
test('piles: from above what is pushed stops, sooner on carpet than on ice, and a floor that runs carries', () => {
  const n = { gravity: 0, grip: 10, air: 0 }, p = P.newPile(), b = box(p, 0, 0, 1, 1, { vx: 10 }); P.floor(p, -50, 5, 50, 9, { grip: 2 }); P.floor(p, -50, 15, 50, 19, { vy: 0, vx: 4 }); const ice = box(p, 0, 7, 1, 1, { vx: 10, va: 3 }), on = box(p, 0, 17), hover = box(p, 0, -5, 1, 1, { vx: 5, grip: 0 }); run(p, 6, n);
  near(b.x, 100 / 20, 0.2); near(ice.x, 100 / 4, 0.6); assert.ok(b.sleep && ice.sleep); near(on.vx, 4, 0.01); near(hover.x, 30, 0.1);
  const s = play('above', 9); assert.ok(s.rest !== null, 'and the whole mess lies still again'); const w = P.newPile(), f = P.floor(w, -5, -5, 5, 5), z = box(w, 0, 0); run(w, 2, n); assert.ok(z.sleep); f.vx = 2; run(w, 1, n); near(z.vx, 2, 0.01, 'a floor that starts wakes what lies on it');
});
test('piles: what was taken away lets fall what lay on it; ghosts and those that pass touch nothing; things may change while they stand', () => {
  const p = land(), a = box(p, 0, -0.5), b = box(p, 0, -1.5), far = box(p, 9, -0.5); run(p, 2); assert.ok(b.sleep); P.remove(p, a); assert.ok(!b.sleep && far.sleep); run(p, 2); near(b.y, -0.5, 0.02); assert.equal(P.get(p, a.id), null); assert.equal(P.remove(p, a), false);
  const q = land(), g = box(q, 0, -0.5, 1, 1, { ghost: true, m: 0 }), x = box(q, 0, -4, 1, 1, { pass: 7 }), y = box(q, 0.2, -6, 1, 1, { pass: 7 }); run(q, 3); near(x.y, -0.5, 0.02); near(y.y, -0.5, 0.02); assert.deepEqual(P.within(q, 0, -0.5, 0.1).map((o) => o.body.id), [g.id, x.id, y.id]);
  const r = land(), s = box(r, 0, -0.5); run(r, 2); s.w = s.h = 2; s.m = 4; P.wake(r, s); run(r, 3); near(s.y, -1, 0.03, 'it grew, and stands');
  const t = land(); box(t, 0, -0.5); run(t, 2); run(t, 1, { gravity: { x: 20, y: -20 } }); assert.ok(t.bodies[1].y < -5, 'the world was tipped, and it woke');
});
test('piles: cups, hooks and dented things: several shapes that are one', () => {
  const p = land(), cup = P.add(p, { x: 0, y: -1, parts: [{ x: 0, y: 0.9, w: 2, h: 0.2 }, { x: -0.9, y: 0, w: 0.2, h: 1.6 }, { x: 0.9, y: 0, w: 0.2, h: 1.6 }] }), ball = P.add(p, { x: 0.2, y: -4, r: 0.4 }); assert.ok(cup.y > -0.75, 'its middle is where its weight is'); run(p, 3); near(ball.y, -0.6, 0.03); near(cup.a, 0, 0.02); assert.equal(P.at(p, 0, -1.5), null); assert.equal(P.at(p, 0.9, -1), cup); cup.vx = 6; run(p, 2); assert.ok(Math.abs(ball.x - cup.x) < 0.6, 'and it carries what is in it');
  const t = P.newPile(), tri = P.add(t, { x: 5, y: 5, pts: [[0, 0], [0, 3], [3, 0]], a: 0 }); near(tri.x, 6, 1e-9); near(tri.y, 6, 1e-9); near(tri.m, 4.5, 1e-9); near(tri.spin, 1, 1e-9);
});
test('piles: in pixels it is the same as in metres when the size says so', () => {
  const p = P.newPile(); P.add(p, { line: [[-900, 0], [900, 0]] }); for (let i = 0; i < 10; i++) P.add(p, { x: 0, y: -20 - i * 40, w: 40, h: 40, density: 1 / 1600 }); const s = run(p, 5, { gravity: 800, size: 40, top: 100 }), q = play('tower', 5); assert.ok(s.rest < 2); p.bodies.forEach((b, i) => { near(b.x / 40, q.pile.bodies[i].x, 1e-6); near(b.y / 40, q.pile.bodies[i].y, 1e-6); });
});
test('piles: mistakes are said in words', () => {
  const p = P.newPile(); assert.throws(() => P.add(p, { x: 1, y: 2 }), /needs r, w and h/); assert.throws(() => P.add(p, { pts: [[0, 0], [1, 1], [2, 2]] }), /on one line/); assert.throws(() => P.add(p, { line: [[0, 0]] }), /two points/); const a = box(p, 0, 0); assert.throws(() => P.pin(p, a, 99, 0, 0), /isn't there/); assert.throws(() => P.pin(p, a, a, 0, 0), /itself/); p.bodies.push({ ...a }); assert.throws(() => P.step(p, dt), /one id/);
  const q = P.newPile(), f = box(q, 0, 0, 1, 1, { fixed: true }); P.wheel(q, 0, f); P.rope(q, 0, f, { from: [3, 3] }); P.grab(q, f, 0, 0); run(q, 0.1); assert.equal(badNumber(q), null, 'a joint between things that never move does nothing');
});
test('piles: quick enough: 200 awake under 3 ms a step, and next to nothing when they sleep', () => {
  const s = SCENES.pour(); for (let t = 0; t < 700; t++) { s.each(t); P.step(s.pile, dt); } const time = (n, o) => { const all = []; for (let i = 0; i < n; i++) { const a = performance.now(); P.step(s.pile, dt, o); all.push(performance.now() - a); } return all.sort((a, b) => a - b)[n >> 1]; };
  const asleep = time(100), awake = (() => { for (const b of s.pile.bodies) b.sleep = 0; s.pile.rest = false; return Math.min(time(100, { doze: Infinity }), time(100, { doze: Infinity }), time(100, { doze: Infinity })); })(); assert.ok(awake < 3, `${awake} ms`); assert.ok(asleep < 0.1, `${asleep} ms asleep`);
});
