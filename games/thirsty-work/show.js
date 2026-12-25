// The show: draws the plain and answers its events. It decides nothing.
import { Blend, turnTo } from '../../base/clock.js';
import { makeRng } from '../../base/rng.js';
import { face } from './type/grandstander-800.js';
import { W, H, CELL, GW, GH, PLANTS, HOT, landOf } from './levels.js';
import { begin as beginWorld, pondR, sizeOf, kindsOf } from './rules.js';
import { useThree, Flock, Pipe, dice, rgb, ball, lump, join, rod, crackTile, trailMap, fieldMap, elephant, hotShapes, plantShapes, treeShapes, melonShape, leaf } from './art.js';
import { sounds } from './sounds.js';

const { sin, cos, atan2, hypot, min, max, exp, PI, abs, floor, sqrt } = Math, HX = W / 2, HY = H / 2;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (rate, dt) => 1 - exp(-rate * dt), mixN = (a, b, k) => a + (b - a) * k;

// one look for each place: its colours, light and hour
const LOOKS = [
  { dry: '#e6ab43', pale: '#f6cf74', crack: '#8d4c22', trail: '#fbe3a6', edge: '#c98436', mud: '#5d3524', wet: '#8a5a2c', grass: '#5cb82f', tip: '#c6ee55', turf: '#4aa531', flowers: ['#ffffff', '#ff6fa8', '#ffe04a', '#ff8a3a'], sky: '#3f9fe0', low: '#ffe7b4', sun: '#ffd894', power: 3.7, from: [-15, 13, 7], hemi: '#a8d2ff', bounce: '#d9924a', fill: 1.55, deep: '#0f8fb0', shallow: '#5fe0d8', comb: 0, size: 5.2, cloud: '#ffffff', expose: 1.0, dust: '#f3cf86' },
  { dry: '#e9e4f2', pale: '#ffffff', crack: '#b9a6d6', trail: '#f7c3cf', edge: '#d99ab4', mud: '#8f7aa8', wet: '#b7a9d2', grass: '#1fae8c', tip: '#8df0c0', turf: '#27a88a', flowers: ['#ff5f9a', '#ffffff', '#ffb0d0', '#ff8fc0'], sky: '#1f8fe0', low: '#d8f3ff', sun: '#fffaf0', power: 3.1, from: [-3, 18, 7], hemi: '#bcd8ff', bounce: '#e8c8dc', fill: 1.6, deep: '#009fc8', shallow: '#7ff2f0', comb: 1, size: 6.4, cloud: '#ffffff', expose: 0.86, dust: '#ffffff' },
  { dry: '#c4563a', pale: '#e58058', crack: '#6a1f24', trail: '#f7bd92', edge: '#9c3a2c', mud: '#54202a', wet: '#8a3a2c', grass: '#35b566', tip: '#b6f07a', turf: '#2ea35c', flowers: ['#ffe04a', '#ffffff', '#ff9a3a', '#c07aff'], sky: '#3a4458', low: '#c9b27a', sun: '#ffd26a', power: 3.9, from: [15, 11, 8], hemi: '#a9b8e6', bounce: '#c0604a', fill: 2.1, deep: '#0f6f8f', shallow: '#4fc8c8', comb: 0, size: 6.2, cloud: '#6f7890', expose: 1.02, dust: '#e08a5a' },
];
const SKINS = [['#ff7db0', '#ffb8d2', '#12b5b8', '#ffd84a'], ['#9a78f0', '#cdb8ff', '#ff9a2e', '#ffffff']];

export async function make(app, stage, tell) {
  await tell('Choosing the letters', 0.05);
  await app.pane.useFace(face, 'sans-serif');
  sounds(app);
  useThree(stage);
  const { THREE, TSL, renderer } = stage, { texture, uniform, positionWorld, vec2, vec3, float, mix, smoothstep, time, uv } = TSL;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.5, 260);

  // ---- light and sky ----
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#888', 1.5); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 1, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2;
  const U = {}; for (const k of ['dry', 'pale', 'crack', 'trail', 'edge', 'mud', 'wet', 'turf', 'grass', 'sky', 'low', 'deep', 'shallow']) U[k] = uniform(new THREE.Color('#888')); U.size = uniform(5); U.level = uniform(1); U.gloom = uniform(0); U.dark = uniform(0); U.lush = uniform(0);
  scene.fog = new THREE.Fog('#fff', 60, 170);
  const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false }), up = positionWorld.y.div(150); skyMat.colorNode = mix(mix(U.low, U.sky, smoothstep(0.0, 0.42, up)), vec3(0.16, 0.2, 0.29), U.gloom.mul(0.75));
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), skyMat); sky.frustumCulled = false; scene.add(sky);

  // ---- the ground ----
  await tell('Cracking the ground', 0.12);
  const cracks = [crackTile(384, 7, false, 4), crackTile(384, 8, true, 9)], trails = [trailMap(0), null, null], field = fieldMap(), shown = new Float32Array(GW * GH * 2);
  const groundMat = new THREE.MeshStandardNodeMaterial(), P = positionWorld.xz, crackN = texture(cracks[0], P.div(U.size)), crackFar = texture(cracks[0], P.div(U.size.mul(2.7))), mapUV = P.add(vec2(HX, HY)).div(vec2(W, H)), fieldN = texture(field, mapUV), trailN = texture(trails[0], mapUV);
  {
    const grain = crackN.b, rough = grain.sub(0.5), ragged = mapUV.add(vec2(rough.mul(0.07), crackFar.b.sub(0.5).mul(0.09))), inside = smoothstep(0, 0.02, ragged.x).mul(smoothstep(1, 0.98, ragged.x)).mul(smoothstep(0, 0.03, ragged.y)).mul(smoothstep(1, 0.97, ragged.y));
    const far = trailN.r.mul(3).add(rough.mul(0.34)), onTrail = smoothstep(0.95, 0.72, far), rim = smoothstep(1.2, 0.95, far).mul(onTrail.oneMinus()), basin = smoothstep(0.52, 0.40, trailN.g.add(rough.mul(0.05))).mul(inside);
    const wet = smoothstep(0.12, 0.5, fieldN.r.add(rough.mul(0.35))).mul(inside), green = mix(smoothstep(0.3, 0.6, U.lush.add(rough.mul(0.5))).mul(U.lush.min(1)), smoothstep(0.26, 0.42, fieldN.g.add(rough.mul(0.4))), inside);
    const line = crackN.r.mul(onTrail.mul(0.75).oneMinus()), plate = mix(U.dry, U.pale, crackN.g.mul(0.55).add(crackFar.b.mul(0.7)).sub(0.12).clamp(0, 1));
    let c = mix(plate, U.crack, line.mul(0.66)); c = mix(c, U.edge, rim.mul(0.55)); c = mix(c, mix(U.trail, U.edge, line.mul(0.6).add(rough.abs().mul(0.5))), onTrail);
    c = mix(c, U.mud.mul(grain.mul(0.5).add(0.75)), basin); const turf = mix(U.turf.mul(0.72), U.grass, grain.mul(1.3).sub(0.15).clamp(0, 1)); c = mix(c, turf, green.mul(basin.mul(0.7).oneMinus())); c = mix(c, c.mul(mix(vec3(1), U.wet, 0.7)).mul(0.8), wet.mul(green.mul(0.75).oneMinus()));
    groundMat.colorNode = c.mul(mix(float(1), float(0.62), U.gloom)); groundMat.roughnessNode = mix(float(0.94), float(0.24), wet.mul(green.mul(0.5).oneMinus()));
  }
  const groundGeo = new THREE.PlaneGeometry(90, 66, 150, 110); groundGeo.rotateX(-PI / 2); const ground = new THREE.Mesh(groundGeo, groundMat); ground.receiveShadow = true; ground.frustumCulled = false; scene.add(ground);
  const plainMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }); plainMat.colorNode = mix(mix(U.dry, U.pale, crackFar.b), U.turf, U.lush.min(1).mul(0.85)).mul(mix(float(1), float(0.62), U.gloom)); const plain = new THREE.Mesh(new THREE.CircleGeometry(230, 40), plainMat); plain.rotation.x = -PI / 2; plain.position.y = -0.9; scene.add(plain);

  // ---- the puddle ----
  const pondMat = new THREE.MeshBasicNodeMaterial({ transparent: true }), pr = uv().sub(0.5).length().mul(2), lace = texture(cracks[0], P.div(3.1).add(vec2(time.mul(0.02), time.mul(0.013)))).r, lace2 = texture(cracks[0], P.div(2.3).sub(vec2(time.mul(0.017), time.mul(-0.021)))).r;
  { const shore = pr.add(lace.mul(0.05)).add(time.mul(1.3).add(P.x.mul(1.7)).sin().mul(0.012)); const base = mix(U.deep, U.shallow, smoothstep(0.25, 0.98, pr)); pondMat.colorNode = mix(base.add(lace.mul(lace2).mul(0.55)).add(lace.mul(0.07)), vec3(1), smoothstep(0.915, 0.95, shore).mul(0.85)).mul(mix(float(1), float(0.72), U.gloom)); pondMat.opacityNode = smoothstep(1.0, 0.97, pr); }
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 56), pondMat); pond.rotation.x = -PI / 2; scene.add(pond);

  // ---- everything that stands or flies in numbers ----
  await tell('Growing the plants', 0.3);
  const T = treeShapes(), PL = plantShapes(), HS = hotShapes(), F = {};
  const flock = (name, geo, most, o) => (F[name] = new Flock(scene, geo, most, o));
  flock('tuft', T.tuft, 3000, { mul: true, both: true, shadow: false, sway: 0.09, rough: 0.8, upright: true }); flock('flower', T.flower, 420, { shadow: false, mul: true });
  for (const k of ['acacia', 'snag', 'baobab', 'butte', 'boulder', 'termite', 'bird']) flock(k, T[k], k === 'boulder' ? 90 : 26, { rough: 0.85 });
  flock('pad', join([[new THREE.CylinderGeometry(0.42, 0.4, 0.05, 20, 1, false, 0.3, 5.7), '#2f9a4a', { top: '#6fd05a' }]]), 6, { shadow: false });
  flock('berry', PL.berry, 40, { rough: 0.5 }); flock('melon', PL.melon, 40, { rough: 0.55, both: true }); flock('arm', PL.arm, 40, { both: true }); flock('fruit', PL.fruit, 60, { rough: 0.3 }); flock('slap', PL.slap, 40, { both: true }); flock('paddle', PL.paddle, 40, { both: true, rough: 0.4 }); flock('fountain', PL.fountain, 40, { rough: 0.5, both: true });
  flock('shot', ball(0.13, 10, 8).clone(), 60, { rough: 0.3 }); { const c = join([[ball(0.13, 10, 8), '#e0245e']]); scene.remove(F.shot.mesh); flock('shot', c, 60, { rough: 0.3 }); }
  for (const k of ['coal', 'spark', 'clinker', 'moth', 'leech', 'furnace', 'door']) flock(k, HS[k], k === 'furnace' || k === 'door' ? 4 : 90, { glow: cracks[0], rough: 0.7 });
  flock('wing', HS.wing, 180, { glow: cracks[0], both: true });
  const drop = join([[new THREE.IcosahedronGeometry(1, 2), '#ffffff']]); flock('bit', drop, 700, { mul: true, rough: 0.35, shadow: false, lit: 0.18 }); flock('puff', join([[lump(1, 0.05, 12, 2), '#ffffff']]), 160, { mul: true, rough: 1, shadow: false, lit: 0.22 });
  flock('seed', join([[ball(0.17, 12, 8), '#ffd23a', { size: [1.35, 0.8, 0.95] }], [ball(0.06, 6, 6), '#7ad03a', { at: [0.22, 0.05, 0] }]]), 120, { rough: 0.3, lit: 0.35 });
  flock('cloud', join([[lump(1, 0.06, 17, 3, 0.8), '#ffffff']]), 40, { mul: true, rough: 1, lit: 0.25 });
  flock('rain', join([[new THREE.CylinderGeometry(0.016, 0.016, 1.1, 4), '#cfeaff']]), 420, { shadow: false, lit: 0.6 });
  flock('vent', join([[lump(0.5, 0.24, 14, 2, 0.8), '#5a3f4c', { top: '#94787c' }]]), 40, { rough: 0.9 }); flock('magma', join([[new THREE.CylinderGeometry(1.05, 1.15, 0.1, 24), '#ff5a10', { mask: 1.35 }]]), 4, { glow: cracks[0], shadow: false });

  // ---- rings on the ground: the trunk's water, where a seed goes, how far it reaches ----
  const ringMat = (color, o = 1) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.colorNode = uniform(new THREE.Color(color)); m.ink = m.colorNode; m.part = uniform(1); m.fade = uniform(o); const a = TSL.atan(uv().y.sub(0.5), uv().x.sub(0.5)).div(PI * 2).add(0.5); m.opacityNode = smoothstep(0.0, 0.004, m.part.sub(a)).mul(0.86).add(0.14).mul(m.fade); return m; };
  const ringOf = (a, b, mat) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 56), mat); m.rotation.x = -PI / 2; m.renderOrder = 3; scene.add(m); return m; };
  const waterMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.12 }), rush = texture(cracks[0], positionWorld.xy.mul(0.34).add(positionWorld.zz.mul(0.21)).sub(vec2(time.mul(1.3), time.mul(0.9)))), streak = smoothstep(0.35, 0.62, rush.b).mul(0.8).add(rush.r.mul(0.5)); waterMat.colorNode = mix(vec3(0.05, 0.42, 0.86), vec3(0.82, 0.97, 1), streak); waterMat.emissiveNode = mix(vec3(0.01, 0.16, 0.42), vec3(0.32, 0.5, 0.56), streak);

  // ---- the elephants ----
  await tell('Waking the elephant', 0.55);
  const herd = SKINS.map((c) => { const e = elephant(...c); e.root.rotation.order = 'YXZ'; scene.add(e.root); const jet = new Pipe(scene, waterMat, 18, 10); jet.mesh.castShadow = true; return { ...e, e, jet, tank: ringOf(0.86, 0.99, ringMat('#1fa8f0')), spot: ringOf(0.5, 0.62, ringMat('#ffffff')), reach: ringOf(0.985, 1, ringMat('#ffffff', 0.5)), face: 0, lean: 0, squash: 0, sv: 0, slide: 0, spray: 0, reachOn: 0, last: 0, tipW: new THREE.Vector3() }; });

  // ---- small things that fly about ----
  const bits = [], rnd = makeRng('show'), R = (a, b) => a + rnd() * (b - a);
  const COL = { water: rgb('#bdeeff'), white: rgb('#ffffff'), steam: rgb('#fff3f0'), juice: rgb('#ff3a5a'), rind: rgb('#4fae3a'), leafy: rgb('#7ad04a'), ember: rgb('#ff8a2a'), gold: rgb('#ffd23a'), dust: rgb('#f3cf86'), berry: rgb('#ff3a78'), soot: rgb('#3a2c34') };
  function fly(kind, x, h, y, { n = 1, speed = 3, up = 3, size = 0.1, life = 0.6, fall = 12, spread = 0.1, vx = 0, vy = 0, puff = false, grow = 0 }) {
    if (app.hurrying) return; const color = COL[kind];
    for (let i = 0; i < n && bits.length < 820; i++) { const a = rnd() * PI * 2, s = speed * R(0.4, 1); bits.push({ x: x + cos(a) * spread * rnd(), y: y + sin(a) * spread * rnd(), h: h + rnd() * spread, vx: vx + cos(a) * s, vy: vy + sin(a) * s, vh: up * R(0.5, 1.1), size: size * R(0.6, 1.25), life: life * R(0.7, 1.2), t: 0, fall, color, puff, grow }); }
  }
  let shake = 0, hold = 0, level = -1, look = LOOKS[0], land = landOf(0), greenAll = 0;
  const jolt = (k) => { if (!app.hurrying) shake = min(1, shake + k * (app.settings.shake ?? 1)); }, stop = (s) => { if (!app.hurrying && !app.demo) hold = max(hold, s); };
  const rumble = (i, a, b, ms) => { if (!app.hurrying && app.screen === 'play' && !app.demo) app.devices.seats[i]?.rumble?.(a, b, ms); };

  // ---- a place is laid out ----
  const tufts = []; let blooms = [];
  function lay(l) {
    if (level === l) return; level = l; look = LOOKS[l]; land = landOf(l); trails[l] ??= trailMap(l);
    for (const k in U) if (look[k] && typeof look[k] === 'string') U[k].value.set(look[k]);
    U.size.value = look.size; trailN.value = trails[l]; crackN.value = cracks[look.comb]; crackFar.value = cracks[look.comb];
    COL.dust = rgb(look.dust); sun.color.set(look.sun); sun.position.set(...look.from).multiplyScalar(1.6); hemi.color.set(look.hemi); hemi.groundColor.set(look.bounce); scene.fog.color.set(look.low); renderer.toneMappingExposure = look.expose;
    const d = dice(l * 31 + 7), pos = groundGeo.attributes.position, bowl = (x, z) => { const q = hypot(x + HX - land.pond.x, z + HY - land.pond.y), r = land.pond.r; return -0.42 * (1 - clamp((q - r * 0.55) / (r * 0.75), 0, 1) ** 1.4); };
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), out = max(0, max(abs(x) - HX - 1, max(-z - HY - 0.5, (z - HY - 2) * 0.6))); pos.setY(i, bowl(x, z) + min(1, out / 7) * (sin(x * 0.31 + l) * cos(z * 0.27) * 0.7 + sin(x * 0.12 + z * 0.17) * 0.9) - (z > HY + 3 ? (z - HY - 3) * 0.12 : 0)); }
    pos.needsUpdate = true; groundGeo.computeVertexNormals();
    tufts.length = 0; blooms = []; const f = F.tuft, g1 = rgb(look.grass), g2 = rgb(look.tip); f.start();
    for (let i = 0; i < 2900; i++) { const x = d() * W, y = d() * H, c = floor(y / CELL) * GW + floor(x / CELL), q = land.near[c]; if (q < 0.95 || hypot(x - land.pond.x, y - land.pond.y) < land.pond.r + 0.15) continue; const k = d(); tufts.push({ x, y, c, s: 0, v: 0, turn: d() * 6.3, big: R(0.7, 1.25) * (l === 1 ? 0.8 : 1), at: 0.3 + d() * 0.35, i: f.n }); f.add(x - HX, 0, y - HY, 0, 0.0001, 0.0001, 0.0001, mixN(g1[0], g2[0], k), mixN(g1[1], g2[1], k), mixN(g1[2], g2[2], k)); }
    f.done(); f.mesh.visible = true;
    F.flower.start(); for (let i = 0; i < 400; i++) { const x = d() * W, y = d() * H, c = floor(y / CELL) * GW + floor(x / CELL); if (land.near[c] < 0.95 || hypot(x - land.pond.x, y - land.pond.y) < land.pond.r + 0.2) continue; blooms.push({ x, y, c, s: 0, v: 0, turn: d() * 6.3, big: R(0.85, 1.5), at: 0.62 + d() * 0.35, i: F.flower.n }); F.flower.add(x - HX, 0, y - HY, 0, 0.0001, 0.0001, 0.0001, ...rgb(look.flowers[floor(d() * look.flowers.length)])); } F.flower.done();
    for (const k of ['acacia', 'snag', 'baobab', 'butte', 'boulder', 'termite', 'bird', 'vent', 'magma']) F[k].start();
    const put = (k, x, z, s, sy = s) => F[k].add(x, -0.12, z, d() * 6.3, s, sy, s);
    if (l === 0) { for (const [x, z, s] of [[-12.6, -10.2, 1.15], [-6.4, -11.4, 1.0], [3.6, -11, 1.25], [10.8, -10.4, 1.05], [15.8, -8.4, 1.3], [-17.4, -5, 1.3], [17.2, 1.5, 1.1], [-17, 5.5, 1.2], [16.6, 8.6, 1.2], [-9, -17, 1.6], [7, -18, 1.8], [22, -15, 2], [-22, -14, 1.9], [0, -23, 2.1], [-15.6, 11.2, 1.0]]) put('acacia', x, z, s); for (const [x, z, s] of [[-14.6, -7.2, 1], [13.8, -9, 0.8], [15.4, 5, 0.9], [-2, -10.2, 0.75], [-15, 1.6, 0.8]]) put('termite', x, z, s); }
    if (l === 1) { for (const [x, z, s] of [[-13.2, -9.4, 1.4], [6.4, -10, 1.6], [15.6, 3, 1.2], [-15.6, 6.8, 1.4], [16.8, -7, 1.7], [-3, -13, 1.9]]) put('snag', x, z, s); for (let i = 0; i < 20; i++) { const a = i * 0.7, far = i < 11; put('bird', far ? -7.5 + cos(a * 3) * 3 + i * 1.3 : (i % 2 ? 15.4 : -15.6) + d() * 1.6, far ? -10.6 + sin(a * 2) * 1 : -4 + d() * 11, 0.8 + d() * 0.4); } }
    if (l === 2) { for (const [x, z, s, h] of [[-13, -11.4, 1.0, 1], [-6, -13, 1.3, 1.3], [2.6, -12.4, 1.0, 0.8], [9.4, -13.4, 1.6, 1.4], [16.8, -9.6, 1.2, 1.1], [-19, -5, 1.6, 1.2], [19.4, -2, 1.3, 1.1], [-19, 6, 1.3, 0.8], [-1, -22, 2.4, 2.2], [18, -20, 2.6, 2.4], [-18, -20, 2.3, 2]]) put('butte', x, z, s, s * h); for (const [x, z, s] of [[-1.4, -10.6, 1.0], [13, -10, 0.9], [-16.2, 1, 1.1], [16.4, 3, 1.0]]) put('baobab', x, z, s); }
    for (let i = 0; i < 46; i++) { const side = i % 4, x = side === 0 ? -HX - 1 - d() * 5 : side === 1 ? HX + 1 + d() * 5 : (d() - 0.5) * 36, z = side < 2 ? (d() - 0.5) * 24 : side === 2 ? -HY - 1 - d() * 5 : HY + 0.4 + d() * 1.6; const s = 0.2 + d() * d() * 0.75, c = l === 2 ? rgb('#8a2f20') : l === 1 ? rgb('#efe6f6') : rgb('#c98a4a'); F.boulder.add(x, -0.02, z, d() * 6, s, s * R(0.7, 1), s, ...c, 0.6); }
    for (const t of land.trails) { const p = t.pts[14]; F.magma.add(p[0] - HX, 0.02, p[1] - HY, 0, 1, 1, 1, 1, 0, 0.3); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + d() * 0.3, b = 0.7 + d() * 0.8; F.vent.add(p[0] - HX + cos(a) * 1.25, 0.08, p[1] - HY + sin(a) * 1.25, d() * 6, b, b * (0.8 + d() * 0.7), b); } }
    for (const k of ['acacia', 'snag', 'baobab', 'butte', 'boulder', 'termite', 'bird', 'vent', 'magma']) F[k].done();
    shown.fill(0); field.image.data.fill(0); field.needsUpdate = true; greenAll = 1;
  }

  // ---- what is shown when nobody plays: the place itself, posed ----
  const stands = {};
  function stand(l, won) {
    const key = `${l}${won}`; if (stands[key]) return stands[key];
    const L = landOf(l).L, w = beginWorld({ options: { level: l }, count: 1 }), p = L.pond, d = dice(3); w.posed = true; w.won = won;
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) { const i = gy * GW + gx, x = (gx + 0.5) * CELL, y = (gy + 0.5) * CELL, q = hypot(x - p[0], y - p[1]); if (won || q < 4.6 + sin(atan2(y - p[1], x - p[0]) * 3) * 0.8) w.green[i] = hypot(x - p[0] + 1.6, (y - p[1] - 4.1) * 0.8) < 1.7 ? 0.3 : landOf(l).near[i] < 0.75 ? (won ? 0.4 : 0.1) : 1; }
    w.plants = []; const kinds = ['berry', 'melon', 'slap', 'fountain'].filter((k) => L.opens[k] !== undefined), A = [[-3.6, -2.2], [-3.9, 0.9], [3.7, -1.4], [-2.4, 3.3], [3.2, 2.6], [0.6, -3.9]];
    A.forEach(([a, b], i) => { const x = p[0] + a, y = p[1] + b; if (y < H - 0.6 && x > 0.6 && landOf(l).near[floor(y / CELL) * GW + floor(x / CELL)] > 0.9) w.plants.push({ id: 900 + i, kind: [kinds[0], 'melon', kinds.at(-1), 'melon', kinds[2] ?? 'berry', 'berry'][i], x, y, water: [100, 88, 100, 70, 90, 100][i], aim: d() * 6, turbo: 0, fired: -9, fed: -9 }); });
    const me = w.who[0]; me.x = p[0] - 0.9; me.y = p[1] + p[2] + 0.75; me.face = 2.45; return (stands[key] = w);
  }

  const blend = new Blend(), vis = new Map(), hots = new Map(), cam = { x: 0, y: 0, d: 30, ready: false }; let clock = 0, title = 0, cloudAt = 0;
  const toWorld = new THREE.Vector3(), eye = new THREE.Vector3(), aimAt = new THREE.Vector3(), ray = new THREE.Raycaster();
  const project = (x, y) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera); const o = ray.ray.origin, d = ray.ray.direction, k = d.y < -0.01 ? -(o.y - 0.4) / d.y : 60; return { x: clamp(o.x + d.x * k + HX, -2, W + 2), y: clamp(o.z + d.z * k + HY, -2, H + 2) }; };
  /** Where a place in the world is on the screen, in CSS pixels. */
  const onScreen = (x, h, y) => { toWorld.set(x - HX, h, y - HY).project(camera); return { x: (toWorld.x * 0.5 + 0.5) * stage.w, y: (0.5 - toWorld.y * 0.5) * stage.h }; };

  function putCamera(w, dt, posed) {
    const wide = stage.w / stage.h, tall = wide < 1; let pitch = 0.98, tx, tz, dist, fov = 30;
    if (posed) {
      const p = land.pond, sway = sin(clock * 0.13) * 0.05, a = -0.1 + sway; fov = tall ? 46 : 32; aimAt.set(p.x - HX + (tall ? -0.9 : -2.9), tall ? 0.7 : 1.35, p.y - HY + 1.4); const r = tall ? 10.5 : 8.8; eye.set(aimAt.x + sin(a) * r, tall ? 3.2 : 1.75, aimAt.z + cos(a) * r);
      camera.fov = fov; camera.position.copy(eye); camera.lookAt(aimAt); camera.updateProjectionMatrix(); cam.ready = false; return;
    }
    const n = w.who.length, mx = w.who.reduce((s, m) => s + m.x, 0) / n - HX, my = w.who.reduce((s, m) => s + m.y, 0) / n - HY;
    if (tall) { pitch = 1.02; dist = 15.5 / (2 * Math.tan((fov / 2) * PI / 180) * wide); tx = clamp(mx, -7.4, 7.4); tz = 0.4 + my * 0.12; dist = min(dist, 60); }
    else { const k = 2 * Math.tan((fov / 2) * PI / 180); dist = max(25.8 / (k * wide), 15.5 / k); tx = clamp(mx * 0.3, -3, 3); tz = 0.75 + clamp(my * 0.24, -1.7, 1.7); }
    if (w.rain) { dist *= 1 + min(1, w.rain / 4) * 0.06; }
    if (!cam.ready || app.hurrying) { cam.x = tx; cam.y = tz; cam.d = dist; cam.ready = true; } const k = ease(3.2, dt); cam.x += (tx - cam.x) * k; cam.y += (tz - cam.y) * k; cam.d += (dist - cam.d) * k;
    const s = shake * shake * 0.5, sx = sin(clock * 71) * s, sy = cos(clock * 83) * s; aimAt.set(cam.x + sx, 0, cam.y + sy); eye.set(cam.x * 0.94 + sx, sin(pitch) * cam.d, cam.y + cos(pitch) * cam.d + sy);
    camera.fov = fov; camera.position.copy(eye); camera.lookAt(aimAt); camera.updateProjectionMatrix();
  }

  function drawField(w, dt) {
    const data = field.image.data, k = app.hurrying || greenAll ? 1 : ease(9, dt), G = w.green; let any = false;
    const soft = (i) => { const x = i % GW, l = x ? i - 1 : i, r = x < GW - 1 ? i + 1 : i, u = i >= GW ? -GW : 0, d = i < GW * GH - GW ? GW : 0; return G[i] * 0.3 + (G[l] + G[r] + G[i + u] + G[i + d]) * 0.115 + (G[l + u] + G[r + u] + G[l + d] + G[r + d]) * 0.06; };
    for (let i = 0; i < GW * GH; i++) { const a = shown[i * 2], b = shown[i * 2 + 1], na = a + (w.wet[i] - a) * k, nb = b + (soft(i) - b) * k; if (abs(na - a) + abs(nb - b) > 0.0005) { shown[i * 2] = na; shown[i * 2 + 1] = nb; data[i * 4] = na * 255; data[i * 4 + 1] = nb * 255; any = true; } } if (any) field.needsUpdate = true;
    const springs = (list, f, sink) => {
      let moved = false; const o = f.o;
      for (const t of list) { const g = shown[t.c * 2 + 1], to = g > t.at ? t.big * min(1, 0.55 + (g - t.at) * 1.3) : 0; if (greenAll) { t.s = to; t.v = 0; } else { if (abs(to - t.s) < 0.004 && abs(t.v) < 0.02) continue; t.v += ((to - t.s) * 150 - t.v * 13) * dt; t.s = max(0, t.s + t.v * dt); } moved = true; const s = max(0.0001, t.s); o.position.set(t.x - HX, sink, t.y - HY); o.rotation.set(0, t.turn, 0); o.scale.set(s, s, s); o.updateMatrix(); f.mesh.setMatrixAt(t.i, o.matrix); }
      if (moved) f.mesh.instanceMatrix.needsUpdate = true;
    };
    const d = min(dt, 1 / 30); dt = d; springs(tufts, F.tuft, -0.02); springs(blooms, F.flower, 0); greenAll = 0;
  }

  function drawPlants(w, dt) {
    for (const k of ['berry', 'melon', 'arm', 'fruit', 'slap', 'paddle', 'fountain']) F[k].start();
    const straw = rgb('#c9a45a'), seen = new Set();
    for (const p of w.plants) {
      let v = vis.get(p.id); if (!v) vis.set(p.id, (v = { s: app.hurrying || w.posed ? 0.9 : 0.05, v: 0, aim: p.aim, bend: 0, bv: 0, dry: 0 })); seen.add(p.id);
      const z = sizeOf(p), to = (z ? [0, 0.78, 1.14, 1.56][z] : 0.62) + (p.water / 100) * 0.16 + (p.turbo ? 0.1 + sin(clock * 40) * 0.05 : 0), d = min(dt, 1 / 30);
      if (app.hurrying) v.s = to; v.v += ((to - v.s) * 190 - v.v * 11) * d; v.s = clamp(v.s + v.v * d, 0.05, 2.4); v.bv += (-v.bend * 260 - v.bv * 14) * d; v.bend += v.bv * d; v.dry += ((z ? 0 : 1) - v.dry) * ease(5, dt); v.aim = turnTo(v.aim, p.aim); v.now = (v.now ?? v.aim) + (v.aim - (v.now ?? v.aim)) * ease(14, dt);
      const x = p.x - HX, y = p.y - HY, s = v.s, fat = s * (1 - v.v * 0.012), high = s * (1 + v.v * 0.02) * (1 - v.dry * 0.38), a = -v.now, c = v.dry * 0.85, lean = v.dry * 0.35, since = w.t - p.fired;
      if (p.kind === 'berry') F.berry.add(x, 0, y, a, fat * 0.95, high * 0.95, fat * 0.95, ...straw, c, 0, v.bend * 0.5 + lean);
      if (p.kind === 'fountain') { F.fountain.add(x, 0, y, p.id, fat * 0.92, high * 0.92, fat * 0.92, ...straw, c * 0.8, 0, v.bend * 0.1 + lean * 0.2); if (z && w.phase !== 'calm' && !app.hurrying && rnd() < dt * 60) { const t = clock * 5 + p.id, r = PLANTS.fountain.reach[z - 1]; for (const o of [0, PI]) fly('water', p.x + cos(t + o) * 0.2, 1.35 * s, p.y + sin(t + o) * 0.2, { n: 1, speed: 0.3, vx: cos(t + o) * r * 1.35, vy: sin(t + o) * r * 1.35, up: 4.4, size: 0.085, life: 0.95 }); } }
      if (p.kind === 'melon') {
        F.melon.add(x, 0, y, p.id, fat, high * (1 - v.dry * 0.4), fat, ...straw, c); const back = since < 0.75 ? 0 : min(1, (since - 0.75) / 0.8), tilt = since < 0.18 ? mixN(0.7, -1.15, since / 0.18) : mixN(-1.15, 0.25, min(1, (since - 0.18) / 0.6)), rz = z ? tilt : 1.15;
        F.arm.add(x, 0.3 * high, y, a, s, s, s, ...straw, c, 0, rz); if (z && back > 0) { const L = 0.95 * s; F.fruit.add(x - sin(rz) * L * cos(v.now), 0.3 * high + cos(rz) * L, y - sin(rz) * L * sin(v.now), a + 1, s * 0.92 * back); }
      }
      if (p.kind === 'slap') { F.slap.add(x, 0, y, p.id, fat, high, fat, ...straw, c); const q = since < 0.34 ? -1.9 + (since / 0.34) ** 0.6 * 3.6 : since < 0.9 ? mixN(1.7, -1.9, (since - 0.34) / 0.56) : -1.9 + sin(clock * 2 + p.id) * 0.1, cock = z ? q : -1.9; F.paddle.add(x, 0.52 * high, y, a - cock * 0.95, s * 1.15, s, s * 1.15, ...straw, c, 0, z ? 0.05 : -0.75); }
    }
    for (const id of vis.keys()) if (!seen.has(id)) vis.delete(id);
    // the fruit in the air
    F.shot.start(); for (const s of w.shots) { const k = clamp((s.t + app.clock.left) / s.T, 0, 1), r = [1, 1, 1.25, 1.6][s.size], x = mixN(s.x0, s.x1, k) - HX, y = mixN(s.y0, s.y1, k) - HY; if (s.kind === 'berry') F.shot.add(x, mixN(0.75 * r, 0.5, k) + sin(k * PI) * 0.25, y, 0, r); else F.fruit.add(x, mixN(1.3, 0.2, k) + sin(k * PI) * 2.6, y, k * 5, [1, 0.72, 1, 1.35][s.size], undefined, undefined, 0, 0, 0, 0, k * 9); }
    for (const k of ['berry', 'melon', 'arm', 'fruit', 'slap', 'paddle', 'fountain', 'shot']) F[k].done();
  }

  function drawHot(w, alpha, dt) {
    for (const k of ['coal', 'spark', 'clinker', 'moth', 'leech', 'furnace', 'door', 'wing']) F[k].start(); const seen = new Set();
    for (const h of w.hot) {
      seen.add(h.id); let v = hots.get(h.id); if (!v) hots.set(h.id, (v = { face: h.face, roll: 0, walk: h.id * 1.7, door: 0, up: 0 })); const [bx, by] = blend.at(h.id, alpha) ?? [h.x, h.y], x = bx - HX, y = by - HY, heat = clamp(h.hp / h.full, 0, 1), flash = max(0, 1 - (w.t - h.hit) / 0.09) * 0.45, sp = HOT[h.type].speed * (h.slow ? 0.6 : 1), born = min(1, (w.t - h.born) / 0.4 + 0.1);
      v.face = turnTo(h.face, v.face); v.face += (h.face - v.face) * ease(9, dt); const H = 0.35 + heat * 0.65;
      if (h.tumble > 0) { v.roll += dt * 16; v.up += (0.35 + min(0.6, h.tumble) - v.up) * ease(12, dt); } else { v.roll *= exp(-dt * 16); v.up *= exp(-dt * 14); v.walk += dt * sp * (h.type === 'spark' ? 5 : 6) * (h.stun || h.open ? 0 : 1); }
      const step = sin(v.walk), hop = abs(step) * (h.type === 'spark' ? 0.2 : 0.08) * (h.r + 0.4), sad = h.slow ? 0.1 : 0;
      if (h.type === 'moth') { const up = 1.45 + sin(w.t * 5 + h.id) * 0.14; F.moth.add(x, up, y, -v.face, 1.25, 1.25, 1.25, H, flash, h.id * 0.37); const f = sin(w.t * 26 + h.id) * 0.75; for (const s of [1, -1]) F.wing.add(x, up + 0.05, y, -v.face - s * PI / 2, 1.25, 1.25, 1.1, H, flash, h.id * 0.37, 0, 0, f * 0.8 + 0.2); }
      else if (h.type === 'furnace') {
        v.door += ((h.open ? 1 : 0) - v.door) * ease(8, dt); const breathe = h.open ? 1 + sin(clock * 22) * 0.02 : 1; F.furnace.add(x, hop * 0.6, y, -v.face, 1.12 * breathe, 1.12 / breathe, 1.12 * breathe, H, flash, 0.3, 0, step * 0.05, 0);
        const c = cos(-v.face), s = sin(-v.face), ox = 1.22, oz = -0.62 * 1.12; F.door.add(x + ox * c + oz * s, hop * 0.6 + 1.46, y - ox * s + oz * c, -v.face - v.door * 1.9, 1.12, 1.12, 1.12, 1, flash, 0.1);
        if (!app.hurrying && rnd() < dt * (h.open ? 30 : 9)) fly(h.open ? 'ember' : 'soot', bx - 0.4 * cos(v.face), 3.9, by - 0.4 * sin(v.face), { n: 1, speed: 0.7, up: 3.2, fall: -1, size: h.open ? 0.12 : 0.28, life: 1.1, puff: !h.open, grow: 0.5 });
      } else F[h.type].add(x, hop + v.up, y, -v.face, born, born * (1 - sad) * (h.type === 'leech' ? 1 + sin(v.walk * 1.3) * 0.12 : 1), born, H, flash, h.id * 0.37, 0, step * 0.16, -v.roll + (h.type === 'leech' && w.t - h.sip < 0.1 ? 0.25 + sin(clock * 20) * 0.1 : 0));
      if (h.slow && !app.hurrying && rnd() < dt * 5) fly('steam', bx, h.r + 0.6, by, { n: 1, speed: 0.4, up: 1.4, fall: -1.5, size: 0.2, life: 0.55, puff: true, grow: 0.6 });
    }
    for (const id of hots.keys()) if (!seen.has(id)) { hots.delete(id); blend.forget(id); }
    for (const k of ['coal', 'spark', 'clinker', 'moth', 'leech', 'furnace', 'door', 'wing']) F[k].done();
  }

  function drawHerd(w, alpha, dt) {
    herd.forEach((v, i) => {
      const me = w.who[i], there = !!me; v.root.visible = there; v.jet.mesh.visible = false; v.tank.visible = v.spot.visible = v.reach.visible = false; if (!there) return;
      const [x, y] = w.posed ? [me.x, me.y] : blend.at(`who${i}`, alpha) ?? [me.x, me.y], sp = hypot(me.vx, me.vy), shower = w.posed ? 1 : w.rain ? 0.8 : 0;
      v.spray += ((me.spray ? 1 : 0) - v.spray) * ease(me.spray ? 26 : 12, dt); v.slide += ((me.slide ? 1 : 0) - v.slide) * ease(18, dt);
      const to = me.spray && !me.slide ? atan2(me.ay, me.ax) : me.face, from = v.face; v.face = turnTo(to, v.face); v.face += (to - v.face) * ease(me.spray ? 24 : 18, dt); if (w.posed || app.hurrying) v.face = to;
      const rate = clamp((v.face - from) / max(dt, 0.004), -9, 9); v.lean += ((w.posed ? 0 : rate * 0.035 * min(1, sp / 4)) - v.lean) * ease(10, dt);
      const want = me.slide ? 0.14 : 0, d = min(dt, 1 / 30); v.sv += ((want - v.squash) * 240 - v.sv * 13) * d; v.squash = clamp(v.squash + v.sv * d, -0.35, 0.45);
      const deep = me.in ? 0.2 : 0; v.sink = (v.sink ?? 0) + (deep - (v.sink ?? 0)) * ease(10, dt);
      v.root.position.set(x - HX, -v.sink, y - HY); v.root.rotation.set(-v.lean * (me.slide ? 1.6 : 1), -v.face, me.hurt ? sin(clock * 50) * 0.12 : 0); v.root.scale.set(1.16 * (1 + v.squash * 0.7), 1.16 * (1 - v.squash), 1.16 * (1 + v.squash * 0.5));
      const off = me.spray ? atan2(sin(atan2(me.ay, me.ax) - v.face), cos(atan2(me.ay, me.ax) - v.face)) : clamp(rate * 0.06, -0.6, 0.6);
      v.pose({ gait: me.ran, speed: me.slide ? 0 : min(1, sp / 5.4), slide: v.slide, spray: v.spray, turn: me.slide ? clamp(-off, -2.3, 2.3) * 1.35 : clamp(-off, -0.8, 0.8), t: clock + i * 2, dt: d, lift: shower, sad: w.over && w.pond <= 0 ? 1 : 0 });
      v.root.updateMatrixWorld(true); v.tipW.copy(v.tip).applyMatrix4(v.head.matrixWorld);
      // the rope of water: from the trunk through every drop still in the air
      const list = []; if (shower) { for (let k = 0; k <= 15; k++) { const q = k / 15, a = v.face + 0.35 + sin(clock * 1.3) * 0.12; list.push([v.tipW.x + cos(a) * q * 1.7, v.tipW.y + q * 3.3 - q * q * 4.3, v.tipW.z + sin(a) * q * 1.7 + q * 0.2]); } if (rnd() < dt * 70) { const e = list[15]; fly('water', e[0] + HX, e[1], e[2] + HY, { n: 2, speed: 1.4, up: 1.2, size: 0.09, life: 0.7, spread: 0.2 }); } }
      else { const mine = w.drops.filter((q) => q.who === i), late = app.clock.left ?? 0; if (me.spray) list.push([v.tipW.x, v.tipW.y, v.tipW.z]); for (let k = mine.length - 1; k >= 0; k--) { const q = mine[k], a = clamp((q.t + late) / q.T, 0, 1); const qx = mixN(q.x0, q.x1, a) - HX, qy = mixN(q.y0, q.y1, a) - HY; if (me.spray && (qx - v.tipW.x) * me.ax + (qy - v.tipW.z) * me.ay < 0.12) continue; list.push([mixN(q.x0, q.x1, a) - HX, 0.95 * (1 - a * a) + sin(a * PI) * 0.35, mixN(q.y0, q.y1, a) - HY]); } }
      if (list.length > 1) { v.jet.mesh.visible = true; const pts = []; for (let k = 0; k < 18; k++) { const q = (k / 17) * (list.length - 1), a = floor(q), b = min(list.length - 1, a + 1), f = q - a, r = 0.075 + (k / 17) * 0.09; pts.push([mixN(list[a][0], list[b][0], f), mixN(list[a][1], list[b][1], f), mixN(list[a][2], list[b][2], f), r * (1 + sin(k * 2.1 - clock * 38) * 0.22) * (k === 17 ? 0.5 : 1)]); } v.jet.set(pts); }
      if (w.posed || w.over || app.screen === 'title') return;
      // rings: her water, and where the seed goes
      const low = me.tank < 25; v.tank.visible = true; v.tank.position.set(x - HX, 0.05, y - HY); v.tank.material.part.value = max(0.001, me.tank / 100); v.tank.material.ink.value.set(low ? (sin(clock * 12) > 0 ? '#ff3a3a' : '#ffffff') : i ? '#7a4ff0' : '#149af0');
      const s = me.spot; v.last = me.spray || me.slide || sp > 3.4 ? 0 : v.last + dt; const planning = w.phase === 'calm' || v.last > 0.35, kind = kindsOf(w)[me.pick] ?? 'berry', enough = w.seeds >= PLANTS[kind].cost;
      v.spot.visible = !!s && !me.slide && (enough || !!s.id); if (s) { const beat = 1 + sin(clock * 7) * 0.05; v.spot.position.set(s.x - HX, 0.06, s.y - HY); v.spot.scale.setScalar((s.id ? 1.35 : 1) * beat); v.spot.material.ink.value.set(s.id ? '#ffffff' : '#fff26a'); v.spot.material.part.value = s.id ? max(0.02, me.dig) : 1; }
      const on = v.spot.visible && !s.id && planning ? 1 : 0; v.reachOn += (on - v.reachOn) * ease(8, dt); v.reach.visible = v.reachOn > 0.02 && !!s; if (s) { v.reach.position.set(s.x - HX, 0.07, s.y - HY); v.reach.scale.setScalar(PLANTS[kind].reach[1]); v.reach.material.fade.value = 0.6 * v.reachOn; v.reach.material.ink.value.set('#fff26a'); }
    });
  }

  function drawBits(dt) {
    F.bit.start(); F.puff.start();
    for (const b of bits) { b.t += dt; b.vh -= b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.h += b.vh * dt; if (b.puff) { b.vx *= exp(-3 * dt); b.vy *= exp(-3 * dt); } if (b.h < 0.03 && b.fall > 0) { b.h = 0.03; b.vh *= -0.25; b.vx *= 0.6; b.vy *= 0.6; b.t += dt * 2; } const k = b.t / b.life; if (k >= 1) { b.gone = true; continue; } const s = b.size * (b.puff ? sin(min(1, k * 1.15 + 0.12) * PI) ** 0.6 * (1 + b.grow * k) : (1 - k * k)); if (s > 0.004) (b.puff ? F.puff : F.bit).add(b.x - HX, b.h, b.y - HY, b.t * 3, s, s, s, ...b.color); }
    for (let i = bits.length - 1; i >= 0; i--) if (bits[i].gone) { bits[i] = bits.at(-1); bits.pop(); } F.bit.done(); F.puff.done();
  }

  function drawWeather(w, dt) {
    const posed = !!w.posed, part = w.rain ? 1 : posed ? 0 : (w.forever ? 0.15 : (w.wave + (w.phase === 'wave' ? 0.4 : 0)) / w.waves), to = w.rain ? 1.25 : part; cloudAt += (to - cloudAt) * (app.hurrying || posed ? 1 : ease(0.7, dt)); U.gloom.value = clamp(w.rain ? min(1, w.rain) - max(0, w.rain - 3.2) * 0.5 : part * 0.16, 0, 1); if (w.rain) U.gloom.value *= 0.62;
    U.lush.value = posed ? (w.won ? 1.2 : 0) : w.rain ? clamp((w.rain - 1.4) * 0.8, 0, 1.2) : 0;
    sun.intensity = look.power * (1 - U.gloom.value * 0.62); hemi.intensity = look.fill * (1 - U.gloom.value * 0.15);
    F.cloud.start(); const white = rgb(look.cloud), dark = rgb('#4b566e'), k = clamp(cloudAt, 0, 1) * 0.75;
    if (posed) for (let i = 0; i < 26; i++) { const g = floor(i / 6), x = [-62, -26, 14, 52, -90][g] + (i % 6 - 2.5) * 6.4 + clock * 0.25, s = 6.5 - abs(i % 6 - 2.5) * 1.5; F.cloud.add(x, 21 + g % 2 * 7 + (i % 2) * 1.6, -120 - g * 6, i, s * 1.3, s, s, ...white); }
    else for (let i = 0; i < 30; i++) { const a = i * 2.399, r = sqrt(i) * 1.5, x = cos(a) * r * 2.3 + sin(clock * 0.1 + i) * 0.3, y = -13.5 - 5.2 * (1 - cloudAt) + sin(a) * r * 0.5 - cloudAt * 0.3, s = (1.5 + (i % 4) * 0.42) * (0.75 + cloudAt * 0.6) * (stage.w < stage.h ? 0.62 : 1); F.cloud.add(x * (0.55 + cloudAt * 0.65), 4.4 + (i % 3) * 0.5, y, i, s * 1.25, s * 0.85, s, mixN(white[0], dark[0], k), mixN(white[1], dark[1], k), mixN(white[2], dark[2], k)); }
    F.cloud.done();
    F.rain.start(); if (w.rain > 0.15) { const n = min(400, w.rain * 420) * (w.rain > 3.6 ? max(0, 1 - (w.rain - 3.6) / 1.4) : 1); for (let i = 0; i < n; i++) { const q = (i * 0.618 + clock * 2.1) % 1, x = ((i * 7.31) % 32) - 16, y = ((i * 3.77) % 24) - 12; F.rain.add(x + q * 0.8, 11 * (1 - q), y, 0, 1, 1, 1, 1, 1, 1, 0.2, 0, 0.08); if (!app.hurrying && q > 0.95 && rnd() < 0.05) fly('water', x + HX, 0.1, y + HY, { n: 2, speed: 1, up: 1.8, size: 0.06, life: 0.3 }); } } F.rain.done();
  }

  await tell('Laying out the plain', 0.7); lay(0);
  const world0 = stand(0, false); putCamera(world0, 0, true); drawField(world0, 0.02);
  await tell('Building the shaders', 0.82);
  for (const f of Object.values(F)) if (!f.n) { f.start(); f.add(0, -50, 0, 0, 0.01); f.done(); }
  await stage.ready(scene, camera);

  let lastSize = '';
  return {
    onScreen, look: () => look, camera,
    hero: () => herd[0].root.position,
    begin(w) { lay(w.level); blend.clear(); vis.clear(); hots.clear(); bits.length = 0; greenAll = 1; cam.ready = false; cloudAt = 0; herd.forEach((v, i) => { if (w.who[i]) v.face = w.who[i].face; v.slide = v.spray = v.squash = v.sv = 0; }); },
    stepped(w, first) { w.who.forEach((m, i) => blend.keep(`who${i}`, [m.x, m.y], first)); for (const h of w.hot) blend.keep(h.id, [h.x, h.y], !hots.has(h.id) && !blend.now?.has(h.id)); },
    on: {
      land(e) { fly('water', e.x, 0.12, e.y, { n: e.hit ? 3 : 2, speed: 2, up: 3, size: 0.075, life: 0.4 }); },
      flop(e, a) { const wet = shown[(floor(e.y / CELL) * GW + floor(e.x / CELL)) * 2] > 0.2; fly(wet ? 'water' : 'dust', e.x, 0.15, e.y, { n: wet ? 12 : 9, speed: 3.4, up: wet ? 3 : 1.4, size: wet ? 0.11 : 0.3, life: 0.5, puff: !wet, fall: wet ? 12 : -0.5, grow: 0.5 }); herd[e.who].sv += 3; rumble(e.who, 0.25, 0.35, 70); },
      bowl(e, a) { fly('ember', e.x, 0.5, e.y, { n: 5, speed: 4, up: 4, size: 0.08, life: 0.45 }); fly('dust', e.x, 0.3, e.y, { n: 4, speed: 2.4, up: 1.6, size: 0.3, life: 0.45, puff: true, fall: 0, grow: 0.6 }); jolt(0.16 + min(0.3, e.n * 0.04)); stop(0.035); rumble(e.who, 0.5, 0.4, 90); note(e, e.n > 1 ? `${e.n}!` : null, '#ffffff', 0.7 + min(1, e.n * 0.12)); },
      clack(e) { fly('ember', e.x, 0.5, e.y, { n: 3, speed: 3, up: 3, size: 0.06, life: 0.35 }); },
      strike(e) { note(e, `${e.n} in one slide!  +1`, '#fff26a', 1.2); fly('gold', e.x, 0.8, e.y, { n: 16, speed: 4, up: 5, size: 0.1, life: 0.8 }); },
      dive(e) { fly('water', land.pond.x, 0.2, land.pond.y, { n: 70, speed: 7.5, up: 7.5, size: 0.17, life: 0.95, spread: 1.6 }); fly('white', land.pond.x, 0.3, land.pond.y, { n: 14, speed: 4, up: 3.4, size: 0.55, life: 0.55, spread: 1.6, puff: true, fall: 4, grow: 0.4 }); jolt(0.5); stop(0.04); rumble(e.who ?? 0, 0.7, 0.7, 160); },
      wade(e) { fly('water', e.x, 0.1, e.y, { n: 12, speed: 2.6, up: 3.4, size: 0.1, life: 0.5, spread: 0.3 }); },
      ouch(e) { fly('steam', e.x, 0.8, e.y, { n: 6, speed: 1.6, up: 1.6, size: 0.3, life: 0.5, puff: true, fall: -1, grow: 0.6 }); jolt(0.25); rumble(e.who, 0.6, 0.6, 120); note(e, 'Hot! Slide into them', '#ffffff', 0.85); },
      bonk(e) { fly('dust', e.x, 0.3, e.y, { n: 6, speed: 2, up: 1.5, size: 0.3, life: 0.4, puff: true, fall: 0, grow: 0.5 }); jolt(0.15); },
      grow(e) { fly('leafy', e.x, 0.7, e.y, { n: 6 + e.size * 5, speed: 2.6 + e.size, up: 4 + e.size, size: 0.1, life: 0.6, spread: 0.3 }); if (e.size === 3) jolt(0.12); },
      wild(e) { if (e.n < 5) note(e, 'Wild!', '#fff26a', 1.1); fly('gold', e.x, 1.2, e.y, { n: 5, speed: 2, up: 4, size: 0.09, life: 0.5, spread: 0.4 }); },
      plant(e) { fly('dust', e.x, 0.1, e.y, { n: 7, speed: 2, up: 1.6, size: 0.24, life: 0.4, puff: true, fall: 0, grow: 0.5 }); fly('leafy', e.x, 0.3, e.y, { n: 6, speed: 1.6, up: 3.4, size: 0.08, life: 0.5 }); },
      dug(e) { fly('dust', e.x, 0.1, e.y, { n: 8, speed: 2, up: 2, size: 0.28, life: 0.45, puff: true, fall: 0, grow: 0.5 }); note(e, `+${e.n} seeds`, '#fff26a', 0.9); },
      nope(e) { note(e, { seeds: 'Not enough seeds', room: 'No room here', dig: 'Hold to dig it up' }[e.why], '#ffffff', 0.8); },
      empty(e) { note(e, 'Empty! Run into the puddle', '#8fe3ff', 0.95); },
      shoot(e) { const v = vis.get(e.id); if (v) v.bv -= { berry: 2.4, melon: 6, slap: 4 }[e.kind] ?? 0; if (e.kind === 'slap') fly('dust', e.x, 0.3, e.y, { n: 4, speed: 4, up: 1, size: 0.2, life: 0.3, puff: true, fall: 0 }); },
      berry(e) { fly('berry', e.x, 0.55, e.y, { n: 3, speed: 2.2, up: 2.4, size: 0.065, life: 0.35 }); },
      splat(e) { fly('juice', e.x, 0.25, e.y, { n: 11, speed: 4.2 * e.r, up: 4.6, size: 0.12, life: 0.55 }); fly('rind', e.x, 0.25, e.y, { n: 5, speed: 3.4 * e.r, up: 4, size: 0.11, life: 0.6 }); jolt(0.05 + e.r * 0.03); },
      quench(e) { fly('steam', e.x, e.r, e.y, { n: 3 + e.r * 5, speed: 1.8 + e.r, up: 2.4, size: 0.14 + e.r * 0.34, life: 0.5, puff: true, fall: -2, grow: 0.8, spread: e.r }); fly('water', e.x, e.r, e.y, { n: 8, speed: 3, up: 4, size: 0.09, life: 0.5 }); if (e.r > 0.7) { jolt(0.35); stop(0.05); } if (e.r > 1.2) { jolt(1); fly('ember', e.x, 1.4, e.y, { n: 60, speed: 8, up: 9, size: 0.17, life: 1.3 }); fly('white', e.x, 1.4, e.y, { n: 26, speed: 6, up: 5, size: 1.1, life: 1.2, puff: true, fall: -1, grow: 1, spread: 1 }); } },
      leak(e) { fly('steam', e.x, 0.3, e.y, { n: 14, speed: 2.4, up: 3.6, size: 0.6, life: 0.9, puff: true, fall: -2, grow: 1, spread: 0.6 }); fly('water', e.x, 0.2, e.y, { n: 18, speed: 3.6, up: 5, size: 0.1, life: 0.6 }); jolt(0.4); note(e, `−${e.n}`, '#ff5a4a', 1.4); rumble(0, 0.8, 0.3, 200); app.show.sting = 1; },
      seed(e) { fly('gold', e.x, 0.7, e.y, { n: 3, speed: 1.4, up: 2.4, size: 0.05, life: 0.3 }); }, open(e) { jolt(0.3); fly('ember', e.x, 1.4, e.y, { n: 22, speed: 6, up: 4, size: 0.13, life: 0.7 }); note({ x: e.x, y: e.y - 2 }, 'Now! Hose it', '#8fe3ff', 1.2); }, call(e) { if (e.n) note(e, `+${e.n} seeds`, '#fff26a', 1); },
    },
    notes: [], sting: 0,
    draw(world, alpha, a, dt) {
      if (hold > 0) { hold -= dt; app.clock.scale = 0.08; } else app.clock.scale = 1;
      clock += dt; shake = max(0, shake - dt * 2.4); this.sting = max(0, this.sting - dt * 1.6);
      const posed = !world || app.screen === 'title' || app.screen === 'places' || app.screen === 'loading', l = app.placeShown ?? 0, w = posed ? stand(app.screen === 'places' ? l : 0, !!app.record?.(app.screen === 'places' ? l : 0)?.won) : world;
      lay(w.level); if (posed && title !== w) greenAll = 1; title = posed ? w : null;
      if (posed) { vis.forEach((v, id) => id < 900 && vis.delete(id)); if (app.screen !== 'loading') w.t += dt; }
      const p = land.pond, r = pondR(w), full = r / p.r; this.pr = (this.pr ?? r) + (r - (this.pr ?? r)) * (app.hurrying || posed ? 1 : ease(5, dt)); pond.position.set(p.x - HX, -0.13 - (1 - full) * 0.2, p.y - HY); pond.scale.setScalar(this.pr);
      F.pad.start(); for (let i = 0; i < 4; i++) { const q = [0.6, 2.2, 3.9, 5.2][i]; F.pad.add(p.x - HX + cos(q) * this.pr * 0.68, pond.position.y + 0.03, p.y - HY + sin(q) * this.pr * 0.68, q + sin(clock * 0.5 + i) * 0.2, [1.1, 0.8, 1, 0.7][i]); } F.pad.done();
      F.seed.start(); for (const b of w.bits) { const up = 0.25 + abs(sin(b.t * 6)) * 0.35 * exp(-b.t * 1.2) + sin(clock * 4 + b.id) * 0.04; F.seed.add(b.x - HX, up, b.y - HY, clock * 2 + b.id, 1.15); } F.seed.done();
      drawField(w, dt); drawPlants(w, dt); drawHot(w, alpha, dt); drawHerd(w, posed ? 1 : alpha, dt); drawWeather(w, dt); drawBits(dt); putCamera(w, dt, posed);
      app.devices.seats.forEach((s) => { s.project = project; });
      for (const q of this.notes) q.t += dt; this.notes = this.notes.filter((q) => q.t < q.life);
      a.sing?.(w, dt, posed);
      const size = `${stage.w}x${stage.h}`; if (size !== lastSize) lastSize = size;
      stage.draw(scene, camera);
    },
  };
  function note(e, words, color, big) { if (!words || app.hurrying) return; const list = app.show?.notes; if (!list) return; if (list.length > 7) list.shift(); const near = list.find((q) => q.words === words && hypot(q.x - e.x, q.y - e.y) < 3); if (near) { near.t = min(near.t, 0.15); return; } list.push({ x: e.x, y: e.y, words, color, big, t: 0, life: 0.7 + String(words).length * 0.045 }); }
}
