// The one stuff everything is made of: knitted wool. Shapes with their stitches laid out on them, and the material that knits them.
const { sin, cos, PI, max, min, hypot, floor, round, sqrt, abs } = Math, TAU = PI * 2;

// ---- patterns, eight stitches by eight, as on squared paper ----
export const MOTIFS = [
  '........ ........ ........ ........ ........ ........ ........ ........',
  '........ X...X... .X.X.X.X ..X...X. ........ XXXXXXXX ........ ........',      // 1 zigzag and a line
  'X...X... ........ ..X...X. ........ X...X... ........ ..X...X. ........',      // 2 seeds
  'XXXXXXXX XXXXXXXX ........ ........ ........ ........ ........ ........',      // 3 stripes
  '...X.... ..XXX... .XX.XX.. XX...XX. .XX.XX.. ..XXX... ...X.... ........',      // 4 diamonds
  '...X.... .X.X.X.. ..XXX... XXX.XXX. ..XXX... .X.X.X.. ...X.... ........',      // 5 a star
  '........ .XX.XX.. XXXXXXX. XXXXXXX. .XXXXX.. ..XXX... ...X.... ........',      // 6 hearts
  'XXXX.... XXXX.... XXXX.... XXXX.... ....XXXX ....XXXX ....XXXX ....XXXX',      // 7 checks
].map((m) => m.split(' '));

/** Eight by eight stitches, drawn once: how light, and which way each bit of yarn faces. */
let SH = null;
function heights() {
  const N = 256, S = 8, P = N / S, h = new Float32Array(N * N), rnd = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const sx = floor(x / P), a = (x % P) / P, m = a < 0.5 ? a * 2 : (1 - a) * 2, t0 = y / P + (1 - m) * 0.62, row = ((floor(t0) % S) + S) % S, t = t0 - floor(t0), fat = 0.94 + rnd(sx, row) * 0.12;
    const u = min(1, abs(m - 0.5) * 2 / fat), v = min(1, abs(t - 0.5) * 2), strand = 0.05 * sin((t * 3.2 + m * 2.4) * TAU * 1.6 + rnd(row, sx) * 6);
    h[x + y * N] = sqrt(max(0, 1 - u * u)) * (0.5 + 0.5 * sqrt(max(0, 1 - v * v * 0.92))) + strand;
  }
  return h;
}
function tiles(THREE) {
  const N = 256, h = (SH ??= heights()), at = (x, y) => h[((x + N) % N) + ((y + N) % N) * N], nor = new Uint8Array(N * N * 4), sh = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (x + y * N) * 4, dx = (at(x - 1, y) - at(x + 1, y)) * 3.4, dy = (at(x, y - 1) - at(x, y + 1)) * 3.4, l = 1 / hypot(dx, dy, 1), s = 255 * min(1, max(0, 0.5 + 0.56 * at(x, y)));
    nor[o] = 127.5 + 127.5 * dx * l; nor[o + 1] = 127.5 + 127.5 * dy * l; nor[o + 2] = 127.5 + 127.5 * l; nor[o + 3] = 255; sh[o] = sh[o + 1] = sh[o + 2] = s; sh[o + 3] = 255;
  }
  const tex = (d) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const M = MOTIFS.length, mo = new Uint8Array(8 * 8 * M * 4); MOTIFS.forEach((rows, k) => rows.forEach((r, y) => { for (let x = 0; x < 8; x++) { const o = (x + (y + k * 8) * 8) * 4; mo[o] = mo[o + 1] = mo[o + 2] = r[x] === 'X' ? 255 : 0; mo[o + 3] = 255; } }));
  const mt = new THREE.DataTexture(mo, 8, 8 * M, THREE.RGBAFormat); mt.magFilter = mt.minFilter = THREE.NearestFilter; mt.needsUpdate = true;
  return { nor: tex(nor), sh: tex(sh), mo: mt, M };
}

/** The wool. night: 0 to 1, how much the windows glow. `frost` makes one that sleeps under ice; `dyed` one whose marked parts take a colour of their own. */
export function wools(THREE, TSL) {
  const { attribute, texture, uv, floor: fl, vec2, vec3, mix, mod, normalMap, uniform, normalView, positionViewDirection, dot, float, max: mx, color } = TSL, T = tiles(THREE), night = uniform(0), rim = uniform(new THREE.Color('#fff2df'));
  const make = ({ frost = 0, dyed = false, bump = 0.85, ghost = 1 } = {}) => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 }), st = uv(), info = attribute('info', 'vec3'), k = fl(info.x.add(0.5)), cell = fl(st);
    const mask = texture(T.mo, vec2(mod(cell.x, 8).add(0.5).div(8), mod(cell.y, 8).add(0.5).add(k.mul(8)).div(8 * T.M))).level(0).r;
    let col = mix(attribute('color', 'vec3'), attribute('tone', 'vec3'), mask); if (dyed) col = mix(col, attribute('tint', 'vec4').xyz, info.z.mul(mask.oneMinus()));
    if (frost) col = mix(col, vec3(0.6, 0.76, 0.9), frost);
    const shade = texture(T.sh, st.div(8)).r, out = col.mul(shade.mul(1.12)), face = mx(dot(normalView, positionViewDirection), 0);
    m.colorNode = out; m.normalNode = normalMap(texture(T.nor, st.div(8)), vec2(bump, bump));
    m.emissiveNode = col.mul(face.oneMinus().pow(3).mul(0.22)).mul(rim).add(col.mul(frost ? 0 : info.y).mul(night)); m.shadowSide = THREE.DoubleSide;
    if (ghost < 1) { m.transparent = true; m.opacityNode = float(ghost); m.depthWrite = true; }
    return m;
  };
  return { make, night, rim, wool: make(), dyed: make({ dyed: true }), frost: make({ frost: 0.8 }), ghost: make({ ghost: 0.62 }), T };
}

// ---- shapes ----
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A surface f(u, v), u and v from 0 to 1, lu by lv long. `mid` is the point it goes round. */
const patch = (nu, nv, lu, lv, f, mid = () => [0, 0, 0]) => ({ nu, nv, lu, lv, f, mid });
const curve = (pts) => { const n = pts.length - 1, at = (i) => pts[min(n, max(0, i))]; return (t) => { const x = min(n - 1e-6, max(0, t * n)), i = floor(x), k = x - i, p = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return p[1].map((_, a) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * k + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * k * k + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * k * k * k)); }; };
export const ball = (r = 1, sx = 1, sy = 1, sz = 1, q = 12) => [patch(q, max(4, round(q * 0.66)), TAU * r * (sx + sz) / 2, PI * r * sy, (u, v) => { const a = u * TAU, b = 0.002 + v * (PI - 0.004); return [sin(b) * cos(a) * r * sx, cos(b) * r * sy, sin(b) * sin(a) * r * sz]; })];
/** Turned on a wheel: [radius, height] from the top down. */
export const turned = (pts, q = 14, smooth = true) => { const c = smooth ? curve(pts) : (t) => { const n = pts.length - 1, x = min(n - 1e-6, t * n), i = floor(x), k = x - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; }; let len = 0, big = 0; for (let i = 1; i < pts.length; i++) len += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); for (const p of pts) big = max(big, p[0]); return [patch(q, (pts.length - 1) * (smooth ? 3 : 2), TAU * big, len, (u, v) => { const [r, y] = c(v), a = u * TAU; return [max(1e-4, r) * cos(a), y, max(1e-4, r) * sin(a)]; }, (u, v) => [0, c(v)[1] - (v < 0.06 ? 0.1 : v > 0.94 ? -0.1 : 0), 0])]; };
export const rod = (r, h, r2 = r, q = 9) => { const e = min(r, r2, h / 2) * 0.6; return turned([[0, h], [r2 - e, h], [r2, h - e], [r, e], [r - e, 0], [0, 0]], q, false); };
/** A cushion: a box with round edges, filled a little. Stands on y = 0. */
export const cushion = (w, h, d, r = 0.08, fill = 0.02, q = max(w, h, d) < 0.36 ? 3 : 5) => {
  const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r, side = (ax, s) => { const l = ax === 0 ? [d, h] : ax === 1 ? [w, d] : [w, h]; return patch(q, q, l[0], l[1], (u, v) => {
    let U = u * 2 - 1, V = v * 2 - 1; const p = ax === 0 ? [s * (w / 2), -V * h / 2, -s * U * d / 2] : ax === 1 ? [U * w / 2, s * h / 2, V * d / 2] : [s * U * w / 2, -V * h / 2, s * d / 2], q3 = [min(a, max(-a, p[0])), min(b, max(-b, p[1])), min(c, max(-c, p[2]))], n = sub(p, q3), l3 = hypot(...n) || 1, puff = fill * (1 - U * U) * (1 - V * V), out = [q3[0] + (n[0] / l3) * r, q3[1] + (n[1] / l3) * r + h / 2, q3[2] + (n[2] / l3) * r]; out[ax] += s * puff; return out; }, () => [0, h / 2, 0]); };
  return [side(0, 1), side(0, -1), side(1, 1), side(1, -1), side(2, 1), side(2, -1)];
};
export const tube = (pts, r, q = 7, seg = 0, closed = false) => { const c = curve(pts), n = seg || (pts.length - 1) * 4; let len = 0; for (let i = 1; i < pts.length; i++) len += hypot(...sub(pts[i], pts[i - 1])); const R = typeof r === 'function' ? r : () => r; return [patch(q, n, TAU * R(0.5), len, (u, v) => { const p = c(v), d = sub(c(min(1, v + 0.01)), c(max(0, v - 0.01))), l = hypot(...d) || 1, t = d.map((x) => x / l), up = abs(t[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0]; let s = cross(t, up); const sl = hypot(...s); s = s.map((x) => x / sl); const w = cross(s, t), a = u * TAU, rr = R(v); return [0, 1, 2].map((k) => p[k] + (s[k] * cos(a) + w[k] * sin(a)) * rr); }, (u, v) => c(v))]; };
export const ring = (R, r, q = 18, p = 7) => [patch(p, q, TAU * r, TAU * R, (u, v) => { const a = v * TAU, b = u * TAU; return [cos(a) * (R + cos(b) * r), sin(b) * r, sin(a) * (R + cos(b) * r)]; }, (u, v) => { const a = v * TAU; return [cos(a) * R, 0, sin(a) * R]; })];
/** A shape cut out and given thickness along x: pts are [z, y], going round. */
export const loaf = (pts, len, caps = true) => { const n = pts.length, c = curve([...pts, pts[0]]), m = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]); let per = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % n]; per += hypot(p[0] - q[0], p[1] - q[1]); }); const out = [patch(4, n * 4, len, per, (u, v) => { const [z, y] = c(v); return [(u - 0.5) * len, y, z]; }, (u) => [(u - 0.5) * len, m[1], m[0]])]; if (caps) for (const s of [-1, 1]) out.push(patch(3, n * 4, 0.4, per * 0.6, (u, v) => { const [z, y] = c(v), k = 0.01 + u * 0.99; return [s * (len / 2 + 0.03 * (1 - k * k)), m[1] + (y - m[1]) * k, m[0] + (z - m[0]) * k]; }, () => [0, m[1], m[0]])); return out; };
export const sheet = (w, h, bend = 0) => [patch(6, 6, w, h, (u, v) => [(u - 0.5) * w, (1 - v) * h, bend * sin(u * PI * 2) * v], () => [0, h / 2, -9]), patch(6, 6, w, h, (u, v) => [(u - 0.5) * w, (1 - v) * h, bend * sin(u * PI * 2) * v - 0.012], () => [0, h / 2, 9])];

const rgb = new Map();
/** Several shapes in one, each with its own wool. Kept as plain lists, so that the menus can draw them flat too. */
export class Knit {
  constructor(THREE) { this.THREE = THREE; this.P = []; this.N = []; this.U = []; this.C = []; this.T = []; this.I = []; this.F = []; }
  col(c) { let v = rgb.get(c); if (!v) { const k = new this.THREE.Color(c); rgb.set(c, (v = [k.r, k.g, k.b])); } return v; }
  /** at, rot (x then y then z, in radians), size; c the wool, c2 the pattern's; s stitches in a unit; glow at night; dye 1 for the parts that take a tint. */
  add(shape, c, { at = [0, 0, 0], rot = [0, 0, 0], size = 1, c2 = c, motif = 0, glow = 0, dye = 0, s = 10 } = {}) {
    const { THREE } = this, m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), Array.isArray(size) ? new THREE.Vector3(...size) : new THREE.Vector3(size, size, size)), nm = new THREE.Matrix3().getNormalMatrix(m), p = new THREE.Vector3(), a = this.col(c), b = this.col(c2);
    for (const g of shape) {
      const base = this.P.length / 3, { nu, nv, f, mid } = g, lu = max(1, round(g.lu * s)), lv = g.lv * s * 1.15, e = 0.004; let turn = 0;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, q = f(u, v), vv = min(1 - e, max(e, v)); let n = cross(sub(f(u + e, vv), f(u - e, vv)), sub(f(u, vv + e), f(u, vv - e))); const l = hypot(...n) || 1; n = n.map((x) => x / l); const s2 = dot3(n, sub(q, mid(u, v))); turn += s2; n.push(s2);
        p.set(...q).applyMatrix4(m); this.P.push(p.x, p.y, p.z); this.N.push(n[0], n[1], n[2]); this.U.push(u * lu, (1 - v) * lv); this.C.push(...a); this.T.push(...b); this.F.push(motif, glow, dye);
      }
      const sg = turn < 0 ? -1 : 1; for (let k = base; k < this.P.length / 3; k++) { p.set(this.N[k * 3] * sg, this.N[k * 3 + 1] * sg, this.N[k * 3 + 2] * sg).applyMatrix3(nm).normalize(); this.N[k * 3] = p.x; this.N[k * 3 + 1] = p.y; this.N[k * 3 + 2] = p.z; }
      const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = base + i + j * w; if (sg > 0) this.I.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); else this.I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); }
    }
    return this;
  }
  done() { const { THREE } = this, g = new THREE.BufferGeometry(), put = (k, l, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(l), n)); put('position', this.P, 3); put('normal', this.N, 3); put('uv', this.U, 2); put('color', this.C, 3); put('tone', this.T, 3); put('info', this.F, 3); g.setIndex(this.I); g.computeBoundingSphere(); g.flat = this; return g; }
}

/** A small picture of a shape for the cards and letters, stitch by stitch, lit from the left. No graphics card needed. */
export function flatPicture(env, geo, px, { yaw = -0.6, pitch = 0.5, fill = 0.92, tint = [0.8, 0.35, 0.28] } = {}) {
  const h = (SH ??= heights()), S = px * 2, { P, N, U, C, T, I, F } = geo.flat, n = P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch); let l = 9, r = -9, t = 9, b = -9;
  for (let i = 0; i < n; i++) { const a = P[i * 3] * cy + P[i * 3 + 2] * sy, d = -P[i * 3] * sy + P[i * 3 + 2] * cy, y = P[i * 3 + 1]; X[i] = a; Y[i] = -(y * cp - d * sp); Z[i] = y * sp + d * cp; l = min(l, a); r = max(r, a); t = min(t, Y[i]); b = max(b, Y[i]); }
  const k = (S * fill) / max(r - l, b - t), ox = S / 2 - ((l + r) / 2) * k, oy = S / 2 - ((t + b) / 2) * k, D = new Float32Array(S * S).fill(-1e9), out = new Float32Array(S * S * 4), L = [-0.5, 0.72, 0.5]; for (let i = 0; i < n; i++) { X[i] = ox + X[i] * k; Y[i] = oy + Y[i] * k; }
  for (let i = 0; i < I.length; i += 3) {
    const p = I[i], q = I[i + 1], s = I[i + 2], area = (X[q] - X[p]) * (Y[s] - Y[p]) - (X[s] - X[p]) * (Y[q] - Y[p]); if (area > -1e-6) continue; const mo = MOTIFS[F[p * 3]], glow = F[p * 3 + 1], dye = F[p * 3 + 2];
    for (let y = max(0, floor(min(Y[p], Y[q], Y[s]))); y <= min(S - 1, max(Y[p], Y[q], Y[s])); y++) for (let x = max(0, floor(min(X[p], X[q], X[s]))); x <= min(S - 1, max(X[p], X[q], X[s])); x++) {
      const w1 = ((x - X[p]) * (Y[s] - Y[p]) - (X[s] - X[p]) * (y - Y[p])) / area, w2 = ((X[q] - X[p]) * (y - Y[p]) - (x - X[p]) * (Y[q] - Y[p])) / area, w0 = 1 - w1 - w2; if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue; const z = Z[p] * w0 + Z[q] * w1 + Z[s] * w2, o = x + y * S; if (z <= D[o]) continue; D[o] = z;
      const g = (A, m, c) => A[p * m + c] * w0 + A[q * m + c] * w1 + A[s * m + c] * w2, u = g(U, 2, 0), v = g(U, 2, 1), on = F[p * 3] && mo[((floor(v) % 8) + 8) % 8][((floor(u) % 8) + 8) % 8] === 'X', nx = g(N, 3, 0), ny = g(N, 3, 1), nz = g(N, 3, 2), a = nx * cy + nz * sy, d = -nx * sy + nz * cy;
      const st = 0.56 + 0.56 * h[(((floor(u * 32) % 256) + 256) % 256) + (((floor(v * 32) % 256) + 256) % 256) * 256], lit = (0.66 + 0.62 * max(-0.4, a * L[0] + ny * L[1] + d * L[2])) * st + glow * 0.25; for (let c = 0; c < 3; c++) { let e = on ? g(T, 3, c) : C[p * 3 + c] * (1 - dye) + tint[c] * dye; e *= lit; out[o * 4 + c] = e; } out[o * 4 + 3] = 1;
    }
  }
  const c = env.document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), im = x.createImageData(px, px), to = (v) => 255 * min(1, v <= 0.0031 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) { let e = [0, 0, 0, 0]; for (const o of [0, 1, S, S + 1]) for (let m = 0; m < 4; m++) e[m] += out[(i * 2 + j * 2 * S + o) * 4 + m]; const o = (i + j * px) * 4; if (e[3]) { for (let m = 0; m < 3; m++) im.data[o + m] = to(e[m] / e[3]); im.data[o + 3] = (e[3] / 4) * 255; } }
  x.putImageData(im, 0, 0); return c;
}
