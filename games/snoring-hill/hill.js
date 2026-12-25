// The bear, as a shape: plain numbers that the rules, the robots and the show all read.
// x runs from tail to head, z towards the front, y up. He lies on his belly with his chin on the ground, face to the front.

const E = (x, y, z, a, b, c) => ({ x, y, z, a, b, c });
export const TRUNK = [
  E(-2, 2.2, -1, 11.5, 6.7, 7.8), E(5.6, 3.0, -1.2, 6.4, 6.2, 6.8), E(-9.4, 2.2, -0.8, 6.4, 6.3, 7.4),
  E(-9.6, 1.2, 5.2, 4.8, 4.2, 3.6), E(-16.0, 3.6, -1.0, 1.6, 1.6, 1.6),
];
export const LIMBS = [                                      // tucked under him when he gets up, so nothing is built on them
  E(-5.4, 0.4, 8.6, 3.0, 1.3, 1.6),
  E(5.0, 0.9, 6.0, 2.4, 2.2, 5.2), E(5.2, 0.5, 11.2, 2.0, 1.3, 2.0),
  E(18.6, 0.8, 3.4, 2.2, 2.0, 5.0), E(19.8, 0.5, 9.0, 1.9, 1.3, 2.0),
];
export const HEAD = { x: 13.2, y: 2.8, z: 5.6, yaw: 0.3, k: 1.2 };
export const SKULL = [                                      // the head's own numbers: z is where the nose points
  E(0, 0.1, 0, 4.4, 3.8, 4.0), E(0, 1.3, -0.5, 3.9, 2.8, 3.3), E(2.4, -1.0, 1.0, 2.3, 2.1, 2.3), E(-2.4, -1.0, 1.0, 2.3, 2.1, 2.3),
  E(0, -1.15, 3.9, 1.95, 1.5, 2.2), E(-3.6, -0.6, -4.7, 4.2, 3.0, 4.2),
];
export const EARS = [E(3.2, 3.75, -0.7, 1.45, 1.6, 0.8), E(-3.2, 3.75, -0.7, 1.45, 1.6, 0.8)];

const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
const ell = (e, x, y, z) => { const p = (x - e.x) / e.a, q = (y - e.y) / e.b, r = (z - e.z) / e.c, k0 = Math.hypot(p, q, r), k1 = Math.hypot(p / e.a, q / e.b, r / e.c); return k1 < 1e-6 ? -Math.min(e.a, e.b, e.c) : (k0 * (k0 - 1)) / k1; };
const blend = (list) => (x, y, z) => { let d = 1e9; for (const e of list) d = smin(d, ell(e, x, y, z), 1.8); return d; };
export const trunkAt = blend(TRUNK), limbsAt = blend(LIMBS);
/** In the head's own numbers. */
export function skullAt(x, y, z) { let d = 1e9; for (const e of SKULL) d = smin(d, ell(e, x, y, z), 1.3); for (const e of EARS) d = smin(d, ell(e, x, y, z), 0.5); return d; }
const cy = Math.cos(HEAD.yaw), sy = Math.sin(HEAD.yaw);
export const toHead = (x, y, z) => { const dx = (x - HEAD.x) / HEAD.k, dz = (z - HEAD.z) / HEAD.k; return [dx * cy - dz * sy, (y - HEAD.y) / HEAD.k, dx * sy + dz * cy]; };
export const fromHead = (x, y, z) => [HEAD.x + (x * cy + z * sy) * HEAD.k, HEAD.y + y * HEAD.k, HEAD.z + (-x * sy + z * cy) * HEAD.k];
export const headAt = (x, y, z) => { const p = toHead(x, y, z); return skullAt(p[0], p[1], p[2]) * HEAD.k; };

// How high he is, seen from straight above: worked out once, then looked up.
const X0 = -21, Z0 = -13, CELL = 0.3, NX = 150, NZ = 100, HIGH = new Float32Array(NX * NZ), WHO = new Uint8Array(NX * NZ);
const drop = (f, x, z) => { let y = 13; for (let i = 0; i < 26; i++) { const d = f(x, y, z); if (d < 0.01) return y; y -= Math.max(0.04, d * 0.85); if (y < -1) return -1; } return y; };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i * CELL, z = Z0 + j * CELL, b = drop(trunkAt, x, z), l = drop(limbsAt, x, z), far = Math.hypot(x - HEAD.x, z - HEAD.z) > 10, h = far ? -1 : drop(headAt, x, z);
  HIGH[j * NX + i] = Math.max(b, h, l); WHO[j * NX + i] = l > Math.max(b, h) + 0.05 ? 2 : h > b ? 1 : 0;
}
/** The top of him over (x, z): -1 where he isn't. */
export function topAt(x, z) {
  const u = (x - X0) / CELL, v = (z - Z0) / CELL, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return -1;
  const f = u - i, g = v - j, k = j * NX + i;
  return (HIGH[k] * (1 - f) + HIGH[k + 1] * f) * (1 - g) + (HIGH[k + NX] * (1 - f) + HIGH[k + NX + 1] * f) * g;
}
const who = (x, z) => { const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL); return i >= 0 && j >= 0 && i < NX && j < NZ ? WHO[j * NX + i] : 0; };
export const onHead = (x, z) => who(x, z) === 1;
/** Which way is up out of the fur there. */
export function upAt(x, z, s = 0.6) { const gx = (topAt(x + s, z) - topAt(x - s, z)) / (2 * s), gz = (topAt(x, z + s) - topAt(x, z - s)) / (2 * s), l = Math.hypot(gx, 1, gz); return { x: -gx / l, y: 1 / l, z: -gz / l }; }

// The snow: a drift heaped over him, lower in front of his face. `level` is how deep it lies on his back.
export function snowAt(x, z, level) {
  const u = (x + 0.5) / 25, v = (z + 1) / 19, r = u * u + v * v, m = Math.exp(-r * r * 1.1), front = 1 - 0.42 * Math.min(1, Math.max(0, (z - 2) / 12)), l = Math.max(level, -1.2);
  return (l > 0 ? l * m * front : l) + 0.32 * Math.sin(x * 0.31 + z * 0.17) * Math.min(1, r) + 0.14 * Math.sin(z * 0.63 - x * 0.22);
}
export const LEVELS = [8.15, 7.3, 6.5, 5.3, 3.9, 1.7, -1.6];
const nose = (x, z) => { const p = toHead(x, 0, z); return p[2] > 1.9 && Math.abs(p[0]) < 4.2; };
const ear = (x, z) => { const p = toHead(x, 0, z); return EARS.some((e) => Math.abs(p[0] - e.x) < 1.35 && Math.abs(p[2] - e.z) < 0.95); };
/** Why nothing can stand there, or null. */
export function badGround(x, z, level) {
  const y = topAt(x, z);
  if (y < 0) return 'Only on the bear';
  if (who(x, z) === 2) return 'Not on his paws';
  if (onHead(x, z) && nose(x, z)) return 'Not on his face';
  if (onHead(x, z) && ear(x, z)) return 'That is his ear';
  if (y < snowAt(x, z, level) + 0.12) return 'Still under the snow';
  if (upAt(x, z).y < 0.7) return 'Too steep';
  return null;
}
/** The whole of the ground that can be built on now, as spots a step apart: for the robots. */
export function groundNow(level, step = 0.9) { const out = []; for (let z = -9; z < 13; z += step) for (let x = -18; x < 19; x += step) if (!badGround(x, z, level)) out.push({ x, z }); return out; }
