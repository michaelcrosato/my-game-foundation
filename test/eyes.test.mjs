// What the tools see for the player: whether the picture keeps them in it, what lies over them, what comes from nowhere, how loud the ground is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createCanvas } from '@napi-rs/canvas';
import { standIn } from '../tools/lib/stand-in.mjs';
import { groundOf, meanGround } from '../tools/lib/ground.mjs';
import { playAs, runFor, watch } from '../tools/lib/eyes.mjs';
import { App } from '../base/app.js';
import bare from './fixtures/bare.js';

const run = (...a) => spawnSync(process.execPath, a, { encoding: 'utf8' });
const open = async (more) => { const env = await standIn({ w: 1280, h: 720 }), app = new App({ ...bare, seats: { most: 1 }, clips: {}, screens: { play() {} }, ...more }, { env, root: env.root }); app.byHand = true; await app.open(); env.key('KeyQ'); env.key('KeyQ', false); env.run(app, 1); return { env, app }; };

test('the check says where the picture loses the player and what lies over them, and leaves alone what goes along with them', () => {
  const r = run('tools/check.mjs', 'test/fixtures/strays', '--quick', '--at', 'laptop'), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  has(/^FAIL  The picture loses the player, off the bottom\..*\[laptop 2\.0 s from 4\.0 s on, late, seed 1\]$/m); assert.doesNotMatch(said, /off the left/, 'a third of a second is no loss');
  has(/^LOOK  Words, trays or thumbs lie over the player\..*\[laptop 1\d% of the time, "In the way" 1\d%\]$/m); assert.doesNotMatch(said, /"Nan"|"\+5"|"12 points"/);
  has(/^LOOK  Many foes come from outside the picture.*\[laptop \d+ of \d+, the first dart, late, seed 1, 1\.\d s in\]$/m); has(/^eyes, laptop: 2 plays, 0:2\d in all\. The player is outside the picture 2\d% of the time.*--moment late\/1\/5\.\d --at laptop/m);
  has(/^LOOK  The ground is both large and loud: 9\d% of the play is one colour, a red/m);
});
test('the moment the check names can be looked at, and a squint says how loud the ground is', () => {
  const r = run('tools/shot.mjs', 'test/fixtures/strays', '--moment', 'late/1/5', '--at', 'laptop', '--squint'); assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^laptop late-1-5: 9\d% of the picture is one colour, a red\. The three largest are coloured 0\.1\d+: loud/m); assert.match(r.stdout, /2 pictures/);
});
test('the ground: a grey one is quiet, a grass green one is loud, and noise is not flat', () => {
  const paint = (f) => { const c = createCanvas(320, 180), x = c.getContext('2d'); f(x); return groundOf(c); }, all = (x, colour) => { x.fillStyle = colour; x.fillRect(0, 0, 320, 180); };
  const grey = paint((x) => all(x, '#777777')); assert.ok(grey.one === 1 && grey.loud < 0.005 && grey.flat === 1); assert.equal(grey.name, 'grey');
  const grass = paint((x) => { all(x, '#5a9a28'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 160, 90); }); assert.ok(Math.abs(grass.one - 0.75) < 0.02 && grass.loud > 0.1, JSON.stringify(grass)); assert.equal(grass.name, 'green');
  let s = 7; const noisy = paint((x) => { for (let i = 0; i < 320; i += 4) for (let j = 0; j < 180; j += 4) { s = (s * 16807) % 2147483647; x.fillStyle = s % 2 ? '#000' : '#fff'; x.fillRect(i, j, 4, 4); } }); assert.ok(noisy.flat < 0.05);
  assert.equal(meanGround([grey, grass, grass]).name, 'green');
});
// ---- from here on nothing can be painted in this process ----
test('a robot points with the player\'s own pointer: at the place it means where that is in sight, and else at the edge nearest to it', async () => {
  const spot = { kind: 'point', mouse: true, pad: 'left', touch: { tap: true }, say: 'Point' }, seen = { from: 20 }, H = 50;
  // the place is 100 wide and the picture shows 20 of it. Without a show, a robot's 0 to 1 is the whole place
  const { env, app } = await open({ actions: { spot }, begin: () => ({ me: { x: 50, y: 25 } }), step(w, { seats }) { const p = seats[0].point('spot'), at = p?.at ?? (p && { x: p.x * 100, y: p.y * H }); if (at) w.me = { ...at }; }, bots: { able: (w, me, { t }) => ({ spot: [t < 2 ? 0.3 : 0.9, 0.5] }) },
    async show(app) { app.devices.seats[0].project = (u, v) => ({ x: seen.from + u * 20, y: v * H }); return { draw() {} }; } });
  const up = playAs(app, { bot: 'able', seed: 1 }), { pointer } = app.devices.seats[0]; runFor(env, app, 1); assert.ok(Math.abs(app.match.world.me.x - 30) < 0.4 && Math.abs(pointer.x - 0.5) < 0.02, JSON.stringify([app.match.world.me, pointer]));
  runFor(env, app, 2); assert.ok(pointer.x > 0.94, 'it is out of sight to the right'); seen.from = 80; runFor(env, app, 1); assert.ok(Math.abs(app.match.world.me.x - 90) < 0.4, 'and when the picture comes along it goes on to it');
  up(); runFor(env, app, 0.5); assert.ok(app.screen === 'play');
});
test('in 3D a place in the world is found on the glass, with its size', async () => {
  // no graphics card is needed to know where things are: a camera, and a stage that only takes it
  const THREE = await import('three'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(90, 1280 / 720, 0.1, 100), stage = { kind: 'three', THREE, renderer: {}, quiet: false, shape() {}, size() {}, draw() {} }; cam.position.z = 10;
  const { env, app } = await open({ screens: { play(ui, pane) { pane.text('Over there', 640, 360, { size: 60, align: 'center', base: 'middle' }); } }, begin: () => ({ me: { x: -10 } }), step(w, { dt }) { w.me.x += 10 * dt; }, bots: { able: () => ({}) },
    async show(app) { return { draw() { stage.draw(scene, cam); }, hero: () => ({ x: app.match?.world.me.x ?? 0, y: 0, z: 0, r: 1 }) }; } }); app.stage = stage;
  // ten away and a right angle wide, half the picture is 10 high and 17.8 across: it leaves on the right 2.78 s in, and passes under some 280 px of words, 7.8 wide
  const r = watch(env, app, { plays: [{ bot: 'able', seed: 1 }], seconds: 5 }), [l] = r.lost; assert.equal(l.way, 'off the right'); assert.ok(Math.abs(l.t - 2.78) < 0.1, `${l.t}`); assert.ok(Math.abs(r.over.time - 0.9) < 0.3, JSON.stringify(r.over)); assert.equal(r.over.by[0][0], '"Over there"');
});
test('a pointer is taken round the edges as well, and a game that never says who the player is is told so', async () => {
  const spot = { kind: 'point', mouse: true, pad: 'left', touch: { tap: true }, say: 'Point' };
  const game = (hero) => ({ actions: { spot }, begin: () => ({ me: { x: 0, y: 0 } }), step(w, { seats }) { const p = seats[0].point('spot'); w.me = { x: p.x * 1280, y: p.y * 720 - 60 }; }, bots: { able: () => ({ spot: [0.5, 0.5] }) }, async show(app) { return { draw() {}, ...(hero ? { hero: () => app.match?.world.me } : {}) }; } });
  const a = await open(game(true)), r = watch(a.env, a.app, { plays: [{ bot: 'able', seed: 1 }], seconds: 3 }); assert.equal(r.plays, 2); assert.equal(r.lost[0].bot, 'edges'); assert.equal(r.lost[0].way, 'off the top'); assert.ok(r.lost[0].long > 3, 'it hangs sixty pixels above the pointer');
  const b = await open(game(false)); assert.deepEqual(watch(b.env, b.app, { plays: [{ bot: 'late', seed: 1 }], seconds: 3 }), { hero: false, like: 'me' });
});
test('a game seen through the player\'s own eyes is known by its camera, or says so; one that follows or hangs overhead is not', async () => {
  const THREE = await import('three'), walk = { kind: 'stick', keys: 'WASD', pad: 'left', touch: 'stick', say: 'Walk' };
  const seen = async (put, more = {}) => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1280 / 720, 0.1, 100), stage = { kind: 'three', THREE, renderer: {}, quiet: false, shape() {}, size() {}, draw() {} };
    const { env, app } = await open({ actions: { walk }, begin: () => ({ me: { x: 3, z: 9, yaw: 0 } }), step(w, { seats, dt, t }) { w.me.z -= seats[0].stick('walk').len * dt * 3; w.me.yaw = Math.sin(t) * 2; }, bots: { able: () => ({ walk: [0, -1] }) },
      async show(app) { return { draw() { const m = app.match?.world.me; if (m) put(cam, m); stage.draw(scene, cam); }, ...more }; } }); app.stage = stage; return watch(env, app, { plays: [{ bot: 'able', seed: 1 }], seconds: 3 });
  };
  const eyes = (cam, m) => { cam.position.set(m.x + Math.sin(m.z * 4) * 0.05, 1.6, m.z); cam.rotation.set(-0.2, m.yaw, 0, 'YXZ'); };
  assert.deepEqual(await seen(eyes), { hero: false, eyes: true }); assert.deepEqual(await seen((cam, m) => { cam.position.set(m.x, 1.8, m.z + 4); }, { hero: 'eyes' }), { hero: false, eyes: true }); assert.deepEqual(await seen(eyes, { hero: () => null }), { hero: false, eyes: true });
  assert.deepEqual(await seen((cam, m) => { cam.position.set(m.x, 1.8, m.z + 4); }), { hero: false, like: 'me' }, 'over the shoulder'); assert.deepEqual(await seen((cam, m) => { cam.position.set(m.x, 2.9, m.z); cam.rotation.set(-Math.PI / 2, 0, 0); }), { hero: false, like: 'me' }, 'overhead'); assert.deepEqual(await seen((cam) => { cam.position.set(3, 1.6, 9); }), { hero: false, like: 'me' }, 'a camera that stays where the walk began');
});
