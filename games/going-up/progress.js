// What the game remembers between visits: the highest department, the best floor, the quickest trip to the roof.
export const progress = (app) => ({ reach: 0, best: 0, one: 0, roof: null, ...(app.store.load('progress', 1) ?? {}) });
export const keep = (app, p) => app.store.save('progress', 1, p);
export function reached(app, d) { if (app.demo || app.behind) return; const p = progress(app); if (Math.min(7, d) > p.reach) { p.reach = Math.min(7, d); keep(app, p); } }
/** Called once when a play is over. Says what was beaten. */
export function record(app, r) {
  if (!r || r.noted) return r?.noted ?? {}; const p = progress(app), beat = { floor: r.floor > p.best && p.best > 0, one: r.best > p.one && p.one > 0, roof: r.roofAt && r.start === 0 && (!p.roof || r.roofAt < p.roof) };
  beat.was = p.best; p.best = Math.max(p.best, r.floor); p.one = Math.max(p.one, r.best); if (r.roofAt && r.start === 0) p.roof = Math.min(p.roof ?? 1e9, r.roofAt); keep(app, p); r.noted = beat; return beat;
}
