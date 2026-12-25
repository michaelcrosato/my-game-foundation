import { ramp } from './ramp.js';
// Sand and sea are one sheet. Where the sea stands higher than the sand, the sheet is water; the tide is one number.
export function makeLand({ THREE, TSL }, sky, soft) {
  const { Fn, uniform, attribute, varying, vec2, vec3, vec4, float, texture, positionLocal, positionWorld, cameraPosition, normalize, dot, mix, pow, max, min, exp, sin, cos, abs, length, select, transformNormalToView, reflector, clamp } = TSL, smoothstep = ramp(TSL), { U, noise, air } = sky;
  const S = { tide: uniform(-1), on: uniform(0), z: uniform(-430), high: uniform(0), after: uniform(0), mirror: uniform(1) }, rounds = [0, 1, 2].map(() => uniform(new THREE.Vector4(0, 0, 0, 0)));
  const mirror = reflector({ resolutionScale: soft ? 0.3 : 0.55, bounces: false }); mirror.target.rotateX(-Math.PI / 2);
  const wave = Fn(([x, z]) => { const d = z.sub(S.z).sub(sin(x.mul(0.021)).mul(9)); return select(d.lessThan(0), S.after.add(S.high.sub(S.after).mul(exp(d.div(34).pow(2).negate()))), S.high.mul(exp(d.div(13).pow(2).negate()))).mul(S.on); });
  // the round waves that bells let go: how high here, which way it slopes, and how near the crest
  const round = Fn(([x, z]) => {
    let best = vec4(0, 0, 0, 0);
    for (const q of rounds) { const to = vec2(x, z).sub(q.xy), l = length(to).max(0.01), d = l.sub(q.z), front = exp(d.div(7).pow(2).negate()), tail = exp(d.div(15).pow(2).negate()), ahead = d.greaterThan(0), high = select(ahead, front, tail.mul(0.7).add(0.3)).mul(q.w).mul(d.lessThan(22).select(1, 0)), s = select(ahead, front.mul(d).mul(-2 / 49), tail.mul(d).mul(-1.4 / 225)).mul(q.w), one = vec4(high, to.x.div(l).mul(s), to.y.div(l).mul(s), exp(d.add(1.5).div(4.5).pow(2).negate()).mul(q.w.min(1))); best = select(high.greaterThan(best.x), one, best); }
    return best;
  });
  const raw = attribute('raw', 'float');
  const swell = Fn(([p, deep]) => sin(p.x.mul(0.21).add(U.time.mul(1.1))).mul(0.5).add(sin(p.y.mul(0.17).sub(U.time.mul(1.4)).add(p.x.mul(0.07))).mul(0.5)).mul(smoothstep(0.3, 5, deep)).mul(0.34));
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  const lvlV = Fn(() => { const w = S.tide.add(wave(positionLocal.x, positionLocal.z)).add(round(positionLocal.x, positionLocal.z).x); return w.add(swell(positionLocal.xz, w.sub(raw))); })();
  mat.positionNode = vec3(positionLocal.x, max(raw, lvlV), positionLocal.z);
  const h = varying(raw), lvl = varying(lvlV), sandN = varying(attribute('normal', 'vec3'));
  const p = positionWorld, away = length(cameraPosition.sub(p)), view = normalize(cameraPosition.sub(p));
  const big = texture(noise, p.xz.mul(0.0105)), small = texture(noise, p.xz.mul(0.09)), fine = texture(noise, p.xz.mul(0.55)), grit = texture(noise, p.xz.mul(2.3));
  const depth = lvl.sub(h), water = smoothstep(0.0, 0.07, depth), over = lvl.negate().add(h).add(big.g.sub(0.5).mul(0.5));
  const wet = smoothstep(1.7, 0.12, over), pool = smoothstep(0.98, 0.32, over.add(small.r.sub(0.5).mul(0.2)));
  // ripples the last tide left
  const phase = p.x.mul(0.75).add(p.z.mul(2.3)).add(big.r.mul(15)).add(small.g.mul(3.2)), near = exp(away.mul(-0.022)).mul(water.oneMinus());
  const rip = cos(phase).mul(near).mul(mix(0.42, 0.05, pool));
  const w1 = texture(noise, p.xz.mul(0.034).add(vec2(U.time.mul(0.009), U.time.mul(0.006)))), w2 = texture(noise, p.xz.mul(0.13).sub(vec2(U.time.mul(0.012), U.time.mul(-0.016))));
  const chop = vec2(w1.g.add(w2.b), w1.b.add(w2.g)).sub(1).mul(mix(0.035, 0.24, water.mul(smoothstep(0.05, 1.6, depth)))).mul(exp(away.mul(-0.0022)));
  const e = 1.6, wv = wave(p.x, p.z), slope = wave(p.x, p.z.add(e)).sub(wave(p.x, p.z.sub(e))).div(e * 2), rnd = round(p.x, p.z).toVar();
  const up = normalize(mix(sandN, vec3(rnd.y.negate(), 1, slope.add(rnd.z).negate()), water)), n = normalize(up.add(vec3(rip.mul(0.31).add(chop.x), 0, rip.mul(0.95).add(chop.y))));
  mat.normalNode = transformNormalToView(n);
  // colours
  const sand = mix(U.dry, U.wet, wet).mul(small.a.mul(0.24).add(fine.b.mul(0.2)).add(grit.a.sub(0.5).mul(0.34).mul(exp(away.mul(-0.03)))).add(0.78)).mul(sin(phase).mul(near).mul(0.2).add(1)).mul(big.b.mul(0.3).add(0.85));
  const sea = mix(U.shallow, U.deep, smoothstep(0.4, 4.5, depth.add(big.r.sub(0.5).mul(1.6)))), seen = mix(sand, sea, water.mul(smoothstep(-0.25, 1.3, depth)));
  // the sky and everything standing, upside down
  const flat = clamp(slope.abs().add(length(rnd.yz)).mul(-3).add(1), 0, 1), look = pow(float(1).sub(clamp(view.y, 0, 1)), 2.6), off = n.xz.sub(up.xz).mul(vec2(0.5, 0.9)).mul(0.2);
  mirror.uvNode = mirror.uvNode.add(off);
  const bounce = vec3(view.x.negate(), view.y.max(0.02), view.z.negate()), seenSky = air(normalize(bounce.add(vec3(n.x, 0, n.z).mul(0.5)))), given = mix(seenSky, mirror.rgb, S.mirror.mul(flat).mul(smoothstep(900, 500, away)));
  const shine = max(pool.mul(water.oneMinus()).mul(look.mul(0.8).add(0.14)), water.mul(look.mul(0.82).add(0.1)));
  // foam: where the sea is thinnest, and on the crest
  const lace = smoothstep(0.42, 0.7, w2.r.mul(0.6).add(fine.g.mul(0.4))), edge = water.mul(smoothstep(0.3, 0.02, depth)).mul(lace).mul(0.8);
  const crest = smoothstep(0.3, 0.95, wv.sub(S.after).div(max(S.high.sub(S.after), 0.01))).mul(smoothstep(-0.02, -0.12, slope).mul(0.5).add(0.5)).mul(smoothstep(4.5, 6, S.high)).mul(smoothstep(0.3, 0.62, small.r.mul(0.6).add(fine.g.mul(0.55)))), streaks = smoothstep(0.12, 0.5, slope.abs()).mul(smoothstep(0.5, 0.74, texture(noise, vec2(p.x.mul(0.12), p.z.mul(0.02).add(p.y.mul(0.05)).sub(U.time.mul(0.12)))).g)).mul(0.6);
  const lip = rnd.w.mul(smoothstep(0.26, 0.56, small.r.mul(0.55).add(fine.g.mul(0.5)))).add(smoothstep(0.25, 0.9, rnd.x).mul(lace).mul(0.55));
  const foam = clamp(edge.add(crest).add(streaks).add(lip), 0, 1).mul(water);
  mat.colorNode = mix(seen.mul(shine.oneMinus()), U.foam, foam);
  mat.emissiveNode = given.mul(shine).mul(foam.oneMinus()).add(U.shallow.mul(smoothstep(2, 9, wv)).mul(0.18).mul(water)).add(U.shallow.mul(smoothstep(0.3, 3, rnd.x)).mul(foam.oneMinus()).mul(0.42).mul(water));
  mat.roughnessNode = mix(0.95, 0.5, wet);
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.receiveShadow = true; mesh.frustumCulled = false;
  const cache = [];
  /** The sheet for one place: close-set in the middle, wide apart out where nobody flies. */
  const sheet = (P) => {
    const N = 232, at = (i) => { const u = i / N * 2 - 1, a = Math.abs(u); return Math.sign(u) * (a < 0.8 ? a * 475 : 380 + ((a - 0.8) / 0.2) ** 2.4 * 2300); }, W = N + 1, pos = new Float32Array(W * W * 3), nor = new Float32Array(W * W * 3), hh = new Float32Array(W * W), idx = new Uint32Array(N * N * 6);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i, x = at(i), z = at(j), y = P.ground(x, z); pos.set([x, y, z], k * 3); hh[k] = y; const gx = P.ground(x + 1.5, z) - y, gz = P.ground(x, z + 1.5) - y, l = Math.hypot(gx, 1.5, gz); nor.set([-gx / l, 1.5 / l, -gz / l], k * 3); }
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.set((i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], o); o += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('raw', new THREE.BufferAttribute(hh, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
  };
  return {
    mesh, target: mirror.target, S, reflector: mirror.reflector,
    place(P) { mesh.geometry = cache[P.i] ??= sheet(P); },
    sea(s) { S.tide.value = s.tide; S.on.value = s.on ? 1 : 0; S.z.value = s.z; S.high.value = s.high; S.after.value = s.after; const rs = [...(s.rings ?? [])].sort((a, b) => b.amp - a.amp); rounds.forEach((u, i) => { const q = rs[i]; if (q) u.value.set(q.x, q.z, q.r, q.amp); else u.value.set(0, 0, 0, 0); }); mirror.target.position.y = s.tide + (s.at ?? 0); mirror.target.updateMatrixWorld(); },
  };
}
