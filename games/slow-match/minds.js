// How the computer's needles think. The same mind plays the rivals in a match and the robots that test the game;
// only the numbers differ. It sees what a player sees and steers with the same stick and button.
import { STEP, STALL, PUMP, EDGE, lastOf, hotOf, fuseOf, meets } from './rules.js';

// wait: seconds between looks. shake: how far off it points. greed: how much it holds out for a cut close behind you.
// sly: how often it sews under when it should. far: how many units ahead it looks. knows: that crossings pass the fire.
export const SKILLS = {
  0: { wait: 0.42, shake: 0.42, greed: 0.35, sly: 0.12, far: 2.2, knows: true },
  1: { wait: 0.27, shake: 0.24, greed: 0.7, sly: 0.35, far: 2.8, knows: true },
  2: { wait: 0.16, shake: 0.1, greed: 1, sly: 0.7, far: 3.4, knows: true },
  3: { wait: 0.09, shake: 0.03, greed: 1.15, sly: 0.92, far: 3.8, knows: true },
  clumsy: { wait: 0.5, shake: 0.55, greed: 0.5, sly: 0.08, far: 2, knows: true },
  without: { wait: 0.09, shake: 0.03, greed: 0, sly: 0.9, far: 3.8, knows: false },
};
const turnBy = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** @returns {{ x:number, y:number, under:boolean }} */
export function think(w, me, s, rng, m, t, n) {
  if (m.t === undefined) { m.t = t + rng() * s.wait; m.x = 0; m.y = 0; m.under = false; m.until = 0; return { x: 0, y: 0, under: false }; }
  if (t < m.t) return { x: m.x, y: m.y, under: m.under && t < m.until };
  m.t = t + s.wait * rng.range(0.7, 1.3);
  const p = w.players[me], mine = hotOf(w, me), pace = n.pace * (mine ? n.fright : 1), left = mine ? fuseOf(w, mine, n) : 9;
  const others = w.players.filter((q) => q.id !== me), solid = [...w.slots.filter((q) => q.owner >= 0).map((q) => [q.x, q.y, STALL]), [w.pump.x, w.pump.y, PUMP]];
  // where the hot one wants to get to: just behind somebody's needle, or any thread at all when time is short
  let goal = null;
  if (mine && s.knows) {
    let best = -Infinity;
    for (const q of others) {
      if (hotOf(w, q.id)) continue;
      const end = q.px.length - 1;
      for (let j = end; j > q.tail + 2; j -= 5) {
        if (q.pu[j]) continue;
        const gap = Math.hypot(q.px[j] - p.x, q.py[j] - p.y), when = gap / pace, behind = (end - j) * STEP + when * n.pace;
        if (when > left - 0.25) { if (-20 - gap > best) { best = -20 - gap; goal = [q.px[j], q.py[j]]; } continue; }
        const worth = 7 * s.greed * Math.exp(-behind / 4) - gap * (left < 2 ? 1.6 : 0.55);
        if (worth > best) { best = worth; goal = [q.px[j], q.py[j]]; }
      }
    }
  }
  let low = Infinity, pick = p.a, sink = false;
  for (let k = -6; k <= 6; k++) {
    const to = p.a + k * 0.36;
    let a = p.a, x = p.x, y = p.y, cost = Math.abs(k) * 0.05, dive = false, met = false, run = 0;
    const hop = 0.3, bend = (n.turn * hop) / pace;
    while (run < s.far && !met) {
      const by = turnBy(a, to); a += Math.max(-bend, Math.min(bend, by));
      const nx = x + Math.cos(a) * hop, ny = y + Math.sin(a) * hop, near = 1 - run / (s.far + 0.4);
      if (nx < EDGE + 0.15 || ny < EDGE + 0.15 || nx > w.W - EDGE - 0.15 || ny > w.H - EDGE - 0.15) { cost += 5 * near; break; }
      for (const [sx, sy, r] of solid) if (Math.hypot(sx - nx, sy - ny) < r + 0.2) { cost += 6 * near; if (run < 0.7) dive = true; met = true; break; }
      if (met) break;
      if (s.knows) for (const q of w.players) {
        const fire = hotOf(w, q.id), top = q.id === me ? q.px.length - 10 : q.px.length - 1;
        for (let j = Math.max(1, q.tail + 1); j <= top; j += 3) {
          const e = Math.min(top, j + 3);
          if (Math.abs(q.px[e] - nx) > 0.75 || Math.abs(q.py[e] - ny) > 0.75 || q.pu[e]) continue;
          if (!meets(x, y, nx, ny, q.px[j], q.py[j], q.px[e], q.py[e])) continue;
          const when = run / pace, behind = (lastOf(q) - e) * STEP + (q.id === me ? 0 : when * n.pace);
          if (mine) {
            if (q.id === me) { if (e > mine.at) cost += 5; continue; }
            if (fire) { cost += 2; continue; }
            if (when < left - 0.1) { cost -= (6 * s.greed * Math.exp(-behind / 4) + 9 * Math.exp(-left / 1.1) + 0.4) * near; met = true; }
          } else if (fire && q.id !== me) {
            if ((e - fire.at) * STEP / fire.speed > when) { cost += 11 * near * Math.exp(-behind / 9); if (run < 0.8) dive = true; met = true; }
          } else cost += q.id === me ? 0.25 : -0.35;         // a crossing behind you is a way out later
          break;
        }
      }
      if (!mine && run < 1.6) for (const f of w.fires) if (f.p !== me) { const q = w.players[f.p], ahead = 0.4 + run * 0.6; cost += 0.9 / (0.35 + Math.hypot(q.x + Math.cos(q.a) * ahead - nx, q.y + Math.sin(q.a) * ahead - ny)); }
      x = nx; y = ny; run += hop;
    }
    if (goal) cost += Math.hypot(goal[0] - x, goal[1] - y) * (left < 2 ? 1.5 : 0.8);
    else {
      cost += Math.hypot(x - w.W / 2, y - w.H / 2) * 0.06;
      for (const f of w.fires) if (f.p !== me) { const q = w.players[f.p]; cost += 7 / (0.8 + Math.hypot(q.x + Math.cos(q.a) * 1.2 - x, q.y + Math.sin(q.a) * 1.2 - y)); }
    }
    cost += rng() * s.shake * 1.5;
    if (cost < low) { low = cost; pick = to; sink = dive; }
  }
  pick += (rng() - 0.5) * 2 * s.shake;
  m.x = Math.cos(pick); m.y = Math.sin(pick); m.under = false;
  // the dodge: the hot needle is about to come across just behind me
  if (!mine) for (const f of w.fires) {
    const q = w.players[f.p], dx = p.x - Math.cos(p.a) * 0.5 - q.x, dy = p.y - Math.sin(p.a) * 0.5 - q.y, d = Math.hypot(dx, dy);
    if (d < 1.5 && Math.abs(turnBy(q.a, Math.atan2(dy, dx))) < 1) sink = true;
  }
  if (sink && p.air > n.least + 0.1 && rng() < s.sly) { m.under = true; m.until = t + rng.range(0.3, 0.65); }
  return { x: m.x, y: m.y, under: m.under };
}
