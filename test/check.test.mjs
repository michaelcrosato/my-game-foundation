// tools/check.mjs plays in several processes, looks from others, and says each thing as soon as it knows it. None of that may lose a fault.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { playsOf } from '../tools/lib/plays.mjs';
import { ROOT } from '../tools/lib/open.mjs';

test('every fault put into a game is said once, with every place it shows', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/faulty', '--at', 'laptop,phone-up', '--all'], { encoding: 'utf8' }), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  assert.equal(r.status, 1); has(/^FAIL  There is no GAME\.md/m); has(/^FAIL  Started with \{"level":1\}, a number breaks at world\.x\./m); has(/^FAIL  Started with \{"level":2\}, the able robot never reaches an end/m);
  has(/^FAIL  A robot that just holds everything down wins 8 of 8/m); has(/^FAIL  A robot that ignores the main idea does as well/m); has(/^FAIL  A play saved in the middle doesn't go on the same\. Saved after 2 s, world\.posts\[0\]\.n is 120, not 13\d /m); has(/^LOOK  The game's own title never offers the play that was kept/m); has(/^LOOK  No view shows the title with a play kept/m); has(/^robots: able 8\/8 won, 8\/8 ended; idle 0\/8 won/m);
  has(/^FAIL  phone-up, view broken: Error: a picture that breaks/m); has(/^FAIL  laptop: "Words that leave" runs off the screen\.  \[view first\]/m); has(/in more places than said above:[^]*laptop: "Words that leave" runs off the screen\.  \[view first; view second/);
  const lines = said.split('\n').filter((l) => /^(FAIL|LOOK)/.test(l) && !/;/.test(l.match(/\[.*\]$/)?.[0] ?? '')); assert.equal(new Set(lines).size, lines.length, 'nothing is said twice'); has(/\n\d+ to fix, \d+ to look at\.\n$/);
});
test('a play that is taken up again: a show that counted events is found out, and a title whose first choice would lose it', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/tally', '--quick', '--at', 'laptop,tv'], { encoding: 'utf8' }), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  has(/^LOOK  Taken up again, the play in view play says "0 coins" where it said "12 coins"/m); has(/^LOOK  The title offers the kept play, but its first choice is "play"/m); assert.doesNotMatch(said, /never offers|No view shows|saved in the middle|crashed/);
});
test('plays in other processes are the plays they would be here, and a play that breaks says so', async () => {
  const all = playsOf('test/fixtures/posts', { many: 2 }), o = { seed: 'c1', bot: 'idle', seconds: 30, score: true }, [a, b, c] = await Promise.all([all.play(o), all.play({ ...o, seed: 'c2' }), all.play(o)]);
  assert.deepEqual({ ...a, ms: 0 }, { ...c, ms: 0 }); assert.equal(a.steps, 1800); assert.equal(b.over, false);
  const waiting = [1, 2, 3, 4].map((seed) => all.play({ ...o, seed })); all.close(); assert.deepEqual(await Promise.all(waiting), [null, null, null, null], 'closed, it answers for what was left');
  const bad = playsOf('test/fixtures/faulty', { many: 1 }), go = { seed: 1, bot: 'able', seconds: 10 }; await assert.rejects(bad.play({ ...go, options: { level: 3 } }), /a rule that breaks/); assert.equal((await bad.play(go)).won, true, 'and the next goes on'); bad.close();
});
test('late says which level is the wall, and a game played together is not asked who won', () => {
  const r = spawnSync(process.execPath, ['tools/check.mjs', 'test/fixtures/posts', '--at', 'laptop', '--all'], { encoding: 'utf8' }), said = r.stdout, has = (word) => assert.match(said, word, said + r.stderr);
  has(/^late, .*: the first 8\/8 won in 1\d s \(1\d\); level 1 \d\/5 won in \d+ s \(1\d\)\. In brackets, able\. Hardest for it is level 1: it .*\.$/m); has(/^LOOK  level 1 is the wall: it may be too hard for new hands: late .* After practice: 5 of 5 in 1\d s\./m); assert.doesNotMatch(said, /The first start may/);
  has(/^2 together: 8 of 8 won, 8 ended$/m); assert.doesNotMatch(said, /who won|equal robots|kept|saved in the middle/);
});
test('many plays at once, a new player\'s hands among them, and a time limit that says what was left out', () => {
  const play = (...a) => spawnSync(process.execPath, ['tools/play.mjs', 'test/fixtures/posts', ...a], { encoding: 'utf8' }).stdout, all = play('--with', 'tries', '--seeds', '3');
  assert.match(all, /^as it starts · able: 3 of 3 ended, 3 won.*\n  falls: 0\.0 to 0\.0, middle 0\.0/m); assert.match(all, /^level 1 · late: \d of 3 ended/m); assert.doesNotMatch(all, /Time was up/);
  assert.match(play('--bot', 'idle', '--seeds', '100000', '--limit', '1'), /Time was up after 1 s: \d+ of 100000 plays were left out\./);
});
/** A folder that looks like a game's, as deep as one, and gone afterwards. */
const inFolder = (files, f) => { const id = `try-${process.pid}-${Math.round(performance.now())}`, dir = path.join(ROOT, 'out', 'try-check', id); fs.mkdirSync(dir, { recursive: true }); try { for (const [name, text] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); fs.writeFileSync(path.join(dir, name), text); } return f(dir, (...a) => spawnSync(process.execPath, ['tools/check.mjs', dir, ...a], { cwd: ROOT, encoding: 'utf8' })); } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(path.join(ROOT, 'out', id), { recursive: true, force: true }); } };
const RULES = "export const begin = () => ({ x: 0 });\nexport const step = (w, { seats: [me], end, t }) => { if (me.pressed('hop')) w.x++; if (w.x >= 5) end({ won: true, score: 5 }); else if (t > 30) end({ won: false, score: w.x }); };\n", SHOW = "export const make = (app, stage) => ({ draw() { const c = stage.begin(); c.fillStyle = '#345'; c.fillRect(0, 0, stage.w, stage.h); c.fillStyle = '#fff'; c.fillRect(20, 20, 200, 200); } });\n";
const small = (more = '') => `import { begin, step } from './rules.js';\nexport default { id: 'hops', title: 'Hops', stage: 'flat', lasts: 40, keeps: false, actions: { hop: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Hop' } }, begin, step, score: (r) => r.score, bots: { idle: () => ({})${more} }, views: { start: { seconds: 1 } }, clips: { one: { seconds: 2 } }, show: async (app, stage) => (await import('./show.js')).make(app, stage) };\n`;
const ABLE = ", able: (w, me, { t }) => ({ hop: Math.floor(t * 2) % 2 })";
test('it says when each part begins and how long it took, on a pipe too, and leaves a copy', () => inFolder({ 'game.js': small(ABLE), 'rules.js': RULES, 'show.js': SHOW }, (dir, check) => {
  const said = check('--at', 'laptop').stdout, has = (word) => assert.match(said, word, said); has(/^\[ 0:00\] laptop: 1 views and the screens/m); has(/^\[ 0:\d\d\] robots: able, late, masher/m); has(/\nIt took 0:\d\d: (robots|laptop) 0:\d\d, (robots|laptop) 0:\d\d, side by side\.\n/); assert.ok(said.indexOf('laptop:') < said.indexOf('LOOK'), 'before anything is found');
  assert.equal(fs.readFileSync(path.join(ROOT, 'out', path.basename(dir), 'check.txt'), 'utf8'), said);
  // what `| tail` would hold back goes to the other stream at once
  const r = spawnSync('sh', ['-c', `"${process.execPath}" tools/check.mjs "${dir}" --at laptop | tail -1`], { cwd: ROOT, encoding: 'utf8' }); assert.match(r.stderr, /^\[ 0:00\] laptop: /m); assert.match(r.stdout, /^(Nothing broken|\d+ to fix)/); assert.equal(r.stdout.trim().split('\n').length, 1);
}));
test('plays are played again when what they play by has changed, and not when only the picture has', () => inFolder({ 'game.js': small(ABLE), 'rules.js': RULES, 'show.js': SHOW }, (dir, check) => {
  const robots = (...a) => { const { stdout } = check('--at', 'laptop', ...a); return [/needn't be played again/.test(stdout), stdout.match(/^robots: .*won.*;/m)?.[0]]; }, [first, table] = robots(); assert.equal(first, false); assert.match(table, /able 8\/8 won/);
  fs.writeFileSync(path.join(dir, 'show.js'), SHOW.replace('#345', '#543')); assert.deepEqual(robots(), [true, table]); assert.equal(robots('--fresh')[0], false);
  fs.writeFileSync(path.join(dir, 'rules.js'), RULES.replace('>= 5', '>= 500')); const [again, other] = robots(); assert.equal(again, false); assert.match(other, /able 0\/8 won/);
}));
test('a play that was kept by hand and reaches an end stands in for bots.able; one that no longer does is told, and does not', async () => {
  // made here as sit.mjs would: hop, hop, hop
  const { Match, Robot } = await import('../base/match.js'), { Tape } = await import('../base/tape.js'), { readActions } = await import('../base/input/actions.js'), { rulesNow } = await import('../tools/lib/tapes.mjs'), { loadGame } = await import('../tools/lib/open.mjs');
  await inFolder({ 'game.js': small(), 'rules.js': RULES, 'show.js': SHOW }, (dir) => { fs.cpSync(dir, `${dir}-kept`, { recursive: true }); return dir; }).toString(); const dir = path.join(ROOT, 'out', 'try-check', fs.readdirSync(path.join(ROOT, 'out', 'try-check')).find((d) => d.endsWith('-kept')));
  const check = () => spawnSync(process.execPath, ['tools/check.mjs', dir, '--at', 'laptop'], { cwd: ROOT, encoding: 'utf8' }).stdout, has = (said, word) => assert.match(said, word, said);
  try {
    has(check(), /^FAIL  There is no bots\.able, and no play that was kept by hand\./m);
    const game = await loadGame(dir), actions = readActions(game.actions), m = new Match(game, { seed: 'mine', options: {} }), tape = new Tape(actions, 1, m.ctx.dt), hand = new Robot(game, (w, me, { t }) => ({ hop: Math.floor(t * 2) % 2 }), 0, 1); while (!m.result) tape.heard(m.step([tape.hear(0, hand.intent(m))]));
    fs.mkdirSync(path.join(dir, 'tapes')); fs.writeFileSync(path.join(dir, 'tapes', 'first.json'), JSON.stringify({ seed: 'mine', options: {}, seats: 1, at: 'laptop', seconds: m.ctx.t, end: { won: true, score: 5 }, rules: await rulesNow(game, dir), hash: m.hash(), actions: { hop: 'button' }, tape: tape.text }));
    const good = check(); has(good, /^by hand: first won in 0:0\d$/m); has(good, /by hand 1\/1 won, 1\/1 ended/); has(good, /^LOOK  Without bots\.able nobody knows how other seeds and slower hands do\. That is fine where every play is the same\.$/m); assert.doesNotMatch(good, /FAIL  There is no bots|breaks|never reach/);
    fs.writeFileSync(path.join(dir, 'rules.js'), RULES.replace('>= 5', '>= 50')); const worse = check(); has(worse, /^LOOK  tape first: the rules have changed since it was kept\. .*no longer gets as far: it was won at 0:0\d, now it is not over/m); has(worse, /^FAIL  There is no bots\.able, and no play kept by hand reaches an end any more\./m);
    fs.writeFileSync(path.join(dir, 'rules.js'), RULES); const kept = JSON.parse(fs.readFileSync(path.join(dir, 'tapes', 'first.json'), 'utf8')); fs.writeFileSync(path.join(dir, 'tapes', 'first.json'), JSON.stringify({ ...kept, hash: '00000000' })); has(check(), /^FAIL  tape first: the rules are the same, but .* Something besides the seed/m);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(path.join(ROOT, 'out', path.basename(dir)), { recursive: true, force: true }); }
});
test('three.js is an import, not a word', async () => {
  const { needs3D } = await import('../tools/lib/needs3d.mjs'), map = '<script type="importmap">{"imports":{"three":"https://cdn/three.js","three/webgpu":"https://cdn/three.webgpu.js"}}</script>', page = (js, more = '') => `<html>${more}<script type="module">${js}</script></html>`;
  assert.deepEqual(needs3D(page("const when = 'Some time between two and three', n = [\"two\", \"three\"];")), { three: false, gpu: false });
  assert.deepEqual(needs3D(page('a = await import("three/webgpu"); if (!navigator.gpu) no()')), { three: false, gpu: false }, 'without an import map it is never opened: a flat game on this base');
  for (const js of ["import * as T from 'three'", 'import{Scene as a}from"three/webgpu"', 'await Promise.all([import("three/webgpu")])']) assert.deepEqual(needs3D(page(js, map)), { three: true, gpu: true }, js);
  assert.equal(needs3D(page("import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js'")).three, true); assert.deepEqual(needs3D(page('new WebGPURenderer()')), { three: false, gpu: true });
  inFolder({ 'game.js': small(ABLE), 'rules.js': `${RULES}export const HOUR = 'between two and three';\n`, 'show.js': SHOW }, (dir, check) => { const say = () => check('--quick', '--at', 'laptop').stdout; assert.doesNotMatch(say(), /three\.js/); fs.appendFileSync(path.join(dir, 'rules.js'), "import { Vector3 } from 'three';\n"); assert.match(say(), /^FAIL  rules\.js uses three\.js: rules hold plain numbers/m); });
});
test('when there is not time for every play, each has some of it: the first half to those that matter most, the rest a slice each', async () => {
  // two of turn 0 and six of turn 1, none of which ever ends, on one process
  const all = playsOf('test/fixtures/posts', { many: 1 }), o = { bot: 'idle', seconds: 1e6 }, long = [0, 0, 1, 1, 1, 1, 1, 1].map((turn, seed) => all.play({ ...o, seed }, turn)), never = all.play({ ...o, seed: 'z' }, 2), asked = all.ask('differs', { ends: 1e6 }, 3);
  await new Promise((ok) => setTimeout(ok, 9000)); all.enough(); const rs = await Promise.all(long); assert.ok(rs.every((r) => r?.cut && !r.over && r.steps > 0), JSON.stringify(rs)); assert.ok(Math.min(rs[0].ms, rs[1].ms) > Math.max(...rs.slice(2).map((r) => r.ms)), JSON.stringify(rs.map((r) => r.ms)));
  assert.equal(await never, null); assert.deepEqual(await asked, { cut: true, seconds: 0 }); assert.equal(await all.play({ ...o, seed: 'y' }), null); all.close();
});
test('the robots stop when their time is up, say what they left out, and play it all when asked', () => inFolder({ 'game.js': small(ABLE).replace("idle: () => ({})", "idle: () => ({}), slow: (w, me, { t }) => ({ hop: t > 20 ? Math.floor(t * 2) % 2 : 0 })"), 'rules.js': RULES.replace("(me.pressed('hop'))", "(work() && me.pressed('hop'))").replace('export const step', 'const work = () => { let x = 1; for (let i = 0; i < 100000; i++) x = (x * 16807) % 2147483647; return x; };\nexport const step'), 'show.js': SHOW }, (dir, check) => {
  const said = check('--at', 'laptop', '--time', '6').stdout, has = (word) => assert.match(said, word, said);
  has(/^LEFT OUT: the robots had 0:\d\d, and \d+ of \d+ plays were seen through in it\. .*All of them, however long it takes: node tools\/check\.mjs .* --all$/m); for (const bot of ['able', 'idle', 'slow', 'masher', 'leaner', 'late']) has(new RegExp(`^robots: .*\\b${bot} (\\d/\\d won|not over by 0:\\d\\d)`, 'm')); assert.doesNotMatch(said, /never reached an end|not played|never begun\), masher|NaN|undefined/); has(/^(Nothing broken in what there was time for|\d+ to fix)/m);
}));
