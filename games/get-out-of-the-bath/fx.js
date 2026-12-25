// Suds, muck, steam, rings and marks on the ground.
import { slamSize } from './rules.js';
import { floorAt, TOP } from './place.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeFx({ THREE, TSL }, scene, paint) {
  const { vec2, vec3, float, uv, smoothstep, mix, attribute, texture, sin, abs, positionLocal } = TSL, o = new THREE.Object3D(), c = new THREE.Color();
  // solid little balls: foam and muck
  const pool = (geo, mat, most, order = 0) => { const m = new THREE.InstancedMesh(geo, mat, most); m.frustumCulled = false; m.count = 0; m.renderOrder = order; m.setColorAt(0, c.set('#fff')); scene.add(m); return { m, most, list: [] }; };
  const foamM = new THREE.MeshStandardNodeMaterial({ roughness: 0.5 }); foamM.emissiveNode = vec3(0.12, 0.2, 0.22);
  const foam = pool(new THREE.SphereGeometry(1, 9, 7), foamM, 700); foam.m.castShadow = false;
  const bubM = new THREE.MeshStandardNodeMaterial({ roughness: 0.05, transparent: true, depthWrite: false }); const e = paint.rim(2.2); bubM.colorNode = mix(vec3(1), mix(vec3(1, 0.55, 0.85), vec3(0.4, 1, 0.95), sin(positionLocal.y.mul(5).add(paint.U.t)).mul(0.5).add(0.5)), 0.6); bubM.emissiveNode = bubM.colorNode.mul(e).mul(0.7); bubM.opacityNode = e.mul(0.85).add(0.07);
  const bub = pool(new THREE.SphereGeometry(1, 16, 12), bubM, 140, 6);
  // steam: soft patches that face you
  const steamG = new THREE.PlaneGeometry(2, 2), lifeA = new THREE.InstancedBufferAttribute(new Float32Array(190), 1), steamM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); steamG.setAttribute('life', lifeA);
  { const q = uv(), d = q.sub(0.5).length().mul(2), n = texture(paint.grain, q.mul(0.33).add(attribute('life', 'float').mul(0.13))).r; steamM.colorNode = mix(paint.U.low, vec3(1), 0.62); steamM.opacityNode = smoothstep(1, 0.1, d.add(n.sub(0.5).mul(0.9))).mul(attribute('life', 'float')); }
  const steam = pool(steamG, steamM, 190, 7);
  // marks on the ground
  const mark = (color, soft) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), q = uv().sub(0.5).length().mul(2), fill = TSL.uniform(0.2), a = TSL.uniform(1); m.colorNode = TSL.color(color); m.opacityNode = smoothstep(1, 0.97, q).mul(smoothstep(soft, soft + 0.05, q).add(smoothstep(fill, fill.sub(0.04), q).mul(0.4)).add(0.1)).mul(a).min(1); m.polygonOffset = true; m.polygonOffsetFactor = -4; m.polygonOffsetUnits = -4; const o2 = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), m); o2.renderOrder = 3; o2.visible = false; o2.userData = { fill, a }; scene.add(o2); return o2; };
  const land = mark('#ffffff', 0.9), dangers = Array.from({ length: 10 }, () => mark('#ff1f5a', 0.86)), clods = Array.from({ length: 4 }, () => mark('#ff1f5a', 0.93));
  // the brush's trail through the air
  const TR = 40, tp = new Float32Array(TR * 6), ta = new Float32Array(TR * 2), ti = []; for (let i = 0; i < TR; i++) { ta[i * 2] = ta[i * 2 + 1] = 1 - i / (TR - 1); if (i) ti.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('fade', new THREE.BufferAttribute(ta, 1)); tg.setIndex(ti); const trM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); const trA = TSL.uniform(0); trM.colorNode = mix(vec3(0.35, 0.95, 1), vec3(1), attribute('fade', 'float')); trM.opacityNode = attribute('fade', 'float').mul(trA).mul(0.75); const trail = new THREE.Mesh(tg, trM); trail.frustumCulled = false; trail.renderOrder = 6; scene.add(trail); const tl = [];
  // the splash of a slam: a crown that opens
  const crownG = new THREE.LatheGeometry([[0.9, 0], [1, 0.12], [1.06, 0.34], [1.02, 0.1], [0.98, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 44), crowns = Array.from({ length: 4 }, () => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), a = TSL.uniform(0); m.colorNode = mix(vec3(0.45, 0.95, 0.98), vec3(1), uv().y); m.opacityNode = a.mul(0.85); const x = new THREE.Mesh(crownG, m); x.visible = false; x.renderOrder = 5; x.userData = { a, t: 9, r: 1 }; scene.add(x); return x; }); let cr = 0;
  // the flash where a hit lands: a star, bigger the harder
  const starM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false }), starA = new THREE.InstancedBufferAttribute(new Float32Array(24), 1), starG = new THREE.PlaneGeometry(2, 2); starG.setAttribute('life', starA);
  { const q = uv().sub(0.5).mul(2), a = TSL.atan(q.y, q.x), d = q.length(), k = attribute('life', 'float'), spike = TSL.pow(abs(TSL.cos(a.mul(4))), 5).mul(0.6).add(0.4), inner = d.div(spike); starM.colorNode = mix(vec3(1, 1, 1), mix(vec3(1, 0.95, 0.6), vec3(0.35, 0.95, 1), smoothstep(0.8, 0.95, inner)), smoothstep(0.6, 0.8, inner)); starM.opacityNode = smoothstep(1, 0.94, inner).mul(smoothstep(k.mul(1.15).sub(0.45), k.mul(1.15).sub(0.2), inner)); }
  const stars = new THREE.InstancedMesh(starG, starM, 24); stars.frustumCulled = false; stars.renderOrder = 9; stars.count = 0; scene.add(stars); const starL = [];
  const R = (a, b) => a + Math.random() * (b - a);
  const put = (p, q) => { if (p.list.length >= p.most) p.list.shift(); p.list.push(q); };
  const fx = {
    foam: (x, y, z, n, v, size = 0.2, col = '#ffffff', upv = 1) => { for (let i = 0; i < n; i++) { const a = R(0, 6.283), h = R(0.1, 1), s = v * R(0.35, 1); put(foam, { x: x + Math.sin(a) * 0.2, y: y + R(0, 0.3), z: z + Math.cos(a) * 0.2, vx: Math.sin(a) * s * (1.15 - h * 0.6), vy: v * h * upv * 0.9, vz: Math.cos(a) * s * (1.15 - h * 0.6), r: size * R(0.45, 1.25), t: 0, T: R(0.45, 1), g: 20, col }); } },
    bubbles: (x, y, z, n, spread = 1, size = 0.3) => { for (let i = 0; i < n; i++) put(bub, { x: x + R(-spread, spread), y: y + R(0, spread), z: z + R(-spread, spread), vx: R(-1, 1), vy: R(0.8, 2.6), vz: R(-1, 1), r: size * R(0.35, 1.3), t: 0, T: R(1.1, 2.6), g: -0.4, w: R(0, 6) }); },
    steam: (x, y, z, r, T = 2.6, a = 0.4, vy = 1.4) => put(steam, { x, y, z, vx: R(-0.4, 0.4), vy: vy * R(0.7, 1.3), vz: R(-0.4, 0.4), r, t: 0, T, a, turn: R(0, 6), g: 0 }),
    star: (x, y, z, r) => { if (starL.length > 22) starL.shift(); starL.push({ x, y, z, r, t: 0, turn: R(0, 6.28) }); },
    crown: (x, y, z, r) => { const k = crowns[cr++ % crowns.length]; k.position.set(x, y + 0.05, z); k.userData.t = 0; k.userData.r = r; },
    clear() { starL.length = 0; foam.list.length = bub.list.length = steam.list.length = 0; tl.length = 0; for (const k of crowns) k.userData.t = 9; for (const d of [...dangers, ...clods, land]) d.visible = false; },
    draw(w, cam, dt, t, tip, swinging, hx, hy, hz) {
      const d = Math.min(dt, 0.05);
      for (const p of [foam, bub, steam]) {
        p.list = p.list.filter((q) => (q.t += d) < q.T); let i = 0;
        for (const q of p.list) { q.vy -= q.g * d; q.x += q.vx * d; q.y += q.vy * d; q.z += q.vz * d; const k = q.t / q.T; o.position.set(q.x, q.y, q.z);
          if (p === steam) { o.quaternion.copy(cam.quaternion); o.rotateZ(q.turn + t * 0.1); o.scale.setScalar(q.r * (0.55 + k * 0.9)); lifeA.array[i] = q.a * Math.min(1, k * 5) * (1 - k); } else if (p === bub) { o.rotation.set(0, 0, 0); o.position.x += Math.sin(t * 2.4 + q.w) * 0.2; const s = q.r * (k > 0.93 ? 1.25 : Math.min(1, k * 7)); o.scale.set(s, s * (1 + Math.sin(t * 6 + q.w) * 0.06), s); } else { o.rotation.set(0, 0, 0); if (q.g > 0 && q.floor !== undefined && q.y < q.floor) { q.y = q.floor; q.vy *= -0.3; } o.scale.setScalar(q.r * (1 - k * k)); p.m.setColorAt(i, c.set(q.col)); }
          o.updateMatrix(); p.m.setMatrixAt(i++, o.matrix); }
        p.m.count = i; p.m.instanceMatrix.needsUpdate = true; if (p === foam && p.m.instanceColor) p.m.instanceColor.needsUpdate = true; if (p === steam) lifeA.needsUpdate = true;
      }
      { let i = 0; for (let j = starL.length - 1; j >= 0; j--) if ((starL[j].t += d) > 0.13) starL.splice(j, 1); for (const q of starL) { const k = q.t / 0.13; o.position.set(q.x, q.y, q.z); o.quaternion.copy(cam.quaternion); o.rotateZ(q.turn); o.scale.setScalar(q.r * (0.55 + 0.6 * (1 - (1 - k) ** 3))); o.updateMatrix(); stars.setMatrixAt(i, o.matrix); starA.array[i++] = k; } stars.count = i; stars.instanceMatrix.needsUpdate = true; starA.needsUpdate = true; }
      for (const k of crowns) { const u = k.userData; u.t += dt; const s = u.t / 0.38; k.visible = s < 1; if (k.visible) { const r = u.r * (1 - (1 - s) ** 3); k.scale.set(r, 1.2 + u.r * 0.55 * Math.sin(Math.min(1, s * 1.2) * Math.PI), r); u.a.value = 1 - s; } }
      if (tip) { const l = tl[0], at = tip.c; if (l && swinging && trA.value > 0.01) for (const k of [0.25, 0.5, 0.75]) { const mid = (p, q) => { const v = p.map((e, i) => e + (q[i] - e) * k - at[i]), want = Math.hypot(...p.map((e, i) => e - at[i])) * (1 - k) + Math.hypot(...q.map((e, i) => e - at[i])) * k, len = Math.hypot(...v) || 1; return v.map((e, i) => at[i] + (e / len) * want); }; tl.unshift({ a: mid(l.a, tip.a), b: mid(l.b, tip.b) }); } tl.unshift({ a: tip.a, b: tip.b }); while (tl.length > TR) tl.pop(); } else tl.length = Math.max(0, tl.length - 4); trA.value = clamp(trA.value + (swinging ? 14 : -7) * dt, 0, 1); trail.visible = trA.value > 0.01 && tl.length > 2;
      for (let i = 0; i < TR; i++) { const q = tl[Math.min(i, tl.length - 1)]; if (q) { tp.set(q.a, i * 6); tp.set(q.b, i * 6 + 3); } } tg.attributes.position.needsUpdate = true;
      // where you'll come down, and how wide
      const me = w?.me; land.visible = false; if (me && me.st !== 'gone' && !me.ground) { const f = floorAt(hx, hz, hy + 0.3), high = hy - f; if (high > 0.35) { land.visible = true; land.position.set(hx, f + 0.07, hz); const r = slamSize(Math.max(high, me.st === 'slam' ? me.peak - f : 0)); land.scale.setScalar(r); land.userData.fill.value = me.st === 'slam' ? 1 : 0.1; land.userData.a.value = me.st === 'slam' ? 1 : 0.75; } }
      let di = 0; const danger = (x, y, z, r, k) => { const m = dangers[di++]; if (!m) return; m.visible = true; m.position.set(x, y + 0.08, z); m.scale.setScalar(r); m.userData.fill.value = clamp(k, 0, 1); m.userData.a.value = 0.9; };
      for (const m of dangers) m.visible = false; for (const m of clods) m.visible = false;
      if (w) { for (const p of w.shots) if (!p.mine && p.k === 'mud') danger(p.tx, p.ty, p.tz, 1.6, p.t / p.T); const b = w.boss; if (b?.st === 'aim' || b?.st === 'fall') danger(b.hx, TOP, b.hz, 3.4, b.st === 'fall' ? 1 : b.t / 1.1); let ci = 0; for (const f of w.foes) if (f.k === 'c' && f.st === 'wind' && ci < 4) { const m = clods[ci++]; m.visible = true; m.position.set(f.x, f.y + 0.1, f.z); m.scale.setScalar(2.6 + f.t * 3); m.userData.fill.value = clamp(f.t / 0.8, 0, 1); m.userData.a.value = 0.8; } }
    },
  };
  // rolling rings of foam that knock you over
  const rings = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), foamM, 420); rings.frustumCulled = false; rings.castShadow = false; rings.count = 0; rings.setColorAt(0, c.set('#fff')); scene.add(rings);
  fx.rings = (w, t) => { let i = 0; for (const r of w?.rings ?? []) { const n = Math.min(100, Math.round(18 + r.r * 5.5)); for (let k = 0; k < n && i < 420; k++) { const a = (k / n) * 6.283 + (k % 3) * 0.05, j = Math.sin(k * 12.9 + t * 9) * 0.12, x = r.x + Math.sin(a) * (r.r + j), z = r.z + Math.cos(a) * (r.r + j); o.position.set(x, r.y + 0.28 + Math.abs(Math.sin(k * 7.7 + t * 14)) * 0.2, z); o.rotation.set(0, 0, 0); o.scale.setScalar(0.36 + 0.16 * Math.sin(k * 5.3)); o.updateMatrix(); rings.setMatrixAt(i, o.matrix); rings.setColorAt(i++, c.set(k % 3 ? '#ffffff' : '#ff6fa8')); } } rings.count = i; rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true; };
  return fx;
}
