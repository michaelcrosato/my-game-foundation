// The show: a flat pink palm house going past, and a kettle in it. It answers the rules' events and decides nothing.
import { Blend, Match, Robot } from '../../base/index.js';
import { face } from './type/gluten-700.js';
import * as art from './art.js';
import { makeSounds, band } from './sounds.js';
import { RING, COL, COLS, STOREY, STOREYS, ringOf, ahead } from './rules.js';
const { PINK, SNOW, BLUE, GREEN, IRON, some } = art;
const ease = (from, to, rate, dt) => to + (from - to) * Math.exp(-rate * dt), hold = (v, a, b) => Math.max(a, Math.min(b, v));

export async function make(app, stage, tell) {
  await tell('Looking for a match', 0.4);
  await app.pane.useFace(face);
  makeSounds(app.sound); const music = band(app.sound);
  let st = null, extra = null;                             // st: what the picture remembers. extra: the kettle that runs behind the title
  const blend = new Blend();
  const fresh = () => { blend.clear(); return { cam: null, bits: [], lean: 0, squash: 0, squashV: 0, lid: 0, lidV: 0, run: 0, shake: 0, thaw: [], t: 0, beat: 0, wheels: 0, still: 0, ride: false, knock: 0, pale: { lean: 0, run: 0, lid: 0 } }; };
  const frame = () => { const w = stage.w, h = stage.h, up = h > w, u = up ? Math.max(w / 14, h / 30) : Math.min(w / 24, h / 13.5), title = !app.match; return { u, W: w / u, H: h / u, up, left: title ? (up ? 0.42 : 0.5) : up ? 0.24 : 0.27, low: up ? 0.34 : 0.38, under: up ? 4.4 : 1.7 }; };
  const bit = (b) => { if (st.bits.length > 260) st.bits.splice(0, 40); st.bits.push({ age: 0, rot: 0, vr: 0, vx: 0, vy: 0, fall: 0, ...b }); };
  const puffs = (x, y, n, push, r = 0.4) => { for (let i = 0; i < n; i++) { const a = some(i, st.t * 60) * 6.3, v = push * (0.3 + some(i + 9, st.t * 60)); bit({ kind: 'puff', x, y, vx: Math.cos(a) * v + 5, vy: Math.sin(a) * v, r: r * (0.6 + some(i, 3) * 0.9), life: 0.35 + some(i, 4) * 0.4 }); } };
  const shards = (x, y, n, push, on = 0) => { for (let i = 0; i < n; i++) { const a = some(i, st.t * 60 + 5) * 6.3, v = push * (0.3 + some(i + 3, st.t * 60)); bit({ kind: 'shard', x: x + some(i, 6) - 0.5, y: y - some(i, 7) * 0.4, vx: Math.cos(a) * v + on, vy: Math.sin(a) * v + push * 0.3, fall: 34, rot: a, vr: (some(i, 8) - 0.5) * 22, r: 0.16 + some(i, 9) * 0.34, col: i % 3 ? BLUE : SNOW, life: 1.1 }); } };
  const rumble = (a, b, ms) => { if (app.screen === 'play' && !app.demo && !app.hurrying) app.devices.seats[0].rumble?.(a, b, ms); };
  const catchUp = (s) => { if (s === app.match?.world || !app.match) app.clock.scale = 1; };

  const on = {
    whistle(e) { st.lidV += 9; st.squash = -0.2; puffs(e.x - 1, e.y + 0.3, 5, 5, 0.42); rumble(0.1, 0.35, 60); },
    dry() { st.lidV += 6; },
    choke(e) { st.lidV -= 6; puffs(e.x - 1, e.y + 0.2, 3, 2, 0.3); },
    ring(e) { st.squashV += 5 + e.power * 6; shards(e.x, e.y, 5, 5, 6); rumble(0.25, 0.3, 50); },
    gutter(e) { st.squashV += 5 + e.power * 6; rumble(0.3, 0.2, 50); },
    stamp(e) { st.squashV += 6 + e.power * 8; puffs(e.x, e.y + 0.1, 4, 4, 0.26); rumble(0.4, 0.1, 70); },
    crack(e) { shards(e.x, e.y, e.ridden ? 3 : 1, e.ridden ? 4 : 1.5, e.ridden ? 4 : 0); },
    smash(e) { shards(e.x, e.y, 22, 13, 9); puffs(e.x, e.y, 6, 9, 0.5); st.shake = Math.max(st.shake, 0.45); st.still = 0.045; rumble(0.6, 0.6, 120); },
    bump(e) { shards(e.x, e.y, 9, 7, -2); st.shake = Math.max(st.shake, 0.6); st.lidV += 14; st.knock = 1; rumble(1, 0.4, 200); },
    valve(e) { bit({ kind: 'ring', x: e.x, y: e.y, r: 1, life: 0.55, col: SNOW }); bit({ kind: 'ring', x: e.x, y: e.y, r: 0.4, life: 0.7, col: GREEN }); puffs(e.x, e.y, 26, 15, 0.8); shards(e.x, e.y, 12, 10, 4); st.shake = Math.max(st.shake, 0.7); st.still = 0.085; st.lidV += 10; app.sound.duck?.(0.45, 0.35); rumble(0.9, 0.9, 260); },
    storey(e) { st.thaw[e.storey - 1] = { x: st.k.d, t: 0 }; st.shake = 1; for (let i = 0; i < 40; i++) bit({ kind: 'lump', x: st.k.d - 8 + some(i, 1) * 34, y: e.y - some(i, 2) * STOREY, vx: 0, vy: 1 + some(i, 3) * 4, fall: 26, r: 0.16 + some(i, 4) * 0.3, life: 1.3 }); rumble(1, 1, 500); },
    roar(e) { for (let s = 0; s < STOREYS; s++) st.thaw[s] ??= { x: st.k.d, t: 0 }; puffs(e.x, e.y, 40, 22, 1.2); st.shake = 1; rumble(1, 1, 900); },
    frozen(e) { st.squashV += 3; puffs(e.x, e.y + 1.4, 4, 2, 0.3); rumble(0.5, 0, 500); },
  };

  const leaning = (k) => (k.cold ? 0 : k.steam ? 0.86 : k.on ? Math.atan(k.slope) * 0.7 - 0.1 : hold(k.vy * 0.022, -0.35, 0.3)), running = (k, dt) => (k.on ? k.v * dt * 1.75 : k.steam ? 26 * dt : 13 * dt);
  function stepped(world, first) {
    const dt = 1 / 60, k = world.k, F = frame();
    if (first || !st) { st = fresh(); for (let s = 0; s < world.storey; s++) st.thaw[s] = { x: k.d, t: 99 }; }      // a play that is taken up again: what had thawed is green
    st.k = k; st.t += dt; st.beat = (st.beat + dt * 2.6) % 1;
    blend.keep('k', [k.d, k.y], first);
    const want = hold(k.y - F.H * F.low + (k.steam ? 1.2 : k.vy < -8 ? -2.2 : 0), -F.under, STOREYS * STOREY + 12 - F.H);
    st.cam = st.cam === null ? want : ease(st.cam, want, want > st.cam ? 4 : 6.5, dt);
    st.cam = Math.min(st.cam, k.y - F.H * 0.1); st.cam = Math.max(st.cam, k.y + 2.4 - F.H * 0.97);
    blend.keep('cam', [st.cam], first);
    if (app.ghost && app.match?.world === world) { const g = app.ghost.world.k, p = st.pale; blend.keep('pale', [g.d, g.y], first); p.lean = ease(p.lean, leaning(g), 16, dt); if (!app.ghost.done) p.run += running(g, dt); p.lid = g.steam ? 0.55 + Math.sin(st.t * 61) * 0.3 : 0; }
    st.lean = ease(st.lean, leaning(k) + (k.hurt > 0.5 ? Math.sin(st.t * 40) * 0.25 : 0), 16, dt);
    st.squashV += (-st.squash * 420 - st.squashV * 21) * dt; st.squash = hold(st.squash + st.squashV * dt, -0.3, 0.34);
    st.lidV += ((k.steam ? 0.55 + Math.sin(st.t * 61) * 0.3 : 0) - st.lid) * 300 * dt - st.lidV * 13 * dt; st.lid = hold(st.lid + st.lidV * dt, 0, 1.8);
    const was = st.run; st.run += running(k, dt);
    if (k.on && !k.cold && Math.floor(was / Math.PI) !== Math.floor(st.run / Math.PI) && !app.hurrying && app.match?.world === world) app.sound.play('boot', { on: k.on, gain: 0.9 });
    st.shake = Math.max(0, st.shake - dt * 2.6); st.knock = Math.max(0, st.knock - dt * 2.5);
    for (const q of st.thaw) if (q) q.t += dt;
    for (let i = st.bits.length - 1; i >= 0; i--) { const b = st.bits[i]; b.age += dt; if (b.age > b.life) { st.bits.splice(i, 1); continue; } b.vy -= b.fall * dt; if (b.kind === 'puff') { b.vx *= 0.93; b.vy = b.vy * 0.93 + 0.12; } b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; if (b.fall && b.y < 0.08 && b.vy < 0) { b.y = 0.08; b.vy *= -0.3; b.vx *= 0.6; } }
  }
  /** How green storey s is at odometer x: the thaw runs out from where the last valve blew. */
  const thawed = (s, x) => { const q = st.thaw[s]; return q ? hold((q.t - Math.abs(x - q.x) / 42) * 1.5, 0, 1) : 0; };

  function paint(world, alpha, F) {
    const c = stage.begin(), { u, W, H } = F, w = stage.w, h = stage.h, k = world.k, [kd, ky] = blend.at('k', alpha), camY = blend.at('cam', alpha)[0], camX = kd - W * F.left;
    const sh = (app.settings.shake ?? 1) * st.shake ** 2 * 0.32, jx = Math.sin(st.t * 91) * sh, jy = Math.cos(st.t * 77) * sh, D = stage.dpr;
    const plane = (p) => { c.setTransform(u * D, 0, 0, -u * D, (-(camX * p) + jx) * u * D, (h + (camY * p + jy) * u) * D); return [camX * p - 1, camX * p + W + 1, camY * p - 1, camY * p + H + 1]; };
    c.fillStyle = PINK; c.fillRect(0, 0, w, h);
    let [x0, x1, y0, y1] = plane(0.22); art.glass(c, x0, x1, y0, y1);
    [x0, x1, y0, y1] = plane(0.45); art.ironwork(c, x0, x1, y0, y1, STOREY);
    // leaves, storey by storey
    [x0, x1, y0, y1] = plane(0.68);
    const sway = Math.sin(st.t * 1.3) * 0.5 + (k.steam ? 0.6 : 0), P = 3.9;
    for (let s = 0; s < STOREYS; s++) { const base = s * STOREY + (s ? 0.1 : -0.3); if (base > y1 || base + 6 < y0) continue;
      for (let i = Math.floor(x0 / P) - 1; i * P < x1 + 3; i++) { if (some(i, s) < 0.16) continue; const px = i * P + some(i, s + 30) * 1.6; art.plant(c, i * 7 + s * 131, px, base, thawed(s, px + camX * 0.32), sway + some(i, 2) * 0.4); } }

    // the ring itself
    [x0, x1, y0, y1] = plane(1);
    const from = camX - 6, at = (x) => from + ahead(ringOf(from), x);
    for (let s = 0; s < STOREYS; s++) { const y = s * STOREY + 5.55; if (y > y0 - 1 && y < y1 + 1) art.pipe(c, x0, x1, y, world.storey > s && thawed(s, kd) > 0); }
    for (const v of world.valves) { const x = at(v.x), py = v.s * STOREY + 5.55, state = v.open ? 'open' : v.s === world.storey ? 'next' : 'later'; if (x > x1 + 2) continue;
      c.fillStyle = state === 'later' ? art.FAR : IRON; c.fillRect(x - 0.17, Math.min(py, v.y), 0.34, Math.abs(v.y - py)); if (v.open) { c.fillStyle = art.LEAF; c.fillRect(x - 0.08, Math.min(py, v.y), 0.16, Math.abs(v.y - py)); }
      if (v.open && (st.t * 3 + v.x) % 1 < 0.7) { const q = (st.t * 3 + v.x) % 1; art.dot(c, SNOW, x + q * 1.4, v.y + 0.6 + q * 1.6, 0.32 * (1 - q)); }
      art.wheel(c, x, v.y, v.main ? 1.5 : 1, state, v.open ? -st.t * 5 : 0.3, Math.sin(st.beat * 6.28)); }
    for (const g of world.gutters) { if (g.s > world.storey) continue; const x = at(g.x); if (x < x1) art.gutter(c, x, g.y, g.w, g.w * hold(st.thaw[g.s - 1]?.t * 1.6 - Math.max(0, Math.abs(x - (st.thaw[g.s - 1]?.x ?? x)) - RING / 2) / 60 || 0, 0, 1), sway); }
    const under = -9; c.fillStyle = IRON; c.fillRect(x0, under, x1 - x0, -under);
    if (y0 < 0) floor(c, x0, x1);
    if (world.storey === 0) for (const q of world.heaps) { const x = at(q.x); if (x < x1 + 2) { if (k.d > q.gone) art.heap(c, q, x); } }
    for (const q of world.needles) { const x = at(q.x); if (x > x1 + 2 || q.s > world.storey) continue; const warm = q.s < world.storey - 1; if (k.d > q.gone && !warm) art.needles(c, q, x, k.steam && Math.abs(x - kd) < 9 ? 0.05 * Math.sin(st.t * 70) : 0); else art.rail(c, q, x); }

    // the road: last lap's ice ahead, this lap's steam behind
    const c0 = Math.floor(x0 / COL), c1 = Math.ceil(x1 / COL);
    for (let i = c0; i <= c1; i++) { const list = world.ice[((i % COLS) + COLS) % COLS], x = i * COL;
      for (const p of list) { const age = k.d - p.d, prev = world.ice[(((i - 1) % COLS) + COLS) % COLS], next = world.ice[(((i + 1) % COLS) + COLS) % COLS];
        if (age < 40) { const set = hold((age - 2.6) / 5, 0, 1), n = ((i % 9973) + 9973) % 9973; if (set > 0) art.plate(c, x, COL, p.a, p.b, n, set, !prev.some((q) => Math.abs(q.b - p.a) < 0.02), !next.some((q) => Math.abs(q.a - p.b) < 0.02)); if (age < 9) art.dot(c, SNOW, x + COL / 2, (p.a + p.b) / 2 - 0.1 - age * 0.05 + 0.16 * some(n, 11), (0.24 + 0.52 * Math.sin(Math.min(1, age / 9) ** 0.6 * Math.PI)) * (0.75 + 0.5 * some(n, 12))); }
        else art.plate(c, x, COL, p.a, p.b, ((i % 9973) + 9973) % 9973, age > RING * (app.numbers.keep - 1) ? 0.5 : 1, !prev.some((q) => Math.abs(q.b - p.a) < 0.02), !next.some((q) => Math.abs(q.a - p.b) < 0.02)); } }
    if (app.ghost && app.match?.world === world) pale(c, app.ghost.world, alpha, kd, x0, x1);
    for (const b of st.bits) if (b.kind !== 'shard' && b.kind !== 'lump') draw1(c, b);

    // the kettle
    c.save(); c.translate(kd, ky);
    if (k.steam) { const r = 1 + Math.sin(st.t * 73) * 0.16, s = Math.sin(st.lean), q = Math.cos(st.lean), tx = -1.28 * q - 0.88 * s, ty = 0.58 - 1.28 * s + 0.88 * q; c.fillStyle = SNOW; c.beginPath(); c.moveTo(tx + 0.12, ty + 0.16); c.quadraticCurveTo(tx - 1.2 * r, ty + 0.24, tx - 2 * r, ty - 0.5); c.quadraticCurveTo(tx - 1.1 * r, ty - 0.62, tx + 0.04, ty - 0.16); c.fill(); }
    art.kettle(c, { p: k.p,  lean: st.lean, squash: st.squash, lid: st.lid, step: st.run, air: !k.on, steam: k.steam, cold: k.cold, pale: k.hurt > 0 && Math.floor(st.t * 14) % 2 === 0 });
    c.restore();
    for (const b of st.bits) if (b.kind === 'shard' || b.kind === 'lump') draw1(c, b);

    // close to the glass: dark leaves whipping past, and the snow that gets in
    [x0, x1, y0, y1] = plane(1.45);
    c.fillStyle = IRON; for (let i = Math.floor(x0 / 9) - 1; i * 9 < x1 + 4; i++) { if (some(i, 50) < 0.35) continue; const x = i * 9 + some(i, 51) * 4, y = -F.under * 1.45 - 0.5; for (let q = 0; q < 5; q++) { const t = 0.6 + q * 0.5 + some(i, q) * 0.2, l = (F.up ? 3.6 : 1.9) * (0.7 + some(i, q + 5) * 0.5); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(t + 0.35) * l * 0.7, y + Math.sin(t + 0.35) * l * 0.8, x + Math.cos(t) * l, y + Math.sin(t) * l); c.quadraticCurveTo(x + Math.cos(t - 0.35) * l * 0.7, y + Math.sin(t - 0.35) * l * 0.8, x, y); c.fill(); } }
    c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = SNOW;
    for (let i = 0; i < 46; i++) { const p = 0.7 + some(i, 60) * 0.9, r = (0.035 + some(i, 61) * 0.06) * u, x = (((some(i, 62) * W * 1.4 - camX * p + Math.sin(st.t + i) * 0.4) % (W * 1.2)) + W * 1.2) % (W * 1.2) * u - W * 0.1 * u, y = (((some(i, 63) * H * 1.3 + st.t * (1.4 + p) + camY * p) % (H * 1.1)) + H * 1.1) % (H * 1.1) * u; c.fillRect(x, y, r * (1 + k.v * 0.05), r); }
    if (app.screen === 'play') marker(c, world, F, kd, camX, camY, w, h, u);
  }
  /** Who ran here before, laps ahead or behind: the gallery is a ring, so they are wherever in it they were at this moment. A run that froze stands there still. */
  function pale(c, w, alpha, kd, x0, x1) {
    const [d, y] = blend.at('pale', alpha) ?? [w.k.d, w.k.y], gap = ahead(ringOf(kd), ringOf(d)), x = kd + (gap > RING / 2 ? gap - RING : gap), k = w.k; if (x < x0 - 6 || x > x1 + 3) return;
    for (let i = Math.floor(d / COL) - 22; i < d / COL; i++) for (const p of w.ice[((i % COLS) + COLS) % COLS]) { const age = k.d - p.d, n = ((i % 9973) + 9973) % 9973; if (age >= 0 && age < 11) art.dot(c, art.GONE.skin, x + (i + 0.5) * COL - d, (p.a + p.b) / 2 - 0.1 - age * 0.05 + 0.16 * some(n, 11), 0.5 * Math.sin(Math.min(1, age / 11) ** 0.6 * Math.PI) * (0.6 + 0.5 * some(n, 12))); }
    c.save(); c.translate(x, y); art.kettle(c, { p: k.p, lean: st.pale.lean, squash: 0, lid: st.pale.lid, step: st.pale.run, air: !k.on, steam: k.steam, cold: false }, art.GONE); c.restore();
  }
  function floor(c, x0, x1) {
    const warm = thawed(0, st.k.d);
    c.fillStyle = '#542049'; c.fillRect(x0, -1.5, x1 - x0, 0.36); c.fillRect(x0, -2.5, x1 - x0, 0.2); c.fillRect(x0, -3.6, x1 - x0, 0.5);
    for (let i = Math.floor(x0 / 3); i * 3 < x1; i++) { c.fillRect(i * 3, -1.68, 0.3, 0.72); if (i % 2) c.fillRect(i * 3 + 1, -4, 0.22, 2.6); }
    c.fillStyle = warm > 0.5 ? GREEN : BLUE; c.fillRect(x0, -0.3, x1 - x0, 0.24); c.fillStyle = SNOW; c.beginPath(); c.moveTo(x0, 0.02); c.lineTo(x1, 0.02); const n = Math.ceil(x1 / 0.8); for (let i = n; i * 0.8 > x0 - 0.8; i--) c.lineTo(i * 0.8, -0.1 - (warm > 0.5 ? 0 : 0.28 * some(i, 70))); c.fill();
  }
  function draw1(c, b) {
    const q = b.age / b.life;
    if (b.kind === 'puff') art.dot(c, SNOW, b.x, b.y, b.r * Math.sin(Math.min(1, 0.25 + q) * Math.PI) + 0.02);
    else if (b.kind === 'lump') art.dot(c, SNOW, b.x, b.y, b.r * (1 - q * q));
    else if (b.kind === 'ring') { c.strokeStyle = b.col; c.lineWidth = 0.7 * (1 - q); c.beginPath(); c.arc(b.x, b.y, b.r + 7 * (1 - (1 - q) ** 3), 0, 7); c.stroke(); }
    else { const s = b.r * (q > 0.7 ? (1 - q) / 0.3 : 1), a = b.rot; c.fillStyle = b.col; c.beginPath(); c.moveTo(b.x + Math.cos(a) * s * 1.5, b.y + Math.sin(a) * s * 1.5); c.lineTo(b.x + Math.cos(a + 2.2) * s, b.y + Math.sin(a + 2.2) * s); c.lineTo(b.x + Math.cos(a + 3.9) * s, b.y + Math.sin(a + 3.9) * s); c.fill(); }
  }
  /** The next shut valve, on the edge it will come in from, at the height it hangs. */
  function marker(c, world, F, kd, camX, camY, w, h, u) {
    const v = world.valves.filter((q) => !q.open && q.s === world.storey).sort((a, b) => ahead(ringOf(kd - 2), a.x) - ahead(ringOf(kd - 2), b.x))[0]; if (!v || world.won !== null) return;
    const far = ahead(ringOf(kd - 2), v.x) - 2, sx = (kd + far - camX) * u, sy = h - (v.y - camY) * u, r = Math.min(26, h * 0.03 + 8), x = Math.min(sx, w - r * 2.1 - app.pane.safe.r), y = hold(sy, app.pane.inner.y + r * 4.2, h - r * 2.4);
    if (sx < w - 4 && Math.abs(y - sy) < r) return;
    const t = Math.atan2(sy - y, sx - x), pop = 1 + 0.12 * Math.sin(st.beat * 6.28);
    c.save(); c.translate(x, y); c.fillStyle = SNOW; c.beginPath(); c.arc(0, 0, r * 1.45, t + 0.55, t - 0.55 + Math.PI * 2); c.lineTo(Math.cos(t) * r * 2.15 * pop, Math.sin(t) * r * 2.15 * pop); c.fill(); art.wheel(c, 0, 0, r, 'shut', 0.3); c.restore();
  }

  const api = {
    on: Object.fromEntries(Object.entries(on).map(([n, f]) => [n, (e) => f(e)])),
    begin(world) { extra = null; st = null; stepped(world, true); }, stepped,
    get state() { return st; },
    draw(world, alpha, a, dt) {
      if (!world) {                                        // behind the title somebody is already running
        if (!extra) { const m = new Match(app.game, { seed: 5, options: { ...app.game.options }, numbers: app.numbers }); extra = { m, bot: new Robot(app.game, app.game.bots.able, 0, 5), left: 0 }; st = null; stepped(m.world, true); for (let i = 0; i < 60 * 14; i++) tick(extra, false); }
        extra.left += Math.min(dt, 0.1); while (extra.left > 1 / 60) { extra.left -= 1 / 60; tick(extra, true); if (extra?.m.result) { extra = null; return api.draw(null, 1, a, 0); } }
        world = extra.m.world; alpha = 1;
      } else if (st.still > 0 && !app.byHand) { st.still -= dt; app.clock.scale = 0.08; if (st.still <= 0) catchUp(world); }
      paint(world, alpha, frame());
      const k = world.k, play = app.screen === 'play' && !app.demo, cold = hold(1 - world.heat / 45, 0, 1);
      app.sound.hold('song', { gain: play && k.steam ? 0.17 : 0, pitch: 820 + (1 - k.p) * 900 + world.storey * 90 + Math.max(0, k.vy) * 14 });
      app.sound.hold('steam', { gain: play && k.steam ? 0.2 : 0 }); app.sound.hold('wind', { gain: play ? 0.12 + cold * 0.5 : 0.1, pitch: 380 + cold * 500 });
      music(world.storey, app.screen === 'play', play ? cold : 0);
    },
    settle() { if (st) { st.still = 0; st.shake = 0; } app.clock.scale = 1; },
  };
  function tick(x, seen) { const ev = x.m.step([x.bot.intent(x.m)]); if (seen) for (const e of ev) on[e.name]?.(e); else for (const e of ev) if (e.name === 'storey') st.thaw[e.storey - 1] = { x: x.m.world.k.d, t: 0 }; stepped(x.m.world, false); }
  const old = app.store.load('best', 1); if (old) { for (const cold in old) app.records.take({ cold: +cold }, { time: old[cold] }); app.store.erase('best'); }       // from before the base kept the bests
  await tell('Lighting the hob', 0.9);
  return api;
}
