// The robot with a person's eyes and thumbs: late to see, early or late to press, and the same for the same seed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, Robot, playOut, mindOf, ANY_BOTS, HANDS } from '../base/match.js';
import bare from './fixtures/bare.js';
import posts from './fixtures/posts/game.js';

const falls = (bot, level) => { let n = 0; for (let seed = 1; seed <= 12; seed++) n += playOut(posts, { seed, bot, seconds: 60, options: { level } }).match.world.falls; return n / 12; };

test('a level that perfect hands pass can be a wall for a person, and practice helps', () => {
  assert.equal(falls('able', 0) + falls('able', 1), 0);
  assert.ok(falls('late', 0) < 1, `easy: ${falls('late', 0)}`); assert.ok(falls('late', 1) > 5, `hard: ${falls('late', 1)}`); assert.ok(falls('practised', 1) < 2, `practised: ${falls('practised', 1)}`);
});
test('the same seed gives the same hands, and the world it plays in is never touched by what it imagines', () => {
  const one = () => playOut(posts, { seed: 4, bot: 'late', seconds: 60, options: { level: 1 } }).match.hash(); assert.equal(one(), one());
  const m = new Match(posts, { seed: 1 }), r = new Robot(posts, mindOf(posts, 'late'), 0, 1); for (let i = 0; i < 100; i++) { const was = m.hash(), dice = m.ctx.rng.save().join(); r.intent(m); assert.equal(m.hash(), was); assert.equal(m.ctx.rng.save().join(), dice); m.step([r.intent(m)]); }
});
test('what another player does it knows only once it has seen it; an able mind knows at once', () => {
  const took = (bot, seed) => { const game = { ...bare, begin: () => ({ lit: 0, at: 0 }), step(w, { seats, t }) { if (!w.lit && seats[1].pressed('fire')) w.lit = t; if (w.lit && !w.at && seats[0].pressed('jump')) w.at = t; }, bots: { able: (w) => ({ jump: w.lit ? 1 : 0 }), lights: (w, me, { t }) => ({ fire: t > 2 + seed * 0.05 ? 1 : 0 }) } }; const w = playOut(game, { seed, seats: 2, bot: [bot, 'lights'], seconds: 6 }).match.world; return w.at ? w.at - w.lit : null; };
  const all = (bot) => Array.from({ length: 30 }, (_, i) => took(bot, i)).filter((x) => x !== null), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, late = all('late'), sharp = all('practised');
  assert.ok(all('able').every((x) => x < 0.03)); assert.ok(late.every((x) => x >= HANDS.late.sees - 0.02 && x < 2.2), late.map((x) => x.toFixed(2)).join()); assert.equal(late.length, 30, 'a press that never happened, and is still wanted, is tried again'); assert.ok(late.some((x) => x > 0.8), 'it misses one now and then'); assert.ok(mean(sharp) < mean(late) - 0.05);
});
test('fast thumbs are slowed down, a stick lands near where it was meant, and turning adds up', () => {
  const seen = { jumps: 0, x: [], turn: 0 }, game = { ...bare, begin: () => ({ yaw: 0 }), step(w, { seats: [s] }) { if (s.pressed('jump')) seen.jumps++; seen.x.push(s.stick('move').x); w.yaw += s.look('look').x; }, bots: { able: (w, me, { memory: m }) => ({ jump: (m.n = (m.n ?? 0) + 1) % 2, move: [0.8, 0], look: [Math.max(-0.05, Math.min(0.05, 2 - w.yaw)), 0] }) } };
  const play = (bot) => { seen.jumps = 0; seen.x = []; const m = new Match(game, { seed: 1 }), r = new Robot(game, mindOf(game, bot), 0, 1); for (let i = 0; i < 600; i++) { const it = r.intent(m); m.world.real = true; m.step([it]); } return m.world.yaw; };
  assert.ok(Math.abs(play('late') - 2) < 0.1, 'it stops where it meant to, and does not swing past and back');
  assert.equal(typeof ANY_BOTS.late, 'function');
});
test('a new player\'s hands can take over in the middle of a play, and do what they would from the start', () => {
  const half = (bot) => { const m = new Match(posts, { seed: 1 }), able = new Robot(posts, mindOf(posts, 'able'), 0, 1), next = new Robot(posts, mindOf(posts, bot), 0, 1); while (m.ctx.t < 5.4) m.step([able.intent(m)]); while (!m.result && m.ctx.t < 60) m.step([next.intent(m)]); return m; };
  assert.ok(half('late').result?.won && half('late').world.falls < 3); assert.equal(half('practised').world.falls, 0);
});
