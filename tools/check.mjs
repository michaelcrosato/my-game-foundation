// Opens a game the way players will, on every device and screen, and says what is wrong in plain words.
//   node tools/check.mjs <game> [--at tv,laptop,phone-up,phone-side] [--quick]
// FAIL has to be fixed. LOOK is worth a look: it may be meant. It can't judge fun, beauty or feel: people do that.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openGame, PLACES, loadGame, gameDir, takeUp } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { playOut, Match, Robot, badNumber } from '../base/match.js';
import { Intent } from '../base/input/seat.js';
import { readActions, faultsInActions } from '../base/input/actions.js';
import { isButton } from '../base/input/touch.js';
import { readSheet, sheetFaults } from './lib/gamesheet.mjs';

const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/check.mjs <game> [--at tv,phone-up] [--quick]'); process.exit(1); }
const found = [], tell = (kind, text) => { if (!found.some((f) => f.text === text)) found.push({ kind, text }); };
const fail = (t) => tell('FAIL', t), look = (t) => tell('LOOK', t);
const game = await loadGame(id), dir = gameDir(id);
const say = (o) => { console.log(o); };

if (args.child) { await onePlace(String(args.at)); fs.writeSync(1, `\n@@${JSON.stringify(found)}\n`); process.exit(0); }

// ---- without a picture ----
for (const f of faultsInActions(readActions(game.actions))) fail(`Controls: ${f}`);
for (const f of sheetFaults(readSheet(dir), dir)) tell(f.kind, f.text);
for (const file of fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /rules[^/]*\.js$/.test(f))) {
  const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
  for (const [bad, why] of [[/Math\.random/, 'Math.random(): use rng, or two plays with one seed differ'], [/Date\.now|performance\.now/, "the real clock: use t and dt"], [/\bdocument\b|\bwindow\b|\bnavigator\b/, 'the page: rules must run without one'], [/three\b['"/]/, 'three.js: rules hold plain numbers, the show draws them']]) if (bad.test(code)) fail(`${file} uses ${why}.`);
}
const bots = game.bots ?? {}, lasts = Math.min(+(game.lasts ?? 180), args.quick ? 60 : 600), most = game.seats?.most ?? 1;
if (!bots.able) fail('There is no bots.able. A game needs a robot that can play it, or nobody knows it can be finished.');
else {
  const a = playOut(game, { seed: 'check', bot: 'able', seconds: Math.min(lasts, 60) }), b = playOut(game, { seed: 'check', bot: 'able', seconds: Math.min(lasts, 60) });
  if (a.match.hash() !== b.match.hash()) fail('Two plays with the same seed and the same robot end differently. Something in the rules is not seeded.');
  try {
    const m = new Match(game, { seed: 'save' }), r = new Robot(game, bots.able, 0, 1);
    for (let i = 0; i < 300 && !m.result; i++) m.step([r.intent(m)]);
    const back = Match.load(game, m.save());
    for (let i = 0; i < 60; i++) { m.step([new Intent()]); back.step([new Intent()]); }
    if (m.hash() !== back.hash()) look('A play saved in the middle goes on differently. The world holds something that is not plain data (a class, a Map, an outside variable).');
  } catch (e) { look(`A play can't be saved in the middle: ${e.message}`); }
  const run = (bot, n = args.quick ? 3 : 8) => Array.from({ length: n }, (_, i) => playOut(game, { seed: `c${i}`, bot, seconds: lasts }));
  const t0 = Date.now(), table = {};
  for (const name of Object.keys(bots)) table[name] = run(name);
  const steps = Object.values(table).flat().reduce((s, r) => s + r.match.tick, 0), ms = (Date.now() - t0) / steps;
  if (ms > 3) look(`One step of the rules takes ${ms.toFixed(1)} ms here. A phone has about 8 ms for everything.`);
  const won = (n) => table[n]?.filter((r) => r.match.result?.won).length ?? 0, over = (n) => table[n]?.filter((r) => r.over).length ?? 0, of = table.able.length;
  for (const [n, rs] of Object.entries(table)) { const b2 = rs.find((r) => r.bad); if (b2) fail(`With the ${n} robot a number breaks (NaN or endless) at ${b2.bad}.`); }
  if (!over('able')) fail(`The able robot never reached an end in ${lasts} s. Can the game be finished? (game.lasts sets how long a play may take.)`);
  if (table.able.some((r) => 'won' in (r.match.result ?? {})) && !won('able')) fail('The able robot never wins. Either the game is too hard or the robot is too weak: find out which.');
  if (bots.idle) { if (won('idle')) fail(`Doing nothing wins ${won('idle')} of ${of} plays.`); } else look('No bots.idle: nobody checked that doing nothing loses.');
  if (!bots.clumsy) look('No bots.clumsy (late, imprecise). The able robot shows it can be done, not that a person can.');
  if (!bots.without) look("No bots.without: a robot that plays well but ignores the game's main idea. If it does as well as the able one, the idea doesn't matter yet.");
  else {
    const score = (n) => { const v = table[n].map((r) => (game.score ? game.score(r.match.result ?? {}, r) : r.match.result?.score ?? (r.match.result?.won ? 1 : 0))); return v.reduce((s, x) => s + x, 0) / v.length; };
    const a1 = score('able'), w1 = score('without');
    if (!(a1 > w1)) fail(`A robot that ignores the main idea does as well as one that uses it (${w1.toFixed(2)} against ${a1.toFixed(2)}).`);
  }
  say(`robots: ${Object.keys(table).map((n) => `${n} ${won(n)}/${of} won, ${over(n)}/${of} ended`).join('; ')}; ${ms.toFixed(2)} ms a step`);
  if (most > 1) { const r = playOut(game, { seed: 's', seats: most, bot: 'able', seconds: Math.min(lasts, 60) }); if (r.bad) fail(`With ${most} players a number breaks at ${r.bad}.`); }
}
if (!Object.keys(game.views ?? {}).length) fail('The game names no views, so nobody can look at it. Name the title, the start, the busiest moment, the end.');
if (!Object.keys(game.clips ?? {}).length) look('No clips: the title has no demo loop and there is nothing to film.');

// ---- with a picture, each place in a process of its own ----
const places = String(args.at ?? 'tv,laptop,phone-up,phone-side').split(',');
await Promise.all(places.map((at) => new Promise((ok) => {
  const p = spawn(process.execPath, [fileURLToPath(import.meta.url), id, '--at', at, '--child', ...(args.quick ? ['--quick'] : [])], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
  p.on('exit', (code) => {
    const m = out.match(/\n@@(.*)\n/);
    if (m) for (const f of JSON.parse(m[1])) tell(f.kind, f.text);
    else fail(`${at}: it crashed (${code}). ${err.split('\n').filter((l) => /Error|at .*games/.test(l)).slice(0, 4).join(' | ')}`);
    ok();
  });
})));
found.sort((a, b) => a.kind.localeCompare(b.kind));
for (const f of found) say(`${f.kind}  ${f.text}`);
const bad = found.filter((f) => f.kind === 'FAIL').length;
say(bad ? `\n${bad} to fix, ${found.length - bad} to look at.` : `\nNothing broken${found.length ? `, ${found.length} to look at` : ''}. Now look at it (tools/shot.mjs) and play it: this can't tell you if it is good.`);
process.exit(bad ? 1 : 0);

async function onePlace(at) {
  const place = PLACES[at], phone = place.device === 'touch', { env, app } = await openGame(id, place);
  const pane = app.pane; pane.log = [];
  const errors = (where) => { if (app.errors.length) { fail(`${at}, ${where}: ${app.errors[0].stack?.split('\n').slice(0, 3).map((l) => l.trim().replace(/file:\/\/\S*\/(games|base)/, '$1')).join(' ')}`); app.errors.length = 0; } };
  takeUp(env, app, place.device); errors('opening');
  // 1. every view and screen: words and things to press
  const screens = ['title', 'play', 'pause', 'settings', 'controls', 'over', ...((game.seats?.most ?? 1) > 1 ? ['lobby'] : [])];
  const seen = async (where) => {
    env.run(app, 2); errors(where);
    const least = phone ? 12 : at === 'tv' ? 22 : 13, W = app.w, H = app.h, words = pane.log.filter((t) => t.alpha > 0.3 && t.full.trim());
    for (const t of words) {
      const q = `"${t.full.length > 40 ? t.full.slice(0, 40) + '…' : t.full}"`;
      if (t.straight && (t.x < -1 || t.y < -2 || t.x + t.w > W + 1 || t.y + t.h > H + 2)) fail(`${at}, ${where}: ${q} runs off the screen.`);
      if (t.cut) fail(`${at}, ${where}: ${q} doesn't fit and loses its end.`);
      if (t.size < least) look(`${at}, ${where}: ${q} is ${t.size.toFixed(0)} px tall. ${at === 'tv' ? 'Across a room that is too small' : 'That is hard to read'}: at least ${least}.`);
    }
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
      const a = words[i], b = words[j]; if (a.full === b.full || !a.straight || !b.straight) continue;
      const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (w > 3 && h > 0.35 * Math.min(a.h, b.h)) fail(`${at}, ${where}: "${a.full.slice(0, 30)}" and "${b.full.slice(0, 30)}" are written over each other.`);
    }
    const items = app.screen === 'play' ? [] : app.ui.items.filter((i) => i.y + i.h > 0 && i.y < H);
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
  for (const v of Object.keys(game.views ?? {})) { try { await app.openView(v); } catch (e) { fail(`${at}, view ${v}: ${e.message}`); continue; } app.held = true; await seen(`view ${v}`); app.held = false; }
  const shown = await env.picture(), px = shown.getContext('2d').getImageData(0, 0, shown.width, shown.height).data; let lo = 255, hi = 0;
  for (let i = 0; i < px.length; i += 4 * 97) { const l = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; lo = Math.min(lo, l); hi = Math.max(hi, l); }
  if (hi - lo < 12) fail(`${at}: the picture is one flat colour. Nothing is being drawn, or there is no light.`);
  for (const s of screens) {
    if (s === 'play') continue;
    if (s === 'title') app.quit(); else if (s === 'lobby') app.lobby(); else { if (!app.match) app.play({ seed: 1 }); app.go(s, s === 'over' ? app.match.result ?? { won: true, score: 1200, seconds: 95 } : { from: 'pause' }); }
    await seen(`the ${s} screen`);
    if (s !== 'title' && s !== 'lobby') { for (let i = 0; i < app.ui.items.length + 2; i++) { app.ui.focus = app.ui.items[Math.min(i, app.ui.items.length - 1)]?.id ?? null; env.run(app, 1); errors(`the ${s} screen`); } }
    if (!app.ui.items.length && s !== 'over') fail(`${at}: the ${s} screen has nothing to choose. Use ui.begin() and ui.item(), so every device can work it.`);
  }
  if (app.devices.shared) app.devices.share(false);
  // 2. from the title to play and back with this device only
  app.quit(); env.run(app, 2);
  const press = (keys, pad, item) => {
    if (place.device === 'pad') { env.pad(0).set(pad); env.run(app); env.pad(0).set(pad, 0); }
    else if (place.device === 'keys') { env.key(keys); env.run(app); env.key(keys, false); }
    else { const i = item && app.ui.items.find((x) => x.id === item || !item); if (i) { env.finger.down(1, i.x + i.w / 2, i.y + i.h / 2); env.run(app); env.finger.up(1); } }
    env.run(app, 2);
  };
  const first = app.ui.focus;
  for (let i = 0; i < 6 && app.screen !== 'play'; i++) press('Enter', 0, app.ui.focus);
  if (app.screen !== 'play') fail(`${at}: picking "${first}" on the title, and what comes first after it, never starts a play.`);
  else {
    // 3. every action, pressed on the real device, arrives in the rules
    const got = new Set(), step = game.step;
    game.step = (w, c) => { for (const a of Object.keys(app.actions)) { const s = c.seats[0]; if (s && (s.pressed(a) || s.stick(a).len > 0.3 || Math.abs(s.look(a).x) > 0.001 || s.aim(a) || (s.point(a) && app.actions[a].kind === 'point'))) got.add(a); } return step.call(game, w, c); };
    const seat = app.devices.seats[0];
    for (const a of Object.values(app.actions)) {
      if (app.screen !== 'play') { app.play({ seed: 2 }); env.run(app, 2); }
      if (place.device === 'pad') { const p = env.pad(0); if (a.kind === 'button') { const n = +a.pad[0]?.slice(3); if (!Number.isNaN(n)) { p.set(n); env.run(app, 3); p.set(n, 0); } } else if (a.pad) { p.stick(a.pad === 'left' ? 'L' : 'R', 0.9, 0); env.run(app, 3); p.stick(a.pad === 'left' ? 'L' : 'R', 0, 0); } }
      else if (place.device === 'keys') {
        const k = a.kind === 'button' ? a.keys[0] : a.dirs.right[0];
        if (k?.startsWith('Mouse')) { env.mouse.down(+k.slice(5)); env.run(app, 3); env.mouse.up(+k.slice(5)); if (!got.has(a.name)) { env.mouse.down(+k.slice(5)); env.run(app, 3); env.mouse.up(+k.slice(5)); } }
        else if (k?.startsWith('Wheel')) env.mouse.wheel(k === 'WheelUp' ? -1 : 1);
        else if (k) { env.key(k); env.run(app, 3); env.key(k, false); }
        if (a.mouse) { env.mouse.move(300, 300); env.mouse.move(500, 380); env.run(app, 2); env.mouse.move(640, 330); }
      } else if (isButton(a.touch)) { seat.offer(a.name, a.say); env.run(app, 1); const b = app.devices.touch.layout.buttons.find((x) => x.name === a.name); if (b && !b.lost) { env.finger.down(2, b.x, b.y); env.run(app, 3); env.finger.up(2); } seat.offer(a.name, null); }
      else if (a.touch?.tap) { env.finger.down(2, app.w * 0.6, app.h * 0.3); env.run(app, 1); env.finger.up(2); }
      else if (a.touch?.swipe) { const w = a.touch.swipe, x = app.w * 0.7, y = app.h * 0.3, q = { left: [-90, 0], right: [90, 0], up: [0, -90], down: [0, 90], any: [90, 0] }[w]; env.finger.down(2, x, y); env.run(app, 1); env.finger.move(2, x + q[0], y + q[1]); env.run(app, 1); env.finger.up(2); }
      else if (a.touch === 'stick') { const right = a.kind === 'aim' || a.touchSide === 'right', x = app.w * (right ? 0.8 : 0.2), y = app.h * 0.8; env.finger.down(2, x, y); env.finger.move(2, x + 50, y); env.run(app, 3); env.finger.up(2); }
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
  if (at === 'tv' && game.clips) { app.quit(); for (const c of Object.keys(game.clips)) { app.startDemo(c, () => {}); env.run(app, args.quick ? 60 : Math.ceil(Math.min(game.clips[c].seconds ?? 8, 20) * 60) + 2); errors(`clip ${c}`); } if (app.match && badNumber(app.match.world)) fail(`A clip breaks a number at ${badNumber(app.match.world)}.`); }
  if (app.plain.size) { const own = [...app.plain].filter((s) => s !== 'cannot'); if (own.length) look(`Still the base's grey stand-ins: ${own.join(', ')}. The game isn't finished until it draws its own.`); }
  if (!pane.font) look("pane.font isn't set: the words are in the browser's own typeface.");
  if (app.sound.missing.size) look(`Things happen in silence: ${[...app.sound.missing].join(', ')}. Define a sound, or set heard: { ${[...app.sound.missing][0]}: null } if silence is meant.`);
}
