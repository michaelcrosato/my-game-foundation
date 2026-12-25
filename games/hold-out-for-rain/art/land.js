// The places: five hours of one afternoon, each with its own sky, crop and soil. Painted once into strips, then slid about.
export const HOURS = {
  noon: { sky: ['#2f93d2', '#86c8e4', '#e9f0cf'], cloud: ['#ffffff', '#cfe3e6'], storm: 0.16, stormy: ['#7d93a8', '#5a7088'], hills: ['#8fb99a', '#6da06a', '#557f4b'], crop: ['#f3d477', '#e2b142', '#bf8427', '#8a5a1f'], lit: '#fff0a8', leaf: '#8a9a3c', soil: ['#7a5238', '#4a3027', '#2f1f1c'], sun: [0.24, 0.12, '#fff7cf'], back: 'wheat' },
  two: { sky: ['#64b3c8', '#bfe0d3', '#fdeac4'], cloud: ['#fffdf2', '#e2dcc4'], storm: 0.3, stormy: ['#73889b', '#4f6479'], hills: ['#9cc0a2', '#79ab74', '#4d8449'], crop: ['#b9d07a', '#86b150', '#55853a', '#335a2c'], lit: '#e6f3a4', leaf: '#3f7a35', soil: ['#6a4a36', '#402b24', '#291c1a'], sun: [0.2, 0.16, '#fffbe0'], back: 'poppy' },
  four: { sky: ['#0b6283', '#3ea3a8', '#ffe3a1'], cloud: ['#fff3cf', '#7fc0b4'], storm: 0.46, stormy: ['#3b5f74', '#27465c'], hills: ['#4c9a92', '#2f7a6c', '#1f5a4c'], crop: ['#f2c230', '#4f9a4e', '#2c6f41', '#174832'], lit: '#ffe77a', leaf: '#2f7d3f', soil: ['#5d4030', '#382521', '#231817'], sun: [0.16, 0.3, '#fff0b0'], back: 'sun' },
  six: { sky: ['#40406e', '#93779c', '#f7bb8c'], cloud: ['#f6c9a8', '#7b6791'], storm: 0.62, stormy: ['#3f3d63', '#2b2b4b'], hills: ['#7d6f98', '#5f5681', '#443f66'], crop: ['#e6e3b4', '#b9c193', '#7f9479', '#4d5f58'], lit: '#fff6d2', leaf: '#6f8a68', soil: ['#554049', '#332733', '#201a26'], sun: [0.1, 0.52, '#ffd9a0'], back: 'barley' },
  storm: { sky: ['#121a29', '#2c3b4e', '#d8ab49'], cloud: ['#4a5a6b', '#1b2534'], storm: 0.95, stormy: ['#2b394a', '#141c2b'], hills: ['#33454f', '#25343d', '#182229'], crop: ['#ffdc6a', '#dfa22f', '#9a661f', '#54361a'], lit: '#fff3b0', leaf: '#7e8a33', soil: ['#4a352c', '#2a1e1e', '#181316'], sun: [0.06, 0.6, '#ffe08a'], back: 'wheat' },
};
export const ORDER = ['noon', 'two', 'four', 'six', 'storm'];

const rolls = (seed) => { let s = seed * 104729 + 7; return (a = 1, b = null) => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; const v = s / 0x7fffffff; return b === null ? v * a : a + v * (b - a); }; };
const sheet = (doc, w, h) => { const c = doc.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };

/** A cloud with a flat foot, cut from two sheets of paper. */
function cloud(g, x, y, s, [light, dark], r) {
  const n = 5 + Math.floor(r(3)), peak = r(0.3, 0.7), lumps = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, k = Math.max(0.25, 1 - Math.abs(t - peak) * 1.5); return [x + (t - 0.5) * s * 2, y, s * (0.14 + 0.26 * k) * r(0.8, 1.15)]; });
  g.save(); g.beginPath(); g.rect(x - s * 2, y - s * 2, s * 4, s * 2); g.clip();
  for (const [col, ox, oy, k] of [[light, 0, 0, 1], [dark, s * 0.05, s * 0.12, 0.97]]) { g.fillStyle = col; g.beginPath(); for (const [a, b, q] of lumps) { g.moveTo(a + ox + q * k, b + oy - q * 0.35); g.arc(a + ox, b + oy - q * 0.35, q * k, 0, 7); } g.rect(x - s * 0.95 + ox, y - s * 0.12 + oy, s * 1.9, s * 0.2); if (col === dark) { g.globalAlpha = 0.55; } g.fill(); g.globalAlpha = 1; }
  g.restore();
}
/** The storm: a heap of billows with an anvil on top, a field nearer each time, its left side lit by what is left of the sun. */
function storm(g, w, h, foot, P, r) {
  const k = P.storm, left = w * (0.98 - k * 0.98), top = foot - h * (0.13 + k * 0.62), [a, b] = P.stormy, rim = mix(a, P.sky[2], 0.42), size = h * (0.028 + k * 0.026);
  const lay = (dx, dy, col, edge, q) => {
    const pts = [], t0 = top + dy, l0 = left + dx, n = Math.max(5, Math.round((foot - t0) / (q * 1.05)));
    for (let i = 0; i <= n; i++) { const t = i / n, belly = Math.sin(t * Math.PI) * w * 0.03 * k; pts.push([l0 + w * 0.13 * (1 - t) * k - belly + r(-0.4, 0.4) * q - (t > 0.86 ? w * 0.09 * k : 0), foot + (t0 - foot) * t, q * r(0.8, 1.5)]); }
    const m = Math.ceil((w + q * 2 - l0) / (q * 1.2)); for (let i = 1; i <= m; i++) pts.push([l0 + i * q * 1.2, t0 + r(-0.5, 0.5) * q + (i / m) * q, q * r(0.9, 1.6)]);
    for (const [c, ox, oy] of [[edge, 0, 0], [col, q * 0.2, q * 0.24]]) { g.fillStyle = c; g.beginPath(); g.moveTo(w + 40, foot + 6); for (const [x, y] of pts) g.lineTo(x + ox, y + oy); g.lineTo(w + 40, t0); g.fill(); g.beginPath(); for (const [x, y, z] of pts) { g.moveTo(x + ox + z, y + oy); g.arc(x + ox, y + oy, z, 0, 7); } g.fill(); }
  };
  lay(0, 0, a, rim, size); lay(w * 0.13 * (0.5 + k), h * 0.07 * (0.4 + k), mix(a, b, 0.5), mix(a, rim, 0.35), size * 1.1); lay(w * 0.3 * (0.5 + k), h * 0.17 * (0.4 + k), b, mix(b, a, 0.6), size * 1.15);
  // rain hanging under it, far away
  g.save(); g.strokeStyle = mix(b, P.sky[2], 0.3); g.lineWidth = Math.max(1, w / 300); const l2 = left + w * 0.2;
  for (let i = 0; i < 70 * k + 8; i++) { const x = r(l2, w), y = foot - r(h * 0.06, h * 0.24) * (0.5 + k); g.globalAlpha = r(0.15, 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x - h * 0.02, foot); g.stroke(); } g.restore();
}
export const mix = (a, b, t) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };

export function paintSky(doc, name, w, h, foot, sharp) {
  const P = HOURS[name], [c, g] = sheet(doc, w * sharp, h * sharp), r = rolls(name.length * 31 + name.charCodeAt(0)); g.scale(sharp, sharp);
  const s = g.createLinearGradient(0, 0, 0, foot); s.addColorStop(0, P.sky[0]); s.addColorStop(0.55, P.sky[1]); s.addColorStop(1, P.sky[2]); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const [sx, sy, sc] = P.sun, R = Math.max(w, h) * 0.5, glow = g.createRadialGradient(sx * w, sy * foot, 0, sx * w, sy * foot, R); glow.addColorStop(0, sc); glow.addColorStop(0.12, `${sc}aa`); glow.addColorStop(1, `${sc}00`); g.fillStyle = glow; g.fillRect(0, 0, w, h);
  if (P.storm < 0.8) { g.fillStyle = sc; g.beginPath(); g.arc(sx * w, sy * foot, Math.min(w, h) * 0.055, 0, 7); g.fill(); }
  const u = Math.min(w, h * 0.8);
  const some = P.storm > 0.8 ? 0 : 5; for (let i = 0; i < some; i++) cloud(g, [0.62, 0.08, 0.5, 0.02, 0.4][i] * w + r(-0.08, 0.08) * w, foot * (0.2 + i * 0.145 + r(0.04)), u * [0.3, 0.17, 0.12, 0.2, 0.1][i], P.cloud, r);
  storm(g, w, h, foot, P, r);
  // long brush strokes of light, as in a poster print
  g.globalAlpha = 0.08; g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const y = r(foot), x = r(w); g.fillRect(x, y, r(w * 0.1, w * 0.5), r(0.6, 2)); }
  g.globalAlpha = 0.05; for (let i = 0; i < w * h / 160; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(r(w), r(h), 1.3, 1.3); }
  return c;
}
/** The far country: hills, hedges, little woods. It joins up with itself. */
export function paintHills(doc, name, wide, tall, sharp) {
  const P = HOURS[name], [c, g] = sheet(doc, wide * sharp, tall * sharp), r = rolls(5 + name.length); g.scale(sharp, sharp);
  const wave = (x, k) => Math.sin((x / wide) * Math.PI * 2 * (k + 1) + k * 2) * 0.55 + Math.sin((x / wide) * Math.PI * 2 * (k * 2 + 3) + k) * 0.3;
  for (let k = 0; k < 3; k++) {
    const at = tall * (0.36 + k * 0.17), y = (x) => at - wave(x, k) * tall * (0.15 - k * 0.025);
    g.fillStyle = P.hills[k]; g.beginPath(); g.moveTo(0, tall); for (let x = 0; x <= wide; x += 6) g.lineTo(x, y(x)); g.lineTo(wide, tall); g.fill();
    g.strokeStyle = mix(P.hills[k], '#101820', 0.22); g.lineWidth = tall * 0.012;
    for (let i = 0; i < 3; i++) { const x = r(wide * 0.06, wide * 0.8), d = r(0.25, 0.6) * tall; g.beginPath(); g.moveTo(x, y(x)); g.quadraticCurveTo(x + d * 0.5, y(x) + tall * 0.1, x + d, tall); g.stroke(); }
    for (let i = 0; i < 16 + k * 8; i++) { const x = r(tall * 0.1, wide - tall * 0.1), q = tall * r(0.018, 0.04) * (1 + k * 0.4); g.fillStyle = mix(P.hills[k], '#101820', r(0.16, 0.34)); g.beginPath(); g.ellipse(x, y(x) - q * 0.4, q * r(0.8, 1.5), q, 0, 0, 7); g.fill(); }
  }
  return c;
}
/** A strip of standing crop, `U` px to the unit: many stalks, dark at the foot and lit at the head. */
export function paintCrop(doc, name, U, wide, tall, { thick = 1, count = 200, dim = 0, seed = 1, heads = 1 } = {}) {
  const P = HOURS[name], [c, g] = sheet(doc, wide * U, (tall + 0.6) * U), r = rolls(seed * 17 + name.length); g.scale(U, U); g.translate(0, tall + 0.6);
  const [top, mid, low, foot] = P.crop.map((v) => mix(v, P.sky[2], dim)), kind = P.back;
  const G = g.createLinearGradient(0, -tall, 0, 0); G.addColorStop(0, `${mid}00`); G.addColorStop(0.24, mid); G.addColorStop(0.62, low); G.addColorStop(1, foot); g.fillStyle = G; g.fillRect(0, -tall, wide, tall);
  g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = (i / count) * wide + r(-0.15, 0.15), h = tall * r(0.68, 1), lean = r(-0.25, 0.4), deep = i % 3, col = [low, mid, top][deep];
    for (const off of x < 1 ? [0, wide] : x > wide - 1 ? [0, -wide] : [0]) {
      g.strokeStyle = kind === 'sun' ? [foot, low, P.crop[1]][deep] : mix(col, foot, 0.25); g.lineWidth = 0.055 * thick; g.beginPath(); g.moveTo(x + off, 0); g.quadraticCurveTo(x + off, -h * 0.6, x + off + lean, -h); g.stroke();
      const X = x + off + lean, Y = -h;
      if (kind === 'wheat' || kind === 'barley') {
        g.strokeStyle = col; g.lineWidth = 0.15 * thick; g.beginPath(); g.moveTo(X - lean * 0.1, Y + 0.3); g.lineTo(X + lean * 0.35, Y - 0.32); g.stroke();
        g.lineWidth = 0.025; g.strokeStyle = deep === 2 ? P.lit : col; const L = kind === 'barley' ? 0.8 : 0.35; for (const d of [-0.16, 0, 0.16]) { g.beginPath(); g.moveTo(X + lean * 0.2, Y - 0.1); g.lineTo(X + lean * 0.6 + d, Y - 0.3 - L * 0.7); g.stroke(); }
      } else if (kind === 'poppy') {
        g.strokeStyle = col; g.lineWidth = 0.05; g.beginPath(); g.moveTo(X, Y + 0.6); g.quadraticCurveTo(X + 0.2, Y + 0.2, X + 0.5, Y + 0.35); g.stroke();
        if (i % 6 === 0) { g.fillStyle = deep === 2 ? '#e8432f' : '#b52b28'; g.beginPath(); g.ellipse(X, Y + 0.05, 0.27 * heads, 0.2 * heads, 0, 0, 7); g.fill(); g.fillStyle = '#ff7a55'; g.beginPath(); g.ellipse(X - 0.06, Y - 0.02, 0.13 * heads, 0.08 * heads, 0, 0, 7); g.fill(); }
        else if (i % 11 === 0) { g.fillStyle = '#fdf8e6'; g.beginPath(); g.arc(X, Y + 0.1, 0.13 * heads, 0, 7); g.fill(); g.fillStyle = '#f0b52e'; g.beginPath(); g.arc(X, Y + 0.1, 0.055 * heads, 0, 7); g.fill(); }
      } else {
        g.fillStyle = [foot, low, P.crop[1]][deep]; g.beginPath(); g.ellipse(X - 0.3, Y + h * 0.3, 0.42, 0.17, 0.5, 0, 7); g.ellipse(X + 0.3, Y + h * 0.45, 0.42, 0.17, -0.5, 0, 7); g.fill();
        if (i % 5 === 0) { g.fillStyle = deep === 2 ? '#f6bf25' : '#d99b1c'; g.beginPath(); g.ellipse(X, Y + 0.1, 0.38 * heads, 0.36 * heads, 0, 0, 7); g.fill(); g.fillStyle = '#5b3218'; g.beginPath(); g.arc(X, Y + 0.1, 0.17 * heads, 0, 7); g.fill(); }
      }
    }
  }
  return c;
}
/** The soil, cut open: where the thumb rests. Stones, roots, a worm, things lost by people. */
export function paintSoil(doc, name, U, wide, tall) {
  const P = HOURS[name], [c, g] = sheet(doc, wide * U, tall * U), r = rolls(9); g.scale(U, U);
  const G = g.createLinearGradient(0, 0, 0, tall); G.addColorStop(0, P.soil[0]); G.addColorStop(0.25, P.soil[1]); G.addColorStop(1, P.soil[2]); g.fillStyle = G; g.fillRect(0, 0, wide, tall);
  const [a, b, d] = P.soil;
  g.fillStyle = mix(a, '#ffffff', 0.12); for (let i = 0; i < 90; i++) { g.beginPath(); g.ellipse(r(wide), r(0.05, 0.5), r(0.05, 0.16), r(0.03, 0.08), 0, 0, 7); g.fill(); }
  g.lineCap = 'round'; g.strokeStyle = mix(a, P.crop[1], 0.3);
  for (let i = 0; i < 26; i++) { let x = r(0.5, wide - 0.5), y = 0; g.lineWidth = r(0.03, 0.07); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += r(-0.35, 0.35); y += r(0.15, 0.5); g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 46; i++) { const x = r(0.6, wide - 0.6), y = r(0.7, tall), q = r(0.08, 0.34); g.fillStyle = mix(b, i % 3 ? '#8b8a86' : '#c7a988', r(0.12, 0.4)); g.beginPath(); g.ellipse(x, y, q * 1.3, q, r(-0.5, 0.5), 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(x - q * 0.3, y - q * 0.35, q * 0.6, q * 0.25, 0, 0, 7); g.fill(); }
  for (const x of [5, 15.5]) { g.strokeStyle = '#d98a7a'; g.lineWidth = 0.17; g.beginPath(); g.moveTo(x, 1.7); g.bezierCurveTo(x + 0.5, 1.2, x + 0.7, 2.3, x + 1.3, 1.8); g.stroke(); g.strokeStyle = '#eeb09e'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(x + 0.1, 1.6); g.bezierCurveTo(x + 0.5, 1.2, x + 0.7, 2.2, x + 1.2, 1.76); g.stroke(); }
  // a mole asleep in its room, and a lost boot
  const mx = 10.5, my = 3.1; g.fillStyle = d; g.beginPath(); g.ellipse(mx, my, 1.35, 0.85, 0, 0, 7); g.fill(); g.strokeStyle = d; g.lineWidth = 0.55; g.beginPath(); g.moveTo(mx + 1, my); g.quadraticCurveTo(mx + 3.2, my + 0.4, mx + 4.4, my - 0.9); g.stroke();
  g.fillStyle = '#2b2733'; g.beginPath(); g.ellipse(mx - 0.1, my + 0.3, 0.85, 0.46, 0, 0, 7); g.fill(); g.fillStyle = '#403a4b'; g.beginPath(); g.ellipse(mx - 0.2, my + 0.14, 0.55, 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#e59a93'; g.beginPath(); g.arc(mx + 0.78, my + 0.38, 0.11, 0, 7); g.ellipse(mx + 0.35, my + 0.66, 0.2, 0.09, 0, 0, 7); g.fill();
  g.fillStyle = '#6b4230'; g.beginPath(); g.moveTo(20, 2.4); g.lineTo(20.6, 2.3); g.lineTo(20.7, 3.1); g.quadraticCurveTo(21.5, 3.1, 21.4, 3.5); g.lineTo(20.05, 3.5); g.fill(); g.strokeStyle = '#2d1c18'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(20, 3.53); g.lineTo(21.45, 3.53); g.stroke();
  return c;
}
