// Every screen is marker on the pay booth's window. In play the same hand writes on the same glass.
import { nameOf, strokeSymbol } from '../../base/index.js';
import { DANCERS, INK } from './bay.js';
import { NAMES } from './rules.js';
import { write, stroke, scribble, arrow, glass, holes, squeegee, soon, WHITE, DARK, LOUD } from './pen.js';

const nth = (n) => ['', '1st', '2nd', '3rd', '4th', '5th', '6th'][n], clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
export const tally = { races: 0, row: 0, best: 0, first: 0, folds: 0, squeezes: 0, parks: {} };
const number = (app) => String(app.match?.seed ?? '');
export const fresh = () => String(1000 + Math.floor(Math.random() * 9000));   // the page may roll dice; the rules never do
const race = (app, seed = fresh()) => { hud.wipe = 0; app.sound.play('wipe'); app.play({ seed, options: { level: tally.row } }); };

export const hud = {
  t: 0, wipe: 9, pops: [], places: [], left: 0, went: 9, run: 0, broke: 9, marks: 0, focus: null, since: 0, shown: 0,
  reset() { Object.assign(this, { t: 0, pops: [], places: [], left: 0, went: 9, run: 0, broke: 9, crossed: 0, over: null }); },
  settle() { this.wipe = 9; this.pops.length = 0; this.went = 9; this.broke = 9; this.shown = 9; for (const p of this.places) p.t = -9; this.quiet = true; },
  count(n) { this.left = n; if (!n) this.went = 0; },
  pop(say, o = {}) { this.pops.push({ say, t: 0, long: 0.75, side: (this.swap = !this.swap) ? 1 : -1, ...o }); if (this.pops.length > 3) this.pops.shift(); },
  spit(e) { this.run = e.run; this.marked = 0; if (e.run > 4 && e.run % 5 === 0) this.pop(`${e.run} in a row!`, { big: 1, long: 1.1 }); else this.pop(e.clean ? 'Sakto!' : e.good > 0.62 ? 'Ayos!' : e.early ? 'Too soon' : 'Too late', { color: e.clean ? LOUD : WHITE, small: e.good <= 0.62 }); },
  bonk() { if (this.run > 1) { this.broke = 0; this.lost = this.run; } this.run = 0; this.pop('Aray!', { big: 1, long: 0.95 }); },
  nip(e, mine) { if (mine) { this.run = e.run; this.pop(`${NAMES[e.j]} squeezed!`, { big: 1, long: 1.2, color: LOUD }); } else { if (this.run > 1) { this.broke = 0; this.lost = this.run; } this.run = 0; this.pop(`${NAMES[e.i]} got you`, { big: 1, long: 1.2 }); } },
  burst(e) { this.pop(e.i === 0 ? 'Blocked!' : `${NAMES[e.i]} blocked!`, { long: 1 }); },
  home(e) { this.pop(e.place === 1 ? 'First!' : nth(e.place), { big: 2, long: 2.4, mid: 1 }); },
};

/** Keeps the tally between plays: the run of wins is the ladder, and the others climb it with you. */
export function keep(app, r) {
  if (!r || r.kept) return; r.kept = true; const n = number(app), was = tally.parks[n];
  tally.races++; tally.squeezes += r.hits; r.before = tally.row; if (r.place === 1) { tally.row++; tally.first++; r.record = tally.row > tally.best; tally.best = Math.max(tally.best, tally.row); } else tally.row = 0;
  if (r.folds === 0) tally.folds++; r.old = was ?? null; if (!was || r.time < was) { tally.parks[n] = Math.round(r.time * 10) / 10; r.fastest = !!was; } const k = Object.keys(tally.parks); if (k.length > 60) delete tally.parks[k[0]];
  app.store.save('tally', 1, tally);
}

/** A row of words to choose from, each scribbled in when the focus is on it. */
function choices(ui, pane, app, list, spots) {
  const { ctx } = pane; list.forEach((c, i) => { const { x, y, w, h } = spots(i, list.length), it = ui.item(c.id, x, y, w, h), key = `${ui.screen}/${c.id}`; if (it.focus && hud.focus !== key) { hud.focus = key; hud.since = 0; app.sound.play('pen'); }
    const px = Math.min(pane.size('big'), h * 0.6); if (it.focus) scribble(ctx, x + h * 0.12, y + h * 0.08, w - h * 0.24, h * 0.84, hud.quiet ? 1 : soon(hud.since, 0, 0.16), i + 2);
    write(pane, c.say, x + w / 2, y + h * 0.5 + (it.press ? 2 : 0), { size: px, align: 'center', base: 'middle', color: it.focus ? DARK : WHITE, edge: !it.focus, max: w - h * 0.3, turn: ((i * 7) % 3 - 1) * 0.012 });
    if (it.pick) { app.sound.play('tap'); c.do(); } });
}
const shape = (pane) => pane.place;
const tick = (dt) => { hud.since += dt; hud.shown += dt; };

/** The words of the title, without anything to press: the squeegee wipes these away. */
function sign(pane, t, show = 1) {
  const { ctx, w, h } = pane, I = pane.inner, p = shape(pane), up = p === 'phone-up', big = up ? w * 0.2 : p === 'far' ? Math.min(h * 0.215, w * 0.135) : h * 0.25, x = I.r, y = I.y + big * (up ? 1.25 : 0.95), lead = Math.sin(t * 7.3) * 0.02;
  write(pane, 'Do the', up ? I.x + 4 : x - big * 3.05, up ? y : y - big * 0.12, { size: big * 0.62, align: up ? 'left' : 'right', turn: -0.05, show: soon(show, 0, 0.35) });
  const s = pane.measure('Sp', big), at = up ? I.x : x - big * 2.95, yy = up ? y + big * 1.05 : y; if (show > 0.3) { write(pane, 'Sp', at, yy, { size: big, turn: 0.01, show: soon(show, 0.3, 0.25) });
    // the l and the i do what the title says
    const lx = at + s + big * 0.34, reach = big * 0.34, foot = yy + big * 0.02, k = soon(show, 0.5, 0.25) * (0.84 + 0.16 * Math.sin(t * 7.33)), leg = (d, top, wide) => stroke(ctx, [[lx + d * big * 0.055, yy - big * top], [lx + d * (big * 0.05 + reach * 0.62 * k), foot - big * 0.1], [lx + d * (big * 0.05 + reach * k), foot]], big * wide, { color: LOUD });
    leg(-1, 0.86, 0.115); leg(1, 0.5, 0.115); stroke(ctx, [[lx + big * 0.07, yy - big * 0.72], [lx + big * 0.08, yy - big * 0.71]], big * 0.15, { color: LOUD });
    write(pane, 'ts', lx + reach + big * 0.13, yy, { size: big, turn: -0.02 + lead, show: soon(show, 0.65, 0.3) }); }
  return { big, y: yy };
}

export const screens = {
  loading(ui, pane, app) {
    const { ctx, w, h } = pane, I = pane.inner, p = app.loading.part; ctx.fillStyle = '#4c6f84'; ctx.fillRect(0, 0, w, h); glass(pane, 0, 1); const s = Math.min(w, h) * 0.3, x = w / 2, y = h * 0.62;
    // somebody is blowing one up
    const pts = []; for (let i = 0; i <= 20; i++) { const f = i / 20; pts.push([x + Math.sin(f * 7 + 1) * s * 0.35 * (1 - p) * f, y - f * s * 1.25 * (0.35 + 0.65 * p)]); } stroke(ctx, pts, s * (0.07 + 0.2 * p), { color: INK.me }); for (const d of [-1, 1]) stroke(ctx, [pts[0], [x + d * s * 0.3 * (0.4 + p), y + s * 0.4]], s * (0.05 + 0.06 * p), { color: INK.me });
    if (p > 0.55) { const [a, b] = pts[17]; for (const d of [-1, 1]) stroke(ctx, [[a + d * s * 0.06, b], [a + d * s * 0.06, b + 1]], s * 0.055, { color: DARK, edge: false }); stroke(ctx, [[a - s * 0.07, b + s * 0.12], [a, b + s * 0.16], [a + s * 0.07, b + s * 0.12]], s * 0.03, { color: DARK, edge: false }); }
    write(pane, app.loading.say, w / 2, y + s * 0.4 + pane.size('big') * 2, { size: 'big', align: 'center', max: I.w });
  },
  cannot(ui, pane, app) { const { ctx, w, h } = pane; ctx.fillStyle = '#4c6f84'; ctx.fillRect(0, 0, w, h); write(pane, 'The wind has dropped.', pane.inner.x, h * 0.4, { size: 'huge', max: pane.inner.w }); write(pane, app.data?.why ?? 'It could not start.', pane.inner.x, h * 0.5, { max: pane.inner.w, lines: 5 }); },

  title(ui, pane, app, dt) {
    tick(dt); const { w, h } = pane, I = pane.inner, p = shape(pane), t = app.show?.t ?? 0, up = p === 'phone-up'; glass(pane, t, 1); if (p === 'far') holes(pane, I.x + h * 0.075, I.y + h * 0.09, h * 0.075);
    sign(pane, t, hud.quiet ? 2 : hud.shown * 0.9); ui.begin('title', { first: 'race' }); const body = pane.size('body');
    const day = new Date(), today = `${day.getMonth() + 1}${String(day.getDate()).padStart(2, '0')}`, list = [{ id: 'race', say: tally.row ? `Race ${tally.row + 1} in a row` : 'Race', do: () => race(app) }, { id: 'today', say: "Today's park", do: () => race(app, today) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'title' }) }, { id: 'controls', say: 'How to stand', do: () => app.go('controls', { from: 'title' }) }];
    const tall = Math.max(50, body * 2.5), wide = [tally.row ? 8.6 : 5.6, 7.8, 5.8, 8.2].map((k) => k * pane.size('big') * 0.62 + tall * 0.4), all = wide.reduce((a, b) => a + b, 0) + tall * 0.6, k = Math.min(1, I.w / all);
    choices(ui, pane, app, list, up ? (i) => ({ x: I.x + 10, y: I.b - (4 - i) * (tall + 6) - body * 1.6, w: I.w - 20, h: tall }) : (i) => ({ x: I.x + (wide.slice(0, i).reduce((a, b) => a + b, 0) + i * tall * 0.2) * k, y: I.b - tall - body * 1.5, w: wide[i] * k, h: tall }));
    const line = app.sound.waiting ? 'Press a key or tap for sound' : tally.parks[today] && ui.focus === 'today' ? `Your best here today is ${clock(tally.parks[today])}.` : tally.races ? `Best run ${tally.best}. You have folded the park ${tally.folds === 1 ? 'once' : `${tally.folds} times`}.` : 'Last one to the beach folds the park.';
    write(pane, line, I.x + (up ? 14 : 6), I.b - 4, { size: 'body', max: I.w * 0.94 });
  },

  play(ui, pane, app, dt) {
    const world = app.match?.world; if (!world) return; const H = hud, { ctx, w, h } = pane, I = pane.inner, p = shape(pane), up = p === 'phone-up', phone = p !== 'far', me = world.boats[0], body = pane.size('body'); H.t += dt; H.wipe += dt; H.went += dt; H.broke += dt;
    // where you are: written, crossed out, written again
    const last = H.places.at(-1), big = pane.size('huge') * (phone ? 0.95 : 1); if (!last || (last.n !== me.place && H.t - last.t > 0.35)) { if (last) { last.gone = H.t; app.sound.play('pen'); } H.places.push({ n: me.place, t: H.quiet ? -9 : H.t }); if (H.places.length > 3) H.places.shift(); }
    const px = I.x + 2, py = I.y + big * 0.86; for (const q of H.places) { const age = H.t - q.t; if (q.gone === undefined) { if (world.go <= 0 || H.quiet) write(pane, nth(q.n), px, py, { size: big, turn: -0.04, show: soon(age, 0.12, 0.2), color: q.n === 1 ? LOUD : WHITE }); } else { const a = H.t - q.gone; if (a < 0.9) { const x = px + big * 1.55, y = py - big * 0.1, s = big * 0.55; write(pane, nth(q.n), x, y, { size: s, alpha: 1 - soon(a, 0.6, 0.3), turn: 0.05 }); stroke(ctx, [[x - 4, y - s * 0.1], [x + s * 1.5, y - s * 0.5], [x + s * 0.1, y - s * 0.45], [x + s * 1.5, y - s * 0.05]], s * 0.13, { show: soon(a, 0, 0.16), alpha: 1 - soon(a, 0.6, 0.3) }); } } }
    // squeezes in a row, kept as strokes in fives
    const n = H.broke < 0.8 ? H.lost : H.run, tx = px + 4, ty = py + big * 0.34, m = body * 1.05, gap = m * 0.36, alpha = H.broke < 0.8 ? 1 - soon(H.broke, 0.45, 0.35) : 1; if (n) { const drawn = Math.min(n, 25); for (let i = 0; i < drawn; i++) { const g = Math.floor(i / 5), k = i % 5, x = tx + g * gap * 5.6 + k * gap; if (k < 4) stroke(ctx, [[x, ty], [x + 2, ty + m]], m * 0.15, { alpha }); else stroke(ctx, [[x - gap * 4.5, ty + m * 0.72], [x + gap * 0.1 - gap * 0.4, ty + m * 0.22]], m * 0.15, { alpha, color: LOUD }); } if (H.broke < 0.8) stroke(ctx, [[tx - 6, ty + m * 0.2], [tx + drawn * gap * 1.1 + 8, ty + m * 0.8], [tx, ty + m * 0.7], [tx + drawn * gap * 1.1, ty + m * 0.15]], m * 0.2, { show: soon(H.broke, 0, 0.18), alpha }); }
    // the way to the beach: a line, and everybody on it
    { const x0 = up ? w * 0.42 : w * 0.31, x1 = up ? I.r - 66 : phone ? I.r - 78 : w * 0.72, y = I.y + (phone ? 20 : body * 0.8), at = (s) => x0 + (x1 - x0) * Math.max(0, Math.min(1, s / world.course.long)); stroke(ctx, [[x0, y], [x0 + (x1 - x0) * 0.4, y + 2.5], [x1, y - 1]], phone ? 2.5 : 3.5, { alpha: 0.9 }); const f = body * 0.62; stroke(ctx, [[x1 + f * 0.7, y + f * 0.5], [x1 + f, y - f * 0.2], [x1 + f * 0.95, y - f * 0.9]], f * 0.2); for (const [a, b] of [[-0.8, -0.65], [-0.75, -1.2], [0.75, -1.25], [0.85, -0.7]]) stroke(ctx, [[x1 + f * 0.95, y - f * 0.95], [x1 + f * (0.95 + a * 0.6), y - f * (1.05 - b * -0.25)], [x1 + f * (0.95 + a), y + f * b * 0.75]], f * 0.18);
      for (const i of [5, 4, 3, 2, 1, 0]) { const b = world.boats[i], r = (i ? 0.27 : 0.42) * body; ctx.beginPath(); ctx.arc(at(b.s), y, r + 1.5, 0, 7); ctx.fillStyle = 'rgba(16,34,48,.75)'; ctx.fill(); ctx.beginPath(); ctx.arc(at(b.s), y, r, 0, 7); ctx.fillStyle = DANCERS[i]; ctx.fill(); } }
    // somebody has a foot down on either side of you
    if (me.threat >= 0 && me.gap < 2.6 && !me.done) { const o = world.boats[me.threat], near = o.foe === 0 ? 1 : 1 - Math.min(1, (me.s - o.s) / 11), r = w * (up ? 0.3 : 0.16) * (1.25 - near * 0.5), y = h * 0.52, s = h * 0.13, beat = 1 + 0.12 * Math.sin(H.t * 30); for (const d of [-1, 1]) stroke(ctx, [[w / 2 + d * r * 0.8, y - s], [w / 2 + d * r, y - s * 0.75], [w / 2 + d * r * 1.02, y + s * 0.8], [w / 2 + d * r * 0.8, y + s]], body * 0.42 * beat, { color: LOUD }); write(pane, 'Do the splits!', w / 2, y - s * 1.45, { size: 'big', align: 'center', color: LOUD, max: I.w }); write(pane, `${NAMES[me.threat]} is over you`, w / 2, y - s * 1.45 + body * 1.35, { align: 'center', max: I.w }); }
    // what just happened, off to the side of the dancer
    else for (const q of H.pops) { const k = soon(q.t, 0, 0.09), out = soon(q.t, q.long * 0.7, q.long * 0.3), s = pane.size(q.big === 2 ? 'huge' : 'big') * (q.small ? 0.8 : q.big ? 1.15 : 1.05) * (1.25 - 0.25 * k), x = q.mid ? w / 2 : up ? w / 2 + q.side * w * 0.02 : w / 2 + q.side * w * 0.2; write(pane, q.say, x, (q.mid ? h * 0.26 : h * (up ? 0.24 : 0.37)) - q.t * 14, { size: s, align: 'center', color: q.color ?? WHITE, turn: q.side * 0.06, alpha: k * (1 - out), max: up ? I.w : I.w * 0.42 }); }
    for (const q of H.pops) q.t += dt; H.pops = H.pops.filter((q) => q.t < q.long);
    // three strokes, and one through them
    if (world.go > 0 || H.went < 0.8) { const n = world.go > 0 ? Math.min(3, 4 - H.left) * (H.left ? 1 : 0) : 3, s = h * (phone ? 0.09 : 0.13), x = w / 2 - s * 0.45, y = h * (up ? 0.24 : 0.2), a = H.went < 0.8 ? 1 - soon(H.went, 0.45, 0.35) : 1; for (let i = 0; i < n; i++) stroke(ctx, [[x + i * s * 0.45, y - s * 0.5], [x + i * s * 0.45 + 3, y + s * 0.5]], s * 0.13, { alpha: a }); if (H.went < 0.8) stroke(ctx, [[x - s * 0.5, y + s * 0.3], [x + s * 1.4, y - s * 0.3]], s * 0.16, { color: LOUD, show: soon(H.went, 0, 0.1), alpha: a }); }
    teach(pane, app, world, me, body, up, phone);
    if (app.touching) feet(pane, app, me);
    if (app.demo) write(pane, app.touching ? 'Tap to stop watching' : 'Press anything to stop watching', w / 2, I.b - 6, { align: 'center', max: I.w });
    if (H.wipe < 0.62 && !app.demo) { const f = H.wipe / 0.55, x = w * (f * f * (3 - 2 * f)) * 1.12; ctx.save(); ctx.beginPath(); ctx.rect(x, 0, w * 2, h); ctx.clip(); glass(pane, app.show.t, 1); sign(pane, app.show.t, 2); ctx.restore(); squeegee(pane, x); }
  },

  pause(ui, pane, app, dt) {
    tick(dt); const { h } = pane, I = pane.inner, p = shape(pane), up = p === 'phone-up', body = pane.size('body'), big = pane.size('huge'); glass(pane, app.show?.t ?? 0, 1); veil(pane, 0.34);
    write(pane, 'Hold your breath', I.r, I.y + big, { size: 'huge', align: 'right', turn: -0.02, max: I.w * 0.96 }); if (app.notice) write(pane, app.notice, I.r, I.y + big * 1.7, { align: 'right', max: I.w * 0.8, lines: 2 });
    ui.begin('pause', { first: 'resume' }); const list = [{ id: 'resume', say: 'Go on', do: () => app.resume() }, { id: 'again', say: 'This park again', do: () => race(app, number(app)) }, { id: 'settings', say: 'Settings', do: () => app.go('settings', { from: 'pause' }) }, { id: 'controls', say: 'How to stand', do: () => app.go('controls', { from: 'pause' }) }, { id: 'quit', say: 'Give up', do: () => app.quit() }];
    const top = I.y + big * (app.notice ? 2.6 : 1.6), tall = Math.min(Math.max(p === 'far' ? 44 : 46, body * 2.5), (I.b - top) / 5 - 4), wide = Math.min(I.w, body * 17); if (p === 'phone-side') { const w2 = (I.w - 20) / 2; choices(ui, pane, app, list, (i) => ({ x: I.x + (i % 2) * (w2 + 20), y: top + Math.floor(i / 2) * 56, w: w2, h: 50 })); } else choices(ui, pane, app, list, (i) => ({ x: up ? I.x + (I.w - wide) / 2 : I.r - wide, y: top + i * (tall + 6), w: wide, h: tall }));
    if (ui.back || ui.swiped) app.resume();
  },

  settings(ui, pane, app, dt) { tick(dt); board(ui, pane, app, 'Settings', app.settingRows().map((r) => ({ ...r, do: (v) => app.set(r.id, v) }))); },

  controls(ui, pane, app, dt) {
    tick(dt); const { ctx, w, h } = pane, I = pane.inner, p = shape(pane), body = pane.size('body'), big = pane.size('huge') * (p === 'far' ? 1 : 0.9); if (!app.match) glass(pane, app.show?.t ?? 0, 1); veil(pane, 0.5);
    write(pane, 'How to stand', I.x, I.y + big * 0.9, { size: big, max: I.w }); ui.begin('controls', { first: 'back' });
    const kind = app.touching ? 'touch' : app.devices.seats[0].device?.startsWith('pad') ? 'pad' : 'keys', L = app.actions.left.dirs, R = app.actions.right.dirs, key = (id) => nameOf(id, app.settings.symbols);
    const rows = [['Steer', 'Both feet the same way', 1, 1], ['Go round', 'Feet apart', -1, 1], ['Squeeze', 'Feet together, as it goes by', 1, -1]], up = p === 'phone-up', top = I.y + big * 1.35, room = I.b - top - body * 3.4, each = up ? room / 3 : room / (p === 'far' ? 1 : 1);
    rows.forEach(([a, b, l, r], i) => { const x = up ? I.x : I.x + (I.w / 3) * i, y = up ? top + each * i : top, cw = up ? I.w : I.w / 3 - 14, s = Math.min(up ? each * 0.3 : each * 0.3, cw * (up ? 0.15 : 0.2), h * 0.14), cx = x + cw * (up ? 0.71 : 0.5), cy = y + (up ? each * 0.4 : each * 0.32);
      write(pane, a, up ? x : cx, y + (up ? each * 0.36 : each * 0.8), { size: 'big', align: up ? 'left' : 'center', color: i === 2 ? LOUD : WHITE, max: up ? cw * 0.46 : cw }); write(pane, b, up ? x : cx, y + (up ? each * 0.36 + body * 1.4 : each * 0.8 + body * 1.45), { align: up ? 'left' : 'center', max: up ? cw * 0.46 : cw * 0.94, lines: 2 });
      const t = (app.show?.t ?? 0) * 1.4 % 1, go = Math.sin(Math.min(1, t * 1.6) * Math.PI / 2); [[-1, l, L], [1, r, R]].forEach(([d, way, dirs]) => { const x0 = cx + d * s * (i === 1 ? 0.75 : i === 2 ? 1.5 : 1.05) + way * go * s * 0.45; if (d < 0 && i) post2(ctx, cx, cy + (i === 2 ? s * 0.55 * go : 0), s * 0.42, i === 2 ? 1 - 0.3 * go : 1); board2(ctx, x0, cy, s * 0.3, s * 0.95); if (kind === 'keys') cap(pane, key(dirs[way < 0 ? 'left' : 'right'][0]), cx + d * s * 1.05, cy + s * 1.62, s * 0.42, way); else arrow(ctx, cx + d * s * 1.05 - way * s * 0.25, cy + s * 1.45, way, s * 0.6, s * 0.12); }); });
    write(pane, kind === 'touch' ? 'Your two thumbs are your two feet, anywhere low on the glass. The wind does the rest.' : kind === 'pad' ? 'Left stick is the left foot, right stick is the right foot. The wind does the rest.' : 'Left hand, left foot. Right hand, right foot. The wind does the rest.', I.x, I.b - body * (up ? 3.6 : 1.2) - (up ? 0 : body * 0), { max: up ? I.w : I.w * 0.7, lines: 2 });
    const bw = body * 6.5, bh = Math.max(48, body * 2.2); choices(ui, pane, app, [{ id: 'back', say: 'Got it', do: () => app.go(app.data?.from ?? 'title', {}) }], () => ({ x: I.r - bw, y: up ? I.b - bh : I.b - bh, w: bw, h: bh })); if (ui.back) app.go(app.data?.from ?? 'title');
  },

  over(ui, pane, app, dt) {
    tick(dt); const r = app.data ?? {}, { ctx, w, h } = pane, I = pane.inner, p = shape(pane), up = p === 'phone-up', side = p === 'phone-side', body = pane.size('body'), big = pane.size('huge') * (up ? 1 : side ? 0.85 : 1.15), boats = app.match?.world.boats ?? [], order = r.order ?? [0, 1, 2, 3, 4, 5], t = hud.quiet ? 9 : hud.shown; glass(pane, app.show?.t ?? 0, 0.8);
    const lost = r.folds === 0, head = lost ? 'You fold the park' : r.place === 1 ? (r.before ? `${r.before + 1} in a row` : 'First ashore') : `${nth(r.place ?? 1)} ashore`; write(pane, head, I.x, I.y + big * 0.9, { size: big, turn: -0.03, color: r.place === 1 ? LOUD : WHITE, show: soon(t, 0.05, 0.3), max: up ? I.w : I.w * 0.62 });
    const note = r.fastest ? `Your fastest here, by ${(r.old - r.time).toFixed(1)} s` : r.before && r.place !== 1 ? `Your run ends at ${r.before}` : r.record && r.before ? 'Your longest run yet' : r.old ? `Your best here is ${clock(r.old)}` : `${r.hits ?? 0} squeezed, ${r.run ?? 0} in a row`; write(pane, `Park ${number(app)}. ${note}.`, I.x + 4, I.y + big * 0.9 + body * 1.6, { show: soon(t, 0.3, 0.3), max: up ? I.w : I.w * 0.56 });
    // the list, in the order they came in; the last of them has a job to do
    const lh = Math.min(body * 1.62, (h * (up ? 0.34 : side ? 0.6 : 0.62)) / 7), lx = up ? I.x + 6 : I.r - Math.min(I.w * 0.38, body * 17), ly = up ? I.y + big * 0.9 + body * 3.4 : I.y + (side ? body * 1.1 : body * 1.4), lw = up ? I.w - 12 : I.r - lx;
    order.forEach((i, k) => { const y = ly + lh * (k + 0.5), s = soon(t, 0.35 + k * 0.12, 0.2), b = boats[i], px = Math.min(body * (i ? 1 : 1.16), lh * 0.86); if (!i) scribble(ctx, lx - 6, y - lh * 0.48, lw + 8, lh * 0.94, s, 4, INK.me); else { stroke(ctx, [[lx + 6, y], [lx + 7, y]], px * 0.6, { color: DANCERS[i], alpha: s ? 1 : 0 }); } write(pane, `${i ? '' : ''}${NAMES[i]}`, lx + body * 1.3, y, { size: px, base: 'middle', show: s, max: lw * 0.5, edge: !!i }); write(pane, b?.done ? clock(b.done) : k === order.length - 1 ? 'folding' : 'at sea', lx + lw - 8, y, { size: px, base: 'middle', align: 'right', show: s, max: lw * 0.42, edge: !!i }); });
    if (!lost && r.folds > 0) write(pane, `${NAMES[r.folds]} folds the park.`, lx, ly + lh * 6 + body * 1.2, { show: soon(t, 1.2, 0.3), color: WHITE, max: lw });
    ui.begin('over', { first: 'next' }); const list = [{ id: 'next', say: r.place === 1 ? `Race ${tally.row + 1} in a row` : 'New park', do: () => race(app) }, { id: 'same', say: 'This park again', do: () => race(app, number(app)) }, { id: 'title', say: 'Leave', do: () => app.quit() }], tall = Math.max(50, body * 2.5), wide = [9.4, 8.6, 4.6].map((k) => k * pane.size('big') * 0.6), k = Math.min(1, (I.w - 32) / wide.reduce((a, b) => a + b, 0));
    choices(ui, pane, app, list, up ? (i) => ({ x: I.x + 10, y: I.b - (3 - i) * (tall + 6), w: I.w - 20, h: tall }) : (i) => ({ x: I.x + (wide.slice(0, i).reduce((a, b) => a + b, 0)) * k + i * 16, y: I.b - tall, w: wide[i] * k, h: tall }));
  },
};

const veil = (pane, a) => { pane.ctx.fillStyle = `rgba(22,46,62,${a})`; pane.ctx.fillRect(0, 0, pane.w, pane.h); };
/** A board seen from above, standing for a foot. */
function board2(ctx, x, y, r, long, color = INK.me, alpha = 1) { stroke(ctx, [[x, y - long], [x, y + long]], r * 2, { color, alpha }); stroke(ctx, [[x, y - long * 0.7], [x, y + long * 0.8]], r * 0.5, { color: WHITE, edge: false, alpha }); }
/** A post from above. */
function post2(ctx, x, y, r, k = 1) { for (const [q, c] of [[1.45, INK.blue], [1, LOUD]]) { ctx.beginPath(); ctx.ellipse(x, y, r * q * k, r * q / k, 0, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(16,34,48,.6)'; ctx.stroke(); } }
/** A key, drawn by hand, with its letter or its arrow. */
function cap(pane, text, x, y, s, way, lit = false) { const { ctx } = pane, q = s * 0.95; if (lit) scribble(ctx, x - q, y - q, q * 2, q * 2, 1, 3); stroke(ctx, [[x - q, y - q], [x + q, y - q * 1.04], [x + q * 1.03, y + q], [x - q * 1.02, y + q * 0.97], [x - q, y - q]], s * 0.14); if (/[←→]/.test(text)) arrow(ctx, x - way * q * 0.5, y, way, q, s * 0.2, lit ? DARK : WHITE); else write(pane, text, x, y + s * 0.06, { size: s * 1.25, align: 'center', base: 'middle', color: lit ? DARK : WHITE, edge: !lit, max: q * 1.8 }); }

/** Says it once, at the moment it is true, with the player's own keys. Gone after a few good squeezes. */
function teach(pane, app, world, me, body, up, phone) {
  if (app.demo || me.done || me.threat >= 0 || me.hits >= (tally.squeezes > 25 ? 0 : 4)) return; const { ctx, w, h } = pane, I = pane.inner, next = me.on >= 0 ? world.course.things[me.on] : world.course.things.find((p) => p.s + p.long > me.s - 1 && p.s - me.s < me.v * 1.5 + 4 && Math.abs(p.d - me.d) < 2.6 && p.flat <= 0), over = me.on >= 0;
  const wait = world.go > 0, left = next ? next.s + next.long + 0.5 + me.v * 0.035 - me.s : 99, now = wait ? 'steer' : (over || me.gap > 2.4) && left < me.v * 0.29 ? 'in' : next && next.s - me.s < Math.max(18, me.v * 0.95) ? 'out' : 'steer'; if (now === 'steer' && !wait && me.hits > 1) return;
  const say = wait ? 'Each hand is a foot' : now === 'in' ? 'Together!' : now === 'out' ? 'Feet apart!' : 'Steer at the yellow', y = phone ? h * (up ? 0.32 : 0.24) : I.b - body * 3.1; write(pane, say, w / 2, y, { size: 'big', align: 'center', color: now === 'steer' ? WHITE : LOUD, max: I.w * (up ? 0.94 : 0.5) });
  if (app.touching) return; const kind = app.devices.seats[0].device?.startsWith('pad') ? 'pad' : 'keys', s = body * 0.95, cy = y + body * 1.9, aim = next ? Math.sign(next.d - me.d) || 1 : 1; [[-1, app.actions.left], [1, app.actions.right]].forEach(([d, a]) => { const way = now === 'in' ? -d : now === 'out' ? d : aim, x = w / 2 + d * body * 3; if (kind === 'keys') { for (const k of wait ? [-1, 1] : [way]) cap(pane, nameOf(a.dirs[k < 0 ? 'left' : 'right'][0]), x + (wait ? k * s * 1.15 : 0), cy, s, k, !wait); } else { ctx.save(); stroke(ctx, Array.from({ length: 17 }, (_, i) => [x + Math.cos(i / 8 * Math.PI) * s, cy + Math.sin(i / 8 * Math.PI) * s]), s * 0.16); const g = wait ? 0 : way * s * 0.55; stroke(ctx, [[x + g, cy], [x + g + 0.5, cy]], s * 0.95, { color: wait ? WHITE : LOUD }); ctx.restore(); if (!wait) arrow(ctx, x + way * s * 1.25, cy, way, s * 0.8, s * 0.2, LOUD); } });
}

/** Under the thumbs: two boards, and a way to pause. */
function feet(pane, app, me) {
  const { ctx } = pane, L = app.devices.touch.layout; for (const s of L.sticks) { const d = s.side === 'L' ? -1 : 1, x = s.x + (s.dx ?? 0) * s.r * 0.8, a = s.held ? 0.95 : 0.6; board2(ctx, x, s.y, s.r * 0.3, s.r * 0.72, INK.me, a); if (!s.held && me.hits < 6) for (const k of [-1, 1]) arrow(ctx, s.x + k * s.r * 0.55, s.y, k, s.r * 0.4, 4, WHITE); }
  if (L.pause && !app.demo) { const p = L.pause; for (const k of [-1, 1]) stroke(ctx, [[p.x + k * 6, p.y - 11], [p.x + k * 6.5, p.y + 11]], 5.5); }
}

/** A list of settings: each a line of its own; a slider is a line with a blob on it. */
function board(ui, pane, app, name, rows) {
  const { ctx } = pane, I = pane.inner, p = shape(pane), body = pane.size('body'), big = pane.size('huge') * (p === 'far' ? 1 : 0.85); if (!app.match) glass(pane, app.show?.t ?? 0, 1); veil(pane, 0.5); write(pane, name, I.x, I.y + big * 0.9, { size: big, max: I.w }); ui.begin('settings'); const all = [...rows, { id: 'back', say: 'Done', do: () => app.go(app.data?.from ?? 'title') }], tall = Math.max(48, body * 2.05), w = Math.min(I.w, body * 32), top = I.y + big * 1.35, x = p === 'far' ? I.r - w : I.x;
  const seen = ui.list(all, { x, y: top, w, h: I.b - top, tall, gap: 5 }, (r, it, at, i) => { const key = `settings/${r.id}`, mid = at.y + at.h / 2; if (it.focus && hud.focus !== key) { hud.focus = key; hud.since = 0; app.sound.play('pen'); } if (it.focus) scribble(ctx, at.x + 4, at.y + 4, at.w - 8, at.h - 8, hud.quiet ? 1 : soon(hud.since, 0, 0.18), i + 1); const ink = it.focus ? DARK : WHITE, o = { base: 'middle', color: ink, edge: !it.focus }; write(pane, r.say, at.x + body * 0.9, mid, { ...o, max: at.w * 0.5 });
    if (r.options) { const v = it.value ?? r.value; write(pane, r.options.find((q) => (q?.value ?? q) === v)?.say ?? String(v), at.x + at.w - body * 0.9, mid, { ...o, align: 'right', max: at.w * 0.42 }); } else if (r.max !== undefined) { const x1 = at.x + at.w - body * 0.9, x0 = x1 - at.w * 0.34, f = ((it.value ?? r.value) - r.min) / (r.max - r.min); stroke(ctx, [[x0, mid], [(x0 + x1) / 2, mid + 2], [x1, mid]], 4, { color: ink, edge: !it.focus }); stroke(ctx, [[x0 + (x1 - x0) * f, mid - 1], [x0 + (x1 - x0) * f, mid + 1]], body * 0.75, { color: it.focus ? INK.me : WHITE, edge: !it.focus }); } });
  if (seen.to - seen.from < seen.count) { const xx = Math.min(pane.w - 5, x + w + 6), y0 = top + 8, y1 = I.b - 8; stroke(ctx, [[xx, y0 + (y1 - y0) * seen.from / seen.count], [xx, y0 + (y1 - y0) * seen.to / seen.count]], 4); } if (ui.back) app.go(app.data?.from ?? 'title');
}
