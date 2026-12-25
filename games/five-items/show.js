// The show: paints the world and answers its events. It never changes the rules.
import { W, H, IN, K, DEPTS, MEETS, MEET_SAYS, ITEMS, CARTS, LAYOUTS } from './goods.js';
import { begin, path, power, topOf, has } from './rules.js';
import { LOOK, floor, shelf } from './places.js';
import { THINGS, trolley, person, icon, wanted, ell, poly, rect, star, shade, lift, COATS } from './paint.js';
import { sounds } from './sounds.js';
import { Card } from './card.js';
import { makeRng } from '../../base/rng.js';
import { face as f9 } from './type/sofia-sans-extra-condensed-900.js';
import { face as f7 } from './type/sofia-sans-extra-condensed-700.js';

const TAU = Math.PI * 2, WALL = 1.25, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SCARVES = { blue: ['#1d3fbf', '#ffffff'], gold: ['#f0a31c', '#fff3b8'], rainbow: ['#e23d2e', '#ff9a1f', '#f5d21c', '#24a05a', '#2766c9', '#8f4fc0'] };
const ease = (x) => 1 - (1 - x) ** 3;

export async function make(app, stage, tell) {
  await tell('Putting the lights on', 0.3);
  await app.pane.useFace(f9, 'sans-serif'); await app.pane.useFace(f7, 'sans-serif');
  const font = app.pane.font, doc = app.env.document;
  sounds(app);
  const S = { u: 40, ox: 0, oy: 0, cam: 0, shake: 0, t: 0, fx: [], pops: [], notes: [], scarf: [], floors: new Map(), prev: null, title: null, lean: 0, back: 0, low: [], starPop: 0, chain: 0, chainOld: 0, hush: 0, lastDept: 'door', open: {}, seen: null, letters: new Map(), hopT: 0, chuck: [] };
  app.look = S; app.card = new Card(app);
  S.met = (id) => { if (!app.demo) app.card.met(id); };
  app.keepTrip = () => { const w = app.match?.world; if (w && !app.demo && !w.done && app.screen === 'play' && !app.arriving && !app.stand) app.store.save('trip', 1, w); };
  app.titleTrip = () => app.store.load('trip', 1);
  const shadowCanvas = doc.createElement('canvas'), sc = shadowCanvas.getContext('2d');

  // ---- where things are on the screen ----
  function measure() {
    const p = app.pane, safe = p.safe, up = p.place === 'phone-up', side = p.place === 'phone-side';
    S.bar = up ? { x: 0, y: 0, w: stage.w, h: safe.t + 78 } : { x: 0, y: 0, w: 0, h: 0 };
    const top = S.bar.h, tall = H + 0.4 + WALL * lift, room = stage.h - top - (up ? 0 : 0);
    let u = Math.min(stage.w / W, room / tall); S.follow = false;
    if (app.screen === 'title' && !up) u = Math.min(stage.w * 0.4 / W, stage.h / 13.6);
    else if (side) { u = Math.max(u, Math.min(40, stage.w * 0.5 / W)); S.follow = true; }
    S.u = u; S.ox = (stage.w - W * u) / 2; if (side && (app.screen === 'title')) S.ox = stage.w * 0.3 - W * u / 2; S.view = room; S.top = top; S.fits = room / u;
  }
  const X = (x) => S.ox + x * S.u, Y = (y, z = 0) => S.oy + y * S.u - z * lift * S.u;
  S.X = X; S.Y = Y;
  function aimCamera(w, dt) {
    const at = w.room, T = topOf(at), full = H + 0.4 + WALL * lift, up = app.pane.place === 'phone-up', menu = app.screen === 'title';
    let top = T - WALL * lift - 0.35;                         // the world's y at the top of the view
    if (S.fits > full) top -= (S.fits - full) * 0.35;
    if (S.follow && S.fits < full) { const y = w.me.y - S.fits * (w.aim ? 0.72 : 0.62); top = clamp(y, T - WALL * lift - 0.35, T + H + 0.3 - S.fits); }
    top -= S.top / S.u;
    if (menu) top = up ? T + H - 0.75 - (stage.h - app.pane.safe.b - 172) / S.u : T + H + 0.2 - stage.h / S.u;       // the name, Nan, and under them the menu
    if (S.jump || app.hurrying) { S.cam = top; S.jump = false; } else S.cam += (top - S.cam) * (1 - Math.exp(-dt * (S.follow ? 6 : 4.2)));
    S.oy = -S.cam * S.u;
    if (S.shake > 0) { S.oy += Math.sin(S.t * 71) * S.shake * S.u * 0.12; S.sx = Math.cos(S.t * 83) * S.shake * S.u * 0.12; S.shake = Math.max(0, S.shake - dt * 3.4); } else S.sx = 0;
  }
  const floorOf = (w, i) => {
    const dept = w.plan[i], px = Math.round(S.u * stage.dpr), key = `${dept}/${px}/${i % 3}`;
    let f = S.floors.get(key);
    if (!f) { f = doc.createElement('canvas'); f.width = Math.ceil((W + 0.2) * px); f.height = Math.ceil((H + 0.6) * px); const c = f.getContext('2d'); c.scale(px, px); c.translate(0.1, 0.3); floor(c, dept, DEPTS[dept].name, font, w.rooms[i], i); if (S.floors.size > 5) S.floors.delete(S.floors.keys().next().value); S.floors.set(key, f); }
    return f;
  };

  // ---- small things that fly about ----
  const add = (o) => { if (app.hurrying || app.quiet) return; if (S.fx.length < 170) S.fx.push({ t: 0, ...o }); };
  const puff = (x, y, n, r, col, long = 0.5, z = 0.1) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = r * (0.6 + Math.random()); add({ k: 'puff', x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.random() * 1.2, r: 0.1 + Math.random() * 0.2 * Math.min(2, r), col, long: long * (0.7 + Math.random() * 0.6) }); } };
  const chips = (x, y, n, v, cols, z = 0.3, long = 0.7) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = v * (0.4 + Math.random()); add({ k: 'chip', x, y, z, vx: Math.cos(a) * q, vy: Math.sin(a) * q, vz: 2 + Math.random() * 3.5, r: 0.05 + Math.random() * 0.07, a: a * 3, col: cols[i % cols.length], long }); } };
  const ring = (x, y, r, col, long = 0.35, w = 0.14) => add({ k: 'ring', x, y, r, col, long, w });
  const pow = (x, y, r, z = 0.4, col = '#ffcf1a') => add({ k: 'pow', x, y, z, r, col, a: Math.random() * 3, long: 0.2 });
  const says = (x, y, words, col = '#ffffff', ink = '#17304a') => { if (!app.hurrying) S.pops.push({ x, y, words, col, ink, t: 0 }); };
  const note = (o) => { if (app.hurrying) return; S.notes = S.notes.filter((n) => n.kind !== o.kind); S.notes.push({ t: 0, ...o }); };
  const buzz = (ms) => { if (!app.hurrying && !app.demo && app.settings.buzz !== false) try { app.env.navigator?.vibrate?.(ms); } catch { /* not here */ } };
  const jolt = (v) => { S.shake = Math.min(1.6, Math.max(S.shake, v) * (app.settings.shake ?? 1)); };
  S.note = note;

  const GRIT = { tin: ['#c9d1d6', '#1d6fa8'], jar: ['#f3e6c4', '#c8452f'], orange: ['#ffb84d', '#fff0c9'], cabbage: ['#8fc756', '#d8efb0'], melon: ['#e8404a', '#f7a0a0', '#22663a'], loaf: ['#d08a3a', '#f7dca6'], cake: ['#fff6f2', '#8c1d2f'], sack: ['#fbf7ec', '#e9dcba'], ice: ['#f4fcff', '#9fd4ea'], pack: ['#ffffff', '#2f7fc1'], fish: ['#dfe9ee', '#bfe9f2'], crab: ['#f0662c', '#fff'], pot: ['#cf6d3a', '#5b3b22', '#e8557a'], gnome: ['#8e2f86', '#2f6fb0', '#fff'], letter: ['#1d3fbf', '#7fa0ff', '#ffffff'], box: ['#f2b01e', '#fff1d0'], block: ['#e23d2e', '#f5b81c', '#2766c9'] };
  const OI = ['Oi!', 'Well!', 'I say!', 'Steady!', 'My eggs!', 'Madam!', 'Again?', 'Whee!'];

  const on = {
    push(e) { buzz(12); S.back = 0; S.tally = null; jolt(0.25 * e.p); for (let i = 0; i < 6; i++) add({ k: 'dash', x: e.x - Math.cos(e.a) * 0.6 + (Math.random() - 0.5) * 0.6, y: e.y - Math.sin(e.a) * 0.6 + (Math.random() - 0.5) * 0.6, a: e.a, r: 0.7 + Math.random() * 0.8, long: 0.22 + Math.random() * 0.1 }); if (e.mid) { if (!app.demo && !app.hurrying && !app.match?.world.done) app.card.learnt('mid'); } if (e.mid) ring(e.x, e.y, 1.3, '#ffffff', 0.3); S.used = true; },
    hit(e) {
      S.starPop = 1; const big = e.v > 9;
      if (e.how !== 'fall' || e.n % 3 === 0) chips(e.x, e.y, big ? 5 : 3, 2 + e.v * 0.18, GRIT[e.k] ?? ['#ffffff', '#ffcf1a']);
      if (big && e.how === 'me') { pow(e.x, e.y, 0.55 + e.v * 0.02); jolt(0.12 + e.v * 0.012); buzz(8); }
      if (e.k === 'shopper') says(e.x, e.y, OI[Math.floor(Math.random() * OI.length)]);
      if (e.k === 'crab') says(e.x, e.y, 'Snip!');
      if (e.how === 'cat') ring(e.x, e.y, 0.6, '#e08a2c', 0.2, 0.1);
    },
    notch(e) { buzz(4); },
    lucky(e) { note({ kind: 'gift', words: 'Reduced to clear', more: 'One push back', long: 1.3 }); ring(e.x, e.y, 1.6, '#e8371c', 0.4); S.gift = { x: e.x, y: e.y, t: 0 }; buzz([10, 40, 10]); },
    drum(e) { const b = app.match?.world.b.find((q) => q.id === e.id); if (b) S.kick = { id: e.id, t: 1 }; ring(e.x, e.y, 1.2, '#ffffff', 0.25); jolt(0.3); buzz(14); },
    gift(e) { note({ kind: 'gift', words: `${e.from} in one roll`, more: 'One push back', long: 1.3 }); ring(e.x, e.y, 2, '#ffcf1a', 0.45); S.gift = { x: e.x, y: e.y, t: 0 }; buzz([10, 40, 10]); },
    bump(e) { puff(e.x, e.y, Math.min(7, e.v * 0.5), 0.8, '#ffffff', 0.35); jolt(Math.min(0.7, e.v * 0.045)); if (e.v > 5) buzz(10); if (e.soft) ring(e.x, e.y, 1, '#9cc3dd', 0.25); S.knockShelf = { id: e.id, t: 1, nx: e.nx, ny: e.ny }; },
    knock() {},
    got(e) { S.gotAt = { k: e.k, x: e.x, y: e.y, t: 0 }; ring(e.x, e.y, 2.4, '#ffcf1a', 0.5, 0.2); chips(e.x, e.y, 16, 5, ['#ffcf1a', '#ffffff', '#e8371c'], 0.6, 0.9); buzz([15, 30, 25]); jolt(0.4); if (!e.last) note({ kind: 'main', words: 'Got it', more: `${['', 'One more push', 'Two more pushes', 'Three more pushes'][e.more] ?? 'More pushes'}. Out of the door!`, long: 1.6 }); },
    open(e) { S.openAt = S.t; },
    take(e) { S.takeAt = { id: e.id, t: 0 }; ring(e.x, e.y, 1.5, '#ffffff', 0.35); note({ kind: 'main', icon: e.id, words: e.n > 1 ? `${ITEMS[e.id].name}, ${e.n === 2 ? 'twice over' : `times ${e.n}`}` : ITEMS[e.id].name, more: e.out ? `The ${ITEMS[e.out].name.toLowerCase()} goes back. Five items or fewer!` : ITEMS[e.id].say, long: 3 }); if (e.out) { const a = Math.random() * TAU; S.chuck.push({ id: e.out, x: e.x, y: e.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, t: 0 }); } buzz(20); },
    meet(e) { S.met?.(e.id); note({ kind: 'meet', words: MEETS[e.id], more: MEET_SAYS[e.id], long: 2.8 }); },
    cola(e) { for (let i = 0; i < (e.big ? 26 : 16); i++) { const a = e.a + Math.PI + (Math.random() - 0.5) * (e.big ? 5 : 1.6), v = 3 + Math.random() * 7; add({ k: 'puff', x: e.x, y: e.y, z: 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.random() * 3, r: 0.1 + Math.random() * 0.22, col: i % 3 ? '#8a4a2a' : '#f3dcc0', long: 0.7 }); } ring(e.x, e.y, 2.2, '#f3dcc0', 0.35, 0.2); jolt(0.9); buzz(40); },
    fizz(e) { S.fizz = 1; },
    puff(e) { puff(e.x, e.y, 16, e.hot ? 3.4 : 1.9, '#fffdf4', 0.9); if (e.hot) { for (let i = 0; i < 14; i++) { const a = Math.random() * TAU; add({ k: 'puff', x: e.x, y: e.y, z: 0.5, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, vz: 2, r: 0.3, col: i % 2 ? '#ff8a1f' : '#ffd23a', long: 0.5 }); } pow(e.x, e.y, 2.2, 0.5); jolt(1.3); buzz(60); } else jolt(0.4); },
    pop(e) { pow(e.x, e.y, 0.9, 0.4, '#fff6d8'); buzz(12); }, rocket(e) { puff(e.x, e.y, 6, 1, '#ffffff'); },
    bang(e) { pow(e.x, e.y, 1.7, 0.6, '#ffcf1a'); chips(e.x, e.y, 20, 7, ['#ff5fa0', '#ffcf1a', '#7fd4ff', '#ffffff'], 0.8, 0.9); jolt(0.7); buzz(30); },
    bomb(e) { pow(e.x, e.y, 1.1); chips(e.x, e.y, 9, 4, GRIT.melon); jolt(0.4); },
    land(e) { ring(e.x, e.y, 2.2, '#ffffff', 0.35, 0.22); puff(e.x, e.y, 9, 2.2, '#ffffff', 0.4); jolt(0.6); buzz(25); },
    beat(e) { ring(e.x, e.y, e.r, '#3fb5b0', 0.3, 0.1); }, steam(e) { puff(e.x, e.y, 2, 0.6, '#eef7fc', 0.6, 0.3); },
    peas() {}, cat() {}, peck(e) { S.peck = { x: e.x, y: e.y, t: 0.25 }; }, hatch(e) { chips(e.x, e.y, 10, 3, ['#f8e3c5', '#fffaf0']); note({ kind: 'main', icon: 'hen', words: 'It hatched', more: 'She pecks at everything you pass', long: 2.2 }); },
    fling(e) { ring(e.x, e.y, 1.8, '#f0a31c', 0.3); }, again(e) { ring(e.x, e.y, 0.9, '#e0a11b', 0.25); }, up(e) { ring(e.x, e.y, 1.1, '#7fb4f2', 0.3); },
    room(e) { S.crossed = S.t; note({ kind: 'place', words: DEPTS[e.dept].name, more: e.dept === 'tills' ? 'Get to the lamp. Five items or fewer' : `Get ${DEPTS[e.dept].wants}`, long: 2.3 }); buzz(18); },
    settled(e) { if (e.chain >= 5) S.tally = { chain: e.chain, pot: e.pot, x: e.x, y: e.y, t: 0 }; app.keepTrip?.(); },
    won(e) { S.wonAt = S.t; for (let i = 0; i < 5; i++) chips(e.x + (i - 2), e.y, 14, 6, ['#ffcf1a', '#ffffff', '#e8371c', '#7fd4ff'], 1, 1.4); jolt(0.6); }, shut() { S.shutAt = S.t; },
  };

  // ---- shadows: one flat colour, laid once, so that they never add up ----
  function shadows(w, list, L) {
    const k = 0.5, cw = Math.ceil(stage.w * k), ch = Math.ceil(stage.h * k), u = S.u * k, [sx, sy] = L.sun;
    if (shadowCanvas.width !== cw || shadowCanvas.height !== ch) { shadowCanvas.width = cw; shadowCanvas.height = ch; }
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.clearRect(0, 0, cw, ch); sc.fillStyle = sc.strokeStyle = L.sh; sc.lineCap = 'round';
    const px = (x) => (S.ox + S.sx) * k + x * u, py = (y) => S.oy * k + y * u;
    const long = (x, y, r, h, z = 0) => { sc.lineWidth = r * 2 * u; sc.beginPath(); sc.moveTo(px(x + z * sx), py(y + z * sy)); sc.lineTo(px(x + (h + z) * sx) + 0.01, py(y + (h + z) * sy)); sc.stroke(); };
    const slab = (x0, y0, x1, y1, h) => { const a = h * sx, b = h * sy; sc.beginPath(); const p = sx >= 0 ? [[x0, y0], [x1, y0], [x1 + a, y0 + b], [x1 + a, y1 + b], [x0 + a, y1 + b], [x0, y1]] : [[x1, y0], [x1, y1], [x1 + a, y1 + b], [x0 + a, y1 + b], [x0 + a, y0 + b], [x0, y0]]; p.forEach(([x, y], i) => (i ? sc.lineTo(px(x), py(y)) : sc.moveTo(px(x), py(y)))); sc.closePath(); sc.fill(); };
    for (const s of w.solids) if (s.room >= w.room - 1) slab(s.x0, s.y0, s.x1, s.y1, s.h * 1.1);
    for (let i = Math.max(0, w.room - 1); i <= Math.min(w.rooms.length - 1, w.room + 1); i++) { const T = topOf(i), d = w.rooms[i].door, h = 1.1; if (wallUp(w, i) > 0.5) { slab(-1, T - 0.3, d - 1.15, T + 0.3, h); slab(d + 1.15, T - 0.3, W + 1, T + 0.3, h); } }
    slab(-1, topOf(w.room + 1), IN - 0.02, topOf(w.room - 1), sx > 0 ? 0.9 : 0.01); if (sx < 0) slab(W - IN, topOf(w.room + 1), W + 1, topOf(w.room - 1), 0.9);
    for (const b of list) { const P = K[b.k]; if (b.k === 'letter') { if (!b.hit) { sc.save(); const g = b.tall * 1.12 * u, cx = px(b.x), cy = py(b.y); sc.transform(1, 0, -sx * 1.15, -sy * 1.15 - 0.0, cx, cy); sc.font = `900 ${g * 1.36}px ${font}`; sc.textAlign = 'center'; sc.textBaseline = 'alphabetic'; sc.scale(1, -1); sc.scale(1, -1); sc.fillText(b.c, 0, 0); sc.restore(); } else if (b.z > 0.12) long(b.x, b.y, 0.35, 0.1, b.z); continue; } if (b.k === 'box') { if (!b.hit) long(b.x, b.y, 0.16, 0.8); else long(b.x + Math.cos(b.fall) * 0.4, b.y + Math.sin(b.fall) * 0.4, 0.24, 0.12); continue; } long(b.x, b.y, (b.r ?? P.r) * 0.9, b.hit ? P.h * 0.5 : P.h, b.z); }
    const m = w.me; long(m.x, m.y, 0.36 * m.r / 0.55, 0.55, m.z); long(m.x - Math.cos(m.a) * 0.72, m.y - Math.sin(m.a) * 0.72, 0.22, 0.95, m.z);
    for (const s of w.stands) if (!s.taken) long(s.x, s.y, 0.4, 0.45);
    const R = w.rooms[w.room]; if (R.want && !R.want.got) long(R.want.x, R.want.y, 0.42, 0.6);
    const c = stage.ctx; c.save(); c.globalAlpha = L.sa; c.drawImage(shadowCanvas, 0, 0, stage.w, stage.h); c.restore();
  }
  const wallUp = (w, i) => { const to = i >= w.room ? 1 : 0.1; S.low[i] ??= to; return S.low[i]; };

  function wall(c, w, i) {                                    // the wall at the top of room i, with its door
    const T = topOf(i), R = w.rooms[i], L = LOOK[w.plan[i]], u = S.u, h = WALL * wallUp(w, i), d = R.door, next = w.plan[i + 1], y1 = Y(T + 0.3), up = h * lift * u, x0 = X(d - 1.15), x1 = X(d + 1.15);
    const part = (a, b) => { if (b <= a) return; rect(c, a, y1 - up, b - a, up, L.wall); rect(c, a, y1 - up * 0.12, b - a, up * 0.12, L.dark); rect(c, a, Y(T - 0.3) - up, b - a, 0.6 * u + 0.5, L.top); };
    part(-1, x0); part(x1, stage.w + 1);
    const o = S.open[i] = clamp((S.open[i] ?? 0) + ((R.open && (i === w.room || i < w.room) ? 1 : 0) - (S.open[i] ?? 0)) * 0.16, 0, 1), dw = (x1 - x0) / 2;
    if (o < 0.98 && i >= w.room) for (const s of [-1, 1]) { const a = s < 0 ? x0 - dw * o : x0 + dw + dw * o, e = a + dw; c.save(); c.beginPath(); c.rect(x0, y1 - up - u, x1 - x0, up + u * 1.2); c.clip(); rect(c, a, Y(T) - up, dw, up, '#9fc6cf'); rect(c, a, Y(T) - up, dw, 0.07 * u, '#d7dde0'); rect(c, s < 0 ? e - 0.05 * u : a, Y(T) - up, 0.05 * u, up, '#d7dde0'); poly(c, [[a + dw * 0.2, Y(T)], [a + dw * 0.55, Y(T) - up], [a + dw * 0.75, Y(T) - up], [a + dw * 0.4, Y(T)]], '#c2dfe5'); c.restore(); }
    if (h > 0.6) {
      for (const s of [x0, x1]) rect(c, s - (s === x0 ? 0.09 * u : 0), y1 - up, 0.09 * u, up, '#d7dde0');
      rect(c, x0 - 0.09 * u, Y(T + 0.3) - up - 0.02 * u, x1 - x0 + 0.18 * u, 0.36 * u, R.open ? '#1f9d5a' : L.dark);
      if (next) { c.fillStyle = '#ffffff'; c.font = `900 ${0.34 * u}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(DEPTS[next].name.toUpperCase(), (x0 + x1) / 2, Y(T + 0.3) - up + 0.17 * u, x1 - x0); }
      const free = d > W / 2 ? [0.5, d - 1.5] : [d + 1.5, W - 0.5];          // the department's own name on the longer wall
      if (free[1] - free[0] > 2 && i > 0) { c.fillStyle = shade(L.top, 0.55); c.font = `900 ${0.86 * u}px ${font}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(DEPTS[w.plan[i]].name.toUpperCase(), X(free[0]), y1 - up * 0.5, (free[1] - free[0]) * u); }
    }
  }

  function letter(c, b, L) {
    const u = S.u, g = b.tall * u, x = X(b.x), y = Y(b.y, b.z); c.font = `900 ${g * 1.36}px ${font}`; c.textAlign = 'center';
    if (!b.hit) {                                             // standing, it never changes: drawn once and kept
      const k = stage.dpr, key = `${b.c}/${Math.round(g * k)}`, pw = Math.ceil(g * 1.5 + 0.4 * u), ph = Math.ceil(g * 1.35 + 0.6 * u), foot = ph - 0.3 * u; let s = S.letters.get(key);
      if (!s) { s = doc.createElement('canvas'); s.width = pw * k; s.height = ph * k; const q = s.getContext('2d'), x0 = pw / 2; q.scale(k, k); q.font = `900 ${g * 1.36}px ${font}`; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.fillStyle = '#122a86'; for (let i = 24; i > 0; i--) q.fillText(b.c, x0 + (i / 24) * 0.13 * u, foot - (i / 24) * 0.3 * u); q.fillStyle = '#5f83f5'; q.fillText(b.c, x0 + 0.012 * u, foot - 0.035 * u); q.fillStyle = '#1d3fbf'; q.fillText(b.c, x0, foot); S.letters.set(key, s); if (S.letters.size > 40) S.letters.clear(); }
      c.drawImage(s, x - pw / 2, y + 0.16 * u - foot, pw, ph); return;
    }
    c.save(); c.translate(x, y); c.rotate(b.a); c.textBaseline = 'middle'; const q = b.z > 0.05 ? 0.2 : 0.12; c.fillStyle = '#122a86'; for (let i = 3; i > 0; i--) { const a = -b.a + Math.PI / 2; c.fillText(b.c, Math.cos(a) * q * u * i / 3, Math.sin(a) * q * u * i / 3); } c.fillStyle = '#2b50d6'; c.fillText(b.c, 0, 0); c.restore();
  }

  function thing(c, b, w, dt) {
    const u = S.u, x = X(b.x), y = Y(b.y, b.z);
    if (b.k === 'letter') { letter(c, b); return; }
    c.save(); c.translate(x, y);
    if (S.lit?.has(b.id)) c.translate(0, -0.1 * u * (0.7 + 0.3 * Math.sin(S.t * 9)));
    if (b.k === 'shopper') {
      const [coat, dark] = COATS[b.v % 5], v = Math.hypot(b.vx, b.vy); let a = v > 0.2 && !b.hit ? Math.atan2(b.vy, b.vx) : Math.PI / 2;
      if (b.hit) a = Math.PI / 2 + b.a * 3 + Math.sin(S.t * 3 + b.id) * 0.4; else if (has(w, 'radio') && !w.still) { a += Math.sin(S.t * 9 + b.id) * 1.2; c.translate(0, -Math.abs(Math.sin(S.t * 13)) * 0.12 * u); }
      person(c, u, { a, coat, dark, hair: ['#5a3a22', '#2a2220', '#b9793a', '#8d8d92', '#3b2a1a'][b.v], hat: b.hit ? null : [null, '#2f3743', null, '#8c1d2f', '#e0a11b'][b.v], skin: ['#e9b48f', '#8a5a3c', '#c98d63', '#f0c4a4', '#6f4630'][b.v], tall: 1.12, kick: v > 0.3 ? Math.sin(S.t * 16) : 0 });
      if (b.hit) for (let i = 0; i < 3; i++) { const q = S.t * 4 + (i / 3) * TAU; star(c, Math.cos(q) * 0.3 * u, -1.1 * u + Math.sin(q) * 0.1 * u, 0.07 * u, 5, '#ffcf1a', q, 0.45); }
    } else if (b.k === 'drum') { const kick = S.kick?.id === b.id ? S.kick.t : 0; THINGS.drum(c, u, { ...b, kick }, S.t); }
    else THINGS[b.k]?.(c, u, b, S.t);
    c.restore();
    if (b.lucky) { const q = Y(b.y, K[b.k].h + 0.62 + Math.sin(S.t * 4) * 0.06); star(c, x, q, 0.4 * u, 11, '#e8371c', S.t * 0.8, 0.8); c.fillStyle = '#ffffff'; c.font = `900 ${0.42 * u}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+1', x, q + 0.02 * u); }
  }

  function nan(c, w) {
    const u = S.u, m = w.me, r = m.r, aim = w.aim, v = Math.hypot(m.vx, m.vy); let a = m.a, off = 0;
    if (aim && w.still) { const l = Math.hypot(aim.x, aim.y); if (l > 0.12) { const to = Math.atan2(-aim.y, -aim.x); let d = to - S.face; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; S.face += d * 0.35; a = S.face; off = power(l) * 0.42; } else a = S.face; } else S.face = a;
    S.back += (off - S.back) * 0.4;
    const f = [Math.cos(a), Math.sin(a)], tremble = off > 0.36 ? Math.sin(S.t * 60) * 0.012 : 0, x = m.x - f[0] * S.back + tremble, y = m.y - f[1] * S.back, cx = X(x), cy = Y(y, m.z + (v > 1 && !m.z ? Math.abs(Math.sin(S.t * 31)) * 0.03 : 0));
    const k = r / 0.55, foot = -0.78 * Math.max(0.8, Math.min(k, 1.1)), hold = -0.57;
    S.neck = [x + f[0] * (foot + 0.05), y + f[1] * (foot + 0.05), m.z + 0.62];
    const drawNan = () => {
      c.save(); c.translate(cx + f[0] * foot * u, cy + f[1] * foot * u);
      const hand = (q) => [(f[0] * (hold * k - foot) - f[1] * q) * u, ((f[1] * (hold * k - foot) + f[0] * q) - 0.76 * lift) * u];
      const [hx, hy] = person(c, u, { a, coat: '#e8371c', dark: '#ae2410', hair: '#f7f7fb', hat: '#22314e', skin: '#f0c4a4', tall: 1, lean: S.back * 0.35 - (v > 2 ? 0.1 : 0), arms: [[...hand(0.24), 1], [...hand(-0.24), -1]].map(([p, q, s]) => [p, q, s]), bun: true, kick: v > 2 && !m.z ? Math.sin(S.t * 5) * 0.8 : 0 });
      ell(c, hx + 0.12 * u, hy - 0.2 * u, 0.055 * u, 0.055 * u, '#ffcf1a');
      c.restore();
    };
    const drawCart = () => {
      c.save(); c.translate(cx, cy);
      trolley(c, u, a, { r, wobble: v > 0.5 ? S.t : 0, bar: '#ffcf1a', fill: (at) => { w.items.forEach((it, i) => { const [p, q] = [[0.32, -0.08], [0.32, 0.12], [0.04, -0.13], [0.04, 0.14], [-0.2, 0]][i], g = at(p, q, 0.52), pop = S.takeAt?.id === it.id ? 1 + Math.sin(Math.min(1, S.takeAt.t * 3) * Math.PI) * 0.8 : 1; icon(c, it.id === 'egg' && it.hen ? 'hen' : it.id, g[0], g[1], u * 0.44 * pop); }); } });
      if (has(w, 'baguette')) for (const s of [-1, 1]) { const g = [(-f[1] * s) * 0.75 * u, (f[0] * s * 0.75 - 0.4) * u]; c.save(); c.translate(...g); c.rotate(Math.atan2(f[0], -f[1])); ell(c, 0, 0.03 * u, 0.5 * u, 0.13 * u, '#8f4f1c'); ell(c, 0, 0, 0.49 * u, 0.1 * u, '#dc9a45'); c.restore(); }
      if (has(w, 'balloon')) for (let i = 0; i < 1 + has(w, 'balloon'); i++) { const bx = (-0.2 + i * 0.35 + Math.sin(S.t * 2 + i) * 0.05 - m.vx * 0.012) * u, by = (-1.75 - i * 0.18 + m.vy * -0.006) * u; c.strokeStyle = '#3b4a66'; c.lineWidth = 0.025 * u; c.beginPath(); c.moveTo(0, -0.5 * u); c.lineTo(bx, by + 0.3 * u); c.stroke(); icon(c, 'balloon', bx, by, u * 0.95); }
      if (has(w, 'cola') && w.fizz) for (let i = 0; i < w.fizz * 3; i++) ell(c, Math.sin(S.t * 9 + i * 2) * 0.2 * u, (-0.7 - ((S.t * 1.4 + i * 0.17) % 0.5)) * u, 0.05 * u, 0.05 * u, '#f3dcc0');
      for (const s of w.stuck) { const q = s.a + a, d = r + 0.02; c.save(); c.translate(Math.cos(q) * d * u, Math.sin(q) * d * u - 0.15 * u); THINGS[s.k]?.(c, u * 0.92, { k: s.k, v: s.v, a: q, hit: false, x: 0 }, S.t); c.restore(); }
      c.restore();
    };
    if (f[1] > 0) { scarf(c); drawNan(); drawCart(); } else { drawCart(); drawNan(); scarf(c); }
  }
  function scarf(c) {
    const p = S.scarf, u = S.u; if (p.length < 2) return; c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let i = p.length - 1; i > 0; i--) { const a = p[i - 1], b = p[i]; c.strokeStyle = SCARVES[app.card.scarf ?? 'blue'][Math.floor(i / 2) % SCARVES[app.card.scarf ?? 'blue'].length]; c.lineWidth = 0.17 * u; c.beginPath(); c.moveTo(X(a[0]), Y(a[1], a[2])); c.lineTo(X(b[0]) + (X(b[0]) - X(a[0])) * 0.12, Y(b[1], b[2]) + (Y(b[1], b[2]) - Y(a[1], a[2])) * 0.12); c.stroke(); }
  }
  function moveScarf(w, dt) {
    const n = 5 + Math.min(30, Math.floor(w.chain * 0.55)), d = 0.17, p = S.scarf, k = S.neck ?? [w.me.x, w.me.y, 0.6];
    while (p.length < n) p.push(p.length ? [...p[p.length - 1]] : [...k]); if (p.length > n) p.length = Math.max(n, p.length - 1);
    p[0] = [...k];
    for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; b[2] += ((i < 3 ? k[2] - i * 0.06 : 0.22 + 0.14 * Math.sin(S.t * 7 - i * 0.7)) - b[2]) * Math.min(1, dt * 8); const wave = Math.sin(S.t * 8 - i * 0.8) * 0.5 * dt; b[0] += wave; b[1] += (w.still ? 0.4 : 0.1) * dt; const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; if (l > d) { b[0] = a[0] + (x / l) * d; b[1] = a[1] + (y / l) * d; } if (l > 6) p[i] = [...a]; }
  }

  function zones(c, w) {
    const u = S.u;
    for (const z of w.zones) {
      if (z.room > w.room + 1 || z.room < w.room - 1) continue;
      if (z.k === 'belt') { rect(c, X(z.x0), Y(z.y0), (z.x1 - z.x0) * u, (z.y1 - z.y0) * u, '#4a2314'); rect(c, X(z.x0), Y(z.y0) + 0.1 * u, (z.x1 - z.x0) * u, (z.y1 - z.y0 - 0.2) * u, '#6b3a24'); c.save(); c.beginPath(); c.rect(X(z.x0), Y(z.y0) + 0.1 * u, (z.x1 - z.x0) * u, (z.y1 - z.y0 - 0.2) * u); c.clip(); const run = (S.beltT ?? 0) * z.go, my = (z.y0 + z.y1) / 2; for (let x = z.x0 - 1.5 + ((run % 1) + 1) % 1; x < z.x1 + 1; x += 1) poly(c, [[X(x), Y(my - 0.45)], [X(x + 0.22), Y(my - 0.45)], [X(x + 0.22 + 0.4 * z.go), Y(my)], [X(x + 0.22), Y(my + 0.45)], [X(x), Y(my + 0.45)], [X(x + 0.4 * z.go), Y(my)]], '#e4ac7b'); c.restore(); }
      else if (z.k === 'wet') { ell(c, X(z.x), Y(z.y), z.r * u, z.r * u * 0.92, z.room % 2 ? '#7cc4cf' : '#8fd0d8'); ell(c, X(z.x + 0.06), Y(z.y + 0.06), z.r * u * 0.9, z.r * u * 0.82, '#5fb0bf'); ell(c, X(z.x - z.r * 0.35), Y(z.y - z.r * 0.4), z.r * u * 0.3, z.r * u * 0.12, '#d6f1f3', -0.4); }
      else if (z.k === 'foam') { for (let i = 0; i < 5; i++) { const a = i * 1.7 + z.x * 7; ell(c, X(z.x) + Math.cos(a) * z.r * 0.6 * u, Y(z.y) + Math.sin(a) * z.r * 0.6 * u, z.r * u * 0.5, z.r * u * 0.5, i % 2 ? '#ffffff' : '#e3f1fb'); } ell(c, X(z.x), Y(z.y), z.r * u * 0.6, z.r * u * 0.55, '#ffffff'); }
      else if (z.k === 'fire') { const g = Math.min(1, z.t * 2.5); ell(c, X(z.x), Y(z.y), z.r * u * 0.9, z.r * u * 0.6, 'rgba(60,20,10,.35)'); for (let i = 0; i < 3; i++) { const q = Math.sin(S.t * 13 + i * 2 + z.x * 5) * 0.1, x = X(z.x + (i - 1) * 0.2), h = (0.75 + q * 2 - Math.abs(i - 1) * 0.22) * g * u; c.fillStyle = '#f0521c'; c.beginPath(); c.moveTo(x - 0.17 * u, Y(z.y)); c.quadraticCurveTo(x - 0.16 * u, Y(z.y) - h * 0.5, x + q * u, Y(z.y) - h); c.quadraticCurveTo(x + 0.17 * u, Y(z.y) - h * 0.45, x + 0.17 * u, Y(z.y)); c.fill(); c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x - 0.09 * u, Y(z.y)); c.quadraticCurveTo(x - 0.08 * u, Y(z.y) - h * 0.3, x + q * 0.6 * u, Y(z.y) - h * 0.6); c.quadraticCurveTo(x + 0.1 * u, Y(z.y) - h * 0.3, x + 0.09 * u, Y(z.y)); c.fill(); } }
    }
  }

  /** The road a push would take: dots that shrink as she slows, a break at each wall. */
  function road(c, w, over) {
    if (!w.aim || !S.road?.length) return; const u = S.u, p = power(Math.hypot(w.aim.x, w.aim.y)), night = LOOK[w.plan[w.room]].night; let run = 0.7, last = [w.me.x, w.me.y];
    c.save(); if (over) c.globalAlpha = 0.45;
    for (let i = 0; i < S.road.length; i++) { const [x, y, hits] = S.road[i]; run += Math.hypot(x - last[0], y - last[1]); last = [x, y]; if (run < 0.62) continue; run = 0; const q = 1 - i / S.road.length, r = (0.08 + 0.1 * q) * (hits ? 0.7 : 1); if (!over) ell(c, X(x) + 0.03 * u, Y(y) + 0.04 * u, r * u, r * u, night ? 'rgba(0,0,0,.35)' : 'rgba(20,30,60,.25)'); ell(c, X(x), Y(y), r * u, r * u, hits ? (night ? '#ffb3a2' : '#f08a75') : night ? '#ffffff' : '#e8371c'); }
    const e = S.road[S.road.length - 1]; c.strokeStyle = night ? '#ffffff' : '#e8371c'; c.lineWidth = 0.07 * u; c.beginPath(); c.arc(X(e[0]), Y(e[1]), 0.34 * u, 0, TAU); c.stroke();
    c.restore();
  }

  function pedestal(c, x, y, col, dark) { const u = S.u, px = X(x), py = Y(y); ell(c, px, py, 0.44 * u, 0.44 * u, dark); rect(c, px - 0.44 * u, py - 0.26 * u, 0.88 * u, 0.26 * u, dark); ell(c, px, py - 0.26 * u, 0.44 * u, 0.44 * u, col); }
  function stand(c, s, w) {
    const u = S.u, gone = !s.open && !s.taken ? 1 : 0; if (s.taken) return; S.sink ??= {}; const k = S.sink[s.id] = clamp((S.sink[s.id] ?? 0) + (gone - (S.sink[s.id] ?? 0)) * 0.12, 0, 1); if (k > 0.97) return;
    c.save(); c.globalAlpha = 1 - k; pedestal(c, s.x, s.y, '#ffffff', '#9aa9ba'); const y = Y(s.y, 0.75 + Math.sin(S.t * 2.6 + s.x) * 0.05); icon(c, s.item, X(s.x), y, u * 0.98, Math.sin(S.t * 1.7 + s.x) * 0.06); c.restore();
  }
  function goal(c, w, R) {
    const g = R.want, u = S.u; if (!g || g.got) return; pedestal(c, g.x, g.y, '#e8b410', '#a87a06'); const y = Y(g.y, 0.92), q = 1 + Math.sin(S.t * 4) * 0.05;
    star(c, X(g.x), y, 0.86 * u * q, 13, '#ffcf1a', S.t * 0.35, 0.78); star(c, X(g.x), y, 0.68 * u * q, 13, '#fff3b8', S.t * 0.35, 0.84); wanted(c, g.k, X(g.x), y, u * 1.05);
    if (R.dept === 'tills') { const a = X(g.x), b = Y(g.y, 2.15); rect(c, a - 0.05 * u, b, 0.1 * u, 0.7 * u, '#c9d1d6'); rect(c, a - 1.35 * u, b - 0.62 * u, 2.7 * u, 0.72 * u, '#1f9d5a'); rect(c, a - 1.27 * u, b - 0.54 * u, 2.54 * u, 0.56 * u, '#27c06f'); c.fillStyle = '#ffffff'; c.font = `900 ${0.5 * u}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FIVE ITEMS OR FEWER', a, b - 0.25 * u, 2.4 * u); }
  }

  function fx(c, dt, w) {
    const u = S.u, k = w.aim && !w.still ? 0.12 : 1;
    for (const o of S.fx) {
      o.t += dt * k; const q = o.t / o.long; if (q >= 1) continue;
      if (o.vx !== undefined) { o.x += o.vx * dt * k; o.y += o.vy * dt * k; o.z += o.vz * dt * k; if (o.k === 'chip') { o.vz -= 12 * dt * k; if (o.z < 0) { o.z = 0; o.vz *= -0.4; o.vx *= 0.6; o.vy *= 0.6; } } else { o.vx *= 1 - 3.4 * dt * k; o.vy *= 1 - 3.4 * dt * k; } }
      const x = X(o.x), y = Y(o.y, o.z ?? 0);
      if (o.k === 'puff') ell(c, x, y, o.r * u * (1 - q * q) * 1.5, o.r * u * (1 - q * q) * 1.5, o.col);
      else if (o.k === 'chip') { c.save(); c.translate(x, y); c.rotate(o.a + o.t * 9); rect(c, -o.r * u, -o.r * u * 0.6, o.r * 2 * u, o.r * 1.2 * u, o.col); c.restore(); }
      else if (o.k === 'ring') { c.strokeStyle = o.col; c.lineWidth = o.w * u * (1 - q); c.beginPath(); c.arc(x, y, o.r * u * ease(q), 0, TAU); c.stroke(); }
      else if (o.k === 'pow') { const r = o.r * u * (0.6 + 0.5 * ease(q)); star(c, x, y, r, 9, o.col, o.a, 0.55); star(c, x, y, r * 0.6 * (1 - q * 0.4), 9, '#ffffff', o.a, 0.55); }
      else if (o.k === 'dash') { c.strokeStyle = '#ffffff'; c.lineWidth = 0.06 * u * (1 - q); c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(o.a) * q * o.r * u, y - Math.sin(o.a) * q * o.r * u); c.lineTo(x - Math.cos(o.a) * o.r * u * 1.4, y - Math.sin(o.a) * o.r * u * 1.4); c.stroke(); }
    }
    S.fx = S.fx.filter((o) => o.t < o.long);
  }

  function outside(c, w, L) {                                 // beyond the side walls: their tops, and on a wide screen the next aisles in the dark
    const u = S.u, a = X(IN - 0.02), b = X(W - IN + 0.02); rect(c, -1, 0, a + 1, stage.h, L.dark); rect(c, b, 0, stage.w - b + 1, stage.h, L.dark);
    rect(c, a - 0.3 * u, 0, 0.3 * u, stage.h, L.top); rect(c, b, 0, 0.3 * u, stage.h, L.top);
    if (S.ox > 90) for (const s of [-1, 1]) { const x0 = s < 0 ? a - 0.3 * u : b + 0.3 * u, room = s < 0 ? x0 : stage.w - x0; c.save(); c.beginPath(); c.rect(s < 0 ? 0 : x0, 0, room, stage.h); c.clip(); for (let i = 0; i * 2.6 * u < room; i++) { const x = s < 0 ? x0 - (i * 2.6 + 2.1) * u : x0 + (i * 2.6 + 0.9) * u; for (let j = Math.floor(S.cam / 4) - 1; Y(j * 4) < stage.h + 40; j++) { const y = Y(j * 4); rect(c, x, y, 1.2 * u, 3 * u, shade(L.dark, 0.09)); rect(c, x, y + 3 * u, 1.2 * u, 0.5 * u, shade(L.dark, -0.25)); for (let k = 0; k < 6; k++) for (const q of [0.3, 0.9]) ell(c, x + q * u, y + (0.27 + k * 0.49) * u, 0.18 * u, 0.18 * u, shade(L.dark, 0.17 + ((i + j + k) % 3) * 0.05)); } } c.restore(); }
  }

  const blank = () => { const rng = makeRng(`five-items/${S.titleSeed}`); return begin({ rng, n: app.numbers, options: { ...app.game.options, ...app.game.optionsFor?.(app) } }); };
  S.newTitle = () => { S.titleSeed = String(1 + Math.floor(app.env.performance.now()) % 99991); S.title = null; };

  function draw(world, alpha, app, dt) {
    S.t += dt; measure();
    let w = world; if (!w) { S.titleSeed ??= app.newSeed(); w = S.title ??= app.titleTrip?.() ?? blank(); }
    if (S.shown !== w) { S.shown = w; S.jump = !S.soft; S.soft = false; S.fx.length = 0; S.pops.length = 0; S.low = []; S.open = {}; S.scarf = []; S.face = w.me.a; S.neck = null; S.tally = null; S.gotAt = null; }
    const playing = app.screen === 'play' || !world; if (playing && !w.still && !w.aim) S.beltT = (S.beltT ?? 0) + dt * 1.1;
    if (S.lastScreen === 'loading') S.jump = true;
    aimCamera(w, playing || app.screen === 'title' ? dt : 0);
    for (const i of [w.room - 1, w.room, w.room + 1]) if (w.rooms[i]) { wallUp(w, i); S.low[i] += ((i >= w.room ? 1 : 0.1) - S.low[i]) * (app.hurrying ? 1 : Math.min(1, dt * 7)); }
    for (const k of ['starPop', 'fizz']) S[k] = Math.max(0, (S[k] ?? 0) - dt * 6); for (const k of ['kick', 'knockShelf']) if (S[k]) { S[k].t -= dt * 6; if (S[k].t < 0) S[k] = null; }
    if (S.takeAt) S.takeAt.t += dt; if (S.peck) { S.peck.t -= dt; if (S.peck.t < 0) S.peck = null; } if (S.gotAt) S.gotAt.t += dt; if (S.gift) S.gift.t += dt; if (S.tally) { S.tally.t += dt; if (S.tally.t > 1.6) S.tally = null; }
    // between two steps, things are where their speed takes them: smooth on a fast screen, and in the slow of an aim
    const ahead = w.still || w.stop > 0 ? 0 : (w.acc ?? 0) + (app.screen === 'play' ? alpha / 60 : 0) * (w.aim ? app.numbers.breath : 1), me = w.me, was = [me.x, me.y]; me.x += me.vx * ahead; me.y += me.vy * ahead;
    if (w.aim && power(Math.hypot(w.aim.x, w.aim.y)) > 0) { const p = power(Math.hypot(w.aim.x, w.aim.y)), v = app.numbers.push * (0.28 + 0.72 * p) * CARTS[w.cart].speed * (has(w, 'mints') && has(w, 'cola') ? 1.25 : 1), l = Math.hypot(w.aim.x, w.aim.y), key = `${w.aim.x.toFixed(3)}${w.aim.y.toFixed(3)}${was[0].toFixed(2)}${was[1].toFixed(2)}`; if (S.roadKey !== key) { S.roadKey = key; S.road = path(w, app.numbers, (-w.aim.x / l) * v, (-w.aim.y / l) * v, { bounces: 1, most: 190 }); S.lit = new Set(); for (let i = 0; i < S.road.length; i += 3) for (const b of w.b) if (!b.hit && b.room === w.room && Math.hypot(b.x - S.road[i][0], b.y - S.road[i][1]) < me.r + (b.r ?? K[b.k].r)) S.lit.add(b.id); } } else { S.road = null; S.roadKey = null; S.lit = null; }

    S.lastScreen = app.screen;
    const c = stage.begin(), u = S.u, dept = w.plan[w.room], L = LOOK[dept];
    rect(c, 0, 0, stage.w, stage.h, L.dark); c.save(); c.translate(S.sx, 0);
    for (let i = w.room + 1; i >= Math.max(0, w.room - 1); i--) if (w.rooms[i]) { const f = floorOf(w, i); c.drawImage(f, X(-0.1), Y(topOf(i) - 0.3), (W + 0.2) * u, (H + 0.6) * u); }
    if (w.room === 0) rect(c, 0, Y(0.3), stage.w, stage.h, '#8fa9b5');
    zones(c, w);
    const list = w.b.filter((b) => b.room >= w.room - 1 && b.room <= w.room + 1 && Y(b.y) > -80 && Y(b.y) < stage.h + 160);
    shadows(w, list, L);
    road(c, w, false);
    if (w.aim && !w.still) { c.save(); c.globalAlpha = S.hush = Math.min(0.32, (S.hush ?? 0) + dt * 2.6); rect(c, 0, 0, stage.w, stage.h, L.sh); c.restore(); road(c, w, false); } else S.hush = 0;
    // everything that stands, from far to near
    const all = list.map((b) => ({ y: b.y + (b.flat || (b.hit && b.k === 'letter') ? -0.6 : 0), f: () => { const k = b.hit || b.vx ? ahead : 0, x = b.x, y = b.y; b.x += b.vx * k; b.y += b.vy * k; thing(c, b, w); b.x = x; b.y = y; } }));
    for (const s of w.solids) if (s.room >= w.room - 1 && s.room <= w.room + 1) all.push({ y: s.y1 - 0.05, f: () => { const q = S.knockShelf?.id === s.id ? S.knockShelf : null; c.save(); c.translate(X(0) - (q ? q.nx * q.t * 0.07 * u : 0), Y(0) - (q ? q.ny * q.t * 0.07 * u : 0)); shelf(c, s, w.plan[s.room], u, S.beltT ?? 0); c.restore(); } });
    for (const s of w.stands) if (s.room >= w.room - 1 && s.room <= w.room + 1) all.push({ y: s.y, f: () => stand(c, s, w) });
    for (let i = Math.max(0, w.room - 1); i <= w.room + 1; i++) if (w.rooms[i]) { all.push({ y: topOf(i) + 0.3, f: () => wall(c, w, i) }); if (w.rooms[i].want) all.push({ y: w.rooms[i].want.y, f: () => goal(c, w, w.rooms[i]) }); }
    all.push({ y: me.y + (me.z > 0.6 ? 3 : 0.1), f: () => nan(c, w) });
    if (w.cat) all.push({ y: w.cat.y + 0.2, f: () => icon(c, 'cat', X(w.cat.x), Y(w.cat.y, 0.5), u * 1.1, Math.sin(S.t * 20) * 0.2) });
    if (w.items.some((i) => i.hen)) { const h = S.hen ??= { x: me.x, y: me.y }, to = S.peck ?? { x: me.x - Math.cos(me.a) * 1.5, y: me.y - Math.sin(me.a) * 1.5 }; const q = Math.min(1, dt * 14); h.x += (to.x - h.x) * q; h.y += (to.y - h.y) * q; all.push({ y: h.y, f: () => { ell(c, X(h.x), Y(h.y), 0.25 * u, 0.14 * u, 'rgba(20,30,60,.25)'); icon(c, 'hen', X(h.x), Y(h.y, 0.4 + Math.abs(Math.sin(S.t * 16)) * (w.still ? 0 : 0.2)), u * 0.85); } }); }
    all.sort((p, q) => p.y - q.y); for (const o of all) o.f();
    outside(c, w, L);
    if (w.aim && w.still) road(c, w, true);
    for (const s of w.shots) if (s.t > 0) { const q = s.t / s.long, x = s.x0 + (s.x1 - s.x0) * q, y = s.y0 + (s.y1 - s.y0) * q, z = Math.sin(q * Math.PI) * 3; icon(c, 'fireworks', X(x), Y(y, z), u * 0.9, Math.atan2(s.y1 - s.y0, s.x1 - s.x0) + Math.PI / 2 - 0.35); if (Math.random() < 0.7) add({ k: 'puff', x, y, z, vx: 0, vy: 0.5, vz: 0, r: 0.12, col: '#ffe9a8', long: 0.35 }); }
    for (const o of S.chuck) { o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.t < 0.9) { c.save(); c.globalAlpha = 1 - (o.t / 0.9) ** 3; icon(c, o.id, X(o.x), Y(o.y, 0.6 + 4 * o.t * (0.9 - o.t)), u * 0.9, o.t * 8); c.restore(); } } S.chuck = S.chuck.filter((o) => o.t < 0.9);
    fx(c, dt, w);
    if (S.shutAt !== null && S.shutAt !== undefined && w.done && !w.done.won) { c.save(); c.globalAlpha = Math.min(3, Math.floor((S.t - S.shutAt) / 0.28)) * 0.17; rect(c, -9, 0, stage.w + 18, stage.h, '#0c1a2a'); c.restore(); }
    if (S.wonAt && w.done?.won && Math.random() < dt * 16) { const cols = ['#ffcf1a', '#ffffff', '#e8371c', '#7fd4ff']; chips(me.x + (Math.random() - 0.5) * 6, me.y + (Math.random() - 0.7) * 5, 8, 4, cols, 1.5, 1.3); }
    c.restore();
    if (playing) moveScarf(w, dt);
    me.x = was[0]; me.y = was[1];
    if (app.screen === 'play' && !app.demo) squeak(w);
    app.music?.(w, dt);
  }
  function squeak(w) { const v = Math.hypot(w.me.vx, w.me.vy) * (w.aim && !w.still ? 0.15 : 1); app.sound.hold('wheel', { gain: v > 0.6 && !w.me.z ? Math.min(0.16, 0.03 + v * 0.008) : 0, v }); app.sound.hold('roll', { gain: v > 0.6 && !w.me.z ? Math.min(0.15, v * 0.01) : 0, from: 200 + v * 46 }); }

  return { on, draw, S, begin(w) { S.notes = []; S.used = false; S.hen = null; S.sink = {}; S.gift = null; S.wonAt = null; S.shutAt = null; if (S.title && app.fromTitle) { S.soft = true; app.fromTitle = false; } S.title = null; }, stepped() {}, settle(app) { if (app.screen === 'over') { app.paint(0); app.printed = 1; app.paint(0); } }, hero: () => ({ x: X(app.match?.world.me.x ?? 0), y: Y(app.match?.world.me.y ?? 0) }) };
}
