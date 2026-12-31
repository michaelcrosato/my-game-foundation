// The show: draws the hill, everyone on it and the one behind it, and answers what happens. It decides nothing.
import { Flock } from '../../shelf/flock.js';
import { Frame, onPlane, onGlass } from '../../shelf/frame.js';
import { face } from './type/kaisei-decol-700.js';
import { clay } from './clay.js';
import { folk, things } from './folk.js';
import { Ground } from './ground.js';
import { paint, WATERS, ICE, HOURS } from './paint.js';
import { STEP, SIDE, WATER, WAYS, FLOOR } from './hill.js';
import { KIND, BIT, EVENINGS, tray, topOf, waterOf, roofOf, step, under } from './rules.js';
import { sounds } from './sounds.js';
import { showcase } from './showcase.js';
import { trayAt } from './screens.js';

const { sin, cos, PI, abs, min, max, hypot, floor, atan2, exp } = Math, TAU = PI * 2;
const COLDS = [1, 0.96, 0.92, 0.8, 0.7, 0.62, 0.55, 0.47, 0.5, 0.36];
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), h1 = (n) => { const s = sin(n * 127.1 + 3.3) * 43758.5453; return s - floor(s); };
const springy = (t) => (t >= 0.9 ? 1 : 1 - exp(-6.5 * t) * cos(t * 15));

export async function make(app, stage, tell) {
  const { THREE, TSL, renderer } = stage, pane = app.pane;
  await tell('Cutting the wood', 0.15); await pane.useFace(face, 'serif');
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33, 1.6, 1, 140), frame = new Frame(), root = new THREE.Group(); scene.add(root);
  const mat = paint(THREE, TSL), { U } = mat; scene.backgroundNode = mat.sky; const fogA = TSL.uniform(30), fogB = TSL.uniform(74); scene.fogNode = TSL.fog(U.low, TSL.rangeFogFactor(fogA, fogB));
  const sun = new THREE.DirectionalLight('#ffffff', 2), air = new THREE.HemisphereLight('#ffffff', '#444466', 1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3; scene.add(sun, sun.target, air);
  await tell('Digging out the hill', 0.3);
  const lib = showcase(), kit = clay(THREE), shape = things(kit), people = folk(kit), kinds = Object.keys(KIND), propMat = mat.prop(), bearMat = mat.bear();
  const hill = new Ground(THREE, lib.hill), skin = new THREE.Mesh(hill.geo, mat.ground); skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false; root.add(skin);
  const flock = (g, m, n, o = {}) => { const f = new Flock(THREE, g, m, n, { tint: 4, shadow: true, catches: true, ...o }); (o.to ?? root).add(f.mesh); return f; };
  const F = {}; for (const [k, n] of [['yuzu', 60], ['plum', 60], ['bell', 60], ['lamp', 60], ['floor', 150], ['roof', 70], ['link', 90], ['wheel', 60], ['duck', 14], ['bucket', 2], ['spade', 2], ['towel', 64], ['fruit', 64], ['book', 12], ['stone', 900], ['lump', 90], ['grass', 420], ['bloom', 260], ['pine', 70]]) F[k] = flock(shape[k], propMat, n, { shadow: !['grass', 'bloom', 'stone', 'towel', 'fruit', 'book'].includes(k) });
  await tell('Calling everyone in', 0.5);
  const G = {}; for (const k of kinds) G[k] = { awake: flock(people[k].awake, propMat, 16), happy: flock(people[k].happy, propMat, 16), body: flock(people[k].body, propMat, 16) };
  // water: a six-sided lid for each pool, a curtain over each edge
  const hexa = new THREE.CircleGeometry(SIDE * 1.012, 6); hexa.rotateX(-PI / 2); hexa.rotateY(PI / 6); F.water = flock(hexa, mat.water, 130, { shadow: false });
  const curtain = new THREE.PlaneGeometry(SIDE * 1.02, 1, 6, 9); { const p = curtain.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i), x = p.getX(i); p.setXYZ(i, x * (1 - v * 0.12), -(v ** 1.5), -0.05 + 0.2 * v ** 0.55 + 0.02 * cos(x * 16) * v); } curtain.computeVertexNormals(); } F.fall = flock(curtain, mat.fall, 260, { shadow: false });
  const drop = new THREE.SphereGeometry(1, 7, 5); F.drop = flock(drop, mat.spark, 320, { shadow: false, catches: false });
  const card = new THREE.PlaneGeometry(1, 1), steamMat = mat.soft(false), haloMat = mat.soft(true); F.halo = flock(card, haloMat, 240, { shadow: false, catches: false }); F.steam = flock(card, steamMat, 420, { shadow: false, catches: false }); F.flake = flock(card, haloMat, 240, { shadow: false, catches: false, to: scene }); F.halo.mesh.renderOrder = 4; F.steam.mesh.renderOrder = 5; F.flake.mesh.renderOrder = 6;
  const rim = new THREE.RingGeometry(SIDE * 0.86, SIDE * 1.0, 6, 1); rim.rotateX(-PI / 2); rim.rotateY(PI / 6); const mark = new THREE.Mesh(rim, mat.mark); mark.renderOrder = 3; root.add(mark);
  // the big one, and the land behind
  const big = (g, m = bearMat, to = root) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o; }, plainMat = mat.prop(false);
  const body = big(shape.bearBody), headAt = new THREE.Group(); root.add(headAt); headAt.position.set(0, 4.65, -9.3); const head = big(shape.bearHead, bearMat, headAt), lids = { shut: big(shape.lidShut, plainMat, headAt), open: big(shape.lidOpen, plainMat, headAt), glad: big(shape.lidGlad, plainMat, headAt) }, towel = big(shape.bigTowel, plainMat, headAt); body.castShadow = false;
  const land = new THREE.PlaneGeometry(150, 90, 60, 30); land.rotateX(-PI / 2); { const p = land.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 24, d = max(0, -z - 13), side = max(0, abs(x) - 11); p.setXYZ(i, x, -0.42 + (sin(x * 0.4 + 1) + sin(z * 0.5) + sin(x * 0.17 - z * 0.23)) * (0.12 + d * 0.05 + side * 0.03) + max(0, d - 5) * 0.16 + side * 0.05, z); } land.computeVertexNormals(); const n = p.count; land.setAttribute('aux', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 === 1 ? 1 : 0)), 4)); land.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); }
  const plain = new THREE.Mesh(land, mat.ground); plain.receiveShadow = true; scene.add(plain);
  const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-PI / 2), mat.lake); lakeMesh.position.set(0, -1.2, 4); lakeMesh.receiveShadow = true; scene.add(lakeMesh);
  for (let i = 0; i < 64; i++) { const a = h1(i) * TAU, r = 11.5 + h1(i + 60) * 15, x = cos(a) * r * 1.25, z = sin(a) * r * 0.9 - 6; if ((z > 1 && abs(x) < 10) || (z > 6) || (abs(x) < 6.4 && z > -13)) continue; F.pine.put(x, -0.55 + max(0, -z - 18) * 0.12 + max(0, abs(x) - 11) * 0.05, z, a * 3, 0.95 + h1(i + 9) * 0.75, 1 + h1(i + 7) * 0.7, 0.95 + h1(i + 9) * 0.75, 0, 0, 1, 1, 1, 0); } F.pine.end();
  sounds(app);

  // ---- what the show keeps for itself: how far each place is on its way to what the rules say ----
  const n = lib.hill.length, C = WATERS.map((c) => new THREE.Color(c)), icy = new THREE.Color(ICE), bits = [], puffs = [], LAKE = WATERS.map((c) => new THREE.Color(c).lerp(new THREE.Color('#35b9c4'), 0.35)); LAKE[7].set('#62c6d2');
  const S = { w: null, rgb: new Float32Array(n * 3), heat: new Float32Array(n), born: new Float32Array(n).fill(-9), had: Array(n).fill(''), tall: Array(n).fill(0), wait: new Float32Array(n), dirty: 3, static: true, t: 0, hour: { ...HOURS[0] }, key: -1, k: 1, wide: 0, cam: 0, wipe: 0, faces: new Map(), hand: { x: 0, y: 3, z: 0 }, cheer: -9, look: null, shake: 0, eyes: 0, rise: 0, meteor: null, sigh: -9, down: 0.62 };
  const lerpHour = (a, b, k) => { const c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), k), o = {}; for (const f of ['power', 'air', 'stars', 'lamps', 'snow', 'north']) o[f] = mix(a[f], b[f], k); for (const f of ['hue', 'top', 'low', 'up', 'down']) o[f] = c(a[f], b[f]); o.sun = a.sun.map((v, i) => mix(v, b.sun[i], k)); return o; };
  const setHour = (h) => { sun.color.set(h.hue); sun.intensity = h.power; sun.position.set(h.sun[0], h.sun[1], h.sun[2]).normalize().multiplyScalar(26); air.color.set(h.up); air.groundColor.set(h.down); air.intensity = h.air; U.top.value.set(h.top); U.low.value.set(h.low); U.stars.value = h.stars; U.north.value = h.north; U.lamps.value = h.lamps; U.skyLight.value.set(h.up); };

  /** Straight to how things are, with nothing on its way: a new play, or one taken up in the middle. */
  function arrive(w) {
    const fresh = S.w !== w; S.w = w; hill.use(w.hill); S.key = -1; S.faces.clear(); bits.length = puffs.length = 0; S.eyes = w.wake > 5 || w.free ? 1 : 0; S.rise = w.wake > 3 || w.free ? 1 : 0; S.wide = 0; S.cheer = -9;
    for (let i = 0; i < n; i++) { hill.shut[i] = w.open[i] ? 0 : 1; hill.dig[i] = w.what[i] === 'pool' ? 1 : 0; S.had[i] = w.what[i]; S.tall[i] = w.tall[i]; S.born[i] = -9; S.heat[i] = w.code[i] >= 0 ? 1 : 0; const c = w.code[i] < 0 ? icy : C[w.code[i]]; S.rgb.set([c.r, c.g, c.b], i * 3); S.wait[i] = 0; }
    warmth(w, true); S.dirty = 2; S.static = true; frame.cut(); return fresh;
  }
  /** Warmth and coloured light spread from what is hot. */
  const wantWarm = new Float32Array(n), wantLit = new Float32Array(n * 3);
  function warmth(w, now = false) {
    wantWarm.fill(0); wantLit.fill(0); const lampLight = S.hour.lamps ?? 1;
    for (let j = 0; j < n; j++) {
      const wh = w.what[j], hot = wh === 'pool' && w.code[j] >= 0; let r, g, b, k, heat; if (hot) { r = S.rgb[j * 3]; g = S.rgb[j * 3 + 1]; b = S.rgb[j * 3 + 2]; k = 0.62; heat = 0.55; } else if (wh === 'lamp') { r = 1; g = 0.62; b = 0.25; k = 1.15 * lampLight; heat = 0.3; } else if (wh === 'hut') { r = 1; g = 0.6; b = 0.25; k = 0.55 * lampLight; heat = 0.35; } else continue;
      for (let i = 0; i < n; i++) { const dx = w.hill[i].x - w.hill[j].x, dz = w.hill[i].z - w.hill[j].z, d = dx * dx + dz * dz; if (d > 9) continue; const f = exp(-d / 1.3) * k; wantLit[i * 3] += r * f; wantLit[i * 3 + 1] += g * f; wantLit[i * 3 + 2] += b * f; wantWarm[i] += exp(-d / 1.15) * heat; }
    }
    if (now) { hill.warm.set(wantWarm); hill.lit.set(wantLit); }
  }

  const splash = (x, y, z, c, many = 10, up = 2.4) => { if (app.hurrying) return; for (let i = 0; i < many; i++) { const a = (i / many) * TAU + i, v = 0.5 + h1(i + x * 9) * 0.9; bits.push({ x, y, z, vx: cos(a) * v, vy: up * (0.6 + h1(i * 3 + z) * 0.6), vz: sin(a) * v, t: 0, life: 0.75, size: 0.035 + h1(i + 4) * 0.035, c }); } };
  const puff = (x, y, z, size = 0.5, c = [1, 1, 1], a = 0.4, rise = 0.6, long = 1.3) => { if (!app.hurrying) puffs.push({ x, y, z, size, c, a, rise, t: 0, long }); };
  const yOf = (i, w = S.w) => (w.what[i] === 'pool' ? waterOf(w, i) : topOf(w, i)), pan = (x) => clamp((x ?? 0) / 8, -1, 1) * 0.6;
  const colourOf = (code) => { const c = C[max(0, code)]; return [c.r * 0.9 + 0.1, c.g * 0.9 + 0.1, c.b * 0.9 + 0.1]; }, TINT = { yuzu: [1, 0.8, 0.15], plum: [1, 0.5, 0.7], bell: [0.35, 0.55, 1], lamp: [1, 0.75, 0.35], hut: [0.75, 0.5, 0.3], pool: [0.9, 0.95, 1] };
  const S0 = app.sound, note = (name, e, o = {}) => S0.play(name, { pitch: 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][clamp((e.level ?? 3), 0, 7)] / 12), pan: pan(e.x), ...o });
  const say = (id, how, long = 1) => { S.faces.set(id, { how, t: S.t, long }); };

  const show = {
    F, scene, camera, S,
    begin(w) { arrive(w); S.wipe = app.hurrying ? 0 : 1; },
    stepped() {},
    on: {
      build(e) { const y = yOf(e.cell); S.born[e.cell] = S.t; if (e.piece === 'pool') { splash(e.x, y + 0.1, e.z, e.cold ? [0.8, 0.88, 1] : [0.75, 0.95, 1], 9, 2.1); note('dig', e); if (e.cold) S0.play('ice', { pan: pan(e.x) }); } else if (e.piece === 'duck') { splash(e.x, y, e.z, [1, 0.9, 0.4], 8, 1.8); S0.play('quack', { pan: pan(e.x) }); } else { splash(e.x, y + 0.2, e.z, TINT[e.piece], 14, 1.9); note(e.piece === 'hut' ? 'wood' : e.piece === 'lamp' ? 'lamp' : 'plant', e); } app.devices.seats[0].rumble(0.25, 0.1, 60); },
      take(e) { splash(e.x, yOf(e.cell) + 0.1, e.z, TINT[e.piece] ?? [1, 1, 1], 8, 1.6); S0.play('take', { pan: pan(e.x) }); },
      undo(e) { S.born[e.cell] = S.t; S0.play('take', { pan: pan(e.x), pitch: 1.3 }); },
      choose(e) { S0.play('tag', { pitch: 0.9 + 0.07 * tray(S.w).indexOf(e.piece) }); },
      fill(e) { splash(e.x, e.level * STEP, e.z, colourOf(e.code), 4, 1.3); puff(e.x, e.level * STEP + 0.2, e.z, 0.8, [1, 1, 1], 0.4, 0.9, 1.6); note('fill', e); },
      dye(e) { note('dye', e, { gain: 0.5 }); },
      colour(e) { S.meteor = { t: 0, code: e.code }; S0.play('colour', { code: e.code, wait: 0.1 }); },
      hop(e) { if (!app.hurrying) S0.play('hop', { pitch: (KIND[e.kind].big || e.kind === 'hippo' ? 0.7 : 1) * (0.86 + Math.random() * 0.3), gain: 0.7 + Math.random() * 0.5, pan: pan(e.x) }); },
      come(e) { S0.play('come', { kind: e.kind }); },
      found(e) { say(e.id, 'glad', 1); }, lost(e) { say(e.id, 'oh', 1.2); S0.play('oh', { kind: e.kind }); },
      settle(e) {
        const y = e.wet ? waterOf(S.w, e.cell) : roofOf(S.w, e.cell); say(e.id, 'in', 1);
        if (e.wet) { splash(e.x, y, e.z, colourOf(S.w.code[e.cell]), e.first ? 20 : 10, 2.7); puff(e.x, y + 0.5, e.z, 0.9, [1, 0.97, 0.94], 0.5, 1.1, 1.8); note('plop', e); } else { puff(e.x, y + 0.2, e.z, 0.7, [1, 1, 1], 0.5, 0.5, 1); note('wood', e); }
        S0.play('aah', { kind: e.kind, pan: pan(e.x), wait: 0.28, gain: e.first ? 1 : 0.5 }); if (e.first) { app.devices.seats[0].rumble(0.4, 0.3, 140); for (let i = 0; i < 5; i++) puff(e.x + (h1(i) - 0.5) * 0.5, y + 0.6 + i * 0.12, e.z, 0.22, [1, 0.8, 0.5], 0.7, 1.0, 1.1); }
      },
      poke(e) { if (e.what === 'guest') { say(e.id, 'poke', 0.9); S0.play('voice', { kind: e.kind, pan: pan(e.x) }); const g = S.w.guests.find((o) => o.id === e.id); if (g?.state === 'in' && !KIND[g.kind].hut) splash(g.x, g.y, g.z, colourOf(S.w.code[g.cell]), 10, 2.2); return; }
        const y = yOf(e.cell); if (e.what === 'spring') { S.born[e.cell] = S.t; for (let i = 0; i < 4; i++) splash(e.x, y + i * 0.2, e.z, [0.7, 1, 1], 14, 3.4 + i); S0.play('geyser'); puff(e.x, y + 1, e.z, 1.6, [1, 1, 1], 0.6, 1.6, 2); } else if (e.what === 'snow') { splash(e.x, y + 0.1, e.z, [0.92, 0.95, 1], 9, 1.7); S0.play('snow', { pan: pan(e.x) }); } else { S.born[e.cell] = S.t - 0.12; const c = TINT[e.what]; if (c) splash(e.x, y + 0.6, e.z, c, 7, 0.9); else if (e.what === 'pool') splash(e.x, y, e.z, colourOf(S.w.code[e.cell]), 6, 1.6); note(e.what === 'pool' ? 'plop' : 'plant', e, { gain: 0.6 }); } },
      bump(e) { const g = S.w.guests.find((o) => o.id === S.w.who[e.cell]); if (g) say(g.id, 'poke', 0.7); }, plunge(e) { splash(e.x, e.level * STEP, e.z, [1, 1, 1], 7, 1.7); S0.play('plop', { pitch: 1.7, pan: pan(e.x), gain: 0.5 }); },
      rest() { S.sigh = S.t; S.cheer = S.t; S0.play('snore'); S0.play('evening', { wait: 0.4 }); }, thaw() { S.dirty = 2; S0.play('thaw'); },
      gift() { S0.play('gift'); }, spring(e) { for (let i = 0; i < 4; i++) splash(e.x, e.level * STEP + i * 0.2, e.z, [0.7, 1, 1], 16, 4 + i); S0.play('geyser'); puff(e.x, e.level * STEP + 1, e.z, 2, [1, 1, 1], 0.7, 1.6, 2.4); },
      wake() { S.sigh = S.t; S.cheer = S.t; S0.play('snore'); S0.play('wake', { wait: 1.2 }); },
    },
    hero: () => { const w = S.w; return w && app.match ? { ...S.hand } : null; },
    draw(world, alpha, app, dt) { paintAll(world, app, dt); },
    place: null, k: 60,
  };

  // the title has a hill of its own: one that somebody finished most of
  const idle = { point: () => null, stick: () => ({ x: 0, y: 0, len: 0 }), pressed: () => false, down: () => false, device: 'keys' }, mine = { ...lib, free: true, list: [], next: 1e9, wake: -1, rest: 0 }; let rest = 0;
  const bubblesOf = (w) => w.guests.filter((g) => !g.path.length && g.state !== 'in' && g.cell < 0);
  show.bubbles = [];

  function paintAll(world, app, dt) {
    const title = !app.match || app.screen === 'title', w = title ? mine : world ?? mine; if (S.w !== w) arrive(w); S.t += dt; const t = S.t;
    if (title) { rest += dt; while (rest > 1 / 30) { rest -= 1 / 30; step(w, { seats: [idle], n: { hop: 0.27, bear: 17 }, dt: 1 / 30, rng: { chance: () => false, pick: (l) => l[0], int: () => 0 }, say: (name, d) => { if (name === 'plunge' && !app.hurrying) splash(d.x, d.level * STEP, d.z, [1, 1, 1], 7, 1.7); } }); if (rest > 1) rest = 0; } }
    // the hour
    const key = title ? 9 : w.free || w.wake > 2 ? 8 : EVENINGS[w.night].hour; if (S.key < 0 || app.hurrying) { S.key = key; S.from = S.to = HOURS[key]; S.k = 1; } if (key !== S.key) { S.from = S.hour; S.to = HOURS[key]; S.key = key; S.k = 0; }
    if (S.k < 1 || S.set !== S.key) { S.k = min(1, S.k + dt / 4); S.hour = lerpHour(S.from, S.to, ease(S.k)); setHour(S.hour); S.set = S.k < 1 ? -1 : S.key; warmth(w); }
    const cold = title ? 0.62 : w.free || w.wake > 2 ? 0 : COLDS[w.night]; U.cold.value = S.cold === undefined || app.hurrying || S.fresh !== w ? cold : mix(U.cold.value, cold, 1 - exp(-dt * 0.6)); S.cold = U.cold.value; S.fresh = w;
    const over = w.free && !title ? 99 : w.wake; S.rise = clamp((over - 2.2) / 5); U.wake.value = clamp((over - 1) / 5); S.eyes = clamp((over - 6.5) / 0.35);

    // places on their way
    let moving = S.dirty > 0; if (S.dirty > 0) S.dirty--;
    for (let i = 0; i < n; i++) {
      if (S.had[i] !== w.what[i] || S.tall[i] !== w.tall[i]) { S.had[i] = w.what[i]; S.tall[i] = w.tall[i]; if (S.born[i] < t - 0.5) S.born[i] = t; S.static = true; warmth(w); }
      const dig = w.what[i] === 'pool' ? 1 : 0, shut = w.open[i] ? 0 : 1; if (shut < hill.shut[i] && app.hurrying) hill.shut[i] = 0;
      if (abs(hill.dig[i] - dig) > 0.004) { hill.dig[i] = app.hurrying ? dig : mix(hill.dig[i], dig, 1 - exp(-dt * 16)); if (abs(hill.dig[i] - dig) < 0.01) hill.dig[i] = dig; moving = true; }
      if (hill.shut[i] !== shut) { hill.shut[i] = max(shut, hill.shut[i] - dt * (0.9 + h1(i) * 0.9)); moving = true; if (hill.shut[i] === shut) S.static = true; }
      const c = w.code[i] < 0 ? icy : C[w.code[i]], q = app.hurrying ? 1 : 1 - exp(-dt * 6), heat = w.code[i] >= 0 ? 1 : 0; let d = abs(S.heat[i] - heat); S.heat[i] = mix(S.heat[i], heat, q); for (const [k, v] of [[0, c.r], [1, c.g], [2, c.b]]) { d = max(d, abs(S.rgb[i * 3 + k] - v)); S.rgb[i * 3 + k] = mix(S.rgb[i * 3 + k], v, q); } if (d > 0.02 && w.what[i] === 'pool') { S.glowing = true; }
    }
    if (S.glowing) { S.glowing = false; warmth(w); }
    { const q = app.hurrying ? 1 : 1 - exp(-dt * 2.6); let d = 0; for (let i = 0; i < n; i++) { const a = wantWarm[i] - hill.warm[i]; d = max(d, abs(a)); hill.warm[i] += a * q; } for (let i = 0; i < n * 3; i++) { const a = wantLit[i] - hill.lit[i]; d = max(d, abs(a)); hill.lit[i] += a * min(1, q * 1.8); } if (d > 0.012) { moving = true; S.warmed = true; } else if (S.warmed) { S.warmed = false; S.static = true; } }
    if (moving) hill.build();

    camera.fov = pane.place === 'phone-up' ? 36 : 33; look(w, title, dt);
    const yaw = 0, tilt = -S.down, bill = (f, x, y, z, s, r, g, b, a, roll = 0) => f.put(x, y, z, yaw, s, s, s, tilt, roll, r, g, b, a);

    // what stands still, laid again only when something changed
    if (S.static) { S.static = false; laid(w); }
    // what was put down: it drops, bounces and settles
    for (const k of ['yuzu', 'plum', 'bell', 'lamp', 'floor', 'roof', 'link', 'wheel']) F[k].begin();
    for (let i = 0; i < n; i++) {
      const what = w.what[i]; if (!what || what === 'pool') continue; const c = w.hill[i], y = topOf(w, i) - 0.02, age = t - S.born[i], k = app.hurrying ? 1 : springy(age), fly = max(0, 1 - age * 7) * 0.5, turn = (h1(i + 2) - 0.5) * 0.7, sway = sin(t * 1.3 + i * 1.7) * 0.025;
      if (what === 'hut') { const m = w.tall[i], tw = (h1(i) - 0.5) * 0.24; for (let f = 0; f < m; f++) { const top = f === m - 1, s = 1 - f * 0.1, q = top ? k : 1; F.floor.put(c.x, y + f * FLOOR + (top ? fly : 0), c.z, tw, s * 0.92 * (2 - q), s * q * FLOOR / 0.56, s * 0.92 * (2 - q)); } const q = 1 - (m - 1) * 0.1; F.roof.put(c.x, y + m * FLOOR * mix(1, k, 0.4) + fly * 1.6, c.z, tw, q * 0.94, q * 0.86, q * 0.94); }
      else { const o = what === 'lamp' ? lampTint(w, i) : null; F[what].put(c.x, y + fly, c.z, what === 'lamp' ? 0 : turn, 0.86 * (1.6 - 0.6 * k), 0.86 * k, 0.86 * (1.6 - 0.6 * k), 0, what === 'lamp' ? 0 : sway, o ? o[0] : 1, o ? o[1] : 1, o ? o[2] : 1, 0.12); }
    }
    for (const l of S.links) F.link.put(l.x, l.y, l.z, l.turn); for (const l of S.wheels) F.wheel.put(l.x, l.y, l.z, l.turn, 1, 1, 1, 0, -t * 1.6);
    for (const k of ['yuzu', 'plum', 'bell', 'lamp', 'floor', 'roof', 'link', 'wheel']) F[k].end();

    // water
    F.water.begin(); F.fall.begin(); F.steam.begin(); F.halo.begin();
    for (let i = 0; i < n; i++) { if (hill.dig[i] < 0.05) continue; const c = w.hill[i], r = S.rgb[i * 3], g = S.rgb[i * 3 + 1], b = S.rgb[i * 3 + 2], heat = S.heat[i], y = c.level * STEP - WATER - (1 - hill.dig[i]) * 0.2 + heat * 0.012 * sin(t * 1.7 + c.x * 2 + c.z), pearl = w.code[i] === 7 ? 1 : 0;
      F.water.put(c.x, y, c.z, 0, 1, 1, 1, 0, 0, r, g, b, heat + pearl);
      if (heat > 0.3) for (const j of c.n) if (w.what[j] === 'pool' && w.hill[j].level < c.level) { const o = w.hill[j], dx = o.x - c.x, dz = o.z - c.z, H = (c.level - o.level) * STEP; F.fall.put((c.x + o.x) / 2, y, (c.z + o.z) / 2, atan2(dx, dz), 1, H * min(1, heat * 1.2), 1, 0, 0, r, g, b, 1); const l = hypot(dx, dz); for (let f = 0; f < 2; f++) { const p = (t * 0.9 + h1(i * 7 + j + f * 3)) % 1, a = (f - 0.5) * 0.3; bill(F.steam, (c.x + o.x) / 2 + (dx / l) * 0.24 - (dz / l) * a, o.level * STEP - WATER + 0.05 + p * 0.1, (c.z + o.z) / 2 + (dz / l) * 0.24 + (dx / l) * a, 0.2 + p * 0.2, 1, 1, 1, (1 - p) * 0.75); } }
      if (heat > 0.5) for (let f = 0; f < 2; f++) { const p = (t * (0.13 + h1(i + f) * 0.07) + h1(i * 3 + f * 11)) % 1, s = sin(p * PI); bill(F.steam, c.x + (h1(i + f * 5) - 0.5) * 0.7 + p * 0.25 * sin(i), y + 0.12 + p * 1.15, c.z + (h1(i * 2 + f) - 0.5) * 0.5, 0.45 + p * 0.95, mix(1, r, 0.22), mix(1, g, 0.22), mix(1, b, 0.22), s * 0.17, i + p); }
      const near = w.springs.includes(i); if (near) for (let f = 0; f < 5; f++) { const p = (t * 1.1 + f / 5) % 1; bill(F.steam, c.x + sin(f * 2.4) * 0.14, y + 0.05 + sin(p * PI) * 0.42 * (1 + 0.3 * sin(t * 2)), c.z + cos(f * 2.4) * 0.1, 0.16 + p * 0.3, 0.85, 1, 1, 0.75 * (1 - p)); bill(F.steam, c.x + sin(f + t * 0.3) * 0.2, y + 0.5 + p * 1.9, c.z, 0.5 + p * 1.5, 1, 1, 1, 0.2 * sin(p * PI)); }
    }
    for (let i = 0; i < n; i++) { const c = w.hill[i], y = topOf(w, i); if (w.what[i] === 'lamp') { const q = lampTint(w, i); bill(F.halo, c.x, y + 0.62, c.z + 0.15, 1.9 + sin(t * 7 + i) * 0.05, q[0], q[1] * 0.75, q[2] * 0.5, 0.42 * S.hour.lamps); } if (w.what[i] === 'hut') { bill(F.halo, c.x - 0.12, y + 0.3, c.z + 0.42, 1.0, 1, 0.62, 0.25, 0.3 * S.hour.lamps); if ((i * 7) % 3 === 0) for (let f = 0; f < 3; f++) { const p = (t * 0.22 + f / 3) % 1; bill(F.steam, c.x + 0.2 + p * 0.3, y + w.tall[i] * FLOOR + 0.42 + p * 1.1, c.z - 0.1, 0.16 + p * 0.5, 0.9, 0.9, 1, 0.3 * (1 - p)); } } }

    crowd(w, t, dt, title); ducksOf(w, t);
    // the piece in the hand hangs over the place it would go to
    const hand = !title && app.screen === 'play' && w.wake < 0 | w.free && w.cur >= 0 && w.slot < 0, kind = tray(w)[w.pick], ci = w.hill[w.cur], touch = app.devices.seats[0].device === 'touch';
    F.bucket.begin(); F.spade.begin();
    { const o = w.open[w.cur], ty = yOf(w.cur, w) + (w.what[w.cur] === 'hut' ? w.tall[w.cur] * FLOOR + 0.38 : 0), q = 1 - exp(-dt * 22), H = S.hand; H.x = mix(H.x, ci.x, q); H.y = mix(H.y, ty, q); H.z = mix(H.z, ci.z, q); mark.visible = !!hand && !!o; mark.position.set(H.x, max(H.y, w.hill[w.cur].level * STEP) + 0.1, H.z); mark.scale.setScalar(1 + 0.03 * sin(t * 5)); U.markK.value = 0.75 + 0.2 * sin(t * 5);
      const same = w.what[w.cur] === kind && !(kind === 'hut' && w.tall[w.cur] < 3); if (hand && o && !touch && !same) { const y = H.y + 0.75 + 0.05 * sin(t * 3.2), age = t - S.born[w.cur], s = 0.62 * clamp((age - 0.12) * 5); if (kind === 'pool') F.bucket.put(H.x, y, H.z, 0.4, s * 1.35, s * 1.35, s * 1.35, 0.35, sin(t * 2.3) * 0.12, 1, 1, 1, 0.1); else if (kind === 'spade') F.spade.put(H.x, y - 0.1, H.z, 0.3, s * 1.4, s * 1.4, s * 1.4, 0, 0.3, 1, 1, 1, 0.1); else if (kind === 'duck') { F.duck.put(H.x, y, H.z, 0.6, s * 1.5, s * 1.5, s * 1.5, 0, sin(t * 3) * 0.1, 1, 1, 1, 0.1); } else if (kind === 'hut') { F.floor.put(H.x, y, H.z, 0.2, s, s, s, 0, 0, 1, 1, 1, 0.06); F.roof.put(H.x, y + 0.56 * s, H.z, 0.2, s, s, s, 0, 0, 1, 1, 1, 0.06); } else if (F[kind]) F[kind].put(H.x, y, H.z, t * 0.6, s, s, s, 0, 0, 1, 1, 1, 0.1); for (const k of ['floor', 'roof', 'yuzu', 'plum', 'bell', 'lamp']) F[k].end(); } }
    // a tree in the hand already shows in the water it would reach
    if (hand && BIT[kind] && w.open[w.cur] && w.what[w.cur] !== kind) for (const j of ci.n) if (w.code[j] >= 0 && !w.springs.includes(j)) { const o = w.hill[j], q = C[BIT[kind]]; F.halo.put(o.x, o.level * STEP + 0.02, o.z, 0, 1.5, 1.5, 1.5, -PI / 2, 0, q.r, q.g, q.b, 0.75 + 0.25 * sin(t * 6)); }
    F.duck.end(); F.bucket.end(); F.spade.end();

    // drops, puffs, snow
    F.drop.begin(); for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vy -= 7.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const s = b.size * (1 - (b.t / b.life) ** 2); F.drop.put(b.x, b.y, b.z, 0, s, s, s, 0, 0, b.c[0], b.c[1], b.c[2], 0); } F.drop.end();
    for (let i = puffs.length; i--;) { const p = puffs[i]; p.t += dt / p.long; if (p.t > 1) { puffs.splice(i, 1); continue; } bill(F.steam, p.x, p.y + p.rise * (1 - (1 - p.t) ** 2), p.z, p.size * (0.5 + p.t), p.c[0], p.c[1], p.c[2], p.a * (1 - p.t) * min(1, p.t * 6), i); }
    // it breathes, all of it, and so does whoever we live on
    const deep = sin(t * 0.95), out = clamp(sin(t * 0.95 - 1.9)); root.scale.y = 1 + 0.011 * deep; headAt.position.y = 4.55 + 0.1 * deep; headAt.rotation.x = 0.03 * deep + (over > 6 ? -0.05 + 0.05 * sin(t * 1.1) : 0); const big1 = t - S.sigh < 4 ? 3 : 1;
    if (!app.hurrying) for (let f = 0; f < 6; f++) { const p = ((t * 0.95 - 1.9) / TAU + f * 0.05) % 1, side = f % 2 ? 1 : -1; if (p < 0.5) bill(F.steam, side * (0.22 + p * 1.2), 4.3 - p * 0.5, -5.2 + p * 2.6, (0.5 + p * 2.4) * (big1 > 1 ? 1.4 : 1), 1, 1, 1, 0.3 * out * (1 - p * 2)); }
    lids.shut.visible = S.eyes < 0.5; lids.open.visible = S.eyes >= 0.5 && over < 10.5; lids.glad.visible = over >= 10.5; towel.visible = over > 8.6; const td = clamp((over - 8.6) / 0.6); towel.position.set(0, 2.85 + (1 - td * td) * 6, 0.35); towel.rotation.z = 0.05;
    lakeMesh.position.y = mix(-1.3, 0.27, ease(S.rise)) + 0.01 * sin(t); { let best = 0, c0 = 0; const low = w.hill.map((c, i) => i).filter((i) => w.code[i] >= 0).sort((a, b) => w.hill[a].level - w.hill[b].level)[0] ?? 0; c0 = w.code[low]; best = max(0, c0); U.lake.value.lerp(LAKE[best], app.hurrying ? 1 : 1 - exp(-dt)); }
    if (S.rise > 0.3) for (let f = 0; f < 26; f++) { const p = (t * 0.09 + h1(f)) % 1, a = h1(f + 20) * TAU; bill(F.steam, cos(a) * (8.5 + h1(f + 3) * 4), 0.2 + p * 2.2, sin(a) * 6 + 1, 1.2 + p * 2.4, 1, 1, 1, 0.1 * sin(p * PI) * S.rise); }
    if (w.free || w.wake > 5) { F.bits = true; }
    F.flake.begin(); const flakes = floor(S.hour.snow * 190), petals = over > 6 ? 60 : 0; for (let i = 0; i < flakes + petals; i++) { const pink = i >= flakes, v = 0.5 + h1(i) * 0.5, p = (t * 0.075 * v + h1(i + 7)) % 1, x = (h1(i + 3) - 0.5) * 26 + sin(t * 0.6 + i) * 0.5, z = (h1(i + 5) - 0.6) * 20; F.flake.put(x, 11 - p * 12, z, 0, pink ? 0.2 : 0.12 + v * 0.08, pink ? 0.13 : undefined, undefined, tilt, t + i, 1, pink ? 0.6 : 1, pink ? 0.75 : 1, pink ? 0.95 : 0.85); }
    if (S.meteor) { const m = S.meteor; m.t += dt; for (let i = 0; i < 12; i++) { const q = m.t * 1.4 - i * 0.03; if (q > 0 && q < 1) F.flake.put(-14 + q * 28, 12 - q * 3 + sin(q * PI) * 1.5, -13, 0, 0.7 - i * 0.045, undefined, undefined, tilt, 0, ...colourOf(m.code), 0.9); } if (m.t > 1.2) S.meteor = null; }
    F.flake.end(); F.steam.end(); F.halo.end(); F.water.end(); F.fall.end();
    { const e = onGlass(camera, pane, { x: 0, y: 1.2, z: -50 }); U.horizon.value = clamp(e.y / pane.h, -0.5, 1); U.aspect.value = pane.w / pane.h; }
    if (S.wipe > 0) S.wipe = max(0, S.wipe - dt * 0.9);
    show.bubbles = title ? [] : bubblesOf(w); if (show.bubbles.length > 5) { const o = (g) => (hypot(g.x - S.hand.x, g.z - S.hand.z) < 1.3 ? -1 : 0) + (g.met ? 1 : 0); show.bubbles = show.bubbles.sort((a, b) => o(a) - o(b) || a.id - b.id).slice(0, 5); } stage.draw(scene, camera); S0.world?.(w, title, dt);
  }

  const near1 = (w, i) => { let c = -1; for (const j of w.hill[i].n) if (w.code[j] > 0) c = w.code[j]; return c; };
  /** A lantern by coloured water takes the colour up. */
  const lampTint = (w, i) => { const c = near1(w, i); if (c < 0) return [1, 0.9, 0.62]; const q = C[c]; return [mix(1, q.r, 0.62) + 0.1, mix(0.9, q.g, 0.62) + 0.1, mix(0.62, q.b, 0.62) + 0.1]; };

  function laid(w) {
    const stones = F.stone; stones.begin(); F.lump.begin(); F.grass.begin(); F.bloom.begin(); S.links = []; S.wheels = [];
    for (let i = 0; i < n; i++) {
      const c = w.hill[i], y = c.level * STEP;
      if (w.what[i] === 'pool') WAYS.forEach(([ax, az], k) => { const j = c.n.find((q) => abs(w.hill[q].x - c.x - ax) < 0.1 && abs(w.hill[q].z - c.z - az) < 0.1); if (j !== undefined && w.what[j] === 'pool') return; for (let f = 0; f < 3; f++) { const s = i * 13 + k * 5 + f, a = (f - 1) * 0.19 + (h1(s) - 0.5) * 0.07, r = 0.06 + h1(s + 1) * 0.065; stones.put(c.x + ax * 0.47 - az * a, y + 0.03 + r * 0.2, c.z + az * 0.47 + ax * a, h1(s + 2) * 6, r * 1.15, r, r, h1(s + 3) * 0.6, 0, 0.85 + h1(s + 4) * 0.3, 0.85 + h1(s + 4) * 0.3, 0.9 + h1(s + 4) * 0.3, 0); } });
      if (!w.what[i] && w.open[i]) { const warm = wantWarm[i]; for (let f = 0; f < 4; f++) { const a = h1(i * 7 + f) * TAU, r = 0.12 + h1(i * 3 + f) * 0.26, s = 0.7 + h1(i + f * 9) * 0.6; if (warm > 0.36) F.grass.put(c.x + cos(a) * r, y - 0.01, c.z + sin(a) * r, a, s); if (warm > 0.55 && f < 2) { const p = h1(i + f * 3); F.bloom.put(c.x + cos(a + 2) * r, y, c.z + sin(a + 2) * r, a, 1.3, 1.3, 1.3, 0, 0, 1, p < 0.5 ? 0.98 : 0.72, p < 0.3 ? 0.6 : 0.95, 0); } } if (warm < 0.3 && h1(i + 0.5) < 0.45) F.lump.put(c.x + (h1(i) - 0.5) * 0.3, y + 0.02, c.z + (h1(i + 1) - 0.5) * 0.3, h1(i + 2) * 6, 0.17 + h1(i + 3) * 0.12); }
      if (!w.open[i] && h1(i + 0.7) < 0.2) F.lump.put(c.x, y + 0.13, c.z, h1(i + 2) * 6, 0.2 + h1(i + 3) * 0.14);
      if (w.what[i] === 'hut') { for (const j of c.n) { const o = w.hill[j]; if (j > i && w.what[j] === 'hut' && o.level === c.level) for (let f = 0; f < min(w.tall[i], w.tall[j]); f++) S.links.push({ x: (c.x + o.x) / 2, y: topOf(w, i) + f * FLOOR, z: (c.z + o.z) / 2, turn: atan2(-(o.z - c.z), o.x - c.x) }); }
        const p = c.n.find((j) => w.code[j] >= 0 && w.hill[j].level <= c.level && (under(w, j) || w.hill[j].n.some((q) => w.what[q] === 'pool' && w.hill[q].level < w.hill[j].level))); if (p !== undefined) { const o = w.hill[p], dx = o.x - c.x, dz = o.z - c.z; S.wheels.push({ x: c.x + dx * 0.5, y: o.level * STEP + 0.12, z: c.z + dz * 0.5 + 0.05, turn: atan2(dx, dz) }); } }
    }
    stones.end(); F.lump.end(); F.grass.end(); F.bloom.end();
  }

  function crowd(w, t, dt, title) {
    for (const k of kinds) for (const f of Object.values(G[k])) f.begin(); F.towel.begin(); F.fruit.begin(); F.book.begin();
    const watch = w.ducks[0] ? w.hill[w.ducks[0].cell] : null, party = t - S.cheer;
    for (const g of w.guests) {
      const f = G[g.kind], me = S.faces.get(g.id), age = me ? t - me.t : 99, how = age < (me?.long ?? 0) ? me.how : '', wet = !KIND[g.kind].hut, s = g.kind === 'hippo' ? 1.16 : g.kind === 'chick' ? 0.94 : 1.04;
      let x = g.x, y = g.y, z = g.z, yaw = 0, nod = 0, roll = 0, squash = 1, inside = g.state === 'in' && !g.path.length, cold = !inside && !g.met ? 1 : 0;
      if (g.path.length) { const a = g.path[g.i], b = g.path[g.i + 1] ?? a, k = clamp(g.f); x = mix(a[0], b[0], k); z = mix(a[1], b[1], k); const up = (0.42 + max(0, b[2] - a[2]) * 0.35 + (g.i + 2 === g.path.length && g.cell >= 0 ? 0.45 : 0)) * 4 * k * (1 - k); y = mix(a[2], b[2], k) + up; yaw = atan2(b[0] - a[0], b[1] - a[1]) * 0.75; squash = 1 + 0.16 * (4 * k * (1 - k) - 0.35); }
      if (inside && wet) {
        const sunk = clamp((t - (S.faces.get(g.id)?.how === 'in' ? me.t : -9)) * 3), bob = 0.022 * sin(t * 1.9 + g.seed), dip = how === 'in' ? -0.22 * exp(-age * 4) * cos(age * 12) : 0; y += 0.13 + bob + dip; yaw = 0.42 * sin(g.seed) + 0.12 * sin(t * 0.4 + g.seed); roll = 0.05 * sin(t * 0.9 + g.seed);
        if (watch) { const dx = watch.x - x, dz = watch.z - z; if (dx * dx + dz * dz < 5 && dz > -0.8) yaw = clamp(atan2(dx, dz + 1.2), -1, 1); }
        if (how === 'poke') { y += 0.3 * abs(sin(age * 7)) * exp(-age * 2); roll += 0.35 * sin(age * 18) * exp(-age * 3); }
        if (party < 3.4) y += 0.12 * abs(sin(party * 6 + g.seed)); nod = -0.32; void sunk;
        const open = how === 'poke' || how === 'oh' || g.off > 0.1; (open ? f.awake : f.happy).put(x, y + (g.off > 0.1 ? 0.1 * abs(sin(t * 11)) : 0), z, yaw, s, s, s, nod, roll, 1, 1, 1, 0.36);
        const c = g.cell, fruit = w.hill[c].n.some((j) => w.what[j] === 'yuzu'), hy = y + 0.3 * s, hz = z - 0.07; if (g.kind === 'badger') F.book.put(x, y - 0.06, z + 0.46, yaw, 1, 1, 1, -0.5, 0); if (g.kind !== 'stag' && g.kind !== 'owl') (fruit ? F.fruit : F.towel).put(x + sin(yaw) * -0.05, hy, hz, yaw, s, s, s, nod, roll, 1, 1, 1, 0.35);
        const rip = (t * 0.45 + h1(g.id)) % 1; F.halo.put(x, y - 0.1, z + 0.03, 0, 0.9 + rip * 0.45, 0.9 + rip * 0.45, 1, -PI / 2, 0, 1, 1, 1, 0.12 * (1 - rip));
      } else {
        const wait = !g.path.length && !inside, shiver = wait && !g.met ? sin(t * 46 + g.seed) * 0.014 : 0; if (wait) { yaw = clamp((S.hand.x - x) * 0.18, -0.7, 0.7); roll = 0.04 * sin(t * 2.2 + g.seed); nod = -0.12; }
        if (wait && S.rise > 0.4 && y < 0.3) y -= 0.42 * S.rise - 0.02 * sin(t * 2 + g.seed);
        if (inside) { yaw = 0.3 * sin(g.seed + t * 0.3); roll = 0.03 * sin(t + g.seed); y += 0.02; nod = -0.1; }
        if (how === 'poke') y += 0.4 * abs(sin(age * 8)) * exp(-age * 2.4); if (how === 'glad') roll += 0.2 * sin(age * 14) * (1 - age); if (party < 3.4 && inside) y += 0.14 * abs(sin(party * 6 + g.seed));
        f.body.put(x + shiver, y, z, yaw, s * (2 - squash), s * squash, s * (2 - squash), 0, 0, 1, 1, 1, 0.2); ((inside || (wait && S.rise > 0.6 && g.y < 0.3)) && how !== 'poke' ? f.happy : f.awake).put(x + shiver * 1.5, y + (0.68 * squash) * s, z + 0.03, yaw, s, s, s, nod, roll, 1, 1, cold ? 1.06 : 1, 0.24);
      }
    }
    for (const k of kinds) for (const f of Object.values(G[k])) f.end(); F.towel.end(); F.fruit.end(); F.book.end();
  }

  function ducksOf(w, t) {
    F.duck.begin();
    for (const d of w.ducks) { const a = w.hill[d.from < 0 ? d.cell : d.from], b = w.hill[d.cell], k = ease(clamp(d.f)), off = d.f < 1 ? 0 : 1, drop = a.level !== b.level, ya = a.level * STEP - WATER, yb = b.level * STEP - WATER; const sx = 0.26 * sin(d.id * 2.1 + d.trip), sz = 0.24; let x = mix(a.x, b.x, k), z = mix(a.z, b.z, k), y = drop ? mix(ya, yb, clamp(k * 1.7 - 0.6) ** 2) + (k > 0.3 && k < 0.95 ? 0.16 * sin((k - 0.3) * 4.8) : 0) : ya; const spot = w.who[d.cell] ? 1 : 0.4; x += sx * k * spot; z += sz * k * spot; F.duck.put(x, y + 0.012 * sin(t * 2.6 + d.id), z, d.f < 1 ? atan2(b.x - a.x, b.z - a.z) : sin(t * 0.4 + d.id) * 1.4, 1.25, 1.25, 1.25, drop && !off ? 0.5 * sin(k * 5) : 0, 0.07 * sin(t * 2 + d.id), 1, 1, 1, 0.06); }
  }

  // ---- where we stand ----
  let title0 = null;
  function look(w, title, dt) {
    const up = pane.place === 'phone-up', wide = title ? 0 : w.wake >= 0 && !w.free ? 1 : w.rest > 0.2 && w.rest < 4.4 ? 1 : 0; S.wide = app.hurrying ? wide : mix(S.wide, wide, 1 - exp(-dt * 1.7));
    if (title !== title0) { title0 = title; frame.cut(); S.wide = 0; }
    const pts = []; let down, sit = 0.5, half = 0.5;
    if (title) { const big = up ? [[-6.6, 0, 3], [6.6, 0, 3], [0, 8.4, -9], [0, 0, 5.6]] : [[-8.4, 0, 2], [8.4, 0, 2], [0, 8.9, -9], [0, -0.3, 5.2]]; pts.push(...big); down = 0.4; }
    else {
      w.hill.forEach((c, i) => { if (w.open[i]) pts.push([c.x, c.level * STEP + 0.35, c.z, 0.62]); }); const taken = new Set(w.guests.map((g) => g.spot)); w.spots.forEach((s, k) => { if (k < 3 || taken.has(k)) pts.push([s.x, s.y + 0.6, s.z, 0.6]); });
      if (S.wide > 0.02 || wide) { const k = S.wide, far = [[-7.4, 0, 1], [7.4, 0, 1], [0, w.wake >= 0 ? 10.4 : 7.9, -9.2], [0, 0, 5.4]], mid = pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]).map((v) => v / pts.length); for (const f of far) pts.push([mix(mid[0], f[0], k), mix(mid[1], f[1], k), mix(mid[2], f[2], k)]); }
      down = mix(0.63, 0.42, S.wide); sit = up ? 0.8 : 0.5;
    }
    S.down = down; const v = frame.look(camera, pane, { place: pts, down, dt: app.hurrying ? 0 : dt, sit, half, margin: 0.02, yaw: title ? 0.05 * sin(S.t * 0.13) : 0 }); if (app.hurrying) frame.cut(); show.k = v.k; fogA.value = v.far + 9; fogB.value = v.far + 54; U.horizon.value = 0.2;
  }

  // ---- from the glass to the hill: the tag, the guest or the place under the pointer ----
  app.devices.seats[0].project = (u, v) => {
    const w = app.match?.world; if (!w) return null; const px = u * pane.w, py = v * pane.h, slot = trayAt(app, px, py); let best = -1, low = Infinity, bx = 0, bz = 0;
    for (let i = 0; i < n; i++) { const c = w.hill[i], g = onGlass(camera, pane, { x: c.x, y: c.level * STEP, z: c.z }), d = (g.x - px) ** 2 + ((g.y - py) * 1.35) ** 2 + (w.open[i] ? 0 : (show.k * 0.9) ** 2); if (d < low) { low = d; best = i; } }
    const at = onPlane(camera, u, v, { y: w.hill[best].level * STEP }) ?? w.hill[best]; bx = at.x; bz = at.z; let guest = 0;
    for (const g of w.guests) if (g.state !== 'in' && !g.path.length) { const q = onGlass(camera, pane, { x: g.x, y: g.y + 0.7, z: g.z }); if (hypot(q.x - px, q.y - py) < show.k * 0.5 && !(w.open[best] && low < (show.k * 0.55) ** 2)) guest = g.id; }
    return { x: bx, z: bz, cell: low < (show.k * 1.25) ** 2 ? best : -1, slot, guest };
  };
  show.glass = (g) => onGlass(camera, pane, { x: g.x, y: g.y + 1.12 + (g.kind === 'hare' || g.kind === 'stag' ? 0.35 : 0), z: g.z });

  await tell('Warming the water', 0.8); arrive(mine); paintAll(null, app, 0.016);
  for (const f of [...Object.values(F), ...kinds.flatMap((k) => Object.values(G[k]))]) { if (f?.mesh && !f.n) { f.begin?.(); } }
  await stage.ready(scene, camera); S.w = null; await tell('Ready', 1);
  return show;
}
