// The mountain as plain numbers: how high the ground is, what stands on it, what happens where.
// Everything is told along the way up: s metres from the pier (z = -s) and u metres to the right of its middle.

export const SEA = 0, TOP = 50, LAKE = { x: 0, z: -458, r: 43, y: 46.5 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function along(list, s) { if (s <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (s <= list[i][0]) { const [a, b] = [list[i - 1], list[i]]; return lerp(a[1], b[1], (s - a[0]) / (b[0] - a[0])); } return list.at(-1)[1]; }

/** The middle of the way. */
export const cx = (s) => 17 * Math.sin(s * 0.021) * ramp(s, 6, 60) * (1 - ramp(s, 340, 384));
export const heading = (s) => Math.atan2(cx(s + 1) - cx(s - 1), 2);
const H = [[-16, 1.6], [0, 1.9], [28, 2.2], [36, 2.8], [43, 3.2], [70, 3.2], [83.4, 4.6], [84, 7.8], [114, 7.8], [122, 8.6], [131.4, 8.8], [132, 14.2], [146, 14.4], [153, 15], [155, 15.4], [183.4, 15.6], [184, 20.6], [200, 21], [214, 22], [246, 22.4], [250, 23], [266, 26.5], [273.4, 27], [274, 34], [280, 34], [296, 38], [298, 38.2], [335.4, 38.6], [336, 44.6], [345, 45], [372, 50], [500, 50]];
const W = [[-16, 5], [-2, 5], [8, 9], [28, 8], [40, 8], [46, 13], [66, 13], [71, 7], [84, 8.5], [90, 12.5], [110, 12.5], [115, 6.5], [132, 8.5], [146, 8], [156, 8], [160, 13.5], [180, 13.5], [185, 9], [200, 9], [214, 9], [220, 14], [241, 14], [247, 7], [274, 8], [280, 8], [296, 8], [301, 14], [324, 14], [329, 7], [345, 6.5], [372, 6.5], [384, 18], [500, 18]];
export const pathH = (s) => along(H, s), pathW = (s) => along(W, s);

/** Streams that cross the way: from, to, how far down the water lies. */
export const GAPS = [{ a: 30, b: 35.2, y: 0.4 }, { a: 146, b: 153, y: 11.6 }, { a: 200, b: 214, y: 20.4 }, { a: 280, b: 296, y: 28 }];
/** Ledges you can't jump: where, and how high the wall reaches. */
export const LEDGES = [{ s: 84, top: 7.8, up: 3.2 }, { s: 132, top: 14.2, up: 5.4 }, { s: 184, top: 20.6, up: 5 }, { s: 274, top: 34, up: 7 }, { s: 336, top: 44.6, up: 6 }];
export const VENTS = [{ s: 127, u: 0, v: 24 }, { s: 168, u: -8, v: 23 }, { s: 229, u: 7, v: 23 }, { s: 268.5, u: 0, v: 26 }, { s: 312, u: -9, v: 23 }, { s: 331, u: 0, v: 25.5 }, { s: 402, u: -12.5, v: 24 }, { s: 402, u: 12.5, v: 24 }];
export const JETS = [253, 258.5, 264].flatMap((s, row) => [-4.8, -1.6, 1.6, 4.8].map((u, i) => ({ s, u, row, i })));
export const jetOn = (j, t) => { const k = (t / 1.5 + j.row * 0.5 + (j.i % 2)) % 2; return k < 0.18 ? -1 : k < 1 ? 1 : 0; };       // -1 it is about to
export const ARENAS = [
  { id: 0, s: 56, r: 12, gate: 70.5, spring: { s: 60, u: 11 }, waves: ['mmmm', 'hmmmh'] },
  { id: 1, s: 100, r: 11.5, gate: 114, spring: { s: 103, u: 10.5 }, waves: ['fmmmf', 'hfmmmfh'] },
  { id: 2, s: 169, r: 12.5, gate: 181.6, spring: { s: 173, u: 11.5 }, waves: ['ssmmmm', 'shmmmfhs'] },
  { id: 3, s: 230, r: 13, gate: 246, spring: { s: 234, u: 12 }, waves: ['cmmmf', 'cfsmmmf'] },
  { id: 4, s: 312, r: 13, gate: 327.5, spring: { s: 316, u: 12 }, waves: ['chhmmhc', 'cfsmmmmsfh'] },
];
/** How far each spring washes: up to the next fight, which has muck of its own. */
export const WASHES = [30, 52, 46, 62, 62];
export const BOSS = { s: 400, x: 0, z: -400, y: TOP, r: 17 };
export const AREAS = [{ name: 'The Harbour', s: 2 }, { name: 'The Steps', s: 118 }, { name: 'The Yellow Gorge', s: 249 }, { name: 'The Bath', s: 378 }];
export const areaAt = (s) => (s < 116 ? 0 : s < 247.5 ? 1 : s < 374 ? 2 : 3);
/** Where you come back to. */
export const SAFE = [2, 27, 38, 78, 88, 118, 135, 156, 181, 188, 197, 217, 249, 267, 277, 299, 329, 340, 346, 379];
/** Small groups on the way, awake when you come near: kinds, where. */
export const LOOSE = [{ s: 24, k: 'mm' }, { s: 41, k: 'm' }, { s: 78, k: 'mhm' }, { s: 121, k: 'mm' }, { s: 140, k: 'fmf' }, { s: 193, k: 'smf' }, { s: 256, k: 'mm' }, { s: 277, k: 'hm' }, { s: 341, k: 'smf' }];
export const BUCKETS = [[6, 3], [7, 3.9], [9, -3.2], [10, 4.4], [13, -4], [15, 1.5], [15.8, 2.4], [22, -5], [44, -6], [50, 9], [52, 10], [61, -10], [75, 4], [92, -9], [96, 10], [107, -8], [120, -4], [136, 5], [143, -5], [162, 9], [174, -10], [190, 6], [198, -6], [222, -10], [239, 9], [250, -5], [275.8, -4], [300, 9], [318, -11], [346, 4]].map(([s, u]) => ({ s, u }));
const DUCK = [[20, 5.6, 3.6], [32.6, -5, 0], [64, -9.6, 5.4], [108, 8.6, 3.4], [139, -6, 3.6], [149.5, 6, 0], [176, 10, 7.4], [207, -7.6, 0], [238, -10, 5.4], [277.4, 5.6, 5.4], [304, 9.6, 7.4], [342, -4.6, 3.6]];

// ---- things that stand there: boxes and posts, as shelf/walker.js wants them ----
export const at = (s, u) => ({ x: cx(s) + u, z: -s });
const post = (s, u, r, top, kind, more = {}) => ({ ...at(s, u), r, top, kind, s, ...more });
export const RAFTS = [{ s: 204, swing: 5, rate: 0.75, off: 0 }, { s: 210, swing: 5, rate: 0.75, off: 2 }].map((r) => ({ x: cx(r.s), z: -r.s, hx: 2.5, hz: 1.9, top: 21.2, vx: 0, kind: 'raft', ...r }));
export const DUCKS = DUCK.map(([s, u, up], id) => { const g = GAPS.find((k) => s > k.a && s < k.b), top = g ? pathH(s) + 0.1 : pathH(s) + up; return { id, ...at(s, u), y: top, s, u, post: true, r: g ? 1.15 : 1 }; });
export const GATES = ARENAS.map((a) => ({ x: cx(a.gate), z: -a.gate, hx: pathW(a.gate) + 3, hz: 2.5, top: 200, kind: 'gate', arena: a.id }));
export const SOLIDS = [
  ...LEDGES.map((l) => ({ x: cx(l.s + 1.3), z: -(l.s + 1.3), hx: pathW(l.s) + 6, hz: 1.7, top: l.top, kind: 'ledge', s: l.s })),
  ...GAPS.flatMap((g) => [{ x: cx(g.a - 0.9), z: -(g.a - 0.9), hx: pathW(g.a) + 3, hz: 0.9, top: pathH(g.a - 1), kind: 'lip', s: g.a }, { x: cx(g.b + 0.9), z: -(g.b + 0.9), hx: pathW(g.b) + 3, hz: 0.9, top: pathH(g.b + 1), kind: 'lip', s: g.b }]),
  post(149.5, 0, 1.6, 14.9, 'stack'), post(283.6, -2.2, 1.7, 35.1, 'stack'), post(288, 1.8, 1.7, 36.4, 'stack'), post(292.4, -1.2, 1.7, 37.6, 'stack'),
  ...DUCKS.map((d) => ({ x: d.x, z: d.z, r: d.r, top: d.y, kind: 'perch', s: d.s, duck: d.id })),
  ...RAFTS,
];
export const setRafts = (t) => { for (const r of RAFTS) { r.x = cx(r.s) + Math.sin(t * r.rate + r.off) * r.swing; r.vx = Math.cos(t * r.rate + r.off) * r.swing * r.rate; } };

// ---- the ground ----
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }
export const hills = (x, y) => noise(x, y) * 0.6 + noise(x * 2.1 + 7, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3) * 0.12;
/** The mountain without the way up it: a cone with a bite out of the top. */
function cone(x, z) {
  const d = Math.hypot(x - LAKE.x, z - LAKE.z), a = Math.atan2(x, z - LAKE.z);
  if (d < 47) return lerp(TOP + 3, 30, ramp(47 - d, 0, 9));
  const rim = (25 + 12 * noise(a * 3 + 9, 1) + 9 * noise(a * 8, 4)) * (1 - ramp(Math.abs(d - 57), 2, d > 57 ? 34 : 14)) * (z < LAKE.z ? 1 : ramp(Math.abs(x), 19, 34));
  if (d < 55) return TOP + 2 + rim;
  if (d < 487) return TOP * (1 - (d - 55) / 432) ** 1.7 + rim + hills(x * 0.03, z * 0.03) * 7 * ramp(d, 60, 110) * (0.35 + 0.65 * ramp(487 - d, 0, 160));
  return Math.max(-9, -(d - 487) * 0.12);
}
export function ground(x, z) {
  const s = -z;
  if (s < -40 || s > 430) return cone(x, z);
  const u = x - cx(s), w = pathW(s), side = Math.abs(u);
  if (side > 190) return cone(x, z);
  let wild = cone(x, z);
  if (s < 382) {
    const gorge = ramp(s, 244, 262) * (1 - ramp(s, 338, 356)), port = 1 - ramp(s, 34, 70), far = 1 - ramp(side, 45, 150);
    if (u > 0) wild += (lerp(11, 20, gorge) + hills(x * 0.09, z * 0.09) * 5) * ramp(u, w + 1 + port * 16, w + 13 + port * 26) * far * (1 - port * 0.6);
    else wild += lerp(-10, 17 + hills(x * 0.09, z * 0.09) * 6, gorge) * ramp(-u, w + 1, w + 12) * far;
    wild = lerp(wild, pathH(s), (1 - ramp(side, w, w + 14 + port * 14)) * (u > 0 ? 1 : gorge));
  }
  const gap = GAPS.find((g) => s > g.a - 0.6 && s < g.b + 0.6);
  let h = pathH(s);
  if (gap) { const cut = ramp(s, gap.a - 0.6, gap.a) * (1 - ramp(s, gap.b, gap.b + 0.6)); h = lerp(h, gap.y - 3, cut); if (u < 30) wild = lerp(wild, Math.min(wild, gap.y - 3), cut * (1 - ramp(u, w + 4, w + 9))); }
  if (s > 418) return lerp(h, wild, ramp(s, 418, 420.5));
  return lerp(h, wild, ramp(side, w, w + (u < 0 ? 2.4 : 5)));
}
/** How high you'd stand here: the ground, or the top of what's on it under height y. */
export function floorAt(x, z, y = 1e9, r = 0.2) {
  let f = ground(x, z);
  for (const o of SOLIDS) { if (o.top <= f || o.top > y + 0.5) continue; if (o.r !== undefined ? Math.hypot(x - o.x, z - o.z) < o.r + r : Math.abs(x - o.x) < o.hx + r && Math.abs(z - o.z) < o.hz + r) f = o.top; }
  return f;
}
