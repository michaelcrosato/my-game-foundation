// The inside of the organ as plain data: where the boards, chests and pipes are, and where the sun lies. The rules walk
// on it and the show builds it, so what you see is what you bump into. Metres. The church is toward +z.

export const ROOM = { x: 6, z0: -5, z1: 5, high: 8.2 };
export const EYE = 1.62;
export const SWELL_UP = 0.4, LOFT = 2.0;
export const DOOR = { x: -5.55, z: 3.8 };

/** Boxes: x, z middle, half sizes, and how they look. `top` missing means too tall to climb. */
const box = (x0, x1, z0, z1, more = {}) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, ...more });
export const SOLIDS = [
  box(-6.6, -5.9, -5, 5), box(5.9, 6.6, -5, 5), box(-6, 6, -5.6, -4.95), box(-6, 6, 4.45, 5.2),        // walls and the front pipes
  box(-5.9, -1.0, 0.95, 2.95), box(1.0, 5.9, 0.95, 2.95),                                            // the Great, two chests
  box(1.2, 5.9, -0.78, -0.62), box(1.18, 1.32, -1.95, -0.62), box(1.18, 1.32, -4.95, -3.3),            // the Swell box
  box(1.3, 5.9, -4.95, -3.85), box(2.3, 5.9, -1.5, -0.7),                                              // its two chests
  box(-5.9, -1.3, -0.78, -0.64), box(-3.5, -1.25, -1.92, -1.76), box(-1.42, -1.25, -4.95, -1.76),      // the stair and the loft's edges
  box(-5.9, -1.25, -4.95, -3.45),                                                                    // the big wooden pipes
  box(-0.95, 0.95, -4.95, -4.05),                                                                    // the bellows at the end of the aisle
];
export function ground(x, z) {
  if (x > 1.12 && z < -0.62) return SWELL_UP;
  if (x < -1.25 && z < -0.6) return z > -1.84 ? Math.min(LOFT, Math.max(0, ((-1.25 - x) / 2.3) * LOFT)) : LOFT;
  return 0;
}
/** Which of the four places to work in this is: front, back, swell, loft, aisle. */
export function roomAt(x, z) {
  if (x > 1.15 && z < -0.62) return 'swell';
  if (x < -1.25 && z < -0.62) return 'loft';
  if (z > 2.95) return 'front';
  if (z > -0.62 && z < 0.95) return 'back';
  return 'aisle';
}

const NOTES = ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export const ROWS = [
  // the Great really is split like this: every other note stands on the other side, so each row plays whole tones
  { id: 'gl', room: 'front', say: 'Great, C side', low: 48, by: 2, n: 12, x0: -5.15, x1: -1.35, z: 2.62, face: 1, base: 0.72 },
  { id: 'gr', room: 'front', say: 'Great, C sharp side', low: 49, by: 2, n: 12, x0: 5.15, x1: 1.35, z: 2.62, face: 1, base: 0.72 },
  { id: 'bl', room: 'back', say: 'Great, C side, behind', low: 60, by: 2, n: 12, x0: -5.15, x1: -1.35, z: 1.25, face: -1, base: 0.92 },
  { id: 'br', room: 'back', say: 'Great, C sharp side, behind', low: 61, by: 2, n: 12, x0: 5.15, x1: 1.35, z: 1.25, face: -1, base: 0.92 },
  { id: 'sb', room: 'swell', say: 'Swell, back row', low: 55, by: 1, n: 12, x0: 5.3, x1: 1.8, z: -4.15, face: 1, base: 1.12 },
  { id: 'sf', room: 'swell', say: 'Swell, by the slats', low: 67, by: 1, n: 10, x0: 5.3, x1: 2.6, z: -1.24, face: -1, base: 1.32 },
  { id: 'pd', room: 'loft', say: 'Pedal, wood', low: 36, by: 2, n: 7, x0: -5.35, x1: -1.85, z: -3.75, face: 1, base: 0.2, wood: true },
];
export const PIPES = ROWS.flatMap((row, r) => Array.from({ length: row.n }, (_, i) => {
  const m = row.low + i * row.by, f = hz(m), wood = !!row.wood;
  const radius = wood ? 0.24 - i * 0.012 : 0.1 * (130.8 / f) ** 0.7, foot = Math.max(0.24, radius * 3.4);
  const long = wood ? 4.75 - i * 0.24 : Math.max(0.15, 170 / f);
  return {
    id: r * 100 + i, row: r, i, room: row.room, x: row.x0 + ((row.x1 - row.x0) * i) / (row.n - 1), z: row.z, face: row.face, base: row.base,
    r: radius, foot, long, collar: wood ? LOFT + 1.36 : row.base + foot + long * 0.97, f, m, wood,
    harm: f < 118 ? 4 : f < 240 ? 2 : 1,                       // a tuner listens to a low pipe against a higher one, or it would shake too slowly to hear
    cool: wood ? 9 : 13 + radius * 130,                        // seconds: a thin little pipe forgets your hand sooner than a fat one
    say: `${NOTES[m % 12]}${Math.floor(m / 12) - 1}`, where: row.say,
  };
}));

export const SKY = { x: 0, z: 0.55, hx: 1.15, hz: 0.95 };           // the hole in the roof
/** The patch of sun on the pipes at time t: it goes across from the C side to the other while the afternoon passes. */
export function sunAt(t, day = 480) {
  const k = Math.min(1, t / (day * 0.9)), cx = -4.7 + 9.5 * k, cz = 1.95, y = 1.5, drop = ROOM.high - y;
  const power = Math.max(0, Math.min(1, (day * 0.93 - t) / 18));
  return { cx, cz, hx: SKY.hx, hz: SKY.hz, y, power, tx: (cx - SKY.x) / drop, tz: (cz - SKY.z) / drop, k };
}
export const inSun = (p, s) => s.power > 0.3 && !p.wood && p.room !== 'swell' && Math.abs(p.x - s.cx - (s.y - 1.4) * 0) < s.hx && Math.abs(p.z - s.cz) < s.hz;
