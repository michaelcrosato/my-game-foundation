// The show: a cold blue attic and whatever warm thing they have built in it. It never changes the rules.
// Everything is painted in full daylight first, then a sheet of light is laid over it (multiply), then what shines by itself.
import { Frame } from '../../shelf/frame.js';
import { face } from './type/averia-serif-libre-700.js';
import { CLOTHS, GUESTS, THINGS, NIGHTS } from './stuff.js';
import { kindOf, isGuest, byId, clothById, partsOf } from './rules.js';
import { on as paintOn, THING, GUEST, folded, wish, heart, tile, star, moonFace, ghostFace, shadeOf } from './art.js';
import { lens } from './robots.js';
import { sounds } from './sounds.js';
import { FORT } from './fort.js';

const { sin, cos, PI, min, max, abs, hypot, floor, round, ceil } = Math, TAU = PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => min(b, max(a, v)), hash = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); };
const rgb = (a, b, k) => `rgb(${a.map((v, i) => round(mix(v, b[i], k))).join(',')})`;
const BULBS = ['#ffcf5a', '#ff7a6a', '#7fe0cc', '#ffa94d', '#c79bff'], RAYS = { lamp: [255, 190, 105], lamp2: [255, 188, 150], stars: [190, 205, 255], jar: [240, 240, 160], moon: [255, 206, 120] };

export async function make(app, stage, tell) {
  await tell('Shaking out the blankets', 0.3); await app.pane.useFace(face, 'serif'); sounds(app);
  const doc = app.env.document, canvas = () => doc.createElement('canvas'), tiles = Object.fromEntries(Object.entries(CLOTHS).filter(([, k]) => !k.string).map(([n, k]) => [n, tile(doc, k)])), prints = {};
  const frame = new Frame(), back = { key: '', face: canvas() }, far = { key: '', face: canvas() }, sheet = canvas(), glow = canvas(); { glow.width = glow.height = 128; const g = glow.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.62)'); r.addColorStop(0.55, 'rgba(255,255,255,.2)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
  const glows = {}; const tinted = (col) => { const k = col.join(); if (glows[k]) return glows[k]; const e = canvas(); e.width = e.height = 128; const g = e.getContext('2d'); g.drawImage(glow, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = `rgb(${k})`; g.fillRect(0, 0, 128, 128); return (glows[k] = e); };
  await tell('Letting the snow fall', 0.7);
  const title = JSON.parse(JSON.stringify(FORT)); let view = null, clock = 0, dark = 1, dawn = 0, bits = [], feel = new Map(), swing = 0, sway = 0, flash = 0, openWin = 0, moonR = 0.7, last = null;
  const my = (id) => { let f = feel.get(id); if (!f) feel.set(id, (f = last === title ? { sq: 0, sv: 0, tilt: 0, shut: 1, cap: 1, blink: hash(id) * 4, lx: 0, ly: 0 } : { sq: 0, sv: 0, tilt: 0, shut: 0, cap: 0, blink: hash(id) * 4, lx: 0, ly: 0, pop: 1 })); return f; };
  const puff = (n, make) => { if (!app.hurrying) for (let i = 0; i < n && bits.length < 260; i++) bits.push({ t: 0, ...make(i) }); };
  const dust = (x, y, n = 7, wide = 0.6) => puff(n, (i) => ({ kind: 'dust', x: x + (hash(i + clock) - 0.5) * wide, y: y - 0.05, vx: (hash(i * 3 + clock) - 0.5) * 2.4, vy: -hash(i * 7 + clock) * 0.9, long: 0.7 + hash(i) * 0.4, r: 0.1 + hash(i * 5) * 0.12 }));
  const hearts = (x, y, n = 6) => puff(n, (i) => ({ kind: 'heart', x: x + (hash(i + clock) - 0.5) * 0.9, y, vx: (hash(i * 3 + clock) - 0.5) * 1.3, vy: -1.1 - hash(i * 5) * 0.8, long: 1.3 + hash(i) * 0.5, r: 0.09 + hash(i * 9) * 0.07 }));

  // ---- the attic, painted once for each size of picture ----
  function attic(w, c) {
    const { W, high, win } = w, H = high, L = -W * 1.2, R = W * 2.2, side = (y) => clamp((-y - H * 0.5) / (H * 0.5), 0, 1.4) * (w.tall ? 2.1 : 3.1);
    c.fillStyle = '#737f9c'; c.fillRect(L, -H * 6, R - L, H * 7); const n = ceil((R - L) / 0.62); for (let i = 0; i < n; i++) { const x = L + i * 0.62, k = hash(i); c.fillStyle = ['#98a4bd', '#919db8', '#9eaac0', '#8d99b5'][floor(k * 4)]; c.fillRect(x, -H * 6, 0.6, H * 6); c.fillStyle = 'rgba(50,60,100,.13)'; for (let j = 0; j < 7; j++) { const y = -hash(i * 13 + j) * H * 1.2; c.fillRect(x + 0.08 + hash(i + j * 7) * 0.4, y, 0.018, 0.5 + hash(j + i) * 1.4); } if (k > 0.6) { c.beginPath(); c.ellipse(x + 0.3, -hash(i * 5) * H, 0.05, 0.09, 0, 0, TAU); c.fill(); } }
    // old things under sheets along the wall, only just there
    c.fillStyle = 'rgba(84,92,128,.45)'; const old = (x, q) => { c.beginPath(); q.forEach((p, i) => (i ? p.length === 2 ? c.lineTo(x + p[0], p[1]) : c.quadraticCurveTo(x + p[0], p[1], x + p[2], p[3]) : c.moveTo(x + p[0], p[1]))); c.closePath(); c.fill(); };
    old(W * 0.08, [[-0.9, 0], [-0.9, -1.7], [-0.7, -2.1, 0, -2.1], [0.8, -2.1, 0.9, -1.6], [1.1, 0]]); old(W * 0.9, [[-1.1, 0], [-0.9, -2.6], [-0.3, -3.1, 0.2, -2.9], [0.9, -2.7, 0.8, -1.5], [1.2, 0]]); old(W * 0.72, [[-0.5, 0], [-0.5, -1.2], [0.6, -1.2], [0.6, 0]]);
    // the roof comes down on both sides
    for (const s of [-1, 1]) { const X = (x) => (s < 0 ? x : W - x); c.beginPath(); c.moveTo(X(-W * 1.3), -H * 3); c.lineTo(X(side(-H * 2)), -H * 2); c.lineTo(X(side(-H)), -H); c.lineTo(X(0), -H * 0.5); c.lineTo(X(-W * 1.3), -H * 0.2); c.closePath(); c.fillStyle = '#6d5a5c'; c.fill(); c.save(); c.clip(); c.lineWidth = 0.05; c.strokeStyle = 'rgba(40,26,40,.4)'; for (let i = -8; i < 24; i++) { c.beginPath(); c.moveTo(X(-9), -i * 0.9); c.lineTo(X(5), -i * 0.9 - (H * 0.5 / (w.tall ? 2.1 : 3.1)) * 14); c.stroke(); } c.restore(); c.lineWidth = 0.34; c.strokeStyle = '#7d5a48'; c.lineCap = 'butt'; c.beginPath(); c.moveTo(X(side(-H * 2)), -H * 2); c.lineTo(X(side(-H)), -H); c.lineTo(X(0), -H * 0.5); c.stroke(); c.lineWidth = 0.05; c.strokeStyle = 'rgba(240,205,170,.3)'; c.beginPath(); c.moveTo(X(side(-H) + 0.17), -H); c.lineTo(X(0.17), -H * 0.5); c.stroke(); c.fillStyle = '#7d5a48'; c.fillRect(X(0) - (s < 0 ? 0.42 : -0.06), -H * 0.52, 0.36, H * 0.52); }
    c.fillStyle = '#7d5a48'; c.fillRect(L, -H - 0.06, R - L, 0.34); c.fillStyle = 'rgba(240,205,170,.3)'; c.fillRect(L, -H - 0.06, R - L, 0.05); c.fillStyle = 'rgba(30,24,54,.28)'; c.fillRect(L, -H + 0.28, R - L, 0.12);
    // the floor
    c.fillStyle = '#9a7560'; c.fillRect(L, 0, R - L, H * 2); for (let j = 0; j < 14; j++) { const y = 0.02 + j * (0.2 + j * 0.05); c.fillStyle = j % 2 ? '#a17b64' : '#94705c'; c.fillRect(L, y, R - L, 0.3 + j * 0.06); c.fillStyle = 'rgba(50,28,40,.35)'; c.fillRect(L, y, R - L, 0.025); for (let i = 0; i < 16; i++) c.fillRect(L + hash(i + j * 31) * (R - L), y, 0.03, 0.2 + j * 0.05); }
    c.fillStyle = '#7d5a48'; c.fillRect(L, -0.22, R - L, 0.2); const g = c.createLinearGradient(0, -0.02, 0, 0.35); g.addColorStop(0, 'rgba(30,20,50,.4)'); g.addColorStop(1, 'rgba(30,20,50,0)'); c.fillStyle = g; c.fillRect(L, -0.02, R - L, 0.4);
    // round the window
    c.beginPath(); c.arc(win.x, win.y, win.r + 0.3, 0, TAU); c.fillStyle = '#8a6048'; c.fill(); c.lineWidth = 0.07; c.strokeStyle = '#55382f'; c.stroke(); c.beginPath(); c.arc(win.x, win.y, win.r + 0.12, 0, TAU); c.strokeStyle = 'rgba(245,215,180,.4)'; c.lineWidth = 0.05; c.stroke();
  }
  function window_(c, w, opt) {
    const { x, y, r } = w.win; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); const g = c.createLinearGradient(0, y - r, 0, y + r), d = dawn; g.addColorStop(0, rgb([46, 66, 140], [120, 140, 210], d)); g.addColorStop(1, rgb([110, 140, 205], [255, 190, 170], d)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    for (let i = 0; i < 14; i++) { c.globalAlpha = (0.5 + 0.5 * sin(clock * 2 + i * 2)) * (1 - d); star(x + (hash(i) - 0.5) * r * 2, y - hash(i * 3) * r * 0.9, 0.04, '#fff'); } c.globalAlpha = 1;
    if (opt.moon) { const s = sin(clock * 31) * 0.012 * (opt.cold ? 1 : 0), R = moonR; paintOn(c); c.globalAlpha = 0.35; c.drawImage(tinted([220, 230, 255]), x - R * 2.2, y + 0.12 - R * 2.2 + R * 0.35, R * 4.4, R * 4.4); c.globalAlpha = 1; moonFace(x + s, y + r * 0.95 - R * 1.02 + sin(clock * 0.7) * 0.04, R, { t: clock, shut: 0, blink: (clock + 2) % 4.7 < 0.12, lx: clamp((opt.px - x) / 6, -1, 1), ly: clamp((opt.py - y) / 5, -1, 1), cold: true, cap: 0 }); }
    c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const v = 0.35 + hash(i) * 0.5, X = x - r + ((hash(i * 7) * 2 * r + sin(clock * 0.8 + i) * 0.2 + clock * 0.25) % (2 * r)), Y = y - r + ((hash(i * 11) * 2 * r + clock * v) % (2 * r)); c.globalAlpha = 0.85; c.beginPath(); c.arc(X, Y, 0.02 + hash(i * 5) * 0.035, 0, TAU); c.fill(); } c.globalAlpha = 1; const deep = 0.16 + min(12, w.night) * 0.035; c.beginPath(); c.moveTo(x - r, y + r); c.quadraticCurveTo(x - r * 0.5, y + r - deep * 2.6, x, y + r - deep * 1.6); c.quadraticCurveTo(x + r * 0.6, y + r - deep * 2.9, x + r, y + r - deep); c.lineTo(x + r, y + r); c.fillStyle = '#eef3ff'; c.fill(); c.restore();
    const o = openWin; c.lineWidth = 0.1; c.strokeStyle = '#8a6048'; c.lineCap = 'butt'; if (o < 0.5) { c.globalAlpha = 1 - o * 2; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x, y + r); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke(); c.globalAlpha = 1; } c.fillStyle = '#93694f'; c.fillRect(x - r - 0.25, y + r + 0.08, r * 2 + 0.5, 0.2); c.fillStyle = 'rgba(245,220,190,.45)'; c.fillRect(x - r - 0.25, y + r + 0.08, r * 2 + 0.5, 0.05);
  }

  // ---- blankets ----
  const curve = (c, p, first = true) => { if (first) c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(p.at(-1)[0], p.at(-1)[1]); };
  const paintCloth = (c, kind, x, y) => { c.save(); c.translate(x, y); c.scale(1 / 80, 1 / 80); c.fillStyle = prints[kind] ??= c.createPattern(tiles[kind], 'repeat'); c.fill(); c.restore(); };
  function inside(c, q, held) {                            // the far side of the tent: it hangs down behind everything in it
    const k = CLOTHS[q.kind]; if (k.string) return; const p = q.p, a = p[0], b = p.at(-1), m = p[p.length >> 1], low = (e) => min(-0.01, e[1] + (held ? 0.1 : 0.42)); c.beginPath(); curve(c, p); const n = max(6, round(abs(b[0] - a[0]) / 0.55)), high = (x) => { let y = 0; for (const e of p) if (abs(e[0] - x) < 0.3) y = min(y, e[1]); return y; }; for (let i = 0; i <= n; i++) { const u = i / n, x = mix(b[0], a[0], u), y = min(held ? 9 : 0, max(mix(low(b), low(a), u), held ? -99 : high(x) + 1.55 * min(1, min(u, 1 - u) * 5))); if (i) c.quadraticCurveTo(mix(b[0], a[0], u - 0.5 / n), y + (y < -0.05 ? 0.13 : 0), x, y); else c.lineTo(x, y); } c.closePath(); paintCloth(c, q.kind, m[0], m[1]);
    c.save(); c.clip(); let top = 1e9, foot = -1e9; for (const e of p) { top = min(top, e[1]); foot = max(foot, e[1]); } const g = c.createLinearGradient(0, top, 0, top + 2.6); g.addColorStop(0, 'rgba(24,14,50,.62)'); g.addColorStop(1, 'rgba(24,14,50,.34)'); c.fillStyle = q.kind === 'ghost' ? 'rgba(90,100,160,.35)' : g; c.fillRect(m[0] - 9, top - 1, 18, 14); c.lineCap = 'round'; for (let i = 2; i < p.length - 1; i += 2) { const e = p[i], lean = (e[0] - m[0]) * 0.1; c.lineWidth = 0.17; c.strokeStyle = 'rgba(16,8,40,.17)'; c.beginPath(); c.moveTo(e[0], e[1]); c.quadraticCurveTo(e[0] + lean * 0.3, e[1] + 1.2, e[0] + lean, e[1] + 5); c.stroke(); c.lineWidth = 0.06; c.strokeStyle = 'rgba(255,240,210,.12)'; c.beginPath(); c.moveTo(e[0] + 0.14, e[1]); c.quadraticCurveTo(e[0] + 0.14 + lean * 0.3, e[1] + 1.2, e[0] + 0.14 + lean, e[1] + 5); c.stroke(); } c.restore();
  }
  function edge(c, q, hot) {                               // the near edge: thick, bright, stitched
    const k = CLOTHS[q.kind], p = q.p, n = p.length, m = p[n >> 1];
    if (k.string) { c.beginPath(); curve(c, p); c.lineWidth = hot ? 0.09 : 0.045; c.strokeStyle = hot ? '#fff3cf' : k.pattern === 'lights' ? '#2f4a3c' : '#e9dcc0'; c.lineCap = c.lineJoin = 'round'; c.stroke(); if (k.pattern === 'flags') for (let i = 1; i < n - 2; i += 2) { const a = p[i], b = p[i + 1]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0] + (b[0] - a[0]) * 0.3, b[1]); c.lineTo((a[0] + b[0]) / 2, max(a[1], b[1]) + 0.4); c.closePath(); c.fillStyle = ['#d8543f', '#e6a532', '#4f9d8a', '#f1e4c6', '#a86bb0'][(i >> 1) % 5]; c.fill(); } else for (let i = 2; i < n; i += 2) { c.beginPath(); c.ellipse(p[i][0], p[i][1] + 0.09, 0.055, 0.085, 0, 0, TAU); c.fillStyle = BULBS[(i >> 1) % 5]; c.fill(); } return; }
    const N = p.map((e, i) => { const a = p[max(0, i - 1)], b = p[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), deep = (i) => 0.27 + (i % 2 ? 0.07 : 0) + (k.ghost ? 0.5 * max(0, 1 - (abs(i - (n >> 1)) / 5) ** 2) : 0), low = p.map((e, i) => [e[0] + N[i][0] * deep(i), min(0.02, e[1] + N[i][1] * deep(i))]);
    c.beginPath(); curve(c, p); const r = [...low].reverse(); c.lineTo(r[0][0], r[0][1]); for (let i = 1; i < r.length; i++) c.quadraticCurveTo((r[i - 1][0] + r[i][0]) / 2 + N[n - 1 - i][0] * 0.05, (r[i - 1][1] + r[i][1]) / 2 + N[n - 1 - i][1] * 0.05, r[i][0], r[i][1]); c.closePath(); c.lineJoin = c.lineCap = 'round'; if (hot) { c.lineWidth = 0.16; c.strokeStyle = '#fff3cf'; c.stroke(); } paintCloth(c, q.kind, m[0], m[1]); c.lineWidth = 0.035; c.strokeStyle = k.c; c.stroke();
    c.beginPath(); curve(c, p); c.lineWidth = 0.1; c.strokeStyle = shadeOf(k.a, 0.25); c.stroke(); c.beginPath(); curve(c, p.map((e, i) => [e[0] + N[i][0] * 0.12, min(0, e[1] + N[i][1] * 0.12)])); c.lineWidth = 0.028; c.setLineDash([0.09, 0.08]); c.strokeStyle = k.b; c.stroke(); c.setLineDash([]);
    if (k.ghost) { paintOn(c); const t = Math.atan2(p[(n >> 1) + 1][1] - p[(n >> 1) - 1][1], p[(n >> 1) + 1][0] - p[(n >> 1) - 1][0]), f = my(q.id); ghostFace(m[0], m[1] - 0.05, clamp(t, -0.6, 0.6), { t: clock, shut: f.shut, blink: clock % 3.9 < 0.12, lx: sin(clock * 0.5) * 0.6, ly: 0.2, full: q.on }); }
  }

  // ---- one of them, wherever it is ----
  function one(c, w, th, x, y, o = {}) {
    const f = my(th.id), k = kindOf(th), guest = isGuest(th), sleeping = guest && (dark > 0.6 || (th.roofed && !o.held && !(w.held && hypot(w.px - x, w.py - y) < 2.2)));
    f.shut += ((sleeping ? 1 : 0) - f.shut) * 0.08; f.cap += ((guest && th.full && !o.held ? 1 : 0) - f.cap) * 0.12; const near = hypot(w.px - x, w.py - (y - k.h * 0.6)); f.lx += (clamp((w.px - x) / 4, -1, 1) - f.lx) * 0.1; f.ly += (clamp((w.py - y + k.h * 0.6) / 4, -1, 1) - f.ly) * 0.1;
    const breath = guest ? sin(clock * (sleeping ? 1.5 : 2.6) + th.id) * (sleeping ? 0.03 : 0.012) : 0, shiver = guest && !th.roofed && !o.held && !th.hop ? sin(clock * 38 + th.id) * 0.012 : 0, music = guest && th.sways ? sin(clock * 4 + x) * 0.05 : 0, s = clamp(f.sq, -0.4, 0.4);
    if (y > -0.05 && !o.held) { c.beginPath(); c.ellipse(x, 0.03, k.w * 0.56, 0.09, 0, 0, TAU); c.fillStyle = 'rgba(30,16,40,.28)'; c.fill(); } c.save(); c.translate(x + shiver, y); c.rotate(f.tilt + music); c.scale((1 + s * 0.6) * (1 - breath * 0.4), (1 - s) * (1 + breath)); if (o.alpha) c.globalAlpha = o.alpha; if (th.hop) c.rotate(sin(th.hop.t * 9) * 0.14); paintOn(c);
    if (guest) GUEST[th.kind]({ t: clock + th.id, kind: th.kind, shut: f.shut, blink: (clock + f.blink) % 3.7 < 0.13, lx: f.lx, ly: f.ly, held: !!o.held || !!th.hop, scared: !!th.air && !o.held && !th.hop, full: th.full, got: th.roofed, cap: th.kind === 'snowman' && !th.full ? 0 : f.cap, melt: th.melt, capColor: ['#5a7fc0', '#c65b45', '#4f9d8a', '#a86bb0', '#e0a33c'][th.id % 5] });
    else if (th.kind.startsWith('fold:')) folded(CLOTHS[th.kind.slice(5)]); else THING[th.kind]({ t: clock, pop: th.pop, kind: th.kind }); c.restore(); void near;
  }
  const outline = (c, w, th, color, x = th.x, y = th.y, dash = false) => { c.lineWidth = 0.055; c.strokeStyle = color; c.lineJoin = 'round'; if (dash) c.setLineDash([0.14, 0.12]); const k = kindOf(th); c.beginPath(); if (isGuest(th) || k.h < 1.25 || !THINGS[th.kind]) c.roundRect(x - k.w / 2 - 0.05, y - k.h - 0.05, k.w + 0.1, k.h + 0.08, 0.2); else for (const a of partsOf(th)) c.roundRect(x + a[0] - 0.04, y - a[2] - 0.04, a[1] - a[0] + 0.08, a[2] - a[3] + 0.08, 0.07); c.stroke(); c.setLineDash([]); };

  // ---- light ----
  function lay(c, w, v) {
    const q = 5, W = ceil(stage.w / q), H = ceil(stage.h / q); if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; } const g = sheet.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = rgb([150, 152, 196], [42, 46, 104], dark); if (dawn > 0) g.fillStyle = rgb([42, 46, 104], [190, 150, 170], dawn); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    const put = (x, y, r, col, a) => { const p = v.to(x, y), R = (r * v.k) / q; g.globalAlpha = clamp(a, 0, 1); g.drawImage(tinted(col), p.x / q - R, p.y / q - R, R * 2, R * 2); };
    put(w.W * 0.5, -w.high * 0.8, w.W * 0.75, [255, 214, 160], 0.62 * (1 - dark)); put(w.W * 0.5, -1.5, w.W * 0.6, [255, 214, 170], 0.4 * (1 - dark)); put(w.win.x, w.win.y, 6.5, [130, 165, 255], 0.55 + 0.1 * dark); put(w.win.x, w.win.y, 2.5, [175, 200, 255], 0.75);
    for (const th of w.things) { const r = kindOf(th).light; if (!r || th.hop) continue; const col = RAYS[th.kind] ?? RAYS.lamp, k = kindOf(th), fl = 1 + sin(clock * 5 + th.id * 3) * 0.02; const Y = th.y - k.h * (th.kind === 'moon' ? 0.5 : 0.75); put(th.x, Y, r * 1.75 * fl, col, 0.72 + 0.28 * dark); put(th.x, Y, r * 0.9 * fl, col, 0.75); if (th.kind === 'moon') put(th.x, Y, 1.9, [120, 130, 150], 0.9); }
    for (const s of w.cloths) if (s.kind === 'fairy') for (let i = 2; i < s.p.length; i += 4) put(s.p[i][0], s.p[i][1], 1.5, [255, 190, 130], 0.42 + 0.1 * sin(clock * 2 + i));
    c.save(); c.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(sheet, 0, 0, W, H, 0, 0, W * q, H * q); c.globalCompositeOperation = 'lighter'; const add = (x, y, r, col, a) => { const p = v.to(x, y), R = r * v.k; c.globalAlpha = clamp(a, 0, 1); c.drawImage(tinted(col), p.x - R, p.y - R, R * 2, R * 2); };
    for (const th of w.things) { const k = kindOf(th); if (!k.light) continue; const col = RAYS[th.kind] ?? RAYS.lamp; add(th.x, th.y - k.h * 0.72, k.light * (0.42 + 0.3 * dark), col, (th.kind === 'stars' ? 0.5 : th.kind === 'moon' ? 0.75 : 1) * (0.24 + 0.16 * dark)); }
    for (const s of w.cloths) if (s.kind === 'fairy') for (let i = 2; i < s.p.length; i += 2) { const b = BULBS[(i >> 1) % 5], n = parseInt(b.slice(1), 16); add(s.p[i][0], s.p[i][1] + 0.09, 0.36, [n >> 16, (n >> 8) & 255, n & 255], 0.55 + 0.3 * sin(clock * 2.4 + i * 1.7)); }
    add(w.win.x, w.win.y, 3.6, [120, 150, 255], 0.13 + 0.03 * dark);
    // a star lamp or a mirror ball throws spots over everything when the light is out
    for (const th of w.things) if ((th.kind === 'stars' || th.kind === 'mirror') && dark > 0.05) for (let i = 0; i < 26; i++) { const a = hash(i + 3) * TAU + clock * (th.kind === 'mirror' ? 0.35 : 0.08), r = 1.4 + hash(i * 7) * 5.5, x = th.x + cos(a) * r, y = th.y - 0.5 - abs(sin(a)) * r * 0.9; if (y < -w.high) continue; add(x, y, 0.13 + hash(i) * 0.1, th.kind === 'mirror' ? [255, 230, 190] : [190, 205, 255], (0.35 + 0.25 * sin(clock * 1.7 + i * 2)) * dark); }
    c.restore();
  }

  // ---- words of a picture kind, over somebody's head ----
  function bubble(c, w, th, x, y, small) {
    const g = kindOf(th), W = (th.ghost ? ['over'] : g.wants).filter((k) => !small || !th.got[k]); if (!W.length) return; const s = small ? 0.5 : 0.72, wide = W.length * s * 1.12 + 0.24, f = my(th.id), lift = sin(clock * 2 + th.id) * 0.03; f.bub = min(1, (f.bub ?? 0) + 0.08); const up = small ? 0 : (th.id % 2) * 0.62, Y = y - 0.24 - s * 0.62 + lift - up, X = clamp(x, w.lo + wide / 2, w.hi - wide / 2);
    c.save(); c.translate(X, Y); c.scale(f.bub, f.bub); c.globalAlpha = small ? 0.92 : 1; c.beginPath(); c.roundRect(-wide / 2, -s * 0.62, wide, s * 1.24, s * 0.4); c.moveTo(x - X + 0.12, s * 0.5); c.lineTo(x - X, s * 0.62 + 0.18 + up * 0.8); c.lineTo(x - X - 0.12, s * 0.5); c.fillStyle = '#fdf6e6'; c.fill(); W.forEach((k, i) => { c.save(); c.translate((i - (W.length - 1) / 2) * s * 1.12, 0); c.scale(s * 0.86, s * 0.86); paintOn(c); wish(k, th.got?.[k]); if (th.got?.[k]) { c.beginPath(); c.moveTo(-0.2, 0.05); c.lineTo(-0.04, 0.24); c.lineTo(0.28, -0.22); c.lineWidth = 0.13; c.strokeStyle = '#3f9a5c'; c.lineCap = 'round'; c.stroke(); } c.restore(); }); c.restore();
  }
  function particles(c, dt) {
    bits = bits.filter((b) => (b.t += dt) < b.long); for (const b of bits) { const u = b.t / b.long; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 2.2 * dt; if (b.g) b.vy += b.g * dt; c.globalAlpha = 1 - u * u;
      if (b.kind === 'heart') heart(b.x + sin(b.t * 5 + b.x) * 0.06, b.y, b.r * min(1, b.t * 7), '#ff8f7a'); else if (b.kind === 'note') { paintOn(c); c.save(); c.translate(b.x + sin(b.t * 4) * 0.12, b.y); c.scale(0.38, 0.38); c.globalAlpha *= 0.9; c.fillStyle = c.strokeStyle = '#ffe2a0'; c.beginPath(); c.ellipse(-0.1, 0.2, 0.2, 0.15, -0.3, 0, TAU); c.fill(); c.lineWidth = 0.1; c.beginPath(); c.moveTo(0.08, 0.18); c.lineTo(0.08, -0.5); c.quadraticCurveTo(0.2, -0.3, 0.36, -0.25); c.stroke(); c.restore(); }
      else if (b.kind === 'z') { c.font = app.pane.face(b.r * 2.6); c.fillStyle = '#dfe6ff'; c.fillText('z', b.x + sin(b.t * 3) * 0.1, b.y); } else { c.globalAlpha *= b.kind === 'dust' ? 0.32 : 0.9; c.beginPath(); c.arc(b.x, b.y, b.r * (b.kind === 'dust' ? 0.6 + u : 1), 0, TAU); c.fillStyle = b.color ?? '#e6dccb'; c.fill(); } }
    c.globalAlpha = 1;
  }

  /** The whole attic in the free part of the picture; an upright phone's title shows the middle of the fort only. */
  function look(w, world, dt) {
    const crop = !world && app.pane.place === 'phone-up', place = crop ? { x: 4.6, y: -8.6, w: 8.8, h: 9.2 } : { x: w.lo, y: -w.high, w: w.hi - w.lo, h: w.high + 0.7 }, v = (view = frame.flat(app.pane, { place, margin: 0, sit: 1, dt }));
    const seat = app.devices.seats[0]; if (seat) { seat.project = (a, b) => { const p = v.from(a * app.w, b * app.h); return { x: p.x, y: p.y }; }; seat.shape = app.w / app.h; } lens.to = (x, y) => { const p = v.to(x, y); return [p.x / app.w, p.y / app.h]; }; return v;
  }
  function draw(world, alpha, app_, dt = 0.016) {
    const w = world ?? title, c = stage.begin(); paintOn(c); clock += dt; if (last !== w) { frame.cut(); feel = new Map(); last = w; dark = w.phase === 'evening' ? 0 : 1; bits = []; }
    const goal = w.phase === 'out' ? 1 : w.phase === 'morning' ? 1 : w.flick > 0.35 ? 0.9 : 0; dark += (goal - dark) * min(1, dt * (goal > dark ? 14 : 5)); if (!world) dark = 0.86; dawn = w.phase === 'morning' ? sin(min(1, w.t / 2.6) * PI) : 0;
    const nights = min(w.night, NIGHTS.length), mr = (0.44 + 0.044 * nights) * w.win.r; moonR += (mr - moonR) * min(1, dt * 2); openWin += ((w.things.some((t) => t.hop && t.hop.t < 0.6) || w.queue?.some((q) => q.knock) ? 1 : 0) - openWin) * min(1, dt * 7); if (app.hurrying || !dt) { moonR = mr; }
    const v = look(w, world, dt);
    const key = `${stage.w} ${stage.h} ${stage.dpr} ${v.k.toFixed(3)} ${v.x.toFixed(1)} ${v.y.toFixed(1)} ${w.W}`; if (back.key !== key) { back.key = key; back.face.width = round(stage.w * stage.dpr); back.face.height = round(stage.h * stage.dpr); const b = back.face.getContext('2d'); b.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0); v.put(b); attic(w, b); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back.face, 0, 0); c.restore(); c.save(); v.put(c); const hov = world && !app.demo && w.phase === 'evening' && !w.held ? w.hover : null, inside_ = w.things.some((t) => t.kind === 'moon') && !w.things.some((t) => t.kind === 'moon' && t.hop && t.hop.t < 0.25);
    window_(c, w, { moon: !inside_, cold: true, px: w.px ?? 9, py: w.py ?? -2 });
    const heldC = w.held?.cloth ? clothById(w, w.held.cloth) : null, heldT = w.held?.id ? byId(w, w.held.id) : null;
    // the far sides of the tents lie still most of the time: then they are one picture
    const still = !heldC && w.cloths.every((q) => !(q.awake > 0)), sign_ = still ? `${key}|${w.cloths.map((q) => `${q.id}:${q.p[0][0]},${q.p[0][1]},${q.p.at(-1)[0]},${q.p[q.p.length >> 1][1]}`).join('|')}` : '';
    if (still && w.cloths.length > 1) { if (far.key !== sign_) { far.key = sign_; far.face.width = back.face.width; far.face.height = back.face.height; const b = far.face.getContext('2d'); b.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0); v.put(b); for (const q of w.cloths) inside(b, q); paintOn(c); } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(far.face, 0, 0); c.restore(); } else for (const q of w.cloths) if (q !== heldC) inside(c, q);
    // springs: whatever lands is squashed a little and comes back
    const step = min(dt, 0.033); for (const f of feel.values()) { f.sv += (-f.sq * 260 - f.sv * 15) * step; f.sq += f.sv * step; f.tilt *= 1 - min(1, step * 9); }
    const music = w.things.filter((t) => kindOf(t).music && !t.hop); for (const th of w.things) if (isGuest(th)) th.sways = undefined;
    const back_ = [], front = []; for (const th of w.things) { if (th === heldT || th.hop) continue; (isGuest(th) ? front : back_).push(th); } back_.sort((a, b) => (kindOf(b).w * kindOf(b).h > 2.4 ? 1 : 0) - (kindOf(a).w * kindOf(a).h > 2.4 ? 1 : 0) || a.id - b.id);
    for (const th of back_) one(c, w, th, th.x, th.y); front.sort((a, b) => kindOf(b).h - kindOf(a).h); for (const th of front) { const sway = music.some((m) => hypot(m.x - th.x, m.y - th.y) < 5); if (sway) { const f = my(th.id); f.tilt = sin(clock * 3.2 + th.x) * 0.045; } one(c, w, th, th.x, th.y); }
    if (hov?.id) { const th = byId(w, hov.id); if (th) { one(c, w, th, th.x, th.y, isGuest(th) ? { held: false } : {}); outline(c, w, th, '#fff3cf'); } }
    for (const q of w.cloths) if (q !== heldC) { const f = my(q.id); f.shut += ((dark > 0.6 ? 1 : 0) - f.shut) * 0.1; edge(c, q, hov?.cloth === q.id); }
    for (const th of w.things) if (th.hop) one(c, w, th, th.x, th.y);
    if (world) cord(c, w, hov?.cord, dt);
    lay(c, w, v);
    if (world && heldT) { const h = w.held, k = kindOf(heldT); sway += (clamp(-w.vx * 0.05, -0.5, 0.5) - sway) * min(1, dt * 10); if (h.to) { const y0 = heldT.y, y1 = h.to.y; if (hypot(h.to.x - heldT.x, y1 - y0) > 0.12) { c.globalAlpha = 0.85; outline(c, w, heldT, 'rgba(255,240,200,.75)', h.to.x, h.to.y, true); c.globalAlpha = 1; } } c.save(); const hx = heldT.x + h.dx, hy = heldT.y + h.dy; c.translate(hx, hy); c.rotate(sway); c.translate(-hx, -hy); one(c, w, heldT, heldT.x, heldT.y, { held: true }); c.restore(); void k; }
    if (heldC) { const l = heldC.p[0][0], r = heldC.p.at(-1)[0], y = max(heldC.p[0][1], heldC.p.at(-1)[1]), g = c.createLinearGradient(0, y, 0, 0); g.addColorStop(0, 'rgba(255,240,200,.2)'); g.addColorStop(1, 'rgba(255,240,200,.03)'); if (!CLOTHS[heldC.kind].string && world && !app.demo) { c.fillStyle = g; c.fillRect(min(l, r), y, abs(r - l), -y); c.setLineDash([0.12, 0.16]); c.lineWidth = 0.035; c.strokeStyle = 'rgba(255,240,200,.5)'; for (const x of [l, r]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, 0); c.stroke(); } c.setLineDash([]); } inside(c, heldC, true); edge(c, heldC, false); }
    // sleep and music in the air
    if (dt > 0 && !app.hurrying) { for (const th of w.things) if (isGuest(th) && !th.hop && dark > 0.6 && world && hash(floor(clock * 60) + th.id * 17) < 0.012) bits.push({ kind: 'z', t: 0, x: th.x + kindOf(th).w * 0.25, y: th.y - kindOf(th).h - 0.05, vx: 0.18, vy: -0.45, long: 2.2, r: 0.09 + kindOf(th).h * 0.05 }); for (const m of music) if (hash(floor(clock * 60) + m.id * 13) < 0.016) bits.push({ kind: 'note', t: 0, x: m.x + 0.4, y: m.y - kindOf(m).h, vx: 0.35, vy: -0.7, long: 2 }); }
    particles(c, dt);
    if (world && w.phase === 'evening' && !app.demo) { for (const th of w.things) if (isGuest(th) && !th.hop && !th.full && (w.phase === 'evening')) { if (th === heldT) bubble(c, w, { ...th, got: {} }, th.x, th.y - kindOf(th).h, false); else bubble(c, w, th, th.x, th.y - kindOf(th).h, th.roofed); } for (const q of w.cloths) if (q.kind === 'ghost' && !q.on && q !== heldC) { const m = q.p[q.p.length >> 1]; bubble(c, w, { ghost: 1, id: q.id, got: {} }, m[0], m[1], false); } }
    if (world && !app.demo && w.phase === 'evening' && !app.devices.touch?.on) { const x = w.px, y = w.py; c.beginPath(); c.arc(x, y, w.held ? 0.09 : 0.13, 0, TAU); c.fillStyle = w.held ? '#ffe2a0' : 'rgba(255,243,207,.9)'; c.fill(); c.lineWidth = 0.035; c.strokeStyle = 'rgba(40,28,60,.7)'; c.stroke(); }
    c.restore(); if (flash > 0 && app.settings.flashes) flash -= dt;
  }
  /** The light over their heads and its cord, with a wooden acorn at the end. */
  function cord(c, w, hot, dt) {
    const { x, y, pull } = w.cord, ready = w.ready && w.phase === 'evening'; swing += dt; const s = sin(swing * 2) * (ready ? 0.09 : 0.03) + sin(swing * 14) * pull * 0.05, bx = w.W / 2 + (w.tall ? 0 : w.W * 0.17), Y = y + pull * 0.35 + (ready ? sin(clock * 5) * 0.03 : 0), top = -w.high + 0.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x, (top + Y) / 2, x + s, Y - 0.2); c.lineWidth = 0.05; c.strokeStyle = '#e9dcc0'; c.stroke(); void bx;
    if (ready || hot) { c.globalAlpha = hot ? 0.8 : 0.4 + 0.25 * sin(clock * 5); c.drawImage(tinted([255, 214, 140]), x + s - 0.9, Y - 0.9, 1.8, 1.8); c.globalAlpha = 1; } c.save(); c.translate(x + s, Y); c.scale(1.25, 1.25); c.beginPath(); c.ellipse(0, 0.06, 0.16, 0.22, 0, 0, TAU); c.fillStyle = '#d99a4e'; c.fill(); c.lineWidth = 0.04; c.strokeStyle = '#7c4a2a'; c.stroke(); c.beginPath(); c.moveTo(-0.2, -0.04); c.quadraticCurveTo(0, -0.34, 0.2, -0.04); c.closePath(); c.fillStyle = '#8a5a34'; c.fill(); c.stroke(); c.restore();
    const lx = w.W * (w.tall ? 0.5 : 0.76), ly = -w.high + (w.tall ? 1.4 : 1.15); void lx; void ly;
  }
  await tell('Lighting the lamps', 0.95);
  return {
    begin(w) { frame.cut(); look(w, w, 0); feel = new Map(); bits = []; dark = w.phase === 'evening' ? 0 : 1; last = w; moonR = (0.44 + 0.044 * min(w.night, NIGHTS.length)) * w.win.r; for (const th of w.things) { const f = my(th.id); f.cap = th.full ? 1 : 0; f.shut = th.roofed ? 1 : 0; } },
    stepped() {}, draw, hero: () => { const w = world_(); if (!w || !view || w.phase !== 'evening') return null; const p = view.to(w.px, w.py); return { x: p.x, y: p.y, r: 8 }; },
    get view() { return view; }, get clock() { return clock; }, get dark() { return dark; },
    on: {
      land(e) { const f = my(e.id); f.sv = -0; f.sq = 0; f.sv = min(9, 1.5 + e.v * 0.55) * (e.soft ? 1.3 : 1); if (!GUESTS[e.kind] || e.v > 4) dust(e.x, e.y, e.soft ? 3 : 7, kindOf({ kind: e.kind }).w); },
      pick(e) { my(e.id).sv = -4; }, drop(e) { my(e.id).tilt = clamp(sway, -0.3, 0.3); sway = 0; }, flump(e) { for (let i = 0; i < 5; i++) dust(e.x + (i - 2) * e.long * 0.12, e.y + 0.1, 3, 0.5); },
      snug(e) { hearts(e.x, e.y, e.first ? 9 : 4); if (e.id) my(e.id).sv = 5; }, wish(e) { if (e.nth < e.of) hearts(e.x, e.y, 2); }, hello(e) { my(e.id).sv = 5; puff(6, (i) => ({ kind: 'snow', color: '#fff', x: e.x + (hash(i) - 0.5) * 0.8, y: e.y + 0.3, vx: (hash(i * 3) - 0.5) * 2, vy: -hash(i * 5) * 1.6, g: 5, long: 0.7, r: 0.045 })); },
      enter(e) { puff(26, (i) => ({ kind: 'snow', color: '#fff', x: e.x + (hash(i) - 0.5) * 2, y: e.y + (hash(i * 3) - 0.3) * 1.5, vx: (hash(i * 5) - 0.5) * 3, vy: hash(i * 7) * 1.6, g: 1.6, long: 1.6 + hash(i), r: 0.03 + hash(i * 9) * 0.04 })); },
      pop(e) { puff(12, (i) => ({ kind: 'scrap', color: ['#e0574c', '#4aa39a', '#f0b942', '#d77fb0'][i % 4], x: e.x, y: e.y, vx: (hash(i) - 0.5) * 8, vy: -hash(i * 3) * 5, g: 12, long: 1, r: 0.06 })); }, found(e) { puff(8, (i) => ({ kind: 'dust', x: e.x + (hash(i) - 0.5), y: -((world_() ?? title).high) + 0.4, vx: 0, vy: 1 + hash(i), long: 1.2, r: 0.1 })); }, pat(e) { dust(e.x, e.y, 3, 0.2); },
    },
  };
  function world_() { return app.match?.world; }
}
