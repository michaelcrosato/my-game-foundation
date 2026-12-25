// What everything is painted with: one hour of the day for all, one skin of muck that the springs wash off, one grain.
import { ARENAS, AREAS, at, noise, cx } from './place.js';

export const HOURS = [
  { s: 0, sun: [-0.62, 0.62, 0.4], light: '#fff1d6', power: 3.3, top: '#1f8fdc', low: '#c4f0ee', fog: '#bfe8ee', thick: 0.0011, sky: '#bfe6ff', land: '#8fb7a0', fill: 1.35, night: 0 },
  { s: 105, sun: [-0.6, 0.72, 0.3], light: '#fff4dc', power: 3.4, top: '#1f86d6', low: '#cdeff0', fog: '#c6e9ea', thick: 0.0013, sky: '#c4e4ff', land: '#8fc08a', fill: 1.35, night: 0 },
  { s: 160, sun: [-0.42, 0.9, 0.18], light: '#fffbe8', power: 3.5, top: '#1b7fd2', low: '#d6f3e4', fog: '#cfeee2', thick: 0.0017, sky: '#cfe9ff', land: '#9ccf7a', fill: 1.4, night: 0 },
  { s: 238, sun: [-0.8, 0.5, -0.05], light: '#ffe2a6', power: 3.4, top: '#3d7fd0', low: '#ffe6b0', fog: '#f5e2bb', thick: 0.0028, sky: '#ffe6c4', land: '#c7b464', fill: 1.25, night: 0 },
  { s: 285, sun: [-0.7, 0.6, 0.3], light: '#ffd09a', power: 3.5, top: '#4d57c4', low: '#ffb59a', fog: '#f3a992', thick: 0.0036, sky: '#c7a6ee', land: '#d0a88a', fill: 1.6, night: 0.1 },
  { s: 345, sun: [-0.6, 0.62, 0.35], light: '#ffb096', power: 3.3, top: '#33307f', low: '#e0709a', fog: '#9f5c96', thick: 0.0045, sky: '#d2c2f2', land: '#c09ac0', fill: 2, night: 0.45 },
  { s: 382, sun: [0.42, 0.72, 0.5], light: '#c3d6ff', power: 2.6, top: '#101a58', low: '#4f7fd0', fog: '#2c5a9c', thick: 0.0042, sky: '#a9b8f6', land: '#3f8fb0', fill: 1.9, night: 1 },
  { s: 400, sun: [0.42, 0.72, 0.5], light: '#c3d6ff', power: 2.6, top: '#101a58', low: '#4f7fd0', fog: '#2c5a9c', thick: 0.0042, sky: '#a9b8f6', land: '#3f8fb0', fill: 1.9, night: 1 },
  { s: 460, sun: [-0.6, 0.5, 0.62], light: '#ffe0b8', power: 3.4, top: '#3f8fe0', low: '#ffd0bd', fog: '#f7c9bd', thick: 0.0016, sky: '#d8e4ff', land: '#8fd0c8', fill: 1.4, night: 0 },   // the morning after
];
const mix = (a, b, t) => a + (b - a) * t;

export function makePaint({ THREE, TSL }) {
  const { uniform, texture, vec2, vec3, float, positionWorld, normalWorld, positionView, smoothstep, max, fract, floor, sin, abs, cameraPosition, dot, normalize, pow, clamp } = TSL;
  const mx = TSL.mix, U = { t: uniform(0), sun: uniform(new THREE.Vector3(0, 1, 0)), light: uniform(new THREE.Color()), top: uniform(new THREE.Color()), low: uniform(new THREE.Color()), fog: uniform(new THREE.Color()), thick: uniform(0.002), night: uniform(0) };
  // the grain: soft hills, fine grit, round cells, dust, in one small picture that repeats
  const size = 256, data = new Uint8Array(size * size * 4), rep = (x, y, p, seed) => { const g = (i, j) => (noise(((i % p) + p) % p + seed, ((j % p) + p) % p + seed * 1.7 + 0.5) + 1) / 2, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); };
  const pts = Array.from({ length: 64 }, (_, i) => [(i % 8 + 0.5 + noise(i * 3.7, 2) * 0.45) / 8, (Math.floor(i / 8) + 0.5 + noise(i * 5.1, 9) * 0.45) / 8]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size; let f = 0, a = 0.5, p = 4; for (let o = 0; o < 5; o++) { f += rep(u * p, v * p, p, o * 13 + 3) * a; a *= 0.5; p *= 2; }
    let g = 0; a = 0.55; p = 32; for (let o = 0; o < 3; o++) { g += rep(u * p, v * p, p, o * 7 + 71) * a; a *= 0.5; p *= 2; }
    let d1 = 9, d2 = 9; const ci = Math.floor(u * 8), cj = Math.floor(v * 8); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = pts[((ci + i + 8) % 8) + ((cj + j + 8) % 8) * 8]; let dx = Math.abs(q[0] - u), dy = Math.abs(q[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy) * 8; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const o = (y * size + x) * 4; data[o] = Math.min(255, Math.max(0, (f - 0.18) * 400)); data[o + 1] = g * 255; data[o + 2] = Math.min(255, (d2 - d1) * 255); data[o + 3] = d1 * 200;
  }
  const grain = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = THREE.LinearFilter; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.anisotropy = 4; grain.needsUpdate = true;
  const P = positionWorld, n0 = normalWorld, flat = TSL.select(abs(n0.y).greaterThan(0.6), P.xz, TSL.select(abs(n0.x).greaterThan(abs(n0.z)), vec2(P.z, P.y), vec2(P.x, P.y)));
  const speck = (scale, uv = flat) => texture(grain, uv.mul(scale));

  // springs: where the muck is washed off, and how far
  const springs = [new THREE.Vector4(0, 6, 46, 0), ...ARENAS.map((a) => { const q = at(a.spring.s, a.spring.u); return new THREE.Vector4(q.x, q.z, 0, 1); }), new THREE.Vector4(0, -458, 0, 1)].map((v) => uniform(v));
  let washed = float(0), front = float(0);
  for (const s of springs) { const d = P.xz.sub(s.xy).length().add(speck(0.02).r.sub(0.5).mul(9)); washed = max(washed, smoothstep(s.z.sub(1.6), s.z.add(0.4), d).oneMinus().mul(smoothstep(0, 1, s.z))); front = max(front, smoothstep(5, 0, abs(d.sub(s.z.sub(1)))).mul(smoothstep(0, 1, s.z)).mul(s.w)); }
  const clean = washed.toVar ? washed : washed;
  /** The colour of a thing with the island's muck on it. thin: how much of it gets through. */
  const mucky = (col, thin = 0.16) => { const n = speck(0.045).r, m = speck(0.21).g; const cover = clean.oneMinus().mul(smoothstep(thin, thin + 0.16, n.add(m.mul(0.18)))); const muck = mx(vec3(0.1, 0.058, 0.14), vec3(0.27, 0.18, 0.34), m.mul(0.7).add(n.mul(0.5))); return { color: mx(mx(col, muck, cover), vec3(0.95, 1, 1), front.mul(speck(0.3).b.mul(0.7).add(0.3))), cover }; };
  /** An ordinary painted thing: matt, a little uneven. */
  const plain = (color, { rough = 0.8, grit = 0.16, vertex = false, muck = true, side = THREE.FrontSide, glow = 0, thin } = {}) => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: rough, metalness: 0, side }), base = vertex ? TSL.vertexColor() : typeof color === 'string' ? uniform(new THREE.Color(color)) : color, g = speck(0.12), c = base.mul(g.r.mul(grit * 2).add(g.g.mul(grit)).add(1 - grit * 1.4));
    if (muck) { const k = mucky(c, thin); m.colorNode = k.color; m.roughnessNode = mx(float(rough), float(0.32), k.cover); } else m.colorNode = c;
    if (glow) m.emissiveNode = base.mul(glow);
    return m;
  };
  /** Soft light round the edge, the way soap and skin have it. */
  const rim = (power = 3) => pow(clamp(dot(normalWorld, normalize(cameraPosition.sub(P))), 0, 1).oneMinus(), power);

  const cols = HOURS.map((h) => ({ ...h, light: new THREE.Color(h.light), top: new THREE.Color(h.top), low: new THREE.Color(h.low), fog: new THREE.Color(h.fog), sky: new THREE.Color(h.sky), land: new THREE.Color(h.land) }));
  const now = { light: new THREE.Color(), sky: new THREE.Color(), land: new THREE.Color(), power: 1, fill: 1 };
  const hour = (s) => {
    let i = 0; while (i < cols.length - 2 && s > cols[i + 1].s) i++;
    const a = cols[i], b = cols[i + 1], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s)));
    for (const k of ['light', 'sky', 'land']) now[k].lerpColors(a[k], b[k], t); for (const k of ['top', 'low', 'fog', 'light']) U[k].value.lerpColors(a[k], b[k], t);
    U.sun.value.set(mix(a.sun[0], b.sun[0], t), mix(a.sun[1], b.sun[1], t), mix(a.sun[2], b.sun[2], t)).normalize(); U.thick.value = mix(a.thick, b.thick, t); U.night.value = mix(a.night, b.night, t); now.power = mix(a.power, b.power, t); now.fill = mix(a.fill, b.fill, t); return now;
  };
  return { U, grain, speck, flat, springs, clean, front, mucky, plain, rim, hour, now };
}
