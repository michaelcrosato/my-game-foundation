// tools/check.mjs plays in several processes, looks from others, and says each thing as soon as it knows it. None of that may lose a fault.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { playsOf } from '../tools/lib/plays.mjs';

test('every fault put into a game is said once, with every place it shows', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/faulty', '--at', 'laptop,phone-up'], { encoding: 'utf8' }), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  assert.equal(r.status, 1); has(/^FAIL  There is no GAME\.md/m); has(/^FAIL  Started with \{"level":1\}, a number breaks at world\.x\./m); has(/^FAIL  Started with \{"level":2\}, the able robot never reaches an end/m);
  has(/^FAIL  A robot that just holds everything down wins 8 of 8/m); has(/^FAIL  A robot that ignores the main idea does as well/m); has(/^robots: able 8\/8 won, 8\/8 ended; idle 0\/8 won/m);
  has(/^FAIL  phone-up, view broken: Error: a picture that breaks/m); has(/^FAIL  laptop: "Words that leave" runs off the screen\.  \[view first\]/m); has(/in more places than said above:[^]*laptop: "Words that leave" runs off the screen\.  \[view first; view second/);
  const lines = said.split('\n').filter((l) => /^(FAIL|LOOK)/.test(l) && !/;/.test(l.match(/\[.*\]$/)?.[0] ?? '')); assert.equal(new Set(lines).size, lines.length, 'nothing is said twice'); has(/\n\d+ to fix, \d+ to look at\.\n$/);
});
test('plays in other processes are the plays they would be here, and a play that breaks says so', async () => {
  const all = playsOf('slow-match', { many: 2 }), o = { seed: 'c1', bot: 'idle', seconds: 30, score: true }, [a, b, c] = await Promise.all([all.play(o), all.play({ ...o, seed: 'c2' }), all.play(o)]);
  assert.deepEqual({ ...a, ms: 0 }, { ...c, ms: 0 }); assert.equal(a.steps, 1800); assert.equal(b.over, false);
  all.close();
  const bad = playsOf('test/fixtures/faulty', { many: 1 }), go = { seed: 1, bot: 'able', seconds: 10 }; await assert.rejects(bad.play({ ...go, options: { level: 3 } }), /a rule that breaks/); assert.equal((await bad.play(go)).won, true, 'and the next goes on'); bad.close();
});
