// How a swallow flies, and when a bell rings. Plain data in, plain data out.
import { placeOf, seaAt, ringGrow, clamp } from './places.js';

const ease = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const bend = (v, p = 1.4) => Math.sign(v) * Math.abs(v) ** p;

export function begin({ options }) {
  const P = placeOf(options.place ?? 0), [x, y, z, yaw] = P.start;
  return {
    place: P.i, flip: !!options.flip,
    b: { x, y, z, yaw, pitch: 0, bank: 0, bankV: 0, v: 27, fold: 0, held: 0, whip: 0, swoop: 0, skim: 0, high: 10, tumble: 0, mx: 0, my: 0, turn: 0, lift: 0, near: 0, kick: 0, hop: 0, kx: 0, ky: 0, tow: 0, dry: 0, low: 0, tight: 0 },
    sea: { tide: P.tide, target: P.tide, on: !!P.wave, z: P.wave?.from ?? -430, high: P.wave ? 13 : 6, after: P.wave ? 3.6 : 4.2, rings: [] },
    rung: P.bells.map(() => 0), count: 0, floats: P.floats.map(() => 0), found: 0,
    peal: 0, since: 99, best: 0, birds: 7, folds: 0, bumps: 0, skips: 0, over: 0, time: 0, last: -1,
    aim: -1, aimed: 0, trick: null, most: 0,
  };
}

/** The water that follows her: every bit of real flying draws up more of it, and the next bell lets it all go. */
const LONG = { swoop: 'Swoop', low: 'Low swoop!', whip: 'Whip turn!', skim: 'Skim', tight: 'Tight turn', near: 'Close!', skip: 'Skip' };
export const TRICKS = LONG;
/** How far the wave from a bell runs, for how much water she brought. */
export const reachOf = (tow) => 30 + 95 * tow ** 1.2;
/** Can the water get up to it? Not to a mast head. */
const wetted = (q) => q.kind === 'buoy' || q.kind === 'hang' || q.kind === 'post';

/** Which bell to go for: the first of the shortest way round all that are left, so that none is left behind. */
export function route(w, P) {
  const left = []; for (let i = 0; i < P.bells.length; i++) if (!w.rung[i]) left.push(i);
  const N = left.length; if (N < 2) return left[0] ?? -1;
  const q = left.map((i) => bellAt(w, P, i)), b = w.b, back = (z0, z1) => (P.wave ? Math.max(0, z0 - z1) * 0.8 : 0);
  const go = (a, c) => Math.hypot(a.x - c.x, a.z - c.z) + Math.max(0, c.y - a.y) * 0.8 + back(a.z, c.z), first = q.map((c) => { const d = go(b, c), a = Math.abs(angle(Math.atan2(c.x - b.x, -(c.z - b.z)) - b.yaw)); return d + a * 26 + (a > 0.6 ? Math.max(0, 62 - d) * 1.4 : 0); });      // near but off to the side is inside her own circle
  const all = 1 << N, cost = new Float64Array(all * N).fill(1e9);                // cost[set, i]: the best way from i through everything in the set
  for (let set = 1; set < all; set++) for (let i = 0; i < N; i++) { if (!(set >> i & 1)) continue; const rest = set & ~(1 << i); if (!rest) { cost[set * N + i] = 0; continue; } let m = 1e9; for (let j = 0; j < N; j++) if (rest >> j & 1) m = Math.min(m, go(q[i], q[j]) + cost[rest * N + j]); cost[set * N + i] = m; }
  let pick = 0, m = 1e9; for (let i = 0; i < N; i++) { const c = first[i] + cost[(all - 1) * N + i]; if (c < m) { m = c; pick = i; } } return left[pick];
}

/** The highest thing under a spot: sand or sea. */
export const floorAt = (w, P, x, z) => Math.max(P.ground(x, z), seaAt(w.sea, x, z));
/** Where a bell hangs now. The buoys float once the sea is there. */
export const bellAt = (w, P, i) => { const q = P.bells[i]; return q.kind === 'buoy' && w.sea.on ? { ...q, y: Math.max(q.y, seaAt(w.sea, q.x, q.z) + 3.4) } : q; };

export function step(w, { seats, n, dt, say, end }) {
  const P = placeOf(w.place), b = w.b, s = seats[0], sea = w.sea;
  w.time += w.over ? 0 : dt; w.since += dt;

  // ---- what the hands want ----
  let { x: sx, y: sy } = s.stick('steer');
  // a key is all or nothing, so the first moment of it counts for less: a tap is a small push, a hold a full one
  const key = (v) => Math.abs(v) === 1 || Math.abs(Math.abs(v) - Math.SQRT1_2) < 1e-6;
  b.kx = key(sx) ? Math.sign(sx) * Math.min(1, Math.sign(sx) === Math.sign(b.kx) ? Math.abs(b.kx) + dt / 0.26 : dt / 0.26) : 0; b.ky = key(sy) ? Math.sign(sy) * Math.min(1, Math.sign(sy) === Math.sign(b.ky) ? Math.abs(b.ky) + dt / 0.22 : dt / 0.22) : 0;
  if (b.kx) sx *= 0.68 + 0.32 * Math.abs(b.kx); if (b.ky) sy *= 0.7 + 0.3 * Math.abs(b.ky);
  const m = s.look('mouse');
  if (m.x || m.y) { b.mx = clamp(b.mx + m.x * 2.6, -1, 1); b.my = clamp(b.my + m.y * 2.6, -1, 1); } else { b.mx = ease(b.mx, 0, 1.5, dt); b.my = ease(b.my, 0, 1.5, dt); }
  sx = clamp(bend(sx) + b.mx, -1, 1); sy = clamp(bend(sy, 1.25) + b.my, -1, 1);
  let up = w.flip ? sy : -sy, want = Math.max(s.value('fold'), s.down('fold') ? 0.35 : 0);
  if (w.over) { up = clamp((34 - b.y) / 20, -0.6, 0.6); want = 0; sx = clamp(angle(Math.atan2(-b.x, b.z) + 1.25 - b.yaw), -0.5, 0.5); }
  if (b.tumble > 0) { b.tumble = Math.max(0, b.tumble - dt); sx *= 0.35; up *= 0.35; want = 0; }

  // ---- the water that follows her ----
  const gain = (much, kind) => { if (w.over) return; const was = b.tow; b.tow = Math.min(1, b.tow + much); b.dry = 0; if (kind) { w.trick = { kind, at: w.time, n: (w.trick?.n ?? 0) + 1 }; say('trick', { kind, tow: b.tow }); } if (was < 1 && b.tow >= 1) say('full'); };
  b.dry += dt; if (b.dry > 1.6) b.tow = Math.max(0, b.tow - 0.045 * dt);
  if (b.skim > 0.25 && b.v > 27) { const t0 = b.low; b.low += dt; gain(0.27 * b.skim * dt, t0 < 0.45 && b.low >= 0.45 ? 'skim' : null); } else if (b.skim < 0.1) b.low = 0;
  if (Math.abs(b.turn) > 1.25 && b.v > 25 && b.tumble <= 0) { const t0 = b.tight; b.tight += dt; gain((0.2 + 0.3 * b.whip) * dt, t0 < 0.7 && b.tight >= 0.7 ? (b.whip > 0.4 ? 'whip' : 'tight') : null); } else if (Math.abs(b.turn) < 0.8) b.tight = 0;

  // ---- the edge of the world turns her round ----
  const far = Math.hypot(b.x, b.z);
  if (far > 335) { const k = clamp((far - 335) / 50), home = angle(Math.atan2(-b.x, b.z) - b.yaw); sx = sx * (1 - k) + clamp(home * 1.6, -1, 1) * k; }

  // ---- folding and opening ----
  const was = b.fold; b.fold = ease(b.fold, want, want > b.fold ? 13 : 17, dt);
  if (want > 0.3) { if (!b.held) { w.folds++; say('fold'); } b.held += dt; }
  else if (b.held) {
    const store = clamp((b.v - 25) / 26) * clamp(b.held / 0.4);
    b.held = 0; b.swoop = Math.max(b.swoop, store); b.whip = Math.max(b.whip, store * clamp((Math.abs(sx) - 0.25) / 0.5));
    if (b.hop <= 0) b.v += 6 * store; say('open', { power: store, whip: b.whip });
    if (store > 0.22) { const brave = clamp(1 - (b.high - 3) / 15); gain(store * (0.2 + 0.3 * brave), b.whip > 0.45 ? 'whip' : brave > 0.45 ? 'low' : 'swoop'); }
  }
  b.swoop = Math.max(0, b.swoop - dt * 1.25); b.whip = Math.max(0, b.whip - dt * 1.15); b.kick = Math.max(0, b.kick - dt * 1.6);
  const f = b.fold;

  // ---- lean: answers at once, overshoots a little, settles ----
  const lean = sx * n.lean;
  b.bankV += ((lean - b.bank) * n.snap - b.bankV * n.snap ** 0.5 * 1.32) * dt; b.bank += b.bankV * dt;
  const slow = clamp(31 / b.v, 0.5, 1.18), bite = (0.3 * sx + 0.7 * (Math.sin(b.bank) / Math.sin(n.lean))) * slow * (1 - 0.45 * f) * (1 + 1.45 * b.whip);
  b.turn = bite * n.turn; b.yaw += b.turn * dt;

  // ---- up and down ----
  const floor = floorAt(w, P, b.x, b.z); let h = b.y - floor;
  const ahead = b.v * 0.35, dx = Math.sin(b.yaw), dz = -Math.cos(b.yaw), slope = Math.atan2(floorAt(w, P, b.x + dx * ahead, b.z + dz * ahead) - floor, ahead);
  let aim = up > 0 ? up * 1.05 : up * 0.6;
  aim += (aim * 0.6 - 0.82 - aim) * f;
  if (up > -0.3) aim = Math.min(1.25, aim + b.swoop * 0.8 * (1 - f));
  if (b.v < 19 && aim > 0) aim *= clamp((b.v - 9) / 10);                        // only when she has hardly any speed left does her nose drop
  if (b.y > 118) aim = Math.min(aim, clamp((132 - b.y) / 24, -0.4, 1) * 0.6);
  let quick = 5.6 + 4.5 * b.swoop - 0.8 * f; b.hop = Math.max(0, b.hop - dt); if (b.hop > 0 && f > 0.4) { aim = -0.5; quick = 1.5; }
  if (f < 0.55) {                                                              // the air near the ground holds her up
    const safe = clamp((h - 1.15) / (1.3 + b.v * 0.5 * Math.max(0, -Math.sin(b.pitch))));
    if (aim < slope) { aim = slope + (aim - slope) * safe; quick += (1 - safe) * 9; }
  }
  // a bell nearly in reach draws her a little
  if (!w.over) {
    let near = 46, pull = null;
    for (let i = 0; i < P.bells.length; i++) { if (w.rung[i]) continue; const q = bellAt(w, P, i), d = Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z); if (d < near) { const a = angle(Math.atan2(q.x - b.x, -(q.z - b.z)) - b.yaw); if (Math.abs(a) < 0.55) { near = d; pull = { a, e: Math.asin(clamp((q.y - b.y) / d, -1, 1)) }; } } }
    if (pull) { const k = (s.assist ? 2.4 : 1.05) * (1 - near / 60); b.yaw += clamp(pull.a, -0.4, 0.4) * k * dt; if (Math.abs(pull.e - b.pitch) < 0.6) aim += (pull.e - aim) * (s.assist ? 0.4 : 0.2) * (1 - near / 60); }
  }
  b.pitch = ease(b.pitch, aim, quick, dt);

  // ---- height is speed, speed is height ----
  const cruise = n.cruise + 6 * b.tow, up1 = clamp(up) * (1 - f);              // climbing on purpose she beats her wings, and pays less for it
  const G = n.fall; let a = -G * Math.sin(b.pitch) * (b.pitch < 0 ? 1 + 0.25 * f : 1 - 0.42 * up1);
  if (b.v < cruise) a += (cruise - b.v) * (1.15 + 0.95 * up1) * (1 - f);
  else a -= (b.v - cruise) * (0.2 + 0.1 * Math.abs(Math.sin(b.bank)) * (1 - b.whip)) * (1 - 0.8 * f);
  const low = clamp(1 - (h - 1) / 3.4); b.skim = f < 0.5 && b.tumble <= 0 ? low : 0;
  if (b.skim > 0.05 && b.v < n.skim + 8 * b.tow) a += 13 * b.skim;
  b.v = clamp(b.v + a * dt, 12, 68);

  // ---- warm wind, and the air in front of the wave ----
  let lift = 0;
  for (const L of P.lifts) { const d = Math.hypot(b.x - L.x, b.z - L.z); if (d < L.r + 3 && b.y < L.h) { lift = Math.max(lift, clamp((L.r + 3 - d) / 5) * clamp((L.h - b.y) / 12) * (1 - f)); } }
  if (sea.on && !w.over) { const d = b.z - sea.z; if (d > -14 && d < 46 && h < 34) lift = Math.max(lift, (1 - Math.max(0, d) / 46) * clamp((34 - h) / 14) * 0.9 * (1 - f)); }
  if (lift > 0.1 && b.lift <= 0.1) say('lift'); b.lift = ease(b.lift, lift, 6, dt);

  // ---- go ----
  const ox = b.x, oy = b.y, oz = b.z, c = Math.cos(b.pitch) * b.v * dt;
  b.x += Math.sin(b.yaw) * c; b.z -= Math.cos(b.yaw) * c; b.y += Math.sin(b.pitch) * b.v * dt + b.lift * 19 * dt;
  if (b.lift > 0.05 && b.v < 34) b.v += b.lift * 9 * dt;

  // ---- sand and water: she never stops on it, she skips ----
  const now = floorAt(w, P, b.x, b.z); h = b.y - now;
  if (h < 0.75) {
    b.y = now + 0.75;
    if (b.pitch < -0.1 || f > 0.4) { const hard = clamp(-Math.sin(b.pitch) * b.v / 30); b.pitch = 0.17 + hard * 0.42; b.v = Math.max(20, b.v * 0.965); b.hop = 0.5; b.swoop = Math.max(b.swoop, 0.3); w.skips++; gain(0.1, 'skip'); say('skip', { x: b.x, y: now, z: b.z, power: 0.3 + hard, wet: now > P.ground(b.x, b.z) + 0.02 || P.ground(b.x, b.z) - seaAt(sea, b.x, b.z) < 0.5 }); }
    else b.pitch = Math.max(b.pitch, slope);
  }
  b.high = h;

  // ---- hard things ----
  b.near = Math.max(0, b.near - dt);
  for (let i = 0; i < P.solids.length; i++) {
    const q = P.solids[i], ex = b.x - q.m[0], ey = b.y - q.m[1], ez = b.z - q.m[2], reach = q.big + 4.4;
    if (ex * ex + ey * ey + ez * ez > reach * reach) continue;
    if (q.afloat && sea.on && b.z < sea.z + 6) continue;                      // the sea has lifted it away
    const ax = q.b[0] - q.a[0], ay = q.b[1] - q.a[1], az = q.b[2] - q.a[2], k = clamp(((b.x - q.a[0]) * ax + (b.y - q.a[1]) * ay + (b.z - q.a[2]) * az) / (ax * ax + ay * ay + az * az || 1));
    let nx = b.x - q.a[0] - ax * k, ny = b.y - q.a[1] - ay * k, nz = b.z - q.a[2] - az * k; const d = Math.hypot(nx, ny, nz) || 1e-3; nx /= d; ny /= d; nz /= d;
    const gap = d - q.r;
    if (gap < 0.85) {
      const push = 0.9 - gap; b.x += nx * push; b.y += ny * push; b.z += nz * push;
      let vx = Math.sin(b.yaw) * Math.cos(b.pitch), vy = Math.sin(b.pitch), vz = -Math.cos(b.yaw) * Math.cos(b.pitch); const into = -(vx * nx + vy * ny + vz * nz);
      if (into > 0) {
        const back = into * (into > 0.45 ? 1.5 : 1.12); vx += nx * back; vy += ny * back; vz += nz * back; const l = Math.hypot(vx, vy, vz) || 1;
        b.yaw += angle(Math.atan2(vx, -vz) - b.yaw); b.pitch = Math.asin(clamp(vy / l, -0.9, 0.9));
        if (into > 0.45) { b.v = Math.max(15, b.v * 0.5); b.tumble = 0.5; b.fold = 0; b.held = 0; w.bumps++; w.birds = Math.max(3, w.birds - 4); b.tow *= 0.5; say('bump', { x: b.x, y: b.y, z: b.z, power: into }); }
        else { b.v = Math.max(17, b.v * 0.94); if (b.near <= 0) say('scrape', { x: b.x, y: b.y, z: b.z }); b.near = 0.2; }
      }
    } else if (gap < 3.4 && b.v > 23 && !w.over && w.last !== i && b.near <= 0) { w.last = i; b.near = 0.11; b.v = Math.min(60, b.v + 1.1); if (b.tight < 0.7 || gap < 1.8) gain(gap < 1.9 ? 0.09 : 0.03, gap < 1.9 ? 'near' : null); say('near', { gap, side: Math.sign(nx * Math.cos(b.yaw) + nz * Math.sin(b.yaw)) }); }
  }

  // ---- the sea ----
  sea.tide = ease(sea.tide, sea.target, 0.9, dt); sea.rings = sea.rings.filter((q) => ringGrow(q, dt));
  if (w.over) { sea.z += 62 * dt; w.over += dt; return; }
  if (P.wave) sea.z += P.wave.speed * dt;

  // ---- bells and floats ----
  // the water she brings reaches out for a bell she only just passes: a near miss is a hit
  const reach = (s.assist ? 11 : 9.5) + 6 * b.tow, vx = b.x - ox, vy = b.y - oy, vz = b.z - oz;
  const ring = (i, q, by, d) => {
    w.peal = w.since < n.peal ? w.peal + 1 : 1; w.since = 0; w.best = Math.max(w.best, w.peal); w.rung[i] = 1; w.count++; w.birds += 5; sea.target += P.rise;
    const power = by ? 0 : b.tow, wave = { x: q.x, z: q.z, t: 0, to: by ? 20 : reachOf(power), h: by ? 1.1 : 1.5 + 2.6 * power, got: 1, r: 0, amp: 0, first: !by };
    if (by) by.got++; else { b.kick = 1 + power; b.v = Math.min(68, b.v + 5 + Math.min(6, w.peal) * 1.2 + 4 * power); b.tow *= 0.1; b.dry = 0; }
    w.most = Math.max(w.most, by?.got ?? 1); sea.rings.push(wave); if (sea.rings.length > 4) sea.rings.splice(sea.rings.findIndex((o) => !o.first), 1); w.aim = -1;
    say('bell', { i, x: q.x, y: q.y, z: q.z, peal: w.peal, left: P.bells.length - w.count, close: 1 - clamp(d / 10), power, far: d, wave: by ? by.got : 0 });
  };
  for (const r of [...sea.rings]) if (r.first) for (let i = 0; i < P.bells.length; i++) { const q = P.bells[i]; if (!w.rung[i] && wetted(q) && Math.hypot(q.x - r.x, q.z - r.z) < r.r + 1 && r.amp > 0.2) ring(i, q, r, 0); }
  for (let i = 0; i < P.bells.length; i++) {
    if (w.rung[i]) continue;
    const q = bellAt(w, P, i), t = clamp(((q.x - ox) * (b.x - ox) + (q.y - oy) * (b.y - oy) + (q.z - oz) * (b.z - oz)) / Math.max(1e-6, (b.x - ox) ** 2 + (b.y - oy) ** 2 + (b.z - oz) ** 2)), d = Math.hypot(q.x - ox - (b.x - ox) * t, q.y - oy - (b.y - oy) * t, q.z - oz - (b.z - oz) * t);
    if (d > reach || (d > 4.6 && (q.x - b.x) * vx + (q.y - b.y) * vy + (q.z - b.z) * vz > 0)) continue;      // close, but still coming closer: wait for the closest
    ring(i, q, null, d);
  }
  // which bell to point at: it stays the same until that one is rung, or she has plainly gone another way
  if (w.aim < 0 || w.rung[w.aim]) { w.aim = route(w, P); w.aimed = 1e9; }
  if (w.aim >= 0) { const q = P.bells[w.aim], d = Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z); w.aimed = Math.min(w.aimed, d); if (d > w.aimed + (w.aimed < 26 ? 34 : 75)) { w.aim = route(w, P); w.aimed = 1e9; } }      // just missed: whatever is ahead will do, that one can wait
  for (let i = 0; i < P.floats.length; i++) { const q = P.floats[i]; if (!w.floats[i] && Math.hypot(q.x - b.x, q.y - b.y, q.z - b.z) < (s.assist ? 5.6 : 4.6)) { w.floats[i] = 1; w.found++; b.v = Math.min(64, b.v + 4); say('float', { i, ...q }); } }

  const over = (won, why) => { w.over = dt; if (!sea.on) { sea.on = true; sea.z = Math.min(b.z, 200) - 170; } sea.target = sea.tide; end({ won, why, place: w.place, time: w.time, bells: w.count, of: P.bells.length, floats: w.found, peal: w.best, most: w.most, birds: w.birds, quick: won && w.time <= P.par, score: w.count * 100 + w.found * 40 + (won ? Math.max(0, Math.round(1500 - w.time * 10)) : 0) }); say(won ? 'home' : 'lost'); };
  if (w.count === P.bells.length) over(true, 'home');
  else if (P.wave && sea.z > P.wave.to) over(false, 'wave');
  else if (w.time > P.limit) over(false, 'time');
}

// ---- players made of code ----
function pilot({ late = 0, sloppy = 0, folds = true }) {
  return (w, me, { rng, n, t, memory: M }) => {
    if (late && t < (M.next ?? 0)) return M.out; M.next = t + late * (0.6 + rng() * 0.8);
    const P = placeOf(w.place), b = w.b;
    // which bell: near, and not behind
    const cost = (i) => { const q = bellAt(w, P, i), d = Math.hypot(q.x - b.x, q.z - b.z) + Math.abs(q.y - b.y) * 0.7; const a = Math.abs(angle(Math.atan2(q.x - b.x, -(q.z - b.z)) - b.yaw)); return d + a * 30 - (P.wave ? -(q.z - b.z) * -0.5 : 0); };
    if (M.go === undefined || w.rung[M.go] || M.stuck > 14) { M.in = 0; M.tunnel = undefined; let best = 1e9; const old = M.go; M.go = undefined; M.stuck = 0; for (let i = 0; i < P.bells.length; i++) if (!w.rung[i] && !(i === old && P.bells.length - w.count > 1)) { const c = cost(i) - (i === w.aim ? 60 : 0); if (c < best) { best = c; M.go = i; } } }
    if (M.go === undefined) return (M.out = {});
    M.stuck += late || 1 / 60;
    const q = bellAt(w, P, M.go); let tx = q.x, ty = q.y, tz = q.z; const flat = Math.hypot(tx - b.x, tz - b.z);
    // for a bell up high, use the warm wind beside it
    let up = null; if (ty > 40 && b.y < ty - 14) { const L = P.lifts.map((l) => ({ l, d: Math.hypot(l.x - tx, l.z - tz) })).sort((x, y) => x.d - y.d)[0]; if (L && L.d < 60) { up = L.l; tx = up.x; tz = up.z; } }
    if (q.kind === 'post') {                                                    // down the inside of a hull: line up with an end first, then in
      const p = P.props.find((o) => o.kind === 'ribs' && Math.hypot(o.x - q.x, o.z - q.z) < 9), L = p.count * 2.7 * p.size, sn = Math.sin(p.turn), cs = Math.cos(p.turn), along = (b.x - p.x) * sn + (b.z - p.z) * cs, line = (b.x - p.x) * cs - (b.z - p.z) * sn, bellAlong = (q.x - p.x) * sn + (q.z - p.z) * cs;
      if (M.tunnel !== M.go) { M.tunnel = M.go; M.in = 0; M.end = along > 0 ? 1 : -1; }
      if (M.in && ((Math.abs(line) > 7 && along * M.end < L + 8) || (along - bellAlong) * M.end < -4)) { M.in = 0; M.end = -M.end; }
      if (!M.in) { tx = p.x + sn * M.end * (L + 62); tz = p.z + cs * M.end * (L + 62); if (Math.hypot(tx - b.x, tz - b.z) < 17) M.in = 1; else if (b.high < 14 && Math.abs(line) < 16 && Math.abs(along) < L + 16) ty = 30; else ty = 12; }
      else { const k = bellAlong + (along - bellAlong) * 0.62; tx = p.x + sn * k; tz = p.z + cs * k; }
    }
    let turn = angle(Math.atan2(tx - b.x, -(tz - b.z)) - b.yaw); const dist = Math.hypot(tx - b.x, tz - b.z);
    if (!up && !M.in && dist < 26 && Math.abs(turn) > 0.9) M.off = t + 1.1;                          // inside her own circle: fly on and come round
    if (t < (M.off ?? 0)) turn = 0;
    let climb = Math.atan2((up ? 70 : ty) - b.y, Math.max(10, dist)); if (up && dist < up.r) { turn = 0.9; climb = 0.4; }
    if (!up && ty - b.y < 6 && ty < 20 && dist > 60 && b.high > 2.4) climb = Math.min(climb, -0.16);          // low is fast
    // the first hard thing in the way
    let first = 1e9, dodge = 0;
    if (!(q.kind === 'post' && M.in)) for (const s of P.solids) { const x = s.m[0] - b.x, z = s.m[2] - b.z, fx = Math.sin(b.yaw), fz = -Math.cos(b.yaw), on = x * fx + z * fz; if (on < 0 || on > b.v * 1.1 + s.big) continue; if (Math.hypot(x, z) > 60 + s.big) continue;
      const k = clamp(((b.y + Math.tan(b.pitch) * on) - s.a[1]) / ((s.b[1] - s.a[1]) || 1)), cx = s.a[0] + (s.b[0] - s.a[0]) * k - b.x, cz = s.a[2] + (s.b[2] - s.a[2]) * k - b.z, side = cx * -fz + cz * fx, high = Math.abs(s.a[1] + (s.b[1] - s.a[1]) * k - b.y - Math.tan(b.pitch) * on) < s.r + 3; if (high && Math.abs(side) < s.r + 2.6 && cx * fx + cz * fz > 0 && cx * fx + cz * fz < b.v * 0.9 + s.r && cx * fx + cz * fz - s.r < first) { first = cx * fx + cz * fz - s.r; dodge = (side > 0 ? -1 : 1) * 0.9; } }
    turn += dodge;
    turn += (rng() - 0.5) * sloppy; climb += (rng() - 0.5) * sloppy * 0.7;
    const fall = folds && climb < -0.13 && b.high > (late ? 13 : 9) && Math.abs(turn) < 0.5 && !(q.kind === 'post' && b.y < 45);
    const y = clamp(climb * 1.9, -1, 1);
    return (M.out = { steer: [clamp(turn * 2.2, -1, 1), (w.flip ? 1 : -1) * y], fold: fall ? 1 : 0 });
  };
}
export const bots = {
  able: pilot({ sloppy: 0.08 }),
  clumsy: pilot({ late: 0.24, sloppy: 0.75 }),
  without: pilot({ folds: false, sloppy: 0.08 }),
  idle: () => ({}),
};
