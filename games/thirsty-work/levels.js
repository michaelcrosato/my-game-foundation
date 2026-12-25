// The places, the plants and the hot things: plain numbers. x to the right, y toward the player, 28 by 17.
export const W = 28, H = 17, CELL = 0.5, GW = W / CELL, GH = H / CELL;

// kinds of plant. Each list is by size: small, big, huge
export const PLANTS = {
  berry: { say: 'Berry bush', does: 'Quick little shots', cost: 5, reach: [4.4, 5.2, 6], every: [0.5, 0.36, 0.25], hurt: [4, 5, 6], drain: 0.9 },
  melon: { say: 'Melon', does: 'Slow, and hits a crowd', cost: 7, reach: [5.4, 6.3, 7.2], every: [2.3, 1.9, 1.5], hurt: [13, 20, 30], splash: [1.3, 1.6, 2], drain: 4.4 },
  slap: { say: 'Slap leaf', does: 'Bats them back', cost: 6, reach: [1.9, 2.25, 2.7], every: [2.2, 1.8, 1.4], hurt: [5, 8, 12], power: [5.5, 7.5, 9.5], drain: 4 },
  fountain: { say: 'Fountain tree', does: 'Waters its neighbours', cost: 9, reach: [2.6, 3.1, 3.7], every: [0.5, 0.5, 0.5], hurt: [1.5, 2.4, 3.6], gives: [1.6, 2.4, 3.4], drain: 0.7 },
};
export const ORDER = ['berry', 'melon', 'slap', 'fountain'];

export const HOT = {
  coal: { say: 'Coal', hp: 24, speed: 1.25, r: 0.42, seeds: 0.45, cost: 1, mass: 1 },
  spark: { say: 'Spark', hp: 9, speed: 2.35, r: 0.3, seeds: 0.2, cost: 1, mass: 0.6 },
  clinker: { say: 'Clinker', hp: 150, speed: 0.8, r: 0.78, seeds: 3, cost: 4, mass: 4 },
  moth: { say: 'Moth', hp: 16, speed: 1.35, r: 0.4, seeds: 0.45, cost: 1, mass: 0.8, flies: true },
  leech: { say: 'Leech', hp: 40, speed: 1.5, r: 0.45, seeds: 1, cost: 2, mass: 1.2 },
  furnace: { say: 'The Furnace', hp: 2300, speed: 0.42, r: 1.5, seeds: 0, cost: 99, mass: 60 },
};

// a wave is groups of [what, how many, seconds between, seconds before, which trail]
export const LEVELS = [
  {
    id: 'puddle', name: 'The Last Puddle', hour: 'Early morning', tough: 2.6, green: 0.35, seeds: 5, first: 5, pond: [20.6, 9.2, 2.3], start: [6.6, 6.6],
    trails: [[[-1.5, 3.2], [3, 3], [6.8, 3.8], [8.4, 6.4], [7, 9.4], [6.2, 12.4], [8.8, 14.4], [12.4, 13.6], [13.4, 10.4], [12.4, 7], [13.8, 3.8], [17.4, 2.8], [20.8, 3.8], [20.8, 6.6], [20.6, 9.2]]],
    gift: [['berry', 9.6, 5.4, 6]], opens: { berry: 0, melon: 2 },
    waves: [
      [['coal', 6, 1.97, 0]],
      [['coal', 8, 1.31, 0], ['spark', 8, 0.37, 9]],
      [['coal', 11, 0.98, 0], ['spark', 11, 0.33, 7], ['coal', 6, 0.66, 5]],
      [['clinker', 1, 0.82, 0], ['coal', 10, 0.75, 4], ['spark', 16, 0.27, 5], ['coal', 6, 0.6, 3]],
      [['coal', 14, 0.66, 0], ['clinker', 1, 0.82, 3], ['spark', 14, 0.24, 4], ['coal', 12, 0.55, 4], ['clinker', 2, 3, 3], ['spark', 22, 0.2, 5], ['coal', 10, 0.5, 2]],
    ],
  },
  {
    id: 'salt', name: 'The Salt Pan', hour: 'High noon', tough: 2.7, green: 0.55, seeds: 13, first: 14, pond: [14, 11.6, 2.3], start: [14, 8.2],
    trails: [
      [[-1.5, 4], [3, 3.6], [6.6, 4.4], [8, 7], [6, 9.2], [3.4, 11], [4, 13.8], [7.4, 14.8], [10.4, 13.4], [14, 11.6]],
      [[29.5, 2.6], [25.4, 2.6], [21.6, 3.2], [19.4, 5.6], [21.4, 8], [24.6, 9.6], [24.8, 12.8], [21.6, 14.6], [17.8, 13.6], [14, 11.6]],
    ],
    gift: [], opens: { berry: 0, melon: 0, slap: 0, fountain: 2 },
    waves: [
      [['coal', 8, 1.15, 0, 0], ['coal', 8, 1.15, 5, 1]],
      [['spark', 12, 0.33, 0, 0], ['moth', 6, 1.31, 4, 1], ['coal', 9, 0.82, 3, 1]],
      [['clinker', 1, 0.82, 0, 1], ['coal', 11, 0.74, 2, 0], ['spark', 12, 0.29, 5, 1]],
      [['moth', 12, 0.74, 0, 0], ['coal', 12, 0.66, 2, 1], ['clinker', 1, 0.82, 2, 0], ['spark', 15, 0.25, 4, 0]],
      [['coal', 14, 0.57, 0, 0], ['coal', 14, 0.57, 1, 1], ['moth', 12, 0.57, 4, 1], ['clinker', 3, 3.28, 2, 1], ['spark', 21, 0.23, 3, 0]],
      [['clinker', 3, 4.1, 0, 0], ['clinker', 3, 4.1, 2, 1], ['moth', 18, 0.49, 3, 0], ['spark', 21, 0.21, 2, 1], ['coal', 18, 0.49, 2, 0], ['spark', 21, 0.21, 3, 0]],
    ],
  },
  {
    id: 'rocks', name: 'The Red Rocks', hour: 'The storm front', tough: 5.6, green: 0.55, seeds: 20, first: 14, pond: [5.2, 10.2, 2.3], start: [8.6, 8.4],
    trails: [
      [[29.5, 4.4], [25.4, 4], [22, 5], [20.6, 7.6], [22.4, 10.2], [22, 13.2], [18.6, 14.4], [15.6, 12.6], [15.8, 9.2], [14.8, 5.8], [11.6, 4], [7.8, 3.6], [5.2, 5.8], [5.2, 10.2]],
      [[29.5, 14.2], [26, 14.4], [22, 13.2], [18.6, 14.4], [15.6, 12.6], [12.4, 13.8], [9.4, 14.6], [7, 13], [5.2, 10.2]],
    ],
    gift: [], opens: { berry: 0, melon: 0, slap: 0, fountain: 0 },
    waves: [
      [['coal', 12, 0.82, 0, 0], ['leech', 1, 0.82, 6, 0]],
      [['spark', 15, 0.29, 0, 1], ['leech', 3, 2.46, 3, 0], ['coal', 9, 0.74, 3, 0]],
      [['clinker', 3, 4.1, 0, 0], ['moth', 12, 0.66, 2, 1], ['coal', 14, 0.57, 4, 1]],
      [['leech', 6, 1.31, 0, 0], ['spark', 21, 0.23, 3, 1], ['clinker', 3, 3.28, 2, 1], ['moth', 12, 0.49, 3, 0]],
      [['coal', 21, 0.45, 0, 0], ['clinker', 3, 2.46, 2, 1], ['leech', 6, 0.98, 3, 0], ['spark', 27, 0.2, 3, 1], ['moth', 15, 0.41, 2, 1]],
      [['furnace', 1, 1, 0, 0], ['coal', 12, 0.98, 8, 1], ['leech', 5, 1.64, 10, 0], ['spark', 18, 0.25, 10, 1], ['moth', 12, 0.66, 8, 1], ['coal', 15, 0.82, 8, 1]],
    ],
  },
];

/** Past the last wave, for ever: a mix that grows. */
export function moreWaves(i, L, rng) {
  const k = i - L.waves.length + 1, out = [], n = L.trails.length, two = L.id !== 'puddle', three = L.id === 'rocks';
  const kinds = ['coal', 'spark', 'clinker', ...(two ? ['moth'] : []), ...(three ? ['leech'] : [])];
  for (let g = 0; g < 4 + Math.min(4, k >> 1); g++) {
    const what = g < kinds.length ? kinds[(g + k) % kinds.length] : rng.pick(kinds), many = { coal: 14, spark: 20, clinker: 3, moth: 12, leech: 4 }[what];
    out.push([what, Math.round(many * (1 + k * 0.16)), { coal: 0.6, spark: 0.26, clinker: 3, moth: 0.6, leech: 1.2 }[what], g ? 3 : 0, rng.int(n)]);
  }
  if (k % 5 === 0) out.push(['furnace', 1, 1, 4, 0]);
  return out;
}

/** A smooth trail through its points, cut into steps of a tenth, with the way it runs at each. */
function smooth(pts) {
  const fine = [], P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    fine.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  fine.push(pts.at(-1));
  const out = []; let need = 0;
  for (let i = 0; i < fine.length - 1; i++) {
    const [ax, ay] = fine[i], [bx, by] = fine[i + 1], len = Math.hypot(bx - ax, by - ay);
    while (need <= len) { const t = need / len; out.push([ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / len, (by - ay) / len]); need += 0.1; }
    need -= len;
  }
  return out;
}
const made = new Map();
/** Everything worked out once from a level: trails, how far each square is from them, where they end. */
export function landOf(level) {
  if (made.has(level)) return made.get(level);
  const L = LEVELS[level], [px, py, pr] = L.pond, trails = L.trails.map((t) => { const s = smooth(t), end = s.findIndex(([x, y]) => Math.hypot(x - px, y - py) < pr - 0.2); return { pts: s, len: s.length / 10, end: end / 10 }; });
  const near = [];
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const x = (gx + 0.5) * CELL, y = (gy + 0.5) * CELL; let d = 99;
    for (const t of trails) for (let i = 0; i < t.pts.length; i += 2) { const q = Math.hypot(t.pts[i][0] - x, t.pts[i][1] - y); if (q < d) d = q; }
    near.push(d);
  }
  const land = { L, trails, near, pond: { x: px, y: py, r: pr } };
  made.set(level, land); return land;
}
/** Where the trail is after d steps along it: [x, y, way x, way y] */
export const along = (trail, d) => trail.pts[Math.max(0, Math.min(trail.pts.length - 1, Math.round(d * 10)))];
