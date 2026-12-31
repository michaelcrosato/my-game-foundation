// The show: draws the couch and answers its events. It never changes the rules.
import { Blend } from '../../base/index.js';
import { Frame } from '../../shelf/frame.js';
import { face } from './type/young-serif-400.js';
import { FLOOR, WALL, HR, HEAD, POSES, shapes, headOf, touchCat, gravityOf } from './rules.js';
import { HOURS, paintRoom, paintArms, paintSeat } from './room.js';
import { drawCat, drawSock, drawBall, drawThing, drawBowl, corn, SOCKS, balloonHue, FUR, FURL, CREAM } from './actors.js';
import { knit } from './knit.js';
import { sounds, tune } from './sounds.js';

const { sin, cos, PI, min, max, abs, hypot, atan2, floor, exp, sqrt } = Math;
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => min(b, max(a, v));
export const TITLE = { x: 0, y: 100, w: 1240, h: 796 };

const blendHex = (a, b, k) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = (s) => Math.round(mix((p >> s) & 255, (q >> s) & 255, k)); return `#${((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1)}`; };
/** The couch takes the colour of what is on the television. */
const tinted = (H, ch) => { const list = [['space', '#3a2a7c', 0.62], ['storm', '#22344f', 0.5]].filter(([k]) => ch[k] > 0.02); if (!list.length) return H; const out = { ...H }; for (const [k, col, much] of list) for (const q of ['couch', 'hi', 'lo', 'edge']) out[q] = blendHex(out[q], col, much * ch[k] * (q === 'edge' ? 0.5 : 1)); return out; };

export async function make(app, stage, tell) {
  await tell('Looking for the ball', 0.3); await app.pane.useFace(face, 'serif'); sounds(app);
  await tell('Waking nobody', 0.6);
  const doc = app.env.document, frame = new Frame(), blend = new Blend(), rnd = Math.random;
  const S = app.S = { t: 0, room: null, was: null, fade: 0, hour: 0, bits: [], corn: [], dents: [], wool: [], socks: [0, 1].map(() => ({ sq: 0, sv: 0, bend: 0, bv: 0, mouth: 0, blink: 0, next: 2, look: { x: 0, y: 0 }, turn: 0 })), cat: { jig: 0, jv: 0, awake: 0, cross: 0, wide: 0, look: { x: 0, y: 0 }, ear: [0, 0], arm: null, peek: 0 }, pop: [0, 0], shake: 0, stop: 0, slow: 0, ch: { space: 0, storm: 0, film: 0, twins: 0 }, bowl: [0, 0], bang: 0, label: null, throne: 0, rings: [], flash: 0, used: [{}, {}], v: null, thread: null };
  const at = (k, d) => blend.at(k, S.alpha)?.[0] ?? d, keep = (k, v) => { const o = blend.now.get(k)?.[0]; blend.keep(k, [v], o === undefined || abs(o - v) > 170); };

  // ---- the title has a couch of its own, where nothing has begun ----
  const still = (W) => ({ W, phase: 'title', round: 1, score: [0, 0], rounds: [0, 0], rally: 0, things: [], balls: [], channel: null, wind: 0, cat: { x: W / 2, y: 0, ...POSES.loaf, lean: 0, cross: 0, pose: 'loaf', swat: 0, pounce: 0 }, p: [0, 1].map((i) => ({ x: W / 2 + (i ? 1 : -1) * 292, y: FLOOR, vx: 0, vy: 0, face: i ? -1 : 1, ground: true, reach: 0, lx: 0, ly: 0, glee: 0, glum: 0, walk: 0 })) });
  let idle = null;

  // ---- bits that fly ----
  const bit = (kind, x, y, vx, vy, life, r, col) => { if (S.bits.length < 220 && !app.hurrying) S.bits.push({ kind, x, y, vx, vy, life, of: life, r, col, a: rnd() * 7, va: (rnd() - 0.5) * 12 }); };
  const burst = (kind, x, y, n, speed, r, col, life = 0.7, up = 0) => { for (let i = 0; i < n; i++) { const a = rnd() * 2 * PI, s = speed * (0.35 + rnd() * 0.75); bit(kind, x, y, cos(a) * s, sin(a) * s - up, life * (0.6 + rnd() * 0.7), r * (0.6 + rnd() * 0.8), Array.isArray(col) ? col[floor(rnd() * col.length)] : col); } };
  const pop = (side, W, n, power = 1) => { const x = side ? W - 22 : 22; S.bowl[side] = 1; for (let i = 0; i < n; i++) S.corn.push({ x: x + (rnd() - 0.5) * 50, y: 500, vx: (side ? -1 : 1) * (60 + rnd() * 460 * power), vy: -260 - rnd() * 620 * power, a: rnd() * 7, r: 9 + rnd() * 4, down: 690 + rnd() * 26, rest: false }); if (S.corn.length > 70) S.corn.splice(0, S.corn.length - 70); };
  const dent = (x, d, w = 70) => { S.dents.push({ x, w, d: 0, v: d * 26, k: 1 }); if (S.dents.length > 8) S.dents.shift(); for (const q of S.corn) if (q.rest && abs(q.x - x) < 170) { q.rest = false; q.vy = -d * (9 + rnd() * 9) * (1 - abs(q.x - x) / 200); q.vx = (rnd() - 0.5) * 60; } };
  const kick = (n) => { S.shake = min(1.6, S.shake + n * (app.settings.shake ?? 1)); };
  const rumble = (i, a, b, ms) => app.devices.seats[i]?.rumble?.(a, b, ms);
  const say = (words, left = 3, extra = {}) => { if (!app.hurrying) S.label = { words, left, of: left, ...extra }; };
  const ring = (x, y, r, col, life = 0.35) => { if (!app.hurrying) S.rings.push({ x, y, r, col, life, of: life }); };
  const world = () => app.match?.world;

  const on = {
    serve(e) { S.wool.push(null); const w0 = world(); if (w0 && !app.demo && w0.round === 1 && !S.label) { if (w0.points === 0) say('Touch it and it stays up. Hit it over the cat', 4.5); else if (w0.points === 2) say('Jump, then hit: a smash', 3); } dent(e.x, 10, 60); burst('wool', e.x, 680, 6, 200, 5, ['#fbe9c4', '#fff'], 0.6, 150); },
    jump(e) { const s = S.socks[e.i]; s.sv -= 15; dent(e.x, 9); S.used[e.i].jump = 1; },
    land(e) { S.socks[e.i].sv += 7 + 12 * e.power; dent(e.x, 8 + 14 * e.power); if (e.power > 0.4) burst('puff', e.x, 694, 5, 120, 9, 'rgba(255,255,255,.5)', 0.35, 20); },
    swing(e) { S.socks[e.i].mouth = 0.8; S.used[e.i].hit = 1; },
    bump(e) { const s = S.socks[e.i]; s.sv += 10; s.mouth = 0.35; burst('wool', e.x, e.y, 4, 160, 4, [SOCKS[e.i].thread, '#fff'], 0.5); ring(e.x, e.y, 60, 'rgba(255,248,228,.8)', 0.22); rumble(e.i, 0.15, 0.2, 60); if (e.wild > 0.4) kick(0.25); },
    lob(e) { const s = S.socks[e.i]; s.sv -= 9; s.mouth = 1; burst('wool', e.x, e.y, 9, 280, 5, [SOCKS[e.i].thread, '#fff3da'], 0.6); ring(e.x, e.y, 84, SOCKS[e.i].thread); rumble(e.i, 0.3, 0.3, 80); },
    smash(e) { const s = S.socks[e.i]; s.sv -= 14; s.mouth = 1; S.stop = 0.055; kick(0.35 + e.power * 0.5); burst('wool', e.x, e.y, 18, 560, 6, [SOCKS[e.i].thread, '#fff', '#ffe27a'], 0.6); ring(e.x, e.y, 130, SOCKS[e.i].thread, 0.4); ring(e.x, e.y, 80, '#fff', 0.25); rumble(e.i, 0.7, 0.6, 130); },
    fur(e) { S.cat.jv += 9 * e.power + 3; S.cat.peek = 1.1; burst('fur', e.x, e.y, 5 + floor(e.power * 9), 200, 9, [FUR, FURL, CREAM], 1.1, 60); },
    wake() { S.cat.jv -= 12; kick(0.4); say('She is up, and cross with whoever woke her', 3.4); burst('fur', world().cat.x, 440, 14, 380, 10, [FUR, FURL], 1, 120); },
    swat(e) { const c = world().cat; S.cat.arm = { side: e.side, x: e.x - c.x, y: e.y - FLOOR, k: 0.34 }; ring(e.x, e.y, 110, '#ffe9c0'); burst('fur', e.x, e.y, 8, 320, 8, [FUR, CREAM], 0.8); kick(0.3); },
    wall(e) { const W = world().W; if (e.y > 380 && e.y < 640) pop(e.side, W, 7 + floor(e.power * 8), 0.6 + e.power * 0.4); else burst('puff', e.x + (e.side ? 30 : -30), e.y, 5, 120, 8, 'rgba(255,255,255,.4)', 0.4); kick(0.12); },
    boing(e) { dent(e.x, 14, 60); if (e.i >= 0) S.socks[e.i].sv -= 22; ring(e.x, 670, 80, '#d6e2ea'); },
    squish(e) { burst('wool', e.x, e.y, 5, 160, 4, '#fff', 0.4); },
    bang(e) { kick(1.1); S.stop = 0.05; S.slow = 0.5; S.flash = app.settings.flashes ? 0.5 : 0; burst('shred', e.x, e.y, 22, 620, 13, balloonHue(e.hue), 1.1); ring(e.x, e.y, 240, '#fff', 0.4); S.cat.awake = 1; S.cat.wide = 1; say('Bang! No cat, no net', 1.8); },
    wiggle() { S.cat.wide = 1; }, pounce(e) { dent(e.x, 22, 150); burst('puff', e.x, 690, 8, 200, 11, 'rgba(255,255,255,.4)', 0.5); },
    thump(e) { dent(e.x, 26, 190); kick(0.55); S.cat.jv += 12; S.socks.forEach((s) => { s.sv -= 8; }); burst('puff', e.x, 694, 12, 280, 12, 'rgba(255,255,255,.45)', 0.5); for (const i of [0, 1]) pop(i, world().W, 3, 0.4); },
    squeak() {}, thing(e) { dent(e.x, 16, 60); burst('puff', e.x, 684, 8, 180, 9, 'rgba(255,255,255,.5)', 0.5, 60); if (!e.again) say({ remote: 'The remote! Land on it, or drop the ball on it', balloon: 'A balloon. Smash it, if you dare', mouse: 'A clockwork mouse. She likes those', spring: 'Two loose springs' }[e.kind], 4); },
    channel(e) { if (e.k === 'home') return; dent(e.x ?? 0, 12); if (!app.hurrying) S.zap = 0.35; const w = world(), left = w?.channel?.left ?? 12; S.label = null; S.chan = { k: e.k, left }; },
    point(e) { S.pop[e.i] = 1; dent(e.x, 24, 80); kick(0.3 + e.power * 0.5); burst('wool', e.x, 684, 16, 420, 6, [SOCKS[e.i].thread, '#fff3da'], 0.8, 160); ring(e.x, 690, 150, SOCKS[e.i].thread, 0.45); S.slow = e.last ? 0.9 : 0.28; rumble(1 - e.i, 0.6, 0.3, 160); if (e.rally >= 10 && !e.last) say(`${e.rally} touches!`, 1.6); },
    round(e) { pop(0, world().W, 16); pop(1, world().W, 16); S.slow = 0; if (!app.hurrying) S.banner = { rows: [SOCKS[e.i].name], t: 0, i: e.i, round: e.round }; S.corn.length = min(S.corn.length, 70); },
    dawn(e) { S.next = e.round - 1; if (!app.hurrying) S.banner = { rows: [`Round ${e.round}`], t: 0, i: -1, round: e.round }; },
    match(e) { pop(0, world().W, 30); pop(1, world().W, 30); kick(0.5); S.crown = e.i; },
  };

  // ---- pictures that are kept ----
  function roomFor(W, hour, v, w, h, dpr) {
    const k = v.k * dpr, need = [(-v.x) / v.k - 24, (-v.y) / v.k - 24, (w - v.x) / v.k + 24, (h - v.y) / v.k + 24], R = S.room;
    const fits = R && R.W === W && R.hour === hour && R.box[0] <= need[0] + 22 && R.box[1] <= need[1] + 22 && R.box[2] >= need[2] - 22 && R.box[3] >= need[3] - 22, sharp = R && abs(R.k / k - 1) < 0.02;
    if (fits && (sharp || v.moving)) return R;
    if (R && R.hour !== hour) { const whole = R.box[0] <= need[0] + 30 && R.box[1] <= need[1] + 30 && R.box[2] >= need[2] - 30 && R.box[3] >= need[3] - 30; S.was = R; S.fade = app.hurrying || !whole ? 0 : 1; }
    if (!world() || v.moving) { const m = app.pane.touch ? 0.5 : 0.17, a = (need[2] - need[0]) * m, b = (need[3] - need[1]) * m; need[0] -= a; need[2] += a; need[1] -= b; need[3] += b; }      // painted wide enough for where the camera goes next, so that nothing is painted on the way
    const c = doc.createElement('canvas'), kk = min(k, 4096 / (need[2] - need[0])); c.width = Math.ceil((need[2] - need[0]) * kk); c.height = Math.ceil((need[3] - need[1]) * kk); const q = c.getContext('2d'); q.setTransform(kk, 0, 0, kk, -need[0] * kk, -need[1] * kk); paintRoom(q, W, hour, need);
    S.painted = (S.painted ?? 0) + 1; return (S.room = { canvas: c, box: need, W, hour, k });
  }
  const lay = (c, R) => c.drawImage(R.canvas, R.box[0], R.box[1], R.box[2] - R.box[0], R.box[3] - R.box[1]);

  // ---- the wool that was unwound ----
  function woolStep(w, dt, cat) {
    const L = S.wool, b = w.balls.find((q) => q.live) ?? null; if (b && w.phase === 'rally') { const x = at('b0x', b.x), y = at('b0y', b.y), e = L.at(-1); if (!e || hypot(x - e.x, y - e.y) > 24) L.push({ x, y, ox: x, oy: y, col: b.last < 0 ? '#fff0d0' : SOCKS[b.last].thread, down: 694 + rnd() * 20 }); }
    if (L.length > 300) L.splice(0, L.length - 300); const list = shapes(cat, w.W), d2 = min(dt, 0.033);
    for (let i = 0; i < L.length; i++) { const p = L[i]; if (!p || p.rest > 40) { if (p && cat.y === 0 && !p.on) continue; if (!p) continue; } const vx = (p.x - p.ox) * 0.93, vy = (p.y - p.oy) * 0.93; p.ox = p.x; p.oy = p.y; p.x += vx + w.wind * d2 * d2 * 0.6; p.y += vy + 620 * d2 * d2; const q = L[i - 1]; if (q) { const dx = p.x - q.x, dy = p.y - q.y, l = hypot(dx, dy); if (l > 27) { const o = ((l - 27) / l) * 0.4; p.x -= dx * o; p.y -= dy * o; if (!(q.rest > 40)) { q.x += dx * o; q.y += dy * o; } } }
      const hit = p.y > 260 ? touchCat(list, p.x, p.y, 3) : null; p.on = !!hit; if (hit) { p.x += hit.nx * hit.deep; p.y += hit.ny * hit.deep; if (hit.ny < -0.3) p.ox = mix(p.ox, p.x, 0.7); } if (p.y > p.down) { p.y = p.down; p.ox = p.x; p.rest = (p.rest ?? 0) + 1; } p.x = clamp(p.x, WALL - 6, w.W - WALL + 6); }
  }
  function woolDraw(c) { const L = S.wool, n = L.length; c.lineCap = 'round'; c.lineJoin = 'round'; for (const pass of [0, 1]) { let i = 0; while (i < n) { if (!L[i]) { i++; continue; } const col = L[i].col, old = min(1, i / 60 + (n < 260 ? 1 : 0)); c.beginPath(); c.moveTo(L[i].x, L[i].y + (pass ? 0 : 3)); let k = i + 1; while (k < n && L[k] && L[k].col === col && k - i < 24) { const a = L[k - 1], b = L[k]; c.quadraticCurveTo(a.x, a.y + (pass ? 0 : 3), (a.x + b.x) / 2, (a.y + b.y) / 2 + (pass ? 0 : 3)); k++; } c.globalAlpha = (pass ? 0.92 : 0.3) * old; c.strokeStyle = pass ? col : '#1a1420'; c.lineWidth = pass ? 4.2 : 6; c.stroke(); i = k > i + 1 && L[k] && L[k].col === col ? k - 1 : k; if (i >= n - 1) break; } } c.globalAlpha = 1; }

  // ---- the television's own weather ----
  function weather(c, w, box, t) {
    const [x0, y0, x1, y1] = box, W = w.W, cx = W / 2;
    if (S.ch.space > 0.01) { const a = S.ch.space; c.globalAlpha = a; const g = c.createLinearGradient(0, y0, 0, 720); g.addColorStop(0, 'rgba(14,8,44,.97)'); g.addColorStop(0.5, 'rgba(38,18,84,.9)'); g.addColorStop(1, 'rgba(60,30,110,.35)'); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, 890 - y0); for (let i = 0; i < 90; i++) { const s = sin(i * 91.3) * 43758, u = s - floor(s), q = sin(i * 17.9) * 9631, v = q - floor(q), x = x0 + ((u * (x1 - x0) + t * (6 + (i % 3) * 9)) % (x1 - x0)), y = y0 + v * (420 - y0); c.globalAlpha = a * (0.4 + 0.6 * abs(sin(t * 1.4 + i))); c.fillStyle = i % 7 ? '#fff' : '#ffd9a0'; c.beginPath(); c.arc(x, y, 1.6 + (i % 4), 0, 7); c.fill(); } c.globalAlpha = a; c.save(); c.translate(cx + W * 0.24, 205); c.rotate(-0.35); c.fillStyle = '#e88a6a'; c.beginPath(); c.arc(0, 0, 84, 0, 7); c.fill(); c.save(); c.clip(); c.fillStyle = '#f6b98a'; c.fillRect(-90, -46, 180, 20); c.fillRect(-90, 4, 180, 12); c.fillStyle = '#b85a5a'; c.fillRect(-90, 34, 180, 26); c.fillStyle = 'rgba(20,6,50,.4)'; c.beginPath(); c.arc(36, 26, 92, 0, 7); c.arc(-26, -20, 92, 0, 7, true); c.fill(); c.restore(); c.strokeStyle = '#ffe2b0'; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, 148, 30, 0, -0.35, PI + 0.35); c.stroke(); c.restore(); c.globalAlpha = 1; }
    if (S.ch.storm > 0.01) { const a = S.ch.storm; c.globalAlpha = a; c.fillStyle = 'rgba(22,38,66,.55)'; c.fillRect(x0, y0, x1 - x0, 890 - y0); c.strokeStyle = 'rgba(200,225,255,.4)'; c.lineWidth = 2.6; c.beginPath(); const tilt = clamp(w.wind / 420, -1.3, 1.3); for (let i = 0; i < 90; i++) { const u = (i * 0.618) % 1, y = y0 + ((i * 0.377 + t * (1.3 + (i % 5) * 0.14)) % 1) * (700 - y0), x = x0 + ((((u * (x1 - x0) + (y - y0) * tilt * 0.5) % (x1 - x0)) + (x1 - x0)) % (x1 - x0)); c.moveTo(x, y); c.lineTo(x + tilt * 18, y + 36); } c.stroke(); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = 'rgba(230,242,255,.5)'; for (let i = 0; i < 6; i++) { const y = 130 + i * 84, s = Math.sign(tilt) || 1, x = x0 + (((i * 0.37 + t * tilt * 0.55) % 1) + 1) % 1 * (x1 - x0), l = 90 + abs(tilt) * 160; c.globalAlpha = a * min(1, abs(tilt)) * 0.8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * l * 0.6, y - 12, x + s * l, y + 2); if (i % 2) c.bezierCurveTo(x + s * (l + 44), y + 10, x + s * (l + 40), y - 34, x + s * (l + 10), y - 24); c.stroke(); } c.globalAlpha = 1; if (app.settings.flashes && sin(t * 0.9) > 0.992) { c.fillStyle = 'rgba(220,235,255,.35)'; c.fillRect(x0, y0, x1 - x0, y1 - y0); } }
    if (S.ch.twins > 0.01) { c.globalCompositeOperation = 'screen'; for (let i = 0; i < 14; i++) { const x = cx + sin(t * 0.7 + i * 1.9) * W * 0.5, y = 210 + sin(t * 0.9 + i * 2.6) * 200, r = 60 + (i % 3) * 22; c.globalAlpha = 0.3 * S.ch.twins; c.fillStyle = ['#ff5a8a', '#5cb4ff', '#ffd24a', '#8a6af0'][i % 4]; c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0, 0, 7); c.fill(); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  let mask = null;
  function dark(c, w, box, t) {                             // the late film: only the ball is lit, and eyes
    const a = S.ch.film, [x0, y0, x1, y1] = box; if (a < 0.01) return; const k = 0.22; mask ??= doc.createElement('canvas'); const mw = Math.ceil((x1 - x0) * k), mh = Math.ceil((y1 - y0) * k); if (mask.width !== mw || mask.height !== mh) { mask.width = mw; mask.height = mh; }
    const m = mask.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, mw, mh); m.fillStyle = `rgba(5,7,18,${0.9 * a})`; m.fillRect(0, 0, mw, mh); m.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); m.globalCompositeOperation = 'destination-out';
    const lit = (x, y, r, s) => { const g = m.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, `rgba(0,0,0,${s})`); g.addColorStop(0.45, `rgba(0,0,0,${s * 0.7})`); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(x - r, y - r, r * 2, r * 2); };
    w.balls.forEach((b, i) => lit(at(`b${i}x`, b.x), at(`b${i}y`, b.y), 330, 1)); w.p.forEach((p, i) => lit(at(`p${i}x`, p.x), p.y - 90, 150, 0.5)); lit(w.W / 2, 900, 700, 0.35 + 0.08 * sin(t * 11) * sin(t * 7)); c.drawImage(mask, x0, y0, x1 - x0, y1 - y0);
  }

  // ---- one frame ----
  function draw(world0, alpha, _app, dt) {
    const c = stage.begin(), W0 = app.h > app.w * 1.05 ? 1040 : 1600, title = !world0; S.alpha = alpha; S.t += dt; const t = S.t; if (title && (idle?.W ?? 0) !== W0) idle = still(W0); const w = world0 ?? idle, W = w.W, cx = W / 2, up = app.pane.place === 'phone-up', wide = title && app.screen !== 'lobby';
    // slow moments are the show's: the rules only see fewer steps
    if (app.clock) { S.stop = max(0, S.stop - dt); S.slow = max(0, S.slow - dt); app.clock.scale = app.byHand && app.arriving ? 1 : S.stop > 0 ? 0.08 : S.slow > 0 ? 0.42 : 1; }
    const place = wide ? (up ? { x: cx - 430, y: 150, w: 860, h: 760 } : { x: cx - TITLE.w / 2, y: TITLE.y, w: TITLE.w, h: TITLE.h }) : up ? { x: 22, y: -30, w: W - 44, h: 930 } : { x: -34, y: 24, w: W + 68, h: 872 };
    const v = frame.flat(app.pane, { place, dt }), a0 = v.to(0, 0), a1 = v.to(1000, 0), k = (a1.x - a0.x) / 1000; const moving = S.v && (abs(S.v.k - k) > 1e-4 || abs(S.v.x - a0.x) > 0.3 || abs(S.v.y - a0.y) > 0.3); S.v = { k, x: a0.x, y: a0.y, moving, to: v.to };
    const hour = title ? 0 : clamp(S.next ?? (w.round - 1), 0, 2); if (!title) { if (S.next !== undefined && S.next === w.round - 1) S.next = undefined; }
    const R = roomFor(W, hour, S.v, stage.w, stage.h, stage.dpr), H = tinted(HOURS[hour], S.ch), box = [(-a0.x) / k, (-a0.y) / k, (stage.w - a0.x) / k, (stage.h - a0.y) / k];
    S.shake *= exp(-dt * 7); c.save(); c.translate(sin(t * 71) * 9 * S.shake, cos(t * 57) * 8 * S.shake); v.put(c);
    lay(c, R); if (S.fade > 0 && S.was) { S.fade = max(0, S.fade - dt / 1.8); c.globalAlpha = S.fade; lay(c, S.was); c.globalAlpha = 1; if (!S.fade) S.was = null; }
    for (const q in S.ch) S.ch[q] += ((w.channel?.k === q ? 1 : 0) - S.ch[q]) * min(1, app.hurrying ? 1 : dt * 4); weather(c, w, box, t);
    if (title && app.screen === 'title') banner(c, W, up); if (title && !S.titled) { blend.clear(); for (const q in S.ch) S.ch[q] = 0; S.fade = 0; S.cat.awake = S.cat.cross = 0; S.cat.arm = null; S.corn.length = S.wool.length = S.bits.length = S.rings.length = 0; S.banner = S.label = null; S.next = undefined; S.shake = 0; } S.titled = title;

    // ---- the seat, and what lies on it ----
    const cat = { ...w.cat, x: at('cx', w.cat.x), y: at('cy', w.cat.y) }, live = w.balls.filter((b) => b.live), b0 = live[0] ?? null; const g2 = min(dt, 0.04);
    for (const q of S.dents) { q.v += (-q.d * 420 - q.v * 13) * g2; q.d += q.v * g2; } S.dents = S.dents.filter((q) => abs(q.d) > 0.2 || abs(q.v) > 2);
    const under = [{ x: cat.x, w: cat.bw, d: cat.y < -10 ? 0 : 9 }]; w.p.forEach((p, i) => { if (p.ground) under.push({ x: at(`p${i}x`, p.x), w: 52, d: 7 }); }); paintSeat(c, W, H, [...S.dents, ...under]);
    const shade = (x, r, a) => { c.fillStyle = `rgba(12,18,34,${a})`; c.beginPath(); c.ellipse(x, 696, r, r * 0.2, 0, 0, 7); c.fill(); }; { const r = cat.bw * (W < 1300 ? 0.92 : 1.1) * (1 + cat.y / 1400); c.fillStyle = 'rgba(12,18,34,.36)'; c.beginPath(); c.ellipse(cat.x, 701, r, 17, 0, 0, 7); c.fill(); }
    // where the ball comes down
    if (!title) for (const [i, b] of w.balls.entries()) { const x = at(`b${i}x`, b.x), y = at(`b${i}y`, b.y), near = clamp((y - 100) / 560, 0, 1); shade(x, b.r * (0.7 + near * 0.6), 0.12 + near * 0.26); if (b.live && w.phase === 'rally') { const g = gravityOf(w), d = FLOOR - b.r - b.y, vy = b.vy, TT = (-vy + sqrt(max(0, vy * vy + 2 * g * d))) / g; let lx = b.x + b.vx * TT; if (lx < WALL + b.r) lx = 2 * (WALL + b.r) - lx; if (lx > W - WALL - b.r) lx = 2 * (W - WALL - b.r) - lx; if (abs(lx - cat.x) > cat.bw * 0.8) { S.mark = mix(S.mark ?? lx, lx, 0.5); c.strokeStyle = b.last < 0 ? '#fff0d0' : SOCKS[b.last].thread; c.globalAlpha = 0.85; c.lineWidth = 5; c.setLineDash([13, 11]); c.lineDashOffset = -t * 40; c.beginPath(); c.ellipse(lx, 699, 46, 12, 0, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } } }
    for (const s of [0, 1]) { S.bowl[s] = max(0, S.bowl[s] - dt * 1.4); }
    for (const th of w.things) if (th.k !== 'balloon') { c.save(); let x = th.x; if (th.k === 'remote' && th.hop > 0) { const u = 1 - th.hop / 0.7; x = mix(th.from, th.x, u); c.translate(x, FLOOR + 6 - sin(u * PI) * 330); } else c.translate(x, FLOOR + 8); drawThing(c, th, t); c.restore(); }

    // ---- the cat ----
    const C = S.cat, mouse = w.things.find((q) => q.k === 'mouse' && q.up >= 1), eye = mouse && (cat.pounce > 0 || cat.stay > 4) ? { k: 'mouse', x: mouse.x, y: FLOOR - 20 } : b0 ? { x: at('b0x', b0.x), y: at('b0y', b0.y) } : null, hyw = FLOOR + cat.y - cat.hy, asleep = w.cat.pose === 'loaf' && !(cat.cross > 0) && cat.y > -5;
    C.jv += (-C.jig * 240 - C.jv * 11) * g2; C.jig += C.jv * g2; C.peek = max(0, C.peek - dt); if (C.arm && (C.arm.k -= dt) <= 0) C.arm = null;
    const nearBall = eye ? hypot(eye.x - cat.x, eye.y - hyw) : 999, wantAwake = title ? (app.screen === 'title' && S.poke > 0 ? 0.9 : 0) : w.phase === 'over' ? 0 : asleep ? (C.peek > 0 ? 0.5 : 0) : cat.cross > 0 || cat.pounce > 0 || cat.y < -5 || w.round === 3 ? 1 : 0.78; S.poke = max(0, (S.poke ?? 0) - dt);
    const ease = min(1, app.hurrying ? 1 : dt * 9); C.awake += (wantAwake - C.awake) * ease; C.cross += ((cat.cross > 0 ? 1 : 0) - C.cross) * ease; C.wide += ((cat.pounce > 0 || cat.y < -5 ? 1 : nearBall < 330 ? 0.8 : 0.35) - C.wide) * ease * 0.6;
    const lx = eye ? clamp((eye.x - cat.x) / 300, -1, 1) : sin(t * 0.4), ly = eye ? clamp((eye.y - hyw) / 260, -1, 1) : 0; C.look.x += (lx - C.look.x) * ease; C.look.y += (ly - C.look.y) * ease; const blink = !asleep && (t % 4.7) < 0.13 ? 0 : 1, kc = W < 1300 ? 0.84 : 1; for (const s of [0, 1]) C.ear[s] = asleep && sin(t * 0.7 + s * 2.4) > 0.985 ? sin(t * 40) * 0.25 : nearBall < 210 && (eye.x > cat.x) === !!s ? 0.3 : 0;
    c.save(); c.translate(cat.x, FLOOR + cat.y + 10); c.scale(kc, kc); drawCat(c, cat, { look: C.look, awake: C.awake * blink, cross: C.cross, wide: C.wide, arm: C.arm ? { side: C.arm.side, x: C.arm.x / kc, y: C.arm.y / kc, k: C.arm.k / 0.34 } : null, t, jig: clamp(C.jig, -1.6, 1.6), ear: C.ear, sleepy: asleep, fly: S.fly = (S.fly ?? 0) + ((cat.y < -30 && cat.pounce <= 0 && w.things.some((q) => q.k === 'balloon' && q.gone > 8) ? 1 : 0) - (S.fly ?? 0)) * min(1, dt * 14), wiggle: cat.pounce > 0 ? 1 : 0 });
    if (asleep && C.awake < 0.1) { const q = 0.5 + 0.5 * sin(t * 1.7), r = 7 + q * 17; c.fillStyle = 'rgba(214,240,255,.42)'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.5; c.beginPath(); c.arc(cat.lean * 24 + 16 + r * 0.7, -cat.hy + cat.hr * 0.24 + r * 0.5, r, 0, 7); c.fill(); c.stroke(); } c.restore();
    if (dt && !app.hurrying) woolStep(w, dt, cat); else if (app.hurrying && dt) woolStep(w, dt, cat); woolDraw(c);

    // ---- the socks ----
    const crown = w.phase === 'over' && w.won !== null ? (S.throne = min(1, S.throne + dt * 1.4)) : (S.throne = 0); S.hero = null;
    for (const i of [1, 0]) {
      const p = w.p[i], s = S.socks[i], x0 = at(`p${i}x`, p.x), y0 = at(`p${i}y`, p.y), f = p.reach > 14 && p.lx * p.face < -0.15 ? -p.face : p.face; let x = x0, y = y0 + 8; if (crown && w.won === i) { const u = crown * crown * (3 - 2 * crown), ty = FLOOR + 10 - (cat.hy + cat.hr * 0.86) * kc; x = mix(x, cat.x, u); y = mix(FLOOR + 8, ty, u) - sin(u * PI) * 210; }
      s.sv += (-s.sq * 380 - s.sv * 15) * g2; s.sq = clamp(s.sq + s.sv * g2, -0.9, 0.9); s.bv += ((-p.vx * 0.055 - s.bend) * 260 - s.bv * 16) * g2; s.bend = clamp(s.bend + s.bv * g2, -70, 70); s.mouth = max(0, s.mouth - dt * 3.2); s.next -= dt; if (s.next < 0) s.next = 1.5 + rnd() * 3;
      const h = headOf(p), hop = p.ground && abs(p.vx) > 60 ? abs(sin(p.walk / 34)) : 0, tgt = title ? { x: cx, y: 420 } : b0 ? eye?.k === 'mouse' ? b0 : eye : { x: x + f * 300, y: 520 }, dx = (tgt?.x ?? cx) - x, dy = (tgt?.y ?? 500) - (y - HEAD), dl = hypot(dx, dy) || 1; s.look.x += (dx / dl - s.look.x) * ease; s.look.y += (dy / dl - s.look.y) * ease;
      const out = p.reach ? min(1, p.reach / 60) : 0, tt = f * mix(clamp(atan2(dy, max(60, dx * f)) * 0.42, -0.55, 0.35), atan2(p.ly, p.lx * f || 0.01) * 0.8, out) * (crown ? 0 : 1); s.turn += (tt - s.turn) * min(1, dt * 22 || 1); const glad = p.glee > 0 ? 1 : 0, sad = p.glum > 0 ? 1 : 0, bob = title ? sin(t * 1.9 + i * 1.7) * 5 : 0;
      c.save(); c.translate(x, y - hop * 9); if (!p.ground || hop) { c.save(); c.restore(); } drawSock(c, i, { head: { x: h.x - p.x + (f - p.face) * 10 + s.bend * -0.35 + (sad ? f * 10 : 0), y: h.y - p.y + (sad ? 26 : 0) + bob }, face: f, sq: s.sq + hop * -0.12, bend: s.bend, mouth: max(s.mouth, glad ? 0.55 + 0.45 * sin(t * 13) : 0), glum: sad, glee: glad && sin(t * 3) > -0.4 ? 1 : 0, look: s.look, turn: s.turn, t: t + i, blink: s.next < 0.12 ? 1 : 0 }); c.restore();
      if (i === 0) { const at0 = v.to(x, y - 70); S.hero = title ? null : { x: at0.x, y: at0.y, r: 70 * k }; } s.at = { x, y };
    }

    // ---- balloon, ball, bits ----
    for (const th of w.things) if (th.k === 'balloon') { c.save(); c.translate(at('gx', th.x), at('gy', th.y)); drawThing(c, th, t); c.restore(); }
    if (title) { S.lift = max(0, (S.lift ?? 0) - dt); c.save(); c.translate(cx + sin(t * 1.1) * 3, FLOOR + 10 - (cat.hy + cat.hr * 1.02) * kc - 34 - sin(min(1, S.lift / 0.7) * PI) * 120 - sin(t * 1.7) * 2); drawBall(c, 40, sin(t * 0.6) * 0.2 + S.lift * 5, '#ff6a55'); c.restore(); }
    w.balls.forEach((b, i) => { const x = at(`b${i}x`, b.x), y = at(`b${i}y`, b.y), sp = hypot(b.vx, b.vy), a = atan2(b.vy, b.vx), col = b.last < 0 ? null : SOCKS[b.last].thread;
      if (b.live && sp > 820) { const l = min(230, sp * 0.13), g = c.createLinearGradient(x, y, x - cos(a) * l, y - sin(a) * l); g.addColorStop(0, col ?? '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.globalAlpha = 0.65; c.beginPath(); c.moveTo(x - sin(a) * b.r * 0.9, y + cos(a) * b.r * 0.9); c.lineTo(x - cos(a) * l, y - sin(a) * l); c.lineTo(x + sin(a) * b.r * 0.9, y - cos(a) * b.r * 0.9); c.fill(); c.globalAlpha = 1; }
      c.save(); c.translate(x, y); if (b.live) { c.rotate(a); const q = min(0.22, sp * 0.00012); c.scale(1 + q, 1 - q); c.rotate(-a); } drawBall(c, b.r, b.turn, col, S.ch.film); c.restore(); });
    for (const q of S.corn) { if (!q.rest) { q.vy += 1500 * g2; q.x += q.vx * g2; q.y += q.vy * g2; q.a += q.vx * 0.01 * g2 * 6; if (q.y > q.down && q.vy > 0) { q.y = q.down; if (q.vy > 160) { q.vy *= -0.32; q.vx *= 0.6; } else q.rest = true; } if (q.x < 60 && q.y > 560) q.x = 60 + rnd() * 20; if (q.x > W - 60 && q.y > 560) q.x = W - 60 - rnd() * 20; } corn(c, q.x, q.y, q.r, q.a); }
    for (const q of S.rings) { q.life -= dt; const u = 1 - q.life / q.of; c.globalAlpha = max(0, 1 - u); c.strokeStyle = q.col; c.lineWidth = 12 * (1 - u) + 1; c.beginPath(); c.arc(q.x, q.y, q.r * (0.35 + 0.65 * sqrt(min(1, u))), 0, 7); c.stroke(); } c.globalAlpha = 1; S.rings = S.rings.filter((q) => q.life > 0);
    for (const q of S.bits) { q.life -= dt; const u = max(0, q.life / q.of), soft = q.kind === 'fur' || q.kind === 'puff'; q.vy += (soft ? 90 : 900) * g2; const drag = exp(-g2 * (soft ? 3.4 : 1.2)); q.vx = q.vx * drag + w.wind * g2; q.vy *= drag; q.x += q.vx * g2; q.y += q.vy * g2; q.a += q.va * g2; c.globalAlpha = min(1, u * 1.6); c.save(); c.translate(q.x, q.y); c.rotate(q.a); if (q.kind === 'fur') { c.strokeStyle = q.col; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-q.r, 0); c.quadraticCurveTo(0, -q.r * 0.8, q.r, 0); c.moveTo(-q.r * 0.6, 4); c.quadraticCurveTo(0, -q.r * 0.2, q.r * 0.7, 5); c.stroke(); } else if (q.kind === 'wool') { c.strokeStyle = q.col; c.lineWidth = q.r * 0.75; c.beginPath(); c.moveTo(-q.r * 1.5, 0); c.quadraticCurveTo(0, q.r * 1.6, q.r * 1.5, 0); c.stroke(); } else if (q.kind === 'shred') { c.fillStyle = q.col; c.beginPath(); c.moveTo(-q.r, -q.r * 0.4); c.quadraticCurveTo(0, q.r, q.r, -q.r * 0.3); c.quadraticCurveTo(0, 0, -q.r, -q.r * 0.4); c.fill(); } else { c.fillStyle = q.col; c.beginPath(); c.arc(0, 0, q.r * (1.6 - u * 0.6), 0, 7); c.fill(); } c.restore(); } c.globalAlpha = 1; S.bits = S.bits.filter((q) => q.life > 0);
    paintArms(c, W, H); for (const s of [0, 1]) { c.save(); c.translate(s ? W - 16 : 16, 548); drawBowl(c, S.bowl[s], true); c.restore(); }
    dark(c, w, box, t); if (!title && app.screen !== 'over') patches(c, w, H, k); if (S.ch.film > 0.05) { c.globalAlpha = S.ch.film; const ey = FLOOR + 10 + cat.y - (cat.hy + cat.hr * 0.1) * kc; if (C.awake > 0.2) for (const s of [-1, 1]) { c.fillStyle = '#d9ff7a'; c.beginPath(); c.ellipse(cat.x + (cat.lean * 24 + s * cat.hr * 0.45) * kc, ey, 20 * kc, 20 * C.awake * kc, 0, 0, 7); c.fill(); c.fillStyle = '#0c1020'; c.beginPath(); c.ellipse(cat.x + (cat.lean * 24 + s * cat.hr * 0.45 + C.look.x * 8) * kc, ey + C.look.y * 7, 9 * kc, 15 * kc * C.awake, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
    // the light of the television, which is where you are
    const tv = title ? 0.1 : hour === 2 ? 0.05 : hour === 1 ? 0.2 : 0.11, flick = 0.75 + 0.25 * sin(t * 2.3) * sin(t * 3.7), hue = w.channel ? { space: '150,110,255', storm: '120,170,240', film: '170,190,230', twins: '255,130,190' }[w.channel.k] : '140,190,255', g = c.createRadialGradient(cx, 980, 60, cx, 900, W * 0.62); g.addColorStop(0, `rgba(${hue},${tv * 1.8 * flick})`); g.addColorStop(0.6, `rgba(${hue},${tv * 0.7 * flick})`); g.addColorStop(1, `rgba(${hue},0)`); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]); c.globalCompositeOperation = 'source-over';
    if (S.zap > 0) { S.zap -= dt; c.globalAlpha = min(0.7, S.zap * 2.4) * (app.settings.flashes ? 1 : 0.4); for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#dfe8f4' : '#20283a'; const y = box[1] + ((i * 0.137 + t * 3.1) % 1) * (box[3] - box[1]); c.fillRect(box[0], y, box[2] - box[0], 3 + (i % 5) * 4); } c.globalAlpha = 1; }
    if (S.flash > 0) { S.flash = max(0, S.flash - dt * 3); c.globalAlpha = S.flash; c.fillStyle = '#fff'; c.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]); c.globalAlpha = 1; }
    if (S.banner && !title) call(c, w, dt, up);
    if (S.label && (S.label.left -= dt) <= 0) S.label = null; c.restore();
    if (!title && app.screen === 'play') app.sound.hold('purr', { gain: asleep ? 0.5 : w.round === 3 ? 0.2 : 0.08 }); if (app.screen === 'title' || app.screen === 'lobby') app.sound.hold('purr', { gain: 0.35 }); tune(app, w, title);
  }

  /** The name, knitted, on a line across the window. */
  function banner(c, W, up) {
    const cx = W / 2, rows = up ? ['Over', 'the Cat'] : ['Over the Cat'], K = knit(doc, rows, { ground: '#b7352f', ink: '#fff3da', pad: up ? 3 : 3, trim: '#ffcf6b', s: ((up ? 760 : 1010) / (up ? 47 : 77)) * S.v.k * stage.dpr }), w = up ? 760 : 1010, h = (w * K.h) / K.w, y = up ? -110 : 118, sway = sin(S.t * 0.9) * 0.006; S.nameAt = { x: cx, y: y + h / 2 };
    c.save(); c.translate(cx, y); c.rotate(sway); c.strokeStyle = '#e9d9b8'; c.lineWidth = 5; c.beginPath(); c.moveTo(-w / 2 - 260, -46); c.quadraticCurveTo(-w / 2 - 60, 6, -w / 2 + 8, 6); c.moveTo(w / 2 + 260, -46); c.quadraticCurveTo(w / 2 + 60, 6, w / 2 - 8, 6); c.stroke(); c.fillStyle = 'rgba(10,14,30,.3)'; c.fillRect(-w / 2 + 12, 14, w, h); c.drawImage(K.canvas, -w / 2, 0, w, h);
    c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < (up ? 26 : 38); i++) { const n = up ? 25 : 37, x = -w / 2 + 10 + (i * (w - 20)) / n; c.strokeStyle = i % 3 ? '#ffcf6b' : '#fff3da'; c.beginPath(); c.moveTo(x, h - 3); c.quadraticCurveTo(x + sin(S.t * 1.6 + i * 0.5) * 3, h + 16, x + sin(S.t * 1.6 + i * 0.5) * 6, h + 30); c.stroke(); }
    c.fillStyle = '#e8c9a0'; for (const s of [-1, 1]) { c.save(); c.translate(s * (w / 2 - 16), 6); c.rotate(s * 0.12); c.fillRect(-7, -20, 14, 44); c.fillStyle = '#b98f62'; c.fillRect(-7, -2, 14, 4); c.restore(); c.fillStyle = '#e8c9a0'; } c.restore();
  }
  /** Numbers sewn to the couch, and a button for each round that was won. */
  function patches(c, w, H, k) {
    const W = w.W, s = 13, side = W < 1300 ? 0.86 : 1; for (const i of [0, 1]) {
      S.pop[i] = max(0, S.pop[i] - 0.03); const x = i ? W - 300 * (W < 1300 ? 0.72 : 1) : 300 * (W < 1300 ? 0.72 : 1), K = knit(doc, [`${w.phase === 'rest' && !w.turned ? w.last[i] : w.score[i]}`], { ground: SOCKS[i].main, ink: i ? '#fff3b0' : '#fff3da', pad: 2, s: s * 1.3 * k * stage.dpr }), q = sin(min(1, S.pop[i]) * PI) * 0.4, wd = 124 * side, h = (wd * K.h) / K.w;
      c.save(); c.translate(x, 806); c.rotate((i ? 0.035 : -0.035) + q * 0.2); c.scale(1 + q, 1 + q); c.fillStyle = 'rgba(8,14,26,.35)'; c.fillRect(-wd / 2 + 5, -h / 2 + 7, wd, h); c.drawImage(K.canvas, -wd / 2, -h / 2, wd, h); c.strokeStyle = '#fff3da'; c.lineWidth = 4; c.setLineDash([11, 8]); c.strokeRect(-wd / 2 - 3, -h / 2 - 3, wd + 6, h + 6); c.setLineDash([]); c.restore();
      for (let n = 0; n < 2; n++) { const bx = x + (i ? 1 : -1) * (wd / 2 + 40), by = 780 + n * 52, on = w.rounds[i] > n; c.save(); c.translate(bx, by); if (on) button(c, 21, SOCKS[i].other, SOCKS[i].deep); else { c.strokeStyle = 'rgba(255,243,218,.4)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-8, -8); c.lineTo(8, 8); c.moveTo(8, -8); c.lineTo(-8, 8); c.stroke(); } c.restore(); }
    }
  }
  /** Between two rounds: who won it, and which one comes. */
  function call(c, w, dt, up) {
    const B = S.banner, cx = w.W / 2; B.t += dt; const life = 2.3, a = clamp(min(B.t * 5, (life - B.t) * 5), 0, 1); if (B.t > life) { S.banner = null; return; } const rows = B.i >= 0 ? [`${B.rows[0]} takes`, `round ${B.round}`] : B.rows, K = knit(doc, rows, { ground: B.i >= 0 ? SOCKS[B.i].main : '#2f5560', ink: '#fff3da', pad: 3, trim: B.i === 1 ? '#ffe27a' : '#ffcf6b', s: 9 * S.v.k * stage.dpr * 1.1 }), wd = B.i >= 0 ? (up ? 720 : 660) : 520, h = (wd * K.h) / K.w; c.save(); c.translate(cx, mix(-h, 44 + h / 2, 1 - (1 - a) ** 3)); c.rotate(sin(B.t * 5) * 0.02 * (1 - min(1, B.t))); c.fillStyle = 'rgba(8,12,28,.35)'; c.fillRect(-wd / 2 + 10, -h / 2 + 14, wd, h); c.drawImage(K.canvas, -wd / 2, -h / 2, wd, h); c.restore();
  }

  return {
    on, S,
    begin(w) { blend.clear?.(); S.wool.length = 0; S.corn.length = 0; S.bits.length = 0; S.dents.length = 0; S.banner = null; S.label = null; S.next = undefined; S.throne = 0; S.slow = S.stop = 0; S.used = [{}, {}]; S.chan = null; S.mark = undefined; if (w.points === 0 && w.round === 1) S.hint = 1; },
    stepped(w, first) { keep('p0x', w.p[0].x); keep('p0y', w.p[0].y); keep('p1x', w.p[1].x); keep('p1y', w.p[1].y); keep('cx', w.cat.x); keep('cy', w.cat.y); for (const i of [0, 1]) { const b = w.balls[i]; if (b) { keep(`b${i}x`, b.x); keep(`b${i}y`, b.y); } } const g = w.things.find((q) => q.k === 'balloon'); if (g) { keep('gx', g.x); keep('gy', g.y); } if (first) S.fresh = true; },
    draw,
    hero: () => S.hero,
  };
}
export function button(c, r, col, line) { c.fillStyle = 'rgba(8,14,26,.35)'; c.beginPath(); c.arc(2, r * 0.18, r, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = line; c.globalAlpha *= 0.55; c.lineWidth = r * 0.12; c.beginPath(); c.arc(0, 0, r * 0.72, 0, 7); c.stroke(); c.globalAlpha /= 0.55; c.fillStyle = line; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.arc(a * r * 0.24, b * r * 0.24, r * 0.12, 0, 7); c.fill(); } }
