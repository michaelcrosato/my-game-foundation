// The materials, and the light of each evening. Snow, moss and rock; milky water that glows; wood, fur and paper that take their colour from the clay.
export const WATERS = ['#4fd8cf', '#ffd21f', '#ff5b98', '#ff7a18', '#3b78ff', '#45d04e', '#a052ff', '#fff2fb'];
export const ICE = '#9fc3e4';
// sun: which way it comes from, its colour and strength. sky: top and horizon. air: light from above and from below, strength
export const HOURS = [
  { sun: [-7, 5.5, 4], hue: '#ffb890', power: 1.25, top: '#1f2c74', low: '#d98f98', up: '#6c8eea', down: '#463f70', air: 1.2, stars: 0.35, lamps: 1, snow: 0.25, north: 0 },
  { sun: [5, 9, 3], hue: '#a9c0ff', power: 1.35, top: '#0b1236', low: '#3a5a9a', up: '#6c82c4', down: '#2c2b55', air: 0.95, stars: 1, lamps: 1.25, snow: 0.1, north: 0 },
  { sun: [2, 9, 5], hue: '#c3d0ff', power: 1.1, top: '#27335a', low: '#6b7eae', up: '#8a9bd4', down: '#46456c', air: 1.12, stars: 0, lamps: 1.25, snow: 1, north: 0 },
  { sun: [7, 6, 4], hue: '#ffc99a', power: 2.9, top: '#5f98dc', low: '#ffcdb8', up: '#8fb4ff', down: '#6f6690', air: 0.95, stars: 0, lamps: 0.6, snow: 0, north: 0 },
  { sun: [6, 9, 3], hue: '#fff0d8', power: 2.75, top: '#2f78d0', low: '#b4dcff', up: '#8dbbff', down: '#6c7098', air: 0.9, stars: 0, lamps: 0.45, snow: 0, north: 0 },
  { sun: [-8, 4.2, 3], hue: '#ff9b4c', power: 3.2, top: '#5057a6', low: '#ffb060', up: '#8f86e0', down: '#6a405c', air: 1.0, stars: 0.1, lamps: 1, snow: 0, north: 0 },
  { sun: [-3, 9, 4], hue: '#b4e4ea', power: 1.05, top: '#050c24', low: '#1c4a66', up: '#4676b8', down: '#26304e', air: 0.8, stars: 1, lamps: 1.3, snow: 0, north: 1 },
  { sun: [6, 5, 5], hue: '#ffc2a8', power: 2.4, top: '#4a4f94', low: '#ffb6a0', up: '#a3abe6', down: '#6c567c', air: 1.4, stars: 0.3, lamps: 1, snow: 0.35, north: 0 },
  { sun: [7, 8, 5], hue: '#ffe7b8', power: 2.9, top: '#4aa2e2', low: '#ffe9c4', up: '#a9d0ff', down: '#7a8a68', air: 0.95, stars: 0, lamps: 0.5, snow: 0, north: 0 },
  { sun: [-7, 6, 4], hue: '#ffb088', power: 1.15, top: '#1a2468', low: '#e08a90', up: '#5f80e6', down: '#3b3064', air: 0.98, stars: 0.9, lamps: 1.25, snow: 0.12, north: 0.35 },
  { sun: [4, 8, 4], hue: '#e8ecff', power: 1.35, top: '#0d1438', low: '#46548e', up: '#5a74c4', down: '#2a2848', air: 0.72, stars: 0.8, lamps: 1.35, snow: 0, north: 0 },
  { sun: [-4, 9, 5], hue: '#ffe4d4', power: 1.7, top: '#6d82ae', low: '#c9c3d4', up: '#93a8dc', down: '#5c5874', air: 1.25, stars: 0, lamps: 1.1, snow: 1, north: 0 },
];

export function paint(THREE, TSL) {
  const { vec2, vec3, vec4, float, uniform, attribute, positionWorld, positionLocal, normalWorld, screenUV, time, mix, smoothstep, clamp, sin, cos, fract, floor, abs, pow, dot, max, min, length, mx_noise_float, uv, exp, cameraPosition, normalize } = TSL;
  const col = (c) => uniform(new THREE.Color(c));
  const U = { cold: uniform(1), lamps: uniform(1), top: col('#27306e'), low: col('#e39aa2'), horizon: uniform(0.2), stars: uniform(0), north: uniform(0), lake: col('#4fd8cf'), wake: uniform(0), aspect: uniform(1.6), skyLight: col('#7d93e6') };
  const P = positionWorld, N = normalWorld, view = normalize(cameraPosition.sub(P)), edge = pow(max(dot(view, N), 0).oneMinus(), 3);
  const snowy = vec3(0.86, 0.905, 1.0), grain = fract(sin(dot(floor(P.mul(34)), vec3(12.99, 78.2, 37.7))).mul(43758.5));
  const standard = (o = {}) => { const m = new THREE.MeshStandardNodeMaterial(o); m.metalness = 0; return m; };

  // the northern lights fall on the snow too, in slow green and violet curtains
  const nq = P.xz.mul(vec2(0.13, 0.3)), nb = mx_noise_float(vec3(nq.x.add(time.mul(0.035)), nq.y, time.mul(0.06))), lights = mix(vec3(0.05, 0.62, 0.36), vec3(0.42, 0.16, 0.8), smoothstep(-0.25, 0.35, mx_noise_float(vec3(nq.mul(0.8).add(5), time.mul(0.05))))).mul(smoothstep(-0.12, 0.42, nb)).mul(U.north).mul(max(N.y, 0).mul(0.8).add(0.2));
  const ground = standard({ roughness: 0.94 });
  { const aux = attribute('aux', 'vec4'), glow = attribute('glow', 'vec3'), n1 = mx_noise_float(P.mul(1.7)), n2 = mx_noise_float(P.mul(6.5)), flat = smoothstep(0.7, 0.93, N.y.add(n2.mul(0.06)));
    const thaw = smoothstep(0.3, 0.62, aux.x.add(n1.mul(0.16)).add(n2.mul(0.1)).add(U.cold.oneMinus().mul(0.22)).add(U.wake.mul(1.2))).mul(aux.y.oneMinus().max(U.wake));
    const moss = mix(vec3(0.115, 0.23, 0.075), vec3(0.27, 0.42, 0.12), n2.mul(0.5).add(0.5)), rock = mix(vec3(0.19, 0.17, 0.235), vec3(0.33, 0.3, 0.36), n2.mul(0.5).add(0.5)), wet = vec3(0.12, 0.11, 0.16);
    const cover = mix(snowy.mul(n1.mul(0.05).add(0.98)), moss, thaw), side = mix(rock, snowy.mul(0.93), smoothstep(0.35, 0.9, aux.y).mul(U.wake.oneMinus()).mul(0.9)), hill = mix(side, cover, flat), out = mix(hill, wet, smoothstep(0.55, 0.85, aux.z));
    ground.colorNode = out; ground.emissiveNode = out.mul(glow).add(edge.mul(U.skyLight).mul(0.05)).add(step3(grain).mul(flat).mul(thaw.oneMinus()).mul(0.35)).add(out.mul(lights).mul(0.75)); }
  function step3(g) { return smoothstep(0.9965, 1, g); }

  /** Everything pressed out of clay. `tint` multiplies, and its fourth number is extra glow. */
  const clayed = ({ alpha = false, fur = 0 } = {}) => {
    const m = standard({ roughness: 0.82 }), c = attribute('color', 'vec3'), fx = attribute('fx', 'vec2'), n = mx_noise_float(P.mul(fur ? 0.75 : 5)), fine = fur ? mx_noise_float(P.mul(vec3(2.6, 5, 2.6))) : n;
    const lies = smoothstep(0, 0.16, N.y.mul(fur ? 1.05 : 1).add(n.mul(fur ? 0.34 : 0.12)).sub(mix(float(1.35), float(fur ? -0.95 : 0.42), U.cold))).mul(fx.y);
    const base = c.mul(fur ? fine.mul(0.2).add(1) : 1); return { m, base, lies, fx };
  };
  const prop = (tinted = true) => { const { m, base, lies, fx } = clayed(), t = tinted ? attribute('tint', 'vec4') : vec4(1, 1, 1, 0), c = mix(base.mul(t.rgb), snowy, lies); m.colorNode = c; m.emissiveNode = base.mul(t.rgb).mul(fx.x).mul(U.lamps).mul(lies.oneMinus()).add(c.mul(t.w)).add(edge.mul(U.skyLight).mul(0.16)); return m; };
  const bear = () => { const { m, base, lies, fx } = clayed({ fur: 1 }), c = mix(base, snowy, lies); m.colorNode = c; m.roughness = 0.95; m.emissiveNode = edge.mul(U.skyLight).mul(0.12).add(base.mul(fx.x)).add(c.mul(lights).mul(0.7)); return m; };

  /** Milky water: slow veins of light, foam at the rim, and a glow of its own. tint: colour, and 0 for ice, 1 for hot, 2 for pearl. */
  const vein = (p, k) => pow(abs(mx_noise_float(vec3(p.mul(k), time.mul(0.16)))).oneMinus(), 7);
  const milky = (t, w) => { const p = P.xz, a = vein(p, 1.5), b = vein(p.add(vec2(3.7, 1.9)).add(a.mul(0.12)), 3.1), hot = clamp(w, 0, 1), pearl = smoothstep(1.3, 1.9, w), hue = mx_noise_float(vec3(p.mul(0.9), time.mul(0.12)));
    const opal = mix(mix(vec3(1.0, 0.62, 0.8), vec3(0.62, 0.86, 1.0), smoothstep(-0.35, 0.1, hue)), vec3(1.0, 0.9, 0.6), smoothstep(0.12, 0.45, hue)), c = mix(t, opal, pearl.mul(0.85));
    return { c: mix(c.mul(0.82), c.add(0.22), a.mul(0.5).add(b.mul(0.35))).mul(mix(float(0.92), float(1), hot)), e: c.mul(a.mul(0.5).add(b.mul(0.35)).add(0.42)).mul(hot).add(vec3(a.mul(b).mul(0.5)).mul(hot)) }; };
  const water = standard({ roughness: 0.22 }); { const t = attribute('tint', 'vec4'), w = milky(t.rgb, t.w); water.colorNode = w.c; water.emissiveNode = w.e.mul(0.62); }
  const fall = standard({ roughness: 0.3, side: THREE.DoubleSide }); { const t = attribute('tint', 'vec4'), q = uv(), s = mx_noise_float(vec3(q.x.mul(11).add(P.x.mul(3)), q.y.mul(1.7).sub(time.mul(1.5)), P.z)), s2 = mx_noise_float(vec3(q.x.mul(24), q.y.mul(3).sub(time.mul(2.4)), P.x)), foam = smoothstep(0.1, 0.55, s.add(s2.mul(0.6)).add(smoothstep(0.55, 1, q.y).mul(0.4)));
    const c = mix(t.rgb, vec3(1), foam.mul(0.62)); fall.colorNode = c; fall.emissiveNode = c.mul(0.42); }
  const lake = standard({ roughness: 0.25 }); { const p = P.xz, a = vein(p, 0.55), b = vein(p.add(vec2(3.7, 1.9)), 1.2), c = mix(U.lake, U.lake.add(0.22), a.mul(0.28).add(b.mul(0.16))); lake.colorNode = c.mul(0.85); lake.emissiveNode = c.mul(0.2); }

  /** Soft balls of steam and light, always turned our way. */
  const soft = (add) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }), t = attribute('tint', 'vec4'), q = uv().sub(0.5).mul(2), r = length(q); m.colorNode = t.rgb; m.fog = false;
    m.opacityNode = add ? t.w.mul(pow(clamp(r.oneMinus(), 0, 1), 2.2)) : t.w.mul(smoothstep(1, 0.15, r.add(mx_noise_float(vec3(q.mul(1.4), t.w.mul(9).add(time.mul(0.3)))).mul(0.38)))); return m; };
  const spark = new THREE.MeshBasicNodeMaterial(); spark.colorNode = attribute('tint', 'vec4').rgb;
  const mark = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); { const c = uniform(new THREE.Color('#fff2c8')), k = uniform(1); mark.colorNode = c; mark.opacityNode = k; mark.fog = false; U.mark = c; U.markK = k; }

  // the sky behind the big one: from the horizon up, wherever that lies on the glass
  const sky = (() => { const up = U.horizon.sub(screenUV.y), h = smoothstep(-0.02, 0.4, up), q = vec2(screenUV.x.mul(U.aspect), up), cell = floor(q.mul(46)), hash = fract(sin(dot(cell, vec2(127.1, 311.7))).mul(43758.5)), hash2 = fract(hash.mul(91.7)), at = fract(q.mul(46)).sub(vec2(hash2.mul(0.6).add(0.2), fract(hash2.mul(17)).mul(0.6).add(0.2)));
    const star = smoothstep(0.13, 0.0, length(at)).mul(smoothstep(0.86, 0.97, hash)).mul(sin(time.mul(1.3).add(hash.mul(40))).mul(0.3).add(0.7)).mul(U.stars).mul(smoothstep(0.02, 0.2, up));
    const bend = sin(q.x.mul(2.6).add(time.mul(0.09))).mul(0.09).add(sin(q.x.mul(5.7).sub(time.mul(0.13))).mul(0.035)), ray = mx_noise_float(vec3(q.x.mul(9).add(bend.mul(8)), time.mul(0.2), 2.0)).mul(0.5).add(0.5), y = up.sub(bend).sub(0.2), band = smoothstep(-0.05, 0.02, y).mul(exp(y.mul(-7).min(0))).mul(ray.mul(0.8).add(0.25));
    const aurora = mix(vec3(0.15, 0.95, 0.6), vec3(0.62, 0.3, 1.0), smoothstep(0.0, 0.3, y)).mul(band).mul(U.north).mul(0.75);
    return mix(U.low, U.top, h).add(vec3(star)).add(aurora); })();
  return { U, ground, prop, bear, water, fall, lake, soft, spark, mark, sky };
}
