import test from 'node:test';
import assert from 'node:assert/strict';
import { apart, momentsOf, handsFor, pressAt, readAction, shapeOf, lockOf, farOf, turnOf, nameOf, mid } from '../tools/lib/feel.mjs';
import { readActions } from '../base/input/actions.js';

// A game whose feel is known, because it is written here: a cart that takes a tenth of a second to get going, a hop that
// can't be done again for 0.6 s, a gun, and a lever that does nothing. Somebody else walks about and rolls dice.
const game = {
  id: 'known', stage: 'flat', lasts: 30,
  actions: {
    move: { kind: 'stick', keys: 'Sides', pad: 'left', touch: 'stick' }, hop: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' } },
    fire: { keys: ['KeyF'], pad: ['Pad2'], touch: { size: 'mid' } }, lever: { keys: ['KeyE'], pad: ['Pad3'], touch: { size: 'mid' } },
  },
  begin: () => ({ me: { x: 0, vx: 0, y: 0, vy: 0, wait: 0 }, shots: 0, foe: { x: 5 } }),
  step(w, { seats, dt, rng, say }) {
    const s = seats[0], me = w.me, to = s.stick('move').x * 6;
    me.vx += Math.max(-60 * dt, Math.min(60 * dt, to - me.vx)); me.x += me.vx * dt;
    me.wait = Math.max(0, me.wait - dt); if (s.pressed('hop') && !me.wait) { me.vy = 5; me.wait = 0.6; say('hop'); }
    me.vy = me.y > 0 || me.vy > 0 ? me.vy - 25 * dt : 0; me.y = Math.max(0, me.y + me.vy * dt); if (!me.y) me.vy = 0;
    if (s.pressed('fire')) { w.shots++; say('bang'); }
    w.foe.x += (rng() - 0.5) * dt;
  },
  bots: { able: (w, me, { t }) => ({ move: [t % 4 < 2 ? 1 : -1, 0], hop: t % 3 < 0.1 ? 1 : 0, fire: t % 1 < 0.1 ? 1 : 0 }) },
};
const { moments, range } = momentsOf(game, { bot: 'able', seeds: 2, each: 3 });
const press = (name) => { const act = readActions(game.actions)[name], { ways } = handsFor(act); return readAction(moments.map((m, i) => pressAt(game, m, act, ways[i % ways.length], { bot: 'able' })), act, range); };

test('feel: a stick is timed, named, thrown over and let go, and only its own numbers are told', () => {
  const r = press('move'), v = r.numbers.find((g) => nameOf(g) === 'me.vx');
  assert.equal(r.works.filter(Boolean).length, 6); assert.equal(r.numbers[0], v); assert.equal(v.kind, 'level'); assert.equal(v.first, 0);
  assert.ok(Math.abs(mid(v.shapes.map((x) => x.half)) - 0.05) < 0.02); assert.ok(Math.abs(mid(v.shapes.map((x) => x.rest)) - 0.1) < 0.03);
  assert.ok(Math.abs(farOf(r, v, 'half') / farOf(r, v, 'long') - 0.5) < 0.02); assert.ok(Math.abs(turnOf(r, v).through - 0.1) < 0.03);
  assert.ok(!r.numbers.some((g) => nameOf(g).startsWith('foe')), 'the dice fall the same in both copies');
});
test('feel: what gets no answer, and how long a second tap is swallowed', () => {
  assert.equal(press('lever').works.some(Boolean), false);
  const hop = press('hop'); assert.ok(hop.works.filter(Boolean).length >= 5); assert.ok(lockOf(hop) > 0.5 && lockOf(hop) < 1);
  const fire = press('fire'); assert.equal(nameOf(fire.counts[0]), 'shots'); assert.ok(lockOf(fire) < 0.2);
});
test('feel: the same seed says the same thing', () => { const say = () => JSON.stringify(press('move').runs.map((r) => [...r.traces.long.paths].map(([k, d]) => [k, [...d]]))); assert.equal(say(), say()); });
test('feel: shapes', () => {
  const dt = 1 / 60, of = (f) => shapeOf(Float64Array.from({ length: 180 }, (_, i) => f((i + 1) * dt)), 60, dt);
  const spring = of((t) => (t < 1.01 ? 1 - Math.exp(-6 * t) * Math.cos(12 * t) : 0)); assert.equal(spring.kind, 'level'); assert.ok(spring.past > 0.15 && spring.past < 0.3); assert.ok(spring.home && spring.rest < 0.05);
  assert.equal(of((t) => Math.min(t, 1)).kind, 'grows'); assert.equal(of((t) => Math.min(t, 1)).home, false); assert.equal(of((t) => Math.exp(-t * 9)).kind, 'kick'); assert.equal(of(() => 0), null);
});
test('feel: two worlds are told apart by path, long lists at once, and a world kept for taking back is left out', () => {
  const w = () => ({ me: { x: 1, up: false }, board: new Array(40).fill(0), turn: 1, left: 3 }), a = w(), b = w(); b.me.x = 3; b.me.up = true; b.board[4] = b.board[9] = 1; b.back = w();
  assert.deepEqual([...apart(a, b)].sort(), [['board[]?', 2], ['me.up?', 1], ['me.x', 2]]);
});
