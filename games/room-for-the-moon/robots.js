// Players made of code. `able` follows a plan for where the big things go, looks for a snug place for whoever comes, and rearranges when it has to.
import { GUESTS, CLOTHS } from './stuff.js';
import { byId, kindOf, isGuest, ask, fit, rest, landing, clothAt, partsOf, under, supposing } from './rules.js';
const { abs, hypot, min } = Math;
/** Where a place in the world is on the view. The show puts its own sum here; without a show it is the one in the rules. */
export const lens = { to: null };
const see = (w, x, y, real) => (lens.to && real ? lens.to(x, y) : [x / w.W, (y + w.high) / (w.high + 0.6)]);

// evening by evening: what goes where. A name with c: is a blanket; its place is the middle of it, in the air.
const WIDE = [
  [['c:red', 9, -4.2], ['lamp', 6.95, -1.05], ['mouse', 6.9, 0]],
  [['cushion', 5.2, 0], ['table', 14.6, 0], ['balloons', 11.9, 0], ['c:mustard', 13.4, -5], ['dachs', 9, 0]],
  [['hatstand', 5.4, 0], ['c:fairy', 9, -5.4], ['cushion', 14.3, 0], ['cat', 14.3, -0.36]],
  [['shelf', 3.1, 0], ['c:ghost', 3.3, -5], ['biscuits', 3.9, -0.12], ['hedgehog', 2.9, -0.12], ['owl', 3.1, -3.1]],
  [['horse', 14.6, -1.6], ['c:teal', 14.2, -6], ['stars', 14.6, -3.8], ['rabbit1', 2.4, -1.62], ['rabbit2', 3.12, -1.62], ['rabbit3', 3.82, -1.62]],
  [['trunk', 12.6, 0], ['gramophone', 6.1, 0], ['c:plum', 5.6, -5.6], ['snowman', 0.8, 0]],
  [['mattress', 14.6, -4.6], ['bear', 14.6, -1.6]],
  [['bunk', 3.1, -3.1], ['c:check', 3.1, -7.4], ['owl', 3.1, -6]],
  [],
  [['dachs', 3.1, -3.72], ['c:sky', 8.7, -6.2]],
  [],
  [['piano', 14.6, -5]],
  [],
];
/** What nobody has a plan for goes on a heap by the wall. */
const HEAP = (w) => (w.tall ? 9.2 : 17.1), PLANNED = new Set(WIDE.flat().map((p) => p[0].replace('c:', 'fold:')));
const TALL = [[['c:red', 5, -4.2], ['lamp', 2.95, -1.05], ['mouse', 2.9, 0]], ...WIDE.slice(1).map(() => [])];

const find = (w, key) => { if (key.startsWith('c:')) { const k = key.slice(2), c = w.cloths.find((q) => q.kind === k); if (c) return { cloth: c.id }; const f = w.things.find((t) => t.kind === `fold:${k}`); return f ? { id: f.id } : null; } const th = w.things.find((t) => t.kind === key && !t.hop); return th ? { id: th.id } : null; };
/** Where to take hold of it. */
function hold(w, it) {
  const mine = (x, y) => { const u = under(w, x, y, 0.1); return u && (it.cloth ? u.cloth === it.cloth : u.id === it.id); };
  if (it.cloth) { const c = w.cloths.find((q) => q.id === it.cloth); for (const d of [0, -0.12, 0.12, -0.2]) for (const q of c.p) if (mine(q[0], q[1] + d)) return [q[0], q[1] + d]; return null; }
  const th = byId(w, it.id), k = kindOf(th); for (const a of k.parts ?? [[-k.w / 2, k.w / 2, k.h, 0]]) for (const u of [0.5, 0.2, 0.8]) for (const v of [0.5, 0.2, 0.8]) { const x = th.x + a[0] + (a[1] - a[0]) * u, y = th.y - a[3] - (a[2] - a[3]) * v; if (mine(x, y)) return [x, y]; } return null;
}
/** The snuggest place for somebody: as many wishes as can be, the first above all. */
export function nook(w, th) {
  const g = kindOf(th), levels = new Set([0]); for (const o of w.things) if (o !== th && !o.hop && !isGuest(o)) for (const a of kindOf(o).parts ?? []) if (a[1] - a[0] > 0.5) levels.add(Math.round((o.y - a[2]) * 100) / 100);
  let best = null, cost = 0.5; for (const y of levels) { const xs = []; for (let x = w.lo + g.w / 2; x <= w.hi - g.w / 2; x += 0.24) xs.push(x); for (const o of w.things) if (o !== th && !o.hop && o.y > y - 3) for (const a of partsOf(o)) if (o.y - a[2] < y - 0.05 && o.y - a[3] > y - g.h) xs.push(o.x + a[1] + g.w / 2 + 0.01, o.x + a[0] - g.w / 2 - 0.01);
    for (const x of xs) { if (x < w.lo + g.w / 2 || x > w.hi - g.w / 2) continue; const f = fit(w, th, x, y); if (abs(f.x - x) > 0.05 || abs(f.y - y) > 0.05) continue; const r = rest(w, th, x, y); if (abs(r.y - y) > 0.05 || (r.on.length && (x < r.l || x > r.r)) || r.on.some((id) => isGuest(byId(w, id)))) continue; if (!ask(w, th, g.wants[0], x, y)) continue; let q = 1; for (const k of g.wants.slice(1)) if (ask(w, th, k, x, y)) q += 1; q -= abs(x - w.W / 2) * 0.004; if (q > cost) { cost = q; best = { x, y, q }; } } }
  return best;
}
/** Nowhere under a blanket: which blanket, thrown where, would make a place and take nobody else's? */
function cover(w, th, tried) {
  const roofed = w.things.filter((o) => isGuest(o) && o.got?.roof && o !== th), list = [...w.things.filter((o) => o.kind.startsWith('fold:') && !CLOTHS[o.kind.slice(5)].string).map((o) => ({ id: o.id, long: CLOTHS[o.kind.slice(5)].long })), ...w.cloths.filter((c) => !CLOTHS[c.kind].string).map((c) => ({ cloth: c.id, long: CLOTHS[c.kind].long }))].sort((a, b) => b.long - a.long);
  let budget = 9; for (const it of list) for (let i = 0; i < w.W; i += 1.5) { const x = w.W / 2 + (i % 3 < 1 ? 1 : -1) * i / 2, k = `${th.id} ${it.id ?? it.cloth} ${x.toFixed(1)}`; if (tried[k] || x < 1.5 || x > w.W - 1.5) continue; if (budget-- <= 0) return 'later'; tried[k] = 1; const v = supposing(w, it, x); if (roofed.some((o) => !ask(v, byId(v, o.id), 'roof'))) continue; if (nook(v, byId(v, th.id))) return { it, x, y: -w.high + 1.4 }; }
  return null;
}
function able(w, me, { memory: m, t }) {
  // a robot of the tools has no picture and points by the rules' own measure; one that holds a player's controls points through the picture. It looks which
  m.at ??= [w.W / 2, -4]; if (m.told) { m.off = hypot(w.px - m.told[0], w.py - m.told[1]) > 0.12 ? (m.off ?? 0) + 1 : 0; if (m.off > 6 && !w.held?.id) { m.real = !m.real; m.off = -6; } }
  const at = (x, y, grip = 0) => { m.told = [x, y]; return { point: see(w, x, y, m.real), grip }; };
  if (w.phase !== 'evening') { m.job = null; m.night = 0; return at(m.at[0], m.at[1], w.phase === 'out' && w.t > 7 && w.t < 7.3 ? 1 : 0); }
  if (m.night !== w.night) { m.night = w.night; m.plan = (w.tall ? TALL : WIDE)[w.order[w.night - 1]]?.map((p) => [...p]) ?? []; m.tries = {}; m.threw = {}; m.fail = {}; m.rooms = 0; m.pulls = 0; m.wait = t + (w.night === 1 ? 0.8 : 0.4); }
  const go = (to, s) => { const d = hypot(to[0] - m.at[0], to[1] - m.at[1]), k = min(1, (s ?? 0.22) / (d || 1)); m.at = [m.at[0] + (to[0] - m.at[0]) * k, m.at[1] + (to[1] - m.at[1]) * k]; return d < 0.02; };
  const J = m.job;
  if (J) {                                                 // go there, take it, carry it, put it down, watch it land
    if (J.go === 'to') { const h = J.cord ? [w.cord.x, w.cord.y] : w.held ? m.at : J.it && (J.it.cloth ? w.cloths.some((c) => c.id === J.it.cloth) : byId(w, J.it.id)) ? hold(w, J.it) : null; if (!h) { m.job = null; m.lost = (m.lost ?? 0) + 1; return at(...m.at); } if (go(h)) { J.go = 'take'; J.t = t; } return at(...m.at); }
    if (J.go === 'take') { if (t - J.t < 0.12) return at(...m.at, 0); if (J.cord) { if (t - J.t > 0.3) m.job = null; m.wait = t + 1; return at(...m.at, 1); } J.go = 'carry'; J.t = t; J.was = { ...J, px: J.x, py: J.y }; return at(...m.at, 1); }
    if (J.go === 'carry') { if (!w.held) { if (t - J.t > 0.2) m.job = null; return at(...m.at, 1); } if (J.it && (w.held.id ?? 0) !== (J.it.id ?? 0) && !(J.new)) { const f = J.it.id && !byId(w, J.it.id); if (!f) { J.x = m.at[0]; J.y = m.at[1] - 0.05; } J.new = true; } const h = w.held, o = h.id ? [h.dx, h.dy] : [0, 0], to = [J.x + o[0], J.y + o[1]], up = min(to[1], h.id ? -0.2 : to[1]); if (go([to[0], up], 0.2)) { J.go = 'let'; J.t = t; } return at(...m.at, 1); }
    if (t - J.t > 0.15) { m.job = null; m.wait = t + (J.pause ?? 1); } return at(...m.at, J.stick && t - J.t < 0.05 ? 1 : 0);
  }
  if (t < m.wait) return at(...m.at);
  m.kept ??= {}; const odd = !w.held && w.night > 1 && w.things.find((q) => !isGuest(q) && !PLANNED.has(q.kind) && !m.kept[q.id] && abs(q.x - HEAP(w)) > 0.8 && !q.air); if (odd) { m.kept[odd.id] = 1; m.job = { go: 'to', it: { id: odd.id }, x: HEAP(w), y: -0.3 }; return at(...m.at); }
  // the last evening: everything out of the middle, the moon in, the parachute over it
  const who = m.plan.length || w.held ? null : [...w.things].sort((a, b) => (b.kind === 'moon') - (a.kind === 'moon')).find((q) => isGuest(q) && !q.hop && !q.roofed && (q.kind === 'moon' || (m.fail?.[q.id] && m.rooms < 24))); if (who && who.id !== m.whose) { m.whose = who.id; m.moon = 0; m.tent = 0; }
  if (who && !(m.moon > 40)) { m.rooms++;
    m.moon = (m.moon ?? 0) + 1; const mid = w.tall ? w.W / 2 : 9.3, moon = who, H = kindOf(who).h, half = kindOf(who).w / 2, put_ = Math.abs(moon.x - mid) < 0.3 && moon.y > -0.2, inWay = w.things.filter((q) => q !== moon && !['hatstand', 'balloons'].includes(q.kind) && Math.abs(q.x - mid) < half + 0.06 + kindOf(q).w / 2 && q.y - 0.05 > -H - 0.1).sort((p, q) => p.y - kindOf(p).h - (q.y - kindOf(q).h));
    const clear = (q) => { const g = kindOf(q); let best = null, cost = 1e9; for (let x = w.lo + g.w / 2; x <= w.hi - g.w / 2; x += 0.3) { if (Math.abs(x - mid) < half + 0.12 + g.w / 2) continue; const y = rest(w, q, x, -w.high + g.h + 0.2).y, c = -y * 2 + Math.abs(x - q.x) * 0.2; if (-y + g.h < w.high - 0.4 && c < cost) { cost = c; best = [x, y - 0.1]; } } return best; };
    if (!put_ && inWay.length) { const to = clear(inWay[0]); if (to) { m.job = { go: 'to', it: { id: inWay[0].id }, x: to[0], y: to[1], pause: 0.4 }; return at(...m.at); } }
    if (!put_) { m.job = { go: 'to', it: { id: moon.id }, x: mid, y: 0 }; return at(...m.at); }
    if (!m.tent) { m.tent = 1; for (const [k, x] of [['hatstand', mid - half - 0.6], ['balloons', mid + half + 0.8]]) m.plan.push([k, x, 0]); const long = w.cloths.filter((c) => !CLOTHS[c.kind].string).sort((a, b) => CLOTHS[b.kind].long - CLOTHS[a.kind].long)[0]; m.plan.push([w.things.some((q) => q.kind === 'fold:tent') || !long ? 'c:tent' : `c:${long.kind}`, mid, -w.high + 1.6]); }
  }
  if (w.held) { const p = m.plan.shift() ?? ['', w.W / 2, -4.2]; m.job = { go: 'carry', x: p[1], y: p[2], stick: true, t, pause: 2.8 }; return at(...m.at, 0); }
  const next = m.plan[0]; if (next && !w.held) { const it = find(w, next[0]); if (it) { m.plan.shift(); m.job = { go: 'to', it, x: next[1], y: next[2], pause: next[0].startsWith('c:') ? 2.8 : 0.9 }; return at(...m.at); } if (w.queue.length || w.things.some((q) => q.hop)) return at(...m.at); m.plan.shift(); return at(...m.at); }
  if (w.queue.length || w.things.some((q) => q.hop)) return at(...m.at);
  for (const th of w.things) if (isGuest(th) && !th.roofed && !th.air && (m.tries[th.id] ?? 0) < 4) { m.tries[th.id] = (m.tries[th.id] ?? 0) + 1; const n = nook(w, th); if (n) { m.job = { go: 'to', it: { id: th.id }, x: n.x, y: n.y }; return at(...m.at); } const c = cover(w, th, (m.threw ??= {})); if (!c) (m.fail ??= {})[th.id] = 1; if (c === 'later') { m.tries[th.id]--; m.wait = t + 0.4; return at(...m.at); } if (c) { m.tries[th.id]--; m.job = { go: 'to', it: c.it, x: c.x, y: c.y, pause: 2.8 }; return at(...m.at); } }
  if (w.ready || !(m.pulled > t - 2.5)) { if (!w.ready && ++m.pulls % 2 === 0) { m.tries = {}; m.threw = {}; m.whose = 0; } m.pulled = t; m.job = { go: 'to', cord: true }; }
  return at(...m.at);
}
export const bots = { able, idle: () => ({}) };
void CLOTHS; void GUESTS; void landing; void clothAt;
