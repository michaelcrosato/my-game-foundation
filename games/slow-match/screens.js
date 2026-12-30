// Every screen, made of cotton name tapes sewn on the map. The tapes sit along the hem, where a maker sews a label.
import { DYES, INK, TAPE } from './dye.js';
import { layout } from './layout.js';
import { needle, tape } from './stitch.js';
import { kindOf, nameOf, strokeSymbol } from '../../base/index.js';

const LEVELS = [{ value: 0, say: 'gentle' }, { value: 1, say: 'fair' }, { value: 2, say: 'sharp' }];
const small = (pane) => pane.place !== 'far';
const dim = (pane, a) => { const { ctx: c, w, h } = pane; c.fillStyle = `rgba(24,16,20,${a})`; c.fillRect(0, 0, w, h); };

/** One tape to pick. */
function label(ui, pane, app, id, words, x, y, w, h, o = {}) {
  const it = ui.item(id, x, y, w, h, o), c = pane.ctx;
  tape(c, x, y, w, h, { on: it.focus, press: it.press, tilt: it.focus ? -0.006 : 0, off: o.off });
  const say = o.show ? `${words}: ${o.show(it.value ?? o.value)}` : words, pad = h * 0.42;
  pane.text(say, x + w / 2, y + h / 2 + h * 0.03, { size: Math.min(pane.size(o.size ?? 'body'), h * 0.6), align: 'center', base: 'middle', color: it.focus ? '#fff4e0' : INK, max: w - pad * 2, min: 0.6 });
  if (it.focus && !pane.touch) needle(c, x - h * 0.02, y + h * 0.1, 0.62, h * 1.05, DYES[0]);
  if ((it.pick || it.changed) && o.do) { app.sound.play('pick'); o.do(it.value); }
  return it;
}
/** Tapes along the hem on a wide screen, in a stack on an upright phone. */
function hem(ui, pane, app, list, { stack = false } = {}) {
  const I = pane.inner, c = pane.ctx, h = Math.max(small(pane) ? 46 : 40, pane.size('body') * 1.75), gap = small(pane) ? 10 : pane.w * 0.011;
  if (pane.place === 'phone-up' || stack) { const w = Math.min(I.w * (stack && !small(pane) ? 0.34 : 0.86), 640), top = I.b - list.length * (h + gap) + gap; list.forEach((r, i) => label(ui, pane, app, r.id, r.say, I.x + (i % 2) * (small(pane) ? 6 : 14), top + i * (h + gap), w, h, r)); return top; }
  const wide = list.map((r) => pane.measure(r.show ? `${r.say}: ${r.longest ?? ''}` : r.say, pane.size('body')) + h * 1.15), all = wide.reduce((a, b) => a + b, 0) + gap * (list.length - 1), k = Math.min(1, I.w / all);
  let x = I.x; const y = I.b - h; list.forEach((r, i) => { label(ui, pane, app, r.id, r.say, x, y + (i % 2 ? 0 : -h * 0.05), wide[i] * k, h, r); x += (wide[i] + gap) * k; }); return y - h * 0.05;
}
/** A heading, on a tape of its own at the top left. */
function heading(pane, words) { const I = pane.inner, size = pane.size('big'), w = pane.measure(words, size) + size * 1.5, h = size * 1.6; tape(pane.ctx, I.x, I.y, w, h, { tilt: -0.012 }); pane.text(words, I.x + size * 0.75, I.y + h * 0.53, { size, base: 'middle', color: '#9b3128' }); return I.y + h; }

/** What to press, drawn rather than named where the typeface has no such sign. */
function prompt(pane, seat, action, x, y, size, color) {
  const p = seat.prompt(action), c = pane.ctx; c.lineWidth = size * 0.11; c.strokeStyle = color; c.lineCap = 'round';
  if (/^[✕○□△]$/.test(p.text)) { c.save(); c.strokeStyle = color; strokeSymbol(c, p.text, x + size * 0.5, y, size * 0.8); c.restore(); return size; }
  return pane.text(p.text, x, y, { size, base: 'middle', color }).w;
}
const who = (app, w, i) => { if (app.demo) return 'computer'; const people = w.players.filter((p) => p.human).length; return !w.players[i].human ? 'computer' : people === 1 ? 'you' : `player ${i + 1}`; };

export const screens = {
  loading(ui, pane, app) { const { ctx: c, w, h } = pane, I = pane.inner; c.fillStyle = '#8d8474'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,44,26,.12)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.6); pane.text(app.loading.say, I.x, I.b - pane.size('body') * 1.6, { color: INK, max: I.w }); c.strokeStyle = DYES[0].body; c.lineWidth = 6; c.lineCap = 'round'; c.setLineDash([18, 12]); c.beginPath(); c.moveTo(I.x, I.b); c.lineTo(I.x + I.w * app.loading.part + 1, I.b); c.stroke(); c.setLineDash([]); },
  cannot(ui, pane, app) { const { ctx: c, w, h } = pane, I = pane.inner; c.fillStyle = '#8d8474'; c.fillRect(0, 0, w, h); pane.text(app.data?.why ?? 'It could not start.', I.x, h / 2, { color: INK, max: I.w, lines: 5 }); },

  title(ui, pane, app) {
    const K = app.kept; ui.begin('title', { first: K ? 'goon' : 'play' });
    const list = [...(K ? [{ id: 'goon', say: `Pick up the ${K.people > 1 ? 'needles' : 'needle'}: round ${K.round}`, do: () => app.goOn() }] : []), { id: 'play', say: 'Play the computer', do: () => app.play({ options: { rivals: 3, skill: app.settings.skill } }) }];
    if (!pane.touch) list.push({ id: 'together', say: 'Two to four people', do: () => app.lobby() });
    list.push({ id: 'skill', say: 'Computer', longest: 'gentle', value: app.settings.skill, options: LEVELS, show: (v) => LEVELS.find((l) => l.value === v)?.say, do: (v) => app.set('skill', v) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) });
    const top = hem(ui, pane, app, list), I = pane.inner, size = pane.size('small');
    if (app.wantsKey && !pane.touch) pane.text('Press a key or click once for sound', I.r, pane.place === 'far' ? top - size * 0.9 : I.y + size, { size: 'small', align: 'right', color: '#fbf1da', edge: { color: 'rgba(30,18,14,.75)', width: size * 0.24 }, max: I.w * 0.6 });
  },

  lobby(ui, pane, app) {
    const { ctx: c, w, h } = pane, D = app.devices, I = pane.inner, far = pane.place === 'far', skill = app.settings.skill;
    dim(pane, 0.5); const head = heading(pane, 'Who is sewing?');
    ui.begin('lobby', { first: 'start' });
    const list = [{ id: 'start', say: 'Start sewing', do: () => app.play({ seats: D.seats.length, options: { rivals: Math.max(D.seats.length < 2 ? 1 : 0, Math.min(4 - D.seats.length, S.fill)), skill } }) }];
    if (D.seats.length < 4) list.push({ id: 'fill', say: 'Computer players', longest: '0', value: Math.max(D.seats.length < 2 ? 1 : 0, Math.min(4 - D.seats.length, S.fill)), options: Array.from({ length: 5 - D.seats.length }, (_, i) => i).filter((v) => v || D.seats.length > 1), show: (v) => String(v), do: (v) => { S.fill = v; } });
    list.push({ id: 'back', say: 'Back', do: () => app.quit() });
    const foot = hem(ui, pane, app, list), rivals = Math.max(D.seats.length < 2 ? 1 : 0, Math.min(4 - D.seats.length, S.fill)), gap = w * 0.018, up = pane.place === 'phone-up', cols = up ? 2 : 4, rowsN = 4 / cols, cw = (I.w - gap * (cols - 1)) / cols, room = foot - head - gap * 2, ch = Math.min(room / rowsN - gap, cw * 1.15);
    for (let i = 0; i < 4; i++) {
      const s = D.seats[i], x = I.x + (i % cols) * (cw + gap), y = head + gap + Math.floor(i / cols) * (ch + gap) + (far ? (room - ch) * 0.4 : 0), comp = !s && i < D.seats.length + rivals, D_ = DYES[i], kind = s && kindOf(s.device);
      c.save(); c.globalAlpha = s ? 1 : comp ? 0.85 : 0.5; c.fillStyle = 'rgba(20,10,6,.4)'; c.fillRect(x + 4, y + 6, cw, ch); c.fillStyle = '#e8dcc0'; c.fillRect(x, y, cw, ch); c.fillStyle = D_.dark; c.fillRect(x - 3, y + ch * 0.36, cw + 6, ch * 0.3); c.strokeStyle = D_.body; c.lineWidth = ch * 0.012; c.beginPath(); for (let q = 0; q < 17; q++) { const yy = y + ch * (0.37 + q * 0.0175); c.moveTo(x - 5, yy + 1); c.lineTo(x + cw + 5, yy - 1); } c.stroke(); c.restore();
      pane.text(D_.name, x + cw / 2, y + ch * 0.2, { size: 'big', align: 'center', base: 'middle', color: INK, max: cw * 0.86 });
      const line = s ? { pad: 'controller', keys: s.device === 'keys2' ? 'arrow keys' : 'keyboard', touch: 'touch' }[kind] ?? 'press a button' : comp ? 'computer' : 'press a button to join';
      pane.text(s ? `Player ${i + 1}` : ' ', x + cw / 2, y + ch * 0.76, { size: 'body', align: 'center', base: 'middle', color: INK, max: cw * 0.9 });
      pane.text(line, x + cw / 2, y + ch * (s ? 0.89 : 0.83), { size: 'small', align: 'center', base: 'middle', color: '#5b4634', max: cw * 0.9, lines: 2, gap: 1.05 });
    }
    if (far && !small(pane)) pane.text(`One controller each, or two on a keyboard: WASD and ${nameOf(app.actions.under.keys[0])}, arrows and ${nameOf(app.actions.under.keys2[0])}`, I.x, foot - pane.size('small') * 1.1, { size: 'small', color: '#fbf1da', max: I.w });
    if (ui.back) { const s = ui.by; if (s && s.index > 0 && s.index === D.seats.length - 1) D.leave(s); else app.quit(); }
  },

  /** The HUD: names on the cards, a tag by each needle while it waits, one line of plain words on a tape. */
  play(ui, pane, app) {
    const w = app.match?.world, S_ = app.show_, c = pane.ctx; if (!w || !S_) return;
    const L = layout(pane, w), t = S_.time;
    w.players.forEach((p, i) => { const q = L.cards[i]; pane.text(DYES[i].name, q.x + q.w / 2, q.y + q.h * (L.small ? 0.22 : 0.15), { size: L.small ? 13 : 'small', align: 'center', base: 'middle', color: INK, max: q.w * 0.92, min: 0.92 }); if (!L.small) pane.text(who(app, w, i), q.x + q.w / 2, q.y + q.h * 0.285, { size: Math.max(pane.h > 900 ? 22 : 13, pane.size('small') * 0.88), align: 'center', base: 'middle', color: '#6d563e', max: q.w * 0.94, min: 0.9 }); });
    if (w.phase === 'ready' || (w.phase === 'sew' && w.sewn < 1.1)) w.players.forEach((p, i) => {
      const x = L.ox + p.x * L.u, y = L.oy + p.y * L.u, size = L.small ? 14 : pane.size('small'), words = p.human && !app.demo ? (who(app, w, i) === 'you' ? 'You' : `Player ${i + 1}`) : DYES[i].name, wide = pane.measure(words, size) + size * 1.3, up = p.y < w.H / 2 ? 1 : -1, bx = Math.min(pane.w - wide - 4, Math.max(4, x - wide / 2)), by = y + up * L.u * 0.72 - size * 0.8;
      c.save(); c.globalAlpha = w.phase === 'sew' ? 1 - w.sewn / 1.1 : 1; tape(c, bx, by, wide, size * 1.6, { ends: false, tilt: 0.02 * up }); c.fillStyle = DYES[i].body; c.fillRect(bx, by, size * 0.3, size * 1.6); pane.text(words, bx + wide / 2 + size * 0.15, by + size * 0.84, { size, align: 'center', base: 'middle', color: INK }); c.restore();
    });
    const cap = S_.caption;
    if (cap && t < cap.until) {
      const seat = app.devices.seats[0], q = L.caption, size = Math.min(pane.size(L.small ? 'small' : 'body'), q.h * 0.62), under = cap.text === '@under', sign = seat.prompt('under').text, drawn = !pane.touch && !app.devices.shared && /^[✕○□△]$/.test(sign), words = under ? `Hold ${pane.touch ? 'the button' : app.devices.shared ? 'your button' : drawn ? '    ' : sign} to sew under. Nothing crosses you there.` : cap.text, two = pane.place === 'phone-up' && pane.measure(words, size) > q.w - size * 2, wide = Math.min(q.w, pane.measure(words, size) + size * 2.2), high = two ? size * 2.9 : q.h, y = two ? q.y - (high - q.h) * 0.6 : q.y, pop = Math.min(1, (t - cap.from) * 7);
      c.save(); c.globalAlpha = Math.min(1, (cap.until - t) * 4) * pop; tape(c, q.x - wide / 2, y + (1 - pop) * 8, wide, high, { ends: false }); if (cap.who !== null) { c.fillStyle = DYES[cap.who].body; c.fillRect(q.x - wide / 2, y, size * 0.36, high); c.fillRect(q.x + wide / 2 - size * 0.36, y, size * 0.36, high); }
      pane.text(two && pane.measure(words.split(/(?<=[.!]) /)[0], size) < q.w - size * 1.4 ? words.replace(/([.!]) /, '$1\n') : words, q.x, y + (two ? size * 1.05 : high * 0.53), { size, align: 'center', base: 'middle', color: INK, max: q.w - size * 1.4, lines: two ? 2 : 1, min: 0.75 });
      if (under && drawn) prompt(pane, seat, 'under', q.x - pane.measure(words, size) / 2 + pane.measure('Hold ', size) - size * 0.05, y + high * 0.5, size * 1.05, '#9b3128');
      c.restore();
    }
    if (app.demo) { const size = pane.size('body'), words = pane.touch ? 'Tap to play' : 'Press any button to play', wide = pane.measure(words, size) + size * 2; tape(c, pane.w / 2 - wide / 2, L.oy + 10, wide, size * 1.7, {}); pane.text(words, pane.w / 2, L.oy + 10 + size * 0.9, { size, align: 'center', base: 'middle', color: '#9b3128' }); }
    else if (pane.touch) thumbs(pane, app, w);
  },

  pause(ui, pane, app) {
    dim(pane, 0.52); heading(pane, 'Needles down'); const I = pane.inner;
    if (app.notice) pane.text(app.notice, I.x, I.y + pane.size('big') * 2.4, { size: 'body', color: '#fff1d6', max: I.w * 0.8, lines: 3 });
    ui.begin('pause', { first: 'resume' });
    hem(ui, pane, app, [{ id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'Start over', do: () => app.again() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, ...(pane.touch ? [] : []), { id: 'quit', say: 'Leave', do: () => app.quit() }]);
    if (app.screen === 'pause' && (ui.back || ui.pause || ui.swiped)) app.resume();
  },

  settings(ui, pane, app) {
    dim(pane, 0.55); const top = heading(pane, 'Settings') + pane.size('small') * 0.9, back = () => app.go(app.data?.from ?? 'title');
    ui.begin('settings');
    sheet(ui, pane, app, app.settingRows().map((r) => ({ ...r, show: (v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${Math.round(v * 100)}%`), do: (v) => { app.set(r.id, v); app.sound.play('pick'); } })), top, back);
    if (app.screen === 'settings' && (ui.back || ui.swiped === 'right')) back();
  },
  controls(ui, pane, app) {
    dim(pane, 0.55); const top = heading(pane, app.waiting ? 'Press the new one' : 'Controls') + pane.size('small') * 0.9, back = () => app.go(app.data?.from ?? 'title'), pad = kindOf(app.devices.seats[0].device) === 'pad';
    ui.begin('controls');
    const list = pane.touch ? [{ id: 'move', say: 'Point the needle', show: () => 'left thumb' }, { id: 'under', say: 'Sew under', show: () => 'hold the button' }] : app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pad ? r.pad : r.keys).join('  '), do: () => r.canChange && app.rebind(r.name) })).concat({ id: 'pause', say: 'Pause', show: () => nameOf(pad ? 'Pad9' : 'Escape', app.settings.symbols) }, { id: 'two', say: 'Second on the keyboard', show: () => `arrows, ${nameOf(app.actions.under.keys2[0])}` }, { id: 'reset', say: 'Put them all back', do: () => app.resetButtons() });
    sheet(ui, pane, app, list, top, back);
    if (app.screen === 'controls' && !app.waiting && (ui.back || ui.swiped === 'right')) back();
  },

  over(ui, pane, app) {
    const w = app.match?.world, r = app.data ?? {}, I = pane.inner, c = pane.ctx, win = r.winner ?? 0, me = w && w.players.filter((p) => p.human).length === 1, words = me && win === 0 ? 'The market is yours' : `${DYES[win].name} has the market`;
    const size = pane.place === 'phone-side' ? 26 : pane.place === 'phone-up' ? 28 : pane.size('huge') * 0.72, wide = Math.min(I.w * 0.9, pane.measure(words, size) + size * 1.8), h = size * 1.65, x = pane.w / 2 - wide / 2, L = w && layout(pane, w), y = pane.place === 'phone-up' && L ? L.oy + L.H * L.u + 10 : I.y;
    if (w) screens.names(pane, app, w);
    tape(c, x, y, wide, h, { tilt: -0.02 }); c.save(); c.translate(x + wide / 2, y + h * 0.53); c.rotate(-0.02); pane.text(words, 0, 0, { size, align: 'center', base: 'middle', color: DYES[win].dark, max: wide - size * 1.2 }); c.restore();
    ui.begin('over', { first: 'again' });
    hem(ui, pane, app, [{ id: 'again', say: 'Another match', do: () => app.again() }, ...(app.devices.shared ? [{ id: 'who', say: 'Change players', do: () => app.lobby() }] : []), { id: 'quit', say: 'Back to the title', do: () => app.quit() }]);
  },
  names(pane, app, w) { const L = layout(pane, w); w.players.forEach((p, i) => { const q = L.cards[i]; pane.text(DYES[i].name, q.x + q.w / 2, q.y + q.h * (L.small ? 0.22 : 0.15), { size: L.small ? 13 : 'small', align: 'center', base: 'middle', color: INK, max: q.w * 0.92, min: 0.92 }); }); },
};
const S = { fill: 1 };                                     // the lobby remembers how many computer players you wanted

/** Rows of settings: a tape each, two columns when there is room, scrolling when there isn't. */
function sheet(ui, pane, app, list, top, back) {
  const I = pane.inner, h = Math.max(small(pane) ? 46 : 38, pane.size('body') * 1.65), gap = small(pane) ? 8 : pane.h * 0.014, corner = small(pane), all = corner ? list : [...list, { id: 'back', say: 'Back', do: back }], cols = pane.place === 'phone-up' ? 1 : 2, cw = Math.min(900, (I.w - gap * (cols - 1) * 3) / cols), room = Math.max(1, Math.floor((I.b - top + gap) / (h + gap))), at = Math.max(0, all.findIndex((r) => r.id === ui.focus)), rows = Math.ceil(all.length / cols), from = Math.max(0, Math.min(rows - room, Math.floor(at / cols) - Math.floor(room / 2)));
  if (corner) label(ui, pane, app, 'back', 'Back', I.r - 92, I.y, 92, 46, { do: back });        // a thumb can't scroll to the end: the way out is always there
  all.forEach((r, i) => {
    const row = Math.floor(i / cols) - from, x = I.x + (i % cols) * (cw + gap * 3), y = top + row * (h + gap), seen = row >= 0 && row < room;
    const it = ui.item(r.id, x, y, cw, h, r); if ((it.pick || it.changed) && r.do) r.do(it.value); if (!seen) return;
    tape(pane.ctx, x, y, cw, h, { on: it.focus, press: it.press }); const ink = it.focus ? '#fff4e0' : INK, size = Math.min(pane.size('body'), h * 0.58), v = r.show?.(it.value ?? r.value);
    pane.text(r.say, x + h * 0.5, y + h * 0.53, { size, base: 'middle', color: ink, max: v !== undefined ? cw * 0.54 : cw - h });
    if (v !== undefined) pane.text(v, x + cw - h * 0.5, y + h * 0.53, { size, align: 'right', base: 'middle', color: ink, max: cw * 0.38 });
  });
  if (rows > room) pane.text(`${from + 1} to ${from + room} of ${rows}`, I.r - (corner ? 104 : 0), top - pane.size('small') * 0.7, { size: 'small', align: 'right', color: '#fbf1da' });
}

/** A wooden hoop for the left thumb, a coat button for the right, two bar stitches to pause. */
function thumbs(pane, app, w) {
  const c = pane.ctx, T = app.devices.touch.layout;
  for (const s of T.sticks) { if (!s.held && w.round > 1) continue; c.save(); c.globalAlpha = s.held ? (pane.place === 'phone-side' ? 0.6 : 0.95) : 0.45; c.lineWidth = 7; c.strokeStyle = 'rgba(40,22,10,.5)'; c.beginPath(); c.arc(s.x + 2, s.y + 3, s.r, 0, 7); c.stroke(); c.strokeStyle = '#b98a50'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.stroke(); c.strokeStyle = '#e0bd84'; c.lineWidth = 1.6; c.beginPath(); c.arc(s.x, s.y, s.r + 1.5, 0, 7); c.stroke(); const x = s.x + s.dx * s.r * 0.75, y = s.y + s.dy * s.r * 0.75; c.fillStyle = DYES[0].dark; c.beginPath(); c.arc(x, y, s.r * 0.33, 0, 7); c.fill(); c.fillStyle = DYES[0].body; c.beginPath(); c.arc(x, y - 1, s.r * 0.29, 0, 7); c.fill(); c.fillStyle = DYES[0].light; c.beginPath(); c.arc(x - s.r * 0.09, y - s.r * 0.11, s.r * 0.07, 0, 7); c.fill(); c.restore(); }
  for (const b of T.buttons) { if (b.lost) continue; const air = w.players[0]?.air ?? 1; c.save(); c.translate(b.x, b.y + (b.held ? 2 : 0)); c.globalAlpha = 0.92; c.fillStyle = 'rgba(30,16,8,.45)'; c.beginPath(); c.arc(2, b.held ? 2 : 5, b.r, 0, 7); c.fill(); c.fillStyle = '#5d4632'; c.beginPath(); c.arc(0, 0, b.r, 0, 7); c.fill(); c.fillStyle = b.held ? '#8a6a48' : '#a5825a'; c.beginPath(); c.arc(0, 0, b.r * 0.9, 0, 7); c.fill(); c.strokeStyle = 'rgba(60,40,22,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, b.r * 0.66, 0, 7); c.stroke(); c.fillStyle = '#2b1c12'; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.arc(x * b.r * 0.18, y * b.r * 0.18 - b.r * 0.2, b.r * 0.075, 0, 7); c.fill(); } c.strokeStyle = DYES[0].body; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-b.r * 0.18, -b.r * 0.38); c.lineTo(b.r * 0.18, -b.r * 0.02); c.moveTo(b.r * 0.18, -b.r * 0.38); c.lineTo(-b.r * 0.18, -b.r * 0.02); c.stroke(); if (air < 0.985) { c.strokeStyle = '#fff1cf'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, b.r * 0.95, -1.57, -1.57 + 6.283 * air); c.stroke(); } pane.text(b.say, 0, b.r * 0.36, { size: 15, align: 'center', base: 'middle', color: '#fff4e0' }); c.restore(); }
  const p = T.pause; if (p) { c.save(); c.globalAlpha = 0.9; c.fillStyle = 'rgba(40,24,14,.5)'; c.beginPath(); c.arc(p.x, p.y, 18, 0, 7); c.fill(); c.strokeStyle = TAPE; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x - 5, p.y - 7); c.lineTo(p.x - 5, p.y + 7); c.moveTo(p.x + 5, p.y - 7); c.lineTo(p.x + 5, p.y + 7); c.stroke(); c.restore(); }
}
export { TAPE, LEVELS };
