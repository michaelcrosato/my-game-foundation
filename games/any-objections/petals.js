// Words laid on the grass in petals. They blow in, lie there, part round whoever runs through, and blow off again.
import { W, H } from './rules.js';
const { sin, cos, min, max, hypot, random, PI, ceil } = Math;
export class Petals {
  constructor(app, flock) { this.app = app; this.flock = flock; this.p = []; this.cache = new Map(); this.until = 0; this.next = null; }
  clear() { this.p.length = 0; this.next = null; }
  /** Where the petals go, for lines of words at most `wide` metres across. */
  points(lines, wide, tall) {
    const key = lines.join('/') + wide; if (this.cache.has(key)) return this.cache.get(key);
    const px = 64, c = (this.canvas ??= this.app.env.document.createElement('canvas')), g = c.getContext('2d', { willReadFrequently: true }); g.font = `${px}px ${this.app.pane.font}`;
    const lw = lines.map((l) => g.measureText(l).width), most = max(...lw), cw = ceil(most + 20), row = px * 1.02, ch = ceil(row * lines.length + 20); c.width = cw; c.height = ch; g.font = `${px}px ${this.app.pane.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineWidth = 3.6; g.lineJoin = 'round';
    lines.forEach((l, i) => { const y = 10 + row * (i + 0.5); g.fillText(l, cw / 2, y); g.strokeText(l, cw / 2, y); });
    const d = g.getImageData(0, 0, cw, ch).data, at = [], scale = min(wide / most, (tall / (row * lines.length)) , 0.062), on = (x, y) => d[((y | 0) * cw + (x | 0)) * 4 + 3] > 90; let area = 0; for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (on(x, y)) area += 4;
    const gap = max(1.6, Math.sqrt(area / 2300)); let odd = 0; for (let y = 0; y < ch; y += gap * 0.9) { odd ^= 1; for (let x = odd * gap * 0.5; x < cw; x += gap) { const jx = x + (random() - 0.5) * gap * 0.35, jy = y + (random() - 0.5) * gap * 0.35; if (jx >= 0 && jy >= 0 && jx < cw && jy < ch && on(jx, jy)) at.push([(jx - cw / 2) * scale, (jy - ch / 2) * scale * 1.18, jx / cw]); } }
    this.cache.set(key, { at, size: min(1.25, max(0.6, gap * scale * 5.6)) }); return this.cache.get(key);
  }
  say(app, words, then = null, S = {}, stay = false) {
    const tall = app.w / app.h, up = tall < 1, wide = up ? 13.2 : 23; let lines = [words]; const split = (s, n) => { const out = []; let row = ''; for (const w of s.split(' ')) { if (row && (row + ' ' + w).length > n) { out.push(row); row = w; } else row = row ? row + ' ' + w : w; } out.push(row); return out; };
    lines = split(words, up ? 10 : 15); if (then) lines.push(...split(then, up ? 11 : 18)); const { at, size } = this.points(lines, wide, up ? 13 : lines.length > 1 ? 10.5 : 5);
    const cx = stay ? 0 : max(-W + wide / 2, min(W - wide / 2, (S.cx ?? 0) * (up ? 1 : 0.6))), cz = stay ? -H + 3.4 : (S.cz ?? 0) * 0.5 + (up ? -1 : 0.2); this.size = size; this.until = stay ? 1e9 : 2.5 + lines.length * 0.35; this.t = 0; this.p.length = 0;
    for (const [x, y, k] of at) { if (this.p.length >= this.flock.most) break; const a = random() * PI * 2, side = random() < 0.5 ? -1 : 1; this.p.push({ tx: cx + x, tz: cz + y, x: cx + x + side * (16 + random() * 9), y: 2 + random() * 5, z: cz + y + (random() - 0.5) * 9, vx: 0, vz: 0, a, w: k * 0.26 + random() * 0.14, in: 0, c: random(), off: 0 }); }
  }
  draw(w, x, z, dt, t, twirl) {
    if (!this.p.length) return; this.t += dt; const leave = this.t > this.until, reach = twirl ? 2.7 : 1.35, push = [[x, z, reach, twirl ? 17 : 6]]; for (const b of w.tables) if (hypot(b.vx, b.vy) > 3) push.push([b.x, b.y, 1.7, 8]); for (const f of w.foes) if (f.fl > 0 && f.by && push.length < 9) push.push([f.x, f.y, 1.2, 7]);
    for (let i = this.p.length - 1; i >= 0; i--) {
      const p = this.p[i]; let lift = 0;
      if (p.in < 1) { p.in = min(1, max(0, (this.t - p.w) / 0.42)); const k = 1 - (1 - p.in) ** 3; this.put(p, p.x + (p.tx - p.x) * k, p.y * (1 - k) + 0.07, p.z + (p.tz - p.z) * k, t, 1 - k); if (p.in >= 1) { p.x = p.tx; p.z = p.tz; p.y = 0.07; } continue; }
      if (leave && !p.off && random() < dt * 5) { p.off = 1; p.vx += w.wind.x * 0.8 + (random() - 0.2) * 9; p.vz += w.wind.y * 0.8 + (random() - 0.6) * 7; p.vy = 2 + random() * 3; }
      for (const [qx, qz, r, f] of push) { const dx = p.x - qx, dz = p.z - qz; if (dx > r || dx < -r || dz > r || dz < -r) continue; const d = hypot(dx, dz); if (d < r) { const k = (1 - d / r) * f; p.vx += (dx / (d + 0.01)) * k * dt * 9; p.vz += (dz / (d + 0.01)) * k * dt * 9; } }
      const e = 1 - min(0.9, (p.off ? 0.6 : 5) * dt); p.vx *= e; p.vz *= e; p.x += p.vx * dt; p.z += p.vz * dt; if (p.off) { p.off += dt; p.y += p.vy * dt; p.vy -= dt * 2.4; if (p.off > 2 || p.y < 0) { this.p[i] = this.p[this.p.length - 1]; this.p.pop(); continue; } } lift = p.off ? 1 : min(1, hypot(p.vx, p.vz) * 0.2);
      this.put(p, p.x, p.y + lift * 0.15, p.z, t, lift);
    }
  }
  put(p, x, y, z, t, loose) { const s = this.size * (p.off > 1.4 ? (2 - p.off) / 0.6 : 1), c = p.c; this.flock.put(x, y + c * 0.03, z, p.a + loose * t * 3, s, s, s, 0.12 * sin(p.a * 3) + loose * sin(t * 9 + p.a), 0.1 * cos(p.a * 5) + loose * cos(t * 7 + p.a), 1, 0.93 + c * 0.07, 0.86 + c * 0.13); }
}
