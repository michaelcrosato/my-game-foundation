// The page that measures games in a real browser can't be opened here, so its two halves are run against a made-up browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code = fs.readFileSync(new URL('../tools/lib/probe-page.js', import.meta.url), 'utf8');

function browser(gapAt) {
  let now = 0, heard = null, frames = 0; const said = [], plays = [];
  const app = { stage: null, sharp: 1, play: (o) => { plays.push(o.seed); g.screen = 'play'; } }, g = { screen: 'title', app, errors: [], late: [], robot() {} };
  const world = { performance: { now: () => now }, document: { visibilityState: 'visible' }, innerWidth: 400, innerHeight: 800, devicePixelRatio: 2, parent: { postMessage: (d) => said.push(d) }, addEventListener: (n, f) => { heard = f; }, setTimeout: (f, ms) => { now += ms; setImmediate(f); }, requestAnimationFrame: (f) => { now += gapAt(++frames); setImmediate(() => f(now)); }, Promise, Math, String, Object, console };
  world.window = Object.assign(world, { __game: g });
  vm.runInNewContext(code, world);
  return { say: (d) => heard({ data: d }), said, plays, g, frames: () => frames };
}

test('the measuring page counts frames, and says where it froze', async () => {
  const b = browser((n) => (n === 200 ? 150 : 1000 / 60));
  await b.say({ probe: true, seconds: 5, robot: 'able' });
  const [d] = b.said; assert.equal(d.probed, true); assert.deepEqual(d.errors, []); assert.equal(d.play.worst, 150);
  assert.equal(d.play.slow.length, 1); assert.ok(d.play.slow[0].at > 1 && d.play.slow[0].at < 3); assert.ok(d.play.fps > 55 && d.play.fps < 60); assert.deepEqual(b.plays, [7]);
});

test('the measuring page passes on why a game cannot start, and leaves other messages alone', async () => {
  const b = browser(() => 16); b.g.screen = 'cannot'; b.g.app.data = { why: 'No WebGPU' };
  await b.say({ other: 1 }); assert.equal(b.said.length, 0);
  await b.say({ probe: true, seconds: 5, robot: 'able' }); assert.deepEqual([...b.said[0].errors], ['No WebGPU']);
});
