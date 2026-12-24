// The show: draws the world and answers its events. It never changes the rules.
import { FACE } from './font.js';
import { Blend, turnTo } from '../../base/index.js';
import { ease } from '../../shelf/camera.js';
import { makeLight } from './light.js';
import { makeShapes } from './shapes.js';
import { buildOrgan } from './organ.js';
import { buildChurch } from './church.js';
import { makeVoice } from './voice.js';
import { PIPES, ROOM, SKY, LOFT, EYE, sunAt } from './place.js';
import { heard, begin as beginWorld } from './rules.js';

export async function make(app, stage, tell) {
  const { THREE, TSL, renderer } = stage, env = app.env, face = '"First Hymn Stencil"';
  await tell('Cutting the stencils', 0.05);
  try { const f = new env.FontFace('First Hymn Stencil', `url(${FACE})`); await f.load(); env.document.fonts.add(f); } catch (e) { env.console?.warn?.(e); }
  app.pane.font = `${face}, serif`;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.04, 90);
  scene.background = new THREE.Color('#0d0a08');
  const L = makeLight(TSL, THREE), S = makeShapes(THREE);
  await tell('Opening box 14 of 40', 0.2);
  const O = buildOrgan(THREE, TSL, scene, L, S, face);
  await tell('Whitewashing the church', 0.45);
  const church = buildChurch(THREE, TSL, scene, L);

  // ---- the sun: one real lamp, through one real hole ----
  const sun = new THREE.DirectionalLight('#ffe9c6', 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 2.2;
  Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9, bottom: -9, near: 1, far: 30 }); scene.add(sun, sun.target);
  const beamU = { t: TSL.uniform(new THREE.Vector2()), power: TSL.uniform(1), clock: TSL.uniform(0) };
  { // the shaft in the dusty air: thin sheets, so that pipes standing in it hide what is behind them
    const { attribute, vec3, positionWorld, cameraPosition, normalize, abs, dot, smoothstep, mx_noise_float } = TSL, g = new THREE.BufferGeometry(), pos = [], nor = [], idx = [], n = 9;
    for (let a = 0; a < 2; a++) for (let i = 0; i < n; i++) { const o = (i + 0.5) / n * 2 - 1, b = pos.length / 3; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(a ? s : o, y, a ? o : s); nor.push(a ? 0 : 1, 0, a ? 1 : 0); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const p = attribute('position', 'vec3'), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const drop = p.y.oneMinus().mul(ROOM.high); m.positionNode = vec3(p.x.mul(SKY.hx).add(SKY.x).add(beamU.t.x.mul(drop)), p.y.mul(ROOM.high), p.z.mul(SKY.hz).add(SKY.z).add(beamU.t.y.mul(drop)));
    const view = normalize(cameraPosition.sub(positionWorld)), flat = attribute('normal', 'vec3'), soft = smoothstep(1.0, 0.72, abs(p.x)).mul(smoothstep(1.0, 0.72, abs(p.z)));
    const smoke = mx_noise_float(positionWorld.mul(vec3(1.3, 0.5, 1.3)).add(vec3(0, beamU.clock.mul(0.05), beamU.clock.mul(0.03)))).mul(0.4).add(0.7);
    m.colorNode = vec3(1, 0.86, 0.64); m.opacityNode = abs(dot(view, flat)).mul(0.024).mul(smoke).mul(soft.mul(0.8).add(0.2)).mul(beamU.power).mul(smoothstep(0, 0.12, p.y));
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o);
  }
  // dust: it hangs in the shaft, and dances over a pipe that shakes
  const MOTES = 340, motes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), (() => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), { uv, smoothstep, length, vec3 } = TSL; m.colorNode = vec3(1.0, 0.9, 0.72); m.opacityNode = smoothstep(0.5, 0.1, length(uv().sub(0.5))).mul(0.6); return m; })(), MOTES);
  motes.frustumCulled = false; motes.renderOrder = 6; scene.add(motes);
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const specks = Array.from({ length: MOTES }, () => ({ u: rnd() * 2 - 1, w: rnd() * 2 - 1, y: rnd(), s: 0.0028 + rnd() ** 3 * 0.007, v: 0.004 + rnd() * 0.01, p: rnd() * 6.28 }));

  // ---- your hand: a brass tuning knife in a blue sleeve ----
  const hand = new THREE.Group(); hand.scale.setScalar(0.74); scene.add(hand);
  { const brass = L.metal({ tone: [0.8, 0.6, 0.3], spots: 0.1, shine: 0.9 }), cloth = L.lit(TSL.vec3(0.13, 0.17, 0.25).mul(TSL.mx_noise_float(TSL.positionLocal.mul(TSL.vec3(180, 60, 180))).mul(0.3).add(1))), skin = L.lit(TSL.vec3(0.5, 0.285, 0.19).mul(TSL.mx_noise_float(TSL.positionLocal.mul(210)).mul(0.12).add(1)).mul(TSL.mx_noise_float(TSL.positionLocal.mul(45)).mul(0.22).add(1))), haft = L.pine({ along: 'y', wide: 9, seams: false, tone: [0.45, 0.24, 0.13] });
    const add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(S.shaded(g), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); hand.add(o); return o; };
    add(new THREE.BoxGeometry(0.02, 0.2, 0.0045), brass, 0, 0.17, 0); add(new THREE.CylinderGeometry(0.0145, 0.0125, 0.0045, 16), brass, 0, 0.272, 0, Math.PI / 2, 0, 0, 1.5, 1, 1.5); add(new THREE.CylinderGeometry(0.0125, 0.015, 0.13, 14), haft, 0, 0.02, 0); add(new THREE.CylinderGeometry(0.0148, 0.0148, 0.016, 14), brass, 0, 0.078, 0);
    for (let i = 0; i < 4; i++) { add(new THREE.CapsuleGeometry(0.0098 - i * 0.0006, 0.03, 4, 10), skin, -0.004, 0.052 - i * 0.0205, 0.0185, 0, 0, Math.PI / 2 + 0.12, 1, 1, 1); add(new THREE.CapsuleGeometry(0.0095 - i * 0.0006, 0.022, 4, 10), skin, -0.021, 0.05 - i * 0.0205, 0.002, Math.PI / 2 - 0.25, 0, 0.1); }
    add(new THREE.CapsuleGeometry(0.0115, 0.036, 4, 10), skin, 0.008, 0.058, -0.017, 0.2, 0, 0.75); add(new THREE.SphereGeometry(0.036, 14, 12), skin, 0.022, 0.012, 0.002, 0, 0, 0.2, 0.8, 1.15, 0.75);
    add(new THREE.CapsuleGeometry(0.024, 0.06, 4, 12), skin, 0.045, -0.045, 0.004, 0, 0, 0.62); add(new THREE.CylinderGeometry(0.036, 0.052, 0.34, 18), cloth, 0.152, -0.196, 0.008, 0, 0, 0.62); add(new THREE.CylinderGeometry(0.0385, 0.0395, 0.045, 18), cloth, 0.062, -0.068, 0.006, 0, 0, 0.62); }

  // ---- marks of your hand on cold metal, and the paper tags tied to sour pipes ----
  const canvas = (w, h, draw) => { const c = env.document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; };
  const palm = canvas(128, 192, (x) => { x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 4; i++) { for (let k = 5; k > 0; k--) { x.globalAlpha = 0.2; x.lineWidth = 15 * (0.6 + k * 0.14); x.beginPath(); x.moveTo(24 + i * 25, 92); x.lineTo(20 + i * 27, 34 - [0, 12, 9, -6][i]); x.stroke(); } } for (let k = 6; k > 0; k--) { x.globalAlpha = 0.18; x.beginPath(); x.ellipse(62, 134, 38 * (0.6 + k * 0.09), 34 * (0.6 + k * 0.09), 0, 0, 7); x.fill(); } });
  const prints = Array.from({ length: 12 }, () => { const u = TSL.uniform(0), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); m.colorNode = TSL.vec3(0.93, 0.95, 0.96).mul(L.room(L.P, L.N).mul(0.75).add(0.2)); m.opacityNode = TSL.texture(palm).r.mul(u); const o = new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, 1, 20, 1, true, -0.95, 1.9), m); o.frustumCulled = false; o.visible = false; scene.add(o); return { o, u, pipe: -1 }; });
  const tagTex = [0, 1].map((ok) => { const t = canvas(96, 160, (x, w, h) => { x.fillStyle = '#e9e2cf'; x.beginPath(); x.moveTo(24, 4); x.lineTo(w - 24, 4); x.lineTo(w - 4, 28); x.lineTo(w - 4, h - 4); x.lineTo(4, h - 4); x.lineTo(4, 28); x.closePath(); x.fill(); x.fillStyle = '#4a3a28'; x.beginPath(); x.arc(w / 2, 20, 6, 0, 7); x.fill(); x.strokeStyle = '#1c1a17'; x.lineCap = 'round'; x.lineWidth = 9; if (ok) { x.beginPath(); x.moveTo(24, 92); x.lineTo(42, 114); x.lineTo(74, 58); x.stroke(); } else { x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(14 + i * 1.7, 88 + Math.sin(i * 0.95) * 17); x.stroke(); } }); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const tagMat = tagTex.map((t) => { const s = TSL.texture(t), m = L.lit(s.rgb, { side: THREE.DoubleSide }); m.opacityNode = s.a; m.alphaTest = 0.5; return m; }), string = L.lit(TSL.vec3(0.7, 0.62, 0.48));
  const tags = Array.from({ length: 18 }, () => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.13), tagMat[0]), a = new THREE.Mesh(S.shaded(new THREE.CylinderGeometry(1.03, 1.03, 0.006, 20, 1, true)), string), b = new THREE.Mesh(S.box, string); g.add(p, a, b); g.visible = false; scene.add(g); return { g, p, a, b, pipe: -1, swing: 0 }; });

  // ---- moving one pipe of the many ----
  const hop = new Map();
  const setPipe = (i, dx = 0, dy = 0) => {
    const p = PIPES[i]; if (p.wood) { const k = pedal.indexOf(i), off = shownOff[i] ?? 0; O.flaps.setMatrixAt(k, O.place(p.x + dx, p.collar - off * 0.004, p.z + p.r * 0.86, p.r * 0.95, 0.34, 0.012)); O.flaps.instanceMatrix.needsUpdate = true; return; }
    const k = metal.indexOf(i), t = p.face > 0 ? 0 : Math.PI, y = p.base + dy, off = shownOff[i] ?? 0;
    O.pipes.foot.setMatrixAt(k, O.place(p.x + dx, y, p.z, p.r, p.foot, p.r, 0, t)); O.pipes.mouth.setMatrixAt(k, O.place(p.x + dx, y + p.foot, p.z, p.r, p.r, p.r, 0, t)); O.pipes.body.setMatrixAt(k, O.place(p.x + dx, y + p.foot + p.r * 3.2, p.z, p.r, p.long - p.r * 3.2, p.r, 0, t));
    O.pipes.cap.setMatrixAt(k, O.place(p.x + dx, y + p.foot + p.long - 0.015, p.z, p.r * 0.96, 1, p.r * 0.96)); O.pipes.collar.setMatrixAt(k, O.place(p.x + dx, y + p.foot + p.long - 0.07 - off * 0.0024, p.z, p.r * 1.09, 0.085, p.r * 1.09));
    for (const m of Object.values(O.pipes)) m.instanceMatrix.needsUpdate = true;
  };
  const metal = PIPES.map((p, i) => i).filter((i) => !PIPES[i].wood), pedal = PIPES.map((p, i) => i).filter((i) => PIPES[i].wood), shownOff = {};
  const voice = makeVoice(app);

  const blend = new Blend(), A = { reach: 0, jab: 0, jabDir: 1, bob: 0, walk: 0, focus: -1, at: new THREE.Vector3(), phase: 0, hymn: 0, eye: null, swayX: 0, swayY: 0, lastYaw: 0 };
  app.first = { A, voice, trace: { list: [], phase: 0, next: 0 } };                 // what the screens draw from
  const T = app.first.trace, still = beginWorld({ rng: Object.assign(() => 0.5, { range: (a, b) => (a + b) / 2, chance: () => true, pick: (l) => l[l.length >> 1], shuffle: (l) => l }), n: {} });
  const look = new THREE.Vector3(), v = new THREE.Vector3(), w2 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const offer = (name, words) => { const s = app.devices.seats[0]; if ((s.offers.get(name) ?? null) !== words) s.offer(name, words); };

  function lightAt(t, day) {
    const s = sunAt(t, day); beamU.t.value.set(s.tx, s.tz); beamU.power.value = s.power; L.U.sun.value.set(s.cx, 0.9, s.cz); L.U.power.value = s.power; L.U.late.value = Math.min(1, t / day) ** 1.5;
    sun.intensity = 7 * s.power; sun.target.position.set(0, 4, 0); const d = 11; sun.position.set(-s.tx * d, 4 + d, -s.tz * d); sun.color.setRGB(1, 0.9 - 0.06 * L.U.late.value, 0.75 - 0.16 * L.U.late.value);
    church.fill(Math.max(0, (t / day - 0.52) / 0.46)); return s;
  }
  function dust(s, world, now, cam) {
    const shake = world.focus >= 0 && world.hears ? PIPES[world.focus] : null, stuck = world.stuck ? PIPES[world.stuck.pipe] : null;
    q.copy(cam.quaternion);
    specks.forEach((d, i) => {
      let x, y, z, size = d.s;
      const who = i < 26 ? shake : i < 70 ? stuck : null;
      if (who) { const my = who.wood ? LOFT + 0.45 : who.base + who.foot + who.r * 1.6, life = (now * (0.5 + d.v * 60) + d.p) % 1, puff = who === stuck ? 1 : Math.min(1, (world.hears?.beat ?? 0) / 3); size *= (1 - life) * (who === stuck ? 3 : 1.2 * puff); x = who.x + d.u * who.r * (0.8 + life * 2.2); y = my + life * 0.16 + Math.abs(d.w) * 0.02; z = who.z + who.face * (who.r * 0.9 + life * 0.13); }
      else { y = ((d.y - now * d.v * 0.4) % 1 + 1) % 1 * ROOM.high; const drop = ROOM.high - y; x = SKY.x + d.u * SKY.hx * 0.95 + s.tx * drop + Math.sin(now * 0.21 + d.p) * 0.09; z = SKY.z + d.w * SKY.hz * 0.95 + s.tz * drop + Math.cos(now * 0.17 + d.p * 2) * 0.09; size *= s.power * (0.75 + 0.5 * Math.sin(now * 1.3 + d.p * 3)); }
      motes.setMatrixAt(i, m4.compose(v.set(x, y, z), q, w2.set(size, size, size)));
    });
    motes.instanceMatrix.needsUpdate = true;
  }
  function marks(world, now) {
    // hand marks: the twelve warmest
    const warm = world.pipes.map((p, i) => [p.hand, i]).filter(([h]) => h > 0.45).sort((a, b) => b[0] - a[0]).slice(0, prints.length);
    prints.forEach((m, k) => { const e = warm[k]; m.o.visible = !!e; if (!e) return; const p = PIPES[e[1]], tall = p.wood ? 0.24 : Math.min(0.21, p.long * 0.6); m.u.value = Math.min(0.85, e[0] / 5.5); m.o.scale.set(p.r, tall, p.r); if (p.wood) m.o.scale.set(p.r * 0.95, tall, p.r * 0.952); m.o.rotation.y = p.face > 0 ? 0 : Math.PI; m.o.position.set(p.x, p.wood ? p.collar - 0.32 : Math.min(p.base + p.foot + p.long - 0.13 - tall / 2, 1.62), p.z); });
    const tied = world.pipes.map((p, i) => i).filter((i) => world.pipes[i].found && world.pipes[i].out).slice(0, tags.length);
    tags.forEach((t, k) => { const i = tied[k]; t.g.visible = i !== undefined; if (i === undefined) { t.pipe = -1; return; } const p = PIPES[i], s = world.pipes[i]; if (t.pipe !== i) { t.pipe = i; t.swing = 0.6; } t.p.material = tagMat[s.proved ? 1 : 0];
      const top = p.base + p.foot + p.long, y = p.wood ? LOFT + 1.02 : Math.max(p.base + p.foot + p.r * 3.3 + 0.03, Math.min(1.42, top - 0.3)); t.g.position.set(p.x, y, p.z); t.g.rotation.y = p.face > 0 ? 0 : Math.PI; t.a.scale.set(p.r, 1, p.r); t.a.visible = !p.wood;
      t.swing *= 0.985; const a = Math.sin(now * 5 + i) * 0.28 * t.swing + Math.sin(now * 0.9 + i) * 0.03, z = p.r * 1.03 + 0.012; t.b.scale.set(0.003, 0.05, 0.003); t.b.position.set(0, -0.025, z); t.p.position.set(Math.sin(a) * 0.09, -0.05 - 0.062 * Math.cos(a), z + 0.004); t.p.rotation.set(-0.1, 0, a); });
  }
  function eyes(cam, yaw, pitch) { cam.rotation.set(pitch, -yaw, 0, 'YXZ'); }
  function knife(world, dt, now, cam) {
    const f = world.focus, reach = f >= 0 ? 1 : 0; A.reach = ease(A.reach, reach, 0.09, dt); A.jab = Math.max(0, A.jab - dt * 6.5);
    cam.updateMatrixWorld(); const side = cam.aspect < 0.8 ? 0.6 : 1;
    v.set(0.21 * side, -0.27, -0.48).applyMatrix4(cam.matrixWorld);                                   // at rest, low on the right
    q.setFromEuler(new THREE.Euler(-0.35, -0.45, 0.42)); q.premultiply(cam.quaternion);
    if (f >= 0) { const p = PIPES[f]; w2.set(p.x, Math.min(p.collar, p.wood ? p.collar : cam.position.y + 0.42), p.z); const d = w2.sub(cam.position); const len = d.length(); d.multiplyScalar(Math.min(0.62, len * 0.55) / len).add(cam.position); const r = v.clone().set(0.1 * side, -0.215, 0.03).applyQuaternion(cam.quaternion); d.add(r); v.lerp(d, A.reach * 0.86); }
    const jab = Math.sin(Math.min(1, A.jab) * Math.PI); v.y += jab * 0.035 * -A.jabDir; v.addScaledVector(look.set(0, 0, -1).applyQuaternion(cam.quaternion), jab * 0.05);
    v.addScaledVector(look.set(1, 0, 0).applyQuaternion(cam.quaternion), A.swayX); v.y += A.swayY + Math.sin(A.walk * 6.2) * 0.004 * A.bob;
    if (!A.hand) A.hand = v.clone(); A.hand.copy(v); hand.position.copy(A.hand);
    hand.quaternion.slerp(q.multiply(m4q.setFromAxisAngle(up, 0).premultiply(tilt.setFromAxisAngle(look.set(1, 0, 0), -0.25 * A.reach - jab * 0.35 * A.jabDir))), 1); hand.visible = !A.hymn;
  }
  const m4q = new THREE.Quaternion(), tilt = new THREE.Quaternion();

  function draw(world, alpha, app2, dt) {
    const now = (A.now = (A.now ?? 0) + dt), over = app.screen === 'over', title = !world; beamU.clock.value = now;
    const W = world ?? still, day = app.numbers.day, t = world ? app.match.ctx.t : day * 0.19, s = lightAt(over ? day : t, day);
    camera.fov = camera.aspect < 0.8 ? 76 : 60; if (!over && camera.view?.enabled) camera.clearViewOffset(); camera.updateProjectionMatrix();
    O.breathe(now); O.heat(W.box);
    for (const [i, h] of hop) { h.t += dt; if (h.t > h.long) { hop.delete(i); setPipe(i); } }
    if (title) {                                            // the title looks along the front passage from by the crates, and breathes
      const k = Math.sin(now * 0.11); const tall = camera.aspect < 0.8; camera.position.set(-0.55 + k * 0.05, 1.46, 4.02); camera.rotation.set(tall ? -0.12 : 0.1, (tall ? 0.62 : 0.74) + k * 0.012, 0, 'YXZ'); hand.visible = false;
      L.U.focus.value.w = 0;
    } else if (over) {                                      // the hymn: you stand at the front pipes and look down the church
      A.hymn = Math.min(1, A.hymn + dt * 0.5); const k = A.hymn * A.hymn * (3 - 2 * A.hymn); hand.visible = false;
      camera.position.lerpVectors(A.end ?? camera.position, look.set(0.2156, 1.7, 4.36), k); q.setFromEuler(new THREE.Euler(-0.13, Math.PI, 0, 'YXZ')); camera.quaternion.slerpQuaternions(A.endQ ?? camera.quaternion, q, k); L.U.focus.value.w = 0;
      const W0 = stage.w, H0 = stage.h, up = W0 < H0; camera.setViewOffset(W0, H0, up ? 0 : -W0 * (H0 < 520 ? 0.27 : 0.22) * k, up ? H0 * 0.31 * k : 0, W0, H0);   // the church stands in the part the page leaves free
    } else {
      const me = W.me, at = blend.at('me', alpha) ?? [me.x, me.y, me.z, me.yaw, me.pitch], v2 = Math.hypot(me.vx, me.vz);
      A.bob = ease(A.bob, Math.min(1, v2 / 2.5), 0.1, dt); A.walk += v2 * dt; A.eyeY = A.eyeY === undefined ? at[1] : ease(A.eyeY, at[1], 0.07, dt);
      camera.position.set(at[0], A.eyeY + EYE + Math.sin(A.walk * 8.7) * 0.011 * A.bob * (app.settings.shake ?? 1), at[2]); eyes(camera, at[3], at[4]);
      const dy = Math.atan2(Math.sin(at[3] - A.lastYaw), Math.cos(at[3] - A.lastYaw)); A.lastYaw = at[3]; A.swayX = ease(A.swayX, Math.max(-0.03, Math.min(0.03, -dy * 0.35)), 0.08, dt);
      A.end = (A.end ?? new THREE.Vector3()).copy(camera.position); A.endQ = (A.endQ ?? new THREE.Quaternion()).copy(camera.quaternion);
      const f = W.focus; if (f !== A.focus) { if (A.focus >= 0) setPipe(A.focus); A.focus = f; }
      if (f >= 0) { const p = PIPES[f]; L.U.focus.value.set(p.x, p.z, p.r, ease(L.U.focus.value.w, 1, 0.06, dt)); } else L.U.focus.value.w = ease(L.U.focus.value.w, 0, 0.06, dt);
      // a pipe that is out quivers at the very rate it shakes
      const beat = W.hears?.beat ?? 0; T.phase += beat * dt; const j = hop.get(f);
      if (f >= 0) { shownOff[f] = ease(shownOff[f] ?? 0, W.pipes[f].off, 0.03, dt); setPipe(f, Math.sin(T.phase * Math.PI * 2) * 0.0022 * Math.min(1, beat / 0.7), j ? Math.abs(Math.sin(j.t * 22)) * 0.012 * (1 - j.t / j.long) : 0); }
      if (W.stuck && W.stuck.pipe !== f) setPipe(W.stuck.pipe, Math.sin(now * 71) * 0.0035, Math.abs(Math.sin(now * 13)) * 0.004); A.stuck = W.stuck?.pipe ?? A.stuck;
      if (!W.stuck && A.stuck !== undefined) { setPipe(A.stuck); A.stuck = undefined; }
      // the pencil line: one point every fortieth of a second
      T.next -= dt; while (T.next <= 0) { T.next += 1 / 40; const cents = f >= 0 ? heard(W, f) : 0; T.list.push(f < 0 ? null : W.stuck ? (Math.random() - 0.5) * 1.6 : Math.sin(T.phase * Math.PI * 2) * Math.min(1, beat / 0.55) * Math.min(1, 0.45 + Math.abs(cents) / 16) + (Math.random() - 0.5) * 0.05); if (T.list.length > 160) T.list.shift(); }
      knife(W, dt, now, camera);
      const playing = app.screen === 'play' && !app.demo; offer('sharp', playing && f >= 0 ? 'Sharper' : null); offer('flat', playing && f >= 0 ? 'Flatter' : null); offer('use', playing && W.offer ? (W.offer === 'free' ? 'Free it' : 'Go down') : null);
    }
    marks(W, now); dust(s, W, now, camera); voice.frame(app, W, dt, title, over);
    stage.draw(scene, camera);
  }
  await tell('Letting the wind in', 0.7);
  lightAt(170, 480); camera.position.set(-1, 1.5, 4); camera.rotation.set(0.1, 0.44, 0, 'YXZ'); prints[0].o.visible = tags[0].g.visible = true;
  await stage.ready(scene, camera);
  return {
    begin(world) { blend.clear(); A.eyeY = undefined; A.hymn = 0; A.focus = -1; A.jab = 0; A.stuck = undefined; T.list.length = 0; hop.clear(); PIPES.forEach((p, i) => { shownOff[i] = world.pipes[i].off; setPipe(i); }); voice.begin(world); },
    stepped(world, first) { const m = world.me, was = blend.now.get('me'), yaw = was && !first ? turnTo(was[3], m.yaw) : m.yaw; blend.keep('me', [m.x, m.y, m.z, yaw, m.pitch], first); },
    on: {
      tap(e) { A.jab = 1; A.jabDir = e.dir; hop.set(e.pipe, { t: 0, long: 0.16 }); app.devices.seats[0].rumble(0.15, 0.45, 40); },
      speak() { app.devices.seats[0].rumble(0, 0.12, 30); },
      freed(e) { hop.set(e.pipe, { t: 0, long: 0.5 }); app.devices.seats[0].rumble(0.5, 0.3, 160); },
      stuck() { app.devices.seats[0].rumble(0.25, 0.6, 260); },
      true() { app.devices.seats[0].rumble(0.1, 0.35, 220); },
      six() { if (!app.demo) voice.hymn(app.match.world); },
    },
    draw,
    /** For pictures: everything that slides or settles is where it ends up. */
    settle() {
      app.slide = { screen: app.screen, k: 1 }; A.hymn = app.screen === 'over' ? 1 : 0; A.reach = app.match?.world.focus >= 0 ? 1 : 0; const w = app.match?.world; if (!w) return;
      app.first.show = w.focus >= 0 ? 1 : 0; T.list.length = 0; for (let i = 0; i < 160 && w.focus >= 0; i++) { T.phase += (w.hears?.beat ?? 0) / 40; T.list.push(w.stuck ? Math.sin(i * 12.9) : Math.sin(T.phase * Math.PI * 2) * Math.min(1, (w.hears?.beat ?? 0) / 0.55) * Math.min(1, 0.45 + Math.abs(heard(w, w.focus)) / 16)); }
      if (w.line) w.line.left = Math.min(w.line.left, 4);
    },
  };
}
