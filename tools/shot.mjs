// Takes pictures of a game's named views, at a TV, a laptop and a phone held both ways, and puts them on one sheet.
//   node tools/shot.mjs <game> [view ...] [--at tv,laptop,phone-up,phone-side] [--big] [--film 1.5]
// --big also saves each picture whole. --film N takes eight frames across N seconds, to look at movement.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame, PLACES, ROOT, loadGame, gameDir, takeUp } from './lib/open.mjs';
import { savePng } from './lib/stand-in.mjs';
import { sheetOf } from './lib/sheet.mjs';
import { readArgs } from './lib/args.mjs';
import { loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/shot.mjs <game> [view ...] [--at tv,laptop,phone-up,phone-side] [--big] [--film 1.5]'); process.exit(1); }
const name = path.basename(gameDir(id)), out = path.join(ROOT, 'out', name), places = String(args.at ?? 'tv,laptop,phone-up,phone-side').split(',');
if (!args.child) {
  // each place gets a process of its own, side by side: a page is one size, and one crash costs one row
  const { spawn } = await import('node:child_process');
  const codes = await Promise.all(places.map((at) => new Promise((ok) => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2).filter((a, i, l) => a !== '--at' && l[i - 1] !== '--at'), '--at', at, '--child'], { stdio: ['ignore', 'inherit', 'pipe'] }); p.stderr.on('data', (d) => { if (!/artificially reduced|^\s*$/.test(String(d))) process.stderr.write(d); }); p.on('exit', ok); })));
  const rows = [];
  for (const at of places) { const list = path.join(out, `.${at}.json`); if (!fs.existsSync(list)) continue; const row = []; for (const s of JSON.parse(fs.readFileSync(list, 'utf8'))) row.push({ name: `${at} · ${s.name}`, picture: await loadImage(s.file) }); fs.unlinkSync(list); if (row.length) rows.push(row); }
  if (rows.length) { const file = path.join(out, args.film ? 'film.png' : 'sheet.png'); const s = sheetOf(rows, { tall: rows.length > 2 || rows[0].length > 4 ? 300 : 420 }); await savePng(s, file); console.log(`${path.relative(process.cwd(), file)} (${s.width}x${s.height})`); }
  if (!args.big) fs.rmSync(path.join(out, 'one'), { recursive: true, force: true }); else console.log(`single pictures: ${path.relative(process.cwd(), path.join(out, 'one'))}/`);
  process.exit(codes.some(Boolean) ? 1 : 0);
}
const at = places[0], game = await loadGame(id), views = args._.slice(1).length ? args._.slice(1) : Object.keys(game.views ?? {});
if (!views.length) { console.error('The game names no views. Add views: { start: { seconds: 3, bot: "able" } } to game.js.'); process.exit(1); }
const { env, app } = await openGame(id, PLACES[at]), list = [];
takeUp(env, app, PLACES[at].device);
const keep = async (label) => { const file = path.join(out, 'one', `${at}-${label}.png`); await savePng(await env.picture(), file); list.push({ name: label, file }); };
for (const v of views) {
  await app.openView(v);
  const from = env.time;
  env.time = 100000; app.held = !args.film;                  // hold the world still while the picture settles
  env.run(app, 3);
  if (args.film) { const n = 8, wait = Math.max(1, Math.round((+args.film * 60) / n)); for (let i = 0; i < n; i++) { await keep(`${v}-${i}`); env.run(app, wait); } } else await keep(v);
  env.time = Math.max(from, env.time); app.held = false;
  if (app.errors.length) { console.error(`${at} ${v}: ${app.errors[0].stack}`); process.exitCode = 1; app.errors.length = 0; }
}
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `.${at}.json`), JSON.stringify(list));
process.exit(process.exitCode ?? 0);
