// The house on its rock, from outside: ten windows, the sea, and Nan's boat, nearer with every light.
import { LEVELS } from './levels.js';
import { disc, line, box, poly, mix, rnd, shade, star } from './art.js';
const { sin, cos, PI, min, max, abs, floor, exp } = Math;
export const WINDOWS = [[-2.7, 1.15, 1.5, 0.95, 'low'], [-2.35, -1.75, 1.7, 1.7, 'sq'], [2.15, -1.75, 2.2, 1.8, 'sq'], [-2.75, -5.05, 1.35, 1.35, 'round'], [-0.25, -5.0, 1.15, 2.7, 'arch'], [2.35, -5.05, 1.7, 1.9, 'arch'], [-2.2, -8.3, 1.8, 1.55, 'sq'], [2.1, -8.3, 1.7, 1.55, 'sq'], [-0.05, -11.1, 1.45, 1.45, 'round'], [-0.05, -14.35, 2.2, 1.6, 'lantern']];
export const litOf = (app) => LEVELS.map((L) => !!(app.rooms ?? {})[L.id]?.lit);

/** Where the house stands on this screen, and how large. */
export function placeOf(pane) {
  const up = pane.place === 'phone-up', side = pane.place === 'phone-side', { w, h } = pane, k = up ? min(h * 0.5 / 19.5, w / 11.5) : min(h / (side ? 21 : 21.5), w / 18);
  return { k, x: up ? w * 0.56 : w * 0.71, y: up ? h * 0.7 : h * (side ? 0.83 : 0.82), sea: up ? h * 0.66 : h * 0.72 };
}
export const windowRect = (pane, i) => { const p = placeOf(pane), [x, y, w, h] = WINDOWS[i]; return { x: p.x + (x - w / 2) * p.k, y: p.y + (y - h / 2) * p.k, w: w * p.k, h: h * p.k }; };

let nearer = null, glowAt = [];
export function drawHouse(c, app, t, area, dt = 0) {
  const pane = app.pane, { w, h } = area, P = placeOf(pane), { k } = P, lit = litOf(app), n = lit.filter(Boolean).length, sea = P.sea, news = app.screen === 'over' && app.data ? app.data.level : -1;
  if (nearer === null || nearer > n + 2) nearer = max(0, n - (news >= 0 && app.data.first ? 1 : 0)); nearer += (n - nearer) * (1 - 2 ** (-dt / 1.1)); const day = nearer / 10;
  // sky, moon, sea
  const g = c.createLinearGradient(0, 0, 0, sea); g.addColorStop(0, mix('#0d1838', '#1d2c5e', day)); g.addColorStop(0.62, mix('#1d3364', '#4b5b9c', day)); g.addColorStop(1, mix('#36578a', '#e59f86', day * day)); c.fillStyle = g; c.fillRect(0, 0, w, sea + 2);
  for (let i = 0; i < 120; i++) { const x = rnd(i) * w, y = rnd(i + 50) * sea * 0.92, r = (0.5 + rnd(i + 90) * 1.3) * (0.7 + 0.3 * sin(t * (1 + rnd(i)) + i)); c.globalAlpha = 0.35 + rnd(i + 7) * 0.6; disc(c, x, y, r, '#f2f6ff'); } c.globalAlpha = 1;
  const up = pane.place === 'phone-up', mx = up ? w * 0.17 : w * 0.445, my = up ? h * 0.36 : h * 0.3, mr = k * 1.25, m = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5); m.addColorStop(0, 'rgba(235,240,255,.4)'); m.addColorStop(1, 'rgba(235,240,255,0)'); c.fillStyle = m; c.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10); disc(c, mx, my, mr, '#fdf4d8'); disc(c, mx - mr * 0.3, my - mr * 0.2, mr * 0.2, '#ecdfba'); disc(c, mx + mr * 0.35, my + mr * 0.3, mr * 0.26, '#ecdfba'); disc(c, mx + mr * 0.1, my - mr * 0.5, mr * 0.12, '#ecdfba');
  for (let i = 0; i < 5; i++) { const x = ((rnd(i + 3) * 1.3 + t * 0.0025 * (1 + rnd(i))) % 1.3 - 0.15) * w, y = sea * (0.3 + rnd(i + 14) * 0.55), s = k * (1.1 + rnd(i) * 1.2); c.globalAlpha = 0.16; for (let q = 0; q < 6; q++) disc(c, x + (q - 2.5) * s * 0.95, y + abs(q - 2.5) * s * 0.12, s * (0.9 - abs(q - 2.5) * 0.18), '#a9bbe6', s * (0.42 - abs(q - 2.5) * 0.07)); } c.globalAlpha = 1;
  const s = c.createLinearGradient(0, sea, 0, h); s.addColorStop(0, mix('#2f5486', '#b98a92', day * day)); s.addColorStop(0.25, '#234577'); s.addColorStop(1, '#0c1d3e'); c.fillStyle = s; c.fillRect(0, sea, w, h - sea);
  for (let i = 0; i < 90; i++) { const d = rnd(i + 2) ** 2, y = sea + 2 + d * (h - sea), off = sin(t * 0.9 + i * 2.1) * k * 0.25, wide = k * (0.3 + d * 1.9) * (0.5 + rnd(i)), onMoon = i % 3 === 0, x = onMoon ? mx + (rnd(i + 5) - 0.5) * k * (1.4 + d * 5) + off : rnd(i + 11) * w + off; c.globalAlpha = onMoon ? 0.62 : 0.16; box(c, x - wide / 2, y, wide, max(1, k * 0.05 * (1 + d * 1.6)), 2, onMoon ? '#fdf1cf' : '#a9c6f0'); } c.globalAlpha = 1;

  // the boat
  const q = 1 - (1 - nearer / 10) ** 1.35, farX = up ? w * 0.1 : w * 0.3, farY = sea + 3, inX = P.x - k * 7.4, inY = P.y + k * 2.05, bx = farX + (inX - farX) * q, by = farY + (inY - farY) * q ** 1.5, bk = k * (0.24 + 0.76 * q), rock = sin(t * 1.6) * 0.05;
  const boat = () => { c.save(); c.translate(bx, by + sin(t * 1.6) * bk * 0.06); const lg = c.createRadialGradient(0.9 * bk, -1.5 * bk, 0, 0.9 * bk, -1.5 * bk, bk * 2.8 + 12); lg.addColorStop(0, 'rgba(255,205,110,.85)'); lg.addColorStop(0.25, 'rgba(255,190,90,.3)'); lg.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = lg; c.fillRect(-bk * 4 - 12, -bk * 5 - 12, bk * 8 + 24, bk * 8 + 24); c.globalAlpha = 0.5; for (let i = 0; i < 5; i++) box(c, bk * (0.5 + sin(t * 2 + i) * 0.2), bk * (0.35 + i * 0.22), bk * 0.8, bk * 0.07, 1, '#ffd98a'); c.globalAlpha = 1; c.rotate(rock); c.scale(bk, bk); if (n < 10) nan(c, -0.25, 0.0, t, false); poly(c, [[-1.5, -0.45], [1.6, -0.45], [1.1, 0.25], [-1.1, 0.25]], '#b5443a'); box(c, -1.55, -0.52, 3.2, 0.16, 0.06, '#f3e6c8'); line(c, [[0.9, -0.5], [0.9, -1.25]], 0.07, '#6b4326'); box(c, 0.72, -1.7, 0.36, 0.46, 0.08, '#ffdf8a'); box(c, 0.68, -1.78, 0.44, 0.1, 0.04, '#6b4326'); c.restore(); };
  if (q < 0.7) boat();

  // the rock and the jetty
  c.save(); c.translate(P.x, P.y); c.scale(k, k); const rk = '#39425f', rl = '#4b567a';
  poly(c, [[-6.6, 3.1], [-5.6, 0.9], [-4.7, 0.15], [4.6, 0], [5.6, 0.8], [6.3, 2], [7.2, 3.1], [8.6, 18], [-8.4, 18]], rk); poly(c, [[-4.7, 0.15], [4.6, 0], [5.2, 0.5], [2.2, 0.9], [-1, 0.6], [-5.3, 0.8]], rl); poly(c, [[-5.6, 0.9], [-4.4, 1.2], [-4.8, 2.6], [-6.6, 3.1]], rl); poly(c, [[4.6, 1.1], [5.8, 1.5], [5.2, 2.9], [3.9, 2.4]], rl); for (let i = 0; i < 9; i++) line(c, [[-6 + i * 1.45, 2.6 + rnd(i) * 1.6], [-5.4 + i * 1.45, 2.3 + rnd(i) * 1.6]], 0.09, rl);
  c.globalAlpha = 0.8; for (let i = 0; i < 14; i++) box(c, -7.4 + i * 1.06, 3.0 + sin(t * 1.4 + i) * 0.06 + (h - P.y) / k * 0, 0.8, 0.09, 0.04, '#a9c6f0'); c.globalAlpha = 1;
  for (const x of [-8.4, -7.2, -6]) line(c, [[x, 1.5], [x, 3.3]], 0.2, '#4a3428'); box(c, -8.8, 1.35, 4, 0.24, 0.05, '#8a6244'); for (let i = 0; i < 5; i++) poly(c, [[-4.9 + i * 0.55, 1.35 - i * 0.28], [-4.3 + i * 0.55, 1.35 - i * 0.28], [-4.3 + i * 0.55, 1.6 - i * 0.28], [-4.9 + i * 0.55, 1.6 - i * 0.28]], '#6d7899');

  // the house: a storey at a time, none of them quite straight
  const warm = (a, b) => mix(a, b, 0.12 + day * 0.5), wall = warm('#5a6796', '#c9a58a'), dark = shadeOf(wall, -0.18);
  const storey = (y0, y1, x0, x1, lean, f) => { poly(c, [[x0 + lean, y1], [x1 + lean, y1], [x1, y0], [x0, y0]], f); for (let i = 1; i < (y0 - y1) / 0.42; i++) line(c, [[x0 + lean * (i * 0.42) / (y0 - y1), y0 - i * 0.42], [x1 + lean * (i * 0.42) / (y0 - y1), y0 - i * 0.42]], 0.025, dark); poly(c, [[x1 + lean - 0.55, y1], [x1 + lean, y1], [x1, y0], [x1 - 0.55, y0]], 'rgba(14,20,50,.28)'); };
  storey(0.2, -3.4, -4, 4, 0.1, wall); storey(-3.4, -6.7, -4.2, 4.1, -0.12, warm('#64719f', '#d3b094')); storey(-6.7, -9.9, -3.9, 3.7, 0.1, wall);
  box(c, -4.35, -3.55, 8.6, 0.3, 0.05, '#2c3457'); box(c, -4.35, -6.85, 8.4, 0.3, 0.05, '#2c3457');
  poly(c, [[-4.7, -9.7], [4.6, -9.7], [1.6, -13.4], [-1.6, -13.4]], '#2b3154'); for (let i = 0; i < 7; i++) line(c, [[-4.5 + i * 0.44, -9.95 - i * 0.53], [4.4 - i * 0.42, -9.95 - i * 0.53]], 0.06, '#3c4470'); poly(c, [[-1.5, -9.9], [1.4, -9.9], [1.4, -11.5], [-0.05, -12.7], [-1.5, -11.5]], warm('#64719f', '#d3b094')); line(c, [[-1.7, -11.3], [-0.05, -12.75], [1.6, -11.3]], 0.2, '#3c4470');
  box(c, 2.5, -13.2, 0.9, 2.4, 0.05, '#5d4460'); box(c, 2.38, -13.35, 1.14, 0.28, 0.05, '#7a5a78'); for (let i = 0; i < 4; i++) { const p = (t * 0.16 + i / 4) % 1; c.globalAlpha = (1 - p) * 0.3 * (lit[1] ? 1 : 0.25); disc(c, 2.95 + sin(p * 5 + i) * 0.3 + p * 1.2, -13.6 - p * 2.8, 0.25 + p * 0.55, '#c9d4f0'); } c.globalAlpha = 1;
  box(c, -1.55, -13.65, 3, 0.35, 0.06, '#3c4470'); poly(c, [[-1.7, -15.3], [1.6, -15.3], [-0.05, -16.9]], '#2b3154'); line(c, [[-0.05, -16.8], [-0.05, -17.7]], 0.08, '#c9a24a'); poly(c, [[-0.05, -17.55], [0.75 * cos(t * 0.5), -17.35], [-0.05, -17.15]], '#c9a24a');
  box(c, -0.55, -2.35, 1.1, 2.5, [0.5, 0.5, 0, 0], '#7d3b33'); disc(c, 0.3, -1.1, 0.08, '#e8c06c'); disc(c, 0, -1.8, 0.2, lit[1] ? '#ffd98a' : '#33406e');
  for (let i = 0; i < 22; i++) { const x = 3.5 + sin(i * 0.8) * 0.35, y = 0 - i * 0.36; disc(c, x, y, 0.26, i % 2 ? '#2f5560' : '#38646a', 0.2, i); }

  // the windows
  if ((glowAt[9] ?? 0) > 0.05) for (const q of [0, PI]) { c.save(); c.translate(-0.05, -14.35); c.rotate(-0.35 + sin(t * 0.25) * 0.5 + q); const g2 = c.createLinearGradient(0, 0, 24, 0); g2.addColorStop(0, `rgba(255,232,160,${0.5 * glowAt[9]})`); g2.addColorStop(1, 'rgba(255,232,160,0)'); c.fillStyle = g2; c.beginPath(); c.moveTo(0, 0); c.lineTo(24, -3); c.lineTo(24, 3); c.closePath(); c.fill(); c.restore(); }
  WINDOWS.forEach(([x, y, ww, hh, kind], i) => {
    const on = lit[i]; glowAt[i] = (glowAt[i] ?? (on && i !== news ? 1 : 0)); glowAt[i] += ((on ? 1 : 0) - glowAt[i]) * (1 - 2 ** (-dt / 0.35)); const a = glowAt[i], X = x - ww / 2, Y = y - hh / 2, r = kind === 'round' ? ww / 2 : kind === 'arch' ? [ww / 2, ww / 2, 0.04, 0.04] : kind === 'low' ? [0.4, 0.4, 0.04, 0.04] : 0.05, rec = (app.rooms ?? {})[LEVELS[i].id] ?? {};
    if (a > 0.02) { const R = i === 9 ? 9 : 2.6, q2 = c.createRadialGradient(x, y, 0.2, x, y, R); q2.addColorStop(0, `rgba(255,200,100,${0.62 * a})`); q2.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = q2; c.fillRect(x - R, y - R, R * 2, R * 2); }
    box(c, X - 0.13, Y - 0.13, ww + 0.26, hh + 0.26, Array.isArray(r) ? r.map((v) => v + 0.1) : r + 0.1, warm('#8794c4', '#f0e0c4')); c.save(); c.beginPath(); c.roundRect(X, Y, ww, hh, r); c.clip(); c.fillStyle = mix('#17213f', '#ffcf72', a); c.fillRect(X, Y, ww, hh); if (a > 0.1) { c.globalAlpha = a; disc(c, x, Y + hh * 0.2, hh * 0.45, '#fff0b8'); c.globalAlpha = 1; } else { poly(c, [[X, Y + hh], [X + ww * 0.35, Y], [X + ww * 0.6, Y], [X + ww * 0.25, Y + hh]], '#24335e'); }
    if (rec.few) for (let q2 = 0; q2 < 3; q2++) { const fx = X + ww * (0.25 + q2 * 0.25), fy = Y + hh * 0.56 + sin(t * 3 + q2 * 2 + i) * 0.05; disc(c, fx, fy, 0.1, '#eaff8a'); disc(c, fx, fy, 0.045, '#ffffff'); }
    c.restore(); if (kind !== 'low') { box(c, x - 0.035, Y, 0.07, hh, 0, warm('#8794c4', '#f0e0c4')); if (hh < 2.4) box(c, X, y - 0.03, ww, 0.07, 0, warm('#8794c4', '#f0e0c4')); else for (const v of [0.33, 0.62]) box(c, X, Y + hh * v, ww, 0.07, 0, warm('#8794c4', '#f0e0c4')); } if (rec.quick) star(c, X + ww + 0.12, Y - 0.05, 0.26, '#ffe08a');
    if (i !== 9 && kind !== 'low') box(c, X - 0.22, Y + hh + 0.08, ww + 0.44, 0.16, 0.04, warm('#8794c4', '#f0e0c4'));
  });
  if (n >= 10) nan(c, -5.6, 1.35, t, true);
  c.restore();
  if (q >= 0.7) boat();
}
const shadeOf = (h, k) => mix(h, k < 0 ? '#000000' : '#ffffff', abs(k)); void shade;
/** Nan: a yellow coat, white hair, and a lantern. */
function nan(c, x, y, t, home) { c.save(); c.translate(x, y); const wave = home ? sin(t * 6) * 0.35 : 0; if (home) { line(c, [[0.3, -1.05], [0.62, -1.35], [0.72 + wave * 0.4, -1.8]], 0.2, '#e8b43a'); disc(c, 0.72 + wave * 0.4, -1.88, 0.1, '#f0cfae'); line(c, [[-0.14, 0], [-0.14, -0.2]], 0.2, '#3a4a6a'); line(c, [[0.14, 0], [0.14, -0.2]], 0.2, '#3a4a6a'); } poly(c, [[-0.42, -0.12], [0.42, -0.12], [0.26, -1.2], [-0.26, -1.2]], '#f0be3c'); line(c, [[0, -0.2], [0, -1.1]], 0.04, '#c08f24'); disc(c, 0, -1.4, 0.26, '#f0cfae', 0.28); disc(c, 0, -1.56, 0.29, '#f4f1ea', 0.18); disc(c, 0.02, -1.79, 0.13, '#f4f1ea'); disc(c, 0.1, -1.4, 0.03, '#2a1e1e'); disc(c, -0.08, -1.4, 0.03, '#2a1e1e'); c.lineWidth = 0.03; c.strokeStyle = '#a0563a'; c.beginPath(); c.arc(0.01, -1.32, 0.08, 0.2, PI - 0.2); c.stroke(); c.restore(); }
