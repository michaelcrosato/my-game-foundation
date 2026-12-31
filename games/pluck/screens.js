// Every screen: cream words on the night, and strings between brass nails.
import { strokeSymbol } from '../../base/input/glyphs.js';
import { LEVELS } from './levels.js';
import { windowRect, litOf } from './house.js';
import { disc, line, star } from './art.js';
import { Spider } from './hero.js';

const { sin, min, max, round, exp, hypot, PI } = Math;
const CREAM = '#fbeed2', DIM = '#b9c3e2', GOLD = '#ffc95e', INK = '#0e1630', LIME = '#e6ff8a';
let clock = 0, hit = [], sitter = new Spider();

// ---- what is kept ----
export const keepGhost = (app) => { app.rooms = app.store.load('rooms', 1) ?? {}; };
export const recordOf = (app, l) => (app.rooms ?? {})[LEVELS[l].id] ?? {};
const nextDark = (app) => { const i = litOf(app).indexOf(false); return i < 0 ? 0 : i; };
const openTo = (app) => { const i = litOf(app).indexOf(false); return i < 0 ? 9 : i; };
const marksOf = (app) => LEVELS.reduce((n, _, l) => { const r = recordOf(app, l); return n + !!r.lit + !!r.few + !!r.quick; }, 0);
function keep(app, r) {
  if (!r || r.counted || app.demo || !r.won) return; r.counted = true; const l = r.level, was = recordOf(app, l), now = { ...was, lit: true }; r.first = !was.lit; r.ends = r.first && LEVELS.every((_, i) => i === l || recordOf(app, i).lit);
  if (r.thrifty) now.few = true; if (r.quick) now.quick = true; r.news = { few: now.few && !was.few, quick: now.quick && !was.quick }; r.old = was.best ?? null;
  now.least = min(was.least ?? 99, r.strings); if (!was.best || r.time < was.best) { now.best = r.time; r.record = !!was.best; if (app.track?.length) now.path = [...app.track]; }
  app.rooms = { ...app.rooms, [LEVELS[l].id]: now }; app.store.save('rooms', 1, app.rooms);
}
const go = (app, level) => app.play({ options: { level } });

// ---- drawing ----
const words = (pane, t, x, y, o = {}) => pane.text(t, x, y, { color: CREAM, ...o });
const veil = (pane, a, color = INK) => { const c = pane.ctx; c.globalAlpha = a; c.fillStyle = color; c.fillRect(0, 0, pane.w, pane.h); c.globalAlpha = 1; };
/** A string between two nails. */
function wire(c, x, y, x2, y2, { thick = 2, hot = 0, col = GOLD, nails = true } = {}) {
  c.beginPath(); const n = 20; for (let i = 0; i <= n; i++) { const k = i / n, d = sin(k * PI) * sin(clock * 60) * hot; c.lineTo(x + (x2 - x) * k, y + (y2 - y) * k + d); } c.lineCap = 'round'; c.lineWidth = thick * 4; c.strokeStyle = 'rgba(255,201,94,.16)'; c.stroke(); c.lineWidth = thick; c.strokeStyle = col; c.stroke();
  if (nails) for (const [a, b] of [[x, y], [x2, y2]]) { disc(c, a, b, thick * 1.9, '#8a5a2a'); disc(c, a - thick * 0.4, b - thick * 0.5, thick * 0.9, '#ffe2a0'); }
}
const LETTERS = { P: [[[0, 1], [0, 0]], [[0, 0], [0.42, 0.02], [0.6, 0.26], [0.42, 0.5], [0, 0.54]]], L: [[[0, 0], [0, 1], [0.48, 1]]], U: [[[0, 0], [0, 0.7], [0.18, 1], [0.44, 1], [0.62, 0.7], [0.62, 0]]], C: [[[0.62, 0.17], [0.42, 0], [0.2, 0], [0, 0.28], [0, 0.72], [0.2, 1], [0.42, 1], [0.62, 0.83]]], K: [[[0, 0], [0, 1]], [[0.6, 0], [0, 0.56]], [[0.18, 0.4], [0.62, 1]]] }, WIDE = { P: 0.76, L: 0.66, U: 0.86, C: 0.82, K: 0.62 };
export const nameWide = 0.76 + 0.66 + 0.86 + 0.82 + 0.62;
/** The name: string wound round brass nails. */
function name(pane, x, y, s) {
  const c = pane.ctx; let X = x, li = 0; for (const ch of 'PLUCK') {
    const hot = hit[li] = (hit[li] ?? 0) * 0.93; if (hot < 0.02 && sin(clock * 0.9 + li * 1.7) > 0.999) hit[li] = 0.5;
    for (const st of LETTERS[ch]) for (let i = 1; i < st.length; i++) { const [ax, ay] = st[i - 1], [bx, by] = st[i], dx = (bx - ax), dy = (by - ay), d = hypot(dx, dy), nx = -dy / d, ny = dx / d; for (let q = -2; q <= 2; q++) { const o1 = q * 0.022, o2 = -q * 0.022 + (q % 2) * 0.01, v = sin(clock * (58 + q * 7) + q) * hot * 0.05; c.beginPath(); c.moveTo(X + (ax + nx * o1) * s, y + (ay + ny * o1) * s); c.quadraticCurveTo(X + ((ax + bx) / 2 + nx * v) * s, y + ((ay + by) / 2 + ny * v) * s, X + (bx + nx * o2) * s, y + (by + ny * o2) * s); c.lineCap = 'round'; if (q === 0) { c.lineWidth = s * 0.15; c.strokeStyle = 'rgba(255,196,90,.13)'; c.stroke(); } c.lineWidth = max(1.2, s * 0.016); c.strokeStyle = ['#ffe9b8', '#ffd27a', '#fff6e0', '#ffc95e', '#ffe9b8'][q + 2]; c.stroke(); } }
    for (const st of LETTERS[ch]) for (const [px, py] of st) { disc(c, X + px * s, y + py * s + s * 0.012, s * 0.043, 'rgba(8,12,30,.6)'); disc(c, X + px * s, y + py * s, s * 0.038, '#c98a3a'); disc(c, X + px * s - s * 0.01, y + py * s - s * 0.012, s * 0.016, '#fff3cf'); }
    X += WIDE[ch] * s; li++;
  }
  if (pane.log) pane.log.push({ words: 'Pluck', full: 'Pluck', x, y, w: nameWide * s, h: s, size: s, cut: false, straight: true, alpha: 1 });
}
function sign(pane, app, action, x, y, size, seat = app.devices.seats[0], text = null) {
  const c = pane.ctx, p = text ? { text, kind: '✕○□△'.includes(text) ? 'pad' : 'keys' } : seat?.prompt(action) ?? { text: '?', kind: 'keys' }, t = p.text; if (p.kind === 'touch') return 0; const shape = p.kind === 'pad' && t.length === 1, wide = shape || t.length === 1 ? size * 1.5 : pane.measure(t, size * 0.86, '') + size * 0.8;
  c.beginPath(); if (shape) c.arc(x + wide / 2, y, size * 0.75, 0, 7); else c.roundRect(x, y - size * 0.7, wide, size * 1.4, size * 0.3); c.fillStyle = '#26345f'; c.fill(); c.lineWidth = max(1.5, size * 0.08); c.strokeStyle = GOLD; c.stroke();
  if (shape && '✕○□△'.includes(t)) { c.lineWidth = size * 0.15; c.lineCap = 'round'; c.strokeStyle = CREAM; strokeSymbol(c, t, x + wide / 2, y, size); } else pane.text(t, x + wide / 2, y + size * 0.04, { size: size * 0.86, align: 'center', base: 'middle', color: CREAM }); return wide;
}
function fly(c, x, y, r, on) { if (on) { const g = c.createRadialGradient(x, y, 0, x, y, r * 2.6); g.addColorStop(0, 'rgba(226,255,120,.55)'); g.addColorStop(1, 'rgba(226,255,120,0)'); c.fillStyle = g; c.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2); } for (const s of [-1, 1]) { c.save(); c.translate(x, y - r * 0.4); c.rotate(s * 0.75); disc(c, 0, -r * 0.75, r * 0.3, on ? 'rgba(235,245,255,.85)' : 'rgba(185,195,226,.35)', r * 0.75); c.restore(); } disc(c, x, y - r * 0.3, r * 0.42, on ? '#5a3a24' : 'rgba(185,195,226,.4)'); disc(c, x, y + r * 0.4, r * 0.62, on ? LIME : 'rgba(185,195,226,.4)', r * 0.72); }
function lampMark(c, x, y, r, on) { c.beginPath(); c.moveTo(x - r * 0.35, y - r * 0.7); c.lineTo(x + r * 0.35, y - r * 0.7); c.lineTo(x + r * 0.95, y + r * 0.25); c.lineTo(x - r * 0.95, y + r * 0.25); c.closePath(); c.fillStyle = on ? GOLD : 'rgba(185,195,226,.4)'; c.fill(); disc(c, x, y + r * 0.42, r * 0.32, on ? '#fff6d0' : 'rgba(185,195,226,.3)'); }
/** A little reel of string: a room lit with few. */
function reel(c, x, y, r, on) { c.fillStyle = on ? '#e8a35c' : 'rgba(185,195,226,.4)'; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(x - r * 0.85, y + s * r * 0.72 - r * 0.2, r * 1.7, r * 0.4, r * 0.12); c.fill(); } c.beginPath(); c.roundRect(x - r * 0.58, y - r * 0.55, r * 1.16, r * 1.1, r * 0.1); c.fillStyle = on ? '#f6fbff' : 'rgba(185,195,226,.3)'; c.fill(); if (on) for (const k of [-0.3, 0, 0.3]) line(c, [[x - r * 0.52, y + k * r + r * 0.08], [x + r * 0.52, y + k * r - r * 0.08]], r * 0.09, '#8fb4e8'); }
const mark = (c, kind, x, y, r, on) => (kind === 'lit' ? lampMark(c, x, y, r, on) : kind === 'few' ? reel(c, x, y, r, on) : star(c, x, y, r, on ? GOLD : 'rgba(185,195,226,.4)'));
/** Menu rows as words over a string; the one you're on is struck. */
let was = null, struck = 0;
function menu(ui, pane, app, rows, x, y, w, { size = pane.size('body') * 1.25, align = 'left', gap = 0.36 } = {}) {
  const c = pane.ctx, tall = max(size * 1.75, pane.touch ? 48 : 0), pitch = tall + size * gap; struck *= 0.93;
  rows.forEach((r, i) => { const tw = min(w, pane.measure(r.say, size, '') + size * 0.8), X = align === 'center' ? x - tw / 2 : x, it = ui.item(r.id, X, y + i * pitch, tw, tall), base = y + i * pitch + tall * 0.6; if (it.focus && was !== ui.screen + r.id) { was = ui.screen + r.id; struck = 1; app.sound.play('menu', { note: 9 - i }); } words(pane, r.say, X + size * 0.4, base, { size, max: w - size * 0.8, color: it.focus ? '#ffffff' : DIM }); if (it.focus) wire(c, X + 2, base + size * 0.42, X + tw - 2, base + size * 0.42, { thick: max(1.6, size * 0.075), hot: struck * size * 0.3 }); if (it.pick) r.do(); });
  return y + rows.length * pitch;
}
const time = (s) => (s === undefined || s === null ? '' : `${s.toFixed(1)} s`);
function sit(pane, x, y, k, look, dt, face = 1, hang = false) { const at = { x: 0, y: 0, vx: 0, vy: 0, face, a: 0, stands: !hang, cling: 0, look, happy: false }; if (hang) line(pane.ctx, [[x, y - k * 0.3], [x, hang]], max(1.2, k * 0.03), 'rgba(235,242,255,.85)'); sitter.step(min(dt, 0.05), at, () => 0); const c = pane.ctx; c.save(); c.translate(x, y); c.scale(k, k); sitter.draw(c, at, { light: 0.95 }); c.restore(); }

export const screens = {
  loading(ui, pane, app, dt) { clock += dt || 0; const c = pane.ctx, s = min(pane.w / 5.4, pane.h / 3.4); c.fillStyle = '#101b30'; c.fillRect(0, 0, pane.w, pane.h); name(pane, pane.w / 2 - (nameWide * s) / 2, pane.h * 0.42 - s / 2, s); wire(c, pane.w * 0.3, pane.h * 0.7, pane.w * 0.3 + pane.w * 0.4 * max(0.02, app.loading.part), pane.h * 0.7, { thick: 3 }); words(pane, app.loading.say, pane.w / 2, pane.h * 0.78, { align: 'center', color: DIM, max: pane.inner.w }); },
  cannot(ui, pane, app) { pane.ctx.fillStyle = '#101b30'; pane.ctx.fillRect(0, 0, pane.w, pane.h); words(pane, app.data?.why ?? 'It could not start.', pane.inner.x, pane.h * 0.4, { max: pane.inner.w, lines: 5 }); },
  title(ui, pane, app, dt) {
    clock += dt; app.sing?.(null, dt, true); const I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side', n = litOf(app).filter(Boolean).length, s = up ? min(I.w / (nameWide + 0.1), pane.h * 0.13) : side ? pane.h * 0.26 : min(pane.h * 0.24, pane.w * 0.42 / nameWide), nx = up ? (pane.w - nameWide * s) / 2 : I.x + s * 0.08, ny = I.y + s * (up ? 0.25 : 0.12);
    name(pane, nx, ny, s); ui.begin('title', { first: 'play' }); const next = nextDark(app);
    const rows = [{ id: 'play', say: n === 0 ? 'Start' : n === 10 ? 'Play' : `Go on: ${LEVELS[next].name}`, do: () => (n === 10 ? app.go('rooms') : go(app, next)) }, ...(n ? [{ id: 'rooms', say: 'Rooms', do: () => app.go('rooms') }] : []), { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) }];
    const size = side ? min(pane.size('body') * 1.15, pane.h * 0.055) : pane.size('body') * (up ? 1.2 : 1.35), pitch = max(size * 1.75, pane.touch ? 48 : 0) + size * 0.36, by = up ? I.b - pitch * rows.length : side ? I.b - pitch * rows.length : ny + s * 1.42 + pane.size('body') * 3.6, say = n === 0 ? 'Nan is out in the boat, and every lamp in the house is dark. Catch fireflies on your strings, light ten windows, and bring her home.' : n === 10 ? `Every window is lit, and Nan is home. ${marksOf(app)} of 30 marks.` : `${n} of 10 windows lit. ${marksOf(app)} of 30 marks.`;
    words(pane, say, up ? pane.w / 2 : I.x, ny + s * (side ? 1.24 : 1.3) + pane.size('body') * 0.6, { size: side ? 'small' : 'body', color: CREAM, max: up ? I.w : pane.w * (side ? 0.42 : 0.4), lines: up ? 4 : 3, align: up ? 'center' : 'left' });
    if (side) { menu(ui, pane, app, rows.slice(0, 2), I.x, I.b - pitch * 2, pane.w * 0.3, { size }); menu(ui, pane, app, rows.slice(2), I.x + pane.w * 0.27, I.b - pitch * (rows.length - 2), pane.w * 0.2, { size }); } else menu(ui, pane, app, rows, up ? pane.w / 2 : I.x, by, up ? I.w : pane.w * 0.4, { size, align: up ? 'center' : 'left' });
    sit(pane, nx + s * 1.09, ny + s * 0.965, s * 0.4, { x: sin(clock * 0.4) * 3 + 2, y: 1.6 }, dt);
    if (app.wantsKey) words(pane, pane.touch ? 'Tap once for sound' : 'Press any key once for sound', up ? pane.w / 2 : I.r, up ? ny + s * 1.24 : I.b, { size: 'small', align: up ? 'center' : 'right', color: DIM });
  },
  rooms(ui, pane, app, dt) {
    clock += dt; app.sing?.(null, dt, true); const I = pane.inner, c = pane.ctx, up = pane.place === 'phone-up', side = pane.place === 'phone-side', B = pane.size('body'), top = openTo(app); ui.begin('rooms', { first: `w${nextDark(app)}` }); let shown = app.roomShown ?? top;
    LEVELS.forEach((L, i) => { const r = windowRect(pane, i), off = i > top, grow = pane.touch ? max(0, (44 - min(r.w, r.h)) / 2) : 4, it = ui.item(`w${i}`, r.x - grow, r.y - grow, r.w + grow * 2, r.h + grow * 2, { off }); if (it.focus) { if (shown !== i || app.roomShown === undefined) app.sound.play('menu', { note: i }); shown = i; const e = 5 + sin(clock * 5) * 1.5; c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.beginPath(); c.roundRect(r.x - e, r.y - e, r.w + e * 2, r.h + e * 2, WIN_R(i, r)); c.stroke(); } if (it.pick) go(app, i); }); app.roomShown = shown;
    const L = LEVELS[shown], r = recordOf(app, shown), x = I.x, y = up ? I.y + 6 : I.y + (side ? 0 : pane.h * 0.08), big = pane.size('big') * (side ? 1 : 1.25); words(pane, L.name, x, y + big, { size: big, max: up ? I.w : pane.w * 0.42 }); const rows = [['lit', r.lit ? 'Lit' : 'Light the lamp'], ['few', `${L.few} strings or fewer${r.least ? `. Your fewest ${r.least}` : ''}`], ['quick', `${L.par} seconds or less${r.best ? `. Your best ${time(r.best)}` : ''}`]];
    rows.forEach(([kind, t], i) => { const Y = y + big * 1.9 + i * B * (side ? 1.7 : 2); mark(c, kind, x + B * 0.7, Y, B * 0.62, !!r[kind]); words(pane, t, x + B * 1.9, Y, { base: 'middle', color: r[kind] ? CREAM : DIM, max: (up ? I.w : pane.w * 0.42) - B * 2 }); });
    const h = max(B * 1.8, pane.touch ? 48 : 0); menu(ui, pane, app, [{ id: 'back', say: 'Back', do: () => app.go('title') }], x, I.b - h - 4, 200, { size: B * 1.15 }); if (ui.back) app.go('title');
  },
  play(ui, pane, app, dt) { clock += dt; if (app.match) hud(pane, app, app.match.world, dt); },
  pause(ui, pane, app, dt) {
    clock += dt; const I = pane.inner, side = pane.place === 'phone-side', big = pane.size('big'), w = app.match?.world, l = w?.level ?? 0; veil(pane, 0.72); words(pane, LEVELS[l].name, I.x, I.y + big * 1.1, { size: big * (side ? 1 : 1.3), max: I.w }); if (app.notice) words(pane, app.notice, I.x, I.y + big * 2, { size: 'small', max: I.w, lines: 2, color: GOLD }); ui.begin('pause', { first: 'on' });
    menu(ui, pane, app, [{ id: 'on', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'Start this room again', do: () => go(app, l) }, { id: 'rooms', say: 'Another room', do: () => { app.quit(); app.go('rooms'); } }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }], side ? pane.w * 0.45 : I.x, side ? I.y : I.y + big * (app.notice ? 3.2 : 2), I.w, { size: side ? pane.h * 0.055 : undefined }); if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app, dt) { clock += dt; page(ui, pane, app, 'Settings', [...app.settingRows().map((r) => ({ ...r, show: (v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${round(v * 100)}%`), do: (v) => { app.set(r.id, v); app.sound.play('menu', { note: 8 }); } })), { id: 'full', say: 'Full screen, on or off', do: () => app.fullscreen() }]); },
  controls(ui, pane, app, dt) { clock += dt; const pad = app.devices.seats[0].device?.startsWith('pad'); page(ui, pane, app, app.waiting ? 'Press the new button' : 'Controls', [...app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pane.touch ? (r.name === 'move' ? 'left thumb' : 'the button') : (pad ? r.pad : r.keys).join('  ')), do: () => r.canChange && !pane.touch && app.rebind(r.name) })), ...(pane.touch ? [] : [{ id: 'reset', say: 'Put them back', do: () => app.resetButtons() }])]); },
  over(ui, pane, app, dt) {
    clock += dt; const r = app.data ?? {}, I = pane.inner, c = pane.ctx, up = pane.place === 'phone-up', side = pane.place === 'phone-side', B = pane.size('body') * (side ? 0.95 : 1), big = pane.size('big'); r.house = true; keep(app, r); app.sing?.(null, dt, true); r.seen = (r.seen ?? 0) + dt; const l = r.level ?? 0, L = LEVELS[l], rec = recordOf(app, l), n = litOf(app).filter(Boolean).length, wide = up ? I.w : pane.w * 0.42;
    const ends = r.ends, y0 = I.y + (up ? 4 : side ? 0 : pane.h * 0.06); words(pane, ends ? 'Nan is home' : r.won ? `${L.name} is lit` : 'Not lit yet', I.x, y0 + big * 1.15, { size: big * (side ? 1.15 : 1.5), max: wide, color: r.won ? GOLD : CREAM });
    words(pane, ends ? 'Ten windows, and not one of them dark.' : n < 10 ? `${10 - n} ${n === 9 ? 'window' : 'windows'} still dark. The boat is nearer.` : `Every window is lit. ${marksOf(app)} of 30 marks.`, I.x, y0 + big * (side ? 1.9 : 2.25), { size: side ? 'small' : 'body', max: wide, lines: 2, color: DIM });
    const top = y0 + big * (side ? 2.5 : up ? 3.6 : 3.4), rows = [['few', `${r.strings ?? 0} strings${r.thrifty ? ', and that is few' : `. Few is ${L.few}`}`, !!r.thrifty], ['quick', `${time(r.time)}${r.quick ? ', quick!' : `. Quick is ${L.par} s`}`, !!r.quick]]; if (r.won) rows.forEach(([kind, t, on], i) => { const Y = top + i * B * (side ? 1.75 : 2.1), pop = r.news?.[kind] ? 1 + 0.5 * exp(-max(0, r.seen - 0.5 - i * 0.3) * 4) : 1; mark(c, kind, I.x + B * 0.75, Y, B * 0.68 * pop, on); words(pane, t, I.x + B * 2, Y, { size: B, base: 'middle', max: wide - B * 2, color: on ? CREAM : DIM }); });
    if (r.record) words(pane, `Your best yet, by ${time((r.old ?? 0) - r.time)}`, I.x + B * 2, top + B * (side ? 3.4 : 4), { size: 'small', color: GOLD, max: wide - B * 2 });
    ui.begin('over', { first: r.won ? 'next' : 'again' }); const nx = l + 1, list = [...(r.won ? [nx < 10 ? { id: 'next', say: `Next: ${LEVELS[nx].name}`, do: () => go(app, nx) } : { id: 'next', say: 'See all the rooms', do: () => { app.quit(); app.go('rooms'); } }] : []), { id: 'again', say: r.won && !rec.quick ? 'Again, quicker' : 'Once more', do: () => go(app, l) }, ...(nx < 10 || !r.won ? [{ id: 'rooms', say: 'Rooms', do: () => { app.quit(); app.go('rooms'); } }] : [])], size = side ? B * 1.1 : B * 1.25, pitch = max(size * 1.75, pane.touch ? 48 : 0) + size * 0.36;
    menu(ui, pane, app, list, up ? pane.w / 2 : I.x, side ? I.b - pitch * list.length : up ? I.b - pitch * list.length : max(top + B * 5.4, pane.h * 0.55), up ? I.w : wide, { size, align: up ? 'center' : 'left' });
  },
};
const WIN_R = (i, r) => ([3, 8].includes(i) ? r.w : [4, 5].includes(i) ? [r.w / 2, r.w / 2, 5, 5] : 7);
function page(ui, pane, app, title, rows) {
  const I = pane.inner, c = pane.ctx, big = pane.size('big'), B = pane.size('body'), from = app.data?.from ?? 'title', side = pane.place === 'phone-side'; veil(pane, 0.8); words(pane, title, I.x, I.y + big * (side ? 0.8 : 1.1), { size: big * (side ? 0.95 : 1.25), max: I.w }); ui.begin(title === 'Settings' ? 'settings' : 'controls'); struck *= 0.93;
  const top = I.y + big * (side ? 1.35 : 2), tall = max(B * 1.75, pane.touch ? 46 : 0), wide = min(I.w, B * 30), back = () => app.go(from, app.data?.back);
  ui.list([...rows, { id: 'back', say: 'Back', do: back }], { x: I.x, y: top, w: wide, h: I.b - top, tall, gap: B * 0.14 }, (r, it, at) => { const mid = at.y + at.h * 0.46; if (it.focus && was !== title + r.id) { was = title + r.id; struck = 1; } words(pane, r.say, at.x + B * 0.4, mid, { base: 'middle', max: at.w * (r.show ? 0.55 : 0.9), color: it.focus ? '#ffffff' : DIM }); if (it.focus) wire(c, at.x + 2, at.y + at.h - B * 0.16, at.x + at.w - 2, at.y + at.h - B * 0.16, { thick: max(1.5, B * 0.08), hot: struck * B * 0.25 }); if (r.show) { const t = r.show(it.value ?? r.value), list = t.split(/\s+/); if (list.some((q) => '✕○□△'.includes(q))) { let x = at.x + at.w - B * 0.4; for (const p of list.reverse()) { x -= '✕○□△'.includes(p) ? B * 1.3 : pane.measure(p, B * 0.75, '') + B * 0.7; sign(pane, app, '', x, mid, B * 0.85, null, p); x -= B * 0.25; } } else words(pane, t, at.x + at.w - B * 0.4, mid, { base: 'middle', align: 'right', max: at.w * 0.42, color: it.focus ? GOLD : DIM }); } });
  if (!app.waiting && (ui.back || ui.swiped === 'right')) back();
}

// ---- in play ----
const HINTS = [null, 'Water runs down a string, and puts a flame out', 'Hush. The cat hears every string', 'Land on a bubble', 'Wood holds you. Hold on to it, and jump away', 'A string tied to something that moves, moves', 'The train takes your strings along', 'Scissors cut what hangs in their way', 'Jump when the draught blows your way', 'The last lamp is the big one'];
let hint = { w: null, t: 0, key: null, k: 0 };
function hud(pane, app, w, dt) {
  const c = pane.ctx, I = pane.inner, B = pane.size('body'), S = pane.size('small'), up = pane.place === 'phone-up', side = pane.place === 'phone-side', L = LEVELS[w.level], seat = app.devices.seats[0], touch = pane.touch, demo = !!app.demo, r = recordOf(app, w.level); if (hint.w !== w) hint = { w, t: 0, key: null, k: 0 }; hint.t += dt;
  const y = side ? I.y + S * 0.35 : I.y + B * 0.45, size = side ? S : B; if (!w.done) {
    const at = words(pane, L.name, I.x, y, { size, base: 'middle', max: pane.w * 0.4 }); void at; const fr = size * 0.55, fx = I.x + pane.measure(L.name, size, '') + size * 1.5; w.flies.forEach((f, i) => fly(c, fx + i * fr * 2.7, y, fr, f.at !== null));
    if (!up || !touch) { const X = I.r - (touch ? 62 : 0); words(pane, time(w.clock), X, y, { size, base: 'middle', align: 'right', color: r.best && w.clock > r.best ? DIM : CREAM }); if (r.best && !touch) words(pane, `best ${time(r.best)}`, X - pane.measure('88.8 s', size, '') - size * 0.9, y, { size: S, base: 'middle', align: 'right', color: DIM }); } }
  // one lesson at a time, over the room, gone once it's done
  let say = null, act = null; const spun = w.spun, used = app.usedSpring; if (w.leaps && w.strings.some((s) => s.id === w.me.str) === false && w.me.vy < -15.5 && w.me.air) app.usedSpring = true;
  if (!demo && !w.done) {
    if (w.level === 0 && !r.lit) { if (!w.going) { say = touch ? 'Run with the left thumb' : 'Run'; act = 'move'; } else if (!w.leaps) { say = 'Jump. Hold it to go higher'; act = 'jump'; } else if (!spun) { say = 'Jump across the gap'; act = 'jump'; } else if (!used) { say = 'Every jump leaves a string. Jump on it, and it throws you'; act = 'jump'; } else if (!w.ready) say = 'Fireflies settle on strings. Catch all three'; else say = 'Now jump to the lamp cord'; }
    else if (w.shy > 0) say = 'The lamp is dry. Bring three fireflies first';
    else if (r.path && hint.t < 4.5) say = 'The pale one is your best run';
    else if (HINTS[w.level] && !r.path && hint.t < 6.5) say = HINTS[w.level]; }
  if (say !== hint.key) { hint.k -= dt * 7; if (hint.k <= 0) { hint.key = say; hint.act = act; hint.k = 0; } } else hint.k = min(1, hint.k + dt * 5);
  if (hint.key && hint.k > 0) { const z = side ? S * 1.05 : B * 1.08, ey = app.eye, hy = up ? (ey ? max(I.y + B * 3, ey.to(0, -1.1).y - z * 1.6) : I.y + B * 3) : y, sw = hint.act && !touch ? (seat.prompt(hint.act).text.length === 1 ? z * 1.5 : pane.measure(seat.prompt(hint.act).text, z * 0.86, '') + z * 0.8) + z * 0.5 : 0, tw = min(I.w - sw - z * 1.6, pane.measure(hint.key, z, '')), two = up && pane.measure(hint.key, z, '') > I.w - sw - z * 1.6, X = pane.w / 2 - (tw + sw) / 2; c.globalAlpha = min(1, hint.k); c.beginPath(); c.roundRect(X - z * 0.8, hy - z * 1.02, tw + sw + z * 1.6, z * (two ? 3.3 : 2.04), z * 0.5); c.fillStyle = 'rgba(12,19,42,.9)'; c.fill(); if (sw) sign(pane, app, hint.act, X, hy, z); words(pane, hint.key, X + sw, hy + z * 0.04, { size: z, base: 'middle', max: tw + 2, lines: two ? 2 : 1 }); c.globalAlpha = 1; }
  if (w.skip && !demo) app.lingered = 10;
  // which way the lamp is, when the screen shows only a part of the room
  const v = app.eye; if (v?.part && !w.done) { const p = v.to(L.lamp[0], L.lamp[1]), m = 26; if (p.x < 0 || p.x > pane.w) { const x = p.x < 0 ? m : pane.w - m, Y = max(pane.h * 0.2, min(pane.h * 0.7, p.y)), d = p.x < 0 ? -1 : 1; lampMark(c, x - d * 4, Y, 12, true); c.beginPath(); c.moveTo(x + d * 20, Y); c.lineTo(x + d * 10, Y - 8); c.lineTo(x + d * 10, Y + 8); c.closePath(); c.fillStyle = GOLD; c.fill(); } }
  if (demo) words(pane, touch ? 'Tap to start' : 'Press a button', pane.w / 2, I.b - B * 0.4, { align: 'center', size: B * 1.2 });
  if (touch && !demo) thumbs(pane, app);
}
function thumbs(pane, app) {
  const c = pane.ctx, L = app.devices.touch.layout; if (!L.pause) return;
  for (const s of L.sticks) { c.globalAlpha = s.held ? 0.85 : 0.45; c.lineWidth = 3; c.strokeStyle = GOLD; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.stroke(); disc(c, s.x + s.dx * s.r, s.y + s.dy * s.r, s.r * 0.36, CREAM); }
  for (const b of L.buttons) { if (b.lost) continue; c.globalAlpha = 0.95; disc(c, b.x, b.y, b.r, b.held ? '#e8692c' : '#26345f'); c.lineWidth = 3; c.strokeStyle = GOLD; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.stroke(); c.globalAlpha = 1; words(pane, b.say, b.x, b.y, { size: 16, align: 'center', base: 'middle', max: b.r * 1.7 }); }
  c.globalAlpha = 0.9; for (const d of [-7, 3]) { c.beginPath(); c.roundRect(L.pause.x + d, L.pause.y - 9, 5, 18, 2); c.fillStyle = CREAM; c.fill(); } c.globalAlpha = 1;
}
