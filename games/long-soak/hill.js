// The hill: a hundred six-sided places in terraces, the spring near the top at the back, everything lower towards us. Pure sums, used by the rules and the show.
export const STEP = 0.42, ROW = 0.87, SIDE = 0.577, DEEP = 0.16, WATER = 0.09, FLOOR = 0.46;      // height of a terrace, between rows, a side of a cell, untouched snow on it, water under the rim
export const WAYS = [[1, 0], [0.5, ROW], [-0.5, ROW], [-1, 0], [-0.5, -ROW], [0.5, -ROW]];
const A = 5.75, B = 5.0, ROWS = 11;

/** Every place of the lattice within a box, hill or not: { x, z, on }. The show's ground needs those round the hill too. */
export function lattice(wide = 9, back = -7, front = 9) {
  const out = [];
  for (let r = Math.ceil(back / ROW); r <= front / ROW; r++) for (let c = -wide; c <= wide; c++) { const x = c + (r & 1 ? 0.5 : 0), z = r * ROW; if (Math.abs(x) <= wide) out.push({ x, z, on: r >= -(ROWS >> 1) && r <= ROWS >> 1 && (x / A) ** 2 + (z / B) ** 2 <= 1 }); }
  return out;
}

export function makeHill(rng) {
  const cells = lattice().filter((c) => c.on).map(({ x, z }) => ({ x, z })), sx = 0, sz = -4 * ROW;
  const wave = [0, 1, 2, 3].map(() => [rng.range(0.35, 0.95), rng.range(0.35, 0.95), rng() * 6.3]);
  for (const c of cells) { const bump = wave.reduce((a, [p, q, o]) => a + Math.sin(c.x * p + c.z * q + o) + Math.sin(c.x * q - c.z * p + o * 2), 0) * 0.13; c.d = Math.hypot((c.x - sx) * 0.82, c.z - sz); c.level = Math.max(1, Math.min(7, 7 - Math.floor(c.d * 0.76 + bump * 0.9))); }
  cells.sort((a, b) => a.d - b.d); cells.forEach((c, i) => { c.i = i; });
  for (const c of cells) c.n = cells.filter((o) => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 1.1).map((o) => o.i);
  // water has to be able to get everywhere: nobody stands higher than the highest neighbour nearer the spring, and no step is taller than two
  for (const c of cells) { if (!c.i) { c.level = 7; continue; } const up = Math.max(...c.n.filter((j) => j < c.i).map((j) => cells[j].level)); c.level = Math.min(c.level, up); c.level = Math.max(c.level, up - 2); }
  return cells.map(({ x, z, level, n }) => ({ x: +x.toFixed(3), z: +z.toFixed(3), level, n }));
}
