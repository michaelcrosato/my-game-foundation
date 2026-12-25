// Players made of code. They press the same actions a person does.
import { PLANTS, W, H, CELL, GW, landOf } from './levels.js';
import { sizeOf, kindsOf, pondR } from './rules.js';
const { hypot, cos, sin, atan2, PI } = Math;

const spots = new Map();
/** Good places to plant: near a lot of trail. */
function goodSpots(level) {
  if (spots.has(level)) return spots.get(level);
  const land = landOf(level), all = [];
  for (let y = 1.5; y < H - 1; y += 0.5) for (let x = 1.5; x < W - 1; x += 0.5) {
    if (land.near[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] < 1.05 || hypot(x - land.pond.x, y - land.pond.y) < land.pond.r + 0.8) continue;
    let far = 0, close = 0; for (const t of land.trails) for (let i = 30; i < t.end * 10; i += 5) { const d = hypot(t.pts[i][0] - x, t.pts[i][1] - y); if (d < 4.8) far++; if (d < 2) close++; }
    all.push({ x, y, far, close });
  }
  spots.set(level, all); return all;
}
const want = { berry: 5, melon: 5, slap: 2, fountain: 2 };

export function mind({ late = 0, off = 0, calls = false, waters = true, slides = true, slow = 1 }) {
  return (w, i, { t, rng, memory: m }) => {
    const me = w.who[i], land = landOf(w.level), pond = land.pond, out = {};
    if (m.t === undefined || t - m.t > 0.1 + late) {
      m.t = t; m.job = null;
      const kinds = kindsOf(w), near = (list, f) => list.reduce((b, q) => { const d = f(q); return d < b[1] ? [q, d] : b; }, [null, 1e9])[0], from = (q) => hypot(q.x - me.x, q.y - me.y);
      // what to plant next
      const have = {}; for (const p of w.plants) have[p.kind] = (have[p.kind] ?? 0) + 1;
      const kind = kinds.map((k) => [k, (have[k] ?? 0) / want[k]]).sort((a, b) => a[1] - b[1])[0][0];
      const danger = near(w.hot.filter((h) => h.d > land.trails[h.trail].end * 0.62 || h.eats), from), some = near(w.hot.filter((h) => h.x > 0 && h.x < W), from);
      if (w.seeds >= PLANTS[kind].cost && w.plants.length < 26 && t > 3 * slow && !(danger && from(danger) < 6)) {
        if (!m.spot || m.kind !== kind || w.plants.some((p) => hypot(p.x - m.spot.x, p.y - m.spot.y) < 1.4)) {
          const best = goodSpots(w.level).filter((s) => !w.plants.some((p) => hypot(p.x - s.x, p.y - s.y) < 1.4)).sort((a, b) => (kind === 'slap' ? b.close - a.close : b.far - a.far) + (from(a) - from(b)) * 0.4);
          m.spot = best[Math.floor(rng() * Math.min(best.length, 1 + off * 60))]; m.kind = kind;
        }
        m.job = { what: 'plant', x: m.spot.x, y: m.spot.y };
      }
      const thirsty = waters && near(w.plants.filter((p) => p.water < (w.phase === 'calm' ? 92 : 55)), (p) => from(p) + p.water * 0.06);
      if (danger) m.job = { what: 'spray', x: danger.x, y: danger.y };
      else if (!m.job && thirsty && (w.phase === 'calm' || !some || from(some) > 5 || rng() < 0.6)) m.job = { what: 'spray', x: thirsty.x, y: thirsty.y };
      else if (!m.job && some) m.job = { what: 'spray', x: some.x, y: some.y };
      if (waters && me.tank < (w.phase === 'calm' && !m.job ? 80 : 14) && !me.in) m.dip = true;
      if (me.tank > 90) m.dip = false;
      if (m.dip) m.job = { what: 'dip', x: pond.x, y: pond.y };
      if (!m.job) m.job = { what: 'rest', x: pond.x - 3.4, y: pond.y - 2 };
      m.wob = (rng() - 0.5) * 2 * off;
      out.call = 0; m.call = calls && w.phase === 'calm' && w.clock > 3 && w.clock < 11 && !thirsty && w.seeds < 6;
    }
    const j = m.job, dx = j.x - me.x, dy = j.y - me.y, d = hypot(dx, dy) || 1, keep = { plant: 1.1, spray: 3.6, dip: pondR(w) * 0.6, rest: 0.6 }[j.what];
    let a = atan2(dy, dx) + m.wob;
    if (d > keep) out.move = [cos(a), sin(a)]; else if (j.what === 'spray' && d < 2 && w.hot.some((h) => hypot(h.x - me.x, h.y - me.y) < 1.4)) out.move = [-cos(a), -sin(a)];
    if (j.what === 'plant') {
      const kinds = kindsOf(w), at = kinds.indexOf(m.kind), slow2 = Math.floor(t * 8) % 2;
      if (me.pick !== at) out.next = slow2; else if (d < 1.9) { if (d < 0.6) out.move = [cos(a + PI), sin(a + PI)]; else out.move = [cos(a) * 0.3, sin(a) * 0.3]; if (me.spot && !me.spot.id && hypot(me.spot.x - j.x, me.spot.y - j.y) < 0.9 + off * 2) { out.plant = slow2; if (slow2) m.spot = null; } }
    }
    if (j.what === 'spray' && waters && d < 6.6) { out.aim = { x: cos(a), y: sin(a) }; out.spray = 1; }
    if (slides) {
      const row = w.hot.filter((h) => !h.flies && h.mass < 3 && hypot(h.x - me.x, h.y - me.y) < 4.5 && Math.abs(atan2(sin(atan2(h.y - me.y, h.x - me.x) - me.face), cos(atan2(h.y - me.y, h.x - me.x) - me.face))) < 0.5).length;
      if (!me.slide && ((j.what === 'dip' && d > 3.6) || (row > 2 && j.what !== 'plant')) && Math.floor(t * 6) % 2) { out.slide = 1; if (row > 2 && j.what !== 'dip') out.move = [cos(me.face), sin(me.face)]; m.hold = t + 0.6; }
      if (me.slide && t < (m.hold ?? 0)) out.slide = 1;
    }
    if (m.call) out.call = Math.floor(t * 4) % 2;
    return out;
  };
}
export const bots = {
  able: mind({ calls: true }),
  clumsy: mind({ late: 0.9, off: 0.45, slow: 5 }),
  without: mind({ waters: false }),
  idle: () => ({}),
};
