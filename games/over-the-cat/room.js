// The room, seen from the television: a window with a town in it, a lamp, a picture, shelves, and the couch. Painted once for each hour and size, and kept.
import { FLOOR, WALL } from './rules.js';
const { sin, cos, PI, min, max, floor } = Math;

export const HOURS = [
  { wall: ['#3d4c61', '#4d5a6c', '#39475a'], sky: ['#27306a', '#8d5a8c', '#ee9668', '#f8c27c'], couch: '#4f7078', hi: '#6c929a', lo: '#2c434c', edge: '#86aab0', town: ['#5a4a7a', '#33305a'], lit: '#ffd889', frame: '#d9cbb2', frameLo: '#a8957c', curtain: ['#8d5a52', '#6b3f41'], rug: ['#6a4448', '#59383d'], wood: ['#5b4438', '#3d2e2a'], lamp: 1, glow: '255,186,108', ink: '#1d2a33', floor: '#3a2e30', shade: 0 },
  { wall: ['#1f2b45', '#2a3853', '#1c2741'], sky: ['#070d2a', '#122457', '#2b4f8c', '#5480b0'], couch: '#3c5670', hi: '#557692', lo: '#1d2d42', edge: '#7497b3', town: ['#22356a', '#131d44'], lit: '#ffd889', frame: '#93a2b8', frameLo: '#66758e', curtain: ['#4a4266', '#322e4e'], rug: ['#3a3554', '#2f2b47'], wood: ['#34304a', '#232138'], lamp: 0.42, glow: '255,186,108', ink: '#0e1626', floor: '#1d1d30', shade: 0, moon: true, snow: true },
  { wall: ['#8fa89f', '#a0b5a8', '#7c968f'], sky: ['#7fbce6', '#b9dcea', '#f6e3bd', '#ffd9a0'], couch: '#5d8b8c', hi: '#83b1ac', lo: '#35595e', edge: '#a9d0c6', town: ['#a9b6c8', '#8496b0'], lit: '#fff3cf', frame: '#f3e8d2', frameLo: '#c9b797', curtain: ['#c9836a', '#a9634f'], rug: ['#a0665c', '#8a544d'], wood: ['#8a6a50', '#6a4f3d'], lamp: 0, glow: '255,226,160', ink: '#22383a', floor: '#6b5145', shade: 0, sun: true, snow: false },
];
const rnd = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const grad = (c, x0, y0, x1, y1, list) => { const g = c.createLinearGradient(x0, y0, x1, y1); list.forEach((q, i) => g.addColorStop(i / (list.length - 1), q)); return g; };

/** x0, y0, x1, y1: what of the world can be seen. */
export function paintRoom(c, W, hour, [x0, y0, x1, y1]) {
  const H = HOURS[hour], cx = W / 2, w = x1 - x0, narrow = W < 1300;
  c.fillStyle = grad(c, 0, y0, 0, FLOOR, H.wall); c.fillRect(x0, y0, w, y1 - y0);
  // wallpaper: small sprigs, hardly there
  c.globalAlpha = 0.09; c.strokeStyle = H.edge; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath();
  for (let j = floor(y0 / 74); j * 74 < 420; j++) for (let i = floor(x0 / 92) - 1; i * 92 < x1 + 60; i++) { const x = i * 92 + (j & 1 ? 46 : 0), y = j * 74 + 20; c.moveTo(x, y + 12); c.lineTo(x, y - 10); c.moveTo(x, y + 4); c.quadraticCurveTo(x - 10, y + 2, x - 12, y - 8); c.moveTo(x, y + 4); c.quadraticCurveTo(x + 10, y + 2, x + 12, y - 8); }
  c.stroke(); c.globalAlpha = 1;
  window_(c, cx, H, narrow, y0);
  const off = narrow ? 395 : 560;
  picture(c, cx - off - (narrow ? 0 : 20), narrow ? 120 : 168, H, narrow ? 0.8 : 1);
  lamp(c, cx + off + (narrow ? 10 : 25), H, narrow ? 0.86 : 1, y0);
  for (const s of [-1, 1]) shelf(c, s < 0 ? -84 : W + 84, s, H, s < 0 ? x0 : x1, y0);
  couch(c, W, H);
  // the floor
  c.fillStyle = H.floor; c.fillRect(x0, 884, w, max(0, y1 - 884)); if (y1 > 890) { c.fillStyle = H.rug[0]; c.beginPath(); c.ellipse(cx, 960, W * 0.62, 78, 0, 0, 7); c.fill(); c.strokeStyle = H.rug[1]; c.lineWidth = 9; c.beginPath(); c.ellipse(cx, 960, W * 0.57, 62, 0, 0, 7); c.stroke(); const g = c.createLinearGradient(0, 880, 0, 925); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x0, 880, w, 60); }
  // light: the lamp on one side, the window in the middle, dark corners
  if (H.lamp) { const lx = cx + off + 25, g = c.createRadialGradient(lx, 190, 20, lx, 260, 760); g.addColorStop(0, `rgba(${H.glow},${0.5 * H.lamp})`); g.addColorStop(0.35, `rgba(${H.glow},${0.17 * H.lamp})`); g.addColorStop(1, `rgba(${H.glow},0)`); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(x0, y0, w, y1 - y0); c.globalCompositeOperation = 'source-over'; }
  if (H.sun) { c.globalCompositeOperation = 'screen'; for (const [a, b] of [[-250, 120], [40, 150]]) { const g = c.createLinearGradient(cx + a, 0, cx + a - 260, 860); g.addColorStop(0, 'rgba(255,232,170,.36)'); g.addColorStop(1, 'rgba(255,220,150,.04)'); c.fillStyle = g; c.beginPath(); c.moveTo(cx + a, 20); c.lineTo(cx + a + b, 20); c.lineTo(cx + a + b - 330, 880); c.lineTo(cx + a - 420, 880); c.closePath(); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  if (H.moon) { c.globalCompositeOperation = 'screen'; const g = c.createLinearGradient(cx, 0, cx - 260, 860); g.addColorStop(0, 'rgba(120,170,255,.26)'); g.addColorStop(1, 'rgba(90,130,230,.03)'); c.fillStyle = g; c.beginPath(); c.moveTo(cx - 180, 20); c.lineTo(cx + 200, 20); c.lineTo(cx - 60, 880); c.lineTo(cx - 640, 880); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; }
  const g = c.createRadialGradient(cx, 430, W * 0.36, cx, 430, W * 0.78); g.addColorStop(0, 'rgba(8,12,28,0)'); g.addColorStop(1, `rgba(8,12,28,${H.sun ? 0.28 : 0.5})`); c.fillStyle = g; c.fillRect(x0, y0, w, y1 - y0);
}

function window_(c, cx, H, narrow, y0) {
  const hw = narrow ? 215 : 330, top = min(-70, y0 - 30), bot = 322, L = cx - hw, R = cx + hw;
  c.save(); c.beginPath(); c.rect(L, top, hw * 2, bot - top); c.clip();
  c.fillStyle = grad(c, 0, -40, 0, bot, H.sky); c.fillRect(L, top, hw * 2, bot - top);
  if (H.moon) { c.fillStyle = 'rgba(200,220,255,.12)'; c.beginPath(); c.arc(cx - hw * 0.5, 92, 92, 0, 7); c.fill(); c.fillStyle = '#e9efff'; c.beginPath(); c.arc(cx - hw * 0.5, 92, 44, 0, 7); c.fill(); c.fillStyle = '#cdd8f4'; for (const [a, b, r] of [[-14, -8, 9], [12, 10, 12], [6, -20, 6]]) { c.beginPath(); c.arc(cx - hw * 0.5 + a, 92 + b, r, 0, 7); c.fill(); } }
  if (H.moon) { c.fillStyle = '#dfe9ff'; for (let i = 0; i < 40; i++) { c.globalAlpha = 0.25 + rnd(i) * 0.6; c.fillRect(L + rnd(i + 9) * hw * 2, top + rnd(i + 77) * 270, 2.6, 2.6); } c.globalAlpha = 1; }
  if (H.sun) { const g = c.createRadialGradient(cx + hw * 0.42, 150, 8, cx + hw * 0.42, 150, 210); g.addColorStop(0, '#fffbe6'); g.addColorStop(0.2, 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = g; c.fillRect(L, top, hw * 2, bot - top); }
  H.town.forEach((q, row) => { let x = L - 20, i = row * 40; while (x < R) { const ww = 46 + rnd(i) * 56, hh = 60 + rnd(i + 3) * 92 - row * 26 + (row ? 0 : 38); c.fillStyle = q; c.fillRect(x, bot - hh, ww, hh); if (rnd(i + 5) > 0.45) { c.beginPath(); c.moveTo(x - 4, bot - hh); c.lineTo(x + ww / 2, bot - hh - 24 - rnd(i) * 16); c.lineTo(x + ww + 4, bot - hh); c.fill(); } if (H.snow) { c.fillStyle = 'rgba(214,228,255,.55)'; c.fillRect(x - 2, bot - hh - 3, ww + 4, 5); } c.fillStyle = H.lit; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) if (rnd(i * 7 + a * 3 + b * 11) > (H.sun ? 0.9 : 0.62) && b * 24 + 14 < hh) { c.globalAlpha = row ? 0.95 : 0.6; c.fillRect(x + 9 + a * (ww - 22) / 2.4, bot - hh + 14 + b * 24, 8, 11); } c.globalAlpha = 1; x += ww + 3; i++; } });
  c.restore();
  // frame and bars
  c.strokeStyle = H.frameLo; c.lineWidth = 20; c.strokeRect(L, top, hw * 2, bot - top); c.strokeStyle = H.frame; c.lineWidth = 13; c.strokeRect(L - 1, top - 1, hw * 2, bot - top); c.lineWidth = 9; c.beginPath(); c.moveTo(cx, top); c.lineTo(cx, bot); c.moveTo(L, 128); c.lineTo(R, 128); c.stroke();
  c.fillStyle = H.frame; c.fillRect(L - 26, bot, hw * 2 + 52, 15); c.fillStyle = H.frameLo; c.fillRect(L - 26, bot + 15, hw * 2 + 52, 7);
  // curtains
  for (const s of [-1, 1]) { const e = cx + s * (hw + 74), n = cx + s * (hw - 34); c.fillStyle = grad(c, e, 0, n, 0, [H.curtain[1], H.curtain[0], H.curtain[1], H.curtain[0]]); c.beginPath(); c.moveTo(e, top); c.lineTo(n - s * 8, top); c.bezierCurveTo(n, 120, n + s * 30, 190, n + s * 44, 236); c.bezierCurveTo(n + s * 30, 290, n + s * 34, 340, n + s * 30, 396); c.lineTo(e + s * 10, 396); c.bezierCurveTo(e, 300, e - s * 10, 270, e - s * 12, 236); c.bezierCurveTo(e, 190, e, 100, e, top); c.fill(); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 4; for (const k of [0.25, 0.5, 0.75]) { c.beginPath(); c.moveTo(e + (n - e) * k, top); c.quadraticCurveTo(e + (n - e) * k, 170, e + (n - e) * (0.12 + k * 0.45), 236); c.lineTo(e + (n - e) * k * 0.72, 396); c.stroke(); } c.fillStyle = H.frame; c.beginPath(); c.roundRect(min(e - s * 14, n + s * 40), 228, Math.abs(n + s * 40 - e + s * 14), 14, 7); c.fill(); }
}

function picture(c, x, y, H, k) {      // a kitten, on the day she came
  c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.03); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-68, -72, 146, 164); c.fillStyle = H.wood[0]; c.fillRect(-74, -82, 148, 164); c.fillStyle = '#efe3c8'; c.fillRect(-62, -70, 124, 140); c.fillStyle = '#9fb9b4'; c.fillRect(-48, -56, 96, 112);
  c.fillStyle = '#d98a46'; c.beginPath(); c.ellipse(0, 46, 34, 40, 0, PI, 0); c.fill(); c.beginPath(); c.arc(0, -2, 30, 0, 7); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 28, -10); c.lineTo(s * 28, -46); c.lineTo(s * 6, -28); c.fill(); }
  c.fillStyle = '#23262e'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 11, -2, 6.5, 0, 7); c.fill(); } c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 11 + 2, -4.5, 2.3, 0, 7); c.fill(); } c.fillStyle = '#f4dfbf'; c.beginPath(); c.ellipse(0, 11, 11, 7, 0, 0, 7); c.fill(); c.fillStyle = '#c4605a'; c.beginPath(); c.arc(0, 7, 3, 0, 7); c.fill();
  c.fillStyle = H.shade ? '#000' : 'rgba(20,28,50,.22)'; if (!H.sun) c.fillRect(-74, -82, 148, 164); c.restore();
}
function lamp(c, x, H, k, y0) {
  c.save(); c.translate(x, 0); c.scale(k, 1); c.strokeStyle = H.wood[1]; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 180); c.lineTo(0, 700); c.stroke();
  const on = H.lamp, g = c.createLinearGradient(0, 88, 0, 226); if (on > 0.6) { g.addColorStop(0, '#f6b368'); g.addColorStop(0.6, '#ffe2a6'); g.addColorStop(1, '#fff2cf'); } else if (on) { g.addColorStop(0, '#8d6650'); g.addColorStop(1, '#e2b27c'); } else { g.addColorStop(0, '#d8c39c'); g.addColorStop(1, '#efe0bd'); }
  c.fillStyle = g; c.beginPath(); c.moveTo(-46, 88); c.lineTo(46, 88); c.lineTo(82, 222); c.quadraticCurveTo(0, 240, -82, 222); c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,70,30,.28)'; c.lineWidth = 3; for (const q of [-0.6, -0.2, 0.2, 0.6]) { c.beginPath(); c.moveTo(q * 46, 88); c.lineTo(q * 82, 230); c.stroke(); } c.restore();
}
function shelf(c, x, s, H, far, y0) {
  if ((far - x) * s < 0) return; const L = min(x, far), w = Math.abs(far - x); c.fillStyle = H.wood[1]; c.fillRect(L, y0, w, 900 - y0); const cols = ['#8a5a52', '#4f7078', '#b08a56', '#5f6a8a', '#7a8a62', '#9a7a86', '#c2a27a'];
  for (let j = 0; j < 7; j++) { const y = 860 - j * 142; if (y < y0 - 20) break; let q = x + s * 14, i = j * 31 + (s > 0 ? 7 : 0); while ((far - q) * s > 0) { const t = 16 + rnd(i) * 22, h = 74 + rnd(i + 2) * 42; if (rnd(i + 4) > 0.14) { c.fillStyle = cols[floor(rnd(i + 6) * 7)]; c.globalAlpha = 0.72; c.fillRect(s > 0 ? q : q - t, y - h, t - 2, h); c.globalAlpha = 0.25; c.fillStyle = '#000'; c.fillRect(s > 0 ? q : q - t, y - h * 0.75, t - 2, 5); c.globalAlpha = 1; } q += s * t; i++; } c.fillStyle = H.wood[0]; c.fillRect(L, y, w, 14); }
  c.fillStyle = H.wood[0]; c.fillRect(s > 0 ? x : x - 16, y0, 16, 900 - y0);
}

function couch(c, W, H) {
  const top = 366;
  // the back: one long roll and three deep cushions
  c.fillStyle = H.lo; c.beginPath(); c.roundRect(18, top + 6, W - 36, 520, [70, 70, 20, 20]); c.fill();
  c.fillStyle = grad(c, 0, top - 6, 0, top + 74, [H.hi, H.couch, H.lo]); c.beginPath(); c.roundRect(22, top - 8, W - 44, 92, 46); c.fill();
  const e = [40, W / 2 - 236 * (W < 1300 ? 0.8 : 1), W / 2 + 236 * (W < 1300 ? 0.8 : 1), W - 40];
  for (let i = 0; i < 3; i++) {
    const a = e[i] + 5, b = e[i + 1] - 5, y = top + 34, h = 300, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, H.hi); g.addColorStop(0.16, H.couch); g.addColorStop(0.75, H.couch); g.addColorStop(1, H.lo); c.fillStyle = g;
    c.beginPath(); c.moveTo(a + 40, y); c.quadraticCurveTo((a + b) / 2, y - 16, b - 40, y); c.quadraticCurveTo(b, y, b, y + 44); c.quadraticCurveTo(b + 7, y + h / 2, b, y + h); c.lineTo(a, y + h); c.quadraticCurveTo(a - 7, y + h / 2, a, y + 44); c.quadraticCurveTo(a, y, a + 40, y); c.fill(); c.strokeStyle = H.lo; c.globalAlpha = 0.6; c.lineWidth = 4; c.stroke(); c.globalAlpha = 1; c.strokeStyle = H.edge; c.globalAlpha = 0.35; c.lineWidth = 3; c.beginPath(); c.moveTo(a + 38, y + 5); c.quadraticCurveTo((a + b) / 2, y - 11, b - 38, y + 5); c.stroke(); c.globalAlpha = 1;
    const n = i === 1 ? 2 : 2; for (let q = 0; q < n; q++) { const x = a + ((b - a) * (q + 0.5)) / n, yy = y + 118; c.strokeStyle = 'rgba(10,20,30,.16)'; c.lineWidth = 5; c.lineCap = 'round'; for (const [u, v] of [[-34, -26], [34, -26], [-30, 34], [30, 34]]) { c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + u * 0.5, yy + v * 0.35, x + u, yy + v); c.stroke(); } c.fillStyle = H.lo; c.beginPath(); c.arc(x, yy, 10, 0, 7); c.fill(); c.fillStyle = H.hi; c.beginPath(); c.arc(x - 1, yy - 2, 7, 0, 7); c.fill(); }
  }
  const sh = c.createLinearGradient(0, 560, 0, FLOOR); sh.addColorStop(0, 'rgba(8,16,30,0)'); sh.addColorStop(1, 'rgba(8,16,30,.36)'); c.fillStyle = sh; c.fillRect(40, 560, W - 80, FLOOR - 560);
}
/** The arms, in front of whatever leans on them. */
export function paintArms(c, W, H) {
  for (const s of [-1, 1]) {
    c.save(); if (s > 0) { c.translate(W, 0); c.scale(-1, 1); }
    c.fillStyle = grad(c, -84, 0, WALL, 0, [H.lo, H.couch, H.hi, H.couch]); c.beginPath(); c.moveTo(-84, 890); c.lineTo(-84, 596); c.bezierCurveTo(-84, 520, WALL + 6, 520, WALL + 4, 596); c.quadraticCurveTo(WALL + 2, 640, WALL - 8, 660); c.lineTo(WALL - 8, 890); c.closePath(); c.fill();
    c.strokeStyle = H.edge; c.globalAlpha = 0.5; c.lineWidth = 4; c.beginPath(); c.moveTo(-70, 584); c.bezierCurveTo(-60, 534, WALL - 12, 534, WALL - 8, 592); c.stroke(); c.globalAlpha = 1;
    const g = c.createLinearGradient(0, 700, 0, 890); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); c.fillStyle = g; c.fillRect(-84, 700, WALL + 76, 190);
    c.restore();
  }
}
/** The seat gives where somebody lands: dents is a list of { x, d }. */
export function paintSeat(c, W, H, dents) {
  const e = [WALL - 10, W / 2 - 232 * (W < 1300 ? 0.8 : 1), W / 2 + 232 * (W < 1300 ? 0.8 : 1), W - WALL + 10], dip = (x) => { let d = 0; for (const q of dents) { const u = (x - q.x) / q.w; d += q.d * Math.exp(-u * u); } return min(26, d); };
  c.fillStyle = H.lo; c.fillRect(WALL - 12, 790, W - 2 * WALL + 24, 100);
  for (let i = 0; i < 3; i++) {
    const a = e[i] + 2, b = e[i + 1] - 2, back = 664, front = 722, n = 22, at = (k) => a + (b - a) * k, puff = (k) => sin(min(1, max(0, k)) * PI) ** 0.5 * 5;
    let g = c.createLinearGradient(0, back, 0, front + 10); g.addColorStop(0, H.couch); g.addColorStop(0.7, H.hi); g.addColorStop(1, H.edge); c.fillStyle = g; c.beginPath(); c.moveTo(a + 8, back + 6); for (let q = 0; q <= n; q++) c.lineTo(at(q / n), back - puff(q / n) + dip(at(q / n)) * 0.55); for (let q = n; q >= 0; q--) c.lineTo(at(q / n), front - puff(q / n) * 0.6 + dip(at(q / n))); c.closePath(); c.fill();
    g = c.createLinearGradient(0, front, 0, 806); g.addColorStop(0, H.hi); g.addColorStop(0.24, H.couch); g.addColorStop(1, H.lo); c.fillStyle = g; c.beginPath(); for (let q = 0; q <= n; q++) c.lineTo(at(q / n), front - puff(q / n) * 0.6 + dip(at(q / n))); c.quadraticCurveTo(b + 4, 780, b - 14, 804); c.quadraticCurveTo((a + b) / 2, 812, a + 14, 804); c.quadraticCurveTo(a - 4, 780, a, front); c.fill();
    c.strokeStyle = H.edge; c.lineWidth = 4; c.globalAlpha = 0.75; c.beginPath(); for (let q = 0; q <= n; q++) c.lineTo(at(q / n), front - puff(q / n) * 0.6 + dip(at(q / n))); c.stroke(); c.globalAlpha = 1;
  }
  const g = c.createLinearGradient(0, 804, 0, 886); g.addColorStop(0, H.lo); g.addColorStop(0.12, H.couch); g.addColorStop(1, H.lo); c.fillStyle = g; c.fillRect(WALL - 12, 808, W - 2 * WALL + 24, 74); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(WALL - 12, 804, W - 2 * WALL + 24, 6);
}
