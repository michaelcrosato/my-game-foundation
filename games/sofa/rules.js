// The rules: a grid as wide as the sofa. Things fall straight down and stay. Where there is light you can build,
// and there is light where somebody lives. Plain data in, plain data out.
import { W, H, KINDS, MEETINGS, FOLK, FIRST, THEN, FINDS, HOURS, LAST, START, has, isHome, sizeOf } from './things.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SUN = { x: 21, y: 0, r: 13, up: 0.55, kind: 'sun', id: -1 };        // the light that falls in from above, at the start

export function begin({ rng, options }) {
  if (options.town) { const w = JSON.parse(JSON.stringify(options.town)); w.t0 = 0; w.finale = 0; w.over = false; w.gift ??= null; w.dry ??= 0; survey(w, () => {}); return w; }
  const w = {
    me: { x: 21, y: 9 }, sel: 0, rot: 0, tray: START.map((kind) => ({ kind })), fill: [0, 0, 0, 0], bag: ['matchbox', 'cup', 'book', 'matchbox'], open: [...START],
    pieces: [], next: 1, waiting: [], pool: THEN.map((l) => rng.shuffle(l)), housed: [], met: {}, finds: [], lamps: [], lit: [], top: 0, hour: 0, visit: null,
    due: 0, coming: [], t: 0, hurry: 0, drops: 0, lodgers: 0, finale: 0, over: false, tall: 0, look: rng.int(4), version: 0, dark: 0, ask: null, gift: null, dry: 0,
  };
  for (const who of FIRST) arrive(w, who);
  const spots = rng.shuffle([[5, 12], [36, 11], [13, 21], [31, 24], [6, 31], [38, 36], [20, 42], [27, 13]]);
  Object.keys(FINDS).forEach((kind) => { const [x, y] = FINDS[kind].at ?? spots.pop(); w.finds.push({ kind, x, y, seen: 0 }); });
  survey(w, () => {});
  return w;
}
function arrive(w, who) { w.waiting.push({ who, t: w.t }); for (const k of FOLK[who].needs) if (!w.open.includes(k)) w.open.push(k); }

// ---- looking about ----
export function look(w, extra = null) {
  const all = extra ? [...w.pieces, extra] : w.pieces, grid = new Int32Array(W * (H + 8)), byId = new Map();
  for (const p of all) { byId.set(p.id, p); for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) grid[y * W + x] = p.id; }
  const cell = (x, y) => (x < 0 || x >= W || y < 0 || y >= H + 8 ? 0 : grid[y * W + x]), known = new Map();
  const over = (p, dir) => { const out = new Set(); for (let x = p.x; x < p.x + p.w; x++) for (let y = dir > 0 ? p.y + p.h : p.y - 1; y >= 0 && y < H + 8; y += dir) { const id = cell(x, y); if (id && id !== p.id) out.add(id); } return [...out].map((i) => byId.get(i)); };
  const q = {
    all, cell, byId, homes: all.filter(isHome), top: all.reduce((m, p) => Math.max(m, isHome(p) ? p.y + p.h : 0), 0),
    free: (x, y) => x >= 0 && x < W && y >= 0 && !cell(x, y),
    /** All that touches it: standing on it, under it, or beside it with no more than a finger between. */
    near(p) {
      let n = known.get(p.id); if (n) return n;
      n = all.filter((o) => { if (o.id === p.id) return false; const dx = Math.max(p.x - (o.x + o.w), o.x - (p.x + p.w)), dy = Math.max(p.y - (o.y + o.h), o.y - (p.y + p.h)); return (dx <= 1 && dy < 0) || (dy === 0 && dx < 0); });
      known.set(p.id, n); return n;
    },
    above: (p) => over(p, 1), below: (p) => over(p, -1),
    under(p) { const out = new Set(); if (p.y > 0) for (let x = p.x; x < p.x + p.w; x++) { const id = cell(x, p.y - 1); if (id) out.add(id); } return [...out].map((i) => byId.get(i)); },
    /** The next house to the right with nothing between: 2 to 9 fingers away, at a height where both have a wall. */
    across(p) {
      for (let y = p.y + p.h - 1; y >= p.y; y--) { if (y < 1) continue; let gap = 0, x = p.x + p.w; while (gap < 11 && q.free(x, y)) { x++; gap++; } if (gap < 2 || gap > 9) continue; const o = byId.get(cell(x, y)); if (o && isHome(o)) return o; }
      return null;
    },
  };
  return q;
}
const placesOf = (p, q) => { const out = {}; for (const [name, m] of Object.entries(MEETINGS)) if (has(p, m.host)) { const o = m.test(p, q); if (o) out[name] = o.id; } return out; };

/** What a thing would do if it came down here: which meetings, and who would move in. For the player's hint and for the robots. */
export function foresee(w, item, x, y, width, height) {
  const e = { id: 1e6, kind: item.kind, x, y, w: width, h: height, places: {}, who: item.who ?? null }, q = look({ pieces: w.pieces }, e), meets = [], kept = new Map();
  const touched = [e, ...q.near(e)]; if (isHome(e)) for (const h of q.homes) if (h.id !== e.id && q.across(h)?.id === e.id) touched.push(h);
  for (let round = 0; round < 2; round++) for (const p of touched) {
    const was = kept.get(p) ?? p.places; if (!kept.has(p)) kept.set(p, was);
    p.places = { ...was, ...placesOf(p, q) };
    if (round) for (const name in p.places) if (was[name] === undefined) meets.push({ name, id: p.id });
  }
  const folk = [];
  for (const { who, t } of w.waiting) { const h = [e, ...q.homes].find((o) => isHome(o) && !o.who && (!FOLK[who].since || o === e || o.born >= t) && !folk.some((f) => f.id === o.id) && FOLK[who].test(o, q)); if (h) folk.push({ who, id: h.id }); }
  for (const [p, was] of kept) if (p !== e) p.places = was;
  return { meets, folk };
}

/** Looks the whole town over: who has met whom, and how far the light goes. */
export function survey(w, say) {
  const q = look(w), was = new Map(w.pieces.map((p) => [p.id, p.places]));
  for (let round = 0; round < 2; round++) for (const p of w.pieces) p.places = { ...(round ? p.places : {}), ...placesOf(p, q) };
  for (const p of w.pieces) for (const name in p.places) if (was.get(p.id)?.[name] === undefined) {
    const first = !w.met[name]; w.met[name] = (w.met[name] ?? 0) + 1;
    say('met', { kind: name, id: p.id, with: p.places[name], first, x: p.x + p.w / 2, y: p.y + p.h / 2 });
  }
  w.top = q.top; w.lamps = [SUN];
  for (const p of w.pieces) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, half = Math.max(p.w, p.h) / 2; let r = 0, up = 1.5, kind = 'home';
    if (p.who) { r = 6 + half; } else if (p.lodger) { r = 3 + half; up = 1.7; }
    if (KINDS[p.kind].lamp) { r = Math.max(r, KINDS[p.kind].lamp); up = 1.25; kind = 'gift'; }
    if (has(p, 'fire')) { r = Math.max(r, 6.5); kind = 'fire'; }
    for (const name in p.places) { const m = MEETINGS[name]; if (m.r > r) { r = m.r; kind = name; up = 1.35; } }
    if (r) w.lamps.push({ x: cx, y: cy, r, up: Math.min(up, r / (p.h / 2 + 1.2)), kind, id: p.id });
    if (p.places.beanstalk !== undefined) w.lamps.push({ x: cx, y: p.y + 9, r: 6, up: 1.2, kind: 'beanstalk', id: p.id });
  }
  const lit = new Array(W * H).fill(0);
  for (const l of w.lamps) for (let y = Math.max(0, Math.floor(l.y - l.r)); y < Math.min(H, l.y + l.r); y++) for (let x = Math.max(0, Math.floor(l.x - l.r)); x < Math.min(W, l.x + l.r); x++) {
    const dx = x + 0.5 - l.x, dy = (y + 0.5 - l.y) * (y > l.y ? l.up : 1); if (dx * dx + dy * dy <= l.r * l.r) lit[y * W + x] = 1;
  }
  if (w.hour >= LAST) for (let i = (H - 4) * W; i < H * W; i++) lit[i] = 1;     // the glow over the edge
  w.lit = lit; w.version++;
  for (const f of w.finds) if (!f.seen && lit[f.y * W + f.x]) { f.seen = w.t || 0.01; w.bag.unshift(...FINDS[f.kind].gives); for (const k of FINDS[f.kind].gives) if (!w.open.includes(k)) w.open.push(k); say('found', { kind: f.kind, x: f.x, y: f.y }); }
  return q;
}

// ---- where a thing would come down ----
export function landing(w, item, rot, mx, my) {
  const [pw, ph] = sizeOf(item.kind, rot), x = clamp(Math.round(mx - pw / 2), 0, W - pw), q = w.grid?.version === w.version && w.grid.n === w.pieces.length ? w.grid.q : null;
  const g = q ?? look(w); if (!q) Object.defineProperty(w, 'grid', { value: { version: w.version, n: w.pieces.length, q: g }, enumerable: false, configurable: true, writable: true });
  const clear = (y) => { for (let i = 0; i < pw; i++) for (let j = 0; j < ph; j++) if (!g.free(x + i, y + j)) return false; return true; };
  let y = clamp(Math.round(my - ph / 2), 0, H + 2);
  while (y < H + 2 && !clear(y)) y++;                      // never inside another: on top of it
  const room = clear(y); while (room && y > 0 && clear(y - 1)) y--;
  let bright = 0; for (let i = 0; i < pw; i++) if (y >= H || w.lit[y * W + x + i]) bright++;       // it has to stand in the light
  return { x, y, w: pw, h: ph, lit: room && (bright * 2 >= pw || !!KINDS[item.kind].lamp) && y + ph <= H + 4, full: !room || y + ph > H + 4 };
}

/** Where it really comes down. Over the dark it isn't refused: it drifts to the nearest place where there's light. */
export function aim(w, item, rot, mx, my) {
  const at = landing(w, item, rot, mx, my); if (at.lit) return at; let best = null;
  for (const top of [my, H + 2]) { for (let d = 1; d < W; d++) { if (best && d > best.far) break; for (const s of [1, -1]) { const a = landing(w, item, rot, clamp(mx + s * d, 0, W), top), far = d + Math.abs(a.y - at.y) * 0.5; if (a.lit && (!best || far < best.far)) best = { ...a, far, moved: d }; } } if (best) return best; }
  return at;
}

function next(w, rng) {
  const held = w.tray.filter(Boolean).map((i) => i.kind), count = (k) => held.filter((x) => x === k).length, about = (k) => w.pieces.filter((p) => p.kind === k).length;
  const homes = held.some((k) => KINDS[k].tags.includes('home')), want = w.waiting.flatMap(({ who }) => FOLK[who].needs).filter((k) => !held.includes(k)).sort((a, b) => about(a) - about(b));
  if (w.dry > 5 && !held.some((k) => has({ kind: k }, 'fire')) && rng() < 0.5) return { kind: 'candle' };      // stuck is mostly dark
  // nobody has moved in for a while: what somebody on the step is waiting for comes before all else
  if (w.bag.length && !(want.length && w.dry > 1 && rng() < 0.6)) return { kind: w.bag.shift(), fresh: true };
  if (rng() < 0.55 || w.dry > 1) {                         // and at any time it turns up sooner than it should
    if (want.length) return { kind: want[rng.chance(0.7) ? 0 : rng.int(want.length)] };
  }
  const list = w.open.filter((k) => count(k) < 2 && (homes || KINDS[k].tags.includes('home')));
  return { kind: rng.weighted((list.length ? list : ['matchbox']).map((k) => [k, KINDS[k].odds / (1 + count(k) * 2)])) };
}

export function step(w, { seats, n, dt, rng, say, offer, end }) {
  w.t += dt;
  const s = seats[0], p = s.point('point'); let slot = null;
  if (p) { const at = p.at ?? { x: p.x * W, y: (1 - p.y) * (H + 4) }; if (at.slot != null) slot = at.slot; w.me.x = clamp(at.x, 0, W); w.me.y = clamp(at.y, 0, H + 3); }
  w.over = slot;
  // the four things to hand
  for (let i = 0; i < 4; i++) if (!w.tray[i] && w.t >= w.fill[i]) { w.tray[i] = next(w, rng); say('fell', { kind: w.tray[i].kind, slot: i, fresh: !!w.tray[i].fresh }); if (!w.tray[w.sel]) { w.sel = i; w.rot = 0; } }
  const turnTo = (i) => { if (i !== w.sel && w.tray[i]) { w.sel = i; w.rot = 0; say('pick', { kind: w.tray[i].kind, slot: i }); } };
  if (s.pressed('next')) for (let k = 1; k < 4; k++) if (w.tray[(w.sel + k) % 4]) { turnTo((w.sel + k) % 4); break; }
  if (s.pressed('before')) for (let k = 3; k > 0; k--) if (w.tray[(w.sel + k) % 4]) { turnTo((w.sel + k) % 4); break; }
  const held = () => w.tray[w.sel];
  if (s.pressed('turn') && held()) { if (KINDS[held().kind].turn) { w.rot = 1 - w.rot; say('turn', { rot: w.rot }); } else say('stiff'); }
  // a present hangs from upstairs: nothing else goes on until one of the two is taken
  if (w.gift) {
    offer(0, 'lift', null); offer(0, 'turn', null);
    if (s.pressed('drop') && slot == null && w.t > w.gift.t + 2.6) {
      const i = Math.abs(w.me.x - w.gift.x[0]) <= Math.abs(w.me.x - w.gift.x[1]) ? 0 : 1, kind = w.gift.pair[i], to = !held()?.who ? w.sel : Math.max(0, w.tray.findIndex((o) => !o?.who));
      if (w.tray[to]) w.bag.unshift(w.tray[to].kind); w.sel = to; w.rot = 0; w.tray[to] = { kind, hue: 0 }; say('present', { kind, x: w.gift.x[i], side: i, slot: to, pair: w.gift.pair, spots: w.gift.x }); w.gift = null;
    }
  } else {
  // pick something up again, with whoever lives in it
  const under = pieceAt(w, w.me.x, w.me.y);
  offer(0, 'lift', under ? 'Lift' : w.drops > 3 && held() && !held().who && !has(held(), 'gift') ? 'Swap' : null); offer(0, 'turn', held() && KINDS[held().kind].turn ? 'Turn' : null);
  if (s.pressed('lift') && slot == null) {
    const to = !held()?.who ? w.sel : w.tray.findIndex((i) => !i?.who);        // a house with somebody in it is never let go of
    if (under && to >= 0) {
      w.pieces.splice(w.pieces.indexOf(under), 1); if (w.tray[to]) w.bag.unshift(w.tray[to].kind);
      w.sel = to; w.tray[to] = { kind: under.kind, who: under.who, lodger: under.lodger, hue: under.hue }; w.rot = under.rot;
      settle(w); w.due = w.t + 0.05; w.version++; say('lift', { kind: under.kind, id: under.id });
    } else if (held() && !held().who && !has(held(), 'gift') && !w.coming.some((c) => c.id)) {        // over nothing: back under the sofa with it, and something else comes
      say('swap', { kind: held().kind, slot: w.sel }); w.tray[w.sel] = null; w.fill[w.sel] = w.t + n.refill; w.rot = 0;
    } else say('stiff');
  }
  if (s.pressed('drop')) {
    if (slot != null) turnTo(slot);
    else if (held()) {
      const item = held(), at = aim(w, item, w.rot, w.me.x, w.me.y);
      if (!at.lit) { w.dark = w.t; say('dark', { x: at.x + at.w / 2, y: at.y + at.h / 2, full: at.full }); }
      else {
        const one = { id: w.next++, kind: item.kind, rot: KINDS[item.kind].turn ? w.rot : 0, x: at.x, y: at.y, w: at.w, h: at.h, fy: Math.max(at.y, w.me.y - at.h / 2), vy: 0, t: 0, down: false, hue: item.hue ?? rng.int(4), who: item.who ?? null, lodger: !!item.lodger, born: w.t, places: {} };
        w.pieces.push(one); w.tray[w.sel] = null; w.fill[w.sel] = w.t + n.refill; w.rot = 0; w.drops++; w.dry++; w.version++;
        for (let k = 1; k < 4; k++) if (w.tray[(w.sel + k) % 4]) { w.sel = (w.sel + k) % 4; break; }
        say('drop', { kind: one.kind, id: one.id, moved: at.moved ?? 0 });
      }
    }
  }
  }
  // falling
  for (const o of w.pieces) {
    if (o.fy > o.y) { o.vy += n.fall * dt; o.fy -= o.vy * dt; if (o.fy <= o.y) { o.fy = o.y; const v = o.vy; o.vy = 0; land(w, o, v, say); } }
    else if (!o.down) land(w, o, 3, say);
    o.t += dt;
    if (o.down && isHome(o) && !o.lodger && o.t > n.lodger) { o.lodger = true; w.lodgers++; w.due = w.t + 0.02; say('lit', { id: o.id, x: o.x + o.w / 2, y: o.y + o.h / 2, count: w.lodgers }); }
  }
  // the town looks itself over, and whoever can move in does
  if (w.due && w.t >= w.due && w.pieces.every((o) => o.down)) {
    w.due = 0; const q = survey(w, say); let k = 0; w.taken = {};
    for (const one of [...w.waiting]) {
      const f = FOLK[one.who], fits = q.homes.filter((h) => !h.who && (!f.since || h.born >= one.t) && f.test(h, q)).sort((a, b) => Object.keys(a.places).length - Object.keys(b.places).length || b.id - a.id)[0];      // the plainest that will do, so that a bakery is left for a baker
      if (!fits) { if (q.homes.some((h) => h.who && f.test(h, q))) w.taken[one.who] = 1; continue; }
      fits.who = one.who; w.waiting.splice(w.waiting.indexOf(one), 1); w.coming.push({ who: one.who, id: fits.id, at: w.t + 0.5 + 0.5 * k++ });
    }
  }
  for (const c of [...w.coming]) if (w.t >= c.at) {
    w.coming.splice(w.coming.indexOf(c), 1);
    if (c.id) {
      const h = w.pieces.find((o) => o.id === c.id); w.housed.push(c.who); w.dry = 0; w.bag.push(...FOLK[c.who].gives); for (const k of FOLK[c.who].gives) if (!w.open.includes(k)) w.open.push(k);
      if (h) { h.lodger = true; w.due = w.t + 0.05; } say('moved', { who: c.who, kind: c.who, id: c.id, x: h ? h.x + h.w / 2 : 0, y: h ? h.y + h.h / 2 : 0, count: w.housed.length });
      const list = w.pool.find((l) => l.length); if (list) w.coming.push({ who: list.shift(), id: 0, at: w.t + 1.6 });
      const hour = HOURS.findLastIndex((o) => w.housed.length >= o.from); if (hour > w.hour) strike(w, hour, say);
    } else { arrive(w, c.who); say('knock', { who: c.who, kind: c.who }); }
  }
  if (w.visit && !w.visit.done && w.t >= w.visit.t) { w.visit.done = true; if (w.visit.kind === 'cat') { w.bag.unshift('bell'); if (!w.open.includes('bell')) w.open.push('bell'); } say('visit', { kind: w.visit.kind }); }
  const tall = w.pieces.reduce((m, o) => Math.max(m, o.down && isHome(o) ? o.y + o.h : 0), 0); if (tall > w.tall) { w.tall = tall; }
  // over the edge
  if (!w.finale && !w.seen && w.tall >= H - 1) { if (w.hour >= LAST) { w.finale = w.t; say('finale'); } else if (!w.ask) { w.ask = w.t; w.askAt = w.drops; say('blocked'); } }
  if (w.ask && w.hour < LAST && !w.gift && w.drops >= w.askAt + 10 && !w.pieces.some((o) => !o.down)) strike(w, LAST, say);      // the town is up there: they needn't wait for ever
  if (w.finale && w.t > w.finale + 15 && !w.seen) { w.seen = true; end({ won: true, score: w.housed.length + Object.keys(w.met).length, neighbours: w.housed.length, windows: w.pieces.filter((o) => o.lodger).length, meetings: Object.keys(w.met).length, things: w.pieces.length }); }
}
/** The clock upstairs goes on: another light, somebody about, and two presents to choose from. */
function strike(w, hour, say) { w.hour = hour; w.visit = { kind: HOURS[hour].visit, t: w.t + 1.5, done: false }; w.due = w.t + 0.05; w.gift = { t: w.t, pair: [...HOURS[hour].gifts], x: [W / 2 - 9, W / 2 + 9] }; say('hour', { hour }); }
const pieceAt = (w, x, y) => w.pieces.find((o) => o.down && x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h) ?? null;
function land(w, o, v, say) { o.down = true; o.t = Math.min(o.t, 0); w.due = w.t + 0.1; say('land', { kind: o.kind, id: o.id, power: Math.min(1, v / 40), x: o.x + o.w / 2, y: o.y, mat: KINDS[o.kind].mat }); }
/** Something was taken away: what stood on it comes down. */
function settle(w) {
  for (const o of [...w.pieces].sort((a, b) => a.y - b.y)) {
    const q = look(w); let y = o.y; while (y > 0 && [...Array(o.w)].every((_, i) => { const c = q.cell(o.x + i, y - 1); return !c || c === o.id; })) y--;
    if (y !== o.y) { o.y = y; o.down = false; }
  }
}
