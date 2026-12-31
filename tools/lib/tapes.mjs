// Hands instead of robots: a play that somebody played with tools/sit.mjs, taken down from its start and kept beside the game as
// games/<id>/tapes/<word>.json. It then plays wherever a robot can, as 'tape:<word>': base/match.js finds it, base/tape.js plays it.
//   const deck = takeDown(app); ... deck.give(0)        in the page: every play that begins from here is taken down
//   tapesOf(dir), in open.mjs                           what lies in a game's folder; loadGame() puts them into game.tapes
//   followed(game, word)                                plays it with today's rules, beside how it went when it was kept
//   await tapeNews(game, dir, words)                    one line for each that no longer fits the rules, for any tool to say
// The same rules and the same presses are the same play to the last number. Other rules, and it is played all the same: that is often good
// enough for a picture, and the tools say so.
import { Match, Robot, keptOf, mindOf, rivalsFor, startOf, plainNumbers, toEnd } from '../../base/match.js';
import { readActions } from '../../base/input/actions.js';
import { Tape, MARK, tally, tapeIn } from '../../base/tape.js';
import { markOf } from '../../base/again.js';
import { stampOf } from './stamp.mjs';

const MANY = 8;                                            // plays that are held for keep, the newest last: where a new go begins by itself, the good one is the one before
const REST = 5;                                            // seconds that a play may take longer than it did to come to its end, with the hands at rest
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const WORD = /^[a-z0-9][a-z0-9_-]{0,40}$/i;

/** The words of the tapes that these views, clips or robots' names ask for. */
export const wordsIn = (list) => [...new Set([list].flat(9).flatMap((x) => (typeof x === 'string' ? x.match(/^tape:(.+)$/)?.slice(1) ?? [] : x && typeof x === 'object' ? wordsIn([x.bot, x.ghost, x.kept].filter(Boolean)) : [])))];

const plain = (o) => JSON.parse(JSON.stringify(o ?? null)), few = (r) => (r ? Object.fromEntries(Object.entries(r).filter(([, v]) => ['number', 'boolean', 'string'].includes(typeof v))) : null);
/** What a result says, in a word or two. */
export const endOf = (r) => (!r ? 'not over' : r.won === true ? 'won' : r.won === false ? 'lost' : 'over');

/** Listens to every play that a person begins on this page, and to every view that is played on from. The rules get what the tape has, as beside a ghost. */
export function takeDown(app, { at = null } = {}) {
  const plays = [], { begin, enter, openView, playBehind } = app; let view = null; app.taping = true;      // taping: a view's first run is on the same grid
  app.openView = async function (name, ...more) { view = name; try { return await openView.call(app, name, ...more); } finally { view = null; } };
  app.playBehind = function () { const was = view; view = null; try { playBehind.call(app); } finally { view = was; } };
  app.enter = function (...a) { enter.apply(app, a); plays.at(-1)?.tape?.lift(); };
  app.begin = function (match, robots = null, more = {}) {
    begin.call(app, match, robots, more); if (robots && !view && !more.got) return;                    // the title's own play and the demo are nobody's
    const { game } = app, v = view && (game.views?.[view] ?? { bot: view }), before = v && keptOf(game, v.bot), usual = plainNumbers(game.numbers);
    const p = { match, tape: match.tick ? null : new Tape(app.actions, match.people, match.ctx.dt), why: match.tick ? 'it was taken up again from a kept play, and its start is in another one' : null, end: null, view: before ? before.view ?? null : v?.set ? view : null, options: plain(match.ctx.options), numbers: Object.fromEntries(Object.entries(match.n).filter(([k, x]) => x !== usual[k])) };
    plays.push(p); if (plays.length > MANY) plays.shift();
    const step = match.step;
    match.step = (wants) => {
      if (!p.tape || match.result) return step.call(match, wants);
      let mine = wants; try { mine = wants.map((it, i) => (i < match.people ? p.tape.hear(i, it) : it)); } catch (e) { p.tape = null; p.why = e.message; }
      const events = step.call(match, mine); p.tape?.heard(events); if (match.result) p.end = { hash: match.hash(), result: few(plain(match.result)) }; return events;
    };
  };
  return {
    plays,
    /** The play before the newest is 1, and so on. */
    give(back = 0) {
      const p = plays.at(-1 - back); if (!p) throw new Error(plays.length ? `There is no play ${back} before the newest. There are: ${plays.map((q, i) => plays.length - 1 - i).join(', ')}.` : 'No play has begun yet: start one, play it, then keep it.');
      if (!p.tape) throw new Error(`This play can't be kept: ${p.why}`); if (!p.tape.steps) throw new Error('This play has only just begun. Play it first. --back 1 keeps the one before.');
      const { match, tape } = p;
      return { ...plain({ seed: match.seed, options: p.options, seats: match.people, ...(Object.keys(p.numbers).length ? { numbers: p.numbers } : {}), ...(p.view ? { view: p.view } : {}), at, seconds: +(tape.steps * match.ctx.dt).toFixed(2), end: p.end?.result ?? null }), rules: app.ledger.stamp, hash: p.end?.hash ?? match.hash(), said: tape.sum, actions: Object.fromEntries(Object.values(app.actions).map((a) => [a.name, a.kind])), tape: tape.text };
    },
  };
}

/**
 * Plays a tape with the rules as they are now. `same`: to the last number what it was when it was kept. `along`: for how many seconds at least it was the
 * same play, by the marks on the tape. `end` and `seconds`: how and when it is over now, or null and how long it was given. `seen` is shown the play at its end.
 */
export const followed = (game, word, seen) => toEnd(following(game, word, seen));
/** The same a second at a time. */
export function* following(game, word, seen = null) {
  const kept = keptOf(game, `tape:${word}`), o = startOf(game, { bot: `tape:${word}` }), m = new Match(game, o); o.set?.(m.world, m.ctx);
  const actions = readActions(game.actions), tape = tapeIn(kept, actions, m.ctx.dt), robots = rivalsFor(game, m, m.seed).map((r, i) => r ?? new Robot(game, mindOf(game, o.bot), i, m.seed));
  let sum = 0, along = null; const last = tape.steps + (kept.end ? REST / m.ctx.dt : 0);
  while (!m.result && m.tick < last) {
    sum = tally(sum, m.step(robots.map((r) => r.intent(m)))); const k = m.tick / MARK; if (along === null && Number.isInteger(k) && k <= tape.marks.length && tape.marks[k - 1] !== sum % 256) along = (k - 1) * MARK * m.ctx.dt; if (m.tick % 60 === 0) yield m.ctx.t;
  }
  const hash = m.hash(), same = m.tick === tape.steps && hash === kept.hash; seen?.(m);
  return { word, kept, same, hash, acts: m.tick === tape.steps && along === null && sum === kept.said, along: along ?? Math.min(m.ctx.t, tape.steps * m.ctx.dt), end: few(plain(m.result)), over: !!m.result, seconds: m.ctx.t, rivals: m.count > m.people };
}

/** What became of a tape, in one line, or null when it is the play it was and the rules are too. */
export function lineOf({ word, kept, same, along, end, over, seconds, rivals }, fresh) {
  const was = `${endOf(kept.end)} at ${clock(kept.seconds)}`, now = over ? `${endOf(end)} at ${clock(seconds)}` : `not over by ${clock(seconds)}`, less = short({ kept, end, over, seconds });
  if (same) return fresh ? null : `tape ${word}: the rules have changed since it was kept, and it is still the same play.`;
  const until = `the same play for ${along < 1 ? 'less than 5' : Math.floor(along)} s, then another`;
  if (fresh) return `tape ${word}: the rules are the same, but it is ${until}. Something besides the seed, the options and the presses changes the world: ${kept.view ? `the set() of the view "${kept.view}" is another now, ` : ''}${rivals ? 'the computer players think another way now, ' : ''}a setting, a number in dev mode, the show, or something the rules keep outside it.`;
  return `tape ${word}: the rules have changed since it was kept. It is ${until}${less ? `, and it no longer gets as far: it was ${was}, now it is ${now}. Play it again and keep it.` : `. It gets as far as it did: ${was} then, ${now} now.`}`;
}
/** Does it get less far than it did? An end that was reached and isn't now, a win that is none, or a play that is over before the tape is. */
export const short = ({ kept, end, over, seconds }) => (kept.end ? !over || (kept.end.won === true && end?.won !== true) : over && seconds < kept.seconds - 0.1);

/** Is it from these very rules, buttons and numbers? */
export const rulesNow = async (game, dir) => markOf(game, readActions(game.actions), await stampOf(dir));
/** One line for each of these tapes that is no longer the play it was. A tape from these very rules isn't played: the check does that. */
export async function tapeNews(game, dir, words) {
  if (!words.length) return []; const now = await rulesNow(game, dir), out = [];
  for (const w of words) { if (!game.tapes?.[w]) { out.push(`There is no tape "${w}". There are: ${Object.keys(game.tapes ?? {}).join(', ') || 'none'}.`); continue; } if (game.tapes[w].rules === now) continue; try { out.push(lineOf(followed(game, w), false)); } catch (e) { out.push(`tape ${w}: the rules have changed since it was kept, and they break on it: ${e.message}`); } }
  return out;
}
