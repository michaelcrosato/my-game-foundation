// What three.js builds the first time it draws a thing holds the picture up on a real card. It is built behind the loading screen, and what isn't is counted.
// Drawn with WebGPU in software: a few seconds, and nothing here says how fast a real card is.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lateBuilds } from '../tools/lib/late.mjs';
import { openGame } from '../tools/lib/open.mjs';

const GAME = 'test/fixtures/late', about = (l) => l.map((x) => `${x.t.toFixed(2)} ${x.what}`).join('\n');
after(() => setTimeout(() => process.exit(process.exitCode ?? 0), 200));               // the software card would keep this process open
const small = { w: 320, h: 180, dpr: 1, device: 'keys' };

test('what comes up in the middle of play is counted, with its moment and its name', async () => {
  const { play, errors } = await lateBuilds(GAME, { seconds: 5, warm: false }), at = (name) => play.find((x) => x.what.startsWith(name) && x.pipeline)?.t;
  assert.deepEqual(errors, []);
  for (const [name, t] of [['pane', 1], ['flock', 1.5], ['the shadow of flock', 1.5], ['far', 2], ['bolt', 2.5]]) assert.ok(at(name) >= t && at(name) < t + 0.15, `${name} at ${at(name)}, not ${t}\n${about(play)}`);
  assert.ok(play.some((x) => x.what.startsWith('floor') && x.t > 3), `a lamp makes everything it shines on new\n${about(play)}`);
});
test('built behind the loading screen, none of it is late: hidden, unseen, in shadow, made when needed, or lit by another lamp', async () => {
  const { play, title, built, errors } = await lateBuilds(GAME, { seconds: 5 }); assert.deepEqual(errors, []);
  assert.equal(about(play), ''); assert.equal(title.length, 0); assert.ok(built > 8, `${built}`);
});
test('the rehearsal leaves no trace: the stage is as it was, nothing is saved, and the picture is the one it would have been', async () => {
  const look = async (warm) => { const { env, app } = await openGame(GAME, small, { warm }); env.run(app, 2); const scenes = [], { draw } = app.stage; app.stage.draw = function (s, c) { scenes.push(s); draw.call(this, s, c); }; await app.openView('all'); env.run(app, 1); const p = await env.picture(), left = []; scenes[0].traverse((o) => left.push([o.name, o.visible, o.frustumCulled, o.layers.mask])); return { app, px: p.getContext('2d').getImageData(0, 0, p.width, p.height).data, left }; };
  const a = await look(false), b = await look(true); assert.ok(a.px.length > 1000); let off = 0; for (let i = 0; i < a.px.length; i++) off = Math.max(off, Math.abs(a.px[i] - b.px[i])); assert.ok(off <= 2, `the pictures differ by ${off}`);
  assert.deepEqual(a.left, b.left); assert.equal(b.app.screen, 'play'); assert.ok(!b.app.demo && !b.app.sound.deaf && !Object.hasOwn(b.app.store, 'write'));
});
test('a game that saves in its show saves nothing while it rehearses, and one that breaks there still starts', async () => {
  const { default: game } = await import('./fixtures/late/game.js'), { show } = game, drew = []; let breaks = false;
  game.show = async (app, ...a) => { const s = await show(app, ...a), { draw } = s; s.draw = (w, ...b) => { if (breaks && w) throw new Error('not yet'); drew.push(!!app.demo); if (app.demo) assert.ok(app.store.save('town', 1, 'overwritten')); draw(w, ...b); }; const { bolt } = s.on; s.on.bolt = (...b) => { app.seen = 9; bolt(...b); }; return s; };
  try {
    const { app } = await openGame(GAME, small, { warm: true, quiet: true }); assert.ok(drew.filter(Boolean).length > 20, 'the robots played'); assert.equal(app.store.load('town', 1), null); assert.ok(!('seen' in app), 'nor is it the player who got so far'); assert.equal(app.screen, 'title');
    breaks = true; await assert.rejects(openGame(GAME, small, { warm: true, quiet: true }), /not yet/, 'the tools are told');
  } finally { game.show = show; }
});
test('the check says what is built in the middle of play, when, and what to do about it', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/later', '--at', 'laptop', '--quick'], { encoding: 'utf8' }), has = (word) => assert.match(r.stdout, word, r.stdout + r.stderr);
  has(/^built: \d+ pipelines behind the loading screen, \d+ in the first \d s of play/m); has(/^LOOK  Built in the middle of play, where a real card stands still .*: 2\.5 s bolt \(Box, 24 points, Basic\); 3\.0 s .*stage\.ready/m);
});
