// The four places: the shape of the ground, what stands on it, where the bells hang. Plain numbers, the same every time.
// x is east, z is south, y is up. Facing 0 looks along -z, out to where the sea has gone.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const dice = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function lumps(x, y) {                                 // smooth noise, 0 to 1
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(dice(xi, yi), dice(xi + 1, yi), a), mix(dice(xi, yi + 1), dice(xi + 1, yi + 1), a), b);
}
const rough = (x, y) => lumps(x, y) * 0.6 + lumps(x * 2.1 + 9, y * 2.1) * 0.28 + lumps(x * 4.3, y * 4.3 + 5) * 0.12;

/** Where the land ends on every side: sea out to the north, dunes to the south. */
function rim(x, z, y) {
  y = mix(y, -9 - rough(x * 0.01, z * 0.01) * 4, smooth(-360, -520, z));
  y += smooth(390, 640, z) * (14 + 22 * rough(x * 0.006 + 3, z * 0.006));
  y += smooth(430, 760, Math.abs(x)) * (3 + 20 * rough(x * 0.005, z * 0.005 + 7)) * smooth(-420, -120, z);
  return y;
}
const bars = (x, z, k) => Math.sin(x * 0.021 + Math.sin(z * 0.013 + k) * 1.7 + k) * 0.8 + (rough(x * 0.024 + k * 7, z * 0.024) - 0.5) * 3.4;

const GROUND = [
  (x, z) => rim(x, z, bars(x, z, 0) * 0.8 - 0.32),
  (x, z) => rim(x, z, bars(x, z, 2) * 0.7 + (rough(x * 0.05, z * 0.05) ** 2 - 0.2) * 5.5),
  (x, z) => rim(x, z, bars(x, z, 4.4) * 0.95 - 0.12),
  (x, z) => { const mid = Math.sin(z * 0.012) * 26, out = Math.abs(x - mid); return rim(x, z, bars(x, z, 6) * 0.7 - 0.2 + smooth(105, 210, out) * (13 + 10 * rough(x * 0.01, z * 0.01)) * smooth(-230, -60, z) + smooth(225, 330, z) * 9); },
];

// ---- things that stand there. Each adds what is drawn and what can be bumped into ----
const turned = (p, [lx, ly, lz]) => { const cl = Math.cos(p.lean ?? 0), sl = Math.sin(p.lean ?? 0), c = Math.cos(p.turn ?? 0), s = Math.sin(p.turn ?? 0), x = lx * cl - ly * sl, y = lx * sl + ly * cl; return [p.x + x * c + lz * s, p.y + y, p.z - x * s + lz * c]; };

function builder(ground) {
  const P = { ground, props: [], solids: [], bells: [], floats: [], lifts: [] };
  const solid = (a, b, r, own) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; P.solids.push({ a, b, r, m, big: Math.hypot(a[0] - m[0], a[1] - m[1], a[2] - m[2]) + r, own, afloat: !!P.props[own]?.floats }); };
  const add = (p) => { p.y ??= ground(p.x, p.z); P.props.push(p); return P.props.length - 1; };
  const put = (p, a, b, r) => solid(turned(p, a), turned(p, b), r, P.props.indexOf(p));
  const T = {
    P,
    boat(x, z, turn, lean, tone = 0, s = 1) { const p = { kind: 'boat', x, z, turn, lean, tone, s, floats: 1.1 * s }; p.y = ground(x, z) - 0.25 * s; add(p); put(p, [0, 1.5 * s, -3.4 * s], [0, 1.5 * s, 3.4 * s], 1.5 * s); put(p, [0, 2 * s, -0.6 * s], [0, 9.6 * s, -0.6 * s], 0.25 * s); return p; },
    ship(x, z, turn, lean, tone = 0) { const p = { kind: 'ship', x, z, turn, lean, tone, floats: 3.2 }; p.y = ground(x, z) - 0.8; add(p); put(p, [0, 4, -16], [0, 4, 16], 3.9); for (const [mz, h] of [[-12, 27], [1, 33], [13, 25]]) { put(p, [0, 6, mz], [0, h, mz], 0.45); put(p, [-6.5, h * 0.55, mz], [6.5, h * 0.55, mz], 0.35); put(p, [-4.6, h * 0.8, mz], [4.6, h * 0.8, mz], 0.3); } p.top = (mz = 1) => turned(p, [0, 36.5, mz]); return p; },
    /** The bones of a hull, open at both ends: a tunnel to fly down. */
    ribs(x, z, turn, size = 1, count = 11, lean = 0) { size *= 1.22; count -= 1; const p = { kind: 'ribs', x, z, turn, lean, size, count }; p.y = ground(x, z) - 0.6; add(p); for (let i = 0; i < count; i++) { const k = ribAt(i, count, size); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) put(p, [k.pts[j][0] * s, k.pts[j][1], k.z], [k.pts[j + 1][0] * s, k.pts[j + 1][1], k.z], 0.5 * size); if (k.beam) put(p, [-k.pts[2][0], k.pts[2][1], k.z], [k.pts[2][0], k.pts[2][1], k.z], 0.4 * size); } return p; },
    rock(a, b, r, tone = 0) { add({ kind: 'rock', x: a[0], y: 0, z: a[2], a, b, r, tone, seed: P.props.length }); solid(a, b, r * 0.97, P.props.length - 1); },
    stack(x, z, r, h) { T.rock([x, -4, z], [x + r * 0.12, h - r * 0.8, z - r * 0.1], r); },
    arch(x1, z1, x2, z2, r, h) { T.rock([x1, -4, z1], [mix(x1, x2, 0.12), h - r, mix(z1, z2, 0.12)], r); T.rock([x2, -4, z2], [mix(x2, x1, 0.12), h - r, mix(z2, z1, 0.12)], r * 0.92); T.rock([mix(x1, x2, 0.1), h - r * 0.7, mix(z1, z2, 0.1)], [mix(x1, x2, 0.9), h - r * 0.7, mix(z1, z2, 0.9)], r * 0.72); },
    pier(x, z, turn, len, h = 8.5) { const p = { kind: 'pier', x, z, turn, len, h, y: 0 }; add(p); for (const o of [-2.4, 0, 2.4]) put(p, [o, h, -len / 2], [o, h, len / 2], 0.8); for (let k = -len / 2 + 4; k <= len / 2 - 3; k += 13) for (const s of [-2.6, 2.6]) put(p, [s, -3, k], [s, h, k], 0.42); return p; },
    tower(x, z, h, tone = 0) { const p = { kind: 'tower', x, z, h, tone }; add(p); solid([x, p.y - 2, z], [x, p.y + h - 2, z], 2.3, P.props.length - 1); return p; },
    light(x, z, h) { const p = { kind: 'light', x, z, h }; add(p); solid([x, p.y - 2, z], [x, p.y + h * 0.55, z], 4.6, P.props.length - 1); solid([x, p.y + h * 0.5, z], [x, p.y + h - 2, z], 3.4, P.props.length - 1); return p; },
    house(x, z, turn, wide, h, tone, deep = 8) { const p = { kind: 'house', x, z, turn, wide, h, tone, deep }; p.y = Math.min(ground(x - wide / 2, z - deep / 2), ground(x + wide / 2, z + deep / 2), ground(x, z)) - 0.5; add(p); const r = Math.min(wide, deep) * 0.5; put(p, [-(wide / 2 - r), 0, 0], [-(wide / 2 - r), h + 1, 0], r); put(p, [wide / 2 - r, 0, 0], [wide / 2 - r, h + 1, 0], r); return p; },
    posts(x, z, turn, n, gap = 7) { const p = { kind: 'posts', x, z, turn, n, gap, y: 0 }; add(p); for (let i = 0; i < n; i++) { const [wx, , wz] = turned(p, [0, 0, (i - (n - 1) / 2) * gap]), g = ground(wx, wz); solid([wx, g - 1, wz], [wx, g + 4.4, wz], 0.35, P.props.length - 1); } },
    bell(x, z) { P.bells.push({ kind: 'buoy', x, z, y: ground(x, z) + 4.6, g: ground(x, z) }); },
    bellAt([x, y, z], kind = 'top') { P.bells.push({ kind, x, y, z, g: y - 4.6 }); },
    hang([x, y, z], top) { P.bells.push({ kind: 'hang', x, y, z, top }); },
    float(x, y, z) { P.floats.push({ x, y: y ?? ground(x, z) + 1.4, z }); },
    far(x, z, r, h) { P.props.push({ kind: 'rock', x, y: 0, z, a: [x, -6, z], b: [x + r * 0.3, h - r, z], r, tone: 1, seed: P.props.length }); },
    lift(x, z, r = 15, h = 70) { P.lifts.push({ x, z, r, h }); },
  };
  return T;
}
/** One pair of ribs: the points of the right-hand one, from the keel up. The show draws the same curve. */
export function ribAt(i, count, size) {
  const t = i / (count - 1) * 2 - 1, w = (9.6 - 4.2 * t * t) * size, h = (15.5 + 3 * t * t) * size;
  return { z: t * count * 2.7 * size, w, h, beam: i % 4 === 2, pts: [[0, 0], [w * 0.8, h * 0.13], [w, h * 0.55], [w * 0.72, h]] };
}

const BUILD = [
  (T) => {                                                    // The Flats
    T.far(-420, -640, 60, 74); T.far(-520, -600, 44, 50); T.far(390, -760, 70, 96); T.far(300, -820, 40, 48);
    T.bell(0, 150); T.bell(-62, 82);
    const s = T.ship(18, 6, 0.75, 0.3); T.bellAt(s.top());
    T.bell(46, -22); T.bell(62, -128); T.bell(-46, -186); T.bell(-122, 6);
    const w = T.tower(-150, 38, 27); T.bellAt([w.x, w.y + 32.4, w.z]);
    for (const [x, z, t, l, c, k] of [[-22, 172, 0.5, 0.42, 0, 1.1], [27, 128, -0.4, -0.45, 1, 1], [-84, 108, 1.4, 0.4, 2, 1.2], [-38, 58, 2.2, -0.38, 3, 1], [84, 34, -0.9, 0.44, 4, 1.3], [128, -60, 0.3, -0.4, 0, 1.2], [46, -108, 1.2, 0.4, 2, 1.4], [84, -146, 1.05, -0.42, 1, 1.3], [-74, -160, -0.3, 0.45, 3, 1.1], [-20, -214, 0.8, -0.4, 4, 1.3], [-116, -62, 1.9, 0.4, 1, 1.2], [-170, -110, 0.2, -0.36, 0, 1], [-104, 14, 0.6, 0.4, 4, 1.2], [170, 60, 2, -0.4, 3, 1.3], [-190, 120, 1, 0.4, 2, 1.4], [70, 210, 0.2, 0.42, 3, 1.1], [-120, 200, 1.7, -0.4, 1, 1.2], [180, -180, 0.7, 0.4, 0, 1.4]]) T.boat(x, z, t, l, c, k);
    T.posts(60, 90, 0.35, 11); T.posts(-10, -90, 1.25, 13); T.posts(-190, -20, 0.1, 9); T.posts(150, -110, -0.4, 9);
    T.pier(-60, -36, 1.35, 78); T.hang([-58, 4.9, -36], 8); T.bell(158, 66); T.float(-187, null, -46); T.float(18, null, 26); T.float(71, null, -134);
  },
  (T) => {                                                    // The Stacks
    for (const [x, z, r, h] of [[-420, -300, 60, 120], [-470, -120, 70, 96], [-440, 60, 60, 132], [430, -260, 66, 110], [470, -80, 60, 140], [440, 120, 64, 100], [-120, -560, 30, 90], [90, -620, 40, 120], [240, -520, 26, 70], [-260, -480, 34, 84]]) T.far(x, z, r, h);
    T.stack(-46, 128, 13, 46); T.stack(44, 96, 11, 34); T.bell(0, 122);
    T.arch(-24, 26, 24, 14, 8, 33); T.hang([0, 14.5, 20], 26);
    T.stack(98, 4, 16, 60); T.bellAt([99.8, 66, 2.4]); T.lift(76, 32, 15, 74);
    T.bell(140, -62); T.stack(28, -124, 18, 72); T.bellAt([30, 78, -126]); T.lift(56, -100, 16, 86);
    T.arch(-86, -104, -46, -146, 8, 30); T.hang([-66, 13, -125], 23.5);
    T.bell(-146, -72); T.stack(-104, 2, 14, 50); T.bellAt([-102.4, 56, 0.6]); T.lift(-128, -22, 14, 64);
    T.stack(-150, 96, 11, 32); T.bell(-92, 84); T.bell(-8, -48);
    T.stack(150, 104, 13, 44); T.stack(130, -128, 11, 40); T.stack(-168, -128, 12, 38); T.stack(-20, -210, 14, 50); T.stack(96, -214, 12, 36); T.stack(-90, 200, 12, 30); T.stack(96, 190, 10, 26); T.stack(190, -20, 12, 52); T.stack(-206, 10, 13, 46);
    T.arch(60, 60, 92, 88, 5.5, 22);
    for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 60 + i * 6.5, x = Math.sin(a) * r, z = Math.cos(a) * r, k = 2 + dice(i, 3) * 3.2; if (T.P.bells.every((b) => Math.hypot(b.x - x, b.z - z) > 20) && T.P.solids.every((s) => Math.hypot(s.m[0] - x, s.m[2] - z) > s.r + k + 6)) T.stack(x, z, k, 4 + dice(i, 7) * 13); }
    T.float(76, 8, 74); T.float(-66, null, -121); T.float(24, null, -97);
  },
  (T) => {                                                    // The Old Ships
    T.far(-460, -560, 60, 70); T.far(420, -620, 80, 90); T.far(520, -540, 60, 60);
    T.ribs(0, 128, 0, 1, 11); T.bellAt([0, T.P.ground(0, 128) + 6, 122], 'post');
    const a = T.ship(84, 62, 2.5, -0.34, 1); T.bellAt(a.top());
    T.bell(138, -26); T.ribs(72, -96, 0.72, 1.15, 12); T.bellAt([72, T.P.ground(72, -96) + 6.5, -96], 'post');
    T.bell(-6, -178); const c = T.ship(-62, -150, 1.0, 0.3, 2); T.bellAt(c.top());
    T.bell(-150, -104); T.ribs(-104, -10, -0.55, 1.05, 12); T.bellAt([-104, T.P.ground(-104, -10) + 6.2, -10], 'post');
    T.bell(-112, 92); T.bell(-14, 24);
    T.ship(-190, 60, 0.4, 0.4, 0); T.ship(176, 116, 1.9, -0.3, 2); T.ship(160, -170, 0.2, 0.36, 0); T.ribs(-20, -70, 1.5, 0.75, 9); T.ribs(-170, -210, 0.6, 1.2, 11); T.ribs(210, 10, 0.1, 1.1, 10);
    for (const [x, z, t, l, c2, k] of [[34, 150, 0.5, 0.4, 3, 1.2], [-40, 170, 1.8, -0.4, 1, 1.2], [118, 8, 0.8, 0.42, 4, 1.3], [-60, 60, 2.4, 0.4, 0, 1.2], [26, -40, 0.2, -0.4, 2, 1.3], [30, -200, 1.2, 0.4, 3, 1.4], [-130, -150, 0.9, -0.4, 1, 1.2], [-150, 40, 0.1, 0.4, 4, 1.2]]) T.boat(x, z, t, l, c2, k);
    T.posts(-60, 110, 0.9, 11); T.posts(110, -150, 0.2, 13); T.posts(40, 20, 1.2, 9);
    T.lift(58, 84, 13, 50); T.lift(-34, -128, 14, 52);
    T.float(-20, null, -70); T.float(90, null, -120); T.float(-93, null, 8);
  },
  (T) => {                                                    // The Last Harbour. The way is south, home, with the sea behind
    const g = T.P.ground;
    T.bell(0, -205); T.bell(-58, -150); const s = T.ship(46, -112, 0.5, 0.28, 0); T.bellAt(s.top());
    T.bell(96, -52); T.ribs(16, -18, 1.35, 1, 11); T.bellAt([16, g(16, -18) + 6, -18], 'post');
    T.bell(-74, 14); const w = T.tower(-118, 70, 24, 1); T.bellAt([w.x, w.y + 29.4, w.z]);
    T.bell(-34, 92); T.pier(20, 142, 1.571, 190, 9.5); T.hang([40, 5.2, 142], 9);
    T.bell(98, 116); const ch = T.tower(-70, 226, 38, 2); T.bellAt([ch.x, ch.y + 43.4, ch.z]);
    const l = T.light(48, 236, 46); T.bellAt([l.x, l.y + 53.6, l.z], 'lamp');
    for (const [x, z, t, k, c, q] of [[-26, -176, 0.4, 0.42, 1, 1.2], [30, -170, 1.4, -0.4, 3, 1.2], [-84, -96, 0.9, 0.4, 0, 1.3], [-20, -90, 2.2, -0.4, 4, 1.2], [70, -20, 0.2, 0.4, 2, 1.2], [-40, 44, 1.1, -0.4, 3, 1.3], [54, 46, 0.6, 0.42, 0, 1.4], [18, 84, 1.9, 0.4, 1, 1.2], [-70, 118, 0.3, -0.4, 4, 1.2], [70, 176, 1.3, 0.38, 2, 1.3], [-8, 178, 0.8, -0.4, 0, 1.3], [-46, 170, 1.6, 0.4, 3, 1.1]]) T.boat(x, z, t, k, c, q);
    T.posts(80, 84, 0.2, 11); T.posts(-94, -30, -0.3, 11);
    let k = 0;
    for (let z = -40; z < 330; z += 15) for (const side of [-1, 1]) for (const row of [0, 1, 2]) { const mid = Math.sin(z * 0.012) * 26, x = mid + side * (148 + row * 24 + dice(k, 1) * 7), zz = z + dice(k, 2) * 6 + row * 5; k++; if (dice(k, 5) < 0.12) continue; T.house(x, zz, Math.PI / 2 + (dice(k, 4) - 0.5) * 0.3, 9 + dice(k, 6) * 4, 6 + dice(k, 7) * 6, k % 7); }
    for (let x = -132; x < 140; x += 13) for (const row of [0, 1, 2]) { k++; const zz = 268 + row * 21 + dice(k, 2) * 5; if ((Math.abs(x + 70) < 14 || Math.abs(x - 48) < 16) && row === 0) continue; if (dice(k, 5) < 0.1) continue; T.house(x + dice(k, 1) * 4, zz, (dice(k, 4) - 0.5) * 0.3, 9 + dice(k, 6) * 3, 6 + dice(k, 7) * 6, k % 7); }
    T.float(-10, null, -12); T.float(-52, 4, 141); T.float(48, null, 214);
  },
];

export const PLACES = [
  { name: 'The Flats', hour: 'Early morning', par: 45, limit: 200, start: [0, 13, 262, 0], tide: -1.0, rise: 0.13 },
  { name: 'The Stacks', hour: 'High afternoon', par: 80, limit: 240, start: [0, 15, 262, 0], tide: -0.9, rise: 0.13 },
  { name: 'The Old Ships', hour: 'Sunset', par: 75, limit: 240, start: [0, 9, 268, 0], tide: -0.9, rise: 0.12 },
  { name: 'The Last Harbour', hour: 'Night', par: 85, limit: 240, start: [0, 17, -292, Math.PI], tide: -1, rise: 0.08, wave: { from: -430, to: 236, speed: 5.3 } },
];
const made = [];
/** Everything about a place. Built once, never changed. */
export function placeOf(i) {
  if (!made[i]) { const T = builder(GROUND[i]); BUILD[i](T); made[i] = { i, ...PLACES[i], ...T.P }; }
  return made[i];
}
/** How high the sea stands at a spot: the tide, and the wave that comes in from the north. The show's shader has the same sum. */
export function seaAt(sea, x, z) {
  let more = 0; if (sea.rings) for (const q of sea.rings) more = Math.max(more, ringOver(q, x, z));
  if (!sea.on) return sea.tide + more;
  const d = z - sea.z - Math.sin(x * 0.021) * 9;
  const swell = d > 0 ? Math.exp(-((d / 13) ** 2)) : 1;
  const back = d < 0 ? Math.exp(-((d / 34) ** 2)) : 1;
  return sea.tide + more + (d < 0 ? sea.after + (sea.high - sea.after) * back : sea.high * swell);
}
/** The round wave a bell lets go: { x, z, t, to, h } grows to `to` metres and sinks as it goes. Fills in how far it has got and how high it is. */
export function ringGrow(q, dt) { q.t += dt; const k = clamp(q.t / (0.8 + q.to / 62)); q.r = q.to * (1 - (1 - k) ** 2); q.amp = q.h * clamp(q.t * 5) * (1 - k) ** 0.75; return k < 1; }
export const ringOver = (q, x, z) => { if (!q.amp) return 0; const d = Math.hypot(x - q.x, z - q.z) - q.r; return d > 22 ? 0 : q.amp * (d > 0 ? Math.exp(-((d / 7) ** 2)) : 0.3 + 0.7 * Math.exp(-((d / 15) ** 2))); };
