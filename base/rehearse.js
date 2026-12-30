// Behind the loading screen the robots play the game a little, much faster than real, and what the show puts on its stage is built and not drawn
// (stage/ahead.js): the title, the start of a play, the clips, every other way to start, and then a whole first minute. So what turns up in play
// has been built by then, even what the show only makes when it's needed. It takes about a second at most, however slow the machine is, and on a
// quick one about half of that: the long play at the end is only for time that is left over.
//
// To the show it is a demo. Nobody hears or feels it, nothing is saved, and what the show counted on the app meanwhile is put back. `rehearse: false`
// in game.js leaves it out.

import { Match } from './match.js';

const plain = (v) => v === undefined || (typeof v !== 'object' && typeof v !== 'function');

export async function rehearse(app, show) {
  const { game, stage, env, store, sound } = app, now = () => env.performance.now(), end = now() + 1000, { say, part } = app.loading;
  if (!stage.building || stage.cold || game.rehearse === false) return;
  const plays = [{ title: 1 }, { seconds: 10 }, { title: 40 }, ...Object.values(game.clips ?? {}), ...(game.tries ?? []).map((options) => ({ options, seconds: 4 })), { seconds: 60, seed: 2, long: true }];
  let slice = now(), until = end, match = null, was = {};
  const on = () => {
    was = Object.fromEntries(Object.entries(app).filter(([, v]) => plain(v)));
    Object.assign(app, { show, match, screen: match ? 'play' : 'title', demo: { names: [], at: 0, left: Infinity, asked: () => {} } }); store.write = () => true; store.erase = () => {}; sound.deaf = true;
  };
  const off = () => {
    for (const k of Object.keys(app)) if (k in was) { if (plain(app[k])) app[k] = was[k]; } else if (plain(app[k])) delete app[k];      // how far the robots got is no progress of the player's
    Object.assign(app, { show: undefined, match: null, demo: null, rivals: null, ghost: null }); delete store.write; delete store.erase; sound.deaf = false;
  };
  const draw = (dt, all) => stage.building(() => show.draw(match?.world ?? null, 1, app, dt), all);
  const start = (p) => { off(); match = new Match(game, app.clipSetup(p)); on(); p.set?.(match.world, match.ctx); const robots = app.allRobots(match, p.bot ?? 'able', p.seed); app.begin(match, robots, { ghost: p === plays[1] && game.ghost ? app.records.shade(app.clipSetup(p), 'idle', p) : null }); return robots; };
  /** Gives the page a frame now and then, and says whether there is time for more. */
  const more = async () => { if (now() - slice > 40) { off(); await app.tell(say, part + (1 - part) * Math.min(1, 1 - (end - now()) / 1000)); on(); slice = now(); } return now() < until; };
  const play = async () => {
    for (const p of plays) {
      if (p.title) { off(); match = null; on(); for (let i = 0; i < p.title; i++) { draw(0.25, !i); if (!await more()) return; } continue; }     // things may walk about there too
      if (p.long) until = end - 400; const robots = start(p), heard = new Set(); draw(1 / 60, true);
      for (let i = 1, last = 0, steps = Math.min(p.seconds ?? 8, p.long ? 60 : 12) / match.ctx.dt; i <= steps && !match.result; i++) {
        let news = i % 15 === 0;                             // four times a second, and as soon as something happens for the first time
        for (const e of match.step(robots.map((r) => r.intent(match)))) { show.on?.[e.name]?.(e, app); const k = `${e.name} ${e.kind ?? ''}`; if (!heard.has(k)) { heard.add(k); news = true; } }
        app.ghost?.follow(match.tick); show.stepped?.(match.world, false);
        if (news) { draw((i - last) * match.ctx.dt); last = i; if (!await more()) return; }
      }
      if (!await more()) return;
    }
  };
  on();
  try { await play(); start({}); match = app.match = null; app.screen = 'title'; draw(0.25); }                        // the title gets a stage that is set for a new play, not where the robots left it
  catch (e) { app.errors.push(e); env.console?.error?.(e); }                                       // it would break in play too. It may still start
  finally { off(); app.clock.rest(); app.clock.scale = 1; for (const s of app.devices.seats) s.offers.clear(); await stage.done(); }
}
