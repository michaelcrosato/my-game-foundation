// The Floating Park: walls of the course, posts, logs, ramps, arches, and what drifts beside it. All of it is lathes of
// welded vinyl, drawn in flocks, and drawn once more upside down for the water to show.
import { INK, swell, tilt } from './bay.js';
import { lie } from './course.js';
import { makeRng } from '../../base/index.js';

/** Turns a line of [along, radius, panel] round an axis. `bend(a)` lifts it off the axis: a banana. */
export function lathe(THREE, line, { round = 18, axis = 'x', lift = null } = {}) {
  const pos = [], nor = [], uvs = [], idx = [], n = line.length;
  for (let i = 0; i < n; i++) { const [a, r, c] = line[i], p = line[Math.max(0, i - 1)], q = line[Math.min(n - 1, i + 1)], da = q[0] - p[0], dr = q[1] - p[1], m = Math.hypot(da, dr) || 1, up = lift ? lift(a) : 0;
    for (let j = 0; j <= round; j++) { const t = (j / round) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t), nr = da / m, na = -dr / m; if (axis === 'x') { pos.push(a, r * y + up, r * x); nor.push(na, nr * y, nr * x); } else { pos.push(r * x, a, r * y); nor.push(nr * x, na, nr * y); } uvs.push((j / round) * Math.PI * 2 * 0.6, c); } }
  const w = round + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < round; j++) { const a = i * w + j, b = a + w; if (axis === 'x') idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); return g;
}
/** A closed sausage: `panels` puffed cells between welds, with round ends. */
function sausage(half, r, panels, fine = 6) { const line = [[-half - r * 0.62, 0.001, 0.2], [-half - r * 0.6, r * 0.3, 0.3], [-half - r * 0.42, r * 0.68, 0.5], [-half - r * 0.16, r * 0.9, 0.8]]; for (let i = 0; i <= panels * fine; i++) { const f = i / fine, e = Math.min(f % 1, 1 - (f % 1)); line.push([-half + (i / (panels * fine)) * half * 2, r * (0.9 + 0.1 * Math.sin(Math.min(1, e * 2.6) * Math.PI / 2)), f + 1]); } const m = panels + 1; line.push([half + r * 0.16, r * 0.9, m + 0.2], [half + r * 0.42, r * 0.68, m + 0.5], [half + r * 0.6, r * 0.3, m + 0.7], [half + r * 0.62, 0.001, m + 0.8]); return line; }

export class Flock {
  constructor(THREE, geo, mat, most, group, under) {
    this.geo = geo.clone(); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3); this.geo.setAttribute('tint', this.tint); this.most = most; this.n = 0;
    this.mesh = new THREE.InstancedMesh(this.geo, mat, most); this.mesh.frustumCulled = false; group.add(this.mesh);
    if (under) { this.twin = new THREE.InstancedMesh(this.geo, mat, most); this.twin.frustumCulled = false; under.add(this.twin); }
  }
  start() { this.n = 0; }
  /** `h` is how high the water is there: the copy under it hangs from that. */
  add(m, c, h = 0) { if (this.n >= this.most) return; m.toArray(this.mesh.instanceMatrix.array, this.n * 16); if (this.twin) { m.toArray(this.twin.instanceMatrix.array, this.n * 16); this.twin.instanceMatrix.array[this.n * 16 + 13] -= 2 * h; } this.tint.array.set(c, this.n * 3); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.tint.needsUpdate = true; if (this.twin) { this.twin.count = this.n; this.twin.instanceMatrix.needsUpdate = true; } }
}

export function makePark(stage, bay) {
  const { THREE, TSL } = stage, { scene } = bay, air = new THREE.Group(), under = new THREE.Group(); under.scale.y = -1; scene.add(air, under);
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, BLUE = rgb(INK.blue), WHITE = rgb('#d5dee3'), LOUD = rgb(INK.loud), SKYB = rgb('#4f8fc4'), PINK = rgb('#d98bb0'), TEAL = rgb('#4aa79c');
  const vin = bay.vinyl(), loud = bay.vinyl({ pucker: 1.2, dirt: 0.6, loud: 0.2 });
  const post = [[-0.7, 0.5, 0.05]]; for (let c = 0; c < 4; c++) for (let i = 0; i <= 7; i++) { const f = i / 7, e = Math.sin(f * Math.PI) ** 0.55; post.push([-0.55 + c * 0.62 + f * 0.62, (0.47 + 0.09 * e) * (1 - c * 0.045), c + 0.5 + f]); } post.push([1.99, 0.33, 4.62], [2.08, 0.2, 4.7], [2.1, 0.09, 4.8], [2.19, 0.085, 4.9], [2.2, 0.001, 4.95]);
  const flocks = {
    tube: new Flock(THREE, lathe(THREE, sausage(2.6, 0.78, 3, 4), { round: 16 }), vin, 260, air, under),
    tubeFar: new Flock(THREE, lathe(THREE, sausage(2.6, 0.78, 3, 1), { round: 9 }), vin, 460, air),
    post: new Flock(THREE, lathe(THREE, post, { axis: 'y', round: 20 }), loud, 90, air, under),
    log: new Flock(THREE, lathe(THREE, sausage(6.0, 0.6, 6, 5), { lift: (a) => 0.55 * (Math.abs(a) / 6.4) ** 4 }), loud, 12, air, under),
    ring: new Flock(THREE, ringOf(THREE, 1, 0.3), vin, 150, air),
    big: new Flock(THREE, lathe(THREE, post, { axis: 'y', round: 20 }), vin, 40, air, under),
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  const put = (f, x, y, z, yaw, pitch, roll, sx, sy, sz, c, h = 0) => { E.set(pitch, yaw, roll); f.add(M.compose(P.set(x, y, z), Q.setFromEuler(E), S.set(sx, sy, sz)), c, h); };
  let course = null, place = null, still = [], extras = [], shown = { from: 0 };

  // what never changes shape is worked out once a course: { s, x, z, yaw, y, r, roll, kind, scale, colour }
  function build(c, at) {
    course = c; place = at; still = []; const rng = makeRng(`park${c.long}${c.things.length}`);
    const add = (s, o) => still.push({ s, sx: 1, sy: 1, sz: 1, pitch: 0, roll: 0, y: 0, kind: 'tube', ...o });
    for (let s = -36; s < c.long - 6; s += 6.05) for (const side of [-1, 1]) { const h = lie(c, Math.max(0, s)).half + 0.6, a = at(s - 3, side * h), b = at(s + 3, side * h), k = Math.round(s / 6.05); add(s, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: Math.atan2(-(b.z - a.z), b.x - a.x), sx: Math.hypot(b.x - a.x, b.z - a.z) / 6.0, y: 0.3, c: ((k % 6) + 6) % 6 < 3 ? BLUE : WHITE, floats: 1 }); }
    for (const w of c.walls) {
      const slot = w.long < 10, n = Math.max(1, Math.round(w.w / 1.12)), rows = Math.max(1, Math.round(w.long / 5.9));
      if (slot) { const len = w.w / 5.95; for (const [y, dz] of [[0.2, -1.5], [0.2, 0], [0.2, 1.5], [1.25, -0.8], [1.25, 0.8], [2.2, 0]]) { const p = at(w.s + w.long / 2 + dz * 1.15, w.d); add(w.s, { x: p.x, z: p.z, yaw: -p.turn, sx: len, y, c: y > 2 ? WHITE : BLUE, floats: 1 }); } const e = at(w.s + w.long / 2, w.d - Math.sign(w.d) * (w.w / 2 - 0.45)); add(w.s, { kind: 'big', x: e.x, z: e.z, yaw: 0, sx: 0.95, sz: 0.95, sy: 1.75, y: 0.1, c: WHITE, floats: 1 }); }
      else for (let r = 0; r < rows; r++) for (let q = 0; q < n; q++) { const edge = q === 0 || q === n - 1, s = w.s + (r + 0.5) * w.long / rows, p = at(s, w.d + (q - (n - 1) / 2) * w.w / n); add(s, { x: p.x, z: p.z, yaw: Math.PI / 2 - p.turn, sx: w.long / rows / 6, y: edge ? 0.55 : 0.18, sy: 1, sz: 1, c: edge ? BLUE : (r + q) % 2 ? WHITE : SKYB, floats: 1 }); if (edge && n > 1) add(s, { x: p.x, z: p.z, yaw: Math.PI / 2 - p.turn, sx: w.long / rows / 6, y: -0.2, c: BLUE, floats: 1 }); }
    }
    for (const r of c.ramps) for (let i = 0; i < 12; i++) { const f = (i + 0.5) / 12, h = r.h * f ** 1.4; for (const q of [-1, 1]) for (let y = h - 0.42; y > -0.5; y -= 1.0) { const p = at(r.s + f * r.long, r.d + q * r.w / 4); add(r.s, { x: p.x, z: p.z, yaw: -p.turn, sx: r.w / 2 / 6.1, y, sy: 0.92, sz: 0.92, c: i % 4 < 2 ? WHITE : TEAL }); } }
    // an arch over every joint of the park
    const arches = c.parts.slice(1).map((p) => p.s).concat(-0.5, c.long - 1);
    for (const s of arches) { const own = s < 1 || s > c.long - 3, R = lie(c, Math.max(0, s)).half + 2.1, p = at(s), n = 13; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI, d = -Math.cos(a) * R, y = Math.sin(a) * R * 0.72 - 0.3, q = at(s, d); add(s, { x: q.x, z: q.z, yaw: -p.turn, roll: Math.atan2(Math.cos(a) * 0.72 * -1, Math.sin(a)) * -1 * 1, sx: (R * 0.92 * Math.PI / n) / 5.4, sy: own ? 1.5 : 1, sz: own ? 1.5 : 1, y, c: own ? (i % 2 ? WHITE : PINK) : i % 2 ? WHITE : BLUE, arch: 1 }); } }
    // what lies beside the course: rings, towers, rafts
    for (let s = 10; s < c.long - 60; s += rng.range(9, 20)) { const side = rng.chance(0.5) ? 1 : -1, d = side * (lie(c, s).half + rng.range(4.5, 26)), p = at(s, d), k = rng();
      if (k < 0.45) { const z = rng.range(0.9, 2.3); add(s, { kind: 'ring', x: p.x, z: p.z, yaw: rng() * 6, sx: z, sy: z, sz: z, y: 0.1, c: rng.pick([WHITE, BLUE, PINK, TEAL, SKYB]), floats: 1 }); }
      else if (k < 0.7) { const z = rng.range(1.8, 3.4); add(s, { kind: 'big', x: p.x, z: p.z, yaw: 0, sx: z, sy: z * rng.range(0.9, 1.3), sz: z, y: 0, c: rng.pick([BLUE, WHITE, TEAL, SKYB]), floats: 1, sways: 1 }); add(s, { kind: 'ring', x: p.x, z: p.z, yaw: 0, sx: z * 0.9, sy: z * 0.9, sz: z * 0.9, y: 0.05, c: WHITE, floats: 1 }); }
      else for (let i = 0; i < 4; i++) { const q = at(s, d + side * i * 1.15); add(s, { x: q.x, z: q.z, yaw: Math.PI / 2 - q.turn + 0.2, y: 0.1, c: i % 2 ? WHITE : rng.pick([SKYB, TEAL, BLUE]), floats: 1 }); } }
    still.sort((a, b) => a.s - b.s); extras = c.things.map(() => ({ q: 0, v: 0, lean: 0 }));
  }

  function draw(t, s, dt, world) {
    if (!course) return; for (const f of Object.values(flocks)) f.start();
    const tight = Math.max(-40, s - 26), far = s + 330;
    for (const o of still) { if (o.s < tight) continue; if (o.s > far) break; let y = o.y, pitch = o.pitch, roll = o.roll, h = 0; if (o.floats) { const [a, b] = tilt(o.x, o.z, t); h = swell(o.x, o.z, t); y += h; if (o.kind === 'tube') { roll += (Math.cos(o.yaw) * a - Math.sin(o.yaw) * b) * 0.8; pitch += (Math.sin(o.yaw) * a + Math.cos(o.yaw) * b) * 0.5; } else { roll -= a * 0.7; pitch += b * 0.7; } } if (o.arch) pitch += Math.sin(t * 2.1 + o.s) * 0.02; if (o.sways) { roll += Math.sin(t * 1.7 + o.s) * 0.05; pitch -= 0.09; } put(flocks[o.kind === 'tube' && o.s > s + 95 ? 'tubeFar' : o.kind], o.x, y, o.z, o.yaw, pitch, roll, o.sx, o.sy, o.sz, o.c, h); }
    const things = world?.course.things ?? course.things;
    for (let i = 0; i < things.length; i++) {
      const p = things[i]; if (p.s < tight) continue; if (p.s > far) break; const e = extras[i];
      // squeezed or hit, it goes flat and springs up again, and wobbles late, as a bag of air does
      const want = p.flat > 0.25 ? 1 : 0; e.v += ((want - e.q) * 210 - e.v * 11) * dt; e.q += e.v * dt;
      const at = place(p.s + p.long / 2, p.d), y = swell(at.x, at.z, t), [a, b] = tilt(at.x, at.z, t), k = Math.max(-0.5, Math.min(1, e.q)), down = 1 - k * 0.68, out = 1 + k * 0.42;
      if (p.long) put(flocks.log, at.x, y + 0.16, at.z, Math.PI / 2 - at.turn, 0, a * 0.5, p.long / 13, down, out, LOUD, y);
      else { const z = p.r / 0.5, tall = p.r > 0.8 ? 1.3 : 1.14; put(flocks.post, at.x, y, at.z, -at.turn, -0.08 + b * 0.6 + k * 0.35 + Math.sin(t * 2.3 + i) * 0.03, -a * 0.6 + Math.sin(t * 1.9 + i * 2) * 0.03, z * out, tall * down, z * out, LOUD, y); const r = p.r * 1.5; put(flocks.ring, at.x, y + 0.02, at.z, 0, b * 0.8, -a * 0.8, r, r * 0.9, r, i % 2 ? WHITE : BLUE); }
    }
    for (const f of Object.values(flocks)) f.end();
  }
  return { build, draw, flocks, settle() { for (const [i, e] of extras.entries()) { e.q = 0; e.v = 0; } } };
}

function ringOf(THREE, R, r) { const g = new THREE.TorusGeometry(R, r, 10, 28).rotateX(Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 1.9, u.getX(i) * 8); return g; }

/** The islands, the beach at the end, and its palms. */
export function makeShore(stage, bay) {
  const { THREE, TSL } = stage, { Fn, positionWorld, normalWorld, mix, smoothstep, texture, vec3, float } = TSL, { scene, grain, col } = bay, group = new THREE.Group(); scene.add(group);
  const rock = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
  rock.colorNode = Fn(() => { const g = texture(grain, positionWorld.xz.mul(0.021).add(positionWorld.y.mul(0.013))), h = texture(grain, vec3(positionWorld.x.add(positionWorld.z).mul(0.05), positionWorld.y.mul(0.012), 0).xy), stone = mix(col('#7d8886'), col('#b9c0b9'), h.r.sub(0.25).mul(1.6)).mul(g.g.mul(0.5).add(0.72)), leaf = mix(col('#2f5a3a'), col('#5d8a45'), g.r); return mix(mix(stone, leaf, smoothstep(0.18, 0.5, normalWorld.y.add(g.r.sub(0.5).mul(0.9)))), col('#39444a'), smoothstep(2.2, 0.6, positionWorld.y)); })();
  const rng = makeRng('islands'), shapes = Array.from({ length: 8 }, (_, q) => { const g = new THREE.SphereGeometry(1, q > 4 ? 26 : 52, q > 4 ? 18 : 34), p = g.attributes.position, v = new THREE.Vector3(), f = [1, 2, 3, 4.5, 7, 11].map((k) => [rng.range(-3, 3) * k * 0.8, rng.range(-1.6, 1.6) * k * 0.6, rng.range(-3, 3) * k * 0.8, rng() * 6, 0.25 / k ** 0.8]);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let r = 1; for (const [a, b, c, d, m] of f) r += Math.sin(v.x * a + v.y * b + v.z * c + d) * m; const y = v.y * r, foot = y < 0.09 ? 0.8 + Math.max(0, 0.02 - y) : 1; p.setXYZ(i, v.x * r * foot, Math.sign(y) * Math.abs(y) ** 0.62 * 1.1, v.z * r * foot); } g.computeVertexNormals(); return g; });
  const isles = [], sandMat = new THREE.MeshStandardNodeMaterial({ roughness: 1 });
  sandMat.colorNode = Fn(() => { const g = texture(grain, positionWorld.xz.mul(0.03)), f = texture(grain, positionWorld.xz.mul(vec3(0.05, 0.31, 0).xy)), k = texture(grain, positionWorld.xz.mul(0.4)), y = positionWorld.y.add(g.r.sub(0.5).mul(0.9)); const dry = mix(col('#b9bab4'), col('#e2e1d8'), g.g.add(f.r.sub(0.5).mul(0.5))).mul(k.r.mul(0.3).add(0.84)), wet = mix(col('#6f7f86'), col('#8d9797'), g.g); return mix(mix(wet, dry, smoothstep(0.25, 0.95, y)), mix(col('#33573a'), col('#5b8148'), g.g), smoothstep(3.6, 4.6, y.add(k.r.sub(0.5).mul(1.4)))); })();
  sandMat.roughnessNode = mix(float(0.25), float(1), smoothstep(0.1, 1.1, positionWorld.y));
  const sand = new THREE.PlaneGeometry(900, 160, 90, 40).rotateX(-Math.PI / 2); { const p = sand.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = 80 - p.getZ(i); p.setY(i, sandAt(z - 14, x)); p.setZ(i, -(z - 14)); } sand.computeVertexNormals(); }
  const beach = new THREE.Group(); beach.add(new THREE.Mesh(sand, sandMat)); group.add(beach);
  // palms, bent by the wind toward the land
  const wood = new THREE.MeshStandardNodeMaterial({ color: '#6d6a5e', roughness: 1 }), leafy = new THREE.MeshStandardNodeMaterial({ color: '#3f7043', roughness: 0.8, side: THREE.DoubleSide });
  const palm = () => { const g = new THREE.Group(), tall = rng.range(8, 13), pts = Array.from({ length: 7 }, (_, i) => new THREE.Vector3(Math.sin(i * 0.4) * 0.3, tall * i / 6, -((i / 6) ** 2) * tall * 0.36)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.17, 6), wood)); const top = pts.at(-1), pos = [], idx = [];
    for (let f = 0; f < 11; f++) { const a = f / 11 * 6.283 + rng(), k = pos.length / 3; for (let i = 0; i <= 6; i++) { const q = i / 6, r = q * 4.2, dx = Math.cos(a) * r * 0.8, dz = Math.sin(a) * r * 0.6 - q * q * 2.6, dy = q * 1.3 - q * q * (2.6 + Math.sin(a) * 0.8), w = 0.62 * Math.sin(Math.min(1, q * 1.15 + 0.12) * Math.PI) ** 0.7; pos.push(top.x + dx - Math.sin(a) * w, top.y + dy - 0.2, top.z + dz + Math.cos(a) * w, top.x + dx, top.y + dy, top.z + dz, top.x + dx + Math.sin(a) * w, top.y + dy - 0.2, top.z + dz - Math.cos(a) * w); if (i < 6) for (const o of [0, 1]) idx.push(k + i * 3 + o, k + i * 3 + o + 1, k + i * 3 + o + 3, k + i * 3 + o + 1, k + i * 3 + o + 4, k + i * 3 + o + 3); } }
    const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); l.setIndex(idx); l.computeVertexNormals(); g.add(new THREE.Mesh(l, leafy)); return g; };
  for (let i = 0; i < 26; i++) { const p = palm(), x = (i - 12.5) * 11 + rng.range(-4, 4), z = rng.range(46, 78); p.position.set(x, sandAt(z, x) - 0.2, -z); p.rotation.y = rng.range(-0.3, 0.3); beach.add(p); }
  // scrub and huts along the top of the sand, and hills behind
  const bush = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 }); bush.colorNode = Fn(() => { const g = texture(grain, positionWorld.xz.mul(0.11).add(positionWorld.y.mul(0.09))); return mix(col('#27492f'), col('#6b9150'), g.r.mul(0.9).add(normalWorld.y.mul(0.25)).sub(0.1)); })();
  for (let i = 0; i < 74; i++) { const hill = i > 63, x = hill ? rng.range(-330, 330) : (i - 32) * 7.4 + rng.range(-3, 3), z = hill ? rng.range(170, 260) : rng.range(50, 66), k = hill ? rng.range(34, 60) : rng.range(2, 4.4), m = new THREE.Mesh(shapes[5 + rng.int(3)], bush); m.position.set(x, hill ? -4 : sandAt(z, x) - 0.6, -z); m.scale.set(k * 1.5, k * rng.range(0.6, 1), k); m.rotation.y = rng() * 6; beach.add(m); }
  const wall = new THREE.MeshStandardNodeMaterial({ color: '#8f9490', roughness: 1 }), roof = new THREE.MeshStandardNodeMaterial({ color: '#5f6a6c', roughness: 0.8 }), tin = new THREE.MeshStandardNodeMaterial({ color: '#3f86b8', roughness: 0.5 }), prism = new THREE.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 2 + Math.PI / 6 * 0 + Math.PI);
  for (let i = 0; i < 9; i++) { const x = (i - 4) * 27 + rng.range(-6, 6), z = rng.range(41, 47), y = sandAt(z, x), w = rng.range(5, 9), g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(w, 2.6, 4.4), wall), r = new THREE.Mesh(prism, i % 3 === 1 ? tin : roof); b.position.y = 2.1; r.position.y = 3.95; r.scale.set(w * 1.18, 1.15, 3.1); g.add(b, r); for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2, 0.3), wall); leg.position.set(s * w * 0.42, 0, 1.8); g.add(leg); } g.position.set(x, y, -z); g.rotation.y = rng.range(-0.25, 0.25); beach.add(g); }
  return { sandAt, beach, see(s, long) { beach.visible = s > long - 1150; for (const m of isles) m.visible = Math.abs(m.userData.s - s) < 1300; },
    lay(course, place) {
      for (const m of isles) group.remove(m); isles.length = 0; const r = makeRng(`isles${course.long}`);
      const end = place(course.long); beach.position.set(end.x, 0, end.z); beach.rotation.y = -end.turn;
      for (let s = 40; s < course.long + 60; s += r.range(70, 150)) { const side = r.chance(0.5) ? 1 : -1, d = side * (r.chance(0.35) ? r.range(46, 80) : r.range(110, 420)), p = place(s, d), m = new THREE.Mesh(shapes[r.int(5)], rock), z = Math.abs(d) < 90 ? r.range(9, 17) : r.range(16, 52); if (s > course.long - 60 && Math.abs(d) < 300) continue; m.position.set(p.x, -0.5, p.z); m.scale.set(z * r.range(0.8, 1.5), z * r.range(0.8, 1.7), z * r.range(0.8, 1.5)); m.rotation.y = r() * 6; m.userData.s = s; group.add(m); isles.push(m); }
    } };
}
/** How high the beach is, z metres past the finish and x to the side. */
export function sandAt(z, x = 0) { const k = Math.max(0, z + 2); return -1.3 + 0.085 * k + 0.00035 * k * k + Math.sin(x * 0.07 + 1) * 0.12 + Math.sin(x * 0.021) * 0.25; }
