// One play of a game: its rules, its world, its random numbers. No page, no picture, no clock.
// The app runs one in step with the screen. The tools run thousands, as fast as they go. It is the same code.

import { makeRng } from './rng.js';
import { Seat, Intent } from './input/seat.js';
import { readActions } from './input/actions.js';
import { Hands } from './tape.js';

/** { speed: 4, jump: { v: 9, min: 4, max: 16, say: 'Jump height' } } -> the plain values the rules read */
export const plainNumbers = (numbers = {}) => Object.fromEntries(Object.entries(numbers).map(([k, d]) => {
  const v = d && typeof d === 'object' && 'v' in d ? d.v : d;
  if (typeof v === 'function' || (v && typeof v === 'object' && !Array.isArray(v))) throw new Error(`numbers.${k} is ${typeof v === 'function' ? 'a function' : `an object without a v: { ${Object.keys(v).slice(0, 4).join(', ')} }`}. A number is 4 or { v: 4, min: 1, max: 12, say: 'Speed' }. Did it end up inside the wrong brackets?`);
  return [k, v];
}));

export class Match {
  /** `seats` is how many people play. With game.seats.fill the computer takes the places that are left. */
  constructor(game, { seed = 1, options = {}, seats = 1, numbers = null } = {}) {
    this.game = game; this.seed = seed; this.people = seats; this.count = Math.max(seats, game.seats?.fill ?? 0);
    this.n = numbers ?? plainNumbers(game.numbers);
    this.events = []; this.offers = []; this.result = null; this.tick = 0;
    const m = this;
    this.ctx = {
      rng: makeRng(`${game.id}/${seed}`), n: this.n, dt: 1 / (game.step_hz ?? 60), t: 0, tick: 0,
      options: { ...game.options, ...options }, seats: [], count: this.count, people: this.people,
      /** Tell the show something happened: a sound, a spark, a shake. Never changes the rules. The name comes last: data may hold a `name` of its own, and would take its place. */
      say(name, data = {}) { m.events.push({ ...data, name }); },
      /** Shows player i a touch button only while it does something: offer(i, 'use', 'Knock'), then offer(i, 'use', null). */
      offer(i, action, words) { m.offers.push([i, action, words]); },
      /** The play is over. The first result stands. */
      end(result = {}) { m.result ??= { ...result, seconds: m.ctx.t }; },
    };
    this.world = game.begin(this.ctx);
  }
  /** @param {import('./input/seat.js').Intent[]} intents one for each seat */
  step(intents) {
    this.events.length = 0; this.offers.length = 0;
    if (this.result && !this.game.goesOn) return this.events;
    this.ctx.seats = intents;
    this.game.step(this.world, this.ctx);
    this.ctx.tick = ++this.tick; this.ctx.t = this.tick * this.ctx.dt;
    return this.events;
  }
  /** A short number for the whole world: two runs with the same seed and the same presses must give the same one. */
  hash() { return hashOf(this.game.hash ? this.game.hash(this.world) : this.world); }
  /** All there is to write down. The world in it is the running one: save() gives a copy. */
  plain() { return { seed: this.seed, tick: this.tick, rng: this.ctx.rng.save(), world: this.world, options: this.ctx.options, people: this.people }; }
  save() { return JSON.parse(JSON.stringify(this.plain())); }
  static load(game, saved, numbers) {
    const m = new Match(game, { seed: saved.seed, options: saved.options, seats: saved.people, numbers });
    m.world = saved.world; m.tick = saved.tick; m.ctx.tick = saved.tick; m.ctx.t = saved.tick * m.ctx.dt; m.ctx.rng.load(saved.rng);
    return m;
  }
}

export function hashOf(value) {
  let h = 0x811c9dc5;
  const eat = (text) => { for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); };
  const seen = new Set();
  (function walk(v = null) {                               // undefined in a list comes out of JSON as null
    if (v === null || typeof v !== 'object') { eat(typeof v === 'function' ? 'f' : `${typeof v}${Object.is(v, -0) ? 0 : v}`); return; }
    if (seen.has(v)) { eat('again'); return; }
    seen.add(v);
    if (v instanceof Map) { eat('M'); for (const [k, x] of v) { walk(k); walk(x); } return; }
    if (v instanceof Set) { eat('S'); for (const x of v) walk(x); return; }
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { eat(`[${v.length}`); for (let i = 0; i < v.length; i++) walk(v[i]); return; }
    for (const k of Object.keys(v).sort()) if (v[k] !== undefined) { eat(k); walk(v[k]); }                     // a key set to undefined is as good as none, and JSON drops it
  })(value);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Finds the first place in a world that isn't a real number, as a path. Null when all is well. */
export function badNumber(value, path = 'world', depth = 0) {
  if (typeof value === 'number') return Number.isFinite(value) ? null : path;
  if (!value || typeof value !== 'object' || depth > 9) return null;
  if (ArrayBuffer.isView(value) || Array.isArray(value)) { for (let i = 0; i < value.length; i++) { const b = badNumber(value[i], `${path}[${i}]`, depth + 1); if (b) return b; } return null; }
  for (const k in value) { const b = badNumber(value[k], `${path}.${k}`, depth + 1); if (b) return b; }
  return null;
}

/** A player made of code. It holds a real seat and presses real actions, so what it can do a player can. */
export class Robot {
  /** @param {(world:any, me:number, o:{rng:any, n:any, t:number, memory:any, ctx:any, actions:any, game:any})=>any} mind */
  constructor(game, mind, index = 0, seed = 1, device = null) {
    this.seat = new Seat(index, readActions(game.actions), {}); this.seat.device = device;
    this.mind = mind; this.index = index; this.memory = {}; this.rng = makeRng(`robot/${seed}/${index}`);
    this.hands = mind?.kept ? new Hands(mind.kept, index, this.seat.actions, 1 / (game.step_hz ?? 60)) : null;      // somebody's own presses need no mind
  }
  intent(match) {
    if (this.hands) return this.hands.intent(match);
    this.seat.want(this.mind?.(match.world, this.index, { rng: this.rng, n: match.n, t: match.ctx.t, memory: this.memory, ctx: match.ctx, actions: this.seat.actions, game: match.game }) ?? {});
    return this.seat.sample(match.ctx.dt);
  }
  /** What it remembers, how its dice stand and what it holds down, to write beside a saved play; and back again. */
  plain() { const s = this.seat; return { memory: this.memory, rng: this.rng.save(), buttons: [...s.buttons], steps: [...s.steps], pointer: s.pointer, wants: s.wants }; }
  load({ memory, rng, buttons, steps, pointer, wants }) { this.memory = memory; this.rng.load(rng); Object.assign(this.seat, { buttons: new Map(buttons), steps: new Map(steps), pointer, wants }); }
}

/** Plain data again, all the way down: a world as it is now, to look at later. */
export function copyOf(v) {
  if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) { const out = []; for (let i = 0; i < v.length; i++) out.push(copyOf(v[i])); return out; }
  if (Object.getPrototypeOf(v) !== Object.prototype) return structuredClone(v); const out = {}; for (const k of Object.keys(v)) out[k] = copyOf(v[k]); return out;
}

/**
 * What a person's eyes and thumbs do, in seconds. Pressing at the sight of something simple takes 0.2 to 0.3 s, and a choice
 * longer. But people learn to play ahead: they press for where things will be, and are out by some hundredths, not by a quarter.
 * sees: how old what they see is. change: the least time between two decisions. thumb: how early or late a press lands, at most.
 * push: how far off a stick is pushed, as a part of its way. miss: how many presses never happen.
 */
export const HANDS = {
  late: { sees: 0.25, change: 0.25, thumb: 0.12, push: 0.15, miss: 0.06 },          // someone new to the game
  practised: { sees: 0.2, change: 0.2, thumb: 0.05, push: 0.08, miss: 0.02 },     // after an evening of it
};
/**
 * The game's own able mind with a person's hands. It is shown the world as it was, played on in its head with the real rules to
 * where its thumbs are now: it knows what its own hands did, as anyone does, and what anyone or anything else did only when it sees it.
 * (Without that it steers by what it hasn't felt yet, swings from side to side and calls half of all games hopeless.)
 * What it can't tell you: it plays as boldly as the able one, where a person with slow hands slows down. And a surprise that the
 * world already holds, like a timer about to go off, it sees coming a moment early.
 */
const handsOf = ({ sees, change, thumb, push, miss }) => (world, me, o) => {
  const { ctx, rng, actions, game } = o, now = ctx.tick, steps = (s) => Math.round(s / ctx.dt), ahead = steps(thumb), none = () => {};
  // seen: worlds on their way to its eyes. world, at: the one in its head, and the step it has got to: this one, for whoever sits down in the middle of a play.
  // thumbs: what each will do, and at which step
  const m = (o.memory.hands ??= { at: now, world: copyOf(world), seat: new Seat(me, actions, {}), seen: [], did: [], own: {}, thumbs: Object.fromEntries(Object.keys(actions).map((a) => [a, []])), was: {}, again: {}, press: -99, stick: 0 });
  const thumbsAt = (step) => { const out = {}; for (const a in m.thumbs) { const list = m.thumbs[a]; let i = list.length - 1; while (i >= 0 && list[i][0] > step) i--; out[a] = list[i]?.[1]; } return out; };
  if (now) m.did[(now - 1) % 256] = ctx.seats;
  if (now % steps(change) === 0) m.seen.push([now, copyOf(world), ctx.seats]);
  if (m.seen[0]?.[0] <= now - steps(sees)) { [m.at, m.world, m.others] = m.seen.shift(); m.seat = new Seat(me, actions, {}); m.seat.want(thumbsAt(now - 1)); m.seat.sample(ctx.dt); }
  const c = { ...ctx, rng, say: none, offer: none, end: none };       // two or three steps in its head for each one played: this is where a check spends most of its time, so nothing is made twice
  for (; m.at < now + ahead; m.at++) {
    let mine = m.did[m.at % 256]?.[me]; if (m.at >= now) { m.seat.want(thumbsAt(m.at)); mine = m.seat.sample(ctx.dt); }
    const seats = [mine]; if (ctx.count > 1) for (let i = 0; i < ctx.count; i++) seats[i] = i === me ? mine : m.others?.[i] ?? new Intent();
    c.t = m.at * ctx.dt; c.tick = m.at; c.seats = seats; game.step(m.world, c);
  }
  const t = m.at * ctx.dt, want = game.bots?.able?.(m.world, me, { ...o, t, ctx: { ...ctx, t, tick: m.at }, memory: m.own }) ?? {};
  const slip = () => now + Math.round(rng() * 2 * ahead), off = () => 1 + (rng() * 2 - 1) * push, fresh = now >= m.stick; if (fresh) m.stick = now + steps(change);
  for (const { name, kind } of Object.values(actions)) {
    const w = want[name], list = m.thumbs[name], again = w && m.again[name] <= now, put = (step, v) => list.push([Math.max(step, list.at(-1)?.[0] ?? 0), v]);
    if (kind === 'button') {
      const last = list.at(-1) ?? [0, 0];
      if (!!w === !!m.was[name] && !again) { if (last[1] && w && fresh && +w !== last[1]) put(slip(), +w); }                      // a trigger, pulled further or less far
      else if (!w) { if (last[1]) put(Math.max(slip(), last[0] + steps(0.05)), 0); }
      else { const step = Math.max(slip(), m.press + steps(change)); if (step <= now + 2 * steps(change) + 2 * ahead && rng() >= miss) { put((m.press = step), +w); m.again[name] = Infinity; } else m.again[name] = now + steps(sees + change); }   // the thumbs work through what they were told, up to a point; what never happened and is still wanted is seen, and tried again
      m.was[name] = w;
    } else if (kind === 'look') put(m.at, w && [w[0] * off(), w[1] * off()]);
    else if (fresh) { const [x, y] = Array.isArray(w) ? w : [w?.x, w?.y], was = list.at(-1)?.[1]?.at; put(slip(), w && (typeof w.at === 'object' ? { at: Object.fromEntries(Object.entries(w.at).map(([k, v]) => [k, v + (v - (was?.[k] ?? v)) * (off() - 1) * 0.2])) } : kind === 'point' ? [x + (off() - 1) * 0.1, y + (off() - 1) * 0.1] : [x * off(), y * off()])); }
    while (list[1]?.[0] < now) list.shift();
  }
  return thumbsAt(now);
};

// The robots that fit any game: one hammers everything, one leans on everything, and if either does well the game has a hole.
// `late` and `practised` are the game's own able mind with a person's hands: what they can't do, few people will.
const some = (rng, a) => (a.kind === 'button' ? rng() < 0.5 : a.kind === 'look' ? [(rng() - 0.5) * 0.12, (rng() - 0.5) * 0.06] : a.kind === 'point' ? [rng(), rng()] : [rng() * 2 - 1, rng() * 2 - 1]);
export const ANY_BOTS = {
  masher: (world, me, { rng, memory: m, t, actions }) => { if (!(t < m.next)) { m.next = t + 0.05 + rng() * 0.2; m.want = Object.fromEntries(Object.values(actions).map((a) => [a.name, some(rng, a)])); } return m.want; },
  leaner: (world, me, { rng, memory: m, t, actions }) => { if (!(t < m.next)) { m.next = t + 3 + rng() * 5; m.way = [rng() * 2 - 1, rng() * 2 - 1]; } return Object.fromEntries(Object.values(actions).map((a) => [a.name, a.kind === 'button' ? 1 : a.kind === 'look' ? [m.way[0] * 0.01, 0] : a.kind === 'point' ? [m.way[0] / 2 + 0.5, m.way[1] / 2 + 0.5] : m.way])); },
  late: handsOf(HANDS.late), practised: handsOf(HANDS.practised),
};
export const mindOf = (game, name) => { const kept = keptOf(game, name); return kept ? Object.assign(() => ({}), { kept }) : game.bots?.[name] ?? ANY_BOTS[name] ?? (() => ({})); };
/**
 * Hands in a robot's place: 'tape:<word>' is the play that somebody kept with tools/sit.mjs, { seed, options, seats, numbers, view, actions, tape, ... }.
 * The tools read them from games/<id>/tapes/ into game.tapes, and the build puts in those that clips ask for. Null for any other name.
 */
export function keptOf(game, bot) {
  const [name] = [bot].flat(), word = typeof name === 'string' && name.startsWith('tape:') ? name.slice(5) : null; if (word === null) return null;
  if (!game.tapes?.[word]) throw new Error(`There is no tape "${word}". There are: ${Object.keys(game.tapes ?? {}).join(', ') || 'none'}. Play it by hand, then: node tools/sit.mjs keep <name> ${word}`);
  return game.tapes[word];
}
/** Who plays it where nobody was named: the able robot, or else a play that was kept by hand, one that reaches an end first. Null when there is neither. */
export function playerOf(game) { const all = Object.entries(game.tapes ?? {}), [word] = all.find(([, t]) => t.end) ?? all[0] ?? []; return game.bots?.able ? 'able' : word ? `tape:${word}` : null; }
/** How a view, a clip or a tool's play starts, { bot, seed, options, seats, numbers, set }. Presses are only a play from where they began, so a tape brings all of that itself, and the set() of the view it began in. A list of robots without `seats` is a play for as many. */
export function startOf(game, o) {
  const t = keptOf(game, o.bot); if (!t) return Array.isArray(o.bot) && o.bot.length > 1 && o.seats == null ? { ...o, seats: Math.min(o.bot.length, game.seats?.most ?? 1) } : o; const { seed, options, seats, numbers, view } = t;
  return { ...o, seed, options, seats, numbers: numbers || o.numbers ? { ...plainNumbers(game.numbers), ...o.numbers, ...numbers } : null, set: view ? game.views?.[view]?.set : undefined };
}
/** How long a view may take to come to its moment: its `seconds`, or as long as the play that was kept by hand, or with only an `until` as long as a play may last. */
export const longestOf = (game, v) => v.seconds ?? keptOf(game, v.bot)?.seconds ?? (v.until ? game.lasts ?? 180 : 0);
/** Which robot plays an empty place: seats.rivals is a name, a list of names, or (i, options) => name. */
export function rivalsFor(game, match, seed = 1) {
  const r = game.seats?.rivals ?? 'able', name = (i) => (typeof r === 'function' ? r(i, match.ctx.options) : [r].flat()[(i - match.people) % [r].flat().length]);
  return Array.from({ length: match.count }, (_, i) => (i < match.people ? null : new Robot(game, mindOf(game, name(i)), i, seed)));
}

/** Plays a whole match with robots and no picture. @returns {{ match:Match, seconds:number, over:boolean, heard:Record<string,number>, bad:string|null }} */
export const playOut = (game, o) => toEnd(playing(game, o));
/** Something that stops for breath, gone through without a stop. */
export function toEnd(it) { let r; do r = it.next(); while (!r.done); return r.value; }
/** The same play a second at a time, for whoever has only so long: each time it stops for breath it gives what playOut would, as far as it has got. */
export function* playing(game, o = {}) {
  const { seed = 1, options, seats = 1, bot = 'able', seconds = 120, numbers = null, set, watch = null, device = null, heap = [] } = startOf(game, o), match = new Match(game, { seed, options, seats, numbers }); set?.(match.world, match.ctx);
  for (const thing of heap) game.heap.add(match.world, thing, match.ctx);
  const names = [bot].flat(), heard = {}, second = Math.round(1 / match.ctx.dt);
  const robots = rivalsFor(game, match, seed).map((r, i) => r ?? new Robot(game, mindOf(game, names[i % names.length]), i, seed, device));
  const last = Math.round(seconds / match.ctx.dt);
  let bad = null; const soFar = () => ({ match, seconds: match.ctx.t, over: !!match.result, heard, bad });
  for (let i = 0; i < last && !match.result; i++) {
    for (const e of match.step(robots.map((r) => r.intent(match)))) heard[e.name] = (heard[e.name] ?? 0) + 1;
    if (i % 60 === 0 && !bad) bad = badNumber(match.world);
    watch?.(match, i);
    if (i % second === second - 1) yield soFar();
  }
  bad ??= badNumber(match.world); return soFar();
}
