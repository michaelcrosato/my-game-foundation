// Does the game go on winning by itself? A stranger sat in a corner of a pool for 16 seconds without a shot: the waves popped, the score went from
// 16,310 to 18,940, and nothing was lost. A robot that does nothing from the start never finds that, because the world has to be full first.
// So: the able robot plays, then lets go in the middle, and what it still earns is held against the very same play with its hands on.
import { playing } from '../../base/match.js';
const SPAN = 15, AT = [0.35, 0.65], NAMES = ['score', 'points', 'total'], safely = (f) => { try { return f(); } catch { return 0; } };
/** @returns {{ share:number, spans:number, hurt:number, from:number, to:number, at:number }|null} share: what hands off earned of what hands on did, 0 to 1 and over. */
export function sitting(game, { seeds = ['sit1', 'sit2', 'sit3'], seconds = 120, ms = 4000, options } = {}) {
  if (!game.score || !game.bots?.able) return null;
  const until = performance.now() + ms, able = game.bots.able, spans = [];
  const run = (seed, stop, length, tell) => {
    const g = stop === null ? game : Object.assign(Object.create(Object.getPrototypeOf(game)), game, { bots: { ...game.bots, able: (w, me, x) => (x.t < stop ? able(w, me, x) : {}) } });
    let last = null; for (const it = playing(g, { seed, options, seconds: length }); ;) { const r = it.next(); last = r.value; tell(last); if (r.done || performance.now() > until) return { ...last, whole: r.done }; }
  };
  const worth = (r) => { const w = r.match.world; for (const v of [r.match.result && game.score(r.match.result, r), ...NAMES.flatMap((k) => [w[k], w.hero?.[k], w.people?.[0]?.[k]]), safely(() => game.score(w, r))]) if (Number.isFinite(v) && v) return +v; return 0; };
  for (const seed of seeds) {
    const line = []; let ended = null;
    try { ended = run(seed, null, seconds, (r) => { line[Math.round(r.seconds)] = worth(r); }); } catch { return null; }                                        // a score that only a result has says nothing about the middle
    if (!ended.whole) break; const long = ended.seconds; if (long < SPAN * 2) continue;
    for (const share of AT) {
      const stop = Math.floor(Math.min(long - SPAN - 1, long * share)), on = line[stop + SPAN] - line[stop]; if (!(on > 0)) continue;
      let off = 0, from = line[stop]; const r = run(seed, stop, stop + SPAN, (x) => { off = worth(x); }); if (!r.whole) break;
      spans.push({ share: Math.max(0, off - from) / on, hurt: r.over && r.match.result?.won !== true ? 1 : 0, from, to: off, at: stop });
    }
  }
  if (!spans.length) return null; const worst = spans.reduce((a, b) => (b.share > a.share ? b : a)), mid = spans.map((s) => s.share).sort((a, b) => a - b)[Math.floor(spans.length / 2)];
  return { share: mid, spans: spans.length, hurt: spans.filter((s) => s.hurt).length, from: worst.from, to: worst.to, at: worst.at };
}
