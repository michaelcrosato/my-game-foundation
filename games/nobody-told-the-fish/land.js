// The lie of the land: heights, houses, rocks and where everything is. Plain sums, for the rules and the show alike.
const { sin, cos, exp, hypot, max, min, abs } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

export const SURF = 34;                                    // where the water's top was, and for the fish still is
export const HOLE = { x: 0, z: -78, r: 8.6 }, RING = { x: 0, z: -38, r: 40, y: 23 };          // the whale's round goes right over the plughole
export const CHURCH = { x: -42, z: 14 }, SHIP = { x: 60, z: -16, turn: 0.3, hx: 5, hz: 18.5 }, STOP = { x: -24, z: 25 }, PIANO = { x: 34, z: 14 }, ARCH = { x: 7, z: 36 };
export const START = { x: 0, z: 96 }, WALL = 108;

function rough(x, z) {
  const s = clamp((z + 30) / 135), d = hypot(x - HOLE.x, z - HOLE.z), v = hypot(x + 40, z - 22);
  const calm = (1 - exp(-((d / 24) ** 2))) * (1 - 0.85 * exp(-((v / 24) ** 4))) * (1 - 0.8 * exp(-(((z - 100) / 12) ** 2)));
  const b = sin(x * 0.071 + 1.3) * cos(z * 0.063) * 1.2 + sin(x * 0.031 - z * 0.043) * 1.5 + sin(x * 0.17 + z * 0.11) * 0.3;
  let y = 0.6 + 15.6 * s ** 1.45 + b * calm - 7.5 * exp(-((d / 27) ** 2));
  const out = max(0, abs(x) - 96, -z - 122); y += (out / 9) ** 2;
  return y;
}
// worked out once for each metre: the rules ask for it some thousand times a step
const GX = -180, GZ = -200, GN = 361, grid = new Float32Array(GN * GN); for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) grid[j * GN + i] = rough(GX + i, GZ + j);
export function land(x, z) {
  const hx = x - HOLE.x, hz = z - HOLE.z; if (hx * hx + hz * hz < HOLE.r * HOLE.r) return DROP;
  const u = clamp(x - GX, 0, GN - 1.001), v = clamp(z - GZ, 0, GN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i;
  return (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + GN] * (1 - a) + grid[k + GN + 1] * a) * b;
}
const DROP = rough(HOLE.x + HOLE.r, HOLE.z) - 16;
export const rim = rough(HOLE.x + HOLE.r + 0.5, HOLE.z);

// ---- the drowned village ----
export const HOUSES = [
  { x: -56, z: 30, hx: 3.4, hz: 4.2, h: 5.2, turn: 0.25, c: 0 }, { x: -30, z: 36, hx: 3.2, hz: 3.8, h: 6.4, turn: -0.35, c: 1 }, { x: -58, z: 14, hx: 3, hz: 3.6, h: 4.6, turn: 1.2, c: 2 },
  { x: -26, z: 10, hx: 3.6, hz: 3, h: 5.6, turn: 0.15, c: 3 }, { x: -46, z: 42, hx: 4, hz: 3.2, h: 5.8, turn: 0.1, c: 1 }, { x: -62, z: 46, hx: 3, hz: 3, h: 4.6, turn: 0.7, c: 3 },
].map((h) => ({ ...h, y: land(h.x, h.z) - 0.4 }));
export const churchY = land(CHURCH.x, CHURCH.z) - 0.3, BELL = { x: CHURCH.x, y: churchY + 14.3, z: CHURCH.z };
export const LAMPS = [[-36, 26], [-49, 26], [-37, 5], [-18, 28], [-52, 38]].map(([x, z]) => ({ x, z, y: land(x, z) }));

// ---- rocks: { x, z, r, h } ----
const R = [[-22, 72, 3.4, 4], [27, 78, 4.2, 5], [38, 62, 3, 3.4], [-40, 62, 5, 7], [14, 58, 2, 2], [-8, 52, 1.8, 1.7], [-72, 4, 6, 9], [-68, -30, 7, 11], [-30, -18, 3, 3.6], [-44, -44, 4.5, 6], [26, -34, 2.8, 3], [34, -62, 5, 7], [-30, -84, 4, 5], [24, -98, 5.5, 8], [-14, -112, 6, 7], [84, 20, 6, 9], [82, -48, 7, 10], [70, 44, 4, 5], [-78, 66, 7, 10], [66, 84, 6, 8], [-10, 4, 2.2, 2.4], [14, 8, 1.7, 1.6], [-84, -70, 8, 12], [60, -96, 7, 10]];
export const ROCKS = R.map(([x, z, r, h], i) => ({ x, z, r, h, y: land(x, z) - 0.6, turn: i * 1.7 }));
export const VENTS = [[-9, 70], [24, 40], [-33, 18], [47, 0], [70, -32], [-28, -32], [18, -62], [-60, -4]].map(([x, z]) => ({ x, z, y: land(x, z) }));

// ---- whose bath this is ----
export const SOAP = { x: -19, z: -54, hx: 4.6, hz: 2.9, h: 3.1, turn: 0.5 }, SPONGE = { x: 25, z: -51, hx: 4.4, hz: 3.2, h: 3.4, turn: -0.35 }, TAP = { x: 4, z: -134, top: 44 };
for (const o of [SOAP, SPONGE]) o.y = land(o.x, o.z) - 0.5;

// ---- what stands in the way ----
const S = [];
S.push({ x: 0, z: WALL + 6, hx: 130, hz: 6 });
for (const h of HOUSES) { S.push({ x: h.x, z: h.z, hx: h.hx, hz: h.hz, turn: h.turn, top: h.y + h.h }); S.push({ x: h.x, z: h.z, hx: h.hx * 0.45, hz: h.hz, turn: h.turn, top: h.y + h.h + h.hx * 0.62 }); }
{ const { x, z } = CHURCH, y = churchY; S.push({ x, z, hx: 2.7, hz: 2.7, top: y + 12.6 });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.push({ x: x + a * 2.35, z: z + b * 2.35, hx: 0.35, hz: 0.35, base: y + 12.4, top: y + 16.4 });
  S.push({ x, z, hx: 2.9, hz: 2.9, base: y + 16.4, top: y + 17.2 }, { x, z, hx: 1.3, hz: 1.3, base: y + 17, top: y + 21 });
  S.push({ x, z: z + 11, hx: 4, hz: 8.4, top: y + 6 }, { x, z: z + 11, hx: 1.8, hz: 8.4, top: y + 8.6 }); }
for (const l of LAMPS) S.push({ x: l.x, z: l.z, r: 0.14 });
for (const r of ROCKS) { S.push({ x: r.x, z: r.z, r: r.r * 0.86, top: r.y + r.h * 0.62 }); S.push({ x: r.x, z: r.z, r: r.r * 0.55, top: r.y + r.h * 0.93 }); }
const ay = land(ARCH.x, ARCH.z); S.push({ x: ARCH.x - 6.2, z: ARCH.z, r: 1.7, top: ay + 8 }, { x: ARCH.x + 6.2, z: ARCH.z, r: 1.7, top: ay + 8 }, { x: ARCH.x, z: ARCH.z, hx: 4.6, hz: 1.4, base: ay + 7.2, top: ay + 9.8 });
S.push({ x: STOP.x, z: STOP.z + 1.1, hx: 2.3, hz: 0.12, top: land(STOP.x, STOP.z) + 2.7 }, { x: PIANO.x, z: PIANO.z, hx: 1.1, hz: 0.55, top: land(PIANO.x, PIANO.z) + 1.5 });
for (const o of [SOAP, SPONGE]) S.push({ x: o.x, z: o.z, hx: o.hx, hz: o.hz, turn: o.turn, top: o.y + o.h });
S.push({ x: TAP.x, z: TAP.z, r: 3.6 });
export const SOLIDS = S;
/** What's under a falling thing: the ground, or a roof. */
export function floorAt(x, z, y) { let f = land(x, z); for (const s of S) { if (s.top === undefined || s.top > y + 0.5 || s.top < f) continue; if (s.r !== undefined ? hypot(x - s.x, z - s.z) < s.r : abs((x - s.x) * cos(s.turn ?? 0) - (z - s.z) * sin(s.turn ?? 0)) < s.hx && abs((x - s.x) * sin(s.turn ?? 0) + (z - s.z) * cos(s.turn ?? 0)) < s.hz) f = s.top; } return f; }

// ---- places where a lost thing may lie, and what they are ----
const on = (x, z, up = 0) => ({ x, y: floorAt(x, z, 99) + up, z });
export const SPOTS = [on(-24, 82), on(33, 71), on(-9, 47), on(ARCH.x, ARCH.z), on(-56, 30), on(-71, 5), on(-66, 22), on(20, 22), on(45, 28), on(-6, -14), on(31, -40), on(-46, -36), on(-26, -86), on(12, -96), on(74, 6), on(-38, 74), on(56, 58), on(SOAP.x, SOAP.z), on(-46, 27), on(80, -20)];
