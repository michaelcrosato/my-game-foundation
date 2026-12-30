// The control faults that kept coming back in earlier games, each as a test on a real page's events.
import test from 'node:test';
import assert from 'node:assert/strict';
import { standIn } from '../tools/lib/stand-in.mjs';
import { App } from '../base/app.js';
import { faultsInActions, readActions } from '../base/input/actions.js';
import { nameOf, learnKey, forgetLayout } from '../base/input/glyphs.js';
import bare from './fixtures/bare.js';

async function open(o = {}, game = bare) {
  const env = await standIn({ w: 1280, h: 720, ...o });
  const app = new App(game, { env, root: env.root });
  app.byHand = true;
  await app.open();
  assert.deepEqual(app.errors, []);
  env.run(app, 2);
  return { env, app, me: (i = 0) => app.match.world.who[i], go(n = 1) { env.run(app, n); } };
}
async function playing(o, game) { const t = await open(o, game); t.app.play({ seed: 1 }); t.go(2); return t; }

test('keys, a pad and a finger all move and jump', async () => {
  const { env, me, go } = await playing();
  let x = me().x; env.key('KeyD'); go(10); env.key('KeyD', false); go(); assert.ok(me().x > x + 0.2);
  env.key('Space'); go(); env.key('Space', false); go(); assert.equal(me().jumps, 1);
  x = me().x; const p = env.pad(0).stick('L', 1, 0); go(10); assert.ok(me().x > x + 0.2); p.stick('L', 0, 0).set(0); go(); p.set(0, 0); go(); assert.equal(me().jumps, 2);
  const { app } = await playing({ w: 390, h: 844 });
  void app;
});
test('fingers: stick, button, swipe, and both thumbs at once', async () => {
  const { env, app, me, go } = await playing({ w: 390, h: 844, dpr: 2 });
  env.finger.down(1, 80, 700); go(); const x = me().x; env.finger.move(1, 140, 700); go(10); assert.ok(me().x > x + 0.2, 'the stick moves');
  const jump = app.devices.touch.layout.buttons.find((b) => b.name === 'jump');
  env.finger.down(2, jump.x, jump.y); go(5); assert.equal(me().jumps, 1); const x2 = me().x; go(5); assert.ok(me().x > x2, 'the stick still holds'); assert.ok(me().held > 0.1);
  env.finger.up(2); env.finger.up(1); go(); const x3 = me().x; go(5); assert.equal(me().x, x3);
  env.finger.down(3, 300, 200); go(); env.finger.move(3, 300, 300); go(); env.finger.up(3); go(2); assert.equal(me().ducks, 1, 'a swipe down ducks');
});
test('a tap shorter than a step is one press, never none and never two', async () => {
  const { env, me, go, app } = await playing();
  env.key('Space'); env.key('Space', false); go(); assert.equal(me().jumps, 1); go(5); assert.equal(me().jumps, 1);
  env.key('Space'); env.key('Space', false); env.time += 100; app.frame(0.1); assert.equal(me().jumps, 2, 'six steps in one frame');
  env.key('KeyF'); env.time += 4; app.frame(0.004); env.key('KeyF', false); env.time += 4; app.frame(0.004); go(2); assert.equal(me().shots, 1, 'frames with no step in them');
});
test('losing focus lets go of everything and pauses; coming back moves nothing', async () => {
  const { env, app, me, go } = await playing();
  env.key('KeyD'); go(3); env.blur(); go(); assert.equal(app.screen, 'pause');
  app.resume(); go(2); const x = me().x; go(10); assert.equal(me().x, x, 'the lost key is not still down');
  env.key('KeyD', true, { repeat: true }); go(3); assert.equal(me().x, x, 'a repeat from the old press is not a new one');
  env.key('KeyD', false); env.key('KeyD'); go(3); assert.ok(me().x > x);
});
test('hiding the tab does the same with a pad, and a button still down stays quiet', async () => {
  const { env, app, me, go } = await playing();
  const p = env.pad(0).set(7); go(2); const shots = me().shots; assert.equal(shots, 1);
  env.hide(true); go(); env.hide(false); assert.equal(app.screen, 'pause'); app.resume(); go(5); assert.equal(me().shots, shots, 'R2 held across the pause does not fire again');
  p.set(7, 0); go(); p.set(7); go(); assert.equal(me().shots, shots + 1);
});
test('taking up another device lets go of the first', async () => {
  const { env, me, go, app } = await playing();
  env.key('KeyD'); go(3); env.pad(0).set(0); go(); env.pad(0).set(0, 0); go(); const x = me().x; go(10);
  assert.equal(me().x, x, 'D is no longer held'); assert.equal(app.devices.seats[0].device, 'pad0');
  env.key('KeyD', false); env.key('KeyA'); go(3); assert.ok(me().x < x); assert.equal(app.devices.seats[0].device, 'keys');
});
test('prompts follow the device used last, and a nudged mouse or a worn stick is not a player', async () => {
  const { env, app, go } = await playing({}, { ...bare, actions: { move: bare.actions.move, jump: bare.actions.jump, fire: bare.actions.fire, talk: bare.actions.talk, duck: { ...bare.actions.duck } } });
  const s = app.devices.seats[0];
  env.key('KeyW'); env.key('KeyW', false); go(); assert.equal(s.prompt('jump').text, 'Space'); assert.equal(s.prompt('fire').text, 'Left click');
  env.pad(0).set(3); go(); assert.equal(s.prompt('jump').text, '✕'); assert.equal(s.prompt('fire').text, 'R2');
  env.pad(0).set(3, 0); go(); env.mouse.move(642, 361); go(); assert.equal(s.prompt('jump').text, '✕', 'a nudge');
  app.set('symbols', 'xbox'); assert.equal(s.prompt('jump').text, 'A'); assert.equal(s.prompt('talk').text, 'Y');
  env.mouse.move(700, 400); env.mouse.move(760, 440); go(); assert.equal(s.prompt('jump').text, 'Space');
  env.pad(0).stick('L', 0.12, 0.1); go(5); assert.equal(s.prompt('jump').text, 'Space', 'drift');
});
test('the button that closes a menu does nothing in the game', async () => {
  const { env, app, me, go } = await playing();
  const p = env.pad(0); p.set(9); go(); assert.equal(app.screen, 'pause'); p.set(9, 0); go(2);
  p.set(0); go(2); assert.equal(app.screen, 'play', 'Go on was picked with ✕'); go(5); assert.equal(me().jumps, 0); p.set(0, 0); go(); p.set(0); go(); assert.equal(me().jumps, 1);
});
test('Options with Create held is left alone, and the PS button never arrives', async () => {
  const { env, app, go } = await playing();
  const p = env.pad(0); p.set(8).set(9); go(3); assert.equal(app.screen, 'play');
  p.set(8, 0).set(9, 0).set(16); go(3); assert.equal(app.devices.seats[0].buttons.has('Pad16'), false);
});
test('two players: neither can move, jump or prompt for the other', async () => {
  const { env, app, me, go } = await open();
  app.lobby(); app.devices.share(true); go(); const a = env.pad(0), b = env.pad(1);
  a.set(0); go(); a.set(0, 0); b.set(0); go(); b.set(0, 0); go(); assert.equal(app.devices.seats.length, 2);
  app.play({ seed: 1 }); go(2); const x0 = me(0).x, x1 = me(1).x;
  b.stick('L', 1, 0).set(0); go(6); assert.equal(me(0).x, x0); assert.ok(me(1).x > x1); assert.equal(me(0).jumps, 0); assert.equal(me(1).jumps, 1);
  env.key('KeyD'); go(5); env.key('KeyD', false); assert.equal(me(0).x, x0, 'a keyboard nobody claimed plays for nobody'); assert.equal(app.devices.seats.length, 2, 'joining is closed once play begins or stays with who claimed');
});
test('two players share one keyboard', async () => {
  const { env, app, me, go } = await open();
  app.lobby(); app.devices.share(true); go(); env.key('Space'); env.key('Space', false); go(2); assert.equal(app.screen, 'lobby', 'joining picks nothing'); env.key('ShiftRight'); env.key('ShiftRight', false); go(2);
  assert.equal(app.devices.seats.length, 2); app.play({ seed: 1 }); go(2); const x = [me(0).x, me(1).x];
  env.key('KeyD'); env.key('ArrowLeft'); go(6); assert.ok(me(0).x > x[0] && me(1).x < x[1]); assert.equal(app.devices.seats[1].prompt('jump').text, 'Right Shift');
});
test('a lost controller pauses, for the one who lost it', async () => {
  const { env, app, go } = await playing();
  const p = env.pad(0).set(7); go(2); p.off(); go(2); assert.equal(app.screen, 'pause'); assert.match(app.notice, /controller/i);
});
test('menus: focus by pad, keys, mouse and finger; back by ○, Esc and a swipe', async () => {
  const { env, app, go } = await open({}, { ...bare, seats: { most: 1 } });
  const p = env.pad(0); p.set(13); go(); p.set(13, 0); go(); assert.equal(app.ui.focus, 'settings'); p.set(0); go(); p.set(0, 0); go(2); assert.equal(app.screen, 'settings');
  p.stick('L', 1, 0); go(); p.stick('L', 0, 0); go(); assert.ok(Math.abs(app.settings.volume - 0.9) < 1e-6, 'right turns the volume up');
  p.set(1); go(); p.set(1, 0); go(2); assert.equal(app.screen, 'title'); assert.equal(app.ui.focus, 'settings', 'the title remembers');
  const item = app.ui.items.find((i) => i.id === 'controls'); env.mouse.move(item.x + 5, item.y + 5); env.mouse.move(item.x + 40, item.y + 8); go(); assert.equal(app.ui.focus, 'controls');
  env.mouse.down(); go(); env.mouse.up(); go(2); assert.equal(app.screen, 'controls'); env.key('Escape'); env.key('Escape', false); go(2); assert.equal(app.screen, 'title');
  env.time += 2000; const s = app.ui.items.find((i) => i.id === 'settings'); env.finger.down(5, s.x + 20, s.y + 10); go(); assert.equal(app.screen, 'title', 'a finger picks on lifting'); env.finger.up(5); go(2); assert.equal(app.screen, 'settings');
  env.finger.down(6, 300, 300); go(); env.finger.move(6, 420, 305); go(); env.finger.up(6); go(2); assert.equal(app.screen, 'title', 'a swipe goes back');
});
test('held directions repeat in menus, after a wait', async () => {
  const { env, app, go } = await open();
  app.go('settings'); go(2); const p = env.pad(0).stick('L', 0, 1); go(); const first = app.ui.focus; go(15); assert.equal(app.ui.focus, first); go(20); assert.notEqual(app.ui.focus, first); p.stick('L', 0, 0);
});
test('touch buttons: never smaller than 48 px, never over each other, upright and sideways, and offered ones only when offered', async () => {
  for (const [w, h] of [[320, 568], [360, 640], [390, 844], [568, 320], [667, 375], [844, 390], [1024, 768]]) {
    const { env, app, go } = await playing({ w, h, dpr: 2, safe: { l: 0, t: 20, r: 0, b: 20 } });
    env.finger.down(1, 60, h - 80); go(); env.finger.up(1); app.devices.seats[0].offer('talk', 'Open'); go(2);
    const L = app.devices.touch.layout, at = `${w}x${h}`;
    assert.equal(L.buttons.length, 3, at);
    for (const b of L.buttons) {
      assert.ok(b.r >= 24, at); assert.ok(b.x - b.r >= 0 && b.x + b.r <= w && b.y + b.r <= h && b.y - b.r >= 0, `${b.name} is on the glass at ${at}`);
      for (const c of L.buttons) if (c !== b) assert.ok(Math.hypot(b.x - c.x, b.y - c.y) >= b.r + c.r, at);
      for (const s of L.sticks) assert.ok(Math.hypot(b.x - s.x, b.y - s.y) >= b.r + s.r, `${b.name} clears the stick at ${at}`);
    }
    assert.equal(L.buttons.find((b) => b.name === 'talk').say, 'Open');
    app.devices.seats[0].offer('talk', null); go(); assert.equal(app.devices.touch.layout.buttons.length, 2);
  }
});
test('a button stays under the thumb that holds it while others come and go', async () => {
  const { env, app, go } = await playing({ w: 390, h: 844 });
  env.finger.down(1, 60, 700); go(); env.finger.up(1); go();
  const s = app.devices.seats[0]; s.offer('talk', 'Talk'); go();
  const t = { ...app.devices.touch.layout.buttons.find((b) => b.name === 'talk') }; env.finger.down(2, t.x, t.y); go(); s.offer('talk', null); go(3);
  const still = app.devices.touch.layout.buttons.find((b) => b.name === 'talk'); assert.ok(still && still.x === t.x && still.y === t.y); env.finger.up(2); go(2); assert.equal(app.devices.touch.layout.buttons.some((b) => b.name === 'talk'), false);
});
test('the mouse: the click that takes it does not fire, and Esc letting it go pauses', async () => {
  const { env, app, me, go } = await open();
  env.key('ArrowUp'); env.key('ArrowUp', false); go(); app.play({ seed: 1 }); go(2); assert.equal(app.devices.locked, true, 'play takes the mouse for looking');
  env.mouse.move(700, 300); go(2); assert.ok(me().turn > 0); env.mouse.down(); go(); env.mouse.up(); go(); assert.equal(me().shots, 1);
  env.document.exitPointerLock(); go(); assert.equal(app.screen, 'pause');
});
test('rebinding swaps with whatever had the key, and is remembered', async () => {
  const { env, app, me, go } = await open();
  let done = null; app.rebind('jump', (ok) => { done = ok; }); env.key('KeyF'); env.key('KeyF', false); go(); assert.equal(done, true);
  assert.deepEqual(app.actions.jump.keys, ['KeyF']); assert.deepEqual(app.actions.fire.keys, ['Space', 'Mouse0']); assert.deepEqual(faultsInActions(app.actions).filter((f) => /both/.test(f)), []);
  app.play({ seed: 1 }); go(2); env.key('KeyF'); go(); assert.equal(me().jumps, 1); env.key('KeyF', false); app.resetButtons(); assert.deepEqual(app.actions.jump.keys, ['Space']);
});
test('the action list is checked: clashes, Ctrl, missing devices, silent touch', () => {
  const f = faultsInActions(readActions({ a: { keys: ['KeyE'], pad: ['Pad0'], touch: { size: 'big' } }, b: { keys: ['KeyE'], pad: ['Pad0'], touch: { size: 'big' } }, c: { keys: ['ControlLeft'], touch: { size: 'big' } }, d: { keys: ['KeyZ'], pad: ['Pad17'] }, e: { keys: ['Escape'], pad: ['Pad9'], touch: { size: 'big' } } })).join('\n');
  for (const w of [/KeyE does both/, /Pad0 does both/, /closes the browser tab/, /"c" has no controller button/, /only on the touchpad/, /"d" says nothing about touch/, /Escape, which always pauses/, /Options, which always pauses/]) assert.match(f, w);
  assert.deepEqual(faultsInActions(readActions(bare.actions)), []);
});
test('prompts show the letter printed on this keyboard', () => {
  learnKey('KeyW', 'z'); assert.equal(nameOf('KeyW'), 'Z'); forgetLayout(); assert.equal(nameOf('KeyW'), 'W'); assert.equal(nameOf('Pad17'), 'Touchpad');
});
test('ten seconds alone on the title starts the demo, and any input ends it', async () => {
  const { env, app, go } = await open();
  go(60 * 10 + 5); assert.ok(app.demo); assert.equal(app.demo.name, 'one'); go(60 * 2 + 5); assert.equal(app.demo.name, 'two'); env.key('KeyW'); go(2); assert.equal(app.demo, null); assert.equal(app.screen, 'title');
  assert.deepEqual(env.attract.clips, ['one', 'two']); let ended = false; env.attract.play('two').then(() => { ended = true; }); go(65); await null; await null; assert.equal(ended, true);
});

test('a pull: a thumb anywhere, or a held mouse, gives how far it has come from where it went down, and the letting go still sees it', async () => {
  const seen = [], game = { ...bare, actions: { ...bare.actions, sling: { keys: ['Mouse0'], pad: ['Pad2'], touch: { hold: true }, say: 'Hold' }, pull: { kind: 'stick', keys: 'IJKL', pad: 'right', mouse: 'pull', touch: 'pull', say: 'Pull back' } }, step(w, c) { bare.step(w, c); const s = c.seats[0], p = s.stick('pull'); seen.push([s.down('sling'), s.released('sling'), +p.x.toFixed(2), +p.y.toFixed(2)]); } };
  delete game.actions.fire; delete game.actions.look;
  const phone = await playing({ w: 390, h: 844, dpr: 2 }, game); seen.length = 0;
  phone.env.finger.down(1, 200, 300); phone.go(2); phone.env.finger.move(1, 200 - 47, 300); phone.go(2); assert.ok(seen.at(-1)[0] && Math.abs(seen.at(-1)[2] + 0.5) < 0.02, String(seen.at(-1)));
  phone.env.finger.move(1, 0, 300); phone.go(2); assert.equal(seen.at(-1)[2], -1); phone.env.finger.up(1); phone.go(1); const off = seen.find((x) => x[1]); assert.ok(off && off[2] === -1, 'the step that sees it let go still sees the pull'); phone.go(2); assert.equal(seen.at(-1)[2], 0);
  const desk = await playing({}, game); seen.length = 0;
  desk.env.mouse.move(640, 360); desk.env.mouse.down(); desk.go(1); desk.env.mouse.move(640, 360 + 72); desk.go(1);
  assert.ok(Math.abs(seen.at(-1)[3] - 0.5) < 0.05, `a mouse pulls too: ${seen.at(-1)}`); desk.env.mouse.up(); desk.go(3); assert.equal(seen.at(-1)[3], 0);
});
test('hold: still waits for a finger to rest: a quick touch is a press at its place, one that moves off is a drag, one that stays holds', async () => {
  const seen = [], game = { ...bare, actions: { ...bare.actions, build: { keys: ['Mouse0'], pad: ['Pad2'], touch: { hold: 'still' }, say: 'Build' }, turn: { kind: 'look', keys: 'IJKL', pad: 'right', touch: 'drag', say: 'Turn' } }, step(w, c) { bare.step(w, c); const s = c.seats[0]; seen.push([s.pressed('build'), s.down('build'), s.look('turn').x]); } }; delete game.actions.fire;
  const { env, go } = await playing({ w: 390, h: 844, dpr: 2 }, game), did = (k) => seen.some((x) => x[k]);
  seen.length = 0; env.finger.down(1, 200, 300); go(3); env.finger.up(1); go(2); assert.ok(did(0), 'a tap presses'); assert.ok(!seen.at(-1)[1]);
  seen.length = 0; env.finger.down(1, 200, 300); go(2); env.finger.move(1, 260, 300); go(20); assert.ok(!did(1), 'a drag builds nothing'); assert.ok(did(2), 'it turns'); env.finger.up(1); go(2);
  seen.length = 0; env.finger.down(1, 200, 300); go(5); assert.ok(!did(1)); go(20); assert.ok(seen.at(-1)[1], 'a finger that rests holds'); env.finger.up(1); go(2); assert.ok(!seen.at(-1)[1]);
});
test('a pointer on a stick: a short push goes a short way, a held one gets up to speed, and it stops at once', async () => {
  const spot = { kind: 'point', mouse: true, keys: 'Arrows', pad: 'left', touch: { tap: true }, say: 'Point' };
  const { env, app, go } = await playing({}, { ...bare, seats: { most: 1 }, actions: { spot }, begin: () => ({ at: null }), step(w, { seats }) { w.at = seats[0].point('spot'); }, bots: { idle: () => ({}) }, clips: {} });
  const p = env.pad(0), x = () => app.match.world.at.x, y = () => app.match.world.at.y, moved = (frames, f = x) => { const from = f(); go(frames); return f() - from; };
  p.stick('L', 1, 0); const tap = moved(6); p.stick('L', 0, 0); assert.ok(tap > 0.003 && tap < 0.02, `a tap of a tenth of a second: ${tap}`); assert.equal(moved(1) + moved(20), 0, 'and it stops at once');
  p.stick('L', 1, 0); const half = moved(30), next = moved(30); assert.ok(half > 0.08 && half < 0.2, `half a second: ${half}`); assert.ok(next > 2 * half, `the next half: ${next}`);
  p.stick('L', -1, 0); const back = moved(6); assert.ok(back < 0 && back > -0.02, `turned over it sets out slowly again: ${back}`);
  p.stick('L', 0, 0); go(2); p.stick('L', 0, -1); const up = moved(30, y); assert.ok(up < -0.12 && up > -0.36, `half a second up, from the middle, is not yet the edge: ${up}`);
  p.stick('L', 0, 0); go(2); p.stick('L', 0, 0.5); const slow = moved(60, y); p.stick('L', 0, 0); go(2); p.stick('L', 0, -1); const full = -moved(60, y); assert.ok(slow > 0 && slow < full / 2, 'pushed less far it is slower still');
});
