// Plays a game with robots, many times, with no picture. How long it lasts, who wins, what happens, whether it's fair.
//   node tools/play.mjs <game> [--bot able,clumsy,late,masher] [--seeds 20] [--seconds 240] [--set speed=5] [--with skill=2] [--limit 180]
//   node tools/play.mjs <game> --seats 4 --bot able+clumsy      robots mixed round the seats; wins are counted seat by seat
// --set changes a number, --with an option of the play, --device touch plays as a phone does, with the game's touch help.
// Every level at once: --with level=0..5 plays each of the six, --with tries each start that `tries` in game.js names, and the first level too.
// A play that was kept by hand (tools/sit.mjs keep) is played once, as tape:<word>, from the start it had: it has one seed, its own.
// These come with the base: masher (hammers everything), leaner (holds everything), late (the game's able robot with a new
// player's eyes and thumbs) and practised (the same after an evening of it). late plays unasked beside the game's own.
// The able robot's first play also says how often something new turns up, and where the game goes quiet (--news lists each with its time).
// --heap tries the things that pile up (heap in game.js): each alone, to find those that change nothing, then many at once.
// Plays go side by side. After --limit seconds it stops and says what it left out.
// Robots show that a game can be finished and where nothing happens. They can't show that it is fun.
import { loadGame, gameDir } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { playsOf } from './lib/plays.mjs';
import { newsLine, tryHeap } from './lib/news.mjs';
import { plainNumbers, ANY_BOTS, keptOf, playerOf } from '../base/match.js';
import { tapeNews, wordsIn } from './lib/tapes.mjs';
const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/play.mjs <game> [--bot able,clumsy,masher] [--seeds 20] [--seconds 240] [--seats 1] [--set name=value] [--with option=value | option=0..5 | tries] [--device touch] [--limit 180] [--news] [--heap]'); process.exit(1); }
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
const bots = args.bot ? String(args.bot).split(',') : [...Object.keys(game.bots ?? {}), ...(game.bots?.able ? ['late'] : []), ...Object.keys(game.tapes ?? {}).map((w) => `tape:${w}`)], seeds = +(args.seeds ?? 20), seconds = +(args.seconds ?? game.lasts ?? 240), seats = +(args.seats ?? 1);
for (const b of bots.flatMap((x) => x.split('+'))) if (!game.bots?.[b] && !ANY_BOTS[b] && !game.tapes?.[b.replace(/^tape:/, '')]) stop(`No robot called "${b}". There are: ${[...Object.keys({ ...game.bots, ...ANY_BOTS }), ...Object.keys(game.tapes ?? {}).map((w) => `tape:${w}`)].join(', ')}`);
for (const l of await tapeNews(game, gameDir(id), wordsIn(bots))) console.log(l);
if (args.heap) {
  if (!game.heap?.things?.length) stop("game.js has no heap. For things that pile up: heap: { things: ['ice', 'bees'], add: (world, thing, ctx) => { ... } }");
  const all = playsOf(id), h = await tryHeap(game, all, { seconds: +(args.seconds ?? 60), piles: 48 }); all.close();
  console.log(`${game.heap.things.length} things. Each alone: ${h.duds.length ? `${h.duds.join(', ')} change${h.duds.length === 1 ? 's' : ''} nothing in a minute of the able robot's play` : 'every one changes the play'}. ${h.piles} heaps of them: ${h.broke.length ? '' : 'nothing broke'}, ${h.slow.toFixed(2)} ms a step at worst.`);
  for (const b of h.broke) console.log(`  BROKEN with ${b.things.join(' + ')}: ${b.bad}`);
  process.exit(h.broke.length ? 1 : 0);
}
const mid = (l) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
// The plays go side by side, the first of every row before the second of any, so that when time is up each row has some.
const all = playsOf(id), limit = +(args.limit ?? 180), rows = starts.flatMap((options, i) => bots.filter((b) => !i || !keptOf(game, b)).map((bot) => ({ options, bot, runs: [], of: keptOf(game, bot) ? 1 : seeds }))), broke = (e) => { all.close(); stop(e.stack ?? String(e)); };
const jobs = Array.from({ length: seeds }, (_, i) => rows.filter((row) => i < row.of).map((row) => all.play({ seed: args.seed ?? i + 1, seats, bot: row.bot.split('+'), seconds, numbers, options: row.options, device: args.device ?? null, news: row.bot === playerOf(game) && !i }).then((r) => { if (r) row.runs.push({ ...r, seed: args.seed ?? i + 1 }); }, broke))).flat();
const clock = setTimeout(() => all.close(), limit * 1000); await Promise.all(jobs); clearTimeout(clock); all.close();
const nameOf = (row) => `${starts.length > 1 ? `${Object.entries(row.options).map(([k, v]) => `${k} ${v}`).join(', ') || 'as it starts'} · ` : ''}${row.bot}`;
for (const row of rows) {
  const { bot, runs } = row, of = runs.length, heard = {}, bySeat = {}; if (!of) continue;
  runs.sort((a, b) => a.seed - b.seed);
  for (const r of runs) { for (const k in r.heard) heard[k] = (heard[k] ?? 0) + r.heard[k] / of; if (r.winner != null) bySeat[r.winner] = (bySeat[r.winner] ?? 0) + 1; }
  const over = runs.filter((r) => r.over), won = over.filter((r) => r.won), keys = new Set(over.flatMap((r) => Object.keys(r.numbers).filter((k) => k !== 'seconds' && k !== 'winner'))), bad = runs.filter((r) => r.bad).map((r) => `seed ${r.seed}: ${r.bad}`);
  const fast = (runs.reduce((s, r) => s + r.seconds, 0) / (runs.reduce((s, r) => s + r.ms, 0) / 1000)) | 0;
  console.log(`\n${nameOf(row)}: ${over.length} of ${of} ended, ${won.length} won${over.length ? `, half were over by ${mid(over.map((r) => r.seconds)).toFixed(0)} s` : ''} (${fast}x real time)`);
  if (Object.keys(bySeat).length) console.log(`  wins by seat: ${Array.from({ length: runs[0].count }, (_, i) => `${i + 1} (${i < seats ? bot.split('+')[i % bot.split('+').length] : 'computer'}) ${bySeat[i] ?? 0}`).join(', ')}`);
  for (const k of keys) { const v = over.map((r) => r.numbers[k]).filter((x) => x !== undefined); console.log(`  ${k}: ${Math.min(...v).toFixed(1)} to ${Math.max(...v).toFixed(1)}, middle ${mid(v).toFixed(1)}${v.length < over.length ? ` (in ${v.length} of ${over.length})` : ''}`); }
  console.log(`  each play: ${Object.entries(heard).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v < 10 ? v.toFixed(1) : Math.round(v)}`).join(', ') || 'nothing was said'}`);
  const tale = runs.find((r) => r.news); if (tale) { console.log(`  ${newsLine(tale.news, tale.seconds)}`); if (args.news) console.log(`  ${tale.news.first.map(([k, t]) => `${t.toFixed(0)} s ${k}`).join(', ')}`); }
  if (bad.length) { console.log(`  BROKEN NUMBERS: ${bad.join('; ')}`); process.exitCode = 1; }
}
const got = rows.map((r) => r.runs.length), asked = rows.reduce((s, r) => s + r.of, 0), left = asked - got.reduce((a, b) => a + b, 0), none = rows.filter((r) => !r.runs.length);
if (left) console.log(`\nTime was up after ${limit} s: ${left} of ${asked} plays were left out. ${none.length ? `Never played: ${none.map(nameOf).join('; ')}. ` : ''}${none.length < rows.length ? `Each row above has ${Math.min(...got.filter(Boolean))} to ${Math.max(...got)} of its ${seeds}. ` : ''}For all of them: --limit ${Math.ceil(limit * asked / Math.max(1, asked - left) / 10) * 11}. Or ask for fewer: --seeds, --bot.`);
