// Who comes when two things meet, where they stand and what they do there. All of it follows from the world and the clock: nothing is remembered,
// so a hill that is taken up again has everybody in their places.
import { MEET, KINDS } from './things.js';
import { groundAt, rise, STOREY } from './hill.js';
const { sin, cos, PI, max, min, abs, hypot, floor, atan2, exp } = Math, TAU = PI * 2;
const COATS = ['#c4523a', '#e0a22e', '#2f7d78', '#df8f8c', '#7a3f58', '#33465f', '#7f9a45', '#d9774b', '#6fa3b8', '#f0e2c4'];
const hash = (a, b = 0) => { const v = sin(a * 91.7 + b * 47.3) * 43758.5; return v - floor(v); };
export const baseOf = (w, p) => rise(w, p.i, p.j) + p.y * STOREY;

/** Everybody there is, from the meetings: [{ who, pose, prop, x, y, z, face, seed, ... }] */
export function crowd(w) {
  const out = [], used = new Map(), per = new Map(), seat = (id, what, most) => { const k = `${id}:${what}`, n = used.get(k) ?? 0; if (n >= most) return -1; used.set(k, n + 1); return n; };
  const spot = (id) => { const p = w.p[id]; if (p) return { x: p.i, z: p.j, y: baseOf(w, p), kind: p.kind, up: p.y, r: 0.46, id }; const m = w.marks.find((o) => o.id === id); return m ? { x: m.x, z: m.z, y: groundAt(w, m.x, m.z), kind: m.id, up: 0, r: 0.25 + (m.cells.length > 1 ? 0.75 : 0.25), id, mark: true } : null; };
  for (let q = w.met.length - 1; q >= 0; q--) {            // the newest first: they get the seats
    const m = w.met[q], M = MEET[m.key], many = per.get(m.key) ?? 0; if (many >= 2 || out.length > 70) continue; per.set(m.key, many + 1);
    let A = spot(m.a), B = spot(m.b); if (!A || !B) continue; if (M.a === 'up' ? B.kind === M.b && A.kind === 'house' : A.kind !== M.a) [A, B] = [B, A]; if (M.a === 'up' && B.kind !== M.b) [A, B] = [B, A];
    M.acts.forEach((act, k) => {
      const seed = hash(m.a * 3 + q, k), f = { who: act.who, pose: act.pose, prop: act.prop, seed, met: m, key: m.key, born: m.a, side: 0, tx: 0, tz: 1 }, on = act.where === 'a' ? A : act.where === 'b' ? B : null, near = act.where === 'by a' ? A : act.where === 'by b' ? B : null;
      if (on) {
        const kind = on.kind; let s = 0; f.on = on.id; f.x = on.x; f.z = on.z; f.y = on.y;
        if (act.pose === 'soak' || act.pose === 'splash' || (kind === 'tub' && act.pose === 'sing')) { s = seat(on.id, 'soak', 4); if (s < 0) return; const a = [0.9, 2.3, 3.9, 5.5][s]; if (kind === 'pond') { f.x += cos(a) * 0.45; f.z += sin(a) * 0.45; f.y -= 0.08; } else { f.x += cos(a) * 0.17; f.z += sin(a) * 0.13; f.y += act.who === 'bear' ? 0.08 : 0.13; } f.wet = true; f.tx = cos(a) * 0.4; f.tz = 1; }
        else if (kind === 'bench') { s = seat(on.id, 'sit', 3); if (s < 0) return; f.x += [0, -0.21, 0.21][s]; f.y += 0.24; f.z += 0.05; f.tx = [0, 0.25, -0.25][s]; }
        else if (kind === 'swing') { s = seat(on.id, 'seat', 1); if (s < 0) return; f.swing = true; }
        else if (kind === 'tree') { f.y += 0.98; f.z += 0.02; } else if (kind === 'sheep') { f.y += act.pose === 'ride' ? 0.4 : 0.35; if (act.pose === 'fly') f.y = on.y; }
        else if (kind === 'pond') { f.x += 0.3; f.z += 0.2; f.y += 0.0; } else if (kind === 'spring') f.y += 0.1; else if (kind === 'balloon') f.y += 0.18; else if (kind === 'round') { s = seat(on.id, 'lie', 3); if (s < 0) return; f.x += [0, -0.5, 0.5][s]; f.z += 0.85; f.y += 0.0; }
        else if (kind === 'stage' || kind === 'band') f.y += kind === 'stage' ? 0.29 : 0.12; else if (kind === 'bell') { f.y += 0.18; f.swing = true; } else { f.z += 0.4; }
      } else if (near) { const s = seat(near.id, 'by', 5); if (s < 0) return; const ox = [-0.2, 0.22, 0, -0.36, 0.38][s]; f.x = near.x + ox; f.z = near.z + (near.mark && near.r > 0.6 ? near.r + 0.15 : 0.52); f.y = groundAt(w, f.x, f.z); f.tx = -ox * 0.8; f.round = near; }
      else { const s = seat(`${min(A.id, B.id) || A.id}${m.key}`, 'gap', 2); if (s < 0) return; const ax = A.x + Math.sign(B.x - A.x) * (A.r - 0.0), bx = B.x - Math.sign(B.x - A.x) * B.r, az = A.z + Math.sign(B.z - A.z) * A.r, bz = B.z - Math.sign(B.z - A.z) * B.r; f.x = (ax + bx) / 2; f.z = (az + bz) / 2 + (abs(A.x - B.x) > 0.5 && abs(A.z - B.z) < 0.6 ? 0.3 : 0.04); if (M.a === 'up') { f.x = B.x + 0.2; f.z = B.z + 0.5; } f.x += (seed - 0.5) * 0.12; f.y = groundAt(w, f.x, f.z); f.ends = [ax, az + 0.32, bx, bz + 0.32]; f.tx = (B.x - f.x) * 0.5; f.tz = 1; }
      f.coat = COATS[floor(hash(seed * 50, 3) * COATS.length)]; f.v = floor(hash(seed * 77, 5) * 4); out.push(f);
    });
  }
  return out;
}

/**
 * Where and how somebody is at time t. Answers in `o`: x, y, z, yaw, pitch, roll, sx, sy, the arms (l, r: how far up, 0 to 3; out: how far forward), what is
 * held and where, and what floats over their head now and then.
 */
export function pose(f, w, t, o) {
  const s = f.seed * 10, T = t + s; Object.assign(o, { x: f.x, y: f.y, z: f.z, yaw: atan2(f.tx, max(0.2, f.tz)) * 0.8, pitch: 0, roll: 0, sx: 1, sy: 1 + 0.02 * sin(T * 3), l: 0.15, r: 0.15, out: 0.1, held: f.prop, hx: 0.13, hy: 0.17, hz: 0.13, over: null, kite: false, lap: false, aloft: false, swing: 0 });
  const hop = (rate, high) => { const p = (T * rate) % 1, k = 4 * p * (1 - p); o.y += k * high; o.sy *= 1 + 0.1 * (k - 0.4); o.sx *= 1 - 0.06 * (k - 0.4); return p; };
  const between = (rate) => { const e = f.ends ?? [f.x - 0.3, f.z, f.x + 0.3, f.z], q = (T * rate) % 2, k = q < 1 ? q : 2 - q, ease = k * k * (3 - 2 * k); o.x = e[0] + (e[2] - e[0]) * ease; o.z = e[1] + (e[3] - e[1]) * ease; o.y = groundAt(w, o.x, o.z); o.yaw = atan2((e[2] - e[0]) * (q < 1 ? 1 : -1), (e[3] - e[1]) * (q < 1 ? 1 : -1) + 0.4); return k; };
  const circle = (r, rate, off = 0) => { const c = f.round ?? { x: f.x, z: f.z, r: 0.3 }, R = c.r + r, a = T * 0 + (t + (f.met.a % 7)) * rate + off; o.x = c.x + cos(a) * R; o.z = c.z + sin(a) * R; o.y = groundAt(w, o.x, o.z); o.yaw = atan2(-sin(a) * rate, cos(a) * rate); };
  switch (f.pose) {
    case 'wave': o.r = 2.5 + 0.35 * sin(T * 9); hop(0.9, 0.03); break;
    case 'stand': o.out = 0.9; o.r = 0.9; o.roll = 0.04 * sin(T * 2); break;
    case 'sit': o.out = 0.8; o.r = 0.7; o.l = 0.7; o.sy *= 0.94; o.roll = 0.04 * sin(T * 1.3); o.hx = 0; o.hz = 0.17; if (f.who === 'bear') { o.y += 0; o.sx = 0.9; } if (f.prop === 'heart') { o.held = null; o.over = 'heart'; } if (f.prop === 'cat') { o.held = null; o.lap = true; } break;
    case 'nap': o.pitch = -1.25; o.y += 0.1; o.z += 0.05; o.yaw *= 0.3; o.sy = 1 + 0.03 * sin(T * 1.6); o.over = 'zed'; if (f.on) o.pitch = -0.35; break;
    case 'soak': o.y += 0.02 * sin(T * 1.7); o.l = o.r = 1.3; o.out = 0.5; o.over = f.prop === 'steam' ? 'puff' : null; if (f.prop === 'steam') o.held = null; o.hy = 0.3; o.hx = 0; o.hz = 0.2; break;
    case 'splash': hop(1.3, 0.16); o.l = o.r = 2.4 + 0.5 * sin(T * 8); o.over = 'puff'; break;
    case 'dance': { hop(1.8, 0.1); o.yaw += sin(T * 2.1) * 0.9; o.l = 1.6 + 1.1 * sin(T * 5.6); o.r = 1.6 - 1.1 * sin(T * 5.6); o.roll = 0.13 * sin(T * 5.6); if (f.prop === 'heart') { o.held = null; o.over = 'heart'; } break; }
    case 'sing': o.sy *= 1 + 0.07 * sin(T * 6); o.pitch = -0.14; o.l = 1.1; o.r = 1.1; o.out = 0.6; o.over = 'note'; o.roll = 0.1 * sin(T * 3); break;
    case 'play': o.out = 1.2; o.l = o.r = 1.3; o.hx = 0; o.hy = 0.33; o.hz = 0.17; if (f.who === 'bear') { o.hy = 0.55; o.hz = 0.2; } o.over = 'note'; o.sy *= 1 + 0.05 * sin(T * 6); break;
    case 'clap': hop(1.4, 0.05); o.out = 1.3; o.l = o.r = 1.2 + 0.4 * sin(T * 13); break;
    case 'carry': between(0.32); hop(3, 0.05); o.l = o.r = 2.9; o.hx = 0; o.hy = 0.62; o.hz = 0; break;
    case 'panic': between(0.9); hop(4, 0.07); o.l = 2.6 + 0.4 * sin(T * 17); o.r = 2.6 - 0.4 * sin(T * 17); o.over = 'puff'; break;
    case 'shrug': o.l = o.r = 1.25 + 0.3 * max(0, sin(T * 2)); o.out = 0.1; o.roll = 0.09 * sin(T); break;
    case 'chase': circle(0.2, 1.7, -1.1); hop(3.2, 0.07); o.l = o.r = 2.1; o.out = 0.6; if (f.who === 'bee') { o.y += 0.45 + 0.05 * sin(T * 9); } break;
    case 'run': if (f.round) circle(0.2, 1.7); else between(0.55); hop(3.4, 0.07); o.hx = 0; o.hy = f.who === 'cat' ? 0.2 : 0.2; o.hz = 0.16; break;
    case 'swing': { const a = 0.75 * sin(T * 2.5), h = f.who === 'cat' && !f.on ? 0.5 : 0.72; o.swing = a; o.y += 0.94 - cos(a) * h - 0.0; o.z += sin(a) * h; o.pitch = -a * 0.9; o.yaw = 0; o.l = o.r = 1.7; o.out = 0.4; break; }
    case 'geyser': { const p = (t * 0.34 + s) % 1, k = p < 0.6 ? sin((p / 0.6) * PI) ** 0.6 : 0; o.y += 0.12 + k * 1.05 + 0.03 * sin(T * 20) * k; o.yaw = p * TAU; o.l = o.r = 2.4 * k + 0.3; break; }
    case 'fly': o.y += 1.35 + 0.22 * sin(T * 1.3); o.x += 0.18 * sin(T * 0.9); o.roll = 0.2 * sin(T * 1.1); o.yaw = 0.4 + 0.3 * sin(T * 0.7); o.kite = true; if (f.on === 'balloon') { o.y = f.y; o.x = f.x; o.kite = false; o.roll = 0; o.aloft = true; } break;
    case 'leap': { const p = between(0.3); o.y += 0.42 * sin(p * PI); o.pitch = -0.5 * cos(p * PI); break; }
    case 'float': o.y += 0.0 + 0.02 * sin(T * 2); o.x += 0.2 * sin(T * 0.5); o.yaw = 0.6 * sin(T * 0.5); break;
    case 'ride': o.y += 0.02 * abs(sin(T * 4)); o.roll = 0.06 * sin(T * 4); break;
    case 'sleep': o.sy = 0.72 + 0.03 * sin(T * 1.5); o.sx = 1.1; o.roll = 0.0; o.over = 'zed'; break;
    case 'stare': o.yaw = atan2(f.tx, 0.15); o.roll = 0.12 * sin(T * 0.6); break;
    case 'beg': hop(1.1, 0.04); o.pitch = -0.12 * max(0, sin(T * 2)); o.hx = 0; o.hy = 0.12; o.hz = 0.1; if (f.who === 'bear') { o.hy = 0.35; o.hz = 0.28; } break;
    case 'sniff': o.pitch = 0.3 + 0.08 * sin(T * 5); break;
    case 'dig': o.pitch = 0.35 + 0.1 * sin(T * 14); o.over = 'puff'; break;
    case 'hop': { const p = floor(T * 0.6); o.x += (hash(p, s) - 0.5) * 0.24; o.z += (hash(p, s + 3) - 0.5) * 0.14; o.yaw = (hash(p, 7) - 0.5) * 2.4; hop(1.8, 0.06); if (f.who === 'bird') o.pitch = 0.5 * max(0, sin(T * 5)); break; }
    case 'buzz': o.x += 0.3 * sin(T * 1.9) + 0.06 * sin(T * 7); o.z += 0.2 * cos(T * 2.3); o.y += 0.5 + 0.14 * sin(T * 3.1); o.yaw = T * 1.9; o.over = null; break;
    case 'perch': o.y += 0.0; o.roll = 0.07 * sin(T * 2.2); break;
    default: break;
  }
  return o;
}
export { COATS, hash };
