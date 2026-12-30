// Every word on the screen: letters that stand in the sea, bubbles for health and for choices.
import { strokeSymbol } from '../../base/index.js';
import { AREAS, LEDGES, VENTS, ARENAS, at, pathH } from './place.js';
import { TUBB } from './tubb-rules.js';
export { heard } from './sounds.js';

const INK = '#073f55', WHITE = '#ffffff', PINK = '#ff2f86', TEAL = '#12c4c0', YELLOW = '#ffd91a', TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3, spring = (t) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 + 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * 2.094));
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const saved = (app) => (app.bests ??= { reached: 0, time: 0, ducks: 0, dry: false, won: 0, boiled: 0, chain: 0, ...(app.store.load('best', 1) ?? {}) });
const keep = (app, more) => { Object.assign(saved(app), more); app.store.save('best', 1, app.bests); };
const want = { from: 0, boiling: false };

export function onScreen(screen, app) {
  const k = saved(app); if ((app.seen ?? 0) > k.reached) keep(app, { reached: app.seen });
  if (screen === 'title') { want.from = 0; app.since = app.show?.t ?? 0; }
  if (screen === 'over' && app.data?.won && !app.data.counted) { const r = app.data; r.counted = true; const full = r.from === 0; r.was = { ...k }; r.record = full && (!k.time || r.clock < k.time); keep(app, { won: k.won + 1, boiled: k.boiled + (r.boiling ? 1 : 0), time: r.record ? r.clock : k.time, ducks: Math.max(k.ducks, r.ducks), dry: k.dry || (full && !r.dunks), chain: Math.max(k.chain, r.best), reached: 3 }); }
}

// ---- how words and bubbles are drawn ----
function words(pane, text, x, y, o = {}) { const px = typeof o.size === 'number' ? o.size : pane.size(o.size ?? 'body'); return pane.text(text, x, y, { color: WHITE, ...o, size: px, edge: o.edge === null ? null : { color: o.ink ?? INK, width: Math.max(3, px * (o.thick ?? 0.2)) } }); }
function bubble(ctx, x, y, r, { fill = 'rgba(255,255,255,0.16)', rim = 'rgba(255,255,255,0.95)', pop = 0, full = 1, tint = '#ffffff' } = {}) {
  ctx.save(); ctx.translate(x, y); if (pop) { ctx.globalAlpha *= 1 - pop; ctx.scale(1 + pop * 0.7, 1 + pop * 0.7); }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = 'rgba(7,63,85,0.4)'; ctx.fill();
  if (full > 0) { const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, tint); g.addColorStop(1, fill); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, TAU); ctx.fill(); }
  ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.strokeStyle = rim; ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0, TAU); ctx.stroke();
  if (full > 0) { ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineCap = 'round'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 3.5, 4.5); ctx.stroke(); }
  ctx.restore();
}
function duck(ctx, x, y, r, on = true) { ctx.save(); ctx.translate(x, y); ctx.scale(r, r); ctx.fillStyle = on ? YELLOW : 'rgba(255,255,255,0.35)'; ctx.strokeStyle = INK; ctx.lineWidth = 0.22; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-1, -0.1); ctx.quadraticCurveTo(-0.9, 0.85, 0.05, 0.85); ctx.quadraticCurveTo(1, 0.8, 0.85, 0.1); ctx.quadraticCurveTo(0.7, -0.05, 0.75, -0.3); ctx.arc(0.35, -0.45, 0.46, 0.3, Math.PI + 0.6, true); ctx.quadraticCurveTo(-0.1, 0.1, -1, -0.1); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.ellipse(0.92, -0.38, 0.25, 0.13, 0, 0, TAU); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0.48, -0.56, 0.08, 0, TAU); ctx.fill(); ctx.restore(); }
/** A button, as a bubble with what's printed on it. @returns its width */
function key(pane, text, x, y, h, draw = true) {
  const { ctx } = pane, px = h * 0.52, sym = '✕○□△←→↑↓'.includes(text) && text.length === 1, w = sym ? h : Math.max(h, pane.measure(text, px) + h * 0.7); if (!draw) return w;
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(x, y - h / 2, w, h, h / 2); ctx.fill(); ctx.lineWidth = Math.max(2, h * 0.07); ctx.strokeStyle = WHITE; ctx.stroke();
  if (sym) { ctx.strokeStyle = { '✕': '#8fc7ff', '○': '#ff8fb0', '□': '#ffa6e0', '△': '#7ff0c8' }[text] ?? WHITE; ctx.lineWidth = h * 0.09; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; strokeSymbol(ctx, text, x + w / 2, y, h * 0.62); } else pane.text(text, x + w / 2, y + px * 0.02, { size: px, align: 'center', base: 'middle', color: WHITE });
  return w;
}
/** A line made of words and buttons: ['jump', ' then ', ...]; a name of an action becomes its button. */
function line(pane, app, parts, x, y, { size = 'body', align = 'center', room: most } = {}) {
  let px = pane.size(size); const seat = app.devices.seats[0], list = parts.map((p) => (p.act ? { key: pane.touch && p.act === 'move' ? 'Left thumb' : seat.prompt(p.act)?.text ?? '' } : { say: p })), wide = () => list.reduce((s, q) => s + (q.key ? key(pane, q.key, 0, 0, px * 1.5, false) : pane.measure(q.say, px)) + px * 0.32, -px * 0.32), room = most ?? pane.inner.w * 0.94; while (wide() > room && px > 11) px *= 0.94;
  const w = wide(), { ctx } = pane; let X = align === 'center' ? x - w / 2 : x; ctx.fillStyle = 'rgba(7,63,85,0.62)'; ctx.beginPath(); ctx.roundRect(X - px * 0.9, y - px * 1.15, w + px * 1.8, px * 2.3, px * 1.15); ctx.fill();
  for (const q of list) { if (q.key) X += key(pane, q.key, X, y, px * 1.5) + px * 0.32; else { pane.text(q.say, X, y + px * 0.03, { size: px, base: 'middle', color: WHITE }); X += pane.measure(q.say, px) + px * 0.32; } }
}
function veil(pane, top, low) { const { ctx, w, h } = pane, g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, low); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
/** Rows to choose from: the one you're on is a full bubble, long as its words. */
function rows(ui, pane, app, list, box) {
  const { ctx } = pane, phone = pane.place !== 'far', px = pane.size('body') * (box.scale ?? 1.12), tall = Math.max(px * 2, phone ? 46 : 38), t = app.show?.t ?? 0;
  const seen = ui.list(list, { ...box, tall, gap: phone ? 4 : 6 }, (r, it, p) => {
    const mid = p.y + p.h / 2, on = it.focus, val = r.show ? r.show(it.value ?? r.value) : null, full = r.wide || val !== null;
    const W = full ? p.w : Math.min(p.w, pane.measure(r.say, px) + px * 2.2);
    if (on) { ctx.save(); ctx.translate(p.x + W / 2, mid); const s = 1 + Math.sin(t * 5) * 0.008; ctx.scale(s, s); ctx.fillStyle = PINK; ctx.beginPath(); ctx.roundRect(-W / 2, -p.h / 2, W, p.h, p.h / 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.roundRect(-W / 2 + p.h * 0.3, -p.h * 0.38, W - p.h * 0.6, p.h * 0.17, p.h); ctx.fill(); ctx.restore(); }
    words(pane, r.say, p.x + px * 1.1, mid, { base: 'middle', size: px, max: val !== null ? p.w * 0.5 : p.w - px * 1.6, edge: on ? null : undefined, thick: 0.18 });
    if (val !== null) { const m = r.options ? `◂ ${val} ▸` : val; void m; words(pane, val, p.x + p.w - px * (r.options ? 1.7 : 1.1), mid, { base: 'middle', align: 'right', size: px, max: p.w * 0.4, edge: on ? null : undefined, thick: 0.18 });
      if (r.options) { ctx.fillStyle = WHITE; for (const s of [-1, 1]) { const w = pane.measure(val, px), X = s > 0 ? p.x + p.w - px * 0.95 : p.x + p.w - px * 2.35 - Math.min(w, p.w * 0.4); ctx.beginPath(); ctx.moveTo(X + s * px * 0.3, mid); ctx.lineTo(X - s * px * 0.12, mid - px * 0.34); ctx.lineTo(X - s * px * 0.12, mid + px * 0.34); ctx.fill(); } }
      if (r.max !== undefined && !r.options) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.roundRect(p.x + p.w * 0.56, mid - 3, p.w * 0.22, 6, 3); ctx.fill(); const q = ((it.value ?? r.value) - r.min) / (r.max - r.min); bubble(ctx, p.x + p.w * (0.56 + 0.22 * q), mid, px * 0.42, { full: 1, tint: '#e9ffff', fill: TEAL }); } }
  });
  if (seen.from > 0) words(pane, '↑', box.x + box.w, box.y + 6, { size: 'small', align: 'right' }); if (seen.to < seen.count) words(pane, '↓', box.x + box.w, box.y + box.h, { size: 'small', align: 'right' });
}
const shown = (row, v) => (row.options ? row.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : row.max === 1 ? `${Math.round(v * 100)}%` : `${+(+v).toFixed(2)}`);
/** The name, letter by letter, standing in the water. */
function name(pane, lines, x, y, px, t, since) {
  const { ctx } = pane; let i = 0;
  lines.forEach((text, l) => { let X = x; const base = y + l * px * 0.9; ctx.font = pane.face(px); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (const ch of text) { const w = ctx.measureText(ch).width, k = i++, up = spring((t - since - 0.1 - k * 0.045) / 0.9), bob = Math.sin(t * 1.7 + k * 0.8) * px * 0.022, dip = (1 - up) * px * 0.12, tilt = Math.sin(t * 1.1 + k * 1.3) * 0.03; if (ch !== ' ') {
      ctx.save(); ctx.beginPath(); const wl = base - px * 0.05; ctx.moveTo(X - px, wl - px * 2); ctx.lineTo(X + w + px, wl - px * 2); for (let q = 0; q <= 12; q++) { const xx = X + w + px * 0.25 - ((w + px * 0.5) * q) / 12; ctx.lineTo(xx, wl + Math.sin(xx * (9 / px) + t * 2.2) * px * 0.022); } ctx.closePath(); ctx.clip();
      ctx.translate(X + w / 2, base + bob + dip); ctx.rotate(tilt); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = px * 0.17; ctx.strokeText(ch, -w / 2, px * 0.03); ctx.lineWidth = px * 0.1; ctx.strokeText(ch, -w / 2, 0); const g = ctx.createLinearGradient(0, -px * 0.75, 0, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#eafffe'); g.addColorStop(0.56, l === 1 ? '#ffb3d2' : '#b8f7f2'); g.addColorStop(1, l === 1 ? PINK : TEAL); ctx.fillStyle = g; ctx.fillText(ch, -w / 2, 0); ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.3; ctx.translate(X + w / 2, base + px * 0.02 - bob); ctx.scale(1, -0.3); ctx.fillStyle = '#dffefd'; ctx.fillText(ch, -w / 2, 0); ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = px * 0.035; ctx.lineCap = 'round'; ctx.beginPath(); for (let q = 0; q <= 8; q++) { const xx = X - px * 0.03 + ((w + px * 0.06) * q) / 8, yy = wl + Math.sin(xx * (9 / px) + t * 2.2) * px * 0.022; if (q) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.globalAlpha = clamp(up, 0, 1); ctx.stroke(); ctx.restore(); }
      X += w * 1.02; } });
}
const widest = (pane, lines, px) => Math.max(...lines.map((l) => pane.measure(l, px) * 1.02));

// ---- the hints: one at the spot where it's needed, gone once it's been done ----
function hint(w) {
  const s = -w.me.z, h = w.hints, jump = { act: 'jump' }, hit = { act: 'hit' }, dash = { act: 'dash' };
  if (w.boss) return null;
  if (s < 9 && !h.moved) { if (s > 5.5) h.moved = 1; return ['Run', { act: 'move' }]; }
  if (s > 3 && s < 26 && h.hit < 2) return [hit, 'Swing the brush'];
  const near = (k, d) => w.foes.some((f) => (k ? f.k === k : f.k !== 'b') && f.st !== 'ball' && Math.hypot(f.x - w.me.x, f.z - w.me.z) < d);
  if (s > 9 && s < 29.4 && h.bounce < 2 && w.me.y < 5 && !near(null, 7)) return w.me.ground ? [jump, 'then hold', hit, 'The brush bounces you up'] : ['Hold', hit];
  if (s > 25.5 && s < 30 && !(w.me.y > 4)) return [jump, 'Jump over'];
  const wall = LEDGES[0], on = (l) => s > l.s - 9 && s < l.s + 0.3 && w.me.y < l.top - 0.4;
  if (on(wall)) return w.me.ground && !w.me.pogo ? [jump, 'then hold', hit, 'and bounce up the wall'] : ['Keep holding', hit, 'and steer up'];
  if (on(LEDGES[2]) && w.fights[2].st === 2) return w.me.level >= 1 ? ['Keep holding! The next bounce goes higher'] : [jump, 'then hold', hit, 'Two bounces go higher than one'];
  const v = VENTS[0], q = LEDGES[1]; if (s > 118 && s < q.s && w.me.y < q.top - 1 && w.me.ground) return ['Step into the steam. It throws you up'];
  if (s > 60 && s < 66 && w.fights[0].st === 1 && h.dash < 1) return [dash, 'Slide out of the way']; void v;
  if (h.pail < 1 && near('h', 12)) return [hit, 'Knock the bucket off, then hit him again'];
  if (h.burst < 1 && near('f', 9)) return [hit, 'Leap up and burst the bubble'];
  if (s > 156 && s < 182 && w.fights[2].st === 1 && w.shots.some((p) => !p.mine) && !h.batted) return [hit, 'Hit the mud back at them'];
  if (w.fights[3].st === 1 && w.foes.some((f) => f.k === 'c') && h.big < 3) return ['A Clod! Fall on it from high up, or roll a ball into it'];
  if (s > 246 && s < 252) return ['Blue fire goes out for a moment. Run then'];
  if (s > 338 && s < 350) return [hit, 'Hit the lumps, or jump them'];
  return null;
}

export const screens = {
  loading(ui, pane, app) {
    const { ctx, w, h } = pane, I = pane.inner; veil(pane, '#0fa9c9', '#0a6b86'); const t = app.env.performance.now() / 1000, k = app.loading.part, y = h * (1 - 0.12 - 0.5 * k);
    ctx.fillStyle = '#39e0d2'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.014 + t * 2) * 7 + Math.sin(x * 0.031 - t) * 4); ctx.lineTo(w, h); ctx.fill();
    for (let i = 0; i < 18; i++) bubble(ctx, w * ((i * 0.381) % 1), y + 8 + ((i * 53) % 40), 8 + ((i * 29) % 22), { fill: '#9ff5ee' }); duck(ctx, w * (0.2 + 0.6 * k), y - 16 + Math.sin(t * 2) * 4, Math.min(w, h) * 0.055);
    const big = Math.min(pane.size('huge'), I.w / 7); words(pane, app.game.title, w / 2, h * 0.24, { size: big, align: 'center', max: I.w, lines: 2 }); words(pane, app.loading.say, w / 2, h * 0.88, { align: 'center', max: I.w });
  },
  cannot(ui, pane, app) { const I = pane.inner; veil(pane, '#0fa9c9', '#0a6b86'); words(pane, app.game.title, I.x, I.y + pane.size('big') * 1.2, { size: 'big', max: I.w, lines: 2 }); words(pane, app.data?.why ?? 'It could not start.', I.x, pane.h * 0.5, { max: I.w, lines: 5 }); },
  title(ui, pane, app) {
    const { ctx, w, h } = pane, I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side', t = app.show?.t ?? 0, k = saved(app), since = app.since ?? 0;
    const lines = up ? ['GET OUT', 'OF THE', 'BATH'] : ['GET OUT', 'OF THE BATH']; let px = up ? h * 0.12 : h * (side ? (app.kept ? 0.17 : 0.21) : 0.2); const room = up ? I.w : I.w * 0.58; while (widest(pane, lines, px) > room) px *= 0.97;
    name(pane, lines, up ? I.x + (I.w - widest(pane, lines, px)) / 2 : I.x, up ? I.y + h * 0.11 : h * (side ? (app.kept ? 0.2 : 0.28) : 0.34), px, t, since);
    const K = app.kept; ui.begin('title', { first: K ? 'goon' : 'play' });
    const list = [...(K ? [{ id: 'goon', say: `Back to ${AREAS[K.area].name.replace('The', 'the')}`, do: () => app.goOn() }] : []), { id: 'play', say: K ? 'Start again' : 'Start', do: () => app.play({ options: { ...want } }) }];
    if (k.reached > 0) list.push({ id: 'from', say: 'From', wide: true, options: AREAS.slice(0, k.reached + 1).map((a, i) => ({ value: i, say: a.name })), value: want.from, show: (v) => AREAS[v].name, do: (v) => { want.from = v; } });
    if (k.won) list.push({ id: 'boil', say: 'Water', wide: true, options: [{ value: false, say: 'Hot' }, { value: true, say: 'Boiling' }], value: want.boiling, show: (v) => (v ? 'Boiling' : 'Hot'), do: (v) => { want.boiling = v; } });
    list.push({ id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) });
    const tall = Math.max(pane.size('body') * 2.24, up || side ? 46 : 38) + 6, H = list.length * tall, y = up ? Math.min(h * 0.66, I.b - H - 8) : side ? Math.max(h * 0.4, Math.min(h * 0.5, I.b - H)) : Math.min(h * 0.6, I.b - H); rows(ui, pane, app, list, { x: up ? I.x + I.w * 0.06 : I.x, y, w: up ? I.w * 0.88 : Math.min(I.w * 0.5, 560), h: Math.min(H, I.b - y) + 4 });
    const note = app.wantsKey ? (pane.touch || pane.place !== 'far' ? 'Tap once for sound' : 'Press a key or click once for sound') : k.won ? `Best ${k.time ? clock(k.time) : '–'}    Ducks ${k.ducks} of 12` : null;
    if (note && !up) words(pane, note, I.r, I.b, { size: 'small', align: 'right', max: I.w * 0.44 }); void ctx; void w;
  },
  play(ui, pane, app, dt) {
    const w = app.match?.world, show = app.show; if (!w) return; const { ctx, h } = pane, W = pane.w, I = pane.inner, t = show.t, me = w.me, phone = pane.place !== 'far', up = pane.place === 'phone-up', px = pane.size('body');
    if (show.wipe > 0.01) { const k = show.wipe; ctx.fillStyle = `rgba(224,252,252,${clamp(k * 1.5, 0, 1) * 0.92})`; ctx.fillRect(0, 0, W, h); for (let i = 0; i < 34; i++) bubble(ctx, W * ((i * 0.618) % 1), h * (((i * 0.37) % 1) * 1.3 - (1 - k) * 0.5), Math.min(W, h) * (0.05 + ((i * 7) % 5) * 0.03) * k, { fill: '#8ff0ea' }); }
    if (show.flash > 0 && app.settings.flashes) { const g = ctx.createRadialGradient(W / 2, h / 2, Math.min(W, h) * 0.3, W / 2, h / 2, Math.max(W, h) * 0.65); g.addColorStop(0, 'rgba(255,47,134,0)'); g.addColorStop(1, `rgba(255,30,110,${show.flash * 0.6})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, h); }
    // words that hang in the world
    for (const q of show.words) { const p = show.place(q.x, q.y + q.t * 1.4, q.z); if (!p || p[0] < 40 || p[0] > W - 40 || p[1] < 30 || p[1] > h - 30) continue; ctx.globalAlpha = clamp((q.T - q.t) * 5, 0, 1); const s = pane.size('big') * q.size * (0.55 + 0.45 * spring(q.t / 0.35)); words(pane, q.text, clamp(p[0], I.x + 90, I.r - 90), p[1], { size: s, align: 'center', color: q.color ?? WHITE, thick: 0.24 }); ctx.globalAlpha = 1; }
    // somebody about to go for you from outside the picture: a pink drop at the edge, on that side
    if (!app.demo && !w.won && me.st !== 'gone') for (const f of w.foes) { if (!['wind', 'leap', 'charge'].includes(f.st) || f.k === 'f' || Math.hypot(f.x - me.x, f.z - me.z) > 14) continue; const p = show.place(f.x, f.y + 0.7, f.z); if (p && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < h) continue;
      const y = w.cam.yaw, dx = f.x - me.x, dz = f.z - me.z, a = dx * Math.cos(y) + dz * Math.sin(y), b2 = -(dx * Math.sin(y) - dz * Math.cos(y)), l = Math.hypot(a, b2) || 1, m = px * 1.9, X = clamp(W / 2 + (a / l) * W, m, W - m), Y = clamp(h * 0.55 + (b2 / l) * h, h * 0.2, h - m), s = px * (0.95 + 0.15 * Math.sin(t * 22)), T = Math.atan2(b2, a); ctx.save(); ctx.translate(X, Y); ctx.rotate(T); ctx.fillStyle = PINK; ctx.strokeStyle = WHITE; ctx.lineWidth = px * 0.18; ctx.beginPath(); ctx.moveTo(s * 1.5, 0); ctx.quadraticCurveTo(s * 0.5, -s * 0.9, -s * 0.3, -s * 0.9); ctx.arc(-s * 0.3, 0, s * 0.9, -Math.PI / 2, Math.PI / 2, true); ctx.quadraticCurveTo(s * 0.5, s * 0.9, s * 1.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); words(pane, '!', X, Y, { size: px * 1.15, align: 'center', base: 'middle', edge: null }); }
    if (app.demo) { words(pane, app.game.title, W / 2, I.y + px * 1.6, { size: 'big', align: 'center', max: I.w }); return; }
    // health: soap bubbles
    const r = phone ? 12 : px * 0.72, gap = r * 2.3; for (let i = 0; i < me.full; i++) { const on = i < me.hp, last = me.hp === 1 && i === 0; bubble(ctx, I.x + r + i * gap, I.y + r + (on ? Math.sin(t * 2 + i) * 1.5 : 0) + (last ? Math.sin(t * 16) * 2 : 0), r * (show.healed && i === me.hp - 1 ? 1 + show.healed * 0.5 : 1), { full: on ? 1 : 0, tint: last ? '#ffb0d0' : '#dffcff', fill: last ? PINK : '#4fdcd8', rim: on ? WHITE : 'rgba(255,255,255,0.5)' }); }
    const n = w.ducks.filter(Boolean).length, right = I.r - (pane.touch ? 58 : 0), small = pane.size('small'); words(pane, clock(w.clock), right, I.y + r * 1.55, { size: small * 1.1, align: 'right' }); const cw = pane.measure('00:00', small * 1.1) + r * 1.4; words(pane, `${n}`, right - cw, I.y + r * 1.55, { size: small * 1.1, align: 'right', color: n ? '#ffe96b' : WHITE }); duck(ctx, right - cw - small * 1.75, I.y + r * 1.05, r * 0.95, true);
    // a run of pops
    if (w.chain > 2) { const k = 1 + 0.25 * Math.max(0, w.chainT - 2.35) * 2.5; words(pane, `${w.chain}`, I.x, I.y + r * 2.6 + pane.size('big') * 1.25, { size: pane.size('big') * 1.25 * k, color: w.chain > 7 ? '#ffe34d' : WHITE }); words(pane, 'in a row', I.x + pane.measure(`${w.chain}`, pane.size('big') * 1.25 * k) + 8, I.y + r * 2.6 + pane.size('big') * 1.2, { size: 'small' }); ctx.fillStyle = WHITE; ctx.fillRect(I.x, I.y + r * 2.6 + pane.size('big') * 1.45, clamp(w.chainT / 2.6, 0, 1) * px * 5, 4); }
    // Tubb: three baths to empty
    if (w.boss && !w.won) { const b = w.boss, bw = Math.min(I.w * (up ? 0.96 : 0.52), 760), bh = phone ? 13 : px * 0.8, x0 = W / 2 - bw / 2, y0 = up ? I.y + r * 4.6 : I.y + (phone ? 20 : px * 1.5), g3 = 8; words(pane, 'TUBB', W / 2, y0 - bh * 0.35, { size: phone ? 15 : px * 1.05, align: 'center' });
      for (let i = 0; i < 3; i++) { const sw = (bw - g3 * 2) / 3, x = x0 + i * (sw + g3), left = i < b.stage ? 0 : i === b.stage ? clamp(b.hp / TUBB.hp, 0, 1) : 1; ctx.fillStyle = 'rgba(7,63,85,0.72)'; ctx.beginPath(); ctx.roundRect(x, y0, sw, bh, bh / 2); ctx.fill(); if (left > 0.01) { ctx.save(); ctx.clip(); ctx.fillStyle = i === b.stage && (b.st === 'flop' || b.st === 'dizzy') ? YELLOW : PINK; ctx.beginPath(); const X = x + sw * left; ctx.moveTo(x, y0); for (let q = 0; q <= 6; q++) ctx.lineTo(X + Math.sin(q * 1.4 + t * 6) * 2.5, y0 + (bh * q) / 6); ctx.lineTo(x, y0 + bh); ctx.fill(); ctx.restore(); } ctx.strokeStyle = WHITE; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(x, y0, sw, bh, bh / 2); ctx.stroke(); } }
    // big words
    const busy = !!show.big; if (show.big) { const q = show.big, a = clamp(((q.long ? 2.4 : 1.3) - q.t) * 4, 0, 1), s = Math.min(pane.size('huge') * (up ? 0.72 : 0.85), (I.w * 0.94) / Math.max(4, q.text.length) * 1.75) * (0.4 + 0.6 * spring(q.t / 0.4)), y = h * (up ? 0.27 : phone ? 0.38 : 0.31); ctx.globalAlpha = a; words(pane, q.text, W / 2, y, { size: s, align: 'center', max: I.w, thick: 0.22, color: WHITE }); if (q.under) words(pane, q.under, W / 2, y + s * 0.75, { size: 'big', align: 'center', max: I.w, color: '#ffc0dc' }); ctx.globalAlpha = 1; }
    if (show.area && show.area.t < 3 && !busy) { const q = show.area.t, a = clamp((3 - q) * 3, 0, 1) * clamp(q * 4, 0, 1), s = pane.size('huge') * (up ? 0.62 : 0.8); ctx.globalAlpha = a; words(pane, show.area.title, W / 2, h * (up ? 0.25 : 0.28) + (1 - out(q * 2)) * 30, { size: s, align: 'center', max: I.w }); if (show.area.n === 0 && w.from === 0) words(pane, 'Go up and get him out!', W / 2, h * (up ? 0.25 : 0.28) + s * 0.75, { align: 'center', max: I.w, size: px * 1.2 }); ctx.globalAlpha = 1; }
    const tip = !w.won && me.st !== 'gone' && hint(w); if (w.shots.some((p) => p.mine)) w.hints.batted = w.hints.batted ?? 0; if (tip) line(pane, app, tip, W / 2, up ? I.y + 112 : phone ? I.y + 40 : h * 0.905, { room: phone && !up ? W * 0.56 : undefined });
    if (pane.touch) { const L = app.devices.touch.layout; for (const s of L.sticks) { ctx.globalAlpha = s.held ? 0.95 : 0.5; ctx.strokeStyle = WHITE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke(); bubble(ctx, s.x + s.dx * s.r, s.y + s.dy * s.r, s.r * 0.42, { fill: '#8ff0ea' }); }
      for (const q of L.buttons) { if (q.lost) continue; ctx.globalAlpha = q.held ? 1 : 0.82; bubble(ctx, q.x, q.y, q.r * (q.held ? 0.94 : 1), { fill: q.name === 'hit' ? PINK : q.name === 'jump' ? TEAL : '#5a7fe0', tint: q.name === 'hit' ? '#ff8fbf' : q.name === 'jump' ? '#7fe6e0' : '#a9bff5' }); ctx.globalAlpha = 1; words(pane, q.say, q.x, q.y + 1, { size: q.r * 0.46, align: 'center', base: 'middle', max: q.r * 1.7 }); }
      ctx.fillStyle = WHITE; ctx.globalAlpha = 0.9; ctx.fillRect(L.pause.x - 8, L.pause.y - 9, 6, 18); ctx.fillRect(L.pause.x + 2, L.pause.y - 9, 6, 18); ctx.globalAlpha = 1; } void dt; void ARENAS; void at; void pathH;
  },
  pause(ui, pane, app) {
    const I = pane.inner; veil(pane, 'rgba(10,120,150,0.55)', 'rgba(6,50,80,0.8)'); const big = pane.size('huge') * 0.8; words(pane, 'Paused', I.x, I.y + big, { size: big, max: I.w }); let y = I.y + big * 1.5; if (app.notice) { words(pane, app.notice, I.x, y, { size: 'small', max: I.w, lines: 3 }); y += pane.size('small') * 3; }
    ui.begin('pause', { first: 'resume' });
    rows(ui, pane, app, [{ id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'Start again', do: () => app.again() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, { id: 'quit', say: 'Leave the game', do: () => app.quit() }], { x: I.x, y, w: Math.min(I.w, 560), h: I.b - y });
    if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app) {
    const I = pane.inner; veil(pane, 'rgba(10,120,150,0.72)', 'rgba(6,50,80,0.88)'); const big = pane.size('big') * 1.3; words(pane, 'Settings', I.x, I.y + big * 0.85, { size: big, max: I.w }); ui.begin('settings'); const y = I.y + big * 1.35;
    rows(ui, pane, app, app.settingRows().map((r) => ({ ...r, show: (v) => shown(r, v), do: (v) => app.set(r.id, v) })).concat({ id: 'back', say: 'Back', do: () => app.go(app.data?.from ?? 'title') }), { x: I.x, y, w: Math.min(I.w, 860), h: I.b - y, scale: 1 });
    if (ui.back || ui.swiped === 'right') app.go(app.data?.from ?? 'title');
  },
  controls(ui, pane, app) {
    const I = pane.inner, pad = app.devices.seats[0].device?.startsWith('pad'); veil(pane, 'rgba(10,120,150,0.72)', 'rgba(6,50,80,0.88)'); const big = pane.size('big') * 1.3; words(pane, app.waiting ? 'Press the new key or button' : 'Controls', I.x, I.y + big * 0.85, { size: big, max: I.w }); ui.begin('controls'); const y = I.y + big * 1.35;
    const list = app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pane.touch ? { move: 'Left thumb', look: 'Drag', jump: 'Jump', hit: 'Hit', dash: 'Slide' }[r.name] : (pad ? r.pad : r.keys).slice(0, 2).join(' or ')), do: () => r.canChange && !pane.touch && app.rebind(r.name) }));
    const tall = Math.max(pane.size('body') * 2, 46) + 6, foot = pane.size('small') * 3.4; rows(ui, pane, app, [...list, ...(pane.touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }]), { id: 'back', say: 'Back', do: () => app.go(app.data?.from ?? 'title') }], { x: I.x, y, w: Math.min(I.w, 860), h: Math.max(tall * 3, I.b - y - foot), scale: 1 });
    words(pane, 'In the air, Hit drives you down onto the brush. Jump as you land and you go higher.', I.x, I.b - pane.size('small') * 1.2, { size: 'small', max: I.w, lines: 2 });
    if (!app.waiting && (ui.back || ui.swiped === 'right')) app.go(app.data?.from ?? 'title');
  },
  over(ui, pane, app) {
    const { ctx, w, h } = pane, I = pane.inner, r = app.data ?? {}, up = pane.place === 'phone-up', side = pane.place === 'phone-side', t = app.show?.t ?? 0; veil(pane, 'rgba(10,120,150,0.12)', 'rgba(6,40,80,0.78)');
    const big = Math.min(pane.size('huge') * (side ? 0.8 : 1), I.w / 5.4); words(pane, r.won ? "He's out!" : 'Over', up ? w / 2 : I.x, I.y + big, { size: big, align: up ? 'center' : 'left', max: I.w });
    const things = [['Time', clock(r.clock ?? r.seconds ?? 0), r.record ? 'Your best!' : r.was?.time ? `Best ${clock(r.was.time)}` : r.from ? `From ${AREAS[r.from].name}` : ''], ['Ducks', `${r.ducks ?? 0} of 12`, r.ducks >= 12 ? 'All of them!' : 'They sit up high'], ['Dunked', r.dunks ? `${r.dunks} time${r.dunks > 1 ? 's' : ''}` : 'Never!', r.dunks ? 'Can you stay dry?' : 'Dry as a bone'], ['Longest run', `${r.best ?? 0} in a row`, '']];
    const px = pane.size('body'), y0 = I.y + big * (side ? 1.35 : 1.6), lh = px * (up ? 2.5 : side ? 1.62 : 2.05); things.forEach(([a, b, c], i) => { const y = y0 + i * lh + px, x = I.x; words(pane, a, x, y, { size: 'small', color: '#bff8f4' }); words(pane, b, x + (up ? I.w * 0.33 : px * 7), y, { size: px * 1.25, max: I.w * 0.4 }); if (c) words(pane, c, up ? x + I.w * 0.33 : x + px * 16, y + (up ? px * 1.05 : 0), { size: 'small', color: i === 0 && r.record ? '#ffe34d' : WHITE, max: up ? I.w * 0.62 : I.w - px * 16 }); });
    let y = y0 + 4 * lh + px * 0.7; if (r.won && !r.was?.won && !side) { words(pane, 'New: Boiling water, on the title screen', I.x, y + px * 0.5, { color: '#ffe34d', max: I.w }); y += px * 1.6; }
    ui.begin('over', { first: 'again' }); rows(ui, pane, app, [{ id: 'again', say: 'Again', do: () => app.play({ options: { from: 0, boiling: !!r.boiling } }) }, { id: 'quit', say: 'Leave', do: () => app.quit() }], { x: I.x, y, w: Math.min(I.w, 420), h: I.b - y }); void ctx; void h; void t;
  },
};
