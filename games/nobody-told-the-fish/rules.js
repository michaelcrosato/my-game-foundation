// The rules: plain data in, plain data out. The sea has gone. Whoever is told so falls, and after a while forgets.
import { walk, WALK, byCamera } from '../../shelf/walker.js';
import { land, floorAt, SOLIDS, SURF, HOLE, RING, SHIP, BELL, STOP, PIANO, START, VENTS, SPOTS, SPONGE, WALL, HOUSES, clamp, smooth, rim } from './land.js';
const { sin, cos, atan2, hypot, max, min, abs, PI, floor } = Math, TAU = PI * 2;

// r: how big round it is; lie: how long it believes you
export const KINDS = {
  sprat: { r: 0.28, lie: 4 }, plum: { r: 0.62, lie: 5 }, puffer: { r: 0.6, lie: 11 }, jelly: { r: 1.6, lie: 8 }, ray: { r: 2.1, lie: 5 }, sword: { r: 0.8, lie: 7 }, turtle: { r: 1.3, lie: 6 }, angler: { r: 1.1, lie: 6 }, crab: { r: 0.5, lie: 0 }, octopus: { r: 1, lie: 3 }, boat: { r: 2, lie: 1e9 }, ship: { r: 9, lie: 1e9 }, whale: { r: 6, lie: 6 },
};
export const THINGS = ['boot', 'teapot', 'teeth', 'gnome', 'piano', 'bottle', 'phone', 'clock', 'bath', 'umbrella', 'car', 'duck', 'door', 'ring'];
export const VOICES = [{ name: 'whistle', far: 19, wide: 0.62, wait: 0.3 }, { name: 'bell', far: 27, wide: -1, wait: 0.45 }, { name: 'horn', far: 125, wide: 0.55, wait: 1.1 }];
export const BREATH = 5;
export const BOATS = [[-15, 78, 0.5, 1], [22, 62, -0.7, 0], [-14, 30, 1.9, 0], [30, 30, 0.2, 0], [-36, -14, 2.4, 0], [4, -22, 1.2, 0]].map(([x, z, turn, man]) => ({ x, z, turn, man }));
/** A place along the ship, from its middle: + is towards the stern. */
export const along = (s, d, up = 0) => ({ x: s.x + sin(SHIP.turn) * d, y: s.y + up, z: s.z + cos(SHIP.turn) * d });
export const horn = (w) => along(w.ship, -4.2, 15.4);

export function begin({ rng }) {
  const fish = [], add = (kind, p) => { fish.push({ id: fish.length, kind, x: 0, y: 0, z: 0, face: 0, st: 0, t: 0, hear: -1, vx: 0, vy: 0, vz: 0, puff: 0, ox: 0, oy: 0, oz: 0, rx: 4, rz: 4, sp: 0.4, ph: rng() * TAU, bob: 0.4, ...p }); return fish.at(-1); };
  const near = (x, z, up) => ({ cx: x, cz: z, cy: land(x, z) + up });
  add('plum', { cx: 0.6, cz: 90.5, cy: land(0, 90) + 1.75, rx: 0, rz: 0, bob: 0.12, look: PI * 0.92 });          // the first one you meet
  add('plum', { ...near(-5, 86, 2.6), rx: 2, rz: 1.5 }); add('puffer', { ...near(4.5, 84, 2.2), rx: 1.4, rz: 1, sp: 0.3 }); add('puffer', { ...near(-2, 76, 3), rx: 3, rz: 2 });
  for (let i = 0; i < 14; i++) { const x = rng.range(-34, 34), z = rng.range(46, 82); add('plum', { ...near(x, z, rng.range(1.5, 6)), rx: rng.range(2, 7), rz: rng.range(2, 6), sp: rng.range(0.2, 0.5) * (rng.chance(0.5) ? 1 : -1) }); }
  for (let i = 0; i < 6; i++) add('plum', { cx: STOP.x - 3.2 + i * 1.35, cz: STOP.z - 0.4, cy: land(STOP.x, STOP.z) + 1.3 + (i % 2) * 0.1, rx: 0, rz: 0, bob: 0.08, look: -PI / 2, queue: 1 });       // a queue at the bus stop
  for (let i = 0; i < 10; i++) { const h = HOUSES[i % HOUSES.length]; add('plum', { ...near(h.x + rng.range(-6, 6), h.z + rng.range(-6, 6), rng.range(1.6, 9)), rx: rng.range(4, 8), rz: rng.range(4, 8), sp: rng.range(0.2, 0.4) }); }
  for (const [x, z, up] of [[8, 66, 4], [-16, 58, 3], [16, 46, 4], [-34, 48, 4], [-20, 18, 6], [30, -10, 3], [40, 24, 5], [-14, -30, 3], [14, -46, 3], [-10, -92, 3], [54, -40, 4]]) add('puffer', { ...near(x, z, up), rx: 2.5, rz: 2, sp: 0.3 });
  for (const [x, z, up] of [[12, 74, 3], [15, 70, 7], [18, 65, 11], [-28, 52, 4], [-31, 46, 8], [-46, 3, 5], [-50, 6, 9], [2, 14, 5], [44, -4, 5], [47, -8, 10], [51, -11, 15], [55, -14, 20], [30, -76, 5], [-24, -62, 6], [-34, -66, 11]]) add('jelly', { ...near(x, z, up), rx: 0.8, rz: 0.8, sp: 0.25, bob: 0.9 });
  for (const [x, z, up, r, sp] of [[6, 52, 7, 20, 0.22], [-34, 28, 13, 17, -0.24], [24, 0, 8, 22, 0.2], [0, -60, 10, 24, -0.18]]) add('ray', { ...near(x, z, up), rx: r, rz: r * 0.7, sp, bob: 0.8 });
  for (const [x, z, up] of [[10, 60, 5], [-26, 66, 5], [22, 24, 7], [40, -30, 6], [-20, -40, 6], [10, -30, 8]]) add('sword', { ...near(x, z, up), rx: 11, rz: 5, sp: rng.pick([0.5, -0.5]) });
  add('turtle', { ...near(-2, 58, 3.4), rx: 17, rz: 9, sp: 0.13, bob: 0.5, load: 0 }); add('turtle', { ...near(16, -18, 4), rx: 19, rz: 12, sp: -0.12, bob: 0.5, load: 1 });
  for (const [x, z] of [[-18, -74], [20, -88], [-2, -100], [28, -68]]) add('angler', { ...near(x, z, 3), rx: 5, rz: 4, sp: 0.22 });
  for (let i = 0; i < 7; i++) add('crab', { cx: 10, cz: 80, cy: 0, rx: 9, rz: 6, sp: 0.11, ph: i * 0.13 }); for (let i = 0; i < 6; i++) add('crab', { cx: -44, cz: 32, cy: 0, rx: 4.4, rz: 3, sp: -0.16, ph: i * 0.24 }); for (let i = 0; i < 8; i++) add('crab', { cx: HOLE.x, cz: HOLE.z, cy: 0, rx: 16, rz: 15, sp: 0.07, ph: i * 0.1 });
  add('octopus', { cx: PIANO.x, cz: PIANO.z + 1.75, cy: land(PIANO.x, PIANO.z + 1.75) + 0.75, rx: 0, rz: 0, bob: 0, look: 0 });
  for (const [x, z, up, r, sp, n] of [[4, 72, 6, 14, 0.3, 34], [-40, 26, 11, 14, 0.32, 36], [20, 6, 7, 16, -0.28, 36], [8, -64, 9, 26, 0.2, 40]]) { const ph = rng() * TAU; for (let i = 0; i < n; i++) add('sprat', { ...near(x, z, up), rx: r, rz: r * 0.7, sp, ph, bob: 0.5, ox: rng.range(-1, 1) * 2.2, oy: rng.range(-1, 1) * 1.5, oz: rng.range(-1, 1) * 3.6 }); }
  for (const f of fish) Object.assign(f, at(f, 0));
  // the lost things: the piano has its octopus, one is on the ship, two on turtles, two in boats, the rest anywhere
  const rest = rng.shuffle(THINGS.filter((k) => k !== 'piano' && k !== 'car' && k !== 'bath' && k !== 'door')), spots = rng.shuffle(SPOTS.map((_, i) => i)), low = spots.filter((i) => ![3, 4].includes(i)), things = [{ k: 'piano', piano: 1 }];
  for (const k of ['car', 'bath', 'door']) things.push({ k, spot: low.shift() });
  things.push({ k: rest.pop(), ride: 0 }, { k: rest.pop(), ride: 1 }, { k: rest.pop(), boat: 1 }, { k: rest.pop(), boat: rng.pick([2, 4]) }, { k: rest.pop(), ship: 1 });
  const free = spots.filter((i) => !things.some((t) => t.spot === i)); while (rest.length) things.push({ k: rest.pop(), spot: free.shift() });
  return {
    me: { x: START.x, y: land(START.x, START.z), z: START.z, vx: 0, vy: 0, vz: 0, face: 0, ground: true, late: 0, early: 0, on: -1, yaw: 0, pitch: 0.04, air: BREATH, wet: false, spent: false, run: false, far: 0 },
    voice: 0, wait: 0, fish, things: things.map((t) => ({ ...t, got: false })), boats: BOATS.map((b) => ({ x: b.x, z: b.z, y: SURF - 0.8, vy: 0, st: 0, t: 0, hear: -1 })),
    ship: { x: SHIP.x, z: SHIP.z, y: SURF - 4.5, vy: 0, st: 0, t: 0, hear: -1 }, whale: { a: 1.9, x: 0, y: RING.y, z: 0, face: 0, vy: 0, st: 0, t: 0, hear: -1, plug: { x: 0, y: 8, z: 0, vy: 0 }, in: false },
    told: {}, tells: 0, found: 0, goal: 0, sea: -1, level: -40, top: 0, swam: 0, seen: {}, tries: 0,
  };
}

/** Where a fish would be if nobody had told it. */
export function at(f, t, o = {}) {
  const a = f.ph + f.sp * t, s = Math.sign(f.sp) || 1; let x = f.cx + cos(a) * f.rx, z = f.cz + sin(a) * f.rz, y = f.cy + sin(t * 0.9 + f.ph * 3 + f.ox) * f.bob, face = f.look ?? atan2(-sin(a) * f.rx * s, -cos(a) * f.rz * s);
  if (f.rx && f.kind !== 'crab' && f.kind !== 'jelly') { const c = cos(face), q = sin(face), w = sin(t * 1.3 + f.oz * 2) * 0.3; x += (f.ox + w) * c + f.oz * q; z += (f.ox + w) * q - f.oz * c; y += f.oy; }
  if (f.kind === 'crab') y = land(x, z); else y = max(y, land(x, z) + 1);
  o.x = x; o.y = y; o.z = z; o.face = face; return o;
}
const box = (o, hx, hz, turn, base, top, more) => ({ x: o.x, z: o.z, hx, hz, turn, base, top, ...more }), GONE = { x: 9999, z: 9999, r: 0.01 };
function moving(w) {
  const L = [], s = w.ship, T = SHIP.turn, off = (d) => along(s, d);
  L.push(box(s, SHIP.hx, SHIP.hz, T, s.y, s.y + 8, { vy: s.vy }), box(off(-3), 3.6, 5.4, T, s.y + 8, s.y + 11.4, { vy: s.vy }), box(off(-4.2), 2.6, 2.6, T, s.y + 11.4, s.y + 14.2, { vy: s.vy }), { ...off(4.6), r: 1.5, base: s.y + 8, top: s.y + 16.5, vy: s.vy });
  w.boats.forEach((b, i) => L.push(box(b, 0.95, 2.2, BOATS[i].turn, b.y, b.y + 0.75, { vy: b.vy })));
  const h = w.whale; L.push(h.st === 3 ? box({ x: h.x, z: h.z }, 3.4, 12, -h.face, h.y - 4, h.y + 2.6) : GONE);
  for (const f of w.fish) if (f.kind === 'ray' || f.kind === 'turtle') L.push({ x: f.x, z: f.z, r: KINDS[f.kind].r * 0.95, base: f.y - 0.3, top: f.y + (f.kind === 'ray' ? 0.3 : 0.65), vx: f.mx ?? 0, vz: f.mz ?? 0, vy: 0 });
  return L;
}
export const placeOf = (w, t) => {
  if (t.at) return t.at;
  if (t.piano) return { x: PIANO.x, y: land(PIANO.x, PIANO.z), z: PIANO.z }; if (t.ride !== undefined) { const f = w.fish.filter((q) => q.kind === 'turtle')[t.ride]; return { x: f.x, y: f.y + 0.6, z: f.z }; }
  if (t.boat !== undefined) { const b = w.boats[t.boat]; return { x: b.x, y: b.y + 0.7, z: b.z }; } if (t.ship) return along(w.ship, 12.5, 8);
  return SPOTS[t.spot];
};
/** What the player is after now, for the marker and the robots. */
export const goalAt = (w) => (w.goal === 0 ? BELL : w.goal === 1 ? horn(w) : w.goal === 2 ? { x: HOLE.x, y: rim + 1, z: HOLE.z } : null);

export function step(w, { seats, dt, t, say, end, rng }) {
  const me = seats[0], p = w.me, st = me.stick('move'), lk = me.look('look');
  p.yaw += lk.x; p.pitch = clamp(p.pitch - lk.y, -1.45, 1.45);
  const flood = w.sea >= 0, sunk = p.y + 1 < w.level;

  // ---- walking, and swimming for as long as the breath lasts ----
  const go = byCamera(st, p.yaw); p.run = me.down('run') || (me.auto('run') && st.len > 0.92);
  const hold = me.down('swim'), wasWet = p.wet, wasGround = p.ground, solids = moving(w), riders = solids.length; for (const s of SOLIDS) if (abs(s.x - p.x) < (s.hx ?? s.r) + 9 && abs(s.z - p.z) < (s.hz ?? s.r) + 9 || s.hx > 6 || s.hz > 6) solids.push(s);
  if (me.pressed('swim')) { p.spent = false; if (p.air > 0.3 && !p.ground && p.y < SURF && p.y > SURF - 1.4) { p.vy = 9.5; p.hop = 0.35; say('leap'); } }
  p.hop = max(0, (p.hop ?? 0) - dt);
  p.wet = sunk || (hold && !p.spent && p.air > 0 && (p.wet || me.held('swim') > 0.13) && !(p.hop > 0) && p.y < SURF + 0.2);
  if (p.wet) {
    const cp = cos(p.pitch), f = -st.y, sp = p.run ? 11 : 8.6, idle = 1 - min(1, st.len), up = p.y >= SURF - 1 ? 0 : 1.2 + idle * 3;
    let tx = (sin(p.yaw) * cp * f + cos(p.yaw) * st.x * 0.8) * sp, tz = (-cos(p.yaw) * cp * f + sin(p.yaw) * st.x * 0.8) * sp, ty = sin(p.pitch) * f * sp + up;
    for (const v of VENTS) if (hypot(p.x - v.x, p.z - v.z) < 2.4) { ty += 5; if (p.air < BREATH) p.air = min(BREATH, p.air + dt * 3); if (!p.vent) say('bubbles', { x: p.x, z: p.z }); p.vent = 0.5; }
    if (sunk) { const deep = w.level - 1.05 - p.y; ty = clamp(deep * 2.2, -3, w.level > SURF - 0.1 ? 7.5 : 6); }
    const k = min(1, 5.5 * dt); p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; p.vy += (ty - p.vy) * k; if (p.y > SURF - 0.6 && !sunk) { p.vy = min(p.vy, (SURF - 0.3 - p.y) * 5); p.air = min(BREATH, p.air + dt * 6); }
    p.ground = false; p.on = -1; p.late = 0;
    if (!sunk && p.y < SURF - 0.6) p.air -= dt; w.swam += dt;
    if (p.air <= 0) { p.air = 0; p.spent = true; p.wet = false; say('gasp'); }
    walk(p, { x: st.len > 0.05 ? p.vx / sp : 0, z: st.len > 0.05 ? p.vz / sp : 0, jump: false }, land, solids, dt, { ...WALK, speed: sp, air: 0, fall: 0, step: 0.5 });
  } else {
    const r = walk(p, { x: go.x, z: go.z, jump: me.pressed('swim') && p.ground, sprint: p.run }, land, solids, dt, { ...WALK, speed: 6.2, sprint: 1.75, go: 55, stop: 60, air: 0.4, jump: 6.4, fall: 15 });
    p.vy = max(p.vy, -26); if (r.jumped) say('jump'); if (r.landed > 3) say('land', { v: r.landed });
    if (r.landed > 1.5 && hypot(p.x - SPONGE.x, p.z - SPONGE.z) < 5.2 && abs(p.y - SPONGE.y - SPONGE.h) < 0.4) { p.vy = 20; p.ground = false; p.on = -1; p.air = BREATH; p.spent = false; say('boing', { id: -1, kind: 'sponge', big: true }); }
    if (p.ground) { if (p.air < BREATH) { p.air = min(BREATH, p.air + dt * 6); } p.spent = p.spent && hold; const v = hypot(p.vx, p.vz); p.far += v * dt; if (p.far > (p.run ? 2.9 : 2.1)) { p.far = 0; say('step', { run: p.run }); } }
  }
  if (p.on >= riders) p.on = -1; p.vent = max(0, (p.vent ?? 0) - dt); if (p.wet && !wasWet) say('dive'); if (!p.wet && wasWet && !p.spent) say('breathe');
  p.x = clamp(p.x, -118, 118); p.z = clamp(p.z, -142, WALL - 0.5); if (p.ground && !wasGround) p.hop = 0;
  if (hypot(p.x - HOLE.x, p.z - HOLE.z) < HOLE.r - 0.6 && p.y < rim - 6 && !flood) { p.vy = 27; p.ground = false; const a = atan2(p.x - HOLE.x, p.z - HOLE.z); p.vx = sin(a) * 9; p.vz = cos(a) * 9; p.y = rim - 5.9; say('burp'); }

  // ---- telling ----
  w.wait = max(0, w.wait - dt);
  if ((me.pressed('tell') || (me.down('tell') && w.wait === 0 && me.held('tell') > 0.5)) && w.wait < 0.12 && !flood) {
    const v = VOICES[w.voice], ex = p.x, ey = p.y + 1.6, ez = p.z, dx = sin(p.yaw) * cos(p.pitch), dy = sin(p.pitch), dz = -cos(p.yaw) * cos(p.pitch); w.wait = v.wait; w.tells++;
    say('tell', { voice: w.voice, wet: p.wet });
    if (w.voice === 2) { const k = p.ground && dy > -0.3 ? 5 : 14; p.vx -= dx * k; p.vz -= dz * k; if (dy < -0.3) { p.vy = max(p.vy, 0) - dy * 15; p.ground = false; p.on = -1; p.late = 0; } }          // it kicks
    const hears = (o, extra = 0) => { const x = o.x - ex, y = o.y - ey, z = o.z - ez, d = hypot(x, y, z); if (d - extra > v.far) return -1; if (d - extra > 3.5 && (x * dx + y * dy + z * dz) / d < v.wide) return -1; return t + 0.05 + d / 55; };
    let n = 0;
    for (const f of w.fish) if ((f.st === 0 || f.st === 4) && f.hear < 0) { const h = hears(f, KINDS[f.kind].r); if (h > 0) { f.hear = h; n++; } }
    if (w.voice >= 1) { for (const b of w.boats) if (!b.st && b.hear < 0) { const h = hears(b); if (h > 0) { b.hear = h; n++; } } if (!w.ship.st && w.ship.hear < 0) { const h = hears({ x: w.ship.x, y: w.ship.y + 2, z: w.ship.z }, w.voice === 2 ? 30 : 17); if (h > 0) { w.ship.hear = h; n++; } } }
    if (w.voice === 2 && !w.whale.st && w.whale.hear < 0) { const h = hears(w.whale, 12); if (h > 0) { w.whale.hear = t + 0.15; n++; } }
    if (!n) say('nobody');
  }

  // ---- fish ----
  const turtles = w.fish, Q = {}; const hearIt = (f) => { w.told[f.kind] = (w.told[f.kind] ?? 0) + 1; };
  for (const f of turtles) {
    const K = KINDS[f.kind]; f.t += dt; const ox = f.x, oz = f.z;
    if (flood && f.st && f.y < w.level) f.st = 4;
    if (f.hear > 0 && t >= f.hear) { f.hear = -1; hearIt(f); say('oh', { id: f.id, kind: f.kind, x: f.x, y: f.y, z: f.z }); if (K.lie && f.st !== 3) { f.st = 1; f.t = 0; } else f.t = 0; if (f.kind === 'crab') f.up = t + 1.4; }
    if (f.st === 0) { at(f, t, f); if (f.kind === 'puffer') f.puff = max(0, f.puff - dt); }
    else if (f.st === 1) { if (f.kind === 'puffer') f.puff = min(1, f.puff + dt * 3); if (f.t > 0.42) { f.st = 2; f.vy = 0; f.vx = f.vz = 0; f.new = 1; f.t = 0; if (f.kind === 'octopus') f.st = 3; } }
    else if (f.st === 2) {
      f.vy = max(f.vy - (f.kind === 'ray' || f.kind === 'jelly' ? 5 : f.kind === 'puffer' ? 9 : f.kind === 'sword' ? 26 : 17) * dt, f.kind === 'ray' ? -5 : f.kind === 'jelly' ? -4 : -24); f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt;
      const low = floorAt(f.x, f.z, f.y + 0.6) + (f.kind === 'puffer' ? 1.15 : f.kind === 'sword' ? 1.05 : f.kind === 'ray' ? 0.25 : f.kind === 'jelly' ? 0.35 : f.kind === 'turtle' ? 0.55 : K.r * 0.42);
      if (f.y <= low) { const v = -f.vy; f.y = low; if (f.new) { say('plop', { id: f.id, kind: f.kind, x: f.x, y: f.y, z: f.z, v }); f.new = 0; if (f.kind === 'sword') poke(w, f, say, t); } const b = f.kind === 'puffer' ? 0.68 : f.kind === 'sword' || f.kind === 'ray' || f.kind === 'jelly' ? 0 : 0.34;
        if (v * b > 1.6) { f.vy = v * b; f.vx = f.vx * 0.8 + rng.range(-1, 1) * 1.2; f.vz = f.vz * 0.8 + rng.range(-1, 1) * 1.2; } else { f.st = 3; f.t = 0; f.vx = f.vz = f.vy = 0; } }
    } else if (f.st === 3) { if (f.t > K.lie + (f.id % 5) * 0.3) { f.st = f.kind === 'octopus' ? 0 : 4; f.t = 0; if (hypot(f.x - p.x, f.z - p.z) < 14) say('forget', { id: f.id, kind: f.kind }); } }
    else { const q = at(f, t, Q), d = hypot(q.x - f.x, q.y - f.y, q.z - f.z), v = min(1.6 + f.t * 3, 9) * dt; if (f.kind === 'puffer') f.puff = max(0, f.puff - dt * 0.6); if (d <= v + 0.02) f.st = 0; else { f.x += ((q.x - f.x) / d) * v; f.y += ((q.y - f.y) / d) * v; f.z += ((q.z - f.z) / d) * v; f.face += clamp(atan2(sin(q.face - f.face), cos(q.face - f.face)), -2 * dt, 2 * dt); } }
    if (f.kind === 'ray' || f.kind === 'turtle') { f.mx = (f.x - ox) / dt; f.mz = (f.z - oz) / dt; }
    // springy ones
    if (f.kind === 'jelly' && !p.wet && p.vy < -0.5 && hypot(f.x - p.x, f.z - p.z) < 1.9 && p.y < f.y + 1.3 && p.y > f.y - 0.6) { p.vy = f.st ? 21 : 16; p.y = f.y + 1.3; p.ground = false; p.air = BREATH; p.spent = false; f.squash = t; say('boing', { id: f.id, kind: 'jelly', big: f.st > 0 }); }
    if (f.kind === 'puffer' && f.puff > 0.8 && !p.wet) { const dx = p.x - f.x, dz = p.z - f.z, d = hypot(dx, dz);
      if (d < 1.75 && p.y > f.y - 0.2 && p.y < f.y + 1.5 && p.vy < -0.5) { p.vy = 18; p.y = f.y + 1.5; p.ground = false; p.air = BREATH; p.spent = false; f.squash = t; f.t = 0; say('boing', { id: f.id, kind: 'puffer', big: true }); }
      else if (d < 1.75 && abs(p.y - f.y + 1.1) < 1.3 && (f.kick ?? 0) < t) { const v = max(5, hypot(p.vx, p.vz) * 1.35); f.vx = (-dx / d) * v; f.vz = (-dz / d) * v; f.vy = 6.5; f.st = 2; f.t = 0; f.kick = t + 0.25; say('kick', { id: f.id, kind: 'puffer' }); } }
  }

  // ---- boats and the ship ----
  const drop = (b, kind, i, low, g) => {
    if (b.hear > 0 && t >= b.hear) { b.hear = -1; b.st = 1; b.t = 0; w.told[kind] = (w.told[kind] ?? 0) + 1; say(kind === 'ship' ? 'shipoh' : 'boatoh', { i, kind, x: b.x, y: b.y, z: b.z }); }
    b.t += b.st ? dt : 0; if (b.st === 1 && b.t > (kind === 'ship' ? 1.1 : 0.5)) b.st = 2;
    if (b.st === 2) { b.vy = max(b.vy - g * dt, -22); b.y += b.vy * dt; if (b.y <= low) { b.y = low; b.vy = 0; b.st = 3; b.t = 0; return true; } } if (flood && b.st === 3) { const up = SURF - (kind === 'ship' ? 4.5 : 0.8), to = w.level - (kind === 'ship' ? 4.5 : 0.8); b.y = max(b.y, min(up, to)); } return false;
  };
  w.boats.forEach((b, i) => { if (drop(b, 'boat', i, land(b.x, b.z) - 0.05, 17)) { say('boatland', { i, kind: 'boat', x: b.x, y: b.y, z: b.z }); toss(w, b, 9, 6); } });
  if (w.ship.st === 2 && p.y < w.ship.y && w.ship.y - p.y < 22) { const c = cos(SHIP.turn), q = sin(SHIP.turn), dx = p.x - w.ship.x, dz = p.z - w.ship.z, lx = dx * c - dz * q, lz = dx * q + dz * c; if (abs(lx) < SHIP.hx + 2 && abs(lz) < SHIP.hz + 1) { const o = lx < 0 ? -13 : 13; p.vx = c * o; p.vz = -q * o; } }          // the wind of it blows you out from under
  if (drop(w.ship, 'ship', 0, land(w.ship.x, w.ship.z) - 1.3, 10)) { say('shipland', { kind: 'ship', x: w.ship.x, y: w.ship.y, z: w.ship.z }); toss(w, w.ship, 40, 11); for (const f of w.fish) if (f.st === 0 && hypot(f.x - w.ship.x, f.z - w.ship.z) < 45) f.hear = t + 0.3 + hypot(f.x - w.ship.x, f.z - w.ship.z) / 50; }

  // ---- the whale, its chain and the plug ----
  const h = w.whale, g = h.plug; h.t += dt; const onRing = (a) => ({ x: RING.x + sin(a) * RING.r, z: RING.z - cos(a) * RING.r }), fair = land(h.x, h.z) + 3.4;
  if (h.st === 0) { h.a += (8.4 / RING.r) * dt; const q = onRing(h.a), k = onRing(h.a - 0.5); h.x = q.x; h.z = q.z; h.y += (RING.y + sin(t * 0.5) * 1.2 - h.y) * min(1, dt); h.face = atan2(cos(h.a), -sin(h.a)); g.x = k.x; g.z = k.z; g.y += (max(h.y - 14.5, land(k.x, k.z) + 3) - g.y) * min(1, dt * 3); }
  if (h.hear > 0 && t >= h.hear) { h.hear = -1; h.st = 1; h.t = 0; w.told.whale = (w.told.whale ?? 0) + 1; w.tries++; h.in = hypot(g.x - HOLE.x, g.z - HOLE.z) < 10.5; say('whaleoh', { kind: 'whale', in: h.in }); }
  if (h.st === 1 && h.t > 0.9) { h.st = 2; h.t = 0; h.vy = 0; g.vy = 0; }
  if (h.st >= 2 && h.st < 4 && !flood) {
    const low = h.in ? rim + 0.2 : land(g.x, g.z) + 0.8; if (h.in) { const k = min(1, dt * 7); g.x += (HOLE.x - g.x) * k; g.z += (HOLE.z - g.z) * k; }
    if (g.y > low) { g.vy -= 14 * dt; g.y = max(low, g.y + g.vy * dt); if (g.y === low) { say(h.in ? 'plugin' : 'plugmiss', { x: g.x, z: g.z }); toss(w, g, 14, 7); } }
  }
  if (h.st === 2) { h.vy = max(h.vy - 7 * dt, -14); h.y += h.vy * dt; if (h.y <= fair) { h.y = fair; h.st = 3; h.t = 0; say('whaleland', { kind: 'whale', in: h.in, x: h.x, z: h.z }); toss(w, h, 34, 10); if (h.in) { w.sea = 0; w.goal = 3; } } }
  if (h.st === 3 && !h.in && h.t > KINDS.whale.lie) { h.st = 4; h.t = 0; say('whaleup'); } if (h.st === 4) { h.y += (RING.y - h.y) * min(1, dt * 0.9); g.y += (max(h.y - 14.5, land(g.x, g.z) + 1.5) - g.y) * min(1, dt * 2); if (h.t > 3.2) h.st = 0; }

  // ---- finding ----
  const eye = { x: p.x, y: p.y + 0.8, z: p.z }, close = (q, r) => hypot(q.x - eye.x, q.z - eye.z) < r && abs(q.y + 0.4 - eye.y) < r;
  if (w.voice < 1 && w.goal === 0 && close({ ...BELL, y: BELL.y - 0.5 }, 2.6)) { w.voice = 1; w.goal = 1; say('voice', { voice: 1 }); }
  if (w.voice < 2 && w.goal <= 1 && close(horn(w), 2.8)) { w.voice = 2; w.goal = 2; say('voice', { voice: 2 }); }
  for (const q of w.things) if (!q.got && close(placeOf(w, q), 2.4 + (q.piano || ['car', 'bath', 'door'].includes(q.k) ? 0.9 : 0))) { q.got = true; w.found++; say('found', { thing: q.k, n: w.found }); if (w.found === THINGS.length) say('all'); }

  // ---- the sea comes back ----
  if (flood) {
    w.sea += dt; const k = (w.sea - 2.6) / 15; if (k >= 0 && w.level < -30) { w.level = rim - 1; say('flood'); }
    if (k >= 0) w.level = max(w.level, rim - 1 + (SURF - rim + 1) * clamp(k) ** 0.8);
    if (w.sea > 3 && h.st === 3) { h.y = max(h.y, w.level - 3); if (h.y > RING.y - 6) { h.st = 5; h.t = 0; } } if (h.st === 5) h.y += (SURF - 14 - h.y) * min(1, dt * 0.5);
    if (k >= 1 && p.y > SURF - 2.5) { w.top += dt; if (w.top > 1.2 && !w.breach) { w.breach = t; const a = atan2(-p.x, -(p.z + 10)); w.breachAt = { x: p.x + sin(p.yaw) * 44, z: p.z - cos(p.yaw) * 44, face: p.yaw + PI / 2 }; say('breach'); } }
    if (w.top > 8 || w.sea > 34) end({ won: true, score: w.found, found: w.found, of: THINGS.length, things: w.things.filter((q) => q.got).map((q) => q.k), told: Object.values(w.told).reduce((a, b) => a + b, 0), sorts: Object.keys(w.told).length, tries: w.tries, seconds: t });
  }
}
/** Something heavy comes down: whoever stands near is thrown up and away. */
function toss(w, o, far, v) { const p = w.me, dx = p.x - o.x, dz = p.z - o.z, d = hypot(dx, dz) || 1; if (d > far || p.y > land(p.x, p.z) + 3) return; const k = 1 - d / far; p.vy = max(p.vy, 3 + v * k); p.vx += (dx / d) * v * k; p.vz += (dz / d) * v * k; p.ground = false; p.on = -1; }
/** A swordfish comes down on a puffer. */
function poke(w, f, say, t) { for (const q of w.fish) if (q.kind === 'puffer' && q.puff > 0.5 && hypot(q.x - f.x, q.z - f.z) < 3) { say('bang', { kind: 'puffer', x: q.x, y: q.y, z: q.z }); q.puff = 0; q.st = 4; q.t = 0; toss(w, q, 16, 14); for (const o of w.fish) if (o !== f && o !== q && o.st === 0 && hypot(o.x - q.x, o.y - q.y, o.z - q.z) < 24) o.hear = t + hypot(o.x - q.x, o.z - q.z) / 40; } }
export { SURF, HOLE, floor };

// ---- a player made of code: goes to what it's after, swims when that's higher or something stands in the way ----
const toward = (w, g, m, dt = 1 / 60) => { const p = w.me, dx = g.x - p.x, dz = g.z - p.z, dy = g.y - p.y - 0.6, flat = hypot(dx, dz), yaw = atan2(dx, -dz), e = atan2(sin(yaw - p.yaw), cos(yaw - p.yaw)), pit = clamp(atan2(dy, max(flat, 0.6)), -1.2, 1.2); return { flat, dy, e, look: [clamp(e * 0.16, -0.09, 0.09), clamp((p.pitch - pit) * 0.12, -0.06, 0.06)] }; };
const able = (w, me, { t, memory: m }) => {
  const p = w.me; if (w.goal >= 3) return { look: [0.004, p.pitch * 0.02] };
  if (m.x === undefined || t > m.t + 0.8) { m.stuck = m.x !== undefined && hypot(p.x - m.x, p.y - m.y, p.z - m.z) < 1.2 ? t + 1.6 : m.stuck ?? 0; m.x = p.x; m.y = p.y; m.z = p.z; m.t = t; }
  let g = goalAt(w), tell = 0, stop = 1.2;
  if (w.goal === 0 && t < 5) { m.stuck = 0; g = { x: 0.6, y: p.y + 0.4, z: 90.5 }; stop = 4; tell = t > 1.4 && Math.floor(t * 1.6) % 2; }
  if (w.goal === 1 && !w.ship.st) { g = { x: w.ship.x - 12, y: 20, z: w.ship.z + 6 }; if (hypot(p.x - w.ship.x, p.y - w.ship.y - 2, p.z - w.ship.z) < 27) tell = Math.floor(t * 3) % 2; }
  if (w.goal === 1 && w.ship.st && w.ship.st < 3) g = { x: w.ship.x - 24, y: p.y, z: w.ship.z + 14 };
  if (w.goal === 2) { g = { x: 0, y: rim + 1, z: HOLE.z + 24 }; const h = w.whale; if (hypot(p.x - g.x, p.z - g.z) < 6) { const q = toward(w, { x: h.x, y: h.y, z: h.z }, m), near = hypot(h.plug.x - HOLE.x, h.plug.z - HOLE.z); return { look: q.look, tell: !h.st && near < 6 && abs(q.e) < 0.7 ? 1 : 0 }; } }
  const q = toward(w, g, m), high = q.dy > 0.4 && q.flat < 13 + q.dy, over = m.stuck > t;
  if (p.ground && p.air < BREATH - 0.1) m.rest = 1; else if (p.air >= BREATH - 0.1 || !p.ground) m.rest = 0;
  const swim = (high || over || (!p.ground && p.wet && q.flat > 3 && q.dy > -4)) && !p.spent && !m.rest ? 1 : 0;
  return { look: over ? [q.look[0], (p.pitch - 0.9) * 0.1] : q.look, move: [0, abs(q.e) < 0.7 && q.flat > stop ? -1 : high && swim ? -0.7 : 0], swim, run: q.flat > 14 ? 1 : 0, tell };
};
export const bots = { able, idle: () => ({}) };
