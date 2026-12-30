// The show: draws the note, the city on it and what a flight does to both. It never changes the rules.
import { S, LOOP, PART, WAYS, windAt, flight, flights, kestrelAt, longest, straps } from './city.js';
import { portrait, keyhole, key, rule } from './graver.js';
import { seal, letter, postmark, arrow, bird, kestrel } from './marks.js';
import { INKS, iris, cityPlate, groundPlate } from './plates.js';
import { sounds } from './sounds.js';
import face from './type/diplomata.js';

const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const near = (a, b) => { let d = b - a; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; return d; };
/** A value that runs to its goal, overshoots a little and stops dead. */
class Spring { constructor(v = 0, k = 420, d = 26) { Object.assign(this, { v, to: v, s: 0, k, d }); } run(dt) { for (let left = Math.min(dt, 0.05); left > 0; left -= 1 / 240) { const h = Math.min(left, 1 / 240); this.s += ((this.to - this.v) * this.k - this.s * this.d) * h; this.v += this.s * h; } if (Math.abs(this.to - this.v) < 1e-3 && Math.abs(this.s) < 1e-2) { this.v = this.to; this.s = 0; } return this.v; } }

/** Where the board, its frame and the margin sit, for a TV, a laptop and a phone held both ways. */
export function layout(w, h, pane, flipped = false) {
  const I = pane.inner, s = pane.safe, place = pane.place, L = { place, w, h };
  if (place === 'phone-up') { L.m = Math.min(w - 16, h * 0.5); L.x = (w - L.m) / 2; L.y = s.t + 74; L.side = { x: 16, y: L.y + L.m + 10, w: w - 32, b: h - s.b - 8 }; }
  else if (place === 'phone-side') { L.m = h - s.b - 12; L.x = flipped ? w - s.r - 6 - L.m : s.l + 6; L.y = 7; L.side = { x: flipped ? s.l + 10 : L.x + L.m + 18, y: 10, w: w - s.l - s.r - L.m - 34, b: h - s.b - 6 }; }
  else { L.m = Math.min(h * 0.925, w * 0.58); L.x = w - Math.max(I.x, h * 0.04) - L.m; L.y = (h - L.m) / 2; L.side = { x: I.x, y: L.y, w: L.x - I.x - h * 0.05, b: L.y + L.m }; }
  L.f = L.m * (place === 'far' ? 0.062 : 0.07); L.cell = (L.m - L.f * 2) / S; L.bx = L.x + L.f; L.by = L.y + L.f;
  return L;
}
/** The timetable runs round the frame from the top left, one side for each time round. */
export function tick(L, i) {
  const side = Math.floor(i / LOOP) % 4, j = (i % LOOP + 0.5) * L.cell, f = L.f / 2;
  return side === 0 ? [L.bx + j, L.y + f] : side === 1 ? [L.x + L.m - f, L.by + j] : side === 2 ? [L.x + L.m - L.f - j, L.y + L.m - f] : [L.x + f, L.y + L.m - L.f - j];
}

export async function make(app, stage, tell) {
  await tell('Cutting the letters', 0.2);
  const type = new app.env.FontFace('Diplomata', `url(${face})`);
  await type.load(); app.env.document.fonts?.add?.(type);
  app.pane.font = 'Diplomata, "Times New Roman", serif';
  sounds(app.sound);
  await tell('Inking the plate', 0.7);

  const kept = new Map();
  /** Pictures that are cut once: a handful are kept, the oldest goes first. */
  const keep = (name, cut) => { let k = kept.get(name); if (!k) { kept.set(name, (k = cut())); if (kept.size > 14) kept.delete(kept.keys().next().value); } return k; };
  const seat = () => app.devices.seats[0];
  const V = { angle: new Spring(Math.PI / 2, 520, 30), key: new Spring(0, 260, 17), grow: 1, sky: { from: [0, 0], to: [0, 0], f: 1, run: 0 }, marks: [], coins: new Spring(0, 160, 20), wipe: 0, stamp: 9, cityId: 0, shake: 0, last: '' };
  let L = null, cityOf = null;

  const show = {
    V, keep, INKS, get L() { return L; },
    inks(world = app.match?.world) { return app.settings.paper === 'dark' ? { ...INKS[2], name: INKS[world?.act ?? 0].name } : INKS[world?.act ?? 0]; },
    lay() { return (L = layout(stage.w, stage.h, app.pane, app.settings.flipped && app.touching)); },
    begin(world) { V.cityId++; cityOf = world.blocks; V.sky = { from: windAt(world, world.beat), to: windAt(world, world.beat), f: 1, run: 0 }; V.marks = []; V.angle.v = V.angle.to = world.way * Math.PI / 4; V.key.v = V.key.to = world.turns * 0.9; V.coins.v = V.coins.to = world.earned; V.grow = 1; },
    /** The tools jump into the middle of a play. All that was still ringing from before has stopped by then. */
    settle() { const w = app.match?.world; V.marks = []; V.shake = 0; V.wipe = 0; V.grow = 1; for (const k of [V.angle, V.key, V.coins]) { k.v = k.to; k.s = 0; } if (w) { V.coins.v = V.coins.to = w.earned; V.angle.v = V.angle.to = w.way * Math.PI / 4; V.sky.from = V.sky.to = windAt(w, w.beat); V.sky.f = 1; } },
    on: {
      wind(e) { V.key.to += 0.9; V.key.s += 5; V.grow = 0; }, unwind() { V.key.to -= 0.9; V.key.s -= 5; V.grow = 1; }, point() { V.grow = 0; },
      stop(e) { V.key.s += e.up ? 9 : -9; seat().rumble(0.25, 0.1, 50); },
      leave(e) { V.marks.push({ kind: 'burst', x: e.x, y: e.y, t: 0, long: 0.3 }); seat().rumble(0.15, 0.4, 90); },
      beat(e) { V.sky.from = V.sky.to; V.sky.to = [e.wx, e.wy]; },
      flap() { seat().rumble(0, 0.12, 40); },
      land(e) { V.marks.push({ kind: 'burst', x: e.x, y: e.y, t: 0, long: 0.34, big: 1 }); seat().rumble(0.35, 0.2, 80); },
      taken(e) { V.marks.push({ kind: 'taken', x: e.x, y: e.y, seal: e.seal, t: 0, long: 0.5 }); },
      paid(e) { V.coins.to = e.earned; V.marks.push({ kind: 'paid', x: e.x, y: e.y, seal: e.seal, worth: e.worth, t: 0, long: 1.1 }); seat().rumble(0.6, 0.5, 160); },
      goal() { V.marks.push({ kind: 'goal', x: 4.5, y: 4.5, t: -0.45, long: 1.5 }); },
      down(e) { V.marks.push({ kind: 'down', x: e.x, y: e.y, t: 0, long: 1.2 }); seat().rumble(0.8, 0.3, 240); V.shake = 1; },
      undone() { const w = app.match.world; V.sky.from = V.sky.to = windAt(w, w.beat); V.coins.v = V.coins.to = w.earned; V.marks = []; },
      fitted() { const w = app.match.world; V.sky.from = V.sky.to = windAt(w, 0); V.coins.to = w.earned; V.wipe = 1; },
    },
    draw(world, alpha, a, dt) {
      const c = stage.begin(); show.lay();
      const P = show.inks(world);
      if (!world || (a.screen !== 'play' && a.screen !== 'pause')) { const g = keep(`ground/${stage.w}/${stage.h}/${P.paper}/bare`, () => groundPlate(stage.w, stage.h, stage.dpr, P, null)); c.drawImage(g, 0, 0, stage.w, stage.h); return; }
      if (world.blocks !== cityOf && world.blocks[0] !== cityOf?.[0]) { cityOf = world.blocks; }
      const size = `${stage.w}/${stage.h}/${stage.dpr}/${P.paper}`;
      c.drawImage(keep(`ground/${size}/board/${L.x | 0}`, () => groundPlate(stage.w, stage.h, stage.dpr, P, L)), 0, 0, stage.w, stage.h);
      const jolt = V.shake * a.settings.shake; V.shake = Math.max(0, V.shake - dt * 4);
      const { cell, bx, by } = L, X = (x) => bx + (x + 0.5) * cell, Y = (y) => by + (y + 0.5) * cell;
      const f = world.fly, still = !f;
      c.save(); c.beginPath(); c.rect(bx, by, cell * S, cell * S); c.clip();
      if (jolt) c.translate(Math.sin(jolt * 40) * jolt * 5, 0);
      // how far into this beat we are, a little ahead of the last step so that fast screens stay smooth
      const long = f ? (f.home ? a.numbers.carry : a.numbers.beat) : 1, t = f ? clamp(f.t + (alpha - 1) * (1 / 60) / long) : 0;
      sky(c, world, f && !(f.home && world.beat >= PART) ? t : 0, still, dt, P);
      c.drawImage(keep(`city/${V.cityId}/${size}`, () => cityPlate(world, cell, stage.dpr, P)), bx, by, cell * S, cell * S);
      const next = still && !world.offer ? flight(world, world.way, Math.min(world.turns, longest(world))) : null;
      goals(c, world, X, Y, P);
      V.angle.to = V.angle.v + near(V.angle.v, world.way * Math.PI / 4);
      if (f && !f.home && f.path[f.i + 1]) { const p = f.path[f.i], q = f.path[f.i + 1]; if (q.x !== p.x || q.y !== p.y) V.angle.to = V.angle.v + near(V.angle.v, mixAngle(world.way * Math.PI / 4, Math.atan2(q.x - p.x, p.y - q.y), 0.45)); }
      V.angle.run(dt); V.grow = Math.min(1, V.grow + dt * 9);
      if (f && !f.home) V.key.to -= dt / long * 0.9; V.key.run(dt); V.coins.run(dt);
      if (next) preview(c, world, next, X, Y, P, a);
      hawk(c, world, t, next, X, Y, P);
      flyer(c, world, t, X, Y, P);
      marks(c, dt, X, Y, P);
      if (world.offer) { c.globalAlpha = 0.82; c.fillStyle = P.paper; c.fillRect(bx, by, cell * S, cell * S); c.globalAlpha = 1; }
      c.restore();
      timetable(c, world, next, t, P);
      if (V.wipe > 0) { // the next plate comes down: a sheet drawn off to the right, with the roller's edge
        V.wipe = Math.max(0, V.wipe - dt * 1.9); const e = stage.w * (1 - V.wipe ** 2) * 1.05; c.fillStyle = P.paper; c.fillRect(e, 0, stage.w - e + 1, stage.h); c.fillStyle = P.ink; rule(c, [[e, 0], [e + L.cell * 0.7, 0], [e + L.cell * 0.7, stage.h], [e, stage.h]], Math.PI / 2, 6, (u) => 5.6 * (1 - u) + 0.3);
      }
    },
  };
  const mixAngle = (a, b, t) => a + near(a, b) * t;

  /** The sky: ruled the way the next beat will blow. It only runs while a beat is passing. */
  function sky(c, w, t, still, dt, P) {
    const [ax, ay] = windAt(w, w.beat), K = V.sky;
    if (still && (K.to[0] !== ax || K.to[1] !== ay || K.f < 1)) { if (K.to[0] !== ax || K.to[1] !== ay) { K.from = K.to; K.to = [ax, ay]; K.f = 0; } K.f = Math.min(1, K.f + dt * 6); }
    const now = still ? K.to : [ax, ay], old = still ? K.from : w.beat ? windAt(w, w.beat - 1) : now, turn = still ? K.f : clamp(t * 4), wide = L.cell * S, mid = wide / 2;
    const ang = (v) => (v[0] || v[1] ? Math.atan2(v[1], v[0]) : null), force = (v) => Math.max(Math.abs(v[0]), Math.abs(v[1]));
    const draw = (v, much, run) => {
      if (much <= 0.02) return;
      const a = ang(v), hard = force(v), pitch = Math.max(5, L.cell / 7.5);
      c.save(); c.translate(L.bx + mid, L.by + mid); c.fillStyle = skyInk(c, P, mid); c.globalAlpha = much; c.beginPath();
      if (a === null) { const g = pitch * 1.7; for (let y = -mid, r = 0; y <= mid; y += g, r++) for (let x = -mid + (r % 2) * g / 2; x <= mid; x += g) { const z = pitch * 0.13; c.rect(x - z, y - z, z * 2, z * 2); } c.fill(); c.restore(); return; }
      c.rotate(a);
      const R = mid * 1.45, dash = L.cell * (hard > 1 ? 2.3 : 1.35), gap = L.cell * 0.3, thick = pitch * (hard > 1 ? 0.62 : 0.42);
      for (let y = -R, r = 0; y <= R; y += pitch, r++) { const off = ((r * 0.618) % 1) * (dash + gap); for (let x = -R - (dash + gap) + ((off + run) % (dash + gap)); x < R; x += dash + gap) { c.moveTo(x, y); c.lineTo(x + dash, y - thick / 2); c.lineTo(x + dash + thick * 0.8, y); c.lineTo(x + dash, y + thick / 2); } }
      c.fill(); c.restore();
    };
    const run = still ? 0 : ease(t) * force(now) * L.cell * (Math.hypot(...now) / (force(now) || 1));
    if (turn < 1 && ang(old) !== ang(now)) draw(old, 1 - turn, 0);
    draw(now, turn < 1 && ang(old) !== ang(now) ? turn : 1, run);
  }
  function skyInk(c, P, mid) { const g = c.createLinearGradient(-mid, -mid, mid, mid); P.iris.forEach((k, i) => g.addColorStop(i / 2, k)); return g; }

  function goals(c, w, X, Y, P) {
    const { cell } = L, off = cell * 0.018;                 // the red plate never quite meets the dark one
    for (const l of w.letters) {
      if (!l.held) letter(c, l.seal, X(l.from.x) + off, Y(l.from.y) - off, cell, P.red, P.paper);
      postmark(c, l.seal, X(l.to.x) + off, Y(l.to.y) - off, cell, P.red, P.paper, l.held);
    }
  }
  /** One flight as a ribbon: out along the bird's own way, then bent by the wind, a ring for each turn of the key. */
  function ribbon(c, path, X, Y, upTo = Infinity, part = 1) {
    c.beginPath(); c.moveTo(X(path[0].x), Y(path[0].y));
    for (let i = 1; i < path.length && i <= upTo; i++) { const p = path[i - 1], q = path[i], k = i === Math.min(upTo, path.length - 1) ? part : 1, mx = mix(p.x, q.mx, k), my = mix(p.y, q.my, k); c.quadraticCurveTo(X(mx), Y(my), X(bend(p.x, q.mx, q.x, k)), Y(bend(p.y, q.my, q.y, k))); }
  }
  const bend = (a, m, b, k) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * m + k * k * b;
  /** Four cut corners round a square the bird could come down on. */
  function corners(c, x, y, r, l, P) {
    c.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(x + a * r, y + b * (r - l)); c.lineTo(x + a * r, y + b * r); c.lineTo(x + a * (r - l), y + b * r); }
    c.lineCap = 'butt'; c.lineJoin = 'miter'; c.strokeStyle = P.paper; c.lineWidth = Math.max(4, r * 0.24); c.stroke(); c.strokeStyle = P.red; c.lineWidth = Math.max(1.8, r * 0.1); c.stroke(); c.lineCap = 'round'; c.lineJoin = 'round';
  }
  function preview(c, w, f, X, Y, P, a) {
    const { cell } = L, thick = Math.max(2, cell * 0.075);
    c.lineCap = 'round'; c.lineJoin = 'round';
    // everywhere else it could come down on a roof
    const seen = new Set([`${f.x}/${f.y}`]);
    for (const g of flights(w)) { const id = `${g.x}/${g.y}`; if (!g.ok || seen.has(id)) continue; seen.add(id); corners(c, X(g.x), Y(g.y), cell * 0.44, cell * 0.17, P); }
    // what the rest of the spring would do
    const all = flight(w, w.way, longest(w));
    if (all.beats > f.beats) { c.setLineDash([thick * 0.4, thick * 1.7]); c.lineWidth = thick * 0.8; c.strokeStyle = P.red; ribbon(c, all.path, X, Y); c.stroke(); c.setLineDash([]); }
    // from there, what one more flight could reach
    if (f.ok && a.settings.ahead !== false && w.beat + f.beats < PART - 1) {
      const k = kestrelAt(w, f.beats), then = { ...w, bird: { x: f.x, y: f.y }, beat: w.beat + f.beats, kestrel: k }, held = w.letters.filter((l) => l.held);
      const wants = w.letters.map((l) => (l.held || (l.from.x === f.x && l.from.y === f.y) ? l.to : held.length < straps(w) ? l.from : null)).filter((g) => g && !(g.x === f.x && g.y === f.y)), on = flights(then).filter((g) => g.ok).sort((p, q) => p.turns - q.turns);
      for (const g of wants) { const h = on.find((z) => z.x === g.x && z.y === g.y); if (!h) continue; c.strokeStyle = P.paper; c.lineWidth = thick * 1.3; ribbon(c, h.path, X, Y); c.stroke(); c.strokeStyle = P.ink; c.setLineDash([cell * 0.13, cell * 0.11]); c.lineWidth = thick * 0.5; c.stroke(); c.setLineDash([]); }
    }
    c.strokeStyle = P.paper; c.lineWidth = thick * 2.5; const a1 = f.path[f.beats - 1], z1 = f.path[f.beats]; let stop = 1;
    if (f.ok) while (stop > 0.3 && Math.hypot(bend(a1.x, z1.mx, z1.x, stop) - z1.x, bend(a1.y, z1.my, z1.y, stop) - z1.y) < 0.42) stop -= 0.02;
    ribbon(c, f.path, X, Y, Infinity, ease(V.grow) * stop); c.stroke();
    c.strokeStyle = P.red; c.lineWidth = thick * 1.7; c.stroke(); c.strokeStyle = P.paper; c.lineWidth = thick * 0.7; c.stroke();
    f.path.forEach((p, i) => { if (!i || (i === f.beats && V.grow < 0.6)) return; const end = i === f.beats, r = cell * (end ? 0.46 : 0.13); c.fillStyle = P.paper; c.strokeStyle = P.red; c.lineWidth = thick * (end ? 0.9 : 0.7); if (!end) { c.beginPath(); c.arc(X(p.x), Y(p.y), r, 0, 7); c.fill(); c.stroke(); return; }
      if (f.ok) { const z = r * (1 + 0.25 * (1 - V.grow)); c.beginPath(); c.arc(X(p.x), Y(p.y), z, 0, 7); c.stroke(); c.lineWidth = Math.max(1, thick * 0.3); c.beginPath(); c.arc(X(p.x), Y(p.y), z * 1.13, 0, 7); c.stroke(); }
      else { const z = cell * 0.24, x = clamp(X(p.x), L.bx + z, L.bx + cell * S - z), y = clamp(Y(p.y), L.by + z, L.by + cell * S - z); c.lineCap = 'butt'; for (const [col, wd] of [[P.paper, thick * 3], [P.violet, thick * 1.5]]) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(x - z, y - z); c.lineTo(x + z, y + z); c.moveTo(x + z, y - z); c.lineTo(x - z, y + z); c.stroke(); } c.lineCap = 'round'; } });
  }
  function hawk(c, w, t, next, X, Y, P) {
    if (!w.kestrel) return;
    const f = w.fly, k = w.kestrel, v = windAt(w, w.beat), go = f && w.beat < PART ? ease(t) : 0, x = k.x + v[0] * go, y = k.y + v[1] * go, lean = Math.atan2(-v[0], v[1]) || 0;
    if (next) { // it will drift as many beats as the key is wound
      c.strokeStyle = P.violet; c.lineWidth = Math.max(1.4, L.cell * 0.04); c.setLineDash([L.cell * 0.05, L.cell * 0.09]); c.beginPath(); c.moveTo(X(k.x), Y(k.y)); let e = k; for (let i = 1; i <= next.beats; i++) { e = kestrelAt(w, i); c.lineTo(X(e.x), Y(e.y)); } c.stroke(); c.setLineDash([]);
      if (e.x !== k.x || e.y !== k.y) kestrel(c, X(e.x), Y(e.y), L.cell * 0.86, 0, P.violet, P.paper, true);
    }
    const s = L.cell * 1.05; V.hawk = mix(V.hawk ?? 0, v[0] || v[1] ? clamp(lean, -0.5, 0.5) * 0.6 : 0, f ? 0.12 : 0);
    if (!P.plate) { c.globalAlpha = 0.28; kestrel(c, X(x) + L.cell * 0.16, Y(y) + L.cell * 0.2, s, V.hawk, P.ink, P.ink); c.globalAlpha = 1; }
    kestrel(c, X(x), Y(y), s, V.hawk, P.violet, P.paper);
  }
  function flyer(c, w, t, X, Y, P) {
    const f = w.fly; let x = w.bird.x, y = w.bird.y, up = 0, flap = 0, open = 0.22;
    if (f && !f.home) { const p = f.path[f.i], q = f.path[f.i + 1]; if (q) { const k = ease(t) * 0.5 + t * 0.5; x = bend(p.x, q.mx, q.x, k); y = bend(p.y, q.my, q.y, k); } const all = (f.i + t) / f.beats; up = Math.min(1, all * f.beats * 1.6, (1 - all) * f.beats * 1.6); flap = Math.cos(t * Math.PI * 2); open = 0.25 + 0.75 * up; }
    if (f?.home) { const k = clamp(1 - (f.home - t) / f.homes); x = mix(clamp(f.drop.x, -0.3, S - 0.7), w.home.x, ease(k)); y = mix(clamp(f.drop.y, -0.3, S - 0.7), w.home.y, ease(k)); flap = 0; open = 0; }
    const s = L.cell * (f?.home ? 0.72 : 1.02 + up * 0.26), d = L.cell * (0.05 + up * 0.36), look = f?.home ? Math.sin((f.homes - f.home + t) * 5) * 0.4 : V.angle.v;
    c.globalAlpha = P.plate ? 0.7 : 0.35; bird(c, X(x) + d, Y(y) + d, s, look, { ink: P.plate ? '#070d0e' : P.ink, paper: P.plate ? '#070d0e' : P.ink, red: P.plate ? '#070d0e' : P.ink, flap, open }); c.globalAlpha = 1;
    bird(c, X(x), Y(y), s, look, { ...P, flap, open, turn: V.key.v });
  }
  /** Short-lived marks, all of them cuts: a burst at a landing, a stamp at a delivery, feathers at a fall. */
  function marks(c, dt, X, Y, P) {
    for (const m of V.marks) {
      m.t += dt; if (m.t < 0) continue; const k = clamp(m.t / m.long), x = X(m.x), y = Y(m.y), u = L.cell;
      if (m.kind === 'burst') { c.strokeStyle = P.ink; c.lineWidth = u * 0.05 * (1 - k); c.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.2, r = u * (0.5 + ease(k) * (m.big ? 0.42 : 0.25)); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * (r + u * 0.2 * (1 - k)), y + Math.sin(a) * (r + u * 0.2 * (1 - k))); } c.stroke(); }
      else if (m.kind === 'taken') { c.fillStyle = P.red; c.globalAlpha = 1 - k; seal(c, m.seal, x, y - u * k * 0.9, u * (0.22 + k * 0.2)); c.globalAlpha = 1; }
      else if (m.kind === 'paid') { const hit = clamp(m.t / 0.12), big = mix(2.1, 1.25, ease(hit)) * (m.t < 0.24 ? 1 - 0.1 * Math.sin(clamp((m.t - 0.12) / 0.12) * Math.PI) : 1); c.globalAlpha = Math.min(1, (1 - k) * 3); c.save(); c.translate(x, y); c.rotate(-0.16); postmark(c, m.seal, 0, 0, u, P.red, P.paper, true, big); c.restore(); app.pane.font && (c.font = `${u * 0.62}px ${app.pane.font}`); c.textAlign = 'center'; c.textBaseline = 'middle'; const top = y < u * 1.6 + L.by ? 1 : -1, yy = y + top * u * (0.95 + ease(k) * 0.35); c.lineWidth = u * 0.16; c.lineJoin = 'round'; c.strokeStyle = P.paper; c.strokeText(`+${m.worth}`, clamp(x, L.bx + u, L.bx + u * 9), yy); c.fillStyle = P.red; c.fillText(`+${m.worth}`, clamp(x, L.bx + u, L.bx + u * 9), yy); c.globalAlpha = 1; }
      else if (m.kind === 'goal') { const hit = ease(clamp(m.t / 0.1)); c.save(); c.globalAlpha = Math.min(1, (1 - k) * 4); c.translate(x, y); c.rotate(-0.3); c.scale(mix(1.7, 1, hit), mix(1.7, 1, hit)); c.font = `${u * 1.5}px ${app.pane.font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = P.paper; c.lineWidth = u * 0.4; c.strokeText('PAID', 0, 0); c.fillStyle = P.red; c.fillText('PAID', 0, 0); c.strokeStyle = P.red; c.lineWidth = u * 0.1; const wd = c.measureText('PAID').width / 2 + u * 0.5; c.strokeRect(-wd, -u * 1.02, wd * 2, u * 1.9); c.restore(); }
      else if (m.kind === 'down') { c.strokeStyle = P.violet; c.lineWidth = Math.max(1, u * 0.045); c.globalAlpha = 1 - k; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = u * (0.2 + ease(clamp(k * 1.6)) * (0.35 + (i % 4) * 0.14)), px = clamp(x, L.bx, L.bx + S * u) + Math.cos(a) * r, py = clamp(y, L.by, L.by + S * u) + Math.sin(a) * r + k * u * 0.4; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(a + k * 3) * u * 0.1, py + u * 0.05, px + Math.cos(a + k * 3) * u * 0.2, py + Math.sin(a + k * 3) * u * 0.14); c.stroke(); } c.globalAlpha = 1; }
    }
    V.marks = V.marks.filter((m) => m.t < m.long);
  }
  function timetable(c, w, next, t, P) {
    const { cell, f } = L, take = next ? next.beats : 0;
    for (let i = 0; i < PART; i++) {
      const [x, y] = tick(L, i), v = windAt(w, i), gone = i < w.beat || !!w.offer, on = i >= w.beat && i < w.beat + take, now = w.fly && i === w.beat;
      const side = Math.floor(i / LOOP) % 2, bw = side ? f * 0.8 : cell, bh = side ? cell : f * 0.8;
      if (on || now) { c.fillStyle = P.red; c.fillRect(x - bw / 2 + (side ? 0 : 0.5), y - bh / 2 + (side ? 0.5 : 0), bw - (side ? 0 : 1), bh - (side ? 1 : 0)); }
      if (i === w.beat && !w.offer) { const go = Math.floor(i / LOOP) % 4, z = f * 0.2, q = [[1, 0], [0, 1], [-1, 0], [0, -1]][go], ex = x - q[0] * cell / 2, ey = y - q[1] * cell / 2; c.fillStyle = P.red; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - q[0] * z * 1.7 - q[1] * z * 1.9, ey - q[1] * z * 1.7 - q[0] * z * 1.9); c.lineTo(ex - q[0] * z * 1.7 + q[1] * z * 1.9, ey - q[1] * z * 1.7 + q[0] * z * 1.9); c.closePath(); c.fill(); c.strokeStyle = P.paper; c.lineWidth = 1.2; c.stroke(); }
      if (gone) { c.fillStyle = P.ink; const q = [[x - bw / 2, y - bh / 2], [x + bw / 2, y - bh / 2], [x + bw / 2, y + bh / 2], [x - bw / 2, y + bh / 2]]; rule(c, q, 0.8, Math.max(3, f * 0.16), Math.max(0.8, f * 0.045)); continue; }
      arrow(c, v, x, y, Math.min(cell, f) * 0.94, on || now ? P.paper : P.ink);
      c.fillStyle = P.ink; if (i % LOOP) { const z = Math.max(1, f * 0.03); side ? c.fillRect(x - bw / 2, y - (Math.floor(i / LOOP) === 1 ? 1 : -1) * cell / 2, f * 0.16, z) : c.fillRect(x - (Math.floor(i / LOOP) === 0 ? 1 : -1) * cell / 2, y - bh / 2, z, f * 0.16); }
    }
  }
  /** The portrait with its key, wherever a screen wants it. */
  show.portrait = (c, x, y, r, P, ground = true) => {
    r = Math.round(r / 10) * 10; x = Math.round(x); y = Math.round(y);      // whole pixels, or fine lines blur
    const pic = keep(`portrait/${r | 0}/${P.paper}/${ground}/${stage.dpr}`, () => { const s = document.createElement('canvas'), d = stage.dpr; s.width = Math.ceil(r * 2.5 * d); s.height = Math.ceil(r * 2.1 * d); const g = s.getContext('2d'); g.scale(d, d); g.translate(r * 1.2, r * 1.05); portrait(g, r, P.ink, P.paper, { pitch: Math.max(2.6, r / 50), ground, plate: P.plate }); return s; });
    c.drawImage(pic, x - r * 1.2, y - r * 1.05, r * 2.5, r * 2.1);
    const k = keyhole(r); key(c, x + k.x, y + k.y, k.size, V.key.v, P.red, P.paper);
  };
  /** The key alone in a ring of notches, one inked for each turn, for places too small for the portrait. */
  show.gauge = (c, x, y, r, P, turns, most) => {
    c.fillStyle = P.paper; c.strokeStyle = P.ink; c.lineWidth = 1.3; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.lineWidth = 0.7; c.beginPath(); c.arc(x, y, r * 0.68, 0, 7); c.stroke();
    for (let i = 0; i < most; i++) { const a = -Math.PI / 2 + (i + 0.5) / most * Math.PI * 2, h = Math.PI / most * 0.72; c.beginPath(); c.arc(x, y, r * 0.92, a - h, a + h); c.arc(x, y, r * 0.76, a + h, a - h, true); c.closePath(); if (i < turns) { c.fillStyle = P.red; c.fill(); } else { c.lineWidth = 0.9; c.stroke(); } }
    key(c, x - r * 0.06, y + r * 0.34, r * 0.98, V.key.v, P.red, P.paper, 0.2);
  };
  show.lay();
  /** What a place on the view is on the board, and which of the keeper's two things it is on. */
  seat().project = (u, v) => { if (!L) return null; const x = u * stage.w, y = v * stage.h, m = L.cell * 0.8, cards = app.match?.world?.offer; return { x: (x - L.bx) / L.cell - 0.5, y: (y - L.by) / L.cell - 0.5, on: x > L.bx - m && y > L.by - m && x < L.bx + L.cell * S + m && y < L.by + L.cell * S + m, ...(cards && x > L.bx && x < L.bx + S * L.cell ? { card: y < L.by + L.cell * S * 0.57 ? 0 : 1 } : {}) }; };
  app.bearer = show;
  return show;
}
