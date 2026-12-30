// Every screen: words straight on the living scene, in ink with a pale or dark edge. The puddle's water is the only decoration.
import { strokeSymbol } from '../../base/input/glyphs.js';
import { LEVELS, PLANTS, HOT, ORDER, landOf } from './levels.js';
import { kindsOf, comingUp, plantAt, greenPart } from './rules.js';

const { sin, cos, min, max, PI, round, ceil } = Math;
const INK = '#3a1546', CREAM = '#fffdf2', YEL = '#ffe14a', AQUA = '#7fe4ff', RED = '#ff5546';
let clock = 0;

// ---- what is kept between plays ----
const recordOf = (app, l) => (app.records ??= app.store.load('places', 1) ?? {})[LEVELS[l].id] ?? {};
const openTo = (app) => { let n = 0; while (n < LEVELS.length - 1 && recordOf(app, n).won) n++; return n; };
export const GOALS = [['won', 'Hold on till it rains'], ['full', 'Lose no more than 2 drops'], ['green', 'Turn a third of it green']];
function keep(app, r) {
  if (!r || r.counted || app.demo) return; r.counted = true; const l = r.level, was = recordOf(app, l), now = { ...was };
  if (r.won) { now.won = true; if (r.pond >= r.most - 2) now.full = true; if (r.green >= LEVELS[l].green) now.green = true; now.score = max(was.score ?? 0, r.score); now.left = max(was.left ?? 0, r.pond); r.news = GOALS.map(([g]) => !!now[g] && !was[g]); }
  if (r.forever) { r.record = r.wave - 1 > (was.waves ?? 0); now.waves = max(was.waves ?? 0, r.wave - 1); }
  app.records[LEVELS[l].id] = now; app.store.save('places', 1, app.records);
}

// ---- drawing ----
const words = (pane, t, x, y, o = {}) => { const dark = o.color !== INK; return pane.text(t, x, y, { color: CREAM, edge: { color: dark ? INK : CREAM, width: (typeof o.size === 'number' ? o.size : pane.size(o.size ?? 'body')) * (o.thick ?? 0.24) }, ...o }); };
/** Water painted under the words you're on: a wet stroke with a wavy edge. */
function stroke(c, x, y, w, h, t = clock) { c.beginPath(); const n = max(8, round(w / 26)); for (let i = 0; i <= n; i++) { const k = i / n; c.lineTo(x + w * k, y + sin(k * 9 + t * 3) * h * 0.06 + (k < 0.04 || k > 0.97 ? h * 0.2 : 0)); } for (let i = n; i >= 0; i--) { const k = i / n; c.lineTo(x + w * k, y + h + sin(k * 7 - t * 2.4 + 2) * h * 0.07 - (k < 0.03 || k > 0.96 ? h * 0.22 : 0)); } c.closePath(); c.fillStyle = '#12a5e8'; c.fill(); c.lineWidth = h * 0.06; c.strokeStyle = INK; c.stroke(); c.globalAlpha = 0.5; c.fillStyle = '#c9f4ff'; c.fillRect(x + w * 0.05, y + h * 0.16, w * 0.3, h * 0.07); c.fillRect(x + w * 0.38, y + h * 0.16, w * 0.06, h * 0.07); c.globalAlpha = 1; }
function dropShape(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r * 1.45); c.bezierCurveTo(x + r * 0.35, y - r * 0.8, x + r, y - r * 0.35, x + r, y + r * 0.2); c.arc(x, y + r * 0.2, r, 0, PI); c.bezierCurveTo(x - r, y - r * 0.35, x - r * 0.35, y - r * 0.8, x, y - r * 1.45); c.closePath(); }
function flower(c, x, y, r, on, turn = 0) { c.save(); c.translate(x, y); c.rotate(turn); c.lineWidth = r * 0.16; c.strokeStyle = INK; for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 - PI / 2; c.beginPath(); c.ellipse(cos(a) * r * 0.55, sin(a) * r * 0.55, r * 0.46, r * 0.36, a, 0, 7); c.fillStyle = on ? '#ff6fa8' : 'rgba(255,253,242,.35)'; c.fill(); c.stroke(); } c.beginPath(); c.arc(0, 0, r * 0.3, 0, 7); c.fillStyle = on ? YEL : 'rgba(255,253,242,.5)'; c.fill(); c.stroke(); c.restore(); }
/** A button's sign, on a dark round or a key. Answers how wide it was. */
export function sign(pane, app, name, x, y, size, seat = app.devices.seats[0], text = null) {
  const c = pane.ctx, p = text ? { text, kind: 'pad' } : seat?.prompt(name) ?? { text: '?', kind: 'keys' }, t = p.text;
  if (p.kind === 'touch') return 0;
  const shape = p.kind === 'pad' && ('✕○□△'.includes(t) && t.length === 1), wide = shape || t.length === 1 ? size * 1.5 : pane.measure(t, size * 0.92, '') + size * 0.8; c.beginPath();
  if (shape || (p.kind === 'pad' && t.length === 1)) c.arc(x + wide / 2, y, size * 0.75, 0, 7); else c.roundRect(x, y - size * 0.72, wide, size * 1.44, size * 0.34); c.fillStyle = INK; c.fill(); c.lineWidth = size * 0.1; c.strokeStyle = CREAM; c.stroke();
  if (shape) { c.lineWidth = size * 0.16; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = { '✕': '#9cc4ff', '○': '#ff8f8f', '□': '#ff9fe0', '△': '#8ff0c0' }[t]; strokeSymbol(c, t, x + wide / 2, y, size); } else pane.text(t, x + wide / 2, y + size * 0.03, { size: max(size * 0.92, min(size, 13.5)), align: 'center', base: 'middle', color: CREAM });
  return wide;
}
/** Little pictures of the seeds. */
function icon(c, kind, x, y, r, on = true) {
  c.save(); c.translate(x, y); c.lineWidth = r * 0.13; c.strokeStyle = INK; c.lineJoin = 'round'; c.globalAlpha = on ? 1 : 0.55; const dot = (a, b, q, f) => { c.beginPath(); c.arc(a * r, b * r, q * r, 0, 7); c.fillStyle = f; c.fill(); c.stroke(); };
  if (kind === 'berry') { dot(-0.4, 0.25, 0.5, '#3f9a3a'); dot(0.4, 0.25, 0.5, '#3f9a3a'); dot(0, -0.25, 0.62, '#5fbf3e'); dot(-0.35, 0.05, 0.22, '#ff3a78'); dot(0.4, -0.15, 0.22, '#ff3a78'); dot(0.05, 0.4, 0.22, '#ff3a78'); dot(-0.05, -0.55, 0.2, '#ff3a78'); }
  if (kind === 'melon') { dot(0, 0, 0.92, '#7fd04a'); c.save(); c.beginPath(); c.arc(0, 0, r * 0.86, 0, 7); c.clip(); c.lineWidth = r * 0.24; c.strokeStyle = '#1f6b34'; for (const k of [-0.95, -0.35, 0.35, 0.95]) { c.beginPath(); c.ellipse(0, 0, r * Math.abs(k) * 0.9, r * 1.02, 0, k < 0 ? PI / 2 : -PI / 2, k < 0 ? PI * 1.5 : PI / 2); c.stroke(); } c.restore(); }
  if (kind === 'slap') { c.rotate(-0.6); c.beginPath(); c.moveTo(-r * 1.05, 0); c.bezierCurveTo(-r * 0.4, -r * 0.95, r * 0.7, -r * 0.8, r * 1.05, 0); c.bezierCurveTo(r * 0.7, r * 0.8, -r * 0.4, r * 0.95, -r * 1.05, 0); c.fillStyle = '#8fd84a'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-r * 1.3, 0); c.lineTo(r * 0.7, 0); c.strokeStyle = '#d99a1a'; c.lineWidth = r * 0.16; c.stroke(); }
  if (kind === 'fountain') { c.beginPath(); c.moveTo(-r * 0.5, r * 0.95); c.quadraticCurveTo(-r * 0.65, r * 0.1, -r * 0.2, -r * 0.2); c.lineTo(r * 0.2, -r * 0.2); c.quadraticCurveTo(r * 0.65, r * 0.1, r * 0.5, r * 0.95); c.closePath(); c.fillStyle = '#cf9ab0'; c.fill(); c.stroke(); dot(-0.4, -0.35, 0.36, '#4fcf90'); dot(0.4, -0.35, 0.36, '#4fcf90'); dot(0, -0.6, 0.4, '#6fe0a0'); c.fillStyle = '#12a5e8'; for (const s of [-1, 1]) { dropShape(c, s * r * 0.92, r * 0.1, r * 0.2); c.fill(); c.stroke(); } }
  c.restore();
}
/** Menu rows as plain words. Answers where they end. */
function menu(ui, pane, app, rows, x, y, w, { size = pane.size('body') * 1.25, align = 'left', gap = 0.42 } = {}) {
  const c = pane.ctx, tall = max(size * 1.7, pane.touch ? 48 : 0), pitch = tall + size * gap * 0.4;
  rows.forEach((r, i) => {
    const wide = min(w, pane.measure(r.say, size, '') + size * 2), X = align === 'center' ? x - wide / 2 : x, it = ui.item(r.id, X, y + i * pitch, wide, tall, { off: r.off }), mid = y + i * pitch + tall / 2;
    if (it.focus && !r.off) stroke(c, X, mid - tall * 0.46, wide, tall * 0.92);
    words(pane, r.say, align === 'center' ? x : X + size * 0.95, mid + size * 0.04, { size, base: 'middle', align, max: w - size, color: r.off ? '#d9d2dc' : CREAM, thick: it.focus ? 0.12 : 0.24 });
    if (it.pick) r.do();
  });
  return y + rows.length * pitch;
}
const veil = (pane, a, color = INK) => { const c = pane.ctx; c.globalAlpha = a; c.fillStyle = color; c.fillRect(0, 0, pane.w, pane.h); c.globalAlpha = 1; };
/** Darkens one side, softly, so that words stand clear of a busy scene. */
function shade(pane, side, reach, a) { const c = pane.ctx, g = side === 'left' ? c.createLinearGradient(0, 0, pane.w * reach, 0) : side === 'bottom' ? c.createLinearGradient(0, pane.h, 0, pane.h * (1 - reach)) : c.createLinearGradient(0, 0, 0, pane.h * reach); g.addColorStop(0, `rgba(48,16,64,${a})`); g.addColorStop(1, 'rgba(48,16,64,0)'); c.fillStyle = g; c.fillRect(0, 0, pane.w, pane.h); }

// ---- the name: letters that fill with water ----
let letters = null;
function nameSign(pane, app, x, y, size, level) {
  const key = `${size}|${pane.dpr}|${pane.font}`; if (letters?.key !== key) { const doc = app.env.document, mk = () => doc.createElement('canvas'); letters = { key, face: mk(), wide: 0 }; }
  const rows = ['Thirsty', 'Work'], L = letters, c0 = pane.ctx, wide = max(...rows.map((r) => pane.measure(r, size, ''))) + size * 0.5, high = size * 2.05, k = pane.dpr, W = ceil(wide * k), Hh = ceil(high * k), c = L.face.getContext('2d'); if (L.face.width !== W || L.face.height !== Hh) { L.face.width = W; L.face.height = Hh; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, Hh); c.setTransform(k, 0, 0, k, 0, 0); c.font = pane.face(size); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#ffe9a8'; rows.forEach((r, i) => c.fillText(r, size * 0.22, size * (0.88 + i * 0.93)));
  c.globalCompositeOperation = 'source-atop';
  rows.forEach((r, i) => { const top = size * (0.12 + i * 0.93), lineY = top + size * (1 - level) * 0.82, g = c.createLinearGradient(0, lineY, 0, top + size * 0.9); g.addColorStop(0, '#5fe0ff'); g.addColorStop(1, '#0a7fd8'); c.save(); c.beginPath(); c.rect(0, top - size * 0.1, wide, size * 1.06); c.clip(); c.beginPath(); c.moveTo(0, top + size * 1.2); for (let q = 0; q <= 40; q++) c.lineTo((q / 40) * wide, lineY + sin(q * 0.55 + clock * 2.6 + i) * size * 0.035 + sin(q * 0.23 - clock * 1.7) * size * 0.03); c.lineTo(wide, top + size * 1.2); c.closePath(); c.fillStyle = g; c.fill(); c.lineWidth = size * 0.035; c.strokeStyle = '#ffffff'; c.stroke(); c.restore(); });
  c0.save(); c0.translate(x, y); c0.font = pane.face(size); c0.lineJoin = 'round'; c0.textAlign = 'left'; c0.textBaseline = 'alphabetic'; for (const [w, col, o] of [[0.3, INK, 0.05], [0.12, CREAM, 0]]) { c0.lineWidth = size * w; c0.strokeStyle = col; rows.forEach((r, i) => c0.strokeText(r, size * 0.22, size * (0.88 + i * 0.93 + o))); } c0.drawImage(L.face, 0, 0, wide, high); c0.restore();
  if (pane.log) pane.log.push({ words: 'Thirsty Work', full: 'Thirsty Work', x: x + size * 0.2, y: y + size * 0.1, w: wide - size * 0.5, h: size * 1.8, size, cut: false, straight: true, alpha: 1 });
  return { w: wide, h: high };
}

const begin = (app, level, more = {}, seats = null) => app.play({ options: { level, ...more }, seats });

export const screens = {
  loading(ui, pane, app, dt) {
    clock += dt || 0; const c = pane.ctx, I = pane.inner, s = min(pane.w / 5.2, pane.h / 3.6); c.fillStyle = '#e9b64c'; c.fillRect(0, 0, pane.w, pane.h); c.fillStyle = '#d99a34'; for (let i = 0; i < 9; i++) c.fillRect(0, pane.h * (0.55 + i * 0.05), pane.w, 2);
    nameSign(pane, app, max(I.x, pane.w / 2 - s * 2.05), pane.h * 0.42 - s, s, app.loading.part); pane.text(app.loading.say, pane.w / 2, pane.h * 0.42 + s * 1.5, { align: 'center', color: INK, max: I.w });
  },
  cannot(ui, pane, app) { const I = pane.inner; pane.ctx.fillStyle = '#e9b64c'; pane.ctx.fillRect(0, 0, pane.w, pane.h); pane.text(app.data?.why ?? 'It could not start.', I.x, pane.h * 0.4, { color: INK, max: I.w, lines: 5 }); },
  title(ui, pane, app, dt) {
    clock += dt; app.show.clip = 0; const I = pane.inner, up = pane.place === 'phone-up', side = pane.place === 'phone-side', s = up ? min(I.w / 3.9, pane.h * 0.13) : side ? pane.h * 0.24 : min(pane.h * 0.215, pane.w * 0.13), n = openTo(app), all = LEVELS.every((_, l) => recordOf(app, l).won);
    if (up) shade(pane, 'bottom', 0.55, 0.62); else shade(pane, 'left', 0.55, 0.5);
    const at = nameSign(pane, app, up ? (pane.w - s * 3.95) / 2 : I.x - s * 0.1, up ? I.y + 6 : I.y + (side ? -4 : pane.h * 0.05), s, 0.62 + sin(clock * 0.5) * 0.16);
    const K = app.kept; ui.begin('title', { first: K ? 'goon' : 'play' });
    const rows = [...(K ? [{ id: 'goon', say: `Back to wave ${K.wave}${K.people > 1 ? ', both of you' : ''}`, do: () => app.goOn() }] : []), { id: 'play', say: K ? (side ? 'Start' : `Start in ${LEVELS[n].name}`) : all ? 'Play' : n || recordOf(app, 0).won ? 'Go on' : 'Start', do: () => (all && !K ? app.go('places') : begin(app, n)) }, { id: 'places', say: 'Places', do: () => app.go('places') }, { id: 'two', say: 'Two players', do: () => app.lobby() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) }];
    const size = side ? min(pane.size('body') * 1.1, pane.h * 0.055) : pane.size('body') * 1.25, tall = max(size * 1.7, pane.touch ? 44 : 0) + size * 0.17, top = up ? I.b - tall * rows.length - 34 : max(I.y + at.h + pane.h * 0.07, I.b - tall * rows.length - (app.wantsKey ? 44 : 8));
    if (side) { const c2 = I.x + pane.w * 0.02; menu(ui, pane, app, rows.slice(0, 3), c2, I.y + at.h + 2, 220, { size }); menu(ui, pane, app, rows.slice(3), c2 + 200, I.y + at.h + 2, 220, { size }); }
    else menu(ui, pane, app, rows, up ? pane.w / 2 : I.x, top, I.w, { size, align: up ? 'center' : 'left' });
    if (app.wantsKey) words(pane, pane.touch ? 'Tap once for sound' : 'Press any key once for sound', up ? pane.w / 2 : I.r, I.b, { size: 'small', align: up ? 'center' : 'right', max: I.w * 0.6 });
  },
  places(ui, pane, app, dt) {
    clock += dt; const I = pane.inner, c = pane.ctx, up = pane.place === 'phone-up', side = pane.place === 'phone-side', far = pane.place === 'far', n = openTo(app), forever = !!app.placeForever; shade(pane, up ? 'bottom' : 'left', up ? 0.75 : 0.62, 0.72);
    const size = far ? pane.size('big') * 0.95 : pane.size('body') * 1.1, small = pane.size('small'), wide = up ? I.w : pane.w * 0.46, rowH = side ? (I.h - 88) / 3 : up ? pane.h * 0.13 : pane.h * 0.2, top = up ? pane.h * 0.44 : I.y + (side ? 34 : pane.h * 0.1);
    words(pane, 'Places', I.x, up ? top - small * 1.2 : I.y + size * (side ? 0.7 : 1), { size: size * (far ? 1.2 : 1.1) });
    ui.begin('places', { first: `p${n}` }); let shown = app.placeShown ?? 0;
    LEVELS.forEach((L, l) => {
      const r = recordOf(app, l), off = l > n, y = top + l * rowH, it = ui.item(`p${l}`, I.x, y, wide, rowH * 0.92, { off }); if (it.focus) { shown = l; stroke(c, I.x - 4, y + rowH * 0.02, wide, rowH * 0.86); }
      const x = I.x + size * 0.6; words(pane, off ? `${L.name}` : L.name, x, y + rowH * 0.36, { size, base: 'middle', max: wide - size * 1.2, color: off ? '#cfc4d4' : CREAM, thick: it.focus ? 0.12 : 0.24 });
      if (off) words(pane, `Hold on in ${LEVELS[l - 1].name} first`, x, y + rowH * 0.7, { size: small, base: 'middle', max: wide - size, color: '#cfc4d4' });
      else { const q = small * 0.72; GOALS.forEach(([g], i) => flower(c, x + q + i * q * 2.7, y + rowH * 0.69, q, !!r[g], i)); words(pane, r.waves ? `${L.hour}. Endless: ${r.waves} ${r.waves === 1 ? 'wave' : 'waves'}` : L.hour, x + q * 8.8, y + rowH * 0.7, { size: small, base: 'middle', max: wide - size - q * 9, thick: it.focus ? 0.12 : 0.24 }); }
      if (it.pick) begin(app, l, forever && r.won ? { forever: true } : {});
    });
    app.placeShown = shown; const canEver = recordOf(app, shown).won, y = I.b - size * 1.5;
    if (far) GOALS.forEach(([g, t], i) => { const on = !!recordOf(app, shown)[g], X = pane.w * 0.58, Y = I.y + small * (1 + i * 2); flower(c, X, Y, small * 0.75, on, i); words(pane, g === 'green' ? `Turn ${round(LEVELS[shown].green * 100)}% of it green` : t, X + small * 1.4, Y, { size: small, base: 'middle', max: I.r - X - small * 1.5 }); });
    const rows = [{ id: 'back', say: 'Back', do: () => app.go('title') }, ...(LEVELS.some((_, l) => recordOf(app, l).won) ? [{ id: 'ever', say: forever ? 'Endless: on' : 'Endless: off', do: () => { app.placeForever = !forever; } }] : [])]; void canEver; let bx = I.x;
    for (const r of rows) { const S = pane.size('body'), w = pane.measure(r.say, S, '') + S * 1.8, h = max(S * 1.6, pane.touch ? 46 : 0), it = ui.item(r.id, bx, I.b - h, w, h); if (it.focus) stroke(c, bx, I.b - h, w, h * 0.95); words(pane, r.say, bx + S * 0.9, I.b - h / 2, { size: S, base: 'middle', thick: it.focus ? 0.12 : 0.24 }); if (it.pick) r.do(); bx += w + S * 0.6; }
    if (ui.back) app.go('title');
  },
  lobby(ui, pane, app, dt) {
    clock += dt; const I = pane.inner, D = app.devices, c = pane.ctx, B = pane.size('body'); veil(pane, 0.55); words(pane, 'Two elephants, one puddle', I.x, I.y + pane.size('big'), { size: 'big', max: I.w });
    for (let i = 0; i < 2; i++) { const s = D.seats[i], y = I.y + pane.size('big') * 2.4 + i * B * 2.6; c.beginPath(); c.arc(I.x + B, y, B * 0.9, 0, 7); c.fillStyle = i ? '#8a63e8' : '#ff78ac'; c.fill(); c.lineWidth = B * 0.16; c.strokeStyle = s ? CREAM : INK; c.stroke(); const kind = s?.device?.replace(/\d+$/, ''); words(pane, `${i ? 'Purple' : 'Pink'}: ${s ? { pad: 'controller', keys: 'keyboard and mouse', touch: 'touch' }[kind] ?? 'press a button' : 'press a button on another controller'}`, I.x + B * 2.6, y, { base: 'middle', max: I.w - B * 3 }); }
    ui.begin('lobby', { first: 'go' }); const n = openTo(app); menu(ui, pane, app, [{ id: 'go', say: D.seats.length > 1 ? `Start in ${LEVELS[n].name}` : 'Start alone', do: () => begin(app, n, {}, D.seats.length) }, { id: 'back', say: 'Back', do: () => app.quit() }], I.x, I.y + pane.size('big') * 2.4 + B * 5.6, I.w); if (ui.back) app.quit();
  },
  play(ui, pane, app, dt) { clock += dt; if (app.match) hud(pane, app, app.match.world, dt); },
  pause(ui, pane, app, dt) {
    clock += dt; const I = pane.inner; veil(pane, 0.5); words(pane, 'Paused', I.x, I.y + pane.size('big') * 1.2, { size: pane.size('big') * 1.3 }); if (app.notice) words(pane, app.notice, I.x, I.y + pane.size('big') * 2.4, { size: 'small', max: I.w, lines: 2 });
    ui.begin('pause', { first: 'on' }); const side = pane.place === 'phone-side'; menu(ui, pane, app, [{ id: 'on', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'Start this place again', do: () => app.play({ options: { level: app.begun.options.level, forever: app.begun.options.forever }, seats: app.begun.seats }) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, { id: 'quit', say: 'Leave', do: () => app.quit() }], side ? pane.w * 0.42 : I.x, side ? I.y : I.y + pane.size('big') * (app.notice ? 3.6 : 2.4), I.w, { size: side ? pane.h * 0.055 : undefined });
    if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app, dt) {
    clock += dt; const rows = app.settingRows().map((r) => ({ ...r, show: (v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${round(v * 100)}%`), do: (v) => { app.set(r.id, v); app.sound.play('pick'); } }));
    page(ui, pane, app, 'Settings', [...rows, { id: 'full', say: 'Full screen, on or off', do: () => app.fullscreen() }]);
  },
  controls(ui, pane, app, dt) {
    clock += dt; const pad = app.devices.seats[0].device?.startsWith('pad') || (!pane.touch && app.devices.pads?.size > 0); const rows = app.controlRows().filter((r) => !pane.touch || !['prev'].includes(r.name)).map((r) => ({ id: r.name, say: r.say, show: () => (pane.touch ? r.touch ?? (r.name === 'move' ? 'left thumb' : 'its button') : (pad ? r.pad : r.keys).join('  ')), do: () => r.canChange && !pane.touch && app.rebind(r.name) }));
    page(ui, pane, app, app.waiting ? 'Press the new button' : 'Controls', [...rows, ...(pane.touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }])]);
  },
  over(ui, pane, app, dt) {
    clock += dt; const r = app.data ?? {}, I = pane.inner, c = pane.ctx, up = pane.place === 'phone-up', side = pane.place === 'phone-side', big = pane.size('big'), B = pane.size('body'), s = pane.size('small'); keep(app, r); const L = LEVELS[r.level ?? 0];
    if (up) shade(pane, 'bottom', 0.95, 0.8); else shade(pane, 'left', 0.72, 0.78); ui.begin('over', { first: 'next' });
    const y0 = up ? pane.h * 0.3 : I.y + (side ? 6 : pane.h * 0.08), wide = up ? I.w : pane.w * 0.6;
    words(pane, r.won ? 'Rain!' : r.forever ? `${r.wave - 1} ${r.wave === 2 ? 'wave' : 'waves'}` : 'All dried up', I.x, y0 + big * 1.3, { size: big * (side ? 1.4 : 1.9), color: r.won ? AQUA : CREAM, max: wide });
    words(pane, r.won ? (LEVELS.every((_, l) => recordOf(app, l).won) ? 'The whole plain is green again' : 'The puddle is safe') : r.forever ? (r.record ? 'Your longest yet' : `Your longest: ${recordOf(app, r.level ?? 0).waves ?? 0}`) : `Wave ${r.wave} of ${r.waves} got through`, I.x, y0 + big * (side ? 2.1 : 2.4), { max: wide }); let y = y0 + big * (side ? 2.5 : 3.1);
    if (r.won) { const said = [`Held on till it rained`, `${r.pond} of ${r.most} drops left`, `${round(r.green * 100)}% green`, ], on = [true, r.pond >= r.most - 2, r.green >= L.green]; said.forEach((t, i) => { flower(c, I.x + B * 0.8, y + B * 0.75, B * (0.72 + (r.news?.[i] ? max(0, sin(clock * 4 + i)) * 0.12 : 0)), on[i], i + (r.news?.[i] ? clock * 0.6 : 0)); words(pane, on[i] ? t : `${t}. ${['', 'Lose no more than 2 for the flower', `${round(L.green * 100)}% for the flower`][i]}`, I.x + B * 2.1, y + B * 0.8, { size: side ? s : 'body', base: 'middle', max: wide - B * 2 }); y += B * (side ? 1.55 : 1.9); }); }
    y += B * 0.4; const seats = app.begun?.seats, next = (r.level ?? 0) + 1, rows = [];
    if (r.won) { if (next < LEVELS.length) rows.push({ id: 'next', say: `On to ${LEVELS[next].name}`, do: () => begin(app, next, {}, seats) }); else rows.push({ id: 'next', say: 'Play it endless', do: () => begin(app, r.level, { forever: true }, seats) }); rows.push({ id: 'again', say: 'Once more', do: () => begin(app, r.level, {}, seats) }); }
    else { if (r.snap && !r.forever) rows.push({ id: 'next', say: `Take up wave ${r.wave} again`, do: () => begin(app, r.level, { snap: r.snap }, seats) }); rows.push({ id: r.forever ? 'next' : 'again', say: 'From the start', do: () => begin(app, r.level, r.forever ? { forever: true } : {}, seats) }); }
    rows.push({ id: 'places', say: 'Places', do: () => { app.quit(); app.go('places'); } }); menu(ui, pane, app, rows, I.x, min(y, I.b - rows.length * max(B * 2.3, 50)), I.w, { size: side ? B : undefined });
  },
};
function page(ui, pane, app, title, rows) {
  const I = pane.inner, c = pane.ctx, big = pane.size('big'), B = pane.size('body'), from = app.data?.from ?? 'title', side = pane.place === 'phone-side'; veil(pane, 0.62); words(pane, title, I.x, I.y + big * (side ? 0.8 : 1.1), { size: big * (side ? 0.9 : 1.2), max: I.w }); ui.begin(title === 'Settings' ? 'settings' : 'controls');
  const top = I.y + big * (side ? 1.3 : 1.9), tall = max(B * 1.7, pane.touch ? 46 : 0), wide = min(I.w, B * 30), back = () => app.go(from, app.data?.back);
  const seen = ui.list([...rows, { id: 'back', say: 'Back', do: back }], { x: I.x, y: top, w: wide, h: I.b - top, tall, gap: B * 0.12 }, (r, it, at) => { if (it.focus) stroke(c, at.x, at.y + 1, at.w, at.h - 2); const mid = at.y + at.h / 2, th = it.focus ? 0.12 : 0.24; words(pane, r.say, at.x + B * 0.8, mid, { base: 'middle', max: at.w * (r.show ? 0.55 : 0.9), thick: th }); if (r.show) { const t = r.show(it.value ?? r.value); if (/[✕○□△]/.test(t)) { let x = at.x + at.w - B * 0.8; for (const p of t.split(/\s+/).reverse()) { x -= '✕○□△'.includes(p) ? B * 1.3 : pane.measure(p, B * 0.7, '') + B * 0.9; sign(pane, app, '', x, mid, B * 0.85, null, p); x -= B * 0.2; } } else words(pane, t, at.x + at.w - B * 0.8, mid, { base: 'middle', align: 'right', max: at.w * 0.4, thick: th }); } });
  if (seen.to - seen.from < seen.count) words(pane, `${seen.from + 1} to ${seen.to} of ${seen.count}`, I.r, I.y + big, { size: 'small', align: 'right' });
  if (!app.waiting && (ui.back || ui.swiped === 'right')) back();
}

// ---- in play ----
let banner = { t: 9 }, was = {};
function hud(pane, app, w, dt) {
  const c = pane.ctx, I = pane.inner, B = pane.size('body'), S = pane.size('small'), up = pane.place === 'phone-up', side = pane.place === 'phone-side', far = pane.place === 'far', show = app.show, seat = app.devices.seats[0], me = w.who[0], L = LEVELS[w.level], demo = !!app.demo, touch = pane.touch;
  // the first words of a wave
  if (was.w !== w) { was = { w, wave: w.wave, phase: w.phase, fresh: w.freshAt }; banner = { t: 9 }; }
  if (w.phase !== was.phase) { was.phase = w.phase; if (w.phase === 'wave') { const first = {}; for (let i = 0; i < w.wave && i < L.waves.length; i++) for (const g of L.waves[i]) first[g[0]] = 1; for (let l = 0; l < w.level; l++) for (const a of LEVELS[l].waves) for (const g of a) first[g[0]] = 1; const news = comingUp(w).map(([k]) => k).filter((k) => !first[k]); banner = { t: 0, big: w.wave + 1 === w.waves && !w.forever ? 'The last wave' : `Wave ${w.wave + 1}`, small: news.map((k) => NEWS[k]).filter(Boolean).at(-1) ?? null }; } }
  if (w.freshAt !== was.fresh) { was.fresh = w.freshAt; banner = { t: 0, big: `New seed: ${PLANTS[w.fresh].say}`, small: PLANTS[w.fresh].does, icon: w.fresh }; }
  if (show.sting > 0 && app.settings.flashes) { const g = c.createRadialGradient(pane.w / 2, pane.h / 2, pane.h * 0.4, pane.w / 2, pane.h / 2, pane.w * 0.62); g.addColorStop(0, 'rgba(255,60,40,0)'); g.addColorStop(1, `rgba(255,60,40,${show.sting * 0.5})`); c.fillStyle = g; c.fillRect(0, 0, pane.w, pane.h); }

  // words that rise from where a thing happened
  for (const n of show.notes) { const p = show.onScreen(n.x, 1.7 + min(1, n.t * 2.2) * 0.9, n.y), a = min(1, (n.life - n.t) * 5), z = max(S, B * 0.95 * n.big * (n.t < 0.12 ? 0.6 + n.t * 4.4 : 1.12 - min(0.12, (n.t - 0.12) * 0.8))); c.globalAlpha = max(0, a); const half = pane.measure(n.words, z, '') / 2; words(pane, n.words, max(I.x + half, min(I.r - half, p.x)), max(I.y + B * (up ? 7 : 4.8), p.y), { size: z, align: 'center', color: n.color }); c.globalAlpha = 1; }

  // the puddle, top left
  const R = B * 0.8, x0 = I.x + R, y0 = I.y + R * 1.5, full = w.pond / w.most, low = w.pond <= 6; dropShape(c, x0, y0, R); c.lineWidth = R * 0.36; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff3cf'; c.fill(); c.save(); c.clip(); const ly = y0 + R * 1.2 - full * R * 2.55; c.beginPath(); c.moveTo(x0 - R, y0 + R * 1.4); for (let i = 0; i <= 10; i++) c.lineTo(x0 - R + i * R * 0.2, ly + sin(i * 0.9 + clock * 4) * R * 0.07); c.lineTo(x0 + R, y0 + R * 1.4); c.fillStyle = low ? '#ff5a4a' : '#12a5e8'; c.fill(); c.restore();
  const at = words(pane, `${ceil(w.pond)}`, x0 + R * 1.5, y0 + R * 0.25, { size: B * 1.5, base: 'middle', color: low && sin(clock * 9) > 0 ? RED : CREAM }); void at;
  words(pane, w.forever ? `Wave ${w.wave + 1}` : `Wave ${min(w.waves, w.wave + 1)} of ${w.waves}`, I.x, y0 + R * 2.6, { size: S });
  if (w.phase === 'calm' && w.wave > 0 && !w.over && !up) { if (was.greenAt !== w.wave || clock - (was.greenT ?? -9) > 0.5) { was.greenAt = w.wave; was.greenT = clock; was.green = greenPart(w); } flower(c, I.x + S * 0.6, y0 + R * 2.6 + S * 1.35, S * 0.62, was.green >= L.green); words(pane, `${round(was.green * 100)}% green`, I.x + S * 1.5, y0 + R * 2.6 + S * 1.7, { size: S }); }

  // the rain, top right: a cloud that gathers with every wave
  if (!w.forever && !w.over) { const left = w.waves - w.wave, k = (w.wave + (w.phase === 'wave' ? 0.5 : 0)) / w.waves, q = B * (0.62 + k * 0.42), X = I.r - (touch ? 64 : 0) - q * 2.1, Y = I.y + B * 0.95, puffs = [[-1.25, 0.25, 0.7], [-0.45, -0.25, 0.95], [0.5, -0.1, 0.85], [1.3, 0.3, 0.62]]; for (const pass of [0, 1]) { c.beginPath(); for (const [a, b, r2] of puffs) { c.moveTo(X + a * q + r2 * q, Y + b * q); c.arc(X + a * q, Y + b * q, r2 * q, 0, 7); } c.rect(X - q * 1.3, Y + q * 0.2, q * 2.6, q * 0.72); if (!pass) { c.lineWidth = q * 0.34; c.strokeStyle = INK; c.stroke(); } else { const m = (a, b) => round(a + (b - a) * k); c.fillStyle = `rgb(${m(255, 96)},${m(253, 116)},${m(242, 158)})`; c.fill(); } }
    const t = left === 1 ? (w.phase === 'wave' ? 'Rain after this wave' : 'Rain in 1 wave') : `Rain in ${left} waves`; words(pane, t, I.r - (touch ? 64 : 0), y0 + R * 2.6, { size: S, align: 'right', max: pane.w * 0.42 }); }

  const boss = w.hot.find((h) => h.type === 'furnace');
  if (boss) { const bw = min(pane.w * 0.42, B * 18), bx = pane.w / 2 - bw / 2, by = I.y + B * 1.4 + (up ? B * 3 : 0); words(pane, 'The Furnace', pane.w / 2, by - B * 0.35, { align: 'center', color: boss.open ? AQUA : CREAM }); c.fillStyle = INK; c.fillRect(bx - 4, by, bw + 8, B * 0.62); c.fillStyle = boss.open ? '#ffb02e' : RED; c.fillRect(bx, by + 4, bw * max(0, boss.hp / boss.full), B * 0.62 - 8); }

  // between waves, top middle
  const cx = pane.w / 2, ty = I.y + B * (up ? 4.2 : 1);
  if (w.phase === 'calm' && !w.over && banner.t > 2.6) {
    const next = `Next wave in ${ceil(max(0, w.clock))}`, bits = comingUp(w), k = round(max(0, w.clock) / 4); words(pane, w.clock > 1 ? next : 'Here they come', cx, ty, { align: 'center', max: I.w * (up ? 0.9 : 0.5) });
    if (!demo && !touch && w.t > 2 && w.clock > 1.5) { const t = k ? `Now, for ${k} more ${k === 1 ? 'seed' : 'seeds'}` : 'Now', z = S, sw = z * 1.6, tw = pane.measure(t, z, '') + sw + z * 0.4, X = cx - tw / 2; const got = sign(pane, app, 'call', X, ty + z * 1.6, z * 1.12); words(pane, t, X + got + z * 0.4, ty + z * 1.6, { size: z, base: 'middle' }); } void bits;
  }
  banner.t += dt;
  if (banner.t < 2.8 && !w.over) { const a = min(1, banner.t * 6, (2.8 - banner.t) * 4), z = pane.size('big') * (up ? 1 : 1.35), y = pane.h * (up ? 0.27 : 0.22); c.globalAlpha = max(0, a); if (banner.icon) icon(c, banner.icon, cx, y - z * 1.8, z * 0.85); words(pane, banner.big, cx, y, { size: z * (1.15 - min(0.15, banner.t)), align: 'center', max: I.w }); if (banner.small) words(pane, banner.small, cx, y + z * 1, { size: B, align: 'center', color: YEL, max: I.w, lines: 2 }); c.globalAlpha = 1; }
  if (w.rain) { const a = min(1, max(0, w.rain - 0.4)); c.globalAlpha = a; words(pane, 'Rain!', cx, pane.h * 0.24, { size: pane.size('huge') * (1 + 0.04 * sin(clock * 5)), align: 'center', color: AQUA }); c.globalAlpha = 1; }
  if (w.over && w.pond <= 0) words(pane, 'The puddle is gone', cx, pane.h * 0.24, { size: pane.size('big') * 1.3, align: 'center', max: I.w });

  if (!demo && !w.over) { bag(pane, app, w); lessons(pane, app, w, dt); }
  if (demo) { const t = touch ? 'Tap to start' : 'Press a button'; words(pane, t, cx, I.b - B * 0.4, { align: 'center', size: B * 1.2 }); }
  if (touch && !demo) thumbs(pane, app, w);
}
const NEWS = { spark: 'Sparks come in rows. Slide through them', clinker: 'Clinkers are heavy. Let the garden have them', moth: 'Moths fly. Berries and your trunk reach them', leech: 'Leeches drink your plants. Knock them off', furnace: 'When its door is open, hose it' };

/** The seed bag: along the bottom, a row for each player. */
function bag(pane, app, w) {
  const c = pane.ctx, I = pane.inner, B = pane.size('body'), S = pane.size('small'), kinds = kindsOf(w), touch = pane.touch, up = pane.place === 'phone-up', two = w.who.length > 1;
  w.who.forEach((me, i) => {
    const seat = app.devices.seats[i] ?? app.devices.seats[0], z = B * (touch ? 0.95 : 1.05), step = z * 3.1, total = kinds.length * step, mid = up ? I.x + total / 2 + z * 3 : two ? (i ? pane.w * 0.76 : pane.w * 0.24) : pane.w / 2 + z, y = up ? I.y + B * (5.4 + i * 3.4) : touch ? I.b - z * 1.1 : I.b - z * 1.75, x = mid - total / 2;
    // how many seeds
    const sx = x - z * 2.9; c.save(); c.translate(sx, y); c.rotate(-0.5); c.beginPath(); c.ellipse(0, 0, z * 0.62, z * 0.42, 0, 0, 7); c.fillStyle = YEL; c.fill(); c.lineWidth = z * 0.16; c.strokeStyle = INK; c.stroke(); c.restore(); words(pane, `${w.seeds}`, sx + z * 0.85, y + z * 0.05, { size: z * 1.25, base: 'middle' });
    kinds.forEach((k, j) => { const on = j === me.pick, X = x + (j + 0.5) * step, can = w.seeds >= PLANTS[k].cost, r = z * (on ? 1.05 : 0.72); if (on) { c.beginPath(); for (let q = 0; q <= 30; q++) { const a = q / 30 * PI * 2, R2 = z * (1.52 + sin(a * 5 + clock * 3) * 0.05); c.lineTo(X + cos(a) * R2, y + sin(a) * R2); } c.closePath(); c.fillStyle = i ? '#7a5af0' : two ? '#f2609c' : '#12a5e8'; c.fill(); c.lineWidth = z * 0.14; c.strokeStyle = INK; c.stroke(); c.lineWidth = z * 0.12; c.strokeStyle = '#c9f4ff'; c.beginPath(); c.arc(X, y, z * 1.24, PI * 1.1, PI * 1.45); c.stroke(); } icon(c, k, X - (on ? z * 0.28 : z * 0.2), y - z * 0.05, r, can || on); words(pane, `${PLANTS[k].cost}`, X + step * 0.27, y + z * 0.6, { size: S, base: 'middle', align: 'center', color: can ? CREAM : '#ffb0a4', thick: 0.26 }); });
    if (touch) return; const right = x + total + z * 0.3;
    if (kinds.length > 1) { const n1 = seat.prompt('prev').text.length, n2 = seat.prompt('next').text.length; void n1; void n2; sign(pane, app, 'next', right, y, S * 1.12, seat); }
    const say = PLANTS[kinds[me.pick] ?? 'berry'], lw = sign(pane, app, 'plant', right + (kinds.length > 1 ? S * 2.7 : 0), y, S * 1.12, seat); if (!two || pane.w > 1500) words(pane, 'Plant', right + (kinds.length > 1 ? S * 2.7 : 0) + lw + S * 0.4, y, { size: S, base: 'middle' });
    const b = (app.bagWas ??= { pick: '', t: 9 }), now = kinds[me.pick]; if (!two) { if (b.pick !== now) { b.pick = now; b.t = clock; } if (b.t > clock) b.t = clock; }
    if (!two && (w.phase === 'calm' || clock - b.t < 3)) words(pane, `${say.say}. ${say.does}`, mid, y + z * 2.05, { size: S * 0.95, align: 'center', base: 'middle', max: I.w * 0.8 });
  });
}

/** Lessons stand where they are needed, one at a time, and go when done. */
function lessons(pane, app, w, dt) {
  if (w.who.length > 1 && w.level > 0) return; const me = w.who[0], u = w.used, T = pane.touch, seat = app.devices.seats[0]; let say = null, act = null, at = null;
  const row = w.hot.filter((h) => !h.flies && h.mass < 3 && h.x > 0 && Math.hypot(h.x - me.x, h.y - me.y) < 5.5).length;
  const dry = w.plants.filter((p) => p.water < 25).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0], pond = landOf(w.level).pond;
  if (w.level === 0 && u.spray < 0.7 && w.plants[0]) { say = T ? 'Come close: she waters it' : 'Water it'; act = 'spray'; at = [w.plants[0].x, 1.5, w.plants[0].y]; }
  else if (me.tank < 22) { say = T ? 'Drink here' : 'Run in to drink'; at = [pond.x, 1.1, pond.y]; }
  else if (!u.slide && row > 1) { say = 'Slide into them'; act = 'slide'; at = [me.x, 2.3, me.y]; }
  else if (w.level === 0 && !u.plant && u.spray > 0.6 && w.seeds >= PLANTS.berry.cost && me.spot && !me.spot.id && w.t > 9) { say = 'Plant here, near the trail'; act = 'plant'; at = [me.spot.x, 0.9, me.spot.y]; }
  else if (w.level === 0 && u.plant && dry && w.wave < 3 && u.spray < 6) { say = 'Thirsty! The wetter, the bigger'; act = 'spray'; at = [dry.x, 1.7, dry.y]; }
  else if (w.level === 0 && w.wave >= 2 && !u.wild && w.phase === 'wave' && w.plants.some((p) => p.water > 88)) { const p = w.plants.reduce((a, b) => (b.water > a.water ? b : a)); say = 'Keep hosing a full one: it goes wild'; act = 'spray'; at = [p.x, 2.3, p.y]; }
  else if (!u.slide && w.wave >= 1 && w.level === 0 && w.phase === 'calm') { say = T ? 'Slide' : 'Slide. Wet ground is faster'; act = 'slide'; at = [me.x, 2.3, me.y]; }
  if (!say) return;
  const p = app.show.onScreen(...at), B = pane.size('body') * 1.02, c = pane.ctx, I = pane.inner, tw = pane.measure(say, B, ''), sw = act && !T ? (seat.prompt(act).text.length === 1 ? B * 1.5 : pane.measure(seat.prompt(act).text, B * 0.8, '') + B * 0.9) + B * 0.4 : 0, x = max(I.x, min(I.r - tw - sw, p.x - (tw + sw) / 2)); let y = max(I.y + B * 5, min(I.b - B * 5, p.y - B * 1.2 + sin(clock * 5) * B * 0.12));
  const her = app.show.onScreen(me.x, 0.8, me.y), under = Math.abs(her.x - (x + (tw + sw) / 2)) < (tw + sw) / 2 + B * 1.4 && Math.abs(her.y - y) < B * 2.2 && at[0] !== me.x; if (under) y = min(I.b - B * 4, p.y + B * 4.4);
  c.beginPath(); if (under) { c.moveTo(p.x - B * 0.35, y - B * 0.95); c.lineTo(p.x + B * 0.35, y - B * 0.95); c.lineTo(p.x, y - B * 1.5); } else { c.moveTo(p.x - B * 0.35, y + B * 0.95); c.lineTo(p.x + B * 0.35, y + B * 0.95); c.lineTo(p.x, y + B * 1.5); } c.closePath(); c.fillStyle = YEL; c.lineWidth = B * 0.18; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fill();
  if (sw) sign(pane, app, act, x, y, B); words(pane, say, x + sw, y + B * 0.04, { size: B, base: 'middle', color: YEL });
}
function thumbs(pane, app, w) {
  const c = pane.ctx, L = app.devices.touch.layout; if (!L.pause) return;
  for (const s of L.sticks) { c.globalAlpha = s.held ? 0.8 : 0.4; c.lineWidth = 4; c.strokeStyle = CREAM; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.stroke(); c.fillStyle = CREAM; c.beginPath(); c.arc(s.x + s.dx * s.r, s.y + s.dy * s.r, s.r * 0.36, 0, 7); c.fill(); }
  for (const b of L.buttons) { if (b.lost) continue; c.globalAlpha = 0.92; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fillStyle = b.held ? '#12a5e8' : INK; c.fill(); c.lineWidth = 3; c.strokeStyle = CREAM; c.stroke(); c.globalAlpha = 1; if (b.name === 'plant') icon(c, kindsOf(w)[w.who[0].pick] ?? 'berry', b.x, b.y - b.r * 0.2, b.r * 0.42); pane.text(b.say, b.x, b.y + (b.name === 'plant' ? b.r * 0.58 : 0), { size: b.name === 'plant' ? 13 : 14, align: 'center', base: 'middle', color: CREAM, max: b.r * 1.75, lines: 2, min: 0.86 }); }
  c.globalAlpha = 0.85; c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 5; for (const d of [-8, 3]) { c.strokeRect(L.pause.x + d, L.pause.y - 9, 6, 18); c.fillRect(L.pause.x + d, L.pause.y - 9, 6, 18); } c.globalAlpha = 1;
}
export const record = (app) => { app.record = (l) => recordOf(app, l); };
