// The light of this one place, written as a function: the white church through the front pipes, the hole in the roof, the
// sun's bounce off warm pine, the slits of the Swell box and the lamp in it. Only the sun itself is a real lamp with shadows.
import { ROOM, SKY } from './place.js';

export function makeLight(TSL, THREE) {
  const { vec2, vec3, float, uniform, positionWorld, normalWorld, cameraPosition, reflect, smoothstep, mix, exp, abs, sin, dot, max, min, step, clamp, normalize, length, pow, fract, floor, mx_noise_float, Fn, attribute } = TSL;
  const U = {
    sun: uniform(new THREE.Vector3(0, 1, 1.9)), power: uniform(1), late: uniform(0),
    focus: uniform(new THREE.Vector4(0, 0, 0.05, 0)), lamp: uniform(1),
  };
  const NAVE = vec3(0.93, 0.97, 1.0), WARM = vec3(1.0, 0.82, 0.56);
  const inBox = (P) => smoothstep(1.2, 1.3, P.x).mul(smoothstep(-0.62, -0.7, P.z)).mul(smoothstep(3.5, 3.42, P.y)).mul(smoothstep(0.3, 0.38, P.y));

  /** How much light, and what colour, falls on a place that faces N. */
  const room = Fn(([P, N]) => {
    const box = inBox(P);
    const deep = exp(P.z.sub(4.6).mul(0.34)), high = smoothstep(-0.3, 2.6, P.y), front = smoothstep(2.7, 3.3, P.z);
    const nave = NAVE.mul(0.95).mul(pow(N.z.mul(0.5).add(0.5), 1.7)).mul(deep).mul(mix(high.mul(0.85).add(0.12), float(0.95), front));
    const toHole = vec3(SKY.x, ROOM.high, SKY.z).sub(P), hd = length(toHole), hole = max(dot(N, toHole.div(hd)).mul(0.8).add(0.2), 0).mul(7).div(hd.mul(hd).add(9));
    const toSun = U.sun.sub(P), sd = length(toSun), bounce = max(dot(N, toSun.div(sd)).mul(0.6).add(0.4), 0).div(sd.mul(sd).mul(0.9).add(1.1));
    const open = nave.add(vec3(0.72, 0.82, 1.0).mul(hole)).add(WARM.mul(bounce).mul(U.power).mul(0.95)).add(vec3(0.05, 0.038, 0.029));
    // inside the box: slits of white from the slats, and one caged lamp
    const slit = smoothstep(0.35, 0.95, sin(P.y.mul(26.2).add(P.z.mul(7)))).mul(max(N.z, 0).mul(0.9).add(0.1)).mul(smoothstep(1.2, 1.6, P.y)).mul(exp(P.z.add(0.7).mul(0.34)));
    const toLamp = vec3(3.5, 3.02, -2.62).sub(P), ld = length(toLamp), lamp = max(dot(N, toLamp.div(ld)).mul(0.8).add(0.2), 0).div(ld.mul(ld).add(0.22));
    const shut = NAVE.mul(slit).mul(0.8).add(vec3(1.0, 0.84, 0.64).mul(lamp).mul(1.65).mul(U.lamp)).add(vec3(0.05, 0.036, 0.026));
    return mix(open, shut, box).mul(mix(vec3(1), vec3(1.02, 0.95, 0.87), U.late));
  });

  /** What shiny metal sees in a direction: bright church, dark timber, the hole above, pine below. */
  const seen = Fn(([P, R]) => {
    const box = inBox(P), bars = smoothstep(-0.1, 0.35, sin(R.x.mul(13).add(P.x.mul(2.2)))).mul(0.75).add(0.25);
    const nave = smoothstep(0.12, 0.62, R.z).mul(bars).mul(exp(P.z.sub(4.6).mul(0.2))).mul(smoothstep(-0.7, 0.1, R.y));
    const back = smoothstep(0.35, 0.9, R.z.negate()).mul(0.1);
    const hole = smoothstep(0.72, 0.95, R.y).mul(0.9);
    const open = vec3(1.0, 1.01, 1.0).mul(nave).mul(1.25).add(vec3(0.8, 0.9, 1).mul(hole)).add(WARM.mul(back)).add(vec3(0.3, 0.2, 0.12).mul(smoothstep(0.1, -0.8, R.y)).mul(0.5)).add(vec3(0.07, 0.055, 0.042));
    const toLamp = normalize(vec3(3.5, 3.02, -2.62).sub(P)), spot = pow(max(dot(R, toLamp), 0), 24).mul(1.6);
    const shut = vec3(1, 0.88, 0.7).mul(spot.add(0.1)).add(NAVE.mul(smoothstep(0.55, 0.95, R.z)).mul(smoothstep(0, 0.7, sin(R.y.mul(40)))).mul(0.5));
    return mix(open, shut, box);
  });

  const P = positionWorld, N = normalWorld;
  /** albedo -> a material lit by the room, with the real sun on top. */
  function lit(albedo, { rough = 0.85, ao = null, shine = null, side = THREE.FrontSide, glow = null } = {}) {
    const m = new THREE.MeshStandardNodeMaterial({ side });
    m.colorNode = albedo; m.roughness = rough; m.metalness = 0; m.shadowSide = THREE.DoubleSide;   // back faces alone let the sun in at every joint
    let e = albedo.mul(room(P, N)); if (ao) e = e.mul(ao); if (shine) e = e.add(shine); if (glow) e = e.add(glow);
    m.emissiveNode = e; return m;
  }

  // ---- pine: planks with grain, seams, knots and nails, laid along one axis ----
  const hash1 = (v) => fract(sin(v.mul(127.1)).mul(43758.5453));
  function pine({ along = 'x', wide = 0.17, tone = [0.78, 0.6, 0.385], dirt = 0.25, dark = 1, ao = null, seams = true } = {}) {
    const [a, b, c] = along === 'x' ? [P.x, P.z, P.y] : along === 'z' ? [P.z, P.x, P.y] : [P.y, P.x, P.z];
    const across = b.add(c.mul(along === 'y' ? 1 : 0.999)), n = floor(across.div(wide)), f = fract(across.div(wide)), h = hash1(n);
    const shift = a.add(h.mul(31));
    const grain = mx_noise_float(vec3(shift.mul(1.1), across.mul(34), h.mul(9))).mul(0.5).add(0.5), fine = mx_noise_float(vec3(shift.mul(5), across.mul(150), h)).mul(0.5).add(0.5);
    const rings = smoothstep(0.35, 0.75, grain), knot = smoothstep(0.62, 0.8, mx_noise_float(vec3(shift.mul(2.1), across.mul(9), h.mul(5))));
    const base = vec3(...tone), old = base.mul(vec3(0.7, 0.58, 0.47));
    let col = mix(base.mul(1.06), old, rings.mul(0.62).add(fine.mul(0.2))).mul(h.mul(0.2).add(0.88));
    col = mix(col, vec3(0.25, 0.135, 0.07), knot.mul(0.75));
    const dust = smoothstep(0.35, 0.8, mx_noise_float(P.mul(1.7)).mul(0.5).add(0.5)).mul(smoothstep(0.5, 0.95, N.y));
    col = mix(col, vec3(0.62, 0.55, 0.46), dust.mul(dirt));
    if (seams) col = col.mul(mix(float(0.3), float(1), smoothstep(0.0, 0.035, min(f, f.oneMinus()))));
    return lit(col.mul(dark), { ao, rough: 0.82 });
  }

  // ---- organ metal: tin and lead that set in spots ----
  function metal({ ao = null, tone = [0.66, 0.672, 0.655], spots = 1, shine = 0.62, dark = null } = {}) {
    const cell = mx_noise_float(P.mul(vec3(74, 62, 74))).mul(0.5).add(0.5), small = mx_noise_float(P.mul(60)).mul(0.5).add(0.5), cloud = mx_noise_float(P.mul(vec3(5, 1.6, 5))).mul(0.5).add(0.5);
    const spot = smoothstep(0.44, 0.58, cell.add(small.sub(0.5).mul(0.22)));   // mx_worley_noise_float would be truer, but it crashes the software driver the tools use
    let col = vec3(...tone).mul(mix(float(1.05), float(0.84), spot.mul(0.8 * spots).mul(smoothstep(6.5, 1.1, length(cameraPosition.sub(P))).mul(0.8).add(0.2)))).mul(cloud.mul(0.3).add(0.8));
    if (dark) col = col.mul(dark);
    const V = normalize(cameraPosition.sub(P)), Nn = N, R = reflect(V.negate(), Nn), edge = pow(max(dot(V, Nn), 0).oneMinus(), 2.5);
    const near = smoothstep(U.focus.z.mul(1.5), U.focus.z.mul(1.1), length(P.xz.sub(U.focus.xy))).mul(U.focus.w);
    const s = seen(P, R).mul(edge.mul(0.75).add(spot.mul(-0.12)).add(shine)).mul(col).mul(ao ?? 1).mul(dark ?? 1);
    return lit(col.mul(0.4), { rough: 0.3, ao, shine: s.mul(1.55).add(col.mul(near).mul(0.13)) });
  }
  return { U, room, lit, pine, metal, P, N, hash1 };
}
