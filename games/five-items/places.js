// The departments as pictures: their colours, their hour, their floors. A floor is painted once and kept.
import { ell, poly, rect, star, prism, shade, lift, icon } from './paint.js';

/** f floor, two tones · mark the big word on it · wall, top, dark · shelf top, front, dark · sun which way shadows fall and how long · sh their colour · ink words on the floor */
export const LOOK = {
  door:   { f: ['#f1ede2', '#e7e1d1'], mark: '#e0d9c6', wall: '#1d5a4c', top: '#2c7564', dark: '#123b34', shelf: ['#3c8f7a', '#1d5a4c', '#123b34'], sun: [0.62, 0.3], sh: '#33406b', sa: 0.3, ink: '#17304a' },
  fruit:  { f: ['#e9f3e1', '#dfedd5'], mark: '#d5e7ca', wall: '#2f6b3c', top: '#43894f', dark: '#1d4a29', shelf: ['#d9a566', '#a86c36', '#7d4c22'], sun: [0.5, 0.32], sh: '#1e4a4a', sa: 0.3, ink: '#1d4a29' },
  bakery: { f: ['#f8e4cc', '#f4dabd'], mark: '#eed0ae', wall: '#7a3a22', top: '#97502f', dark: '#54240f', shelf: ['#f0d9b0', '#8f4d2a', '#66331a'], sun: [-0.45, 0.35], sh: '#6b2430', sa: 0.32, ink: '#54240f' },
  tins:   { f: ['#fbf2d3', '#f7eabf'], mark: '#f0e0ad', wall: '#1f4f8a', top: '#2f69ad', dark: '#143660', shelf: ['#5b9bd8', '#2b63a3', '#1a4376'], sun: [0.4, 0.4], sh: '#5a4312', sa: 0.3, ink: '#143660' },
  frozen: { f: ['#e2f2fa', '#d6ebf6'], mark: '#c9e3f1', wall: '#2a5f8f', top: '#3f7db3', dark: '#1a4168', shelf: ['#ffffff', '#8fc0de', '#5f97bd'], sun: [0.25, 0.22], sh: '#2f5f95', sa: 0.28, ink: '#1a4168' },
  fish:   { f: ['#2a7a83', '#27757e'], mark: '#246e77', wall: '#0f4650', top: '#1a5f6b', dark: '#08303a', shelf: ['#e9f4f4', '#9fc4c6', '#6f9da1'], sun: [0.45, 0.3], sh: '#04262e', sa: 0.42, ink: '#e6f6f4', night: true },
  toys:   { f: ['#e5dbf6', '#dbcff1'], mark: '#d1c2ec', wall: '#4b2f8c', top: '#6345ac', dark: '#321d63', shelf: ['#ffe08a', '#e79a2c', '#b66f14'], sun: [-0.4, 0.4], sh: '#371f6e', sa: 0.32, ink: '#321d63' },
  garden: { f: ['#d3e2ad', '#cadb9f'], mark: '#c0d392', wall: '#7b4a2a', top: '#996139', dark: '#55301a', shelf: ['#4f9a4a', '#2f7238', '#1d5029'], sun: [-0.85, 0.3], sh: '#3b2a52', sa: 0.36, ink: '#2b3a12' },
  tills:  { f: ['#3a4560', '#353f59'], mark: '#2e374f', wall: '#1a2136', top: '#2a3352', dark: '#10152a', shelf: ['#56617f', '#2b3350', '#1b2138'], sun: [0.18, 0.3], sh: '#0a0e1f', sa: 0.45, ink: '#eef2f6', night: true },
};
const dice = (seed) => { let s = seed * 9301 + 49297; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };

/** One floor, in units of a metre, with 0,0 at the top left of the room. */
export function floor(c, dept, name, font, room, nr, W = 9, H = 15) {      // 15 by 9 when the shop runs across
  const wide = W > H;
  const L = LOOK[dept], [a, b] = L.f, r = dice(nr + 7);
  rect(c, -0.1, -0.4, W + 0.2, H + 0.8, a);
  if (dept === 'door') { for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, s = 0.03 + r() * 0.07; c.save(); c.translate(x, y); c.rotate(r() * 6); poly(c, [[-s, 0], [0, -s * 0.8], [s, 0.2 * s], [s * 0.2, s]], ['#d9d0ba', '#c9d3c8', '#e6c9b4', '#fbf8ef'][i % 4]); c.restore(); } }
  else if (dept === 'frozen') { c.fillStyle = b; for (let i = -16; i < 12; i += 2.2) { c.beginPath(); c.moveTo(i, H + 0.4); c.lineTo(i + 9, -0.4); c.lineTo(i + 9.8, -0.4); c.lineTo(i + 0.8, H + 0.4); c.fill(); } c.strokeStyle = '#eaf7fd'; c.lineWidth = 0.045; for (let i = 0; i < 16; i++) { const x = r() * W, y = r() * H, l = 0.6 + r() * 1.6, g = r() * 0.6 - 0.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + g, x + l, y + g * 2.4); c.stroke(); } }
  else if (dept === 'garden') { c.fillStyle = b; for (let i = 0; i < 300; i++) { const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.05, y - 0.16); c.lineTo(x + 0.1, y); c.fill(); } for (let y = 0; y < H + 0.5; y += 1.5) for (let x = 0; x < W; x += 1.5) { const g = 0.62; const px = x + 0.75 + (r() - 0.5) * 0.12, py = y + 0.75 + (r() - 0.5) * 0.12; if ((Math.round(x / 1.5) + Math.round(y / 1.5)) % 2) { rect(c, px - g, py - g + 0.05, g * 2, g * 2, '#b9cc92'); rect(c, px - g, py - g, g * 2, g * 2, '#ebe5d1'); rect(c, px - g, py + g * 0.2, g * 2, g * 0.8, '#e5dec6'); } } }
  else if (dept === 'fish') { const g = 0.75; for (let y = 0, j = 0; y < H + 0.4; y += g, j++) for (let x = 0, i = 0; x < W; x += g, i++) rect(c, x + 0.02, y + 0.02, g - 0.04, g - 0.04, (i * 7 + j * 5) % 11 === 0 ? '#2f838c' : (i + j) % 2 ? b : a); }
  else if (dept === 'toys') { for (const [x, y, s, col] of [[1.6, 2.4, 1.5, '#ede5fa'], [7.4, 5.6, 1.9, '#d8caf0'], [2.2, 9.4, 2.1, '#d8caf0'], [7, 12.6, 1.6, '#ede5fa']]) ell(c, x, y, s, s, col); for (let i = 0; i < 26; i++) star(c, r() * W, r() * H, 0.12, 5, '#f1eafc', r() * 6, 0.45); }
  else { const g = dept === 'tins' ? 1.5 : 1; c.fillStyle = b; for (let y = 0, j = 0; y < H + 0.4; y += g, j++) for (let x = 0, i = 0; x < W; x += g, i++) if ((i + j) % 2) c.fillRect(x, y, g, g); }
  // the department's name, as wide as the room, a shade off the floor
  if (dept !== 'door') { const word = name.toUpperCase(); let s = 8; c.font = `900 ${s}px ${font}`; s *= 8.2 / c.measureText(word).width; s = Math.min(s, wide ? 6.4 : 7.2); c.font = `900 ${s}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = L.mark; c.fillText(word, W / 2, H / 2 + 0.5 + s * 0.35); }
  if (dept === 'tills') { for (const x of wide ? [2, 7.5, 13] : [1.5, 4.5, 7.5]) { const g = c.createRadialGradient(x, 4, 0.3, x, 4, 3); g.addColorStop(0, 'rgba(255,224,150,.34)'); g.addColorStop(1, 'rgba(255,224,150,0)'); c.fillStyle = g; c.fillRect(x - 3, 1, 6, 6); } }
  if (dept === 'door') {                                     // the sun through the glass, and the mat
    c.save(); c.globalAlpha = 0.75; for (const x of [-1.2, 1.7, 4.6]) poly(c, [[x + 1.2, H + 0.3], [x + 3.7, H + 0.3], [x + 8.2, 0], [x + 5.7, 0]], '#fff9e6'); c.restore();
    if (wide) { rect(c, 0.95, 4.1, 3.2, 3.1, '#2b3f63'); rect(c, 1.07, 4.22, 2.96, 2.86, '#35507c'); c.fillStyle = '#dfe8f5'; c.font = `900 0.62px ${font}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('MIND THE WHEEL', 2.55, 6.92, 2.7); return; }
    rect(c, 2.6, 11.3, 3.8, 1.95, '#2b3f63'); rect(c, 2.72, 11.42, 3.56, 1.71, '#35507c'); c.fillStyle = '#dfe8f5'; c.font = `900 0.95px ${font}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('MIND THE WHEEL', W / 2, 12.61, 3.3);
  }
}

/** A shelf, a hedge, a freezer: the same block, dressed for its department. */
export function shelf(c, s, dept, u, t) {
  const L = LOOK[dept], [top, front, dark] = L.shelf, w = s.x1 - s.x0, d = s.y1 - s.y0, h = s.h, up = h * lift * u, x = s.x0 * u, y = s.y0 * u, n = Math.max(1, Math.round(w / 0.45)), m = Math.max(1, Math.round(d / 0.45));
  rect(c, x, y + d * u - up, w * u, up, front); rect(c, x, y + d * u - up * 0.16, w * u, up * 0.16, dark); rect(c, x + w * u - 0.07 * u, y + d * u - up, 0.07 * u, up, dark);
  rect(c, x, y - up, w * u, d * u, top);
  c.save(); c.translate(x, y - up);
  const each = (f) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) f(((i + 0.5) / n) * w * u, ((j + 0.5) / m) * d * u, i, j); };
  const q = 0.17 * u;
  if (dept === 'garden') { each((a, b, i, j) => ell(c, a, b, q * 1.55, q * 1.5, (i + j) % 2 ? '#5caa53' : '#458c42')); each((a, b, i, j) => { if ((i * 3 + j) % 4 === 0) ell(c, a, b - q * 0.3, q * 0.35, q * 0.35, '#f7d7e2'); }); }
  else if (dept === 'frozen') { rect(c, 0.09 * u, 0.09 * u, w * u - 0.18 * u, d * u - 0.18 * u, '#4d8fbd'); each((a, b, i, j) => rect(c, a - q * 0.9, b - q * 0.8, q * 1.8, q * 1.6, ['#f7b6c6', '#fff4d6', '#8fd3c8'][(i + j) % 3])); c.save(); c.globalAlpha *= 0.4; poly(c, [[0.1 * u, d * u * 0.9], [w * u * 0.5, 0.1 * u], [w * u * 0.7, 0.1 * u], [0.1 * u + w * u * 0.2, d * u * 0.9]], '#ffffff'); c.restore(); }
  else if (dept === 'fish') { each((a, b, i, j) => { ell(c, a, b, q * 1.2, q * 1.2, (i + j) % 2 ? '#cfe6ea' : '#ffffff'); }); each((a, b, i, j) => { if ((i + j) % 2 === 0) { c.save(); c.translate(a, b); c.rotate(0.5); ell(c, 0, 0, q * 1.3, q * 0.5, '#f08a6b'); poly(c, [[-q * 1.1, 0], [-q * 1.8, -q * 0.6], [-q * 1.8, q * 0.6]], '#c95f43'); c.restore(); } }); }
  else if (dept === 'toys') each((a, b, i, j) => (((i + j) % 3 === 0 ? (() => star(c, a, b, q * 1.15, 5, '#e23d2e', 0.3, 0.45)) : (i + j) % 3 === 1 ? (() => ell(c, a, b, q, q, '#2766c9')) : (() => rect(c, a - q * 0.8, b - q * 0.8, q * 1.6, q * 1.6, '#24a05a')))()));
  else if (dept === 'tills') { rect(c, 0.1 * u, 0.05 * u, w * u - 0.2 * u, d * u - 0.1 * u, '#0f1428'); for (let k = 0; k < d * 2.2; k++) { const b = ((k / 2.2 + (t * 0.35) % (1 / 2.2)) * u); if (b < d * u - 0.1 * u) rect(c, 0.1 * u, b, w * u - 0.2 * u, 0.05 * u, '#2a3352'); } }
  else if (dept === 'bakery') each((a, b, i, j) => { ell(c, a, b + q * 0.15, q * 1.15, q * 0.85, '#a85f22'); ell(c, a, b, q * 1.1, q * 0.78, (i + j) % 3 ? '#d9954a' : '#e9b76c'); rect(c, a - q * 0.5, b - q * 0.12, q, q * 0.2, '#f7dca6'); });
  else if (dept === 'tins') each((a, b, i, j) => { ell(c, a, b, q, q, ['#d8472b', '#f0a31c', '#2c8a57'][(i + j * 2) % 3]); ell(c, a, b, q * 0.72, q * 0.72, '#dfe5e8'); });
  else each((a, b, i, j) => { const col = ['#e23d2e', '#8fc756', '#f5c62f', '#8a4fa0'][(Math.floor(i / 2) + j) % 4]; ell(c, a, b, q * 1.1, q * 1.1, shade(col, -0.25)); ell(c, a - q * 0.15, b - q * 0.15, q * 0.9, q * 0.9, col); });
  c.restore();
}
