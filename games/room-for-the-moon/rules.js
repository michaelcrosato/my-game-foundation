// Room for the Moon, the rules: things stand on things, blankets fall over them, and whoever comes in wants a snug place under one.
// Metres; x to the right, y DOWN, the floor is y = 0, so everything stands at y <= 0. No page, no clock, no Math.random().
import { THINGS, CLOTHS, GUESTS, NIGHTS } from './stuff.js';
export { bots } from './robots.js';
const { abs, min, max, hypot, sin, PI, floor, ceil, sign } = Math, clamp = (v, a, b) => min(b, max(a, v));
export const SEG = 0.25, SKIN = 0.07;

export const kindOf = (th) => THINGS[th.kind] ?? GUESTS[th.kind] ?? { w: 0.95, h: 0.42, parts: [[-0.47, 0.47, 0.42, 0, 's']] };
export const isGuest = (th) => !!GUESTS[th.kind];
const bodies = {}; for (const [k, g] of Object.entries(GUESTS)) bodies[k] = [[-g.w / 2, g.w / 2, g.h, 0]];
const FOLD = [[-0.47, 0.47, 0.42, 0, 's']], POPPED = [[-0.2, 0.2, 0.24, 0]];
export const partsOf = (th) => (th.pop > 0 ? POPPED : bodies[th.kind] ?? THINGS[th.kind]?.parts ?? FOLD);
export const midOf = (th) => ({ x: th.x, y: th.y - (th.pop > 0 ? 0.2 : kindOf(th).h / 2) });
export const byId = (w, id) => w.things.find((t) => t.id === id), clothById = (w, id) => w.cloths.find((c) => c.id === id);
export const guestsOf = (w) => w.things.filter(isGuest);

// ---- begin ----
export function begin({ options, rng }) {
  if (options.fort) { const w = JSON.parse(JSON.stringify(options.fort)); Object.assign(w, { free: true, over: false, phase: 'evening', t: 0, night: w.night + 1, held: null, queue: [] }); extra(w, rng); return w; }
  const tall = !!options.tall, W = tall ? 10 : 18, mid = W / 2;
  const w = { W, tall, order: NIGHTS.map((_, i) => i).filter((i) => !tall || (i !== 8 && i !== 10)), asked: 0, lo: 0, hi: W, high: tall ? 14.5 : 9.2, win: { x: mid, y: tall ? -10.6 : -6.6, r: tall ? 1.7 : 1.5 }, cord: { x: tall ? 8.7 : 13.7, y: tall ? -8.2 : -5.6, pull: 0 },
    night: 1, phase: 'evening', t: 0, ids: 1, things: [], cloths: [], held: null, hover: null, queue: [], gifts: [], flick: 0, stir: 1, px: W / 2, py: -4, vx: 0, vy: 0, moves: 0, thrown: 0, snugs: 0 };
  put(w, 'chair', mid - 1.98, 0); put(w, 'chair2', mid + 1.98, 0); put(w, 'cushion', mid + (tall ? 3.6 : 5), 0);
  const c = newCloth(w, 'red', mid, -4.4); w.held = { cloth: c.id, t: 0, stick: true }; open(w, NIGHTS[0], true);
  return w;
}
function open(w, night, first = false) {
  w.queue = []; w.given = w.gifts.map((g) => ({ ...g })); let at = first ? 9999 : 0.5; for (const g of w.gifts) { w.queue.push({ at, kind: g.kind, from: g.from }); at += 0.55; } w.gifts = [];
  for (const k of night.things) { w.queue.push({ at, kind: k }); at += 0.55; } at += first ? 0 : 1.4;
  for (const k of night.guests) { w.queue.push({ at, guest: k }); at += 1.15; }
}
/** After the moon: every evening something at random, and a cousin while there is room. */
function extra(w, rng) { const some = Object.keys(THINGS), night = { things: [rng.pick(some), rng.pick(some)], guests: [] }; if (guestsOf(w).length < 22) night.guests.push(rng.pick(Object.keys(GUESTS).filter((k) => k !== 'moon'))); open(w, night); }
export function put(w, kind, x, y) { const th = { id: w.ids++, kind, x, y, vy: 0, air: 0, born: w.t }; if (GUESTS[kind]) Object.assign(th, { got: {}, roofed: false, full: false, gave: false, melt: 0 }); w.things.push(th); return th; }
export function newCloth(w, kind, x, y) {
  const long = CLOTHS[kind].long, n = ceil(long / SEG) + 1, p = []; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * long * 0.62; p.push([x + u, y + (1 - 4 * (u / long / 0.62) ** 2) * 0.5, x + u, y]); }
  const c = { id: w.ids++, kind, p, awake: 3, skip: [], hit: 0 }; w.cloths.push(c); return c;
}

// ---- where a thing may stand ----
const touch = (ax, bx, cx, dx) => min(bx, dx) - max(ax, cx);
/** The solid parts of everything else near x, as flat numbers: left, right, top, bottom. A drag asks this hundreds of times a second. */
function near(w, th, x, reach) { const out = []; for (const o of w.things) { if (o === th || o.hop) continue; for (const b of partsOf(o)) if (b[4] !== 'c' && o.x + b[1] > x - reach && o.x + b[0] < x + reach) out.push(o.x + b[0], o.x + b[1], o.y - b[2], o.y - b[3]); } return out; }
function free(w, th, x, y, R = near(w, th, x, kindOf(th).w / 2 + 0.1)) {
  for (const a of partsOf(th)) { const l = x + a[0] + 0.03, r = x + a[1] - 0.03, t = y - a[2] + 0.03, b = y - a[3] - 0.03; for (let i = 0; i < R.length; i += 4) if (R[i] < r && R[i + 1] > l && R[i + 2] < b && R[i + 3] > t) return false; }
  return true;
}
/** How far down it goes from (x, y), and what it then stands on: { y, l, r, on: [ids], soft }. */
export function rest(w, th, x, y) {
  let to = 0, l = -99, r = 99, on = [], soft = false; const P = partsOf(th);
  for (const o of w.things) { if (o === th || o.hop || abs(o.x - x) > 4) continue; for (const a of P) for (const b of partsOf(o)) { const A = max(x + a[0], o.x + b[0]), B = min(x + a[1], o.x + b[1]); if (B - A <= 0.03) continue; const top = o.y - b[2] + a[3]; if (top < y - 0.06) continue; if (top < to - 0.004) { to = top; l = A; r = B; on = [o.id]; soft = b[4] === 's'; } else if (abs(top - to) < 0.004 && to < 0) { l = min(l, A); r = max(r, B); on.push(o.id); soft ||= b[4] === 's'; } } }
  return { y: to, l, r, on, soft };
}
/** The nearest place to (x, y) where it fits. A near miss is a hit. */
export function fit(w, th, x, y) {
  const k = kindOf(th), lo = w.lo + k.w / 2, hi = w.hi - k.w / 2; x = clamp(x, lo, hi); y = clamp(y, -w.high + k.h + 0.2, 0); const R = near(w, th, x, k.w / 2 + 1.7); if (free(w, th, x, y, R)) return { x, y };
  let best = null, cost = 1e9; for (let i = 0; i <= 9; i++) for (const s of i ? [-1, 1] : [1]) for (let j = -3; j <= 12; j++) { const X = clamp(x + s * i * 0.17, lo, hi), Y = min(0, y - j * 0.14), q = abs(X - x) * 1.1 + (j < 0 ? -j * 0.12 : j * 0.14); if (q < cost && free(w, th, X, Y, R)) { best = { x: X, y: Y }; cost = q; } }
  if (best) return best; for (let Y = y; Y > -w.high + k.h; Y -= 0.14) if (free(w, th, x, Y, R)) return { x, y: Y }; return { x, y: -w.high + k.h + 0.2 };
}
/** Pulled in until its middle is over something. */
function balance(w, th, x, y) { for (let i = 0; i < 14; i++) { const r = rest(w, th, x, y); if (!r.on.length || (x >= r.l - 0.02 && x <= r.r + 0.02)) return { x, ...r }; const X = x + sign((r.l + r.r) / 2 - x) * 0.1; if (!free(w, th, X, r.y)) return { x, ...r }; x = X; } return { x, ...rest(w, th, x, y) }; }
export function landing(w, th, x, y) { const f = fit(w, th, x, y); return balance(w, th, f.x, f.y); }

// ---- cloth ----
/** The highest the cloth is over x, or null. */
export function clothAt(c, x, under = 1e9) { let best = null; for (let i = 1; i < c.p.length; i++) { const a = c.p[i - 1], b = c.p[i]; if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue; const y = a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); if (y < under && (best === null || y < best)) best = y; } return best; }
function drape(w, c, dt, say) {
  const { p } = c, n = p.length, held = w.held?.cloth === c.id, kd = CLOTHS[c.kind], long = kd.long, air = kd.string ? 0.99 : c.kind === 'tent' ? 0.86 : 0.9, g = held ? 13 : 15, light = []; let fast = 0;
  // between two things that hold it up it is drawn taut by its own hanging ends: a tent, not a hammock
  for (let j = 1; j < (c.on?.length ?? 0); j++) { const a = c.on[j - 1], b = c.on[j]; if (b - a < 2) continue; const full = hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]) / ((b - a) * SEG), k = clamp((full - 0.72) / 0.2, 0, 1); for (let i = a + 1; i < b; i++) light[i] = 1 - 0.92 * k; }
  for (let i = 0; i < n; i++) { const a = p[max(0, i - 1)], b = p[min(n - 1, i + 1)], q = p[i]; let vx = q[0] - q[2], vy = q[1] - q[3]; const ax = i ? a[2] : a[0], ay = i ? a[3] : a[1], L = hypot(b[0] - ax, b[1] - ay) || 1, nx = -(b[1] - ay) / L, ny = (b[0] - ax) / L, vn = vx * nx + vy * ny; vx = (vx - vn * nx * (1 - air)) * (held ? 0.995 : 0.975); vy = (vy - vn * ny * (1 - air)) * 0.995; const v = hypot(vx, vy); if (v > 0.32) { vx *= 0.32 / v; vy *= 0.32 / v; } const taut = light[i] ?? 1; if (taut < 1) { vx *= 0.93; vy *= 0.93; } q[2] = q[0]; q[3] = q[1]; q[0] += vx + (c.on?.length && !held ? (i < c.on[0] ? -1 : i > c.on.at(-1) ? 1 : 0) * 5.5 : c.hit ? 0 : (i / (n - 1) - 0.5) * 44) * dt * dt; q[1] += vy + g * taut * dt * dt; }      // loose ends stand out a little, as if pegged: a tent has room in it
  if (c.drift) { const d = sign(c.drift) * min(abs(c.drift), dt * 2.6); c.drift -= d; if (abs(c.drift) < 0.001) c.drift = 0; for (const q of p) { q[0] += d; q[2] += d; } }
  const A = round2(n * 0.05), B = n - 1 - A, half = ((B - A) / (n - 1)) * long * 0.492, hx = held ? clamp(w.px, w.lo + 0.4, w.hi - 0.4) : 0, hy = w.py - (w.held?.up ?? 0);
  const round_ = []; if (!held) { let l = 1e9, r = -1e9, b = -1e9; for (const q of p) { l = min(l, q[0]); r = max(r, q[0]); b = max(b, q[1]); } for (const o of w.things) { if (o.hop || c.skip.includes(o.id) || w.held?.id === o.id || abs(o.x - (l + r) / 2) > (r - l) / 2 + 2) continue; for (const a of partsOf(o)) if (o.y - a[2] < b + 0.3) round_.push([o.x + a[0] - SKIN, o.x + a[1] + SKIN, o.y - a[2] - SKIN, o.y - a[3] + SKIN]); } }
  // each point only minds what is within a step of it
  const close = held ? null : p.map((q) => round_.filter((r) => q[0] > r[0] - 0.4 && q[0] < r[1] + 0.4 && q[1] > r[2] - 0.4 && q[1] < r[3] + 0.4));
  let hits = 0; const tops = [];
  for (let k = 0; k < 14; k++) {
    if (held) for (const [i, s] of [[A, -1], [B, 1]]) { p[i][0] = hx + s * half; p[i][1] = hy; }
    const back = k & 1; for (let j = 1; j < n; j++) { const i = back ? n - j : j, a = p[i - 1], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1e-6; if (d > SEG) { const f = ((d - SEG) / d) * 0.5; a[0] += dx * f; a[1] += dy * f; b[0] -= dx * f; b[1] -= dy * f; } else if (d < SEG * 0.8 && !kd.string) { const f = ((d - SEG * 0.8) / d) * 0.2; a[0] += dx * f; a[1] += dy * f; b[0] -= dx * f; b[1] -= dy * f; } }      // it stretches a very little and doesn't bunch up
    if (!kd.string || k % 4 === 0) for (let i = 2; i < n; i++) { const a = p[i - 2], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1e-6, m = SEG * (kd.string ? 1.1 : 1.45); if (d < m) { const f = ((d - m) / d) * 0.12; a[0] += dx * f; a[1] += dy * f; b[0] -= dx * f; b[1] -= dy * f; } }
    if (!held && (k > 10 || k % 3 === 2)) for (let i = 0; i < n; i++) {
      const q = p[i]; let on = 0; if (q[1] > -SKIN) { q[1] = -SKIN; on = 0.12; } q[0] = clamp(q[0], w.lo + 0.05, w.hi - 0.05);
      for (const r of close[i]) if (q[0] > r[0] && q[0] < r[1] && q[1] > r[2] && q[1] < r[3]) { const up = q[1] - r[2], l = q[0] - r[0], R = r[1] - q[0], s = min(l, R); if (q[3] <= r[2] + 0.02 || up < s * 1.1) { q[1] = r[2]; on = 0.1; if (k === 13 && r[2] < -0.5) tops.push(i); } else if (l < R) q[0] = r[0]; else q[0] = r[1]; on ||= 0.8; }
      if (on && k === 13) { hits++; const d = q[0] - q[2]; if (on < 0.2) q[0] = q[2] + (abs(d) < 0.06 ? 0 : d * on); q[2] = q[0] - d * on * 0.5; q[3] = q[1] - (q[1] - q[3]) * 0.4; }
    }
  }
  c.on = held ? [] : tops; if (held) return;
  for (const q of p) fast = max(fast, hypot(q[0] - q[2], q[1] - q[3]));
  if (hits > 2 && !c.hit) { c.hit = 1; const m = p[n >> 1]; say('flump', { kind: c.kind, x: m[0], y: m[1], long, id: c.id }); }
  c.awake -= dt * (fast < 0.0035 ? 4 : 1); if (c.awake <= 0) { for (const q of p) { q[2] = q[0]; q[3] = q[1]; for (let i = 0; i < 4; i++) q[i] = Math.round(q[i] * 1000) / 1000; } if (!c.lain) { c.lain = 1; say('lain', { id: c.id }); } }
}
/** What would happen if a blanket were let go over x: the world as it would lie then. For robots, who can't picture it. */
export function supposing(w, it, x) {
  const v = JSON.parse(JSON.stringify({ ...w, queue: [], held: null })); let c; if (it.cloth) { c = clothById(v, it.cloth); v.cloths = v.cloths.filter((q) => q !== c); } else v.things = v.things.filter((t) => t.id !== it.id);
  const kind = c?.kind ?? byId(w, it.id).kind.slice(5), q = newCloth(v, kind, x, -w.high + 1.4), n = q.p.length, long = CLOTHS[kind].long; q.p.forEach((e, i) => { e[0] = e[2] = clamp(x + (i / (n - 1) - 0.5) * long * 0.98, v.lo, v.hi); e[1] = e[3] = -w.high + 1.4; }); q.awake = 9; overAll(v, q); for (let i = 0; i < 120; i++) drape(v, q, 1 / 60, () => {}); return v;
}
const round2 = (v) => Math.round(v);
/** It goes over everything below where it was let go, and never gets stuck underneath. */
function overAll(w, c) { for (const q of c.p) { let top = 0; for (const o of w.things) if (!o.hop) for (const a of partsOf(o)) if (q[0] > o.x + a[0] - SKIN && q[0] < o.x + a[1] + SKIN) top = min(top, o.y - a[2] - SKIN); if (q[1] > top) { q[1] = top - 0.02; q[3] = q[1]; } } }
/** A thing was put down: is it under a blanket or on top of it? If it is under and taller, the blanket goes up over it. */
function tuck(w, th) {
  for (const c of w.cloths) {
    if (w.held?.cloth === c.id) continue; c.skip = c.skip.filter((id) => id !== th.id); const k = kindOf(th); let over = 0, all = 0; for (const u of [-0.35, 0, 0.35]) { const y = clothAt(c, th.x + u * k.w); if (y === null) continue; all++; if (y >= th.y - 0.16) over++; }
    if (all && over * 2 >= all) c.skip.push(th.id); else if (all) { for (const q of c.p) for (const a of partsOf(th)) if (q[0] > th.x + a[0] - SKIN && q[0] < th.x + a[1] + SKIN && q[1] > th.y - a[2] - SKIN && q[1] < th.y - 0.1) { const t = th.y - a[2] - SKIN; if (q[1] - t < k.h * 0.9) { q[1] = t; q[3] = t + 0.02; } } }
  }
}
export function wake(w, x = null, wide = 99) { w.stir = 1.4; for (const c of w.cloths) if (x === null || c.p.some((q) => abs(q[0] - x) < wide)) c.awake = max(c.awake, 1.6); }

// ---- who is snug ----
const LIGHTS = (w) => { const l = []; for (const t of w.things) { const k = kindOf(t); if (k.light && !t.hop) l.push({ x: t.x, y: t.y - k.h * 0.7, r: k.light, moon: t.kind === 'moon', id: t.id }); } for (const c of w.cloths) if (c.kind === 'fairy') for (let i = 2; i < c.p.length; i += 5) l.push({ x: c.p[i][0], y: c.p[i][1], r: 1.7 }); return l; };
export function roofOver(w, x, top, wide) { let n = 0, low = 0; for (const u of [-0.4, -0.2, 0, 0.2, 0.4]) { let best = null; for (const c of w.cloths) { if (CLOTHS[c.kind].string || w.held?.cloth === c.id) continue; const y = clothAt(c, x + u * wide, top + 0.03); if (y !== null && (best === null || y < best)) best = y; } if (best !== null) { if (top - best > 0.11) n++; else low++; } } return n >= 4 ? 1 : n + low >= 4 ? -1 : 0; }
export function ask(w, th, what, x = th.x, y = th.y, lights = LIGHTS(w)) {
  const g = kindOf(th), near = (f, d) => w.things.some((o) => o !== th && !o.hop && kindOf(o)[f] && hypot(o.x - x, max(0, abs(o.y - y) - 0.8)) < d + g.w / 2);
  switch (what) {
    case 'roof': return roofOver(w, x, y - g.h, g.w) === 1;
    case 'soft': return rest(w, th, x, y).soft && abs(rest(w, th, x, y).y - y) < 0.05;
    case 'light': return lights.some((l) => l.id !== th.id && hypot(l.x - x, l.y - (y - g.h * 0.5)) < l.r + g.w * 0.3);
    case 'cold': return !lights.some((l) => hypot(l.x - x, l.y - (y - g.h * 0.5)) < min(2.4, l.r));
    case 'snack': return near('snack', 1.5);
    case 'books': return near('books', 1.7);
    case 'music': return near('music', 3);
    case 'high': return y <= -1.4;
    case 'pals': return w.things.filter((o) => o !== th && !o.hop && kindOf(o).family === g.family && hypot(o.x - x, o.y - y) < 2).length >= min(2, w.things.filter((o) => o !== th && kindOf(o).family === g.family).length);
    case 'alone': return !w.things.some((o) => o !== th && isGuest(o) && o.kind !== 'moon' && !o.hop && hypot(o.x - x, (o.y - y) * 1.4) < 1.3 + kindOf(o).w / 2);
    default: return true;
  }
}
function mind(w, say) {
  const L = LIGHTS(w); let snug = 0, roofed = 0, all = 0;
  for (const th of w.things) {
    if (!isGuest(th)) { if (th.kind === 'balloons') { const prick = w.things.some((o) => o.kind === 'hedgehog' && !o.hop && w.held?.id !== o.id && hypot(o.x - th.x, 0) < 0.95 && o.y > th.y - 3.4 && o.y <= th.y + 0.1); if (prick && !(th.pop > 0)) { say('pop', { x: th.x, y: th.y - 2.8 }); th.pop = 5; wake(w, th.x, 3); } else if (prick) th.pop = 5; } continue; }
    const g = kindOf(th), was = th.full; all++; if (th.hop || w.held?.id === th.id) { th.got = {}; th.roofed = false; th.full = false; continue; }
    const got = {}; let n = 0; for (const k of g.wants) { got[k] = ask(w, th, k, th.x, th.y, L); if (got[k]) { n++; if (!th.got[k] && !th.air) say('wish', { id: th.id, what: k, x: th.x, y: th.y - g.h, kind: th.kind, nth: n, of: g.wants.length }); } }
    th.got = got; th.flat = g.wants[0] === 'roof' && !got.roof && roofOver(w, th.x, th.y - g.h, g.w) === -1; th.roofed = got[g.wants[0]]; th.full = n === g.wants.length; if (th.roofed) roofed++; if (th.full) snug++;
    if (th.full && !was) { say('snug', { id: th.id, kind: th.kind, x: th.x, y: th.y - g.h, first: !th.gave }); if (!th.gave) { th.gave = true; w.snugs++; if (g.gift) w.gifts.push({ kind: g.gift === 'flags' ? 'fold:flags' : g.gift, from: g.name }); } }
    if (th.kind === 'snowman') { const hot = !got.cold; th.melt = clamp(th.melt + (hot ? 0.02 : -0.03), 0, 1); if (hot && !th.drip) say('melt', { x: th.x, y: th.y }); th.drip = hot; }
  }
  for (const c of w.cloths) if (c.kind === 'ghost') { all++; const m = c.p[c.p.length >> 1], on = w.held?.cloth !== c.id && guestsOf(w).some((g) => !g.hop && [-0.3, 0, 0.3].every((u) => { const y = clothAt(c, g.x + u * kindOf(g).w); return y !== null && y < g.y - kindOf(g).h + 0.1; })); if (on && !c.on) say('snug', { kind: 'ghost', x: m[0], y: m[1], first: !c.gave }); if (on && !c.gave) { c.gave = true; w.snugs++; w.gifts.push({ kind: 'lamp', from: 'the ghost' }); } c.on = on; roofed++; if (on) snug++; }
  w.count = { all, snug, roofed }; const ready = all > 0 && !w.queue.some((q) => q.guest) && !w.things.some((t) => t.hop) && roofed === all && !(w.held && byId(w, w.held.id)?.got); if (ready && !w.ready) say('ready', {}); w.ready = ready;
}

// ---- what the hand is over ----
export function under(w, x, y, wide = 0.12) {
  if (hypot(x - w.cord.x, y - w.cord.y) < 0.42 + wide) return { cord: true };
  let best = null, cost = 1e9; for (const th of w.things) { if (th.hop) continue; const k = kindOf(th), all = !THINGS[th.kind] || k.h < 1.25 ? [[-k.w / 2, k.w / 2, k.h, 0]] : k.grab && !(th.pop > 0) ? [...partsOf(th), k.grab] : partsOf(th); for (const a of all) { const dx = max(th.x + a[0] - x, 0, x - th.x - a[1]), dy = max(th.y - a[2] - y, 0, y - th.y + a[3]), d = hypot(dx, dy); if (d > wide) continue; const q = d * 3 + (isGuest(th) ? 0 : 0.35) + k.w * k.h * 0.02 - th.id * 0.0001; if (q < cost) { cost = q; best = { id: th.id }; } } }
  for (const c of w.cloths) { let d = 9; for (const q of c.p) d = min(d, hypot(q[0] - x, q[1] - y)); const q = d * 3 + 0.18 - c.id * 0.0001; if (d < 0.16 + wide && q < cost) { cost = q; best = { cloth: c.id }; } }
  return best;
}
function pick(w, at, say) {
  if (at.cord) { pull(w, say); return; }
  if (at.cloth) { w.held = { cloth: at.cloth, t: 0, x: w.px, y: w.py }; const c = clothById(w, at.cloth); c.awake = 3; c.hit = 0; c.lain = 0; c.drift = 0; c.skip = []; w.cloths = [...w.cloths.filter((q) => q !== c), c]; say('lift', { kind: c.kind, x: w.px, y: w.py }); w.stir = 1; return; }
  const th = byId(w, at.id);
  if (th.kind.startsWith('fold:')) { w.things = w.things.filter((t) => t !== th); wake(w, th.x, 3); const c = newCloth(w, th.kind.slice(5), w.px, w.py); w.held = { cloth: c.id, t: 0, x: w.px, y: w.py }; say('unfold', { kind: c.kind, x: w.px, y: w.py }); return; }
  w.held = { id: th.id, t: 0, x: w.px, y: w.py, dx: w.px - th.x, dy: clamp(w.py - th.y, -kindOf(th).h, 0) }; for (const c of w.cloths) c.skip = c.skip.filter((id) => id !== th.id); th.got &&= {}; wake(w, th.x, 3.5); say('pick', { kind: th.kind, x: th.x, y: th.y - kindOf(th).h / 2, id: th.id });
}
/** A near miss is a hit: up to a step and a half to one side, if that takes in something tall that it would have slipped off. */
function help(w, c) {
  if (CLOTHS[c.kind].string) return 0; const half = CLOTHS[c.kind].long / 2 - 0.55, x = w.px + clamp(w.vx * 0.5, -3.5, 3.5) * 0.5, tops = w.things.filter((o) => !isGuest(o) && !o.hop && kindOf(o).h > 1.3).flatMap((o) => { const P = partsOf(o), high = max(...P.map((a) => a[2])); return P.filter((a) => a[2] > high - 0.1).map((a) => ({ x: o.x + (a[0] + a[1]) / 2, y: -(o.y - a[2]) })); });
  let best = 0, cost = -1e9; for (let i = -13; i <= 13; i++) { const s = i * 0.1; let q = -abs(s) * 0.5; for (const t of tops) { const d = abs(t.x - x - s); if (d < half) q += 1 + t.y * 0.1; } if (q > cost + 1e-6) { cost = q; best = s; } } return best;
}
function drop(w, say) {
  const h = w.held; w.held = null; w.moves++;
  if (h.cloth) { const c = clothById(w, h.cloth), n = c.p.length; c.awake = 4.5; c.hit = 0; overAll(w, c); c.p.forEach((q, i) => { const u = i / (n - 1), k = sin(u * PI); q[2] = q[0] - clamp(w.vx * 0.5, -3.5, 3.5) / 60 - (u - 0.5) * 0.14; q[3] = q[1] - clamp(w.vy, -4, 2) / 60 + k * 0.055; }); c.drift = help(w, c); w.thrown++; say('fling', { kind: c.kind, x: w.px, y: w.py, long: CLOTHS[c.kind].long }); if (w.thrown === 1 && w.night === 1) w.queue.forEach((q, i) => { q.at = w.t + (q.guest ? 2.6 : 1.5 + i * 0.3); }); return; }
  const th = byId(w, h.id), f = landing(w, th, w.px - h.dx, w.py - h.dy); th.x = f.x; const from = fit(w, th, w.px - h.dx, w.py - h.dy); th.y = min(f.y, from.y); th.vy = 0; th.air = 1; const y = th.y; th.y = f.y; tuck(w, th); th.y = y; wake(w, th.x, 2.5); say('drop', { kind: th.kind, x: th.x, y: th.y, id: th.id });
}
function pull(w, say) {
  w.cord.pull = 1; if (w.ready) { w.phase = 'out'; w.t = 0; say('out', { night: w.night, x: w.cord.x, y: w.cord.y }); return; }
  // it can always be tried, it says who is still cold, and a second pull will do for tonight: nobody is ever stuck. Only the moon has to have its place
  const busy = w.queue.some((q) => q.guest) || w.things.some((t) => t.hop), moon = w.things.find((t) => t.kind === 'moon'); if (!busy && w.asked > 0 && w.count && w.count.roofed >= w.count.all * 0.6 && (!moon || moon.roofed)) { w.phase = 'out'; w.t = 0; say('out', { night: w.night, x: w.cord.x, y: w.cord.y }); return; }
  if (!busy) w.asked++; w.flick = 1.8; say('notyet', { x: w.cord.x, y: w.cord.y, waiting: w.queue.some((q) => q.guest) });
}

// ---- the sky lets something fall, somebody comes in ----
function skyline(w, x, wide) { let top = 0; for (const o of w.things) if (o.hop ? abs(o.hop.x1 - x) < wide : true) for (const a of o.hop ? [] : partsOf(o)) if (touch(x - wide / 2, x + wide / 2, o.x + a[0], o.x + a[1]) > 0) top = min(top, o.y - a[2]); for (const o of w.things) if (o.hop && abs(o.hop.x1 - x) < (wide + kindOf(o).w) / 2) top = min(top, o.hop.y1 - 1.2); let cloth = 0; for (const c of w.cloths) for (const q of c.p) if (abs(q[0] - x) < wide / 2) cloth = min(cloth, q[1] + 0.3); return top + cloth * 0.8; }
export function spot(w, wide, from) { let best = from, cost = 1e9; for (let x = w.lo + wide / 2 + 0.1; x <= w.hi - wide / 2 - 0.1; x += 0.2) { const q = -skyline(w, x, wide + 0.1) * 2 + abs(x - from) * 0.12; if (q < cost) { cost = q; best = x; } } return best; }
function arrive(w, q, rng, say) {
  if (q.guest === 'ghost') { const c = newCloth(w, 'ghost', w.win.x, w.win.y); c.awake = 5; for (const p of c.p) { p[2] = p[0] - 0.05; p[3] = p[1] + 0.02; } say('enter', { kind: 'ghost', x: w.win.x, y: w.win.y }); return; }
  if (q.guest) { const g = GUESTS[q.guest], th = put(w, q.guest, w.win.x, w.win.y + 0.6), x = spot(w, g.w, w.win.x + (rng() < 0.5 ? -4 : 4)), y = rest(w, th, x, -w.high + 0.5 + g.h).y; th.hop = { x0: w.win.x, y0: w.win.y + g.h * 0.4, x1: x, y1: y, t: 0, long: q.guest === 'moon' ? 3 : 1.5 }; say('enter', { kind: q.guest, x: w.win.x, y: w.win.y, id: th.id }); return; }
  const th = put(w, q.kind, 0, 0), k = kindOf(th); th.x = clamp(spot(w, k.w, w.W * 0.3 + rng() * w.W * 0.4), w.lo + k.w / 2, w.hi - k.w / 2); th.y = -w.high - 0.2; th.air = 1; th.gift = q.from; say('found', { kind: q.kind, x: th.x, y: th.y, from: q.from });
}

// ---- every step ----
export function step(w, { seats: [me], dt, tick, rng, say, end }) {
  w.t += dt; const pt = me.point('point'), at = pt?.at ?? (pt ? { x: pt.x * w.W, y: pt.y * (w.high + 0.6) - w.high } : { x: w.px, y: w.py }), held = w.held;
  const nx = clamp(at.x, w.lo - 1, w.hi + 1), ny = clamp(at.y, -w.high, 0.6); w.vx += ((nx - w.px) / dt - w.vx) * 0.25; w.vy += ((ny - w.py) / dt - w.vy) * 0.25; w.px = nx; w.py = ny;
  w.cord.pull = max(0, w.cord.pull - dt * 2); w.flick = max(0, w.flick - dt);
  // the hand: press takes, letting go puts down; a quick click keeps it in the hand until the next
  if (w.phase === 'evening') {
    if (held) {
      if (held.cloth) held.up = min(me.assist ? 0.9 : 0, (held.up ?? 0) + dt * 5);      // over a finger, not under it
      held.t += dt; held.far = max(held.far ?? 0, hypot(w.px - (held.x ?? w.px), w.py - (held.y ?? w.py)));
      if (me.pressed('grip') && held.stick) { held.stick = false; held.again = true; }
      if (me.released('grip') && !held.stick) { if (!held.again && held.t < 0.24 && held.far < 0.3) held.stick = true; else drop(w, say); }
      else if (!me.down('grip') && !held.stick) drop(w, say);
    } else { w.hover = under(w, w.px, w.py, me.assist ? 0.3 : 0.14); if (me.pressed('grip') && w.hover) pick(w, w.hover, say); else if (me.pressed('grip')) say('pat', { x: w.px, y: w.py }); }
    for (const q of w.queue) if (w.t >= q.at) { arrive(w, q, rng, say); q.done = true; } else if (q.guest && !q.knock && w.t >= q.at - 1.1) { q.knock = true; say('knock', { kind: q.guest, x: w.win.x, y: w.win.y }); } w.queue = w.queue.filter((q) => !q.done);
  } else w.hover = null;
  const h = w.held; if (h?.id) { const th = byId(w, h.id), k = kindOf(th); th.x = clamp(w.px - h.dx, w.lo + k.w / 2 - 0.3, w.hi - k.w / 2 + 0.3); th.y = min(0, w.py - h.dy); th.vy = 0; th.air = 1; if (tick % 3 === 0) { const X = th.x, Y = th.y, f = landing(w, th, X, Y); h.to = { x: f.x, y: f.y }; } }
  // things fall and stand, lowest first
  if (w.stir > 0 || w.things.some((t) => t.air)) {
    w.stir -= dt; const list = [...w.things].sort((a, b) => b.y - a.y);
    for (const th of list) { if (th.id === h?.id || th.hop) continue; const r = rest(w, th, th.x, th.y); if (th.y < r.y - 0.003) { th.vy += (isGuest(th) ? 17 : 24) * dt; th.air = 1; th.y += th.vy * dt; if (th.y >= r.y) { th.y = r.y; say('land', { kind: th.kind, x: th.x, y: th.y, v: th.vy, soft: r.soft, id: th.id }); th.vy = 0; th.air = 0; w.stir = max(w.stir, 0.5); tuck(w, th); wake(w, th.x, 2.5); } } else { th.air = 0; th.vy = 0; if (r.on.length && (th.x < r.l - 0.03 || th.x > r.r + 0.03)) { const X = th.x + sign((r.l + r.r) / 2 - th.x) * dt * 1.5; if (free(w, th, X, th.y)) { th.x = X; w.stir = max(w.stir, 0.3); } } } }
  }
  for (const th of w.things) { if (th.pop > 0) { th.pop -= dt; if (th.pop <= 0) { th.pop = 0; say('blown', { x: th.x, y: th.y - 2.8 }); tuck(w, th); wake(w, th.x, 3); } } const p = th.hop; if (!p) continue; p.t += dt; const u = min(1, p.t / p.long), e = u; th.x = p.x0 + (p.x1 - p.x0) * e; const y1 = rest(w, th, p.x1, -w.high + 0.5 + kindOf(th).h).y; th.y = p.y0 + (y1 - p.y0) * e * e - sin(u * PI) * (th.kind === 'moon' ? 0.4 : 1.1); if (u >= 1) { th.y = y1; delete th.hop; tuck(w, th); wake(w, th.x, 3); say('land', { kind: th.kind, x: th.x, y: th.y, v: 5, id: th.id }); say('hello', { kind: th.kind, x: th.x, y: th.y - kindOf(th).h, id: th.id }); } }
  for (const c of w.cloths) if (c.awake > 0 || h?.cloth === c.id) drape(w, c, dt, say);
  if (tick % 6 === 0) mind(w, say);
  // the light is out: everyone sleeps, then it is another evening
  if (w.phase === 'out') {
    if (w.night === w.order.length && !w.free) { if (w.t > 13 && !w.over) { w.over = true; end({ won: true, score: w.snugs, snug: w.count.snug, all: w.count.all, moves: w.moves }); } }
    else if (w.t > 16 || (w.t > 3.5 && me.pressed('grip'))) { w.phase = 'morning'; w.t = 0; say('morning', { night: w.night }); }
  } else if (w.phase === 'morning' && w.t > 2.6) { w.night++; w.phase = 'evening'; w.t = 0; w.ready = false; w.asked = 0; say('night', { night: w.night }); if (w.free) extra(w, rng); else open(w, NIGHTS[w.order[w.night - 1]]); wake(w); }
}
