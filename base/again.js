// The same game again: by somebody else, tomorrow, or against yourself. A play is its seed, its options and its presses, so
//   - a link holds the first two and starts the very same challenge anywhere (app.link, app.share; app.asked when one was opened);
//   - the date is a seed that everybody has (app.daily);
//   - the presses of the best play are kept, and run along as a second world (app.ghost, tape.js).
// And the bests themselves, so that no game writes that again: game.js names what counts, app.best() has it, app.beat says what was just beaten.
//
// The base only keeps and compares. What a title says of it, how a ghost looks and whether there is any of it is the game's.

import { Match, badNumber, hashOf, plainNumbers } from './match.js';
import { Intent } from './input/seat.js';
import { Tape, Ghost } from './tape.js';
import { makeRng } from './rng.js';

const TAPES = 16, RUNS = 60, DAYS = 400;                   // how many are kept: of ghosts, of challenges, of days
const LONGEST = 2000;                                      // letters. Any chat passes on a link of this length whole
const LETTERS = 20000, WAIT = 1500;                        // and what comes in may not be longer than this, nor take longer to try, in ms
const TRY = 30;                                            // steps, for a challenge from outside, before a title may offer it
const BETTER = { low: (now, was) => now < was, high: (now, was) => now > was, any: (now, was) => !!now && !was };

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kind = (v) => (Array.isArray(v) ? 'list' : v === null ? 'null' : typeof v);
const wordOf = (v) => encodeURIComponent(typeof v === 'string' && !/^([-\d"[{]|(true|false|null)$)/.test(v) ? v : JSON.stringify(v)), valueOf = (t) => { const s = decodeURIComponent(t); try { return JSON.parse(s); } catch { return s; } };
/** Could this value have been written for that option? Of the same kind as the example, and no board of a million squares. */
const fits = (value, example) => (example === null || example === undefined || kind(value) === kind(example)) && !(typeof value === 'number' && Math.abs(value) > Math.max(1000, 10 * Math.abs(example ?? 0)));
/** { level: 3, hard: true } as letters for an address, in one order whoever wrote them. */
const wordsOf = (options, names) => names.slice().sort().map((k) => `${encodeURIComponent(k)}=${wordOf(options[k])}`).join('&');
const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, before = (day) => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);

/** Another build of the rules, other buttons or other numbers, and a tape would play another play. */
export const markOf = (game, actions, rules) => hashOf([rules, Object.values(actions).map((a) => [a.name, a.kind, a.touch?.auto ? 1 : 0, a.touch?.size ? 1 : 0]), plainNumbers(game.numbers), game.options ?? {}, game.step_hz ?? 60]);

export class Again {
  /** @param {import('./app.js').App} app */
  constructor(app) {
    this.app = app; const { game } = app;
    const { by = null, ...counts } = game.bests ?? { score: 'high' };
    this.by = by; this.counts = Object.entries(counts).map(([name, how]) => { const [way, read] = [how].flat(); return { name, way, read: read ?? (name === 'score' && game.score ? (r) => game.score(r) : (r) => r[name]) }; });
    this.races = !game.ghost ? null : this.counts.find((c) => (game.ghost === true ? c.way in BETTER : c.name === game.ghost)) ?? null;
    if (game.ghost && !this.races) throw new Error(`game.ghost is ${JSON.stringify(game.ghost)}, and there is no such best in game.bests.`);
    this.asked = null; this.shown = null; this.beat = {};
  }
  get book() { if (!this.pages) { const got = this.app.store.load('bests', 1) ?? {}; this.pages = Object.fromEntries(['levels', 'runs', 'days'].map((k) => [k, Object.fromEntries(Object.entries(got[k] ?? {}).filter(([, v]) => kind(v) === 'object'))])); } return this.pages; }
  write() { const { levels, runs, days } = this.book; this.app.store.save('bests', 1, { levels, days, runs: Object.fromEntries(Object.entries(runs).filter(([, r]) => !r.once)) }); }
  get stamp() { return (this.mark ??= markOf(this.app.game, this.app.actions, this.app.keeper.stamp)); }

  // ---- which plays are the same challenge ----
  /** What has a best of its own: the options a play was started with where they aren't the usual ones, or those that bests.by names. */
  levelOf(options = {}, people = 1) { const usual = this.app.game.options ?? {}, all = { ...usual, ...options }, names = (this.by ?? Object.keys(options)).filter((k) => all[k] !== undefined && !same(all[k], usual[k])); return `${people > 1 ? `${people} people ` : ''}${wordsOf(all, names)}`; }
  /** The level of the running or last play. With bests.by, what the screen or the settings decided can be named too. */
  levelNow(match) { return this.levelOf(this.by ? match.ctx.options : this.app.begun.options, match.people); }
  keyOf(seed, level) { return `${seed} ${level}`; }
  /** The rules roll no dice, so every play of this level is the same challenge, whatever its seed. */
  free(match) {
    const { game } = this.app, { seed, people } = match, options = match.ctx.options, at = (s) => { const m = new Match(game, { seed: s, options, seats: people, numbers: match.n }); return [m.hash(), m.ctx.rng.save()]; };
    try { return same(match.ctx.rng.save(), makeRng(`${game.id}/${seed}`).save()) && at('one')[0] === at('two')[0]; } catch { return false; }
  }

  // ---- a play begins and ends ----
  /** A person's play begins, or goes on: `got` is what was kept of it. */
  begin(match, got = null) {
    const { app } = this, { game, begun } = app; this.shown = null; this.beat = {}; this.told = null; app.tape = app.ghost = null; begun.level = this.levelNow(match);
    if (!same(match.n, plainNumbers(game.numbers))) begun.odd = true;           // with other numbers it is another game, and beats nobody
    if (this.asked?.seed === String(begun.seed)) this.asked.played = true;
    if (!this.races || begun.odd) return;
    try { app.tape = !got ? new Tape(app.actions, match.people, match.ctx.dt) : got.tape ? Tape.from(got.tape.text, app.actions, match.ctx.dt).goOn(got.tape.sum) : null; if (app.tape?.steps !== match.tick) app.tape = null; } catch { app.tape = null; }
    const key = this.keyOf(begun.seed, begun.level); if (begun.chosen && this.book.runs[key]?.once) { this.settle(key); this.write(); }         // the last play, which only chance had picked, again
    const rival = this.rival(begun.seed, begun.level); if (!rival) return;
    try { app.ghost = this.raise(rival); app.ghost.follow(match.tick); } catch { app.ghost = null; }
  }
  /** What a person wants this step, as it is on the tape. */
  hear(i, it) { const { app } = this; try { return app.tape.hear(i, it); } catch (e) { app.tape = null; app.env.console?.warn?.(`No ghost of this play: ${e.message}`); return it; } }
  /** The ghost takes its step. One that goes astray is let go: its rules, or this browser's sines, aren't those it was recorded with. */
  run(tick) {
    const { app } = this, g = app.ghost; g.follow(tick); if (!g.lost) return; app.ghost = null;
    if (g.own && app.real) { app.env.console?.warn?.(`The ghost went astray at ${(g.tick * g.match.ctx.dt).toFixed(1)} s. Does something besides seed, options and presses change the world?`); this.forget(g); }
  }
  forget(ghost) { const { runs } = this.book; for (const k in runs) if (ghost.key === k) { delete runs[k]; this.drop(k); this.write(); } }
  raise({ text, seed, options, own = true, key = null }) { const { app } = this; return Object.assign(new Ghost(app.game, Tape.from(text, app.actions), { seed, options: { ...app.game.options, ...options }, numbers: plainNumbers(app.game.numbers), own, actions: app.actions }), { key }); }
  /** Who runs along: the best play of this challenge. When it came with a link, whoever sent it, until they are beaten. */
  rival(seed, level) {
    const mine = this.tapeOf(this.keyOf(seed, level)) ?? this.tapeOf(this.keyOf('*', level)), { asked, races } = this, theirs = asked?.tape && asked.seed === String(seed) && this.levelOf(this.by ? asked.tape.options : asked.options) === level ? asked.tape : null;
    return theirs && !(mine && BETTER[races.way](mine.value, theirs.value ?? (races.way === 'low' ? Infinity : -Infinity))) ? theirs : mine;
  }
  tapeOf(key) {
    const run = this.book.runs[key]; if (!run?.tape) return null;
    if (run.once) return { ...run.tape, key };
    const t = this.app.store.load(`tape ${hashOf(key)}`, 1); if (t?.stamp === this.stamp) return { ...t, key };
    delete run.tape; this.drop(key); return null;                             // from another build
  }
  drop(key) { this.app.store.erase(`tape ${hashOf(key)}`); }
  /** Numbers were turned in dev mode. */
  off() { const { app } = this; app.tape = app.ghost = null; if (app.real && app.begun) app.begun.odd = true; }
  /** The play is over: keeps what is better, and says so in `beat`. Once for each play, before the end screen opens. The demo, a view and a robot at the controls beat nobody. */
  end(match) {
    if (this.told === match) return; this.told = match;
    const { app, book } = this, { begun, tape } = app; app.tape = null; if (!app.real || app.stand || app.demo || begun.odd) return;
    const got = (book.levels[begun.level] ??= { plays: 0 }); got.plays++; this.beat = this.note(got, match);
    if (begun.day) { const d = (book.days[begun.day] ??= { plays: 0 }); d.plays++; this.note(d, match); const all = Object.keys(book.days).sort(); while (all.length > DAYS) delete book.days[all.shift()]; }
    if (this.races) this.keepRun(match, begun.level, tape);
    this.write();
  }
  /** Puts what is better into `got`, and answers what that was: { time: { was: 80.2, now: 73.1 } }. The first one has no `was`. */
  note(got, match) {
    const beat = {};
    for (const { name, way, read } of this.counts) {
      let now = null; try { now = read(match.result, match.world); } catch (e) { this.app.fail(e); }
      if (now === null || now === undefined || now === false || Number.isNaN(now)) continue; const was = got[name];
      if (way === 'sum') got[name] = (was ?? 0) + Number(now); else if (was === undefined || BETTER[way](now, was)) { got[name] = now; beat[name] = { was, now }; }
    }
    return beat;
  }
  /** What a play was worth, by the best that ghosts race for; null when it doesn't count. */
  value({ result, world }) { let v = null; try { v = result && this.races.read(result, world); } catch { /* note() says so */ } return v === undefined || v === false || Number.isNaN(v) ? null : v; }
  /** The best play of this challenge, with its tape. A seed that only chance picked stays in memory, until it is played again or sent to somebody. */
  keepRun(match, level, tape) {
    const { runs } = this.book, { app, races } = this, { begun } = app, free = this.free(match), key = this.keyOf(free ? '*' : begun.seed, level), was = runs[key], value = this.value(match); if (value === null) return;
    if (was) was.when = Date.now(); if (was?.tape && !BETTER[races.way](value, was.value)) return;
    if (!tape || tape.steps !== match.tick) { if (was) was.value = value; return; }
    const more = Object.fromEntries(Object.entries(match.ctx.options).filter(([k, v]) => !same(v, app.game.options?.[k]))), full = { stamp: this.stamp, text: tape.text, seed: String(begun.seed), options: more, seconds: match.result.seconds, value };
    for (const k in runs) if (runs[k].once && k !== key) delete runs[k];
    runs[key] = { value, when: Date.now(), tape: full, once: !(free || begun.chosen || (was && !was.once)) }; if (!runs[key].once) this.settle(key);
  }
  /** From memory into the browser, and the oldest out of it. */
  settle(key) {
    const { runs } = this.book, run = runs[key], { store } = this.app; delete run.once; if (!store.save(`tape ${hashOf(key)}`, 1, run.tape)) this.drop(key); run.tape = 1;
    const old = Object.keys(runs).filter((k) => !runs[k].once).sort((a, b) => runs[a].when - runs[b].when), taped = old.filter((k) => runs[k].tape);
    while (taped.length > TAPES) { const k = taped.shift(); delete runs[k].tape; this.drop(k); } while (old.length > RUNS) { const k = old.shift(); this.drop(k); delete runs[k]; }
  }
  /** The best of these options: { time: 73.1, flies: 5, plays: 12 }. Without a word, of the play that is on, or was last. */
  best(options = null) { const { begun } = this.app; return { plays: 0, ...(this.shown?.best ?? this.book.levels[options ? this.levelOf(options) : begun?.level ?? '']) }; }

  /** Bests from somewhere else, like a save from before the base kept them: take({ level: 3 }, { time: 73.1 }). Only what is better goes in. */
  take(options, bests) { const got = (this.book.levels[this.levelOf(options)] ??= { plays: 0 }); for (const { name, way } of this.counts) { const now = bests[name]; if (now != null && way in BETTER && (got[name] === undefined || BETTER[way](now, got[name]))) got[name] = now; } this.write(); }

  // ---- the day ----
  today() { return this.shown?.day ?? dayOf(); }
  /** Today's challenge, for app.play(): { seed, options, day, played, best, row, days }. The day is the player's own: it is a new one when theirs begins. */
  daily(day = this.today()) {
    const { game } = this.app, { days } = this.shown ?? this.book, options = typeof game.daily === 'function' ? game.daily(makeRng(`${game.id}/day/${day}`), day) ?? {} : {};
    let row = 0; for (let d = days[day] ? day : before(day); days[d]; d = before(d)) row++;            // one that isn't played yet breaks nothing before it is over
    return { seed: day, options, day, played: !!days[day], best: days[day] ?? null, row, days: Object.keys(days).length };
  }
  /** Is this play the one of the day? Decided when it begins: a play over midnight belongs to the evening. */
  isDaily(seed, options) { const d = this.daily(dayOf()); return String(seed) === d.seed && same({ ...this.app.game.options, ...options }, { ...this.app.game.options, ...d.options }) ? d.day : undefined; }

  // ---- links ----
  /** The options a link may carry: those that game.js names, with an example of each. */
  get known() { const { game } = this.app, all = {}; for (const o of [game.optionsFor?.(this.app), ...(game.tries ?? []), game.options]) Object.assign(all, o); return all; }
  /**
   * An address that starts the very same challenge: seed and options after the #, so no server ever sees them, and nothing about the player.
   * `ghost: true` puts the best play of it along when the whole stays under `most` letters. Null on a page that nobody else can open, like a file.
   */
  link({ seed = this.app.begun?.seed, options = this.app.begun?.options ?? {}, ghost = false, most = LONGEST } = {}) {
    const { env, game } = this.app, at = game.page?.address ?? String(env.location?.href ?? '').replace(/[?#].*$/s, ''); if (!/^https?:/.test(at)) return null; if (seed === undefined || seed === null) return at;
    const { known } = this, o = wordsOf(options, Object.keys(options).filter((k) => k in known && !same(options[k], game.options?.[k]))), short = `${at}#/${encodeURIComponent(seed)}${o ? `/${o}` : ''}`; if (!ghost || !this.races || (options === this.app.begun?.options && this.app.begun.seats > 1)) return short;          // a ghost of two is for two
    const level = options === this.app.begun?.options ? this.app.begun.level : this.levelOf(options), key = [this.keyOf(seed, level), this.keyOf('*', level)].find((k) => this.tapeOf(k)), t = key && this.tapeOf(key); if (!t) return short; if (this.book.runs[key].once) { this.settle(key); this.write(); }
    const more = Object.keys(t.options).filter((k) => !same(t.options[k], options[k])), long = `${at}#/${encodeURIComponent(seed)}/${o}/${this.stamp}${more.length ? `/${wordsOf(t.options, more)}` : ''}/${t.text}`; return long.length <= most ? long : short;
  }
  /** What the address asks for, or null. Whoever wrote it may be anybody: it takes only what this game knows, and only if a play with it runs. */
  read(hash = this.app.env.location?.hash ?? '') {
    const { app } = this, { game } = app, { known } = this; if (!hash.startsWith('#/') || hash.length > LETTERS) return null;
    try {
      const parts = hash.slice(2).split('/'), seed = decodeURIComponent(parts[0]); if (!seed || seed.length > 64) return null;
      const options = (text = '') => Object.fromEntries(text.split('&').filter(Boolean).map((bit) => { const [k, v] = bit.split('='), name = decodeURIComponent(k), value = valueOf(v); if (!Object.hasOwn(known, name) || !fits(value, known[name])) throw new Error('Not of this game.'); return [name, value]; }));
      const asked = { seed, options: options(parts[1]), ghost: null, played: false }, m = new Match(game, { seed, options: { ...game.optionsFor?.(app), ...asked.options }, numbers: plainNumbers(game.numbers) });
      for (let i = 0; i < TRY; i++) m.step(Array.from({ length: m.count }, () => new Intent())); if (badNumber(m.world)) return null;
      if (parts.length > 3 && this.races && parts[2] === this.stamp) this.meet(asked, parts.at(-1), parts.length > 4 ? options(parts[3]) : {});
      return asked;
    } catch { return null; }
  }
  /** The ghost in a link runs its whole race in secret first: then the title can say what there is to beat, and one that goes astray here never starts. */
  meet(asked, text, more) {
    const all = { ...asked.options, ...more };
    try {
      const g = this.raise({ text, seed: asked.seed, options: all, own: false }), now = () => this.app.env.performance.now(), end = now() + WAIT; while (!g.lost && !g.follow(Infinity, 300) && now() < end); if (g.lost || !g.done || !g.result) return;
      const value = this.value(g.match); asked.ghost = { seconds: g.seconds, value, result: g.result }; Object.defineProperty(asked, 'tape', { value: { text, seed: asked.seed, options: all, value, own: false } });      // not for eyes, nor for JSON
    } catch { /* then it is a challenge without one */ }
  }
  /** Reads the address, now and whenever another link of this game is opened in the same tab. */
  open() {
    const look = () => { this.asked = this.read(); this.fresh = !!this.asked; }; look();
    this.app.env.addEventListener('hashchange', () => { look(); if (this.app.screen === 'title') this.app.go('title'); });
  }
  /** The title opens. When it has a challenge that it hasn't shown yet, the focus isn't left where it was last. */
  look() { if (this.fresh) this.app.ui.memory.delete('title'); this.fresh = false; }
  /**
   * Hands a link to the player's own sharing or clipboard. On glass the share sheet comes first, elsewhere the clipboard.
   * @returns {Promise<'sent'|'copied'|'left'|'no'>} It never throws: 'left' when they closed the sheet, 'no' where a browser allows neither, as after a press on a pad. Then show them the link.
   */
  async share({ text = '', title = this.app.game.title, link, ...what } = {}) {
    const { env, touching } = this.app, url = link ?? this.link(what), nav = env.navigator ?? {}, words = [text, url].filter(Boolean).join(' '); if (!url) return 'no';
    const sheet = async () => { if (!nav.share) return 'no'; try { await nav.share({ title, ...(text ? { text } : {}), url }); return 'sent'; } catch (e) { return e?.name === 'AbortError' ? 'left' : 'no'; } };
    const copy = async () => {
      try { await nav.clipboard.writeText(words); return 'copied'; } catch { /* the older way, then */ }
      try { const doc = env.document, t = doc.createElement('textarea'); t.value = words; t.style.position = 'fixed'; t.style.opacity = 0; this.app.root.appendChild(t); t.select(); const ok = doc.execCommand('copy'); t.remove(); return ok ? 'copied' : 'no'; } catch { return 'no'; }
    };
    const first = await (touching ? sheet : copy)(); return first === 'no' ? (touching ? copy : sheet)() : first;
  }

  // ---- for pictures ----
  /**
   * For a view: { asked: { seed, options, ghost: { seconds, value } }, day: '2026-12-24', days: { '2026-12-23': {} }, best: { time: 73 }, beat: { time: { was: 80, now: 73 } } } as the title shows them, only to look at;
   * and `ghost: 'late'`, the same play by that robot, to run beside the view's own.
   */
  show(view) { this.shown = { asked: view.asked ? { played: false, ghost: null, options: {}, ...view.asked } : null, best: view.best ?? null, day: view.day ?? '2026-12-24', days: view.days ?? {} }; this.beat = view.beat ?? {}; this.fresh = !!view.asked; }
  /** A robot's play of a clip or view, as a ghost. Cut off before its end it is `open`: it stands still there. */
  shade(setup, bot, { seconds = this.app.game.lasts ?? 180, set } = {}) {
    const { app } = this, { game } = app, m = new Match(game, setup), t = new Tape(app.actions, m.people, m.ctx.dt), robots = app.allRobots(m, bot, setup.seed); set?.(m.world, m.ctx);
    while (!m.result && m.tick < seconds / m.ctx.dt) t.heard(m.step(robots.map((r, i) => (i < m.people ? t.hear(i, r.intent(m)) : r.intent(m)))));
    const g = this.raise({ text: t.text, ...setup }); set?.(g.world, g.match.ctx); g.open = !m.result; return g;
  }
}
