// Takes pictures of a game's named views, at a TV, a laptop and a phone held both ways, and puts them on one sheet.
//   node tools/shot.mjs <game> [view ...] [--at tv,laptop,phone-up,phone-side] [--big] [--film 1.5] [--squint] [--again] [--moment late/1/18]
// --big also saves each picture whole. --film N takes eight frames across N seconds, to look at movement: the robot plays on.
// --again puts each moment of play beside the same one saved and taken up again: apart from puffs and sparks they should be the same. What
// differs was kept by the show from events; show.begin(world) has to be able to find it in a world that has gone on for a while.
// --squint puts each picture beside itself without colour or detail: what still stands out is what a player sees first. It also says how much of
// the picture is one colour, and how loud the ground is: lib/ground.mjs.
// --moment late/1/18 needs no view: the late robot in the player's own seat, seed 1, 18 seconds in, as the check says where it lost sight of the player.
// A play that was kept by hand (tools/sit.mjs keep) works as a view too: tape:first shows where it ends, and --moment tape:first/1/18 it 18 seconds in.
// Every screen works as a view without being named in game.js: title, settings, controls, play, pause, over, lobby, loading and the game's own.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame, PLACES, ROOT, loadGame, gameDir, takeUp } from './lib/open.mjs';
import { savePng } from './lib/stand-in.mjs';
import { sheetOf } from './lib/sheet.mjs';
import { readArgs } from './lib/args.mjs';
import { groundOf, groundLine } from './lib/ground.mjs';
import { playAs, runFor } from './lib/eyes.mjs';
import { tapeNews, wordsIn } from './lib/tapes.mjs';
import { loadImage, createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
const args = readArgs(), id = args._[0], TOLD = 3;           // TOLD: a place that ends with this has said what went wrong and took the rest
if (!id) { console.log('node tools/shot.mjs <game> [view ...] [--at tv,laptop,phone-up,phone-side] [--big] [--film 1.5]'); process.exit(1); }
const name = path.basename(gameDir(id)), out = path.join(ROOT, 'out', name), places = String(args.at ?? 'tv,laptop,phone-up,phone-side').split(',');
if (!args.child) {
  { const game = await loadGame(id), asked = args._.slice(1); for (const l of await tapeNews(game, gameDir(id), wordsIn(args.moment ? [String(args.moment)] : asked.length ? asked.map((v) => game.views?.[v] ?? v) : Object.values(game.views ?? {})))) console.log(l); }
  // each place gets a process of its own, side by side: a page is one size, and one crash costs one place
  const { spawn } = await import('node:child_process'), { rmSync } = fs;
  const runs = await Promise.all(places.map((at) => new Promise((ok) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2).filter((a, i, l) => a !== '--at' && l[i - 1] !== '--at'), '--at', at, '--child'], { stdio: ['ignore', 'inherit', 'pipe'] });
    p.stderr.on('data', (d) => { if (!/artificially reduced|^\s*$/.test(String(d))) process.stderr.write(d); });
    p.on('exit', (code, signal) => ok({ at, code, signal }));
  })));
  const all = [];
  for (const at of places) { const list = path.join(out, `.${at}.json`); if (!fs.existsSync(list)) continue; for (const s of JSON.parse(fs.readFileSync(list, 'utf8'))) all.push({ at, name: `${at} · ${s.name}`, file: s.file, picture: await loadImage(s.file) }); rmSync(list); }
  for (const r of runs) if ((r.code && r.code !== TOLD) || r.signal) console.error(`${r.at} CRASHED (${r.signal ?? `code ${r.code}`})${r.signal === 'SIGSEGV' ? ": the software graphics driver fell over. Take shaders out of the last view one by one; three's mx_worley_noise is one it can't do" : ''}. ${all.filter((p) => p.at === r.at).length} pictures were taken before that.`);
  if (all.length) {
    const file = path.join(out, args.film ? 'film.png' : 'sheet.png'), s = sheetOf(places.map((at) => all.filter((p) => p.at === at)).filter((r) => r.length), { wide: +(args.wide ?? 1900) });
    await savePng(s, file); console.log(`${path.relative(process.cwd(), file)} (${s.width}x${s.height}), ${all.length} pictures`);
  }
  if (!args.big) for (const p of all) rmSync(p.file, { force: true }); else console.log(`single pictures: ${path.relative(process.cwd(), path.join(out, 'one'))}/`);
  process.exit(runs.some((r) => r.code || r.signal) ? 1 : 0);
}
const at = places[0], game = await loadGame(id), moment = typeof args.moment === 'string' ? args.moment.split('/') : null, views = moment ? [moment.join('-').replace(':', '-')] : args._.slice(1).length ? args._.slice(1) : Object.keys(game.views ?? {});
if (!views.length) { console.error('The game names no views. Add views: { start: { seconds: 3, bot: "able" } } to game.js.'); process.exit(1); }
const { env, app } = await openGame(id, PLACES[at]), list = [];
fs.mkdirSync(out, { recursive: true });
takeUp(env, app, PLACES[at].device); if (args.clean) app.noui = true;   // no score and hearts over a play
/** The picture as half-shut eyes see it: light and dark in big soft patches, no colour, no detail. */
const squint = (pic) => { const W = pic.width, H = pic.height, w = Math.round(W / 26), h = Math.round(H / 26), small = createCanvas(w, h), a = small.getContext('2d'), big = createCanvas(W, H), b = big.getContext('2d'); a.imageSmoothingQuality = b.imageSmoothingQuality = 'high'; a.filter = 'grayscale(1)'; a.drawImage(pic, 0, 0, w, h); b.drawImage(small, 0, 0, W, H); return big; };
const keep = async (label) => { const file = path.join(out, 'one', `${at}-${label.replace(':', '-')}.png`), pic = await env.picture(); await savePng(pic, file); list.push({ name: label, file }); if (args.squint) { console.log(`${at} ${label}: ${groundLine(groundOf(pic))}`); const f = path.join(out, 'one', `${at}-${label.replace(':', '-')}-squint.png`); await savePng(squint(pic), f); list.push({ name: `${label}, eyes half shut`, file: f }); } fs.writeFileSync(path.join(out, `.${at}.json`), JSON.stringify(list)); };
// frames go by quietly, and only the one in the picture is drawn: without a graphics card a frame of 3D takes seconds
const quietly = (frames) => { app.quiet = true; env.run(app, frames); app.quiet = false; };
for (const v of views) {
  try { if (moment) { const [bot, seed, seconds] = moment; app.quiet = true; const up = playAs(app, { bot, seed }); runFor(env, app, +seconds); if (!args.film) up(); app.quiet = false; } else await app.openView(v, !!args.film); } catch (e) { console.error(`${at} ${v}: ${e.message}`); process.exitCode = 1; continue; }
  const from = env.time;
  env.time = 100000; app.held = !args.film;                  // hold the world still while the picture settles
  if (app.screen !== 'play' || app.match?.tick < 45) { app.blind = true; env.run(app, 45); app.blind = false; }     // what a screen fades or slides in with has finished. In play it already has
  quietly(2); env.run(app, 1);
  if (args.film) { const n = 8, wait = Math.max(1, Math.round((+args.film * 60) / n)); for (let i = 0; i < n; i++) { if (i) { quietly(wait - 1); env.run(app, 1); } await keep(`${v}-${i}`); } } else await keep(v);
  if (args.again && app.screen === 'play' && app.match && !app.match.result) { app.held = false; app.keeper.show(game.views?.[v] ?? { seconds: 3 }); if (app.goOn({ paused: false })) { app.held = true; quietly(45); env.run(app, 1); await keep(`${v}, taken up again`); } else { console.error(`${at} ${v}: this play can't be taken up again.`); process.exitCode = 1; } }
  env.time = Math.max(from, env.time); app.held = false;
  if (app.errors.length) { console.error(`${at} ${v}: ${app.errors[0].stack}`); process.exitCode = 1; app.errors.length = 0; }
}
process.exit(process.exitCode ? TOLD : 0);
