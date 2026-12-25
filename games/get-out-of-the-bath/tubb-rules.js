// Tubb: what he does in his bath, and what gets him out of it.
import { BOSS, TOP } from './place.js';

export const TUBB = { x: 0, z: -456, hp: 13, stages: 3, flopAt: 5 };
export const newTubb = () => ({ hp: TUBB.hp, stage: 0, st: 'wake', t: 0, next: 0, side: 1, hx: 0, hz: -400, X: 0, dir: 1, held: 0, last: 0 });
const PLANS = [['slap', 'throw', 'slap', 'sweep', 'slap', 'throw'], ['sweep', 'slap', 'throw', 'slap', 'sweep', 'slap'], ['twice', 'sweep', 'throw', 'twice', 'back', 'slap']];
const AIM = [1.15, 0.95, 0.8], REST = [2.3, 2, 1.7], GAP = [0.7, 0.5, 0.35];

/** What can be hit just now. `near` can be reached with the brush, the face only with something that flies. */
export function tubbTargets(w) {
  const b = w.boss; if (!b || w.won) return [];
  if (b.st === 'flop') return [{ part: 'nose', near: true, face: true, x: 0, z: BOSS.z - 14.2, y: TOP + 2.2, r: 2.9, id: -2 }];
  const list = [{ part: 'face', near: false, face: true, x: 0, z: TUBB.z + 9, y: TOP + 19, r: 8.5, id: -1 }];
  if (b.st === 'down' || b.st === 'spent') list.push({ part: 'hand', near: true, x: b.hx, z: b.hz, y: TOP + 0.6, r: 2.5, id: -3 });
  return list;
}
export function hurtTubb(w, much, q, { say }) {
  const b = w.boss; if (!b || w.won || b.st === 'roar' || b.st === 'wake') return;
  b.hp -= q.part === 'nose' ? much * 1.25 : much; b.last = q.part; say('bonk', { x: q.x, y: q.y + 1, z: q.z, much, part: q.part, hp: b.hp });
  if (b.hp <= 0) {
    if (b.st !== 'flop') { b.hp = 0.5; if (b.st !== 'dizzy') go(b, 'dizzy'); return; }
    b.stage++; w.shots = []; w.rings = []; for (const f of w.foes) if (f.k !== 'b') { f.dead = true; say('pop', { x: f.x, y: f.y, z: f.z, k: f.k, vx: 0, vz: 0 }); }
    if (b.stage >= TUBB.stages) { w.won = 0.01; w.slow = 1; b.hp = 0; go(b, 'out'); say('won'); return; }
    b.hp = TUBB.hp; w.me.hp = Math.min(w.me.full, w.me.hp + 2); go(b, 'roar'); say('stage', { n: b.stage });
  } else if (b.hp <= TUBB.flopAt && b.st !== 'flop' && b.st !== 'dizzy') go(b, 'dizzy');
  else if (b.st === 'down' && ++b.held > 5) go(b, 'lift');
}
function go(b, st) { b.st = st; b.t = 0; b.held = 0; }

export function stepTubb(w, { dt, rng, say }, { hurt }) {
  const b = w.boss, me = w.me, k = Math.min(2, b.stage), quick = w.boiling ? 0.82 : 1; b.t += dt;
  const near = (x, z, r) => Math.hypot(me.x - x, me.z - z) < r;
  switch (b.st) {
    case 'wake': if (b.t > 2.6) go(b, 'idle'); break;
    case 'roar': if (b.t > 1.7) go(b, 'idle'); break;
    case 'dizzy': if (b.t > 0.9) { go(b, 'flop'); say('flop'); if (Math.hypot(me.x, me.z - BOSS.z + 14) < 6) { me.z = BOSS.z - 7; } } break;
    case 'flop': if (b.t > 9) { b.hp = Math.max(b.hp, TUBB.flopAt) + 2.5; go(b, 'roar'); say('up'); } break;
    case 'idle': if (b.t > GAP[k] * quick && me.st !== 'gone') {
      const plan = PLANS[k], what = plan[b.next++ % plan.length]; b.plan = what; b.twice = what === 'twice' ? 1 : 0;
      if (what === 'slap' || what === 'twice') { b.side = me.x < 0 ? -1 : 1; b.hx = me.x; b.hz = me.z; go(b, 'aim'); say('aim'); }
      else if (what === 'throw') { go(b, 'throw'); say('laugh'); }
      else { b.dir = me.x > 0 ? 1 : -1; b.side = -b.dir; b.back = what === 'back'; b.X = -b.dir * 26; b.hz = BOSS.z; go(b, 'warn'); say('warn'); }
    } break;
    // a hand that follows you, then falls
    case 'aim': { const T = AIM[k] * quick; if (b.t < T - 0.3) { const m = Math.min(1, dt * 6); b.hx += (me.x - b.hx) * m; b.hz += (me.z - b.hz) * m; } if (b.t > T) go(b, 'fall'); break; }
    case 'fall': if (b.t > 0.16) { go(b, 'down'); say('slap', { x: b.hx, y: TOP, z: b.hz }); w.stop = 0.05; w.rings.push({ x: b.hx, y: TOP, z: b.hz, r: 2.5, v: 11 + k, most: 17 }); if (near(b.hx, b.hz, 3.4) && me.y < TOP + 2.5) hurt({ x: b.hx, z: b.hz - 0.01 }, 'hand'); } break;
    case 'down': { const d = Math.hypot(me.x - b.hx, me.z - b.hz); if (d < 2.7 && me.y < TOP + 1.6 && me.st !== 'dash') { me.x = b.hx + ((me.x - b.hx) / (d || 1)) * 2.7; me.z = b.hz + ((me.z - b.hz) / (d || 1)) * 2.7; }
      if (b.t > (b.twice ? 0.5 : REST[k])) { if (b.twice) { b.twice = 0; b.side = -b.side; go(b, 'aim'); b.t = AIM[k] * 0.35; say('aim'); } else go(b, 'lift'); } break; }
    case 'lift': if (b.t > 0.5) go(b, 'idle'); break;
    // an arm that wipes the whole place: jump it
    case 'warn': if (b.t > (b.back === 2 ? 0.35 : 1 * quick)) { go(b, 'sweep'); say('sweep'); } break;
    case 'sweep': { const T = 1.15; const was = b.X; b.X = -b.dir * 24 + b.dir * 40 * Math.min(1, b.t / T); if ((me.x - was) * (me.x - b.X) < 0 || Math.abs(me.x - b.X) < 1.1) { if (me.y < TOP + 1.7 && Math.abs(me.x - b.X) < 2.2) hurt({ x: b.X - b.dir * 2, z: me.z }, 'arm'); }
      for (const f of w.foes) if (f.st !== 'ball' && Math.abs(f.x - b.X) < 1.6) { f.act = w.nextId++; f.st = 'ball'; f.t = 0; f.hops = 0; f.vx = b.dir * 18; f.vy = 9; f.vz = 2; f.aim = 0; }
      if (b.t > T) { if (b.back === true) { b.back = 2; b.dir = -b.dir; go(b, 'warn'); } else { b.hx = b.dir * 13; b.hz = BOSS.z + 1; go(b, 'spent'); } } break; }
    case 'spent': if (b.t > 1.8) go(b, 'lift'); break;
    case 'throw': { const n = 3 + k; if (b.t > 0.55 && !b.threw) { b.threw = true; say('throw'); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rng(), d = i ? 4 + rng() * 4 : 0, m = BOSS.r - 2; let X = me.x + Math.sin(a) * d, Z = me.z + Math.cos(a) * d; const q = Math.hypot(X, Z - BOSS.z); if (q > m) { X *= m / q; Z = BOSS.z + ((Z - BOSS.z) * m) / q; } const T = 1.5 + i * 0.13, y0 = TOP + 20, z0 = TUBB.z + 14; w.shots.push({ id: w.nextId++, k: 'mud', big: true, from: 0, x: 0, y: y0, z: z0, vx: X / T, vz: (Z - z0) / T, vy: (TOP - y0) / T + 10 * T, g: 20, t: 0, T, tx: X, ty: TOP, tz: Z, mine: false, brings: true }); } } if (b.t > 2.4) { b.threw = false; go(b, 'idle'); } break; }
    default:
  }
}
