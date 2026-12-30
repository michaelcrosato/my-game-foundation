// The whole place in the free part of the picture: what is free, how a camera or a canvas is set for it, and the way from the glass to the world and back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { layTakes, largest } from '../base/free.js';
import { shape } from '../base/stage/three.js';
import { App } from '../base/app.js';
import { Frame, onPlane, onGlass } from '../shelf/frame.js';
import { standIn } from '../tools/lib/stand-in.mjs';
import { PLACES } from '../tools/lib/open.mjs';
import bare from './fixtures/bare.js';

const near = (a, b, by, say = '') => assert.ok(Math.abs(a - b) <= by, `${say} ${a} is not ${b}`);
const cross = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
const inside = (a, b, by = 0.01) => a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by;
const boxed = (x, y, w, h) => ({ x, y, w, h, r: x + w, b: y + h });

const TWIN = { move: { kind: 'stick', keys: 'WASD', pad: 'left', touch: 'stick', say: 'Move' }, aim: { kind: 'aim', mouse: true, pad: 'right', touch: 'stick', say: 'Aim' }, dash: { keys: ['Space'], pad: ['Pad4'], touch: { size: 'mid' }, say: 'Dash' }, talk: { keys: ['KeyE'], pad: ['Pad3'], touch: { offered: true }, say: 'Talk' } };
/** A real app on one of the four places, in play. */
const open = async (at, more = {}) => {
  const p = PLACES[at], env = await standIn(p), app = new App({ ...bare, seats: { most: 1 }, clips: {}, actions: TWIN, screens: { play() {} }, begin: () => ({ tray: false, t: 0 }), step(w, { dt }) { w.t += dt; }, bots: { able: () => ({}) }, show: async () => ({ draw() {} }), ...more }, { env, root: env.root }); app.byHand = true; await app.open();
  if (p.device === 'touch') { env.finger.down(9, p.w - 3, 3); env.finger.cancel(9); } else env.key('KeyQ'); env.run(app); app.play({ seed: 1 }); env.run(app, 2); return { env, app, pane: app.pane };
};

// ---- what is free ----
test('takes: strips one after the other, corners in what they leave, a margin less, and nothing for what is not there', () => {
  const { within, named } = layTakes({ score: { top: 60 }, wish: { top: 40 }, tray: { bottom: 90 }, sides: { left: 20, right: 30 }, map: { corner: 'top right', w: 200, h: 140 }, sign: { x: 1, y: 2, w: 3, h: 4 }, gone: null }, boxed(10, 10, 780, 580), { w: 800, h: 600 }), at = (n) => { const { x, y, w, h } = named.get(n); return [x, y, w, h]; };
  assert.deepEqual([at('score'), at('wish'), at('tray')], [[10, 10, 780, 60], [10, 70, 780, 40], [10, 500, 780, 90]]); assert.deepEqual(at('map'), [560, 110, 200, 140]); assert.deepEqual(at('sign'), [1, 2, 3, 4]); assert.equal(named.has('gone'), false); assert.equal(within.w, 780);
  const out = layTakes({ floor: { left: -99, right: -4 } }, boxed(10, 10, 780, 580), { w: 800, h: 600 }).within; assert.deepEqual([out.x, out.r, out.y], [0, 794, 10]);
});
test('the largest free part is the one the place comes out largest in: between the thumbs for a square one, above them for a long one', () => {
  const all = boxed(0, 0, 800, 360), thumbs = [boxed(0, 200, 180, 160), boxed(620, 200, 180, 160)], pick = (s) => { const { x, y, w, h } = largest(all, thumbs, s); return [x, y, w, h]; };
  assert.deepEqual(pick(1), [180, 0, 440, 360]); assert.deepEqual(pick(5), [0, 0, 800, 200]); assert.deepEqual(pick(null), [180, 0, 440, 360]);
  const up = boxed(12, 60, 366, 740), stick = [boxed(12, 420, 140, 200), boxed(12, 620, 366, 180), boxed(260, 450, 118, 170)]; assert.equal(largest(up, stick, 0.4).w, 366, 'a little larger beside the thumb is not worth standing at the side'); assert.ok(largest(up, [boxed(12, 300, 140, 500)], 0.4).x > 100, 'a lot larger is');
  assert.deepEqual(largest(all, []), all); assert.ok(largest(all, [boxed(-1, -1, 900, 900)]).w > 0, 'all of it taken is no crash');
});
test('on all four places the free part keeps clear of edges, notches, thumbs, buttons, also those that are only offered, and the game\'s strips', async () => {
  const want = { tv: [49, 109, 1822, 832], laptop: [32, 92, 1216, 505], 'phone-up': null, 'phone-side': null };
  for (const at of Object.keys(PLACES)) {
    const { app, pane, env } = await open(at, { takes: () => ({ score: { top: 60 }, tray: { bottom: at === 'laptop' ? 90 : at === 'tv' ? 90 : 0 } }) }), f = pane.free, touch = PLACES[at].device === 'touch';
    assert.ok(inside(f, pane.inner), `${at}: ${JSON.stringify(f)}`); assert.ok(f.y >= pane.inner.y + 60 - 0.01); if (want[at]) for (const [i, k] of ['x', 'y', 'w', 'h'].entries()) near(f[k], want[at][i], 1, `${at} ${k}`);
    if (touch) {
      app.devices.seats[0].offer('talk', 'Talk'); env.run(app, 1); const L = app.devices.touch.layout; assert.equal(L.buttons.length, 2); assert.equal(L.sticks.length, 2);
      for (const o of [...L.sticks, ...L.buttons, L.pause]) assert.ok(!cross(f, { x: o.x - o.r, y: o.y - o.r, w: 2 * o.r, h: 2 * o.r }), `${at}: ${o.name ?? o.side ?? 'pause'}`); assert.ok(f.w * f.h > 0.25 * pane.w * pane.h, `${at}: ${f.w} x ${f.h}`);
      const was = { ...f }; app.devices.seats[0].offer('talk', null); env.finger.down(1, 60, pane.h - 120); env.finger.move(1, 90, pane.h - 150); env.run(app, 20); assert.deepEqual(pane.free, was, 'and it stays where it is while they play');
      env.finger.up(1); app.pause(); env.run(app, 20); assert.deepEqual(pane.free, was, 'and behind the pause screen'); app.quit(); env.run(app, 1); assert.ok(pane.free.w * pane.free.h > was.w * was.h, 'on the title there are no thumbs');
    }
  }
});
test('a tray that comes moves the free part softly, never past where it ends, and the game can ask how far it has come', async () => {
  const { app, pane, env } = await open('laptop', { takes: (pane, app) => ({ tray: app.match?.world.tray ? { bottom: 120 } : null }) }), before = pane.free.b; assert.equal(pane.strip('tray'), null);
  app.match.world.tray = true; let last = before; const seen = []; for (let i = 0; i < 60; i++) { env.run(app, 1); const { b } = pane.free; assert.ok(b <= last + 1e-9 && b >= before - 120 - 1e-9 && last - b < 20, `${last} -> ${b}`); last = b; seen.push(pane.strip('tray').k); }
  near(last, before - 120, 0.3); assert.ok(seen[0] > 0 && seen[0] < 0.2 && seen.at(-1) === 1); assert.deepEqual([pane.strip('tray').y, pane.strip('tray').h], [before - 120, 120]);
  app.match.world.tray = false; env.run(app, 3); assert.ok(pane.strip('tray').k > 0.5 && pane.strip('tray').h === 120, 'it can still be drawn going'); env.run(app, 90); assert.equal(pane.strip('tray'), null); near(pane.free.b, before, 0.1);
  app.match.world.tray = true; env.run(app, 60); app.play({ seed: 2 }); env.run(app, 1); near(pane.free.b, before, 0.01, 'a new play is there at once');
});

// ---- a camera ----
const TAN = (fov) => Math.tan((fov * Math.PI) / 360), SCREENS = Object.fromEntries(Object.entries(PLACES).map(([k, { w, h }]) => [k, { w, h }]));
const FREE = { tv: boxed(60, 140, 1500, 800), laptop: boxed(40, 90, 900, 590), 'phone-up': boxed(12, 150, 366, 420), 'phone-side': boxed(200, 20, 440, 340) };
const lens = (fov = 40) => new THREE.PerspectiveCamera(fov, 1, 0.1, 5000), flatLens = () => new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
const corners = ([a, b]) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: (i & 1 ? b : a)[0], y: (i & 2 ? b : a)[1], z: (i & 4 ? b : a)[2] }));
const LONG = [[-20, 0, -4], [20, 1, 4]], TOWER = [[-5, 0, -2], [5, 30, 2]], GARDEN = [[-12, 0, -7], [12, 3, 7]], extent = (l) => ({ x: Math.min(...l.map((p) => p.x)), y: Math.min(...l.map((p) => p.y)), r: Math.max(...l.map((p) => p.x)), b: Math.max(...l.map((p) => p.y)) });

test('long, high and flat places fit the free part on four screens, as large as they go and in the middle of what is over', () => {
  for (const at in SCREENS) for (const cam of [lens(), lens(12), lens(75), flatLens()]) for (const place of [LONG, TOWER, GARDEN]) for (const [yaw, down] of [[0, 0.9], [0.6, 0.3], [2, Math.PI / 2], [0, 0]]) for (const margin of [0, 0.08]) {
    const free = FREE[at], pane = { ...SCREENS[at], free }, name = `${at} ${cam.type} ${cam.fov} ${JSON.stringify(place)} ${yaw} ${down} ${margin}`, v = new Frame().look(cam, pane, { place, yaw, down, margin }), gap = margin * Math.min(free.w, free.h);
    shape(cam, pane.w, pane.h); const e = extent(corners(place).map((p) => { const g = onGlass(cam, pane, p); assert.equal(g.behind, false, name); return g; })), left = e.x - free.x, right = free.r - e.r, top = e.y - free.y, low = free.b - e.b;
    for (const s of [left, right, top, low]) assert.ok(s >= gap - 0.01, `${name}: ${[left, right, top, low]}`); near(Math.min(left, right, top, low), gap, 0.01, `${name}: as large as it goes`);
    near(left, right, 0.5, `${name}: across`); near(top, low, 0.5, `${name}: up`); assert.equal(v.seen, 1); assert.equal(v.part, false);
  }
});
test('nothing is stretched, and the stage leaves a camera alone that has a view of its own', () => {
  for (const at in SCREENS) for (const cam of [lens(), flatLens()]) {
    const pane = { ...SCREENS[at], free: FREE[at] }, v = new Frame().look(cam, pane, { place: [[-6, -4, 0], [6, 4, 0]], down: 0 }), was = [...cam.projectionMatrix.elements]; shape(cam, pane.w, pane.h); assert.deepEqual([...cam.projectionMatrix.elements], was);
    const o = onGlass(cam, pane, { x: 0, y: 0 }), a = onGlass(cam, pane, { x: 1, y: 0 }), b = onGlass(cam, pane, { x: 0, y: 1 }); near(a.x - o.x, v.k, 1e-6); near(o.y - b.y, v.k, 1e-6); near(a.y, o.y, 1e-6);
  }
  const own = lens(); own.setViewOffset(1000, 1000, 100, 0, 800, 450); const was = [...own.projectionMatrix.elements]; shape(own, 1280, 720); assert.deepEqual([...own.projectionMatrix.elements], was, 'a game\'s own off-centre view');
  own.clearViewOffset(); shape(own, 1280, 720); near(own.aspect, 16 / 9, 1e-9);
});
test('when the town grows the picture eases out: never past its end, the same at 30 and 144 frames a second, and all of it is in at the end', () => {
  const pane = { ...SCREENS.laptop, free: FREE.laptop }, grow = (fps) => {
    const f = new Frame(), cam = lens(), far = []; f.look(cam, pane, { place: [[-8, 0, -2], [8, 6, 2]], down: 0.2 });
    for (let i = 0; i < fps * 3; i++) { f.look(cam, pane, { place: [[-8, 0, -2], [8, 16, 2]], down: 0.2, dt: 1 / fps }); far.push(f.view.far); if (i === fps - 1) far.mid = f.view.far; } return { far, cam };
  }, a = grow(30), b = grow(144), end = new Frame().look(lens(), pane, { place: [[-8, 0, -2], [8, 16, 2]], down: 0.2 }).far;
  for (const { far } of [a, b]) for (let i = 1; i < far.length; i++) assert.ok(far[i] >= far[i - 1] - 1e-9 && far[i] <= end + 1e-9, `${far[i - 1]} -> ${far[i]}, ${end}`); near(a.far.mid, b.far.mid, 1e-6); near(a.far.at(-1), end, 0.01); assert.ok(a.far[0] < end - 3, 'it does take its time');
  // it shrinks as softly
  const f = new Frame(), cam = lens(), end2 = lens(); f.look(cam, pane, { place: TOWER }); const was = cam.position.clone(); new Frame().look(end2, pane, { place: GARDEN }); f.look(cam, pane, { place: GARDEN, dt: 1 / 60 }); assert.ok(cam.position.distanceTo(was) < 0.07 * was.distanceTo(end2.position));
});
test('the place stays in the free part while a tray slides in: that has been eased already', () => {
  const f = new Frame(), cam = lens(), pane = { w: 1280, h: 720, free: boxed(40, 40, 1200, 640) };
  for (let i = 0; i <= 40; i++) { pane.free = boxed(40, 40, 1200, 640 - i * 8); f.look(cam, pane, { place: GARDEN, dt: 1 / 60 }); const e = extent(corners(GARDEN).map((p) => onGlass(cam, pane, p))); assert.ok(e.b <= pane.free.b + 0.01 && e.y >= pane.free.y - 0.01, `${i}`); }
});
test('the hero is never lost: over the top of the town, thrown to the far end, on a phone where only a part shows', () => {
  for (const at in SCREENS) for (const cam of [lens(), flatLens()]) for (const least of [0, 30]) {
    const pane = { ...SCREENS[at], free: FREE[at] }, f = new Frame(), hero = { x: 0, y: 1, z: 0, r: 0.8 }; f.look(cam, pane, { place: LONG, down: 0.9, hero, least });
    for (let i = 0; i < 400; i++) {
      if (i % 90 === 50) { hero.x = i % 180 === 50 ? 19 : -19; hero.z = i % 180 === 50 ? -3 : 3; }                 // thrown from one end to the other, in one frame
      else { hero.x = Math.max(-19, Math.min(19, hero.x + Math.sin(i * 0.05) * 0.5)); hero.y = 1 + Math.max(0, Math.sin(i * 0.07)) * 9; }
      f.look(cam, pane, { place: LONG, down: 0.9, hero, least, dt: 1 / 60 }); const g = onGlass(cam, pane, hero), r = hero.r * f.view.k * 0.5; assert.ok(g.x - r >= pane.free.x && g.x + r <= pane.free.r && g.y - r >= pane.free.y && g.y + r <= pane.free.b, `${at} ${cam.type} ${least} ${i}: ${JSON.stringify([g, hero])}`);
    }
  }
});
test('where it would come out too small, a part of it shows, which goes along with the hero as far as the place goes, and says how much is in', () => {
  const pane = { ...SCREENS['phone-up'], free: FREE['phone-up'] }, cam = lens(), f = new Frame(), go = (x, z = 0) => { f.cut(); return f.look(cam, pane, { place: LONG, down: 1, least: 24, margin: 0, hero: { x, y: 0, z } }); };
  const v = go(0); assert.ok(v.part); near(v.k, 24, 0.5); assert.ok(v.seen > 0.3 && v.seen < 0.45, `${v.seen}`); near(onGlass(cam, pane, { x: 0, y: 0, z: 0 }).x, 195, 0.5); assert.ok(v.more.left > 8 && v.more.right > 8); near(v.more.left, v.more.right, 0.1);
  const e = go(19), end = extent(corners(LONG).map((p) => onGlass(cam, pane, p))); near(end.r, pane.free.r, 0.5, 'not past its end'); near(e.more.right, 0, 1e-6); assert.ok(e.more.left > 20);
  const whole = f.look(lens(), { ...SCREENS.tv, free: FREE.tv }, { place: LONG, down: 1, least: 24 }); assert.ok(!whole.part && whole.seen === 1, 'and on the TV all of it');
  // a place that grows past that size goes over from the one to the other without a jump
  const g = new Frame(); let last = null; for (let i = 0; i < 200; i++) { const wide = 7 + i * 0.02; g.cut(); g.look(cam, pane, { place: [[-wide, 0, -9], [wide, 1, 9]], down: 0.8, least: 20, hero: { x: 0, y: 0, z: 0 } }); if (last) assert.ok(cam.position.distanceTo(last) < 0.2, `${i}: ${cam.position.distanceTo(last)}`); last = cam.position.clone(); } assert.ok(g.view.part);
  // up and down as well, seen from the side and from above
  for (const down of [0.1, 1]) { const h = new Frame(); h.look(cam, pane, { place: down === 1 ? [[-4, 0, -30], [4, 1, 30]] : [[-4, 0, -2], [4, 60, 2]], down, least: 24, hero: { x: 0, y: down === 1 ? 0 : 30, z: 0 } }); assert.ok(h.view.more.up > 5 && h.view.more.down > 5 && h.view.seen < 0.5, JSON.stringify(h.view)); near(h.view.k, 24, 2.5); }
});
test('a quarter turn: only where the long side comes out a fifth larger, and not in the middle of a play', () => {
  const cam = lens(), at = (name, o = {}) => { const f = new Frame(), v = f.look(cam, { ...SCREENS[name], free: FREE[name] }, { place: LONG, down: 1.1, turn: 'auto', ...o }); return [f, v]; };
  const [, tv] = at('tv'); assert.equal(tv.turned, false); const [f, up] = at('phone-up'); assert.ok(up.turned); near(up.yaw, Math.PI / 2, 1e-9); const [, not] = at('phone-up', { turn: false }); assert.ok(up.k > 1.2 * (not.turned ? 0 : at('phone-up', { turn: false })[1].k)); assert.equal(at('phone-up', { place: [[-7, 0, -7], [7, 1, 7]] })[1].turned, false);
  const pane = { ...SCREENS['phone-up'], free: FREE['phone-up'] }; f.look(cam, pane, { place: [[-9, 0, -4], [9, 1, 30]], down: 1.1, turn: 'auto', dt: 1 / 60 }); assert.ok(f.view.turned, 'it grew the other way: the picture stays as it is'); f.look(cam, { ...SCREENS.tv, free: FREE.tv }, { place: LONG, down: 1.1, turn: 'auto', dt: 1 / 60 }); assert.equal(f.view.turned, false);
  const e = extent(corners(LONG).map((p) => onGlass(cam, { ...SCREENS.tv, free: FREE.tv }, p))); assert.ok(e.r - e.x > e.b - e.y);
});
test('from the glass to the world and back to a millimetre, on floors and walls, through a lens and without', () => {
  for (const at in SCREENS) for (const cam of [lens(), lens(15), flatLens()]) for (const turn of [false, true]) {
    const pane = { ...SCREENS[at], free: FREE[at] }, f = new Frame(); f.look(cam, pane, { place: GARDEN, yaw: 0.4, down: 0.7, turn });
    for (const p of [{ x: 0, y: 0, z: 0 }, { x: -11.7, y: 0.9, z: 6.2 }, { x: 9, y: 2.5, z: -7 }]) for (const plane of [{ y: p.y }, { z: p.z }, { x: p.x }]) { const g = onGlass(cam, pane, p), w = onPlane(cam, g.x / pane.w, g.y / pane.h, plane); assert.deepEqual(Object.keys(w).sort(), ['x', 'y', 'z'].filter((k) => !(k in plane))); for (const k in w) near(w[k], p[k], 1e-3, `${at} ${cam.type} ${k}`); }
  }
  const cam = lens(60); cam.position.set(0, 2, 0); const sky = onPlane(cam, 0.5, 0.1, { y: 0 }); assert.ok(sky.z < -100 && Math.abs(sky.x) < 1e-6 * 100 && Number.isFinite(sky.z), JSON.stringify(sky)); assert.equal(onGlass(cam, { w: 100, h: 100 }, { x: 0, y: 2, z: 5 }).behind, true);
});

// ---- on a canvas ----
test('flat: a scale and a place that fit, the way back, the hero, a part, and a quarter turn', () => {
  for (const at in SCREENS) {
    const pane = { ...SCREENS[at], free: FREE[at] }, f = new Frame(), place = { x: -3, y: 2, w: 24, h: 14 }, { free } = pane, v = f.flat(pane, { place, margin: 0 }), a = v.to(-3, 2), b = v.to(21, 16);
    near(v.k, Math.min(free.w / 24, free.h / 14), 1e-6, at); near(a.x, v.x + v.k * -3, 1e-6); near(a.y, v.y + v.k * 2, 1e-6); near(a.x - free.x, free.r - b.x, 1e-6); near(a.y - free.y, free.b - b.y, 1e-6); assert.ok(a.x >= free.x - 1e-6 && b.y <= free.b + 1e-6 && b.x > a.x && b.y > a.y);
    const back = v.from(...Object.values(v.to(4.5, 9.25))); near(back.x, 4.5, 1e-6); near(back.y, 9.25, 1e-6);
    const m = []; v.put({ transform: (...l) => m.push(...l) }); near(m[0] * 5 + m[2] * 6 + m[4], v.to(5, 6).x, 1e-9); near(m[1] * 5 + m[3] * 6 + m[5], v.to(5, 6).y, 1e-9);
  }
  const pane = { ...SCREENS['phone-up'], free: boxed(12, 100, 366, 600) }, f = new Frame(), place = { x: 0, y: 0, w: 60, h: 10 }, v = f.flat(pane, { place, turn: 'auto' }); assert.ok(v.turned); const o = v.to(0, 0), x = v.to(1, 0), y = v.to(0, 1); near(x.y - o.y, -v.k, 1e-6, 'its x goes up the screen'); near(y.x - o.x, v.k, 1e-6, 'and nothing is mirrored'); const p = v.from(100, 300), q = v.to(p.x, p.y); near(q.x, 100, 1e-6); near(q.y, 300, 1e-6);
  const g = new Frame(), hero = { x: 5, y: 5, r: 1 }; g.flat(pane, { place, least: 20, hero }); assert.ok(g.view.part); near(g.view.k, 20, 1e-6); near(g.view.to(0, 0).x, pane.free.x + 0.04 * 366, 1); near(g.view.seen, 0.28, 0.05);
  for (let i = 0; i < 100; i++) { hero.x = i < 30 ? 5 : 55; g.flat(pane, { place, least: 20, hero, dt: 1 / 60 }); const h = g.view.to(hero.x, 5); assert.ok(h.x - 20 >= pane.free.x - 1e-6 && h.x + 20 <= pane.free.r + 1e-6); }
});
test('in a game: the frame stands right in the first picture of a play, and a tray moves place and pointer together', async () => {
  const seen = {}, { app, pane, env } = await open('phone-side', { takes: (pane, app) => ({ score: { top: 30 }, tray: app.match?.world.tray ? { bottom: 80 } : null }), begin: () => ({ tray: false, at: null }), step(w, { seats }) { w.at = seats[0].point('spot')?.at ?? null; },
    actions: { spot: { kind: 'point', mouse: true, pad: 'left', touch: { tap: true }, say: 'Point' }, dig: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Dig' } },
    show: async (app) => { const frame = (seen.frame = new Frame()), cam = (seen.cam = lens()); app.devices.seats[0].project = (u, v) => onPlane(cam, u, v); return { begin() { frame.cut(); }, draw(w, alpha, a, dt) { if (w) (seen.all ??= []).push({ ...frame.look(cam, a.pane, { place: GARDEN, dt }) }); } }; } });
  assert.ok(Math.abs(seen.all[0].far - seen.all.at(-1).far) < 1e-6, 'no gliding in'); assert.ok(pane.wants > 1); const e = extent(corners(GARDEN).map((p) => onGlass(seen.cam, pane, p))); assert.ok(inside({ x: e.x, y: e.y, w: e.r - e.x, h: e.b - e.y }, pane.free, 0.5));
  app.match.world.tray = true; env.run(app, 90); assert.ok(seen.all.at(-1).far > seen.all[0].far * 1.05); const g = onGlass(seen.cam, pane, { x: 3, z: -2 }); app.devices.seats[0].pointer = { x: g.x / pane.w, y: g.y / pane.h }; env.run(app, 2); near(app.match.world.at.x, 3, 1e-3); near(app.match.world.at.z, -2, 1e-3); assert.deepEqual(app.errors, []);
});
