// Who and what moves: the washing, two socks, cats, doves, moths, and the neighbours at their windows. All in squares of the world.
import { INK, mix } from './town.js';
const { sin, cos, PI, max, min, abs } = Math;
const RED = '#e3262e', DEEP = '#a5142c', CREAM = '#fff4de';
const fill = (c, f) => { c.fillStyle = f; c.fill(); };

// ---- the washing ----
/** The outline of a piece that hangs from its upper edge, 0 to w and 0 to h. `v` moves its hem. */
function cut(c, kind, w, h, t) {
  const hem = (x, y) => y + sin(x * 2.6 + t * 2.4) * 0.05 * h / 1.6; c.beginPath();
  const wavy = (a, b, y, n = 8) => { for (let i = 0; i <= n; i++) { const x = a + (b - a) * (i / n); c.lineTo(x, hem(x, y)); } };
  if (kind === 'shirt') { c.moveTo(w * 0.2, 0); c.lineTo(w * 0.8, 0); c.lineTo(w * 0.79, h * 0.62); c.lineTo(w * 1.02, hem(w, h * 0.96)); c.lineTo(w * 0.84, hem(w * 0.84, h * 1.02)); c.lineTo(w * 0.7, h * 0.82); c.quadraticCurveTo(w * 0.6, h * 0.94, w / 2, h * 0.86); c.quadraticCurveTo(w * 0.4, h * 0.94, w * 0.3, h * 0.82); c.lineTo(w * 0.16, hem(w * 0.16, h * 1.02)); c.lineTo(-w * 0.02, hem(0, h * 0.96)); c.lineTo(w * 0.21, h * 0.62); }
  else if (kind === 'pants') { c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 1.02, h * 0.5); wavy(w, w * 0.6, h, 3); c.lineTo(w * 0.5, h * 0.42); wavy(w * 0.4, 0, h, 3); c.lineTo(-w * 0.02, h * 0.5); }
  else if (kind === 'drawers') { c.moveTo(w * 0.08, 0); c.lineTo(w * 0.92, 0); c.quadraticCurveTo(w * 1.12, h * 0.5, w * 0.98, h * 0.86); wavy(w * 0.98, w * 0.58, h, 4); c.quadraticCurveTo(w * 0.52, h * 0.6, w * 0.5, h * 0.52); c.quadraticCurveTo(w * 0.48, h * 0.6, w * 0.42, h); wavy(w * 0.42, w * 0.02, h, 4); c.quadraticCurveTo(-w * 0.12, h * 0.5, w * 0.08, 0); }
  else if (kind === 'dress' || kind === 'gown') { const s = kind === 'gown'; c.moveTo(w * 0.24, 0); c.lineTo(w * 0.38, 0); c.quadraticCurveTo(w * 0.5, h * 0.14, w * 0.62, 0); c.lineTo(w * 0.76, 0); if (s) { c.lineTo(w * 1.08, h * 0.46); c.lineTo(w * 0.94, h * 0.52); c.lineTo(w * 0.74, h * 0.24); } c.quadraticCurveTo(w * 0.66, h * 0.3, w * 0.72, h * 0.4); c.lineTo(w * (s ? 0.9 : 1.04), h * 0.92); wavy(w * (s ? 0.9 : 1.04), w * (s ? 0.1 : -0.04), h, 9); c.lineTo(w * 0.28, h * 0.4); c.quadraticCurveTo(w * 0.34, h * 0.3, w * 0.26, h * 0.24); if (s) { c.lineTo(w * 0.06, h * 0.52); c.lineTo(-w * 0.08, h * 0.46); } }
  else if (kind === 'bride') { c.moveTo(w * 0.36, 0); c.lineTo(w * 0.43, h * 0.03); c.quadraticCurveTo(w * 0.5, h * 0.09, w * 0.57, h * 0.03); c.lineTo(w * 0.64, 0); c.lineTo(w * 0.65, h * 0.16); c.quadraticCurveTo(w * 0.58, h * 0.26, w * 0.62, h * 0.32); c.quadraticCurveTo(w * 0.86, h * 0.44, w * 1.06, h * 0.93); wavy(w * 1.06, -w * 0.06, h, 14); c.quadraticCurveTo(w * 0.14, h * 0.44, w * 0.38, h * 0.32); c.quadraticCurveTo(w * 0.42, h * 0.26, w * 0.35, h * 0.16); }
  else if (kind === 'vest') { c.moveTo(w * 0.16, 0); c.lineTo(w * 0.32, 0); c.quadraticCurveTo(w * 0.5, h * 0.42, w * 0.68, 0); c.lineTo(w * 0.84, 0); c.quadraticCurveTo(w * 0.8, h * 0.34, w, h * 0.44); wavy(w, 0, h, 6); c.lineTo(0, h * 0.44); c.quadraticCurveTo(w * 0.2, h * 0.34, w * 0.16, 0); }
  else if (kind === 'apron') { c.moveTo(w * 0.28, 0); c.lineTo(w * 0.72, 0); c.quadraticCurveTo(w * 0.72, h * 0.3, w, h * 0.36); c.lineTo(w, h * 0.86); wavy(w, 0, h, 6); c.lineTo(0, h * 0.36); c.quadraticCurveTo(w * 0.28, h * 0.3, w * 0.28, 0); }
  else if (kind === 'nappy') { c.moveTo(0, 0); c.lineTo(w, 0); c.quadraticCurveTo(w * 0.8, h * 0.6, w * 0.56, hem(w / 2, h)); c.lineTo(w * 0.44, hem(w / 2, h)); c.quadraticCurveTo(w * 0.2, h * 0.6, 0, 0); }
  else if (kind === 'sail') { c.moveTo(0, 0); c.quadraticCurveTo(w * 1.5 + sin(t * 1.6) * 0.12, h * 0.56, w * 1.12, h); c.lineTo(0, h); }
  else { c.moveTo(0, 0); c.quadraticCurveTo(w / 2, 0.07, w, 0); c.lineTo(w + sin(t * 1.7 + 1) * 0.04, h * 0.5); wavy(w, 0, h, kind === 'cloth' ? 14 : 10); c.lineTo(sin(t * 1.7) * 0.04, h * 0.5); }
  c.closePath();
}
function folds(c, kind, w, h, L, pink, t) {
  const low = pink ? L.blush : L.fold, line = pink ? mix(L.blush, INK, 0.12) : mix(L.fold, INK, 0.12);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `${low}00`); g.addColorStop(1, `${low}aa`); c.fillStyle = g; c.fillRect(-w, 0, w * 3, h * 1.2);
  c.fillStyle = low; c.globalAlpha = 0.42; const n = kind === 'bride' ? 7 : max(2, Math.round(w * 1.5)); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * w + sin(t * 1.4 + i) * 0.04, s = kind === 'bride' ? (x - w / 2) * 0.9 : 0; c.beginPath(); c.moveTo(kind === 'bride' ? w / 2 + (x - w / 2) * 0.2 : x, h * (kind === 'bride' ? 0.34 : 0.1)); c.quadraticCurveTo(x + 0.12, h * 0.5, x + s * 0.2 + 0.02, h * 1.05); c.lineTo(x + s * 0.2 + 0.24, h * 1.05); c.quadraticCurveTo(x + 0.16, h * 0.5, kind === 'bride' ? w / 2 + (x - w / 2) * 0.22 : x, h * (kind === 'bride' ? 0.34 : 0.1)); c.fill(); } c.globalAlpha = 1;
  c.strokeStyle = line; c.lineWidth = 0.045; c.globalAlpha = 0.8;
  if (kind === 'towel') { c.fillStyle = line; c.globalAlpha = 0.6; for (const y of [0.72, 0.8]) c.fillRect(-0.2, h * y, w + 0.4, 0.07); }
  if (kind === 'shirt') { c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h * 0.84); c.stroke(); c.fillStyle = line; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(w / 2 + 0.09, h * (0.14 + i * 0.19), 0.045, 0, 7); c.fill(); } }
  if (kind === 'pants') { c.beginPath(); c.moveTo(0, 0.2); c.lineTo(w, 0.2); c.moveTo(w / 2, 0.2); c.lineTo(w / 2, h * 0.42); c.stroke(); }
  if (kind === 'apron') { c.strokeRect(w * 0.28, h * 0.55, w * 0.44, h * 0.24); }
  if (kind === 'drawers') { c.setLineDash([0.1, 0.08]); c.beginPath(); c.moveTo(0, h * 0.84); c.lineTo(w, h * 0.84); c.moveTo(0.05, 0.16); c.lineTo(w - 0.05, 0.16); c.stroke(); c.setLineDash([]); }
  if (kind === 'cloth' || kind === 'bride') { c.fillStyle = line; for (let x = 0; x < w; x += 0.24) { c.beginPath(); c.arc(x + 0.12, h * 0.93 + sin(x * 2.6 + t * 2.4) * 0.05, 0.05, 0, 7); c.fill(); } if (kind === 'bride') { c.beginPath(); c.arc(w / 2, h * 0.32, 0.12, 0, 7); c.fill(); c.beginPath(); c.moveTo(w * 0.38, h * 0.31); c.lineTo(w * 0.62, h * 0.31); c.stroke(); } }
  if (kind === 'pillow' || kind === 'sheet') { c.beginPath(); c.moveTo(0.05, h * 0.14); c.lineTo(w - 0.05, h * 0.14); c.stroke(); }
  if (kind === 'vest' || kind === 'dress' || kind === 'gown') { c.beginPath(); c.moveTo(-0.1, h * 0.92); c.lineTo(w + 0.1, h * 0.92); c.stroke(); }
  if (kind === 'sail') { c.beginPath(); for (const k of [0.3, 0.55, 0.8]) { c.moveTo(0, h * k); c.lineTo(w * 1.4, h * k + 0.1); } c.stroke(); }
  c.globalAlpha = 1;
}
/** One piece of washing, its pegs at y 0. `soak` 0 to 1: how far the pink has run from (sx, sy). */
export function garment(c, kind, w, h, L, { t = 0, lean = 0, soak = 0, sx = w / 2, sy = h / 2, beg = 0, pegs = true } = {}) {
  c.save(); if (kind !== 'sail') c.transform(1, 0, -lean, 1, 0, 0); if (beg) { c.translate(w / 2, 0); c.rotate(sin(t * 16) * 0.05 * beg); c.translate(-w / 2, 0); }
  c.save(); c.translate(0.28, 0.3); cut(c, kind, w, h, t); fill(c, 'rgba(34,20,74,.16)'); c.restore();
  const face = (pink) => { cut(c, kind, w, h, t); c.save(); fill(c, pink ? L.pink : L.cloth); c.clip(); folds(c, kind, w, h, L, pink, t); c.restore(); };
  if (soak < 1) face(false);
  if (soak > 0) { if (soak < 1) { c.save(); c.beginPath(); const r = soak * (w + h) * 1.05; for (let i = 0; i <= 28; i++) { const a = (i / 28) * PI * 2, q = r * (1 + sin(a * 5 + sx * 9) * 0.12 + sin(a * 3 + t) * 0.06); c.lineTo(sx + cos(a) * q, sy + sin(a) * q); } c.clip(); face(true); c.restore(); } else face(true); }
  cut(c, kind, w, h, t); c.strokeStyle = soak > 0.5 ? mix(L.blush, INK, 0.3) : mix(L.fold, INK, 0.34); c.lineWidth = 0.05; c.stroke();
  if (pegs && kind !== 'sail') { const at = { shirt: [0.26, 0.74], dress: [0.3, 0.7], gown: [0.3, 0.7], bride: [0.38, 0.62], vest: [0.24, 0.76], apron: [0.34, 0.66], drawers: [0.16, 0.84] }[kind] ?? (w > 2 ? [0.03, 0.5, 0.97] : [0.08, 0.92]); for (const k of at) peg(c, k * w, 0, 0.8); }
  c.restore();
}
export function peg(c, x, y, s = 1, a = 0) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = '#8d5a34'; c.fillRect(-0.09, -0.24, 0.2, 0.52); c.fillStyle = '#e4b277'; c.fillRect(-0.1, -0.26, 0.09, 0.52); c.fillStyle = '#f0c78f'; c.fillRect(0.02, -0.26, 0.08, 0.52); c.fillStyle = '#7a7f92'; c.fillRect(-0.12, -0.06, 0.24, 0.06); c.restore(); }

// ---- a sock ----
/**
 * A sock with a mind of its own, feet at 0 0, facing right. tall and wide squash it, puff 0..1 blows it up, hang: it hangs by its top.
 * step: phase of its hop, lean: radians, eye: [x, y] where it looks, mood: '' | 'o' | 'grin' | 'ouch'
 */
export function sock(c, { face = 1, tall = 1, wide = 1, puff = 0, lean = 0, step = 0, run = 0, eye = [0.6, 0], blink = 0, mood = '', hang = 0, t = 0, wet = 0, pegged = true, up = 0, rim = CREAM }) {
  c.save(); c.scale(face, 1); c.rotate(lean);
  const h = 1.28 * tall, w = (0.33 + puff * 0.3) * wide, bend = sin(step) * 0.1 * run, toe = 0.62 + 0.1 * wide - puff * 0.1 - hang * 0.12, tip = (up * 0.5 + max(0, sin(step)) * 0.42 * run + hang * -0.25), top = -h, open = 0.27 + puff * 0.26 + hang * -0.05;
  const body = () => { c.beginPath(); c.moveTo(-open + bend, top); c.bezierCurveTo(-w * 1.15 + bend, top + h * 0.35, -w * 1.02, -h * 0.42, -w * 1.04, -0.2 * tall); c.quadraticCurveTo(-w * 1.02, 0.01, -w * 0.4, 0.01); c.lineTo(toe * 0.55, 0.01 - tip * 0.35); c.quadraticCurveTo(toe + 0.16, 0.02 - tip * 0.9, toe + 0.13, -0.24 * tall - tip); c.quadraticCurveTo(toe + 0.02, -0.46 * tall - tip, w * 1.05, -0.46 * tall - tip * 0.3); c.bezierCurveTo(w * 1.02, -h * 0.55, w * 1.12 + bend, top + h * 0.3, open + bend, top); c.closePath(); };
  body(); c.lineJoin = 'round'; c.lineWidth = 0.3; c.strokeStyle = rim; c.stroke(); c.lineWidth = 0.16; c.strokeStyle = INK; c.stroke();
  const g = c.createLinearGradient(-w, 0, w + 0.3, 0); g.addColorStop(0, '#c3172c'); g.addColorStop(0.45, wet ? '#d01c33' : RED); g.addColorStop(1, '#ff4a45'); fill(c, g);
  c.save(); body(); c.clip();
  c.fillStyle = DEEP; c.beginPath(); c.arc(toe + 0.16, -0.2 * tall - tip, 0.27, 0, 7); c.fill(); c.beginPath(); c.arc(-w * 1.1, -0.1, 0.24, 0, 7); c.fill();
  c.fillStyle = CREAM; for (const k of [0.14, 0.235]) { c.save(); c.translate(bend, top + h * k); c.fillRect(-1, 0, 2, 0.075 * tall); c.restore(); }
  c.strokeStyle = 'rgba(90,0,30,.28)'; c.lineWidth = 0.03; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 0.13 + bend, top); c.lineTo(i * 0.13 + bend, top + h * 0.12); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.24)'; c.beginPath(); c.ellipse(w * 0.62, -h * 0.55, 0.06 + puff * 0.08, h * 0.2, 0.08, 0, 7); c.fill();
  c.restore();
  // the open top
  c.beginPath(); c.ellipse(bend, top, open, 0.08 + puff * 0.13, 0, 0, 7); fill(c, '#7c0d25'); c.lineWidth = 0.07; c.strokeStyle = INK; c.stroke();
  // a face
  const ex = 0.1 + puff * 0.04 + bend * 0.5, ey = -h * 0.6, r = 0.19 + puff * 0.04;
  for (const s of [-1, 1]) { const X = ex + s * (0.18 + puff * 0.05), R = r * (s > 0 ? 1 : 0.94); c.beginPath(); c.ellipse(X, ey, R, max(0.02, R * 1.16 * (1 - blink)), 0, 0, 7); fill(c, '#ffffff'); c.lineWidth = 0.055; c.strokeStyle = INK; c.stroke(); if (blink < 0.6) { if (mood === 'ouch') { c.lineWidth = 0.06; c.beginPath(); for (const q of [-1, 1]) { c.moveTo(X - 0.08, ey - 0.08 * q); c.lineTo(X + 0.08, ey + 0.08 * q); } c.stroke(); } else { const l = Math.hypot(eye[0], eye[1]) || 1, m = min(1, l) * 0.075 / l; c.beginPath(); c.arc(X + eye[0] * m, ey + eye[1] * m, 0.095, 0, 7); fill(c, INK); c.beginPath(); c.arc(X + eye[0] * m + 0.03, ey + eye[1] * m - 0.035, 0.03, 0, 7); fill(c, '#fff'); } } }
  const my = -h * 0.6 + r * 1.16 + 0.12; c.strokeStyle = INK; c.lineWidth = 0.06; c.lineCap = 'round'; c.beginPath();
  if (mood === 'o' || mood === 'ouch') { c.ellipse(ex + 0.03, my + 0.02, 0.08, 0.1, 0, 0, 7); fill(c, '#5a0820'); c.stroke(); } else if (mood === 'grin') { c.arc(ex + 0.02, my - 0.06, 0.15, 0.1, PI - 0.1); c.closePath(); fill(c, '#5a0820'); c.stroke(); } else { c.arc(ex + 0.02, my - 0.07, 0.11, 0.35, PI - 0.35); c.stroke(); }
  if (pegged) peg(c, -open * 0.62 + bend, top - 0.08, 1.15, -0.2 + bend);
  c.restore(); void t; void abs;
}

// ---- beasts ----
export function cat(c, { dir, t, asleep, stun, angry, pink, L }) {
  const body = pink ? L.pink : L.cloth, dark = pink ? L.blush : L.fold, line = mix(dark, INK, 0.62); c.save(); c.scale(dir * 1.18, 1.18); c.lineWidth = 0.06; c.strokeStyle = line; c.lineJoin = c.lineCap = 'round';
  const breathe = sin(t * 2) * 0.02, walk = asleep || stun > 0 ? 0 : t * 8;
  c.beginPath(); if (asleep) { c.moveTo(-0.5, -0.12); c.quadraticCurveTo(-0.75, -0.02, -0.2, -0.06); } else { c.moveTo(-0.45, -0.42); c.quadraticCurveTo(-0.85, -0.5 - (angry ? 0.3 : 0), -0.72 + sin(t * 3) * 0.08, -0.95); } c.lineWidth = 0.17; c.strokeStyle = line; c.stroke(); c.lineWidth = 0.1; c.strokeStyle = body; c.stroke(); c.lineWidth = 0.06; c.strokeStyle = line;
  if (!asleep) for (const [x, p] of [[-0.36, 0], [-0.2, 2.4], [0.2, 1.2], [0.36, 3.6]]) { c.beginPath(); c.roundRect(x - 0.07 + sin(walk + p) * 0.09, -0.3, 0.15, 0.3, 0.06); fill(c, dark); c.stroke(); }
  c.beginPath(); c.ellipse(-0.04, asleep ? -0.24 : -0.44, 0.52, (asleep ? 0.25 : 0.25) + breathe, 0, 0, 7); fill(c, body); c.stroke();
  c.translate(asleep ? 0.38 : 0.42, asleep ? -0.26 : -0.66 + sin(walk) * 0.02); c.beginPath(); c.moveTo(-0.27, -0.04); c.lineTo(-0.24, -0.4); c.lineTo(-0.06, -0.25); c.lineTo(0.08, -0.25); c.lineTo(0.25, -0.4); c.lineTo(0.28, -0.04); c.quadraticCurveTo(0.24, 0.24, 0, 0.24); c.quadraticCurveTo(-0.24, 0.24, -0.27, -0.04); fill(c, body); c.stroke();
  if (asleep) { c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 0.13 - 0.06, 0); c.quadraticCurveTo(s * 0.13, 0.06, s * 0.13 + 0.06, 0); } c.stroke(); } else for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 0.12 + 0.02, -0.04, 0.075, stun > 0 ? 0.1 : angry ? 0.04 : 0.075, 0, 0, 7); fill(c, '#a9e07a'); c.stroke(); c.beginPath(); c.arc(s * 0.12 + 0.03, -0.04, 0.03, 0, 7); fill(c, INK); }
  c.beginPath(); c.arc(0.02, 0.07, 0.035, 0, 7); fill(c, '#e88a96'); c.restore();
}
export function dove(c, { dir, t, pink, L }) {
  const body = pink ? L.pink : L.cloth, line = mix(pink ? L.blush : L.fold, INK, 0.6), f = sin(t * 13); c.save(); c.scale(dir * 1.15, 1.15); c.lineWidth = 0.055; c.strokeStyle = line; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-0.3, 0); c.lineTo(-0.72, -0.12); c.lineTo(-0.7, 0.12); c.closePath(); fill(c, body); c.stroke(); c.beginPath(); c.ellipse(0, 0, 0.4, 0.2, -0.1, 0, 7); fill(c, body); c.stroke(); c.beginPath(); c.arc(0.38, -0.14, 0.15, 0, 7); fill(c, body); c.stroke(); c.beginPath(); c.moveTo(0.52, -0.15); c.lineTo(0.68, -0.09); c.lineTo(0.51, -0.06); fill(c, '#f2a83c'); c.beginPath(); c.arc(0.42, -0.17, 0.03, 0, 7); fill(c, INK);
  c.beginPath(); c.moveTo(0.16, -0.06); c.quadraticCurveTo(0, -0.1 - f * 0.75, -0.34, -0.06 - f * 0.62); c.quadraticCurveTo(-0.24, 0.02, -0.12, 0.02); c.closePath(); fill(c, pink ? L.blush : mix(L.cloth, L.fold, 0.4)); c.stroke(); c.restore();
}
export function moth(c, { t, id, L }) { const f = abs(sin(t * 15 + id)); c.save(); c.rotate(sin(t * 4 + id) * 0.2); c.lineWidth = 0.05; c.strokeStyle = '#1a1230'; for (const s of [-1, 1]) { c.save(); c.scale(s * (0.35 + f * 0.75), 1); c.beginPath(); c.moveTo(0, -0.1); c.quadraticCurveTo(0.5, -0.62, 0.78, -0.3); c.quadraticCurveTo(0.66, 0.02, 0.34, 0.05); c.quadraticCurveTo(0.56, 0.3, 0.3, 0.42); c.quadraticCurveTo(0.08, 0.3, 0, 0.12); c.closePath(); fill(c, mix('#c9a86a', L.under, 0.25)); c.stroke(); c.beginPath(); c.arc(0.46, -0.24, 0.12, 0, 7); fill(c, '#3b2a50'); c.beginPath(); c.arc(0.46, -0.24, 0.05, 0, 7); fill(c, '#ffe9b0'); c.restore(); } c.beginPath(); c.ellipse(0, 0.02, 0.13, 0.32, 0, 0, 7); fill(c, '#5a4668'); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.08, -0.2, 0.075, 0, 7); fill(c, '#ffcf5a'); c.beginPath(); c.arc(s * 0.08, -0.19, 0.03, 0, 7); fill(c, INK); c.beginPath(); c.moveTo(s * 0.05, -0.28); c.quadraticCurveTo(s * 0.12, -0.5, s * 0.26, -0.5); c.stroke(); } c.beginPath(); c.moveTo(-0.07, -0.06); c.lineTo(-0.03, 0.03); c.lineTo(0, -0.05); c.lineTo(0.03, 0.03); c.lineTo(0.07, -0.06); fill(c, '#fff'); c.restore(); }
export function cactus(c, { t, sway = 0, L }) {
  c.save(); c.lineWidth = 0.06; c.strokeStyle = INK; c.lineJoin = 'round'; const pot = mix('#c8875c', L.under, L.dark * 0.35); c.beginPath(); c.moveTo(-0.34, -0.36); c.lineTo(0.34, -0.36); c.lineTo(0.26, 0); c.lineTo(-0.26, 0); c.closePath(); fill(c, pot); c.stroke(); c.beginPath(); c.roundRect(-0.39, -0.46, 0.78, 0.14, 0.04); fill(c, mix(pot, '#ffe0b8', 0.25)); c.stroke();
  c.translate(0, -0.44); c.rotate(sway + sin(t * 1.3) * 0.02); const green = mix('#3f9a55', L.under, L.dark * 0.4); for (const [x, y, w, h] of [[-0.42, -0.42, 0.22, 0.3], [0.24, -0.52, 0.22, 0.36]]) { c.beginPath(); c.roundRect(x, y, w, h, 0.11); fill(c, green); c.stroke(); } c.beginPath(); c.roundRect(-0.22, -0.72, 0.44, 0.74, 0.21); fill(c, green); c.stroke();
  c.strokeStyle = '#fff6d0'; c.lineWidth = 0.045; c.beginPath(); for (const [x, y, dx, dy] of [[-0.22, -0.5, -0.16, -0.08], [-0.22, -0.2, -0.15, 0], [0.22, -0.2, 0.15, 0], [0.18, -0.64, 0.12, -0.12], [-0.12, -0.7, -0.08, -0.15], [0.06, -0.72, 0.03, -0.17], [0.46, -0.4, 0.13, -0.04], [-0.42, -0.3, -0.13, 0.03], [0, -0.4, 0.1, -0.06], [-0.06, -0.2, -0.1, -0.05]]) { c.moveTo(x, y); c.lineTo(x + dx, y + dy); } c.stroke(); c.fillStyle = '#ffd23f'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(0.08 + cos(i * 1.257) * 0.09, -0.74 + sin(i * 1.257) * 0.09, 0.07, 0, 7); c.fill(); } c.restore();
}
export function pot(c, { L }) { c.lineWidth = 0.06; c.strokeStyle = INK; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-0.3, -0.42); c.lineTo(0.3, -0.42); c.lineTo(0.22, 0); c.lineTo(-0.22, 0); c.closePath(); fill(c, mix('#c8875c', L.under, L.dark * 0.35)); c.stroke(); for (let i = 0; i < 7; i++) { const a = -PI * (0.1 + i * 0.133), x = cos(a) * 0.34, y = -0.42 + sin(a) * 0.42; c.beginPath(); c.arc(x, y, 0.16, 0, 7); fill(c, i % 2 ? L.leaf : mix(L.leaf, '#f4ffc0', 0.3)); } for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-0.24 + i * 0.16, -0.72 - (i % 2) * 0.12, 0.09, 0, 7); fill(c, '#ffd257'); } }

// ---- the neighbours ----
const WHO = { gran: { skin: '#f0c5a2', hair: '#d9d6e4', top: '#6e7fb8', bun: 1, glasses: 1 }, man: { skin: '#d9a17a', hair: '#3a2a33', top: '#4d8f7a', stache: 1, bald: 1 }, boy: { skin: '#b97a56', hair: '#2a1e2c', top: '#e0b43c', cap: 1 }, girl: { skin: '#f3cfae', hair: '#8a4b2c', top: '#7cc0b0', plaits: 1 }, baker: { skin: '#e6b592', hair: '#6b4a3a', top: '#e9e4da', hat: 1, stache: 1 }, sleeper: { skin: '#e3b088', hair: '#7a6a78', top: '#a9b6dc', nightcap: 1, stache: 1 }, bride: { skin: '#c98e68', hair: '#2f1c28', top: '#cfc3e6', long: 1, flower: 1 } };
/** A window 1.7 wide and 2 high around 0 0. open 0..1, look: where their eyes go, mood: 'calm' | 'shock' | 'laugh' | 'asleep' */
export function neighbour(c, who, { open, look = [0, 0], mood = 'calm', t = 0, L, pink = 0, lit = 0 }) {
  const w = 1.5, h = 1.9; c.fillStyle = mix(L.stone, L.under, 0.28); c.beginPath(); c.roundRect(-w / 2 - 0.17, -h / 2 - 0.17, w + 0.34, h + 0.34, 0.08); c.fill();
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2), warm = L.dark > 0.3 || lit; g.addColorStop(0, warm ? '#ffd98c' : '#4a4468'); g.addColorStop(1, warm ? '#f0a35c' : '#6d6484'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
  if (who && open > 0.05) {
    const k = WHO[who]; c.save(); c.beginPath(); c.rect(-w / 2, -h / 2 - 0.3, w, h + 0.3); c.clip(); const up = (1 - open) * 1.8, shake = mood === 'shock' ? sin(t * 38) * 0.02 : 0; c.translate(shake, up + sin(t * 1.6) * 0.02); c.lineWidth = 0.05; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round';
    if (k.long) { c.beginPath(); c.roundRect(-0.42, -0.5, 0.84, 1.2, 0.3); fill(c, k.hair); }
    c.beginPath(); c.moveTo(-0.72, 1.1); c.quadraticCurveTo(-0.66, 0.42, -0.2, 0.36); c.lineTo(0.2, 0.36); c.quadraticCurveTo(0.66, 0.42, 0.72, 1.1); fill(c, pink ? L.pink : k.top); c.stroke();
    if (k.plaits) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(s * (0.42 + i * 0.03), 0.02 + i * 0.17, 0.11, 0, 7); fill(c, k.hair); c.stroke(); }
    if (k.bun) { c.beginPath(); c.arc(0, -0.66, 0.2, 0, 7); fill(c, k.hair); c.stroke(); }
    c.beginPath(); c.ellipse(0, -0.1, 0.4, 0.46, 0, 0, 7); fill(c, k.skin); c.stroke();
    if (!k.bald && !k.hat && !k.cap) { c.beginPath(); c.moveTo(-0.41, -0.1); c.quadraticCurveTo(-0.44, -0.62, 0, -0.6); c.quadraticCurveTo(0.44, -0.62, 0.41, -0.1); c.quadraticCurveTo(0.26, -0.38, 0, -0.36); c.quadraticCurveTo(-0.26, -0.38, -0.41, -0.1); fill(c, k.hair); c.stroke(); }
    if (k.bald) for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.4, -0.12, 0.1, 0, 7); fill(c, k.hair); }
    if (k.cap) { c.beginPath(); c.arc(0, -0.3, 0.42, PI, 0); c.closePath(); fill(c, '#5a7fc0'); c.stroke(); c.beginPath(); c.roundRect(-0.1, -0.36, 0.66, 0.1, 0.05); fill(c, '#40609c'); c.stroke(); }
    if (k.hat) { c.beginPath(); c.moveTo(-0.32, -0.34); c.lineTo(-0.34, -0.6); c.arc(-0.24, -0.72, 0.17, 2.4, 5); c.arc(0.02, -0.8, 0.2, 3.6, 5.9); c.arc(0.26, -0.7, 0.17, 4.4, 7.4); c.lineTo(0.32, -0.34); c.closePath(); fill(c, pink ? L.pink : '#fffdf6'); c.stroke(); }
    if (k.nightcap) { c.beginPath(); c.moveTo(-0.4, -0.28); c.quadraticCurveTo(-0.1, -1, 0.62, -0.5); c.quadraticCurveTo(0.3, -0.62, 0.4, -0.26); c.closePath(); fill(c, '#7f94d6'); c.stroke(); c.beginPath(); c.arc(0.64, -0.46, 0.1, 0, 7); fill(c, '#fff6e0'); c.stroke(); }
    if (k.flower) for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(0.3 + cos(i * 1.257) * 0.09, -0.44 + sin(i * 1.257) * 0.09, 0.07, 0, 7); fill(c, '#ffe08a'); }
    const wide = mood === 'shock' ? 1.45 : 1; for (const s of [-1, 1]) { if (mood === 'asleep' || mood === 'laugh') { c.beginPath(); c.arc(s * 0.16, -0.12, 0.07, mood === 'laugh' ? PI : 0, mood === 'laugh' ? 0 : PI); c.stroke(); } else { c.beginPath(); c.ellipse(s * 0.16, -0.13, 0.1 * wide, 0.11 * wide, 0, 0, 7); fill(c, '#fff'); c.stroke(); c.beginPath(); c.arc(s * 0.16 + look[0] * 0.05, -0.13 + look[1] * 0.05, 0.045, 0, 7); fill(c, INK); } if (mood === 'shock') { c.beginPath(); c.moveTo(s * 0.06, -0.38); c.lineTo(s * 0.28, -0.42); c.stroke(); } }
    if (k.glasses) { c.strokeStyle = '#f2e2a8'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.16, -0.12, 0.15, 0, 7); c.stroke(); } c.strokeStyle = INK; }
    c.beginPath(); c.arc(0, 0.02, 0.06, 0, PI); c.stroke();
    if (k.stache) { c.beginPath(); c.moveTo(0, 0.1); c.quadraticCurveTo(-0.24, 0.06, -0.28, 0.2); c.quadraticCurveTo(-0.1, 0.22, 0, 0.15); c.quadraticCurveTo(0.1, 0.22, 0.28, 0.2); c.quadraticCurveTo(0.24, 0.06, 0, 0.1); fill(c, k.hair); }
    c.beginPath(); if (mood === 'shock') { c.ellipse(0, 0.25, 0.1, 0.12, 0, 0, 7); fill(c, '#5a2030'); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.4, 0.16, 0.13, 0, 7); fill(c, k.skin); c.stroke(); } } else if (mood === 'laugh') { c.arc(0, 0.17, 0.15, 0, PI); c.closePath(); fill(c, '#5a2030'); c.stroke(); } else { c.arc(0, 0.17, 0.09, 0.3, PI - 0.3); c.stroke(); }
    c.restore();
  }
  // shutters: shut over the window, or folded back beside it
  const lath = (x, ww) => { c.fillStyle = L.shutter; c.fillRect(x, -h / 2, ww, h); c.fillStyle = mix(L.shutter, INK, 0.28); for (let i = 0; i < 9; i++) c.fillRect(x + ww * 0.12, -h / 2 + 0.14 + i * 0.19, ww * 0.76, 0.05); c.strokeStyle = mix(L.shutter, INK, 0.45); c.lineWidth = 0.05; c.strokeRect(x, -h / 2, ww, h); };
  const s = 1 - open * 1.72, half = w / 2; if (s >= 0) { lath(-half, half * max(0.08, s)); lath(half - half * max(0.08, s), half * max(0.08, s)); } else { const o = half * max(0.08, -s) * 0.86; lath(-half - 0.17 - o, o); lath(half + 0.17, o); }
  c.fillStyle = L.stone; c.fillRect(-w / 2 - 0.26, h / 2 + 0.06, w + 0.52, 0.16);
}
