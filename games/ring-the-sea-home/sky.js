// The hours of the day, and the sky they make. The ground gives the same sky back upside down.
import { lumps, clamp } from './places.js';
import { ramp } from './ramp.js';

const dir = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
// sun: which way (0 is out to sea, 90 east) and how high. light: where the shadows are thrown from, a little higher.
export const HOURS = [
  { sun: dir(38, 17), light: dir(48, 30), zenith: '#1f6fc4', mid: '#6db7e6', low: '#f3dcb6', glow: '#fff0c4', glowing: 0.55, lit: '#fff6e6', shade: '#7f9bcb', clouds: 1, turn: 0.13, stars: 0,
    sunlight: '#ffdca6', sunPower: 4.8, above: '#8fc4f2', below: '#b98a55', skyPower: 1.35, dry: '#e8c07c', wet: '#8d6a45', shallow: '#4fb4b8', deep: '#1f6f93', foam: '#ffffff', haze: 0.00062, bright: 1.0, lamps: 0 },
  { sun: dir(118, 50), light: dir(118, 50), zenith: '#0f5cbd', mid: '#4aa6e4', low: '#b4e4f0', glow: '#ffffff', glowing: 0.35, lit: '#ffffff', shade: '#7ea3cf', clouds: 0.86, turn: 0.42, stars: 0,
    sunlight: '#fff0cf', sunPower: 4.0, above: '#8cc6ff', below: '#7f8f68', skyPower: 1.25, dry: '#dcbf7c', wet: '#85754a', shallow: '#22c3b0', deep: '#06698a', foam: '#ffffff', haze: 0.0008, bright: 1.0, lamps: 0 },
  { sun: dir(-14, 6.5), light: dir(-24, 15), zenith: '#2a2766', mid: '#b1487d', low: '#ff9d45', glow: '#ffd98a', glowing: 0.95, lit: '#ffb27c', shade: '#6a3c7c', clouds: 0.95, turn: 0.71, stars: 0.15,
    sunlight: '#ffa35c', sunPower: 4.4, above: '#a77fc4', below: '#7a4350', skyPower: 1.7, dry: '#d99a72', wet: '#6e4152', shallow: '#a8577c', deep: '#3d2a63', foam: '#ffe2c4', haze: 0.0013, bright: 1.05, lamps: 0.55 },
  { sun: dir(154, 25), light: dir(150, 38), zenith: '#050c2a', mid: '#12306a', low: '#3f74a8', glow: '#d5e6ff', glowing: 0.26, lit: '#7f9ccc', shade: '#1b2f5c', clouds: 0.7, turn: 0.3, stars: 1, moon: true,
    sunlight: '#b8d2ff', sunPower: 2.7, above: '#5f86c9', below: '#2c3a5c', skyPower: 1.55, dry: '#8794ad', wet: '#46587c', shallow: '#2f6f93', deep: '#0d2a55', foam: '#e6f3ff', haze: 0.0013, bright: 1.12, lamps: 1 },
];

/** A bank of built-up clouds all round the horizon, as a relief: which way each bit faces, how far down it sits, how thick it is. */
export function cloudRelief(W = 1536, H = 384) {
  const high = new Float32Array(W * H), low = new Float32Array(W * H).fill(1), rnd = ((s) => () => (s = Math.imul(s ^ (s >>> 15), 2246822519) + 1 | 0, ((s ^ (s >>> 13)) >>> 0) / 4294967296))(77123);
  const puff = (cx, cy, r, z, floor) => {                     // each puff melts into the ones it touches
    const soft = r * 0.5;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d2 = (x - cx) ** 2 + (y - cy) ** 2; if (d2 > r * r) continue;
      const i = y * W + ((x % W) + W) % W, h = (Math.sqrt(r * r - d2) + z) * clamp((floor - y) / (r * 0.5 + 2) + 0.25), was = high[i], k = clamp(0.5 + 0.5 * (h - was) / soft);
      high[i] = was + (h - was) * k + soft * k * (1 - k) * (was > 0 ? 1 : 0.3); if (h > was) low[i] = clamp((y - (floor - r * 2.2)) / (r * 2.2));
    }
  };
  for (let n = 0; n < 34; n++) {                              // y runs down: the foot of the sky is the last row
    const far = n < 21, cx = rnd() * W, foot = far ? H * (0.87 + rnd() * 0.065) : H * (0.3 + rnd() * 0.36), s = far ? 12 + rnd() * 22 : 17 + rnd() * 24, wide = far ? 3 + rnd() * 3.4 : 2.6 + rnd() * 2.4;
    for (let k = 0; k < 120; k++) { const u = (rnd() + rnd() + rnd()) / 1.5 - 1, tall = (1 - u * u) * (far ? 2.5 : 1.5), v = rnd() ** 0.8, late = k / 120; puff(cx + u * s * wide, foot - v * tall * s, s * (0.62 - 0.42 * late + 0.2 * rnd()) * (1 - 0.4 * v) * (1 - 0.45 * Math.abs(u)), late * s * 0.5 * rnd(), foot + 1); }
  }
  const out = new Uint8Array(W * H * 4), at = (x, y) => high[clamp(y, 0, H - 1) * W + ((x % W) + W) % W];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, bump = (p, q) => at(p, q) + ((lumps(p * 0.055, q * 0.06) - 0.5) * 11 + (lumps(p * 0.13 + 3, q * 0.14) - 0.5) * 6 + (lumps(p * 0.31, q * 0.33 + 8) - 0.5) * 2.6), h = bump(x, y), gx = (bump(x - 1.5 | 0, y) - bump(x + 2, y)) * 0.27, gy = (bump(x, y - 2) - bump(x, y + 2)) * 0.25, l = Math.hypot(gx, gy, 1), j = ((H - 1 - y) * W + x) * 4;
    out[j] = 127 + 127 * clamp(gx / l, -1, 1); out[j + 1] = 127 + 127 * clamp(-gy / l, -1, 1); out[j + 2] = 255 * low[i]; out[j + 3] = 255 * clamp((h - 5) / 6.5) * (high[i] > 0.5 ? 1 : 0);
  }
  return { data: out, w: W, h: H };
}
/** Four kinds of smooth noise that repeat, for sand, water and weed. */
export function grain(S = 256) {
  const out = new Uint8Array(S * S * 4), wrap = (x, y, f, o) => { const u = x / S * f, v = y / S * f, a = x / S, b = y / S, n = (p, q) => lumps(p + o, q + o); return (n(u, v) * (1 - a) + n(u - f, v) * a) * (1 - b) + (n(u, v - f) * (1 - a) + n(u - f, v - f) * a) * b; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const j = (y * S + x) * 4; [[5, 11], [10, 31], [11, 57], [28, 83]].forEach(([f, o], k) => { out[j + k] = 255 * clamp((wrap(x, y, f, o) * 0.68 + wrap(x, y, f * 2.3 | 0, o + 7) * 0.32 - 0.5) * 1.7 + 0.5); }); }
  return { data: out, w: S, h: S };
}

export function makeSky({ THREE, TSL }) {
  const { Fn, uniform, vec2, vec3, vec4, float, texture, normalize, dot, cross, mix, pow, max, abs, atan, asin, fract, floor, sin, step, length, positionWorld, cameraPosition, clamp: cl } = TSL, smoothstep = ramp(TSL);
  const tex = (d, repeatY) => { const t = new THREE.DataTexture(d.data, d.w, d.h, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const relief = tex(cloudRelief(), false), noise = tex(grain(), true);
  const col = (h) => uniform(new THREE.Color(h)), U = {
    zenith: col('#000'), mid: col('#000'), low: col('#000'), glow: col('#000'), lit: col('#000'), shade: col('#000'), dry: col('#000'), wet: col('#000'), shallow: col('#000'), deep: col('#000'), foam: col('#000'),
    sun: uniform(new THREE.Vector3(0, 1, 0)), glowing: uniform(0), clouds: uniform(1), turn: uniform(0), stars: uniform(0), moon: uniform(0), haze: uniform(0.001), lamps: uniform(0), time: uniform(0),
  };
  /** The colour of clear air one way: haze takes it too, so that the ground ends in the sky. */
  const air = Fn(([d]) => {
    const y = max(d.y, 0), s = max(dot(d, U.sun), 0), flat = smoothstep(-0.4, 1, dot(normalize(vec3(d.x, 0.001, d.z)), normalize(vec3(U.sun.x, 0, U.sun.z))));
    const c = mix(mix(U.low, U.mid, smoothstep(0, 0.2, y).mul(mix(1, 0.72, flat))), U.zenith, smoothstep(0.1, 0.72, y));
    return c.add(U.glow.mul(U.glowing).mul(pow(s, 7).mul(0.42).add(pow(s, 60).mul(0.55))));
  });
  const sky = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)).toVar(), s = dot(d, U.sun).toVar(), c = air(d).toVar();
    // stars, only where it is dark
    const sp = vec2(atan(d.x, d.z).mul(46), asin(cl(d.y, -1, 1)).mul(52)), cell = floor(sp), h = fract(sin(dot(cell, vec2(127.1, 311.7))).mul(43758.5)), g = length(fract(sp).sub(vec2(0.3, 0.3).add(vec2(h, fract(h.mul(7.3))).mul(0.4))));
    c.addAssign(vec3(0.95, 0.97, 1).mul(step(0.86, h)).mul(smoothstep(0.075, 0.0, g)).mul(U.stars).mul(smoothstep(0.03, 0.3, d.y)).mul(fract(h.mul(31)).add(0.35)).mul(1.6));
    // the sun, or a moon with grey seas
    const disc = smoothstep(0.99935, 0.99965, s), moonDisc = smoothstep(0.99902, 0.99912, s), seas = texture(noise, d.xy.mul(3.1)).r;
    c.assign(mix(c, U.glow.mul(3.2), disc.mul(U.moon.oneMinus()))); c.assign(mix(c, U.glow.mul(mix(0.75, 1.5, seas)), moonDisc.mul(U.moon)));
    // clouds, lit as what they are: heaps
    const el = asin(cl(d.y, -1, 1)), uv = vec2(atan(d.x, d.z.negate()).div(6.28318).add(U.turn).add(U.time.mul(0.00022)), el.add(0.035).div(0.86)), t = texture(relief, uv);
    const right = normalize(cross(d, vec3(0, 1, 0))), up = cross(right, d), n = vec2(t.x, t.y).mul(2).sub(1), nz = max(float(1).sub(dot(n, n)), 0).sqrt();
    const face = n.x.mul(dot(U.sun, right)).add(n.y.mul(dot(U.sun, up))).sub(nz.mul(s)).mul(0.5).add(0.5), thin = t.a.oneMinus();
    const light = smoothstep(0.18, 0.86, face).mul(t.z.mul(-0.55).add(1)), body = mix(U.shade, U.lit, light).add(U.glow.mul(U.glowing).mul(pow(max(s, 0), 5)).mul(thin.mul(1.5).add(0.18)));
    const cover = t.a.mul(U.clouds).mul(smoothstep(0.0, 0.03, uv.y)).mul(smoothstep(1, 0.86, uv.y));
    return vec4(mix(c, mix(body, air(d), smoothstep(0.24, 0, d.y).mul(0.55)), cover), 1);
  });
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }); mat.colorNode = sky();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 32), mat); dome.renderOrder = -10; dome.frustumCulled = false;
  return {
    U, dome, noise, air,
    set(i) { const h = HOURS[i]; for (const k of ['zenith', 'mid', 'low', 'glow', 'lit', 'shade', 'dry', 'wet', 'shallow', 'deep', 'foam']) U[k].value.set(h[k]); U.sun.value.set(...h.sun); for (const k of ['glowing', 'clouds', 'turn', 'stars', 'haze', 'lamps']) U[k].value = h[k]; U.moon.value = h.moon ? 1 : 0; return h; },
  };
}
