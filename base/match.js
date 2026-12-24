// One play of a game: its rules, its world, its random numbers. No page, no picture, no clock.
// The app runs one in step with the screen. The tools run thousands, as fast as they go. It is the same code.

import { makeRng } from './rng.js';
import { Seat } from './input/seat.js';
import { readActions } from './input/actions.js';

/** { speed: 4, jump: { v: 9, min: 4, max: 16, say: 'Jump height' } } -> the plain values the rules read */
export const plainNumbers = (numbers = {}) => Object.fromEntries(Object.entries(numbers).map(([k, d]) => [k, d && typeof d === 'object' && 'v' in d ? d.v : d]));

export class Match {
  constructor(game, { seed = 1, options = {}, seats = 1, numbers = null } = {}) {
    this.game = game; this.seed = seed; this.count = seats;
    this.n = numbers ?? plainNumbers(game.numbers);
    this.events = []; this.result = null; this.tick = 0;
    const m = this;
    this.ctx = {
      rng: makeRng(`${game.id}/${seed}`), n: this.n, dt: 1 / (game.step_hz ?? 60), t: 0, tick: 0,
      options: { ...game.options, ...options }, seats: [], count: seats,
      /** Tell the show something happened: a sound, a spark, a shake. Never changes the rules. */
      say(name, data = {}) { m.events.push({ name, ...data }); },
      /** The play is over. The first result stands. */
      end(result = {}) { m.result ??= { ...result, seconds: m.ctx.t }; },
    };
    this.world = game.begin(this.ctx);
  }
  /** @param {import('./input/seat.js').Intent[]} intents one for each seat */
  step(intents) {
    this.events.length = 0;
    if (this.result && !this.game.goesOn) return this.events;
    this.ctx.seats = intents;
    this.game.step(this.world, this.ctx);
    this.ctx.tick = ++this.tick; this.ctx.t = this.tick * this.ctx.dt;
    return this.events;
  }
  /** A short number for the whole world: two runs with the same seed and the same presses must give the same one. */
  hash() { return hashOf(this.game.hash ? this.game.hash(this.world) : this.world); }
  save() { return JSON.parse(JSON.stringify({ seed: this.seed, tick: this.tick, rng: this.ctx.rng.save(), world: this.world, options: this.ctx.options, count: this.count })); }
  static load(game, saved, numbers) {
    const m = new Match(game, { seed: saved.seed, options: saved.options, seats: saved.count, numbers });
    m.world = saved.world; m.tick = saved.tick; m.ctx.tick = saved.tick; m.ctx.t = saved.tick * m.ctx.dt; m.ctx.rng.load(saved.rng);
    return m;
  }
}

export function hashOf(value) {
  let h = 0x811c9dc5;
  const eat = (text) => { for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); };
  const seen = new Set();
  (function walk(v) {
    if (v === null || typeof v !== 'object') { eat(typeof v === 'function' ? 'f' : `${typeof v}${Object.is(v, -0) ? 0 : v}`); return; }
    if (seen.has(v)) { eat('again'); return; }
    seen.add(v);
    if (v instanceof Map) { eat('M'); for (const [k, x] of v) { walk(k); walk(x); } return; }
    if (v instanceof Set) { eat('S'); for (const x of v) walk(x); return; }
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { eat(`[${v.length}`); for (let i = 0; i < v.length; i++) walk(v[i]); return; }
    for (const k of Object.keys(v).sort()) { eat(k); walk(v[k]); }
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
  /** @param {(world:any, me:number, o:{rng:any, n:any, t:number, memory:any, ctx:any})=>any} mind */
  constructor(game, mind, index = 0, seed = 1) {
    this.seat = new Seat(index, readActions(game.actions), {});
    this.mind = mind; this.index = index; this.memory = {}; this.rng = makeRng(`robot/${seed}/${index}`);
  }
  intent(match) {
    this.seat.want(this.mind?.(match.world, this.index, { rng: this.rng, n: match.n, t: match.ctx.t, memory: this.memory, ctx: match.ctx }) ?? {});
    return this.seat.sample(match.ctx.dt);
  }
}

/** Plays a whole match with robots and no picture. @returns {{ match:Match, seconds:number, over:boolean, heard:Record<string,number>, bad:string|null }} */
export function playOut(game, { seed = 1, options, seats = 1, bot = 'able', seconds = 120, numbers = null, watch = null } = {}) {
  const match = new Match(game, { seed, options, seats, numbers });
  const names = [bot].flat(), heard = {};
  const robots = Array.from({ length: seats }, (_, i) => new Robot(game, game.bots?.[names[i % names.length]] ?? (() => ({})), i, seed));
  const last = Math.round(seconds / match.ctx.dt);
  let bad = null;
  for (let i = 0; i < last && !match.result; i++) {
    for (const e of match.step(robots.map((r) => r.intent(match)))) heard[e.name] = (heard[e.name] ?? 0) + 1;
    if (i % 60 === 0 && !bad) bad = badNumber(match.world);
    watch?.(match, i);
  }
  return { match, seconds: match.ctx.t, over: !!match.result, heard, bad: bad ?? badNumber(match.world) };
}
