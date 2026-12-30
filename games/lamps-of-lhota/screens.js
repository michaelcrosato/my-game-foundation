// Every screen is words snipped out of a newspaper and pasted: straight on the evening, or on the black page of an album.
import { strokeSymbol } from '../../base/index.js';
import { BENDS, COUNT, GAP, HEAD } from './track.js';
import { GO, LAPS, WHO } from './rules.js';

const INK = '#1d1c1e', CARD = '#efe5cf', DIM = '#cfc5b0', PAGE = '#17171a', LAMP = '#ffb24a', RED = '#a8321f';
const TINT = ['#e8503a', '#3aa6a0', '#e0b23c', '#d8799a', '#7fb158', '#8f8be0'];
const jag = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };     // the same crooked snips every frame
const seedOf = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
export const nth = (n) => ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][n] ?? `${n}th`;
export const clock = (s) => (s === null || s === undefined ? 'not in' : `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`);

/** A piece of paper cut with four or five snips. */
function piece(c, x, y, w, h, seed, paper = CARD, shadow = true) {
  const j = Math.min(9, h * 0.13), q = (k) => (jag(seed + k) - 0.5) * 2 * j, path = (dx, dy) => { c.beginPath(); c.moveTo(x + q(1) + dx, y + q(2) * 0.6 + dy); c.lineTo(x + w * (0.35 + jag(seed) * 0.3) + dx, y + q(3) * 0.5 - j * 0.3 + dy); c.lineTo(x + w + q(4) + dx, y + q(5) * 0.6 + dy); c.lineTo(x + w + q(6) + dx, y + h + q(7) * 0.6 + dy); c.lineTo(x + q(8) + dx, y + h + q(9) * 0.6 + dy); c.closePath(); };
  if (shadow) { c.fillStyle = 'rgba(0,0,0,0.42)'; path(h * 0.05, h * 0.08); c.fill(); }
  c.fillStyle = paper; path(0, 0); c.fill();
}
/** Words on a scrap. Returns the scrap's box. */
function scrap(pane, words, x, y, { size = 'body', paper = CARD, ink = INK, align = 'left', max = Infinity, seed = seedOf(words), pad = 0.42, lines = 1, wide = 0 } = {}) {
  const px = typeof size === 'number' ? size : pane.size(size), g = px * pad, fits = Math.min(max - g * 2, 1e5); let s = px;
  if (lines === 1) while (pane.measure(words, s) > fits && s > px * 0.7) s *= 0.96;
  const w = Math.max(wide, Math.min(fits, pane.measure(words, s)) + g * 2), rows = lines > 1 ? pane.rows(words, s, '', fits).length : 1, w2 = lines > 1 ? Math.max(...pane.rows(words, s, '', fits).map((r) => pane.measure(r, s))) + g * 2 : w, h = s * (1.24 * rows + 0.32), left = align === 'center' ? x - w2 / 2 : align === 'right' ? x - w2 : x;
  piece(pane.ctx, left, y, w2, h, seed, paper); pane.text(words, left + g, y + s * 1.14, { size: s, color: ink, max: fits + 1, lines, gap: 1.24 });
  return { x: left, y, w: w2, h };
}
/** A pencil ring, drawn twice round and not quite closed. */
function ring(c, b, seed, t = 1) {
  c.strokeStyle = LAMP; c.lineWidth = Math.max(2.5, b.h * 0.055); c.lineCap = 'round'; const X = b.x + b.w / 2, Y = b.y + b.h / 2, a = b.w / 2 + b.h * 0.34, d = b.h * 0.72; c.beginPath();
  for (let i = 0; i <= 44 * t; i++) { const k = i / 44, r = k * 11.6 + 2.5 + jag(seed), m = 1 + Math.sin(k * 9 + seed) * 0.03 + k * 0.04; c[i ? 'lineTo' : 'moveTo'](X + Math.cos(r) * a * m, Y + Math.sin(r) * d * m); } c.stroke();
}
const drawn = new Map();                                     // how far each ring has been drawn: it takes a moment, like a hand
const grow = (id, on, dt) => { const v = on ? Math.min(1, (drawn.get(id) ?? 0) + dt * 5.5) : 0; drawn.set(id, v); return v; };

/** The keys and buttons in a line, as little caps, between the words. parts: strings and { do: 'hold' } */
function line(pane, seat, parts, y, { size = 'body', paper = CARD, max = 1e5, x = pane.w / 2 } = {}) {
  let s = typeof size === 'number' ? size : pane.size(size); const c = pane.ctx;
  const laid = () => parts.map((p) => { if (typeof p === 'string') return { t: p, w: pane.measure(p, s) }; const q = seat.prompt(p.do), sym = q.kind === 'pad' && '✕○□△'.includes(q.text); return { cap: q, sym, w: q.kind === 'touch' ? pane.measure(q.text, s) : sym ? s * 1.45 : Math.max(s * 1.4, pane.measure(q.text, s * 0.8) + s * 0.7) }; });
  let L = laid(), gap = s * 0.3, w = L.reduce((n, p) => n + p.w + gap, -gap); while (w > max - s && s > 11) { s *= 0.95; L = laid(); gap = s * 0.3; w = L.reduce((n, p) => n + p.w + gap, -gap); }
  const h = s * 1.75, left = x - w / 2; piece(c, left - s * 0.55, y, w + s * 1.1, h, seedOf(parts.map((p) => p.do ?? p).join('')), paper); let at = left;
  for (const p of L) {
    if (p.t !== undefined) pane.text(p.t, at, y + s * 1.23, { size: s, color: INK });
    else if (p.cap.kind === 'touch') pane.text(p.cap.text, at, y + s * 1.23, { size: s, color: RED });
    else { c.fillStyle = INK; if (p.sym) { c.beginPath(); c.arc(at + p.w / 2, y + h / 2, s * 0.7, 0, 7); c.fill(); c.strokeStyle = CARD; c.lineWidth = s * 0.12; strokeSymbol(c, p.cap.text, at + p.w / 2, y + h / 2, s * 0.95); } else { c.fillRect(at, y + h / 2 - s * 0.68, p.w, s * 1.36); pane.text(p.cap.text, at + p.w / 2, y + h / 2 + s * 0.28, { size: s * 0.8, color: CARD, align: 'center' }); } }
    at += p.w + gap;
  }
}

/** The album's black page, from the left edge to `to`, its edge cut by hand. */
function page(pane, to) {
  const c = pane.ctx, { w, h } = pane; c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, w, h); c.fillStyle = PAGE; c.beginPath(); c.moveTo(0, 0); c.lineTo(to + 12, 0); c.lineTo(to - 9, h * 0.31); c.lineTo(to + 7, h * 0.64); c.lineTo(to - 5, h); c.lineTo(0, h); c.fill();
  if (to < w) { c.strokeStyle = 'rgba(239,229,207,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(to + 12, 0); c.lineTo(to - 9, h * 0.31); c.lineTo(to + 7, h * 0.64); c.lineTo(to - 5, h); c.stroke(); }
}
/** One thing a row, as strips. What doesn't fit scrolls with the choice. */
function strips(ui, pane, dt, rows, x, top, w, bottom, { size = 'body' } = {}) {
  const s = Math.min(pane.size(size), w * 0.062), tall = Math.max(s * 1.6, pane.place === 'far' ? 0 : 45), gap = pane.place === 'far' ? s * 0.62 : 6, room = Math.max(1, Math.floor((bottom - top + gap) / (tall + gap)));
  const at = Math.max(0, rows.findIndex((r) => r.id === ui.focus)), from = Math.max(0, Math.min(rows.length - room, at - Math.floor(room / 2)));
  rows.forEach((r, i) => {
    const y = top + (i - from) * (tall + gap), it = ui.item(r.id, x, y, w, tall, r); if (it.pick || it.changed) r.do?.(it.value);
    if (i < from || i >= from + room) return;
    const c = pane.ctx, lit = it.focus, ty = y + (tall - s * 1.6) / 2, wide = pane.measure(r.say, s) + s * 0.9, most = r.show ? w * 0.56 : w, b = scrap(pane, r.say, x + (lit ? s * 0.25 : 0), ty, { size: s, max: most, paper: lit ? CARD : DIM, seed: seedOf(r.id) });
    void wide; if (r.show) { const v = r.show(it.value ?? r.value), dial = r.value !== undefined && lit; if (r.value !== undefined && !r.options) { const bw = w * 0.3, bx = x + w - bw, part = ((it.value ?? r.value) - r.min) / (r.max - r.min); piece(c, bx, y + tall / 2 - s * 0.32, bw, s * 0.64, 7 + i, '#4a4640', false); if (part > 0.01) piece(c, bx, y + tall / 2 - s * 0.32, bw * part, s * 0.64, 7 + i, lit ? LAMP : DIM, false); } else pane.text(dial ? `‹ ${v} ›` : v, x + w - 4, y + tall / 2 + s * 0.34, { size: s * 0.92, color: lit ? LAMP : CARD, align: 'right', max: w * 0.41 }); }
    const k = grow(`r${r.id}`, lit, dt); if (k) ring(c, b, seedOf(r.id), k);
  });
  if (from > 0) pane.text('more above', x + w, top - 8, { size: 'small', color: DIM, align: 'right' }); if (from + room < rows.length) pane.text('more below', x + w, Math.min(pane.h - 6, top + room * (tall + gap) + pane.size('small') * 0.7), { size: 'small', color: DIM, align: 'right' });
}
const race = (app) => app.play({ options: { pace: app.settings.others } });
const sayOf = (r, v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${Math.round(v * 100)}%`);

let push = 0, turned = 0, time = 0, placeWas = 0, pop = 0, tip = { key: '', at: 0 };
export const screens = {
  loading(ui, pane, app) {
    const c = pane.ctx, I = pane.inner; c.fillStyle = PAGE; c.fillRect(0, 0, pane.w, pane.h); const s = pane.size('big');
    scrap(pane, 'Lamps of Lhota', I.x, I.y + s, { size: s }); pane.text(app.loading.say, I.x + 4, I.b - s * 1.4, { size: 'body', color: CARD, max: I.w }); piece(c, I.x, I.b - s * 0.8, I.w, s * 0.4, 3, '#3a3733', false); piece(c, I.x, I.b - s * 0.8, Math.max(8, I.w * app.loading.part), s * 0.4, 3, LAMP, false);
  },
  cannot(ui, pane, app) { const c = pane.ctx, I = pane.inner; c.fillStyle = PAGE; c.fillRect(0, 0, pane.w, pane.h); scrap(pane, 'The lamps won’t light', I.x, I.y + 20, { size: 'big', max: I.w }); pane.text(app.data?.why ?? 'It could not start.', I.x, pane.h * 0.5, { color: CARD, max: I.w, lines: 5 }); },
  title(ui, pane, app, dt) {
    const c = pane.ctx, I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side'; time += dt;
    // the name hangs from a chain and swings
    push *= 0.5 ** (dt / 0.9); const room = up ? I.w * 0.93 : Math.min(pane.w * 0.4, pane.h * 0.86), L = 100 * room / (pane.measure('LHOTA', 100) + 122), px = up ? pane.w * 0.5 : I.x + room * 0.52, drop = up ? pane.h * 0.085 + pane.safe.t : pane.h * (side ? 0.03 : 0.085), a = Math.sin(time * 1.35) * (0.032 + push * 0.12);
    c.save(); c.translate(px, -pane.h * 0.12); c.rotate(a); c.translate(0, pane.h * 0.12); c.strokeStyle = '#0c0c0e'; c.lineWidth = Math.max(3, L * 0.04); c.setLineDash([L * 0.13, L * 0.06]); c.beginPath(); c.moveTo(-L * 1.2, -pane.h * 0.12); c.lineTo(-L * 1.2, drop + 6); c.moveTo(L * 1.2, -pane.h * 0.12); c.lineTo(L * 1.2, drop + 6); c.stroke(); c.setLineDash([]);
    let y = drop; for (const [word, k, dx] of [['LAMPS', 1, 0], ['of', 0.42, -0.9], ['LHOTA', 1, 0.04]]) { const s = L * k; let w = 0; const each = [...word].map((l) => { const q = pane.measure(l, s) + s * 0.24; w += q; return q; }); let x = dx * L - w / 2; [...word].forEach((l, i) => { const n = seedOf(word) + i * 3, dy = (jag(n) - 0.5) * s * 0.12, dark = word === 'LHOTA' && i === 2; piece(c, x, y + dy, each[i] - s * 0.05, s * 1.14, n, dark ? LAMP : i % 2 ? CARD : DIM); c.fillStyle = word === 'LAMPS' && i === 3 ? RED : INK; c.font = pane.face(s); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(l, x + each[i] / 2 - s * 0.025, y + dy + s * 0.92); x += each[i]; }); y += s * 1.2; }
    c.restore();
    const K = app.kept; ui.begin('title', { first: K ? 'goon' : 'play' });
    const s = pane.size('body'), items = [...(K ? [['goon', 'Race on', 'big', () => app.goOn()]] : []), ['play', K ? 'New race' : 'Race', K ? 'body' : 'big', () => race(app)], ['settings', 'Settings', 'body', () => app.go('settings', { from: 'title' })], ['controls', 'Controls', 'body', () => app.go('controls', { from: 'title' })]];
    let x = I.x, yy = I.b - s * (up ? 11.4 : 3.6) - (up && K ? Math.max(48, s * 1.7) + s * 0.75 : 0);
    for (const [id, say, size, go] of items) { const q = pane.size(size), w = up ? I.w * 0.62 : pane.measure(say, q) + q * 1.3, h = Math.max(48, q * 1.7), it = ui.item(id, x, up ? yy : yy + (s * 2.9 - h) / 2, w, h), b = scrap(pane, say, x + (it.press ? 3 : 0), (up ? yy : yy + (s * 2.9 - h) / 2) + (h - q * 1.56) / 2, { size: q, paper: it.focus ? CARD : DIM, seed: seedOf(id) }), k = grow(id, it.focus, dt); if (k) ring(c, b, seedOf(id), k); if (it.pick) { push = 1; go(); } if (up) yy += h + s * 0.75; else x += w + s * 1.5; }
    const said = app.wantsKey ? (app.devices.touch && pane.touch ? 'Tap once for sound' : 'Press a key once for sound') : K ? `They wait where you left them: lap ${K.lap} of ${LAPS}, you’re ${nth(K.place)}` : up ? 'The last evening of October 1956' : 'Lhota under the water, the last evening of October 1956'; pane.text(said, I.x, I.b, { size: 'small', color: CARD, max: I.w, edge: { color: 'rgba(12,16,20,0.85)' } });
  },
  play(ui, pane, app, dt) {
    const w = app.match?.world; if (!w) return; const me = w.cars[0], I = pane.inner, c = pane.ctx, far = pane.place === 'far', up = pane.place === 'phone-up', seat = app.devices.seats[0], t = w.t; time += dt;
    if (app.demo) { if (Math.sin(app.demo.left * 3) > -0.4) scrap(pane, pane.touch ? 'Tap to stop watching' : 'Press anything', I.x, I.b - pane.size('body') * 1.6, { size: 'body' }); return; }
    // your place: the biggest thing pasted on the evening, low on the left (on a phone the thumb is there: up on the left)
    if (me.place !== placeWas) { if (placeWas) pop = 1; placeWas = me.place; } pop = Math.max(0, pop - dt * 2.6);
    const s = pane.size(far ? 'huge' : 'big') * (far ? 1 : 1.15), big = s * (1 + Math.sin(pop * Math.PI) * 0.35), y0 = far ? I.b - s * 1.6 : I.y, words = nth(me.place);
    const b = scrap(pane, words, I.x, y0 - (far ? big - s : 0), { size: big, seed: 4 + me.place });
    if (w.going && me.done === null) { const k = w.cars.findIndex((q) => q.place === me.place - 1), j = w.cars.findIndex((q) => q.place === me.place + 1), o = k >= 0 ? k : j, q = w.cars[o]; if (q) { const gap = Math.abs(q.run + (q.part ?? 0) - me.run - (me.part ?? 0)) * GAP / Math.max(12, me.speed), z = pane.size('small'); scrap(pane, gap < 0.15 ? `${WHO[o].name} beside you` : `${WHO[o].name} ${gap.toFixed(1)} s ${k >= 0 ? 'ahead' : 'behind'}`, I.x, far ? y0 - z * 2.3 : b.y + b.h + 7, { size: z, paper: TINT[o], seed: 30 + o }); } }
    const lap = `Lap ${Math.max(1, Math.min(LAPS, me.lap))} of ${LAPS}`, touch = pane.touch; scrap(pane, me.done === null ? lap : 'Home', touch ? pane.w - I.x - 60 : I.r, I.y, { size: 'body', align: 'right', seed: 9 });
    // the start, and what there is to say
    const mid = up ? pane.h * 0.2 : I.y, W = Math.min(pane.w * (up ? 0.94 : far ? 0.62 : 0.5), 1500);
    if (t < GO + 0.9) { const n = 4 - w.bells, big2 = pane.size('huge') * (up ? 1 : 1.25); if (w.bells) scrap(pane, n > 0 ? String(n) : 'Go!', pane.w * (up ? 0.5 : 0.7), mid + pane.size('body') * (up ? 2.6 : 3.4), { size: big2, align: 'center', paper: n > 0 ? CARD : LAMP, seed: 50 + n }); if (n > 0) line(pane, seat, touch ? ['It drives itself. Steer with your left thumb'] : [{ do: 'gas' }, 'to go,', { do: 'hold' }, 'to hold the lamp'], mid, { max: W }); return; }
    if (app.saidUntil > t) { scrap(pane, app.said, pane.w / 2, mid, { size: 'big', align: 'center', paper: app.saidLamp ? LAMP : CARD, max: W, seed: 77 }); return; }
    const say = hint(w, me, touch); if (say) { if (tip.key !== say.key) tip = { key: say.key, at: time }; line(pane, seat, say.parts, mid - Math.max(0, 0.12 - (time - tip.at)) * 90, { max: W, size: far ? 'big' : 'body', paper: say.now ? LAMP : CARD }); }
    void c;
  },
  pause(ui, pane, app, dt) {
    const I = pane.inner, up = pane.place === 'phone-up', to = up ? pane.w : pane.place === 'far' ? pane.w * 0.46 : pane.w * 0.6; page(pane, up ? to + 30 : to); ui.begin('pause', { first: 'resume' }); const s = pane.size('big');
    scrap(pane, 'Lamps held', I.x, I.y, { size: s }); if (app.notice) pane.text(app.notice, I.x, I.y + s * 2.5, { size: 'small', color: LAMP, max: to - I.x * 1.6, lines: 2 });
    strips(ui, pane, dt, [{ id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'Start the race again', do: () => race(app) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, ...(app.search.has('dev') ? [] : []), { id: 'quit', say: 'Leave the race', do: () => app.quit() }], I.x + 6, I.y + s * (app.notice ? 4 : 2.6), to - I.x * 2, I.b);
    if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app, dt) {
    const I = pane.inner; page(pane, pane.w + 30); ui.begin('settings'); const s = pane.size('big'), out = () => app.go(app.data?.from ?? 'title'), w = Math.min(I.w - 12, pane.h * 1.25);
    scrap(pane, 'Settings', I.x, I.y, { size: s }); strips(ui, pane, dt, [...app.settingRows().map((r) => ({ ...r, show: (v) => sayOf(r, v), do: (v) => app.set(r.id, v) })), { id: 'back', say: 'Back', do: out }], I.x + 6, I.y + s * 2.5, w, I.b - pane.size('small')); if (ui.back || ui.swiped === 'right') out();
  },
  controls(ui, pane, app, dt) {
    const I = pane.inner, seat = app.devices.seats[0], pad = seat.device?.startsWith('pad'), s = pane.size('big'); page(pane, pane.w + 30); ui.begin('controls'); const out = () => app.go(app.data?.from ?? 'title'), w = pane.place === 'far' ? pane.w * 0.46 : pane.place === 'phone-side' ? I.w * 0.52 : Math.min(I.w - 12, pane.h * 1.25);
    scrap(pane, app.waiting ? 'Press the new one' : 'Controls', I.x, I.y, { size: s, paper: app.waiting ? LAMP : CARD });
    const glass = { steer: 'left thumb', hold: 'big button', brake: 'small button', gas: 'drives itself' };
    strips(ui, pane, dt, [...app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pane.touch ? glass[r.name] : (pad ? r.pad : r.keys).join(' or ')), do: () => { if (r.canChange && !pane.touch) app.rebind(r.name); } })), ...(pane.touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }]), { id: 'back', say: 'Back', do: out }], I.x + 6, I.y + s * 2.5, w, pane.place === 'phone-up' ? pane.h * 0.52 : I.b - s * 0.8);
    if (pane.place === 'far') dance(pane, pane.w * 0.57, I.y + s * 1.4, I.r - pane.w * 0.57, I.b - I.y - s * 2); else if (pane.place === 'phone-up') dance(pane, I.x, pane.h * 0.52, I.w, I.b - pane.h * 0.54); else dance(pane, I.x + w + pane.w * 0.05, I.y, I.r - I.x - w - pane.w * 0.05, I.b - I.y);
    if (!app.waiting && (ui.back || ui.swiped === 'right')) out();
  },
  over(ui, pane, app, dt) {
    const r = app.data ?? {}, I = pane.inner, up = pane.place === 'phone-up', far = pane.place === 'far', to = up ? pane.w : pane.w * (far ? 0.6 : 0.68), s = pane.size('big'), b = pane.size('body'); page(pane, up ? to + 30 : to); ui.begin('over', { first: 'again' }); turned += dt;
    const place = r.place ?? 1, head = r.time === null ? 'The sluices shut first' : place === 1 ? 'First home' : `${nth(place)} home`; scrap(pane, head, I.x, I.y, { size: s * (far ? 1.25 : 1), max: to - I.x * 2, paper: place === 1 ? LAMP : CARD });
    const best = app.record, y0 = I.y + s * (far ? 2.75 : 2.05), rows = r.order ?? [], step = Math.min(b * 1.75, (I.b - y0 - s * (far ? 5.6 : 4.1)) / 6), z = Math.min(b, step * 0.66);
    rows.forEach((o, i) => { const y = y0 + i * step, me = o.who === 0, seen = Math.max(0, Math.min(1, app.overFor * 5 - i * 0.6)); if (seen <= 0) return; const x = I.x + (1 - seen) * -60; piece(pane.ctx, x, y, to - I.x * 2, step * 0.88, 60 + o.who, me ? CARD : '#3a3733', false); piece(pane.ctx, x, y, step * 0.95, step * 0.88, 80 + o.who, TINT[o.who], false); const ty = y + step * 0.44 + z * 0.35; pane.text(String(i + 1), x + step * 0.47, ty, { size: z, color: INK, align: 'center' }); pane.text(me ? 'You' : WHO[o.who].name, x + step * 1.2, ty, { size: z, color: me ? INK : CARD }); pane.text(`No. ${WHO[o.who].house}`, x + (to - I.x * 2) * 0.62, ty, { size: z, color: me ? INK : DIM, align: 'right' }); pane.text(o.time ? clock(o.time) : `+${o.behind.toFixed(1)} s`, x + to - I.x * 2 - z * 0.6, ty, { size: z, color: me ? INK : DIM, align: 'right' }); });
    const line1 = [r.best ? `Best lap ${clock(r.best)}` : null, r.holds !== undefined ? `${r.holds} good throws` : null, app.newRecord ? 'Your quickest race yet' : best ? `Quickest race ${clock(best)}` : null].filter(Boolean).join('   '); pane.text(line1, I.x + 4, y0 + rows.length * step + b * 1.1, { size: 'small', color: DIM, max: to - I.x * 1.6, lines: up ? 2 : 1 });
    let x = I.x + 6; const yy = I.b - Math.max(48, s * 1.6); for (const [id, say, go] of [['again', 'Race again', () => race(app)], ['quit', 'Leave', () => app.quit()]]) { const q = far ? s * 0.9 : b * 1.25, w = pane.measure(say, q) + q * 1.1, it = ui.item(id, x, yy, w, Math.max(48, s * 1.6)), bb = scrap(pane, say, x, yy + (Math.max(48, s * 1.6) - q * 1.56) / 2, { size: q, paper: it.focus ? CARD : DIM, seed: seedOf(id) }), k = grow(`o${id}`, it.focus, dt); if (k) ring(pane.ctx, bb, seedOf(id), k); if (it.pick) go(); x += w + q * 1.2; }
    app.overFor = (app.overFor ?? 0) + dt;
  },
};

/** The lamp's dance, seen from above: one bend, one car four times over. */
function dance(pane, x, y, w, h) {
  const c = pane.ctx, m = Math.min(w, h), wide = m * 0.2, x0 = x + wide * 0.9, y0 = y + wide * 0.75, R = m * 0.42, foot = y + h, z = wide * 0.2;
  // a right-hander: up the page, round, away to the right. off is how far right of the middle of the road
  const P = (k, off = 0) => { if (k < 0) return [x0 + off, y0 + R - k * (foot - y0 - R), 0]; if (k > 1) return [x0 + R + (k - 1) * (w - wide * 0.9 - R), y0 + off, 1.5708]; const a = k * 1.5708; return [x0 + R - Math.cos(a) * (R - off), y0 + R - Math.sin(a) * (R - off), a]; };
  const path = () => { c.beginPath(); for (let i = -20; i <= 40; i++) { const [a, b] = P(i / 20); c[i > -20 ? 'lineTo' : 'moveTo'](a, b); } }; c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = CARD; c.lineWidth = wide; path(); c.stroke(); c.strokeStyle = '#a89f8d'; c.lineWidth = wide * 0.86; path(); c.stroke();
  const s = Math.max(pane.size('small'), Math.min(pane.size('body'), m * 0.052));
  [[-0.72, 0.1, -0.42, 0.35], [-0.12, -0.12, 0, 1], [0.55, 0.16, 0.12, 1], [1.7, 0.05, 0, 0.1]].forEach(([k, off, turn, out], i) => { const [a, b, r] = P(k, off * wide); c.save(); c.translate(a, b); c.rotate(r + turn); piece(c, -z * 0.62, -z * 1.25, z * 1.24, z * 2.5, 40 + i, '#d8442f', false); c.strokeStyle = INK; c.lineWidth = Math.max(2, z * 0.16); c.beginPath(); c.moveTo(0, 0); c.lineTo(out * z * 1.8, 0); c.stroke(); c.fillStyle = i === 1 || i === 2 ? LAMP : CARD; c.beginPath(); for (let q = 0; q < 8; q++) c.lineTo(out * z * 1.8 + Math.cos(q * 0.785) * z * 0.62, Math.sin(q * 0.785) * z * 0.62); c.fill(); c.restore(); const [e, f] = P(k, -wide * 0.72); pane.text(String(i + 1), e, f + s * 0.35, { size: s, color: LAMP, align: 'center' }); });
  ['1  Steer away', '2  It swings in: hold', '3  Turn', '4  Let go'].forEach((t, i) => pane.text(t, x0 + wide * 0.95, y0 + R * 0.98 + i * s * 1.65, { size: s, color: CARD, max: w - wide * 1.9 }));
}

/** What to tell someone who hasn't got the hang of the lamp yet: only the next thing, only when it's time. */
export function hint(w, me, touch) {
  if (me.done !== null) return null;
  if (Math.cos(me.h - HEAD[me.i]) < -0.4) return { key: 'back', now: true, parts: ['The race goes the other way'] };
  if (w.good >= 3) return null;
  const L = me.lamp, v = Math.max(12, me.speed); let b = null, d = 0; for (const q of BENDS) { const to = ((q.to - me.i) % COUNT + COUNT) % COUNT, from = ((q.from - me.i + COUNT / 2) % COUNT + COUNT) % COUNT - COUNT / 2; if (to < 70 && from < 48 && (!b || from < d)) { b = q; d = from; } }
  if (!b) return null; const when = d * GAP / v, side = b.way > 0 ? 'right' : 'left', other = b.way > 0 ? 'left' : 'right', lean = L.a * b.way, left = (((b.to - me.i) % COUNT + COUNT) % COUNT) * GAP / v, hold = { do: 'hold' };
  if (L.held && L.a * b.way > 0.35) return L.wound > 0.75 || left < 0.35 ? { key: 'go', now: true, parts: ['Let go!'] } : { key: 'keep', parts: ['Keep holding, and turn', side] };
  if ((lean > 0.45 || (lean > 0.05 && L.w * b.way > 1.1)) && when < 0.9) return { key: 'now', now: true, parts: touch ? ['Hold it there!'] : ['Hold it there:', hold] };
  if (when > 0.15 && when < 2.4) return { key: `away${b.from}`, parts: [`A ${side} bend. Tap ${other} to swing the lamp ${side}`] };
  return null;
}
/** The controls on the glass: snipped card, with the lamp's own state on the big one. */
export function glass(pane, app) {
  const c = pane.ctx, L = app.devices.touch.layout, me = app.match?.world.cars[0]; if (!me) return;
  for (const s of L.sticks) { c.globalAlpha = s.held ? 0.95 : 0.55; c.strokeStyle = CARD; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 11; i++) { const a = i / 11 * 6.283, r = s.r * (1 + (jag(i % 11) - 0.5) * 0.08); c[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); } c.stroke(); c.fillStyle = CARD; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(s.x + s.dx * s.r + Math.cos(i * 0.785) * s.r * 0.36, s.y + s.dy * s.r * 0.4 + Math.sin(i * 0.785) * s.r * 0.36); c.fill(); }
  for (const b of L.buttons) { if (b.lost) continue; c.globalAlpha = b.held ? 1 : 0.86; const hot = b.name === 'hold'; c.fillStyle = hot && (me.lamp.held || Math.abs(me.lamp.a) > 0.6) ? LAMP : b.held ? '#fff' : CARD; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, r = b.r * (1.02 + (jag(i + b.r) - 0.5) * 0.12) * (b.held ? 0.94 : 1); c.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); } c.closePath(); c.fill(); c.globalAlpha = 1; pane.text(hot ? 'Hold' : 'Brake', b.x, b.y + 5, { size: hot ? 19 : 15, color: INK, align: 'center', max: b.r * 1.8 }); }
  const p = L.pause; c.globalAlpha = 0.9; piece(c, p.x - 18, p.y - 18, 36, 36, 5); c.fillStyle = INK; c.fillRect(p.x - 8, p.y - 9, 5, 18); c.fillRect(p.x + 3, p.y - 9, 5, 18); c.globalAlpha = 1;
}
/** A line over the race for a moment: a lap, a pass. */
export function announce(app, words, lamp = false, seconds = 1.6) { app.said = words; app.saidLamp = lamp; app.saidUntil = (app.match?.world.t ?? 0) + seconds; }
