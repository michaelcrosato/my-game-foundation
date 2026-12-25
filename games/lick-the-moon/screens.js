// The words and the choices. The one you are on is licked: a tongue comes in from the side and lies under it.
import { LEVELS } from './levels.js';
import { FROGS, THEMES } from './themes.js';
import { ROUND, moonFace } from './art.js';
import { frog } from './frog.js';
import { marks } from './marks.js';
import { titlePlan } from './title.js';
const PINK = '#ff4f93', TAU = Math.PI * 2, clock = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}` : s.toFixed(1)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let was = null, slide = 0, seen = null, since = 0;
const tick = (ui, app, dt) => { if (ui.focus !== was) { if (was !== null && app.screen !== 'loading') app.sound.play('move'); was = ui.focus; slide = 0; } slide = Math.min(1, slide + dt * 7); if (seen !== app.screen) { seen = app.screen; since = 0; } since += dt; };
const veil = (pane, col, a) => { pane.ctx.globalAlpha = a; pane.ctx.fillStyle = col; pane.ctx.fillRect(0, 0, pane.w, pane.h); pane.ctx.globalAlpha = 1; };
/** The tongue under a choice, from x0 to x1, its middle at y. */
function tongue(c, x0, x1, y, h) { const k = 1 - (1 - slide) ** 3, x = x0 + (x1 - x0) * k; c.lineCap = 'round'; for (const [w, col] of [[h, '#8a1450'], [h - Math.max(4, h * 0.12), PINK]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y); c.lineTo(x, y); c.stroke(); } c.strokeStyle = 'rgba(255,220,234,0.75)'; c.lineWidth = Math.max(2, h * 0.06); c.beginPath(); c.moveTo(x0, y - h * 0.27); c.lineTo(x - h * 0.1, y - h * 0.27); c.stroke(); }
const word = (pane, it, x, y, w, h, say, { size = 'body', align = 'left', col = '#fffaf0', edge = '#0a1238', right = null } = {}) => {
  const c = pane.ctx, px = typeof size === 'number' ? size : pane.size(size) * (pane.touch ? 1.08 : 1.22), pad = h * 0.42;
  if (it.focus) tongue(c, x + pad * 0.7, x + w - pad * 0.7, y + h / 2, h * 0.86);
  const line = { color: it.focus ? '#8a1450' : edge, width: px * 0.2 }, ink = it.off ? '#a8b4d8' : it.focus ? '#ffffff' : col, m = y + h / 2 + px * 0.03;
  pane.text(say, align === 'center' ? x + w / 2 : x + pad, m, { size: px, base: 'middle', align, color: ink, edge: line, max: right !== null ? w * 0.52 : w - pad * 1.4 });
  if (right !== null) pane.text(right, x + w - pad, m, { size: px, base: 'middle', align: 'right', color: ink, edge: line, max: w * 0.4 });
};
/** One of the three marks: a small moon, full or empty. */
function mark(c, x, y, r, on, pop = 1) { c.save(); c.translate(x, y); if (on) { const s = pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.5 : 1; c.scale(s, s); c.fillStyle = 'rgba(255,250,220,0.3)'; c.beginPath(); c.arc(0, 0, r * 1.4, 0, TAU); c.fill(); moonFace(c, r); } else { c.fillStyle = 'rgba(8,14,46,0.55)'; c.strokeStyle = 'rgba(255,250,240,0.75)'; c.lineWidth = Math.max(1.5, r * 0.16); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); } c.restore(); }
const go = (app, where, data) => { app.sound.play('pick'); app.go(where, data); };
const start = (app, level, more = {}) => { app.sound.play('pick'); app.play({ options: { level, climb: false, sum: 0, falls: 0, ...more } }); };

/** Rows down the screen for settings, controls and pause. */
function rows(ui, pane, app, list, top, bottom, wide = 860) {
  const I = pane.inner, tall = Math.max(pane.size('body') * 2.2, pane.touch ? 48 : 38), w = Math.min(I.w, wide), x = pane.place === 'phone-up' ? I.x : (pane.w - w) / 2;
  const got = ui.list(list, { x, y: top, w, h: bottom - top, tall, gap: 4 }, (r, it, at) => word(pane, { ...it, off: r.off }, at.x, at.y, at.w, at.h, r.say, { right: r.show ? r.show(it.value ?? r.value) : null }));
  const c = pane.ctx; c.fillStyle = '#ffffff'; if (got.from > 0) { c.beginPath(); c.moveTo(pane.w / 2 - 9, top - 5); c.lineTo(pane.w / 2 + 9, top - 5); c.lineTo(pane.w / 2, top - 15); c.fill(); } if (got.to < got.count) { const y = Math.min(bottom, top + (got.to - got.from) * (tall + 4)) + 3; c.beginPath(); c.moveTo(pane.w / 2 - 9, y); c.lineTo(pane.w / 2 + 9, y); c.lineTo(pane.w / 2, y + 10); c.fill(); }
}
const head = (pane, say) => { const I = pane.inner, px = pane.size('big') * 1.15; pane.text(say, pane.w / 2, I.y + px, { size: px, align: 'center', color: '#fffaf0', edge: { color: '#0a1238', width: px * 0.18 }, max: I.w * 0.8 }); return I.y + px * 1.7; };
const shown = (r, v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : r.max === 1 ? `${Math.round(v * 100)}%` : `${+(+v).toFixed(2)}`);

export const screens = {
  loading(ui, pane, app) { const c = pane.ctx, W = pane.w, H = pane.h, r = Math.min(W, H) * 0.13; veil(pane, '#0d1c5a', app.show ? 0.5 : 1); c.save(); c.translate(W / 2, H * 0.42); moonFace(c, r); c.restore(); const w = Math.min(W * 0.6, 420); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 16; c.beginPath(); c.moveTo(W / 2 - w / 2, H * 0.7); c.lineTo(W / 2 + w / 2, H * 0.7); c.stroke(); c.strokeStyle = PINK; c.beginPath(); c.moveTo(W / 2 - w / 2, H * 0.7); c.lineTo(W / 2 - w / 2 + w * app.loading.part, H * 0.7); c.stroke(); pane.text(app.loading.say, W / 2, H * 0.8, { align: 'center', color: '#fffaf0', max: W * 0.9 }); },
  title(ui, pane, app, dt) {
    const m = marks(app), W = pane.w, H = pane.h, p = titlePlan(W, H, pane), I = pane.inner, edge = { color: '#0a1a50', width: p.F * 0.14 }, any = m.data.levels.some((l) => l.done), k = m.next();
    pane.text('Lick the', p.x + p.F * 0.04, p.base - p.F * 0.92, { size: p.small, color: '#fffaf0', edge: { ...edge, width: p.small * 0.2 } });
    pane.text('MO', p.x, p.base, { size: p.F, color: '#fffaf0', edge }); pane.text('N', p.n, p.base, { size: p.F, color: '#fffaf0', edge });
    ui.begin('title', { first: 'play' });
    const frogs = m.open() > 1, list = [['levels', 'Levels'], ...(frogs ? [['frogs', 'Frogs']] : []), ['settings', 'Settings'], ['controls', 'Controls']];
    const x0 = p.up ? I.x : W * 0.44, w0 = I.r - x0, big = p.up ? Math.max(58, H * 0.075) : H * 0.125, y0 = p.up ? H * 0.68 : H * 0.7, px = p.up ? W * 0.085 : H * 0.07, a = ui.item('play', x0, y0, w0, big);
    word(pane, a, x0, y0, w0, big, any ? (m.all() ? 'Start again' : `Go on: ${LEVELS[k].name.toLowerCase()}`) : 'Start', { size: px, align: 'center' }); if (a.pick) start(app, m.all() ? 0 : k);
    const cols = p.up ? 2 : list.length, h = Math.max(pane.touch ? 48 : 40, H * 0.075), w = w0 / cols; list.forEach(([id, say], i) => { const X = x0 + (i % cols) * w, Y = y0 + big + (p.up ? 12 : H * 0.015) + Math.floor(i / cols) * (h + 8), it = ui.item(id, X + 2, Y, w - 4, h); word(pane, it, X + 2, Y, w - 4, h, say, { align: 'center' }); if (it.pick) go(app, id === 'frogs' ? 'levels' : id, { from: 'title', frogs: id === 'frogs' }); });
    if (app.sound.waiting && !app.devices.touch.fingers.size) pane.text(pane.touch || pane.place !== 'far' ? 'tap for sound' : 'press a key for sound', p.up ? W / 2 : I.x, p.up ? I.b - 4 : I.b - 2, { size: 'small', align: p.up ? 'center' : 'left', color: '#cfe0ff', edge: { color: '#0a1238', width: 4 }, max: p.up ? I.w : W * 0.36 });
    tick(ui, app, dt);
  },
  levels(ui, pane, app, dt) {
    const m = marks(app), W = pane.w, H = pane.h, I = pane.inner, up = H > W, c = pane.ctx; veil(pane, '#061436', 0.5);
    const top = head(pane, `${m.count()} of 30 moons`), cols = up ? 3 : 5, n = Math.ceil(10 / cols), foot = pane.touch ? 48 : Math.max(40, pane.size('body') * 2), room = I.b - top - foot * (up ? 2 : 1) - 10, cw = I.w / cols, ch = room / n, r = Math.min(cw * 0.3, ch * (up ? 0.28 : 0.27));
    ui.begin('levels', { first: app.data?.frogs ? 'frog' : `l${m.next()}` });
    LEVELS.forEach((l, i) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, 10 - row * cols), X = I.x + (I.w - inRow * cw) / 2 + (i % cols) * cw, Y = top + row * ch, can = m.reached(i), it = ui.item(`l${i}`, X + 3, Y + 2, cw - 6, ch - 4, { off: !can }), x = X + cw / 2, y = Y + ch * (up ? 0.36 : 0.35), d = m.data.levels[i];
      if (it.focus) { c.save(); c.translate(x, y); const s = r * (1.24 + 0.03 * Math.sin(app.show.time() * 5)); c.fillStyle = '#8a1450'; c.beginPath(); c.arc(0, 0, s + 3, 0, TAU); c.fill(); c.fillStyle = PINK; c.beginPath(); c.arc(0, 0, s, 0, TAU); c.fill(); c.restore(); }
      c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, r * 1.08, 0, TAU); c.clip(); const t = THEMES[i], g = c.createLinearGradient(0, -r, 0, r); t.sky.forEach((s, j) => g.addColorStop(j / 3, s)); c.fillStyle = g; c.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
      if (d.done) { c.scale(r * 0.66, r * 0.66); if (i === 5) c.translate(-0.3, 0); ROUND[i](c, { t: app.show.time(), lick: 0, look: [-3, 2] }); } else { c.fillStyle = can ? 'rgba(4,10,40,0.18)' : 'rgba(4,10,40,0.62)'; c.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2); } c.restore();
      if (!d.done) pane.text(can ? '?' : `${i + 1}`, x, y + r * 0.06, { size: r * 1.05, align: 'center', base: 'middle', color: can ? '#ffffff' : '#a8b4d8', edge: { color: '#0a1238', width: r * 0.16 } });
      const small = Math.min(pane.size('body') * (up ? 0.85 : 0.95), ch * (up ? 0.16 : 0.125)); if (can) m.of(i).forEach((on, j) => mark(c, x + (j - 1) * small * 1.25, y + r * 1.08 + small * 0.55, small * 0.42, on));
      pane.text(can ? l.name.replace('The ', '') : 'not yet', x, y + r * 1.08 + small * 2.1, { size: small, align: 'center', color: can ? '#fffaf0' : '#a8b4d8', edge: { color: '#0a1238', width: small * 0.22 }, max: cw - 8 });
      if (it.pick) start(app, i);
    });
    const y1 = I.b - foot, open = m.open(), w3 = up ? I.w : I.w * 0.4, f = ui.item('frog', I.x, up ? y1 - foot - 6 : y1, up ? I.w : I.w * 0.38, foot, { value: m.frog, options: Array.from({ length: open }, (_, i) => ({ value: i })) });
    if (f.changed) { m.setFrog(f.value); app.sound.play('lick', { chain: f.value + 1 }); }
    const fx = I.x, fy = up ? y1 - foot - 6 : y1, fw = up ? I.w : I.w * 0.38; word(pane, f, fx, fy, fw, foot, `◀ ${FROGS[m.frog].name} ▶`, { align: 'center' }); c.save(); c.translate(fx + foot * 0.75, fy + foot * 0.84); c.scale(foot * 0.62, foot * 0.62); frog(c, { skin: FROGS[m.frog].c, look: [1, -0.4] }); c.restore();
    const cx = up ? I.x : I.x + I.w * 0.39, cw2 = up ? I.w * 0.66 : I.w * 0.42, all = m.all(), g2 = ui.item('climb', cx, y1, cw2, foot, { off: !all }); word(pane, { ...g2, off: !all }, cx, y1, cw2, foot, all ? `All ten in one go${m.data.climb ? `  ${clock(m.data.climb)}` : ''}` : 'All ten in one go: lick the moon first', { align: 'center', size: Math.min(pane.size('body'), foot * 0.5) }); if (g2.pick) start(app, 0, { climb: true });
    const bx = cx + cw2 + 4, b = ui.item('back', bx, y1, I.r - bx, foot); word(pane, b, bx, y1, I.r - bx, foot, 'Back', { align: 'center' }); void w3; if (b.pick || ui.back || ui.swiped === 'right') go(app, 'title'); tick(ui, app, dt);
  },
  play(ui, pane, app) {
    const w = app.match?.world, c = pane.ctx, I = pane.inner; if (!w) return; const l = LEVELS[w.level], t = THEMES[w.level], px = pane.size('body'), edge = { color: t.veil, width: px * 0.22 }, touch = app.touching, o = app.match.ctx.options;
    if (app.demo) return;
    for (let i = 0; i < 5; i++) { const x = I.x + px * (0.8 + i * 1.7), y = I.y + px * 0.8, on = w.flies[i]; c.fillStyle = on ? 'rgba(234,255,138,0.4)' : 'rgba(8,14,46,0.3)'; c.beginPath(); c.arc(x, y, px * 0.78, 0, TAU); c.fill(); c.globalAlpha = on ? 1 : 0.55; c.fillStyle = on ? '#ffffff' : '#ffffff88'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * px * 0.24, y - px * 0.2, px * 0.16, px * 0.34, s * 0.7, 0, TAU); c.fill(); } c.fillStyle = on ? '#2a1a4a' : '#d8e0f8'; c.beginPath(); c.ellipse(x, y + px * 0.08, px * 0.28, px * 0.24, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    const right = I.r - (touch ? 56 : 0), at = (o.sum ?? 0) + w.t; pane.text(clock(at), right, I.y + px * 1.2, { size: px * 1.3, align: 'right', color: t.ui, edge }); const best = marks(app).data.levels[w.level].time; if (best && !o.climb) pane.text(`best ${clock(best)}`, right, I.y + px * 2.35, { size: 'small', align: 'right', color: t.ui, edge: { color: t.veil, width: px * 0.18 } });
    const k = app.show.card ?? 9; if (k < 2.3 && !w.goal) { const a = clamp(Math.min(k * 5, (2.3 - k) * 2.5), 0, 1), side = pane.place === 'phone-side', s = pane.size('big') * (side ? 1.1 : 1.35), y = side ? I.y + s * 0.8 : pane.h * (pane.place === 'phone-up' ? 0.2 : 0.17) + s * 0.4; c.globalAlpha = a; pane.text(side ? `${w.level + 1} of 10: ${l.name.toLowerCase()}` : l.name, pane.w / 2, y, { size: s, align: 'center', color: t.ui, edge: { color: t.veil, width: s * 0.2 }, max: side ? I.w * 0.5 : I.w }); if (!side) pane.text(`${w.level + 1} of 10`, pane.w / 2, y + s * 0.8, { size: 'small', align: 'center', color: t.ui, edge: { color: t.veil, width: 5 } }); c.globalAlpha = 1; }
    if (touch) hands(pane, app, t);
  },
  over(ui, pane, app, dt) {
    const r = app.data ?? {}, m = marks(app), l = LEVELS[r.level ?? 0], t = THEMES[r.level ?? 0], c = pane.ctx, I = pane.inner, up = pane.place === 'phone-up', o = app.match?.ctx.options ?? {}, last = (r.level ?? 0) === 9;
    if (!app.data?.kept) { ui.memory.delete('over'); app.data = { ...r, kept: true, got: m.finish(r, app.show.trail()) }; if (o.climb && !last) { app.play({ options: { level: r.level + 1, climb: true, sum: (o.sum ?? 0) + r.time, falls: (o.falls ?? 0) + r.falls } }); return; } if (o.climb) { app.data.total = (o.sum ?? 0) + r.time; app.data.climb = m.climbed(app.data.total); } }
    if (app.screen !== 'over') return; const got = app.data.got; tick(ui, app, dt); const k = since;
    const g = c.createLinearGradient(0, 0, 0, pane.h); g.addColorStop(0, t.veil + 'cc'); g.addColorStop(0.3, t.veil + '00'); g.addColorStop(0.55, t.veil + '00'); g.addColorStop(0.8, t.veil + 'dd'); g.addColorStop(1, t.veil + 'ee'); c.fillStyle = g; c.fillRect(0, 0, pane.w, pane.h);
    const px = Math.min(pane.size('huge') * (up ? 0.8 : 0.82), pane.h * 0.13), pop = 1 - Math.exp(-k * 9), say = app.data.total ? `All ten in ${clock(app.data.total)}` : last ? "It's the moon!" : `That's ${l.what}.`, y = I.y + px * (up ? 1.3 : 1);
    const lines = pane.text(say, pane.w / 2, y, { size: px * (0.7 + 0.3 * pop), align: 'center', color: '#ffffff', edge: { color: t.veil, width: px * 0.2 }, max: I.w, lines: up ? 2 : 1, gap: 1.05, min: 0.5 });
    pane.text(app.data.climb ? (app.data.climb.best ? 'Your best climb.' : `Your best is ${clock(app.data.climb.old)}.`) : l.taste, pane.w / 2, y + lines.h - px * 0.15 + pane.size('body') * 0.8, { size: pane.size('body') * 1.2, align: 'center', color: '#fff2cc', edge: { color: t.veil, width: 6 }, max: I.w, lines: 2 });
    // three marks
    const s = pane.size('body'), R = s * (up ? 0.95 : 1.05), row = pane.h * (up ? 0.72 : pane.place === 'phone-side' ? 0.64 : 0.765), gapX = Math.min(I.w / 3.05, pane.w * 0.21), tell = ['up here', `${r.flies ?? 0} of 5 flies`, `${clock(r.time ?? 0)} of ${l.par} s`];
    [true, (r.flies ?? 0) >= 5, (r.time ?? 99) <= l.par].forEach((on, i) => { const x = pane.w / 2 + (i - 1) * gapX, at = 0.25 + i * 0.22, p = clamp((k - at) / 0.25, 0, 1); if (on && p > 0 && !app.data[`m${i}`]) { app.data[`m${i}`] = 1; app.sound.play('mark', { pitch: [1, 1.26, 1.5][i] }); } mark(c, x, row, R, on && p > 0, p); pane.text(tell[i], x, row + R + s * 1.25, { size: s * (up ? 0.86 : 1), align: 'center', color: '#fffaf0', edge: { color: t.veil, width: 5 }, max: gapX - 8 }); });
    const news = last && got.first ? 'New in Levels: all ten in one go' : got.frog !== null ? `New frog: ${FROGS[got.frog].name.toLowerCase()}` : got.best && !got.first ? `Your best by ${(got.old - r.time).toFixed(1)} s` : null; if (news && k > 0.8) pane.text(news, pane.w / 2, row - R - s * 0.75, { align: 'center', color: '#ffe48a', edge: { color: t.veil, width: 6 }, max: I.w });
    if (!app.data.free) { app.data.free = k > 0.1 && !app.devices.seats.some((seat) => ['left', 'right', 'up', 'down'].some((n) => (seat.menus.get(n)?.t ?? 0) > 0)); ui.move = null; }      // the run you came in with is still in your thumb: until you let go it chooses nothing
    ui.begin('over', { first: last ? 'levels' : 'next' });
    const h = Math.max(pane.touch ? 48 : 44, s * 2.2), list = [last ? ['levels', 'Levels'] : ['next', `Next: ${LEVELS[r.level + 1]?.name.toLowerCase()}`], ['again', 'Again'], last ? ['title', 'Back to the pond'] : ['levels', 'Levels']], W = Math.min(I.w, 900), wide = up ? [1, 0.5, 0.5] : [0.5, 0.25, 0.25]; let x = (pane.w - W) / 2, yy = I.b - h * (up ? 2.1 : 1);
    if (last && !up) wide.splice(0, 3, 0.28, 0.28, 0.44);
    list.forEach(([id, say2], i) => { const w = W * wide[i], it = ui.item(id, x + 2, yy, w - 4, h); word(pane, it, x + 2, yy, w - 4, h, say2, { align: 'center' }); if (it.pick) { if (id === 'next') start(app, r.level + 1); else if (id === 'again') start(app, r.level, o.climb ? { level: 0, climb: true } : {}); else if (id === 'title') { app.sound.play('pick'); app.quit(); } else { app.match = null; go(app, 'levels'); } } x += w; if (up && i === 0) { x = (pane.w - W) / 2; yy += h * 1.1; } });
    if (ui.back) { app.match = null; go(app, 'levels'); }
  },
  pause(ui, pane, app, dt) {
    const t = THEMES[app.match?.world.level ?? 0]; veil(pane, t.veil, 0.62); let top = head(pane, 'Paused'); if (app.notice) { pane.text(app.notice, pane.w / 2, top, { size: 'small', align: 'center', color: '#fff2cc', max: pane.inner.w, lines: 3 }); top += pane.size('small') * 3.6; }
    ui.begin('pause', { first: 'resume' });
    const o = app.begun?.options ?? {}; rows(ui, pane, app, [{ id: 'resume', say: 'Go on', do: () => { app.sound.play('pick'); app.resume(); } }, { id: 'again', say: 'Start this level again', do: () => start(app, o.level ?? 0, o.climb ? { climb: true, sum: (o.sum ?? 0) + app.match.world.t } : {}) }, { id: 'levels', say: 'Levels', do: () => { app.match = null; go(app, 'levels'); } }, { id: 'settings', say: 'Settings', do: () => go(app, 'settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => go(app, 'controls', { from: 'pause' }) }, { id: 'quit', say: 'Back to the pond', do: () => { app.sound.play('pick'); app.quit(); } }], top, pane.inner.b, 520);
    if (ui.back || ui.pause || ui.swiped) app.resume(); tick(ui, app, dt);
  },
  settings(ui, pane, app, dt) { veil(pane, '#061436', 0.6); const top = head(pane, 'Settings'); ui.begin('settings'); rows(ui, pane, app, app.settingRows().map((r) => ({ ...r, show: (v) => shown(r, v), do: (v) => app.set(r.id, v) })).concat({ id: 'back', say: 'Back', do: () => go(app, app.data?.from ?? 'title') }), top, pane.inner.b - 12); if (ui.back || ui.swiped === 'right') go(app, app.data?.from ?? 'title'); tick(ui, app, dt); },
  controls(ui, pane, app, dt) {
    veil(pane, '#061436', 0.6); const pad = app.devices.seats[0].device?.startsWith('pad'), top = head(pane, app.waiting ? 'Press the new one' : 'Controls'); ui.begin('controls');
    const list = pane.touch ? [{ id: 'move', say: 'Left thumb, low down', show: () => 'run' }, { id: 'jump', say: 'Right button', show: () => 'jump' }, { id: 'lick', say: 'Hold it in the air', show: () => 'lick' }] : [...app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pad ? r.pad : r.keys).slice(0, 3).join('  '), do: () => r.canChange && app.rebind(r.name) })), { id: 'reset', say: 'Put them back', do: () => app.resetButtons() }];
    const end = pane.touch ? pane.inner.b : pane.inner.b - pane.size('body') * 5; rows(ui, pane, app, [...list, { id: 'back', say: 'Back', do: () => go(app, app.data?.from ?? 'title') }], top, end);
    if (!pane.touch) pane.text('On the ground it jumps. In the air, hold it to lick the nearest thing and swing. Let go to fly.', pane.w / 2, end + pane.size('body') * 1.6, { align: 'center', color: '#fff2cc', max: Math.min(pane.inner.w, 860), lines: 3 });
    if (!app.waiting && (ui.back || ui.swiped === 'right')) go(app, app.data?.from ?? 'title'); tick(ui, app, dt);
  },
};
/** The thumbs' places: a pad to run on and a big tongue to press. */
function hands(pane, app, t) {
  const c = pane.ctx, L = app.devices.touch.layout; c.lineCap = 'round';
  for (const s of L.sticks) { c.globalAlpha = s.held ? 0.85 : 0.5; c.fillStyle = 'rgba(8,14,46,0.35)'; c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill(); c.stroke(); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(s.x + d * s.r * 0.62, s.y - 8); c.lineTo(s.x + d * s.r * 0.78, s.y); c.lineTo(s.x + d * s.r * 0.62, s.y + 8); c.stroke(); } c.fillStyle = '#7be04c'; c.beginPath(); c.arc(s.x + s.dx * s.r, s.y + s.dy * s.r * 0.4, s.r * 0.36, 0, TAU); c.fill(); }
  const w = app.match?.world, air = w && w.b.g < 0;
  for (const b of L.buttons) { if (b.lost) continue; c.globalAlpha = b.held ? 1 : 0.8; c.fillStyle = '#8a1450'; c.beginPath(); c.arc(b.x, b.y + 3, b.r + 2, 0, TAU); c.fill(); c.fillStyle = b.held ? '#ff8ab8' : PINK; c.beginPath(); c.arc(b.x, b.y + (b.held ? 2 : 0), b.r, 0, TAU); c.fill(); c.globalAlpha = 1; pane.text(air ? 'lick' : 'jump', b.x, b.y + 1, { size: 19, align: 'center', base: 'middle', color: '#ffffff', max: b.r * 1.8 }); }
  c.globalAlpha = 0.85; c.fillStyle = 'rgba(8,14,46,0.4)'; c.beginPath(); c.arc(L.pause.x, L.pause.y, 20, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(L.pause.x - 7, L.pause.y - 8, 5, 16); c.fillRect(L.pause.x + 2, L.pause.y - 8, 5, 16); c.globalAlpha = 1; void t;
}
