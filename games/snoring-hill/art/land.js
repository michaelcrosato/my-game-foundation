// The valley he lies in: one sheet of ground that sinks as the snow goes, and the woods round it, which roll past when he walks.
import { snowAt } from '../hill.js';
import { treeOf } from './homes.js';
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function land(stage, L, K) {
  const { THREE } = stage, NX = 132, NZ = 122, bend = (u) => 105 * (0.3 * u + 0.7 * u * u * u), pos = new Float32Array(NX * NZ * 3), nor = new Float32Array(NX * NZ * 3), dent = new Float32Array(NX * NZ), idx = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; pos[k] = bend((i / (NX - 1)) * 2 - 1); pos[k + 2] = bend((j / (NZ - 1)) * 2 - 1); if (i < NX - 1 && j < NZ - 1) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('dent', new THREE.BufferAttribute(dent, 1)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, L.mats.land); mesh.receiveShadow = true; mesh.frustumCulled = false; L.scene.add(mesh);
  const far = (x, z) => { const r = Math.hypot(x * 0.92, z), up = ease(38, 100, r); return up * (7 + 6.5 * Math.sin(x * 0.047 + 1.3) * Math.cos(z * 0.039) + 3.5 * Math.sin(x * 0.11 + z * 0.07)) + ease(26, 50, r) * 0.7 * Math.sin(x * 0.19 + z * 0.13); };
  const high = (x, z, level, scroll) => { const near = Math.hypot(x, z) < 60; return (near ? snowAt(x, z, level) : (level > 0 ? 0 : level)) + far(x + scroll, z) + (scroll ? 0.35 * Math.sin((x + scroll) * 0.21) : 0); };
  let was = null; const lay = (level, scroll) => {
    const key = level.toFixed(3) + scroll.toFixed(2); if (key === was) return; was = key;
    for (let k = 0; k < pos.length; k += 3) pos[k + 1] = high(pos[k], pos[k + 2], level, scroll);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * NX + i, l = (i ? a - 1 : a) * 3, r = (i < NX - 1 ? a + 1 : a) * 3, u = (j ? a - NX : a) * 3, d = (j < NZ - 1 ? a + NX : a) * 3, gx = (pos[r + 1] - pos[l + 1]) / (pos[r] - pos[l]), gz = (pos[d + 1] - pos[u + 1]) / (pos[d + 2] - pos[u + 2]), n = Math.hypot(gx, 1, gz); nor[a * 3] = -gx / n; nor[a * 3 + 1] = 1 / n; nor[a * 3 + 2] = -gz / n; }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  // firs, stones and, later, flowers
  let seed = 41; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, spread = (n, r0, r1) => { const out = []; while (out.length < n) { const x = (rnd() * 2 - 1) * r1, z = (rnd() * 2 - 1) * r1, r = Math.hypot(x, z); if (r < r0 || r > r1 * 1.25) continue; const clump = Math.sin(x * 0.13) + Math.cos(z * 0.16 + x * 0.05); if (clump < rnd() * 1.6 - 0.7) continue; out.push({ x, z, s: 0.7 + rnd() * 0.9, a: rnd() * 6.28 }); } return out; };
  const firs = [0, 1].map((k) => ({ mesh: new THREE.InstancedMesh(treeOf(K, 3, 3 + k), L.mats.wood, 120), at: spread(120, 31, 92), k: 1.75 })), stones = { mesh: new THREE.InstancedMesh(K.piece().add('ball', '#8b8a8c', [0, 0.1, 0, 1, 0.7, 0.8]).add('ball', '#7d7c80', [0.8, 0, 0.3, 0.6, 0.45, 0.5]).done(), L.mats.wood, 40), at: spread(40, 24, 70), k: 0.9 };
  const bloom = (c, d) => { const p = K.piece(); for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * 0.35 * (1 + (i % 2)), z = Math.sin(a) * 0.35 * (1 + (i % 2)); p.add('pole', '#5f8a4a', [x, 0, z, 0.02, 0.3, 0.02]); p.add('bead', i % 2 ? c : d, [x, 0.34, z, 0.12, 0.08, 0.12]); } return p.done(); };
  const blooms = [['#f6f1e4', '#e9b949'], ['#d9624a', '#f6f1e4'], ['#7f8fd0', '#b9c4ee']].map(([a, b]) => ({ mesh: new THREE.InstancedMesh(bloom(a, b), L.mats.plain, 150), at: spread(150, 13, 48), k: 1.1, bloom: true }));
  const all = [...firs, stones, ...blooms]; for (const s of all) { s.mesh.castShadow = !s.bloom; s.mesh.receiveShadow = true; s.mesh.frustumCulled = false; L.scene.add(s.mesh); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3(); let put = null;
  const woods = (level, scroll, melt) => {
    const key = level.toFixed(2) + scroll.toFixed(2) + melt.toFixed(2); if (key === put) return; put = key;
    for (const s of all) { s.at.forEach((t, i) => { const x = scroll ? ((((t.x - scroll + 95) % 190) + 190) % 190) - 95 : t.x, k = s.k * t.s * (s.bloom ? ease(0.55, 1.1, melt) : 1), hidden = scroll && Math.abs(t.z) < 11 && s.bloom !== true; m.compose(p.set(x, high(x, t.z, level, scroll) - (s.bloom ? 0 : 0.1), t.z), q.setFromAxisAngle(up, t.a), sc.setScalar(hidden ? 0 : k)); s.mesh.setMatrixAt(i, m); }); s.mesh.instanceMatrix.needsUpdate = true; s.mesh.visible = !s.bloom || melt > 0.55; }
  };
  return { mesh, lay, woods, high };
}
