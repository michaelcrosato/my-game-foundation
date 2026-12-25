// Who lives up here: the carp that spits you out, the snail that keeps your place, and the three toads who judge.
import { disc, lit, mix } from './art.js';
const TAU = Math.PI * 2, INK = '#1c1238', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => k * k * (3 - 2 * k);
const inked = (c, path, body, edge, dx, dy, wide = 0.17) => { c.lineWidth = wide; c.strokeStyle = INK; c.lineJoin = 'round'; c.beginPath(); path(c); c.stroke(); lit(c, path, body, edge, dx, dy); };
const eye = (c, x, y, r, lx, ly, shut = 0) => { c.fillStyle = INK; disc(c, x, y, r + 0.05); c.fillStyle = '#fffef4'; disc(c, x, y, r); if (shut < 1) { c.fillStyle = '#141030'; disc(c, x + lx * r * 0.4, y + ly * r * 0.4, r * 0.55); c.fillStyle = '#ffffff'; disc(c, x + lx * r * 0.4 - r * 0.2, y + ly * r * 0.4 - r * 0.2, r * 0.18); } };
const shut = (c, x, y, r, col, k) => { c.save(); c.beginPath(); c.arc(x, y, r + 0.01, 0, TAU); c.clip(); c.fillStyle = col; c.fillRect(x - r - 0.1, y - r - 0.1, r * 2 + 0.2, (r * 2 + 0.1) * k); c.restore(); c.strokeStyle = INK; c.lineWidth = 0.05; c.beginPath(); c.moveTo(x - r, y - r + r * 2 * k); c.lineTo(x + r, y - r + r * 2 * k); c.stroke(); };

/** A fat old carp comes up under you, closes on you, thinks, and spits. t: seconds since you fell in. The water is at 0. */
export function carp(c, x, t, T) {
  const up = t < 0.12 ? smooth(t / 0.12) : t < 0.95 ? 1 : 1 - smooth(clamp((t - 0.95) / 0.35, 0, 1)); if (up <= 0) return;
  const full = t > 0.1 && t < 0.24, spat = t >= 0.24, jaw = t < 0.1 ? 1 : full ? 0 : clamp(1 - (t - 0.24) / 0.3, 0.12, 1), puffed = full ? 1 : 0, body = '#ff9a4a', wh = '#fff4e2';
  c.save(); c.translate(x, 2.35 - up * 2.75 + (spat ? Math.sin((t - 0.24) * 30) * 0.12 * Math.exp(-(t - 0.24) * 6) : 0)); c.scale(1 + puffed * 0.16, 1 - puffed * 0.05);
  inked(c, (q) => { q.moveTo(-1.25, 3); q.quadraticCurveTo(-1.55, 0.7, -0.95, -0.25); q.quadraticCurveTo(0, -0.7, 0.95, -0.25); q.quadraticCurveTo(1.55, 0.7, 1.25, 3); q.closePath(); }, body, '#ffd9a0', -0.08, 0.12);
  c.fillStyle = wh; disc(c, -0.55, 1.05, 0.55, 0.42, 0.3); disc(c, 0.75, 1.5, 0.4, 0.55, -0.2); c.fillStyle = '#e8483a'; disc(c, 0.25, 0.62, 0.42, 0.22, 0.1);
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); inked(c, (q) => { q.moveTo(1.12, 1); q.quadraticCurveTo(2, 0.7 + Math.sin(t * 22) * 0.2, 2.25, 1.35); q.quadraticCurveTo(1.7, 1.6, 1.15, 1.6); q.closePath(); }, body, '#ffd9a0', -0.05, 0.08, 0.13); c.restore(); }
  // the mouth is on top, since it looks up
  c.fillStyle = INK; disc(c, 0, -0.36, 0.86, 0.2 + jaw * 0.34); c.fillStyle = '#ffb27a'; disc(c, 0, -0.36, 0.78, 0.13 + jaw * 0.34); c.fillStyle = '#7a1040'; disc(c, 0, -0.38, 0.62, 0.03 + jaw * 0.28); if (spat) { c.strokeStyle = '#8a1450'; c.lineWidth = 0.34; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.1, -0.3); c.quadraticCurveTo(0.5, -0.2, 0.52, 0.16 + Math.sin(t * 34) * 0.05); c.stroke(); c.strokeStyle = '#ff7aa8'; c.lineWidth = 0.22; c.stroke(); }
  for (const s of [-1, 1]) { const X = s * 0.78, Y = 0.1; if (spat) { c.fillStyle = INK; disc(c, X, Y, 0.31); c.fillStyle = body; disc(c, X, Y, 0.27); c.strokeStyle = INK; c.lineWidth = 0.09; c.beginPath(); c.moveTo(X - s * 0.16, Y - 0.14); c.lineTo(X + s * 0.12, Y); c.lineTo(X - s * 0.16, Y + 0.14); c.stroke(); } else eye(c, X, Y, full ? 0.31 : 0.26, 0, full ? 0 : -1); }
  for (const s of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 0.08; c.beginPath(); c.moveTo(s * 0.7, -0.2); c.quadraticCurveTo(s * 1.4, -0.4, s * (1.5 + Math.sin(t * 16) * 0.1), 0.2); c.stroke(); } void T;
  c.restore();
}

/** The snail keeps your place. Before you come it's a round white shell; then it's up, with a flag. k: how long since, open: whether. */
export function snail(c, x, y, open, k, time, look) {
  const out = open ? 1 - k ** 3 * Math.max(0, Math.cos(k * 9)) : 0; c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round'; const s = 1.12 + (open ? Math.sin(k * 15) * k * 0.14 : Math.sin(time * 2.2 + x) * 0.02); c.scale(s, s);
  if (open) { const g = c.createRadialGradient(0, -0.7, 0.1, 0, -0.7, 2); g.addColorStop(0, 'rgba(255,250,210,0.5)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; disc(c, 0, -0.7, 2); }
  if (out > 0.05) {
    // a flag out of the top of the shell
    const f = Math.sin(time * 5 + x) * 0.07, h = 1.05 + out * 0.95; c.strokeStyle = INK; c.lineWidth = 0.15; c.beginPath(); c.moveTo(-0.28, -0.8); c.lineTo(-0.28, -h); c.stroke(); c.strokeStyle = '#fff6dc'; c.lineWidth = 0.06; c.stroke();
    inked(c, (q) => { q.moveTo(-0.28, -h - 0.02); q.quadraticCurveTo(-0.7, -h - 0.12 + f, -1.22 * out - 0.1, -h + 0.22 + f); q.quadraticCurveTo(-0.7, -h + 0.42 - f, -0.28, -h + 0.52); q.closePath(); }, '#ff4f93', '#ffc0da', 0, 0.07, 0.13);
    // foot, neck and two eyes on stalks
    c.strokeStyle = INK; c.lineWidth = 0.46; c.beginPath(); c.moveTo(-0.62, -0.15); c.lineTo(0.5, -0.15); c.quadraticCurveTo(0.8 * out, -0.2, 0.84 * out, -0.55 * out - 0.1); c.stroke(); c.strokeStyle = '#ffc890'; c.lineWidth = 0.3; c.stroke();
    for (const [a, b] of [[0.66, -1.22], [1.06, -1.12]]) { const X = a * out, Y = b * out + Math.sin(time * 3 + a * 9) * 0.03; c.strokeStyle = INK; c.lineWidth = 0.15; c.beginPath(); c.moveTo(0.82 * out, -0.55 * out); c.lineTo(X, Y); c.stroke(); c.strokeStyle = '#ffc890'; c.lineWidth = 0.07; c.stroke(); const n = Math.hypot(look[0], look[1]) || 1; eye(c, X, Y, 0.15, look[0] / n, look[1] / n); }
    c.strokeStyle = INK; c.lineWidth = 0.05; c.beginPath(); c.arc(0.88, -0.5, 0.1, 0.2, Math.PI - 0.5); c.stroke();
  }
  // the shell: round and white, and not the moon either
  inked(c, (q) => { q.ellipse(-0.12, -0.56, 0.6, 0.58, 0, 0, TAU); }, '#efe6dc', '#ffffff', -0.06, 0.09, 0.16); c.strokeStyle = '#a78fb0'; c.lineWidth = 0.075; c.beginPath(); for (let i = 0; i < 34; i++) { const a = i * 0.36, r = 0.46 * (1 - i / 36); c[i ? 'lineTo' : 'moveTo'](-0.12 + Math.cos(a) * r, -0.56 + Math.sin(a) * r); } c.stroke(); c.fillStyle = 'rgba(255,255,255,0.9)'; disc(c, -0.36, -0.82, 0.13, 0.06, -0.7);
  c.restore();
}

/** Three old toads on one stone. marks: what they hold up, or null while they wait. k: 0 to 1, how far the cards are up. */
export function jury(c, x, y, marks, k, time, look, T) {
  const cols = [['#8a6a4e', '#d8b888'], ['#a05a50', '#f0a890'], ['#6a6a86', '#b8b8dc']], n = Math.hypot(look[0], look[1]) || 1; c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round';
  cols.forEach(([col, edge], i) => {
    const X = (i - 1) * 1.1, big = [0.82, 0.98, 0.86][i], up = marks ? clamp(k * 1.7 - i * 0.24, 0, 1) : 0, pop = up > 0 && up < 1 ? Math.sin(up * Math.PI) * 0.16 : 0, breathe = Math.sin(time * 1.6 + i * 2) * 0.02; c.save(); c.translate(X, 0); c.scale(big * (1 - pop * 0.5 + breathe), big * (1 + pop - breathe));
    inked(c, (q) => { q.moveTo(-0.6, 0); q.quadraticCurveTo(-0.72, -0.66, -0.36, -0.84); q.quadraticCurveTo(0, -0.95, 0.36, -0.84); q.quadraticCurveTo(0.72, -0.66, 0.6, 0); q.quadraticCurveTo(0, 0.1, -0.6, 0); q.closePath(); }, col, edge, -0.04, 0.08, 0.15);
    c.fillStyle = mix(edge, '#fff6e0', 0.35); disc(c, 0, -0.18, 0.4, 0.24); c.fillStyle = mix(col, INK, 0.3); for (const [a, b] of [[-0.42, -0.42], [0.44, -0.36], [0.34, -0.58]]) disc(c, a, b, 0.055);
    const good = marks && marks[i] >= 8 && up > 0.6, bad = marks && marks[i] <= 3 && up > 0.6; for (const s of [-1, 1]) { eye(c, s * 0.27, -0.86, 0.17, look[0] / n, look[1] / n); if (!good) shut(c, s * 0.27, -0.86, 0.17, col, (time * 0.31 + i * 0.37) % 1 > 0.96 ? 1 : 0.42); }
    c.strokeStyle = INK; c.lineWidth = 0.06; c.beginPath(); if (good) { c.moveTo(-0.3, -0.56); c.quadraticCurveTo(0, -0.34, 0.3, -0.56); } else if (bad) { c.moveTo(-0.3, -0.46); c.quadraticCurveTo(0, -0.62, 0.3, -0.46); } else { c.moveTo(-0.32, -0.53); c.lineTo(0.32, -0.53); } c.stroke();
    if (up > 0) { const h = -0.95 - smooth(up) * 0.95; c.strokeStyle = INK; c.lineWidth = 0.16; c.beginPath(); c.moveTo(0.1, -0.35); c.lineTo(0.05, h); c.stroke(); c.save(); c.translate(0.05, h); c.rotate([-0.12, 0.05, 0.13][i] + pop); inked(c, (q) => { q.rect(-0.46, -0.48, 0.92, 0.84); }, '#fffaf0', '#ffffff', 0, 0.05, 0.14); c.fillStyle = marks[i] >= 8 ? '#d81f6a' : INK; c.font = T.font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(marks[i]), 0, -0.04); c.restore(); }
    c.restore();
  });
  c.restore();
}
