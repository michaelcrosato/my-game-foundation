// Faults the first four builders ran into, kept from coming back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { standIn } from '../tools/lib/stand-in.mjs';
import { App } from '../base/app.js';
import { readActions, faultsInActions } from '../base/input/actions.js';
import { playOut, Match } from '../base/match.js';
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
