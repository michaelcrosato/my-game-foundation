// The small things on the board: seals, letters, postmarks, the bird, the kestrel, the wind's arrows.
import { rule } from './graver.js';

/** The device on a letter and on the roof it is for. Seven that can't be mixed up by shape alone. */
export function seal(c, kind, x, y, r) {
  c.beginPath();
  if (kind === 'disc') c.arc(x, y, r * 0.82, 0, 7);
  else if (kind === 'moon') { c.arc(x, y, r * 0.95, 0.75, 5.53); c.arc(x + r * 0.55, y, r * 0.68, 4.75, 1.53, true); c.closePath(); }
  else if (kind === 'cross') { const a = r * 0.92, b = r * 0.31; c.rect(x - a, y - b, a * 2, b * 2); c.rect(x - b, y - a, b * 2, a - b); c.rect(x - b, y + b, b * 2, a - b); }
  else if (kind === 'wedge') { c.moveTo(x, y - r); c.lineTo(x + r * 1.02, y + r * 0.8); c.lineTo(x - r * 1.02, y + r * 0.8); c.closePath(); }
  else if (kind === 'bars') for (const d of [-0.66, 0, 0.66]) c.rect(x - r * 0.9, y + d * r - r * 0.2, r * 1.8, r * 0.4);
  else if (kind === 'ring') { c.arc(x, y, r * 0.92, 0, 7); c.moveTo(x + r * 0.48, y); c.arc(x, y, r * 0.48, 7, 0, true); }
  else if (kind === 'eye') { c.moveTo(x - r * 1.1, y); c.quadraticCurveTo(x, y - r * 1.25, x + r * 1.1, y); c.quadraticCurveTo(x, y + r * 1.25, x - r * 1.1, y); c.moveTo(x + r * 0.3, y); c.arc(x, y, r * 0.3, 7, 0, true); }
  c.fill('evenodd');
}
export function letter(c, kind, x, y, cell, ink, paper, tilt = -0.08) {
  const w = cell * 0.80, h = cell * 0.56, lw = Math.max(1.2, cell * 0.035);
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = paper; c.strokeStyle = ink; c.lineWidth = lw; c.lineJoin = 'round';
  c.fillRect(-w / 2, -h / 2, w, h); c.strokeRect(-w / 2, -h / 2, w, h);
  c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(-w * 0.16, -h * 0.02); c.moveTo(w / 2, -h / 2); c.lineTo(w * 0.16, -h * 0.02); c.moveTo(-w / 2, h / 2); c.lineTo(-w * 0.2, h * 0.1); c.moveTo(w / 2, h / 2); c.lineTo(w * 0.2, h * 0.1); c.lineWidth = lw * 0.7; c.stroke();
  c.fillStyle = paper; c.beginPath(); c.arc(0, h * 0.03, h * 0.38, 0, 7); c.fill();
  c.fillStyle = ink; seal(c, kind, 0, h * 0.03, h * 0.29); c.restore();
}
/** Where a letter goes. Quiet while it waits, a solid stamp once the bird has it. */
export function postmark(c, kind, x, y, cell, ink, paper, held, big = 1) {
  const r = cell * 0.36 * big;
  c.fillStyle = held ? ink : paper; c.strokeStyle = ink; c.lineWidth = Math.max(1.2, cell * 0.035);
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
  if (held) { c.lineWidth = Math.max(0.8, cell * 0.02); c.beginPath(); c.arc(x, y, r * 1.22, 0, 7); c.stroke(); c.strokeStyle = paper; c.beginPath(); c.arc(x, y, r * 0.88, 0, 7); c.stroke(); }
  else { c.setLineDash([cell * 0.05, cell * 0.05]); c.lineWidth *= 0.7; c.beginPath(); c.arc(x, y, r * 1.2, 0, 7); c.stroke(); c.setLineDash([]); }
  c.fillStyle = held ? paper : ink; seal(c, kind, x, y, r * 0.58);
}
/** One wind of the timetable: a cut that swells toward where it blows, two for a gust, a prick for a calm. */
export function arrow(c, [dx, dy], x, y, size, ink) {
  c.fillStyle = ink; c.beginPath();
  if (!dx && !dy) { c.arc(x, y, size * 0.09, 0, 7); c.fill(); return; }
  const hard = Math.max(Math.abs(dx), Math.abs(dy)) > 1, a = Math.atan2(dy, dx), l = size * 0.42;
  c.save(); c.translate(x, y); c.rotate(a);
  c.moveTo(-l, 0); c.lineTo(l * 0.1, -size * 0.07); c.lineTo(l * 0.1, size * 0.07); c.closePath();
  const head = (at) => { c.moveTo(at + l * 0.75, 0); c.lineTo(at - l * 0.1, -size * 0.27); c.lineTo(at + l * 0.12, 0); c.lineTo(at - l * 0.1, size * 0.27); c.closePath(); };
  head(l * 0.3); if (hard) head(-l * 0.35);
  c.fill(); c.restore();
}
/** The bird from above. `flap` -1 to 1, `turn` the key's angle. */
export function bird(c, x, y, size, angle, { ink, paper, red, flap = 0, turn = 0, open = 0 }) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size);     // drawn heading up, one square long
  c.lineJoin = 'round'; c.strokeStyle = ink; c.lineWidth = 0.035;
  const span = 0.30 + open * (0.42 + flap * 0.16), sweep = 0.12 - open * 0.16 + flap * 0.05;
  // tail
  c.fillStyle = paper; c.beginPath(); c.moveTo(-0.07, 0.22); c.lineTo(-0.17, 0.52); c.quadraticCurveTo(0, 0.6, 0.17, 0.52); c.lineTo(0.07, 0.22); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = ink; for (const t of [-0.1, -0.035, 0.035, 0.1]) { c.beginPath(); c.moveTo(t * 0.5, 0.28); c.lineTo(t - 0.012, 0.53); c.lineTo(t + 0.012, 0.53); c.closePath(); c.fill(); }
  // wings
  for (const s of [-1, 1]) {
    c.fillStyle = paper; c.beginPath(); c.moveTo(s * 0.08, -0.17); c.quadraticCurveTo(s * span * 0.7, -0.24 + sweep, s * span, 0.02 + sweep); c.quadraticCurveTo(s * span * 0.86, 0.26 + sweep, s * (0.12 + open * 0.06), 0.3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = ink; for (let i = 1; i < 6; i++) { const q = i / 6, tx = s * (0.12 + (span - 0.14) * q), ty = 0.27 - 0.12 * q + sweep * q; c.beginPath(); c.moveTo(s * (0.08 + 0.1 * q), -0.1 + 0.04 * q); c.lineTo(tx - 0.013, ty); c.lineTo(tx + 0.013, ty); c.closePath(); c.fill(); }
    if (s > 0) { c.globalAlpha = 0.9; c.beginPath(); c.moveTo(0.1, 0.26); c.quadraticCurveTo(span * 0.8, 0.24 + sweep, span * 0.97, 0.05 + sweep); c.quadraticCurveTo(span * 0.72, 0.15 + sweep, 0.12, 0.18); c.closePath(); c.fill(); c.globalAlpha = 1; }
  }
  // body and head
  c.fillStyle = paper; c.beginPath(); c.moveTo(0, -0.40); c.bezierCurveTo(0.17, -0.38, 0.12, -0.2, 0.15, -0.02); c.bezierCurveTo(0.17, 0.16, 0.08, 0.3, 0, 0.32); c.bezierCurveTo(-0.08, 0.3, -0.17, 0.16, -0.15, -0.02); c.bezierCurveTo(-0.12, -0.2, -0.17, -0.38, 0, -0.40); c.fill(); c.stroke();
  c.fillStyle = ink; c.beginPath(); c.moveTo(0, -0.53); c.lineTo(0.045, -0.385); c.lineTo(-0.045, -0.385); c.closePath(); c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.075, -0.31, 0.024, 0, 7); c.fill(); }
  rule(c, [[0.03, -0.26], [0.12, -0.24], [0.14, 0.05], [0.06, 0.28], [0.01, 0.3]], 0.5, 0.05, 0.022);
  // the key in its back
  c.translate(0, 0.02); c.rotate(turn); c.fillStyle = red; c.strokeStyle = paper; c.lineWidth = 0.02;
  c.beginPath(); c.ellipse(-0.11, 0, 0.1, 0.062, 0, 0, 7); c.ellipse(0.11, 0, 0.1, 0.062, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.arc(0, 0, 0.055, 0, 7); c.fill(); c.stroke();
  c.restore();
}
/** The kestrel from above: long hooked wings, held still. It doesn't fly, it leans on the wind. */
export function kestrel(c, x, y, size, angle, ink, paper, ghost = false) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size); c.lineJoin = 'round'; c.lineWidth = 0.035; c.strokeStyle = ghost ? ink : paper; c.fillStyle = ink;
  c.beginPath(); c.moveTo(0, -0.34); c.quadraticCurveTo(0.09, -0.3, 0.1, -0.16); c.quadraticCurveTo(0.42, -0.34, 0.5, -0.02); c.quadraticCurveTo(0.6, 0.12, 0.64, 0.34); c.quadraticCurveTo(0.42, 0.1, 0.11, 0.1);
  c.lineTo(0.06, 0.26); c.lineTo(0.13, 0.56); c.lineTo(-0.13, 0.56); c.lineTo(-0.06, 0.26); c.lineTo(-0.11, 0.1); c.quadraticCurveTo(-0.42, 0.1, -0.64, 0.34); c.quadraticCurveTo(-0.6, 0.12, -0.5, -0.02); c.quadraticCurveTo(-0.42, -0.34, -0.1, -0.16); c.quadraticCurveTo(-0.09, -0.3, 0, -0.34); c.closePath();
  if (ghost) { c.setLineDash([0.07, 0.06]); c.stroke(); c.setLineDash([]); c.restore(); return; }
  c.fill(); c.stroke();
  c.fillStyle = paper; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = i / 5; c.beginPath(); c.moveTo(s * (0.13 + q * 0.33), -0.12 + q * 0.06); c.lineTo(s * (0.15 + q * 0.4) - 0.01, 0.06 + q * 0.13); c.lineTo(s * (0.15 + q * 0.4) + 0.012, 0.06 + q * 0.13); c.closePath(); c.fill(); }
  for (const y0 of [0.34, 0.44, 0.52]) c.fillRect(-0.09, y0, 0.18, 0.02);
  c.restore();
}
