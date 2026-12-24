// Plays a game with robots, many times, with no picture. How long it lasts, who wins, what happens, whether it's fair.
//   node tools/play.mjs <game> [--bot able,clumsy,idle] [--seeds 20] [--seconds 240] [--seats 1] [--set speed=5]
// Robots show that a game can be finished and where nothing happens. They can't show that it is fun.
import { loadGame } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { playOut, plainNumbers } from '../base/match.js';
const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/play.mjs <game> [--bot able,clumsy] [--seeds 20] [--seconds 240] [--seats 1] [--set name=value]'); process.exit(1); }
const game = await loadGame(id), numbers = plainNumbers(game.numbers);
for (const pair of args.set ? String(args.set).split(',') : []) { const [k, v] = pair.split('='); if (!(k in numbers)) { console.error(`No number called "${k}". There are: ${Object.keys(numbers).join(', ')}`); process.exit(1); } numbers[k] = +v; }
const bots = args.bot ? String(args.bot).split(',') : Object.keys(game.bots ?? {}), seeds = +(args.seeds ?? 20), seconds = +(args.seconds ?? game.lasts ?? 240);
const mid = (l) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
for (const bot of bots) {
  const runs = [], heard = {}, bad = [], t0 = process.hrtime.bigint();
  for (let i = 1; i <= seeds; i++) {
    const r = playOut(game, { seed: args.seed ?? i, seats: +(args.seats ?? 1), bot, seconds, numbers });
    runs.push(r); if (r.bad) bad.push(`seed ${i}: ${r.bad}`);
    for (const k in r.heard) heard[k] = (heard[k] ?? 0) + r.heard[k] / seeds;
  }
  const over = runs.filter((r) => r.over), won = over.filter((r) => r.match.result.won), keys = new Set(over.flatMap((r) => Object.keys(r.match.result).filter((k) => typeof r.match.result[k] === 'number' && k !== 'seconds')));
  const fast = (runs.reduce((s, r) => s + r.seconds, 0) / (Number(process.hrtime.bigint() - t0) / 1e9)) | 0;
  console.log(`\n${bot}: ${over.length} of ${seeds} ended, ${won.length} won, half were over by ${mid(over.map((r) => r.seconds)).toFixed(0)} s (${fast}x real time)`);
  for (const k of keys) { const v = over.map((r) => r.match.result[k]).filter((x) => x !== undefined); console.log(`  ${k}: ${Math.min(...v).toFixed(1)} to ${Math.max(...v).toFixed(1)}, middle ${mid(v).toFixed(1)}`); }
  console.log(`  each play: ${Object.entries(heard).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v < 10 ? v.toFixed(1) : Math.round(v)}`).join(', ') || 'nothing was said'}`);
  if (bad.length) { console.log(`  BROKEN NUMBERS: ${bad.join('; ')}`); process.exitCode = 1; }
}
