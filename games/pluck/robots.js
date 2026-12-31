// Players made of code. The able one knows the places on a way through each room (routes.js, found by search), tries every jump in its head first, and takes the one that gets it furthest.
import { step } from './rules.js';
import { ROUTES } from './routes.js';
import { LEVELS, tileOf } from './levels.js';

const { abs, sign, hypot, max, min } = Math;
/** One jump: run to `take`, leave toward `aim`, steer there. Answers what the hands do, and whether it is over. */
export function hands(w, m, mem) {
  const me = w.me, on = me.ground || me.cling; mem.f = (mem.f ?? 0) + 1;
  if (w.yank) return { over: 'yank' };
  if (mem.up && on && mem.f - mem.up > 5) return { over: 'landed' };
  if (!mem.up) {
    const idle = m.wait && (mem.w ?? 0) < m.wait * 60;
    if (me.cling && idle) { mem.w = (mem.w ?? 0) + 1; return { x: me.cling, jump: 0 }; }
    if (me.cling || (!me.ground && me.wallLate > 0)) { mem.up = mem.f; return { x: sign(m.aim - me.x), jump: 1 }; }
    if (!me.ground) return { x: 0, jump: 0 };
    // 'lost': it fell short, and that place is up there now
    const gap = (m.take ?? me.x) - me.x; if (mem.f > 200 || (mem.f > 6 && me.wall && gap * me.wall > 0.22)) return { over: 'lost' };
    if ((abs(gap) < 0.22 || m.take == null) && idle) { mem.w = (mem.w ?? 0) + 1; return { x: 0, jump: 0 }; } if (abs(gap) < 0.22 || m.take == null) { mem.up = mem.f; return { x: abs(m.aim - me.x) < 0.3 ? 0 : sign(m.aim - me.x), jump: 1 }; }
    return { x: sign(gap) * (abs(gap) < 0.7 ? 0.45 : 1), jump: 0 };
  }
  const to = m.aim - (me.x + me.vx * 0.07); return { x: abs(to) < 0.15 ? 0 : max(-1, min(1, to * 1.6)), jump: mem.f - mem.up < (m.short ? 5 : 40) && me.vy < 0 ? 1 : 0 };
}
/** Plays it in a copy of the world: where would that end? */
export function dream(world, m, n, most = 200, given = {}) {
  const w = structuredClone(world), mem = { ...given }, on = { x: 0, y: 0, len: 0 }; let was = given.last ?? 0, h = null; const no = () => {};
  const seat = { stick: () => on, pressed: () => h.jump && !was, down: () => !!h.jump };
  for (let i = 0; i < most; i++) { h = hands(w, m, mem); if (h.over) return { w, why: h.over, t: i / 60 }; on.x = h.x; on.len = abs(h.x); step(w, { seats: [seat], n, dt: 1 / 60, say: no, end: no }); was = h.jump; if (w.done) return { w, why: 'done', t: i / 60 }; }
  return { w, why: 'slow', t: most / 60 };
}
/** Every jump worth thinking of from here. */
export function choices(w, extra = []) {
  const me = w.me, L = LEVELS[w.level], out = [], add = (take, aim, more) => out.push({ take, aim: max(0.5, min(L.w - 0.5, aim)), ...more });
  if (me.cling) { for (const a of [2, 3.5, 5, 7, 9, -1.2]) add(null, me.x - me.cling * a); return out; }
  let lo = me.x, hi = me.x; if (me.str) { const q = w.strings.find((s) => s.id === me.str); if (q) { lo = min(q.ax, q.bx) + 0.1; hi = max(q.ax, q.bx) - 0.1; } }
  else if (me.on < 0) { const y = Math.floor(me.y + 0.1), ok = (x) => tileOf(w.level, Math.floor(x), y) && tileOf(w.level, Math.floor(x), y - 1) !== 1; while (lo > me.x - 11 && ok(lo - 0.3)) lo -= 0.25; while (hi < me.x + 11 && ok(hi + 0.3)) hi += 0.25; }
  const takes = [null, lo, hi, (lo + hi) / 2]; if (hi - lo > 5) takes.push(lo * 0.72 + hi * 0.28, lo * 0.28 + hi * 0.72); for (const x of extra) if (x > lo && x < hi) takes.push(x);
  for (const t of takes) { const b = t ?? me.x; for (const d of [0, -2, 2, -3.5, 3.5, -5, 5, -7, 7]) add(t, b + d); for (const x of extra) if (abs(x - b) < 8) add(t, x); }
  if (L.movers || L.bubbles || L.wind || L.snips) for (const wait of [0.5, 1.1]) for (const t of [null, lo, hi]) for (const d of [-5.5, -3, 0, 3, 5.5]) add(t, (t ?? me.x) + d, { wait });
  return out;
}
const at = (r, x, y) => abs(r[1] - y) < 0.75 && abs(r[0] - x) < 2.3;
/** How far along the way a place is. */
const along = (route, x, y) => { let n = 0; route.forEach((r, i) => { if (at(r, x, y)) n = i + 1; }); return n; };
function able(w, me0, { n, memory: M }) {
  const R = ROUTES[w.level], me = w.me; if (!R || w.done) return {};
  // the next firefly on the list that is still out, then the lamp
  const aim = R.flies.find(([i]) => w.flies[i].at === null), route = aim ? [...R.way.slice(0, aim[1]), ...aim.slice(2)] : R.way, fly = aim && w.flies[aim[0]];
  if (M.t === undefined || M.t > w.t) { M.go = null; M.last = 0; M.stuck = 0; } M.t = w.t;
  const put = (h) => { M.last = h.jump; return { move: [h.x, 0], jump: h.jump }; }, wait = { x: me.cling || 0, jump: 0 };
  if (M.go) { const h = hands(w, M.go, M.mem); if (!h.over) return put(h); M.go = null; }
  if (w.yank || M.last || (!me.ground && !me.cling)) return put(wait);
  const lamp = fly ? [fly.cx, fly.cy + 0.4] : LEVELS[w.level].lamp, home = w.flies.filter((f) => f.at !== null).length, got = (q) => (q.w.flies.filter((f) => f.at !== null).length - home) * 150 + (aim && q.w.flies[aim[0]].at !== null ? 60 : 0), here = along(route, me.x, me.y), next = route[here] ?? lamp, value = (q) => { const i = along(route, q.x, q.y), to = route[i] ?? lamp; return i * 10 - hypot(to[0] - q.x, (to[1] - q.y) * 1.5) * 0.6; }, now = value(me);
  let list = choices(w, [next[0], lamp[0]]).map((m) => { const d = dream(w, m, n); return { m, d, v: d.why === 'done' ? 1000 - d.t * 5 : d.why !== 'landed' ? (d.why === 'yank' && got(d) ? got(d) - 12 : -999) : got(d) + value(d.w.me) - d.t * 1.2 - (d.w.me.cling ? 2 : 0) }; }).sort((a, b) => b.v - a.v);
  const mark = home * 50 + here; M.stuck = mark > (M.far ?? -1) ? 0 : M.stuck + 1; M.far = max(M.far ?? -1, mark);
  if (list[0].v < now + 3) for (const p of list.slice(0, 9)) { if (p.v < -500) continue; for (const m of choices(p.d.w, [next[0], lamp[0]]).slice(0, 60)) { const d = dream(p.d.w, m, n), v = d.why === 'done' ? 900 - d.t * 5 : d.why !== 'landed' ? (d.why === 'yank' && got(d) ? got(d) - 15 : -999) : got(d) + value(d.w.me) - (d.t + p.d.t) * 1.2; if (v > p.v) p.v = v - 1; } }
  list.sort((a, b) => b.v - a.v); const pick = list[M.stuck > 5 ? (M.stuck * 7) % min(5, list.length) : 0]; if (pick.v < -500) return put(wait);
  M.go = pick.m; M.mem = {}; const h = hands(w, M.go, M.mem); return put(h.over ? wait : h);
}
export const bots = {
  able,
  idle: () => ({}),
};
