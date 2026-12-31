// Sit down and play: opens a game in the stand-in page and keeps it open, so that you can press, look, and press again.
//   node tools/sit.mjs open <game | file.html> [--at laptop|tv|phone-up|phone-side] [--as name]
//   node tools/sit.mjs do <name> "tap Enter, wait 1, hold KeyD 1.5, tap Space" [--film 6]
//   node tools/sit.mjs keep <name> <word> [--back 1]     the running play, from its start, as games/<id>/tapes/<word>.json (--back 1: the one before)
//   node tools/sit.mjs end <name>
// What hands can do: wait 0.5 · tap Space · hold KeyW KeyD 1.5 · down KeyW / up KeyW · mouse 0.5 0.5 · look 200 -40 (pixels) · click 0.5 0.8
//   tap Pad0 · stick L 0 -1 1.5 (side, x, y, seconds) · finger 1 0.2 0.8 0.35 0.8 1 (id, from x y, to x y, seconds) · press/drag/lift for longer ones
//   2:tap Pad0, 2:stick L 1 0 0.5 are the second player's controller
//   games made here also know: view busy (a named view, then play on from it) · robot able 5 (a robot holds the controls for 5 seconds)
//   view tape:first 30 (a play that was kept, 30 seconds in; without a number where it ends: play on from there and keep a longer one)
// Keys by their code (KeyA, ArrowLeft, Space, Enter, Escape, Mouse0). Places are 0 to 1 across the screen. Every `do` answers with a picture to open.
// --film N gives N pictures spread over the whole of what you did, on one sheet: to see movement.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT, gameDir } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
const args = readArgs(), [what, who, words] = args._, me = fileURLToPath(import.meta.url), dir = path.join(ROOT, 'out', 'sit');
const usage = () => { console.log(fs.readFileSync(me, 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n')); process.exit(1); };
if (!what || !who) usage();
fs.mkdirSync(dir, { recursive: true });
const cardOf = (n) => path.join(dir, `${n}.json`);

if (what === 'serve') {                                    // the process that keeps the page open
  const { openPage, act } = await import('./lib/any-page.mjs'), { savePng } = await import('./lib/stand-in.mjs'), { sheetOf } = await import('./lib/sheet.mjs');
  // what the base has to say of a view (its "until" never came true, a robot without a seat) is for whoever asked for it, not only for the log
  const notes = [], { warn } = console; console.warn = (...a) => { warn(...a); if (/^View "/.test(a[0])) notes.push(String(a[0])); };
  const name = args.as, page = await openPage(who, { at: args.at, near: args.near ?? ROOT }), app = globalThis.__game?.app ?? null; let shots = 0, touched = process.hrtime()[0];
  const look = async () => { const file = path.join(dir, `${name}-${String(++shots).padStart(3, '0')}.png`); await savePng(await page.picture(), file); return file; };
  // every play from here on is taken down as it is played, so that keep can write it beside the game
  const { takeDown, followed, lineOf, endOf, wordsIn, WORD } = await import('./lib/tapes.mjs'), { apart } = await import('./lib/goeson.mjs'), { tapesOf } = await import('./lib/open.mjs'), { stampOf } = await import('./lib/stamp.mjs'), home = args.game ?? (app && fs.existsSync(path.join(ROOT, 'games', app.game.id, 'game.js')) ? path.join(ROOT, 'games', app.game.id) : null), deck = app?.begin ? takeDown(app, { at: args.at }) : null;
  if (deck && home) app.game.tapes = { ...app.game.tapes, ...tapesOf(home) };
  const keep = async (word, back) => {
    if (!deck) throw new Error('Only a game made on this base can keep a play.'); if (!WORD.test(word ?? '')) throw new Error('Give the play one word for a name: node tools/sit.mjs keep <name> <word>'); if (!home) throw new Error('I don\'t know which folder this game is from. Open it by its id: node tools/sit.mjs open <id>');
    const kept = deck.give(back), file = path.join(home, 'tapes', `${word}.json`), before = app.game.tapes[word], { match } = deck.plays.at(-1 - back); app.game.tapes[word] = kept;
    // a show that writes something of its own into the world makes another world of it, though it is the same play. Then the tape is held against the world that the rules make
    let odd = null; const again = followed(app.game, word, (m) => { odd = apart(m.world, match.world); }), only = !again.same && again.acts && odd; if (only) kept.hash = again.hash;
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `${JSON.stringify(kept, null, 1)}\n`); const how = only ? null : lineOf(again, true), old = await stampOf(home).catch(() => null) !== app.keeper.stamp;
    return `${path.relative(process.cwd(), file)}: ${kept.seconds.toFixed(1)} s, ${endOf(kept.end)}, ${kept.tape.length} letters${before ? `, in place of one of ${before.seconds.toFixed(1)} s` : ''}. ${how ? `BUT PLAYED BACK IT ISN'T THE SAME: ${how}` : `${only ? `Played back, the same things happen to its end, but it isn't the same world: ${odd}. Something but the rules writes into it, show.js perhaps.` : 'Played back, it comes to the very same world.'} In a view or clip: bot: 'tape:${word}'.`}${old ? '\nThe rules in the folder have changed since this page was opened, so it was played with older ones. Open the game again to play with the new.' : ''}`;
  };
  // a view that plays a tape from before the rules were changed: said once
  const told = new Set(), older = (words) => (deck ? wordsIn([...String(words).matchAll(/\bview\s+([^\s,;]+)/g)].map(([, v]) => app.game.views?.[v] ?? v)) : []).filter((w) => app.game.tapes?.[w] && app.game.tapes[w].rules !== app.ledger.stamp && !told.has(w)).map((w) => { told.add(w); return lineOf(followed(app.game, w), false); }).join('\n');
  const said = (file) => ({ picture: path.relative(process.cwd(), file), errors: page.errors.splice(0).slice(0, 5) });
  const server = http.createServer((q, a) => { let body = ''; q.on('data', (d) => { body += d; }); q.on('end', async () => {
    let out, o = {};
    try {
      o = JSON.parse(body || '{}'); touched = process.hrtime()[0];
      if (o.end) { a.end('{}'); process.exit(0); }
      if (o.keep !== undefined) out = { said: await keep(o.keep, o.back) };
      else if (o.film > 1) {
        const pics = [], run = page.run, gap = lengthOf(o.words) / (o.film - 1); let gone = 0, next = 0;
        page.run = async (s) => { while (s > 1e-6) { const d = Math.min(s, Math.max(1 / 60, next - gone)); await run.call(page, d); gone += d; s -= d; if (gone >= next - 1e-6 && pics.length < o.film) { pics.push({ name: `${gone.toFixed(2)} s`, picture: await page.picture() }); next += gap; } } };
        try { await act(page, o.words); } finally { page.run = run; }
        const file = path.join(dir, `${name}-${String(++shots).padStart(3, '0')}-film.png`); await savePng(sheetOf([pics]), file); out = said(file);
      } else { if (o.words) await act(page, o.words); out = said(await look()); }
    } catch (e) { out = { errors: [String(e.stack ?? e), ...page.errors.splice(0)] }; }
    if (o.words && !out.said) out.said = [older(o.words), ...new Set(notes)].filter(Boolean).join('\n'); notes.length = 0; a.end(JSON.stringify(out));
  }); });
  // the page's timers are ours, so node's own watch the clock: nobody played for 20 minutes, so it goes
  (await import('node:timers')).setInterval(() => { if (process.hrtime()[0] - touched > 1200) process.exit(0); }, 30000);
  server.listen(0, '127.0.0.1', async () => { fs.writeFileSync(cardOf(name), JSON.stringify({ port: server.address().port, pid: process.pid, file: who, at: args.at, ...said(await look()) })); });
} else if (what === 'open') {
  let file = path.resolve(who);
  if (!/\.html?$/.test(who)) { const b = spawnSync(process.execPath, [path.join(ROOT, 'tools/build.mjs'), who, '--no-try'], { encoding: 'utf8' }); if (b.status) { console.error(b.stdout + b.stderr); process.exit(1); } file = path.join(ROOT, 'out', `${path.basename(who)}.html`); }
  const at = args.at ?? 'laptop', name = args.as ?? `${path.basename(file).replace(/\.html?$/, '')}-${at}`; 
  if (fs.existsSync(cardOf(name))) { try { await fetch(`http://127.0.0.1:${JSON.parse(fs.readFileSync(cardOf(name), 'utf8')).port}`, { method: 'POST', body: '{"end":true}', signal: AbortSignal.timeout(3000) }); } catch { /* it had gone already */ } }   // the one before, under the same name
  fs.rmSync(cardOf(name), { force: true });
  const log = fs.openSync(path.join(dir, `${name}.log`), 'w');
  const p = spawn(process.execPath, [me, 'serve', file, '--at', at, '--as', name, '--near', args.near ?? ROOT, ...(/\.html?$/.test(who) ? [] : ['--game', gameDir(who)])], { detached: true, stdio: ['ignore', log, log] }); p.unref();
  let gone = null; p.on('exit', (c, s) => { gone = s ?? c; });
  for (let i = 0; i < 1200 && !fs.existsSync(cardOf(name)) && gone === null; i++) await new Promise((ok) => setTimeout(ok, 100));
  if (!fs.existsSync(cardOf(name))) { console.error(`It didn't open (${gone ?? 'too slow'}).\n${fs.readFileSync(path.join(dir, `${name}.log`), 'utf8').slice(-1500)}`); process.exit(1); }
  const c = JSON.parse(fs.readFileSync(cardOf(name), 'utf8')); console.log(`${name} is open. ${c.picture}${c.errors?.length ? `\nERRORS\n${c.errors.join('\n')}` : ''}`); process.exit(0);
} else if (['do', 'keep', 'end'].includes(what)) {
  if (!fs.existsSync(cardOf(who))) { console.error(`Nothing called "${who}" is open.`); process.exit(1); }
  const { port } = JSON.parse(fs.readFileSync(cardOf(who), 'utf8'));
  if (what === 'end') fs.rmSync(cardOf(who), { force: true });
  try { const r = await (await fetch(`http://127.0.0.1:${port}`, { method: 'POST', body: JSON.stringify(what === 'end' ? { end: true } : what === 'keep' ? { keep: words ?? '', back: +(args.back ?? 0) } : { words: words ?? '', film: +(args.film ?? 0) }) })).json(); if (r.said) console.log(r.said); if (r.picture) console.log(r.picture); if (r.errors?.length) { console.log(what === 'keep' ? r.errors[0].split('\n')[0] : `ERRORS\n${r.errors.join('\n')}`); if (what === 'keep') process.exit(1); } }
  catch (e) { if (what !== 'end') { console.error(`${who} has closed: ${e.message}. Its log: out/sit/${who}.log`); process.exit(1); } }
} else usage();

/** How many seconds a line of hands takes, near enough to space a film. */
function lengthOf(words) { let t = 0; for (const s of String(words).split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean)) { const [v, ...a] = s.split(/\s+/), num = a.filter((x) => /^[\d.]+$/.test(x)).map(Number); t += v === 'wait' ? num[0] ?? 0.5 : v === 'hold' ? (num.at(-1) ?? 0.5) + 0.02 : v === 'stick' ? (a[3] ? +a[3] : 0) : v === 'finger' ? (a.length > 5 || a.length === 4 ? num.at(-1) : 0.05) + 0.06 : v === 'robot' ? num[0] ?? 3 : v === 'view' ? 0.3 : v === 'look' ? 0.2 : v === 'tap' || v === 'click' ? 0.13 : 0.03; } return Math.max(t, 0.1); }
