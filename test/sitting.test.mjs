// A game that goes on winning when the player lets go is told so, and one that waits for the player isn't.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sitting } from '../tools/lib/sitting.mjs';
import { loadGame } from '../tools/lib/open.mjs';
const game = (own) => ({ id: 'sits', title: 'Sits', actions: { go: { kind: 'button', say: 'Go', keys: ['Space'], pad: ['a'], touch: 'right' } }, begin: () => ({ score: 0 }),
  step: (w, { seats, dt }) => { w.score += own * dt + (seats[0].down('go') ? 10 * dt : 0); }, bots: { able: () => ({ go: 1 }) }, score: (r) => r.score });
test('what the world earns by itself is held against the same play with hands on', () => {
  const lazy = sitting(game(10), { seconds: 60 }), fair = sitting(game(0), { seconds: 60 });
  assert.ok(Math.abs(lazy.share - 0.5) < 0.05, `half of it came by itself, said ${lazy.share}`); assert.ok(fair.share < 0.02, `nothing came by itself, said ${fair.share}`); assert.equal(fair.spans, 6);
});
test('no score or no able robot: nothing to say', () => { assert.equal(sitting({ ...game(1), score: null }), null); assert.equal(sitting({ ...game(1), bots: {} }), null); });
test('the pool that once won from a corner has to be played now', async () => { const s = sitting(await loadGame('deep-end'), { ms: 20000 }); assert.ok(s.share < 0.6, `hands off earn ${s.share}`); });
