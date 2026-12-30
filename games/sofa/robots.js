// Players made of code. They point, turn and drop as a person does.
import { W, H, KINDS, MEETINGS, LAST, isHome, sizeOf } from './things.js';
import { landing, foresee } from './rules.js';

/** Weighs every place for every thing to hand, and takes the best. care: how much it minds wishes and meetings. */
const memo = new WeakMap();
function plan(w, rng, care) {
  let best = null;
  w.tray.forEach((item, slot) => {
    if (!item) return;
    for (const rot of KINDS[item.kind].turn ? [0, 1] : [0]) {
      const [pw] = sizeOf(item.kind, rot), seen = new Set();
      for (let x = 0; x <= W - pw; x++) for (const my of [H, 12, 4]) {
        const mx = x + pw / 2, at = landing(w, item, rot, mx, my); if (!at.lit || at.y + at.h > H + 2) continue;
        const key = `${at.x}/${at.y}`; if (seen.has(key)) continue; seen.add(key);
        let s = rng() * 2 - at.y * 0.02 + (isHome({ kind: item.kind }) ? 1 : 0) - Math.max(0, at.h - at.w) * 0.25 + Math.min(4, (w.t - (memo.get(item) ?? (memo.set(item, w.t), w.t))) * 0.06);
        if (care) { const f = foresee(w, item, at.x, at.y, at.w, at.h); s += care * (f.folk.length * 30 + f.meets.filter((m) => !w.met[m.name]).length * 12 + f.meets.length * 0.5); if (w.hour >= LAST && isHome({ kind: item.kind })) s += at.y * 0.5 + at.h; }
        if (!best || s > best.s) best = { s, slot, rot, mx, my: Math.max(my, at.y + at.h / 2), y: at.y, h: at.h, x: at.x };
      }
    }
  });
  if (best) { const low = best.y + best.h / 2 + 3.5, item = w.tray[best.slot], at = landing(w, item, best.rot, best.mx, low); if (at.x === best.x && at.y === best.y) best.my = low; }      // no higher than it needs, as a person would
  return best;
}
const player = ({ care, think, shaky = 0 }) => (w, me, { t, rng, memory: m }) => {
  if (!m.go && t > (m.wait ?? 0.4) && w.pieces.every((p) => p.down) && w.tray.some(Boolean)) { m.go = plan(w, rng, care); m.at = t; if (!m.go) m.wait = t + 1; }
  const g = m.go; if (!g) return { point: [(w.me.x) / W, 1 - w.me.y / (H + 4)] };
  const point = [(g.mx + (rng() - 0.5) * shaky) / W, 1 - Math.min(H + 3, g.my) / (H + 4)];
  if (t - m.at > 20) { m.go = null; return { point }; }
  const again = t - (m.last ?? -1) > 0.4;
  if (w.sel !== g.slot) { if (again) { m.last = t; return { point, next: 1 }; } return { point }; }
  if (w.rot !== g.rot && KINDS[w.tray[w.sel]?.kind]?.turn) { if (again) { m.last = t; return { point, turn: 1 }; } return { point }; }
  if (t - m.at < think * 0.6) return { point };
  if (!m.down) { m.down = true; return { point, drop: 1 }; }
  m.down = false; m.go = null; m.wait = t + think * 0.4 + rng() * 0.3; return { point };
};
export const bots = {
  able: player({ care: 1, think: 3.4 }),
  /** Looks at the wishes now and then, and isn't sure where the edge is. */
  clumsy: player({ care: 0.05, think: 5, shaky: 3 }),
  /** Builds nicely and never reads what anybody asked for. */
  without: player({ care: 0, think: 3.4 }),
  idle: () => ({}),
};
