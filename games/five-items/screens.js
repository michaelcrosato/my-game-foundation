// Every screen: the band along the top in play, and menus that all sit at the bottom, under the same thumb.
import { DEPTS, ITEMS, CARTS, MEETS, K } from './goods.js';
import { LOOK } from './places.js';
import { icon, wanted, star, rect, ell, poly, shade, THINGS, trolley } from './paint.js';
import { STAMPS, givesWhat, reacts } from './card.js';
import { has } from './rules.js';

const INK = '#17304a', WHITE = '#ffffff', GREEN = '#1f9d5a', YELLOW = '#ffcf1a', NIGHT = '#123b34', RED = '#e8371c', TAU = Math.PI * 2;
const cap = (s) => s[0].toUpperCase() + s.slice(1), num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const NAMES = { tin: 'Tins', jar: 'Jars', orange: 'Oranges', cabbage: 'Cabbages', melon: 'Melons', loaf: 'Loaves', cake: 'Cakes', sack: 'Flour sacks', pack: 'Frozen packets', ice: 'Ice blocks', fish: 'Fish', crab: 'Crabs', block: 'Building blocks', ball: 'Balls', drum: 'Toy drums', pot: 'Flower pots', gnome: 'Gnomes', basket: 'Baskets', box: 'Cereal boxes', letter: 'Letters', shopper: 'People', cart: 'Trolleys' };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** Something to press: a solid block like the shelves, with a lid and a front. It goes down when pressed. */
function block(ui, pane, id, x, y, w, h, { words, more, col = WHITE, ink = INK, size, art, off, dial } = {}) {
  const it = ui.item(id, x, y, w, h, { off, ...dial }), c = pane.ctx, d = 9, down = it.press ? 6 : 0, face = it.focus && !pane.touch ? shade(col, col === WHITE ? -0.0 : 0.18) : col;
  c.globalAlpha = 0.3; rect(c, x + 6, y + 8, w, h, '#0c1a2a'); c.globalAlpha = 1;
  rect(c, x, y + h - d - 1, w, d + 1, col === WHITE ? '#b4c3d4' : shade(col, -0.32)); rect(c, x, y + down, w, h - d, face);
  if (it.focus && !pane.touch) { c.strokeStyle = YELLOW; c.lineWidth = 4; c.strokeRect(x + 4, y + 4 + down, w - 8, h - d - 8); }
  const mid = y + down + (h - d) / 2, s = size ?? pane.size('big'); let left = x + 14, room = w - 28;
  if (art) { art(c, x + (words ? h * 0.46 : w / 2), mid, Math.min((h - d) * 0.95, 80)); if (words) { left += h * 0.62; room -= h * 0.62; } }
  if (words) { const two = !!more, centre = !art && !dial; pane.text(words, centre ? x + w / 2 : left, two ? mid - s * (pane.place === 'far' ? 0.12 : 0.02) : mid + s * 0.04, { size: s, weight: 900, color: ink, align: centre ? 'center' : 'left', base: two ? 'alphabetic' : 'middle', max: dial ? room * 0.55 : room }); if (two) pane.text(more, centre ? x + w / 2 : left, mid + Math.max(s * 0.62, pane.place === 'far' ? pane.size('small') * 0.95 : 0), { size: Math.max(14, pane.place === 'far' ? pane.size('small') * 0.95 : 0, s * 0.55), weight: 700, color: ink, align: centre ? 'center' : 'left', max: room }); }
  return it;
}
const cog = (c, x, y, s, col = INK) => { star(c, x, y, s * 0.36, 8, col, 0.2, 0.74); ell(c, x, y, s * 0.12, s * 0.12, WHITE); };
const cardArt = (c, x, y, s) => { c.save(); c.translate(x, y); c.rotate(-0.12); rect(c, -s * 0.42, -s * 0.28, s * 0.84, s * 0.56, GREEN); for (let i = 0; i < 6; i++) star(c, (-0.25 + (i % 3) * 0.25) * s, (-0.11 + Math.floor(i / 3) * 0.23) * s, s * 0.09, 7, i < 4 ? YELLOW : '#0f6b3b', 0, 0.7); c.restore(); };

/** Where the menus go: the bottom of a phone held upright, a column at the side everywhere else. */
function foot(pane, tall) { const I = pane.inner, up = pane.place === 'phone-up'; if (up) return { x: I.x + 2, w: I.w - 4, b: I.b - 6, up }; const w = pane.place === 'far' ? Math.min(pane.w * 0.31, Math.max(380, pane.h * 0.53)) : pane.w * 0.31; return { x: pane.place === 'phone-side' ? I.r - w : I.x, w, b: I.b - (pane.place === 'far' ? 8 : 0), up }; }
const row = (pane) => (pane.place === 'phone-side' ? 54 : pane.place === 'far' ? Math.max(64, pane.h * 0.088) : 64);
const veil = (pane, a, col = '#0c1a2a') => { const c = pane.ctx; c.globalAlpha = a; rect(c, 0, 0, pane.w, pane.h, col); c.globalAlpha = 1; };

export const screens = {
  loading(ui, pane, app) {
    const c = pane.ctx, w = pane.w, h = pane.h; rect(c, 0, 0, w, h, '#f1ede2'); rect(c, 0, h * 0.62, w, h * 0.38, NIGHT);
    pane.text('Five items', w / 2, h * 0.36, { size: Math.min(84, w * 0.2), weight: 900, align: 'center', color: '#1d3fbf', max: w * 0.9 }); pane.text('or fewer', w / 2, h * 0.36 + Math.min(80, w * 0.19), { size: Math.min(84, w * 0.2), weight: 900, align: 'center', color: '#1d3fbf', max: w * 0.9 });
    const u = 44, x = w * (0.1 + 0.8 * app.loading.part); c.save(); c.translate(x, h * 0.62); trolley(c, u, 0, {}); c.restore(); rect(c, 0, h * 0.62 + 20, x, 8, YELLOW);
    pane.text(app.loading.say, w / 2, h * 0.74, { size: 'body', weight: 700, align: 'center', color: '#dfeee9', max: w * 0.9 });
  },

  title(ui, pane, app) {
    const S = app.look, p = app.card.p, F = foot(pane), trip = app.store.load('trip', 1), r = row(pane), g = 10, c = pane.ctx; ui.begin('title', { first: 'play' });
    const carts = app.card.carts, day = p.day?.day === today() ? `Best ${num(p.day.best)}` : 'Same for everyone';
    const y2 = F.b - r, y1 = y2 - g - r, sq = r + 2;
    if (!F.up && pane.place === 'far') { pane.text('Pull back, let go, crash through the lot.', F.x, pane.inner.y + 40, { size: 'big', weight: 900, color: '#dfeee9', max: F.w, lines: 3 }); }
    const half = (F.w - g) / 2, small = pane.size('body') * 1.15;
    if (trip) { if (block(ui, pane, 'fresh', F.x, y1, half, r, { words: 'New trip', more: 'Instead of this one', size: small }).pick) { app.store.erase('trip'); S.newTitle(); app.play({ seed: S.titleSeed }); return; } daily(F.x + half + g, half); }
    else if (app.card.has('rush', true)) { const third = F.up ? (F.w - g * 2) / 3 : half; daily(F.x, third); wheels(F.x + third + g, third); if (block(ui, pane, 'rush', F.up ? F.x + (third + g) * 2 : F.x, F.up ? y1 : y1 - g - r, third, r, { words: 'Rush hour', more: p.rush ? 'On' : 'Off', size: small }).pick) { p.rush = !p.rush; app.card.save(); S.title = null; } }
    else { daily(F.x, half); wheels(F.x + half + g, half); }
    function daily(x, w) { if (block(ui, pane, 'daily', x, y1, w, r, { words: 'Today\'s shop', more: trip ? 'Instead of this one' : day, size: small }).pick) { app.store.erase('trip'); app.play({ seed: `day ${today()}`, options: { daily: true, day: today(), keep: 'cola', rush: false, cart: 'wonky', pool: null } }); } }
    function wheels(x, w) { const k = app.card.options.cart, it = block(ui, pane, 'cart', x, y1, w, r, { words: 'Trolley', more: CARTS[k].name, size: small }); if (it.pick && carts.length < 2) app.go('card', { from: 'title' }); else if (it.pick) { p.cart = carts[(carts.indexOf(k) + 1) % carts.length]; app.card.save(); S.title = null; app.sound.play('click'); } }
    const wide = F.w - (sq + g) * 2;
    const go = trip ? block(ui, pane, 'play', F.x, y2, wide, r, { words: 'Carry on', more: `${DEPTS[trip.plan[trip.room]].name}, ${trip.pushes} pushes left`, col: GREEN, ink: WHITE, size: pane.size('big') }) : block(ui, pane, 'play', F.x, y2, wide, r, { words: 'Start', col: GREEN, ink: WHITE, size: pane.size('big') * 1.35 });
    if (go.pick) { if (trip) app.play({ options: { saved: trip } }); else { app.fromTitle = true; app.play({ seed: S.titleSeed }); } }
    if (block(ui, pane, 'card', F.x + wide + g, y2, sq, r, { art: cardArt }).pick) app.go('card', { from: 'title' });
    if (block(ui, pane, 'settings', F.x + wide + g + sq + g, y2, sq, r, { art: cog }).pick) app.go('settings', { from: 'title' });
    if (app.wantsKey) { rect(c, 0, 0, pane.w, 34, NIGHT); pane.text('Press any key once for sound', pane.w / 2, 23, { size: 'small', weight: 700, align: 'center', color: WHITE, max: pane.w * 0.9 }); }
  },

  play(ui, pane, app, dt) {
    const w = app.match?.world, S = app.look; if (!w) return; const c = pane.ctx, L = LOOK[w.plan[w.room]], u = S.u;
    for (const n of S.notes) n.t += dt; S.notes = S.notes.filter((n) => n.t < n.long);
    if (pane.place === 'phone-up') top(pane, app, w, S, L); else sides(pane, app, w, S, L);
    chain(pane, w, S, dt); pops(pane, S, dt); stands(pane, w, S, L);
    if (!app.demo) { thumb(pane, app, w, S); hints(pane, app, w, S); corner(pane, app); }
  },

  pause(ui, pane, app) {
    veil(pane, 0.55); const F = foot(pane), r = row(pane), g = 10; ui.begin('pause', { first: 'resume' }); let y = F.b - r; const third = (F.w - g * 2) / 3, s = pane.size('body') * 1.2;
    if (block(ui, pane, 'resume', F.x, y, F.w, r, { words: 'Go on', col: GREEN, ink: WHITE, size: pane.size('big') * 1.2 }).pick) app.resume(); y -= g + r;
    if (block(ui, pane, 'settings', F.x, y, third, r, { words: 'Settings', size: s }).pick) app.go('settings', { from: 'pause' });
    if (block(ui, pane, 'controls', F.x + third + g, y, third, r, { words: 'Controls', size: s }).pick) app.go('controls', { from: 'pause' });
    if (block(ui, pane, 'quit', F.x + (third + g) * 2, y, third, r, { words: 'Leave', size: s }).pick) { app.look.newTitle(); app.quit(); return; }
    const tell = app.notice ?? 'The shop only moves while you do. Leave whenever you like: it keeps your place.', bs = pane.size('body') * 1.15, many = Math.min(4, pane.rows(tell, bs, 700, F.w).length); y -= 16 + many * bs * 1.25; pane.text(tell, F.x, y + bs, { size: bs, weight: 700, color: WHITE, max: F.w, lines: 4 });
    pane.text('Paused', F.x, y - bs * 0.5, { size: pane.size('huge') * 1.2, weight: 900, color: WHITE, max: F.w });
    if (ui.back || ui.pause) app.resume();
  },

  settings(ui, pane, app) { sheet(ui, pane, app, 'settings', 'Settings', app.settingRows().map((r) => ({ ...r, show: (v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${Math.round(v * 100)}%`), do: (v) => app.set(r.id, v) }))); },
  controls(ui, pane, app) {
    const pad = app.devices.seats[0].device?.startsWith('pad'), touch = pane.touch;
    sheet(ui, pane, app, 'controls', app.waiting ? 'Press the new key' : 'Controls', touch ? [{ id: 'a', say: 'Thumb down, pull back, let go' }, { id: 'b', say: 'Again while she rolls, to keep going' }, { id: 'c', say: 'Back to where it began: no push' }] : [...app.controlRows().filter((r) => (pad ? r.pad : r.keys)?.length).map((r) => ({ id: r.name, say: r.say, show: () => (pad ? r.pad : r.keys).join('  '), do: () => r.canChange && app.rebind(r.name) })), { id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }]);
  },

  card(ui, pane, app) {
    const c = pane.ctx, I = pane.inner, p = app.card.p, up = pane.place === 'phone-up', cols = up ? 3 : 6, rows = 12 / cols; rect(c, 0, 0, pane.w, pane.h, '#0f6b3b'); ui.begin('card', { first: 'back' });
    for (let i = 0; i < 9; i++) { c.globalAlpha = 0.09; star(c, pane.w * ((i * 0.37) % 1), pane.h * ((i * 0.29 + 0.1) % 1), 90, 13, WHITE, i, 0.8); c.globalAlpha = 1; }
    const wide = Math.min(I.w, 1100), x0 = (pane.w - wide) / 2, big = pane.size('huge'), F = row(pane), bottom = I.b - 6 - F, found = Object.keys(p.met).filter((k) => MEETS[k]);
    pane.text('Nan\'s loyalty card', x0, I.y + big, { size: big, weight: 900, color: WHITE, max: wide });
    pane.text(`${Object.keys(p.stamps).length} of 12 stamps. ${num(p.points)} points in ${p.trips} ${p.trips === 1 ? 'trip' : 'trips'}.`, x0, I.y + big + pane.size('body') * 1.6, { size: pane.size('body') * 1.1, weight: 700, color: '#d5f2e2', max: wide });
    const y0 = I.y + big + pane.size('body') * 2.4, foundH = pane.size('small') * (up ? 4.6 : 2.4), g = 8, cw = (wide - g * (cols - 1)) / cols, ch = (bottom - 14 - foundH - y0 - g * (rows - 1)) / rows, s = Math.min(pane.place === 'far' ? 30 : 15.5, cw * 0.15, ch * 0.15);
    STAMPS.forEach((st, i) => {
      const x = x0 + (i % cols) * (cw + g), y = y0 + Math.floor(i / cols) * (ch + g), got = !!p.stamps[st.id], m = Math.min(ch * 0.27, cw * 0.27); rect(c, x, y, cw, ch, got ? '#fff8df' : '#0c5a31');
      if (got) { star(c, x + cw / 2, y + ch * 0.34, m * 1.25, 13, YELLOW, i, 0.8); prize(c, st, x + cw / 2, y + ch * 0.34, m * 1.5); pane.text(givesWhat(st), x + cw / 2, y + ch * 0.78, { size: s * 1.15, weight: 900, align: 'center', color: INK, max: cw - 10, lines: 2, gap: 0.95 }); }
      else { c.setLineDash([5, 6]); c.strokeStyle = '#6fbf93'; c.lineWidth = 2; c.beginPath(); c.arc(x + cw / 2, y + ch * 0.27, m * 0.72, 0, TAU); c.stroke(); c.setLineDash([]); pane.text(String(i + 1), x + cw / 2, y + ch * 0.27 + 1, { size: m, weight: 900, align: 'center', base: 'middle', color: '#6fbf93' }); pane.text(st.say, x + cw / 2, y + ch * 0.62, { size: s, weight: 700, align: 'center', color: '#e4f7ec', max: cw - 10, lines: 3, gap: 1.05 }); }
    });
    pane.text(found.length ? `Reactions found, ${found.length} of ${reacts}: ${found.map((k) => MEETS[k]).join(', ')}` : `Some things in the trolley react with each other. There are ${reacts} to find.`, x0, bottom - foundH + pane.size('small') * 0.6, { size: pane.size('small') * 1.1, weight: 700, color: '#d5f2e2', max: wide, lines: up ? 3 : 1 });
    if (block(ui, pane, 'back', x0, bottom, wide, F, { words: 'Back', size: pane.size('big') * 1.1 }).pick || ui.back || ui.swiped === 'right') app.go(app.data?.from ?? 'title', app.data?.back);
  },

  over(ui, pane, app, dt) {
    const r = app.data ?? {}, c = pane.ctx, I = pane.inner, F = foot(pane), h = row(pane), g = 10; if (!r.tally) return;
    if (app.told !== r) { app.told = r; app.news = app.demo ? { fresh: [], record: false } : app.card.trip({ ...r, day: today() }); app.printed = 0; app.beeped = -1; }
    app.printed = Math.min(1, app.printed + dt / 1.9); veil(pane, 0.6); ui.begin('over', { first: 'again' });
    const { fresh, record } = app.news, up = F.up, tw = up ? Math.min(330, pane.w - 44) : pane.place === 'far' ? pane.h * 0.62 : Math.min(330, pane.w * 0.4), x = pane.place === 'phone-side' ? I.x + 40 : (pane.w - tw) / 2, bottom = up ? F.b - h * 2 - g - 22 : pane.h - 14, topY = up ? Math.max(I.y, 14) : 14, tallest = bottom - topY;
    // the receipt comes out line by line
    const lines = [], put = (a, b, o = {}) => lines.push({ a, b, k: 1, ...o });
    put(r.won ? 'Out of the shop!' : 'The shop is shut', null, { k: 2.1, head: true }); put(r.won ? `All ${r.rooms} departments, ${r.pushed} pushes` : `You got to ${DEPTS[r.dept]?.name ?? 'the door'}, ${r.room} of ${r.rooms}`, null); put(null);
    for (const [k, n] of Object.entries(r.tally).sort((p, q) => q[1] - p[1]).slice(0, fresh.length > 1 ? 4 : 6)) put(NAMES[k] ?? k, num(n), { art: k });
    put('Longest roll', num(r.best), { bold: true }); for (const m of r.met.slice(0, 2)) put(MEETS[m], 'Reacted', { bold: true }); if (r.extra) put('To spare: items and pushes', `+${num(r.extra)}`); put(null);
    put(record ? 'Points, your best' : 'Points', num(r.score), { k: 2.3, total: true }); if (!record) put('Your best', num(app.card.p.best)); 
    const units = 1.32 * lines.reduce((q, l) => q + (l.a === null ? 0.7 : l.k * 0.86 + 0.14), 0) + (fresh.length ? Math.min(3, fresh.length) * 2.9 + 1.7 : 3.6) + 2.6, s = Math.min(pane.place === 'far' ? 99 : 19, tallest / units);
    const step = s * 1.32, body = lines.reduce((q, l) => q + (l.a === null ? 0.7 : l.k * 0.86 + 0.14), 0) * step, news = fresh.length ? Math.min(3, fresh.length) * s * 2.9 + s * 1.7 : s * 3.6, full = Math.min(tallest, body + news + s * 2.6), shown = full * app.printed, y0 = topY + (tallest - full) * (up ? 0.35 : 0.5);
    c.save(); c.beginPath(); c.rect(x - 8, y0, tw + 16, shown + 1); c.clip(); const slide = y0 + shown - full;
    c.globalAlpha = 0.35; rect(c, x + 9, slide + 10, tw, full, '#0c1a2a'); c.globalAlpha = 1; rect(c, x, slide, tw, full - 6, '#fffdf6'); for (let i = 0; i < tw / 10; i++) poly(c, [[x + i * 10, slide + full - 7], [x + i * 10 + 5, slide + full], [x + i * 10 + 10, slide + full - 7]], '#fffdf6');
    let y = slide + s * 0.9; const P = 18;
    for (const l of lines) {
      if (l.a === null) { c.strokeStyle = '#9aa7ae'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x + P, y + step * 0.35); c.lineTo(x + tw - P, y + step * 0.35); c.stroke(); c.setLineDash([]); y += step * 0.7; continue; }
      const z = l.k * 0.86 + 0.14, fs = s * l.k, base = y + step * z * 0.76, heavy = l.head || l.total || l.bold ? 900 : 700;
      pane.text(l.a, x + P, base, { size: l.total ? s * 1.25 : fs, weight: heavy, color: l.head && !r.won ? '#b3230f' : INK, max: l.b ? (tw - P * 2) * (l.total ? 0.42 : 0.7) : tw - P * 2, lines: l.total ? 1 : 1 });
      if (l.b) pane.text(l.b, x + tw - P, base, { size: fs, weight: 900, align: 'right', color: l.total ? '#1d3fbf' : INK, max: (tw - P * 2) * (l.total ? 0.56 : 0.29) });
      y += step * z;
    }
    y += s * 0.5;
    if (fresh.length) { rect(c, x, y, tw, news - s * 0.3, YELLOW); pane.text(fresh.length > 1 ? 'New stamps on your card' : 'A new stamp on your card', x + P, y + s * 1.25, { size: s * 1.1, weight: 900, color: INK, max: tw - P * 2 }); fresh.slice(0, 3).forEach((st, i) => { const q = y + s * 1.6 + i * s * 2.9 + s * 1.3; ell(c, x + P + s * 1.2, q, s * 1.25, s * 1.25, WHITE); prize(c, st, x + P + s * 1.2, q, s * 2); pane.text(givesWhat(st), x + P + s * 3, q - s * 0.05, { size: s * 1.25, weight: 900, color: INK, max: tw - P * 2 - s * 3 }); pane.text(st.say, x + P + s * 3, q + s * 1, { size: Math.max(13.5, s * 0.82), weight: 700, color: INK, max: tw - P * 2 - s * 3 }); }); }
    else { const keep = app.card.p.keep; if (keep) { icon(c, keep, x + P + s * 1.2, y + s * 1.5, s * 2.8); pane.text(`Nan keeps the ${ITEMS[keep].name.toLowerCase()} for next time`, x + P + s * 3, y + s * 1.8, { size: s, weight: 700, color: INK, max: tw - P * 2 - s * 3 }); } }
    c.restore(); rect(c, x - 14, y0 - 8, tw + 28, 10, '#2f3743');
    const beep = Math.floor(app.printed * lines.length); if (beep !== app.beeped && app.printed < 1) { app.beeped = beep; app.sound.play('till', { pitch: 1 + beep * 0.02 }); }
    let by = F.b - h; const third = (F.w - g) / 2;
    if (block(ui, pane, 'again', F.x, by, F.w, h, { words: r.daily ? 'Today\'s shop again' : 'Another trip', col: GREEN, ink: WHITE, size: pane.size('big') * 1.2 }).pick) { app.look.newTitle(); if (r.daily) app.play({ seed: `day ${today()}`, options: { daily: true, keep: 'cola', rush: false, cart: 'wonky', pool: null } }); else app.play(); return; }
    by -= g + h; if (block(ui, pane, 'card', F.x, by, third, h, { words: 'Card', art: cardArt, size: pane.size('body') * 1.3 }).pick) app.go('card', { from: 'over', back: r });
    if (block(ui, pane, 'home', F.x + third + g, by, third, h, { words: 'Way out', size: pane.size('body') * 1.3 }).pick) { app.look.newTitle(); app.quit(); }
  },
};

function prize(c, st, x, y, s) {
  if (st.item) icon(c, st.item, x, y, s);
  else if (st.cart) { c.save(); c.translate(x, y + s * 0.22); trolley(c, s * 0.72, -0.5, { r: CARTS[st.cart].r }); c.restore(); }
  else if (st.rush) { ell(c, x, y, s * 0.36, s * 0.36, WHITE); c.strokeStyle = INK; c.lineWidth = s * 0.07; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, s * 0.36, 0, TAU); c.moveTo(x, y); c.lineTo(x, y - s * 0.24); c.moveTo(x, y); c.lineTo(x + s * 0.15, y + s * 0.08); c.stroke(); }
  else { const cols = st.scarf === 'gold' ? ['#f0a31c', '#fff3b8'] : ['#e23d2e', '#f5b81c', '#24a05a', '#2766c9']; for (let i = 0; i < 7; i++) { c.save(); c.translate(x + (i - 3) * s * 0.12, y + Math.sin(i * 1.1) * s * 0.14); rect(c, -s * 0.07, -s * 0.12, s * 0.14, s * 0.26, cols[i % cols.length]); c.restore(); } }
}

function sheet(ui, pane, app, id, title, rows) {
  const c = pane.ctx, I = pane.inner, up = pane.place === 'phone-up', wide = Math.min(I.w, 760), x = (pane.w - wide) / 2, h = row(pane), y0 = I.b - 6 - h; rect(c, 0, 0, pane.w, pane.h, '#1d3fbf');
  for (let i = 0; i < 8; i++) { c.globalAlpha = 0.12; star(c, pane.w * ((i * 0.41 + 0.1) % 1), pane.h * ((i * 0.23) % 1), 110, 13, '#0c1a5a', i, 0.8); c.globalAlpha = 1; }
  ui.begin(id); const tall = h - 8, g = 9, big = pane.size('huge'), need = rows.length * (tall + g), top = Math.max(I.y + big * 1.35, y0 - 14 - need), s = pane.size('body') * 1.25;
  pane.text(title, x, top - big * 0.35, { size: big, weight: 900, color: WHITE, max: wide });
  const seen = ui.list(rows, { x, y: top, w: wide, h: y0 - 8 - top, tall, gap: g }, (r, it, at) => {
    const d = 7; rect(c, at.x, at.y + at.h - d, at.w, d, '#b3bfcc'); rect(c, at.x, at.y, at.w, at.h - d, WHITE); const v = it.value ?? r.value;
    if (r.max !== undefined && !r.options) rect(c, at.x, at.y + at.h - d - 7, at.w * ((v - (r.min ?? 0)) / (r.max - (r.min ?? 0))), 7, GREEN);
    if (it.focus && !pane.touch) { c.strokeStyle = YELLOW; c.lineWidth = 4; c.strokeRect(at.x + 3, at.y + 3, at.w - 6, at.h - d - 6); }
    const m = at.y + (at.h - d) / 2; pane.text(r.say, at.x + 14, m, { size: s, weight: 900, base: 'middle', color: INK, max: r.show ? at.w * 0.55 : at.w - 28 }); if (r.show) pane.text(r.show(v), at.x + at.w - 14, m, { size: s, weight: 900, base: 'middle', align: 'right', color: '#1d3fbf', max: at.w * 0.38 });
  });
  if (seen.to - seen.from < seen.count) pane.text(`${seen.from + 1} to ${seen.to} of ${seen.count}`, x + wide, top - 8, { size: 'small', weight: 700, align: 'right', color: '#c9d6ff' });
  const out = () => app.go(app.data?.from ?? 'title', app.data?.back);
  if (block(ui, pane, 'back', x, y0, wide, h, { words: 'Back', col: GREEN, ink: WHITE, size: pane.size('big') * 1.1 }).pick) out(); else if (!app.waiting && (ui.back || ui.swiped === 'right')) out();
}

// ---- in play ---------------------------------------------------------------------------------------------------------
const aim = (w) => { const R = w.rooms[w.room], D = DEPTS[w.plan[w.room]]; return w.room === 0 ? 'Out of the car park, into the shop' : R.open ? `To ${DEPTS[w.plan[w.room + 1]].name}, through the door` : w.plan[w.room] === 'tills' ? 'Get to the express till' : `Get ${D.wants}`; };
function slots(pane, w, S, x, y, s, g) {
  const c = pane.ctx; for (let i = 0; i < 5; i++) { const q = x + i * (s + g), it = w.items[i]; rect(c, q, y, s, s, 'rgba(255,255,255,.17)'); rect(c, q, y + s - 3, s, 3, 'rgba(0,0,0,.22)'); if (!it) continue; const out = i === 0 && w.items.length === 5 && w.stands.some((t) => t.open && t.room === w.room); const pop = S.takeAt?.id === it.id ? 1 + Math.max(0, 0.5 - S.takeAt.t) : 1; rect(c, q, y, s, s - 3, out ? '#ffb199' : '#ffffff'); icon(c, it.id === 'egg' && it.hen ? 'hen' : it.id, q + s / 2, y + s / 2 - 1, s * 0.92 * pop); if (it.n > 1) { ell(c, q + s - 6, y + 7, 9, 9, YELLOW); pane.text(String(it.n), q + s - 6, y + 7.5, { size: 14, weight: 900, align: 'center', base: 'middle', color: INK }); } }
}
function pushes(pane, w, S, x, y, s) {
  const c = pane.ctx, n = w.pushes, low = n <= 1 && w.room > 0, hot = S.gift && S.gift.t < 0.5, free = w.free; const k = hot ? 1.25 - S.gift.t * 0.5 : low ? 1 + Math.sin(S.t * 6) * 0.05 : 1;
  star(c, x, y, s * 0.62 * k, 13, low ? RED : YELLOW, Math.floor(w.pushed) * 0.35, 0.82); pane.text(String(n), x, y + s * 0.03, { size: s * 0.8 * k, weight: 900, align: 'center', base: 'middle', color: low ? WHITE : INK });
}
function news(S) { return S.notes.find((n) => n.kind === 'meet') ?? S.notes.find((n) => n.kind === 'main') ?? S.notes.find((n) => n.kind === 'gift') ?? S.notes.find((n) => n.kind === 'place') ?? null; }
function said(pane, n, x, y, w, h, S) {
  const c = pane.ctx, meet = n.kind === 'meet' || n.kind === 'gift', q = Math.min(1, n.t * 7), far = pane.place === 'far', s = far ? h * 0.36 : Math.min(27, h * 0.4), side = pane.place === 'phone-side'; rect(c, x, y, w * q, h, meet ? YELLOW : WHITE); if (q < 1) return; let left = x + 10, room = w - 20; const pic = far ? h : Math.min(h, 66); if (n.icon) { icon(c, n.icon, x + pic * 0.44, y + h / 2, pic * 0.8); left += pic * 0.76; room -= pic * 0.76; }
  const small = far ? s * 0.68 : Math.max(14, s * 0.6); pane.text(n.words, left, y + (side ? 25 : h * 0.44), { size: side ? 24 : s, weight: 900, color: INK, max: room }); if (n.more) pane.text(n.more, left, y + (side ? 43 : h * 0.83), { size: small, weight: 700, color: INK, max: room, lines: side ? 2 : 1, gap: 1.05 });
}
function top(pane, app, w, S, L) {
  const c = pane.ctx, B = S.bar, y = pane.safe.t, h = 78; rect(c, 0, 0, pane.w, B.h, L.dark); rect(c, 0, B.h - 5, pane.w, 5, shade(L.dark, -0.35));
  pushes(pane, w, S, 42, y + 27, 50); pane.text(w.free ? 'and one free' : w.pushes === 1 ? 'push' : 'pushes', 42, y + 71, { size: 14, weight: 700, align: 'center', color: WHITE, max: 74 });
  const n = news(S), x = 84, wide = pane.w - x - 10;
  if (n) { said(pane, n, x, y + 6, wide, h - 18, S); return; }
  const s = 38, g = 5, sw = s * 5 + g * 4; pane.text(aim(w), x, y + 20, { size: 18, weight: 700, color: WHITE, max: wide - 74 }); slots(pane, w, S, x, y + 29, s, g);
  const px = pane.w - 10; pane.text(num(w.bank + w.pot), px, y + 58, { size: 32, weight: 900, align: 'right', color: WHITE, max: Math.max(56, px - x - sw - 8), min: 0.5 }); pane.text(w.daily ? 'Today\'s' : 'points', px, y + 20, { size: 15, weight: 700, align: 'right', color: '#d8e6ee' });
}
function sides(pane, app, w, S, L) {
  const c = pane.ctx, I = pane.inner, far = pane.place === 'far', a = S.ox - 0.1 * S.u, b = S.ox + 9.1 * S.u, lw = a - I.x - 14, rx = b + 14, rw = I.r - rx, k = far ? Math.min(1.5, pane.h / 760) : 0.72;
  rect(c, I.x - 6, I.y - 4, lw + 8, 150 * k + (far ? 60 * k : 50), L.dark); pushes(pane, w, S, I.x + 52 * k, I.y + 60 * k, 100 * k); pane.text(w.free ? 'pushes, and one free' : w.pushes === 1 ? 'push left' : 'pushes left', I.x + 126 * k, I.y + 72 * k, { size: 30 * k, weight: 900, color: WHITE, max: lw - 130 * k });
  pane.text(aim(w), I.x + 4, I.y + 150 * k, { size: Math.max(16, 27 * k), weight: 700, color: WHITE, max: lw - 8, lines: 2 });
  const n = news(S); if (n) said(pane, n, I.x - 6, I.y + 150 * k + (far ? 80 * k : 60), lw + 8, far ? 96 * k : 68, S);
  if (!far && app.devices.touch.on) { const gap = 52; pane.text(num(w.bank + w.pot), I.r - gap, I.y + 32, { size: 34, weight: 900, align: 'right', color: WHITE, max: rw - gap }); } else { pane.text(num(w.bank + w.pot), I.r, I.y + 46 * k, { size: 62 * k, weight: 900, align: 'right', color: WHITE, max: rw }); pane.text('points', I.r, I.y + 78 * k, { size: Math.max(15, 24 * k), weight: 700, align: 'right', color: '#d8e6ee' }); }
  const s = far ? 58 * k : Math.min(40, (rw - 16) / 5), y = far ? I.y + 120 * k : I.y + 60; rect(c, rx - 6, y - 8, rw + 12, far ? (s + 8) * 5 + 12 : s + 16, L.dark);
  if (far) for (let i = 0; i < 5; i++) { const it = w.items[i], q = y + i * (s + 8); rect(c, rx, q, s, s, it ? WHITE : 'rgba(255,255,255,.14)'); if (!it) continue; icon(c, it.id === 'egg' && it.hen ? 'hen' : it.id, rx + s / 2, q + s / 2, s * 0.92); pane.text(ITEMS[it.id].name + (it.n > 1 ? ` ×${it.n}` : ''), rx + s + 12, q + s * 0.42, { size: 25 * k, weight: 900, color: WHITE, max: rw - s - 14 }); pane.text(ITEMS[it.id].say, rx + s + 12, q + s * 0.84, { size: Math.max(14, 20 * k), weight: 700, color: '#d8e6ee', max: rw - s - 14 }); }
  else slots(pane, w, S, rx, y, s, 4);
}
/** The number that follows her while she rolls: how many so far, and how near the next free push is. */
function chain(pane, w, S, dt) {
  const c = pane.ctx, u = S.u, n = w.chain, T = S.tally;
  if (n >= 3 && !w.still) { const r = u * (0.6 + Math.min(0.42, n * 0.012)) * (1 + S.starPop * 0.22), side = w.me.x > 6.4 ? -1 : 1, x = S.X(w.me.x) + side * (r + 0.55 * u), y = Math.max(S.bar.h + r + 6, S.Y(w.me.y, w.me.z) - r * 0.9 - 0.4 * u), from = w.gifts ? w.lastGift ?? 0 : 0, q = Math.min(1, n / w.next);
    star(c, x + 3, y + 5, r, 13, 'rgba(12,26,42,.35)', n * 0.21, 0.82); star(c, x, y, r, 13, n >= w.next - 2 ? '#ff7a1a' : YELLOW, n * 0.21, 0.82); c.strokeStyle = 'rgba(23,48,74,.18)'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r * 0.68, 0, TAU); c.stroke(); c.strokeStyle = INK; c.beginPath(); c.arc(x, y, r * 0.68, -Math.PI / 2, -Math.PI / 2 + q * TAU); c.stroke();
    pane.text(String(n), x, y + r * 0.04, { size: r * (n > 99 ? 0.78 : 0.95), weight: 900, align: 'center', base: 'middle', color: INK }); }
  if (T) { const q = Math.min(1, T.t * 5), x = Math.max(80, Math.min(pane.w - 80, S.X(T.x))), y = Math.max(S.bar.h + 60, S.Y(T.y, 1.7) - T.t * 14); c.globalAlpha = Math.min(1, (1.6 - T.t) * 4); const wd = 132 * q; rect(c, x - wd / 2 + 4, y - 25, wd, 50, 'rgba(12,26,42,.3)'); rect(c, x - wd / 2, y - 30, wd, 50, WHITE); if (q >= 1) { pane.text(`${T.chain} in one roll`, x, y - 11, { size: 17, weight: 700, align: 'center', color: INK, max: 122 }); pane.text(`+${num(T.pot)}`, x, y + 14, { size: 27, weight: 900, align: 'center', color: '#1d3fbf', max: 122 }); } c.globalAlpha = 1; }
  if (S.gift && S.gift.t < 0.7 && S.bar.h) { const q = S.gift.t / 0.7, gx = Math.max(40, Math.min(pane.w - 40, S.X(S.gift.x))), gy = Math.max(S.bar.h + 30, Math.min(pane.h - 40, S.Y(S.gift.y))), x = gx + (42 - gx) * q * q, y = gy + (pane.safe.t + 32 - gy) * q * q; star(c, x, y, 22, 9, YELLOW, q * 6, 0.7); pane.text('+1', x, y + 1, { size: 22, weight: 900, align: 'center', base: 'middle', color: INK }); }
}
function pops(pane, S, dt) { const c = pane.ctx; for (const p of S.pops) { p.t += dt; const q = Math.min(1, p.t * 8), x = Math.max(34, Math.min(pane.w - 34, S.X(p.x))), y = S.Y(p.y, 1.55) - p.t * 16, s = 20 * q; c.globalAlpha = Math.min(1, (1.1 - p.t) * 5); const wd = pane.measure ? Math.max(34, String(p.words).length * 8.5 + 14) : 60; rect(c, x - wd / 2, y - 14, wd, 27, p.col); poly(c, [[x - 6, y + 12], [x + 6, y + 12], [x - 1, y + 21]], p.col); if (q >= 1) pane.text(p.words, x, y + 1, { size: s, weight: 900, align: 'center', base: 'middle', color: p.ink, max: wd - 6 }); c.globalAlpha = 1; } S.pops = S.pops.filter((p) => p.t < 1.1).slice(-6); }
/** What each stand holds, in words on the floor beneath it, for as long as there is a choice. */
function stands(pane, w, S, L) {
  if (!w.still || w.aim) { S.standAlpha = Math.max(0, (S.standAlpha ?? 0) - 0.12); } else S.standAlpha = Math.min(1, (S.standAlpha ?? 0) + 0.12); const near = S.standAlpha; if (near <= 0 || w.room === 0) return;
  const c = pane.ctx, u = S.u, open = w.stands.filter((s) => s.open && s.room === w.room), wide = open.length > 1 ? Math.min(3.9 * u, 4.2 * u) : 5 * u;
  for (const s of open) { const x = Math.max(S.ox + 0.4 * u + wide / 2, Math.min(S.ox + 8.6 * u - wide / 2, S.X(s.x))), y0 = S.Y(s.y) + 0.5 * u, far = pane.place === 'far', big = far ? u * 0.62 : Math.min(27, u * 0.56), small = Math.max(14, u * (far ? 0.45 : 0.37)); c.globalAlpha = near * 0.92; const lines = pane.rows(ITEMS[s.item].say, small, 700, wide - 14).length, tall = big * 1.15 + lines * small * 1.12 + 10, y = Math.min(y0, pane.h - pane.safe.b - tall - (pane.place === 'phone-up' ? 66 : 10)); if (y0 > pane.h || y0 < S.bar.h) { c.globalAlpha = 1; continue; } rect(c, x - wide / 2, y + 2, wide, tall, WHITE); poly(c, [[S.X(s.x) - 8, y + 3], [S.X(s.x) + 8, y + 3], [S.X(s.x), y - 7]], WHITE); c.globalAlpha = near; pane.text(ITEMS[s.item].name, x, y + big * 0.98, { size: big, weight: 900, align: 'center', color: INK, max: wide - 14 }); pane.text(ITEMS[s.item].say, x, y + big * 1.15 + small * 0.95, { size: small, weight: 700, align: 'center', color: INK, max: wide - 14, lines: 3, gap: 1.12 }); c.globalAlpha = 1; }
}
function thumb(pane, app, w, S) {
  const p = app.devices.seats[0].pulling, c = pane.ctx; if (!p || !w.aim) return; const x = p.x + w.aim.x * p.reach, y = p.y + w.aim.y * p.reach;
  c.globalAlpha = 0.5; c.strokeStyle = WHITE; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, p.reach * 0.16, 0, TAU); c.stroke(); c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(x, y); c.stroke(); c.globalAlpha = 0.8; ell(c, x, y, 26, 26, WHITE); c.globalAlpha = 1; ell(c, x, y, 19, 19, RED);
}
function hints(pane, app, w, S) {
  const c = pane.ctx, seat = app.devices.seats[0], touch = pane.touch, mid = pane.w / 2, up = pane.place === 'phone-up', by = pane.h - Math.max(10, pane.safe.b) - 38;
  const tell = (words, y = by, more = null) => { const far = pane.place === 'far', s = far ? Math.max(26, pane.h * 0.034) : 25, wd = Math.min(pane.w - 24, s * (far ? 17 : 13.2)); rect(c, mid - wd / 2, y - s * 1.35, wd, s * (more ? 2.7 : 1.85), INK); pane.text(words, mid, y - (more ? s * 0.32 : s * 0.02), { size: s, weight: 900, align: 'center', color: WHITE, max: wd - 20 }); if (more) pane.text(more, mid, y + s * 0.65, { size: s * 0.7, weight: 700, align: 'center', color: '#cfe0ee', max: wd - 20 }); };
  if (!w.pushed && !w.aim) {
    const q = (S.t % 1.9) / 1.9, pull = q < 0.55 ? Math.min(1, q / 0.42) : 0, gone = q >= 0.55, d = (up ? 92 : 80) * (1 - (1 - pull) ** 2), y0 = up ? S.Y(w.me.y) + 20 : pane.h - 170, x = up ? mid + 78 : mid;
    if (touch) { c.globalAlpha = gone ? Math.max(0, 1 - (q - 0.55) * 7) : 0.95; c.strokeStyle = WHITE; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0 - 40); c.lineTo(x, y0 - 40 + d); c.stroke(); ell(c, x, y0 - 40 + d, 25, 25, WHITE); ell(c, x, y0 - 40 + d, 18, 18, RED); c.globalAlpha = 1; }
    const pad = seat.device?.startsWith('pad'); tell(touch ? 'Pull back, let go' : pad ? `Hold ${seat.prompt('grip').text}, pull back, let go` : 'Hold the mouse, pull back, let go', by, touch ? 'Anywhere on the screen' : pad ? null : `Or hold ${seat.prompt('kick').text}, turn with the arrows, let go`); return;
  }
  const k = app.card; if (!k) return;
  if (!k.knows('mid') && !w.still && !w.aim && w.pushed >= 1 && w.room > 0 && w.pushes > 0) { const v = Math.hypot(w.me.vx, w.me.vy); if (v < 11 && v > 0.5 && w.me.y < -w.room * 15 - 3) tell(touch ? 'Pull again while she rolls' : 'Push again while she rolls', by, 'It all counts as one roll, and the points grow'); }
  else if (!k.knows('calm') && w.still && w.room > 0 && !w.stands.some((s) => s.open && s.room === w.room)) { tell('Look up if you like', by, 'Nothing here moves until you do'); if ((S.calmT = (S.calmT ?? 0) + 1 / 60) > 5 || w.aim) k.learnt('calm'); }
  if (w.pushes === 0 && !w.still && w.room > 0 && k.knows('mid')) tell('Last push', by);
}
function corner(pane, app) {
  const t = app.devices.touch; if (!t.on || !pane.touch || !t.layout.pause) return; const c = pane.ctx, up = pane.place === 'phone-up';
  if (up) t.layout.pause = { x: 25, y: pane.h - pane.safe.b - 25, r: 22 };   // a phone held in one hand: the top corner is out of reach
  const p = t.layout.pause; c.globalAlpha = 0.55; ell(c, p.x, p.y, 17, 17, INK); c.globalAlpha = 1; rect(c, p.x - 6, p.y - 7, 4, 14, WHITE); rect(c, p.x + 2, p.y - 7, 4, 14, WHITE);
}
