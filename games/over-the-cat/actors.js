// Who is on the couch: the cat, two socks, a ball of wool, and what was lost between the cushions. Drawn in the world's units, standing at y = 0.
const { sin, cos, PI, min, max, abs, hypot, atan2 } = Math, TAU = PI * 2;
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => min(b, max(a, v));
const rnd = (n) => { const s = sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };
const ell = (c, x, y, rx, ry, t = 0) => { c.beginPath(); c.ellipse(x, y, max(0.1, rx), max(0.1, ry), t, 0, 7); };

export const FUR = '#e3924b', FURD = '#b5622c', FURL = '#f7b873', CREAM = '#fff0d8', LINE = '#4a2418';
/** An outline with tufts: points of a curve, and between them hairs that lie down and out. */
function furry(c, pts, long, seed, sway = 0) {
  c.beginPath(); c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy) || 1, k = long * (0.45 + rnd(i + seed) * 0.8), nx = dy / l, ny = -dx / l; c.quadraticCurveTo(x0 + dx * 0.3 + nx * k * 0.5, y0 + dy * 0.3 + ny * k * 0.5, mix(x0, x1, 0.62) + nx * k + sway, mix(y0, y1, 0.62) + ny * k + k * 0.35); c.quadraticCurveTo(mix(x0, x1, 0.8) + nx * k * 0.2, mix(y0, y1, 0.8) + ny * k * 0.2, x1, y1); }
}
const bez = (a, b, c1, d, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c1[k] + t * t * t * d[k]); });

/**
 * look: { x, y } where her eyes go, from -1 to 1. awake 0 to 1, cross 0 to 1, wide 0 to 1 (pupils), arm: { side, x, y, k } a paw on its way, t: seconds, jig: a wobble, hour: how lit
 */
export function drawCat(c, q, { look, awake, cross, wide, arm, t, jig = 0, ear = [0, 0], sleepy = true, wiggle = 0, fly = 0 }) {
  const { bw, bh, hy, hr, cw, lean } = q, paw = max(q.paw, fly), puff = 1 + fly * 1.8, breath = sin(t * 1.7) * 0.012 * (awake > 0.5 ? 0.6 : 1.3);
  c.save(); c.scale(1 + jig * 0.05 - breath * 0.4, 1 - jig * 0.07 + breath); if (wiggle) c.translate(sin(t * 34) * 5 * wiggle, 0);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // tail, along the seat behind her and round to the front
  const flick = sin(t * (cross ? 7 : 1.3)) * (cross ? 34 : 14), tx = bw + 52, T = [[bw * 0.6, -26], [bw + 60, -20], [bw + 76, -86 - flick * 0.4], [bw + 34 + flick * 0.7, -128 - flick * 0.3]];
  for (const [w, col] of [[48 + fly * 26, LINE], [42 + fly * 26, FURD]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...T[0]); c.bezierCurveTo(...T[1], ...T[2], ...T[3]); c.stroke(); }
  c.strokeStyle = FUR; c.lineWidth = 42 + fly * 24; const tail = bez(...T, 14); for (let i = 0; i < 14; i++) if (i % 4 !== 2) { c.beginPath(); c.moveTo(...tail[i]); c.lineTo(...tail[i + 1]); c.lineCap = i % 4 === 1 || i === 13 ? 'round' : 'butt'; c.stroke(); } c.lineCap = 'round'; c.fillStyle = CREAM; ell(c, T[3][0], T[3][1], 21, 21); c.fill();
  // body
  const side = (s) => bez([s * bw * 0.98, -6], [s * bw * 1.12, -bh * 0.74], [s * cw * 1.5, -bh * 1.03], [0, -bh * 1.03], 17), L = side(-1), R = side(1).reverse(), foot = bez([bw * 0.98, -6], [bw * 0.8, 15], [-bw * 0.8, 15], [-bw * 0.98, -6], 8), body = [...L, ...R.slice(1), ...foot.slice(1)];
  c.fillStyle = LINE; furry(c, body.map(([x, y]) => [x * 1.012, y - 2]), 15 * puff, 1); c.closePath(); c.fill();
  furry(c, body, 12 * puff, 1); c.closePath(); const g = c.createLinearGradient(-bw, -bh, bw * 0.6, 0); g.addColorStop(0, FUR); g.addColorStop(0.5, '#e99b54'); g.addColorStop(1, FURD); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(120,56,30,.32)'; c.fillRect(-bw * 1.2, -34, bw * 2.4, 40); c.strokeStyle = FURD; c.globalAlpha = 0.75;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = 0.22 + i * 0.2, y = -bh * k, x = s * bw * (1.04 - k * 0.42); c.lineWidth = 15 - i * 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * bw * 0.2, y - 8, x - s * bw * (0.34 - i * 0.02), y + 16); c.stroke(); }
  c.globalAlpha = 1; const bib = c.createLinearGradient(0, -bh, 0, 0); bib.addColorStop(0, CREAM); bib.addColorStop(1, '#f0cfa4'); c.fillStyle = bib; furry(c, [...bez([-cw * 0.42, -bh * 1.05], [-cw * 1.0, -bh * 0.6], [-cw * 0.9, -bh * 0.1], [0, -8], 9), ...bez([0, -8], [cw * 0.9, -bh * 0.1], [cw * 1.0, -bh * 0.6], [cw * 0.42, -bh * 1.05], 9)], -9, 5); c.closePath(); c.fill(); c.restore();
  // hind toes
  const sitting = clamp((bh - 150) / 100, 0, 1); if (fly > 0.05) for (const s of [-1, 1]) { const ex = s * (bw * 0.7 + 60 * fly), ey = 36 * fly; for (const [w, col] of [[53, LINE], [46, FUR]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(s * bw * 0.6, -40); c.lineTo(ex, ey); c.stroke(); } toes(c, ex, ey, 30, 26, CREAM); }
  if (sitting > 0.05 && fly < 0.3) for (const s of [-1, 1]) toes(c, s * (bw - 34), -12, 40 * sitting + 6, 20, FUR);
  // front legs: under her, straight, or up in the air
  for (const s of [-1, 1]) {
    const busy = arm && arm.k > 0 && arm.side === s, sx = s * mix(40, 72, paw), sy = -bh * mix(mix(0.3, 0.55, sitting), 0.8, paw), wave = sin(t * 5 + s) * 12 * paw; let ex = s * mix(44, 132, paw), ey = mix(-17, -bh - 6 + wave, paw);
    if (busy) { const k = sin(arm.k * PI); ex = mix(ex, arm.x, k); ey = mix(ey, arm.y, k); }
    const mxx = (sx + ex) / 2 + s * (paw * 22 + (busy ? 18 : 0)), my = (sy + ey) / 2 + paw * 26;
    for (const [w, col] of [[53, LINE], [46, '#ec9f58']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mxx, my, ex, ey); c.stroke(); }
    if (paw > 0.5 || busy) { ell(c, ex, ey, 31, 30); c.fillStyle = LINE; c.fill(); ell(c, ex, ey, 27, 26); c.fillStyle = CREAM; c.fill(); c.fillStyle = '#e88f86'; ell(c, ex, ey + 6, 11, 9); c.fill(); for (const a of [-0.8, -0.27, 0.27, 0.8]) { ell(c, ex + sin(a) * 17, ey - cos(a) * 15 + 1, 4.6, 5.4); c.fill(); } } else toes(c, ex, ey + 3, 32, 19, CREAM);
  }
  // head
  c.save(); c.translate(lean * 24, -hy); c.rotate(lean * 0.09 + (sleepy ? sin(t * 0.8) * 0.015 : 0)); const r = hr;
  for (const s of [-1, 1]) { c.save(); c.translate(s * r * 0.62, -r * 0.62); c.rotate(s * (0.12 + cross * 0.75) + (ear[s < 0 ? 0 : 1] ?? 0) * s); c.beginPath(); c.moveTo(-r * 0.4, r * 0.22); c.quadraticCurveTo(-r * 0.26, -r * 0.5, s * r * 0.14, -r * 0.84); c.quadraticCurveTo(r * 0.3, -r * 0.44, r * 0.4, r * 0.22); c.closePath(); c.fillStyle = FUR; c.fill(); c.strokeStyle = LINE; c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(-r * 0.2, r * 0.1); c.quadraticCurveTo(-r * 0.12, -r * 0.34, s * r * 0.1, -r * 0.56); c.quadraticCurveTo(r * 0.18, -r * 0.3, r * 0.22, r * 0.1); c.closePath(); c.fillStyle = '#e88f86'; c.fill(); c.restore(); }
  const ring = Array.from({ length: 33 }, (_, i) => { const a = PI * 0.5 + (i / 32) * TAU, cheek = 1 + 0.13 * max(0, sin(a)) * abs(cos(a)) * 2; return [cos(a) * r * 1.14 * cheek, sin(a) * r * 0.95]; });
  c.fillStyle = LINE; furry(c, ring.map(([x, y]) => [x * 1.05, y * 1.05]), 7, 9); c.fill(); furry(c, ring, 8, 9); const hg = c.createLinearGradient(0, -r, 0, r); hg.addColorStop(0, '#f0a45c'); hg.addColorStop(1, FUR); c.fillStyle = hg; c.fill();
  c.strokeStyle = FURD; c.lineWidth = r * 0.12; for (const [a, b, d, e] of [[0, -0.92, 0, -0.56], [-0.27, -0.88, -0.2, -0.58], [0.27, -0.88, 0.2, -0.58], [-1.1, -0.1, -0.82, -0.06], [1.1, -0.1, 0.82, -0.06], [-1.12, 0.2, -0.86, 0.17], [1.12, 0.2, 0.86, 0.17]]) { c.beginPath(); c.moveTo(a * r, b * r); c.lineTo(d * r, e * r); c.stroke(); }
  c.fillStyle = CREAM; ell(c, 0, r * 0.46, r * 0.52, r * 0.36); c.fill(); for (const s of [-1, 1]) { ell(c, s * r * 0.2, r * 0.33, r * 0.28, r * 0.22); c.fill(); }
  for (const s of [-1, 1]) {
    const ex = s * r * 0.45, ey = -r * 0.1, open = awake;
    if (open < 0.12) { c.strokeStyle = LINE; c.lineWidth = r * 0.07; c.beginPath(); c.arc(ex, ey - r * 0.08, r * 0.2, 0.25, PI - 0.25); c.stroke(); continue; }
    c.save(); ell(c, ex, ey, r * 0.27, r * 0.27 * min(1, open)); c.fillStyle = cross > 0.5 ? '#f3f06a' : '#c9e37a'; c.fill(); c.clip(); const pw = r * mix(0.09, 0.22, wide) * (1 - cross * 0.4); c.fillStyle = '#15120f'; ell(c, ex + look.x * r * 0.12, ey + look.y * r * 0.1, pw, r * mix(0.22, 0.225, wide)); c.fill(); c.fillStyle = '#fff'; ell(c, ex + look.x * r * 0.12 + r * 0.06, ey + look.y * r * 0.1 - r * 0.1, r * 0.055, r * 0.055); c.fill(); if (cross > 0.2) { c.fillStyle = '#e39850'; c.beginPath(); c.moveTo(ex - s * r * 0.36, ey - r * (0.12 + 0.18 * cross) + r * 0.36 * cross); c.lineTo(ex + s * r * 0.36, ey - r * 0.3); c.lineTo(ex + s * r * 0.36, ey - r * 0.6); c.lineTo(ex - s * r * 0.36, ey - r * 0.6); c.fill(); } c.restore();
    c.strokeStyle = LINE; c.lineWidth = r * 0.055; ell(c, ex, ey, r * 0.27, r * 0.27 * min(1, open)); c.stroke(); if (cross > 0.3) { c.lineWidth = r * 0.085; c.beginPath(); c.moveTo(ex - s * r * 0.28, ey - r * 0.02); c.lineTo(ex + s * r * 0.24, ey - r * 0.3); c.stroke(); }
  }
  c.fillStyle = '#d9696a'; c.beginPath(); c.moveTo(-r * 0.11, r * 0.17); c.quadraticCurveTo(0, r * 0.12, r * 0.11, r * 0.17); c.quadraticCurveTo(r * 0.04, r * 0.3, 0, r * 0.3); c.quadraticCurveTo(-r * 0.04, r * 0.3, -r * 0.11, r * 0.17); c.fill();
  c.strokeStyle = LINE; c.lineWidth = r * 0.045; c.beginPath(); c.moveTo(0, r * 0.3); c.lineTo(0, r * 0.38); if (fly > 0.3) { c.save(); ell(c, 0, r * 0.52, r * 0.15, r * 0.2 * fly); c.fillStyle = '#7a2434'; c.fill(); c.restore(); c.beginPath(); c.moveTo(0, r * 0.3); c.lineTo(0, r * 0.36); } const m = cross > 0.5 ? -0.05 : 0.1; c.moveTo(-r * 0.24, r * 0.4); c.quadraticCurveTo(-r * 0.1, r * (0.42 + m), 0, r * 0.38); c.quadraticCurveTo(r * 0.1, r * (0.42 + m), r * 0.24, r * 0.4); c.stroke();
  c.strokeStyle = 'rgba(255,248,232,.85)'; c.lineWidth = 2.6; for (const s of [-1, 1]) for (const a of [-0.13, 0.02, 0.18]) { c.beginPath(); c.moveTo(s * r * 0.4, r * (0.32 + a * 0.4)); c.quadraticCurveTo(s * r * 0.95, r * (0.24 + a), s * r * 1.5, r * (0.3 + a * 2.2) + sin(t * 2 + a * 9) * 3); c.stroke(); }
  c.restore(); c.restore();
}
function toes(c, x, y, rx, ry, col) { ell(c, x, y, rx + 3.5, ry + 3.5); c.fillStyle = LINE; c.fill(); ell(c, x, y, rx, ry); c.fillStyle = col; c.fill(); c.strokeStyle = LINE; c.lineWidth = 3; for (const s of [-0.3, 0.3]) { c.beginPath(); c.moveTo(x + rx * s, y + ry * 0.1); c.lineTo(x + rx * s * 1.1, y + ry * 0.85); c.stroke(); } }

export const SOCKS = [
  { name: 'Red', main: '#f2503f', other: '#fff1dc', deep: '#a32a2a', toe: '#fff1dc', pattern: 'stripes', thread: '#ff6a55' },
  { name: 'Blue', main: '#3f9bf0', other: '#ffe27a', deep: '#1f569c', toe: '#ffe27a', pattern: 'dots', thread: '#5cb4ff' },
];
/**
 * A sock, standing at (0, 0). head: where its head is from there. sq: squash, - is long. bend: how far its middle lags. mouth, glum 0 to 1. look: { x, y }.
 */
export function drawSock(c, i, { head, face, sq = 0, bend = 0, mouth = 0, glum = 0, glee = 0, look = { x: 0, y: 0 }, turn = 0, t = 0, blink = 0, walk = 0 }) {
  const S = SOCKS[i], N = 16, hx = head.x, hy = head.y + sq * 22, wide = 1 + sq * 0.2, long = hypot(hx, hy), thin = clamp(92 / max(60, long), 0.6, 1.12), pts = [];
  const mx = hx * 0.35 + bend, my = hy * 0.55;
  for (let k = 0; k <= N; k++) { const u = k / N, v = 1 - u, x = 2 * u * v * mx + u * u * hx, y = 2 * u * v * my + u * u * hy, dx = 2 * v * mx + 2 * u * (hx - mx), dy = 2 * v * my + 2 * u * (hy - my), l = hypot(dx, dy) || 1, r = (u < 0.16 ? mix(43, 34, u / 0.16) : mix(34, 38, (u - 0.16) / 0.84)) * wide * (u < 0.16 ? 1 : thin); pts.push([x, y, (dy / l) * r, (-dx / l) * r]); }
  const slab = (a, b, col, grow = 0) => { c.beginPath(); for (let k = a; k <= b; k++) { const [x, y, nx, ny] = pts[k], g = 1 + grow / 36; c.lineTo(x + nx * g, y + ny * g); } for (let k = b; k >= a; k--) { const [x, y, nx, ny] = pts[k], g = 1 + grow / 36; c.lineTo(x - nx * g, y - ny * g); } c.closePath(); c.fillStyle = col; c.fill(); };
  c.lineJoin = 'round'; c.lineCap = 'round'; slab(0, N, S.deep, 4); c.strokeStyle = S.deep; c.lineWidth = 7; c.stroke(); slab(0, N, S.main);
  if (S.pattern === 'stripes') for (let k = 4; k < N; k += 4) slab(k, min(N, k + 2), S.other); else for (let k = 4; k < N; k += 3) { const [x, y, nx, ny] = pts[k]; c.fillStyle = S.other; for (const s of k % 2 ? [-0.55, 0.1, 0.75] : [-0.8, -0.2, 0.42]) { ell(c, x + nx * s, y + ny * s, 6.2, 6.2); c.fill(); } }
  slab(0, 2, S.other); c.strokeStyle = S.deep; c.globalAlpha = 0.4; c.lineWidth = 3; for (let k = -3; k <= 3; k++) { const a = pts[0], b = pts[2], s = k / 3.6; c.beginPath(); c.moveTo(a[0] + a[2] * s, a[1] + a[3] * s); c.lineTo(b[0] + b[2] * s, b[1] + b[3] * s); c.stroke(); } c.globalAlpha = 1;
  // the shaded side
  c.beginPath(); for (let k = 0; k <= N; k++) { const [x, y, nx, ny] = pts[k]; c.lineTo(x + nx * (face > 0 ? -1 : 1), y + ny * (face > 0 ? -1 : 1)); } for (let k = N; k >= 0; k--) { const [x, y, nx, ny] = pts[k]; c.lineTo(x + nx * (face > 0 ? -0.45 : 0.45), y + ny * (face > 0 ? -0.45 : 0.45)); } c.closePath(); c.fillStyle = 'rgba(20,10,40,.2)'; c.fill();
  // the head: a toe that has learnt to look at things
  c.save(); c.translate(hx, hy); c.rotate(turn); c.scale(face * (1 + sq * 0.12), 1 - sq * 0.14); const m = clamp(mouth, 0, 1), jaw = m * 0.42;
  const shape = (g) => { c.beginPath(); c.moveTo(-40 - g, 4); c.bezierCurveTo(-46 - g, -44 - g, 14, -52 - g, 40, -40 - g * 0.8); c.bezierCurveTo(70 + g, -28, 72 + g, 0, 60 + g, 6 - jaw * 16); c.lineTo(8, 10); c.lineTo(56 + g, 12 + jaw * 40); c.bezierCurveTo(56 + g, 34 + jaw * 40 + g, 20, 44 + jaw * 12 + g, -6, 42 + g); c.bezierCurveTo(-34 - g, 40 + g, -42 - g, 26, -40 - g, 4); c.closePath(); };
  shape(4); c.fillStyle = S.deep; c.fill(); shape(0); c.fillStyle = S.main; c.fill(); c.save(); c.clip(); c.fillStyle = S.toe; c.beginPath(); c.moveTo(38, -70); c.quadraticCurveTo(24, -10, 40, 70 + jaw * 40); c.lineTo(110, 90); c.lineTo(110, -70); c.fill(); if (S.pattern === 'stripes') { c.fillRect(-26, -70, 13, 140); } else { for (const [x, y] of [[-26, 2], [-10, 26], [-12, -16], [14, 20], [-30, 28]]) { ell(c, x, y, 6.2, 6.2); c.fill(); } } c.fillStyle = 'rgba(255,255,255,.18)'; ell(c, 10, -46, 46, 16, -0.05); c.fill(); c.fillStyle = 'rgba(20,10,40,.16)'; ell(c, 4, 46 + jaw * 30, 66, 20); c.fill(); c.restore();
  if (m > 0.05) { c.beginPath(); c.moveTo(60, 6 - jaw * 16); c.lineTo(8, 10); c.lineTo(56, 12 + jaw * 40); c.quadraticCurveTo(64, 10, 60, 6 - jaw * 16); c.fillStyle = '#5a1430'; c.fill(); ell(c, 44, 14 + jaw * 26, 15, 6 + jaw * 6, 0.35); c.fillStyle = '#ff8f98'; c.fill(); }
  c.strokeStyle = S.deep; c.lineWidth = 4.5; c.beginPath(); if (m <= 0.05) { c.moveTo(62, glum > 0.3 ? 16 : 6); c.quadraticCurveTo(34, glum > 0.3 ? 4 : 16, 10, glum > 0.3 ? 12 : 8); } else { c.moveTo(61, 6 - jaw * 16); c.lineTo(8, 10); c.lineTo(57, 12 + jaw * 40); } c.stroke();
  // eyes
  for (const [ex, ey, q] of [[2, -36, 18], [32, -35, 17]]) { ell(c, ex, ey, q + 3.5, q + 3.5); c.fillStyle = S.deep; c.fill(); ell(c, ex, ey, q, q); c.fillStyle = '#fffdf6'; c.fill(); const shut = max(blink, glee > 0.5 ? 1 : 0); if (shut > 0.5) { ell(c, ex, ey, q, q); c.fillStyle = S.main; c.fill(); c.strokeStyle = S.deep; c.lineWidth = 4.5; c.beginPath(); if (glee > 0.5) c.arc(ex, ey + 6, q * 0.6, PI + 0.2, -0.2); else { c.moveTo(ex - q * 0.6, ey); c.lineTo(ex + q * 0.6, ey); } c.stroke(); continue; }
    c.fillStyle = '#1b1524'; ell(c, ex + look.x * face * 7.5, ey + look.y * 7.5, 9, 9.5); c.fill(); c.fillStyle = '#fff'; ell(c, ex + look.x * face * 7.5 + 3, ey + look.y * 7.5 - 4, 3, 3); c.fill(); if (glum > 0.3) { c.save(); ell(c, ex, ey, q, q); c.clip(); c.fillStyle = S.main; c.fillRect(ex - q, ey - q, q * 2, q * 0.95); c.restore(); } }
  // three loose threads
  c.strokeStyle = S.deep; c.lineWidth = 4; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(-22 + k * 5, -40 - k * 3); c.quadraticCurveTo(-34 + k * 5 - bend * 0.2 * face, -62 - k * 5, -44 + k * 13 - bend * 0.35 * face + sin(t * 3 + k) * 3, -70 - k * 5); c.stroke(); }
  c.restore();
}

export function drawBall(c, r, turn, thread, glow = 0) {
  c.fillStyle = '#5d4436'; ell(c, 0, 0, r + 4, r + 4); c.fill(); const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0, '#fffdf2'); g.addColorStop(0.6, '#fbe9c4'); g.addColorStop(1, '#dcb98a'); c.fillStyle = g; ell(c, 0, 0, r, r); c.fill();
  c.save(); ell(c, 0, 0, r, r); c.clip(); c.rotate(turn); c.lineWidth = max(2, r * 0.075); for (const [a, n, col] of [[0.2, 5, 'rgba(176,128,82,.75)'], [1.75, 5, thread ?? 'rgba(176,128,82,.75)'], [-0.9, 4, 'rgba(176,128,82,.55)']]) { c.save(); c.rotate(a); c.strokeStyle = col; for (let i = 0; i < n; i++) { const q = -0.75 + (i / (n - 1)) * 1.5; c.beginPath(); c.ellipse(0, q * r * 0.9 - r * 0.32, r * 1.1, r * 0.42, 0, 0.1, PI - 0.1); c.stroke(); } c.restore(); } c.restore();
  if (glow) { c.globalCompositeOperation = 'screen'; const q = c.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.6); q.addColorStop(0, `rgba(255,240,200,${0.6 * glow})`); q.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = q; ell(c, 0, 0, r * 2.6, r * 2.6); c.fill(); c.globalCompositeOperation = 'source-over'; }
}

const HUES = ['#e86aa0', '#8fd06a', '#f2c53d', '#a98af0'];
export const balloonHue = (i) => HUES[i % 4];
/** What came up from between the cushions. k is how far it has come up. */
export function drawThing(c, th, t) {
  const k = th.up, out = 1 - (1 - k) ** 3 * (1 + 2.4 * k);
  if (th.k === 'spring') { const b = th.boing, h = 46 * out + sin(b * 26) * 22 * b, n = 5; c.lineCap = 'round'; for (const [w, col] of [[11, '#33404c'], [6, '#d6e2ea']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-30, 2); for (let i = 0; i < n; i++) { const y0 = -(i / n) * h, y1 = -((i + 1) / n) * h, s = i % 2 ? -1 : 1; c.quadraticCurveTo(s * 46, (y0 + y1) / 2 + 2, s * 26, y1); } c.stroke(); } c.fillStyle = 'rgba(16,28,38,.5)'; ell(c, 0, 4, 44, 9); c.fill(); }
  if (th.k === 'remote') { const hop = th.hop > 0 ? sin((th.hop / 0.7) * PI) : 0; c.save(); c.translate(0, -14 * out + (1 - out) * 40); c.rotate(-0.07 + hop * 0.4); for (const [g, col] of [[4, '#15181f'], [0, '#3b414d']]) { c.fillStyle = col; c.beginPath(); c.roundRect(-70 - g, -14 - g, 140 + g * 2, 30 + g * 2, 13); c.fill(); } c.fillStyle = '#59616f'; c.beginPath(); c.roundRect(-66, -12, 132, 12, 8); c.fill(); const pulse = 0.6 + 0.4 * sin(t * 5); c.fillStyle = '#ff5a4a'; ell(c, -48, 0, 9, 8); c.fill(); c.globalAlpha = 0.4 * pulse; ell(c, -48, 0, 17, 15); c.fill(); c.globalAlpha = 1; for (const [i, col] of ['#ffd24a', '#6fd08a', '#5cb4ff', '#c9d2de', '#c9d2de'].entries()) { c.fillStyle = col; c.beginPath(); c.roundRect(-26 + i * 18, -7, 12, 13, 4); c.fill(); } c.restore(); }
  if (th.k === 'mouse') { c.save(); if (th.way < 0) c.scale(-1, 1); const f = th.flat > 0 ? 0.55 : 1, hop = abs(sin(t * 16)) * (th.run > 0 ? 7 : 2); c.translate(0, (1 - out) * 40 - hop); c.scale(1 + (1 - f) * 0.5, f); c.strokeStyle = '#d97a8c'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-36, -12); c.bezierCurveTo(-58, -10, -60, -34 + sin(t * 12) * 6, -80, -24); c.stroke(); c.fillStyle = '#3f3a48'; c.beginPath(); c.moveTo(-42, 0); c.bezierCurveTo(-50, -58, 20, -60, 52, -8); c.quadraticCurveTo(52, 2, 40, 2); c.closePath(); c.fill(); c.fillStyle = '#c4bccb'; c.beginPath(); c.moveTo(-37, -3); c.bezierCurveTo(-44, -52, 18, -53, 46, -9); c.quadraticCurveTo(46, -2, 38, -2); c.closePath(); c.fill(); for (const [x, y] of [[4, -40], [20, -38]]) { ell(c, x, y, 13, 13); c.fillStyle = '#3f3a48'; c.fill(); ell(c, x, y, 9, 9); c.fillStyle = '#f0a9b4'; c.fill(); } c.fillStyle = '#17121c'; ell(c, 30, -18, 4, 5); c.fill(); ell(c, 50, -8, 5, 5); c.fill(); c.save(); c.translate(-14, -42); c.rotate(t * 7); c.strokeStyle = '#e8c25a'; c.lineWidth = 6; c.beginPath(); c.ellipse(-9, 0, 8, 5, 0, 0, 7); c.moveTo(18, 0); c.ellipse(9, 0, 8, 5, 0, 0, 7); c.stroke(); c.restore(); c.fillStyle = '#3f3a48'; for (const x of [-22, 24]) { ell(c, x, 0, 9, 9); c.fill(); } c.restore(); }
  if (th.k === 'balloon' && th.gone <= 0) { const col = HUES[th.hue % 4], tilt = clamp(th.vx * 0.0012, -0.4, 0.4); c.save(); c.rotate(tilt); c.scale(max(0.1, out), max(0.1, out)); c.strokeStyle = 'rgba(255,248,232,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 62); c.bezierCurveTo(sin(t * 2) * 14, 90, -sin(t * 2.3) * 14, 118, sin(t * 1.7) * 10, 150); c.stroke(); ell(c, 0, 0, 54, 62); c.fillStyle = 'rgba(40,20,50,.55)'; c.fill(); ell(c, 0, 0, 50, 58); c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(40,10,60,.18)'; ell(c, 10, 18, 38, 38); c.fill(); c.fillStyle = col; ell(c, 4, 8, 40, 40); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, -20, -26, 9, 16, 0.5); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(-9, 68); c.lineTo(9, 68); c.lineTo(0, 56); c.fill(); c.restore(); }
}
/** A bowl of popcorn, on the arm. */
export function drawBowl(c, jig, full) { c.save(); c.rotate(sin(jig * 20) * 0.14 * jig); for (let i = 0; i < 15; i++) { const x = -34 + (i % 6) * 13.5 + (i > 5 ? 5 : 0), y = -46 - (i > 5 ? 11 : 0) - (i > 10 ? 9 : 0); if (i > 11 && !full) continue; corn(c, x, y, 9.5, i); } c.fillStyle = '#7e2f35'; c.beginPath(); c.moveTo(-50, -44); c.lineTo(50, -44); c.lineTo(33, 3); c.quadraticCurveTo(0, 8, -33, 3); c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = '#d9544d'; c.fillRect(-60, -44, 120, 60); c.fillStyle = '#fbead0'; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 27 - 7, -46); c.lineTo(i * 27 + 7, -46); c.lineTo(i * 18 + 5, 10); c.lineTo(i * 18 - 5, 10); c.fill(); } c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(6, -46, 60, 70); c.restore(); c.restore(); }
export function corn(c, x, y, r, i) { c.fillStyle = '#c98f45'; ell(c, x, y + 1.6, r * 1.02, r * 0.95); c.fill(); c.fillStyle = '#fff3d2'; for (let k = 0; k < 3; k++) { const a = i * 1.7 + k * 2.1; ell(c, x + cos(a) * r * 0.42, y + sin(a) * r * 0.36, r * 0.62, r * 0.58); c.fill(); } c.fillStyle = '#f2c76e'; ell(c, x, y, r * 0.24, r * 0.24); c.fill(); }
