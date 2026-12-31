// The house and everybody in it: who is where, who has been told what, and the talk that's going on. Plain data in, plain data out.
import { WORDS, SCENES, LISTS, SIX, holds, plain, wordsIn, seated, TELLS } from './script.js';
import { RUMOUR } from './story.js';

export const H = 100, STEP = 42, WALL = 50, OUT = 214;                    // a storey, half the stairs, where the rooms begin, where the house ends
export const dir = (f) => (f % 2 ? -1 : 1);                               // which way the flight up from floor f goes
export const foot = (f) => -dir(f) * STEP;                                // where the stairs meet floor f, up and down
export const spot = (p) => (p.s === null ? { x: p.x, y: -p.f * H } : { x: foot(p.f) + dir(p.f) * STEP * 2 * p.s, y: -(p.f + p.s) * H });
export const ROOMS = {
  lodge: { f: 0, side: -1, who: 'odile' }, bakery: { f: 0, side: 1, who: 'timur' }, juno: { f: 1, side: -1, who: 'juno' }, rook: { f: 1, side: 1, who: 'rook' },
  teo: { f: 2, side: -1, who: 'teo' }, room: { f: 2, side: 1, who: null }, hettie: { f: 3, side: -1, who: 'hettie' }, ilya: { f: 3, side: 1, who: 'ilya' },
};
export const roomAt = (f, side) => Object.keys(ROOMS).find((k) => ROOMS[k].f === f && ROOMS[k].side === side);
export const roomOf = (who) => Object.keys(ROOMS).find((k) => ROOMS[k].who === who);
const HOME = { odile: [0, -138], timur: [0, 128], juno: [1, -128], rook: [1, 98], teo: [2, -150], hettie: [3, -132], ilya: [3, 124] };
const BESIDE = { 'juno rook': 176, 'hettie teo': -112, 'ilya timur': 178 };
export const SEAT = { me: 66, emil: 84, odile: 101, timur: 120, juno: 137, rook: 154, teo: 171, hettie: 188, ilya: 205, mara: 137 };
const ROOF = { me: 4, rook: 52, juno: 66, odile: -40, timur: -56, teo: -72, hettie: -88, ilya: -24, emil: -104 };
export const OWN = { hettie: ['waltz'], teo: ['ears'], timur: ['yeast'], juno: ['dark'], ilya: ['mender'], rook: ['lamp'], odile: ['sold'] };
const TURNS = 9;

export function begin({ options } = {}) {
  const folk = {};
  for (const [k, [f, x]] of Object.entries(HOME)) folk[k] = { f, x, s: null, face: x > 0 ? -1 : 1, go: null, place: roomOf(k), v: 0 };
  folk.emil = { f: 2, x: 0, s: 0.5, face: 1, go: null, place: 'lift', v: 0 };
  folk.mara = { f: 0, x: 400, s: null, face: -1, go: null, place: 'away', v: 0 };
  return {
    t: 0, phase: 'kettle', clock: 0, chapter: 1, since: 0, flags: {}, words: [], told: {}, names: [],
    me: { f: 4, x: -46, s: null, face: -1, v: 0, go: null }, folk,
    cat: { f: 2, x: 20, s: null, face: 1, go: null, v: 0, wait: 4, sat: 0 },
    open: {}, lift: { y: 2.5, turns: 0 }, near: null, talk: null, bark: null, barkIn: 5, barks: 0,
    beam: { turn: 0, speed: 0, on: 0 }, quick: options?.pace === 'quick' ? 1 : 0, babel: 0, fade: null, card: null, dawn: 0, page: false, stick: [0, 0], aim: null, pet: 0, stuck: 0,
  };
}

/** The storey whose air a point is in. */
export const floorAt = (y) => Math.max(0, Math.floor(-y / H + 0.06));

// ---- getting about ----
function travel(p, to, dt, up, across) {
  if (p.s !== null) {
    const want = to.f > p.f || (to.f === p.f && to.s != null && to.s > p.s) ? 1 : -1;
    if (to.s != null && to.f === p.f && Math.abs(p.s - to.s) < 0.02) { p.v = 0; return true; }
    climb(p, want, dt, up, to.s != null && to.f === p.f ? to.s : null); return false;
  }
  if (p.f !== to.f || to.s != null) {
    const fx = foot(p.f);
    if (Math.abs(p.x - fx) > 1.5) { slideX(p, fx, dt, across); return false; }
    if (to.f > p.f || (to.f === p.f && to.s != null)) p.s = 0; else { p.f -= 1; p.s = 1; }
    return false;
  }
  if (Math.abs(p.x - to.x) > 1) { slideX(p, to.x, dt, across); return false; }
  p.v = 0; return true;
}
function slideX(p, x, dt, speed) { const d = x - p.x, by = Math.min(Math.abs(d), speed * dt); p.x += Math.sign(d) * by; p.v = Math.sign(d) * speed; p.face = Math.sign(d) || p.face; }
function climb(p, want, dt, up, stop = null) {
  const was = p.s, rate = want > 0 ? up : up * 1.55; p.s += want * rate * dt; p.v = want * 100; p.face = dir(p.f) * want;
  if (stop !== null && (was - stop) * (p.s - stop) <= 0) { p.s = stop; return; }
  if (p.s >= 1) { p.f += 1; p.s = null; p.x = foot(p.f); } else if (p.s <= 0) { p.s = null; p.x = foot(p.f); }
}
const passable = (w, f, side) => f === 4 || f === 5 || w.open[roomAt(f, side)];
function fence(w, p) { const lim = (side) => (p.f === 5 ? 76 : p.f === 4 ? 118 : passable(w, p.f, side) ? OUT - 10 : 44); p.x = Math.max(-lim(-1), Math.min(lim(1), p.x)); }

// ---- talk ----
export const speaks = (text, w, who) => text.replace('$R', w.flags.me ? RUMOUR[w.flags.me][who] : 'You’re the new one.');
const give = (w, id, say, who) => { if (w.words.includes(id)) return; w.words.push(id); say('word', { id, who }); };
function startScene(w, id, say) { const S = SCENES[id]; w.talk.scene = id; w.talk.pc = 0; w.talk.picks = null; run(w, say); void S; }
export function talkTo(w, who, say) {
  const me = w.me, p = w.folk[who]; w.me.go = null; me.v = 0;
  w.talk = { who, scene: null, pc: 0, by: null, mood: 'plain', text: '', n: 0, t: 0, wait: 0, mine: null, picks: null, at: 0, hub: false, age: 0 };
  if (p) { const a = spot(me), b = spot(p); w.talk.flip = who !== 'emil' && b.x < a.x ? 1 : 0; me.face = Math.sign(b.x - a.x) || me.face; if (who !== 'emil' || p.place !== 'lift') p.face = Math.sign(a.x - b.x) || p.face; }
  say('talk', { who });
  const f = w.flags;
  if (who === 'rook' && !f['chain.rook'] && !f['met.rook'] && metCount(w) < 6) return startScene(w, 'rook early', say);
  if (who === 'emil' && f.up && !f['letters.free']) return startScene(w, 'emil out', say);
  if (!f[`met.${who}`]) { f[`met.${who}`] = 1; return startScene(w, `${who} intro`, say); }
  const told = (OWN[who] ?? []).find((s) => f[`leak.${s}`] && !f[`faced.${s}`]);
  if (told && SCENES[`${who} leak ${told}`] && (who !== 'rook' || f['open.rook'])) { f[`faced.${told}`] = 1; return startScene(w, `${who} leak ${told}`, say); }
  if (!hub(w, say)) startScene(w, `${who} idle`, say);
}
export const metCount = (w) => ['odile', ...SIX].filter((k) => w.flags[`met.${k}`]).length;
/** What you could say to them now: the thing you came for, then what they might tell you, then what you have heard, newest first. */
export function options(w, who) {
  const f = w.flags, out = [], tell = who === 'rook' && !f['open.rook'] ? 'shut' : 'tell';
  if (w.chapter === 3 && f['room.open'] && SIX.includes(who) && w.folk[who].place !== 'room' && (f[`ok.${who}`] || who === 'rook' || !f[`no.${who}`]) && (who !== 'juno' || f['ok.juno'] || !f[`no.${who}`] || w.t > (f['no.juno'] ?? 0))) out.push({ id: `${who} come`, text: 'Come to the long table on the second floor', kind: 'come' });
  for (const S of LISTS[who] ?? []) if (S.kind === 'ask' && (!f[`did.${S.id}`] || S.key === 'start2') && holds(w, S.cond)) out.push({ id: S.id, text: S.chip, kind: 'ask' });
  const help = HELPS[who] ?? [], heard = [...w.words].reverse().sort((a, b) => help.includes(b) - help.includes(a));
  for (const id of heard) {
    const S = SCENES[`${who} ${tell} ${id}`]; if (!S || w.told[`${who}:${id}`]) continue;
    if ((OWN[who] ?? []).includes(id) || (id === 'letters' && who === 'emil')) continue;
    const row = { id: S.id, text: WORDS[id].to?.[who] ?? WORDS[id].say, kind: 'tell', word: id, secret: !!WORDS[id].secret && !(id === 'letters' && f['letters.free']) && !(id === 'sold' && f['letters.free']) };
    if ((id === 'crank' && !f['has.crank']) || (id === 'lift' && who === 'odile' && !w.words.includes('crank'))) out.unshift(row); else out.push(row);
  }
  return out;
}
const ROOM_FOR = 5;
/** What helps comes near the top of the list, so that it is never hidden under what doesn't. */
const HELPS = { odile: ['lift', 'letters'], hettie: ['ears', 'yeast'], teo: ['waltz'], timur: ['jar'], ilya: ['ghost', 'rolls'], juno: ['lamp'], rook: ['mum', 'dark', 'stars'] };
function hub(w, say) {
  const T = w.talk, all = options(w, T.who); if (!all.length || w.phase !== 'walk') return false;
  T.hub = true; T.picks = [...all.slice(0, ROOM_FOR), { id: 'bye', text: all.length > ROOM_FOR ? `I’ll be back. (${all.length - ROOM_FOR} more to say)` : 'I’ll let you get on', kind: 'bye' }]; T.at = 0; T.scene = null; say('ask');
  return true;
}
function bye(w, say) { say('bye', { who: w.talk?.who }); w.talk = null; w.since = 0; }
const HARMLESS = new Set(['set', 'word', 'go', 'come', 'goal', 'sfx']);
/** Runs a scene on to the next line somebody says, or the next choice. */
function run(w, say) {
  const T = w.talk, ops = SCENES[T.scene].ops;
  for (let guard = 0; guard < 200; guard++) {
    const o = ops[T.pc];
    if (o.op === 'say') { const text = speaks(o.text, w, o.who); T.by = o.who; T.mood = o.mood; T.text = text; T.n = 0; T.t = 0; T.picks = null; T.pc++; if (o.who && w.folk[o.who]) { w.folk[o.who].mood = o.mood; } say('line', { who: o.who, mood: o.mood, words: plain(text) }); return; }
    if (o.op === 'pick') { T.picks = o.of.filter((p) => holds(w, p.cond)).map((p, i) => ({ id: `p${i}`, text: p.text, to: p.to, kind: 'say' })); T.hub = false; T.at = 0; say('ask'); return; }
    if (o.op === 'jump') { T.pc = o.to; continue; }
    if (o.op === 'unless') { T.pc = holds(w, o.cond) ? T.pc + 1 : o.to; continue; }
    if (o.op === 'end') return finish(w, say);
    T.pc++; const gone = act(w, o.name, o.arg, say); if (gone) return;
  }
}
function finish(w, say) { const T = w.talk; if (T.scene === 'me boot') { w.phase = 'walk'; return bye(w, say); } if (T.who === 'cat' || w.folk[T.who]?.go || T.who === 'table' || T.scene?.endsWith('idle') || T.scene?.endsWith('early') || !hub(w, say)) bye(w, say); }
/** What comes after this line, without any press: a choice, or nothing more. */
function next(w) {
  const T = w.talk; if (!T.scene) return 'say'; const ops = SCENES[T.scene].ops; let pc = T.pc;
  for (let g = 0; g < 100; g++) { const o = ops[pc]; if (o.op === 'pick') return 'pick'; if (o.op === 'end') return 'end'; if (o.op === 'say') return 'say'; if (o.op === 'jump') pc = o.to; else if (o.op === 'unless') pc = holds(w, o.cond) ? pc + 1 : o.to; else if (HARMLESS.has(o.name)) pc++; else return 'say'; }
  return 'say';
}
function sendTo(w, who, place) {
  const p = w.folk[who], seat = place === 'room' ? SEAT[who] : BESIDE[`${who} ${place}`] ?? HOME[place]?.[1] ?? 0;
  if (p.place === 'room' && place !== 'room') return;
  p.place = place === 'timur' ? 'bakery' : place; p.go = { f: ROOMS[p.place].f, x: seat, s: null };
}
/** Does one thing the story asks for. True when the talk is over with it. */
function act(w, name, arg, say) {
  const f = w.flags, T = w.talk, [a, b] = arg.split(' ');
  if (name === 'set') { const [k, v] = a.split('='); f[k] = v ?? 1; if (k.startsWith('name.')) say('named', { n: catNames(w) }); }
  else if (name === 'word') { if (a === 'kettle') w.words.includes(a) || w.words.push(a); else give(w, a, say, T?.by); }
  else if (name === 'open') { w.open[a === 'room' ? 'room' : roomOf(a)] = w.t || 0.01; f[`open.${a}`] = 1; f[`${a}.open`] = 1; say('open', { who: a, f: ROOMS[a === 'room' ? 'room' : roomOf(a)].f }); }
  else if (name === 'go') { if (a !== 'juno' || !f['at.juno']) sendTo(w, a, b); f[`at.${a}`] = b; say('off', { who: a }); }
  else if (name === 'come') { sendTo(w, a, 'room'); say('come', { who: a, n: seated(w) }); }
  else if (name === 'goto') { startScene(w, arg, say); return true; }
  else if (name === 'chapter') chapter(w, +a, say);
  else if (name === 'sfx') say(a);
  else if (name === 'babel') { w.babel = 2.6; say('babel'); }
  else if (name === 'sign') { w.names.push(a); say('sign', { who: a }); }
  else if (name === 'phase') { phase(w, a, say); return true; }
  return false;
}
export const HOUR = (w) => (w.chapter >= 5 ? 'ten to eight' : w.chapter === 4 ? 'nearly five' : w.chapter === 3 ? `between two and three` : w.chapter === 2 ? 'nearly midnight' : metCount(w) > 3 ? 'half past ten' : 'ten past nine');
export { seated };
export const catNames = (w) => Object.keys(w.flags).filter((k) => k.startsWith('name.')).length;
function chapter(w, n, say) { if (n <= w.chapter) return; w.chapter = n; w.card = { n, t: 0 }; say('chapter', { n }); }
function phase(w, to, say) {
  w.talk = null; w.since = 0; w.clock = 0; w.bark = null;
  if (to === 'crank') { w.phase = 'crank'; w.flags.cranking = 1; w.barkIn = 0.8; Object.assign(w.me, { f: 0, s: null, go: { f: 0, x: 13, s: null } }); w.folk.odile.go = { f: 0, x: -20, s: null }; }
  else if (to === 'table') { w.phase = 'table'; w.me.go = { f: 2, x: SEAT.me, s: null }; }
  else if (to === 'sign') { w.phase = 'sign'; w.page = true; w.queue = ['odile', ...SIX.filter((k) => k !== 'juno' && w.folk[k].place === 'room')]; }
  else if (to === 'carry') { w.phase = 'carry'; w.page = false; for (const k of ['odile', 'emil', ...SIX]) if (w.folk[k].place === 'room') { w.folk[k].place = 'roof'; w.folk[k].go = { f: 5, x: ROOF[k], s: null }; } w.folk.rook.place = 'roof'; w.folk.rook.go = { f: 5, x: ROOF.rook, s: null }; w.open.lamp = 0; }
  else if (to === 'beam') { w.phase = 'beam'; w.me.go = null; }
  else if (to === 'dawn') { w.phase = 'dawn'; }
  else if (to === 'end') { w.phase = 'end'; w.names.push('cat'); say('end'); }
}

/** Where the story wants you next: for the line at the top, the lamp over a door, and the robots. */
const CHAIN = [['chain.teo', 'hettie', 'The lift crank: Hettie Wren on the third had it'], ['chain.timur', 'teo', 'The lift crank: Teo on the second had it next'], ['chain.juno', 'timur', 'The lift crank: then the baker, right at the bottom'], ['chain.ilya', 'juno', 'The lift crank: ask the captain on the first floor'], ['chain.rook', 'ilya', 'The lift crank: the ghost lives on the third, right']];
const FIX = { hettie: ['ears'], teo: ['waltz'], timur: ['jar'], ilya: ['ghost', 'rolls'], juno: [] };
export function quest(w) {
  const f = w.flags;
  if (w.phase === 'crank') return { say: 'Turn the crank', who: null };
  if (w.phase === 'carry') return { say: 'Up to the roof, all the way', who: null, f: 5, x: ROOF.me };
  if (w.phase === 'beam') return { say: 'Turn the lamp', who: null };
  if (w.phase !== 'walk') return { say: '', who: null };
  if (!f['met.emil']) return { say: 'Somebody’s calling from the stairs', who: 'emil' };
  if (!f['met.odile']) return { say: 'Find whoever has the keys, right at the bottom', who: 'odile' };
  if (!w.words.includes('crank')) return { say: 'Tell Odile who’s in her lift', who: 'odile' };
  if (!f['has.crank']) {
    for (const [flag, who, say] of CHAIN) if (!f[flag]) return { say, who };
    if (!f['met.rook']) return { say: 'The lift crank: Mr Rook on the first has it', who: 'rook' };
    return { say: 'Give Mr Rook a reason to open his door', who: 'rook' };
  }
  if (!f.up) return { say: 'Take the crank down to Odile', who: 'odile' };
  if (!f['letters.free']) return { say: 'Somebody’s out, on the second floor', who: 'emil' };
  if (!f['room.open']) return { say: 'Ask Odile about the ninth door', who: 'odile' };
  const left = SIX.filter((k) => w.folk[k].place !== 'room'), n = 6 - left.length;
  if (!left.length) return { say: 'Everybody’s at the table. Go in', who: 'emil' };
  return { say: `Get everybody to the long table: ${n} of 6`, ...helper(w, left) };
}
/** Of those who won't come yet: who would, or what would move them. */
function helper(w, left) {
  const f = w.flags, ready = left.find((k) => f[`ok.${k}`] || k === 'rook' || k === 'juno' || !f[`no.${k}`]); if (ready) return { who: ready };
  const why = { hettie: 'What does Teo hear at night? Hettie should know', teo: 'What does Hettie sew to? Teo should know', timur: 'Timur needs hands, or his Grandfather back', ilya: 'Has anybody noticed Ilya? Tell him about the ghost' };
  for (const k of left) for (const id of FIX[k] ?? []) if (w.words.includes(id) && !w.told[`${k}:${id}`]) return { who: k, more: why[k] };
  const asks = { hettie: 'teo', teo: 'hettie', timur: 'hettie', ilya: 'odile' }, k = left[0]; return { who: asks[k] ?? k, more: why[k] };
}

// ---- a step ----
export function step(w, { seats, n, dt, rng, say, end }) {
  w.t += dt; w.since += dt; w.clock += dt;
  const seat = seats[0], st = seat.stick('move'), pt = seat.point('point'), at = pt?.at ?? null, tap = seat.pressed('go'), press = seat.pressed('act');
  if (w.card && !w.talk) { w.card.t += dt; if (w.card.t > 3.4) w.card = null; }
  if (w.babel > 0) w.babel = Math.max(0, w.babel - dt);
  if (w.fade) { fade(w, dt, say); return; }
  others(w, dt, rng, n);
  if (w.phase === 'kettle') {
    if (!w.pop && (press || tap || w.clock > 9)) { w.pop = w.t; say('click'); }
    if (w.pop && w.t - w.pop > 1.5) { w.phase = 'dark'; w.clock = 0; say('pop'); }
    return;
  }
  if (w.phase === 'dark') { if (w.clock > 1.1 && (press || tap || w.clock > 12)) { w.phase = 'boot'; w.clock = 0; w.lit = w.t; say('match'); } return; }
  if (w.phase === 'boot') { if (!w.talk && w.clock > 0.9) { w.talk = { who: 'me', scene: 'me boot', pc: 0, by: null, text: '', n: 0, t: 0, wait: 0, mine: null, picks: null, at: 0, hub: false, age: 0 }; run(w, say); } }
  if (w.talk) { talk(w, { st, at, tap, press, back: seat.pressed('bye'), n, dt, say }); return; }
  if (w.phase === 'walk' || w.phase === 'carry') walk(w, { st, at, tap, press, n, dt, say });
  else if (w.phase === 'crank') crank(w, press || tap, n, dt, say);
  else if (w.phase === 'table') { if (travel(w.me, { f: 2, x: SEAT.me, s: null }, dt, 1 / n.up, n.run) && w.clock > 1.2) group(w, 'table read', say); }
  else if (w.phase === 'sign') sign(w, press || tap, dt, say);
  else if (w.phase === 'beam') beam(w, press || tap, dt, say);
  else if (w.phase === 'dawn') { w.beam.turn += w.beam.speed * dt; w.dawn = Math.min(1, w.clock / 6); if (w.clock > 5.2) w.fade = { t: 0, to: 'door' }; }
  else if (w.phase === 'end') { w.beam.turn += w.beam.speed * dt; if (w.clock > 9 || (w.clock > 3.4 && (press || tap))) end(result(w)); }
  if (w.phase === 'carry' && !w.talk && w.me.f === 5 && w.clock > 2.5) { w.me.go = null; w.me.x = Math.max(-20, Math.min(12, w.me.x)); for (const k in w.folk) { const p = w.folk[k]; if (p.place === 'roof') { Object.assign(p, { f: 5, s: null, x: ROOF[k], go: null, v: 0, face: ROOF[k] > 20 ? -1 : 1 }); } } w.me.x = ROOF.me; w.me.face = 1; group(w, 'roof ready', say); }
}
function group(w, id, say) { w.talk = { who: 'table', scene: id, pc: 0, by: null, mood: 'plain', text: '', n: 0, t: 0, wait: 0, mine: null, picks: null, at: 0, hub: false, age: 0 }; w.me.v = 0; startScene(w, id, say); }

function talk(w, { st, at, tap, press, back, n, dt, say }) {
  const T = w.talk; T.age += dt;
  if (w.babel > 0.6) return;
  // a choice
  if (T.picks) {
    const y = Math.abs(st.y) > 0.5 ? Math.sign(st.y) : 0; T.held = y ? (T.held ?? 0) + dt : 0;
    if (y && (T.was !== y || T.held > 0.32)) { T.at = (T.at + y + T.picks.length) % T.picks.length; T.held = T.was === y ? 0.18 : 0; say('turn'); } T.was = y;
    if (at && at.opt >= 0 && at.opt !== T.seen) T.at = Math.min(at.opt, T.picks.length - 1); T.seen = at ? at.opt : -1;
    let got = -1; if (press && T.age > 0.15) got = T.at; if (tap && at && at.opt >= 0 && at.opt < T.picks.length) got = at.opt; if (back && T.hub) got = T.picks.length - 1;
    if (got < 0) return;
    const p = T.picks[got]; say('pick', { kind: p.kind, words: plain(p.text) }); T.picks = null; T.mine = plain(p.text); T.wait = 0.5; T.age = 0; T.text = p.kind === 'bye' ? T.text : T.text;
    for (const id of wordsIn(p.text)) give(w, id, say, 'me');
    if (!T.hub) { T.pc = p.to; T.go = 1; return; }
    if (p.kind === 'bye') { bye(w, say); return; }
    T.hub = false;
    if (p.kind === 'ask') w.flags[`did.${p.id}`] = 1;
    if (p.kind === 'come' && !w.flags[`ok.${T.who}`]) w.flags[`no.${T.who}`] = w.t + 20;
    if (p.kind === 'tell') { tell(w, T.who, p.word, say); }
    T.scene = p.id; T.pc = 0; T.go = 1; return;
  }
  if (T.wait > 0) { T.wait -= dt; if (T.wait <= 0 && T.go) { T.go = 0; run(w, say); } return; }
  // a line
  const full = plain(T.text).length, was = T.n; T.t += dt;
  if (T.n < full) { T.n = (press || tap) && T.t > 0.12 ? full : Math.min(full, T.n + n.chars * (w.quick ? 2.4 : 1) * dt); if (Math.floor(T.n) > Math.floor(was)) w.mouth = T.by; if (T.n < full) return; press = tap = false; }
  if (!T.taken) { T.taken = T.text; for (const id of wordsIn(T.text)) give(w, id, say, T.by); }
  if (T.taken !== T.text) { T.taken = T.text; for (const id of wordsIn(T.text)) give(w, id, say, T.by); }
  const then = next(w), more = then === 'pick' || (then === 'end' && !w.folk[T.who]?.go && T.who !== 'me' && T.who !== 'table' && T.who !== 'cat' && !/idle|early/.test(T.scene ?? '') && options(w, T.who).length > 0 && w.phase === 'walk');
  if (more) { const keep = { by: T.by, text: T.text, n: T.n, mood: T.mood }; run(w, say); if (w.talk) Object.assign(w.talk, keep); if (w.talk) w.talk.age = 0; return; }
  if (press || tap) { T.mine = null; run(w, say); }
}
function tell(w, who, id, say) {
  w.told[`${who}:${id}`] = 1; say('told', { who, id });
  const from = WORDS[id].from;
  if (WORDS[id].secret && from && from !== who && from !== 'emil') { w.flags[`leak.${id}`] = 1; }
  if (id === 'mender' || id === 'ghost') if (who !== 'ilya') w.flags.noticed = 1;
  if (id === 'kettle' && Object.keys(w.told).filter((k) => k.endsWith(':kettle')).length >= 5) w.flags['told.kettle.all'] = 1;
  if (w.flags['told.kettle.all']) w.flags.confessed = 1;
}

/** What a press would do here. */
export function around(w) {
  const me = w.me, a = spot(me); if (w.phase !== 'walk') return null; let best = null, low = 34; const wanted = quest(w).who;      // of two who stand together, the one the story waits for
  const L = w.folk.emil; if (L.place === 'lift' && me.s !== null && me.f === 2 && me.s > 0.05 && me.s < 0.85) return { who: 'emil', kind: 'talk' };
  for (const k in w.folk) { const p = w.folk[k]; if (p.place === 'away' || p.place === 'lift' || p.go) continue; const b = spot(p); if (Math.abs(b.y - a.y) > 30) continue; const own = ROOMS[p.place]; if (own && own.f === me.f && !w.open[p.place]) continue; const d = Math.abs(b.x - a.x); if (d > 34) continue; const far = d - (k === wanted ? 20 : 0); if (far < low) { low = far; best = { who: k, kind: 'talk' }; } }
  if (!best && me.s === null && me.f < 4) for (const side of [-1, 1]) { const r = roomAt(me.f, side); if (!w.open[r] && ROOMS[r].who && a.x * side > 14) best = { who: ROOMS[r].who, kind: 'knock' }; else if (r === 'room' && !w.open.room && a.x > 14) best = { who: 'ninth', kind: 'try' }; }
  if (!best && w.cat.v === 0 && w.cat.s === null && w.cat.f === me.f && me.s === null && Math.abs(w.cat.x - me.x) < 18) best = { who: 'cat', kind: 'pet' };
  return best;
}
function walk(w, { st, at, tap, press, n, dt, say }) {
  const me = w.me, was = spot(me), up = 1 / n.up; let sent = null;
  if (tap && at) {
    const f = Math.min(w.phase === 'carry' ? 5 : 4, floorAt(at.y)), P = pickAt(w, at);
    me.go = P ? P : { f, x: Math.max(-OUT + 10, Math.min(OUT - 10, at.x)), s: null };
    if (!P && f < 4 && Math.abs(me.go.x) > 46 && !passable(w, f, Math.sign(me.go.x))) { const r = roomAt(f, Math.sign(me.go.x)); me.go = { f, x: Math.sign(me.go.x) * 36, s: null, who: ROOMS[r].who ?? 'ninth' }; }
    say('to', { x: me.go.x ?? 0, f });
  }
  const onStairs = me.s; me.rest = Math.max(0, (me.rest ?? 0) - dt);
  if (st.len > 0.25) {
    me.go = null; const run = n.run;
    if (me.s !== null) { const want = -st.y + st.x * dir(me.f); if (Math.abs(want) > 0.2) climb(me, Math.sign(want), dt, up); else me.v = 0; if (me.s !== null && Math.abs(want) > 0.2 && want < 0) me.slide = 1; else me.slide = 0; }
    else if (Math.abs(st.y) > 0.55 && Math.abs(st.y) > Math.abs(st.x)) { const top = w.phase === 'carry' ? 5 : 4, can = st.y < 0 ? me.f < top : me.f > 0; if (can && me.rest > 0) me.v = 0; else if (can) { const fx = foot(me.f); if (Math.abs(me.x - fx) > 2) slideX(me, fx, dt, run * 1.15); else if (st.y < 0) me.s = 0.001; else { me.f -= 1; me.s = 0.999; } } else me.v = 0; }
    else { me.x += st.x * run * dt; me.v = st.x * run; me.face = Math.sign(st.x) || me.face; me.slide = 0; const before = me.x; fence(w, me); if (before !== me.x) { me.v = 0; } }
  } else if (me.go) {
    const before = me.s; if (travel(me, me.go, dt, up, n.run * 1.1)) { const g = me.go; me.go = null; if (g.who) { press = true; sent = g.who; } }
    me.slide = me.s !== null && before !== null && me.s < before ? 1 : 0;
    if (me.go && me.s === null) { const x = me.x; fence(w, me); if (x !== me.x) { me.go = null; me.v = 0; } }
  } else {
    // let go a little past a landing, and you are on it: nobody means to stand on the second step
    me.v = 0; me.slide = 0; const lift = me.f === 2 && w.folk.emil.place === 'lift', near = lift ? 0.1 : 0.3;
    if (me.s !== null && (me.s < near || me.s > 0.7)) climb(me, me.s < near ? -1 : 1, dt, up * 0.8);
  }
  if (onStairs !== null && me.s === null) me.rest = 0.13;      // and each landing holds you for a breath
  const now = spot(me), gone = Math.hypot(now.x - was.x, now.y - was.y); w.paced = (w.paced ?? 0) + gone; if (w.paced > (me.slide ? 60 : 17)) { w.paced = 0; say(me.slide ? 'slide' : 'foot', { f: me.f, stairs: me.s !== null }); }
  w.near = around(w); if (sent && w.near && w.near.kind === 'talk' && w.folk[sent] && w.near.who !== sent && Math.abs(spot(w.folk[sent]).x - me.x) < 40) w.near = { who: sent, kind: 'talk' }; const first = w.near?.who === 'emil' && !w.flags['met.emil'] && w.phase === 'walk' && me.s < 0.62;      // he hears you coming
  if ((press || first) && w.near) meet(w, w.near, say);
}
function meet(w, near, say) {
  if (near.kind === 'knock') { say('knock', { who: near.who }); const p = w.folk[near.who]; p.go = { f: p.f, x: Math.sign(p.x) * 66, s: null }; w.me.x = Math.sign(p.x) * 35; w.me.face = Math.sign(p.x); w.knock = { who: near.who, t: 0 }; talkTo(w, near.who, say); w.talk.wait = 0.75; w.talk.hold = 1; }
  else if (near.kind === 'pet') { w.pet = (w.pet % 4) + 1; say('purr'); w.talk = { who: 'cat', scene: null, pc: 0, by: null, mood: 'plain', text: '', n: 0, t: 0, wait: 0, mine: null, picks: null, at: 0, hub: false, age: 0 }; startScene(w, `cat pet${w.pet}`, say); }
  else if (near.kind === 'try') { say('locked'); give(w, 'room', say, null); w.note = { t: w.t, say: 'Locked. There’s no name on it.' }; }
  else { w.me.go = null; if (near.who === 'emil' && w.folk.emil.place === 'lift') { w.me.s = 0.2; } else { const p = w.folk[near.who], d = p.x - w.me.x; if (Math.abs(d) < 24) w.me.x = p.x - (Math.sign(d) || 1) * 26; fence(w, w.me); } talkTo(w, near.who, say); }
}
/** What was tapped: somebody, a door, the lift, or just a place. */
function pickAt(w, at) {
  const L = w.folk.emil; if (L.place === 'lift' && Math.abs(at.x) < 24 && Math.abs(at.y + 270) < 42) return { f: 2, s: 0.2, x: 0, who: 'emil' };
  let best = null, low = 26; for (const k in w.folk) { const p = w.folk[k], b = spot(p); if (p.place === 'away' || p.place === 'lift' || (w.open[p.place] === undefined && p.place !== 'roof' && ROOMS[p.place])) continue; const d = Math.abs(at.x - b.x) + Math.max(0, Math.abs(at.y - (b.y - 28)) - 34) * 2; if (d < low) { low = d; best = { f: p.f, x: b.x + (b.x > 0 ? -28 : 28), s: null, who: k }; } }
  if (!best && w.cat.s === null && Math.abs(at.x - w.cat.x) < 14 && Math.abs(at.y + w.cat.f * H + 8) < 16) best = { f: w.cat.f, x: w.cat.x - 10, s: null, who: 'cat' };
  return best;
}
function crank(w, press, n, dt, say) {
  const me = w.me, a = travel(me, { f: 0, x: 13, s: null }, dt, 1 / n.up, n.run); me.face = -1; if (a) me.v = 0;
  if (press && a) { w.lift.turns++; w.push = 1; say('crank', { n: w.lift.turns }); }
  w.push = Math.max(0, (w.push ?? 0) - dt * 3); w.lift.y += (2.5 - 0.5 * (w.lift.turns / TURNS) - w.lift.y) * Math.min(1, dt * 5); w.folk.emil.s = Math.max(0, w.lift.y - 2);
  if (w.lift.turns >= TURNS && w.lift.y < 2.02) { w.lift.y = 2; w.flags.up = 1; w.phase = 'walk'; Object.assign(w.folk.emil, { f: 2, s: null, x: 6, place: 'landing', face: 1 }); w.folk.odile.go = { f: 0, x: HOME.odile[1], s: null }; say('out'); }
}
function sign(w, press, dt, say) {
  if (w.queue.length) { if (w.clock > 0.85) { w.clock = 0; const who = w.queue.shift(); w.names.push(who); say('sign', { who }); } return; }
  if (!w.names.includes('me')) { if (press && w.clock > 0.4) { w.names.push('me'); w.clock = 0; say('sign', { who: 'me' }); } return; }
  if (w.clock > 1.8) { w.page = false; group(w, 'table signed', say); w.phase = 'table2'; }
}
function beam(w, press, dt, say) {
  const B = w.beam; if (press) { B.speed = Math.min(1.5, B.speed + 0.24); B.on = Math.min(1, B.on + 0.14); w.push = 1; say('turnlamp', { n: B.on }); }
  w.push = Math.max(0, (w.push ?? 0) - dt * 3); const was = B.turn; B.turn += B.speed * dt; if (B.on < 1) B.speed = Math.max(0, B.speed - dt * 0.12); else B.speed += (0.62 - B.speed) * dt;
  if (Math.floor(B.turn / Math.PI) !== Math.floor(was / Math.PI)) say('sweep', { on: B.on });
  if (B.on >= 1 && !w.flags.lit) { w.flags.lit = 1; w.clock = 0; say('lit'); }
  if (w.flags.lit && w.clock > 4) { w.phase = 'lit'; group(w, 'roof lit', say); }
}
function fade(w, dt, say) {
  const F = w.fade, was = F.t; F.t += dt; w.beam.turn += w.beam.speed * dt;
  if (was < 0.9 && F.t >= 0.9 && F.to === 'door') {
    w.dawn = 1; w.phase = 'door'; w.card = null;
    for (const k of ['odile', 'emil', ...SIX]) { const p = w.folk[k]; if (p.place === 'roof') Object.assign(p, { place: 'room', f: 2, x: SEAT[k], s: null, go: null, v: 0, face: -1 }); }
    Object.assign(w.me, { f: 2, x: SEAT.me, s: null, v: 0, face: 1, go: null }); w.folk.mara.place = 'room'; Object.assign(w.folk.mara, { f: 2, x: 38, s: null, go: null, face: 1 }); say('chapter', { n: 5 }); w.chapter = 5; w.card = { n: 5, t: 0 };
  }
  if (F.t > 2.6) { w.fade = null; group(w, 'door mara', say); }
}
const BARKS = [
  ['cranking & !up', 'emil', 'It moved! It MOVED!'], ['cranking & !up', 'emil', 'Is it meant to creak?'],
  ['pair', 'teo', 'From the top!'], ['pair', 'hettie', 'You rushed it again.'], ['pair', 'teo', 'Bravo, madam!'], ['at.ilya', 'timur', 'HA! And THEN what?'], ['at.ilya', 'ilya', 'No, you first.'], ['at.juno', 'juno', 'What’s this lever?'], ['at.juno', 'rook', 'Careful, Captain.'], ['at.juno', 'rook', 'Eighteen miles. Easy.'],
  ['jar.home', 'timur', 'Good morning, Grandfather!'], ['open.timur', 'timur', 'One hundred and twelve!'], ['open.odile', 'odile', 'Feet!'], ['open.juno', 'juno', 'Log book. Still night.'], ['open.hettie', 'hettie', 'I heard that!'], ['open.teo', 'teo', 'And one, and two…'], ['open.ilya', 'ilya', 'Sorry.'], ['met.emil & !up', 'emil', 'L, M, N, O…'], ['met.emil & !up', 'emil', 'Still here!'], ['met.emil & !up', 'emil', 'Good evening, cat.'], ['room.open', 'odile', 'Elbows!'], ['room.open', 'emil', 'Is this chair anybody’s?'], ['open.rook', 'rook', 'All’s well.'],
];
function others(w, dt, rng, n) {
  for (const k in w.folk) { const p = w.folk[k]; if (!p.go) { p.v = 0; continue; } if (travel(p, p.go, dt, 0.8, k === 'timur' || k === 'juno' ? 74 : 60)) { p.go = null; p.v = 0; p.face = p.place === 'room' ? (p.x > 130 ? -1 : 1) : p.x > 0 ? -1 : 1; if (w.knock?.who === k) { p.face = -Math.sign(p.x); w.knock = null; } } }
  const c = w.cat; if (c.go) { if (travel(c, c.go, dt, 0.9, 52)) { c.go = null; c.v = 0; c.wait = rng.range(5, 13); } }
  else if (!(w.talk?.who === 'cat')) { c.wait -= dt; if (c.wait < 0) { const f = rng.int(5), doors = [-1, 1].filter((s) => f < 4 && w.open[roomAt(f, s)]), s = doors.length && rng.chance(0.75) ? rng.pick(doors) : 0; c.go = { f, x: s ? s * rng.range(74, 190) : rng.range(-36, 36), s: null }; } }
  if (w.bark) { w.bark.t += dt; if (w.bark.t > 2.6) w.bark = null; }
  if ((w.phase === 'walk' || w.phase === 'crank') && !w.talk) { w.barkIn -= dt; if (w.barkIn < 0) { const can = BARKS.filter(([c1, who]) => (w.phase !== 'crank' || (who === 'emil' && c1.startsWith('crank'))) && holds(w, c1) && !w.folk[who].go && w.near?.who !== who); w.barkIn = rng.range(3.5, 7); if (can.length) { const [, who, words] = rng.pick(can); w.bark = { who, words, t: 0 }; } } } else w.bark = null;
}
export function result(w) {
  const f = w.flags, secrets = Object.values(OWN).flat().concat('letters'), heard = secrets.filter((s) => w.words.includes(s)), told = heard.filter((s) => f[`leak.${s}`]);
  const signers = w.names.filter((k) => k !== 'cat').length, left = [];
  if (!f.pair) left.push('Two people on the left are still banging at each other');
  if (!f['jar.home']) left.push('Something behind the buttons growls, and the baker weeps');
  if (!w.words.includes('mender')) left.push('Nobody knows who the ghost is');
  if (!f['ok.ilya']) left.push('Ilya caught the first tram');
  if (!w.words.includes('dark')) left.push('The captain’s lamp is afraid of something');
  if (!w.words.includes('sold')) left.push('What Odile carries up and down the stairs');
  if (catNames(w) < 8) left.push(`The cat has ${8 - catNames(w)} more ${8 - catNames(w) === 1 ? 'name' : 'names'}`);
  if (!f['told.kettle.all'] && !f.confessed) left.push('You never said a word about the kettle');
  return { won: true, score: Object.keys(w.told).length, names: signers, told: Object.keys(w.told).length, all: TELLS, kept: heard.length - told.length, spilled: told.length, cats: catNames(w), left, me: f.me, page: [...w.names] };
}

// ---- players made of code ----
export const bots = {
  /** Goes where the story points, and says the first thing that helps. */
  able(w, me, { t, memory: m }) {
    const out = {}, tick = Math.floor(t * 5) % 2;
    if (w.talk) {
      const T = w.talk; if (!T.picks) return { act: tick }; if (T.age < 0.8) return {};
      let want = 0; if (T.hub) { const go = ['come', 'ask', 'tell']; want = T.picks.findIndex((p) => /start$|crank$|key$/.test(p.id)); if (want < 0) want = T.picks.findIndex((p) => go.includes(p.kind)); const n = Object.keys(w.told).length; if (m.with !== T.who) { m.with = T.who; m.from = n; } if (want < 0 || (n - m.from > 5 && w.chapter < 4 && !T.picks.some((p) => p.kind === 'come' || p.word === 'crank'))) want = T.picks.length - 1; }
      else want = (T.text.length + T.picks.length) % T.picks.length;
      if (T.at === want) return { act: tick }; return { move: [0, Math.floor(t * 6) % 2 ? Math.sign(want - T.at) : 0] };
    }
    if (['kettle', 'dark', 'crank', 'sign', 'beam'].includes(w.phase)) return { act: tick };
    if (w.phase !== 'walk' && w.phase !== 'carry') return out;
    const Q = quest(w); let f, x, s = null;
    if (Q.f !== undefined) { f = Q.f; x = Q.x; } else if (Q.who === 'emil' && w.folk.emil.place === 'lift') { f = 2; s = 0.2; x = 0; } else if (Q.who) { const p = w.folk[Q.who]; f = p.f; const r = p.place; x = ROOMS[r] && !w.open[r] ? Math.sign(p.x) * 36 : p.x - Math.sign(p.x || 1) * 24; } else return out;
    const a = w.me; if (w.near?.who === Q.who && Q.who) return { act: tick };
    if (a.s !== null) return { move: [0, a.f > f || (a.f === f && s !== null && a.s > s) || (a.f === f && s === null) ? 1 : -1] };
    if (a.f !== f || s !== null) return { move: [0, a.f > f ? 1 : -1] };
    return Math.abs(a.x - x) < 5 ? { act: tick } : { move: [Math.sign(x - a.x), 0] };
  },
  idle: () => ({}),
};
