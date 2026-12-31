// The show: the city, the house cut open, the dark laid over it and the candles in it. Decides nothing.
import { person, cat, flame, ell, box, cut, ink, bend, SPEC } from './people.js';
import { drawHouse, drawStairs, drawLift, wireShaft, outline, lens, makeTown, hill, WINDOWS } from './house.js';
import { spot, begin as newWorld, ROOMS, SEAT, quest } from './rules.js';
import { plain } from './script.js';
import { layout } from './layout.js';
import { sounds } from './sounds.js';
import { face } from './type/averia-serif-libre-700.js';
const { sin, cos, abs, min, max, PI, floor, hypot, round, exp } = Math;
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = (k) => { const q = clamp(k); return q * q * (3 - 2 * q); };
const rgb = (a, b, k) => `rgb(${a.map((v, i) => round(mix(v, b[i], k))).join()})`;
const LAMPS = { lodge: [[-202, -41]], bakery: [[143, -22]], juno: [[-137, -20]], rook: [[205, -57]], teo: [[-208, -48.6]], room: [], hettie: [[-203, -25]], ilya: [[156, -20]] };
const GLOW = { lodge: [255, 214, 140], bakery: [255, 196, 120], juno: [255, 220, 170], rook: [220, 240, 220], teo: [255, 210, 130], room: [255, 206, 140], hettie: [255, 204, 160], ilya: [255, 214, 160] };
const DOORS = { lodge: '#4d7a68', bakery: '#c77d4a', juno: '#4f78c4', rook: '#28525e', teo: '#8a3f63', room: '#6e4a4a', hettie: '#c9596a', ilya: '#6f7f9c' }, PLATES = { rook: 'A. ROOK', ilya: 'PAVLIK', teo: 'T. LIND', hettie: 'WREN', juno: 'OSEI', lodge: 'BRACK', bakery: 'TIMUR' };
const LENS = 142;

export async function make(app, stage, tell) {
  await tell('Finding the matches', 0.2); await app.pane.useFace(face, 'serif'); sounds(app);
  await tell('Pasting the wallpaper', 0.5);
  const doc = app.env.document, mk = (w, h) => { const c = doc.createElement('canvas'); c.width = max(1, round(w)); c.height = max(1, round(h)); return c; };
  const town = makeTown(); let sky = null, wide = null, close = null, lm = null, lmc = null;
  const S = { t: 0, cam: null, elec: 1, walk: 0, scarf: [], mood: {}, notes: [], puffs: [], opts: [], shake: 0, lit: 0, blackout: 0, ringT: 9, says: 0, phase: {}, mouth: 0, flash: 0, vu: {}, from: null, paws: 0 };
  let idle = null; const seat = app.devices.seats[0];
  const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---- where the camera wants to be: { x, y, k } puts x, y of the house at sx, sy of the screen ----
  const wideCam = (w) => {
    const pane = app.pane, W = stage.w, H = stage.h, I = pane.inner, at = pane.place;
    if (!w || S.title) { if (at === 'phone-up') { const k = min(W / 480, H * 0.56 / 540); return { x: 0, y: 0, k, sx: W / 2, sy: H * (app.kept ? 0.765 : 0.81) }; } const k = H / (at === 'phone-side' ? 585 : 590); return { x: 0, y: 0, k, sx: W * (at === 'phone-side' ? 0.7 : 0.69), sy: H * 0.975 }; }
    const roof = w.me.f === 5 && w.phase !== 'walk';
    if (roof || w.phase === 'end') { const inside = w.phase === 'end'; if (inside) { const k = at === 'phone-up' ? W / 480 : H / 600; return { x: 0, y: 0, k, sx: at === 'phone-up' ? W / 2 : W * 0.5, sy: at === 'phone-up' ? H * 0.86 : H * 0.975 }; } const k = at === 'phone-up' ? W / 215 : H / 300; return { x: 0, y: -506, k, sx: W / 2, sy: H * (at === 'phone-up' ? 0.8 : 0.84) }; }
    if (at === 'phone-up') { const k = min(W / 474, (H * 0.68) / 545); return { x: 0, y: 0, k, sx: W / 2, sy: H * 0.835 }; }
    if (at === 'phone-side') { const k = H / 262, p = spot(w.me), sy = clamp(H * 0.66 - p.y * k, H * 0.95, H * 0.36 + 520 * k); return { x: 0, y: 0, k, sx: W * 0.5, sy }; }
    const k = H / 592; return { x: 0, y: 0, k, sx: W * 0.5, sy: H * 0.978 };
  };
  const talkCam = (w) => {
    const T = w.talk, tableNow = ['table', 'sign', 'table2', 'door'].includes(w.phase) && w.me.f === 2 && w.me.x > 20; if (!T && !tableNow) return null; const L = layout(app.pane, w); if (L.roof) return null; const s = L.scene;
    if (w.phase === 'door') { const up = app.pane.place === 'phone-up', k = min(s.w / (up ? 196 : 206), s.h / 100); return { x: 121, y: -242, k, sx: s.x + s.w * (up ? 0.5 : 0.475), sy: s.y + s.h * 0.5 }; }
    if (tableNow || T.who === 'table') { const up = app.pane.place === 'phone-up', k = min(s.w / (up ? 172 : 184), s.h / 100); return { x: 134, y: -242, k, sx: s.x + s.w * (up ? 0.5 : 0.47), sy: s.y + s.h * 0.5 }; }
    const a = spot(w.me), p = w.folk[T.who]; let b = T.who === 'me' ? { x: a.x - 14, y: a.y } : p ? spot(p) : { x: w.cat.x, y: -w.cat.f * 100 }; if (T.who === 'emil' && p.place === 'lift') b = { x: 3, y: -250 }; if (p?.go) b = { x: p.go.x, y: -p.go.f * 100 };
    const k = min(s.w / 104, s.h / 98); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 38, k, sx: s.x + s.w / 2, sy: s.y + s.h * (app.pane.place === 'phone-up' ? 0.52 : 0.55) };
  };
  const toScreen = (x, y) => { const c = S.cam ?? wideCam(app.match?.world); return { x: c.sx + (x - c.x) * c.k, y: c.sy + (y - c.y) * c.k }; };
  const toWorld = (x, y) => { const c = S.cam ?? wideCam(app.match?.world); return { x: c.x + (x - c.sx) / c.k, y: c.y + (y - c.sy) / c.k }; };
  const project = (u, v) => { const X = u * stage.w, Y = v * stage.h, p = toWorld(X, Y); let opt = -1; S.opts.forEach((r, i) => { if (X >= r.x && X < r.x + r.w && Y >= r.y && Y < r.y + r.h) opt = i; }); if (opt < 0) { let low = 30; S.opts.forEach((r, i) => { const off = max(r.y - Y, Y - r.y - r.h, r.x - X, X - r.x - r.w); if (off < low) { low = off; opt = i; } }); } /* a thumb that nearly hit has hit */ return { x: round(p.x * 10) / 10, y: round(p.y * 10) / 10, opt }; };

  // ---- pictures kept: the sky's stars, the house at two sizes ----
  const keepSky = () => {
    const W = stage.w, H = stage.h, key = `${W}x${H}x${stage.dpr}`; if (sky?.key === key) return sky; const d = min(2, stage.dpr), cv = mk(W * 1.1 * d, H * 1.1 * d), c = cv.getContext('2d'), r = seeded(9091); c.scale(d, d); const w = W * 1.1, h = H * 1.1, u = min(W, H);
    c.globalCompositeOperation = 'lighter'; const band = (q) => ({ x: w * (0.05 + q * 0.95), y: h * (0.62 - q * 0.66) + sin(q * 5) * h * 0.03 });
    for (let i = 0; i < 260; i++) { const p = band(r()), sp = (r() + r() + r() - 1.5) * u * 0.17, R = u * (0.03 + r() * 0.09), x = p.x + sp * 0.6, y = p.y + sp, g = c.createRadialGradient(x, y, 0, x, y, R), a = 0.028 * (1 - abs(sp) / (u * 0.27)), col = r() < 0.3 ? '255,190,220' : r() < 0.5 ? '140,190,255' : '190,200,255'; g.addColorStop(0, `rgba(${col},${max(0, a)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); }
    for (let i = 0; i < 1500; i++) { const near = r() < 0.6, p = near ? band(r()) : { x: r() * w, y: r() * h * 0.9 }, sp = near ? (r() + r() + r() - 1.5) * u * 0.2 : 0, big = r() ** 9, R = u * (0.0006 + big * 0.0021) + 0.25; c.globalAlpha = 0.35 + r() * 0.65; ell(c, p.x + sp * 0.6, p.y + sp, R, R, r() < 0.15 ? '#ffd9b0' : r() < 0.3 ? '#bcd4ff' : '#ffffff'); if (big > 0.55) { c.globalAlpha = 0.25; ink(c, [[p.x + sp * 0.6 - R * 5, p.y + sp], [p.x + sp * 0.6 + R * 5, p.y + sp]], R * 0.4, '#fff'); ink(c, [[p.x + sp * 0.6, p.y + sp - R * 5], [p.x + sp * 0.6, p.y + sp + R * 5]], R * 0.4, '#fff'); } }
    c.globalAlpha = 1; return (sky = { key, cv, w, h });
  };
  const paint = (r, k) => { const d = min(2, stage.dpr), cv = mk(r.w * k * d, r.h * k * d), c = cv.getContext('2d'); c.scale(k * d, k * d); c.translate(-r.x, -r.y); drawHouse(c); return { cv, ...r, k }; };
  const keepWide = (k) => { const id = round(k * 50) + '|' + stage.dpr; if (wide?.id !== id) { wide = paint({ x: -236, y: -556, w: 472, h: 572 }, k); wide.id = id; } return wide; };
  const keepClose = (cam) => { const x0 = max(-236, cam.x - cam.sx / cam.k - 6), y0 = max(-556, cam.y - cam.sy / cam.k - 6), x1 = min(236, cam.x + (stage.w - cam.sx) / cam.k + 6), y1 = min(16, cam.y + (stage.h - cam.sy) / cam.k + 6), id = [x0, y0, x1, y1, cam.k].map((v) => round(v)).join() + stage.dpr; if (close?.id !== id) { close = paint({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, min(cam.k, 1700 / (x1 - x0))); close.id = id; } return close; };

  // ---- the city behind ----
  function drawSky(c, w, wc) {
    const W = stage.w, H = stage.h, e = S.elec, d = S.dawn ?? 0, z = 1 + (S.cam.k / wc.k - 1) * 0.10, g = c.createLinearGradient(0, 0, 0, H * 0.95), up = app.pane.place === 'phone-up';
    const night = [[9, 13, 40], [22, 34, 84], [58, 76, 140]], town0 = [[24, 24, 46], [58, 48, 78], [150, 104, 96]], day = [[92, 138, 200], [246, 178, 160], [255, 222, 168]];
    [0, 0.55, 1].forEach((q, i) => { const a = night[i].map((v, j) => mix(v, town0[i][j], e)); g.addColorStop(q, rgb(a, day[i], d)); }); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const K = keepSky(), drift = S.cam.sy * 0.02; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); c.globalAlpha = (1 - e * 0.94) * (1 - d); if (c.globalAlpha > 0.01) c.drawImage(K.cv, -W * 0.05, -H * 0.09 + drift, K.w, K.h); c.globalAlpha = 1;
    // a thin moon
    const mx = W * (up ? 0.86 : S.title ? 0.44 : 0.135), my = H * (up ? 0.262 : S.title ? 0.16 : 0.44), mr = min(W, H) * 0.036; c.globalAlpha = 1 - d * 0.6; c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(mx, my, mr, -PI * 0.62, PI * 0.42); c.bezierCurveTo(mx + mr * 0.75, my + mr * 0.62, mx + mr * 0.62, my - mr * 0.55, mx + mr * cos(-PI * 0.62), my + mr * sin(-PI * 0.62)); c.fill(); c.globalAlpha = 1;
    // roofs, three deep, with a hill and the hospital on it
    const beam = w?.beam ?? { on: 0 }, sweep = S.lit; const Y = (u, k) => H * ([0.80, 0.865, 0.925][k] - (up ? 0 : 0) - (k === 0 ? hill(u) * 1.15 : 0));
    const cols = [[[34, 45, 92], [66, 56, 88], [232, 168, 160]], [[24, 32, 70], [46, 40, 66], [196, 138, 150]], [[15, 21, 50], [30, 26, 46], [150, 108, 136]]];
    for (let k = 0; k < 3; k++) {
      const col = rgb(cols[k][0].map((v, j) => mix(v, cols[k][1][j], e)), cols[k][2], d); c.fillStyle = col; c.beginPath(); c.moveTo(0, H + 4); for (let i = 0; i <= 30; i++) c.lineTo((i / 30) * W, Y(i / 30, k)); c.lineTo(W, H + 4); c.closePath(); c.fill(); const sc = up ? 1.9 : 1;
      for (const b of town.rows[k]) { const x = b.x * W, bw = b.w * W * sc, h = b.h * H * (up ? 0.6 : 1), y = Y(clamp(b.x), k); c.beginPath(); c.moveTo(x, y + H * 0.05); c.lineTo(x, y - h * 0.72); if (b.kind < 0.62) { c.lineTo(x + bw / 2, y - h); c.lineTo(x + bw, y - h * 0.72); } else if (b.kind < 0.9) { c.lineTo(x + bw * 0.1, y - h * 0.92); c.lineTo(x + bw * 0.9, y - h * 0.92); c.lineTo(x + bw, y - h * 0.72); } else { c.lineTo(x + bw * 0.3, y - h * 0.8); c.lineTo(x + bw * 0.5, y - h * 1.9); c.lineTo(x + bw * 0.7, y - h * 0.8); c.lineTo(x + bw, y - h * 0.72); } c.lineTo(x + bw, y + H * 0.05); c.fill(); if (b.chim > 0.5) c.fillRect(x + bw * 0.7, y - h * 1.02, bw * 0.12, h * 0.3); }
      if (k === 0) { const hx = W * 0.885, hy = Y(0.885, 0) + 2, hw = W * (up ? 0.13 : 0.062), hh = H * 0.05; c.fillRect(hx - hw / 2, hy - hh, hw, hh + 4); c.fillRect(hx - hw * 0.14, hy - hh * 1.35, hw * 0.28, hh * 0.5); S.hosp = { x: hx, y: hy, w: hw, h: hh }; const on = max(e, S.reply ?? 0); if (on > 0) { c.globalAlpha = on; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) box(c, hx - hw * 0.42 + i * hw * 0.15, hy - hh * 0.86 + j * hh * 0.27, hw * 0.075, hh * 0.13, '#ffe2a0'); c.globalAlpha = 1; } c.fillStyle = '#ff7a6a'; if (on > 0.3) { c.fillRect(hx - hw * 0.02, hy - hh * 1.3, hw * 0.04, hh * 0.28); c.fillRect(hx - hw * 0.07, hy - hh * 1.2, hw * 0.14, hh * 0.09); } }
      for (const q of town.lights) if (q.k === k) { const on = max(e * (q.at < 0.7 ? 1 : 0), q.at < sweep ? 1 - d * 0.5 : 0); if (!on) continue; c.globalAlpha = on * (0.7 + 0.3 * sin(S.t * 2 + q.at * 40)); const s = max(1.2, W * 0.0017 * (1 + k * 0.35) * (up ? 1.6 : 1)); box(c, q.x * W, Y(clamp(q.x), k) - q.up * H * (up ? 0.6 : 1) * 0.8, s, s * 1.4, q.warm > 0.3 ? '#ffd98a' : '#fff3d0'); } c.globalAlpha = 1;
    }
    void beam; c.restore();
  }
  // ---- the street ----
  function street(c, cam) { const y = cam.sy + (6 - cam.y) * cam.k; if (y > stage.h) return; const d = S.dawn ?? 0; c.fillStyle = rgb([13, 16, 38], [120, 88, 112], d); c.fillRect(0, y - 6 * cam.k, stage.w, stage.h - y + 8 * cam.k); c.fillStyle = rgb([34, 40, 78], [186, 144, 150], d); c.fillRect(0, y - 6 * cam.k, stage.w, 1.6 * cam.k);
    c.save(); c.translate(cam.sx - cam.x * cam.k, cam.sy - cam.y * cam.k); c.scale(cam.k, cam.k); c.lineCap = 'round'; const col = rgb([10, 13, 32], [92, 66, 96], d);
    for (const s of [-1, 1]) { ink(c, [[s * 292, 0], [s * 292, -92]], 3, col); bend(c, s * 292, -90, s * 292, -106, s * 280, -106, 2.4, col); ell(c, s * 278, -103, 5, 3, col); if (S.elec > 0.2) { ell(c, s * 278, -101, 3.6, 2, '#fff0c0'); } ink(c, [[s * 372, 0], [s * 370, -60]], 5, col); for (const [a, b, r] of [[0, -82, 26], [-18, -68, 19], [17, -64, 20], [4, -104, 17]]) ell(c, s * 370 + a, b, r, r * 0.92, col); } c.restore(); }

  // ---- light: a small picture of how bright it is, laid over the house ----
  function lights(w, cam) {
    const q = 4, W = max(1, ceil(stage.w / q)), H = max(1, ceil(stage.h / q)); if (!lm || lm.width !== W || lm.height !== H) { lm = mk(W, H); lmc = lm.getContext('2d'); }
    const L = lmc, d = S.dawn ?? 0, e = S.elec, t = S.t; L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1;
    L.fillStyle = rgb([58, 66, 126].map((v, i) => mix(v, [214, 206, 188][i], e * 0.8)), [236, 206, 204], d); L.fillRect(0, 0, W, H); L.setTransform(cam.k / q, 0, 0, cam.k / q, (cam.sx - cam.x * cam.k) / q, (cam.sy - cam.y * cam.k) / q);
    const pool = (x, y, r, col, a, clip) => { if (a <= 0.004 || r < 1) return; L.save(); if (clip) { L.beginPath(); if (!Array.isArray(clip[0])) L.rect(...clip); else clip.forEach(([px, py], i) => (i ? L.lineTo(px, py) : L.moveTo(px, py))); L.clip(); } L.globalCompositeOperation = 'lighter'; const g = L.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col.join()},${a})`); g.addColorStop(0.35, `rgba(${col.join()},${a * 0.62})`); g.addColorStop(1, `rgba(${col.join()},0)`); L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2); L.restore(); };
    const flick = (s) => 1 + sin(t * 11 + s) * 0.035 + sin(t * 6.3 + s * 2) * 0.035;
    for (const n in ROOMS) {
      const R = ROOMS[n], x0 = R.side < 0 ? -214 : 50, y0 = -R.f * 100 - 90, clip = [x0, y0, 164, 96]; let k = w.open[n] ? soft((w.t - w.open[n]) / 0.9) : 0; if (S.title) k = 1;
      if (!k && w.talk && R.who === w.talk.who && w.phase === 'walk') k = 0.24; if (n === 'bakery') pool(187, -26, 62, [255, 110, 40], 0.75 * flick(3) * (1 - e), clip);
      if (!k) continue; const [lx, ly] = LAMPS[n][0] ?? [132, -74], f = flick(R.f + R.side), col = GLOW[n];
      L.save(); L.globalCompositeOperation = 'lighter'; L.globalAlpha = 0.46 * k * f * (1 - d * 0.6); L.fillStyle = `rgb(${col.join()})`; L.fillRect(...clip); L.restore(); const from = R.side < 0 ? -54 : 54; pool(mix(from, lx, k), y0 + 90 + (ly || -40), 40 + 130 * k, col, 0.8 * k * f * (1 - d * 0.6), clip); if (n === 'room') for (const x of [84, 184]) pool(x, -232, 70, col, 0.5 * k * f * (1 - d * 0.6), clip); if (n === 'rook' && k > 0.5 && !lampUp(w)) pool(LENS, -132, 60, [200, 255, 250], 0.55 * k, clip);
      // through the open door on to the stairs
      pool(R.side * 50, -R.f * 100 - 30, 44, col, 0.34 * k * (1 - d), [-50, y0 - 10, 100, 106]);
    }
    if (S.title) for (let f = 0; f < 4; f++) pool(0, -f * 100 - 48, 78, [255, 190, 120], 0.5, [-50, -f * 100 - 94, 100, 100]); const attic = [[-206, -400], [-82, -494], [82, -494], [206, -400]]; if (w.lit || S.title) pool(-88, -432, 130, [255, 196, 120], S.title ? 0.8 : 0.26 * (1 - d), attic);
    const carry = (p, s) => { const at = spot(p), f = flick(s), y = at.y - 26; if (p.f === 5 || at.y < -496) { pool(at.x, y, 60, [255, 204, 146], 0.8 * f * (1 - d)); return; } const clip = p.s !== null || abs(at.x) < 50 ? [-50, -494, 100, 500] : p.f === 4 ? attic : [at.x < 0 ? -214 : 50, -p.f * 100 - 90, 164, 96]; if (p.s === null && p.f === 4) pool(at.x, y, 118, [255, 204, 146], 0.95 * f * (1 - d), attic); else pool(at.x, y, 84, [255, 208, 152], 0.92 * f * (1 - d * 0.8), clip); };
    if (w.lit && !S.title) carry(w.me, 1); for (const k in w.folk) { const p = w.folk[k]; if (lightOf(w, p)) carry(p, 3); } if (w.folk.emil.place === 'lift' && !S.title) pool(2, -w.lift.y * 100 - 36, 40, [120, 170, 255], 0.55 * (1 - e), [-21, -w.lift.y * 100 - 68, 42, 72]);
    if (w.beam.on > 0) pool(26, -540, 90, [255, 236, 180], w.beam.on);
    L.globalCompositeOperation = 'source-over'; return lm;
  }
  const ceil = Math.ceil, lampUp = (w) => w.me.f === 5 || ['carry', 'beam', 'lit', 'dawn', 'door', 'end'].includes(w.phase);

  // ---- people ----
  const lightOf = (w, p) => !!(w.lit && p.go && !(ROOMS[p.place] && !w.open[p.place]));      // whoever goes about takes a light; whoever comes to a shut door doesn't
  const letters = (T) => (T ? plain(T.text) : '');
  function poseOf(w, who, dt) {
    const T = w.talk, p = who === 'me' ? w.me : w.folk[who], v = (S.vu[who] ??= { walk: 0, blink: 0, look: { x: 0.4, y: 0 }, mood: 'plain' }), at = spot(p); v.walk += (abs(p.v) * dt) / 34; if (p.s !== null) v.walk += abs(p.v) * dt * 0.004;
    v.blink -= dt; if (v.blink < -0.13) v.blink = 1.4 + ((v.walk * 7.7 + S.t * 3.1 + at.x) % 1 + 1) % 1 * 3;
    const line = letters(T), going = T && T.by === who && T.n < line.length && !(T.wait > 0), ch = going ? line[floor(T.n)] ?? ' ' : ' ', wide2 = /[aeiouAEIOU]/.test(ch) ? 1 : /[a-zA-Z]/.test(ch) ? 0.45 : 0.05; v.mouth = mix(v.mouth ?? 0, going ? wide2 * (/[A-Z]{2}/.test(line.slice(max(0, floor(T.n) - 1), floor(T.n) + 1)) ? 1.35 : 0.9) : 0, min(1, dt * 26));
    if (w.babel > 0 && who !== 'me') v.mouth = abs(sin(S.t * 14 + who.length * 3)) * 1.1;
    let mood = 'plain'; if (T && T.by === who) mood = T.mood; else if (T && who !== 'me' && (T.who === who)) mood = v.last ?? 'plain'; if (T && T.by === who) v.last = T.mood; if (!T) { v.last = null; mood = w.phase === 'beam' || w.phase === 'dawn' || w.phase === 'end' ? 'happy' : p.go ? 'warm' : 'plain'; } if (w.babel > 0 && who !== 'me') mood = ['happy', 'laugh', 'stern', 'shock'][who.length % 4]; if (S.title) mood = who === 'odile' ? 'stern' : 'warm';
    if (who === 'me' && T) { const m = T.mood; mood = T.mine && T.wait > 0 ? 'warm' : m === 'sad' ? 'sad' : m === 'laugh' || m === 'happy' ? 'happy' : m === 'shock' || m === 'afraid' ? 'shock' : 'plain'; if (T.mine && T.wait > 0) v.mouth = abs(sin(S.t * 19)) * 0.8; }
    let lx = 0.35 + sin(S.t * 0.5 + who.length * 2.1) * 0.5, ly = sin(S.t * 0.37 + who.length) * 0.3; if (T && T.by && T.by !== who && (T.who === who || who === 'me' || T.who === 'table')) { const o = T.by === 'me' ? spot(w.me) : w.folk[T.by] ? spot(w.folk[T.by]) : at, dx = (o.x - at.x) * p.face; lx = clamp(dx / 20, -1, 1); ly = clamp((o.y - at.y) / 40 + (SPEC[who].tall - SPEC[T.by].tall) / 40, -0.8, 0.8); } if (T && T.by === who) { lx = 0.7; ly = 0; } v.look.x = mix(v.look.x, lx, min(1, dt * 9)); v.look.y = mix(v.look.y, ly, min(1, dt * 9));
    return { x: at.x, y: at.y, face: p.face, walk: v.walk, speed: p.v, mood, mouth: v.mouth, talking: going, look: v.look, blink: v.blink < 0, t: S.t + who.charCodeAt(0) * 0.7, slide: !!p.slide };
  }
  function scarf(c, neck, w, dt) {
    const n = 9, gap = 3.6, N = S.scarf; if (N.length !== n || hypot(N[0].x - neck.x, N[0].y - neck.y) > 60) { N.length = 0; for (let i = 0; i < n; i++) N.push({ x: neck.x - i * 1.6 * w.me.face, y: neck.y + i * 2.6, px: neck.x - i * 1.6 * w.me.face, py: neck.y + i * 2.6 }); }
    const s = min(0.034, dt || 0.016), g = 150; for (const p of N) { const vx = (p.x - p.px) * 0.93, vy = (p.y - p.py) * 0.93; p.px = p.x; p.py = p.y; p.x += vx + sin(S.t * 2.2 + p.y * 0.1) * 0.02; p.y += vy + g * s * s; } for (let j = 0; j < 4; j++) { N[0].x = neck.x; N[0].y = neck.y; for (let i = 1; i < n; i++) { const a = N[i - 1], b = N[i], dx = b.x - a.x, dy = b.y - a.y, l = hypot(dx, dy) || 1, f = (l - gap) / l; if (i > 1) { a.x += dx * f * 0.5; a.y += dy * f * 0.5; b.x -= dx * f * 0.5; b.y -= dy * f * 0.5; } else { b.x -= dx * f; b.y -= dy * f; } } } const low = spot(w.me).y - 2; for (const p of N) if (w.me.s === null && p.y > low) p.y = low;
    c.lineCap = 'round'; c.lineJoin = 'round'; for (const [wd, col] of [[5.2, '#d94a30'], [4.4, '#ff6a45']]) { c.lineWidth = wd; c.strokeStyle = col; c.beginPath(); c.moveTo(N[0].x, N[0].y); for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(N[i].x, N[i].y, (N[i].x + N[i + 1].x) / 2, (N[i].y + N[i + 1].y) / 2); c.lineTo(N[n - 1].x, N[n - 1].y); c.stroke(); } for (const i of [5, 7]) { const a = N[i], b = N[i + 1], l = hypot(b.x - a.x, b.y - a.y) || 1, nx = (-(b.y - a.y) / l) * 2, ny = ((b.x - a.x) / l) * 2; ink(c, [[a.x - nx, a.y - ny], [a.x + nx, a.y + ny]], 1.4, '#ffd7b0'); }
  }
  function doors(c, w) {
    for (const n in ROOMS) { const R = ROOMS[n], s = R.side, y = -R.f * 100, k = w.open[n] ? soft((w.t - w.open[n]) / 0.45) : S.title ? 1 : 0, q = (x, yy) => [s * x, y + yy]; cut(c, [q(50.5, -64), q(38, -61), q(38, -0.5), q(50.5, 0)], '#2a1c2a');
      if (k > 0) { cut(c, [q(50.5, -62), q(39.4, -59.4), q(39.4, -1), q(50.5, 0)], `rgba(255,206,140,${k})`); const wd = 10 * k; cut(c, [q(54, -62), q(54 + wd, -60), q(54 + wd, -2), q(54, 0)], DOORS[n]); if (k < 0.9) cut(c, [q(50.5, -62), q(39.4 + 11 * k, -59.4), q(39.4 + 11 * k, -1), q(50.5, 0)], DOORS[n]); }
      else { cut(c, [q(50.5, -62), q(39.4, -59.4), q(39.4, -1), q(50.5, 0)], DOORS[n]); cut(c, [q(48.8, -57), q(41, -55), q(41, -40), q(48.8, -41)], 'rgba(255,255,255,0.13)'); cut(c, [q(48.8, -24), q(41, -24), q(41, -5), q(48.8, -4.5)], 'rgba(255,255,255,0.13)'); ell(c, s * 41.2, y - 30, 0.9, 1.2, '#f0c55c'); const peep = n === 'rook' && w.talk?.who === 'rook'; cut(c, [q(48.4, peep ? -39 : -35), q(42, peep ? -38.5 : -34.8), q(42, -32), q(48.4, -32)], peep ? '#120c1c' : '#e0b45c'); if (peep) for (const ex of [43.6, 46.4]) { const bl = sin(S.t * 1.1) > 0.97 ? 0.15 : 1; ell(c, s * ex, y - 35.3, 1.2, 1.7 * bl, '#fffaf0'); ell(c, s * ex - s * 0.4, y - 35.2, 0.65, 0.9 * bl, '#2a1a22'); } }
      if (n !== 'room') { box(c, min(s * 48.4, s * 41.2), y - 70, 7.2, 3.6, '#e0b45c', 0.5); } }
  }
  const candleStick = (c, x, y) => { ell(c, x, y, 3.2, 1.1, '#c99a4e'); box(c, x - 1.1, y - 5, 2.2, 5, '#fff3d6'); };

  function people(c, w, dt, cam) {
    const T = w.talk, order = Object.keys(w.folk).filter((k) => w.folk[k].place !== 'away' && !(k === 'emil' && w.folk.emil.place === 'lift')), hands = []; const sat = (k) => w.folk[k].place === 'room' && !w.folk[k].go;
    const chairs = w.open.room || S.title; if (chairs) for (const k in SEAT) if (k !== 'me' && k !== 'mara') { const x = SEAT[k]; box(c, x - 6, -240, 12, 34, '#5c3230', 2); box(c, x - 4, -237, 8, 20, '#8a4f48', 1); }
    if (!lampUp(w)) { lens(c, LENS, -100, 0.98, S.t * 0.12, w.flags['open.rook'] ? 0.01 : 0, !w.flags['open.rook'] && !S.title); }
    if (lampUp(w)) { lens(c, 26, -506, 1.06, w.beam.turn, w.beam.on, false); box(c, 12, -519, 4, 2.4, '#4a3a4e'); const a = w.beam.turn * 2.2; ink(c, [[12, -518], [12 + cos(a) * 5, -518 + sin(a) * 5]], 1.8, '#e0b45c'); }
    if (w.flags['jar.home']) { box(c, 90, -33, 7, 9, 'rgba(200,230,220,0.8)', 1.6); box(c, 90.6, -29 + sin(S.t * 5) * 0.5, 5.8, 4.4, '#f2dcae', 1); }
    if (!w.flags['ok.ilya'] || w.folk.ilya.place === 'ilya') { box(c, 96, -315, 19, 15, '#8a5a34', 1.6); box(c, 96, -309, 19, 1.4, '#c99a63'); ink(c, [[102, -315], [103, -318], [108, -318], [109, -315]], 1.3, '#5c3820'); }
    for (const k of order) { const o = poseOf(w, k, dt); if (sat(k)) { const lift = { juno: -15, hettie: -7, mara: 0, emil: -4 }[k] ?? 0; o.y += 7 + lift; o.half = true; } if (k === 'teo' && !w.folk.teo.go && w.folk.teo.place === 'teo') { o.face = T?.who === 'teo' ? o.face : -1; if (T?.who !== 'teo') { o.sit = true; o.y += 1; o.x -= 6; } } if (lightOf(w, w.folk[k])) o.candle = true; const h = person(c, k, o); if (o.candle) hands.push(h); S.vu[k].head = h.head; }
    const seatMe = ['sign', 'table2', 'door', 'table', 'end'].includes(w.phase) && w.me.f === 2 && w.me.x > 60 && w.me.s === null && !w.me.v; if (seatMe) you(c, w, dt, hands, true);
    // the long table, in front of whoever sits at it
    if (w.open.room || S.title) { box(c, 60, -226, 150, 26, '#e9e0d0', 1.6); box(c, 58, -228, 154, 4, '#fffaf0', 1.4); for (let i = 0; i < 15; i++) cut(c, [[60 + i * 10, -224], [70 + i * 10, -224], [65 + i * 10, -219]], '#d9c6b8'); if (w.folk.timur.place === 'room' || S.title) { ell(c, 124, -230, 17, 3.6, '#c77d34'); for (let i = 0; i < 5; i++) ink(c, [[112 + i * 6, -232], [115 + i * 6, -229.4]], 0.8, '#f6cf8c'); } for (const x of [92, 176]) { box(c, x - 0.9, -240, 1.8, 12, '#e0b45c'); box(c, x - 7, -238, 14, 1.4, '#e0b45c'); for (const q of [-6, 0, 6]) box(c, x + q - 1, -244, 2, 6, '#fff3d6'); } for (const x of [72, 106, 142, 158, 196]) { ell(c, x, -228.6, 4.4, 1.2, '#a4c4cc'); } }
    else { box(c, 62, -224, 146, 24, '#b8b4c4', 4); cut(c, [[62, -218], [80, -236], [112, -230], [150, -238], [190, -230], [208, -218]], '#c8c4d2'); }
    { const at = w.cat, table = w.phase === 'door' || w.phase === 'end', v = (S.vu.cat ??= { walk: 0 }), p = spot(at); v.walk += abs(at.v) * dt / 26; if (!table) cat(c, { x: p.x, y: p.y, face: at.face, speed: at.v, walk: v.walk, t: S.t, purr: T?.who === 'cat' }); else cat(c, { x: 120, y: -228, face: 1, speed: 0, walk: 0, t: S.t }); }
    if (!seatMe) you(c, w, dt, hands, false); S.hands = hands; void cam;
  }
  function you(c, w, dt, hands, seatMe) {
    const o = poseOf(w, 'me', dt); o.candle = !!w.lit && w.phase !== 'door' && w.phase !== 'beam' && w.phase !== 'lit'; if (seatMe) { o.half = true; o.y += 5; o.candle = false; } if (S.title) o.candle = true;
    const h = person(c, 'me', o); S.vu.me.head = h.head; if (!seatMe) scarf(c, h.neck, w, dt); if (o.candle) hands.push(h);
  }

  function fire(c, w) {
    const d = S.dawn ?? 0; for (const h of S.hands ?? []) flame(c, h.x, h.y, S.t + h.x * 0.01, 0.95);
    for (const n in LAMPS) if (w.open[n] || S.title) { const k = S.title ? 1 : clamp((w.t - w.open[n]) / 0.5); for (const [x, y] of LAMPS[n]) { const yy = y - ROOMS[n].f * 100; candleStick(c, x, yy); flame(c, x, yy - 4.6, S.t + x, 0.8 * k); } }
    if (w.open.room || S.title) for (const x of [92, 176]) for (const q of [-6, 0, 6]) flame(c, x + q, -244, S.t + x + q, 0.62);
    if ((w.lit || S.title) && w.phase !== 'door') { candleStick(c, -96, -434); flame(c, -96, -438.6, S.t, 0.8); }
    ell(c, 180, -19, 4, 2.4, '#ff7a2a'); ell(c, 188, -18, 6, 2.6, '#ffb03a'); ell(c, 195, -19, 4, 2.2, '#ff6a20'); flame(c, 188, -18, S.t * 0.8, 1.1);
    c.save(); c.globalCompositeOperation = 'lighter'; const halo = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const h of S.hands ?? []) halo(h.x, h.y - 3, 46, '255,150,60', 0.32 * (1 - d * 0.7)); for (const n in LAMPS) if (w.open[n] || S.title) for (const [x, y] of LAMPS[n]) halo(x, y - ROOMS[n].f * 100 - 7, 34, '255,160,70', 0.24 * (1 - d * 0.7)); if (w.open.room || S.title) for (const x of [92, 176]) halo(x, -247, 40, '255,160,70', 0.26 * (1 - d * 0.7));
    if (w.flags['open.rook'] && !lampUp(w)) halo(LENS, -133, 36, '180,250,240', 0.18); if (w.beam.on > 0) halo(26, -541, 34 + 26 * w.beam.on, '255,232,170', 0.5 * w.beam.on);
    c.restore();
    // eyes in the dark, behind shut doors
    if (w.lit && !S.title) for (const k in w.folk) { const p = w.folk[k], n = p.place; if (!ROOMS[n] || w.open[n] || p.go || w.talk?.who === k) continue; const bl = sin(S.t * 0.9 + k.length * 5) > 0.95 ? 0.1 : 1, y = -p.f * 100 - SPEC[k].tall + SPEC[k].head * 0.9 + 4, f = k === 'teo' ? -1 : p.face, X = k === 'teo' ? p.x - 6 : p.x; c.globalAlpha = 0.85; for (const ex of [1.5, 7]) { ell(c, X + f * ex, y, 1.9, 2.1 * bl, '#ffe9b0'); ell(c, X + f * (ex + 0.5 + sin(S.t * 0.6 + ex) * 0.2), y, 0.9, 1.1 * bl, '#1a1430'); } c.globalAlpha = 1; }
  }
  function beams(c, w, front) {
    const B = w.beam; if (B.on <= 0.02 || !lampUp(w)) return; const x = 26, y = -541, a = B.turn, on = B.on * (1 - (S.dawn ?? 0) * 0.75), flash = app.settings.flashes; c.save(); c.globalCompositeOperation = 'lighter';
    for (const q of [0, PI]) { const cx = cos(a + q), z = sin(a + q); if (abs(cx) < 0.03 || (z > 0) !== front) continue; const far = 900 * cx, wd = 34 + 120 * abs(cx) + max(0, z) * 70, al = on * (front ? 0.2 + 0.16 * abs(cx) : 0.42 + 0.3 * abs(cx)), g = c.createLinearGradient(x, y, x + far, y - 34); g.addColorStop(0, `rgba(255,244,206,${al})`); g.addColorStop(0.3, `rgba(255,232,170,${al * 0.55})`); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + far, y - 34 - wd); c.lineTo(x + far, y - 34 + wd); c.lineTo(x, y + 7); c.closePath(); c.fill(); }
    const glare = front ? max(0, abs(sin(a)) - 0.92) * 12 * on * (flash ? 1 : 0.3) : 0; if (glare > 0) { const R = 120, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,248,224,${0.6 * glare})`); g.addColorStop(0.2, `rgba(255,236,180,${0.2 * glare})`); g.addColorStop(1, 'rgba(255,230,170,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); } c.restore();
  }
  // notes out of the piano, flour out of the bakery, crumbs of plaster under a slide
  function motes(c, w, dt) {
    const go = (list, x, y, vx, vy, life, kind) => { if (list.length < 90) list.push({ x, y, vx, vy, t: 0, life, kind, s: (S.t * 7.3 + x) % 1 }); };
    S.every = (S.every ?? 0) - dt; if (S.every < 0) { S.every = w.flags.pair ? 0.42 : 0.9; if ((w.open.teo || S.title) && w.folk.teo.place === 'teo' && w.talk?.who !== 'teo') { go(S.notes, -176, -262, 6 + sin(S.t) * 8, -13, 3.4, 'note'); } if (w.open.bakery) go(S.notes, 90 + sin(S.t * 5) * 20, -26, sin(S.t * 3) * 5, -5, 1.6, 'flour'); }
    for (const p of S.notes) { p.t += dt; p.x += (p.vx + sin(p.t * 3 + p.s * 9) * 7) * dt; p.y += p.vy * dt; const a = min(1, p.t * 4, (p.life - p.t) * 1.4); if (a <= 0) continue; c.globalAlpha = a; if (p.kind === 'note') { const col = w.flags.pair ? '#ffd08a' : '#fff0d0'; ell(c, p.x, p.y, 2, 1.5, col, -0.3); ink(c, [[p.x + 1.7, p.y - 0.4], [p.x + 1.7, p.y - 7]], 0.8, col); if (p.s > 0.5) bend(c, p.x + 1.7, p.y - 7, p.x + 5, p.y - 5.6, p.x + 4.4, p.y - 2.6, 0.8, col); } else if (p.kind === 'flour') ell(c, p.x, p.y, 1.4 + p.t * 2.4, 1.4 + p.t * 2, 'rgba(255,246,224,0.4)'); else ell(c, p.x, p.y, 1.1, 1.1, '#e0b48a'); } c.globalAlpha = 1; S.notes = S.notes.filter((p) => p.t < p.life);
  }

  function draw(world, alpha, app2, dt) {
    const c = stage.begin(); S.t += dt; S.title = app.screen === 'title' || !world || (app.screen !== 'over' && app.screen !== 'play' && app.screen !== 'pause' && !app.match); let w = S.title ? (idle ??= dream()) : world; if (S.title) stir(w, dt);
    app.devices.seats[0].project = project;
    // electric light, until it isn't
    const pop = w.pop && w.phase === 'kettle' ? w.t - w.pop : 0, want = w.phase === 'kettle' ? (pop > 0.55 ? (sin(pop * 47) > 0.1 ? 1 : 0.25) : 1) : 0; S.elec = w.phase === 'kettle' ? want : S.title ? 0 : max(0, S.elec - dt * 9); S.dawn = S.title ? 0 : w.dawn; const goal = w.flags.lit ? clamp((w.phase === 'lit' || w.phase === 'beam' ? w.clock / 5 + (w.phase === 'lit' ? 0.6 : 0) : 1)) : 0; S.lit = S.title ? 0 : S.lit + (goal - S.lit) * min(1, dt * 2.5); if (app.hurrying) S.lit = goal; S.reply = S.lit > 0.6 ? (sin(S.t * 9) > 0 ? 1 : 0.25) : 0;
    const wc = wideCam(w), tc = S.title ? null : talkCam(w), to = tc ?? wc; if (!S.cam || S.cut || S.wasTitle !== S.title || S.size !== stage.w + stage.h * 7) { S.cam = { ...to }; S.cut = false; S.wasTitle = S.title; S.size = stage.w + stage.h * 7; }
    const q = 1 - exp(-dt * (tc ? 6.2 : 5)); S.cam.k = exp(mix(Math.log(S.cam.k), Math.log(to.k), q)); for (const a of ['x', 'y', 'sx', 'sy']) S.cam[a] = mix(S.cam[a], to[a], q); if (abs(S.cam.k / to.k - 1) < 0.004 && hypot(S.cam.x - to.x, S.cam.y - to.y) < 0.2 && hypot(S.cam.sx - to.sx, S.cam.sy - to.sy) < 0.8) S.cam = { ...to };
    const cam = { ...S.cam }; if (S.shake > 0) { S.shake = max(0, S.shake - dt * 2.4); const a = S.shake * S.shake * 5 * app.settings.shake; cam.sx += sin(S.t * 71) * a; cam.sy += cos(S.t * 63) * a; }
    drawSky(c, w, wc); street(c, cam);
    c.save(); c.translate(cam.sx - cam.x * cam.k, cam.sy - cam.y * cam.k); c.scale(cam.k, cam.k); c.lineCap = 'round'; c.lineJoin = 'round';
    beams(c, w, false);
    const A = keepWide(wideK(wc)); c.drawImage(A.cv, A.x, A.y, A.w, A.h); if (tc) { const B = keepClose(tc); c.drawImage(B.cv, B.x, B.y, B.w, B.h); }
    windows(c, w); kettle(c, w); drawLift(c, -w.lift.y * 100, false); if (w.folk.emil.place === 'lift' && !S.title) { const o = poseOf(w, 'emil', dt); o.x = 3; o.y = -w.lift.y * 100 - 2; o.face = -1; const h = person(c, 'emil', o); S.vu.emil.head = h.head; } drawLift(c, -w.lift.y * 100, true); wireShaft(c); drawStairs(c, false); doors(c, w);
    people(c, w, dt, cam); c.globalAlpha = 1 - 0.72 * (S.near ?? 0); drawStairs(c, true); c.globalAlpha = 1;
    if (w.phase === 'crank') { const a = -0.6 + w.lift.turns * 1.4 + (w.push ?? 0) * 1.2; ell(c, 0, -20, 4, 4, '#e0b45c'); ink(c, [[0, -20], [cos(a) * 11, -20 + sin(a) * 11]], 3, '#8a8494'); ell(c, cos(a) * 11, -20 + sin(a) * 11, 2.6, 2.6, '#c9493f'); }
    // the dark
    const map = lights(w, cam); c.save(); c.beginPath(); outlineAll(c); c.clip(); c.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(map, 0, 0, stage.w, stage.h); c.restore();
    fire(c, w); motes(c, w, dt); beams(c, w, true); c.restore();
    // round what is talked about, everything steps back
    S.near = mix(S.near ?? 0, tc ? 1 : 0, q); if (w.talk) S.lastTalk = w.talk; if (S.near > 0.02 && !S.title) { const L = layout(app.pane, w.talk || !S.lastTalk ? w : { ...w, talk: S.lastTalk }), up = app.pane.place === 'phone-up'; c.globalAlpha = S.near; if (up) { const y1 = L.scene.y, y2 = L.scene.y + L.scene.h; let g = c.createLinearGradient(0, y1 - 14, 0, y1 + 34); g.addColorStop(0, '#0d1230'); g.addColorStop(1, 'rgba(13,18,48,0)'); c.fillStyle = g; c.fillRect(0, 0, stage.w, y1 + 34); g = c.createLinearGradient(0, y2 - 40, 0, y2 + 6); g.addColorStop(0, 'rgba(13,18,48,0)'); g.addColorStop(1, '#0d1230'); c.fillStyle = g; c.fillRect(0, y2 - 40, stage.w, stage.h - y2 + 40); } else { const F = !!L.flip, x = F ? L.scene.x : L.scene.x + L.scene.w, soft2 = w.talk && w.talk.who !== 'table' ? 0.14 : w.talk || w.phase === 'sign' ? 0.05 : S.softs ?? 0.14, sw = stage.w * (S.softs = soft2), g = F ? c.createLinearGradient(x + sw, 0, x - 4, 0) : c.createLinearGradient(x - sw, 0, x + 4, 0); g.addColorStop(0, 'rgba(13,18,48,0)'); g.addColorStop(1, '#0d1230'); c.fillStyle = g; if (F) c.fillRect(0, 0, x + sw, stage.h); else c.fillRect(x - sw, 0, stage.w, stage.h); } { const K = keepSky(); c.save(); c.beginPath(); if (up) { c.rect(0, 0, stage.w, L.scene.y - 12); c.rect(0, L.scene.y + L.scene.h + 6, stage.w, stage.h); } else if (L.flip) c.rect(0, 0, L.scene.x, stage.h); else c.rect(L.scene.x + L.scene.w, 0, stage.w, stage.h); c.clip(); c.globalAlpha = S.near * 0.5 * (1 - (S.dawn ?? 0)); c.drawImage(K.cv, -stage.w * 0.05, -stage.h * 0.02, K.w, K.h); c.restore(); } c.globalAlpha = 1; }
    if (S.flash > 0) { S.flash = max(0, S.flash - dt * 2); if (app.settings.flashes) { c.fillStyle = `rgba(255,240,200,${S.flash * 0.35})`; c.fillRect(0, 0, stage.w, stage.h); } }
    if (w.fade && !S.title) { const F = w.fade.t, a = F < 0.9 ? soft(F / 0.8) : 1 - soft((F - 1.7) / 0.8); c.fillStyle = `rgba(255,226,190,${a})`; c.fillRect(0, 0, stage.w, stage.h); }
    app.music?.(w, S.title);
  }
  const wideK = (wc) => (S.cam.k > wc.k * 1.02 && wide ? parseFloat(wide.k) : wc.k);
  const outlineAll = (c) => outline(c);
  /** Your kettle, and the one bare bulb. */
  function kettle(c, w) {
    const on = w.pop && w.phase === 'kettle', x = -70, y = -414, j = on ? sin(S.t * 60) * 0.5 : 0; ink(c, [[-46, -494], [-46, -476]], 0.8, '#2a1c2a'); box(c, -47.6, -477, 3.2, 3, '#4a3a4e'); ell(c, -46, -470.6, 3.2, 3.8, S.elec > 0.5 && !S.title ? '#fff6cf' : '#8a8090');
    c.save(); c.translate(x + j, y); c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(-8, -11, 0, -11.6); c.quadraticCurveTo(8, -11, 7, 0); c.closePath(); c.fillStyle = on ? '#ff5a3a' : '#d8433a'; c.fill(); bend(c, 6, -4, 11, -5, 12, -10, 2.4, '#d8433a'); c.lineWidth = 1.6; c.strokeStyle = '#33283a'; c.beginPath(); c.arc(-0.4, -11, 6, PI * 1.08, PI * 1.92); c.stroke(); ell(c, 0, -12.2, 1.6, 1.4, '#33283a'); bend(c, -4.6, -3, -5, -7, -2.6, -9, 1.2, '#ff9a86'); if (on) for (let i = 0; i < 4; i++) { const q = (S.t * 1.6 + i * 0.25) % 1; ell(c, 13 + q * 8 + sin(q * 9 + i) * 2, -11 - q * 18, 1.6 + q * 3.4, 1.4 + q * 3, `rgba(240,240,255,${0.5 * (1 - q)})`); } c.restore();
  }
  function windows(c, w) { const d = S.dawn ?? 0, e = S.elec; for (const [x, y, ww, h] of WINDOWS) { const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, rgb([60, 90, 190], [130, 180, 240], d)); g.addColorStop(1, rgb([120, 150, 235], [255, 214, 160], d)); box(c, x - ww / 2 - 2, y - h / 2 - 2, ww + 4, h + 4, '#f4e8d4', 1); c.fillStyle = g; c.fillRect(x - ww / 2, y - h / 2, ww, h); if (e < 0.5 && d < 0.5) for (let i = 0; i < 9; i++) { const u = ((i * 37 + x * 3 + 500) % 97) / 97, v = ((i * 53 + y * 5 + 3000) % 89) / 89; ell(c, x - ww / 2 + u * ww, y - h / 2 + v * h * 0.8, 0.7, 0.7, '#ffffff'); } box(c, x - 0.8, y - h / 2, 1.6, h, '#f4e8d4'); box(c, x - ww / 2, y - 0.8, ww, 1.6, '#f4e8d4'); } void w; }
  // the title's own house: everybody has opened their door
  function dream() { const w = newWorld(); w.t = 100; w.phase = 'walk'; w.lit = 1; for (const n in ROOMS) w.open[n] = 1; w.flags['open.rook'] = 1; w.flags.pair = 1; Object.assign(w.me, { f: 4, x: 6, face: 1 }); w.folk.emil.place = 'room'; Object.assign(w.folk.emil, { f: 2, s: null, x: 101 }); w.folk.ilya.x = 128; w.lift.y = 0; Object.assign(w.cat, { f: 3, x: 26 }); w.folk.juno.x = -100; return w; }
  function stir(w, dt) { w.t += dt; }

  return {
    S, toScreen, layoutOf: (w) => layout(app.pane, w), headOf: (k) => S.vu[k]?.head ?? null,
    begin(w) { S.cut = true; S.scarf.length = 0; S.notes.length = 0; S.vu = {}; S.elec = w.phase === 'kettle' ? 1 : 0; S.lit = w.flags.lit ? 1 : 0; S.near = w.talk ? 1 : 0; S.opts = []; S.flown = []; },
    stepped(w) {                                            // a voice: a vowel for every few letters that appear
      const T = w.talk; if (!T || app.hurrying) { S.spoke = -1; return; } const n = floor(T.n / 2.6); if (S.spokeOf !== T.text) { S.spokeOf = T.text; S.spoke = -1; }
      if (n !== S.spoke && T.n > 0) { S.spoke = n; if (T.by) { const t = letters(T), i = floor(T.n), ch = (t.slice(max(0, i - 3), i + 1).match(/[aeiouy]/gi) ?? []).at(-1); if (ch && T.n < t.length) app.sound.play('voice', { who: T.by, ch: ch.toLowerCase(), i: n, mood: T.mood, loud: /[A-Z]{3}/.test(t.slice(max(0, i - 4), i + 3)) ? 1.5 : 1, pan: T.by === 'me' ? -0.15 : 0.15 }); } }
    },
    on: {
      pop() { S.shake = app.hurrying ? 0 : 0.7; }, match() { S.flash = app.hurrying ? 0 : 0.6; }, open() { if (!app.hurrying) S.flash = 0.35; }, crank() { if (!app.hurrying) { S.shake = max(S.shake, 0.4); app.devices.seats[0].rumble?.(0.5, 0.3, 90); } }, turnlamp() { if (!app.hurrying) app.devices.seats[0].rumble?.(0.4, 0.2, 80); },
      lit() { if (!app.hurrying) { S.flash = 1; S.shake = 0.5; } }, slide(e) { if (app.hurrying) return; const p = spot(app.match.world.me); for (let i = 0; i < 2; i++) S.notes.push({ x: p.x, y: p.y - 20, vx: sin(S.t * 30 + i) * 14, vy: 16, t: 0, life: 0.6, kind: 'dust', s: 0.2 }); void e; },
      pick(e) { if (!app.hurrying) for (let i = 0; i < min(7, 2 + e.words.length / 7); i++) app.sound.play('voice', { who: 'me', ch: 'aeiou'[(i * 3 + e.words.length) % 5], i, wait: 0.02 + i * 0.068, mood: 'plain', pan: -0.15 }); }, word(e) { if (app.hurrying) return; (S.flown ??= []).push({ id: e.id, t: 0 }); }, line(e) { S.sayer = e.who; S.saidAt = 0; },
      babel() { if (!app.hurrying) S.shake = 0.6; },
    },
    draw,
    hero: () => { const w = app.match?.world; if (!w || S.title || w.me.f === 4 && w.phase === 'kettle') return null; const p = spot(w.me), q = toScreen(p.x, p.y - 28); return { x: q.x, y: q.y, r: 22 * (S.cam?.k ?? 1) }; },
    quest,
  };
}

