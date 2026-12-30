// tools/check.mjs plays in several processes, looks from others, and says each thing as soon as it knows it. None of that may lose a fault.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { playsOf } from '../tools/lib/plays.mjs';

test('every fault put into a game is said once, with every place it shows', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/faulty', '--at', 'laptop,phone-up'], { encoding: 'utf8' }), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  assert.equal(r.status, 1); has(/^FAIL  There is no GAME\.md/m); has(/^FAIL  Started with \{"level":1\}, a number breaks at world\.x\./m); has(/^FAIL  Started with \{"level":2\}, the able robot never reaches an end/m);
  has(/^FAIL  A robot that just holds everything down wins 8 of 8/m); has(/^FAIL  A robot that ignores the main idea does as well/m); has(/^FAIL  A play saved in the middle doesn't go on the same\. Saved after 2 s, world\.posts\[0\]\.n is 120, not 13\d /m); has(/^LOOK  The game's own title never offers the play that was kept/m); has(/^LOOK  No view shows the title with a play kept/m); has(/^robots: able 8\/8 won, 8\/8 ended; idle 0\/8 won/m);
  has(/^FAIL  phone-up, view broken: Error: a picture that breaks/m); has(/^FAIL  laptop: "Words that leave" runs off the screen\.  \[view first\]/m); has(/in more places than said above:[^]*laptop: "Words that leave" runs off the screen\.  \[view first; view second/);
  const lines = said.split('\n').filter((l) => /^(FAIL|LOOK)/.test(l) && !/;/.test(l.match(/\[.*\]$/)?.[0] ?? '')); assert.equal(new Set(lines).size, lines.length, 'nothing is said twice'); has(/\n\d+ to fix, \d+ to look at\.\n$/);
});
test('a play that is taken up again: a show that counted events is found out, and a title whose first choice would lose it', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/tally', '--quick', '--at', 'laptop,tv'], { encoding: 'utf8' }), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  has(/^LOOK  Taken up again, the play in view play says "0 coins" where it said "12 coins"/m); has(/^LOOK  The title offers the kept play, but its first choice is "play"/m); assert.doesNotMatch(said, /never offers|No view shows|saved in the middle|crashed/);
});
test('plays in other processes are the plays they would be here, and a play that breaks says so', async () => {
  const all = playsOf('test/fixtures/posts', { many: 2 }), o = { seed: 'c1', bot: 'idle', seconds: 30, score: true }, [a, b, c] = await Promise.all([all.play(o), all.play({ ...o, seed: 'c2' }), all.play(o)]);
  assert.deepEqual({ ...a, ms: 0 }, { ...c, ms: 0 }); assert.equal(a.steps, 1800); assert.equal(b.over, false);
  const waiting = [1, 2, 3, 4].map((seed) => all.play({ ...o, seed })); all.close(); assert.deepEqual(await Promise.all(waiting), [null, null, null, null], 'closed, it answers for what was left');
  const bad = playsOf('test/fixtures/faulty', { many: 1 }), go = { seed: 1, bot: 'able', seconds: 10 }; await assert.rejects(bad.play({ ...go, options: { level: 3 } }), /a rule that breaks/); assert.equal((await bad.play(go)).won, true, 'and the next goes on'); bad.close();
});
test('late says which level is the wall, and a game played together is not asked who won', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/posts', '--at', 'laptop'], { encoding: 'utf8' }), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  has(/^late, .*: the first 16\/16 won in 1\d s \(1\d\); level 1 \d\/5 won in \d+ s \(1\d\)\. In brackets, able\. Hardest for it is level 1: it .*\.$/m); has(/^LOOK  level 1 is the wall: it may be too hard for new hands: late .* After practice: 5 of 5 in 1\d s\./m); assert.doesNotMatch(said, /The first start may/);
  has(/^2 together: 8 of 8 won, 8 ended$/m); assert.doesNotMatch(said, /who won|equal robots|kept|saved in the middle/);
});
test('many plays at once, a new player\'s hands among them, and a time limit that says what was left out', () => {
  const play = (...a) => spawnSync(process.execPath, ['tools/play.mjs', 'test/fixtures/posts', ...a], { encoding: 'utf8' }).stdout, all = play('--with', 'tries', '--seeds', '3');
  assert.match(all, /^as it starts · able: 3 of 3 ended, 3 won.*\n  falls: 0\.0 to 0\.0, middle 0\.0/m); assert.match(all, /^level 1 · late: \d of 3 ended/m); assert.doesNotMatch(all, /Time was up/);
  assert.match(play('--bot', 'idle', '--seeds', '100000', '--limit', '1'), /Time was up after 1 s: \d+ of 100000 plays were left out\./);
});
