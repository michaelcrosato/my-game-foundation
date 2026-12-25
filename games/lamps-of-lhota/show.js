// The show: paper stood up in the dusk, six lamps, and the way they swing. It never changes the rules.
import { Blend, turnTo } from '../../base/index.js';
import { Shake, ease, easeAngle } from '../../shelf/camera.js';
import { makeArt } from './art.js';
import { BEVAN } from './type/bevan.js';
import { COUNT, HEAD, X, Y, Z, WIDE, heightAt, wrap } from './track.js';
import { LINE_AT, LAPS, WHO } from './rules.js';
import { WATER, bed, cutouts, ridge, standings, strips } from './village.js';
import { makeSounds } from './sounds.js';
import { announce, clock as clockOf, nth } from './screens.js';

const PIVOT = 3.75;                                          // how high the arm of the mast is
export async function make(app, stage, tell) {
  const { THREE, TSL, renderer } = stage, { attribute, cameraPosition, clamp, float, frontFacing, max, mix, normalize, positionLocal, positionWorld, select, sin, smoothstep, texture, transformNormalToView, uniform, uv, vec2, vec3, normalWorld } = TSL;
  await tell('Unpacking the type', 0.05);
  try { const face = new app.env.FontFace('Bevan', `url(${BEVAN})`); await face.load(); app.env.document.fonts.add(face); } catch (e) { app.env.console?.warn?.('Bevan did not load', e); }
  app.pane.font = 'Bevan, Rockwell, serif';
  await tell('Snipping out the photographs', 0.15);
  const art = makeArt(app.env.document);
  const picture = (c, { wrap = false, colour = true } = {}) => { const t = new THREE.CanvasTexture(c); if (colour) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const T = { sheet: picture(art.sheet), mud: picture(art.mud, { wrap: true }), road: picture(art.road, { wrap: true }), sky: picture(art.sky, { wrap: true, colour: false }), hills: picture(art.hills, { wrap: true }) };

  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.2, 1400);
  const night = uniform(0), clock = uniform(0), lampAt = uniform(new THREE.Vector3(0, 3, 0)), rock = uniform(new THREE.Vector4(0, 0, 0, 0)), breeze = uniform(new THREE.Vector3(0, 0, 0));
  const low = uniform(new THREE.Color()), high = uniform(new THREE.Color());
  scene.fog = new THREE.Fog('#1f4454', 60, 520);
  const above = new THREE.HemisphereLight('#8fb7c4', '#3a3a38', 1), west = new THREE.DirectionalLight('#e8b48a', 1); west.position.set(-300, 70, 120); scene.add(above, west);

  await tell('Letting the lake down', 0.35);
  const D = { roughness: 1 }, paper = (o) => new THREE.MeshLambertNodeMaterial(o);
  // rough ground still catches a low lamp a long way off: its normal leans a little toward the light
  const catches = (k) => { const to = lampAt.sub(positionWorld); return transformNormalToView(normalize(normalWorld.add(vec3(to.x, 0, to.z).normalize().mul(k)))); };
  const bedMat = paper(); { const a = texture(T.mud, positionWorld.xz.div(9)).rgb, b = texture(T.mud, positionWorld.zx.div(41)).rgb; const wet = smoothstep(WATER + 2.2, WATER + 0.1, positionWorld.y); bedMat.colorNode = a.mul(b.mul(1.5).add(0.45)).mul(mix(float(1.05), float(0.35), wet)); bedMat.normalNode = catches(0.3); }
  const ground = new THREE.Mesh(bed(THREE), bedMat); ground.receiveShadow = true; scene.add(ground);
  const roadMat = paper({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); roadMat.colorNode = texture(T.road, uv()).rgb.mul(attribute('tone', 'float')); roadMat.normalNode = catches(0.42);
  const road = new THREE.Mesh(strips(THREE), roadMat); road.receiveShadow = true; scene.add(road);
  const pool = new THREE.MeshStandardNodeMaterial({ roughness: 0.16, metalness: 0 }); { const away = normalize(cameraPosition.sub(positionWorld)), rim = float(1).sub(max(away.y, 0)).pow(4), wave = sin(positionWorld.x.mul(1.7).add(clock.mul(0.8))).add(sin(positionWorld.z.mul(2.3).sub(clock.mul(0.6)))).mul(0.012); pool.colorNode = vec3(0.012, 0.02, 0.024); pool.emissiveNode = mix(vec3(0.004, 0.008, 0.01), mix(low, high, 0.35), rim).mul(0.8); pool.normalNode = transformNormalToView(normalize(vec3(wave, 1, wave.negate()))); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 320), pool); water.rotation.x = -Math.PI / 2; water.position.set(20, WATER, -90); scene.add(water);

  await tell('Standing the village up', 0.5);
  const cut = paper({ side: THREE.DoubleSide });
  { const s = attribute('sway', 'vec4'), from = s.yz.sub(breeze.xy).length(), hit = s.yz.sub(rock.xy).length(), lean = sin(clock.mul(1.1).add(s.y.mul(0.7)).add(s.z)).mul(0.006).add(breeze.z.mul(0.022).mul(smoothstep(15, 3, from)).mul(sin(clock.mul(21).add(s.y)))).add(rock.z.mul(smoothstep(13, 2, hit)).mul(sin(rock.w.mul(17)))).mul(s.x).mul(s.w); cut.positionNode = positionLocal.add(attribute('normal', 'vec3').mul(lean)); 
    const back = vec3(0.79, 0.7, 0.54).mul(texture(T.mud, uv().mul(vec2(13, 9))).r.mul(0.3).add(0.8)); cut.colorNode = select(frontFacing, texture(T.sheet, uv()).rgb, back); }
  for (const geo of cutouts(THREE, standings(), art.pics)) { const m = new THREE.Mesh(geo, cut); m.castShadow = m.receiveShadow = true; scene.add(m); }
  for (const [R, a, b, s] of [[400, 22, 62, 1], [490, 44, 104, 2], [600, 74, 150, 3]]) {
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }), bare = smoothstep(27.4, 27, positionWorld.y), q = uv(), fir = texture(T.hills, vec2(q.x.fract().mul(0.48).add(0.01), q.y.fract())).r, band = texture(T.hills, vec2(q.x.mul(0.6).fract().mul(0.48).add(0.51), q.y.mul(1.6).fract())).r, edge = smoothstep(0.7 + s * 0.35, 0.5 + s * 0.3, attribute('down', 'float'));
    const lit = mix(fir.mul(0.62), band.mul(0.95).add(0.1), bare).mul(mix(0.85, 1.12, s / 3)); m.colorNode = mix(mix(low, high, 0.45).mul(lit), low.add(0.05).mul(1.25), edge).add(low.mul(0.05 * s)); scene.add(new THREE.Mesh(ridge(THREE, R, a, b, s), m));
  }
  const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }); { const way = normalize(positionLocal), up = clamp(way.y.mul(1.5), 0, 1), round = way.x.atan(way.z).div(6.2832).add(0.5), s = texture(T.sky, vec2(round.mul(2), float(1).sub(up))), glow = smoothstep(0.95, 0, way.sub(normalize(vec3(-0.93, -0.02, 0.36))).mul(vec3(1, 2.6, 1)).length()); skyMat.colorNode = mix(low, high, up.pow(0.7)).mul(s.r.mul(0.95).add(0.48)).add(vec3(0.85, 0.36, 0.14).mul(glow).mul(float(1).sub(night).pow(2)).mul(1.1)).add(vec3(1, 0.93, 0.78).mul(s.g).mul(night.pow(1.5)).mul(1.6).mul(smoothstep(0.1, 0.4, up))); }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 20), skyMat); sky.renderOrder = -1; scene.add(sky);
  scene.add(startLine());

  await tell('Hanging the lamps', 0.68);
  const plain = paper({ side: THREE.DoubleSide }); plain.colorNode = select(frontFacing, texture(T.sheet, uv()).rgb, vec3(0.79, 0.7, 0.54)); plain.emissiveNode = plain.colorNode.mul(0.13);     // thin card: a little of the light behind it comes through
  const wood = paper({ color: '#4a4036' }), iron = paper({ color: '#2b2a2c' }), shade = paper({ color: '#efe5cf', side: THREE.DoubleSide }), tin = paper({ color: '#26302f' });
  const tail = new THREE.CylinderGeometry(0.075, 0.075, 0.06, 8).rotateX(Math.PI / 2), tailMat = new THREE.MeshBasicNodeMaterial({ color: '#ff5a2c' });
  const cars = WHO.map((_, k) => makeCar(k));
  const mine = cars[0];
  const small = Math.min(stage.w, stage.h) < 520; mine.light.castShadow = app.settings.shadows !== false; mine.light.shadow.mapSize.setScalar(small ? 512 : 1024); mine.light.shadow.camera.near = 0.35; mine.light.shadow.camera.far = 70; mine.light.shadow.bias = -0.004; mine.light.shadow.normalBias = 0.06; mine.light.shadow.radius = 2;

  function quad(name, { w, h, flip = false } = {}) {             // one print as a flat shape, standing on y = 0, facing -z (ahead)
    const g = cutouts(THREE, [{ name, x: 0, y: 0, z: 0, turn: 0, size: 1, flip, at: -1 }], art.pics)[0]; const p = art.pics[name]; g.scale((w ?? p.w) / p.w, (h ?? p.h) / p.h, 1); g.computeVertexNormals(); return g;
  }
  function makeCar(k) {
    const all = new THREE.Group(), body = new THREE.Group(); all.add(body);
    const add = (geo, mat, x, y, z, ry = 0, to = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; to.add(m); return m; };
    // two photographs of the side, folded card between them
    const P = art.pics[`side${k}`], long = P.w, tall = P.h, W = 1.5; for (const s of [-1, 1]) add(quad(s < 0 ? `port${k}` : `side${k}`), plain, s * W / 2, 0.06, 0, -s * Math.PI / 2);
    { const pos = [], uvs = [], idx = [], pts = P.line; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = pos.length / 3, z = (q) => (q[0] - 0.5) * long, y = (q) => (1 - q[1]) * tall + 0.06; pos.push(-W / 2, y(a), z(a), W / 2, y(a), z(a), -W / 2, y(b), z(b), W / 2, y(b), z(b)); for (const q of [0, 1, 0, 1]) uvs.push(P.u + (0.27 + q * 0.08) * P.du, 1 - (P.v + (0.5 + (q ? 0.04 : 0)) * P.dv)); idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); const card = paper({ side: THREE.DoubleSide }); card.colorNode = texture(T.sheet, uv()).rgb.mul(0.92); card.emissiveNode = card.colorNode.mul(0.1); add(flat, card, 0, 0, 0); }
    add(quad(`back${k}`, { w: 1.62, h: 0.98 }), plain, 0, 0.2, long / 2 + 0.03, Math.PI); add(quad('nose', { w: 1.42, h: 0.66 }), plain, 0, 0.2, -long / 2 - 0.02);
    add(quad('seenBack'), plain, 0, 0.98, 0.42, Math.PI); add(quad('seenFront'), plain, 0, 0.98, 0.39);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(tail, tailMat); m.position.set(s * 0.6, 0.62, long / 2 + 0.07); body.add(m); }
    // wheels: two discs of card and a strip between
    const tyre = new THREE.CylinderGeometry(0.37, 0.37, 0.2, 14).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.22, 7).rotateZ(Math.PI / 2), wheels = [];
    for (const [x, z] of [[-0.8, -0.98], [0.8, -0.98], [-0.8, 1.05], [0.8, 1.05]]) { const turn = new THREE.Group(); turn.position.set(x, 0.37, z); all.add(turn); const roll = new THREE.Group(); turn.add(roll); add(tyre, iron, 0, 0, 0, 0, roll); add(hub, shade, 0, 0, 0, 0, roll); wheels.push({ turn, roll, front: z < 0 }); }
    // the mast behind the driver, its arm, and what hangs from it
    const mast = add(new THREE.CylinderGeometry(0.045, 0.07, 3.3, 6), wood, 0, 2.25, 0.95); mast.rotation.x = -0.06; const arm = add(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 6).rotateX(Math.PI / 2), wood, 0, PIVOT + 0.04, 0.42); void arm; const stay = add(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 5), wood, 0, PIVOT - 0.33, 0.62); stay.rotation.x = -0.85;
    const hang = new THREE.Group(); hang.position.set(0, PIVOT, 0); body.add(hang); const L = 1.6;
    add(new THREE.CylinderGeometry(0.018, 0.018, L - 0.3, 4), iron, 0, -(L - 0.3) / 2, 0, 0, hang); for (let i = 0; i < (k ? 2 : 6); i++) add(new THREE.TorusGeometry(0.05, 0.014, 4, 6), iron, 0, -0.1 - i * 0.2, 0, i * 1.57, hang);
    const lit = paper({ side: THREE.DoubleSide, color: '#efe5cf', emissive: '#ffa53c', emissiveIntensity: 0.6 }), cone = add(new THREE.CylinderGeometry(0.16, 0.58, 0.36, 9, 1, true), lit, 0, -L + 0.1, 0, 0, hang), lid = add(new THREE.CylinderGeometry(0.1, 0.13, 0.16, 7), tin, 0, -L + 0.32, 0, 0, hang); void lid; void cone;
    const glow = new THREE.MeshBasicNodeMaterial({ color: '#ffd08a', fog: false }), bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 2), glow); bulb.position.set(0, -L - 0.12, 0); hang.add(bulb);
    const light = new THREE.PointLight('#ffb24a', 60, k ? 34 : 95, k ? 1.7 : 1.45); light.position.set(0, -L - 0.18, 0); hang.add(light);
    // only what makes a shadow anyone would miss casts one: six faces of a lamp's shadow are drawn every frame
    let n = 0; all.traverse((m) => { if (!m.isMesh) return; const small = m.geometry.type === 'TorusGeometry' || m.geometry === hub || m.geometry === tail; m.castShadow = m.castShadow && !small && (k === 0 || n++ < 4); });
    all.rotation.order = 'YXZ'; scene.add(all);
    return { all, body, wheels, hang, light, bulb, glow, lit, roll: 0, tilt: 0, pitch: 0, heat: 0 };
  }
  /** The start: two poles, a string, and the village's name in letters cut one by one. */
  function startLine() {
    const g = new THREE.Group(), i = LINE_AT, w = WIDE[i] / 2 + 1.5, c = app.env.document.createElement('canvas'); c.width = 1024; c.height = 256; const t = c.getContext('2d'); t.textAlign = 'center'; t.textBaseline = 'middle';
    t.fillStyle = '#26262a'; t.fillRect(0, 0, 1024, 256); [...'LHOTA 1956'].forEach((l, k) => { if (l === ' ') return; t.save(); t.translate(58 + k * 101, 128 + (k % 3 - 1) * 9); t.rotate((k * 37 % 11 - 5) * 0.02); t.fillStyle = k % 2 ? '#efe5cf' : '#d9d2c4'; t.fillRect(-46, -82, 94, 160); t.fillStyle = k % 4 === 1 ? '#c8432f' : '#1d1c1e'; t.font = '128px Bevan, serif'; t.fillText(l, 1, 4, 86); t.restore(); });
    const sign = paper({ side: THREE.DoubleSide }); sign.colorNode = select(frontFacing, texture(picture(c), uv()).rgb, vec3(0.79, 0.7, 0.54)); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, w * 0.375), sign); m.position.y = 5.9; m.castShadow = true; g.add(m);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7.6, 6), paper({ color: '#5b5046' })); p.position.set(s * w, 3.6, 0); p.castShadow = true; g.add(p); }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, w * 2, 4).rotateZ(Math.PI / 2), paper({ color: '#efe5cf' })); rope.position.y = 7.1; g.add(rope);
    const chalk = new THREE.Mesh(new THREE.PlaneGeometry(WIDE[i], 0.7).rotateX(-Math.PI / 2), paper({ color: '#ffffff', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); chalk.position.y = 0.05; chalk.receiveShadow = true; g.add(chalk);
    g.position.set(X[i], Y[i], Z[i]); g.rotation.y = -HEAD[i]; return g;
  }

  // scraps of paper thrown up by the wheels, and pencil lines where tyres slid
  const SCRAPS = 220, scrapMat = paper({ side: THREE.DoubleSide }), scraps = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.11), scrapMat, SCRAPS), bits = Array.from({ length: SCRAPS }, () => ({ t: 9, x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, a: 0, s: 1 })); scraps.frustumCulled = false; let nextBit = 0;
  const greys = ['#efe5cf', '#b9b5ad', '#6d6a68', '#efe5cf', '#9a958c']; for (let i = 0; i < SCRAPS; i++) scraps.setColorAt(i, new THREE.Color(greys[i % 5])); scene.add(scraps);
  const MARKS = 340, marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: '#17161a', transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), MARKS); marks.frustumCulled = false; let nextMark = 0; scene.add(marks);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1), zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, zero);
  const chance = () => Math.random();                         // looks only: nothing here reaches the rules
  const toss = (x, y, z, vx, vy, vz, s = 1) => { const b = bits[nextBit = (nextBit + 1) % SCRAPS]; Object.assign(b, { t: 0, x, y, z, vx: vx + (chance() - 0.5) * 3, vy: vy + chance() * 2, vz: vz + (chance() - 0.5) * 3, a: chance() * 6, s: s * (0.6 + chance()) }); };

  const blend = new Blend(), shake = new Shake(), sounds = makeSounds(app), view = { h: 0, x: 0, y: 0, z: 0, roll: 0, back: 8, fov: 55, cut: true, looked: 0 };
  const rockAt = { x: 0, z: 0, t: 9, k: 0 }; let laps = 1, time = 0;
  const seen = (e) => { const c = mine.all.position, d = Math.hypot(e.x - c.x, e.z - c.z); return Math.max(0, 1 - d / 60); };
  const rumble = (...a) => { if (!app.demo) app.devices.seats[0].rumble(...a); };
  const show = {
    begin(world) { view.cut = true; for (const b of bits) b.t = 9; for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, zero); marks.instanceMatrix.needsUpdate = true; blend.clear(); laps = 1; rockAt.t = 9; for (const c of cars) c.heat = 0; app.caption = null; },
    stepped(world, first) { world.cars.forEach((c, k) => { const was = blend.now.get(k), h = was && !first ? turnTo(was[3], c.h) : c.h; blend.keep(k, [c.x, c.y, c.z, h, c.lamp.a, c.steer, c.run + (c.part ?? 0)], first); }); },
    on: {
      wall(e) { if (e.car === 0) { shake.hit(0.3 + e.power * 0.5); rumble(0.4 + e.power * 0.6, 0.3, 160); } Object.assign(rockAt, { x: e.x, z: e.z, t: 0, k: 0.05 + e.power * 0.12 }); for (let i = 0; i < 9; i++) toss(e.x, mine.all.position.y + 0.6, e.z, 0, 3, 0, 1.4); },
      bump(e) { if (e.car === 0) { shake.hit(0.25 + e.power * 0.4); rumble(0.3 + e.power * 0.5, 0.3, 120); } },
      clang(e) { if (e.car === 0 || e.other === 0) { shake.hit(0.4); rumble(0.7, 0.6, 140); } },
      catch(e) { if (e.car === 0) rumble(0.15, 0.55, 60); },
      throw(e) { if (e.car === 0) { rumble(0.2 + e.power * 0.5, 0.2 + e.power * 0.3, 160 + e.power * 220); view.kick = e.power; } const c = cars[e.car].all, h = -c.rotation.y; for (let i = 0; i < 6 + e.power * 14; i++) toss(c.position.x - Math.sin(h) * 1.6, c.position.y + 0.3, c.position.z + Math.cos(h) * 1.6, -Math.sin(h) * 5, 3, Math.cos(h) * 5, 1.2); },
      land(e) { if (e.car === 0) { shake.hit(0.2 + e.power * 0.35); rumble(0.5 * e.power + 0.2, 0.1, 130); } },
      slip(e) { if (e.car === 0) rumble(0.1, 0.5, 90); },
      bell(e) { if (e.last) rumble(0.5, 0.5, 200); },
      lap(e) { announce(app, e.last ? 'Last lap. Mind the dark' : `Lap ${e.lap}   ${clockOf(e.took)}`, e.last, 2.2); },
      finish(e) { if (e.car === 0) { announce(app, `${nth(e.place)} home`, e.place === 1, 9); rumble(0.6, 0.6, 400); } },
    },
    shadows(on) { mine.light.castShadow = on; },
    hero: () => mine.all.position,
    /** Tools hold time still, so let the camera arrive first. */
    settle() { if (app.match) { view.cut = true; } },
    draw(world, alpha, app, dt) {
      time += dt; clock.value = time;
      const lap = world ? Math.min(LAPS, Math.max(1, world.cars[0].lap)) : 1, me = world?.cars[0], through = me ? Math.max(0, Math.min(1, me.run / (COUNT * LAPS))) : 0.22; laps = lap;
      // the light goes, steadily, for the whole race
      const n = night.value = Math.min(1, through * 1.25); low.value.set('#4f8791').lerp(new THREE.Color('#0d1c25'), n); high.value.set('#1d4152').lerp(new THREE.Color('#050a10'), n); scene.fog.color.copy(low.value).lerp(high.value, 0.55); scene.fog.near = 70 - n * 30; scene.fog.far = 540 - n * 170;
      above.intensity = 1.75 - n * 1.3; west.intensity = 1.05 * (1 - n) ** 1.6;
      rockAt.t += dt; rock.value.set(rockAt.x, rockAt.z, rockAt.k * Math.exp(-rockAt.t * 3.4), rockAt.t);
      cars.forEach((v, k) => {
        const c = world?.cars[k], at = world ? blend.at(k, alpha) ?? [c.x, c.y, c.z, c.h, c.lamp.a, c.steer, 0] : parked(k);
        const [x, y, z, h, a, steer, run] = at, sp = c?.speed ?? 0; v.all.visible = true; v.all.position.set(x, y, z); v.all.rotation.y = -h;
        const j = wrap(c ? c.i : LINE_AT - 5), slope = Math.atan2(heightAt(wrap(j + 1), 0) - heightAt(wrap(j - 1), 0), 7.9 / 2); v.pitch = ease(v.pitch, (c?.air ?? 0) > 0.07 ? 0.05 : slope, 0.05, dt); v.all.rotation.x = v.pitch;
        const pull = c ? Math.max(-1, Math.min(1, c.spin * sp / 26)) : 0; v.tilt = ease(v.tilt, pull * 0.13 + Math.sin(a) * -0.05, 0.06, dt); v.body.rotation.z = v.tilt; v.body.rotation.x = ease(v.body.rotation.x, c ? (c.brake * 0.05 - c.gas * 0.018 - c.push * 0.07) * -1 : 0, 0.08, dt); v.body.position.y = c ? Math.sin(time * 31 + k * 2) * 0.012 * (1 + c.rough * 3) : 0;
        v.roll = -(run * 2 / 0.37); for (const w of v.wheels) { w.roll.rotation.x = v.roll % 6.2832; if (w.front) w.turn.rotation.y = -steer * 0.42; }
        v.hang.rotation.z = a - v.tilt * 0.4; v.hang.rotation.x = c ? (c.gas - c.brake) * 0.09 : 0;
        const want = c ? Math.max(c.lamp.wound, c.push * 1.15) : 0; v.heat = ease(v.heat, want, want > v.heat ? 0.05 : 0.2, dt); const flick = 1 + Math.sin(time * 47 + k * 9) * 0.02 + Math.sin(time * 13 + k) * 0.015;
        v.light.intensity = (k ? 26 : 62) * (1 + v.heat * (app.settings.flashes === false ? 0.1 : k ? 0.7 : 0.5)) * flick; v.light.color.set('#ffa640').lerp(new THREE.Color('#fff0cf'), v.heat * 0.85); v.glow.color.set('#ffc270').lerp(new THREE.Color('#ffffff'), v.heat).multiplyScalar(1.5 + v.heat * 2); v.bulb.scale.setScalar(1 + v.heat * 0.45); v.lit.emissiveIntensity = (0.75 + v.heat * 1.6) * flick; v.lit.emissive.copy(v.light.color);
        if (c && dt > 0) {
          if (sp > 9 && c.air === 0 && chance() < dt * (sp * 0.32 + c.rough * 60 + Math.abs(c.side) * 6) && (k === 0 || seen(c) > 0.3)) { const s = chance() < 0.5 ? -0.8 : 0.8; toss(x + Math.cos(h) * s - Math.sin(h) * 1.2, y + 0.12, z + Math.sin(h) * s + Math.cos(h) * 1.2, c.vx * 0.35, 1.6, c.vz * 0.35, 0.8); }
          if (Math.abs(c.side) > 2.6 && c.air === 0 && c.rough < 0.3 && (v.marked = (v.marked ?? 0) + sp * dt) > 0.85) { v.marked = 0; const way = Math.atan2(c.vx, -c.vz); for (const s of [-0.72, 0.72]) { E.set(0, -way, 0); Q.setFromEuler(E); V.set(x + Math.cos(h) * s - Math.sin(h) * 1, y + 0.06, z + Math.sin(h) * s + Math.cos(h) * 1); O.set(1, 1, 1); marks.setMatrixAt(nextMark = (nextMark + 1) % MARKS, M.compose(V, Q, O)); } marks.instanceMatrix.needsUpdate = true; }
        }
      });
      // what the hands feel: a soft knock as the lamp comes up to where it can be caught, a hum that grows while it winds, the mud
      if (me && !app.demo && app.screen === 'play' && dt > 0 && me.done === null) { const up = Math.abs(me.lamp.a) > 0.5; if (up && !view.up && !me.lamp.held) rumble(0, 0.32, 45); view.up = up; view.hum = (view.hum ?? 0) - dt; if (view.hum <= 0) { view.hum = 0.09; if (me.lamp.held && me.lamp.wound > 0.05) rumble(me.lamp.wound * 0.12, 0.08 + me.lamp.wound * 0.3, 110); else if (me.rough > 0.4 && me.speed > 5) rumble(0.22, 0.12, 110); } }
      mine.all.updateMatrixWorld(true); mine.light.getWorldPosition(lampAt.value); breeze.value.set(mine.all.position.x, mine.all.position.z, Math.min(1, (me?.speed ?? 0) / 34));
      bits.forEach((b, i) => { if (b.t > 2.2) { scraps.setMatrixAt(i, zero); return; } b.t += dt; b.vy -= 7 * dt; b.vx *= 1 - 1.6 * dt; b.vz *= 1 - 1.6 * dt; b.vy = Math.max(b.vy, -1.6); b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; E.set(b.a + b.t * 7, b.a * 2 + b.t * 5, 0); Q.setFromEuler(E); V.set(b.x, b.y, b.z); O.setScalar(b.s * Math.min(1, (2.2 - b.t) * 3)); scraps.setMatrixAt(i, M.compose(V, Q, O)); }); scraps.instanceMatrix.needsUpdate = true;
      if (world) follow(world, alpha, dt); else idle(dt);
      sky.position.copy(camera.position); sounds.frame(world, app, dt);
      stage.draw(scene, camera);
    },
  };
  /** Before anyone has started: the six of them lined up at dusk, lamps moving in the wind. */
  function parked(k) { const slot = k === 0 ? 5 : k - 1, i = wrap(LINE_AT - 5 - slot * 4), off = slot % 2 ? 2.6 : -2.6; return [X[i] + Math.cos(HEAD[i]) * off, heightAt(i, 0), Z[i] + Math.sin(HEAD[i]) * off, HEAD[i], Math.sin(time * 1.5 + k * 1.3) * 0.34 + Math.sin(time * 0.6) * 0.12, 0, 0]; }
  function idle() {
    const i = wrap(LINE_AT - 31), h = HEAD[i], tall = stage.h > stage.w, sway = Math.sin(time * 0.17) * 0.8, x = X[i] - Math.cos(h) * (tall ? -1.2 : 3.6 + sway * 0.4) - Math.sin(h) * (tall ? 6 : 3), z = Z[i] - Math.sin(h) * (tall ? -1.2 : 3.6 + sway * 0.4) + Math.cos(h) * (tall ? 6 : 3); camera.fov = tall ? 62 : 46; camera.position.set(x, Y[i] + 2.1 + sway * 0.12, z);
    const a = wrap(LINE_AT - 6), side = tall ? 0.5 : -5.5; camera.up.set(0, 1, 0); camera.lookAt(X[a] + Math.cos(h) * side, Y[a] + (tall ? 0.6 : 3), Z[a] + Math.sin(h) * side); camera.updateProjectionMatrix(); view.cut = true;
  }
  function follow(world, alpha, dt) {
    const c = world.cars[0], [x, y, z, h, a] = blend.at(0, alpha), v = c.speed, tall = stage.h > stage.w, way = v > 4 ? turnTo(h, Math.atan2(c.vx, -c.vz)) : h, aim = Math.abs(way - h) < 1.2 ? h + (way - h) * 0.45 : h;
    if (view.cut) { view.h = aim; view.y = y; view.roll = 0; view.back = 8; view.cut = false; view.fov = 55; view.x = 0; }
    view.h = easeAngle(view.h, aim, 0.085, dt); view.y = ease(view.y, y, 0.07, dt); view.kick = ease(view.kick ?? 0, 0, 0.16, dt); view.roll = ease(view.roll, Math.sin(a) * -0.03 - c.spin * v / 26 * 0.028, 0.1, dt); view.back = ease(view.back, 7.6 + v * 0.03 + c.push * 1.6, 0.13, dt); view.fov = ease(view.fov, 52 + v * 0.34 + c.push * 9, 0.1, dt);
    if (c.done !== null) view.x = ease(view.x, 1, 1.2, dt);
    const back = view.back + view.x * 1.5 + (tall ? 1.6 : 0), turn = view.h + view.x * 1.9, up = 3.9 + (tall ? 0.9 : 0) - view.x * 1.7, s = Math.sin(turn), q = Math.cos(turn), k = shake.at(dt, app.settings.shake);
    const cx = x - s * back, cz = z + q * back; camera.position.set(cx + k.x * 0.25, view.y + up + k.y * 0.25, cz);
    camera.up.set(0, 1, 0); camera.lookAt(x + s * (7 - view.x * 6), view.y + 1.35 - (tall ? 0.6 : 0), z - q * (7 - view.x * 6)); camera.rotateZ(view.roll * (0.35 + 0.65 * app.settings.shake) + k.turn); camera.fov = tall ? view.fov + 14 : view.fov; camera.updateProjectionMatrix();
  }
  await tell('Lighting them', 0.85);
  show.draw(null, 1, app, 0); await stage.ready(scene, camera);
  return show;
}
