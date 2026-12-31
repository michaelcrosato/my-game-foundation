// A hill that somebody has nearly finished, for the title: three waters from one spring, and everyone in the one that suits.
import { begin, flow, suits, topOf, waterOf, roofOf, KIND } from './rules.js';

function dice(seed) { let s = seed; const f = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 13), 3266489917); t ^= t >>> 16; return (t >>> 0) / 4294967296; }; return Object.assign(f, { int: (n) => Math.floor(f() * n), range: (a, b) => a + f() * (b - a), chance: (p) => f() < p, pick: (l) => l[Math.floor(f() * l.length)] }); }

// rows from the back, as [x, ...]; z goes by the row
const POOLS = { '-3': [-1.5, -0.5, 0.5, 1.5], '-2': [-2, 0, 2], '-1': [-2.5, -0.5, 0.5, 2.5], 0: [-3, -2, 0, 3, 4], 1: [-2.5, 0.5, 2.5, 3.5], 2: [-3, 0, 1, 3], 3: [-2.5, -1.5, 0.5, 2.5, 3.5], 4: [-2, 0, 1, 3], 5: [0.5] };
const PUT = { '-5': ['hut', -0.5, 'hut', 0.5], '-3': ['hut', -3.5, 'hut', 3.5], '-2': ['yuzu', -3, 'bell', 3], '-1': ['bell', 3.5, 'yuzu', -3.5], 0: ['plum', 1, 'hut', -4.99, 'lamp', -1], 1: ['lamp', -3.5, 'lamp', 1.5, 'yuzu', 4.5], 2: ['plum', -4, 'lamp', -1, 'hut', 5], 3: ['plum', -3.5, 'bell', 1.5, 'plum', 4.5], 4: ['hut', -1, 'plum', 4, 'lamp', -3], 5: ['lamp', -0.5, 'plum', 1.5] };

export function showcase() {
  const rng = dice(41), w = begin({ rng, options: {} }), at = (x, z) => w.hill.reduce((b, c, i) => (Math.hypot(c.x - x, c.z - z) < Math.hypot(w.hill[b].x - x, w.hill[b].z - z) ? i : b), 0);
  w.open.fill(1); for (const r in POOLS) for (const x of POOLS[r]) w.what[at(x, r * 0.87)] = 'pool'; for (const r in PUT) for (let k = 0; k < PUT[r].length; k += 2) { const i = at(PUT[r][k + 1], r * 0.87); if (w.what[i]) continue; w.what[i] = PUT[r][k]; w.tall[i] = PUT[r][k] === 'hut' ? 1 + (i % 3 === 0 ? 1 : 0) : 0; }
  const { code, group } = flow(w); w.code = [...code]; w.goal = [...code]; w.group = group; w.guests = []; w.free = true; w.list = []; w.next = 1e9; w.night = 6; w.have = ['pool'];
  const seat = (kind, i) => { const wet = !KIND[kind].hut, c = w.hill[i], g = { id: w.ids++, kind, x: c.x, z: c.z, y: wet ? waterOf(w, i) : roofOf(w, i), path: [], i: 0, f: 0, state: 'in', cell: i, spot: -1, off: 0, met: true, seed: (i * 37) % 100, poke: -9, since: 0 }; w.who[i] = g.id; w.guests.push(g); };
  w.hill.forEach((c, i) => { if (w.what[i] === 'hut' && i % 4 !== 1) seat(w.tall[i] > 1 ? 'owl' : 'cat', i); });
  const own = Object.keys(KIND).filter((k) => KIND[k].code !== undefined); let n = 0;
  w.hill.forEach((c, i) => { if (code[i] < 0 || w.what[i] !== 'pool' || w.springs.includes(i) || n++ % 3 === 2) return; const kind = i % 7 === 3 && suits(w, 'badger', i) ? 'badger' : i % 5 === 1 && suits(w, 'otter', i) ? 'otter' : own.find((k) => KIND[k].code === code[i]); if (kind && !w.who[i]) seat(kind, i); });
  for (const i of [at(0, 0), at(-2.5, 0.87), at(3, 1.74)]) w.ducks.push({ id: w.ids++, cell: i, from: -1, f: 1, wait: 1, trip: 0 }); void topOf; return w;
}
