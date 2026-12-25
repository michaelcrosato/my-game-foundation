// Shapes: everything on the plain, made of smooth bodies joined into one mesh a kind, and flocks that draw many at once.
import { W, H, GW, GH, landOf } from './levels.js';

let THREE, TSL, M4, V3;
export function useThree(stage) { THREE = stage.THREE; TSL = stage.TSL; M4 = THREE.Matrix4; V3 = THREE.Vector3; }

/** A steady dice for things that stand about. */
export const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const hexes = new Map();
export const rgb = (h) => { if (!hexes.has(h)) { const c = new THREE.Color(h); hexes.set(h, [c.r, c.g, c.b]); } return hexes.get(h); };

/** Joins parts into one geometry with a colour and a mask (0 to 1, for what glows). Part: [geometry, colour, { at, turn, size, mask, top }] */
export function join(parts) {
  const pos = [], nor = [], col = [], mask = [], v = new V3(), m = new M4(), q = new THREE.Quaternion(), e = new THREE.Euler(), N = new THREE.Matrix3();
  for (const [geo, hex, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, mask: k = 0, top = null, bend = null } = {}] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, S = Array.isArray(size) ? size : [size, size, size], A = rgb(hex), B = top ? rgb(top) : A;
    m.compose(new V3(...at), q.setFromEuler(e.set(...turn)), new V3(...S)); N.getNormalMatrix(m);
    g.computeBoundingBox(); const lo = g.boundingBox.min.y, hi = g.boundingBox.max.y;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const t = Math.max(0, Math.min(1, (v.y - lo) / (hi - lo || 1))); if (bend) bend(v); v.applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z);
      col.push(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); mask.push(typeof k === 'function' ? k(P.getX(i), P.getY(i), P.getZ(i)) : k);
    }
  }
  const out = new THREE.BufferGeometry(), set = (n, a, s) => out.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
  set('position', pos, 3); set('normal', nor, 3); set('color', col, 3); set('mask', mask, 1); return out;
}
export const ball = (r = 1, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
export const rod = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n, 3);
/** A lump: a ball pushed about, smooth. */
export function lump(r, rough, seed, detail = 3, flat = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, v = new V3(), d = dice(seed), waves = Array.from({ length: 7 }, () => [d() * 5 - 2.5, d() * 5 - 2.5, d() * 5 - 2.5, d() * 6.3]);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let k = 0; for (const [a, b, c, o] of waves) k += Math.sin(v.x * a + v.y * b + v.z * c + o); v.multiplyScalar(r * (1 + (k / 7) * rough * 2)); P.setXYZ(i, v.x, v.y * flat, v.z); }
  return soften(g);
}
/** Normals shared by corners that stand in the same place, so that a lump is round and not faceted. */
export function soften(g) {
  g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, sum = new Map(), key = (i) => `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i), s = sum.get(k) ?? [0, 0, 0]; s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); sum.set(k, s); }
  for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; N.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
  return g;
}
/** A leaf: long, curved, pointed or round, lying along +x from the origin. */
export function leaf(len, wide, up, droop, round = 0.5) {
  const nx = 7, nz = 4, pos = [], idx = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const t = i / nx, s = (j / nz) * 2 - 1, w = Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06) ** round) * wide; pos.push(t * len, up * Math.sin(t * Math.PI * 0.5) - droop * t * t + Math.abs(s) * w * 0.25, s * w * 0.5); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Many of one shape in one go. tint: r g b and how much of it. */
export class Flock {
  constructor(scene, geo, most, { rough = 0.75, shadow = true, glow = null, sway = 0, both = false, flat = false, mul = false, lit = 0, upright = false } = {}) {
    const { attribute, mix, vec3, positionLocal, time, sin, float, texture, uniform } = TSL;
    this.most = most; this.n = 0; this.tint = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); this.tint.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('tint', this.tint);
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: rough, metalness: 0, side: both ? THREE.DoubleSide : THREE.FrontSide }), tint = attribute('tint', 'vec4'), base = attribute('color', 'vec3');
    if (glow) {                                              // hot things: r is the heat, g a flash, b a number of its own
      const line = texture(glow, positionLocal.xy.mul(0.62).add(positionLocal.zz.mul(vec3(0.31, 0.17, 0).xy)).add(tint.b)).r, m = attribute('mask', 'float');
      mat.colorNode = mix(mix(vec3(0.10, 0.13, 0.19), base, tint.r), vec3(1, 1, 1), tint.g.mul(0.75));
      const hot = mix(vec3(1.0, 0.13, 0.01), vec3(1.0, 0.62, 0.12), line);
      mat.emissiveNode = hot.mul(m.min(1).mul(line).add(m.sub(1).max(0))).mul(tint.r).mul(2.6);
    } else mat.colorNode = mul ? base.mul(tint.rgb) : mix(base, tint.rgb, tint.a);
    if (upright) mat.normalNode = TSL.transformNormalToView(vec3(0, 1, 0));
    if (lit) mat.emissiveNode = mat.colorNode.mul(lit);
    if (sway) { const k = positionLocal.y.max(0).mul(sway), at = tint.a.mul(0).add(TSL.instanceIndex.toFloat().mul(1.7)); mat.positionNode = positionLocal.add(vec3(sin(time.mul(1.9).add(at)).mul(k), 0, sin(time.mul(1.4).add(at)).mul(k).mul(0.6))); }
    this.mesh = new THREE.InstancedMesh(geo, mat, most); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = !flat; this.mesh.count = 0; scene.add(this.mesh);
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  start() { this.n = 0; }
  /** Adds one: place, turn, size, tint. */
  add(x, y, z, ry, sx, sy = sx, sz = sx, r = 0, g = 0, b = 0, a = 0, rx = 0, rz = 0) {
    if (this.n >= this.most) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); this.mesh.setMatrixAt(this.n, o.matrix); this.tint.setXYZW(this.n, r, g, b, a); this.n++;
  }
  done() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.tint.needsUpdate = true; this.mesh.visible = this.n > 0; }
}

/** A tile of cracks: r the lines, g a tone for each plate, b grain. sides 0 for mud, 1 for the honeycomb of a salt pan. */
export function crackTile(size, cells, comb, seed) {
  const d = dice(seed), pts = [], data = new Uint8Array(size * size * 4), step = size / cells;
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) { const k = comb ? 0.16 : 0.86; pts.push([(i + 0.5 + (comb && j % 2 ? 0.5 : 0) + (d() - 0.5) * k) * step, (j + 0.5 + (d() - 0.5) * k) * step, d()]); }
  const wrap = (v) => v - Math.round(v / size) * size, soft = Array.from({ length: 64 * 64 }, () => d());
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let a = 1e9, b = 1e9, tone = 0; const ci = Math.floor(x / step), cj = Math.floor(y / step), wx = x + Math.sin(y * 0.11) * (comb ? 0.6 : 2.2), wy = y + Math.sin(x * 0.13 + 1) * (comb ? 0.6 : 2.2);
    for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const s = pts[((cj + q + cells) % cells) * cells + ((ci + p + cells) % cells)], r = Math.hypot(wrap(s[0] - wx), wrap(s[1] - wy)); if (r < a) { b = a; a = r; tone = s[2]; } else if (r < b) b = r; }
    const i = (y * size + x) * 4, e = (b - a) / step, line = 1 - Math.min(1, Math.max(0, (e - 0.02) / (comb ? 0.12 : 0.09)));
    const u = (x / size) * 32, v = (y / size) * 32, n = (o) => { const X = (u * o) | 0, Y = (v * o) | 0, fx = u * o - X, fy = v * o - Y, at = (p, q) => soft[((Y + q) % (32 * o) % 64) * 64 + ((X + p) % (32 * o) % 64)]; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (at(0, 0) * (1 - sx) + at(1, 0) * sx) * (1 - sy) + (at(0, 1) * (1 - sx) + at(1, 1) * sx) * sy; };
    data[i] = line * 255; data[i + 1] = tone * 255; data[i + 2] = (n(0.25) * 0.55 + n(1) * 0.3 + n(2) * 0.15) * 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** How far every place is from the trail and the puddle, fine enough for clean edges: r trail, g puddle. 0.5 is 2 and 4 units away. */
export function trailMap(level) {
  const land = landOf(level), k = 6, w = W * k, h = H * k, data = new Uint8Array(w * h * 4), pts = land.trails.flatMap((t) => t.pts.filter((_, i) => i % 2 === 0)), far = 3;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + 0.5) / k, Y = (y + 0.5) / k; let d = far * far; for (const p of pts) { const a = p[0] - X, b = p[1] - Y, q = a * a + b * b; if (q < d) d = q; } const i = (y * w + x) * 4; data[i] = (Math.sqrt(d) / far) * 255; data[i + 1] = Math.min(1, Math.hypot(X - land.pond.x, Y - land.pond.y) / 6) * 255; data[i + 3] = 255; }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function fieldMap() { const t = new THREE.DataTexture(new Uint8Array(GW * GH * 4), GW, GH, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

/** A bent pipe that is made anew each frame: trunk, tail, water. */
export class Pipe {
  constructor(parent, material, rings, sides) {
    this.rings = rings; this.sides = sides; const n = rings * sides, idx = [], g = (this.geo = new THREE.BufferGeometry());
    this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.q = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.p.setUsage(THREE.DynamicDrawUsage); this.q.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + ((j + 1) % sides); idx.push(a, a + sides, b, b, a + sides, b + sides); }
    const cap = (i, flip) => { for (let j = 1; j < sides - 1; j++) idx.push(i, i + (flip ? j + 1 : j), i + (flip ? j : j + 1)); }; cap(0, false); cap((rings - 1) * sides, true);
    g.setAttribute('position', this.p); g.setAttribute('normal', this.q); g.setIndex(idx); this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; parent.add(this.mesh);
    this.a = new V3(); this.b = new V3(); this.c = new V3(); this.d = new V3();
  }
  /** points: list of [x, y, z, radius], one for each ring */
  set(pts) {
    const { a, b, c, d, sides, rings } = this;
    for (let i = 0; i < rings; i++) {
      const o = pts[i], s = pts[Math.max(0, i - 1)], e = pts[Math.min(rings - 1, i + 1)]; a.set(e[0] - s[0], e[1] - s[1], e[2] - s[2]); if (a.lengthSq() < 1e-8) a.set(1, 0, 0); a.normalize();
      if (!i) { b.set(0, 1, 0); if (Math.abs(a.y) > 0.9) b.set(1, 0, 0); c.crossVectors(b, a).normalize(); } else { c.addScaledVector(a, -c.dot(a)); if (c.lengthSq() < 1e-6) c.set(a.y, a.z, a.x).addScaledVector(a, -c.dot(a)); c.normalize(); } d.crossVectors(a, c);
      for (let j = 0; j < sides; j++) { const t = (j / sides) * Math.PI * 2, u = Math.cos(t), v = Math.sin(t), nx = c.x * u + d.x * v, ny = c.y * u + d.y * v, nz = c.z * u + d.z * v, k = i * sides + j; this.p.setXYZ(k, o[0] + nx * o[3], o[1] + ny * o[3], o[2] + nz * o[3]); this.q.setXYZ(k, nx, ny, nz); }
    }
    this.p.needsUpdate = true; this.q.needsUpdate = true;
  }
}

/** The elephant. Looks along +x. pose() moves her. */
export function elephant(skin, light, cloth, trim) {
  const root = new THREE.Group(), body = new THREE.Group(), std = (c, o = {}) => { const m = new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.52, ...o }); return m; };
  const S = std(skin), Lt = std(light), C = std(cloth, { roughness: 0.8, side: THREE.DoubleSide }), T = std(trim, { roughness: 0.7 }), K = std('#2a1030', { roughness: 0.25 }), Wt = std('#ffffff', { roughness: 0.3 });
  const put = (g, m, p, at, size = [1, 1, 1], turn = [0, 0, 0]) => { const x = new THREE.Mesh(g, m); x.position.set(...at); x.scale.set(...size); x.rotation.set(...turn); x.castShadow = true; x.receiveShadow = true; p.add(x); return x; };
  root.add(body);
  put(ball(0.5, 24, 16), S, body, [0, 0, 0], [1.28, 1.02, 1.04]); put(ball(0.4, 18, 12), S, body, [-0.3, 0.03, 0], [1, 1.08, 1.08]); put(ball(0.42, 18, 12), Lt, body, [0.02, -0.12, 0], [1.3, 1, 1.02]);
  // the cloth: a piece of a slightly bigger ball, with a hem and tassels
  const back = new THREE.SphereGeometry(0.545, 26, 10, 0, Math.PI * 2, 0, 1.02); put(back, C, body, [-0.06, -0.01, 0], [1.08, 1.03, 1.06]);
  put(new THREE.TorusGeometry(0.466, 0.035, 8, 30), T, body, [-0.06, 0.285, 0], [1.08, 1.06, 1], [Math.PI / 2, 0, 0]); put(new THREE.TorusGeometry(0.2, 0.03, 8, 22), T, body, [-0.06, 0.52, 0], [1.1, 1.1, 1], [Math.PI / 2, 0, 0]); put(ball(0.075, 10, 8), T, body, [-0.06, 0.555, 0], [1, 0.6, 1]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; put(ball(0.05, 8, 6), T, body, [-0.06 + Math.cos(a) * 0.505, 0.22, Math.sin(a) * 0.5], [1, 1.5, 1]); }
  const head = new THREE.Group(); head.position.set(0.58, 0.3, 0); body.add(head);
  put(ball(0.36, 22, 16), S, head, [0.05, 0.02, 0], [1, 1.02, 0.98]); put(ball(0.2, 14, 10), S, head, [0.02, 0.24, 0.1], [1, 0.85, 1]); put(ball(0.2, 14, 10), S, head, [0.02, 0.24, -0.1], [1, 0.85, 1]);
  for (const s of [1, -1]) { put(ball(0.082, 12, 10), Wt, head, [0.31, 0.12, 0.19 * s]); put(ball(0.05, 10, 8), K, head, [0.365, 0.13, 0.205 * s]); put(ball(0.09, 10, 8), Lt, head, [0.3, -0.07, 0.24 * s], [0.7, 0.6, 0.6]); put(ball(0.05, 8, 8), Wt, head, [0.34, -0.17, 0.17 * s], [2, 0.8, 0.8], [0, -0.25 * s, -0.5]); }
  for (let i = 0; i < 4; i++) put(rod(0.004, 0.03, 0.24, 6), K, head, [-0.02 - i * 0.045, 0.42, (i % 2 - 0.5) * 0.09], [1, 1, 1], [(i % 2 - 0.5) * 0.9, 0, 0.3 + i * 0.12]);
  const ears = [1, -1].map((s) => { const e = new THREE.Group(); e.position.set(0.0, 0.1, 0.26 * s); head.add(e); put(ball(0.4, 20, 12), S, e, [-0.14, 0.0, 0.3 * s], [0.95, 1.02, 0.13], [0.25 * s, 0, 0]); put(ball(0.31, 18, 10), Lt, e, [-0.11, 0.0, 0.325 * s], [0.95, 1.02, 0.13], [0.25 * s, 0, 0]); return e; });
  const legs = [[0.3, 0.27], [0.3, -0.27], [-0.34, 0.27], [-0.34, -0.27]].map(([x, z]) => { const l = new THREE.Group(); l.position.set(x, -0.2, z); body.add(l); put(rod(0.165, 0.175, 0.42, 14), S, l, [0, -0.2, 0]); for (let i = -1; i < 2; i++) put(ball(0.045, 8, 6), Lt, l, [0.15, -0.37, i * 0.08], [0.7, 1, 1]); return l; });
  const trunk = new Pipe(head, S, 12, 10), tail = new Pipe(body, S, 6, 6); trunk.mesh.castShadow = true; tail.mesh.castShadow = true; const tuft = put(ball(0.07, 8, 8), K, body, [-0.9, -0.1, 0], [1, 1.4, 1]);
  const swing = { x: 0, y: 0, vx: 0, vy: 0 };
  return {
    root, body, head, ears, legs, tip: new V3(), skin: S,
    /** o: gait (distance run), speed 0 to 1, slide 0 to 1, spray 0 to 1, turn (how far she looks to a side), t, dt, lift 0 to 1 trunk up */
    pose({ gait, speed, slide, spray, turn, t, dt, lift = 0, sad = 0 }) {
      const w = gait * 3.4, bob = Math.abs(Math.sin(w)) * 0.09 * speed;
      body.position.y = 0.66 - slide * 0.27 + bob - sad * 0.1; body.rotation.z = slide * -0.02 + Math.sin(w * 2) * 0.03 * speed; body.rotation.x = Math.sin(w) * 0.07 * speed * (1 - slide);
      legs.forEach((l, i) => { const s = i % 2 ? 1 : -1, front = i < 2; l.rotation.z = Math.sin(w + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.75 * speed * (1 - slide) + slide * (front ? 1.35 : -1.35); l.rotation.x = slide * s * 0.55; });
      head.rotation.y = turn * 0.7; head.rotation.z = slide * 0.35 + Math.sin(t * 1.7) * 0.03 + spray * 0.1 - sad * 0.35 + lift * 0.25; head.position.y = 0.3 + Math.sin(w + 0.6) * 0.03 * speed;
      const flap = Math.sin(t * 2.3) * 0.16 + Math.sin(w) * 0.32 * speed + slide * 0.7 + spray * (0.15 + Math.sin(t * 34) * 0.07); ears[0].rotation.y = -0.35 - flap; ears[1].rotation.y = 0.35 + flap; ears[0].rotation.x = -slide * 0.35 + sad * 0.4; ears[1].rotation.x = slide * 0.35 - sad * 0.4;
      swing.vx += ((-speed * 0.5 + Math.sin(w) * 0.22 * speed) * 60 - swing.x * 60 - swing.vx * 7) * dt; swing.x += swing.vx * dt;
      const out = Math.max(spray, slide * 0.85, lift), pts = [];
      let x = 0.3, y = -0.06, a = -0.5 + out * 0.6 + lift * 0.4; const len = (0.74 + spray * 0.12) / 11;
      for (let i = 0; i < 12; i++) { const k = i / 11; pts.push([x, y, Math.sin(k * 2 + t * 1.3) * 0.03 * (1 - out) + (1 - out) * k * k * swing.x * 0.12, (0.135 - k * 0.06 + (k > 0.9 ? 0.015 : 0)) * (1 + spray * Math.sin(k * 14 - t * 30) * 0.09)]); const hang = -1.45 + (k > 0.55 ? (k - 0.55) * 4.2 : 0) + swing.x * 0.5; a += ((1 - out) * (hang - a) + out * ((slide > 0.5 && spray < 0.3 ? 1.1 : 0.06) + lift * 1.15 - a)) * 0.34; x += Math.cos(a) * len; y += Math.sin(a) * len; }
      trunk.set(pts); const e = pts[11]; this.tip.set(e[0], e[1], e[2]);
      const tp = []; for (let i = 0; i < 6; i++) { const k = i / 5; tp.push([-0.6 - k * 0.26, 0.08 - k * k * 0.26 + slide * k * 0.4, Math.sin(t * 5 + k * 2) * 0.1 * k * (0.5 + speed), 0.035 - k * 0.012]); } tail.set(tp); tuft.position.set(tp[5][0] - 0.02, tp[5][1] - 0.04, tp[5][2]);
    },
  };
}

// ---- hot things ----
const eye = (x, y, z, r) => [[ball(r, 10, 8), '#fff3d6', { at: [x, y, z] }], [ball(r * 0.55, 8, 6), '#1a0a10', { at: [x + r * 0.62, y + r * 0.1, z] }]];
export const hotShapes = () => ({
  coal: join([[lump(0.42, 0.13, 5, 3), '#241d24', { at: [0, 0.5, 0], mask: 1 }], ...eye(0.33, 0.62, 0.15, 0.1), ...eye(0.33, 0.62, -0.15, 0.1), ...[0.17, -0.17].map((z) => [ball(0.13, 8, 6), '#17121a', { at: [0.05, 0.08, z], size: [1.3, 0.7, 1] }])]),
  spark: join([[lump(0.26, 0.08, 9, 2), '#2a1a20', { at: [0, 0.33, 0], mask: 1 }], [ball(0.17, 10, 8), '#ff7a18', { at: [-0.1, 0.62, 0], size: [0.8, 1.5, 0.8], turn: [0, 0, 0.5], mask: 1.5 }], [ball(0.09, 8, 6), '#ffd34a', { at: [-0.2, 0.86, 0], size: [0.7, 1.5, 0.7], turn: [0, 0, 0.7], mask: 1.8 }], ...eye(0.2, 0.42, 0.1, 0.075), ...eye(0.2, 0.42, -0.1, 0.075), ...[0.11, -0.11].map((z) => [ball(0.08, 6, 5), '#17121a', { at: [0.03, 0.05, z] }])]),
  clinker: join([[lump(0.8, 0.2, 21, 3), '#2c2630', { at: [0, 0.85, 0], mask: 1 }], [lump(0.3, 0.2, 3, 2), '#3a323c', { at: [-0.2, 1.52, 0.3], mask: 1 }], [lump(0.36, 0.2, 4, 2), '#3a323c', { at: [-0.35, 1.38, -0.34], mask: 1 }], ...eye(0.72, 1.05, 0.24, 0.13), ...eye(0.72, 1.05, -0.24, 0.13), [ball(0.2, 10, 6), '#120a10', { at: [0.7, 0.66, 0], size: [0.5, 0.35, 1.5] }], ...[0.36, -0.36].map((z) => [ball(0.26, 8, 6), '#17121a', { at: [0.08, 0.14, z], size: [1.3, 0.7, 1] }])]),
  moth: join([[ball(0.18, 12, 9), '#3a1a38', { at: [0, 0, 0], size: [1.6, 1, 1], mask: 0.8 }], [ball(0.12, 10, 8), '#5a2350', { at: [-0.26, 0, 0], size: [1.5, 0.9, 0.9], mask: 1 }], ...eye(0.22, 0.06, 0.08, 0.065), ...eye(0.22, 0.06, -0.08, 0.065)]),
  wing: join([[ball(1, 16, 8), '#5a2350', { at: [0.36, 0, 0.05], size: [0.38, 0.035, 0.27], mask: (x) => 0.35 + Math.max(0, x - 0.5) * 2.4 }], [ball(1, 14, 8), '#7a2f5a', { at: [0.26, -0.02, -0.24], size: [0.26, 0.03, 0.2], mask: 0.4 }], [ball(1, 10, 6), '#ffb04a', { at: [0.44, 0.035, 0.06], size: [0.11, 0.02, 0.1], mask: 1.5 }]]),
  leech: join([...[0, 1, 2, 3].map((i) => [ball(0.3 - i * 0.05, 12, 9), i % 2 ? '#4a1838' : '#2e1230', { at: [0.18 - i * 0.24, 0.3 - i * 0.05, 0], size: [0.9, 1, 1.05], mask: 0.5 }]), ...eye(0.38, 0.5, 0.13, 0.09), ...eye(0.38, 0.5, -0.13, 0.09), [rod(0.03, 0.07, 0.34, 8), '#ff5a3a', { at: [0.52, 0.28, 0], turn: [0, 0, -1.9], mask: 1.3 }]]),
  furnace: join([[new THREE.CylinderGeometry(0.98, 1.12, 1.7, 28, 4), '#2b2a33', { at: [0, 1.35, 0], mask: 0.35 }], [ball(0.98, 26, 12), '#34323c', { at: [0, 2.2, 0], size: [1, 0.42, 1], mask: 0.5 }], [rod(0.24, 0.3, 1.1, 16), '#24232b', { at: [-0.35, 2.95, 0] }], [new THREE.TorusGeometry(0.27, 0.07, 8, 18), '#4a4652', { at: [-0.35, 3.46, 0], turn: [Math.PI / 2, 0, 0] }], ...[0.55, 2.16].map((y) => [new THREE.TorusGeometry(1.06, 0.09, 8, 30), '#4a4652', { at: [0, y, 0], turn: [Math.PI / 2, 0, 0] }]), [new THREE.CylinderGeometry(0.56, 0.56, 0.2, 24), '#ff8a20', { at: [0.96, 1.3, 0], turn: [0, 0, Math.PI / 2], mask: 2 }], ...eye(0.93, 2.2, 0.32, 0.17), ...eye(0.93, 2.2, -0.32, 0.17), ...[[0.6, 0.6], [0.6, -0.6], [-0.6, 0.6], [-0.6, -0.6]].map(([x, z]) => [rod(0.14, 0.2, 0.6, 10), '#24232b', { at: [x, 0.28, z] }])]),
  door: join([[new THREE.CylinderGeometry(0.62, 0.62, 0.14, 24), '#4a4652', { at: [0, 0, 0.62], turn: [0, 0, Math.PI / 2] }], [new THREE.TorusGeometry(0.3, 0.05, 8, 16), '#8a8494', { at: [0.1, 0, 0.62], turn: [0, Math.PI / 2, 0] }]]),
});

// ---- plants, a size of about one ----
const G1 = '#2f8f3a', G2 = '#57b83c', G3 = '#1f6e3a';
export function plantShapes() {
  const d = dice(77), berries = [], bush = [];
  for (const [x, y, z, r] of [[0, 0.5, 0, 0.42], [0.3, 0.36, 0.12, 0.3], [-0.28, 0.38, 0.16, 0.31], [0.05, 0.36, -0.32, 0.31], [-0.05, 0.34, 0.36, 0.28], [0, 0.82, 0, 0.27]]) bush.push([lump(r, 0.07, Math.round(r * 99), 2), G3, { at: [x, y, z], top: G2 }]);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, b = 0.28 + (i % 5) * 0.16; berries.push([ball(0.105, 10, 8), i % 3 ? '#e0245e' : '#ff5b86', { at: [Math.cos(a) * 0.47 * Math.sqrt(1.1 - b * 0.7), b + 0.08, Math.sin(a) * 0.47 * Math.sqrt(1.1 - b * 0.7)] }]); }
  const rosette = [], n = 7; for (let i = 0; i < n; i++) rosette.push([leaf(0.72, 0.4, 0.26, 0.24, 0.7), G3, { turn: [0, (i / n) * 6.283, 0], at: [0, 0.05, 0], top: G2 }]);
  const stripes = (r, at) => { const g = ball(r, 26, 14), parts = [[g, '#3f9a3c', { at, turn: [0, 0, 0.35] }]]; return parts; };
  const slapLeaf = leaf(1.35, 0.95, 0.35, 0.12, 0.62);
  const crown = [[ball(0.2, 12, 9), '#ffd84a', { at: [0, 1.34, 0], top: '#fff2a0' }]]; for (let i = 0; i < 11; i++) crown.push([leaf(i % 2 ? 1.0 : 0.78, 0.34, i % 2 ? 0.34 : 0.55, i % 2 ? 0.72 : 0.5, 0.6), '#0f9a7a', { at: [0, 1.24, 0], turn: [0, i * 0.571, 0], top: '#6ff0b8' }]);
  return {
    berry: join([...bush, ...berries]),
    melon: join([...rosette, [rod(0.05, 0.1, 0.5, 8), G1, { at: [0, 0.25, 0] }]]),
    arm: join([[rod(0.05, 0.075, 0.75, 8), G1, { at: [0, 0.36, 0], top: G2 }], [leaf(0.35, 0.26, 0.1, 0.05), G2, { at: [0, 0.6, 0], turn: [0, 2, 0] }], [leaf(0.35, 0.26, 0.1, 0.05), G2, { at: [0, 0.6, 0], turn: [0, 4.4, 0] }]]),
    fruit: melonShape(0.4),
    slap: join([[rod(0.12, 0.2, 0.62, 12), G1, { at: [0, 0.3, 0], top: G2 }], ...[0, 1, 2, 3].map((i) => [leaf(0.5, 0.3, 0.12, 0.18), G3, { turn: [0, i * 1.57 + 0.4, 0], at: [0, 0.05, 0], top: G2 }])]),
    paddle: join([[slapLeaf, '#2fa14a', { at: [0.02, 0.0, 0], top: '#a5e05a' }], [rod(0.03, 0.075, 1.15, 8), '#ffd24a', { at: [0.58, 0.16, 0], turn: [0, 0, -1.4] }]]),
    fountain: join([[new THREE.LatheGeometry([[0.34, 0], [0.42, 0.12], [0.46, 0.4], [0.4, 0.72], [0.24, 1.0], [0.2, 1.15], [0.26, 1.26], [0.12, 1.3]].map(([x, y]) => new THREE.Vector2(x, y)), 20), '#b98aa8', { top: '#ecc4cc' }], ...crown]),
  };
}
export function melonShape(r) { const g = ball(r, 28, 16), P = g.attributes.position, out = join([[g, '#3f9a3c']]), c = out.attributes.color, p = out.attributes.position; void P; const A = rgb('#1f6b34'), B = rgb('#8fd45a'); for (let i = 0; i < c.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.sin(a * 7 + Math.sin(p.getY(i) * 14) * 0.5) > 0.1 ? A : B; c.setXYZ(i, ...k); } return out; }

// ---- things that stand about ----
export function treeShapes() {
  const limb = (a, b, r1, r2) => { const A = new V3(...a), B = new V3(...b), len = A.distanceTo(B), g = rod(r2, r1, len, 8), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(q); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
  const bark = '#6b4636', pads = [[0, 3.1, 0, 1.7], [1.5, 2.8, 0.4, 1.15], [-1.4, 2.75, -0.3, 1.2], [0.3, 2.85, 1.2, 1.05], [-0.2, 3.35, -0.9, 1.1]];
  const stack = (seed, sizes) => { const out = []; let y = 0; sizes.forEach(([r, h], i) => { const g = lump(1, 0.1, seed + i, 3); out.push([g, i % 2 ? '#c2502f' : '#99331f', { at: [(i % 2 - 0.5) * 0.2, y + h * 0.5, 0], size: [r, h * 0.68, r * 0.9], top: i % 2 ? '#e07a48' : '#c4502e' }]); y += h; }); return join(out); };
  return {
    acacia: join([[limb([0, 0, 0], [0.12, 1.5, 0], 0.22, 0.14), bark], [limb([0.12, 1.4, 0], [1.3, 2.7, 0.3], 0.12, 0.05), bark], [limb([0.12, 1.4, 0], [-1.2, 2.7, -0.2], 0.12, 0.05), bark], [limb([0.12, 1.4, 0], [0.2, 2.9, 0.9], 0.1, 0.05), bark], ...pads.map(([x, y, z, r], i) => [lump(r, 0.08, i + 40, 3, 0.26), '#4c7a2c', { at: [x, y, z], top: '#9cbf4a' }])]),
    snag: join([[limb([0, 0, 0], [0.1, 1.3, 0], 0.17, 0.1), '#d9cdd6'], [limb([0.1, 1.2, 0], [0.9, 2.2, 0.2], 0.09, 0.025), '#efe6ea'], [limb([0.1, 1.2, 0], [-0.6, 2.4, -0.1], 0.08, 0.02), '#efe6ea'], [limb([0.5, 1.7, 0.1], [0.6, 2.5, -0.2], 0.05, 0.015), '#efe6ea'], [limb([-0.25, 1.8, 0], [-0.9, 2.1, 0.3], 0.045, 0.015), '#efe6ea']]),
    baobab: join([[new THREE.LatheGeometry([[0.95, 0], [0.8, 0.3], [0.82, 1.2], [0.7, 2.2], [0.42, 2.7], [0.1, 2.85]].map(([x, y]) => new THREE.Vector2(x, y)), 18), '#7a4a4a', { top: '#b5786a' }], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05; return [limb([Math.cos(a) * 0.3, 2.4, Math.sin(a) * 0.3], [Math.cos(a) * 1.25, 3.3 + (i % 2) * 0.3, Math.sin(a) * 1.25], 0.16, 0.05), '#8f5a52']; }), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05; return [lump(0.52, 0.12, i + 60, 2, 0.6), '#1f5a3c', { at: [Math.cos(a) * 1.35, 3.45 + (i % 2) * 0.3, Math.sin(a) * 1.35], top: '#4f9a4c' }]; })]),
    butte: stack(11, [[1.9, 1.3], [1.6, 1.1], [1.75, 0.7], [1.2, 1], [1.35, 0.5]]),
    boulder: join([[lump(1, 0.16, 31, 3, 0.75), '#8d7a78', { top: '#c9b2a0' }]]),
    termite: join([[lump(0.5, 0.12, 3, 3, 2.6), '#b56a3a', { at: [0, 0.9, 0], top: '#e0a05a' }], [lump(0.36, 0.12, 8, 2, 2.1), '#b56a3a', { at: [0.45, 0.5, 0.1], top: '#e0a05a' }]]),
    bird: join([[ball(0.24, 12, 9), '#ff8fb5', { at: [0, 1.0, 0], size: [1.4, 0.9, 0.85], top: '#ffc4d8' }], [limb([0.26, 1.05, 0], [0.42, 1.5, 0], 0.06, 0.045), '#ff9fc0'], [limb([0.42, 1.5, 0], [0.62, 1.42, 0], 0.045, 0.04), '#ffb0cc'], [ball(0.085, 8, 8), '#ffb0cc', { at: [0.56, 1.5, 0] }], [limb([0.6, 1.47, 0], [0.76, 1.32, 0], 0.045, 0.012), '#2a1a2a'], [limb([0, 0.9, 0.06], [0.03, 0, 0.06], 0.022, 0.018), '#ff6f9f'], [limb([0, 0.9, -0.06], [-0.05, 0.45, -0.06], 0.022, 0.018), '#ff6f9f']]),
    tuft: tuftShape(), flower: flowerShape(),
  };
}
function tuftShape() {
  const parts = [], d = dice(5); for (let i = 0; i < 7; i++) { const g = new THREE.BufferGeometry(), a = i * 0.9 + d(), h = 0.42 + d() * 0.3, w = 0.055, lean = 0.12 + d() * 0.2, c = Math.cos(a), s = Math.sin(a), ox = c * 0.09, oz = s * 0.09, p = [];
    const quad = (y0, y1, w0, w1) => { const X = (y) => ox + c * lean * y * y * 3, Z = (y) => oz + s * lean * y * y * 3; const A = [X(y0) - s * w0, y0, Z(y0) + c * w0], B = [X(y0) + s * w0, y0, Z(y0) - c * w0], C = [X(y1) - s * w1, y1, Z(y1) + c * w1], D = [X(y1) + s * w1, y1, Z(y1) - c * w1]; p.push(...A, ...B, ...C, ...C, ...B, ...D); };
    quad(0, h * 0.5, w, w * 0.9); quad(h * 0.5, h, w * 0.9, 0.004); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)); parts.push([g, '#ffffff', { top: '#ffffff' }]); }
  const out = join(parts), c = out.attributes.color, p = out.attributes.position; for (let i = 0; i < c.count; i++) { const k = Math.min(1, p.getY(i) / 0.6); c.setXYZ(i, 0.62 + k * 0.45, 0.62 + k * 0.45, 0.62 + k * 0.45); } return out;
}
const flowerShape = () => join([...[0, 1, 2, 3, 4].map((i) => [ball(0.1, 8, 6), '#ffffff', { at: [Math.cos(i * 1.257) * 0.11, 0.34, Math.sin(i * 1.257) * 0.11], size: [1, 0.35, 1] }]), [ball(0.06, 8, 6), '#ffd23a', { at: [0, 0.37, 0] }], [rod(0.012, 0.012, 0.34, 5), '#3f8a3a', { at: [0, 0.17, 0] }]]);
