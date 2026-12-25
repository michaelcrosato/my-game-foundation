// When something new turns up, and what happens when things pile up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playOut } from '../base/match.js';
import { newsOf, longestDull, newsLine, tryHeap } from '../tools/lib/news.mjs';
import bare from './fixtures/bare.js';

const game = { ...bare, begin: () => ({ score: 0, on: [], foes: [] }), step(w, { t, tick, say, end }) {
  if (tick === 60) say('hit', { kind: 'sheep' }); if (tick === 120) say('hit', { kind: 'sheep' }); if (tick === 600) say('hit', { kind: 'ghost' }); if (tick === 1200) w.foes.push({ type: 'moon', x: 1 });
  w.score += w.on.includes('double') ? 2 : 1; if (w.on.includes('bad') && w.on.includes('double')) w.score = NaN; if (t > 50) end({ won: true, score: w.score });
}, heap: { things: ['double', 'dud', 'bad', 'loud'], add: (w, x) => { w.on.push(x); if (x === 'loud') w.score += 100; } }, bots: { able: () => ({}) } };

test('new is a name or a kind that was not there before, and the longest quiet stretch is found', () => {
  const news = newsOf(), r = playOut(game, { seconds: 60, watch: news.watch }), told = news.told(r.seconds), at = Object.fromEntries(told.first);
  assert.ok(Math.abs(at['hit sheep'] - 1) < 0.1 && Math.abs(at['hit ghost'] - 10) < 0.1 && Math.abs(at['type moon'] - 20) < 0.6, JSON.stringify(at));
  assert.deepEqual(told.half, [4, 0]); const [a, b] = longestDull(told, r.seconds); assert.ok(a > 19 && a < 21 && b > 49); assert.match(newsLine(told, r.seconds), /new things: 4 in 0:50/);
});
test('the heap test names what changes nothing and what breaks beside what', async () => {
  const all = { play: async (o) => { const r = playOut(game, o), x = r.match.result; return { heard: r.heard, seconds: r.seconds, score: x?.score ?? 0, numbers: {}, bad: r.bad, ms: 1, steps: r.match.tick }; } };
  const h = await tryHeap(game, all, { piles: 12, seeds: 1 }); assert.deepEqual(h.duds, ['dud', 'bad']); assert.ok(h.broke.length > 0 && h.broke.every((b) => b.things.includes('bad') && b.things.includes('double'))); assert.equal(h.piles, 12);
});
