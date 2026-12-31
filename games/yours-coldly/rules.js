// The rules. Two things side by side do something together, and that makes them warm. Warmth thaws the snow, and where it's thawed there is room to build.
// The higher, the colder: only a close and mixed village warms the top. Nothing is lost here and the snow never comes back.
import { KINDS, GIFTS, MARKS, MEET, NAMES, keyOf } from './things.js';

const { round, max, min, hypot, abs, sin, floor } = Math;
const HOUSES = 3;                                          // storeys at most
export const HAND = 4;
export const at = (w, i, j) => (i < 0 || j < 0 || i >= w.W || j >= w.D ? -1 : i + j * w.W);

export function begin({ rng, n, options }) {
  const tall = !!options.tall, W = tall ? 9 : 13, D = tall ? 14 : 10, N = W * D, lv = new Array(N).fill(0), pa = rng.range(0, 6), pb = rng.range(0, 6);
  for (let j = D - 1; j >= 0; j--) for (let i = 0; i < W; i++) {
    const r = D - 1 - j, up = r / (D - 1), x = i / (W - 1), want = r < 2 ? 0 : max(0, up * 5.4 - 0.5 + 0.55 * sin(x * 5 + pa) + 0.35 * sin(x * 11 + pb) - abs(x - 0.45) * 1.1), under = r ? lv[i + (j + 1) * W] : 0;
    lv[i + j * W] = max(under, min(under + 1, 5, round(want)));
  }
  const w = { W, D, lv, grid: Array.from({ length: N }, () => []), p: {}, ids: 0, heat: new Array(N).fill(0), warm: new Array(N).fill(0), marks: [], awake: 0, found: {}, met: [], kinds: [...GIFTS[0]], fresh: [], hand: [], sel: 0, pocket: null, cur: null, by: 'stick', ptr: null, wait: 0, wish: null, who: rng.int(NAMES.length), eve: null, line: [], t: 0, placed: 0, close: false, free: false, man: 0, over: null, hold: 0, spots: [] };
  for (const [id, m] of Object.entries(MARKS)) {
    const jig = id === 'elder' ? 0 : 0.03, x0 = min(W - m.w, max(0, round((m.u + rng.range(-jig, jig)) * (W - 1) - (m.w - 1) / 2))), z0 = min(D - m.d, max(0, round((1 - m.v) * (D - 1) - (m.d - 1) / 2))), cells = [];
    for (let j = z0; j < z0 + m.d; j++) for (let i = x0; i < x0 + m.w; i++) cells.push(at(w, i, j));
    const l = id === 'elder' ? 5 : max(...cells.map((c) => lv[c])); for (const c of cells) lv[c] = l;
    // nothing in front of it may stand higher, and nothing behind it lower
    for (const c of cells) { const i = c % W; for (let j = floor(c / W) + 1; j < D; j++) lv[at(w, i, j)] = min(lv[at(w, i, j)], l); for (let j = floor(c / W) - 1; j >= 0; j--) lv[at(w, i, j)] = max(lv[at(w, i, j)], l); }
    w.marks.push({ id, cells, x: x0 + (m.w - 1) / 2, z: z0 + (m.d - 1) / 2, awake: false });
  }
  for (const m of w.marks) { const l = lv[m.cells[0]]; for (const c of m.cells) lv[c] = l; }
  // where the snowman stands, chapter by chapter: always up in the cold
  const free = (i, j) => at(w, i, j) >= 0 && !markAt(w, i, j);
  for (let k = 0; k <= 8; k++) { const up = min(0.97, 0.42 + k * 0.08), j0 = round((1 - up) * (D - 1)), side = k % 2 ? 0.7 : 0.32; let best = null; for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) if (free(i, j)) { const off = hypot(i - side * (W - 1), (j - j0) * 1.6); if (!best || off < best.off) best = { off, i, j }; } w.spots.push([best.i, best.j]); }
  // the first patch of grass, in the middle at the front
  const mid = (W - 1) / 2; for (let j = D - 3; j < D; j++) for (let i = 0; i < W; i++) if (hypot((i - mid) * 0.8, j - (D - 1)) < 2.3 && !markAt(w, i, j)) w.warm[at(w, i, j)] = 1;
  w.cur = [round(mid), D - 2]; w.hand = ['house', 'fire', 'tree', 'bench'];
  return w;
}
export const markAt = (w, i, j) => { const c = at(w, i, j); return w.marks.find((m) => m.cells.includes(c)) ?? null; };
const topOf = (w, c) => w.p[w.grid[c].at(-1)] ?? null;
/** What colour the next thing will be. */
export const hueOf = (w) => ((w.ids + 4) * 3) % 5;
export const held = (w) => w.pocket ?? w.hand[w.sel];

/** May this go there? { ok, y: which storey, why } */
export function room(w, kind, i, j) {
  const c = at(w, i, j); if (c < 0) return { ok: false, why: 'off' }; const m = markAt(w, i, j); if (!w.warm[c]) return { ok: false, why: 'cold' }; if (m) return { ok: false, why: 'mark' };
  const s = w.grid[c]; if (!s.length) return { ok: true, y: 0 }; const top = topOf(w, c); if (top.kind !== 'house' || (kind === 'house' && s.length >= HOUSES)) return { ok: false, why: 'full' };
  return { ok: true, y: s.length };
}
/** Whom it would meet there: [{ key, a: the other's id or a mark's name, first }]. Each kind of meeting once. */
export function meets(w, kind, i, j, y, self = 0) {
  const out = [], seen = new Set(), add = (key, id) => { if (MEET[key] && !seen.has(key)) { seen.add(key); out.push({ key, with: id, first: !w.found[key] }); } };
  const s = w.grid[at(w, i, j)]; if (y > 0 && kind !== 'house') add(`up|${kind}`, s[y - 1]);
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const c = at(w, i + di, j + dj); if (c < 0) continue; const m = markAt(w, i + di, j + dj); if (m) { if (m.awake) add(keyOf(m.id, kind), m.id); continue; }
    for (const id of w.grid[c]) if (id !== self) add(keyOf(w.p[id].kind, kind), id);
  }
  return out;
}
const spread = (d, reach) => (d >= reach ? 0 : (1 - d / reach) ** 1.3);
/** What the ground is told by everything warm, `more` being something that isn't there yet: { i, j, heat }. */
export function warmth(w, n, more = null) {
  const src = w.marks.filter((m) => m.awake).map((m) => [m.x, m.z, 2.2]); for (const id in w.p) { const p = w.p[id]; src.push([p.i, p.j, p.heat]); } if (more) src.push([more.i, more.j, more.heat]);
  const out = new Array(w.W * w.D).fill(0); for (const [x, z, h] of src) for (let j = max(0, floor(z - n.reach)); j < min(w.D, z + n.reach); j++) for (let i = max(0, floor(x - n.reach)); i < min(w.W, x + n.reach); i++) out[i + j * w.W] += h * spread(hypot(i - x, j - z), n.reach);
  return out;
}
export const needs = (w, n, c) => n.cold + n.climb * w.lv[c];
export const heatOf = (kind, meetings) => KINDS[kind].heat + 0.42 * min(6, meetings);
const roomLeft = (w) => { let k = 0; for (let c = 0; c < w.grid.length; c++) if (w.warm[c] && !w.grid[c].length && !w.marks.some((m) => m.cells.includes(c))) k++; return k; };

function thaw(w, n, say, from = null) {
  const h = warmth(w, n), news = []; for (let c = 0; c < h.length; c++) { w.heat[c] = max(w.heat[c], h[c]); if (!w.warm[c] && w.heat[c] >= needs(w, n, c)) { w.warm[c] = 1; news.push(c); } }
  // the first things, and every new meeting, melt something at once: the nearest snow that is nearly warm enough
  if (from && !news.length) { let best = -1, b = -9; for (let c = 0; c < h.length; c++) if (!w.warm[c]) { const d = hypot((c % w.W) - from.i, floor(c / w.W) - from.j); if (d > 3.6 || (w.placed < 5 && w.marks.some((m) => m.cells.includes(c)))) continue; const q = w.heat[c] / needs(w, n, c) - d * 0.3; if (q > b) { b = q; best = c; } } if (best >= 0) { w.warm[best] = 1; news.push(best); } }
  // when nothing has woken for a while, the thaw finds its own way to whoever sleeps nearest, a square with each thing put down
  if (w.placed - (w.since ?? 0) > (w.awake ? 13 : 6) && w.marks.some((m) => !m.awake)) {
    let near = null; for (const m of w.marks) if (!m.awake && (m.id !== 'elder' || w.awake >= n.last)) for (let c = 0; c < h.length; c++) if (w.warm[c]) { const d = hypot((c % w.W) - m.x, floor(c / w.W) - m.z); if (!near || d < near.d) near = { d, m }; }
    if (near) { let best = -1, b = 99; for (let c = 0; c < h.length; c++) if (!w.warm[c]) { const i = c % w.W, j = floor(c / w.W); if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, e]) => { const q = at(w, i + a, j + e); return q >= 0 && w.warm[q]; })) continue; const d = hypot(i - near.m.x, j - near.m.z); if (d < b) { b = d; best = c; } } if (best >= 0) { w.warm[best] = 1; news.push(best); } }
  }
  while (roomLeft(w) < 3) { let best = -1, b = -1; for (let c = 0; c < h.length; c++) if (!w.warm[c]) { const q = w.heat[c] / needs(w, n, c); if (q > b) { b = q; best = c; } } if (best < 0) break; w.warm[best] = 1; news.push(best); }
  if (news.length) say('thaw', { cells: news, much: news.length });
  for (const m of w.marks) if (!m.awake && w.placed >= 5 && m.cells.filter((c) => w.warm[c]).length * 2 >= m.cells.length && !(m.id === 'elder' && w.awake < n.last)) { if (w.eve || w.line.length) { if (!w.line.includes(m.id)) w.line.push(m.id); } else wake(w, m, say); }
}
function wake(w, m, say) {
  m.awake = true; w.awake++; w.since = w.placed; for (const c of m.cells) w.warm[c] = 1; const last = m.id === 'elder', gifts = last ? [] : GIFTS[w.awake] ?? [];
  if (last) for (const o of w.marks) if (o.id === 'balloon' && !o.awake) { o.awake = true; w.awake++; for (const c of o.cells) w.warm[c] = 1; }
  w.eve = { mark: m.id, x: m.x, z: m.z, t: 0, k: w.awake, last, read: 0, gifts }; say('wake', { mark: m.id, x: m.x, z: m.z, k: w.awake, last });
  if (last) { const cells = []; for (let c = 0; c < w.warm.length; c++) if (!w.warm[c]) { w.warm[c] = 1; cells.push(c); } if (cells.length) say('thaw', { cells, much: cells.length, all: true }); }
}

/** One more for the basket. New things come first, what somebody wishes for turns up soon, and no two alike if it can be helped. */
function deal(w, rng) {
  if (w.fresh.length) return w.fresh.shift();
  const has = new Set(w.hand), want = w.wish ? MEET[w.wish.key] : null, wants = want ? [want.a, want.b].filter((k) => KINDS[k] && !has.has(k)) : [];
  if (wants.length && rng.chance(0.55)) return rng.pick(wants);
  return rng.weighted(w.kinds.map((k) => [k, (has.has(k) ? 0.12 : 1) * (k === 'house' ? 3.8 : k === 'tree' ? 1.3 : 1)]));
}
function wishFor(w, rng) {
  const can = Object.keys(MEET).filter((k) => !w.found[k] && k !== w.wish?.key && [MEET[k].a, MEET[k].b].every((x) => x === 'up' || w.kinds.includes(x) || w.marks.some((m) => m.id === x && m.awake)));
  if (!can.length) { w.wish = null; return; } const newest = new Set(w.kinds.slice(-2)), key = rng.weighted(can.map((k) => [k, newest.has(MEET[k].a) || newest.has(MEET[k].b) ? 5 : 1]));
  w.who = (w.who + 1 + rng.int(4)) % NAMES.length; w.wish = { key, who: w.who };
}

export function put(w, n, rng, say, kind, i, j) {
  const r = room(w, kind, i, j); if (!r.ok) return false;
  const list = meets(w, kind, i, j, r.y), hue = hueOf(w), id = ++w.ids, p = (w.p[id] = { id, kind, i, j, y: r.y, hue, m: list.length, heat: heatOf(kind, list.length), dear: 0 }); w.grid[at(w, i, j)].push(id); w.placed++;
  say('put', { thing: kind, id, i, j, y: r.y, meets: list.length, first: list.filter((l) => l.first).length });
  let wished = false;
  for (const l of list) {
    if (l.first) { w.found[l.key] = w.placed; if (w.wish?.key === l.key) { wished = true; p.dear = 1; p.heat += 1.6; say('granted', { i, j, who: w.wish.who }); } }
    const q = w.p[l.with]; if (q) { q.m++; q.heat = heatOf(q.kind, q.m) + q.dear * 1.6; } w.met.push({ key: l.key, a: id, b: l.with }); say('met', { kind: l.key, i, j, first: l.first, other: l.with });
  }
  thaw(w, n, say, w.placed < 6 || list.some((l) => l.first) ? { i, j } : null); if (wished || (!w.wish && w.awake)) wishFor(w, rng);
  return true;
}
function lift(w, i, j, say) {
  const c = at(w, i, j); if (c < 0 || !w.grid[c].length || w.pocket) return false; const id = w.grid[c].pop(), p = w.p[id];
  for (const m of w.met) if (m.a === id || m.b === id) { const o = w.p[m.a === id ? m.b : m.a]; if (o) { o.m--; o.heat = heatOf(o.kind, o.m) + o.dear * 1.6; } }
  w.met = w.met.filter((m) => m.a !== id && m.b !== id); delete w.p[id]; w.pocket = p.kind; say('lift', { thing: p.kind, i, j, y: p.y }); return true;
}
/** Puts down what is held, and takes the next out of the basket. */
function use(w, n, rng, say, i, j) {
  if (!put(w, n, rng, say, held(w), i, j)) return false;
  if (w.pocket) w.pocket = null; else { const k = w.sel; w.hand[k] = null; w.hand[k] = deal(w, rng); say('drawn', { slot: k, thing: w.hand[k] }); }
  return true;
}
function dawn(w, rng, say) {
  const e = w.eve; w.eve = null; w.man = min(8, w.awake); if (e.gifts.length) { w.kinds.push(...e.gifts); w.fresh.push(...e.gifts); w.hand[w.sel] = w.fresh.shift(); const o = (w.sel + 1) % HAND; w.hand[o] = w.fresh.shift() ?? w.hand[o]; }
  wishFor(w, rng); say('dawn', { k: w.awake, gifts: e.gifts }); const next = w.line.shift(); if (next) wake(w, w.marks.find((m) => m.id === next), say);
}

export function step(w, { seats: [me], n, dt, rng, say, end }) {
  w.t += dt; w.wait -= dt; if (w.hold > 0) w.hold -= dt;
  const p = me.point('point'), touch = me.device === 'touch', press = me.pressed('put'); w.glass = touch;
  let moved = false; if (p) { moved = !w.ptr || abs(p.x - w.ptr[0]) + abs(p.y - w.ptr[1]) > 0.0008; if (moved && w.ptr) w.by = 'point'; if (moved) w.ptr = [p.x, p.y]; if (touch && press) w.by = 'point'; }
  const to = p && w.by === 'point' ? p.at ?? { x: p.x * (w.W - 1), z: p.y * (w.D - 1) } : null, box = to?.box ?? null; w.over = box; w.front = to && !box && to.fx !== undefined ? [round(to.fx), round(to.fz)] : null;
  if (w.eve) {
    const e = w.eve; e.t += dt; if (!e.read) { const stay = e.last && (me.pressed('take') || me.pressed('other') || (press && box === 'stay')); if (e.t > n.dusk && (press || stay)) { e.read = e.t; e.stay = stay; say('fold', {}); } }
    else if (e.t > e.read + 0.7) { if (e.last && !e.stay) { const f = Object.keys(w.found).length; end({ won: true, score: f, found: f, placed: w.placed, awake: w.awake, seconds: round(w.t) }); return; } if (e.last) w.free = true; dawn(w, rng, say); }
    return;
  }
  if (to && !box && touch && w.aim && !moved && !press && w.cur) { /* a finger that rests keeps its square, though the picture may still be gliding */ }
  else if (to && !box) { const i = round(to.x), j = round(to.z); if (at(w, i, j) >= 0) w.cur = [i, j]; else if (!touch) w.cur = null; } else if (box && !touch) w.cur = null;
  const s = me.stick('move');
  if (s.len > 0.5) { if (w.wait <= 0) { w.by = 'stick'; const [i, j] = w.cur ?? [round((w.W - 1) / 2), w.D - 2], di = abs(s.x) > 0.4 ? (s.x > 0 ? 1 : -1) : 0, dj = abs(s.y) > 0.4 ? (s.y > 0 ? 1 : -1) : 0; w.cur = [min(w.W - 1, max(0, i + di)), min(w.D - 1, max(0, j + dj))]; w.wait = w.run ? 0.1 : 0.24; w.run = true; say('nudge', {}); } } else { w.wait = 0; w.run = false; }
  const turn = (me.pressed('next') ? 1 : 0) - (me.pressed('prev') ? 1 : 0);
  if (turn) { w.pocket = null; w.sel = (w.sel + turn + HAND) % HAND; say('pick', { slot: w.sel, thing: w.hand[w.sel] }); }
  if (me.pressed('closer') || (press && box === 'closer')) { w.close = !w.close; say('closer', {}); }
  if (me.pressed('other') || (press && box === 'other')) { w.pocket = null; w.fresh.length = 0; const old = [...w.hand]; w.hand = []; for (let k = 0; k < HAND; k++) { let t = deal(w, rng); for (let g = 0; g < 6 && (w.hand.includes(t) || old.includes(t)); g++) t = deal(w, rng); w.hand.push(t); } say('shuffle', {}); }
  if (w.cur && (me.pressed('take') || (press && box === 'take'))) { const [i, j] = box === 'take' && w.last ? w.last : w.front ?? w.cur; if (!lift(w, i, j, say)) say('nothing', { i, j }); }
  if (press && typeof box === 'number') { if (box !== w.sel || w.pocket) { w.pocket = null; w.sel = box; say('pick', { slot: box, thing: w.hand[box] }); } w.drag = true; return; }
  if (press && box) return;
  if (touch && press) { w.aim = true; w.hold = 0; w.from = [p?.x ?? 0, p?.y ?? 0]; return; }
  // a finger that rests on a thing picks it up, and can carry it off
  if (touch && w.aim && w.from && me.held('put') > 0.45) { if (p && abs(p.x - w.from[0]) + abs(p.y - w.from[1]) < 0.03) { const [i, j] = w.front ?? w.cur ?? [-1, -1]; lift(w, i, j, say); } w.from = null; }
  const go = touch ? me.released('put') && (w.aim || w.drag) && !box : press; if (touch && me.released('put')) w.aim = w.drag = false;
  if (!go || !w.cur) return; const [i, j] = w.cur, r = room(w, held(w), i, j); w.last = [i, j];
  if (r.ok) { use(w, n, rng, say, i, j); w.hold = 0.45; } else if (r.why === 'full' && w.hold <= 0) lift(w, i, j, say); else if (r.why === 'mark') { const m = markAt(w, i, j); say('knock', { mark: m.id, x: m.x, z: m.z, i, j }); } else if (r.why !== 'full') say('cold', { i, j });
}

// ---- a pair of hands that knows what goes with what ----
export function plan(w, n, hand = w.hand, dream = 1) {
  let best = null; const count = {}; for (const id in w.p) count[w.p[id].kind] = (count[w.p[id].kind] ?? 0) + 1; const goal = w.marks.filter((m) => !m.awake).map((m) => ({ m, far: min(...m.cells.map((c) => needs(w, n, c) - w.heat[c])) })).sort((a, b) => a.far - b.far)[0]?.m;
  hand.forEach((kind, k) => { if (!kind) return; for (let j = 0; j < w.D; j++) for (let i = 0; i < w.W; i++) { const r = room(w, kind, i, j); if (!r.ok) continue; const l = meets(w, kind, i, j, r.y), first = l.filter((x) => x.first).length, wish = l.some((x) => x.key === w.wish?.key) ? 2 : 0;
    const s = first * 2 * dream + min(3, l.length) * 0.8 + wish + (goal ? -0.45 * hypot(goal.x - i, goal.z - j) : 0) + KINDS[kind].heat * 0.5 - r.y * 0.3 + (kind === 'house' ? 3.4 - (count.house ?? 0) * 0.07 : -(count[kind] ?? 0) * 0.3) + ((i * 7 + j * 13 + k * 5) % 5) * 0.04; if (!best || s > best.s) best = { s, i, j, k, kind }; } });
  return best;
}
/** Goes on building by itself, without a hand: for the title's village and for the pictures. `until(w)` stops it. */
export function grow(w, { n, rng, until, most = 200, say = () => {} }) {
  for (let g = 0; g < most && !until(w); g++) { if (w.eve) { if (w.eve.last) { w.eve = null; w.man = 8; w.free = true; } else dawn(w, rng, say); continue; } const b = plan(w, n); if (!b) break; w.sel = b.k; use(w, n, rng, say, b.i, b.j); w.t += 6; } return w;
}

export const bots = {
  /** Looks at the basket, walks the ring to the best square, puts it down. */
  able: (w, me, { t, n, memory }) => {
    const m = memory, tick = Math.floor(t * 9), up = m.tick !== tick; m.tick = tick; if (!up) return m.now ?? {};
    if (w.eve) return (m.now = { put: tick % 6 === 0 ? 1 : 0 }); if (m.did) { m.did = false; return (m.now = {}); }
    if (m.placed !== w.placed + w.awake * 1000 || !m.b) { m.placed = w.placed + w.awake * 1000; m.b = plan(w, n); m.since = tick; } const b = m.b; if (!b) return (m.now = { other: tick % 4 === 0 ? 1 : 0 });
    if (w.sel !== b.k) { m.did = true; return (m.now = { next: 1 }); } const [i, j] = w.cur ?? [0, 0], x = Math.sign(b.i - i), y = Math.sign(b.j - j); if (w.glass) { if (tick - m.since < 3) return (m.now = { point: { at: { x: b.i, z: b.j } } }); if (tick - m.since > 40) { m.b = null; return (m.now = {}); } m.did = tick % 3 === 0; return (m.now = m.did ? { point: { at: { x: b.i, z: b.j } }, put: 1 } : { point: { at: { x: b.i, z: b.j } } }); } if (x || y) return (m.now = { move: [x, y] });
    if (tick - m.since < 5) return (m.now = {}); m.did = true; if (tick - m.since > 60) m.b = null; return (m.now = { put: 1 });
  },
  idle: () => ({}),
};
