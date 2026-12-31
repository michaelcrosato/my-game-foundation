// Named views, and the tools that look at them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { standIn } from '../tools/lib/stand-in.mjs';
import { App } from '../base/app.js';
import bare from './fixtures/bare.js';
import posts from './fixtures/posts/game.js';

/** A dot that runs right and says something each half second. The show keeps a spring, a trail and dice of its own, only in draw(). */
const kept = () => { const k = { x: 0, trail: [], puffs: [], frames: 0, late: 0, dice: 0 }; return k; };
const open = async (more = {}) => {
  const seen = kept(), env = await standIn({ w: 640, h: 360 });
  const game = { ...bare, seats: { most: 1 }, begin: () => ({ x: 0, t: 0 }), clips: {},
    step(w, { seats, dt, say, end }) { w.x += seats[0].stick('move').x * dt; w.t += dt; if (Math.round(w.t * 60) % 30 === 0) say('puff'); if (w.t > 20) end({ won: true }); },
    async show(app) { return { on: { puff() { if (app.hurrying) seen.late++; else seen.puffs.push(0); } }, begin() { Object.assign(seen, kept()); }, draw(w, alpha, a, dt) { if (!w) return; seen.frames++; seen.x += (w.x - seen.x) * 0.1; seen.trail.push(w.x); seen.puffs = seen.puffs.map((t) => t + dt); seen.dice += Math.random(); } }; },
    ...more };
  const app = new App(game, { env, root: env.root }); app.byHand = true; await app.open(); return { env, app, seen };
};

test('a view: what the show keeps in draw() is where a player would see it, and the moment is the one that was asked for', async () => {
  const { app, seen } = await open({ views: { run: { seconds: 5, bot: 'able' }, there: { seconds: 9, bot: 'able', until: (w) => w.x > 4 }, short: { seconds: 0.5, bot: 'able' }, end: { screen: 'over', seconds: 99, bot: 'able' } } });
  await app.openView('run'); assert.equal(app.match.tick, 300); assert.equal(seen.frames, 90); assert.ok(Math.abs(seen.x - app.match.world.x) < 0.25 && seen.x < app.match.world.x, `the spring trails a little: ${seen.x}`);
  assert.equal(seen.puffs.length, 3, 'the last second and a half has its puffs'); assert.ok(seen.puffs[0] > 0.9 && seen.puffs[2] < 0.1); assert.equal(seen.late, 7);
  assert.ok(app.rivals[0] === null && !app.quiet && !app.sound.deaf && !app.hurrying, 'and then it is as it was');
  await app.openView('there'); assert.ok(app.match.world.x > 4 && app.match.world.x < 4 + 1.5 / 60, `${app.match.world.x}`);
  await app.openView('short'); assert.equal(app.match.tick, 30); assert.equal(seen.frames, 30);
  await app.openView('end'); assert.equal(app.screen, 'over'); assert.ok(app.data.won);
});
test('a view can show what comes after the end, however long the end screen waits; a game that stops there stays there', async () => {
  const go = async (more) => { const env = await standIn({ w: 640, h: 360 }), app = new App({ ...posts, ...more }, { env, root: env.root }); app.byHand = true; await app.open(); return app; }, app = await go();
  await app.openView('end'); assert.ok(app.match.result.won && app.match.world.rain < 0.05); assert.equal(app.screen, 'play');
  await app.openView('rain'); assert.ok(Math.abs(app.match.world.rain - 3) < 0.05, `${app.match.world.rain}`); assert.equal(app.screen, 'play', 'though a player would have the end screen by now');
  const still = await go({ goesOn: false }); await still.openView('rain'); assert.ok(still.match.result.won && still.match.world.rain < 0.05);
});
test('a view is the same each time, played on or not, and dice in the show too', async () => {
  const { app, seen, env } = await open({ views: { run: { seconds: 5, bot: 'able' } }, bots: { able: (w, me, { rng, memory }) => ({ move: [(memory.way = (memory.way ?? 0) * 0.9 + rng() * 0.1), 0] }) } });
  const once = async (goOn) => { await app.openView('run', goOn); return JSON.stringify([app.match.hash(), seen]); }, a = await once(); assert.equal(await once(), a); assert.equal(await once(true), a);
  const at = app.match.world.x; env.run(app, 60); assert.ok(app.match.world.x > at, 'the robot holds the controls still');
});
test('a show that stops the clock does not stop a view from arriving, and one that slows it gets more frames', async () => {
  const { app, seen } = await open({ views: { run: { seconds: 5, bot: 'able' } } }), draw = app.show.draw;
  app.show.draw = (...a) => { draw(...a); app.clock.scale = 0.5; }; await app.openView('run'); assert.equal(app.match.tick, 300); assert.ok(seen.frames > 170);
  app.show.draw = () => { app.clock.scale = 0; }; await app.openView('run'); assert.equal(app.match.tick, 300);
});
test('quiet: the show draws and nothing is painted; then it is painted again', async () => {
  let ink = '#fff'; const { env, app } = await open({ async show(app, stage) { return { draw() { const c = stage.begin(); c.fillStyle = ink; c.fillRect(0, 0, stage.w, stage.h); } }; } });
  const lit = async () => { const p = await env.picture(); return [...p.getContext('2d').getImageData(5, 5, 1, 1).data].slice(0, 3).join(); };
  app.play({ seed: 1 }); env.run(app); assert.equal(await lit(), '255,255,255');
  ink = '#f00'; app.quiet = true; env.run(app); assert.equal(await lit(), '255,255,255'); app.quiet = false; env.run(app); assert.equal(await lit(), '255,0,0');
});
test('every screen has a picture without a view of its own, the game\'s too', async () => {
  const { app } = await open({ screens: { map(ui) { ui.begin('map'); } } });
  for (const s of ['title', 'settings', 'controls', 'lobby', 'play', 'pause', 'over', 'loading', 'map']) { await app.openView(s); assert.equal(app.screen, s); }
  await assert.rejects(app.openView('nowhere'), /No view called "nowhere"/);
});
test('the picture tool says which view is not there, and takes the others', () => {
  const r = spawnSync(process.execPath, ['tools/shot.mjs', 'test/fixtures/noisy', 'nowhere', 'pause', '--at', 'laptop'], { encoding: 'utf8' });
  assert.equal(r.status, 1); assert.match(r.stderr, /No view called "nowhere"/); assert.doesNotMatch(r.stderr, /CRASHED/); assert.match(r.stdout, /1 pictures/);
});
test('a view that names two robots is a play for two, one with only an until has time to come true, and what can\'t be is said', async () => {
  const { app, env } = await open({ seats: { most: 2 }, bots: { able: () => ({ move: [1, 0] }), idle: () => ({}) }, lasts: 9, step(w, { seats, dt }) { w.x += seats[0].stick('move').x * dt; w.t += dt; w.both = (w.both ?? 0) + (seats[1]?.stick('move').x ?? 0) * dt; }, views: { two: { seconds: 2, bot: ['idle', 'able'] }, there: { bot: 'able', until: (w) => w.x > 4 }, never: { bot: 'idle', until: (w) => w.x > 4 }, three: { seconds: 1, bot: ['able', 'able', 'idle'] }, one: { seconds: 1, seats: 1, bot: ['able', 'idle'] } } }), warned = []; env.console = { warn: (t) => warned.push(t) };
  await app.openView('two'); assert.equal(app.match.people, 2); assert.ok(app.match.world.both > 1.9 && app.match.world.x === 0); await app.openView('there'); assert.ok(app.match.world.x > 4 && app.match.world.x < 4.03); assert.deepEqual(warned, []);
  await app.openView('never'); assert.equal(Math.round(app.match.ctx.t), 9); assert.match(warned.pop(), /^View "never": its "until" never came true in 9 s/);
  await app.openView('three'); assert.match(warned.pop(), /^View "three": it names 3 robots and is a play for 2, so nobody sees idle\. The game seats 2 at most/); await app.openView('one'); assert.match(warned.pop(), /nobody sees idle\. Say seats: 2 in it, or leave seats out/); assert.deepEqual(warned, []);
});
test('a first run is only shared between screens that start the same play', async () => {
  const keys = [], one = async (tall) => { const { app } = await open({ get options() { return { tall }; }, views: { there: { seconds: 9, bot: 'able', until: (w) => w.x > 1 } } }); app.runs = (key, make) => { keys.push(key); return make(); }; await app.openView('there'); };
  await one(true); await one(true); await one(false); assert.equal(keys[0], keys[1]); assert.notEqual(keys[0], keys[2]);
});
