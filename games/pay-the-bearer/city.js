// The city, its winds and what a flight does. Pure: the rules, the robots and the preview all ask the same functions.

export const S = 10, LOOP = 10, PART = 40, PARTS = 3;      // squares a side, beats in a timetable, beats in a part of the evening
export const WAYS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
export const SEALS = ['disc', 'moon', 'cross', 'wedge', 'bars', 'ring', 'eye'];
export const FITTINGS = {
  spring: { name: 'A finer spring', what: 'In a calm, one turn is enough' },
  strap: { name: 'A third strap', what: 'Carry 3, and one more waits' },
  hook: { name: 'A long hook', what: 'Fetches and delivers on the way over' },
  wax: { name: 'Better wax', what: 'In a calm, letters lose nothing' },
  collar: { name: 'A name tag', what: 'A fall costs 1 beat, not 6' },
  stamp: { name: 'Dearer stamps', what: 'New letters pay 3 more' },
};
export const at = (x, y) => y * S + x;
export const inside = (x, y) => x >= 0 && y >= 0 && x < S && y < S;
export const has = (w, part) => w.fittings.includes(part);
/** One turn won't lift it, unless the finer spring is in and the air is still. */
export const fewest = (w, beat = w.beat) => (has(w, 'spring') && !windAt(w, beat).some((v) => v) ? 1 : 2);
export const longest = (w) => Math.max(fewest(w), Math.min(5, PART - w.beat));
export const straps = (w) => (has(w, 'strap') ? 3 : 2);
export const windAt = (w, beat, act = w.act) => w.winds[act][((beat % LOOP) + LOOP) % LOOP];
/** Where the kestrel is after `n` more beats: it only ever drifts, so the timetable says. */
export function kestrelAt(w, n) {
  if (!w.kestrel) return null;
  let { x, y } = w.kestrel;
  for (let i = 0; i < n; i++) { const [a, b] = windAt(w, w.beat + i); x += a; y += b; }
  return { x, y };
}

/**
 * One flight, whole: every square it is over at the end of each beat, and how it ends.
 * why: 'roof' | 'street' | 'dome' | 'edge' | 'kestrel'
 */
export function flight(w, way, turns, from = w.bird, beat = w.beat, kestrel = w.kestrel) {
  const [hx, hy] = WAYS[way], path = [{ x: from.x, y: from.y }];
  let { x, y } = from, k = kestrel && { x: kestrel.x, y: kestrel.y }, why = null;
  for (let i = 0; i < turns; i++) {
    const [a, b] = windAt(w, beat + i);
    x += hx + a; y += hy + b;
    if (k) { k.x += a; k.y += b; }
    path.push({ x, y, mx: path[i].x + hx, my: path[i].y + hy });
    if (!inside(x, y)) { why = 'edge'; break; }
    if (w.cells[at(x, y)] === -1) { why = 'dome'; break; }
    if (k && k.x === x && k.y === y) { why = 'kestrel'; break; }
  }
  why ??= w.cells[at(x, y)] > 0 ? 'roof' : 'street';
  return { way, turns, path, why, ok: why === 'roof', x, y, beats: path.length - 1 };
}
/** Everything the bird could do next. */
export function flights(w) {
  const out = [], most = longest(w);
  for (let way = 0; way < 8; way++) for (let k = fewest(w); k <= most; k++) out.push(flight(w, way, k));
  return out;
}

// ---- making a city ----
export function makeCity(rng, most) {
  const cells = new Array(S * S).fill(0), blocks = [];
  const free = (x, y, bw, bh, gap) => {
    for (let j = y - gap; j < y + bh + gap; j++) for (let i = x - gap; i < x + bw + gap; i++) {
      const corner = (j < y || j >= y + bh) && (i < x || i >= x + bw);
      if (!corner && inside(i, j) && cells[at(i, j)]) return false;
    }
    return x >= 0 && y >= 0 && x + bw <= S && y + bh <= S;
  };
  const put = (x, y, bw, bh, kind) => { blocks.push({ x, y, w: bw, h: bh, kind }); for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) cells[at(i, j)] = kind === 'dome' ? -1 : blocks.length; };
  put(rng.int(3) + 3, rng.int(3) + 3, 2, 2, 'loft');
  for (let i = 0; i < 40 && blocks.length < 4 + rng.int(2); i++) { const x = rng.int(S), y = rng.int(S); if (free(x, y, 1, 1, 1)) put(x, y, 1, 1, 'dome'); }
  const sizes = [[2, 2], [3, 2], [2, 3], [1, 3], [3, 1], [2, 1], [1, 2], [1, 1]];
  let roofs = 4;
  for (let i = 0; i < 400 && roofs < most - 2; i++) {
    const [bw, bh] = sizes[Math.min(sizes.length - 1, Math.floor(i / 40) + rng.int(4))], x = rng.int(S), y = rng.int(S);
    if (free(x, y, bw, bh, 1)) { put(x, y, bw, bh, 'house'); roofs += bw * bh; }
  }
  return { cells, blocks };
}
/** Ten beats of wind that end where they began, so what drifts comes back: runs of one wind, with calms between. */
export function makeWinds(rng, act) {
  const [m, n] = rng.pick([[[2, 1], [1, 2], [2, 2]], [[3, 1], [2, 2], [3, 2], [1, 3]], [[2, 2], [2, 1], [1, 2]]][act]);
  const first = act === 0 ? rng.int(4) * 2 : rng.int(8), second = (first + (act === 0 ? rng.pick([2, 6]) : rng.pick([1, 2, 3, 5, 6, 7]))) % 8;
  const a = WAYS[first], b = WAYS[second], back = (v) => [-v[0], -v[1]], runs = [Array(m).fill(a), Array(n).fill(b), Array(m).fill(a).map(back), Array(n).fill(b).map(back)];
  if (act === 2) for (const i of m >= n ? [0, 2] : [1, 3]) runs[i][runs[i].length - 1] = runs[i][0].map((v) => v * 2);
  let calm = LOOP - 2 * (m + n);
  const out = [];
  for (const [i, run] of runs.entries()) { out.push(...run); const c = i === 3 ? calm : Math.min(calm, rng.int(2) + (calm > 3 - i ? 1 : 0)); calm -= c; for (let j = 0; j < c; j++) out.push([0, 0]); }
  const turn = rng.int(LOOP);
  return out.map((_, i) => out[(i + turn) % LOOP].map((v) => v + 0));
}

// ---- finding ways ----
/** From one roof at one beat: the soonest each other roof can be reached, and the first flight to make. */
export function reach(w, from, beat, limit = 15) {
  const best = new Map([[at(from.x, from.y), { beats: 0, first: null }]]), layers = Array.from({ length: limit + 1 }, () => new Map());
  layers[0].set(at(from.x, from.y), null);
  const kes = w.kestrel ? Array.from({ length: LOOP }, (_, i) => { let { x, y } = w.kestrel; for (let j = 0; j < ((beat - w.beat + i) % LOOP + LOOP) % LOOP; j++) { const v = windAt(w, w.beat + j); x += v[0]; y += v[1]; } return { x, y }; }) : null;
  const most = 5, least = Array.from({ length: LOOP }, (_, b) => fewest(w, beat + b));
  for (let b = 0; b < limit; b++) for (const [cell, first] of layers[b]) {
    for (let way = 0; way < 8; way++) {
      let x = cell % S, y = (cell - x) / S; const [hx, hy] = WAYS[way];
      for (let k = 1; k <= most && b + k <= limit; k++) {
        const v = windAt(w, beat + b + k - 1);
        x += hx + v[0]; y += hy + v[1];
        if (!inside(x, y)) break;
        const c = at(x, y), hawk = kes?.[(b + k) % LOOP];
        if (w.cells[c] === -1 || (hawk && hawk.x === x && hawk.y === y)) break;
        if (k < least[b % LOOP] || w.cells[c] <= 0 || layers[b + k].has(c)) continue;
        const f = first ?? { way, turns: k };
        layers[b + k].set(c, f);
        if (!best.has(c)) best.set(c, { beats: b + k, first: f });
      }
    }
  }
  return best;
}
