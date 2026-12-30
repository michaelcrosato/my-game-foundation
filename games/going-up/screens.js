// Every word and mark on the glass: enamel signs, a list of floors, and one very tall typeface.
import { strokeSymbol } from '../../base/index.js';
import { DEPTS, GIFTS, GOODS, FLOORS, ROOF } from './goods.js';
import { LOOKS, lookOf } from './look.js';
import { progress, record } from './progress.js';

const INK = '#15161f', CREAM = '#f7ecd2', RED = '#ff5233', BRASS = '#e0a33a', DIM = '#a59f91';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), out3 = (k) => 1 - (1 - clamp(k)) ** 3, back = (k) => { k = clamp(k); return 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Letters pulled as tall as you like: they fill w by h, standing on y. */
function tall(pane, words, x, y, w, h, color, { align = 'left', most = 0.62, passing = false } = {}) {
  const { ctx } = pane, S = 100; ctx.font = pane.face(S); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; const m = ctx.measureText(words), wide = m.width, high = ctx.measureText('H').actualBoundingBoxAscent || S * 0.72; let kx = w / wide, ky = h / high; if (kx > ky * most / 0.5) kx = ky * most / 0.5;
  ctx.save(); ctx.translate(align === 'center' ? x - (wide * kx) / 2 : align === 'right' ? x - wide * kx : x, y); ctx.scale(kx, ky); ctx.fillStyle = color; ctx.fillText(words, 0, 0); ctx.restore(); const left = align === 'center' ? x - (wide * kx) / 2 : align === 'right' ? x - wide * kx : x; if (pane.log && color !== '#000' && !passing) pane.log.push({ words, full: words, x: left, y: y - h, w: wide * kx, h: h * 0.96, size: h, cut: false, straight: true, alpha: ctx.globalAlpha }); return wide * kx;
}
const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
/** An enamel sign: ink, a brass line, cream words. */
function sign(pane, words, x, y, { size = 'body', align = 'center', color = CREAM, ground = INK, max = Infinity, a = 1, pad = 0.5, lines = 1 } = {}) {
  const { ctx } = pane, px = (typeof size === 'number' ? size : pane.size(size)) * 1.3; ctx.save(); ctx.globalAlpha *= a; const rows = pane.rows(words, px, '', max), w = Math.min(max, Math.max(...rows.slice(0, lines).map((r) => pane.measure(r, px)))), P = px * pad, n = Math.min(lines, rows.length), H = px * (0.95 + (n - 1) * 1.1) + P * 1.1, X = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  rect(ctx, X - P, y - H / 2, w + P * 2, H, ground); ctx.strokeStyle = BRASS; ctx.lineWidth = Math.max(1.5, px * 0.06); ctx.strokeRect(X - P + 3, y - H / 2 + 3, w + P * 2 - 6, H - 6);
  pane.text(words, X + w / 2, y - (n - 1) * px * 0.55 + px * 0.04, { size: px, align: 'center', base: 'middle', color, max: max + 1, lines, gap: 1.1 }); ctx.restore(); return { w: w + P * 2, h: H, x: X - P };
}
/** One button on the device in hand: its symbol or its name. Answers how wide it was. */
function key(pane, app, name, x, y, s, color = CREAM) {
  const p = app.devices.seats[0].prompt(name), { ctx } = pane, t = p.text; ctx.lineWidth = Math.max(2, s * 0.1); ctx.strokeStyle = color; ctx.lineJoin = 'round';
  if ('✕○□△'.includes(t)) { ctx.beginPath(); ctx.arc(x + s * 0.55, y, s * 0.6, 0, 7); ctx.stroke(); ctx.lineWidth *= 0.9; strokeSymbol(ctx, t, x + s * 0.55, y, s * 0.72); return s * 1.2; }
  const w = Math.max(s * 1.1, pane.measure(t, s * 0.92) + s * 0.5); ctx.strokeRect(x, y - s * 0.6, w, s * 1.2); pane.text(t, x + w / 2, y + s * 0.04, { size: s * 0.92, align: 'center', base: 'middle', color }); return w;
}
function heart(ctx, x, y, s, c, full = true) { ctx.beginPath(); ctx.moveTo(x, y + s * 0.42); ctx.bezierCurveTo(x - s * 0.75, y - s * 0.08, x - s * 0.4, y - s * 0.62, x, y - s * 0.2); ctx.bezierCurveTo(x + s * 0.4, y - s * 0.62, x + s * 0.75, y - s * 0.08, x, y + s * 0.42); ctx.closePath(); if (full) { ctx.fillStyle = c; ctx.fill(); } else { ctx.strokeStyle = c; ctx.lineWidth = s * 0.1; ctx.stroke(); } }
/** The whole building, thin as a ruler, with a flag on the roof. */
function tower(pane, x, top, w, h, floor, best = 0, mark = RED) {
  const { ctx } = pane, all = Math.max(ROOF, floor + 1), at = (f) => top + h * (1 - Math.min(1, f / all)); rect(ctx, x - 3, top - 3, w + 6, h + 6, INK);
  for (let f = 0; f < all; f++) { const d = Math.floor(f / FLOORS); rect(ctx, x, at(f + 1) + 1, w, h / all - 1.5, d < 7 ? (d === 6 ? '#6b5fb0' : LOOKS[d].wall) : lookOf(d).deep); }
  for (let f = 0; f < Math.min(all, floor); f++) rect(ctx, x + w * 0.3, at(f + 1) + 1.5, w * 0.4, h / all - 2.5, CREAM);
  const r = at(ROOF); ctx.strokeStyle = CREAM; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, r - 2); ctx.lineTo(x + w / 2, r - w * 2.1); ctx.stroke(); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(x + w / 2, r - w * 2.2); ctx.lineTo(x - w * 0.95, r - w * 1.65); ctx.lineTo(x + w / 2, r - w * 1.1); ctx.fill();
  if (best > 0 && best < all) { rect(ctx, x - w * 0.5, at(best) - 1.5, w * 2, 3, BRASS); }
  const y = at(floor); ctx.fillStyle = mark; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x - w * 1.3, y - w * 0.75); ctx.lineTo(x - w * 1.3, y + w * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke(); return y;
}

// ---- the lift's own panel: pause, settings, buttons and the end sit on it ----
function panel(pane, title, wide = 0.46) {
  const { ctx, w, h } = pane, P = pane.place, W = P === 'phone-up' ? w : P === 'phone-side' ? w * 0.66 : w * wide, I = pane.inner; ctx.fillStyle = 'rgba(21,22,31,0.35)'; ctx.fillRect(0, 0, w, h); rect(ctx, 0, 0, W, h, INK); rect(ctx, W - 10, 0, 3, h, BRASS); rect(ctx, W - 5, 0, 1.5, h, BRASS);
  const T = P === 'phone-side' ? h * 0.17 : P === 'phone-up' ? h * 0.12 : h * 0.17; if (title) tall(pane, title, I.x, I.y + T, W - I.x - 44, T, CREAM, { most: 0.5 }); return { x: I.x, y: I.y + T + (P === 'phone-side' ? 12 : h * 0.035), w: W - I.x - 34, b: I.b, r: W - 34 };
}
function lamp(ctx, x, y, r, on) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = on ? BRASS : '#2b2c39'; ctx.fill(); ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.strokeStyle = on ? CREAM : '#5d5a55'; ctx.stroke(); if (on) { ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, 7); ctx.fillStyle = RED; ctx.fill(); } }
function rowsOf(ui, pane, app, list, box) {
  const phone = pane.place !== 'far', body = pane.size('body') * (phone ? 1.25 : 1.4), rowH = Math.max(body * 1.75, pane.touch ? 48 : 34), { ctx } = pane;
  const seen = ui.list(list, { x: box.x, y: box.y, w: box.w, h: box.b - box.y, tall: rowH, gap: phone ? 3 : 5 }, (r, it, at) => {
    const y = at.y + at.h / 2, L = at.h * 0.27; lamp(ctx, at.x + L * 1.15, y, L, it.focus); const X = at.x + L * 2.9, c = r.off ? '#6d6a66' : it.focus ? CREAM : '#cfc6b2', half = r.slider || r.right;
    pane.text(r.say, X, y + 1, { size: body, base: 'middle', color: c, max: half ? at.w * 0.5 - (X - at.x) : at.w - (X - at.x) });
    if (r.slider) { const w = at.w * 0.36, x = at.x + at.w - w - 4, n = 10; for (let i = 0; i < n; i++) rect(ctx, x + (i * w) / n, y - at.h * 0.2, w / n - 3, at.h * 0.4, (i + 0.5) / n < (it.value - r.min) / (r.max - r.min) ? (it.focus ? RED : BRASS) : '#33343f'); }
    else if (r.right) pane.text(typeof r.right === 'function' ? r.right(it.value) : r.right, at.x + at.w - 6, y + 1, { size: body * 0.92, base: 'middle', align: 'right', color: it.focus ? BRASS : DIM, max: at.w * 0.46 });
    if (it.focus) rect(ctx, X, at.y + at.h - 3, Math.min(at.w * 0.4, pane.measure(r.say, body)), 2.5, RED);
  }); if (seen.to < seen.count) pane.text(`${seen.count - seen.to} more below`, box.x + box.w, box.b - 1, { size: 'small', align: 'right', color: DIM }); return seen;
}
const go = (app, to, from, more = {}) => app.go(to, { from, ...more });

export const screens = {
  loading(ui, pane, app) {
    const { ctx, w, h } = pane, I = pane.inner, k = app.loading.part, r = Math.min(w * 0.34, h * 0.4), x = w / 2, y = h * 0.62; rect(ctx, 0, 0, w, h, '#123f35'); ctx.lineWidth = r * 0.05; ctx.strokeStyle = BRASS; ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.stroke();
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; pane.text(i === 8 ? 'R' : String(i || 'G'), x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, { size: r * 0.15, align: 'center', base: 'middle', color: i / 8 <= k ? CREAM : '#5f8a7c' }); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI + k * Math.PI); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(0, -r * 0.05); ctx.lineTo(r * 0.66, 0); ctx.lineTo(0, r * 0.05); ctx.fill(); ctx.restore(); ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(x, y, r * 0.1, 0, 7); ctx.fill();
    pane.text(app.loading.say, x, Math.min(I.b - 10, y + r * 0.42), { size: pane.size('body') * 1.2, align: 'center', color: CREAM, max: I.w });
  },
  cannot(ui, pane, app) { const { ctx, w, h } = pane, I = pane.inner; rect(ctx, 0, 0, w, h, INK); tall(pane, 'OUT OF ORDER', I.x, I.y + h * 0.4, I.w * 0.9, h * 0.32, CREAM); pane.text(app.data?.why ?? 'The lift would not start.', I.x, h * 0.62, { size: pane.size('body') * 1.2, color: CREAM, max: I.w, lines: 5 }); },

  title(ui, pane, app, dt) {
    const { ctx, w, h } = pane, I = pane.inner, P = pane.place, up = P === 'phone-up', side = P === 'phone-side', p = progress(app); app.titleT = (app.titleT ?? 0) + dt; const T = app.byHand ? 9 : app.titleT;
    const g = ctx.createLinearGradient(0, 0, up ? 0 : w * 0.62, up ? h * 0.5 : 0); g.addColorStop(0, 'rgba(10,38,32,0.86)'); g.addColorStop(0.55, 'rgba(10,38,32,0.5)'); g.addColorStop(1, 'rgba(10,38,32,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); if (up) { const q = ctx.createLinearGradient(0, h * 0.55, 0, h); q.addColorStop(0, 'rgba(10,38,32,0)'); q.addColorStop(0.4, 'rgba(10,38,32,0.86)'); ctx.fillStyle = q; ctx.fillRect(0, h * 0.5, w, h * 0.5); }
    // the name stands the height of the building, each letter a lift of its own
    const words = 'GOING UP', X = I.x, W = up ? I.w : side ? w * 0.4 : w * 0.4, H = up ? h * 0.3 : I.h, Y = up ? I.y + H : I.b, S = 100; ctx.font = pane.face(S); ctx.textBaseline = 'alphabetic'; const high = ctx.measureText('H').actualBoundingBoxAscent || 72, wide = ctx.measureText(words).width, kx = W / wide; let x = X;
    for (let i = 0; i < words.length; i++) { const ch = words[i], cw = ctx.measureText(ch).width * kx, k = back((T - 0.15 - i * 0.09) / 0.7), sway = Math.sin(T * 1.1 + i * 0.9) * 0.012, ky = (H / high) * Math.max(0.02, k * (0.985 - sway - 0.012)); if (ch !== ' ') { ctx.save(); ctx.translate(x, Y); ctx.scale(kx, ky); ctx.font = pane.face(S); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = i > 5 ? RED : CREAM; ctx.fillText(ch, 0, 0); ctx.restore(); } x += cw; } if (pane.log) pane.log.push({ words, full: words, x: X, y: Y - H, w: W, h: H - 1, size: H, cut: false, straight: true, alpha: 1 });
    // the list of floors
    const list = [], start = (d) => () => { app.play({ options: { start: d } }); }; const top = up || side ? p.reach : 7;
    for (let d = top; d >= 1; d--) list.push({ id: `f${d}`, say: d <= p.reach ? (d === 7 ? 'Above the roof' : DEPTS[d].name) : d === 7 ? 'The roof' : '. . .', n: d === 7 ? 'R' : d + 1, off: d > p.reach, d, do: start(d) });
    const K = app.kept; if (K) list.push({ id: 'goon', say: 'Back aboard', sub: K.dept < 7 ? DEPTS[K.dept].name : 'Above the roof', n: K.floor, d: Math.min(7, K.dept), do: () => app.goOn(), main: true });   // the lift waits at its floor
    list.push({ id: 'play', say: 'Start', sub: 'Furniture', n: 1, d: 0, do: start(0), main: true }, { id: 'settings', say: 'Settings', do: () => go(app, 'settings', 'title') }, { id: 'controls', say: 'Buttons', do: () => go(app, 'controls', 'title') });
    const phone = P !== 'far', rowH = phone ? 46 : clamp(h * 0.066, 34, 74), gap = phone ? 2 : 3, full = list.length * (rowH + gap) - gap, bw = up ? I.w : side ? w * 0.3 : clamp(w * 0.2, 230, 420), bx = up ? I.x : I.r - bw, room = up ? h * 0.42 : I.h, bh = Math.min(full, room), by = I.b - bh; ui.begin('title', { first: K ? 'goon' : 'play' });
    if (!up) { rect(ctx, bx - 14, by - 14, bw + 28, bh + 28, INK); ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.strokeRect(bx - 9, by - 9, bw + 18, bh + 18); }
    const size = pane.size('body') * (phone ? 1.3 : 1.35);
    ui.list(list, { x: bx, y: by, w: bw, h: bh, tall: rowH, gap }, (r, it, at) => {
      const y = at.y + at.h / 2 + 1, chosen = it.focus; if (r.n) { rect(ctx, at.x, at.y, at.h * 0.92, at.h, r.off ? '#23242e' : chosen ? RED : r.d === 7 ? '#62b9ea' : r.d === 6 ? '#6b5fb0' : LOOKS[r.d].wall); pane.text(String(r.n), at.x + at.h * 0.46, y, { size: size * 1.1, align: 'center', base: 'middle', color: r.off ? '#6d6a66' : CREAM }); }
      if (chosen) rect(ctx, at.x + (r.n ? at.h * 0.92 : 0), at.y, at.w - (r.n ? at.h * 0.92 : 0), at.h, r.n ? CREAM : CREAM); const X = at.x + (r.n ? at.h * 1.2 : at.h * 0.28), c = chosen ? INK : r.off ? '#6d6a66' : up && !chosen ? CREAM : '#e6dcc4';
      pane.text(r.say, X, y, { size: r.main ? size * 1.18 : size, base: 'middle', color: c, max: r.sub ? at.w * 0.4 : at.x + at.w - X - 8 }); if (r.sub) pane.text(r.sub, at.x + at.w - 10, y, { size: size * 0.9, base: 'middle', align: 'right', color: chosen ? '#6b5a3c' : DIM, max: at.w * 0.42 });
    }); for (const r of list) if (!r.off && ui.didPick === r.id) ui.didPick = null;
    const notes = []; if (p.best) notes.push(`Best so far: floor ${p.best}`); if (app.wantsKey) notes.unshift('Press any key once for sound'); if (notes.length) { const s = pane.size('small') * (side ? 0.95 : 1.1); if (up) pane.text(notes.join('.  '), I.x, by - 14, { size: s, color: CREAM, max: I.w }); else if (side) sign(pane, notes[0], I.x + w * 0.43, I.y + s, { size: s, max: I.r - 60 - I.x - w * 0.43, align: 'left' }); else sign(pane, notes[0], bx + bw / 2, by - 14 - s * 1.3, { size: s, max: bw }); }
  },

  play(ui, pane, app, dt) {
    const w = app.match?.world, show = app.show; if (!w || !show?.fx) return; const { ctx } = pane, I = pane.inner, P = pane.place, phone = P !== 'far', up = P === 'phone-up', fx = show.fx, d = w.d, light = d === 5 || d >= 7, ink = light ? '#14304a' : CREAM, t = w.t, body = pane.size('body') * 1.3;
    if (fx.hurt > 0 && app.settings.flashes !== false) { const g = ctx.createRadialGradient(pane.w / 2, pane.h / 2, Math.min(pane.w, pane.h) * 0.3, pane.w / 2, pane.h / 2, Math.max(pane.w, pane.h) * 0.62); g.addColorStop(0, 'rgba(232,40,20,0)'); g.addColorStop(1, `rgba(232,40,20,${0.7 * fx.hurt})`); ctx.fillStyle = g; ctx.fillRect(0, 0, pane.w, pane.h); }
    if (fx.lurch > 0.6 && app.settings.flashes !== false) { ctx.globalAlpha = (fx.lurch - 0.6) * 0.9; rect(ctx, 0, 0, pane.w, pane.h, '#fff8e6'); ctx.globalAlpha = 1; }
    // which floor, as tall as there is room for
    const fh = up ? pane.h * 0.085 : phone ? pane.h * 0.2 : pane.h * 0.2, fl = String(Math.floor(w.floor) + 1), shiftY = w.ph === 'express' ? Math.sin(t * 40) * 2 : 0, fw = tall(pane, fl, I.x, I.y + fh + shiftY, fh * 0.42 * fl.length, fh, ink, { most: 0.62 });
    sign(pane, d < 7 ? DEPTS[d].name : 'Above the roof', I.x + body * 0.5, I.y + fh + body * 1.05, { size: pane.size('body') * 0.9, align: 'left', max: up ? I.w * 0.4 : I.w * 0.2 });
    // the building
    const tx = I.r - (phone ? 12 : 16), th = up ? pane.h * 0.165 : phone ? I.h * 0.42 : I.h * 0.52, ty = I.y + (up ? 56 : phone ? 82 : pane.h * 0.13); tower(pane, tx, ty + 14, phone ? 9 : 13, th, w.floor, show.bestWas ?? 0);
    // hearts
    const hs = phone ? 21 : pane.h * 0.036, hx = I.r - hs * 0.6 - (phone ? 46 : 0), n = w.me.most; for (let i = 0; i < n; i++) { const k = i < w.me.hearts, beat = w.me.hearts === 1 && k ? 1 + Math.max(0, Math.sin(t * 9)) * 0.25 : i === w.me.hearts - 1 && fx.heal > 0 ? 1 + fx.heal * 0.7 : i === w.me.hearts && fx.hurt > 0 ? 1 + fx.hurt : 1, row = Math.floor(i / 5), x = hx - (i % 5) * hs * 1.12, y = I.y + hs * 0.6 + row * hs * 1.05; heart(ctx, x, y, hs * beat, INK, true); heart(ctx, x, y - 1.5, hs * 0.84 * beat, k ? RED : light ? '#8fa9bd' : '#454452', true); }
    // the lever
    const touch = pane.touch, ready = w.lever >= 1; if (!touch) { const r = pane.h * 0.05, x = I.x + r + 4, y = I.b - r - 4; leverDial(ctx, x, y, r, w.lever, t); const kx = x + r * 1.45; const s = body * 0.95, W = pane.measure('Lever', s), KW = Math.max(s * 1.1, pane.measure(app.devices.seats[0].prompt('lever').text, s * 0.92) + s * 0.5) + s * 0.4; rect(ctx, x, y - r * 0.55, kx - x + W + KW + s * 0.6, r * 1.1, INK); leverDial(ctx, x, y, r, w.lever, t); pane.text('Lever', kx + KW, y + 1, { size: s, base: 'middle', color: ready ? CREAM : DIM }); key(pane, app, 'lever', kx, y, s, ready ? BRASS : '#8d8778'); }
    // top middle: what the lift says
    const cx = pane.w / 2, topY = I.y + body * 0.9; if (w.big && w.ph === 'big') { const bw = up ? I.w * 0.52 : I.w * 0.17, name = GOODS[w.big.k].say, y = up ? I.y + pane.h * 0.13 : I.y + fh + body * 2.75, bx = up ? cx : I.x + bw / 2 + 3; if (w.big.st === 'down') { const s = 1 + Math.abs(Math.sin(t * (w.big.t > 6 ? 14 : 7))) * 0.09; sign(pane, 'Now shove it off!', cx, up ? y + 4 : topY, { size: pane.size('body') * 1.35 * s, ground: '#c2301a' }); } else { const q = sign(pane, name, up ? cx : I.x + body * 0.5, y, { size: pane.size('body') * (up ? 1 : 1.05), align: up ? 'center' : 'left', ground: '#c2301a', max: bw }); rect(ctx, bx - bw / 2 - 3, y + q.h * 0.62 - 3, bw + 6, body * 0.42 + 6, INK); rect(ctx, bx - bw / 2, y + q.h * 0.62, bw * Math.max(0, w.big.hp / w.big.full), body * 0.42, RED); } }
    else if (w.heavy && Math.sin(t * 14) > -0.4) sign(pane, 'Too heavy. Shoot them off!', cx, topY, { size: pane.size('body') * 1.15, ground: '#c2301a', max: I.w * 0.6 });
    // presents
    for (const c of w.crates) if (c.t > 0.25) { const s = show.toScreen(c.x, 2.6, c.y), a = clamp((c.t - 0.25) * 4); sign(pane, GIFTS[c.g].say, clamp(s.x, I.x + 70, I.r - 70), s.y - body * (0.9 + Math.sin(c.t * 5) * 0.1), { size: pane.size('body') * (phone ? 0.95 : 1.12), a, max: up ? I.w * 0.44 : 420, lines: 2 }); }
    if (w.ph === 'express' && w.crates.length > 1 && w.crates[0].t > 0.4) sign(pane, 'Pick one', cx, topY, { size: pane.size('body') * 1.2 });
    if (fx.gift && fx.gift.t < 1.9) { const k = fx.gift.t, y = pane.h * (up ? 0.72 : 0.86); sign(pane, `${GIFTS[fx.gift.g].say}${fx.gift.n > 1 ? `  x${fx.gift.n}` : ''}`, cx, y - out3(k * 4) * 14, { size: pane.size('big') * (phone ? 1 : 1.1), a: k > 1.6 ? (1.9 - k) / 0.3 : clamp(k * 8), color: BRASS, max: I.w * 0.9 }); }
    // how many went over in one go
    const c = fx.chain; if (c && c.t < 1.1) { const k = back(c.t * 7), big = clamp(0.5 + c.n * 0.035, 0.5, 1.25), H = (up ? pane.h * 0.1 : pane.h * 0.2) * big * (0.7 + 0.3 * k), y = up ? pane.h * 0.3 : pane.h * 0.62, col = c.n >= 20 ? '#ffd23e' : c.n >= 10 ? RED : ink; ctx.save(); ctx.globalAlpha = c.t > 0.85 ? (1.1 - c.t) * 4 : 1; const W = tall(pane, String(c.n), I.x, y, H * 0.44 * String(c.n).length, H, light && c.n >= 20 ? '#c2301a' : col); sign(pane, 'off in one go', I.x + body * 0.5, y + body * 1.05, { size: pane.size('body') * 0.85, align: 'left' }); ctx.restore(); }
    for (const f of fx.floats) { const s = show.toScreen(f.x, f.y + f.t * 1.4, f.z); sign(pane, f.words, s.x, s.y, { size: pane.size('body') * f.size, a: clamp((1.1 - f.t) * 3) }); }
    // a new department goes by like a storey: its name comes up from below, stands, and is gone
    const A = fx.arrive; if (A && w.ph === 'ride' && w.phT < 2.7) { const k = w.phT, D = A.d < 7 ? DEPTS[A.d] : null, name = (D ? D.name : A.d === 7 ? 'The Roof' : lookName(A.d)).toUpperCase(), H = up ? pane.h * 0.16 : pane.h * 0.34, W = up ? I.w * 0.86 : Math.min(I.w * 0.62, H * 0.42 * name.length), rest = pane.h * (up ? 0.4 : 0.56), y = k < 0.45 ? rest + (1 - out3(k / 0.45)) * pane.h * 0.7 : k < 1.9 ? rest - (k - 0.45) * pane.h * 0.012 : rest - ((k - 1.9) / 0.8) ** 2 * pane.h * 1.1 - pane.h * 0.017; ctx.save(); ctx.globalAlpha = 0.22; tall(pane, name, cx + 5, y + 7, W, H, '#000', { align: 'center' }); ctx.globalAlpha = 1; tall(pane, name, cx, y, W, H, d === 0 || !light ? '#1a1b26' : '#14304a', { align: 'center', passing: k < 0.45 || k > 1.9 }); ctx.restore(); if (k < 2.3) sign(pane, D ? D.sign : A.d === 7 ? 'It doesn’t stop!' : twistWords(w), cx, y + body * 1.5, { size: pane.size('body') * (up ? 1.05 : 1.3), max: I.w * 0.9 }); }
    if (fx.big && fx.big.t < 1.5) { const k = fx.big.t, y = pane.h * (up ? 0.72 : 0.84); sign(pane, `${fx.big.words} ${fx.big.again ? 'is up again!' : 'wants to go up'}`, cx, y, { size: pane.size('big'), a: k > 1.2 ? (1.5 - k) / 0.3 : clamp(k * 6), ground: '#c2301a', max: I.w * 0.94 }); }
    // what the hands do, until they've done it
    if (!app.demo && w.first !== false) lessons(pane, app, w, body, cx, up);
    if (touch) touchMarks(pane, app, w, t);
  },

  pause(ui, pane, app) {
    const box = panel(pane, 'BETWEEN FLOORS'); ui.begin('pause', { first: 'resume' }); let { y } = box; if (app.notice) { pane.text(app.notice, box.x, y + 14, { size: 'small', color: BRASS, max: box.w, lines: 2 }); y += pane.size('small') * 3.2; }
    rowsOf(ui, pane, app, [{ id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'Start again', do: () => app.again() }, { id: 'settings', say: 'Settings', do: () => go(app, 'settings', 'pause') }, { id: 'controls', say: 'Buttons', do: () => go(app, 'controls', 'pause') }, { id: 'quit', say: 'Leave the lift', do: () => app.quit() }], { ...box, y });
    const w = app.match?.world; if (w && pane.place === 'far') { const have = Object.entries(w.gifts); if (have.length) { const s = pane.size('small') * 1.15, x = box.r + pane.w * 0.1; let yy = pane.inner.y + s; sign(pane, 'What you carry', x, yy, { size: s, align: 'left' }); for (const [g, n] of have) { yy += s * 2.05; sign(pane, `${GIFTS[g].say}${n > 1 ? `  x${n}` : ''}`, x, yy, { size: s, align: 'left', ground: '#2a2b38' }); } } }
    if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app) {
    const box = panel(pane, 'SETTINGS'); ui.begin('settings'); const from = app.data?.from ?? 'title', leave = () => app.go(from);
    rowsOf(ui, pane, app, [...app.settingRows().map((r) => ({ ...r, slider: !r.options, right: r.options ? (v) => r.options.find((o) => o.value === v)?.say ?? '' : null, do: (v) => app.set(r.id, v) })), { id: 'full', say: 'Full screen', do: () => app.fullscreen() }, { id: 'back', say: 'Back', do: leave }], box); if (ui.back || ui.swiped === 'right') leave();
  },
  controls(ui, pane, app) {
    const box = panel(pane, app.waiting ? 'PRESS THE NEW ONE' : 'BUTTONS', 0.6), pad = app.devices.seats[0].device?.startsWith('pad'), touch = pane.touch, from = app.data?.from ?? 'title', leave = () => app.go(from); ui.begin('controls');
    const words = { move: 'left thumb', aim: 'right thumb', fire: 'by itself', dash: 'the Dash button', lever: 'the Lever button' };
    rowsOf(ui, pane, app, [...app.controlRows().map((r) => ({ id: r.name, say: app.waiting === r.name ? 'Press it now' : r.say, right: touch ? words[r.name] ?? '' : (pad ? r.pad : r.keys).slice(0, r.canChange ? 3 : 8).join('  '), do: () => r.canChange && !touch && app.rebind(r.name) })), ...(touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }]), { id: 'back', say: 'Back', do: leave }], box); if (!app.waiting && (ui.back || ui.swiped === 'right')) leave();
  },
  over(ui, pane, app, dt) {
    const r = app.data ?? {}, beat = record(app, r), { ctx, w, h } = pane, I = pane.inner, P = pane.place, up = P === 'phone-up', phone = P !== 'far', body = pane.size('body') * (phone ? 1.2 : 1.5), box = panel(pane, '', 0.56); r.age = (r.age ?? 0) + dt; const k = app.byHand ? 1 : out3(r.age / 1.1);
    const shown = Math.max(1, Math.round((r.floor ?? 1) * k)), H = up ? h * 0.25 : phone ? h * 0.36 : h * 0.46, nw = tall(pane, String(shown), I.x, I.y + H, H * 0.44 * String(shown).length, H, r.won ? RED : CREAM), X = I.x + nw + body, W = box.r - X - (phone ? 26 : 46);
    pane.text('Floor', I.x, I.y + H + body * 1.15, { size: body, color: DIM, max: nw + 60 }); const dept = r.d >= 7 ? 'Above the roof' : DEPTS[r.d ?? 0].name; let y = I.y + body * 1.1; const line = (words, c = CREAM, s = body) => { const got = pane.text(words, X, y, { size: s, color: c, max: W, lines: 2, gap: 1.05 }); y += got.h + s * 0.45; };
    line(r.won ? 'Clean through the roof!' : `They got you in ${dept}.`, CREAM, body * 1.25); if (beat.floor) line(`Your best yet. It was ${beat.was}.`, BRASS); else if (beat.was) line(`Your best is ${Math.max(beat.was, r.floor ?? 0)}.`, DIM);
    line(`${r.off ?? 0} thrown off the lift`); line(`${r.best ?? 0} in one go${beat.one ? ', a record' : ''}`, beat.one ? BRASS : CREAM); if (r.roofAt) line(`The roof in ${clock(r.roofAt)}${beat.roof && r.start === 0 ? ', your quickest' : ''}`, beat.roof ? BRASS : CREAM); else if (!phone) line(r.floor < ROOF ? `${ROOF - r.floor + 1} more to the roof` : '', DIM);
    tower(pane, box.r - (phone ? 8 : 16), I.y + (phone ? 24 : 34), phone ? 9 : 14, H * 0.92 - 10, (r.floor ?? 1) * k, beat.was ?? 0); ui.begin('over', { first: 'again' }); const from = Math.min(7, r.d ?? 0), S = r.start ?? 0;
    rowsOf(ui, pane, app, [{ id: 'again', say: S ? `Again, from ${S === 7 ? 'the roof' : DEPTS[S].name}` : 'Again', do: () => app.play({ options: { start: S } }) }, ...(from > S ? [{ id: 'there', say: `On from ${from === 7 ? 'the roof' : DEPTS[from].name}`, do: () => app.play({ options: { start: from } }) }] : S > 0 ? [{ id: 'there', say: 'From the first floor', do: () => app.play({ options: { start: 0 } }) }] : []), { id: 'quit', say: 'List of floors', do: () => app.quit() }], { ...box, y: Math.max(y, I.y + H + body * (up || !phone ? 1.6 : 1.35)) + (phone ? 2 : h * 0.02) });
  },
};
const lookName = (d) => ['', 'Higher', 'Too high', 'Far too high', 'Really now', 'Stop it', 'No floor'][Math.min(6, d - 7)];
const TW = { butter: 'butter', turn: 'it turns', thump: 'it thumps', bang: 'it goes bang', wind: 'wind', float: 'no weight' }, twistWords = (w) => { const s = w.twists.map((x) => TW[x]).join(', '); return s[0].toUpperCase() + s.slice(1); };
function leverDial(ctx, x, y, r, v, t) {
  const on = v >= 1, throb = on ? 1 + Math.sin(t * 7) * 0.05 : 1; ctx.save(); ctx.translate(x, y); ctx.scale(throb, throb); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.lineWidth = r * 0.17; ctx.strokeStyle = '#4a4a58'; ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, 7); ctx.stroke(); ctx.strokeStyle = on ? RED : BRASS; ctx.beginPath(); ctx.arc(0, 0, r * 0.84, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(v)); ctx.stroke();
  ctx.rotate(on ? -0.6 + Math.sin(t * 7) * 0.08 : 0.6); ctx.lineCap = 'round'; ctx.lineWidth = r * 0.16; ctx.strokeStyle = CREAM; ctx.beginPath(); ctx.moveTo(0, r * 0.4); ctx.lineTo(0, -r * 0.3); ctx.stroke(); ctx.fillStyle = on ? RED : BRASS; ctx.beginPath(); ctx.arc(0, -r * 0.38, r * 0.2, 0, 7); ctx.fill(); ctx.restore();
}
function lessons(pane, app, w, body, cx, up) {
  const L = (app.lessons ??= { move: 0, fire: 0 }); if (app.lessonFor !== app.match) { app.lessonFor = app.match; L.gone = 0; L.mx = w.me.x; L.my = w.me.y; L.far = 0; } L.far += Math.hypot(w.me.x - L.mx, w.me.y - L.my); L.mx = w.me.x; L.my = w.me.y; const { ctx } = pane, touch = pane.touch, y = pane.h * (up ? 0.66 : 0.87), s = pane.size('body') * (up ? 1.15 : 1.35);
  if (w.t < 1.6) return; const lines = []; if (L.far < 4 && w.fired < 60) lines.push([touch ? null : 'move', touch ? 'Left thumb: move' : 'Move']); if (w.fired < 10) lines.push([touch ? null : app.devices.seats[0].device?.startsWith('pad') ? 'aim' : 'fire', touch ? 'Right thumb: aim and shoot' : app.devices.seats[0].device?.startsWith('pad') ? 'Aim and shoot' : 'Hold it: shoot where you point']);
  if (!lines.length && !w.usedLever && w.off >= 5 && w.lever >= 1) lines.push([touch ? null : 'lever', touch ? 'Tap Lever: everything flies up' : 'Pull the lever: everything flies up']); else if (!lines.length && w.usedLever && !w.usedDash && w.off > 14 && w.off < 60) lines.push([touch ? null : 'dash', touch ? 'Tap Dash: knock them flying' : 'Dash into them']);
  if (!lines.length || (app.show.fx.gift && app.show.fx.gift.t < 2) || (app.show.fx.big && app.show.fx.big.t < 1.5)) return; const widths = lines.map(([k, t]) => (k ? Math.max(s * 1.1, pane.measure(app.devices.seats[0].prompt(k).text, s * 0.92) + s * 0.5) + s * 0.4 : 0) + pane.measure(t, s)), gap = s * 1.6, one = !up || lines.length === 1, all = one ? widths.reduce((a, b) => a + b, 0) + gap * (lines.length - 1) : Math.max(...widths); let x = cx - all / 2; const H = s * 2.1 * (one ? 1 : lines.length); rect(ctx, x - s, y - s * 1.05, all + s * 2, H, INK); ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.strokeRect(x - s + 4, y - s * 1.05 + 4, all + s * 2 - 8, H - 8);
  lines.forEach(([k, t], i) => { const yy = one ? y : y + i * s * 1.9; let X = one ? x : cx - widths[i] / 2; if (k) X += key(pane, app, k, X, yy, s, BRASS) + s * 0.4; pane.text(t, X, yy + 1, { size: s, base: 'middle', color: CREAM }); if (one) x += widths[i] + gap; });
}
function touchMarks(pane, app, w, t) {
  const { ctx } = pane, L = app.devices.touch.layout; if (!L.pause) return;
  for (const s of L.sticks) { ctx.globalAlpha = s.held ? 0.95 : 0.5; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.fillStyle = 'rgba(21,22,31,0.28)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = BRASS; ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 4, 0, 7); ctx.stroke(); ctx.fillStyle = s.side === 'R' ? RED : CREAM; ctx.beginPath(); ctx.arc(s.x + (s.dx ?? 0) * s.r * 0.7, s.y + (s.dy ?? 0) * s.r * 0.7, s.r * 0.38, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1; for (const b of L.buttons) { if (b.lost) continue; if (b.name === 'lever') { leverDial(ctx, b.x, b.y, b.r, w.lever, t); } else { const k = 1 - clamp(w.me.wait / 0.75); ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#4a4a58'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 4, 0, 7); ctx.stroke(); ctx.strokeStyle = BRASS; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 4, -1.571, -1.571 + 6.283 * k); ctx.stroke(); } if (b.name !== 'lever') pane.text(b.say, b.x, b.y + 1, { size: 17, align: 'center', base: 'middle', color: b.held ? RED : CREAM, max: b.r * 1.5 }); else pane.text('Lever', b.x, b.y + b.r + 11, { size: 15, align: 'center', base: 'middle', color: w.d === 5 || w.d >= 7 ? '#14304a' : CREAM }); }
  const p = L.pause; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(p.x, p.y, 19, 0, 7); ctx.fill(); rect(ctx, p.x - 6, p.y - 7, 4, 14, CREAM); rect(ctx, p.x + 2, p.y - 7, 4, 14, CREAM);
}
