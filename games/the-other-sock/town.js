// The town: ten hours of light, and everything that stands still, painted once for each yard. All in squares of the world.
import { LEVELS } from './levels.js';
const { sin, cos, PI, max, min, floor, abs } = Math;
export const INK = '#2c1f3d';

// sky top, sky bottom, three walls, sun that lies on them, shade that lies on them, stone lit, stone in shade, shutters, tiles, far away, leaves, white cloth, its shade, pink, its shade
const P = (sky, low, walls, sun, shade, stone, under, shutter, tile, far, leaf, cloth, fold, pink, blush, more = {}) => ({ sky, low, walls, sun, shade, stone, under, shutter, tile, far, leaf, cloth, fold, pink, blush, dark: 0, ...more });
export const LIGHTS = {
  dawn: P('#8ea9da', '#ffdcc4', ['#dcd2cf', '#cfd5d3', '#d9cfc2'], 'rgba(255,226,186,.55)', 'rgba(104,96,160,.24)', '#f4e6d3', '#8b7f97', '#7aa09d', '#b8928a', '#b4b4d4', '#7c9c7c', '#ffffff', '#c3c9e6', '#ff8796', '#d9566f', { sun0: [22, 5, '#fff3cf'] }),
  morning: P('#7fc3ea', '#fdf1d2', ['#ecdfbd', '#d9e2cf', '#e8d8c2'], 'rgba(255,244,204,.6)', 'rgba(96,110,170,.22)', '#fbf0da', '#94889a', '#4f9a90', '#c4917a', '#b7d0de', '#6fa364', '#ffffff', '#c6cfe6', '#ff8494', '#dd546c', { sun0: [6, 1, '#fffbe0'] }),
  day: P('#5fb3e4', '#e0f3f0', ['#d3e2e2', '#ecdfc0', '#cddde8'], 'rgba(255,250,224,.55)', 'rgba(70,104,160,.22)', '#fbf5e6', '#8590a6', '#3f86a0', '#c08a72', '#a9d0e2', '#5fa36a', '#ffffff', '#bfd0e8', '#ff7f92', '#da4f69'),
  noon: P('#459fdc', '#cbeaf3', ['#f0e0b4', '#ecd6a8', '#e9e2c8'], 'rgba(255,252,226,.7)', 'rgba(120,96,130,.24)', '#fffaea', '#a08f90', '#5b9468', '#cc8f6c', '#b5dbe8', '#5f9f4e', '#ffffff', '#ccd2e2', '#ff7d90', '#dc4d67'),
  late: P('#74b7dc', '#ffeabc', ['#ecd7a2', '#dcd8b2', '#e6ccA6'], 'rgba(255,232,166,.6)', 'rgba(108,84,140,.26)', '#fff2d6', '#98838e', '#3f8f86', '#c4886c', '#bdd2d2', '#74a05a', '#fffef8', '#cfcadc', '#ff8090', '#d94f68'),
  gold: P('#79aec8', '#ffd894', ['#e6c890', '#d2c6a2', '#dcbf96'], 'rgba(255,214,130,.6)', 'rgba(92,72,136,.3)', '#ffeac2', '#8c7684', '#4f8a92', '#bb7d62', '#c2bfae', '#7f9a56', '#fffaf0', '#cfc0d2', '#ff7f8c', '#d24a63'),
  sunset: P('#5f64ae', '#ffb884', ['#cdae9e', '#b9a5b2', '#c2a490'], 'rgba(255,176,112,.5)', 'rgba(70,52,124,.34)', '#ffdcb4', '#77627f', '#5a7f92', '#96666a', '#a184a8', '#768a5c', '#fff2e6', '#c0a8c8', '#ff7886', '#c4425f', { sun0: [21, 5, '#ffe9b0'] }),
  dusk: P('#2b3772', '#c792aa', ['#7f82ae', '#7079a6', '#8a82a8'], 'rgba(255,190,160,.18)', 'rgba(24,22,80,.34)', '#c9c4e2', '#4a4676', '#4d6f8e', '#645a8a', '#5d629c', '#56766e', '#eef0ff', '#9aa0d0', '#ff7a90', '#b8436c', { dark: 0.6 }),
  night: P('#0f1740', '#37457f', ['#434e88', '#3b467e', '#4d5289'], 'rgba(170,190,255,.14)', 'rgba(6,8,48,.4)', '#a5b0dc', '#2c3268', '#3b5684', '#4a4a80', '#2c3a72', '#3d6470', '#e6ecff', '#8390c8', '#ff7890', '#a83c6a', { dark: 1 }),
  first: P('#4a68b4', '#ffd2ae', ['#bcb0c8', '#a9acc8', '#c8b4b8'], 'rgba(255,206,160,.5)', 'rgba(60,56,130,.28)', '#ffe6cc', '#776f9a', '#6f93a4', '#9a7386', '#9c9ac8', '#74907a', '#ffffff', '#bcbfe2', '#ff8292', '#cf4f6c', { sun0: [9, 9.2, '#fff4d4'] }),
};
const hash = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } };
const rr = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } };
const X0 = -12, X1 = 40, Y0 = -12, Y1 = 26;

export function mix(a, b, k) { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; }

function sky(c, L) {
  const g = c.createLinearGradient(0, -3, 0, 13); g.addColorStop(0, L.sky); g.addColorStop(1, L.low); c.fillStyle = g; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  if (L.dark > 0.5) { for (let i = 0; i < 90; i++) { c.globalAlpha = 0.25 + hash(i) * 0.6; c.fillStyle = '#fff8dc'; const r = 0.03 + hash(i + 50) * 0.045; c.beginPath(); c.arc(X0 + hash(i + 7) * 52, -8 + hash(i + 19) * 17, r, 0, 7); c.fill(); } c.globalAlpha = 1; }
  if (L.sun0) { const [x, y, col] = L.sun0, h = c.createRadialGradient(x, y, 0, x, y, 9); h.addColorStop(0, col); h.addColorStop(0.12, col); h.addColorStop(0.14, `${col}88`); h.addColorStop(1, `${col}00`); c.fillStyle = h; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); }
  if (L.dark === 1) { c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(16.6, 1.4, 0.9, 0, 7); c.fill(); c.fillStyle = L.sky; c.beginPath(); c.arc(17, 1.15, 0.78, 0, 7); c.fill(); }
  else for (let i = 0; i < 6; i++) { const x = X0 + 4 + i * 9 + hash(i + 3) * 4, y = -4 + hash(i + 31) * 7; c.globalAlpha = L.dark ? 0.14 : 0.5; c.fillStyle = L.dark ? '#ffd0d0' : '#ffffff'; for (let j = 0; j < 5; j++) { c.beginPath(); c.ellipse(x + j * 0.9, y - sin(j * 0.8) * 0.35, 1.05, 0.34 + hash(i * 9 + j) * 0.3, 0, 0, 7); c.fill(); } } c.globalAlpha = 1;
}
/** Hills, sea and a crowd of little roofs, as they show between the houses. */
function far(c, L, base = 11.5) {
  c.fillStyle = mix(L.far, L.low, 0.5); c.beginPath(); c.moveTo(X0, Y1); for (let x = X0; x <= X1; x++) c.lineTo(x, base - 3.2 + sin(x * 0.21 + 1) * 1.1 + sin(x * 0.53) * 0.4); c.lineTo(X1, Y1); c.fill();
  c.fillStyle = mix(L.far, L.sky, 0.25); c.fillRect(X0, base - 1.4, X1 - X0, Y1); c.fillStyle = mix(L.low, '#ffffff', 0.4); c.globalAlpha = 0.5; for (let i = 0; i < 26; i++) c.fillRect(X0 + hash(i) * 52, base - 1.3 + hash(i + 40) * 1.1, 0.5 + hash(i + 9) * 1.3, 0.05); c.globalAlpha = 1;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 26; i++) { const s = row * 100 + i, x = X0 + i * 2.05 + hash(s) * 0.8, w = 1.6 + hash(s + 1) * 1.1, h = 1.1 + hash(s + 2) * 1.9, y = base + row * 1.1 - h, col = mix(mix(L.walls[s % 3], L.far, 0.62 - row * 0.16), L.low, 0.18); c.fillStyle = col; c.fillRect(x, y, w, Y1); poly(c, [[x - 0.12, y + 0.02], [x + w / 2, y - 0.5 - hash(s + 3) * 0.3], [x + w + 0.12, y + 0.02]], mix(L.tile, L.far, 0.55 - row * 0.14)); c.fillStyle = L.dark ? '#ffd98a' : mix(col, L.shutter, 0.4); for (let q = 0; q < 2; q++) if (hash(s + q + 5) > (L.dark ? 0.35 : 0.2)) c.fillRect(x + 0.3 + q * 0.7, y + 0.35, 0.22, 0.34); }
  // one bell tower that is always there, so that it stays one town
  const tx = 17.2, col = mix(L.walls[1], L.far, 0.5); c.fillStyle = col; c.fillRect(tx, base - 5.6, 1.3, 9); poly(c, [[tx - 0.15, base - 5.6], [tx + 0.65, base - 7.4], [tx + 1.45, base - 5.6]], mix(L.tile, L.far, 0.4)); c.fillStyle = L.dark ? '#ffd98a' : mix(col, INK, 0.35); rr(c, tx + 0.4, base - 5.2, 0.5, 0.9, 0.25, c.fillStyle);
}
/** The houses at the back: big, pale and quiet, with one large shadow over them. */
function houses(c, L, seed, list) {
  for (const [a, b, top, tone] of list) {
    const col = L.walls[tone % 3], g = c.createLinearGradient(0, top, 0, 15); g.addColorStop(0, mix(col, '#ffffff', L.dark ? 0.04 : 0.16)); g.addColorStop(1, mix(col, INK, 0.08)); c.fillStyle = g; c.fillRect(a, top, b - a, Y1);
    c.save(); c.beginPath(); c.rect(a, top, b - a, Y1); c.clip();
    for (let i = 0; i < 16; i++) { c.globalAlpha = 0.05 + hash(seed + i) * 0.05; c.fillStyle = hash(seed + i + 9) > 0.5 ? '#ffffff' : mix(col, INK, 0.4); c.beginPath(); c.ellipse(a + hash(seed + i * 3) * (b - a), top + hash(seed + i * 5) * 16, 0.6 + hash(i) * 2.2, 0.4 + hash(i + 2) * 1.2, hash(i + 4) * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
    // where the plaster came off
    const bx = a + 0.6 + hash(seed + a) * max(0.5, b - a - 3), by = 9.4 + hash(seed + b) * 3; c.globalAlpha = 0.34; for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) if (hash(seed + r * 5 + q) > 0.35) { c.fillStyle = mix(L.tile, col, 0.35 + hash(r * 7 + q) * 0.25); c.fillRect(bx + q * 0.52 + (r % 2) * 0.25, by + r * 0.24, 0.46, 0.18); } c.globalAlpha = 1;
    c.restore();
    c.fillStyle = mix(col, INK, 0.2); c.fillRect(b - 0.07, top, 0.07, Y1);
    // eaves
    c.fillStyle = 'rgba(30,20,70,.16)'; c.fillRect(a, top + 0.35, b - a, 0.5); tiles(c, L, a - 0.3, b + 0.3, top - 0.1, 0.42);
    // a door on the street
    const dx = a + (b - a) * (0.35 + hash(seed + a * 2) * 0.3) - 0.7; rr(c, dx - 0.18, 11.05, 1.76, 3.2, [0.9, 0.9, 0, 0], mix(L.stone, col, 0.55)); rr(c, dx, 11.25, 1.4, 3, [0.7, 0.7, 0, 0], mix(L.shutter, col, 0.45)); c.fillStyle = mix(L.shutter, INK, 0.2); c.globalAlpha = 0.35; c.fillRect(dx + 0.67, 11.3, 0.06, 3); c.globalAlpha = 1;
  }
  // sun and shadow
  const inside = () => { c.beginPath(); for (const [a, b, top] of list) c.rect(a, top, b - a, Y1); c.clip(); };
  c.save(); inside(); c.fillStyle = L.sun; c.fillRect(X0, Y0, 60, 60); poly(c, [[X0, 6.5], [1, 5], [1, 3.6], [2.4, 3.4], [2.4, 4.8], [9, 4], [15, 7.4], [15, 5.8], [16.2, 6.4], [16.2, 8.1], [23, 11.2], [X1, 14.6], [X1, Y1], [X0, Y1]], L.shade); c.restore();
}
function tiles(c, L, a, b, y, h) { c.fillStyle = L.tile; c.fillRect(a, y, b - a, h); for (let x = a; x < b - 0.01; x += 0.44) { c.fillStyle = mix(L.tile, '#ffe9d0', 0.12 + hash(x * 3 + y) * 0.16); c.beginPath(); c.ellipse(x + 0.22, y + h, 0.21, 0.17, 0, 0, PI); c.fill(); c.fillRect(x + 0.03, y, 0.38, h); c.fillStyle = 'rgba(40,16,60,.16)'; c.fillRect(x + 0.32, y, 0.09, h + 0.05); } }
function ivy(c, L, x, y, w, h, seed) { for (let i = 0; i < 150; i++) { const v = hash(seed + i * 2.3), u = 0.5 + (hash(seed + i) - 0.5) * (1.1 - v * 0.75) + sin(v * 9 + seed) * 0.13; c.fillStyle = mix(L.leaf, i % 3 ? INK : '#f4ffc0', 0.08 + hash(i) * 0.2); c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x + u * w, y + v * h, 0.2, 0.13, hash(i + 3) * 3, 0, 7); c.fill(); } c.globalAlpha = 1; }
function cobbles(c, L, x, y, w, seed) { for (let i = 0; i < w / 0.62; i++) for (let r = 0; r < 2; r++) { c.fillStyle = mix(L.stone, L.under, 0.24 + r * 0.24 + hash(seed + i * 3 + r) * 0.16); rr(c, x + i * 0.62 + (r % 2) * 0.3 + 0.03, y + 0.2 + r * 0.4, 0.55, 0.33, 0.12, c.fillStyle); } }

/** What you stand on is lit along its top, dark below, and throws a shadow on the wall: it can't be taken for the wall. */
function block(c, L, [x, y, w, h, kind], seed) {
  const left = x === 0, right = x + w >= 28, deep = y + h >= 16, a = left ? X0 : x, b = right ? X1 : x + w, d = deep ? Y1 : y + h, W2 = b - a, H2 = d - y;
  const body = (top, low) => { const g = c.createLinearGradient(0, y, 0, y + min(6, H2)); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(a, y, W2, H2); }, lip = (t = 0.16, col = L.stone) => { c.fillStyle = col; c.fillRect(a - (left ? 0 : 0.08), y, W2 + (left ? 0 : 0.08) + (right ? 0 : 0.08), t); };
  if (kind !== 'street') { c.fillStyle = 'rgba(34,20,74,.2)'; c.fillRect(a + 0.35, y + 0.4, W2, H2); }
  if (kind === 'street') { body(mix(L.under, L.stone, 0.25), mix(L.under, INK, 0.3)); for (let r = 0; r < 7; r++) for (let X = a - (r % 2) * 1.1; X < b; X += 2.2) { c.fillStyle = mix(L.stone, L.under, 0.72 + hash(X * 3 + r * 7) * 0.24); c.globalAlpha = 0.5 - r * 0.045; rr(c, max(a, X + 0.05), y + 1.2 + r * 1.02, min(2.08, b - X), 0.92, 0.14, c.fillStyle); } c.globalAlpha = 1; cobbles(c, L, a, y, W2, seed); lip(0.2); }
  else if (kind === 'crate') { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const X = x + i, Y = y + j, col = mix('#c99a63', L.under, 0.18 + L.dark * 0.4 + hash(X * 3 + Y) * 0.14); rr(c, X + 0.02, Y + 0.02, 0.96, 0.98, 0.05, mix(col, INK, 0.5)); for (let q = 0; q < 3; q++) { c.fillStyle = mix(col, '#fff0cc', q === 0 ? 0.28 : 0.06); c.fillRect(X + 0.06, Y + 0.05 + q * 0.31, 0.88, 0.27); } c.fillStyle = mix(col, INK, 0.16); c.fillRect(X + 0.1, Y + 0.05, 0.12, 0.89); c.fillRect(X + 0.78, Y + 0.05, 0.12, 0.89); } c.fillStyle = mix('#ffe2ac', L.stone, 0.4); c.fillRect(x, y, w, 0.1); }
  else if (kind === 'roof') { body(mix(L.walls[2], INK, 0.12), mix(L.walls[2], INK, 0.42)); const n = 3; for (let r = n - 1; r >= 0; r--) tiles(c, L, a - (left ? 0 : 0.2), b + (right ? 0 : 0.2), y + 0.1 + r * 0.34, 0.36); lip(0.14, mix(L.stone, L.tile, 0.2)); for (let i = 0; i < W2 / 3 - 0.5; i++) { const wx = a + 1.1 + i * 3; if (wx + 1.2 < b && y < 12) { rr(c, wx, y + 2.1, 1, 1.4, 0.08, L.dark || L.sky === '#5f64ae' ? '#ffcf80' : mix(L.shutter, INK, 0.2)); c.fillStyle = mix(L.shutter, INK, 0.25); c.fillRect(wx - 0.42, y + 2.1, 0.4, 1.4); c.fillRect(wx + 1.02, y + 2.1, 0.4, 1.4); } } }
  else if (kind === 'pier') { body(mix('#a98a6c', L.under, 0.35), mix('#5c4a5e', INK, 0.3)); for (let X = a; X < b; X += 0.9) { c.fillStyle = mix('#c7a27c', L.under, 0.24 + hash(X) * 0.18); c.fillRect(X + 0.03, y, 0.84, 0.42); c.fillStyle = 'rgba(30,18,60,.26)'; c.fillRect(X + 0.2, y + 0.5, 0.3, H2); } lip(0.12); }
  else if (kind === 'post') { body(mix('#b08e6e', L.under, 0.3), mix('#5c4a5e', INK, 0.3)); for (let i = 0; i < w * 2; i++) { c.fillStyle = 'rgba(30,18,60,.2)'; c.fillRect(x + i * 0.5 + 0.42, y + 0.3, 0.08, H2); } lip(0.26); c.strokeStyle = mix('#e8d3a4', L.under, 0.2); c.lineWidth = 0.14; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x, y + 0.9 + i * 0.2); c.lineTo(x + w, y + 1 + i * 0.2); c.stroke(); } }
  else if (kind === 'chimney') { body(mix(L.tile, L.walls[0], 0.25), mix(L.tile, INK, 0.4)); for (let r = 0; r < 12; r++) for (let q = 0; q < w * 2; q++) { c.fillStyle = `rgba(255,236,214,${0.06 + hash(r * 9 + q) * 0.12})`; c.fillRect(x + q * 0.5 + (r % 2) * 0.2 + 0.03, y + 0.45 + r * 0.26, 0.42, 0.2); } rr(c, x - 0.15, y, w + 0.3, 0.4, 0.08, L.stone); c.fillStyle = mix(L.under, INK, 0.4); rr(c, x + 0.35, y - 0.06, w - 0.7, 0.18, 0.09, c.fillStyle); }
  else if (kind === 'basin') { c.fillStyle = mix(L.stone, L.under, 0.3); c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.quadraticCurveTo(x + w - 0.1, y + 0.9, x + w - 1, y + 1); c.lineTo(x + 1, y + 1); c.quadraticCurveTo(x + 0.1, y + 0.9, x, y); c.fill(); for (let i = 1; i < w; i++) { c.fillStyle = 'rgba(34,20,74,.14)'; c.fillRect(x + i - 0.05, y + 0.2, 0.1, 0.75); } rr(c, x - 0.12, y, w + 0.24, 0.24, 0.1, L.stone); rr(c, x + 0.3, y - 0.02, w - 0.6, 0.16, 0.08, mix('#67c2dc', L.sky, 0.3)); }
  else { body(mix(L.walls[1], INK, 0.1), mix(L.walls[1], INK, 0.34)); for (let r = 0; r < 7; r++) { c.fillStyle = 'rgba(34,20,74,.12)'; if (!left) c.fillRect(a, y + 0.6 + r, r % 2 ? 0.5 : 0.8, 0.5); if (!right) c.fillRect(b - (r % 2 ? 0.5 : 0.8), y + 0.6 + r, r % 2 ? 0.5 : 0.8, 0.5); } c.fillStyle = 'rgba(34,20,74,.2)'; c.fillRect(a, y + 0.3, W2, 0.22); lip(0.34); }
}
function ledge(c, L, [x, y, w, kind], seed) {
  const left = x === 0 ? X0 : x, right = x + w >= 28 ? X1 : x + w, W2 = right - left;
  c.fillStyle = 'rgba(34,20,74,.22)'; rr(c, left + 0.35, y + 0.35, W2, 0.62, 0.1, c.fillStyle);
  if (kind === 'balcony') {
    c.strokeStyle = mix(L.under, INK, 0.35); c.globalAlpha = 0.42; c.lineWidth = 0.05; c.beginPath(); for (let X = left + 0.15; X < right; X += 0.38) { c.moveTo(X, y - 0.95); c.lineTo(X, y); } c.stroke(); c.lineWidth = 0.1; c.beginPath(); c.moveTo(left, y - 0.98); c.lineTo(right, y - 0.98); c.stroke(); c.globalAlpha = 1;
    for (const bx of [x + 0.3, x + w - 0.75]) { c.fillStyle = mix(L.stone, L.under, 0.6); c.beginPath(); c.moveTo(bx, y + 0.3); c.lineTo(bx + 0.45, y + 0.3); c.quadraticCurveTo(bx + 0.42, y + 0.75, bx + 0.1, y + 1); c.lineTo(bx, y + 1); c.fill(); }
    rr(c, left, y + 0.16, W2, 0.3, 0.06, mix(L.stone, L.under, 0.5));
  } else { rr(c, left + 0.12, y + 0.14, W2 - 0.24, 0.3, 0.06, mix(L.stone, L.under, 0.5)); for (let i = 0; i < 12; i++) { const X = x + 0.2 + hash(seed + i) * (w - 0.4), l = 0.4 + hash(seed + i * 3) * 0.7; c.strokeStyle = L.leaf; c.lineWidth = 0.05; c.beginPath(); c.moveTo(X, y + 0.4); c.quadraticCurveTo(X + 0.1, y + 0.4 + l / 2, X - 0.05, y + 0.4 + l); c.stroke(); for (let q = 0; q < 3; q++) { c.fillStyle = mix(L.leaf, '#f4ffc0', hash(i + q) * 0.3); c.beginPath(); c.ellipse(X + (q % 2 ? 0.1 : -0.08), y + 0.5 + (l * q) / 3, 0.13, 0.08, q, 0, 7); c.fill(); } c.fillStyle = i % 2 ? '#ffd257' : '#9a8be0'; c.globalAlpha = 1 - L.dark * 0.4; c.beginPath(); c.arc(X, y + 0.42 + l, 0.08, 0, 7); c.fill(); c.globalAlpha = 1; } }
  rr(c, left - 0.1, y, W2 + 0.2, 0.2, 0.07, L.stone);
}
function rail(c, L, x, y, w) { c.strokeStyle = mix(L.under, INK, 0.3); c.lineWidth = 0.08; c.beginPath(); c.moveTo(x - 0.15, y - 0.02); c.lineTo(x + w + 0.15, y - 0.02); c.stroke(); for (const X of [x - 0.15, x + w + 0.15]) { c.beginPath(); c.moveTo(X, y - 0.02); c.lineTo(X, y - 0.35); c.stroke(); } }

const plans = { six: [[-12, 7.6, -1.2, 0], [7.6, 16.4, 0.6, 1], [20.6, 40, -2.2, 2]], bread: [[-12, 6.6, -2, 2], [6.6, 14.8, 0.2, 0], [18.6, 40, -1, 1]], steam: [[-12, 6.4, -1, 1], [11.2, 19.2, -0.4, 0], [19.2, 40, -2, 2]], siesta: [[-12, 5, -2, 1], [5, 15.8, -0.8, 0], [19.4, 40, -1.6, 2]], fountain: [[-12, 7, -1, 0], [11.8, 21, -0.6, 2], [21, 40, -2, 1]], harbour: [[-12, 4, -2, 0], [21.2, 40, -1, 2]], roofs: [[-12, 5.4, -1, 1]], lamps: [[-12, 7.4, -1, 2], [11, 17, 0.4, 1], [21.4, 40, -1.4, 0]], bride: [[-12, 8.2, -1.4, 1], [11.4, 15.6, -0.6, 0], [20.4, 40, -2, 2]], wind: [[-12, 5.6, 1.2, 0], [12.2, 15.8, -0.6, 1], [21.6, 40, 0.6, 2]], title: [[-12, 5.2, -2, 0], [24.4, 40, -1, 2]] };
/** Everything that stands still in a yard, at `k` pixels a square. Answers { canvas, x, y, k }. */
export function paint(doc, id, k, box) {
  const L0 = LEVELS.find((l) => l.id === id) ?? { light: 'morning', blocks: [], ledges: [] }, L = LIGHTS[L0.light], cv = doc.createElement('canvas'), seed = id.length * 13 + id.charCodeAt(0);
  cv.width = Math.ceil(box.w * k); cv.height = Math.ceil(box.h * k); const c = cv.getContext('2d'); c.scale(k, k); c.translate(-box.x, -box.y);
  sky(c, L); far(c, L, id === 'wind' || id === 'title' ? 12.4 : id === 'harbour' ? 10.6 : id === 'roofs' ? 11 : 11.5);
  houses(c, L, seed, plans[id] ?? []); if (id !== 'harbour' && id !== 'wind' && plans[id].length) ivy(c, L, plans[id][0][1] - 1.7, 0.4, 1.8, 7, seed);
  if (plans[id].length > 1 && id !== 'harbour' && id !== 'title' && id !== 'wind') ivy(c, L, plans[id].at(-1)[0], 9.6, 1.6, 4.6, seed + 5);
  // haze between the back and what you play on
  const g = c.createLinearGradient(0, 0, 0, 15); g.addColorStop(0, `${L.low}00`); g.addColorStop(1, `${L.low}55`); c.fillStyle = g; c.fillRect(X0, Y0, 60, 60);
  for (const m of L0.more ?? []) rail(c, L, m[0], m[1], { gown: 1.5, towel: 1.2, vest: 1.15, shirt: 1.7, sheet: 2.7 }[m[2]] ?? 1.5);
  for (const [x, y] of L0.lamps ?? []) { c.strokeStyle = mix(L.under, INK, 0.5); c.lineWidth = 0.09; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 0.5); c.stroke(); poly(c, [[x - 0.22, y], [x + 0.22, y], [x + 0.32, y + 0.55], [x - 0.32, y + 0.55]], '#ffe6a0'); poly(c, [[x - 0.36, y + 0.02], [x, y - 0.3], [x + 0.36, y + 0.02]], mix(L.under, INK, 0.6)); }
  [...L0.blocks].sort((p, q) => (p[4] === 'street' ? -1 : 0) - (q[4] === 'street' ? -1 : 0)).forEach((b, i) => block(c, L, b, seed + i)); L0.ledges.forEach((l, i) => ledge(c, L, l, seed + i * 7));
  for (const [a, y, b] of L0.lines ?? []) for (const [X, s] of [[a, -1], [b, 1]]) { c.fillStyle = mix(L.under, INK, 0.45); c.beginPath(); c.arc(X, y, 0.13, 0, 7); c.fill(); void s; }
  void cos; void abs; return { canvas: cv, x: box.x, y: box.y, w: box.w, h: box.h, L };
}
