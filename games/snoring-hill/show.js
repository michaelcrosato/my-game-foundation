// The show: draws the world and answers its events. It never changes the rules.
import { face as bold } from './type/averia-serif-libre-700.js';
import { face as book } from './type/averia-serif-libre-400.js';
import { ease, easeAngle, Shake } from '../../shelf/camera.js';
import { topAt, upAt, snowAt, onHead, fromHead, LEVELS } from './hill.js';
import { ROOM, roomOf } from './rules.js';
import { kit } from './art/geo.js';
import { look } from './art/look.js';
import { bear } from './art/bear.js';
import { land } from './art/land.js';
import { village } from './village.js';
import { sounds } from './sounds.js';
import { hudHit } from './screens.js';
import { keep, saved } from './game.js';
import { picture } from './picture.js';

const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const TALL_YAW = 0.86;
const LONG = 5.2;                                           // one breath, in and out
export async function make(app, stage, tell) {
  const { THREE } = stage, R = stage.renderer; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NeutralToneMapping;
  await tell('Cutting the letters', 0.1); await app.pane.useFace(book, 'serif'); await app.pane.useFace(bold, 'serif');
  const K = kit(THREE), L = look(stage), scene = L.scene; let coat = app.store.read('coat') ?? 0;
  await tell('Letting it snow', 0.25); const G = land(stage, L, K);
  await tell('Brushing the bear', 0.45); let B = bear(stage, L, K, coat); scene.add(B.whole);
  const camera = new THREE.PerspectiveCamera(30, 1.6, 0.5, 400), shake = new Shake(), S = sounds(app);

  // puffs: smoke, breath, powder snow. One mesh for them all
  const N = 260, puffs = Array.from({ length: N }, () => ({ life: 0, long: 1 })), pm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), L.std({ color: '#eef3fa', transparent: true, opacity: 0.2, depthWrite: false, roughness: 1 }), N); pm.frustumCulled = false; let pn = 0;
  const puff = (x, y, z, size, long, head = false, vx = 0, vy = 0.55, vz = 0) => { if (app.hurrying) return; const p = puffs[pn++ % N]; Object.assign(p, { x, y, z, size, long, life: long, vx: vx + (Math.random() - 0.5) * 0.12, vy, vz: vz + (Math.random() - 0.5) * 0.12, r: Math.random() }); };
  scene.add(pm);
  const FN = 420, flakes = Array.from({ length: FN }, () => ({ x: (Math.random() - 0.5) * 64, y: Math.random() * 26, z: (Math.random() - 0.5) * 60, v: 1.2 + Math.random() * 1.3, r: Math.random() * 6 })), fm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 5, 4), new THREE.MeshBasicNodeMaterial({ color: '#ffffff' }), FN); fm.frustumCulled = false; scene.add(fm);
  let V = village(stage, L, K, B, puff);
  // the ring under the pointer, and the ghost of what would stand there
  const ringM = new THREE.MeshBasicNodeMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthTest: false, fog: false }), ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 6, 40).rotateX(Math.PI / 2), ringM); ring.renderOrder = 9; ring.visible = false; scene.add(ring);
  const ghostM = new THREE.MeshBasicNodeMaterial({ color: '#fff3d8', transparent: true, opacity: 0.34, depthWrite: false, fog: false }), ghost = new THREE.Group(), gb = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.96, 1.3).translate(0, 0.48, 0), ghostM), gd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.12).translate(0.3, 0.31, 0.68), new THREE.MeshBasicNodeMaterial({ color: '#8a5a3a', transparent: true, opacity: 0.55, fog: false })); ghost.add(gb, gd); ghost.visible = false; scene.add(ghost);

  // the name, trodden into the snow
  let laid = null; const tread = () => {
    const two = app.w / app.h < 1.05, key = two ? 2 : 1; if (key === laid) return; laid = key; const W = 1024, H = 512, c = app.env.document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const words = two ? ['Snoring', 'Hill'] : ['Snoring Hill'], px = two ? 250 : 176; x.font = `700 ${px}px ${app.pane.font}`; words.forEach((w, i) => { x.save(); x.translate(W / 2, two ? 135 + i * 235 : H / 2); x.scale(1, two ? 1 : 2.1); x.fillText(w, 0, 0); x.restore(); });
    const d = x.getImageData(0, 0, W, H).data, h = new Float32Array(W * H), b = new Float32Array(W * H); for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255;
    for (let k = 0; k < 2; k++) { const q = 3; for (let y = 0; y < H; y++) { let s = 0; for (let i = -q; i < W; i++) { if (i + q < W) s += h[y * W + i + q]; if (i - q - 1 >= 0) s -= h[y * W + i - q - 1]; if (i >= 0) b[y * W + i] = s / (2 * q + 1); } } for (let i = 0; i < W; i++) { let s = 0; for (let y = -q; y < H; y++) { if (y + q < H) s += b[(y + q) * W + i]; if (y - q - 1 >= 0) s -= b[(y - q - 1) * W + i]; if (y >= 0) h[y * W + i] = s / (2 * q + 1); } } }
    const o = L.trodden.image.data; for (let y = 1; y < H - 1; y++) for (let i = 1; i < W - 1; i++) { const a = y * W + i, gx = h[a + 1] - h[a - 1], gy = h[a + W] - h[a - W], s = (gx * 0.9 - gy * 0.7) * 3.2, n = 0.86 + 0.14 * Math.sin(i * 0.31 + Math.sin(y * 0.23) * 3) * Math.sin(y * 0.37 + i * 0.05); o[a * 4] = Math.min(255, Math.max(0, h[a] * 0.62 * n + Math.max(0, s)) * 255); o[a * 4 + 1] = Math.min(255, Math.max(0, -s) * 255); o[a * 4 + 3] = 255; } L.trodden.needsUpdate = true;
    if (two) L.U.box.value.set(20.4, 15.6, 13.6, 10.4); else L.U.box.value.set(-5.7, 11.6, 19, 7.2); L.U.slant.value = two ? TALL_YAW : 0;
  };
  const cam = { yaw: 0, tilt: 0.5, far: 40, x: 1, y: 5, z: 1, pinch: 1 }, st = { t: 0, hour: 0, up: 0, scroll: 0, level: LEVELS[0], flow: 0, twitch: 0, ring: 0, words: 1, gone: 0, stepAt: 0, heave: 0, heaveV: 0 }, seat = app.devices.seats[0], say = { found: null, note: null, no: null };
  const lift = () => B.body.position.y, now_ = () => app.match?.world.clock ?? 0;

  // a place on the glass to a place on the bear
  const o = new THREE.Vector3(), d = new THREE.Vector3();
  seat.project = (u, v) => {
    const hud = app.screen === 'play' ? hudHit(app, u * app.w, v * app.h) : null; if (hud) return { hud };
    camera.updateMatrixWorld(); o.setFromMatrixPosition(camera.matrixWorld); d.set(u * 2 - 1, 1 - v * 2, 0.5).unproject(camera).sub(o).normalize(); const w = app.match?.world, up = lift(); let was = 0;
    for (let s = 4; s < 130; s += 0.3) { const x = o.x + d.x * s, y = o.y + d.y * s - up, z = o.z + d.z * s; if (w) for (const t of w.things) if (t.kind !== 'garden' && t.kind !== 'spring' && Math.abs(x - t.x) < 0.8 && Math.abs(z - t.z) < 0.8 && Math.hypot(x - t.x, z - t.z) < (t.kind === 'tree' ? 0.2 + t.size * 0.12 : 0.78)) { const b = topAt(t.x, t.z); if (y > b + 0.3 && y < b + t.size * 0.98 + (t.kind === 'tree' ? 0 : 0.6) && y > b) return { x: t.x, z: t.z, on: t.id }; }
      if (y < Math.max(topAt(x, z), 0)) { let a = was, b = s; for (let i = 0; i < 7; i++) { const m = (a + b) / 2, yy = o.y + d.y * m - up, h = Math.max(topAt(o.x + d.x * m, o.z + d.z * m), 0); if (yy < h) b = m; else a = m; } return { x: o.x + d.x * b, z: o.z + d.z * b }; } was = s; }
    { const s = (2 - o.y) / Math.min(-0.02, d.y); return { x: Math.max(-40, Math.min(40, o.x + d.x * s)), z: Math.max(-40, Math.min(40, o.z + d.z * s)) }; }
  };
  app.env.addEventListener('mousemove', (e) => { if (app.screen === 'play' && (seat.buttons.get('Mouse2')?.v || seat.buttons.get('Mouse1')?.v)) { seat.turn.drag[0] += e.movementX || 0; seat.turn.drag[1] += e.movementY || 0; } });

  const wind = () => { const p = (st.t % LONG) / LONG; return p < 0.42 ? 0 : Math.sin(((p - 0.42) / 0.58) * Math.PI); }, breath = () => { const p = (st.t % LONG) / LONG; return p < 0.42 ? soft(0, 0.42, p) : 1 - soft(0.42, 1, p); };
  function frame(w, dt) {
    st.t += dt; L.U.clock.value = st.t; const title = !w || w === st.pic;
    if (w && w.coat !== coat) { coat = w.coat; B.whole.removeFromParent(); B = bear(stage, L, K, coat); scene.add(B.whole); V.clear(); V = village(stage, L, K, B, puff); app.store.write('coat', coat); }
    tread();
    // the hour follows the chapters
    const want = w ? Math.min(5, w.chapter + (w.stretch ? soft(1.5, 5.5, w.clock - w.stretch) : 0)) : 0; st.hour = Math.abs(want - st.hour) > 1.2 || app.hurrying ? want : ease(st.hour, want, 0.5, dt); const now = L.hour(st.hour); S.band.hour = Math.round(st.hour); S.band.tick();
    st.level = w ? w.level : LEVELS[0]; const up = w?.wake ? w.clock - w.wake : 0, stand = soft(3.6, 6.6, up); st.up = stand;
    if (w?.walking) st.scroll += dt * 2.3 * soft(6.5, 8.5, up); else if (!w?.wake) st.scroll = 0;
    L.U.scroll.value = st.scroll; G.lay(st.level, st.scroll); G.woods(st.level, st.scroll, now.melt);
    st.words = title ? 1 : ease(st.words, 0, 0.35, dt); L.U.words.value = st.words;
    // he breathes; when he walks he rolls
    const b = breath(), roll = w?.walking ? st.scroll * 0.62 : 0, amp = w?.walking ? soft(6.5, 8.5, up) : 0; st.heaveV += (-st.heave * 90 - st.heaveV * 9) * dt; st.heave += st.heaveV * dt; const puffed = 1 + b * 0.024 * (1 - stand) + st.heave * 0.02, big = w?.stretch ? Math.sin(soft(0.3, 4.2, w.clock - w.stretch) * Math.PI) : 0;
    B.body.position.set(0, stand * 5.4 + Math.abs(Math.sin(roll)) * 0.28 * amp + big * 0.25, 0); B.body.scale.set(1 - b * 0.004, puffed + big * 0.03, 1 + b * 0.006); B.body.rotation.set(Math.sin(roll) * 0.022 * amp, 0, Math.sin(roll * 2) * 0.008 * amp);
    const P = B.pivot; B.turn.position.set(P.x, P.y + stand * 5.6 + Math.abs(Math.sin(roll + 0.6)) * 0.3 * amp + b * 0.1 * (1 - stand) + big * 0.7, P.z); B.turn.rotation.set(0, stand * 0.5 + big * 0.05, big * 0.06 + stand * 0.06 + Math.sin(roll + 0.4) * 0.02 * amp + b * 0.008);
    B.limbs.scale.set(1 - stand * 0.3, Math.max(0.02, 1 - stand), 1 - stand * 0.5); B.limbs.visible = stand < 0.98;
    for (const l of B.legs) { l.visible = stand > 0.02; const u = l.userData, ph = roll + u.ph * Math.PI, s = Math.sin(ph) * amp; l.position.set(u.x, u.y + stand * 5.4 + Math.max(0, Math.cos(ph)) * 0.55 * amp, u.z); l.scale.y = Math.max(0.05, stand); l.rotation.z = -s * 0.2; }
    B.shut.visible = up < 2.6; B.open.visible = up >= 2.6; B.open.scale.y = (st.t % 4.3) < 0.13 ? 0.15 : 1;
    // his breath, out of the snow in front of him
    const w0 = wind(); st.gone -= dt; if (w0 > 0.2 && st.gone < 0) { st.gone = 0.16; const np = B.inner.localToWorld(new THREE.Vector3(0, -0.5, 6.7)), y = Math.max(np.y, snowAt(np.x, np.z, st.level) + 0.1), k = 1 - stand * 0.45; for (const s of [-0.35, 0.35]) puff(np.x + s, y - 0.1, np.z + 0.7, (0.22 + w0 * 0.14) * k, 2.0, false, 0.35 + stand, 0.7 + w0 * 0.5, 0.75 * w0); }
    if (app.screen === 'play' && !app.demo) { app.sound.hold('breath', { gain: 0.02 + w0 * 0.075, from: 260 + w0 * 320 }); const p = (st.t % LONG) / LONG; app.sound.hold('snore', { gain: stand > 0.5 || p > 0.42 ? 0.0 : Math.sin((p / 0.42) * Math.PI) * 0.09, hz: 44 + p * 16 }); }
    if (w?.walking && amp > 0.5 && st.scroll - st.stepAt > 2.53) { st.stepAt = st.scroll; app.sound.play('step', { gain: 0.5 }); shake.hit(0.12); }
    if (w) V.draw(w, dt, st.t, { wind: w0 + amp * 0.6, ring: w.wake ? 1 : 0, land: (t) => { V.kick(t.x, t.z, 0.35 + t.size * 0.13); st.heaveV -= 0.8 + t.size * 0.3; if (!app.hurrying) { for (let i = 0; i < 7; i++) { const a = i * 0.9; puff(t.x + Math.cos(a) * 0.9, topAt(t.x, t.z) + 0.15, t.z + Math.sin(a) * 0.9, 0.17, 0.5, false, Math.cos(a) * 1.4, 0.4, Math.sin(a) * 1.4); } if (t.size > 2) shake.hit(0.05 * t.size); seat.rumble(0.25 + t.size * 0.08, 0.4, 90); } } });
    // puffs and flakes
    const m = frame.m ??= new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(); puffs.forEach((p, i) => { if (p.life <= 0) { pm.setMatrixAt(i, m.makeScale(0, 0, 0)); return; } p.life -= dt; const u = 1 - p.life / p.long; p.x += (p.vx + 0.18 * u) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt; p.vz *= 1 - dt; const s = Math.max(0, p.size * (0.5 + u * 1.5) * Math.min(1, (1 - u) * 2.6)); pm.setMatrixAt(i, m.compose(pv.set(p.x, p.y, p.z), q, sv.setScalar(s))); }); pm.instanceMatrix.needsUpdate = true;
    fm.visible = now.flakes > 0.02; if (fm.visible) { flakes.forEach((f, i) => { f.y -= f.v * dt; if (f.y < 0) f.y += 26; fm.setMatrixAt(i, m.compose(pv.set(f.x + Math.sin(st.t * 0.7 + f.r) * 0.7, f.y, f.z + Math.cos(st.t * 0.5 + f.r) * 0.6), q, sv.setScalar(i / FN < now.flakes && (f.x - camera.position.x) ** 2 + (f.y - camera.position.y) ** 2 + (f.z - camera.position.z) ** 2 > 120 ? 1 : 0))); }); fm.instanceMatrix.needsUpdate = true; }
    // ring and ghost
    const r = w?.ring, show = app.screen === 'play' && w && !r.hud && !w.stretch && !(w.wake && !w.ended) && r.why !== 'Only on the bear'; ring.visible = !!show; ghost.visible = false;
    if (show) {
      const h = w.hold && w.things.find((t) => t.id === w.hold.id), x = h ? h.x : r.x, z = h ? h.z : r.z, n = upAt(x, z), on = h ?? (r.on !== null && w.things.find((t) => t.id === r.on)), s = on ? roomOf(on) : ROOM[w.tool], y = topAt(x, z) + 0.28 + lift(); st.rx = ease(st.rx ?? x, x, 0.02, dt); st.rz = ease(st.rz ?? z, z, 0.02, dt); if (Math.hypot(st.rx - x, st.rz - z) > 4) { st.rx = x; st.rz = z; }
      ring.position.set(st.rx, y, st.rz); ring.quaternion.setFromUnitVectors(pv.set(0, 1, 0), sv.set(n.x, n.y, n.z)); ring.scale.setScalar((s + 0.12) * (1 + Math.sin(st.t * 5) * 0.03 * (r.good.length ? 2 : 1))); ringM.color.set(!r.ok && !h && !(r.on !== null) ? '#e4573a' : r.good.length || (h && r.good.length) ? '#ffc43d' : '#ffffff');
      if (r.ok && !h && r.on === null && w.tool === 'house') { ghost.visible = true; ghost.position.set(x, topAt(x, z) + lift(), z); ghost.rotation.y = r.yaw; }
    }
    // with a stick the pointer can't be seen, so it never strays far from the ring
    if (show && r.pulled > 0.6 && seat.device?.startsWith('pad')) { pv.set(r.x, topAt(r.x, r.z) + lift(), r.z).project(camera); const k = Math.min(1, dt * 14); seat.pointer.x += (pv.x / 2 + 0.5 - seat.pointer.x) * k; seat.pointer.y += (0.5 - pv.y / 2 - seat.pointer.y) * k; }
    // the camera leans over him like someone at a table
    const view = w?.view ?? { yaw: 0, tilt: 0.5, zoom: 1 }, tall = app.w / app.h < 1, wide = Math.max(1, Math.min(1.75, 1.45 / (app.w / app.h))), hold = w?.stretch ? soft(0, 1.5, w.clock - w.stretch) * (1 - soft(4.4, 5.5, w.clock - w.stretch)) : 0; if (app.ui.gestures?.length && app.screen === 'play') for (const g of app.ui.gestures) if (g.kind === 'pinch') cam.pinch = Math.max(0.5, Math.min(1.5, cam.pinch / g.by));
    let yaw = view.yaw, tilt = view.tilt, far = (31 + Math.min(5, (w?.chapter ?? 0)) * 2.1) * view.zoom * wide * cam.pinch, ch = w?.chapter ?? 0, early = Math.max(0, 1 - ch / 2), ty = 6.6 - ch * 0.35, tx = 1.8 - early * 2.2, tz = 1.0 - early * 3.2;
    if (title) { yaw = (tall ? TALL_YAW : 0) + Math.sin(st.t * 0.13) * 0.05; tilt = tall ? 0.5 : 0.43; far = tall ? 66 : 44; tx = tall ? 9.5 : 1.7; ty = tall ? 0.6 : app.pane.place === 'phone-side' ? 7.4 : 6.3; tz = tall ? 6.4 : 6.6; }
    if (hold) { far += 7 * hold; tilt += (0.3 - tilt) * hold * 0.8; ty += 1.5 * hold; yaw *= 1 - hold * 0.7; }
    if (w?.wake && (!w.walking || !w.ended || app.screen === 'over')) { const k = soft(0, 4, up); yaw = yaw * (1 - k) + (0.52 - Math.min(1, up / 30) * 0.5 + (tall ? 0.45 : 0)) * k; tilt = tilt * (1 - k) + 0.2 * k; far = far * (1 - k) + (tall ? 84 : 58) * k; ty = ty * (1 - k) + (4.5 + stand * 6.6) * k; tx = tx * (1 - k) + (tall ? 7.6 : app.screen === 'over' ? -7.5 : 1.6) * k; if (app.screen === 'over' && !tall) far += 6; } else if (w?.walking) ty += 5.4;
    const fast = st.cut || app.hurrying; st.cut = false; cam.yaw = fast ? yaw : easeAngle(cam.yaw, yaw, 0.07, dt); for (const [k, v] of [['tilt', tilt], ['far', far], ['x', tx], ['y', ty], ['z', tz]]) cam[k] = fast ? v : ease(cam[k], v, w && !title && !hold && !w.wake ? 0.09 : 0.35, dt);
    const air = Math.max(0, cam.far - 36); scene.fog.near += air; scene.fog.far += air;
    const sh = shake.at(dt, app.settings.shake), ct = Math.cos(cam.tilt); camera.position.set(cam.x + Math.sin(cam.yaw) * ct * cam.far + sh.x * 0.5, cam.y + Math.sin(cam.tilt) * cam.far + sh.y * 0.5, cam.z + Math.cos(cam.yaw) * ct * cam.far); camera.lookAt(cam.x, cam.y, cam.z); L.sky.position.copy(camera.position);
    // on glass: a finger that rests on the hill builds, one that slides turns the hill
    if (app.screen === 'play') for (const f of app.devices.touch.fingers.values()) if (f.role === 'drag' && f.far < 9 && (app.env.performance.now() - f.t) > 170 && app.devices.touch.fingers.size === 1) app.devices.touch.hold(f, 'build', seat);
    stage.draw(scene, camera);
  }
  await tell('Tucking him in', 0.75); frame(st.pic = picture(coat), 0.016); V.calm(); st.pic = null; await stage.ready(scene, camera);
  return {
    say, stage, camera,
    begin(w) { V.clear(); st.pic = null; st.cut = true; st.level = w.level; st.rx = undefined; say.found = say.note = say.no = null; st.hour = w.chapter; cam.pinch = 1; },
    stepped() {},
    on: {
      floor(e) { V.kick(e.x, e.z, 0.12); if (!app.hurrying && e.fresh) for (let i = 0; i < 5; i++) puff(e.x + Math.cos(i * 1.3) * 0.8, topAt(e.x, e.z) + 0.1, e.z + Math.sin(i * 1.3) * 0.8, 0.13, 0.4, false, Math.cos(i * 1.3), 0.3, Math.sin(i * 1.3)); seat.rumble(0.08, 0.2 + e.size * 0.08, 50); say.built = true; if (e.size >= 3) say.held = true; },
      roof() { keep(app); }, takedown() { keep(app); }, movein(e) { keep(app); say.moved = { id: e.guest, at: now_() }; },
      found(e) { say.found = { what: e.what, at: now_() }; }, no(e) { say.no = { why: e.why, at: now_() }; }, tool() { say.tool = st.t; },
      newtool(e) { say.note = { tool: e.tool, at: now_() }; keep(app); }, stretch(e) { st.heaveV += 4; shake.hit(0.35); say.stretch = st.t; seat.rumble(0.5, 0.3, 700); }, wake() { keep(app); shake.hit(0.2); }, walk() { keep(app); },
    },
    draw(w, alpha, a, dt) { if (!w) { if (!st.pic) { V.clear(); st.pic = saved(app) ?? picture(coat); st.pic.hold = null; st.settled = 3; st.cut = true; } w = st.pic; w.clock += dt; if (st.settled-- > 0) V.calm(); } frame(w, Math.min(dt, 0.05)); },
    settle() { V.calm(); },
    get t() { return st.t; },
    hero: () => { const w = app.match?.world, r = w?.ring; return r ? { x: r.x, y: topAt(r.x, r.z), z: r.z } : null; },
  };
}
