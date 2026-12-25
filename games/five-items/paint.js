// How everything in the shop is drawn: flat poster colour, three tones a thing, no outlines. Each picture is drawn with
// the middle of its foot at 0,0; up the screen is up in the air. u is one metre in pixels.

const TAU = Math.PI * 2, LIFT = 0.8;
export const lift = LIFT;
export const ell = (c, x, y, rx, ry, fill, rot = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); c.fill(); };
export const poly = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
export const rect = (c, x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
export const shade = (hex, by) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(by < 0 ? v * (1 + by) : v + (255 - v) * by))); return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`; };
export const star = (c, x, y, r, points, fill, rot = 0, deep = 0.8) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < points * 2; i++) { const a = rot + (i / (points * 2)) * TAU, q = i % 2 ? r * deep : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };

/** Something round that stands up: foot, side in two tones, lid. */
const drum = (c, r, h, side, lid, dark = shade(side, -0.28)) => {
  const top = -h * LIFT; ell(c, 0, 0, r, r, side); rect(c, -r, top, r * 2, -top, side);
  c.fillStyle = dark; c.beginPath(); c.moveTo(r * 0.25, top); c.lineTo(r, top); c.lineTo(r, 0); c.ellipse(0, 0, r, r, 0, 0, Math.acos(0.25)); c.closePath(); c.fill();
  ell(c, 0, top, r, r, lid);
};
/** A ball of something: lit from the upper left, with a hard edge between light and dark. */
const globe = (c, r, y, col, dark = shade(col, -0.25)) => { ell(c, 0, y, r, r, dark); c.save(); c.beginPath(); c.arc(0, y, r, 0, TAU); c.clip(); ell(c, -r * 0.22, y - r * 0.2, r * 0.95, r * 0.95, col); c.restore(); };
/** A box turned any way: four feet, two heights. Only faces that look down the screen show. */
export const prism = (c, feet, z0, z1, top, front, dark, u) => {
  const n = feet.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = feet[i], [x1, y1] = feet[(i + 1) % n], nx = y1 - y0, ny = -(x1 - x0);
    if (ny <= 0.0001) continue;
    poly(c, [[x0 * u, y0 * u - z0 * u * LIFT], [x1 * u, y1 * u - z0 * u * LIFT], [x1 * u, y1 * u - z1 * u * LIFT], [x0 * u, y0 * u - z1 * u * LIFT]], nx > Math.abs(ny) * 0.35 ? dark : front);
  }
  if (top) poly(c, feet.map(([x, y]) => [x * u, y * u - z1 * u * LIFT]), top);
};
/** Corners of a w by l rectangle turned by a, the way round that prism wants. */
export const turned = (a, back, front, half, half2 = half) => { const f = [Math.cos(a), Math.sin(a)], s = [-f[1], f[0]], at = (p, q) => [f[0] * p + s[0] * q, f[1] * p + s[1] * q]; return [at(back, half), at(back, -half), at(front, -half2), at(front, half2)]; };
const hull = (pts) => { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())]; };

const TIN = [['#1d6fa8', '#f4efe2'], ['#d8472b', '#ffd23a'], ['#2c8a57', '#f4efe2'], ['#f0a31c', '#7a2a1a']], PACKS = [['#2f7fc1', '#ffffff'], ['#1aa6a0', '#fff4c9'], ['#e2574c', '#ffffff'], ['#5b61c9', '#ffd9e6']];
const CEREAL = [['#f2b01e', '#c8391f', '#ffffff'], ['#1f8a70', '#0f5c4b', '#ffd23a'], ['#e4572e', '#a5331a', '#fff1d0'], ['#3b56c4', '#26388a', '#ffffff']];
export const COATS = [['#2f6fb0', '#1d4a7c'], ['#3f8f5b', '#27633d'], ['#c98a2b', '#8f5f18'], ['#7d5ba6', '#553a78'], ['#4b5563', '#2f3743']];
const BLOCKS = ['#e23d2e', '#2766c9', '#f5b81c', '#24a05a'];

/** A flat box on edge: a cereal packet. way: along the row, fall: 0 standing to 1 flat. */
function packet(c, u, way, fall, v) {
  const [face, dark, spot] = CEREAL[v % 4], th = fall * Math.PI / 2, h = 0.85, wide = 0.29, thick = 0.2, cw = Math.cos(way), sw = Math.sin(way);
  const up = [cw * Math.sin(th), sw * Math.sin(th), Math.cos(th)], nor = [-cw * Math.cos(th), -sw * Math.cos(th), Math.sin(th)], ac = [-sw, cw, 0];
  const P = (a, q, d) => { const x = ac[0] * a + up[0] * q + nor[0] * d, y = ac[1] * a + up[1] * q + nor[1] * d, z = Math.max(0, up[2] * q + nor[2] * d); return [x * u, y * u - z * u * LIFT]; };
  const o = thick / 2, corners = []; for (const a of [-wide, wide]) for (const q of [0, h]) for (const d of [-o, o]) corners.push(P(a, q, d));
  poly(c, hull(corners), dark);
  const side = nor[1] + nor[2] > 0.05 ? o : -o;
  if (Math.abs(nor[1]) + nor[2] > 0.1) { poly(c, [P(-wide, 0, side), P(wide, 0, side), P(wide, h, side), P(-wide, h, side)], face); poly(c, [P(-wide * 0.66, h * 0.62, side), P(wide * 0.66, h * 0.62, side), P(wide * 0.66, h * 0.86, side), P(-wide * 0.66, h * 0.86, side)], spot); const m = P(0, h * 0.3, side); ell(c, m[0], m[1], u * 0.13, u * 0.11, spot); }
  if (up[2] > 0.25) poly(c, [P(-wide, h, -o), P(wide, h, -o), P(wide, h, o), P(-wide, h, o)], shade(face, 0.35));
}

export const THINGS = {
  tin(c, u, b) {
    const [col, band] = TIN[(b.v ?? 0) % 4], r = 0.2 * u;
    if (b.hit) { c.save(); c.rotate(b.a); rect(c, -0.21 * u, -r, 0.42 * u, r * 2, col); rect(c, -0.21 * u, r * 0.15, 0.42 * u, r * 0.85, shade(col, -0.28)); rect(c, -0.09 * u, -r, 0.18 * u, r * 2, band); rect(c, -0.24 * u, -r, 0.06 * u, r * 2, '#c9d1d6'); rect(c, 0.18 * u, -r, 0.06 * u, r * 2, '#8d99a1'); c.restore(); return; }
    drum(c, r, 0.42 * u, col, '#dfe5e8'); rect(c, -r, -0.25 * u, r * 2, 0.13 * u, band); c.strokeStyle = '#9aa7ae'; c.lineWidth = 0.035 * u; c.beginPath(); c.arc(0, -0.336 * u, r * 0.68, 0, TAU); c.stroke();
  },
  jar(c, u, b) { const col = ['#c8452f', '#d9a21b', '#7b3f8c', '#4f8f3a'][(b.v ?? 0) % 4]; if (b.hit) { c.save(); c.rotate(b.a); rect(c, -0.2 * u, -0.17 * u, 0.36 * u, 0.34 * u, col); rect(c, -0.2 * u, 0.04 * u, 0.36 * u, 0.13 * u, shade(col, -0.3)); rect(c, 0.14 * u, -0.15 * u, 0.09 * u, 0.3 * u, '#f3e6c4'); c.restore(); return; } drum(c, 0.17 * u, 0.42 * u, col, '#f3e6c4'); rect(c, -0.13 * u, -0.2 * u, 0.16 * u, 0.16 * u, '#fbf6e8'); },
  orange(c, u, b) { const r = 0.2 * u; globe(c, r, -r * 0.8, '#ff9a1f', '#dd6a0c'); ell(c, Math.cos(b.a) * r * 0.45, -r * 0.8 + Math.sin(b.a) * r * 0.45, r * 0.2, r * 0.2, '#2f7a37'); },
  cabbage(c, u, b) { const r = 0.29 * u, y = -r * 0.7; globe(c, r, y, '#8fc756', '#5a9a37'); c.save(); c.translate(0, y); c.rotate(b.a); c.strokeStyle = '#d8efb0'; c.lineWidth = 0.035 * u; c.lineCap = 'round'; for (const a of [-0.9, 0, 0.9]) { c.beginPath(); c.moveTo(-r * 0.7, 0); c.quadraticCurveTo(0, a * r * 0.5, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); c.stroke(); } c.restore(); },
  melon(c, u, b) { const r = 0.4 * u, y = -r * 0.8; globe(c, r, y, '#3f9a4a', '#22663a'); c.save(); c.beginPath(); c.arc(0, y, r, 0, TAU); c.clip(); c.translate(0, y); c.rotate(b.a); c.strokeStyle = '#1b5030'; c.lineWidth = 0.07 * u; for (const q of [-0.62, -0.2, 0.2, 0.62]) { c.beginPath(); c.ellipse(0, 0, Math.abs(q) * r, r, 0, q < 0 ? Math.PI / 2 : -Math.PI / 2, q < 0 ? Math.PI * 1.5 : Math.PI / 2); c.stroke(); } c.restore(); ell(c, -r * 0.4, y - r * 0.42, r * 0.16, r * 0.1, '#d9f2b8', -0.7); },
  shot(c, u, b) { THINGS.melon(c, u, b); },
  loaf(c, u, b) { c.save(); c.translate(0, -0.12 * u); c.rotate(b.a); ell(c, 0, 0.05 * u, 0.33 * u, 0.2 * u, '#8f4f1c'); ell(c, 0, -0.02 * u, 0.32 * u, 0.18 * u, '#d08a3a'); c.strokeStyle = '#f7dca6'; c.lineWidth = 0.05 * u; c.lineCap = 'round'; for (const q of [-0.15, 0, 0.15]) { c.beginPath(); c.moveTo((q - 0.04) * u, -0.11 * u); c.lineTo((q + 0.04) * u, 0.05 * u); c.stroke(); } c.restore(); },
  cake(c, u, b) { drum(c, 0.31 * u, (b.hit ? 0.2 : 0.36) * u, '#f7dfe0', b.hit ? '#e7a9b0' : '#fff6f2', '#dba9ad'); const y = -(b.hit ? 0.16 : 0.29) * u; for (let i = 0; i < 6; i++) { const a = b.a + (i / 6) * TAU; ell(c, Math.cos(a) * 0.2 * u, y + Math.sin(a) * 0.2 * u, 0.05 * u, 0.05 * u, '#8c1d2f'); } },
  sack(c, u, b) { if (b.hit) { c.save(); c.rotate(b.a * 0.2); ell(c, 0, 0, 0.55 * u, 0.38 * u, '#fbf7ec'); ell(c, 0.05 * u, -0.03 * u, 0.36 * u, 0.24 * u, '#d9c9a4'); c.restore(); return; } ell(c, 0, -0.02 * u, 0.43 * u, 0.36 * u, '#b79c69'); poly(c, [[-0.42 * u, 0], [-0.34 * u, -0.6 * u], [0.34 * u, -0.6 * u], [0.42 * u, 0]], '#e9dcba'); poly(c, [[0.1 * u, 0.1 * u], [0.12 * u, -0.6 * u], [0.34 * u, -0.6 * u], [0.42 * u, 0]], '#c9b588'); ell(c, 0, -0.62 * u, 0.36 * u, 0.2 * u, '#fbf7ec'); rect(c, -0.24 * u, -0.36 * u, 0.34 * u, 0.16 * u, '#2f5fa8'); },
  pack(c, u, b) { const [col, band] = PACKS[(b.v ?? 0) % 4]; prism(c, turned(b.a, -0.24, 0.24, 0.17), 0, b.hit ? 0.2 : 0.36, col, shade(col, -0.16), shade(col, -0.34), u); c.save(); c.translate(0, -(b.hit ? 0.16 : 0.29) * u); c.rotate(b.a); rect(c, -0.08 * u, -0.17 * u, 0.16 * u, 0.34 * u, band); c.restore(); },
  ice(c, u, b) { prism(c, turned(b.a, -0.3, 0.3, 0.3), 0, 0.5, '#f4fcff', '#9fd4ea', '#6fb2d3', u); c.save(); c.translate(0, -0.4 * u); c.rotate(b.a); line(c, [[-0.18 * u, 0.12 * u], [0.12 * u, -0.18 * u]], 0.05 * u, '#c4e9f6'); c.restore(); },
  fish(c, u, b) { c.save(); c.translate(0, -0.06 * u); c.rotate(b.a); poly(c, [[-0.2 * u, 0], [-0.42 * u, -0.16 * u], [-0.36 * u, 0], [-0.42 * u, 0.16 * u]], '#7f97a8'); ell(c, 0.04 * u, 0.03 * u, 0.31 * u, 0.15 * u, '#6f8798'); ell(c, 0.04 * u, -0.01 * u, 0.3 * u, 0.13 * u, '#dfe9ee'); ell(c, 0.06 * u, -0.05 * u, 0.24 * u, 0.06 * u, '#f0a89a'); ell(c, 0.23 * u, -0.02 * u, 0.025 * u, 0.025 * u, '#17242e'); c.restore(); },
  crab(c, u, b, t) { c.save(); c.translate(0, -0.12 * u); if (b.hit) c.rotate(b.a); const w = b.hit ? 0 : Math.sin(t * 14 + b.x) * 0.06; for (const s of [-1, 1]) { for (const q of [-0.1, 0.04, 0.18]) line(c, [[s * 0.2 * u, q * u], [s * (0.42 + w * s) * u, (q + 0.1) * u]], 0.05 * u, '#a83312'); line(c, [[s * 0.2 * u, -0.1 * u], [s * 0.34 * u, -0.3 * u]], 0.07 * u, '#c94418'); ell(c, s * 0.34 * u, -0.34 * u, 0.12 * u, 0.1 * u, '#f0662c'); } ell(c, 0, 0.04 * u, 0.31 * u, 0.22 * u, '#a83312'); ell(c, 0, 0, 0.3 * u, 0.2 * u, '#f0662c'); for (const s of [-1, 1]) { ell(c, s * 0.1 * u, -0.2 * u, 0.06 * u, 0.06 * u, '#fff'); ell(c, s * 0.1 * u, -0.21 * u, 0.03 * u, 0.03 * u, '#17242e'); } c.restore(); },
  block(c, u, b) { const col = BLOCKS[(b.v ?? 0) % 4]; prism(c, turned(b.a, -0.22, 0.22, 0.22), 0, 0.44, shade(col, 0.28), col, shade(col, -0.3), u); c.save(); c.translate(0, -0.35 * u); c.rotate(b.a); ell(c, 0, 0, 0.1 * u, 0.1 * u, '#fff8e8'); c.restore(); },
  ball(c, u, b) { const r = 0.33 * u, y = -r * 0.8; ell(c, 0, y, r, r, '#fff8e8'); c.save(); c.translate(0, y); c.rotate(b.a); ['#e23d2e', '#2766c9', '#f5b81c'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, (i / 3) * TAU, (i / 3) * TAU + TAU / 6); c.closePath(); c.fill(); }); c.restore(); ell(c, 0, y, r * 0.18, r * 0.18, '#fff8e8'); c.save(); c.beginPath(); c.arc(0, y, r, 0, TAU); c.clip(); c.globalAlpha *= 0.25; c.fillStyle = '#2a1a4a'; c.beginPath(); c.arc(0, y, r * 1.1, 0, TAU); c.arc(-r * 0.3, y - r * 0.3, r * 1.12, 0, TAU, true); c.fill('evenodd'); c.restore(); },
  drum(c, u, b, t) { const p = b.kick > 0 ? 1 + b.kick * 0.18 : 1, r = 0.62 * u * p; drum(c, r, 0.42 * u, '#e23d2e', '#fff8e8', '#a92618'); const y = -0.336 * u; star(c, 0, y, r * 0.66, 5, '#2766c9', -Math.PI / 2, 0.42); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; line(c, [[Math.cos(a) * r, Math.sin(a) * r * 0.98 + y * 0.1], [Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r + y * 0.9]].filter(() => Math.sin(a) > 0.1), 0.05 * u, '#f5b81c'); } },
  pot(c, u, b, t) { if (b.hit) { c.save(); c.rotate(b.a); poly(c, [[-0.2 * u, -0.2 * u], [0.16 * u, -0.15 * u], [0.16 * u, 0.15 * u], [-0.2 * u, 0.2 * u]], '#b85a2f'); ell(c, -0.26 * u, 0, 0.16 * u, 0.2 * u, '#5b3b22'); ell(c, -0.42 * u, 0.02 * u, 0.16 * u, 0.13 * u, '#e8557a'); c.restore(); return; } poly(c, [[-0.18 * u, 0.02 * u], [-0.24 * u, -0.28 * u], [0.24 * u, -0.28 * u], [0.18 * u, 0.02 * u]], '#cf6d3a'); poly(c, [[0.05 * u, 0.04 * u], [0.06 * u, -0.28 * u], [0.24 * u, -0.28 * u], [0.18 * u, 0.02 * u]], '#9e4a22'); ell(c, 0, -0.28 * u, 0.25 * u, 0.15 * u, '#e08a55'); const col = ['#e8557a', '#fff3d6', '#f5b81c', '#8f6fd0'][(b.v ?? 0) % 4]; ell(c, 0, -0.36 * u, 0.24 * u, 0.18 * u, '#2f7d43'); for (const [x, y] of [[-0.12, -0.42], [0.1, -0.44], [0, -0.33], [0.02, -0.52]]) { ell(c, x * u, y * u, 0.085 * u, 0.085 * u, col); ell(c, x * u, y * u, 0.03 * u, 0.03 * u, '#7a3b12'); } },
  gnome(c, u, b) { c.save(); if (b.hit) c.rotate(b.a); ell(c, 0, -0.02 * u, 0.24 * u, 0.2 * u, '#1d4a7c'); poly(c, [[-0.24 * u, 0], [-0.17 * u, -0.36 * u], [0.17 * u, -0.36 * u], [0.24 * u, 0]], '#2f6fb0'); ell(c, 0, -0.34 * u, 0.18 * u, 0.2 * u, '#ffffff'); ell(c, 0, -0.42 * u, 0.13 * u, 0.1 * u, '#f3bd98'); ell(c, 0, -0.38 * u, 0.05 * u, 0.04 * u, '#e08a70'); poly(c, [[-0.2 * u, -0.46 * u], [0.03 * u, -1.0 * u], [0.2 * u, -0.46 * u]], '#8e2f86'); poly(c, [[0.04 * u, -0.44 * u], [0.03 * u, -1.0 * u], [0.2 * u, -0.46 * u]], '#64205e'); c.restore(); },
  basket(c, u, b) { c.save(); if (b.hit) c.rotate(b.a); prism(c, turned(0, -0.34, 0.34, 0.24), 0, 0.3, '#1c7a55', '#2fa574', '#1c7a55', u); poly(c, [[-0.28 * u, -0.42 * u], [0.28 * u, -0.42 * u], [0.28 * u, -0.06 * u], [-0.28 * u, -0.06 * u]], '#0f4a34'); for (let i = 0; i < 3; i++) { ell(c, (-0.16 + i * 0.16) * u, -0.24 * u, 0.1 * u, 0.1 * u, ['#ff9a1f', '#e23d2e', '#8fc756'][i]); } c.strokeStyle = '#c9d1d6'; c.lineWidth = 0.045 * u; c.beginPath(); c.arc(0, -0.24 * u, 0.3 * u, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.restore(); },
  box(c, u, b, t) { const f = b.hit ? Math.min(1, (b.t0 > 0 ? b.t0 : 0.3) / 0.26) : 0; packet(c, u, b.hit ? b.fall : b.a + (Math.abs(Math.cos(b.a)) > 0.5 ? 0.62 : 0), f * f, b.v ?? 0); },
  pea(c, u) { globe(c, 0.1 * u, -0.08 * u, '#7ed03f', '#3f8f22'); },
  pop(c, u, b) { const y = -0.12 * u; c.save(); c.translate(0, y); c.rotate(b.a); for (const [x, q] of [[-0.08, 0], [0.08, 0.02], [0, -0.08], [0.01, 0.08]]) ell(c, x * u, q * u, 0.1 * u, 0.1 * u, '#fff6d8'); ell(c, 0, 0, 0.05 * u, 0.05 * u, '#e9a93a'); c.restore(); },
  cart(c, u, b) { trolley(c, u, b.a, { steel: '#5d6b7a', pale: '#c5ced6', bar: '#2766c9' }); },
};

/** A shopping trolley, seen from above and in front. items: what's in it, already as pictures. */
export function trolley(c, u, a, { steel = '#22314e', pale = '#eef2f6', bar = '#e8371c', fill = null, r = 0.55, wobble = 0 } = {}) {
  const k = r / 0.55, f = [Math.cos(a), Math.sin(a)], s = [-f[1], f[0]], at = (p, q, z = 0) => [(f[0] * p + s[0] * q) * u * k, ((f[1] * p + s[1] * q) * k - z * LIFT) * u];
  const wheels = [[0.5, 0.28], [0.5, -0.28], [-0.36, 0.32], [-0.36, -0.32]];
  wheels.forEach(([p, q], i) => { const w = at(p, q, 0.05); if (i === 1 && wobble) { const g = a + Math.sin(wobble * 30) * 0.7; c.strokeStyle = '#ffcf1a'; c.lineWidth = 0.1 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(w[0] - Math.cos(g) * 0.07 * u, w[1] - Math.sin(g) * 0.07 * u); c.lineTo(w[0] + Math.cos(g) * 0.07 * u, w[1] + Math.sin(g) * 0.07 * u); c.stroke(); } else ell(c, w[0], w[1], 0.075 * u, 0.075 * u, '#1a2233'); });
  const lo = [[-0.36, 0.27], [-0.36, -0.27], [0.5, -0.2], [0.5, 0.2]], hi = [[-0.44, 0.38], [-0.44, -0.38], [0.62, -0.3], [0.62, 0.3]], z0 = 0.24, z1 = 0.66;
  poly(c, lo.map(([p, q]) => at(p, q, z0)), steel);
  const faces = [0, 1, 2, 3].map((i) => { const j = (i + 1) % 4, m = [(hi[i][0] + hi[j][0]) / 2, (hi[i][1] + hi[j][1]) / 2], g = at(m[0], m[1]); return { i, j, y: g[1] }; }).sort((p, q) => p.y - q.y);
  const wire = ({ i, j }, near) => {
    const A = at(...lo[i], z0), B = at(...lo[j], z0), C = at(...hi[j], z1), D = at(...hi[i], z1), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    c.save(); c.globalAlpha *= near ? 0.62 : 0.9; poly(c, [A, B, C, D], near ? pale : shade(pale, -0.22)); c.restore();
    c.strokeStyle = steel; c.lineWidth = Math.max(1, 0.028 * u); c.lineCap = 'butt'; c.beginPath();
    for (const t of [0.2, 0.4, 0.6, 0.8]) { const p = mix(A, B, t), q = mix(D, C, t); c.moveTo(...p); c.lineTo(...q); }
    for (const t of [0.35, 0.7]) { const p = mix(A, D, t), q = mix(B, C, t); c.moveTo(...p); c.lineTo(...q); } c.stroke();
  };
  wire(faces[0], false); wire(faces[1], false); fill?.(at); wire(faces[2], true); wire(faces[3], true);
  c.strokeStyle = steel; c.lineWidth = 0.055 * u; c.lineJoin = 'round'; c.beginPath(); hi.forEach(([p, q], i) => { const g = at(p, q, z1); if (i) c.lineTo(...g); else c.moveTo(...g); }); c.closePath(); c.stroke();
  line(c, [at(-0.44, 0.36, z1), at(-0.56, 0.36, 0.76), at(-0.56, -0.36, 0.76), at(-0.44, -0.36, z1)], 0.06 * u, steel); line(c, [at(-0.57, 0.36, 0.77), at(-0.57, -0.36, 0.77)], 0.1 * u, bar);
  return at;
}

/** Somebody in a coat, seen from above and in front. */
export function person(c, u, { a, coat, dark, hair = '#5a3a22', hat = null, skin = '#e9b48f', tall = 1, lean = 0, arms = null, bun = false, kick = 0 }) {
  const f = [Math.cos(a), Math.sin(a)], h = 0.78 * tall, lx = f[0] * lean, ly = f[1] * lean, sh = [lx * u, (ly - h * LIFT) * u];
  // legs, coat, arms, head
  ell(c, -0.09 * u - f[1] * kick * 0.1 * u, 0.02 * u, 0.08 * u, 0.06 * u, '#1a2233'); ell(c, 0.09 * u + f[1] * kick * 0.1 * u, 0.02 * u, 0.08 * u, 0.06 * u, '#1a2233');
  poly(c, [[-0.29 * u, -0.04 * u], [sh[0] - 0.19 * u, sh[1]], [sh[0] + 0.19 * u, sh[1]], [0.29 * u, -0.04 * u], [0, 0.07 * u]], coat);
  poly(c, [[0.06 * u, 0.06 * u], [sh[0] + 0.05 * u, sh[1]], [sh[0] + 0.19 * u, sh[1]], [0.29 * u, -0.04 * u]], dark);
  ell(c, sh[0], sh[1], 0.2 * u, 0.12 * u, coat);
  if (arms) for (const p of arms) line(c, [[sh[0] + Math.sign(p[2]) * -f[1] * 0.18 * u, sh[1] + Math.sign(p[2]) * f[0] * 0.18 * u + 0.05 * u], [p[0], p[1]]], 0.11 * u, p[1] > sh[1] ? coat : dark);
  const hx = sh[0] + lx * 0.35 * u + f[0] * 0.05 * u, hy = sh[1] + ly * 0.35 * u - 0.17 * u + f[1] * 0.04 * u;
  ell(c, hx, hy, 0.185 * u, 0.185 * u, skin); ell(c, hx - f[0] * 0.05 * u, hy - 0.035 * u - f[1] * 0.045 * u, 0.2 * u, 0.185 * u, hair);
  if (f[1] > -0.25) { const fx = hx + f[0] * 0.09 * u, fy = hy + 0.045 * u; ell(c, fx, fy + 0.02 * u, 0.13 * u, 0.1 * u, skin); ell(c, fx - 0.055 * u, fy, 0.026 * u, 0.03 * u, '#17242e'); ell(c, fx + 0.055 * u, fy, 0.026 * u, 0.03 * u, '#17242e'); }
  if (bun) { ell(c, hx - f[0] * 0.2 * u, hy - 0.03 * u - f[1] * 0.19 * u, 0.115 * u, 0.115 * u, shade(hair, -0.12)); ell(c, hx - f[0] * 0.2 * u - 0.015 * u, hy - 0.045 * u - f[1] * 0.19 * u, 0.1 * u, 0.1 * u, hair); }
  if (hat) { const y = hy - 0.1 * u; ell(c, hx, y + 0.02 * u, 0.2 * u, 0.12 * u, shade(hat, -0.35)); ell(c, hx, y - 0.05 * u, 0.145 * u, 0.11 * u, hat); }
  return [hx, hy];
}

/** What the trolley can hold, each in a square of side 1 round 0,0. */
export const ICONS = {
  cola(c) { rect(c, -0.13, -0.12, 0.26, 0.5, '#5a1f12'); rect(c, 0.03, -0.12, 0.1, 0.5, '#3a120a'); poly(c, [[-0.13, -0.12], [-0.06, -0.32], [0.06, -0.32], [0.13, -0.12]], '#5a1f12'); rect(c, -0.07, -0.42, 0.14, 0.1, '#d7dde0'); rect(c, -0.13, 0.02, 0.26, 0.2, '#f4efe2'); ell(c, 0, 0.12, 0.07, 0.07, '#e8371c'); },
  mints(c) { c.save(); c.rotate(-0.5); rect(c, -0.4, -0.13, 0.62, 0.26, '#e9f7f2'); rect(c, -0.4, 0.02, 0.62, 0.11, '#a9d8c8'); rect(c, -0.28, -0.13, 0.32, 0.26, '#1f9d7a'); ell(c, 0.22, 0, 0.06, 0.13, '#ffffff'); ell(c, 0.36, 0.02, 0.05, 0.12, '#ffffff'); ell(c, 0.36, 0.02, 0.02, 0.05, '#a9d8c8'); c.restore(); },
  magnet(c) { c.save(); c.rotate(0.6); c.lineCap = 'butt'; c.strokeStyle = '#c8331d'; c.lineWidth = 0.2; c.beginPath(); c.arc(0, -0.02, 0.23, Math.PI, TAU); c.stroke(); rect(c, -0.33, -0.03, 0.2, 0.2, '#c8331d'); rect(c, 0.13, -0.03, 0.2, 0.2, '#c8331d'); rect(c, -0.33, 0.17, 0.2, 0.14, '#dfe5e8'); rect(c, 0.13, 0.17, 0.2, 0.14, '#dfe5e8'); c.restore(); },
  melon(c) { ell(c, 0, 0, 0.38, 0.38, '#22663a'); c.save(); c.beginPath(); c.arc(0, 0, 0.38, 0, TAU); c.clip(); ell(c, -0.07, -0.07, 0.37, 0.37, '#4aa853'); c.strokeStyle = '#1b5030'; c.lineWidth = 0.06; for (const q of [0.12, 0.28]) { c.beginPath(); c.ellipse(0, 0, q, 0.38, 0, 0, TAU); c.stroke(); } c.restore(); },
  baguette(c) { c.save(); c.rotate(-0.7); ell(c, 0, 0.03, 0.46, 0.13, '#8f4f1c'); ell(c, 0, 0, 0.45, 0.11, '#dc9a45'); c.strokeStyle = '#f9e2b2'; c.lineWidth = 0.045; c.lineCap = 'round'; for (const q of [-0.24, -0.08, 0.08, 0.24]) { c.beginPath(); c.moveTo(q - 0.05, -0.05); c.lineTo(q + 0.05, 0.05); c.stroke(); } c.restore(); },
  cat(c) { poly(c, [[-0.3, -0.05], [-0.28, -0.4], [-0.06, -0.24]], '#e08a2c'); poly(c, [[0.3, -0.05], [0.28, -0.4], [0.06, -0.24]], '#b9651a'); ell(c, 0, 0.03, 0.33, 0.29, '#e08a2c'); ell(c, 0, 0.14, 0.17, 0.12, '#fff1dc'); ell(c, -0.13, -0.02, 0.05, 0.07, '#17242e'); ell(c, 0.13, -0.02, 0.05, 0.07, '#17242e'); poly(c, [[-0.04, 0.08], [0.04, 0.08], [0, 0.13]], '#c0392b'); for (const s of [-1, 1]) line(c, [[s * 0.2, 0.12], [s * 0.42, 0.08]], 0.02, '#8a4a12'); for (const x of [-0.08, 0, 0.08]) line(c, [[x, -0.25], [x, -0.16]], 0.03, '#8a4a12'); },
  kipper(c) { c.save(); c.rotate(-0.4); poly(c, [[-0.22, 0], [-0.44, -0.18], [-0.38, 0], [-0.44, 0.18]], '#a8752c'); ell(c, 0.05, 0.03, 0.34, 0.17, '#8a5a1c'); ell(c, 0.05, 0, 0.33, 0.14, '#e2ab4c'); ell(c, 0.26, -0.03, 0.03, 0.03, '#17242e'); c.restore(); line(c, [[-0.1, -0.24], [-0.05, -0.32], [-0.1, -0.4]], 0.035, '#7fae5b'); line(c, [[0.1, -0.28], [0.15, -0.36], [0.1, -0.44]], 0.035, '#7fae5b'); },
  balloon(c) { line(c, [[0, 0.16], [0.04, 0.28], [-0.03, 0.44]], 0.025, '#3b4a66'); ell(c, 0.02, -0.12, 0.27, 0.31, '#1f6fd1'); ell(c, -0.02, -0.15, 0.24, 0.28, '#4f9bf0'); ell(c, -0.1, -0.26, 0.05, 0.08, '#d6e9ff', 0.5); poly(c, [[-0.05, 0.22], [0.05, 0.22], [0, 0.14]], '#1f6fd1'); },
  chilli(c) { c.fillStyle = '#d5230f'; c.beginPath(); c.moveTo(-0.24, -0.26); c.quadraticCurveTo(0.3, -0.3, 0.34, 0.36); c.quadraticCurveTo(0.02, 0.28, -0.3, -0.12); c.closePath(); c.fill(); c.fillStyle = '#ff6a45'; c.beginPath(); c.moveTo(-0.16, -0.2); c.quadraticCurveTo(0.18, -0.16, 0.26, 0.2); c.quadraticCurveTo(0.1, -0.02, -0.16, -0.2); c.fill(); line(c, [[-0.26, -0.2], [-0.34, -0.36]], 0.07, '#2f7d43'); },
  popcorn(c) { poly(c, [[-0.26, -0.08], [0.26, -0.08], [0.18, 0.4], [-0.18, 0.4]], '#f7efe0'); for (const q of [-0.19, 0, 0.19]) poly(c, [[q - 0.05, -0.08], [q + 0.05, -0.08], [q * 0.75 + 0.035, 0.4], [q * 0.75 - 0.035, 0.4]], '#d5402b'); for (const [x, y] of [[-0.2, -0.14], [0, -0.16], [0.2, -0.14], [-0.1, -0.27], [0.11, -0.28], [0.01, -0.36]]) ell(c, x, y, 0.11, 0.1, '#fff3c4'); for (const [x, y] of [[-0.12, -0.18], [0.1, -0.2], [0, -0.3]]) ell(c, x, y, 0.035, 0.035, '#e9a93a'); },
  soap(c) { rect(c, -0.24, -0.14, 0.44, 0.52, '#7a4fc0'); rect(c, 0.06, -0.14, 0.14, 0.52, '#57359a'); ell(c, -0.02, 0.12, 0.15, 0.13, '#fff'); poly(c, [[-0.24, -0.14], [-0.14, -0.26], [0.26, -0.26], [0.2, -0.14]], '#a684de'); ell(c, 0.2, -0.36, 0.1, 0.1, '#dff3ff'); ell(c, 0.36, -0.22, 0.06, 0.06, '#dff3ff'); ell(c, 0.02, -0.4, 0.05, 0.05, '#dff3ff'); },
  mattress(c) { c.save(); c.rotate(-0.15); rect(c, -0.42, -0.12, 0.84, 0.36, '#9cc3dd'); rect(c, -0.42, -0.24, 0.84, 0.22, '#eef7fc'); for (const q of [-0.25, 0, 0.25]) { ell(c, q, -0.13, 0.03, 0.03, '#7ba9c9'); rect(c, q - 0.08, 0.0, 0.04, 0.24, '#dbeaf4'); } c.restore(); line(c, [[-0.3, 0.28], [-0.2, 0.36], [-0.3, 0.44]], 0.045, '#3b4a66'); line(c, [[0.3, 0.2], [0.2, 0.28], [0.3, 0.36]], 0.045, '#3b4a66'); },
  egg(c) { ell(c, 0.02, 0.04, 0.27, 0.34, '#d9b48a'); ell(c, -0.02, 0.01, 0.25, 0.32, '#f8e3c5'); for (const [x, y] of [[-0.1, -0.08], [0.06, 0.12], [-0.06, 0.18], [0.08, -0.14]]) ell(c, x, y, 0.025, 0.025, '#c08c5a'); },
  hen(c) { ell(c, 0, 0.08, 0.32, 0.26, '#fffaf0'); ell(c, -0.06, 0.12, 0.18, 0.14, '#e6dac4'); ell(c, 0.2, -0.18, 0.15, 0.15, '#fffaf0'); poly(c, [[0.33, -0.2], [0.46, -0.14], [0.33, -0.1]], '#f0a31c'); ell(c, 0.18, -0.36, 0.06, 0.07, '#d5230f'); ell(c, 0.26, -0.34, 0.05, 0.06, '#d5230f'); ell(c, 0.24, -0.2, 0.026, 0.026, '#17242e'); poly(c, [[-0.26, 0.02], [-0.46, -0.16], [-0.4, 0.12]], '#e6dac4'); line(c, [[-0.02, 0.32], [-0.02, 0.44]], 0.035, '#f0a31c'); line(c, [[0.1, 0.32], [0.1, 0.44]], 0.035, '#f0a31c'); },
  radio(c) { line(c, [[0.18, -0.2], [0.34, -0.44]], 0.03, '#8d99a1'); rect(c, -0.4, -0.2, 0.8, 0.5, '#137a78'); rect(c, -0.4, 0.2, 0.8, 0.1, '#0c5452'); ell(c, -0.18, 0.03, 0.15, 0.15, '#0c3a39'); ell(c, -0.18, 0.03, 0.08, 0.08, '#3fb5b0'); rect(c, 0.06, -0.12, 0.26, 0.1, '#f8e7b0'); ell(c, 0.12, 0.09, 0.05, 0.05, '#f8e7b0'); ell(c, 0.27, 0.09, 0.05, 0.05, '#f8e7b0'); },
  peas(c) { poly(c, [[-0.28, -0.3], [0.28, -0.3], [0.32, 0.36], [-0.32, 0.36]], '#cfeaf7'); poly(c, [[-0.28, -0.3], [0.28, -0.3], [0.29, -0.18], [-0.29, -0.18]], '#8fc4de'); for (const [x, y] of [[-0.13, 0], [0.04, -0.05], [0.16, 0.06], [-0.04, 0.12], [0.1, 0.2], [-0.16, 0.2]]) { ell(c, x, y, 0.085, 0.085, '#3f8f22'); ell(c, x - 0.015, y - 0.015, 0.07, 0.07, '#7ed03f'); } },
  dryer(c) { c.save(); c.rotate(-0.25); rect(c, -0.02, 0.02, 0.16, 0.38, '#a8456b'); ell(c, 0.06, -0.08, 0.24, 0.22, '#d9628b'); rect(c, -0.34, -0.17, 0.36, 0.18, '#d9628b'); rect(c, -0.4, -0.2, 0.09, 0.24, '#5a2440'); ell(c, 0.1, -0.08, 0.1, 0.1, '#7c3352'); c.restore(); line(c, [[-0.46, -0.18], [-0.36, -0.2]], 0.03, '#7ba9c9'); },
  honey(c) { rect(c, -0.26, -0.14, 0.52, 0.5, '#f0a31c'); rect(c, 0.08, -0.14, 0.18, 0.5, '#c97a0c'); rect(c, -0.3, -0.3, 0.6, 0.17, '#5a3b1c'); rect(c, -0.18, 0.02, 0.36, 0.2, '#fff3cf'); ell(c, 0, 0.12, 0.08, 0.06, '#1b1b1b'); rect(c, -0.03, 0.06, 0.04, 0.12, '#f0c11c'); },
  board(c) { c.save(); c.rotate(-0.3); ell(c, -0.26, 0.14, 0.09, 0.09, '#f4efe2'); ell(c, 0.26, 0.14, 0.09, 0.09, '#f4efe2'); c.lineCap = 'round'; line(c, [[-0.4, -0.08], [-0.28, 0.02], [0.28, 0.02], [0.4, -0.08]], 0.13, '#0f8f6b'); line(c, [[-0.38, -0.12], [-0.27, -0.03], [0.27, -0.03], [0.38, -0.12]], 0.04, '#8ff0cf'); c.restore(); },
  voucher(c) { c.save(); c.rotate(-0.2); rect(c, -0.42, -0.23, 0.84, 0.46, '#2ba35f'); for (const s of [-1, 1]) ell(c, s * 0.42, 0, 0.08, 0.08, '#17442c'); c.strokeStyle = '#c9f5d8'; c.lineWidth = 0.03; c.strokeRect(-0.28, -0.15, 0.56, 0.3); poly(c, [[-0.14, 0.09], [0.1, -0.11], [0.15, -0.07], [-0.09, 0.13]], '#fff'); ell(c, -0.11, -0.06, 0.05, 0.05, '#fff'); ell(c, 0.12, 0.08, 0.05, 0.05, '#fff'); c.restore(); },
  batteries(c) { for (const [x, col] of [[-0.18, '#e0a11b'], [0.18, '#e0a11b']]) { rect(c, x - 0.14, -0.24, 0.28, 0.6, '#262b36'); rect(c, x - 0.14, -0.24, 0.28, 0.2, col); rect(c, x - 0.06, -0.33, 0.12, 0.1, '#c9d1d6'); rect(c, x + 0.04, -0.24, 0.1, 0.6, 'rgba(0,0,0,.25)'); line(c, [[x - 0.05, 0.16], [x + 0.05, 0.16]], 0.035, '#fff'); line(c, [[x, 0.11], [x, 0.21]], 0.035, '#fff'); } },
  fireworks(c) { c.save(); c.rotate(0.35); rect(c, -0.02, 0.1, 0.04, 0.36, '#a8793c'); rect(c, -0.12, -0.18, 0.24, 0.38, '#d23a7a'); rect(c, 0.02, -0.18, 0.1, 0.38, '#97204f'); poly(c, [[-0.16, -0.18], [0.16, -0.18], [0, -0.42]], '#2a57c4'); rect(c, -0.12, -0.04, 0.24, 0.08, '#ffe9a8'); c.restore(); star(c, -0.28, -0.22, 0.1, 5, '#ffcf1a', 0.3, 0.45); star(c, 0.3, 0.2, 0.08, 5, '#ffcf1a', 0.9, 0.45); },
};
export const icon = (c, id, x, y, s, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); (ICONS[id] ?? ICONS.cola)(c); c.restore(); };

/** The one thing on the list, in the same square. */
export const WANTS = {
  pineapple(c) { for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { c.save(); c.translate(0, -0.12); c.rotate(a); poly(c, [[-0.06, 0], [0, -0.36], [0.06, 0]], a > 0 ? '#1f6b3a' : '#3a9a52'); c.restore(); } ell(c, 0.02, 0.16, 0.26, 0.31, '#c97a0c'); ell(c, -0.02, 0.14, 0.24, 0.29, '#f5b81c'); c.strokeStyle = '#b86e08'; c.lineWidth = 0.025; c.beginPath(); for (const q of [-0.16, 0, 0.16]) { c.moveTo(q - 0.12, -0.02); c.lineTo(q + 0.12, 0.34); c.moveTo(q + 0.12, -0.02); c.lineTo(q - 0.12, 0.34); } c.stroke(); },
  gateau(c) { rect(c, -0.36, 0.04, 0.72, 0.32, '#8a3f2a'); rect(c, -0.36, 0.14, 0.72, 0.06, '#fff1e0'); rect(c, -0.24, -0.18, 0.48, 0.24, '#f3b9c0'); for (const q of [-0.3, -0.1, 0.1, 0.3]) ell(c, q, 0.05, 0.1, 0.07, '#fff6ee'); for (const q of [-0.14, 0, 0.14]) { rect(c, q - 0.02, -0.34, 0.04, 0.17, '#2766c9'); ell(c, q, -0.39, 0.03, 0.05, '#ff9a1f'); } },
  pears(c) { rect(c, -0.26, -0.26, 0.52, 0.6, '#3a9a52'); rect(c, 0.08, -0.26, 0.18, 0.6, '#27703a'); ell(c, 0, -0.27, 0.26, 0.09, '#dfe5e8'); rect(c, -0.26, -0.12, 0.52, 0.34, '#fff6dc'); ell(c, -0.01, 0.1, 0.11, 0.1, '#b9c93a'); ell(c, -0.01, -0.01, 0.065, 0.08, '#b9c93a'); line(c, [[0, -0.07], [0.04, -0.12]], 0.025, '#5a3b1c'); },
  cone(c) { poly(c, [[-0.18, 0], [0.18, 0], [0, 0.44]], '#d9963f'); poly(c, [[0.03, 0], [0.18, 0], [0, 0.44]], '#b0702a'); ell(c, -0.12, -0.06, 0.16, 0.15, '#f7b6c6'); ell(c, 0.12, -0.06, 0.16, 0.15, '#8a5a3a'); ell(c, 0, -0.22, 0.17, 0.16, '#fff4d6'); ell(c, 0.02, -0.4, 0.05, 0.05, '#c0182b'); },
  lobster(c) { for (const s of [-1, 1]) { line(c, [[s * 0.1, -0.1], [s * 0.28, -0.24]], 0.06, '#8f1d12'); ell(c, s * 0.31, -0.33, 0.1, 0.13, '#c92f1c'); for (const q of [0, 0.1, 0.2]) line(c, [[s * 0.1, q], [s * 0.27, q + 0.08]], 0.03, '#8f1d12'); line(c, [[s * 0.04, -0.2], [s * 0.12, -0.44]], 0.02, '#8f1d12'); } ell(c, 0, 0, 0.14, 0.22, '#c92f1c'); ell(c, 0, 0.22, 0.11, 0.12, '#a82415'); poly(c, [[-0.16, 0.44], [0, 0.26], [0.16, 0.44]], '#c92f1c'); ell(c, -0.05, -0.15, 0.025, 0.025, '#17242e'); ell(c, 0.05, -0.15, 0.025, 0.025, '#17242e'); },
  robot(c) { rect(c, -0.24, -0.02, 0.48, 0.34, '#2aa7b8'); rect(c, 0.08, -0.02, 0.16, 0.34, '#1a7280'); rect(c, -0.18, -0.34, 0.36, 0.28, '#7fd4de'); ell(c, -0.08, -0.2, 0.05, 0.05, '#17242e'); ell(c, 0.08, -0.2, 0.05, 0.05, '#17242e'); line(c, [[0, -0.34], [0, -0.44]], 0.03, '#1a7280'); ell(c, 0, -0.45, 0.04, 0.04, '#e23d2e'); rect(c, -0.36, 0, 0.1, 0.24, '#7fd4de'); rect(c, 0.26, 0, 0.1, 0.24, '#7fd4de'); rect(c, -0.18, 0.32, 0.12, 0.12, '#1a7280'); rect(c, 0.06, 0.32, 0.12, 0.12, '#1a7280'); ell(c, -0.06, 0.12, 0.06, 0.06, '#ffcf1a'); },
  flower(c) { line(c, [[0, 0], [0.02, 0.44]], 0.05, '#2f7d43'); ell(c, 0.13, 0.28, 0.12, 0.05, '#3a9a52', -0.5); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; ell(c, Math.cos(a) * 0.22, -0.1 + Math.sin(a) * 0.22, 0.12, 0.06, i % 2 ? '#f5b81c' : '#ffd84a', a); } ell(c, 0, -0.1, 0.14, 0.14, '#6b3a16'); },
  till(c) { rect(c, -0.4, 0, 0.8, 0.36, '#2f3743'); rect(c, -0.28, -0.34, 0.46, 0.3, '#17242e'); rect(c, -0.23, -0.29, 0.36, 0.2, '#8ff0a4'); rect(c, -0.32, 0.08, 0.5, 0.18, '#d7dde0'); },
};
export const wanted = (c, k, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); (WANTS[k] ?? WANTS.pears)(c); c.restore(); };
