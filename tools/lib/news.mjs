// How often a game shows something it hasn't shown before, and how much goes on at once. Watch a play with it:
//   const news = newsOf(); playOut(game, { ..., watch: news.watch }); news.told() -> { half: [12, 4, 0], mix: [8, 11, 9], last: 31, first: [['wave', 3.2], ...] }
// New is: an event the rules never said before, or the same one with another kind in it (say('hit', { kind: 'toothbrush' })),
// or a kind of thing the world never held before ({ type: 'ghost' }). So kinds have to have names, under one of the words below.
// It can't tell a good surprise from a dull one. It can tell a game that has shown everything after two minutes.
const NAMED = /^(kind|type|sort|what|which|thing|tool|item|piece|toy|gift|card|rule|perk|weapon|area|room|place|level|field|chapter|season|weather|wave|boss)$/i;
export function newsOf() {
  const seen = new Map(), mix = [];
  const see = (what, t) => { if (!seen.has(what)) seen.set(what, t); (mix[Math.floor(t / 30)] ??= new Set()).add(what); };
  const name = (v) => (typeof v === 'string' ? v.length < 32 : Number.isInteger(v) && v >= 0 && v < 100);
  function walk(v, t, deep) {
    if (!v || typeof v !== 'object' || deep > 5 || ArrayBuffer.isView(v)) return;
    if (Array.isArray(v)) { for (let i = 0; i < v.length && i < 300; i++) walk(v[i], t, deep + 1); return; }
    for (const k in v) { const x = v[k]; if (typeof x === 'string' ? NAMED.test(k) && name(x) : false) see(`${k} ${x}`, t); else walk(x, t, deep + 1); }
  }
  return {
    watch(match, i) {
      const t = match.ctx.t;
      for (const e of match.events) { see(e.name, t); for (const k in e) if (k !== 'name' && NAMED.test(k) && name(e[k])) see(`${e.name} ${e[k]}`, t); }
      if (i % 30 === 0) walk(match.world, t, 0);
    },
    told(seconds) {
      const count = Math.max(1, Math.ceil(seconds / 30)), half = Array(count).fill(0); let last = 0;
      for (const t of seen.values()) { half[Math.min(count - 1, Math.floor(t / 30))]++; last = Math.max(last, t); }
      return { half, mix: Array.from({ length: count }, (_, i) => mix[i]?.size ?? 0), last, first: [...seen] };
    },
  };
}

/** The longest stretch with nothing new in it, in seconds from and to. The play's end counts as an end. */
export function longestDull({ first }, seconds) {
  const at = [0, ...first.map(([, t]) => t).sort((a, b) => a - b), seconds]; let best = [0, 0];
  for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] > best[1] - best[0]) best = [at[i - 1], at[i]];
  return best;
}
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** One line for a play: how long, what is new in each half minute, how much is going on, and where it goes quiet. */
export function newsLine(news, seconds) {
  const [a, b] = longestDull(news, seconds), rows = (l) => { const step = Math.ceil(l.length / 24); return step === 1 ? l.join(' ') : Array.from({ length: Math.ceil(l.length / step) }, (_, i) => l.slice(i * step, (i + 1) * step).reduce((x, y) => x + y, 0)).join(' '); }, every = Math.ceil(news.half.length / 24) * 30;
  return `new things: ${news.first.length} in ${clock(seconds)}, by ${every === 30 ? 'the half minute' : `each ${clock(every)}`}: ${rows(news.half)}. Kinds of thing going on at once: ${rows(every === 30 ? news.mix : news.mix.map((x, i) => (i % (every / 30) ? 0 : x)))}. Longest with nothing new: ${clock(a)} to ${clock(b)}`;
}

/**
 * Things that pile up (heap in game.js): each alone, then many at once, with the able robot or whoever plays it.
 * Each alone comes before the piles, and everything at once before both. Where time may run out (plays.mjs), a play that answers null wasn't played.
 * @returns {Promise<{ tried:number, duds:string[], broke:{ things:string[], bad:string }[], slow:number, worse:[string, number][], piles:number }>}
 */
export async function tryHeap(game, all, { bot = 'able', seconds = 60, piles = 24, seeds = 2 } = {}) {
  const { things } = game.heap, base = { bot, seconds, score: true }, sig = (r) => JSON.stringify([r.heard, r.seconds.toFixed(1), Math.round(r.score * 100), Object.entries(r.numbers).map(([k, v]) => [k, +v.toFixed(2)])]);
  const some = (n, k) => things.map((x, i) => [Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453 % 1, x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((p) => p[1]);
  const heaps = Array.from({ length: piles }, (_, k) => (k === 0 ? [...things] : k === 1 ? [...things, ...things] : some(2 + (k * 3) % Math.max(1, things.length - 1), k))), piled = heaps.map((heap, k) => all.play({ ...base, seed: `p${k}`, heap }, k ? 3 : 1).catch((e) => ({ bad: String(e.message).split('\n')[0], ms: 0, steps: 1 })));
  // one play that comes out different is enough to know that a thing does something. Only what changed nothing is tried again
  const plays = {}, plainOf = (i) => (plays[i] ??= all.play({ ...base, seed: `h${i}`, heap: [] }, 1)), alone = await Promise.all(things.map(async (x) => { const rs = []; for (let i = 0; i < seeds; i++) { const [r, p] = await Promise.all([all.play({ ...base, seed: `h${i}`, heap: [x] }, 2 + i), plainOf(i)]); rs.push(r); if (!r || !p || sig(r) !== sig(p)) break; } return [x, rs, await Promise.all(rs.map((_, i) => plainOf(i)))]; })), out = { tried: 0, duds: [], broke: [], slow: 0, piles: 0, worse: [] };
  for (const [x, rs, plain] of alone) { if ([...rs, ...plain].some((r) => !r)) continue; out.tried++; if (rs.every((r, i) => sig(r) === sig(plain[i]))) out.duds.push(x); const bad = rs.find((r) => r.bad); if (bad) out.broke.push({ things: [x], bad: bad.bad }); }
  for (const [k, r] of (await Promise.all(piled)).entries()) { if (!r) continue; out.piles++; if (r.bad) out.broke.push({ things: heaps[k], bad: r.bad }); out.slow = Math.max(out.slow, r.ms / r.steps); }
  return out;
}
