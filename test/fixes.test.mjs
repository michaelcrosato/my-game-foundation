// Faults the first four builders ran into, kept from coming back.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { standIn } from '../tools/lib/stand-in.mjs';
import { App } from '../base/app.js';
import { readActions, faultsInActions } from '../base/input/actions.js';
import { playOut, Match } from '../base/match.js';
import { ROOT } from '../tools/lib/open.mjs';
import bare from './fixtures/bare.js';

const open = async (game, o = {}) => { const env = await standIn({ w: 1280, h: 720, ...o }); const app = new App(game, { env, root: env.root }); app.byHand = true; await app.open(); return { env, app }; };

test('one device may leave a job to another action, and only to one that is there', () => {
  const spot = { kind: 'point', mouse: true, pad: { by: 'step' }, touch: { tap: true }, say: 'Spot' }, step = { kind: 'stick', keys: 'WASD', pad: 'left', touch: { by: 'spot' }, say: 'Step' };
  assert.deepEqual(faultsInActions(readActions({ spot, step })), []);
  assert.match(faultsInActions(readActions({ spot })).join(), /doesn't exist/);
  assert.match(faultsInActions(readActions({ spot, step: { ...step, pad: { by: 'spot' } } })).join(), /isn't there/);
});
test('steering with A and D prompts without gaps', async () => {
  const { app, env } = await open({ ...bare, actions: { ...bare.actions, steer: { kind: 'stick', keys: 'Sides', pad: 'right', touch: { auto: 'x' }, say: 'Steer' } } });
  env.key('KeyG'); env.run(app); assert.equal(app.devices.seats[0].prompt('steer').text, 'A D');
});
test('what a phone does by itself: auto with help on, a button with help off', async () => {
  const game = { ...bare, actions: { ...bare.actions, gas: { keys: ['KeyW'], pad: ['Pad7'], touch: { auto: 'it drives itself', size: 'mid' }, say: 'Go' } } }, { app, env } = await open(game, { w: 390, h: 844 });
  app.play({ seed: 1 }); env.finger.down(5, 380, 5); env.finger.cancel(5); env.run(app, 2);
  const seat = app.devices.seats[0], there = () => app.devices.touch.layout.buttons.some((b) => b.name === 'gas');
  assert.equal(seat.sample(1 / 60).auto('gas'), true); assert.equal(there(), false);
  app.set('assists', false); env.run(app, 2); assert.equal(seat.sample(1 / 60).auto('gas'), false); assert.equal(there(), true);
});
test('the computer takes the empty seats, the same way each time', () => {
  const seen = []; const game = { ...bare, seats: { most: 4, fill: 4, rivals: ['able'] }, begin: (c) => ({ people: c.people, count: c.count, moved: [0, 0, 0, 0] }), step(w, { seats }) { seats.forEach((s, i) => { w.moved[i] += s.stick('move').len; }); }, bots: { able: () => ({ move: [1, 0] }), idle: () => ({}) } };
  const r = playOut(game, { bot: 'idle', seconds: 1 }); assert.equal(r.match.world.people, 1); assert.equal(r.match.world.count, 4); assert.equal(r.match.world.moved[0], 0); assert.ok(r.match.world.moved.slice(1).every((v) => v > 30));
  const back = Match.load(game, r.match.save()); assert.equal(back.people, 1); assert.equal(back.count, 4);
});
test('a player who leaves the lobby makes room; the rest move up', async () => {
  const { app, env } = await open({ ...bare, seats: { most: 4 } }); app.lobby(); env.run(app);
  for (const i of [0, 1, 2]) { env.pad(i).set(0); env.run(app); env.pad(i).set(0, 0); env.run(app, 2); }
  const D = app.devices, n = D.seats.length, third = D.seats[2]; assert.ok(n >= 3); D.leave(D.seats[1]);
  assert.equal(D.seats.length, n - 1); assert.equal(third.index, 1); env.pad(1).set(0); env.run(app); assert.equal(D.seats.length, n, 'and can come back');
});
test('a long list scrolls by finger, wheel and focus, and only what is in sight can be picked', async () => {
  let picked = null, seen = null; const rows = Array.from({ length: 20 }, (_, i) => ({ id: `r${i}`, do: () => { picked = i; } }));
  const { app, env } = await open({ ...bare, screens: { title(ui) { ui.begin('title'); seen = ui.list(rows, { x: 100, y: 100, w: 400, h: 300, tall: 50, gap: 10 }, () => {}); } } }); env.run(app, 2);
  assert.deepEqual([seen.from, seen.to, seen.count], [0, 5, 20]);
  env.finger.down(1, 300, 350); env.run(app); env.finger.move(1, 300, 170); env.run(app); env.finger.up(1); env.run(app, 2); assert.equal(seen.from, 3); assert.equal(picked, null, 'a drag picks nothing');
  env.finger.down(2, 300, 110); env.run(app); env.finger.up(2); env.run(app, 2); assert.equal(picked, 3);
  env.mouse.wheel(1); env.run(app, 2); assert.equal(seen.from, 4);
  for (let i = 0; i < 12; i++) { env.key('ArrowDown'); env.run(app); env.key('ArrowDown', false); env.run(app); } const at = rows.findIndex((r) => r.id === app.ui.focus); assert.ok(at >= seen.from && at < seen.to, `${at} in ${seen.from} to ${seen.to}`);
});
test('a sound that breaks is noted once and never stops the game; a steady one fades when play stops', async () => {
  const { app, env } = await open(bare); app.sound.wake(); let steered = 0;
  app.sound.define('bad', (ac, out, t) => { const o = ac.createOscillator(); o.frequency.value = NaN; o.start(t); }); app.sound.play('bad'); app.sound.play('bad'); assert.equal(app.errors.length, 1); assert.match(app.errors[0].message, /Sound "bad"/); app.errors.length = 0;
  app.sound.steady('hum', (ac, out, t) => { const o = ac.createOscillator(); o.connect(out); o.start(t); return () => { steered++; }; });
  app.play({ seed: 1 }); env.run(app); app.sound.hold('hum', { gain: 0.5 }); app.sound.hold('hum', { gain: 0.5 }); const out = app.sound.running.get('hum').live.out; assert.equal(steered, 2); assert.equal(out.gain.value, 0.5); app.pause(); assert.equal(out.gain.value, 0);
});
test('the rules can offer a touch button, and it is gone in the next play', async () => {
  const { app, env } = await open({ ...bare, step(w, c) { if (c.tick === 1) c.offer(0, 'jump', 'Knock'); } }); app.play({ seed: 1 }); env.run(app, 5); assert.equal(app.devices.seats[0].offers.get('jump'), 'Knock'); app.again(); assert.equal(app.devices.seats[0].offers.size, 0);
});

test('one thumb anywhere: hold, let go, and a second thumb is a second press', async () => {
  const seen = []; const { app, env } = await open({ ...bare, actions: { go: { keys: ['Space'], pad: ['Pad0'], touch: { hold: true }, say: 'Go' } }, bots: {}, step(w, { seats }) { seen.push([seats[0].pressed('go'), seats[0].down('go')]); }, begin: () => ({ who: [] }) }, { w: 390, h: 844 });
  env.finger.down(9, 385, 3); env.finger.cancel(9); app.play({ seed: 1 }); env.run(app, 2); seen.length = 0;
  env.finger.down(1, 100, 300); env.run(app, 20); assert.equal(seen.filter((s) => s[0]).length, 1); assert.ok(seen.at(-1)[1]);
  env.finger.down(2, 300, 600); env.run(app, 3); assert.equal(seen.filter((s) => s[0]).length, 2); env.finger.up(1); env.run(app, 3); assert.ok(seen.at(-1)[1], 'the second thumb still holds'); env.finger.up(2); env.run(app, 3); assert.ok(!seen.at(-1)[1]);
});
test('a stick may belong to the right thumb', async () => {
  const { app, env } = await open({ ...bare, bots: {}, begin: () => ({ who: [] }), step() {}, actions: { move: bare.actions.move, other: { kind: 'stick', keys: 'IJKL', pad: 'right', touch: 'stick', touchSide: 'right', say: 'Other' } } }, { w: 844, h: 390 });
  env.finger.down(9, 840, 3); env.finger.cancel(9); app.play({ seed: 1 }); env.run(app, 2); assert.deepEqual(app.devices.touch.layout.sticks.map((s) => s.side), ['L', 'R']);
  env.finger.down(1, 700, 300); env.finger.move(1, 740, 300); env.run(app); const it = app.devices.seats[0].sample(1 / 60); assert.ok(it.stick('other').x > 0.5); assert.equal(it.stick('move').len, 0);
});
test('a press left over from the game does not pick on the end screen', async () => {
  const { app, env } = await open({ ...bare, linger: 0, bots: {}, begin: () => ({ who: [] }), step(w, { end, tick }) { if (tick > 5) end({ won: true }); } }); app.play({ seed: 1 }); env.run(app, 12); assert.equal(app.screen, 'over');
  env.key('Enter'); env.run(app); env.key('Enter', false); env.run(app, 2); assert.equal(app.screen, 'over'); env.run(app, 40); env.key('Enter'); env.run(app, 2); assert.equal(app.screen, 'play');
});
test('a stick or d-pad held since play moves nothing on the end screen until it has been let go', async () => {
  const rows = ['next', 'again', 'quit'], over = (ui) => { ui.begin('over', { first: 'next' }); rows.forEach((id, i) => ui.item(id, 100, 100 + i * 60, 200, 50)); };
  const { app, env } = await open({ ...bare, linger: 0, bots: {}, screens: { over }, begin: () => ({ who: [] }), step(w, { end, tick }) { if (tick > 20) end({ won: true }); } }), pad = env.pad(0);
  const held = { stick: [() => pad.stick('L', 0, 1), () => pad.stick('L', 0, 0)], dpad: [() => pad.set(13), () => pad.set(13, 0)], key: [() => env.key('KeyS'), () => env.key('KeyS', false)] };
  for (const [how, [push, letGo]] of Object.entries(held)) {
    app.play({ seed: 1 }); env.run(app, 2); push(); env.run(app, 120); assert.equal(app.screen, 'over'); assert.equal(app.ui.focus, 'next', `${how}: held for a second and a half`);
    if (how === 'stick') { pad.stick('L', 0, 0.5); env.run(app, 2); push(); env.run(app, 2); assert.equal(app.ui.focus, 'next', 'half way back is not let go'); }
    letGo(); env.run(app, 2); push(); env.run(app, 2); assert.equal(app.ui.focus, 'again', `${how}: a new push moves it`); env.run(app, 26); assert.equal(app.ui.focus, 'quit', `${how}: and repeats while held`); letGo(); env.run(app, 2); app.quit(); env.run(app, 2); app.ui.memory.clear();
  }
});
test('robots play behind the title in silence, and a real play begins clean', async () => {
  const { app, env } = await open({ ...bare, behind: 'one' }); env.run(app, 30); assert.equal(app.screen, 'title'); assert.ok(app.match.world.who[0].x > -1 + 0.5 * 0.4); assert.equal(app.sound.heard.length, 0);
  app.play({ seed: 1 }); env.run(app, 2); assert.equal(app.behind, false); assert.equal(app.match.people, 1); assert.equal(app.rivals[0], null);
});
test('what happens far away can be quieter: heard may be a function', async () => {
  const { app, env } = await open({ ...bare, heard: (e) => (e.seat === 0 ? { as: 'near', gain: 0.5 } : null) }); const got = []; app.sound.play = (n, o) => got.push([n, o.gain]); app.hear({ name: 'jump', seat: 0 }); app.hear({ name: 'jump', seat: 2 }); app.hear({ name: 'fire' }); assert.deepEqual(got, [['near', 0.5]]);
});
test('a menu that moves when a finger lands still picks what the finger landed on', async () => {
  const picked = [], title = (ui, pane) => { ui.begin('title'); const y = pane.touch ? 500 : 300; for (const [i, id] of ['play', 'settings'].entries()) if (ui.item(id, 100, y + i * 60, 200, 60).pick) picked.push(id); };
  const { app, env } = await open({ ...bare, screens: { title } }); env.run(app, 2);
  env.finger.down(1, 150, 320); env.run(app, 3); env.finger.up(1); env.run(app, 2);
  assert.deepEqual(picked, ['play']);
});
test('dev mode opens with a knock while paused, and only then', async () => {
  const { app, env } = await open(bare); env.key('Backquote'); env.run(app); assert.equal(app.screen, 'title');
  app.play({ seed: 1 }); env.run(app, 2); app.pause(); env.run(app); env.key('Backquote'); env.run(app); assert.equal(app.screen, 'dev');
  app.go('pause'); env.run(app); env.pad(0).set(10); env.run(app); env.pad(0).set(11); env.run(app); assert.equal(app.screen, 'dev');
});
test('a browser with WebGPU but no graphics card says what the game needs, not the fault that followed', async () => {
  const env = await standIn({ w: 1280, h: 720 }); env.navigator.gpu = { requestAdapter: async () => null, getPreferredCanvasFormat: () => 'bgra8unorm' };
  const app = new App({ ...bare, stage: 'three', show: () => ({ draw() {} }) }, { env, root: env.root }); app.byHand = true;
  const warn = console.warn, error = console.error; console.warn = console.error = () => {}; try { await app.open(); } finally { console.warn = warn; console.error = error; }
  assert.equal(app.screen, 'cannot'); assert.match(app.data.why, /needs WebGPU/); assert.doesNotMatch(app.data.why, /could not start/);
});
test('no game keeps something of its own on the app under a name that the base uses for something else', () => {
  // the base's record book was app.records for a day, and Thirsty Work kept its own under that name: its end screen broke
  const own = new Set([...Object.keys(new App(bare, { env: { document: { body: {}, getElementById: () => null } }, root: {} })), ...Object.getOwnPropertyNames(App.prototype)]), meant = new Set(['data', 'match', 'sharp']), dir = path.join(ROOT, 'games'), clash = [];
  for (const file of fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.js'))) for (const [, name] of fs.readFileSync(path.join(dir, file), 'utf8').matchAll(/\bapp\.(\w+)\s*(?:\?\?=|\|\|=|=(?![=>]))/g)) if (own.has(name) && !meant.has(name)) clash.push(`${file}: app.${name}`);
  assert.deepEqual(clash, []);
});
test('the guide is short enough to be read whole, and every topic it points to is in the other one', () => {
  const guide = fs.readFileSync(new URL('../docs/GUIDE.md', import.meta.url), 'utf8'), more = fs.readFileSync(new URL('../docs/GUIDE-MORE.md', import.meta.url), 'utf8'), heads = [...more.matchAll(/^## (.*)$/gm)].map((m) => m[1]), named = [...guide.matchAll(/\*More: (.*?)\.?\*/g)].map((m) => m[1]);
  assert.ok(Buffer.byteLength(guide) < 23000, `${Buffer.byteLength(guide)} bytes: what is read in one go is cut off at 30 KB`); assert.ok(named.length > 5); for (const t of named) assert.ok(heads.includes(t), t); for (const h of heads) assert.ok(guide.includes(`| ${h} |`), h);
});
