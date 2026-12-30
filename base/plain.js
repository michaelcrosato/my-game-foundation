// Grey stand-ins for every screen, so a game can be played from its first minute on every device.
// They are ugly on purpose. The checks list the ones still in use, and a game isn't finished while there are any:
// a finished look in the base would become every game's look.

import { kindOf } from './input/seat.js';

const G = { ground: '#3a3a3a', box: '#5a5a5a', on: '#9a9a9a', ink: '#e4e4e4', dim: '#b4b4b4', dark: '#222' };

function sheet(pane, title, veil = 1) {
  const { ctx, w, h } = pane, I = pane.inner;
  ctx.globalAlpha = veil; ctx.fillStyle = G.ground; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
  const size = pane.size('big');
  if (title) pane.text(title, I.x, I.y + size, { size, color: G.ink, max: I.w * 0.9 });
  return { ...I, top: I.y + size * 1.9 };
}
/** Rows down the screen, as many as fit. ui.list() does the scrolling; a game that draws its own rows uses it too. */
function rows(ui, pane, app, list, top, bottom) {
  const I = pane.inner, tall = Math.max(pane.size('body') * 2.1, pane.touch ? 48 : 40), wide = Math.min(I.w, 900), { ctx } = pane;
  const seen = ui.list(list, { x: I.x, y: top, w: wide, h: bottom - top, tall }, (r, it, at) => {
    ctx.fillStyle = it.focus ? G.on : G.box; ctx.fillRect(at.x, at.y, at.w, at.h);
    const ink = it.focus ? G.dark : G.ink, mid = at.y + at.h / 2;
    pane.text(r.say, at.x + 14, mid, { base: 'middle', color: ink, max: r.show ? at.w * 0.5 : at.w - 28 });
    if (r.show) pane.text(r.show(it.value ?? r.value), at.x + at.w - 14, mid, { base: 'middle', align: 'right', color: ink, max: at.w * 0.42 });
  });
  if (seen.to - seen.from < seen.count) pane.text(`${seen.from + 1} to ${seen.to} of ${seen.count}`, I.r, top - 6, { size: 'small', align: 'right', color: G.dim });
}
const say = (row, v) => (row.options ? row.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : row.max === 1 ? `${Math.round(v * 100)}%` : `${+(+v).toFixed(2)}`);

export const plain = {
  loading(ui, pane, app) {
    const I = sheet(pane, app.game.title);
    pane.text(app.loading.say, I.x, pane.h * 0.55, { color: G.ink, max: I.w });
    pane.ctx.fillStyle = G.box; pane.ctx.fillRect(I.x, pane.h * 0.6, I.w, 12);
    pane.ctx.fillStyle = G.ink; pane.ctx.fillRect(I.x, pane.h * 0.6, I.w * app.loading.part, 12);
  },
  cannot(ui, pane, app) { const I = sheet(pane, app.game.title); pane.text(app.data?.why ?? 'It could not start.', I.x, pane.h * 0.5, { color: G.ink, max: I.w, lines: 5 }); },
  title(ui, pane, app) {
    const I = sheet(pane, app.game.title);
    ui.begin('title');
    const k = app.kept, a = app.asked, list = [...(a ? [{ id: 'asked', say: `The one you were sent${a.ghost ? `, ${a.ghost.seconds.toFixed(1)} s long` : ''}`, do: () => app.play(a) }] : []), ...(k ? [{ id: 'goon', say: `Go on, after ${Math.floor(k.seconds / 60)}:${String(Math.floor(k.seconds % 60)).padStart(2, '0')}`, do: () => app.goOn() }] : []), { id: 'play', say: 'Play', do: () => app.play() }, ...(app.game.daily ? [{ id: 'daily', say: `Today's, ${app.daily().row} days running`, do: () => app.play(app.daily()) }] : []), ...((app.game.seats?.most ?? 1) > 1 ? [{ id: 'together', say: 'Play together', do: () => app.lobby() }] : []), { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) }];
    rows(ui, pane, app, list, I.top, I.b - 40);
    if (app.wantsKey) pane.text('Press any key once for sound', I.x, I.b, { size: 'small', color: G.dim, max: I.w });
  },
  lobby(ui, pane, app) {
    const I = sheet(pane, 'Who is playing?'), D = app.devices, line = pane.size('body') * 1.5;
    D.seats.forEach((s, i) => pane.text(`Player ${i + 1}: ${{ pad: 'controller', keys2: 'keyboard, right half', keys: 'keyboard', touch: 'touch' }[s.device === 'keys2' ? 'keys2' : kindOf(s.device)] ?? 'press a button'}`, I.x, I.top + i * line, { color: G.ink, max: I.w }));
    pane.text(D.seats.length < D.most ? 'Press any button on another controller or key to join' : 'Everyone is in', I.x, I.top + D.most * line, { size: 'small', color: G.dim, max: I.w, lines: 2 });
    ui.begin('lobby');
    rows(ui, pane, app, [{ id: 'start', say: 'Start', do: () => app.play({ seats: D.seats.length }) }, { id: 'back', say: 'Back', do: () => app.quit() }], I.top + (D.most + 2) * line, I.b);
    if (ui.back) app.quit();
  },
  play(ui, pane, app) { pane.text('No HUD yet', pane.inner.x, pane.inner.y + pane.size('small'), { size: 'small', color: G.dim }); },
  pause(ui, pane, app) {
    const I = sheet(pane, 'Paused', 0.8);
    ui.begin('pause', { first: 'resume' });
    if (app.notice) pane.text(app.notice, I.x, I.top, { size: 'small', color: G.ink, max: I.w, lines: 2 });
    const top = I.top + (app.notice ? pane.size('small') * 3 : 0);
    rows(ui, pane, app, [
      { id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'Start again', do: () => app.again() },
      { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) },
      { id: 'quit', say: 'Leave the game', do: () => app.quit() },
    ], top, I.b);
    if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app) {
    const I = sheet(pane, 'Settings');
    ui.begin('settings');
    rows(ui, pane, app, app.settingRows().map((r) => ({ ...r, show: (v) => say(r, v), do: (v) => app.set(r.id, v) })).concat({ id: 'back', say: 'Back', do: () => app.go(app.data?.from ?? 'title') }), I.top, I.b);
    if (ui.back || ui.swiped === 'right') app.go(app.data?.from ?? 'title', app.data?.back);
  },
  controls(ui, pane, app) {
    const I = sheet(pane, app.waiting ? 'Press the new key or button' : 'Controls'), pad = app.devices.seats[0].device?.startsWith('pad');
    ui.begin('controls');
    const list = app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pane.touch && r.touch ? r.touch : (pad ? r.pad : r.keys).join('  ')), do: () => r.canChange && !pane.touch && app.rebind(r.name) }));
    rows(ui, pane, app, [...list, { id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }, { id: 'back', say: 'Back', do: () => app.go(app.data?.from ?? 'title') }], I.top, I.b);
    if (!app.waiting && (ui.back || ui.swiped === 'right')) app.go(app.data?.from ?? 'title');
  },
  over(ui, pane, app) {
    const I = sheet(pane, 'It is over', 0.85);
    const lines = Object.entries(app.data ?? {}).filter(([, v]) => typeof v !== 'object').map(([k, v]) => `${k}: ${typeof v === 'number' ? +v.toFixed(1) : v}`);
    pane.text(lines.join('   '), I.x, I.top, { color: G.ink, max: I.w, lines: 2 });
    ui.begin('over', { first: 'again' });
    const send = () => app.share({ ghost: true }).then((how) => { if (app.data) app.data.sent = how === 'no' ? app.link() : how; });
    rows(ui, pane, app, [{ id: 'again', say: 'Again', do: () => app.again() }, ...(app.game.ghost ? [{ id: 'same', say: 'The very same again', do: () => app.again(true) }] : []), { id: 'send', say: 'Send it to somebody', do: send }, { id: 'quit', say: 'Leave', do: () => app.quit() }], I.top + pane.size('body') * 3, I.b);
  },
  other(ui, pane, app) { sheet(pane, `No screen called "${app.screen}"`); },
  /** The touch controls as grey rings. A game draws its own from app.devices.touch.layout and sets drawsTouch: true. */
  touch(pane, app) {
    const { ctx } = pane, L = app.devices.touch.layout;
    if (!L.pause) return;                                  // the first frame: nothing is laid out yet
    ctx.lineWidth = 2;
    for (const s of L.sticks) {
      ctx.strokeStyle = G.dim; ctx.globalAlpha = s.held ? 0.9 : 0.35;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x + s.dx * s.r, s.y + s.dy * s.r, s.r * 0.4, 0, 7); ctx.stroke();
    }
    for (const b of L.buttons) {
      if (b.lost) continue;
      ctx.globalAlpha = b.held ? 0.9 : 0.5; ctx.fillStyle = b.held ? G.on : G.box;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; pane.text(b.say, b.x, b.y, { size: 14, align: 'center', base: 'middle', color: b.held ? G.dark : G.ink, max: b.r * 1.7, min: 0.86 });
    }
    ctx.globalAlpha = 0.6; ctx.fillStyle = G.ink;
    ctx.fillRect(L.pause.x - 7, L.pause.y - 8, 5, 16); ctx.fillRect(L.pause.x + 2, L.pause.y - 8, 5, 16);
    ctx.globalAlpha = 1;
  },
  meter(pane, app) {
    const p = app.pace.slice().sort((a, b) => a - b), mid = p[p.length >> 1] ?? 0, slow = p[Math.floor(p.length * 0.95)] ?? 0;
    pane.text(`${Math.round(1000 / (mid || 16.7))} fps   ${mid.toFixed(1)} ms   slow ${slow.toFixed(1)} ms   sharp ${Math.round(app.sharp * 100)}%`, pane.inner.r, pane.inner.y + 14, { size: 14, align: 'right', color: '#fff', edge: { color: '#000' } });
  },
};

/** Dev mode: every number the game listed, live, with a way back. It is a tool, not a screen of the game. */
export function devScreen(ui, pane, app) {
  const I = sheet(pane, 'Dev mode', 0.75);
  ui.begin('dev');
  const list = [{ id: 'meter', say: 'Frame times', value: app.meter, options: [{ value: false, say: 'Off' }, { value: true, say: 'On' }], do: (v) => { app.meter = v; } }];
  for (const [k, d] of Object.entries(app.game.numbers ?? {})) {
    const full = d && typeof d === 'object' && 'v' in d ? d : { v: d };
    if (typeof full.v !== 'number') continue;
    const min = full.min ?? 0, max = full.max ?? (full.v * 3 || 1);
    list.push({ id: `n.${k}`, say: full.say ?? k, value: app.numbers[k], min, max, step: full.step ?? (max - min) / 40, show: (v) => `${+(+v).toFixed(3)}`, do: (v) => app.setNumber(k, v) });
  }
  list[0].show = (v) => (v ? 'On' : 'Off');
  for (const d of app.game.dev ?? []) list.push({ id: `d.${d.say}`, say: d.say, do: () => d.do(app) });
  list.push({ id: 'reset', say: 'Put the numbers back', do: () => app.resetNumbers() }, { id: 'back', say: 'Back', do: () => app.go(app.data?.from ?? 'pause') });
  rows(ui, pane, app, list, I.top, I.b);
  if (ui.back || ui.swiped === 'right') app.go(app.data?.from ?? 'pause');
}
