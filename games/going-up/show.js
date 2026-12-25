// The show: the well, the plate, the goods and you. It answers what the rules say happened and never changes them.
import { face } from './type/league-gothic-400.js';
import { GOODS, DEPTS, R } from './goods.js';
import { lookOf, CHIPS } from './look.js';
import { shapes } from './shapes.js';
import { sounds } from './sounds.js';
import { progress, reached } from './progress.js';

const PI2 = Math.PI * 2, LEVEL = 6, LOW = -54, HIGH = 14, WELL = 15.2, BULBS = 56;
const lerp = (a, b, k) => a + (b - a) * k, half = (h, dt) => 1 - 2 ** (-dt / h), hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export async function make(app, stage, tell) {
  await tell('Winding up the lift', 0.1);
  await app.pane.useFace(face, 'Impact, sans-serif');
  const { THREE, TSL } = stage, T = TSL, { renderer } = stage;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1.6, 1, 130), C = (h) => new THREE.Color(h);
  const audio = sounds(app);

  // ---- light: a glass roof straight above ----
  const sky = new THREE.Scene(); {
    const g = new THREE.SphereGeometry(20, 24, 16), p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20, k = y > 0.75 ? 2.6 : y > 0 ? 0.55 + y * 0.5 : 0.3 + y * 0.2; c[i * 3] = k * 1.05; c[i * 3 + 1] = k; c[i * 3 + 2] = k * 0.95; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); sky.add(new THREE.Mesh(g, new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5, 0.3), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5, 4.6, 4) })); m.position.set(Math.sin(i) * 14, 6, Math.cos(i) * 14); m.lookAt(0, 0, 0); sky.add(m); }
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(sky, 0.03).texture; scene.environmentIntensity = 0.36;
  const sun = new THREE.DirectionalLight('#fff', 2.35), air = new THREE.HemisphereLight('#fff', '#888', 0.7); sun.position.set(-7, 30, -9); scene.add(sun, sun.target, air);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 4, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.5;

  // ---- colours that change from floor to floor ----
  const u = { a: T.uniform(C('#fff')), b: T.uniform(C('#ddd')), trim: T.uniform(C('#c98f35')), deep: T.uniform(C('#123')), rays: T.uniform(12), twist: T.uniform(0), check: T.uniform(0), spin: T.uniform(0), pulse: T.uniform(0), star: T.uniform(C('#2f7a62')) };
  scene.fogNode = T.fog(u.deep, T.smoothstep(T.float(0), T.float(-36), T.positionWorld.y).mul(0.985));
  scene.background = C('#123');
  const rim = (k = 0.22) => T.pow(T.float(1).sub(T.normalView.dot(T.positionViewDirection).clamp(0, 1)), 3).mul(k);
  const enamel = (o = {}) => { const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, ...o }); m.emissiveNode = T.vertexColor().rgb.mul(rim(0.9)); return m; };

  // ---- the plate ----
  await tell('Polishing the floor', 0.25);
  const plate = new THREE.Group(); scene.add(plate);
  {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.36 }), p = T.positionLocal.xz, r = p.length(), ang = T.atan(p.y, p.x).add(u.spin), wave = T.sin(ang.add(r.mul(u.twist)).mul(u.rays)), soft = (v, w = 0.02) => T.smoothstep(T.float(0), T.fwidth(v).mul(1.2).add(w * 0.02), v);
    const ch = T.select(u.check.greaterThan(0.01), T.sin(r.mul(u.check).mul(Math.PI)), T.float(1)), two = soft(wave.mul(ch));
    const rays = T.select(u.rays.greaterThan(0.5), two, soft(T.sin(r.mul(u.check).mul(Math.PI)).add(0.2)));
    const field = T.mix(u.a, T.mix(u.a, u.b, 0.62), rays), band = (at, w) => T.float(1).sub(soft(r.sub(at).abs().sub(w)));
    const inn = soft(T.float(2.5).sub(r)), out = soft(r.sub(8.75)), starR = T.float(1.75).add(T.cos(ang.mul(8)).mul(0.5)), star = soft(starR.sub(r));
    let col = T.mix(field, u.a, inn); col = T.mix(col, u.star, star.mul(0.85)); col = T.mix(col, T.mix(u.star, u.a, 0.1), out); col = T.mix(col, u.trim, band(2.5, 0.09)); col = T.mix(col, u.trim, band(8.75, 0.09)); col = T.mix(col, u.trim, band(9.75, 0.07));
    m.colorNode = col.mul(u.pulse.mul(0.35).add(1)); const top = new THREE.Mesh(new THREE.CircleGeometry(R + 0.1, 96), m); top.geometry.rotateX(-Math.PI / 2); top.receiveShadow = true; plate.add(top);
  }
  const { make: shape, hero: bits, mk, soft } = shapes(THREE);
  {
    const m = mk(); m.turned([[R + 0.1, -0.02], [R + 0.22, 0.1], [R + 0.52, 0.08], [R + 0.62, -0.15], [R + 0.5, -0.7], [R - 0.5, -1.5], [R - 3, -2.1], [0, -2.4]], '#c98f35', 0, 72); const body = new THREE.Mesh(m.done(), enamel({ roughness: 0.3, side: THREE.DoubleSide })); body.receiveShadow = true; plate.add(body);
    const c = mk(); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a) * (R + 0.85), z = Math.sin(a) * (R + 0.85); c.cyl(0.11, 0.11, 46, '#59616c', x, 23, z, 0, 0, 0, 10).cyl(0.42, 0.5, 0.7, '#d9a441', x, 0.0, z).ball(0.36, '#f0c766', x, 0.6, z); } const cab = new THREE.Mesh(c.done(), enamel({ roughness: 0.35 })); cab.castShadow = false; plate.add(cab);
  }

  // ---- crowds of one shape ----
  class Flock {
    constructor(g, m, most, { shadow = true, colours = true, fade = false } = {}) { this.mesh = new THREE.InstancedMesh(g, m, most); this.most = most; this.n = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = shadow; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (colours) { this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); } if (fade) { this.fade = new THREE.InstancedBufferAttribute(new Float32Array(most).fill(1), 1); this.fade.setUsage(THREE.DynamicDrawUsage); g.setAttribute('fade', this.fade); } scene.add(this.mesh); }
    clear() { this.n = 0; }
    push(m, c = null, fade = 1) { if (this.n >= this.most) return; this.mesh.setMatrixAt(this.n, m); if (c) this.mesh.instanceColor.setXYZ(this.n, c.r, c.g, c.b); if (this.fade) this.fade.setX(this.n, fade); this.n++; }
    done() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (!this.n) return; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; if (this.fade) this.fade.needsUpdate = true; }
  }
  await tell('Unpacking the goods', 0.4);
  const paint = enamel(), goods = {}; let made = 0;
  for (const k of Object.keys(GOODS)) { goods[k] = new Flock(shape[k](), paint, GOODS[k].does === 'big' ? 3 : 190); if (++made % 8 === 0) await tell('Unpacking the goods', 0.4 + made / 80); }

  // ---- the well ----
  await tell('Opening the floors', 0.62);
  const well = {}; {
    const N = Math.ceil((HIGH - LOW) / LEVEL) + 2, lathe = (pts, n = 72) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n); return g; };
    const flat = (o = {}) => new THREE.MeshStandardNodeMaterial({ roughness: 0.55, side: THREE.DoubleSide, ...o });
    well.slab = new Flock(lathe([[WELL, -0.55], [WELL - 0.25, -0.4], [WELL - 0.25, -0.05], [WELL, 0], [21, 0]]), flat({ roughness: 0.4 }), N, { shadow: false });
    well.wall = new Flock(lathe([[20.6, 0], [20.6, LEVEL]]), flat(), N, { shadow: false });
    const t = mk(); for (let i = 0; i < 20; i++) { const a = i / 20 * PI2; t.cyl(0.3, 0.36, LEVEL - 0.7, '#ffffff', Math.cos(a) * 19.6, LEVEL / 2 - 0.3, Math.sin(a) * 19.6, 0, 0, 0, 10).box(1.1, 0.4, 1.1, '#d79a35', Math.cos(a) * 19.6, LEVEL - 0.75, Math.sin(a) * 19.6, 0, -a, 0, 0.06); } well.post = new Flock(t.done(), enamel(), N, { shadow: false });
    const b = mk(); for (let i = 0; i < 64; i++) { const a = i / 64 * PI2; b.cyl(0.05, 0.08, 1.05, '#c98f35', Math.cos(a) * WELL, 0.5, Math.sin(a) * WELL, 0, 0, 0, 6); } b.ring(WELL, 0.13, '#e8b654', 0, 1.08, 0, Math.PI / 2, 0, 0, 96).ring(WELL - 0.05, 0.07, '#c98f35', 0, 0.12, 0, Math.PI / 2, 0, 0, 96); well.rail = new Flock(b.done(), enamel({ roughness: 0.25 }), N, { shadow: false });
    const w = mk(); for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * PI2; w.box(0.2, 3.1, 3.6, '#ffffff', Math.cos(a) * 20.45, 2.1, Math.sin(a) * 20.45, 0, -a, 0, 0.08).cyl(1.8, 1.8, 0.2, '#ffffff', Math.cos(a) * 20.45, 3.6, Math.sin(a) * 20.45, Math.PI / 2, 0, -a + Math.PI / 2, 24); } const wm = new THREE.MeshBasicNodeMaterial({ vertexColors: true }); well.shop = new Flock(w.done(), wm, N, { shadow: false });
    const d = mk(); d.ring(12.4, 0.35, '#fff6e2', 0, 0, 0, Math.PI / 2, 0, 0, 72).ring(16.5, 0.22, '#d79a35', 0, -1.6, 0, Math.PI / 2, 0, 0, 72).ring(20.6, 0.4, '#fff6e2', 0, -4, 0, Math.PI / 2, 0, 0, 72); for (let i = 0; i < 24; i++) { const a = i / 24 * PI2; d.box(8.9, 0.3, 0.26, '#fff6e2', Math.cos(a) * 16.5, -1.9, Math.sin(a) * 16.5, 0, -a, -0.45, 0.06); } well.roof = new Flock(d.done(), enamel({ roughness: 0.3 }), 2, { shadow: false });      // the iron of the glass roof, with a hole where the lift goes through
    const puffM = enamel({ roughness: 0.9 }); well.cloud = new Flock((() => { const c = mk(); c.ball(2.2, '#ffffff', 0, 0, 0, 1.3, 0.7, 1).ball(1.6, '#ffffff', 2.2, -0.2, 0.3, 1.1, 0.7, 1).ball(1.5, '#ffffff', -2.1, -0.3, 0.2, 1.2, 0.7, 1).ball(1.3, '#ffffff', 0.7, 0.9, -0.3); return c.done(); })(), puffM, 70, { shadow: false });
  }
  const levels = new Map();                                 // each storey keeps the department it was first seen as

  // ---- you ----
  const heroes = [0, 1, 2].map((i) => {
    const g = new THREE.Group(), m = enamel({ roughness: 0.38 }), part = (geo) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; return x; };
    const K = [['#e8452c', '#ff6a4a', '#c93419'], ['#1f8d8a', '#4fc3b8', '#14635f'], ['#3f62c4', '#7f9df0', '#2b448c']][i];
    const legs = new THREE.Group(), l = part(bits.leg()), r = part(bits.leg()); l.position.x = 0.2; r.position.x = -0.2; legs.add(l, r);
    const top = new THREE.Group(), coat = part(bits.coat(K[0])), head = part(bits.head(K[0], K[1])), arms = part(bits.arms(K[0])), tails = [part(bits.tail(K[2])), part(bits.tail(K[2]))]; tails[0].position.set(0.22, 0.62, -0.42); tails[1].position.set(-0.22, 0.62, -0.42); top.add(coat, head, arms, ...tails);
    g.add(legs, top); g.scale.setScalar(i ? 1.0 : 1.5); scene.add(g); return { g, legs, l, r, top, head, arms, tails, lean: [0, 0], flap: 0, walk: 0, kick: 0, was: [0, 0] };
  });

  // ---- small things ----
  const ballM = new THREE.MeshStandardNodeMaterial({ color: '#ffffff', roughness: 0.3 }); ballM.colorNode = T.vec3(1); ballM.emissiveNode = T.vec3(0.34, 0.015, 0.0).add(T.vec3(1, 0.45, 0.2).mul(rim(0.5)));
  const balls = new Flock(new THREE.SphereGeometry(1, 16, 12), ballM, 420), RED = C('#f2351a'), DEEPRED = C('#a8180e');
  const inkM = new THREE.MeshBasicNodeMaterial(); inkM.colorNode = T.mix(T.vec3(0.012, 0.01, 0.03), T.vec3(1.0, 1.0, 1.0), T.smoothstep(0.42, 0.6, T.float(1).sub(T.normalView.dot(T.positionViewDirection)))); const shots = new Flock(new THREE.SphereGeometry(1, 18, 12), inkM, 320, { colours: false });
  const chipM = new THREE.MeshStandardNodeMaterial({ roughness: 0.6 }), chips = new Flock(soft(1, 1, 1, 0.16), chipM, 700, { shadow: false });
  const puffM = new THREE.MeshStandardNodeMaterial({ roughness: 1 }); puffM.emissiveNode = T.vec3(0.14); const puffs = new Flock(new THREE.SphereGeometry(1, 10, 8), puffM, 260, { shadow: false });
  const fadeM = () => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.opacityNode = T.attribute('fade', 'float'); return m; };
  const flatG = (g) => { g.rotateX(-Math.PI / 2); return g; };
  const waves = new Flock(flatG(new THREE.RingGeometry(0.86, 1, 56)), fadeM(), 90, { shadow: false, fade: true }), spots = new Flock(flatG(new THREE.CircleGeometry(1, 40)), fadeM(), 90, { shadow: false, fade: true });
  const bulbs = new Flock(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshBasicNodeMaterial(), BULBS, { shadow: false });
  const streaks = new Flock(new THREE.BoxGeometry(0.05, 1, 0.05), fadeM(), 90, { shadow: false, fade: true });
  const boltG = mk().box(0.34, 4.2, 0.2, '#ffffff', 0, 1.9, 0, 0, 0, 0.16, 0.03).box(0.4, 4.2, 0.2, '#ffffff', 0.35, 5.3, 0, 0, 0, -0.32, 0.03).box(0.5, 7, 0.2, '#ffffff', 0.1, 10, 0, 0, 0, 0.12, 0.03).done(), bolts = new Flock(boltG, new THREE.MeshBasicNodeMaterial({ color: '#fffbe0' }), 12, { shadow: false });
  const yoG = mk().cyl(0.44, 0.38, 0.17, '#f0a22e', 0, 0.12, 0).cyl(0.38, 0.44, 0.17, '#1f8d8a', 0, -0.12, 0).ball(0.12, '#fff6e2', 0, 0.22, 0).done(), yoyos = new Flock(yoG, paint, 12), strings = new Flock(new THREE.BoxGeometry(0.05, 0.05, 1), new THREE.MeshBasicNodeMaterial({ color: '#fff6e2' }), 12, { shadow: false, colours: false });
  const boxG = mk().box(1.5, 1.2, 1.5, '#fff6e2', 0, 0.62, 0, 0, 0, 0, 0.1).box(1.62, 0.32, 1.62, '#1f8d8a', 0, 1.3, 0, 0, 0, 0, 0.08).box(0.3, 1.24, 1.54, '#1f8d8a', 0, 0.62, 0, 0, 0, 0, 0.04).box(1.54, 1.24, 0.3, '#1f8d8a', 0, 0.62, 0, 0, 0, 0, 0.04).ring(0.3, 0.1, '#f0a22e', 0.28, 1.62, 0, 0.5, 0.6, 0, 16).ring(0.3, 0.1, '#f0a22e', -0.28, 1.62, 0, 0.5, -0.6, 0, 16).ball(0.16, '#f0a22e', 0, 1.56, 0).done(), boxes = new Flock(boxG, paint, 4);
  const brolly = new THREE.Mesh((() => { const m = mk(); for (let i = 0; i < 8; i++) m.add(new THREE.SphereGeometry(1.15, 5, 5, i / 8 * PI2, PI2 / 8, 0, 1.15), i % 2 ? '#fff6e2' : '#1f8d8a', 0, 0, 0, 0, 0, 0, 1, 0.62, 1); return m.cyl(0.03, 0.03, 1.5, '#5b3720', 0, -0.1, 0).ball(0.08, '#d79a35', 0, 0.76, 0).done(); })(), enamel({ side: THREE.DoubleSide })); brolly.castShadow = true; scene.add(brolly);

  // ---- what flies about ----
  const fx = { chips: [], puffs: [], waves: [], bolts: [], floats: [] }, tmp = { m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), s: new THREE.Vector3(), a: new THREE.Vector3(), c: new THREE.Color(), up: new THREE.Vector3(0, 1, 0), v: new THREE.Vector3() };
  const rnd = (a = 1, b = -a) => b + Math.random() * (a - b);
  const chip = (x, y, z, vx, vy, vz, color, size, long = 0.9, g = 22) => { if (app.hurrying) return; if (fx.chips.length > 690) fx.chips.shift(); fx.chips.push({ x, y, z, vx, vy, vz, c: C(color), size, t: 0, long, g, a: Math.random() * 6, w: rnd(14) }); };
  const puff = (x, y, z, vx, vy, vz, size, color = '#ffffff', long = 0.45) => { if (app.hurrying) return; if (fx.puffs.length > 250) fx.puffs.shift(); fx.puffs.push({ x, y, z, vx, vy, vz, size, c: C(color), t: 0, long }); };
  const wave = (x, y, z, from, to, color, long = 0.4, alpha = 0.9) => { if (!app.hurrying) fx.waves.push({ x, y, z, from, to, c: C(color), t: 0, long, alpha }); };
  const say = (words, x, y, z, size = 1, color = null) => { if (app.hurrying) return; fx.floats.push({ words, x, y, z, size, color, t: 0 }); if (fx.floats.length > 14) fx.floats.shift(); };
  const cam = { x: 0, z: 0, shake: 0, drop: 0, dropV: 0, kick: 0, roll: 0, t: 0, near: 1 }, look = {}, now = {};
  const shake = (s) => { cam.shake = Math.min(1, Math.max(cam.shake, s)); }, hold = (s, k) => { if (app.hurrying || app.byHand && app.quiet) return; stop.t = s; stop.k = k; }, stop = { t: 0, k: 1 };
  const old = new Map(); let mode = 'title', heavyT = 0, muzzle = 0;
  const spray = (x, y, z, n, colors, speed, size, up = 5, g = 22, long = 0.9) => { for (let i = 0; i < n; i++) { const a = Math.random() * PI2, v = speed * (0.4 + Math.random() * 0.8); chip(x, y, z, Math.cos(a) * v, up * (0.4 + Math.random()), Math.sin(a) * v, colors[i % colors.length], size * (0.6 + Math.random() * 0.8), long, g); } };
  const PARTY = ['#ff5a36', '#ffc52e', '#2aa7a5', '#fff6e2', '#5b86ff', '#7ed07a'];

  const on = {
    fire(e) { heroes[0].kick = e.bowl ? 1.8 : 1; muzzle = 0.05; const x = e.x + Math.cos(e.a) * 1.7, z = e.y + Math.sin(e.a) * 1.7; puff(x, 1.35, z, Math.cos(e.a) * 5, 1, Math.sin(e.a) * 5, 0.26, '#fff2d0', 0.16); },
    hit(e) { const c = CHIPS[e.mat] ?? CHIPS.wood; for (let i = 0; i < 2; i++) chip(e.x - e.ux * 0.4, 1.1, e.y - e.uy * 0.4, -e.ux * 4 + rnd(4), rnd(7, 2), -e.uy * 4 + rnd(4), c[i % c.length], 0.17, 0.5); wave(e.x - e.ux * 0.5, 1.2, e.y - e.uy * 0.5, 0.15, 0.75, '#ffffff', 0.14, 1); },
    ko(e) { const c = CHIPS[e.mat] ?? CHIPS.wood; for (let i = 0; i < 7; i++) chip(e.x, 1, e.y, e.ux * 8 + rnd(6), rnd(9, 3), e.uy * 8 + rnd(6), c[i % c.length], 0.24, 0.8); wave(e.x, 0.9, e.y, 0.5, 2.1, '#fff6e2', 0.24); for (let i = 0; i < 3; i++) puff(e.x, 0.6, e.y, rnd(3), 2, rnd(3), 0.4, '#fff6e2'); },
    knock(e) { wave(e.x, 1, e.y, 0.4, 1.5, '#ffffff', 0.18); shake(0.08); },
    off(e) { shake(e.big ? 1 : 0.1 + e.w * 0.035); cam.kick += e.big ? 2.4 : e.w * 0.05; if (e.big) { hold(0.5, 0.25); for (let i = 0; i < 40; i++) puff(e.x, 0, e.y, rnd(9), rnd(9, 1), rnd(9), rnd(1.3, 0.5), '#fff6e2', 0.9); } else for (let i = 0; i < 3; i++) puff(e.x, 0.1, e.y, rnd(2), 1.5, rnd(2), 0.35, '#fff6e2', 0.35); },
    chainUp(e) { fx.chain = { n: e.n, t: 0 }; },
    chain(e) { fx.chainEnd = { n: e.n, t: 0 }; },
    land(e) { const n = e.w > 5 ? 14 : 3; for (let i = 0; i < n; i++) { const a = i / n * PI2; puff(e.x + Math.cos(a) * 0.5, 0.15, e.y + Math.sin(a) * 0.5, Math.cos(a) * (3 + e.w * 0.2), 0.8, Math.sin(a) * (3 + e.w * 0.2), 0.22 + e.w * 0.016, '#fffaf0', 0.35); } },
    thud(e) { shake(0.75); cam.dropV -= 5; wave(e.x, 0.12, e.y, 1.5, 7, '#ffffff', 0.5, 0.8); },
    pop(e) { wave(e.x, 1, e.y, 0.3, e.r, '#ff6a3a', 0.2, 0.85); for (let i = 0; i < 3; i++) puff(e.x, 1, e.y, rnd(5), rnd(3), rnd(5), 0.28, i ? '#ffb27a' : '#fff6e2', 0.25); },
    hop(e) { wave(e.x, 0.9, e.y, 0.2, 0.8, '#ffc52e', 0.16); },
    swat(e) { wave(e.x, 0.9, e.y, 0.2, 0.9, '#15161f', 0.2, 0.8); },
    bowl(e) { shake(0.2); wave(e.x, 1, e.y, 0.5, 2.2, '#ffffff', 0.2); },
    boom(e) { shake(0.5); wave(e.x, 0.6, e.y, 0.6, e.r + 0.4, '#ff8a2a', 0.35); wave(e.x, 0.5, e.y, 0.3, e.r - 0.4, '#fff6e2', 0.28); for (let i = 0; i < 12; i++) { const a = i / 12 * PI2; puff(e.x, 0.8, e.y, Math.cos(a) * 8, rnd(5, 1), Math.sin(a) * 8, rnd(0.8, 0.4), ['#fff1b8', '#ffb23e', '#ff6a2c'][i % 3], 0.4); } spray(e.x, 1, e.y, 12, PARTY, 9, 0.22); },
    bang(e) { const c = PARTY[(Math.random() * 6) | 0]; wave(e.x, 0.5, e.y, 0.5, 3.4, c, 0.45); for (let i = 0; i < 22; i++) { const a = i / 22 * PI2, v = i % 2 ? 10 : 6.5; chip(e.x, 1, e.y, Math.cos(a) * v, rnd(3, 0), Math.sin(a) * v, i % 2 ? c : '#fff6e2', 0.26, 0.75, 5); } },
    bolt(e) { fx.bolts.push({ x: e.x, z: e.y, t: 0 }); wave(e.x, 0.15, e.y, 0.4, e.r * 1.9, '#fff7c4', 0.3); shake(0.25); for (let i = 0; i < 5; i++) puff(e.x, 0.2, e.y, rnd(5), 2, rnd(5), 0.4, '#fffbe0', 0.3); },
    dash(e) { for (let i = 0; i < 6; i++) puff(e.x - e.dx * i * 0.2 + rnd(0.3), 0.3, e.y - e.dy * i * 0.2 + rnd(0.3), -e.dx * 3, 1, -e.dy * 3, 0.36, '#fffaf0', 0.35); },
    ram(e) { shake(0.35); wave(e.x, 1, e.y, 0.4, 2.4, '#ffffff', 0.22); },
    hurt(e) { shake(0.9); hold(0.16, 0.12); fx.hurt = 1; wave(e.x, 0.8, e.y, 0.6, 4.2, '#ff4422', 0.4); spray(e.x, 1.4, e.y, 14, ['#ff4422', '#ffcf5a', '#fff6e2'], 8, 0.22); app.devices.seats[0].rumble?.(0.8, 0.5, 220); },
    brolly(e) { shake(0.4); wave(e.x, 0.8, e.y, 0.6, 4.2, '#2aa7a5', 0.4); say('The umbrella took it', e.x, 3, e.y, 0.9); },
    lurch() { cam.dropV = -17; shake(0.8); hold(0.26, 0.3); wave(0, 0.2, 0, 1, 12, '#ffffff', 0.6, 0.9); fx.lurch = 1; app.devices.seats[0].rumble?.(1, 0.6, 300); for (let i = 0; i < 30; i++) { const a = i / 30 * PI2; puff(Math.cos(a) * 9.8, 0, Math.sin(a) * 9.8, Math.cos(a) * 3, 6, Math.sin(a) * 3, 0.45, '#fffaf0', 0.5); } },
    bigIn(e) { fx.big = { words: e.words, t: 0, again: e.again }; }, bigDown(e) { hold(0.42, 0.15); shake(0.9); cam.kick += 1; spray(e.x, 2.5, e.y, 40, PARTY, 12, 0.32, 9, 20, 1.3); wave(e.x, 1, e.y, 1, 9, '#ffffff', 0.5); },
    express() { cam.kick += 2; for (let i = 0; i < 60; i++) chip(rnd(10), 8, rnd(9), rnd(4), rnd(2), rnd(4), PARTY[i % 6], 0.26, 2, 7); }, heal() { fx.heal = 1; },
    arrive(e) { fx.arrive = { d: e.d, t: 0, beyond: e.beyond }; reached(app, e.d); }, roof() { fx.roof = 0.001; shake(1); for (let i = 0; i < 120; i++) chip(rnd(12), rnd(12, 4), rnd(10), rnd(8), rnd(6), rnd(8), i % 3 ? '#dff4ff' : PARTY[i % 6], 0.32, 2.4, 9); },
    gift(e) { wave(e.x, 0.3, e.y, 0.5, 3.6, '#ffc52e', 0.45); spray(e.x, 1, e.y, 30, PARTY, 7, 0.24, 9); fx.gift = { g: e.g, n: e.n, t: 0 }; },
    thump() { u.pulse.value = 1; cam.dropV -= 1.4; }, notyet() { fx.notyet = 1; }, heavy() { heavyT = 1; }, dead(e) { shake(1); spray(e.x, 1, e.y, 40, ['#ff4422', '#ffcf5a', '#fff6e2'], 11, 0.3, 10); hold(0.7, 0.2); },
    jump(e) { for (let i = 0; i < 3; i++) puff(e.x + rnd(0.4), 0.1, e.y + rnd(0.4), rnd(2), 1, rnd(2), 0.25, '#fffaf0', 0.3); },
  };

  const place = (flock, x, y, z, yaw, o = {}) => {        // o: lean (forward), side, tumble with its way, squash, size, centre, colour
    const { size = 1, sq = 1, c = 0.7, col = null } = o; tmp.q.setFromAxisAngle(tmp.up, yaw); if (o.tilt) { tmp.q2.setFromAxisAngle(tmp.a.set(1, 0, 0), -o.tilt); tmp.q.premultiply(tmp.q2); } if (o.lean) { tmp.q2.setFromAxisAngle(tmp.a.set(1, 0, 0), o.lean); tmp.q.multiply(tmp.q2); } if (o.side) { tmp.q2.setFromAxisAngle(tmp.a.set(0, 0, 1), o.side); tmp.q.multiply(tmp.q2); }
    let lift = 0; if (o.tumble) { const l = Math.hypot(o.tx, o.tz) || 1; tmp.q2.setFromAxisAngle(tmp.a.set(o.tz / l, 0, -o.tx / l), o.tumble); tmp.q.premultiply(tmp.q2); lift = 1; }
    const wide = size / Math.sqrt(sq); tmp.s.set(wide, size * sq, wide); tmp.v.set(0, c * tmp.s.y, 0); tmp.p.set(x, y, z); if (lift) { tmp.p.y += c * tmp.s.y; tmp.v.applyQuaternion(tmp.q); tmp.p.sub(tmp.v); }
    flock.push(tmp.m.compose(tmp.p, tmp.q, tmp.s), col ?? WHITE);
  }, WHITE = C('#ffffff'), FLASH = new THREE.Color(2.6, 2.6, 2.6), HOT = new THREE.Color(1.9, 1.2, 0.8);

  function drawGood(e, alpha) {
    const def = GOODS[e.k], o = old.get(e.id), x = o ? lerp(o.px, e.x, alpha) : e.x, z = o ? lerp(o.py, e.y, alpha) : e.y, h = o ? lerp(o.ph, e.h, alpha) : e.h, big = def.does === 'big', f = goods[e.k], yaw = Math.PI / 2 - e.face, size = big ? 1.04 : 1.14;
    let lean = 0, side = 0, sq = 1, y = h, tumble = 0, tx = e.vx, tz = e.vy, col = e.hitT < 0.07 ? FLASH : null, jx = 0;
    const wob = Math.exp(-e.hitT * 8) * Math.cos(e.hitT * 38); sq *= 1 - wob * (big ? 0.07 : 0.24); if (e.hitT < 0.3) lean -= wob * 0.12;
    if (e.st === 'up') {
      const go = e.t * (big ? 5 : 7 + def.speed) + e.id; if (h < 0.05 && !(e.stun > 0) && def.speed) { side = Math.sin(go) * (big ? 0.05 : 0.13); y += Math.abs(Math.sin(go)) * (big ? 0.07 : 0.13); }
      if (e.ai === 'wind' || e.ai === 'ready' || e.ai === 'aim' || e.ai === 'lit') { jx = Math.sin(e.t * 70) * 0.07; sq *= 0.84; lean -= 0.18; if (e.ai === 'lit' && Math.sin(e.t * 34) > 0) col = HOT; }
      if ((e.ai === 'go' && def.does === 'charge') || e.ai === 'charge') { lean = e.k === 'rocket' ? 1.25 : 0.42; sq *= 1.08; }
      if (h > 0.05 && def.does !== 'fly') sq *= 1 + Math.min(0.28, Math.abs(e.vh) * 0.018); if (e.airy) { side += Math.sin(e.t * 5 + e.id) * 0.5; lean += Math.cos(e.t * 4 + e.id) * 0.4; }
      if (def.does === 'hop' && h <= 0) sq *= 1 - Math.max(0, 0.25 - Math.abs(e.aiT - 0.15)) * 0.9; if (e.k === 'cloud' || e.k === 'Storm') y += Math.sin(e.t * 2.4 + e.id) * 0.2; if (e.stun > 0.3 && h <= 0) side = Math.sin(e.t * 20) * 0.1;
    } else if (e.st === 'loose') tumble = Math.abs(e.roll) + 0.2; else if (e.st === 'fall') { tumble = Math.abs(e.roll) + e.t * (big ? 2.2 : Math.abs(e.spin) * 0.9 + 3); }
    else if (e.st === 'down') { tumble = Math.min(1, e.t * 3) * 0.5; if (!e.vx && !e.vy) { tx = e.x; tz = e.y; } jx = Math.sin(e.t * 9) * 0.05; }
    else if (e.st === 'perch') sq = 0.9 + Math.sin(e.t * 18) * 0.12; else if (e.st === 'leap') sq = 1.16;
    place(f, x + jx, y, z, yaw, { tilt: e.st === 'up' ? (big ? 0.42 : 0.26) : 0, lean, side, sq, size, tumble, tx, tz, c: big ? 1.7 : def.r, col });
    if (def.moons && e.st === 'up') for (let i = 0; i < def.moons; i++) { const a = e.t * 2.1 + (i / def.moons) * PI2; place(shotsLike, x + Math.cos(a) * 2.1, y + 1, z + Math.sin(a) * 2.1, 0, { size: 0.36 }); }
  }
  const shotsLike = { push: (m) => shots.push(m) };

  function drawHero(H, x, z, face, vx, vz, dt, safe, dash, h0 = 0) {
    const sp = Math.hypot(vx, vz), S = H.g.scale.x; H.walk += sp * dt * 1.9; H.kick *= 2 ** (-dt / 0.045);
    const ax = (vx - H.was[0]) / Math.max(dt, 0.004), az = (vz - H.was[1]) / Math.max(dt, 0.004); H.was = [vx, vz]; const k = half(0.05, dt); H.lean[0] = lerp(H.lean[0], vx * 0.022 + Math.max(-60, Math.min(60, ax)) * 0.0016, k); H.lean[1] = lerp(H.lean[1], vz * 0.022 + Math.max(-60, Math.min(60, az)) * 0.0016, k);
    H.g.position.set(x, h0, z); H.g.rotation.set(H.lean[1] * 1.0, 0, -H.lean[0] * 1.0); const yaw = Math.PI / 2 - face, go = sp > 0.5 ? Math.atan2(vx, vz) : yaw; H.legs.rotation.y = go; H.l.position.z = Math.sin(H.walk) * 0.24 * Math.min(1, sp / 4); H.r.position.z = -H.l.position.z; H.l.position.y = Math.max(0, Math.cos(H.walk)) * 0.12 * Math.min(1, sp / 4); H.r.position.y = Math.max(0, -Math.cos(H.walk)) * 0.12 * Math.min(1, sp / 4);
    H.top.rotation.y = yaw; H.top.position.y = Math.abs(Math.sin(H.walk)) * 0.07 * Math.min(1, sp / 4); const sq = dash > 0 ? 0.82 : 1 - H.kick * 0.03; H.g.scale.set(S, S * 1, S); H.top.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); H.arms.position.z = -H.kick * 0.2; H.arms.rotation.x = -H.kick * 0.07; H.head.rotation.x = H.kick * 0.03;
    const back = Math.max(0, vx * Math.cos(face) + vz * Math.sin(face)) * 0.06; H.flap = lerp(H.flap, 0.35 + sp * 0.07 + back + Math.sin(H.walk * 1.4) * 0.12, half(0.08, dt)); H.tails.forEach((t, i) => { t.rotation.x = 1.15 - Math.min(1.3, H.flap); t.rotation.y = (i ? 0.16 : -0.16) + Math.sin(H.walk + i) * 0.1; });
    H.g.visible = !(safe > 0.05 && dash <= 0 && Math.sin(safe * 42) > 0.25);
  }

  const lookNow = (d, dt, cut = false) => {
    const L = lookOf(d), k = cut ? 1 : half(0.35, dt); if (cut || look.d === undefined) look.k = 1; look.d = d;
    for (const [n, key] of [['a', 'a'], ['b', 'b'], ['deep', 'deep'], ['star', 'wall']]) u[n].value.lerp(tmp.c.set(d >= 7 && key === 'wall' ? '#e8a23a' : L[key]), k);
    sun.color.lerp(tmp.c.set(L.sun), k); air.color.lerp(tmp.c.set(L.air), k); air.groundColor.lerp(tmp.c.set(L.a), k); scene.background.copy(u.deep.value); if (u.rays.value !== L.rays) { u.rays.value = L.rays; u.twist.value = L.twist; u.check.value = L.check; }
  };

  function theWell(w, t) {
    for (const k in well) well[k].clear(); const rise = w?.rise ?? t * 1.4, coming = w ? (w.ph === 'express' ? w.d + 1 : w.d) : 0, from = Math.ceil((rise + LOW) / LEVEL), to = Math.floor((rise + HIGH) / LEVEL);
    for (const L of levels.keys()) if (L < from - 2 || L > to + 2) levels.delete(L);
    for (let L = from; L <= to; L++) {
      if (!levels.has(L)) levels.set(L, coming); const d = levels.get(L), K = lookOf(d), y = L * LEVEL - rise; tmp.m.makeRotationY(L * 0.31).setPosition(0, y, 0);
      if (d >= 7) { if ((levels.get(L - 1) ?? 7) < 7) well.roof.push(tmp.m, WHITE); for (let i = 0; i < 5; i++) { const a = hash(L, i) * PI2, r = 17 + hash(i, L) * 14, s = 0.8 + hash(L + 3, i) * 1.4; place(well.cloud, Math.cos(a) * r, y + hash(i + 9, L) * 5, Math.sin(a) * r, a, { size: s }); } continue; }
      well.slab.push(tmp.m, tmp.c.set(K.slab)); well.wall.push(tmp.m, tmp.c.set(K.wall)); well.post.push(tmp.m, tmp.c.set(K.wall)); well.rail.push(tmp.m, tmp.c.set(d === 6 ? '#9fb4ff' : d === 5 ? '#e8f2f8' : '#ffffff')); well.shop.push(tmp.m, tmp.c.set(K.glow));
      if (y > -20 && y < 7) { const kinds = [...new Set(DEPTS[d].packs.map((p) => p[0]))]; for (let i = 0; i < 26; i++) { if (hash(L, i + 40) < 0.22) continue; const a = i / 26 * PI2 + hash(L, i) * 0.12 + L, k = kinds[(hash(L * 3, i) * kinds.length) | 0], j = Math.max(0, Math.sin(t * 7 + i * 2.1 + L)) * (hash(i, L * 2) > 0.5 ? 0.5 : 0.1); place(goods[k], Math.cos(a) * (WELL + 1.4), y + j + (GOODS[k].does === 'fly' ? 1.4 : 0), Math.sin(a) * (WELL + 1.4), Math.atan2(-Math.cos(a), -Math.sin(a)), { sq: 1 + j * 0.15, tilt: 0.2 }); } }
    }
    for (const k in well) well[k].done();
  }

  function cameraTo(w, dt) {
    const P = app.pane.place, tall = stage.h > stage.w, phone = P !== 'far', me = w?.me, am = app.settings.shake ?? 1; cam.t += dt;
    cam.dropV += (-cam.drop * 170 - cam.dropV * 15) * Math.min(dt, 0.03); cam.drop += cam.dropV * Math.min(dt, 0.03); cam.shake = Math.max(0, cam.shake - dt * 2.4); cam.kick *= 2 ** (-dt / 0.12);
    const follow = phone ? 0.62 : 0.2, k = half(0.12, dt); cam.x = lerp(cam.x, (me?.x ?? 0) * follow, k); const bz = w?.big?.y ?? 0; cam.bz = lerp(cam.bz ?? 0, bz < 0 ? bz * 0.16 - 0.4 : bz * 0.08, half(0.3, dt)); cam.z = lerp(cam.z, (me?.y ?? 0) * follow, k);
    const s = cam.shake ** 2 * am * 0.75, sx = Math.sin(cam.t * 61) * s, sy = Math.sin(cam.t * 73 + 1) * s, title = mode === 'title' || mode === 'settings' && !w?.t;
    if (title) {
      const a = Math.sin(cam.t * 0.13) * 0.12; camera.fov = tall ? 66 : 56; if (tall) { camera.position.set(Math.sin(a) * 6, 17, 13); camera.lookAt(0, -3, 0.5); } else { camera.position.set(-1 + Math.sin(a) * 5, 12.5, 13.4); camera.lookAt(-1.9 + Math.sin(a) * 2, -2.6, -1.2); } camera.position.y += cam.drop; camera.updateProjectionMatrix(); return;
    }
    camera.fov = 40; const aspect = stage.w / stage.h, tan = Math.tan(20 * Math.PI / 180), pitch = 66 * Math.PI / 180; let D = Math.max(10.4 / tan / 0.985 * (phone ? 0.84 : 1), 10.9 / (tan * aspect) * (tall ? 0.66 : 1)); D = Math.min(D, 46) + cam.kick * 0.9 + Math.max(0, (w?.speed ?? 0) - 1) * 0.35;
    const cz = cam.z + (cam.bz ?? 0) + (tall ? 0.8 : 0.75); camera.position.set(cam.x + sx, Math.sin(pitch) * D + sy + cam.drop * 1.0, cz + Math.cos(pitch) * D); camera.lookAt(cam.x + sx * 0.6, 0, cz + sy * 0.5); camera.rotateZ(sx * 0.012 + (w?.twists?.includes('float') ? Math.sin(cam.t * 0.5) * 0.035 : 0)); camera.updateProjectionMatrix();
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const project = (x, y) => { ndc.set(x * 2 - 1, 1 - y * 2); camera.updateMatrixWorld(); ray.setFromCamera(ndc, camera); const d = ray.ray.direction, o = ray.ray.origin, k = (0.9 - o.y) / (d.y || -1e-3); return { x: o.x + d.x * k, y: o.z + d.z * k }; };

  const show = {
    fx, on, cam, look: () => lookOf(app.match?.world?.d ?? 0), hero: () => { const m = app.match?.world?.me; return m ? { x: m.x, y: 1.4, z: m.y } : null; },
    toScreen(x, y, z) { tmp.v.set(x, y, z).project(camera); return { x: (tmp.v.x + 1) / 2 * stage.w, y: (1 - tmp.v.y) / 2 * stage.h }; },
    screen(s) { if (s === 'demo') mode = 'play'; else if (!['settings', 'controls', 'pause'].includes(s)) mode = s; if (s === 'title') { fx.arrive = null; fx.big = null; } },
    begin(w) { old.clear(); show.bestWas = progress(app).best; levels.clear(); for (const k of ['chips', 'puffs', 'waves', 'bolts', 'floats']) fx[k].length = 0; for (const k of ['chain', 'chainEnd', 'big', 'gift']) fx[k] = null; fx.arrive = { d: w.d, t: 0 }; fx.hurt = fx.lurch = fx.roof = fx.heal = 0; cam.shake = cam.drop = cam.dropV = cam.kick = 0; cam.x = cam.z = 0; stop.t = 0; app.clock.scale = 1; u.spin.value = 0; lookNow(w.d, 0, true); const Lo = Math.floor((w.rise + LOW) / LEVEL) - 1, Hi = Math.ceil((w.rise + HIGH) / LEVEL) + 1; for (let L = Lo; L <= Hi; L++) levels.set(L, Math.max(0, L < -3 ? w.d - 1 : w.d)); app.devices.seats[0].project = project; heroes.forEach((H) => { H.was = [0, 0]; H.lean = [0, 0]; }); audio.begin?.(w); },
    stepped(w, first) {
      for (const e of w.goods) { const o = old.get(e.id); if (o) { o.px = o.x; o.py = o.y; o.ph = o.h; o.x = e.x; o.y = e.y; o.h = e.h; o.s = w.t; } else old.set(e.id, { px: e.x, py: e.y, ph: e.h, x: e.x, y: e.y, h: e.h, s: w.t }); } if (old.size > 400) for (const [k, o] of old) if (w.t - o.s > 1) old.delete(k);
      now.px = first ? w.me.x : now.x; now.py = first ? w.me.y : now.y; now.x = w.me.x; now.y = w.me.y; now.pr = first ? w.rise : now.r; now.r = w.rise; u.spin.value -= w.spin / 60;
    },
    draw(w, alpha, app, dt) {
      const t = (show.t = (show.t ?? 0) + dt); if (stop.t > 0) { stop.t -= dt; app.clock.scale = stop.t > 0 ? stop.k : 1; }
      for (const k in goods) goods[k].clear(); for (const f of [balls, shots, chips, puffs, waves, spots, bulbs, streaks, bolts, yoyos, strings, boxes]) f.clear();
      lookNow(w ? (w.ph === 'express' && w.phT > 1.2 ? w.d + 1 : w.d) : 0, dt); u.pulse.value *= 2 ** (-dt / 0.09); cameraTo(w, dt);
      theWell(w ? { ...w, rise: lerp(now.pr ?? w.rise, w.rise, alpha) } : null, t);
      if (w) {
        for (const e of w.goods) drawGood(e, alpha);
        for (const b of w.balls) { const r = b.now * (b.bowl ? 1 : 1.12), back = (1 - alpha) / 60; tmp.q.setFromAxisAngle(tmp.up, Math.atan2(b.vx, b.vy)); balls.push(tmp.m.compose(tmp.p.set(b.x - b.vx * back, 1.25, b.y - b.vy * back), tmp.q, tmp.s.set(r, r, b.bowl ? r : r * (1.7 - Math.min(0.55, b.t * (w.gifts.dough ? 3 : 0))))), b.bowl ? DEEPRED : RED); }
        for (const q of w.shots) { const r = q.r * (1.2 + Math.sin(q.t * 18) * 0.08); place(shotsLike, q.x, 0.95, q.y, 0, { size: r }); }
        for (const m of w.marks) { const k = Math.min(1, m.t / m.long); tmp.q.identity(); spots.push(tmp.m.compose(tmp.p.set(m.x, 0.05, m.y), tmp.q, tmp.s.setScalar(m.r * k)), tmp.c.set('#15161f'), m.bolt ? 0.55 : 0.3); waves.push(tmp.m.compose(tmp.p.set(m.x, 0.07, m.y), tmp.q, tmp.s.setScalar(m.r)), tmp.c.set(m.bolt ? '#ffffff' : '#15161f'), 0.9); }
        for (const e of w.goods) if (e.st === 'leap' && GOODS[e.k].does === 'big') { tmp.q.identity(); spots.push(tmp.m.compose(tmp.p.set(e.tx, 0.05, e.ty), tmp.q, tmp.s.setScalar(GOODS[e.k].r * 1.2)), tmp.c.set('#15161f'), 0.4); }
        const me = w.me, x = lerp(now.px, me.x, alpha), z = lerp(now.py, me.y, alpha); drawHero(heroes[0], x, z, me.face, me.vx, me.vy, dt, me.safe, me.dash); if (w.over) heroes[0].g.visible = false;
        w.helpers.forEach((h, i) => { const H = heroes[i + 1], vx = (h.x - (H.lx ?? h.x)) / Math.max(dt, 0.005), vz = (h.y - (H.lz ?? h.y)) / Math.max(dt, 0.005); H.lx = h.x; H.lz = h.y; if (me.firing > 0.12) H.kick = 1; drawHero(H, h.x, h.y, h.face, Math.max(-9, Math.min(9, vx)), Math.max(-9, Math.min(9, vz)), dt, 0, 0); }); for (let i = w.helpers.length; i < 2; i++) heroes[i + 1].g.visible = false;
        if (!w.over) { tmp.q.identity(); waves.push(tmp.m.compose(tmp.p.set(x, 0.04, z), tmp.q, tmp.s.setScalar(1.05)), tmp.c.set('#e8452c'), 0.75); for (let i = 0; i < 6; i++) { const r = 2.4 + i * 0.85; spots.push(tmp.m.compose(tmp.p.set(x + Math.cos(me.face) * r, 0.06, z + Math.sin(me.face) * r), tmp.q, tmp.s.setScalar(0.13 - i * 0.008)), tmp.c.set('#e8452c'), 0.75 - i * 0.09); } }
        const yo = (w.gifts.yoyo ?? 0) * 2; for (let i = 0; i < yo; i++) { const a = w.yo + (i / yo) * PI2, rr = 2.7 + Math.sin(w.yo * 0.7) * 0.7; place(yoyos, x + Math.cos(a) * rr, 1.2, z + Math.sin(a) * rr, t * 14, { size: 1.15, side: 0.3 }); tmp.q.setFromAxisAngle(tmp.up, Math.PI / 2 - a); strings.push(tmp.m.compose(tmp.p.set(x + Math.cos(a) * rr / 2, 1.25, z + Math.sin(a) * rr / 2), tmp.q, tmp.s.set(1, 1, rr))); }
        brolly.visible = (w.gifts.umbrella ?? 0) > 0 && me.brolly <= 0 && !w.over; brolly.position.set(x - Math.cos(me.face) * 1.3, 2.2, z - Math.sin(me.face) * 1.3); brolly.rotation.set(0.25, t * 2, 0);
        for (const c of w.crates) { const k = Math.min(1, c.t * 2.2), y = (1 - k) * 12 + (k >= 1 ? Math.abs(Math.sin(c.t * 4)) * 0.22 : 0); place(boxes, c.x, y, c.y, Math.sin(c.t * 1.3) * 0.4 + 0.4, { size: 1.05 }); tmp.q.identity(); waves.push(tmp.m.compose(tmp.p.set(c.x, 0.08, c.y), tmp.q, tmp.s.setScalar(1.55 + Math.sin(c.t * 6) * 0.15)), tmp.c.set('#fff6e2'), 0.9); }
        const load = Math.min(1.05, w.load / w.limit), lit = w.ph === 'express' ? (t * 40) % BULBS : load * BULBS; for (let i = 0; i < BULBS; i++) { const a = -Math.PI / 2 + (i / BULBS) * PI2, onn = w.ph === 'express' ? (i + Math.floor(t * 22)) % 4 < 2 : i < lit; if (w.heavy) tmp.c.setRGB(...(Math.sin(t * 16) > 0 ? [3, 0.35, 0.12] : [0.35, 0.05, 0.03])); else if (onn) load > 0.7 && w.ph !== 'express' ? tmp.c.setRGB(3, 0.9, 0.15) : tmp.c.setRGB(2.6, 2.1, 1.2); else tmp.c.setRGB(0.16, 0.12, 0.09); tmp.q.identity(); bulbs.push(tmp.m.compose(tmp.p.set(Math.cos(a) * (R + 0.36), 0.14, Math.sin(a) * (R + 0.36)), tmp.q, tmp.s.setScalar(onn || w.heavy ? 1.15 : 0.9)), tmp.c); }
        if (w.speed > 2.4) for (let i = 0; i < 80; i++) { const a = hash(i, 1) * PI2, r = 11.8 + hash(i, 2) * 3, y = 22 - ((t * (38 + hash(i, 3) * 26) + hash(i, 4) * 70) % 62); tmp.q.identity(); streaks.push(tmp.m.compose(tmp.p.set(Math.cos(a) * r, y, Math.sin(a) * r), tmp.q, tmp.s.set(1, 4 + w.speed * 0.5, 1)), WHITE, Math.min(0.55, (w.speed - 2.4) * 0.15)); }
        if (w.twists.includes('wind') && !app.hurrying && Math.random() < dt * 26) { const a = w.wind, s = rnd(9); fx.puffs.push({ x: -Math.cos(a) * 12 - Math.sin(a) * s, y: rnd(3, 0.5), z: -Math.sin(a) * 12 + Math.cos(a) * s, vx: Math.cos(a) * 20, vy: 0, vz: Math.sin(a) * 20, size: 0.13, c: C('#ffffff'), t: 0, long: 1.1 }); }
      } else { heroes.forEach((H) => { H.g.visible = false; }); brolly.visible = false; }
      // bits in the air
      const drag = 2 ** (-dt / 0.5); fx.chips = fx.chips.filter((c) => (c.t += dt) < c.long); for (const c of fx.chips) { c.vy -= c.g * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.vx *= drag; c.vz *= drag; if (c.y < 0.1 && c.vy < 0 && Math.hypot(c.x, c.z) < R) { c.y = 0.1; c.vy *= -0.4; c.vx *= 0.7; c.vz *= 0.7; } c.a += c.w * dt; tmp.q.setFromAxisAngle(tmp.a.set(0.6, 0.5, 0.62), c.a); const s = c.size * Math.min(1, (c.long - c.t) * 5); chips.push(tmp.m.compose(tmp.p.set(c.x, c.y, c.z), tmp.q, tmp.s.set(s, s * 0.45, s)), c.c); }
      fx.puffs = fx.puffs.filter((c) => (c.t += dt) < c.long); for (const c of fx.puffs) { c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.vx *= 2 ** (-dt / 0.16); c.vz *= 2 ** (-dt / 0.16); const k = c.t / c.long, s = c.size * (0.55 + k * 0.9) * (1 - k ** 3); tmp.q.identity(); puffs.push(tmp.m.compose(tmp.p.set(c.x, c.y, c.z), tmp.q, tmp.s.setScalar(Math.max(0.001, s))), c.c); }
      fx.waves = fx.waves.filter((c) => (c.t += dt) < c.long); for (const c of fx.waves) { const k = c.t / c.long, e = 1 - (1 - k) ** 3; tmp.q.identity(); waves.push(tmp.m.compose(tmp.p.set(c.x, c.y, c.z), tmp.q, tmp.s.setScalar(lerp(c.from, c.to, e))), c.c, c.alpha * (1 - k ** 2)); }
      fx.bolts = fx.bolts.filter((c) => (c.t += dt) < 0.2); for (const c of fx.bolts) { tmp.q.setFromAxisAngle(tmp.up, c.x * 9 + (c.t > 0.1 ? 2 : 0)); bolts.push(tmp.m.compose(tmp.p.set(c.x, 0, c.z), tmp.q, tmp.s.set(1.3 - c.t * 4, 1, 1.3))); }
      for (const f of fx.floats) f.t += dt; fx.floats = fx.floats.filter((f) => f.t < 1.1); for (const k of ['arrive', 'big', 'gift', 'chain', 'chainEnd']) if (fx[k]) fx[k].t += dt; for (const k of ['hurt', 'lurch', 'heal', 'notyet']) if (fx[k]) fx[k] = Math.max(0, fx[k] - dt * 2.2); if (fx.roof) fx.roof = fx.roof > 5 ? 0 : fx.roof + dt; heavyT = Math.max(0, heavyT - dt);
      for (const k in goods) goods[k].done(); for (const f of [balls, shots, chips, puffs, waves, spots, bulbs, streaks, bolts, yoyos, strings, boxes]) f.done();
      audio.frame?.(w, app, dt); stage.draw(scene, camera);
    },
  };
  await tell('Lighting the lamps', 0.85);
  lookNow(0, 0, true); cameraTo(null, 0); for (const k in goods) { goods[k].clear(); place(goods[k], 0, 0, 0, 0); goods[k].done(); } for (const f of [balls, shots, chips, puffs, waves, spots, bulbs, streaks, bolts, yoyos, strings, boxes, ...Object.values(well)]) { f.clear(); f.push(tmp.m.identity(), f.mesh.instanceColor ? WHITE : null); f.done(); }
  await stage.ready(scene, camera);
  return show;
}
