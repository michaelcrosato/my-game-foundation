// The parts of the note that don't change while a part of the evening lasts, cut once and kept: the ground, the city, the frame.
import { S, at } from './city.js';
import { engrave, rule, rosette, braid } from './graver.js';

export const INKS = [
  { name: 'Afternoon', paper: '#dfe3cf', ink: '#1d3b3a', red: '#c2391f', violet: '#6a3f78', iris: ['#86b08c', '#b9a24f', '#74a3b0'], plate: false },
  { name: 'Dusk', paper: '#e7d3cc', ink: '#33254c', red: '#bb2f1c', violet: '#7a2a63', iris: ['#c48a86', '#a98bb0', '#d09a55'], plate: false },
  { name: 'The storm', paper: '#141f20', ink: '#c6d6cf', red: '#ff6a42', violet: '#c39be6', iris: ['#3f6468', '#5b5c80', '#3d6a5c'], plate: true },
];
export function iris(c, L, P) { const g = c.createLinearGradient(L.x, L.y, L.x + L.m, L.y + L.m * 0.4); P.iris.forEach((k, i) => g.addColorStop(i / 2, k)); return g; }
const sheet = (w, h, dpr) => { const s = document.createElement('canvas'); s.width = Math.ceil(w * dpr); s.height = Math.ceil(h * dpr); const c = s.getContext('2d'); c.scale(dpr, dpr); return [s, c]; };

/** The city from straight above, lit from the top left, on clear glass. */
export function cityPlate(world, cell, dpr, P) {
  const [s, c] = sheet(cell * S, cell * S, dpr), fine = Math.min(5.4, Math.max(2.5, cell / 11)), dark = (v) => (P.plate ? Math.max(0.13, 1.1 - v * 1.4) : v), hair = Math.max(1, cell * 0.028);
  c.fillStyle = P.ink; c.strokeStyle = P.ink; c.lineJoin = 'round';
  // what the roofs throw on the streets: short for houses, long for domes
  for (const b of world.blocks) {
    const x = b.x * cell, y = b.y * cell, w = b.w * cell, h = b.h * cell, d = cell * 0.26, i = cell * 0.05;
    if (b.kind === 'dome') { const r = cell * 0.42, X = x + cell / 2, Y = y + cell / 2, q = cell * 0.52; const p = []; for (let k = 0; k <= 12; k++) { const a = -Math.PI / 4 + Math.PI * (k / 12); p.push([X + q + Math.cos(a) * r, Y + q + Math.sin(a) * r]); } for (let k = 0; k <= 12; k++) { const a = Math.PI * 0.75 + Math.PI * (k / 12); p.push([X + Math.cos(a) * r, Y + Math.sin(a) * r]); } P.plate ? void 0 : rule(c, p, 0.9, fine * 0.8, fine * 0.48); if (P.plate) { c.fillStyle = '#070d0e'; c.beginPath(); p.forEach((z, k) => c[k ? 'lineTo' : 'moveTo'](...z)); c.fill(); c.fillStyle = P.ink; } continue; }
    const p = [[x + i, y + h - i], [x + w - i, y + h - i], [x + w - i, y + i], [x + w - i + d, y + i + d], [x + w - i + d, y + h - i + d], [x + i + d, y + h - i + d]];
    if (P.plate) { c.fillStyle = '#070d0e'; c.beginPath(); p.forEach((z, k) => c[k ? 'lineTo' : 'moveTo'](...z)); c.fill(); c.fillStyle = P.ink; } else rule(c, p, 0.9, fine * 0.8, fine * 0.5);
  }
  const face = (poly, angle, v, cross = 0) => { c.fillStyle = P.paper; c.beginPath(); poly.forEach((z, k) => c[k ? 'lineTo' : 'moveTo'](...z)); c.closePath(); c.fill(); c.fillStyle = P.ink; const t = dark(v); rule(c, poly, angle, fine, (u) => fine * Math.max(0.08, t * (0.72 + 0.5 * Math.abs(u - 0.5)))); if (cross && !P.plate) rule(c, poly, angle + 1.05, fine * 1.1, fine * cross); };
  for (const [n, b] of world.blocks.entries()) {
    const i = cell * 0.05, x = b.x * cell + i, y = b.y * cell + i, w = b.w * cell - i * 2, h = b.h * cell - i * 2;
    if (b.kind === 'dome') { dome(c, x + w / 2, y + h / 2, cell * 0.43, fine, P); continue; }
    if (b.kind === 'loft') {
      // the depot's saw-tooth roof, glass to the north, and the loft's landing board on it
      const teeth = 4, t = h / teeth;
      for (let k = 0; k < teeth; k++) { face([[x, y + k * t], [x + w, y + k * t], [x + w, y + k * t + t * 0.38], [x, y + k * t + t * 0.38]], Math.PI / 2, 0.16); face([[x, y + k * t + t * 0.38], [x + w, y + k * t + t * 0.38], [x + w, y + (k + 1) * t], [x, y + (k + 1) * t]], 0, 0.62); }
    } else {
      const q = Math.min(w, h) / 2, wide = w >= h, r1 = wide ? [x + q, y + q] : [x + q, y + q], r2 = wide ? [x + w - q, y + q] : [x + q, y + h - q], A = [x, y], B = [x + w, y], C = [x + w, y + h], D = [x, y + h];
      face([A, B, ...(wide ? [r2, r1] : [r1])], 0, 0.20); face([D, A, ...(wide ? [r1] : [r1, r2])], Math.PI / 2, 0.30);
      face([B, C, ...(wide ? [r2] : [r2, r1])], Math.PI / 2, 0.58, 0.16); face([C, D, ...(wide ? [r1, r2] : [r2])], 0, 0.70, 0.2);
      c.lineWidth = hair * 0.8; c.strokeStyle = P.ink; c.beginPath(); c.moveTo(...A); c.lineTo(...r1); c.lineTo(...(wide ? D : B)); c.moveTo(...(wide ? B : D)); c.lineTo(...r2); c.lineTo(...C); c.moveTo(...r1); c.lineTo(...r2); c.stroke();
      // a chimney or a skylight, never where a letter would lie
      const px = x + w - cell * 0.22, py = y + cell * (0.1 + 0.05 * (n % 3)), z = cell * 0.12;
      if (n % 3) { c.fillStyle = P.plate ? '#070d0e' : P.ink; c.beginPath(); c.moveTo(px + z, py); c.lineTo(px + z * 1.8, py + z * 0.8); c.lineTo(px + z * 1.8, py + z * 1.8); c.lineTo(px + z * 0.8, py + z * 1.8); c.lineTo(px, py + z); c.fill(); c.fillStyle = P.paper; c.fillRect(px, py, z, z); c.lineWidth = hair; c.strokeRect(px, py, z, z); }
    }
    c.lineWidth = hair * 1.5; c.strokeStyle = P.ink; c.strokeRect(x, y, w, h);
    // where one landing ends and the next begins
    c.lineWidth = hair; c.strokeStyle = P.ink; c.beginPath();
    for (let g = 1; g < b.w; g++) { const X = (b.x + g) * cell; c.moveTo(X, y); c.lineTo(X, y + cell * 0.09); c.moveTo(X, y + h); c.lineTo(X, y + h - cell * 0.09); }
    for (let g = 1; g < b.h; g++) { const Y = (b.y + g) * cell; c.moveTo(x, Y); c.lineTo(x + cell * 0.09, Y); c.moveTo(x + w, Y); c.lineTo(x + w - cell * 0.09, Y); }
    c.stroke();
  }
  // the loft: a ring of pigeonholes round the landing board
  const hx = (world.home.x + 0.5) * cell, hy = (world.home.y + 0.5) * cell;
  c.fillStyle = P.paper; c.strokeStyle = P.ink; c.lineWidth = hair * 1.4; c.beginPath(); c.arc(hx, hy, cell * 0.42, 0, 7); c.fill(); c.stroke(); c.lineWidth = hair * 0.8; c.beginPath(); c.arc(hx, hy, cell * 0.29, 0, 7); c.stroke();
  c.fillStyle = P.ink; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; c.beginPath(); c.arc(hx + Math.cos(a) * cell * 0.355, hy + Math.sin(a) * cell * 0.355, cell * 0.033, 0, 7); c.fill(); }
  return s;
}
function dome(c, x, y, r, fine, P) {
  c.fillStyle = P.paper; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = P.ink;
  const n = Math.max(5, Math.round(r / fine));
  for (let i = 1; i <= n; i++) {                            // rings that swell on the side away from the light
    const q = (i / n) * r * 0.97, up = [], down = [];
    for (let k = 0; k <= 40; k++) { const a = (k / 40) * Math.PI * 2, f = q / r, l = Math.max(0, (Math.cos(a) * -0.58 + Math.sin(a) * -0.62) * f + Math.sqrt(1 - f * f) * 0.62), t = (r / n) * 0.5 * Math.min(0.95, Math.max(0.08, P.plate ? l * 1.1 : 0.94 - l)); up.push([x + Math.cos(a) * (q + t), y + Math.sin(a) * (q + t)]); down.push([x + Math.cos(a) * (q - t), y + Math.sin(a) * (q - t)]); }
    c.beginPath(); up.forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](...p)); down.reverse().forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.fill();
  }
  c.strokeStyle = P.ink; c.lineWidth = Math.max(1, r * 0.07); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
  c.lineWidth = Math.max(0.7, r * 0.03); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
  c.fillStyle = P.paper; c.beginPath(); c.arc(x, y, r * 0.17, 0, 7); c.fill(); c.lineWidth = Math.max(1, r * 0.06); c.stroke(); c.fillStyle = P.ink; c.beginPath(); c.arc(x, y, r * 0.06, 0, 7); c.fill();
}
/** The paper with its security printing: fine waves in a rainbow of tints, thick with lathe work where the margin is. */
export function groundPlate(w, h, dpr, P, L) {
  const [s, c] = sheet(w, h, dpr);
  c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
  c.strokeStyle = iris(c, { x: 0, y: 0, m: Math.max(w, h) }, P);
  const small = Math.min(w, h) < 520, pitch = small ? 7 : Math.max(7, h / 82); c.lineWidth = small ? 0.7 : Math.max(0.8, h / 1000); c.globalAlpha = 0.75;
  for (let y = -40; y < h + 40; y += pitch) { c.beginPath(); for (let x = 0; x <= w + 8; x += 8) { const u = x / Math.min(w, h), v = y / Math.min(w, h), d = Math.sin(u * 5.2 + v * 3.1) * pitch * 1.7 + Math.sin(u * 13 - v * 7) * pitch * 0.55; c[x ? 'lineTo' : 'moveTo'](x, y + d); } c.stroke(); }
  c.globalAlpha = 1;
  if (L) { // the frame: a band of crossing waves with a lathe rose at each corner
    const f = L.f, m = L.m;
    c.fillStyle = P.paper; c.fillRect(L.x, L.y, m, m); c.strokeStyle = P.ink; c.fillStyle = P.ink;
    c.lineWidth = Math.max(1.2, f * 0.05); c.strokeRect(L.x, L.y, m, m); c.strokeRect(L.x + f, L.y + f, m - f * 2, m - f * 2);
    c.lineWidth = Math.max(0.7, f * 0.02); c.strokeRect(L.x + f * 0.1, L.y + f * 0.1, m - f * 0.2, m - f * 0.2);
    for (const [a, b] of [[0, 0], [m - f, 0], [m - f, m - f], [0, m - f]]) rosette(c, L.x + a + f / 2, L.y + b + f / 2, f * 0.4, { petals: 8, turns: 6, inner: 0.35, depth: 0.9, width: Math.max(0.6, f * 0.018) });
  }
  return s;
}
export { engrave, at, braid };
