// Robots' plays in several processes side by side, one play to a job. Each answers with what the tools need to know of a play.
//   const plays = playsOf(id); const r = await plays.play({ bot: 'able', seed: 1, seconds: 60 }); ... plays.close();
// `news: true` also watches for what is new and when (news.mjs), `heap: ['ice']` starts with those things in play.
// `says` is whether the result speaks of winning at all. `score: true` asks for the score, as game.js counts it. ms is the processor's time.
//   await plays.ask('differs', { ... })     other long sums about plays, in a process of their own too: what ASKED, below, can answer
// `keep: { file, stamp }` remembers the answers from one run of a tool to the next, as long as the stamp is the same (stamp.mjs).
// close() stops everything: a play that was waiting or under way answers null. asked, done and ms say how far it is and what it cost.
//
// Whoever has only so long says play(o, turn), and in the end enough(). The plays of turn 0 get half of the time if they need as much, those of turn 1 the
// rest, and in each of the two they go by slices, so that every one has got somewhere when it's enough. From turn 2 on, one is seen through before the
// next begins. Then a play that was under way answers as far as it got, with `cut: true`, and one that never began null; something that was asked for,
// { cut: true, seconds }. None of that is remembered.
import fs from 'node:fs';
import v8 from 'node:v8';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadGame } from './open.mjs';
import { playing } from '../../base/match.js';
import { newsOf } from './news.mjs';

const me = fileURLToPath(import.meta.url), now = () => Number(process.hrtime.bigint()) / 1e6;
const SLICE = 500, LOSS = 3000, GRACE = 5000;                       // ms: how long a play goes on before others have their turn; how much of one may be lost for having it played on elsewhere; and how long, in the end, one that doesn't stop for breath is waited for
// There are as many of these as there are cores, so each keeps to its own: the engine's helpers, for the rubbish and for compiling, only push the others aside
const ALONE = ['--single-threaded-gc', '--no-concurrent-recompilation', '--max-semi-space-size=32'];

/** @returns {{ enough:()=>void, play:(o:object, turn?:number)=>Promise<{ won:boolean, says:boolean, winner:any, over:boolean, bad:string|null, score:number, seconds:number, steps:number, count:number, heard:Record<string,number>, numbers:Record<string,number>, ms:number, cut?:boolean }|null>, close:()=>void }} */
export function playsOf(id, { many = availableParallelism(), keep = null } = {}) {
  let known = new Map(), fresh = 0, shut = false; if (keep && !keep.fresh) try { const k = v8.deserialize(fs.readFileSync(keep.file)); if (k.stamp === keep.stamp) known = k.known; } catch { /* the first time */ }
  const turns = [], all = [], sum = { asked: 0, done: 0 }, spent = [0, 0]; let up = false, alarm = null;
  /**
   * The next thing for this process to do. A play that has begun can only go on where it lies, so nobody takes more than their share of those that go by
   * slices, or the one that was ready first would sit on them all. And whoever is through with theirs takes one from a process that has several, from
   * its start, if not much of it is lost.
   */
  const pick = (p) => {
    const slow = [...(turns[0] ?? []), ...(turns[1] ?? [])], mine = slow.filter((j) => j.home === p).length, share = Math.ceil((slow.length + all.filter((q) => q.job?.turn < 2).length) / all.length), order = [...turns.keys()]; if (spent[0] > spent[1]) order.splice(0, 2, 1, 0);
    const take = (list, may) => { let best = -1; for (const [i, j] of list.entries()) { if (!may(j)) continue; if (best < 0 || j.went < list[best].went) best = i; if (j.turn > 1) break; } return best < 0 ? null : list.splice(best, 1)[0]; };
    for (const t of order.filter((t) => t < 2)) { const j = take(turns[t] ?? [], (j) => j.home === p || (!j.home && mine < share)); if (j) return j; }
    const lying = slow.filter((j) => j.home && j.went < LOSS && (j.home.job || slow.some((k) => k !== j && k.home === j.home))).sort((a, b) => a.went - b.went)[0]; if (lying) { lying.home.send({ drop: lying.n }); return Object.assign(take(turns[lying.turn], (j) => j === lying), { went: 0 }); }
    for (const t of order.filter((t) => t > 1)) { const j = take(turns[t] ?? [], (j) => !j.home || j.home === p); if (j) return j; } return null;
  };
  const next = (p) => { p.job = null; const j = (p.job = up ? null : pick(p)); if (j) { j.home = p; p.send({ n: j.n, o: j.o, ms: SLICE }); } };
  const more = () => {
    const p = fork(me, ['worker', id], { execArgv: [...process.execArgv, ...ALONE], stdio: ['ignore', 'inherit', 'inherit', 'ipc'], serialization: 'advanced' }); all.push(p);
    p.on('message', (m) => {
      const j = p.job; p.ms = m.cpu; spent[j.turn ? 1 : 0] += m.took;
      if (m.going) { j.part = m.r; j.went += m.took; if (up) j.ok(j.part); else (turns[j.turn] ??= []).unshift(j); } else { sum.done++; if (m.error) j.no(new Error(m.error)); else j.ok(m.r); }
      next(p);
    });
    p.on('exit', (code, signal) => { p.job?.no(new Error(`The process that played it stopped (${signal ?? code}).`)); for (const j of turns.splice(0).flat()) j?.no(new Error('A process that plays stopped.')); });
    return p;
  };
  const play = (o, turn = 2) => { const key = JSON.stringify(o); if (known.has(key)) return Promise.resolve(known.get(key)); const p = afresh(o, turn); if (keep) p.then((r) => { if (!shut && !r?.cut && !(up && r === null)) { known.set(key, r); fresh++; } }, () => {}); return p; };
  const afresh = (o, turn) => new Promise((ok, no) => {
    const j = { o, turn, ok, no, n: ++sum.asked, went: 0, home: null, part: o.ask ? { cut: true, seconds: 0 } : null }; if (up || shut) { ok(j.part); return; }
    (turns[turn] ??= []).push(j); const p = all.find((x) => !x.job) ?? (all.length < many ? more() : null); if (p) next(p);
  });
  return {
    play, ask: (what, o = {}, turn = 2) => play({ ask: what, ...o }, turn), get asked() { return sum.asked; }, get done() { return sum.done; }, get ms() { return all.reduce((s, p) => s + (p.ms ?? 0), 0); },
    /** Were there answers that nobody had to play for? */
    get old() { return known.size - fresh; },
    /** The time is up: everybody answers with what they have. */
    enough() { if (up) return; up = true; for (const j of turns.splice(0).flat()) j?.ok(j.part); alarm = setTimeout(() => { for (const p of all) p.job?.ok(p.job.part); }, GRACE); },
    get up() { return up; },
    close() { shut = true; clearTimeout(alarm); if (keep && fresh) try { fs.writeFileSync(keep.file, v8.serialize({ stamp: keep.stamp, known })); } catch { /* then it plays them again */ } for (const j of [...all.map((p) => p.job), ...turns.splice(0).flat()]) j?.ok(null); for (const p of all) { p.removeAllListeners(); p.kill(); } },
  };
}

const whole = (v) => (Number.isFinite(+v) ? +v : 0);        // a play that never ended may have no score yet

const ASKED = {
  /** Is it the same play both times? */
  *twice(game, o) { const was = (yield* playing(game, o)).match.hash(); return (yield* playing(game, o)).match.hash() === was; },
  /** What differs in a play that was saved and gone on with, by one player and by as many as there may be. */
  async *differs(game, o) { const { differing } = await import('./goeson.mjs'); return (yield* differing(game, { ...o, seats: 1 })) ?? (o.seats > 1 ? yield* differing(game, { ...o, ends: 60 }) : null); },
  async *ghost(game, o) { return yield* (await import('./again.mjs')).ghosting(game, o); },
  /** A play that was kept by hand, with today's rules. */
  async *tape(game, { word }) { return yield* (await import('./tapes.mjs')).following(game, word); },
};
if (process.argv[1] === me && process.argv[2] === 'worker') {
  const game = await loadGame(process.argv[3]), going = new Map(), used = (k) => { const u = process.cpuUsage(); return (k ? u[k] : u.user + u.system) / 1000; };
  const begin = ({ ask, ...o }) => {
    if (ask) return { it: ASKED[ask](game, o), tell: (r) => r, part: (r) => ({ cut: true, seconds: typeof r === 'number' ? r : r?.seconds ?? 0 }) };
    const news = o.news ? newsOf() : null, tell = (r, ms) => { const { result } = r.match; return { won: !!result?.won, says: 'won' in (result ?? {}), winner: result?.winner ?? null, over: r.over, bad: r.bad, seconds: r.seconds, steps: r.match.tick, count: r.match.count, heard: r.heard, numbers: Object.fromEntries(Object.entries(result ?? {}).filter(([, v]) => typeof v === 'number')), ms, score: !o.score ? 0 : whole(game.score ? game.score(result ?? {}, r) : result?.score ?? (result?.won ? 1 : 0)), news: news?.told(r.seconds) }; };
    return { it: playing(game, { ...o, watch: news?.watch }), tell, part: (r, ms) => ({ ...tell(r, ms), cut: !r.over }) };
  };
  process.on('message', async ({ n, o, ms, drop }) => {
    if (drop) { going.delete(drop); return; }
    const from = now(), user = used('user'), all = used(), say = (m) => process.send({ ...m, took: used() - all, cpu: used() });
    try {
      if (!going.has(n)) going.set(n, { ...begin(o), ms: 0 }); const g = going.get(n); let r; do r = await g.it.next(); while (!r.done && now() - from < ms);
      g.ms += used('user') - user; if (r.done) { going.delete(n); say({ r: g.tell(r.value, g.ms) }); } else say({ going: true, r: g.part(r.value, g.ms) });
    } catch (e) { going.delete(n); say({ error: e.stack ?? String(e) }); }
  });
  process.on('disconnect', () => process.exit(0));
}
