// Players made of code. They hold and let go of the one button, like anyone else: before each choice they imagine a few
// ways to press, run the kettle forward in their heads, and take the one that ends nearest the next valve.
import { glide, ahead, ringOf, RING } from './rules.js';

const PLANS = [[0, 0], [0, 0.2], [0, 0.5], [0, 0.9], [0, 1.6], [0.12, 0.4], [0.12, 1.6], [0.25, 0.4], [0.25, 0.9], [0.25, 1.6], [0.45, 0.4], [0.45, 1.6], [0.7, 0.5], [0.7, 1.6], [1, 1.6]];
function imagine(w, n, [wait, hold], { far = 2.4, blind = false, goal, down }) {
  const k = { ...w.k }, dt = 1 / 30; let score = 0, was = down;
  for (let t = 0; t < far; t += dt) {
    const on = t >= wait && t < wait + hold, out = {};
    glide(w, k, on && !was, on, 1, n, dt, out, blind); was = on;
    const x = ringOf(k.d), gap = ahead(x, goal.x), side = Math.min(gap, RING - gap);
    if (Math.hypot(side, goal.y - k.y - 0.8) < n.reach * 0.8) return 1000 - t * 10 + score;
    score -= Math.abs(goal.y - 1 - k.y) * dt * (0.6 + 2 / (1 + side * 0.25));
    if (k.steam && !blind && gap > 7 && gap < 30 && k.y > goal.y - 9.5 && k.y < goal.y - 2.5) score += 7 * dt;      // a road for the next time round
    if (k.on === 1) score -= 2 * dt; if (k.on > 1) score += 1.5 * dt;
    const hot = k.steam;
    if (!hot) for (const q of w.needles) if (k.d > q.gone && q.s >= w.storey - 1 && Math.abs(ahead(x, q.x) - (ahead(x, q.x) > 48 ? RING : 0)) < 1 && k.y + 1.5 > q.top - q.len && k.y < q.top) score -= 6 * dt * 10;
    if (!hot && w.storey === 0 && k.y < 1.4) for (const q of w.heaps) if (k.d > q.gone && Math.min(ahead(x, q.x), ahead(q.x, x)) < q.w / 2 + 0.5) score -= 5 * dt * 10;
  }
  return score - Math.abs(goal.y - k.y) * 0.5 + k.p;
}
function goalOf(w, reach = Infinity) {
  const left = w.valves.filter((v) => !v.open && v.s === w.storey), x = ringOf(w.k.d);
  return left.sort((a, b) => (a.y > reach) - (b.y > reach) || ahead(x + 4, a.x) - ahead(x + 4, b.x))[0] ?? { x: 0, y: w.k.y };
}
/** One mind for all: how often it looks, how late it acts, how far it misjudges, and whether it believes in ice. */
const mind = ({ every, late = 0, off = 0, blind = false, far = 2.4, plans = PLANS, stick = false }) => (w, me, { t, n, rng, memory: m }) => {
  const num = { ...n, pace: n.speed + w.opened * n.quicken };
  if (!(t < m.next)) {
    m.next = t + every * (0.8 + rng() * 0.4);
    const goal = { ...goalOf(w) }; if (off) { goal.y += (rng() - 0.5) * off; goal.x += (rng() - 0.5) * off; }
    let best = -Infinity, plan = plans[0];
    for (const p of plans) { const s = imagine(w, num, p, { far, blind, goal, down: !!m.down }) + (off ? rng() * off : 0); if (s > best) { best = s; plan = p; } }
    m.from = t + late * (0.5 + rng()); m.plan = plan;
    if (stick) m.next = Math.max(m.next, m.from + plan[0] + plan[1]);       // a person who has started a whistle finishes it
  }
  const [wait, hold] = m.plan, since = t - m.from; m.down = since >= wait && since < wait + hold;
  return { steam: m.down ? 1 : 0 };
};
export const bots = {
  able: mind({ every: 0.1 }),
  /** Late, misjudges heights, looks half as far ahead. */
  clumsy: mind({ every: 0.35, late: 0.12, off: 1.8, far: 1.9, stick: true }),
  /** Jumps as well as the able one, but plays as if last lap's ice weren't there. */
  without: mind({ every: 0.1, blind: true }),
  /** Whistles in time and looks at nothing. It gets about half way: a tune is not a plan. */
  rhythm: (w, me, { t }) => ({ steam: t % 2.3 < 1.5 ? 1 : 0 }),
  idle: () => ({}),
};
