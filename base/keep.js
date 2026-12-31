// Stop and go on. A running play is written down when the page is hidden or left, when it is paused, when the player goes
// back to the title, and now and then in between, so that it is still there after the browser threw the page away.
// The world is plain data, so this costs a game nothing: its title offers app.kept, and app.goOn() takes it up again.
//
// Two things keep an old save from breaking a newer game, and neither asks its author to remember anything:
//   - a stamp of the rules' code. tools/build.mjs works it out from rules.js and all that it imports; a page that wasn't
//     built takes what it can see, the text of begin and step. Another stamp, and the play is dropped;
//   - a try. Before a title may offer it, the play goes on for half a second in secret, without a picture. If that throws,
//     or leaves a number that isn't one, the play is dropped too. This also catches what is broken or half written.

import { Match, badNumber, copyOf, hashOf, rivalsFor, startOf, keptOf } from './match.js';
import { Intent } from './input/seat.js';

const NAME = 'play', FORM = 1;                             // FORM goes up when what is written down here changes its shape
const EVERY = 10;                                          // seconds of play between two saves, for the day the browser gives no warning
const DEAR = 2;                                            // ms. Slower than this twice running, and it is left to pausing and leaving, where nobody sees a frame go
const MOST = 1e6;                                          // letters. A browser holds about five million for all games together
const TRY = 30;                                            // steps

export class Keeper {
  /** @param {import('./app.js').App} app @param {string|null} stamp the build's own, if there was one */
  constructor(app, stamp) {
    const { game } = app;
    this.app = app; this.stamp = stamp ?? hashOf([String(game.begin), String(game.step)]);
    this.about = null;                                     // what app.kept says
    this.shown = null;                                     // a view's own kept play: only to look at, never written down
    this.since = 0; this.slow = 0; this.fresh = false;     // fresh: the title hasn't shown this one yet
  }
  /** The play that is worth keeping, or null: a person's, and not over. The demo, a view and a robot at the controls are nobody's. */
  get play() { const { app } = this, m = app.match; return m && app.real && !app.stand && !m.result && app.game.keeps !== false ? m : null; }
  /** Once a frame, with the time that was played. */
  tick(seconds) {
    if (this.app.match?.result && this.app.real) this.drop();
    else if ((this.since += seconds) >= EVERY && this.slow < 2) this.keep();
  }
  /** Writes the running play down. What can't be written, or is too big, isn't: then the last one that could stays. */
  keep() {
    const m = this.play, { app } = this, now = () => app.env.performance.now(), from = now();
    this.since = 0;
    if (!m) return;
    const people = app.devices.seats.slice(0, m.people), when = Date.now();
    const data = { stamp: this.stamp, when, begun: app.begun, play: m.plain(), offers: people.map((s) => [...s.offers]), ...(app.tape ? { tape: { text: app.tape.text, sum: app.tape.sum } } : {}) };      // its presses so far go along, so that it can still become a ghost
    const text = write({ v: FORM, data: { ...data, minds: app.rivals.map((r) => r?.plain() ?? null) } }) ?? write({ v: FORM, data });   // a mind may hold what can't be written down: then it thinks afresh
    if (!text || text.length > MOST || !app.store.put(NAME, text)) return;
    this.about = this.tell(m, when); this.fresh = true;
    this.slow = now() - from > DEAR ? this.slow + 1 : 0;
  }
  /** The play is over, or another one takes its place. */
  drop() { if (this.about) this.app.store.erase(NAME); this.about = this.shown = null; }
  /** What a title needs to say what is kept: how long it was played, when, how it was started, and the game's own words. */
  tell(match, when) {
    const { app } = this; let words = null;
    try { words = app.game.keptAs?.(match.world); } catch (e) { app.fail(e); }
    return { seconds: match.ctx.t, when, options: match.ctx.options, people: match.people, ...words };
  }
  /** The title opens. The first time, it looks for what an earlier visit left. */
  look() {
    const { app } = this;
    if (!this.looked) { this.looked = true; const got = this.ready(); if (got) { this.about = this.tell(got.match, got.when); this.fresh = true; } else app.store.erase(NAME); }
    if (app.kept && this.fresh) { app.ui.memory.delete('title'); this.fresh = false; }                    // the focus isn't left on Start, where it was last: that would lose the play
  }
  /** The kept play, ready to go on: { match, robots, begun, offers, when }. Null when there is none that can. */
  ready() {
    const { app } = this, { game } = app;
    try {
      const text = this.shown?.text ?? app.store.text(NAME); if (!text || text.length > MOST || game.keeps === false) return null;
      const { v, data } = JSON.parse(text), { people } = data.play;
      if (v !== FORM || data.stamp !== this.stamp || !(people >= 1 && people <= Math.max(1, game.seats?.most ?? 1))) return null;
      const make = (minds) => { const match = Match.load(game, copyOf(data.play), app.numbers), robots = rivalsFor(game, match, match.seed); if (minds) robots.forEach((r, i) => r?.load(copyOf(minds[i]))); return { ...data, match, robots }; };
      const goes = (minds) => {
        try { const { match: m, robots } = make(minds); for (let i = 0; i < TRY; i++) m.step(robots.map((r) => r?.intent(m) ?? new Intent())); return !badNumber(m.world); } catch { return false; }
      };
      return data.minds && goes(data.minds) ? make(data.minds) : goes(null) ? make(null) : null;
    } catch { return null; }
  }
  /**
   * For a view: what the title looks like with a play kept, { seconds, bot, seed, options, until, later, set }, played by robots. Only to look at:
   * what a person left stays where it is, out of the picture, and is back when a play begins. Null shows a title with nothing kept.
   * `match`: that view's play, for whoever has just seen it through.
   */
  show(view, match = null) {
    this.shown = { about: null, text: null }; if (!view) return; this.fresh = true;
    const { app } = this, m = match ?? new Match(app.game, app.clipSetup(view)); if (!match) this.playTo(m, view);
    const when = Date.now(), begun = { seed: m.seed, options: startOf(app.game, view).options ?? {}, seats: m.people };
    this.shown = { about: this.tell(m, when), text: write({ v: FORM, data: { stamp: this.stamp, when, begun, play: m.plain(), offers: [] } }) };
  }
  /** To the moment that this view names. */
  playTo(m, view) {
    const { app } = this; startOf(app.game, view).set?.(m.world, m.ctx);
    const robots = app.allRobots(m, view.bot ?? 'able', m.seed), go = (seconds, until) => { for (let left = Math.round(seconds / m.ctx.dt); left > 0 && !m.result; left--) { m.step(robots.map((r) => r.intent(m))); if (until?.(m.world)) break; } };
    go(view.seconds ?? keptOf(app.game, view.bot)?.seconds ?? 60, view.until); go(view.later ?? 0);
  }
}

function write(value) { try { return JSON.stringify(value); } catch { return null; } }
