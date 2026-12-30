// Every screen: the band along the top in play, and menus that all sit at the bottom, under the same thumb.
import { DEPTS, ITEMS, CARTS, MEETS, K } from './goods.js';
import { LOOK } from './places.js';
import { icon, wanted, star, rect, ell, poly, shade, THINGS, trolley } from './paint.js';
import { STAMPS, givesWhat, reacts } from './card.js';
import { has, onGlass } from './rules.js';
import { portrait } from './faces.js';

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
  if (art) { art(c, x + (words ? h * 0.46 : w / 2), mid, Math.min((h - d) * 0.95, 80)); if (words) { left += h * 0.8; room -= h * 0.8; } }
  if (words) { const two = !!more, centre = !art && !dial; pane.text(words, centre ? x + w / 2 : left, two ? mid - s * (pane.place === 'far' ? 0.12 : 0.02) : mid + s * 0.04, { size: s, weight: 900, color: ink, align: centre ? 'center' : 'left', base: two ? 'alphabetic' : 'middle', max: dial ? room * 0.55 : room }); if (two) pane.text(more, centre ? x + w / 2 : left, mid + Math.max(s * 0.62, pane.place === 'far' ? pane.size('small') * 0.95 : 0), { size: Math.max(14, pane.place === 'far' ? pane.size('small') * 0.95 : 0, s * 0.55), weight: 700, color: ink, align: centre ? 'center' : 'left', max: room }); }
  return it;
}
const cog = (c, x, y, s, col = INK) => { star(c, x, y, s * 0.36, 8, col, 0.2, 0.74); ell(c, x, y, s * 0.12, s * 0.12, WHITE); };
const cardArt = (c, x, y, s) => { c.save(); c.translate(x, y); c.rotate(-0.12); rect(c, -s * 0.42, -s * 0.28, s * 0.84, s * 0.56, GREEN); for (let i = 0; i < 6; i++) star(c, (-0.25 + (i % 3) * 0.25) * s, (-0.11 + Math.floor(i / 3) * 0.23) * s, s * 0.09, 7, i < 4 ? YELLOW : '#0f6b3b', 0, 0.7); c.restore(); };

/** Where the menus go: the bottom of a phone held upright, a column at the side everywhere else. */
function foot(pane, tall) { const I = pane.inner, up = pane.h > pane.w * 1.1; if (up) return { x: I.x + 2, w: I.w - 4, b: I.b - 6, up }; const w = pane.place === 'far' ? Math.min(pane.w * 0.31, Math.max(380, pane.h * 0.53)) : pane.w * 0.31; return { x: pane.place === 'phone-side' ? I.r - w : I.x, w, b: I.b - (pane.place === 'far' ? 8 : 0), up }; }
const row = (pane) => (pane.place === 'phone-side' ? 54 : pane.place === 'far' ? Math.max(64, pane.h * 0.088) : 64);
const veil = (pane, a, col = '#0c1a2a') => { const c = pane.ctx; c.globalAlpha = a; rect(c, 0, 0, pane.w, pane.h, col); c.globalAlpha = 1; };

/** Something somebody says: a box with a corner that points at them. */
function bubble(c, x, y, w, h, col, tip) { c.globalAlpha *= 1; rect(c, x + 4, y + 5, w, h, 'rgba(12,26,42,.28)'); rect(c, x, y, w, h, col); poly(c, [[x + 1, y + h * 0.36], [tip, y + h * 0.56], [x + 1, y + h * 0.7]], col); }

/** The title on a wide screen: the shop runs across the picture, and everything to press stands in the column beside it. */
function aside(ui, pane, app, trip) {
  const S = app.look, p = app.card.p, C = S.col, c = pane.ctx, side = pane.place === 'phone-side', g = side ? 7 : Math.max(9, pane.h * 0.013), carts = app.card.carts, has2 = app.card.has('rush', true) && !trip, rows = 4 + (has2 ? 1 : 0), r = Math.min(side ? 56 : pane.h * 0.115, (C.b - C.y - g * rows) / rows - 2), small = side ? 19 : Math.min(r * 0.36, C.w * 0.115); let y = C.y + Math.max(0, C.b - C.y - (r + g) * rows) - (side ? 0 : 4);
  const next = () => { const q = y; y += r + g; return q; }, day = p.day?.day === today() ? `Best ${num(p.day.best)}` : 'Same for everyone';
  if (!side && y > C.y + pane.h * 0.2) { if (trip) { const R = Math.min(C.w * 0.36, (y - C.y) * 0.34); portrait(c, C.x + C.w / 2, C.y + R + 6, R, { ...S.how?.(), mood: 'glad' }); pane.text('There you are! Nothing moved. I waited.', C.x + C.w / 2, C.y + R * 2 + small * 1.7, { size: small * 1.05, weight: 900, color: WHITE, align: 'center', max: C.w, lines: 3 }); } else pane.text('Pull back, let go, and crash through the shop.', C.x, C.y + small * 1.5, { size: small * 1.45, weight: 900, color: WHITE, max: C.w, lines: 4 }); }
  if (block(ui, pane, 'play', C.x, next(), C.w, r, trip ? { words: 'Carry on', more: `${DEPTS[trip.plan[trip.room]].name}, ${trip.pushes} left`, col: GREEN, ink: WHITE, size: small * 1.25 } : { words: 'Start', col: GREEN, ink: WHITE, size: small * 1.9 }).pick) { if (trip) app.goOn({ paused: false }); else { app.fromTitle = true; app.play({ seed: S.titleSeed }); } return; }
  if (trip && block(ui, pane, 'fresh', C.x, next(), C.w, r, { words: 'New trip', more: 'Instead of this one', size: small }).pick) { S.newTitle(); app.play({ seed: S.titleSeed }); return; }
  if (block(ui, pane, 'daily', C.x, next(), C.w, r, { words: 'Today\'s shop', more: trip ? 'Instead of this one' : day, size: small }).pick) { app.play({ seed: `day ${today()}`, options: { daily: true, day: today(), keep: 'cola', rush: false, cart: 'wonky', pool: null } }); return; }
  if (!trip) { const k = app.card.options.cart; if (block(ui, pane, 'cart', C.x, next(), C.w, r, { words: 'Trolley', more: CARTS[k].name, size: small }).pick) { if (carts.length < 2) app.go('card', { from: 'title' }); else { p.cart = carts[(carts.indexOf(k) + 1) % carts.length]; app.card.save(); S.title = null; } } }
  if (has2 && block(ui, pane, 'rush', C.x, next(), C.w, r, { words: 'Rush hour', more: p.rush ? 'On' : 'Off', size: small }).pick) { p.rush = !p.rush; app.card.save(); S.title = null; }
  const half = (C.w - g) / 2, q = next(); if (block(ui, pane, 'card', C.x, q, half, r, { art: cardArt }).pick) app.go('card', { from: 'title' }); if (block(ui, pane, 'settings', C.x + half + g, q, half, r, { art: cog }).pick) app.go('settings', { from: 'title' });
  if (app.wantsKey) { rect(c, 0, 0, pane.w, 34, NIGHT); pane.text('Press any key once for sound', pane.w / 2, 23, { size: 'small', weight: 700, align: 'center', color: WHITE, max: pane.w * 0.9 }); }
}

export const screens = {
  loading(ui, pane, app) {
    const c = pane.ctx, w = pane.w, h = pane.h; rect(c, 0, 0, w, h, '#f1ede2'); rect(c, 0, h * 0.62, w, h * 0.38, NIGHT);
    pane.text('Five items', w / 2, h * 0.36, { size: Math.min(84, w * 0.2), weight: 900, align: 'center', color: '#1d3fbf', max: w * 0.9 }); pane.text('or fewer', w / 2, h * 0.36 + Math.min(80, w * 0.19), { size: Math.min(84, w * 0.2), weight: 900, align: 'center', color: '#1d3fbf', max: w * 0.9 });
    const u = 44, x = w * (0.1 + 0.8 * app.loading.part); c.save(); c.translate(x, h * 0.62); trolley(c, u, 0, {}); c.restore(); rect(c, 0, h * 0.62 + 20, x, 8, YELLOW);
    pane.text(app.loading.say, w / 2, h * 0.74, { size: 'body', weight: 700, align: 'center', color: '#dfeee9', max: w * 0.9 });
  },

  title(ui, pane, app) {
    const S = app.look, p = app.card.p, F = foot(pane), trip = app.kept?.trip, r = row(pane), g = 10, c = pane.ctx; ui.begin('title', { first: 'play' });
    if (S.col) return aside(ui, pane, app, trip);
    const carts = app.card.carts, day = p.day?.day === today() ? `Best ${num(p.day.best)}` : 'Same for everyone';
    const y2 = F.b - r, y1 = y2 - g - r, sq = r + 2;
    if (trip) { const R = Math.min(62, pane.h * 0.075), y = y1 - R - 14; portrait(c, F.x + R + 6, y, R, { ...S.how?.(), mood: S.t % 6 > 4.6 ? 'whee' : 'glad' }); bubble(c, F.x + R * 2 + 26, y - R * 0.62, F.w - R * 2 - 30, R * 1.24, WHITE, F.x + R * 2 + 10); pane.text('There you are!', F.x + R * 2 + 42, y - R * 0.08, { size: 27, weight: 900, color: INK, max: F.w - R * 2 - 60 }); pane.text('Nothing moved. I waited.', F.x + R * 2 + 42, y + R * 0.36, { size: 19, weight: 700, color: INK, max: F.w - R * 2 - 60 }); }
    const half = (F.w - g) / 2, small = pane.size('body') * 1.15;
    if (trip) { if (block(ui, pane, 'fresh', F.x, y1, half, r, { words: 'New trip', more: 'Instead of this one', size: small }).pick) { S.newTitle(); app.play({ seed: S.titleSeed }); return; } daily(F.x + half + g, half); }
    else if (app.card.has('rush', true)) { const third = F.up ? (F.w - g * 2) / 3 : half; daily(F.x, third); wheels(F.x + third + g, third); if (block(ui, pane, 'rush', F.up ? F.x + (third + g) * 2 : F.x, F.up ? y1 : y1 - g - r, third, r, { words: 'Rush hour', more: p.rush ? 'On' : 'Off', size: small }).pick) { p.rush = !p.rush; app.card.save(); S.title = null; } }
    else { daily(F.x, half); wheels(F.x + half + g, half); }
    function daily(x, w) { if (block(ui, pane, 'daily', x, y1, w, r, { words: 'Today\'s shop', more: trip ? 'Instead of this one' : day, size: small }).pick) { app.play({ seed: `day ${today()}`, options: { daily: true, day: today(), keep: 'cola', rush: false, cart: 'wonky', pool: null } }); } }
    function wheels(x, w) { const k = app.card.options.cart, it = block(ui, pane, 'cart', x, y1, w, r, { words: 'Trolley', more: CARTS[k].name, size: small }); if (it.pick && carts.length < 2) app.go('card', { from: 'title' }); else if (it.pick) { p.cart = carts[(carts.indexOf(k) + 1) % carts.length]; app.card.save(); S.title = null; app.sound.play('click'); } }
    const wide = F.w - (sq + g) * 2;
    const go = trip ? block(ui, pane, 'play', F.x, y2, wide, r, { words: 'Carry on', more: `${DEPTS[trip.plan[trip.room]].name}, ${trip.pushes} pushes left`, col: GREEN, ink: WHITE, size: Math.min(pane.size('big'), r * 0.42) }) : block(ui, pane, 'play', F.x, y2, wide, r, { words: 'Start', col: GREEN, ink: WHITE, size: pane.size('big') * 1.35 });
    if (go.pick) { if (trip) app.goOn({ paused: false }); else { app.fromTitle = true; app.play({ seed: S.titleSeed }); } }
    if (block(ui, pane, 'card', F.x + wide + g, y2, sq, r, { art: cardArt }).pick) app.go('card', { from: 'title' });
    if (block(ui, pane, 'settings', F.x + wide + g + sq + g, y2, sq, r, { art: cog }).pick) app.go('settings', { from: 'title' });
    if (app.wantsKey) { rect(c, 0, 0, pane.w, 34, NIGHT); pane.text('Press any key once for sound', pane.w / 2, 23, { size: 'small', weight: 700, align: 'center', color: WHITE, max: pane.w * 0.9 }); }
  },

  play(ui, pane, app, dt) {
    const w = app.match?.world, S = app.look; if (!w) return; const c = pane.ctx, L = LOOK[w.plan[w.room]], u = S.u;
    for (const n of S.notes) n.t += dt; S.notes = S.notes.filter((n) => n.t < n.long);
    if (S.bar.h) top(pane, app, w, S, L); else sides(pane, app, w, S, L);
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
    app.printed = Math.min(1, app.printed + dt / 1.7); veil(pane, 0.6); ui.begin('over', { first: 'again' });
    const { fresh, record } = app.news, show = pane.place === 'phone-side' ? 2 : 3, up = F.up, tw = up ? Math.min(330, pane.w - 44) : pane.place === 'far' ? pane.h * 0.62 : Math.min(330, pane.w * 0.4), x = pane.place === 'phone-side' ? I.x + 40 : (pane.w - tw) / 2, bottom = up ? F.b - h * 2 - g - 22 : pane.h - 14, topY = up ? Math.max(I.y, 14) : 14, tallest = bottom - topY;
    // the receipt comes out line by line
    const lines = [], put = (a, b, o = {}) => lines.push({ a, b, k: 1, ...o });
    put(r.won ? 'Out of the shop!' : 'The shop is shut', null, { k: 2.1, head: true }); put(r.won ? `All ${r.rooms} departments, ${r.pushed} pushes` : `You got to ${DEPTS[r.dept]?.name ?? 'the door'}, ${r.room} of ${r.rooms}`, null); put(null);
    for (const [k, n] of Object.entries(r.tally).sort((p, q) => q[1] - p[1]).slice(0, pane.place === 'phone-side' ? 2 : fresh.length > 1 ? 4 : 6)) put(NAMES[k] ?? k, num(n), { art: k });
    put('Longest roll', num(r.best), { bold: true }); for (const m of r.met.slice(0, show - 1)) put(MEETS[m], 'Reacted', { bold: true }); if (r.extra) put('To spare: items and pushes', `+${num(r.extra)}`); put(null);
    put(record ? 'Points, your best' : 'Points', num(r.score), { k: 2.3, total: true }); if (!record) put('Your best', num(app.card.p.best)); 
    const units = 1.32 * lines.reduce((q, l) => q + (l.a === null ? 0.7 : l.k * 0.86 + 0.14), 0) + (fresh.length ? Math.min(show, fresh.length) * 2.9 + 1.7 : 3.6) + 2.6, s = Math.min(pane.place === 'far' ? 99 : 19, tallest / units);
    const step = s * 1.32, body = lines.reduce((q, l) => q + (l.a === null ? 0.7 : l.k * 0.86 + 0.14), 0) * step, news = fresh.length ? Math.min(show, fresh.length) * s * 2.9 + s * 1.7 : s * 3.6, full = Math.min(tallest, body + news + s * 2.6), shown = full * app.printed, y0 = topY + (tallest - full) * (up ? 0.35 : 0.5);
    c.save(); c.beginPath(); c.rect(x - 8, y0, tw + 16, shown + 1); c.clip(); const slide = y0 + shown - full;
    c.globalAlpha = 0.35; rect(c, x + 9, slide + 10, tw, full, '#0c1a2a'); c.globalAlpha = 1; rect(c, x, slide, tw, full - 6, '#fffdf6'); for (let i = 0; i < tw / 10; i++) poly(c, [[x + i * 10, slide + full - 7], [x + i * 10 + 5, slide + full], [x + i * 10 + 10, slide + full - 7]], '#fffdf6');
    let y = slide + s * 0.9; const P = 18;
    for (const l of lines) {
      if (l.a === null) { c.strokeStyle = '#9aa7ae'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x + P, y + step * 0.35); c.lineTo(x + tw - P, y + step * 0.35); c.stroke(); c.setLineDash([]); y += step * 0.7; continue; }
      const z = l.k * 0.86 + 0.14, fs = s * l.k, base = y + step * z * 0.76, heavy = l.head || l.total || l.bold ? 900 : 700;
      pane.text(l.a, x + P, base, { size: l.total ? s * 1.25 : fs, weight: heavy, color: l.head && !r.won ? '#b3230f' : INK, max: l.b ? (tw - P * 2) * (l.total ? 0.42 : 0.7) : (tw - P * 2) * (y < slide + s * 6 ? 0.66 : 1), lines: l.total ? 1 : 1 });
      if (l.b) pane.text(l.b, x + tw - P, base, { size: fs, weight: 900, align: 'right', color: l.total ? '#1d3fbf' : INK, max: (tw - P * 2) * (l.total ? 0.56 : 0.29) });
      y += step * z;
    }
    y += s * 0.5;
    if (fresh.length) { rect(c, x, y, tw, news - s * 0.3, YELLOW); pane.text(fresh.length > 1 ? 'New stamps on your card' : 'A new stamp on your card', x + P, y + s * 1.25, { size: s * 1.1, weight: 900, color: INK, max: tw - P * 2 }); fresh.slice(0, show).forEach((st, i) => { const q = y + s * 1.6 + i * s * 2.9 + s * 1.3; ell(c, x + P + s * 1.2, q, s * 1.25, s * 1.25, WHITE); prize(c, st, x + P + s * 1.2, q, s * 2); pane.text(givesWhat(st), x + P + s * 3, q - s * 0.05, { size: s * 1.25, weight: 900, color: INK, max: tw - P * 2 - s * 3 }); pane.text(st.say, x + P + s * 3, q + s * 1, { size: Math.max(13.5, s * 0.82), weight: 700, color: INK, max: tw - P * 2 - s * 3 }); }); }
    else { const keep = app.card.p.keep; if (keep) { icon(c, keep, x + P + s * 1.2, y + s * 1.5, s * 2.8); pane.text(`Nan keeps the ${ITEMS[keep].name.toLowerCase()} for next time`, x + P + s * 3, y + s * 1.8, { size: s, weight: 700, color: INK, max: tw - P * 2 - s * 3 }); } }
    c.restore(); rect(c, x - 14, y0 - 8, tw + 28, 10, '#2f3743'); if (app.printed > 0.12) { const R = Math.min(s * 2.7, up ? 54 : 999); portrait(c, x + tw - R * 0.92, y0 + R * 0.86, R, { ground: r.won ? YELLOW : '#9fc6cf', mood: r.won ? 'whee' : record && app.printed >= 1 ? 'glad' : 'sad', t: app.look.t, look: [app.printed < 1 ? -0.7 : 0, app.printed < 1 ? 0.6 : 0.1], blink: app.look.t % 3.3 < 0.13 }); }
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
function news(S) { return S.notes.find((n) => n.kind === 'meet') ?? S.notes.find((n) => n.kind === 'main') ?? S.notes.find((n) => n.kind === 'gift') ?? S.notes.find((n) => n.kind === 'nan') ?? S.notes.find((n) => n.kind === 'place') ?? null; }
/** What has just happened, said by her: a bubble beside her face. */
function said(pane, n, x, y, w, h, tip, big) {
  const c = pane.ctx, loud = n.kind === 'meet' || n.kind === 'gift', q = Math.min(1, n.t * 8), k = 1 + Math.sin(Math.min(1, n.t * 5) * Math.PI) * 0.03; bubble(c, x, y + (h - h * k) / 2, w * q, h * k, loud ? YELLOW : WHITE, tip); if (q < 1) return; let left = x + big * 0.45, room = w - big * 0.8;
  if (n.icon) { const pic = Math.min(h * 0.86, big * 2.3); icon(c, n.icon, x + pic * 0.52, y + h / 2, pic); left = x + pic * 1.06; room = w - pic * 1.06 - big * 0.3; }
  const small = big * 0.68, two = n.more ? Math.min(2, pane.rows(n.more, small, 700, room).length) : 0, tall = big + two * small * 1.12, y0 = y + (h - tall) / 2; pane.text(n.words, left, y0 + big * 0.82, { size: big, weight: 900, color: INK, max: room }); if (two) pane.text(n.more, left, y0 + big + small * 0.92, { size: small, weight: 700, color: INK, max: room, lines: 2, gap: 1.12 });
}
const colours = (app) => ({ scarf: { gold: ['#f0a31c', '#fff3b8'], rainbow: ['#e23d2e', '#f5d21c', '#24a05a', '#2766c9', '#8f4fc0'] }[app.card?.scarf] ?? ['#1d3fbf', '#ffffff'] });
function top(pane, app, w, S, L) {
  const c = pane.ctx, B = S.bar, y = pane.safe.t; rect(c, 0, 0, pane.w, B.h, L.dark); rect(c, 0, B.h - 5, pane.w, 5, shade(L.dark, -0.35));
  portrait(c, 50, y + 47, 45, { ground: L.night ? '#8fd0d8' : YELLOW, ...S.how(), ...colours(app) });
  const px = pane.w - 40, x = 108, wide = px - 42 - x; pushes(pane, w, S, px, y + 36, 58); pane.text(w.free ? 'and a free one' : w.pushes === 1 ? 'push left' : 'pushes left', px, y + 86, { size: 15, weight: 700, align: 'center', color: WHITE, max: 74 });
  const n = news(S); if (n) { said(pane, n, x, y + 5, wide, 80, 92, 25); return; }
  pane.text(aim(w), x, y + 27, { size: 25, weight: 900, color: WHITE, max: wide }); const g = 5, s = Math.min(40, (wide - g * 4) / 5); slots(pane, w, S, x, y + 36, s, g);
  const pts = `${num(w.bank + w.pot)} points${w.daily ? ', today\'s shop' : ''}`; pane.text(pts, x, y + 36 + s + 14, { size: 15, weight: 700, color: '#d8e6ee', max: wide });
}
/** The same, in a column beside a shop that runs across. */
function sides(pane, app, w, S, L) {
  const c = pane.ctx, C = S.col, far = pane.place === 'far', cw = C.w, x = C.x, mid = x + cw / 2; if (cw < 60) return;
  const R = Math.min(cw * (far ? 0.42 : 0.27), (C.b - C.y) * (far ? 0.17 : 0.17)), py = C.y + R + 2; portrait(c, x + R + 2, py, R, { ground: L.night ? '#8fd0d8' : YELLOW, ...S.how(), ...colours(app) });
  const st = far ? Math.min(cw * 0.36, 120) : 60, sx = Math.min(x + cw - st * 0.62, x + R * 2 + st * 0.5), sy = far ? py + R * 0.62 : C.y + 32; pushes(pane, w, S, sx, sy, st);
  const big = far ? Math.min(cw * 0.135, 44) : 23, small = big * 0.68; let y = Math.max(py + R, sy + st * 0.6) + (far ? big * 0.95 : 30); pane.text(w.free ? 'pushes, and a free one' : w.pushes === 1 ? 'push left' : 'pushes left', far ? x + cw : sx, far ? y - big * 0.1 : sy + st * 0.62 + 15, { size: far ? big * 0.8 : 16, weight: far ? 900 : 700, align: far ? 'right' : 'center', color: WHITE, max: far ? cw : 80 });
  y += far ? big * 0.5 : 0; const seat = app.devices.seats[0], pad = seat.device?.startsWith('pad'), n = !w.pushed && !app.demo ? { kind: 'gift', t: 9, words: 'Pull back, let go', more: pane.touch ? 'Anywhere on the screen' : pad ? `Hold ${seat.prompt('grip').text}, pull the stick left` : 'Hold the mouse and pull left' } : news(S), h = far ? big * 3.3 : 74; if (n) { const nw = { ...n }; bubble(c, x, y, cw, 1, 'rgba(0,0,0,0)', x); poly(c, [[x + R * 0.8, y + 2], [x + R, y - R * 0.25], [x + R * 1.25, y + 2]], n.kind === 'meet' || n.kind === 'gift' ? YELLOW : WHITE); said(pane, nw, x, y, cw, h, x + 1, big * 0.95); } else pane.text(aim(w), x, y + big * 1.1, { size: big * 1.08, weight: 900, color: WHITE, max: cw, lines: 2 }); y += h + (far ? big * 0.5 : 10);
  const left = C.b - y, s = far ? Math.min(cw * 0.24, (left - big * 2.4) / 5 - 8) : Math.min(44, (cw - 16) / 5);
  if (far) for (let i = 0; i < 5; i++) { const it = w.items[i], q = y + i * (s + 8); rect(c, x, q, s, s, it ? WHITE : 'rgba(255,255,255,.14)'); if (!it) continue; const pop = S.takeAt?.id === it.id ? 1 + Math.max(0, 0.5 - S.takeAt.t) * 0.6 : 1; icon(c, it.id === 'egg' && it.hen ? 'hen' : it.id, x + s / 2, q + s / 2, s * 0.92 * pop); pane.text(ITEMS[it.id].name + (it.n > 1 ? ` ×${it.n}` : ''), x + s + 12, q + s * 0.6, { size: Math.min(big * 0.95, s * 0.5), weight: 900, color: WHITE, max: cw - s - 14 }); }
  else slots(pane, w, S, x, y, s, 4);
  if (far) { pane.text(num(w.bank + w.pot), x, C.b - 2, { size: big * 1.5, weight: 900, color: WHITE, max: cw * 0.62 }); pane.text(w.daily ? 'points today' : 'points', x + cw, C.b - 4, { size: small, weight: 700, align: 'right', color: '#d8e6ee', max: cw * 0.36 }); } else pane.text(`${num(w.bank + w.pot)} points`, x, y + s + 26, { size: 22, weight: 900, color: WHITE, max: cw });
}
/** The number that follows her while she rolls: how many so far, and how near the next free push is. */
function chain(pane, w, S, dt) {
  const c = pane.ctx, u = S.u, n = w.chain, T = S.tally, m = S.V?.me ?? w.me;
  if (n >= 3 && !w.still) {                                  // it trails behind her, so that what is ahead stays clear
    const r = u * (0.62 + Math.min(0.24, n * 0.006)) * (1 + S.starPop * 0.16), v = Math.hypot(m.vx, m.vy) || 1, side = m.x - (S.wide ? w.room * 15 : 0) > (S.wide ? 12 : 6.4) ? -1 : 1, tx = m.x + (S.wide ? -m.vx / v * 1.9 : side * 1.75), ty = m.y + (S.wide ? -1.5 : 0.5 - m.vy / v * 0.5); S.starAt ??= [tx, ty]; const k = Math.min(1, dt * 12); S.starAt = [S.starAt[0] + (tx - S.starAt[0]) * k, S.starAt[1] + (ty - S.starAt[1]) * k];
    const x = Math.max((S.col ? S.left ?? 0 : 0) + r + 4, Math.min(pane.w - r - 4, S.X(S.starAt[0]))), y = Math.max(S.bar.h + r + 6, S.Y(S.starAt[1], m.z)), q = Math.min(1, n / w.next);
    star(c, x + 3, y + 4, r, 13, 'rgba(12,26,42,.3)', n * 0.21, 0.82); star(c, x, y, r, 13, n >= w.next - 2 ? '#ff7a1a' : YELLOW, n * 0.21, 0.82); c.strokeStyle = 'rgba(23,48,74,.18)'; c.lineWidth = r * 0.12; c.beginPath(); c.arc(x, y, r * 0.68, 0, TAU); c.stroke(); c.strokeStyle = INK; c.beginPath(); c.arc(x, y, r * 0.68, -Math.PI / 2, -Math.PI / 2 + q * TAU); c.stroke();
    pane.text(String(n), x, y + r * 0.04, { size: r * (n > 99 ? 0.78 : 0.95), weight: 900, align: 'center', base: 'middle', color: INK });
    if (w.times > 1) { const bw = r * 1.15, by = y + r * 0.92; rect(c, x - bw / 2, by - r * 0.32, bw, r * 0.64, '#1d3fbf'); pane.text(`×${w.times}`, x, by + r * 0.03, { size: r * 0.62, weight: 900, align: 'center', base: 'middle', color: WHITE }); }
  } else S.starAt = null;
  if (T && w.aim) T.t += dt * 3;
  if (T) {                                                   // what the roll was worth: things, times what was meant
    const far = pane.place === 'far', z = far ? 1.5 : 1.02, q = Math.min(1, T.t * 6), why = [T.why?.includes('list') && 'got the list', T.why?.includes('door') && 'out of the door', T.why?.includes('item') && 'took an item', T.why?.includes('again') && 'never stopped'].filter(Boolean).slice(0, 2).join(', '), tw = 158 * z, th = (why ? 78 : 58) * z, x = Math.max((S.col ? S.left : 0) + tw / 2 + 8, Math.min(pane.w - tw / 2 - 8, S.X(T.x))), y = Math.max(S.bar.h + 10, S.Y(T.y, 2.3) - th - T.t * 10); c.globalAlpha = Math.min(1, (1.6 - T.t) * 4); const wd = tw * q; rect(c, x - wd / 2 + 5, y + 5, wd, th, 'rgba(12,26,42,.3)'); rect(c, x - wd / 2, y, wd, th, WHITE); rect(c, x - wd / 2, y, wd, 5 * z, T.times > 1 ? GREEN : '#b4c3d4');
    if (q >= 1) { pane.text(`${T.chain} things${T.times > 1 ? ` × ${T.times}` : ''}`, x, y + 23 * z, { size: 18 * z, weight: 700, align: 'center', color: INK, max: tw - 16 }); pane.text(`+${num(T.pot)}`, x, y + 49 * z, { size: 31 * z, weight: 900, align: 'center', color: T.times > 1 ? '#17804a' : '#1d3fbf', max: tw - 16 }); if (why) pane.text(why, x, y + 69 * z, { size: 15 * z, weight: 700, align: 'center', color: '#17804a', max: tw - 14 }); } c.globalAlpha = 1; }
  if (S.gift && S.gift.t < 0.7 && S.bar.h) { const q = S.gift.t / 0.7, gx = Math.max(40, Math.min(pane.w - 40, S.X(S.gift.x))), gy = Math.max(S.bar.h + 30, Math.min(pane.h - 40, S.Y(S.gift.y))), x = gx + (pane.w - 40 - gx) * q * q, y = gy + (pane.safe.t + 38 - gy) * q * q; star(c, x, y, 22, 9, YELLOW, q * 6, 0.7); pane.text('+1', x, y + 1, { size: 22, weight: 900, align: 'center', base: 'middle', color: INK }); }
}
function pops(pane, S, dt) { const c = pane.ctx; for (const p of S.pops) { p.t += dt; const q = Math.min(1, p.t * 8), x = Math.max(34, Math.min(pane.w - 34, S.X(p.x))), y = S.Y(p.y, 2.2) - p.t * 16, s = 22 * q; c.globalAlpha = Math.min(1, (1.1 - p.t) * 5); const wd = Math.max(38, String(p.words).length * 9.6 + 16); rect(c, x - wd / 2, y - 14, wd, 27, p.col); poly(c, [[x - 6, y + 12], [x + 6, y + 12], [x - 1, y + 21]], p.col); if (q >= 1) pane.text(p.words, x, y + 1, { size: s, weight: 900, align: 'center', base: 'middle', color: p.ink, max: wd - 6 }); c.globalAlpha = 1; } S.pops = S.pops.filter((p) => p.t < 1.1).slice(-6); }
/** What each stand holds, in words on the floor beneath it, for as long as there is a choice. */
function stands(pane, w, S, L) {
  if (!w.still || w.aim) { S.standAlpha = Math.max(0, (S.standAlpha ?? 0) - 0.12); } else S.standAlpha = Math.min(1, (S.standAlpha ?? 0) + 0.12); const near = S.standAlpha; if (near <= 0 || w.room === 0) return;
  const c = pane.ctx, u = S.u, open = (S.V ?? w).stands.filter((s) => s.open && s.room === w.room), wide = S.wide ? 3.7 * u : open.length > 1 ? 3.95 * u : 5 * u;
  for (const s of open) { const x = S.wide ? Math.max(S.left + 0.4 * u + wide / 2, S.X(s.x)) : Math.max(S.ox + 0.4 * u + wide / 2, Math.min(S.ox + 8.6 * u - wide / 2, S.X(s.x))), y0 = S.Y(s.y) + 0.5 * u, far = pane.place === 'far', big = far ? u * 0.5 : Math.min(30, u * 0.68), small = Math.max(15, u * (far ? 0.35 : 0.42)); c.globalAlpha = near * 0.96; const lines = pane.rows(ITEMS[s.item].say, small, 700, wide - 14).length, tall = big * 1.15 + lines * small * 1.12 + 10, y = Math.min(y0, pane.h - (S.wide ? 0 : pane.safe.b) - tall - (pane.place === 'phone-up' ? 58 : 10)); if (y0 > pane.h || y0 < S.bar.h) { c.globalAlpha = 1; continue; } rect(c, x - wide / 2, y + 2, wide, tall, WHITE); poly(c, [[S.X(s.x) - 8, y + 3], [S.X(s.x) + 8, y + 3], [S.X(s.x), y - 7]], WHITE); c.globalAlpha = near; pane.text(ITEMS[s.item].name, x, y + big * 0.98, { size: big, weight: 900, align: 'center', color: INK, max: wide - 14 }); pane.text(ITEMS[s.item].say, x, y + big * 1.15 + small * 0.95, { size: small, weight: 700, align: 'center', color: INK, max: wide - 14, lines: 3, gap: 1.12 }); c.globalAlpha = 1; }
}
function thumb(pane, app, w, S) {
  const p = app.devices.seats[0].pulling, c = pane.ctx; if (!p || !w.aim) return; const [ax, ay] = onGlass(w, w.aim.x, w.aim.y), x = p.x + ax * p.reach, y = p.y + ay * p.reach;
  c.globalAlpha = 0.5; c.strokeStyle = WHITE; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, p.reach * 0.16, 0, TAU); c.stroke(); c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(x, y); c.stroke(); c.globalAlpha = 0.8; ell(c, x, y, 26, 26, WHITE); c.globalAlpha = 1; ell(c, x, y, 19, 19, RED);
}
function hints(pane, app, w, S) {
  const c = pane.ctx, seat = app.devices.seats[0], touch = pane.touch, mid = S.col ? (S.left ?? 0) + (pane.w - (S.left ?? 0)) / 2 : pane.w / 2, up = pane.place === 'phone-up', by = pane.h - Math.max(10, pane.safe.b) - 38;
  const tell = (words, y = by, more = null) => { const far = pane.place === 'far', s = far ? Math.max(26, pane.h * 0.034) : 28, wd = Math.min(pane.w - (S.col ? S.left : 0) - 24, s * (far ? 17 : 12.4)); rect(c, mid - wd / 2, y - s * 1.35, wd, s * (more ? 2.7 : 1.85), INK); pane.text(words, mid, y - (more ? s * 0.32 : s * 0.02), { size: s, weight: 900, align: 'center', color: WHITE, max: wd - 20 }); if (more) pane.text(more, mid, y + s * 0.65, { size: s * 0.7, weight: 700, align: 'center', color: '#cfe0ee', max: wd - 20 }); };
  if (!w.pushed && !w.aim) {
    const q = (S.t % 1.9) / 1.9, pull = q < 0.55 ? Math.min(1, q / 0.42) : 0, gone = q >= 0.55, d = (up ? 92 : 80) * (1 - (1 - pull) ** 2), m = S.V?.me ?? w.me, y0 = S.wide ? S.Y(m.y) + 130 : up ? S.Y(m.y) - 10 : pane.h - 170, x = S.wide ? S.X(m.x) + 130 : up ? mid + 108 : mid, [dx, dy] = S.wide ? [-1, 0] : [0, 1];
    if (touch || S.wide) { c.globalAlpha = gone ? Math.max(0, 1 - (q - 0.55) * 7) : 0.95; c.strokeStyle = WHITE; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0 - 40); c.lineTo(x + dx * d, y0 - 40 + dy * d); c.stroke(); ell(c, x + dx * d, y0 - 40 + dy * d, 25, 25, WHITE); ell(c, x + dx * d, y0 - 40 + dy * d, 18, 18, RED); c.globalAlpha = 1; }
    if (S.wide && S.col) return;
    const pad = seat.device?.startsWith('pad'); if (touch) { tell('Pull back anywhere, let go', by + 14); return; } tell(touch ? 'Pull back, let go' : pad ? `Hold ${seat.prompt('grip').text}, pull back, let go` : 'Hold the mouse, pull back, let go', by, touch ? 'Anywhere on the screen' : pad ? null : `Or hold ${seat.prompt('kick').text}, turn with the arrows, let go`); return;
  }
  const k = app.card; if (!k) return;
  if (!k.knows('mid') && !w.still && !w.aim && w.pushed >= 1 && w.room > 0 && w.pushes > 0) { const v = Math.hypot(w.me.vx, w.me.vy); if (v < 11 && v > 0.5 && w.me.y < -w.room * 15 - 3) S.note?.({ kind: 'nan', words: touch ? 'Pull again, now!' : 'Push again, now!', more: 'I needn\'t stop. It all counts as one roll', long: 1.2 }); }
  else if (!k.knows('calm') && w.still && !w.aim && w.room > 0 && S.rest > 0.9 && !w.stands.some((s) => s.open && s.room === w.room)) { if (!S.calmSaid) { S.calmSaid = true; S.note?.({ kind: 'nan', words: 'Is the queue moving?', more: 'Go on. I\'ll wait, nothing here moves', long: 5 }); } if ((S.calmT = (S.calmT ?? 0) + 1 / 60) > 4) k.learnt('calm'); }
  if (w.pushes === 0 && !w.free && !w.still && w.room > 0 && S.lastSaid !== w.pushed) { S.lastSaid = w.pushed; S.note?.({ kind: 'nan', words: 'My last push!', more: 'Come on, come on...', long: 1.6 }); }
}
function corner(pane, app) {
  const t = app.devices.touch; if (!t.on || !pane.touch || !t.layout.pause) return; const c = pane.ctx, up = pane.place === 'phone-up', C = app.look.col;
  if (!up && C && app.look.wide) t.layout.pause = { x: C.x + 20, y: pane.h - 26, r: 22 };
  if (up) t.layout.pause = { x: 25, y: pane.h - pane.safe.b - 25, r: 22 };   // a phone held in one hand: the top corner is out of reach
  const p = t.layout.pause; c.globalAlpha = 0.55; ell(c, p.x, p.y, 17, 17, INK); c.globalAlpha = 1; rect(c, p.x - 6, p.y - 7, 4, 14, WHITE); rect(c, p.x + 2, p.y - 7, 4, 14, WHITE);
}
