import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, step, lay } from './rules.js';
import { bots } from './robots.js';
import { LEVELS } from './levels.js';
import game from './game.js';

const n = Object.fromEntries(Object.entries(game.numbers).map(([k, v]) => [k, v.v]));
const seatOf = (want) => ({ stick: () => ({ x: want.move?.[0] ?? 0, y: want.move?.[1] ?? 0, len: 1 }), pressed: () => !!want.jump && !want.was, down: () => !!want.jump });

for (const [level, L] of LEVELS.entries()) test(`${L.name} can be lit by code that presses the same two things a person does`, () => {
  const w = begin({ options: { level } }), memory = {}; let was = 0;
  for (let i = 0; i < 60 * 60 && !w.done; i++) { const want = { ...bots.able(w, w.me, { n, memory }), was }; was = want.jump; step(w, { seats: [seatOf(want)], n, dt: 1 / 60, say() {}, end() {} }); }
  assert.ok(w.done, `${L.name} stayed dark`); assert.ok(w.clock <= L.par * 1.3, `${w.clock} s`);
});
test('the lamp waits for all three fireflies', () => {
  const w = begin({ options: { level: 0 } }), said = [], L = LEVELS[0]; Object.assign(w.me, { x: L.lamp[0], y: L.lamp[1] + 0.4 });
  step(w, { seats: [seatOf({})], n, dt: 1 / 60, say: (k) => said.push(k), end() {} }); assert.ok(said.includes('notyet')); assert.ok(!w.done);
});
test('a string that starts in the air beside a crate is tied to the crate', () => {
  const w = begin({ options: { level: 0 } }), s = lay(w, { x: 8.4, y: 12, kind: 'floor' }, { x: 13.5, y: 12, kind: 'floor' }, () => {}); assert.ok(s.ax < 8);
});
test('she lets go of a wall when she leaves it', () => {
  const w = begin({ options: { level: 4 } }); Object.assign(w.me, { x: 4.4, y: 16, vy: 1, ground: false, air: true }); const go = (x, jump, was) => step(w, { seats: [seatOf({ move: [x, 0], jump, was })], n, dt: 1 / 60, say() {}, end() {} });
  for (let i = 0; i < 12; i++) go(1, 0, 0); assert.equal(w.me.cling, 1); for (let i = 0; i < 10; i++) go(-1, 0, 0); assert.equal(w.me.cling, 0);
});
