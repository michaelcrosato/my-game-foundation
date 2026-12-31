// Robots' plays in several processes side by side, one play to a job. Each answers with what the tools need to know of a play.
//   const plays = playsOf(id); const r = await plays.play({ bot: 'able', seed: 1, seconds: 60 }); ... plays.close();
// `news: true` also watches for what is new and when (news.mjs), `heap: ['ice']` starts with those things in play.
// `says` is whether the result speaks of winning at all. `score: true` asks for the score, as game.js counts it. ms is the processor's time.
//   await plays.ask('differs', { ... })     other long sums about plays, in a process of their own too: what ASKED, below, can answer
// `keep: { file, stamp }` remembers the answers from one run of a tool to the next, as long as the stamp is the same (stamp.mjs).
// close() stops everything: a play that was waiting or under way answers null. asked, done and ms say how far it is and what it cost.
import fs from 'node:fs';
import v8 from 'node:v8';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadGame } from './open.mjs';
import { playOut } from '../../base/match.js';
import { newsOf } from './news.mjs';

const me = fileURLToPath(import.meta.url);
// There are as many of these as there are cores, so each keeps to its own: the engine's helpers, for the rubbish and for compiling, only push the others aside
const ALONE = ['--single-threaded-gc', '--no-concurrent-recompilation', '--max-semi-space-size=32'];

/** @returns {{ play:(o:object)=>Promise<{ won:boolean, says:boolean, winner:any, over:boolean, bad:string|null, score:number, seconds:number, steps:number, count:number, heard:Record<string,number>, numbers:Record<string,number>, ms:number }|null>, close:()=>void }} */
export function playsOf(id, { many = availableParallelism(), keep = null } = {}) {
  let known = new Map(), fresh = 0, shut = false; if (keep && !keep.fresh) try { const k = v8.deserialize(fs.readFileSync(keep.file)); if (k.stamp === keep.stamp) known = k.known; } catch { /* the first time */ }
  const idle = [], jobs = [], all = [], sum = { asked: 0, done: 0 };
  const next = (p) => { const j = jobs.shift(); p.job = j; if (j) p.send(j.o); else idle.push(p); };
  const more = () => {
    const p = fork(me, ['worker', id], { execArgv: [...process.execArgv, ...ALONE], stdio: ['ignore', 'inherit', 'inherit', 'ipc'], serialization: 'advanced' }); all.push(p);
    p.on('message', (m) => { const { ok, no } = p.job; sum.done++; p.ms = m.cpu; if (m.error) no(new Error(m.error)); else ok(m.r); next(p); });
    p.on('exit', (code, signal) => { p.job?.no(new Error(`The process that played it stopped (${signal ?? code}).`)); for (const j of jobs.splice(0)) j.no(new Error('A process that plays stopped.')); });
    return p;
  };
  const play = (o) => { const key = JSON.stringify(o); if (known.has(key)) return Promise.resolve(known.get(key)); const p = afresh(o); if (keep) p.then((r) => { if (!shut) { known.set(key, r); fresh++; } }, () => {}); return p; };
  const afresh = (o) => new Promise((ok, no) => { sum.asked++; jobs.push({ o, ok, no }); const p = idle.shift() ?? (all.length < many ? more() : null); if (p) next(p); });
  return {
    play, ask: (what, o = {}) => play({ ask: what, ...o }), get asked() { return sum.asked; }, get done() { return sum.done; }, get ms() { return all.reduce((s, p) => s + (p.ms ?? 0), 0); },
    /** Were there answers that nobody had to play for? */
    get old() { return known.size - fresh; },
    close() { shut = true; if (keep && fresh) try { fs.writeFileSync(keep.file, v8.serialize({ stamp: keep.stamp, known })); } catch { /* then it plays them again */ } for (const j of [...all.map((p) => p.job), ...jobs.splice(0)]) j?.ok(null); for (const p of all) { p.removeAllListeners(); p.kill(); } },
  };
}

const whole = (v) => (Number.isFinite(+v) ? +v : 0);        // a play that never ended may have no score yet

const ASKED = {
  /** Is it the same play both times? */
  twice: (game, o) => playOut(game, o).match.hash() === playOut(game, o).match.hash(),
  /** What differs in a play that was saved and gone on with, by one player and by as many as there may be. */
  async differs(game, o) { const { differs } = await import('./goeson.mjs'); return differs(game, { ...o, seats: 1 }) ?? (o.seats > 1 ? differs(game, { ...o, ends: 60 }) : null); },
  ghost: async (game, o) => (await import('./again.mjs')).ghostOf(game, o),
  /** A play that was kept by hand, with today's rules. */
  tape: async (game, { word }) => (await import('./tapes.mjs')).followed(game, word),
};
if (process.argv[1] === me && process.argv[2] === 'worker') {
  const game = await loadGame(process.argv[3]), send = (m) => { const u = process.cpuUsage(); process.send({ ...m, cpu: (u.user + u.system) / 1000 }); };
  process.on('message', async ({ ask, ...o }) => {
    try {
      if (ask) { send({ r: await ASKED[ask](game, o) }); return; }
      const from = process.cpuUsage().user, news = o.news ? newsOf() : null, r = playOut(game, { ...o, watch: news?.watch }), result = r.match.result;
      send({ r: { won: !!result?.won, says: 'won' in (result ?? {}), winner: result?.winner ?? null, over: r.over, bad: r.bad, seconds: r.seconds, steps: r.match.tick, count: r.match.count, heard: r.heard, numbers: Object.fromEntries(Object.entries(result ?? {}).filter(([, v]) => typeof v === 'number')), ms: (process.cpuUsage().user - from) / 1000, score: !o.score ? 0 : whole(game.score ? game.score(result ?? {}, r) : result?.score ?? (result?.won ? 1 : 0)), news: news?.told(r.seconds) } });
    } catch (e) { send({ error: e.stack ?? String(e) }); }
  });
  process.on('disconnect', () => process.exit(0));
}
