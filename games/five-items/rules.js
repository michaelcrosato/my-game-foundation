// The rules: plain data in, plain data out. No page, no pictures, no clock, no Math.random().
// One trolley, one verb. Everything else is what stands about, and what is in the trolley.

import { W, H, IN, K, ITEMS, FIRST, DEPTS, SHOP, LAYOUTS, TILLS, NAME, NAME_ACROSS, WIDE, CARTS, PAIRS } from './goods.js';

const SUB = 1 / 120, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = Math.hypot;
const turn = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
export const topOf = (i) => -(i + 1) * H;
export const doorOf = (w, i) => w.rooms[i]?.door ?? 4.5;
export const has = (w, id) => w.items.reduce((s, it) => s + (it.id === id ? it.n : 0), 0);

// ---- the shop is built one department ahead ----------------------------------------------------------------------
export function begin({ rng, n, options = {} }) {
  const cart = CARTS[options.cart] ? options.cart : 'wonky', C = CARTS[cart];
  const w = {
    v: 1, room: 0, seq: 0, rooms: [], b: [], solids: [], zones: [], shots: [], stands: [], acc: 0,
    cart, pushes: n.start + C.more - (options.rush ? 1 : 0), free: false, rush: !!options.rush, daily: !!options.daily, wide: !!options.wide,
    chain: 0, times: 1, why: [], pot: 0, bank: 0, best: 0, rolls: 0, got: 0, run: 0, still: true, stop: 0, calm: 0, dom: 0, bestDom: 0, pushed: 0, inRoom: 0,
    me: { x: W / 2, y: -3.1, vx: 0, vy: 0, a: -Math.PI / 2, z: 0, vz: 0, hops: 0, r: C.r, lay: 0, spent: 0 },
    aim: null, items: [], pool: options.pool?.length ? options.pool : FIRST, met: {}, tally: {}, seen: [], stuck: [],
    next: 10, gifts: 0, cat: null, hen: { t: 0 }, beat: 0, fizz: 0, pops: 0, blow: 0, done: null,
  };
  const order = rng.shuffle(SHOP.slice()), easy = order.findIndex((d) => ['fruit', 'bakery', 'tins'].includes(d));   // the first department is never the ice or the wet one
  [order[0], order[easy]] = [order[easy], order[0]];
  if (options.first) order.splice(0, 0, options.first);
  w.plan = options.plan ?? ['door', ...order.slice(0, options.rooms ?? n.rooms), 'tills'];
  const layouts = rng.shuffle(LAYOUTS.map((_, i) => i).filter((i) => !LAYOUTS[i].easy)), soft = rng.shuffle(LAYOUTS.map((_, i) => i).filter((i) => LAYOUTS[i].easy));
  w.lay = [-1, soft[0], soft[1], ...layouts]; w.flip = w.plan.map(() => rng.chance(0.5));
  w.keep = options.keep && ITEMS[options.keep] ? options.keep : rng.pick(['cola', 'melon', 'peas', 'baguette', 'radio'].filter((i) => w.pool.includes(i)).concat('cola'));
  build(w, 0, rng); build(w, 1, rng);
  return w;
}

const thing = (w, room, k, x, y, more = {}) => { const e = IN + (more.r ?? K[k].r) + 0.01, b = { id: ++w.seq, k, x: clamp(x, e, W - e), y, vx: 0, vy: 0, z: 0, vz: 0, a: 0, va: 0, hit: false, room, ...more }; w.b.push(b); return b; };

function build(w, i, rng) {
  const dept = w.plan[i]; if (!dept) return;
  const T = topOf(i), D = DEPTS[dept];
  if (dept === 'door') {
    w.rooms[0] = { dept, door: W / 2, open: true, want: null };
    if (w.wide) for (const [words, down, from, tall, gap] of NAME_ACROSS) {   // the shop runs from left to right: the same letters, along the aisle
      let x = from; [...words].forEach((c, j) => { const wide = (WIDE[c] ?? 1) * gap; if (c !== ' ') thing(w, 0, 'letter', down, -(x + wide / 2), { c, tall, line: words[0], r: clamp(wide * 0.42, 0.3, 0.72) }); x += wide; });
    } else for (const [words, row, tall, gap] of NAME) {
      const wide = [...words].map((c) => (WIDE[c] ?? 1) * gap); let x = W / 2 - wide.reduce((p, q) => p + q, 0) / 2;
      [...words].forEach((c, j) => { if (c !== ' ') thing(w, 0, 'letter', x + wide[j] / 2, T + row, { c, tall, line: words[0], r: clamp(wide[j] * 0.42, 0.3, 0.72) }); x += wide[j]; });
    }
    w.stands.push({ id: ++w.seq, room: 0, x: W / 2, y: T + (w.wide ? 1.5 : 2.5), item: w.keep, open: true });
    return;
  }
  const L = dept === 'tills' ? TILLS : LAYOUTS[w.lay[i] ?? rng.int(LAYOUTS.length)], flip = w.flip[i] && dept !== 'tills';
  const rows = L.rows.map((r) => (flip ? [...r].reverse().join('') : r)), at = (r, c) => rows[r]?.[c] ?? '.';
  const room = w.rooms[i] = { dept, door: (flip ? 8 - L.D : L.D) + 0.5, open: false, want: null, lay: w.lay[i] };
  const used = new Set();
  for (let r = 0; r < 13; r++) for (let c = 0; c < 9; c++) {
    const ch = at(r, c), x = c + 0.5, y = T + r + 1.5;
    if (ch === '#' && !used.has(r * 9 + c)) {             // one long shelf out of neighbouring cells
      let e = c; while (at(r, e + 1) === '#' && !used.has(r * 9 + e + 1)) e++;
      let d = r; if (e === c) while (at(d + 1, c) === '#') d++;
      for (let q = r; q <= d; q++) for (let p = c; p <= e; p++) used.add(q * 9 + p);
      w.solids.push({ id: ++w.seq, room: i, x0: c + 0.06, x1: e + 0.94, y0: y - 0.4, y1: T + d + 1.5 + 0.4, h: 0.72 });
    } else if (ch === 'a') { for (const [p, q] of [[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.26], [0.26, 0.26]]) thing(w, i, D.a ?? 'tin', x + p, y + q, { a: rng.range(0, TAU), v: rng.int(4) }); }
    else if (ch === 'A') { for (let k = 0; k < 7; k++) { const t = (k / 6) * TAU, q = k === 6 ? 0 : 0.52; thing(w, i, D.a ?? 'tin', x + Math.cos(t) * q, y + Math.sin(t) * q, { a: rng.range(0, TAU), v: k % 2 }); } }
    else if (ch === 'b') { for (const [p, q] of [[-0.36, 0.18], [0.36, 0.18], [0, -0.36]]) thing(w, i, D.b ?? 'jar', x + p, y + q, { a: rng.range(0, TAU), v: rng.int(4) }); }
    else if (ch === 'B') thing(w, i, D.B ?? 'cart', x, y, { a: -Math.PI / 2 + rng.range(-0.4, 0.4), v: rng.int(4), go: rng.chance(0.5) ? 1 : -1 });
    else if (ch === 'x') thing(w, i, D.x ?? 'basket', x, y, { a: rng.range(0, TAU), v: rng.int(4), go: rng.chance(0.5) ? 1 : -1 });
    else if (ch === 'd') {                                  // two boxes along whichever way the row runs
      const way = at(r, c - 1) === 'd' || at(r, c + 1) === 'd' ? 0 : at(r - 1, c) === 'd' || at(r + 1, c) === 'd' ? Math.PI / 2 : 0;
      for (const s of [-0.25, 0.25]) thing(w, i, 'box', x + Math.cos(way) * s, y + Math.sin(way) * s, { a: way, v: rng.int(4) });
    } else if (ch === 's') person(w, i, x, y, rng);
    else if (ch === 't') thing(w, i, 'cart', x, y, { a: rng.range(0, TAU) });
    else if (ch === 'L') room.want = { k: D.want, x, y, got: false };
    else if (ch === 'S') w.stands.push({ id: ++w.seq, room: i, x: clamp(x, 1, W - 1), y, item: null, open: true });
    else if (ch === '~' && D.zone && at(r - 1, c) !== '~' && at(r, c - 1) !== '~') {
      let e = c; while (at(r, e + 1) === '~') e++; let d = r; while (at(d + 1, c) === '~') d++;
      if (D.zone === 'belt') w.zones.push({ k: 'belt', room: i, x0: c + 0.05, x1: e + 0.95, y0: y - 0.45, y1: T + d + 1.5 + 0.45, go: c > 2 ? -1 : 1, t: -1 });
      else for (let p = c; p <= e; p += 2) w.zones.push({ k: 'wet', room: i, x: p + 1, y: y + 0.5, r: 1.15, t: -1 });
    }
  }
  offer(w, i, rng);
  const far = w.b.filter((b) => b.room === i && !K[b.k].fixed && b.k !== 'shopper' && b.k !== 'crab' && (!room.want || len(b.x - room.want.x, b.y - room.want.y) > 4)); if (far.length && dept !== 'tills') rng.pick(far).lucky = true;   // one thing in each department is worth a push
  if (dept === 'fish') for (let k = 0; k < 3; k++) w.zones.push({ k: 'wet', room: i, x: rng.range(1.2, 7.8), y: T + rng.range(3, 11), r: rng.range(0.7, 1.2), t: -1 });
  if (w.rush && dept !== 'tills') for (let k = 0; k < 3; k++) person(w, i, rng.range(1, 8), T + rng.pick([2.4, 6.5, 12.4]), rng);
}
/** What stands in room i to choose from. One of them likes to go with something she already has. */
function offer(w, i, rng) {
  const at = w.stands.filter((s) => s.room === i && s.open), held = w.items.length ? w.items.map((it) => it.id) : [w.keep]; if (!at.length) return;
  const fits = w.pool.filter((id) => !held.includes(id) && PAIRS.some(([a, b]) => (a === id && held.includes(b)) || (b === id && held.includes(a)))), rest = rng.shuffle(w.pool.filter((id) => !held.includes(id) || rng.chance(0.3)));
  const first = fits.length && (i === 1 || rng.chance(0.75)) ? rng.pick(fits) : rest[0], put = rng.shuffle([first, ...rest.filter((id) => id !== first)].slice(0, at.length));
  at.forEach((s, k) => { s.item = put[k] ?? 'cola'; });
}
const person = (w, i, x, y, rng) => thing(w, i, 'shopper', x, y, { a: Math.PI / 2, v: rng.int(5), go: rng.chance(0.5) ? 1 : -1, home: x });

/** Puts one thing into the trolley. Two of a kind work twice. The sixth pushes the oldest out. */
export function take(w, id, say = () => {}) {
  const same = w.items.find((it) => it.id === id);
  if (same) { same.n++; say('take', { id, n: same.n, x: w.me.x, y: w.me.y }); return; }
  w.items.push({ id, n: 1, age: 0 });
  if (!w.seen.includes(id)) w.seen.push(id);
  let out = null;
  if (w.items.length > 5) { out = w.items.shift(); w.chuck = out.id; }
  say('take', { id, n: 1, out: out?.id ?? null, x: w.me.x, y: w.me.y });
}

// ---- where a push would go: the same sums the trolley uses, without the goods ---------------------------------------
export function traits(w) {
  const C = CARTS[w.cart], board = has(w, 'board');
  return { r: w.me.r, curl: C.curl * (w.room ? 1 : 0.4), drag: board ? 0.72 / (1 + board * 0.18) : 1, bounce: has(w, 'mattress') && (w.springs ?? 0) < 7 ? 1 + 0.08 * has(w, 'mattress') : 0.72, m: C.m, speed: C.speed };
}
/** o: { vx, vy, vv }. vv is how fast she would be here if she had hit nothing: the road bends by that, so what she
 *  ploughs through makes the road shorter and never another road. The dots she was aimed along are the way she goes. */
function glide(o, T, n, ground, h) {
  const v = len(o.vx, o.vy); if (v < 1e-6) return 0;
  const drag = T.drag * ground, nv = Math.max(0, v - (n.drag * v + n.grip) * drag * h), V = Math.max(o.vv ?? v, v), hh = h * v / V;   // hh: as long as V needs for this stretch
  o.vv = Math.max(nv, V - (n.drag * V + n.grip) * drag * hh);
  const bend = T.curl * n.curl * clamp(1.15 - V / 15, 0.12, 1) * (V > 0.8 ? 1 : 0) * hh, a = Math.atan2(o.vy, o.vx) + bend;
  o.vx = Math.cos(a) * nv; o.vy = Math.sin(a) * nv;
  return nv;
}
/** Out of a box, and which way: null, or { nx, ny, deep }. */
function boxHit(s, x, y, r) {
  const px = clamp(x, s.x0, s.x1), py = clamp(y, s.y0, s.y1), dx = x - px, dy = y - py, d = len(dx, dy);
  if (d >= r) return null;
  if (d > 1e-6) return { nx: dx / d, ny: dy / d, deep: r - d };
  const l = x - s.x0, q = s.x1 - x, t = y - s.y0, b = s.y1 - y, m = Math.min(l, q, t, b);
  return m === l ? { nx: -1, ny: 0, deep: l + r } : m === q ? { nx: 1, ny: 0, deep: q + r } : m === t ? { nx: 0, ny: -1, deep: t + r } : { nx: 0, ny: 1, deep: b + r };
}
/** The walls round a room as boxes, the door as well while it's shut. */
function walls(w, i, me) {
  const out = [], T = topOf(i), d = doorOf(w, i), below = i > 0 ? doorOf(w, i - 1) : null, B = topOf(i - 1);
  out.push({ x0: -5, x1: d - 1.15, y0: T - 0.3, y1: T + 0.3, wall: 1 }, { x0: d + 1.15, x1: W + 5, y0: T - 0.3, y1: T + 0.3, wall: 1 });
  if (!w.rooms[i].open) out.push({ x0: d - 1.15, x1: d + 1.15, y0: T - 0.3, y1: T + 0.3, wall: 1, door: 1 });
  if (i === 0 || me.y < B - 0.3 - me.r + 0.02) out.push({ x0: -5, x1: W + 5, y0: B - 0.3, y1: B + 0.3, wall: 1 });
  else out.push({ x0: -5, x1: below - 1.15, y0: B - 0.3, y1: B + 0.3, wall: 1 }, { x0: below + 1.15, x1: W + 5, y0: B - 0.3, y1: B + 0.3, wall: 1 });
  return out;
}
export function path(w, n, vx, vy, { most = 200, h = 1 / 60, bounces = 1 } = {}) {
  const T = traits(w), o = { x: w.me.x, y: w.me.y, vx, vy, vv: len(vx, vy) }, pts = [], full = w.room ? topOf(w.room - 1) - 0.3 - T.r : 99; let sill = Math.max(full, o.y);
  const spill = w.zones.filter((z) => z.room === w.room && (z.k === 'wet' || z.k === 'foam')), belts = w.zones.filter((z) => z.room === w.room && z.k === 'belt'), box = [...walls(w, w.room, w.me), ...w.solids.filter((s) => s.room === w.room)];
  const ice = DEPTS[w.plan[w.room]].floor === 'ice' ? 0.42 : 1, air = has(w, 'balloon') ? 1.1 : 0;
  let hits = 0;
  for (let k = 0; k < most; k++) {
    let ground = ice; if (k * h >= air) { for (const z of spill) if (len(z.x - o.x, z.y - o.y) < z.r) ground = Math.min(ground, z.k === 'foam' ? 0.3 : 0.5); for (const z of belts) if (o.x > z.x0 && o.x < z.x1 && o.y > z.y0 && o.y < z.y1) o.x += z.go * 2.2 * h; } else ground *= 0.35;
    if (glide(o, T, n, ground, h) < 0.35) break;
    o.x += o.vx * h; o.y += o.vy * h;
    let hit = null; if (o.y > full) { if (o.y > sill) { o.y = sill; hit = [0, -1]; } else sill = o.y; }
    if (o.x < IN + T.r) { o.x = IN + T.r; hit = [1, 0]; } else if (o.x > W - IN - T.r) { o.x = W - IN - T.r; hit = [-1, 0]; }
    for (const s of box) { if (!s.wall && k * h < air) continue; const c = boxHit(s, o.x, o.y, T.r); if (c) { o.x += c.nx * c.deep; o.y += c.ny * c.deep; hit = [c.nx, c.ny]; } }
    if (hit) { const d = o.vx * hit[0] + o.vy * hit[1]; if (d < 0) { const was = len(o.vx, o.vy); o.vx -= (1 + T.bounce) * d * hit[0]; o.vy -= (1 + T.bounce) * d * hit[1]; o.vv *= len(o.vx, o.vy) / was; hits++; } }
    pts.push([o.x, o.y, hits]);
    if (hits > bounces || o.y < topOf(w.room) - 1) break;
  }
  return pts;
}

// ---- a step ---------------------------------------------------------------------------------------------------------
export function step(w, ctx) {
  const { seats, n, dt, rng, end } = ctx, seat = seats[0], me = w.me;
  const say = (name, data) => ctx.say(name, data);
  if (w.done) return;
  const X = { w, n, rng, say, end };

  // ---- the thumb ----
  const by = across(w, seat.stick('pull')), keys = by, down = seat.down('grip'), kick = seat.down('kick');
  if (kick) {                                               // keys: the arrows turn it, and further out is harder
    const a = w.aim?.keys ? w.aim : { keys: true, x: 0, y: 0.8 };
    let { x, y } = a; const turnBy = 1.5 * dt;
    if (keys.len > 0.1) { x += keys.x * turnBy; y += keys.y * turnBy; const l = len(x, y); if (l > 1) { x /= l; y /= l; } }
    w.aim = { keys: true, x, y };
  } else if (down) w.aim = { x: by.x, y: by.y };
  if (w.aim) { const at = Math.ceil(power(len(w.aim.x, w.aim.y)) * 8); if (at !== (w.notch ?? 0)) { if (at > 0) say('notch', { n: at }); w.notch = at; } } else w.notch = 0;
  const freed = w.aim && (w.aim.keys ? !kick : !down);
  if (freed) {
    const a = w.aim.keys ? w.aim : by.len > 0.05 ? by : w.aim, p = power(len(a.x, a.y)); w.aim = null;
    if (p > 0 && (w.pushes > 0 || w.free)) push(X, -a.x, -a.y, p);
  }

  // ---- time: the shop only moves while something rolls, and it holds its breath while a thumb is down ----
  const rolling = len(me.vx, me.vy) > 0.01 || me.z > 0;
  if (w.stop > 0) { w.stop -= dt; return; }
  if (!rolling && w.still) return;
  w.acc += dt * (w.aim ? n.breath : 1);
  while (w.acc >= SUB) { w.acc -= SUB; sub(X); }
  w.run += dt;

  // ---- at rest ----
  const slow = len(me.vx, me.vy) < 0.01 && me.z <= 0;
  if (!slow) { w.calm = 0; return; }
  w.calm += dt * (w.aim ? 0 : 1);
  const busy = w.b.some((b) => b.room === w.room && (b.vx * b.vx + b.vy * b.vy > 2.2 || b.t0 > 0)) || w.shots.length || w.cat?.queue.length;
  if (w.calm < 0.12 || (busy && w.calm < 1.1)) return;
  if (nudge(X)) { w.calm = 0; return; }
  if (w.stuck.length) { fling(X); w.calm = 0; return; }
  if (!w.still) {
    w.still = true; w.bank += w.pot; if (w.chain > w.best) w.best = w.chain;
    say('settled', { chain: w.chain, pot: w.pot, times: w.times, why: w.why, x: me.x, y: me.y, pushes: w.pushes }); w.chain = 0; w.pot = 0; w.times = 1; w.why = []; w.dom = 0; w.gifts = 0; w.next = giftAt(w, 0);
    for (const b of w.b) { b.vx = b.vy = 0; if (b.life) b.gone = true; }
    w.b = w.b.filter((b) => !b.gone);
    if (w.pushes <= 0 && !w.free) finish(X, false, end);
  }
  if (w.done) return;
}
/** On a wide screen the shop runs from left to right: right on the glass is on through the shop. */
export const across = (w, p) => (w.wide ? { x: p.y, y: -p.x, len: p.len } : p);
export const onGlass = (w, x, y) => (w.wide ? [-y, x] : [x, y]);
/** What a roll is worth: ten a thing, times how much of it was meant. */
export const worth = (w) => w.chain * 10 * w.times;
const meant = (w, more, why) => { w.times = Math.min(8, w.times + more); w.why.push(why); w.pot = worth(w); };
/** Free pushes in one roll: at 10, 33, 72, 127 ... A voucher brings all of them nearer. */
export const giftAt = (w, i) => { const v = has(w, 'voucher'); return Math.round((10 + i * 15 + i * i * 8) * (v ? 0.7 ** Math.min(v, 2) : 1)); };
export const power = (l) => clamp((l - 0.16) / 0.84, 0, 1);

function finish(X, won, end) {
  const { w } = X; w.bank += w.pot; w.pot = 0; if (w.chain > w.best) w.best = w.chain;
  const extra = won ? w.pushes * 50 + w.items.length * 100 : 0;
  w.done = { won, score: w.bank + extra, extra, bank: w.bank, best: w.best, room: w.room, rooms: w.plan.length - 1, dept: w.plan[w.room], got: w.got, pushed: w.pushed, tally: w.tally, met: Object.keys(w.met), items: w.items.map((i) => i.id), seen: w.seen, bestDom: w.bestDom, first: w.first ?? 0, rush: w.rush, daily: w.daily };
  X.say(won ? 'won' : 'shut', { x: w.me.x, y: w.me.y }); end?.(w.done);
}

function push(X, dx, dy, p) {
  const { w, n, rng, say } = X, me = w.me, l = len(dx, dy) || 1, T = traits(w), mid = !w.still;
  dx /= l; dy /= l;
  const mints = has(w, 'mints'), cola = has(w, 'cola'), gratis = w.free; 
  if (w.free) w.free = false; else w.pushes--;
  let v = (n.push * (0.28 + 0.72 * p)) * T.speed;
  if (mints && cola) { v *= 1.25; meet(X, 'colamints'); fizz(X, true); }
  me.vx = dx * v; me.vy = dy * v; me.vv = v; me.a = Math.atan2(dy, dx); me.spent = 0; w.springs = 0;
  w.still = false; w.calm = 0; w.pushed++; w.inRoom++; w.again = has(w, 'batteries');
  if (!mid) { w.chain = 0; w.pot = 0; w.times = 1; w.why = []; w.gifts = 0; w.next = giftAt(w, 0); } else if (w.why.filter((q) => q === 'again').length < 3) meant(w, 1, 'again');
  say('push', { p, mid, x: me.x, y: me.y, a: me.a, left: w.pushes, gratis });
  for (let k = 0; k < has(w, 'melon'); k++) { const a = me.a + (k ? (k % 2 ? 0.35 : -0.35) : 0); w.b.push({ id: ++w.seq, k: 'shot', x: me.x + Math.cos(a) * 1.05, y: me.y + Math.sin(a) * 1.05, vx: Math.cos(a) * v * 1.2, vy: Math.sin(a) * v * 1.2, z: 0, vz: 0, a: 0, va: 6, hit: true, room: w.room, life: K.shot.life }); }
  const up = has(w, 'balloon'); if (up && me.z <= 0) { me.vz = 4.6 + up * 0.7 + p; me.z = 0.02; me.hops = has(w, 'mattress') ? 2 + has(w, 'mattress') : 0; say('up', { x: me.x, y: me.y }); }
}

/** The kind ending of a roll: almost at the thing on the list, or almost at the open door, she gets there. */
function nudge(X) {
  const { w, say } = X, me = w.me, R = w.rooms[w.room], go = (x, y, v) => { const d = len(x - me.x, y - me.y) || 1; me.vx = ((x - me.x) / d) * v; me.vy = ((y - me.y) / d) * v; me.vv = 0; };
  const can = (x, y) => !w.solids.some((s) => s.room === w.room && boxHit(s, (x + me.x) / 2, (y + me.y) / 2, 0.45));
  if ((me.nudges ?? 0) > 2) { me.nudges = 0; return false; }
  me.nudges = (me.nudges ?? 0) + 1;
  if (R.want && !R.want.got && len(R.want.x - me.x, R.want.y - me.y) < 1.9 && can(R.want.x, R.want.y)) { go(R.want.x, R.want.y, 4.5); return true; }
  const T = topOf(w.room);
  if (R.open && len(R.door - me.x, T - me.y) < 2.6 && can(R.door, T + 0.6)) { go(R.door, T - 1.2, 6.5); return true; }
  me.nudges = 0;
  if (w.again > 0) {
    w.again--; const near = nearest(w, me.x, me.y, 9, 1)[0], to = R.want && !R.want.got && len(R.want.x - me.x, R.want.y - me.y) < 5 ? R.want : near;
    if (to) { go(to.x, to.y, 7.5); say('again', { x: me.x, y: me.y }); return true; }
  }
  return false;
}

const nearest = (w, x, y, r, count) => w.b.filter((b) => !b.hit && b.room === w.room && !K[b.k].fixed && len(b.x - x, b.y - y) < r).sort((p, q) => len(p.x - x, p.y - y) - len(q.x - x, q.y - y)).slice(0, count);
function meet(X, id) { if (X.w.met[id]) return; X.w.met[id] = 1; X.say('meet', { id, x: X.w.me.x, y: X.w.me.y }); }

/** Something is hit for the first time: it counts, and it flies. */
function knock(X, b, vx, vy, how) {
  const { w, say } = X, P = K[b.k];
  if (b.hit || b.room !== w.room) return;
  b.hit = true; w.chain++; w.pot = worth(w); w.tally[b.k] = (w.tally[b.k] ?? 0) + 1;
  const v = len(vx, vy);
  if (b.k === 'box') { b.fall = v > 0.1 ? Math.atan2(vy, vx) : b.a; b.t0 = 0.0001; b.vx = vx * 0.12; b.vy = vy * 0.12; w.dom++; if (w.dom > w.bestDom) w.bestDom = w.dom; }
  else if (!P.fixed) { b.vx = vx; b.vy = vy; b.vz = clamp(1.2 + v * 0.16, 0, 4.2) / (0.7 + P.m * 0.35); b.va = (X.rng() - 0.5) * v * 1.6; }
  say('hit', { k: b.k, x: b.x, y: b.y, n: w.chain, v, how, ang: Math.atan2(vy, vx) });
  if (b.lucky) { b.lucky = false; if (w.pushes < 9) w.pushes++; w.luck = (w.luck ?? 0) + 1; say('lucky', { x: b.x, y: b.y, left: w.pushes }); }
  // noise alone earns one push a roll, and no more
  if (w.chain >= w.next && (!w.gifts || w.times > 1)) { if (w.pushes < 9) w.pushes++; const from = w.next; w.gifts = (w.gifts ?? 0) + 1; w.next = giftAt(w, w.gifts); say('gift', { x: b.x, y: b.y, n: w.chain, from, left: w.pushes }); }
  if (w.chain % 10 === 0 && has(w, 'fireworks')) rockets(X);
  if (b.k === 'sack') { const hot = has(w, 'chilli') || w.zones.some((z) => z.k === 'fire' && len(z.x - b.x, z.y - b.y) < z.r + 1.2); if (hot) meet(X, 'dust'); say('puff', { x: b.x, y: b.y, hot }); burst(X, b.x, b.y, hot ? 3.3 : 1.7, hot ? 12 : 6, 'puff'); }
  const pops = has(w, 'popcorn');
  if (pops && how !== 'pop' && ++w.pops >= (has(w, 'chilli') ? 4 : 8)) {
    w.pops = 0; if (has(w, 'chilli')) meet(X, 'chillipop'); const far = has(w, 'honey') ? (meet(X, 'toffee'), 1.1) : 0.55;
    say('pop', { x: b.x, y: b.y }); const m = 6 + pops * 2;
    for (let i = 0; i < m; i++) { const a = (i / m) * TAU + X.rng(); w.b.push({ id: ++w.seq, k: 'pop', x: b.x, y: b.y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, z: 0.2, vz: 2.4, a: 0, va: 9, hit: true, room: w.room, life: far }); }
  }
}
function burst(X, x, y, r, p, how) {
  const { w } = X;
  for (const b of w.b) {
    if (b.room !== w.room || K[b.k].fixed) continue;
    const dx = b.x - x, dy = b.y - y, d = len(dx, dy); if (d > r + K[b.k].r) continue;
    const f = p * (1 - (d / (r + 0.6)) * 0.6), a = d > 0.01 ? Math.atan2(dy, dx) : X.rng() * TAU, m = 0.6 + K[b.k].m * 0.5;
    if (!b.hit) knock(X, b, (Math.cos(a) * f) / m, (Math.sin(a) * f) / m, how); else if (b.k !== 'box' && !b.stuck) { b.vx += (Math.cos(a) * f) / m; b.vy += (Math.sin(a) * f) / m; b.vz += 1.5; }
  }
  if (p > 8) w.stop = Math.max(w.stop, 0.045);
}
function rockets(X) {
  const { w, say } = X, me = w.me, all = nearest(w, me.x, me.y, 30, 99).reverse(), hot = has(w, 'chilli'); if (hot) meet(X, 'atonce');
  for (let i = 0; i < has(w, 'fireworks') * (hot ? 3 : 1) && all.length; i++) { const to = all[Math.floor((i * all.length) / 4)]; if (!to) break; w.shots.push({ x0: me.x, y0: me.y, x1: to.x, y1: to.y, t: -i * 0.09, long: 0.45, room: w.room }); }
  say('rocket', { x: me.x, y: me.y });
}
/** The cola goes off. */
function fizz(X, all = false) {
  const { w, say } = X, me = w.me, v = len(me.vx, me.vy) || 1, c = has(w, 'cola'); w.fizz = 0;
  if (!all) { const nv = Math.min(24, v + 7 + c * 2); me.vx *= nv / v; me.vy *= nv / v; me.vv = Math.max(me.vv ?? 0, nv); }
  const soap = has(w, 'soap'); if (soap) { meet(X, 'foam'); for (let i = 0; i < 9; i++) zone(w, { k: 'foam', x: me.x + Math.cos(i * 0.7) * (i ? 1.5 : 0), y: me.y + Math.sin(i * 0.7) * (i ? 1.5 : 0), r: 0.85, t: -1 }); }
  say('cola', { x: me.x, y: me.y, a: Math.atan2(me.vy, me.vx), big: all || !!soap }); burst(X, me.x, me.y, (soap ? 2.7 : 1.7) + (all ? 0.4 : 0), 9, 'cola');
}
function zone(w, z) {
  z.room = w.room; w.zones.push(z);
  if (w.zones.length > 90) { const i = w.zones.findIndex((q) => q.k === 'foam' || q.k === 'fire'); if (i >= 0) w.zones.splice(i, 1); }
}
function fling(X) {
  const { w, say } = X, me = w.me;
  for (const s of w.stuck) { const a = me.a + s.a; w.b.push({ id: ++w.seq, k: s.k, v: s.v, x: me.x + Math.cos(a) * (me.r + 0.1), y: me.y + Math.sin(a) * (me.r + 0.1), vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, z: 0.3, vz: 2, a: 0, va: 8, hit: true, room: w.room }); }
  w.stuck = []; me.r = CARTS[w.cart].r; say('fling', { x: me.x, y: me.y });
}

function sub(X) {
  const { w, n, rng, say } = X, me = w.me, h = SUB, T = traits(w), R = w.rooms[w.room], Ti = topOf(w.room);
  let v = len(me.vx, me.vy); const air = me.z > 0;

  // ---- the trolley ----
  if (v > 0) {
    let ground = DEPTS[R.dept].floor === 'ice' ? 0.42 : 1;
    if (!air) for (const z of w.zones) {
      if (z.room !== w.room) continue;
      if (z.k === 'belt') { if (me.x > z.x0 && me.x < z.x1 && me.y > z.y0 && me.y < z.y1) me.x += z.go * 2.2 * h; }
      else if ((z.k === 'foam' || z.k === 'wet') && len(z.x - me.x, z.y - me.y) < z.r) ground = Math.min(ground, z.k === 'foam' ? 0.3 : 0.5);
    }
    if (air) ground *= 0.35;
    v = glide(me, T, n, ground, h);
    if (v < 0.35) { me.vx = me.vy = 0; v = 0; } else me.a += turn(Math.atan2(me.vy, me.vx) - me.a) * Math.min(1, 14 * h);
    me.x += me.vx * h; me.y += me.vy * h; me.spent += v * h;
  }
  if (me.z > 0 || me.vz > 0) {
    me.vz -= 9.5 * h; me.z += me.vz * h;
    if (has(w, 'melon') && has(w, 'balloon') && (me.lay += h) > 0.26) { me.lay = 0; meet(X, 'bombs'); say('bomb', { x: me.x, y: me.y }); burst(X, me.x, me.y, 1.35, 7, 'bomb'); }
    if (me.z <= 0) {
      me.z = 0; const hard = has(w, 'balloon'), more = me.hops > 0 && v > 2; say('land', { x: me.x, y: me.y, more }); burst(X, me.x, me.y, 1.45 + hard * 0.35, 8, 'land');
      if (more) { me.hops--; meet(X, 'boing'); me.vz = 4.2; me.z = 0.02; } else me.vz = 0;
    }
  }
  // walls and shelves
  let bump = 0, bx = 0, by = 0;
  const hitWall = (nx, ny, s) => {
    const d = me.vx * nx + me.vy * ny, was = len(me.vx, me.vy); if (d >= 0) return;
    me.vx -= (1 + T.bounce) * d * nx; me.vy -= (1 + T.bounce) * d * ny; if (-d > bump) { bump = -d; bx = nx; by = ny; w.last = s?.id ?? 0; }
    const s2 = len(me.vx, me.vy); if (s2 > 23) { me.vx *= 23 / s2; me.vy *= 23 / s2; }
    me.vv = (me.vv ?? was) * Math.min(23, s2) / (was || 1);
  };
  if (me.x < IN + me.r) { me.x = IN + me.r; hitWall(1, 0); } else if (me.x > W - IN - me.r) { me.x = W - IN - me.r; hitWall(-1, 0); }
  for (const s of walls(w, w.room, me)) { const c = boxHit(s, me.x, me.y, me.r); if (c) { me.x += c.nx * c.deep; me.y += c.ny * c.deep; hitWall(c.nx, c.ny, s); } }
  if (w.room) {                                             // the way in is one way: she can come through it, never go back out of it
    const full = topOf(w.room - 1) - 0.3 - me.r; me.sill ??= Math.max(full, me.y);
    if (me.y <= full) me.sill = full; else if (me.y > me.sill) { me.y = me.sill; hitWall(0, -1); } else me.sill = me.y;
  }
  if (me.z < 0.6) for (const s of w.solids) { if (s.room !== w.room) continue; const c = boxHit(s, me.x, me.y, me.r); if (c) { me.x += c.nx * c.deep; me.y += c.ny * c.deep; hitWall(c.nx, c.ny, s); } }
  if (bump > 2.2) bumped(X, bump, bx, by);
  v = len(me.vx, me.vy);

  // the open door draws her in, and the thing on the list as well
  const kind = w.room ? 1 : 1.9;                            // the way in is for slow hands: everything there comes easier
  if (R.open && me.y < Ti + 2.6 * kind && Math.abs(me.x - R.door) < 1.9 * kind && v > 0.5 && me.vy < 3) { me.vx += clamp((R.door - me.x) * 26, -26, 26) * kind * h; me.vy -= 9 * kind * h; }
  if (me.y < Ti - 0.35) enter(X);
  const want = R.want;
  if (want && !want.got && len(want.x - me.x, want.y - me.y) < me.r + 0.55 && me.z < 1.1) got(X, want);
  for (const s of w.stands) if (s.open && s.room === w.room && me.z < 1.1 && len(s.x - me.x, s.y - me.y) < me.r + (w.room ? 0.55 : 1.3)) { for (const q of w.stands) if (q.room === s.room) q.open = false; s.taken = true; if (w.room) meant(w, 1, 'item'); take(w, s.item, say); warm(X); offer(w, w.room + 1, rng); }

  // ---- what is in the trolley does its work while she rolls ----
  if (v > 0.6) working(X, v, h);
  if (w.cat?.queue.length) { w.cat.t -= h; if (w.cat.t <= 0) { const b = w.b.find((q) => q.id === w.cat.queue[0]); w.cat.queue.shift(); w.cat.t = 0.085; if (b && !b.hit) { const a = Math.atan2(b.y - w.cat.y, b.x - w.cat.x); w.cat.x = b.x; w.cat.y = b.y; knock(X, b, Math.cos(a) * 5, Math.sin(a) * 5, 'cat'); } } } else w.cat = null;
  for (const s of w.shots) { s.t += h; if (s.t > s.long) { s.gone = true; say('bang', { x: s.x1, y: s.y1 }); burst(X, s.x1, s.y1, 1.7, 9, 'rocket'); } }
  if (w.shots.some((s) => s.gone)) w.shots = w.shots.filter((s) => !s.gone);

  // ---- everything else ----
  goods(X, h, v);
  let old = false;
  for (const z of w.zones) if (z.t > 0) { z.t -= h; if (z.t <= 0) { z.gone = old = true; } }
  if (old) w.zones = w.zones.filter((z) => !z.gone);
}

function bumped(X, bump, nx, ny) {
  const { w, say } = X, me = w.me;
  say('bump', { v: bump, x: me.x - nx * me.r, y: me.y - ny * me.r, nx, ny, soft: !!has(w, 'mattress'), id: w.last });
  w.springs = (w.springs ?? 0) + 1;
  if (bump < 3.5) return;
  if (has(w, 'cola') && ++w.fizz >= 3) fizz(X); else if (has(w, 'cola')) say('fizz', { n: w.fizz });
  const cats = has(w, 'cat');
  if (cats && !w.cat) { const wild = has(w, 'kipper'); if (wild) meet(X, 'catfish'); const q = nearest(w, me.x, me.y, wild ? 7 : 4.5, cats * (wild ? 7 : 3)); if (q.length) { w.cat = { x: me.x, y: me.y, t: 0.05, queue: q.map((b) => b.id) }; say('cat', { x: me.x, y: me.y }); } }
  const peas = has(w, 'peas');
  if (peas && w.b.filter((b) => b.k === 'pea').length < 36) { say('peas', { x: me.x, y: me.y }); for (let i = 0; i < 5 + peas * 2; i++) { const a = Math.atan2(ny, nx) + (X.rng() - 0.5) * 2.4, s = 5 + X.rng() * 6; w.b.push({ id: ++w.seq, k: 'pea', x: me.x + nx * 0.2, y: me.y + ny * 0.2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 0.3, vz: 1.5 + X.rng(), a: 0, va: 0, hit: true, room: w.room, life: K.pea.life }); } }
}

function working(X, v, h) {
  const { w, rng, say } = X, me = w.me, cx = Math.cos(me.a), cy = Math.sin(me.a), low = me.z < 0.6;
  const live = w.b.filter((b) => !b.hit && b.room === w.room && !K[b.k].fixed);
  const chilli = has(w, 'chilli'), soap = has(w, 'soap');
  if (low && (chilli || soap) && (me.lay += v * h) > 0.42) {
    me.lay = 0; const x = me.x - cx * 0.7, y = me.y - cy * 0.7;
    if (soap) zone(w, { k: 'foam', x, y, r: 0.5 + soap * 0.12, t: -1 });
    if (chilli && me.spent < 7 + chilli * 4) { if (soap) { meet(X, 'fizzle'); say('steam', { x, y }); } else { zone(w, { k: 'fire', x, y, r: 0.42 + chilli * 0.08, t: 1.9 }); } }
  }
  const mag = has(w, 'magnet');
  if (mag) { const reach = 2 + mag * 0.7; for (const b of w.b) if (b.room === w.room && K[b.k].metal && !(b.hit && b.k !== 'cart' && v < 5)) { const dx = me.x - b.x, dy = me.y - b.y, d = len(dx, dy); if (d < reach && d > me.r + 0.1) { const f = (34 / (d + 0.4)) * h; if (!b.hit) { b.pulled = true; } b.vx += (dx / d) * f; b.vy += (dy / d) * f; if (b.k === 'cart' && !b.hit) meet(X, 'train'); } } }
  const bread = has(w, 'baguette');
  if (bread && low) { const side = 1.05 + bread * 0.25, hot = !!chilli; for (const b of live) { const dx = b.x - me.x, dy = b.y - me.y, f = dx * cx + dy * cy, s = -dx * cy + dy * cx; if (Math.abs(f) < 0.32 && Math.abs(s) < side + K[b.k].r && !b.hit) { if (hot) { meet(X, 'toast'); zone(w, { k: 'fire', x: b.x, y: b.y, r: 0.5, t: 1.2 }); } const m = 0.7 + K[b.k].m * 0.4, o = Math.sign(s) * 0.35; knock(X, b, ((cx * 0.8 - cy * o) * v) / m, ((cy * 0.8 + cx * o) * v) / m, 'bread'); } } }
  const blow = has(w, 'dryer');
  if (blow) { w.blow -= h; const reach = 2.1 + blow * 0.7 + (chilli ? 0.6 : 0); for (const b of w.b) { if (b.room !== w.room || K[b.k].fixed || b.stuck || b.k === 'shot') continue; const dx = b.x - me.x, dy = b.y - me.y, d = len(dx, dy); if (d > reach || d < 0.2 || (dx * cx + dy * cy) / d < 0.82) continue; if (!b.hit) { if (w.blow <= 0) { w.blow = 0.05; if (chilli) { meet(X, 'flamer'); zone(w, { k: 'fire', x: b.x, y: b.y, r: 0.5, t: 1.1 }); } knock(X, b, cx * 9, cy * 9, 'blow'); } } else { b.vx += cx * 26 * h; b.vy += cy * 26 * h; } } }
  const radio = has(w, 'radio');
  if (radio && (w.beat += h) > 0.46) { w.beat = 0; const loud = has(w, 'batteries'); if (loud) meet(X, 'louder'); const r = Math.min(2.8, (1.15 + radio * 0.25 + w.chain * 0.02) * (loud ? 1.45 : 1)); say('beat', { x: me.x, y: me.y, r }); burst(X, me.x, me.y, r, 4.5, 'beat'); }
  const hen = w.items.find((i) => i.id === 'egg' && i.hen);
  if (hen && (w.hen.t -= h) <= 0) { const chased = has(w, 'cat'); if (chased) meet(X, 'henrun'); w.hen.t = (chased ? 0.16 : 0.36) / hen.n; const b = nearest(w, me.x, me.y, chased ? 3.4 : 2.2, 1)[0]; if (b) { const a = Math.atan2(b.y - me.y, b.x - me.x); w.hen.x = b.x; w.hen.y = b.y; say('peck', { x: b.x, y: b.y }); knock(X, b, Math.cos(a) * 4, Math.sin(a) * 4, 'hen'); } }
}
function warm(X) { const { w } = X, egg = w.items.find((i) => i.id === 'egg' && !i.hen); if (egg && (has(w, 'chilli') || egg.age >= 2)) { egg.hen = true; if (egg.age < 2) meet(X, 'hatch'); X.say('hatch', { x: w.me.x, y: w.me.y }); } }

function goods(X, h, mv) {
  const { w, rng, say } = X, me = w.me, all = w.b, T = traits(w), room = w.room, C = CARTS[w.cart];
  const honey = has(w, 'honey'), stinks = has(w, 'kipper'), dance = has(w, 'radio');
  const box = w.solids, wl = walls(w, room, me); let gone = false;
  const fires = w.zones.filter((z) => z.k === 'fire' && z.room === room), belts = w.zones.filter((z) => z.k === 'belt' && z.room === room);
  // the trolley against each thing
  if (me.z < 0.6) for (const b of all) {
    if (b.room !== room || b.flat || b.gone) continue; const P = K[b.k], r = (b.r ?? P.r) + me.r; if (b.life && b.k !== 'shot') continue;
    const dx = b.x - me.x, dy = b.y - me.y; if (Math.abs(dx) > r || Math.abs(dy) > r || b.z > 0.75) continue; const d = len(dx, dy); if (d >= r) continue;
    const nx = d > 1e-4 ? dx / d : 1, ny = d > 1e-4 ? dy / d : 0, rel = (me.vx - b.vx) * nx + (me.vy - b.vy) * ny;
    if (P.fixed) { me.x = b.x - nx * r; me.y = b.y - ny * r; const o = me.vx * nx + me.vy * ny; if (o > 0) { me.vx -= (1 + P.e) * o * nx; me.vy -= (1 + P.e) * o * ny; const s = len(me.vx, me.vy), to = clamp(s + 2.5, 0, 20); me.vx *= to / (s || 1); me.vy *= to / (s || 1); say('drum', { x: b.x, y: b.y, id: b.id }); knock(X, b, 0, 0, 'me'); if (o > 3.5 && !w.done) bumped(X, o, -nx, -ny); } continue; }
    const push = r - d; b.x += nx * push; b.y += ny * push;
    if (rel > 0) {
      const j = ((1 + 0.55) * rel) / (1 / C.m + 1 / P.m), bvx = b.vx + (j / P.m) * nx + me.vx * 0.12, bvy = b.vy + (j / P.m) * ny + me.vy * 0.12;
      // she keeps more of her speed than is right: it's more fun. And light things only slow her: melons, sacks, people and drums turn her
      { const v = len(me.vx, me.vy) || 1, fx = me.vx / v, fy = me.vy / v, ix = -(j / C.m) * nx * 0.42, iy = -(j / C.m) * ny * 0.42, on = ix * fx + iy * fy, off = ix * -fy + iy * fx, turns = P.fixed ? 1 : clamp((P.m - 1) / 1.6, 0, 0.7); me.vx += fx * on - fy * off * turns; me.vy += fy * on + fx * off * turns; if (P.fixed) me.vv = Math.max(me.vv ?? 0, len(me.vx, me.vy)); }
      if (!b.hit && rel > 0.8) {
        if (honey && b.k !== 'box' && b.k !== 'shopper' && b.k !== 'letter' && w.stuck.length < 6 * honey + (has(w, 'magnet') ? 8 : 0)) {
          if (has(w, 'magnet')) meet(X, 'honeymag'); knock(X, b, 0, 0, 'honey'); b.gone = gone = true; w.stuck.push({ k: b.k, v: b.v ?? 0, a: Math.atan2(ny, nx) - me.a }); me.r = Math.min(C.r + 0.62, me.r + 0.055);
        } else knock(X, b, bvx, bvy, 'me');
      } else if (b.k !== 'box') { b.vx = bvx; b.vy = bvy; }
    }
  }
  for (const b of all) {
    const P = K[b.k]; if (P.fixed || b.gone) continue;
    if (b.life !== undefined) { b.life -= h; if (b.life <= 0) { b.gone = gone = true; continue; } }
    if (b.room !== room) continue;
    if (b.t0 > 0) {                                          // a box going down, and taking the next with it
      b.t0 += h;
      if (!b.flat && b.t0 > 0.055) { b.flat = true; for (const o of all) if (o.k === 'box' && !o.hit && o.room === room) { const dx = o.x - b.x, dy = o.y - b.y, d = len(dx, dy); if (d < 0.98 && dx * Math.cos(b.fall) + dy * Math.sin(b.fall) > d * 0.35) knock(X, o, dx / d * 5, dy / d * 5, 'fall'); } }
      if (b.t0 > 0.3) b.t0 = 0;
    }
    if (!b.hit) {
      if (b.k === 'shopper' && mv > 0.6) {
        const dx = b.x - me.x, dy = b.y - me.y, d = len(dx, dy);
        if (stinks && d < 2.6 + stinks) { b.vx = (dx / d) * 5; b.vy = (dy / d) * 5; b.flee = 1; }
        else { b.flee = 0; b.vx = dance ? 0 : b.go * 0.75; b.vy = 0; if (Math.abs(b.x - b.home) > 1.3) b.go = b.x > b.home ? -1 : 1; }
      } else if (b.k === 'crab' && mv > 0.6) { b.vx = b.go * 1.5; b.vy = 0; }
      else if (b.k === 'shopper' || b.k === 'crab') { b.vx *= 0.9; b.vy *= 0.9; }
      for (const z of fires) if (len(z.x - b.x, z.y - b.y) < z.r + P.r) { const a = rng() * TAU; knock(X, b, Math.cos(a) * 2.4, Math.sin(a) * 2.4, 'fire'); break; }
    }
    const v = len(b.vx, b.vy);
    if (b.z > 0 || b.vz > 0) { b.vz -= 14 * h; b.z += b.vz * h; if (b.z <= 0) { b.z = 0; b.vz = b.vz < -2 ? -b.vz * 0.35 : 0; } }
    for (const z of belts) if (b.x > z.x0 && b.x < z.x1 && b.y > z.y0 && b.y < z.y1) b.x += z.go * 1.1 * h;
    if (v < 0.02) { if (v) b.vx = b.vy = 0; continue; }
    if (b.hit || (b.k !== 'shopper' && b.k !== 'crab')) { const nv = Math.max(0, v - (P.d * v + P.g) * (DEPTS[w.rooms[room].dept].floor === 'ice' ? 0.4 : 1) * h); b.vx *= nv / v; b.vy *= nv / v; b.a += b.va * h; b.va *= 1 - 1.5 * h; }
    b.x += b.vx * h; b.y += b.vy * h;
    const r = b.r ?? P.r, bounce = (nx, ny) => { const d = b.vx * nx + b.vy * ny; if (d < 0) { if (d < -6) say('knock', { k: b.k, x: b.x, y: b.y, v: -d }); b.vx -= (1 + P.e) * d * nx; b.vy -= (1 + P.e) * d * ny; if (!b.hit && b.go) b.go = -b.go; } };
    if (b.x < IN + r) { b.x = IN + r; bounce(1, 0); } else if (b.x > W - IN - r) { b.x = W - IN - r; bounce(-1, 0); }
    for (const s of wl) { const c = boxHit(s, b.x, b.y, r); if (c) { b.x += c.nx * c.deep; b.y += c.ny * c.deep; bounce(c.nx, c.ny); } }
    if (b.z < 0.7) for (const s of box) { if (s.room !== room) continue; const c = boxHit(s, b.x, b.y, r); if (c) { b.x += c.nx * c.deep; b.y += c.ny * c.deep; bounce(c.nx, c.ny); } }
    // what moves against what stands
    if (b.flat) continue;
    for (const o of all) {
      if (o === b || o.room !== room || o.flat || o.gone || (b.life && o.life)) continue;
      const q = r + (o.r ?? K[o.k].r), dx = o.x - b.x, dy = o.y - b.y; if (dx > q || dx < -q || dy > q || dy < -q || Math.abs(o.z - b.z) > 0.8) continue;
      const d = len(dx, dy); if (d >= q || d < 1e-5) continue;
      const nx = dx / d, ny = dy / d, rel = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny, O = K[o.k], over = q - d, share = O.fixed ? 0 : P.m / (P.m + O.m);
      b.x -= nx * over * (1 - share); b.y -= ny * over * (1 - share); o.x += nx * over * share; o.y += ny * over * share;
      if (rel <= 0) continue;
      const j = ((1 + Math.min(P.e, O.e)) * rel) / (1 / P.m + 1 / O.m), ox = o.vx + (j / O.m) * nx, oy = o.vy + (j / O.m) * ny;
      b.vx -= (j / P.m) * nx; b.vy -= (j / P.m) * ny;
      if (!o.hit && rel > 1.1 && (b.hit || b.flee || b.pulled)) knock(X, o, ox, oy, b.k === 'pop' ? 'pop' : 'on');
      else if (!O.fixed && o.k !== 'box') { o.vx = ox; o.vy = oy; }
    }
  }
  if (gone) w.b = all.filter((b) => !b.gone);
}

function got(X, want) {
  const { w, n, say } = X, R = w.rooms[w.room];
  want.got = true; meant(w, 2, 'list');
  if (R.dept === 'tills') { say('got', { k: want.k, x: want.x, y: want.y, last: true }); finish(X, true, X.end); return; }
  R.open = true; w.got++; if (w.inRoom <= 1) w.first = (w.first ?? 0) + 1;
  const more = Math.max(1, n.gift - (w.room > 1 ? 1 : 0) - (w.room > 3 ? 1 : 0) - (w.rush ? 1 : 0)); w.pushes = Math.min(9, w.pushes + more);
  say('got', { k: want.k, x: want.x, y: want.y, left: w.pushes, more }); say('open', { x: R.door, y: topOf(w.room) });
}
function enter(X) {
  const { w, rng, say } = X, me = w.me;
  if (w.stuck.length) { for (const s of w.stuck) s.old = true; }
  if (w.room) meant(w, 1, 'door');
  w.room++; w.inRoom = 0; me.sill = Math.max(me.y, topOf(w.room - 1) - 0.3 - me.r); w.free = has(w, 'mints') > 0; me.nudges = 0;
  for (const it of w.items) it.age++; warm(X);
  if (me.vy > -7) me.vy = -7; if (Math.abs(me.vx) > 5) me.vx = Math.sign(me.vx) * 5;
  w.b = w.b.filter((b) => b.room >= w.room - 1); w.solids = w.solids.filter((s) => s.room >= w.room - 1); w.zones = w.zones.filter((z) => z.room >= w.room); w.stands = w.stands.filter((s) => s.room >= w.room - 1);
  for (const b of w.b) if (b.room < w.room) { b.vx = b.vy = 0; b.z = 0; b.vz = 0; }
  build(w, w.room + 1, rng);
  say('room', { i: w.room, dept: w.plan[w.room], x: me.x, y: me.y });
}
