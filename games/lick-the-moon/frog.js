// The frog. A pose is a few numbers; everything between is drawn. Its feet stand on 0, 0 and it looks to the right.
import { disc, lit, mix } from './art.js';
export const SIZE = 1.28;
const leg = (c, hx, hy, fx, fy, a, b, bend, w, col) => { let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 0.01; const m = (a + b) * 0.995; if (d > m) { fx = hx + dx / d * m; fy = hy + dy / d * m; dx = fx - hx; dy = fy - hy; d = m; } const k = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), t = Math.atan2(dy, dx) + k * bend, kx = hx + Math.cos(t) * a, ky = hy + Math.sin(t) * a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke(); return [fx, fy]; };
const foot = (c, x, y, a, s, col, more = 0) => { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = c.fillStyle = col; c.lineWidth = 0.07 * s + more; for (const t of [-0.5, 0, 0.5]) { const u = Math.cos(t) * 0.2 * s, v = Math.sin(t) * 0.2 * s; c.beginPath(); c.moveTo(0, 0); c.lineTo(u, v); c.stroke(); disc(c, u, v, 0.055 * s + more / 2); } c.restore(); };
/** o: { skin, stretch, back: [x, y] and front: [x, y] where the feet are, look: [x, y], blink, mouth 0 to 1, footA } */
export function frog(c, { skin, stretch = 0, back = [-0.2, 0], front = [0.3, 0], look = [1, 0], blink = 0, mouth = 0, footA = 0, fat = 0, rim = null }) {
  const [skin1, dark, belly, feet, stripe] = skin, sx = 1 + stretch * 0.5 + fat, sy = 1 - stretch * 0.4 + fat * 0.4, line = mix(dark, '#0a1830', 0.55);
  if (rim) {                                                   // a pale line all round, like a sticker: it stands out from any place
    const g = 0.15, both = (f, q) => { foot(c, f[0], f[1], footA, q, rim, g); }; c.save(); c.lineCap = 'round';
    both(leg(c, -0.12 * sx, -0.24, back[0] + 0.14, back[1], 0.34, 0.36, 1, 0.17 + g, rim), 0.95); both(leg(c, 0.26 * sx, -0.22, front[0] + 0.12, front[1], 0.2, 0.2, -1, 0.1 + g, rim), 0.7); both(leg(c, -0.3 * sx, -0.24, back[0], back[1], 0.36, 0.38, 1, 0.26 + g, rim), 1.15); both(leg(c, 0.16 * sx, -0.2, front[0], front[1], 0.2, 0.22, -1, 0.17 + g, rim), 0.8); c.fillStyle = rim;
    c.translate(0, -0.38); c.scale(sx, sy); c.lineWidth = 0.1 + g; c.strokeStyle = rim; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-0.52, 0.12); c.bezierCurveTo(-0.6, -0.14, -0.3, -0.3, -0.06, -0.36); c.bezierCurveTo(0.02, -0.5, 0.42, -0.5, 0.52, -0.26); c.bezierCurveTo(0.66, -0.06, 0.6, 0.12, 0.42, 0.24); c.bezierCurveTo(0.2, 0.36, -0.42, 0.4, -0.52, 0.12); c.closePath(); c.stroke(); disc(c, 0.02, -0.42, 0.185 + 0.045 + g / 2); disc(c, 0.35, -0.41, 0.175 + 0.045 + g / 2); c.restore();
  }
  // far legs, a little darker
  let f = leg(c, -0.12 * sx, -0.24, back[0] + 0.14, back[1], 0.34, 0.36, 1, 0.17, line); leg(c, -0.12 * sx, -0.24, back[0] + 0.14, back[1], 0.34, 0.36, 1, 0.11, dark); foot(c, f[0], f[1], footA, 0.95, mix(feet, '#40203a', 0.3));
  f = leg(c, 0.26 * sx, -0.22, front[0] + 0.12, front[1], 0.2, 0.2, -1, 0.1, dark); foot(c, f[0], f[1], footA, 0.7, mix(feet, '#40203a', 0.3));
  // body
  c.save(); c.translate(0, -0.38); c.scale(sx, sy);
  const shape = (q) => { q.moveTo(-0.52, 0.12); q.bezierCurveTo(-0.6, -0.14, -0.3, -0.3, -0.06, -0.36); q.bezierCurveTo(0.02, -0.5, 0.42, -0.5, 0.52, -0.26); q.bezierCurveTo(0.66, -0.06, 0.6, 0.12, 0.42, 0.24); q.bezierCurveTo(0.2, 0.36, -0.42, 0.4, -0.52, 0.12); q.closePath(); };
  c.lineWidth = 0.1; c.strokeStyle = line; c.beginPath(); shape(c); c.stroke();
  lit(c, shape, skin1, mix(skin1, '#ffffff', 0.55), -0.03, 0.07);
  c.save(); c.beginPath(); shape(c); c.clip(); c.fillStyle = belly; disc(c, 0.26, 0.26, 0.44, 0.24, -0.25); c.fillStyle = stripe; c.globalAlpha = 0.85; disc(c, -0.2, 0.2, 0.26, 0.07, 0.15); c.globalAlpha = 1; c.fillStyle = dark; for (const [x, y, r] of [[-0.3, -0.1, 0.05], [-0.18, -0.2, 0.035], [-0.14, -0.06, 0.03]]) disc(c, x, y, r); c.restore();
  c.fillStyle = 'rgba(255,255,255,0.75)'; disc(c, -0.27, -0.19, 0.12, 0.035, -0.62); disc(c, -0.41, -0.05, 0.03, 0.022, -0.8);
  // mouth
  if (mouth > 0.05) { c.fillStyle = '#6a1038'; c.beginPath(); c.moveTo(0.2, -0.06); c.quadraticCurveTo(0.46, -0.16 - mouth * 0.05, 0.62, -0.14); c.quadraticCurveTo(0.6, 0.06 + mouth * 0.14, 0.4, 0.06 + mouth * 0.1); c.quadraticCurveTo(0.26, 0.04, 0.2, -0.06); c.fill(); c.fillStyle = '#ff4f93'; disc(c, 0.48, 0.03, 0.12, 0.07); } else { c.strokeStyle = line; c.lineWidth = 0.045; c.beginPath(); c.moveTo(0.16, -0.05); c.quadraticCurveTo(0.36, 0.08, 0.57, -0.07); c.stroke(); }
  // eyes
  const n = Math.hypot(look[0], look[1]) || 1, ex = look[0] / n * 0.055, ey = look[1] / n * 0.055;
  for (const [x, y, r] of [[0.02, -0.42, 0.185], [0.35, -0.41, 0.175]]) { c.fillStyle = line; disc(c, x, y, r + 0.045); c.fillStyle = skin1; disc(c, x, y, r + 0.005); if (blink > 0.5) { c.strokeStyle = line; c.lineWidth = 0.045; c.beginPath(); c.arc(x, y - 0.02, r * 0.65, 0.3, Math.PI - 0.3); c.stroke(); continue; } c.fillStyle = '#fffef4'; disc(c, x + 0.01, y, r * 0.86); c.fillStyle = '#141030'; disc(c, x + 0.02 + ex, y + ey, r * 0.52, r * 0.56); c.fillStyle = '#ffffff'; disc(c, x + ex - 0.02, y + ey - 0.045, r * 0.17); }
  c.restore();
  // near legs
  c.save(); c.fillStyle = line; f = leg(c, -0.3 * sx, -0.24, back[0], back[1], 0.36, 0.38, 1, 0.26, line); leg(c, -0.3 * sx, -0.24, back[0], back[1], 0.36, 0.38, 1, 0.18, skin1); foot(c, f[0], f[1], footA, 1.15, feet);
  f = leg(c, 0.16 * sx, -0.2, front[0], front[1], 0.2, 0.22, -1, 0.17, line); leg(c, 0.16 * sx, -0.2, front[0], front[1], 0.2, 0.22, -1, 0.1, skin1); foot(c, f[0], f[1], footA, 0.8, feet); c.restore();
}
