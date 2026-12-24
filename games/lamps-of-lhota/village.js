// Stands the photographs up round the road: one list of cut-outs, made into a few big meshes.
import { makeRng } from '../../base/index.js';
import { BENDS, COUNT, GAP, HEAD, NAME, ROOM, WIDE, X, Y, Z, wrap } from './track.js';

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const WATER = -3.1;
const POOLS = [[34, -18, 62, 34], [44, -168, 60, 40]];       // what is left of the lake: x, z, half width, half depth

/** The nearest road sample and how far it is, for anywhere (slow: used while building). */
export function nearRoad(x, z) { let i = 0, low = 1e9; for (let k = 0; k < COUNT; k += 3) { const d = (X[k] - x) ** 2 + (Z[k] - z) ** 2; if (d < low) { low = d; i = k; } } for (let k = i - 3; k <= i + 3; k++) { const j = wrap(k), d = (X[j] - x) ** 2 + (Z[j] - z) ** 2; if (d < low) { low = d; i = j; } } return [i, Math.sqrt(low)]; }
/** How high the ground is anywhere. Near the road it is the road. */
export function land(x, z) {
  const [i, d] = nearRoad(x, z), far = Math.hypot(x, z * 1.2);
  let y = Math.sin(x * 0.021 + 1) * Math.cos(z * 0.027) * 2.2 + Math.sin(x * 0.06 + z * 0.045) * 0.7 + 1.4 + smooth(235, 420, far) * 26;
  for (const [px, pz, a, b] of POOLS) y -= 8 * (1 - smooth(0.55, 1.25, Math.hypot((x - px) / a, (z - pz) / b)));
  if (NAME[i] === 'dam') y = Math.min(y, Y[i] + 0.5 + d * 0.012);
  const mix = smooth(WIDE[i] / 2 + ROOM[i] * 0.4, WIDE[i] / 2 + ROOM[i] + 17, d);
  return (Y[i] - 0.22 - smooth(WIDE[i] / 2 - 1, WIDE[i] / 2 + 2, d) * 0.05) * (1 - mix) + y * mix;
}

/** Where everything stands: [{ name, x, y, z, turn, size, flip }]. turn: the way its picture faces, as a heading. */
export function standings() {
  const rng = makeRng('where-things-stand'), out = [];
  const free = (x, z, need) => { const [i, d] = nearRoad(x, z); return d > WIDE[i] / 2 + Math.min(ROOM[i], 2) + need; };
  // at sample i, side 1 is right of the road; gap metres past the edge; face 0 looks across the road, 1 straight back at whoever comes
  const put = (name, i, side, gap, { face = 0.45, size = 1, flip = false, sink = 0.12, must = false } = {}) => {
    i = wrap(i); const off = side * (WIDE[i] / 2 + gap), x = X[i] + Math.cos(HEAD[i]) * off, z = Z[i] + Math.sin(HEAD[i]) * off;
    if (!must && !free(x, z, 0.4)) return;
    const across = HEAD[i] - side * Math.PI / 2, back = HEAD[i] + Math.PI, turn = across + Math.atan2(Math.sin(back - across), Math.cos(back - across)) * face;
    out.push({ name, x, z, y: (gap < 4 ? Math.min(Y[i], land(x, z)) : land(x, z)) - sink, turn: turn + rng.range(-0.07, 0.07), size, flip: flip && name !== 'shop', at: i });
  };
  const at = (name) => NAME.indexOf(name);
  // the square and its church
  put('church', 72, -1, 17, { face: 0.62, size: 1.25 }); put('gable', 50, -1, 13, { face: 0.4 }); put('barn', 14, -1, 14, { face: 0.35 }); put('long', 30, 1, 13, { face: 0.3 }); put('shop', 8, 1, 12, { face: 0.45 }); put('gable', 62, 1, 12, { face: 0.45, flip: true }); put('graves', 88, -1, 9, { face: 0.5 }); put('graves', 94, -1, 10, { face: 0.5, flip: true });
  put('shop', 40, 1, 14, { face: 0.4 }); put('gable', 24, 1, 13, { face: 0.4, size: 1.1 }); put('barn', 52, 1, 15, { face: 0.4 }); put('gable', 36, -1, 14, { face: 0.4, flip: true }); put('long', 26, -1, 15, { face: 0.35 }); put('shop', 60, -1, 12, { face: 0.5 }); put('long', 78, 1, 13, { face: 0.45 }); put('pole', 46, -1, 5); put('pole', 20, 1, 5); put('treeA', 66, 1, 9);
  for (const [i, s] of [[32, 1], [34, -1], [41, -1], [36, 1], [50, 1], [24, 1], [38, -1], [44, 1], [54, -1], [29, -1], [48, 1], [70, 1], [796, -1], [790, 1]]) put(rng.chance(0.5) ? 'crowdA' : 'crowdB', i, s, 3.4, { face: 0.35, flip: rng.chance(0.5) });
  // the street: fronts shoulder to shoulder, the far ones square across the end of each view
  for (let i = at('street') - 6, k = 0; i < at('mill') - 6; i += 7, k++) for (const s of [-1, 1]) { const name = rng.pick(['gable', 'long', 'shop', 'gable', 'barn']); put(name, i + (s > 0 ? 3 : 0), s, name === 'long' || name === 'barn' ? 6.2 : 5, { face: 0.3, flip: rng.chance(0.5), size: rng.range(0.92, 1.12) }); if (k % 3 === 0) put('pole', i + 2, s, 2.4, { face: 0.6 }); }
  // the mill bridge
  const br = at('bridge'); for (let i = br + 2; i < br + 17; i += 3) for (const s of [-1, 1]) put('wall', i, s, 0.75, { face: 0, must: true, sink: 0.2 });
  put('mill', br - 6, 1, 11, { face: 0.6, size: 1.2 }); put('gable', br - 20, -1, 10, { face: 0.5 });
  // the pool: stranded boats, bare trees, the drowned lane's posts
  for (let i = at('pool'); i < at('dam'); i += 9) for (const s of [-1, 1]) put(rng.pick(['boat', 'treeB', 'pole', 'boat', 'graves']), i + rng.int(4), s, rng.range(8, 15), { face: rng.range(0.2, 0.7), flip: rng.chance(0.5) });
  // the dam, photographed in pieces that don't quite join
  for (let i = at('dam') - 14, last = null, k = 0; i < at('orchard') - 14; i++) { const off = WIDE[i] / 2 + 37, x = X[i] + Math.cos(HEAD[i]) * off, z = Z[i] + Math.sin(HEAD[i]) * off; if (last && Math.hypot(x - last[0], z - last[1]) < 25.2) continue; last = [x, z]; out.push({ name: 'dam', x: x + Math.cos(HEAD[i]) * (k % 2) * 0.8, z: z + Math.sin(HEAD[i]) * (k % 2) * 0.8, y: -6 + rng.range(-0.6, 0.6), turn: HEAD[i] - Math.PI / 2, size: 1.03, flip: k % 3 === 0, at: i }); k++; }
  for (let i = at('dam'); i < at('orchard'); i += 13) { put('crowdA', i, -1, 4, { face: 0.4 }); put(rng.pick(['treeA', 'boat', 'pole']), i + 6, 1, rng.range(9, 13), { face: 0.5 }); put(rng.pick(['treeB', 'pole', 'long']), i + 3, -1, rng.range(11, 18), { face: 0.4 }); }
  // the dead orchard, planted in rows
  for (let i = at('orchard'); i < at('lane'); i += 4) for (const s of [-1, 1]) for (const d of [5.5, 14, 23]) if (rng.chance(d < 6 ? 0.62 : 0.5)) put(rng.chance(0.55) ? 'treeA' : 'treeB', i + rng.int(3), s, d + rng.range(0, 3), { face: rng.range(0.35, 0.75), size: rng.range(0.7, 1.2), flip: rng.chance(0.5) });
  for (let i = at('lane'); i < COUNT; i += 8) for (const s of [-1, 1]) put(rng.pick(['treeB', 'barn', 'pole', 'gable', 'crowdB', 'long', 'treeA']), i + rng.int(4), s, rng.range(8, 14), { face: rng.range(0.3, 0.6), flip: rng.chance(0.5) });
  // farther off, so the dark has something in it
  for (let k = 0; k < 330; k++) { const x = rng.range(-290, 280), z = rng.range(-215, 235); if (!free(x, z, 13)) continue; const [q, away] = nearRoad(x, z); if (NAME[q] === 'dam' && away < 60) continue; const y = land(x, z); if (y < WATER + 0.4) continue; out.push({ name: rng.pick(['treeA', 'treeB', 'treeA', 'gable', 'long', 'barn', 'pole']), x, z, y: y - 0.3, turn: rng.chance(0.8) ? Math.atan2(X[q] - x, -(Z[q] - z)) + rng.range(-0.5, 0.5) : rng.range(0, 6.28), size: rng.range(0.9, 1.35), flip: rng.chance(0.5), at: q }); }
  // a hand before each bend, on the outside, pointing the way; two when it is a sharp one
  for (const b of BENDS) { const i = b.from - 6; put('hand', i, -b.way, 1.7, { face: 0.82, flip: b.way < 0, size: 1.1, sink: -1.1, must: true }); if (b.sharp > 1 / 40) put('hand', b.from + 6, -b.way, 1.9, { face: 0.75, flip: b.way < 0, size: 1.25, sink: -1.1, must: true }); }
  // white stones along both edges
  for (let i = 0; i < COUNT; i += 4) for (const s of [-1, 1]) if (NAME[i] !== 'bridge') put('stone', i, s, 0.55 + rng.range(-0.1, 0.1), { face: 0.7, size: rng.range(0.8, 1.15), flip: rng.chance(0.5), sink: 0.1, must: true });
  return out;
}

/** Cut-outs as geometry, in pieces by where they stand so that what is behind you isn't drawn. */
export function cutouts(THREE, list, pics) {
  const cache = {}, shapeOf = (name) => (cache[name] ??= (() => { const p = pics[name], pts = p.line.map(([a, b]) => new THREE.Vector2((a - 0.5) * p.w, (1 - b) * p.h)); return { p, pts, tris: THREE.ShapeUtils.triangulateShape(pts, []) }; })());
  const groups = new Map();
  for (const s of list) { const key = s.at < 0 ? 'x' : `${Math.floor(s.at / 45)}${s.name === 'dam' ? 'd' : ''}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(s); }
  return [...groups.values()].map((group) => {
    const pos = [], nor = [], uv = [], sway = [], idx = [];
    for (const s of group) {
      const { p, pts, tris } = shapeOf(s.name), base = pos.length / 3, fx = Math.sin(s.turn), fz = -Math.cos(s.turn), rx = -Math.cos(s.turn), rz = -Math.sin(s.turn), m = s.flip ? -1 : 1, k = s.size;
      // seen from the front, the picture's own right is the viewer's right: that is minus the right of the way it faces
      pts.forEach((q, j) => { pos.push(s.x + rx * q.x * m * k, s.y + q.y * k, s.z + rz * q.x * m * k); nor.push(fx, 0, fz); uv.push(p.u + p.line[j][0] * p.du, 1 - (p.v + p.line[j][1] * p.dv)); sway.push(q.y * k, s.x, s.z, s.name === 'dam' ? 0 : 1); });
      for (const [a, b, c] of tris) { const [A, B, C] = [pts[a], pts[b], pts[c]], up = ((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)) * m > 0; idx.push(base + a, base + (up ? b : c), base + (up ? c : b)); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 4)); geo.setIndex(idx); geo.computeBoundingSphere(); return geo;
  });
}

/** The road, in strips about thirty metres long whose ends don't quite meet. */
export function strips(THREE) {
  const rng = makeRng('strips'), pos = [], nor = [], uv = [], tone = [], idx = [], LONG = 14;
  for (let a = 0, n = 0; a < COUNT; a += LONG, n++) {
    const end = Math.min(a + LONG, COUNT) + 0.6, l0 = rng.range(-0.22, 0.22), l1 = rng.range(-0.22, 0.22), lift = 0.02 + (n % 2) * 0.018, shade = rng.range(0.9, 1.06), v0 = rng(), cut0 = rng.range(-0.35, 0.35), cut1 = rng.range(-0.35, 0.35), base = pos.length / 3, rows = 2 * LONG + 2;
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1), s0 = a - 0.4 + (end - a + 0.4) * t;
      for (let q = 0; q < 5; q++) {
        const u = q / 4, bias = (u - 0.5) * 2, s = s0 + (r === 0 ? cut0 * bias : r === rows - 1 ? cut1 * bias : 0), i = wrap(Math.floor(s)), j = wrap(i + 1), f = s - Math.floor(s), h = HEAD[i] + Math.atan2(Math.sin(HEAD[j] - HEAD[i]), Math.cos(HEAD[j] - HEAD[i])) * f, w = WIDE[i] / 2 + 0.25, off = bias * w + l0 + (l1 - l0) * t;
        pos.push(X[i] + (X[j] - X[i]) * f + Math.cos(h) * off, Y[i] + (Y[j] - Y[i]) * f + lift, Z[i] + (Z[j] - Z[i]) * f + Math.sin(h) * off); nor.push(0, 1, 0); uv.push(u, v0 + s * GAP / 21); tone.push(shade * (r === 0 || r === rows - 1 ? 1.5 : 1));
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let q = 0; q < 4; q++) { const k = base + r * 5 + q; idx.push(k, k + 1, k + 5, k + 1, k + 6, k + 5); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1)); geo.setIndex(idx); return geo;
}

/** The lake bed. */
export function bed(THREE) {
  const nx = 170, nz = 140, w = 860, d = 760, pos = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, x = u * (0.62 + 0.38 * u * u) * w / 2, z = v * (0.62 + 0.38 * v * v) * d / 2 - 5; pos.push(x, land(x, z), z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}

/** A ring of hills snipped from one long print. */
export function ridge(THREE, R, low, high, seed) {
  const rng = makeRng(`ridge${seed}`), n = 150, tops = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return low + (high - low) * (0.5 + 0.28 * Math.sin(a * 3 + seed) + 0.16 * Math.sin(a * 7 + seed * 2) + rng.range(-0.07, 0.07)); }), pos = [], uv = [], down = [], idx = [];
  for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, t = tops[i % n]; for (const [y, k] of [[t, 0], [-12, 1]]) { pos.push(Math.sin(a) * R, y, -Math.cos(a) * R); uv.push(a * R / 60, y / 60); down.push(k ? t + 12 : 0); } if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 0 : -v / R)), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('down', new THREE.Float32BufferAttribute(down, 1)); geo.setIndex(idx); return geo;
}
