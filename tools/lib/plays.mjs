// Robots' plays in several processes side by side, one play to a job. Each answers with what the tools need to know of a play.
//   const plays = playsOf(id); const r = await plays.play({ bot: 'able', seed: 1, seconds: 60 }); ... plays.close();
// `news: true` also watches for what is new and when (news.mjs), `heap: ['ice']` starts with those things in play.
// `says` is whether the result speaks of winning at all. `score: true` asks for the score, as game.js counts it. ms is the processor's time.
// close() stops everything: a play that was waiting or under way answers null.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadGame } from './open.mjs';
import { playOut } from '../../base/match.js';
import { newsOf } from './news.mjs';

const me = fileURLToPath(import.meta.url);

/** @returns {{ play:(o:object)=>Promise<{ won:boolean, says:boolean, winner:any, over:boolean, bad:string|null, score:number, seconds:number, steps:number, count:number, heard:Record<string,number>, numbers:Record<string,number>, ms:number }|null>, close:()=>void }} */
export function playsOf(id, { many = availableParallelism() } = {}) {
  const idle = [], jobs = [], all = [];
  const next = (p) => { const j = jobs.shift(); p.job = j; if (j) p.send(j.o); else idle.push(p); };
  const more = () => {
    const p = fork(me, ['worker', id], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'], serialization: 'advanced' }); all.push(p);
    p.on('message', (m) => { const { ok, no } = p.job; if (m.error) no(new Error(m.error)); else ok(m); next(p); });
    p.on('exit', (code, signal) => { p.job?.no(new Error(`The process that played it stopped (${signal ?? code}).`)); for (const j of jobs.splice(0)) j.no(new Error('A process that plays stopped.')); });
    return p;
  };
  return {
    play: (o) => new Promise((ok, no) => { jobs.push({ o, ok, no }); const p = idle.shift() ?? (all.length < many ? more() : null); if (p) next(p); }),
    close() { for (const j of [...all.map((p) => p.job), ...jobs.splice(0)]) j?.ok(null); for (const p of all) { p.removeAllListeners(); p.kill(); } },
  };
}

const whole = (v) => (Number.isFinite(+v) ? +v : 0);        // a play that never ended may have no score yet

if (process.argv[1] === me && process.argv[2] === 'worker') {
  const game = await loadGame(process.argv[3]);
  process.on('message', (o) => {
    try {
      const from = process.cpuUsage().user, news = o.news ? newsOf() : null, r = playOut(game, { ...o, watch: news?.watch }), result = r.match.result;
      process.send({ won: !!result?.won, says: 'won' in (result ?? {}), winner: result?.winner ?? null, over: r.over, bad: r.bad, seconds: r.seconds, steps: r.match.tick, count: r.match.count, heard: r.heard, numbers: Object.fromEntries(Object.entries(result ?? {}).filter(([, v]) => typeof v === 'number')), ms: (process.cpuUsage().user - from) / 1000, score: !o.score ? 0 : whole(game.score ? game.score(result ?? {}, r) : result?.score ?? (result?.won ? 1 : 0)), news: news?.told(r.seconds) });
    } catch (e) { process.send({ error: e.stack ?? String(e) }); }
  });
  process.on('disconnect', () => process.exit(0));
}
