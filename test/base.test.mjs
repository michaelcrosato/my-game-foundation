import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../base/rng.js';
import { Clock, Blend } from '../base/clock.js';
import { Match, playOut, badNumber, hashOf } from '../base/match.js';
import { Store } from '../base/store.js';
import { nearest } from '../base/menu.js';
import bare from './fixtures/bare.js';

test('random: same seed, same numbers; a fork leaves its parent alone; fair', () => {
  const a = makeRng('x'), b = makeRng('x'); assert.deepEqual(Array.from({ length: 5 }, a), Array.from({ length: 5 }, b)); assert.notEqual(makeRng('y')(), makeRng('x')());
  const before = a.save(); a.fork('sound')(); assert.deepEqual(a.save(), before);
  let sum = 0; const r = makeRng(3), six = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 60000; i++) { sum += r(); six[r.int(6)]++; } assert.ok(Math.abs(sum / 60000 - 0.5) < 0.01); for (const n of six) assert.ok(Math.abs(n - 10000) < 400);
  assert.deepEqual(r.shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});
test('clock: whole steps whatever the frame rate, and a long stall drops time instead of racing', () => {
  for (const fps of [30, 60, 75, 144, 240]) { let n = 0; const c = new Clock({ step: () => n++ }); for (let i = 0; i < fps * 10; i++) c.advance(1 / fps); assert.ok(Math.abs(n - 600) <= 1, `${fps} fps gave ${n}`); }
  let n = 0; const c = new Clock({ step: () => n++ }); c.advance(5); assert.equal(n, 6); assert.equal(c.left, 0);
});
test('blend sits between two steps', () => { const b = new Blend(); b.keep('a', [0]); b.keep('a', [10]); assert.deepEqual(b.at('a', 0.25), [2.5]); });
test('a match is the same every time, and can be saved in the middle', () => {
  const a = playOut(bare, { seed: 5, seconds: 5 }), b = playOut(bare, { seed: 5, seconds: 5 }), c = playOut(bare, { seed: 6, seconds: 5 });
  assert.equal(a.match.hash(), b.match.hash()); assert.notEqual(a.match.hash(), c.match.hash());
  const half = playOut(bare, { seed: 5, seconds: 2 }).match, back = Match.load(bare, half.save()); assert.equal(back.hash(), half.hash());
  back.step([]); half.step([]); assert.equal(back.hash(), half.hash());
});
test('an event keeps its own name, whatever the data calls itself', () => {
  const game = { ...bare, step(w, { say }) { say('caught', { name: 'Ada', by: 2 }); } }; assert.deepEqual(new Match(game).step([]), [{ name: 'caught', by: 2 }]);
});
test('a world with a broken number is found, with the place', () => { assert.equal(badNumber({ a: [{ x: 1 }, { x: NaN }] }), 'world.a[1].x'); assert.equal(badNumber({ a: 1 }), null); assert.notEqual(hashOf({ a: 1 }), hashOf({ a: 2 })); });
test('saves are brought up to date step by step, and a browser that refuses storage is no crash', () => {
  const box = new Map(), env = { localStorage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: (k) => box.delete(k) } }, s = new Store(env, 'g');
  s.save('run', 1, { gold: 5 }); assert.deepEqual(s.load('run', 3, { 2: (d) => ({ coins: d.gold }), 3: (d) => ({ ...d, hats: [] }) }), { coins: 5, hats: [] }); assert.equal(s.load('run', 3, { 3: (d) => d }), null);
  const no = new Store({ get localStorage() { throw new Error('denied'); } }, 'g'); no.save('run', 1, { a: 1 }); assert.deepEqual(no.load('run', 1), { a: 1 }); assert.equal(no.kept, false);
});
test('menu focus goes straight before it goes near, and wraps', () => {
  const g = (id, x, y) => ({ id, x, y, w: 100, h: 40 }), a = g('a', 0, 0), b = g('b', 0, 50), c = g('c', 200, 40), d = g('d', 0, 100);
  assert.equal(nearest(a, [a, b, c, d], 'down').id, 'b'); assert.equal(nearest(a, [a, b, c, d], 'right').id, 'c'); assert.equal(nearest(d, [a, b, c, d], 'down').id, 'a');
});
