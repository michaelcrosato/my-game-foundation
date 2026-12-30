// The screens: the note's face (title), its margins (while playing), its back (pause, settings, controls) and the note printed (the end).
import { strokeSymbol } from '../../base/index.js';
import { S, PART, FITTINGS, flight, longest, straps, windAt } from './city.js';
import { rosette, braid, rule } from './graver.js';
import { postmark, arrow } from './marks.js';
import { INKS } from './plates.js';

export const RENTS = [40, 80, 120];
const show = (app) => app.bearer;
const far = (pane) => pane.place === 'far';
const rentOf = (app) => +app.settings.rent || RENTS[0];

const CAP = 0.94;
/** A button's name as this note prints it: the PlayStation shapes cut as lines, the rest in a small frame. Returns its width. */
function glyph(pane, app, action, x, y, px, P) {
  const { ctx: c } = pane, p = app.devices.seats[0].prompt(action), t = p.text, r = px * 0.72;
  c.strokeStyle = P.ink; c.lineWidth = Math.max(1.3, px * 0.09);
  if (p.kind === 'pad' && /^[✕○□△]$/.test(t)) { c.beginPath(); c.arc(x + r, y, r, 0, 7); c.stroke(); strokeSymbol(c, t, x + r, y, px * 0.95); return r * 2; }
  const w = Math.max(r * 2, pane.measure(t, px * CAP) + px * 0.7);
  c.strokeRect(x, y - r, w, r * 2); pane.text(t, x + w / 2, y, { size: px * CAP, align: 'center', base: 'middle', color: P.ink }); return w;
}
// how wide glyph() will be
const wideOf = (pane, app, action, px) => { const p = app.devices.seats[0].prompt(action); return p.kind === 'pad' && /^[✕○□△]$/.test(p.text) ? px * 1.44 : Math.max(px * 1.44, pane.measure(p.text, px * CAP) + px * 0.7); };
/** A line of prompts: [action, words], as many as fit. */
function prompts(pane, app, list, x, y, max, P, px = pane.size('small')) {
  let at = x; const gap = px * 0.45;
  for (const [names, words] of list) {
    const need = pane.measure(words, px) + [names].flat().reduce((n, a) => n + wideOf(pane, app, a, px) + gap, 0);
    if (at > x && at + need > x + max) { at = x; y += px * 2.1; }
    for (const n of [names].flat()) at += glyph(pane, app, n, at, y, px, P) + gap;
    at += pane.text(words, at, y, { size: px, base: 'middle', color: P.ink }).w + px * 1.5;
  }
  return y;
}

// ---- while playing: the margins of the note ----
export function play(ui, pane, app) {
  const w = app.match?.world, sh = show(app), L = sh.L; if (!w || !L) return;
  const P = sh.inks(w), I = pane.inner, Z = L.side, c = pane.ctx, seat = app.devices.seats[0], phone = !far(pane);
  seat.offer('back', w.back && !w.fly && !w.offer ? (app.touching ? 'Undo' : 'Take back') : null);
  seat.offer('go', w.offer ? 'Fit it' : 'Let go');
  const coins = Math.round(sh.V.coins.v), goal = w.earned >= w.goal ? `${w.goal}, paid` : `of ${w.goal}`, held = w.letters.filter((l) => l.held), next = !w.fly && !w.offer ? flight(w, w.way, Math.min(w.turns, longest(w))) : null;

  if (app.demo) { pane.text(app.game.title, far(pane) ? Z.x : 16, far(pane) ? Z.y + pane.size('big') : pane.safe.t + 40, { size: 'big', color: P.ink, max: far(pane) ? Z.w : pane.w - 90 }); if (far(pane)) pane.text('Press anything to play', Z.x, Z.b - 8, { size: 'body', color: P.red, max: Z.w }); }
  const stamps = (x, y, r, wide) => { // one place for each strap on its satchel
    for (let i = 0; i < straps(w); i++) { const l = held[i], X = x + r + i * wide; if (l) { postmark(c, l.seal, X, y, r / 0.36 * 0.8, P.red, P.paper, true); pane.text(l.worth, X + r * 1.25, y, { size: r * 0.95, base: 'middle', color: P.red, max: wide - r * 2.3, min: 0.5 }); } else { c.strokeStyle = P.ink; c.lineWidth = 1.4; c.setLineDash([4, 4]); c.beginPath(); c.arc(X, y, r * 0.8, 0, 7); c.stroke(); c.setLineDash([]); } }
  };
  const [head, tail] = w.offer ? [`${P.name} is over`, 'The keeper fits one thing for you'] : w.fly ? (w.fly.home ? ['It came down', `${w.fly.homes} beat${w.fly.homes === 1 ? '' : 's'} to carry it home`] : [turnsOf(w.fly.turns), 'and everything moves']) : [turnsOf(next.turns), outcome(w, next)];
  const warn = next && !next.ok, tip = !w.offer && w.act === 0 && w.flown < 4 && !app.demo ? TIPS[Math.min(TIPS.length - 1, w.flown)] : w.act === 1 && w.beat < 8 && !w.offer ? 'A kestrel. It only drifts, wherever the wind goes. Don\'t meet it.' : w.act === 2 && w.beat < 8 && !w.offer ? 'Double arrows are gusts: two squares a beat.' : null;

  if (L.place === 'far') {
    if (!app.demo) pane.text(P.name, Z.x, Z.y + pane.size('body'), { size: 'body', color: P.ink, max: Z.w * 0.8 });
    const y1 = Z.y + (Z.b - Z.y) * 0.19, big = pane.size('huge');
    const n = app.demo ? { w: 0 } : pane.text(coins, Z.x - big * 0.04, y1 + big * 0.42, { size: big, color: P.ink });
    if (!app.demo) { pane.text(goal, Z.x + n.w + big * 0.22, y1 + big * 0.42, { size: 'body', color: P.ink, max: Z.w * 0.4 }); pane.text('coins', Z.x + n.w + big * 0.22, y1 + big * 0.42 - pane.size('body') * 1.2, { size: 'body', color: P.ink, max: Z.w * 0.4 }); }
    const r = (Z.b - Z.y) * 0.21, py = Z.y + (Z.b - Z.y) * 0.495; sh.portrait(c, Z.x + r * 0.92, py, r, P);
    const sr = r * 0.2, sx = Z.x + r * 2.15; for (let i = 0; i < straps(w); i++) { c.save(); c.translate(sx, py - r * 0.62 + i * r * 0.62); const l = held[i]; if (l) { postmark(c, l.seal, sr, 0, sr / 0.36 * 0.92, P.red, P.paper, true); pane.text(l.worth, sr * 2.55, 0, { size: 'big', base: 'middle', color: P.red, max: Z.x + Z.w - sx - sr * 2.55, min: 0.5 }); } else { c.strokeStyle = P.ink; c.lineWidth = 1.5; c.setLineDash([5, 5]); c.beginPath(); c.arc(sr, 0, sr * 0.9, 0, 7); c.stroke(); c.setLineDash([]); } c.restore(); }
    const y2 = Z.y + (Z.b - Z.y) * 0.762; pane.text(head, Z.x, y2, { size: 'big', color: warn ? P.violet : P.red, max: Z.w });
    pane.text(tail, Z.x, y2 + pane.size('body') * 1.45, { size: 'body', color: warn ? P.violet : P.ink, max: Z.w });
    if (tip) pane.text(tip, Z.x, Z.y + (Z.b - Z.y) * 0.866 - pane.size('body') * 0.35, { size: 'small', color: P.ink, max: Z.w, lines: 2, min: 0.95 });
    if (!app.demo) prompts(pane, app, w.offer ? [['turn', 'Choose'], ['go', 'Fit it']] : [...(seat.prompt('go').kind === 'keys' ? [['spot', 'Aim']] : [['turn', 'Aim']]), [['less', 'more'], 'Wind'], ['go', 'Let go'], ...(w.back && !w.fly ? [['back', 'Take back']] : [])], Z.x, Z.b - pane.size('small') * 2.75, Z.w, P);
  } else if (L.place === 'phone-up') {
    if (!app.demo) { const top = pane.safe.t + 44, n = pane.text(coins, 16, top, { size: 40, color: P.ink }); pane.text(goal, 16 + n.w + 10, top, { size: 16, color: P.ink }); pane.text(P.name, 16 + n.w + 10, top - 19, { size: 14, color: P.ink, max: pane.w - 90 - n.w }); }
    stamps(Z.x + 2, Z.y + 26, 19, 84);
    pane.text(head, Z.x, Z.y + 80, { size: 22, color: warn ? P.violet : P.red, max: Z.w }); pane.text(tail, Z.x, Z.y + 104, { size: 16, color: warn ? P.violet : P.ink, max: Z.w, lines: 2 });
    if (tip) pane.text(tip, Z.x, Z.y + 146, { size: 14, color: P.ink, max: Z.w - 92, lines: 4, min: 0.9 });
    const r = Math.min(54, (Z.b - Z.y - 200) / 2); if (r > 34 && !tip) sh.gauge(c, Z.x + r + 2, Z.b - r - 22, r, P, w.fly ? w.fly.turns - w.fly.i : w.turns, longest(w));
  } else {
    if (!app.demo) { const n = pane.text(coins, Z.x, Z.y + 38, { size: 38, color: P.ink }); pane.text(goal, Z.x + n.w + 10, Z.y + 38, { size: 16, color: P.ink }); pane.text(P.name, Z.x + n.w + 10, Z.y + 19, { size: 14, color: P.ink, max: Z.w - n.w - 70 }); }
    stamps(Z.x + 2, Z.y + 74, 18, 82);
    pane.text(head, Z.x, Z.y + 130, { size: 22, color: warn ? P.violet : P.red, max: Z.w }); pane.text(tail, Z.x, Z.y + 154, { size: 16, color: warn ? P.violet : P.ink, max: Z.w, lines: 2 });
    if (tip) pane.text(tip, Z.x, Z.y + 200, { size: 14, color: P.ink, max: Z.w - 150, lines: 5, min: 0.9 });
    const r = 48; if (!tip) sh.gauge(c, Z.x + r + 2, Z.b - r - 16, r, P, w.fly ? w.fly.turns - w.fly.i : w.turns, longest(w));
  }
  if (w.offer) coupons(pane, app, w, P, L);
  if (app.touching && !app.demo) touch(pane, app, P);
}
const TIPS = ['Fetch a letter, then land on the roof with its twin mark.', 'One turn is one beat. In each beat the wind pushes once.', 'Round the edge: the winds to come, beat by beat.', 'In the satchel a letter loses a coin a beat.'];
const turnsOf = (n) => `${n} turn${n === 1 ? '' : 's'}`;
/** What the chosen flight does, in one line. */
function outcome(w, f) {
  if (!f.ok) return { street: 'Down in the street: 6 beats lost', dome: 'Into a dome: 6 beats lost', edge: 'Off the note: 6 beats lost', kestrel: 'Meets the kestrel: 6 beats lost' }[f.why].replace('6 beats', w.fittings.includes('collar') ? '1 beat' : '6 beats');
  const paid = w.letters.find((l) => l.held && l.to.x === f.x && l.to.y === f.y), got = w.letters.find((l) => !l.held && l.from.x === f.x && l.from.y === f.y);
  const wax = w.fittings.includes('wax'); let lose = 0; for (let i = 0; i < f.beats; i++) { const v = windAt(w, w.beat + i); if (!wax || v[0] || v[1]) lose++; }
  if (paid) return `Delivers for ${Math.max(4, paid.worth - lose)} coins`;
  if (got) return w.letters.filter((l) => l.held).length < straps(w) ? `Fetches a letter worth ${got.worth}` : 'A letter, but no strap free';
  return f.x === w.home.x && f.y === w.home.y ? 'Home, on the loft' : 'Lands on a roof';
}
/** The keeper's two offers, as coupons to tear off. */
function coupons(pane, app, w, P, L) {
  const c = pane.ctx, B = L.cell * S, x = L.bx + B * 0.06, wide = B * 0.88, tall = B * 0.34;
  pane.text(w.act === 0 ? 'Before dusk' : 'Before the storm', L.bx + B / 2, L.by + B * 0.115, { size: far(pane) ? 'big' : 22, align: 'center', color: P.ink, max: wide });
  w.offer.forEach((id, i) => {
    const y = L.by + B * (0.18 + i * 0.4), on = w.lean === i, q = FITTINGS[id];
    c.fillStyle = P.paper; c.fillRect(x, y, wide, tall); c.fillStyle = on ? P.red : P.ink;
    const n = 26; for (let k = 0; k < n; k++) for (const yy of [y, y + tall]) { c.beginPath(); c.arc(x + (k + 0.5) * wide / n, yy, wide / n * 0.22, 0, 7); c.fill(); }
    c.strokeStyle = on ? P.red : P.ink; c.lineWidth = on ? Math.max(3, L.cell * 0.08) : 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + tall); c.moveTo(x + wide, y); c.lineTo(x + wide, y + tall); c.stroke();
    fitting(c, id, x + tall * 0.42, y + tall / 2, tall * 0.29, on ? P.red : P.ink, P.paper);
    const tx = x + tall * 0.86, tw = wide - tall * 0.86 - tall * 0.12;
    pane.text(q.name, tx, y + tall * 0.36, { size: far(pane) ? 'body' : 16, color: on ? P.red : P.ink, max: tw });
    pane.text(q.what, tx, y + tall * 0.58, { size: far(pane) ? 'small' : 14, color: P.ink, max: tw, lines: 3, min: 0.86 });
  });
}
function fitting(c, id, x, y, r, ink, paper) {
  c.save(); c.translate(x, y); c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = r * 0.12; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  if (id === 'spring') { for (let i = 0; i <= 150; i++) { const a = i / 150 * 6.283 * 3.6, q = r * (0.12 + 0.88 * i / 150); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); }
  else if (id === 'strap') { for (const d of [-0.62, 0, 0.62]) c.rect(-r, d * r - r * 0.22, r * 2, r * 0.44); c.stroke(); c.beginPath(); c.moveTo(0, -r * 1.05); c.lineTo(0, r * 1.05); c.stroke(); }
  else if (id === 'hook') { c.moveTo(0, -r); c.lineTo(0, r * 0.25); c.arc(-r * 0.4, r * 0.25, r * 0.4, 0, Math.PI * 1.05); c.lineTo(-r * 0.62, r * 0.05); c.stroke(); c.beginPath(); c.arc(0, -r * 0.95, r * 0.18, 0, 7); c.stroke(); }
  else if (id === 'wax') { for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, q = r * (0.86 + 0.09 * Math.sin(a * 7)); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.5, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.16, 0, 7); c.fill(); }
  else if (id === 'collar') { c.ellipse(0, -r * 0.35, r * 0.9, r * 0.42, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(0, r * 0.5, r * 0.4, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-r * 0.18, r * 0.5); c.lineTo(r * 0.18, r * 0.5); c.stroke(); }
  else { const n = 5; for (let i = 0; i < n; i++) for (const [px, py] of [[-0.8 + i * 0.4, -0.95], [-0.8 + i * 0.4, 0.95], [-0.95, -0.8 + i * 0.4], [0.95, -0.8 + i * 0.4]]) { c.moveTo(px * r + r * 0.1, py * r); c.arc(px * r, py * r, r * 0.07, 0, 7); } c.fill(); c.beginPath(); c.rect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); c.stroke(); c.beginPath(); c.moveTo(-r * 0.38, 0); c.lineTo(r * 0.38, 0); c.moveTo(0, -r * 0.38); c.lineTo(0, r * 0.38); c.stroke(); }
  c.restore();
}
/** What a thumb can press: letterpress stamps with a cut edge. */
function touch(pane, app, P) {
  const c = pane.ctx, T = app.devices.touch.layout;
  for (const b of T.buttons) {
    if (b.lost) continue; const big = b.name === 'go', r = b.r * (b.held ? 0.94 : 1);
    c.fillStyle = big ? P.red : P.paper; c.strokeStyle = big ? P.red : P.ink; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.2832, q = r * (i % 2 ? 1 : 0.94); c[i ? 'lineTo' : 'moveTo'](b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); } c.closePath(); c.fill(); if (!big) c.stroke();
    c.strokeStyle = big ? P.paper : P.ink; c.lineWidth = 1; c.beginPath(); c.arc(b.x, b.y, r * 0.84, 0, 7); c.stroke();
    if (b.name === 'back') { c.strokeStyle = P.ink; c.fillStyle = P.ink; c.lineWidth = r * 0.11; c.lineCap = 'butt'; c.beginPath(); c.arc(b.x, b.y + r * 0.06, r * 0.36, -2.3, 2.2); c.stroke(); const ax = b.x + Math.cos(-2.3) * r * 0.36, ay = b.y + r * 0.06 + Math.sin(-2.3) * r * 0.36; c.beginPath(); c.moveTo(ax - r * 0.24, ay + r * 0.20); c.lineTo(ax - r * 0.10, ay - r * 0.24); c.lineTo(ax + r * 0.24, ay + r * 0.10); c.closePath(); c.fill(); continue; }
    const words = b.say.split(' '), size = big ? 15 : 14; words.forEach((t, i) => pane.text(t, b.x, b.y + (i - (words.length - 1) / 2) * size * 1.1, { size, align: 'center', base: 'middle', color: big ? P.paper : P.ink, max: r * 1.75, min: 0.8 }));
  }
  pauseMark(c, T.pause, P);
}
function pauseMark(c, p, P) { c.strokeStyle = P.ink; c.fillStyle = P.paper; c.lineWidth = 1.4; c.beginPath(); c.arc(p.x, p.y, 17, 0, 7); c.fill(); c.stroke(); c.fillStyle = P.ink; c.fillRect(p.x - 6, p.y - 7, 4, 14); c.fillRect(p.x + 2, p.y - 7, 4, 14); }

// ---- the face of the note ----
function border(pane, P) { // the printed edge: a braid between two rules
  const c = pane.ctx, phone = !far(pane), e = phone ? 7 : pane.h * 0.028, t = phone ? 9 : pane.h * 0.03, s = pane.safe, x = e + (pane.place === 'phone-side' ? s.l * 0.6 : 0), y = e + (pane.place === 'phone-up' ? s.t * 0.75 : 0), r = pane.w - e - (pane.place === 'phone-side' ? s.r * 0.6 : 0), b = pane.h - e - s.b * 0.55;
  c.strokeStyle = P.ink; c.lineWidth = phone ? 1.2 : pane.h / 480; c.strokeRect(x, y, r - x, b - y); c.strokeRect(x + t, y + t, r - x - t * 2, b - y - t * 2);
  const k = { waves: Math.round((r - x) / t / 2.6), strands: 5, width: phone ? 0.6 : pane.h / 1100 }, v = { ...k, waves: Math.round((b - y) / t / 2.6) }, m = t / 2;
  braid(c, x + t, y + m, r - t, y + m, t * 0.86, k); braid(c, x + t, b - m, r - t, b - m, t * 0.86, k); braid(c, x + m, y + t, x + m, b - t, t * 0.86, v); braid(c, r - m, y + t, r - m, b - t, t * 0.86, v);
  return { x: x + t, y: y + t, r: r - t, b: b - t };
}
/** A choice as the note's own print: words over a rule; the chosen one is overprinted red with a cut mark before it. */
function choice(pane, P, it, words, x, y, w, h, size, { align = 'left' } = {}) {
  const c = pane.ctx, ink = it.focus ? P.red : P.ink, mid = y + h / 2 + (it.press ? 1.5 : 0), px = typeof size === 'number' ? size : pane.size(size), d = px * 1.05;
  c.fillStyle = ink;
  if (it.focus) { c.beginPath(); c.moveTo(x, mid - px * 0.42); c.lineTo(x + px * 0.72, mid); c.lineTo(x, mid + px * 0.42); c.lineTo(x + px * 0.2, mid); c.closePath(); c.fill(); }
  c.fillRect(x, y + h - 2, w, it.focus ? 2.5 : 1);
  return pane.text(words, align === 'right' ? x + w : x + d, mid, { size: px, base: 'middle', color: ink, max: w - d, align });
}
const serial = (app) => `No. ${String(app.begun?.seed ?? 0).replace(/\D/g, '').slice(-7).padStart(7, '0')}`;

export function title(ui, pane, app) {
  const sh = show(app), P = sh.inks(null), c = pane.ctx, E = border(pane, P), rent = rentOf(app), best = app.store.load('best', 1) ?? 0;
  const K = app.kept;                                       // nothing moves in this game until you let go, so it needn't open paused
  ui.begin('title', { first: K ? 'goon' : 'play' });
  const pick = (it, name) => { if (!it.pick) return; if (name === 'goon') app.goOn({ paused: false }); else if (name === 'play') app.play({ options: { rent } }); else app.go(name, { from: 'title' }); };
  const about = K ? `${INKS[K.act].name}, and ${K.coins} coins earned.${pane.place === 'far' ? ' The bird waits on its roof until you let go.' : ''}` : 'A clockwork bird, a windy city and a storm on its way. Nothing moves until you let go.', first = K ? ['goon', 'Go on'] : ['play', 'Play'];
  if (pane.place === 'far') {
    const h = E.b - E.y, w = E.r - E.x, r = h * 0.40, px = E.x + h * 0.40, py = E.y + h * 0.47;
    c.strokeStyle = P.iris[1]; rosette(c, px, py, r * 1.17, { petals: 24, turns: 10, inner: 0.72, depth: 0.95, width: pane.h / 900 });
    sh.portrait(c, px, py, r, P);
    const tx = px + r * 1.32, tw = E.r - tx - h * 0.05, ts = Math.min(h * 0.145, tw / 5.9);
    pane.text('Pay the', tx, E.y + h * 0.23, { size: ts, color: P.ink, max: tw }); pane.text('Bearer', tx, E.y + h * 0.23 + ts * 1.16, { size: ts * 1.12, color: P.ink, max: tw });
    pane.text(about, tx, E.y + h * 0.23 + ts * 1.16 + pane.size('body') * 2.7, { size: 'body', color: P.ink, max: tw, lines: 3 });
    const rh = Math.max(44, h * 0.082), y0 = E.b - h * 0.055 - rh * 3.3, half = tw * 0.5 - 14;
    pick(choiceItem(...first, tx, y0 - (K ? rh : 0), tw, rh * 1.25, 'big'), first[0]); if (K) pick(choiceItem('play', 'A new city', tx, y0 + rh * 0.3, tw, rh, 'body'), 'play');
    const it = ui.item('rent', tx, y0 + rh * 1.3, tw, rh, { value: rent, options: RENTS }); choice(pane, P, it, 'The loft owes', tx, y0 + rh * 1.3, tw * 0.62, rh, 'body'); pane.text(`${it.focus ? '‹ ' : ''}${rent} coins${it.focus ? ' ›' : ''}`, tx + tw, y0 + rh * 1.3 + rh / 2, { base: 'middle', align: 'right', color: it.focus ? P.red : P.ink, max: tw * 0.42 }); c.fillStyle = it.focus ? P.red : P.ink; c.fillRect(tx, y0 + rh * 2.3 - 2, tw, it.focus ? 2.5 : 1); if (it.changed) app.set('rent', it.value);
    pick(choiceItem('settings', 'Settings', tx, y0 + rh * 2.35, half, rh, 'body'), 'settings'); pick(choiceItem('controls', 'Controls', tx + tw - half, y0 + rh * 2.35, half, rh, 'body'), 'controls');
    pane.text(app.wantsKey ? 'Press a key or click once for sound' : best ? `The best note so far: ${best} coins` : 'Issued by the depot loft', E.x + h * 0.05, E.b - h * 0.04, { size: 'small', color: P.red, max: h * 0.8 });
  } else if (pane.place === 'phone-up') {
    const w = E.r - E.x, h = E.b - E.y, x = E.x + 16, tw = w - 32, r = Math.min(w * 0.40, h * 0.205), px = pane.w / 2 - r * 0.02, py = E.y + r * 1.16 + 8;
    c.strokeStyle = P.iris[1]; rosette(c, px, py, r * 1.14, { petals: 22, turns: 8, inner: 0.74, depth: 0.95, width: 0.6 }); sh.portrait(c, px, py, r, P);
    const ty = py + r * 1.2 + 44, ts = Math.min(46, tw / 5.6); pane.text('Pay the', x, ty, { size: ts, color: P.ink, max: tw }); pane.text('Bearer', x, ty + ts * 1.12, { size: ts * 1.1, color: P.ink, max: tw });
    pane.text(about, x, ty + ts * 1.12 + 32, { size: 15, color: P.ink, max: tw, lines: 4 });
    const y0 = E.b - 14 - 208; pick(choiceItem(...first, x, y0 - (K ? 48 : 0), tw, 60, 28), first[0]); if (K) pick(choiceItem('play', 'A new city', x, y0 + 14, tw, 46, 17), 'play');
    rentRow(x, y0 + 62, tw, 50); pick(choiceItem('settings', 'Settings', x, y0 + 114, tw, 46, 17), 'settings'); pick(choiceItem('controls', 'Controls', x, y0 + 162, tw, 46, 17), 'controls');
  } else {
    const w = E.r - E.x, h = E.b - E.y, r = h * 0.42, px = E.x + r * 1.05, py = E.y + h * 0.5; c.strokeStyle = P.iris[1]; rosette(c, px, py, r * 1.14, { petals: 22, turns: 8, inner: 0.74, depth: 0.95, width: 0.6 }); sh.portrait(c, px, py, r, P);
    const x = px + r * 1.28, tw = E.r - x - 14, ts = Math.min(38, tw / 6.2); pane.text('Pay the', x, E.y + 44, { size: ts, color: P.ink, max: tw }); pane.text('Bearer', x, E.y + 44 + ts * 1.1, { size: ts * 1.1, color: P.ink, max: tw });
    pane.text(K ? about : 'Nothing moves until you let go.', x, E.y + 44 + ts * 1.1 + 26, { size: 14, color: P.ink, max: tw });
    const y0 = E.b - 8 - 158, half = tw / 2 - 8; pick(choiceItem(...first, x, y0 - (K ? 48 : 0), tw, K ? 52 : 56, 26), first[0]); if (K) pick(choiceItem('play', 'A new city', x, y0 + 8, tw, 46, 16), 'play'); rentRow(x, y0 + 58, tw, 48); pick(choiceItem('settings', 'Settings', x, y0 + 110, half, 46, 16), 'settings'); pick(choiceItem('controls', 'Controls', x + tw - half, y0 + 110, half, 46, 16), 'controls');
  }
  function choiceItem(id, words, x, y, w, h, size) { const it = ui.item(id, x, y, w, h); choice(pane, P, it, words, x, y, w, h, size); return it; }
  function rentRow(x, y, w, h) { const it = ui.item('rent', x, y, w, h, { value: rent, options: RENTS }); choice(pane, P, it, 'The loft owes', x, y, w * 0.6, h, 16); pane.text(`${rent} coins`, x + w, y + h / 2, { size: 16, base: 'middle', align: 'right', color: it.focus ? P.red : P.ink, max: w * 0.38 }); c.fillStyle = it.focus ? P.red : P.ink; c.fillRect(x, y + h - 2, w, it.focus ? 2.5 : 1); if (it.changed) app.set('rent', it.value); }
}

// ---- the back of the note ----
function back(pane, app, head) {
  const sh = show(app), P = sh.inks(), c = pane.ctx;
  c.fillStyle = P.paper; c.fillRect(0, 0, pane.w, pane.h);
  const m = Math.min(pane.w, pane.h), phone = !far(pane); c.globalAlpha = P.plate ? 0.5 : 0.6; c.strokeStyle = P.iris[0]; rosette(c, pane.w * (pane.place === 'phone-up' ? 0.5 : 0.82), pane.h * 0.5, m * 0.62, { petals: 18, turns: 16, inner: 0.16, rings: 4, depth: 1.05, width: phone ? 0.6 : m / 1000 }); c.globalAlpha = 1;
  const E = border(pane, P), x = E.x + (phone ? 14 : pane.h * 0.05), big = phone ? 24 : pane.size('big'), y = E.y + (phone ? 12 : pane.h * 0.03) + big;
  pane.text(head, x, y, { size: big, color: P.ink, max: E.r - x - (phone ? 14 : 40) });
  return { P, x, w: Math.min(E.r - x - (phone ? 14 : pane.h * 0.05), pane.place === 'far' ? pane.h * 1.05 : 9999), top: y + big * (pane.place === 'phone-side' ? 0.45 : 0.7), b: E.b - (phone ? 8 : pane.h * 0.03) };
}
/** Rows of print down the back. The list moves so that the chosen one is always there. */
function list(ui, pane, B, rows) {
  const phone = !far(pane), tall = phone ? 46 : Math.max(40, pane.h * 0.068), room = Math.max(1, Math.floor((B.b - B.top) / tall)), on = Math.max(0, rows.findIndex((r) => r.id === ui.focus)), from = Math.max(0, Math.min(rows.length - room, on - Math.floor(room / 2)));
  rows.forEach((r, i) => {
    const y = B.top + (i - from) * tall, seen = i >= from && i < from + room;
    if (!seen && i !== from - 1 && i !== from + room) return;
    const it = ui.item(r.id, B.x, seen ? y : i < from ? -tall - 5 : pane.h + 5, B.w, tall - 2, r);
    if (seen) { const v = r.show?.(it.value ?? r.value), size = phone ? 16 : 'body'; choice(pane, B.P, it, r.say, B.x, y, v ? B.w * (phone ? 0.56 : 0.6) : B.w, tall - 2, size); if (v) { pane.text(v, B.x + B.w, y + tall / 2 - 1, { size: phone ? 15 : size, base: 'middle', align: 'right', color: it.focus ? B.P.red : B.P.ink, max: B.w * (phone ? 0.42 : 0.38), min: 0.6 }); pane.ctx.fillStyle = it.focus ? B.P.red : B.P.ink; pane.ctx.fillRect(B.x, y + tall - 4, B.w, it.focus ? 2.5 : 1); } }
    if (it.pick || it.changed) r.do?.(it.value);
  });
  if (rows.length > room) { const c = pane.ctx, h = room * tall, X = B.x - (phone ? 8 : 16); c.fillStyle = B.P.ink; c.fillRect(X, B.top, 1, h); c.fillRect(X - 1.5, B.top + h * from / rows.length, 4, h * room / rows.length); }
}
export function pause(ui, pane, app) {
  const B = back(pane, app, 'Set down a while'), w = app.match?.world;
  ui.begin('pause', { first: 'resume' });
  if (app.notice) { pane.text(app.notice, B.x, B.top + 8, { size: 'small', color: B.P.red, max: B.w, lines: 3 }); B.top += pane.size('small') * 4; }
  const from = { from: 'pause' };
  list(ui, pane, B, [{ id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'same', say: 'This city from the start', do: () => app.play({ seed: app.begun.seed, options: app.begun.options }) }, { id: 'again', say: 'A new city', do: () => app.again() }, { id: 'settings', say: 'Settings', do: () => app.go('settings', from) }, { id: 'controls', say: 'Controls', do: () => app.go('controls', from) }, { id: 'quit', say: 'Leave the note', do: () => app.quit() }]);
  if (w && pane.place === 'far') pane.text(serial(app), pane.w * 0.82, pane.h * 0.5, { size: 'body', color: B.P.red, align: 'center', base: 'middle', max: pane.w * 0.3 });
  if (ui.back || ui.pause || ui.swiped) app.resume();
}
const word = (r, v) => (r.options ? r.options.find((o) => (o?.value ?? o) === v)?.say ?? String(v) : `${Math.round(v * 100)} %`);
// the rent is on the title; there is no music and nothing flashes
const NOT_HERE = new Set(['rent', 'music', 'flashes', 'assists']);
export function settings(ui, pane, app) {
  const B = back(pane, app, 'Settings'), out = () => app.go(app.data?.from ?? 'title');
  ui.begin('settings');
  list(ui, pane, B, [...app.settingRows().filter((r) => !NOT_HERE.has(r.id) && !(pane.touch && (r.id === 'symbols' || r.id === 'rumble'))).map((r) => ({ ...r, show: (v) => word(r, v), do: (v) => app.set(r.id, v) })), { id: 'back', say: 'Back', do: out }]);
  if (ui.back || ui.swiped === 'right') out();
}
export function controls(ui, pane, app) {
  const B = back(pane, app, app.waiting ? 'Press the new one' : 'Controls'), pad = app.devices.seats[0].prompt('go').kind === 'pad', out = () => app.go(app.data?.from ?? 'title');
  ui.begin('controls');
  const rows = pane.touch ? [['a', 'Touch', 'a roof'], ['b', 'Slide', 'to change'], ['c', 'Let go', 'to fly'], ['d', 'Undo', 'one flight']].map(([id, say, v]) => ({ id, say, show: () => v }))
    : app.controlRows().filter((r) => !(pad && r.name === 'spot')).map((r) => ({ id: r.name, say: r.say, show: () => (pad ? r.pad : r.keys).join('  '), do: () => r.canChange && app.rebind(r.name) }));
  list(ui, pane, B, [...rows, ...(pane.touch ? [] : [{ id: 'reset', say: 'Put them all back', do: () => app.resetButtons() }]), { id: 'back', say: 'Back', do: out }]);
  if (!app.waiting && (ui.back || ui.swiped === 'right')) out();
}

// ---- the note, printed ----
export function over(ui, pane, app) {
  const sh = show(app), P = sh.inks(), c = pane.ctx, d = app.data ?? {}, won = !!d.won, E = border(pane, P), h = E.b - E.y, w = E.r - E.x, place = pane.place, goal = d.goal ?? 40, best = app.store.load('best', 1) ?? 0;
  if ((d.score ?? 0) > best && !app.noui) app.store.save('best', 1, d.score);
  const up = place === 'phone-up', side = place === 'phone-side', r = up ? Math.min(w * 0.3, h * 0.15) : h * (side ? 0.36 : 0.36), px = up ? E.x + r + 14 : E.r - r * 1.06, py = up ? E.y + r * 1.1 + 8 : E.y + h * (side ? 0.44 : 0.46);
  c.strokeStyle = P.iris[1]; rosette(c, px, py, r * 1.14, { petals: 24, turns: 10, inner: 0.72, depth: 0.95, width: up || side ? 0.6 : pane.h / 900 }); sh.portrait(c, px, py, r, P);
  const x = E.x + (place === 'far' ? h * 0.06 : 16), tw = up ? w - 32 : px - r * 1.3 - x, num = up ? 72 : side ? 74 : h * 0.27, ny = up ? py + r * 1.1 + num * 0.95 : E.y + num * (side ? 0.98 : 1.12);
  const wideNum = Math.min(tw, pane.measure(String(d.score ?? 0), num));
  c.save(); c.beginPath(); c.rect(E.x, E.y, w, h); c.clip(); c.globalAlpha = 0.9; c.strokeStyle = P.iris[0]; rosette(c, x + wideNum / 2, ny - num * 0.36, Math.max(num * 0.9, wideNum * 0.62), { petals: 16, turns: 10, inner: 0.3, rings: 2, depth: 1, width: up || side ? 0.6 : pane.h / 1000 }); c.restore();
  pane.text(d.score ?? 0, x, ny, { size: num, color: P.ink, max: tw });
  const say = won ? `coins. ${goal} were owed: paid.` : `coins. ${goal} were owed.`, more = `${d.delivered ?? 0} letters on ${d.flown ?? 0} flights. ${(d.score ?? 0) > best || best === d.score ? 'Your best note.' : `Your best note: ${best}.`}`;
  const body = up || side ? 15 : 'body', bp = up || side ? 15 : pane.size('body'), sy = ny + bp * (up || side ? 2 : 2.8); pane.text(say, x, sy, { size: up ? 14.5 : body, min: 0.86, color: won ? P.ink : P.violet, max: tw }); pane.text(more, x, sy + bp * 1.5, { size: body, color: P.ink, max: tw, lines: 2 });
  pane.text(serial(app), up ? E.r - 14 : x, up ? E.y + 28 : side ? sy + bp * 4.1 : sy + bp * 4.4, { size: up || side ? 14 : 'small', align: up ? 'right' : 'left', color: P.red, max: tw * 0.6 });
  if (!won) { // a note that isn't money says so, the way real ones do
    c.save(); c.translate(px, py); c.rotate(-0.42); c.globalAlpha = 0.94; pane.text('SPECIMEN', 0, 0, { size: r * 0.42, align: 'center', base: 'middle', color: P.red, edge: { color: P.paper, width: r * 0.07 } }); c.restore();
  }
  ui.begin('over', { first: won && goal < 120 ? 'raise' : 'again' });
  const after = RENTS.find((q) => q > goal), rows = [...(won && after ? [['raise', `Next, ${after} coins`, () => { app.set('rent', after); app.play({ options: { rent: after } }); }]] : []), ['again', 'A new city', () => app.again()], ['same', 'This city again', () => app.play({ seed: app.begun?.seed, options: app.begun?.options })], ['quit', 'Leave it', () => app.quit()]];
  const rh = up ? 50 : side ? 48 : Math.max(44, h * 0.085), two = !up, cw = two ? (tw - 20) / 2 : tw, lines = two ? Math.ceil(rows.length / 2) : rows.length, y0 = E.b - (up || side ? 8 : h * 0.05) - lines * rh;
  rows.forEach(([id, words, go], i) => { const X = x + (two ? (i % 2) * (cw + 20) : 0), Y = y0 + (two ? Math.floor(i / 2) : i) * rh, it = ui.item(id, X, Y, cw, rh - 3); choice(pane, P, it, words, X, Y, cw, rh - 3, up || side ? 16 : 'body'); if (it.pick) go(); });
}
export function loading(ui, pane, app) {
  const c = pane.ctx, x = pane.inner.x, y = pane.h * 0.55, w = pane.inner.w; c.fillStyle = '#dfe3cf'; c.fillRect(0, 0, pane.w, pane.h); c.strokeStyle = '#1d3b3a';
  if (pane.font) pane.text(app.loading.say, x, y - 24, { color: '#1d3b3a', max: w }); braid(c, x, y, x + Math.max(8, w * app.loading.part), y, 20, { waves: 1 + 18 * app.loading.part, strands: 6, width: 1 });
}
export const screens = { play, title, pause, settings, controls, over, loading };
