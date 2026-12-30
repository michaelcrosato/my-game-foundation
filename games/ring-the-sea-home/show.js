// Draws the harbour, the swallow and the sea, and answers what happens. Decides nothing.
import { face } from './type/paytone-one-400.js';
import { placeOf, seaAt, clamp } from './places.js';
import { makeSky, HOURS } from './sky.js';
import { makeLand } from './land.js';
import { kit } from './things.js';
import { makeBird } from './bird.js';
import { makeSounds } from './sounds.js';
import { ramp, thin } from './ramp.js';
import { best } from './screens.js';
import { ease, easeAngle, Shake } from '../../shelf/camera.js';

export async function make(app, stage, tell) {
  const { THREE, TSL, renderer } = stage, { Fn, vec2, vec3, vec4, float, uniform, uv, length, texture, attribute, positionWorld, cameraPosition, normalize, exp, mix, fract, sin, color, fog, abs } = TSL, smoothstep = ramp(TSL);
  await app.pane.useFace(face); await tell('Letting the sea out', 0.1);
  const phone = Math.min(app.w, app.h) < 520, sounds = makeSounds(app);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.2, 5000);
  await tell('Piling up clouds', 0.25);
  const sky = makeSky(stage), U = sky.U, land = makeLand(stage, sky, phone || app.settings.mirror === 'soft'), K = kit(stage, sky); scene.add(sky.dome, land.mesh, land.target);
  scene.fogNode = fog(sky.air(normalize(positionWorld.sub(cameraPosition))), float(1).sub(exp(length(positionWorld.sub(cameraPosition)).mul(U.haze).negate())));
  const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#888', 1); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 420 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12; scene.add(sun, sun.target, hemi);
  await tell('Teaching a swallow to fold', 0.4);
  const bird = makeBird(stage, K, U); scene.add(...bird.objects);

  // ---- bells ----
  const [frameG, bellG] = K.buoy(), yellow = new THREE.Color('#ffd012'), pale = new THREE.Color('#d9efe9'), bells = [];
  const soft = Fn(() => { const r = length(uv().sub(0.5)).mul(2); return smoothstep(1, 0, r).pow(2.2); })();
  for (let i = 0; i < 12; i++) {
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }); m.color = yellow.clone(); m.maskNode = thin(TSL, 2, 6.5); m.maskShadowNode = TSL.bool(true); const glow = uniform(1); m.emissiveNode = color('#ffb400').mul(glow).mul(U.lamps.mul(0.55).add(0.1));
    const all = new THREE.Group(), frame = new THREE.Mesh(frameG, m), bell = new THREE.Mesh(bellG, K.loose); frame.castShadow = bell.castShadow = true; const pivot = new THREE.Group(); pivot.position.y = 5.4; bell.position.y = -5.4; pivot.add(bell);
    const hm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); hm.colorNode = color('#ffcf4a'); const see = uniform(0); hm.opacityNode = soft.mul(see); const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hm); halo.renderOrder = 6;
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 5), K.fixedRope ??= new THREE.MeshStandardNodeMaterial({ color: '#3b3128' }));
    all.add(frame, pivot); all.rotation.order = 'YXZ'; scene.add(all, halo, rope); bells.push({ all, frame, pivot, m, glow, halo, see, rope, swing: 0, t: 0, rung: 0, up: 0, rise: 0 });
  }
  const glass = new THREE.MeshStandardNodeMaterial({ color: '#1fbf8f', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.86 }); glass.emissiveNode = color('#17a67c').mul(0.45);
  const floats = Array.from({ length: 3 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), glass); a.castShadow = true; g.add(a); const net = new THREE.MeshStandardNodeMaterial({ color: '#e8d8ae' }); for (const [x, z] of [[0, 0], [1.57, 0], [1.57, 1.05], [1.57, 2.1]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.045, 5, 24), net); t.rotation.set(x, 0, z); g.add(t); } scene.add(g); return g; });

  // ---- warm wind: ribbons that climb ----
  const windM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); windM.colorNode = vec3(1, 1, 1);
  windM.opacityNode = smoothstep(0.55, 1, sin(uv().y.mul(26).sub(U.time.mul(5)).add(uv().x.mul(0.6))).mul(0.5).add(0.5)).mul(smoothstep(0, 0.12, uv().y)).mul(smoothstep(1, 0.7, uv().y)).mul(smoothstep(5, 26, length(positionWorld.sub(cameraPosition)))).mul(0.8);
  const helix = new THREE.BufferGeometry(); { const p = [], q = [], ix = [], n = 90; for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) { const v = i / n, a = k * 1.571 + v * 9, r = 0.62 + 0.34 * Math.sin(v * 5 + k), b = p.length / 3; for (const s of [-1, 1]) { p.push(Math.cos(a) * r, v + s * 0.0036, Math.sin(a) * r); q.push(k, v); } if (i < n) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } helix.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); helix.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); helix.setIndex(ix); }
  const winds = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(helix, windM); m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
  // the lighthouse's arms
  const beamM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); beamM.colorNode = color('#ffe2a0'); beamM.opacityNode = smoothstep(1, 0, uv().y.oneMinus()).pow(2.4).mul(0.2);
  const beams = new THREE.Group(); for (const s of [0, Math.PI]) { const g = new THREE.CylinderGeometry(1.2, 17, 230, 20, 1, true); g.translate(0, -115, 0); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, beamM); m.rotation.y = s; m.renderOrder = 6; beams.add(m); } scene.add(beams);

  // ---- bits in the air: spray, sparks, feathers; and streaks of wind ----
  const MANY = 420, bitM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }); bitM.opacityNode = smoothstep(1, 0.55, length(uv().sub(0.5)).mul(2)).mul(0.85);
  const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bitM, MANY); bits.frustumCulled = false; bits.renderOrder = 6; bits.setColorAt(0, new THREE.Color('#fff')); const pool = Array.from({ length: MANY }, () => ({ life: 0, all: 1 })); let next = 0; scene.add(bits);
  const puff = (x, y, z, vx, vy, vz, size, life, tint, heavy = 14) => { const p = pool[next = (next + 1) % MANY]; Object.assign(p, { x, y, z, vx, vy, vz, size, life, all: life, heavy }); bits.setColorAt(next, tint); bits.instanceColor.needsUpdate = true; };
  const WHITE = new THREE.Color('#ffffff'), GOLD = new THREE.Color('#ffd84a'), INKY = new THREE.Color('#23458c'), SANDY = new THREE.Color('#d9c08e'), GREEN = new THREE.Color('#6bf0c0'), WATER = new THREE.Color('#5fd8f2'), PALE = new THREE.Color('#d6f7ff');
  const streakM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), streakSee = uniform(0); streakM.opacityNode = smoothstep(0.5, 0, abs(uv().y.sub(0.5))).mul(smoothstep(0.5, 0.1, abs(uv().x.sub(0.5)))).mul(streakSee);
  const streaks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), streakM, 46); streaks.frustumCulled = false; streaks.renderOrder = 5; const lines = Array.from({ length: 46 }, () => ({ x: 0, y: -999, z: 0 })); scene.add(streaks);
  const rings = Array.from({ length: 9 }, () => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), a = uniform(0); const r = length(uv().sub(0.5)).mul(2); m.opacityNode = smoothstep(0.78, 0.93, r).mul(smoothstep(1, 0.95, r)).mul(a); const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.rotation.x = -Math.PI / 2; q.visible = false; q.renderOrder = 3; scene.add(q); return { q, a, m, t: 9, to: 1 }; }); let ringAt = 0;
  const ripple = (x, y, z, to, tint = WHITE, long = 1.1) => { const r = rings[ringAt = (ringAt + 1) % rings.length]; r.q.position.set(x, y + 0.09 + ringAt * 0.004, z); r.m.color.copy(tint); r.t = 0; r.to = to; r.long = long; };
  const spotM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), spotSee = uniform(0.4); spotM.colorNode = color('#0b1a38'); spotM.opacityNode = soft.mul(spotSee); const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), spotM); spot.rotation.x = -Math.PI / 2; spot.renderOrder = 2; scene.add(spot);
  const ghostM = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); ghostM.colorNode = vec3(1, 1, 1); ghostM.opacityNode = float(0.34); const ghost = new THREE.Mesh(bird.objects[1].geometry, ghostM); ghost.scale.setScalar(1.35); ghost.rotation.order = 'YXZ'; ghost.visible = false; ghost.renderOrder = 5; scene.add(ghost);

  // ---- the name, standing in the sand ----
  const sign = new THREE.Group(); { const c = app.env.document.createElement('canvas'); c.width = 2048; c.height = 900; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; const line = (w, y, wide) => { let px = 460; g.font = app.pane.face(px); px *= wide / g.measureText(w).width; g.font = app.pane.face(px); g.fillText(w, 1024, y); }; line('Ring the', 400, 1500); line('Sea Home', 868, 1990);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const geo = new THREE.PlaneGeometry(41, 18); for (let i = 0; i < 9; i++) { const m = new THREE.MeshStandardNodeMaterial({ map: t, alphaTest: 0.5, color: i === 0 ? '#fff7e6' : '#1a4c8f', roughness: 0.7, side: THREE.DoubleSide }); if (i === 0) m.emissiveNode = color('#fff0cc').mul(1.15); const q = new THREE.Mesh(geo, m); q.position.set(0, 9.0, -i * 0.21); q.castShadow = i % 4 === 0; sign.add(q); }
    const C = new K.Clay(); for (const x of [-17.5, -9, -1, 8, 16.5]) { C.pipe([[x, -3, -1.9], [x, 15.6, -1.9]], 0.2, '#5b4434', 6); C.pipe([[x, 11, -1.9], [x, -1, -7]], 0.16, '#5b4434', 6); } C.pipe([[-18.5, 9.3, -1.9], [18, 9.3, -1.9]], 0.16, '#5b4434', 6); const legs = new THREE.Mesh(C.done(), K.fixed); legs.castShadow = true; sign.add(legs); scene.add(sign); }

  // ---- places ----
  const built = []; let here = -1, P = null, set = null, hour = HOURS[0];
  const goTo = (i) => {
    if (here === i) return; if (set) scene.remove(set.group); here = i; P = placeOf(i); set = built[i] ??= K.place(P); scene.add(set.group); land.place(P); hour = sky.set(i);
    sun.color.set(hour.sunlight); sun.intensity = hour.sunPower; hemi.color.set(hour.above); hemi.groundColor.set(hour.below); hemi.intensity = hour.skyPower; renderer.toneMappingExposure = hour.bright;
    winds.forEach((m, k) => { const L = P.lifts[k]; m.visible = !!L; if (L) { const y = P.ground(L.x, L.z); m.position.set(L.x, y, L.z); m.scale.set(L.r, L.h - y + 6, L.r); } });
    const lamp = P.props.find((p) => p.kind === 'light'); beams.visible = !!lamp; if (lamp) beams.position.set(lamp.x, lamp.y + lamp.h * 0.965, lamp.z);
    bells.forEach((b, k) => { const q = P.bells[k]; b.all.visible = b.halo.visible = !!q; b.rope.visible = q?.kind === 'hang'; if (!q) return; const s = q.kind === 'hang' ? 0.72 : 1; b.all.scale.setScalar(s); b.lie = q.kind === 'buoy' ? 0.26 + (k % 3) * 0.06 : 0; b.all.rotation.set(0, k * 1.9, 0); });
    floats.forEach((f, k) => { const q = P.floats[k]; f.visible = !!q; if (q) f.position.set(q.x, q.y, q.z); });
  };

  // ---- the camera ----
  const cam = { yaw: 0, pitch: 0, roll: 0, stretch: 0, v: 27, side: 0, cut: true, orbit: 0, x: 0, y: 0, z: 0 }, shake = new Shake(), eye = new THREE.Vector3(), aim = new THREE.Vector3();
  const floorAt = (sea, x, z) => Math.max(P.ground(x, z), seaAt(sea, x, z));
  const lens = (deg) => { const a = stage.w / stage.h, wide = a < 1 ? 2 * Math.atan(Math.tan(deg * 0.4 * Math.PI / 180) / a) * 180 / Math.PI : deg; const f = Math.min(a < 1 ? 92 : 100, wide); if (Math.abs(f - camera.fov) > 0.05) { camera.fov = f; camera.updateProjectionMatrix(); } };
  const follow = (b, sea, dt, slowly) => {
    if (cam.cut) Object.assign(cam, { yaw: b.yaw, pitch: b.pitch, roll: 0, v: b.v, side: 0, stretch: 0 });
    cam.yaw = easeAngle(cam.yaw, b.yaw, slowly ? 0.7 : 0.105, dt); cam.pitch = ease(cam.pitch, b.pitch, 0.14, dt); cam.roll = ease(cam.roll, b.bank * 0.3, 0.09, dt); cam.v = ease(cam.v, b.v, 0.28, dt); cam.side = ease(cam.side, b.turn, 0.16, dt); cam.cut = false;
    cam.stretch = (b.v - cam.v) * 0.07; const tall = stage.w < stage.h, back = (tall ? 8.2 : 6.6) + punch * 1.6 + clamp((b.v - 24) / 40) * 1.6 + cam.stretch + (slowly ? 7 : 0), cp = Math.cos(cam.pitch * 0.82), sp = Math.sin(cam.pitch * 0.82), fx = Math.sin(cam.yaw) * cp, fz = -Math.cos(cam.yaw) * cp, rx = Math.cos(cam.yaw), rz = Math.sin(cam.yaw);
    eye.set(b.x - fx * back - rx * cam.side * 0.5, b.y - sp * back + (slowly ? 5 : 2.55) * (1 - 0.35 * Math.abs(sp)), b.z - fz * back - rz * cam.side * 0.5);
    for (const s of P.solids) { if (s.r < 1.2) continue; const x = eye.x - s.m[0], y = eye.y - s.m[1], z = eye.z - s.m[2]; if (x * x + y * y + z * z > (s.big + 3) ** 2) continue; const ax = s.b[0] - s.a[0], ay = s.b[1] - s.a[1], az = s.b[2] - s.a[2], k = clamp(((eye.x - s.a[0]) * ax + (eye.y - s.a[1]) * ay + (eye.z - s.a[2]) * az) / (ax * ax + ay * ay + az * az || 1)), nx = eye.x - s.a[0] - ax * k, ny = eye.y - s.a[1] - ay * k, nz = eye.z - s.a[2] - az * k, l = Math.hypot(nx, ny, nz) || 1, gap = l - s.r * 1.08 - 0.8; if (gap < 0) { eye.x -= nx / l * gap; eye.y -= ny / l * gap; eye.z -= nz / l * gap; } }
    eye.y = Math.max(eye.y, floorAt(sea, eye.x, eye.z) + 0.95, sea.tide + 0.9);
    const ahead = 13, q = shake.at(dt, app.settings.shake ?? 1); aim.set(b.x + Math.sin(cam.yaw + cam.side * 0.17) * cp * ahead, b.y + sp * ahead + 0.75, b.z - Math.cos(cam.yaw + cam.side * 0.17) * cp * ahead);
    camera.position.copy(eye); camera.position.x += q.x * 0.4; camera.position.y += q.y * 0.4; camera.up.set(0, 1, 0); camera.lookAt(aim); camera.rotateZ(-cam.roll + q.turn);
    lens(63 + clamp((cam.v - 27) / 36) * 21 + b.kick * 3 + punch * 11);
  };

  // ---- what the last steps were, to draw between them ----
  const keep = ['x', 'y', 'z', 'yaw', 'pitch', 'bank', 'fold', 'v', 'whip', 'skim', 'kick', 'turn', 'high', 'tumble', 'lift', 'swoop', 'tow'], was = {}, is = {}, b = { floor: 0 };
  let trace = [], old = null, dream = 0, punch = 0, drip = 0, clock = 0, seaNow = { tide: -0.95, on: false, z: 0, high: 0, after: 0 }, spray = 0;
  const seaOf = (s) => ({ ...s, rings: [] });
  const M = new THREE.Matrix4(), S3 = new THREE.Vector3(), V3 = new THREE.Vector3(), Q4 = new THREE.Quaternion(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const quiet = () => { for (const p of pool) p.life = 0; for (const r of rings) r.t = 9; for (const l of lines) l.y = -999; shake.left = 0; punch = 0; };
  const pan = (e) => clamp(((e.x - b.x) * Math.cos(b.yaw) + (e.z - b.z) * Math.sin(b.yaw)) / 20, -0.7, 0.7);

  const show = {
    get trace() { return trace; }, camera, scene, bird, land,
    setting(id, value) { if (id === 'mirror') land.reflector.resolutionScale = value === 'soft' || phone ? 0.3 : 0.55; },
    begin(w) { goTo(w.place); trace = []; old = best(app, w.place)?.trace ?? null; cam.cut = true; quiet(); Object.assign(was, w.b); Object.assign(is, w.b); for (const q of bells) Object.assign(q, { swing: 0, t: 9, up: 0, rise: 0, rung: 0 }); for (const f of set.floaters) f.up = 0; for (const m of bird.mates) m.on = false; Object.assign(b, w.b, { floor: 0 }); bird.join(w.birds, b); bird.settle(b); },
    stepped(w, first) { for (const k of keep) { was[k] = first ? w.b[k] : is[k]; is[k] = w.b[k]; } if (!w.over && !app.hurrying && trace.length < 9000 && Math.round(w.time * 60) % 6 === 0) trace.push(Math.round(w.b.x * 8), Math.round(w.b.y * 8), Math.round(w.b.z * 8), Math.round(w.b.yaw * 50), Math.round(w.b.bank * 50)); },
    on: {
      bell(e) { const q = bells[e.i]; q.swing = 1.1 + 0.5 * e.close; q.t = 0; if (app.hurrying) { q.rung = 1; return; } const s = app.match?.world; bird.join(s?.birds ?? 0, e); for (let i = 0; i < 22; i++) { const a = i * 2.4, k = 4 + (i % 5) * 2; puff(e.x, e.y, e.z, Math.sin(a) * k, 3 + (i % 4) * 2.4, Math.cos(a) * k, 0.34, 0.8 + (i % 3) * 0.2, i % 3 ? GOLD : WHITE, 9); } const f = floorAt(seaNow, e.x, e.z); ripple(e.x, f, e.z, 17, GOLD, 1);
        // the water leaps up in a crown round the bell, as high as what she brought, and the wave runs out from under it
        const big = e.wave ? 0.12 : 0.25 + 0.75 * e.power, n = Math.round(18 + 62 * big), up = 6 + 13 * big; for (let i = 0; i < n; i++) { const a = i * 2.39996, k = 3 + (i % 7) * (0.8 + 1.2 * big), j = 0.55 + (i % 5) * 0.13; puff(e.x + Math.sin(a) * 1.6, f + 0.3, e.z + Math.cos(a) * 1.6, Math.sin(a) * k, up * j, Math.cos(a) * k, 0.3 + 0.34 * big * j, 0.9 + 0.5 * big + (i % 4) * 0.12, i % 3 ? PALE : WATER, 15); }
        // a bell she only just passed: the water leaps across to it
        if (e.far > 5) for (let i = 0; i < 64; i++) { const k = i / 64, j = (o) => Math.sin(i * 12.9898 + o) * (0.12 + 0.5 * Math.sin(k * 3.14)); puff(b.x + (e.x - b.x) * k + j(0), b.y + (e.y - b.y) * k + Math.sin(k * 3.14) * 1.4 + j(2), b.z + (e.z - b.z) * k + j(4), (e.x - b.x) * 0.9 + j(6) * 4, 3 + j(8) * 4, (e.z - b.z) * 0.9 + j(1) * 4, 0.13 + 0.2 * Math.abs(Math.sin(i * 7.7)) * (1.2 - k), 0.4 + 0.2 * Math.abs(Math.sin(i * 3.1)), i % 3 ? WATER : WHITE, 9); }
        if (!e.wave) { punch = Math.max(punch, big); shake.hit(0.22 + 0.5 * big); app.devices.seats[0].rumble(0.25 + 0.6 * big, 0.55, 110 + 260 * big); } else { shake.hit(0.2); app.devices.seats[0].rumble(0.3, 0.6, 130); } },
      trick(e) { if (app.hurrying) return; const n = e.kind === 'skim' || e.kind === 'tight' ? 6 : 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, sx = Math.cos(b.yaw), sz = Math.sin(b.yaw); puff(b.x + sx * Math.cos(a) * 1.2, b.y + Math.sin(a), b.z + sz * Math.cos(a) * 1.2, sx * Math.cos(a) * 6 + Math.sin(b.yaw) * b.v * 0.75, Math.sin(a) * 6 + 1, sz * Math.cos(a) * 6 - Math.cos(b.yaw) * b.v * 0.75, 0.17, 0.5, i % 2 ? WATER : PALE, 9); } },
      full() { if (app.hurrying) return; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, sx = Math.cos(b.yaw), sz = Math.sin(b.yaw); puff(b.x, b.y, b.z, sx * Math.cos(a) * 11 + Math.sin(b.yaw) * b.v * 0.9, Math.sin(a) * 11, sz * Math.cos(a) * 11 - Math.cos(b.yaw) * b.v * 0.9, 0.24, 0.6, WHITE, 2); } app.devices.seats[0].rumble(0.15, 0.7, 160); },
      open(e) { if (e.power > 0.3) { shake.hit(0.2 * e.power); app.devices.seats[0].rumble(0.2 + 0.4 * e.power, 0.2, 90); for (const s of [0, 1]) for (let i = 0; i < 9; i++) puff(bird.tip[s].x, bird.tip[s].y, bird.tip[s].z, Math.sin(i * 9) * 4 + Math.sin(b.yaw) * b.v * 0.5, Math.cos(i * 7) * 4, Math.sin(i * 5) * 4 - Math.cos(b.yaw) * b.v * 0.5, 0.11 + 0.012 * i, 0.4, i % 3 ? PALE : WHITE, 2); } },
      skip(e) { if (app.hurrying) return; ripple(e.x, e.y, e.z, 5 + 7 * e.power, WHITE, 0.8); const n = Math.round(8 + 14 * e.power), sx = Math.sin(b.yaw), sz = -Math.cos(b.yaw); for (let i = 0; i < n; i++) { const a = (i / n - 0.5) * 2.6, k = 0.35 + (i % 4) * 0.16; puff(e.x, e.y + 0.1, e.z, (sx * Math.cos(a) - sz * Math.sin(a)) * b.v * k * 0.7, 3 + (i % 5) * 2 * e.power, (sz * Math.cos(a) + sx * Math.sin(a)) * b.v * k * 0.7, 0.24 + 0.2 * e.power, 0.6, e.wet ? WHITE : SANDY); } shake.hit(0.14 + 0.2 * e.power); app.devices.seats[0].rumble(0.3, 0.2, 60); },
      bump(e) { shake.hit(0.75); bird.scatter(11); app.devices.seats[0].rumble(0.9, 0.6, 200); for (let i = 0; i < 12; i++) puff(e.x, e.y, e.z, Math.sin(i * 2.4) * 6, 2 + Math.cos(i * 3) * 3, Math.cos(i * 2.4) * 6, 0.32, 1.1, INKY, 5); bird.join(app.match?.world.birds ?? 0, e); },
      scrape(e) { for (let i = 0; i < 4; i++) puff(e.x, e.y, e.z, Math.sin(i * 2) * 3, 2, Math.cos(i * 2) * 3, 0.18, 0.5, SANDY, 8); },
      float(e) { for (let i = 0; i < 16; i++) puff(e.x, e.y, e.z, Math.sin(i * 2.4) * 7, 3 + (i % 3) * 2, Math.cos(i * 2.4) * 7, 0.3, 0.9, GREEN, 8); app.devices.seats[0].rumble(0.1, 0.6, 90); },
      home() { app.devices.seats[0].rumble(0.4, 0.5, 700); },
    },
    settle(a) { quiet(); cam.cut = true; for (const q of bells) { q.t = 9; q.swing = 0; q.up = q.rung; } if (a.match) { Object.assign(b, is); b.floor = P ? floorAt(seaNow, b.x, b.z) : 0; bird.join(a.match.world.birds, b); } if (set) for (const f of set.floaters) f.up = 0; bird.settle(b); for (let i = 0; i < 40; i++) this.move(a.match?.world ?? null, 1, a, 1 / 60, true); },
    draw(w, alpha, a, dt) { this.move(w, alpha, a, dt, false); renderer.info.autoReset = true; stage.draw(scene, camera); },

    move(w, alpha, a, dt, hush) {
      punch *= Math.exp(-dt * 3.2); const playing = a.screen === 'play', still = !!w && !playing && a.screen !== 'over' && !a.behind, d = still ? 0 : Math.min(dt, 0.05); clock += d; U.time.value = clock;
      if (!w) {                                                 // nobody plays: she circles the name
        goTo(0); dream += d; const t = dream * 0.5 - 0.5, tall0 = stage.w < stage.h, X1 = tall0 ? 14 : 20, Z0 = 214, Z1 = tall0 ? 18 : 13.5, x = Math.sin(t) * X1 - 3, z = Z0 + Math.sin(t * 2 + 1.75) * Z1, x2 = Math.sin(t + 0.01) * X1 - 3, z2 = Z0 + Math.sin(t * 2 + 1.77) * Z1, yaw = Math.atan2(x2 - x, -(z2 - z)); const y = (tall0 ? 11 : 9.6) + Math.cos(t * 2 + 1.75) * -3.6 + Math.max(0, 212 - z) * 0.75, prev = b.yaw ?? yaw, dy = Math.atan2(Math.sin(yaw - prev), Math.cos(yaw - prev)); Object.assign(b, { x, y, z, yaw: prev + dy, pitch: Math.sin(t * 2 + 1.75) * 0.3, bank: clamp((b.bank ?? 0) * 0.94 + clamp(dy / Math.max(d, 0.004) * 0.75, -1, 1) * 0.06, -1.1, 1.1), fold: 0, v: 25, whip: 0, skim: 0, kick: 0, turn: dy / Math.max(d, 0.004), high: 9, tumble: 0, floor: 0, swoop: 0, tow: 0.72 });
        seaNow = { tide: -0.72, on: false, z: 0, high: 0, after: 0 }; if (!bird.mates[25].on) { bird.join(26, b); bird.settle({ ...b, floor: P.ground(b.x, b.z) }); }      // the flock comes back after a play
      } else if (a.screen === 'over' || (w.over && !playing)) {  // the sea is home, and so is she
        seaNow = { ...seaOf(w.sea), z: 900, high: w.sea.after, on: true }; dream += d; const r = 46, t = dream * 0.45, cx = P.start[0] * 0.2, cz = P.wave ? 150 : 40; Object.assign(b, { x: cx + Math.sin(t) * r, z: cz - Math.cos(t) * r, y: 25 + Math.sin(t * 2.1) * 4, yaw: t + Math.PI / 2, pitch: Math.cos(t * 2.1) * 0.2, bank: 0.55, fold: 0, v: 22, whip: 0, skim: 0, kick: 0, turn: 0.45, high: 20, tumble: 0, swoop: 0, tow: 0 }); b.yaw = t + Math.PI / 2;
      } else { for (const k of keep) b[k] = was[k] + (is[k] - was[k]) * alpha; seaNow = w.sea; }
      b.floor = floorAt(seaNow, b.x, b.z); sign.visible = !w && here === 0 && (a.screen === 'title' || a.screen === 'loading'); if (sign.visible) sign.position.set(0, P.ground(0, 204) - 0.4, 204);
      land.sea(seaNow);
      // things the sea lifts
      for (const f of set.floaters) { const p = f.p, s = seaAt(seaNow, p.x, p.z), want = clamp((s - P.ground(p.x, p.z)) / p.floats); f.up = hush ? want : ease(f.up, want, 0.3, d); const k = smoothk(f.up), bob = Math.sin(clock * 1.1 + p.x) * 0.16 * k; f.m.position.y = Math.max(p.y, p.y * (1 - k) + (s - p.floats * 0.72) * k + bob); f.m.rotation.set(Math.sin(clock * 0.9 + p.z) * 0.025 * k, p.turn, p.lean * (1 - k) + Math.sin(clock * 1.3 + p.x) * 0.045 * k); }
      // bells
      for (let i = 0; i < P.bells.length; i++) {
        const q = P.bells[i], n = bells[i], rung = w ? w.rung[i] : 0; n.rung = rung; n.t += d; n.up = ease(n.up, rung, 0.25, d); const s = seaAt(seaNow, q.x, q.z), k = q.kind === 'buoy' ? smoothk(clamp((s - q.g) / 1.6)) : 0, y = q.kind === 'buoy' ? Math.max(q.g, s - 1.1) + 0.05 : q.y - 4.5 * n.all.scale.x, away = Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z);
        n.swing *= Math.exp(-d * 0.75); const calm = (1 - n.up) * (1 - k), tremble = !rung && w ? clamp((34 - away) / 26) * 0.12 : 0, rock = Math.exp(-n.t * 1.3) * (q.kind === 'buoy' ? 0.5 : 0.12);
        n.all.position.set(q.x, y + Math.sin(clock * 1.2 + i) * 0.14 * k, q.z); n.all.rotation.set(n.lie * calm + Math.sin(n.t * 6.5) * rock + Math.sin(clock * 1.1 + i) * 0.05 * k, i * 1.9, n.lie * 0.6 * calm + Math.cos(n.t * 5.2) * rock * 0.6); n.pivot.rotation.x = -n.lie * calm + Math.sin(n.t * 9) * n.swing + Math.sin(clock * 13) * tremble;
        n.m.color.lerpColors(yellow, pale, n.up); n.glow.value = 1 - n.up; const pulse = 0.5 + 0.5 * Math.sin(clock * 3 + i); n.halo.visible = !rung || n.t < 0.6; const aimed = w && w.aim === i ? 1 : 0; n.mark = ease(n.mark ?? 0, aimed, 0.15, d); n.see.value = (rung ? clamp(1 - n.t * 1.8) * 0.75 * clamp((camera.position.distanceTo(n.halo.position) - 6) / 30) : (0.11 + 0.07 * pulse + 0.17 * n.mark) * (1 + hour.lamps * 2.4)); n.halo.position.set(q.x, y + 4.5 * n.all.scale.x, q.z); n.halo.quaternion.copy(camera.quaternion); n.halo.scale.setScalar(rung ? 14 + n.t * 30 : 11 + pulse * 1.5 + Math.min(10, away * 0.03) + 5 * n.mark);
        if (n.rope.visible) { const top = q.top, foot = y + 8.3 * n.all.scale.x; n.rope.position.set(q.x, (top + foot) / 2, q.z); n.rope.scale.set(1, Math.max(0.1, top - foot), 1); }
      }
      P.floats.forEach((q, i) => { const f = floats[i], got = w ? w.floats[i] : 0; f.visible = !got; f.position.y = Math.max(q.y, seaAt(seaNow, q.x, q.z) + 0.3) + Math.sin(clock * 1.6 + i) * 0.12; f.rotation.set(clock * 0.3, clock * 0.5 + i, 0); });
      beams.rotation.y = -clock * 0.5;
      // her
      bird.root.visible = !(w && w.over > 90); bird.draw(b, d, hush ? 0 : 1); U.lamps.value = hour.lamps;
      // the best run so far, a little ahead or behind
      const gi = w && old && playing && !a.demo && a.settings.ghost !== false && !w.over ? w.time * 10 : -1; ghost.visible = false;
      if (gi >= 0) { const k = Math.floor(gi) * 5, u = gi % 1; if (k + 9 < old.length) { const g = (j) => old[k + j] + (old[k + 5 + j] - old[k + j]) * u; ghost.position.set(g(0) / 8, g(1) / 8, g(2) / 8); ghost.rotation.set(0, -g(3) / 50, -g(4) / 50); ghost.visible = ghost.position.distanceTo(camera.position) > 5; } }
      // ---- camera ----
      if (!w) { const tall = stage.w < stage.h, far = tall ? 44 : 33, wide = tall ? 0 : -8.5; dreamCam(wide, far, tall); }
      else if (a.screen === 'over' || (w.over && !playing)) { cam.orbit += d * 0.05; const t = cam.orbit + 0.6 + (P.wave ? 2.4 : 0), r = 105, cx = 0, cz = P.wave ? 130 : 30; camera.position.set(cx + Math.sin(t) * r, 30, cz + Math.cos(t) * r); camera.up.set(0, 1, 0); camera.lookAt(cx, 9, cz); lens(56); }
      else follow(b, seaNow, d, w.over > 0.6);
      sky.dome.position.copy(camera.position);
      // light follows her in steps, so that shadows don't crawl
      const lx = Math.round((w ? b.x + Math.sin(b.yaw) * 26 : 0) / 4) * 4, lz = Math.round((w ? b.z - Math.cos(b.yaw) * 26 : 212) / 4) * 4; sun.target.position.set(lx, 0, lz); sun.position.set(lx + hour.light[0] * 210, hour.light[1] * 210, lz + hour.light[2] * 210); sun.target.updateMatrixWorld();
      const hi = Math.max(0, b.y - b.floor); spot.position.set(b.x, b.floor + 0.05, b.z); spot.scale.setScalar(2.2 + hi * 0.09); spotSee.value = clamp(0.62 - hi * 0.014, 0.1, 0.62); spot.visible = !!w;
      // spray where a wing nearly draws on the water
      if (playing && !hush && b.skim > 0.12) { spray += d * (26 + 50 * b.skim); while (spray > 1) { spray--; const s = Math.sin(clock * 91 + spray) > 0 ? 1 : 0, tp = bird.tip[s], lean = Math.abs(b.bank) > 0.3 ? (b.bank > 0 ? bird.tip[1] : bird.tip[0]) : tp; const wet = b.floor > P.ground(b.x, b.z) + 0.02 || P.ground(b.x, b.z) - seaNow.tide < 0.6; puff(lean.x, b.floor + 0.08, lean.z, Math.sin(clock * 50) * 2.4, 2.4 + 3 * b.skim + Math.sin(clock * 77) * 1.4, Math.cos(clock * 60) * 2.4, 0.17 + 0.14 * b.skim, 0.5, wet ? WHITE : SANDY); } }
      // the more water she has with her the more of it rains off
      if (playing && !hush && b.tow > 0.12) { drip += d * 34 * b.tow; while (drip > 1) { drip--; const a = clock * 57 + drip * 9, r = 1.1 + 0.4 * b.tow; puff(b.x + Math.cos(b.yaw) * Math.cos(a) * r, b.y + Math.sin(a) * r * 0.7, b.z + Math.sin(b.yaw) * Math.cos(a) * r, Math.sin(b.yaw) * b.v * 0.55, 0, -Math.cos(b.yaw) * b.v * 0.55, 0.09 + 0.07 * b.tow, 0.55, a % 2 > 1 ? WATER : PALE, 13); } }
      let n = 0; for (let i = 0; i < MANY; i++) { const p = pool[i]; if (p.life > 0) { p.life -= d; p.vy -= p.heavy * d; p.vx *= 1 - d * 1.4; p.vz *= 1 - d * 1.4; p.x += p.vx * d; p.y += p.vy * d; p.z += p.vz * d; const k = clamp(p.life / p.all); S3.setScalar(p.size * (0.35 + 0.65 * k) * (p.life > 0 ? 1 : 0)); } else S3.setScalar(0); M.compose(V3.set(p.x ?? 0, p.y ?? 0, p.z ?? 0), camera.quaternion, S3); bits.setMatrixAt(i, M); } bits.instanceMatrix.needsUpdate = true;
      for (const r of rings) { r.t += d; const k = r.t / (r.long ?? 1); r.q.visible = k < 1; if (k < 1) { r.q.scale.setScalar(r.to * (1 - (1 - k) ** 2.2) + 0.5); r.a.value = (1 - k) ** 1.4 * 0.8; } }
      // streaks of air: more and longer the faster she goes
      const rush = w && playing ? clamp((b.v - 33) / 26) : 0; streaks.visible = rush > 0.02; streakSee.value = rush * 0.34;
      if (streaks.visible) { X.set(Math.sin(b.yaw) * Math.cos(b.pitch), Math.sin(b.pitch), -Math.cos(b.yaw) * Math.cos(b.pitch)); for (let i = 0; i < lines.length; i++) { const l = lines[i], on = (l.x - eye.x) * X.x + (l.y - eye.y) * X.y + (l.z - eye.z) * X.z; if (on < 2 || on > 90) { const q = clock * 37 + i * 2.4, r = 5 + 15 * Math.abs(Math.sin(q * 1.7)), k = on > 90 || l.y < -900 ? 10 + 70 * Math.abs(Math.sin(q)) : 60 + 25 * Math.abs(Math.sin(q)); l.x = eye.x + X.x * k + Math.sin(q * 3) * r; l.y = eye.y + X.y * k + Math.cos(q * 3) * r * 0.6; l.z = eye.z + X.z * k + Math.cos(q * 5) * r; } V3.set(l.x, l.y, l.z); Z.copy(camera.position).sub(V3); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); M.scale(S3.set(2.5 + 7 * rush, 0.05, 1)); M.setPosition(V3); streaks.setMatrixAt(i, M); } streaks.instanceMatrix.needsUpdate = true; }
      // ---- sound ----
      if (!hush) { const on = playing && !a.demo; a.sound.hold('wind', { gain: on ? 0.03 + clamp((b.v - 18) / 44) ** 1.6 * 0.42 : 0, from: 260 + b.v * 17 + b.fold * 260 }); a.sound.hold('skim', { gain: on ? b.skim * 0.16 : 0, from: 2200 + b.v * 30 }); a.sound.hold('tow', { gain: on ? 0.05 * b.tow + 0.13 * b.tow ** 2 : 0, from: 700 + 1500 * (b.tow ?? 0) }); a.sound.hold('sea', { gain: on && seaNow.on ? 0.1 + clamp(1 - (b.z - seaNow.z) / 160) * 0.5 : 0.03, from: 300 }); sounds.tune(w ? w.count / w.rung.length : 0, playing, here === 3); }
    },
  };
  const smoothk = (v) => v * v * (3 - 2 * v);
  const dreamCam = (wide, far, tall) => { const t = clock * 0.16; camera.position.set(wide + Math.sin(t) * 1.8, P.ground(0, 235) + (tall ? 5.2 : 3.1) + Math.sin(t * 1.4) * 0.35, 204 + far); camera.up.set(0, 1, 0); camera.lookAt(wide * 0.92, tall ? 4.5 : 9.4, 204); lens(tall ? 66 : 58); };
  await tell('Setting out the boats', 0.6); goTo(0); Object.assign(b, { x: 0, y: 14, z: 204, yaw: 0, bank: 0, pitch: 0, fold: 0, v: 25, whip: 0, skim: 0, kick: 0, turn: 0, tumble: 0 }); bird.join(26, b); bird.settle(b); streaks.visible = true;
  show.move(null, 1, app, 1 / 60, true); await tell('Mixing the light', 0.85); await stage.ready(scene, camera);
  return show;
}
