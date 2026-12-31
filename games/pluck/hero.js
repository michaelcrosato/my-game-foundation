// Pluck herself: eight feet that stay where they stand, a round fluffy body on springs, and eyes that look at what matters.
import { disc, line, mix, rnd } from './art.js';
const { sin, cos, PI, min, max, abs, hypot, sign, atan2, floor } = Math;
const REST = [-0.84, -0.44, 0.46, 0.9], HIP = [-0.24, -0.09, 0.12, 0.26];

export class Spider {
  constructor() { this.feet = Array.from({ length: 8 }, () => ({ x: 0, y: 0, k: 1, fx: 0, fy: 0, tx: 0, ty: 0 })); this.a = 0; this.face = 1; this.up = 0.42; this.upV = 0; this.lean = 0; this.blink = 2; this.look = { x: 1, y: 0 }; this.t = 0; this.set = false; this.wide = 1; }
  /** at: { x, y, vx, vy, face, a: how the ground leans, stands, cling, happy }, floorY(x): the ground under a foot */
  step(dt, at, floorY) {
    this.t += dt; const turn = (from, to, half) => to + (from - to) * 2 ** (-dt / half), d = atan2(sin(at.a - this.a), cos(at.a - this.a)); this.a += d * (1 - 2 ** (-dt / 0.045)); this.face = turn(this.face, at.face, 0.035);
    const want = at.stands ? 0.42 - min(0.05, abs(at.vx) * 0.006) : 0.4; this.upV += ((want - this.up) * 420 - this.upV * 15) * dt; this.up = max(0.2, min(0.7, this.up + this.upV * dt));
    this.lean = turn(this.lean, at.stands ? at.vx * 0.022 : at.vx * 0.012 + at.face * max(-0.45, min(0.5, at.vy * 0.03)), 0.06);
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.4 + rnd(this.t * 9) * 3.4;
    const l = at.look, n = l ? hypot(l.x - at.x, l.y - at.y) || 1 : 1; this.look.x = turn(this.look.x, l ? (l.x - at.x) / n : at.face, 0.07); this.look.y = turn(this.look.y, l ? (l.y - at.y) / n : max(-0.7, min(0.7, at.vy * 0.05)), 0.07);
    const c = cos(this.a), s = sin(this.a);
    this.feet.forEach((f, i) => {
      const leg = i % 4, near = i < 4, u = (REST[leg] + (near ? 0.04 : -0.15 * sign(REST[leg]) * (leg % 3 ? 0.9 : 1))) + sign(at.vx || 0) * min(0.13, abs(at.vx) * 0.02);
      if (at.stands) {
        let rx = at.x + c * u, ry = at.y + s * u; if (!at.cling) ry = floorY(rx, ry);
        if (!this.set || hypot(f.x - at.x, f.y - at.y) > 1.6) { f.x = rx; f.y = ry; f.k = 1; }
        const off = hypot(f.x - rx, f.y - ry); if (f.k >= 1 && off > 0.24 && this.feet[(i + 4) % 8].k >= 0.45) { f.k = 0; f.fx = f.x; f.fy = f.y; }
        if (f.k < 1) { f.k = min(1, f.k + dt * (11 + abs(at.vx) * 1.6)); const e = f.k; f.x = f.fx + (rx + at.vx * 0.03 * c - f.fx) * e; f.y = f.fy + (ry + at.vx * 0.03 * s - f.fy) * e; const lift = sin(e * PI) * 0.17; f.x += s * lift; f.y -= c * lift; } else if (!at.cling) f.y = floorY(f.x, f.y);
      } else {
        const rise = max(-1, min(1, -at.vy / 13)), v = rise > 0 ? -0.34 * rise - 0.05 : 0.2 * -rise, w = rise > 0 ? 0.86 : 1.08, x = at.x + u * w - at.vx * 0.012 * (leg < 2 ? 1 : 0.5), y = at.y - 0.08 - v - (leg === 3 || leg === 0 ? 0.1 : 0) * (rise < 0 ? 1.6 : 0.2) + sin(this.t * 24 + i) * 0.02;
        f.k = 1; f.x = turn(f.x, x, 0.025); f.y = turn(f.y, y, 0.025); if (!this.set) { f.x = x; f.y = y; }
      }
    });
    this.set = true;
  }
  bump(v) { this.upV -= v; }
  draw(c, at, { light = 0.7, ghost = 0 } = {}) {
    const col = (h) => (light >= 1 ? h : mix(mix(h, '#2c4a86', 0.5 * (1 - light)), h, light * 0.4)), A = col('#f08030'), B = col('#c9541d'), C = col('#ffe3b4'), D = col('#5a2a1a'), ca = cos(this.a), sa = sin(this.a), up = this.up;
    const P = (u, v) => [at.x + ca * u + sa * v, at.y + sa * u - ca * v], bx = -this.lean * 0.3;
    c.save(); if (ghost) c.globalAlpha = ghost;
    const leg = (i) => { const f = this.feet[i], q = i % 4, [hx, hy] = P(HIP[q] + bx, up * 0.92), dx = f.x - hx, dy = f.y - hy, d = hypot(dx, dy) || 1, reach = 1.16, bend = Math.sqrt(max(0.02, (reach / 2) ** 2 - (d / 2) ** 2)), out = q < 2 ? -1 : 1, nx = -dy / d, ny = dx / d, s = (nx * out * ca + ny * out * sa) - (nx * sa - ny * ca) * 0 , side = s * 1 > 0 ? 1 : -1, kx = hx + dx * 0.42 + nx * bend * side * 0.62 + sa * 0.24, ky = hy + dy * 0.42 + ny * bend * side * 0.62 - ca * 0.24, near = i < 4; line(c, [[hx, hy], [kx, ky]], 0.15, near ? A : B); line(c, [[kx, ky], [f.x, f.y]], 0.115, near ? A : B); const mx = kx + (f.x - kx) * 0.45, my = ky + (f.y - ky) * 0.45; line(c, [[mx, my], [kx + (f.x - kx) * 0.62, ky + (f.y - ky) * 0.62]], 0.125, near ? C : mix('#ffe3b4', '#5a2a1a', 0.35)); disc(c, f.x, f.y - 0.02, 0.066, D); };
    for (let i = 4; i < 8; i++) leg(i);
    const F = this.face, [ox, oy] = P(bx, up + 0.03); c.translate(ox, oy); c.rotate(this.a + this.lean * 0.55); const sq = 1 + (0.42 - up) * 0.75; c.scale(sq, 1 / sq);
    const furry = (x, y, r, f, n, long, k = 0.94) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * PI * 2, q = r * (i % 2 ? k : 1 + long * (0.6 + rnd(i + n) * 0.6)); c.lineTo(x + cos(a) * q, y + sin(a) * q * 0.94); } c.closePath(); c.fill(); };
    // behind: the big round end, with its cream band
    furry(-0.27 * F, 0.02, 0.37, B, 19, 0.12); furry(-0.28 * F, -0.01, 0.335, A, 17, 0.08); c.save(); c.beginPath(); c.arc(-0.28 * F, -0.01, 0.33, 0, 7); c.clip(); c.lineWidth = 0.1; c.strokeStyle = C; c.beginPath(); c.arc(-0.02 * F, -0.02, 0.44, 0, 7); c.stroke(); disc(c, -0.52 * F, -0.12, 0.065, C); disc(c, -0.5 * F, 0.1, 0.05, C); disc(c, -0.36 * F, -0.24, 0.07, 'rgba(255,255,255,.35)', 0.04); c.restore();
    c.restore(); c.save(); if (ghost) c.globalAlpha = ghost; for (let i = 0; i < 4; i++) leg(i);
    c.translate(ox, oy); c.rotate(this.a + this.lean * 0.8); c.scale(sq, 1 / sq);
    // the head
    const hx = 0.2 * F, hy = -0.07; furry(hx, hy, 0.4, B, 21, 0.1); furry(hx + 0.012 * F, hy - 0.015, 0.365, A, 19, 0.07); furry(hx + 0.05 * F, hy + 0.17, 0.2, C, 13, 0.12);
    for (const k of [-1, 1]) { const w = sin(this.t * 7 + k) * 0.02; line(c, [[hx + (0.1 + k * 0.07) * F, hy + 0.24], [hx + (0.17 + k * 0.1) * F, hy + 0.36 + w]], 0.1, C); }
    // eyes: two big, two small
    const lx = this.look.x * ca + this.look.y * sa, ly = -this.look.x * sa + this.look.y * ca, shut = this.blink < 0 ? 0.12 : at.happy ? 0.45 : 1, eye = (x, y, r) => { disc(c, x, y, r * 1.12, B, r * 1.12 * max(0.25, shut)); disc(c, x, y, r, '#120c14', r * shut); if (shut > 0.3) { disc(c, x + lx * r * 0.22 - r * 0.22, y + ly * r * 0.22 - r * 0.32 * shut, r * 0.36, '#ffffff', r * 0.36 * shut); disc(c, x + lx * r * 0.3 + r * 0.3, y + ly * r * 0.2 + r * 0.32 * shut, r * 0.16, 'rgba(180,215,255,.95)'); } };
    const e = F * 0.11; eye(hx + e + 0.18, hy - 0.05, 0.158); eye(hx + e - 0.18, hy - 0.05, 0.158); eye(hx + e + 0.33 - (F > 0 ? 0.0 : 0.02), hy - 0.2, 0.062); eye(hx + e - 0.33 + (F > 0 ? 0.02 : 0), hy - 0.2, 0.062);
    if (at.happy) { c.lineWidth = 0.04; c.strokeStyle = D; c.lineCap = 'round'; c.beginPath(); c.arc(hx + e, hy + 0.1, 0.09, 0.2, PI - 0.2); c.stroke(); }
    c.restore();
  }
}
