// The rules: plain data in, plain data out. No page, no pictures, no clock.
// Lengths are metres, y goes UP from the gallery floor. The gallery is a ring: x runs from 0 to RING and round again,
// while k.d, the kettle's odometer, only ever grows. Ice remembers the odometer it was laid at.

export const RING = 96, COL = 0.5, COLS = RING / COL, STOREY = 6.4, STOREYS = 4;
const STEP = 0.5;                                          // the highest edge its boots take without a hop
export const ringOf = (d) => ((d % RING) + RING) % RING;
/** Metres from ring place a forward to ring place b. */
export const ahead = (a, b) => (((b - a) % RING) + RING) % RING;
const near = (a, b) => { const f = ahead(a, b); return f > RING / 2 ? f - RING : f; };

export function begin({ rng, n, options }) {
  const w = {
    k: { d: 0, y: 0, vy: 0, v: n.speed, p: 1, steam: false, on: 1, slope: 0, want: 0, lit: 0, hurt: 0, slow: 0, cold: false, edge: null },
    ice: Array.from({ length: COLS }, () => []),
    valves: [], gutters: [], heaps: [], needles: [],
    storey: 0, heat: 100, opened: 0, smashed: 0, bumps: 0, rode: 0, laid: 0, loud: 60, peak: 60, whistles: 0, won: null, best: 0,
    bite: [0.9, 1.15, 1.45][options.cold ?? 0] ?? 1,
  };
  // three valves a storey, spread round the ring; the last storey has one, the main
  const lifts = [[4.7, 6, 10.2], [5.6, 10.2, 11], [9.8, 10.4, 11]], turn = rng.range(-3, 3);
  lifts.forEach((lift, s) => lift.forEach((up, i) => w.valves.push({ x: ringOf(40 + i * 31 + s * 13 + turn + rng.range(-3, 3)), y: s * STOREY + up, s, open: 0 })));
  w.valves.push({ x: ringOf(rng.range(60, 80)), y: 3 * STOREY + 11, s: 3, open: 0, main: true });
  // the crop gutters: once a storey is warm its vines hold you, so you never fall further than the last thing you finished
  for (let s = 1; s < STOREYS; s++) { const at = rng.range(0, 30); for (let i = 0; i < 3; i++) w.gutters.push({ x: ringOf(at + i * 32), w: 21 - s, y: s * STOREY, s }); }
  for (let i = 0; i < 4; i++) w.heaps.push({ x: ringOf(56 + i * 23 + rng.range(-4, 4)), w: rng.range(1.6, 2.6), h: rng.range(1, 1.5), gone: 0 });
  // needles hang where a careless climb ends: whistling, you go through them; silent, they cost you
  for (let s = 0; s < STOREYS; s++) for (let i = 0; i < 3 + s; i++) w.needles.push({ x: ringOf(50 + i * (RING / (3 + s)) + s * 17 + rng.range(-5, 5)), top: s * STOREY + rng.range(7.6, 9.8), len: rng.range(1.8, 2.8), s, gone: 0 });
  for (const q of w.needles) for (const v of w.valves) if (Math.abs(near(q.x, v.x)) < 3 && Math.abs(q.top - v.y) < 4) q.x = ringOf(v.x - 5.5);
  return w;
}

/** Calls f(height here, slope) for everything a kettle could stand on at ring place x. */
function floors(w, k, x, f) {
  f(0, 0, 1, null);
  for (const g of w.gutters) if (g.s <= w.storey && ahead(g.x, x) <= g.w) f(g.y, 0, 3, null);
  const c = Math.floor(x / COL) % COLS, part = x / COL - Math.floor(x / COL);
  for (const i of w.ice[c]) if (k.d - i.d > RING * 0.5) f(i.a + (i.b - i.a) * part, (i.b - i.a) / COL, 2, i);
}

/**
 * Moves a kettle one step: the real one, and the ones a robot imagines. `power` is 0 to 1, how far the button is down.
 * What happened comes back in `out`: { whistle, dry, choke, land, off, floor, trod }.
 */
export function glide(w, k, press, down, power, n, dt, out, blind = false) {
  k.want = press ? 0.14 : Math.max(0, k.want - dt);
  if (k.want > 0 && k.p > 0.14 && !k.cold) {               // a press a moment before landing still counts
    k.want = 0; k.steam = true; k.lit = 0; k.p -= n.puff;          // a dab costs a whole puff: long whistles make better roads
    k.vy = k.on ? Math.max(0, k.vy * 0.5) + n.hop : Math.max(k.vy, 2.5);
    k.on = 0; out.whistle = true;
  }
  else if (press && !k.cold) out.dry = true;
  if (k.steam) {
    k.lit += dt; k.p = Math.max(0, k.p - dt / n.burn);
    const want = n.climb * (0.35 + 0.65 * power) * (k.p > 0.26 ? 1 : 0.2);        // the last breath only holds it level
    k.vy += Math.max(-60 * dt, Math.min(60 * dt, want - k.vy));
    if (k.p <= 0) { k.steam = false; out.choke = true; } else if (!down && k.lit > 0.13) k.steam = false;
  } else if (!k.on) k.vy = Math.max(-n.drop, k.vy - n.fall * dt);
  k.hurt = Math.max(0, k.hurt - dt); k.slow = Math.max(0, k.slow - dt);
  const goal = k.cold ? 0 : n.pace * (k.on === 2 ? 1.15 : 1) * (k.slow > 0 ? 0.55 : 1);
  k.v += Math.max(-26 * dt, Math.min(12 * dt, goal - k.v));
  const go = k.v * dt, y0 = k.y, was = k.on; k.d += go;
  const x1 = ringOf(k.d);
  if (k.on) {                                              // standing: follow whatever is underfoot, up and down
    let best = -99, kind = 0, slope = 0, piece = null;
    floors(w, k, x1, (y, s, what, i) => { if (blind && what === 2) return; if (y <= y0 + STEP && y >= y0 - STEP - Math.abs(k.slope) * go && y > best) { best = y; kind = what; slope = s; piece = i; } });
    if (kind) { k.y = best; k.on = kind; k.vy = slope * k.v; k.slope = slope; out.trod = piece; k.p = Math.min(1, k.p + dt / n.fill); }
    else { k.on = 0; k.vy = Math.max(-5, Math.min(5, k.vy)); out.off = true; }
  } else {
    k.y += k.vy * dt;
    let best = -99, kind = 0, slope = 0, piece = null;
    floors(w, k, x1, (y, s, what, i) => { if (blind && what === 2) return; if (k.y <= y && y0 >= y - s * go - 0.14 && k.vy <= s * k.v + 0.01 && y > best) { best = y; kind = what; slope = s; piece = i; } });
    if (kind) {
      k.y = best;
      if (k.steam) k.vy = Math.max(k.vy, slope * k.v);
      else { out.land = Math.max(0, slope * k.v - k.vy); k.on = kind; k.vy = slope * k.v; k.slope = slope; out.trod = piece; }
    }
  }
  if (was !== 1 && k.on === 1) out.floor = true;
}

const calm = (n, w) => ({ ...n, pace: n.speed + w.opened * n.quicken });
const loud = (w, by, most) => { w.loud = Math.min(most, Math.max(w.loud, 70) + by); w.peak = Math.max(w.peak, w.loud); };

export function step(w, { seats, n, dt, t, say, end }) {
  const k = w.k, me = seats[0], down = me.down('steam'), out = {}, d0 = k.d, y0 = k.y, m = calm(n, w), was = k.steam;
  glide(w, k, me.pressed('steam'), down, Math.min(1, Math.max(0, (me.value('steam') - 0.5) * 2)), m, dt, out);
  if (out.trod) out.trod.r = 1;                            // here and not in glide(): a robot that only imagines a run must not wear out the real ice
  const x = ringOf(k.d);
  if (out.whistle) { w.whistles++; say('whistle', { x: k.d, y: k.y }); }
  if (out.dry) say('dry', { x: k.d, y: k.y });               // pressed with nothing in it: the lid rattles
  if (out.choke) say('choke', { x: k.d, y: k.y });
  if (out.land > 3) say(k.on === 2 ? 'ring' : k.on === 3 ? 'gutter' : 'stamp', { x: k.d, y: k.y, power: Math.min(1, out.land / 20) });
  if (was && !k.steam && !out.choke) say('hush', { x: k.d, y: k.y });

  // steam freezes: one plate of ice for every half metre whistled across
  const c0 = Math.floor(d0 / COL), c1 = Math.floor(k.d / COL);
  if (c1 > c0) {
    const y = y0 + (k.y - y0) * ((c1 * COL - d0) / Math.max(1e-6, k.d - d0));
    if (k.steam && k.edge !== null) { w.ice[c0 % COLS].push({ a: k.edge, b: y, d: k.d, r: 0 }); w.laid++; }
    k.edge = k.steam ? y : null;
    // behind the kettle: what it ran on falls. What it missed waits for another lap or two, then falls as well
    const c = ((c1 - 3) % COLS + COLS) % COLS, old = w.ice[c];
    for (let i = old.length - 1; i >= 0; i--) {
      const age = k.d - old[i].d;
      if (age > RING * 0.5 && (old[i].r || age > RING * n.keep)) { if (old[i].r) w.rode++; say('crack', { x: k.d - 3 * COL, y: old[i].b, a: old[i].a, ridden: !!old[i].r }); old.splice(i, 1); }
    }
  }
  if (Math.floor(k.d / RING) > Math.floor(d0 / RING)) say('lap', { lap: Math.floor(k.d / RING) });
  w.loud = Math.max(k.steam ? 90 : 62, w.loud - 9 * dt); w.peak = Math.max(w.peak, w.loud);
  if (w.won !== null) return;                              // the end has been said: only the running on is left

  // things in the way
  const hot = k.steam || k.lit > 0 && k.vy > 2 && !k.on, hit = (q, px, py) => {
    q.gone = k.d + RING * 1.4;
    if (hot) { w.smashed++; loud(w, 5, 118); say('smash', { x: k.d + px, y: py, what: q.len ? 'needles' : 'heap', size: q.len ?? q.h }); }
    else if (k.hurt <= 0) { w.bumps++; w.heat -= n.bump; k.hurt = 0.9; k.slow = 0.7; k.v *= 0.6; if (!k.on) k.vy = Math.min(k.vy, -2); say('bump', { x: k.d + px, y: py, what: q.len ? 'needles' : 'heap', size: q.len ?? q.h }); }
  };
  if (w.storey === 0) for (const q of w.heaps) if (k.d > q.gone && Math.abs(near(x, q.x)) < q.w / 2 + 0.4 && k.y < q.h) hit(q, near(x, q.x), q.h / 2);
  for (const q of w.needles) if (k.d > q.gone && q.s >= w.storey - 1 && Math.abs(near(x, q.x)) < 0.9 && k.y + 1.5 > q.top - q.len && k.y < q.top) hit(q, near(x, q.x), q.top - q.len / 2);

  for (const v of w.valves) if (!v.open && v.s === w.storey && Math.hypot(near(x, v.x), v.y - k.y - 0.8) < n.reach) {
    v.open = t || dt; w.opened++; w.heat = Math.min(100, w.heat + n.gain); loud(w, 14, 124);
    say('valve', { x: k.d + near(x, v.x), y: v.y, nth: w.opened, main: !!v.main });
    if (!w.valves.some((q) => q.s === w.storey && !q.open)) {
      w.storey++;
      if (w.storey >= STOREYS) { w.won = true; w.peak = w.loud = 131; say('roar', { x: k.d, y: v.y }); end({ won: true, score: scoreOf(w, t), opened: w.opened, seconds: t, smashed: w.smashed, laps: Math.floor(k.d / RING) + 1, peak: Math.round(w.peak) }); return; }
      w.heat = Math.min(100, w.heat + n.gain * 0.5); say('storey', { storey: w.storey, y: w.storey * STOREY });
    }
  }
  // the cold: worse on a bare floor, worse the longer it takes
  w.heat -= dt * w.bite * (n.chill * (1 + t * n.deepen) + (k.on === 1 ? n.floor : 0));
  if (w.heat <= 0) { w.heat = 0; w.won = false; k.cold = true; k.steam = false; say('frozen', { x: k.d, y: k.y }); end({ won: false, score: scoreOf(w, t), opened: w.opened, seconds: t, smashed: w.smashed, laps: Math.floor(k.d / RING) + 1, peak: Math.round(w.peak) }); }
}
export const scoreOf = (w, t) => w.opened * 100 + Math.min(100, w.smashed * 2) + (w.won ? 400 + Math.max(0, Math.round(300 - t)) : 0);
