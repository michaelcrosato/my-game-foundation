// Two things the check wants to know about playing the same game again: does a ghost stay on its way, and does the title offer a challenge that somebody sent.
import fs from 'node:fs';
import path from 'node:path';
import { Match, Robot, mindOf, rivalsFor, toEnd } from '../../base/match.js';
import { readActions } from '../../base/input/actions.js';
import { Tape, Ghost } from '../../base/tape.js';

/** The robot's play written down as presses, and played again from that: { astray: seconds or null, letters, seconds, holds: how many seconds of such a play fit into a link }. */
export const ghostOf = (game, o) => toEnd(ghosting(game, o));
/** The same a second at a time. */
export function* ghosting(game, { bot = 'late', seed = 'ghost', seconds = 60, options = {} } = {}) {
  const actions = readActions(game.actions), m = new Match(game, { seed, options }), tape = new Tape(actions, 1, m.ctx.dt), robots = rivalsFor(game, m, seed).map((r, i) => r ?? new Robot(game, mindOf(game, bot), i, seed));
  while (!m.result && m.ctx.t < seconds) { tape.heard(m.step(robots.map((r, i) => (i ? r.intent(m) : tape.hear(0, r.intent(m)))))); if (m.tick % 60 === 0) yield; }
  const { text } = tape, g = new Ghost(game, Tape.from(text, actions, m.ctx.dt), { seed, options }); g.open = !m.result; while (!g.follow(Infinity, 60) && !g.lost) yield;
  return { astray: g.lost ? g.tick * m.ctx.dt : g.match.hash() === m.hash() ? null : m.ctx.t, letters: text.length, seconds: m.ctx.t, holds: Math.round(1900 / (text.length / m.ctx.t)) };
}
/** Does this game send links? */
export const sends = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).some((f) => f.endsWith('.js') && /\bapp\.(link|share)\(/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
/** Opens the title as a link does and picks what has the focus: 'first' when that starts the challenge, 'there' when another choice does, 'no' when none does. */
export function offersAsked(env, app) {
  const seat = app.devices.seats[0]; let got = null; app.play = (o) => { got ??= o?.seed; };
  const pick = (id) => { got = null; app.ledger.show({ asked: { seed: 'sent' } }); app.go('title'); env.run(app, 3); if (id) app.ui.focus = id; const at = app.ui.focus; seat.set('do:menu.ok', 1, null, true); env.run(app); seat.set('do:menu.ok', 0, null, true); app.blind = true; env.run(app, 45); app.blind = false; return [got === 'sent', at]; };
  try { if (pick()[0]) return 'first'; app.go('title'); env.run(app, 2); return app.ui.items.map((i) => i.id).some((id) => pick(id)[0]) ? 'there' : 'no'; } finally { delete app.play; app.ledger.shown = null; app.go('title'); env.run(app, 2); }
}
