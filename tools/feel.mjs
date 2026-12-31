// What a press does, in numbers: how soon the game answers, how the answer grows, overshoots and stops, and what gets no answer.
//   node tools/feel.mjs <game> [action ...] [--no-pictures] [--seeds 3] [--each 4] [--bot able] [--set speed=5] [--with option=value]
// A robot plays to a dozen ordinary moments. From each, two copies of the same world go on with the same dice: in one the
// action is pressed (a tap, a quarter second, a whole second; a stick is also pushed half way and thrown over), in the other
// it isn't. The difference is what the press did. The numbers are the game's own, by their path in the world.
// LOOK is worth a look: it may be meant. It can't tell you that something is fun. out/<game>/feel.png has the curves.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { openGame, loadGame, gameDir, ROOT } from './lib/open.mjs';
import { savePng } from './lib/stand-in.mjs';
import { readArgs } from './lib/args.mjs';
import { playAs } from './lib/eyes.mjs';
import { momentsOf, handsFor, pressAt, readAction, nameOf, farOf, lockOf, turnOf, mid, LONG, SHORT, TAP } from './lib/feel.mjs';
import { readActions } from '../base/input/actions.js';
import { Intent } from '../base/input/seat.js';
import { Match, plainNumbers, playerOf } from '../base/match.js';
import { tapeNews, wordsIn } from './lib/tapes.mjs';

// Where a LOOK begins. All of them are soft: common practice where there is one, else what the six games here do.
const SEEN = 4;            // frames from press to picture. People feel that they did it themselves up to about 0.1 s (Card, Moran and Newell's 0.1 s). The controller, the browser and the screen take two or three frames of those six
const STEER = 0.35;        // seconds until a stick has nearly all it asks for. A quick reaction is about 0.25 s: slower than that and the hand corrects before it has seen the answer, and weaves
const SLIDE = 0.8;         // seconds from letting go of a stick to rest. Past this people let go early and learn to stop, as on ice
const LOCK = 0.5;          // seconds until a second tap works. People tap five or six times a second when they mean it, so half a second eats two or three presses
const PIXEL = 18, SPOT = 0.0005;     // a change you'd see: 7% of the light in a colour, on half a thousandth of the picture, which is half a degree across on a laptop
const WHIP = 100;          // degrees a second the view may turn by itself for a quarter second. The eye can follow a thing up to about there. Past it the picture is a smear

const args = readArgs(), [id, ...only] = args._, FRAMES = 8, BEFORE = 2;
if (!id) { console.log('node tools/feel.mjs <game> [action ...] [--no-pictures] [--seeds 3] [--each 4] [--bot able] [--set speed=5] [--with option=value]'); process.exit(1); }
const game = await loadGame(id), out = path.join(ROOT, 'out', path.basename(gameDir(id))), actions = readActions(game.actions), flat = game.stage !== 'three';
const place = flat ? { w: 1280, h: 720, dpr: 0.5 } : { w: 480, h: 270, dpr: 0.5 };
if (args.child) { await drawAll(args.child); process.exit(0); }

for (const a of only) if (!actions[a]) { console.error(`No action called "${a}". There are: ${Object.keys(actions).join(', ')}`); process.exit(1); }
const bot = args.bot ?? (playerOf(game) ?? Object.keys(game.bots ?? {})[0] ?? 'masher'), options = {}, numbers = plainNumbers(game.numbers);
for (const [k, v] of (args.set ? String(args.set).split(',').map((p) => p.split('=')) : [])) { if (!(k in numbers)) { console.error(`No number called "${k}". There are: ${Object.keys(numbers).join(', ')}`); process.exit(1); } numbers[k] = +v; }
for (const [k, v] of (args.with ? String(args.with).split(',').map((p) => p.split('=')) : [])) options[k] = v === 'true' ? true : v === 'false' ? false : Number.isNaN(+v) ? v : +v;
const points = Object.values(actions).some((a) => ['point', 'aim'].includes(a.kind));
// a mouse points at a place in the picture, and only the show knows what is there
const opened = points && flat ? await openGame(id, place) : null; if (opened) { opened.app.play({ seed: 1 }); opened.env.run(opened.app, 2); }
const { moments, range } = momentsOf(game, { bot, options, numbers, seeds: +(args.seeds ?? 3), each: +(args.each ?? 4) });
for (const l of await tapeNews(game, gameDir(id), wordsIn(bot))) console.log(l);
if (!moments.length) { console.error(`The ${bot} robot's plays are over too soon to press anything in them.`); process.exit(1); }

const num = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : +v.toPrecision(2)).toString(), sec = (s) => `${s.toFixed(2)} s`, frames = (n) => (n <= 1 ? 'the same frame' : `${n} frames`);
const looks = [], rare = [], look = (t) => looks.push(t), reads = [];
for (const act of Object.values(actions).filter((a) => !only.length || only.includes(a.name))) {
  const press = (ways) => moments.map((m, i) => pressAt(game, m, act, ways[i % ways.length], { bot, numbers, project: opened?.app.devices.seats[0].project ?? null })), hands = handsFor(act);
  let read = readAction(press(hands.ways), act, range);
  if (act.kind === 'stick' && !read.works.some(Boolean)) { const round = (t) => (t < LONG ? [Math.cos(t * 9), Math.sin(t * 9)] : null), again = readAction(press([{ name: 'round', long: round, tap: (t) => (t < TAP ? [1, 0] : null) }]), act, range); if (again.works.some(Boolean)) { read = again; read.round = true; } }
  reads.push(read);
}
const pictures = args['no-pictures'] ? null : await lookAt(reads);
console.log(`${game.title}: ${moments.length} moments of the ${bot} robot's play, ${Math.min(...moments.map((m) => m.t)).toFixed(0)} to ${Math.max(...moments.map((m) => m.t)).toFixed(0)} s in. Frames are 60 a second.`);
for (const r of reads) tellAction(r);
tellAll();
if (pictures?.camera) tellCamera(pictures.camera);
await savePng(sheet(reads.filter((r) => r.main.length).slice(0, 8)), path.join(out, 'feel.png'));
console.log(''); for (const l of looks) console.log(`LOOK  ${l}`);
console.log(`${looks.length ? '\n' : ''}${path.relative(process.cwd(), path.join(out, 'feel.png'))} has the curves. This is what the rules and the first frames do. Press it yourself (tools/sit.mjs) for the rest.`);
process.exit(0);

// ---- words ----
function shapeWords(g) {
  const s = g.shapes, m = (k) => mid(s.map((x) => (x[k] === null ? 99 : x[k]))), size = num(mid(s.map((x) => Math.abs(x.goal)))), part = g.ratio >= 0.995 ? 'all of its usual range or more' : `${Math.max(1, Math.round(g.ratio * 100))}% of its usual range`;
  const home = s.filter((x) => x.home).length > s.length / 2, rest = m('rest'), quick = m('most') < 0.04, swing = mid(s.filter((x) => x.home).map((x) => x.back)) ?? 0;
  const go = g.kind === 'grows' ? `grows as long as it's held, to ${size} in a second` : g.kind === 'kick' ? `is kicked by ${size} and goes back by itself` : quick ? `goes straight to ${size}` : `half way to ${size} in ${sec(m('half'))}, nearly there in ${sec(m('most'))}`;
  const past = g.kind === 'level' && m('past') > 0.05 ? `, after overshooting by ${Math.round(m('past') * 100)}%` : '';
  const end = rest > 90 ? 'still going 2 s after letting go' : rest <= 0.034 ? (home ? 'gone the moment you let go' : 'stays there') : `${home ? 'gone' : 'at rest'} ${sec(rest)} after letting go${home && swing > 0.15 ? `, and swings ${Math.round(swing * 100)}% past` : ''}`;
  return `${go}${past}; ${end} (${part})`;
}
function tellAction(r) {
  const { act, works, said, numbers, counts, dt } = r, n = works.filter(Boolean).length, of = works.length, line = (k, t) => console.log(`  ${k.padEnd(14)} ${t}`), pic = pictures?.[act.name];
  r.main = numbers.filter((g, i) => g.share >= 0.5 && g.n >= n * 0.4 && (g.score > 0.1 || (i < 2 && g.score > 0.02))).slice(0, 4); for (const g of r.main) g.act = act;
  const only = said.filter((s, m) => s.length && !works[m]).map((s) => s[0]), often = {}; for (const s of said) for (const k of new Set(s.map((e) => e[1]))) (often[k] ??= []).push(s.find((e) => e[1] === k)[0]);
  const names = Object.keys(often).filter((k) => often[k].length >= Math.max(1, (n + only.length) * 0.4)).slice(0, 3), silent = of - n - only.length, offered = act.touch?.offered;
  console.log(`\n${act.name} (${act.say})${r.round ? ', turned round and round' : ''}`);
  if (!n && !only.length) { line('answers', `at none of ${of} moments: nothing in the world changes, nothing is said`); if (!offered) look(`"${act.name}" did nothing at any of ${of} ordinary moments.${act.kind === 'point' && !opened ? ' It points at a place in the picture, which only the show knows, so try it by hand.' : ' If it needs a special moment, say so on the screen when that comes.'}`); return; }
  const first = mid(r.runs.map((_, m) => (works[m] ? Math.min(...[...numbers, ...counts].map((g) => g.at[m]?.first ?? 99)) : null))) ?? 0, voice = names.length ? mid(often[names[0]]) : 0;
  line('answers', `at ${n} of ${of} moments${only.length ? `; at ${only.length} more it only says ${[...new Set(only.map((s) => s[1]))].join(', ')}` : ''}${silent ? `; at ${silent} nothing at all` : ''}`);
  line('how soon', [`in the world ${first < 1 ? 'the same step' : `after ${first + 1} steps`}`, pic && (pic.seen === null ? `on the screen not within ${FRAMES} frames` : `on the screen in ${frames(pic.seen)}`), pic?.sound ? `a sound (${pic.sound[1]}) in ${frames(pic.sound[0])}` : names.length ? `says ${names.join(', ')}${voice > 1 ? ` after ${sec(voice * dt)}` : ''}` : act.kind === 'button' ? 'no event and no sound' : null].filter(Boolean).join('; '));
  for (const g of r.main) line(nameOf(g), shapeWords(g));
  const flips = counts.filter((g) => g.score > 0.15 && g.n >= n * 0.4).slice(0, 4); if (flips.length) line(r.main.length ? 'also switches' : 'switches', flips.map(nameOf).join(', '));
  // more for longer, more for further
  const far = r.main.map((g) => ({ g, tap: farOf(r, g, 'tap'), short: farOf(r, g, 'short'), long: farOf(r, g, 'long'), half: farOf(r, g, 'half') })).filter((x) => x.long);
  const grown = (x) => (x.tap > x.long * 0.05 ? x.long / x.tap : 0);      // from next to nothing, anything is a hundred times more
  const longer = far.filter((x) => x.tap && x.short).sort((a, b) => grown(b) - grown(a))[0], further = far.find((x) => x.half !== null && x.half < x.long * 0.9) ?? far.find((x) => x.half !== null);
  r.more = longer ? longer.long / longer.tap : 1; r.further = further && act.kind !== 'button' ? further.long / further.half : 1;
  if (longer) line('held longer', r.more > 1.25 ? `gives more: ${nameOf(longer.g)} goes ${num(longer.tap)}, ${num(longer.short)}, ${num(longer.long)} for a tap, a quarter and a whole second` : 'gives no more than a tap');
  if (further) line(act.kind === 'button' ? 'trigger' : 'pushed half', `${nameOf(further.g)} goes ${Math.round((further.half / further.long) * 100)}% as far${act.kind === 'button' ? ' pulled seven tenths' : ''}`);
  const main = r.main.find((g) => g.kind === 'level' && mid(g.shapes.map((x) => x.most)) > 0.034) ?? r.main[0];
  if (['stick', 'aim'].includes(act.kind) && main?.kind === 'level' && !r.round) { const t = turnOf(r, main); if (t?.over) line('thrown over', `${nameOf(main)} is through the middle in ${sec(t.through ?? t.over)} and all the way over in ${sec(t.over)}`); }
  if (act.kind === 'button') { const lock = r.lock = lockOf(r); if (lock !== null) { line('again', lock === Infinity ? 'a second tap in the next 1.5 s does nothing' : `a second tap works ${sec(lock)} after the first`); if (lock > LOCK) look(`"${act.name}": ${lock === Infinity ? 'for 1.5 s and more' : `for ${sec(lock)}`} after one tap the next is swallowed. If it has to wait, show it, or keep the press and do it when it can.`); } }
  // ---- outside what usually feels good ----
  if (n < of / 2 && !offered) rare.push(`"${act.name}" (${n}${silent ? `, and nothing said at ${silent}` : ''})`);
  if (pic && (pic.seen === null || pic.seen > SEEN)) look(pic.seen === null ? `"${act.name}": nothing you'd notice changes on the screen within ${FRAMES} frames, at ${pic.all.filter((x) => x.seen === null).length} of the ${pic.all.length} moments drawn.` : `"${act.name}": the first change on the screen comes after ${pic.seen} frames. Let something move at once: a lean, a stretch, a puff.`);
  if (act.kind === 'button' && !names.length && (pictures ? !pic?.sound : true)) look(`"${act.name}" answers without a sound or an event.`);
  if (['stick', 'aim'].includes(act.kind) && main) { const most = mid(main.shapes.map((x) => x.most)), rest = mid(main.shapes.map((x) => x.rest ?? 99)); if (main.kind === 'level' && most > STEER) look(`"${act.name}" takes ${sec(most)} to bring ${nameOf(main)} to where it's asked. Heavy, or late?`); if (main.kind === 'level' && rest > SLIDE) look(`"${act.name}": ${nameOf(main)} goes on moving for ${rest > 90 ? 'more than 2 s' : sec(rest)} after letting go.`); }
}
function tellAll() {
  if (rare.length) look(`At fewer than half of ${moments.length} ordinary moments did anything come of ${rare.join(', ')}. A press that can't work should at least say so.`);
  const some = reads.filter((r) => r.main.length); if (!some.length) return;
  if (!only.length && !some.some((r) => r.more > 1.25 || r.further > 1.15)) look('No action gives more for a longer hold or a further push. The main move should.');
}
function tellCamera(c) {
  const parts = [`turns ${c.turn.toFixed(0)}° a second at its fastest over a quarter second${c.own ? ' (the player turns it)' : ''}${c.cuts ? `, and cuts ${c.cuts} times` : ''}`, c.out === null ? null : c.out ? `loses the player ${c.out} of ${c.of} times it was looked at` : 'never loses the player']; console.log(`\nthe camera, in ${c.seconds} s of the robot's play\n  ${parts.filter(Boolean).join('; ')}`);
  if (c.turn > WHIP && !c.own) look(`The camera swings at ${c.turn.toFixed(0)}° a second, ${c.at.toFixed(1)} s into seed ${c.seed}. Past about ${WHIP} nobody can follow it.`);
  if (c.out > c.of * 0.02) look(`The player's thing is out of the picture ${Math.round((c.out / c.of) * 100)}% of the time, first ${c.lost.toFixed(1)} s into a play.`);
}

// ---- pictures: the same two copies, drawn by two pages with the same history, compared frame by frame ----
async function lookAt(all) {
  const dir = fs.mkdtempSync(path.join(out, '.feel-').replace(/^(.*)\/[^/]*$/, (whole, d) => { fs.mkdirSync(d, { recursive: true }); return whole; })), cases = [], each = flat ? 3 : 2;
  for (const r of all) { const good = r.runs.map((_, m) => m).filter((m) => (r.works.some(Boolean) ? r.works[m] : r.said[m].length)); for (let i = 0; i < Math.min(each, good.length); i++) { const run = r.runs[good[Math.floor(((i + 0.5) / each) * good.length)]]; cases.push({ name: r.act.name, kind: r.act.kind, saved: run.moment.saved, seed: run.moment.seed, lead: run.lead, still: run.still.slice(0, run.lead + FRAMES), press: run.scripts.long.slice(0, run.lead + FRAMES) }); } }
  fs.writeFileSync(path.join(dir, 'cases.json'), JSON.stringify({ bot, options, numbers, cases }));
  const done = await Promise.all(['still', 'press'].map((who) => new Promise((ok) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), id, '--child', who, '--dir', dir], { stdio: ['ignore', 'ignore', 'pipe'] }); let err = '';
    p.stderr.on('data', (d) => { err += d; }); p.on('exit', (code, signal) => ok(code || signal ? err.split('\n').filter((l) => /Error|games/.test(l)).slice(0, 3).join(' ') || String(signal ?? code) : null));
  })));
  const bad = done.find(Boolean), result = {};
  if (bad) { look(`The show could not be drawn for this: ${bad}`); fs.rmSync(dir, { recursive: true }); return null; }
  const said = ['still', 'press'].map((who) => JSON.parse(fs.readFileSync(path.join(dir, `${who}.json`), 'utf8'))), by = {};
  cases.forEach((c, i) => {
    const [a, b] = ['still', 'press'].map((who) => fs.readFileSync(path.join(dir, `${who}-${i}.rgba`))), size = a.length / (BEFORE + FRAMES), part = [];
    for (let f = 0; f < BEFORE + FRAMES; f++) { let n = 0; for (let p = f * size; p < (f + 1) * size; p += 4) if (Math.abs(a[p] - b[p]) > PIXEL || Math.abs(a[p + 1] - b[p + 1]) > PIXEL || Math.abs(a[p + 2] - b[p + 2]) > PIXEL) n++; part.push(n / (size / 4)); }
    // what an earlier press left in the show may still differ a little. Only what comes on top of it is this one's doing
    const noise = Math.max(...part.slice(0, BEFORE)), at = part.slice(BEFORE).findIndex((v) => v > SPOT + noise * 1.3);
    // a sound answers when one starts that wouldn't have, or when any knob of the ones that run is turned by more than a twentieth
    const [q, h] = said.map((x) => x.heard[i]), started = h.played.find(([f, name]) => !q.played.some(([g, other]) => g === f && other === name)), turned = h.knobs.findIndex((l, f) => l.length !== q.knobs[f].length || l.some((v, k) => Math.abs(v - q.knobs[f][k]) > 0.05 * Math.max(Math.abs(v), Math.abs(q.knobs[f][k]), 0.002)));
    const sound = started && !(turned >= 0 && turned < started[0]) ? started : turned >= 0 ? [turned, 'one that runs on'] : null;
    (by[c.name] ??= []).push({ seen: at < 0 ? null : at + 1, noise, sound: sound ? [sound[0] + 1, sound[1]] : null, part });
  });
  for (const [name, l] of Object.entries(by)) { const seen = l.map((x) => x.seen ?? 99).sort((a, b) => a - b)[l.length >> 1], s = l.map((x) => x.sound).filter((x) => x && x[0] <= 6).sort((a, b) => a[0] - b[0]); result[name] = { seen: seen === 99 ? null : seen, sound: s.length > l.length / 2 ? s[s.length >> 1] : null, all: l }; if (process.env.FEEL_DEBUG) console.log(name, l.map((x) => `${x.seen} noise ${x.noise.toFixed(5)}: ${x.part.map((v) => (v * 1000).toFixed(2)).join(' ')}`)); }
  result.camera = said[0].camera; fs.rmSync(dir, { recursive: true });
  return result;
}
async function drawAll(who) {
  const { bot, options, numbers, cases } = JSON.parse(fs.readFileSync(path.join(args.dir, 'cases.json'), 'utf8')), { env, app } = await openGame(id, place), { stage, sound } = app, heard = [], real = { draw: stage.draw, split: stage.split };
  let eye = null, now = 0, log = null, camera = null;
  // drawing in 3D is slow here, so the frames nobody looks at only move the camera
  const blind = (on) => { if (flat) return; for (const k of ['draw', 'split']) stage[k] = on ? (a, cam) => { eye = cam ?? a[0].camera; stage.shape(eye); eye.updateMatrixWorld(); } : real[k]; };
  const play = sound.play.bind(sound); sound.play = (name, o) => { if (now >= 0 && sound.made.has(name)) log?.played.push([now, name]); return play(name, o); };
  sound.wake(); const knob = Object.getPrototypeOf(sound.ac.createGain().gain), was = Object.getOwnPropertyDescriptor(knob, 'value'); Object.defineProperty(knob, 'value', { get: was.get, set(v) { log?.knobs[now]?.push(+v.toPrecision(5)); was.set.call(this, v); } });
  const begin = (match, seats) => { let s = 7; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; app.demo = null; app.begin(match, seats); app.go('play'); app.enter(); app.show?.settle?.(app); };
  for (const [i, c] of cases.entries()) {
    const script = c[who]; let k = 0; log = { played: [], knobs: Array.from({ length: FRAMES }, () => []) }; now = -1;
    const from = (list) => { blind(true); k = 0; begin(Match.load(game, c.saved, numbers), list[0].map((_, seat) => ({ intent: () => new Intent(list[Math.min(k, list.length - 1)][seat]) }))); };
    from(script);
    const keep = [];
    for (k = 0; k < c.lead + FRAMES; k++) { now = k - c.lead; const shown = k >= c.lead - BEFORE; if (shown) blind(false); env.run(app, 1); if (shown) { const pic = await env.picture(); keep.push(Buffer.from(pic.getContext('2d').getImageData(0, 0, pic.width, pic.height).data)); } }
    if (app.errors.length) throw app.errors[0];
    fs.writeFileSync(path.join(args.dir, `${who}-${i}.rgba`), Buffer.concat(keep)); heard.push(log); log = null;
    // then this page plays the other page's half, and both rest a while, so that they come to the next one with the same past
    from(c[who === 'still' ? 'press' : 'still']); for (; k < c.lead + FRAMES; k++) env.run(app, 1); from(c.still); for (; k < 90; k++) env.run(app, 1);
  }
  if (who === 'still' && !flat && (app.show.hero || !Object.values(actions).some((a) => a.kind === 'look'))) camera = watchCamera();
  fs.writeFileSync(path.join(args.dir, `${who}.json`), JSON.stringify({ heard, camera }));

  /** Fifteen seconds of a robot's play from each of three seeds, seen only by the camera. A show that has hero() => ({ x, y, z }) is asked where the player's thing is. */
  function watchCamera() {
    const { THREE } = stage, was = new THREE.Quaternion(), is = new THREE.Quaternion(), v = new THREE.Vector3(), c = { turn: 0, at: 0, seed: 0, cuts: 0, out: app.show.hero ? 0 : null, of: 0, lost: 0, seconds: 45, own: Object.values(actions).some((a) => a.kind === 'look') };
    blind(true); log = null;
    for (const seed of [1, 2, 3]) {
      Object.assign(app.numbers, numbers); app.demo = null; const up = playAs(app, { bot, seed, options }), { match } = app, turns = [];      // in the player's own seat: to a robot in its own, some cameras do something else
      for (let i = 0; i < 900 && !match.result; i++) {
        env.run(app, 1); if (!eye) continue; eye.getWorldQuaternion(is); const by = i > 5 ? (was.angleTo(is) * 180) / Math.PI : 0; was.copy(is);
        if (by > 25) { c.cuts++; turns.length = 0; } else turns.push(by); if (turns.length > 15) turns.shift(); const fast = turns.length === 15 ? turns.reduce((s, x) => s + x, 0) * 4 : 0; if (fast > c.turn) Object.assign(c, { turn: fast, at: match.ctx.t, seed });
        const h = i > 30 && app.show.hero?.(app); if (h) { c.of++; v.set(h.x, h.y, h.z).project(eye); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) { if (!c.out) c.lost = match.ctx.t; c.out++; } }
      }
      up();
    }
    return c;
  }
}

// ---- the sheet ----
/** One row an action, one small chart a number: what a tap, a quarter and a whole second did to it, in the middle of all the moments. */
function sheet(rows) {
  const INK = '#191919', DIM = '#666666', LINE = '#dcdcdc', HAND = [['tap', TAP, '#84b9f3'], ['short', SHORT, '#338ced'], ['long', LONG, '#0e3d7e']], W = 330, H = 150, L = 46, T = 56, GAP = 26, SHOW = 2.2;
  const c = createCanvas(GAP + 4 * (W + GAP), 44 + Math.max(1, rows.length) * (H + T + 30)), x = c.getContext('2d'), text = (t, px, py, o = {}) => { x.fillStyle = o.color ?? INK; x.font = `${o.bold ? 'bold ' : ''}${o.size ?? 13}px sans-serif`; x.textAlign = o.align ?? 'left'; x.fillText(t, px, py, o.max); };
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); text(`${game.title}: what a press changes`, GAP, 28, { size: 17, bold: true });
  let kx = c.width - GAP - 420; for (const [k, s, color] of HAND) { x.fillStyle = color; x.fillRect(kx, 21, 22, 4); const words = { tap: 'a tap', short: 'a quarter second', long: 'a whole second' }[k]; text(words, kx + 28, 28, { color: DIM }); kx += 46 + words.length * 7; }
  rows.forEach((r, row) => {
    const top = 44 + row * (H + T + 30); text(`${r.act.name}`, GAP, top + 20, { bold: true, size: 15 });
    r.main.forEach((g, col) => {
      const left = GAP + col * (W + GAP) + L, y0 = top + T, w = W - L, n = Math.round(SHOW / r.dt);
      // every moment's curve is turned the same way up, so that left and right don't cancel, and the middle one is drawn at each step
      const sets = r.runs.map((_, m) => HAND.map(([k]) => r.curve(g, m, k))), signs = r.runs.map((_, m) => { const s = r.curve(g, m); if (!s) return 0; let p = 0; for (let i = 0; i < LONG / r.dt; i++) if (Math.abs(s[i]) > Math.abs(p)) p = s[i]; return Math.sign(p); });
      const curves = HAND.map((_, h) => Array.from({ length: n }, (_, i) => mid(sets.map((s, m) => (signs[m] && s[h] ? s[h][i] * signs[m] : null))) ?? 0)), hi = Math.max(1e-9, ...curves.flat()), lo = Math.min(0, ...curves.flat()), Y = (v) => y0 + H - ((v - lo) / (hi - lo)) * H, X = (t) => left + (t / SHOW) * w;
      text(nameOf(g), left, y0 - 14, { size: 13 });
      x.strokeStyle = LINE; x.lineWidth = 1; for (const t of [0, 0.5, 1, 1.5, 2]) { x.beginPath(); x.moveTo(X(t), y0); x.lineTo(X(t), y0 + H); x.stroke(); text(`${t}${t === 2 ? ' s' : ''}`, X(t), y0 + H + 26, { color: DIM, size: 11, align: 'center' }); }
      x.strokeStyle = '#8c8c8c'; x.beginPath(); x.moveTo(left, Y(0)); x.lineTo(left + w, Y(0)); x.stroke(); text(num(hi), left - 6, y0 + 9, { color: DIM, size: 11, align: 'right' }); text('0', left - 6, Y(0) + 4, { color: DIM, size: 11, align: 'right' }); if (lo < -0.05 * hi) text(num(lo), left - 6, y0 + H + 4, { color: DIM, size: 11, align: 'right' });
      HAND.forEach(([, s, color], h) => { x.fillStyle = color; x.fillRect(X(0), y0 + H + 4 + h * 3, X(s) - X(0), 2); });       // under the chart: how long each hand was down
      HAND.forEach(([, , color], h) => { x.strokeStyle = color; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(0), Y(0)); curves[h].forEach((v, i) => x.lineTo(X((i + 1) * r.dt), Y(v))); x.stroke(); });
    });
  });
  return c;
}
