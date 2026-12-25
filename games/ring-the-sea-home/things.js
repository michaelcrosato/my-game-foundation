// What stands in the harbour, made of sheets bent into shape. Colours are laid on by hand, corner by corner.
import { ramp, thin } from './ramp.js';
import { ribAt, lumps, clamp } from './places.js';

const TAU = Math.PI * 2;
export function kit({ THREE, TSL }, sky) {
  const tint = new Map(), rgb = (h) => { if (Array.isArray(h)) return h; if (!tint.has(h)) { const c = new THREE.Color(h); tint.set(h, [c.r, c.g, c.b]); } return tint.get(h); };
  const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t); };
  /** Gathers pieces into one mesh. */
  class Clay {
    constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.glow = 0; }
    at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)); return this; }
    /** A sheet nu by nv: where(u, v) gives a point, colour(u, v, point) its paint. Round when `closed`. */
    sheet(nu, nv, where, colour, { closed = false, flat = false } = {}) {
      const base = this.p.length / 3, pts = [], W = nu + 1;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(where(closed && i === nu ? 0 : i / nu, j / nv));
      const nor = pts.map(() => [0, 0, 0]), tri = [], add = (a, b, c) => { const [A, B, C] = [pts[a], pts[b], pts[c]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const k of [a, b, c]) for (let d = 0; d < 3; d++) nor[k][d] += q[d]; tri.push([a, b, c, q]); };
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; add(a, b, c); add(b, d, c); }
      if (closed) for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu; for (let d = 0; d < 3; d++) nor[a][d] = nor[b][d] = nor[a][d] + nor[b][d]; }
      const put = (pt, no, u, v) => { this.v.set(...pt).applyMatrix4(this.m); this.p.push(this.v.x, this.v.y, this.v.z); this.v.set(...no).transformDirection(this.m); this.n.push(this.v.x, this.v.y, this.v.z); this.c.push(...rgb(typeof colour === 'function' ? colour(u, v, pt, no) : colour)); this.g.push(this.glow); };
      if (flat) { for (const [a, b, c, q] of tri) { if (Math.hypot(...q) < 1e-9) continue; const at = this.p.length / 3; for (const k of [a, b, c]) put(pts[k], q, (k % W) / nu, Math.floor(k / W) / nv); this.i.push(at, at + 1, at + 2); } return this; }
      pts.forEach((pt, k) => { const l = Math.hypot(...nor[k]) || 1; put(pt, nor[k].map((x) => x / l), (k % W) / nu, Math.floor(k / W) / nv); });
      for (const [a, b, c] of tri) this.i.push(base + a, base + b, base + c);
      return this;
    }
    box(x, y, z, w, h, d, colour) { const f = [[[-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [1, 1, -1], [-1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, 1], [1, 1, -1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1]], [[-1, 1, 1], [1, 1, 1], [-1, 1, -1], [1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [-1, -1, 1], [1, -1, 1]]];
      for (const q of f) this.sheet(1, 1, (u, v) => { const k = q[v * 2 + u]; return [x + k[0] * w / 2, y + k[1] * h / 2, z + k[2] * d / 2]; }, colour); return this; }
    /** A pipe along points, as thick as r(t) says. */
    pipe(points, r, colour, sides = 7, steps = null) {
      const P = points.map((p) => new THREE.Vector3(...p)), curve = P.length > 2 ? new THREE.CatmullRomCurve3(P) : new THREE.LineCurve3(P[0], P[1]), n = steps ?? (P.length > 2 ? P.length * 4 : 1), rr = typeof r === 'function' ? r : () => r, U = new THREE.Vector3(), V = new THREE.Vector3(), T = new THREE.Vector3(), q = new THREE.Vector3();
      return this.sheet(sides, n, (u, v) => { curve.getPoint(v, q); curve.getTangent(v, T); U.set(Math.abs(T.y) > 0.9 ? 1 : 0, Math.abs(T.y) > 0.9 ? 0 : 1, 0).cross(T).normalize(); V.crossVectors(T, U); const a = u * TAU, k = rr(v); return [q.x + (U.x * Math.cos(a) + V.x * Math.sin(a)) * k, q.y + (U.y * Math.cos(a) + V.y * Math.sin(a)) * k, q.z + (U.z * Math.cos(a) + V.z * Math.sin(a)) * k]; }, colour, { closed: true });
    }
    /** Turned on a lathe: [radius, height] from the foot up. */
    lathe(rows, colour, sides = 16) { return this.sheet(sides, rows.length - 1, (u, v) => { const [r, y] = rows[Math.round(v * (rows.length - 1))], a = -u * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, (u, v, p, n) => (typeof colour === 'function' ? colour(Math.round(v * (rows.length - 1)), p, u) : colour), { closed: true }); }
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1)); g.setIndex(this.i); return g; }
  }

  // ---- what they are painted with ----
  const { attribute, positionWorld, normalWorld, texture, mix, vec3, uniform, float, color } = TSL, smoothstep = ramp(TSL), { U, noise } = sky;
  const paint = (weed) => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0, side: THREE.DoubleSide }); m.shadowSide = THREE.DoubleSide; m.maskNode = thin(TSL); m.maskShadowNode = TSL.bool(true);
    const own = attribute('color', 'vec3'), glow = attribute('glow', 'float'), p = positionWorld, g = texture(noise, vec3(p.x.add(p.z.mul(0.7)), p.y, 0).xy.mul(0.06)), g2 = texture(noise, vec3(p.x.sub(p.z), p.y.mul(0.4), 0).xy.mul(0.31));
    let c = own.mul(g2.a.mul(0.22).add(g.g.mul(0.14)).add(0.82));
    if (weed) {                                               // up to where the sea used to stand
      const line = smoothstep(5.3, 3.7, p.y.add(g.g.sub(0.5).mul(2.4)).add(g2.b.sub(0.5).mul(1.3))), shell = smoothstep(6.6, 5.2, p.y.add(g2.g.sub(0.5).mul(1.6))).mul(line.oneMinus());
      c = mix(c, vec3(0.62, 0.6, 0.53), shell.mul(0.4)); c = mix(c, mix(color('#1d3a22'), color('#5b6b1f'), g2.r), line.mul(0.9)); m.roughnessNode = mix(0.85, 0.45, line);
    }
    m.colorNode = c; m.emissiveNode = own.mul(glow).mul(U.lamps.mul(2.6).add(0.02));
    return m;
  };
  const fixed = paint(true), loose = paint(false);

  // ---- the things ----
  const HULLS = [['#1f6fb5', '#f4efe2', '#8d2f2b'], ['#d8493a', '#f7f0dc', '#27425c'], ['#138a7b', '#f3ead2', '#6a2f2a'], ['#f2f0ea', '#24598f', '#a23a2c'], ['#23365c', '#e9e3d0', '#a94431']];
  /** Hull: half-widths and heights along its length, round-bottomed amidships, sharp forward (-z). */
  const hull = (C, L, W, H, paints, deck) => {
    const beam = (t) => W * Math.max(0, 1 - Math.abs(t * 0.96 - 0.04) ** (t < 0 ? 2.1 : 5)) ** 0.8 + 0.02, sheer = (t) => H * (1 + 0.32 * (t < 0 ? t * t * 1.4 : t * t * 0.5)), keel = (t) => (t < -0.72 ? H * 0.75 * ((-t - 0.72) / 0.28) ** 1.6 : 0);
    const at = (s) => (u, v) => { const t = v * 2 - 1, k = Math.sin(Math.min(1, u * 1.35) * Math.PI / 2), y = keel(t) + (sheer(t) - keel(t)) * u ** 1.25; return [s * beam(t) * (0.12 + 0.88 * k) * (1 + 0.1 * u) * (u < 0.02 ? 0.25 : 1), y, t * L / 2 - (t < 0 ? u * L * 0.035 : -u * L * 0.012)]; };
    for (const s of [-1, 1]) C.sheet(12, 18, s < 0 ? at(s) : (u, v) => at(s)(u, 1 - v), (u, v, p) => (p[1] / sheer(p[2] / L * 2) > 0.9 ? paints[1] : p[1] / H > 0.46 ? paints[0] : p[1] / H > 0.41 ? paints[1] : paints[2]));
    C.sheet(6, 16, (u, v) => { const t = v * 1.96 - 0.98; return [(u * 2 - 1) * beam(t) * 1.02, sheer(t) * 0.86, t * L / 2 - (t < 0 ? L * 0.03 : 0)]; }, deck);
    C.sheet(4, 6, (u, v) => { const q = at(1)(v, 1); return [q[0] * (1 - 2 * u), q[1], q[2]]; }, paints[0]);
    return { beam, sheer };
  };
  const windowed = (C, x, y, z, w, h, d, colour) => { C.glow = 1; C.box(x, y, z, w, h, d, colour); C.glow = 0; };
  const make = {
    boat(p) { const C = new Clay(), s = p.s, k = HULLS[p.tone]; C.at(0, 0, 0, 0, 0, 0, s);
      hull(C, 9.4, 1.65, 2.1, k, '#b98d5c');
      C.box(0, 2.55, 1.3, 1.9, 1.9, 2.3, k[1]); C.box(0, 3.6, 1.2, 2.25, 0.2, 2.8, k[0]); windowed(C, 0, 2.95, 0.13, 1.5, 0.62, 0.05, '#ffcf7a'); for (const q of [-1, 1]) windowed(C, q * 0.96, 2.95, 1.2, 0.05, 0.55, 1.3, '#ffcf7a');
      C.pipe([[0, 1.6, -0.6], [0, 9.6, -0.6]], (t) => 0.13 - 0.06 * t, '#d9b27c'); C.pipe([[0, 3.8, -0.6], [0, 5.4, 3.4]], 0.07, '#d9b27c', 5); C.pipe([[0, 9.2, -0.6], [0, 2.4, -4.9]], 0.03, '#2a2c33', 4); C.pipe([[0, 9.2, -0.6], [0, 2.3, 4.6]], 0.03, '#2a2c33', 4);
      C.pipe([[0, 3.95, -0.4], [0, 5.3, 3.1]], (t) => 0.24 * Math.sin(Math.PI * (0.1 + t * 0.85)), k[2], 7, 6);
      for (const q of [-1, 1]) for (const z of [-2, 0.2, 2.4]) C.at(q * 1.72 * s, 1.45 * s, z * s, 0, 0, 0, s).sheet(8, 5, (u, v) => [Math.cos(u * TAU) * 0.26 * Math.sin(v * Math.PI), (v - 0.5) * 0.8, Math.sin(u * TAU) * 0.26 * Math.sin(v * Math.PI)], '#ef8f3a', { closed: true });
      return C.done(); },
    ship(p) { const C = new Clay(), k = [['#1c2536', '#e8dfc8', '#7d3b2c'], ['#2f4a3a', '#efe6cd', '#74352a'], ['#4a2a2a', '#ecd9b4', '#26343f']][p.tone % 3];
      hull(C, 42, 4.4, 7.2, k, '#a67c50'); C.box(0, 7.3, 11, 5, 2.4, 7, k[1]); C.box(0, 8.7, 11, 5.6, 0.35, 7.8, '#8a6137'); for (const q of [-1, 1]) for (const z of [8.6, 11, 13.4]) windowed(C, q * 2.52, 7.5, z, 0.06, 1, 1.2, '#ffcf7a'); C.box(0, 7, -6, 3, 1.3, 4.5, k[1]);
      C.pipe([[0, 8.6, -19], [0, 12.4, -30]], (t) => 0.4 - 0.25 * t, '#c99a62');
      for (const [z, h, w] of [[-12, 30, 6.4], [1, 36, 7.4], [13, 28, 5.6]]) {
        C.pipe([[0, 5, z], [0, h, z]], (t) => 0.46 - 0.3 * t, '#c99a62', 8, 3); C.glow = 0;
        for (const [f, q] of [[0.52, 1], [0.7, 0.8], [0.86, 0.6]]) { const y = h * f; C.pipe([[-w * q, y, z - 0.4], [w * q, y, z - 0.4]], (t) => 0.2 - 0.12 * Math.abs(t * 2 - 1), '#8a6137', 6, 4); C.pipe([[-w * q * 0.9, y - 0.35, z - 0.45], [0, y - 0.6, z - 0.5], [w * q * 0.9, y - 0.35, z - 0.45]], (t) => 0.16 + 0.34 * Math.abs(Math.sin(t * Math.PI * 5)) ** 0.6, '#f1e8d2', 7, 20); }
        for (const s of [-1, 1]) for (const o of [-1.4, 0.4, 2]) C.pipe([[s * 4, 6.8, z + o], [0, h * 0.8, z]], 0.05, '#23262e', 3);
      }
      C.pipe([[0, 35, 1], [0, 29, -12]], 0.05, '#23262e', 3); C.pipe([[0, 29, -12], [0, 12.2, -29]], 0.05, '#23262e', 3); C.pipe([[0, 35, 1], [0, 27, 13]], 0.05, '#23262e', 3); C.pipe([[0, 27, 13], [0, 9, 20.5]], 0.05, '#23262e', 3);
      return C.done(); },
    ribs(C, p) { const z = p.size, wood = ['#5d4333', '#4a3428', '#6d4f38']; C.at(p.x, p.y, p.z, 0, p.turn, p.lean);
      for (let i = 0; i < p.count; i++) { const k = ribAt(i, p.count, z), c = wood[i % 3]; for (const s of [-1, 1]) C.pipe([[0, 0, k.z], ...k.pts.slice(1).map(([x, y]) => [x * s, y * (1 - 0.06 * ((i * 7) % 5) / 5), k.z])], (t) => (0.62 - 0.3 * t) * z, c, 7, 14); if (k.beam) C.pipe([[-k.pts[2][0], k.pts[2][1], k.z], [0, k.pts[2][1] + 0.8 * z, k.z], [k.pts[2][0], k.pts[2][1], k.z]], 0.36 * z, wood[2], 6, 8); }
      const L = p.count * 2.7 * z; C.pipe([[0, 0.3, -L * 1.02], [0, 0.1, 0], [0, 0.3, L * 1.02]], 0.75 * z, wood[1], 7, 8); C.pipe([[0, 0.2, -L], [0, 1.2 * z, -L * 1.07], [0, 2.6 * z, -L * 1.12]], (t) => (0.8 - 0.3 * t) * z, wood[0], 8, 6); C.pipe([[0, 0.2, L], [0, 1.9 * z, L * 1.04]], (t) => (0.8 - 0.25 * t) * z, wood[0], 8, 4);
      for (const s of [-1, 1]) for (let row = 0; row < 6; row++) for (let i = 0; i < p.count - 1; i++) { if (lumps(i * 1.7 + row * 9 + s, p.x) < 0.34 + row * 0.075) continue; const a = ribAt(i, p.count, z), b = ribAt(i + 1, p.count, z), f = (q, t) => { const m = [q.pts[0], q.pts[1], q.pts[2], q.pts[3]], w = t * 3, j = Math.min(2, Math.floor(w)), e = w - j; return [m[j][0] + (m[j + 1][0] - m[j][0]) * e, m[j][1] + (m[j + 1][1] - m[j][1]) * e]; }, t0 = 0.36 + row * 0.085, t1 = t0 + 0.076; C.sheet(1, 1, (u, v) => { const q = f(v ? b : a, u ? t1 : t0); return [(q[0] + 0.45 * z) * s, q[1], v ? b.z : a.z]; }, wood[(i + row) % 3]); } },
    rock(C, p) { const a = new THREE.Vector3(...p.a), b = new THREE.Vector3(...p.b), T = b.clone().sub(a), L = T.length(); T.normalize(); const X = new THREE.Vector3(Math.abs(T.x) > 0.8 ? 0 : 1, 0, Math.abs(T.x) > 0.8 ? 1 : 0).cross(T).normalize(), Z = new THREE.Vector3().crossVectors(T, X), big = p.r > 20, nu = big ? 40 : p.r > 7 ? 34 : 16, nv = big ? 22 : Math.max(9, Math.min(34, Math.round((L + p.r) / 2.2))), o = p.seed * 3.7, r = p.r; C.at();
      const q = new THREE.Vector3(), cap = (r * 1.15) / (L + r * 1.15);
      C.sheet(nu, nv, (u, v) => { const ang = u * TAU, over = clamp((v - (1 - cap)) / cap), along = v < 1 - cap ? v / (1 - cap) * L : L + Math.sin(over * Math.PI / 2) * r * 0.86, round = v < 1 - cap ? 1 : Math.cos(over * Math.PI / 2) ** 0.62; const cx = Math.cos(ang), cz = Math.sin(ang), wob = lumps(cx * 2.2 + o, cz * 2.2 + along * 0.05) * 0.34 + lumps(cx * 5 + o, cz * 5 + along * 0.16) * 0.2 + lumps(cx * 1.4 + o, along * 0.11 + cz) * 0.18, step = Math.round(along / (r * 0.42)) % 2 ? 0.035 : 0, k = r * round * (0.72 + wob * 0.62 - step); q.copy(a).addScaledVector(T, along).addScaledVector(X, cx * k).addScaledVector(Z, cz * k); return [q.x, q.y, q.z]; },
        (u, v, pt) => { q.set(...pt).sub(a); const along = Math.max(0, Math.min(L, q.dot(T))); q.addScaledVector(T, -along); const top = q.y / (q.length() || 1), grain = lumps(pt[0] * 0.22 + o, pt[2] * 0.22) * 0.5 + lumps(pt[0] * 0.6, pt[2] * 0.6 + o) * 0.3, green = clamp((top + grain * 0.7 - 0.72) * 6) * clamp((pt[1] - 7) / 3), base = p.tone ? ['#56606b', '#7a808a'] : ['#2c323f', '#5a5f69'], c = mixc(base[0], base[1], clamp(lumps(pt[0] * 0.12 + pt[2] * 0.1, pt[1] * 0.3) * 0.9 + (pt[1] / 90))); return mixc(c, mixc(p.tone ? '#6f9a55' : '#5a9c34', '#a9c251', lumps(pt[0] * 0.16, pt[2] * 0.16)), green); }, { closed: true, flat: true }); },
    pier(C, p) { C.at(p.x, 0, p.z, 0, p.turn, 0); const h = p.h, L = p.len; C.box(0, h + 0.55, 0, 6.6, 0.4, L, '#9c7a55'); for (const o of [-2.6, 2.6]) C.box(o, h + 0.1, 0, 0.5, 0.6, L, '#6b4f38'); for (let k = -L / 2 + 0.6; k < L / 2; k += 1.6) C.box(0, h + 0.8, k, 6.8, 0.12, 1.3, k % 3.2 < 1.6 ? '#b08c62' : '#a27f57');
      for (let k = -L / 2 + 4; k <= L / 2 - 3; k += 13) { for (const s of [-1, 1]) C.pipe([[s * 2.6, -6, k], [s * 2.6, h + 2.4, k]], 0.38, '#5b4434', 8); C.pipe([[-2.6, h - 3.4, k], [2.6, h - 0.6, k]], 0.17, '#5b4434', 5); C.pipe([[2.6, h - 3.4, k], [-2.6, h - 0.6, k]], 0.17, '#5b4434', 5); C.glow = 1; C.box(2.6, h + 2.9, k, 0.55, 0.7, 0.55, '#ffd48a'); C.glow = 0; }
      for (const s of [-1, 1]) C.pipe([[s * 3, h + 1.9, -L / 2], [s * 3, h + 1.9, L / 2]], 0.08, '#e9e2cf', 5); },
    tower(C, p) { C.at(p.x, p.y, p.z); const h = p.h;
      if (p.tone === 2) { C.box(0, h * 0.4, 0, 7, h * 0.8 + 4, 7, '#d9d2c2'); C.box(0, h * 0.8 + 1.6, 0, 7.8, 0.8, 7.8, '#a79f8f'); C.sheet(4, 5, (u, v) => { const a = -(u + 0.125) * TAU, r = 5.2 * (1 - v) + 0.05; return [Math.cos(a) * r, h * 0.8 + 2 + v * h * 0.26, Math.sin(a) * r]; }, '#3f6d73', { closed: true, flat: true }); for (const [x, z, w, d] of [[0, 3.55, 1.6, 0.1], [0, -3.55, 1.6, 0.1], [3.55, 0, 0.1, 1.6], [-3.55, 0, 0.1, 1.6]]) { windowed(C, x, h * 0.66, z, w, 2.6, d, '#ffcf7a'); windowed(C, x, h * 0.32, z, w, 2, d, '#ffcf7a'); } return; }
      C.lathe([[2.9, -3], [2.7, 0], [2.4, h * 0.25], [2.2, h * 0.25], [2.05, h * 0.5], [1.95, h * 0.5], [1.85, h * 0.75], [1.75, h * 0.75], [1.65, h - 1.6], [2.5, h - 1], [2.5, h - 0.4], [0.2, h]], (i) => (i < 3 ? '#e4553f' : i < 5 ? '#f4efe2' : i < 7 ? '#e4553f' : '#f4efe2'), 14); for (let q = 0; q < 6; q++) C.pipe([[Math.cos(q) * 2.2, h - 0.4, Math.sin(q) * 2.2], [Math.cos(q) * 0.5, h + 3, Math.sin(q) * 0.5]], 0.09, '#33404d', 5); },
    light(C, p) { C.at(p.x, p.y, p.z); const h = p.h; C.lathe([[8, -4], [7.4, 1.5], [5.4, 2.4], [5, h * 0.2], [4.75, h * 0.2], [4.3, h * 0.45], [4.15, h * 0.45], [3.7, h * 0.68], [3.55, h * 0.68], [3.2, h * 0.86], [4.7, h * 0.88], [4.7, h * 0.905], [2.5, h * 0.91]], (i) => (i < 3 ? '#6f7480' : i < 5 ? '#f4f1e8' : i < 7 ? '#d8433b' : i < 9 ? '#f4f1e8' : i < 10 ? '#d8433b' : '#3b4654'), 20); C.glow = 2.2; C.lathe([[2.3, h * 0.91], [2.3, h * 1.02]], '#ffe7b0', 14); C.glow = 0; C.lathe([[2.9, h * 1.02], [2.2, h * 1.07], [0.3, h * 1.12]], '#d8433b', 14); for (let q = 0; q < 8; q++) C.pipe([[Math.cos(q * TAU / 8) * 4.6, h * 0.9, Math.sin(q * TAU / 8) * 4.6], [Math.cos(q * TAU / 8) * 4.6, h * 0.93, Math.sin(q * TAU / 8) * 4.6]], 0.08, '#3b4654', 4); },
    house(C, p) { C.at(p.x, p.y, p.z, 0, p.turn, 0); const w = p.wide, d = p.deep, h = p.h, wall = ['#f0d9b5', '#e79b7b', '#8fb7c9', '#f3efe4', '#e6bf6a', '#b7c69a', '#d98a93'][p.tone % 7], roof = ['#8a4236', '#3d5666', '#6b3f4a'][p.tone % 3], g = h + d * 0.36; C.box(0, h / 2 - 1.5, 0, w, h + 3, d, wall);
      for (const s of [-1, 1]) { C.sheet(1, 1, (u, v) => (s > 0 ? [(u - 0.5) * (w + 0.9), g + 0.25 - v * (g - h + 0.5), v * (d / 2 + 0.55)] : [(0.5 - u) * (w + 0.9), g + 0.25 - v * (g - h + 0.5), -v * (d / 2 + 0.55)]), roof); C.sheet(1, 1, (u, v) => [s * w / 2, h + v * (g - h), (u - 0.5) * d * (1 - v) * s], wall); }
      C.box(w * 0.28, g + 0.5, 0, 1, 2.4, 1, '#7a5a4c'); const lit = (i) => lumps(i * 3.1 + p.x, p.z) > 0.42; let i = 0;
      for (const s of [-1, 1]) for (let y = 1.7; y < h - 1; y += 2.9) for (let x = -w / 2 + 1.7; x < w / 2 - 1; x += 2.6) { C.glow = lit(i++) ? 1 : 0.02; C.box(x, y, s * (d / 2 + 0.03), 1.15, 1.45, 0.08, C.glow > 0.5 ? '#ffc766' : '#45566b'); } for (const s of [-1, 1]) for (let y = 1.7; y < h; y += 2.9) { C.glow = lit(i++) ? 1 : 0.02; C.box(s * (w / 2 + 0.03), y, 0.6, 0.08, 1.45, 1.15, C.glow > 0.5 ? '#ffc766' : '#45566b'); } C.glow = 0; },
    posts(C, p, ground) { for (let i = 0; i < p.n; i++) { const k = (i - (p.n - 1) / 2) * p.gap, x = p.x + Math.sin(p.turn) * k, z = p.z + Math.cos(p.turn) * k, g = ground(x, z), t = lumps(i * 1.3, p.x) - 0.5; C.at(x, g, z, t * 0.16, i, t * 0.14); C.pipe([[0, -2, 0], [0, 4.6 + t * 1.6, 0]], (v) => 0.36 - 0.06 * v, '#7b5d43', 8); if (i % 3 === 0) C.lathe([[0.42, 4.1], [0.46, 4.9], [0.1, 5.1]], '#efe9da', 8); } },
  };
  const buoy = () => {                                        // the paint that turns from yellow to white is kept white here
    const A = new Clay(), B = new Clay();
    A.lathe([[0.2, -1.2], [1.2, -0.7], [1.75, 0.15], [1.8, 0.8], [1.35, 1.25], [0.5, 1.4]], '#ffffff', 18); for (let q = 0; q < 4; q++) { const a = (q + 0.5) * TAU / 4; A.pipe([[Math.cos(a) * 1.15, 1.2, Math.sin(a) * 1.15], [Math.cos(a) * 0.72, 6, Math.sin(a) * 0.72]], 0.1, '#ffffff', 6); } for (const y of [2.5, 5.2]) A.pipe([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => [Math.cos(k * TAU / 8) * (1.2 - y * 0.075), y, Math.sin(k * TAU / 8) * (1.2 - y * 0.075)]), 0.08, '#ffffff', 5, 16);
    A.lathe([[1.05, 5.9], [0.95, 6.15], [0.12, 6.9], [0.1, 8.3]], '#ffffff', 12); A.sheet(6, 3, (u, v) => [0.08 + u * 1.9, 8.2 - v * 0.95 * (1 - u * 0.72) - u * 0.32, Math.sin(u * 5) * 0.12], '#ffffff');
    B.lathe([[1.8, 0.35], [1.83, 0.36], [1.83, 0.62], [1.8, 0.63]], '#1c2d48', 18); B.lathe([[1.0, 3.35], [0.93, 3.5], [0.68, 3.95], [0.58, 4.75], [0.4, 5.05], [0.08, 5.15], [0.08, 5.5]], (i) => (i < 2 ? '#c98f3a' : '#e3ad4e'), 16); B.at(0, 3.3, 0).sheet(8, 5, (u, v) => [Math.cos(u * TAU) * 0.2 * Math.sin(v * Math.PI), (v - 0.5) * 0.4, Math.sin(u * TAU) * 0.2 * Math.sin(v * Math.PI)], '#4a3a26', { closed: true });
    return [A.done(), B.done()];
  };
  return { Clay, make, buoy, fixed, loose, rgb,
    /** Everything in one place that never moves, as one mesh, and the things that will float, one by one. */
    place(P) {
      const C = new Clay(), group = new THREE.Group(), floaters = [];
      for (const p of P.props) { if (p.floats) { const m = new THREE.Mesh(make[p.kind](p), loose); m.rotation.order = 'YXZ'; m.position.set(p.x, p.y, p.z); m.rotation.set(0, p.turn, p.lean); m.castShadow = m.receiveShadow = true; group.add(m); floaters.push({ p, m, up: 0 }); } else make[p.kind](C, p, P.ground); }
      if (C.i.length) { const m = new THREE.Mesh(C.done(), fixed); m.castShadow = m.receiveShadow = true; group.add(m); }
      return { group, floaters };
    } };
}
