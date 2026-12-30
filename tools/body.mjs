// Films bodies from shelf/body.js as plain grey shapes, to look at how they move. No page, no graphics card: it shades balls itself.
//   node tools/body.mjs [scene ...] [--big 190] [--wide 1990] [--out file.png]          big: one picture's width, wide: the sheet's. It goes to out/body/sheet.png
// Scenes are the names in SCENES below: walk, run, start, turn, side, steps, reach, carry, blow, fall, idle, jump, trio, crowd, trot, fly, bug and more. Add your own build there.
// Each scene is one row of moments. The left limbs are darker. The marks on the ground stand still in the world: a foot that carries weight must too.
import { createCanvas } from '@napi-rs/canvas';
import { Body, BIPED, BEAST, BIRD, BUG } from '../shelf/body.js';
import { limbs } from '../shelf/hang.js';
import { savePng } from './lib/stand-in.mjs';
import { readArgs } from './lib/args.mjs';
import path from 'node:path';
import { ROOT } from './lib/open.mjs';

const args = readArgs(), { sin, cos, min, max, sqrt, PI, floor, round, hypot, ceil } = Math, W = +(args.big ?? 190), H = round(W * 1.18), dt = 1 / 60;
const smooth = (k) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
const stairs = (x, z) => (-z < 1.5 ? 0 : min(6, floor((-z - 1.5) / 0.32) + 1) * 0.17), hill = (x, z) => max(0, -z - 0.5) * 0.35;

/** Each scene: who, how long, from when, how many pictures, and what it is told at time t. `cam`: where from (0 behind, PI / 2 from its left). */
const BIG = { ...BIPED, tall: 1.5, leg: 0.3, girth: 0.17, hips: 0.2, shoulders: 0.3, arm: 0.3, head: 0.2, neck: 0.01 }, THIN = { ...BIPED, tall: 2.1, leg: 0.55, head: 0.1, girth: 0.045, shoulders: 0.17, hips: 0.075, arm: 0.38, neck: 0.07 }, CHILD = { ...BIPED, tall: 1.05, leg: 0.32, head: 0.36, neck: 0.01, girth: 0.09, shoulders: 0.2, hips: 0.12, arm: 0.26, foot: 0.17 };
const on = (v) => (t) => { const h = Math.abs(v) / 30; return { z: t < h ? -Math.sign(v) * 15 * t * t : -v * (t - h / 2) }; }, then = (f, more) => (t) => ({ ...f(t), ...more(t) });
const speed = (list) => { let z = 0, last = 0, v = 0; return (t) => { const to = list.reduce((a, [at, w]) => (t >= at ? w : a), 0), most = 40 * (t - last); v += max(-most, min(most, to - v)); z += v * (t - last); last = t; return { z: -z }; }; };
export const SCENES = {
  walk: { go: on(1.4), from: 2, every: 5, n: 14 }, creep: { go: on(0.35), from: 3, every: 14, n: 10 }, jog: { go: on(2.6), from: 2, every: 4, n: 10 }, run: { go: on(4.2), from: 2, every: 3, n: 14 }, sprint: { go: on(8), from: 2, every: 2, n: 12 },
  front: { go: on(1.4), from: 2, every: 6, n: 10, cam: PI * 0.92 }, runfront: { go: on(4.2), from: 2, every: 3, n: 12, cam: PI * 0.92 },
  start: { go: () => speed([[0.5, 4.5], [1.6, 0]]), made: true, from: 0.47, every: 5, n: 21 },
  turn: { go: () => (t) => ({ face: t < 0.4 ? 0 : t < 1.7 ? PI * 0.9 : -PI * 0.5 }), made: true, from: 0.3, every: 7, n: 16, cam: PI * 0.8 }, spin: { go: (t) => ({ face: t * 2.4 }), from: 1, every: 8, n: 12, cam: PI * 0.8 },
  corner: { go: () => { let x = 0, z = 0, f = 0, l = 0; return (t) => { const h = t - l; l = t; f = t < 1 ? 0 : min(PI, (t - 1) * 4); x += sin(f) * 4.2 * h; z -= cos(f) * 4.2 * h; return { x, z, face: f }; }; }, made: true, from: 0.9, every: 5, n: 14, cam: 0.25, down: 0.35 },
  side: { go: (t) => ({ x: -on(1.3)(t).z }), from: 2, every: 6, n: 12, cam: PI }, sidefast: { go: (t) => ({ x: -on(4)(t).z }), from: 2, every: 3, n: 12, cam: PI }, back: { go: on(-1.2), from: 2, every: 6, n: 11 },
  slope: { go: on(1.4), floor: hill, from: 1.6, every: 7, n: 11 }, down: { go: (t) => ({ z: 5 - 1.3 * t, face: 0 }), floor: (x, z) => max(0, z + 3) * 0.35, from: 2, every: 7, n: 11 }, steps: { go: on(1.1), floor: stairs, from: 0.9, every: 8, n: 16 }, stepsrun: { go: on(3.6), floor: stairs, from: 0.3, every: 3, n: 16 },
  reach: { go: (t) => ({ reach: [null, t > 0.4 && t < 1.7 ? { x: 0.35, y: 1.75, z: -0.45 } : t > 2 && t < 3.4 ? { x: 0.25, y: 0.12, z: -0.6 } : null], look: t > 0.4 && t < 1.7 ? { x: 0.35, y: 1.75, z: -0.45 } : t > 2 && t < 3.4 ? { x: 0.25, y: 0.12, z: -0.6 } : null }), from: 0.35, every: 13, n: 17, cam: PI * 0.62 },
  carry: { go: (t) => ({ z: t < 1 ? 0 : -1.1 * (t - 1), carry: { wide: 0.42, heavy: 0.8 } }), from: 0.6, every: 9, n: 13, cam: PI * 0.62, box: true }, overhead: { go: (t) => ({ z: -1.3 * t, carry: { wide: 0.5, heavy: 0.5, up: 1 } }), from: 1.6, every: 7, n: 10, cam: PI * 0.62, box: true },
  blow: { go: () => ({}), at: [[0.5, (b) => b.hit(0, 1, 1)], [2, (b) => b.hit(1, 0, 1.6)]], from: 0.45, every: 7, n: 18, cam: PI * 0.7 },
  fall: { go: (t) => ({ fall: t > 0.4 && t < 2 ? { x: 0, z: 1 } : null }), from: 0.38, every: 9, n: 20 }, faint: { go: (t) => ({ fall: t > 0.4 && t < 2 ? { x: 0, z: -1 } : null }), from: 0.38, every: 9, n: 20 }, topple: { go: (t) => ({ fall: t > 0.4 && t < 2 ? { x: 1, z: 0 } : null }), from: 0.38, every: 9, n: 20, cam: PI * 0.9 },
  idle: { go: () => ({}), from: 1, every: 45, n: 12, cam: PI * 0.88 }, wave: { go: (t) => ({ wave: t > 0.4 && t < 2.2 ? 'right' : null, look: { x: 1, y: 1.6, z: -4 } }), from: 0.35, every: 8, n: 16, cam: PI * 0.88 },
  jump: { go: (t) => { const a = t - 0.6, y = a > 0 ? max(0, 4.4 * a - 6 * a * a) : 0; return { z: -3.2 * t, y, ground: y <= 0 }; }, from: 0.5, every: 4, n: 18 }, hop: { go: (t) => { const a = t - 0.6, y = a > 0 ? max(0, 5 * a - 6 * a * a) : 0; return { y, ground: y <= 0 }; }, from: 0.5, every: 5, n: 18, cam: PI * 0.65 },
  sit: { go: (t) => ({ z: 0.0, sit: t > 0.4 && t < 2.2 ? 0.45 : null }), from: 0.35, every: 9, n: 20, stool: true },
  thin: { build: THIN, go: on(1.5), from: 2, every: 6, n: 11 }, round: { build: BIG, go: on(1.2), from: 2, every: 5, n: 11 }, child: { build: CHILD, go: on(1.4), from: 2, every: 4, n: 11 }, childrun: { build: CHILD, go: on(3.4), from: 2, every: 3, n: 11 }, roundfront: { build: BIG, go: on(1.2), from: 2, every: 5, n: 11, cam: PI * 0.9 },
  swagger: { how: { swagger: 1, bounce: 0.7 }, go: on(1.4), from: 2, every: 6, n: 11, cam: PI * 0.88 }, timid: { how: { timid: 1 }, go: on(1), from: 2, every: 6, n: 11, cam: PI * 0.7 }, tired: { how: { tired: 1, bounce: 0.1 }, go: on(0.9), from: 2, every: 8, n: 11 },
  beast: { build: BEAST, go: on(0.9), from: 2, every: 6, n: 12 }, trot: { build: BEAST, go: on(2.2), from: 2, every: 3, n: 12 }, gallop: { build: BEAST, go: on(6), from: 2, every: 2, n: 14 }, beaststart: { build: BEAST, go: () => speed([[0.5, 4.5], [1.6, 0]]), made: true, from: 0.45, every: 6, n: 16 }, beastturn: { build: BEAST, go: () => (t) => ({ face: t < 0.4 ? 0 : PI * 0.8 }), made: true, from: 0.35, every: 6, n: 14, cam: PI * 0.75, down: 0.3 },
  trio: { cast: [{ build: THIN, how: { swagger: 0.3 }, x: -0.95 }, { build: CHILD, how: { bounce: 1 }, x: 0 }, { build: BIG, how: { weight: 1 }, x: 1 }], tall: 2.3, go: on(1.3), from: 2, every: 6, n: 10, cam: PI * 0.88, wide: 1.9 },
  crowd: { cast: [{ how: {}, x: -2 }, { how: { swagger: 1 }, x: -1.2 }, { how: { timid: 1 }, x: -0.4 }, { how: { tired: 1, bounce: 0 }, x: 0.4 }, { how: { bounce: 1, weight: 0 }, x: 1.2 }, { how: { weight: 1, bounce: 0.2 }, x: 2 }], tall: 2.2, go: on(1.3), from: 2.2, every: 8, n: 6, cam: PI * 0.92, wide: 2.6 },
  bird: { build: BIRD, go: on(0.5), from: 2, every: 5, n: 10 }, fly: { build: BIRD, go: (t) => { const y = max(0, min(1.2, (t - 0.8) * 1.6)); return { z: -max(0, t - 0.6) * 3, y, ground: y <= 0 }; }, from: 0.7, every: 3, n: 18, zoom: 0.62, cam: PI * 0.75, down: 0.15 }, bug: { build: BUG, go: on(0.35), from: 2, every: 3, n: 12, cam: PI * 0.75, down: 0.5 },
};

/** Balls, shaded and hidden behind each other by depth: enough of a renderer to judge a pose. */
class Clay {
  constructor(w, h) { this.w = w; this.h = h; this.c = createCanvas(w, h); this.x = this.c.getContext('2d'); }
  begin(bg = 236) { this.img = this.x.createImageData(this.w, this.h); this.d = new Float32Array(this.w * this.h).fill(-1e9); for (let i = 0; i < this.img.data.length; i += 4) { this.img.data[i] = this.img.data[i + 1] = this.img.data[i + 2] = bg; this.img.data[i + 3] = 255; } }
  ball(cx, cy, cz, r, g) { const { w, h, d, img } = this, x0 = max(0, floor(cx - r)), x1 = min(w - 1, ceil(cx + r)), y0 = max(0, floor(cy - r)), y1 = min(h - 1, ceil(cy + r)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = (x - cx) / r, b = (y - cy) / r, q = 1 - a * a - b * b; if (q <= 0) continue; const n = sqrt(q), z = cz + n * r, i = y * w + x; if (z <= d[i]) continue; d[i] = z; const l = 0.5 + 0.5 * max(0, -a * 0.35 - b * 0.7 + n * 0.62) - (n < 0.35 ? 0.18 : 0), v = g * l; img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = min(255, v * 1.03); } }
  end() { this.x.putImageData(this.img, 0, 0); return this.x; }
}
export function film(name, o = SCENES[name]) {
  const cast = (o.cast ?? [{ build: o.build, how: o.how, x: 0 }]).map((c, i) => { const body = new Body(c.build ?? BIPED, { seed: (o.seed ?? 3) + i, ...(c.how ?? {}) }); return { body, x: c.x, L: limbs(body) }; }), b = cast[0].body, go = o.made ? o.go() : o.go, floorAt = o.floor ?? null, cells = [], yaw = o.cam ?? PI / 2, tilt = o.down ?? 0.08, T = o.tall ?? b.size.T, scale = o.cast ? (H * 0.8) / T : (b.size.n === 2 && !b.size.wing ? (H * 0.8) / (T * 1.05) : (W * 0.8) / (T * (b.size.four ? 2.2 : b.size.bug ? 5.5 : 1.9))) * (o.zoom ?? 1); let frame = 0; const first = round(o.from * 60), hits = [...(o.at ?? [])];
  for (let i = 0; cells.length < o.n; i++) {
    const t = i * dt, now = { x: 0, y: 0, z: 0, face: 0, ground: true, ...go(t) }; if (floorAt && now.ground) now.y = floorAt(now.x, now.z); while (hits.length && t >= hits[0][0]) hits.shift()[1](b); for (const c of cast) c.body.step(dt, { ...now, x: now.x + c.x }, floorAt);
    if (i < first || (i - first) % o.every) continue;
    const w = round(W * (o.wide ?? 1)), clay = new Clay(w, H), c = cos(yaw), s = sin(yaw), cd = cos(tilt), sd = sin(tilt), at = { x: now.x, y: now.y * (o.floor || b.size.wing ? 1 : o.rise ?? 0.7), z: now.z }, P = (p) => { const x = p.x - at.x, y = p.y - at.y, z = p.z - at.z, r = x * c + z * s, d = -(x * s - z * c); return [w / 2 + r * scale, H * (b.size.bug ? 0.7 : 0.9) - (y * cd - d * sd) * scale, (d * cd + y * sd) * scale]; }; clay.begin();
    // ground: dots that stand still in the world, 25 cm apart
    const g0 = b.size.T > 1 ? 0.25 : 0.1, n = ceil(w / scale / g0 / 1.6); for (let gx = -n; gx <= n; gx++) for (let gz = -n; gz <= n; gz++) { const x = (round(at.x / g0) + gx) * g0, z = (round(at.z / g0) + gz) * g0, y = floorAt ? floorAt(x, z) : 0, p = P({ x, y, z }); if (Math.abs((round(at.x / g0) + gx) % 4) + Math.abs((round(at.z / g0) + gz) % 4) === 0) clay.ball(p[0], p[1], p[2] - 40, 2.6, 60); else if (yaw % PI ? gx === 0 || o.down : gz === 0 || o.down) clay.ball(p[0], p[1], p[2] - 40, 1.3, 90); }
    if (floorAt) for (let k = -60; k <= 60; k++) { const z = at.z + k * 0.02 * T, p = P({ x: at.x, y: floorAt(at.x, z), z }); clay.ball(p[0], p[1] + 2, p[2] - 60, 2, 120); }
    if (o.stool) for (let k = 0; k <= 8; k++) { const p = P({ x: 0, y: 0.41, z: 0.12 - k * 0.03 + 0.05 }); clay.ball(p[0], p[1] + 0.03 * scale, p[2], 0.05 * scale, 150); }
    for (const { body: b, L } of cast) {
      for (const l of L) { const p = P(l.a), q = P(l.b), m = max(1, ceil(hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / (scale * min(l.ra, l.rb) * 0.35))), tone = l.side < 0 ? 150 : l.side > 0 ? 250 : 215; for (let k = 0; k <= m; k++) { const u = k / m; clay.ball(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, (l.ra + (l.rb - l.ra) * u) * scale, tone); } }
      { const h = b.head, r = b.size.head, eye = (sd2) => { const q = b.head.q, f = (x, y, z) => { const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x); return { x: h.x + x + q.w * tx + q.y * tz - q.z * ty, y: h.y + y + q.w * ty + q.z * tx - q.x * tz, z: h.z + z + q.w * tz + q.x * ty - q.y * tx }; }; const p = P(f(sd2 * r * 0.2 + sin(b.eyes.x) * r * 0.12, r * 0.06 + b.eyes.y * r * 0.15, -r * 0.46)); clay.ball(p[0], p[1], p[2], max(1.6, r * 0.075 * scale) * (0.35 + 0.65 * b.eyes.open), 30); }; eye(-1); eye(1); }
    }
    if (o.box && b.held) { const w = b.wide / 2; for (let u = -1; u <= 1; u += 0.2) for (let v = -1; v <= 1; v += 0.5) for (let k = -1; k <= 1; k += 0.5) { const p = P({ x: b.held.x + u * w * 0.8, y: b.held.y + v * w * 0.7, z: b.held.z + k * w * 0.7 }); clay.ball(p[0], p[1], p[2], w * 0.35 * scale, 120); } }
    const x = clay.end(); x.fillStyle = '#333'; x.font = '10px sans-serif'; x.fillText(t.toFixed(2), 3, 10); cells.push({ name: cells.length ? '' : name, picture: clay.c }); frame++;
  }
  return cells;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const want = args._.length ? args._ : ['walk', 'run', 'start', 'turn', 'side', 'steps'], rows = want.filter((n) => SCENES[n] || (console.error(`no scene ${n}`), 0)).map((n) => film(n));
  // rows wrap; each starts with its scene's name
  const most = +(args.wide ?? 1990), lines = []; for (const r of rows) { let line = null, at = 0; for (const c of r) { if (!line || at + c.picture.width + 4 > most) { lines.push((line = [])); at = 4; } line.push({ ...c, at }); at += c.picture.width + 4; } }
  const file = path.resolve(args.out ?? path.join(ROOT, 'out', 'body', 'sheet.png')), wide = max(...lines.map((r) => r.at(-1).at + r.at(-1).picture.width + 4)), tall = lines.length * (H + 18) + 6, out = createCanvas(wide, tall), x = out.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, wide, tall); x.fillStyle = '#111'; x.font = 'bold 13px sans-serif';
  lines.forEach((r, i) => { const y = i * (H + 18) + 4; x.fillText(r[0].name, 6, y + 12); for (const c of r) x.drawImage(c.picture, c.at, y + 15); }); await savePng(out, file); console.log(`${file} (${wide}x${tall})`);
}
