// The rules of Slow Match: needles that never stop sewing, and a fire that changes threads at every crossing.
// Plain data in, plain data out. A thread is a list of points, STEP apart; places on it are counted in points.
import { think, SKILLS } from './minds.js';

export const STEP = 0.12;                                  // units between two points of a thread
export const STALL = 0.66, PUMP = 0.5, EDGE = 0.28;        // how wide a stall and the pump stand; how near the kerb a needle gets
const TARGET = { 2: 7, 3: 6, 4: 5 };                       // pitches that win, by how many play
const TAU = Math.PI * 2, turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** The square lies on its side on a wide screen and stands up on an upright phone. About the same area, the same fourteen pitches. */
export function square(tall) {
  const W = tall ? 10 : 16, H = tall ? 13.6 : 9, out = [];
  const cols = tall ? [2.35, 5, 7.65] : [2.9, 5.45, 8, 10.55, 13.1], rows = tall ? [2.2, 4.5, 6.8, 9.1, 11.4] : [2.1, 4.5, 6.9];
  rows.forEach((y, r) => cols.forEach((x, c) => { if (!(x === W / 2 && y === H / 2)) out.push({ x: x + Math.sin(r * 5.1 + c * 2.3) * 0.2, y: y + Math.cos(r * 3.7 + c * 4.9) * 0.16, owner: -1 }); }));
  return { W, H, slots: out, pump: { x: W / 2, y: H / 2 }, corners: [[0.9, 0.9], [W - 0.9, H - 0.9], [W - 0.9, 0.9], [0.9, H - 0.9]] };
}

export function begin({ rng, options, count }) {
  const { W, H, slots, pump, corners } = square(!!options.tall);
  const all = Math.max(2, Math.min(4, count + Math.min(4 - count, options.rivals ?? 3)));
  const players = Array.from({ length: all }, (_, i) => ({ id: i, human: i < count, skill: options.skill ?? 1, pitches: 0, burns: 0, home: corners[i], x: 0, y: 0, a: 0, under: false, air: 1, ready: true, wait: 0, tail: 0, px: [], py: [], pu: [], part: 0, mind: {} }));
  const world = { W, H, pump, slots, order: rng.shuffle(slots.map((_, i) => i)), players, target: options.target ?? TARGET[all], round: 0, phase: 'ready', clock: 0, sewn: 0, fires: [], lit: 0, knots: [], burnt: null, last: false, most: 0 };
  line(world, rng);
  return world;
}

/** Every needle back at its own corner, pointing at the pump. */
function line(w, rng) {
  w.round++; w.phase = 'ready'; w.clock = 0; w.sewn = 0; w.fires = []; w.lit = 0; w.knots = []; w.burns = []; w.burnt = null;
  w.last = w.players.some((p) => p.pitches >= w.target - 1);
  for (const p of w.players) {
    [p.x, p.y] = p.home; p.a = Math.atan2(w.pump.y - p.y, w.pump.x - p.x) + rng.range(-0.25, 0.25);
    Object.assign(p, { under: false, air: 1, ready: true, wait: 0, tail: 0, px: [p.x], py: [p.y], pu: [0], part: 0, mind: {} });
  }
}

export const lastOf = (p) => p.px.length - 1 + p.part / STEP;                       // where the needle is, in points
export const hotOf = (w, id) => w.fires.filter((f) => f.p === id).sort((a, b) => b.at - a.at)[0] ?? null;   // the fire nearest its needle
/** Seconds until a fire catches the needle if nobody crosses anything. */
export const fuseOf = (w, f, n) => ((lastOf(w.players[f.p]) - f.at) * STEP) / Math.max(0.3, f.speed - n.pace * n.fright);

export function step(w, { seats, n, dt, t, rng, say, end }) {
  w.clock += dt;
  if (w.phase === 'burnt') {
    const b = w.burnt;
    if (!b.up && w.clock > 1) { b.up = true; const s = w.slots[b.slot]; s.owner = b.by; w.players[b.by].pitches++; say('stall', { x: s.x, y: s.y, who: b.by, slot: b.slot }); }
    if (w.clock < n.after) return;
    const best = w.players.reduce((a, p) => (p.pitches > a.pitches || (p.pitches === a.pitches && p.burns < a.burns) ? p : a)), full = w.slots.every((s) => s.owner >= 0);
    if (best.pitches >= w.target || full || t > 420) end({ won: best.human, winner: best.id, score: w.players[0].pitches, burns: w.players[0].burns, rounds: w.round, target: w.target });
    else { line(w, rng); say('line'); }
    return;
  }
  const wants = w.players.map((p, i) => (p.human ? hands(w, p, seats[i], n) : think(w, i, SKILLS[p.skill], rng, p.mind, t, n)));
  if (w.phase === 'ready') {
    w.players.forEach((p, i) => { const { x, y } = wants[i]; if (Math.hypot(x, y) > 0.3) p.a += Math.max(-dt * 9, Math.min(dt * 9, turnBy(p.a, Math.atan2(y, x)))); });
    if (w.clock >= n.ready) { w.phase = 'sew'; w.clock = 0; say('go'); }
    return;
  }
  w.sewn += dt;
  for (const p of w.players) sew(w, p, wants[p.id], n, dt, say);
  light(w, n, rng, say);
  for (const f of [...w.fires]) burn(w, f, n, dt, say);
}

function hands(w, p, seat, n) {
  let { x, y, len } = seat.stick('move');
  if (seat.assist && !p.under) {                             // touch help: go round a stall, don't rub along it
    const a = len > 0.3 ? Math.atan2(y, x) : p.a, s = [...w.slots.filter((q) => q.owner >= 0), w.pump].find((q) => { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); return d < 1.7 && Math.abs(turnBy(a, Math.atan2(dy, dx))) < Math.asin(Math.min(1, 0.95 / d)); });
    if (s) { const to = Math.atan2(s.y - p.y, s.x - p.x), side = turnBy(to, a) >= 0 ? 1 : -1, b = to + side * Math.asin(Math.min(1, 1 / Math.hypot(s.x - p.x, s.y - p.y))); x = Math.cos(b); y = Math.sin(b); }
  }
  return { x, y, under: seat.down('under') };
}

const inStall = (w, x, y, more = 0) => (Math.hypot(w.pump.x - x, w.pump.y - y) < PUMP + more ? w.pump : w.slots.find((s) => s.owner >= 0 && Math.hypot(s.x - x, s.y - y) < STALL + more) ?? null);

function sew(w, p, want, n, dt, say) {
  if (Math.hypot(want.x, want.y) > 0.3) { const by = turnBy(p.a, Math.atan2(want.y, want.x)), most = n.turn * dt; p.a += Math.max(-most, Math.min(most, by)); }
  // under the cloth: a tap is a short stitch, a hold lasts as long as the thread's slack does
  if (!want.under) p.ready = true;
  if (!p.under && want.under && p.ready && p.air >= n.least) { p.under = true; p.ready = false; p.wait = 0.2; say('down', { x: p.x, y: p.y, who: p.id }); }
  if (p.under) {
    p.wait -= dt; p.air = Math.max(0, p.air - dt / n.hold);
    if (p.wait <= 0 && (!want.under || p.air <= 0) && !inStall(w, p.x, p.y, 0.1)) { p.under = false; say('up', { x: p.x, y: p.y, who: p.id }); }
  } else p.air = Math.min(1, p.air + dt / n.rest);
  const v = n.pace * (hotOf(w, p.id) ? n.fright : 1), ox = p.x, oy = p.y;
  let x = p.x + Math.cos(p.a) * v * dt, y = p.y + Math.sin(p.a) * v * dt;
  if (!p.under) {
    const s = inStall(w, x, y, 0.16);
    if (s) {
      const r = (s === w.pump ? PUMP : STALL) + 0.16, out = Math.atan2(y - s.y, x - s.x), side = turnBy(out, p.a) >= 0 ? 1 : -1;
      x = s.x + Math.cos(out) * r; y = s.y + Math.sin(out) * r;
      if (Math.abs(turnBy(out, p.a)) > Math.PI / 2) p.a = out + side * Math.PI / 2;
    }
  }
  const cx = Math.max(EDGE, Math.min(w.W - EDGE, x)), cy = Math.max(EDGE, Math.min(w.H - EDGE, y));
  if (cx !== x || cy !== y) {                                 // along the kerb, the way it was already leaning
    const c = Math.cos(p.a), s = Math.sin(p.a);
    if (cx !== x && cy !== y) p.a = Math.atan2(w.H / 2 - cy, w.W / 2 - cx); else p.a = cx !== x ? (s >= 0 ? 1 : -1) * Math.PI / 2 : c >= 0 ? 0 : Math.PI;
  }
  p.x = cx; p.y = cy; p.a = turnBy(0, p.a);
  p.part += Math.hypot(p.x - ox, p.y - oy);
  while (p.part >= STEP) {
    p.part -= STEP;
    const k = p.px.length - 1, dx = p.x - p.px[k], dy = p.y - p.py[k], d = Math.hypot(dx, dy) || 1, to = p.part > 0 ? Math.max(0, d - p.part) / d : 1;
    p.px.push(p.px[k] + dx * to); p.py.push(p.py[k] + dy * to); p.pu.push(p.under ? 1 : 0);
    cross(w, p, say);
    p.tail = Math.max(p.tail, p.px.length - 1 - Math.round(n.spool / STEP));
  }
}

/** Does the newest stitch cross a live thread? Then there is a knot, and the fire will turn there. */
function cross(w, p, say) {
  const i = p.px.length - 1; if (p.pu[i]) return;
  const ax = p.px[i - 1], ay = p.py[i - 1], bx = p.px[i], by = p.py[i];
  for (const q of w.players) {
    const top = q === p ? i - 8 : q.px.length - 1;
    for (let j = Math.max(1, q.tail + 1); j <= top; j++) {
      const cx = q.px[j], cy = q.py[j];
      if (Math.abs(cx - bx) > STEP * 2.2 || Math.abs(cy - by) > STEP * 2.2 || q.pu[j]) continue;
      if (meets(ax, ay, bx, by, q.px[j - 1], q.py[j - 1], cx, cy)) { w.knots.push({ a: p.id, i, b: q.id, j, x: bx, y: by }); if (q !== p) say('knot', { x: bx, y: by, who: p.id, whose: q.id }); break; }
    }
  }
}
export function meets(ax, ay, bx, by, cx, cy, dx, dy) {
  const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}

/** The one ahead holds the light. In the round that can end the match there are two fires. */
function light(w, n, rng, say) {
  const due = w.lit === 0 ? w.sewn >= n.strike : w.lit === 1 && w.last && w.sewn >= n.strike + 4;
  if (!due) return;
  const cold = w.players.filter((p) => !hotOf(w, p.id)), top = Math.max(...cold.map((p) => p.pitches)), p = rng.pick(cold.filter((q) => q.pitches === top));
  w.lit++; w.fires.push({ id: w.lit, p: p.id, at: p.tail, speed: n.fire, giver: -1, passes: 0, did: [] });
  say('strike', { x: p.px[p.tail], y: p.py[p.tail], who: p.id });
}

function burn(w, f, n, dt, say) {
  if (w.phase !== 'sew') return;
  f.did = [];
  let left = (f.speed * dt) / STEP;
  for (let turns = 0; turns < 6 && left > 0; turns++) {
    const p = w.players[f.p];
    if (f.at < p.tail - 1e-6 && f.at < p.tail - 1) { f.at = p.tail; }                 // the spool ran out behind it: it holds on to the end
    const to = f.at + left;
    let next = null, at = Infinity, there = 0, whose = 0;
    for (const k of w.knots) for (const [me, i, you, j] of [[k.a, k.i, k.b, k.j], [k.b, k.j, k.a, k.i]]) {
      if (me !== f.p || i <= f.at + 1e-6 || i > to || i >= at) continue;
      if (j <= w.players[you].tail || (you === me && j <= i)) continue;
      next = k; at = i; there = j; whose = you;
    }
    const end = lastOf(p);
    if (!next || at >= end) {
      f.did.push([f.p, f.at, Math.min(to, end)]); f.at = Math.min(to, end); p.tail = Math.max(p.tail, Math.floor(f.at));
      if (to >= end) out(w, f, say);
      break;
    }
    f.did.push([f.p, f.at, at]); left -= at - f.at;
    const q = w.players[whose];
    w.knots = w.knots.filter((k) => k !== next);
    if (whose === f.p) { p.tail = there; f.at = there; say('loop', { x: next.x, y: next.y, who: f.p }); continue; }
    p.tail = Math.max(p.tail, Math.ceil(at)); q.tail = there; f.giver = f.p; f.p = whose; f.at = there; f.passes++; w.most = Math.max(w.most, f.passes); f.speed = Math.min(n.fastest, f.speed * n.heat);
    for (const g of w.fires) if (g !== f && ((g.p === whose && g.at < there) || (g.p === p.id && g.at < p.tail))) g.gone = true;   // two fires on one thread: the one behind has nothing left to burn
    w.fires = w.fires.filter((g) => !g.gone);
    say('pass', { x: next.x, y: next.y, from: p.id, to: whose, fuse: (lastOf(q) - there) * STEP, passes: f.passes });
  }
  for (const [who, a, b] of f.did) { const l = w.burns.findLast((q) => q[0] === who && Math.abs(q[2] - a) < 1e-6); if (l) l[2] = b; else w.burns.push([who, a, b]); }   // what has burnt this round, so that the map can be drawn again
  w.knots = w.knots.filter((k) => k.i > w.players[k.a].tail && k.j > w.players[k.b].tail);
}

function out(w, f, say) {
  const p = w.players[f.p]; p.burns++;
  // nobody passed it on: the one furthest behind takes the pitch, so sitting still with the fire is never free
  const alone = f.giver < 0 || f.giver === f.p, by = alone ? w.players.filter((q) => q !== p).sort((a, b) => a.pitches - b.pitches || b.burns - a.burns || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0].id : f.giver;
  w.phase = 'burnt'; w.clock = 0; w.burnt = { who: f.p, by, alone, x: p.x, y: p.y, slot: w.order.find((i) => w.slots[i].owner < 0), up: false, passes: f.passes };
  say('burnt', { x: p.x, y: p.y, who: f.p, by, alone, passes: f.passes });
}

const bot = (skill) => (w, me, { t, rng, n, memory }) => { const d = think(w, me, skill, rng, memory, t, n); return { move: [d.x, d.y], under: d.under ? 1 : 0 }; };
export const bots = {
  able: bot(SKILLS[3]),
  clumsy: bot(SKILLS.clumsy),
  without: bot(SKILLS.without),                            // steers well and runs from the fire, but doesn't know that a crossing passes it on
  idle: () => ({}),
  /** Once the best way to win: curl up at home and burn alone, which used to cost nothing. Kept so that it stays bad. */
  hermit: (w, me, { t }) => { const p = w.players[me], x = p.home[0] - p.x, y = p.home[1] - p.y; return { move: Math.hypot(x, y) > 1.4 ? [x, y] : [Math.cos(t * 4), Math.sin(t * 4)] }; },
};
