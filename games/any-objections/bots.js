// Players made of code. They press what a person presses.
import { near, turn } from './rules.js';
import { KINDS } from './heap.js';
const { hypot, atan2, cos, sin, abs, PI } = Math;

function brain(w, { twirls = true, sprays = true, wobble = 0, dull = 0, memory, t, rng }) {
  const m = w.me, foes = w.foes.filter((f) => !f.love), want = {}; let mx = 0, my = 0;
  const flee = (x, y, far, k) => { const dx = m.x - x, dy = m.y - y, d = hypot(dx, dy) || 1; if (d < far) { const s = k * (1 - d / far); mx += (dx / d) * s; my += (dy / d) * s; } };
  for (const f of foes) flee(f.x, f.y, KINDS[f.k].boss ? 6.5 : 4.2, KINDS[f.k].boss ? 3.4 : 1.7);
  for (const b of w.bad) { const ax = b.x + b.vx * 0.22, ay = b.y + b.vy * 0.22; flee(ax, ay, 2.4 + b.r, 2.2 * (1 - dull)); }
  for (const z of w.zones) if (['bolt', 'rocket', 'fire'].includes(z.k)) flee(z.x, z.y, z.r + 1.4, 4 * (1 - dull));
  for (const l of w.lanes ?? []) { const d = (l.v ? m.x : m.y) - l.at; if (abs(d) < l.w / 2 + 0.3) { if (l.v) mx += (d < 0 ? -1 : 1) * 3 * (1 - dull); else my += (d < 0 ? -1 : 1) * 3 * (1 - dull); } }
  flee(-w.W - 1, m.y, 5, 3); flee(w.W + 1, m.y, 5, 3); flee(m.x, -w.H - 1, 4.5, 3); flee(m.x, w.H + 1, 4.5, 3);
  mx += -m.x * 0.03 + cos(t * 0.6) * 0.4; my += -m.y * 0.04 + sin(t * 0.6) * 0.4;
  let at = near(foes, m.x, m.y, 40, (f) => !(f.k === 'moon' && f.y < -20)), g = w.phase === 'gift' || !at ? near(w.gifts, m.x, m.y, 40, (q) => q.t > 0.5) : null;
  const boss = foes.find((f) => KINDS[f.k].boss); if (boss && at && at !== boss && hypot(at.x - m.x, at.y - m.y) > 4.5) at = boss;
  if (g && (!at || hypot(at.x - m.x, at.y - m.y) > 3.5)) at = g;
  if (at) { const d = hypot(at.x - m.x, at.y - m.y), lead = at.vx !== undefined ? d / 24 : 0, a = atan2(at.y + (at.vy ?? 0) * lead - m.y, at.x + (at.vx ?? 0) * lead - m.x) + wobble; want.aim = { x: cos(a), y: sin(a) }; want.fire = 1; if (d > 9) { mx += (cos(a) * 0.8); my += sin(a) * 0.8; }
    if (sprays) { const inFront = foes.filter((f) => hypot(f.x - m.x, f.y - m.y) < 11 && abs(turn(a, atan2(f.y - m.y, f.x - m.x))) < 0.5).length; if (m.fizz >= 1 && !(m.gush > 0) && (inFront >= 4 || (boss && at === boss))) want.fizz = 1; } }
  if (w.phase === 'gift' && g && !foes.length) { const d = hypot(g.x - m.x, g.y - m.y) || 1; mx = (g.x - m.x) / d; my = (g.y - m.y) / d; }
  const l = hypot(mx, my); if (l > 0.12) want.move = [mx / Math.max(1, l), my / Math.max(1, l)];
  if (twirls && m.cool <= 0 && !memory.held) {
    const close = foes.filter((f) => hypot(f.x - m.x, f.y - m.y) < 2.3 + f.r), hot = w.bad.some((b) => hypot(b.x + b.vx * 0.08 - m.x, b.y + b.vy * 0.08 - m.y) < 1.3 + b.r);
    if (close.length >= 2 || hot || close.some((f) => hypot(f.x - m.x, f.y - m.y) < f.r + 1)) { want.twirl = 1; memory.held = true; if (close.length >= 3) { const f = close[0]; want.move = [(f.x - m.x), (f.y - m.y)].map((v) => v / (hypot(f.x - m.x, f.y - m.y) || 1)); } }
  } else memory.held = false;
  return want;
}
export const bots = {
  able: (w, me, c) => brain(w, c),
  /** Late, off by a hand, slow to see what's coming. */
  clumsy: (w, me, c) => { const M = c.memory; if (!M.want || c.t - M.at > 0.24) { M.at = c.t; M.want = brain(w, { ...c, wobble: c.rng.range(-0.28, 0.28), dull: 0.8, twirls: c.rng.chance(0.35), sprays: c.rng.chance(0.4), memory: (M.in ??= {}) }); } else if (M.want.twirl) M.want = { ...M.want, twirl: 0 }; return M.want; },
  /** Shoots and dodges well, but never twirls and never sprays. */
  without: (w, me, c) => brain(w, { ...c, twirls: false, sprays: false }),
  idle: () => ({}),
};
