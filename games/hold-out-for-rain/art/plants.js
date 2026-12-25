// The plants you can hold. Heads are painted once as small pictures; stems are drawn afresh, because they bend.
import { HOURS, mix } from './land.js';
const S = 96;                                              // px to the unit in the little pictures
export function heads(doc, hour) {
  const P = HOURS[hour], out = {};
  const make = (name, w, h, ax, ay, draw) => { const c = doc.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const g = c.getContext('2d'); g.scale(S, S); g.translate(ax, ay); g.lineCap = 'round'; g.lineJoin = 'round'; draw(g); out[name] = { c, w, h, ax, ay }; };
  const ear = (g, n, step, fat, awn, [base, lit, dark, tip]) => {
    g.strokeStyle = tip; g.lineWidth = 0.035;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = 0.45 - i * step; g.beginPath(); g.moveTo(s * fat * 0.6, y); g.quadraticCurveTo(s * (fat + 0.12), y - awn * 0.5, s * (fat * 0.9 + 0.14), y - awn); g.stroke(); }
    g.beginPath(); g.moveTo(0, 0.45 - n * step); g.lineTo(0, 0.45 - n * step - awn * 0.8); g.stroke();
    for (let i = 0; i < n; i++) for (const s of [1, -1]) {
      const y = 0.45 - i * step, k = 1 - Math.abs(i / n - 0.4) * 0.5;
      g.save(); g.translate(s * fat * 0.62 * k, y); g.rotate(s * 0.42); g.fillStyle = dark; g.beginPath(); g.ellipse(0, 0.02, fat * 0.72 * k, step * 0.86, 0, 0, 7); g.fill(); g.fillStyle = s < 0 ? lit : base; g.beginPath(); g.ellipse(-0.02, -0.01, fat * 0.56 * k, step * 0.72, 0, 0, 7); g.fill(); g.restore();
    }
    g.fillStyle = lit; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(-0.02, 0.42 - i * step, fat * 0.36, step * 0.56, 0, 0, 7); g.fill(); }
  };
  const gold = hour === 'two' ? ['#e9b53d', '#ffe28a', '#a86b1f', '#f6d271'] : [mix(P.crop[1], '#f0a92a', 0.35), P.lit, mix(P.crop[2], '#6b3a10', 0.3), P.crop[0]];
  make('wheat', 1.3, 2.7, 0.65, 1.9, (g) => ear(g, 8, 0.19, 0.24, 0.5, hour === 'six' || hour === 'four' ? ['#eab43c', '#ffe48c', '#9a5f1c', '#f7d676'] : gold));
  make('barley', 1.5, 3.4, 0.75, 2.6, (g) => ear(g, 8, 0.185, 0.2, 1.15, ['#d8d293', '#fff6cd', '#8c8d5e', '#f3ecc0']));
  const petals = (g, n, r0, r1, wide, cols) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.save(); g.rotate(a); g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(0, -r0); g.quadraticCurveTo(wide, -(r0 + r1) / 2, 0, -r1); g.quadraticCurveTo(-wide, -(r0 + r1) / 2, 0, -r0); g.fill(); g.restore(); } };
  make('poppy', 2.4, 2.2, 1.2, 1.2, (g) => {
    g.fillStyle = '#8f1d22'; g.beginPath(); g.ellipse(0.1, 0.06, 1.0, 0.72, 0.1, 0, 7); g.fill();
    g.fillStyle = '#c92f2a'; g.beginPath(); g.ellipse(-0.42, -0.12, 0.66, 0.68, 0.3, 0, 7); g.ellipse(0.45, -0.1, 0.64, 0.66, -0.3, 0, 7); g.fill();
    g.fillStyle = '#ee4a35'; g.beginPath(); g.ellipse(-0.05, 0.18, 0.86, 0.5, 0, 0, 7); g.fill();
    g.fillStyle = '#ff7d58'; g.beginPath(); g.ellipse(-0.4, -0.35, 0.34, 0.26, 0.5, 0, 7); g.ellipse(-0.3, 0.3, 0.4, 0.14, 0, 0, 7); g.fill();
    g.fillStyle = '#231521'; g.beginPath(); g.ellipse(0, -0.06, 0.26, 0.2, 0, 0, 7); g.fill(); g.strokeStyle = '#231521'; g.lineWidth = 0.03; for (let i = 0; i < 12; i++) { const a = i * 0.5236; g.beginPath(); g.moveTo(0, -0.06); g.lineTo(Math.cos(a) * 0.4, -0.06 + Math.sin(a) * 0.3); g.stroke(); }
    g.fillStyle = '#9fbf6b'; g.beginPath(); g.ellipse(0, -0.08, 0.12, 0.09, 0, 0, 7); g.fill();
  });
  make('poppy-spent', 1, 1.2, 0.5, 0.7, (g) => { g.fillStyle = '#6f8f4b'; g.beginPath(); g.ellipse(0, -0.05, 0.2, 0.27, 0, 0, 7); g.fill(); g.fillStyle = '#a9c077'; g.beginPath(); g.ellipse(-0.06, -0.1, 0.08, 0.16, 0, 0, 7); g.fill(); g.fillStyle = '#42603a'; g.fillRect(-0.2, -0.36, 0.4, 0.08); });
  const puff = (g, r, n) => { g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.022; for (let i = 0; i < n; i++) { const a = i * 2.39996, q = r * Math.sqrt((i + 6) / (n + 6)); const x = Math.cos(a) * q, y = Math.sin(a) * q; g.beginPath(); g.moveTo(x * 0.35, y * 0.35); g.lineTo(x, y); g.stroke(); for (let k = -2; k <= 2; k++) { const b = a + k * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * 0.14, y + Math.sin(b) * 0.14); g.stroke(); } } };
  make('clock', 2.6, 2.6, 1.3, 1.3, (g) => { puff(g, 0.98, 44); g.fillStyle = '#b98f55'; g.beginPath(); g.arc(0, 0, 0.2, 0, 7); g.fill(); g.fillStyle = '#e2c188'; g.beginPath(); g.arc(-0.05, -0.05, 0.1, 0, 7); g.fill(); });
  make('clock-spent', 0.9, 0.9, 0.45, 0.45, (g) => { g.fillStyle = '#9db26a'; g.beginPath(); g.ellipse(0, 0.05, 0.24, 0.17, 0, 0, 7); g.fill(); g.fillStyle = '#e9dcae'; g.beginPath(); g.ellipse(0, -0.02, 0.18, 0.1, 0, 0, 7); g.fill(); });
  make('sun', 4, 4, 2, 2, (g) => {
    petals(g, 19, 0.7, 1.86, 0.42, ['#d98812', '#e79a14']); g.rotate(0.16); petals(g, 19, 0.6, 1.66, 0.38, ['#ffcf2e', '#ffdf5e', '#ffc01f']);
    g.fillStyle = '#3b1f12'; g.beginPath(); g.arc(0, 0, 0.9, 0, 7); g.fill(); g.fillStyle = '#6d3c1a'; g.beginPath(); g.arc(-0.05, -0.05, 0.78, 0, 7); g.fill();
    for (let i = 0; i < 90; i++) { const a = i * 2.39996, q = 0.76 * Math.sqrt(i / 90); g.fillStyle = i < 26 ? '#a9b04a' : i % 2 ? '#c98a35' : '#3b1f12'; g.beginPath(); g.arc(Math.cos(a) * q - 0.05, Math.sin(a) * q - 0.05, 0.045, 0, 7); g.fill(); }
  });
  return out;
}
const BLADE = { wheat: ['leaf', 2], barley: ['leaf', 2], poppy: ['leaf', 1], clock: ['leaf', 0], sun: ['leaf', 3] };
/** One plant from its foot to its head, bent so that its head is at (hx, hy) from the foot, in px. */
export function plant(c, art, P, p, X, Y, U, hx, hy, { glow = 0, t = 0, tone = null } = {}) {
  const k = p.k, thick = k === 'sun' ? 0.34 : k === 'poppy' || k === 'clock' ? 0.13 : 0.15, tall = p.h * U, len = Math.hypot(hx, hy);
  // a stem keeps its length: pushed down, it bows out to the side
  const bow = Math.sqrt(Math.max(0, tall * tall - len * len)) * 0.62 * (hx < 0 ? 1 : -1), mx = X + hx * 0.12 + (Math.abs(hx) < 2 ? 0 : bow * 0.35), my = Y - Math.max(tall * 0.42, hy * 0.7), x2 = X + hx * 0.55 + bow * 0.5, y2 = Y - Math.max(hy * 0.95, tall * 0.5);
  const stem = tone ?? (k === 'wheat' ? ['#a26a1f', '#f7d06a'] : k === 'barley' ? ['#7d8a5c', '#eae6b4'] : k === 'sun' ? ['#23613a', '#7fbf57'] : ['#3c6e35', '#a8cf70']);
  c.lineCap = 'round';
  for (const [col, wide, dx] of [[stem[0], thick * U, 0], [stem[1], thick * U * 0.36, -thick * U * 0.2]]) { c.strokeStyle = col; c.lineWidth = Math.max(1, wide); c.beginPath(); c.moveTo(X + dx, Y + 2); c.bezierCurveTo(mx + dx, my, x2 + dx, y2, X + hx + dx, Y - hy); c.stroke(); }
  const at = (s) => { const q = 1 - s, a = 3 * q * q * s, b = 3 * q * s * s, d = s * s * s; return [X * q * q * q + mx * a + x2 * b + (X + hx) * d, Y * q * q * q + my * a + y2 * b + (Y - hy) * d]; };
  const blades = BLADE[k]?.[1] ?? 0;
  for (let i = 0; i < blades; i++) {
    const [bx, by] = at(k === 'sun' ? 0.28 + i * 0.2 : 0.3 + i * 0.25), s = (i + p.id) % 2 ? 1 : -1, flap = Math.sin(t * 1.7 + p.id + i) * 0.1;
    if (k === 'sun') { c.save(); c.translate(bx, by); c.scale(s, 1); c.rotate(-0.35 + flap); c.fillStyle = '#1f5a35'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(U * 0.6, -U * 0.95, U * 1.9, -U * 0.7, U * 2.2, U * 0.25); c.bezierCurveTo(U * 1.5, U * 0.35, U * 0.7, U * 0.5, 0, 0); c.fill(); c.fillStyle = '#4c9a45'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(U * 0.6, -U * 0.95, U * 1.9, -U * 0.7, U * 2.2, U * 0.25); c.bezierCurveTo(U * 1.5, -U * 0.1, U * 0.8, -U * 0.1, 0, 0); c.fill(); c.restore(); }
    else { c.fillStyle = k === 'wheat' ? '#c9922f' : k === 'barley' ? '#a3ad7c' : '#4c8740'; c.beginPath(); c.moveTo(bx, by + U * 0.12); c.quadraticCurveTo(bx + s * U * 0.7, by - U * (0.75 + flap), bx + s * U * 1.35, by + U * (0.2 + flap)); c.quadraticCurveTo(bx + s * U * 0.65, by - U * (0.45 + flap), bx, by - U * 0.05); c.fill(); }
  }
  if (tone) return at;
  const name = p.limp && k !== 'sun' ? `${k}-spent` : k, a = art[name] ?? art.wheat, [tx, ty] = at(0.93), turn = k === 'sun' || k === 'clock' ? hx / (tall + 1) * 0.8 : Math.atan2(X + hx - tx, -(Y - hy - ty)), big = 1 + glow * 0.14;
  c.save(); c.translate(X + hx, Y - hy); c.rotate(turn); c.scale(big, big);
  if (glow) { c.globalAlpha = glow * 0.5; c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(0, k === 'wheat' || k === 'barley' ? -U * 0.3 : 0, U * (k === 'sun' ? 2.2 : 1.25), 0, 7); c.fill(); c.globalAlpha = 1; }
  c.drawImage(a.c, -a.ax * U, -a.ay * U, a.w * U, a.h * U); c.restore();
  return at;
}
/** The tree at the end of a field: a branch to land on, and a ball of woven grass with the family in it. */
export function oak(c, P, X, Y, U, t, happy) {
  const bark = ['#3a2a26', '#6e4e38'], leaf = [mix(P.leaf, '#0c1a18', 0.55), mix(P.leaf, '#0f2a1c', 0.25), mix(P.leaf, '#f5f0a0', 0.18)];
  const blobs = [[-1, 13.6, 2.6], [2.2, 15.4, 3.4], [5.4, 14, 3.2], [7.6, 11.6, 2.8], [3.4, 12, 3], [0.6, 11.6, 1.9]];
  c.fillStyle = leaf[0]; for (const [x, y, r] of blobs) { c.beginPath(); c.arc(X + x * U, Y - y * U + r * U * 0.12, r * U * 1.06, 0, 7); c.fill(); }
  c.fillStyle = bark[0]; c.beginPath(); c.moveTo(X + 2.2 * U, Y + 4); c.bezierCurveTo(X + 3.2 * U, Y - 4 * U, X + 2.8 * U, Y - 7 * U, X + 2.6 * U, Y - 12 * U); c.lineTo(X + 4.6 * U, Y - 12 * U); c.bezierCurveTo(X + 4.8 * U, Y - 6 * U, X + 5 * U, Y - 3 * U, X + 6.4 * U, Y + 4); c.fill();
  c.strokeStyle = bark[1]; c.lineWidth = U * 0.16; for (const d of [0.5, 1.1]) { c.beginPath(); c.moveTo(X + (2.5 + d) * U, Y - U * 0.5); c.bezierCurveTo(X + (3 + d) * U, Y - 4 * U, X + (2.6 + d) * U, Y - 7 * U, X + (2.5 + d) * U, Y - 10 * U); c.stroke(); }
  c.strokeStyle = bark[0]; c.lineCap = 'round'; c.lineWidth = U * 0.5; c.beginPath(); c.moveTo(X + 3.4 * U, Y - 7.4 * U); c.quadraticCurveTo(X + 1.6 * U, Y - 8.4 * U, X - 1.1 * U, Y - 8 * U); c.stroke(); c.strokeStyle = bark[1]; c.lineWidth = U * 0.14; c.beginPath(); c.moveTo(X + 3 * U, Y - 7.75 * U); c.quadraticCurveTo(X + 1.5 * U, Y - 8.6 * U, X - 1 * U, Y - 8.15 * U); c.stroke();
  blobs.forEach(([x, y, r], i) => { const s = Math.sin(t * 1.3 + i) * U * 0.06; c.fillStyle = leaf[1]; c.beginPath(); c.arc(X + x * U + s, Y - y * U, r * U * 0.94, 0, 7); c.fill(); });
  c.fillStyle = leaf[2]; blobs.forEach(([x, y, r], i) => { const s = Math.sin(t * 1.3 + i) * U * 0.06; for (let k = 0; k < 9; k++) { const a = 2.2 + k * 0.36, q = r * (0.35 + ((k * 7 + i * 3) % 5) * 0.12); c.beginPath(); c.ellipse(X + (x + Math.cos(a) * q) * U + s, Y - (y + Math.sin(a) * q) * U, U * 0.36, U * 0.2, a, 0, 7); c.fill(); } });
  // the nest
  const nx = X + 1.9 * U, ny = Y - 6.4 * U + Math.sin(t * 1.6) * U * 0.05, R = U * 1.15;
  c.strokeStyle = '#8a5f27'; c.lineWidth = U * 0.1; c.beginPath(); c.moveTo(nx, ny - R); c.lineTo(nx - U * 0.1, Y - 8.1 * U); c.stroke();
  c.fillStyle = '#8a5a22'; c.beginPath(); c.arc(nx, ny, R, 0, 7); c.fill(); c.strokeStyle = '#d9a648'; c.lineWidth = U * 0.07; for (let i = 0; i < 12; i++) { const a = i * 0.52; c.beginPath(); c.ellipse(nx, ny, R * (0.96 - (i % 3) * 0.1), R * (0.4 + (i % 4) * 0.15), a, 0.2, 2.6); c.stroke(); } c.strokeStyle = '#f6d47c'; c.lineWidth = U * 0.045; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(nx, ny, R * 0.98, R * (0.3 + (i % 5) * 0.14), i * 0.7 + 0.3, 3.3, 4.8); c.stroke(); }
  c.fillStyle = '#2d1a12'; c.beginPath(); c.ellipse(nx - U * 0.2, ny + U * 0.05, U * 0.62, U * 0.55, 0, 0, 7); c.fill();
  [[-0.5, 0.14, 0], [0.12, 0.2, 1.3], [-0.2, -0.16, 2.2]].forEach(([dx, dy, ph]) => { const up = happy ? Math.abs(Math.sin(t * 7 + ph)) * 0.16 : 0, x = nx + dx * U, y = ny + (dy - up) * U, q = U * 0.23; c.fillStyle = '#c9743a'; c.beginPath(); c.arc(x - q * 0.7, y - q * 0.75, q * 0.55, 0, 7); c.arc(x + q * 0.7, y - q * 0.75, q * 0.55, 0, 7); c.arc(x, y, q, 0, 7); c.fill(); c.fillStyle = '#fff0dc'; c.beginPath(); c.ellipse(x, y + q * 0.45, q * 0.6, q * 0.45, 0, 0, 7); c.fill(); c.fillStyle = '#1d1218'; c.beginPath(); c.arc(x - q * 0.4, y - q * 0.05, q * 0.16, 0, 7); c.arc(x + q * 0.4, y - q * 0.05, q * 0.16, 0, 7); c.fill(); c.fillStyle = '#e8867f'; c.beginPath(); c.arc(x, y + q * 0.25, q * 0.13, 0, 7); c.fill(); });
}
