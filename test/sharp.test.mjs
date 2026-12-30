// How sharp the 3D is drawn, with a made-up clock: a slow card gets it softer, and nothing that isn't the card's fault does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sharp } from '../base/sharp.js';
import { App } from '../base/app.js';
import { standIn } from '../tools/lib/stand-in.mjs';
import bare from './fixtures/bare.js';

const BEAT = 1000 / 60;
/** A card that needs so many ms for a sharp picture, on a screen that shows one every 60th of a second. */
const card = (ms) => (at) => Math.max(1, Math.ceil((ms * at * at) / BEAT - 1e-6)) * BEAT;
/** Lets seconds go by. frame(at, t) is how long each picture takes. Gives back every sharpness there was, in order. */
const go = (s, seconds, frame, how = {}) => { const all = [s.at]; for (let t = 0; t < seconds * 1000;) { const ms = frame(s.at, t); if (s.frame(ms, how)) all.push(s.at); t += ms; } return all; };

test('a slow card is drawn softer, only as far as it needs, and it does not see-saw', () => {
  const s = new Sharp(), first = go(s, 60, card(40)); assert.ok(first.length > 2 && first.length < 9, String(first)); assert.ok(s.at < 0.7 && s.at >= 0.5, `it ends at ${s.at}`);
  const later = go(s, 30 * 60, card(40)); assert.ok(later.length <= 9, `in half an hour it changes ${later.length - 1} times: ${later}`); assert.ok(card(40)(s.at) < 24, 'and it is quick where it stays');
  const fine = new Sharp(); assert.deepEqual(go(fine, 600, card(15)), [1], 'a quick one is left alone');
});
test('slow for a while: it goes down, and climbs back in steps once there is room', () => {
  const s = new Sharp(); go(s, 12, card(70)); const low = s.at; assert.ok(low < 0.8, `${low}`);
  const all = go(s, 90, card(12)), up = all.slice(all.indexOf(Math.min(...all))); assert.equal(s.at, 1); assert.ok(up.length > 2 && up.every((v, i) => !i || v > up[i - 1]), `step by step: ${up}`);
  assert.deepEqual(go(s, 600, card(12)), [1]);
});
test('a level that was too much twice is left alone for longer each time', () => {
  const s = new Sharp(); let time = 0; const tried = []; go(s, 20, card(24)); const home = s.at; assert.ok(home < 1);
  while (time < 3600e3) { const ms = card(24)(s.at); time += ms; if (s.frame(ms) && s.at > home) tried.push(time / 1000); }
  assert.ok(tried.length >= 2 && tried.length <= 6, `tries, at ${tried.map(Math.round)}`); const gaps = tried.slice(1).map((t, i) => t - tried[i]); assert.ok(gaps[0] > 200 && gaps.every((g, i) => !i || g > gaps[i - 1] * 1.5), `${gaps.map(Math.round)}`);
});
test('a page that is hidden, out of focus, held to one frame a second or coming back says nothing about the card', () => {
  const s = new Sharp(), fast = card(8);
  assert.deepEqual(go(s, 300, () => 1000, { seen: false }), [1], 'hidden, or without the focus');
  assert.deepEqual(go(s, 300, (at, t) => (t % 3000 < 1500 ? 60 : 40), { seen: false }), [1], 'nor uneven frames');
  assert.deepEqual(go(s, 2, () => 45), [1], 'the first frames after it comes back'); go(s, 5, fast);
  assert.deepEqual(go(s, 600, () => 1000 + Math.random() * 8), [1], 'an even beat of a second');
  assert.deepEqual(go(s, 120, (at, t) => (t % 4000 < 20 ? 900 : fast(at))), [1], 'a gap now and then');
  s.rest(3000); assert.deepEqual(go(s, 2.9, () => 60), [1], 'what is known to be slow: a load, a new play');
  assert.equal(go(new Sharp(), 200, (at) => 400 * at * at + 20).at(-1) < 0.9, true, 'but a card that really is that slow is helped');
});
test('where softer is no quicker, it is sharp again: a browser that shows 30 a second to save the battery', () => {
  const s = new Sharp(), all = go(s, 120, () => 1000 / 30); assert.equal(s.at, 1, String(all)); assert.ok(all.length <= 6);
  assert.deepEqual(go(s, 400, () => 1000 / 30), [1], 'and it is not tried again for a long while');
});
test('a menu is lighter than the play: it is no reason to climb', () => {
  const s = new Sharp(); go(s, 15, card(40)); const low = s.at; assert.deepEqual(go(s, 300, card(8), { play: false }), [low]);
});
test('the app hears of the hidden page and the lost focus, draws softer when it should, and sharpens again', async () => {
  const env = await standIn({ w: 640, h: 360 }), app = new App(bare, { env, root: env.root }); app.byHand = true; await app.open();
  const sizes = []; app.stage = { ...app.stage, kind: 'three', size: (w, h, dpr) => sizes.push(+dpr.toFixed(2)) }; app.byHand = false; app.play({ seed: 1 });
  const run = (seconds, ms) => { for (let t = 0; t < seconds * 1000; t += ms) app.frame(ms / 1000); };
  env.document.hidden = true; run(60, 50); env.document.hidden = false; assert.equal(app.sharp, 1);
  env.document.hasFocus = () => false; run(60, 50); env.document.hasFocus = () => true; assert.equal(app.sharp, 1); assert.ok(sizes.every((x) => x === 1));
  app.resume(); run(4, BEAT); run(9, 50); assert.ok(app.sharp < 1 && sizes.at(-1) === +Math.max(0.5, app.sharp).toFixed(2), `${app.sharp}, ${sizes}`);
  run(120, BEAT); assert.equal(app.sharp, 1); assert.equal(sizes.at(-1), 1);
});
