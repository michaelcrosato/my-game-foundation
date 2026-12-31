// Words to talk with: shelf/talk.js, by itself and in a small game that is worked with a pad, keys, a mouse, a thumb and by robots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { typeOn, choose, plain, marked, lay, out, bubble, answerAt, overAnswers } from '../shelf/talk.js';
import { standIn } from '../tools/lib/stand-in.mjs';
import { takeUp } from '../tools/lib/open.mjs';
import { App } from '../base/app.js';
import { playOut } from '../base/match.js';
import chat from './fixtures/chat/game.js';

const dt = 1 / 60, pane = { font: 'x', size: () => 20, measure: (t, s) => t.length * s * 0.5 };      // every letter half as wide as it is high

test('a line comes out letter by letter; one press brings out the rest and does nothing more, the next is for what follows', () => {
  const line = { text: 'I saw {lamp|a light} up there.' }, all = 'I saw a light up there.'.length; assert.equal(plain(line.text).length, all); assert.deepEqual(marked('{a|x} and {b-2|y}'), ['a', 'b-2']);
  assert.deepEqual(typeOn(line, { dt, speed: 30, press: true }), { full: false, press: false }, 'the press that asked for it is not a press to finish it'); assert.ok(line.n < 1);
  for (let i = 0; i < 29; i++) typeOn(line, { dt, speed: 30 }); assert.ok(Math.abs(line.n - 15) < 0.01, `${line.n}`);
  assert.deepEqual(typeOn(line, { dt, speed: 30, press: true }), { full: true, press: false }); assert.equal(line.n, all); assert.deepEqual(typeOn(line, { dt }), { full: true, press: false }); assert.deepEqual(typeOn(line, { dt, press: true }), { full: true, press: true });
  const slow = { text: 'Yes.', n: 0, t: 0 }; let steps = 0; while (!typeOn(slow, { dt, speed: 8 }).full) steps++; assert.ok(Math.abs(steps - 29.5) < 1, 'half a second for four letters'); assert.deepEqual(typeOn({ text: '' }, { dt }), { full: true, press: false });
});
test('answers: a stick goes one at a time and repeats while it is held, round the ends; a pointer that lies still does not hold on', () => {
  const list = {}, go = (o, n = 1) => { let c; for (let i = 0; i < n; i++) c = choose(list, 3, { dt, ...o }); return c; };
  assert.deepEqual(go({}), { turned: false, pick: -1 }); assert.equal(list.at, 0); assert.equal(go({ y: 1 }).turned, true); assert.equal(list.at, 1); go({ y: 1 }, 15); assert.equal(list.at, 1, 'a quarter of a second is one push'); go({ y: 1 }, 8); assert.equal(list.at, 2); go({ y: 1 }, 9); assert.equal(list.at, 0, 'round the end'); go({}); go({ y: -0.3 }); assert.equal(list.at, 0); go({ y: -1 }); assert.equal(list.at, 2);
  go({ answer: 1 }); assert.equal(list.at, 1); go({ answer: 1 }); go({ answer: 1, y: 1 }); assert.equal(list.at, 2); go({ answer: 1 }, 20); assert.equal(list.at, 2, 'the mouse only lies there'); assert.equal(go({ answer: 1, press: true }).pick, 2); assert.equal(go({ answer: 1, tap: true }).pick, 1, 'a click is for what is under it'); assert.equal(go({ answer: -1, tap: true }).pick, -1); assert.equal(go({ answer: 7, tap: true }).pick, -1, 'one that is no longer there');
  assert.equal(choose(list, 0, { dt, y: 1, press: true }).pick, -1); assert.deepEqual(JSON.parse(JSON.stringify(list)), list, 'plain data');
});
test('marked words are wrapped with the rest, keep what stands beside them, and come out letter by letter where they will stay', () => {
  const text = 'Ask {odile|Odile Brack}, who has the {keys|keys}. She is in.', laid = lay(pane, text, { max: 150, size: 20 }), said = (n) => [...out(laid, n, { x: 5, y: 100 })], lines = (l) => l.rows.map((r) => r.runs.map((q) => q.words).join(''));
  assert.deepEqual(lines(laid), ['Ask Odile ', 'Brack, who has ', 'the keys. She ', 'is in.'], 'no line begins with a comma'); assert.ok(laid.rows.every((r) => r.tight <= 150)); assert.equal(laid.w, 140); assert.equal(laid.h, 20 * (1 + 3 * 1.28));
  const all = said(); assert.equal(all.map((r) => r.words).join(''), plain(text)); assert.deepEqual(all.filter((r) => r.mark).map((r) => [r.mark, r.words, r.x]), [['odile', 'Odile ', 45], ['odile', 'Brack', 5], ['keys', 'keys', 45]]); assert.equal(all.at(-1).y, 100 + 3 * 20 * 1.28);
  const some = said(12.7); assert.equal(some.map((r) => r.words).join(''), plain(text).slice(0, 12)); for (const [i, r] of some.entries()) assert.deepEqual([r.x, r.y], [all[i].x, all[i].y]);
  assert.deepEqual([...out(lay(pane, 'one\ntwo', { max: 150, size: 20 }), Infinity, { align: 'center' })].map((r) => [r.words, r.x]), [['one', 60], ['two', 60]]); assert.equal([...out(lay(pane, 'a\nb', { max: 99, size: 20 }), 2)].length, 1, 'a new line is a letter too');
  const small = lay(pane, text, { max: 150, size: 20, lines: 3 }); assert.ok(small.size < 20 && small.size > 14 && small.rows.length === 3 && !small.over); assert.ok(lay(pane, text, { max: 150, size: 20, lines: 1 }).over); assert.equal(lay(pane, text, { max: 150, size: 20 }), laid, 'laid out once');
});
test('a bubble stays by whoever speaks, off them, off the edges and off what else is there, and keeps its side', () => {
  const inside = { x: 20, y: 20, w: 760, h: 410 }, size = { w: 240, h: 90 }, over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y, at = (who, more) => bubble(size, who, { inside, ...more });
  const b = at({ x: 400, y: 300, r: 30 }); assert.deepEqual([b.x, b.y, b.side, b.fits], [280, 166, 'up', true]); assert.deepEqual(b.tail, { edge: 'down', at: 400, x: 400, y: 270 });
  for (let x = -100; x < 900; x += 23) for (let y = -60; y < 500; y += 19) { const who = { x, y, r: 25 }, q = at(who); assert.ok(q.fits, `${x} ${y}`); assert.ok(q.x >= 20 && q.y >= 20 && q.x + q.w <= 780 && q.y + q.h <= 430); assert.ok(!over(q, { x: x - 25, y: y - 25, w: 50, h: 50 }), `${x} ${y}`); const [from, long] = ['up', 'down'].includes(q.side) ? [q.x, q.w] : [q.y, q.h]; assert.ok(q.tail.at >= from + 12 && q.tail.at <= from + long - 12); }
  assert.notEqual(at({ x: 400, y: 60, r: 30 }).side, 'up'); const other = at({ x: 400, y: 300, r: 30 }, { clear: [b] }); assert.ok(other.fits && !over(other, b));
  assert.equal(at({ x: 400, y: 300, r: 30 }, { was: 'left' }).side, 'left'); assert.equal(at({ x: 60, y: 300, r: 30 }, { was: 'left' }).side, 'up', 'until there is no room for it');
  assert.equal(bubble({ w: 700, h: 400 }, { x: 400, y: 200, r: 30 }, { inside }).fits, false, 'and it says when there is none anywhere');
});
test('a thumb that nearly hit has hit, the nearest one, and one that is far off has not', () => {
  const rows = [0, 1, 2].map((i) => ({ x: 100, y: 100 + i * 60, w: 200, h: 48 })); assert.equal(answerAt(rows, 150, 170), 1); assert.equal(answerAt(rows, 150, 156), 1, 'in the gap, the nearer'); assert.equal(answerAt(rows, 150, 151), 0); assert.equal(answerAt(rows, 80, 90), 0); assert.equal(answerAt(rows, 60, 120), -1); assert.equal(answerAt([], 1, 1), -1);
  const view = { w: 1000, h: 500 }, ask = overAnswers(view, () => rows, (u) => (u > 0.5 ? null : { x: u, y: 1 })); assert.deepEqual(ask(0.15, 0.25), { x: 0.15, y: 1, answer: 0 }); assert.equal(ask(0.9, 0.9), null, 'the sky is still no place'); assert.deepEqual(overAnswers(view, () => null)(0.9, 0.9), { answer: -1 });
});

test('in the middle of play a pad, keys, a mouse and a thumb each pick the answer they mean, and so do robots, with a picture and without', async () => {
  // the toy in test/fixtures/chat, which is the example in the guide. The stick walks as well, so on glass a thumb lies where the answers are
  const open = async (w, h, device) => { const env = await standIn({ w, h }), app = new App(chat, { env, root: env.root }); app.byHand = true; await app.open(); takeUp(env, app, device); app.play({ seed: 1 }); env.run(app, 150); assert.deepEqual(app.errors, []); const { world } = app.match; assert.ok(world.talk.answers && world.said === null, 'the line is out'); return { env, app, world, at: (i) => { const r = app.show.rows[i]; return [r.x + 20, r.y + r.h / 2]; } }; };
  const pad = await open(1920, 1080, 'pad'); pad.env.pad(0).stick('L', 0, 1); pad.env.run(pad.app, 5); pad.env.pad(0).stick('L', 0, 0); pad.env.run(pad.app, 2); pad.env.pad(0).set(0); pad.env.run(pad.app, 2); assert.equal(pad.world.said, 1);
  const keys = await open(1280, 720, 'keys'); for (let i = 0; i < 2; i++) { keys.env.key('ArrowDown'); keys.env.run(keys.app, 3); keys.env.key('ArrowDown', false); keys.env.run(keys.app, 3); } keys.env.key('Space', true, { key: ' ' }); keys.env.run(keys.app, 2); assert.equal(keys.world.said, 2);
  const mouse = await open(1280, 720, 'keys'), [mx, my] = mouse.at(1); mouse.env.mouse.move(mx - 40, my); mouse.env.mouse.move(mx, my); mouse.env.run(mouse.app, 2); assert.equal(mouse.world.talk.list.at, 1, 'the mouse goes over it'); mouse.env.mouse.down(0); mouse.env.run(mouse.app, 2); assert.equal(mouse.world.said, 1);
  // a tap that begins where the walking thumb would is still a tap, also a little under the answer, and one far away picks nothing
  const thumb = await open(390, 844, 'touch'), [tx, ty] = thumb.at(2), tap = (x, y) => { thumb.env.finger.down(1, x, y); thumb.env.run(thumb.app, 2); thumb.env.finger.up(1); thumb.env.run(thumb.app, 2); }; assert.ok(tx < 195 && ty > 400); tap(200, 200); assert.equal(thumb.world.said, null); tap(tx, ty + 24 + 15); assert.equal(thumb.world.said, 2);
  assert.equal(playOut(chat, { bot: 'able', seconds: 20 }).match.result.won, true); assert.equal(playOut(chat, { bot: 'hand', seconds: 8 }).match.world.said, 1, 'a robot can name an answer'); assert.notEqual(playOut(chat, { bot: 'late', seconds: 20 }).match.world.said, null);
  const there = await open(1280, 720, 'keys'); there.env.__game.robot('hand'); there.env.run(there.app, 60); assert.equal(there.world.said, 1, 'and finds it on the glass');
});
test('while somebody walks and talks, the bubble is on the picture and never over them', async () => {
  const env = await standIn({ w: 390, h: 844 }), app = new App(chat, { env, root: env.root }); app.byHand = true; await app.open(); app.play({ seed: 1 }); const said = []; app.pane.log = [];
  for (let i = 0; i < 600; i++) { env.run(app, 1); const { them } = app.match.world, head = app.show.headOf(them); for (const t of app.pane.log.filter((t) => t.size > 1 && t.y < 600 && !app.match.world.talk.answers?.includes(t.full))) { said.push(t); assert.ok(t.x > 0 && t.x + t.w < 390 && t.y > 0, JSON.stringify(t)); assert.ok(t.x > head.x + head.r || t.x + t.w < head.x - head.r || t.y > head.y + head.r || t.y + t.h < head.y - head.r, JSON.stringify([t, head])); } }
  assert.ok(said.length > 1000);
});
