// The people of Number Nine, cut out of paper and painted. Feet at 0,0, up is minus, and everybody is drawn looking right.
const { sin, cos, abs, max, min, PI } = Math;
export const ell = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, max(0.01, rx), max(0.01, ry), rot, 0, 7); c.fillStyle = fill; c.fill(); };
export const box = (c, x, y, w, h, fill, r = 0) => { c.fillStyle = fill; if (!r) { c.fillRect(x, y, w, h); return; } c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const cut = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
export const ink = (c, pts, w, col) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
export const bend = (c, x0, y0, x1, y1, x2, y2, w, col) => { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const form = (c, d, fill) => { c.beginPath(); d(c); c.fillStyle = fill; c.fill(); };

const MOOD = {                                             // brow height, brow tilt (inner end down is minus), eyes open, mouth curve, cheeks, head tilt
  plain: [0, 0, 1, 0.15, 0, 0], happy: [0.9, 0.1, 1.05, 1, 0.6, 0.04], laugh: [1.1, 0.2, 0.25, 1.3, 0.9, -0.1], sad: [0.4, 0.75, 0.72, -0.7, 0, 0.13], stern: [-0.7, -0.75, 0.78, -0.45, 0, -0.03],
  shock: [1.9, 0.15, 1.4, -0.1, 0, -0.07], shy: [0.7, 0.5, 0.8, 0.3, 1, 0.12], think: [0.7, -0.3, 0.85, -0.12, 0, -0.08], warm: [0.55, 0.3, 0.8, 0.75, 0.55, 0.06], sly: [0.4, -0.4, 0.6, 0.65, 0.2, 0.05], afraid: [1.4, 0.8, 1.3, -0.4, 0, 0.05],
};
export const SPEC = {
  me: { tall: 54, leg: 17, wide: 14, skin: '#eaac84', dark: '#c97f5e', hair: '#46283a', low: '#aebfe4', shoe: '#7a4b72', head: 9.2, voice: 1 },
  odile: { tall: 63, leg: 16, wide: 13, skin: '#e6c0a4', dark: '#c08f76', hair: '#c9ccd6', low: '#3b4a52', shoe: '#22282e', head: 8.6 },
  timur: { tall: 57, leg: 14, wide: 25, skin: '#c98d62', dark: '#9d6240', hair: '#2a1c1c', low: '#6c7f96', shoe: '#e9dfcf', head: 9.8 },
  juno: { tall: 40, leg: 11, wide: 11, skin: '#9a6040', dark: '#70412a', hair: '#1f1518', low: '#3a6ea8', shoe: '#f2c33c', head: 8.8 },
  rook: { tall: 57, leg: 16, wide: 21, skin: '#d99c7a', dark: '#a96c50', hair: '#f0ede2', low: '#2f3646', shoe: '#1c1e28', head: 9.2 },
  teo: { tall: 62, leg: 22, wide: 13, skin: '#f0c9ae', dark: '#c9967a', hair: '#f4f1ee', low: '#4a3a52', shoe: '#f0c9ae', head: 8.8 },
  hettie: { tall: 49, leg: 10, wide: 22, skin: '#f3c3a5', dark: '#cf8a6c', hair: '#d9542b', low: '#7d4a63', shoe: '#8f2f3f', head: 9.4 },
  ilya: { tall: 62, leg: 24, wide: 12, skin: '#e3b596', dark: '#b07e63', hair: '#2b2a38', low: '#46506a', shoe: '#d8dbe6', head: 8.6 },
  emil: { tall: 53, leg: 17, wide: 14, skin: '#f6c6b2', dark: '#d68f7e', hair: '#b98545', low: '#5a6480', shoe: '#3a2c2c', head: 8.8 },
  mara: { tall: 58, leg: 20, wide: 14, skin: '#a06a48', dark: '#74452d', hair: '#1f1518', low: '#2f9a94', shoe: '#ffffff', head: 9 },
};

function legs(c, s, o) {
  const run = min(1, abs(o.speed) / 60), ph = o.walk * PI * 2, hip = -s.leg;
  for (const k of [1, 0]) {
    const a = ph + k * PI, fx = (k ? 3.2 : -3.2) * (1 - run) + sin(a) * 9 * run, fy = -max(0, cos(a)) * 5 * run, kx = fx * 0.5 + 2.4 * run + (o.slide ? 3 : 0), ky = hip * 0.5 + fy * 0.6;
    if (o.sit) { ink(c, [[k ? 2 : -2, hip], [9 + k * 2, hip + 1], [9 + k * 2, 0]], 5, s.low); form(c, (q) => q.ellipse(12 + k * 2, -1.2, 4, 2, 0, 0, 7), s.shoe); continue; }
    c.lineWidth = o.who === 'timur' ? 7 : 5; c.strokeStyle = k ? shadeOf(s.low) : s.low; c.beginPath(); c.moveTo(k ? 2 : -2, hip - 3); c.lineTo(kx + (k ? 1.6 : -1.6), ky); c.lineTo(fx + (k ? 1.6 : -1.6), fy - 1.5); c.stroke();
    form(c, (q) => q.ellipse(fx + (k ? 1.6 : -1.6) + 2, fy - 1.5, 4.4, 2.3, 0, 0, 7), k ? shadeOf(s.shoe) : s.shoe);
    if (o.who === 'ilya') for (let i = 0; i < 3; i++) box(c, fx + (k ? 1.6 : -1.6) - 2.6, fy - 5 - i * 2.2, 5.2, 1.1, ['#ff8a4a', '#ffe08a', '#58c4b0'][i]);
    if (o.who === 'teo') for (let i = 0; i < 3; i++) ell(c, fx + (k ? 1.6 : -1.6) + 4 + i, fy - 1 - i * 0.2, 0.9, 0.9, s.skin);
  }
}
const shades = new Map();
const shadeOf = (hex, k = 0.78) => { const id = hex + k; if (!shades.has(id)) { const n = parseInt(hex.slice(1), 16); shades.set(id, `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k)).join()})`); } return shades.get(id); };

/** An arm from a shoulder to a hand. */
function arm(c, sx, sy, hx, hy, w, sleeve, skin, out = 1) {
  const mx = (sx + hx) / 2 + out * 3.4, my = (sy + hy) / 2 + 3; bend(c, sx, sy, mx, my, hx, hy, w, sleeve); ell(c, hx, hy, w * 0.52, w * 0.52, skin);
}
function hands(o, s, sh) {                                 // where the two hands are: front, back
  const t = o.t, m = o.mood, talk = o.mouth > 0 || o.talking, g = talk ? sin(t * 7.3) * 1.6 + sin(t * 4.1) * 1.4 : sin(t * 1.7) * 0.4, y = sh + 17, run = min(1, abs(o.speed) / 60), sw = sin(o.walk * PI * 2) * 8 * run;
  if (run > 0.1) return [[5 + sw, y - 2], [-5 - sw, y - 2]];
  if (talk && (m === 'happy' || m === 'laugh')) return [[13, sh + 2 + g * 2], [-12, sh + 3 - g * 2]];
  if (m === 'shock' && talk) return [[12, sh + 1 + g], [-11, sh + 1 - g]];
  if (m === 'stern') return [[7.5, sh + 14], [-7.5, sh + 14]];
  if (m === 'shy' || m === 'sad' || m === 'afraid') return [[5, sh + 13 + g * 0.4], [2, sh + 13.6 - g * 0.4]];
  if (m === 'think') return [[7, sh - 3 + g * 0.3], [-4, sh + 14]];
  if (talk) return [[12, sh + 8 + g * 1.7], [-7, sh + 16]];
  return [[6.5, y], [-6.5, y]];
}

function face(c, who, s, o) {
  const [bh, bt, eo, mc, ch, tilt] = MOOD[o.mood] ?? MOOD.plain, r = s.head, t = o.t; c.rotate(tilt + (o.mouth > 0 ? sin(t * 9) * 0.02 : 0) + (o.mood === 'laugh' ? sin(t * 16) * 0.05 : 0));
  // behind the head
  if (who === 'odile') { ell(c, -3, -r - 3.5, 4.6, 4.2, s.hair); ell(c, -1.4, -2.4, r * 1.02, r * 1.02, s.hair); }
  if (who === 'teo') { form(c, (q) => { q.moveTo(-3, -8); q.quadraticCurveTo(-17, -9, -14, 6); q.quadraticCurveTo(-11, 3, -8, 8); q.lineTo(0, 0); }, s.hair); }
  if (who === 'hettie') { for (let i = 0; i < 9; i++) { const a = 2.2 + i * 0.46; ell(c, cos(a) * r * 1.02 - 0.6, sin(a) * r * 0.98 - 1.6, 5, 4.8, i % 2 ? s.hair : '#e86a35'); } }
  if (who === 'mara') { for (let i = 0; i < 9; i++) { const a = 1.9 + i * 0.5; ell(c, cos(a) * r - 1, sin(a) * r - 1.5, 5, 5, s.hair); } }
  if (who === 'juno') { ell(c, -8.4, 3, 3.6, 4.6, s.hair); }
  if (who === 'ilya') ell(c, -1.8, -1.6, r * 1.07, r * 1.05, s.hair);
  if (who === 'me') { ell(c, -1.8, -1.8, r * 1.07, r * 1.04, s.hair); }
  // the head
  const long = who === 'teo' || who === 'odile' || who === 'ilya' ? 1.12 : who === 'timur' || who === 'juno' ? 0.98 : 1.03;
  form(c, (q) => { q.moveTo(-r * 0.95, -r * 0.2); q.bezierCurveTo(-r, -r * 1.25 * long, r * 0.95, -r * 1.3 * long, r * 0.97, -r * 0.1); q.bezierCurveTo(r * 0.98, r * 0.9 * long, r * 0.35, r * 1.08 * long, -r * 0.05, r * 1.02 * long); q.bezierCurveTo(-r * 0.7, r * 0.95 * long, -r * 0.92, r * 0.5, -r * 0.95, -r * 0.2); }, s.skin);
  c.globalAlpha *= 0.3; form(c, (q) => { q.moveTo(-r * 0.95, -r * 0.2); q.bezierCurveTo(-r * 0.92, r * 0.5, -r * 0.7, r * 0.95 * long, -r * 0.05, r * 1.02 * long); q.bezierCurveTo(-r * 0.4, r * 0.5, -r * 0.62, 0, -r * 0.55, -r * 0.7); q.closePath(); }, s.dark); c.globalAlpha /= 0.3;
  // ear
  if (who !== 'juno' && who !== 'hettie' && who !== 'mara') { const e = who === 'emil' ? 3.4 : 2.3; ell(c, -r * 0.62, 0.8, e * 0.75, e, s.skin); ell(c, -r * 0.62, 1, e * 0.35, e * 0.5, s.dark); }
  // cheeks
  if (ch > 0 || who === 'timur' || who === 'hettie') { c.globalAlpha *= 0.42 * max(ch, who === 'timur' || who === 'hettie' ? 0.6 : 0); ell(c, r * 0.02, r * 0.42, 2.5, 1.7, '#ff5a48'); ell(c, r * 0.86, r * 0.38, 1.6, 1.5, '#ff5a48'); c.globalAlpha /= 0.42 * max(ch, who === 'timur' || who === 'hettie' ? 0.6 : 0); }
  // eyes
  const open = max(0.06, min(1.4, eo * (o.blink ? 0.05 : 1))), big = who === 'juno' ? 1.28 : who === 'rook' || who === 'timur' ? 0.86 : 1, lx = max(-1, min(1, o.look?.x ?? 0.4)), ly = max(-1, min(1, o.look?.y ?? 0));
  for (const [ex, q] of [[r * 0.12, 1], [r * 0.72, 0.86]]) {
    const w = 2.25 * big * q, h = 2.65 * big * open;
    if (open < 0.3) { c.lineCap = 'round'; bend(c, ex - w, -1 + (o.mood === 'laugh' ? 0.6 : 0), ex, -1 + (o.mood === 'laugh' ? -1.8 : 1), ex + w, -1 + (o.mood === 'laugh' ? 0.6 : 0), 0.95, '#2a1a22'); continue; }
    ell(c, ex, -1, w, h, '#fffaf0'); c.save(); c.beginPath(); c.ellipse(ex, -1, w, h, 0, 0, 7); c.clip(); ell(c, ex + lx * w * 0.42, -1 + ly * h * 0.36, 1.35 * big, 1.5 * big, '#2a1a22'); ell(c, ex + lx * w * 0.42 + 0.45, -1.6 + ly * h * 0.36, 0.45, 0.45, '#fff');
    if (eo < 0.95) box(c, ex - w - 0.5, -1 - h - 0.5, w * 2 + 1, h * (1.05 - eo) * 1.7 + 0.5, s.dark); c.restore();
  }
  const by = -5.1 - bh * 1.15 + (o.mouth > 0 ? sin(t * 6) * 0.25 : 0), brow = who === 'rook' || who === 'teo' ? 1.9 : who === 'timur' ? 2 : who === 'odile' ? 1 : 1.35, bc = who === 'odile' ? '#6d6a78' : who === 'rook' || who === 'teo' ? '#dcd8cc' : s.hair;
  c.lineCap = 'round'; ink(c, [[r * 0.12 - 2.4, by + bt * 1.3], [r * 0.12 + 1.9, by - bt * 1.5]], brow, bc); ink(c, [[r * 0.72 - 1.5, by - bt * 1.5], [r * 0.72 + 1.8, by + bt * 1.3]], brow, bc);
  // nose
  const nl = { odile: 4.2, teo: 4.6, timur: 4, rook: 3.8, ilya: 3.4, hettie: 2.4, juno: 1.5, emil: 2.8, me: 2.4, mara: 2.4 }[who], nh = who === 'timur' || who === 'rook' ? 2.6 : 1.8;
  form(c, (q) => { q.moveTo(r * 0.44, -0.6); q.quadraticCurveTo(r * 0.5 + nl, 1.6, r * 0.45 + nl * 0.7, 3); q.quadraticCurveTo(r * 0.5, 2.5 + nh * 0.6, r * 0.3, 2.8); }, s.dark);
  // mouth
  const mx = r * 0.4, my = r * 0.58 + (who === 'timur' || who === 'rook' ? 0.6 : 0), mw = 2.9 * (o.mood === 'shock' ? 0.6 : 1), op = o.mouth, full = who === 'rook' || who === 'timur';
  if (who === 'rook') { form(c, (q) => { q.moveTo(-r * 0.78, 1); q.quadraticCurveTo(-r * 0.9, r * 1.55, r * 0.1, r * 1.75); q.quadraticCurveTo(r * 1.08, r * 1.5, r * 0.98, 2.4); q.quadraticCurveTo(r * 0.5, 2.6, r * 0.32, 3.4); q.quadraticCurveTo(-r * 0.2, 2.8, -r * 0.78, 1); }, s.hair); }
  if (op > 0.05 || o.mood === 'laugh' || o.mood === 'shock') { const h = 0.8 + max(op, o.mood === 'laugh' ? 0.75 : o.mood === 'shock' ? 0.6 : 0) * 3.1; ell(c, mx, my + h * 0.35, mw * (0.75 + mc * 0.18), h * 0.75, '#5a1c28'); ell(c, mx, my + h * 0.75, mw * 0.5, h * 0.32, '#e0605e'); if (mc > 0.6) box(c, mx - mw * 0.55, my - h * 0.36, mw * 1.1, 0.9, '#fffaf0', 0.4); }
  else bend(c, mx - mw * 0.85, my - mc * 0.7, mx, my + mc * 2.2, mx + mw * 0.85, my - mc * 0.7, 1, full ? '#7a3a36' : '#8a3a3c');
  // what is in front of the face
  if (who === 'timur') { form(c, (q) => { const u = r * 0.36; q.moveTo(u, 3.1); q.quadraticCurveTo(u + 5.5, 2.4, u + 6.6, 6.2); q.quadraticCurveTo(u + 3, 6.4, u, 4.8); q.quadraticCurveTo(u - 3.4, 6.8, u - 8.2, 6.2); q.quadraticCurveTo(u - 5.4, 2.4, u, 3.1); }, s.hair); c.globalAlpha *= 0.5; ell(c, -2, -r * 0.86, 3.6, 1.7, '#fff'); c.globalAlpha /= 0.5; form(c, (q) => { q.moveTo(-r * 0.98, -1); q.quadraticCurveTo(-r * 1.1, -r * 0.7, -r * 0.62, -r * 0.8); q.lineTo(-r * 0.55, 0); }, s.hair); }
  if (who === 'odile') { form(c, (q) => { q.moveTo(-r * 0.98, 0); q.bezierCurveTo(-r * 1.1, -r * 1.35, r * 0.75, -r * 1.65, r * 0.98, -r * 0.5); q.quadraticCurveTo(r * 0.2, -r * 1.05, -r * 0.5, -r * 0.2); }, s.hair); c.strokeStyle = '#4b3a3a'; c.lineWidth = 0.7; for (const e of [r * 0.12, r * 0.74]) { c.beginPath(); c.ellipse(e, -0.7, 3.1, 3.1, 0, 0, 7); c.stroke(); } ink(c, [[-r * 0.6, -0.7], [r * 0.12 - 3, -0.7]], 0.6, '#4b3a3a'); }
  if (who === 'teo') { form(c, (q) => { q.moveTo(-r * 0.95, -1.5); q.bezierCurveTo(-r * 1.15, -r * 1.4, r * 0.1, -r * 1.6, r * 0.5, -r * 1.12); q.quadraticCurveTo(-r * 0.3, -r * 0.95, -r * 0.55, -0.6); }, s.hair); }
  if (who === 'hettie') { form(c, (q) => { q.moveTo(-r * 0.98, -1); q.bezierCurveTo(-r * 1.05, -r * 1.5, r * 1.05, -r * 1.55, r * 1, -r * 0.42); q.quadraticCurveTo(r * 0.5, -r * 0.98, r * 0.1, -r * 0.72); q.quadraticCurveTo(-r * 0.5, -r * 0.5, -r * 0.62, 1.4); }, '#e2602e'); ink(c, [[-5, -r * 1.3], [4, -r * 1.02]], 1.2, '#f7d046'); for (const [a, b] of [[-7, -7], [-2, -11], [3, -10.5]]) { ink(c, [[a, b], [a - 1.8, b - 3]], 0.5, '#e8eef6'); ell(c, a - 1.8, b - 3, 0.9, 0.9, '#58c4e0'); } if (o.mood === 'sly') { ink(c, [[mx + 1, my + 0.6], [mx + 5, my + 1.4]], 0.4, '#e8eef6'); } }
  if (who === 'juno') { form(c, (q) => { q.moveTo(-r * 1.12, -r * 0.28); q.bezierCurveTo(-r * 1.1, -r * 1.7, r * 1.08, -r * 1.75, r * 1.12, -r * 0.42); q.closePath(); }, '#bfcbd9'); box(c, -r * 1.24, -r * 0.45, r * 2.5, 1.9, '#e3ebf4', 0.9); for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) ell(c, -6.3 + j * 1.2 + i * 2.6, -5.8 - j * 2.7, 0.7, 0.7, '#5d6c84'); ink(c, [[0, -r * 1.42], [0, -r * 1.9]], 0.8, '#e3ebf4'); ell(c, 0, -r * 1.95, 1.7, 1.7, '#ff5b4a'); ell(c, r * 1.02, 3.4, 2.2, 3.6, s.hair); }
  if (who === 'rook') { form(c, (q) => { q.moveTo(-r * 1.04, -r * 0.38); q.bezierCurveTo(-r * 1.15, -r * 1.55, r * 0.9, -r * 1.65, r * 0.98, -r * 0.55); q.closePath(); }, '#26304c'); form(c, (q) => { q.moveTo(-r * 0.2, -r * 0.62); q.quadraticCurveTo(r * 0.9, -r * 0.92, r * 1.55, -r * 0.42); q.quadraticCurveTo(r * 0.7, -r * 0.52, -r * 0.2, -r * 0.36); }, '#151b30'); ell(c, r * 0.35, -r * 0.92, 1.7, 1.7, '#e9b44a'); }
  if (who === 'ilya') { form(c, (q) => { q.moveTo(-r * 1.02, 2); q.bezierCurveTo(-r * 1.2, -r * 1.55, r * 0.6, -r * 1.7, r * 1.02, -r * 0.5); q.quadraticCurveTo(r * 0.75, -r * 0.7, r * 0.5, -r * 0.35); q.quadraticCurveTo(r * 0.3, -r * 0.75, 0, -r * 0.15); q.quadraticCurveTo(-r * 0.4, -r * 0.7, -r * 0.62, 1.4); }, s.hair); }
  if (who === 'emil') { form(c, (q) => { q.moveTo(-r * 0.98, 0); q.bezierCurveTo(-r * 1.15, -r * 1.5, r * 0.9, -r * 1.65, r * 1, -r * 0.45); q.quadraticCurveTo(r * 0.4, -r * 0.9, -r * 0.35, -r * 0.85); q.quadraticCurveTo(-r * 0.6, -r * 0.4, -r * 0.68, 0); }, s.hair); }
  if (who === 'mara') { form(c, (q) => { q.moveTo(-r * 0.98, 1); q.bezierCurveTo(-r * 1.1, -r * 1.5, r * 1, -r * 1.55, r * 1, -r * 0.4); q.quadraticCurveTo(r * 0.3, -r * 0.95, -r * 0.6, 0.5); }, s.hair); }
  if (who === 'me') { form(c, (q) => { q.moveTo(-r * 1.02, 1.5); q.bezierCurveTo(-r * 1.25, -r * 1.5, r * 0.7, -r * 1.75, r * 1.04, -r * 0.42); q.quadraticCurveTo(r * 0.75, -r * 0.62, r * 0.62, -r * 0.42); q.quadraticCurveTo(r * 0.38, -r * 0.92, r * 0.08, -r * 0.42); q.quadraticCurveTo(-r * 0.2, -r * 0.92, -r * 0.62, 1); }, s.hair); form(c, (q) => { q.moveTo(-5, -r * 1.05); q.quadraticCurveTo(-7, -r * 1.75, -1.5, -r * 1.85); q.quadraticCurveTo(-4, -r * 1.4, 0, -r * 1.18); }, s.hair); form(c, (q) => { q.moveTo(0, -r * 1.15); q.quadraticCurveTo(1, -r * 1.65, 5, -r * 1.55); q.quadraticCurveTo(3, -r * 1.35, 4, -r * 1.05); }, s.hair); }
}

/**
 * One person. o: { x, y, face, walk, speed, mood, mouth, talking, look, blink, t, sit, slide, candle }
 * Answers with where the hand with the candle is, in the caller's own places.
 */
export function person(c, who, o) {
  const s = SPEC[who], t = o.t; c.save(); c.translate(o.x, o.y); c.scale(o.face < 0 ? -1 : 1, 1); c.lineCap = 'round'; c.lineJoin = 'round';
  const run = min(1, abs(o.speed) / 60), bob = run > 0.1 ? -abs(sin(o.walk * PI * 2)) * 2 : sin(t * 1.9 + s.tall) * 0.35, sh = -s.tall + s.head * 2 + 3.5, W = s.wide;
  if (o.slide) c.rotate(0.2);
  if (!o.half) legs(c, s, { ...o, who });
  c.translate(0, bob); if (run > 0.1 && !o.slide) c.rotate(0.055 * run);
  const [H1, H2] = hands(o, s, sh); let hand = H1; if (o.candle) hand = run > 0.1 ? [10.5, sh + 10] : [10, sh + 9];
  const sleeve = { me: '#dfe6f6', odile: '#2f6b58', timur: s.skin, juno: '#f2efe6', rook: '#2c3f6e', teo: '#fff3e4', hettie: '#e9a934', ilya: '#8d97ab', emil: '#7584a6', mara: '#37aea6' }[who], aw = { timur: 6.4, rook: 6.4, juno: 3.8, hettie: 5.2 }[who] ?? 4.4;
  if (who === 'juno') form(c, (q) => { const f = sin(t * 3 + o.walk * 9) * 2 + run * 7; q.moveTo(-3, sh + 1); q.quadraticCurveTo(-9 - f, -16, -10 - f * 1.5, -5); q.lineTo(5, -6); q.lineTo(4, sh + 1); }, '#e8463c');
  arm(c, -W * 0.36, sh + 3.5, H2[0], H2[1], aw, shadeOf(sleeve.startsWith('#') ? sleeve : '#888888'), s.skin, -1);
  // the body
  const hem = -s.leg + 1;
  const trunk = (top, bottom, col, y1 = hem) => form(c, (q) => { q.moveTo(-top / 2, sh + 1.5); q.quadraticCurveTo(0, sh - 2.5, top / 2, sh + 1.5); q.quadraticCurveTo(bottom / 2 + 1.5, (sh + y1) / 2, bottom / 2, y1); q.quadraticCurveTo(0, y1 + 1.6, -bottom / 2, y1); q.quadraticCurveTo(-bottom / 2 - 1.5, (sh + y1) / 2, -top / 2, sh + 1.5); }, col);
  if (who === 'me') { trunk(W, W + 2, '#dfe6f6'); c.save(); c.clip(); for (let i = -4; i < 5; i++) box(c, i * 3.4 - 0.6, sh - 4, 1.2, 40, '#8ea6dc'); c.restore(); for (let i = 0; i < 3; i++) ell(c, 2.4, sh + 8 + i * 4.4, 0.8, 0.8, '#f26a4b'); }
  if (who === 'odile') { trunk(W, W + 6, '#2f6b58', -8); box(c, -W / 2 - 1, -30, W + 3, 2, '#1d4a3c'); ink(c, [[1.6, sh + 2], [2.6, -9]], 0.7, '#1d4a3c'); for (let i = 0; i < 4; i++) ell(c, 3.6, sh + 6 + i * 6, 0.8, 0.8, '#e9b44a'); c.strokeStyle = '#e9b44a'; c.lineWidth = 0.9; c.beginPath(); c.arc(-4, -26, 3, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { const a = 1 + i * 0.4 + sin(t * 2.4 + o.walk * 12) * 0.12; ink(c, [[-4 + cos(a) * 3, -26 + sin(a) * 3], [-4 + cos(a) * 8, -26 + sin(a) * 8]], 1.1, '#e9b44a'); } form(c, (q) => { q.moveTo(-3, sh + 1); q.lineTo(1.5, sh + 5); q.lineTo(5, sh + 0.6); q.lineTo(3, sh - 1); }, '#f4eee2'); }
  if (who === 'timur') { trunk(W - 5, W + 3, '#5d86b0'); form(c, (q) => { q.moveTo(-5, sh + 3); q.lineTo(8, sh + 3); q.quadraticCurveTo(15.5, -24, 12, -7); q.lineTo(-7, -7); q.quadraticCurveTo(-9, -22, -5, sh + 3); }, '#fff6e6'); c.globalAlpha *= 0.5; ell(c, 4, -20, 4, 5, '#ffffff'); ell(c, 8, -28, 1.6, 2.4, '#dcc59a'); c.globalAlpha /= 0.5; ink(c, [[-8, -24], [13, -24]], 1, '#dccbb0'); }
  if (who === 'juno') { trunk(W, W + 3, '#f2efe6', hem + 1); ell(c, 1.5, sh + 8, 3, 3, '#f2c33c'); cut(c, [[1.5, sh + 5.6], [3.4, sh + 9.6], [-0.4, sh + 9.6]], '#e8463c'); box(c, -5, hem - 3, 11, 2, '#3a6ea8'); }
  if (who === 'rook') { trunk(W - 3, W + 1, '#2c3f6e'); c.globalAlpha *= 0.35; for (let i = -3; i < 4; i++) ink(c, [[i * 3, sh + 3], [i * 3.3, hem - 3]], 0.7, '#8fa6dc'); c.globalAlpha /= 0.35; box(c, -W / 2, hem - 3.4, W, 3.4, '#22325a', 1); box(c, -5.5, sh - 3, 12, 5, '#34497e', 2.4); }
  if (who === 'teo') { trunk(W, W + 1, '#fff3e4'); form(c, (q) => { q.moveTo(-W / 2, sh + 1.5); q.lineTo(1, sh + 1); q.lineTo(4, sh + 13); q.lineTo(3, hem); q.lineTo(-W / 2 - 1, hem); }, '#8a3f63'); form(c, (q) => { q.moveTo(W / 2, sh + 1.5); q.lineTo(5.4, sh + 1.4); q.lineTo(4, sh + 13); q.lineTo(W / 2 + 0.6, hem); }, '#8a3f63'); cut(c, [[3, sh + 2.6], [-1.2, sh], [-1.2, sh + 5]], '#26223a'); cut(c, [[3, sh + 2.6], [7, sh], [7, sh + 5]], '#26223a'); }
  if (who === 'hettie') { trunk(W - 7, W + 5, '#e9a934', -6); c.save(); c.clip(); c.globalAlpha *= 0.55; for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) ell(c, -13 + i * 5 + (j % 2) * 2.5, sh + 4 + j * 4.4, 0.9, 0.9, '#fff0c0'); c.restore(); c.lineWidth = 1.7; c.strokeStyle = '#fff6da'; c.beginPath(); c.moveTo(-4, sh + 1); c.quadraticCurveTo(-3, sh + 12, -2.6, sh + 19); c.moveTo(6, sh + 1); c.quadraticCurveTo(7.4, sh + 10, 7, sh + 15); c.stroke(); ell(c, 8.6, sh + 6, 2.5, 2.2, '#c93a4c'); }
  if (who === 'ilya') { trunk(W, W + 2, '#8d97ab'); form(c, (q) => { q.moveTo(-6, sh + 2); q.quadraticCurveTo(-9, sh - 4, -3, sh - 3); q.lineTo(4, sh - 1); q.quadraticCurveTo(6.4, sh + 2, 2, sh + 4); }, '#78839a'); ink(c, [[1.6, sh + 4], [1.2, sh + 10]], 0.7, '#eef1f7'); ink(c, [[4.2, sh + 4], [4.6, sh + 9]], 0.7, '#eef1f7'); box(c, -4.4, hem - 10, 10, 6, '#7a849a', 2); }
  if (who === 'emil') { trunk(W + 1, W + 3, '#7584a6', hem + 2); cut(c, [[0, sh + 1], [6, sh + 1], [3, sh + 12]], '#fdf8ee'); cut(c, [[2.2, sh + 1.5], [4.2, sh + 1.5], [5, sh + 9], [3.2, sh + 12], [1.6, sh + 9]], '#d9483f'); box(c, -4.5, sh + 7, 4.4, 3, '#f7d046', 0.6); }
  if (who === 'mara') { trunk(W, W + 1, '#37aea6'); cut(c, [[1, sh + 1], [5.4, sh + 1], [3.2, sh + 7]], s.skin); form(c, (q) => { q.moveTo(-W / 2 - 1, sh + 1); q.lineTo(-1, sh + 0.6); q.lineTo(-2, hem + 5); q.lineTo(-W / 2 - 2.4, hem + 5); }, '#e6d5bd'); c.lineWidth = 1; c.strokeStyle = '#3a3a55'; c.beginPath(); c.moveTo(-1, sh + 1); c.quadraticCurveTo(3, sh + 14, 7, sh + 1); c.stroke(); }
  // the head
  c.save(); c.translate(1.2, sh - s.head + 1.2); face(c, who, s, o); c.restore();
  if (who === 'me') { c.lineWidth = 6; c.strokeStyle = '#ff6a45'; bend(c, -5, sh + 1.4, 2, sh + 5, 7, sh + 0.8, 5.6, '#ff6a45'); bend(c, -4, sh - 0.6, 2, sh + 2.6, 6.6, sh - 0.6, 1.2, '#ffa27a'); }
  arm(c, W * 0.34, sh + 3.8, hand[0], hand[1], aw, sleeve, s.skin, o.candle ? -0.4 : 1);
  if (o.candle) { box(c, hand[0] - 2.6, hand[1] - 3.4, 7.4, 4.8, '#8fd0c4', 1.4); c.lineWidth = 0.9; c.strokeStyle = '#8fd0c4'; c.beginPath(); c.arc(hand[0] + 5.4, hand[1] - 1.2, 1.5, -1.5, 1.5); c.stroke(); box(c, hand[0] - 0.4, hand[1] - 8.4, 2.6, 5.4, '#fff3d6'); }
  const m = c.getTransform(); c.restore(); void m;
  const f = o.face < 0 ? -1 : 1, tilt = o.slide ? 0.2 : run > 0.1 ? 0.055 * run : 0, px = hand[0] + 0.9, py = hand[1] - 10 + bob; return { x: o.x + f * (px * cos(tilt) - py * sin(tilt)), y: o.y + px * sin(tilt) + py * cos(tilt), neck: { x: o.x - f * 4, y: o.y + sh + 1 + bob }, head: { x: o.x + f * 1.2, y: o.y + sh - s.head + bob } };
}

/** The cat of the house, who has many names. */
export function cat(c, o) {
  const t = o.t, run = min(1, abs(o.speed) / 40), ph = o.walk * PI * 2, F = '#3a3148', L = '#f4e6d4'; c.save(); c.translate(o.x, o.y); c.scale(o.face < 0 ? -1 : 1, 1); c.lineCap = 'round';
  if (run > 0.1) { for (const [x, k] of [[-6, 0], [-3.5, 1.6], [5, 3.1], [7, 4.7]]) ink(c, [[x, -6], [x + sin(ph * 1.5 + k) * 3.4, -0.6]], 2.4, F); ell(c, 0, -8.4, 10, 5, F); bend(c, -9, -9, -15, -10, -15 + sin(t * 4), -19, 2.6, F); c.translate(9.4, -12.4); }
  else { bend(c, -6, -2, -15, -1.4, -14 + sin(t * 1.4) * 2, -7 - sin(t * 1.4) * 2, 2.8, F); form(c, (q) => { q.moveTo(-9, 0); q.bezierCurveTo(-12, -12, -2, -16, 3, -14); q.bezierCurveTo(7, -10, 6, -4, 6.4, 0); }, F); form(c, (q) => { q.moveTo(1.6, -11); q.quadraticCurveTo(7, -8, 5.4, 0); q.lineTo(1.6, 0); }, L); c.translate(3.6, -16.6); }
  cut(c, [[-4.8, -2], [-4.2, -8.4], [-0.6, -4.6]], F); cut(c, [[1.6, -4.6], [4.8, -8.4], [5.4, -1.6]], F); ell(c, 0.4, 0, 6.3, 5.1, F); ell(c, 2, 2.2, 3.4, 2.3, L); ell(c, 2.4, 0.9, 0.9, 0.6, '#ff9a8a');
  const shut = sin(t * 0.7) > 0.93 || o.purr; for (const x of [-1.6, 3.9]) { if (shut) bend(c, x - 1.3, -0.8, x, 0.4, x + 1.3, -0.8, 0.7, '#ffd95a'); else { ell(c, x, -1, 1.5, 1.6, '#ffd95a'); ell(c, x + 0.3, -1, 0.5, 1.4, '#20182c'); } } c.restore();
}
/** The candle's flame: a thing of light, drawn over the dark. */
export function flame(c, x, y, t, k = 1) {
  const f = 1 + sin(t * 13) * 0.08 + sin(t * 7.7 + 1) * 0.08, lean = sin(t * 3.1) * 0.8; c.save(); c.translate(x, y); c.scale(k, k);
  form(c, (q) => { q.moveTo(-1.7, 0); q.bezierCurveTo(-2.4, -3, lean - 0.6, -4, lean, -7.4 * f); q.bezierCurveTo(lean + 0.8, -4, 2.4, -3, 1.7, 0); q.quadraticCurveTo(0, 1.2, -1.7, 0); }, '#ffb03a'); form(c, (q) => { q.moveTo(-1, 0); q.bezierCurveTo(-1.4, -2, lean * 0.6 - 0.3, -2.6, lean * 0.6, -4.6 * f); q.bezierCurveTo(lean * 0.6 + 0.4, -2.6, 1.4, -2, 1, 0); }, '#fff6c8'); c.restore();
}
