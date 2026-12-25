// The title: a frog on a pad at night, its tongue on the moon, and the moon is an O of the name.
import { THEMES } from './themes.js';
import { disc } from './art.js';
/** Where everything on the title goes. The words and the picture read the same numbers. */
export function titlePlan(W, H, pane) {
  const mo = pane.measure('MO', 100) / 100, n = pane.measure('N', 100) / 100, R = 0.45, all = mo + 0.05 + R * 2 + 0.06 + n;
  const lay = (F, x, base, frog, up) => ({ up, F, x, base, small: F * 0.44, moon: [x + F * (mo + 0.05 + R), base - F * 0.36, F * R], n: x + F * (mo + 0.11 + R * 2), frog });
  if (H > W) { const F = Math.min(W * 0.93 / all, H * 0.17); return lay(F, (W - F * all) / 2, H * 0.115 + F * 1.24, [W * 0.27, H * 0.575, Math.min(W * 0.2, H * 0.115)], true); }
  const F = Math.min(H * 0.33, W * 0.62 / all); return lay(F, W * 0.955 - F * all, H * 0.2 + F * 0.86, [W * 0.215, H * 0.83, H * 0.185], false);
}
export function titleScene(app, c, W, H, dt, k) {
  const p = titlePlan(W, H, app.pane), t = THEMES[10], ppu = H > W ? W / 12.4 : H / 12.6, time = k.time; k.shelf.size(ppu * (c.canvas.width / W));
  k.backdrop(c, W, H, 10, 6 + time * 0.12, H > W ? -2.6 : -3.4, ppu);
  const [mx, my, r] = p.moon, g = c.createRadialGradient(mx, my, r * 0.8, mx, my, r * 4.6); g.addColorStop(0, 'rgba(255,250,220,0.55)'); g.addColorStop(0.35, 'rgba(255,246,214,0.16)'); g.addColorStop(1, 'rgba(255,250,220,0)'); c.fillStyle = g; disc(c, mx, my, r * 4.6);
  // the water, and the moon in it
  const [fx, fy, s] = p.frog, top = fy + s * 0.1, w = c.createLinearGradient(0, top, 0, H); w.addColorStop(0, '#2f6aa8'); w.addColorStop(1, '#071740'); c.fillStyle = w; c.fillRect(0, top, W, H - top);
  c.fillStyle = '#fff4cc'; for (let i = 0; i < 26; i++) { const u = i / 26, wide = r * (0.5 + u * 1.5) * (0.5 + 0.5 * Math.abs(Math.sin(i * 7.3 + time * 1.4))); c.globalAlpha = 0.5 * (1 - u); c.fillRect(mx - wide + Math.sin(i * 3 + time) * r * 0.2, top + 4 + u * (H - top), wide * 2, Math.max(1.5, H * 0.004)); } c.globalAlpha = 1;
  const pads = [[0, 0.12, 1.55], [-1.75, 0.6, 0.9], [2.6, 1.0, 1.1], [5.2, 0.45, 0.7]]; for (const [x, y, q] of pads) { const X = fx + x * s, Y = fy + y * s + Math.sin(time * 1.1 + x) * s * 0.02; c.fillStyle = 'rgba(5,16,50,0.4)'; disc(c, X, Y + s * 0.1, s * q * 1.02, s * 0.2 * q); c.fillStyle = '#a4ec84'; disc(c, X, Y - s * 0.03, s * q, s * 0.19 * q); c.fillStyle = '#3f9a66'; disc(c, X - s * 0.02, Y + s * 0.015, s * q * 0.97, s * 0.165 * q); c.strokeStyle = 'rgba(16,70,70,0.45)'; c.lineWidth = s * 0.03; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(i * 0.9) * s * q * 0.86, Y + Math.sin(i * 0.9) * s * q * 0.13); c.stroke(); } }
  // the tongue goes under the letters: it is drawn first, the moon over its end
  const bob = Math.sin(time * 1.1) * s * 0.02, a = -0.32, m = [fx + s * 0.62, fy - s * 0.66 + bob], a2 = 1.95, end = [mx + Math.cos(a2) * r * 0.74, my + Math.sin(a2) * r * 0.74];
  c.drawImage(k.moonPic(), mx - r, my - r, r * 2, r * 2);
  const licked = app.marksKept?.data.levels[9].done; if (licked) { c.strokeStyle = 'rgba(255,79,147,0.4)'; c.lineWidth = r * 0.26; c.lineCap = 'round'; c.beginPath(); c.arc(mx, my, r * 0.62, 2.4, 4.1); c.stroke(); }
  c.save(); c.translate(m[0], m[1]); const u = s; c.scale(u, u); const dx = (end[0] - m[0]) / u, dy = (end[1] - m[1]) / u, sag = (H > W ? 0.1 : 0.62) + Math.sin(time * 2.2) * 0.05; c.lineCap = 'round';
  for (const [wide, col] of [[0.27, '#8a1450'], [0.19, '#ff4f93']]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = wide; c.beginPath(); c.moveTo(-0.15, 0.03); c.quadraticCurveTo(dx * 0.72, dy * 0.5 + sag, dx, dy); c.stroke(); disc(c, dx, dy, wide * 1.25); } c.strokeStyle = 'rgba(255,214,232,0.9)'; c.lineWidth = 0.045; c.beginPath(); c.moveTo(0.1, -0.03); c.quadraticCurveTo(dx * 0.72, dy * 0.5 + sag - 0.06, dx - 0.05, dy); c.stroke(); c.restore();
  c.save(); c.translate(fx, fy + bob); c.scale(s * 1.25, s * 1.25); c.rotate(a * 0.55); k.frog(c, { skin: app.frogSkin(), back: [-0.18, -0.08], front: [0.34, 0.1], look: [1, -0.7], blink: time % 4.1 < 0.13 ? 1 : 0, mouth: 1, stretch: Math.sin(time * 2.2) * 0.03 }); c.restore();
  k.shade(c, W, H, t);
}
