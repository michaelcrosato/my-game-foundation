// Does a play that was saved in the middle, written down as text and taken up again go on the same as one that never stopped?
//   differs(game, { options, seats, ends }) is null when it does, and otherwise says when it was saved and what came out different.
//   differing(game, ...) is the same a second at a time, for whoever has only so long.
import { Match, Robot, mindOf, rivalsFor, startOf, toEnd } from '../../base/match.js';

/** The first thing two worlds don't have in common, as a path. By value, as JSON has it: -0 is 0, undefined is null or no key at all. If the rules can tell those apart, the plays part a moment later. */
export function apart(a, b, path = 'world', seen = new Map()) {
  if (a === b || (a == null && b == null) || (a !== a && b !== b)) return null;
  const say = (v) => (typeof v === 'object' && v ? v.constructor?.name ?? 'an object' : String(v).slice(0, 24));
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || a.constructor !== b.constructor) return `${path} is ${say(b)}, not ${say(a)}`;
  if (seen.get(a)?.has(b)) return null; seen.set(a, (seen.get(a) ?? new Set()).add(b));                     // by pairs: one thing in two places comes back as two things, and those may part
  if (a instanceof Map || a instanceof Set) return apart([...a], [...b], path, seen);
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = apart(a[k], b[k], Array.isArray(a) ? `${path}[${k}]` : `${path}.${k}`, seen); if (d) return d; }
  return null;
}

/** Saves a play, the able robot's or one that was kept by hand ('tape:first'), at a few moments and plays each on beside it for `steps`, with the same presses. Computer players think for themselves on both sides. */
export const differs = (game, o) => toEnd(differing(game, o));
export function* differing(game, { at = [2, 12, 40, 90, 200], ends = 100, steps = 300, bot = 'able', ...how } = {}) {
  const { set, seed, ...start } = startOf(game, { seed: 'save', options: {}, seats: 1, ...how, bot }), m = new Match(game, { ...start, seed }); set?.(m.world, m.ctx); const rivals = rivalsFor(game, m, seed), people = rivals.map((r, i) => (r ? null : new Robot(game, mindOf(game, bot), i, seed)));
  const seen = game.hash ?? ((w) => w), beside = [], secs = (t) => `${Math.round(t)} s`;
  while (!m.result && m.ctx.t < ends) {
    if (at.some((s) => Math.round(s / m.ctx.dt) === m.tick)) {
      let text; try { text = JSON.stringify({ play: m.plain(), minds: rivals.map((r) => r?.plain() ?? null) }); } catch (e) { return `Saved after ${secs(m.ctx.t)}, it can't be written down: ${e.message.split('\n')[0]}`; }
      const { play, minds } = JSON.parse(text), back = Match.load(game, play), robots = rivalsFor(game, back, seed); robots.forEach((r, i) => r?.load(minds[i]));
      beside.push({ back, robots, from: m.tick });
    }
    const wants = people.map((p) => p?.intent(m)), seatsOf = (rs, match) => rs.map((r, i) => r?.intent(match) ?? wants[i]), mine = seatsOf(rivals, m), theirs = beside.map((b) => seatsOf(b.robots, b.back));
    m.step(mine);
    for (const [i, b] of beside.entries()) {
      try { b.back.step(theirs[i]); } catch (e) { return `Saved after ${secs(b.from * m.ctx.dt)}, the rules break when it goes on: ${e.message}`; }
      if ((m.tick - b.from) % 10 && !m.result) continue;
      const d = apart(seen(m.world), seen(b.back.world)); if (d) return `Saved after ${secs(b.from * m.ctx.dt)}, ${d} ${((m.tick - b.from) * m.ctx.dt).toFixed(1)} s later`;
    }
    for (let i = beside.length; i--;) if (m.tick - beside[i].from >= steps) beside.splice(i, 1);
    if (m.tick % 60 === 0) yield m.ctx.t;
  }
  return null;
}
