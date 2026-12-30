// A toy to try shelf/piles.js on: a hand that picks things up and stacks them as high as they'll go. Grey on purpose. Not a game: nobody has to like it.
import * as P from '../../../shelf/piles.js';

const TALL = 11, FLOOR = 1, SEAT = 3;                      // units from the top of the picture to the bottom, the ground, half the width of the place to build on
/** The part of the world that the picture shows, the same in the rules, the show and the robots: a pointer is 0 to 1 across it. */
const viewOf = (w) => ({ x0: -w.wide / 2, y0: FLOOR + 1 - w.tall, k: w.tall });
const toWorld = (w, { x, y }) => { const v = viewOf(w); return { x: v.x0 + x * w.wide, y: v.y0 + y * w.tall }; }, toView = (w, x, y) => { const v = viewOf(w); return [(x - v.x0) / w.wide, (y - v.y0) / w.tall]; };

function begin({ rng, options }) {
  const p = P.newPile(), tall = Math.max(TALL, 15 / options.wide), w = { pile: p, hold: 0, high: 0, best: 0, wide: tall * options.wide, tall, hand: { x: 0, y: -3 } }, edge = w.wide / 2;
  P.add(p, { line: [[-edge, -20], [-edge, FLOOR], [edge, FLOOR], [edge, -20]] }); P.add(p, { x: 0, y: FLOOR - 0.2, w: SEAT * 2, h: 0.4, fixed: true, kind: 'seat' });
  for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, x = side * rng.range(SEAT + 0.6, edge - 0.6), y = -1 - (i >> 1) * 1.1, k = rng.int(4); P.add(p, { x, y, kind: 'thing', ...(k === 0 ? { pts: [[-0.7, 0.4], [0.7, 0.4], [0.45, -0.4], [-0.45, -0.4]] } : { w: rng.range(0.8, 1.7), h: rng.range(0.5, 0.95) }) }); }
  return w;
}
function step(w, { seats: [me], n, dt, t, say, end }) {
  const p = w.pile, at = (w.hand = toWorld(w, me.point('point'))); let j = P.joint(p, w.hold);
  if (me.pressed('grip') && !j) { const b = P.at(p, at.x, at.y, { near: 0.5 }); if (b) { j = P.grab(p, b, b.x, b.y, { turn: 'level' }); w.hold = j.id; say('grip', { x: b.x, y: b.y }); } }
  if (j && me.pressed('turn')) j.turn += Math.PI / 2;
  if (j) { j.x = at.x; j.y = at.y; if (!me.down('grip')) { P.cut(p, j); w.hold = 0; say('let', at); } }
  for (const e of P.step(p, dt, { gravity: n.gravity })) say(e.name, e);
  // how high it stands: what rests on something, and isn't in the hand
  const held = P.joint(p, w.hold)?.b; w.high = 0; for (const b of p.bodies) if (b.kind === 'thing' && b.id !== held && Math.abs(b.x) < SEAT && b.still > 0.3) w.high = Math.max(w.high, FLOOR - 0.4 - P.around(p, b).y0);
  if (w.high > w.best + 0.05) { w.best = w.high; say('higher', { high: w.best }); }
  if (t > n.time) end({ won: w.best > 4, score: Math.round(w.best * 10) / 10 });
}
/** Takes the widest thing that isn't on the pile yet, carries it over the top, lowers it and lets go when it lies still. */
function able(w, me, { memory: m, t }) {
  const p = w.pile, busy = m.id && P.get(p, m.id); if (!busy) { const free = p.bodies.filter((b) => b.kind === 'thing' && Math.abs(b.x) > SEAT + 0.2 && b.still > 0.1).sort((a, b) => (b.w ?? 1.2) - (a.w ?? 1.2)); if (!free.length || t < 1.5) return { point: [0.5, 0.5] }; m.id = free[0].id; m.t = t; }
  const b = P.get(p, m.id), s = t - m.t, over = FLOOR - 0.4 - w.high - (b.h ?? 0.8), to = m.at ?? [b.x, b.y];
  if (s < 0.25) { m.at = [b.x, b.y]; return { point: toView(w, b.x, b.y) }; } if (s > 4.5 || (s > 3 && b.still > 0.2)) { m.id = 0; m.at = null; return { point: toView(w, ...to) }; }
  const go = s < 1 ? [to[0], over - 1.2] : s < 1.8 ? [0, over - 1.2] : [0, Math.min(over + 0.3, over - 1.2 + (s - 1.8) * 1.6)]; m.at = [to[0] + (go[0] - to[0]) * 0.15, to[1] + (go[1] - to[1]) * 0.15]; return { point: toView(w, ...m.at), grip: 1 };
}
export default {
  id: 'stack', title: 'Stack', stage: 'flat', lasts: 70, keeps: false,
  options: { wide: 1.6 }, optionsFor: (app) => ({ wide: app.w / app.h }),
  actions: {
    point: { kind: 'point', keys: 'WASD+Arrows', mouse: true, pad: 'left', touch: { tap: true }, say: 'Move the hand' },
    grip: { keys: ['Mouse0', 'Space'], pad: ['Pad0'], touch: { hold: true }, say: 'Hold' },
    turn: { keys: ['Mouse2', 'KeyE'], pad: ['Pad5'], touch: { size: 'mid' }, say: 'Turn it' },
  },
  numbers: { gravity: { v: 20, min: 5, max: 40, say: 'Gravity' }, time: 60 },
  begin, step, bots: { able, clumsy: (w, me, o) => { const a = able(w, me, o); return o.rng.chance(0.02) ? { point: a.point } : a; }, without: () => ({}), idle: () => ({}) }, score: (r) => r.score,
  views: { title: { screen: 'title', match: false }, start: { seconds: 2 }, busy: { seconds: 26, bot: 'able' } }, clips: { stacking: { seconds: 10, bot: 'able' } },
  heard: { hit: null, landed: null, toppled: null, rest: null, grip: null, let: null, higher: null },
  show: async (app, stage) => ({
    on: {},
    draw(w) {
      const c = stage.begin(); c.fillStyle = '#ddd'; c.fillRect(0, 0, stage.w, stage.h); if (!w) return; const v = viewOf(w), k = stage.h / v.k; c.save(); c.scale(k, k); c.translate(-v.x0, -v.y0); c.lineWidth = 0.03; c.strokeStyle = '#333';
      for (const b of w.pile.bodies) { if (b.line) { c.fillStyle = '#888'; c.fillRect(v.x0, FLOOR, w.wide, 2); continue; } c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.beginPath(); if (b.pts) b.pts.forEach(([x, y]) => c.lineTo(x, y)); else c.rect(-b.w / 2, -b.h / 2, b.w, b.h); c.closePath(); c.fillStyle = b.m ? '#bbb' : '#888'; c.fill(); c.stroke(); c.restore(); }
      const j = P.joint(w.pile, w.hold); if (j) { const [a, b] = P.ends(w.pile, j); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } c.beginPath(); c.arc(w.hand.x, w.hand.y, 0.2, 0, 7); c.fillStyle = j ? '#333' : '#fff'; c.fill(); c.stroke(); c.restore(); c.fillStyle = '#111'; c.font = '20px sans-serif'; c.fillText(`${w.high.toFixed(1)}   best ${w.best.toFixed(1)}`, 20, 30);
    },
  }),
};
