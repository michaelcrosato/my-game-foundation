// Plays a game with robots, many times, with no picture. How long it lasts, who wins, what happens, whether it's fair.
//   node tools/play.mjs <game> [--bot able,clumsy,idle,masher,leaner] [--seeds 20] [--seconds 240] [--set speed=5] [--with skill=2]
//   node tools/play.mjs <game> --seats 4 --bot able+clumsy      robots mixed round the seats; wins are counted seat by seat
// --set changes a number, --with an option of the play, --device touch plays as a phone does, with the game's touch help.
// Every level at once: --with level=0..5 plays each of the six, --with tries each start that `tries` in game.js names, and the first level too.
// masher (hammers everything) and leaner (holds everything) come with the base. Robots show that a game can be finished
// and where nothing happens. They can't show that it is fun.
import { loadGame } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { playOut, plainNumbers, ANY_BOTS } from '../base/match.js';
const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/play.mjs <game> [--bot able,clumsy,masher] [--seeds 20] [--seconds 240] [--seats 1] [--set name=value] [--with option=value | option=0..5 | tries] [--device touch]'); process.exit(1); }
const game = await loadGame(id), numbers = plainNumbers(game.numbers);
const pairs = (t) => (t ? String(t).split(',').map((p) => p.split('=')) : []), stop = (t) => { console.error(t); process.exit(1); };
for (const [k, v] of pairs(args.set)) { if (!(k in numbers)) stop(`No number called "${k}". There are: ${Object.keys(numbers).join(', ')}`); numbers[k] = +v; }
// every way to start that was asked for: one, unless an option was given a run of whole numbers, or it is each of the game's tries
let starts = [{}];
if (args.with === 'tries' && !game.tries?.length) stop('game.js names no tries. For a game with three levels: tries: [{ level: 1 }, { level: 2 }]');
if (args.with === 'tries') starts = [{}, ...game.tries];
else for (const [k, v = 'true'] of pairs(args.with)) {
  const run = v.match(/^(\d+)\.\.(\d+)$/), values = run ? Array.from({ length: Math.max(0, run[2] - run[1]) + 1 }, (_, i) => +run[1] + i) : [v === 'true' ? true : v === 'false' ? false : v === '' || Number.isNaN(+v) ? v : +v];
  starts = starts.flatMap((o) => values.map((x) => ({ ...o, [k]: x })));
}
const bots = args.bot ? String(args.bot).split(',') : Object.keys(game.bots ?? {}), seeds = +(args.seeds ?? 20), seconds = +(args.seconds ?? game.lasts ?? 240), seats = +(args.seats ?? 1);
for (const b of bots.flatMap((x) => x.split('+'))) if (!game.bots?.[b] && !ANY_BOTS[b]) stop(`No robot called "${b}". There are: ${Object.keys({ ...game.bots, ...ANY_BOTS }).join(', ')}`);
const mid = (l) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
for (const options of starts) for (const bot of bots) {
  const runs = [], heard = {}, bad = [], bySeat = {}, t0 = process.hrtime.bigint();
  for (let i = 1; i <= seeds; i++) {
    const r = playOut(game, { seed: args.seed ?? i, seats, bot: bot.split('+'), seconds, numbers, options, device: args.device ?? null });
    runs.push(r); if (r.bad) bad.push(`seed ${i}: ${r.bad}`);
    for (const k in r.heard) heard[k] = (heard[k] ?? 0) + r.heard[k] / seeds;
    const w = r.match.result?.winner; if (w != null) bySeat[w] = (bySeat[w] ?? 0) + 1;
  }
  const over = runs.filter((r) => r.over), won = over.filter((r) => r.match.result.won), keys = new Set(over.flatMap((r) => Object.keys(r.match.result).filter((k) => typeof r.match.result[k] === 'number' && k !== 'seconds' && k !== 'winner')));
  const fast = (runs.reduce((s, r) => s + r.seconds, 0) / (Number(process.hrtime.bigint() - t0) / 1e9)) | 0;
  console.log(`\n${starts.length > 1 ? `${Object.entries(options).map(([k, v]) => `${k} ${v}`).join(', ') || 'as it starts'} · ` : ''}${bot}: ${over.length} of ${seeds} ended, ${won.length} won${over.length ? `, half were over by ${mid(over.map((r) => r.seconds)).toFixed(0)} s` : ''} (${fast}x real time)`);
  if (Object.keys(bySeat).length) console.log(`  wins by seat: ${Array.from({ length: runs[0].match.count }, (_, i) => `${i + 1} (${i < seats ? bot.split('+')[i % bot.split('+').length] : 'computer'}) ${bySeat[i] ?? 0}`).join(', ')}`);
  for (const k of keys) { const v = over.map((r) => r.match.result[k]).filter((x) => typeof x === 'number'); console.log(`  ${k}: ${Math.min(...v).toFixed(1)} to ${Math.max(...v).toFixed(1)}, middle ${mid(v).toFixed(1)}${v.length < over.length ? ` (in ${v.length} of ${over.length})` : ''}`); }
  console.log(`  each play: ${Object.entries(heard).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v < 10 ? v.toFixed(1) : Math.round(v)}`).join(', ') || 'nothing was said'}`);
  if (bad.length) { console.log(`  BROKEN NUMBERS: ${bad.join('; ')}`); process.exitCode = 1; }
}
