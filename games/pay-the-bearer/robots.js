// Players made of code. Each thinks for a while, then points, winds and lets go, with the same actions a person has.
import { S, LOOP, PART, PARTS, WAYS, at, flight, flights, longest, fewest, reach, straps } from './city.js';

/** Turns a choice into presses: the stick to the way, a click a turn, then go. */
function hands(w, m, t, rng, think, decide) {
  if (w.fly) { m.plan = null; m.wake = t + think * (0.6 + rng() * 0.8); return {}; }
  if (t < (m.wake ?? 1)) return {};
  if (w.offer) { m.wake = t + 1.5; m.tap = !m.tap; return { go: m.tap ? 1 : 0 }; }
  if (!m.plan) { m.plan = decide(); m.next = t; }
  if (t < m.next) return m.hold ?? {};
  m.next = t + 0.12;
  if (m.hold && (m.hold.more || m.hold.less || m.hold.go)) return (m.hold = {});
  if (w.way !== m.plan.way) return (m.hold = { turn: WAYS[m.plan.way].map((v) => v * (m.plan.way % 2 ? 0.71 : 1)) });
  const k = Math.max(fewest(w), Math.min(m.plan.turns, longest(w)));
  if (w.turns < k) return (m.hold = { more: 1 });
  if (w.turns > k) return (m.hold = { less: 1 });
  return (m.hold = { go: 1 });
}
/** Looks three errands ahead and takes the first flight of the best round. */
export function best(w, m, depth = 3) {
  const key = `${w.act}/${w.fittings.length}/${w.winds[w.act].join()}`;
  if (m.key !== key) { m.key = key; m.known = new Map(); m.phase = w.beat; }
  const from = (cell, beat) => { const k = cell * LOOP + (beat % LOOP); let r = m.known.get(k); if (!r) m.known.set(k, (r = reach(w, { x: cell % S, y: Math.floor(cell / S) }, beat, 13))); return r; };
  const slow = w.fittings.includes('wax') ? 0.7 : 1, left = (PARTS - w.act) * PART - w.beat;
  let top = null;
  (function go(cell, beat, spent, got, list, first, deep) {
    const value = got - spent * 0.9 + list.filter((l) => l.held).reduce((s, l) => s + Math.max(0, l.worth - (spent - l.at) * slow) * 0.45, 0);
    if (first && (!top || value > top.value)) top = { value, first };
    if (deep === 0) return;
    const r = from(cell, beat), full = list.filter((l) => l.held).length >= straps(w);
    for (const l of list) {
      if (!l.held && full) continue;
      const g = l.held ? l.to : l.from, c = at(g.x, g.y), way = r.get(c);
      if (!way || !way.beats || spent + way.beats > left) continue;
      const then = spent + way.beats, pay = l.held ? Math.max(4, l.worth - (then - l.at) * slow) : 0;
      go(c, beat + way.beats, then, got + pay, l.held ? list.filter((x) => x !== l) : list.map((x) => (x === l ? { ...l, held: true, at: then } : x)), first ?? way.first, deep - 1);
    }
  })(at(w.bird.x, w.bird.y), w.beat, 0, 0, w.letters.map((l) => ({ ...l, at: 0 })), null, depth);
  return top?.first ?? null;
}
const anyRoof = (w, rng) => { const ok = flights(w).filter((f) => f.ok); return ok.length ? rng.pick(ok) : { way: rng.int(8), turns: 2 }; };
/** What a person new to it does: heads for the nearest thing it wants and takes the flight that ends closest. */
export function greedy(w, rng) {
  const full = w.letters.filter((l) => l.held).length >= straps(w), goals = w.letters.filter((l) => l.held || !full).map((l) => (l.held ? l.to : l.from));
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), goal = goals.sort((a, b) => gap(a, w.bird) - gap(b, w.bird))[0], ok = flights(w).filter((f) => f.ok);
  if (!goal || !ok.length) return anyRoof(w, rng);
  const hits = (f) => f.x === goal.x && f.y === goal.y, straight = ok.find(hits);
  if (straight) return straight;
  // it sees one flight further than the next, when it bothers to look
  if (rng.chance(0.6)) for (const f of ok.slice().sort((a, b) => a.turns - b.turns)) {
    const then = { ...w, bird: { x: f.x, y: f.y }, beat: w.beat + f.beats, kestrel: null };
    if (then.beat < PART && flights(then).some((g) => g.ok && hits(g))) return f;
  }
  return ok.sort((a, b) => gap(a, goal) + a.turns * 0.15 - gap(b, goal) - b.turns * 0.15)[0];
}

export const bots = {
  able: (w, me, { t, rng, memory: m }) => hands(w, m, t, rng, 8, () => { const f = best(w, m); return f && f.turns <= longest(w) ? f : anyRoof(w, rng); }),
  /** The able one with no need to think, for the demo loop. */
  quick: (w, me, { t, rng, memory: m }) => hands(w, m, t, rng, 0.8, () => { const f = best(w, m); return f && f.turns <= longest(w) ? f : anyRoof(w, rng); }),
  clumsy: (w, me, { t, rng, memory: m }) => hands(w, m, t, rng, 8, () => { const luck = rng(); return luck < 0.05 ? { way: rng.int(8), turns: 2 + rng.int(4) } : luck < 0.15 ? anyRoof(w, rng) : greedy(w, rng); }),
  /** Plans as well as the able one, but as if the air were still. */
  without: (w, me, { t, rng, memory: m }) => hands(w, m, t, rng, 8, () => best({ ...w, winds: w.winds.map((l) => l.map(() => [0, 0])) }, m) ?? { way: rng.int(8), turns: 2 + rng.int(4) }),
  idle: () => ({}),
};
