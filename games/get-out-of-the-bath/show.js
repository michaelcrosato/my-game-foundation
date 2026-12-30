// The show: draws the world and answers its events. It never changes the rules.
import { Blend, turnTo } from '../../base/index.js';
import { Shake, ease } from '../../shelf/camera.js';
import { face } from './type/bagel-fat-one-400.js';
import { makePaint } from './paint.js';
import { makeLand } from './land.js';
import { makeHero, makeFoes, makeTubb } from './actors.js';
import { makeFx } from './fx.js';
import { makeSounds } from './sounds.js';
import { ground, floorAt, SOLIDS, VENTS, ARENAS, WASHES, JETS, LAKE, TOP, BOSS, at, pathH } from './place.js';

const eyesOn = { x: 0, y: 0, z: 0 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export async function make(app, stage, tell) {
  const { THREE, renderer } = stage, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.2, 3000);
  await app.pane.useFace(face, 'sans-serif');
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  await tell('Filling the sea', 0.08); const paint = makePaint(stage);
  await tell('Raising the mountain', 0.2); const land = makeLand(stage, scene, paint);
  await tell('Finding your brush', 0.5); const hero = makeHero(stage, scene, paint), muck = makeFoes(stage, scene, paint);
  await tell('Running the bath', 0.62); const tubb = makeTubb(stage, scene, paint);
  await tell('Adding the bubbles', 0.75); const fx = makeFx(stage, scene, paint); makeSounds(app);
  const sun = new THREE.DirectionalLight('#fff', 3), sky = new THREE.HemisphereLight('#fff', '#888', 1.2); scene.add(sun, sun.target, sky); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; let box = 0;
  const shadowBox = (r) => { if (r === box) return; box = r; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix(); };

  const b = new Blend(), shake = new Shake(), cam = { x: 0, y: 0, z: 0, reach: 1, up: 0, fov: 58, cut: true, punch: 0 }, v3 = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), wash = paint.springs.map(() => null);
  const show = { t: 0, s: 0, free: null, land, paint, scene, camera, tubb, hero, fx, words: [], area: null, flash: 0, wipe: 0 };
  const free = (x, y, z, X, Y, Z) => { for (let i = 1; i <= 9; i++) { const k = i / 9, px = x + (X - x) * k, py = y + (Y - y) * k, pz = z + (Z - z) * k; if (ground(px, pz) > py - 0.35) return (i - 1) / 9; for (const o of SOLIDS) if (o.r === undefined && o.top > py - 0.2 && (o.r !== undefined ? Math.hypot(px - o.x, pz - o.z) < o.r + 0.3 : Math.abs(px - o.x) < o.hx + 0.3 && Math.abs(pz - o.z) < o.hz + 0.3)) return Math.max(0.12, (i - 1.2) / 9); } return 1; };
  const say = (text, x, y, z, o = {}) => { show.words = show.words.filter((q) => q.text !== text || Math.hypot(q.x - x, q.z - z) > 4); show.words.push({ text, x, y, z, t: 0, T: 0.9, size: 1, ...o }); if (show.words.length > 14) show.words.shift(); };
  const rumble = (a, c, ms) => app.devices.seats[0].rumble?.(a, c, ms);

  const wonFor = (w) => (!w?.won ? 0 : app.screen === 'over' ? 9 : w.won);
  Object.assign(show, {
    hero: () => { const m = app.match?.world?.me; return m ? { x: m.x, y: m.y + 0.9, z: m.z, r: 0.9 } : null; },
    threats: () => (app.match?.world?.foes ?? []).filter((f) => f.k !== 'b').map((f) => ({ id: f.id, name: f.k, x: f.x, y: f.y + 0.5, z: f.z })),      // b is a bucket
    begin(w) { paint.unscrub(); land.reset(w); b.clear(); fx.clear(); muck.clear(); hero.settle(); tubb.settle(); cam.cut = true; show.words.length = 0; show.area = { t: 0, n: w.area, title: ['The Harbour', 'The Steps', 'The Yellow Gorge', 'The Bath'][w.area] }; show.wipe = 0; show.big = null; paint.springs.forEach((s, i) => { if (!i) return; const done = i <= ARENAS.length && w.fights[i - 1].st === 2; s.value.z = done ? WASHES[i - 1] : 0; s.value.w = 0; wash[i] = null; }); show.s = -w.me.z; },
    stepped(w, first) { const m = w.me; b.keep('me', [m.x, m.y, m.z], first || m.st === 'gone' || show.jumpCut); show.jumpCut = false; b.keep('cam', [w.cam.yaw, w.cam.pitch], first); for (const f of w.foes) b.keep(f.id, [f.x, f.y, f.z], !b.now.has(f.id)); for (const p of w.shots) b.keep(p.id, [p.x, p.y, p.z], !b.now.has(p.id)); if (b.now.size > 400) { const live = new Set(['me', 'cam', ...w.foes.map((f) => f.id), ...w.shots.map((p) => p.id)]); for (const k of b.now.keys()) if (!live.has(k)) b.forget(k); } },
    settle() { fx.clear(); show.words.length = 0; hero.settle(); tubb.settle(); cam.cut = true; shake.left = 0; show.flash = 0; show.wipe = 0; cam.punch = 0; if (show.area) show.area.t = 9; show.big = null; paint.springs.forEach((s, i) => { if (wash[i] !== null) { s.value.z = wash[i].to; s.value.w = 0; wash[i] = null; } }); for (const f of [...land.gates, ...land.jets]) f.userData.h = undefined; const w = app.match?.world; if (w) land.reset(w); show.s = w ? -w.me.z : 0; for (let i = 0; i < 40; i++) ambient(w, 0.1, true); },
    on: {
      jump: (e) => { hero.kick(3.5); fx.foam(e.x, e.y, e.z, 5, 2.4, 0.13); },
      skip: (e) => { fx.crown(e.x, e.y - 0.4, e.z, 3.4); fx.foam(e.x, e.y, e.z, 30, 8, 0.24); say('SKIP!', e.x, e.y + 1.4, e.z, { size: 0.9, color: '#7ffcf2', T: 0.7 }); },
      leap: (e) => { hero.kick(7); fx.foam(e.x, e.y, e.z, 10, 4, 0.18); },
      burst: (e) => { fx.star(e.x, e.y, e.z, 2.6); fx.bubbles(e.x, e.y - 0.4, e.z, 12, 1.1, 0.34); fx.foam(e.x, e.y, e.z, 22, 7, 0.16, '#bff8ff'); shake.hit(0.25); rumble(0.5, 0.6, 90); say('POP!', e.x, e.y + 1.2, e.z, { size: 1, color: '#7ffcf2', T: 0.7 }); },
      clang: (e) => { fx.star(e.x, e.y, e.z, e.soft ? 1.2 : 1.9); if (!e.soft) say('CLANG', e.x, e.y + 1.6, e.z, { size: 0.9, color: '#ffffff', T: 0.6 }); shake.hit(0.18); },
      charge: (e) => fx.foam(e.x, e.y + 0.1, e.z, 14, 4, 0.2, '#55405f'),
      bounce: (e) => { hero.kick(5 + e.level); hero.bristles(9); fx.foam(e.x, e.y, e.z, 10 + e.level * 7, 4 + e.level * 1.6, 0.2); fx.bubbles(e.x, e.y, e.z, 3 + e.level * 3, 1); cam.punch = 0.4 + e.level * 0.25; rumble(0.2 + e.level * 0.15, 0.3, 90); if (e.level > 1) say(e.level === 2 ? 'BOUNCE!' : 'BOUNCE!!', e.x, e.y + 1.4, e.z, { size: 0.8 + e.level * 0.2, color: '#7ffcf2' }); },
      land: (e) => { hero.kick(-clamp(e.v * 0.35, 1, 7)); if (e.v > 8) fx.foam(e.x, e.y, e.z, 7, 2.6, 0.14); },
      dive: () => { hero.kick(4); },
      slam: (e) => { paint.scrub(e.x, e.z, e.r * 0.92); hero.kick(-9); hero.bristles(-14); fx.crown(e.x, e.y, e.z, e.r); fx.foam(e.x, e.y, e.z, 16 + e.fall * 5, 5 + e.fall * 0.9, 0.2 + e.fall * 0.02); fx.bubbles(e.x, e.y, e.z, 4 + e.fall, e.r * 0.5, 0.35); shake.hit(clamp(0.25 + e.fall * 0.07, 0, 0.85)); rumble(clamp(0.3 + e.fall * 0.08, 0, 1), 0.4, 140); },
      swing: () => {},
      whack: (e) => { fx.star(e.x, e.y + 0.7, e.z, (e.k === 'c' ? 2.4 : 1.25) * (0.75 + 0.3 * (e.power ?? 1))); cam.jolt = 1; fx.foam(e.x, e.y + 0.7, e.z, 12, 6, 0.17); if (e.k !== 'b' && e.k !== 'mud') fx.foam(e.x, e.y + 0.7, e.z, 7, 6, 0.2, '#4a2f62'); shake.hit(0.24 * (e.power ?? 1)); rumble(0.55, 0.6, 80); },
      crack: (e) => { fx.foam(e.x, e.y + 1.6, e.z, 10 + e.much * 8, 6, 0.26, '#a9bcc4'); shake.hit(clamp(0.2 + e.much * 0.13, 0, 0.7)); if (e.much > 0.9) say(e.left > 0 ? 'CRACK' : 'TIMBER!', e.x, e.y + 3.4, e.z, { size: 1.1, color: '#ffffff' }); },
      pop: (e) => { const big = e.k === 'c'; if (e.k !== 'b') paint.scrub(e.x, e.z, big ? 5 : 2.5); if (e.k === 'b') { fx.foam(e.x, e.y + 0.4, e.z, 8, 4, 0.14, '#ff8fc0'); return; } fx.foam(e.x, e.y + 0.6, e.z, big ? 44 : 20, big ? 10 : 7, big ? 0.42 : 0.26); fx.foam(e.x, e.y + 0.6, e.z, big ? 20 : 8, big ? 9 : 6, 0.2, '#4a2f62'); fx.bubbles(e.x, e.y + 0.6, e.z, big ? 12 : 5, big ? 1.6 : 0.8, 0.42); },
      plop: (e) => fx.foam(e.x, e.y, e.z, 14, 6, 0.2), knock: (e) => fx.foam(e.x, e.y, e.z, 4, 3, 0.13), splat: (e) => { paint.scrub(e.x, e.z, 1.5, false); fx.foam(e.x, e.y + 0.2, e.z, 14, 5, 0.22, '#3b2550'); }, stomp: (e) => { paint.scrub(e.x, e.z, 3, false); shake.hit(0.4); fx.foam(e.x, e.y, e.z, 20, 7, 0.24, '#55405f'); },
      strike: (e) => { if (e.n < 3) return; show.big = { text: e.n === 3 ? 'THREE IN ONE!' : e.n === 4 ? 'FOUR IN ONE!' : `${e.n} IN ONE!!`, t: 0 }; }, heal: () => { show.healed = 1; },
      rise: (e) => { fx.foam(e.x, e.y, e.z, 12, 4, 0.22, '#3b2550'); }, spit: (e) => fx.foam(e.x, e.y + 1.6, e.z, 6, 3, 0.15, '#a5c21f'),
      hurt: (e) => { shake.hit(0.55); show.flash = 1; fx.foam(e.x, e.y + 1, e.z, 14, 6, 0.2, '#ff6fa8'); rumble(0.9, 0.6, 220); if (e.by === 'hand') say('SPLAT', e.x, e.y + 2, e.z, { size: 1.3, color: '#ff2f86' }); },
      splash: (e) => { fx.foam(e.x, e.y, e.z, 40, 9, 0.3); fx.bubbles(e.x, e.y, e.z, 14, 1.4, 0.4); }, gone: () => { show.wipe = 1; }, back: (e) => { cam.cut = true; show.jumpCut = true; fx.bubbles(e.x, e.y, e.z, 10, 1); },
      dash: (e) => { hero.kick(-3); fx.foam(e.x, e.y + 0.2, e.z, 12, 4, 0.18); }, vent: (e) => { hero.kick(8); fx.foam(e.x, e.y, e.z, 26, 9, 0.24, '#ffffff', 1.5); for (let i = 0; i < 6; i++) fx.steam(e.x, e.y + i * 0.6, e.z, 1.6, 1.4, 0.5, 7); shake.hit(0.2); },
      duck: (e) => { fx.foam(e.x, e.y + 0.5, e.z, 20, 6, 0.16, '#ffe34d'); say(`DUCK ${e.n} OF 12`, e.x, e.y + 1.6, e.z, { size: 1, color: '#ffe34d', T: 1.6 }); },
      spring: (e) => { shake.hit(0.5); fx.foam(e.x, e.y + 1.5, e.z, 70, 13, 0.36); fx.bubbles(e.x, e.y + 1, e.z, 34, 5, 0.5); wash[e.i + 1] = { to: WASHES[e.i], v: 24 }; paint.springs[e.i + 1].value.z = 0.5; paint.springs[e.i + 1].value.w = 1; show.big = { text: ['HOT WATER!', 'HOTTER!', 'RUNNING CLEAR!', 'STEAMING!', 'ALL HOT!'][e.i], t: 0, long: true }; rumble(0.6, 0.8, 400); },
      area: (e) => { show.area = { t: 0, n: e.n, title: e.title }; if (!app.demo) app.seen = Math.max(app.seen ?? 0, e.n); }, boss: () => { show.big = { text: 'TUBB', under: "won't get out of the bath", t: 0, long: true }; if (!app.demo) app.seen = 3; },
      slap: (e) => { shake.hit(0.8); fx.foam(e.x, e.y, e.z, 46, 10, 0.36); fx.crown(e.x, e.y, e.z, 5); rumble(0.8, 0.4, 200); }, bonk: (e) => { tubb.ow(clamp(0.45 + e.much * 0.2, 0, 1.3)); shake.hit(0.2 + e.much * 0.08); fx.foam(e.x, e.y + 0.5, e.z, 14 + e.much * 6, 7, 0.26); say(e.part === 'nose' ? ['BONK', 'HONK', 'OW'][Math.floor(e.x * 7 + e.much * 3) % 3 | 0] ?? 'BONK' : 'OW!', e.x, e.y + (e.part === 'face' ? 5 : 3), e.z, { size: 1.1 + e.much * 0.22, color: '#ffffff', T: 0.8 }); },
      flop: () => { shake.hit(1); fx.foam(0, TOP + 0.5, BOSS.z - 14, 80, 13, 0.4); show.big = { text: 'NOW! HIT HIS NOSE!', t: 0 }; }, stage: (e) => { shake.hit(0.9); show.big = { text: e.n === 1 ? '“FIVE MORE MINUTES!”' : '“I SAID IN A MINUTE!”', t: 0, long: true }; }, up: () => { shake.hit(0.5); },
      sweep: () => shake.hit(0.3), laugh: () => {}, won: () => { shake.hit(1); show.big = { text: '“ALL RIGHT, ALL RIGHT!”', t: 0, long: true }; wash[6] = { to: 210, v: 46 }; paint.springs[6].value.w = 1; paint.springs[6].value.z = 1; fx.foam(0, TOP + 2, BOSS.z - 14, 120, 16, 0.5); },
    },
    draw(w, alpha, app2, dt) {
      const title = app.screen === 'title' || (!w && app.screen !== 'play'), held = app.screen === 'pause' || (w && ['settings', 'controls', 'dev'].includes(app.screen)); if (held) dt = 0;
      show.t += dt; const t = show.t, me = w?.me, [hx, hy, hz] = w ? b.at('me', alpha) ?? [me.x, me.y, me.z] : [-6, 1.9, -6.5];
      show.s = w ? ease(show.s, -hz, cam.cut ? 0.001 : 0.6, dt) : 0; const now = paint.hour(show.free?.s ?? (w?.won ? 400 + 60 * smooth((wonFor(w) - 0.5) / 4) : w?.boss ? 400 : show.s)), U = paint.U;
      paint.springs.forEach((s, i) => { const q = wash[i]; if (!q) return; s.value.z = Math.min(q.to, s.value.z + q.v * dt); s.value.w = clamp((q.to - s.value.z) / 14, 0, 1); if (s.value.z >= q.to) wash[i] = null; });
      land.draw(w, t, dt, title ? 0 : hz); ambient(w, dt);
      if (!show.free) { if (title || !w) titleView(t); else follow(w, alpha, dt, hx, hy, hz); } else { camera.position.set(...show.free.at); camera.lookAt(...show.free.to); if (show.free.fov) camera.fov = show.free.fov; camera.updateProjectionMatrix(); }
      const dist = Math.hypot(camera.position.x, camera.position.z - LAKE.z);
      tubb.draw(w, hx, hy, hz, t, dt, dist, !w?.boss);
      const pose = w ? me : { st: 'free', ground: true, vx: 0, vy: 0, vz: 0, face: 0.25, inv: 0, stun: 0, swing: 0, level: 0 };
      hero.draw(pose, hx, w ? hy : floorAt(hx, hz), hz, t, dt, w ? sees(w, hx, hy, hz) : null, !!w?.won, w && SOLIDS[me.on]?.vx ? { x: SOLIDS[me.on].vx, z: 0 } : null); muck.flash = app.settings.flashes; if (w) muck.draw(w, (f) => b.at(f.id, alpha) ?? [f.x, f.y, f.z], t, dt); else for (const k in muck.inst) muck.inst[k].count = 0;
      let tip = null; if (w && (me.swing || me.st === 'slam')) { hero.end(v3); a3.set(hx, hy + 1, hz).lerp(v3, 0.5); tip = { a: [v3.x, v3.y, v3.z], b: [a3.x, a3.y, a3.z], c: [hx, hy + 1, hz] }; }
      if (w && !held && (me.st === 'dash' || (me.swing && me.swingT < 0.26)) && me.ground) { hero.end(v3); paint.scrub(v3.x, v3.z, me.st === 'dash' ? 1.5 : 1.35); if (me.st === 'dash') paint.scrub(hx, hz, 1.2); }
      if (w && !held && !app.hurrying) for (const f of w.foes) if (f.st === 'ball' && !(w.stop > 0) && Math.random() < dt * 45) { const p = b.at(f.id, alpha); if (p) fx.foam(p[0], p[1] + 0.5, p[2], 1, 1.1, f.k === 'c' ? 0.6 : 0.3, Math.random() < 0.65 ? '#ffffff' : '#4a2f62'); }
      fx.draw(w, camera, dt, t, tip, !!tip, hx, hy, hz); fx.rings(w, t); paint.eye.value.copy(camera.position); if (w && !title) paint.you.value.set(hx, hy + 1, hz); else paint.you.value.copy(camera.position);
      if (w && me.st === 'dash' && Math.random() < 0.8) fx.foam(hx, hy + 0.1, hz, 3, 2.4, 0.2); if (w && !app.hurrying && Math.hypot(me.vx, me.vz) > 6) for (const l of hero.body.landed) fx.foam(l.x, l.y + 0.05, l.z, 2, 1.3, 0.1);
      shadowBox(title ? 60 : w?.boss ? 46 : 34); const tx = title ? 0 : hx, tz = title ? -20 : hz - 8; sun.target.position.set(tx, hy, tz); sun.position.copy(sun.target.position).addScaledVector(U.sun.value, 150); sun.color.copy(now.light); sun.intensity = now.power; sky.color.copy(now.sky); sky.groundColor.copy(now.land); sky.intensity = now.fill;
      land.sky.position.copy(camera.position);
      for (const q of show.words) q.t += dt; show.words = show.words.filter((q) => q.t < q.T); if (show.area) show.area.t += dt; if (show.big) { show.big.t += dt; if (show.big.t > (show.big.long ? 2.4 : 1.3)) show.big = null; } show.flash = Math.max(0, show.flash - dt * 3); show.healed = Math.max(0, (show.healed ?? 0) - dt * 1.5); show.wipe = Math.max(0, show.wipe - dt * 1.35);
      if (!show.dry) stage.draw(scene, camera); cam.cut = false;
      if (!title && app.screen === 'play') app.sound.hold('sea', { gain: 0.05 + 0.1 * clamp(1 - show.s / 130, 0, 1) }); if (app.screen === 'play' && w?.boss) app.sound.hold('lake', { gain: 0.09 });
      app.music?.(w, title, app.screen);
    },
  });
  /** Turns a place in the world into one on the screen, for words that hang there. */
  show.place = (x, y, z) => { v3.set(x, y, z).project(camera); return v3.z > 1 ? null : [(v3.x * 0.5 + 0.5) * app.w, (0.5 - v3.y * 0.5) * app.h]; };

  function titleView(t) {
    const tall = app.h > app.w, k = Math.sin(t * 0.1) * 1.2; camera.fov = tall ? 50 : 33;
    if (tall) { camera.position.set(-9 + k * 0.3, 3, 10); camera.lookAt(-6, 13, -52); } else { camera.position.set(-9 + k * 0.3, 2.9, 8); camera.lookAt(-9 + k * 0.3 - 9.4, 12.6, -52); } if (!tall) camera.setViewOffset(app.w, app.h, 0, 0, app.w, app.h); camera.updateProjectionMatrix();
  }
  /** What you look at: the nearest of them in front of you, or his face. */
  function sees(w, x, y, z) { let best = 11, p = null; for (const f of w.foes) { if (f.k === 'b' || f.st === 'ball') continue; const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz); if (d < best && dx * Math.sin(w.me.face) - dz * Math.cos(w.me.face) > -0.2 * d) { best = d; p = eyesOn; p.x = f.x; p.y = f.y + (f.k === 'c' ? 2.4 : 0.7); p.z = f.z; } } if (!p && w.boss) { p = eyesOn; p.x = 0; p.y = TOP + 14; p.z = LAKE.z; } return p; }
  /** Is something big between you and the camera? Then it looks over the top of it. */
  function blocked(w, x, z, yaw) { const bx = -Math.sin(yaw), bz = Math.cos(yaw), hit = (X, Z, r) => { const k = (X - x) * bx + (Z - z) * bz, s = Math.abs((X - x) * bz - (Z - z) * bx); return k > 0.8 && k < 10.5 && s < r; }; const b = w.boss; return w.foes.some((f) => f.k === 'c' && hit(f.x, f.z, 2.4)) || (b && ['aim', 'fall', 'down', 'spent'].includes(b.st) && b.st !== 'aim' && hit(b.hx, b.hz, 5)); }
  function follow(w, alpha, dt, hx, hy, hz) {
    const me = w.me, [yaw, pitch] = b.at('cam', alpha) ?? [w.cam.yaw, w.cam.pitch], tall = app.h > app.w, cut = cam.cut, d = Math.max(dt, 1e-4);
    cam.x = cut ? hx : ease(cam.x, hx, 0.045, d); cam.z = cut ? hz : ease(cam.z, hz, 0.045, d); const floor = floorAt(hx, hz, hy + 0.3), high = Math.max(0, hy - floor); cam.y = cut ? hy : ease(cam.y, hy, me.ground || me.vy < -8 ? 0.06 : 0.12, d); cam.up = cut ? 0 : ease(cam.up, Math.min(high, 11), 0.14, d);
    const boss = !!w.boss, over = blocked(w, hx, hz, yaw) ? 1 : 0; cam.over = cut ? over : ease(cam.over ?? 0, over, 0.16, d); let many = 0, side = 0, back0 = 0; if (!boss) for (const f of w.foes) if (f.k !== 'b' && f.st !== 'ball' && Math.abs(f.y - hy) < 5) { const q = Math.hypot(f.x - hx, f.z - hz); if (q < 15) { many++; if (q < 9 && (f.x - hx) * Math.sin(yaw) - (f.z - hz) * Math.cos(yaw) < 1) back0++; if (q < 11) side += clamp(((f.x - hx) * Math.cos(yaw) + (f.z - hz) * Math.sin(yaw)) * 0.12, -0.6, 0.6); } }
    // in a fight it stands higher and further off, so that whoever is behind you is in the picture too
    const busy = Math.min(1, many * 0.13 + back0 * 0.3); cam.busy = cut ? busy : ease(cam.busy ?? 0, busy, busy > (cam.busy ?? 0) ? 0.3 : 0.7, d); cam.side = cut ? 0 : ease(cam.side ?? 0, clamp(side, -1.3, 1.3), 0.5, d); cam.jolt = Math.max(0, (cam.jolt ?? 0) - dt * 9);
    const base = pitch + cam.up * 0.032 - (boss ? 0.13 : 0) + cam.over * 0.3 + cam.busy * 0.25 * (1 - clamp((pitch - 0.3) * 2, 0, 1)), back = (boss ? 9.6 : 8.2) + cam.up * 0.34 + (tall ? 2.4 : 0) + cam.busy * 2.4 - cam.jolt * 0.35;
    // a wall behind you: it climbs over the wall. It never comes down onto your back
    { const y0 = cam.y + 1.75; let up = 0, most = -1; for (const q of [0, 0.14, 0.28, 0.44, 0.62, 0.82]) { const a = base + q, c = Math.cos(a), k = free(cam.x, y0, cam.z, cam.x - Math.sin(yaw) * back * c, y0 + 0.9 + Math.sin(a) * back, cam.z + Math.cos(yaw) * back * c); if (k > most + 0.05) { most = k; up = q; } if (k >= 0.99) break; } cam.lift = cut ? up : ease(cam.lift ?? 0, up, up > (cam.lift ?? 0) ? 0.1 : 0.45, d); }
    const p = Math.min(1.25, base + cam.lift), cp = Math.cos(p), fx0 = Math.sin(yaw), fz0 = -Math.cos(yaw);
    const ty = cam.y + 1.75, X = cam.x - fx0 * back * cp, Z = cam.z - fz0 * back * cp; let Y = ty + 0.9 + Math.sin(p) * back + cam.over * 1.7; const open = free(cam.x, ty, cam.z, X, Y, Z); cam.reach = cut ? open : open < cam.reach ? ease(cam.reach, open, 0.05, d) : ease(cam.reach, open, 0.3, d);
    const r = cam.reach, sh = shake.at(dt, app.settings.shake); camera.position.set(cam.x + (X - cam.x) * r, ty + (Y - ty) * r, cam.z + (Z - cam.z) * r); const g = ground(camera.position.x, camera.position.z) + 0.6; if (camera.position.y < g) camera.position.y = g;
    { const l = 7 - cam.busy * 3.4, sx = Math.cos(yaw) * cam.side, sz = Math.sin(yaw) * cam.side; a3.set(cam.x + fx0 * l * cp + sx, ty + 0.7 - Math.sin(p) * l, cam.z + fz0 * l * cp + sz); }
    if (w.won) { const k = smooth((wonFor(w) - 0.4) / 2.6), a = 0.35 + Math.min(9, wonFor(w)) * 0.05; b3.set(Math.sin(a) * 17, TOP + 6, BOSS.z + 16); camera.position.lerp(b3, k); b3.set(0, TOP + 19, LAKE.z); a3.lerp(b3, k); }
    camera.lookAt(a3); camera.position.x += sh.x * 0.8; camera.position.y += sh.y * 0.8; camera.rotateZ(sh.turn);
    cam.punch = Math.max(0, cam.punch - dt * 2.2); const fast = clamp(Math.hypot(me.vx, me.vz) / 9 - 0.9, 0, 1); cam.fov = ease(cam.fov, (tall ? 72 : 58) + (boss ? 6 : 0) + fast * 4 + cam.punch * 7, cut ? 0.001 : 0.09, d); camera.fov = cam.fov; camera.clearViewOffset?.(); camera.updateProjectionMatrix();
  }
  let puff = 0;
  function ambient(w, dt, quick = false) {                 // steam and stray bubbles near where you are
    puff += dt * 9; while (puff > 1) { puff--; const cz = camera.position.z, r = Math.random(); let q = null;
      if (r < 0.45) { const v = VENTS[Math.floor(Math.random() * VENTS.length)], p = at(v.s, v.u); if (Math.abs(p.z - cz) < 60) q = [p.x, floorAt(p.x, p.z) + 0.6, p.z, 1.5, 1.5, 0.35, 5]; }
      else if (r < 0.75) { const d = land.steamAt[Math.floor(Math.random() * land.steamAt.length)]; if (Math.abs(d[2] - cz) < 90) q = [d[0], d[1], d[2], d[3] * 1.6, 4, 0.5, 1.3]; }
      if (cz < -330 && r > 0.6) { const a = Math.random() * 6.28, l = 16 + Math.random() * 22; q = [Math.sin(a) * l, LAKE.y + 1, LAKE.z + Math.cos(a) * l, 5 + Math.random() * 5, 5, 0.3, 1.1]; if (Math.random() < 0.3) fx.bubbles(q[0], q[1], q[2] + 8, 1, 2, 0.8); }
      if (q) fx.steam(...q); if (w && Math.random() < 0.14) fx.bubbles(camera.position.x + (Math.random() - 0.5) * 24, camera.position.y - 1, cz - 8 - Math.random() * 20, 1, 1, 0.3); } void quick;
  }
  await tell('Mixing the colours', 0.86); paint.hour(0);
  camera.position.set(0, 5, 10); camera.lookAt(0, 4, -40); await stage.ready(scene, camera);
  return show;
}
