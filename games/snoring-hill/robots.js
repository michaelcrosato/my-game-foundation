// Players made of code. They point, hold and let go like anyone. Each pauses about as long as a person who knows the way.
import { groundNow, onHead, topAt } from './hill.js';
import { placeRing, fits, slotsOf, rowOf } from './rules.js';
import { GUESTS } from './people.js';

const uv = (x, z) => [x / 38 + 0.5, (z - 3.5) / 25 + 0.5];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Tries a home there, in its head. */
function test(w, id, x, z, size, on = null) {
  const tool = w.tool; w.tool = 'house'; const r = placeRing(w, x, z, on); w.tool = tool; if (!r.ok) return null;
  if (r.on !== null) { const t = w.things.find((o) => o.id === r.on); if (w.lives[t.id] || t.size >= size) return null; const was = t.size; t.size = size; const yes = fits(w, t, id); t.size = was; return yes ? r : null; }
  const t = { id: -1, kind: 'house', x: r.x, z: r.z, size, join: r.join === null ? [] : [r.join] }; w.things.push(t); const yes = fits(w, t, id); w.things.pop(); return yes ? r : null;
}
function planFor(w, id, rng) {
  const q = GUESTS[id].want, spots = rng.shuffle(groundNow(w.level, 1.15)), sizes = q.min === q.max ? [q.min] : [q.min, Math.min(6, q.min + 1), 6].filter((v, i, a) => a.indexOf(v) === i && v <= (q.max ?? 6));
  const slots = w.things.filter((t) => t.kind === 'house').flatMap((t) => slotsOf(w, t)), bare = w.things.filter((t) => t.kind === 'house' && !w.lives[t.id]);
  for (const size of sizes) {
    for (const t of bare) if (test(w, id, t.x, t.z, size, t.id)) return { tool: 'house', x: t.x, z: t.z, floors: size - t.size };
    for (const p of [...rng.shuffle(slots), ...spots]) { const r = test(w, id, p.x, p.z, size); if (r) return { tool: 'house', x: p.x, z: p.z, floors: size }; }
  }
  // something it needs isn't there yet
  if (q.row || q.beside) { const best = slots.map((s) => ({ s, n: rowOf(w, w.things.find((t) => t.id === s.join)).length })).sort((a, b) => b.n - a.n); for (const { s } of best) if (test(w, 'pim', s.x, s.z, 1)) return { tool: 'house', x: s.x, z: s.z, floors: 1 }; }
  if (q.near) {
    const list = q.near, away = spots.map((p) => { let score = 0; for (const n of list) score += Math.min(n.n, w.things.filter((t) => t.kind === n.kind && t.size >= n.size && dist(t, p) < 2.7).length) * 3; for (const t of w.things) if (dist(t, p) < 2.2) score -= 1; if (Math.abs(p.x) > 13) score -= 0.5; return { p, score }; }).sort((a, b) => b.score - a.score);
    for (const { p } of away.slice(0, 12)) for (const n of list) {
      if (w.things.filter((t) => t.kind === n.kind && t.size >= n.size && dist(t, p) < 2.7).length >= n.n) continue;
      for (let k = 0; k < 14; k++) { const a = rng() * 6.28, x = p.x + Math.cos(a) * 2.05, z = p.z + Math.sin(a) * 2.05, tool = w.tool; w.tool = n.kind; const r = placeRing(w, x, z); w.tool = tool; if (r.ok && r.on === null && dist(r, p) < 2.6 && dist(r, p) > 1.55) return { tool: n.kind, x, z, floors: n.size }; }
    }
  }
  return null;
}
const mind = (o) => (w, me, { t, rng, memory: m }) => {
  if (m.until > t) return m.want ?? {};
  if (m.job) {
    const j = m.job;
    if (j.take) { if (!j.stage) { j.stage = 1; j.at = t + o.aim; m.until = j.at; return (m.want = { point: uv(j.x, j.z) }); } if (w.things.some((o) => o.id === j.id) && t - j.at < 2.5) return { point: m.want.point, take: 1 }; m.job = null; m.until = t + 0.1; return (m.want = { point: m.want.point }); }
    if (w.tool !== j.tool) { m.until = t + 0.1; if (m.flip) { m.flip = false; return (m.want = { point: uv(j.x, j.z) }); } m.flip = true; return (m.want = { point: uv(j.x, j.z), next: 1 }); }
    if (j.stage === 0) { j.stage = 1; m.until = t + o.aim * (0.7 + rng() * 0.6); return (m.want = { point: uv(j.x + (rng() - 0.5) * o.slip, j.z + (rng() - 0.5) * o.slip) }); }
    if (j.stage === 1) { j.stage = 2; j.at = t; j.from = w.things.length; }
    const h = w.hold && w.things.find((x) => x.id === w.hold.id), n = w.hold ? w.hold.n : 0;
    if (j.stage === 2 && ((w.hold && n >= j.floors) || (t - j.at > 0.2 && !w.hold) || t - j.at > 4)) { m.job = null; m.until = t + o.rest * (0.6 + rng() * 0.8); return (m.want = { point: m.want.point }); }
    return { ...(m.want = { point: m.want.point }), build: 1 };
  }
  m.until = t + 0.12; m.want = { point: m.want?.point ?? [0.5, 0.5] };
  if (w.stretch || (w.wake && !w.walking)) return m.want;
  const job = o.think(w, { t, rng, m }); if (job) m.job = { ...job, stage: 0 };
  return m.want;
};
/** Nowhere left for that wish: something nobody lives in has to go. */
function clear(w, id, rng) {
  const q = GUESTS[id].want, h = q.beside && w.things.find((t) => w.lives[t.id] === q.beside), bare = w.things.filter((t) => !w.lives[t.id]); if (!bare.length && !h) return null;
  const at = h ?? rng.pick(bare), t = (h ? w.things.filter((o) => o.id !== h.id) : bare).sort((a, b) => dist(a, at) - dist(b, at))[0]; return t && { id: t.id, x: t.x, z: t.z, take: true };
}
const room = (w, rng) => { const t = rng.pick(w.things.filter((o) => !w.lives[o.id])); return t && { id: t.id, x: t.x, z: t.z, take: true }; };
const bell = (w, rng) => { const has = w.things.find((t) => t.kind === 'bell'); if (has) return { tool: 'bell', x: has.x, z: has.z, floors: 6 }; for (const p of rng.shuffle(groundNow(w.level, 1.1))) { const tool = w.tool; w.tool = 'bell'; const r = placeRing(w, p.x, p.z); w.tool = tool; if (r.ok && r.on === null) return { tool: 'bell', x: p.x, z: p.z, floors: 6 }; } return null; };
const extra = (w, rng) => { const tool = rng.pick(w.tools.filter((x) => x !== 'bell')), spots = rng.shuffle(groundNow(w.level, 1.2)); for (const p of spots.slice(0, 20)) { const was = w.tool; w.tool = tool; const r = placeRing(w, p.x, p.z); w.tool = was; if (r.ok && r.on === null) return { tool, x: p.x, z: p.z, floors: 1 + rng.int(tool === 'house' ? 5 : 3) }; } return null; };
export const bots = {
  able: mind({ aim: 0.5, rest: 0.5, slip: 0, think: (w, { rng, m }) => { if (w.last) return bell(w, rng) ?? room(w, rng); if (w.walking) return null; m.n = (m.n ?? 0) + 1; if (m.n % 4 === 0 && w.things.length < 70) { const e = extra(w, rng); if (e) return e; } for (const g of w.waiting) { const j = planFor(w, g.id, rng); if (j) return j; } return w.waiting.length ? clear(w, w.waiting[0].id, rng) : null; } }),
  clumsy: mind({ aim: 1.1, rest: 1.8, slip: 0.7, think: (w, { rng }) => { if (w.last) return bell(w, rng) ?? room(w, rng); if (rng() < 0.3 && w.things.length < 60) return extra(w, rng); const g = rng.pick(w.waiting.length ? w.waiting : [null]); const j = g && (planFor(w, g.id, rng) ?? clear(w, g.id, rng)); if (j && !j.take && rng() < 0.2) j.floors = Math.max(1, j.floors + (rng() < 0.5 ? 1 : -1)); return j; } }),
  /** Builds one cottage after another and never reads a label. */
  without: mind({ aim: 0.5, rest: 0.6, slip: 0, think: (w, { rng }) => { if (w.things.length > 80) return null; const p = rng.pick(groundNow(w.level, 1.2)); return p && { tool: 'house', x: p.x, z: p.z, floors: 1 }; } }),
  idle: () => ({}),
};
