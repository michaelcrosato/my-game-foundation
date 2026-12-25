import { ramp } from './ramp.js';
// The swallow: wings that fold in two places, a tail that trails, the ribbons her wing tips draw, and those who follow her.
export function makeBird({ THREE, TSL }, K) {
  const { attribute, positionLocal, positionWorld, cameraPosition, length, instanceIndex, vec3, sin, float, uniform, color } = TSL, soften = ramp(TSL);
  const INK = '#152f63', SHEEN = '#2f66b8', CREAM = '#fff3dc', RUST = '#d9632f';
  const skin = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide }); skin.emissiveNode = attribute('color', 'vec3').mul(0.16);
  const mesh = (C) => { const m = new THREE.Mesh(C.done(), skin); m.castShadow = true; return m; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = 'YXZ'; body.position.z = -0.1; root.scale.setScalar(1.06);
  // body: rings along her length, beak first
  const rings = [[-0.86, 0.004, 0.0], [-0.72, 0.045, 0.01], [-0.66, 0.1, 0.03], [-0.55, 0.15, 0.05], [-0.42, 0.155, 0.045], [-0.3, 0.17, 0.02], [-0.08, 0.215, 0], [0.18, 0.185, 0.01], [0.42, 0.115, 0.03], [0.62, 0.05, 0.05], [0.7, 0.01, 0.05]];
  const C = new K.Clay(); C.sheet(16, rings.length - 1, (u, v) => { const [z, r, y] = rings[Math.round(v * (rings.length - 1))], a = -u * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 0.92, z]; }, (u, v, p) => { const up = Math.sin(-u * Math.PI * 2 + Math.PI / 2); return p[2] < -0.68 ? '#20242c' : up > -0.12 ? (up > 0.75 ? SHEEN : INK) : p[2] < -0.36 ? RUST : CREAM; }, { closed: true });
  for (const s of [-1, 1]) C.at(s * 0.125, 0.085, -0.6).sheet(6, 4, (u, v) => [Math.cos(u * 6.283) * 0.026 * Math.sin(v * 3.1416), (v - 0.5) * 0.052, Math.sin(u * 6.283) * 0.026 * Math.sin(v * 3.1416)], '#07090d', { closed: true });
  C.at(); C.sheet(6, 4, (u, v) => { const s = u * 2 - 1; return [s * (0.07 + v * 0.17), 0.055 - v * 0.02, 0.48 + v * (0.3 + 0.16 * Math.abs(s))]; }, (u, v) => (v > 0.7 ? SHEEN : INK));
  body.add(mesh(C));
  // a wing: the arm to the wrist, and the long hand. Both thin, arched, dark above and pale below
  const arm = (s) => { const A = new K.Clay(); for (const under of [0, 1]) A.sheet(6, 5, (u, v) => { const x = u * 0.52, lead = -0.27 - 0.17 * Math.sin(u * 1.5), trail = 0.42 - 0.1 * u; return [s * x, 0.07 * Math.sin(u * 2) + 0.05 * Math.sin(v * 3.1) - under * 0.012, lead + (trail - lead) * v]; }, (u, v) => (under ? (v < 0.3 ? RUST : CREAM) : v < 0.4 ? SHEEN : INK)); return mesh(A); };
  const hand = (s) => { const A = new K.Clay(); for (const under of [0, 1]) A.sheet(12, 5, (u, v) => { const x = u * 1.24 - 0.08, lead = -0.2 + 0.56 * u ** 1.8, trail = 0.545 + 0.12 * u + 0.02 * u * u; return [s * x, 0.05 * Math.sin(v * 3.1) * (1 - u) - 0.1 * u * u - under * 0.01, lead + (trail - lead) * v * (1 - u ** 5 * 0.97)]; }, (u, v) => (under ? (v > 0.55 ? '#8a97ad' : CREAM) : v < 0.25 ? SHEEN : v > 0.8 ? '#0d1f45' : INK)); return mesh(A); };
  const wings = [-1, 1].map((s) => { const a = new THREE.Group(), b = new THREE.Group(); a.rotation.order = b.rotation.order = 'YZX'; a.position.set(s * 0.13, 0.08, -0.16); b.position.set(s * 0.52, 0.065, -0.23); b.add(hand(s)); a.add(arm(s), b); body.add(a); return { s, a, b, tip: new THREE.Vector3(s * 1.16, -0.1, 0.36) }; });

  /** A strip drawn through points, newest first: tail streamers and the ribbons of air. */
  const strip = (n, mat) => { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), see = new Float32Array(n * 2), idx = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const P = new THREE.BufferAttribute(pos, 3), S = new THREE.BufferAttribute(see, 1); P.setUsage(THREE.DynamicDrawUsage); S.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('see', S); g.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => i % 2), 1)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return { m, n, pos, see, P, S, pts: Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, a: 0 })) }; };
  const plume = new THREE.MeshStandardNodeMaterial({ color: '#1b3f86', roughness: 0.5, side: THREE.DoubleSide }); plume.emissiveNode = color('#1b3f86').mul(0.3);
  const airy = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); airy.colorNode = vec3(1, 1, 1); { const e = attribute('edge', 'float'); airy.opacityNode = attribute('see', 'float').mul(e.mul(e.oneMinus()).mul(4).pow(0.7)).mul(soften(1.5, 7, length(positionWorld.sub(cameraPosition)))); }
  const tails = [-1, 1].map((s) => { const t = strip(14, plume); t.s = s; t.m.castShadow = true; return t; }), trails = [-1, 1].map((s) => { const t = strip(44, airy); t.s = s; t.m.renderOrder = 5; return t; });
  const wake = strip(40, airy); wake.m.renderOrder = 4;
  const V = new THREE.Vector3(), R = new THREE.Vector3(), Q = new THREE.Vector3();
  const write = (t, wide) => { for (let i = 0; i < t.n; i++) { const p = t.pts[i], w = wide(i / (t.n - 1)); t.pos.set([p.x - R.x * w, p.y - R.y * w, p.z - R.z * w, p.x + R.x * w, p.y + R.y * w, p.z + R.z * w], i * 6); t.see[i * 2] = t.see[i * 2 + 1] = p.a; } t.P.needsUpdate = t.S.needsUpdate = true; };

  // ---- those who follow ----
  const MOST = 72, g = new K.Clay(); g.sheet(1, 1, (u, v) => [[0, 0, -0.42], [0.1, 0, -0.1], [-0.1, 0, -0.1], [0, 0, 0.35]][v * 2 + u], '#16264d'); for (const s of [-1, 1]) { g.sheet(2, 1, (u, v) => [s * [0.05, 0.42, 1.05][Math.round(u * 2)], 0, [[-0.18, -0.26, 0.2], [0.14, 0.06, 0.24]][v][Math.round(u * 2)]], '#1d3a78'); g.sheet(1, 1, (u, v) => [s * (0.02 + v * 0.16 + u * 0.03), 0, 0.28 + v * 0.42], '#16264d'); }
  const fly = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); fly.emissiveNode = attribute('color', 'vec3').mul(0.35); const beat = uniform(0);
  fly.positionNode = vec3(positionLocal.x, positionLocal.y.add(positionLocal.x.abs().mul(sin(beat.mul(float(instanceIndex).mul(0.37).sin().mul(0.25).add(1)).add(float(instanceIndex).mul(2.4))).mul(0.55).add(0.12))), positionLocal.z);
  const flock = new THREE.InstancedMesh(g.done(), fly, MOST); flock.castShadow = true; flock.frustumCulled = false; flock.count = 0;
  const mates = Array.from({ length: MOST }, (_, i) => { const a = i * 2.39996, ring = 4.6 + Math.sqrt(i) * 1.75; return { on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, side: Math.sin(a) * ring * 1.25 + Math.sign(Math.sin(a) || 1) * 2.4, up: Math.cos(a) * ring * 0.42 + 1.4, ahead: 3 + Math.sin(i * 1.7) * 7 + (i % 5), k: 5 + (i * 7 % 11) * 0.35, ph: i * 1.3 }; });
  const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), q4 = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);

  let flap = 0, power = 0, f = 0, t = 0;
  const api = {
    root, objects: [root, flock, ...tails.map((x) => x.m), ...trails.map((x) => x.m), wake.m], tip: [new THREE.Vector3(), new THREE.Vector3()], mates,
    /** from: where new ones rise, like a bell just rung. */
    join(count, from) { let on = mates.reduce((n, m) => n + m.on, 0); for (const m of mates) { if (on >= count) break; if (!m.on) { m.on = true; on++; Object.assign(m, { x: from.x + Math.sin(m.ph) * 1.5, y: from.y - 2 + Math.cos(m.ph * 2), z: from.z + Math.cos(m.ph) * 1.5, vx: Math.sin(m.ph) * 9, vy: 10, vz: Math.cos(m.ph) * 9 }); } } for (let i = MOST - 1; i >= 0 && on > count; i--) if (mates[i].on) { mates[i].on = false; on--; } },
    scatter(k) { for (const m of mates) { m.vx += Math.sin(m.ph * 3) * k; m.vy += Math.cos(m.ph * 5) * k * 0.6 + k * 0.3; m.vz += Math.cos(m.ph * 3) * k; } },
    settle(b) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw); for (const m of mates) Object.assign(m, { x: b.x + c * m.side + s * m.ahead, y: Math.max(b.floor + 1.2, b.y + m.up), z: b.z + s * m.side - c * m.ahead, vx: 0, vy: 0, vz: 0 }); for (const tr of trails) tr.fresh = true; for (const tl of tails) tl.fresh = true; wake.fresh = true; },
    /** b: where she is, how she leans, how far folded. */
    draw(b, dt, loose = 1) {
      t += dt; f = b.fold; const effort = clampf((29 - b.v) / 8) * 0.6 + clampf(b.pitch * 1.6) + b.kick * 0.9; power += (Math.min(1.15, effort) * (1 - f) - power) * Math.min(1, dt * 7); flap += dt * (9 + 9 * power); beat.value += dt * 11;
      const roll = b.tumble > 0 ? b.tumble * b.tumble * 26 * Math.sign(b.bank || 1) : 0;
      root.position.set(b.x, b.y, b.z); root.rotation.set(b.pitch * 0.92, -b.yaw, -b.bank * 1.06 - roll); body.position.y = Math.sin(flap - 0.6) * 0.07 * power; body.scale.set(1 - 0.05 * f, 1 - 0.05 * f, 1 + 0.12 * f + b.kick * 0.06);
      const beatA = Math.sin(flap) * 0.85 * power, beatB = Math.sin(flap - 0.9) * 0.75 * power, sweep = clampf((b.v - 34) / 26) * 0.35, flex = clampf((b.v - 24) / 30) * 0.16 + Math.abs(b.bank) * 0.12 + b.whip * 0.25;
      for (const w of wings) { const inner = w.s * b.bank > 0 ? 1 : 0; w.a.rotation.set(0, -w.s * (f * 1.02 + sweep * 0.4 - inner * 0.1), w.s * (0.13 + beatA * (1 - f) + flex * (1 - f) - f * 0.22)); w.b.rotation.set(0, -w.s * (f * 0.62 - 0.05 + sweep + inner * b.whip * 0.3), w.s * (-0.1 + beatB * (1 - f) + flex * 1.4 * (1 - f) + f * 0.14)); }
      root.updateMatrixWorld(true);
      // the streamers: each point keeps its distance from the one before, and is late
      for (const tl of tails) { V.set(tl.s * 0.2, 0.05, 0.9).applyMatrix4(body.matrixWorld); const seg = 0.135, P = tl.pts; if (tl.fresh) { tl.fresh = false; P.forEach((p, i) => { p.x = V.x - Math.sin(b.yaw) * i * seg; p.y = V.y; p.z = V.z + Math.cos(b.yaw) * i * seg; }); } P[0].x = V.x; P[0].y = V.y; P[0].z = V.z; const wob = Math.sin(t * 9 + tl.s) * 0.012; for (let i = 1; i < P.length; i++) { const a = P[i - 1], p = P[i]; let dx = p.x - a.x, dy = p.y - a.y - 0.02 * dt * 60 * 0.1 + wob, dz = p.z - a.z; const l = Math.hypot(dx, dy, dz) || 1; p.x = a.x + dx / l * seg; p.y = a.y + dy / l * seg; p.z = a.z + dz / l * seg; }
        R.set(Math.cos(b.yaw), -Math.sin(b.bank) * 0.8, Math.sin(b.yaw)).normalize(); write(tl, (k) => 0.055 * (1 - k * 0.72)); }
      wings.forEach((w, i) => { api.tip[i].copy(w.tip).applyMatrix4(w.b.matrixWorld); const tr = trails[i], P = tr.pts, p = api.tip[i]; if (tr.fresh) { tr.fresh = false; for (const k of P) Object.assign(k, { x: p.x, y: p.y, z: p.z, a: 0 }); }
        if (dt > 0) { tr.wait = (tr.wait ?? 0) + dt; if (tr.wait > 1 / 62) { tr.wait = 0; P.unshift(P.pop()); } }
        const want = (clampf((Math.abs(b.turn) - 0.95) * 0.9) * clampf((b.v - 22) / 14) + clampf((b.v - 42) / 16) * 0.55 + b.whip * 0.9) * (1 - f * 0.55); Object.assign(P[0], { x: p.x, y: p.y, z: p.z, a: Math.min(0.75, want * 0.7) * loose }); for (let j = 1; j < P.length; j++) P[j].a *= Math.exp(-dt * 2.6);
        R.set(0, 1, 0); write(tr, (k) => 0.035 + 0.06 * k); });
      { const P = wake.pts; if (wake.fresh) { wake.fresh = false; for (const k of P) Object.assign(k, { x: b.x, y: b.floor, z: b.z, a: 0 }); } if (dt > 0) { wake.wait = (wake.wait ?? 0) + dt; if (wake.wait > 1 / 40) { wake.wait = 0; P.unshift(P.pop()); } } Object.assign(P[0], { x: b.x, y: b.floor + 0.07, z: b.z, a: b.skim * 0.5 * loose }); for (let j = 1; j < P.length; j++) P[j].a *= Math.exp(-dt * 2.1); R.set(Math.cos(b.yaw), 0, Math.sin(b.yaw)); write(wake, (k) => 0.05 + 1.5 * k ** 0.8); }
      // the others
      const s = Math.sin(b.yaw), c = Math.cos(b.yaw), vx = s * b.v, vz = -c * b.v, vy = Math.sin(b.pitch) * b.v; let n = 0; const d = Math.min(dt, 0.05);
      for (const m of mates) { if (!m.on) continue; const wob = Math.sin(t * 1.7 + m.ph) * 1.3, side = m.side + wob, gx = b.x + c * side + s * m.ahead, gy = Math.max(b.floor + 1.3 + (m.ph % 2), b.y + m.up * (1 - 0.3 * f) + Math.sin(t * 2.3 + m.ph * 2) * 0.7 - side * Math.sin(b.bank) * 0.55), gz = b.z + s * side - c * m.ahead;
        m.vx += ((gx - m.x) * m.k - (m.vx - vx) * 3.1) * d; m.vy += ((gy - m.y) * m.k - (m.vy - vy) * 3.1) * d; m.vz += ((gz - m.z) * m.k - (m.vz - vz) * 3.1) * d; m.x += m.vx * d; m.y = Math.max(b.floor + 0.8, m.y + m.vy * d); m.z += m.vz * d;
        const l = Math.hypot(m.vx, m.vy, m.vz) || 1, yaw = Math.atan2(m.vx, -m.vz); m.lean = (m.lean ?? 0) + (Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(yaw - (m.yaw ?? yaw)), Math.cos(yaw - (m.yaw ?? yaw))) / Math.max(d, 0.001) * 0.5)) - (m.lean ?? 0)) * Math.min(1, d * 6); m.yaw = yaw; E.set(Math.asin(Math.max(-1, Math.min(1, m.vy / l))) * 0.8, -yaw, -m.lean); M.compose(V.set(m.x, m.y, m.z), q4.setFromEuler(E), one); flock.setMatrixAt(n++, M); }
      flock.count = n; flock.instanceMatrix.needsUpdate = true;
    },
  };
  return api;
}
const clampf = (v) => Math.max(0, Math.min(1, v));
