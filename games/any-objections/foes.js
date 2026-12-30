// How each thing that objects behaves, and what the rules that stay in force do each step.
import { KINDS } from './heap.js';
import { near, turn, hurtMe, hurtFoe, shoot, zap } from './rules.js';

const TAU = Math.PI * 2, { hypot, atan2, cos, sin, min, max, abs, PI, exp } = Math;

export function spawn(w, c, k, x, y, how = null) {
  const K = KINDS[k], lvl = w.i, s = how === 'giant' ? 1.9 : how === 'tiny' ? 0.62 : 1;
  const hp = K.hp * (K.boss ? 1 + 0.18 * Math.max(0, w.act - 3) : 1 + lvl * 0.05 + lvl * lvl * 0.003 + max(0, lvl - 9) * 0.09) * (how === 'giant' ? 5 : how === 'tiny' ? 0.5 : 1);
  const f = { id: w.id++, k, x, y, vx: 0, vy: 0, a: atan2(-y, -x), r: K.r * (how === 'giant' ? 1.7 : how === 'tiny' ? 0.68 : 1), s, sp: K.sp * (how === 'giant' ? 0.8 : how === 'tiny' ? 1.2 : 1) * (1 + min(lvl, 24) * 0.008), hp, max: hp, t: c.rng() * 6, hit: 0, fl: 0, how, m: null, mt: 0, side: c.rng.chance(0.5) ? 1 : -1, in: abs(x) < w.W && abs(y) < w.H };
  w.foes.push(f); return f;
}
export function beginBoss(w, c, k) {
  const m = w.me, at = { mower: [m.x > 0 ? -w.W - 3 : w.W + 3, 0], cake: [0, -w.H - 2], ufo: [0, -w.H - 3], you: [-m.x, -m.y || -4], moon: [0, -w.H - 10] }[k];
  const f = spawn(w, c, k, at[0], at[1]); w.boss = f.id; f.tiers = 4; f.safe = k === 'you' ? 0.8 : 0.4; return f;
}
const mode = (f, m, t = 0) => { f.m = m; f.mt = t; };
const go = (f, dt, a, sp, grip = 5) => { const k = 1 - exp(-dt * grip); f.vx += (cos(a) * sp - f.vx) * k; f.vy += (sin(a) * sp - f.vy) * k; };

export function think(f, w, c) {
  const { rng, say } = c, dt = c.dtf, me = w.me; if (dt <= 0) return;
  if (f.love) { f.love -= dt; if (f.love <= 0) { f.dead = true; say('happy', { kind: f.k, x: f.x, y: f.y }); return; } if (f.wait > 0) f.wait -= dt; }
  const t = f.love ? near(w.foes, f.x, f.y, 14, (q) => !q.love && !q.dead) ?? me : me;
  let dx = t.x - f.x, dy = t.y - f.y; const d = hypot(dx, dy) || 1, to = atan2(dy, dx), wet = f.wet > 0 ? 0.72 : 1;
  let sway = f.how === 'drunk' ? sin(f.t * 2.3 + f.id) * 1.25 : 0;
  if (f.mt > 0) f.mt -= dt;
  if (f.love) { go(f, dt, to + sway * 0.3, t === me && d < 3 ? 0 : f.sp * 1.5); f.a += turn(f.a, to) * min(1, dt * 10); return; }
  switch (f.k) {
    case 'goose': case 'sprig': {
      const mad = f.hp < f.max || d < 4.5 ? 1.28 : 1; go(f, dt, to + sway + sin(f.t * 3 + f.id) * 0.28 * min(1, d / 5), f.sp * mad * wet, 6); f.a += turn(f.a, atan2(f.vy, f.vx)) * min(1, dt * 12); f.low = d < 4.5; if (f.k === 'goose' && rng.chance(dt * 0.16)) say('honk', { x: f.x, y: f.y }); break;
    }
    case 'wasp': {
      let a = to; const z = near(w.zones, f.x, f.y, 7.5, (q) => q.k === 'foam' || q.k === 'cheese'); if (z) a = atan2(z.y - f.y, z.x - f.x) + (hypot(z.x - f.x, z.y - f.y) < 1 ? 1.4 : 0);
      go(f, dt, a + sway + sin(f.t * 5.5 + f.id * 2) * 1.05, f.sp * (0.75 + 0.5 * (sin(f.t * 2.1 + f.id) > 0)) * (z ? 0.8 : 1), 5); f.a += turn(f.a, atan2(f.vy, f.vx)) * min(1, dt * 14); break;
    }
    case 'ex': {
      if (f.m === 'aim') { go(f, dt, to, 0, 8); f.a = to; if (f.mt <= 0) { const n = w.i > 9 ? 5 : 3; for (let i = 0; i < n; i++) shoot(w, f.x + cos(to) * 0.6, f.y + sin(to) * 0.6, to + (i - (n - 1) / 2) * 0.24, 7.6, 'rose', 5); say('throw', { x: f.x, y: f.y }); mode(f, 'walk', rng.range(1.7, 2.6)); } }
      else { const want = d > 7.5 ? 0 : d < 5 ? PI : PI / 2 * f.side; go(f, dt, to + want + sway, f.sp * wet * (f.in ? 1 : 1.8), 4); f.a += turn(f.a, to) * min(1, dt * 8); if (f.wall) { f.side *= -1; f.wall = 0; } if (f.mt <= 0 && f.in && d < 13) mode(f, 'aim', 0.5); } break;
    }
    case 'goat': {
      const g = !f.gift && f.m !== 'butt' ? near(w.gifts, f.x, f.y, 30, (q) => !q.lone && q.t > 1.6) : null;
      if (g) { const a = atan2(g.y - f.y, g.x - f.x); go(f, dt, a, f.sp * 1.15, 5); f.a += turn(f.a, a) * min(1, dt * 9); if (hypot(g.x - f.x, g.y - f.y) < 0.9) { g.dead = true; f.gift = g.kind; f.s *= 1.5; f.r *= 1.4; f.hp = f.max = f.max * 3; say('eaten', { kind: g.kind, x: f.x, y: f.y }); } break; }
      if (f.m === 'aim') { go(f, dt, f.a, 0, 9); f.a += turn(f.a, to) * min(1, dt * 5); if (f.mt <= 0) { mode(f, 'butt', 0.95); f.ba = f.a; f.wall = 0; say('bleat', { x: f.x, y: f.y }); } }
      else if (f.m === 'butt') { go(f, dt, f.ba, 15.5, 12); if (f.wall) { mode(f, 'dizzy', 0.9); f.wall = 0; say('wall', { x: f.x, y: f.y }); } else if (f.mt <= 0) mode(f, 'dizzy', 0.45); if (f.gift && rng.chance(dt * 9)) shoot(w, f.x, f.y, rng() * TAU, 6, 'cherry', 3); }
      else if (f.m === 'dizzy') { go(f, dt, f.a, 0, 5); if (f.mt <= 0) mode(f, null, 1); }
      else { go(f, dt, to + sway + f.side * 0.5, f.sp * wet * (f.in ? 1 : 2), 4); f.a += turn(f.a, to) * min(1, dt * 7); if (d < 9 && f.in && f.mt <= 0) mode(f, 'aim', 0.6); } break;
    }
    case 'piper': {
      go(f, dt, to + (d > 7 ? 0 : PI / 2 * f.side) + sway, f.sp * wet * (f.in ? 1 : 2.4), 4); f.a += turn(f.a, to) * min(1, dt * 6); if (f.wall) { f.side *= -1; f.wall = 0; }
      if (f.mt <= 0 && f.in) { mode(f, null, 3.1); f.blow = 0.5; } if (f.blow > 0) { f.blow -= dt; if (f.blow <= 0) { const n = 9, o = rng() * TAU; for (let i = 0; i < n; i++) shoot(w, f.x, f.y, o + (i / n) * TAU, 4.6, 'note', 6); say('pipes', { x: f.x, y: f.y }); } } break;
    }
    case 'hedge': go(f, dt, to + sway, f.sp * (f.in ? 1 : 2.2) * (0.6 + 0.8 * max(0, sin(f.t * 4))), 4); f.a += turn(f.a, to) * min(1, dt * 3); break;
    case 'cupid': {
      if (f.m === 'aim') { go(f, dt, to, 0, 6); f.a = to; if (f.mt <= 0) { shoot(w, f.x + cos(to) * 0.7, f.y + sin(to) * 0.7, to, 12.5, 'arrow', 3); w.bad.at(-1).from = f.id; say('bow', { x: f.x, y: f.y }); mode(f, null, rng.range(1.4, 2.4)); } }
      else { go(f, dt, to + (d > 7.5 ? 0 : d < 5.5 ? PI : PI / 2 * f.side) + sway, f.sp * (f.in ? 1.3 : 2.4), 3); f.a += turn(f.a, to) * min(1, dt * 8); if (f.wall) { f.side *= -1; f.wall = 0; } if (f.mt <= 0 && f.in) mode(f, 'aim', 0.75); } break;
    }
    case 'raptor': {
      if (f.m === 'crouch') { go(f, dt, to, 0, 10); f.a += turn(f.a, to) * min(1, dt * 9); if (f.mt <= 0) { mode(f, 'leap', 0.5); const px = me.x + me.vx * 0.2 - f.x, py = me.y + me.vy * 0.2 - f.y, l = min(10, hypot(px, py)); f.ba = atan2(py, px); f.lv = max(9, l / 0.5); say('screech', { x: f.x, y: f.y }); } }
      else if (f.m === 'leap') { f.vx = cos(f.ba) * f.lv; f.vy = sin(f.ba) * f.lv; if (f.mt <= 0) mode(f, 'rest', 0.7); }
      else if (f.m === 'rest') { go(f, dt, f.a, 0, 6); if (f.mt <= 0) mode(f, null, rng.range(0.5, 1.6)); }
      else { go(f, dt, to + (d > 8 ? 0.2 : d < 5 ? PI * 0.7 : PI / 2) * f.side + sway, f.sp * wet, 6); f.a += turn(f.a, atan2(f.vy, f.vx)) * min(1, dt * 10); if (f.mt <= 0 && f.in && d < 9) mode(f, 'crouch', 0.5); } break;
    }
    case 'tier': { if (f.m !== 'roll') { mode(f, 'roll', 1e9); f.ba = to; } if (f.wall) { f.wall = 0; f.ba = to + rng.range(-0.5, 0.5); say('wall', { x: f.x, y: f.y }); } f.ba += turn(f.ba, to) * dt * 0.7; go(f, dt, f.ba, f.sp * 1.4, 4); f.a = f.ba; break; }
    case 'mower': {
      const worn = f.hp < f.max * 0.5;
      if (f.m === 'charge') { go(f, dt, f.ba, worn ? 19 : 16, 9); if (f.wall && f.in) { f.wall = 0; mode(f, 'stuck', worn ? 0.5 : 0.95); say('crash', { x: f.x, y: f.y }); for (let i = 0; i < 9; i++) shoot(w, f.x, f.y, (i / 9) * TAU, 6, 'clip', 4); } else if (f.mt <= 0) mode(f, 'drive', 2.2); }
      else if (f.m === 'stuck') { go(f, dt, f.a, 0, 9); if (f.mt <= 0) mode(f, 'drive', worn ? 1.4 : 2.4); }
      else if (f.m === 'rev') { go(f, dt, f.a + PI, 1.5, 5); f.a += turn(f.a, to) * min(1, dt * 6); f.ba = f.a; if (f.mt <= 0) { mode(f, 'charge', 1.7); f.wall = 0; say('rev', { x: f.x, y: f.y }); } }
      else { if (!f.m) mode(f, 'drive', 2.6); f.a += max(-2.3, min(2.3, turn(f.a, to) * 4)) * dt; go(f, dt, f.a, f.sp, 5); f.spit = (f.spit ?? 0) - dt; if (f.spit <= 0 && f.in) { f.spit = worn ? 0.16 : 0.24; f.sd = -(f.sd ?? 1); shoot(w, f.x, f.y, f.a + (PI / 2) * f.sd + rng.range(-0.3, 0.3), 6, 'clip', 4); } if (f.mt <= 0 && f.in) mode(f, 'rev', 0.75); } break;
    }
    case 'cake': {
      const want = Math.ceil((f.hp / f.max) * 4); if (want < f.tiers && f.hp > 0) { f.tiers = want; f.r = 1.05 + want * 0.22; const g = spawn(w, c, 'tier', f.x, f.y); g.ba = to + PI; g.in = true; mode(g, 'roll', 1e9); say('tier', { x: f.x, y: f.y, left: want }); }
      if (f.m === 'hop') { f.calm = f.mt > 0.12 ? 1 : 0; f.z = sin((1 - max(0, f.mt) / 0.62) * PI) * 2.6; if (f.mt <= 0) { f.z = 0; f.calm = 0; f.vx = f.vy = 0; mode(f, 'sit', 0.35 + f.tiers * 0.17); const n = 9 + (4 - f.tiers) * 2, o = rng() * TAU; for (let i = 0; i < n; i++) shoot(w, f.x, f.y, o + (i / n) * TAU, 5.4, 'cherry', 5); say('splat', { x: f.x, y: f.y }); if (d < f.r + 1) hurtMe(w, c, f.x, f.y, 'cake'); } }
      else { go(f, dt, to, 0, 9); f.a = to; if (f.mt <= 0) { mode(f, 'hop', 0.62); const l = min(8.5, d); f.vx = cos(to) * l / 0.62; f.vy = sin(to) * l / 0.62; f.calm = 1; say('hop', { x: f.x, y: f.y }); } } break;
    }
    case 'ufo': {
      const worn = f.hp < f.max * 0.5; f.spin = (f.spin ?? 0) + dt * 1.7;
      if (f.m === 'beam') { go(f, dt, to, f.sp * 0.7, 3); f.beam = 1; const R = 2.7; if (d < R) { me.vx -= (dx / d) * 24 * dt; me.vy -= (dy / d) * 24 * dt; if (d < 1.15) hurtMe(w, c, f.x + 0.1, f.y, 'ufo'); } for (const t of w.tables) { const q = hypot(t.x - f.x, t.y - f.y); if (q < 5) { t.vx += (f.x - t.x) / q * 26 * dt; t.vy += (f.y - t.y) / q * 26 * dt; } } if (f.mt <= 0) { mode(f, 'drop', 0.8); f.beam = 0; } }
      else if (f.m === 'drop') { go(f, dt, to, 0, 5); if (f.mt <= 0) { const k = rng.pick(w.pool.filter((q) => KINDS[q].cost < 2.7)) ?? 'goose'; for (let i = 0; i < (KINDS[k].cost > 1.5 ? 2 : 5); i++) { const g = spawn(w, c, k, f.x + rng.range(-1, 1), f.y + rng.range(-1, 1), rng.chance(0.3) ? 'tiny' : null); g.in = true; g.fl = 0.3; g.vx = rng.range(-8, 8); g.vy = rng.range(-8, 8); } say('dropped', { kind: k, x: f.x, y: f.y }); mode(f, 'spiral', 3); } }
      else if (f.m === 'spiral') { go(f, dt, atan2(-f.y * 0.8 - 2 - f.y, -f.x), 2.5, 2); f.spit = (f.spit ?? 0) - dt; if (f.spit <= 0) { f.spit = 0.15; for (let i = 0; i < (worn ? 3 : 2); i++) shoot(w, f.x, f.y, f.spin * 1.25 + i * TAU / (worn ? 3 : 2), 6, 'lamp', 6); say('spit', { x: f.x, y: f.y }); } if (f.mt <= 0) mode(f, 'beam', 3.4); }
      else mode(f, 'spiral', 2.2); f.a = f.spin; break;
    }
    case 'you': {
      const mx = -me.x, my = -me.y;
      if (f.m === 'warn') { go(f, dt, to, 0, 9); f.a = to; if (f.mt <= 0) { mode(f, 'twirl', 0.5); f.ba = to; say('twirl', { x: f.x, y: f.y, n: 0, dark: 1 }); } }
      else if (f.m === 'twirl') { f.vx = cos(f.ba) * 19; f.vy = sin(f.ba) * 19; for (const s of w.shots) if (!s.dead && hypot(s.x - f.x, s.y - f.y) < 2) { s.dead = true; shoot(w, s.x, s.y, atan2(-s.vy, -s.vx), 9, 'doubt', 3); } if (d < 1.9) hurtMe(w, c, f.x, f.y, 'you'); if (f.mt <= 0) mode(f, null, 2.6); }
      else { const a = atan2(my - f.y, mx - f.x), l = hypot(mx - f.x, my - f.y); go(f, dt, a, min(f.sp * 1.2, l * 4), 7); f.a = to; f.spit = (f.spit ?? 1) - dt; if (f.spit <= 0) { f.n = (f.n ?? 0) + 1; f.spit = f.n % 5 ? 0.13 : 1.15; shoot(w, f.x + cos(to) * 0.8, f.y + sin(to) * 0.8, to + rng.range(-0.05, 0.05), 10.5, 'doubt', 3); if (f.hp < f.max * 0.5) for (const s of [-1, 1]) shoot(w, f.x, f.y, to + s * 0.4, 8.5, 'doubt', 3); say('spit', { x: f.x, y: f.y }); } if (f.mt <= 0) mode(f, 'warn', 0.55); } break;
    }
    case 'moon': {
      const part = f.hp / f.max, home = -w.H - 3.6; f.y += (home - f.y) * min(1, dt * 0.9); f.vx = 0; f.vy = 0; f.x = sin(f.t * 0.33) * 7.5; f.in = true; f.mood = part > 0.66 ? 0 : part > 0.33 ? 1 : 2;
      if (f.y < home - 1.2) { f.safe = 0.1; break; }
      if (d < f.r + 0.3) hurtMe(w, c, f.x, f.y, 'moon');
      if (f.m === 'rocks') { f.spit = (f.spit ?? 0) - dt; if (f.spit <= 0) { f.spit = 0.62 - f.mood * 0.12; const x = f.x + rng.range(-3, 3), y = f.y + 4; shoot(w, x, y, atan2(me.y - y, me.x - x) + rng.range(-0.2, 0.2), 6.4, 'crater', 7); say('rock', { x, y }); } if (f.mt <= 0) mode(f, 'wait', 0.7); }
      else if (f.m === 'tide') { const k = f.mt > 1.6 ? 1 : f.mt > 1.1 ? 0 : -1.5; w.tide = k; me.vx += (dx / -d) * -k * 0 + ((f.x - me.x) / d) * 15 * k * dt; me.vy += ((f.y - me.y) / d) * 15 * k * dt; for (const t of w.tables) { t.vx += ((f.x - t.x) / 12) * 14 * k * dt; t.vy += -14 * k * dt; } for (const g of w.foes) if (g !== f) g.vy -= 12 * k * dt; if (f.mt <= 0) { w.tide = 0; mode(f, 'wait', 0.5); } }
      else if (f.m === 'rays') { f.spit = (f.spit ?? 0) - dt; if (f.spit <= 0) { f.spit = 0.17; f.n = (f.n ?? 0) + 1; for (let i = 0; i < 2 + f.mood; i++) shoot(w, f.x, f.y + 4.4, PI / 2 + sin(f.n * 0.21 + i * 2.1) * 1.25, 6.4, 'lamp', 7); say('spit', { x: f.x, y: f.y }); } if (f.mt <= 0) mode(f, 'wait', 0.6); }
      else if (f.m === 'geese') { if (f.mt <= 0) { const k = rng.pick(w.pool); for (let i = 0; i < 5 + f.mood; i++) { const g = spawn(w, c, k, f.x + (i - 2.5) * 1.4, -w.H + 0.8, rng.pick(['tiny', 'fire', 'drunk', null])); g.fl = 0.4; g.vy = 11; g.in = true; } say('dropped', { kind: k, x: f.x, y: -w.H }); mode(f, 'wait', 1); } }
      else if (f.mt <= 0) { const next = ['rocks', 'rays', 'tide', 'geese'][(f.turn = ((f.turn ?? -1) + 1) % 4)]; mode(f, next, { rocks: 3.4, rays: 3.2, tide: 3.2, geese: 0.6 }[next]); if (next === 'tide') say('tide', { x: f.x, y: f.y }); }
      const was = f.was ?? 0; if (f.mood !== was) { f.was = f.mood; say('eclipse', { x: f.x, y: f.y, n: f.mood }); } break;
    }
  }
}

/** The rules that stay: water, wind, lightning, light, fireworks. The newest is at its worst for its first quarter of a minute. */
export function hazards(w, c) {
  const { rng, say } = c, R = w.rules, dt = c.dtf, me = w.me; if (w.freshT > 0) w.freshT -= dt; const fresh = (k) => (w.fresh === k && w.freshT > 0), busy = w.phase === 'fight';
  w.boss = w.foes.find((f) => KINDS[f.k].boss && !f.dead)?.id ?? null;
  // the lawn: sprinklers
  if (R.lawn) {
    w.jets ??= [{ x: -w.W * 0.66, y: 0.6, a: 0, s: 1 }, { x: w.W * 0.66, y: 0.6, a: PI, s: -1 }, { x: 0, y: -w.H * 0.66, a: 1, s: 1 }, { x: 0, y: w.H * 0.74, a: 2, s: -1 }];
    w.jets.forEach((j, i) => { j.up = min(1, max(0, (j.up ?? 0) + (i < 2 || fresh('lawn') ? dt * 2 : -dt * 2))); if (!j.up) return; j.a += j.s * dt * (fresh('lawn') ? 1.5 : 0.85); const ca = cos(j.a), sa = sin(j.a);
      const push = (o, k) => { const dx = o.x - j.x, dy = o.y - j.y, l = dx * ca + dy * sa; if (l < 0 || l > 7 || abs(dx * sa - dy * ca) > 0.45 + l * 0.09) return false; o.vx += ca * k * dt; o.vy += sa * k * dt; return true; };
      if (push(me, 46)) me.fizz = min(1, me.fizz + dt * 0.1); for (const f of w.foes) if (push(f, KINDS[f.k].heavy ? 6 : 44)) f.wet = 3; for (const t of w.tables) push(t, 16); });
  } else w.jets = null;
  // the moon, from behind the hedge
  if (R.rocks && !w.foes.some((f) => f.k === 'moon')) { w.rock = (w.rock ?? 0.6) - dt; if (w.rock <= 0 && busy) { w.rock = fresh('rocks') ? 1.25 : w.act === 0 ? 5 : 8; const x = w.W * 0.6, y = -w.H - 5, a = atan2(me.y + me.vy * 0.5 - y, me.x + me.vx * 0.5 - x) + rng.range(-0.16, 0.16); shoot(w, x, y, a, 9.5, 'crater', 4); say('rock', { x, y }); } }
  // the weather, and later on gravity: something is always leaning on everything
  let wx = 0, wy = 0;
  if (R.weather && !R.gravity) { const g = (fresh('weather') ? 9.5 : w.act === 1 ? 6 : 2.6) * (0.55 + 0.45 * sin(w.gust = (w.gust ?? 0) + dt * 0.8)), a = 0.5 + sin((w.gust ?? 0) * 0.27) * 1.6; wx = cos(a) * g; wy = sin(a) * g * 0.7; w.bolt = (w.bolt ?? 2) - dt; if (w.bolt <= 0 && busy) { w.bolt = fresh('weather') ? 1.7 : w.act === 1 ? 4.2 : 8; const at = rng.chance(0.55) ? me : rng.pick(w.foes.length ? w.foes : [me]); w.zones.push({ k: 'bolt', x: at.x + rng.range(-1.5, 1.5), y: at.y + rng.range(-1.5, 1.5), r: 1.55, t: 0, life: 1.05 }); } }
  if (R.gravity) { const a = (w.gust = (w.gust ?? 0) + dt * 0.35), g = fresh('gravity') ? 8 : 3.2; wx = cos(a) * g; wy = sin(a) * g; }
  w.wind.x += (wx - w.wind.x) * min(1, dt * 1.5); w.wind.y += (wy - w.wind.y) * min(1, dt * 1.5);
  // the DJ: lanes light up on the beat, then they're hot
  if (R.dj && w.act >= 2) {
    w.beat += dt * 2.1; w.lanes ??= []; w.nextLane = (w.nextLane ?? 1) - dt;
    if (w.nextLane <= 0 && busy) { const hot = fresh('dj'); w.nextLane = hot ? 1.9 : w.act === 2 ? 4.4 : 8; const v = rng.chance(0.55), n = v ? 11 : 7, some = rng.shuffle([...Array(n).keys()]).slice(0, hot ? (v ? 4 : 3) : v ? 3 : 2); for (const i of some) w.lanes.push({ v, at: v ? -w.W + (i + 0.5) * (2 * w.W / n) : -w.H + (i + 0.5) * (2 * w.H / n), w: v ? 2 * w.W / n : 2 * w.H / n, t: 0 }); say('lanes', { n: some.length }); }
    for (const l of w.lanes) { const was = l.t; l.t += dt; const on = l.t > 1.15 && l.t < 1.5; if (was <= 1.15 && l.t > 1.15) { if (!w.lanes.some((q) => q !== l && q.said === w.pt)) say('drop', {}); l.said = w.pt; for (const f of w.foes) if (abs((l.v ? f.x : f.y) - l.at) < l.w / 2 && !KINDS[f.k].boss) hurtFoe(w, c, f, 3, 0, 0, 'light'); } if (on && abs((l.v ? me.x : me.y) - l.at) < l.w / 2 - 0.1) hurtMe(w, c, me.x + rng.range(-1, 1), me.y, 'light'); }
    w.lanes = w.lanes.filter((l) => l.t < 1.7);
  } else if (w.lanes?.length) w.lanes = [];
  // fireworks
  if (R.fireworks) { w.fuse = (w.fuse ?? 1) - dt; if (w.fuse <= 0 && busy) { w.fuse = fresh('fireworks') ? 0.75 : w.act === 2 ? 3 : 4; const at = rng.chance(0.5) ? { x: me.x + me.vx * 0.5, y: me.y + me.vy * 0.5 } : { x: rng.range(-w.W, w.W), y: rng.range(-w.H, w.H) }; w.zones.push({ k: 'rocket', x: max(-w.W, min(w.W, at.x + rng.range(-2, 2))), y: max(-w.H, min(w.H, at.y + rng.range(-2, 2))), r: 1.9, t: 0, life: 1.25 }); say('launch', { x: at.x }); } }
}
