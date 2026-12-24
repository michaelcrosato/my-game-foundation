// Players made of code. They move the same two feet a person does.
import { lie } from './course.js';
import { wide } from './rules.js';
const clip = (v, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));

/**
 * o.off     seconds of error on the squeeze (one standard step either way)
 * o.skips   how often it lets a post go by without trying
 * o.sees    how far ahead it plans, in seconds
 * o.splits  false: never opens its feet, only steers round things
 * o.bold    how often it goes for the racer ahead; o.wary how fast it answers one astride it
 */
function drive(w, me, { rng, n, t, memory: m }, o) {
  const b = w.boats[me], T = w.course.things, here = lie(w.course, b.s); m.plan ??= {};
  const v = Math.max(14, b.v); let aim = null;
  for (let k = m.from ?? 0; k < T.length; k++) {
    const p = T[k], ahead = p.s + p.long - b.s; if (ahead < -b.v * 0.1) { if (b.on !== k) { m.from = k; continue; } } if (p.s - b.s > v * o.sees) break;
    const plan = (m.plan[k] ??= { skip: rng.chance(o.skips), off: (rng() + rng() + rng() - 1.5) * 1.15 * o.off, lean: (rng() - 0.5) * (o.lean ?? 0.4) });
    if (plan.skip || (p.flat > 0 && b.on !== k)) continue;
    const time = Math.max(0.01, (p.s - b.s) / v), pd = p.sway ? p.at + Math.sin((t + time) * p.pace + p.late) * p.sway : p.d, need = Math.abs(pd - b.d);
    if (b.on !== k && need > time * n.step * 0.72 + 0.9) continue;
    const worth = ahead + need * 2.2 - (p.r > 0.8 ? 5 : 0); if (!aim || worth < aim.worth) aim = { k, p, d: pd, worth, plan };
  }
  let to = aim && o.splits !== false ? aim.d + aim.plan.lean : clip(b.d * 0.6, -4, 4), out = 0;
  // the racer ahead, if it is close and its feet are shut
  const foe = w.boats.findIndex((x, i) => i !== me && !x.done && x.s - b.s > -1.5 && x.s - b.s < 13 && Math.abs(x.d - b.d) < 3.4 && x.gap < 1.5 && x.safe <= 0);
  if (o.splits !== false && foe >= 0 && !(m.wait > t)) { if (m.foe !== foe) { m.foe = foe; m.go = rng.chance(o.bold); m.since = t; } if (m.go) { const x = w.boats[foe]; if (!aim || aim.p.s - b.s > 7 || b.foe === foe) { to = x.d; if (x.s - b.s < 5) out = 1; if (b.foe === foe) { m.hold ??= t + 0.12 + rng() * 0.25; if (t > m.hold) { out = -1; } } else m.hold = null; if (t - m.since > 2.2) { m.wait = t + 3; m.foe = -1; } } } }
  if (aim && o.splits !== false && out === 0) {
    const p = aim.p, ahead = p.s - b.s, end = ahead + p.long, lead = o.lead ?? 0.36;
    if (ahead < v * (lead + (p.r > 0.8 ? 0.06 : 0))) out = 1;
    if (out && end < -0.5 - v * 0.035 + v * (0.075 + aim.plan.off)) { out = -1; m.shut = t + 0.11; }
  }
  if (m.shut > t) out = -1;
  // go round whatever it isn't going to squeeze
  if (out <= 0) for (const p of T) { const a = p.s - b.s; if (a < -p.long - 1.5) continue; if (a > v * 0.95) break; if (aim?.p === p && o.splits !== false && b.on < 0) continue; if (p.flat > 0.5 || b.on === T.indexOf(p)) continue; if (Math.abs(p.d - to) < p.r + 1.25) to = p.d + (b.d >= p.d ? 1 : -1) * (p.r + 1.5); }
  if (b.threat >= 0 && w.boats[b.threat].foe === me) { m.felt ??= t; if (t - m.felt > o.wary) out = 1; } else m.felt = null;
  // keep out of the walls: move the aim to the nearest open water
  for (let turn = 0; turn < 2; turn++) for (const q of w.course.walls) { const a = q.s - b.s; if (a > v * 1.3 || b.s > q.s + q.long + 1) continue; const safe = q.w / 2 + (out > 0 ? 1.3 : 0.95); if (Math.abs(to - q.d) < safe) { const left = q.d - safe, right = q.d + safe, ok = (d) => Math.abs(d) < here.half - 0.8 && w.course.walls.every((z) => z === q || Math.abs(z.s - q.s) > 3 || Math.abs(d - z.d) >= z.w / 2 + 0.85); to = !ok(left) ? right : !ok(right) ? left : Math.abs(left - b.d) < Math.abs(right - b.d) ? left : right; if (a < v * 0.5 && a > -q.long && out > 0 && b.on < 0 && q.long < 10) out = 0; } }
  to = clip(to, -here.half + 1.4, here.half - 1.4);
  const swing = here.bend * b.v * b.v * n.swing, turn = clip(((to - b.d) * 4.2 - b.u * 0.25 + swing) / n.step / 1.15 / (out > 0 ? 0.6 : 1));
  return { left: [clip(turn - out), 0], right: [clip(turn + out), 0] };
}

/** Late by a tenth: a person sees things that long ago. */
function lately(m, want, lag) { (m.queue ??= []).push(want); return m.queue.length > lag ? m.queue.shift() : m.queue[0]; }

export const bots = {
  /** Plays to win. */
  able: (w, me, o) => drive(w, me, o, { off: 0.022, skips: 0.03, sees: 1.6, bold: 0.35, wary: 0.25, lean: 0.3 }),
  /** Plays like a person new to it: late, misses some, runs into others. */
  clumsy: (w, me, o) => lately(o.memory, drive(w, me, o, { off: 0.095, skips: 0.3, sees: 1.1, bold: 0.12, wary: 0.8, lean: 1.5, lead: 0.4 }), 5),
  /** Plays well, but as if squeezing did nothing: steers round everything and never opens its feet. */
  without: (w, me, o) => drive(w, me, o, { off: 0, skips: 1, sees: 1.6, splits: false, bold: 0, wary: 9 }),
  idle: () => ({}),
  /** The others. Each has its own hand, and all of them get better the longer your run of wins is. */
  rival: (w, me, o) => {
    const level = o.ctx.options.level ?? 0, k = 1 - 1 / (1 + (level + 1.6) * 0.15), odd = ((me * 7 + 3) % 5) / 4;
    return drive(w, me, o, { off: 0.105 - 0.075 * k + odd * 0.02, skips: 0.52 - 0.46 * k + (1 - odd) * 0.1, sees: 1.15 + k * 0.5, bold: 0.3 + 0.5 * k * odd, wary: 0.9 - 0.55 * k, lean: 1.1 - 0.7 * k });
  },
};
