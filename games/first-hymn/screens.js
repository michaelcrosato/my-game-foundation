// Every screen is a crate lid, a strip of tuner's paper, or a tag on a string. Words are black stencil.
import { strokeSymbol } from '../../base/index.js';
import { PIPES } from './place.js';

const PINE = '#c79a62', INK = '#1c1a17', PAPER = '#ece9df', RED = '#9a2b22', PENCIL = '#3b3a3c';
const made = new Map(), noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** Boards with sawn ends that don't line up. side: which edge is ragged. Drawn once for each size. */
function lid(app, w, h, side = 'r', tall = 74) {
  const k = `${side}${Math.round(w)}x${Math.round(h)}`, dpr = app.pane.dpr;
  if (made.has(k)) return made.get(k);
  if (made.size > 24) made.clear();
  const c = app.env.document.createElement('canvas'); c.width = Math.ceil((w + 30) * dpr); c.height = Math.ceil((h + 30) * dpr); const x = c.getContext('2d'); x.scale(dpr, dpr);
  const upright = side === 't', long = upright ? h : w, across = upright ? w : h, n = Math.max(1, Math.round(across / tall)), deep = across / n;
  if (upright) { x.translate(w, 0); x.rotate(Math.PI / 2); x.translate(0, 0); }
  for (let i = 0; i < n; i++) {
    const cut = side === 'n' ? 0 : (noise(i + w) * 22), y = i * deep, x0 = upright ? 22 - cut : 0, len = upright ? long - x0 : long + cut - 8, l = noise(i * 3.7 + 2) * 9 - 5;
    x.save(); x.beginPath(); x.rect(x0, y + 0.8, len, deep - 1.6); x.clip();
    x.fillStyle = `rgb(${199 + l},${154 + l},${98 + l * 0.8})`; x.fillRect(x0, y, len, deep);
    const waves = 15, ky = noise(i * 9.1) * deep, kx = x0 + noise(i * 5.3 + 1) * len;
    for (let g = 0; g < waves; g++) { x.strokeStyle = `rgba(112,68,30,${0.06 + noise(i * 31 + g) * 0.17})`; x.lineWidth = 0.6 + noise(g * 7 + i) * 2.6; x.beginPath(); const gy = y + (g + noise(i + g * 13)) * deep / waves; for (let p = 0; p <= 40; p++) { const px = x0 + (len * p) / 40, near = Math.exp(-(((px - kx) / 46) ** 2)), off = gy - (y + ky); x.lineTo(px, gy + Math.sin(p * 0.35 + i * 2 + g * 0.15) * 1.8 + near * Math.sign(off || 1) * Math.max(0, 11 - Math.abs(off) * 0.35)); } x.stroke(); }
    if (noise(i * 2.3) > 0.45) { const r = 4 + noise(i) * 5, q = x.createRadialGradient(kx, y + ky, 1, kx, y + ky, r); q.addColorStop(0, 'rgba(58,30,14,.85)'); q.addColorStop(0.75, 'rgba(92,52,24,.6)'); q.addColorStop(1, 'rgba(92,52,24,0)'); x.fillStyle = q; x.beginPath(); x.ellipse(kx, y + ky, r * 1.4, r, 0, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,238,205,.22)'; x.fillRect(x0, y + 0.8, len, 1.2); x.fillStyle = 'rgba(40,20,8,.3)'; x.fillRect(x0, y + deep - 3, len, 2.4);
    for (const nx of [x0 + 13, x0 + len - 15]) for (const ny of [0.28, 0.72]) { x.fillStyle = 'rgba(50,40,34,.85)'; x.beginPath(); x.arc(nx, y + deep * ny, 2.3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(nx - 1.2, y + deep * ny - 1.4, 1.4, 1); }
    x.restore();
  }
  made.set(k, c); return c;
}
function board(app, x, y, w, h, side, tall) { const c = lid(app, w, h, side, tall), { ctx } = app.pane; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5; ctx.drawImage(c, x, y, w + 30, h + 30); ctx.restore(); }
function sheet(app, x, y, w, h, tilt = 0, seed = 1) {
  const { ctx } = app.pane; ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(tilt); ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fillStyle = PAPER; ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 1; i < 14; i++) ctx.lineTo((w * i) / 14, noise(seed + i) * 1.6); ctx.lineTo(w, 0); for (let i = 1; i < 8; i++) ctx.lineTo(w - noise(seed * 3 + i) * 3.4, (h * i) / 8); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(80,110,130,.16)'; ctx.lineWidth = 1; for (let ly = 20; ly < h - 6; ly += 20) { ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w, ly); ctx.stroke(); }
  ctx.restore();
}
/** One black stencilled tile with the button's own sign cut out of it. @returns its width */
function key(app, name, x, mid, size) {
  const { pane } = app, { ctx } = pane, p = app.devices.seats[0].prompt(name); if (p.kind === 'touch') return 0;
  const shape = '✕○□△'.includes(p.text), w = shape ? size * 1.35 : pane.measure(p.text, size * 0.92) + size * 0.7, h = size * 1.35;
  ctx.fillStyle = INK; ctx.fillRect(x, mid - h / 2, w, h); ctx.lineWidth = size * 0.11; ctx.strokeStyle = PINE;
  if (!(shape && strokeSymbol(ctx, p.text, x + w / 2, mid, size * 0.92))) pane.text(p.text, x + w / 2, mid + size * 0.03, { size: size * 0.92, align: 'center', base: 'middle', color: PINE });
  return w;
}
/** Rows stencilled on the lid. The one in focus is painted over black with its letters left bare. */
function rows(ui, app, list, x, y, w, { size, tall, gap = 4, bottom = Infinity } = {}) {
  const { pane } = app, { ctx } = pane, room = Math.max(1, Math.floor((bottom - y + gap) / (tall + gap))), at = Math.max(0, list.findIndex((r) => r.id === ui.focus)), from = Math.max(0, Math.min(list.length - room, at - Math.floor(room / 2)));
  list.forEach((r, i) => {
    const ry = y + (i - from) * (tall + gap), seen = i >= from && i < from + room; if (!seen && i !== from - 1 && i !== from + room) return;
    const it = ui.item(r.id, x, ry, w, tall, r); if (it.pick || it.changed) r.do?.(it.value); if (!seen) return;
    const mid = ry + tall / 2, ink = it.focus ? PINE : INK, value = r.show ? r.show(it.value ?? r.value) : null, slip = it.press ? 3 : 0;
    if (it.focus) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x, ry + 2); ctx.lineTo(x + w - 3, ry); ctx.lineTo(x + w, ry + tall - 2); ctx.lineTo(x + 2, ry + tall); ctx.closePath(); ctx.fill(); }
    pane.text(r.say, x + 14 + slip, mid + 1, { size, base: 'middle', color: ink, max: value !== null ? w * 0.54 : w - 26 });
    if (value !== null) pane.text(value, x + w - 14, mid + 1, { size: size * 0.92, base: 'middle', align: 'right', color: ink, max: w * 0.38 });
  });
  if (list.length > room) { const h = Math.min(bottom, y + room * (tall + gap)) - y, k = room / list.length; ctx.fillStyle = 'rgba(28,26,23,.25)'; ctx.fillRect(x + w + 5, y, 4, h); ctx.fillStyle = INK; ctx.fillRect(x + w + 5, y + (h * from) / list.length, 4, h * k); }
}
const shape = (pane) => { const { place, w, h } = pane, I = pane.inner; return { up: place === 'phone-up', side: place === 'phone-side', far: place === 'far', w, h, I, body: pane.size('body') }; };
/** The lid most menus lie on. It slides in from the side it hangs on. */
function menuLid(app, wide, title, dt) {
  const { pane } = app, s = shape(pane), S = (app.slide ??= {}); if (S.screen !== app.screen) { S.screen = app.screen; S.k = 0; } S.k = Math.min(1, S.k + dt * 5.5); const e = 1 - (1 - S.k) ** 3;
  const w = s.up ? s.w : Math.min(s.w * wide, s.w - 40), ox = s.up ? 0 : -(1 - e) * s.I.x * 0.9, oy = s.up ? (1 - e) * 12 : 0, y0 = s.up ? s.h * 0.16 : 0;
  const tall = Math.max(s.far ? s.body * 1.85 : 44, 40), planks = Math.round((s.h + 12) / (tall + 4)), deep = (s.h + 12) / planks;
  if (s.up) board(app, 0, y0 + oy, s.w, s.h - y0, 't', 78); else board(app, ox - 6, -6, w, s.h + 12, 'r', deep);
  const x = (s.up ? s.I.x + 4 : s.I.x) + ox, iw = (s.up ? s.I.w - 12 : w - s.I.x - 34), big = s.side ? pane.size('body') * 1.5 : pane.size('big') * 1.12, y = (s.up ? y0 + oy + 34 : s.I.y) + big;
  if (title) pane.text(title, x + 2, y, { size: big, color: INK, max: iw });
  const snap = (v) => (s.up ? v : Math.ceil((v + 6 - deep * 0.25) / deep) * deep - 4);
  return { x, w: iw, top: snap(y + big * (s.up ? 0.62 : 0.3)), snap, bottom: s.up ? s.I.b : s.h, body: s.body, s, tall: s.up ? tall : deep - 4 };
}
const wave = (ctx, x, y, w, amp, turns, phase = 0) => { ctx.beginPath(); const n = Math.max(24, Math.round(w / 2)); for (let i = 0; i <= n; i++) ctx.lineTo(x + (w * i) / n, y + Math.sin((i / n) * turns * Math.PI * 2 + phase) * amp + (noise(i + turns) - 0.5) * 0.9); ctx.stroke(); };

export const LINES = {
  start: () => "I'm at the keys. Look at a pipe and I'll hold its note for you.",
  found: () => 'Hear it shake? That one is out. Tap it till it holds still. If it shakes faster, go the other way.',
  warm: () => 'It holds still, but it is warm from your hands, and warm pipes sing sharp. Leave it to cool and find the next.',
  flat: () => 'It went flat as it cooled. They all do. A tap or two more, then let it be.',
  true: () => 'Cold, and still. That one is true.',
  sun: () => 'The sun is on that one. It sounds sharp till the light has moved off it.',
  all: () => 'That is all ten. Come down by the little door when you like.',
  'hint-gl': () => 'I still hear a sour one by the front pipes, on the door side.',
  'hint-gr': () => 'I still hear a sour one by the front pipes, on the far side from the door.',
  'hint-bl': () => 'I still hear a sour one behind the Great, under the stair.',
  'hint-br': () => 'I still hear a sour one behind the Great, by the Swell.',
  'hint-sb': () => 'I still hear a sour one in the Swell box, in the back row.',
  'hint-sf': () => 'I still hear a sour one in the Swell box, by the slats.',
  'hint-pd': () => 'I still hear a low one sour. The wooden pipes are up the stair.',
  'stuck-front': () => 'A note has stuck! By the front pipes. I hear nothing else till you free it.',
  'stuck-back': () => 'A note has stuck! Behind the Great. I hear nothing else till you free it.',
  'stuck-swell': () => 'A note has stuck! In the Swell box. I hear nothing else till you free it.',
  'at-90': () => 'Half past five. They are coming in.',
  'at-110': () => 'Ten minutes. Leave what you cannot finish.',
};
export const clock = (t, day) => { const m = Math.min(120, Math.floor((t / day) * 24) * 5); return `${4 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const settingWord = (row, v) => (row.options ? row.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : row.max === 1 ? `${Math.round(v * 100)}%` : `${+(+v).toFixed(2)}`);

export const screens = {
  loading(ui, pane, app) {
    const { ctx, w, h } = pane, s = shape(pane), at = Math.max(0, Math.min(1, app.loading.part)); ctx.fillStyle = '#14110e'; ctx.fillRect(0, 0, w, h);
    const lw = s.up ? w : Math.max(w * 0.4, 300), size = s.body; board(app, -6, -6, lw, h + 12, 'r', Math.max(56, h / 9));
    pane.text(app.loading.say, s.I.x, h * 0.74, { size, color: INK, max: lw - s.I.x * 2, lines: 2 });
    ctx.fillStyle = 'rgba(28,26,23,.22)'; ctx.fillRect(s.I.x, h * 0.8, lw - s.I.x * 2, 8); ctx.fillStyle = INK; ctx.fillRect(s.I.x, h * 0.8, (lw - s.I.x * 2) * at, 8);
  },
  title(ui, pane, app, dt) {
    const s = shape(pane), { I, w, h } = s, S = (app.slide ??= {}); if (S.screen !== 'title') { S.screen = 'title'; S.k = 0; } S.k = Math.min(1, S.k + (dt ?? 0) * 2.4); const e = 1 - (1 - S.k) ** 3;
    const K = app.kept; ui.begin('title', { first: K ? 'goon' : 'play' });
    const list = [...(K ? [{ id: 'goon', say: `Climb back in, ${clock(K.seconds, app.numbers.day)}`, do: () => app.goOn() }] : []), { id: 'play', say: K ? 'Start from four' : 'Climb in', do: () => app.play() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) }];
    let x, lw, y, big, deep = 0, tall = Math.max(s.far ? s.body * 1.95 : 44, 44);
    if (s.up) { const y0 = h * 0.42 + (1 - e) * 10; board(app, 0, y0, w, h - y0, 't', 78); x = I.x + 6; lw = I.w - 12; big = Math.min(h * 0.082, w * 0.185); y = y0 + 40 + big * 0.7; }
    else { lw = s.side ? Math.max(w * 0.42, 320) : w * 0.335; const n = Math.round((h + 12) / (tall + 4)); deep = (h + 12) / n; board(app, -6 - (1 - e) * I.x * 0.9, -6, lw, h + 12, 'r', deep); tall = deep - 4; x = I.x - (1 - e) * I.x * 0.9; lw = lw - I.x - 30; big = s.side ? h * (K ? 0.122 : 0.155) : Math.min(h * 0.142, lw * 0.34); y = I.y + big * (s.side ? 0.75 : 0.95); }
    for (const [i, t] of ['FIRST', 'HYMN', 'AT SIX'].entries()) pane.text(t, x, y + i * big * 0.96, { size: big, color: INK, max: lw });
    const under = y + big * 2.1;
    if (!s.side) pane.text(K ? `${K.true ? `${K.true} of 10 pipes true so far.` : 'Not a pipe true yet.'} They come to sing at six.` : 'Tune a church organ from the inside, before they come to sing.', x + 2, under + s.body * 1.4, { size: s.body * 0.92, color: INK, max: lw, lines: 3 });
    const ry = s.up ? Math.max(under + s.body * (K ? 2.6 : 4.6), I.b - 14 - list.length * (tall + 4)) : Math.floor((I.b - (s.side ? 0 : s.body * 1.9) + 6) / deep - list.length) * deep - 4; rows(ui, app, list, x, ry, lw, { size: s.body * 1.12, tall });
    if (app.wantsKey && !s.side) pane.text(pane.touch ? 'Tap once for sound' : 'Press a key once for sound', x + 2, I.b + 2, { size: 'small', color: INK, max: lw });
  },
  play(ui, pane, app) {
    const w = app.match?.world, T = app.first?.trace; if (!w || !T) return;
    const s = shape(pane), { ctx } = pane, { I } = s, me = app.devices.seats[0], touch = me.prompt('sharp').kind === 'touch', demo = !!app.demo, t = app.match.ctx.t, day = app.numbers.day;
    // the hour, on an offcut nailed up in the corner, and from it a string with ten tags
    const small = pane.size('small'), ch = s.far ? s.body * 2 : 38, cw = ch * 2.35; board(app, I.x, I.y, cw, ch, 'r', ch); pane.text(clock(t, day), I.x + cw * 0.5, I.y + ch * 0.54, { size: ch * 0.62, align: 'center', base: 'middle', color: INK });
    const out = w.pipes.map((q, i) => i).filter((i) => w.pipes[i].out && (w.pipes[i].given || w.pipes[i].found)), tied = out.filter((i) => w.pipes[i].found).sort((a, b) => (w.pipes[b].proved - w.pipes[a].proved) || a - b), n = Math.max(10, tied.length);
    const tw = s.far ? s.body * 0.92 : 15, step = Math.min(tw * 1.5, (s.up ? I.r - 58 - I.x - cw - 16 : s.w * 0.42) / n), x0 = I.x + cw + 16, y0 = I.y + 9, len = step * n; ctx.strokeStyle = '#d9cba8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(I.x + cw - 2, y0 - 3); ctx.quadraticCurveTo(x0 + len / 2, y0 + 12, x0 + len + 10, y0 - 5); ctx.stroke();
    for (let k = 0; k < n; k++) { const x = x0 + (k + 0.5) * step, q = w.pipes[tied[k]], kk = (x - I.x - cw) / (len + 26), y = y0 - 3 + 4 * 7.5 * kk * (1 - kk) - 2 * kk, th = tw * 1.55, sway = Math.sin((app.first.A.now ?? 0) * 1.3 + k) * 0.05; if (!q) { ctx.strokeStyle = 'rgba(217,203,168,.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y + 4, 3.4, 0, 7); ctx.stroke(); continue; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(sway); ctx.fillStyle = PAPER; ctx.beginPath(); ctx.moveTo(-tw * 0.26, 3); ctx.lineTo(tw * 0.26, 3); ctx.lineTo(tw / 2, tw * 0.32); ctx.lineTo(tw / 2, th); ctx.lineTo(-tw / 2, th); ctx.lineTo(-tw / 2, tw * 0.32); ctx.closePath(); ctx.fill(); ctx.strokeStyle = q.given ? INK : RED; ctx.lineCap = 'round';
      if (q.proved) { ctx.lineWidth = tw * 0.15; ctx.beginPath(); ctx.moveTo(-tw * 0.24, th * 0.62); ctx.lineTo(-tw * 0.05, th * 0.8); ctx.lineTo(tw * 0.27, th * 0.38); ctx.stroke(); } else { ctx.lineWidth = Math.max(1.3, tw * 0.09); wave(ctx, -tw * 0.32, th * 0.58, tw * 0.64, tw * 0.13, 2.5); } ctx.restore(); }
    if (demo) return;
    // what the one at the keys says
    if (w.line) { const words = LINES[w.line.id]?.() ?? '', pw = s.up ? I.w : Math.min(s.w * (s.side ? 0.46 : 0.4), 760), px = I.x, top = y0 + tw * 1.55 + (s.far ? 26 : 16), lines = pane.rows(words, small * 1.06, '', pw - small * 1.8).length, ph = small * 1.32 * lines + small * 2.05, k = Math.min(1, (6.5 - w.line.left) * 6, w.line.left * 4); ctx.save(); ctx.globalAlpha = Math.max(0, k); ctx.translate(0, (1 - k) * -10); sheet(app, px, top, pw, ph, -0.004, 5); pane.text('Sietske, at the keys', px + small * 0.9, top + small * 1.2, { size: small, color: RED, max: pw - small * 1.8, min: 0.95 }); pane.text(words, px + small * 0.9, top + small * 2.5, { size: small * 1.06, color: INK, max: pw - small * 1.8, lines: 5, gap: 1.25 }); ctx.restore(); }
    // the strip of paper: what this pipe is, whether it is warm, and a pencil line that shakes as it does
    const f = w.focus, P = app.first; P.show = Math.max(0, Math.min(1, (P.show ?? 0) + (f >= 0 ? 0.14 : -0.09)));
    const sw = s.up ? I.w - 8 : s.side ? s.w * 0.34 : Math.min(s.w * 0.36, 720), sh = s.far ? s.body * 5.1 : s.side ? 84 : 92, sx = s.up ? I.x + 4 : s.side ? s.w * 0.5 - sw * 0.5 : s.w * 0.462 - sw, sy = (s.up ? s.h * 0.585 : I.b - sh) + (1 - P.show) * (s.up ? 14 : sh * 0.7);
    if (P.show > 0.02 && (f >= 0 || P.f >= 0)) {
      if (f >= 0) P.f = f; const p = PIPES[P.f], q = w.pipes[P.f], warm = w.hears?.warm ?? P.warm ?? 0; P.warm = warm; ctx.save(); ctx.globalAlpha = P.show; sheet(app, sx, sy, sw, sh, 0.004, 2);
      const pad = small * 0.8, ty = sy + small * 1.25; const label = pane.text(p.say, sx + pad, ty, { size: small * 1.1, color: INK }); if (!s.side) pane.text(p.where, sx + pad + label.w + small * 0.9, ty, { size: small, color: 'rgba(28,26,23,.75)', max: sw - pad * 2 - label.w - small * 5.6, min: 0.95 });
      const hot = warm > 1.6, word = hot ? 'WARM' : 'COLD', ww = pane.measure(word, small * 1.05); if (hot) { ctx.fillStyle = RED; ctx.fillRect(sx + sw - pad - ww - 8, ty - small * 0.98, ww + 14, small * 1.34); } pane.text(word, sx + sw - pad, ty, { size: small * 1.05, align: 'right', color: hot ? PAPER : INK });
      const mid = sy + sh * (touch ? 0.66 : 0.515), amp = sh * (touch ? 0.2 : 0.125), L = T.list, m = 160; ctx.strokeStyle = w.stuck ? RED : PENCIL; ctx.lineWidth = s.far ? 2.4 : 2; ctx.lineJoin = 'round'; ctx.beginPath(); let on = false; for (let i = 0; i < L.length; i++) { const v = L[i]; if (v === null) { on = false; continue; } const x = sx + pad + ((sw - pad * 2) * (i + m - L.length)) / m, y = mid - v * amp; if (on) ctx.lineTo(x, y); else ctx.moveTo(x, y); on = true; } ctx.stroke();
      if (w.stuck) pane.text('a stuck note drowns it', sx + sw / 2, sy + sh - small * 0.62, { size: small, align: 'center', color: RED, max: sw - pad * 2 });
      else if (!touch) { const ky = sy + sh - small * 1.15; let kx = sx + pad; for (const [a, say] of [['sharp', 'sharper'], ['flat', 'flatter']]) { kx += key(app, a, kx, ky, small) + small * 0.4; kx += pane.text(say, kx, ky + 1, { size: small, base: 'middle', color: INK }).w + small * 1.2; } if (q.proved) pane.text('true', sx + sw - pad, ky + 1, { size: small * 1.05, base: 'middle', align: 'right', color: INK }); }
      ctx.restore();
    }
    // what the place offers
    if (w.offer && !touch) { const say = w.offer === 'free' ? 'Free the stuck note' : 'Hold to go down to the church', size = s.body, tw2 = pane.measure(say, size), kw = pane.measure(me.prompt('use').text, size * 0.92) + size * 0.7, bw = tw2 + kw + size * 2.1, bx = s.w * 0.5 - bw * 0.5, by = I.b - sh - size * 3; board(app, bx, by, bw, size * 2.1, 'r', size * 2.1); const kx = bx + size * 0.7; key(app, 'use', kx, by + size * 1.05, size); pane.text(say, kx + kw + size * 0.55, by + size * 1.08, { size, base: 'middle', color: INK, max: tw2 + 4 }); if (w.hold > 0) { ctx.fillStyle = RED; ctx.fillRect(bx + 4, by + size * 2.1 - 6, (bw - 8) * Math.min(1, w.hold / 0.7), 4); } }
    if (app.touching) thumbs(app, w);
  },
  pause(ui, pane, app, dt) {
    const M = menuLid(app, 0.36, 'LID DOWN', dt); ui.begin('pause', { first: 'resume' }); let y = M.top;
    if (app.notice) { const r = pane.text(app.notice, M.x + 2, y + M.body, { size: 'small', color: RED, max: M.w, lines: 3 }); y = M.snap(y + r.h + M.body * 1.1); }
    rows(ui, app, [{ id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, { id: 'again', say: 'Start from four', do: () => app.again() }, { id: 'quit', say: 'Leave the organ', do: () => app.quit() }, ], M.x, y, M.w, { size: M.body * 1.06, tall: M.tall, bottom: M.bottom });
    if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app, dt) {
    const M = menuLid(app, 0.5, 'SETTINGS', dt), back = () => app.go(app.data?.from ?? 'title'); ui.begin('settings');
    rows(ui, app, app.settingRows().map((r) => ({ ...r, show: (v) => settingWord(r, v), do: (v) => app.set(r.id, v) })).concat({ id: 'back', say: 'Back', do: back }), M.x, M.top, M.w - 10, { size: M.body, tall: M.tall, bottom: M.bottom });
    if (ui.back || ui.swiped === 'right') back();
  },
  controls(ui, pane, app, dt) {
    const M = menuLid(app, 0.56, app.waiting ? 'PRESS THE NEW ONE' : 'CONTROLS', dt), back = () => app.go(app.data?.from ?? 'title'), pad = app.devices.seats[0].device?.startsWith('pad'), touch = pane.touch; ui.begin('controls');
    const how = { move: 'Left thumb', look: 'Drag', sharp: 'Button', flat: 'Button', use: 'Pops up' };
    rows(ui, app, [...app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (touch ? how[r.name] : (pad ? r.pad : r.keys).slice(0, 5).join(' ')), do: () => { if (r.canChange && !touch) app.rebind(r.name); } })), ...(touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }]), { id: 'back', say: 'Back', do: back }], M.x, M.top, M.w - 10, { size: M.body, tall: M.tall, bottom: M.bottom });
    if (!app.waiting && (ui.back || ui.swiped === 'right')) back();
  },
  over(ui, pane, app, dt) {
    const s = shape(pane), { I, w, h } = s, { ctx } = pane, r = app.data ?? {}, S = (app.slide ??= {}); if (S.screen !== 'over') { S.screen = 'over'; S.k = 0; } S.k = Math.min(1, S.k + (dt ?? 0) * 1.1); const e = 1 - (1 - S.k) ** 3; ui.begin('over', { first: 'again' });
    const marks = (r.marks ?? []).filter((m) => m.given !== false).slice(0, 10), pw = s.up ? I.w : s.side ? w * 0.5 : Math.min(w * 0.4, 820), ph = s.up ? h * 0.66 : h - (s.side ? 16 : I.y * 2), px = I.x, py = (s.up ? I.b - ph : (h - ph) / 2) + (1 - e) * Math.min(12, I.y * 0.8); sheet(app, px, py, pw, ph, -0.008, 9);
    const pad = s.far ? s.body * 1.3 : 16, x = px + pad, iw = pw - pad * 2, big = s.side ? 24 : s.up ? 30 : pane.size('big') * 1.12, trues = r.trues ?? 0; let y = py + pad + big * 0.72;
    pane.text(r.won ? 'They sang it through' : r.stuck != null ? 'One note never stopped' : 'They sang louder than the organ', x, y, { size: big, color: INK, max: iw });
    const sm = s.side ? 14 : pane.size('small') * 0.98; y += sm * 1.7; pane.text(`${trues} of 10 true${r.spoiled ? `, and ${r.spoiled} good ${r.spoiled > 1 ? 'pipes' : 'pipe'} put out while warm` : r.spare ? `, ${r.spare} minutes in hand` : ''}`, x, y, { size: sm * 1.08, color: r.spoiled ? RED : INK, max: iw });
    const tall = Math.max(s.far ? s.body * 1.85 : 44, 44), two = !s.far, bottom = py + ph - pad * 0.8 - (two ? tall : tall * 2 + 4), top = y + sm * 1.1, cols = s.side ? 2 : 1, per = Math.ceil(10 / cols), rh = Math.min(sm * 2.3, (bottom - top - 6) / per);
    marks.forEach((m, i) => { if (S.k < 0.25 + i * 0.05) return; const cx = x + (Math.floor(i / per) * (iw + 14)) / cols, cw = (iw - (cols - 1) * 14) / cols, ry = top + ((i % per) + 0.62) * rh, p = PIPES[m.i], ws = Math.min(sm, rh * 0.72); pane.text(p.say, cx, ry, { size: ws, color: INK, max: cw * 0.45, min: 0.85 }); const lx = cx + cw * (cols > 1 ? 0.52 : 0.4), lw = cw * (cols > 1 ? 0.46 : 0.36), bad = Math.min(1, Math.abs(m.off) / 14); ctx.strokeStyle = m.how === 'true' ? PENCIL : RED; ctx.lineWidth = s.far ? 2.4 : 1.8; wave(ctx, lx, ry - ws * 0.3, lw, m.how === 'true' ? 0.3 : rh * (0.12 + 0.22 * bad), 2 + bad * 9, (app.first?.A.now ?? 0) * (m.how === 'true' ? 0 : 5)); if (cols === 1) pane.text({ true: 'true', near: 'nearly', sour: 'sour' }[m.how], x + iw, ry, { size: ws, align: 'right', color: m.how === 'true' ? INK : RED }); });
    const L2 = [{ id: 'again', say: two ? 'Again' : 'Another afternoon', do: () => app.again() }, { id: 'quit', say: 'Leave', do: () => app.quit() }]; L2.forEach((b, i) => rows(ui, app, [b], two ? x + (i * (iw + 8)) / 2 : x, two ? bottom : bottom + i * (tall + 4), two ? (iw - 8) / 2 : iw, { size: s.body, tall }));
  },
};
/** Touch: tin collars under the right thumb, a felt ring under the left. */
function thumbs(app, w) {
  const { pane } = app, { ctx } = pane, L = app.devices.touch.layout; ctx.save();
  for (const k of L.sticks) { ctx.strokeStyle = PAPER; ctx.globalAlpha = k.held ? 0.85 : 0.4; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(k.x, k.y, k.r, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = PINE; ctx.beginPath(); ctx.arc(k.x + k.dx * k.r, k.y + k.dy * k.r, k.r * 0.34, 0, 7); ctx.fill(); }
  for (const b of L.buttons) { if (b.lost) continue; const r = b.r * (b.held ? 0.92 : 1); ctx.globalAlpha = 1; ctx.fillStyle = b.held ? INK : PINE; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = b.name === 'use' ? RED : INK; ctx.beginPath(); ctx.arc(b.x, b.y, r - 4, 0, 7); ctx.stroke(); if (b.name === 'use' && w.hold > 0) { ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, r + 4, -1.57, -1.57 + 6.28 * Math.min(1, w.hold / 0.7)); ctx.stroke(); } pane.text(b.say, b.x, b.y + 1, { size: 14, align: 'center', base: 'middle', color: b.held ? PINE : INK, max: r * 1.62, min: 0.86 }); }
  ctx.globalAlpha = 1; const p = L.pause; ctx.fillStyle = PINE; ctx.fillRect(p.x - 17, p.y - 17, 34, 34); ctx.fillStyle = INK; ctx.fillRect(p.x - 8, p.y - 9, 6, 18); ctx.fillRect(p.x + 2, p.y - 9, 6, 18); ctx.restore();
}
