// The church beyond the front pipes: whitewash, tall clear windows, a barrel of timber, pews that fill as six comes near.
export function buildChurch(THREE, TSL, scene, L) {
  const { vec3, positionWorld: P, normalWorld: N, smoothstep, mix, fract, step, mx_noise_float, max } = TSL;
  const FLOOR = -5.6, END = 46, W = 9, late = L.U.late;
  const side = (o, x, y, z) => { o.position.set(x, y, z); o.frustumCulled = false; scene.add(o); return o; };
  const plain = (node, o = {}) => { const m = new THREE.MeshBasicNodeMaterial(o); m.colorNode = node; return m; };
  const sun = mix(vec3(1), vec3(1.02, 0.94, 0.84), late), haze = (c) => mix(c, vec3(0.98, 0.985, 0.98), smoothstep(8, 60, P.z).mul(0.38));
  // walls with their windows drawn in: a round-headed opening every 6.5 m
  const wz = fract(P.z.sub(7).div(6.5)).sub(0.5).mul(6.5), wy = P.y, arch = wz.mul(wz).add(max(wy.sub(4.2), 0).mul(max(wy.sub(4.2), 0))).sqrt();
  const hole = smoothstep(1.32, 1.27, arch).mul(step(-2.2, wy)), bars = max(step(0.93, fract(wz.mul(1.85).add(0.5))), step(0.93, fract(wy.mul(1.5)))), reveal = smoothstep(1.62, 1.3, arch).mul(step(-2.45, wy));
  const lime = vec3(0.6, 0.605, 0.6).mul(mx_noise_float(P.mul(0.5)).mul(0.07).add(0.96)).mul(smoothstep(FLOOR - 1, 3, P.y).mul(0.2).add(0.8));
  const wall = plain(haze(mix(mix(lime.mul(smoothstep(6.5, 1.2, arch).mul(0.32).add(0.72)), vec3(0.93, 0.93, 0.91), reveal), mix(vec3(1.25, 1.4, 1.55), vec3(0.42, 0.45, 0.47), bars), hole)).mul(sun), { side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(END - 5, 14), wall); o.rotation.y = -s * Math.PI / 2; side(o, s * W, FLOOR + 7, (END + 5) / 2); }
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 26), plain((() => { const x = P.x, a = x.mul(x).add(max(P.y.sub(4.5), 0).mul(max(P.y.sub(4.5), 0))).sqrt(), h = smoothstep(2.3, 2.2, a).mul(step(-1.8, P.y)), b = max(step(0.94, fract(x.mul(1.1).add(0.5))), step(0.94, fract(P.y.mul(0.9)))); return mix(vec3(0.68, 0.685, 0.68).mul(smoothstep(9, 2, a).mul(0.3).add(0.75)), mix(vec3(1.4, 1.5, 1.62), vec3(0.45), b), h).mul(sun); })(), { side: THREE.DoubleSide })); endWall.rotation.y = Math.PI; side(endWall, 0, FLOOR + 13, END);
  // floor of grey and pale slabs
  const slab = step(0.5, fract(P.x.mul(0.31).add(step(0.5, fract(P.z.mul(0.31))).mul(0.5)))), floorMat = plain(haze(mix(vec3(0.27, 0.285, 0.3), vec3(0.47, 0.465, 0.44), slab).mul(mx_noise_float(P.mul(1.3)).mul(0.12).add(0.95))).mul(sun));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, END - 5), floorMat); fl.rotation.x = -Math.PI / 2; side(fl, 0, FLOOR, (END + 5) / 2);
  // timber barrel vault
  const boards = fract(TSL.atan(P.x, P.y.sub(8.4)).mul(16)), vault = plain(haze(vec3(0.5, 0.36, 0.22).mul(smoothstep(0, 0.12, boards).mul(0.25).add(0.75)).mul(smoothstep(8, 17, P.y).mul(-0.3).add(1)).mul(step(0.05, fract(P.z.div(3.25))).mul(0.4).add(0.6))).mul(sun), { side: THREE.DoubleSide });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(W, W, END - 5, 36, 1, true, -Math.PI / 2, Math.PI), vault); barrel.rotation.x = Math.PI / 2; barrel.rotation.y = 0; side(barrel, 0, 8.4, (END + 5) / 2); barrel.rotation.set(-Math.PI / 2, 0, 0);
  // pillars
  const round = N.x.mul(0.25).add(N.z.mul(-0.2)).add(0.74), post = plain(haze(vec3(0.78, 0.785, 0.775).mul(round.mul(0.75).add(0.3))).mul(sun)), pillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.55, 13.6, 20), post, 10), m = new THREE.Matrix4();
  for (let i = 0; i < 10; i++) pillars.setMatrixAt(i, m.makeTranslation(i % 2 ? 5.6 : -5.6, FLOOR + 6.8, 13.5 + Math.floor(i / 2) * 6.5)); side(pillars, 0, 0, 0);
  // pews
  const oak = plain(haze(vec3(0.2, 0.125, 0.075).mul(max(N.y, 0).mul(1.5).add(0.55))).mul(sun)), pews = new THREE.InstancedMesh(new THREE.BoxGeometry(3.9, 0.95, 0.12), oak, 44);
  for (let i = 0; i < 44; i++) pews.setMatrixAt(i, m.makeTranslation(i % 2 ? 2.75 : -2.75, FLOOR + 0.48, 11.5 + Math.floor(i / 2) * 1.35)); side(pews, 0, 0, 0);
  // people, from above and behind: a head and shoulders each
  const coats = ['#2f3b4a', '#6b3b32', '#3d3a34', '#51604f', '#8a7a5d', '#252a30', '#74808a', '#9c8f86'].map((c) => new THREE.Color(c)), count = 96, spots = [];
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) spots.push({ x: (i % 2 ? 2.75 : -2.75) + (Math.floor(rnd() * 7) - 3) * 0.55, z: 12.05 + Math.floor(rnd() ** 0.8 * 20) * 1.35, h: 0.92 + rnd() * 0.16, at: rnd() });
  const tint = TSL.attribute('aCoat', 'vec3'), coatArr = new Float32Array(count * 3), hairArr = new Float32Array(count * 3), hair = ['#b9b4aa', '#5a4636', '#2b221c', '#8b7355', '#d8d3c8', '#a03a2a'].map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) { coats[Math.floor(rnd() * coats.length)].toArray(coatArr, i * 3); hair[Math.floor(rnd() * hair.length)].toArray(hairArr, i * 3); }
  const shade = max(N.y, 0).mul(0.8).add(0.55), who = (geo, arr) => { geo.setAttribute('aCoat', new THREE.InstancedBufferAttribute(arr, 3)); const o = new THREE.InstancedMesh(geo, plain(haze(tint.mul(shade)).mul(sun)), count); side(o, 0, 0, 0); return o; };
  const bodies = who(new THREE.CapsuleGeometry(0.21, 0.42, 4, 10).scale(1.15, 1, 0.75), coatArr), heads = who(new THREE.SphereGeometry(0.125, 12, 10), hairArr);
  let shown = -1;
  /** part: 0 empty, 1 full */
  const fill = (part) => { const n = Math.round(part * count); if (n === shown) return; shown = n; const order = spots.map((s, i) => [s.at, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i); order.forEach((i, k) => { const s = spots[i], on = k < n ? 1 : 0; bodies.setMatrixAt(i, m.makeScale(on, on * s.h, on).setPosition(s.x, FLOOR + 0.98 * s.h, s.z)); heads.setMatrixAt(i, m.makeScale(on, on * 1.15, on).setPosition(s.x, FLOOR + 1.52 * s.h, s.z)); }); bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; };
  fill(0);
  return { fill };
}
