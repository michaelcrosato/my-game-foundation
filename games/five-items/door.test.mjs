// Two strangers rolled back through a door, off the bottom of the screen, and pushed blind. The door they came through is one way now.
import test from 'node:test';
import assert from 'node:assert/strict';
import { begin, step, path, topOf } from './rules.js';
import game from './game.js';
import { makeRng } from '../../base/rng.js';

const n = Object.fromEntries(Object.entries(game.numbers).map(([k, v]) => [k, v.v]));
/** Careless hands: any way, any strength. `each` sees every step. */
function careless(seed, options, each, before = () => {}) {
  const rng = makeRng(`door ${seed}`), dice = makeRng(`hands ${seed}`), w = begin({ rng, n, options: { ...game.options, ...options } }); let down = false, pull = { x: 0, y: 0, len: 0 }, over = false;
  const seat = { stick: () => pull, down: (k) => k === 'grip' && down }, go = () => { step(w, { seats: [seat], n, dt: 1 / 60, rng, say() {}, end: () => { over = true; } }); each(w); };
  for (let k = 0; k < 40 && !over; k++) {
    const a = k < 3 ? dice() * 0.6 - 0.3 : dice() * 6.283, l = 0.7 + dice() * 0.3, x = Math.sin(a) * l, y = Math.cos(a) * l; pull = options.wide ? { x: -y, y: x, len: l } : { x, y, len: l };   // the first three go on through the shop
    down = true; go(); before(w); down = false; for (let i = 0; i < 1500 && !over && (i < 3 || !w.still); i++) go();
  }
  return w;
}
test('she never goes back out of the door she came in by', () => {
  let rooms = 0;
  for (let s = 0; s < 16; s++) for (const wide of [false, true]) { const w = careless(s, { wide }, (q) => { if (q.room) assert.ok(q.me.y < topOf(q.room - 1) + 0.01, `seed ${s}: ${(q.me.y - topOf(q.room - 1)).toFixed(2)} m behind the door of room ${q.room}`); }); rooms += w.room; }
  assert.ok(rooms > 20, `they got through ${rooms} doors: enough to mean something`);
});
test('light things in her way never turn her off the dots', () => {
  const rng = makeRng('dots'), w = begin({ rng, n, options: { ...game.options } }); w.b = w.b.filter((b) => b.k === 'letter').map((b) => ({ ...b, k: 'tin', r: undefined })); w.stands = [];
  const seat = { stick: () => ({ x: 0.45, y: 0.89, len: 1 }), down: (k) => k === 'grip' && seat.on, on: true }, go = () => step(w, { seats: [seat], n, dt: 1 / 60, rng, say() {}, end() {} }); go();
  const v = n.push, pts = path(w, n, -0.45 * v, -0.89 * v, { bounces: 0 }); seat.on = false; let most = 0;
  for (let i = 0; i < 60; i++) { go(); if (Math.hypot(pts.at(-1)[0] - w.me.x, pts.at(-1)[1] - w.me.y) < 0.8) break; most = Math.max(most, Math.min(...pts.map(([x, y]) => Math.hypot(x - w.me.x, y - w.me.y)))); }
  assert.ok(w.tally.tin > 0, 'she hit something'); assert.ok(most < 0.25, `${most.toFixed(2)} m off the dots`);
});
