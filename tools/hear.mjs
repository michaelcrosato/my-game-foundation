// Listens to a game for you: plays it with robots through a real sound engine, with no speakers, and says what ears would say.
//   node tools/hear.mjs <game>                               every sound by itself: a sheet of shapes and spectrograms, .wav files, words
//   node tools/hear.mjs <game> --mix [clip | view | seconds]  all of it together as a player hears it: a picture along its time, a .wav, words
//   --seconds 40   --bot clumsy   --quick (only the first play, not the views and the ending)   --numbers (what a mix is judged by)
// FAIL has to be fixed. LOOK is worth a look: it may be meant. It can tell that a sound is quiet, late, cut, lost or the same
// as another. It can't tell whether it's a nice sound, or the right one. Open the picture, and play a .wav to a person if there is one.
import path from 'node:path';
import fs from 'node:fs';
import { ROOT, loadGame, gameDir } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { playOut, playerOf } from '../base/match.js';
import { tapeNews, wordsIn } from './lib/tapes.mjs';
import { engine, listen, RATE, LEAD } from './lib/real-sound.mjs';
import * as ears from './lib/ears.mjs';
import { soundSheet, mixSheet, saveWav } from './lib/sound-sheet.mjs';
import { savePng } from './lib/stand-in.mjs';

const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/hear.mjs <game> [--mix [clip | view | seconds]] [--seconds 40] [--bot able] [--quick]'); process.exit(1); }
const { lib, why } = await engine();
if (!lib) { console.log(`Nobody can listen here: ${why}`); process.exit(0); }
const game = await loadGame(id), name = path.basename(gameDir(id)), out = path.join(ROOT, 'out', name), bot = args.bot ?? playerOf(game) ?? 'able';
const found = [], fail = (text) => found.push({ kind: 'FAIL', text }), look = (text) => found.push({ kind: 'LOOK', text }), flags = {}, mark = (n, word) => { (flags[n] ??= new Set()).add(word); };
const s1 = (v) => (Math.abs(v) < 9.95 ? v.toFixed(1) : String(Math.round(v))), secs = (v) => (v < 0.1 ? `${Math.round(v * 1000)} ms` : `${v.toFixed(v < 10 ? 2 : 0)} s`), hz = (f) => (f < 995 ? `${Math.round(f)} Hz` : `${(f / 1000).toFixed(1)} kHz`), show = (f) => path.relative(process.cwd(), f);
// These numbers were set on six games: each line it says was checked against the picture, and those that cried wolf were moved.
const LOST = -4;             // dB under what else is in its best band: from here down a sound can't be picked out
const SAME = 3.5;            // dB between two sounds. One knock moved up a semitone is 2.6 away and two semitones 6.9; a hiss an octave up is 4.2, a knock and a hiss 17
const apartBy = (a, b) => { const one = (p, q) => p.real.reduce((sum, x) => sum + Math.min(...q.real.map((y) => ears.unlike(x.m.cells, y.m.cells) + 2 * Math.abs(Math.log2(x.m.long / y.m.long)))), 0) / p.real.length; return Math.max(one(a, b), one(b, a)); };

for (const l of await tapeNews(game, gameDir(id), wordsIn(args.mix ? [bot, game.views?.[args.mix] ?? game.clips?.[args.mix] ?? null].filter(Boolean) : [bot, ...Object.values(game.views ?? {})]))) console.log(l);
if (args.mix) await mixed(); else await apart();
found.sort((a, b) => a.kind.localeCompare(b.kind)); console.log('');
for (const f of found) console.log(`${f.kind}  ${f.text}`);
const bad = found.filter((f) => f.kind === 'FAIL').length;
console.log(`\n${bad ? `${bad} to fix, ${found.length - bad} to look at.` : `Nothing broken${found.length ? `, ${found.length} to look at` : ''}.`} Open the picture${args.mix ? '' : ', then --mix'}. This can't tell you whether it sounds good.`);
process.exit(bad ? 1 : 0);

/** The moments to listen to: a play from its start, a little of every view, and the last seconds of a good play and of a poor one. */
function moments() {
  const parts = [{ name: 'a play from its start', seconds: +(args.seconds ?? 40) }]; if (args.quick) return parts;
  for (const [n, v] of Object.entries(game.views ?? {})) if ((v.screen ?? 'play') === 'play' && v.match !== false) parts.push({ name: n, view: v, seconds: 4 });
  for (const b of ['able', 'clumsy']) { if (!game.bots?.[b]) continue; const r = playOut(game, { seed: 1, bot: b, seconds: Math.min(+(game.lasts ?? 180), 1200) }); if (r.over) parts.push({ name: `the end (${b})`, view: { seed: 1, bot: b, seconds: Math.max(0, r.seconds - 5) }, seconds: 9 }); }
  return parts;
}

// ---- each sound by itself ----
async function apart() {
  const parts = moments(), r = await listen(lib, id, parts, { bot }); if (!r.defined.length && !r.steady.length) { look('The game defines no sound with sound.define or sound.steady. What it plays some other way is heard with --mix.'); return; }
  weighAll(r); aboutSounds(r, parts[0].seconds);
  const cards = [], dir = path.join(out, 'sound'); fs.rmSync(dir, { recursive: true, force: true });
  for (const d of [...r.defined].sort((a, b) => !a.plays - !b.plays)) {
    const shots = pick(d.solos).map((s) => ({ x: s.m.x, on: s.m.on ?? LEAD, long: s.m.long, say: s.m.silent ? 'silent' : `${secs(s.m.long)}  ${Math.round(s.m.loud)} LUFS` }));
    if (shots.length) cards.push({ name: d.name, pale: !d.plays, flags: [...(flags[d.name] ?? [])], note: d.plays ? `${d.plays}× in ${Math.round(r.seconds)} s${d.bus === 'effects' ? '' : `, on ${d.bus}`}` : 'not heard; played bare', shots });
    pick(d.solos).forEach((s, i) => saveWav(path.join(dir, `${d.name}${i ? `-${i + 1}` : ''}.wav`), s.sound.slice(0, 2).map((x) => x.slice(LEAD * RATE - 480, Math.round((Math.max(0.2, (s.m.end ?? LEAD) - LEAD) + LEAD + 0.1) * RATE)))));
  }
  for (const s of r.steady) for (const q of s.solos) { cards.push({ name: s.name, flags: [...(flags[s.name] ?? [])], note: `steady, ${Math.round(100 * s.held.filter((h) => (h.o.gain ?? 1) > 0.001).length / (r.seconds * 60))}% of the time`, shots: [{ x: q.m.x, on: 0.5, long: 3.5, say: `${Math.round(q.m.loud)} LUFS at its most` }] }); saveWav(path.join(dir, `${s.name}.wav`), q.sound.slice(0, 2)); }
  await savePng(soundSheet(`${r.game.title}: its sounds, each by itself`, cards), path.join(out, 'sounds.png'));
  table(r); console.log(`\n${show(path.join(out, 'sounds.png'))}, and ${cards.length} sounds in ${show(dir)}/`);
}
/** The first example, and up to two more that are really different from it. */
function pick(solos) {
  const got = solos.slice(0, 1); for (let k = 0; k < 2; k++) { let far = null, most = 3; for (const s of solos) { if (got.includes(s) || !s.m.cells) continue; const d = Math.min(...got.map((g) => (g.m.cells ? ears.unlike(g.m.cells, s.m.cells) : 99))); if (d > most) { most = d; far = s; } } if (far) got.push(far); }
  return got;
}
function weighAll(r) {
  r.x = ears.mono(r.left, r.right); r.into = ears.mono(r.inLeft, r.inRight);
  for (const d of [...r.defined, ...r.steady]) {
    for (const s of d.solos) { s.m = ears.measure(s.sound, LEAD); if (s.hit && !s.m.silent) s.out = ears.standsOut(s.sound[2], s.m, r.into, s.hit.t, [r.music, r.effects]); }
    const real = d.solos.filter((s) => !s.guess && !s.m.silent); d.real = real; d.loud = ears.middle(real.map((s) => s.m.loud)); d.out = ears.middle(real.filter((s) => s.out).map((s) => s.out.by)); d.long = ears.middle(real.map((s) => s.m.long));
  }
}
function table(r) {
  console.log('sound          played   length   loudness   starts   stands out by   strongest at');
  for (const d of r.defined) if (d.real.length) { const l = d.real.map((s) => s.m.loud), p = d.real.map((s) => s.m.pitch), lo = Math.min(...p), hi = Math.max(...p); console.log(`${d.name.padEnd(14)} ${String(d.plays).padStart(5)}×   ${secs(d.long).padStart(6)}   ${`${Math.round(Math.min(...l))}${Math.max(...l) - Math.min(...l) > 1.5 ? `..${Math.round(Math.max(...l))}` : ''}`.padStart(8)}   ${secs(ears.middle(d.real.map((s) => s.m.starts))).padStart(6)}   ${(Number.isNaN(d.out) ? '' : `${s1(d.out)} dB`).padStart(13)}   ${hz(lo)}${hi > lo * 1.06 ? ` to ${hz(hi)}` : ''}`); }
  for (const s of r.steady) if (s.real.length) console.log(`${s.name.padEnd(14)} steady            ${String(Math.round(s.loud)).padStart(8)}`);
}

// ---- the words about each sound ----
function aboutSounds(r, first) {
  const effects = r.defined.filter((d) => d.bus !== 'music' && d.real.length), usual = ears.middle(effects.map((d) => d.loud));
  for (const d of r.defined) {
    if (!d.real.length) { if (d.plays && !d.solos.some((s) => !s.m.silent)) { mark(d.name, 'silent'); fail(`"${d.name}" was played ${d.plays} times and makes no sound at all.`); } continue; }
    broken(d);
    if (d.bus !== 'music' && effects.length > 3 && d.plays > 2 && d.loud - usual > 14) { mark(d.name, 'loud'); look(`"${d.name}" is ${Math.round(d.loud - usual)} dB louder than the middle one of this game's sounds (${Math.round(d.loud)} against ${Math.round(usual)} LUFS). 10 dB sounds twice as loud. Is it that big a moment?`); }
    const late = d.real.filter((s) => s.m.starts > 0.09 && !r.hits.some((h) => h !== s.hit && h.name !== d.name && Math.abs(h.t - s.hit.t) < 0.05));
    if (d.bus !== 'music' && late.length > d.real.length / 2) { mark(d.name, 'late'); look(`"${d.name}" isn't heard until ${secs(ears.middle(late.map((s) => s.m.starts)))} after what it belongs to, and nothing else sounds meanwhile. Over 90 ms the ear stops joining the two.`); }
  }
  aboutLost(r); aboutWear(r, 0, first);
  for (const d of effects) if (!flags[d.name]?.has('lost') && d.loud < -54) { mark(d.name, 'faint'); look(`"${d.name}" is hardly there: ${Math.round(d.loud)} LUFS, even with nothing over it. Only headphones in a quiet room would give it.`); }
  let near = null; for (let i = 0; i < effects.length; i++) for (let j = i + 1; j < effects.length; j++) { const a = effects[i], b = effects[j], by = apartBy(a, b); if (!near || by < near.by) near = { a, b, by }; if (by < SAME) { mark(a.name, `like ${b.name}`); mark(b.name, `like ${a.name}`); look(`"${a.name}" and "${b.name}" sound the same but for how loud they are: ${by.toFixed(1)} dB apart over time and pitch, where one knock moved up a semitone is 2.6 and two semitones 6.9. By ear nobody could tell which happened.`); } }
  if (near && near.by >= SAME && near.by < 9) console.log(`\nthe two most alike: ${near.a.name} and ${near.b.name}, ${near.by.toFixed(1)} dB apart (under ${SAME} is as good as the same)`);
  const shared = new Map(); for (const [e, names] of r.events) for (const n of names) shared.set(n, [...(shared.get(n) ?? []), e]);
  for (const [n, es] of shared) if (es.length > 1) look(`${es.map((e) => `"${e}"`).join(' and ')} are different events with one sound, "${n}". Meant?`);
  if (r.missing.length) look(`Asked for, but never defined: ${r.missing.map((n) => `"${n}"`).join(', ')}. ${r.missing.length > 1 ? 'They happen' : 'It happens'} in silence.`);
  const never = r.defined.filter((d) => !d.plays).map((d) => d.name); if (never.length) console.log(`\nnot heard in these ${Math.round(r.seconds)} s, so only pictured with no values given: ${never.join(', ')}`);
  for (const s of r.steady) if (s.real.length) broken(s); else if (s.most) fail(`"${s.name}" is held for ${Math.round(s.held.length / 60)} s and makes no sound at all.`); else console.log(`steady, and never held up: ${s.name}`);
}
/** What is wrong with a sound whatever is round it: over the top, squashed, a click, an end that comes too soon. */
function broken(d) {
  const worst = d.real.reduce((a, s) => (s.m.over > a.m.over ? s : a)), rough = d.real.find((s) => s.m.jumps.length), cut = d.real.find((s) => s.m.cut > -30), pushed = Math.max(...d.real.map((s) => s.m.squash));
  if (worst.m.over > 1) { mark(d.name, 'clips'); fail(`"${d.name}" goes over the top by itself: ${worst.m.over.toFixed(2)}, and 1 is all there is. It will crackle. Turn its gains down.`); }
  else if (pushed > 6) { mark(d.name, 'squashed'); look(`"${d.name}" is so loud that the limiter pushes it down by ${s1(pushed)} dB, and all else with it. Lower its gain by about that.`); }
  if (rough) { const j = rough.m.jumps[0], at = j.t - LEAD - 0.008; mark(d.name, 'click'); look(`"${d.name}" clicks ${at < 0.004 ? 'as it starts' : j.t > rough.m.end - 0.012 ? 'as it ends' : `${secs(at)} in`}: the wave leaps by ${j.by.toFixed(2)} in one step, ${Math.round(j.by / Math.max(j.other, 0.001))} times any other step near it. Start and end from a gain of 0.`); }
  else if (cut) { mark(d.name, 'cut off'); look(`"${d.name}" stops dead ${secs(cut.m.end - LEAD)} in, while it is still ${cut.m.cut > -1 ? 'at its loudest' : `only ${Math.round(-cut.m.cut)} dB under its loudest`}. Let it fall to 0.0001 before stop().`); }
}
/** Lost under the rest: judged each time it was played, against what else was sounding right then in the band where it is strongest. */
function aboutLost(r) {
  for (const d of r.defined) {
    const all = d.real.filter((s) => s.out); if (all.length < 2 || !(d.out < LOST)) continue; const under = all.filter((s) => s.out.by < LOST), byMusic = under.filter((s) => s.out.under[0] > s.out.under[1]).length > under.length / 2;
    d.byMusic = byMusic; mark(d.name, 'lost'); look(`"${d.name}" is lost under ${byMusic ? 'the music' : 'the other sounds'}: ${under.length} of the ${all.length} times listened to, it was ${Math.round(-d.out)} dB or so below what else was in its own band (near ${hz(ears.BANDS[ears.middle(under.map((s) => s.out.band))])}). Make it louder, or give it a pitch of its own.`);
  }
}
/** The same again and again: how often in a play, and how much one differs from the next. */
function aboutWear(r, from, to) {
  for (const d of r.defined) {
    if (d.bus === 'music' || d.real.length < 4) continue; const hits = r.hits.filter((h) => h.name === d.name && h.t >= from && h.t < to), rate = hits.length / (to - from) * 60; if (rate < 30 || hits.length < 8) continue;
    const p = d.real.map((s) => Math.log2(s.m.pitch) * 12), l = d.real.map((s) => s.m.loud), spread = (v) => { const q = [...v].sort((a, b) => a - b); return q[Math.floor(q.length * 0.9)] - q[Math.floor(q.length * 0.1)]; }, change = ears.middle(d.real.slice(1).map((s, i) => ears.unlike(s.m.cells, d.real[i].m.cells)));
    if (spread(p) < 0.5 && spread(l) < 1.5 && change < 1) { mark(d.name, 'always the same'); look(`"${d.name}" is played ${Math.round(rate)} times a minute and is the same every time (pitch within ${s1(spread(p))} of a semitone, loudness within ${s1(spread(l))} dB). It will wear on people: move the pitch a semitone or two and the gain a few dB from one to the next.`); }
  }
}

// ---- all of it together ----
async function mixed() {
  const what = args.mix === true ? null : String(args.mix), view = game.views?.[what] ?? (game.clips?.[what] ? { ...game.clips[what], seconds: game.clips[what].from ?? 0 } : ['title', 'over', 'pause'].includes(what) ? { screen: what, match: what !== 'title', bot, seconds: what === 'over' ? game.lasts ?? 180 : 3 } : null);
  if (what && !view && Number.isNaN(+what)) { console.error(`No clip or view called "${what}". There are: ${[...Object.keys(game.clips ?? {}), ...Object.keys(game.views ?? {})].join(', ')}`); process.exit(1); }
  const seconds = Math.max(2, Math.min(180, +(args.seconds ?? (!view && what ? what : 30)))), label = view ? what : 'a play from its start', r = await listen(lib, id, [{ name: label, view, seconds }], { bot: view ? undefined : bot, examples: 10 });
  weighAll(r); const n = Math.floor(seconds * 100), whole = ears.loudness([r.left, r.right], 0.4).slice(0, n), lift = 20 * Math.log10(r.settings.volume ** 2), line = (x) => ears.loudness([x, x], 0.4).slice(0, n).map((v) => v + lift), music = line(r.music), effects = line(r.effects), down = ears.squash(r.into, r.x);
  const notes = [], note = (from, to, say) => notes.push({ from, to, say }), high = (list, p = 0.9) => [...list].sort((a, b) => a - b)[Math.floor(list.length * p)];
  aboutMix(r, { playing: !view?.screen, seconds, whole, music, effects, down, note, high }); aboutLost(r); aboutWear(r, 0, seconds);
  const lanes = []; for (const d of [...r.defined].sort((a, b) => (a.bus === 'music') - (b.bus === 'music'))) if (d.plays) lanes.push({ name: d.name, bus: d.bus, marks: r.hits.filter((h) => h.name === d.name).map((h) => { const s = nearest(d, h), times = s ? (h.gain || 1e-3) / (s.hit.gain || 1e-3) : 1; return { t: h.t, loud: s ? s.m.loud + 20 * Math.log10(times) : -60, lost: s && (ears.standsOut(s.sound[2], s.m, r.into, h.t, [], times)?.by ?? 0) < LOST }; }) });
  for (const s of r.steady) if (s.most) { const top = Math.max(...s.held.map((h) => h.o.gain ?? 1)), marks = []; for (let i = 0; i < s.held.length; i += 6) if ((s.held[i].o.gain ?? 1) > 0.001) marks.push({ t: s.held[i].t, to: s.held[i].t + 0.1, high: (s.held[i].o.gain ?? 1) / top }); lanes.push({ name: `${s.name} (held)`, marks }); }
  const file = path.join(out, `mix${view ? `-${what}` : ''}.png`), wav = path.join(out, 'sound', `mix${view ? `-${what}` : ''}.wav`);
  await savePng(mixSheet(`${r.game.title}: what a player hears, ${label}, ${seconds} s`, { x: r.x, seconds, whole, music, effects, down: down.list, lanes, starts: r.starts, notes }), file); saveWav(wav, [r.left, r.right]);
  console.log(`${show(file)}, ${show(wav)}`);
}
/** The example played closest in time: what is known about it stands for the rest. */
function nearest(d, h) { return d.real.filter((s) => s.hit).reduce((a, s) => (!a || Math.abs(s.hit.t - h.t) < Math.abs(a.hit.t - h.t) ? s : a), null); }

function aboutMix(r, { playing, seconds, whole, music, effects, down, note, high }) {
  const runs = (list, step, is) => { const o = []; let a = -1; for (let i = 0; i <= list.length; i++) if (i < list.length && is(list[i], i)) { if (a < 0) a = i; } else if (a >= 0) { o.push([a * step, i * step]); a = -1; } return o; };
  const top = Math.max(ears.peak(r.left), ears.peak(r.right)), hears = (list) => high(list) > -55;
  console.log(`loudness, for the louder tenth of the time: all of it ${Math.round(high(whole))} LUFS, music ${hears(music) ? Math.round(high(music)) : 'none'}, effects ${hears(effects) ? Math.round(high(effects)) : 'none'} (those two before the limiter). Highest point ${top.toFixed(2)} of 1.`);
  if (top > 1) { const over = ears.mono(r.left, r.right).filter((v) => Math.abs(v) > 1).length; fail(`All together it goes over the top: ${top.toFixed(2)}, and 1 is all there is${over > 480 ? `, for ${Math.round(over / 48)} ms in all` : ''}. That crackles. Turn down whatever is loudest there.`); }
  const hard = down.list.filter((v) => v > 4).length / down.list.length; if (hard > 0.05) { look(`The limiter pushes everything down by more than 4 dB for ${Math.round(hard * 100)}% of the time (${s1(down.most)} dB at worst). The mix pumps: each loud sound ducks the rest. Lower the loudest gains.`); }
  if (playing && high(whole) < -34) look(`All of it is quiet: ${Math.round(high(whole))} LUFS where it is loudest, and other games and videos sit near -16 to -23. People will turn it up and then be shouted at by the next thing.`);
  // music
  const silent = !game.hides?.includes('music'); if (!hears(music)) { if (silent) look(`No music in these ${Math.round(seconds)} s. If none is meant, hides: ['music'] takes its row out of the settings.`); }
  else if (hears(effects) || r.defined.some((d) => d.byMusic)) { const m = ears.middle(music), loud = r.defined.filter((d) => d.bus !== 'music' && d.real.length >= 2), under = loud.filter((d) => d.out < LOST && d.real.filter((s) => s.out && s.out.under[0] > s.out.under[1]).length > d.real.length / 2); if (loud.length > 3 && under.length > loud.length / 3) look(`The music drowns the effects: ${under.length} of ${loud.length} sounds can't be picked out of it (${under.map((d) => d.name).join(', ')}). The music sits at ${Math.round(m)} LUFS.`); }
  if (hears(music) && hears(effects)) {
    let there = 0, lost = 0; for (let t = 0.5; t + 0.1 < seconds; t += 0.2) { if (music[Math.round(t * 100)] < -50) continue; const m = ears.bands(r.music, Math.round(t * RATE), 4096), e = ears.bands(r.effects, Math.round(t * RATE), 4096), own = m.map((p, i) => ears.dB(p) + ears.LEAN[i]), most = Math.max(...own); there++; if (Math.max(...m.map((p, i) => (own[i] < most - 12 ? -99 : ears.dB(p) - ears.dB(e[i])))) < LOST) lost++; }
    if (args.numbers) console.log('music lost', (lost / there).toFixed(2), 'of', there);
    const under = high(effects) - high(music);
    if (lost > there * 0.5) look(`The music is drowned: ${Math.round(100 * lost / there)}% of the time no part of it can be picked out from under the effects (music ${Math.round(high(music))} LUFS, effects ${Math.round(high(effects))}).`);
    else if (under > 15) look(`The music is ${Math.round(under)} dB under the effects (${Math.round(high(music))} against ${Math.round(high(effects))} LUFS). Every 10 dB sounds half as loud. Is it meant to be that far back?`);
  }
  for (const [x, say] of [[r.music, 'music'], [r.effects, 'effects']]) {
    const j = ears.jumps(x, 9600).filter((q) => !r.hits.some((h) => Math.abs(h.t - q.t) < 0.004)); if (!j.length) continue;     // what a sound does as it starts is judged by itself
    const gaps = j.slice(1).map((q, i) => q.t - j[i].t), even = gaps.length > 1 && gaps.every((g) => Math.abs(g - gaps[0]) < 0.02); for (const q of j.slice(0, 6)) note(q.t, q.t, 'click');
    look(even ? `The ${say} loops with a click every ${gaps[0].toFixed(2)} s: its end doesn't meet its start. Fade the two into each other.` : `The ${say} click${say === 'music' ? 's' : ''}, ${j.length} time${j.length > 1 ? 's' : ''}, first at ${j[0].t.toFixed(2)} s: the wave leaps ${Math.round(j[0].by / Math.max(0.001, j[0].other))} times as far as anywhere near it.`);
  }
  // nothing, narrow, shrill
  const empty = runs(whole, 0.01, (v) => v < -52).filter(([a, b]) => b - a > 3); for (const [a, b] of empty) note(a, b, 'nothing');
  if (empty.length) look(`Nothing to hear for ${empty.map(([a, b]) => `${(b - a).toFixed(0)} s from ${a.toFixed(0)} s`).slice(0, 4).join(', ')}. Even a quiet place has air in it.`);
  const frames = []; for (let t = 0; t + 0.1 < seconds; t += 0.1) { const b = ears.bands(r.x, Math.round(t * RATE), 4096).map((p, i) => p * 10 ** (ears.LEAN[i] / 10)); frames.push({ b, all: b.reduce((x, y) => x + y, 0) }); }
  const near = (lo, hi) => (b) => b.reduce((x, p, i) => x + (ears.BANDS[i] >= lo && ears.BANDS[i] < hi ? p : 0), 0), octaves = [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800].map((f) => [f, near(f, f * 2)]), sum = frames.reduce((x, f) => x.map((v, i) => v + f.b[i]), Array(ears.BANDS.length).fill(0)), all = sum.reduce((x, y) => x + y, 0), share = octaves.map(([f, of]) => [f, of(sum) / all]).sort((x, y) => y[1] - x[1]);
  if (args.numbers) console.log('octaves', share.map(([f, v]) => `${f}: ${(v * 100).toFixed(0)}%`).join(' '), 'limiter over 4 dB', hard.toFixed(3), 'most', down.most.toFixed(1));
  if (all && share[0][1] > 0.7) look(`Everything is crowded into one band: ${Math.round(share[0][1] * 100)}% of what the ear gets lies between ${hz(share[0][0])} and ${hz(share[0][0] * 2)}. Give something low and something high a part.`);
  // tiring: much of it where the ear is keenest, or a loud hiss, for a good part of the time
  for (const [lo, hi, from, say] of [[2000, 5000, -36, 'lies between 2 and 5 kHz, where it tires soonest'], [2000, 20000, -20, 'lies above 2 kHz, and loud: a hiss that wears on people']]) {
    const of = near(lo, hi), on = frames.map((f, i) => whole[Math.min(whole.length - 1, i * 10)] > from && of(f.b) > f.all * 0.6), part = on.filter(Boolean).length / frames.length;
    if (args.numbers) console.log(`${lo} to ${hi} Hz: ${part.toFixed(2)} of the time`);
    if (part > 0.2) { for (const [a, b] of runs(on, 0.1, (v) => v)) if (b - a > 0.7) note(a, b, ''); look(`${hi === 5000 ? 'Shrill' : 'Harsh'}: for ${Math.round(part * 100)}% of the time most of what the ear gets ${say}. Lower it, or soften it with a lowpass.`); break; }
  }
  // what is wired to the buses by hand
  const other = []; for (let t = 0; t + 0.1 < seconds; t += 0.1) { let a = 0, b = 0; for (let i = Math.round(t * RATE), e = i + 4800; i < e; i += 4) { a += r.effects[i] ** 2; b += r.ofDefined[i] ** 2; } other.push(a > 12 * b && ears.dB(a / 1200) > -60 ? 1 : 0); } const byHand = other.reduce((x, y) => x + y, 0) / other.length;
  if (byHand > 0.1) console.log(`${Math.round(byHand * 100)}% of the time the effects hold something that is neither defined nor steady: wired to the buses by hand, like an engine or a held note. Only a mix hears it, so the words about single sounds leave it out.`);
}
