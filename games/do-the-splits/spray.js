// Water thrown about: blobs of it, the wakes the boards leave, and the rain.
import { swell } from './bay.js';

export function makeSpray(stage, bay) {
  const { THREE, TSL } = stage, { Fn, attribute, texture, positionWorld, vec2, vec3, float, smoothstep, uv, uniform, mod, positionLocal, normalWorld, mix } = TSL, { scene, grain } = bay, MOST = 420;
  const drop = new THREE.MeshBasicNodeMaterial(); drop.colorNode = mix(vec3(0.42, 0.56, 0.63), vec3(0.93, 0.97, 0.97), smoothstep(-0.5, 0.6, normalWorld.y));
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), drop, MOST); mesh.frustumCulled = false; scene.add(mesh);
  const bits = Array.from({ length: MOST }, () => ({ life: 0 })), M = new THREE.Matrix4(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), ahead = new THREE.Vector3(0, 0, 1), at = new THREE.Vector3(), sc = new THREE.Vector3(); let next = 0;
  const throwOne = (x, y, z, vx, vy, vz, size, life) => { const b = bits[next]; next = (next + 1) % MOST; Object.assign(b, { x, y, z, vx, vy, vz, size, life, full: life }); };

  const LONG = 30, TRAILS = 12, pos = new Float32Array(TRAILS * LONG * 2 * 3), fade = new Float32Array(TRAILS * LONG * 2), side = new Float32Array(TRAILS * LONG * 2), idx = [];
  for (let t = 0; t < TRAILS; t++) for (let i = 0; i < LONG; i++) { const a = (t * LONG + i) * 2; side[a] = -1; side[a + 1] = 1; if (i < LONG - 1) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3), A = new THREE.BufferAttribute(fade, 1); g.setAttribute('position', P); g.setAttribute('fade', A); g.setAttribute('side', new THREE.BufferAttribute(side, 1)); g.setIndex(idx);
  const wakeMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  wakeMat.colorNode = vec3(0.9, 0.96, 0.96);
  wakeMat.opacityNode = Fn(() => { const f = attribute('fade', 'float'), s = attribute('side', 'float').abs(), n = texture(grain, positionWorld.xz.mul(0.3)), m = texture(grain, positionWorld.xz.mul(0.09)); const edge = smoothstep(0.35, 0.85, s).mul(smoothstep(1, 0.88, s)).mul(0.8).add(0.35); return smoothstep(float(0.75).sub(f.mul(0.7)), 0.95, smoothstep(0.75, 0.05, n.b).mul(0.7).add(m.g.mul(0.6)).mul(edge).mul(1.2)).mul(smoothstep(0, 0.25, f)); })();
  const wake = new THREE.Mesh(g, wakeMat); wake.frustumCulled = false; wake.renderOrder = 3; scene.add(wake);
  const trails = Array.from({ length: TRAILS }, () => []);

  // rain, in a box that goes along with the camera
  const R = 700, rp = new Float32Array(R * 6), re = new Float32Array(R * 2); for (let i = 0; i < R; i++) { const x = Math.sin(i * 12.9898) * 43758.5453, y = Math.sin(i * 78.233) * 12543.123, z = Math.sin(i * 39.425) * 24634.634, f = (v) => v - Math.floor(v); for (const e of [0, 1]) { const k = (i * 2 + e) * 3; rp[k] = f(x) * 50; rp[k + 1] = f(y) * 24; rp[k + 2] = f(z) * 50; re[i * 2 + e] = e; } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('end', new THREE.BufferAttribute(re, 1));
  const amount = uniform(1), slide = uniform(new THREE.Vector3()), rm = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false }); rm.colorNode = vec3(0.82, 0.9, 0.93); rm.opacityNode = amount.mul(0.34).mul(attribute('end', 'float').mul(0.8).add(0.2));
  rm.positionNode = Fn(() => { const b = positionLocal.add(slide), w = vec3(mod(b.x, 50).sub(25), mod(b.y, 24).sub(8), mod(b.z, 50).sub(25)); return w.add(attribute('end', 'float').mul(vec3(0.02, -0.55, -0.42))); })();
  const rain = new THREE.LineSegments(rg, rm); rain.frustumCulled = false; rain.renderOrder = 5; scene.add(rain);

  // what little shade a board throws under such a sky
  const shadeMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); shadeMat.colorNode = vec3(0.03, 0.08, 0.12); shadeMat.opacityNode = Fn(() => { const d = uv().sub(0.5).length().mul(2); return smoothstep(1, 0.15, d).mul(0.42); })();
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadeMat, 12), up = new THREE.Vector3(0, 1, 0); shade.frustumCulled = false; shade.renderOrder = 2; scene.add(shade);

  return {
    /** list: [{ x, z, y, yaw }] one for each board */
    shades(list) { list.forEach((f, i) => { M.compose(at.set(f.x, f.y, f.z), q.setFromAxisAngle(up, -f.yaw), sc.set(1.25, 1, 3.1)); M.toArray(shade.instanceMatrix.array, i * 16); }); shade.count = list.length; shade.instanceMatrix.needsUpdate = true; },
    burst(x, y, z, n, { up = 4, out = 3, vx = 0, vz = 0, size = 0.12, life = 0.6 } = {}) { for (let i = 0; i < n; i++) { const a = i * 2.399, r = Math.sqrt((i + 0.5) / n) * out; throwOne(x + Math.cos(a) * 0.3, y, z + Math.sin(a) * 0.3, vx + Math.cos(a) * r, up * (0.45 + ((i * 0.618) % 1) * 0.75), vz + Math.sin(a) * r, size * (0.5 + ((i * 0.37) % 1) * 0.8), life * (0.6 + ((i * 0.77) % 1) * 0.6)); } },
    throwOne,
    /** feet: [{ x, z, y, on, fade }] one for each board */
    trail(feet, t, dt) { feet.forEach((f, k) => { const T = trails[k], last = T[0]; if (last && Math.hypot(last.x - f.x, last.z - f.z) > 14) T.length = 0; if (!last || Math.hypot(last.x - f.x, last.z - f.z) > 0.75) { T.unshift({ x: f.x, z: f.z, age: 0, on: f.on }); if (T.length > LONG) T.pop(); } else { last.x = f.x; last.z = f.z; } for (const q of T) q.age += dt; }); },
    draw(t, dt, camera, wet, speed) {
      let n = 0; for (const b of bits) { if (b.life <= 0) continue; b.life -= dt; b.vy -= 15 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < swell(b.x, b.z, t) - 0.1) b.life = 0; if (b.life <= 0) continue; const k = Math.min(1, b.life / b.full * 1.6) * b.size, v = Math.hypot(b.vx, b.vy, b.vz); dir.set(b.vx, b.vy, b.vz).multiplyScalar(1 / (v || 1)); q.setFromUnitVectors(ahead, dir); M.compose(at.set(b.x, b.y, b.z), q, sc.set(k * 0.7, k * 0.7, k * (1 + Math.min(2.2, v * 0.09)))); M.toArray(mesh.instanceMatrix.array, n * 16); n++; }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
      trails.forEach((T, k) => { for (let i = 0; i < LONG; i++) { const a = (k * LONG + i) * 2, q = T[Math.min(i, T.length - 1)], r = T[Math.min(i + 1, T.length - 1)] ?? q, o = T[Math.max(0, Math.min(i, T.length - 1) - 1)] ?? q; if (!q) { fade[a] = fade[a + 1] = 0; continue; } let dx = o.x - r.x, dz = o.z - r.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const w = 0.26 + Math.min(1.3, q.age * 1.5), f = i < T.length ? q.on * Math.max(0, 1 - q.age / 1.15) * Math.min(1, i / 2) : 0; for (const e of [0, 1]) { const s = e ? 1 : -1, x = q.x - dz * w * s, z = q.z + dx * w * s; pos[(a + e) * 3] = x; pos[(a + e) * 3 + 1] = swell(x, z, t) + 0.05; pos[(a + e) * 3 + 2] = z; fade[a + e] = f; } } });
      P.needsUpdate = true; A.needsUpdate = true;
      rain.position.copy(camera.position); slide.value.set(-camera.position.x - t * 1.2, -camera.position.y - t * 21, -camera.position.z - t * 16); amount.value = wet;
    },
    settle() { for (const b of bits) b.life = 0; }, clear() { for (const T of trails) T.length = 0; for (const b of bits) b.life = 0; },
  };
}
