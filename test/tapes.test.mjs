// Hands instead of robots: a play that was played by hand is kept, and plays wherever a robot can. It is only worth it if it is the very same play.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { standIn } from '../tools/lib/stand-in.mjs';
import { App } from '../base/app.js';
import { Match, Robot, mindOf, playOut, playerOf } from '../base/match.js';
import { spotOf } from '../base/input/seat.js';
import { makeRng } from '../base/rng.js';
import { takeDown, followed, lineOf, short, tapeNews, wordsIn } from '../tools/lib/tapes.mjs';
import { ROOT, loadGame, takeUp, tapesOf } from '../tools/lib/open.mjs';
import { playAs, runFor } from '../tools/lib/eyes.mjs';
import bare from './fixtures/bare.js';

/** A field with a rival who thinks for itself, dice, a stick, buttons and a pointer that means a place in the world. */
const field = {
  ...bare, id: 'field', options: { size: 3 }, optionsFor: (app) => ({ tall: app.h > app.w }), seats: { most: 2, fill: 2 }, clips: {}, linger: 0.1, lasts: 60,
  actions: { move: { kind: 'stick', keys: 'WASD', pad: 'left', touch: 'stick', say: 'Move' }, jump: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Jump' }, point: { kind: 'point', mouse: true, pad: 'right', touch: { tap: true }, say: 'Point' } },
  begin: ({ rng, options }) => ({ x: 0, y: 0, luck: rng(), jumps: 0, foe: 0, size: options.size, tall: options.tall ?? false, hand: 0 }),
  step(w, { seats: [me, foe], rng, dt, t, say, end }) {
    const m = me.stick('move'); w.x += m.x * dt * (1 + rng() * 0.1); w.y += m.y * dt; w.foe += foe.stick('move').x * dt; w.hand += me.point('point')?.at?.x ?? 0;
    if (me.pressed('jump')) { w.jumps++; w.x += w.luck * 0.1; say('jump'); } if (w.x > w.size) end({ won: true, score: w.jumps }); if (t > 60) end({ won: false });
  },
  bots: { able: () => ({ move: [1, 0] }), slow: (w, me, { rng }) => ({ move: [rng() * 0.5, 0] }) },
  views: { start: { seconds: 1, bot: 'able' }, late: { seed: 5, seconds: 2, bot: 'slow', set: (w) => { w.x = 1; } } },
  show: async (app, stage) => { app.devices.seats[0].project = (u, v) => ({ x: (u - 0.5) * (app.w / 100), z: (v - 0.5) * (app.h / 100) }); return { on: {}, draw() { stage.begin(); } }; },
};
const open = async (game = field, { w = 1280, h = 720 } = {}) => { const env = await standIn({ w, h }); env.warned = []; env.console = { warn: (t) => env.warned.push(t), error: () => {} }; const app = new App({ ...game }, { env, root: env.root, stamp: 'one' }); app.byHand = true; await app.open(); return { env, app, deck: takeDown(app, { at: 'laptop' }) }; };
/** Hands on the keys and the mouse, with a menu in between. */
const fiddle = (env, app, seconds, rng = makeRng('fiddle')) => { for (let i = 0; i < seconds * 60 && app.screen !== 'over'; i++) { if (i % 11 === 0) env.key('KeyD', rng() < 0.8); if (i % 13 === 0) env.key('KeyS', rng() < 0.3); if (i % 17 === 0) env.key('Space', rng() < 0.5); if (i % 5 === 0) env.mouse.move(rng() * 1280, rng() * 720); if (i === 70) { app.pause(); env.run(app, 5); app.resume(); } env.run(app); } };

test('a kept play is the very same play: by a robot\'s name, in a view, on another screen, for the seat of a player', async () => {
  const { env, app, deck } = await open(); app.play({ seed: 'mine', options: { size: 2 } }); fiddle(env, app, 30); assert.equal(app.match.result?.won, true);
  const kept = JSON.parse(JSON.stringify(deck.give())), hash = app.match.hash(); assert.equal(kept.hash, hash); assert.deepEqual([kept.seed, kept.options, kept.seats, kept.at, kept.end.won, kept.actions], ['mine', { size: 2, tall: false }, 1, 'laptop', true, { move: 'stick', jump: 'button', point: 'point' }]);
  const game = { ...field, tapes: { first: kept } }, r = playOut(game, { bot: 'tape:first', seed: 'another', options: { size: 9 }, seconds: 60 }); assert.equal(r.match.hash(), hash, 'it brings its own start'); assert.equal(r.over, true);
  const f = followed(game, 'first'); assert.equal(f.same, true); assert.equal(lineOf(f, true), null); assert.match(lineOf(f, false), /still the same play/);
  const phone = await open({ ...game, views: { end: { bot: 'tape:first', seconds: 99, screen: 'over' }, mid: { bot: 'tape:first', until: (w) => w.jumps === 2 } } }, { w: 390, h: 844 });
  await phone.app.openView('end'); assert.equal(phone.app.match.hash(), hash); assert.equal(phone.app.data.won, true); await phone.app.openView('mid'); assert.equal(phone.app.match.world.jumps, 2);
  await phone.app.openView('tape:first'); assert.equal(phone.app.match.hash(), hash, 'a tape is a view of its own, of its end'); await phone.app.openView('tape:first', false, 1); assert.equal(phone.app.match.tick, 60);
  takeUp(phone.env, phone.app, 'touch'); const up = playAs(phone.app, { bot: 'tape:first' }); runFor(phone.env, phone.app, 60); up(); assert.equal(phone.app.match.hash(), hash, 'in the player\'s own seat'); assert.deepEqual(phone.app.errors, []);
  await assert.rejects(phone.app.openView('tape:second'), /no tape "second"\. There are: first/);
});
test('played on from a view or from a tape, it is kept from the start, with what the view had put into the world', async () => {
  const { env, app, deck } = await open(); await app.openView('late'); assert.equal(app.match.tick, 120); fiddle(env, app, 0.5); const kept = JSON.parse(JSON.stringify(deck.give())); assert.equal(kept.view, 'late'); assert.equal(kept.seed, 5); assert.equal(kept.seconds, 2.5); assert.equal(kept.end, null);
  const game = { ...field, tapes: { on: kept } }; assert.equal(followed(game, 'on').same, true);
  const more = await open(game); await more.app.openView('tape:on'); assert.equal(more.app.match.hash(), kept.hash); fiddle(more.env, more.app, 0.5, makeRng('more')); const longer = more.deck.give(); assert.equal(longer.seconds, 3); assert.equal(longer.view, 'late'); assert.equal(followed({ ...field, tapes: { longer } }, 'longer').same, true);
});
test('the play before the newest can still be kept, and what can\'t be kept says why', async () => {
  const { env, app, deck } = await open(); assert.throws(() => deck.give(), /No play has begun yet/); app.play({ seed: 1 }); assert.throws(() => deck.give(), /only just begun/); fiddle(env, app, 1); const { hash } = deck.give(); app.play({ seed: 2 }); env.run(app, 5);
  assert.equal(deck.give(1).hash, hash); assert.throws(() => deck.give(2), /no play 2 before/); app.quit(); env.run(app, 2); app.goOn({ paused: false }); env.run(app, 5); assert.throws(() => deck.give(), /taken up again/);
});
test('other rules: it is played all the same, and one line says how far it is the same and whether it still gets there', async () => {
  const { env, app, deck } = await open(); app.play({ seed: 3, options: { size: 8 } }); fiddle(env, app, 40); const kept = JSON.parse(JSON.stringify(deck.give())), tapes = { first: kept }; assert.ok(kept.end.won && kept.seconds > 5);
  const slower = { ...field, tapes, step(w, c) { field.step(w, c); if (c.t > 5.5 && c.tick % 2) { w.mud = 1; c.say('mud'); } } }, a = followed(slower, 'first'); assert.equal(a.along, 5); assert.equal(short(a), false); assert.match(lineOf(a, false), /^tape first: the rules have changed since it was kept\. It is the same play for 5 s, then another\. It gets as far as it did: won at 0:\d\d then, won at 0:\d\d now\.$/);
  const walled = { ...field, tapes, step(w, c) { field.step(w, c); if (w.x > 2) { w.x = 2; if (c.tick % 30 === 0) c.say('wall'); } } }, b = followed(walled, 'first'); assert.equal(short(b), true); assert.match(lineOf(b, false), /no longer gets as far: it was won at 0:\d\d, now it is not over by 0:\d\d\. Play it again and keep it\.$/); assert.match(lineOf(b, true), /the rules are the same, but .* Something besides the seed/);
  const button = { ...field, tapes, actions: { duck: { keys: ['KeyC'], pad: ['Pad1'], touch: { size: 'small' }, say: 'Duck' }, ...field.actions } }; assert.equal(followed(button, 'first').same, true, 'a new button was never pressed');
});
test('a clip can play a tape, and begin in the middle of it', async () => {
  const { env, app, deck } = await open(); app.play({ seed: 3, options: { size: 4 } }); fiddle(env, app, 3); const kept = deck.give();
  const v = await open({ ...field, tapes: { three: kept }, clips: { hop: { bot: 'tape:three', from: 2, seconds: 2 } } }); v.env.run(v.app); v.app.startDemo('hop'); assert.equal(v.app.match.tick, 120); v.env.run(v.app, 60); assert.equal(v.app.match.tick, 180); assert.equal(v.app.match.hash(), kept.hash); assert.deepEqual(v.app.errors, []);
  assert.deepEqual(wordsIn([{ bot: 'tape:a' }, { bot: ['tape:b', 'able'], kept: { bot: 'tape:c' } }, 'tape:a', { bot: 'able', asked: { ghost: { seconds: 3 } } }]), ['a', 'b', 'c']); assert.equal(playerOf({ tapes: { x: { end: null }, y: { end: {} } } }), 'tape:y'); assert.equal(playerOf(field), 'able'); assert.equal(playerOf({}), null);
});
test('sit.mjs keeps a play beside the game, and the pictures and plays use it', () => {
  // a folder of its own, as deep as a game's, since the toy imports from the shelf
  const home = path.join(ROOT, 'out', 'try-tapes', `stack-${process.pid}`), id = path.basename(home), run = (tool, ...a) => { const r = spawnSync(process.execPath, [`tools/${tool}.mjs`, ...a], { cwd: ROOT, encoding: 'utf8' }); return r.stdout + r.stderr; };
  fs.rmSync(home, { recursive: true, force: true }); fs.cpSync(path.join(ROOT, 'test/fixtures/stack'), home, { recursive: true }); const sit = (...a) => run('sit', ...a), name = `${id}-laptop`;
  try {
    assert.match(sit('open', home), /is open/); assert.match(sit('keep', name, 'first'), /No play has begun yet/); sit('do', name, 'tap Enter, wait 1, click 0.2 0.7, mouse 0.5 0.4, down Mouse0, wait 0.5, mouse 0.6 0.4, up Mouse0, wait 4');
    const said = sit('keep', name, 'first'); assert.match(said, /tapes\/first\.json: \d\.\d s, not over, \d+ letters\. Played back, it comes to the very same world\./); assert.match(sit('keep', name, 'no/way'), /one word/); assert.match(sit('do', name, 'view tape:first 1'), /\.png/); sit('end', name);
    const kept = tapesOf(home).first; assert.equal(kept.at, 'laptop'); assert.ok(kept.options.wide > 1.7, 'what the screen decided goes along');
    assert.match(run('shot', home, 'tape:first', '--at', 'phone-up'), /1 pictures/); assert.match(run('play', home, '--bot', 'tape:first', '--seeds', '5'), /^tape:first: 1 of 1 ended/m);
    // a clip that asks for a tape has it in the built page; one that isn't there stops the build
    const file = path.join(home, 'game.js'), clip = (word) => { fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/clips: \{ .*? \} \}/, `clips: { mine: { seconds: 2, bot: 'tape:${word}' } }`)); return run('build', home); };
    assert.match(clip('second'), /There is no tape "second"\. There are: first/); assert.match(clip('first'), /Opened it and started a play: no errors/); assert.ok(fs.readFileSync(path.join(ROOT, 'out', `${id}.html`), 'utf8').includes(kept.tape));
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('gravity: { v: 20', 'gravity: { v: 9')); assert.match(run('play', home, '--bot', 'tape:first'), /^tape first: the rules have changed since it was kept\. It is the same play for/m);
    sit('open', home); assert.match(sit('do', name, 'view tape:first 1'), /^tape first: the rules have changed since it was kept\./m);
  } finally { sit('end', name); fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(path.join(ROOT, 'out', id), { recursive: true, force: true }); fs.rmSync(path.join(ROOT, 'out', `${id}.html`), { force: true }); }
});
test('a robot can name a place in the world, and it is pointed at there on any screen', async () => {
  const at = { x: 1.2, z: -2 }, bots = { able: () => ({ point: { at } }), idle: () => ({}) }, seen = [], game = { ...field, bots, seats: { most: 1 }, step(w, { seats: [me] }) { seen.push(me.point('point')); } };
  const r = playOut(game, { bot: 'able', seconds: 0.1 }); assert.deepEqual(seen.at(-1).at, at); assert.ok(r); const late = playOut(game, { bot: 'late', seconds: 2 }); assert.ok(late && Math.abs(seen.at(-1).at.x - 1.2) < 0.2, 'with a person\'s hands too');
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const { env, app } = await open(game, { w, h }); app.play({ seed: 1 }); app.env.__game.robot('able'); env.run(app, 3); const p = seen.at(-1); assert.ok(Math.abs(p.at.x - 1.2) < 0.01 && Math.abs(p.at.z + 2) < 0.01, `${w}: ${JSON.stringify(p)}`); assert.ok(Math.abs(p.x - (0.5 + 120 / w)) < 0.01, 'and the pointer is where that is on this screen');
    app.env.__game.robot(null); const up = playAs(app, { bot: 'able', seed: 1 }); env.run(app, 90); up(); const q = seen.at(-1); assert.ok(Math.abs(q.at.x - 1.2) < 0.02 && Math.abs(q.at.z + 2) < 0.02, `in the player's seat, ${w}: ${JSON.stringify(q)}`);
  }
  assert.equal(spotOf(() => null, at), null); const edge = spotOf((x, y) => ({ x, z: y }), { x: 5, z: 0.25 }); assert.ok(edge.x === 1 && Math.abs(edge.y - 0.25) < 0.01, 'what is off the picture is pointed at from its edge');
});
test('a view whose until changes the world says so, instead of showing another play', async () => {
  const views = { good: { seconds: 5, bot: 'able', until: (w) => w.x > 1 }, bad: { seconds: 5, bot: 'able', until: (w) => { w.jumps++; return w.x > 1; } }, once: { seconds: 5, bot: 'able', until: (w) => w.x > 1 && (w.jumps = 9) } }, { app, env } = await open({ ...field, views });
  await app.openView('good'); assert.ok(app.match.world.x > 1); assert.deepEqual(env.warned, []); await assert.rejects(app.openView('bad'), /View "bad": its until\(\) changes the world/); await assert.rejects(app.openView('once'), /View "once": its until\(\) changes the world/);
  const { app: other, env: there } = await open({ ...field, views, show: async (a) => ({ on: {}, draw(w) { if (w) w.jumps += 1; } }) }); await other.openView('good'); assert.match(there.warned.join(), /show\.js changes the world while it draws/);
});
test('a typeface without a metadata.json gets its name from its style sheet, or from what was asked for', () => {
  // an npm that hands out what we put there: nothing is fetched
  const dir = fs.mkdtempSync(path.join(ROOT, 'out', 'face-')), bin = path.join(dir, 'bin'), game = path.join(dir, 'game'); fs.mkdirSync(bin); fs.mkdirSync(game); fs.writeFileSync(path.join(game, 'game.js'), 'export default {};');
  const pack = (files) => { const p = path.join(dir, 'package'); fs.rmSync(p, { recursive: true, force: true }); fs.mkdirSync(path.join(p, 'files'), { recursive: true }); for (const [f, t] of Object.entries({ 'files/dm-sans-latin-400-normal.woff2': 'x', LICENSE: 'OFL', ...files })) fs.writeFileSync(path.join(p, f), t); fs.writeFileSync(path.join(bin, 'npm'), `#!/bin/sh\nwhile [ "$1" != --pack-destination ]; do shift; done\ntar -czf "$2/face.tgz" -C '${dir}' package && echo face.tgz\n`, { mode: 0o755 }); return spawnSync(process.execPath, ['tools/font.mjs', game, 'dm-sans'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } }); };
  try { for (const [files, name] of [[{}, 'Dm Sans'], [{ '400.css': "@font-face { font-family: 'DM Sans'; }" }, 'DM Sans'], [{ 'metadata.json': '{"family":"DM Sans!"}' }, 'DM Sans!']]) { const r = pack(files); assert.equal(r.status, 0, r.stderr); assert.match(fs.readFileSync(path.join(game, 'type/dm-sans-400.js'), 'utf8'), new RegExp(`name: "${name}"`)); } } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('sit.mjs: a robot can take over in the middle, and what is asked for in vain is answered', () => {
  const home = path.join(ROOT, 'out', 'try-tapes', `sit-${process.pid}`), name = path.basename(home), sit = (...a) => { const r = spawnSync(process.execPath, ['tools/sit.mjs', ...a], { cwd: ROOT, encoding: 'utf8' }); return r.stdout + r.stderr; };
  fs.mkdirSync(home, { recursive: true }); const from = JSON.stringify(path.join(ROOT, 'test/fixtures/posts/game.js')); fs.writeFileSync(path.join(home, 'game.js'), `import posts from ${from};\nexport default { ...posts, id: '${name}', views: { half: { seconds: 5.4, bot: 'able' }, never: { bot: 'idle', until: (w) => w.x > 99 } } };\n`);
  try {
    assert.match(sit('open', home, '--as', name), /is open/); assert.match(sit('do', name, 'robot able 1'), /Nobody is playing: this is the title screen\. Start a play before "robot able 1": tap Enter, or view/);
    const said = sit('do', name, 'view half, robot late 3'); assert.match(said, /\.png/); assert.doesNotMatch(said, /ERRORS/); assert.match(sit('do', name, 'robot nobody 1'), /No robot called "nobody"\. There are: able, idle, masher/); assert.match(sit('do', name, 'view never'), /^View "never": its "until" never came true in 60 s/m);
  } finally { sit('end', name); fs.rmSync(home, { recursive: true, force: true }); for (const f of [`${name}.html`, name]) fs.rmSync(path.join(ROOT, 'out', f), { recursive: true, force: true }); }
});
