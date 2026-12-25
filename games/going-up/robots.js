// Players made of code. They press what a person presses.
import { GOODS, R } from './goods.js';
const hyp = Math.hypot;

/** Where not to be, added up: away from what's close, away from shots that will come near, home to the middle. */
function dodge(w, me, care = 1) {
  let x = -me.x * 0.09, y = -me.y * 0.09;
  for (const e of w.goods) { if (e.st !== 'up') continue; const def = GOODS[e.k], dx = me.x - e.x, dy = me.y - e.y, d = hyp(dx, dy) || 1, near = def.r + (def.moons ? 4 : 2.6); if (e.ai === 'go' || (e.ai === 'wind') || (def.does === 'big' && (e.ai === 'charge' || e.next === 'charge' && e.ai === 'ready'))) { const side = dx * -e.ay + dy * e.ax > 0 ? 1 : -1; if (d < 9) { x += -e.ay * side * 1.5; y += e.ax * side * 1.5; } } if (d < near + 1.4) { const f = (near + 1.4 - d) * 1.1 * care; x += dx / d * f; y += dy / d * f; } }
  for (const q of w.shots) { const dx = me.x - q.x, dy = me.y - q.y, v = hyp(q.vx, q.vy) || 1, along = (dx * q.vx + dy * q.vy) / v; if (along < -0.5 || along > 5.5) continue; const ox = dx - q.vx / v * along, oy = dy - q.vy / v * along, miss = hyp(ox, oy); if (miss < 1.5) { const f = (1.7 - miss) * 1.5 * (1.2 - along / 6); const s = miss > 0.05 ? 1 / miss : 0; x += (s ? ox * s : -q.vy / v) * f; y += (s ? oy * s : q.vx / v) * f; } }
  for (const m of w.marks) { const dx = me.x - m.x, dy = me.y - m.y, d = hyp(dx, dy) || 0.01; if (d < m.r + 1) { x += dx / d * 2.4; y += dy / d * 2.4; } }
  return [x, y];
}
function target(w, me) {
  let best = null, bs = 1e9; for (const e of w.goods) { if (e.st !== 'up' && !(e.st === 'down')) continue; const def = GOODS[e.k], d = hyp(e.x - me.x, e.y - me.y); let s = d - (def.does === 'bomb' ? 3 : 0) - (def.does === 'spit' || def.does === 'spin' ? 1.5 : 0) + (def.does === 'big' ? 4 : 0); if (s < bs) { bs = s; best = e; } }
  return best;
}
const len1 = (x, y) => { const l = hyp(x, y); return l > 1 ? [x / l, y / l] : [x, y]; };

function able(w, i, { memory: m, t }) {
  const me = w.me; let [x, y] = dodge(w, me); const e = target(w, me), out = {};
  if (w.crates.length) { const c = w.crates.reduce((a, b) => (hyp(a.x - me.x, a.y - me.y) < hyp(b.x - me.x, b.y - me.y) ? a : b)), d = hyp(c.x - me.x, c.y - me.y) || 1; x += (c.x - me.x) / d * 1.3; y += (c.y - me.y) / d * 1.3; }
  if (e?.st === 'down') { const r = hyp(e.x, e.y) || 1, tx = e.x - e.x / r * 4, ty = e.y - e.y / r * 4; x += (tx - me.x) * 0.5; y += (ty - me.y) * 0.5; }     // get on the inside of it and shove
  out.move = len1(x, y);
  if (e) { const d = hyp(e.x - me.x, e.y - me.y) || 1, lead = d / 26; out.aim = len1(e.x + e.vx * lead - me.x, e.y + e.vy * lead - me.y); const l = hyp(...out.aim) || 1; out.aim = [out.aim[0] / l, out.aim[1] / l]; out.fire = t % 1.6 > 0.06 ? 1 : 0; }                    
  let near = 0; for (const g of w.goods) if (g.st === 'up' && hyp(g.x - me.x, g.y - me.y) < 5) near += GOODS[g.k].w >= 2 ? 1.6 : 1;
  out.lever = w.lever >= 1 && !m.lever && (near > 6 || w.load > w.limit || (me.hearts <= 2 && near > 3) || (w.d === 0 && w.goods.length > 5) || (w.ph === 'big' && w.big?.st === 'up' && near > 2.5)) ? 1 : 0; m.lever = out.lever;
  const tight = w.goods.some((g) => g.st === 'up' && g.stun <= 0 && hyp(g.x - me.x, g.y - me.y) < GOODS[g.k].r + 1.1); out.dash = tight && me.wait <= 0 && !m.dash ? 1 : 0; m.dash = out.dash;
  return out;
}
export const bots = {
  able,
  /** Late, wobbly aim, forgets the lever and hardly dashes. */
  clumsy(w, i, o) { const m = o.memory, { rng, t } = o; if (!(t < m.next)) { m.next = t + 0.3 + rng() * 0.25; const a = able(w, i, { ...o, memory: (m.in ??= {}) }); m.do = { move: [a.move[0] * 0.8 + (rng() - 0.5) * 0.7, a.move[1] * 0.8 + (rng() - 0.5) * 0.7], aim: a.aim && [a.aim[0] + (rng() - 0.5) * 0.55, a.aim[1] + (rng() - 0.5) * 0.55], fire: a.fire, lever: rng.chance(0.4) ? a.lever : 0, dash: rng.chance(0.15) ? a.dash : 0 }; } const d = m.do; return { ...d, lever: d.lever && t < m.next - 0.15 ? 1 : 0, dash: d.dash && t < m.next - 0.15 ? 1 : 0 }; },
  /** Keeps out of the way very well and never makes the lift lighter. */
  without(w, i, o) { const a = able(w, i, o); return { move: a.move, dash: a.dash }; },
  idle: () => ({}),
};
