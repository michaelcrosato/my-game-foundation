// Players made of code. They think a second and a half ahead with the real rules, and press what a person presses.
import { LEVELS, lineAt } from './levels.js';
import { move } from './rules.js';
const quiet = () => {}, DT = 1 / 60, HOLD = 6;
const copy = (w) => ({ ...w, b: { ...w.b }, hs: [...w.hs], ps: [...w.ps], flies: [...w.flies], safe: w.safe });
const worth = (w, l, was) => {
  const b = w.b, under = Math.max(0, b.y - Math.min(lineAt(l, b.x), lineAt(l, b.x + 1.4))); let v = b.x - under * 1.1 + (b.g >= 0 ? 0.8 : 0) + (b.rope >= 0 ? 0.5 : 0) + Math.max(0, lineAt(l, b.x) - b.y) * 0.12;
  if (w.goal > 0) v += 60 - w.goal * 0; if (w.falls > was.falls) v = was.b.x - 40;
  for (let i = 0; i < w.flies.length; i++) if (w.flies[i] && !was.flies[i]) v += 3;
  return v + (w.flower - was.flower) * 2;
};
/** plans: how many futures it tries. slip: how often a thumb is late or wrong. tongue: whether it knows about licking at all. */
function thinker({ plans, far, slip = 0, tongue = true }) {
  return (world, me, { rng, n, memory: m }) => {
    const l = LEVELS[world.level], genes = Math.round(far / HOLD);
    if (!m.plan) { m.plan = Array.from({ length: genes }, () => [1, 0]); m.k = 0; }
    if (m.k % HOLD === 0) {
      const lastHeld = !!m.held, tryOut = (plan) => {
        const w = copy(world); let held = lastHeld, best = -Infinity;
        for (let g = 0; g < genes; g++) for (let i = 0; i < HOLD; i++) {
          let down = !!plan[g][1]; if (!tongue && down && !held && w.b.g < 0 && w.b.late <= 0.02 && w.b.wallT <= 0.02) down = false;
          if (!tongue && w.b.g < 0 && w.b.vy > 2 && w.b.wallT <= 0.02) down = false;
          move(w, l, plan[g][0], down && !held, down, n, DT, quiet); held = down; if (w.falls > world.falls) return worth(w, l, world) + g * 0.3; if (w.goal > 0) return worth(w, l, world) + (genes - g);
        }
        best = worth(w, l, world); return best;
      };
      let plan = [...m.plan.slice(m.started ? 1 : 0), [1, 0]].slice(0, genes), top = tryOut(plan); m.started = true;
      for (let p = 0; p < plans; p++) {
        let next;
        if (p % 3) { next = plan.map((g) => [...g]); const at = rng.int(genes), long = 1 + rng.int(5), x = rng() < 0.7 ? 1 : rng() < 0.5 ? -1 : 0, j = rng() < 0.55 ? 1 : 0, only = rng(); for (let g = at; g < Math.min(genes, at + long); g++) { if (only < 0.7) next[g][1] = j; if (only > 0.4) next[g][0] = x; } }
        else { next = []; let j = rng() < 0.5 ? 1 : 0, x = 1; for (let g = 0; g < genes; g++) { if (rng() < 0.22) j = 1 - j; if (rng() < 0.12) x = rng() < 0.7 ? 1 : rng() < 0.5 ? -1 : 0; next.push([x, j]); } }
        const v = tryOut(next); if (v > top) { top = v; plan = next; }
      }
      m.plan = plan;
      if (slip && rng() < slip) { m.wrong = HOLD * (1 + rng.int(2)); }
      if (m.wrong > 0) m.wrong -= HOLD; else m.now = m.plan[0];
      m.now ??= m.plan[0];
    }
    m.k++;
    let down = !!m.now[1]; if (!tongue && down && !m.held && world.b.g < 0 && world.b.late <= 0.02 && world.b.wallT <= 0.02) down = false;
    if (!tongue && world.b.g < 0 && world.b.vy > 2 && world.b.wallT <= 0.02) down = false;
    m.held = down;
    return { move: [m.now[0], 0], jump: down ? 1 : 0 };
  };
}
export const bots = {
  able: thinker({ plans: 34, far: 96 }),
  /** Sees less far, tries less, and one press in eight comes late. */
  clumsy: thinker({ plans: 12, far: 72, slip: 0.12 }),
  /** Runs, jumps, bounces and climbs as well as the able one, and never uses its tongue. */
  without: thinker({ plans: 34, far: 96, tongue: false }),
  idle: () => ({}),
};
