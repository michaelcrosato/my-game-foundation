// The same game again: links, the day, the bests and the ghost. A ghost is only worth something if it is exactly the play it was.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { standIn } from '../tools/lib/stand-in.mjs';
import { App } from '../base/app.js';
import { Match, hashOf } from '../base/match.js';
import { Tape, Ghost } from '../base/tape.js';
import { makeRng } from '../base/rng.js';
import { ghostOf, offersAsked, sends } from '../tools/lib/again.mjs';
import { loadGame, gameDir } from '../tools/lib/open.mjs';
import bare from './fixtures/bare.js';

/** One visit to the page, as in keep.test.mjs. */
const visit = async (game, { box = new Map(), stamp = 'one', hash = '', href = 'https://play.example/bare.html?from=mail' } = {}) => {
  const env = await standIn({ w: 1280, h: 720 }); env.location = { search: '', href: href + hash, hash }; env.warned = []; env.console = { warn: (t) => env.warned.push(t), error: () => {} };
  env.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
  const app = new App(game, { env, root: env.root, stamp }); app.byHand = true; await app.open(); return { env, app, box };
};
// A race: how far you get along x in as few steps as it takes. The dice lay out the course, and a jump that the dice like pushes you on.
const race = {
  ...bare, id: 'race', options: { size: 1, hard: false }, tries: [{ size: 2 }], linger: 0.1, seats: { most: 2 }, bests: { time: ['low', (r) => r.won && r.seconds], jumps: 'high', plain: ['any', (r) => r.jumps === 0], wins: ['sum', (r) => r.won] }, ghost: 'time',
  show: async () => ({ on: {}, draw() {} }),
  begin: ({ rng }) => ({ at: 0, jumps: 0, lucky: rng.int(50), turn: 0, held: 0, aim: 0 }),
  step(w, { seats: [s], rng, dt, t, options, say, end }) {
    w.at += s.stick('move').x * dt * 10 * (1 + 0.1 * Math.sin(w.turn)); w.turn += s.look('look').x; w.held += s.held('jump'); if (s.released('fire')) w.aim += s.value('jump') + 1;
    if (s.pressed('jump')) { w.jumps++; w.at += rng() + w.lucky / 1000; say('jump', { power: w.at }); }
    if (w.at > 20 * options.size) end({ won: true, jumps: w.jumps }); else if (t > 30) end({ won: false, jumps: w.jumps });
  },
};
/** The same course every time: no dice. */
const still = { ...race, id: 'still', begin: () => ({ ...race.begin({ rng: { int: () => 3 } }) }), step: (w, c) => race.step(w, { ...c, rng: () => 0.5 }) };
/** Runs to the end at that speed, and on to the end screen. */
const run = ({ env, app }, speed = 1, jumps = 0) => { let n = 0; while (app.screen === 'play' && n++ < 3000) { const t = app.match?.tick ?? 0; app.devices.seats[0].want({ move: [speed, 0], jump: jumps && t % 40 < 4 && t < jumps * 40 ? 1 : 0 }); env.run(app); } app.devices.seats[0].want({}); return app.screen; };
const at = (day, f) => { mock.timers.enable({ apis: ['Date'], now: new Date(...day) }); return Promise.resolve().then(f).finally(() => mock.timers.reset()); };

// ---- the tape ----
/** Somebody wild on every device: sticks, triggers, taps shorter than a step, a mouse, a thumb, menus in between. */
function wild(env, app, rng, steps) {
  const pad = env.pad(0); let held = {};
  for (let i = 0; i < steps; i++) {
    const p = Math.floor(i / 90) % 4;
    if (p === 0) { if (i % 7 === 0) for (const k of ['KeyW', 'KeyD', 'KeyS', 'Space', 'KeyF']) if (rng() < 0.4) { held[k] = !held[k]; env.key(k, held[k]); } if (rng() < 0.1) { env.key('Space', false); env.key('Space'); held.Space = true; } if (rng() < 0.1) { env.key('KeyC'); env.key('KeyC', false); } if (rng() < 0.5) env.mouse.by(rng.range(-9, 9), rng.range(-9, 9)); }
    else if (p === 1) { pad.stick('L', rng.range(-1, 1), rng.range(-1, 1)).stick('R', rng.range(-1, 1), 0).set(7, rng()).set(0, rng() < 0.2 ? 1 : 0); }
    else if (p === 2) { if (i % 30 === 0) env.finger.down(5, 100, 500); else env.finger.move(5, 100 + rng.range(-60, 60), 500 + rng.range(-60, 60)); }
    else if (i % 45 === 0) { app.pause(); env.run(app, 3); app.resume(); } else if (rng() < 0.2) env.key('KeyD', rng() < 0.5);
    env.run(app);
  }
}
test('a tape is the play: whatever is pressed on whatever device, its ghost is in the same place at every step', async () => {
  for (const seed of [1, 2, 3]) {
    const v = await visit({ ...race, step(w, c) { race.step(w, { ...c, end() {} }); if (c.tick === 1500) c.end({ won: true }); } }); v.app.play({ seed }); const { tape, match } = v.app, hashes = [];
    const step = v.app.step.bind(v.app); v.app.clock.step = () => { step(); hashes[match.tick] = match.hash(); };
    wild(v.env, v.app, makeRng(seed), 1700); assert.ok(match.result, 'it ended'); assert.equal(tape.steps, match.tick); assert.ok(match.world.jumps > 20 && match.world.aim && match.world.turn, 'and all of it was used');
    const back = Tape.from(tape.text, v.app.actions), g = new Ghost(v.app.game, back, { seed, options: race.options }); assert.equal(back.text, tape.text);
    for (let t = 1; t <= tape.steps; t++) { g.follow(t); assert.equal(g.match.hash(), hashes[t], `seed ${seed}, step ${t}`); } assert.equal(g.lost, false); assert.equal(g.done, true); assert.deepEqual(v.app.errors, []);
  }
});
test('aiming, pointing and what the pointer means in the world are on the tape too', async () => {
  const seen = [], game = { ...bare, show: race.show, actions: { point: { kind: 'point', mouse: true, pad: 'left', touch: { tap: true }, say: 'Point' }, aim: { kind: 'aim', mouse: true, pad: 'right', touch: 'stick', say: 'Aim' }, gas: { keys: ['KeyW'], pad: ['Pad7'], touch: { auto: 'by itself' }, say: 'Go' } },
    begin: () => ({ x: 0, y: 0, n: 0 }), step(w, { seats: [s] }) { const p = s.point('point'), a = s.aim('aim', w.x, w.y); w.x += p.at?.x ?? p.x; w.y += (p.at?.z ?? 0) * 0.01 + p.y; if (p.at?.on === 'shelf, left') w.n += 0.5 + (p.at.of?.[1] ?? 0); if (a) w.n += a.x + a.y * 2; w.n += s.auto('gas') ? 100 : s.value('gas'); w.d = s.device; }, ghost: true };
  const v = await visit(game), { env, app } = v, rng = makeRng(4); app.play({ seed: 1 }); const { tape, match } = app, seat = app.devices.seats[0];
  for (let i = 0; i < 700; i++) { if (i === 100) seat.project = (x, y) => ({ x: x * 20 - 10, z: y * 11 + i * 0.013 }); if (i === 200) seat.project = (x, y) => ({ x, z: y, on: i % 50 < 20 ? 'shelf, left' : null, of: [1, y > 0.5 ? 2 : 3] }); if (i === 300) seat.project = () => null; if (i < 400 && i % 3) env.mouse.move(rng.range(0, 1280), rng.range(0, 720)); if (i >= 400 && i < 550) env.pad(0).stick('L', rng.range(-1, 1), 0.3).stick('R', 0.7, rng.range(-1, 1)); if (i === 550) env.finger.down(3, 900, 400); if (i > 550) env.finger.move(3, 900 + i % 50, 400); env.run(app); seen.push(match.hash()); }
  const g = new Ghost(game, Tape.from(tape.text, app.actions), { seed: 1 }); g.open = true; for (let i = 0; i < 700; i++) { g.follow(i + 1); assert.equal(g.match.hash(), seen[i], `step ${i}`); }
  // a place that can't be written down costs the ghost, not the play
  seat.project = () => ({ x: 1, y: 2, thing: () => 3 }); env.mouse.move(5, 5); env.run(app, 3); assert.equal(app.tape, null); assert.match(env.warned[0], /No ghost of this play: seat\.project/); assert.equal(app.match.tick, 703); assert.deepEqual(app.errors, []);
});
test('a tape is small, and one that is torn, from another kind or endless is refused', () => {
  const t = new Tape({ jump: { name: 'jump', kind: 'button' }, move: { name: 'move', kind: 'stick' } }), data = (i, x) => ({ data: { d: 'keys', h: 0, b: i < 20 ? { jump: [1, i ? 0 : 1, 0, 1, 0] } : {}, s: x ? { move: [x, 0] } : {}, l: {}, a: {}, p: {} } });
  for (let i = 0; i < 3600; i++) { t.hear(0, data(i % 60, i % 120 < 60 ? 1 : 0)); t.heard([]); } assert.ok(t.text.length < 440, `a minute of 60 jumps and 60 changes of direction: ${t.text.length} letters`); assert.match(t.text, /^[\w-]+$/);
  for (const bad of ['', 'A', t.text.slice(0, -4), `${t.text}AAAA`, 'AgEB', t.text.slice(4), '____________', '%%%']) assert.throws(() => Tape.from(bad, { jump: { name: 'jump', kind: 'button' } }), undefined, bad);
});

// ---- bests ----
test('the base keeps the bests of each level and says what was beaten: low, high, once and added up', async () => {
  const a = await visit(race); a.app.play({ options: { size: 1 } }); assert.deepEqual(a.app.best(), { plays: 0 }); assert.equal(run(a, 0.5), 'over'); const first = a.app.best();
  assert.deepEqual(Object.keys(a.app.beat), ['time', 'jumps', 'plain']); assert.equal(a.app.beat.time.was, undefined); assert.equal(first.time, a.app.data.seconds); assert.equal(first.wins, 1); assert.equal(first.plain, true); assert.equal(first.plays, 1);
  a.app.again(); assert.deepEqual(a.app.beat, {}, 'a new play has beaten nothing yet'); run(a, 1, 3); assert.equal(a.app.beat.time.was, first.time); assert.ok(a.app.beat.time.now < first.time); assert.equal(a.app.best().jumps, 3); assert.equal(a.app.best().wins, 2); assert.equal(a.app.beat.plain, undefined);
  a.app.again(); run(a, 0.4); assert.deepEqual(a.app.beat, {}); assert.equal(a.app.best().plays, 3); a.app.play({ options: { size: 2 } }); assert.deepEqual(a.app.best(), { plays: 0 }, 'another level'); run(a, 0.001); assert.equal(a.app.best().time, undefined, 'a play that was lost has no time');
  const b = await visit(race, { box: a.box }); assert.equal(b.app.best({ size: 1 }).wins, 3); assert.equal(b.app.best({}).wins, 3, 'the usual options needn\'t be named'); assert.equal(b.app.best({ size: 2 }).plays, 1); assert.deepEqual(b.app.best({ size: 3 }), { plays: 0 });
});
test('a game that names no bests has its score, and bests.by says what tells levels apart', async () => {
  const plain = { ...race, bests: undefined, ghost: undefined, score: (r) => r.jumps * 10 }, a = await visit(plain); a.app.play(); run(a, 1, 2); assert.equal(a.app.best().score, 20); assert.equal(a.app.tape, null);
  const by = { ...race, bests: { by: ['size'], jumps: 'high' }, ghost: undefined }, b = await visit(by); b.app.play({ options: { size: 2, sum: 17 } }); run(b, 1, 2); assert.equal(b.app.best({ size: 2 }).jumps, 2); assert.equal(b.app.best({ size: 2, sum: 90 }).jumps, 2); await assert.rejects(visit({ ...race, ghost: 'flies' }), /no such best/);
});
test('bests from an older save are taken in where they are better', async () => {
  const { app } = await visit(race); app.ledger.take({ size: 2 }, { time: 12, jumps: 4, wins: 9 }); app.ledger.take({ size: 2 }, { time: 13, jumps: 5 }); assert.deepEqual(app.best({ size: 2 }), { plays: 0, time: 12, jumps: 5 });
});
test('the demo, a view, a robot at the controls and a play with other numbers beat nobody', async () => {
  const v = await visit(race), { env, app } = v; app.startDemo(); env.run(app, 200); app.endDemo(); await app.openView('over'); assert.deepEqual(app.beat, {}); app.play({}); env.__game.robot('able'); env.run(app, 400); assert.equal(app.screen, 'over'); assert.equal(app.best().plays, 0);
  app.play({}); app.setNumber('speed', 4); run(v); assert.equal(app.best().plays, 0); app.resetNumbers(); app.play({}); run(v); assert.equal(app.best().plays, 1);
});

// ---- the ghost ----
test('the best play runs along as a ghost, at the same step, in a world of its own', async () => {
  const v = await visit(race), { env, app } = v; app.play({ seed: 5 }); assert.equal(app.ghost, null, 'nobody was here before'); run(v, 0.6, 4); const t1 = app.data.seconds;
  app.again(true); const g = app.ghost; assert.ok(g); assert.ok(Math.abs(g.seconds - t1) < 0.02); env.run(app, 60); assert.equal(g.tick, app.match.tick); assert.ok(g.world.at > 3 && app.match.world.at === 0, 'it runs while I stand'); assert.equal(g.own, true);
  run(v, 1); assert.ok(app.beat.time); app.again(true); assert.ok(app.ghost.seconds < t1, 'and the better play takes its place'); run(v, 0.3); app.again(true); assert.ok(app.ghost.seconds < t1, 'a worse one doesn\'t'); app.quit(); assert.equal(app.ghost, null);
  app.play({ seed: 6 }); assert.equal(app.ghost, null, 'another seed is another course'); const later = await visit(race, { box: v.box }); later.app.play({ seed: 5 }); assert.ok(later.app.ghost, 'it is there next time'); later.env.run(later.app, 30); later.app.show.on = {}; run(later, 0.5); assert.deepEqual(later.app.errors, []); assert.deepEqual(later.env.warned, []);
});
test('a seed that chance picked is remembered until the next play, and kept once it is played again', async () => {
  const v = await visit(race), { app, box } = v, tapes = () => [...box.keys()].filter((k) => k.includes(':tape ')).length; app.play(); run(v); assert.equal(tapes(), 0); app.again(true); assert.ok(app.ghost); assert.equal(tapes(), 1); app.quit(); for (let i = 0; i < 20; i++) { app.play({ seed: `s${i}` }); run(v); } assert.equal(tapes(), 16); app.play({ seed: 's0' }); assert.equal(app.ghost, null, 'the oldest go'); app.play({ seed: 's19' }); assert.ok(app.ghost);
});
test('where the rules roll no dice, every play of a level races its best, whatever the seed', async () => {
  const v = await visit(still), { app } = v; app.play({ options: { size: 2 } }); run(v); app.again(); assert.ok(app.ghost); app.play({}); assert.equal(app.ghost, null); const later = await visit(still, { box: v.box }); later.app.play({ options: { size: 2 } }); assert.ok(later.app.ghost);
});
test('a ghost from other rules, buttons or numbers is dropped without a word, and one that goes astray is let go', async () => {
  const v = await visit(race); v.app.play({ seed: 5 }); run(v, 0.4); const box = () => new Map(v.box);
  for (const [what, game, more] of [['another build', race, { stamp: 'two' }], ['other numbers', { ...race, numbers: { ...race.numbers, speed: 9 } }], ['other buttons', { ...race, actions: { ...race.actions, sing: { keys: ['KeyP'], pad: ['Pad2'], touch: { size: 'mid' }, say: 'Sing' } } }]]) { const w = await visit(game, { box: box(), ...more }); w.app.play({ seed: 5 }); assert.equal(w.app.ghost, null, what); assert.equal(w.app.best({}).plays, 1, 'the best stays'); assert.deepEqual(w.env.warned, []); }
  let more = 0; const odd = { ...race, step(w, c) { race.step(w, c); w.at += more; if (w.at > 3 && !w.said) { w.said = 1; c.say('three'); } } }, a = await visit(odd, { box: new Map() }); a.app.play({ seed: 5 }); run(a, 0.3); more = 0.02; a.app.again(true); assert.ok(a.app.ghost); a.env.run(a.app, 700); assert.equal(a.app.ghost, null); assert.match(a.env.warned[0], /went astray at \d/); a.app.play({ seed: 5 }); assert.equal(a.app.ghost, null, 'and it is gone for good');
});
test('a play that was left and taken up again still becomes a ghost, and its own ghost catches up', async () => {
  const v = await visit(race); v.app.play({ seed: 5 }); run(v, 0.4, 5); v.app.play({ seed: 5 }); for (let i = 0; i < 70; i++) { v.app.devices.seats[0].want({ move: [0.7, 0], jump: i % 20 < 5 ? 1 : 0 }); v.env.run(v.app); } v.env.hide(true);
  const b = await visit(race, { box: v.box }); assert.equal(b.app.goOn(), true); b.env.run(b.app, 3); assert.equal(b.app.ghost.tick, 70); assert.equal(b.app.tape.steps, 70); b.app.resume(); run(b, 0.8); assert.ok(b.app.beat.time); const mine = b.app.match.hash(), n = b.app.match.tick;
  b.app.again(true); while (!b.app.ghost.done) b.env.run(b.app); assert.equal(b.app.ghost.lost, false); assert.equal(b.app.ghost.match.hash(), mine); assert.equal(b.app.ghost.tick, n); assert.deepEqual(b.env.warned, []);
});
test('a setting that changes the world costs the ghost of that play, and nothing else', async () => {
  const v = await visit({ ...race, settings: [{ id: 'flip', say: 'Flip', start: false }], onSetting(id, on, app) { if (id === 'flip' && app.match) app.match.world.lucky += 1; } }), { env, app } = v; app.play({ seed: 5 }); env.run(app, 20); app.set('volume', 0.3); assert.ok(app.tape); app.set('flip', true); assert.equal(app.tape, null); run(v); assert.equal(app.best().plays, 1); app.again(true); assert.equal(app.ghost, null);
});
test('a view can be looked at with a ghost, a link, a day and bests, and none of it is written down', async () => {
  const v = await visit({ ...race, bots: { ...race.bots, slow: () => ({ move: [0.3, 0] }) }, views: { raced: { seed: 3, bot: 'able', seconds: 1.5, ghost: 'slow' }, sent: { screen: 'title', asked: { seed: 9, ghost: { seconds: 61 } }, best: { time: 70 }, days: { '2026-12-23': {}, '2026-12-22': {} } } } }), { app, box } = v, was = JSON.stringify([...box]);
  await app.openView('raced'); assert.equal(app.ghost.tick, app.match.tick); assert.ok(app.ghost.world.at < app.match.world.at && app.ghost.world.at > 2); await app.openView('sent'); assert.equal(app.asked.seed, 9); assert.equal(app.best().time, 70); assert.equal(app.daily().row, 2); assert.equal(app.daily().day, '2026-12-24'); assert.equal(JSON.stringify([...box]), was); app.play({}); assert.equal(app.asked, null);
});

// ---- links ----
test('a link starts the very same challenge somewhere else, and says nothing of who sent it', async () => {
  const a = await visit(race); assert.equal(a.app.link(), 'https://play.example/bare.html', 'before any play: the game itself'); a.app.play({ options: { size: 2, hard: false, name: 'Kim' } }); a.env.run(a.app, 5);
  const url = a.app.link(); assert.match(url, /^https:\/\/play\.example\/bare\.html#\/\d+\/size=2$/); const b = await visit(race, { hash: url.slice(url.indexOf('#')) }); assert.equal(b.app.screen, 'title'); assert.equal(b.app.asked.options.size, 2); assert.equal(b.app.asked.played, false);
  b.env.run(b.app, 2); assert.equal(b.app.ui.focus, 'asked', 'the title offers it first'); b.env.key('Enter'); b.env.run(b.app, 5); b.env.key('Enter', false); assert.equal(b.app.screen, 'play'); assert.equal(b.app.match.seed, a.app.match.seed); assert.equal(b.app.match.world.lucky, a.app.match.world.lucky); assert.equal(b.app.match.ctx.options.size, 2); assert.equal(b.app.asked.played, true); assert.equal(b.app.link(), url);
  b.app.quit(); b.env.location.hash = '#/7'; b.env.dispatchEvent(new Event('hashchange')); assert.equal(b.app.asked.seed, '7'); b.env.run(b.app, 2); assert.equal(b.app.ui.focus, 'asked'); assert.equal((await visit(race, { href: 'file:///home/kim/race.html' })).app.link(), null, 'a file is nowhere for anybody else'); assert.equal((await visit({ ...race, page: { address: 'https://x.example/r' } }, { href: 'blob:null/1' })).app.link({ seed: 'a b/c', options: {} }), 'https://x.example/r#/a%20b%2Fc');
});
test('options of any kind come through a link, and a link that is broken, foreign or poisoned is as good as none', async () => {
  const game = { ...race, tries: [{ have: ['forks'], word: 'x', none: null }] }, a = await visit(game), options = { have: ['a/b', 'c&d=ü'], word: '12', hard: true, none: 3 }, url = a.app.link({ seed: 'été', options }), b = await visit(game, { hash: url.slice(url.indexOf('#')) }); assert.equal(b.app.asked.seed, 'été'); assert.deepEqual(b.app.asked.options, options);
  const mean = { ...game, step(w, c) { if (c.options.size > 50) w.a.b.c = 1; if (c.options.size > 40) w.at = NaN; race.step(w, c); } };
  for (const hash of ['#', '#hello', '#/', '#/%E0%A4%A', '#/5/size=big', '#/5/size', '#/5/cheat=1', '#/5/__proto__=1', '#/5/size=99', '#/5/size=45', '#/5/size=99999999', '#/5/size=-1e99', `#/${'x'.repeat(65)}`, `#/5/${'x'.repeat(30000)}`, '#/5/have=3']) { const v = await visit(mean, { hash }); assert.equal(v.app.asked, null, hash.slice(0, 40)); assert.equal(v.app.screen, 'title'); assert.deepEqual(v.app.errors, []); }
  for (const hash of ['#/5//deadbeef/AAAA', `#/5//${b.app.ledger.stamp}/AAAA`, '#/5/size=1/a/b/c/d/e']) { const v = await visit(game, { hash }); assert.equal(v.app.asked.ghost, null); assert.equal(v.app.asked.seed, '5', 'the challenge is still one'); }
});
test('a ghost goes along when it is short enough, runs until it is beaten, and its time is known on the title', async () => {
  const a = await visit(race); a.app.play({}); run(a, 0.8, 4); const time = a.app.data.seconds, url = a.app.link({ ghost: true }); assert.ok(url.length < 300, `${url.length} letters`); assert.ok(a.app.link({ ghost: true, most: 60 }).length < 60, 'too long: without');
  const b = await visit(race, { hash: url.slice(url.indexOf('#')) }), { app } = b; assert.equal(app.asked.ghost.value, time); assert.ok(Math.abs(app.asked.ghost.seconds - time) < 0.02); app.play(app.asked); assert.equal(app.ghost.own, false); run(b, 0.5); app.play(app.asked); assert.equal(app.ghost.own, false, 'mine was slower'); run(b, 1); app.play(app.asked); assert.equal(app.ghost.own, true); run(b);
  const c = await visit(race, { hash: url.slice(url.indexOf('#')), stamp: 'newer' }); assert.equal(c.app.asked.ghost, null); assert.ok(c.app.asked.seed); assert.deepEqual(b.app.errors, []);
});
test('sharing takes the sheet on glass and the clipboard elsewhere, and never throws', async () => {
  const v = await visit(race), { env, app } = v, got = []; app.play({ seed: 5 }); const url = app.link(), nav = env.navigator, no = () => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
  assert.equal(await app.share({ text: 'Beat this' }), 'no', 'neither here'); nav.clipboard = { writeText: async (t) => { got.push(t); } }; assert.equal(await app.share({ text: 'Beat this' }), 'copied'); assert.equal(got.pop(), `Beat this ${url}`);
  nav.share = async (o) => { got.push(o); }; assert.equal(await app.share(), 'copied'); got.pop(); app.touching = true; assert.equal(await app.share({ text: 'Hi' }), 'sent'); assert.deepEqual(got.pop(), { title: 'Bare', text: 'Hi', url }); nav.share = () => Promise.reject(Object.assign(new Error('closed'), { name: 'AbortError' })); assert.equal(await app.share(), 'left');
  nav.share = no; assert.equal(await app.share(), 'copied'); nav.clipboard.writeText = no; assert.equal(await app.share(), 'no'); env.document.execCommand = () => true; const make = env.document.createElement; env.document.createElement = (t) => Object.assign(make(t), { select() {} }); assert.equal(await app.share(), 'copied', 'the older way'); assert.deepEqual(app.errors, []);
});

test('the check finds a ghost that goes astray, and a title that never offers what a link asks for', async () => {
  const able = { able: (w, me, { t }) => ({ move: [0.5, 0], jump: t % 1 < 0.2 ? 1 : 0 }) }; assert.equal(ghostOf({ ...race, bots: able }).astray, null); let runs = 0; const odd = ghostOf({ ...race, bots: able, begin: (c) => ({ ...race.begin(c), odd: runs++ }), step(w, c) { race.step(w, c); if (w.odd && w.at > 5) c.say('odd'); } }); assert.ok(odd.astray > 0);
  const v = await visit(race), row = (id, y, go) => (ui, app) => { if (ui.item(id, 10, y, 100, 50).pick) go(app); }, title = (...rows) => (ui, pane, app) => { ui.begin('title'); for (const r of rows) r(ui, app); }, play = row('play', 0, (app) => app.play()), asked = row('asked', 60, (app) => app.asked && app.play(app.asked));
  assert.equal(offersAsked(v.env, v.app), 'first', 'the grey title does'); for (const [rows, how] of [[[play], 'no'], [[play, asked], 'there'], [[asked, play], 'first']]) { const w = await visit({ ...race, screens: { title: title(...rows) } }); assert.equal(offersAsked(w.env, w.app), how); assert.equal(w.app.asked, null); w.app.play({}); assert.ok(w.app.match, 'and all is as it was'); }
  assert.equal(sends(gameDir('hot-lap')), true); assert.equal(sends(gameDir('sofa')), false); const hot = ghostOf(await loadGame('hot-lap'), { seconds: 200 }); assert.equal(hot.astray, null); assert.ok(hot.holds > 180, `${hot.holds} seconds of Hot Lap fit into a link`);
});

// ---- the day ----
test('the day is a challenge that everybody has: the same seed from the same date, and another one tomorrow', async () => {
  const game = { ...race, daily: (rng) => ({ size: 1 + rng.int(3) }) }; let one; await at([2026, 0, 9, 23, 50], async () => { const a = await visit(game), b = await visit(game); one = a.app.daily(); assert.equal(one.day, '2026-01-09'); assert.deepEqual(b.app.daily(), one); assert.ok(one.options.size >= 1); });
  await at([2026, 0, 10, 0, 10], async () => { const c = await visit(game); assert.equal(c.app.daily().seed, '2026-01-10'); });
});
test('days that were played are remembered with their best, and how many in a row', async () => {
  let v = await visit(race); const box = v.box, day = async (d, speed, h = 12) => at([2026, 1, d, h], async () => { v = await visit(race, { box }); const t = v.app.daily(); v.app.play(t); if (speed) run(v, speed); return [t, v.app.daily()]; });
  let [t, d] = await day(27, 0.5); assert.deepEqual([t.played, t.row, d.played, d.row, d.days], [false, 0, true, 1, 1]); assert.equal(d.best.time, v.app.data.seconds); const slow = d.best.time; [t, d] = await day(27, 1); assert.equal(t.played, true); assert.ok(d.best.time < slow); assert.equal(d.best.plays, 2); assert.equal(d.row, 1); assert.ok(v.app.ghost.seconds > slow - 0.02, 'the first try ran along');
  [t, d] = await day(28, 1); assert.deepEqual([t.row, d.row], [1, 2], 'yesterday still counts while today is open'); [t, d] = await day(29, 1); assert.equal(d.day, '2026-03-01', 'over the end of a month'); assert.equal(d.row, 3); [t] = await day(31, 0); assert.equal(t.row, 0); assert.equal(t.days, 3); [, d] = await day(31, 0); assert.equal(d.played, false, 'begun isn\'t played');
  // yesterday's, from a link, is only a challenge like any other
  await at([2026, 2, 4], async () => { v = await visit(race, { box, hash: '#/2026-03-01' }); v.app.play(v.app.asked); run(v); assert.equal(v.app.daily().row, 0); assert.equal(v.app.daily().days, 3); });
});
test('a play over midnight belongs to the evening it was begun in', async () => {
  const v = await visit(race); await at([2026, 5, 1, 23, 59], () => { v.app.play(v.app.daily()); v.env.run(v.app, 5); }); await at([2026, 5, 2, 0, 1], () => { run(v); const d = v.app.daily(); assert.equal(d.day, '2026-06-02'); assert.equal(d.played, false); assert.equal(d.row, 1); });
});
test('a browser that keeps nothing or is full costs the records, never the game', async () => {
  const v = await visit(race); v.app.store.box = { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} }; v.app.play({ seed: 5 }); run(v); assert.equal(v.app.best().plays, 1); v.app.again(true); run(v); assert.deepEqual(v.app.errors, []);
  const odd = await visit(race, { box: new Map([['game:race:bests', '{"v":1,"data":{"levels":{"":5},"runs":null}}']]) }); odd.app.play({ seed: 1 }); run(odd); assert.equal(odd.app.screen, 'over');
});
