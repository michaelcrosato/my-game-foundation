// The bay under Signal No. 1: where the course lies, the sea, the sky, the light, and the wet vinyl everything is made of.
import { lie } from './course.js';
import { makeRng } from '../../base/index.js';

export const INK = { sea: '#54798e', loud: '#ffe11c', blue: '#23479a', white: '#eef3f6', me: '#e23d95' };
export const DANCERS = [INK.me, '#1fae9f', '#8fd32f', '#7d5fd8', '#d9e2e7', '#2c3f58'];   // you, and the five others
export const WAVES = [[0.18, -0.98, 0.34, 23], [-0.42, -0.91, 0.2, 13.5], [0.62, -0.78, 0.12, 7.9], [-0.1, -1, 0.07, 4.7]].map(([x, z, a, long]) => ({ x, z, a, k: (2 * Math.PI) / long, w: Math.sqrt(9.8 * (2 * Math.PI) / long) * 0.9 }));
/** How high the water is, the same sum the shader makes. */
export function swell(x, z, t) { let y = 0; for (const w of WAVES) y += w.a * Math.sin(w.k * (w.x * x + w.z * z) - w.w * t); return y; }
export function tilt(x, z, t) { let a = 0, b = 0; for (const w of WAVES) { const c = w.a * w.k * Math.cos(w.k * (w.x * x + w.z * z) - w.w * t); a += w.x * c; b += w.z * c; } return [a, b]; }

/** Bends the measured course into the bay: place(s, d) is where that is, and which way the course runs there (0 looks along -z). */
export function layOut(course) {
  const step = 2, from = -80, n = Math.ceil((course.long + 260 - from) / step), X = new Float64Array(n), Z = new Float64Array(n), H = new Float64Array(n);
  let x = 0, z = 0, h = 0; const zero = -from / step;
  for (let i = zero; i < n; i++) { X[i] = x; Z[i] = z; H[i] = h; h += (i - zero) * step < course.long ? lie(course, (i - zero) * step).bend * step : 0; x += Math.sin(h) * step; z -= Math.cos(h) * step; }
  for (let i = zero - 1; i >= 0; i--) { X[i] = 0; Z[i] = (zero - i) * step; H[i] = 0; }
  return (s, d = 0) => { const q = Math.max(0, Math.min(n - 1.001, (s - from) / step)), i = Math.floor(q), f = q - i, a = H[i] + (H[i + 1] - H[i]) * f; return { x: X[i] + (X[i + 1] - X[i]) * f + Math.cos(a) * d, z: Z[i] + (Z[i + 1] - Z[i]) * f + Math.sin(a) * d, turn: a }; };
}

/** Soft noise, cells and grain that repeat, made once: the foam, the clouds and the dirt are all cut from it. */
function grainOf(THREE) {
  const N = 256, px = new Uint8Array(N * N * 4), rng = makeRng('grain'), grid = (m) => Float32Array.from({ length: m * m }, () => rng());
  const layer = (g, m, u, v) => { const x = u * m, y = v * m, i = Math.floor(x), j = Math.floor(y), s = (q) => q * q * (3 - 2 * q), a = s(x - i), b = s(y - j), at = (p, q) => g[((q % m) + m) % m * m + ((p % m) + m) % m]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
  const A = [5, 11, 23, 47].map((m) => [grid(m), m]), B = [9, 19, 41, 83].map((m) => [grid(m), m]), dots = Array.from({ length: 90 }, () => [rng(), rng()]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N; let a = 0, b = 0, k = 0.5; for (let o = 0; o < 4; o++) { a += layer(...A[o], u, v) * k; b += layer(...B[o], u, v) * k; k *= 0.55; }
    let f1 = 9, f2 = 9; for (const [x, y] of dots) { let dx = Math.abs(x - u), dy = Math.abs(y - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = dx * dx + dy * dy; if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
    const q = (j * N + i) * 4; px[q] = a * 262; px[q + 1] = b * 262; px[q + 2] = Math.min(255, (Math.sqrt(f2) - Math.sqrt(f1)) * 2600); px[q + 3] = rng() * 255;
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function makeBay(stage) {
  const { THREE, TSL } = stage;
  const { Fn, vec2, vec3, vec4, float, uniform, texture, attribute, uv, positionWorld, positionLocal, positionView, positionViewDirection, normalView, normalViewGeometry, normalWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix, mix, smoothstep, dot, max, min, pow, sin, cos, exp, abs, fract, length, normalize, reflect, cross, sign, dFdx, dFdy, fog, instancedBufferAttribute } = TSL;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.15, 5200), grain = grainOf(THREE);
  const col = (hex) => { const c = new THREE.Color(hex); return vec3(c.r, c.g, c.b); };
  const now = uniform(0), eye = uniform(new THREE.Vector3()), sun = new THREE.Vector3(-0.52, 0.34, -0.8).normalize(), toSun = vec3(sun.x, sun.y, sun.z), storm = uniform(1), glow = uniform(0);

  // ---- the sky: a slate lid with one bright slit in it, over the beach ----
  const lid = Fn(([dir]) => {
    const y = dir.y, ahead = dot(normalize(vec2(dir.x, dir.z)), normalize(vec2(sun.x, sun.z))), side = smoothstep(-0.35, 0.95, ahead);
    const top = mix(col('#35495b'), col('#6d899b'), smoothstep(-0.7, 0.9, ahead)), low = mix(col('#4a6070'), col('#9fb8c4'), side);
    let c = mix(low, top, smoothstep(0.0, 0.42, y));
    const slit = smoothstep(-0.02, 0.05, y).mul(smoothstep(0.25, 0.06, y)).mul(smoothstep(0.15, 1.0, ahead));
    c = mix(c, col('#fbfcec').mul(1.3), slit.mul(0.86));
    return c;
  });
  const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  skyMat.colorNode = Fn(() => {
    const dir = normalize(positionLocal), up = max(dir.y, 0.0).add(0.13), at = vec2(dir.x, dir.z).div(up);
    const drift = vec2(now.mul(0.004), now.mul(-0.012)), a = texture(grain, at.mul(0.055).add(drift)).r, b = texture(grain, at.mul(0.17).add(drift.mul(1.7))).g;
    const c = lid(dir).toVar(), thick = a.mul(0.7).add(b.mul(0.42));
    const heavy = smoothstep(0.42, 0.75, thick), belly = smoothstep(0.62, 0.42, thick);
    c.assign(mix(c, c.mul(0.6).add(col('#1d2c3a').mul(0.15)), heavy.mul(smoothstep(0.02, 0.2, dir.y))));
    c.addAssign(col('#d9e6e6').mul(belly.mul(0.16)).mul(smoothstep(0.05, 0.3, dir.y)));
    // rain hanging under the cloud, behind and to the sides
    const back = smoothstep(0.35, -0.6, dot(normalize(vec2(dir.x, dir.z)), normalize(vec2(sun.x, sun.z)))), veil = texture(grain, vec2(dir.x.div(abs(dir.z).add(0.4)).mul(0.6), dir.y.mul(0.08).add(0.3))).r;
    // the far shore: a big volcano over low hills, a shade darker than the air
    const az = dir.x.div(max(dir.z.negate(), 0.05)), hill = texture(grain, vec2(az.mul(0.21).add(0.13), 0.37)).r.mul(0.07).add(exp(az.sub(0.34).mul(3.1).pow(2).negate()).mul(0.085)).sub(0.012);
    c.assign(mix(c, mix(col('#7f9fae'), col('#5d7f90'), smoothstep(0.0, 0.1, dir.y)), smoothstep(hill.add(0.002), hill.sub(0.002), dir.y).mul(smoothstep(0.1, 0.4, dir.z.negate())).mul(smoothstep(-0.001, 0.003, dir.y)).mul(0.62)));
    c.assign(mix(c, col('#4b6272'), back.mul(smoothstep(0.42, 0.62, veil)).mul(smoothstep(0.35, 0.0, dir.y)).mul(0.7)));
    return c;
  })();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4600, 40, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const haze = Fn(() => { const dir = normalize(positionWorld.sub(cameraPosition)); return lid(vec3(dir.x, max(dir.y, 0.0).mul(0.4).add(0.012), dir.z)).mul(0.97); })();
  scene.fogNode = fog(haze, Fn(() => { const d = positionView.z.negate(); return float(1).sub(exp(d.mul(d).mul(-0.0000021))).mul(0.96); })());

  const key = new THREE.DirectionalLight('#fff4d2', 3.3); key.position.copy(sun).multiplyScalar(50); scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight('#b9d0dc', '#4f7084', 2.0));

  // ---- the water ----
  const rings = 104, spokes = 128, pos = new Float32Array((rings + 1) * spokes * 3), idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < spokes; j++) { const r = 0.6 * i + 0.0000135 * i ** 4.02 * 2.1, a = (j + (i % 2) / 2) / spokes * Math.PI * 2, p = (i * spokes + j) * 3; pos[p] = Math.cos(a) * r; pos[p + 2] = Math.sin(a) * r; if (i < rings) { const n = (j + 1) % spokes, k = i * spokes; idx.push(k + j, k + n, k + spokes + j, k + n, k + spokes + n, k + spokes + j); } }
  const seaGeo = new THREE.BufferGeometry(); seaGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); seaGeo.setIndex(idx);
  const seaMat = new THREE.MeshBasicNodeMaterial({ transparent: true }), centre = uniform(new THREE.Vector2());
  const flat = positionLocal.xz.add(centre);
  const heightAt = (q) => { let y = float(0); for (const w of WAVES) y = y.add(sin(q.x.mul(w.x).add(q.y.mul(w.z)).mul(w.k).sub(now.mul(w.w))).mul(w.a)); return y; };
  const slopeAt = (q) => { let a = float(0), b = float(0); for (const w of WAVES) { const c = cos(q.x.mul(w.x).add(q.y.mul(w.z)).mul(w.k).sub(now.mul(w.w))).mul(w.a * w.k); a = a.add(c.mul(w.x)); b = b.add(c.mul(w.z)); } return vec2(a, b); };
  const calm = (q) => exp(length(q.sub(vec2(eye.x, eye.z))).mul(-0.0045));
  seaMat.positionNode = Fn(() => vec3(positionLocal.x, heightAt(flat).mul(calm(flat)), positionLocal.z))();
  seaMat.colorNode = Fn(() => {
    const q = positionWorld.xz.toVar(), far = length(q.sub(vec2(cameraPosition.x, cameraPosition.z))), near = exp(far.mul(-0.012)), mid = exp(far.mul(-0.004));
    const n1 = texture(grain, q.mul(0.045).add(vec2(now.mul(0.02), now.mul(0.075)))), n2 = texture(grain, q.mul(0.16).add(vec2(now.mul(-0.05), now.mul(0.16)))), n3 = texture(grain, vec2(q.x.mul(0.011), q.y.mul(0.006).add(now.mul(0.004))));
    const e = 0.06, chop = vec2(texture(grain, q.mul(0.11).add(vec2(e, now.mul(0.12)))).r.sub(texture(grain, q.mul(0.11).add(vec2(-e, now.mul(0.12)))).r), texture(grain, q.mul(0.11).add(vec2(0, now.mul(0.12).add(e)))).r.sub(texture(grain, q.mul(0.11).add(vec2(0, now.mul(0.12).sub(e)))).r));
    const fz = q.mul(0.47).add(vec2(now.mul(-0.05), now.mul(0.21))), d = 0.022, ripple = vec2(texture(grain, fz.add(vec2(d, 0))).g.sub(texture(grain, fz.sub(vec2(d, 0))).g), texture(grain, fz.add(vec2(0, d))).g.sub(texture(grain, fz.sub(vec2(0, d))).g));
    const s = slopeAt(q).mul(calm(q)).add(chop.mul(near.mul(0.6).add(0.35))).add(ripple.mul(near.mul(0.75))).toVar();
    const n = normalize(vec3(s.x.negate(), 1, s.y.negate())).toVar(), v = normalize(cameraPosition.sub(positionWorld)), r = reflect(v.negate(), n).toVar();
    const fres = float(0.03).add(pow(float(1).sub(max(dot(n, v), 0)), 4).mul(0.8));
    const crest = smoothstep(-0.35, 0.65, positionWorld.y), patch = n3.r;
    const body = mix(col('#38607a'), col('#6b95a5'), crest.mul(0.75).add(patch.mul(0.3).sub(0.12)));
    const through = pow(max(dot(v.negate(), toSun), 0), 3).mul(crest).mul(0.35);
    const c = mix(body.add(col('#8fc7bd').mul(through)), lid(vec3(r.x, abs(r.y).add(0.055), r.z)), fres).toVar();
    c.addAssign(col('#fff7dd').mul(pow(max(dot(normalize(r), toSun), 0), 90).mul(1.6).add(pow(max(dot(normalize(r), toSun), 0), 14).mul(0.16))));
    // foam torn into streaks down the wind, and caps where the chop breaks
    const bend = vec2(n1.r, n1.g).sub(0.5).mul(0.55), w1 = texture(grain, q.mul(0.27).add(bend).add(vec2(0, now.mul(0.03)))).b, w2 = texture(grain, q.mul(0.71).add(bend.mul(2.1)).add(vec2(now.mul(0.02), now.mul(0.06)))).b;
    const w3 = texture(grain, q.mul(1.9).add(bend.mul(4)).add(vec2(now.mul(0.05), now.mul(0.11)))), lace = smoothstep(0.6, 0.0, w1).mul(0.55).add(smoothstep(0.65, 0.05, w2).mul(0.5)).mul(mix(float(1), smoothstep(0.75, 0.1, w3.b).mul(0.7).add(0.62), near)), broken = n2.g.mul(0.8).add(n1.r.mul(0.5));
    const high = smoothstep(0.3, 0.8, positionWorld.y.add(broken.sub(0.62).mul(1.5))), caps = high.mul(smoothstep(0.22, 0.85, lace.add(high.mul(0.42))));
    const streak = texture(grain, vec2(q.x.mul(0.19).add(n1.r.mul(0.13)), q.y.mul(0.011).add(now.mul(0.006)))).g, lines = smoothstep(0.56, 0.68, streak).mul(smoothstep(0.3, 0.8, lace)).mul(smoothstep(0.4, 0.62, n1.g)).mul(0.62);
    c.assign(mix(c, col('#dfeaed').mul(mix(float(1), w3.r.mul(0.35).add(0.8), near)), min(caps.add(lines).mul(mid), 0.88)));
    return c;
  })();
  // things stand on their heads under the water, and show through it where the sky would: a mirror, for the price of a copy
  seaMat.opacityNode = Fn(() => { const v = normalize(cameraPosition.sub(positionWorld)), q = positionWorld.xz, s = slopeAt(q).mul(calm(q)), g = texture(grain, q.mul(0.16).add(vec2(now.mul(-0.05), now.mul(0.16)))).r; const f = pow(float(1).sub(max(v.y.sub(dot(s, v.xz).mul(0.8)), 0)), 3); return float(1).sub(f.mul(0.36).add(0.05).mul(smoothstep(0.25, 0.62, g).mul(0.75).add(0.25)).mul(smoothstep(170, 60, length(q.sub(cameraPosition.xz))))); })();
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.frustumCulled = false; sea.renderOrder = 1; scene.add(sea);

  // ---- wet vinyl: `tint` is its colour, uv.x runs round it in metres, uv.y counts panels: a weld at every whole number ----
  const bump = Fn(([h]) => { const px = dFdx(positionView), py = dFdy(positionView), N = normalViewGeometry, r1 = cross(py, N), r2 = cross(N, px), det = dot(px, r1); return normalize(N.mul(abs(det)).sub(sign(det).mul(dFdx(h).mul(r1).add(dFdy(h).mul(r2))))); });
  function vinyl({ pucker = 1, dirt = 1, loud = 0, sunk = false, side = THREE.FrontSide, tint = attribute('tint', 'vec3'), more = null } = {}) {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.34, metalness: 0, side }); if (sunk) m.positionNode = vec3(positionLocal.x, positionLocal.y.sub(heightAt(positionLocal.xz).mul(2)), positionLocal.z);
    const t = uv(), edge = min(fract(t.y), float(1).sub(fract(t.y))), weld = smoothstep(0.035, 0.012, edge), by = smoothstep(0.34, 0.0, edge), close = exp(length(positionView).mul(-0.035));
    const g = texture(grain, positionWorld.xz.mul(0.13).add(positionWorld.y.mul(0.21)));
    m.colorNode = Fn(() => {
      const c = vec3(tint).toVar(), y = positionWorld.y;
      c.assign(mix(c, vec3(1), smoothstep(0.35, 1, normalWorldGeometry.y).mul(0.13)));                                                // the sun has been at the tops
      c.mulAssign(mix(float(1), float(0.72), weld.mul(0.8))); c.mulAssign(g.g.mul(0.22).add(0.88));
      if (dirt) c.assign(mix(c, col('#54633a'), smoothstep(0.42, 0.02, y.add(g.r.sub(0.5).mul(0.5))).mul(0.42 * dirt)));               // the tide line
      return more ? more(c, t) : c;
    })();
    m.normalNode = bump(sin(t.x.mul(17)).mul(by.mul(by)).mul(0.022 * pucker).add(weld.mul(0.02)).add(g.r.mul(0.05)).mul(close));
    m.roughnessNode = float(0.3).add(g.g.mul(0.22));
    m.emissiveNode = Fn(() => {
      const n = normalWorld, v = normalize(cameraPosition.sub(positionWorld)), r = reflect(v.negate(), n), f = float(0.035).add(pow(float(1).sub(max(dot(n, v), 0)), 4).mul(0.55));
      const lit = lid(vec3(r.x, max(r.y, 0.0), r.z)).mul(f).mul(smoothstep(-0.35, 0.1, r.y).mul(0.85).add(0.15));
      const thin = max(dot(n, toSun).negate(), 0).mul(0.24 + loud).add(0.09 + loud);                                                                // light comes through the back of it
      return lit.add(vec3(tint).mul(thin)).add(vec3(tint).mul(glow));
    })();
    return m;
  }
  return { scene, camera, grain, sky, sea, now, eye, sun, storm, lid, vinyl, col, key,
    /** Once a frame, after the camera is set. */
    frame(t) { now.value = t; const p = camera.position; eye.value.copy(p); centre.value.set(p.x, p.z); sea.position.set(p.x, 0, p.z); sky.position.set(p.x, 0, p.z); } };
}
