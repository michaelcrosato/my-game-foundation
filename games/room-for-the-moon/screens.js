// Every word there is. The name is sewn, menus are ribbons, and in play there is one line of words in the dark of the roof.
import { strokeSymbol } from '../../base/input/glyphs.js';
import { GUESTS, WANTS, CLOTHS, NIGHTS, THINGS } from './stuff.js';
import { byId, clothById, isGuest, kindOf } from './rules.js';
import { play as music } from './sounds.js';
const { min, max, sin, ceil, round } = Math, CREAM = '#fdf1d8', INK = '#2b2140', GOLD = '#eab04a', RED = '#c8402f';
const words = (pane, t, x, y, o = {}) => { const px = typeof o.size === 'number' ? o.size : pane.size(o.size ?? 'body'); return pane.text(t, x, y, { color: CREAM, edge: o.plain ? null : { color: 'rgba(38,28,62,.85)', width: px * 0.2 }, ...o }); };
/** A ribbon with a cut end and a line of stitches: what you are on. */
function ribbon(c, x, y, w, h, color = GOLD) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w - h * 0.3, y + h / 2); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fillStyle = color; c.fill(); c.setLineDash([h * 0.13, h * 0.1]); c.lineWidth = max(1, h * 0.035); c.strokeStyle = 'rgba(255,250,235,.85)'; c.beginPath(); c.moveTo(x + h * 0.1, y + h * 0.12); c.lineTo(x + w - h * 0.2, y + h * 0.12); c.moveTo(x + h * 0.1, y + h * 0.88); c.lineTo(x + w - h * 0.2, y + h * 0.88); c.stroke(); c.setLineDash([]); }
function menu(ui, pane, rows, x, y, w, size) { const c = pane.ctx, tall = max(size * 1.75, pane.touch ? 46 : 0); rows.forEach((r, i) => { const wide = min(w, pane.measure(r.say, size, '') + size * 2.1), Y = y + i * tall * 1.06, it = ui.item(r.id, x, Y, wide, tall); if (it.focus) ribbon(c, x, Y + tall * 0.04, wide, tall * 0.92); words(pane, r.say, x + size * 0.7, Y + tall / 2 + size * 0.03, { size, base: 'middle', max: w - size * 1.5, color: it.focus ? INK : CREAM, plain: it.focus }); if (it.pick) r.do(); }); return tall * 1.06 * rows.length; }
const veil = (pane, a) => { const c = pane.ctx; c.globalAlpha = a; c.fillStyle = '#1b1636'; c.fillRect(0, 0, pane.w, pane.h); c.globalAlpha = 1; };

// ---- the name, sewn in two threads ----
let sewn = null;
function nameOf(pane, app, x, y, size, rows = ['Room for', 'the Moon']) {
  const key = `${size}|${pane.dpr}|${pane.font}|${rows}`, wide = max(...rows.map((r) => pane.measure(r, size, ''))) + size * 0.4, high = size * (rows.length * 0.98 + 0.35);
  if (sewn?.key !== key) {
    const k = pane.dpr, e = app.env.document.createElement('canvas'); e.width = ceil(wide * k); e.height = ceil(high * k); const c = e.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.font = pane.face(size); c.textBaseline = 'alphabetic'; const at = (i) => size * (0.85 + i * 0.98), X = size * 0.18;
    c.fillStyle = '#fbeccb'; rows.forEach((r, i) => c.fillText(r, X, at(i))); c.globalCompositeOperation = 'source-atop'; const gap = max(1.6, size * 0.034); c.lineWidth = gap * 0.5; for (let i = -high; i < wide + high; i += gap) { c.strokeStyle = (round(i / gap) & 3) ? 'rgba(190,130,60,.42)' : 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + high * 0.5, high); c.stroke(); } c.globalCompositeOperation = 'destination-over'; c.lineJoin = 'round'; c.strokeStyle = '#a93a2c'; c.lineWidth = size * 0.09; rows.forEach((r, i) => c.strokeText(r, X, at(i))); c.strokeStyle = 'rgba(24,16,50,.55)'; c.lineWidth = size * 0.17; rows.forEach((r, i) => c.strokeText(r, X, at(i) + size * 0.025)); sewn = { key, e };
  }
  pane.ctx.drawImage(sewn.e, x, y, wide, high); if (pane.log) pane.log.push({ words: rows.join(' '), full: rows.join(' '), x: x + size * 0.18, y: y + size * 0.15, w: wide - size * 0.4, h: high - size * 0.4, size, cut: false, straight: true, alpha: 1 }); return { w: wide, h: high };
}
const start = (app) => app.play(), rowsOf = (app) => { const K = app.kept; return [...(K ? [{ id: 'goon', say: K.free ? 'Back to the fort' : `Back to evening ${K.night}`, do: () => app.goOn({ paused: false }) }] : []), { id: 'play', say: K ? 'Start again' : 'Start', do: () => start(app) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) }]; };

// ---- the one line of words in play ----
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), Cap = (s) => s[0].toUpperCase() + s.slice(1), sayOf = (k) => (k.startsWith('fold:') ? CLOTHS[k.slice(5)].say : THINGS[k].say);
const nameFor = (th) => GUESTS[th.kind].name, needs = (th) => GUESTS[th.kind].wants.filter((k) => !th.got[k]);
export function line(w, app) {
  const seat = app.devices.seats[0], touch = app.pane.touch, p = seat?.prompt('grip'), first = w.night === 1 && !w.free, act = touch ? null : p;
  const held = w.held?.id ? byId(w, w.held.id) : null, on = w.hover?.id ? byId(w, w.hover.id) : null;
  if (w.phase !== 'evening') return ['', null];
  if (first && !w.thrown) return [touch ? 'Drag the blanket over the two chairs, and let go' : 'Hold the blanket over the two chairs, and let go', act];
  if (w.flick > 0 && !w.held) {
    if (w.queue.some((q) => q.guest) || w.things.some((t) => t.hop)) return ['Not yet. Somebody is at the window', null];
    const cold = w.things.filter((t) => isGuest(t) && !t.roofed); if (!cold.length) return ['Not yet', null]; const moon = cold.find((t) => t.kind === 'moon'), odd = ['owl', 'snowman'].includes(cold[0].kind), enough = w.count.roofed >= w.count.all * 0.6 && !moon;
    return [`${moon ? 'The moon has no blanket overhead yet' : odd ? `${nameFor(cold[0])} would like ${WANTS[needs(cold[0])[0]]}` : `${list(cold.slice(0, 2).map(nameFor))} ${cold.length > 1 ? 'have' : 'has'} no blanket overhead`}.${enough ? ' Pull again if it will do for tonight' : ''}`, null];
  }
  const who = held && isGuest(held) ? held : !w.held && on && isGuest(on) ? on : null;
  if (who) { const g = GUESTS[who.kind], n = who === held ? g.wants : needs(who); return [n.length ? `${g.name} would like ${list(n.map((k) => WANTS[k]))}` : `${g.name} is as snug as can be`, null]; }
  if (w.held?.cloth) { const c = clothById(w, w.held.cloth); return [c.kind === 'ghost' ? 'The ghost would love to be a roof for somebody' : `${Cap(CLOTHS[c.kind].say)}. Let it fall over something tall`, null]; }
  if (held) return [Cap(sayOf(held.kind)), null];
  if (first && !w.things.some((t) => t.kind === 'mouse')) return ['It is a cold night. Somebody is knocking', null];
  const flat = w.things.find((t) => t.flat); if (flat) return [`Mmf! ${nameFor(flat)} is under it, but it has to be held up`, null];
  const mouse = first && w.things.find((t) => t.kind === 'mouse'); if (mouse && !mouse.hop && !mouse.roofed) return [touch ? 'Drag Pip to a place under the blanket' : 'Pick up Pip, and put Pip down under the blanket', act];
  if (first && w.ready && needs(mouse).length) return ['Pip likes a light close by. Then pull the cord with the acorn', null];
  if (w.night > 1 && w.t < 4.5 && w.given?.length) return [Cap(list(w.given.slice(0, 2).map((g) => `${g.from} left you ${sayOf(g.kind)}`))), null];
  if (w.ready) return [first ? 'Pull the cord with the acorn, up on the right' : w.count.snug < w.count.all ? 'Everybody has a place. Pull the cord, or make it snugger' : 'Everybody is as snug as can be. Pull the cord', null];
  if (w.given?.length && w.t < 4.5) return [Cap(list(w.given.slice(0, 2).map((g) => `${g.from} left you ${sayOf(g.kind)}`))), null];
  const cold = w.things.filter((t) => isGuest(t) && !t.hop && !t.roofed); if (cold.length) { const g = GUESTS[cold.at(-1).kind]; return [`${g.name} would like ${list(needs(cold.at(-1)).map((k) => WANTS[k]))}`, null]; }
  if (w.night > 1 && w.t < 10) { const n = NIGHTS[w.order[w.night - 1]]; if (n && !w.free) return [`Under the rafters: ${list(n.things.map(sayOf))}`, null]; }
  return [w.queue.some((q) => q.guest) ? 'Somebody is at the window' : '', null];
}
function key(pane, p, x, y, size) { const c = pane.ctx; if (!p || p.kind === 'touch') return 0; const t = p.text, sym = '✕○□△'.includes(t) && t.length === 1, wide = sym || t.length === 1 ? size * 1.5 : pane.measure(t, size * 0.9, '') + size * 0.8; c.beginPath(); if (sym) c.arc(x + wide / 2, y, size * 0.75, 0, 7); else c.roundRect(x, y - size * 0.7, wide, size * 1.4, size * 0.25); c.fillStyle = CREAM; c.fill(); if (sym) { c.lineWidth = size * 0.16; c.lineCap = 'round'; c.strokeStyle = '#3f5fa8'; strokeSymbol(c, t, x + wide / 2, y, size); } else pane.text(t, x + wide / 2, y, { size: size * 0.9, align: 'center', base: 'middle', color: INK }); return wide; }
let shown = { t: '', k: 0 };
function hud(ui, pane, app, dt) {
  const w = app.match.world, I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side', B = pane.size('body'), S = pane.size('small'), c = pane.ctx; if (app.demo) return;
  const P = pane.touch && app.devices.touch?.layout?.pause; if (P) { c.fillStyle = CREAM; c.strokeStyle = 'rgba(38,28,62,.85)'; c.lineWidth = 4; for (const d of [-8, 3]) { c.beginPath(); c.roundRect(P.x + d, P.y - 9, 5.5, 18, 2); c.stroke(); c.fill(); } }
  const out = w.phase !== 'evening';
  if (!out) {
    words(pane, w.free ? `Evening ${w.night}` : `Evening ${w.night} of ${w.order.length}`, I.x, I.y + B, { size: B * 1.15 });
    const n = w.count ?? { all: 0, snug: 0 }; if (n.all) words(pane, `${n.snug} of ${n.all} snug`, I.x, I.y + B * 2.35, { size: S, color: n.snug === n.all ? '#ffd98a' : '#d9cfe6' });
    const [t, p] = line(w, app); if (t !== shown.t) shown = { t, k: 0 }; shown.k = min(1, shown.k + dt * 5);
    if (t) { c.globalAlpha = shown.k; const size = up ? B : side ? S * 1.05 : B; if (up) { const at = words(pane, t, I.x, I.y + B * 4.2, { size, max: I.w * 0.98, lines: 3, color: '#ffe7b4' }); void at; } else { const wide = side ? pane.w * 0.27 : pane.w * 0.27, x = I.x, y = I.y + B * (side ? 3.9 : 4.1), kw = p ? key(pane, p, x, y - size * 0.32, size * 0.95) + size * 0.5 : 0; if (kw) words(pane, t, x, y + size * 1.6, { size, max: wide, lines: 5, color: '#ffe7b4' }); else words(pane, t, x, y, { size, max: wide, lines: 5, color: '#ffe7b4' }); } c.globalAlpha = 1; }
  } else if (w.phase === 'out') {
    const a = min(1, max(0, w.t - 1.2)) * (w.night === w.order.length && !w.free ? max(0, 1 - max(0, w.t - 11) * 0.6) : 1), n = w.count; c.globalAlpha = a; const last = w.night === w.order.length && !w.free, big = up ? pane.size('big') * 1.1 : pane.size('big') * 1.25, left = w.order.length - w.night;
    words(pane, last ? 'Good night, Moon' : 'Good night', I.x, I.y + big, { size: big, max: I.w }); words(pane, n.snug === n.all ? (n.all === 1 ? 'Pip is as snug as can be' : `All ${n.all} are as snug as can be`) : `${n.snug} of ${n.all} are as snug as can be`, I.x, I.y + big + B * 1.7, { max: up ? I.w : pane.w * 0.28, lines: 2 });
    if (!last && !w.free && w.t > 2.4) { c.globalAlpha = min(1, w.t - 2.4); words(pane, left === 1 ? 'The moon is at the glass. One more evening' : w.night === 1 ? 'The moon is still out there in the cold' : `The moon is still out there. ${left} evenings to go`, I.x, I.y + big + B * (up ? 3.4 : 4.6), { size: S, max: up ? I.w : pane.w * 0.26, lines: 3, color: '#cdd8ff' }); }
    if (!last && w.t > 3.6) { c.globalAlpha = min(1, w.t - 3.6) * (0.75 + 0.25 * sin(w.t * 3)); const p = app.devices.seats[0].prompt('grip'); if (pane.touch) words(pane, 'Touch to go on', I.r, I.b, { size: S, align: 'right' }); else { const x = I.r - pane.measure('Go on', S, ''); words(pane, 'Go on', x, I.b, { size: S }); const kw = p.text.length === 1 ? S * 1.5 : pane.measure(p.text, S * 0.9, '') + S * 0.8; key(pane, p, x - kw - S * 0.4, I.b - S * 0.33, S); } } c.globalAlpha = 1;
  }
}
function page(ui, pane, app, title, rows) {
  const I = pane.inner, big = pane.size('big'), B = pane.size('body'), from = app.data?.from ?? 'title', side = pane.place === 'phone-side'; veil(pane, 0.78); words(pane, title, I.x, I.y + big, { size: big, max: I.w }); ui.begin(title === 'Settings' ? 'settings' : 'controls'); const back = () => app.go(from, app.data?.back), top = I.y + big * (side ? 1.4 : 1.8), tall = max(B * 1.75, pane.touch ? 46 : 0);
  const seen = ui.list([...rows, { id: 'back', say: 'Back', do: back }], { x: I.x, y: top, w: min(I.w, B * 30), h: I.b - top, tall, gap: B * 0.12 }, (r, it, at) => { if (it.focus) ribbon(pane.ctx, at.x, at.y + 1, at.w, at.h - 2); const mid = at.y + at.h / 2, o = { base: 'middle', color: it.focus ? INK : CREAM, plain: it.focus }; words(pane, r.say, at.x + B * 0.7, mid, { ...o, max: at.w * (r.show ? 0.52 : 0.9) }); if (r.show) { const t = r.show(it.value ?? r.value); if (/[✕○□△]/.test(t)) { let x = at.x + at.w - B * 1.3; for (const s of t.split(/\s+/).reverse()) { x -= '✕○□△'.includes(s) ? B * 1.35 : pane.measure(s, B * 0.77, '') + B * 0.7; key(pane, { text: s, kind: 'pad' }, x, mid, B * 0.85); x -= B * 0.2; } } else words(pane, t, at.x + at.w - B * 1.1, mid, { ...o, align: 'right', max: at.w * 0.4 }); } });
  if (seen.to - seen.from < seen.count) words(pane, `${seen.from + 1} to ${seen.to} of ${seen.count}`, I.r, I.y + big, { size: 'small', align: 'right' }); if (!app.waiting && (ui.back || ui.swiped === 'right')) back();
}
const sing = (app) => music(app, app.match?.world ?? null, app.show?.clock ?? 0, app.show?.dark ?? 1);
export const screens = {
  loading(ui, pane, app) { const I = pane.inner, s = min(pane.w / 6, pane.h / 4); pane.ctx.fillStyle = '#2f2a55'; pane.ctx.fillRect(0, 0, pane.w, pane.h); const wide = max(pane.measure('Room for', s, ''), pane.measure('the Moon', s, '')) + s * 0.4; nameOf(pane, app, (pane.w - wide) / 2, pane.h * 0.42 - s, s); pane.text(app.loading.say, pane.w / 2, pane.h * 0.42 + s * 1.9, { align: 'center', color: '#cdd8ff', max: I.w }); },
  cannot(ui, pane, app) { const I = pane.inner; pane.ctx.fillStyle = '#2f2a55'; pane.ctx.fillRect(0, 0, pane.w, pane.h); pane.text(app.data?.why ?? 'It could not start.', I.x, pane.h * 0.4, { color: CREAM, max: I.w, lines: 5 }); },
  title(ui, pane, app) {
    sing(app); const I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side', s = up ? min(I.w / 4.6, pane.h * 0.11) : side ? pane.h * 0.155 : min(pane.h * 0.145, pane.w * 0.082), rows = rowsOf(app), B = side ? pane.size('body') : pane.size('body') * 1.2;
    const at = nameOf(pane, app, up ? (pane.w - (max(pane.measure('Room for', s, ''), pane.measure('the Moon', s, '')) + s * 0.4)) / 2 : I.x - s * 0.1, up ? I.y : I.y - s * 0.1, s); ui.begin('title', { first: app.kept ? 'goon' : 'play' });
    if (up) menu(ui, pane, rows, I.x + I.w * 0.24, I.y + at.h + 6, I.w * 0.76, B); else menu(ui, pane, rows, pane.w * (side ? 0.68 : 0.72), I.y, I.r - pane.w * (side ? 0.68 : 0.72), B);
    if (app.wantsKey) words(pane, pane.touch ? 'Tap once for sound' : 'Press any key once for sound', I.r, I.b, { size: 'small', align: 'right', max: I.w * 0.7 });
  },
  play(ui, pane, app, dt) { if (!app.match) return; sing(app); hud(ui, pane, app, dt); },
  pause(ui, pane, app) { const I = pane.inner, big = pane.size('big') * 1.2, side = pane.place === 'phone-side'; veil(pane, 0.6); words(pane, 'Paused', I.x, I.y + big, { size: big }); if (app.notice) words(pane, app.notice, I.x, I.y + big * 1.9, { size: 'small', max: I.w, lines: 2 }); ui.begin('pause', { first: 'on' }); menu(ui, pane, [{ id: 'on', say: 'Go on', do: () => app.resume() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, { id: 'quit', say: 'Leave. The fort stays as it is', do: () => app.quit() }], side ? pane.w * 0.4 : I.x, side ? I.y : I.y + big * (app.notice ? 2.9 : 1.7), I.w * (side ? 0.6 : 1), pane.size('body') * (side ? 1 : 1.2)); if (ui.back || ui.pause || ui.swiped) app.resume(); },
  settings(ui, pane, app) { page(ui, pane, app, 'Settings', [...app.settingRows().map((r) => ({ ...r, show: (v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${round(v * 100)}%`), do: (v) => { app.set(r.id, v); app.sound.play('menu'); } })), { id: 'full', say: 'Full screen, on or off', do: () => app.fullscreen() }]); },
  controls(ui, pane, app) { const pad = app.devices.seats[0].device?.startsWith('pad') || (!pane.touch && app.devices.pads?.size > 0); page(ui, pane, app, app.waiting ? 'Press the new button' : 'Controls', [...app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pane.touch ? 'your finger' : (pad ? r.pad : r.keys).join('  ')), do: () => r.canChange && !pane.touch && app.rebind(r.name) })), ...(pane.touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }])]); },
  over(ui, pane, app) {
    sing(app); const r = app.data ?? {}, I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side', B = pane.size('body'), big = pane.size('big') * (up ? 1.05 : 1.2), w = app.match?.world, X = up ? I.x : pane.w * (side ? 0.68 : 0.72);
    words(pane, 'There was room', I.x, I.y + big, { size: big, max: up ? I.w : pane.w * 0.29 }); words(pane, `${r.snug ?? 0} of ${r.all ?? 0} are as snug as can be, and the moon is asleep under your blankets.`, I.x, I.y + big + B * 1.6, { max: up ? I.w : pane.w * 0.26, lines: 6, size: side ? 'small' : 'body', color: '#ffe7b4' });
    ui.begin('over', { first: 'stay' }); menu(ui, pane, [{ id: 'stay', say: 'Stay up and build', do: () => (w ? app.play({ options: { fort: JSON.parse(JSON.stringify(w)) } }) : app.play()) }, { id: 'again', say: 'Start again', do: () => app.play({ options: { fort: null } }) }, { id: 'title', say: 'Title', do: () => app.quit() }], X, up ? I.y + big + B * 5.2 : I.y, up ? I.w : I.r - X, B * (side ? 1 : 1.15));
  },
};
void kindOf; void RED;
