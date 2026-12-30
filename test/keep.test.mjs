// Stop and go on: a play is still there after the page was closed, and nothing that was kept can break the game that finds it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { standIn } from '../tools/lib/stand-in.mjs';
import { App } from '../base/app.js';
import { Match, Robot, hashOf } from '../base/match.js';
import { stampOf } from '../tools/lib/stamp.mjs';
import { differs } from '../tools/lib/goeson.mjs';
import bare from './fixtures/bare.js';

/** One visit to the page. `box` is what the browser keeps between visits: null for a private window that refuses. */
const visit = async (game, box = new Map(), { stamp, w = 1280, h = 720 } = {}) => {
  const env = await standIn({ w, h });
  if (box) env.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
  else Object.defineProperty(env, 'localStorage', { get() { throw new Error('denied'); } });
  const app = new App(game, { env, root: env.root, stamp }); app.byHand = true; await app.open(); return { env, app, box };
};
const KEY = 'game:bare:play', kept = (box) => box.get(KEY) ?? null;
/** A person made of code at the first seat: the same presses at the same step, whichever visit it is. */
const hands = (app) => { const t = app.match.tick; app.devices.seats[0].want({ move: [Math.sin(t / 40), Math.cos(t / 23)], jump: t % 50 < 6 ? 1 : 0, fire: t % 170 === 3 ? 1 : 0, look: [0.01, 0] }); };
const play = (env, app, steps) => { for (let i = 0; i < steps; i++) { hands(app); env.run(app); } };
const goOn = (env, app) => { assert.equal(app.goOn(), true); assert.equal(app.screen, 'pause', 'it stands still until they say so'); env.run(app, 3); app.resume(); };

test('a play is kept when the page is hidden, when it is paused and when it is left, and is on the title of the next visit', async () => {
  for (const how of ['hide', 'pagehide', 'pause', 'quit']) {
    const { env, app, box } = await visit(bare); assert.equal(app.kept, null); app.play({ seed: 1, options: { size: 3 } }); play(env, app, 90); assert.equal(kept(box), null);
    if (how === 'hide') env.hide(true); else if (how === 'pagehide') env.dispatchEvent(new Event('pagehide')); else app[how]();
    assert.ok(kept(box), how); const next = await visit(bare, box);
    assert.equal(next.app.screen, 'title'); assert.equal(next.app.kept.seconds, 1.5); assert.equal(next.app.kept.options.size, 3); assert.equal(next.app.kept.people, 1); assert.ok(Math.abs(Date.now() - next.app.kept.when) < 60000);
  }
});
test('it goes on exactly: 300 steps later it is where a play that never stopped is', async () => {
  const a = await visit(bare); a.app.play({ seed: 7 }); play(a.env, a.app, 500); const never = a.app.match.hash();
  const b = await visit(bare); b.app.play({ seed: 7 }); play(b.env, b.app, 200); b.env.hide(true);
  const c = await visit(bare, b.box); goOn(c.env, c.app); assert.equal(c.app.match.tick, 200); play(c.env, c.app, 300);
  assert.equal(c.app.match.tick, 500); assert.equal(c.app.match.hash(), never); assert.deepEqual(c.app.errors, []);
});
test('computer players come back with what they remember, their dice and the buttons they hold', async () => {
  const seen = []; const game = { ...bare, seats: { most: 2, fill: 3, rivals: 'sly' }, step(w, c) { bare.step(w, c); }, bots: { ...bare.bots,
    sly: (w, me, { rng, memory: m, t }) => { if (!(t < m.next)) { m.next = t + 0.3 + rng(); m.way = [rng() * 2 - 1, rng() * 2 - 1]; m.up = !m.up; } seen.push(m.next); return { move: m.way, jump: m.up ? 1 : 0 }; } } };
  const a = await visit(game); a.app.play({ seed: 3 }); play(a.env, a.app, 500);
  const b = await visit(game); b.app.play({ seed: 3 }); play(b.env, b.app, 200); b.app.quit(); goOn(b.env, b.app); play(b.env, b.app, 300); assert.equal(b.app.match.hash(), a.app.match.hash());
  // a mind that keeps what can't be written down thinks afresh, and nobody notices
  const odd = { ...game, bots: { ...bare.bots, sly: (w, me, { memory: m }) => { m.seen ??= new Map([['x', 1]]); m.self = m; return { move: [m.seen.get('x'), 0] }; } } };
  const c = await visit(odd); c.app.play({ seed: 3 }); play(c.env, c.app, 100); c.app.quit(); assert.ok(c.app.kept); goOn(c.env, c.app); const x = c.app.match.world.who[1].x; play(c.env, c.app, 60); assert.ok(c.app.match.world.who[1].x > x + 1); assert.deepEqual(c.app.errors, []);
});
test('when the play ends the kept one goes, and a new play takes its place', async () => {
  const { env, app, box } = await visit({ ...bare, linger: 0.2 }); app.play({ seed: 1 }); play(env, app, 60); app.pause(); assert.ok(kept(box)); app.resume();
  for (let i = 0; i < 20; i++) { env.key('KeyF'); env.run(app); env.key('KeyF', false); env.run(app); } assert.ok(app.match.result); assert.equal(kept(box), null); env.hide(true); env.hide(false); assert.equal(kept(box), null, 'not even when the page is hidden before the end screen');
  app.resume(); env.run(app, 60); assert.equal(app.screen, 'over'); app.quit(); assert.equal(app.kept, null); assert.equal(kept(box), null);
  app.play({ seed: 2 }); play(env, app, 60); app.quit(); assert.equal(app.kept.seconds, 1); app.play({ seed: 3 }); assert.equal(app.kept, null); assert.equal(kept(box), null); play(env, app, 30); app.quit(); assert.equal(app.kept.seconds, 0.5);
});
test('it is kept now and then in play, and a world that takes long to write down is left to pausing and leaving', async () => {
  const quick = await visit(bare); quick.app.play({ seed: 1 }); play(quick.env, quick.app, 540); assert.equal(kept(quick.box), null); play(quick.env, quick.app, 90); assert.ok(kept(quick.box));
  const { env, app, box } = await visit(bare); let written = 0; const put = env.localStorage.setItem; app.store.box = { ...env.localStorage, setItem: (k, v) => { if (k === KEY) { written++; env.time += 5; } put(k, v); } };
  app.play({ seed: 1 }); env.run(app, 60 * 60); assert.equal(written, 2, 'one that was slow may have been unlucky; twice is enough'); app.pause(); assert.equal(written, 3); assert.equal(JSON.parse(kept(box)).data.play.tick, app.match.tick);
});
test('an older build\'s play is dropped without a word: by the stamp of the build, or by the code of the rules where there is none', async () => {
  const one = await visit(bare, new Map(), { stamp: 'one' }); one.app.play({ seed: 1 }); play(one.env, one.app, 60); one.app.quit();
  const same = await visit(bare, new Map(one.box), { stamp: 'one' }); assert.ok(same.app.kept);
  const two = await visit(bare, one.box, { stamp: 'two' }); assert.equal(two.app.kept, null); assert.equal(two.app.goOn(), false); assert.equal(two.app.screen, 'title'); assert.equal(kept(one.box), null); assert.deepEqual(two.app.errors, []);
  const a = await visit(bare); a.app.play({ seed: 1 }); play(a.env, a.app, 60); a.app.quit(); const b = await visit({ ...bare, step(w, c) { w.new.thing++; bare.step(w, c); } }, a.box); assert.equal(b.app.kept, null); assert.equal(b.app.screen, 'title');
});
test('a play that is broken, half written, too big or not fit for these rules is dropped without a word', async () => {
  const { env, app, box } = await visit(bare); app.play({ seed: 1 }); play(env, app, 60); app.quit(); const good = kept(box), turn = (f) => { const d = JSON.parse(good); f(d.data); return JSON.stringify(d); };
  const bad = { half: good.slice(0, good.length >> 1), nonsense: 'hello', empty: '', nothing: 'null', other: '{"v":1,"data":{}}', 'a later version': good.replace('"v":1', '"v":99'), 'no world': turn((d) => { delete d.play.world; }), 'a hole in the world': turn((d) => { d.play.world.who = []; }), 'no dice': turn((d) => { delete d.play.rng; }), 'too many people': turn((d) => { d.play.people = 900; }), 'too big': turn((d) => { d.play.world.more = 'x'.repeat(2e6); }) };
  for (const [what, text] of Object.entries(bad)) { const b = new Map([[KEY, text]]), v = await visit(bare, b); assert.equal(v.app.kept, null, what); assert.equal(v.app.goOn(), false, what); assert.equal(v.app.screen, 'title', what); assert.deepEqual(v.app.errors, [], what); assert.equal(kept(b), null, `${what}: and it is gone`); v.app.play({ seed: 1 }); play(v.env, v.app, 5); assert.deepEqual(v.app.errors, [], what); }
  const huge = await visit({ ...bare, begin: (c) => ({ ...bare.begin(c), more: 'x'.repeat(2e6) }) }); huge.app.play({ seed: 1 }); play(huge.env, huge.app, 60); huge.app.quit(); assert.equal(huge.app.kept, null); assert.equal(kept(huge.box), null); assert.deepEqual(huge.app.errors, []);
  const ring = await visit({ ...bare, begin: (c) => { const w = bare.begin(c); w.self = { w }; return w; } }); ring.app.play({ seed: 1 }); play(ring.env, ring.app, 5); ring.app.quit(); assert.equal(ring.app.kept, null); assert.equal(ring.app.screen, 'title'); assert.deepEqual(ring.app.errors, []);
});
test('a private window keeps the play as long as the page is open, and a full browser keeps none: nothing breaks', async () => {
  const { env, app } = await visit(bare, null); app.play({ seed: 1 }); play(env, app, 60); env.hide(true); env.hide(false); env.run(app); app.quit(); assert.equal(app.kept.seconds, 1); goOn(env, app); assert.equal(app.match.tick, 60); assert.deepEqual(app.errors, []);
  const full = await visit(bare); full.app.store.box = { ...full.env.localStorage, setItem() { throw new Error('full'); } }; full.app.play({ seed: 1 }); play(full.env, full.app, 60); full.app.quit(); assert.equal(full.app.screen, 'title'); assert.deepEqual(full.app.errors, []);
});
test('keeps: false keeps nothing, and clears what an earlier build of the game kept', async () => {
  const a = await visit(bare); a.app.play({ seed: 1 }); play(a.env, a.app, 60); a.app.quit(); assert.ok(kept(a.box));
  const { env, app, box } = await visit({ ...bare, keeps: false }, a.box); assert.equal(app.kept, null); assert.equal(kept(box), null); app.play({ seed: 1 }); play(env, app, 700); env.hide(true); app.quit(); assert.equal(app.kept, null); assert.equal(kept(box), null); assert.equal(app.goOn(), false);
});
test('the demo, a play behind the title, a view and a robot at the controls are nobody\'s play', async () => {
  const { env, app, box } = await visit({ ...bare, behind: 'one' }), door = env.__game; env.run(app, 60); env.hide(true); env.hide(false); app.startDemo(); env.run(app, 700); env.hide(true); env.hide(false); assert.equal(kept(box), null);
  await door.view('start'); app.pause(); env.hide(true); env.hide(false); app.quit(); assert.equal(kept(box), null); await door.view('start', true); env.run(app, 700); app.quit(); assert.equal(kept(box), null);
  app.play({ seed: 1 }); door.robot('able'); env.run(app, 700); app.quit(); assert.equal(kept(box), null);
  app.play({ seed: 1 }); play(env, app, 60); app.quit(); const was = kept(box); app.startDemo(); env.run(app, 100); app.endDemo(); assert.equal(kept(box), was, 'and none of them takes the place of a person\'s'); assert.ok(app.kept);
});
test('two people\'s play comes back for two; the second place waits for a press and nothing hangs without one', async () => {
  const { env, app, box } = await visit(bare); env.pad(0).set(0); env.run(app); env.pad(0).set(0, 0); env.run(app, 2); app.lobby(); env.run(app, 2); env.pad(1).set(0); env.run(app); env.pad(1).set(0, 0); env.run(app, 2); assert.equal(app.devices.seats.length, 2);
  app.play({ seed: 5, seats: 2 }); env.pad(1).stick('L', 1, 0); env.run(app, 60); app.quit(); assert.equal(app.kept.people, 2);
  const c = await visit(bare, box); c.env.key('KeyG'); c.env.run(c.app); c.env.key('KeyG', false); goOn(c.env, c.app); assert.equal(c.app.match.people, 2); assert.equal(c.app.devices.seats.length, 2);
  c.env.run(c.app, 120); assert.equal(c.app.match.tick, 180, 'it goes on with nobody in the second place'); const x = c.app.match.world.who.map((p) => p.x);
  c.env.key('KeyD'); c.env.run(c.app, 30); c.env.key('KeyD', false); assert.ok(c.app.match.world.who[0].x > x[0] + 0.5); assert.equal(c.app.match.world.who[1].x, x[1]);
  c.env.pad(1).set(0); c.env.run(c.app, 2); c.env.pad(1).set(0, 0); c.env.pad(1).stick('L', 1, 0); c.env.run(c.app, 30); assert.ok(c.app.match.world.who[1].x > x[1] + 0.5, 'a press takes the second place again');
  c.env.pad(2).set(0); c.env.run(c.app, 2); assert.equal(c.app.devices.seats.length, 2, 'and there is no third'); assert.deepEqual(c.app.errors, []);
});
test('a game says it in its own words, and a word that breaks costs only itself', async () => {
  const game = { ...bare, keptAs: (w) => ({ jumps: w.who[0].jumps }) }, { env, app, box } = await visit(game); app.play({ seed: 1 }); play(env, app, 120); app.quit(); assert.equal(app.kept.jumps, 3); assert.equal((await visit(game, box)).app.kept.jumps, 3);
  const c = await visit({ ...bare, keptAs: () => { throw new Error('no word'); } }, box); assert.equal(c.app.kept.seconds, 2); assert.equal(c.app.screen, 'title');
});
test('the stand-in title offers it first, and picking it goes on; a button the rules offered is still there', async () => {
  const game = { ...bare, step(w, c) { bare.step(w, c); if (c.tick === 20) c.offer(0, 'talk', 'Knock'); } }, { env, app } = await visit(game); env.run(app, 2); const ids = () => app.ui.items.map((i) => i.id); assert.equal(ids()[0], 'play');
  env.key('Enter'); env.run(app, 2); env.key('Enter', false); assert.equal(app.screen, 'play'); play(env, app, 60); const at = app.match.tick; app.quit(); env.run(app, 2); assert.equal(ids()[0], 'goon'); assert.equal(app.ui.focus, 'goon', 'not on Play, where they were last: that would lose it');
  env.key('Enter'); env.run(app); env.key('Enter', false); env.run(app, 2); assert.equal(app.screen, 'pause'); assert.equal(app.devices.seats[0].offers.get('talk'), 'Knock'); assert.equal(app.match.tick, at);
  app.quit(); env.run(app, 2); app.ui.focus = 'settings'; app.go('settings', { from: 'title' }); env.run(app, 2); app.go('title'); env.run(app, 2); assert.equal(app.ui.focus, 'settings', 'and it stays where they put it');
});
test('a view can show a title with something kept, without touching what a person has', async () => {
  const { env, app, box } = await visit({ ...bare, views: { ...bare.views, kept: { screen: 'title', kept: { seconds: 3, bot: 'able' } } } }); app.play({ seed: 1 }); play(env, app, 60); app.quit(); const was = kept(box);
  await app.openView('kept'); assert.equal(app.screen, 'title'); assert.equal(app.kept.seconds, 3); env.run(app, 2); assert.equal(app.ui.items[0].id, 'goon'); await app.openView('title'); assert.equal(app.kept, null, 'a picture of the bare title is always the same'); assert.equal(kept(box), was);
  await app.openView('kept'); assert.equal(app.goOn(), true); assert.equal(app.match.tick, 180); assert.equal(kept(box), was);
});
test('a key set to undefined is as good as no key: the hash of a world is the same after JSON', () => {
  assert.equal(hashOf({ a: 1, b: undefined }), hashOf({ a: 1 })); assert.notEqual(hashOf({ a: null }), hashOf({})); assert.equal(hashOf([undefined]), hashOf([null]), 'as JSON writes it'); assert.notEqual(hashOf([null]), hashOf([]));
  const game = { ...bare, begin: (c) => ({ ...bare.begin(c), target: undefined }) }, m = new Match(game, { seed: 1 }); assert.equal(Match.load(game, m.save()).hash(), m.hash());
});
test('the check\'s own look at it: what goes on differently is found, with the place', () => {
  assert.equal(differs(bare), null);
  const shared = { ...bare, begin: () => { const p = { x: 0 }; return { who: [{ x: 0, shots: 0 }], a: p, b: p }; }, step(w, { seats }) { w.a.x += seats[0].stick('move').x; } }; assert.match(differs(shared), /world\.b\.x/);
  let outside = 0; assert.match(differs({ ...bare, begin: () => ({ x: 0 }), step(w) { w.x = outside++; } }), /world\.x/);
  assert.match(differs({ ...bare, begin: () => ({ m: new Map([[1, 2]]), n: 0 }), step(w) { w.n = w.m.size; } }), /world/);
  assert.match(differs({ ...bare, begin: () => { const w = { n: 0 }; w.w = w; return w; }, step(w) { w.n++; } }), /written down/);
});
test('the page that is built carries the stamp', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'built-')), 'posts.html'), r = spawnSync(process.execPath, ['tools/build.mjs', 'test/fixtures/posts', '--out', file, '--no-try'], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr);
  return stampOf('test/fixtures/posts').then((s) => assert.ok(fs.readFileSync(file, 'utf8').includes(`{ stamp: "${s}" }`)));
});
test('the build stamps its rules: a new rule or a new thing they read gives another stamp, a new picture or a comment the same', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-')), put = (f, t) => fs.writeFileSync(path.join(dir, f), t);
  try {
    put('goods.js', 'export const PRICE = 3;'); put('rules.js', "import { PRICE } from './goods.js';\nexport const begin = () => ({ gold: 0 });\nexport function step(world) { world.gold += PRICE; }"); put('show.js', 'export const colour = 1;'); put('game.js', "import { begin, step } from './rules.js';\nexport default { id: 'x', begin, step, colour: 1 };");
    const one = await stampOf(dir), same = async (what) => assert.equal(await stampOf(dir), one, what), other = async (what) => assert.notEqual(await stampOf(dir), one, what); assert.match(one, /^\w{8,}$/);
    put('show.js', 'export const colour = 2;'); await same('a picture'); put('rules.js', "// said better\nimport { PRICE } from './goods.js';\nexport const begin = () => ({ gold: 0 });\n\nexport function step(world) { world.gold += PRICE; }"); await same('a comment');
    put('goods.js', 'export const PRICE = 4;'); await other('a price'); put('goods.js', 'export const PRICE = 3;'); await same('back again'); put('rules.js', "import { PRICE } from './goods.js';\nexport const begin = () => ({ silver: 0 });\nexport function step(world) { world.silver += PRICE; }"); await other('a rule');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
