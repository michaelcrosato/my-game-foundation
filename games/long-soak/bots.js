// A player made of code: looks at every place and every piece, imagines the water, and takes what seats most people.
import { KIND, BIT, tray } from './rules.js';
const bits = (m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);

const N = 160, G = new Int16Array(N), CODE = new Int8Array(N), HOT = new Int8Array(N), LINE = new Int16Array(N), FROM = new Int16Array(N + 1), TAKEN = new Uint8Array(N), WHAT = { pool: 1, yuzu: 2, plum: 3, bell: 4, hut: 5, lamp: 6 }, DYE = [0, 0, 1, 2, 4, 0, 0];
/** How well the hill would do for everybody who is here: seats that suit, and how near the rest are to one. The same sums as in the rules, written to be quick: `W` is what stands where, as numbers, in the order of the hill. */
function worth(w, W, tall, count) {
  const { hill } = w, n = hill.length; let g = 0, end = 0; G.fill(-1); CODE.fill(-1); TAKEN.fill(0);
  // the hill's own order goes outward and not down, so pools are gathered first and then filled from the top
  const src = w.springs.length; for (const i of w.springs) { FROM[g] = end; LINE[end++] = i; G[i] = g++; }
  for (let i = 0; i < n; i++) if (W[i] === 1 && G[i] < 0) { FROM[g] = end; LINE[end++] = i; G[i] = g; for (let k = FROM[g]; k < end; k++) for (const j of hill[LINE[k]].n) if (W[j] === 1 && G[j] < 0 && hill[j].level === hill[i].level) { G[j] = g; LINE[end++] = j; } g++; } FROM[g] = end;
  HOT.fill(-1); for (let q = 0; q < src; q++) { HOT[q] = 0; CODE[LINE[FROM[q]]] = 0; } for (let l = 7; l > 0; l--) for (let q = src; q < g; q++) { if (hill[LINE[FROM[q]]].level !== l) continue; let mask = 0, warm = false; for (let k = FROM[q]; k < FROM[q + 1]; k++) { const i = LINE[k]; for (const j of hill[i].n) { mask |= DYE[W[j]]; if (W[j] === 1 && (hill[j].level > l || (G[j] < src && hill[j].level === l)) && HOT[G[j]] >= 0) { warm = true; mask |= HOT[G[j]]; } } } if (warm) { HOT[q] = mask; for (let k = FROM[q]; k < FROM[q + 1]; k++) CODE[LINE[k]] = mask; } }
  let v = 0, steps = 0, all = 0, dry = 0; for (let i = 0; i < n; i++) if (W[i]) { all++; if (W[i] === 1) { if (CODE[i] < 0) dry++; else steps |= 1 << hill[i].level; } }
  for (const kind of ORDER) {
    const many = count[kind]; if (!many) continue; const K = KIND[kind]; let seats = 0;
    for (let i = 0; i < n && seats < many; i++) { if (TAKEN[i] || !W[i]) continue; let ok; if (K.hut) ok = W[i] === 5 && tall[i] >= K.hut && (K.hut > 1 || hill[i].n.some((j) => CODE[j] >= 0)); else if (CODE[i] < 0 || w.springs.includes(i)) ok = false; else ok = K.code !== undefined ? CODE[i] === K.code : K.fall ? hill[i].n.some((j) => CODE[j] >= 0 && hill[j].level > hill[i].level) : K.big ? FROM[G[i] + 1] - FROM[G[i]] >= K.big : hill[i].n.some((j) => W[j] === 6); if (ok) { TAKEN[i] = 1; seats++; } }
    v += seats * 10 + Math.max(0, seats - many + (count.fresh[kind] ?? 0)) * 16; if (seats >= many) continue; let near = 0;
    if (K.code !== undefined) for (let q = 0; q < g; q++) { const m = HOT[q]; if (m < 0 || (m & ~K.code)) continue; let room = 0, others = 0; for (let k = FROM[q]; k < FROM[q + 1]; k++) { const i = LINE[k]; if (w.who[i]) others++; for (const j of hill[i].n) if (!W[j] && w.open[j] && hill[j].level <= hill[i].level) room++; } const lack = bits(K.code) - bits(m); near = Math.max(near, 6 - lack * 1.6 - Math.min(2, others * 0.5 * (lack ? 1 : 0)) + Math.min(4, room) * 0.3); }
    else if (K.hut) { for (let i = 0; i < n; i++) if (W[i] === 5 && !w.who[i]) near = Math.max(near, 3 + tall[i]); } else if (K.big) { for (let q = src; q < g; q++) if (HOT[q] >= 0) near = Math.max(near, Math.min(K.big, FROM[q + 1] - FROM[q]) * 1.5); } else near = Math.min(4, g * 0.6);
    v += near;
  }
  let l = 0; for (; steps; steps >>= 1) l += steps & 1; return v + l * 0.12 - all * 0.02 - dry;
}
const ORDER = Object.keys(KIND).sort((a, b) => (KIND[a].code === undefined ? 0 : 1) - (KIND[b].code === undefined ? 0 : 1));

export function plan(w, rng, bold = 0) {
  const count = { fresh: {} }, want = new Set(['pool', '']); for (const g of w.guests) { count[g.kind] = (count[g.kind] ?? 0) + 1; if (!g.met) count.fresh[g.kind] = (count.fresh[g.kind] ?? 0) + 1; if (g.cell < 0) { const K = KIND[g.kind]; if (K.hut) want.add('hut'); if (K.lamp) want.add('lamp'); for (const b in BIT) if (K.code & BIT[b]) want.add(b); } }
  const open = w.hill.map((c, i) => i).filter((i) => !w.springs.includes(i) && w.open[i] && (w.what[i] || w.hill[i].n.some((j) => w.what[j]))), pieces = [...want].filter((p) => !p || w.have.includes(p)), W = w.what.map((x) => WHAT[x] ?? 0), tall = [...w.tall]; let best = null, most = worth(w, W, tall, count) + 0.01 - bold;
  for (const i of open) { if (rng() < 0.35) continue; for (const p of pieces) {
    const was = w.what[i], had = tall[i]; if (was === p && !(p === 'hut' && had < 2)) continue;
    W[i] = WHAT[p] ?? 0; tall[i] = p === 'hut' ? (was === 'hut' ? had : 0) + 1 : 0; const v = worth(w, W, tall, count) - (was && was !== p ? 0.4 : 0) + rng() * (0.05 + bold); W[i] = WHAT[was] ?? 0; tall[i] = had; if (v > most) { most = v; best = { i, p: p || 'spade' }; }
  } }
  return best;
}

const play = (pace, sloppy) => (w, me, { t, rng, memory: m }) => {
  if (m.job) {
    const list = tray(w), at = list.indexOf(m.job.p); if (at < 0) { m.job = null; return {}; }
    const c = w.hill[m.job.i], out = { point: { at: { x: c.x, z: c.z } } };
    if (w.pick !== at) { m.tick = !m.tick; if (m.tick) out[(at - w.pick + list.length - 1) % (list.length - 1) < list.length / 2 ? 'next' : 'prev'] = 1; m.at = t + 0.12; return out; }
    if (t < m.at) return out; if (!m.down) { m.down = true; m.up = t + 0.08; } if (t < m.up) return { ...out, grip: 1 };
    m.job = null; m.down = false; m.next = t + pace; return out;
  }
  if (t < (m.next ?? 1) || w.rest || w.wake >= 0) return {};
  if (w.guests.every((g) => g.cell >= 0)) { m.next = t + 0.4; m.dull = 0; return {}; }
  // the more often nothing helped, the bolder: something has to go before the rest can come right
  if (rng() < sloppy) { const open = w.hill.map((c, i) => i).filter((i) => w.open[i] && !w.who[i]); m.job = { i: rng.pick(open), p: rng.pick(w.have) }; } else { const seated = w.done * 100 + w.guests.filter((g) => g.cell >= 0).length; if (seated > (m.most ?? 0)) { m.most = seated; m.dull = 0; } else m.dull = (m.dull ?? 0) + 1; if (m.dull > 9 && !m.queue?.length) { m.dull = 0; m.most = w.done * 100; const c = w.hill[rng.pick(w.hill.map((_, i) => i).filter((i) => w.what[i] && !w.springs.includes(i)))], r = 1.1 + rng() * 1.3; m.queue = w.hill.map((_, i) => i).filter((i) => w.what[i] && w.what[i] !== 'hut' && !w.springs.includes(i) && Math.hypot(w.hill[i].x - c.x, w.hill[i].z - c.z) < r); }
    m.job = m.queue?.length ? { i: m.queue.pop(), p: 'spade' } : plan(w, rng); }
  m.at = t + 0.15; if (!m.job) m.next = t + 0.5; return {};
};
export const bots = { able: play(0.7, 0), clumsy: play(1.6, 0.25), idle: () => ({}) };
