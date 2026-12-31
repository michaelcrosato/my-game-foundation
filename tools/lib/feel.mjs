// What a press does, measured. Two copies of one world go on from the same moment with the same dice. In one of them the
// player presses, in the other they don't, and everybody's other hands do exactly the same in both. So whatever is
// different between the two, number by number, the press did. It works for any game and needs to know nothing about it.
import { Match, Robot, mindOf, rivalsFor, startOf, keptOf } from '../../base/match.js';
import { Intent, Seat } from '../../base/input/seat.js';
import { readActions } from '../../base/input/actions.js';

// How a hand presses, in seconds. A quick tap of a finger lasts about 0.08 s. A quarter is a press that means it. A whole
// second is long enough for most things to reach where they are going, and two more to see them stop.
export const TAP = 0.08, SHORT = 0.25, LONG = 1, LEAD = 0.5, AFTER = 2;
const AGAIN = [0.05, 0.1, 0.17, 0.25, 0.4, 0.6, 0.9, 1.4];   // seconds from letting go of one tap to the next
const TURN = 0.03;                                         // radians a step: a stick pushed about half way
export const mid = (list) => { const s = list.filter((v) => v !== null && Number.isFinite(v)).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
const clip = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Every place where two worlds differ: path -> by how much. A word, a yes or no, or a thing that is only in one of them counts 1. */
export function apart(a, b, out = new Map(), path = '') {
  if (Object.is(a, b)) return out;
  if (typeof a === 'number' && typeof b === 'number') { if (Number.isFinite(b - a) && a !== b) out.set(path, b - a); return out; }
  if (typeof a === 'boolean' && typeof b === 'boolean') { out.set(`${path}?`, b - a); return out; }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') { out.set(`${path}?`, 1); return out; }
  if (Array.isArray(a) || ArrayBuffer.isView(a)) {
    // a long list of plain numbers is a board or a track left behind: how many places of it differ says enough
    if (Math.max(a.length, b.length) > 24 && typeof (a[0] ?? b[0]) === 'number') { let n = Math.abs(a.length - b.length); for (let i = Math.min(a.length, b.length) - 1; i >= 0; i--) if (a[i] !== b[i]) n++; if (n) out.set(`${path}[]?`, n); return out; }
    if (a.length !== b.length) out.set(`${path}.length?`, b.length - a.length);
    for (let i = Math.min(a.length, b.length) - 1; i >= 0; i--) if (a[i] !== b[i]) apart(a[i], b[i], out, `${path}[${i}]`);
    return out;
  }
  for (const k in b) if (a[k] !== b[k] && !(path === '' && isCopy(b, b[k]))) apart(a[k], b[k], out, path ? `${path}.${k}` : k);
  return out;
}
/** A game that can take a move back keeps a whole world inside its world. That one says everything twice. */
const isCopy = (world, part) => { if (!part || typeof part !== 'object') return false; const keys = Object.keys(world); return keys.length > 3 && keys.filter((k) => k in part).length > keys.length / 2; };
const reach = (world, path) => { let v = world; for (const k of path.match(/[^.[\]]+/g) ?? []) v = v?.[k]; return v; };

/** Ordinary moments: a robot plays, and the play is kept as it was every so often. Also what every number is like in ordinary play. */
export function momentsOf(game, { bot, seeds = 3, each = 4, options = {}, numbers = null, seconds = 60 }) {
  const moments = [], kept = [], ends = Math.min(seconds, game.lasts ?? seconds); if (keptOf(game, bot)) { each *= seeds; seeds = 1; }      // a play kept by hand has one seed: its own
  for (let n = 1; n <= seeds; n++) {
    const start = startOf(game, { bot, seed: n, options, numbers }), { seed } = start, match = new Match(game, start); start.set?.(match.world, match.ctx); const robots = rivalsFor(game, match, seed).map((r, i) => r ?? new Robot(game, mindOf(game, bot), i, seed)), saves = [];
    for (let i = 0; i * match.ctx.dt < ends && !match.result; i++) { if (i % Math.round(0.75 / match.ctx.dt) === 0) saves.push({ seed, t: match.ctx.t, saved: match.save() }); match.step(robots.map((r) => r.intent(match))); }
    kept.push(...saves.map((s) => s.saved.world));
    const room = saves.filter((s) => s.t + LEAD + LONG + AFTER < match.ctx.t);     // a moment with the end of the play in it is not an ordinary one
    for (let i = 0; i < each && room.length; i++) moments.push(room[Math.floor(((i + 0.5) / each) * room.length)]);
  }
  /** How far a number usually ranges, leaving out its rarest twentieth each way: what a change in it is measured against. */
  const usual = new Map(), range = (path) => {
    if (!usual.has(path)) { const v = kept.map((w) => reach(w, path)).filter(Number.isFinite).sort((a, b) => a - b), at = (p) => v[Math.floor(p * (v.length - 1))]; usual.set(path, v.length ? at(0.95) - at(0.05) || Math.abs(at(0.5)) : 0); }
    return usual.get(path);
  };
  return { moments, range };
}

/** The ways to press one action. Each is what the hand does `t` seconds after the press, or null when it is let go. */
export function handsFor(act) {
  if (act.kind === 'button') {
    const hold = (s) => (t) => (t < s ? 1 : 0), out = { tap: hold(TAP), short: hold(SHORT), long: hold(LONG) };
    if ([act.pad].flat().some((p) => p === 'Pad6' || p === 'Pad7')) out.half = (t) => (t < LONG ? 0.7 : 0);      // only a trigger has a half way
    for (const gap of AGAIN) out[`again ${gap}`] = (t) => (t < TAP || (t >= TAP + gap && t < 2 * TAP + gap) ? 1 : 0);
    return { ways: [out] };
  }
  const four = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
  const has = Object.keys(four).filter((d) => act.mouse || act.kind !== 'stick' || act.dirs[d].length), size = act.kind === 'look' ? TURN : act.kind === 'point' ? 0.2 : 1;
  return { ways: (has.length ? has : Object.keys(four)).map((d) => {
    const [x, y] = four[d], push = (by) => [x * size * by, y * size * by], hold = (s, by = 1) => (t) => (t < s ? push(by) : null);
    if (act.kind === 'point') return { name: d, tap: () => push(0.25), short: () => push(0.5), long: () => push(1) };      // a pointer goes to a place and stays there
    return { name: d, tap: hold(TAP), short: hold(SHORT), long: hold(LONG), half: hold(LONG, 0.5), back: (t) => (t < LONG ? push(1) : t < 2 * LONG ? push(-1) : null) };
  }) };
}

/** An Intent with one action taken out, and with another hand's doing of it put in. */
const PARTS = ['b', 's', 'l', 'a', 'p'];
function swap(intent, name, from = null) {
  const data = { ...intent.data };
  for (const k of PARTS) { data[k] = { ...data[k] }; if (k === 'p' && !from) continue; delete data[k][name]; if (from?.data[k][name]) data[k][name] = from.data[k][name]; }
  return new Intent(data);
}

/**
 * Presses one action at one moment, in every way at once, beside a copy where nobody does. All step together.
 * @returns {{ says, traces, script }} traces: way -> { paths: path -> numbers since the press, first event }, script: what every hand did, for the pictures
 */
export function pressAt(game, moment, act, hands, { bot, numbers = undefined, project = null }) {
  const load = () => Match.load(game, JSON.parse(JSON.stringify(moment.saved)), numbers), base = load(), dt = base.ctx.dt, actions = readActions(game.actions);
  const lead = Math.round(LEAD / dt), last = lead + Math.round((LONG + AFTER) / dt), names = Object.keys(hands).filter((k) => typeof hands[k] === 'function');
  const robots = rivalsFor(game, base, moment.seed).map((r, i) => r ?? new Robot(game, mindOf(game, bot), i, moment.seed)); robots[0].seat.project = project;
  const runs = names.map((way) => { const hand = new Seat(0, actions, {}); hand.project = project; return { way, hand, match: load(), paths: new Map(), said: [], script: [] }; });
  const still = []; let rest = null;
  for (let i = 0; i < last; i++) {
    const wants = robots.map((r) => r.intent(base)), t = (i - lead) * dt; if (act.kind === 'point') wants[0] = new Intent({ p: { ...wants[0].data.p } });      // a hand that points does nothing else, or the robot's stick would fight it
    rest ??= act.kind === 'point' ? [...(wants[0].data.p[act.name] ?? [0.5, 0.5])].slice(0, 2) : null;
    if (rest) wants[0].data.p[act.name] = [...rest, ...(project ? [project(...rest)] : [])];
    const quiet = [swap(wants[0], act.name, rest ? wants[0] : null), ...wants.slice(1)]; still.push(quiet.map((q) => q.data));
    const heard = base.step(quiet).map((e) => e.name);
    for (const r of runs) {
      let w = t > -dt / 2 ? hands[r.way](t + dt / 2) : null; if (rest) w = [clip(rest[0] + (w?.[0] ?? 0), 0.02, 0.98), clip(rest[1] + (w?.[1] ?? 0), 0.02, 0.98)];
      r.hand.want({ [act.name]: w });
      const mine = [swap(quiet[0], act.name, r.hand.sample(dt)), ...quiet.slice(1)]; r.script.push(mine.map((q) => q.data));
      const left = heard.slice(); for (const e of r.match.step(mine)) { const k = left.indexOf(e.name); if (k >= 0) left.splice(k, 1); else if (i >= lead) r.said.push([i - lead, e.name]); }
      if (i < lead) continue;
      for (const [path, d] of apart(base.world, r.match.world)) { let s = r.paths.get(path); if (!s) r.paths.set(path, (s = new Float64Array(last - lead))); s[i - lead] = d; }
    }
  }
  for (const r of runs) for (const s of r.paths.values()) { let off = 0; for (let i = 1; i < s.length; i++) { s[i] += off; const j = Math.sign(s[i] - s[i - 1]); if (Math.abs(s[i] - s[i - 1] - j * 2 * Math.PI) < 0.35) { off -= j * 2 * Math.PI; s[i] -= j * 2 * Math.PI; } } }     // an angle that went round
  for (const r of runs) for (const s of r.paths.values()) { const was = s.slice(); for (let i = 1; i < s.length - 1; i++) s[i] = Math.max(Math.min(was[i - 1], was[i]), Math.min(Math.max(was[i - 1], was[i]), was[i + 1])); }     // one step out of line is a counter going round, not a move
  return { traces: Object.fromEntries(runs.map((r) => [r.way, { paths: r.paths, said: r.said }])), still, scripts: Object.fromEntries(runs.map((r) => [r.way, r.script])), lead, dt, moment, way: hands.name ?? '', over: !!base.result };
}

// ---- from numbers to what a hand would say about them ----
/**
 * The shape of one curve: d is how far a number is from where it would have been, `on` how many steps the hand held.
 *   level  it goes somewhere and stays while held    grows  it goes on as long as it's held    kick  it's over before the hand lets go
 * half and most are the seconds to half and nine tenths of the way, past is how far it overshoots. After letting go, rest is
 * how long until it stops, home whether it stops where it would have been anyway, back how far it swings past that.
 */
export function shapeOf(d, on, dt) {
  let top = 0, s = 1; for (let i = 0; i < Math.min(on, d.length); i++) if (Math.abs(d[i]) > top) { top = Math.abs(d[i]); s = Math.sign(d[i]); }
  if (!top) return null;
  const v = Array.from(d, (x) => x * s), mean = (a, b) => { let t = 0; for (let i = a; i < b; i++) t += v[i]; return t / Math.max(1, b - a); }, bit = Math.max(1, Math.round(0.08 / dt));
  const end = mean(Math.max(0, on - bit), on), before = mean(Math.floor(on * 0.7), Math.floor(on * 0.7) + bit);
  const kind = end < 0.25 * top ? 'kick' : end - before > 0.1 * top ? 'grows' : 'level', goal = kind === 'level' ? end : top;
  const when = (part) => (v.findIndex((x) => x >= part * goal) + 1) * dt;
  // after letting go: the first time it's back, or, if it stays, the first time it has all but stopped. Later is other things' doing
  const last = Math.abs(v[on - 1]) || goal, speed = (i) => Math.abs(v[Math.min(i + 3, v.length - 1)] - v[i]) / 3, still = goal * 0.004, was = Math.max(speed(Math.max(0, on - 4)), still) * 0.15;
  let rest = null, home = false; for (let i = on - 1; i < v.length; i++) if (v[i] <= 0.15 * last) { rest = i; home = true; break; }
  if (!home) for (let i = on - 1; i < v.length - 6; i++) if (speed(i) <= Math.max(was, still) && speed(i + 3) <= Math.max(was, still)) { rest = i; break; }
  const back = home ? Math.max(0, ...v.slice(rest, rest + Math.round(0.5 / dt)).map((x) => -x)) / goal : 0;
  return { kind, goal: goal * s, half: when(0.5), most: when(0.9), past: kind === 'level' ? Math.max(0, top / goal - 1) : 0, rest: rest === null ? null : (rest - on + 1) * dt, home, back };
}
const biggest = (d, to = d.length) => { let m = 0; for (let i = 0; i < Math.min(to, d.length); i++) m = Math.max(m, Math.abs(d[i])); return m; };
const firstOf = (d) => d.findIndex((v) => v !== 0);

/**
 * All the moments of one action put together: which numbers it moves, in order, and how.
 * Boats[0].v at every moment is one number. So is the v of whichever boat it was, when that changes from moment to moment.
 */
export function readAction(runs, act, range) {
  const { dt } = runs[0], on = Math.round(LONG / dt), soon = Math.round(0.25 / dt), groups = new Map();
  const series = (run, way, parts) => {                    // one number, or the two or three parts of one arrow, seen along the way it went
    const one = parts.map((p) => run.traces[way]?.paths.get(p)); if (!one.some(Boolean)) return null; if (parts.length === 1) return one[0];
    const n = one.find(Boolean).length, long = parts.map((p) => run.traces.long.paths.get(p)); let at = 0, far = 0;
    for (let i = 0; i < on; i++) { const h = Math.hypot(...long.map((d) => d?.[i] ?? 0)); if (h > far) { far = h; at = i; } }
    return Float64Array.from({ length: n }, (_, i) => one.reduce((t, d, k) => t + (d?.[i] ?? 0) * (long[k]?.[at] ?? 0), 0) / (far || 1));
  };
  const seen = runs.map((run) => {                         // key -> whose -> what moved
    const mine = new Map();
    for (const [path, d] of run.traces.long.paths) {
      const key = path.replace(/\[\d+\]/g, '[*]').replace(/(^|[.\]]|v|a|u)[xyz]$/, '$1xyz'), who = path.replace(/[xyz]$/, ''), all = mine.get(key) ?? new Map(), was = all.get(who); mine.set(key, all);
      if (was) { was.parts.push(path); was.peak = Math.max(was.peak, biggest(d)); was.first = Math.min(was.first, firstOf(d)); } else all.set(who, { who, first: firstOf(d), peak: biggest(d), parts: [path] });
    }
    return mine;
  });
  // of six boats the one that moves first is yours, and the rest is what came of it. The same one each time, if it can be
  for (const key of new Set(seen.flatMap((m) => [...m.keys()]))) {
    const best = seen.map((m) => [...(m.get(key)?.values() ?? [])].sort((a, b) => a.first - b.first || b.peak - a.peak)[0]), often = {}; for (const b of best) if (b) often[b.who] = (often[b.who] ?? 0) + 1;
    const usual = Object.keys(often).sort((a, b) => often[b] - often[a])[0], g = { key, at: [] }; groups.set(key, g);
    runs.forEach((run, m) => {
      let o = best[m]; if (!o) return; const same = seen[m].get(key).get(usual); if (same && same.first <= o.first + 3) o = same;
      const d = series(run, 'long', o.parts), peak = biggest(d, on), of = Math.max(...o.parts.map(range)), steps = new Set(); let climb = 0, whole = key.endsWith('?') || d.every((x) => Math.abs(x - Math.round(x)) < 1e-9); for (let i = 1, k = 0; i < on; i++) climb = Math.max(climb, (k = d[i] !== d[i - 1] ? k + 1 : 0)); if (climb > 2 && !key.endsWith('?')) whole = false;     // a speed can climb by whole numbers too
      let ticks = 0, moves = 0, jumps = 0;
      for (let i = o.first + 1; i < d.length; i++) { const by = Math.abs(d[i] - d[i - 1]); if (by > peak / 2) jumps++; if (i >= on) continue; if (by > 1e-12) { moves++; if (Math.abs(by - dt) < 1e-7) ticks++; } if (steps.size < 6) steps.add(d[i]); }
      // a clock counts seconds and a wheel goes round and round: neither is an answer. An echo is the button itself, written down
      g.at[m] = { ...o, peak, ratio: Math.min(1, of > 1e-9 ? peak / of : 1), clock: (moves > 4 && ticks > moves * 0.6) || (jumps > 2 && !whole), whole, echo: act.kind !== 'point' && Math.abs(peak - 1) < 1e-9 && steps.size <= 1 && d.slice(on + 1).every((x) => !x) };
    });
  }
  const most = (l, f) => l.filter(f).length > l.length / 2, ways = [...new Set(runs.map((r) => r.way))];
  // a number is the press's own when it moves soon after it. What moves later is what came of it, and is left out
  for (const g of groups.values()) { const all = g.at.filter(Boolean).length; g.at = g.at.map((x) => (x && x.first <= soon ? x : undefined)); g.own = g.at.filter(Boolean).length >= all * 0.4; }
  const list = [...groups.values()].filter((g) => g.own).map((g) => { const has = g.at.filter(Boolean); return { ...g, n: has.length, first: mid(has.map((x) => x.first)), ratio: mid(has.map((x) => x.ratio)), clock: most(has, (x) => x.clock), whole: has.every((x) => x.whole), echo: has.every((x) => x.echo) }; });
  const said = runs.map((r) => r.traces.long.said.filter(([i]) => i <= 2 * soon)), own = list.filter((g) => g.n && !g.clock);
  const works = runs.map((r, m) => own.some((g) => g.at[m]?.ratio > 0.02 && (!g.at[m].echo || said[m].length))), curve = (g, m, way = 'long') => (g.at[m] ? series(runs[m], way, g.at[m].parts) : null);
  for (const g of own) {                                   // up and down move other numbers than left and right, so the way that moves it most speaks for it
    const share = Math.max(...ways.map((w) => { const of = runs.map((_, m) => m).filter((m) => runs[m].way === w && works[m]); return of.length ? of.filter((m) => g.at[m]).length / of.length : 0; }));
    const s = runs.map((_, m) => { const d = curve(g, m); return d ? shapeOf(d, on, dt) : null; }), many = (k) => s.filter((x) => x?.kind === k).length;
    g.kind = ['level', 'grows', 'kick'].sort((a, b) => many(b) - many(a))[0]; g.shapes = s.filter((x) => x?.kind === g.kind);
    g.share = share; g.score = g.ratio * share * (6 / (6 + g.first)) * (g.kind === 'grows' && act.kind !== 'look' ? 0.6 : 1);      // what goes on growing is mostly the sum of something else
  }
  let numbers = own.filter((g) => !g.whole && !g.echo).sort((a, b) => b.score - a.score);
  // a speed and the place it makes are one thing told twice. When the speed dies out by itself, the place says it better
  const speedOf = (v, p) => { let same = 0, all = 0; runs.forEach((_, m) => { const a = curve(p, m), b = curve(v, m); if (a && b) for (let i = 1; i < on; i++) { same += Math.abs(a[i] - a[i - 1] - b[i] * dt); all += Math.abs(a[i] - a[i - 1]); } }); return all > 0 && same < all * 0.35; };
  numbers = numbers.filter((v) => v.kind !== 'kick' || v.shapes.length < v.n * 0.7 || !numbers.some((p) => p !== v && speedOf(v, p)));
  return { act, runs, dt, works, said, numbers, counts: own.filter((g) => g.whole || g.echo).sort((a, b) => b.score - a.score), curve };
}

/** boats[0].v, or boats[*].v when it isn't always the same boat; me.vx+vz for the parts of an arrow that moved. */
export function nameOf(g) {
  const has = g.at.filter(Boolean), same = new Set(has.map((x) => x.who)).size === 1, who = same ? has[0].who : g.key.replace(/xyz$/, ''), parts = [...new Set(has.flatMap((x) => (x.parts.length > 1 || /[xyz]$/.test(x.parts[0]) ? x.parts.map((p) => p.at(-1)) : [])))].sort();
  return (g.key.endsWith('xyz') ? parts.map((p, i) => (i ? who.match(/[^.\]]*$/)[0] : who) + p).join('+') : same ? has[0].parts[0] : g.key).replace(/\?$/, '');
}
/** How far a number goes in one way of pressing, as a middle over the moments. */
export function farOf(read, g, way) { const held = { tap: TAP, short: SHORT }[way] ?? LONG; return mid(read.runs.map((_, m) => { const d = read.works[m] ? read.curve(g, m, way) : null; return d ? biggest(d, Math.round((held + 0.5) / read.dt)) : null; })); }

/**
 * After one tap, how soon does a second one work? It works when the game says something to it, or when it moves the action's
 * own numbers at least a quarter as much as the first did, in the quarter second after it. Seconds from the first press, or null when no second tap did.
 */
export function lockOf(read) {
  const { runs, dt, numbers, counts } = read, soon = Math.round(0.25 / dt), out = [];
  const usual = new Map([...numbers.slice(0, 3), ...counts.slice(0, 2)].map((g) => [g, mid(runs.map((_, m) => { const d = read.curve(g, m, 'tap'); return d && biggest(d, soon); }))])), own = [...usual.keys()].filter((g) => usual.get(g) > 0).slice(0, 2);
  runs.forEach((run, m) => {
    if (!own.some((g) => { const d = read.curve(g, m, 'tap'); return d && biggest(d, soon) > 0.3 * usual.get(g); })) return;     // the first tap has to have done something
    const says = (gap) => { const from = Math.round((TAP + gap) / dt), left = run.traces.tap.said.map(String); return run.traces[`again ${gap}`].said.some((e) => e[0] >= from && e[0] <= from + 6 && !left.includes(String(e))); };
    const works = (gap) => says(gap) || own.some((g) => { if (!g.at[m]) return false; const one = read.curve(g, m, 'tap'), two = read.curve(g, m, `again ${gap}`), from = Math.round((TAP + gap) / dt); if (!one || !two) return false; const more = one.map((v, i) => two[i] - v).slice(from, from + soon); return biggest(more) > 0.25 * biggest(one, soon); });
    const gap = AGAIN.find(works); out.push(gap === undefined ? Infinity : TAP + gap);
  });
  out.sort((a, b) => a - b); return out.length ? out[out.length >> 1] : null;
}
/** From pushed over one way to pushed over the other: seconds until it's through the middle, and until it goes as fast that way. */
export function turnOf(read, g) {
  const on = Math.round(LONG / read.dt), all = read.runs.map((_, m) => { const d = read.curve(g, m, 'back'); if (!d) return null; const s = Math.sign(d[on - 1]) || 1, goal = Math.abs(d[on - 1]), there = -s * d[2 * on - 1]; if (there < 0.6 * goal || there > 1.6 * goal) return null;     // only what goes as far one way as the other can be thrown over
    const i = d.findIndex((v, k) => k >= on && v * s <= 0), j = d.findIndex((v, k) => k >= on && v * s <= -0.9 * goal); return { through: i < 0 ? null : (i - on + 1) * read.dt, over: j < 0 ? null : (j - on + 1) * read.dt }; }).filter(Boolean);
  return all.length < read.works.filter(Boolean).length / 2 ? null : { through: mid(all.map((x) => x.through)), over: mid(all.map((x) => x.over)) };
}
