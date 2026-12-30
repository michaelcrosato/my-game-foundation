// The show: the sofa, the town, the moth, the light. It draws the world and answers its events, and decides nothing.
import { W, H, KINDS, MEETINGS, FOLK, isHome, has, sizeOf } from './things.js';
import { landing, foresee, look } from './rules.js';
import { Atlas, clayFor } from './art/clay.js';
import * as pic from './art/prints.js';
import { modeller } from './art/models.js';
import { folkFor } from './art/folk.js';
import { buildSet, buildRoom } from './art/set.js';
import { extras } from './art/places.js';
import { sounds, Tune } from './sounds.js';
import { face as mid } from './type/solway-500.js';
import { face as bold } from './type/solway-800.js';
import { titleTown } from './titletown.js';
import { townOf } from './screens.js';

const X0 = -8, Y0 = -4, SX = 60, SY = 68, TX = 120;        // the sheet of light: two dots to a finger
const FOV = 24, TAN = Math.tan((FOV / 2) * Math.PI / 180), FRONT = 3.1, HANG = 6.2;
const HOUR = [
  { sky: '#b4c6cf', low: '#55463a', amb: 1.15, key: '#f2f1ea', k: 1.8, rim: '#ffe6c0', r: 1.0, back: '#202c31' },
  { sky: '#c9b094', low: '#4a3828', amb: 0.8, key: '#ffdcae', k: 1.7, rim: '#ffb868', r: 1.3, back: '#30231d' },
  { sky: '#6a84b4', low: '#24263a', amb: 0.72, key: '#86acff', k: 0.95, rim: '#86aaff', r: 1.2, back: '#141b2c' },
  { sky: '#8a7078', low: '#2c1c18', amb: 0.62, key: '#ffa468', k: 1.05, rim: '#ff8a40', r: 1.4, back: '#221512' },
  { sky: '#5068a8', low: '#1a1a28', amb: 0.62, key: '#93a8ee', k: 0.5, rim: '#ffb070', r: 1.5, back: '#0d1322' },
];
const GLOW = { sun: '#e8e2cc', home: '#ffb25a', fire: '#ff9a48', bakery: '#ffa850', bath: '#ffc49a', tearoom: '#ffcf86', lamp: '#fff0cc', lens: '#fff3c4', beanstalk: '#c2e682', disco: '#ff8ad0', snow: '#d2e6ff', pond: '#9fe6ea', shadows: '#ffb066', chimes: '#ffd98a', post: '#ffc27a', library: '#ffd59a' };
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export async function make(app, stage, tell) {
  const { THREE, TSL, renderer } = stage, doc = app.env.document, T = TSL;
  await tell('Threading a needle', 0.05); await app.pane.useFace(mid, 'serif'); await app.pane.useFace(bold, 'serif');
  await tell('Printing the matchboxes', 0.15);
  const atlas = new Atlas(doc), Clay = clayFor(THREE, atlas), model = modeller(Clay, atlas), folk = folkFor(THREE, Clay);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 4, 400), bg = new THREE.Color('#26343a'); scene.background = bg;

  // ---- light. Every lit window is painted into one small sheet, and everything near it takes its light from there
  const dots = new Uint8Array(TX * TX * 4), sheet = new THREE.DataTexture(dots, TX, TX, THREE.RGBAFormat, THREE.UnsignedByteType); sheet.magFilter = sheet.minFilter = THREE.LinearFilter; sheet.needsUpdate = true;
  const beat = T.uniform(1), mothAt = T.uniform(new THREE.Vector3(0, 0, 0)), mothGlow = T.uniform(1), power = T.uniform(1);
  const lamps = (lift = 0.8) => { const at = T.positionWorld.xy.add(T.normalWorld.xy.mul(lift)).sub(T.vec2(X0, Y0)).div(T.vec2(SX, SY)), l = T.texture(sheet, at).rgb, d = T.positionWorld.sub(mothAt).length(); return l.mul(l).mul(1.45).mul(power).mul(beat).add(T.vec3(1, 0.86, 0.62).mul(T.exp(d.mul(d).mul(-0.035))).mul(mothGlow).mul(0.5)); };
  const facing = T.normalWorld.z.mul(0.35).add(0.7);
  const grain = (() => { const k = doc.createElement('canvas'); k.width = k.height = 128; const c = k.getContext('2d'), im = c.createImageData(128, 128); let s = 99; for (let i = 0; i < 128 * 128; i++) { s = (s * 16807) % 2147483647; const v = 205 + (s % 51); im.data.set([v, v, v, 255], i * 4); } c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const print = new THREE.CanvasTexture(atlas.canvas); print.colorSpace = THREE.SRGBColorSpace; print.anisotropy = 4;
  const boost = T.userData('boost', 'float'), surf = T.attribute('surf', 'vec3');
  const painted = (more = {}) => {
    const m = new THREE.MeshStandardNodeMaterial(more), g = T.texture(grain, T.positionLocal.xy.add(T.positionLocal.z).mul(0.31)).r, a = T.attribute('color', 'vec3').mul(T.texture(print, T.uv()).rgb).mul(T.mix(T.float(1), g, 0.8));
    const shine = T.smoothstep(0.35, 0.95, T.normalView.y.mul(0.7).add(T.normalView.x.mul(-0.35)).add(0.35)).mul(surf.y).mul(0.75).add(1);
    const body = a.mul(shine); m.colorNode = body; m.roughnessNode = surf.x; m.metalnessNode = surf.y.mul(0.15); m.emissiveNode = body.mul(lamps().mul(facing).add(boost)).add(a.mul(surf.z)); m.side = more.side ?? THREE.FrontSide; m.shadowSide = THREE.DoubleSide; return m;
  };
  const clay = painted();
  const plainMat = ({ map, rough = 1, scale = 0.2, flat = false }) => { const m = new THREE.MeshStandardNodeMaterial(), p = T.positionWorld, a = T.texture(map, (flat ? p.xz : p.xy).mul(scale)).rgb, far = flat ? T.exp(p.z.sub(2).abs().mul(-0.13)) : T.float(1); m.colorNode = a; m.roughnessNode = T.float(rough); m.emissiveNode = a.mul(lamps(flat ? 1.2 : 0)).mul(far); return m; };
  const glassMat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false }); { const edge = T.float(1).sub(T.normalView.z.abs()).pow(1.6), a = T.attribute('color', 'vec3'); glassMat.colorNode = a; glassMat.roughnessNode = T.float(0.08); glassMat.emissiveNode = a.mul(edge.mul(0.7).add(0.1)).add(a.mul(lamps()).mul(0.5)); glassMat.opacityNode = edge.mul(0.7).add(0.16); }
  const paneMat = new THREE.MeshStandardNodeMaterial(); { const a = T.texture(print, T.uv()).rgb, g = T.userData('glow', 'float'); paneMat.colorNode = a.mul(0.35); paneMat.roughnessNode = T.float(0.4); { const bright = T.smoothstep(0.2, 0.8, a.dot(T.vec3(0.3, 0.55, 0.15))); paneMat.emissiveNode = a.mul(T.vec3(1.5, 1.22, 0.85)).mul(bright.mul(1.15).add(0.22)).mul(g).add(a.mul(0.02)); } }
  const ghostTint = T.uniform(new THREE.Color('#ffe9b8')), ghostMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); { const edge = T.float(1).sub(T.normalView.z.abs()); ghostMat.colorNode = ghostTint; ghostMat.opacityNode = edge.mul(0.5).add(0.26); }
  const soft = (() => { const k = doc.createElement('canvas'); k.width = k.height = 64; const c = k.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(k); })();
  const haloMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); haloMat.colorNode = T.userData('tint', 'color').mul(T.texture(soft, T.uv()).a).mul(T.userData('glow', 'float')).mul(beat);
  const flameMat = new THREE.MeshBasicNodeMaterial(); flameMat.colorNode = T.mix(T.vec3(2.4, 0.9, 0.25), T.vec3(3, 2.4, 1.2), T.smoothstep(0, 0.45, T.positionLocal.y));
  const threadMat = new THREE.MeshBasicNodeMaterial({ color: '#f3e6cc' });
  const quad = new THREE.PlaneGeometry(1, 1), flameGeo = new THREE.LatheGeometry([[0, -0.28], [0.13, -0.2], [0.17, 0], [0.1, 0.25], [0.03, 0.48], [0, 0.58]].map(([x, y]) => new THREE.Vector2(x, y)), 12), stringGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 5);
  const thing = (geo, mat = clay, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.userData = { boost: 0, glow: 0, tint: new THREE.Color('#ffb45a') }; m.castShadow = shadow; m.receiveShadow = shadow; return m; };
  const halo = (s, color, glow = 0.5) => { const m = thing(quad, haloMat, false); m.scale.set(s, s, 1); m.userData.tint = new THREE.Color(color); m.userData.glow = glow; m.renderOrder = 5; return m; };

  const sky = new THREE.HemisphereLight('#fff', '#444', 1), key = new THREE.DirectionalLight('#fff', 1); key.position.set(4, 70, 44); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 10, far: 150 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.06; key.shadow.radius = 4; scene.add(sky, key, key.target);

  // ---- shapes, made once a kind
  const shapes = new Map(), PANES = { win0: [90, 97, pic.win(0)], win1: [90, 97, pic.win(1)], win2: [90, 97, pic.win(2)], win3: [90, 97, pic.win(3)], round: [90, 90, pic.round], door0: [76, 118, pic.door(0)], door1: [76, 118, pic.door(1)], door2: [76, 118, pic.door(2)], door3: [76, 118, pic.door(3)] };
  const shape = (kind, hue, rot) => {
    const id = `${kind}/${hue}/${rot}`; let s = shapes.get(id); if (s) return s;
    const [w, h] = sizeOf(kind, rot); s = model(kind, hue, w, h, rot); s.w = w; s.h = h;
    if (s.panes.length) { const pos = [], uv = [], nor = []; for (const p of s.panes) { const [u, v, uw, vh] = atlas.get(p.look, ...PANES[p.look]), a = p.x - p.w / 2, b = p.x + p.w / 2, c = p.y - p.h / 2, d = p.y + p.h / 2, z = p.z + 0.02; pos.push(a, c, z, b, c, z, b, d, z, a, c, z, b, d, z, a, d, z); uv.push(u, v, u + uw, v, u + uw, v + vh, u, v, u + uw, v + vh, u, v + vh); for (let i = 0; i < 6; i++) nor.push(0, 0, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); s.glassware = g; }
    shapes.set(id, s); return s;
  };
  await tell('Emptying the matchboxes', 0.3); for (const kind in KINDS) for (let hue = 0; hue < 4; hue++) for (const rot of KINDS[kind].turn ? [0, 1] : [0]) shape(kind, hue, rot);
  for (const n of Object.keys(MEETINGS)) atlas.get(`sign/${n}`, 96, 96, pic.sign(n)); atlas.get('measure', 72, 1150, pic.measure);
  await tell('Waking the neighbours', 0.55); for (const n in FOLK) folk.who(n);

  await tell('Moving the sofa', 0.65);
  let place = null; const placeFor = (n) => { if (place?.n === n) return; if (place) scene.remove(place.group); place = { ...buildSet({ THREE, doc, Clay, mat: clay, plainMat, look: n, atlas }), n }; place.group.traverse((o) => { if (o.isMesh) o.userData = { boost: 0, glow: 0 }; }); scene.add(place.group); print.needsUpdate = true; };
  placeFor(0); const room = buildRoom({ THREE, Clay, mat: clay, doc }); room.group.visible = false; room.group.traverse((o) => { if (o.isMesh) o.userData = { boost: 0.16, glow: 0 }; }); scene.add(room.group);
  for (const l of room.lights) { l.mesh = halo(3.4, l.c, 1.2); l.mesh.position.set(l.x, l.y, l.z + 1); room.group.add(l.mesh); }

  // ---- the moth, her thread, what she carries, and where it would land
  const wingMat = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, alphaTest: 0.5 }), a = T.texture(t, T.uv()); m.colorNode = a.rgb; m.opacityNode = a.a; m.roughnessNode = T.float(0.9); m.emissiveNode = a.rgb.mul(0.42); return m; };
  const moth = folk.moth(doc, wingMat, clay); moth.group.traverse((o) => { if (o.isMesh) { o.userData = { ...o.userData, boost: 0.42, glow: 0 }; } }); scene.add(moth.group); { const h = halo(7, '#ffdf9c', 0.2); h.position.z = -0.6; moth.group.add(h); }
  const M = { x: 21, y: 30, vx: 0, vy: 0, lean: 0, swing: 0, sv: 0, flap: 0, len: 2.4 }, thread = thing(stringGeo, threadMat, false), held = new THREE.Group(), ghost = new THREE.Group(); scene.add(thread, held, ghost);
  const fillWith = (group, item, rot, mat = null) => { const id = item ? `${item.kind}/${item.hue ?? 0}/${rot}/${item.lodger ? 1 : 0}` : ''; if (group.userData.id === id) return; group.userData.id = id; group.clear(); if (!item) return; const s = shape(item.kind, item.hue ?? 0, rot), b = thing(s.body, mat ?? clay, !mat); b.position.x = -s.w / 2; b.userData.boost = mat ? 0 : 0.3; group.add(b); if (!mat) { if (s.glassware) { const p = thing(s.glassware, paneMat, false); p.position.x = -s.w / 2; p.userData.glow = item.lodger ? 1 : 0.12; group.add(p); } if (s.glass) { const g = thing(s.glass, glassMat, false); g.position.x = -s.w / 2; group.add(g); } if (s.flame) { const f = new THREE.Mesh(flameGeo, flameMat); f.position.set(s.flame[0] - s.w / 2, s.flame[1], s.flame[2]); group.add(f); } } };
  const floorDark = (() => { const k = doc.createElement('canvas'); k.width = 4; k.height = 64; const c = k.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,.92)'); c.fillStyle = g; c.fillRect(0, 0, 4, 64); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = T.vec3(0.012, 0.012, 0.016); m.opacityNode = T.texture(new THREE.CanvasTexture(k), T.uv()).a; const q = new THREE.Mesh(quad, m); q.renderOrder = 8; scene.add(q); return q; })();
  const tray = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return { g, x: 0, y: 0, w: 0, h: 0, pop: 1 }; });

  // ---- the town
  const town = new Map(), signs = {}, floaters = new THREE.Group(); scene.add(floaters);
  const more = extras({ THREE, Clay, thing, clay, halo, atlas, floaters, folk, stringGeo, threadMat, H, W });
  const addPiece = (p) => {
    const s = shape(p.kind, p.hue, p.rot), g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); const o = { g, inner, s, sq: 0, sv: 0, on: 0, pane: 0, kids: {}, t: 0, from: null };
    o.body = thing(s.body); inner.add(o.body); if (s.glassware) { o.panes = thing(s.glassware, paneMat, false); inner.add(o.panes); }
    if (s.glass) { o.glass = thing(s.glass, glassMat, false); o.glass.renderOrder = 2; inner.add(o.glass); } if (s.flame) { o.flame = new THREE.Mesh(flameGeo, flameMat); o.flame.position.set(...s.flame); inner.add(o.flame); const h = halo(4.4, '#ff9a48', 0.55); h.position.set(s.flame[0], s.flame[1], s.flame[2] + 0.3); inner.add(h); }
    if (s.lamp) { o.bulb = halo(5, ['#ff8a6a', '#9fd8ff', '#ffd890', '#b8ffa0'][p.hue], 0); o.bulb.position.set(...s.lamp); o.bulb.position.z += 0.8; inner.add(o.bulb); }
    for (const m of inner.children) m.position.x -= p.w / 2; scene.add(g); town.set(p.id, o); return o;
  };
  const drop = (id) => { const o = town.get(id); if (!o) return; scene.remove(o.g); more.gone(id); town.delete(id); };

  // ---- light, painted
  const glows = new Map(); let dirty = true; const colour = (kind) => new THREE.Color(GLOW[kind] ?? '#ffbe6e');
  const light = (w, dt, all) => {
    const seen = new Set(); let moving = false;
    for (const l of w.lamps) { const id = `${l.id}/${l.kind}`; seen.add(id); let g = glows.get(id); if (!g) { glows.set(id, (g = { k: 0, c: colour(l.kind) })); moving = true; } Object.assign(g, { l, to: 1 }); }
    for (const [id, g] of glows) { if (!seen.has(id)) g.to = 0; const k = all ? g.to : Math.abs(g.to - g.k) < 0.01 ? g.to : ease(g.k, g.to, 3.2, dt); if (k !== g.k) moving = true; g.k = k; if (!g.k && !g.to) glows.delete(id); }
    if (!moving && !dirty) return; dirty = false;
    const sum = new Float32Array(TX * TX * 3), rim = new THREE.Color(HOUR[w.hour].rim), top = HOUR[w.hour].r;
    for (let j = 0; j < TX; j++) { const y = Y0 + ((j + 0.5) / TX) * SY, k = 0.02 + top * 0.95 * Math.exp(Math.min(0, y - H - 1) / 4.6); for (let i = 0; i < TX; i++) { const q = (j * TX + i) * 3; sum[q] = rim.r * k; sum[q + 1] = rim.g * k; sum[q + 2] = rim.b * k; } }
    for (const { l, k, c } of glows.values()) {
      const r = l.r * 1.12, s = l.kind === 'sun' ? 0.75 : l.kind === 'home' ? 0.62 : 0.85, a = Math.max(0, Math.floor(((l.x - r - X0) / SX) * TX)), b = Math.min(TX, Math.ceil(((l.x + r - X0) / SX) * TX)), d = Math.max(0, Math.floor(((l.y - r - Y0) / SY) * TX)), e = Math.min(TX, Math.ceil(((l.y + r - Y0) / SY) * TX));
      for (let j = d; j < e; j++) for (let i = a; i < b; i++) { const dx = X0 + ((i + 0.5) / TX) * SX - l.x, yy = Y0 + ((j + 0.5) / TX) * SY - l.y, dy = yy * (yy > 0 ? l.up : 1), u = 1 - (dx * dx + dy * dy) / (r * r); if (u <= 0) continue; const f = (0.35 * Math.sqrt(u) + 0.65 * u * u) * s * k, q = (j * TX + i) * 3; sum[q] += c.r * f; sum[q + 1] += c.g * f; sum[q + 2] += c.b * f; }
    }
    for (let i = 0; i < TX * TX; i++) { for (let n = 0; n < 3; n++) { const v = sum[i * 3 + n]; dots[i * 4 + n] = Math.sqrt(0.92 * v / (v + 1.25)) * 255; } dots[i * 4 + 3] = 255; } sheet.needsUpdate = true;
  };

  // ---- camera
  const C = { x: W / 2, y: 40, tall: 25, tx: W / 2, ty: 10, gl: 0 }; const v3 = new THREE.Vector3(), ray = new THREE.Vector3();
  const frame = () => { const d = C.tall / 2 / TAN; camera.position.set(C.x, C.y + d * 0.1 + (C.up ?? 0), d); camera.lookAt(C.x, C.y + (C.gaze ?? 0), 0); camera.aspect = stage.w / stage.h; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
  const toScreen = (x, y, z = FRONT) => { v3.set(x, y, z).project(camera); return { x: (v3.x * 0.5 + 0.5) * stage.w, y: (0.5 - v3.y * 0.5) * stage.h }; };
  const atFront = (u, v, z = FRONT) => { ray.set(u * 2 - 1, 1 - v * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const t = (z - camera.position.z) / ray.z; return { x: camera.position.x + ray.x * t, y: camera.position.y + ray.y * t }; };
  const onRay = (x, y, z) => { const c = camera.position, t = (z - c.z) / (FRONT - c.z); return [c.x + (x - c.x) * t, c.y + (y - c.y) * t]; };
  const layTray = () => { const { pane } = app, up = pane.place === 'phone-up', I = pane.inner, w = up ? Math.min(92, (I.w - 6) / 4) : pane.place === 'phone-side' ? 82 : clamp(stage.w * 0.088, 96, 168), h = up ? 74 : pane.place === 'phone-side' ? 62 : w * 0.72, cx = up ? stage.w / 2 : stage.w / 2, y = up ? stage.h - pane.safe.b - 80 : stage.h - pane.safe.b - h - (pane.place === 'phone-side' ? 4 : 12); tray.forEach((t, i) => Object.assign(t, { x: cx + (i - 1.5) * w, y: y + h / 2, w, h })); return { x: cx - 2 * w, y, w: w * 4, h }; };
  app.devices.seats[0].project = (u, v) => {
    const touch = app.touching, x = u * stage.w, y = v * stage.h; if (app.screen === 'play') for (let i = 0; i < 4; i++) { const t = tray[i]; if (Math.abs(x - t.x) < t.w / 2 && Math.abs(y - t.y) < t.h / 2 + 6) return { x: 0, y: 0, slot: i }; }
    return atFront(u, touch ? v - 74 / stage.h : v);
  };

  const show = {
    THREE, toScreen, tray, town, shapeOf: (kind, hue) => shape(kind, hue, 0), fx: [], notes: [], hints: [], hudBox: null, time: 0, M, C, first: 0, quake: 0, clip: null, finale: 0, seenDrop: false,
    begin(w) { this.newLight = true; for (const id of [...town.keys()]) drop(id); more.clear(); glows.clear(); dirty = true; this.fx.length = this.notes.length = 0; this.hints = []; this.finale = 0; this.said = {}; this.last = null; room.group.visible = false; C.up = C.gaze = 0; this.keep = 0; placeFor(w.look); C.y = w.drops ? clamp(w.top - 4, 9, H - 6) : H - 2; C.ty = C.y; C.x = C.tx = W / 2; C.tall = 25; Object.assign(M, { x: 21, y: H - 2, vx: 0, vy: 0, swing: 0.6 }); this.world = w; },
    stepped(w) { this.world = w; for (const p of w.pieces) { const o = town.get(p.id); if (o) { o.was = o.now ?? p.fy; o.now = p.fy; } } },
    puff(kind, x, y, n, o = {}) { if (app.hurrying) return; for (let i = 0; i < n && this.fx.length < 260; i++) this.fx.push({ kind, x: x + (Math.random() - 0.5) * (o.wide ?? 1), y: y + (Math.random() - 0.5) * (o.high ?? 0.4), vx: (Math.random() - 0.5) * (o.vx ?? 3), vy: (o.vy ?? 1) + Math.random() * (o.up ?? 1.5), g: o.g ?? 0, t: 0, long: (o.long ?? 1) * (0.7 + Math.random() * 0.6), s: (o.s ?? 1) * (0.7 + Math.random() * 0.6), c: o.c ?? '#e8dcc4', a: Math.random() * 6 }); },
    note(n) { if (app.hurrying) { return; } this.notes.push({ ...n, t: 0 }); if (this.notes.length > 4) this.notes.splice(1, 1); },
    kick(p, v) { const o = town.get(p); if (o) o.sv += v; },
    on: {
      drop(e) { const o = town.get(e.id) ?? addPiece(show.world.pieces.find((p) => p.id === e.id)); if (o && !app.hurrying) { o.from = { x: held.position.x, y: held.position.y, z: held.position.z, r: held.rotation.z }; } show.seenDrop = true; M.vy += 5; M.sv = 0; M.swing = 0; tune.step(); },
      land(e) {
        if (app.hurrying) return; const o = town.get(e.id), p = show.world.pieces.find((q) => q.id === e.id); if (!o || !p) return; o.sv -= 3.2 + e.power * 7; o.t = 0; C.shake = Math.max(C.shake ?? 0, 0.05 + e.power * 0.22 * (p.w * p.h / 14)); for (const q of look(show.world).near(p)) show.kick(q.id, 2.4 * e.power + 0.6);
        for (const s of [-1, 1]) show.puff('puff', p.x + p.w / 2 + s * p.w / 2, p.y + 0.2, 4 + Math.round(e.power * 5), { vx: 5, vy: 0.4, wide: 0.5, long: 0.7, s: 1.1, c: '#d9cdb6' }); app.devices.seats[0].rumble(0.25 + e.power * 0.4, 0.2, 70);
      },
      lit(e) { const o = town.get(e.id); if (o) { o.on = 1; o.sv += 1.4; } show.puff('spark', e.x, e.y, 5, { long: 0.8, c: '#ffd98a', s: 0.8 }); },
      met(e) { const m = MEETINGS[e.kind]; show.puff(m.fx ?? 'star', e.x, e.y + 1, 14, { vx: 7, vy: 2, up: 4, long: 1.3 }); show.kick(e.id, 5); show.kick(e.with, 5); if (e.first) show.note({ kind: 'met', icon: e.kind, big: m.say, small: 'You found something new' }); if (e.kind === 'taxi' || e.kind === 'snow' || e.kind === 'disco') show.said[e.kind] = 1; },
      moved(e) { const f = FOLK[e.who]; show.kick(e.id, 4); show.puff('heart', e.x, e.y + 1, 7, { vy: 2, long: 1.5, c: '#e8674a' }); show.note({ kind: 'moved', who: e.who, big: `${f.name} ${f.name === 'The Nines' ? 'have' : 'has'} moved in`, small: '' }); if (e.count === 1) show.arrow = 6; },
      knock(e) { show.note({ kind: 'knock', who: e.who, big: `${FOLK[e.who].name} is at the door`, small: '', short: true }); },
      found(e) { show.puff('star', e.x, e.y, 10, { vx: 5, vy: 1, long: 1.2 }); show.note({ kind: 'found', icon: 'star', big: app.game.finds[e.kind].say, small: '' }); },
      hour(e) { dirty = true; show.note({ kind: 'hour', big: app.game.hours[e.hour].say, small: '', long: 1 }); },
      visit(e) { show.visit = { kind: e.kind, t: 0 }; if (e.kind !== 'cat') C.shake = 0.5; if (e.kind === 'sit') for (const o of town.values()) o.sv += 2 + Math.random() * 3; if (e.kind === 'sit') show.puff('puff', W / 2, C.y + C.tall / 2 - 2, 40, { wide: 46, vy: -4, up: 2, long: 2.4, s: 1.2, c: '#cfc4b2' }); },
      dark(e) { show.puff('puff', e.x, e.y, 3, { s: 0.6 }); M.sv += 5; show.dim = 1.6; show.full = e.full; },
      stiff() { M.sv += 3; }, turn() { M.sv += 2.5; show.spin = 1; }, pick() { M.sv += 2; }, swap() { M.vy += 6; show.note({ kind: 'small', big: 'Back under the sofa with it', short: true }); },
      lift(e) { drop(e.id); }, fell(e) { tray[e.slot].pop = 0; if (e.fresh && show.world.drops > 3) tray[e.slot].fresh = 2.5; },
      blocked() { show.note({ kind: 'hour', big: 'Somebody’s head is in the way. Bedtime comes with the 26th neighbour.', small: '' }); }, finale() { show.note({ kind: 'hour', big: 'Come up, everybody. Come and see.', small: '' }); },
    },
    draw(world, alpha, app, dt) {
      const w = world ?? titleOf(app), playing = app.screen === 'play' && world, title = !world; this.time += dt; const now = this.time; dt = Math.min(dt, 0.05);
      if (this.shown !== w) { if (title) { this.begin(w); C.y = 24; } this.shown = w; for (const p of w.pieces) if (!town.has(p.id)) { const o = addPiece(p); o.on = p.lodger ? 1 : 0; o.pane = 1; } light(w, 0, true); }
      for (const id of [...town.keys()]) if (!w.pieces.some((p) => p.id === id)) drop(id); for (const p of w.pieces) if (!town.has(p.id)) { const o = addPiece(p); o.on = p.lodger ? 1 : 0; o.pane = 1; }
      const hour = HOUR[w.hour], flick = w.hour === 2 ? 0.75 + 0.25 * Math.sin(now * 7) * Math.sin(now * 2.3) : w.hour === 3 ? 0.86 + 0.14 * Math.sin(now * 9 + Math.sin(now * 5)) : 1, now1 = title || this.newLight, q = now1 ? 1 : 1 - Math.exp(-1.6 * dt); this.newLight = false;
      sky.color.lerp(new THREE.Color(hour.sky), q); sky.groundColor.lerp(new THREE.Color(hour.low), q); sky.intensity = ease(sky.intensity, hour.amb, now1 ? 999 : 1.6, dt || 1); key.color.lerp(new THREE.Color(hour.key), q); key.intensity = ease(key.intensity, hour.k * flick, now1 ? 999 : 8, dt || 1); bg.lerp(new THREE.Color(hour.back), q);
      power.value = ease(power.value, this.finale ? 0.8 : [0.95, 1, 1.25, 1.1, 1.45][w.hour], now1 ? 999 : 1.6, dt || 1); beat.value = 1 + 0.03 * Math.sin(now * 5.1) + 0.02 * Math.sin(now * 12.7); light(w, dt, app.quiet);

      // the town
      const { near = null } = this; for (const p of w.pieces) {
        const o = town.get(p.id); o.t += dt; o.sv += (-o.sq * 210 - o.sv * 13) * dt; o.sq = clamp(o.sq + o.sv * dt, -0.34, 0.34);
        let y = p.down ? p.y : (o.was ?? p.fy) + ((o.now ?? p.fy) - (o.was ?? p.fy)) * alpha, x = p.x + p.w / 2, z = 0, r = 0; if (o.from) { const k = Math.min(1, o.t / 0.13), e = k * k * (3 - 2 * k); x = o.from.x + (x - o.from.x) * e; z = o.from.z * (1 - e); r = o.from.r * (1 - e); if (k === 1) o.from = null; }
        o.g.position.set(x, y, z); o.g.rotation.z = r + (p.down ? ((p.id * 7) % 5 - 2) * 0.004 : 0); o.inner.scale.set(1 - o.sq * 0.5, 1 + o.sq, 1 - o.sq * 0.3);
        o.pane = ease(o.pane, p.down ? 1 : 0, 14, dt); if (o.panes) { o.panes.userData.glow = ease(o.panes.userData.glow, p.lodger ? 1 : 0.06, 5, dt || 1); o.panes.visible = o.pane > 0.05; }
        if (o.flame) o.flame.scale.set(1 + 0.1 * Math.sin(now * 11 + p.id), 1 + 0.16 * Math.sin(now * 13 + p.id * 2), 1); if (o.bulb) o.bulb.userData.glow = ease(o.bulb.userData.glow, p.places.lamp !== undefined ? 1.1 : 0, 6, dt || 1);
        const lift = this.near?.has(p.id) ? 0.16 + 0.12 * Math.sin(now * 8) : playing && w.over == null && w.me.x >= p.x && w.me.x < p.x + p.w && w.me.y >= p.y && w.me.y < p.y + p.h ? 0.1 : 0; o.body.userData.boost = ease(o.body.userData.boost, lift, 12, dt);
      }
      more.draw(w, now, dt, { town, show: this, finale: this.finale, camera, title });
      for (const f of w.finds) { const m = place.finds[f.kind]; m.position.set(f.x + 0.5, f.y + 0.5, 0.02); m.rotation.z = ((f.x * 7) % 5 - 2) * 0.05; const t = f.seen ? w.t - f.seen : 9; m.scale.setScalar(f.seen && t < 0.6 ? 1 + 0.35 * Math.sin(t * 5.2) : 1); }

      // the moth
      const item = playing ? w.tray[w.sel] : null, size = item ? sizeOf(item.kind, item && KINDS[item.kind].turn ? w.rot : 0) : [0, 0], slot = playing && w.over != null; let tx = w.me.x, ty = w.me.y;
      if (title) { tx = (stage.w < stage.h ? 9 : 3) + Math.sin(now * 0.5) * 1.4; ty = 49 + Math.sin(now * 0.9) * 1; } if (this.finale) { tx = 21 + Math.sin(now * 0.6) * 7; ty = H + 14 + Math.sin(now) * 1.4; }
      const [hx, hy] = title || this.finale ? [tx, ty] : onRay(tx, ty, HANG), reach = item ? size[1] / 2 + M.len : 0.6; const ox = M.vx; if (dt) { M.vx += ((hx - M.x) * 260 - M.vx * 26) * dt; M.vy += ((hy + reach - M.y) * 240 - M.vy * 24) * dt; M.x += M.vx * dt; M.y += M.vy * dt; if (Math.hypot(hx - M.x, hy + reach - M.y) > 40) { M.x = hx; M.y = hy + reach; } }
      const ax = dt ? (M.vx - ox) / dt : 0; M.sv += (-M.swing * 42 - M.sv * 3.4 - clamp(ax, -900, 900) * 0.034) * dt; M.swing = clamp(M.swing + M.sv * dt, -0.9, 0.9); M.lean = ease(M.lean, clamp(-M.vx * 0.018, -0.6, 0.6), 10, dt); M.flap += dt * (15 + Math.min(16, Math.abs(M.vy) * 0.6 + Math.abs(M.vx) * 0.3) + (item ? 5 : 0));
      const g = moth.group, bob = Math.sin(now * 3.1) * 0.12; g.position.set(M.x, M.y + bob, this.finale ? 3 : HANG); g.rotation.set(-0.12, clamp(M.vx * 0.012, -0.5, 0.5), M.lean); g.scale.setScalar(title ? 3 : this.finale ? 1.9 : 1.12); for (const m of moth.wings) { const { q: s, u } = m.userData; m.rotation.y = s * (-0.25 - 0.75 * (0.5 + 0.5 * Math.sin(M.flap - u * 1.2))); m.rotation.z = s * (u ? -0.25 : 0.12 + 0.1 * Math.sin(M.flap)); }
      g.visible = playing || title || !!this.finale; mothAt.value.set(M.x, M.y - 1.5, 3.5); mothGlow.value = title ? 0.7 : 1;
      held.visible = thread.visible = !!item && !this.finale;
      if (item) {
        fillWith(held, item, w.rot && KINDS[item.kind].turn ? 1 : 0); this.spin = ease(this.spin ?? 0, 0, 14, dt); const s = M.swing, L = M.len, kx = M.x + Math.sin(s) * L, ky = M.y - 0.35 + bob - Math.cos(s) * L; held.position.set(kx, ky - size[1] * Math.cos(s * 0.7), HANG - 1.6); held.position.x += Math.sin(s * 0.7) * size[1]; held.rotation.z = s * 0.7 + this.spin * 1.4; held.scale.setScalar(slot ? 0.85 : 1);
        const a = [M.x, M.y - 0.35 + bob], b = [kx, ky], len = Math.hypot(a[0] - b[0], a[1] - b[1]); thread.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, HANG); thread.scale.set(1, len, 1); thread.rotation.z = s;
      }
      // where it would come down, and what would happen there
      this.hints.length = 0; ghost.visible = false;
      if (item && !slot && !this.finale && !this.resting) {
        const rot = KINDS[item.kind].turn ? w.rot : 0, at = landing(w, item, rot, w.me.x, w.me.y), id = `${item.kind}/${at.x}/${at.y}/${rot}/${w.version}/${w.waiting.map((x) => x.who)}`; ghost.visible = true; fillWith(ghost, { ...item, lodger: false }, rot, ghostMat); ghost.position.set(at.x + at.w / 2, at.y, 0); ghost.scale.set(1.01, 1.01, 1.01);
        if (this.last !== id) { this.last = id; this.seen = at.lit ? foresee(w, item, at.x, at.y, at.w, at.h) : { meets: [], folk: [] }; this.near = new Set([...this.seen.meets.map((m) => m.id), ...this.seen.folk.map((m) => m.id)]); }
        const good = this.seen.folk.length + this.seen.meets.filter((m) => !w.met[m.name]).length; ghostTint.value.set(!at.lit ? '#5f7c94' : good ? '#ffb347' : '#fff0c8'); this.at = at; if (at.lit) { const names = new Set(); for (const m of this.seen.meets) if (!names.has(m.name)) { names.add(m.name); this.hints.push({ kind: 'met', name: m.name, known: !!w.met[m.name] }); } for (const f of this.seen.folk) this.hints.push({ kind: 'who', who: f.who }); }
      } else this.near = null;

      // four things to hand, hung before the camera
      this.hudBox = layTray(); const D = 22, unit = (2 * D * TAN) / stage.h; { const far = D + 3, u = (2 * far * TAN) / stage.h, tall = stage.h - this.hudBox.y + this.hudBox.h * 0.55; floorDark.visible = playing && !this.finale && !this.resting; v3.set(0, (-stage.h / 2 + tall / 2) * u, -far).applyMatrix4(camera.matrixWorld); floorDark.position.copy(v3); floorDark.quaternion.copy(camera.quaternion); floorDark.scale.set(stage.w * u * 1.02, tall * u, 1); } tray.forEach((t, i) => { const it = playing && !this.finale && !this.resting ? w.tray[i] : null; t.g.visible = !!it; if (!it) return; t.pop = Math.min(1, t.pop + dt * 3.2); t.fresh = Math.max(0, (t.fresh ?? 0) - dt); it.hue ??= (w.next + i) % 4; fillWith(t.g, it, 0); const [pw, ph] = sizeOf(it.kind, 0), k = Math.min((t.w * 0.78) / pw, (t.h * 0.78) / ph, t.w * 0.17), me = i === w.sel, over = w.over === i, pop = 1 - (1 - t.pop) ** 2, fall = (1 - pop) * -120 - (t.pop < 1 ? Math.abs(Math.sin(t.pop * 9)) * 10 * (1 - t.pop) : 0);
        v3.set((t.x / stage.w * 2 - 1) * stage.w / 2 * unit, (1 - (t.y + fall + t.h * 0.34 - (over ? 5 : 0)) / stage.h * 2) * stage.h / 2 * unit, -D).applyMatrix4(camera.matrixWorld); t.g.position.copy(v3); t.g.quaternion.copy(camera.quaternion); t.g.rotateY(over ? Math.sin(now * 4) * 0.2 : -0.16); t.g.scale.setScalar(k * unit * (over ? 1.12 : 1)); for (const m of t.g.children) { m.castShadow = m.receiveShadow = false; if (m.material === clay) m.userData.boost = me ? 0.12 : over ? 0.9 : 0.62; } });

      // somebody up there
      if (this.visit) { this.visit.t += dt; if (this.visit.t > 7) this.visit = null; } more.visit(this.visit, C, now, dt);

      // the camera
      if (dt || app.quiet) {
        const wide = stage.w / stage.h, seat = app.devices.seats[0], byHand = playing && !app.demo && !app.stand && app.touching !== undefined && !this.robot, up = wide < 1; let tall = up ? clamp(25 / wide, 30, 50) : wide > 1.9 ? 22 : 25; const peak = w.pieces.reduce((m, p) => Math.max(m, p.y + p.h), 0), rest = byHand && app.still > 16 && w.drops > 0 && !this.finale; if (rest && !this.resting) this.before = C.ty; if (!rest && this.resting) C.ty = this.before; this.resting = rest; if (rest) tall = clamp((peak + 7) / 0.8, tall, up ? 100 : 74); const low = tall * 0.947 * (0.5 - (stage.h - layTray().y + 8) / stage.h) - 1.15, high = Math.max(low, H - 3);
        if (this.finale) { this.finale += dt; const k = clamp(this.finale / 5, 0, 1), e = k * k * (3 - 2 * k); room.group.visible = true; C.up = 8 * e; C.gaze = 6 * e; const fit = up ? 30 / wide : 33; C.tall = ease(C.tall, fit, 1.2, dt); C.tx = W / 2; C.ty = H + (app.screen === 'over' ? (up ? -4 : 0.5) : 7); C.x = ease(C.x, C.tx, 1.3, dt); C.y = ease(C.y, C.ty, 1.1, dt); }
        else if (title) { room.group.visible = true; C.tall = up ? 88 : Math.max(67, 112 / wide); C.x = up ? W / 2 : W / 2 - C.tall * wide * 0.215; C.y = up ? 16 : 29.5; }
        else {
          const over = [clamp(w.me.x, 0, W), clamp(w.me.y, 0, H)], p = seat.pointer, edge = 0.2, bottom = up ? 0.72 : 0.7; C.tall = ease(C.tall, tall, rest ? 1.2 : 2.6, dt); const half = C.tall * wide / 2, room2 = Math.max(0, (W + 6) / 2 - half);
          if (rest) { C.ty = low; C.tx = W / 2; } else if (byHand && w.over == null && this.moved) { const sp = 20 * dt; if (p.y < edge) C.ty += sp * (edge - p.y) / edge * 1.4; if (p.y > bottom) C.ty -= sp * Math.min(1, (p.y - bottom) / 0.15); if (room2) { if (p.x < 0.16) C.tx -= sp * (0.16 - p.x) / 0.16; if (p.x > 0.84) C.tx += sp * (p.x - 0.84) / 0.16; } }
          else if (!byHand) { C.ty = over[1] + C.tall * 0.04; C.tx = over[0]; }
          C.ty = clamp(C.ty, low, Math.max(low, Math.min(high, peak + (up ? 0 : 3)))); C.tx = clamp(C.tx, W / 2 - room2, W / 2 + room2); const rate = rest ? 1.2 : byHand ? 7 : 2.2, glide = w.t < 3 && !w.drops ? 1.7 : rate; C.y = ease(C.y, C.ty, glide, dt); C.x = ease(C.x, C.tx, rate, dt); if (!byHand && w.drops === 0) C.ty = low;
        }
        if (Math.abs(seat.pointer.x - 0.5) + Math.abs(seat.pointer.y - 0.5) > 0.02) this.moved = true;
      }
      const sh = (C.shake ?? 0) * app.settings.shake; C.shake = ease(C.shake ?? 0, 0, 9, dt); const sx = Math.sin(now * 71) * sh, sy = Math.cos(now * 83) * sh; C.x += sx; C.y += sy; frame(); C.x -= sx; C.y -= sy;
      key.target.position.set(C.x, C.y, 0); key.position.set(C.x - 14, C.y + 52, 46);
      if (w.finale && !this.finale) this.finale = 0.01;
      this.particles(w, dt); tune.tick(app, world, this); if (dt && !app.quiet) this.watchFingers(app);
      stage.draw(scene, camera);
    },
    /** On glass: hold and drag, and it falls when the finger lifts. The base gives a press for a tap only. */
    watchFingers(app) { const f = [...app.devices.touch.fingers.values()].find((x) => x.role === 'free' || x.role === 'drag'); if (f) this.finger = f; else if (this.finger) { const was = this.finger; this.finger = null; if (app.screen === 'play' && was.far > 12 && !app.demo) { const v = was.y / stage.h; if (v > 0.03) app.devices.seats[0].tap('touch:drop', 'touch'); } } },
    particles(w, dt) {
      if (app.hurrying) return; this.tickle = (this.tickle ?? 0) + dt; if (this.tickle > 0.16) { this.tickle = 0; for (const p of w.pieces) for (const name in p.places) { const fx = MEETINGS[name].fx, x = p.x + p.w / 2, y = p.y + p.h; if (!fx || Math.random() > 0.3) continue; if (Math.abs(y - C.y) > C.tall * 0.7) continue; this.puff(fx, x, y, 1, { wide: p.w * 0.6, vx: 0.8, vy: 1.1, up: 1, long: 2, ...({ smoke: { c: '#d9cfc2', s: 1.3 }, steam: { s: 1.1, c: '#f3efe6' }, crumb: { g: 9, vy: 3, s: 0.6, c: '#e6bd7a', long: 0.9 }, letter: { vx: 7, vy: 1.6, c: '#f6ecd4', long: 2.6 }, snow: {}, puff: { c: '#a8a29a', s: 0.8 }, leaf: { c: '#9ccb62' }, spark: { c: '#ffe7a0', s: 0.7, long: 1.1 } }[fx] ?? {}) }); } if (w.met.snow && w.pieces.some((p) => p.places.snow !== undefined)) for (let i = 0; i < 3; i++) this.puff('snow', C.x + (Math.random() - 0.5) * C.tall * 1.9, C.y + C.tall * 0.55, 1, { vx: 1.4, vy: -2.6, up: 0.8, long: 9, s: 0.8, c: '#f4f7fb' }); if (Math.random() < 0.3) this.puff('mote', C.x + (Math.random() - 0.5) * C.tall * 1.7, C.y + (Math.random() - 0.5) * C.tall, 1, { vx: 0.5, vy: 0.1, up: 0.3, long: 5, s: 0.4, c: '#ffeec8' }); }
      for (const f of this.fx) { f.t += dt; f.vy -= f.g * dt; f.x += (f.vx + (f.kind === 'snow' ? Math.sin(f.t * 1.7 + f.a) * 0.8 : 0)) * dt; f.y += f.vy * dt; f.vx *= 1 - Math.min(1, dt * 0.8); } if (this.fx.length) this.fx = this.fx.filter((f) => f.t < f.long);
      for (const n of this.notes) { n.t += dt; break; } const n = this.notes[0], long = n && (n.short ? 1.3 : this.notes.length > 2 ? 1.5 : 2.9); if (n && n.t > long) this.notes.shift(); this.dim = Math.max(0, (this.dim ?? 0) - dt); this.arrow = Math.max(0, (this.arrow ?? 0) - dt);
    },
    onScreen(screen) { app.root.style.cursor = screen === 'play' ? 'none' : ''; if (screen === 'demo') this.robot = true; else if (screen === 'play') this.robot = !!app.stand; },
    settle(app) { const w = this.world; if (!app.match || !w) { this.draw(null, 1, app, 0); return; } this.robot = true; for (let i = 0; i < 60; i++) { const quiet = app.quiet; app.stage.quiet = true; this.draw(w, 1, app, 0.05); app.stage.quiet = quiet; } this.robot = !!app.stand; if (this.notes[0]) this.notes[0].t = 0.6; },
    hero: () => (moth.group.visible ? { x: M.x, y: M.y, z: moth.group.position.z, r: 1.5 } : null),      // the moth, not what hangs under her
  };
  /** Their own town behind the title, once there is something to see of it: on an upright screen the label hides the lower half. */
  const titleOf = (app) => { const own = townOf(app); if (!show.titled || show.own !== own) { show.own = own; show.titled = JSON.parse(JSON.stringify(own && own.pieces.length > 14 && (app.w > app.h || own.tall > H * 0.45) ? own : titleTown)); } return show.titled; };
  sounds(app.sound); const tune = new Tune(app);
  await tell('Letting the light in', 0.8); print.needsUpdate = true;
  const every = new THREE.Group(); for (const [m, geo] of [[clay, shape('jar', 0, 0).body], [glassMat, shape('jar', 0, 0).glass], [paneMat, shape('jar', 0, 0).glassware], [ghostMat, shape('jar', 0, 0).body], [haloMat, quad], [flameMat, flameGeo], [threadMat, stringGeo]]) { const o = thing(geo, m); o.position.set(20, 20, 0); every.add(o); } scene.add(every); C.y = 20; frame(); await stage.ready(scene, camera); scene.remove(every);
  return show;
}
