// Players made of code. They pull and let go the way a thumb does.
import { path, power, topOf, has, onGlass } from './rules.js';
import { K, CARTS } from './goods.js';

/** Looks at every way it could push from here and says what is worth most. */
export function best(w, { ways = 32, powers = [1, 0.6], n, rng, blur = 0 } = {}) {
  const R = w.rooms[w.room], T = topOf(w.room), up = has(w, 'balloon') > 0;
  let top = { s: -1, x: 0, y: 1, p: 1 };
  const things = w.b.filter((b) => !b.hit && b.room === w.room);
  for (let i = 0; i < ways; i++) for (const p of powers) {
    const a = (i / ways) * Math.PI * 2 + (rng ? rng() * 0.1 : 0), v = n.push * (0.28 + 0.72 * p) * CARTS[w.cart].speed, pts = path(w, n, Math.cos(a) * v, Math.sin(a) * v, { most: 170, bounces: 3 });
    let s = 0; const seen = new Set();
    for (let k = 0; k < pts.length; k += 3) {
      const [x, y] = pts[k], late = 1 - (k / 170) * 0.5;
      if (!(up && k < 60)) for (const b of things) if (!seen.has(b.id) && Math.abs(b.x - x) < 0.95 && Math.abs(b.y - y) < 0.95) { seen.add(b.id); s += late * (b.k === 'box' ? 2 : 1) + (b.lucky ? 7 * late : 0); }
      if (R.want && !R.want.got && !seen.has('want') && Math.hypot(R.want.x - x, R.want.y - y) < 1.05) { seen.add('want'); s += 22 * late; }
      if (R.open && !seen.has('door') && y < T + 0.4) { seen.add('door'); s += (things.length > 25 && w.pushes > 4 ? 6 : 30) * late; }
      for (const st of w.stands) if (st.open && st.room === w.room && !seen.has(st.id) && Math.hypot(st.x - x, st.y - y) < 1) { seen.add(st.id); s += 7; }
    }
    if (blur) s *= 1 + (rng() - 0.5) * blur;
    if (s > top.s) top = { s, x: -Math.cos(a), y: -Math.sin(a), p };
  }
  return top;
}
/** Down, pull, hold a moment, let go: what one push is on the glass. */
function hands(plan, me, m, t, long = 0.35, w = null) {
  if (w?.wide && !m.go) { const [x, y] = onGlass(w, plan.x, plan.y); plan = { ...plan, x, y }; }
  if (!m.go) { m.go = { ...plan, t }; }
  const g = m.go, k = Math.min(1, (t - g.t) / long), l = (0.16 + 0.84 * g.p) * k;
  if (t - g.t > long + 0.1) { m.go = null; m.rest = t + 0.12; return { grip: 0, pull: [g.x * l, g.y * l] }; }
  return { grip: 1, pull: [g.x * l, g.y * l] };
}
const speed = (w) => Math.hypot(w.me.vx, w.me.vy);
const player = ({ ways, powers, blur, chain, long }) => (w, me, { t, n, rng, memory: m }) => {
  if (w.done) return {};
  if (m.go) return hands(m.go, me, m, t, long);
  if (t < (m.rest ?? 0) || (w.pushes <= 0 && !w.free)) return {};
  const v = speed(w);
  if (!w.still) { if (!chain || v > 6 || v < 0.02 || w.me.z > 0 || w.pushes < 2) return {}; const b = best(w, { ways, powers, n, rng, blur }); if (b.s < (w.chain > 4 ? 6 : 9)) { m.rest = t + 0.3; return {}; } return hands(b, me, m, t, long, w); }
  return hands(best(w, { ways, powers, n, rng, blur }), me, m, t, long, w);
};
export const bots = {
  able: player({ ways: 36, powers: [1, 0.55], blur: 0.05, chain: true, long: 0.3 }),
  clumsy: player({ ways: 12, powers: [1], blur: 1.3, chain: false, long: 0.5 }),
  /** Good aim, but never catches her while she rolls. */
  without: player({ ways: 36, powers: [1, 0.55], blur: 0.05, chain: false, long: 0.3 }),
  /** Straight up, every time. */
  straight: (w, me, { t, memory: m }) => (w.done ? {} : m.go ? hands(m.go, me, m, t) : w.still ? hands({ x: 0, y: 1, p: 1 }, me, m, t, 0.35, w) : {}),
  idle: () => ({}),
};
