// The screens: the inside of a fogged-up window, and a finger. In play the fog clears and heat is a pipe along the top.
import { strokeSymbol } from '../../base/index.js';
import { PINK, SNOW, BLUE, GREEN, IRON, GONE, some, wheel, kettle } from './art.js';
const FOG = '#fbeaf2', DAMP = '#f3cbdc', WARN = '#cb2f6e';
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const NIGHTS = [{ value: 0, say: '-41°' }, { value: 1, say: '-49°' }, { value: 2, say: '-57°' }];
const nightOf = (app) => app.store.load('night', 1) ?? 0, bestOf = (app, night) => app.best({ cold: night }).time, ran = (r) => (r?.won ? `all ten valves in ${clock(r.seconds)}` : `${r?.opened ?? 0} of 10 valves`);

/** Breath on the glass. The damp gathers at the bottom, and beads that got too heavy have run. */
function fog(pane, app, thick = 0.9) {
  const { ctx: c, w, h } = pane; c.save(); c.globalAlpha = thick; c.fillStyle = FOG; c.fillRect(0, 0, w, h); c.globalAlpha = thick * 0.8; c.fillStyle = DAMP;
  const n = Math.round((w * h) / 9000); for (let i = 0; i < n; i++) { const r = 1 + some(i, 1) ** 4 * 4.5; c.beginPath(); c.arc(some(i, 2) * w, some(i, 3) ** 0.7 * h, r, 0, 7); c.fill(); }
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.55; for (let i = 0; i < w / 90; i++) { const x = some(i, 4) * w, y = some(i, 5) * h * 0.8, l = h * (0.08 + some(i, 6) * 0.3); c.fillRect(x, y, 2.5, l); c.beginPath(); c.arc(x + 1.2, y + l, 3.4, 0, 7); c.fill(); }
  c.restore(); c.globalAlpha = 1;
}
/** One wipe of a finger or a palm: ragged at both ends, not quite level. */
function wipe(c, x, y, w, h, col, n = 1, alpha = 1) {
  c.save(); c.globalAlpha = alpha; c.fillStyle = col; c.beginPath(); c.moveTo(x - h * 0.1, y + h * 0.22);
  c.bezierCurveTo(x + w * 0.3, y - h * (0.02 + 0.08 * some(n, 1)), x + w * 0.7, y + h * 0.1 * some(n, 2), x + w, y + h * 0.04); c.quadraticCurveTo(x + w + h * 0.34, y + h * 0.42, x + w - h * 0.06, y + h * (0.82 + some(n, 3) * 0.1));
  c.bezierCurveTo(x + w * 0.7, y + h * 1.04, x + w * 0.3, y + h * (0.9 + 0.1 * some(n, 4)), x + h * 0.02, y + h); c.quadraticCurveTo(x - h * 0.36, y + h * 0.66, x - h * 0.1, y + h * 0.22); c.fill(); c.restore();
}
const drips = (c, x, y, w, size, n, col, t = 0) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const px = x + w * (0.08 + 0.84 * some(i, n)), l = size * (0.1 + 0.5 * some(i, n + 1)) * Math.min(1, 0.4 + t * 0.25), r = Math.max(1.4, size * 0.025); c.fillRect(px - r / 2, y, r, l); c.beginPath(); c.arc(px, y + l, r * 1.15, 0, 7); c.fill(); } };
/** One line that may hold ✕ ○ □ △ or an arrow, which this typeface lacks: those are drawn with the same fat finger. */
const SIGNS = /([✕○□△↑↓←→])/;
function inked(pane, words, x, y, { size, align = 'left', color = IRON, max = Infinity }) {
  if (!SIGNS.test(words)) return pane.text(words, x, y, { size, align, base: 'middle', color, max });
  const c = pane.ctx, parts = words.split(SIGNS).filter(Boolean), wide = (z) => parts.reduce((n, p) => n + (SIGNS.test(p) ? z * 0.95 : pane.measure(p.replace(/ /g, '\u00a0'), z)), 0);
  while (wide(size) > max && size > 8) size *= 0.95;
  let at = align === 'right' ? x - wide(size) : align === 'center' ? x - wide(size) / 2 : x;
  for (const p of parts) if (SIGNS.test(p)) { c.strokeStyle = color; c.lineWidth = size * 0.15; c.lineCap = c.lineJoin = 'round'; const m = at + size * 0.475; if (!strokeSymbol(c, p, m, y, size)) { c.save(); c.translate(m, y); c.rotate({ '↑': 0, '→': 1, '↓': 2, '←': 3 }[p] * Math.PI / 2); c.beginPath(); c.moveTo(0, size * 0.36); c.lineTo(0, -size * 0.36); c.moveTo(-size * 0.28, -size * 0.06); c.lineTo(0, -size * 0.36); c.lineTo(size * 0.28, -size * 0.06); c.stroke(); c.restore(); } at += size * 0.95; }
    else { const t = p.replace(/ /g, '\u00a0'); pane.text(t, at, y, { size, base: 'middle', color }); at += pane.measure(t, size); }
}
/** Big words wiped right through: the glasshouse shows in them. */
function cut(pane, words, x, y, size, t) {
  const c = pane.ctx, room = pane.w - x - 14 - size * 0.07, wide = pane.measure(words, size); if (wide > room) size *= room / wide;
  c.save(); c.font = pane.face(size); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  c.strokeStyle = IRON; c.lineWidth = size * 0.13; c.strokeText(words, x, y + size * 0.012); const w = c.measureText(words).width;
  drips(c, x, y - size * 0.02, w, size, 5, IRON, t);
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fillText(words, x, y); c.restore();
  pane.text(words, x, y, { size, color: 'rgba(52,16,47,0.02)' });      // so the tools can see where the words are
  return w;
}
function choices(ui, pane, app, rows, box) {
  const c = pane.ctx, tall = Math.max(pane.touch ? 50 : 40, pane.size('body') * 2.05), right = box.right;
  const seen = ui.list(rows, { x: box.x, y: box.y, w: box.w, h: box.h, tall, gap: box.gap ?? 6 }, (r, it, at, i) => {
    const mid = at.y + at.h / 2, size = pane.size('body') * (r.big ? 1.35 : 1.08);
    const word = r.show ? null : r.say, wide = r.show ? at.w : Math.min(at.w, pane.measure(word, size) + 36), x = right ? at.x + at.w - wide : at.x;
    if (it.focus) wipe(c, x, at.y + at.h * 0.06, wide, at.h * 0.88, IRON, i + 3);
    const ink = it.focus ? SNOW : IRON;
    if (!r.show) { pane.text(r.say, x + 18, mid, { size, base: 'middle', color: ink, max: at.w - 36 }); return; }
    pane.text(r.say, at.x + 18, mid, { size, base: 'middle', color: ink, max: at.w * 0.5 });
    if (r.min !== undefined && r.max === 1) { const v = it.value, bx = at.x + at.w * 0.58, bw = at.w * 0.37, d = at.h * 0.2; wipe(c, bx, mid - d / 2, bw, d, it.focus ? '#70406a' : DAMP, 5); if (v > 0) wipe(c, bx, mid - d * 0.75, bw * v, d * 1.5, GREEN, 6); return; }
    inked(pane, r.show(it.value ?? r.value), at.x + at.w - 18, mid, { size, align: 'right', color: ink, max: at.w * 0.42 });
  });
  if (seen.from > 0) more(c, box.x + box.w - 24, box.y - 10, -1); if (seen.to < seen.count) more(c, box.x + box.w - 24, box.y + (seen.to - seen.from) * (tall + (box.gap ?? 6)) + 6, 1);
}
const more = (c, x, y, way) => { c.strokeStyle = IRON; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 10, y - 4 * way); c.lineTo(x, y + 5 * way); c.lineTo(x + 10, y - 4 * way); c.stroke(); };
/** Frost closing in from the edges: 0 none, 1 as far as it goes. Ferns, not a vignette; thin on the right, where you look. */
function frost(pane, cold) {
  if (cold <= 0) return; const { ctx: c, w, h } = pane, long = Math.min(w, h) * 0.27 * cold, step = Math.min(w, h) * 0.085;
  const fern = (x, y, turn, l) => { c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); c.moveTo(-l * 0.13, -l * 0.1); for (let q = 0; q < 5; q++) { const at = l * (0.08 + q * 0.16), out = l * (0.34 - q * 0.065); c.lineTo(-l * 0.05, at); c.lineTo(-out, at + out * 0.95); c.lineTo(-l * 0.035, at + l * 0.09); } c.lineTo(0, l); for (let q = 4; q >= 0; q--) { const at = l * (0.08 + q * 0.16), out = l * (0.34 - q * 0.065); c.lineTo(l * 0.035, at + l * 0.09); c.lineTo(out, at + out * 0.95); c.lineTo(l * 0.05, at); } c.lineTo(l * 0.13, -l * 0.1); c.fill(); c.restore(); };
  for (const [col, k] of [[BLUE, 1], [SNOW, 0.8]]) { c.fillStyle = col; const nx = Math.ceil(w / step), ny = Math.ceil(h / step);
    for (let i = 0; i <= nx; i++) { fern(i * step, h, Math.PI + (some(i, 1) - 0.5) * 0.9, long * k * (0.35 + 0.75 * some(i, 2))); if (i % 2) fern(i * step, 0, (some(i, 5) - 0.5) * 0.9, long * k * 0.4 * (0.5 + 0.6 * some(i, 6))); }
    for (let i = 0; i <= ny; i++) { fern(0, i * step, -Math.PI / 2 + (some(i, 3) - 0.5) * 0.9, long * k * (0.35 + 0.75 * some(i, 4))); fern(w, i * step, Math.PI / 2 + (some(i, 7) - 0.5) * 0.9, long * k * 0.45 * (0.4 + 0.7 * some(i, 8))); } }
}
/** Words breathed on to the glass during play. */
function breath(pane, words, x, y, max, alpha = 1, size = 'body') {
  const c = pane.ctx, px = pane.size(size), w = Math.min(max, pane.measure(words, px)), rows = pane.rows(words, px, '', max), tall = rows.length * px * 1.25 + px * 0.9;
  c.save(); c.globalAlpha = alpha; wipe(c, x - w / 2 - px, y - px * 1.3, w + px * 2, tall, FOG, 8, alpha * 0.95); if (SIGNS.test(words)) inked(pane, words, x, y - px * 0.32, { size: px, align: 'center', max }); else pane.text(words, x, y, { size: px, align: 'center', color: IRON, max: max + 2, lines: 3 }); c.restore();
}

let hint = null, since = 0, shown = 0;
export const forget = () => { hint = null; since = 0; shown = 0; };
export const screens = {
  loading(ui, pane, app) { const { ctx: c, w, h } = pane, I = pane.inner; c.fillStyle = PINK; c.fillRect(0, 0, w, h); fog(pane, app); pane.text(app.loading.say, I.x, I.b - pane.size('body') * 2, { color: IRON, max: I.w }); wipe(c, I.x, I.b - pane.size('body') * 1.2, Math.max(8, I.w * app.loading.part), pane.size('body') * 0.7, IRON, 2); },
  title(ui, pane, app) {
    const { w, h, ctx: c } = pane, I = pane.inner, up = pane.place === 'phone-up' || h > w, t = (app.env.performance.now() / 1000) % 1000, night = nightOf(app), best = bestOf(app, night);
    fog(pane, app, 0.76); const K = app.kept, A = app.asked, sent = A && !A.played, today = app.daily();
    const about = sent ? (A.ghost ? `They ran it at ${NIGHTS[A.options.cold ?? 0]?.say}: ${ran(A.ghost.result)}. Chase them.` : `Somebody sent you their palm house, at ${NIGHTS[A.options.cold ?? 0]?.say}.`) : K ? `Still warm: ${K.open} of ${K.of} valves open.` : today.row > 1 ? `${today.row} nights running${today.played ? '.' : '. Not yet tonight.'}` : best ? `Warmest run: ${clock(best)}` : 'This lap’s steam is next lap’s road.'; ui.begin('title', { first: sent ? 'asked' : K ? 'goon' : 'play' });
    const asked = A ? [{ id: 'asked', say: 'The run you were sent', big: sent, do: () => { app.sound.play('press'); app.play(A); } }] : [], first = sent || K;
    const rows = [
      ...(sent ? asked : []),
      ...(K ? [{ id: 'goon', say: 'Run on', big: !sent, do: () => app.goOn() }] : []),
      { id: 'play', say: first ? 'New run' : 'Run', big: !first, do: () => { app.sound.play('press'); app.play({ options: { cold: night } }); } },
      ...(sent ? [] : asked), { id: 'daily', say: `Tonight’s run, ${NIGHTS[today.options.cold].say}`, do: () => { app.sound.play('press'); app.play(today); } },
      { id: 'night', say: 'How cold', value: night, options: NIGHTS, show: (v) => NIGHTS[v].say, do: (v) => { app.sound.play('press'); app.store.save('night', 1, v); } },
      { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'title' }) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) },
    ];
    const line = pane.size('small') * 1.35;
    if (up) {
      const s = Math.min(w * 0.405, h * 0.24); cut(pane, 'Hot', I.x, I.y + s * 0.95, s, t); cut(pane, 'Lap', I.x + s * 0.28, I.y + s * 1.83, s, t);
      const said = pane.text(about, I.x + 4, I.y + s * 2.35 + line, { size: 'body', color: IRON, max: I.w - 8, lines: 2 }), under = I.y + s * 2.35 + line + said.lines.length * said.size * 1.25;
      const tall = Math.max(50, pane.size('body') * 2.05) + 6, low = I.b - line * 1.6, high = Math.min(tall * rows.length, low - under - 14); choices(ui, pane, app, rows, { x: I.x + I.w * 0.24, w: I.w * 0.76, y: low - high, h: high, right: true });
    } else {
      const s = Math.min(h * 0.44, w * 0.27); cut(pane, 'Hot', I.x, I.b - s * 1.08, s, t); cut(pane, 'Lap', I.x + s * 0.34, I.b - s * 0.24, s, t);
      const wide = Math.min(I.w * 0.36, pane.size('body') * 15), tall = Math.max(pane.touch ? 50 : 40, pane.size('body') * 2.05) + 6; choices(ui, pane, app, rows, { x: I.r - wide, w: wide, y: I.y + (pane.place === 'phone-side' ? 0 : I.h * 0.06), h: Math.min(tall * rows.length + 2, I.h * (pane.place === 'phone-side' ? 1 : 0.94) - line * 3.6), right: true });
      const px = pane.size('body'), more = Math.min(2, pane.rows(about, px, '', I.w * 0.355).length) - 1; pane.text(about, I.r, I.b - (pane.touch ? 0.2 : 1.35) * line - more * px * 1.25, { size: 'body', align: 'right', color: IRON, max: I.w * 0.355, lines: 2 });
    }
    if (app.wantsKey && !pane.touch) pane.text('Press any key for sound: a controller can’t start it', up ? I.x : I.r, I.b, { size: 'small', align: up ? 'left' : 'right', color: WARN, max: I.w * (up ? 1 : 0.45) });
  },
  play(ui, pane, app, dt) {
    const world = app.match?.world; if (!world) return; const { ctx: c, w } = pane, I = pane.inner, k = world.k, t = app.match.ctx.t;
    frost(pane, app.demo ? 0 : Math.max(0, 1 - world.heat / 42));
    // heat: a length of pipe. The wheels hang off it, one for each valve, storey by storey
    const thick = Math.max(13, pane.size('body') * 0.7), x0 = I.x, x1 = pane.touch ? w - pane.safe.r - 74 : I.r, y = I.y + thick * 0.3, long = x1 - x0, part = world.heat / 100, low = world.heat < 30 && Math.sin(t * 14) > 0;
    c.fillStyle = IRON; c.fillRect(x0 - 3, y - 3, long + 6, thick + 6); c.fillStyle = low ? BLUE : SNOW; c.fillRect(x0, y, long, thick); c.fillStyle = GREEN; c.fillRect(x0, y, long * part, thick);
    c.fillStyle = IRON; for (let i = 0; i <= 5; i++) c.fillRect(x0 + (long * i) / 5 - thick * 0.22, y - thick * 0.3, thick * 0.44, thick * 1.6);
    const r = Math.min(thick * 0.95, long / 42), gap = r * 2.7; let x = x0 + thick * 1.1; const spots = [];
    for (let s = 0; s < 4; s++) { for (const v of world.valves) if (v.s === s) { const mine = s === world.storey, big = mine ? 1.25 : 1, yy = y + thick + r * 2.1; c.fillStyle = IRON; c.fillRect(x - 2, y + thick, 4, r * 1.3); c.save(); c.translate(x, yy); c.scale(1, -1); if (!v.open) { c.fillStyle = SNOW; c.beginPath(); c.arc(0, 0, r * big * 1.12, 0, 7); c.fill(); } wheel(c, 0, 0, r * big * (v.main ? 1.2 : 1), v.open ? 'open' : mine ? 'shut' : 'later', v.open ? -t * 4 : 0.3, 0, true); c.restore(); spots.push([x, yy + r * 1.7]); x += gap * (mine ? 1.12 : 0.95); } x += gap * 0.55; }
    if (app.ghost) { const [gx, gy] = spots[Math.min(9, app.ghost.world.opened)]; c.save(); c.translate(gx, gy + r * 1.9); c.scale(r * 1.15, -r * 1.15); kettle(c, { p: 1, lean: 0, squash: 0, lid: 0, step: 1 }, GONE); c.restore(); }      // under the valve the pale kettle is after
    if (pane.touch && !app.demo) { const p = app.devices.touch.layout.pause; if (p) { c.fillStyle = FOG; c.beginPath(); c.arc(p.x, p.y, 21, 0, 7); c.fill(); c.fillStyle = IRON; c.fillRect(p.x - 8, p.y - 9, 5.5, 18); c.fillRect(p.x + 2.5, p.y - 9, 5.5, 18); } }
    if (app.demo) { if (!app.demo.asked) breath(pane, 'Hot Lap. Press anything', w / 2, I.b - pane.size('body') * 0.9, I.w * 0.86); return; }
    // three things worth saying, each once, each only until it has been done
    since += dt; const seat = app.devices.seats[0], how = pane.touch ? 'Hold anywhere to whistle' : `Hold ${seat.prompt?.('steam')?.text ?? 'the button'} to whistle`;
    const now = world.won === false ? 'Stone cold.' : world.won ? 'Every pipe is hot!' : app.ghost && t > 0.4 && t < 6 ? (app.ghost.own ? 'The pale kettle is your best run here' : 'The pale kettle is who sent you this') : world.whistles < 2 && t < 14 ? how : k.on === 2 && world.rode < 60 ? 'That’s your own steam, from last lap' : world.opened >= 2 && world.storey === 0 && world.rode < 12 && t > 14 ? 'Too high? Whistle under it now, then run up it next lap' : null;
    if (now !== hint) { if (now || since > 1.6) { hint = now; since = 0; } }
    if (hint) breath(pane, hint, pane.place === 'far' ? w / 2 : w / 2, pane.place === 'phone-up' ? pane.h * 0.24 : I.b - pane.size('body') * 0.9, Math.min(I.w * 0.86, 760), Math.min(1, since * 5));
  },
  pause(ui, pane, app) {
    fog(pane, app, 0.8); const I = pane.inner, s = pane.size('huge'); ui.begin('pause', { first: 'resume' });
    cut(pane, 'Off the boil', I.x, I.y + s, Math.min(s, I.w * 0.16), 2);
    let top = I.y + s * 1.5; if (app.notice) { pane.text(app.notice, I.x, top + pane.size('body') * 0.4, { size: 'body', color: WARN, max: I.w * 0.9, lines: 2 }); top += pane.size('body') * 3; }
    choices(ui, pane, app, [{ id: 'resume', say: 'Back to it', do: () => app.resume() }, { id: 'again', say: 'Start again', do: () => app.again() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', { from: 'pause' }) }, { id: 'quit', say: 'Leave the palm house', do: () => app.quit() }], { x: Math.max(2, I.x - 18), y: top, w: Math.min(I.w + 18, 620), h: I.b - top });
    if (ui.back || ui.pause || ui.swiped) app.resume();
  },
  settings(ui, pane, app) {
    fog(pane, app, 0.95); const I = pane.inner, s = pane.size('big') * 1.2, back = () => app.go(app.data?.from ?? 'title'); ui.begin('settings', { first: 'volume' }); cut(pane, 'Settings', I.x, I.y + s, s, 1);
    const top = I.y + s * 1.75, word = (r) => (v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${Math.round(v * 100)}%`);
    choices(ui, pane, app, [...app.settingRows().map((r) => ({ ...r, show: word(r), do: (v) => { app.set(r.id, v); app.sound.play('nudge'); } })), { id: 'back', say: 'Back', do: back }], { x: Math.max(2, I.x - 18), y: top, w: Math.min(I.w + 18, 860), h: I.b - top - 16 });
    if (ui.back || ui.swiped === 'right') back();
  },
  controls(ui, pane, app) {
    fog(pane, app, 0.95); const I = pane.inner, s = pane.size('big') * 1.2, back = () => app.go(app.data?.from ?? 'title'), pad = app.devices.seats[0].device?.startsWith('pad'), body = pane.size('body'); ui.begin('controls', { first: 'back' }); cut(pane, app.waiting ? 'Press it now' : 'One button', I.x, I.y + s, s, 1);
    let y = I.y + s * 1.75 + body * 0.4; const say = (t) => { const r = pane.text(t, I.x, y, { color: IRON, max: Math.min(I.w, body * 32), lines: 4 }); y += r.lines.length * r.size * 1.25 + body * 0.45; };
    say(pane.touch ? 'Hold anywhere, with either thumb: up on a jet of steam. Let go: down.' : 'Hold it: up on a jet of steam. Let go: down.'); say('Steam freezes where you leave it. It holds you once, next time round.'); if (pane.place !== 'phone-side') say('Whistling, you go through ice. Silent, it hurts.'); if (pad) say('R2 half pulled lays a flatter road.');
    const rows = app.controlRows().map((r) => ({ id: r.name, say: r.say, show: () => (pane.touch ? 'The whole screen' : (pad ? r.pad : r.keys).join('  ')), do: () => !pane.touch && app.rebind(r.name) }));
    choices(ui, pane, app, [...rows, ...(pane.touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }]), { id: 'back', say: 'Back', do: back }], { x: Math.max(2, I.x - 18), y: y + 4, w: Math.min(I.w + 18, 860), h: I.b - y - 4 });
    if (!app.waiting && (ui.back || ui.swiped === 'right')) back();
  },
  over(ui, pane, app, dt) {
    shown += dt; const sure = (f) => () => { if (shown > 0.6) f(); };       // a thumb still whistling doesn't skip the result
    const d = app.data ?? {}, I = pane.inner, up = pane.h > pane.w, body = pane.size('body'), night = app.begun?.options?.cold ?? 0; fog(pane, app, d.won ? 0.8 : 0.93); if (!d.won) frost(pane, 0.55);
    const g = app.ghost, chosen = app.begun?.chosen; g?.follow(Infinity, Infinity); ui.begin('over', { first: chosen ? 'same' : 'again' });
    const s = up ? I.w * 0.27 : Math.min(pane.h * 0.24, I.w * 0.15), x = I.x + (d.won ? 0 : body * 0.6), y = I.y + s * 1.05; cut(pane, d.won ? 'Piping hot' : 'Stone cold', x, y, s, 3);
    const left = 10 - (d.opened ?? 0), said = d.won ? [`All ten valves in ${clock(d.seconds ?? 0)}, ${d.laps ?? 1} laps.`, app.beat.time ? 'Your warmest run yet.' : bestOf(app, night) ? `Your warmest run is ${clock(bestOf(app, night))}.` : ''] : [`${d.opened ?? 0} of 10 valves open, ${left} to go.`, `You lasted ${clock(d.seconds ?? 0)} and ${d.laps ?? 1} laps.`];
    if (g?.result) { const by = g.result.seconds - d.seconds; said.splice(1, 0, d.won && g.result.won ? `${Math.abs(by).toFixed(1)} seconds ${by > 0 ? 'ahead of' : 'behind'} the pale kettle.` : `The pale kettle: ${ran(g.result)}.`); }
    said.push(`Loudest: ${d.peak ?? 60} decibels, ${loudAs(d.peak ?? 60)}.`);
    let yy = y + s * 0.62; for (const t of said) if (t) { const r = pane.text(t, x, yy + body, { color: IRON, max: I.w - body, lines: 2 }); yy += r.lines.length * r.size * 1.25 + body * 0.25; }
    const send = () => app.share({ ghost: true, text: `${d.won ? 'All ten valves' : `${d.opened ?? 0} of 10 valves`} in ${clock(d.seconds ?? 0)} at ${NIGHTS[night].say}. Chase my kettle:` }).then((how) => { d.sent = how; });
    const rows = [{ id: 'again', say: chosen ? 'New run' : 'Again', big: !chosen, do: sure(() => app.again()) }, { id: 'same', say: 'Chase that run', big: !!chosen, do: sure(() => app.again(true)) }, ...(app.link() ? [{ id: 'send', say: { copied: 'Copied: paste it to them', sent: 'Sent', no: 'Send it by hand:' }[d.sent] ?? 'Send it to somebody', do: sure(send) }] : []), { id: 'quit', say: 'Leave', do: sure(() => app.quit()) }]; if (chosen) rows.unshift(...rows.splice(1, 1));
    const tall = Math.max(pane.touch ? 50 : 40, body * 2.05) + 6, from = I.b - tall * rows.length - (d.won ? 0 : body * 0.8); if (d.sent === 'no') pane.text(app.link(), I.x, I.b, { size: 'small', color: IRON, max: I.w });
    choices(ui, pane, app, rows, { x: up ? I.x + I.w * 0.2 : I.r - I.w * 0.4, w: up ? I.w * 0.8 : I.w * 0.4, y: from, h: tall * rows.length + 2, right: true });
  },
};
const loudAs = (db) => (db >= 130 ? 'like a jet engine' : db >= 116 ? 'like a brass band in a lift' : db >= 104 ? 'like a chainsaw' : db >= 90 ? 'like a kettle' : 'like somebody asleep');
