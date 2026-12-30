// The toy of shelf/piles.js on the base: a hand that picks things up, with a mouse, a pad and a finger. No robot's shortcut: real events, the real screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openGame, PLACES, takeUp } from '../tools/lib/open.mjs';
import * as P from '../shelf/piles.js';

const GAME = 'test/fixtures/stack';
/** Opens it at a place, waits until all lie still, and gives the first thing on the left and where it is on the screen. */
async function open(at) {
  const { env, app } = await openGame(GAME, PLACES[at], { quiet: true }); takeUp(env, app, PLACES[at].device); app.play({ seed: 3 }); env.run(app, 240); const w = () => app.match.world, p = () => w().pile;
  const thing = p().bodies.filter((b) => b.kind === 'thing' && P.within(p(), b.x, P.around(p(), b).y0 - 0.4, 0.3).length === 0).sort((a, b) => a.x - b.x)[0], px = (x, y) => [((x + w().wide / 2) / w().wide) * env.innerWidth, ((y - 2 + w().tall) / w().tall) * env.innerHeight];
  return { env, app, w, p, thing, px, go: (n = 1) => env.run(app, n) };
}
const carried = ({ p, thing, w }) => { const b = P.get(p(), thing.id); assert.ok(Math.abs(b.x) < 1.2 && b.y < -1, `it hangs over the middle: ${b.x.toFixed(2)} ${b.y.toFixed(2)}`); assert.ok(w().hold); };
const letGo = ({ p, thing, w, go }) => { go(2); assert.equal(w().hold, 0); go(150); const b = P.get(p(), thing.id); assert.ok(Math.abs(b.x) < 3 && b.still > 0.3, `it lies on the seat: ${b.x.toFixed(2)} ${b.y.toFixed(2)}`); };

test('a mouse takes a thing, carries it over the middle and lets it go there', async () => {
  const g = await open('laptop'), { env, go, px, thing } = g, [x, y] = px(thing.x, thing.y); env.mouse.move(x, y); go(2); env.mouse.down(0); go(3); assert.ok(g.w().hold, 'held');
  const [tx, ty] = px(0, -3); for (let i = 1; i <= 30; i++) { env.mouse.move(x + ((tx - x) * i) / 30, y + ((ty - y) * Math.min(1, i / 10))); go(); } go(30); carried(g); env.mouse.up(0); letGo(g);
});
test('a finger does it too: the thing follows the finger that holds it', async () => {
  const g = await open('phone-side'), { env, go, px, thing } = g, [x, y] = px(thing.x, thing.y); env.finger.down(1, x, y); go(3); assert.ok(g.w().hold, 'held');
  const [tx, ty] = px(0, -3); for (let i = 1; i <= 30; i++) { env.finger.move(1, x + ((tx - x) * i) / 30, y + ((ty - y) * Math.min(1, i / 10))); go(); } go(30); carried(g); env.finger.up(1); letGo(g);
});
test('a pad moves the hand with its stick and holds with a button', async () => {
  const g = await open('tv'), { env, go, thing, w } = g, pad = env.pad(0), steer = (x, y, n = 400) => { for (let i = 0; i < n; i++) { const dx = x - w().hand.x, dy = y - w().hand.y, l = Math.hypot(dx, dy); if (l < 0.12) break; const k = Math.max(0.3, Math.min(1, l / 2)); pad.stick('L', (dx / l) * k, (dy / l) * k); go(); } pad.stick('L', 0, 0); go(2); };
  steer(thing.x, thing.y); pad.set(0, 1); go(3); assert.ok(w().hold, 'held'); steer(thing.x, -3); steer(0, -3); go(20); carried(g); pad.set(0, 0); letGo(g);
});
