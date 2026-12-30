// The show: the camera, the world, the frog and everything that flies off it. It never changes the rules.
import { Blend } from '../../base/index.js';
import { LEVELS, lineAt } from './levels.js';
import { hookAt, platAt, platGone, hookGone, birdAt, pikeAt, boltAt, pickHook, MOUTH, SPIT, HELD } from './rules.js';
import { THEMES, FROGS } from './themes.js';
import { Shelf, strip, plat, hook, moonFace, ROUND, WIDE, disc, fade, mix, lit, seeded } from './art.js';
import { frog, SIZE } from './frog.js';
import { sounds, Tune } from './sounds.js';
import { face } from './type/bagel-fat-one-400.js';
import { marks } from './marks.js';
import { titleScene } from './title.js';
import { carp, snail, jury } from './folk.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PINK = '#ff4f93';
/** What things taste of, the first time you lick each in a level. */
const TASTES = { bud: 'petals', cattail: 'fluff', bell: 'tin', lantern: 'hot!', shoot: 'salad', firefly: 'batteries', kite: 'string', balloon: 'party', star: 'popping candy', comet: 'ice lolly' };
/** What the one who caught you has to say about it. */
const BLEH = { water: ['Tastes of frog.', 'Frog again.', 'Still frog.', 'Too much frog.', 'I had frog earlier.', 'Needs salt.'], beak: ['Tastes of frog.', 'Chewy.'], jaws: ['Tastes of frog.', 'Bleh.'], thorn: ['Ow.', 'Pointy.'], bolt: ['Tastes of toast.', 'Crispy.'], fall: ['Wrong way.', 'The moon is up.', 'Up, not down.'] };
const ease = (a, b, half, dt) => b + (a - b) * 2 ** (-dt / half);

export async function make(app, stage, tell) {
  await tell('Finding a frog', 0.2); await app.pane.useFace(face, 'sans-serif');
  await tell('Wetting its tongue', 0.5); sounds(app.sound);
  const shelf = new Shelf(app.env), blend = new Blend(), tune = new Tune(app);
  let time = 0, bits = [], cam = null, frogAt = null, pose = null, ghost = null, trail = [], ticks = 0, rnd = seeded(5), shake = 0, flash = 0, kick = {}, gulp = 0, squash = 0, squashV = 0, tongue = null, words = [], card = 0, fish = null, licked = [], tasted = {}, best = 0, spits = 0, said = 0, verdict = null, ribbon = [], punch = 0;
  const used = {};
  const puff = (n, f) => { if (app.hurrying) return; for (let i = 0; i < n; i++) { const p = { t: 0, long: 0.6, vx: 0, vy: 0, g: 0, r: 0.1, col: '#fff', kind: 'dot', turn: rnd() * 6, spin: (rnd() - 0.5) * 8, ...f(i) }; bits.push(p); } if (bits.length > 320) bits.splice(0, bits.length - 320); };
  const T = () => THEMES[show.world?.level ?? show.scene ?? 0];
  const world0 = () => show.world?.level ?? 0;
  const splash = (x, y, n, col) => puff(n, () => ({ x: x + (rnd() - 0.5), y, vx: (rnd() - 0.5) * 9, vy: -4 - rnd() * 9, g: 26, r: 0.06 + rnd() * 0.12, long: 0.8, col }));
  const ring = (x, y, r, col, long = 0.4) => puff(1, () => ({ x, y, r, col, long, kind: 'ring' }));

  const show = {
    world: null, scene: 0, shelf, tune, time: () => time, hero: () => (show.world?.dead ? null : frogAt),
    /** The scene behind a menu: the title's own, or a level at rest. */
    begin(world) {
      show.world = world; bits = []; cam = frogAt = null; tongue = null; trail = []; ticks = 0; kick = {}; words = []; gulp = squash = squashV = 0; card = 0; flash = 0; show.snap = null; show.sprayed = false; fish = verdict = null; licked = LEVELS[world.level].hooks.map(() => 0); tasted = {}; best = 0; spits = said = 0; ribbon = []; punch = 0; tune.hot = 0;
      pose = { ang: 0, back: [-0.2, 0], front: [0.3, 0], run: 0, bvx: 0, bvy: 0, blink: 2, stretch: 0 };
      for (const key of [...shelf.kept.keys()]) { const [kind, id] = key.split('/'); if (kind === 'plat' ? Math.floor(id / 100) !== world.level : +id !== world.level) shelf.kept.delete(key); }      // one level's pictures at a time
      ghost = app.demo ? null : marks(app).ghost(world.level); tune.level(world.level);
    },
    stepped(world, first) {
      const b = world.b, was = blend.now.get('b'); blend.keep('b', [b.x, b.y], first || !was || Math.hypot(was[0] - b.x, was[1] - b.y) > 2); if (first) return;
      if (ticks++ % 3 === 0 && world.goal === 0 && trail.length < 6000) trail.push(Math.round(b.x * 20), Math.round(b.y * 20));
    },
    trail: () => trail,
    settle() { bits = []; shake = flash = 0; squash = squashV = 0; card = 9; words = []; if (show.world) { cam = null; if (show.world.b.rope >= 0) tongue = { i: show.world.b.rope, out: 1 }; } },
    on: {
      jump(e) { used.jump = 1; squashV = 7; puff(5, () => ({ x: e.x + (rnd() - 0.5) * 0.6, y: e.y, vx: (rnd() - 0.5) * 3, vy: -rnd() * 1.5, r: 0.12, long: 0.35, col: fade(T().ground[1], 0.7) })); },
      kick(e) { used.wall = 1; squashV = 7; puff(6, () => ({ x: e.x, y: e.y, vx: -Math.sign(show.world.b.vx) * -rnd() * 4, vy: (rnd() - 0.5) * 4, r: 0.1, long: 0.35, col: fade(T().ground[1], 0.8) })); },
      land(e) { squashV = -Math.min(9, e.v * 0.55); kick[`p${e.i}`] = e.v; puff(Math.min(10, e.v * 0.5), () => ({ x: e.x + (rnd() - 0.5) * 0.8, y: e.y, vx: (rnd() - 0.5) * 7, vy: -rnd() * 2, r: 0.12, long: 0.4, col: fade(T().ground[1], 0.7) })); },
      bounce(e) { squashV = 11; kick[`p${e.i}`] = 24; ring(e.x, e.y, 1.6, '#ffffff'); puff(10, () => ({ x: e.x, y: e.y, vx: (rnd() - 0.5) * 9, vy: -rnd() * 7, g: 16, r: 0.13, long: 0.6, col: T().ground[3], kind: 'petal' })); },
      lick(e) { used.lick = e.chain; best = Math.max(best, e.chain); if (!licked[e.i]) licked[e.i] = time + 0.001; punch = 1; if (!app.hurrying) { app.sound.play(`t-${e.look}`, { gain: 0.8 }); if (!tasted[e.look]) { tasted[e.look] = 1; words.push({ x: e.x + 1.2, y: e.y + 0.4, t: 0, long: 1.5, small: 1, say: TASTES[e.look], col: '#ffd9ea' }); } puff(6 + Math.min(10, e.chain * 2), (i) => ({ x: e.x, y: e.y, vx: Math.cos(i * 2.4) * (3 + rnd() * 5), vy: Math.sin(i * 2.4) * (3 + rnd() * 5) - 2, g: 14, r: 0.09 + rnd() * 0.08, long: 0.5, kind: 'petal', col: i % 2 ? T().ground[3] : '#ffffff' })); } tongue = { i: e.i, out: app.hurrying ? 1 : 0 }; kick[`h${e.i}`] = 1; ring(e.x, e.y, 0.9, PINK, 0.3); if (e.chain > 1) words.push({ x: e.x, y: e.y - 1.1, t: 0, long: 1, big: Math.min(1, (e.chain - 1) * 0.22), say: `${e.chain}`, col: ['#ffffff', '#ffffff', '#ffe48a', '#ffb84a', '#ff8ac0'][Math.min(4, e.chain - 1)] }); app.devices.seats[0].rumble?.(0.25, 0.1, 40); },
      let(e) { tongue = tongue && { ...tongue, back: 1, tx: 0 }; if (e.v > 9) puff(5, () => ({ x: e.x, y: e.y, vx: (rnd() - 0.5) * 2, vy: rnd() * 2, r: 0.09, long: 0.4, col: 'rgba(255,255,255,0.7)' })); },
      fling(e) { tongue = null; shake = Math.max(shake, 0.25); kick[`h${e.i}`] = 1.6; ring(e.x, e.y, 2, '#ffffff'); puff(14, (i) => ({ x: e.x, y: e.y, vx: Math.cos(i / 14 * TAU) * 7, vy: Math.sin(i / 14 * TAU) * 7, r: 0.1, long: 0.45, col: T().ground[1] })); },
      eat(e) { gulp = 1; ring(e.x, e.y, 0.8, '#ffffff', 0.35); words.push({ x: e.x, y: e.y - 1.7, t: 0, say: `${e.count} of 5`, col: '#d8ff6a' }); puff(8, (i) => ({ x: e.x, y: e.y, vx: Math.cos(i) * 4, vy: Math.sin(i) * 4, r: 0.08, long: 0.4, col: '#eaff8a' })); if (!app.hurrying) show.snap = { x: e.x, y: e.y, t: 0 }; },
      flower(e) { kick[`f${e.i}`] = 1; if (e.i === 0 && world0() === 0 && !marks(app).data.levels[0].done) words.push({ x: e.x, y: e.y + 1.5, t: 0, long: 2.4, hold: 1, small: 1, say: 'the snail keeps your place', col: '#ffffff' }); puff(14, () => ({ x: e.x, y: e.y - 1, vx: (rnd() - 0.5) * 6, vy: -2 - rnd() * 5, g: 9, r: 0.13, long: 1, col: ['#ffffff', T().ground[3], '#ffe9a0'][Math.floor(rnd() * 3)], kind: 'petal' })); },
      dead(e) { shake = 0.6; best = 0; spits++; said++; verdict = null; if (e.why === 'water' && T().water) fish = { x: e.x, t: 0 }; if (!app.hurrying) { const say = BLEH[e.why], first = Math.min(said - 1, say.length - 1); words.push({ x: e.x, y: (e.why === 'water' ? -2.5 : e.y - 1.8), t: -0.24, long: 1.5, hold: 1, small: 1, say: said <= say.length ? say[first] : say[Math.floor(rnd() * say.length)], col: '#fff2cc' }); app.sound.play('spit', { after: 1 }); } tongue = null; app.devices.seats[0].rumble?.(0.7, 0.5, 160); if (e.why === 'water' && T().water) splash(e.x, 0, 26, T().water[2]); else puff(12, (i) => ({ x: e.x, y: e.y - 0.4, vx: Math.cos(i) * 7, vy: Math.sin(i) * 7, r: 0.13, long: 0.35, col: i % 3 ? '#ffe48a' : '#ffffff' })); },
      back(e) { cam && (cam.hop = 1); ring(e.x, e.y - 0.5, 1.4, '#ffffff'); puff(10, () => ({ x: e.x, y: e.y - 0.4, vx: (rnd() - 0.5) * 5, vy: -rnd() * 5, g: 9, r: 0.12, long: 0.7, col: T().ground[3], kind: 'petal' })); pose.ang = 0; },
      puff(e) { puff(14, () => ({ x: e.x + (rnd() - 0.5) * e.w, y: e.y + 0.3, vx: (rnd() - 0.5) * 4, vy: (rnd() - 0.6) * 3, r: 0.32, long: 0.6, col: 'rgba(255,255,255,0.8)' })); },
      burst(e) { const [x, y] = hookAt(LEVELS[show.world.level], show.world, e.i); puff(16, (i) => ({ x, y, vx: Math.cos(i) * 5 * rnd(), vy: Math.sin(i) * 5 * rnd(), g: 5, r: 0.12, long: 0.6, col: i % 2 ? '#fff0a8' : T().ground[3] })); },
      goal(e) { shake = 0.15; tongue = { goal: true, out: 0 }; void e; },
    },
    draw(world, alpha, app2, dt) {
      time += dt; tune.play(app.screen); easeOff();
      const c = stage.begin(), W = stage.w, H = stage.h;
      if (!world) { drawTitle(c, W, H, dt); return; }
      const l = LEVELS[world.level], t = THEMES[world.level], b = world.b, phone = Math.min(W, H) < 520, tallScreen = H > W;
      const ppu = tallScreen ? W / 12.4 : H / (phone ? 10.6 : 12.6); shelf.size(ppu * stage.dpr); if (show.warm !== world) { show.warm = world; l.plats.forEach((p, i) => plat(shelf, world.level * 100 + i, p, t)); }      // the floors are painted before you run, not as they come into sight
      const zoom = (punch = Math.max(0, punch - dt * 5)) * 0.022 * app.settings.shake + (world.level === 9 && world.goal > 0.35 ? 1 - 0.5 * (1 - (1 - clamp((app.hurrying || card > 8 ? 9 : world.goal - 0.35) / 1.3, 0, 1)) ** 3) : 1), at = blend.at('b', alpha), [px, py] = at ? [at[0], at[1]] : [b.x, b.y], vw = W / ppu / zoom, vh = H / ppu / zoom;
      // ---- camera: ahead of the frog, easing up and down with the level's own floor ----
      const aim = { x: px + clamp(b.vx * 0.3 + b.face * 0.8 + 0.8, -vw * 0.13, vw * 0.2), y: clamp((py - 1.6) * 0.62 + (lineAt(l, px + 2) - 3) * 0.38, py - vh * 0.34, py + vh * 0.26) };
      if (world.goal > 0.42 && !show.sprayed) { show.sprayed = true; const [gx, gy, gr] = l.goal, a = Math.atan2(b.fromY - gy, b.fromX - gx), X = gx + Math.cos(a) * gr, Y = gy + Math.sin(a) * gr; ring(X, Y, 2.4, '#ffffff', 0.5); ring(X, Y, 1.5, PINK, 0.4); puff(34, (i) => ({ x: X, y: Y, vx: Math.cos(a + (rnd() - 0.5) * 2.6) * (3 + rnd() * 9), vy: Math.sin(a + (rnd() - 0.5) * 2.6) * (3 + rnd() * 9) - 3, g: 12 * l.gravity, r: 0.1 + rnd() * 0.13, long: 0.9 + rnd() * 0.5, kind: i % 2 ? 'petal' : 'dot', col: ['#ffffff', PINK, '#ffe9a0', t.ground[3]][i % 4] })); }
      if (world.goal) { aim.x = world.level === 9 ? l.goal[0] - 1.5 : (l.goal[0] + px) / 2; aim.y = l.goal[1] + (world.level === 9 ? 1.4 : tallScreen ? 1 : phone ? 1.9 : 1.5) - (world.level === 4 ? 1.5 : 0); }
      const foot = t.water ? (tallScreen ? 9.5 : 2.5) : 60; aim.y = Math.min(aim.y, foot - vh / 2); aim.x = Math.max(aim.x, vw / 2 - (tallScreen ? 3.4 : 5.5));
      if (!cam) cam = { ...aim }; const far = Math.hypot(aim.x - cam.x, aim.y - cam.y); const quick = far > 12 ? 0.07 : 0.13; cam.x = ease(cam.x, aim.x, quick, dt); cam.y = ease(cam.y, aim.y, quick * 1.15, dt);
      shake = Math.max(0, shake - dt * 1.6); const sh = shake ** 2 * app.settings.shake * 0.9, sx = Math.sin(time * 71) * sh, sy = Math.cos(time * 83) * sh;
      const cx = cam.x + sx - vw / 2, cy = cam.y + sy - vh / 2; frogAt = { x: (px - cx) * ppu * zoom, y: (py - 0.5 - cy) * ppu * zoom, r: 0.6 * ppu * zoom };
      backdrop(c, W, H, world.level, cam.x, cam.y, ppu, dt);
      c.save(); c.scale(ppu * zoom, ppu * zoom); c.translate(-cx, -cy); c.lineCap = c.lineJoin = 'round';
      const seen = (x, r = 2) => x > cx - r && x < cx + vw + r;

      // ---- weather that pushes ----
      for (const [x, y, w, h, ax, ay] of l.winds ?? []) if (x + w > cx && x < cx + vw) { if (ay) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(240,255,235,0)'); g.addColorStop(0.35, 'rgba(240,255,235,0.3)'); g.addColorStop(1, 'rgba(240,255,235,0.42)'); c.fillStyle = g; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.16; for (let i = 0; i < 5; i++) { const u = (time * 0.55 + i / 5) % 1, Y = y + h * (1 - u); c.globalAlpha = Math.sin(u * Math.PI); c.beginPath(); c.moveTo(x + w / 2 - 0.7, Y + 0.45); c.lineTo(x + w / 2, Y); c.lineTo(x + w / 2 + 0.7, Y + 0.45); c.stroke(); } c.globalAlpha = 1; } c.strokeStyle = 'rgba(255,255,255,0.42)'; for (let i = 0; i < (ay ? 13 : 26); i++) { const s = seeded(i * 77 + x | 0), u = (time * (ay ? 1.1 : 0.7) * (0.7 + s() * 0.6) + s()) % 1, q = s(); c.globalAlpha = Math.sin(u * Math.PI) * 0.8; c.lineWidth = 0.05 + q * 0.05; c.beginPath(); if (ay) { const X = x + q * w, Y = y + h * (1 - u); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.sin(time * 3 + i) * 0.3, Y - 0.9, X, Y - 1.8); } else { const X = x + u * w, Y = y + q * h; c.moveTo(X, Y); c.quadraticCurveTo(X + 1.2, Y - 0.2, X + 2.4, Y + Math.sin(time * 2 + i) * 0.2); } c.stroke(); } c.globalAlpha = 1; }
      // ---- what is behind the floor: strings, the goal's rays, birds ----
      const [gx, gy, gr] = l.goal;
      if (seen(gx, gr * 3)) rays(c, gx, gy, gr, t, world.level === 9 ? 1.25 : 2.1);
      for (const o of l.birds ?? []) if (seen(o[0], 5)) heron(c, o, birdAt(o, world.t), t);
      if (seen(gx, gr * 4)) { c.save(); c.translate(gx, gy); c.scale(gr, gr); const k = world.goal ? clamp((world.goal - 0.4) / 0.6, 0, 1) : 0, jolt = world.goal > 0.4 ? Math.sin((world.goal - 0.4) * 26) * Math.exp(-(world.goal - 0.4) * 5) * 0.09 : 0; c.scale(1 + jolt, 1 - jolt); if (world.level === 9) c.drawImage(moonPic(), -1, -1, 2, 2); else ROUND[world.level](c, { t: time, lick: k, look: [(px - gx) / gr, (py - gy) / gr] }); if (k > 0) wetMark(c, Math.atan2(b.fromY - gy, b.fromX - gx), k, world.level === 9 ? 0.3 : 1); c.restore(); }
      l.hooks.forEach((h, i) => { if (!seen(h.x, 9)) return; const gone = hookGone(h, world.hs[i]); if (gone && !(h.once || h.sink)) return; const [hx, hy] = hookAt(l, world, i), k = (kick[`h${i}`] = Math.max(0, (kick[`h${i}`] ?? 0) - dt * 2.4)); c.save(); if (gone) c.globalAlpha = 0.14; c.translate(hx, hy); const s = 1 + Math.sin(k * 14) * k * 0.2; c.scale(s * 1.15, s * 1.15); hook(c, h.look, time, t, { x: h.x, y: h.y, high: 16, sunk: Math.max(0, world.hs[i]), licked: licked[i] ? Math.min(1, (time - licked[i]) * 4) : 0 }); if (licked[i] && h.look !== 'bud' && !gone) { c.fillStyle = 'rgba(255,79,147,0.55)'; disc(c, 0.02, 0.02, 0.27, 0.23, 0.4); c.fillStyle = 'rgba(255,255,255,0.85)'; disc(c, -0.08, -0.07, 0.07, 0.04, -0.6); } c.restore(); });
      // ---- floors ----
      l.plats.forEach((p, i) => { const [x, y] = platAt(p, world.t); if (x + p.w < cx - 2 || x > cx + vw + 2) return; const s = world.ps[i], k = (kick[`p${i}`] = Math.max(0, (kick[`p${i}`] ?? 0) - dt * 40)); if (platGone(p, s)) { if (s > 2.1) { c.globalAlpha = (s - 2.1) * 1.4; shelf.put(c, plat(shelf, world.level * 100 + i, p, t), x, y); c.globalAlpha = 1; } return; } const soft = ['pad', 'lotus', 'awning', 'cloud', 'puff', 'bouncy', 'boat', 'goose', 'puffrock', 'branch', 'mat'].includes(p.look), d = soft ? Math.sin(k * 0.5) * Math.min(0.24, k * 0.012) + (b.g === i ? 0.07 : 0) : 0, j = p.puff && s > 0.05 ? Math.sin(time * 60) * 0.05 : 0;
        if (p.look === 'goose') { c.fillStyle = '#5068b8'; const f = Math.sin(time * 5 + i); c.beginPath(); c.moveTo(x + 0.8, y + 0.4); c.quadraticCurveTo(x + 0.2, y - f * 1.3, x - 0.6, y - f * 2.2 + 0.2); c.quadraticCurveTo(x + 1.4, y - f * 1.2, x + 2.2, y + 0.4); c.fill(); }
        if (p.bounce) { c.save(); c.translate(x + p.w / 2, y + 0.4); const q = Math.sin(k * 0.62) * k * 0.012; c.scale(1 + q, 1 - q * 1.6); shelf.put(c, plat(shelf, world.level * 100 + i, p, t), -p.w / 2, -0.4); c.restore(); } else shelf.put(c, plat(shelf, world.level * 100 + i, p, t), x + j, y + d);
        if (p.look === 'pad' || p.look === 'dock' || p.look === 'stall' || p.look === 'awning') posts(c, p, x, y, t); });
      thorns(c, l, t, seen);
      if (l.jury && seen(l.jury[0], 4)) { const [jx, jy] = l.jury, near = px > jx - 6.5 && !world.dead; if (near && !verdict && !app.demo) { const n = clamp(3 + best * 2 - (spits ? 1 : 0), 1, 10); verdict = { t: 0, marks: [clamp(n + (best > 1 ? 1 : 0), 1, 10), n, clamp(n - (best > 3 ? 0 : 2), 1, 10)] }; best = 0; spits = 0; if (!app.hurrying) app.sound.play('cards', { pitch: n >= 7 ? 1.4 : n < 4 ? 0.7 : 1 }); } if (verdict) { if (verdict.t < 0.9 && verdict.t + dt >= 0.9 && verdict.marks[1] >= 9 && !app.hurrying) { app.sound.play('cheer'); puff(26, () => ({ x: jx + (rnd() - 0.5) * 3.6, y: jy - 2.4, vx: (rnd() - 0.5) * 9, vy: -4 - rnd() * 6, g: 12, r: 0.13, long: 1.2, kind: 'petal', col: ['#ffe48a', PINK, '#ffffff', '#8ae0ff'][Math.floor(rnd() * 4)] })); } verdict.t += dt; } jury(c, jx, jy, verdict?.marks, verdict ? clamp(verdict.t / 0.9, 0, 1) : 0, time, [px - jx, py - 0.5 - jy + 0.9], { font: app.pane.face(0.7) }); }
      l.flowers.forEach(([x, y], i) => { if (seen(x)) snail(c, x, y, i <= world.flower, (kick[`f${i}`] = Math.max(0, (kick[`f${i}`] ?? 0) - dt * 1.6)), time, [px - x - 0.9, py - 0.5 - y + 1.2]); });
      l.flies.forEach(([x, y], i) => { if (!world.flies[i] && seen(x)) fly(c, x + Math.sin(time * 2.3 + i * 2) * 0.16, y + Math.cos(time * 3.1 + i) * 0.13, i); });
      for (const o of l.pikes ?? []) { const h = pikeAt(o, world.t), warn = pikeAt(o, world.t + 0.5); if (h !== null) pike(c, o[0], -h, pikeAt(o, world.t + 0.03) > h); else if (warn !== null && t.water) { c.strokeStyle = fade(t.water[2], 0.8); c.lineWidth = 0.09; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(o[0], 0.1, 0.5 + ((time * 2 + i / 3) % 1) * 1.2, 0.16, 0, 0, TAU); c.stroke(); } } }
      for (const o of l.bolts ?? []) bolt(c, o, boltAt(o, world.t), cy);
      signs(c, l, world, app);

      // ---- the ghost of the best run ----
      if (ghost && !world.goal) { const k = world.t * 20, i = Math.floor(k) * 2; if (ghost[i + 3] !== undefined) { const u = k % 1, X = (ghost[i] + (ghost[i + 2] - ghost[i]) * u) / 20, Y = (ghost[i + 1] + (ghost[i + 3] - ghost[i + 1]) * u) / 20; c.save(); c.globalAlpha = 0.34; c.translate(X, Y); const f = Math.sign(ghost[i + 2] - ghost[i]) || 1; c.scale(f * SIZE, SIZE); frog(c, { skin: ['#ffffff', '#c8d8f0', '#ffffff', '#ffffff', '#ffffff'], back: [-0.5, 0.1], front: [0.5, -0.1] }); c.restore(); } }

      // ---- where it could go ----
      if (!world.dead && !world.goal) {
        if (b.rope < 0 && b.g < 0 || b.g >= 0) { const i = pickHook(world, l, app.match.n, Math.sign(b.vx) || b.face); if (i >= 0) { const [hx, hy] = hookAt(l, world, i), air = b.g < 0; c.save(); c.translate(hx, hy); c.rotate(time * 1.4); c.strokeStyle = air ? '#ffffff' : 'rgba(255,255,255,0.55)'; c.lineWidth = air ? 0.13 : 0.07; c.setLineDash([0.42, 0.3]); c.beginPath(); c.arc(0, 0, 1.15 + Math.sin(time * 8) * 0.05, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); if (air) { c.strokeStyle = 'rgba(255,110,170,0.6)'; c.lineWidth = 0.07; c.setLineDash([0.16, 0.3]); c.beginPath(); c.moveTo(px, py - 0.6); c.lineTo(hx, hy); c.stroke(); c.setLineDash([]); } } }
        if (b.rope >= 0 && !b.zip) { let vx = b.vx * 1.06, vy = b.vy * 1.06 - (b.vy < 3 ? app.match.n.pop : 0), x = px, y = py - 0.4; c.fillStyle = '#ffffff'; for (let i = 1; i < 11; i++) { for (let k = 0; k < 4; k++) { vy += app.match.n.fall * l.gravity / 60; x += vx / 60; y += vy / 60; } c.globalAlpha = 0.95 - i * 0.07; disc(c, x, y, 0.135 - i * 0.006); } c.globalAlpha = 1; }
      }
      ribbons(c, world, px, py, dt); if (!world.dead) hero(c, world, l, px, py, dt); else tumble(c, world, px, py);
      drawBits(c, dt);
      if (fish) { fish.t += dt; if (fish.t > 1.3) fish = null; else { if (fish.t < 0.24 && fish.t + dt >= 0.24) splash(fish.x, 0, 14, t.water?.[2] ?? '#ffffff'); carp(c, fish.x, fish.t, t); } }
      // ---- water in front ----
      if (t.water) { const [top, deep, glint] = t.water, y = 0.32, g = c.createLinearGradient(0, y, 0, y + 4); g.addColorStop(0, fade(top, 0.72)); g.addColorStop(0.5, fade(mix(top, deep, 0.7), 0.94)); g.addColorStop(1, deep); c.fillStyle = g; c.beginPath(); c.moveTo(cx - 1, cy + vh + 1); for (let x = Math.floor(cx) - 1; x < cx + vw + 1.5; x += 0.5) c.lineTo(x, y + Math.sin(x * 1.1 + time * 1.6) * 0.07 + Math.sin(x * 0.43 - time) * 0.05); c.lineTo(cx + vw + 1, cy + vh + 1); c.fill(); c.fillStyle = glint; for (let i = 0; i < 34; i++) { const s = seeded(i * 91 + 3), wide = 30, x = cx + ((s() * wide - cx * 0.9 + 9000) % wide), yy = 0.45 + s() ** 1.6 * 4, w = (0.3 + s() * 1.1) * (0.6 + 0.4 * Math.sin(time * 2 + i)); c.globalAlpha = (0.5 - yy * 0.09) * (0.5 + 0.5 * Math.sin(time * 1.7 + i * 2)); c.fillRect(x, yy, w, 0.045); } c.globalAlpha = 1; }
      for (const m of words) { m.t += dt; if (m.t < 0) continue; const k = m.t / (m.long ?? 0.8), rise = m.hold ? Math.min(0.4, m.t) : k * 0.9, mx = m.hold ? clamp(m.x, cx + 3.6, cx + vw - 3.6) : m.x, my = m.hold ? clamp(m.y, cy + 2, cy + vh - 1.4) : m.y, px2 = (m.small ? 0.62 : 0.92 + (m.big ?? 0) * 0.9) * (m.t < 0.09 ? 0.5 + m.t * 9 : 1 + Math.max(0, 0.19 - m.t) * 1.6); c.globalAlpha = clamp(2 - k * 2, 0, 1); c.font = app.pane.face(px2, ''); c.textAlign = 'center'; c.lineWidth = px2 * 0.24; c.strokeStyle = t.veil; c.strokeText(m.say, mx, my - rise); c.fillStyle = m.col; c.fillText(m.say, mx, my - rise); } c.globalAlpha = 1; words = words.filter((m) => m.t < (m.long ?? 0.8));
      c.restore();
      motes(c, W, H, t, cam, ppu); fore(c, W, H, t, cam, ppu, world.level);
      if (flash > 0 && app.settings.flashes) { c.fillStyle = `rgba(255,255,240,${flash * 0.35})`; c.fillRect(0, 0, W, H); } flash = Math.max(0, flash - dt * 4);
      card += dt; show.card = card; void app2; if (app.screen === 'play' && !app.demo) { const sp = Math.hypot(b.vx, b.vy); app.sound.hold('rush', { gain: world.dead || b.g >= 0 ? 0 : clamp((sp - 8) / 12, 0, 1) * 0.16, from: 420 + sp * 70 }); }
    },
  };
  /** On a slow machine the picture gets a little softer, and the game stays quick. */
  let looked = 0; const easeOff = () => { if (app.byHand || app.screen !== 'play' || ++looked % 150 || app.pace.length < 120 || app.sharp <= 0.5) return; const p = [...app.pace].sort((a, b) => a - b)[70]; if (p > 22) { app.sharp = Math.max(0.5, app.sharp * 0.8); app.pace.length = 0; app.fit(); } };
  app.frogSkin = () => FROGS[marks(app).frog].c;

  // ---- the frog on the screen: where its feet are, which way it leans, and its tongue ----
  function hero(c, w, l, x, y, dt) {
    const b = w.b, p = pose, dir = b.face || 1, ground = b.g >= 0, sp = Math.hypot(b.vx, b.vy); let want = 0, back, front, look = [1, -0.1], mouth = 0, footA = 0, bob = 0, stretch = 0;
    squashV += (-squash * 420 - squashV * 17) * dt; squash += squashV * dt; squash = clamp(squash, -0.45, 0.45);
    let target = null; if (tongue?.goal) target = [l.goal[0], l.goal[1]]; else if (b.rope >= 0) target = hookAt(l, w, b.rope);
    if (target) {
      const u = [(target[0] - x) * dir, target[1] - (y - 0.5)]; want = w.goal ? clamp(Math.atan2(u[1], u[0]) + 0.5, -0.8, 0.8) : clamp(Math.atan2(u[1], u[0]) + 0.46, -1.9, 1.1); const lag = clamp(-b.vx * dir * 0.045, -0.7, 0.7); back = [-0.42 + lag * 0.6, 0.36 - Math.abs(lag) * 0.2]; front = [0.34 + lag * 0.4, 0.12]; look = u; mouth = 1; footA = 1.2; stretch = clamp(sp * 0.012, 0, 0.2);
      if (w.goal > 0.42) { back = [0.1, 0.2]; front = [0.6, -0.1]; }
    } else if (ground) {
      p.run += b.vx * dir * dt * 1.9; const go = clamp(Math.abs(b.vx) / 5, 0, 1), a = p.run; back = [-0.2 + Math.cos(a) * 0.36 * go, -Math.max(0, Math.sin(a)) * 0.26 * go]; front = [0.3 + Math.cos(a + 2.4) * 0.3 * go, -Math.max(0, Math.sin(a + 2.4)) * 0.22 * go]; bob = -Math.abs(Math.sin(a * 0.5 + 0.6)) * 0.2 * go; want = Math.sin(a) * 0.12 * go; stretch = go * 0.06 + Math.sin(time * 2.4) * 0.015; footA = 0;
      const near = Math.hypot(l.goal[0] - x, l.goal[1] - y) < 16; if (near) look = [(l.goal[0] - x) * dir, l.goal[1] - y];
    } else if (b.wall && b.vy > 0) { want = -0.9; back = [0.1, 0.16]; front = [0.42, -0.3]; look = [-1, -0.4]; footA = -0.4; }
    else { const k = clamp(b.vy / 13, -1, 1); want = clamp(k * 0.6, -0.55, 0.6); back = k < 0 ? [-0.62, 0.28 + k * -0.1] : [-0.56, 0.02]; front = k < 0 ? [0.42, -0.06] : [0.62, -0.16]; footA = k < 0 ? 2.2 : 0.4; stretch = clamp(sp * 0.014, 0, 0.24); look = [1, k * 0.9]; }
    const q = 1 - 2 ** (-dt / (ground ? 0.028 : 0.05)); p.ang += (want - p.ang) * q; for (const [a, v] of [[p.back, back], [p.front, front]]) { a[0] += (v[0] - a[0]) * q; a[1] += (v[1] - a[1]) * q; } p.stretch += (stretch - p.stretch) * q;
    p.blink -= dt; if (p.blink < -0.12) p.blink = 1.5 + rnd() * 3; gulp = Math.max(0, gulp - dt * 3.4);
    // a soft light behind it, so that it never sinks into the scene
    const g = c.createRadialGradient(x, y - 0.5, 0.2, x, y - 0.5, 1.7); g.addColorStop(0, 'rgba(255,255,235,0.42)'); g.addColorStop(1, 'rgba(255,255,235,0)'); c.fillStyle = g; disc(c, x, y - 0.5, 1.7);
    // the mouth's place in the world, for the tongue to come out of
    const ca = Math.cos(p.ang), sa = Math.sin(p.ang), lx = 0.46, ly = -0.42, my0 = -0.42, m = [x + dir * SIZE * (lx * ca - (ly - my0) * sa), y + bob + SIZE * (my0 + lx * sa + (ly - my0) * ca)];
    if (show.snap) mouth = 1;
    c.save(); c.translate(x, y + bob); c.scale(dir * SIZE, SIZE); c.translate(0, -0.42); c.rotate(p.ang); c.translate(0, 0.42); c.scale(1 - squash * 0.55, 1 + squash); frog(c, { skin: app.frogSkin(), rim: '#fffbe6', stretch: p.stretch, back: p.back, front: p.front, look, blink: p.blink < 0 ? 1 : 0, mouth, footA, fat: Math.sin(gulp * Math.PI) * 0.14 }); c.restore();
    if (tongue) {
      if (tongue.back) { tongue.out -= dt * 11; if (tongue.out <= 0) tongue = null; else { const h = hookAt(l, w, tongue.i); lick(c, m, [m[0] + (h[0] - m[0]) * tongue.out, m[1] + (h[1] - m[1]) * tongue.out], 0.3 * tongue.out, 0); } }
      else if (target) { tongue.out = Math.min(1, tongue.out + dt * (tongue.goal ? 7 : 20)); let end = target; if (tongue.goal) { const [gx, gy, r] = l.goal, d = Math.hypot(m[0] - gx, m[1] - gy) || 1; end = [gx + (m[0] - gx) / d * r * 0.9, gy + (m[1] - gy) / d * r * 0.9]; } lick(c, m, [m[0] + (end[0] - m[0]) * tongue.out, m[1] + (end[1] - m[1]) * tongue.out], tongue.out < 1 ? 0.5 : 0, tongue.out >= 1 ? 1 : 0); }
      else tongue = null;
    }
    if (show.snap) { const s = show.snap; s.t += dt * 7; if (s.t >= 1) show.snap = null; else { const k = Math.sin(s.t * Math.PI); lick(c, m, [m[0] + (s.x - m[0]) * k, m[1] + (s.y - m[1]) * k], 0, 0); } }
  }
  /** On the way back from somebody's mouth: over and over, eyes shut, legs out. */
  function tumble(c, w, x, y) { if (w.why !== 'fall' && w.why !== 'thorn' && w.why !== 'bolt' && w.dead > SPIT - HELD) return; const k = (SPIT - w.dead) / SPIT; c.save(); c.translate(x, y - 0.4); c.rotate(-k * TAU * 1.75); c.scale(SIZE, SIZE); c.translate(0, 0.36); frog(c, { skin: w.why === 'bolt' ? ['#4a4458', '#241c34', '#8a849c', '#ff9d2e', '#241c34'] : app.frogSkin(), rim: '#fffbe6', back: [-0.6, 0.1], front: [0.66, -0.1], blink: 1, mouth: 0.6, footA: 1.4 }); c.restore(); if (!app.hurrying && w.why === 'water' && rnd() < 0.5) puff(1, () => ({ x, y: y - 0.4, vx: (rnd() - 0.5) * 3, vy: rnd() * 2, g: 20, r: 0.1, long: 0.5, col: T().water?.[2] ?? '#ffffff' })); }
  /** From the second lick in a row the frog draws a band behind it, wider and warmer with each. */
  function ribbons(c, w, x, y, dt) {
    const b = w.b, on = b.g < 0 && !w.dead && b.chain > 1 && !w.goal; tune.hot = ease(tune.hot ?? 0, w.dead || b.g >= 0 ? 0 : b.chain, 0.12, dt); for (const p of ribbon) p.t += dt; if (on) ribbon.push({ x, y: y - 0.45, t: 0, n: b.chain }); while (ribbon.length && ribbon[0].t > 0.42) ribbon.shift(); if (ribbon.length < 3) return;
    const cols = ['#ffffff', '#ffe48a', PINK]; c.lineCap = 'butt'; for (let j = 0; j < 3; j++) { c.fillStyle = cols[2 - j]; const wide = [1, 0.62, 0.26][j]; c.globalAlpha = 0.62; c.beginPath(); const L = [], R = []; ribbon.forEach((p, i) => { const q = ribbon[Math.min(ribbon.length - 1, i + 1)], o = ribbon[Math.max(0, i - 1)], dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1, s = (1 - p.t / 0.42) * Math.min(0.62, 0.16 + p.n * 0.09) * wide; L.push([p.x - dy / d * s, p.y + dx / d * s]); R.push([p.x + dy / d * s, p.y - dx / d * s]); }); [...L, ...R.reverse()].forEach(([X, Y], i) => c[i ? 'lineTo' : 'moveTo'](X, Y)); c.closePath(); c.fill(); } c.globalAlpha = 1; c.lineCap = 'round';
  }
  function lick(c, a, b, wave, stuck) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, k = Math.sin(time * 40) * wave;
    for (const [w, col] of [[0.3, '#8a1450'], [0.2, PINK]]) { c.strokeStyle = col; c.lineWidth = w * (stuck ? clamp(1.15 - d * 0.05, 0.75, 1.1) : 1); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + dx * 0.5 + nx * k, a[1] + dy * 0.5 + ny * k, b[0], b[1]); c.stroke(); c.fillStyle = col; disc(c, b[0], b[1], w * (stuck ? 1.35 : 1)); }
    c.strokeStyle = 'rgba(255,214,232,0.9)'; c.lineWidth = 0.055; c.beginPath(); c.moveTo(a[0] + nx * 0.05, a[1] + ny * 0.05); c.quadraticCurveTo(a[0] + dx * 0.5 + nx * (k + 0.05), a[1] + dy * 0.5 + ny * (k + 0.05), b[0], b[1]); c.stroke();
  }
  function wetMark(c, a, k, s) { c.save(); c.rotate(a); c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.clip(); c.strokeStyle = 'rgba(255,79,147,0.5)'; c.lineWidth = 0.36 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.98, 0.1 * s); c.quadraticCurveTo(0.8, (0.1 - 0.3 * k) * s, 0.9, (0.1 - 0.75 * k) * s); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.05 * s; c.stroke(); c.restore(); }

  // ---- small things in the world ----
  function rays(c, x, y, r, t, big) { c.save(); c.translate(x, y); const g = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * big); g.addColorStop(0, 'rgba(255,255,240,0.75)'); g.addColorStop(1, 'rgba(255,255,240,0)'); c.fillStyle = g; disc(c, 0, 0, r * big); c.rotate(time * 0.12); const q = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * big * 1.15); q.addColorStop(0, 'rgba(255,255,240,0.42)'); q.addColorStop(1, 'rgba(255,255,240,0)'); c.fillStyle = q; for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * big * 1.15, -r * 0.16); c.lineTo(r * big * 1.15, r * 0.16); c.fill(); } c.restore(); }
  function fly(c, x, y, i) { const g = c.createRadialGradient(x, y, 0, x, y, 0.85); g.addColorStop(0, 'rgba(240,255,150,0.75)'); g.addColorStop(1, 'rgba(240,255,150,0)'); c.fillStyle = g; disc(c, x, y, 0.85); c.fillStyle = 'rgba(255,255,255,0.85)'; const f = Math.sin(time * 70 + i) * 0.4; disc(c, x - 0.15, y - 0.2, 0.09, 0.22, -0.6 - f); disc(c, x + 0.15, y - 0.2, 0.09, 0.22, 0.6 + f); c.fillStyle = '#22183a'; disc(c, x, y, 0.17, 0.14); c.fillStyle = '#ff4060'; disc(c, x + 0.1, y - 0.03, 0.055); }
  function posts(c, p, x, y, t) { if (p.look === 'pad') return; c.strokeStyle = mix(t.ground[2], t.ground[0], 0.25); c.lineWidth = 0.17; for (const u of p.w > 6 ? [0.1, 0.37, 0.63, 0.9] : [0.12, 0.88]) { c.beginPath(); c.moveTo(x + p.w * u, y + 0.5); c.lineTo(x + p.w * u, y + Math.max(3, 3 - y)); c.stroke(); } }
  function thorns(c, l, t, seen) { for (const [x, y, w] of l.spikes ?? []) if (seen(x + w / 2, w)) { const r = seeded(9); c.strokeStyle = '#5a0f3a'; c.lineWidth = 0.17; c.beginPath(); c.moveTo(x, y); for (let u = 0; u <= w; u += 0.5) c.quadraticCurveTo(x + u - 0.25, y - 0.75 * Math.abs(Math.sin(u * 2)) - 0.1, x + u, y - 0.12); c.stroke(); for (let u = 0; u < w; u += 0.24) { const h = 0.45 + r() * 0.42, a = (r() - 0.5) * 0.5; c.fillStyle = r() < 0.5 ? '#ff3a4e' : '#c81848'; c.beginPath(); c.moveTo(x + u - 0.1, y - 0.05); c.lineTo(x + u + a, y - h); c.lineTo(x + u + 0.14, y - 0.05); c.fill(); } } }
  function pike(c, x, y, up) { c.save(); c.translate(x, y); c.rotate(up ? -1.35 : 1.35); c.scale(1.25, 1.25); c.strokeStyle = '#1c1238'; c.lineWidth = 0.17; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-1.5, 0); c.quadraticCurveTo(-0.4, -0.62, 0.7, -0.26); c.lineTo(1.25, -0.3); c.lineTo(0.7, 0); c.lineTo(1.2, 0.26); c.quadraticCurveTo(-0.2, 0.56, -1.5, 0); c.moveTo(-1.3, 0); c.lineTo(-1.95, -0.45); c.lineTo(-1.95, 0.45); c.closePath(); c.stroke(); lit(c, (q) => { q.moveTo(-1.5, 0); q.quadraticCurveTo(-0.4, -0.62, 0.7, -0.26); q.lineTo(1.25, -0.3); q.lineTo(0.7, 0); q.lineTo(1.2, 0.26); q.quadraticCurveTo(-0.2, 0.56, -1.5, 0); q.closePath(); }, '#e8344e', '#ffc0a0', 0, 0.12); c.fillStyle = '#e8344e'; c.beginPath(); c.moveTo(-1.3, 0); c.lineTo(-1.95, -0.45); c.lineTo(-1.95, 0.45); c.fill(); c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(0.74 + i * 0.16, -0.24); c.lineTo(0.82 + i * 0.16, -0.06); c.lineTo(0.9 + i * 0.16, -0.26); c.fill(); } disc(c, 0.42, -0.2, 0.12); c.fillStyle = '#1a1030'; disc(c, 0.45, -0.2, 0.06); c.restore(); }
  function heron(c, [x, y], k, t) {
    const hx = x + 1.7, body = y - 3.3, tip = k < 0 ? [x + 0.9, y - 5.4 - k * -0.5] : [x + 0.7 - k * 0.7, y - 4.9 + k * 4.8], ink = '#e9ecfa'; c.save(); c.lineCap = 'round';
    c.strokeStyle = '#e86a4a'; c.lineWidth = 0.11; c.beginPath(); c.moveTo(hx + 0.5, body + 0.4); c.lineTo(hx + 0.3, body + 2); c.lineTo(hx + 0.6, y + 3); c.moveTo(hx + 0.9, body + 0.4); c.lineTo(hx + 1.1, body + 2); c.lineTo(hx + 0.9, y + 3); c.stroke();
    const line = (w) => { c.strokeStyle = '#1c1238'; c.lineWidth = w; c.lineJoin = 'round'; }; line(0.18); c.beginPath(); c.moveTo(hx - 0.6, body - 0.2); c.quadraticCurveTo(hx + 0.6, body - 1, hx + 2.9, body + 0.7); c.quadraticCurveTo(hx + 0.6, body + 1.1, hx - 0.6, body - 0.2); c.closePath(); c.stroke();
    lit(c, (q) => { q.moveTo(hx - 0.6, body - 0.2); q.quadraticCurveTo(hx + 0.6, body - 1, hx + 2.6, body + 0.5); q.quadraticCurveTo(hx + 0.6, body + 1.1, hx - 0.6, body - 0.2); q.closePath(); }, '#a9b2dc', ink, 0, 0.16); c.fillStyle = '#5a62a4'; c.beginPath(); c.moveTo(hx + 0.8, body); c.quadraticCurveTo(hx + 1.8, body + 0.1, hx + 2.9, body + 0.8); c.quadraticCurveTo(hx + 1.2, body + 0.8, hx + 0.8, body); c.fill();
    const head = [tip[0] + 0.5, tip[1] - 0.8 + (k < 0 ? 0.3 : 0)]; line(0.48); c.beginPath(); c.moveTo(hx - 0.3, body); c.bezierCurveTo(hx - 1.1, body - 0.9, head[0] + 1.2, head[1] - 0.4, head[0], head[1]); c.stroke(); c.fillStyle = '#1c1238'; disc(c, head[0], head[1], 0.38, 0.33); c.strokeStyle = ink; c.lineWidth = 0.32; c.beginPath(); c.moveTo(hx - 0.3, body); c.bezierCurveTo(hx - 1.1, body - 0.9, head[0] + 1.2, head[1] - 0.4, head[0], head[1]); c.stroke();
    c.fillStyle = ink; disc(c, head[0], head[1], 0.3, 0.25); c.strokeStyle = '#2a2a5a'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(head[0] + 0.1, head[1] - 0.16); c.lineTo(head[0] + 0.9, head[1] - 0.5); c.stroke();
    c.fillStyle = k > 0.3 ? '#ff3a4e' : k < 0 ? '#ff8a3a' : '#ffb84a'; c.beginPath(); const a = Math.atan2(tip[1] - head[1], tip[0] - head[0]), n = [-Math.sin(a) * 0.15, Math.cos(a) * 0.15]; c.moveTo(head[0] + n[0], head[1] + n[1]); c.lineTo(tip[0], tip[1] + 0.35); c.lineTo(head[0] - n[0], head[1] - n[1]); c.closePath(); line(0.15); c.stroke(); c.fill(); c.fillStyle = '#1a1838'; disc(c, head[0] - 0.05, head[1] - 0.06, 0.07);
    if (k !== 0) { c.strokeStyle = 'rgba(255,58,78,0.85)'; c.lineWidth = 0.08; c.setLineDash([0.2, 0.16]); c.beginPath(); c.ellipse(x, y - 0.03, 0.8, 0.16, 0, 0, TAU); c.stroke(); c.setLineDash([]); } c.restore();
  }
  function bolt(c, [x, y], k, top) { if (!k) return; if (k < 2) { c.fillStyle = `rgba(255,70,90,${0.1 + k * 0.16})`; c.fillRect(x - 1, top - 1, 2, y - top + 1); c.strokeStyle = `rgba(255,240,200,${k})`; c.lineWidth = 0.07; for (let i = 0; i < 4; i++) { const a = time * 20 + i * 1.7; c.beginPath(); c.moveTo(x + Math.cos(a) * 0.5, y - 0.1 - Math.abs(Math.sin(a)) * k); c.lineTo(x + Math.cos(a) * 0.9, y - 0.4 - Math.abs(Math.sin(a * 1.3)) * k * 1.4); c.stroke(); } return; } if (flash < 0.1 && !app.hurrying && app.screen === 'play') { app.sound.play('thunder', { gain: 0.6 }); shake = Math.max(shake, 0.3); } flash = Math.max(flash, 0.7); for (const [w, col] of [[1.1, 'rgba(255,250,200,0.35)'], [0.42, '#fff2a8'], [0.18, '#ffffff']]) { const q = seeded(Math.floor(time * 20)); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x + q() - 0.5, top - 1); for (let u = top; u < y; u += 1.1) c.lineTo(x + (q() - 0.5) * 1.3, u); c.lineTo(x, y); c.stroke(); }}
  function signs(c, l, w, a) {
    const seat = a.devices.seats[0]; if (a.demo) return;
    for (const [x, y, what] of l.signs) {
      const done = { move: Math.abs(w.b.x - l.start[0]) > 4 || w.flower >= 0, jump: w.flower >= 0, lick: w.flower >= 1, wall: w.flower >= 1 }[what], k = (kick[`s${what}`] = ease(kick[`s${what}`] ?? 0, done ? 0 : Math.abs(w.b.x - x) < 9 ? 1 : 0, 0.1, 1 / 60)); if (k < 0.02) continue;
      const btn = a.touching ? (what === 'move' ? 'left thumb' : 'pink button') : seat.prompt(what === 'move' ? 'move' : 'jump').text, say = { move: 'run', jump: 'jump', lick: 'in the air: hold to lick', wall: 'jump off the wall, up you go' }[what];
      c.save(); c.globalAlpha = k; c.translate(x, y - (a.pane.place === 'phone-side' ? 3.7 : 4.3) - Math.sin(time * 2) * 0.08); c.font = a.pane.face(0.6); c.textAlign = 'center'; c.textBaseline = 'middle'; const bw = Math.max(1, c.measureText(btn).width + 0.56); c.fillStyle = 'rgba(10,20,50,0.35)'; rr(c, -bw / 2, -0.44, bw, 1.02, 0.3); c.fill(); c.fillStyle = '#ffffff'; rr(c, -bw / 2, -0.5, bw, 0.95, 0.3); c.fill(); c.fillStyle = '#1a2448'; c.fillText(btn, 0, 0); c.font = a.pane.face(0.62); c.lineWidth = 0.17; c.strokeStyle = THEMES[w.level].veil; c.strokeText(say, 0, 1.12); c.fillStyle = '#ffffff'; c.fillText(say, 0, 1.12); c.restore();
    }
  }
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  function drawBits(c, dt) {
    for (const p of bits) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = clamp(1 - p.t / p.long, 0, 1); if (p.kind === 'ring') { c.strokeStyle = p.col; c.globalAlpha = k; c.lineWidth = 0.14 * k + 0.02; c.beginPath(); c.arc(p.x, p.y, p.r * (1.2 - k * 0.8), 0, TAU); c.stroke(); } else { c.globalAlpha = Math.min(1, k * 2); c.fillStyle = p.col; if (p.kind === 'petal') disc(c, p.x, p.y, p.r * 1.5, p.r * 0.8, p.turn + p.t * p.spin); else disc(c, p.x, p.y, p.r * (0.3 + k * 0.7)); } } c.globalAlpha = 1; bits = bits.filter((p) => p.t < p.long);
  }

  // ---- far away ----
  let moonCv = null, moonSize = 0; const moonPic = () => { const want = Math.ceil(Math.min(1400, Math.min(stage.w, stage.h) * stage.dpr * 1.5)); if (!moonCv || moonSize !== want) { moonSize = want; moonCv = app.env.document.createElement('canvas'); moonCv.width = moonCv.height = want; const m = moonCv.getContext('2d'); m.translate(want / 2, want / 2); moonFace(m, want / 2 - 1); } return moonCv; };
  function backdrop(c, W, H, k, x, y, ppu) {
    const t = THEMES[k], g = c.createLinearGradient(0, 0, 0, H); t.sky.forEach((s, i) => g.addColorStop([0, 0.36, 0.7, 1][i], s)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (t.stars) { const r = seeded(k * 31 + 5); c.fillStyle = '#ffffff'; for (let i = 0; i < t.stars; i++) { const sx = (r() * W * 1.2 - x * ppu * 0.02 * (1 + (i % 3)) + W * 9) % (W * 1.2) - W * 0.1, sy = r() * H * (k > 7 ? 1 : 0.6), s = 0.5 + r() * 1.5; c.globalAlpha = (0.35 + r() * 0.65) * (0.7 + 0.3 * Math.sin(time * (1 + r() * 2) + i)); c.fillRect(sx, sy, s, s); if (i % 23 === 0) { c.fillRect(sx - s * 2, sy + s * 0.3, s * 5, s * 0.4); c.fillRect(sx + s * 0.3, sy - s * 2, s * 0.4, s * 5); } } c.globalAlpha = 1; }
    if (t.earth) { const r = Math.max(W, H) * 0.55, ex = W * 0.24 - x * 0.6, ey = H + r * 0.62 - y * 0.8; const a = c.createRadialGradient(ex, ey, r * 0.94, ex, ey, r * 1.12); a.addColorStop(0, 'rgba(130,200,255,0.55)'); a.addColorStop(1, 'rgba(130,200,255,0)'); c.fillStyle = a; disc(c, ex, ey, r * 1.12); const e = c.createRadialGradient(ex, ey - r * 0.5, r * 0.2, ex, ey, r); e.addColorStop(0, '#4fb4e8'); e.addColorStop(1, '#1a4a9c'); c.fillStyle = e; disc(c, ex, ey, r); c.save(); c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.clip(); c.fillStyle = '#5fc07a'; for (const [a1, b1, s] of [[-0.4, -0.7, 0.24], [-0.2, -0.62, 0.18], [0.3, -0.8, 0.2], [0.45, -0.7, 0.16], [0, -0.45, 0.13]]) disc(c, ex + a1 * r, ey + b1 * r, s * r, s * r * 0.5, 0.3); c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 9; i++) disc(c, ex + Math.sin(i * 2.2 + time * 0.01) * r * 0.7, ey - r * (0.45 + (i % 4) * 0.13), r * 0.17, r * 0.018, 0.15); c.restore(); }
    if (t.moon) { const [mx, my, mr, a] = t.moon, R = mr * Math.min(W, H) * (H > W ? 1.25 : 1), X = W * mx - x * 0.5, Y = H * my - y * ppu * 0.015, gl = c.createRadialGradient(X, Y, R * 0.8, X, Y, R * 3.4); gl.addColorStop(0, `rgba(255,250,225,${0.5 * a})`); gl.addColorStop(1, 'rgba(255,250,225,0)'); c.fillStyle = gl; disc(c, X, Y, R * 3.4); c.globalAlpha = a; c.drawImage(moonPic(), X - R, Y - R, R * 2, R * 2); c.globalAlpha = 1; }
    c.save(); c.scale(ppu, ppu); const vw = W / ppu, vh = H / ppu, floorY = vh / 2 - y;                         // where the water would be on the screen
    t.layers.forEach(([what, col, edge, par, up, big], i) => { const s = strip(shelf, `${k}/${i}`, what, col, edge, big, mix(t.haze ? t.haze : col, t.haze ? col : t.sky[3], t.haze ? 0.3 : 0.55)), foot = t.water ? floorY * (0.35 + par * 0.65) + (1 - (0.35 + par * 0.65)) * vh * 0.76 - up : vh * 0.86 - up - y * par * 0.12; let X = -((x * par) % WIDE + WIDE) % WIDE; for (; X < vw; X += WIDE - 0.02) c.drawImage(s.cv, X, foot + s.y0, s.w, s.h); if (foot + 6 < vh && what !== 'nebula' && what !== 'drift') { c.fillStyle = mix(t.haze ? t.haze : col, t.haze ? col : t.sky[3], t.haze ? 0.3 : 0.55); c.fillRect(0, foot + 5.9, vw, vh); } });
    if (t.beams) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const X = ((i * 7.3 - x * 0.16) % 44 + 44) % 44 - 6, w = 0.9 + (i * 37 % 10) * 0.16, a = 0.035 + 0.035 * Math.sin(time * 0.5 + i * 2), g = c.createLinearGradient(0, -1, 0, vh); g.addColorStop(0, fade(t.beams, a * 2)); g.addColorStop(1, fade(t.beams, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(X, -1); c.lineTo(X + w, -1); c.lineTo(X - vh * 0.55 + w * 2.6, vh); c.lineTo(X - vh * 0.55 - w, vh); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    if (t.mist) { const m = c.createLinearGradient(0, vh * 0.45, 0, vh); m.addColorStop(0, fade(t.mist, 0)); m.addColorStop(1, fade(t.mist, 0.5)); c.fillStyle = m; c.fillRect(0, vh * 0.45, vw, vh); c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(250,255,210,0.1)'; const X = ((i * 9 - x * 0.2) % 36 + 36) % 36 - 4; c.beginPath(); c.moveTo(X, -1); c.lineTo(X + 1.6, -1); c.lineTo(X - 3.4, vh); c.lineTo(X - 7, vh); c.fill(); } }
    if (t.sea) { const m = c.createLinearGradient(0, vh * 0.7, 0, vh); m.addColorStop(0, fade(t.sea, 0)); m.addColorStop(1, fade(t.sea, 0.85)); c.fillStyle = m; c.fillRect(0, vh * 0.7, vw, vh); }
    c.restore();
  }
  function motes(c, W, H, t, at, ppu) {
    const [kind, col] = t.motes, n = kind === 'rain' ? 90 : 26; c.fillStyle = c.strokeStyle = col;
    for (let i = 0; i < n; i++) { const r = seeded(i * 57 + 11), z = 0.5 + r() * 0.8, sp = r(); let x = r() * W * 1.2, y = r() * H * 1.2; const ox = at.x * ppu * z * 0.7, oy = at.y * ppu * z * 0.5;
      if (kind === 'rain') { x += time * 420 * z; y += time * 900 * z; } else if (kind === 'leaf') { x -= time * 26 * z; y += time * 34 * z; } else if (kind === 'spark' || kind === 'smoke') y -= time * 22 * z; else x += Math.sin(time * 0.5 + i) * 26 + time * 9 * z;
      x = ((x - ox) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * 0.1; y = ((y - oy) % (H * 1.2) + H * 1.2) % (H * 1.2) - H * 0.1;
      if (kind === 'rain') { c.globalAlpha = 0.34 * z; c.lineWidth = 1.3 * z; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 9 * z, y - 21 * z); c.stroke(); } else if (kind === 'firefly') { const a = 0.5 + 0.5 * Math.sin(time * (1 + sp * 2) + i * 3); c.globalAlpha = a * 0.28; disc(c, x, y, 7 * z); c.globalAlpha = a; disc(c, x, y, 2 * z); } else if (kind === 'leaf') { c.globalAlpha = 0.7; disc(c, x, y, 5 * z, 1.7 * z, time * (0.5 + sp) + i); } else { c.globalAlpha = (0.25 + 0.4 * sp) * (0.6 + 0.4 * Math.sin(time * 2 + i)); disc(c, x, y, (1 + sp * 1.6) * z * ppu / 50); } }
    c.globalAlpha = 1;
  }
  function fore(c, W, H, t, at, ppu, k) {                      // things right at the lens, only along the bottom edge
    if (k > 7) { shade(c, W, H, t); return; }
    c.save(); c.scale(ppu, ppu); const vw = W / ppu, vh = H / ppu, low = clamp(at.y + vh / 2, -40, 9), s = shelf.get(`fore/${k}`, 0, -3, WIDE, 4, (q) => { const r = seeded(k * 9 + 2); q.fillStyle = t.fore; for (let i = 0; i < 9; i++) { const x = i * 4 + r() * 2; if (k === 7) { for (let j = 0; j < 5; j++) disc(q, x + j * 0.5, 0.9 - r() * 0.3, 0.6 + r() * 0.3); continue; } for (let j = 0; j < 9; j++) { const a = (r() - 0.5) * 2.2, l = 0.8 + r() * 1.5; q.beginPath(); q.moveTo(x + j * 0.1 - 0.1, 1); q.quadraticCurveTo(x + j * 0.1 + a * 0.3, 0.2 - l * 0.6, x + a, 0.4 - l); q.quadraticCurveTo(x + j * 0.1 + a * 0.3 + 0.16, 0.2 - l * 0.5, x + j * 0.1 + 0.14, 1); q.fill(); } } }, 40); void low;
    { c.globalAlpha = k === 7 ? 0.8 : 0.92; let X = -((at.x * 1.45) % WIDE + WIDE) % WIDE; const y = t.water ? Math.max(vh - 0.55, vh / 2 - at.y + 1.95) : vh - 0.55; for (; X < vw && y < vh + 3; X += WIDE) c.drawImage(s.cv, X, y + s.y0, s.w, s.h); c.globalAlpha = 1; }
    c.restore(); shade(c, W, H, t);
  }
  function shade(c, W, H, t) { const g = c.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.45, W * 0.5, H * 0.5, Math.max(W, H) * 0.72); g.addColorStop(0, fade(t.veil, 0)); g.addColorStop(1, fade(t.veil, 0.42)); c.fillStyle = g; c.fillRect(0, 0, W, H); }

  // ---- the title: a night pond, and the tongue already on the moon ----
  function drawTitle(c, W, H, dt) {
    if (['settings', 'controls', 'levels'].includes(app.screen) || app.screen === 'loading') { shelf.size((H > W ? W / 12.4 : H / 12.6) * stage.dpr); backdrop(c, W, H, 10, 8 + time * 0.2, -3, H > W ? W / 12.4 : H / 12.6); shade(c, W, H, THEMES[10]); return; }
    titleScene(app, c, W, H, dt, { backdrop, shade, moonPic, lick, shelf, frog, plat, time, rays });
  }
  return show;
}
