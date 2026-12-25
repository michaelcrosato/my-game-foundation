// The rules: plain data in, plain data out. No page, no pictures, no clock, no Math.random().
// One unit is about as long as the mouse's body. x runs right, y runs UP from the soil.
import { FIELDS, sow, more } from './fields.js';

/** What each plant is like to hold: how far it bends, how hard it throws, how big its head is to catch. */
export const KINDS = {
  wheat: { reach: 2.2, power: 1, ear: 1.05 },
  barley: { reach: 2.5, power: 1.04, ear: 1.05 },
  poppy: { reach: 1.9, power: 0.98, ear: 1.1, weak: 1.5 },
  clock: { reach: 1.9, power: 0.95, ear: 1.15 },
  sun: { reach: 2.8, power: 1.36, ear: 1.55 },
  oak: { reach: 1, power: 1, ear: 2.4 },
};
const LAPSE = 1 / 60;

export function begin({ rng, options, n }) {
  const field = options.field ?? 0, F = FIELDS[field];
  const w = { field, long: !!F.long, len: F.len ?? 0, t: 0, clock: 0, plants: [], bugs: [], next: 0, end: 0, wind: F.wind ?? 0, lives: F.long ? 1 : 3, got: 0, of: 0, far: 0, best: 0, idle: 0, rest: false, rain: 0, shower: 0, cloud: 150,
    reaper: { x: -11, v: 0, wait: 0, on: false }, m: null };
  sow(w, rng);
  w.of = w.bugs.length;
  const p = w.plants[0];
  w.m = { mode: 'on', x: p.x, y: p.h, vx: 0, vy: 0, on: p.id, s: 1, since: 9, bx: 0.2, by: -0.3, bvx: 0, bvy: 0, px: 0, py: 0, chain: 0, from: -1, air: 0, wasX: p.x, brolly: false, open: false, buffer: 0, face: 1, clean: true, spat: false };
  return w;
}

/** The wind at a place: gusts that roll across the field from left to right. 0 to 1. */
export const gust = (w, x, t = w.t) => (w.wind ? w.wind * Math.max(0, Math.sin(t * 1.55 - x * 0.09)) ** 2 : 0);
/** Where a plant's head is, when nobody hangs on it. */
export const headOf = (w, p, t = w.t) => { const g = gust(w, p.x, t); return { x: p.x + g * p.h * 0.16, y: p.h - g * p.h * 0.03 }; };
export const find = (w, id) => w.plants.find((p) => p.id === id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** How fast you'd leave with this pull, from where you hang now. */
export function launch(w, m, n, px = m.px, py = m.py) {
  const len = Math.min(1, Math.hypot(px, py)) || 1e-6, p = m.mode === 'on' || m.mode === 'fly' ? find(w, m.on) : null, K = p ? KINDS[p.k] : null;
  const chain = quick(m, n) ? 1 + Math.min(5, m.chain + 1) * n.whip : 1;
  const v = (n.soft + (n.hard - n.soft) * len) * (K ? K.power * (0.8 + 0.2 * m.s) : 0.78) * chain;
  return { vx: (-px / len) * v, vy: (py / len) * v, len };
}
/** True while the stalk still swings from your landing: let go now and it throws you harder. */
export const quick = (m, n) => m.mode === 'on' && m.clean && m.since < n.window;

/** One step of flight, the same for you and for the arc that shows where you'll go. */
function fly(w, m, n, t, hold, steer) {
  m.wasX = m.x; m.air += LAPSE;
  const g = gust(w, m.x, t);
  m.open = m.brolly && hold && m.air > 0.12;
  if (m.open) {
    m.vy += (-2.0 - m.vy) * Math.min(1, LAPSE * 6);
    m.vx += (6.2 + steer * 5.5 + g * 9 - m.vx) * Math.min(1, LAPSE * 3.2);
  } else { m.vy -= n.gravity * LAPSE; m.vx += g * 6 * LAPSE; }
  m.x += m.vx * LAPSE; m.y += m.vy * LAPSE;
}
/** The plant you've just reached, if any: its head, or its stem lower down. */
function reached(w, m, t, help) {
  let best = null, near = 9;
  for (const p of w.plants) {
    if (p.cut || Math.abs(p.x - m.x) > 5 || (p.id === m.from && m.air < 0.5) || (p.limp && p.k === 'poppy')) continue;
    if (p.k === 'oak') { if (m.x > p.x - 1.6) return { p, s: 1 }; continue; }        // the tree takes you in at any height
    const K = KINDS[p.k], h = headOf(w, p, t), d = Math.hypot(h.x - m.x, h.y - m.y), r = K.ear + help;
    if (d < r && m.vy < 3 && d < near) { near = d; best = { p, s: 1 }; }
    else if (!best && m.vy < 0 && m.y < h.y && m.y > h.y * 0.3 && (m.wasX - p.x) * (m.x - p.x) <= 0) best = { p, s: clamp(m.y / h.y, 0.2, 0.96) };
  }
  return best;
}
/** Plays a fling in its head: the way through the air, and what it would catch. */
export function arc(w, n, px, py, { from = w.m, steps = 130, help = 0, brolly = false } = {}) {
  const go = launch(w, from, n, px, py), f = { x: from.x, y: from.y, vx: go.vx, vy: go.vy, air: 0, from: from.mode === 'on' ? from.on : -1, wasX: from.x, brolly };
  const way = [];
  for (let i = 0; i < steps; i++) {
    const t = w.t + i * LAPSE;
    fly(w, f, n, t, brolly && f.vy < 0, 0);
    if (i % 3 === 2) way.push([f.x, f.y]);
    const hit = reached(w, f, t, help);
    if (hit) return { way, hit: hit.p, clean: hit.s === 1, x: f.x, y: f.y };
    if (f.y < 0.4) break;
  }
  return { way, hit: null, clean: false, x: f.x, y: f.y };
}

export function step(w, o) {
  const { seats, n, dt, say, end, rng } = o, seat = seats[0], m = w.m, help = seat.assist ? 0.25 : 0.12;
  w.t += dt;
  const hold = seat.down('hold'), let_go = seat.released('hold'), st = seat.stick('pull'), key = seat.stick('nudge');
  // ---- the pull: a drag or a stick sets it at once, keys push it about ----
  let pulling = true;
  if (st.len > 0.02) { m.px = st.x; m.py = st.y; }
  else if (key.len > 0) { m.px += key.x * 2.1 * dt; m.py += key.y * 2.1 * dt; m.keyed = true; }
  else if (hold && !m.keyed) { m.px = 0; m.py = 0; }
  else if (!let_go && !m.keyed) { m.px = 0; m.py = 0; pulling = false; }
  const len = Math.hypot(m.px, m.py); if (len > 1) { m.px /= len; m.py /= len; }
  if (w.over) { m.px = m.py = 0; }
  const strong = Math.hypot(m.px, m.py) > n.least, touched = hold || let_go || st.len > 0.02 || key.len > 0;

  // ---- nobody at the glass: the driver stops for tea, and so does the clock ----
  w.idle = touched || m.mode !== 'on' ? 0 : w.idle + dt;
  const rest = w.idle > n.tea; if (rest !== w.rest) { w.rest = rest; say(rest ? 'tea' : 'back'); }
  if (!w.over && !w.rest && w.begun) w.clock += dt;

  // ---- you ----
  m.since += dt; m.buffer = Math.max(0, m.buffer - dt);
  if (m.mode === 'on') {
    const p = find(w, m.on), K = KINDS[p.k], h = headOf(w, p);
    if (m.s < 1) { m.s = Math.min(1, m.s + (n.climb * dt) / h.y); if (m.s === 1) { m.since = 0; say('up', { x: p.x, y: p.h }); } }
    // the bend: it follows the thumb, or swings and settles
    let tx = 0.15, ty = -0.35, w0 = 12, z = 0.16;
    if (strong && pulling && !w.over) { tx = m.px * K.reach; ty = -m.py * K.reach; w0 = 42; z = 0.85; }
    if (K.weak && !w.over && m.since > K.weak && p.k === 'poppy') { const s = m.since - K.weak; ty -= s * s * 9; tx += s * 1.6; if (!m.sag) { m.sag = true; say('sag', { x: m.x, y: m.y }); } if (h.y + m.by * m.s < 1.4) { p.limp = true; m.mode = 'ground'; m.vx = 0; m.vy = 0; m.chain = 0; say('snap', { x: m.x, y: m.y, id: p.id }); } }
    for (let i = 0; i < 3; i++) { const q = dt / 3; m.bvx += ((tx - m.bx) * w0 * w0 - m.bvx * 2 * z * w0) * q; m.bvy += ((ty - m.by) * w0 * w0 - m.bvy * 2 * z * w0) * q; m.bx += m.bvx * q; m.by += m.bvy * q; }
    if (m.mode === 'on') {
      const s = m.s ** 1.5; m.x = p.x + (h.x - p.x + m.bx) * s; m.y = Math.max(0.6, h.y * m.s + m.by * s);
      if (!w.over && (let_go || m.buffer > 0)) {
        if (strong || m.buffer > 0) { if (m.buffer > 0) { m.px = m.qx; m.py = m.qy; } fling(w, m, n, p, say); }
        else if (let_go) { m.bvx += 5; m.bvy -= 3; say('tug', { x: m.x, y: m.y, id: p.id }); m.keyed = false; }
      }
    }
  } else if (m.mode === 'fly') {
    fly(w, m, n, w.t, hold, m.px);
    if (m.open && !m.wasOpen) say('open', { x: m.x, y: m.y });
    m.wasOpen = m.open;
    if (let_go) { if (strong && !m.brolly) { m.buffer = 0.22; m.qx = m.px; m.qy = m.py; } m.keyed = false; m.px = m.py = 0; }
    const hit = w.over ? null : reached(w, m, w.t, help);
    if (hit) caught(w, m, n, hit, say);
    else if (m.y < 0.55) { m.y = 0.55; m.mode = 'ground'; m.chain = 0; m.brolly = m.open = false; say('thud', { x: m.x, y: 0, power: -m.vy }); m.vx *= 0.3; m.vy = 0; m.since = 0; }
  } else if (m.mode === 'ground') {
    // it runs for the next stalk by itself, and can still be flung
    m.on = -1;
    if (m.y > 0.55) { m.vy -= n.gravity * dt; m.y = Math.max(0.55, m.y + m.vy * dt); }
    const p = w.plants.find((q) => !q.cut && !q.limp && q.x > m.x - 0.3 && KINDS[q.k]);
    m.vx += ((m.since < 0.4 || w.over ? 0 : n.run) - m.vx) * Math.min(1, dt * 9); m.x += m.vx * dt;
    if (let_go && strong && !w.over) fling(w, m, n, null, say);
    else if (p && m.x >= p.x - 0.12 && !w.over) { m.mode = 'on'; m.on = p.id; m.s = 0.12; m.since = 0; m.clean = false; m.bx = m.by = m.bvx = m.bvy = 0; m.sag = false; say('climb', { x: p.x, y: 0.5 }); }
    if (let_go) { m.keyed = false; m.px = m.py = 0; }
  }
  if (m.x > w.far) w.far = m.x;

  // ---- ladybirds ----
  for (const b of w.bugs) if (!b.got && Math.abs(b.x - m.x) < 2 && Math.hypot(b.x - m.x, b.y - m.y) < n.near + help) { b.got = true; w.got++; say('bug', { x: b.x, y: b.y, n: w.got, of: w.of }); }

  // ---- the reaper ----
  const R = w.reaper, F = FIELDS[w.field];
  if (!R.on && w.begun) { R.on = true; say('starts'); }
  if (R.wait > 0) R.wait -= dt;
  if (w.shower > 0) w.shower -= dt;
  if (w.long && !w.over && w.far > w.cloud) { w.cloud += 170 + rng() * 60; w.shower = 5; R.wait = 5; say('shower'); }          // in the Long Field a cloud goes over now and then: wet wheat, and it has to wait
  const gap = m.x - R.x, want = !R.on || R.wait > 0 || w.rest || w.over ? 0 : (F.speed + (F.quicken ?? 0) * w.far) * (1 + 1.25 * clamp((gap - 7.5) / 8, 0, 1.05)) * (gap < 5 ? 0.8 : 1);
  R.v += (want - R.v) * Math.min(1, dt * (want < R.v ? 4 : 1.4)); R.x += R.v * dt;
  for (const p of w.plants) if (!p.cut && p.x < R.x) { p.cut = true; say('cut', { x: p.x, y: p.h, id: p.id }); if (m.mode === 'on' && m.on === p.id) { m.mode = 'fly'; m.on = -1; } }
  if (m.spat && m.mode !== 'fly') m.spat = false;
  if (!w.over && !m.spat && m.x < R.x + 0.4) {
    w.lives--; say('eaten', { x: m.x, y: m.y, left: w.lives });
    if (w.lives <= 0) { w.over = 'eaten'; m.mode = 'gone'; end({ won: false, score: Math.round(w.long ? w.far : w.got), field: w.field, long: w.long, got: w.got, of: w.of, far: Math.round(w.far), time: w.clock }); }
    else { // it spits you out of its chimney, well ahead
      const to = w.plants.find((p) => !p.cut && p.x > R.x + 13) ?? w.plants.at(-1), T = 1.25;
      Object.assign(m, { mode: 'fly', spat: true, x: R.x - 3, y: 9, on: -1, from: -1, air: 0, chain: 0, brolly: false, open: false, px: 0, py: 0, buffer: 0, keyed: false });
      m.vx = (to.x - m.x) / T; m.vy = (to.h + 0.4 - m.y) / T + (n.gravity * T) / 2; R.wait = 2.6; R.v = 0;
    }
  }

  // ---- the far side ----
  if (w.long) { if (w.end < m.x + 60) more(w, rng); w.plants = w.plants.filter((p) => p.x > R.x - 14); w.bugs = w.bugs.filter((b) => b.x > R.x - 4); }
  else if (!w.over && m.mode === 'on' && find(w, m.on)?.k === 'oak') {
    w.over = 'home'; m.chain = 0; if (F.rain) { w.rain = 1; say('rain'); }
    say('home', { x: m.x, y: m.y });
    end({ won: true, score: w.got, field: w.field, long: false, got: w.got, of: w.of, time: w.clock, quick: w.clock <= F.par, all: w.got >= w.of });
  }
}

function fling(w, m, n, p, say) {
  const fast = quick(m, n), v = launch(w, m, n);
  m.chain = fast ? m.chain + 1 : 0;
  Object.assign(m, { mode: 'fly', vx: v.vx, vy: v.vy, air: 0, from: p?.id ?? -1, wasX: m.x, buffer: 0, brolly: false, open: false, wasOpen: false, face: v.vx < -0.5 ? -1 : 1, sag: false });
  if (p?.k === 'clock' && !p.limp) { m.brolly = true; p.limp = true; say('pluck', { x: m.x, y: m.y, id: p.id }); }
  if (p?.k === 'poppy' && !p.limp) { p.limp = true; say('petals', { x: m.x, y: m.y, id: p.id }); }
  say('fling', { x: m.x, y: m.y, id: p?.id ?? -1, power: v.len, chain: m.chain, bx: m.bx, by: m.by, kind: p?.k ?? null, vx: v.vx, vy: v.vy });
  if (p) p.used = true;
  w.begun = true; m.px = m.py = 0; m.keyed = false;
}
function caught(w, m, n, { p, s }, say) {
  const swing = Math.hypot(m.vx, m.vy);
  Object.assign(m, { mode: 'on', on: p.id, s, since: 0, clean: s === 1, bx: (m.x - headOf(w, p).x), by: (m.y - headOf(w, p).y) * (s === 1 ? 1 : 0), bvx: m.vx * 0.75, bvy: m.vy * 0.55, brolly: false, open: false, sag: false });
  if (s < 1) m.chain = 0;
  if (m.chain > 0 && (m.chain + 1) % 5 === 0 && w.reaper.on) { w.reaper.wait = Math.max(w.reaper.wait, 1.7); say('choke', { x: w.reaper.x, y: 5 }); }    // five in a row: it chokes on what you shook loose
  say('catch', { x: m.x, y: m.y, id: p.id, kind: p.k, clean: s === 1, power: swing, chain: m.chain });
}

// ---- players made of code: they press what a person presses ----
/** Where you'll be when the stalk has bent to this pull: that's where a fling starts. */
export const bent = (w, m, p, px, py) => (p ? { ...m, x: headOf(w, p).x + px * KINDS[p.k].reach, y: headOf(w, p).y - py * KINDS[p.k].reach } : m);
/** Tries pulls in its head and takes the one that lands best. */
function choose(w, n, { bold = 1, bugs = 9, back = 78 } = {}) {
  const m = w.m, held = m.mode === 'on' ? find(w, m.on) : null, brolly = held?.k === 'clock' && !held.limp;
  let best = null, top = -1e9;
  for (let a = 25; a <= back; a += 6) for (let l = 0.3; l <= 1.001; l += 0.1) {
    const px = -Math.cos(a * Math.PI / 180) * l, py = Math.sin(a * Math.PI / 180) * l, r = arc(w, n, px, py, { brolly, from: bent(w, m, held, px, py) });
    let v = r.hit ? (r.hit.x - m.x) * bold + (r.clean ? 6 : 0) : -20 + (r.x - m.x);
    if (r.hit) for (const b of w.bugs) if (!b.got && r.way.some(([x, y]) => Math.hypot(b.x - x, b.y - y) < 1.1)) v += bugs;
    if (v > top) { top = v; best = [px, py]; }
  }
  return best;
}
const player = ({ wait, hold, off = 0, blind = false, taste = {} }) => (w, me, { t, rng, n, memory: k }) => {
  const m = w.m;
  if (m.mode === 'fly') { k.plan = null; k.at = t; return m.brolly && m.vy < 1 ? { hold: 1 } : {}; }
  if (m.mode !== 'on' || m.s < 0.9) { k.plan = null; k.at = t; return {}; }
  if (!k.plan) { if (t - (k.at ?? -9) < wait) return {}; k.plan = blind ? [-0.55, 0.5] : choose(w, n, taste); if (off) k.plan = k.plan.map((v) => v * (1 + (rng() * 2 - 1) * off) + (rng() * 2 - 1) * off * 0.25); k.from = t; }
  const go = t - k.from;
  if (go < hold) return { hold: 1, pull: k.plan.map((v) => v * Math.min(1, (go + 0.02) / (hold * 0.6))) };
  k.at = t; k.plan = null; return {};
};
export const bots = {
  able: player({ wait: 0.08, hold: 0.28 }),
  /** Wants every ladybird more than it wants to get on. */
  keen: player({ wait: 0.05, hold: 0.24, taste: { bold: -0.3, bugs: 40, back: 88 } }),
  clumsy: player({ wait: 0.5, hold: 0.7, off: 0.3 }),
  /** Bends and lets go, but never looks where it will land. */
  without: player({ wait: 0.2, hold: 0.3, blind: true }),
  idle: () => ({}),
};
