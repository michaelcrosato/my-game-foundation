// The show: draws the world and answers its events. It decides nothing.
import { Frame } from '../../shelf/frame.js';
import { face } from './type/averia-serif-libre-700.js';
import { LEVELS } from './levels.js';
import { YANK, H, flyAt } from './rules.js';
import { paintRoom, moonlight, lamplight, tone, rnd, disc, line, box, poly, mix } from './art.js';
import { Spider } from './hero.js';
import { drawHouse, litOf } from './house.js';
import { sounds } from './sounds.js';
import { recordOf } from './screens.js';

const { sin, cos, PI, min, max, abs, hypot, floor, ceil, sign, exp, atan2, round } = Math;
const mixN = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v)), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export async function make(app, stage, tell) {
  await tell('Tuning the strings', 0.3); await app.pane.useFace(face, 'serif'); sounds(app);
  const doc = app.env.document, frame = new Frame(), sheet = () => doc.createElement('canvas');
  let room = null, me = new Spider(), ghost = new Spider(), bits = [], strung = new Map(), shake = 0, sag = 0, sagV = 0, clock = 0, prev = null, now = null, view = null, trail = [], doneAt = 0, catK = { up: 0, eye: 0 }, best = null, lastStr = 0, hero = null, taught = {};
  const layer = sheet(), later = [];

  /** Both pictures of the room, as large as this screen shows them. */
  function roomFor(w, v) {
    const L = LEVELS[w.level], a = v.from(0, 0), b = v.from(app.w, app.h), R = { x: min(a.x, -1.7), y: min(a.y, -1.3) }; R.w = max(b.x, L.w + 1.7) - R.x; R.h = max(b.y, L.h + 1.3) - R.y; if (v.part) { R.x = min(R.x, -4); R.w = max(R.w, L.w + 8); }
    const px = min(v.k * stage.dpr, 72); const key = `${w.level} ${L.id} ${litOf(app).join('')}`;
    if (room && room.key === key && abs(room.px / px - 1) < 0.02 && a.x >= room.R.x - 0.02 && a.y >= room.R.y - 0.02 && b.x <= room.R.x + room.R.w + 0.05 && b.y <= room.R.y + room.R.h + 0.05) return room;
    const W = ceil(R.w * px), Hh = ceil(R.h * px), one = (night) => { const c = sheet(); c.width = W; c.height = Hh; const g = c.getContext('2d'); g.scale(px, px); g.translate(-R.x, -R.y); const o = sheet(); o.width = W; o.height = Hh; const og = o.getContext('2d'); og.scale(px, px); og.translate(-R.x, -R.y); paintRoom(g, { ...L, below: w.level > 0 && litOf(app)[w.level - 1] }, R, night, o); (night ? moonlight : lamplight)(g, L, R); return c; };
    return (room = { key, px, R, night: one(true), lit: one(false) });
  }
  function reveal(c, x, y, r, a) {                         // true colours, where there is light
    const { px, R, lit } = room, S = ceil(2 * r * px), sx = round((x - r - R.x) * px), sy = round((y - r - R.y) * px); if (layer.width < S || layer.height < S) { layer.width = layer.height = S; }
    const g = layer.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, S, S); const cx = max(0, sx), cy = max(0, sy), cw = min(lit.width, sx + S) - cx, ch = min(lit.height, sy + S) - cy; if (cw <= 0 || ch <= 0) return; g.drawImage(lit, cx, cy, cw, ch, cx - sx, cy - sy, cw, ch);
    g.globalCompositeOperation = 'destination-in'; const q = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.45, `rgba(0,0,0,${a * 0.72})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); c.drawImage(layer, 0, 0, S, S, sx / px + R.x, sy / px + R.y, S / px, S / px);
  }
  const glow = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };

  // ---- strings ----
  const wire = (id) => { let q = strung.get(id); if (!q) strung.set(id, (q = { amp: 0, ph: 0, hot: 0, born: 9 })); return q; };
  function along(s, k, w) {                                // a place on a string as it hangs now
    const q = wire(s.id), x = s.ax + (s.bx - s.ax) * k, y = s.ay + (s.by - s.ay) * k, long = hypot(s.bx - s.ax, s.by - s.ay); let d = sin(k * PI) * (0.012 * long + q.amp * sin(q.ph)); const load = w.me.str === s.id ? sag : lastStr === s.id ? sag : 0;
    if (load) { const kl = clamp(abs(s.bx - s.ax) > 0.01 ? ((hero?.wx ?? w.me.x) - s.ax) / (s.bx - s.ax) : 0.5, 0.02, 0.98), t = k < kl ? k / kl : (1 - k) / (1 - kl), ease = min(1, min(kl, 1 - kl) * 5); d += load * ease * (t * 0.75 + t * t * 0.25); }
    return [x, y + d];
  }
  function drawString(c, s, w, day) {
    const q = wire(s.id), N = q.amp > 0.01 || w.me.str === s.id || lastStr === s.id ? 16 : 6, end = q.born < 0.16 ? q.born / 0.16 : 1; c.beginPath(); for (let i = 0; i <= N; i++) { const [x, y] = along(s, (i / N) * end, w); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    const hot = min(1, q.hot), burn = s.burn ? min(1, s.burn * 1.5) : 0, main = burn ? mix('#ffe9b0', '#ff5a2a', burn) : mix(day > 0.5 ? '#ffe9b8' : '#cfe3ff', '#ffffff', hot); c.lineCap = 'round'; c.strokeStyle = day > 0.5 ? `rgba(255,214,120,${0.16 + hot * 0.4})` : `rgba(130,180,255,${0.15 + hot * 0.4})`; c.lineWidth = 0.26 + hot * 0.12; c.stroke(); c.strokeStyle = main; c.lineWidth = s.given ? 0.085 : 0.062 + hot * 0.03; c.stroke();
    const long = hypot(s.bx - s.ax, s.by - s.ay), n = floor(long / 0.62); c.fillStyle = `rgba(255,255,255,${0.75})`; if (end === 1) for (let i = 1; i < n; i++) { const [x, y] = along(s, i / n + rnd(s.id * 5 + i) * 0.05, w), r = 0.026 + rnd(s.id + i * 7) * 0.032 + 0.02 * max(0, sin(clock * 2 + i * 1.3 + s.id)); c.beginPath(); c.arc(x, y + 0.03, r, 0, 7); c.fill(); }
    for (const k of end === 1 ? [0, 1] : [0]) { const [x, y] = along(s, k, w); disc(c, x, y, 0.085, main); }
  }

  // ---- bits that fly ----
  const puff = (x, y, n, o = {}) => { if (app.hurrying) return; for (let i = 0; i < n; i++) { const a = o.a !== undefined ? o.a + (Math.random() - 0.5) * (o.wide ?? 1) : Math.random() * PI * 2, v = (o.v ?? 2) * (0.4 + Math.random() * 0.8); bits.push({ x: x + (Math.random() - 0.5) * (o.spread ?? 0.2), y, vx: cos(a) * v, vy: sin(a) * v, t: 0, life: (o.life ?? 0.5) * (0.7 + Math.random() * 0.6), r: (o.r ?? 0.1) * (0.6 + Math.random() * 0.8), f: o.f ?? '#dfe9ff', g: o.g ?? 0, kind: o.kind ?? 'dot', spin: Math.random() * 9 }); } if (bits.length > 260) bits.splice(0, bits.length - 260); };
  const jolt = (v) => { if (!app.hurrying) shake = max(shake, v); };
  const buzz = (a, b, ms) => { if (!app.demo && !app.hurrying) app.devices.seats[0].rumble?.(a, b, ms); };
  const on = {
    jump(e) { me.bump(e.spring ? -4.4 - e.power * 2 : -2.6); if (e.spring) { sagV = -7; puff(e.x, e.y, 7, { f: '#ffffff', a: PI / 2, wide: 2.6, v: 3, r: 0.06, life: 0.4 }); } else puff(e.x, e.y, 4, { a: PI, wide: 7, v: 1.4, g: -1, r: 0.09, life: 0.35 }); },
    kick(e) { me.bump(-2.4); puff(e.x, e.y, 6, { a: e.side > 0 ? PI : 0, wide: 2, v: 2.2, life: 0.35 }); },
    land(e) { if (e.on === 'str') { sagV = min(9, 1.5 + e.v * 0.42); me.bump(min(3.4, e.v * 0.18)); if (e.v > 9) buzz(0.12, 0.25, 60); } else { me.bump(min(4.6, e.v * 0.27)); if (e.v > 7) puff(e.x, e.y, 6, { a: -PI / 2, wide: 3, v: 1.5, g: 2, life: 0.4 }); if (e.v > 16) { jolt(0.18); buzz(0.25, 0.15, 60); } } },
    pluck(e) { const q = wire(e.id); q.amp = max(q.amp, 0.06 + e.power * 0.16); q.hot = max(q.hot, 0.35 + e.power * 0.5); },
    string(e) { const q = wire(e.id); q.born = 0; q.amp = 0.3; q.hot = 1; puff(e.x, e.y, 6, { kind: 'spark', f: '#ffffff', v: 2.2, r: 0.07, life: 0.4 }); },
    harp(e) { const q = wire(e.id); q.amp = 0.32; q.hot = 1.6; puff(e.x, e.y, 3, { kind: 'note', f: '#fff0c0', a: -PI / 2, wide: 1, v: 2.4, r: 0.22, life: 1.2 }); puff(e.x, e.y, 5, { kind: 'spark', f: '#ffd98a', v: 2.5, r: 0.09, life: 0.7 }); },
    snap(e) { for (let i = 0; i <= 8; i++) puff(mixN(e.ax, e.bx, i / 8), mixN(e.ay, e.by, i / 8), 2, { f: e.why === 'burn' ? '#ff9a4a' : '#dce9ff', v: 1.4, g: 7, r: 0.05, life: 0.7, kind: 'curl' }); },
    ouch(e) { jolt(0.5); buzz(0.6, 0.4, 140); puff(e.x, e.y, 12, { f: e.kind === 'water' ? '#9fd0ff' : e.kind === 'flame' ? '#ffae4a' : '#ffffff', v: 4.5, g: 12, r: 0.1, life: 0.6 }); },
    back(e) { me.bump(2); puff(e.x, e.y, 5, { a: -PI / 2, wide: 3, v: 1.3, life: 0.35 }); },
    fly(e) { puff(e.x, e.y, 14, { kind: 'spark', f: '#f4ff9a', v: 3.2, r: 0.1, life: 0.7 }); buzz(0.1, 0.4, 50); },
    ready(e) { puff(e.x, e.y, 22, { kind: 'spark', f: '#ffe08a', v: 4.5, r: 0.12, life: 0.9 }); buzz(0.2, 0.5, 120); },
    light(e) { jolt(0.25); buzz(0.5, 0.7, 260); puff(e.x, e.y - 0.5, 34, { kind: 'spark', f: '#ffe08a', v: 7, r: 0.14, life: 1.1 }); },
    pop(e) { puff(e.x, e.y, 12, { f: '#e6f6ff', v: 3.4, g: 5, r: 0.06, life: 0.45, spread: e.r }); if (!e.by) { me.bump(-4); buzz(0.1, 0.3, 40); } },
    splash(e) { puff(e.x, e.y, 5, { f: '#a9d4ff', a: -PI / 2, wide: 2, v: 2.4, g: 12, r: 0.05, life: 0.4 }); },
    wet(e) { puff(e.x, e.y, 10, { f: '#a9d4ff', v: 3, g: 12, r: 0.07, life: 0.5 }); me.bump(3.5); },
    hiss(e) { puff(e.x, e.y - 0.3, 14, { f: 'rgba(230,240,255,.7)', a: -PI / 2, wide: 1.4, v: 2, g: -2, r: 0.26, life: 1 }); },
    swipe(e) { jolt(0.32); puff(e.x, e.y, 8, { f: '#ffffff', v: 4, r: 0.06, life: 0.35 }); }, wake() { jolt(0.12); }, meow(e) { jolt(0.2); puff(e.x, e.y, 16, { f: '#a9d4ff', v: 4, g: 12, r: 0.08, life: 0.6 }); },
    snip(e) { puff(e.x, e.y, e.hit ? 8 : 2, { kind: 'spark', f: '#ffffff', v: 3, r: 0.07, life: 0.3 }); if (e.hit) jolt(0.15); },
    key(e) { puff(e.x, e.y - 0.4, 1, { kind: 'note', f: '#ffe9b8', a: -PI / 2, wide: 0.8, v: 1.6, r: 0.18, life: 0.8 }); },
    gust(e) { trail = Array.from({ length: 16 }, (_, i) => ({ x: e.way > 0 ? -2 - rnd(i + clock) * 14 : 28 + rnd(i + clock) * 14, y: rnd(i * 3 + clock) * 13, v: e.way * (17 + rnd(i) * 9), t: 0 })); },
  };

  // ---- the things that move ----
  const ART = {
    duck(c, m, d) { d = max(d, 0.32); const y = m.y + 0.08 + sin(clock * 2.4) * 0.05, f = tone('#f2c02e', d), x = m.x; c.save(); c.translate(x + m.w / 2, y); if (m.vx < 0) c.scale(-1, 1); c.beginPath(); c.moveTo(-0.95, 0); c.quadraticCurveTo(-0.8, 0.95, 0.1, 0.95); c.quadraticCurveTo(0.95, 0.95, 0.85, 0.15); c.quadraticCurveTo(0, 0.2, -0.95, 0); c.fillStyle = f; c.fill(); disc(c, 0.72, -0.35, 0.46, f); poly(c, [[1.1, -0.45], [1.55, -0.25], [1.1, -0.12]], tone('#e8692c', d)); disc(c, 0.86, -0.46, 0.08, '#1a1018'); c.restore(); },
    pendulum(c, m, d, M) { const a = m.a, X = M.px, Y = M.py; c.save(); line(c, [[X, 0], [X, Y]], 0.3, tone('#8a4f2b', d)); line(c, [[X, Y], [m.x + m.w / 2, m.y]], 0.13, tone('#d8a04a', d)); disc(c, X, Y, 0.26, tone('#e8c06c', d)); c.translate(m.x + m.w / 2, m.y); disc(c, 0, 0.62, 0.8, tone('#c98f3a', d), 0.62); disc(c, 0, 0.62, 0.56, tone('#f0cb7c', d), 0.42); box(c, -m.w / 2, 0, m.w, 0.34, 0.14, tone('#e8b45a', d)); void a; c.restore(); },
    moon(c, m, d, M) { const X = M.px; line(c, [[X, 0], [m.x + 0.5, m.y]], 0.05, tone('#e8dcc4', d)); line(c, [[X, 0], [m.x + m.w - 0.5, m.y]], 0.05, tone('#e8dcc4', d)); c.save(); c.translate(m.x + m.w / 2, m.y); c.beginPath(); c.moveTo(-m.w / 2, 0); c.quadraticCurveTo(0, 0.5, m.w / 2, 0); c.quadraticCurveTo(m.w * 0.3, 1.35, 0, 1.35); c.quadraticCurveTo(-m.w * 0.3, 1.35, -m.w / 2, 0); c.fillStyle = tone('#f7dd8a', max(d, 0.35)); c.fill(); disc(c, -0.3, 0.75, 0.05, '#3a2a24'); disc(c, 0.3, 0.75, 0.05, '#3a2a24'); c.lineWidth = 0.05; c.strokeStyle = '#3a2a24'; c.beginPath(); c.arc(0, 0.8, 0.2, 0.3, PI - 0.3); c.stroke(); c.restore(); box(c, m.x, m.y, m.w, 0.16, 0.08, tone('#fff0b8', max(d, 0.4))); },
    metronome(c, m, d, M) { const X = M.px, Y = M.py, tx = m.x + m.w / 2; poly(c, [[X - 0.85, Y - 3.4], [X + 0.85, Y - 3.4], [X + 1.5, Y], [X - 1.5, Y]], tone('#7d4527', d)); poly(c, [[X - 0.6, Y - 3.1], [X + 0.6, Y - 3.1], [X + 1.05, Y - 0.7], [X - 1.05, Y - 0.7]], tone('#fbf1da', d)); for (let i = 0; i < 6; i++) line(c, [[X - 0.3, Y - 2.8 + i * 0.36], [X + 0.3, Y - 2.8 + i * 0.36]], 0.04, tone('#8a7a64', d)); line(c, [[X, Y - 0.6], [tx, m.y + 0.2]], 0.12, tone('#c9ced4', d)); box(c, X - 1.5, Y - 0.6, 3, 0.6, 0.06, tone('#8a4f2b', d)); c.save(); c.translate(tx, m.y); poly(c, [[-m.w / 2, 0], [m.w / 2, 0], [m.w / 2 - 0.35, 0.75], [-m.w / 2 + 0.35, 0.75]], tone('#d8a04a', d)); box(c, -m.w / 2, 0, m.w, 0.18, 0.06, tone('#f0cb7c', d)); c.restore(); },
    train(c, m, d) { const x = m.x, y = m.y, way = m.vx >= 0 ? 1 : -1, wheel = (a, r) => { disc(c, a, 9.98 - r, r, tone('#2f2a35', d)); disc(c, a, 9.98 - r, r * 0.5, tone('#d8a04a', d)); }; c.save(); if (way < 0) { c.translate(2 * x + m.w, 0); c.scale(-1, 1); }
      box(c, x, y + 0.1, 1.5, 0.62, 0.08, tone('#4f8fa8', d)); box(c, x + 1.65, y + 0.1, 1.4, 0.62, 0.08, tone('#e2b13c', d)); box(c, x + 3.2, y, 0.7, 0.75, 0.05, tone('#b5342f', d)); box(c, x + 3.3, y + 0.16, 0.42, 0.28, 0.03, tone('#ffe9b8', max(d, 0.7))); box(c, x + 3.85, y + 0.2, 1.1, 0.54, 0.2, tone('#d9443a', d)); box(c, x + 4.45, y - 0.2, 0.24, 0.45, 0.04, tone('#2f2a35', d)); disc(c, x + 4.98, y + 0.45, 0.1, '#fff0b0'); box(c, x, y, m.w - 1.05, 0.14, 0.05, tone('#f3e6c8', d)); for (const a of [0.35, 1.15, 2, 2.75]) wheel(x + a, 0.17); wheel(x + 3.5, 0.24); wheel(x + 4.2, 0.17); wheel(x + 4.7, 0.17); c.restore(); if (!app.hurrying && Math.random() < 0.12) puff(way > 0 ? x + 4.55 : x + m.w - 4.55, y - 0.3, 1, { f: 'rgba(225,235,255,.55)', a: -PI / 2, wide: 0.6, v: 1, g: -0.6, r: 0.16, life: 1.1 }); },
    vane(c, m, d) { const X = m.x + m.w / 2; line(c, [[14, 5.6 + 0.2], [14, 9]], 0.12, tone('#8a94a8', d)); line(c, [[14, m.y + 0.2], [X, m.y + 0.2]], 0.1, tone('#8a94a8', d)); box(c, m.x, m.y, m.w, 0.26, 0.1, tone('#c9a24a', d)); c.save(); c.translate(X, m.y); if (m.vx < 0) c.scale(-1, 1); c.fillStyle = tone('#c9a24a', d); c.beginPath(); c.moveTo(-1, 0.6); c.quadraticCurveTo(-0.2, 0.3, 0.5, 0.65); c.lineTo(1, 0.45); c.lineTo(0.9, 0.95); c.lineTo(0.45, 0.85); c.quadraticCurveTo(-0.2, 1.15, -1, 0.9); c.lineTo(-1.3, 1.1); c.lineTo(-1.25, 0.4); c.closePath(); c.fill(); c.restore(); },
  };
  function cat(c, w, L, d) {
    const k = w.cat, C = L.cat; if (!k) return; const gone = k.state === 'gone' ? min(1, k.t / 0.8) : 0; if (gone >= 1) return; const x = C.x + gone * 9 * 1, y = 12 - sin(gone * PI) * 2.4, br = sin(clock * 1.7) * 0.05 * (k.state === 'sleep' ? 1 : 0.4), f = tone('#7f8ba0', max(d, 0.16)), g = tone('#59637a', max(d, 0.12)), cream = tone('#efe6d6', max(d, 0.2)), awake = k.state !== 'sleep'; catK.up += ((awake ? 1 : 0) - catK.up) * 0.14; const u = catK.up;
    c.save(); c.translate(x, y);
    const tw = sin(clock * (awake ? 5 : 1.2)) * (awake ? 0.4 : 0.12); line(c, [[1.7, -0.3], [2.5, -0.35], [2.9, -0.75 + tw], [2.6, -1.15 + tw]], 0.34, g);
    c.beginPath(); c.moveTo(-1.8, 0); c.bezierCurveTo(-2.1, -1.5 - br - u * 0.3, 0.9, -2.0 - br * 2 - u * 0.2, 1.9, -0.9 - br); c.bezierCurveTo(2.3, -0.3, 2.0, 0, 1.8, 0); c.closePath(); c.fillStyle = f; c.fill(); for (let i = 0; i < 4; i++) line(c, [[0.15 + i * 0.42, -1.5 - br + i * 0.12], [0.3 + i * 0.42, -0.95 + i * 0.1]], 0.15, g);
    const hx = -1.15, hy = -0.95 - u * 0.75 - br; disc(c, hx, hy, 0.95, f, 0.8); poly(c, [[hx - 0.85, hy - 0.3], [hx - 0.72, hy - 1.2], [hx - 0.15, hy - 0.72]], f); poly(c, [[hx + 0.85, hy - 0.3], [hx + 0.72, hy - 1.2], [hx + 0.15, hy - 0.72]], f); poly(c, [[hx - 0.68, hy - 0.55], [hx - 0.62, hy - 0.98], [hx - 0.34, hy - 0.7]], tone('#e0a39a', max(d, 0.2))); poly(c, [[hx + 0.68, hy - 0.55], [hx + 0.62, hy - 0.98], [hx + 0.34, hy - 0.7]], tone('#e0a39a', max(d, 0.2))); for (const s of [-0.22, 0, 0.22]) line(c, [[hx + s, hy - 0.72], [hx + s * 0.8, hy - 0.45]], 0.09, g); disc(c, hx, hy + 0.34, 0.42, cream, 0.3); poly(c, [[hx - 0.1, hy + 0.16], [hx + 0.1, hy + 0.16], [hx, hy + 0.27]], tone('#d9756a', max(d, 0.3)));
    for (const s of [-1, 1]) for (const q of [0, 1]) line(c, [[hx + s * 0.3, hy + 0.3 + q * 0.08], [hx + s * 1.15, hy + 0.2 + q * 0.24]], 0.025, cream);
    if (u > 0.15) { const tx = k.state === 'raise' || k.state === 'swipe' ? k.ax : hero?.wx ?? w.me.x, ty = k.state === 'raise' || k.state === 'swipe' ? k.ay : w.me.y - 0.5, n = hypot(tx - x - hx, ty - y - hy) || 1, px = (tx - x - hx) / n, py = (ty - y - hy) / n, wide = k.state === 'raise' ? 0.17 : 0.09; for (const s of [-1, 1]) { disc(c, hx + s * 0.4, hy - 0.1, 0.27, '#f3f7a0', 0.27 * u); disc(c, hx + s * 0.4, hy - 0.1, 0.225, '#c8e05a', 0.225 * u); disc(c, hx + s * 0.4 + px * 0.1, hy - 0.1 + py * 0.09, wide, '#10131c', 0.19 * u); disc(c, hx + s * 0.4 + px * 0.1 - 0.05, hy - 0.17 + py * 0.09, 0.045, '#ffffff'); } }
    else for (const s of [-1, 1]) { c.lineWidth = 0.07; c.strokeStyle = g; c.beginPath(); c.arc(hx + s * 0.4, hy - 0.16, 0.2, 0.3, PI - 0.3); c.stroke(); }
    // the paw
    const paw = (px, py, r) => { disc(c, px, py, r, f); disc(c, px, py + 0.04, r * 0.7, cream); }; if (k.state === 'raise') { const q = smooth(k.t / 0.6), px = -0.2 + sin(clock * 34) * 0.03, py = -0.3 - q * 1.7; line(c, [[-0.3, -0.4], [px, py]], 0.46, f); paw(px, py, 0.4); } else if (k.state === 'swipe') { const q = k.t < 0.1 ? k.t / 0.1 : max(0, 1 - (k.t - 0.1) / 0.4), px = mixN(-0.2, k.ax - x, q), py = mixN(-1, k.ay - y, q); line(c, [[-0.3, -0.4], [px * 0.5 - 0.1, py * 0.5 - 0.3], [px, py]], 0.44, f); paw(px, py, 0.42); } else { disc(c, -0.75, -0.12, 0.36, f, 0.2); disc(c, -1.65, -0.12, 0.36, f, 0.2); }
    if (!awake && !gone) { c.fillStyle = `rgba(210,225,255,.8)`; for (let i = 0; i < 3; i++) { const q = (clock * 0.35 + i / 3) % 1; c.globalAlpha = sin(q * PI) * 0.8; c.font = `${0.4 + q * 0.4}px ${app.pane.font}`; c.fillText('z', hx + 0.9 + q * 0.9, hy - 0.8 - q * 1.6); } c.globalAlpha = 1; }
    c.restore();
  }
  function lamp(c, L, w, d) {
    const [x, y] = L.lamp, on = w.done > 0, sw = on ? sin(clock * 9) * exp(-w.done * 2) * 0.18 : sin(clock * 1.1) * 0.04, top = L.outside ? y - 3.2 : 0, sy = L.outside ? y - 1.9 : max(top + 0.2, y - 1.35), z = L.outside ? 1.7 : 1;
    if (on && L.outside) { c.save(); c.translate(x, sy + 0.8); for (const k of [0, PI]) { c.save(); c.rotate(clock * 0.7 + k); const g = c.createLinearGradient(0, 0, 26, 0); g.addColorStop(0, 'rgba(255,236,170,.62)'); g.addColorStop(1, 'rgba(255,236,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(26, -4.2); c.lineTo(26, 4.2); c.closePath(); c.fill(); c.restore(); } c.restore(); }
    if (L.outside) { line(c, [[x + 1.7, 6], [x + 1.7, top], [x, top]], 0.2, tone('#4a5568', max(d, 0.4))); }
    const home = w.flies.filter((f) => f.at !== null).length, rdy = home === w.flies.length;
    if (!on && !rdy) { glow(c, x, y, 1.3, '200,220,255', 0.14 + (w.shy > 0 ? 0.3 : 0)); w.flies.forEach((f, i) => { const a = -PI / 2 + (i - 1) * 0.75, X = x + cos(a + PI) * 0.62, Y = y + 0.12 - sin(a) * 0.62; disc(c, X, Y, 0.17, 'rgba(10,16,40,.75)'); disc(c, X, Y, 0.115, i < home ? '#eaff8a' : 'rgba(170,190,235,.35)'); if (i < home) glow(c, X, Y, 0.55, '226,255,120', 0.5); }); }
    if (!on && rdy) { const p = 0.5 + 0.5 * sin(clock * 5); glow(c, x, y, 3, '255,205,110', 0.34 + p * 0.2); c.lineWidth = 0.05; c.strokeStyle = `rgba(255,214,130,${0.75 - p * 0.55})`; c.beginPath(); c.arc(x, y, 0.4 + p * 0.55, 0, 7); c.stroke(); }
    c.save(); c.translate(x, top); c.rotate(sw * 0.4); c.translate(0, sy - top); line(c, [[0, top - sy], [0, 0]], 0.06, tone('#8a94a8', max(d, 0.3))); if (on) glow(c, 0, 0.4, 5.4, '255,226,150', 0.75);
    c.save(); c.scale(z, z); c.beginPath(); c.moveTo(-0.3, -0.12); c.lineTo(0.3, -0.12); c.lineTo(0.85, 0.52); c.quadraticCurveTo(0, 0.66, -0.85, 0.52); c.closePath(); c.fillStyle = on ? '#ffd27a' : tone('#d8944a', 0.35); c.fill(); c.lineWidth = 0.05; c.strokeStyle = on ? '#fff1c4' : tone('#f0c080', 0.45); c.stroke(); disc(c, 0, 0.58, 0.24, on ? '#fffbe6' : tone('#cfd6e4', 0.4)); if (on) disc(c, 0, 0.58, 0.4, 'rgba(255,250,220,.6)'); c.restore(); line(c, [[0.24 * z, 0.55 * z], [0.0, y - sy - 0.1]], 0.045, on ? '#ffe9b8' : '#e8c98a'); disc(c, 0, y - sy, 0.15, on ? '#ffe08a' : rdy ? '#ffcf6a' : '#a9a08e'); disc(c, -0.05, y - sy - 0.05, 0.05, '#ffffff'); c.restore();
  }
  function flame(c, f, i) { const x = f.x, y = f.y - 0.1; glow(c, x, y - 0.4, 1.6, '255,150,60', 0.3); for (const [n, col, h] of [[3, '#ff7a2a', 0.95], [2, '#ffc04a', 0.68], [1, '#8fc4ff', 0.34]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 0.34 * (0.5 + n / 6), y); for (let k = 0; k < 3; k++) { const X = x + (k - 1) * 0.24 * (0.5 + n / 6), hh = h * (0.7 + 0.3 * sin(clock * (13 + k * 3) + i * 2 + k * 2)); c.quadraticCurveTo(X - 0.1, y - hh * 0.5, X + sin(clock * 9 + k) * 0.05, y - hh); c.quadraticCurveTo(X + 0.12, y - hh * 0.4, X + 0.13, y - 0.08); } c.lineTo(x + 0.34 * (0.5 + n / 6), y); c.closePath(); c.fill(); } }
  function water(c, q, L, d) { const y = q.y + 0.05, drop = q.kind === 'drop'; if (drop) return; c.beginPath(); c.moveTo(q.x, L.h); for (let i = 0; i <= q.w * 3; i++) c.lineTo(q.x + i / 3, y + sin(i * 0.9 + clock * 2.2) * 0.05); c.lineTo(q.x + q.w, L.h); c.closePath(); c.fillStyle = d > 0.5 ? 'rgba(70,150,190,.72)' : 'rgba(52,104,190,.72)'; c.fill(); c.lineWidth = 0.07; c.strokeStyle = 'rgba(215,238,255,.9)'; c.beginPath(); for (let i = 0; i <= q.w * 3; i++) { const X = q.x + i / 3, Y = y + sin(i * 0.9 + clock * 2.2) * 0.05; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); }
  function scissors(c, s, p, d) { const a = 0.12 + s.open * 0.42, col = tone('#cfd6de', max(d, 0.45)); line(c, [[p.x1 - 0.6, 0], [p.x1 - 0.6, 0]], 0.1, col); c.save(); c.translate(s.x, s.y); line(c, [[0, -s.y], [0, -0.95]], 0.05, tone('#8a7a64', max(d, 0.4))); for (const k of [-1, 1]) { c.save(); c.rotate(k * a); poly(c, [[-0.12, 0], [0.12, 0], [0.02 * k, 1.15]], col); line(c, [[0, 0], [0.1 * k, -0.55]], 0.13, col); c.lineWidth = 0.12; c.strokeStyle = tone('#d9443a', max(d, 0.5)); c.beginPath(); c.ellipse(0.16 * k, -0.78, 0.22, 0.28, 0, 0, 7); c.stroke(); c.restore(); } disc(c, 0, 0, 0.09, tone('#d8a04a', 0.8)); if (s.open > 1.1) { c.globalAlpha = 0.5 + 0.5 * sin(clock * 40); c.lineWidth = 0.05; c.strokeStyle = '#ff9a7a'; c.beginPath(); c.arc(0, 0.35, 0.95, 0, 7); c.stroke(); c.globalAlpha = 1; } c.restore(); }
  function firefly(c, f, i, soft = 1) { const on = f.at !== null, p = 0.75 + 0.25 * sin(clock * 5 + i * 2.2), fl = sin(clock * 55 + i) * 0.5; glow(c, f.x, f.y, on ? 1.5 : 1.15, '226,255,120', (on ? 0.6 : 0.5) * p * soft); c.fillStyle = 'rgba(225,240,255,.65)'; for (const s of [-1, 1]) { c.save(); c.translate(f.x, f.y - 0.06); c.rotate(s * (0.6 + fl * 0.5)); c.beginPath(); c.ellipse(0, -0.17, 0.07, 0.18, 0, 0, 7); c.fill(); c.restore(); } disc(c, f.x, f.y - 0.05, 0.085, '#5a3a24'); disc(c, f.x, f.y + 0.09, 0.13, '#f6ff9c', 0.15); disc(c, f.x, f.y + 0.09, 0.07, '#ffffff'); }

  function title(c, dt) { drawHouse(c, app, clock, { x: 0, y: 0, w: app.w, h: app.h }, dt); }

  return {
    begin(w) { frame.cut(); me = new Spider(); ghost = new Spider(); bits = []; strung = new Map(); for (const s of w.strings) wire(s.id); sag = sagV = 0; lastStr = 0; shake = 0; prev = now = null; trail = []; doneAt = 0; catK = { up: 0 }; app.track = []; const r = recordOf(app, w.level); best = r?.path ?? null; hero = null; app.newRoom = clock; },
    stepped(w, first) { prev = now ?? [w.me.x, w.me.y]; now = [w.me.x, w.me.y]; if (first) prev = now; if (w.going && !w.done && !app.demo) { const n = floor(w.clock * 15); while (app.track.length <= n * 2 && app.track.length < 4000) app.track.push(round(w.me.x * 20), round(w.me.y * 20)); } },
    on,
    hero: () => hero && app.match && { x: hero.x, y: hero.y, r: hero.r },
    draw(w, alpha, a2, dt) {
      const c = stage.begin(); clock += dt; app.clock2 = clock;
      if (!w || ['title', 'rooms'].includes(app.screen) || (app.screen === 'settings' || app.screen === 'controls') && !app.match || (app.screen === 'over' && app.data?.house)) { hero = null; return title(c, dt); }
      const L = LEVELS[w.level], day = smooth(w.done * 1.25), lamps = L.lamp; now ??= [w.me.x, w.me.y]; prev ??= now;
      const mx = mixN(prev[0], now[0], alpha), my = mixN(prev[1], now[1], alpha); view = frame.flat(app.pane, { place: { x: -0.45, y: L.outside ? 0 : -0.5, w: L.w + 0.9, h: L.h + (L.outside ? 0.6 : 1.1) }, follow: { x: mx + w.me.face * 1.2, y: my - 0.5 }, hero: { x: mx, y: my - 0.5, r: 1.1 }, least: app.pane.place === 'phone-up' ? 28 : 19, dt, margin: 0.012 });
      const R = roomFor(w, view), still = app.screen !== 'play';
      // springs
      const h = min(dt, 0.05); if (!still || w.done) { const on2 = w.me.str; if (on2) { lastStr = on2; } sagV += ((on2 ? 0.24 : 0) - sag) * 330 * h - sagV * (on2 ? 9 : 7) * h; sag = clamp(sag + sagV * h, -0.35, 0.85); if (!on2 && abs(sag) < 0.01 && abs(sagV) < 0.1) { lastStr = 0; sag = 0; } }
      for (const s of w.strings) { const q = wire(s.id); q.ph += dt * (62 - min(30, hypot(s.bx - s.ax, s.by - s.ay) * 2.2)); q.amp *= exp(-dt * 3.4); q.hot *= exp(-dt * 3.6); q.born += dt; }
      shake = max(0, shake - dt * 1.7); const jig = shake * shake * 16 * app.settings.shake;
      c.fillStyle = '#0c1428'; c.fillRect(0, 0, app.w, app.h); c.save(); c.translate(sin(clock * 71) * jig, cos(clock * 59) * jig); view.put(c);
      const paint = (img) => c.drawImage(img, R.R.x, R.R.y, img.width / R.px, img.height / R.px);
      if (day < 1) paint(R.night);
      // lights in the dark
      if (day < 1) { reveal(c, mx, my - 0.5, 2.1, 0.5); w.flies.forEach((f, i) => reveal(c, f.x, f.y, f.at !== null ? 3.1 : 1.5, (f.at !== null ? 0.95 : 0.6) * (0.92 + 0.08 * sin(clock * 5 + i * 2.2)))); (L.flames ?? []).forEach((f, i) => { if (!w.flames[i].out) reveal(c, f.x, f.y - 0.4, 2.2 + 0.1 * sin(clock * 11 + i), 0.75); }); reveal(c, lamps[0], lamps[1], w.ready ? 3 : 1.3, w.ready ? 0.8 : 0.3); }
      if (w.done) { const r = smooth(w.done / 0.95) * 34; if (r < 33) { c.save(); c.beginPath(); c.arc(lamps[0], lamps[1] - 0.6, r, 0, 7); c.clip(); paint(R.lit); c.restore(); c.lineWidth = 0.5; c.strokeStyle = 'rgba(255,233,170,.35)'; c.beginPath(); c.arc(lamps[0], lamps[1] - 0.6, r, 0, 7); c.stroke(); } else paint(R.lit); }
      if (L.outside) { c.fillStyle = 'rgba(190,215,255,.35)'; for (let i = 0; i < 46; i++) { const q = (clock * (1.5 + rnd(i)) + rnd(i + 40)) % 1, X = R.R.x + rnd(i + 9) * R.R.w + (w.gust || 0) * q * 3, Y = R.R.y + q * R.R.h; c.save(); c.translate(X, Y); c.rotate(-(w.gust || 0) * 0.35); c.fillRect(0, 0, 0.03, 0.5); c.restore(); } }
      // what moves
      if (w.cat) cat(c, w, L, day);
      w.movers.forEach((m, i) => ART[L.movers[i].art](c, m, day, L.movers[i]));
      (L.flames ?? []).forEach((f, i) => { if (!w.flames[i].out) flame(c, f, i); });
      lamp(c, L, w, day);
      (L.hurts ?? []).forEach((q) => { if (q.kind === 'water') water(c, q, L, day); });
      w.snips.forEach((s, i) => scissors(c, s, L.snips[i], day));
      for (const b of w.bubbles) { const wob = 1 + sin(clock * 6 + b.id) * 0.04; c.fillStyle = 'rgba(190,230,255,.17)'; c.beginPath(); c.ellipse(b.x, b.y, b.r * wob, b.r / wob, 0, 0, 7); c.fill(); c.lineWidth = 0.055; c.strokeStyle = 'rgba(225,245,255,.85)'; c.stroke(); c.lineWidth = 0.08; c.strokeStyle = 'rgba(255,190,220,.55)'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.8, 0.4, 1.5); c.stroke(); disc(c, b.x - b.r * 0.38, b.y - b.r * 0.42, b.r * 0.17, 'rgba(255,255,255,.9)', b.r * 0.1, -0.7); }
      // the web
      hero = { wx: mx }; for (const s of w.strings) drawString(c, s, w, day);
      const air = w.me.air && !w.done || w.yank; let feetY = my, lean = 0; const str = w.me.str && w.strings.find((s) => s.id === w.me.str); if (str) { const k = clamp((mx - str.ax) / (str.bx - str.ax || 1), 0, 1); feetY = along(str, k, w)[1]; const p = along(str, clamp(k - 0.04, 0, 1), w), q = along(str, clamp(k + 0.04, 0, 1), w); lean = atan2(q[1] - p[1], q[0] - p[0]); if (abs(lean) > PI / 2) lean += PI; }
      if (air) { const f = w.me.from, t = clamp(w.me.stood ? 0 : 1, 0, 1), dx = mx - f.x, dy = my - 0.35 - f.y, slack = w.yank ? 0 : min(1.2, hypot(dx, dy) * 0.16) * t, sway = sin(clock * 9) * 0.1; c.beginPath(); c.moveTo(f.x, f.y); c.quadraticCurveTo(f.x + dx * 0.5 + sway, f.y + dy * 0.5 + slack, mx - w.me.face * 0.45, my - 0.4); c.lineWidth = w.yank ? 0.09 : 0.05; c.strokeStyle = w.yank ? '#ffffff' : 'rgba(225,238,255,.9)'; c.stroke(); }
      for (const d of w.drops) { const [x, y] = [d.x, d.y]; c.fillStyle = '#bfe0ff'; c.beginPath(); if (d.str || d.run) c.arc(x, y - 0.1, 0.13, 0, 7); else { c.moveTo(x, y - 0.42); c.quadraticCurveTo(x + 0.16, y - 0.1, x, y); c.quadraticCurveTo(x - 0.16, y - 0.1, x, y - 0.42); } c.fill(); disc(c, x - 0.04, y - 0.14, 0.035, '#ffffff'); }
      w.flies.forEach((f, i) => firefly(c, f, i, w.done ? 0.35 : 1));
      // the best run so far, and her
      if (best && !w.done && w.going && !app.demo && app.settings.ghost !== false) { const i = w.clock * 15, n = floor(i), k = i - n; if (n * 2 + 3 < best.length) { const gx = mixN(best[n * 2], best[n * 2 + 2], k) / 20, gy = mixN(best[n * 2 + 1], best[n * 2 + 3], k) / 20, vx = (best[n * 2 + 2] - best[n * 2]) * 0.75; ghost.step(dt, { x: gx, y: gy, vx, vy: (best[n * 2 + 3] - best[n * 2 + 1]) * 0.75, face: sign(vx) || 1, a: 0, stands: abs(best[n * 2 + 3] - best[n * 2 + 1]) < 1 }, (x, y) => gy); ghost.draw(c, { x: gx, y: gy }, { light: 0.05, ghost: 0.34 }); } }
      const sees = w.yank ? null : w.cat && w.cat.state !== 'sleep' && w.cat.state !== 'gone' ? { x: 11.8, y: 10 } : hypot(lamps[0] - mx, lamps[1] - my) < 4.5 ? { x: lamps[0], y: lamps[1] } : w.flies.filter((f) => f.at === null && hypot(f.x - mx, f.y - my) < 4).sort((p, q) => hypot(p.x - mx, p.y - my) - hypot(q.x - mx, q.y - my))[0] ?? null;
      const cl = w.me.cling, at = { x: cl ? mx + cl * 0.43 : mx, y: cl ? my - 0.43 : feetY, vx: cl ? -w.me.vy * cl : w.me.vx, vy: w.me.vy, face: w.me.face, a: cl ? -cl * PI / 2 : str ? lean : 0, stands: !air && !w.done, cling: cl, look: sees, happy: w.done > 0.5 };
      me.step(dt, at, (x, y) => { if (str) { const k = (x - str.ax) / (str.bx - str.ax || 1); return k > 0 && k < 1 ? along(str, k, w)[1] : feetY; } return feetY; }); me.draw(c, at, { light: day > 0.5 ? 1 : 0.86 });
      // bits
      const move = still && !w.done ? 0 : dt; for (const b of bits) { b.t += move; b.vy += b.g * move; b.x += b.vx * move; b.y += b.vy * move; b.vx *= 1 - move * 1.6; const k = b.t / b.life; if (k >= 1) continue; c.globalAlpha = 1 - k * k; if (b.kind === 'spark') { c.save(); c.translate(b.x, b.y); c.rotate(b.spin + b.t * 3); const r = b.r * (1.6 - k); poly(c, [[0, -r * 1.8], [r * 0.35, -r * 0.35], [r * 1.8, 0], [r * 0.35, r * 0.35], [0, r * 1.8], [-r * 0.35, r * 0.35], [-r * 1.8, 0], [-r * 0.35, -r * 0.35]], b.f); c.restore(); } else if (b.kind === 'note') { const x = b.x + sin(b.t * 5 + b.spin) * 0.15, r = b.r; disc(c, x, b.y, r * 0.55, b.f, r * 0.42, -0.4); line(c, [[x + r * 0.48, b.y - 0.02], [x + r * 0.48, b.y - r * 1.9], [x + r * 1.1, b.y - r * 1.35]], r * 0.17, b.f); } else if (b.kind === 'curl') { c.lineWidth = 0.05; c.strokeStyle = b.f; c.beginPath(); c.arc(b.x, b.y, 0.14, b.spin + b.t * 9, b.spin + b.t * 9 + 2.4); c.stroke(); } else disc(c, b.x, b.y, b.r * (b.g < 0 ? 0.6 + k * 1.6 : 1 - k * 0.5), b.f); } c.globalAlpha = 1; bits = bits.filter((b) => b.t < b.life);
      if (w.gust && trail.length) { c.save(); if (!L.outside) { c.beginPath(); c.rect(0, 0, L.w, L.h); c.clip(); } c.lineCap = 'round'; for (const q of trail) { q.t += move; q.x += q.v * move; c.strokeStyle = 'rgba(215,230,255,.34)'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(q.x, q.y); c.quadraticCurveTo(q.x - q.v * 0.06, q.y + sin(q.t * 8 + q.y) * 0.3, q.x - q.v * 0.13, q.y); c.stroke(); } c.restore(); }
      c.restore();
      const g = view.to(mx, my - 0.45); hero = { wx: mx, x: g.x, y: g.y, r: 0.6 * view.k }; app.eye = view;
      app.sing?.(w, dt, still && !w.done);
    },
  };
}
