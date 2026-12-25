// The rules: a frog that runs, jumps, clings and swings by its tongue. Plain data in, plain data out.
import { LEVELS, lineAt } from './levels.js';

export const HALF = 0.36, TALL = 0.8, MOUTH = 0.5;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function begin({ options }) {
  const level = clamp(options.level ?? 0, 0, LEVELS.length - 1), l = LEVELS[level];
  return {
    level, t: 0, dead: 0, goal: 0, falls: 0, licks: 0, flower: -1, far: 0, over: false,
    safe: [...l.start], from: [...l.start], why: '', flies: l.flies.map(() => false), hs: l.hooks.map(() => 0), ps: l.plats.map(() => 0),
    b: newFrog(l.start[0], l.start[1]),
  };
}
const newFrog = (x, y) => ({ x, y, vx: 0, vy: 0, g: -1, face: 1, late: 0, early: 0, wall: 0, wallT: 0, lock: 0, rise: false, reach: false, rope: -1, L: 0, zip: false, last: -1, lastT: 0, chain: 0, air: 0, flick: 0, want: 0, stick: 0 });

// ---- where moving things are, at any time ----
export const hookAt = (l, w, i, t = w.t) => { const h = l.hooks[i], a = h.per ? (t / h.per + (h.ph ?? 0)) * TAU : 0; return [h.x + (h.ax ? Math.sin(a) * h.ax : 0), h.y + (h.ay ? Math.sin(a * (h.ax ? 2 : 1)) * h.ay : 0) + (h.sink ? w.hs[i] * h.sink : 0)]; };
export const platAt = (p, t) => { if (!p.per) return [p.x, p.y]; const a = (t / p.per + (p.ph ?? 0)) * TAU; return [p.x + (p.ax ? Math.sin(a) * p.ax : 0), p.y + (p.ay ? Math.sin(a) * p.ay : 0)]; };
/** A cloud under your feet counts to 0.55 and is gone; from 2.4 it comes back. */
export const platGone = (p, s) => p.puff && s > 0.55;
export const hookGone = (h, s) => (h.once ? s < 0 : h.sink ? s < 0 : false);
/** A heron stands, tips its head back, stabs, and stands again: 0 to 1 is how far down the beak is. */
export const birdAt = ([, , per, ph], t) => { const u = (t + ph) % per; return u < 1.2 ? 0 : u < 1.75 ? -(u - 1.2) / 0.55 : u < 1.83 ? (u - 1.75) / 0.08 : u < 2.15 ? 1 : Math.max(0, 1 - (u - 2.15) / 0.3); };
/** A pike's leap: its height over the water, or null while it is under it. */
export const pikeAt = ([, high, per, ph], t) => { const u = ((t + ph) % per) / 1.3; return u < 1 ? high * 4 * u * (1 - u) : null; };
/** Lightning: 0 quiet, up to 1 while it warns, 2 while it strikes. */
export const boltAt = ([, , per, ph], t) => { const u = (t + ph) % per; return u < 1.5 ? 0 : u < 2.4 ? (u - 1.5) / 0.9 : u < 2.6 ? 2 : 0; };

/** The hook the tongue would take now, or -1. Ahead beats behind, and near beats far. */
export function pickHook(w, l, n, dir) {
  const b = w.b, mx = b.x, my = b.y - MOUTH; let best = -1, low = Infinity;
  for (let i = 0; i < l.hooks.length; i++) {
    const h = l.hooks[i]; if (Math.abs(h.x - mx) > 12 || hookGone(h, w.hs[i]) || (b.last === i && b.lastT > 0)) continue;
    const [hx, hy] = hookAt(l, w, i), dx = hx - mx, dy = hy - my, d = Math.hypot(dx, dy);
    if (d > n.reach || d < 0.4 || dy > (h.zip ? 2 : -0.4)) continue;
    if (dx * dir < -4.6) continue;
    const cost = d - dx * dir * 0.9 + (dx * dir < -1 ? 3 : 0);
    if (cost < low) { low = cost; best = i; }
  }
  return best;
}

export function step(w, { seats, n, dt, say, end }) {
  const s = seats[0], l = LEVELS[w.level];
  move(w, l, s.stick('move').x, s.pressed('jump'), s.down('jump'), n, dt, say);
  if (w.goal > 0.9 && !w.over) { w.over = true; end({ won: true, level: w.level, time: w.t, flies: w.flies.filter(Boolean).length, falls: w.falls, score: 1000 + w.flies.filter(Boolean).length * 100 }); }
}

/** One step of the frog and its level. The robots call it too, to think ahead. */
export function move(w, l, x, pressed, held, n, dt, say) {
  const b = w.b, G = l.gravity;
  if (w.goal > 0) { lickGoal(w, l, dt); return; }
  w.t += dt;
  // things that come back by themselves
  for (let i = 0; i < l.hooks.length; i++) {
    const h = l.hooks[i]; let v = w.hs[i]; if (!h.sink && !h.once) continue;
    if (v < 0) { v += dt; if (v >= 0) v = 0; } else if (b.rope === i) { v += dt; if (v > (h.sink ? 1.6 : 1.5)) { letGo(w, l, n, say, true); v = -1.8; say('burst', { x: h.x, y: h.y, i }); } } else if (h.once && v > 0) { v = -2.6; say('burst', { x: h.x, y: h.y, i }); } else if (h.sink && v > 0) v = Math.max(0, v - dt * 0.8);
    w.hs[i] = v;
  }
  for (let i = 0; i < l.plats.length; i++) { const p = l.plats[i]; if (!p.puff) continue; let v = w.ps[i]; if (v > 0 || b.g === i) { const was = v; v += dt; if (was <= 0.55 && v > 0.55) say('puff', { x: p.x + p.w / 2, y: p.y, w: p.w }); if (v > 2.6) v = 0; w.ps[i] = v; } }
  if (w.dead > 0) { w.dead -= dt; spat(w); if (w.dead <= 0) { w.dead = 0; Object.assign(b, newFrog(w.safe[0], w.safe[1])); w.hs.fill(0); w.ps.fill(0); say('back', { x: b.x, y: b.y }); } return; }

  if (Math.abs(x) < 0.15) x = 0; else if (b.lock <= 0 && b.rope < 0) b.face = Math.sign(x);
  b.late = b.g >= 0 ? n.late : Math.max(0, b.late - dt); b.early = pressed ? n.early : Math.max(0, b.early - dt);
  b.lastT = Math.max(0, b.lastT - dt); b.lock = Math.max(0, b.lock - dt); b.wallT = b.wall ? 0.1 : Math.max(0, b.wallT - dt); if (b.wall) b.wallSide = b.wall;
  if (b.g >= 0) { b.air = 0; b.chain = 0; } else b.air += dt;
  b.want = pressed && b.g < 0 ? 0.16 : Math.max(0, (b.want ?? 0) - dt); if (!held && b.want <= 0) b.reach = false;      // a tap a moment too soon still counts
  if (b.g >= 0) { const p = l.plats[b.g]; if (p.per) { const [ax, ay] = platAt(p, w.t), [bx] = platAt(p, w.t - dt); b.x += ax - bx; b.y = ay; b.carry = (ax - bx) / dt; } else b.carry = 0; }

  if (b.rope >= 0) swing(w, l, x, held, n, dt, G, say);
  else {
    const top = n.run, rate = x ? (b.g >= 0 ? n.go : n.go * 0.55) : b.g >= 0 ? n.stop : 9;
    if (b.lock <= 0) { const want = x * top; if (x && Math.sign(b.vx) === Math.sign(x) && Math.abs(b.vx) > top * Math.abs(x)) b.vx -= Math.sign(b.vx) * Math.min((b.g >= 0 ? 16 : 3) * dt, Math.abs(b.vx) - Math.abs(want)); else b.vx += clamp(want - b.vx, -rate * dt, rate * dt); }
    if (b.early > 0 && b.late > 0) { b.vy = -n.jump; b.vx += (b.carry ?? 0) * 0.6; b.g = -1; b.late = b.early = 0; b.rise = true; say('jump', { x: b.x, y: b.y }); }
    else if (b.early > 0 && b.wallT > 0 && b.g < 0) { b.vx = -b.wallSide * 7.4; b.vy = -n.jump * 1.02; b.face = -b.wallSide; b.lock = 0.1; b.wallT = b.early = 0; b.wall = 0; b.rise = true; say('kick', { x: b.x + b.wallSide * HALF, y: b.y - 0.4 }); }
    else if (pressed && b.g < 0) b.reach = true;
    if (held && !b.reach && b.g < 0 && b.air > 0.4 && b.vy > 3) b.reach = true;      // held since the jump: on the way down it licks too
    if (b.reach && b.rope < 0 && b.g < 0) { const i = pickHook(w, l, n, x || Math.sign(b.vx) || b.face); if (i >= 0) grab(w, l, i, x, n, say); }
    if (b.rise && !held && b.vy < -5) { b.vy *= 0.5; b.rise = false; } if (b.vy >= 0) b.rise = false;
    if (b.rope < 0) {
      const slow = Math.abs(b.vy) < 2.4 && held ? 0.62 : 1;
      b.vy = Math.min(n.drop, b.vy + n.fall * (b.vy > 0 ? 1.12 : 1) * slow * G * dt);
      for (const [wx, wy, ww, wh, ax, ay] of l.winds ?? []) if (b.x > wx && b.x < wx + ww && b.y > wy && b.y < wy + wh) { b.vx += ax * dt; b.vy = Math.max(-15, b.vy + ay * dt); }
      if (b.wall && x === b.wall && b.vy > n.cling) b.vy = Math.max(n.cling, b.vy - 90 * dt);
    }
  }
  slide(w, l, dt, say);
  touch(w, l, n, say);
}

/** Whatever caught you doesn't like the taste: it holds you for a moment and spits you back to the last safe spot, tumbling. */
export const SPIT = 0.78, HELD = 0.2;
function spat(w) {
  const b = w.b, held = w.why === 'fall' || w.why === 'thorn' || w.why === 'bolt' ? 0.04 : HELD, k = clamp((SPIT - w.dead - held) / (SPIT - held), 0, 1), [ax, ay] = w.from, [bx, by] = w.safe, high = 2.6 + Math.hypot(bx - ax, by - ay) * 0.13;
  b.x = ax + (bx - ax) * k; b.y = ay + (by - ay) * k - 4 * k * (1 - k) * high; b.vx = b.vy = 0; b.g = -1; b.face = 1;
}
function grab(w, l, i, x, n, say) {
  const b = w.b, h = l.hooks[i], [hx, hy] = hookAt(l, w, i), dx = b.x - hx, dy = b.y - MOUTH - hy, d = Math.hypot(dx, dy) || 1;
  const dir = Math.sign(x || b.vx || b.face); b.rope = i; b.L = d; b.reach = false; b.stick = 0.13; b.want = 0; b.chain++; w.licks++; b.zip = !!h.zip; b.rise = false;
  // caught late, with the thing already behind you: no swing back, the tongue flicks you on over it
  b.flick = !h.zip && -dx * dir < -0.7 && b.vx * dir > 1.5 ? 0.15 * dir : 0;
  if (h.once) w.hs[i] = Math.max(w.hs[i], 0.001);
  if (h.zip) { b.vx = -dx / d * n.zip; b.vy = -dy / d * n.zip; } else if (!b.flick) {
    // what you fall with becomes swing: the later you catch, the faster you go
    const tx = -dy / d, ty = dx / d, along = b.vx * tx + b.vy * ty, fast = Math.hypot(b.vx, b.vy), way = Math.abs(along) > 2 ? Math.sign(along) : Math.sign((x || b.face) * tx) || 1, v = way * clamp(Math.max(Math.abs(along), fast * 0.86, 6), 0, 14.5);
    b.vx = tx * v; b.vy = ty * v;
  }
  say('lick', { x: hx, y: hy, i, d, chain: b.chain, look: h.look, late: !!b.flick });
}
function letGo(w, l, n, say, lost = false) {
  const b = w.b, i = b.rope; if (i < 0) return;
  b.rope = -1; b.last = i; b.lastT = 0.4; b.zip = false; b.flick = 0;
  if (!lost) { b.vx *= 1.06; b.vy = b.vy * 1.06 - (b.vy < 3 ? n.pop : 0); }
  const v = Math.hypot(b.vx, b.vy); if (v > 17.5) { b.vx *= 17.5 / v; b.vy *= 17.5 / v; }
  if (Math.abs(b.vx) > 1) b.face = Math.sign(b.vx);
  say('let', { x: b.x, y: b.y - MOUTH, v });
}
function swing(w, l, x, held, n, dt, G, say) {
  const b = w.b, i = b.rope, h = l.hooks[i], [hx, hy] = hookAt(l, w, i), [ox, oy] = hookAt(l, w, i, w.t - dt);
  if (b.zip) {
    const dx = hx - b.x, dy = hy - (b.y - MOUTH), d = Math.hypot(dx, dy) || 1;
    if (d < 0.9 || b.L < d - 0.5) { b.rope = -1; b.last = i; b.lastT = 0.6; b.zip = false; b.vx = Math.sign(b.vx || 1) * Math.max(Math.abs(b.vx) * 0.72, 11); b.vy = Math.min(b.vy * 0.8, -11); say('fling', { x: hx, y: hy, i }); return; }
    b.L = d; b.vx = dx / d * n.zip; b.vy = dy / d * n.zip; return;
  }
  if (b.flick) {
    const dir = Math.sign(b.flick); b.flick = Math.abs(b.flick) > dt ? b.flick - dir * dt : 0;
    if (b.flick) { b.vx += (dir * Math.max(9.5, Math.abs(b.vx)) - b.vx) * 0.2; b.vy += (-6 - b.vy) * 0.24; b.fixX = b.fixY = 0; b.L = Math.hypot(b.x - hx, b.y - MOUTH - hy); return; }
    b.rope = -1; b.last = i; b.lastT = 0.9; b.vx = dir * clamp(Math.abs(b.vx), 10.2, 12); b.vy = -11.6; b.face = dir; say('let', { x: b.x, y: b.y - MOUTH, v: 15 }); return;
  }
  b.stick = Math.max(0, b.stick - dt); if (!held && b.stick <= 0) { letGo(w, l, n, say); return; }          // even a tap holds for a moment
  if (h.per) { b.x += hx - ox; b.y += hy - oy; }
  const want = clamp(b.L, 2.8, n.rope), was = b.L; b.L = b.L > want ? Math.max(want, b.L - n.reel * dt) : Math.min(want, b.L + n.reel * dt);
  let dx = b.x - hx, dy = b.y - MOUTH - hy, d = Math.hypot(dx, dy) || 1, tx = -dy / d, ty = dx / d;
  if (b.L < was) { const k = Math.min(1.03, was / b.L); b.vx *= k; b.vy *= k; }
  const v = b.vx * tx + b.vy * ty;
  b.vy += n.fall * 0.86 * G * dt;
  if (x) { const side = tx * x > 0 ? 1 : -1, going = v * side > 0.2 || (Math.abs(v) < 1 && Math.abs(dx) < 0.5), push = going && Math.abs(v) < 13 ? n.pump : 0;    // like a child on a swing: it only pushes the way you're going, so holding on always swings you higher
     b.vx += tx * side * push * Math.abs(x) * Math.abs(tx) * dt; b.vy += ty * side * push * Math.abs(x) * Math.abs(tx) * dt; b.face = Math.sign(x); }
  b.vx *= 1 - 0.12 * dt; b.vy *= 1 - 0.12 * dt;
  const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; dx = nx - hx; dy = ny - MOUTH - hy; d = Math.hypot(dx, dy) || 1;
  if (d > b.L) {                                             // the tongue is tight: keep to the circle, lose what pulls outward
    const px = hx + dx / d * b.L, py = hy + dy / d * b.L + MOUTH, out = (b.vx * dx + b.vy * dy) / d; if (out > 0) { b.vx -= out * dx / d; b.vy -= out * dy / d; }
    b.fixX = px - (b.x + b.vx * dt); b.fixY = py - (b.y + b.vy * dt);
  } else b.fixX = b.fixY = 0;
}

/** Moves the frog against floors and walls, in moves shorter than a floor is thick. */
function slide(w, l, dt, say) {
  const b = w.b, fx = b.rope >= 0 && !b.zip ? b.fixX ?? 0 : 0, fy = b.rope >= 0 && !b.zip ? b.fixY ?? 0 : 0;
  const mx = b.vx * dt + fx, my = b.vy * dt + fy, parts = Math.max(1, Math.ceil(Math.max(Math.abs(mx), Math.abs(my)) / 0.3)), hung = b.rope >= 0; let hit = 0;
  const was = b.g; b.wall = 0; b.g = -1;
  for (let k = 0; k < parts; k++) {
    b.x += mx / parts * (hit ? 0 : 1);
    for (let i = 0; i < l.plats.length; i++) {
      const p = l.plats[i]; if (!p.solid || b.x + HALF <= p.x || b.x - HALF >= p.x + p.w || b.y <= p.y + 0.001 || b.y - TALL >= p.y + p.h) continue;
      if (b.y - p.y < 0.34 && b.vy >= -2) { b.y = p.y; continue; }                                                       // a toe on the edge is on the edge
      const side = b.x < p.x + p.w / 2 ? 1 : -1; b.x = side > 0 ? p.x - HALF : p.x + p.w + HALF; hit = side;
      if (hung) { if (Math.abs(b.vx) > 5) say('bump', { x: b.x, y: b.y - 0.4 }); b.vx *= -0.35; } else if (b.vx * side > 0) b.vx = 0;
    }
    const before = b.y; b.y += my / parts;
    for (let i = 0; i < l.plats.length; i++) {
      const p = l.plats[i]; if (p.x > b.x + 8 || p.x + p.w < b.x - 8 || platGone(p, w.ps[i])) continue;
      const [px, py] = platAt(p, w.t); if (b.x + HALF - 0.02 <= px || b.x - HALF + 0.02 >= px + p.w) continue;
      if (my >= 0 || p.ay) { if (before <= py + 0.06 + (p.ay ? 0.12 : 0) && b.y >= py - 0.001 && b.vy >= -0.01) { land(w, l, i, py, was, say); break; } }
      else if (p.solid && b.y - TALL < py + p.h && before - TALL >= py + p.h - 0.05) {
        const right = px + p.w - (b.x - HALF), left = b.x + HALF - px;
        if (right < 0.4) b.x += right; else if (left < 0.4) b.x -= left; else { b.y = py + p.h + TALL; b.vy = 0; b.rise = false; }
      }
    }
    if (b.g >= 0) break;
  }
  if (b.g < 0) for (const p of l.plats) if (p.solid && b.y > p.y + 0.4 && b.y - TALL < p.y + p.h - 0.1) { if (Math.abs(b.x + HALF - p.x) < 0.04) b.wall = 1; else if (Math.abs(b.x - HALF - p.x - p.w) < 0.04) b.wall = -1; }
  if (b.x < -6) { b.x = -6; b.vx = 0; } if (b.x > l.end) { b.x = l.end; b.vx = 0; }
}
function land(w, l, i, y, was, say) {
  const b = w.b, p = l.plats[i], v = b.vy; b.y = y;
  if (b.rope >= 0) { b.last = b.rope; b.lastT = 0.4; b.rope = -1; b.zip = false; b.flick = 0; }
  if (p.bounce) { b.vy = -20.8 * Math.sqrt(l.gravity) ** 0.9; b.g = -1; b.rise = false; b.chain = 0; b.reach = false; say('bounce', { x: b.x, y, i }); return; }
  b.vy = 0; b.g = i; if (was < 0 && v > 2) say('land', { x: b.x, y, v, i });
}

function touch(w, l, n, say) {
  const b = w.b, mx = b.x, my = b.y - MOUTH;
  w.far = Math.max(w.far, b.x);
  l.flies.forEach(([x, y], i) => { if (!w.flies[i] && Math.hypot(x - mx, y - my) < n.eat) { w.flies[i] = true; say('eat', { x, y, i, count: w.flies.filter(Boolean).length }); } });
  l.flowers.forEach(([x, y], i) => { if (i > w.flower && b.x > x - 1.1 && b.y < y + 0.8) {   // going past it is enough, on foot or in the air
    w.flower = i; w.safe = [x, y]; say('flower', { x, y, i }); } });
  if (Math.hypot(l.goal[0] - mx, l.goal[1] - my) < l.goal[2] + 2.5) { w.goal = 0.001; b.rope = -1; b.fromX = b.x; b.fromY = b.y; b.face = Math.sign(l.goal[0] - b.x) || 1; say('goal', { x: l.goal[0], y: l.goal[1], r: l.goal[2] }); return; }
  let why = null;
  if (b.y > 0.5 && l.level !== 0) why = 'water'; if (b.y > lineAt(l, b.x) + 10) why = 'fall';
  for (const [x, y, wide] of l.spikes ?? []) if (b.x > x - 0.2 && b.x < x + wide + 0.2 && b.y > y - 0.75 && b.y < y + 1) why = 'thorn';
  for (const o of l.birds ?? []) if (birdAt(o, w.t) > 0.5 && Math.abs(b.x - o[0]) < 0.75 && b.y > o[1] - 4 && b.y < o[1] + 0.6) why = 'beak';
  for (const o of l.pikes ?? []) { const h = pikeAt(o, w.t); if (h !== null && Math.hypot(b.x - o[0], my + h) < 1.15) why = 'jaws'; }
  for (const o of l.bolts ?? []) if (boltAt(o, w.t) === 2 && Math.abs(b.x - o[0]) < 1.1 && b.y < o[1] + 0.5) why = 'bolt';
  if (why) { w.dead = SPIT; w.why = why; w.from = [b.x, Math.min(b.y, 0.4)]; w.falls++; b.rope = -1; b.zip = false; b.flick = 0; b.chain = 0; say('dead', { x: b.x, y: Math.min(b.y, 0.4), why }); }
}

/** The end of a level: the frog sticks to the big white thing, and slides down it. */
function lickGoal(w, l, dt) {
  const b = w.b, [gx, gy, r] = l.goal, was = w.goal; w.goal += dt; const k = clamp((w.goal - 0.22) / 0.2, 0, 1), side = Math.sign(b.fromX - gx) || -1;
  let ax = b.fromX - gx, ay = b.fromY - gy; const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d; void side; void was;
  const tx = gx + ax * (r + 0.2), ty = gy + ay * (r + 0.2) + 0.45 + Math.max(0, w.goal - 0.7) * 0.5;
  b.x = b.fromX + (tx - b.fromX) * k * k; b.y = b.fromY + (ty - b.fromY) * k * k; b.vx = b.vy = 0; b.g = -1;
}
