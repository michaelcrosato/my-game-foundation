// The tube dancers: six bags of air on two boards each. Every tube is a chain of points that lags, whips and buckles,
// skinned with rings each frame. Their faces are painted on both sides, so the one ahead is always grinning back at you.
import { DANCERS, swell, tilt } from './bay.js';

const BODY = 7, ARM = 5, LEN = 0.33, ALEN = 0.27;           // points in a chain, metres between them
const hex = (THREE, h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

export function makeDancers(stage, bay, count = 6) {
  const { THREE } = stage, POS = [], TINT = [], UV = [], IDX = [], plan = [];
  const ink = hex(THREE, '#15181f'), white = hex(THREE, '#e4ebee');
  const vert = (c, u = 0, v = 0.5) => { POS.push(0, 0, 0); TINT.push(...c); UV.push(u, v); return POS.length / 3 - 1; };
  // the parts of one dancer are laid out once; each frame only moves them
  for (let q = 0; q < count; q++) {
    const own = hex(THREE, DANCERS[q]), dark = own.map((v) => v * 0.72), alt = q === 4 ? hex(THREE, '#e9b9d3') : white, D = { tubes: [], decals: [], strips: [], boards: [] };
    const tube = (rings, round, col, cells) => { const at = POS.length / 3; for (let i = 0; i < rings; i++) for (let j = 0; j <= round; j++) vert(col(i / (rings - 1)), (j / round) * 2.2, (i / (rings - 1)) * cells + 0.5); for (let i = 0; i < rings - 1; i++) for (let j = 0; j < round; j++) { const a = at + i * (round + 1) + j, b = a + round + 1; IDX.push(a, b, a + 1, b, b + 1, a + 1); } D.tubes.push({ at, rings, round }); };
    tube(18, 14, () => own, 3); tube(9, 8, () => own, 2); tube(9, 8, () => own, 2); tube(9, 8, (f) => (f > 0.86 ? alt : own), 2); tube(9, 8, (f) => (f > 0.86 ? alt : own), 2);
    // decals live in (angle, along the body) and wrap round it
    const blob = (a, u, ra, ru, col, lift) => { const at = POS.length / 3, pts = [[a, u]]; vert(col); for (let k = 0; k <= 14; k++) { const t = k / 14 * 6.2832; pts.push([a + Math.cos(t) * ra, u + Math.sin(t) * ru]); vert(col); if (k) IDX.push(at, at + k + 1, at + k); } D.decals.push({ at, pts, lift }); };
    const smile = (a, u, w, h, thick) => { const at = POS.length / 3, pts = []; for (let k = 0; k <= 10; k++) { const f = k / 5 - 1, y = u + h * f * f, t = thick * (1 - f * f * 0.75); pts.push([a + f * w, y - t], [a + f * w, y + t * 0.6]); vert(ink); vert(ink); if (k) { const b = at + k * 2; IDX.push(b - 2, b - 1, b, b - 1, b + 1, b, b - 2, b, b - 1, b - 1, b, b + 1); } } D.decals.push({ at, pts, lift: 1.035 }); };
    for (const front of [0, Math.PI]) { const s = 1 + (q % 3) * 0.12; for (const e of [-1, 1]) { blob(front + e * 0.42, 0.8, 0.27 * s, 0.062 * s, white, 1.012); blob(front + e * (0.42 - 0.06 * (q % 2 ? -1 : 1)), 0.797, 0.13, 0.033, ink, 1.03); } smile(front, 0.655, 0.5 + 0.06 * (q % 2), 0.035 + 0.008 * (q % 3), 0.02 + 0.008 * ((q * 2) % 3)); }
    const strip = (n, col) => { const at = POS.length / 3; for (let i = 0; i <= n; i++) { vert(col); vert(col); if (i) { const b = at + i * 2; IDX.push(b - 2, b - 1, b, b - 1, b + 1, b); } } D.strips.push({ at, n }); };
    for (let i = 0; i < 9; i++) strip(4, i % 3 === 1 ? alt : own); for (let i = 0; i < 8; i++) strip(3, i % 2 ? alt : own);
    // a bodyboard: a rounded slab with its nose turned up and a stripe down it
    for (let k = 0; k < 2; k++) { const at = POS.length / 3, pts = [], N = 12, line = []; for (let i = 0; i <= N; i++) { const f = i / N * 2 - 1; line.push([f * 1.2, 0.012 + 0.29 * Math.max(0, 1 - Math.abs(f) ** 3.2) ** 0.5, f > 0.35 ? 0.42 * ((f - 0.35) / 0.65) ** 2 : 0]); }
      for (const [z, w, y] of line) for (const [x, h, c] of [[-1, 0.0, dark], [-1.04, 0.07, dark], [-0.82, 0.13, own], [-0.3, 0.14, alt], [0.3, 0.14, alt], [0.82, 0.13, own], [1.04, 0.07, dark], [1, 0, dark]]) { pts.push([x * w, y + h, z]); vert(c, x, 0.5); }
      for (let i = 0; i < N; i++) for (let j = 0; j < 8; j++) { const a = at + i * 8 + j, n = at + i * 8 + (j + 1) % 8; IDX.push(a, n, a + 8, a + 8, n, n + 8); } D.boards.push({ at, pts, line }); }
    plan.push(D);
  }
  const geo = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(POS.length), 3), N = new THREE.BufferAttribute(new Float32Array(POS.length), 3); P.setUsage(THREE.DynamicDrawUsage); N.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', P); geo.setAttribute('normal', N); geo.setAttribute('tint', new THREE.Float32BufferAttribute(TINT, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(IDX);
  const mat = bay.vinyl({ dirt: 0, pucker: 0.9, loud: 0.09, side: THREE.DoubleSide }), mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; bay.scene.add(mesh);
  const flip = new THREE.Group(), twin = new THREE.Mesh(geo, bay.vinyl({ dirt: 0, pucker: 0, side: THREE.DoubleSide, sunk: true })); flip.scale.y = -1; twin.frustumCulled = false; flip.add(twin); bay.scene.add(flip);
  const p = P.array, m = N.array;

  const chain = (n, len, up) => Array.from({ length: n }, (_, i) => ({ x: up[0] * i * len, y: up[1] * i * len, z: up[2] * i * len, vx: 0, vy: 0, vz: 0 }));
  const airs = Array.from({ length: count }, (_, i) => ({ body: chain(BODY, LEN, [0, 1, 0]), arms: [chain(ARM, ALEN, [-1, 0.4, 0]), chain(ARM, ALEN, [1, 0.4, 0])], full: 1, hip: 1, seed: i * 1.7, u: 0, v: 0 }));
  /** Moves the air in one dancer, in its own axes: x right, y up, z forward. */
  function breathe(a, o, t, dt) {
    const push = Math.max(-60, Math.min(60, (o.v - a.v) / dt)), pull = Math.max(-60, Math.min(60, (o.u - a.u) / dt)); a.v = o.v; a.u = o.u;
    a.full += ((o.wob > 0.05 ? 0.25 : 1) - a.full) * Math.min(1, dt * (o.wob > 0.05 ? 16 : 7));
    const lean = 0.12 + Math.min(0.5, o.v * 0.009) + (o.ride ?? 0), stiff = 30 + 190 * a.full, f = a.seed;
    const swing = (c, len, dir, k, soft) => { let d = dir; for (let i = 1; i < c.length; i++) { const b = c[i - 1], n = c[i], wx = Math.sin(t * 9.1 + i * 1.3 + f) * 9 * soft, wz = Math.sin(t * 7.3 + i * 0.9 + f * 2) * 8 * soft;
        const tx = b.x + d[0] * len, ty = b.y + d[1] * len, tz = b.z + d[2] * len; n.vx += ((tx - n.x) * k - n.vx * 8.5 + wx - pull * 0.28) * dt; n.vy += ((ty - n.y) * k - n.vy * 8.5 - 9 * (1.05 - a.full)) * dt; n.vz += ((tz - n.z) * k - n.vz * 8.5 + wz - push * 0.34) * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt;
        const dx = n.x - b.x, dy = n.y - b.y, dz = n.z - b.z, l = Math.hypot(dx, dy, dz) || 1, g = len / l; n.x = b.x + dx * g; n.y = b.y + dy * g; n.z = b.z + dz * g; const e = [dx / l, dy / l, dz / l]; d = [d[0] * 0.45 + e[0] * 0.55, d[1] * 0.45 + e[1] * 0.55, d[2] * 0.45 + e[2] * 0.55]; const q = Math.hypot(...d) || 1; d = d.map((v) => v / q); } };
    const side = Math.max(-0.5, Math.min(0.5, o.u * 0.03)); let l = Math.hypot(side, 1, lean); swing(a.body, LEN, [side / l, 1 / l, lean / l], stiff * 1.7, 1.2 - a.full * 0.45);
    for (const s of [0, 1]) { const w = s ? 1 : -1, up = 0.35 + o.open * 0.9 + Math.sin(t * 6.1 + s * 2 + f) * 0.55, fw = 0.35 + Math.sin(t * 5.2 + s + f) * 0.5 + o.v * 0.008; l = Math.hypot(1, up, fw); swing(a.arms[s], ALEN, [w / l, up / l, fw / l], 60 + 90 * a.full, 2.1); }
  }

  const X = [0, 0, 0], F = [0, 0, 0], U = [0, 0, 0];
  let O = [0, 0, 0];
  const out = (at, x, y, z, nx, ny, nz) => { const i = at * 3; p[i] = O[0] + X[0] * x + U[0] * y + F[0] * z; p[i + 1] = O[1] + X[1] * x + U[1] * y + F[1] * z; p[i + 2] = O[2] + X[2] * x + U[2] * y + F[2] * z; m[i] = X[0] * nx + U[0] * ny + F[0] * nz; m[i + 1] = X[1] * nx + U[1] * ny + F[1] * nz; m[i + 2] = X[2] * nx + U[2] * ny + F[2] * nz; };
  /** A smooth point on a chain of points, f from 0 to 1. */
  const along = (c, f, o = {}) => { const q = f * (c.length - 1), i = Math.min(c.length - 2, Math.floor(q)), k = q - i, a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)]; for (const v of ['x', 'y', 'z']) { const m1 = (d[v] - a[v]) * 0.5, m2 = (e[v] - b[v]) * 0.5, k2 = k * k, k3 = k2 * k; o[v] = b[v] * (2 * k3 - 3 * k2 + 1) + m1 * (k3 - 2 * k2 + k) + d[v] * (3 * k2 - 2 * k3) + m2 * (k3 - k2); o[`d${v}`] = (b[v] * (6 * k2 - 6 * k) + m1 * (3 * k2 - 4 * k + 1) + d[v] * (6 * k - 6 * k2) + m2 * (3 * k2 - 2 * k)); } const l = Math.hypot(o.dx, o.dy, o.dz) || 1; o.dx /= l; o.dy /= l; o.dz /= l; return o; };
  /** The ring round a point: `a` is an angle, 0 the front. Calls back with a place and its outward way. */
  const G = {}; const frameAt = (c, f, ref) => { along(c, f, G); let [rx, ry, rz] = ref; const d = rx * G.dx + ry * G.dy + rz * G.dz; rx -= d * G.dx; ry -= d * G.dy; rz -= d * G.dz; const l = Math.hypot(rx, ry, rz) || 1; G.ax = rx / l; G.ay = ry / l; G.az = rz / l; G.bx = G.dy * G.az - G.dz * G.ay; G.by = G.dz * G.ax - G.dx * G.az; G.bz = G.dx * G.ay - G.dy * G.ax; return G; };
  function skin(T, c, off, radius, ref) { for (let i = 0; i < T.rings; i++) { const f = i / (T.rings - 1), g = frameAt(c, f, ref), r = radius(f); for (let j = 0; j <= T.round; j++) { const a = (j / T.round) * 6.28318, x = Math.cos(a), y = Math.sin(a), nx = g.ax * x + g.bx * y, ny = g.ay * x + g.by * y, nz = g.az * x + g.bz * y; out(T.at + i * (T.round + 1) + j, off[0] + g.x + nx * r, off[1] + g.y + ny * r, off[2] + g.z + nz * r, nx, ny, nz); } } }

  /** list[i] = { x, z, y, yaw, gap, open, v, u, wob, nose, gone } */
  function draw(list, t, dt) {
    for (let q = 0; q < count; q++) {
      const o = list[q], D = plan[q], a = airs[q]; if (!o) { p.fill(0, D.tubes[0].at * 3, (plan[q + 1]?.tubes[0].at ?? POS.length / 3) * 3); continue; }
      const steps = Math.min(4, Math.max(1, Math.round(dt * 90))); if (dt > 0) for (let i = 0; i < steps; i++) breathe(a, o, t, dt / steps);
      const s = Math.sin(o.yaw), c = Math.cos(o.yaw); X[0] = c; X[1] = 0; X[2] = s; F[0] = s; F[1] = 0; F[2] = -c; U[0] = 0; U[1] = 1; U[2] = 0;
      const feet = [-1, 1].map((w) => { const x = w * o.gap / 2, wx = o.x + c * x, wz = o.z + s * x, h = o.y > 0.05 || o.dry ? o.y + (o.dry ? 0 : swell(wx, wz, t)) : swell(wx, wz, t), [ta, tb] = o.dry ? [0, 0] : tilt(wx, wz, t); return { x, y: h + 0.06, pitch: (ta * F[0] + tb * F[2]) * 0.7 + o.nose, roll: -(ta * X[0] + tb * X[2]) * 0.6 + w * o.open * 0.16 }; });
      const low = (feet[0].y + feet[1].y) / 2; O = [o.x, 0, o.z];
      a.hip += ((1.0 + o.open * 1.3 - (1 - a.full) * 0.3) - a.hip) * Math.min(1, dt * 16 + (dt ? 0 : 1)); const hip = low + a.hip;
      // body, with a buckle wherever it is bent hard
      const bent = a.body.map((n, i) => { const b = a.body[i - 1], e = a.body[i + 1]; return b && e ? Math.hypot(n.x * 2 - b.x - e.x, n.y * 2 - b.y - e.y, n.z * 2 - b.z - e.z) / LEN : 0; }), fat = (f) => { const i = f * (BODY - 1), k = Math.floor(i), b = (bent[k] ?? 0) * (1 - i + k) + (bent[k + 1] ?? 0) * (i - k); return (f > 0.93 ? Math.sqrt(Math.max(0, 1 - ((f - 0.93) / 0.07) ** 2)) * 0.98 + 0.02 : f < 0.06 ? 0.72 + f * 4.6 : 1) * (0.33 + 0.02 * Math.sin(f * 19 + t * 11)) * (1 - Math.min(0.45, b * 0.5)) * (0.82 + 0.18 * a.full); };
      const at0 = [0, hip, 0]; skin(D.tubes[0], a.body, at0, fat, [0, 0, 1]);
      for (const d of D.decals) d.pts.forEach(([an, f], i) => { const g = frameAt(a.body, f, [0, 0, 1]), r = fat(f) * d.lift, x = Math.cos(an), y = Math.sin(an), nx = g.ax * x + g.bx * y, ny = g.ay * x + g.by * y, nz = g.az * x + g.bz * y; out(d.at + i, g.x + nx * r, hip + g.y + ny * r, g.z + nz * r, nx, ny, nz); });
      const shoulder = along(a.body, 0.5, {}), hands = [];
      for (const w of [0, 1]) { const g = frameAt(a.body, 0.5, [0, 0, 1]), r = fat(0.5) * 0.7, sd = w ? 1 : -1, bx = [g.dy * 0 + g.dz * 0, 0, 0]; const off = [shoulder.x + sd * r, hip + shoulder.y, shoulder.z]; skin(D.tubes[1 + w], a.arms[w], off, (f) => 0.13 * (f > 0.9 ? 1 - (f - 0.9) * 5 : 1), [0, 1, 0.3]); const e = a.arms[w].at(-1), b = a.arms[w].at(-2); hands.push([off[0] + e.x, off[1] + e.y, off[2] + e.z, e.x - b.x, e.y - b.y, e.z - b.z]); }
      // legs stretch as far as they are asked to
      for (const w of [0, 1]) { const ft = feet[w], sd = w ? 1 : -1, hx = sd * 0.17, k = 1 - o.open, leg = [{ x: hx, y: hip + 0.12, z: 0 }, { x: hx + (ft.x - hx) * 0.3 + sd * 0.07 * k, y: hip + (ft.y - hip) * 0.33 + o.open * 0.22, z: 0.16 * k }, { x: hx + (ft.x - hx) * 0.68 + sd * 0.1, y: hip + (ft.y - hip) * 0.68 + o.open * 0.16, z: 0.12 * k + Math.sin(t * 13 + w * 2) * 0.03 }, { x: ft.x, y: ft.y + 0.13, z: -0.05 }]; skin(D.tubes[3 + w], leg, [0, 0, 0], (f) => (0.17 - 0.035 * o.open) * (1 + 0.1 * Math.sin(f * 9 + t * 14)), [0, 0, 1]); }
      // ribbons on the head and hands
      const top = a.body.at(-1), tb = a.body.at(-2), dx = (top.x - tb.x) / LEN, dy = (top.y - tb.y) / LEN, dz = (top.z - tb.z) / LEN;
      D.strips.forEach((S, i) => { const head = i < 9, h = head ? null : hands[(i - 9) >> 2], an = head ? i / 9 * 6.283 : (i % 4) * 1.6, l = head ? 0.2 : 0.13, sp = head ? 0.75 : 0.6; const bx = head ? top.x + Math.cos(an) * 0.16 : h[0], by = head ? hip + top.y - 0.03 : h[1], bz = head ? top.z + Math.sin(an) * 0.16 : h[2], ux = head ? dx : h[3] / ALEN, uy = head ? dy : h[4] / ALEN, uz = head ? dz : h[5] / ALEN;
        for (let k = 0; k <= S.n; k++) { const f = k * l, w = 0.055 * (1 - k / S.n * 0.55), fl = Math.sin(t * 17 + i * 2.1 - k * 1.1) * 0.05 * k, x = bx + (ux + Math.cos(an) * sp) * f + fl * Math.sin(an), y = by + uy * f + (head ? 0.05 : 0.02) * k - k * k * 0.022, z = bz + (uz + Math.sin(an) * sp + 0.35) * f - fl * Math.cos(an); out(S.at + k * 2, x - Math.sin(an) * w, y, z + Math.cos(an) * w, Math.cos(an) * 0.4, 0.9, Math.sin(an) * 0.4); out(S.at + k * 2 + 1, x + Math.sin(an) * w, y, z - Math.cos(an) * w, Math.cos(an) * 0.4, 0.9, Math.sin(an) * 0.4); } });
      D.boards.forEach((B, w) => { const ft = feet[w], cp = Math.cos(ft.pitch), sp = Math.sin(ft.pitch), cr = Math.cos(ft.roll), sr = Math.sin(ft.roll); B.pts.forEach(([x, y, z], i) => { const x1 = x * cr - y * sr, y1 = x * sr + y * cr, y2 = y1 * cp + z * sp, z2 = z * cp - y1 * sp, e = i % 8, nx = e < 2 ? -0.95 : e > 5 ? 0.95 : (e - 3.5) * 0.12, ny = e === 0 || e === 7 ? -0.3 : e === 1 || e === 6 ? 0.35 : 1; out(B.at + i, ft.x + x1, ft.y + y2, z2 + 0.1, nx, ny, -sp * ny); }); });
    }
    P.needsUpdate = true; N.needsUpdate = true;
  }
  return { draw, airs, mesh, mat, kick(i, back) { for (const c of [airs[i].body, ...airs[i].arms]) c.forEach((n, k) => { n.vz += back * k * 1.2; n.vy -= Math.abs(back) * 0.12 * k; }); }, settle(list, t) { for (let i = 0; i < 40; i++) list.forEach((o, q) => { if (o) { airs[q].v = o.v; airs[q].u = o.u; breathe(airs[q], o, t + i / 60, 1 / 60); } }); } };
}
