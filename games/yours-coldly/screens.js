// Every word and tray: knitted cloths, woven labels and letters. The game's own screens, laid out for a television, a laptop and a phone both ways.
import { strokeSymbol } from '../../base/input/glyphs.js';
import { KINDS, MARKS, MEET, TOTAL, NAMES, HELLO, WOKE, SENT, BYE, SIGN } from './things.js';
import { MOTIFS } from './wool.js';
const { sin, cos, min, max, floor, round, PI, abs, ceil } = Math;
const INK = '#2c3a50', SOFT = '#6d6a66', CREAM = '#fbf4e6', BRICK = '#b8472f', MUST = '#dfa02c', TEAL = '#2f7d78', PALE = '#efe4d0', OAT = '#dcc8a6', ROSE = '#dd8f8a';
let clock = 0;

// ---- knitting on a canvas ----
const cloths = new Map(), sprites = new Map(), shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => max(0, min(255, round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
function sprite(env, color, s, deep) {
  const key = `${color}${s}${deep}`; let c = sprites.get(key); if (c) return c; c = env.document.createElement('canvas'); c.width = ceil(s) + 2; c.height = ceil(s * 1.35) + 2; const x = c.getContext('2d');
  for (const d of [-1, 1]) { x.save(); x.translate(s / 2 + 1 + d * s * 0.235, s * 0.66 + 1); x.rotate(d * 0.42); const g = x.createLinearGradient(-s * 0.26, 0, s * 0.26, 0); g.addColorStop(0, shade(color, d < 0 ? 1 - deep * 0.4 : 1 - deep)); g.addColorStop(0.5, shade(color, 1.06)); g.addColorStop(1, shade(color, d < 0 ? 1 - deep : 1 - deep * 0.6)); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, s * 0.235, s * 0.6, 0, 0, 7); x.fill(); x.restore(); }
  sprites.set(key, c); return c;
}
/** A piece of knitting w by h CSS pixels, stitches s wide; paint(column, row, columns, rows) gives each its wool. */
function cloth(app, name, w, h, s, paint, deep = 0.32) {
  w = max(8, w); h = max(8, h); s = max(1.5, s); const k = app.pane.dpr, key = `${name}|${round(w)}|${round(h)}|${s.toFixed(1)}|${k}`; let c = cloths.get(key); if (c) return c; if (cloths.size > 60) cloths.clear();
  const cols = max(2, round(w / s)), rows = max(2, round(h / (s * 0.84))), sx = (w * k) / cols, sy = (h * k) / rows; c = app.env.document.createElement('canvas'); c.width = ceil(w * k); c.height = ceil(h * k); const x = c.getContext('2d'); x.fillStyle = shade(paint(0, 0, cols, rows), 0.78); x.beginPath(); x.roundRect(sx * 0.2, sy * 0.2, max(1, w * k - sx * 0.4), max(1, h * k - sy * 0.4), max(0, sx * 0.9)); x.fill();
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const color = paint(q, r, cols, rows); if (color) x.drawImage(sprite(app.env, color, sx, deep), q * sx - 1, r * sy - sy * 0.2); }
  cloths.set(key, c); return c;
}
const lay = (app, c, x, y, w, h, lift = 6) => { const g = app.pane.ctx; g.save(); g.shadowColor = 'rgba(70,40,25,.32)'; g.shadowBlur = lift * 2.4; g.shadowOffsetY = lift; g.drawImage(c, x, y, w, h); g.restore(); };
/** A letter's paper: pale knitting with a border in two colours. */
const page = (app, x, y, w, h, s = 7) => lay(app, cloth(app, 'page', w, h, s, (q, r, C, R) => { const e = min(q, C - 1 - q, r, R - 1 - r); return e === 1 ? ((q + r) % 2 ? BRICK : CREAM) : e === 0 ? CREAM : '#fcf6ea'; }, 0.07), x, y, w, h);
/** A woven label, sewn on at both ends. */
function label(app, x, y, w, h, { on = false, dim = false, color = on ? BRICK : CREAM, lift = on ? 4 : 2 } = {}) {
  if (!(w > 8 && h > 8)) return; const c = app.pane.ctx; c.save(); c.globalAlpha *= dim ? 0.7 : 1; c.shadowColor = 'rgba(70,40,25,.35)'; c.shadowBlur = lift * 2.2; c.shadowOffsetY = lift * 0.8; c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, 3); c.fill(); c.shadowColor = 'transparent'; c.globalAlpha *= 0.09; c.fillStyle = on ? '#fff' : '#7a4a20'; for (let i = y + 1; i < y + h - 1; i += 3) c.fillRect(x, i, w, 1); c.restore();
  c.save(); c.strokeStyle = on ? MUST : BRICK; c.lineWidth = 1.6; c.lineCap = 'round'; c.setLineDash([4, 4]); for (const u of [x + 5, x + w - 5]) { c.beginPath(); c.moveTo(u, y + 5); c.lineTo(u, y + h - 4); c.stroke(); } c.restore();
}
/** A button's sign: a key cap or a pad's button. Answers how wide it was. */
function sign(app, name, x, y, s) {
  if (!(s > 2)) return 0; const { pane } = app, c = pane.ctx, p = app.devices.seats[0].prompt(name); if (p.kind === 'touch') return 0; const t = p.text, shape = p.kind === 'pad' && t.length === 1 && '✕○□△'.includes(t), wide = t.length === 1 ? s * 1.35 : pane.measure(t, s * 0.9) + s * 0.7; c.fillStyle = INK; c.beginPath(); if (p.kind === 'pad' && t.length === 1) c.arc(x + wide / 2, y, s * 0.68, 0, 7); else c.roundRect(x, y - s * 0.66, wide, s * 1.32, max(0, s * 0.28)); c.fill();
  if (shape) { c.save(); c.strokeStyle = CREAM; c.lineWidth = s * 0.13; c.lineCap = c.lineJoin = 'round'; strokeSymbol(c, t, x + wide / 2, y, s * 0.86); c.restore(); } else pane.text(t, x + wide / 2, y + s * 0.02, { size: s * 0.9, color: CREAM, align: 'center', base: 'middle' }); return wide;
}
const pic = (app, name, x, y, s, a = 1) => { const c = app.pane.ctx, k = s * app.pane.dpr > 150 ? 300 : 150; c.save(); c.globalAlpha *= a; c.drawImage(app.show.picture(name, k), x, y, s, s); c.restore(); };

// ---- where the trays are ----
/** Everything that a pointer can press in play, in CSS pixels. */
export function layOf(app) {
  const { pane } = app, I = pane.inner, p = pane.place, u = pane.size('body'), cards = [], tools = []; let head, tray, name;
  if (p === 'phone-up') { const g = 8, cs = min(86, (I.w - g * 3) / 4), th = 44, y = I.b - th - 10 - cs, x0 = pane.w / 2 - (cs * 4 + g * 3) / 2; for (let i = 0; i < 4; i++) cards.push({ x: x0 + i * (cs + g), y, w: cs, h: cs }); const tw = (cs * 4 + g * 3 - g * 2) / 3; ['take', 'other', 'closer'].forEach((id, i) => tools.push({ id, x: x0 + i * (tw + g), y: I.b - th, w: tw, h: th })); name = { x: x0, y: y - 26, w: cs * 4 + g * 3 }; tray = { bottom: pane.inner.b - y + 34 }; head = { top: 96 }; }
  else if (p === 'phone-side') { const g = 7, cs = min(74, (I.h - 44 * 3 - g * 5 - 42) / 2), x0 = I.r - cs * 2 - g, y0 = I.y + 26; for (let i = 0; i < 4; i++) cards.push({ x: x0 + (i % 2) * (cs + g), y: y0 + 22 + floor(i / 2) * (cs + g), w: cs, h: cs }); ['take', 'other', 'closer'].forEach((id, i) => tools.push({ id, x: x0, y: I.b - (3 - i) * 44 - (2 - i) * 5, w: cs * 2 + g, h: 44 })); name = { x: x0, y: y0 - 4, w: cs * 2 + g - 58 }; tray = { right: cs * 2 + g + 14 }; head = { left: 168 }; }
  else { const g = u * 0.5, cs = u * 4.1, W = cs * 4 + g * 3, x0 = pane.w / 2 - W / 2, y = I.b - cs; for (let i = 0; i < 4; i++) cards.push({ x: x0 + i * (cs + g), y, w: cs, h: cs }); const th = u * 1.62; ['take', 'other', 'closer'].forEach((id, i) => tools.push({ id, x: x0 + W + u * 1.2, y: I.b - (3 - i) * th - (2 - i) * u * 0.28, w: u * 8.6, h: th })); name = { x: x0 - u * 1.2, y: y + cs * 0.45, w: x0 - u * 1.2 - I.x, right: true }; tray = { bottom: cs + u * 0.7 }; head = null; }
  return { cards, tools, name, tray, head };
}
const letterBox = (app) => { const { pane } = app, I = pane.inner, p = pane.place, last = app.match?.world.eve?.last; return p === 'phone-up' ? { x: I.x, y: I.b - pane.h * (last ? 0.52 : 0.46), w: I.w, h: pane.h * (last ? 0.52 : 0.46) } : p === 'phone-side' ? { x: I.x, y: I.y, w: pane.w * 0.47, h: I.h } : { x: I.x, y: I.y + I.h * (last ? 0.06 : 0.1), w: pane.size('body') * 19.5, h: I.h * (last ? 0.88 : 0.8) }; };
const foldBoxes = (app) => { const L = letterBox(app), u = app.pane.size('body'), last = app.match?.world.eve?.last, h = max(u * 1.9, app.pane.touch ? 46 : 0), w = last ? (L.w - u * 3) / 2 : min(L.w - u * 3, u * 10); return { fold: { x: L.x + u * 1.2, y: L.y + L.h - h - u * 1.1, w, h }, stay: last ? { x: L.x + u * 1.8 + w, y: L.y + L.h - h - u * 1.1, w, h } : null }; };
const inside = (b, x, y, m = 0) => b && x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m;
/** What of the trays is under a pointer: a card's number, a tool's name, or null. */
export function hits(app, x, y) {
  if (app.screen !== 'play' || app.demo) return null; const w = app.match?.world; if (!w) return null; if (w.eve) { const f = foldBoxes(app); return inside(f.stay, x, y, 4) ? 'stay' : inside(f.fold, x, y, 4) ? 'fold' : null; }
  const L = layOf(app); for (let i = 0; i < 4; i++) if (inside(L.cards[i], x, y, 4)) return i; for (const t of L.tools) if (inside(t, x, y, 2)) return t.id; return null;
}
export function takes(pane, app) {
  if (app.screen === 'title') return pane.place === 'phone-up' ? { banner: { top: pane.h * 0.36 }, menu: { bottom: pane.h * 0.2 } } : { banner: { left: pane.w * 0.42 } };
  if (app.demo) return {}; if (['settings', 'controls', 'book'].includes(app.screen)) return {}; if (app.screen === 'over' || app.screen === 'pause') return pane.place === 'phone-up' ? { card: { bottom: pane.h * 0.5 } } : { card: { left: pane.w * 0.4 } };
  const w = app.match?.world; if (!w) return {}; const L = layOf(app); if (w.eve && !w.eve.read && w.eve.t > 0.4) { const b = letterBox(app); return { letter: pane.place === 'phone-up' ? { bottom: b.h + 8 } : { left: b.w + 10 } }; } if (w.eve) return { head: L.head }; return { head: L.head, tray: L.tray };
}

// ---- in play ----
const pairs = {}; for (const k in MEET) for (const s of new Set(k.split('|'))) (pairs[s] ??= []).push(k);
const metOf = (w, s) => (pairs[s] ?? []).filter((k) => w.found[k]).length;
function hint(w, app) {
  const p = app.devices.seats[0].prompt('put'), touch = p.kind === 'touch'; if (w.placed === 0) return touch ? 'Tap the grass to put it down' : `${p.text} puts it down on the grass`; if (w.placed === 1) return 'Now something right beside it'; if (w.placed < 5 && !w.awake) return 'Side by side is warm, and warmth melts the snow'; if (!w.awake) return 'Something sleeps under the snow. Build up to it'; if (w.awake === 1 && w.placed - (w.since ?? 0) < 1) return touch ? 'Things go on roofs too. Rest a finger to pick one up' : 'Things can stand on roofs too'; return null;
}
function play(ui, pane, app, dt) {
  clock += dt; const w = app.match?.world, c = pane.ctx; if (!w) return; const u = pane.size('body'), I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side', S = app.show.stand;
  // what two things turned out to do together, over the spot where they do it
  if (!w.eve) { let row = 0; for (const n of S.names) { if (n.t < 0) continue; const g = app.show.glass(n.i, n.j, 2.1), k = min(1, n.t * 7), over = k < 1 ? 1 + 0.25 * sin(k * PI) : 1, out = min(1, max(0, (n.t - 1.95) / 0.35)), t = MEET[n.key].name, s = u * (up || side ? 0.94 : 1.05), tw = pane.measure(t, s) + s * 1.9, h = s * 1.75, x = min(I.r - tw / 2, max(I.x + tw / 2, g.x)), y = max(I.y + h, g.y - row * (h + 5) - out * 18); row++; c.save(); c.globalAlpha = 1 - out; c.translate(x, y); c.scale(k * over, k * over); label(app, -tw / 2, -h / 2, tw, h, { on: false, lift: 4 }); pane.text(t, 0, s * 0.03, { size: s, color: BRICK, align: 'center', base: 'middle' }); c.restore(); } }
  if (app.demo) return; if (w.eve) { letter(pane, app, w, u); if (app.touching) corner(pane, app); return; }
  const L = layOf(app), k = held(w), box = w.over;
  // the basket
  L.cards.forEach((b, i) => {
    const on = !w.pocket && w.sel === i, hot = box === i, kind = w.hand[i], lift = on ? b.h * 0.1 : hot ? 3 : 0, s = b.w / 13; lay(app, cloth(app, on ? 'on' : 'card', b.w, b.h, s, (q, r, C, R) => { const e = min(q, C - 1 - q, r, R - 1 - r); return on ? (e === 0 ? BRICK : e === 1 ? ((q + r) % 2 ? CREAM : BRICK) : '#f8ecd4') : e === 0 ? OAT : PALE; }, 0.16), b.x, b.y - lift, b.w, b.h, on ? 6 : 3);
    pic(app, kind, b.x + b.w * 0.1, b.y - lift + b.h * 0.08, b.w * 0.8); if (w.kinds.length > 4 && !metOf(w, kind)) { const z = max(13, pane.size('small') * 0.92), nw = pane.measure('new', z) + z * 0.8; c.fillStyle = BRICK; c.beginPath(); c.roundRect(b.x + b.w - nw + 5, b.y - lift - z * 0.45, nw, z * 1.35, z * 0.6); c.fill(); pane.text('new', b.x + b.w - nw / 2 + 5, b.y - lift + z * 0.24, { size: z, min: 1, color: CREAM, align: 'center', base: 'middle' }); }
  });
  const tw = metOf(w, k), all = (pairs[k] ?? []).length, title = w.pocket ? `${KINDS[k].say}, picked up` : KINDS[k].say, sub = `${tw} of ${all} meetings`, N = L.name;
  if (N.right) { const lw = min(N.w, max(pane.measure(title, u * 1.2), pane.measure(sub, pane.size('small'))) + u * 1.6); label(app, N.x - lw, N.y - u * 1.5, lw, u * 3.3); pane.text(title, N.x - lw / 2, N.y, { size: u * 1.2, color: INK, align: 'center', max: lw - u }); pane.text(sub, N.x - lw / 2, N.y + u * 1.2, { size: 'small', color: SOFT, align: 'center', max: lw - u }); }
  else if (up) { pane.text(title, N.x + 2, N.y + 14, { size: 18, color: INK, max: N.w * 0.6, edge: { color: CREAM, width: 5 } }); pane.text(sub, N.x + N.w - 2, N.y + 14, { size: 'small', color: INK, align: 'right', edge: { color: CREAM, width: 4 } }); } else pane.text(title, N.x, N.y + 6, { size: 17, color: INK, max: N.w, lines: 1, edge: { color: CREAM, width: 4 } });
  const says = { take: 'Take back', other: up ? 'Others' : 'Four others', closer: w.close ? 'Whole hill' : 'Closer' }; for (const t of L.tools) { label(app, t.x, t.y, t.w, t.h, { on: box === t.id }); const s = min(u * 0.92, t.h * 0.5), sw = app.touching ? 0 : sign(app, t.id, t.x + s * 0.9, t.y + t.h / 2, s * 0.95); pane.text(says[t.id], app.touching ? t.x + t.w / 2 : t.x + s * 1.5 + sw, t.y + t.h / 2 + 1, { size: s, color: box === t.id ? CREAM : INK, base: 'middle', align: app.touching ? 'center' : 'left', max: t.w - s * 1.6 - sw - (app.touching ? 0 : s * 0.6) }); }
  // who wishes for what; what has woken
  const say = hint(w, app), wish = w.wish && MEET[w.wish.key], X = I.x, Y = I.y;
  if (up || side) {
    if (say) { const W = up ? I.w - 60 : 152; label(app, X, Y, W, up ? 56 : 108, { on: true }); pane.text(say, X + 14, Y + (up ? 23 : 28), { size: 16, color: CREAM, max: W - 26, lines: up ? 2 : 4 }); }
    else if (wish) { const W = up ? min(250, I.w - 60) : 152, h = up ? 56 : 96; label(app, X, Y, W, h); pane.text(up ? `${NAMES[w.wish.who]} wishes for` : `${NAMES[w.wish.who]} wishes`, X + 13, Y + (up ? h / 2 : 20), { size: 15, color: INK, base: 'middle', max: up ? W - 118 : W - 24 }); const s = 46, sx = up ? X + W - s * 2 - 14 : X + 22, sy = up ? Y + 5 : Y + 38; pair(app, wish, sx, sy, s); }
    if (up) badges(app, w, X, Y + 64, 25, 8); else badges(app, w, X, I.b - 74, 34, 4);
  } else {
    const W = u * 11.4; if (say && w.placed < 5) { const h = u * 13.4; page(app, X, Y, W, h); pane.text(HELLO[0], X + u, Y + u * 2, { size: u, color: INK, max: W - u * 2 }); pane.text(HELLO[1], X + u, Y + u * 3.5, { size: u * 0.86, color: INK, max: W - u * 2, lines: 7, gap: 1.35 }); pane.text(SIGN, X + u, Y + h - u * 1.5, { size: u * 0.95, color: BRICK, max: W - u * 4 }); pic(app, 'man', X + W - u * 3.7, Y + h - u * 3.9, u * 3.4); }
    if (say) { const s = u * 0.95, y = w.placed < 5 ? Y + u * 14.3 : Y; const T = pane.rows(say, s, '', W - u * 1.6), h = T.length * s * 1.3 + u * 0.9; label(app, X, y, W, h, { color: BRICK, on: true }); T.forEach((r, i) => pane.text(r, X + u * 0.8, y + u * 1.25 + i * s * 1.3, { size: s, color: CREAM, max: W - u })); }
    else if (wish) { const h = u * 6.1; label(app, X, Y, W, h, { lift: 3 }); pane.text(`${NAMES[w.wish.who]} wishes for`, X + W / 2, Y + u * 1.35, { size: u * 0.95, color: INK, align: 'center', max: W - u }); pair(app, wish, X + W / 2 - u * 4.4, Y + u * 1.9, u * 3.8); }
    const B = u * 2.3; badges(app, w, I.r - B * 4 - 6, Y, B, 4); label(app, I.r - B * 4 - 6, Y + B * 2 + u * 0.4, B * 4, u * 1.7); pane.text(`${Object.keys(w.found).length} of ${TOTAL} meetings`, I.r - B * 2 - 6, Y + B * 2 + u * 1.28, { size: 'small', color: INK, align: 'center', base: 'middle', max: B * 4 - u });
  }
  if (app.touching) corner(pane, app);
}
const held = (w) => w.pocket ?? w.hand[w.sel];
/** Two things and a stitch between them. */
function pair(app, m, x, y, s) { const c = app.pane.ctx, up = m.a === 'up'; if (up) { pic(app, m.b, x + s * 0.72, y - s * 0.12, s * 0.62); pic(app, 'house', x + s * 0.68, y + s * 0.36, s * 0.66); app.pane.text('on a', x + s * 0.62, y + s * 0.64, { size: max(13, s * 0.24), min: 0.6, color: SOFT, align: 'right', max: s * 0.7 }); return; } pic(app, m.a, x, y, s); pic(app, m.b, x + s * 1.3, y, s); c.save(); c.strokeStyle = BRICK; c.lineWidth = max(2, s * 0.05); c.lineCap = 'round'; c.setLineDash([s * 0.08, s * 0.1]); c.lineDashOffset = -clock * 9; c.beginPath(); c.moveTo(x + s * 0.98, y + s * 0.62); c.quadraticCurveTo(x + s * 1.15, y + s * 0.4, x + s * 1.33, y + s * 0.62); c.stroke(); c.restore(); }
function badges(app, w, x, y, s, per) { const c = app.pane.ctx; Object.keys(MARKS).forEach((id, i) => { const on = w.marks.find((m) => m.id === id).awake, X = x + (i % per) * s, Y = y + floor(i / per) * s, r = s * 0.44; c.fillStyle = on ? CREAM : 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(X + s / 2, Y + s / 2, r, 0, 7); c.fill(); c.strokeStyle = on ? BRICK : 'rgba(120,135,150,.6)'; c.lineWidth = max(1.2, s * 0.045); c.setLineDash([s * 0.1, s * 0.08]); c.beginPath(); c.arc(X + s / 2, Y + s / 2, r * 0.9, 0, 7); c.stroke(); c.setLineDash([]); if (on) pic(app, id, X + s * 0.17, Y + s * 0.15, s * 0.68); else { c.fillStyle = 'rgba(110,128,146,.75)'; for (let k = 0; k < 3; k++) { c.save(); c.translate(X + s / 2, Y + s / 2); c.rotate((k * PI) / 3); c.fillRect(-r * 0.45, -s * 0.022, r * 0.9, s * 0.044); c.restore(); } } }); }
function corner(pane, app) { const p = app.devices.touch.layout.pause, c = pane.ctx; if (!p) return; label(app, p.x - 19, p.y - 19, 38, 38); c.fillStyle = INK; c.fillRect(p.x - 7, p.y - 8, 5, 16); c.fillRect(p.x + 2, p.y - 8, 5, 16); }

function letter(pane, app, w, u) {
  const e = w.eve, k = e.read ? 1 - min(1, (e.t - e.read) / 0.35) : min(1, max(0, (e.t - 0.9) / 0.5)); if (k <= 0) return; const c = pane.ctx, B = letterBox(app), up = pane.place === 'phone-up', small = pane.place !== 'far', off = (1 - k) ** 2, s = small ? 16.5 : u; c.save(); if (up) c.translate(0, off * B.h * 1.1); else c.translate(-off * (B.w + B.x) * 1.1, 0);
  page(app, B.x, B.y, B.w, B.h, small ? 6 : 8); const P = s * 1.5, X = B.x + P, W = B.w - P * 2, body = e.last ? BYE.slice(1) : [WOKE[e.mark], SENT[min(8, e.k)]], f = foldBoxes(app); let y = B.y + P + s * 0.9; pane.text(BYE[0], X, y, { size: s * 1.05, color: INK }); y += s * 1.9;
  for (const t of body) { if (!t) continue; const r = pane.text(t, X, y, { size: s * 0.98, color: INK, max: W, lines: 8, gap: 1.38 }); y += r.lines.length * r.size * 1.38 + s * 0.55; }
  pane.text(SIGN, X, y + s * 0.6, { size: s * 1.25, color: BRICK, max: W * 0.66 }); const room = f.fold.y - y - s * 0.4, ms = min(e.last || small ? s * 5.4 : s * 7.5, max(s * 3.4, room + s * 1.2)); 
  if (e.gifts.length) { const gs = min(s * 5, max(0, room - s * 1.6)); if (gs > s * 2.2) e.gifts.forEach((g, i) => { const gx = X + i * (gs + s * 0.7), gy = f.fold.y - gs - s * 0.7, t = min(1, max(0, (e.t - 1.7 - i * 0.25) * 3)); if (t <= 0) return; const z = t < 1 ? 1 + 0.3 * sin(t * PI) : 1; c.save(); c.translate(gx + gs / 2, gy + gs / 2); c.scale(z * t, z * t); lay(app, cloth(app, 'gift', gs, gs, gs / 13, (q, r, C, R) => { const d = min(q, C - 1 - q, r, R - 1 - r); return d === 0 ? MUST : '#f8ecd4'; }, 0.16), -gs / 2, -gs / 2, gs, gs, 3); pic(app, g, -gs * 0.4, -gs * 0.42, gs * 0.8); c.restore(); }); }
  pic(app, 'man', B.x + B.w - ms - s * 0.4, (e.gifts.length && !small ? f.fold.y - ms - s * 0.2 : B.y + B.h - ms - s * 0.8), ms); 
  if (e.t > 1.6) { const on = w.over === 'fold' || !w.over, it = (b, words, name, lit) => { label(app, b.x, b.y, b.w, b.h, { on: lit }); const z = s * 0.98, sw = app.touching ? 0 : sign(app, name, b.x + z * 0.8, b.y + b.h / 2, z * 0.9); pane.text(words, app.touching ? b.x + b.w / 2 : b.x + z * 1.4 + sw, b.y + b.h / 2 + 1, { size: z, color: lit ? CREAM : INK, base: 'middle', align: app.touching ? 'center' : 'left', max: b.w - z * 1.6 - sw - (app.touching ? 0 : z * 0.5) }); }; it(f.fold, e.last ? 'Fold it' : e.gifts.length ? 'Unpack them' : 'Good morning', 'put', on); if (f.stay) it(f.stay, 'Build on', 'other', w.over === 'stay'); }
  c.restore();
}

// ---- the title: a jumper's front, hung out to be read ----
let chart = null;
function chartOf(app, words, size) {                       // the letters laid out on squared paper, by the typeface itself
  if (chart?.key === words + size) return chart; const c = app.env.document.createElement('canvas'), rows = words.map((t) => { c.width = 400; c.height = 80; const x = c.getContext('2d'); x.font = `${size}px ${app.pane.font}`; x.textBaseline = 'alphabetic'; const w = ceil(x.measureText(t).width) + 3; x.clearRect(0, 0, 400, 80); x.fillStyle = x.strokeStyle = '#000'; x.lineWidth = size * 0.05; x.fillText(t, 2, size * 1.05); x.strokeText(t, 2, size * 1.05); const d = x.getImageData(0, 0, 400, 80).data; return { w, at: (q, r) => q >= 0 && r >= 0 && q < 400 && r < 80 && d[(q + r * 400) * 4 + 3] > 120 }; });
  return (chart = { key: words + size, rows });
}
function banner(app, x, y, w, s) {
  const size = 26, T = chartOf(app, ['Yours,', 'Coldly'], size), cols = round(w / s), line = 25, rows = 9 + line * 2 + 13, h = rows * s * 0.84, c = app.pane.ctx, off = T.rows.map((r) => floor((cols - r.w) / 2)); off[0] = max(4, off[0] - 4); off[1] = min(cols - T.rows[1].w - 4, off[1] + 3);
  const img = cloth(app, 'banner', w, h, s, (q, r, C, R) => {
    const b = r < 7 ? r : r >= R - 7 ? R - 1 - r : -1; if (b >= 0) { if (b === 0 || b === 6) return b ? BRICK : CREAM; const m = MOTIFS[6][b] ?? '', on = m[(q + 4) % 8] === 'X'; return on ? BRICK : b === 3 || b === 2 || b === 4 || b === 5 || b === 1 ? CREAM : CREAM; }
    for (let i = 0; i < 2; i++) if (T.rows[i].at(q - off[i], r - 6 - i * line)) return i ? BRICK : TEAL; const e = min(q, C - 1 - q); if (e === 1) return r % 2 ? MUST : CREAM; return (q * 7 + r * 5) % 37 === 0 && r % 2 ? '#e9dcc6' : CREAM;
  }, 0.3), sway = sin(clock * 0.9) * 0.006;
  c.save(); c.translate(x + w / 2, 0); c.rotate(sway); c.translate(-x - w / 2, 0); c.strokeStyle = BRICK; c.lineWidth = 3; for (const u of [0.12, 0.88]) { c.beginPath(); c.moveTo(x + w * u, -10); c.lineTo(x + w * u, y + 6); c.stroke(); }
  c.lineCap = 'round'; c.lineWidth = max(1.5, s * 0.3); for (let i = 0; i < cols; i += 2) { c.strokeStyle = [CREAM, CREAM, '#e8dac2'][i % 3]; const fx = x + (i + 0.8) * s; c.beginPath(); c.moveTo(fx, y + h - 3); c.quadraticCurveTo(fx + sin(clock * 1.3 + i) * 1.5, y + h + s * 1.6, fx + sin(clock * 1.1 + i * 0.7) * 3, y + h + s * 3.2); c.stroke(); } lay(app, img, x, y, w, h, 9); c.restore(); return h;
}
function rowsOf(ui, app, rows, x, y, w, tall, gap, s) { const { pane } = app; rows.forEach((r, i) => { const it = ui.item(r.id, x, y + i * (tall + gap), w, tall), on = it.focus, push = on ? s * 0.4 : 0; label(app, x + push, y + i * (tall + gap), w, tall, { on, lift: it.press ? 1 : on ? 5 : 2 }); pane.text(r.say, x + push + s * 1.1, y + i * (tall + gap) + tall / 2 + 1, { size: s, color: on ? CREAM : INK, base: 'middle', max: w - s * 1.9 }); if (it.pick) r.do(); }); return y + rows.length * (tall + gap); }
function title(ui, pane, app, dt) {
  clock += dt; const I = pane.inner, u = pane.size('body'), K = app.kept, p = pane.place; ui.begin('title', { first: K ? 'goon' : 'play' });
  const rows = []; if (K) rows.push({ id: 'goon', say: `Back to the hill, ${K.awake} of 8 awake`, do: () => app.goOn({ paused: false }) }); rows.push({ id: 'play', say: K ? 'A new hill' : 'Start building', do: () => app.play() }); rows.push({ id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) });
  if (p === 'phone-up') { const w = I.w * 0.96, s = w / 78; banner(app, pane.w / 2 - w / 2, I.y + 4, w, s); const tall = 50, two = rows.slice(0, -2), y = I.b - 54 - two.length * 60; rowsOf(ui, app, two, I.x, y, I.w, tall, 10, 19); const half = (I.w - 10) / 2; rowsOf(ui, app, [rows.at(-2)], I.x, I.b - 50, half, tall, 0, 17); rowsOf(ui, app, [rows.at(-1)], I.x + half + 10, I.b - 50, half, tall, 0, 17); }
  else if (p === 'phone-side') { const w = pane.w * 0.31, h = banner(app, I.x, 8, w, w / 78), two = rows.slice(0, -2), y = h + 22, half = (w - 8) / 2; const e = rowsOf(ui, app, two, I.x, y, w, 44, 6, 16); rowsOf(ui, app, [rows.at(-2)], I.x, e, half, 44, 0, 15); rowsOf(ui, app, [rows.at(-1)], I.x + half + 8, e, half, 44, 0, 15); }
  else { const w = pane.w * 0.37, x = I.x, tall = u * 2.1, gap = u * 0.45; banner(app, x, I.y * 0.8, w, w / 78); rowsOf(ui, app, rows, x, I.b - rows.length * (tall + gap), u * 15, tall, gap, u * 1.1); }
  if (app.wantsKey) pane.text('Tap any key once for sound', I.r, I.b, { size: 'small', color: INK, align: 'right', edge: { color: CREAM, width: u * 0.24 } });
}

// ---- the rest of the screens ----
const sheetFor = (pane, wide = 1) => { const I = pane.inner; return pane.place === 'phone-up' ? { x: I.x, y: I.b - pane.h * 0.5, w: I.w, h: pane.h * 0.5 } : { x: I.x, y: I.y, w: pane.w * 0.37 * wide, h: I.h }; };
function pause(ui, pane, app, dt) {
  clock += dt; ui.begin('pause', { first: 'on' }); const B = sheetFor(pane), u = pane.size('body'), small = pane.place !== 'far', s = small ? 17 : u * 1.1, tall = small ? (pane.place === 'phone-side' ? 44 : 48) : u * 2.1, gap = small ? 7 : u * 0.45, w = app.match?.world; page(app, B.x, B.y, B.w, B.h, small ? 6 : 8);
  let y = B.y + s * 2.7; pane.text('The kettle is on', B.x + s * 1.5, y, { size: s * 1.5, color: BRICK, max: B.w - s * 3 }); y += s * 1.6; if (w && pane.place !== 'phone-side') { pane.text(app.notice ?? `${w.awake} of 8 awake, ${Object.keys(w.found).length} of ${TOTAL} meetings.`, B.x + s * 1.5, y, { size: s * 0.88, color: INK, max: B.w - s * 3, lines: 2 }); y += s * 1.2; }
  rowsOf(ui, app, [{ id: 'on', say: 'Back to the hill', do: () => app.resume() }, { id: 'book', say: 'What goes with what', do: () => app.go('book', { from: 'pause' }) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, { id: 'quit', say: 'Leave it for now', do: () => app.quit() }], B.x + s * 1.4, y, B.w - s * 3.2, tall, gap, s); if (ui.back) app.resume();
}
/** A sheet over the whole picture, with a heading and rows that scroll. */
function sheet(ui, pane, app, id, head, rows, draw, tall) {
  const I = pane.inner, u = pane.size('body'), small = pane.place !== 'far', w = min(I.w, u * 44), x = pane.w / 2 - w / 2, s = small ? 17 : u * 1.05, from = app.data?.from ?? 'title', back = () => app.go(from); ui.begin(id, { first: rows[0]?.id }); page(app, x, I.y, w, I.h, small ? 6 : 8); pane.text(head, x + s * 1.5, I.y + s * 2.5, { size: s * 1.45, color: BRICK, max: w - s * 9.6 });
  const bw = s * 6, it = ui.item('back', x + w - bw - s * 1.3, I.y + s * 1.05, bw, max(s * 2, small ? 44 : 0)); label(app, x + w - bw - s * 1.3, I.y + s * 1.05, bw, max(s * 2, small ? 44 : 0), { on: it.focus }); pane.text('Back', x + w - bw / 2 - s * 1.3, I.y + s * 1.05 + max(s * 2, small ? 44 : 0) / 2, { size: s, color: it.focus ? CREAM : INK, align: 'center', base: 'middle' }); if (it.pick || ui.back) back();
  const top = I.y + s * 4, R = { x: x + s * 1.3, y: top, w: w - s * 2.6, h: I.h - s * 5 }, L = ui.list(rows, { ...R, tall, gap: small ? 6 : u * 0.35 }, draw); if (L.count > L.to - L.from) { const c = pane.ctx, H = R.h * ((L.to - L.from) / L.count); c.fillStyle = OAT; c.fillRect(x + w - s * 0.95, top + (R.h - H) * (L.from / max(1, L.count - (L.to - L.from))), 4, H); }
}
function settings(ui, pane, app, dt) {
  clock += dt; const small = pane.place !== 'far', u = pane.size('body'), s = small ? 16 : u; sheet(ui, pane, app, 'settings', 'Settings', app.settingRows().map((r) => ({ ...r, do: (v) => app.set(r.id, v) })), (r, it, b) => {
    label(app, b.x, b.y, b.w, b.h, { on: it.focus }); const c = pane.ctx, ink = it.focus ? CREAM : INK; pane.text(r.say, b.x + s, b.y + b.h / 2 + 1, { size: s, color: ink, base: 'middle', max: b.w * 0.48 }); const x = b.x + b.w * 0.56, w = b.w * 0.4; if (r.options) pane.text(`‹  ${r.options.find((o) => (o.value ?? o) === r.value)?.say ?? r.value}  ›`, x + w / 2, b.y + b.h / 2 + 1, { size: s, color: ink, align: 'center', base: 'middle', max: w }); else { const k = (r.value - r.min) / (r.max - r.min), n = 14; for (let i = 0; i < n; i++) { c.fillStyle = (i + 0.5) / n <= k ? (it.focus ? MUST : BRICK) : it.focus ? 'rgba(255,255,255,.3)' : OAT; c.beginPath(); c.ellipse(x + (i + 0.5) * (w / n), b.y + b.h / 2, w / n * 0.34, b.h * 0.2, 0, 0, 7); c.fill(); } }
  }, small ? 46 : u * 2);
}
function controls(ui, pane, app, dt) {
  clock += dt; const small = pane.place !== 'far', u = pane.size('body'), s = small ? 15 : u * 0.95, touch = app.touching, rows = app.controlRows().map((r) => ({ ...r, id: r.name, do: null })); sheet(ui, pane, app, 'controls', 'Controls', rows, (r, it, b) => {
    const wait = app.waiting === r.name; label(app, b.x, b.y, b.w, b.h, { on: it.focus }); const ink = it.focus ? CREAM : INK, tight = pane.place === 'phone-up'; pane.text(r.say, b.x + s, b.y + b.h / 2 + 1, { size: s, color: ink, base: 'middle', max: b.w * (tight ? 0.36 : 0.34) }); if (wait) pane.text('Press the new button', b.x + b.w * 0.4, b.y + b.h / 2 + 1, { size: s, color: ink, base: 'middle', max: b.w * 0.55 });
    else if (touch) pane.text(r.touch ?? { point: 'your finger', put: 'let go over the spot' }[r.name] ?? 'a tap', b.x + b.w * 0.4, b.y + b.h / 2 + 1, { size: s, color: ink, base: 'middle', max: b.w * 0.57, lines: 1 }); else { pane.text(r.keys.join('  '), b.x + b.w * 0.36, b.y + b.h / 2 + 1, { size: s, color: ink, base: 'middle', max: b.w * 0.36 }); pane.text(r.pad.join('  '), b.x + b.w * 0.75, b.y + b.h / 2 + 1, { size: s, color: ink, base: 'middle', max: b.w * 0.22 }); } if (it.pick && r.canChange && !touch) app.rebind(r.name);
  }, small ? 46 : u * 2);
}
/** Everything that has met, thing by thing: the ones still to find are bare squares. */
function book(ui, pane, app, dt) {
  clock += dt; const w = app.match?.world, small = pane.place !== 'far', u = pane.size('body'), s = small ? 14 : u * 0.9, know = w ? [...w.kinds, ...w.marks.filter((m) => m.awake).map((m) => m.id), 'up'] : []; sheet(ui, pane, app, 'book', 'What goes with what', know.map((id) => ({ id })), (r, it, b) => {
    const c = pane.ctx; label(app, b.x, b.y, b.w, b.h, { color: it.focus ? '#fff' : CREAM, lift: it.focus ? 5 : 1 }); const id = r.id, list = pairs[id], name = id === 'up' ? 'Up on a roof' : KINDS[id]?.say ?? MARKS[id].say.replace(/^the /, ''), q = b.h * 0.82; pic(app, id === 'up' ? 'house' : id, b.x + s * 0.9, b.y + b.h * 0.08, q); pane.text(name[0].toUpperCase() + name.slice(1), b.x + s * 1.4 + q, b.y + b.h * 0.42, { size: s, color: INK, max: small ? 88 : u * 6.4 }); pane.text(`${metOf(w, id)} of ${list.length}`, b.x + s * 1.4 + q, b.y + b.h * 0.8, { size: small ? 13 : 'small', color: SOFT });
    const x0 = b.x + s * 1.8 + q + (small ? 90 : u * 6.6), room = b.x + b.w - s - x0, two = small, per = two ? ceil(list.length / 2) : list.length, z = min(two ? b.h * 0.42 : b.h * 0.78, room / per); list.forEach((k, i) => { const X = x0 + (i % per) * z, Y = two ? b.y + b.h * 0.07 + floor(i / per) * b.h * 0.44 : b.y + (b.h - z) / 2, got = w.found[k], o = k.split('|').find((v) => v !== id) ?? id; c.fillStyle = got ? '#f3dfba' : '#eee6d8'; c.beginPath(); c.roundRect(X + 1, Y + 1, z - 2, z - 2, 3); c.fill(); if (got) pic(app, o === 'up' ? 'house' : o, X + 2, Y + 1, z - 4); });
  }, small ? 62 : u * 3.1);
}
function over(ui, pane, app, dt) {
  clock += dt; ui.begin('over', { first: 'again' }); const r = app.data ?? {}, B = sheetFor(pane), u = pane.size('body'), small = pane.place !== 'far', s = small ? 16.5 : u, best = app.best?.(); page(app, B.x, B.y, B.w, B.h, small ? 6 : 8); let y = B.y + s * 2.8; pane.text('The hill is warm', B.x + s * 1.5, y, { size: s * 1.7, color: BRICK, max: B.w - s * 3 }); y += s * 2.2;
  const say = `${r.placed ?? 0} things put down, and ${r.found ?? 0} of ${TOTAL} meetings.${best?.found > (r.found ?? 0) ? ` Your fullest hill had ${best.found}.` : ''} It took ${(r.seconds ?? 0) < 90 ? 'a minute' : `${round(r.seconds / 60)} minutes`}, or one winter.`; const t = pane.text(say, B.x + s * 1.5, y, { size: s, color: INK, max: B.w - s * 3, lines: 5, gap: 1.4 }); y += t.lines.length * t.size * 1.4 + s * 0.6;
  const tall = small ? 46 : u * 2.1, gap = small ? 7 : u * 0.45, yb = B.y + B.h - (tall + gap) * 2 - s * 1.2; if (yb - y > s * 5) pic(app, 'man', B.x + B.w / 2 - min(yb - y, s * 11) / 2, y, min(yb - y, s * 11)); rowsOf(ui, app, [{ id: 'again', say: 'Another hill', do: () => app.play() }, { id: 'title', say: 'To the title', do: () => app.quit() }], B.x + s * 1.4, yb, B.w - s * 3.2, tall, gap, s * 1.05);
}
function loading(ui, pane, app) { const c = pane.ctx, u = pane.size('body'), w = min(pane.w * 0.7, u * 22), s = max(8, w / 40), x = pane.w / 2 - w / 2, y = pane.h * 0.46, part = app.loading.part ?? 0; c.fillStyle = '#f3e8d8'; c.fillRect(0, 0, pane.w, pane.h); const n = round(part * 40); lay(app, cloth(app, `load${n}`, w, s * 0.84 * 7, s, (q, r) => (q <= n ? (r === 0 || r === 6 ? BRICK : MOTIFS[1][r]?.[q % 8] === 'X' ? CREAM : BRICK) : '#eadcc6'), 0.25), x, y, w, s * 0.84 * 7, 3); pane.text(app.loading.say, pane.w / 2, y - u * 1.2, { size: 'body', color: INK, align: 'center', max: pane.w * 0.8 }); }
export const screens = { title, play, pause, settings, controls, book, over, loading };
