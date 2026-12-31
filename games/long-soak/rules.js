// The rules. Hot water runs downhill through whatever is dug; trees beside it colour it all the way down; everyone wants a bath of their own colour.
import { makeHill, STEP, DEEP, WATER, FLOOR } from './hill.js';

export const BIT = { yuzu: 1, plum: 2, bell: 4 };                                   // gold, pink, blue: any mix of them is a colour of its own, all three are pearl
export const KIND = {
  hare: { code: 0, say: 'Hares like plain hot water. Dig them a pool beside the spring.' },
  chick: { code: 1, say: 'Chicks want gold water. Set a yuzu tree beside a pool.' },
  pig: { code: 2, say: 'Pigs want pink water. Plum blossom does it.' },
  fox: { code: 3, say: 'Foxes want orange water: gold and pink together.' },
  penguin: { code: 4, say: 'Penguins want blue water. Bluebells do it.' },
  frog: { code: 5, say: 'Frogs want green water: gold and blue together.' },
  hippo: { code: 6, say: 'Hippos want violet water: pink and blue together.' },
  stag: { code: 7, say: 'White stags want all three colours in one water.' },
  cat: { hut: 1, say: 'Cats keep dry. A hut beside hot water is just right.' },
  owl: { hut: 2, say: 'Owls want a hut two floors high. Build on top of one.' },
  otter: { fall: 1, say: 'Otters want the pool under a waterfall, any colour.' },
  panda: { big: 4, say: 'Pandas want room: four pools joined on one level.' },
  badger: { lamp: 1, say: 'Badgers read in the bath. Put a lantern beside it.' },
};
export const EVENINGS = [
  { name: 'First evening', hour: 0, open: 24, gives: ['pool', 'yuzu'], come: 'hare hare chick hare chick' },
  { name: 'Second evening', hour: 1, open: 34, gives: ['plum'], come: 'pig chick pig fox fox' },
  { name: 'Snow all night', hour: 2, open: 44, gives: ['hut'], come: 'cat pig owl hare cat' },
  { name: 'Clear morning', hour: 3, open: 54, gives: ['duck'], come: 'otter chick otter fox otter' },
  { name: 'High noon', hour: 4, open: 64, gives: ['bell'], spring: true, come: 'penguin frog penguin frog pig frog' },
  { name: 'Gold hour', hour: 5, open: 72, gives: [], come: 'panda hippo panda fox hippo hare' },
  { name: 'Full moon', hour: 10, open: 81, gives: ['lamp'], come: 'badger hippo badger owl penguin badger' },
  { name: 'Northern lights', hour: 6, open: 90, gives: [], spring: true, come: 'stag chick fox stag cat frog' },
  { name: 'The big snow', hour: 11, open: 98, gives: [], come: 'panda otter owl pig badger stag hare' },
  { name: 'Last of the winter', hour: 7, open: 999, gives: [], come: 'hippo frog otter chick penguin fox cat stag' },
];
const ALL = Object.keys(KIND);
export const topOf = (w, i) => { const c = w.hill[i]; return c.level * STEP + (w.open[i] ? 0 : DEEP); };
export const waterOf = (w, i) => w.hill[i].level * STEP - WATER;
export const roofOf = (w, i) => w.hill[i].level * STEP + w.tall[i] * FLOOR + 0.31;
export const tray = (w) => [...w.have, 'spade', 'undo'];

export function begin({ rng, options }) {
  if (options?.stay) { const w = JSON.parse(JSON.stringify(options.stay)); return Object.assign(w, { free: true, wake: 99, rest: 0, list: [], undo: [], drag: -1, lp: null, spots: w.spots }); }
  const hill = makeHill(rng), n = hill.length, all = (v) => Array(n).fill(v);
  const w = { t: 0, hill, what: all(''), tall: all(0), open: all(0), code: all(-1), goal: all(-1), due: all(0), group: all(-1), who: all(0), have: [], pick: 0, cur: 3, mode: 'step', lp: null, drag: -1, slot: -1, rep: 0,
    springs: [0], guests: [], ducks: [], ids: 1, night: 0, list: [], got: 0, done: 0, next: 0.6, rest: 0, wake: -1, free: false, spots: [], undo: [], met: {}, built: 0, turn: Array.from({ length: 4 }, () => rng.int(99)) };
  w.what[0] = 'pool'; w.code[0] = w.goal[0] = 0; w.group[0] = 0;
  openTo(w, EVENINGS[0].open); w.have = [...EVENINGS[0].gives]; w.list = EVENINGS[0].come.split(' ');
  return w;
}

function openTo(w, many) {
  w.hill.forEach((c, i) => { if (i < many) w.open[i] = 1; });
  const edge = many >= w.hill.length ? [] : w.hill.map((c, i) => i).filter((i) => !w.open[i] && w.hill[i].n.some((j) => w.open[j])), taken = [];
  const rate = (i) => w.hill[i].z - Math.abs(w.hill[i].x) * 0.55;
  for (const gap of [1.7, 1.05]) for (const i of edge.sort((a, b) => rate(b) - rate(a))) if (taken.length < 11 && taken.every((s) => Math.hypot(s.x - w.hill[i].x, s.z - w.hill[i].z) > gap)) taken.push({ x: w.hill[i].x, z: w.hill[i].z, y: topOf(w, i), cell: i });
  if (!edge.length) for (const x of [-0.8, 0.8, -2.4, 2.4, -3.9, 3.9, 0, -1.6, 1.6, -3.2, 3.2]) taken.push({ x, z: (taken.length < 6 ? 5.75 : 6.75) - x * x * 0.06, y: 0.06, cell: -1 });
  w.spots = taken;
}

/** Who gets what water: groups of level pools, from the spring down. Answers codes: -1 for a pool that no hot water reaches. */
export function flow(w) {
  const { hill, what, springs } = w, n = hill.length, group = Array(n).fill(-1), sets = [], src = (i) => springs.includes(i);      // a spring is always clear, and a pool by itself: what lies beside it takes its water and gives nothing back
  for (const i of springs) { group[i] = sets.length; sets.push([i]); }
  for (let i = 0; i < n; i++) if (what[i] === 'pool' && group[i] < 0) { const g = sets.length, set = [i]; group[i] = g; for (let k = 0; k < set.length; k++) for (const j of hill[set[k]].n) if (what[j] === 'pool' && group[j] < 0 && hill[j].level === hill[i].level) { group[j] = g; set.push(j); } sets.push(set); }
  const code = Array(n).fill(-1), order = sets.map((s, g) => g).slice(springs.length).sort((a, b) => hill[sets[b][0]].level - hill[sets[a][0]].level), hot = sets.map((s, g) => (g < springs.length ? 0 : -1));
  for (const i of springs) code[i] = 0;
  for (const g of order) {
    let mask = 0, warm = false;
    for (const i of sets[g]) for (const j of hill[i].n) { mask |= BIT[what[j]] ?? 0; if (what[j] === 'pool' && (hill[j].level > hill[i].level || (src(j) && hill[j].level === hill[i].level)) && hot[group[j]] >= 0) { warm = true; mask |= hot[group[j]]; } }
    if (warm) { hot[g] = mask; for (const i of sets[g]) code[i] = mask; }
  }
  return { code, group, sets };
}
export const under = (w, i, code = w.code) => w.hill[i].n.some((j) => w.what[j] === 'pool' && code[j] >= 0 && w.hill[j].level > w.hill[i].level);
/** Would this place do for one of that kind, were it free? */
export function suits(w, kind, i, code = w.code) {
  const k = KIND[kind], c = w.hill[i];
  if (k.hut) return w.what[i] === 'hut' && w.tall[i] >= k.hut && (k.hut > 1 || c.n.some((j) => code[j] >= 0));
  if (w.springs.includes(i) || code[i] < 0) return false;
  return k.code !== undefined ? code[i] === k.code : k.fall ? under(w, i, code) : k.big ? w.group.reduce((a, g) => a + (g === w.group[i] ? 1 : 0), 0) >= k.big : c.n.some((j) => w.what[j] === 'lamp');
}

function change(w, i, what, tall, say) {
  w.what[i] = what; w.tall[i] = tall; w.built++;
  if (w.who[i]) { const g = w.guests.find((o) => o.id === w.who[i]); if (g && !(what === 'hut' && KIND[g.kind].hut)) { w.who[i] = 0; g.cell = -1; g.state = 'lost'; g.off = 0; } else if (g && g.state === 'in') g.y = roofOf(w, i); }
  w.ducks = w.ducks.filter((d) => w.what[d.cell] === 'pool');
  if (what !== 'pool') { w.code[i] = w.goal[i] = -1; }
  // news travels down the water, a cell at a time
  const { code, group } = flow(w), far = Array(w.hill.length).fill(99), line = [i, ...w.hill[i].n.filter((j) => w.what[j] === 'pool')]; line.forEach((j, k) => { far[j] = k ? 1 : 0; });
  for (let k = 0; k < line.length; k++) for (const j of w.hill[line[k]].n) if (w.what[j] === 'pool' && far[j] === 99) { far[j] = far[line[k]] + 1; line.push(j); }
  w.group = group; code.forEach((c, j) => { if (c !== w.goal[j]) { w.goal[j] = c; w.due[j] = w.t + Math.min(far[j], 20) * 0.075; } });
}
function put(w, i, what, tall, say, back = false) {
  if (!back) { w.undo.push([i, w.what[i], w.tall[i]]); if (w.undo.length > 40) w.undo.shift(); }
  change(w, i, what, tall, say);
}

function act(w, i, fresh, say) {
  const kind = tray(w)[w.pick], now = w.what[i], c = w.hill[i], at = { cell: i, x: c.x, z: c.z, level: c.level };
  const poke = (what) => { if (!fresh) return; const g = w.guests.find((o) => o.id === w.who[i] && o.state === 'in'); if (g) { g.poke = w.t; say('poke', { ...at, kind: g.kind, id: g.id, what: 'guest' }); } else say('poke', { ...at, what }); };
  if (!w.open[i]) return poke('snow');
  if (w.springs.includes(i)) return poke('spring');
  if (kind === 'spade') { if (now) { put(w, i, '', 0, say); say('take', { ...at, piece: now }); } else poke('ground'); return; }
  if (kind === 'duck') { if (now !== 'pool') return poke(now || 'ground'); if (!fresh) return; if (w.ducks.length >= 9) w.ducks.shift(); w.ducks.push({ id: w.ids++, cell: i, from: i, f: 1, wait: 0.7, trip: 0 }); say('build', { ...at, piece: 'duck' }); w.met.duck = 1; return; }
  if (now === kind) { if (kind === 'hut' && fresh && w.tall[i] < 3) { put(w, i, 'hut', w.tall[i] + 1, say); say('build', { ...at, piece: 'hut', tall: w.tall[i] }); } else poke(now); return; }
  if (now && !fresh) return;
  put(w, i, kind, kind === 'hut' ? 1 : 0, say); say('build', { ...at, piece: kind, tall: 1, cold: kind === 'pool' && w.goal[i] < 0 });
}

const near = (w, x, z) => { let best = 0, d = Infinity; w.hill.forEach((c, i) => { const e = (c.x - x) ** 2 + (c.z - z) ** 2; if (e < d) { d = e; best = i; } }); return best; };
/** Over the cells, round what is in the way where that's not far. */
function way(w, from, to) {
  const n = w.hill.length, cost = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false); cost[from] = 0;
  for (let k = 0; k < n; k++) { let i = -1; for (let j = 0; j < n; j++) if (!done[j] && (i < 0 || cost[j] < cost[i])) i = j; if (i === to || cost[i] === Infinity) break; done[i] = true;
    for (const j of w.hill[i].n) { const c = cost[i] + 1 + (w.what[j] === 'pool' ? (w.who[j] ? 5 : 1.2) : w.what[j] ? 4 : 0) + Math.abs(w.hill[i].level - w.hill[j].level) * 0.3; if (c < cost[j]) { cost[j] = c; prev[j] = i; } } }
  const out = []; for (let i = to; i !== from && i >= 0; i = prev[i]) out.unshift(i); return out;
}
const spotOn = (w, i) => { const c = w.hill[i]; return [c.x, c.z, w.what[i] === 'pool' ? waterOf(w, i) : w.what[i] === 'hut' ? roofOf(w, i) : topOf(w, i)]; };
function send(w, g, cell, spot) {
  const here = near(w, g.x, g.z), off = Math.hypot(w.hill[here].x - g.x, w.hill[here].z - g.z) > 0.6, to = cell >= 0 ? cell : spot.cell >= 0 ? spot.cell : near(w, spot.x, spot.z);
  g.path = [[g.x, g.z, g.y], ...(off && here !== to ? [spotOn(w, here)] : []), ...way(w, here, to).map((i) => spotOn(w, i))];
  if (cell < 0 && spot.cell < 0) { g.path.push([spot.x, spot.z, spot.y]); } if (g.path.length === 1) g.path.push(cell >= 0 ? spotOn(w, cell) : [spot.x, spot.z, spot.y]);
  g.i = 0; g.f = 0;
}

/** A second spring breaks through, out at the side of what has just thawed, as high up as can be. */
function burst(w, from, say) {
  let best = -1, most = -Infinity; w.hill.forEach((c, i) => { if (i < from || !w.open[i]) return; const v = c.level * 1.2 + Math.abs(c.x) * 0.6 - c.z * 0.2; if (v > most) { most = v; best = i; } });
  w.springs.push(best); change(w, best, 'pool', 0, say); w.undo = []; const c = w.hill[best]; say('spring', { cell: best, x: c.x, z: c.z, level: c.level });
}

function guests(w, dt, n, rng, say) {
  const used = new Set(w.guests.filter((g) => g.spot >= 0).map((g) => g.spot)), waiting = w.guests.filter((g) => !g.met).length;
  if (!w.rest && w.wake < 0 | w.free && w.list.length && waiting < 3 && (w.next -= dt) <= 0) {
    const kind = w.list.shift(), side = rng.chance(0.5) ? 1 : -1, first = !w.met[kind];
    const g = { id: w.ids++, kind, x: side * 6.6, z: 3.4 + rng() * 1.2, y: 0.05, path: [], i: 0, f: 0, state: 'come', cell: -1, spot: -1, off: 0, met: false, seed: rng.int(1000), poke: -9, since: w.t };
    w.guests.push(g); w.next = first ? 1.4 : 0.8; say('come', { kind, id: g.id });
  }
  for (const g of w.guests) {
    if (g.path.length) {
      g.f += dt / n.hop; if (g.f >= 1) { g.f = 0; g.i++; [g.x, g.z, g.y] = g.path[g.i]; if (g.i >= g.path.length - 1) g.path = []; say('hop', { id: g.id, kind: g.kind, x: g.x, z: g.z }); }
      if (g.path.length) continue;
      if (g.cell >= 0) {
        g.state = 'in'; g.off = 0; g.since = w.t; const wet = !KIND[g.kind].hut; [g.x, g.z, g.y] = spotOn(w, g.cell);
        say('settle', { kind: g.kind, id: g.id, cell: g.cell, x: g.x, z: g.z, first: !g.met, wet, level: w.hill[g.cell].level });
        if (!g.met) { g.met = true; w.done++; w.got++; w.met[g.kind] = (w.met[g.kind] ?? 0) + 1; }
      } else g.state = 'wait';
    }
    if (g.state === 'in') { if (KIND[g.kind].hut ? !(w.what[g.cell] === 'hut' && w.tall[g.cell] >= KIND[g.kind].hut) : !suits(w, g.kind, g.cell)) { g.off += dt; if (g.off > 1.3) { w.who[g.cell] = 0; g.cell = -1; g.state = 'lost'; say('lost', { kind: g.kind, id: g.id }); } } else g.off = 0; continue; }
    // somewhere to sit? The nearest that suits, and rather beside one of my own
    let best = -1, low = Infinity;
    for (let i = 0; i < w.hill.length; i++) { if (w.who[i] || w.code[i] !== w.goal[i] || !suits(w, g.kind, i)) continue; const c = w.hill[i], d = Math.hypot(c.x - g.x, c.z - g.z) * 0.4 - c.n.filter((j) => w.who[j]).length * 0.35 + (KIND[g.kind].hut === 1 ? w.tall[i] * 2 : 0) + (KIND[g.kind].code === undefined ? 0 : under(w, i) ? 1.2 : 0); if (d < low) { low = d; best = i; } }
    if (best >= 0) { w.who[best] = g.id; g.cell = best; g.spot = -1; g.state = 'go'; send(w, g, best); say('found', { kind: g.kind, id: g.id }); continue; }
    if (g.spot < 0) { let s = w.spots.findIndex((q, k) => !used.has(k)); const full = s < 0; if (full) s = g.id % w.spots.length; used.add(s); g.spot = s; const q = w.spots[s]; send(w, g, -1, full ? { ...q, x: q.x + (((g.id * 7) % 5) - 2) * 0.17 + 0.3, z: q.z + 0.5 } : q); if (g.state === 'lost') g.state = 'back'; }
  }
}

function ducks(w, dt, say) {
  for (const d of w.ducks) {
    if (d.f < 1) { d.f = Math.min(1, d.f + dt / 0.8); if (d.f === 1 && w.who[d.cell]) say('bump', { cell: d.cell, kind: w.guests.find((g) => g.id === w.who[d.cell])?.kind }); continue; }
    if ((d.wait -= dt) > 0) continue;
    d.wait = 0.5 + ((d.id * 7 + d.trip * 13) % 10) * 0.1; d.trip++;
    const c = w.hill[d.cell], out = c.n.filter((j) => w.what[j] === 'pool' && w.hill[j].level <= c.level && j !== d.from), down = out.filter((j) => w.hill[j].level < c.level), list = down.length ? down : out;
    if (list.length) { const to = list[(d.id + d.trip) % list.length]; d.from = d.cell; d.cell = to; d.f = 0; if (w.hill[to].level < c.level) say('plunge', { x: w.hill[to].x, z: w.hill[to].z, level: w.hill[to].level }); }
    else if (d.trip > 3 && !c.n.some((j) => w.what[j] === 'pool' && w.hill[j].level === c.level)) { d.from = d.cell = 0; d.f = 1; d.trip = 0; d.wait = 1; say('again', { id: d.id }); }      // at the bottom: the spring throws it up again
    else d.from = -1;
  }
}

export function step(w, { seats: [me], n, dt, rng, say, end }) {
  w.t += dt;
  // where the hand is: a mouse or a finger points, a stick or the arrows step from place to place
  const p = me.point('point'), s = me.stick('step'), list = tray(w); let slot = -1, cell = w.cur, guest = 0;
  if (p) { const key = p.at?.cell === undefined && p.at ? [p.at.x, p.at.z] : [p.x, p.y]; if (!w.lp || Math.hypot(key[0] - w.lp[0], key[1] - w.lp[1]) > 0.0015 || (me.device === 'touch' && me.pressed('grip'))) { if (w.lp) w.mode = 'point'; w.lp = key; } }
  if (s.len > 0.45) { w.mode = 'step'; w.rep -= dt; if (w.rep <= 0) { w.rep = w.rep < -0.5 || w.rep === 0 ? 0.13 : w.held ? 0.13 : 0.3; w.held = true; const c = w.hill[w.cur]; let best = -1, most = 0.35; w.hill.forEach((o, i) => { if (i === w.cur || !w.open[i]) return; const dx = o.x - c.x, dz = o.z - c.z, l = Math.hypot(dx, dz), a = (dx * s.x + dz * s.y) / l / s.len; if (l < 1.8 && a > 0.55 && a / l > most) { most = a / l; best = i; } }); if (best >= 0) { w.cur = best; say('step', { cell: best }); } } } else { w.rep = 0; w.held = false; }
  if (w.mode === 'point' && p) { slot = p.at?.slot ?? -1; guest = p.at?.guest ?? 0; if (p.at) cell = p.at.cell ?? near(w, p.at.x, p.at.z); else cell = near(w, p.x * 12 - 6, p.y * 10 - 5); if (slot >= 0) cell = -1; if (cell >= 0 && w.open[cell]) w.cur = cell; } else cell = w.cur;
  w.slot = slot;
  const choose = (k) => { if (k !== w.pick && list[k] && list[k] !== 'undo') { w.pick = k; say('choose', { piece: list[k] }); } };
  if (me.pressed('next')) choose((w.pick + 1) % (list.length - 1)); if (me.pressed('prev')) choose((w.pick + list.length - 2) % (list.length - 1));
  const undo = () => { const u = w.undo.pop(); if (!u) return; put(w, u[0], u[1], u[2], say, true); const c = w.hill[u[0]]; say('undo', { cell: u[0], x: c.x, z: c.z, level: c.level }); };
  if (me.pressed('undo')) undo();
  if (me.pressed('take') && cell >= 0) { const was = w.pick; w.pick = list.indexOf('spade'); act(w, cell, true, say); w.pick = was; }
  if (me.pressed('grip')) { w.drag = -1; if (slot >= 0) { if (list[slot] === 'undo') undo(); else choose(slot); } else if (guest) { const g = w.guests.find((o) => o.id === guest); if (g) { g.poke = w.t; say('poke', { kind: g.kind, id: g.id, what: 'guest', x: g.x, z: g.z, level: 3 }); } } else if (cell >= 0) { act(w, cell, true, say); w.drag = cell; } }
  else if (me.down('grip') && w.drag >= 0 && cell >= 0 && cell !== w.drag && ['pool', 'spade'].includes(list[w.pick])) {
    for (let k = 0; k < 12 && w.drag !== cell; k++) { const c = w.hill[cell]; w.drag = w.hill[w.drag].n.reduce((a, j) => (Math.hypot(w.hill[j].x - c.x, w.hill[j].z - c.z) < Math.hypot(w.hill[a].x - c.x, w.hill[a].z - c.z) ? j : a), w.hill[w.drag].n[0]); if (w.open[w.drag]) act(w, w.drag, false, say); }
  }
  // the water goes on
  for (let i = 0; i < w.hill.length; i++) if (w.code[i] !== w.goal[i] && w.t >= w.due[i]) { const was = w.code[i]; w.code[i] = w.goal[i]; if (w.goal[i] >= 0) { say(was < 0 ? 'fill' : 'dye', { cell: i, x: w.hill[i].x, z: w.hill[i].z, level: w.hill[i].level, code: w.goal[i] }); if (w.goal[i] && !w.met[`c${w.goal[i]}`]) { w.met[`c${w.goal[i]}`] = 1; say('colour', { code: w.goal[i] }); } } }
  guests(w, dt, n, rng, say); ducks(w, dt, say);
  // an evening is over when all who came have sat down once
  if (!w.free && w.wake < 0 && !w.rest && !w.list.length && w.guests.every((g) => g.met)) { w.rest = 0.001; say(w.night === EVENINGS.length - 1 ? 'wake' : 'rest', { night: w.night }); if (w.night === EVENINGS.length - 1) w.wake = 0; }
  if (w.rest && w.wake < 0) {
    const was = w.rest; w.rest += dt; const at = (x) => was < x && w.rest >= x;
    if (at(2)) { w.night++; const was = w.open.filter(Boolean).length; openTo(w, EVENINGS[w.night].open); if (EVENINGS[w.night].spring) burst(w, was, say); for (const g of w.guests) if (g.state !== 'in' && g.cell < 0) { g.spot = -1; } say('thaw', { night: w.night }); }
    if (at(4)) { const got = EVENINGS[w.night].gives; if (got.length) { w.have.push(...got); w.pick = w.have.length - 1; say('gift', { piece: got[0] }); } }
    if (at(6)) { w.rest = 0; w.got = 0; w.list = EVENINGS[w.night].come.split(' '); w.next = 0.2; say('evening', { night: w.night }); }
  }
  if (w.wake >= 0 && !w.free) { w.wake += dt; if (w.wake > n.bear) end({ won: true, score: w.done, guests: w.done, minutes: Math.max(1, Math.round(w.t / 60)), built: w.built }); }
  if (w.free && !w.list.length && w.guests.filter((g) => !g.met).length < 2 && w.guests.length < 60 && (w.next -= dt) < -4) { w.list.push(rng.pick(ALL)); w.next = 1; }
}
