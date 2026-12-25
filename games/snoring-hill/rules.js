// The rules: plain data in, plain data out. No page, no pictures, no clock, no Math.random().
import { topAt, upAt, onHead, snowAt, badGround, LEVELS } from './hill.js';
import { CHAPTERS, GUESTS, LATE, TOOLS } from './people.js';

export const WIDE = 1.5;                                    // a home is this wide along its street
export const ROOM = { house: 0.92, tree: 0.62, garden: 1.02, spring: 1.02, mill: 1.0, bell: 1.0 };      // how near another thing may stand: the two added up
const reach = { house: 0, tree: 2.9, garden: 3.3, spring: 3.4, mill: 3.6 };                             // "beside" something: how far off that may be
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const roomOf = (t, size = t.size) => ROOM[t.kind] + (t.kind === 'garden' ? (size - 1) * 0.2 : t.kind === 'spring' ? (size - 1) * 0.22 : t.kind === 'tree' ? (size - 1) * 0.12 : 0);

export function begin({ rng, options }) {
  if (options.from) { const w = JSON.parse(JSON.stringify(options.from)); w.hold = null; if (w.ended && !w.plan[CHAPTERS.length]) w.plan.push([...LATE, ...Object.values(GUESTS).filter((g) => !w.plan.flat().includes(g.id) && !LATE.some((l) => l.id === g.id) && g.want.where !== 'snow')].map((g) => g.id)); return w; }   // the ones who hadn't come yet come in spring
  const plan = CHAPTERS.map((c) => { const rest = c.from.map((g) => g.id).filter((id) => !c.first.includes(id)), high = []; return [...c.first, ...rng.shuffle(rest).filter((id) => { const h = GUESTS[id].want.highest; if (h && high.length) return false; if (h) high.push(id); return true; }).slice(0, c.pick)]; });
  return {
    coat: options.coat ?? 0, clock: 0, chapter: 0, level: LEVELS[0], aim: LEVELS[0],
    plan, waiting: [], next: 1.2, moved: 0, lives: {},                    // lives: who lives where
    things: [], ids: 0, decor: [], found: [],
    tools: ['house'], tool: 'house',
    ring: { x: 0, z: 2, yaw: 0, ok: false, why: null, on: null, join: null, hud: null, good: [] },
    hold: null, run: 0, ranAt: -9, taking: null,
    view: { yaw: options.tall ? 0.95 : 0, tilt: 0.62, zoom: 1 }, tall: !!options.tall,
    stretch: 0, last: null, wake: 0, walking: false, ended: false, count: 0,
  };
}

// ---- where the ring goes ----
const yawAt = (x, z) => { const u = upAt(x, z, 1.2); return Math.atan2(u.x * 1.4, u.z * 1.4 + 0.34); };       // doors look downhill, and rather to the front
const clash = (w, x, z, kind, skip = null, size = 1) => w.things.find((t) => t.id !== skip && Math.hypot(t.x - x, t.z - z) < roomOf(t) + roomOf({ kind, size }) - (kind === 'house' && t.kind === 'house' ? 0.42 : 0.12));
export function slotsOf(w, t) {
  return [-1, 1].map((s) => {
    const x0 = t.x + Math.cos(t.yaw) * s * WIDE, z0 = t.z - Math.sin(t.yaw) * s * WIDE, turn = Math.max(-0.2, Math.min(0.2, wrap(yawAt(x0, z0) - t.yaw)));
    const yaw = t.yaw + turn, half = WIDE / 2, x = t.x + (Math.cos(t.yaw) + Math.cos(yaw)) * s * half, z = t.z - (Math.sin(t.yaw) + Math.sin(yaw)) * s * half;
    return { x, z, yaw, join: t.id };
  }).filter((p) => !w.things.some((o) => o.id !== t.id && Math.hypot(o.x - p.x, o.z - p.z) < roomOf(o) + ROOM.house - 0.42));
}
/** The nearest spot that would do, no further off than `most`: a near miss is a hit. */
function nearBy(w, x, z, kind, most) {
  for (let r = 0.3; r <= most; r += 0.3) { let best = null, low = 1e9; for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283, p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; if (!badGround(p.x, p.z, w.level) && !clash(w, p.x, p.z, kind)) { const u = 1 - upAt(p.x, p.z).y; if (u < low) { low = u; best = p; } } } if (best) return best; }
  return null;
}
export function placeRing(w, px, pz, on = null, snap = 1, pull = 0) {
  const r = { x: px, z: pz, yaw: 0, ok: true, why: null, on: null, join: null, hud: null, good: [] }, kind = w.tool;
  const under = on !== null ? w.things.find((t) => t.id === on) : w.things.find((t) => Math.hypot(t.x - px, t.z - pz) < 0.62);
  if (under) { Object.assign(r, { x: under.x, z: under.z, yaw: under.yaw, on: under.id }); r.ok = under.kind === kind && under.size < TOOLS[kind].most; if (!r.ok) r.why = under.kind !== kind ? null : 'As big as it gets'; return r; }
  if (kind === 'house') {
    let best = null, low = 1.15 * snap;
    for (const t of w.things) if (t.kind === 'house' && Math.hypot(t.x - px, t.z - pz) < 3.4) for (const s of slotsOf(w, t)) { const d = Math.hypot(s.x - px, s.z - pz); if (d < low && !badGround(s.x, s.z, w.level)) { low = d; best = s; } }
    if (best) { Object.assign(r, best); return r; }
  }
  for (let i = 0; i < 4; i++) { const c = clash(w, r.x, r.z, kind); if (!c) break; const d = dist(c, r) || 0.01, need = roomOf(c) + roomOf({ kind, size: 1 }) - (kind === 'house' && c.kind === 'house' ? 0.42 : 0.12) + 0.02; r.x = c.x + ((r.x - c.x) / d) * need; r.z = c.z + ((r.z - c.z) / d) * need; }   // pushed aside, not refused
  if (pull && (badGround(r.x, r.z, w.level) || clash(w, r.x, r.z, kind))) { const p = nearBy(w, px, pz, kind, pull); if (p) { r.pulled = Math.hypot(p.x - px, p.z - pz); r.x = p.x; r.z = p.z; } }
  r.yaw = kind === 'house' || kind === 'mill' || kind === 'bell' ? yawAt(r.x, r.z) : ((Math.sin(r.x * 12.9 + r.z * 78.2) * 43758.5) % 1) * 0.6;
  const bad = badGround(r.x, r.z, w.level);
  if (bad) { r.ok = false; r.why = bad; } else if (clash(w, r.x, r.z, kind)) { r.ok = false; r.why = 'No room there'; }
  return r;
}

// ---- wishes ----
const homes = (w) => w.things.filter((t) => t.kind === 'house');
export function rowOf(w, t) { const seen = new Set([t.id]), out = [t], todo = [t]; while (todo.length) { const a = todo.pop(); for (const b of w.things) if (b.kind === 'house' && !seen.has(b.id) && (a.join.includes(b.id) || b.join.includes(a.id))) { seen.add(b.id); out.push(b); todo.push(b); } } return out; }
/** Would guest g be happy in home t? */
export function fits(w, t, g) {
  const q = GUESTS[g]?.want; if (!q || t.kind !== 'house') return false; if (w.waiting.some((o) => o.id === g && o.easy)) return true;
  if (t.size < (q.min ?? 1) || t.size > (q.max ?? 9)) return false;
  if (q.where === 'head' && !onHead(t.x, t.z)) return false;
  if (q.where === 'tail' && t.x > -8.6) return false;
  if (q.where === 'snow' && topAt(t.x, t.z) - snowAt(t.x, t.z, w.level) > 1.3) return false;
  if (q.has && !w.decor.some((d) => d.what === q.has && (d.a === t.id || d.b === t.id))) return false;
  if (q.not && w.things.some((o) => o.kind === q.not && dist(o, t) < reach[o.kind] + 0.8)) return false;
  if (q.far) { const h = w.things.find((o) => w.lives[o.id] === q.far[0]); if (h && dist(h, t) < q.far[1]) return false; }
  if (q.alone && homes(w).some((o) => o.id !== t.id && dist(o, t) < q.alone)) return false;
  if (q.highest && homes(w).some((o) => o.size > t.size)) return false;
  if (q.row && rowOf(w, t).length < q.row) return false;
  if (q.beside) { const h = w.things.find((o) => w.lives[o.id] === q.beside); if (h ? !(t.join.includes(h.id) || h.join.includes(t.id)) : rowOf(w, t).length < 2) return false; }
  for (const n of q.near ?? []) if (w.things.filter((o) => o.kind === n.kind && o.size >= n.size && dist(o, t) < reach[n.kind] + (o.size - 1) * 0.3).length < n.n) return false;
  return true;
}
function whoFits(w, t) { return w.lives[t.id] ? [] : w.waiting.filter((g) => fits(w, t, g.id)).map((g) => g.id); }
/** With the ring where it is and that many floors, who would move in? */
function promise(w, size) {
  const r = w.ring; if (w.tool !== 'house' || !r.ok) return [];
  const on = r.on !== null && w.things.find((t) => t.id === r.on);
  if (on) { const was = on.size; on.size = Math.max(size, on.size); const f = whoFits(w, on); on.size = was; return f; }
  const t = { id: -1, kind: 'house', x: r.x, z: r.z, size, join: r.join === null ? [] : [r.join] };
  return w.waiting.filter((g) => { w.things.push(t); const yes = fits(w, t, g.id); w.things.pop(); return yes; }).map((g) => g.id);
}

function settle(w, say) {
  for (const g of w.waiting.slice()) {
    const t = w.things.find((h) => h.kind === 'house' && !h.up && !w.lives[h.id] && fits(w, h, g.id)); if (!t) continue;
    w.waiting.splice(w.waiting.indexOf(g), 1); w.lives[t.id] = g.id; w.moved++; t.lit = w.clock;
    w.next = Math.max(w.next, w.clock + 1.6);
    say('movein', { id: t.id, guest: g.id, x: t.x, z: t.z, from: g.at, y: t.size });
  }
  const c = CHAPTERS[w.chapter]; if (!c || w.last) return;
  const plan = w.plan[w.chapter], in_ = plan.filter((id) => Object.values(w.lives).includes(id)).length;
  w.aim = LEVELS[w.chapter] + (LEVELS[w.chapter + 1] - LEVELS[w.chapter]) * 0.4 * (in_ / plan.length);
}

// ---- what the village makes by itself ----
export function decorOf(w) {
  const out = [], H = homes(w), of = (k, s = 1) => w.things.filter((t) => t.kind === k && !t.up && t.size >= s), add = (what, key, d) => out.push({ what, key: `${what}:${key}`, ...d });
  const done = H.filter((h) => !h.up), free = (a, b, skip) => !w.things.some((t) => { if (skip.includes(t.id)) return false; const L = dist(a, b), u = ((t.x - a.x) * (b.x - a.x) + (t.z - a.z) * (b.z - a.z)) / (L * L); return u > 0.12 && u < 0.88 && Math.hypot(a.x + (b.x - a.x) * u - t.x, a.z + (b.z - a.z) * u - t.z) < 0.8; });
  const seen = new Set(), used = {};
  for (const h of done) {
    if (!seen.has(h.id)) { const row = rowOf(w, h).filter((o) => !o.up); row.forEach((o) => seen.add(o.id)); if (row.length >= 3) row.forEach((o) => add('lamps', o.id, { x: o.x, z: o.z, yaw: o.yaw })); }
    if (h.size >= 6) add('flag', h.id, { a: h.id });
    if (topAt(h.x, h.z) < 99) { const fx = h.x + Math.sin(h.yaw) * 2.1, fz = h.z + Math.cos(h.yaw) * 2.1; if (topAt(fx, fz) < snowAt(fx, fz, w.level) + 0.1 && w.chapter < 5) add('snowman', h.id, { x: fx, z: fz, yaw: h.yaw + 0.4 }); }
    if (onHead(h.x, h.z)) add('kite', h.id, { a: h.id });
    for (const o of done) if (o.id > h.id) {
      const d = dist(h, o); if (d < 2.3 || d > 5.2 || h.join.includes(o.id) || o.join.includes(h.id)) continue;
      const low = Math.min(h.size, o.size), dy = Math.abs(topAt(h.x, h.z) - topAt(o.x, o.z)); if (low < 2 || dy > 1.6 || !free(h, o, [h.id, o.id])) continue;
      const what = low >= 4 ? 'bridge' : 'washing', most = what === 'bridge' ? 1 : 1;
      if ((used[what + h.id] ?? 0) >= most || (used[what + o.id] ?? 0) >= most) continue;
      used[what + h.id] = (used[what + h.id] ?? 0) + 1; used[what + o.id] = (used[what + o.id] ?? 0) + 1;
      add(what, `${h.id}-${o.id}`, { a: h.id, b: o.id });
    }
  }
  const T = of('tree'), near = (list, t, r) => list.filter((o) => o.id !== t.id && dist(o, t) < r).sort((a, b) => dist(a, t) - dist(b, t));
  for (const t of T) {
    const h = near(done, t, 2.5)[0];
    if (t.size >= 3 && h) add('swing', t.id, { a: t.id, b: h.id }); else if (t.size >= 3 && !near(done, t, 3.4).length) add('owl', t.id, { a: t.id });
    const two = near(T, t, 2.7).slice(0, 2); if (two.length === 2 && t.id < two[0].id && t.id < two[1].id) add('lights', t.id, { a: t.id, b: two[0].id, c: two[1].id });
  }
  for (const g of of('garden')) { if (g.size >= 3) add('scarecrow', g.id, { a: g.id }); const t = near(T, g, 3.0)[0]; if (t) add('hives', g.id, { a: g.id, b: t.id }); }
  for (const s of of('spring')) { if (s.size >= 3) add('ducks', s.id, { a: s.id }); const h = near(done, s, 3.2)[0]; if (h) add('bathers', s.id, { a: s.id, b: h.id }); }
  for (const m of of('mill')) { const h = near(done, m, 3.2)[0]; if (h) add('bakery', h.id, { a: h.id, b: m.id }); }
  return out;
}
function tidy(w, say) {
  const was = new Set(w.decor.map((d) => d.key)); w.decor = decorOf(w); w.count++;
  for (const d of w.decor) if (!was.has(d.key)) { const first = !w.found.includes(d.what); if (first) w.found.push(d.what); const a = w.things.find((t) => t.id === d.a) ?? d; say(first ? 'found' : 'more', { what: d.what, key: d.key, x: a.x, z: a.z }); }
}
export const speedOf = (kind) => (kind === 'house' ? 1 : kind === 'bell' ? 1 : 1.25);

export function step(w, { seats, n, dt, rng, say, end, offer, options }) {
  const s = seats[0]; w.clock += dt; const t = w.clock;
  // looking round him
  const turn = s.look('view'); w.view.yaw = wrap(w.view.yaw - turn.x); w.view.tilt = Math.max(0.2, Math.min(1.25, w.view.tilt + turn.y));
  w.view.zoom = Math.max(0.5, Math.min(1.35, w.view.zoom * (1 + ((s.value('out') - s.value('in')) * 1.5) * dt) * (s.pressed('in') ? 0.94 : 1) * (s.pressed('out') ? 1.065 : 1)));
  // the snow goes down slowly, and further with every chapter
  if (w.level !== w.aim) { const go = Math.max(0.12, Math.abs(w.aim - w.level) * 0.9) * dt; w.level = Math.abs(w.aim - w.level) <= go ? w.aim : w.level + Math.sign(w.aim - w.level) * go; }

  if (w.wake) {                                             // he is up
    const up = t - w.wake;
    if (!w.walking && up > 6.5) { w.walking = true; say('walk'); }
    if (up > n.finale && !w.ended) { w.ended = true; end({ won: true, score: w.moved * 10 + w.found.length * 25, moved: w.moved, found: w.found.length, things: w.things.length, clock: Math.round(t) }); return; }
    if (up < 7) return;
  }

  // guests. Nobody waits in the snow for ever: after a long while they would take anything
  let look = false; for (const g of w.waiting) { if (!g.looked && t - g.since > 2.4) g.looked = look = true; if (!g.easy && t - g.since > n.patience) { g.easy = look = true; w.count++; } }
  if (look && !w.hold) settle(w, say);                      // a home that stood empty may be just the thing
  const plan = w.plan[w.chapter];
  if (!w.stretch && plan && t > w.next) {
    const room = w.chapter === 0 ? (w.moved < 1 ? 1 : 2) : 3, here = new Set([...Object.values(w.lives), ...w.waiting.map((g) => g.id)]), id = plan.find((g) => !here.has(g));
    if (id && w.waiting.length < room) { const at = [0, 1, 2].find((i) => !w.waiting.some((g) => g.at === i)); w.waiting.push({ id, at, since: t }); w.next = t + 1.1; say('arrive', { guest: id, at }); }
    else if (!id && !w.waiting.length && !w.last && !w.wake) { w.stretch = t; say('stretch', { chapter: w.chapter + 1 }); }
  }
  if (w.stretch && t - w.stretch > 1.2 && w.aim > LEVELS[w.chapter + 1]) w.aim = LEVELS[w.chapter + 1];
  if (w.stretch && t - w.stretch > n.stretch) {
    w.stretch = 0; w.chapter++; w.next = t + 1; const c = CHAPTERS[w.chapter], tool = c?.gives ?? 'bell';
    if (!w.tools.includes(tool)) w.tools.push(tool); w.tool = tool; say('newtool', { tool, chapter: w.chapter });
    if (!c && !w.wake) { w.last = { id: 'bell' }; }
    tidy(w, say);
  }

  // which tool
  const by = (s.pressed('next') ? 1 : 0) - (s.pressed('prev') ? 1 : 0);
  if (by && !w.hold) { w.tool = w.tools[(w.tools.indexOf(w.tool) + by + w.tools.length) % w.tools.length]; say('tool', { tool: w.tool }); }

  // the ring
  const p = s.point('point'), at = p?.at ?? null, hud = at?.hud ?? null;
  if (!w.hold) {
    const x = at ? at.x : (p ? (p.x - 0.5) * 38 : w.ring.x), z = at ? at.z : (p ? 3.5 + (p.y - 0.5) * 25 : w.ring.z), good = w.ring.good, was = w.ring;
    if (hud) w.ring = { ...w.ring, hud, ok: false, why: null, on: null }; else if (x !== undefined) w.ring = placeRing(w, x, z, at?.on ?? null, s.assist ? 1.35 : 1, !at ? 0 : s.device === 'pad' ? 30 : 1.8);
    if (w.ring.x === was.x && w.ring.z === was.z && was.lastTool === w.tool && was.of === w.count + w.waiting.length * 1000 && was.lastOn === w.ring.on) w.ring.good = good;
    else { const near = new Set(); if (w.ring.ok) for (let k = 1; k <= 6; k++) for (const g of promise(w, k)) near.add(g); w.ring.good = [...near]; }
    w.ring.lastTool = w.tool; w.ring.of = w.count + w.waiting.length * 1000; w.ring.lastOn = w.ring.on;
  }
  const idx = (tool) => w.tools.indexOf(tool);
  if (s.pressed('build') && !w.hold) {
    if (hud) { if (idx(hud) >= 0 && hud !== w.tool) { w.tool = hud; say('tool', { tool: hud }); } }
    else if (!w.ring.ok) say('no', { why: w.ring.why, x: w.ring.x, z: w.ring.z });
    else {
      const r = w.ring; let th = r.on === null ? null : w.things.find((o) => o.id === r.on), fresh = !th;
      if (!th) { th = { id: ++w.ids, kind: w.tool, x: r.x, z: r.z, yaw: r.yaw, size: 0, join: r.join === null ? [] : [r.join], head: onHead(r.x, r.z), up: true, look: rng.int(1000), born: t }; w.things.push(th); }
      if (fresh && w.tool === 'house') for (const o of w.things) if (o.kind === 'house' && o.id !== th.id && !th.join.includes(o.id) && Math.hypot(o.x - th.x, o.z - th.z) < WIDE + 0.12 && Math.abs(wrap(o.yaw - th.yaw)) < 0.6) th.join.push(o.id);   // the gap between two streets, closed
      w.run = t - w.ranAt < 3.2 ? w.run + 1 : 0; th.up = true; th.size++; w.hold = { id: th.id, at: t, n: 1, from: th.size };
      w.ring.good = whoFits(w, th); say('floor', { id: th.id, kind: th.kind, size: th.size, x: th.x, z: th.z, run: w.run, fresh });
    }
  }
  if (w.hold) {
    const th = w.things.find((o) => o.id === w.hold.id), most = TOOLS[th.kind].most, each = n.floorTime * speedOf(th.kind) * Math.max(0.62, 1 - (w.hold.n - 1) * 0.09);
    if (s.down('build') && th.size < most && t - w.hold.at > each) {
      const bigger = { ...th, size: th.size + 1 };
      if (['garden', 'spring'].includes(th.kind) && w.things.some((o) => o.id !== th.id && dist(o, th) < roomOf(o) + roomOf(bigger) - 0.5)) { if (!w.hold.full) { w.hold.full = true; say('no', { why: 'No room to grow', x: th.x, z: th.z }); } }
      else { th.size++; w.hold.at = t; w.hold.n++; w.ring.good = whoFits(w, th); say('floor', { id: th.id, kind: th.kind, size: th.size, x: th.x, z: th.z, run: w.run, top: th.size === most }); }
    }
    if (!s.down('build')) {
      th.up = false; w.ranAt = t; w.hold = null; w.ring.of = -1; say('roof', { id: th.id, kind: th.kind, size: th.size, x: th.x, z: th.z, run: w.run, joined: th.join.length });
      tidy(w, say); settle(w, say);
      if (th.kind === 'bell' && w.last && !w.wake) { if (th.size >= 4) { w.wake = t; w.last = null; w.aim = LEVELS[6]; say('wake', { x: th.x, z: th.z }); } else say('no', { why: 'Taller! He has to hear it', x: th.x, z: th.z }); }
    }
  }

  // taking down, the other way round: a tap takes one floor off, holding on takes the rest. A press that turns the view takes nothing
  if (s.pressed('take')) w.taking = { at: t, turned: 0, n: 0, id: w.ring.on };
  if (w.taking) {
    const k = w.taking, held = s.down('take'); k.turned += Math.abs(turn.x) + Math.abs(turn.y);
    const go = k.turned < 0.04 && !w.hold && k.id !== null && (held ? t - k.at > 0.38 + k.n * n.lessTime : k.n === 0 && t - k.at < 0.38);
    if (go) { k.n++; less(w, w.things.find((o) => o.id === k.id), say); }
    if (!held) { if (k.n) { tidy(w, say); settle(w, say); } w.taking = null; } else if (!w.things.some((o) => o.id === k.id)) k.id = null;
  }
  const can = w.ring.on !== null && !w.hold ? 'Take down' : null; if (can !== w.canTake) { w.canTake = can; offer(0, 'take', can); }
}
/** One floor off, or one size down. With the last of it the whole thing goes, and whoever lived there waits in the snow again. */
function less(w, th, say) {
  if (!th) return; const t = w.clock; w.count++; th.size--; say('takedown', { id: th.id, kind: th.kind, size: th.size, x: th.x, z: th.z }); if (th.size > 0) return;
  const who = w.lives[th.id]; w.things.splice(w.things.indexOf(th), 1); for (const o of w.things) o.join = o.join.filter((j) => j !== th.id); w.ring.on = null; const there = (id) => id === undefined || w.things.some((o) => o.id === id); w.decor = w.decor.filter((d) => there(d.a) && there(d.b) && there(d.c) && d.key !== `lamps:${th.id}` && d.key !== `snowman:${th.id}`);
  if (who) { delete w.lives[th.id]; w.moved--; if (w.plan[w.chapter]?.includes(who)) w.next = t + 0.8; else { const free = [0, 1, 2, 3].find((i) => !w.waiting.some((g) => g.at === i)); w.waiting.push({ id: who, at: free ?? 3, since: t }); } }
}
