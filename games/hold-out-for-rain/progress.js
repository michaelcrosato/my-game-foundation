// What is kept between plays: which fields are crossed and how well, and the best in the Long Field.
import { FIELDS } from './fields.js';
let kept = null;
export const progress = (app) => (kept ??= app.store.load('fields', 1) ?? { at: {}, best: 0 });
/** The first four open one after the other; the Long Field opens with the first crossing. */
export const isOpen = (app, k) => k === 0 || (k === 5 ? !!progress(app).at[0] : !!progress(app).at[k - 1]);
export const nextUp = (app) => { for (let k = 0; k < 5; k++) if (!progress(app).at[k]) return k; return 5; };
export const drops = (app) => Object.values(progress(app).at).reduce((n, a) => n + 1 + (a.all ? 1 : 0) + (a.quick ? 1 : 0), 0);
export function onScreen(screen, app) {
  if (screen !== 'over' || !app.data) return;
  const p = progress(app), r = app.data;
  if (r.long) { r.before ??= p.best; r.record = r.far > r.before; if (r.record) p.best = r.far; }
  else if (r.won) { const a = (p.at[r.field] ??= { all: false, quick: false, time: 999, got: 0 }); r.record = r.time < a.time && a.time < 999; a.all ||= r.all; a.quick ||= r.quick; a.time = Math.min(a.time, r.time); a.got = Math.max(a.got, r.got); }
  app.store.save('fields', 1, p);
}
export const nameOf = (k) => FIELDS[k].name;
