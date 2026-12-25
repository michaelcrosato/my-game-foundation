// What the player has done: three marks a level, the best times, the ghosts, the frogs that are open.
import { LEVELS } from './levels.js';
import { FROGS } from './themes.js';
const fresh = () => ({ levels: LEVELS.map(() => ({ done: false, flies: 0, time: 0, ghost: null })), frog: 0, climb: 0, last: 0 });
export function marks(app) {
  if (app.marksKept) return app.marksKept;
  const d = { ...fresh(), ...(app.store.load('marks', 1) ?? {}) }, save = () => app.store.save('marks', 1, d);
  const of = (i) => { const l = d.levels[i]; return [l.done, l.flies >= 5, l.done && l.time <= LEVELS[i].par]; };
  const m = {
    data: d, of, save,
    count: () => d.levels.reduce((s, _, i) => s + of(i).filter(Boolean).length, 0),
    open: () => Math.min(FROGS.length, 1 + Math.floor(m.count() / 5)),
    get frog() { return Math.min(d.frog, m.open() - 1); },
    setFrog(i) { d.frog = i; save(); },
    reached: (i) => i === 0 || d.levels[i - 1].done || d.levels[i].done,
    next: () => { const i = d.levels.findIndex((l) => !l.done); return i < 0 ? 0 : i; },
    all: () => d.levels.every((l) => l.done),
    ghost: (i) => d.levels[i].ghost,
    /** A level is finished: keeps what is better, and says what is new. */
    finish(r, trail) {
      const l = d.levels[r.level], was = of(r.level), openWas = m.open(), first = !l.done, best = !l.done || r.time < l.time, old = l.time;
      l.done = true; l.flies = Math.max(l.flies, r.flies); if (best) { l.time = r.time; l.ghost = trail.slice(0, 4000); } d.last = r.level; save();
      return { was, now: of(r.level), first, best, old, frog: m.open() > openWas ? m.open() - 1 : null };
    },
    climbed(time) { const best = !d.climb || time < d.climb, old = d.climb; if (best) { d.climb = time; save(); } return { best, old }; },
  };
  return (app.marksKept = m);
}
