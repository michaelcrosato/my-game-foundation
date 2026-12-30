// The show: paints the world and answers its events. It never changes the rules.
import { W, H, IN, K, DEPTS, MEETS, MEET_SAYS, ITEMS, CARTS, LAYOUTS } from './goods.js';
import { begin, path, power, topOf, has, onGlass } from './rules.js';
import { peep } from './faces.js';
import { LOOK, floor, shelf } from './places.js';
import { THINGS, trolley, person, icon, wanted, ell, poly, rect, star, shade, lift, COATS } from './paint.js';
import { sounds } from './sounds.js';
import { Card } from './card.js';
import { makeRng } from '../../base/rng.js';
import { face as f9 } from './type/sofia-sans-extra-condensed-900.js';
import { face as f7 } from './type/sofia-sans-extra-condensed-700.js';

const TAU = Math.PI * 2, WALL = 1.25, LOW = 0.62, BIG = 1.22, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PEEP = { pineapple: [0.12, 1], gateau: [0.2, 0.8], pears: [0.06, 0.62], cone: [-0.2, 0.75], lobster: [0, 0.75], robot: [-0.2, 0.95], flower: [-0.13, 0.75], till: [-0.21, 0.8] };   // where the face of a wanted thing sits, and how big
const FOLK = [{ hair: '#5a3a22', skin: '#e9b48f', style: 'bob' }, { hair: '#2a2220', skin: '#8a5a3c', style: 'short', hat: '#2f3743' }, { hair: '#b9793a', skin: '#d9a57c', style: 'long' }, { hair: '#8d8d92', skin: '#f3c9a9', style: 'bald', hat: '#8c1d2f' }, { hair: '#241812', skin: '#6f4630', style: 'bob' }];
const SCARVES = { blue: ['#1d3fbf', '#ffffff'], gold: ['#f0a31c', '#fff3b8'], rainbow: ['#e23d2e', '#ff9a1f', '#f5d21c', '#24a05a', '#2766c9', '#8f4fc0'] };
const ease = (x) => 1 - (1 - x) ** 3;

export async function make(app, stage, tell) {
  await tell('Putting the lights on', 0.3);
  await app.pane.useFace(f9, 'sans-serif'); await app.pane.useFace(f7, 'sans-serif');
  const font = app.pane.font, doc = app.env.document;
  sounds(app);
  const S = { u: 40, ox: 0, oy: 0, cam: 0, shake: 0, t: 0, fx: [], pops: [], notes: [], scarf: [], floors: new Map(), prev: null, title: null, lean: 0, back: 0, low: [], starPop: 0, chain: 0, chainOld: 0, hush: 0, lastDept: 'door', open: {}, seen: null, letters: new Map(), hopT: 0, chuck: [], dull: new Map(), lying: new Map(), big: 1, drop: 0, rest: 0, oof: 0, mood: 'calm', look: [0, 0], sure: null, X0: 0, X1: 0 };
  app.look = S; app.card = new Card(app);
  S.met = (id) => { if (!app.demo) app.card.met(id); };
  const shadowCanvas = doc.createElement('canvas'), sc = shadowCanvas.getContext('2d');

  // ---- where things are on the screen ----
  function measure(w) {
    const p = app.pane, I = p.inner, safe = p.safe, up = S.up = p.h > p.w * 1.1, side = p.place === 'phone-side', wide = S.wide = !!w.wide, title = app.screen === 'title';
    S.bar = up ? { x: 0, y: 0, w: stage.w, h: safe.t + 96 } : { x: 0, y: 0, w: 0, h: 0 }; S.follow = false; S.top = S.bar.h;
    if (wide) {                                               // the shop runs across, and everything there is to read stands in a column beside it
      const over = WALL * lift + 0.08, tall = W + over, room = stage.h - S.top, least = up ? 0 : I.x + Math.max(150, stage.w * 0.17) + 10; S.over = over;
      S.u = Math.min(room / tall, (stage.w - least) / (H + 0.62)); S.right = up ? stage.w : Math.max(I.r + 0.3 * S.u, stage.w - 0.6 * S.u); if (!up && S.right > stage.w) S.right = stage.w;
      S.left = S.right - (H + 0.62) * S.u; S.oy0 = S.top + (room - tall * S.u) / 2 + over * S.u; S.col = up ? null : { x: I.x, y: I.y, w: S.left - I.x - 14, b: I.b }; S.fits = H; return;
    }
    const top = S.bar.h, tall = H + 0.4 + WALL * lift, room = stage.h - top;
    let u = Math.min(stage.w / W, room / tall);
    if (title && !up) u = Math.min(stage.w * 0.4 / W, stage.h / 13.6);
    else if (side) { u = Math.max(u, Math.min(40, stage.w * 0.5 / W)); S.follow = true; }
    S.u = u; S.x0 = (stage.w - W * u) / 2; if (side && title) S.x0 = stage.w * 0.3 - W * u / 2; S.view = room; S.fits = room / u; S.col = up ? null : { x: I.x, y: I.y, w: S.x0 - 0.1 * u - I.x - 14, b: I.b };
  }
  const X = (x) => S.ox + x * S.u, Y = (y, z = 0) => S.oy + y * S.u - z * lift * S.u;
  S.X = X; S.Y = Y;
  /** The world as it stands on the screen. On a wide one the shop has turned a quarter: on through it is to the right. */
  const quarter = (b) => { const o = { ...b, x: -b.y, y: b.x }; if (b.vx !== undefined) { o.vx = -b.vy; o.vy = b.vx; } if (b.a !== undefined) o.a = b.a + Math.PI / 2; if (b.fall !== undefined) o.fall = b.fall + Math.PI / 2; return o; };
  const slab4 = (s) => ({ ...s, x0: -s.y1, x1: -s.y0, y0: s.x0, y1: s.x1 });
  function onScreen(w) {
    if (!w.wide) return w; const near = (o) => o.room >= w.room - 1;
    return { ...w, me: quarter(w.me), b: w.b.map(quarter), solids: w.solids.filter(near).map(slab4), zones: w.zones.map((z) => (z.k === 'belt' ? slab4(z) : quarter(z))), stands: w.stands.map(quarter), cat: w.cat ? { ...w.cat, x: -w.cat.y, y: w.cat.x } : null,
      rooms: w.rooms.map((r) => (r?.want ? { ...r, want: quarter(r.want) } : r)), shots: w.shots.map((q) => ({ ...q, x0: -q.y0, y0: q.x0, x1: -q.y1, y1: q.x1 })), aim: w.aim ? (([x, y]) => ({ ...w.aim, x, y }))(onGlass(w, w.aim.x, w.aim.y)) : null };
  }
  const turnEvent = (e) => { if (!S.wide || !e) return e; const o = { ...e }; if (e.x !== undefined && e.y !== undefined) { o.x = -e.y; o.y = e.x; } if (e.nx !== undefined) { o.nx = -e.ny; o.ny = e.nx; } if (typeof e.a === 'number') o.a = e.a + Math.PI / 2; return o; };
  function aimCamera(w, dt) {
    const at = w.room, menu = app.screen === 'title', shake = S.shake > 0 ? S.shake * S.u * 0.12 : 0, sx = Math.cos(S.t * 83) * shake, sy = Math.sin(S.t * 71) * shake; S.shake = Math.max(0, S.shake - dt * 3.4); S.sx = sx;
    const follow = (to, k) => { if (S.jump || app.hurrying) { S.cam = to; S.jump = false; } else S.cam += (to - S.cam) * (1 - Math.exp(-dt * k)); };
    if (S.wide) { follow((at + 1) * H + 0.31, 5); S.ox = S.right - S.cam * S.u; S.oy = S.oy0 + sy; return; }
    const T = topOf(at), full = H + 0.4 + WALL * lift, up = S.up; S.ox = S.x0;
    let top = T - WALL * lift - 0.35;                         // the world's y at the top of the view
    if (S.fits > full) top -= (S.fits - full) * 0.35;
    if (S.follow && S.fits < full) { const y = w.me.y - S.fits * (w.aim ? 0.72 : 0.62); top = clamp(y, T - WALL * lift - 0.35, T + H + 0.3 - S.fits); }
    top -= S.top / S.u;
    if (menu) top = up ? (w.room ? T + H - 0.75 - (stage.h - app.pane.safe.b - 172) / S.u : T + 1.75 - (app.pane.safe.t + 6) / S.u) : T + H + 0.2 - stage.h / S.u;       // the name, Nan, and under them the menu
    follow(top, S.follow ? 6 : 4.2); S.oy = -S.cam * S.u + sy;
  }
  const floorOf = (w, i) => {
    const dept = w.plan[i], px = Math.round(S.u * stage.dpr), key = `${dept}/${px}/${i % 3}/${w.wide ? 1 : 0}`;
    let f = S.floors.get(key);
    if (!f) { const a = w.wide ? H : W, b = w.wide ? W : H; f = doc.createElement('canvas'); f.width = Math.ceil((a + 0.2) * px); f.height = Math.ceil((b + 0.6) * px); const c = f.getContext('2d'); c.scale(px, px); c.translate(0.1, 0.3); floor(c, dept, DEPTS[dept].name, font, w.rooms[i], i, a, b); if (S.floors.size > 5) S.floors.delete(S.floors.keys().next().value); S.floors.set(key, f); }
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
    bump(e) { puff(e.x, e.y, Math.min(7, e.v * 0.5), 0.8, '#ffffff', 0.35); jolt(Math.min(0.7, e.v * 0.045)); if (e.v > 5) { buzz(10); S.oof = 1; } if (e.soft) ring(e.x, e.y, 1, '#9cc3dd', 0.25); S.knockShelf = { id: e.id, t: 1, nx: e.nx, ny: e.ny }; },
    knock() {},
    got(e) { S.gotAt = { k: e.k, x: e.x, y: e.y, t: 0 }; ring(e.x, e.y, 2.4, '#ffcf1a', 0.5, 0.2); chips(e.x, e.y, 16, 5, ['#ffcf1a', '#ffffff', '#e8371c'], 0.6, 0.9); buzz([15, 30, 25]); jolt(0.4); if (!e.last) note({ kind: 'main', words: 'Got it', more: `${['', 'One more push', 'Two more pushes', 'Three more pushes'][e.more] ?? 'More pushes'}. Now the door!`, long: 1.6 }); },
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
    settled(e) {
      if (e.chain >= 5) S.tally = { chain: e.chain, pot: e.pot, times: e.times, why: e.why, x: e.x, y: e.y, t: 0 }; if (app.demo || app.hurrying || !e.chain) return; const w = app.match?.world, R = w?.rooms[w.room];
      if (e.times === 1 && e.chain >= 14 && R?.want && !R.want.got) note({ kind: 'nan', words: ['What a mess!', 'Oh, the noise!', 'Dear me!'][w.pushed % 3], more: `With ${DEPTS[w.plan[w.room]].wants} in the same roll, it's worth three times that`, long: 3.4 });
    },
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
    if (S.wide) { for (const i of [w.room - 1, w.room]) if (w.rooms[i]) { const x = (i + 1) * H, d = w.rooms[i].door; slab(x - 0.3, 0, x + 0.3, d - 1.15, LOW); slab(x - 0.3, d + 1.15, x + 0.3, W, LOW); } slab((w.room - 1) * H, -2, (w.room + 2) * H, 0.28, 1); }
    else {
      for (let i = Math.max(0, w.room - 1); i <= Math.min(w.rooms.length - 1, w.room + 1); i++) { const T = topOf(i), d = w.rooms[i].door, h = 1.1; if (wallUp(w, i) > 0.5) { slab(-1, T - 0.3, d - 1.15, T + 0.3, h); slab(d + 1.15, T - 0.3, W + 1, T + 0.3, h); } }
      slab(-1, topOf(w.room + 1), IN - 0.02, topOf(w.room - 1), sx > 0 ? 0.9 : 0.01); if (sx < 0) slab(W - IN, topOf(w.room + 1), W + 1, topOf(w.room - 1), 0.9);
    }
    for (const b of list) { const P = K[b.k]; if ((S.dull.get(b.id) ?? 0) > 0.6) continue; if (b.k === 'letter') { if (!b.hit) { sc.save(); const g = b.tall * 1.12 * u, cx = px(b.x), cy = py(b.y); sc.transform(1, 0, -sx * 1.15, -sy * 1.15 - 0.0, cx, cy); sc.font = `900 ${g * 1.36}px ${font}`; sc.textAlign = 'center'; sc.textBaseline = 'alphabetic'; sc.scale(1, -1); sc.scale(1, -1); sc.fillText(b.c, 0, 0); sc.restore(); } else if (b.z > 0.12) long(b.x, b.y, 0.35, 0.1, b.z); continue; } if (b.k === 'box') { if (!b.hit) long(b.x, b.y, 0.16, 0.8); else long(b.x + Math.cos(b.fall) * 0.4, b.y + Math.sin(b.fall) * 0.4, 0.24, 0.12); continue; } long(b.x, b.y, (b.r ?? P.r) * 0.9, b.hit ? P.h * 0.5 : P.h, b.z); }
    const m = w.me, g = S.big * BIG, fa = S.face ?? m.a, my = m.y + S.drop; long(m.x, my, 0.36 * g * m.r / 0.55, 0.5 * g, m.z); long(m.x - Math.cos(fa) * 0.72 * g, my - Math.sin(fa) * 0.72 * g, 0.24 * g, 0.95 * g, m.z);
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

  /** The same shop turned a quarter: a long wall at the back with the department's name on it, and low walls with a door between departments. */
  function backWall(c, w, i) {
    const u = S.u, L = LOOK[w.plan[i]], a = X(i * H), b = X((i + 1) * H), up = WALL * lift * u, foot = Y(0.3); if (b < S.left - 2 || a > stage.w) return;
    rect(c, a - 0.5, foot - up, b - a + 1, up, L.wall); rect(c, a - 0.5, foot - up * 0.13, b - a + 1, up * 0.13, L.dark); rect(c, a - 0.5, foot - up - 0.38 * u, b - a + 1, 0.38 * u + 0.5, L.top); rect(c, a - 0.5, 0, b - a + 1, Math.max(0, foot - up - 0.38 * u), L.dark);
    c.fillStyle = shade(L.top, 0.6); c.font = `900 ${0.92 * u}px ${font}`; c.textBaseline = 'middle'; c.textAlign = 'left'; if (i) c.fillText(DEPTS[w.plan[i]].name.toUpperCase(), a + 0.8 * u, foot - up * 0.53);
    const next = w.plan[i + 1]; if (next) { const R = w.rooms[i], s = 0.62 * u; c.font = `900 ${s}px ${font}`; const words = `TO ${DEPTS[next].name.toUpperCase().replace('THE ', '')}`, wd = c.measureText(words).width + 1.15 * u, x = b - wd - 0.55 * u, y = foot - up * 0.86; rect(c, x, y, wd, up * 0.68, R?.open ? '#1f9d5a' : L.dark); c.fillStyle = R?.open ? '#ffffff' : shade(L.top, 0.55); c.fillText(words, x + 0.2 * u, y + up * 0.36); poly(c, [[x + wd - 0.72 * u, y + up * 0.18], [x + wd - 0.2 * u, y + up * 0.34], [x + wd - 0.72 * u, y + up * 0.5]], c.fillStyle); }
  }
  function crossWall(c, w, i, near) {
    const u = S.u, L = LOOK[w.plan[i]], x = X((i + 1) * H), d = w.rooms[i].door, up = LOW * lift * u, a = near ? d + 1.15 : 0.3, b = near ? W + 1 : d - 1.15;
    if (near) { const o = S.open[i] = clamp((S.open[i] ?? 0) + ((w.rooms[i].open && i >= w.room ? 1 : 0) - (S.open[i] ?? 0)) * 0.16, 0, 1), half = 1.15 * (1 - o); if (half > 0.03) for (const [p, q] of [[d - 1.15, d - 1.15 + half], [d + 1.15 - half, d + 1.15]]) { rect(c, x - 0.1 * u, Y(p) - up, 0.2 * u, (q - p) * u + up, '#8fbac6'); rect(c, x - 0.1 * u, Y(p) - up, 0.2 * u, (q - p) * u, '#d3ecf2'); rect(c, x - 0.1 * u, Y(q) - up - 0.05 * u, 0.2 * u, 0.05 * u, '#ffffff'); } }
    rect(c, x - 0.3 * u, Y(a) - up, 0.6 * u, (b - a) * u, L.top); rect(c, x - 0.3 * u, Y(b) - up, 0.6 * u, up, L.wall); rect(c, x - 0.3 * u, Y(b) - up * 0.16, 0.6 * u, up * 0.16, L.dark); if (w.rooms[i].open) rect(c, x - 0.3 * u, Y(near ? a : b) - up - (near ? 0 : 0.1 * u), 0.6 * u, 0.1 * u, '#2fc274');
  }
  /** Three arrows on the floor, running for the open door. */
  function wayOut(c, w) {
    const R = w.rooms[w.room]; if (!R.open || !w.room || w.done || app.screen === 'title') return; const u = S.u, T = topOf(w.room), night = LOOK[w.plan[w.room]].night; c.save(); c.translate(...(S.wide ? [X(-T), Y(R.door)] : [X(R.door), Y(T)])); if (S.wide) c.rotate(Math.PI / 2);
    for (let i = 0; i < 3; i++) { const q = (S.t * 1.6 + i * 0.33) % 1; c.globalAlpha = 0.95 * (0.35 + 0.65 * Math.max(0, Math.sin(q * Math.PI))); const y = (0.75 + (2 - i) * 0.62) * u; c.fillStyle = night ? '#4fe39a' : '#1f9d5a'; c.beginPath(); c.moveTo(0, y - 0.32 * u); c.lineTo(0.62 * u, y + 0.2 * u); c.lineTo(0.62 * u, y + 0.52 * u); c.lineTo(0, y); c.lineTo(-0.62 * u, y + 0.52 * u); c.lineTo(-0.62 * u, y + 0.2 * u); c.closePath(); c.fill(); } c.restore();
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
    let d = S.dull.get(b.id) ?? 0; if (b.hit && b.k !== 'shopper' && !b.life) { const still = w.still || Math.hypot(b.vx, b.vy) < 1.6; if (still) { d = app.hurrying ? 1 : Math.min(1, d + dt * 2.2); S.dull.set(b.id, d); } }   // what has been hit has had its turn: it goes quiet, and what still counts stands out
    if (d > 0 && !b.vx && !b.vy && b.k !== 'letter') {          // it lies there until the end: drawn once, and laid down pale as one picture
      const pw = 2.2 * u, key = `${b.id}/${Math.round(u * 8)}`; let q = S.lying.get(key); if (!q) { if (S.lying.size > 260) S.lying.clear(); q = doc.createElement('canvas'); const k = stage.dpr; q.width = q.height = Math.ceil(pw * k); const g = q.getContext('2d'); g.scale(k, k); g.translate(pw / 2, pw / 2); THINGS[b.k]?.(g, u * (b.k === 'cart' ? 1.08 : b.k === 'box' ? 1.06 : 1.15), b, 0); S.lying.set(key, q); }
      c.save(); c.globalAlpha *= 1 - d * 0.66; c.drawImage(q, x - pw / 2, y - pw / 2, pw, pw); c.restore(); return;
    }
    c.save(); c.globalAlpha *= 1 - d * (b.k === 'letter' ? 0.5 : 0.66); if (b.k === 'letter') { letter(c, b); c.restore(); return; }
    c.translate(x, y);
    if (S.lit?.has(b.id)) c.translate(0, -0.1 * u * (0.7 + 0.3 * Math.sin(S.t * 9)));
    if (b.k === 'shopper') {
      const [coat, dark] = COATS[b.v % 5], v = Math.hypot(b.vx, b.vy), m = w.me, dx = m.x - b.x, dy = m.y - b.y, far = Math.hypot(dx, dy) || 1, sees = !w.still && far < 4.5; let a = v > 0.2 && !b.hit ? Math.atan2(b.vy, b.vx) : Math.PI / 2;
      if (b.hit) a = Math.PI / 2 + Math.sin(S.t * 3 + b.id) * 0.4; else if (has(w, 'radio') && !w.still) { a += Math.sin(S.t * 9 + b.id) * 0.8; c.translate(0, -Math.abs(Math.sin(S.t * 13)) * 0.12 * u); }
      person(c, u * 1.2, { a, coat, dark, ...FOLK[b.v % 5], tall: 1.06, kick: v > 0.3 ? Math.sin(S.t * 16) : 0, face: { mood: b.hit ? 'dizzy' : sees && !w.still ? 'oh' : has(w, 'kipper') && far < 4 ? 'cross' : 'calm', look: [clamp(dx / 3, -1, 1), clamp(dy / 3, -1, 1)], blink: (S.t * 0.9 + b.id * 0.37) % 3.1 < 0.12, turn: b.hit || w.still || sees ? [clamp(dx / 5, -0.6, 0.6), 1] : [Math.cos(a) * 0.8, 1], t: S.t + b.id } });
      if (b.hit) for (let i = 0; i < 3; i++) { const q = S.t * 4 + (i / 3) * TAU; star(c, Math.cos(q) * 0.42 * u, -1.62 * u + Math.sin(q) * 0.12 * u, 0.09 * u, 5, '#ffcf1a', q, 0.45); }
    } else if (b.k === 'drum') { const kick = S.kick?.id === b.id ? S.kick.t : 0; THINGS.drum(c, u, { ...b, kick }, S.t); }
    else THINGS[b.k]?.(c, u * (b.k === 'cart' ? 1.08 : b.k === 'box' ? 1.06 : 1.15), b, S.t);
    c.restore();
    if (b.lucky) { const q = Y(b.y, K[b.k].h + 0.62 + Math.sin(S.t * 4) * 0.06); star(c, x, q, 0.4 * u, 11, '#e8371c', S.t * 0.8, 0.8); c.fillStyle = '#ffffff'; c.font = `900 ${0.42 * u}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+1', x, q + 0.02 * u); }
  }

  /** What she feels, and where she looks. It shows in the shop and in the window beside her pushes. */
  function feel(w, dt) {
    const m = w.me, v = Math.hypot(m.vx, m.vy), l = w.aim ? Math.hypot(w.aim.x, w.aim.y) : 0, R = w.rooms[w.room], want = R.want && !R.want.got ? R.want : null; S.oof = Math.max(0, S.oof - dt * 2.4); S.rest = w.still && !w.aim && !w.done ? S.rest + dt : 0;
    const menu = app.screen === 'title', near = want && Math.hypot(want.x - m.x, want.y - m.y) < 3;
    S.mood = w.done ? (w.done.won ? 'whee' : 'sad') : menu ? (S.t % 7 > 5.6 ? 'whee' : 'glad') : w.aim && l > 0.16 ? (S.sure ? 'sly' : 'calm') : S.oof > 0.25 ? 'grit' : S.gotAt && S.gotAt.t < 1.6 ? 'whee' : m.z > 0.25 || v > 6 ? 'whee' : v > 0.6 ? (near ? 'oh' : 'glad') : S.rest > 14 ? 'sleep' : w.pushes <= 1 && w.room && !w.free ? 'worry' : 'calm';
    let to = [0, 0.1]; if (menu) to = [Math.sin(S.t * 0.9) * 0.5, -0.1]; else if (w.aim && l > 0.16) to = [-w.aim.x / l, -w.aim.y / l]; else if (v > 0.6) to = [m.vx / v, m.vy / v]; else if (S.rest > 0.4) { const goal = want ?? (R.open ? (S.wide ? { x: -topOf(w.room), y: R.door } : { x: R.door, y: topOf(w.room) }) : null); if (goal && S.rest % 4 < 1.8) { const g = Math.hypot(goal.x - m.x, goal.y - m.y) || 1; to = [(goal.x - m.x) / g, (goal.y - m.y) / g]; } }
    const k = Math.min(1, dt * 14); S.look = [S.look[0] + (to[0] - S.look[0]) * k, S.look[1] + (to[1] - S.look[1]) * k]; S.blink = (S.t + 1.7) % 3.4 < 0.13 || (S.t + 2.9) % 7.1 < 0.12;
  }
  S.how = () => ({ mood: S.mood, look: S.look, blink: S.blink, t: S.t });
  function nan(c, w) {
    const m = w.me, r = m.r, aim = w.aim, v = Math.hypot(m.vx, m.vy), g = BIG * S.big, u0 = S.u, u = u0 * g; let a = m.a, off = 0;
    S.face ??= S.pose ? 1.05 : m.a; const swing = (to, k) => { let d = to - S.face; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; S.face += d * k; };
    if (S.pose) { swing(1.05, 0.2); a = S.face; } else if (aim && w.still) { const l = Math.hypot(aim.x, aim.y); if (l > 0.12) { swing(Math.atan2(-aim.y, -aim.x), 0.35); off = power(l) * 0.42; } a = S.face; } else if (w.still && S.big > 1.02) { swing(m.a, 0.22); a = S.face; } else S.face = a;
    S.back += (off - S.back) * 0.4;
    const f = [Math.cos(a), Math.sin(a)], tremble = off > 0.36 ? Math.sin(S.t * 60) * 0.012 : 0, x = m.x - f[0] * S.back + tremble, y = m.y - f[1] * S.back + S.drop, cx = X(x), cy = Y(y, m.z + (v > 1 && !m.z ? Math.abs(Math.sin(S.t * 31)) * 0.03 : 0));
    const k = r / 0.55, foot = -0.86 * Math.max(0.8, Math.min(k, 1.1)), hold = -0.57;
    // standing still she turns round to us; on the way she looks where she's going, and over her shoulder at what she has done
    const facing = S.pose || (w.still && !(aim && Math.hypot(aim.x, aim.y) > 0.16)) || w.done ? [S.look[0] * 0.5, 1] : f[1] < -0.2 && v < 5 && v > 0.5 ? [f[0] * 0.6, 0.6] : f; S.turn ??= [0, 1]; S.turn = [S.turn[0] + (facing[0] - S.turn[0]) * 0.22, S.turn[1] + (facing[1] - S.turn[1]) * 0.22];
    S.neck = [x + f[0] * (foot + 0.05) * g, y + f[1] * (foot + 0.05) * g, m.z + 0.62 * g];
    const drawNan = () => {
      c.save(); c.translate(cx + f[0] * foot * u, cy + f[1] * foot * u);
      const hand = (q) => [(f[0] * (hold * k - foot) - f[1] * q) * u, ((f[1] * (hold * k - foot) + f[0] * q) - 0.76 * lift) * u];
      person(c, u, { a, coat: '#e8371c', dark: '#ae2410', tall: 1, lean: S.back * 0.35 - (v > 2 ? 0.1 : 0), arms: [[...hand(0.24), 1], [...hand(-0.24), -1]].map(([p, q, s]) => [p, q, s]), nan: true, big: 1 + clamp((S.big - 1) * 0.5, 0, 0.5), face: { ...S.how(), turn: S.turn }, kick: v > 2 && !m.z ? Math.sin(S.t * 5) * 0.8 : 0 });
      if (S.mood === 'sleep') { c.fillStyle = '#ffffff'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const q = (S.t * 0.4 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.font = `900 ${(0.24 + q * 0.2) * u}px ${font}`; c.fillText('Z', (0.4 + q * 0.4) * u, (-1.3 - q * 0.8) * u); } }
      c.restore();
    };
    const drawCart = () => {
      c.save(); c.translate(cx, cy);
      trolley(c, u, a, { r, wobble: v > 0.5 ? S.t : 0, bar: '#ffcf1a', fill: (at) => { if (S.pose || (S.big > 1.3 && !w.items.length)) for (const [id, p, q, s, z] of [['baguette', 0.02, 0.2, 0.8, 0.95], ['melon', 0.42, -0.12, 0.5, 0.62], ['cat', 0.05, -0.05, 0.62, 0.86], ['popcorn', 0.42, 0.14, 0.46, 0.66]]) { const g = at(p, q, z); icon(c, id, g[0], g[1] + Math.sin(S.t * 2.4 + p * 9) * 0.012 * u, u * s); } w.items.forEach((it, i) => { const [p, q] = [[0.32, -0.08], [0.32, 0.12], [0.04, -0.13], [0.04, 0.14], [-0.2, 0]][i], g = at(p, q, 0.52), pop = S.takeAt?.id === it.id ? 1 + Math.sin(Math.min(1, S.takeAt.t * 3) * Math.PI) * 0.8 : 1; icon(c, it.id === 'egg' && it.hen ? 'hen' : it.id, g[0], g[1], u * 0.48 * pop); }); } });
      if (has(w, 'baguette')) for (const s of [-1, 1]) { const g = [(-f[1] * s) * 0.75 * u, (f[0] * s * 0.75 - 0.4) * u]; c.save(); c.translate(...g); c.rotate(Math.atan2(f[0], -f[1])); ell(c, 0, 0.03 * u, 0.5 * u, 0.13 * u, '#8f4f1c'); ell(c, 0, 0, 0.49 * u, 0.1 * u, '#dc9a45'); c.restore(); }
      if (has(w, 'balloon')) for (let i = 0; i < 1 + has(w, 'balloon'); i++) { const bx = (-0.2 + i * 0.35 + Math.sin(S.t * 2 + i) * 0.05 - m.vx * 0.012) * u, by = (-1.75 - i * 0.18 + m.vy * -0.006) * u; c.strokeStyle = '#3b4a66'; c.lineWidth = 0.025 * u; c.beginPath(); c.moveTo(0, -0.5 * u); c.lineTo(bx, by + 0.3 * u); c.stroke(); icon(c, 'balloon', bx, by, u * 0.95); }
      if (has(w, 'cola') && w.fizz) for (let i = 0; i < w.fizz * 3; i++) ell(c, Math.sin(S.t * 9 + i * 2) * 0.2 * u, (-0.7 - ((S.t * 1.4 + i * 0.17) % 0.5)) * u, 0.05 * u, 0.05 * u, '#f3dcc0');
      for (const s of w.stuck) { const q = s.a + a, d = r + 0.02; c.save(); c.translate(Math.cos(q) * d * u, Math.sin(q) * d * u - 0.15 * u); THINGS[s.k]?.(c, u * 0.86, { k: s.k, v: s.v, a: q, hit: false, x: 0 }, S.t); c.restore(); }
      c.restore();
    };
    if (f[1] > 0) { scarf(c); drawNan(); drawCart(); } else { drawCart(); drawNan(); scarf(c); }
  }
  function scarf(c) {
    const p = S.scarf, u = S.u; if (p.length < 2) return; c.lineCap = 'butt'; c.lineJoin = 'round';
    for (let i = p.length - 1; i > 0; i--) { const a = p[i - 1], b = p[i]; c.strokeStyle = SCARVES[app.card.scarf ?? 'blue'][Math.floor(i / 2) % SCARVES[app.card.scarf ?? 'blue'].length]; c.lineWidth = 0.2 * S.big * u; c.beginPath(); c.moveTo(X(a[0]), Y(a[1], a[2])); c.lineTo(X(b[0]) + (X(b[0]) - X(a[0])) * 0.12, Y(b[1], b[2]) + (Y(b[1], b[2]) - Y(a[1], a[2])) * 0.12); c.stroke(); }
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
      if (z.k === 'belt') { const along = S.wide ? z.y1 - z.y0 : z.x1 - z.x0, thick = S.wide ? z.x1 - z.x0 : z.y1 - z.y0; c.save(); if (S.wide) { c.translate(X(z.x1), Y(z.y0)); c.rotate(Math.PI / 2); } else c.translate(X(z.x0), Y(z.y0)); rect(c, 0, 0, along * u, thick * u, '#4a2314'); c.beginPath(); c.rect(0, 0.1 * u, along * u, (thick - 0.2) * u); c.clip(); rect(c, 0, 0, along * u, thick * u, '#7d4830'); const run = (S.beltT ?? 0) * z.go, my = thick / 2 * u; for (let x = -1.5 + ((run % 1) + 1) % 1; x < along + 1; x += 1) poly(c, [[x * u, my - 0.45 * u], [(x + 0.22) * u, my - 0.45 * u], [(x + 0.22 + 0.4 * z.go) * u, my], [(x + 0.22) * u, my + 0.45 * u], [x * u, my + 0.45 * u], [(x + 0.4 * z.go) * u, my]], '#e4ac7b'); c.restore(); }
      else if (z.k === 'wet') { ell(c, X(z.x), Y(z.y), z.r * u, z.r * u * 0.92, z.room % 2 ? '#7cc4cf' : '#8fd0d8'); ell(c, X(z.x + 0.06), Y(z.y + 0.06), z.r * u * 0.9, z.r * u * 0.82, '#5fb0bf'); ell(c, X(z.x - z.r * 0.35), Y(z.y - z.r * 0.4), z.r * u * 0.3, z.r * u * 0.12, '#d6f1f3', -0.4); }
      else if (z.k === 'foam') { for (let i = 0; i < 5; i++) { const a = i * 1.7 + z.x * 7; ell(c, X(z.x) + Math.cos(a) * z.r * 0.6 * u, Y(z.y) + Math.sin(a) * z.r * 0.6 * u, z.r * u * 0.5, z.r * u * 0.5, i % 2 ? '#ffffff' : '#e3f1fb'); } ell(c, X(z.x), Y(z.y), z.r * u * 0.6, z.r * u * 0.55, '#ffffff'); }
      else if (z.k === 'fire') { const g = Math.min(1, z.t * 2.5); ell(c, X(z.x), Y(z.y), z.r * u * 0.9, z.r * u * 0.6, 'rgba(60,20,10,.35)'); for (let i = 0; i < 3; i++) { const q = Math.sin(S.t * 13 + i * 2 + z.x * 5) * 0.1, x = X(z.x + (i - 1) * 0.2), h = (0.75 + q * 2 - Math.abs(i - 1) * 0.22) * g * u; c.fillStyle = '#f0521c'; c.beginPath(); c.moveTo(x - 0.17 * u, Y(z.y)); c.quadraticCurveTo(x - 0.16 * u, Y(z.y) - h * 0.5, x + q * u, Y(z.y) - h); c.quadraticCurveTo(x + 0.17 * u, Y(z.y) - h * 0.45, x + 0.17 * u, Y(z.y)); c.fill(); c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x - 0.09 * u, Y(z.y)); c.quadraticCurveTo(x - 0.08 * u, Y(z.y) - h * 0.3, x + q * 0.6 * u, Y(z.y) - h * 0.6); c.quadraticCurveTo(x + 0.1 * u, Y(z.y) - h * 0.3, x + 0.09 * u, Y(z.y)); c.fill(); } }
    }
  }

  /** The road a push would take: dots that shrink as she slows, a break at each wall. */
  function road(c, w, over) {
    if (!w.aim || !S.road?.length) return; const u = S.u, p = power(Math.hypot(w.aim.x, w.aim.y)), night = LOOK[w.plan[w.room]].night; let run = 0.7, last = [w.me.x, w.me.y];
    const sure = S.sure, col = sure ? '#1fb866' : night ? '#ffffff' : '#e8371c', edge = night && !sure ? '#17304a' : '#ffffff'; c.save(); if (over) c.globalAlpha = 0.4;
    for (let i = 0; i < S.road.length; i++) { const [x, y, hits] = S.road[i]; run += Math.hypot(x - last[0], y - last[1]); last = [x, y]; if (run < 0.62) continue; run = 0; const q = 1 - i / S.road.length, r = (0.1 + 0.11 * q) * (hits && !sure ? 0.7 : 1); if (!over) ell(c, X(x), Y(y), (r + 0.05) * u, (r + 0.05) * u, edge); ell(c, X(x), Y(y), r * u, r * u, hits && !sure ? (night ? '#ffb3a2' : '#f08a75') : col); }
    const e = S.road[S.road.length - 1]; c.strokeStyle = edge; c.lineWidth = 0.15 * u; c.beginPath(); c.arc(X(e[0]), Y(e[1]), 0.36 * u, 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = 0.08 * u; c.stroke();
    c.restore();
  }

  function pedestal(c, x, y, col, dark) { const u = S.u, px = X(x), py = Y(y); ell(c, px, py, 0.44 * u, 0.44 * u, dark); rect(c, px - 0.44 * u, py - 0.26 * u, 0.88 * u, 0.26 * u, dark); ell(c, px, py - 0.26 * u, 0.44 * u, 0.44 * u, col); }
  function stand(c, s, w) {
    const u = S.u, gone = !s.open && !s.taken ? 1 : 0; if (s.taken) return; S.sink ??= {}; const k = S.sink[s.id] = clamp((S.sink[s.id] ?? 0) + (gone - (S.sink[s.id] ?? 0)) * 0.12, 0, 1); if (k > 0.97) return;
    c.save(); c.globalAlpha = 1 - k; pedestal(c, s.x, s.y, '#ffffff', '#9aa9ba'); const y = Y(s.y, 0.75 + Math.sin(S.t * 2.6 + s.x) * 0.05); icon(c, s.item, X(s.x), y, u * 0.98, Math.sin(S.t * 1.7 + s.x) * 0.06); c.restore();
  }
  function goal(c, w, R) {
    const g = R.want, u = S.u; if (!g || g.got) return; pedestal(c, g.x, g.y, '#e8b410', '#a87a06'); const y = Y(g.y, 0.92), q = 1 + Math.sin(S.t * 4) * 0.05;
    const now = R === w.rooms[w.room], sure = now && S.sure === 'list', big = sure ? 1.16 + Math.sin(S.t * 14) * 0.05 : 1, m = w.me, d = Math.hypot(m.x - g.x, m.y - g.y) || 1, F = PEEP[g.k] ?? [0, 1]; if (sure) star(c, X(g.x), y, 1.28 * u * big, 13, '#1fb866', S.t * 0.35, 0.8);
    star(c, X(g.x), y, 1.02 * u * q * big, 13, '#ffcf1a', S.t * 0.35, 0.8); star(c, X(g.x), y, 0.84 * u * q * big, 13, '#fff6cf', S.t * 0.35, 0.86); wanted(c, g.k, X(g.x), y, u * 1.36 * big); c.save(); c.translate(X(g.x), y); peep(c, u * 1.36 * big * F[1], { y: F[0] / F[1], look: [(m.x - g.x) / d, (m.y - g.y) / d], glad: sure || (!w.still && d < 3), blink: (S.t + 1) % 3.7 < 0.13 }); c.restore();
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

  function outside(c, w, L) {
    if (S.wide) { const u = S.u, y = Y(W - 0.3), a = X(w.room * H); rect(c, 0, y, stage.w, stage.h - y + 2, L.dark); rect(c, S.left, y, stage.w, 0.3 * u, L.top); if (S.top) return; rect(c, -20, 0, S.left + 20 - 0.02 * u, stage.h, L.dark); rect(c, S.left - 0.14 * u, 0, 0.14 * u, stage.h, shade(L.dark, -0.4)); return; }
    // beyond the side walls: their tops, and on a wide screen the next aisles in the dark
    const u = S.u, a = X(IN - 0.02), b = X(W - IN + 0.02); rect(c, -1, 0, a + 1, stage.h, L.dark); rect(c, b, 0, stage.w - b + 1, stage.h, L.dark);
    rect(c, a - 0.3 * u, 0, 0.3 * u, stage.h, L.top); rect(c, b, 0, 0.3 * u, stage.h, L.top);
    if (S.ox > 90) for (const s of [-1, 1]) { const x0 = s < 0 ? a - 0.3 * u : b + 0.3 * u, room = s < 0 ? x0 : stage.w - x0; c.save(); c.beginPath(); c.rect(s < 0 ? 0 : x0, 0, room, stage.h); c.clip(); for (let i = 0; i * 2.6 * u < room; i++) { const x = s < 0 ? x0 - (i * 2.6 + 2.1) * u : x0 + (i * 2.6 + 0.9) * u; for (let j = Math.floor(S.cam / 4) - 1; Y(j * 4) < stage.h + 40; j++) { const y = Y(j * 4); rect(c, x, y, 1.2 * u, 3 * u, shade(L.dark, 0.09)); rect(c, x, y + 3 * u, 1.2 * u, 0.5 * u, shade(L.dark, -0.25)); for (let k = 0; k < 6; k++) for (const q of [0.3, 0.9]) ell(c, x + q * u, y + (0.27 + k * 0.49) * u, 0.18 * u, 0.18 * u, shade(L.dark, 0.17 + ((i + j + k) % 3) * 0.05)); } } c.restore(); }
  }

  const blank = () => { const rng = makeRng(`five-items/${S.titleSeed}`); return begin({ rng, n: app.numbers, options: { ...app.game.options, ...app.game.optionsFor?.(app) } }); };
  S.newTitle = () => { S.titleSeed = String(1 + Math.floor(app.env.performance.now()) % 99991); S.title = null; };

  function draw(world, alpha, app, dt) {
    S.t += dt;
    let w = world; if (!w) { S.titleSeed ??= app.newSeed(); w = app.kept?.trip ?? (S.title ??= blank()); }
    measure(w);
    if (S.shown !== w) { S.shown = w; S.jump = S.snap = !S.soft; S.soft = false; S.fx.length = 0; S.pops.length = 0; S.low = []; S.open = {}; S.scarf = []; S.dull.clear(); S.lying.clear(); S.rest = 0; S.sure = null; S.neck = null; if (!S.pose) S.face = null; S.tally = null; S.gotAt = null; }
    const playing = app.screen === 'play' || !world; if (playing && !w.still && !w.aim) S.beltT = (S.beltT ?? 0) + dt * 1.1;
    if (S.lastScreen === 'loading') S.jump = true;
    aimCamera(w, playing || app.screen === 'title' ? dt : 0);
    { // on the title she stands large and looks at us; the first press turns her round and into the shop
      S.pose = app.screen === 'title' && !w.room && !w.pushed; let to = 1, drop = 0;
      if (S.pose && (S.lastScreen === 'loading' || S.lastScreen === undefined)) { S.face = 1.05; S.turn = [0, 1]; }
      if (S.pose) { const up = S.up, u = S.u; if (S.wide) { to = 2.1; drop = 0.75; } else { const foot = up ? stage.h - app.pane.safe.b - 166 : stage.h - 20, from = Y(topOf(0) + 10.7), room = (foot - from) / u; to = clamp((room + 0.12) / (3.02 * BIG), 1, 2.4); drop = (foot - Y(w.me.y)) / u - 0.7 * to * BIG; } }
      const k = app.hurrying || S.snap || S.lastScreen === 'loading' || S.lastScreen === undefined ? 1 : Math.min(1, dt * 7); S.snap = false; S.big += (to - S.big) * k; S.drop += (drop - S.drop) * k; if (!S.pose && Math.abs(S.big - 1) < 0.01) S.big = 1; if (!S.pose && Math.abs(S.drop) < 0.01) S.drop = 0;
    }
    for (const i of [w.room - 1, w.room, w.room + 1]) if (w.rooms[i]) { wallUp(w, i); S.low[i] += ((i >= w.room ? 1 : 0.1) - S.low[i]) * (app.hurrying ? 1 : Math.min(1, dt * 7)); }
    for (const k of ['starPop', 'fizz']) S[k] = Math.max(0, (S[k] ?? 0) - dt * 6); for (const k of ['kick', 'knockShelf']) if (S[k]) { S[k].t -= dt * 6; if (S[k].t < 0) S[k] = null; }
    if (S.takeAt) S.takeAt.t += dt; if (S.peck) { S.peck.t -= dt; if (S.peck.t < 0) S.peck = null; } if (S.gotAt) S.gotAt.t += dt; if (S.gift) S.gift.t += dt; if (S.tally) { S.tally.t += dt; if (S.tally.t > 1.6) S.tally = null; }
    // between two steps, things are where their speed takes them: smooth on a fast screen, and in the slow of an aim
    const ahead = w.still || w.stop > 0 ? 0 : (w.acc ?? 0) + (app.screen === 'play' ? alpha / 60 : 0) * (w.aim ? app.numbers.breath : 1), me = w.me, was = [me.x, me.y]; me.x += me.vx * ahead; me.y += me.vy * ahead;
    if (w.aim && power(Math.hypot(w.aim.x, w.aim.y)) > 0) { const p = power(Math.hypot(w.aim.x, w.aim.y)), v = app.numbers.push * (0.28 + 0.72 * p) * CARTS[w.cart].speed * (has(w, 'mints') && has(w, 'cola') ? 1.25 : 1), l = Math.hypot(w.aim.x, w.aim.y), key = `${w.aim.x.toFixed(3)}${w.aim.y.toFixed(3)}${was[0].toFixed(2)}${was[1].toFixed(2)}`; if (S.roadKey !== key) { S.roadKey = key; S.road = path(w, app.numbers, (-w.aim.x / l) * v, (-w.aim.y / l) * v, { bounces: 1, most: 190 }); { const R = w.rooms[w.room], T = topOf(w.room), g = R.want && !R.want.got ? R.want : null, was = S.sure; S.sure = null; for (const [x, y] of S.road) { if (g && Math.hypot(x - g.x, y - g.y) < me.r + 0.5) { S.sure = 'list'; break; } if (R.open && y < T + 0.5 && Math.abs(x - R.door) < 1) { S.sure = 'door'; break; } } if (S.sure && !was && !app.demo && !app.hurrying && app.screen === 'play') { app.sound.play('sure'); buzz(14); } }
      S.lit = new Set(); for (let i = 0; i < S.road.length; i += 3) for (const b of w.b) if (!b.hit && b.room === w.room && Math.hypot(b.x - S.road[i][0], b.y - S.road[i][1]) < me.r + (b.r ?? K[b.k].r)) S.lit.add(b.id); } } else { S.road = null; S.roadKey = null; S.lit = null; S.sure = null; }
    const real = w; w = onScreen(w); S.V = w; if (S.wide && S.road && S.roadDrawn !== S.roadKey + S.road.length) { S.roadDrawn = S.roadKey + S.road.length; S.road = S.road.map(([x, y, h]) => [-y, x, h]); }
    const mine = w.me; feel(w, dt);

    S.lastScreen = app.screen;
    const c = stage.begin(), u = S.u, dept = w.plan[w.room], L = LOOK[dept];
    rect(c, 0, 0, stage.w, stage.h, L.dark); c.save(); c.translate(S.sx, 0);
    for (let i = w.room + 1; i >= Math.max(0, w.room - 1); i--) if (w.rooms[i]) { const f = floorOf(w, i); if (S.wide) c.drawImage(f, X(i * H - 0.1), Y(-0.3), (H + 0.2) * u, (W + 0.6) * u); else c.drawImage(f, X(-0.1), Y(topOf(i) - 0.3), (W + 0.2) * u, (H + 0.6) * u); }
    if (w.room === 0 && !S.wide) rect(c, 0, Y(0.3), stage.w, stage.h, '#8fa9b5');
    wayOut(c, w);
    zones(c, w);
    const list = w.b.filter((b) => b.room >= w.room - 1 && b.room <= w.room + 1 && Y(b.y) > -80 && Y(b.y) < stage.h + 160 && (!S.wide || X(b.x) > S.left - 60));
    shadows(w, list, L);
    if (S.wide) for (let i = w.room + 1; i >= Math.max(0, w.room - 1); i--) if (w.rooms[i]) backWall(c, w, i);
    road(c, w, false);
    if (w.aim && !w.still) { c.save(); c.globalAlpha = S.hush = Math.min(0.32, (S.hush ?? 0) + dt * 2.6); rect(c, 0, 0, stage.w, stage.h, L.sh); c.restore(); road(c, w, false); } else S.hush = 0;
    // everything that stands, from far to near
    const all = list.map((b) => ({ y: b.y + (b.flat || (b.hit && b.k === 'letter') ? -0.6 : 0), f: () => { const k = b.hit || b.vx ? ahead : 0, x = b.x, y = b.y; b.x += b.vx * k; b.y += b.vy * k; thing(c, b, w, dt); b.x = x; b.y = y; } }));
    for (const s of w.solids) if (s.room >= w.room - 1 && s.room <= w.room + 1) all.push({ y: s.y1 - 0.05, f: () => { const q = S.knockShelf?.id === s.id ? S.knockShelf : null; c.save(); c.translate(X(0) - (q ? q.nx * q.t * 0.07 * u : 0), Y(0) - (q ? q.ny * q.t * 0.07 * u : 0)); shelf(c, s, w.plan[s.room], u, S.beltT ?? 0); c.restore(); } });
    for (const s of w.stands) if (s.room >= w.room - 1 && s.room <= w.room + 1) all.push({ y: s.y, f: () => stand(c, s, w) });
    for (let i = Math.max(0, w.room - 1); i <= w.room + 1; i++) if (w.rooms[i]) { if (S.wide) all.push({ y: w.rooms[i].door - 1.15, f: () => crossWall(c, w, i, false) }, { y: W, f: () => crossWall(c, w, i, true) }); else all.push({ y: topOf(i) + 0.3, f: () => wall(c, w, i) }); if (w.rooms[i].want) all.push({ y: w.rooms[i].want.y, f: () => goal(c, w, w.rooms[i]) }); }
    all.push({ y: mine.y + (mine.z > 0.6 ? 3 : 0.1), f: () => nan(c, w) });
    if (w.cat) all.push({ y: w.cat.y + 0.2, f: () => icon(c, 'cat', X(w.cat.x), Y(w.cat.y, 0.5), u * 1.1, Math.sin(S.t * 20) * 0.2) });
    if (w.items.some((i) => i.hen)) { const h = S.hen ??= { x: mine.x, y: mine.y }, to = S.peck ?? { x: mine.x - Math.cos(mine.a) * 1.5, y: mine.y - Math.sin(mine.a) * 1.5 }; const q = Math.min(1, dt * 14); h.x += (to.x - h.x) * q; h.y += (to.y - h.y) * q; all.push({ y: h.y, f: () => { ell(c, X(h.x), Y(h.y), 0.25 * u, 0.14 * u, 'rgba(20,30,60,.25)'); icon(c, 'hen', X(h.x), Y(h.y, 0.4 + Math.abs(Math.sin(S.t * 16)) * (w.still ? 0 : 0.2)), u * 0.85); } }); }
    all.sort((p, q) => p.y - q.y); for (const o of all) o.f();
    outside(c, w, L);
    if (w.aim && w.still) road(c, w, true);
    for (const s of w.shots) if (s.t > 0) { const q = s.t / s.long, x = s.x0 + (s.x1 - s.x0) * q, y = s.y0 + (s.y1 - s.y0) * q, z = Math.sin(q * Math.PI) * 3; icon(c, 'fireworks', X(x), Y(y, z), u * 0.9, Math.atan2(s.y1 - s.y0, s.x1 - s.x0) + Math.PI / 2 - 0.35); if (Math.random() < 0.7) add({ k: 'puff', x, y, z, vx: 0, vy: 0.5, vz: 0, r: 0.12, col: '#ffe9a8', long: 0.35 }); }
    for (const o of S.chuck) { o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.t < 0.9) { c.save(); c.globalAlpha = 1 - (o.t / 0.9) ** 3; icon(c, o.id, X(o.x), Y(o.y, 0.6 + 4 * o.t * (0.9 - o.t)), u * 0.9, o.t * 8); c.restore(); } } S.chuck = S.chuck.filter((o) => o.t < 0.9);
    fx(c, dt, w);
    if (S.shutAt !== null && S.shutAt !== undefined && w.done && !w.done.won) { c.save(); c.globalAlpha = Math.min(3, Math.floor((S.t - S.shutAt) / 0.28)) * 0.17; rect(c, -9, 0, stage.w + 18, stage.h, '#0c1a2a'); c.restore(); }
    if (S.wonAt && w.done?.won && Math.random() < dt * 16) { const cols = ['#ffcf1a', '#ffffff', '#e8371c', '#7fd4ff']; chips(mine.x + (Math.random() - 0.5) * 6, mine.y + (Math.random() - 0.7) * 5, 8, 4, cols, 1.5, 1.3); }
    c.restore();
    if (playing || app.screen === 'title') moveScarf(w, dt);
    w = real; me.x = was[0]; me.y = was[1];
    if (app.screen === 'play' && !app.demo) squeak(w);
    app.music?.(w, dt);
  }
  function squeak(w) { const v = Math.hypot(w.me.vx, w.me.vy) * (w.aim && !w.still ? 0.15 : 1); app.sound.hold('wheel', { gain: v > 0.6 && !w.me.z ? Math.min(0.16, 0.03 + v * 0.008) : 0, v }); app.sound.hold('roll', { gain: v > 0.6 && !w.me.z ? Math.min(0.15, v * 0.01) : 0, from: 200 + v * 46 }); }

  for (const k of Object.keys(on)) { const f = on[k]; on[k] = (e, a) => f(turnEvent(e), a); }
  return { on, draw, S, begin(w) { S.notes = []; S.used = false; S.hen = null; S.sink = {}; S.gift = null; S.wonAt = null; S.shutAt = null; if (S.title && app.fromTitle) { S.soft = true; app.fromTitle = false; } S.title = null; S.wide = !!w.wide; }, stepped() {}, settle(app) { if (app.screen === 'over') { app.paint(0); app.printed = 1; app.paint(0); } }, hero: () => { const m = app.match?.world.me ? (S.V?.me ?? app.match.world.me) : null; return m ? { x: X(m.x), y: Y(m.y, m.z + 0.6), r: S.u * 0.7 } : null; } };
}
