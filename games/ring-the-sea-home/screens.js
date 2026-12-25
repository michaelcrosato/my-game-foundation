// Words straight on the picture. The one you are on is yellow, with a bell beside it.
import { placeOf, seaAt, clamp, PLACES } from './places.js';
import { TRICKS } from './rules.js';


const WHITE = '#ffffff', GOLD = '#ffd21f', NAVY = '#0c2148', DIM = 'rgba(255,255,255,0.74)', MINT = '#9ff0d6';
const edge = (px, a = 0.62) => ({ color: `rgba(12,33,72,${a})`, width: Math.max(3, px * 0.2) });
const write = (pane, words, x, y, o = {}) => { const px = typeof o.size === 'number' ? o.size : pane.size(o.size ?? 'body'); return pane.text(words, x, y, { color: WHITE, edge: edge(px, o.dark), ...o }); };
const clockOf = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor((s * 10) % 10)}`, short = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---- what is remembered ----
const fresh = () => ({ places: PLACES.map(() => null), hints: 0 });
export const saved = (app) => (app.saved ??= app.store.load('flights', 1) ?? fresh());
export const best = (app, i) => saved(app).places[i];
const open = (app, i) => i === 0 || !!saved(app).places[i - 1]?.done;
const marks = (app, i) => { const r = saved(app).places[i]; return [!!r?.done, !!r?.quick, r ? r.floats.reduce((a, b) => a + b, 0) >= 3 : false, (r?.most ?? 0) >= 3]; };
const total = (app) => PLACES.reduce((n, _, i) => n + marks(app, i).filter(Boolean).length, 0);
const nextPlace = (app) => { const i = PLACES.findIndex((_, k) => !saved(app).places[k]?.done); return i < 0 ? 0 : i; };
/** Called when a play ends: keeps the best of it. */
export function record(app) {
  const r = app.data, w = app.match?.world; if (!r || r.place === undefined || r.kept) return; r.kept = true;
  const all = saved(app), was = all.places[r.place], now = was ?? { time: 0, done: false, quick: false, floats: [0, 0, 0], peal: 0, trace: null };
  r.before = was?.time || 0; r.firstTime = r.won && !was?.done;
  now.floats = now.floats.map((f, i) => f || w?.floats[i] || 0); now.peal = Math.max(now.peal, r.peal); r.mostBefore = now.most ?? 0; now.most = Math.max(r.mostBefore, r.most ?? 0);
  if (r.won) { r.record = !!was?.time && r.time < was.time; if (!now.time || r.time < now.time) { now.time = r.time; now.trace = app.show?.trace?.slice() ?? null; } now.done = true; now.quick ||= r.quick; }
  all.places[r.place] = now; app.store.save('flights', 1, all);
}

// ---- small drawings ----
function bell(c, x, y, s, fill, line = null, swing = 0) {
  c.save(); c.translate(x, y - s * 0.5); c.rotate(swing); c.beginPath(); c.moveTo(-s * 0.5, s * 0.78); c.quadraticCurveTo(-s * 0.36, s * 0.6, -s * 0.34, s * 0.28); c.quadraticCurveTo(-s * 0.3, -s * 0.02, 0, -s * 0.04); c.quadraticCurveTo(s * 0.3, -s * 0.02, s * 0.34, s * 0.28); c.quadraticCurveTo(s * 0.36, s * 0.6, s * 0.5, s * 0.78); c.closePath();
  if (line) { c.strokeStyle = line; c.lineWidth = s * 0.24; c.lineJoin = 'round'; c.stroke(); } if (fill) { c.fillStyle = fill; c.fill(); c.beginPath(); c.arc(0, s * 0.86, s * 0.13, 0, 7); c.fill(); } c.restore();
}
function mark(c, kind, x, y, s, on) {
  c.save(); c.lineWidth = s * 0.13; c.strokeStyle = on ? GOLD : 'rgba(255,255,255,0.55)'; c.fillStyle = on ? GOLD : 'rgba(12,33,72,0.35)';
  if (kind === 0) bell(c, x, y, s * 0.95, on ? GOLD : 'rgba(255,255,255,0.45)', 'rgba(12,33,72,0.6)');
  else if (kind === 1) { c.beginPath(); c.arc(x, y, s * 0.42, 0, 7); c.fill(); c.stroke(); c.strokeStyle = on ? NAVY : WHITE; c.beginPath(); c.moveTo(x, y - s * 0.25); c.lineTo(x, y); c.lineTo(x + s * 0.18, y + s * 0.1); c.stroke(); }
  else if (kind === 3) { c.lineCap = 'round'; for (const [w, col] of [[0.34, 'rgba(12,33,72,0.6)'], [0.17, on ? '#5fe0ff' : 'rgba(255,255,255,0.6)']]) { c.lineWidth = s * w; c.strokeStyle = col; c.beginPath(); c.moveTo(x - s * 0.44, y + s * 0.32); c.quadraticCurveTo(x - s * 0.3, y - s * 0.46, x + s * 0.1, y - s * 0.36); c.quadraticCurveTo(x + s * 0.38, y - s * 0.26, x + s * 0.24, y - s * 0.02); c.moveTo(x - s * 0.44, y + s * 0.34); c.lineTo(x + s * 0.44, y + s * 0.34); c.stroke(); } }
  else { c.beginPath(); c.arc(x, y, s * 0.42, 0, 7); c.fillStyle = on ? '#2fd6a4' : 'rgba(12,33,72,0.35)'; c.fill(); c.strokeStyle = on ? '#dffcf2' : 'rgba(255,255,255,0.55)'; c.stroke(); c.beginPath(); c.arc(x - s * 0.13, y - s * 0.14, s * 0.1, 0, 7); c.fillStyle = on ? WHITE : 'rgba(255,255,255,0.5)'; c.fill(); }
  c.restore();
}
/** A key or a button, drawn as one. Returns how wide it is. */
function cap(pane, prompt, x, y, s) {
  const c = pane.ctx, round = prompt.kind === 'pad' && prompt.text.length < 3, w = round ? s * 1.5 : Math.max(s * 1.5, pane.measure(prompt.text, s * 0.78) + s * 0.9);
  c.save(); c.fillStyle = NAVY; c.strokeStyle = WHITE; c.lineWidth = Math.max(2, s * 0.11); c.beginPath(); c.roundRect(x, y - s * 0.75, w, s * 1.5, round ? s * 0.75 : s * 0.34); c.fill(); c.stroke();
  if (!strokeOn(c, prompt.text, x + w / 2, y, s * 0.34)) pane.text(prompt.text, x + w / 2, y, { size: s * 0.78, color: WHITE, align: 'center', base: 'middle' }); c.restore(); return w;
}
const strokeOn = (c, t, x, y, r) => { if (!'✕○□△'.includes(t)) return false; c.strokeStyle = WHITE; c.lineWidth = r * 0.42; c.lineCap = 'round'; c.beginPath(); if (t === '✕') { c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); } else if (t === '○') c.arc(x, y, r * 1.1, 0, 7); else if (t === '□') c.rect(x - r, y - r, r * 2, r * 2); else { c.moveTo(x, y - r * 1.1); c.lineTo(x + r * 1.15, y + r * 0.9); c.lineTo(x - r * 1.15, y + r * 0.9); c.closePath(); } c.stroke(); return true; };
/** A line of words with buttons in it: ['Hold', { fold }, 'to drop'] */
function line(pane, app, parts, x, y, size, center, room = 0.94) {
  const seat = app.devices.seats[0], s = pane.size(size), gap = s * 0.42, wide = (p) => (typeof p === 'string' ? pane.measure(p, s) : (() => { const q = seat.prompt(p.act); return q.kind === 'pad' && q.text.length < 3 ? s * 1.5 : Math.max(s * 1.5, pane.measure(q.text, s * 0.78) + s * 0.9); })()), whole = parts.reduce((n, p) => n + wide(p) + gap, -gap), k = Math.min(1, (pane.inner.w * room) / whole); if (center) x = clamp(x, pane.inner.x + whole * k / 2, pane.inner.r - whole * k / 2);
  let at = center ? x - whole * k / 2 : x; for (const p of parts) { if (typeof p === 'string') { write(pane, p, at, y, { size: s * k, base: 'middle' }); at += (wide(p) + gap) * k; } else at += cap(pane, seat.prompt(p.act), at, y, s * k) + gap * k; }
}
/** Dusk down one side, so that words can be read over any sky. */
function shade(pane, app, deep = 0.66) {
  const c = pane.ctx, up = pane.place === 'phone-up', g = up ? c.createLinearGradient(0, pane.h, 0, 0) : c.createLinearGradient(0, 0, pane.w * 0.72, 0); g.addColorStop(0, `rgba(9,27,62,${deep + 0.2})`); g.addColorStop(up ? 0.72 : 0.55, `rgba(9,27,62,${deep * 0.72})`); g.addColorStop(1, `rgba(9,27,62,${up ? 0.25 : 0})`); c.fillStyle = g; c.fillRect(0, 0, pane.w, pane.h);
}
let ring = { id: null, t: 0 };
/** One choice: words, a bell when it is the one. */
function choice(ui, pane, app, id, words, x, y, w, h, size, opts = {}) {
  const it = ui.item(id, x, y, w, h, opts), px = typeof size === 'number' ? size : pane.size(size), c = pane.ctx;
  if (it.focus && ring.id !== `${app.screen}/${id}`) { if (ring.id?.startsWith(app.screen)) app.sound.play('move'); ring = { id: `${app.screen}/${id}`, t: app.env.performance.now() }; }
  const age = (app.env.performance.now() - ring.t) / 1000, sx = it.focus ? px * 1.15 : 0; if (it.focus) bell(c, x + px * 0.42, y + h / 2, px * 0.86, GOLD, 'rgba(12,33,72,0.75)', Math.sin(age * 11) * 0.5 * Math.exp(-age * 1.5) + Math.sin(age * 2.2) * 0.07);
  write(pane, words, x + sx, y + h / 2, { size: px, base: 'middle', color: opts.off ? 'rgba(255,255,255,0.5)' : it.focus ? GOLD : WHITE, max: w - sx - (opts.keep ?? 0) });
  if (it.pick) app.sound.play('pick'); return it;
}
function choices(ui, pane, app, rows, x, bottom, size, w = null) { const s = pane.size(size), h = Math.max(pane.touch ? 46 : 0, s * 1.55), wide = w ?? Math.min(pane.inner.w, s * 11); rows.forEach(([id, words, go], i) => { if (choice(ui, pane, app, id, words, x, bottom - (rows.length - i) * h, wide, h, size).pick) go(); }); return bottom - rows.length * h; }
const box = (pane) => { const I = pane.inner, up = pane.place === 'phone-up'; return { I, up, w: up ? I.w : Math.min(I.w * (pane.place === 'far' ? 0.5 : 0.56), 860), far: pane.place === 'far' }; };

// ---- the screens ----
let waveX = 0;
export const screens = {
  loading(ui, pane, app) {
    const c = pane.ctx, { part, say } = app.loading, g = c.createLinearGradient(0, 0, 0, pane.h); g.addColorStop(0, '#3d8fd0'); g.addColorStop(1, '#f3e6cb'); c.fillStyle = g; c.fillRect(0, 0, pane.w, pane.h); waveX += 0.05; const y = pane.h * (1 - part * 0.42);
    c.fillStyle = '#2aa3b0'; c.beginPath(); c.moveTo(0, pane.h); for (let x = 0; x <= pane.w + 12; x += 12) c.lineTo(x, y + Math.sin(x * 0.02 + waveX) * 7); c.lineTo(pane.w, pane.h); c.fill();
    write(pane, 'Ring the Sea Home', pane.w / 2, pane.h * 0.4, { size: 'huge', align: 'center', max: pane.inner.w }); write(pane, say, pane.w / 2, pane.h * 0.4 + pane.size('huge') * 0.9, { align: 'center', max: pane.inner.w });
  },
  title(ui, pane, app) {
    const { I, up, far } = box(pane), n = nextPlace(app), done = total(app), c = pane.ctx; ui.begin('title', { first: 'play' });
    const g = c.createLinearGradient(0, pane.h, 0, pane.h * (up ? 0.5 : 0.45)); g.addColorStop(0, 'rgba(9,27,62,0.36)'); g.addColorStop(1, 'rgba(9,27,62,0)'); c.fillStyle = g; c.fillRect(0, 0, pane.w, pane.h);
    const rows = [['play', done ? 'Go on' : 'Start', () => app.play({ options: { place: n } })], ['places', 'Places', () => app.go('places')], ['settings', 'Settings', () => app.go('settings', { from: 'title' })], ['controls', 'Controls', () => app.go('controls', { from: 'title' })]];
    if (!done) rows.splice(1, 1);
    const s = pane.size(pane.place === 'phone-side' ? 'body' : 'big'), top = choices(ui, pane, app, rows, I.x, I.b, pane.place === 'phone-side' ? 22 : 'big', Math.min(I.w, s * 9));
    if (far || !up) { const line2 = done ? `${PLACES[n].name}. ${done} of 16 marks` : 'The sea has gone out. Ring the bells to call it home.'; write(pane, line2, I.r, I.b - pane.size('body') * 0.5, { align: 'right', max: I.w * 0.56, size: 'body' }); }
    else write(pane, done ? `${done} of 16 marks` : 'The sea has gone out. Ring the bells to call it home.', I.x, top - pane.size('body') * 1.9, { max: I.w, lines: 2 });
    if (app.sound.waiting && app.devices.pads.size) write(pane, 'Press any key once for sound', I.r, I.b - pane.size('body') * 2, { size: 'small', align: 'right', color: DIM });
  },
  places(ui, pane, app) {
    const { I, up, w } = box(pane); shade(pane, app); ui.begin('places', { first: `p${nextPlace(app)}` }); const s = pane.size('big'), head = pane.place === 'phone-side' ? s * 1.1 : s * 1.5; write(pane, 'Places', I.x, I.y + s, { size: pane.place === 'phone-side' ? 'big' : s * 1.35 });
    const backH = pane.touch ? 48 : s * 1.4, y0 = I.y + head + s * 0.5, tall = Math.min((I.b - backH - y0 - 8) / 4, s * (up ? 4 : 3.1));
    PLACES.forEach((p, i) => { const can = open(app, i), y = y0 + i * tall, r = saved(app).places[i], b = pane.size('body'), it = choice(ui, pane, app, `p${i}`, p.name, I.x, y, w, tall - 4, Math.min(s, tall * 0.42), { off: !can, keep: b * 6.9 }); if (it.pick) app.play({ options: { place: i } });
      const px = Math.min(b * 1.35, tall * 0.5), under = can ? null : `Bring the sea home to ${PLACES[i - 1].name}`; if (can) for (let k = 0; k < 4; k++) mark(pane.ctx, k, I.x + w - px * (3.75 - k * 1.15), y + tall * (r?.time ? 0.32 : 0.45), px, marks(app, i)[k]);
      if (r?.time) write(pane, short(r.time), I.x + w - px * 2.05, y + tall * 0.76, { size: 'small', align: 'center', base: 'middle' }); if (under && tall > b * 2.3) write(pane, under, I.x, y + tall * 0.86, { size: 'small', color: DIM, max: w, base: 'middle' }); });
    if (choice(ui, pane, app, 'back', 'Back', I.x, I.b - backH, w * 0.5, backH, 'body').pick || ui.back) app.go('title');
  },
  play(ui, pane, app, dt) { hud(pane, app, dt); touches(pane, app); },
  pause(ui, pane, app) {
    const { I } = box(pane); shade(pane, app); ui.begin('pause', { first: 'on' }); const side = pane.place === 'phone-side', s = side ? pane.size('big') : pane.size('big') * 1.5; write(pane, 'Paused', I.x, I.y + s, { size: s });
    if (app.notice) write(pane, app.notice, I.x, I.y + s * 2.1, { max: I.w * 0.7, lines: 3 });
    choices(ui, pane, app, [['on', 'Fly on', () => app.resume()], ['again', 'Start this place again', () => app.again()], ['settings', 'Settings', () => app.go('settings', { from: 'pause' })], ['controls', 'Controls', () => app.go('controls', { from: 'pause' })], ['leave', 'Leave', () => app.quit()]], I.x, I.b, side ? 21 : 'big', Math.min(I.w, 640)); if (ui.back) app.resume();
  },
  settings(ui, pane, app) {
    const { I, w } = box(pane), from = app.data?.from ?? 'title', c = pane.ctx; shade(pane, app); ui.begin('settings'); const s = pane.size('big'), b = pane.size('body'), h = Math.max(pane.touch ? 46 : 0, b * 1.85), wide = pane.place === 'phone-up' ? I.w : Math.min(I.w * 0.66, 900); write(pane, 'Settings', I.x, I.y + s, { size: pane.place === 'phone-side' ? 'big' : s * 1.35 });
    const y0 = I.y + s * 1.9, rows = app.settingRows().map((r) => ({ ...r, do: (v) => { app.set(r.id, v); app.sound.play('move'); } })); rows.push({ id: 'back', say: 'Back', do: () => app.go(from) });
    const seen = ui.list(rows, { x: I.x, y: y0, w: wide, h: I.b - y0, tall: h, gap: 2 }, (r, it, at) => { const mid = at.y + at.h / 2, px = b; if (it.focus) bell(c, at.x + px * 0.42, mid, px * 0.86, GOLD, 'rgba(12,33,72,0.75)'); const tint = it.focus ? GOLD : WHITE; write(pane, r.say, at.x + px * 1.25, mid, { base: 'middle', color: tint, max: at.w * 0.5 - px * 1.3 }); if (r.id === 'back') return;
      if (r.options) write(pane, r.options.find((o) => o.value === r.value)?.say ?? String(r.value), at.x + at.w * 0.53, mid, { base: 'middle', color: tint, max: at.w * 0.46 }); else { const x = at.x + at.w * 0.53, L = at.w * 0.44, t = (r.value - r.min) / (r.max - r.min); c.lineCap = 'round'; c.lineWidth = px * 0.5; c.strokeStyle = 'rgba(12,33,72,0.6)'; c.beginPath(); c.moveTo(x, mid); c.lineTo(x + L, mid); c.stroke(); c.lineWidth = px * 0.24; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(x, mid); c.lineTo(x + L, mid); c.stroke(); c.strokeStyle = tint; c.beginPath(); c.moveTo(x, mid); c.lineTo(x + L * t, mid); c.stroke(); c.fillStyle = tint; c.beginPath(); c.arc(x + L * t, mid, px * 0.4, 0, 7); c.fill(); } });
    more(pane, seen, I.x + wide, y0, I.b); if (ui.back) app.go(from);
  },
  controls(ui, pane, app) {
    const { I } = box(pane), from = app.data?.from ?? 'title', c = pane.ctx, touch = pane.touch; shade(pane, app); ui.begin('controls'); const s = pane.size('big'), b = pane.size('body'), h = Math.max(touch ? 50 : 0, b * 2.3), wide = pane.place === 'phone-up' ? I.w : Math.min(I.w * 0.8, 1100); write(pane, 'Controls', I.x, I.y + s, { size: pane.place === 'phone-side' ? 'big' : s * 1.35 });
    const y0 = I.y + s * 2; let rows;
    if (touch) rows = [{ id: 't1', say: 'Left thumb steers. A small push drifts, a full push carves.', words: true }, { id: 't2', say: 'Hold Dive to fold your wings and drop. Let go to swoop.', words: true }, { id: 't3', say: 'Swoop, skim and bank hard and the water follows you. Bring it to a bell for a bigger wave.', words: true }]; else rows = [...app.controlRows().map((r) => ({ ...r, id: r.name })), { id: 'reset', say: 'Put the buttons back', do: () => app.resetButtons() }];
    rows = rows.map((r) => ({ ...r, do: r.do ?? (r.canChange ? () => app.rebind(r.name) : () => {}) })); rows.push({ id: 'back', say: 'Back', do: () => app.go(from) });
    const seen = ui.list(rows, { x: I.x, y: y0, w: wide, h: I.b - y0, tall: touch ? Math.max(h, b * 2.9) : h, gap: 2 }, (r, it, at) => { const mid = at.y + at.h / 2, tint = it.focus ? GOLD : WHITE; if (it.focus) bell(c, at.x + b * 0.42, mid, b * 0.86, GOLD, 'rgba(12,33,72,0.75)'); write(pane, r.say, at.x + b * 1.25, r.words ? mid - b * 0.6 : mid, { base: 'middle', color: tint, max: r.words ? at.w - b * 1.4 : r.name ? at.w * 0.44 : at.w * 0.9, lines: r.words ? 2 : 1 }); if (!r.name) return;
      if (app.waiting === r.name) { write(pane, 'Press a key or button', at.x + at.w * 0.48, mid, { base: 'middle', color: GOLD, max: at.w * 0.5 }); return; } write(pane, r.keys.join('  ') || '', at.x + at.w * 0.48, mid, { base: 'middle', max: at.w * 0.32 }); r.pad.slice(0, 2).reduce((x, t) => x + cap(pane, { kind: 'pad', text: t }, x, mid, b * 0.94) + b * 0.4, at.x + at.w * 0.8); });
    more(pane, seen, I.x + wide, y0, I.b); if (ui.back && !app.waiting) app.go(from);
  },
  over(ui, pane, app) {
    const r = app.data ?? {}, i = r.place ?? 0, p = PLACES[i], { I, up, far } = box(pane), side = pane.place === 'phone-side', b = pane.size('body'), s = pane.size('big'); shade(pane, app, 0.5); ui.begin('over', { first: 'go' });
    const all = r.won && i === 3 && r.firstTime, title = r.won ? (all ? 'Every bell. The sea is home for good.' : 'The sea is home') : r.why === 'wave' ? 'The sea got there first' : r.won === false ? "The sea couldn't find the way" : 'The sea is home', wide = up ? I.w : Math.min(I.w * 0.62, 960);
    const big = side ? s : s * (far ? 1.8 : 1.45), got = write(pane, title, I.x, I.y + big * (up ? 1.2 : 0.95), { size: big, max: wide, lines: 2, gap: 1.05 }); let y = I.y + big * (up ? 1.2 : 0.95) + got.h + (side ? 0 : b * 0.6);
    const lines = [[0, r.won ? `All ${r.of ?? ''} bells`.replace('  ', ' ') : `${r.bells ?? 0} of ${r.of ?? 0} bells`, !!r.won], [1, r.won ? `${clockOf(r.time ?? 0)}${r.quick ? ', quick' : `, quick is ${short(p.par)}`}` : `Quick is ${short(p.par)}`, !!r.quick], [2, `${(best(app, i)?.floats ?? [0, 0, 0]).reduce((a, q) => a + q, 0)} of 3 glass floats`, (best(app, i)?.floats ?? [0]).reduce((a, q) => a + q, 0) >= 3], [3, (best(app, i)?.most ?? 0) >= 3 ? `${best(app, i).most} bells with one wave` : '3 bells with one wave', (best(app, i)?.most ?? 0) >= 3]];
    const m = side ? b * 1.15 : b * 1.35; lines.forEach(([k, words, on], n) => { const x = side ? I.x + (n % 2) * wide * 0.6 : I.x, yy = side ? y + (n >> 1) * m * 1.4 : y + n * m * 1.5; mark(pane.ctx, k, x + m * 0.5, yy, m, on); write(pane, words, x + m * 1.35, yy, { base: 'middle', color: on ? WHITE : DIM, max: side ? wide * 0.5 : wide - m * 1.5 }); }); y += side ? m * 2.8 : m * 6;
    const whole = r.won && r.peal >= r.of, burst = (r.most ?? 0) > 1 && r.most > (r.mostBefore ?? 0), extra = burst ? `One wave rang ${r.most} bells${r.mostBefore > 1 ? ', your most yet' : ''}!` : whole ? 'Every bell in one peal!' : r.record ? `Your best yet, ${(r.before - r.time).toFixed(1)} seconds quicker` : r.won && r.quick && best(app, i)?.peal < r.of ? `Best peal: ${best(app, i).peal}. Can you ring all ${r.of} as one?` : r.before && r.won ? `Your best is ${clockOf(r.before)}. It flies with you next time` : r.won ? 'Next time this flight goes with you, as a ghost' : r.peal > 2 ? `Best peal: ${r.peal} bells` : 'Fly low, swoop and bank: the more water you bring, the bigger the wave.';
    write(pane, extra, I.x, y + (side ? b * 0.3 : b * 0.2), { color: r.record || whole || burst ? GOLD : MINT, base: 'middle', max: wide, lines: up ? 2 : 1 });
    const next = r.won && i < 3 ? ['go', PLACES[i + 1].name, () => app.play({ options: { place: i + 1 } })] : null, again = [next ? 'again' : 'go', r.won ? 'Fly it again' : 'Try again', () => app.again()];
    if (next) next[1] = `On to ${PLACES[i + 1].name}`; choices(ui, pane, app, [...(next ? [next] : []), again, ['leave', 'Leave', () => app.quit()]], I.x, I.b, side ? 21 : 'big', Math.min(I.w, 760));
  },
};
function more(pane, seen, x, top, bottom) { if (seen.to < seen.count) write(pane, 'More below', x, bottom - 2, { size: 'small', align: 'right', color: DIM }); }

// ---- in play ----
const H = { hint: 0, t: 0, used: 0, show: 0, name: 9, last: null };
const TELL = ['Hold to fold and drop, let go to swoop', 'Warm wind climbs beside the tall rocks', 'Fly down the inside of the old ships', 'Stay ahead of the wave. The air in front of it lifts you.'];
/** Where a place in the world is on the screen. */
function onto(pane, cam, x, y, z) { const e = cam.matrixWorldInverse.elements, vz = e[2] * x + e[6] * y + e[10] * z + e[14], f = 1 / Math.tan(cam.fov * Math.PI / 360), k = f / Math.max(0.5, -vz); return [pane.w / 2 * (1 + (e[0] * x + e[4] * y + e[8] * z + e[12]) * k / cam.aspect), pane.h / 2 * (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) * k), pane.h / 2 * k]; }
const T = { fill: 0, at: -9, n: 0, x: 0, y: 0, full: 0, pour: 0, from: 0 };
/** The water she has with her, as a curve beside her that fills, and the name of what she just did. */
function water(pane, app, w, dt) {
  const cam = app.show?.camera, p = app.show?.bird?.root.position; if (!cam || !p) return; const c = pane.ctx, [bx, by, one] = onto(pane, cam, p.x, p.y, p.z), b = pane.size('body'), R = clamp(one * 2.1, b * 2.6, Math.min(pane.w * 0.3, pane.h * 0.2)), ease = 1 - Math.exp(-dt * 14);
  if (T.w !== w) Object.assign(T, { w, fill: 0, x: bx, y: by, n: w.trick?.n ?? 0, at: -9, full: 0, pour: 9 }); T.x += (bx - T.x) * ease; T.y += (by - T.y) * ease; T.pour += dt;
  if (w.b.tow < T.fill - 0.12) { T.from = T.fill; T.pour = 0; } T.fill += (w.b.tow - T.fill) * (1 - Math.exp(-dt * 10)); T.full = w.b.tow >= 1 ? T.full + dt : 0;
  if ((w.trick?.n ?? 0) !== T.n) { T.n = w.trick.n; T.at = w.time; T.say = TRICKS[w.trick.kind]; }
  if (T.fill > 0.03 && !w.over) { const a0 = 0.55, a1 = -0.55, th = Math.max(4, b * 0.3), full = T.full > 0, arc = (from, to, col, wide) => { c.beginPath(); c.arc(T.x, T.y, R, from, to, true); c.strokeStyle = col; c.lineWidth = wide; c.stroke(); };
    c.save(); c.lineCap = 'round'; arc(a0, a1, 'rgba(12,33,72,0.55)', th * 1.75); arc(a0, a1, 'rgba(255,255,255,0.28)', th * 0.8); arc(a0, a0 + (a1 - a0) * T.fill, full ? (Math.sin(T.full * 13) > 0 ? '#ffffff' : '#8df0ff') : '#3fd2f5', th * (full ? 1.25 : 1)); c.restore(); }
  const age = w.time - T.at; if (T.say && age >= 0 && age < 1.1 && !w.over) { c.save(); c.globalAlpha = clamp(age * 12) * clamp((1.1 - age) * 3); const big = /!/.test(T.say), s = b * (big ? 1.25 : 1) * (1 + 0.35 * Math.max(0, 1 - age * 8)), x = Math.min(T.x + R * 1.08 + b * 0.3, pane.inner.r - pane.measure(T.say, s)); write(pane, T.say, x, T.y - age * b * 0.9, { size: s, base: 'middle', color: '#bff4ff' }); c.restore(); }
}
function hud(pane, app, dt) {
  const w = app.match?.world; if (!w) return; const P = placeOf(w.place), I = pane.inner, c = pane.ctx, far = pane.place === 'far', b = pane.size('body'), seat = app.devices.seats[0], touch = pane.touch, cam = app.show?.camera;
  if (H.last !== w) { H.last = w; H.name = w.time; H.step = saved(app).hints ? 9 : 0; H.used = 0; } H.name = Math.max(H.name + dt, w.time - 0.4); const over = !!w.over;
  // the bells, filling
  const n = P.bells.length, s = far ? b * 0.92 : Math.min(17, (pane.w - I.x - 76) / n / 1.28); let x = I.x + s * 0.6; for (let i = 0; i < n; i++) { const on = i < w.count, pop = on && i === w.count - 1 ? Math.max(0, 1 - w.since * 2.4) : 0; bell(c, x, I.y + s * 0.62, s * (1 + pop * 0.7), on ? GOLD : 'rgba(255,255,255,0.5)', 'rgba(12,33,72,0.6)', pop * Math.sin(w.since * 24) * 0.6); x += s * 1.28; }
  const ty = far ? I.y + b * 0.62 : I.y + s * 2.35; write(pane, clockOf(w.time), far ? I.r : I.x, ty, { align: far ? 'right' : 'left', base: 'middle', size: far ? 'big' : 'body' });
  if (w.peal > 1 && w.since < app.numbers.peal && !over) { const left = 1 - w.since / app.numbers.peal, py = far ? I.y + b * 2.5 : ty, px = far ? I.x : I.x + b * 4.4, q = write(pane, `Peal of ${w.peal}`, px, py, { color: GOLD, base: 'middle', size: far ? b * (1.1 + Math.min(0.7, w.peal * 0.06)) : 'body' }); c.lineCap = 'round'; c.lineWidth = Math.max(3, b * 0.17); c.strokeStyle = 'rgba(12,33,72,0.55)'; const ly = py + q.size * 0.75; c.beginPath(); c.moveTo(px, ly); c.lineTo(px + q.w, ly); c.stroke(); c.strokeStyle = GOLD; c.beginPath(); c.moveTo(px, ly); c.lineTo(px + q.w * left, ly); c.stroke(); }
  if (P.wave && !over) {                                     // how far the sea has got, and you
    const L = far ? pane.w * 0.24 : Math.min(200, pane.w * 0.42), up = pane.place === 'phone-up', x0 = up ? I.x : pane.w / 2 - L / 2, y0 = up ? I.y + s * 4.4 : I.y + b * 0.6, k = (z) => x0 + L * clamp((z - P.wave.from) / (P.wave.to - P.wave.from)), wx = k(w.sea.z), close = clamp(1 - (P.wave.to - w.sea.z) / 160);
    c.lineCap = 'round'; c.lineWidth = b * 0.42; c.strokeStyle = 'rgba(12,33,72,0.55)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + L, y0); c.stroke(); c.lineWidth = b * 0.24; c.strokeStyle = close > 0 && Math.sin(w.time * 9) > 0 ? '#ffffff' : '#58c8e6'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(wx, y0); c.stroke(); c.beginPath(); c.moveTo(wx - b * 0.7, y0 + b * 0.12); c.quadraticCurveTo(wx, y0 - b * 0.9, wx + b * 0.55, y0 - b * 0.5); c.quadraticCurveTo(wx + b * 0.1, y0 - b * 0.35, wx + b * 0.2, y0 + b * 0.12); c.fillStyle = '#e9fbff'; c.fill();
    c.fillStyle = GOLD; c.beginPath(); c.moveTo(x0 + L + b * 0.1, y0 - b * 0.1); c.lineTo(x0 + L + b * 0.6, y0 - b * 0.6); c.lineTo(x0 + L + b * 1.1, y0 - b * 0.1); c.lineTo(x0 + L + b * 1.1, y0 + b * 0.4); c.lineTo(x0 + L + b * 0.1, y0 + b * 0.4); c.closePath(); c.fill(); c.fillStyle = WHITE; c.beginPath(); c.arc(k(w.b.z), y0, b * 0.2, 0, 7); c.fill();
  }
  if (!app.demo) water(pane, app, w, dt);
  // several bells with one wave
  { const most = w.sea.rings.reduce((m, r) => Math.max(m, r.first ? r.got : 0), 0); if (most > 1 && !over) { H.wave = Math.max(most, H.wave ?? 0); H.waveAt = w.time; } if (H.wave && w.time - H.waveAt < 1.6 && w.time >= H.waveAt) write(pane, `${H.wave} bells with one wave!`, pane.w / 2, pane.h * (pane.place === 'phone-up' ? 0.2 : 0.17), { size: 'big', align: 'center', base: 'middle', color: GOLD, max: I.w }); else H.wave = 0; }
  // where the next bell is
  if (cam && !over) { const near = w.aim >= 0 && !w.rung[w.aim] ? { q: P.bells[w.aim], d: Math.hypot(P.bells[w.aim].x - w.b.x, P.bells[w.aim].y - w.b.y, P.bells[w.aim].z - w.b.z) } : null;
    if (near) { const e = cam.matrixWorldInverse.elements, y = Math.max(near.q.y, P.wave && near.q.kind === 'buoy' ? seaAt(w.sea, near.q.x, near.q.z) + 3.4 : -99) + 5.4, q = near.q, vx = e[0] * q.x + e[4] * y + e[8] * q.z + e[12], vy = e[1] * q.x + e[5] * y + e[9] * q.z + e[13], vz = e[2] * q.x + e[6] * y + e[10] * q.z + e[14], f = 1 / Math.tan(cam.fov * Math.PI / 360), behind = vz > -1, sx = (vx * f / cam.aspect) / Math.max(1, -vz), sy = (vy * f) / Math.max(1, -vz), inside = !behind && Math.abs(sx) < 0.86 && Math.abs(sy) < 0.8, r = b * 0.62;
      const px0 = pane.w / 2, py0 = pane.h / 2; let px, py, turn;
      if (inside) { px = px0 + sx * px0; py = py0 - sy * py0 - b * 0.5; turn = Math.PI / 2; } else { let ax = behind ? vx : sx * cam.aspect, ay = behind ? Math.min(vy, 0) * 0.3 : sy; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l; const ex = px0 - Math.max(I.x, r * 2) - r * 1.4, ey = py0 * (touch ? 0.42 : 0.66), k = 1 / Math.max(Math.abs(ax) / ex, Math.abs(ay) / ey); px = px0 + ax * k; py = py0 - ay * k; turn = Math.atan2(-ay, ax); }
      if (!inside || near.d > 24) { c.save(); c.translate(px, py); c.rotate(turn); c.beginPath(); c.moveTo(r, 0); c.lineTo(-r * 0.55, r * 0.85); c.lineTo(-r * 0.2, 0); c.lineTo(-r * 0.55, -r * 0.85); c.closePath(); c.lineJoin = 'round'; c.lineWidth = r * 0.42; c.strokeStyle = 'rgba(12,33,72,0.7)'; c.stroke(); c.fillStyle = GOLD; c.fill(); c.restore(); } } }
  // the place's name, and the one thing to know
  // on a phone nothing is written over the middle of the view: it stands by the thumb that needs it, or up under the bells
  const up2 = pane.place === 'phone-up', LT = touch ? app.devices.touch.layout : null, low = touch ? (up2 ? pane.h * 0.165 : I.b - b * 0.7) : pane.h * 0.93, room = touch && !up2 ? 0.46 : 0.94, by = (o, parts) => (o ? line(pane, app, parts, o.x, o.y - o.r - b * 1.15, 'body', true, up2 ? 0.6 : 0.4) : line(pane, app, parts, pane.w / 2, low, 'body', true, room));
  if (app.demo) { write(pane, 'Press anything', pane.w / 2, I.b - b * 0.5, { align: 'center', base: 'middle' }); return; }
  if (over) { const r = app.match.result; write(pane, r?.won ? 'The sea is coming home!' : r?.why === 'wave' ? 'The sea is here' : 'The light has gone', pane.w / 2, pane.h * 0.24, { size: 'huge', align: 'center', base: 'middle', max: I.w }); return; }
  if (H.name < 3.6) { c.save(); c.globalAlpha = clamp(H.name * 3) * clamp((3.6 - H.name) * 2); const ny = pane.h * (up2 ? 0.25 : touch ? 0.2 : 0.16); write(pane, P.name, pane.w / 2, ny, { size: 'huge', align: 'center', base: 'middle', max: I.w }); write(pane, P.hour, pane.w / 2, ny + pane.size('huge') * 0.85, { align: 'center', base: 'middle' }); c.restore(); }
  if (w.place > 0) { if (H.name > 1 && H.name < 7) write(pane, TELL[w.place], pane.w / 2, up2 && P.wave ? pane.h * 0.335 : low, { align: 'center', base: up2 ? 'middle' : 'bottom', max: I.w * room, lines: 2 }); return; }
  // the first flight teaches itself, one line at a time, each until it has been done
  if (w.b.held > 0.2) H.dived = w; if (H.step === 0) { H.used += Math.abs(w.b.turn) > 0.5 ? dt : 0; if (H.used > 0.5 || w.count > 1) { H.step = 1; H.used = 0; } if (touch) by(LT.sticks[0], ['Steer']); else by(null, [{ act: 'steer' }, 'to steer']); }
  else if (H.step === 1 && !w.count) { if (w.b.tow > 0.55 || w.time > 12) by(null, [w.b.tow > 0.55 ? 'Now bring the water to a bell' : 'Follow the yellow arrow to a bell']); }
  else if (H.step === 1 && w.count > 0) { if (H.dived === w) { H.step = w.b.held ? 2 : 3; H.used = 0; } if (touch) by(LT.buttons[0], ['Hold to drop']); else by(null, ['Hold', { act: 'fold' }, 'to fold and drop']); }
  else if (H.step === 2) { by(touch ? LT.buttons[0] : null, ['Let go to swoop']); if (!w.b.held && w.b.swoop < 0.02 && (H.used += dt) > 1) { H.step = 3; H.used = 0; } }
  else if (H.step === 3) { H.used += dt; by(null, ['Swoop, skim and bank hard: the water follows you']); if (w.b.tow > 0.5 || H.used > 14) { H.step = 4; H.used = 0; H.had = w.count; } }
  else if (H.step === 4) { H.used += dt; by(null, ['Now bring the water to a bell']); if (w.count > H.had || H.used > 9) { H.step = 9; saved(app).hints = 1; app.store.save('flights', 1, saved(app)); } }
}
function touches(pane, app) {
  if (!pane.touch || app.demo || app.match?.world.over) return; const c = pane.ctx, L = app.devices.touch.layout; c.save();
  for (const s of L.sticks) { c.lineWidth = 3; c.strokeStyle = `rgba(255,255,255,${s.held ? 0.85 : 0.5})`; c.fillStyle = 'rgba(12,33,72,0.18)'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); c.stroke(); c.fillStyle = s.held ? GOLD : 'rgba(255,255,255,0.75)'; c.beginPath(); c.arc(s.x + (s.dx ?? 0) * s.r * 0.7, s.y + (s.dy ?? 0) * s.r * 0.7, s.r * 0.36, 0, 7); c.fill(); }
  for (const q of L.buttons) { c.lineWidth = 3; c.strokeStyle = q.held ? GOLD : 'rgba(255,255,255,0.8)'; c.fillStyle = q.held ? 'rgba(255,210,31,0.45)' : 'rgba(12,33,72,0.35)'; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); c.stroke(); pane.text(q.say, q.x, q.y, { size: 18, color: WHITE, align: 'center', base: 'middle', max: q.r * 1.8 }); }
  const p = L.pause; if (p) { c.strokeStyle = 'rgba(12,33,72,0.55)'; c.lineCap = 'round'; for (const [w, col] of [[9, 'rgba(12,33,72,0.55)'], [5, WHITE]]) { c.lineWidth = w; c.strokeStyle = col; for (const o of [-5, 5]) { c.beginPath(); c.moveTo(p.x + o, p.y - 8); c.lineTo(p.x + o, p.y + 8); c.stroke(); } } }
  c.restore();
}
