// Opens a game the way players will, on every device and screen, and says what is wrong in plain words.
//   node tools/check.mjs <game> [--at tv,laptop,phone-up,phone-side] [--quick] [--fresh] [--time 120] [--all]
// The robots' plays are remembered: while game.js and all it imports stay as they are, and only show.js and what that draws with change, they aren't played again (--fresh plays them all the same).
// The robots have a minute or so, and share it: every robot and every start gets some of it. What there was no time for is said. --time 120 gives them two, --all all they need.
// FAIL has to be fixed. LOOK is worth a look: it may be meant. It can't judge fun, beauty or feel: people do that.
// It says when each part begins and that it is still at it, on the screen and in out/<game>/check.txt, so nobody has to wonder whether it hangs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openGame, PLACES, ROOT, loadGame, gameDir, takeUp } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { playsOf } from './lib/plays.mjs';
import { playStamp } from './lib/stamp.mjs';
import { newsLine, longestDull, clock, tryHeap } from './lib/news.mjs';
import { badNumber, keptOf, playerOf, ANY_BOTS } from '../base/match.js';
import { readActions, faultsInActions } from '../base/input/actions.js';
import { Intent } from '../base/input/seat.js';
import { isButton } from '../base/input/touch.js';
import { readSheet, sheetFaults } from './lib/gamesheet.mjs';
import { lateBuilds } from './lib/late.mjs';
import { sends, offersAsked } from './lib/again.mjs';
import { apart } from './lib/goeson.mjs';
import { sitting } from './lib/sitting.mjs';
import { lineOf, rulesNow, short } from './lib/tapes.mjs';
import { watch, LOST, SIGHT } from './lib/eyes.mjs';
import { THREE_IMPORT } from './lib/needs3d.mjs';
import { groundOf, meanGround, groundLine, LARGE, LOUD } from './lib/ground.mjs';

const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/check.mjs <game> [--at tv,phone-up] [--quick] [--fresh] [--time 120] [--all]'); process.exit(1); }
const dir = gameDir(id), MID = 'the middle of play', QUIET = 15;   // seconds without a word, and it says what it is still at
// How long the robots play: so many seconds. Where the pictures take longer than that, because the computer has other things to do, the robots go on
// beside them, until they have had so much of the processor. That's the two together under a minute and a half on four cores, for any game here.
const ROBOTS = args.time ? { least: +args.time, cpu: +args.time * 2 } : args.quick ? { least: 20, cpu: 40 } : { least: 55, cpu: 110 };

// ---- how it talks ----
const born = process.hrtime.bigint(), now = () => Number(process.hrtime.bigint() - born) / 1e9, when = () => `[${clock(now()).padStart(5)}]`;
const book = args.child ? null : path.join(ROOT, 'out', path.basename(dir), 'check.txt'), runs = args.child ? String(args.runs ?? '') : fs.mkdtempSync(path.join(os.tmpdir(), 'check-')), parts = new Map(); let spoke = 0;
if (book) { fs.mkdirSync(path.dirname(book), { recursive: true }); fs.writeFileSync(book, ''); }
const say = (t) => { spoke = now(); fs.appendFileSync(book, `${t}\n`); process.stdout.write(`${t}\n`); };
// `| tail` keeps every line to itself until the end. Then what it is at goes to the other stream too, which is seen at once
const aside = (() => { try { const a = fs.fstatSync(1), b = fs.fstatSync(2); return a.isFIFO() && a.ino !== b.ino; } catch { return false; } })(), hint = (t) => { say(t); if (aside) process.stderr.write(`${t}\n`); };
const begin = (part, what) => { parts.set(part, { from: now(), to: null, cpu: 0, at: '' }); hint(`${when()} ${part}: ${what}`); }, finish = (part, cpu = 0) => { const p = parts.get(part); p.to = now(); p.cpu = cpu; };
if (!args.child) setInterval(() => { if (now() - spoke < QUIET) return; const on = [...parts].filter(([, p]) => p.to === null).map(([n, p]) => n + (p.at ? ` (${p.at})` : '')); hint(`${when()} still at it: ${on.join(', ') || 'the last sums'}`); }, 1000).unref();
// One cause is told once, as soon as it is known. Where else it shows is added to a list, which is told at the end.
const found = [], told = (f) => { const w = f.where; return `${f.kind}  ${f.text}${w.length ? `  [${w.slice(0, 4).join('; ')}${w.length > 4 ? `; and ${w.length - 4} more` : ''}]` : ''}`; };
const send = (m) => fs.writeSync(1, `\n@@${JSON.stringify(m)}\n`);        // from a place's own process, at once: a crash loses what is only in memory
const tell = (kind, text, where = null) => {
  if (kind === 'say' && !args.child) return say(text);
  const list = [where ?? []].flat(), same = found.find((f) => f.text === text), fresh = same ? list.filter((w) => !same.where.includes(w)) : list;
  if (same && !fresh.length) return;
  if (same) same.where.push(...fresh); else { found.push({ kind, text, where: [...list], first: list.length }); if (!args.child) say(told(found.at(-1))); }
  if (args.child) send([kind, text, fresh]);
};
const fail = (t, w) => tell('FAIL', t, w), look = (t, w) => tell('LOOK', t, w);
const game = await loadGame(id), spent = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e6; };

if (args.child) { if (args.at === MID) await midPlay(); else await onePlace(String(args.at)); send(['spent', spent()]); fs.writeSync(1, '\n@@done\n'); process.exit(0); }

// ---- without a picture ----
for (const f of faultsInActions(readActions(game.actions))) fail(`Controls: ${f}`);
for (const f of sheetFaults(readSheet(dir), dir)) tell(f.kind, f.text);
for (const file of fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /rules[^/]*\.js$/.test(f))) {
  const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
  for (const [bad, why] of [[/Math\.random/, 'Math.random(): use rng, or two plays with one seed differ'], [/Date\.now|performance\.now/, "the real clock: use t and dt"], [/(?<![\w.$])(document|window|navigator)\s*(\.|\[|\?\.)/, 'the page: rules must run without one'], [THREE_IMPORT, 'three.js: rules hold plain numbers, the show draws them']]) if (bad.test(code)) fail(`${file} uses ${why}.`);
}
const bots = game.bots ?? {}, tapes = Object.keys(game.tapes ?? {}), player = playerOf(game), lasts = Math.min(+(game.lasts ?? 180), 1200), most = game.seats?.most ?? 1;
if (!player) fail('There is no bots.able, and no play that was kept by hand. Somebody has to be able to play it, or nobody knows it can be finished: write a robot, or play it to its end with tools/sit.mjs and keep that (docs/GUIDE.md, Hands or a robot).');
if (!Object.keys(game.views ?? {}).length) fail('The game names no views, so nobody can look at it. Name the title, the start, the busiest moment, the end.');
if (!Object.keys(game.clips ?? {}).length) look('No clips: the title has no demo loop and there is nothing to film.');

// ---- with a picture, each place in a process of its own, and the robots' plays beside them ----
let partly = false; const places = String(args.at ?? 'tv,laptop,phone-up,phone-side').split(',');
// a show draws the same world in every place, so each view and screen is drawn in one of them, dealt round; the words are looked at in all. The tv has the clips to draw
const dealt = places.length > 1 ? places.filter((at) => at !== 'tv') : places, grounds = [], views = Object.keys(game.views ?? {}).length;
const placed = [...places, ...(game.stage === 'three' && player ? [MID] : [])].map((at, i) => new Promise((ok) => {
  begin(at, at === MID ? 'opened as a player opens it, a minute and a half played: what is still being built?' : `${views} views and the screens, words and things to press${at === 'tv' && game.clips ? ', the clips' : ''}, then played on this device`);
  const p = spawn(process.execPath, [fileURLToPath(import.meta.url), id, '--at', at, '--child', '--turn', dealt.indexOf(at), '--of', dealt.length, '--runs', runs, '--start', i / places.length, '--among', places.join(','), ...(args.quick ? ['--quick'] : [])], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '', done = false, cpu = 0;
  p.stdout.on('data', (d) => { out += d; const lines = out.split('\n'); out = lines.pop(); for (const l of lines) if (l === '@@done') done = true; else if (l.startsWith('@@')) { const m = JSON.parse(l.slice(2)); if (m[0] === 'ground') grounds.push(m[1]); else if (m[0] === 'at') parts.get(at).at = m[1]; else if (m[0] === 'spent') cpu = m[1]; else tell(...m); } });
  p.stderr.on('data', (d) => { err += d; });
  p.on('close', (code, signal) => {
    finish(at, cpu); if (!done) fail(`${at}: it crashed (${signal ?? code}).${signal === 'SIGSEGV' ? " The software graphics driver fell over: a shader it can't do, like mx_worley_noise." : ''} ${err.split('\n').filter((l) => /Error|at .*games/.test(l)).slice(0, 4).join(' | ')}`);
    ok();
  });
}));
let drawn = false; Promise.all(placed).then(() => { drawn = true; });
if (player) await robots().catch((e) => fail(`The rules break: ${e.stack?.split('\n').slice(0, 3).map((l) => l.trim().replace(/file:\/\/\S*\/(games|base)/, '$1')).join(' ') ?? e}`));
await Promise.all(placed); fs.rmSync(runs, { recursive: true, force: true });
if (grounds.length) { const g = meanGround(grounds); say(`the ground, in ${grounds.length} pictures of play: ${groundLine(g)}`); if (g.one >= LARGE && g.loud >= LOUD) look(`The ground is both large and loud: ${Math.round(g.one * 100)}% of the play is one colour, a ${g.name}, coloured ${g.loud.toFixed(3)}. Then what matters has nothing left to stand out with. Let the ground be the quietest thing in the picture, or give it things to look at.`); }
const spread = found.filter((f) => f.where.length > f.first);
if (spread.length) { say('\nAnd in more places than said above:'); for (const f of spread) say(told(f)); }
const bad = found.filter((f) => f.kind === 'FAIL').length, long = [...parts].sort((a, b) => b[1].to - b[1].from - a[1].to + a[1].from);
say(`\nIt took ${clock(now())}: ${long.map(([n, p]) => `${n} ${clock(p.to - p.from)}${args.times ? ` (${p.cpu.toFixed(0)} s of the processor)` : ''}`).join(', ')}, side by side.`);
say(bad ? `${bad} to fix, ${found.length - bad} to look at.` : `Nothing broken${partly ? ' in what there was time for' : ''}${found.length ? `, ${found.length} to look at` : ''}. Now look at it (tools/shot.mjs) and play it: this can't tell you if it is good.`);
process.exit(bad ? 1 : 0);

async function robots() {
  // every play is handed out at once, to as many processes as this computer has cores, and read as it comes back
  const stamp = await playStamp(dir, game).catch(() => null), all = playsOf(id, { keep: stamp && { file: path.join(path.dirname(book), 'plays.bin'), stamp, fresh: args.fresh } }), old = all.old, rows = [];
  /** So many plays of one robot from one start. The first of each comes before the second of any, so when time is up each of them has some. `name` is what they are called if some are left out. */
  const many = (n, o, { name = null, turn = 1 } = {}) => {
    const row = { name, of: n, got: [] }; if (name) rows.push(row);
    return (row.all = Promise.all(Array.from({ length: n }, (_, i) => all.play({ seed: `c${i}`, bot: 'able', seconds: lasts, ...(typeof o === 'function' ? o(i) : o) }, i ? i + 1 : turn))).then((rs) => (row.got = played(rs))));
  };
  begin('robots', old ? `nothing that they play by has changed since the last check, so ${old} plays needn't be played again` : `${bots.able ? 'able, late, masher and the rest play it over and over' : 'no able robot, so the plays that were kept by hand, and masher and leaner'}, and a play is saved and gone on with`);
  const from = now(), late = () => now() - from > ROBOTS.least && (drawn || all.ms > ROBOTS.cpu * 1000), count = setInterval(() => { parts.get('robots').at = `${all.done} of ${all.asked} plays`; if (!args.all && late()) all.enough(); }, 250), ask = (what, o, turn = 1) => all.ask(what, o, turn).catch((e) => ({ broke: e }));
  try { await theirPlays(all, many, ask); if (all.up) await Promise.allSettled(rows.map((r) => r.all)); } finally { clearInterval(count); finish('robots', all.ms / 1000); all.close(); }
  if (all.up) leftOut(all, rows, now() - from, old);
}
/** Plays that were seen through, or if there is none, those that were cut short: a robot that gets nowhere in four minutes says something too. */
function played(rs) { const some = rs.filter(Boolean), done = some.filter((r) => !r.cut); return Object.assign(done.length ? done : some, { asked: rs.length }); }
/** Were these seen through, or did the time run out on every one of them? */
function whole(rs) { return !!rs?.length && !rs[0].cut; }
/** How far the one that got furthest had got. */
function furthest(rs) { return clock(Math.max(...rs.map((r) => r.seconds))); }
function leftOut(all, rows, took, old) {
  const short = rows.filter((r) => !whole(r.got)), some = rows.filter((r) => whole(r.got) && r.got.length < r.of), lots = (l, f, most = 8) => `${l.slice(0, most).map(f).join(', ')}${l.length > most ? ` and ${l.length - most} more` : ''}`;
  say(`LEFT OUT: the robots had ${clock(took)}, and ${all.done} of ${all.asked} plays were seen through in it${old ? `, beside the ${old} from before` : ''}.${short.length ? ` Not one was of ${lots(short, (r) => `${r.name} (${r.got.length ? `stopped at ${furthest(r.got)}` : 'never begun'})`)}.` : ''}${some.length ? ` Of others only some: ${lots(some, (r) => `${r.name} ${r.got.length} of ${r.of}`)}.` : ''}${all.done ? ' The same check again gets further, since what was seen through is remembered.' : ''} All of them, however long it takes: node tools/check.mjs ${id} --all`);
  partly = true;
}

/** What the robots and the plays kept by hand find out. `top` is whoever can play it: the able robot, or somebody's own play where there is none. */
async function theirPlays(all, many, ask) {
  const { practised, late, ...any } = ANY_BOTS, { able } = bots, of = args.quick ? 3 : 8, tries = game.tries ?? [], helps = able && Object.values(game.actions).some((a) => a.touch?.auto), broke = (what, r) => r?.broke && (fail(`${what} breaks: ${r.broke.message.split('\n')[0]}`), true), nameless = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ');
  // a play saved and gone on with is one long play, so it goes first, and what is read from it later
  const goesOn = (able ? [{}, ...(args.quick ? [] : tries)] : [{}]).map((o, i) => ask('differs', { bot: player, options: o, seats: most, ends: args.quick ? 60 : 210 }, i ? 2 : 1)), twice = ask('twice', { seed: 'check', bot: player, seconds: Math.min(lasts, 60) }), ghost = game.ghost && able ? ask('ghost', { seconds: Math.min(lasts, 120) }) : null;
  const heard = tapes.map((word) => ask('tape', { word }, 0)), rules = tapes.length ? await rulesNow(game, dir) : null, there = [], hands = []; let untold = false;
  for (const [i, word] of tapes.entries()) {
    const r = await heard[i]; if (broke(`The play kept by hand as "${word}"`, r)) continue; if (r.cut) { untold = true; hands.push(`${word} not seen through`); continue; } const fresh = r.kept.rules === rules, line = lineOf(r, fresh);
    if (line && fresh) fail(line); else if (line) (short(r) ? look : say)(line); if (r.kept.end && r.over) there.push(r); hands.push(`${word} ${r.over ? `${r.end.won === true ? 'won' : r.end.won === false ? 'lost' : 'over'} in` : 'not over in'} ${clock(r.seconds)}`);
  }
  if (hands.length) say(`by hand: ${hands.join('; ')}`);
  if (!able && !there.length && !untold) fail(`There is no bots.able, and no play kept by hand reaches an end${tapes.length ? ' any more' : ''}. Play it to its end with tools/sit.mjs and keep that, or write a robot that can.`);
  const top = able ? 'able' : 'by hand', table = able ? { ...bots, ...any, late } : { ...bots, ...any };
  const firsts = Object.keys(table).map((bot) => many(of, (i) => ({ seed: `c${i}`, bot, score: true, news: bot === 'able' && !i }), { name: bot, turn: bot === 'able' ? 0 : 1 }).then((rs) => { table[bot] = rs; const b2 = rs.find((r) => r.bad); if (b2) fail(`With the ${bot} robot a number breaks (NaN or endless) at ${b2.bad}.`); }));
  if (!able) firsts.push(Promise.all(there.map((r, i) => all.play({ bot: `tape:${r.word}`, score: true, news: !i, seconds: r.seconds + 1 }, 0))).then((rs) => { table[top] = played(rs); }));
  const how = (o) => { const t = nameless(o) || 'the first start'; return t.length > 32 ? `${t.slice(0, 31)}…` : t; }, touched = helps ? many(3, { device: 'touch' }, { name: 'able on glass' }) : null, tried = able ? tries.map((options) => many(3, { options, score: true }, { name: how(options), turn: 0 })) : [], slow = able ? tries.map((options) => many(args.quick ? 2 : 3, { options, score: true, bot: 'late' }, { name: `late in ${how(options)}` })) : [];
  const crowd = most > 1 && able ? many(1, { seed: 's', seats: most }, { name: `${most} players` }) : null, together = !!game.seats?.together, equal = most > 1 && able ? many(args.quick || together ? 8 : 24, (i) => ({ seed: `s${i}`, seats: most }), { name: `${most} equal robots`, turn: 2 }) : null;
  // what piles up is tried beside them: 45 seconds each
  const piles = game.heap?.things?.length ? tryHeap(game, { play: (o, turn) => all.play(o, turn).then((r) => (r?.cut ? null : r)) }, { bot: player, seconds: 45, piles: args.quick ? 8 : 24, seeds: args.quick ? 1 : 2 }) : null;
  for (const p of [touched, crowd, equal, piles, ...tried, ...slow]) p?.catch(() => {});                  // one that breaks is told where it is waited for
  const agree = await twice; if (!broke(able ? 'The able robot\'s play' : 'The play by hand', agree) && !agree) fail('Two plays with the same seed and the same robot end differently. Something in the rules is not seeded.');
  // the page may be closed at any time: what was written down has to go on as if nothing had happened
  for (const p of goesOn) { const r = await p, wrong = r?.broke ? `The able robot's play breaks: ${r.broke.message.split('\n')[0]}` : r?.cut ? null : r; if (wrong) { (game.keeps === false ? look : fail)(`A play saved in the middle doesn't go on the same. ${wrong}. Is something in the world not plain data (a class, a Map, one thing in two places, a variable outside it), or does a robot change the world by thinking?`); break; } }
  if (ghost) { const g = await ghost; if (broke('A ghost', g) || g.cut); else if (g.astray !== null) fail(`A ghost goes astray after ${g.astray.toFixed(0)} s: the same seed and presses gave another play. Something outside the world changes it, or the rules read what isn't a press.`); else say(`ghost: ${clock(g.seconds)} of the late robot is ${g.letters} letters. A link holds ${clock(g.holds)} of that`); }
  await Promise.all(firsts);
  const plays = Object.entries(table).filter(([n]) => n !== 'late').flatMap(([, rs]) => rs), ms = plays.reduce((s, r) => s + r.ms, 0) / (plays.reduce((s, r) => s + r.steps, 0) || 1);
  if (ms > 3) look(`One step of the rules takes ${ms.toFixed(1)} ms here. A phone has about 8 ms for everything.`);
  const won = (n) => table[n]?.filter((r) => r.won).length ?? 0, over = (n) => table[n]?.filter((r) => r.over).length ?? 0, score = (n) => (table[n]?.reduce((s, r) => s + r.score, 0) ?? 0) / (table[n]?.length || 1), known = whole(table[top]);
  if (able && known && !over('able')) fail(`The able robot never reached an end in ${lasts} s. Can the game be finished? (game.lasts sets how long a play may take.)`);
  else if (able && !known) look(`Nobody knows yet whether the game can be finished: the able robot was ${table.able.length ? `${clock(table.able[0].seconds)} into its first play` : 'not at its first play yet'} when the robots' time was up. ${ms > 0.5 ? `One step of the rules takes ${ms.toFixed(1)} ms, which is a lot. ` : ''}node tools/check.mjs ${id} --all plays it to the end.`);
  if (able && table.able.some((r) => r.says) && !won('able')) fail('The able robot never wins. Either the game is too hard or the robot is too weak: find out which.');
  // losing: false in game.js says that nothing can be lost here, so getting to the end proves nothing
  if (game.losing !== false && known) for (const [n, does] of [['masher', 'hammers every button'], ['leaner', 'just holds everything down']]) if (won(n) > table[n].length / 4 || (won(top) === 0 && score(n) > 0 && score(n) >= score(top) * 0.8)) fail(`A robot that ${does} wins ${won(n)} of ${table[n].length} and scores ${score(n).toFixed(1)}, against ${score(top).toFixed(1)} for the ${able ? 'able one' : 'play by hand'}. The game has a hole.`);
  if (helps && over('able')) { const t = await touched; if (whole(t) && !t.some((r) => r.over)) fail('Played as a phone plays it, with the touch help, the able robot never reaches an end. Do the rules act on seat.auto(name)?'); }
  if (able) for (const [i, o] of tries.entries()) { const r = await tried[i], b2 = r.find((x) => x.bad), how = JSON.stringify(o); if (b2) fail(`Started with ${how}, a number breaks at ${b2.bad}.`); else if (whole(r) && !r.some((x) => x.over)) fail(`Started with ${how}, the able robot never reaches an end.`); }
  else if (there.length) {
    const left = tries.filter((o) => !there.some((r) => Object.entries(o).every(([k, v]) => JSON.stringify(r.kept.options[k]) === JSON.stringify(v))));
    look(`Without bots.able nobody knows how other seeds and slower hands do${left.length ? `, and nobody has played ${left.map(nameless).join('; ')} to an end` : ''}${most > 1 && !there.some((r) => r.kept.seats > 1) ? `, nor the game with ${most} players` : ''}. That is fine where every play is the same.`);
  }
  if (bots.idle) { if (won('idle')) fail(`Doing nothing wins ${won('idle')} of ${table.idle.length} plays.`); } else look('No bots.idle: nobody checked that doing nothing loses.');
  if (able && !args.quick) { const s = sitting(game); if (s && s.share >= 0.6) look(`It plays itself: hands off in the middle still earn ${Math.round(s.share * 100)}% of what playing on earns in the same 15 seconds, and lost in ${s.hurt} of ${s.spans} tries. Let what the player does be what pays, and let the world come for whoever sits still.`); }
  if (bots.without && known && whole(table.without)) {
    const a1 = score(top), w1 = score('without');
    if (!(a1 > w1)) fail(`A robot that ignores the main idea does as well as one that uses it (${w1.toFixed(2)} against ${a1.toFixed(2)}).`);
  }
  // A few plays with a new player's hands tell a start that is plainly fine, and eight one that is plainly a wall. In between it takes more
  const more = async (a, l, options, from) => {
    if (!whole(a) || !whole(l) || l.length < l.asked) return l; const says = a.some((r) => r.says), wins = (rs) => rs.filter((r) => (says ? r.won : r.over)).length / rs.length, mean = (rs, k) => rs.reduce((s, r) => s + r[k], 0) / rs.length;
    const share = wins(l) / (wins(a) || 1), slower = says ? mean(l, 'seconds') / mean(a, 'seconds') : mean(a, 'score') / Math.max(mean(l, 'score'), 0.01);
    return args.quick || (share >= 0.9 && slower < 1.4) || (l.length >= 8 && (share < 0.2 || slower > 3.5)) ? l : played([...l, ...await many(from, (i) => ({ seed: `c${i + l.length}`, bot: 'late', score: true, options }), { turn: 2 })]);
  };
  if (able && over('able')) table.late = await more(table.able, table.late, undefined, of);
  say(`robots: ${Object.keys(table).map((n) => (whole(table[n]) ? `${n} ${won(n)}/${table[n].length} won, ${over(n)}/${table[n].length} ended` : table[n].length ? `${n} not over by ${furthest(table[n])}` : `${n} not played`)).join('; ')}; ${ms.toFixed(2)} ms a step`);
  const tale = table[top]?.find((r) => r.news); if (tale) {
    say(newsLine(tale.news, tale.seconds)); const [a, b] = longestDull(tale.news, tale.seconds), all = [tale, ...(await Promise.all(tried)).map((rs) => rs[0])], sum = all.reduce((s, r) => s + (r?.seconds ?? 0), 0);
    if (all.every((r) => r && !r.cut)) say(able ? `the able robot is through all of it in ${clock(sum)}. A person takes two or three times that. Is it as long as the ask said?` : `the play by hand is through it in ${clock(sum)}. Is it as long as the ask said?`);
    if (b - a > 45 && b - a > tale.seconds * 0.2) look(`Nothing new happens from ${clock(a)} to ${clock(b)}: no event, foe, piece or place that wasn't there before. Players stop where a game stops surprising them.`);
  }
  if (piles) { const h = await piles;
    for (const b of h.broke) fail(`With ${b.things.join(' + ')} in play a number breaks at ${b.bad}.`); if (h.slow > 4) look(`With many things piled up one step of the rules takes ${h.slow.toFixed(1)} ms here.`);
    if (h.duds.length) look(`In 45 seconds of play these change nothing: ${h.duds.join(', ')}.`); say(`heap: ${h.tried} of ${game.heap.things.length} things tried, ${h.duds.length} of them change nothing in 45 s, ${h.piles} piles tried, ${h.broke.length} broke`); }
  if (able && over('able')) { const late = await Promise.all(slow.map(async (l, i) => more(await tried[i], await l, tries[i], 2))); await slowHands([{}, ...tries], [table.able, ...await Promise.all(tried)], [table.late, ...late], many); }
  if (crowd) { const [r] = await crowd; if (r?.bad) fail(`With ${most} players a number breaks at ${r.bad}.`);
    const by = {}, rs = await equal; let games = 0; for (const { winner: w } of rs) if (w != null) { by[w] = (by[w] ?? 0) + 1; games++; }
    if (!whole(rs)); else if (together) { say(`${most} together: ${rs.filter((x) => x.won).length} of ${rs.length} won, ${rs.filter((x) => x.over).length} ended`); if (over('able') && !rs.some((x) => x.over)) fail(`With ${most} players together no play reaches an end.`); }
    else if (!games) look(`With ${most} players no play says who won. Give end() a winner: the seat's number, from 0. Or say seats: { together: true } if they play together.`); else { say(`${most} equal robots: wins by seat ${Array.from({ length: most }, (_, i) => by[i] ?? 0).join(', ')} of ${games}`); const top = Math.max(...Object.values(by)); if (games >= 20 && top > games * (1 / most + 0.3)) look(`One seat wins ${top} of ${games} plays between equal robots. Is its starting place better?`); } }
}

/** How a new player's hands do beside perfect ones, start by start: `late` against `able`. A level can be fine for the one and a wall for the other. */
async function slowHands(starts, able, late, many) {
  const mean = (l) => l.reduce((s, x) => s + x, 0) / (l.length || 1), wins = (rs) => rs.filter((r) => (rs.says ? r.won : r.over)).length, about = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ') || 'the first';
  const rows = starts.map((o, i) => { if (!whole(able[i]) || !whole(late[i])) return null;      // the time ran out on it
    const a = able[i], l = late[i]; a.says = l.says = a.some((r) => r.says);
    const share = (wins(l) / l.length) / (wins(a) / a.length || 1), time = mean(l.map((r) => r.seconds)) / mean(a.map((r) => r.seconds)), score = mean(a.map((r) => r.score)) > 0 ? mean(l.map((r) => r.score)) / mean(a.map((r) => r.score)) : 1;
    // how far behind: by how much longer it takes, since falls cost time, or by the score where nobody wins or loses; and by how few get there at all
    const slower = a.says ? time : 1 / Math.max(score, 0.05);
    return { o, a, l, share, slower, behind: slower / Math.max(share, 0.05), how: `${wins(l)}/${l.length} ${a.says ? 'won' : 'ended'} in ${mean(l.map((r) => r.seconds)).toFixed(0)} s (${mean(a.map((r) => r.seconds)).toFixed(0)})` };
  }).filter(Boolean); if (!rows.length) return;
  const worst = rows.slice().sort((x, y) => y.behind - x.behind)[0], first = rows.find((r) => r.o === starts[0]) ?? null, told = new Set(), far = (r) => (r.share < 0.9 ? `${r.a.says ? 'wins' : 'ends'} ${wins(r.l)} of ${r.l.length}, able ${wins(r.a)} of ${r.a.length}` : r.a.says ? `takes ${r.slower.toFixed(1)} times as long as able` : `scores ${mean(r.l.map((x) => x.score)).toFixed(1)}, able ${mean(r.a.map((x) => x.score)).toFixed(1)}`);
  say(`late, the able robot with a new player's hands: ${rows.map((r) => `${rows.length > 1 ? `${about(r.o)} ` : ''}${r.how}`).join('; ')}. In brackets, able.${rows.length > 1 ? ` Hardest for it is ${about(worst.o)}: it ${far(worst)}.` : ''}`);
  // The first minute is for slow hands, so the first start is told sooner than a later one. 1.8 comes from one game: late took 2.1 times as long
  // as able on a first level that two players called far too steep, and 1.5 times once it was eased. 3 is a guess: levels of 2 to 3 are common
  const stuck = (r, times) => r.share < 0.5 || r.slower >= times;
  for (const r of [first, worst]) {
    if (!r || told.has(r) || !stuck(r, r === first ? 1.8 : 3)) continue; told.add(r);
    const p = await many(r.l.length, { options: r.o, bot: 'practised', score: true }); p.says = r.a.says; const after = whole(p) ? ` After practice: ${wins(p)} of ${p.length} in ${mean(p.map((x) => x.seconds)).toFixed(0)} s.` : '';
    look(`${rows.length > 1 ? `${r === first ? 'The first start' : `${about(r.o)} is the wall: it`}` : 'The game'} may be too hard for new hands: late ${far(r)}.${after}`);
  }
}

/** 3D only: opened as a player opens it, what does the first minute still have to build? See lib/late.mjs. */
async function midPlay() {
  const broke = (e) => fail(`Opened as a player opens it, with a rehearsal behind the loading screen, it breaks: ${e?.stack?.split('\n').slice(0, 3).map((l) => l.trim().replace(/file:\/\/\S*\/(games|base)/, '$1')).join(' ') ?? e}`);
  const r = await lateBuilds(id, { bot: playerOf(game), seconds: Math.min(args.quick ? 60 : 90, +(game.lasts ?? 180)) }).catch(broke); if (!r) return;
  const { built, play, seconds, errors } = r, secs = Math.floor(seconds); errors.slice(0, 2).forEach(broke);
  // a pipeline is what holds a card up. Shaders that are only written again cost some milliseconds: at the start of a play nobody sees that
  const late = play.filter((x) => x.pipeline), text = play.filter((x) => !x.pipeline && x.t > 0.5), told = (l) => { const by = new Map(); for (const x of l) if (!by.has(x.what)) by.set(x.what, x.t); for (const w of [...by.keys()]) by.delete(`the shadow of ${w}`); return `${[...by].slice(0, 5).map(([w, t]) => `${t.toFixed(1)} s ${w}`).join('; ')}${by.size > 5 ? `; and ${by.size - 5} more` : ''}`; };
  tell('say', `built: ${built} pipelines behind the loading screen, ${late.length || 'none'} in the first ${secs} s of play${text.length ? `, and shaders written again ${text.length} times` : ''}`);
  if (late.length) look(`Built in the middle of play, where a real card stands still for a tenth of a second or two: ${told(late)}. Have it in the scene, hidden if you like, when show.js calls stage.ready(scene, camera), or make it turn up in a clip.`);
  if (text.length > 3) look(`Shaders are written anew in the middle of play, some milliseconds each time: ${told(text)}. Make a material once and use it again.`);
}

async function onePlace(at) {
  const place = PLACES[at], phone = place.device === 'touch', { env, app } = await openGame(id, place, { quiet: true }), born = game.optionsFor?.(app) ?? {};
  const pane = app.pane; pane.log = [];
  // Drawing 3D is nearly all the work here, and one picture in each place is looked at. So frames go by quietly: the show draws, the
  // graphics card isn't asked. Now and then it is, since a fault in a shape, a material or a shader shows only then, but on a small canvas.
  if (app.stage.kind === 'three') { const { size, renderer } = app.stage; app.stage.size = function (...a) { size.apply(this, a); renderer.setPixelRatio(0.25); }; renderer.setPixelRatio(0.25); }
  const aloud = () => { app.quiet = false; env.run(app, 1); app.quiet = true; };
  still(app); share(app);   // a view that never got to its moment shows another one, and a show that writes into the world isn't seen in any play without a picture
  env.console = { ...console, warn: (t) => { const [, v, says] = String(t).match(/^View "(.*?)": (.*)/s) ?? []; if (!v) console.warn(t); else if (/^show\.js/.test(says)) look(`show.js changes the world while it draws: ${apart(...app.parted)?.replace(/ is .*/, '')}. Only the rules may, or a person's play goes another way than a robot's, and a kept one than it went.`, `view ${v}`); else look(t); } };
  /** The world stands or the screen has settled: nobody looks at these frames, so they are a twentieth of a second long and nothing of them is painted. */
  const wait = (frames, dt = 1 / 20) => { const { quiet } = app; app.quiet = app.blind = true; env.run(app, Math.ceil(frames / 60 / dt), dt); app.blind = false; app.quiet = quiet; };
  let count = 0; const myTurn = () => count++ % args.of === +args.turn;
  const errors = (where) => { if (app.errors.length) { for (const e of app.errors) if (/^Sound "/.test(e.message)) fail(`${e.message}. ${e.stack?.split('\n').find((l) => /games/.test(l))?.trim().replace(/file:\/\/\S*\/games/, 'games') ?? ''}`); const app0 = app.errors.filter((e) => !/^Sound "/.test(e.message)); app.errors.length = 0; app.errors.push(...app0); }
    if (app.errors.length) { fail(`${at}, ${where}: ${app.errors[0].stack?.split('\n').slice(0, 3).map((l) => l.trim().replace(/file:\/\/\S*\/(games|base)/, '$1')).join(' ')}`); app.errors.length = 0; } };
  app.sound.wake();                                        // no sound here, but every note is built and checked
  takeUp(env, app, place.device); errors('opening');
  // 1. every view and screen: words and things to press
  const last = Object.keys(game.views ?? {}).length - 1, screens = ['title', 'play', 'pause', 'settings', 'controls', 'over', ...((game.seats?.most ?? 1) > 1 ? ['lobby'] : [])];
  const small = new Map();
  const seen = async (where, draw) => {
    env.run(app, 1); await app.show?.settle?.(app); wait(40); if (draw) { aloud(); await new Promise((ok) => setTimeout(ok, 40)); } else env.run(app, 1); errors(where);   // the graphics card complains a moment later
    const least = phone ? 12 : at === 'tv' ? 22 : 13, W = app.w, H = app.h, words = pane.log.filter((t) => t.alpha > 0.3 && t.full.trim());
    for (const t of words) {
      const q = `"${t.full.length > 40 ? t.full.slice(0, 40) + '…' : t.full}"`;
      if (t.straight && (t.x < -1 || t.y < -2 || t.x + t.w > W + 1 || t.y + t.h > H + 2)) fail(`${at}: ${q} runs off the screen.`, where);
      if (t.cut) fail(`${at}: ${q} doesn't fit and loses its end.`, where);
      if (t.size < least - 0.25) small.set(q, { size: Math.min(t.size, small.get(q)?.size ?? 99), where: [...(small.get(q)?.where ?? []), where] });
    }
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
      const a = words[i], b = words[j]; if (a.full === b.full || !a.straight || !b.straight) continue;
      const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (w > 3 && h > 0.35 * Math.min(a.h, b.h)) fail(`${at}: "${a.full.slice(0, 30)}" and "${b.full.slice(0, 30)}" are written over each other.`, where);
    }
    const items = app.screen === 'play' ? [] : app.ui.items.filter((i) => !i.away && i.y + i.h > 0 && i.y < H);
    for (const i of items) {
      if (i.x < -1 || i.x + i.w > W + 1) fail(`${at}, ${where}: the choice "${i.id}" is partly off the screen.`);
      if (phone && (i.h < 44 || i.w < 44)) fail(`${at}, ${where}: the choice "${i.id}" is ${i.w.toFixed(0)} by ${i.h.toFixed(0)} px. A thumb needs 44.`);
      for (const j of items) if (j.id > i.id && Math.min(i.x + i.w, j.x + j.w) - Math.max(i.x, j.x) > 2 && Math.min(i.y + i.h, j.y + j.h) - Math.max(i.y, j.y) > 2) fail(`${at}, ${where}: the choices "${i.id}" and "${j.id}" overlap.`);
    }
    if (app.screen === 'play' && phone) for (const b of [...app.devices.touch.layout.buttons, { ...app.devices.touch.layout.pause, name: 'pause' }]) {
      if (b.lost) { fail(`${at}: there is no room for the "${b.name}" button. Use fewer buttons on touch: automate one, or offer it only when it does something.`); continue; }
      for (const t of words) if (t.full !== b.say && t.straight && Math.hypot(Math.max(t.x, Math.min(b.x, t.x + t.w)) - b.x, Math.max(t.y, Math.min(b.y, t.y + t.h)) - b.y) < b.r * 0.7 && !(Math.abs(t.x + t.w / 2 - b.x) < b.r && Math.abs(t.y + t.h / 2 - b.y) < b.r)) look(`${at}, ${where}: "${t.full.slice(0, 30)}" is under the "${b.name}" button.`);
    }
  };
  // Each place begins with another view, so that they find each other's first runs done (share, below). The last one comes last: it stays, to be looked at
  const list = Object.keys(game.views ?? {}).map((v, i) => [i, v, myTurn()]), from = Math.floor(last * +(args.start ?? 0)), turned = [...list.slice(from, last), ...list.slice(0, from), ...list.slice(last)]; let done = 0;
  for (const [i, v, draw] of turned) { send(['at', `view ${++done} of ${list.length}`]); app.blind = !draw; app.coarse = !draw; try { await app.openView(v); } catch (e) { fail(`${at}, view ${v}: ${e.message}`); continue; } finally { app.blind = app.coarse = false; } app.held = true; await seen(`view ${v}`, draw || i === last); app.held = false; if (draw && app.screen === 'play' && app.match) fs.writeSync(1, `\n@@${JSON.stringify(['ground', groundOf(await env.picture())])}\n`); }
  const shown = await env.picture(); errors('a drawn picture'); const px = shown.getContext('2d').getImageData(0, 0, shown.width, shown.height).data; let lo = 255, hi = 0;
  for (let i = 0; i < px.length; i += 4 * 7) { const l = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; lo = Math.min(lo, l); hi = Math.max(hi, l); }
  if (hi - lo < 12) fail(`${at}: the picture is one flat colour. Nothing is being drawn, or there is no light.`);
  send(['at', 'the screens']); await app.openView('loading'); app.held = true; await seen('the loading screen', myTurn()); app.held = false;
  for (const s of screens) {
    if (s === 'play') continue;
    if (s === 'over' && Object.values(game.views ?? {}).some((v) => v.screen === 'over')) continue;   // a view shows it with a real result
    if (s === 'title') app.quit(); else if (s === 'lobby') app.lobby(); else { if (!app.match) app.play({ seed: 1 }); app.go(s, s === 'over' ? app.match.result ?? { won: true, score: 1200, seconds: 95 } : { from: 'pause' }); }
    await seen(`the ${s} screen`, myTurn());
    if (s !== 'title' && s !== 'lobby') { for (let i = 0; i < app.ui.items.length + 2; i++) { app.ui.focus = app.ui.items[Math.min(i, app.ui.items.length - 1)]?.id ?? null; env.run(app, 1); errors(`the ${s} screen`); } }
    if (!app.ui.items.length && s !== 'over') fail(`${at}: the ${s} screen has nothing to choose. Use ui.begin() and ui.item(), so every device can work it.`);
  }
  if (small.size) { const all = [...small].sort((a, b) => a[1].size - b[1].size), least = phone ? 12 : at === 'tv' ? 22 : 13; look(`${at}: words are too small ${at === 'tv' ? 'to read across a room' : 'to read'}, under ${least} px: ${all.slice(0, 6).map(([q, s]) => `${q} ${s.size.toFixed(1)}`).join(', ')}${all.length > 6 ? ` and ${all.length - 6} more` : ''}.`, [...new Set(all.flatMap(([, s]) => s.where))]); }
  if (app.devices.shared) app.devices.share(false);
  const home = () => { app.quit(); app.keeper.drop(); app.go('title'); env.run(app, 2); };     // the title, with nothing kept
  send(['at', 'a kept play']); home(); if (game.keeps !== false) await goingOn();
  if (sends(dir)) { home(); const how = offersAsked(env, app); errors('the title of somebody who was sent a link'); if (how !== 'first') look(how === 'no' ? 'The game sends links, but its title never offers what one asks for: if (app.asked), a choice that calls app.play(app.asked).' : "The title offers the challenge from a link, but not first: somebody who opened it came for that. ui.begin('title', { first: app.asked ? 'asked' : 'play' })."); }
  // 2. from the title to play and back with this device only
  send(['at', 'pressing everything']); home();
  // two players: each controller reaches its own seat and no other
  if (at === 'tv' && (game.seats?.most ?? 1) > 1) {
    app.lobby(); env.run(app, 2); env.pad(1).set(0); env.run(app, 1); env.pad(1).set(0, 0); env.run(app, 3); errors('a second player joining');
    if (app.devices.seats.length !== 2) fail(`${at}: a second controller's press in the lobby doesn't bring in a second player.`);
    else {
      app.play({ seed: 3, seats: 2 }); env.run(app, 2); const heard = [new Set(), new Set()], step = game.step, a = Object.values(app.actions).find((x) => x.kind === 'button' && x.pad.length) ?? Object.values(app.actions).find((x) => x.pad), n = +String(a.pad[0]).slice(3);
      game.step = (w, c) => { c.seats.slice(0, 2).forEach((s, i) => { if (a.kind === 'button' ? s.down(a.name) : s.stick(a.name).len > 0.3) heard[i].add(which); }); return step.call(game, w, c); };
      let which = 0; for (const i of [0, 1]) { which = i; if (a.kind === 'button') env.pad(i).set(n); else env.pad(i).stick(a.pad === 'left' ? 'L' : 'R', 0.9, 0); env.run(app, 3); if (a.kind === 'button') env.pad(i).set(n, 0); else env.pad(i).stick(a.pad === 'left' ? 'L' : 'R', 0, 0); which = -1; env.run(app, 3); }
      game.step = step; errors('two players');
      if (app.match?.people !== 2) fail(`${at}: two people joined, but the play has ${app.match?.people}.`);
      else if (!heard[0].has(0) || !heard[1].has(1)) fail(`${at}: with two players, "${a.name}" on a controller doesn't reach its own player.`);
      else if (heard[0].has(1) || heard[1].has(0)) fail(`${at}: with two players, one player's "${a.name}" reaches the other.`);
      env.pad(1).off(); env.run(app, 2);
    }
    if (app.devices.shared) app.devices.share(false); home();
  }
  const press = (keys, pad, item) => {
    if (place.device === 'pad') { env.pad(0).set(pad); env.run(app); env.pad(0).set(pad, 0); }
    else if (place.device === 'keys') { env.key(keys); env.run(app); env.key(keys, false); }
    else { const i = item && app.ui.items.find((x) => x.id === item || !item); if (i) { env.finger.down(1, i.x + i.w / 2, i.y + i.h / 2); env.run(app); env.finger.up(1); } }
    env.run(app, 2);
  };
  const first = app.ui.focus;
  for (let i = 0; i < 6 && app.screen !== 'play'; i++) press('Enter', 0, app.ui.focus);
  if (app.behind) fail('The play behind the title never ends when a play begins.');
  if (app.screen !== 'play') fail(`${at}: picking "${first}" on the title, and what comes first after it, never starts a play.`);
  else {
    // 3. every action, pressed on the real device, arrives in the rules
    const got = new Set(), step = game.step;
    game.step = (w, c) => { for (const a of Object.keys(app.actions)) { const s = c.seats[0]; if (s && (s.pressed(a) || s.stick(a).len > 0.3 || Math.abs(s.look(a).x) > 0.001 || s.aim(a) || (s.point(a) && app.actions[a].kind === 'point'))) got.add(a); } return step.call(game, w, c); };
    const seat = app.devices.seats[0];
    for (const a of Object.values(app.actions)) {
      if (app.screen !== 'play') { app.play({ seed: 2 }); env.run(app, 2); }
      if (a.by[place.device]) continue;                      // another action does it here
      if (place.device === 'pad') { const p = env.pad(0); if (a.kind === 'button') { const n = +a.pad[0]?.slice(3); if (!Number.isNaN(n)) { p.set(n); env.run(app, 3); p.set(n, 0); } } else if (a.pad) { p.stick(a.pad === 'left' ? 'L' : 'R', 0.9, 0); env.run(app, 3); p.stick(a.pad === 'left' ? 'L' : 'R', 0, 0); } }
      else if (place.device === 'keys') {
        const k = a.kind === 'button' ? a.keys[0] : a.dirs.right[0];
        if (k?.startsWith('Mouse')) { env.mouse.down(+k.slice(5)); env.run(app, 3); env.mouse.up(+k.slice(5)); if (!got.has(a.name)) { env.mouse.down(+k.slice(5)); env.run(app, 3); env.mouse.up(+k.slice(5)); } }
        else if (k?.startsWith('Wheel')) env.mouse.wheel(k === 'WheelUp' ? -1 : 1);
        else if (k) { env.key(k); env.run(app, 3); env.key(k, false); }
        if (a.pulls) { env.mouse.move(640, 300); env.mouse.down(0); env.run(app, 2); env.mouse.move(520, 380); env.run(app, 3); env.mouse.up(0); env.run(app, 2); }
        else if (a.mouse) { env.mouse.move(300, 300); env.mouse.move(500, 380); env.run(app, 2); env.mouse.move(640, 330); }
      } else if (isButton(a.touch, app.settings.assists !== false)) { seat.offer(a.name, a.say); env.run(app, 1); const b = app.devices.touch.layout.buttons.find((x) => x.name === a.name); if (b && !b.lost) { env.finger.down(2, b.x, b.y); env.run(app, 3); env.finger.up(2); } seat.offer(a.name, null); }
      else if (a.touch?.hold) { env.finger.down(2, app.w * 0.6, app.h * 0.4); env.run(app, 3); env.finger.up(2); }
      else if (a.touch?.tap) { env.finger.down(2, app.w * 0.6, app.h * 0.3); env.run(app, 1); env.finger.up(2); }
      else if (a.touch?.swipe) { const w = a.touch.swipe, x = app.w * 0.7, y = app.h * 0.3, q = { left: [-90, 0], right: [90, 0], up: [0, -90], down: [0, 90], any: [90, 0] }[w]; env.finger.down(2, x, y); env.run(app, 1); env.finger.move(2, x + q[0], y + q[1]); env.run(app, 1); env.finger.up(2); }
      else if (a.touch === 'stick') { const right = a.kind === 'aim' || a.touchSide === 'right', x = app.w * (right ? 0.8 : 0.2), y = app.h * 0.8; env.finger.down(2, x, y); env.finger.move(2, x + 50, y); env.run(app, 3); env.finger.up(2); }
      else if (a.touch === 'pull') { env.finger.down(2, app.w * 0.5, app.h * 0.6); env.finger.move(2, app.w * 0.5 - 70, app.h * 0.6 + 40); env.run(app, 3); env.finger.up(2); env.run(app, 2); }
      else if (a.touch === 'drag') { env.finger.down(2, app.w * 0.65, app.h * 0.3); env.finger.move(2, app.w * 0.65 + 60, app.h * 0.3); env.run(app, 2); env.finger.up(2); }
      else if (a.touch?.auto) got.add(a.name);
      env.run(app, 2); errors(`pressing ${a.name}`);
      if (!got.has(a.name)) fail(`${at}: "${a.name}" never reaches the rules from ${{ pad: 'a controller', keys: 'keys and mouse', touch: 'touch' }[place.device]}.`);
    }
    game.step = step;
    if (app.screen !== 'play') { app.play({ seed: 2 }); env.run(app, 2); }
    if (place.device === 'touch') { const p = app.devices.touch.layout.pause; env.finger.down(3, p.x, p.y); env.run(app); env.finger.up(3); env.run(app, 2); } else press('Escape', 9);
    if (app.screen !== 'pause') fail(`${at}: the game can't be paused.`);
  }
  // 4. the demo loop
  if (at === 'tv' && game.clips) { send(['at', 'the clips']); app.quit(); for (const c of Object.keys(game.clips)) { app.startDemo(c, () => {}); for (let left = args.quick ? 60 : Math.ceil(Math.min(game.clips[c].seconds ?? 8, 20) * 60) + 2; left > 0; left -= 240) { aloud(); env.run(app, Math.ceil((Math.min(left, 240) - 1) / 3), 1 / 20); } errors(`clip ${c}`); } if (app.match && badNumber(app.match.world)) fail(`A clip breaks a number at ${badNumber(app.match.world)}.`); }
  if (app.plain.size) { const own = [...app.plain].filter((s) => s !== 'cannot'); if (own.length) look(`Still the base's grey stand-ins: ${own.join(', ')}. The game isn't finished until it draws its own.`); }
  if (!pane.font) look("pane.font isn't set: the words are in the browser's own typeface.");
  /** A play left in the middle: the title offers it, first, and it is taken up again without a fault. */
  async function goingOn() {
    const ids = () => app.ui.items.filter((i) => !i.off && !i.dial && !i.away).map((i) => i.id), without = ids(), leave = (seats) => { app.play({ seed: 1, seats }); wait(90); if (app.match?.result) return false; app.quit(); env.run(app, 3); errors('leaving a play in the middle'); return true; };
    if (!leave(1)) return;                                 // over in a second and a half: there is no middle
    if (!app.kept) { fail("A play that is left in the middle can't be kept: its world can't be written down as JSON, is over a million letters long, or breaks when it goes on. Or say keeps: false."); return; }
    if (game.screens?.title) {
      // picks each thing on the title, with nothing behind it, and sees what that asks for. A game's own view of it is a play that got somewhere
      const view = Object.values(game.views ?? {}).find((v) => v.kept); if (view) { app.keeper.show(view.kept); app.go('title'); env.run(app, 3); }
      const first = app.ui.focus, seat = app.devices.seats[0]; let asked = null; for (const k of ['goOn', 'play', 'lobby', 'fullscreen']) app[k] = () => { asked ??= k; return true; };
      const picks = (id) => { asked = null; if (app.screen !== 'title') app.go('title'); env.run(app, 3); app.ui.focus = id; seat.set('do:menu.ok', 1, null, true); env.run(app); seat.set('do:menu.ok', 0, null, true); wait(45); return asked; };
      const now = ids(), by = picks(first), offered = by === 'goOn' || now.some((id) => !without.includes(id)) || now.some((id) => picks(id) === 'goOn');
      for (const k of ['goOn', 'play', 'lobby', 'fullscreen']) delete app[k]; app.keeper.shown = null; app.go('title'); env.run(app, 2); errors('the title with a play kept');
      if (!offered) look("The game's own title never offers the play that was kept, so it is lost to the player: if (app.kept), a choice that calls app.goOn(). Or say keeps: false where a play is too short for it.");
      else if (by === 'play') look(`The title offers the kept play, but its first choice is "${first}", which starts a new one and loses it. ui.begin('title', { first: app.kept ? 'goon' : 'play' }).`);
      if (!view) look("No view shows the title with a play kept, so nobody has looked at it: kept: { screen: 'title', kept: { seconds: 60, bot: 'able' } }.");
    }
    // the numbers on the screen come from the world, so they are the same in a play that is taken up again. If one isn't, the show counted events.
    // The places share these views out among themselves. On a phone a line may be left out to make room, so the phones have none unless there is nothing else
    const all = String(args.among ?? at).split(','), far = all.filter((p) => PLACES[p].device !== 'touch'), those = far.length ? far : all, again = Object.entries(game.views ?? {}).filter(([, q]) => q.bot && (q.screen ?? 'play') === 'play' && (q.seconds ?? keptOf(game, q.bot)?.seconds ?? 0) > 10).slice(0, args.quick ? 2 : 6).filter((_, i) => i % those.length === those.indexOf(at));
    for (const [name, v] of again) {
      const numbers = () => { app.held = true; wait(90, 1 / 60); env.run(app, 1); app.held = false; return pane.log.filter((t) => t.alpha > 0.5 && /\d/.test(t.full)).map((t) => t.full); };
      await app.openView(name); if (app.match?.result) continue; const was = numbers(); app.keeper.show(v, app.match); if (!app.goOn({ paused: false })) continue; const now = numbers(), lost = was.filter((t) => !now.includes(t)), odd = now.filter((t) => !was.includes(t)); errors(`view ${name}, taken up again`);
      if (lost.length && odd.length) look(`Taken up again, the play in view ${name} says ${odd.slice(0, 3).map((t) => `"${t}"`).join(', ')} where it said ${lost.slice(0, 3).map((t) => `"${t}"`).join(', ')}. show.begin(world) has to find in the world what it otherwise counts from events: node tools/shot.mjs ${id} ${name} --again.`);
    }
    app.keeper.shown = null; home(); if (!leave(1)) return;
    const on = (people) => { if (!app.goOn()) { fail(`${at}: a kept play is there and can't be taken up again.`); return; } env.run(app, 10); if (app.screen === 'pause') app.resume(); env.run(app, 60); errors('a play taken up again'); if (app.match?.people !== people) fail(`${at}: a play for ${people} comes back for ${app.match?.people}.`); };
    on(1); if (at === 'tv' && (game.seats?.most ?? 1) > 1) { home(); if (leave(2)) on(2); }
  }
  const left = env.soundLog.live.size; if (left > 40) look(`${left} notes were started and never told to stop. A long play gets slower and louder: give each source a stop().`);
  if (at === 'tv' && !env.soundLog.made) look('The game never makes a sound.');
  if (app.sound.missing.size) look(`Things happen in silence: ${[...app.sound.missing].join(', ')}. Define a sound, or set heard: { ${[...app.sound.missing][0]}: null } if silence is meant.`);
  await eyesOn(at, env, app, born).catch((e) => fail(`${at}, while robots play in the player's seat: ${e.stack?.split('\n').slice(0, 3).map((l) => l.trim().replace(/file:\/\/\S*\/(games|base)/, '$1')).join(' ') ?? e}`));
}

/** Quiet frames are measured and not painted: the two canvases that a screen is made of forget how to paint while nobody looks, and know it again after. What a game paints on canvases of its own it paints, for it may keep that. */
function still(app) {
  const none = () => {}, forgets = ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText'], { drawImage } = Object.getPrototypeOf(app.pane.ctx), set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(app), 'quiet').set, both = [app.pane.ctx, app.stage.ctx].filter(Boolean);
  Object.defineProperty(app, 'quiet', { get: () => app.hush, set(on) { set.call(app, on); for (const c of both) { for (const k of forgets) if (on) c[k] = none; else delete c[k]; if (on) c.drawImage = function (i, ...a) { if (!(i?.width > 0 && i.height > 0 && a.length > 1)) drawImage.call(this, i, ...a); }; else delete c.drawImage; } } });
  app.quiet = app.hush;
}
/** A view is played twice, and the first time only the rules and the robots have a part in it (App.playTo): the same in every place. So whoever comes first leaves it for the others. */
function share(app) {
  if (!args.runs) return; const file = (key) => path.join(args.runs, createHash('sha1').update(key).digest('hex'));
  app.runs = (key, make) => {
    const f = file(key); if (fs.existsSync(f)) { const { did, ...more } = v8.deserialize(fs.readFileSync(f)); return { ...more, did: did.map((all) => all.map((d) => new Intent(d))) }; }
    const run = make(); fs.writeFileSync(`${f}-${process.pid}`, v8.serialize({ ...run, did: run.did.map((all) => all.map((it) => it.data)) })); fs.renameSync(`${f}-${process.pid}`, f); return run;
  };
}

/** Robots play once more, in the player's own seat and with nothing painted: does the picture keep them in it, and what lies over them? See lib/eyes.mjs. */
async function eyesOn(at, env, app, options) {
  const turn = ['laptop', 'phone-up', 'tv'].indexOf(at), player = playerOf(game); if (turn < 0 || !player) return; send(['at', "robots in the player's seat"]);
  // Each screen has a seed of its own, so all of them together play three. When it has to be quick, late stands for able too: it is able, with a person's hands
  const seen = player !== 'able' ? [player] : ['able', 'late', 'clumsy'].filter((bot) => (bot === 'late' || game.bots[bot]) && !(args.quick && bot === 'able')), r = watch(env, app, { plays: seen.map((bot) => ({ bot, seed: turn + 1 })), seconds: args.quick ? 30 : 40, options });
  if (r.eyes) { if (at === ['laptop', 'phone-up', 'tv'].find((p) => String(args.among ?? at).split(',').includes(p))) tell('say', "eyes: the game is seen through the player's own eyes, so no picture can lose them."); return; }
  if (!r.hero) { if (r.like) look(`show.js has no hero(), so nobody watches whether the picture loses the player. world.${r.like} plainly is one: return hero: () => (${game.stage === 'three' ? '{ x, y, z }), its place in the world' : '{ x, y }), its place on the screen in CSS pixels'}.${game.stage === 'three' ? " (Is it seen through the player's own eyes? Then say hero: 'eyes'.)" : ''}`); else tell('say', 'eyes: show.js has no hero(), so nobody watched whether the picture keeps the player in it.'); return; }
  for (const { bot, seed, e } of r.errors) fail(`${at}, ${bot} plays seed ${seed}: ${e.stack?.split('\n').slice(0, 3).map((l) => l.trim().replace(/file:\/\/\S*\/(games|base)/, '$1')).join(' ')}`);
  if (!r.of) { if (!r.errors.length) look('hero() in show.js never says where the player is while robots play.'); return; }
  const part = (t) => { const v = (t / r.of) * 100; return `${v < 0.5 ? 0 : v < 9.5 ? v.toFixed(1) : v.toFixed(0)}%`; }, some = (o) => `${part(o.time)}${o.time > r.of * 0.005 ? ` (${names(o)})` : ''}`, names = (o, n = 2) => o.by.slice(0, n).filter(([, t], i) => !i || t > r.of * 0.005).map(([w, t]) => `${w} ${part(t)}`).join(', '), who = (l) => (l.bot === 'edges' ? 'as the pointer goes round the edges' : `${l.bot}, seed ${l.seed}`), [long] = r.lost, sudden = r.met.filter((m) => m.from && m.seen < SIGHT);
  tell('say', `eyes, ${at}: ${r.plays} plays, ${clock(r.of)} in all. The player is outside the picture ${part(r.out)} of the time, right at its edge ${part(r.edge)}${long?.long > 0.3 ? `, ${long.long.toFixed(1)} s at the longest: node tools/shot.mjs ${id} --moment ${long.bot}/${long.seed}/${(long.t + Math.min(1.5, long.long / 2)).toFixed(1)} --at ${at}` : ''}. Words, trays or thumbs lie over them ${some(r.over)}, over the middle of the play ${some(r.amid)}.${r.threats ? ` ${r.met.length} foes came close, ${sudden.length} from outside with less than ${SIGHT} s in sight.` : ''}`);
  for (const way of new Set(r.lost.filter((l) => l.long > LOST).map((l) => l.way))) { const l = r.lost.find((x) => x.way === way); fail(`The picture loses the player, ${way}. The camera has to go wherever hero() can go, or the place has to end where the picture does.`, `${at} ${l.long.toFixed(1)} s from ${l.t.toFixed(1)} s on, ${who(l)}`); }
  if (r.edge > r.of * 0.15) look('The player is right at the edge of the picture a lot, where nothing can be seen coming.', `${at} ${part(r.edge)} of the time`);
  if (r.over.time > r.of * 0.03) look('Words, trays or thumbs lie over the player. Give them a margin of their own, which the camera keeps clear of.', `${at} ${part(r.over.time)} of the time, ${names(r.over)}`);
  if (r.amid.time > r.of * 0.1) look('Something stands on the glass in the middle of the play. Give it a margin of its own, or let it go sooner.', `${at} ${part(r.amid.time)} of the time, ${names(r.amid)}`);
  if (r.met.length > 7 && sudden.length > r.met.length / 4) look('Many foes come from outside the picture with hardly any time to see them. Show more of where they come from, or announce them at that edge.', `${at} ${sudden.length} of ${r.met.length}, the first ${sudden[0].name}, ${who(sudden[0])}, ${sudden[0].t.toFixed(1)} s in`);
}

