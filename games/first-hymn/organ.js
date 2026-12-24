// Builds the inside of the organ out of place.js: boards, chests, pipes, box, loft, stair, bellows, crates. No rules here.
import { ROOM, PIPES, ROWS, SKY, SWELL_UP, LOFT, DOOR } from './place.js';

export function buildOrgan(THREE, TSL, scene, L, S, face) {
  const { attribute, texture, uv, vec3, mx_noise_float, positionWorld, smoothstep } = TSL;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), k = new THREE.Vector3();
  const place = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), k.set(sx, sy, sz)).clone();
  const many = (geo, mat, list, { cast = true, take = true } = {}) => { const o = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); list.forEach((m, i) => o.setMatrixAt(i, m)); o.castShadow = cast; o.receiveShadow = take; o.frustumCulled = false; scene.add(o); return o; };

  // ---- everything built of pine, sorted by which way its grain runs ----
  const wood = {};
  const put = (kind, x0, x1, y0, y1, z0, z1, rx = 0, ry = 0, rz = 0) => (wood[kind] ??= []).push(place((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, rx, ry, rz));
  // floor: crate lids laid side by side, along the way you walk
  put('floorX', -6, 6, -0.12, 0, 2.95, 4.6); put('floorX', -6, 6, -0.12, 0, -0.65, 0.95); put('floorZ', -1.3, 1.25, -0.121, 0, -5, 2.95);
  for (const x of [-4.4, -2.9, 2.9, 4.4]) put('trim', x - 0.05, x + 0.05, 0, 0.022, 3.0, 4.4);
  // walls of the case, and the roof with its hole
  put('case', -6.1, -5.88, -0.2, 8.4, -5.1, 4.95); put('case', 5.88, 6.1, -0.2, 8.4, -5.1, 4.95); put('caseX', -6, 6, -0.2, 8.4, -5.15, -4.95);
  const H = ROOM.high, s = SKY;
  put('case', -6.4, s.x - s.hx, H, H + 0.14, -5.4, 5.4); put('case', s.x + s.hx, 6.4, H, H + 0.14, -5.4, 5.4); put('case', s.x - s.hx, s.x + s.hx, H, H + 0.14, -5.4, s.z - s.hz); put('case', s.x - s.hx, s.x + s.hx, H, H + 0.14, s.z + s.hz, 5.4);
  put('trim', s.x - 0.03, s.x + 0.03, H, H + 0.12, s.z - s.hz, s.z + s.hz); put('trimX', s.x - s.hx, s.x + s.hx, H, H + 0.12, s.z - 0.03, s.z + 0.03);
  for (const z of [-3, 0, 3]) put('trimX', -6, 6, H - 0.24, H, z - 0.1, z + 0.1);
  // front: the board under the pipes, and the beam they lean on
  put('front', -6, 6, 0, 0.86, 4.42, 4.56); put('trimX', -6, 6, 0.86, 0.93, 4.38, 4.86); put('trimX', -6, 6, 4.0, 4.14, 4.42, 4.5);
  // the Great: two chests with their racks
  for (const [x0, x1] of [[-5.88, -1.0], [1.0, 5.88]]) {
    put('chest', x0, x1, 0, 0.66, 0.98, 2.92); put('trimX', x0, x1, 0.66, 0.72, 0.95, 2.95);
    put('rack', x0 + 0.1, x1 - 0.06, 0.815, 0.832, 1.45, 2.76); put('chestTop', x0 + 0.1, x1 - 0.06, 0.72, 0.92, 1.0, 1.42); put('rack', x0 + 0.1, x1 - 0.06, 1.01, 1.026, 1.12, 1.42);
    for (let x = x0 + 0.25; x < x1; x += 0.92) { put('post', x - 0.018, x + 0.018, 0.72, 0.815, 2.72, 2.755); put('post', x - 0.02, x + 0.02, 0.92, 1.01, 1.13, 1.165); }
    for (const x of [x0 + 0.04, (x0 + x1) / 2, x1 - 0.04]) { put('post', x - 0.045, x + 0.045, 0, 0.66, 2.9, 2.945); put('post', x - 0.045, x + 0.045, 0, 0.66, 0.955, 1.0); }
  }
  // the Swell box: walls, lid, slats, two chests, the door's frame
  const u = SWELL_UP;
  put('floorX', 1.2, 5.9, u - 0.1, u, -4.95, -0.7); put('trim', 1.12, 1.24, 0, u, -4.95, -0.62); put('case', 1.18, 5.9, 3.42, 3.52, -4.95, -0.6);
  put('boxZ', 1.18, 1.3, u, 3.42, -1.95, -0.62); put('boxZ', 1.18, 1.3, u, 3.42, -4.95, -3.3); put('boxZ', 1.18, 1.3, 2.62, 3.42, -3.3, -1.95);
  put('post', 1.14, 1.34, u, 2.66, -1.99, -1.89); put('post', 1.14, 1.34, u, 2.66, -3.36, -3.26); put('trim', 1.14, 1.34, 2.6, 2.7, -3.36, -1.89);
  put('chest', 1.2, 5.9, 0, 1.42, -0.76, -0.64); put('trimX', 1.2, 5.9, 3.28, 3.42, -0.76, -0.62);
  for (const x of [1.24, 2.8, 4.35, 5.85]) put('post', x - 0.05, x + 0.05, 1.42, 3.3, -0.78, -0.6);
  for (let i = 0; i < 8; i++) put('slat', 1.25, 5.88, 1.44 + i * 0.24, 1.47 + i * 0.24, -0.82, -0.56, 0.75);
  put('chest', 1.32, 5.9, u, 1.04, -4.95, -3.87); put('trimX', 1.32, 5.9, 1.04, 1.12, -4.95, -3.84); put('rack', 1.4, 5.85, 1.24, 1.262, -4.9, -3.95);
  put('chest', 2.32, 5.9, u, 1.24, -1.48, -0.78); put('trimX', 2.32, 5.9, 1.24, 1.32, -1.51, -0.78); put('rack', 2.4, 5.85, 1.42, 1.442, -1.44, -0.84);
  // the loft: floor, skirts, stair, rails
  put('floorX', -5.9, -1.3, LOFT - 0.09, LOFT, -3.5, -1.84); put('floorX', -5.9, -3.55, LOFT - 0.09, LOFT, -1.84, -0.7);
  put('lid', -5.9, -3.5, 0, LOFT - 0.02, -0.78, -0.7); put('boxZ', -1.4, -1.28, 0, LOFT - 0.02, -4.95, -1.84); put('lid', -3.55, -1.4, 0, LOFT - 0.02, -1.92, -1.84);
  for (let i = 0; i < 8; i++) { const x = -1.25 - (i + 1) * 0.2875, y = ((i + 1) / 8) * LOFT; put('tread', x - 0.02, x + 0.3, y - 0.05, y, -1.82, -0.76); put('riser', x + 0.262, x + 0.28, y - 0.25, y - 0.05, -1.82, -0.76); }
  put('caseX', -3.56, -1.28, -0.1, 0.02, -0.8, -0.72);
  for (const [x0, x1, z] of [[-5.9, -3.55, -0.74], [-3.5, -1.34, -1.88]]) { for (const y of [0.5, 0.98]) put('rail', x0, x1, LOFT + y, LOFT + y + 0.05, z - 0.03, z + 0.03); for (let x = x0 + 0.06; x <= x1 + 0.01; x += (x1 - x0 - 0.12) / 3) put('post', x - 0.03, x + 0.03, LOFT, LOFT + 0.98, z - 0.03, z + 0.03); }
  { const z0 = -3.45, z1 = -1.88, x = -1.34; for (const y of [0.5, 0.98]) put('railZ', x - 0.03, x + 0.03, LOFT + y, LOFT + y + 0.05, z0, z1); for (const z of [z0 + 0.1, -2.66]) put('post', x - 0.03, x + 0.03, LOFT, LOFT + 0.98, z - 0.03, z + 0.03); }
  { const a = Math.atan2(LOFT, 2.3), len = Math.hypot(LOFT, 2.3); (wood.rail ??= []).push(place(-2.4, 1.95, -0.74, len, 0.05, 0.06, 0, 0, -a)); for (let i = 0; i < 4; i++) { const x = -1.35 - i * 0.7; put('post', x - 0.03, x + 0.03, 0, ((-1.25 - x) / 2.3) * LOFT + 0.98, -0.77, -0.71); } }
  // bellows at the end of the aisle, on a crate
  put('lidX', -0.93, 0.93, 0, 0.72, -4.93, -4.08);
  // a stack of crates by the far wall of the front passage, and one still half unpacked in the loft
  put('lidX', 4.75, 5.85, 0, 0.5, 3.95, 4.4); put('lidX', 4.95, 5.85, 0.5, 0.92, 4.0, 4.4); put('lidX', -5.85, -5.1, LOFT, LOFT + 0.42, -1.5, -0.85);
  // the way out: a low door in the case
  put('boxZ', -5.89, -5.83, 0, 1.95, DOOR.z - 0.42, DOOR.z + 0.42); put('post', -5.9, -5.78, 0, 2.05, DOOR.z - 0.52, DOOR.z - 0.42); put('post', -5.9, -5.78, 0, 2.05, DOOR.z + 0.42, DOOR.z + 0.52); put('trim', -5.9, -5.78, 1.95, 2.07, DOOR.z - 0.52, DOOR.z + 0.52);

  const P = (o) => L.pine(o), kinds = {
    floorX: P({ along: 'x', wide: 0.19, dirt: 0.55, tone: [0.72, 0.55, 0.36] }), floorZ: P({ along: 'z', wide: 0.19, dirt: 0.55, tone: [0.72, 0.55, 0.36] }),
    trim: P({ along: 'z', wide: 5, seams: false, tone: [0.62, 0.45, 0.28] }), trimX: P({ along: 'x', wide: 5, seams: false, tone: [0.66, 0.49, 0.31] }),
    case: P({ along: 'z', wide: 0.24, tone: [0.5, 0.355, 0.225], dark: 0.8 }), caseX: P({ along: 'x', wide: 0.24, tone: [0.5, 0.355, 0.225], dark: 0.8 }),
    front: P({ along: 'x', wide: 0.29, tone: [0.76, 0.58, 0.37] }), chest: P({ along: 'x', wide: 0.24, tone: [0.79, 0.61, 0.39] }), chestTop: P({ along: 'x', wide: 0.3, seams: false }),
    rack: P({ along: 'x', wide: 9, seams: false, tone: [0.82, 0.66, 0.45] }), post: P({ along: 'y', wide: 9, seams: false, tone: [0.7, 0.52, 0.33] }),
    boxZ: P({ along: 'z', wide: 0.22, tone: [0.7, 0.53, 0.34] }), slat: P({ along: 'x', wide: 9, seams: false, tone: [0.8, 0.63, 0.42] }),
    lid: P({ along: 'x', wide: 0.21, tone: [0.75, 0.58, 0.38] }), lidX: P({ along: 'x', wide: 0.14, tone: [0.8, 0.64, 0.43] }), tread: P({ along: 'z', wide: 9, seams: false, dirt: 0.5, tone: [0.74, 0.57, 0.38] }), riser: P({ along: 'z', wide: 9, seams: false, tone: [0.5, 0.36, 0.23] }),
    rail: P({ along: 'x', wide: 9, seams: false, tone: [0.7, 0.52, 0.33] }), railZ: P({ along: 'z', wide: 9, seams: false, tone: [0.7, 0.52, 0.33] }),
  };
  for (const [kind, list] of Object.entries(wood)) many(S.box, kinds[kind], list);
  // the sky over the hole
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })); sky.material.colorNode = vec3(1.9, 2.15, 2.5); sky.rotation.x = Math.PI / 2; sky.position.set(s.x, H + 1.6, s.z); scene.add(sky);

  // ---- pipes ----
  const all = PIPES.filter((p) => !p.wood).map((p) => ({ x: p.x, z: p.z, base: p.base, r: p.r, foot: p.foot, long: p.long, face: p.face }));
  const real = all.length, more = (o) => all.push(o);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const side of [-1, 1]) for (const [z, big, small, r0, r1, n, face] of [[2.36, 1.75, 0.66, 0.088, 0.036, 19, 1], [2.11, 2.4, 0.9, 0.11, 0.046, 17, 1], [1.86, 1.3, 0.5, 0.066, 0.03, 22, 1], [1.6, 2.95, 1.1, 0.12, 0.056, 15, -1]]) for (let i = 0; i < n; i++) { const t = i / (n - 1), a = (1 - t) ** 1.35; more({ x: side * (5.55 - 4.3 * t + (rnd() - 0.5) * 0.02), z, base: 0.72, r: r1 + (r0 - r1) * a, foot: 0.24 + 0.14 * a, long: small + (big - small) * a, face }); }
  for (let i = 0; i < 16; i++) { const t = i / 15; more({ x: 5.6 - 4 * t, z: -4.5, base: 1.12, r: 0.02 + 0.035 * (1 - t), foot: 0.22, long: 0.45 + 1.15 * (1 - t), face: 1 }); more({ x: 5.55 - 3.95 * t, z: -4.78, base: 1.12, r: 0.026 + 0.04 * (1 - t), foot: 0.22, long: 0.7 + 1.25 * (1 - t), face: 1 }); if (i < 13) more({ x: 5.6 - 3 * (i / 12), z: -0.98, base: 1.32, r: 0.012 + 0.012 * (1 - t), foot: 0.16, long: 0.22 + 0.35 * (1 - t), face: -1 }); }
  // the big front pipes, seen from behind: their feet leave wedges of white church between them
  const front = []; for (let i = 0; i < 27; i++) { const x = -5.6 + i * 0.4308, t = Math.abs(((i + 1) % 7) - 3) / 3; front.push({ x, z: 4.64, base: 0.93, r: 0.165 - 0.035 * (1 - t), foot: 0.86 + 0.26 * t, long: 3.6 + 2.6 * t, face: 1 }); }
  const ao = attribute('aBase', 'float'), low = smoothstep(-0.05, 0.75, positionWorld.y.sub(ao)).mul(0.6).add(0.4), dark = attribute('shade', 'float');
  const metal = L.metal({ ao: low, dark }), dull = L.metal({ ao: low, dark, tone: [0.6, 0.6, 0.575], spots: 0.4, shine: 0.62 }), tin = L.metal({ ao: low, spots: 0.05, tone: [0.74, 0.73, 0.69], shine: 0.95 });
  const withBase = (g, list) => { const c = g.clone(); c.setAttribute('aBase', new THREE.InstancedBufferAttribute(new Float32Array(list.map((p) => p.base)), 1)); return c; };
  const set = (list, mat, collarMat) => {
    const turn = (p) => (p.face > 0 ? 0 : Math.PI), out = {};
    out.foot = many(withBase(S.foot, list), mat, list.map((p) => place(p.x, p.base, p.z, p.r, p.foot, p.r, 0, turn(p))));
    out.mouth = many(withBase(S.mouth(), list), mat, list.map((p) => place(p.x, p.base + p.foot, p.z, p.r, p.r, p.r, 0, turn(p))));
    out.body = many(withBase(S.body, list), mat, list.map((p) => place(p.x, p.base + p.foot + p.r * 3.2, p.z, p.r, p.long - p.r * 3.2, p.r, 0, turn(p))));
    out.cap = many(withBase(S.cap, list), mat, list.map((p) => place(p.x, p.base + p.foot + p.long - 0.015, p.z, p.r * 0.96, 1, p.r * 0.96)), { cast: false });
    if (collarMat) out.collar = many(withBase(S.collar, list), collarMat, list.map((p) => place(p.x, p.base + p.foot + p.long - 0.07, p.z, p.r * 1.09, 0.085, p.r * 1.09)), { cast: false });
    return out;
  };
  const pipes = set(all, metal, tin); set(front, dull, null);
  // wooden pipes of the Pedal: square, with a lip, a slot and a sheet of tin at the top to tune with
  const pedals = PIPES.filter((p) => p.wood), body = L.pine({ along: 'y', wide: 0.6, seams: false, tone: [0.66, 0.46, 0.28] });
  const woodBody = many(S.box, body, pedals.map((p) => place(p.x, p.base + p.long / 2 + 0.1, p.z - 0.1, p.r * 1.62, p.long, p.r * 1.9)));
  const flaps = many(withBase(S.box, pedals.map(() => ({ base: 1 }))), tin, pedals.map((p) => place(p.x, p.collar, p.z + p.r * 0.86, p.r * 0.95, 0.34, 0.012)), { cast: false });
  const black = new THREE.MeshBasicNodeMaterial(); black.colorNode = vec3(0.012, 0.01, 0.008);
  many(S.box, black, pedals.map((p) => place(p.x, LOFT + 0.42, p.z + p.r * 0.852, p.r * 1.2, 0.085, 0.01)), { cast: false, take: false });
  many(S.box, kinds.rack, pedals.map((p) => place(p.x, LOFT + 0.25, p.z + p.r * 0.88, p.r * 1.62, 0.24, 0.05)));
  // more behind them, and two rows of tall ones up the back wall over the bellows
  many(S.box, body, Array.from({ length: 9 }, (_, i) => place(-5.6 + i * 0.52, 3.1, -4.55, 0.42, 6 - i * 0.3, 0.46)));
  many(S.box, body, Array.from({ length: 5 }, (_, i) => place(-0.86 + i * 0.43, 4.2 - i * 0.08, -4.72, 0.36, 6.4 - i * 0.4, 0.36)));

  // ---- bellows: leather folds that breathe ----
  const leather = L.lit(vec3(0.34, 0.2, 0.12).mul(mx_noise_float(positionWorld.mul(vec3(9, 30, 9))).mul(0.3).add(0.9)), { rough: 0.7 }), folds = [];
  for (let i = 0; i < 7; i++) { const o = new THREE.Mesh(S.box, i % 2 ? leather : kinds.trimX); o.castShadow = o.receiveShadow = true; scene.add(o); folds.push(o); }
  const lid = new THREE.Mesh(S.box, kinds.lidX); lid.castShadow = lid.receiveShadow = true; scene.add(lid);
  const breathe = (t) => { const open = 0.72 + 0.17 * Math.sin(t * 0.8) + 0.03 * Math.sin(t * 2.3); let y = 0.72; folds.forEach((o, i) => { const h = 0.028 + (i % 2 ? 0.13 * open : 0); o.scale.set(1.62 - (i % 2 ? 0.16 : 0), h, 0.72 - (i % 2 ? 0.12 : 0)); o.position.set(0, y + h / 2, -4.5); y += h; }); lid.scale.set(1.66, 0.06, 0.76); lid.position.set(0, y + 0.03, -4.5); return y + 0.06; };
  breathe(0);

  // ---- black stencils on the crates ----
  const ink = (words, { w = 512, h = 128, size = 84 } = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.font = `${size}px ${face}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    const rows = words.split('\n'); rows.forEach((r, i) => { let px = size; x.font = `${px}px ${face}`; while (x.measureText(r).width > w * 0.96 && px > 10) { px -= 2; x.font = `${px}px ${face}`; } x.fillText(r, w / 2, h * ((i + 0.5) / rows.length) + size * 0.04); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
  };
  const decal = (words, x, y, z, w, h, { rx = 0, ry = 0, rz = 0, size, fade = 0.86, W, H: tall } = {}) => {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.colorNode = vec3(0.028, 0.024, 0.02).mul(L.room(positionWorld, L.N).mul(0.5).add(0.5));
    m.opacityNode = texture(ink(words, { size, w: W, h: tall })).r.mul(smoothstep(-0.75, -0.1, mx_noise_float(positionWorld.mul(38)))).mul(fade);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); scene.add(o); return o;
  };
  const up = -Math.PI / 2, back = Math.PI;
  decal('GREAT ORGAN  C SIDE', -3.3, 0.36, 2.926, 2.7, 0.36, { W: 1024, size: 96 }); decal('BOX 14 OF 40   HULL', 3.35, 0.36, 2.926, 2.7, 0.36, { W: 1024, size: 96 });
  decal('GREAT  C SIDE  BEHIND', -3.3, 0.36, 0.974, 2.7, 0.36, { ry: back, W: 1024, size: 96 }); decal('GREAT  SHARP SIDE', 3.3, 0.36, 0.974, 2.5, 0.36, { ry: back, W: 1024, size: 96 });
  decal('HULL\nHARLINGEN', -0.1, 0.004, 3.72, 1.5, 0.66, { rx: up, W: 512, H: 224, size: 104, fade: 0.5 }); decal('THIS SIDE UP', 3.6, 0.004, 3.7, 1.9, 0.34, { rx: up, W: 768, size: 104, fade: 0.45 }); decal('KEEP DRY', -3.6, 0.004, 3.66, 1.5, 0.34, { rx: up, size: 104, fade: 0.45 });
  decal('ORGAN PIPES\nDO NOT STACK', -4.7, 1.12, -0.694, 1.9, 0.8, { W: 768, H: 320, size: 124 });
  decal('PEDAL', -1.274, 1.42, -2.9, 1.3, 0.36, { ry: Math.PI / 2, size: 108 }); decal('SWELL', 1.174, 2.0, -1.28, 0.95, 0.3, { ry: -Math.PI / 2, size: 108 }); decal('SHUT THE DOOR', 1.174, 1.68, -4.0, 1.0, 0.2, { ry: -Math.PI / 2, W: 768, size: 104 });
  decal('SWELL SLATS\nBOX 31 OF 40', 3.55, 0.92, -0.632, 1.9, 0.72, { W: 768, H: 300, size: 118 }); decal('WIND', 0, 0.38, -4.07, 1.0, 0.36, { size: 112 }); decal('FRAGILE', 5.3, 0.25, 3.944, 0.9, 0.24, { ry: back, size: 104 });
  decal('OUT', -5.822, 1.5, DOOR.z, 0.5, 0.22, { ry: Math.PI / 2, size: 112 }); decal('FRONT PIPES  27', -2.2, 0.44, 4.414, 2.2, 0.32, { ry: back, W: 768, size: 100 }); decal('J. BINNS  HULL  1891', 2.3, 0.44, 4.414, 2.6, 0.32, { ry: back, W: 1024, size: 96 });
  decal('SWELL BACK ROW', 3.4, 0.72, -3.862, 2.2, 0.26, { W: 1024, size: 100 }); decal('BY THE SLATS', 4.1, 0.82, -1.488, 1.7, 0.26, { ry: back, W: 768, size: 100 });
  // a letter stencilled at the foot of every pipe that can be tuned
  { const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'].forEach((n, i) => { const cx = (i % 4) * 128 + 64, cy = Math.floor(i / 4) * 128 + 64, sharp = [1, 3, 6, 8, 10].includes(i); x.font = `108px ${face}`; x.fillText(n, cx - (sharp ? 16 : 0), cy + 6); if (sharp) { x.fillRect(cx + 22, cy - 34, 5, 44); x.fillRect(cx + 34, cy - 38, 5, 44); x.fillRect(cx + 15, cy - 22, 31, 7); x.fillRect(cx + 15, cy - 6, 31, 7); } });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
    const g = new THREE.PlaneGeometry(1, 1), cell = new Float32Array(PIPES.length * 2); PIPES.forEach((p, i) => { const n = p.m % 12; cell[i * 2] = (n % 4) / 4; cell[i * 2 + 1] = 1 - (Math.floor(n / 4) + 1) / 3; }); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.colorNode = vec3(0.03, 0.026, 0.022); m.opacityNode = texture(t, uv().mul(TSL.vec2(0.25, 1 / 3)).add(attribute('aCell', 'vec2'))).r.mul(0.85);
    const at = { gl: [0.6, 2.948], gr: [0.6, 2.948], bl: [0.82, 0.996], br: [0.82, 0.996], sb: [0.96, -3.864], sf: [1.16, -1.486], pd: [0, 0] };
    const o = new THREE.InstancedMesh(g, m, PIPES.length); PIPES.forEach((p, i) => { const id = ROWS[p.row].id, [y, z] = at[id], size = p.wood ? 0.2 : 0.095; o.setMatrixAt(i, p.wood ? place(p.x, LOFT + 0.78, p.z + p.r * 0.853, size, size, 1) : place(p.x, y, z, size, size, 1, 0, p.face > 0 ? 0 : Math.PI)); }); o.frustumCulled = false; scene.add(o); }

  // ---- the lamp in the box, and a glass that shows how warm the box is ----
  const lampMat = new THREE.MeshBasicNodeMaterial(); lampMat.colorNode = vec3(3.2, 2.5, 1.5);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), lampMat); bulb.position.set(3.5, 3.1, -2.62); scene.add(bulb);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.16, 8, 1, true), new THREE.MeshBasicNodeMaterial({ wireframe: true })); cage.material.colorNode = vec3(0.03, 0.03, 0.03); cage.position.set(3.5, 3.12, -2.62); scene.add(cage);
  const cord = new THREE.Mesh(S.box, black); cord.scale.set(0.012, 0.22, 0.012); cord.position.set(3.5, 3.3, -2.62); scene.add(cord);
  const paper = L.lit(vec3(0.9, 0.87, 0.79)), glass = new THREE.Mesh(S.box, paper); glass.scale.set(0.015, 0.34, 0.1); glass.position.set(1.33, 1.95, -1.72); scene.add(glass);
  const red = new THREE.MeshBasicNodeMaterial(); red.colorNode = vec3(0.36, 0.03, 0.02); const mercury = new THREE.Mesh(S.box, red); scene.add(mercury);
  const heat = (v2) => { const h = 0.05 + 0.23 * Math.min(1, v2 / 8); mercury.scale.set(0.006, h, 0.014); mercury.position.set(1.342, 1.79 + h / 2, -1.72); }; heat(0);
  return { pipes, all, real, woodBody, pedals, flaps, breathe, heat, place };
}
