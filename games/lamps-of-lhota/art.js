// Every photograph in the game, made here. Each print is drawn twice, once for how pale a thing is and once for how far it
// stands out, then lit from the upper left, stained by the lake, grained, and snipped out with a white margin.
import { makeRng } from '../../base/index.js';

const g = (v) => { const k = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${k},${k},${k})`; };
const ga = (v, a) => { const k = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgba(${k},${k},${k},${a})`; };
const CREAM = [239, 229, 207];

/** Smooth noise, 0 to 1, on a small wrapped grid. */
function clouds(rng, n = 32) {
  const v = Float32Array.from({ length: n * n }, () => rng()), at = (x, y) => v[((y % n + n) % n) * n + ((x % n + n) % n)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; };
}

export function makeArt(doc) {
  const rng = makeRng('lhota-prints'), cloud = clouds(rng), cloud2 = clouds(rng, 64);
  const sheet = (w, h) => { const c = doc.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** Draws one print. draw(t, r, w, h): t takes tones, r takes heights. Returns a canvas. */
  function print(w, h, draw, { relief = 5, tide = 0.35, contrast = 1.15, grain = 0.09, warm = 1 } = {}) {
    const a = sheet(w, h), b = sheet(w, h), t = a.getContext('2d'), r = b.getContext('2d');
    t.fillStyle = g(0.5); t.fillRect(0, 0, w, h); r.fillStyle = g(0.3); r.fillRect(0, 0, w, h);
    draw(t, r, w, h);
    const T = t.getImageData(0, 0, w, h), R = r.getImageData(0, 0, w, h).data, D = T.data, ox = rng() * 99, oy = rng() * 99;
    const H = (x, y) => R[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4, fine = cloud2(x / 5 + ox, y / 5 + oy), big = cloud(x / 60 + ox, y / 46 + oy);
      const dx = (H(x + 1, y) - H(x - 1, y)) / 255 * relief + (fine - 0.5) * 0.35, dy = (H(x, y + 1) - H(x, y - 1)) / 255 * relief;
      const nl = Math.max(0, (dx * 0.52 + dy * 0.6 + 0.62) / Math.sqrt(dx * dx + dy * dy + 1));
      let v = D[k] / 255 * (0.32 + nl * 1.1) * (0.8 + big * 0.42);
      const line = Math.sin(y / 9 + big * 5) * 0.5 + 0.5; v *= 1 - tide * 0.3 * line * big;            // tide marks from twenty years of water
      v = (v - 0.5) * contrast + 0.5 + (rng() - 0.5) * grain; v = v < 0.05 ? 0.05 + v * 0.1 : v > 0.93 ? 0.93 : v;
      if (warm) { D[k] = v * 255; D[k + 1] = v * 249; D[k + 2] = v * 238; } else { D[k] = D[k + 1] = D[k + 2] = v * 255; }
      D[k + 3] = 255;
    }
    t.putImageData(T, 0, 0);
    return a;
  }

  // ---- things to photograph ----
  const both = (t, r) => ({
    box(x, y, w, h, tone, high) { t.fillStyle = g(tone); t.fillRect(x, y, w, h); if (high !== undefined) { r.fillStyle = g(high); r.fillRect(x, y, w, h); } },
    poly(p, tone, high) { for (const [c, v] of [[t, tone], [r, high]]) { if (v === undefined) continue; c.fillStyle = g(v); c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); } },
    shade(x, y, w, h, a) { t.fillStyle = `rgba(0,0,0,${a})`; t.fillRect(x, y, w, h); },
  });
  function stones(t, r, x, y, w, h, size, tone = 0.55) {
    t.fillStyle = g(tone * 0.6); t.fillRect(x, y, w, h); r.fillStyle = g(0.3); r.fillRect(x, y, w, h);
    for (let yy = y, row = 0; yy < y + h; row++) { const tall = size * rng.range(0.6, 1); for (let xx = x - rng() * size; xx < x + w;) { const long = size * rng.range(0.7, 1.9), l = Math.max(x, xx + 1.5), q = Math.min(x + w, xx + long - 1.5), b = Math.min(y + h, yy + tall - 1.5); if (q > l && b > yy) { t.fillStyle = g(tone * rng.range(0.75, 1.28)); t.fillRect(l, yy, q - l, b - yy); r.fillStyle = g(rng.range(0.5, 0.72)); r.beginPath(); r.roundRect(l, yy, q - l, b - yy, size * 0.2); r.fill(); } xx += long; } yy += tall; }
  }
  function bricks(t, r, x, y, w, h) { for (let yy = y, k = 0; yy < y + h; yy += 7, k++) for (let xx = x - (k % 2) * 8; xx < x + w; xx += 16) { const l = Math.max(x, xx), q = Math.min(x + w, xx + 15); if (q > l) { t.fillStyle = g(rng.range(0.32, 0.5)); t.fillRect(l, yy, q - l, 6); r.fillStyle = g(0.5); r.fillRect(l, yy, q - l, 6); } } }
  function plaster(t, r, x, y, w, h, tone, bare = 5) {
    t.fillStyle = g(tone); t.fillRect(x, y, w, h); r.fillStyle = g(0.6); r.fillRect(x, y, w, h);
    for (let i = 0; i < bare; i++) {                       // where it has fallen, the brick shows
      const cx = x + rng() * w, cy = y + h * (0.35 + rng() * 0.65), s = rng.range(18, 60), p = Array.from({ length: 11 }, (_, k) => { const a = k / 11 * 6.28, d = s * rng.range(0.55, 1.1); return [cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * 0.8]; });
      for (const c of [t, r]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.beginPath(); p.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.clip(); }
      t.fillStyle = g(0.2); t.fillRect(x, y, w, h); r.fillStyle = g(0.35); r.fillRect(x, y, w, h); bricks(t, r, Math.max(x, cx - s * 1.6), Math.max(y, cy - s), s * 3.2, s * 2.2);
      t.restore(); r.restore();
    }
    t.strokeStyle = ga(0.05, 0.45); t.lineWidth = 1.2; for (let i = 0; i < 6; i++) { t.beginPath(); let cx = x + rng() * w, cy = y + rng() * h * 0.4; t.moveTo(cx, cy); for (let k = 0; k < 7; k++) { cx += rng.range(-9, 9); cy += rng.range(6, 20); if (cy > y + h || cx < x || cx > x + w) break; t.lineTo(cx, cy); } t.stroke(); }
  }
  function slates(t, r, p, holes = 0) {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (const c of [t, r]) { c.save(); c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip(); }
    t.fillStyle = g(0.1); t.fillRect(x0, y0, x1 - x0, y1 - y0); r.fillStyle = g(0.2); r.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let x = x0; x < x1; x += 34) { t.fillStyle = g(0.4); t.fillRect(x, y0, 7, y1 - y0); r.fillStyle = g(0.5); r.fillRect(x, y0, 7, y1 - y0); }        // rafters, seen through what is gone
    const gone = Array.from({ length: holes }, () => [rng.range(x0, x1), rng.range(y0, y1), rng.range(24, 58)]);
    for (let y = y0, k = 0; y < y1; y += 11, k++) for (let x = x0 - (k % 2) * 9; x < x1; x += 18) { if (gone.some(([a, b, s]) => Math.hypot((x - a) * 0.8, y - b) < s * rng.range(0.8, 1.1)) || rng.chance(0.03)) continue; t.fillStyle = g(rng.range(0.24, 0.42)); t.fillRect(x, y, 17, 12); r.fillStyle = r.createLinearGradient(0, y, 0, y + 12); r.fillStyle.addColorStop(0, g(0.45)); r.fillStyle.addColorStop(1, g(0.75)); r.fillRect(x, y, 17, 12); }
    t.restore(); r.restore();
  }
  function hollow(t, r, x, y, w, h, { arch = false, frame = true, bars = true } = {}) {
    for (const [c, v] of [[t, 0.62], [r, 0.8]]) { if (!frame) break; c.fillStyle = g(v); c.beginPath(); if (arch) { c.moveTo(x - 7, y + h); c.lineTo(x - 7, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2 + 7, Math.PI, 0); c.lineTo(x + w + 7, y + h); } else c.rect(x - 7, y - 8, w + 14, h + 15); c.fill(); }
    const cut = t.createLinearGradient(0, y, 0, y + h); cut.addColorStop(0, g(0.02)); cut.addColorStop(1, g(0.14)); for (const [c, v] of [[t, cut], [r, g(0.1)]]) { c.fillStyle = v; c.beginPath(); if (arch) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); } else c.rect(x, y, w, h); c.fill(); }
    if (bars) { t.strokeStyle = g(0.42); t.lineWidth = 4; t.beginPath(); t.moveTo(x + w / 2, y + 2); t.lineTo(x + w / 2 + rng.range(-3, 3), y + h * rng.range(0.6, 1)); t.moveTo(x, y + h * 0.42); t.lineTo(x + w * rng.range(0.5, 1), y + h * 0.42); t.stroke(); }
  }
  function silt(t, r, w, h, y, tone = 0.42) { for (const [c, a, b] of [[t, tone, tone * 0.7], [r, 0.55, 0.35]]) { const q = c.createLinearGradient(0, y - 20, 0, h); q.addColorStop(0, g(a)); q.addColorStop(1, g(b)); c.fillStyle = q; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y + 6); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + rng.range(-9, 9)); c.lineTo(w, h); c.fill(); } }
  function sky(t, r, w, h) { const q = t.createLinearGradient(0, 0, 0, h); q.addColorStop(0, g(0.66)); q.addColorStop(1, g(0.9)); t.fillStyle = q; t.fillRect(0, 0, w, h); r.fillStyle = g(0.4); r.fillRect(0, 0, w, h); }
  function tree(t, r, w, h, seed) {
    const q = makeRng(seed), arm = (x, y, a, long, wide, d) => {
      const x2 = x + Math.cos(a) * long, y2 = y + Math.sin(a) * long;
      for (const [c, v] of [[t, 0.17 + d * 0.02], [r, 0.9]]) { c.strokeStyle = g(v); c.lineWidth = wide; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + q.range(-7, 7), (y + y2) / 2 + q.range(-5, 5), x2, y2); c.stroke(); }
      if (d < 7 && wide > 1.1) for (let k = 0, n = d < 1 ? 3 : 2; k < n; k++) arm(x2, y2, a + q.range(-0.75, 0.75) + (k - (n - 1) / 2) * 0.55, long * q.range(0.62, 0.84), wide * 0.64, d + 1);
    };
    sky(t, r, w, h); arm(w / 2, h, -Math.PI / 2 + q.range(-0.1, 0.1), h * 0.25, w * 0.072, 0); silt(t, r, w, h, h - 26, 0.36);
  }
  function person(t, r, x, foot, s, kind, q) {
    const coat = q.range(0.14, 0.5), wide = 46 * s, tall = 150 * s, y = foot - tall * 1.2;
    const round = (c, a, b, x0, x1) => { const v = c.createLinearGradient(x0, 0, x1, 0); v.addColorStop(0, g(a)); v.addColorStop(0.5, g(b)); v.addColorStop(1, g(a)); return v; };
    const body = (c, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x - wide * 0.42, y + 44 * s); c.quadraticCurveTo(x, y + 26 * s, x + wide * 0.42, y + 44 * s); c.lineTo(x + wide * (kind === 1 ? 0.7 : 0.5), foot - 26 * s); c.lineTo(x - wide * (kind === 1 ? 0.7 : 0.5), foot - 26 * s); c.fill(); };
    for (const dx of [-0.2, 0.2]) { t.fillStyle = g(0.09); t.fillRect(x + wide * dx - 7 * s, foot - 30 * s, 13 * s, 32 * s); }
    body(t, g(coat)); body(r, round(r, 0.2, 0.95, x - wide * 0.6, x + wide * 0.6));
    t.strokeStyle = ga(0.03, 0.5); t.lineWidth = 2 * s; t.beginPath(); t.moveTo(x + 2 * s, y + 46 * s); t.lineTo(x + 3 * s, foot - 28 * s); for (const e of [-1, 1]) { t.moveTo(x + e * wide * 0.36, y + 56 * s); t.lineTo(x + e * wide * 0.4, y + 116 * s); } t.stroke();
    t.fillStyle = g(0.78); t.beginPath(); t.ellipse(x, y + 18 * s, 13 * s, 17 * s, 0, 0, 7); t.fill(); r.fillStyle = round(r, 0.3, 0.95, x - 14 * s, x + 14 * s); r.beginPath(); r.ellipse(x, y + 18 * s, 13 * s, 17 * s, 0, 0, 7); r.fill();
    t.fillStyle = ga(0.05, 0.7); t.fillRect(x - 7 * s, y + 15 * s, 4 * s, 3 * s); t.fillRect(x + 3 * s, y + 15 * s, 4 * s, 3 * s); t.fillRect(x - 4 * s, y + 26 * s, 8 * s, 2 * s);
    t.fillStyle = g(kind === 1 ? q.range(0.55, 0.85) : 0.12);
    if (kind === 1) { t.beginPath(); t.ellipse(x, y + 10 * s, 16 * s, 15 * s, 0, Math.PI, 0); t.lineTo(x + 13 * s, y + 34 * s); t.lineTo(x + 9 * s, y + 12 * s); t.lineTo(x - 9 * s, y + 12 * s); t.lineTo(x - 13 * s, y + 34 * s); t.fill(); }
    else { t.beginPath(); t.ellipse(x, y + 8 * s, 21 * s, 5 * s, 0, 0, 7); t.fill(); t.fillRect(x - 12 * s, y - 7 * s, 24 * s, 14 * s); }
  }
  function letters(t, r, words, x, y, size, tone, high) { for (const [c, v] of [[t, tone], [r, high]]) { c.font = `${size}px Bevan, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = g(v); c.fillText(words, x, y); } }

  // name: [cell w, cell h, metres wide, metres high, outline as fractions, how to draw it, options]
  const B = {
    gable: [512, 512, 8.4, 8.4, [[0.02, 0.99], [0.03, 0.42], [0.01, 0.37], [0.47, 0.03], [0.55, 0.02], [0.99, 0.35], [0.97, 0.43], [0.98, 0.99]], (t, r, w, h) => {
      sky(t, r, w, h); const d = both(t, r); plaster(t, r, 22, 160, 468, 350, 0.72, 7); d.poly([[22, 200], [250, 24], [490, 200]], 0.66, 0.6);
      t.strokeStyle = g(0.16); t.lineWidth = 17; r.strokeStyle = g(0.95); r.lineWidth = 17; for (const c of [t, r]) { c.beginPath(); c.moveTo(0, 206); c.lineTo(250, 18); c.lineTo(512, 200); c.stroke(); }
      hollow(t, r, 222, 92, 58, 66, { arch: true, bars: false }); hollow(t, r, 80, 250, 76, 100); hollow(t, r, 356, 250, 76, 100); hollow(t, r, 212, 300, 88, 210, { bars: false }); d.shade(22, 206, 468, 12, 0.3); silt(t, r, w, h, 478); }],
    long: [768, 512, 13, 8.4, [[0.01, 0.99], [0.02, 0.5], [0, 0.47], [0.07, 0.13], [0.2, 0.12], [0.21, 0.02], [0.28, 0.02], [0.28, 0.12], [0.6, 0.14], [0.66, 0.24], [0.74, 0.11], [0.92, 0.12], [1, 0.46], [0.98, 0.51], [0.99, 0.99]], (t, r, w, h) => {
      sky(t, r, w, h); plaster(t, r, 14, 236, 744, 276, 0.64, 10); stones(t, r, 160, 10, 56, 70, 14, 0.5); slates(t, r, [[0, 240], [54, 62], [470, 66], [506, 124], [566, 56], [706, 60], [768, 236]], 3);
      for (const x of [60, 190, 470, 610]) hollow(t, r, x, 286, 74, 104); hollow(t, r, 330, 290, 86, 222, { bars: false }); both(t, r).shade(14, 240, 744, 16, 0.42); silt(t, r, w, h, 482); }],
    shop: [512, 640, 8.6, 10.8, [[0.02, 0.99], [0.03, 0.14], [0.2, 0.13], [0.22, 0.05], [0.42, 0.01], [0.6, 0.02], [0.78, 0.06], [0.8, 0.13], [0.97, 0.15], [0.98, 0.99]], (t, r, w, h) => {
      sky(t, r, w, h); const d = both(t, r); d.poly([[104, 90], [112, 30], [215, 6], [310, 10], [402, 36], [410, 90]], 0.7, 0.62); plaster(t, r, 16, 86, 480, 554, 0.74, 6); d.box(8, 80, 496, 16, 0.6, 0.9); d.box(16, 300, 480, 12, 0.6, 0.85);
      for (const x of [62, 216, 370]) hollow(t, r, x, 146, 78, 112); hollow(t, r, 48, 420, 150, 150); hollow(t, r, 316, 420, 150, 150); hollow(t, r, 220, 410, 74, 230, { bars: false });
      d.box(36, 330, 440, 58, 0.24, 0.72); letters(t, r, 'KOLONIÁL', 256, 361, 46, 0.86, 0.9); letters(t, r, '17', 256, 60, 34, 0.25, 0.4); silt(t, r, w, h, 606); }],
    barn: [768, 512, 12.5, 8.3, [[0.01, 0.99], [0.02, 0.44], [0, 0.41], [0.33, 0.05], [0.42, 0.1], [0.55, 0.06], [0.99, 0.38], [0.97, 0.45], [0.985, 0.99]], (t, r, w, h) => {
      sky(t, r, w, h); const d = both(t, r); stones(t, r, 14, 380, 740, 132, 30, 0.5); for (let x = 14; x < 754; x += 19) { const v = rng.range(0.24, 0.46), top = x < 340 ? 214 - x * 0.45 : 60 + (x - 340) * 0.36; if (rng.chance(0.05)) continue; d.box(x, top, 17, 390 - top, v, rng.range(0.5, 0.7)); }
      d.poly([[0, 214], [252, 26], [420, 30], [768, 200], [768, 226], [420, 62], [330, 50], [0, 240]], 0.2, 0.92); hollow(t, r, 262, 236, 220, 276, { frame: false, bars: false }); d.box(252, 222, 240, 17, 0.42, 0.9); d.poly([[482, 240], [596, 262], [594, 500], [482, 512]], 0.36, 0.7); for (let i = 0; i < 5; i++) d.shade(486 + i * 22, 246 + i * 4, 2, 250, 0.6); silt(t, r, w, h, 486); }],
    church: [512, 1024, 11.5, 23, [[0.02, 0.99], [0.04, 0.47], [0.24, 0.46], [0.26, 0.2], [0.24, 0.18], [0.38, 0.1], [0.46, 0.09], [0.485, 0.01], [0.52, 0.01], [0.54, 0.09], [0.63, 0.11], [0.76, 0.18], [0.74, 0.2], [0.76, 0.46], [0.97, 0.48], [0.98, 0.99]], (t, r, w, h) => {
      sky(t, r, w, h); const d = both(t, r); stones(t, r, 20, 480, 472, 544, 26, 0.62); stones(t, r, 130, 200, 250, 640, 24, 0.7);
      d.poly([[120, 190], [176, 116], [236, 92], [250, 20], [262, 20], [276, 92], [330, 116], [392, 190], [392, 212], [120, 212]], 0.2, 0.8); d.box(247, 10, 18, 70, 0.12, 0.9); d.box(236, 30, 40, 8, 0.12, 0.9);
      hollow(t, r, 214, 262, 84, 128, { arch: true, bars: false }); d.box(224, 330, 64, 60, 0.3, 0.6); for (const c of [t, r]) { c.fillStyle = g(c === t ? 0.8 : 0.8); c.beginPath(); c.arc(256, 466, 44, 0, 7); c.fill(); } t.strokeStyle = g(0.08); t.lineWidth = 5; t.beginPath(); t.moveTo(256, 466); t.lineTo(248, 434); t.moveTo(256, 466); t.lineTo(284, 482); t.stroke();
      hollow(t, r, 56, 610, 54, 170, { arch: true }); hollow(t, r, 402, 610, 54, 170, { arch: true }); hollow(t, r, 200, 780, 112, 240, { arch: true, bars: false }); d.shade(130, 212, 250, 14, 0.4); silt(t, r, w, h, 980); }],
    mill: [768, 640, 13, 10.8, [[0.01, 0.99], [0.02, 0.6], [0.09, 0.42], [0.3, 0.4], [0.31, 0.24], [0.29, 0.21], [0.5, 0.02], [0.66, 0.02], [0.985, 0.2], [0.97, 0.26], [0.985, 0.99]], (t, r, w, h) => {
      sky(t, r, w, h); const d = both(t, r); stones(t, r, 236, 130, 520, 510, 27, 0.58); slates(t, r, [[222, 146], [390, 12], [520, 12], [766, 130], [752, 170], [236, 166]], 2); for (const x of [330, 500, 640]) { hollow(t, r, x, 230, 62, 84); hollow(t, r, x, 400, 62, 90); }
      const cx = 176, cy = 456, R = 166; for (const [c, v, q] of [[t, 0.13, 0.3], [r, 0.95, 0.9]]) { c.strokeStyle = g(v); c.lineWidth = 24; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.lineWidth = 9; for (let a = 0; a < 6.28; a += 0.5236) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); } c.strokeStyle = g(q); c.lineWidth = 7; for (let a = 0; a < 6.28; a += 0.2618) { c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 26), cy + Math.sin(a) * (R - 26)); c.lineTo(cx + Math.cos(a + 0.12) * (R + 15), cy + Math.sin(a + 0.12) * (R + 15)); c.stroke(); } }
      silt(t, r, w, h, 604); }],
    dam: [512, 640, 26, 32.5, [[0.005, 0.995], [0.015, 0.06], [0.3, 0.052], [0.302, 0.01], [0.7, 0.012], [0.702, 0.055], [0.99, 0.05], [0.985, 0.995]], (t, r, w, h) => {
      const d = both(t, r); for (let y = 0; y < h; y += 40) for (let x = 0; x < w; x += 86) d.box(x, y, 85, 39, rng.range(0.56, 0.74), rng.range(0.56, 0.62)); d.box(0, 34, w, 14, 0.8, 0.95); d.box(150, 6, 212, 30, 0.7, 0.8); for (let x = 164; x < 350; x += 26) d.box(x, 12, 15, 18, 0.1, 0.2);
      for (const x of [40, 212, 384]) { hollow(t, r, x, 92, 88, 548, { arch: true, bars: false, frame: true }); t.fillStyle = g(0.33); t.beginPath(); t.moveTo(x + 14, h); t.lineTo(x + 14, 160); t.arc(x + 44, 160, 30, Math.PI, 0); t.lineTo(x + 74, h); t.fill(); }
      t.fillStyle = ga(0.95, 0.28); t.fillRect(0, 150, w, 10); for (let i = 0; i < 26; i++) { t.fillStyle = ga(rng.chance(0.5) ? 0.02 : 0.95, 0.12); t.fillRect(rng() * w, 40 + rng() * 60, rng.range(3, 14), rng.range(80, 420)); } }],
    treeA: [512, 512, 7.5, 7.5, [[0.4, 0.99], [0.42, 0.72], [0.2, 0.62], [0.05, 0.36], [0.14, 0.14], [0.4, 0.03], [0.7, 0.05], [0.93, 0.2], [0.95, 0.44], [0.78, 0.63], [0.58, 0.72], [0.61, 0.99]], (t, r, w, h) => tree(t, r, w, h, 'one'), { tide: 0.1, relief: 2 }],
    treeB: [384, 512, 5.6, 7.5, [[0.36, 0.99], [0.4, 0.7], [0.1, 0.55], [0.06, 0.27], [0.3, 0.05], [0.66, 0.02], [0.95, 0.22], [0.9, 0.5], [0.62, 0.7], [0.65, 0.99]], (t, r, w, h) => tree(t, r, w, h, 'seven'), { tide: 0.1, relief: 2 }],
    crowdA: [512, 320, 4.6, 2.9, [[0.02, 0.99], [0.03, 0.5], [0.09, 0.17], [0.2, 0.13], [0.27, 0.25], [0.37, 0.08], [0.47, 0.1], [0.53, 0.28], [0.61, 0.17], [0.71, 0.19], [0.77, 0.06], [0.88, 0.07], [0.97, 0.45], [0.98, 0.99]], (t, r, w, h) => { sky(t, r, w, h); const q = makeRng('a'); [[70, 0], [140, 1], [215, 0], [290, 1], [345, 1], [425, 0], [470, 1]].forEach(([x, k], i) => person(t, r, x, 312 + (i % 2) * 6, i % 2 ? 1.2 : 1.44, k, q)); }, { relief: 3, tide: 0, contrast: 1.3 }],
    crowdB: [512, 320, 4.6, 2.9, [[0.02, 0.99], [0.02, 0.4], [0.09, 0.1], [0.19, 0.08], [0.28, 0.27], [0.36, 0.3], [0.43, 0.14], [0.54, 0.13], [0.62, 0.33], [0.72, 0.36], [0.78, 0.11], [0.9, 0.1], [0.975, 0.42], [0.98, 0.99]], (t, r, w, h) => { sky(t, r, w, h); const q = makeRng('b'); [[68, 1], [160, 0], [248, 0], [330, 1], [436, 0], [388, 1]].forEach(([x, k], i) => person(t, r, x, 314, [1.45, 1, 1.4, 0.96, 1.45, 0.8][i], k, q)); }, { relief: 3, tide: 0, contrast: 1.3 }],
    hand: [512, 320, 4.4, 2.75, [[0.02, 0.72], [0.02, 0.24], [0.2, 0.16], [0.42, 0.06], [0.58, 0.16], [0.97, 0.27], [0.985, 0.43], [0.68, 0.5], [0.67, 0.74], [0.55, 0.93], [0.36, 0.9], [0.2, 0.75]], (t, r, w, h) => {
      sky(t, r, w, h); const soft = (c, f, p) => { c.fillStyle = f; c.beginPath(); p.forEach((q, i) => (i ? (q.length === 4 ? c.quadraticCurveTo(...q) : c.lineTo(...q)) : c.moveTo(...q))); c.closePath(); c.fill(); };
      const skin = 0.82, bar = (y0, y1) => { const v = r.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, g(0.25)); v.addColorStop(0.45, g(0.95)); v.addColorStop(1, g(0.2)); return v; };
      soft(t, g(0.16), [[0, 60], [118, 66], [122, 246], [0, 240]]); soft(r, bar(60, 246), [[0, 60], [118, 66], [122, 246], [0, 240]]); soft(t, g(0.9), [[112, 74], [142, 78], [146, 236], [114, 240]]); soft(r, bar(70, 240), [[112, 74], [142, 78], [146, 236], [114, 240]]);
      const palm = [[142, 88], [190, 56, 250, 70], [330, 90], [338, 230], [290, 286, 220, 270], [146, 226]]; soft(t, g(skin), palm); soft(r, bar(60, 280), palm);
      for (const [y, x] of [[96, 494], [142, 336], [184, 330], [226, 306]]) { const p = [[240, y], [x - 16, y + 2], [x, y + 20, x - 16, y + 40], [240, y + 42]]; soft(t, g(skin), p); soft(r, bar(y, y + 42), p); t.strokeStyle = ga(0.02, 0.55); t.lineWidth = 3; t.beginPath(); t.moveTo(250, y + 42); t.lineTo(x - 16, y + 41); t.stroke(); }
      const th = [[180, 74], [250, 24, 292, 40], [300, 58, 274, 74], [230, 110]]; soft(t, g(skin), th); soft(r, bar(24, 110), th); }, { relief: 4, tide: 0, contrast: 1.35, grain: 0.07 }],
    wall: [512, 128, 6.4, 1.6, [[0.01, 0.98], [0.015, 0.2], [0.2, 0.08], [0.45, 0.13], [0.7, 0.05], [0.985, 0.16], [0.99, 0.98]], (t, r, w, h) => { stones(t, r, 0, 0, w, h, 27, 0.62); }],
    graves: [512, 256, 5.2, 2.6, [[0.02, 0.99], [0.03, 0.4], [0.1, 0.22], [0.22, 0.24], [0.28, 0.5], [0.4, 0.5], [0.44, 0.04], [0.56, 0.04], [0.6, 0.48], [0.72, 0.5], [0.77, 0.2], [0.91, 0.18], [0.97, 0.45], [0.98, 0.99]], (t, r, w, h) => { sky(t, r, w, h); const d = both(t, r); d.poly([[24, 256], [28, 110], [70, 66], [112, 76], [124, 256]], 0.56, 0.8); d.box(244, 18, 24, 238, 0.4, 0.9); d.box(212, 62, 90, 22, 0.42, 0.9); d.poly([[380, 256], [388, 80], [430, 54], [472, 76], [486, 256]], 0.66, 0.8); d.box(160, 150, 48, 106, 0.5, 0.7); d.box(300, 160, 54, 96, 0.52, 0.7); silt(t, r, w, h, 232); }],
    boat: [512, 256, 6, 3, [[0.02, 0.74], [0.01, 0.33], [0.3, 0.42], [0.44, 0.4], [0.46, 0.06], [0.52, 0.05], [0.55, 0.38], [0.97, 0.2], [0.98, 0.36], [0.86, 0.86], [0.6, 0.98], [0.2, 0.97]], (t, r, w, h) => { sky(t, r, w, h); const d = both(t, r); d.box(240, 16, 18, 130, 0.2, 0.9); for (let k = 0; k < 6; k++) d.poly([[8 + k * 8, 88 + k * 22], [250, 118 + k * 21], [498 - k * 9, 56 + k * 28], [490 - k * 11, 82 + k * 27], [250, 140 + k * 21], [12 + k * 9, 110 + k * 22]], 0.44 + (k % 2) * 0.12, 0.5 + (k % 2) * 0.3); silt(t, r, w, h, 226); }],
    pole: [128, 512, 2, 8, [[0.36, 0.995], [0.4, 0.2], [0.05, 0.17], [0.06, 0.06], [0.42, 0.02], [0.6, 0.02], [0.95, 0.07], [0.94, 0.17], [0.6, 0.2], [0.64, 0.995]], (t, r, w, h) => { sky(t, r, w, h); const d = both(t, r); d.box(56, 10, 16, 502, 0.26, 0.9); d.box(10, 44, 108, 12, 0.24, 0.9); for (const x of [18, 38, 84, 104]) d.box(x, 28, 8, 16, 0.92, 0.9); }],
    stone: [96, 128, 0.62, 0.82, [[0.06, 0.98], [0.1, 0.3], [0.34, 0.05], [0.72, 0.08], [0.92, 0.34], [0.95, 0.98]], (t, r, w, h) => { const v = r.createRadialGradient(40, 50, 4, 48, 70, 70); v.addColorStop(0, g(1)); v.addColorStop(1, g(0.1)); r.fillStyle = v; r.fillRect(0, 0, w, h); t.fillStyle = g(0.95); t.fillRect(0, 0, w, h); }, { tide: 0.6 }],
  };
  // each car: its side, its back, its front. Hand tint is a watery wash over the grey.
  const TINTS = ['#e8503a', '#3aa6a0', '#e0b23c', '#d8799a', '#6f9e4c', '#7b78c8'], HOUSES = [17, 4, 31, 9, 52, 23];
  const SIDE = [[0.01, 0.74], [0.03, 0.5], [0.2, 0.36], [0.36, 0.33], [0.42, 0.1], [0.46, 0.09], [0.47, 0.36], [0.66, 0.4], [0.7, 0.2], [0.8, 0.14], [0.93, 0.26], [0.99, 0.5], [0.985, 0.78], [0.86, 0.92], [0.14, 0.92]];
  const wash = (c, col) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; return c; };
  const carSide = (n, port) => (t, r, w, h) => {
    if (port) for (const c of [t, r]) { c.save(); c.translate(w, 0); c.scale(-1, 1); }
    t.fillStyle = g(0.86); t.fillRect(0, 0, w, h); const v = r.createLinearGradient(0, 0, 0, h); v.addColorStop(0, g(0.3)); v.addColorStop(0.45, g(0.9)); v.addColorStop(1, g(0.35)); r.fillStyle = v; r.fillRect(0, 0, w, h); const d = both(t, r);
    t.fillStyle = ga(1, 0.5); t.fillRect(0, h * 0.5, w, 5); d.shade(0, h * 0.8, w, h * 0.2, 0.45); t.strokeStyle = ga(0, 0.6); t.lineWidth = 3; t.beginPath(); t.moveTo(w * 0.48, h * 0.38); t.lineTo(w * 0.48, h * 0.82); t.lineTo(w * 0.65, h * 0.84); t.lineTo(w * 0.66, h * 0.42); t.stroke(); for (let i = 0; i < 7; i++) d.shade(w * 0.1 + i * 13, h * 0.5, 4, h * 0.14, 0.6); for (let i = 0; i < 5; i++) d.shade(w * 0.76 + i * 13, h * 0.46, 5, h * 0.12, 0.6);
    for (const x of [0.2, 0.82]) { t.fillStyle = g(0.05); t.beginPath(); t.arc(w * x, h * 0.86, h * 0.29, 0, 7); t.fill(); }
    if (port) for (const c of [t, r]) c.restore(); const nx = w * (port ? 0.435 : 0.565);
    t.fillStyle = g(0.97); t.beginPath(); t.arc(nx, h * 0.6, h * 0.16, 0, 7); t.fill(); t.font = `${h * 0.21}px Bevan, serif`; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillStyle = g(0.06); t.fillText(String(n), nx, h * 0.62);
  };
  const carBack = (n) => (t, r, w, h) => {
    t.fillStyle = g(0.84); t.fillRect(0, 0, w, h); const v = r.createLinearGradient(0, 0, 0, h); v.addColorStop(0, g(0.4)); v.addColorStop(0.35, g(0.95)); v.addColorStop(1, g(0.3)); r.fillStyle = v; r.fillRect(0, 0, w, h); const d = both(t, r);
    d.shade(0, h * 0.8, w, h * 0.2, 0.55); for (let i = 0; i < 9; i++) d.box(w * 0.2 + i * w * 0.07, h * 0.14, w * 0.035, h * 0.16, 0.08, 0.2); d.box(w * 0.03, h * 0.82, w * 0.94, h * 0.07, 0.75, 0.95);
    for (const x of [0.13, 0.87]) { t.fillStyle = g(0.98); t.beginPath(); t.arc(w * x, h * 0.55, w * 0.055, 0, 7); t.fill(); }
    t.fillStyle = g(0.97); t.fillRect(w * 0.29, h * 0.38, w * 0.42, h * 0.38); t.strokeStyle = g(0.1); t.lineWidth = 4; t.strokeRect(w * 0.31, h * 0.4, w * 0.38, h * 0.34); t.font = `${h * 0.31}px Bevan, serif`; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillStyle = g(0.05); t.fillText(String(n), w * 0.5, h * 0.585);
  };
  const carNose = (t, r, w, h) => { t.fillStyle = g(0.84); t.fillRect(0, 0, w, h); r.fillStyle = g(0.6); r.fillRect(0, 0, w, h); const d = both(t, r); for (let i = 0; i < 11; i++) d.box(w * 0.3 + i * w * 0.038, h * 0.25, w * 0.02, h * 0.4, 0.06, 0.2); for (const x of [0.15, 0.85]) { t.fillStyle = g(0.1); t.beginPath(); t.arc(w * x, h * 0.42, w * 0.11, 0, 7); t.fill(); t.fillStyle = g(1); t.beginPath(); t.arc(w * x, h * 0.42, w * 0.085, 0, 7); t.fill(); } d.box(0, h * 0.76, w, h * 0.1, 0.85, 0.95); };
  const driver = (back) => (t, r, w, h) => {
    sky(t, r, w, h); const v = r.createLinearGradient(0, 0, w, 0); v.addColorStop(0, g(0.1)); v.addColorStop(0.5, g(1)); v.addColorStop(1, g(0.1));
    t.fillStyle = g(0.2); t.beginPath(); t.moveTo(4, h); t.quadraticCurveTo(10, h * 0.58, w * 0.5, h * 0.54); t.quadraticCurveTo(w - 10, h * 0.58, w - 4, h); t.fill(); r.fillStyle = v; r.fillRect(0, 0, w, h);
    t.fillStyle = g(0.92); t.fillRect(w * 0.3, h * 0.5, w * 0.4, h * 0.1); t.fillStyle = g(back ? 0.27 : 0.8); t.beginPath(); t.ellipse(w * 0.5, h * 0.3, w * 0.25, h * 0.24, 0, 0, 7); t.fill(); t.fillStyle = g(0.27); t.beginPath(); t.ellipse(w * 0.5, h * 0.24, w * 0.27, h * 0.2, 0, Math.PI, 0); t.fill();
    if (back) { t.strokeStyle = g(0.75); t.lineWidth = 6; t.beginPath(); t.moveTo(w * 0.24, h * 0.24); t.lineTo(w * 0.76, h * 0.24); t.stroke(); } else for (const x of [0.38, 0.62]) { t.fillStyle = g(0.08); t.beginPath(); t.arc(w * x, h * 0.28, w * 0.1, 0, 7); t.fill(); t.strokeStyle = g(0.9); t.lineWidth = 3; t.stroke(); }
  };
  HOUSES.forEach((n, i) => { B[`side${i}`] = [384, 192, 3.3, 1.65, SIDE, carSide(n), { tide: 0, relief: 3, tint: TINTS[i] }]; B[`port${i}`] = [384, 192, 3.3, 1.65, SIDE.map(([a, b]) => [1 - a, b]).reverse(), carSide(n, true), { tide: 0, relief: 3, tint: TINTS[i] }]; B[`back${i}`] = [256, 160, 1.5, 0.94, [[0.02, 0.97], [0.03, 0.2], [0.14, 0.03], [0.86, 0.03], [0.97, 0.2], [0.98, 0.97]], carBack(n), { tide: 0, relief: 3, tint: TINTS[i] }]; });
  B.nose = [256, 160, 1.5, 0.94, [[0.02, 0.97], [0.03, 0.2], [0.14, 0.03], [0.86, 0.03], [0.97, 0.2], [0.98, 0.97]], carNose, { tide: 0 }];
  B.seenBack = [160, 192, 0.82, 0.98, [[0.02, 0.99], [0.06, 0.64], [0.24, 0.52], [0.2, 0.2], [0.36, 0.03], [0.64, 0.03], [0.8, 0.2], [0.76, 0.52], [0.94, 0.64], [0.98, 0.99]], driver(true), { tide: 0, relief: 3 }];
  B.seenFront = [160, 192, 0.82, 0.98, B.seenBack[4], driver(false), { tide: 0, relief: 3 }];

  // ---- the album sheet they are all pasted on ----
  const W = 4096, H = 2048, big = sheet(W, H), x = big.getContext('2d'), pics = {};
  x.fillStyle = `rgb(${CREAM})`; x.fillRect(0, 0, W, H);
  let ax = 4, ay = 4, row = 0;
  for (const [name, [w, h, mw, mh, line, draw, o]] of Object.entries(B).sort((p, q) => q[1][1] - p[1][1])) {
    if (ax + w + 4 > W) { ax = 4; ay += row + 6; row = 0; }
    const pic = print(w, h, draw, o); if (o?.tint) { wash(pic, o.tint); }
    x.save(); x.beginPath(); line.forEach(([a, b], i) => (i ? x.lineTo(ax + a * w, ay + b * h) : x.moveTo(ax + a * w, ay + b * h))); x.closePath(); x.clip(); x.drawImage(pic, ax, ay);
    // the margin the scissors left, thicker on one side
    const m = name === 'stone' ? 5 : w >= 500 ? 9 : 5; x.strokeStyle = `rgb(${CREAM})`; x.lineJoin = 'miter'; x.lineWidth = m * 2; x.stroke(); x.translate(m * 0.45, m * 0.35); x.lineWidth = m * 1.5; x.stroke(); x.restore();
    pics[name] = { u: ax / W, v: ay / H, du: w / W, dv: h / H, w: mw, h: mh, line }; ax += w + 6; row = Math.max(row, h);
  }
  if (ay + row > H) throw new Error(`the album sheet is too small: ${ay + row}`);
  return { sheet: big, pics, mud: mud(), road: road(), sky: skyPaper(), hills: hills(), TINTS };

  /** Dried lake mud, cracked, one tile. */
  function mud() {
    const n = 512, c = sheet(n, n), t = c.getContext('2d'), im = t.createImageData(n, n), D = im.data, K = 11, pts = Array.from({ length: K * K }, () => [rng(), rng(), rng()]);
    for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) {
      const fx = q / n * K, fy = y / n * K, i = Math.floor(fx), j = Math.floor(fy); let a = 9, b = 9, id = 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = pts[((j + v + K) % K) * K + ((i + u + K) % K)], d = Math.hypot(i + u + p[0] - fx, j + v + p[1] - fy); if (d < a) { b = a; a = d; id = p[2]; } else if (d < b) b = d; }
      const gap = b - a, lip = Math.min(1, gap / 0.09), v = (0.3 + id * 0.16 + cloud2(q / 8, y / 8) * 0.16 + (gap < 0.2 ? 0.08 : 0)) * (0.18 + 0.82 * lip) + (rng() - 0.5) * 0.07, k = (y * n + q) * 4;
      D[k] = v * 255; D[k + 1] = v * 247; D[k + 2] = v * 236; D[k + 3] = 255;
    }
    t.putImageData(im, 0, 0); return c;
  }
  /** The road: a photograph of gravel and wheel ruts, cut into strips. u goes across. */
  function road() {
    const w = 512, h = 1024, c = print(w, h, (t, r) => {
      t.fillStyle = g(0.8); t.fillRect(0, 0, w, h); r.fillStyle = g(0.5); r.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) { const px = rng() * w, py = rng() * h, s = rng.range(0.6, rng.chance(0.06) ? 3.4 : 1.8); t.fillStyle = ga(rng.range(0.35, 1), 0.4); r.fillStyle = g(rng.range(0.42, 0.7)); for (const q of [t, r]) { q.beginPath(); q.arc(px, py, s, 0, 7); q.fill(); } }
      for (const m of [0.24, 0.36, 0.63, 0.75]) for (const q of [t, r]) { q.strokeStyle = q === t ? ga(0.2, 0.26) : ga(0.1, 0.4); q.lineWidth = 26; q.beginPath(); for (let y = -20; y <= h + 20; y += 32) q.lineTo(w * m + Math.sin(y / h * 6.283 * 2 + m * 9) * 9, y); q.stroke(); }
    }, { tide: 0, relief: 3, contrast: 1.05 }), t = c.getContext('2d');
    t.fillStyle = `rgb(${CREAM})`; t.fillRect(0, 0, 15, h); t.fillRect(w - 13, 0, 13, h); return c;
  }
  /** Red: the wash of the sky, brushed on in sheets. Green: pinholes. */
  function skyPaper() {
    const w = 2048, h = 512, c = sheet(w, h), t = c.getContext('2d'); t.fillStyle = 'rgb(150,0,0)'; t.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { t.fillStyle = `rgba(${rng.chance(0.5) ? 255 : 0},0,0,${rng.range(0.01, 0.05)})`; const y = rng() * h, q = rng() * w; t.save(); t.translate(q, y); t.rotate(rng.range(-0.08, 0.08)); t.fillRect(0, 0, rng.range(100, 700), rng.range(3, 26)); t.restore(); }
    for (let i = 0; i < 11; i++) { const q = i * 186 + rng.range(-20, 20); t.fillStyle = `rgba(${i % 2 ? 0 : 255},0,0,0.09)`; t.fillRect(q, 0, 186, h); t.fillStyle = 'rgba(0,0,0,0.35)'; t.fillRect(q, 0, 3, h); t.fillStyle = 'rgba(255,0,0,0.4)'; t.fillRect(q + 3, 0, 3, h); }
    t.globalCompositeOperation = 'lighter'; for (let i = 0; i < 520; i++) { const s = rng.chance(0.08) ? 2.2 : rng.range(0.8, 1.4); t.fillStyle = `rgb(0,${Math.round(rng.range(90, 255))},0)`; t.beginPath(); t.arc(rng() * w, h * rng() ** 1.3, s, 0, 7); t.fill(); }
    return c;
  }
  /** Left half: fir forest. Right half: the pale bare band where the water stood. */
  function hills() {
    const c = sheet(1024, 512), t = c.getContext('2d');
    t.drawImage(print(512, 512, (a, r) => { a.fillStyle = g(0.2); a.fillRect(0, 0, 512, 512); for (let i = 0; i < 1500; i++) { const px = rng() * 540 - 14, py = i / 1500 * 540, s = rng.range(9, 20); for (const [q, v] of [[a, rng.range(0.14, 0.46)], [r, rng.range(0.3, 1)]]) { q.fillStyle = g(v); q.beginPath(); q.moveTo(px, py - s * 1.9); q.lineTo(px + s * 0.55, py); q.lineTo(px - s * 0.55, py); q.fill(); } } }, { tide: 0 }), 0, 0);
    t.drawImage(print(512, 512, (a, r) => { for (let y = 0; y < 512; y += 9) { a.fillStyle = g(rng.range(0.5, 0.86)); a.fillRect(0, y, 512, 10); r.fillStyle = g(rng.range(0.3, 0.8)); r.fillRect(0, y, 512, 10); } for (let i = 0; i < 300; i++) { a.fillStyle = ga(rng.range(0, 0.5), 0.3); a.fillRect(rng() * 512, rng() * 512, rng.range(2, 40), 3); } }, { tide: 0.6 }), 512, 0);
    return c;
  }
}
