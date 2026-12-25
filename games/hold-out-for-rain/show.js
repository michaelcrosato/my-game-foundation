// The show: draws the world and answers its events. It never changes the rules.
import { Blend, Seat } from '../../base/index.js';
import { arc, find, gust, headOf, KINDS, quick } from './rules.js';
import { HOURS, ORDER, paintSky, paintHills, paintCrop, paintSoil } from './art/land.js';
import { heads, plant, oak } from './art/plants.js';
import { mouse, ladybird, reaper, tuft } from './art/mouse.js';
import { sounds, tune } from './sounds.js';
import { FIELDS } from './fields.js';

const TILE = 24;                                           // units across before the ground repeats
export const REACH = (app) => (app.pane.touch ? 92 : Math.min(app.w, app.h) * 0.2);

export async function make(app, stage, tell) {
  const doc = app.env.document;
  await tell('Letting the wheat grow', 0.1);
  await app.pane.useFace((await import('./type/londrina-solid-400.js')).face);
  await app.pane.useFace((await import('./type/londrina-solid-900.js')).face);
  sounds(app.sound); const play = tune(app);
  // One thumb anywhere is the whole controller: how far it has moved since it came down is the pull. A mouse button works the same.
  const seat = app.devices.seats[0], drag = { on: false, x: 0, y: 0, ox: 0, oy: 0 };
  seat.sample = function (dt) {
    let f = [...app.devices.touch.fingers.values()].find((g) => g.role === 'button' && g.name === 'hold');
    if (!f && this.buttons.get('Mouse0')?.v > 0.5) f = { x: this.pointer.x * app.w, y: this.pointer.y * app.h };
    if (f) {
      if (!drag.on) { drag.on = true; drag.ox = f.sx ?? f.x; drag.oy = f.sy ?? f.y; }
      const R = REACH(app); drag.x = f.x; drag.y = f.y;
      let dx = f.x - drag.ox, dy = f.y - drag.oy; const len = Math.hypot(dx, dy);
      if (len > R) { drag.ox = f.x - (dx / len) * R; drag.oy = f.y - (dy / len) * R; dx *= R / len; dy *= R / len; }
      const way = app.settings.way === 'ahead' ? -1 : 1; this.wants.pull = [(dx / R) * way, (dy / R) * way];
    } else { drag.on = false; this.wants.pull = null; }
    return Seat.prototype.sample.call(this, dt);
  };
  const cam = { x: 0, y: 0, z: 1, set: false, shake: 0 }, b = new Blend();
  const bits = [], bend = new Map(), trail = [], path = [];
  let tail = [], turn = 0, now = 0, wobble = 0, joy = 0, wet = 0, bolt = 0, spin = 0, hour = 'noon', was = null, swap = 1, puffs = 0, fearful = 0, fellAt = -9, title = null, dust = 0;
  const places = new Map();                                // hour -> its painted pieces at this size
  const sizeKey = () => `${app.w}x${app.h}x${stage.dpr}`;
  const foot = () => app.h * (app.pane.place === 'phone-up' ? 0.75 : app.pane.place === 'phone-side' ? 0.86 : 0.83);
  const unit = () => (app.pane.place === 'phone-up' ? app.w / 11.3 : Math.min(app.w / 20, app.h / 15.5));
  /** One hour's pictures. They're painted a piece at a time, so that the next hour can be got ready while you play. */
  const pieces = (name) => {
    const key = `${name}/${sizeKey()}`; let it = places.get(key);
    if (!it) { if (places.size > 6) places.clear(); it = { P: HOURS[name], tall: Math.min(app.h * 0.24, app.w * 0.42), todo: null }; places.set(key, it);
      const d = Math.min(2, stage.dpr), U = unit() * d, tall = it.tall;
      it.todo = [() => { it.sky = paintSky(doc, name, app.w, app.h, foot() + 4, Math.min(1.25, d)); }, () => { it.hills = paintHills(doc, name, tall * 5.4, tall, d); }, () => { it.far = paintCrop(doc, name, U * 0.55, TILE, 4.6, { count: 330, dim: 0.34, seed: 3, thick: 1.5, heads: 1.35 }); }, () => { it.mid = paintCrop(doc, name, U, TILE, 4.1, { count: 210, dim: 0.12, seed: 5, thick: 1.15 }); }, () => { it.front = paintCrop(doc, name, U, TILE, 1.7, { count: 170, seed: 8, thick: 1.1, heads: 0.8 }); }, () => { it.soil = paintSoil(doc, name, U, TILE, 7); }, () => { it.heads = heads(doc, name); }]; }
    return it;
  };
  const place = (name) => { const it = pieces(name); while (it.todo.length) it.todo.shift()(); return it; };
  await tell('Hanging the clouds', 0.5); place('noon'); await tell('Waking the mouse', 0.8); place('storm');

  const bit = (o) => { if (!app.hurrying && bits.length < 260) bits.push({ vx: 0, vy: 0, g: 9, life: 1, age: 0, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 12, size: 0.1, drag: 1.4, ...o }); };
  const some = (n, f) => { for (let i = 0; i < n; i++) bit(f(Math.random, i)); };
  const chaff = (x, y, n, power, cols = ['#fff0a8', '#f2c14a', '#d08b2a']) => some(n, (r) => ({ x: x + (r() - 0.5) * 0.7, y: y + (r() - 0.5) * 0.7, vx: (r() - 0.5) * power, vy: r() * power * 0.8, g: 7, life: 0.7 + r() * 0.7, size: 0.07 + r() * 0.09, color: cols[(r() * cols.length) | 0], kind: 'grain' }));
  const kick = (id, bx, by, vx, vy) => bend.set(id, { x: bx, y: by, vx, vy });
  const shake = (v) => { cam.shake = Math.max(cam.shake, v * app.settings.shake); };

  const hourOf = (w) => (w.long ? ORDER[Math.floor(Math.max(0, w.far) / 110) % 5] : FIELDS[w.field].hour);

  /** Everything behind and under the players, for one hour. */
  function ground(c, it, U, cx, cy, t, w, cutX) {
    const { w: W, h: H } = stage, Y = foot() + cy;
    c.drawImage(it.sky, 0, Math.min(0, cy * 0.12 - H * 0.02), W, H * 1.03);
    const hw = it.tall * 5.4, hx = -((cx * 2.2) % hw + hw) % hw; for (let x = hx; x < W; x += hw) c.drawImage(it.hills, x, Y - it.tall * 1.12 - U * 2.2 + (cy * -0.75), hw + 1, it.tall * 1.5);
    const wind = (x) => (w ? gust(w, x, t) : 0) * 0.5 + Math.sin(t * 1.1 + x * 0.35) * 0.045 + Math.sin(t * 0.7 + x * 0.12) * 0.03;
    const strip = (img, tall, k, up, from, step = 2) => {
      const u = U * k, off = cx * k * (1 / 1), first = Math.floor(off / step) * step, S = img.width / TILE;
      for (let x = first; (x - off) * u < W + u * 2; x += step) {
        const sx = (x - off) * u; if (from !== null && x + step < from) continue;
        const cut = from !== null && x < from ? from - x : 0, tx = ((x % TILE) + TILE) % TILE;
        c.save(); c.translate(sx + cut * u, Y - up * U); c.transform(1, 0, -wind(x / k), 1, 0, 0);
        c.drawImage(img, (tx + cut) * S, 0, Math.min((step + 0.12 - cut) * S, img.width - (tx + cut) * S), img.height, 0, -(tall + 0.6) * u, Math.min(step + 0.12 - cut, TILE - tx - cut) * u, (tall + 0.6) * u); c.restore();
      }
    };
    c.fillStyle = it.P.crop[2]; c.fillRect(0, Y - U * 1.4, W, U * 1.6);
    strip(it.far, 4.6, 0.55, 1.5, null, 3);
    strip(it.mid, 4.1, 1, 0, cutX);
    return { strip, Y };
  }
  function under(c, it, U, cx, Y, strip, cutX) {
    const { w: W, h: H } = stage;
    c.fillStyle = it.P.soil[2]; c.fillRect(0, Y, W, H - Y + 2);
    const s = TILE * U; for (let x = -(((cx * U) % s) + s) % s; x < W; x += s) c.drawImage(it.soil, x, Y, s + 1, 7 * U);
    if (cutX !== null && cutX > cx) { c.fillStyle = it.P.crop[1]; for (let x = Math.floor(cx * 3) / 3; x < cutX; x += 0.34) { const h = 0.35 + ((x * 37) % 1 + 1) % 1 * 0.25; c.fillRect((x - cx) * U, Y - h * U, U * 0.09, h * U + 2); } }
    strip(it.front, 1.7, 1, -0.12, cutX);
  }

  function drawPlants(c, it, U, X, Y, w, t, aim) {
    const m = w.m;
    for (const p of w.plants) {
      const x = X(p.x); if (x < -U * 6 || x > stage.w + U * 9) continue;
      if (p.cut) continue;
      if (p.k === 'oak') { oak(c, it.P, x, Y, U, t, w.over === 'home'); continue; }
      const h = headOf(w, p, t), q = bend.get(p.id), mine = m.mode === 'on' && m.on === p.id;
      let hx = h.x - p.x + Math.sin(t * 1.3 + p.id * 1.7) * 0.08, hy = h.y;
      if (mine) { hx = h.x - p.x + m.bx; hy = h.y + m.by; if (m.s < 1) { hx *= 0.7; } } else if (q) { hx += q.x; hy += q.y; }
      if (p.limp && p.k === 'poppy' && !p.used) { hx = 2.2; hy = 1.2; }
      plant(c, it.heads, it.P, p, x, Y, U, hx * U, Math.max(0.5, hy) * U, { glow: aim?.hit === p ? 0.75 + Math.sin(t * 9) * 0.25 : mine && quick(m, app.numbers) && m.chain >= 0 && w.begun ? 0.5 : 0, t });
    }
  }

  function drawMouse(c, U, X, Yy, w, t, dt, alpha) {
    const m = w.m; if (m.mode === 'gone') return;
    const [mx, my] = b.at('m', alpha), x = X(mx), y = Yy(my), close = Math.max(0, 1 - (mx - w.reaper.x - 1) / 4);
    fearful += ((w.over ? 0 : close) - fearful) * Math.min(1, dt * 6);
    let ang, look = 0.05, long = 1, pose = 'cling', face = 1, leaf = 0; const pull = Math.hypot(m.px, m.py);
    if (w.over === 'home') { pose = 'joy'; ang = Math.PI / 2 + Math.sin(t * 8) * 0.12; look = -0.25; joy = Math.min(1, joy + dt * 2); leaf = w.rain ? joy : 0; }
    else if (m.mode === 'fly' && m.open) { pose = 'hang'; ang = Math.PI / 2 + Math.atan2(m.vx - 5, 14) + Math.sin(t * 3) * 0.08; look = 0.1; tuft(c, x, y, U, t); }
    else if (m.mode === 'fly') { pose = 'fly'; const v = Math.atan2(-m.vy, Math.abs(m.vx) + 2); face = m.vx < -1 ? -1 : 1; ang = face > 0 ? v * 0.8 + Math.PI : -v * 0.8; look = face > 0 ? v * 0.5 : Math.PI - v * 0.5; long = 1 + Math.min(0.32, Math.hypot(m.vx, m.vy) * 0.016); if (m.chain >= 2 && m.air < 0.5) { const s = (m.air / 0.5) * Math.PI * 2 * face; ang += s; look += s; } if (m.brolly) tuft(c, x, y - U * 0.2, U * 0.55, t); }
    else if (m.mode === 'ground') { pose = 'run'; ang = Math.PI; look = 0.12; }
    else { ang = Math.PI / 2 + 0.42; if (pull > 0.1) { const pa = Math.atan2(m.py, m.px); let d = pa - ang; d = Math.atan2(Math.sin(d), Math.cos(d)); ang += d * Math.min(1, pull * 1.6); long = 1 + pull * 0.38; look = ang + Math.PI + 0.05; look = Math.atan2(Math.sin(look), Math.cos(look)); if (Math.cos(look) < 0) { face = -1; } } else look = -0.08 + Math.sin(t * 0.8) * 0.12 + (w.rest ? 0.25 : 0); }
    // the tail: round the stalk while it holds on, trailing when it flies
    const a = [Math.cos(ang), Math.sin(ang)], hip = [x + (a[0] * 1.25 * long) * U - a[1] * face * -0.1 * U, y + (a[1] * 1.25 * long) * U];
    if (tail.length !== 9 || app.hurrying) tail = Array.from({ length: 9 }, (_, i) => ({ x: mx - i * 0.18, y: my - 1, px: mx - i * 0.18, py: my - 1 }));
    const wx = mx + (hip[0] - x) / U, wy = my - (hip[1] - y) / U; let pts;
    for (const q of tail) { const vx = (q.x - q.px) * 0.9, vy = (q.y - q.py) * 0.9; q.px = q.x; q.py = q.y; q.x += vx; q.y += vy - 14 * dt * dt; }
    for (let k = 0; k < 5; k++) { tail[0].x = wx; tail[0].y = wy; for (let i = 1; i < 9; i++) { const p = tail[i - 1], q = tail[i], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1e-6, f = (d - 0.2) / d; if (i === 1) { q.x -= dx * f; q.y -= dy * f; } else { q.x -= dx * f * 0.5; q.y -= dy * f * 0.5; p.x += dx * f * 0.5; p.y += dy * f * 0.5; } } }
    if (pose === 'cling' && m.on >= 0) {
      const p = find(w, m.on), s = Math.max(0.1, m.s - 1.7 / p.h), sx = X(p.x + (m.x - p.x) * s ** 1.5), sy = Yy(Math.max(0.4, m.y * (s / Math.max(0.2, m.s)))), r = 0.2 * U;
      pts = [hip, [hip[0] - 0.35 * U, (hip[1] + sy) / 2 + 0.25 * U], [sx - r, sy + r], [sx + r * 1.1, sy], [sx - r, sy - r * 0.9], [sx + r * 1.2, sy - r * 1.6], [sx + r * 2.1, sy - r * 2.6]];
    } else pts = tail.map((q) => [X(q.x), Yy(q.y)]);
    if (m.mode === 'on' && m.clean && m.chain > 0 && quick(m, app.numbers)) { const k = 1 - m.since / app.numbers.window; c.strokeStyle = '#fff7c9'; c.globalAlpha = 0.9 * k; c.lineWidth = 0.1 * U; c.beginPath(); c.arc(x, y, (0.9 + k * 1.3) * U, 0, 7); c.stroke(); c.globalAlpha = 1; }
    mouse(c, x, y, U, { ang, look, long, pose, tail: pts, face, t, fear: fearful, blink: (t % 3.1) > 2.98 || w.rest, leaf });
  }

  /** Eaten for good: the machine ties you up in a bale and tosses you out. No harm done. */
  function bale(c, U, X, Yy, rx, t, dt) {
    const B = S.bale; B.t += dt; const u = Math.min(1, Math.max(0, B.t - 0.35) / 0.8); if (u <= 0) return;
    const wx = rx - 5 + u * 10, wy = 9 * (1 - u) + 1.1 + Math.sin(u * Math.PI) * 4 + (u >= 1 ? Math.max(0, Math.sin((B.t - 1.15) * 14)) * Math.exp(-(B.t - 1.15) * 7) * 0.8 : 0), roll = (1 - u) * -6;
    if (u >= 1 && !B.down) { B.down = true; shake(0.4); chaff(wx, 0.6, 18, 9); }
    const x = X(wx), y = Yy(wy), a = U * 1.55, h = U * 1.1; c.save(); c.translate(x, y); c.rotate(roll); c.translate(-x, -y);
    if (u > 0.5) { const up2 = Math.min(1, (u - 0.5) * 2); mouse(c, x + U * 0.1, y - h * 1.35 * up2, U * 1.1, { ang: Math.PI / 2 + 0.05, look: -0.15 + Math.sin(t * 2) * 0.25, pose: 'cling', t, tail: null, blink: t % 1.6 > 1.45 }); for (let i = 0; i < 3 && u >= 1; i++) { const q = t * 4 + i * 2.1; c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x + Math.cos(q) * U * 0.9, y - h * 1.35 - U * 1.1 + Math.sin(q) * U * 0.22, U * 0.1, 0, 7); c.fill(); } }
    c.fillStyle = '#fff7e2'; c.beginPath(); c.roundRect(x - a - 3, y - h - 3, a * 2 + 6, h * 2 + 6, U * 0.3); c.fill(); c.fillStyle = '#d9a13a'; c.beginPath(); c.roundRect(x - a, y - h, a * 2, h * 2, U * 0.25); c.fill();
    for (let i = 0; i < 46; i++) { const px = ((i * 0.618) % 1) * 1.8 - 0.9, py = ((i * 0.377) % 1) * 1.7 - 0.85; c.strokeStyle = ['#f7d06a', '#b57a26', '#ffe9a8'][i % 3]; c.lineWidth = U * 0.055; c.beginPath(); c.moveTo(x + px * a, y + py * h); c.lineTo(x + px * a + U * (0.18 + (i % 4) * 0.08) * (i % 2 ? 1 : -1), y + py * h + U * 0.1 * ((i % 3) - 1)); c.stroke(); }
    c.strokeStyle = '#c4291f'; c.lineWidth = U * 0.1; for (const d of [-0.5, 0.5]) { c.beginPath(); c.moveTo(x + d * a, y - h); c.quadraticCurveTo(x + d * a * 0.92, y, x + d * a, y + h); c.stroke(); } c.restore();
  }
  function drawBits(c, U, X, Yy, dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const q = bits[i]; q.age += dt; if (q.age > q.life) { bits.splice(i, 1); continue; }
      const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy = q.vy * k - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.turn += q.spin * dt; if (q.y < 0 && q.kind !== 'dust') { q.y = 0; q.vx *= 0.5; q.vy *= -0.2; }
      const x = X(q.x), y = Yy(q.y), left = 1 - q.age / q.life, s = q.size * U;
      if (q.kind === 'dust') { c.globalAlpha = left * (q.a ?? 0.35); c.fillStyle = q.color; c.beginPath(); c.arc(x, y, s * (1.6 - left * 0.8), 0, 7); c.fill(); c.globalAlpha = 1; continue; }
      c.globalAlpha = Math.min(1, left * 3); c.save(); c.translate(x, y); c.rotate(q.turn); c.fillStyle = q.color;
      if (q.kind === 'petal') { c.beginPath(); c.ellipse(0, 0, s * 1.4, s * Math.abs(Math.cos(q.turn * 0.7)) + 0.6, 0, 0, 7); c.fill(); }
      else if (q.kind === 'fluff') { c.strokeStyle = '#fff'; c.lineWidth = 1; for (let k2 = 0; k2 < 5; k2++) { c.beginPath(); c.moveTo(0, s); c.lineTo((k2 - 2) * s * 0.7, -s); c.stroke(); } }
      else if (q.kind === 'stalk') { c.fillRect(-s * 4, -s * 0.4, s * 8, s * 0.8); }
      else { c.beginPath(); c.ellipse(0, 0, s * 1.5, s * 0.65, 0, 0, 7); c.fill(); }
      c.restore(); c.globalAlpha = 1;
    }
  }

  function weather(c, w, t, dt, power, slant = 0.2) {
    const { w: W, h: H } = stage; if (power <= 0.01) return;
    c.save(); c.globalAlpha = 0.28 * power; c.fillStyle = '#1b3350'; c.fillRect(0, 0, W, H); c.globalAlpha = 0.55 * Math.min(1, power + 0.2); c.strokeStyle = '#dcecf5'; c.lineWidth = Math.max(1, W / 520); c.beginPath();
    const n = Math.round(170 * power); for (let i = 0; i < n; i++) { const v = 1.5 + (i % 5) * 0.24, y = ((i * 0.6180339 + t * v) % 1) * (H + 60) - 30, x = ((i * 0.7548777 + Math.floor(i * 0.6180339 + t * v) * 0.31) % 1) * (W + 80) - y * slant * 0.3 + 30, l = 13 + (i % 4) * 7; c.moveTo(x, y); c.lineTo(x - l * slant, y + l); } c.stroke();
    c.restore();
  }

  const S = {
    cam, drag, REACH: () => REACH(app), place, foot, unit, ground, under, get now() { return now; },
    paint: { mouse, ladybird, reaper, plant, oak, weather },
    popped: [], memo: { flings: 0, floats: 0, chain: 0, flingAt: 0 }, bale: null,
    begin(w) { cam.set = false; bits.length = 0; bend.clear(); trail.length = 0; path.length = 0; tail = []; joy = 0; wet = 0; bolt = 0; hour = hourOf(w); was = null; swap = 1; S.popped = []; S.memo = { flings: 0, floats: 0, chain: 0, flingAt: 0 }; S.bale = null; turn = 0; fearful = 0; },
    stepped(w, first) {
      b.keep('m', [w.m.x, w.m.y]); b.keep('r', [w.reaper.x]); if (first) b.keep('m', [w.m.x, w.m.y]);
      turn += w.reaper.v / 60;
      for (const [id, q] of bend) { const s = 1 / 60; q.vx += (-q.x * 150 - q.vx * 2.6) * s; q.vy += (-q.y * 190 - q.vy * 4) * s; q.x += q.vx * s; q.y += q.vy * s; if (Math.abs(q.x) + Math.abs(q.vx) * 0.1 < 0.02) bend.delete(id); }
      path.unshift([w.m.x, w.m.y]); if (path.length > 160) path.pop();
      // brushing past: every plant you fly by nods
      if (w.m.mode === 'fly') for (const p of w.plants) if (!p.cut && p.id !== w.m.from && Math.abs(p.x - w.m.x) < 0.35 && p.k !== 'oak' && !bend.has(p.id)) kick(p.id, 0, 0, w.m.vx * 0.5, 0);
    },
    on: {
      fling(e) { S.memo.flings++; S.memo.chain = Math.max(S.memo.chain, e.chain); if (e.id >= 0) kick(e.id, e.bx, e.by, e.vx * 0.9, e.vy * 0.5); chaff(e.x, e.y, 5 + Math.round(e.power * 9) + e.chain * 2, 4 + e.power * 6, e.kind === 'sun' ? ['#ffcf2e', '#ffdf5e', '#c98a35'] : undefined); if (!app.hurrying) { app.devices.seats[0].rumble(0.2 + e.power * 0.4, 0.3, 70); if (!app.devices.seats[0].device?.startsWith?.('pad')) buzz(8); } },
      catch(e) { chaff(e.x, e.y, 6, 3 + e.power * 0.3); if (!app.hurrying && e.clean && e.chain > 0) S.popped.push({ say: (e.chain + 1) % 5 ? `${e.chain + 1} in a row` : `${e.chain + 1} in a row! It’s choking`, x: e.x, y: e.y + 2, age: 0, big: (e.chain + 1) % 5 === 0 }); if (!app.hurrying) buzz(e.clean ? 12 : 6); },
      tug(e) { chaff(e.x, e.y, 4, 3); }, up() {}, climb() {},
      petals(e) { some(14, (r) => ({ x: e.x, y: e.y, vx: (r() - 0.6) * 8, vy: r() * 6, g: 3.2, drag: 2.2, life: 1.2 + r(), size: 0.17 + r() * 0.12, color: ['#ee4a35', '#c92f2a', '#ff7d58'][(r() * 3) | 0], kind: 'petal' })); },
      pluck(e) { some(16, (r) => ({ x: e.x, y: e.y, vx: (r() - 0.3) * 6, vy: r() * 4, g: 0.6, drag: 2.4, life: 1.6 + r() * 1.4, size: 0.16, spin: (r() - 0.5) * 2, turn: 0, color: '#fff', kind: 'fluff' })); },
      open() { S.memo.floats++; }, sag() {}, choke(e) { S.choked = now; if (!app.hurrying) for (let i = 0; i < 16; i++) bit({ x: Math.max(e.x - 7 + Math.random() * 6, cam.x + Math.random() * 1.5), y: 3 + Math.random() * 6, vx: 1 + Math.random() * 3, vy: 1 + Math.random() * 3, g: -1, drag: 1.6, life: 1.3 + Math.random() * 0.6, size: 0.6 + Math.random() * 0.6, color: i % 2 ? '#4b4854' : '#2f2d38', kind: 'dust', a: 0.6 }); }, snap(e) { chaff(e.x, 1, 8, 4); },
      thud(e) { some(8, (r) => ({ x: e.x + (r() - 0.5), y: 0.2, vx: (r() - 0.5) * 5, vy: r() * 2.4, g: 1, drag: 3, life: 0.6, size: 0.4 + r() * 0.3, color: '#c9a27a', kind: 'dust' })); shake(0.12); if (!app.hurrying) buzz(25); },
      bug(e) { trail.push({ x: e.x, y: e.y, age: 0 }); S.bugAt = now; some(5, (r) => ({ x: e.x, y: e.y, vx: (r() - 0.5) * 6, vy: (r() - 0.3) * 6, g: 0, drag: 4, life: 0.4, size: 0.08, color: '#fff7d0' })); },
      cut(e) { some(7, (r) => ({ x: e.x, y: 1 + r() * e.y * 0.8, vx: -2 + (r() - 0.4) * 9, vy: 3 + r() * 9, g: 9, life: 1 + r() * 0.6, size: 0.1 + r() * 0.06, color: ['#ffe08a', '#d9a13a', '#a8702a'][(r() * 3) | 0], kind: 'stalk' })); shake(0.08); },
      eaten(e) { S.ate = now; if (e.left <= 0) S.bale = { t: 0 }; shake(0.7); chaff(e.x, e.y, 26, 14); if (!app.hurrying) { buzz([40, 30, 60]); app.devices.seats[0].rumble(1, 0.8, 260); } if (e.left > 0) S.popped.push({ say: e.left === 1 ? 'One more bite and that’s it' : 'Spat out! Two left', x: e.x + 4, y: 11, age: 0, big: true }); },
      home(e) { some(30, (r) => ({ x: e.x + (r() - 0.5) * 3, y: e.y + r() * 2, vx: (r() - 0.5) * 9, vy: 3 + r() * 7, g: 5, drag: 1.6, life: 1.6 + r(), size: 0.12 + r() * 0.1, color: ['#fff0a8', '#f2c14a', '#9fd05c', '#ee4a35'][(r() * 4) | 0], kind: r() < 0.5 ? 'petal' : 'grain' })); if (!app.hurrying) buzz([15, 40, 15, 40, 30]); },
      rain() { bolt = 1; }, shower() { S.popped.push({ say: 'A shower! It can’t cut wet wheat', x: S.world?.m.x ?? 0, y: 10, age: 0, big: true }); }, starts() {}, tea() {}, back() {},
    },
    draw(w, alpha, a, dt) {
      now += dt; const t = w ? w.t + (1 / 60) * alpha : now, c = stage.begin(); S.world = w;
      if (!w) { S.picture?.(c, now, dt); return; }
      const m = w.m, [mx, my] = b.at('m', alpha), [rx] = b.at('r', alpha), up = a.pane.place === 'phone-up', { w: W, h: H } = stage;
      // where the pull would throw you
      const pull = Math.hypot(m.px, m.py), brolly = m.mode === 'on' && find(w, m.on)?.k === 'clock' && !find(w, m.on).limp;
      const aim = pull > a.numbers.least && !w.over && (m.mode === 'on' || m.mode === 'ground') ? arc(w, a.numbers, m.px, m.py, { brolly, help: 0.15 }) : null; S.aim = aim;
      // ---- the camera ----
      const wide = W / unit(), hz = { four: 0.85, six: 0.9, storm: 0.85 }[hourOf(w)] ?? 1, gap = m.x - w.reaper.x, near = Math.max(0, Math.min(1, 1 - (gap - 2.5) / 6));
      const ahead = (aim ? Math.max(3, Math.min(15, aim.x - m.x)) : m.mode === 'fly' ? 4 + Math.max(0, m.vx) * 0.25 : 5.5) + 1.7, behind = Math.max(2.4, Math.min(w.reaper.on ? gap + 4.2 : 0, 8.2) * Math.min(1, near * 2.2));
      let z = Math.max(0.68, Math.min(hz, wide / (ahead + behind))); const seen = wide / z; let spot = Math.max(behind / seen, Math.min(up ? 0.28 : 0.3, 1 - ahead / seen)), goal = mx - seen * spot;
      if (w.over === 'eaten') { z = up ? 0.82 : 0.95; goal = rx + 4.5 - (wide / z) * (up ? 0.5 : 0.26); }
      if (w.over === 'home') { z = up ? 0.8 : 0.9; goal = mx - (wide / z) * (up ? 0.36 : 0.2); }
      const lost = w.over === 'eaten' && up; const roof = (foot() - H * (up ? 0.17 : 0.12)) / (unit() * z), lift = lost ? -(H * 0.27) / (unit() * z) : w.over === 'home' && up ? my - (foot() - H * 0.29) / (unit() * z) : Math.max(0, my + (brolly || m.open ? 2.4 : 1) - roof);
      if (!cam.set || a.hurrying) { cam.set = true; cam.x = goal; cam.z = z; cam.y = lift; }
      const e = (r) => 1 - Math.exp(-r * dt); cam.z += (z - cam.z) * e(3.5); cam.x += (goal - cam.x) * e(m.mode === 'fly' ? 5.5 : 4.2); cam.y += (lift - cam.y) * e(6);
      cam.shake *= Math.exp(-7 * dt); const jig = cam.shake * 12 + (near > 0.4 && w.reaper.v > 0.5 ? near * 1.4 * a.settings.shake : 0);
      const U = unit() * cam.z, sx = Math.sin(now * 71) * jig, sy = Math.cos(now * 83) * jig, cx = cam.x - sx / U, cy = cam.y * U + sy, X = (x) => (x - cx) * U, Y = foot() + cy, Yy = (y) => Y - y * U;
      S.X = X; S.Yy = Yy; S.U = U;
      // ---- the place ----
      const h = hourOf(w); if (h !== hour) { was = hour; hour = h; swap = 0; S.newHour = now; }
      if (w.long && a.frames % 12 === 0) pieces(ORDER[(ORDER.indexOf(h) + 1) % 5]).todo.shift()?.();
      const it = place(hour), cutX = w.reaper.x > cx - 2 ? rx - 0.4 : null;
      let layer = ground(c, it, U, cx, cy, t, w, cutX);
      if (swap < 1 && was) { swap = Math.min(1, swap + dt * 0.7); c.save(); c.globalAlpha = 1 - swap; ground(c, place(was), U, cx, cy, t, w, cutX); c.restore(); }
      if (hour === 'storm' && !app.hurrying) { bolt = Math.max(0, bolt - dt * 2.4); if (Math.sin(now * 0.9) > 0.9995 || (w.rain && Math.random() < dt * 0.35)) { bolt = 1; app.sound.play('thunder', { gain: 0.5 }); } if (bolt > 0 && a.settings.flashes) { c.fillStyle = `rgba(226,236,255,${bolt * 0.35})`; c.fillRect(0, 0, W, Y); if (bolt > 0.45) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); let lx = W * (0.55 + 0.3 * Math.sin(now * 0.21)), ly = 0; c.moveTo(lx, ly); while (ly < Y * 0.7) { lx += Math.sin(ly * 12.9) * 22; ly += H * 0.045; c.lineTo(lx, ly); } c.stroke(); } } }
      if (w.wind && !w.over) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(1, U * 0.05); for (let i = 0; i < 9; i++) { const q = ((i * 0.377 + t * (0.42 + (i % 3) * 0.07)) % 1), x = q * (W + 300) - 200, y = Y - U * (3 + ((i * 5.3) % 11)), g = gust(w, cx + x / U, t); if (g < 0.25) continue; c.globalAlpha = g * 0.8; c.beginPath(); c.moveTo(x - 90 * g, y); c.quadraticCurveTo(x, y - 7, x + 60 * g, y + 2); c.stroke(); } c.globalAlpha = 1; }
      // ---- who is there ----
      const R = X(rx); if (R > -U * 2.5) reaper(c, R, Y, U, now, { turn, run: Math.min(1, w.reaper.v), tea: w.rest ? 1 : 0, wet });
      if (!w.over && w.reaper.v > 0.4 && (dust += dt) > 0.05) { dust = 0; const front = R > -U ? rx : cx - 0.5; if (rx > cx - 7) { bit({ x: front - Math.random() * 3, y: Math.random() * 2, vx: 1 + Math.random() * 2, vy: 1 + Math.random() * 2, g: -0.3, drag: 1.5, life: 1.1, size: 0.5 + Math.random() * 0.6, color: '#e9cf9a', kind: 'dust', a: 0.3 }); bit({ x: front - 1, y: 2 + Math.random() * 4, vx: 1 + Math.random() * 6, vy: 2 + Math.random() * 6, g: 9, life: 1.1, size: 0.08, color: '#ffe08a', kind: 'stalk' }); } if (R > U * 3 && (puffs += 1) % 4 === 0) bit({ x: rx - 10.7, y: 10.8, vx: -1, vy: 3, g: -1, drag: 1, life: 1.4, size: 0.5, color: '#4b4854', kind: 'dust', a: 0.5 }); }
      drawPlants(c, it, U, X, Y, w, t, aim);
      for (const [i, q] of w.bugs.entries()) if (!q.got) { const x = X(q.x), y = Yy(q.y + Math.sin(t * 3 + i) * 0.12); if (x > -20 && x < W + 20) ladybird(c, x, y, U, t + i, Math.sin(t * 2 + i) * 0.2); }
      if (aim) { const n = aim.way.length; aim.way.forEach(([x, y], i) => { if (i % 3 || i < 2) return; const k = 1 - (i / n) * 0.55, px = X(x), py = Yy(y); c.fillStyle = 'rgba(40,24,20,.45)'; c.beginPath(); c.arc(px + 1, py + 1.5, U * 0.17 * k, 0, 7); c.fill(); c.fillStyle = aim.hit ? '#fffbe6' : '#ffb59a'; c.beginPath(); c.arc(px, py, U * 0.16 * k, 0, 7); c.fill(); }); }
      if (m.mode === 'fly' && path.length > 4 && !w.over) { // where you've just been, brighter the more you string together
        const n = Math.min(path.length, 5 + Math.round(m.air * 60), 20), hot = m.chain >= 4 ? '#8fd3f2' : m.chain >= 1 ? '#ffd65a' : '#fffbe6'; c.fillStyle = hot; c.globalAlpha = 0.5 + Math.min(0.35, m.chain * 0.1); c.beginPath(); const wd = (i) => U * (0.24 + Math.min(4, m.chain) * 0.04) * (1 - i / n);
        for (let i = 2; i < n; i++) { const [px, py] = path[i], [qx, qy] = path[i - 1], L2 = Math.hypot(qx - px, qy - py) || 1, nx = -(qy - py) / L2, ny = (qx - px) / L2, x = X(px) + nx * -wd(i), y = Yy(py) + ny * wd(i) * -1; i === 2 ? c.moveTo(x, y) : c.lineTo(x, y); }
        for (let i = n - 1; i >= 2; i--) { const [px, py] = path[i], [qx, qy] = path[i - 1], L2 = Math.hypot(qx - px, qy - py) || 1, nx = -(qy - py) / L2, ny = (qx - px) / L2; c.lineTo(X(px) + nx * wd(i), Yy(py) + ny * wd(i)); }
        c.fill(); c.globalAlpha = 1;
      }
      const low = my < 1.9; if (!low) drawMouse(c, U, X, Yy, w, t, dt, alpha);
      trail.forEach((q, i) => { q.age += dt; const [gx, gy] = path[Math.min(path.length - 1, 9 + i * 7)] ?? [mx, my], rest = m.mode !== 'fly', a2 = now * 1.6 + (i * 6.283) / trail.length, hx = S.bale ? rx + 5.2 : mx, hy = S.bale ? 3 : my, tx = rest ? hx - 0.4 + Math.cos(a2) * 1.5 : gx, ty = rest ? hy + 0.9 + Math.sin(a2 * 1.3) * 0.7 : gy; q.x += (tx - q.x) * e(5); q.y += (ty - q.y) * e(5); ladybird(c, X(q.x), Yy(q.y), U, t + i * 0.3, 0, 0.72 + Math.max(0, 0.5 - q.age)); });
      drawBits(c, U, X, Yy, dt);
      under(c, it, U, cx, Y, layer.strip, cutX); if (low) drawMouse(c, U, X, Yy, w, t, dt, alpha); if (S.bale) bale(c, U, X, Yy, rx, t, dt);
      if (w.rain) { wet = Math.min(1, wet + dt * 0.9); weather(c, w, now, dt, wet); if (!app.hurrying && Math.random() < 0.6) bit({ x: cx + (Math.random() * W) / U, y: 0.05, vx: 0, vy: 2, g: 9, life: 0.3, size: 0.06, color: '#dcecf5' }); } else if (w.long) { wet += ((w.shower > 0.4 ? 0.75 : 0) - wet) * e(2.2); weather(c, w, now, dt, wet); } else if (hour === 'storm') weather(c, w, now, dt, Math.max(0, (m.x / w.len - 0.6) * 0.5));
      noises(app, w, m, near); play(app.screen === 'play' && !w.rest && !app.demo ? 0.8 : 0, m.chain);
    },
  };
  const buzz = (ms) => { if (app.settings.buzz !== false && app.pane.touch && !app.demo && !app.behind) try { app.env.navigator?.vibrate?.(ms); } catch { /* not here */ } };
  function noises(a, w, m, near) {
    const s = a.sound, far = Math.max(0.12, 1 - (m.x - w.reaper.x) / 26);
    s.hold('machine', { gain: a.screen === 'play' && w.reaper.on && !w.over ? (w.rest ? 0.08 : 0.32) * far ** 1.4 : 0, speed: w.rest ? 0.4 : 0.8 + w.reaper.v * 0.12 });
    s.hold('air', { gain: a.screen !== 'play' ? 0 : m.mode === 'fly' ? Math.min(0.35, Math.hypot(m.vx, m.vy) * 0.016) : 0.03 + (w.wind ? gust(w, m.x) * 0.12 : 0), from: 500 + Math.hypot(m.vx, m.vy) * 60 });
    s.hold('creak', { gain: a.screen === 'play' && m.mode === 'on' ? Math.min(0.2, Math.hypot(m.px, m.py) * 0.2) : 0, bend: Math.hypot(m.px, m.py) });
    s.hold('rain', { gain: (w.rain || wet > 0.02) && a.screen !== 'title' ? 0.2 * wet : 0, from: 2600 });
  }
  app.scene = S;
  const { picture } = await import('./title.js'); S.picture = (c, t, dt) => picture(c, app, S, stage, t, dt);
  await tell('Ready', 1);
  return S;
}
