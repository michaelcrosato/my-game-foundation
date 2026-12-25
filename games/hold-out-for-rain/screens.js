// The words, the HUD and the menus. The choices are plant labels: painted wood, stuck in the soil under your thumb.
import { kindOf } from '../../base/index.js';
import { FIELDS } from './fields.js';
import { HOURS, ORDER } from './art/land.js';
import { progress, isOpen, nextUp, drops } from './progress.js';

const INK = '#2c1d1a', PALE = '#fbeecb', STRAW = '#f2c14a', RED = '#c4291f', WET = '#4d9cc4', SOFT = '#7b5f4a';
const BOLD = '900';

/** A plant label. It leans a little, and stands up when it's chosen. */
function label(pane, app, x, y, w, h, words, it, { main = false, small = null, off = false, stake = true, lean = 0 } = {}) {
  const c = pane.ctx, r = Math.min(14, h * 0.2), on = it?.focus && !off; c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(on ? 0 : lean); if (it?.press) c.scale(0.96, 0.96); c.translate(-w / 2, -h / 2 - (on ? 3 : 0));
  if (stake) { c.fillStyle = '#b98d55'; c.beginPath(); c.moveTo(w / 2 - 13, h - 4); c.lineTo(w / 2 + 13, h - 4); c.lineTo(w / 2 + 5, h + 30); c.lineTo(w / 2, h + 38); c.lineTo(w / 2 - 5, h + 30); c.fill(); }
  c.fillStyle = 'rgba(15,8,8,.4)'; c.beginPath(); c.roundRect(4, 6, w, h, r); c.fill();
  c.fillStyle = off ? '#a4937c' : main ? STRAW : PALE; c.beginPath(); c.roundRect(0, 0, w, h, r); c.fill();
  c.fillStyle = 'rgba(120,70,20,.13)'; for (let i = 1; i < 4; i++) c.fillRect(6, (h * i) / 4 + Math.sin(i * 9) * 3, w - 12, 1.5);
  if (on) { c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, r * 0.7); c.stroke(); }
  c.restore();
  const cy = y + h / 2 - (on ? 3 : 0), size = main ? Math.min(pane.size('huge') * 0.92, h * (small ? 0.42 : 0.6)) : Math.min(pane.size('big') * 0.86, h * 0.5);
  pane.text(words, x + w / 2, small ? cy - h * 0.1 : cy + size * 0.03, { size, weight: BOLD, color: off ? '#5d4f42' : INK, align: 'center', base: 'middle', max: w - 22, min: 0.55 });
  if (small) pane.text(small, x + w / 2, cy + h * 0.26, { size: 'small', color: off ? '#4d4138' : SOFT, align: 'center', base: 'middle', max: w - 18, min: 0.6 });
}
/** A sheet of seed-merchant's paper. */
function paper(c, x, y, w, h, col = PALE) { c.fillStyle = 'rgba(15,8,8,.35)'; c.beginPath(); c.roundRect(x + 5, y + 7, w, h, 10); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.strokeStyle = 'rgba(120,70,20,.35)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x + 7, y + 7, w - 14, h - 14, 5); c.stroke(); }
export function drop(c, x, y, r, full) { c.beginPath(); c.moveTo(x, y - r * 1.55); c.bezierCurveTo(x + r * 0.5, y - r * 0.75, x + r, y - r * 0.3, x + r, y + r * 0.15); c.arc(x, y + r * 0.15, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.3, x - r * 0.5, y - r * 0.75, x, y - r * 1.55); if (full) { c.fillStyle = WET; c.fill(); c.fillStyle = '#d8f0fa'; c.beginPath(); c.ellipse(x - r * 0.35, y + r * 0.1, r * 0.2, r * 0.36, 0.3, 0, 7); c.fill(); } else { c.strokeStyle = 'rgba(60,36,28,.55)'; c.lineWidth = Math.max(1.5, r * 0.16); c.stroke(); } }
const clock = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : `${s.toFixed(1)} s`);
const dim = (pane, a = 0.5) => { pane.ctx.fillStyle = `rgba(20,14,20,${a})`; pane.ctx.fillRect(0, 0, pane.w, pane.h); };
const start = (app, k) => app.play({ options: { field: k } });

/** What to say, and when. One thing at a time, gone once it's been done. */
const S0 = (app) => app.scene;
function lesson(app, w) {
  const m = w.m, k = S0(app).memo, kind = kindOf(app.devices.seats[0].device) ?? 'keys', S = app.scene;
  const how = { touch: ['Thumb down anywhere. Pull back.', 'Now let go!'], keys: ['Hold the mouse button and pull back.', 'Now let go!'], pad: [`Pull ${app.devices.seats[0].prompt('pull').text} back.`, `Now press ${app.devices.seats[0].prompt('hold').text}!`] }[kind] ?? ['Pull back.', 'Let go!'];
  if (w.over || app.demo) return null;
  if (w.rest) return ['The driver’s stopped for tea.', 'Take your time. Touch to go on.'];
  if (w.field === 0) {
    if (k.flings < 1) return Math.hypot(m.px, m.py) > 0.3 && S.aim?.hit ? [how[1]] : [how[0], 'The dots show where you’ll fly.'];
    if (k.flings < 3) return Math.hypot(m.px, m.py) > 0.3 ? null : ['Again! Stay ahead of the machine.'];
    if (k.chain < 2 && k.flings < 12) return ['Pull while you’re still in the air,', 'let go as you land: you’ll fly further.'];
  }
  if (w.field === 1 || w.long) { if (m.brolly && !m.open && k.floats < 2 && m.air < 1.4) return [kind === 'touch' ? 'Hold your thumb down to float!' : 'Hold to float!']; if (k.floats < 1 && m.mode === 'on' && w.plants.find((p) => p.id === m.on)?.k === 'clock') return ['A dandelion! Fling, then hold to float.']; }
  return null;
}
function hud(ui, pane, app, dt) {
  const w = app.match?.world, S = app.scene, c = pane.ctx; if (!w || !S) return;
  const I = pane.inner, s = pane.size('body'), up = pane.place === 'phone-up', L = app.devices.touch.layout, F = FIELDS[w.field], k = S.memo;
  const right = pane.touch ? I.r - 58 : I.r, y = I.y + s * 0.9, x0 = I.x + s * 0.4, wide = Math.min(right - x0 - s, up ? 999 : pane.w * 0.4);
  // where you are, where it is, and the tree
  if (!w.long) {
    const at = (v) => x0 + Math.max(0, Math.min(1, v / w.len)) * wide; c.lineCap = 'round';
    c.strokeStyle = 'rgba(30,18,18,.5)'; c.lineWidth = 9; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + wide, y); c.stroke(); c.strokeStyle = PALE; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + wide, y); c.stroke();
    c.strokeStyle = RED; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y); c.lineTo(at(w.reaper.x), y); c.stroke();
    c.fillStyle = '#2f6b36'; c.beginPath(); c.arc(x0 + wide, y - 5, 9, 0, 7); c.arc(x0 + wide - 6, y, 7, 0, 7); c.arc(x0 + wide + 6, y, 7, 0, 7); c.fill();
    const rx = at(w.reaper.x), mx = at(w.m.x), wheel = (x, r) => { c.fillStyle = RED; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = PALE; c.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = i * 1.047 + w.reaper.x * 0.6; c.beginPath(); c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } };
    wheel(rx, 9); c.fillStyle = PALE; c.beginPath(); c.arc(mx, y, 10, 0, 7); c.arc(mx - 6, y - 8, 6.5, 0, 7); c.arc(mx + 6, y - 8, 6.5, 0, 7); c.fill(); c.fillStyle = '#d0702f'; c.beginPath(); c.arc(mx, y, 8, 0, 7); c.arc(mx - 6, y - 8, 4.5, 0, 7); c.arc(mx + 6, y - 8, 4.5, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(mx - 3, y - 1, 1.5, 0, 7); c.arc(mx + 3, y - 1, 1.5, 0, 7); c.fill();
  } else { chip(pane, I.x, I.y, `${Math.max(0, Math.round(w.far))} m`, 'big'); const best = progress(app).best; if (best) chip(pane, I.x, I.y + s * 2.5, best < w.far ? 'Your best yet!' : `Best ${best} m`, 'small'); }
  // ladybirds
  if (!w.long) { const pop = Math.max(0, 1 - (S.now - (S.bugAt ?? -9)) * 3), yy = y + s * 1.75; const t = chip(pane, I.x, yy - s * 0.8, `${w.got} of ${w.of}`, 'body', PALE, INK, s * 1.25); S.paint.ladybird(c, I.x + s * 0.95, yy + s * 0.05, s * 1.7 * (1 + pop * 0.5), S.now * 0.2, 0); if (w.lives < 3) chip(pane, I.x + t + 8, yy - s * 0.8, w.lives === 2 ? 'Two lives left' : 'Last life', 'small', RED, PALE); }
  // said over the world: how many in a row, spat out
  const p = S.popped.findLast((q) => q.big && q.age < 1.6) ?? S.popped.at(-1); for (const q of S.popped) q.age += dt;
  if (p && p.age >= 0) { const u = p.age / (p.big ? 1.9 : 0.9); if (u < 1) { const px = pane.size(p.big ? 'big' : 'body') * (p.big ? 0.82 : 1.1) * (1 + Math.max(0, 0.12 - p.age) * 2), ww = pane.measure(p.say, px, BOLD) + px * 1.1, x1 = pane.w / 2 - ww / 2, yy = up ? pane.h * 0.215 : I.y + s * 3.4; c.globalAlpha = Math.min(1, (1 - u) * 4); c.fillStyle = p.big ? STRAW : PALE; c.beginPath(); c.roundRect(x1, yy - px * 0.8, ww, px * 1.55, px * 0.35); c.fill(); pane.text(p.say, x1 + px * 0.55, yy, { size: px, weight: BOLD, color: INK, base: 'middle' }); c.globalAlpha = 1; } }
  S.popped = S.popped.filter((q) => q.age < 1.9);
  // the field's name as you begin
  const deep = pane.h - S.foot(), low = up ? S.foot() + deep * 0.36 : I.y + s * 5.2, mid = up ? pane.w / 2 : pane.w * 0.5;
  if (!k.flings && !app.demo) { const n = up ? pane.h * 0.2 : pane.h * 0.2; pane.text(F.name, pane.w / 2, n, { size: pane.size('huge') * (up ? 1.15 : 1), weight: BOLD, color: F.hour === 'storm' ? '#fff3c4' : INK, align: 'center', max: I.w * 0.9 }); const say = ['Get to the tree before the machine gets you', 'Poppies droop. Dandelions fly', 'Big stems throw a long way', 'Gusts carry you. So will a dandelion', 'The rain’s nearly here. Hold out for it', 'How far can you get?'][w.field]; pane.text(say, pane.w / 2, n + pane.size('huge') * 0.75, { color: F.hour === 'storm' ? '#fff3c4' : INK, align: 'center', max: I.w * 0.92, min: 0.6 }); }
  const less = lesson(app, w);
  if (less) { const size = pane.size('body') * (up ? 1.22 : 1.1), h = size * (less.length * 1.25 + 0.9); if (!up) { const ww = Math.max(...less.map((v) => pane.measure(v, size, BOLD))) + size * 2; const ly = Math.min(I.b - h, S.foot() + deep * 0.5 - h / 2); paper(c, mid - ww / 2, ly, ww, h); less.forEach((v, i) => pane.text(v, mid, ly + size * (1.32 + i * 1.25), { size, weight: i ? '' : BOLD, color: INK, align: 'center', max: I.w })); } else less.forEach((v, i) => pane.text(v, mid, low + i * size * 1.3, { size: i ? size * 0.86 : size, weight: i ? '' : BOLD, color: i ? '#e9cfa5' : PALE, align: 'center', max: I.w * 0.94, min: 0.6 })); }
  // the thumb: what it's doing, or what it should do
  const R = S.REACH(), d = S.drag;
  if (d.on && !app.demo) { const dx = d.x - d.ox, dy = d.y - d.oy; c.strokeStyle = 'rgba(251,238,203,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(d.ox, d.oy, 12, 0, 7); c.stroke(); if (Math.hypot(dx, dy) > 16) { c.setLineDash?.([3, 8]); c.lineCap = 'round'; c.beginPath(); c.moveTo(d.ox + dx * 0.16, d.oy + dy * 0.16); c.lineTo(d.x, d.y); c.stroke(); c.setLineDash?.([]); } }
  else if (w.field === 0 && !k.flings && !app.demo && kindOf(app.devices.seats[0].device) !== 'pad') { const t = (S.now % 2.2) / 2.2, q = Math.min(1, Math.max(0, (t - 0.15) / 0.45)), e = q * q * (3 - 2 * q), gx = up ? pane.w * 0.58 : pane.w * 0.62, gy = up ? S.foot() + deep * 0.66 : pane.h * 0.55, len = Math.min(R * 0.7, up ? deep * 0.3 : 90), way = app.settings.way === 'ahead' ? -1 : 1, px = gx - len * 1.2 * e * way, py = gy + len * 0.62 * e * way, a = t > 0.72 ? Math.max(0, 1 - (t - 0.72) * 8) : Math.min(1, t * 8); c.globalAlpha = a; c.strokeStyle = STRAW; c.lineWidth = 3; c.setLineDash?.([3, 8]); c.beginPath(); c.moveTo(gx, gy); c.lineTo(px, py); c.stroke(); c.setLineDash?.([]); c.save(); c.translate(px, py); if (!pane.touch) { c.fillStyle = PALE; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 26); c.lineTo(7, 20); c.lineTo(12, 30); c.lineTo(16, 28); c.lineTo(12, 18); c.lineTo(20, 18); c.closePath(); c.fill(); c.stroke(); } else { c.rotate(-0.35); c.fillStyle = '#e9b48f'; c.beginPath(); c.roundRect(-15, -17, 30, 74, 15); c.fill(); c.fillStyle = '#f7d9c0'; c.beginPath(); c.roundRect(-9.5, -13, 19, 22, 9); c.fill(); } c.restore(); c.globalAlpha = 1; }
  if (pane.touch && L.pause && !app.demo) { c.fillStyle = 'rgba(44,29,26,.55)'; c.beginPath(); c.arc(L.pause.x, L.pause.y, 21, 0, 7); c.fill(); c.fillStyle = PALE; c.fillRect(L.pause.x - 7, L.pause.y - 8, 5, 16); c.fillRect(L.pause.x + 2, L.pause.y - 8, 5, 16); }
}
function chip(pane, x, y, words, size, col = PALE, ink = INK, pad = 0) { const px = pane.size(size), w = pane.measure(words, px, BOLD) + px * 1.1 + pad, c = pane.ctx; c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, px * 1.55, px * 0.35); c.fill(); pane.text(words, x + pad + px * 0.55, y + px * 0.82, { size: px, weight: BOLD, color: ink, base: 'middle' }); return w; }

function title(ui, pane, app) {
  const I = pane.inner, S = app.scene, up = pane.place === 'phone-up', foot = S.foot(), k = nextUp(app), fresh = !progress(app).at[0];
  ui.begin('title', { first: 'play' });
  const go = () => start(app, k);
  if (up) {
    const deep = pane.h - foot, h = Math.min(92, deep * 0.4), w = I.w * 0.62, y = foot + deep * 0.13, h2 = Math.min(58, deep * 0.25), y2 = I.b - h2 - 4, w2 = (I.w - 16) / 2;
    const a = ui.item('play', pane.w / 2 - w / 2, y, w, h); label(pane, app, pane.w / 2 - w / 2, y, w, h, 'Start', a, { main: true, small: fresh ? null : FIELDS[k].name });
    const b = ui.item('fields', I.x, y2, w2, h2), d = ui.item('settings', I.x + w2 + 16, y2, w2, h2); label(pane, app, I.x, y2, w2, h2, 'Fields', b, { lean: -0.02, stake: false }); label(pane, app, I.x + w2 + 16, y2, w2, h2, 'Settings', d, { lean: 0.02, stake: false });
    if (a.pick) go(); if (b.pick) app.go('fields'); if (d.pick) app.go('settings', { from: 'title' });
  } else {
    const h = Math.max(48, pane.h * 0.115), y = I.b - h - (pane.h - foot) * 0.18, w = Math.min(I.w * 0.24, 300), g = 16;
    const x = I.x + (I.w * 0.68 - w * 1.2 - w * 1.5 - g * 2) / 2 + 10, a = ui.item('play', x, y, w * 1.2, h), b = ui.item('fields', x + w * 1.2 + g, y, w * 0.75, h), d = ui.item('settings', x + w * 1.95 + g * 2, y, w * 0.75, h);
    label(pane, app, x, y, w * 1.2, h, 'Start', a, { main: true, small: fresh ? null : FIELDS[k].name }); label(pane, app, x + w * 1.2 + g, y, w * 0.75, h, 'Fields', b, { lean: -0.015 }); label(pane, app, x + w * 1.95 + g * 2, y, w * 0.75, h, 'Settings', d, { lean: 0.015 });
    if (a.pick) go(); if (b.pick) app.go('fields'); if (d.pick) app.go('settings', { from: 'title' });
  }
  if (app.wantsKey) pane.text('Press any key once for sound', pane.w / 2, I.y + pane.size('small'), { size: 'small', color: PALE, align: 'center', max: I.w });
}

/** The fields as seed packets, each with its own sky. */
function fields(ui, pane, app) {
  const I = pane.inner, c = pane.ctx, S = app.scene, up = pane.place === 'phone-up', P = progress(app); dim(pane, 0.72);
  ui.begin('fields', { first: `f${Math.min(5, nextUp(app))}` });
  const s = pane.size('big'), cols = up ? 2 : 6, rows = up ? 3 : 1, g = up ? 14 : 12, top = I.y + s * 1.9, backH = Math.max(48, s * 1.7), room = I.b - top - backH - 16;
  pane.text('Fields', I.x, I.y + s * 1.05, { size: s * 1.2, weight: BOLD, color: PALE }); { const n = drops(app); pane.text(`${n} of 15`, I.r, I.y + s * 1.05, { size: s * 0.9, weight: BOLD, color: PALE, align: 'right' }); drop(c, I.r - pane.measure(`${n} of 15`, s * 0.9, BOLD) - s * 0.7, I.y + s * 0.8, s * 0.32, true); }
  const w = (I.w - g * (cols - 1)) / cols, h = Math.min((room - g * (rows - 1)) / rows, w * 1.75), y0 = top + (up ? 0 : (room - h) / 2);
  FIELDS.forEach((F, k) => {
    const x = I.x + (k % cols) * (w + g), y = y0 + Math.floor(k / cols) * (h + g), open = isOpen(app, k), it = ui.item(`f${k}`, x, y, w, h, { off: !open }), a = P.at[k], hour = k === 5 ? 'noon' : F.hour, lift = it.focus && open ? 4 : 0;
    c.save(); c.translate(0, -lift); paper(c, x, y, w, h, open ? PALE : '#b9a88c');
    const px = x + 12, py = y + 12, pw = w - 24, ph = h * 0.54; c.save(); c.beginPath(); c.roundRect(px, py, pw, ph, 5); c.clip();
    if (open) { const H = HOURS[hour], G = c.createLinearGradient(0, py, 0, py + ph); H.sky.forEach((v, i) => G.addColorStop(i / 2, v)); c.fillStyle = G; c.fillRect(px, py, pw, ph); if (k === 5) ORDER.forEach((o, i) => { const q = HOURS[o].sky, G2 = c.createLinearGradient(0, py, 0, py + ph); q.forEach((v, j) => G2.addColorStop(j / 2, v)); c.fillStyle = G2; c.fillRect(px + (pw * i) / 5, py, pw / 5 + 1, ph); }); c.fillStyle = H.crop[2]; c.fillRect(px, py + ph * 0.82, pw, ph * 0.2);
      const u = ph / 5.2, kind = ['wheat', 'clock', 'sun', 'barley', 'wheat', 'sun'][k], art = S.place('noon').heads; const three = k === 5 ? ['clock', 'sun', 'poppy'] : k === 1 ? ['poppy', 'clock', 'poppy'] : [kind, kind, kind]; three.forEach((q, i) => { const tall = (q === 'sun' ? 3 : 2.9) + (i === 1 ? 0.7 : 0), dx = (i - 1) * Math.min(1.7 * u, pw * 0.3); S.paint.plant(c, art, H, { k: q, h: tall, id: i }, px + pw / 2 + dx * 0.7, py + ph, u, dx * 0.3 + 1, tall * u, { t: 0 }); }); }
    else { c.fillStyle = '#8f7f68'; c.fillRect(px, py, pw, ph); pane.text('?', px + pw / 2, py + ph / 2, { size: ph * 0.6, weight: BOLD, color: '#b9a88c', align: 'center', base: 'middle' }); }
    c.restore(); if (it.focus && open) { c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.roundRect(x + 3, y + 3, w - 6, h - 6, 8); c.stroke(); }
    const ty = py + ph + (h - ph - 24) * 0.36; pane.text(F.name, x + w / 2, ty, { size: 'body', weight: BOLD, color: open ? INK : '#4d4138', align: 'center', base: 'middle', max: w - 22, min: 0.6 });
    const by = py + ph + (h - ph - 24) * 0.78; if (!open) pane.text(k === 5 ? 'After Top Field' : `After ${FIELDS[k - 1].name}`, x + w / 2, by, { size: 'small', color: '#4d4138', align: 'center', base: 'middle', max: w - 20, min: 0.6 }); else if (k === 5) pane.text(P.best ? `Best ${P.best} m` : 'No end to it', x + w / 2, by, { size: 'small', color: SOFT, align: 'center', base: 'middle', max: w - 20 }); else { const r = Math.min(10, w * 0.06); [!!a, a?.all, a?.quick].forEach((v, i) => drop(c, x + w / 2 + (i - 1) * r * 3, by, r, v)); }
    c.restore(); if (it.pick) start(app, k);
  });
  const bw = Math.min(I.w * 0.5, 240), b = ui.item('back', I.x + I.w / 2 - bw / 2, I.b - backH, bw, backH); label(pane, app, I.x + I.w / 2 - bw / 2, I.b - backH, bw, backH, 'Back', b, { stake: false });
  if (b.pick || ui.back || ui.swiped === 'right') app.go('title');
}

function pause(ui, pane, app) {
  const I = pane.inner, up = pane.place === 'phone-up', s = pane.size('huge'); dim(pane, 0.55); ui.begin('pause', { first: 'resume' });
  const w = Math.min(I.w * (up ? 0.86 : 0.5), 420), x = pane.w / 2 - w / 2, h = up ? 92 : Math.max(52, pane.h * 0.14), h2 = up ? 58 : Math.max(48, pane.h * 0.105), g = 14, y0 = up ? I.b - h - h2 * 2 - g * 3 - 10 : pane.h * 0.36;
  pane.text('Paused', pane.w / 2, y0 - s * (app.notice ? 1.3 : 0.5), { size: s * 1.2, weight: BOLD, color: PALE, align: 'center' }); if (app.notice) pane.text(app.notice, pane.w / 2, y0 - s * 0.55, { size: 'small', color: PALE, align: 'center', max: I.w * 0.9, lines: 2 });
  const half = (w - g) / 2, list = [['resume', 'Go on', x, y0, w, h, () => app.resume()], ['again', 'Start again', x, y0 + h + g, half, h2, () => app.again()], ['fields', 'Fields', x + half + g, y0 + h + g, half, h2, () => { app.quit(); app.go('fields'); }], ['settings', 'Settings', x, y0 + h + h2 + g * 2, half, h2, () => app.go('settings', { from: 'pause' })], ['quit', 'Title', x + half + g, y0 + h + h2 + g * 2, half, h2, () => app.quit()]];
  let act = null; for (const [id, say, a, b, ww, hh, go] of list) { const it = ui.item(id, a, b, ww, hh); label(pane, app, a, b, ww, hh, say, it, { main: id === 'resume', stake: false }); if (it.pick) act = go; }
  if (act) act(); else if (ui.back || ui.pause || ui.swiped) app.resume();
}

const says = (row, v) => (row.options ? row.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : row.max === 1 ? `${Math.round(v * 100)}%` : `${+(+v).toFixed(2)}`);
function sheetOf(ui, pane, app, name, head, rows) {
  const I = pane.inner, s = pane.size('big'), c = pane.ctx, w = Math.min(I.w, 720), x = pane.w / 2 - w / 2, tall = Math.max(pane.size('body') * 2.2, 50); if (app.match) dim(pane, 0.62); else dim(pane, 0.35);
  const h = Math.min(I.h, s * 2.4 + rows.length * (tall + 6) + 22), y = I.y + (I.h - h) / 2; paper(c, x, y, w, h); pane.text(head, x + 24, y + s * 1.45, { size: s * 1.15, weight: BOLD, color: INK, max: w - 48 }); ui.begin(name);
  const seen = ui.list(rows, { x: x + 16, y: y + s * 2.1, w: w - 32, h: h - s * 2.1 - 16, tall, gap: 6 }, (r, it, at) => {
    c.fillStyle = it.focus ? STRAW : 'rgba(120,70,20,.1)'; c.beginPath(); c.roundRect(at.x, at.y, at.w, at.h, 8); c.fill(); const mid = at.y + at.h / 2;
    if (r.min !== undefined && r.options === undefined && r.value !== undefined) { const v = (it.value - r.min) / (r.max - r.min); c.fillStyle = 'rgba(196,41,31,.22)'; c.beginPath(); c.roundRect(at.x, at.y + at.h - 6, at.w * v, 6, 3); c.fill(); }
    pane.text(r.say, at.x + 14, mid, { base: 'middle', weight: BOLD, color: INK, max: r.show ? at.w * 0.5 : at.w - 28, min: 0.6 }); if (r.show) pane.text(r.show(it.value ?? r.value), at.x + at.w - 14, mid, { base: 'middle', align: 'right', color: INK, max: at.w * 0.44, min: 0.55 });
  });
  if (seen.to - seen.from < seen.count) pane.text(`${seen.from + 1} to ${seen.to} of ${seen.count}`, x + w - 24, y + s * 1.4, { size: 'small', align: 'right', color: SOFT });
}
const backTo = (app) => app.go(app.data?.from ?? 'title', app.data?.back);
function settings(ui, pane, app) {
  sheetOf(ui, pane, app, 'settings', 'Settings', [...app.settingRows().map((r) => ({ ...r, show: (v) => says(r, v), do: (v) => app.set(r.id, v) })), { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'settings', back: app.data }) }, { id: 'back', say: 'Back', do: () => backTo(app) }]);
  if (ui.back || ui.swiped === 'right') backTo(app);
}
function controls(ui, pane, app) {
  const pad = app.devices.seats[0].device?.startsWith?.('pad'), touch = pane.touch;
  const rows = touch ? [{ id: 'a', say: 'Pull back, let go', show: () => 'fling' }, { id: 'b', say: 'Hold in the air', show: () => 'float, with a dandelion' }, { id: 'c', say: 'Hands off', show: () => 'the driver has tea' }] : app.controlRows().filter((r) => !(pad && r.name === 'nudge')).map((r) => ({ id: r.name, say: r.say, show: () => (r.name === 'pull' && !pad ? 'Drag the mouse' : (pad ? r.pad : r.keys).join('  ')) || 'the stick', do: () => r.canChange && app.rebind(r.name) }));
  sheetOf(ui, pane, app, 'controls', app.waiting ? 'Press the new key or button' : 'Controls', [...rows, ...(touch ? [] : [{ id: 'reset', say: 'Put them back', do: () => app.resetButtons() }]), { id: 'back', say: 'Back', do: () => backTo(app) }]);
  if (!app.waiting && (ui.back || ui.swiped === 'right')) backTo(app);
}

function over(ui, pane, app, dt) {
  const r = app.data ?? {}, I = pane.inner, c = pane.ctx, S = app.scene, up = pane.place === 'phone-up', side = pane.place === 'phone-side'; S.overAt = S.overOf === r ? S.overAt + dt : 0; S.overOf = r; const t = S.overAt, F = FIELDS[r.field ?? 0], last = r.won && r.field === 4;
  ui.begin('over', { first: 'go' }); const ease = 1 - Math.max(0, 1 - t * 4) ** 3, s = pane.size('body');
  const w = up ? I.w : Math.min(I.w * (side ? 0.6 : 0.46), 640), h = up ? Math.min(pane.h * 0.5, 400) : Math.min(I.h, side ? I.h : 420), x = up ? I.x : I.r - w, y = (up ? I.b - h : (pane.h - h) / 2) + (1 - ease) * 60; c.globalAlpha = 1; paper(c, x, y, w, h);
  const head = last ? 'It rained!' : r.won ? 'You’re across!' : r.long ? `${r.far} m` : 'Eaten!', sub = last ? 'The machine can’t cut wet wheat. You held out.' : r.won ? `${F.name} is behind you` : r.long ? (r.record ? (r.before ? `Your best! It was ${r.before} m` : 'Your first go: beat that') : `Best ${progress(app).best} m`) : `${Math.max(0, Math.round((1 - (r.far ?? 0) / Math.max(1, app.match?.world.len ?? 1)) * 100))}% of ${F.name} still to go`;
  const hs = Math.min(pane.size('huge') * 1.15, h * 0.17); pane.text(head, x + w / 2, y + hs * 1.12, { size: hs, weight: BOLD, color: r.won || r.record ? INK : RED, align: 'center', max: w - 40 }); pane.text(sub, x + w / 2, y + hs * 1.12 + s * 1.5, { color: SOFT, align: 'center', max: w - 36, min: 0.6 });
  const bh = up ? 74 : Math.max(50, h * 0.18), b2 = up ? 54 : Math.max(48, h * 0.13), by = y + h - 20 - b2 - 12 - bh, mid = y + hs * 1.12 + s * 2.2, room = by - mid;
  if (r.won) { const items = [[true, 'Across'], [r.all, `${r.got} of ${r.of} ladybirds`], [r.quick, `${clock(r.time)}${r.quick ? '' : `, need ${F.par} s`}`]], q = Math.min(18, room * 0.2); items.forEach(([ok, say], i) => { const cx = x + (w * (i + 0.5)) / 3, k = Math.max(0, Math.min(1, (t - 0.25 - i * 0.22) * 5)), big = ok ? 1 + Math.sin(k * Math.PI) * 0.5 : 1; drop(c, cx, mid + room * 0.42, q * big, ok && k > 0.3); pane.text(say, cx, mid + room * 0.86, { size: 'small', color: INK, align: 'center', max: w / 3 - 10, min: 0.62 }); }); }
  else if (!r.long) pane.text('Quick little flings beat long, careful ones.', x + w / 2, mid + room * 0.45, { color: INK, align: 'center', max: w - 48, lines: 2, min: 0.7 });
  else pane.text(`${r.got} ladybirds came along`, x + w / 2, mid + room * 0.55, { color: INK, align: 'center', max: w - 48 });
  const nx = r.won ? r.field + 1 : r.field, words = r.won ? 'Next' : 'Again', small = r.won ? FIELDS[Math.min(5, nx)].name : r.long ? null : F.name, half = (w - 40 - 12) / 2;
  const go = ui.item('go', x + 20, by, w - 40, bh), a = ui.item('again', x + 20, by + bh + 12, half, b2), b = ui.item('fields', x + 32 + half, by + bh + 12, half, b2);
  label(pane, app, x + 20, by, w - 40, bh, words, go, { main: true, small, stake: false }); label(pane, app, x + 20, by + bh + 12, half, b2, r.won ? 'Again' : 'Title', a, { stake: false }); label(pane, app, x + 32 + half, by + bh + 12, half, b2, 'Fields', b, { stake: false });
  if (go.pick) start(app, Math.min(5, nx)); else if (a.pick) (r.won ? app.again() : app.quit()); else if (b.pick) { app.quit(); app.go('fields'); }
}
function loading(ui, pane, app) { const c = pane.ctx, { w, h } = pane; c.fillStyle = '#33475a'; c.fillRect(0, 0, w, h); const x = w * 0.2, W = w * 0.6, y = h * 0.62, n = 14; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const on = i / n < app.loading.part, X = x + (W * i) / (n - 1), tall = (on ? 1 : 0.25) * h * 0.12; c.strokeStyle = on ? '#e2b142' : '#5d6f7d'; c.lineWidth = 3; c.beginPath(); c.moveTo(X, y); c.lineTo(X, y - tall); c.stroke(); if (on) { c.fillStyle = '#f7d06a'; c.beginPath(); c.ellipse(X, y - tall, 4, 11, 0, 0, 7); c.fill(); } } pane.text('Hold Out for Rain', w / 2, h * 0.36, { size: 'huge', color: '#f3e2b3', align: 'center', max: w * 0.86 }); pane.text(app.loading.say, w / 2, y + pane.size('body') * 2.2, { color: '#f3e2b3', align: 'center', max: w * 0.86 }); }

export const screens = { loading, title, play: hud, fields, pause, settings, controls, over };
