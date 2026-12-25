// Draws what stands on the bear and who lives there. Everything is on springs: it pops, leans, hops when a neighbour lands.
import { topAt, upAt, snowAt, onHead } from './hill.js';
import { GUESTS } from './people.js';
import * as H from './art/homes.js';
import { folkOf, luggageOf } from './art/folk.js';

const spring = (s, to, k, c, dt) => { s.v += ((to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function village(stage, L, K, B, puff) {
  const { THREE } = stage, live = new Map(), decor = new Map(), folk = new Map(), geos = new Map(), waves = [], V = new THREE.Vector3();
  const geo = (key, make) => { let g = geos.get(key); if (!g) geos.set(key, (g = make())); return g; }, mesh = (g, m, shade = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shade; o.receiveShadow = true; return o; };
  const bellGeo = H.bellOf(K), water = L.std({ color: '#5fa9ae', roughness: 0.16, emissive: '#1f6f78', emissiveIntensity: 0.16 }), rope = L.mats.plain;
  const ground = (x, z) => topAt(x, z);
  const holder = (x, z) => (onHead(x, z) ? B.head : B.body);
  function make(t) {
    const g = new THREE.Group(), y = t.kind === 'house' || t.kind === 'mill' || t.kind === 'bell' ? Math.max(ground(t.x, t.z) - 0.02, Math.min(ground(t.x, t.z) + 0.25, (ground(t.x + 0.5, t.z) + ground(t.x - 0.5, t.z) + ground(t.x, t.z + 0.5) + ground(t.x, t.z - 0.5)) / 4 + 0.12)) : ground(t.x, t.z) + (t.kind === 'tree' ? 0.12 : 0);
    g.position.set(t.x, y, t.z); g.rotation.y = t.yaw; const up = upAt(t.x, t.z), tip = t.kind === 'garden' || t.kind === 'spring' ? 0.55 : t.kind === 'tree' ? 0.25 : 0.07; g.rotation.order = 'YXZ'; const c = Math.cos(t.yaw), s = Math.sin(t.yaw), lx = up.x * c - up.z * s, lz = up.x * s + up.z * c; g.rotation.x = Math.atan2(lz, up.y) * tip; g.rotation.z = -Math.atan2(lx, up.y) * tip;
    holder(t.x, t.z).add(g); const v = { id: t.id, kind: t.kind, g, y0: y, look: t.look, size: 0, parts: [], top: null, up: true, hop: { x: 0, v: 0 }, lean: { x: 0, v: 0 }, sq: { x: 1, v: 0 }, drop: null, lit: false, smoke: Math.random() * 2, x: t.x, z: t.z }; live.set(t.id, v); return v;
  }
  const mat = (v) => (v.lit ? L.mats.lit : L.mats.dark);
  function grow(v, t) {
    while (v.parts.length > t.size && v.top) { const p = v.parts.pop(); v.g.remove(p.m); for (let i = 0; i < 6; i++) puff(t.x + (Math.random() - 0.5) * 1.3, v.y0 + p.y + 0.4, t.z + (Math.random() - 0.5) * 1.3, 0.24, 0.45); v.topY.x = Math.max(v.topY.x, 0.9); }
    if (t.kind === 'house' || t.kind === 'mill' || t.kind === 'bell') {
      while (v.parts.length < t.size) { const k = v.parts.length, m = mesh(geo(`${t.kind}${k}/${t.look}`, () => H.floorOf(K, t.kind, k, t.look)), mat(v)); m.position.y = k * H.TALL * (t.kind === 'house' ? 1 : t.kind === 'mill' ? 1.05 / H.TALL : 1); v.g.add(m); v.parts.push({ m, s: { x: 0.1, v: 9 }, y: m.position.y, turn: Math.sin(t.look + k * 2.4) * (t.kind === 'house' ? 0.045 : 0) }); }
      v.high = t.size * (t.kind === 'mill' ? 1.05 : t.kind === 'bell' ? 1 : H.TALL);
      if (v.top) v.g.remove(v.top); v.top = mesh(geo(`${t.kind}top${t.size}/${t.look}`, () => H.topOf(K, t.kind, t.size, t.look)), mat(v)); v.g.add(v.top); v.topY ??= { x: 2.4, v: 0 };
      if (t.kind === 'mill') { v.sails = mesh(geo(`sails${t.size}`, () => H.sailsOf(K, t.size)), L.mats.lit); v.sails.position.set(0, 0.36, 0.92 - t.size * 0.11 + 0.55); v.top.add(v.sails); }
      if (t.kind === 'bell') { v.bell = mesh(bellGeo, L.mats.plain); v.bell.position.y = 1.04; v.top.add(v.bell); }
      v.lean.v += (v.parts.length % 2 ? 1 : -1) * 0.5 * Math.min(4, t.size);
    } else {
      for (const p of v.parts) v.g.remove(p.m); const make = { tree: H.treeOf, garden: H.gardenOf, spring: H.springOf }[t.kind], m = mesh(geo(`${t.kind}${t.size}/${t.look}`, () => make(K, t.size, t.look)), L.mats.wood); if (t.kind !== 'tree') m.material = L.mats.wood; v.g.add(m); v.parts = [{ m, s: { x: 0.45, v: 5 }, y: 0, turn: 0 }];
      if (t.kind === 'spring') { const w = H.poolWide(t.size), pool = mesh(new THREE.CylinderGeometry(w * 0.96, w * 0.96, 0.05, 22), water, false); pool.position.y = 0.16; m.add(pool); v.pool = pool; }
      if (t.kind === 'tree') v.lean.v += 0.8;
    }
    v.size = t.size;
  }
  const kick = (x, z, power) => waves.push({ x, z, power, r: 0 });
  function drop(id) { const v = live.get(id); if (!v) return; v.g.removeFromParent(); live.delete(id); for (let i = 0; i < 9; i++) puff(v.x + (Math.random() - 0.5) * 1.3, v.y0 + 0.3 + Math.random() * v.size * 0.8, v.z + (Math.random() - 0.5) * 1.3, 0.35, 0.5); }

  // ---- what it makes by itself ----
  const lineOf = (g, a, b, sag, c = '#4d3527', r = 0.018, n = 9) => { const at = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u]; for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); g.add('pole', c, [p[0], p[1], p[2], r, l * 1.05, r, Math.acos(clamp(d[1] / l, -1, 1)), 0, 0]); const e = g.pos.length, cnt = K.shapes.pole().attributes.position.count * 3, turn = Math.atan2(d[0], d[2]), cs = Math.cos(turn), sn = Math.sin(turn); for (let k = e - cnt; k < e; k += 3) { const x = g.pos[k] - p[0], z = g.pos[k + 2] - p[2]; g.pos[k] = p[0] + x * cs + z * sn; g.pos[k + 2] = p[2] - x * sn + z * cs; } } return at; };
  function decorate(d, w) {
    const A = w.things.find((t) => t.id === d.a), Bt = w.things.find((t) => t.id === d.b), Ct = w.things.find((t) => t.id === d.c), S = (k) => geo(`small/${k}`, () => H.SMALL[k](K)), va = live.get(d.a); let o = new THREE.Group(), into = null, at = null;
    const put = (k, x, z, yaw, m = L.mats.lit) => { o.add(mesh(S(k), m)); o.position.set(x, ground(x, z) + 0.12, z); o.rotation.y = yaw; into = holder(x, z); at = [x, z]; };
    if (d.what === 'lamps') { put('lamps', d.x, d.z, d.yaw); o.position.y = live.get(+d.key.split(':')[1])?.y0 ?? o.position.y; const lx = d.x + Math.cos(d.yaw) * 0.62 + Math.sin(d.yaw) * 1.02, lz = d.z - Math.sin(d.yaw) * 0.62 + Math.cos(d.yaw) * 1.02; o.position.y = ground(lx, lz) - 0.12; }
    else if (d.what === 'snowman') { const y = Math.max(ground(d.x, d.z), snowAt(d.x, d.z, w.level)); put('snowman', d.x, d.z, d.yaw); o.position.y = y - 0.08; into = L.scene; }
    else if (d.what === 'flag') { const m = mesh(S('flag'), L.mats.lit); o.add(m); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34, 6, 1).translate(0.31, 0, 0), L.std({ color: H.roofColor(A.look + 3), side: THREE.DoubleSide })); f.position.y = 0.7; f.castShadow = true; o.add(f); o.userData.flag = f; o.position.y = A.size * H.TALL + 1.86; into = va.g; }
    else if (d.what === 'kite') { o.add(mesh(S('kite'), L.mats.lit)); const g = K.piece(); lineOf(g, [0, 0, 0], [-1.6, -3.0, -0.6], 0.25, '#efe6dc', 0.01); o.add(mesh(g.done(), rope, false)); o.position.set(1.6, A.size * H.TALL + 4.0, 0.6); o.userData.kite = o.position.clone(); into = va.g; }
    else if (d.what === 'scarecrow') { o.add(mesh(S('scarecrow'), L.mats.wood)); o.position.set(0.05, 0.25, 0.05); into = va.g; }
    else if (d.what === 'ducks') { for (let i = 0; i < 3; i++) { const m = mesh(S('duck'), L.mats.plain); m.scale.setScalar(i ? 0.8 : 1.15); o.add(m); } o.position.y = 0.2; o.userData.ducks = true; into = va.g; }
    else if (d.what === 'owl') { o.add(mesh(S('owl'), L.mats.plain)); o.position.set(0.12, 3.18, 0.1); into = va.g; }
    else if (d.what === 'bakery') { o.add(mesh(S('bakery'), L.mats.plain)); o.position.set(0.62, 0.86, 0.66); into = va.g; }
    else if (d.what === 'hives' || d.what === 'bathers') { const a = Math.atan2(Bt.x - A.x, Bt.z - A.z) + (d.what === 'hives' ? 1.5 : 1.3), r = d.what === 'hives' ? 1.05 : H.poolWide(A.size) + 0.62; put(d.what, A.x + Math.sin(a) * r, A.z + Math.cos(a) * r, 0.2, L.mats.plain); }
    else if (d.what === 'swing') { const a = Math.atan2(Bt.x - A.x, Bt.z - A.z) + 2.0, x = A.x + Math.sin(a) * 1.0, z = A.z + Math.cos(a) * 1.0; const g = K.piece(); g.add('pole', '#5a4030', [-0.42, -0.3, 0, 0.045, 1.85, 0.045, 0, 0, -0.06]).add('pole', '#5a4030', [0.42, -0.3, 0, 0.045, 1.85, 0.045, 0, 0, 0.06]).add('box', '#5a4030', [0, 1.5, 0, 1.0, 0.07, 0.07]); o.add(mesh(g.done(), L.mats.wood)); const s = K.piece(); for (const k of [-0.18, 0.18]) s.add('pole', '#d9c49a', [k, -1.1, 0, 0.014, 1.1, 0.014]); s.add('box', '#a8402f', [0, -1.12, 0, 0.46, 0.05, 0.2]); const m = mesh(s.done(), L.mats.plain); m.position.y = 1.5; o.add(m); o.userData.swing = m; o.position.set(x, ground(x, z) + 0.1, z); o.rotation.y = a; into = holder(x, z); at = [x, z]; }
    else {                                                  // strung from one to another
      const g = K.piece(), dx = Bt.x - A.x, dz = Bt.z - A.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, ya = live.get(A.id)?.y0 ?? 0, yb = live.get(Bt.id)?.y0 ?? 0;
      if (d.what === 'washing') { const f = lineOf(g, [A.x + ux * 0.6, ya + 1.62, A.z + uz * 0.6], [Bt.x - ux * 0.6, yb + 1.62, Bt.z - uz * 0.6], 0.16, '#e9dcc0', 0.012), n = Math.max(3, Math.floor((l - 1.2) / 0.36)); for (let i = 0; i < n; i++) { const p = f((i + 0.7) / (n + 0.4)), c = ['#f4f1ea', '#a8402f', '#8fb0c4', '#e9c46a', '#f4f1ea', '#5f8a6a'][(i + A.id) % 6], h = 0.26 + (i % 3) * 0.08; g.add('box', c, [p[0], p[1] - h, p[2], 0.24, h, 0.02, 0, Math.atan2(-uz, ux), 0]); if (i % 3 === 1) for (const s of [-1, 1]) g.add('box', c, [p[0] + ux * s * 0.15, p[1] - 0.14, p[2] + uz * s * 0.15, 0.1, 0.13, 0.02, 0, Math.atan2(-uz, ux), 0]); } }
      else if (d.what === 'bridge') { const lift = H.TALL * 2.98; const a = [A.x + ux * 0.62, ya + lift, A.z + uz * 0.62], b = [Bt.x - ux * 0.62, yb + lift, Bt.z - uz * 0.62], n = Math.floor(l / 0.2), px = -uz, pz = ux; for (const s of [-1, 1]) for (const h of [0.02, 0.42]) lineOf(g, [a[0] + px * s * 0.24, a[1] + h, a[2] + pz * s * 0.24], [b[0] + px * s * 0.24, b[1] + h, b[2] + pz * s * 0.24], 0.32, '#c9ab78', 0.02); for (let i = 0; i <= n; i++) { const u = i / n, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 0.32; g.add('box', i % 2 ? '#8a6646' : '#7a553a', [a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u, 0.13, 0.035, 0.5, 0, Math.atan2(-uz, ux), 0]); } }
      else if (d.what === 'lights') { const P = [A, Bt, Ct].map((t) => [t.x, (live.get(t.id)?.y0 ?? 0) + [0.8, 1.5, 2.2][t.size - 1], t.z]); for (let k = 0; k < 3; k++) { const f = lineOf(g, P[k], P[(k + 1) % 3], 0.3, '#3a3230', 0.01, 7); for (let i = 1; i < 6; i++) { const p = f(i / 6); g.add('bead', ['#ffcf70', '#ff8a5a', '#9fe0c0'][(i + k) % 3], [p[0], p[1] - 0.06, p[2], 0.06], { glow: 1.6 }); } } }
      o.add(mesh(g.done(), d.what === 'washing' || d.what === 'lights' ? L.mats.plain : L.mats.wood)); into = holder(A.x, A.z);
    }
    into.add(o); const s = { o, d, s: { x: 0.02, v: 4 }, at }; decor.set(d.key, s); return s;
  }

  // ---- the guests ----
  const spotOf = (at, level, tall) => { const x = (tall ? [4.6, -0.4, -5.2, 8] : [-5.2, 4.6, -11.5, 0.2])[at] ?? 0; let z = 17; while (z > 0 && ground(x, z) < snowAt(x, z, level) + 0.1) z -= 0.25; return [x, z + 2.7]; };
  const guest = (id) => { let f = folk.get(id); if (!f) { const G = GUESTS[id], g = new THREE.Group(), m = mesh(folkOf(K, G), L.mats.plain), b = mesh(luggageOf(K, id), L.mats.plain); g.add(m, b); L.scene.add(g); f = { id, g, m, bag: b, x: 0, z: 30, yaw: 0, state: 'new', hop: 0, t: 0, wait: Math.random() * 3, scale: 1.55 }; folk.set(id, f); } return f; };
  const highAt = (x, z, level) => Math.max(ground(x, z) + 0.12, snowAt(x, z, level));
  function people(w, dt, lift) {
    const here = new Set();
    for (const g of w.waiting) {
      here.add(g.id); const f = guest(g.id), [sx, sz] = spotOf(g.at, w.level, w.tall); if (f.state === 'new' || f.state === 'home') { f.state = 'come'; f.x = sx * 1.6; f.z = f.state === 'new' ? sz + 11 : sz + 11; if (f.g.parent !== L.scene) L.scene.add(f.g); }
      const dx = sx - f.x, dz = sz - f.z, d = Math.hypot(dx, dz), glad = w.ring.good.includes(g.id); f.bag.visible = true; f.scale += (1.55 - f.scale) * dt * 4;
      if (d > 0.15) { const go = Math.min(d, dt * 4.6); f.x += (dx / d) * go; f.z += (dz / d) * go; f.yaw = Math.atan2(dx, dz); f.hop += dt * 11; f.g.position.y = highAt(f.x, f.z, w.level) + Math.abs(Math.sin(f.hop)) * 0.3; }
      else { f.hop += dt * (glad ? 13 : 2.2); f.yaw += (Math.atan2(Math.sin(w.view.yaw), Math.cos(w.view.yaw)) * 0.8 - f.yaw) * dt * 3; f.g.position.y = highAt(f.x, f.z, w.level) + (glad ? Math.abs(Math.sin(f.hop)) * 0.5 : Math.abs(Math.sin(f.hop)) * 0.03); }
      f.g.position.x = f.x; f.g.position.z = f.z; f.g.rotation.y = f.yaw; f.g.scale.setScalar(f.scale); f.live = null;
    }
    for (const [hid, id] of Object.entries(w.lives)) {
      here.add(id); const f = guest(id), t = w.things.find((o) => o.id === +hid), v = live.get(+hid); if (!t || !v) continue;
      const door = [t.x + Math.sin(t.yaw) * 1.12, t.z + Math.cos(t.yaw) * 1.12];
      if (f.live !== +hid) { f.live = +hid; if (f.state === 'new') { f.state = 'home'; f.x = door[0]; f.z = door[1]; f.scale = 1; v.lit = true; relight(v); } else { f.state = 'move'; f.t = 0; f.from = [f.x, f.g.position.y, f.z]; } if (f.g.parent !== B.whole) { B.whole.add(f.g); } }
      if (f.state === 'move') {
        f.t += dt; const far = Math.hypot(door[0] - f.from[0], door[1] - f.from[2]), long = clamp(far * 0.11, 0.7, 1.9), u = Math.min(1, f.t / long), n = Math.max(2, Math.round(far / 3)), s = u * n, x = f.from[0] + (door[0] - f.from[0]) * u, z = f.from[2] + (door[1] - f.from[2]) * u;
        f.x = x; f.z = z; f.yaw = Math.atan2(door[0] - f.from[0], door[1] - f.from[2]); f.g.position.set(x, highAt(x, z, w.level) + Math.abs(Math.sin(s * Math.PI)) * 1.5, z); f.scale = 1.55 - u * 0.5; f.g.scale.setScalar(f.scale); f.g.rotation.y = f.yaw;
        if (u >= 1) { f.state = 'home'; f.wait = 2.5; f.bag.visible = false; v.lit = true; relight(v); v.sq.v += 3; kick(t.x, t.z, 0.6); for (let i = 0; i < 6; i++) puff(t.x + (Math.random() - 0.5), v.y0 + v.high + 1, t.z + (Math.random() - 0.5), 0.2, 0.9); }
      } else {
        f.state = 'home'; f.bag.visible = false; f.wait -= dt;
        if (f.wait < 0 && !f.to) { const near = w.things.filter((o) => o.kind !== 'tree' && Math.hypot(o.x - t.x, o.z - t.z) < 6), o = near[Math.floor(Math.random() * near.length)] ?? t; f.to = [o.x + Math.sin(o.yaw) * 1.15 + (Math.random() - 0.5) * 0.5, o.z + Math.cos(o.yaw) * 1.15 + (Math.random() - 0.5) * 0.4]; if (ground(...f.to) < snowAt(...f.to, w.level) + 0.05 || upAt(...f.to).y < 0.62) f.to = door; }
        if (f.to) { const dx = f.to[0] - f.x, dz = f.to[1] - f.z, d = Math.hypot(dx, dz), go = Math.min(d, dt * 1.7); if (d < 0.08) { f.to = null; f.wait = 2 + Math.random() * 6; } else { f.x += (dx / d) * go; f.z += (dz / d) * go; f.yaw = Math.atan2(dx, dz); f.hop += dt * 12; } }
        f.g.position.set(f.x, ground(f.x, f.z) + 0.14 + (f.to ? Math.abs(Math.sin(f.hop)) * 0.2 : 0), f.z); f.g.rotation.y = f.yaw; f.scale += (1.05 - f.scale) * dt * 5; f.g.scale.setScalar(f.scale);
      }
      const on = onHead(f.x, f.z) ? B.head : B.body; f.g.position.y += 0; if (f.state === 'home' && f.g.parent !== on) on.add(f.g);
    }
    for (const [id, f] of folk) if (!here.has(id)) { f.g.removeFromParent(); folk.delete(id); }
  }
  const relight = (v) => { for (const p of v.parts) p.m.material = mat(v); if (v.top) v.top.material = mat(v); };

  let wide = '';
  function draw(w, dt, t, out) {
    const ids = new Set();
    for (const th of w.things) {
      ids.add(th.id); const v = live.get(th.id) ?? make(th); if (v.size !== th.size && th.size > 0) grow(v, th);
      const inside = !!w.lives[th.id]; if (!inside && v.lit) { v.lit = false; relight(v); }
      if (v.up !== th.up) { v.up = th.up; if (!th.up && v.top) { v.drop = 0; v.topY.v = -3; } }
      spring(v.hop, 0, 260, 13, dt); spring(v.lean, 0, 95, 5.5, dt); spring(v.sq, 1, 330, 15, dt); if (v.hop.x < 0) { v.hop.x = 0; if (v.hop.v < 0) { v.sq.v += v.hop.v * 0.35; v.hop.v = 0; } }
      v.g.position.y = v.y0 + v.hop.x; v.g.scale.set(1 + (1 - v.sq.x) * 0.5, v.sq.x, 1 + (1 - v.sq.x) * 0.5);
      let lift = 0; for (const p of v.parts) { spring(p.s, 1, 420, 19, dt); const s = Math.max(0.05, p.s.x); p.m.scale.set(1 + (1 - s) * 0.32, s, 1 + (1 - s) * 0.32); const h = p.y; p.m.position.set(v.lean.x * h * h * 0.028 + v.lean.x * h * 0.05, h + lift, 0); p.m.rotation.set(0, p.turn, -v.lean.x * 0.06 * (h + 0.4)); lift += (s - 1) * 0.98 * (v.parts.length > 1 ? 1 : 0); }
      if (v.top) {
        if (th.up) { v.topY.x += (1.35 + Math.sin(t * 7) * 0.08 - v.topY.x) * Math.min(1, dt * 16); v.topY.v = 0; } else if (v.topY.x > 0 || v.topY.v) { v.topY.v -= 62 * dt; v.topY.x += v.topY.v * dt; if (v.topY.x <= 0) { if (v.topY.v < -4) { v.sq.v -= Math.min(5.5, -v.topY.v * 0.42); out.land?.(th); } v.topY.v = v.topY.v < -5 ? -v.topY.v * 0.2 : 0; v.topY.x = 0.0001 * (v.topY.v ? 1 : 0); } }
        const fresh = th.up && th.size <= w.things.length && v.parts.length === th.size && w.hold && w.hold.from === 1 && w.hold.id === th.id; v.top.visible = !fresh; const h = v.high; v.top.position.set(v.lean.x * h * h * 0.028 + v.lean.x * h * 0.05, h + lift + v.topY.x, 0); v.top.rotation.set(0, 0, -v.lean.x * 0.06 * h + (th.up ? Math.sin(t * 5) * 0.05 : 0));
      } else for (const p of v.parts) p.m.rotation.z = -v.lean.x * 0.07 + (th.kind === 'tree' ? Math.sin(t * 0.9 + th.x) * 0.012 : 0);
      if (v.sails) v.sails.rotation.z -= dt * (0.25 + out.wind * 3.2); if (v.bell) v.bell.rotation.x = Math.sin(t * 5.2) * (out.ring ?? 0) * 0.7;
      if (v.pool) { v.smoke -= dt; if (v.smoke < 0) { v.smoke = 0.35 + Math.random() * 0.5; puff(th.x + (Math.random() - 0.5) * v.size * 0.6, v.y0 + 0.4, th.z + (Math.random() - 0.5) * v.size * 0.6, 0.16 + v.size * 0.05, 1.7, th.head); } }
      if (th.kind === 'house' && v.lit && !th.up) { v.smoke -= dt; if (v.smoke < 0) { v.smoke = 1.0 + Math.random() * 1.1; const [cx, cy, cz] = H.chimneyOf(th), c = Math.cos(th.yaw), s = Math.sin(th.yaw); puff(th.x + cx * c + cz * s, v.y0 + cy, th.z - cx * s + cz * c, 0.13, 2.6, th.head); } }
    }
    for (const id of [...live.keys()]) if (!ids.has(id)) drop(id);
    for (let i = waves.length - 1; i >= 0; i--) { const q = waves[i], a = q.r; q.r += dt * 15; for (const v of live.values()) { const d = Math.hypot(v.x - q.x, v.z - q.z); if (d >= a && d < q.r && d > 0.3) { const k = q.power * Math.max(0, 1 - d / 9); v.hop.v += k * 3.6; v.lean.v += k * (v.x > q.x ? 1.5 : -1.5); } } if (q.r > 10) waves.splice(i, 1); }
    // decorations
    const keys = new Set(); for (const d of w.decor) { keys.add(d.key); const at = d.what === 'snowman' ? `${w.level.toFixed(1)}` : `${w.things.find((o) => o.id === d.a)?.size}${w.things.find((o) => o.id === d.b)?.size}`; let s = decor.get(d.key); if (s && s.at2 !== at) { s.o.removeFromParent(); decor.delete(d.key); const old = s; s = decorate(d, w); s.s = old.s; } s ??= decorate(d, w); s.at2 = at; spring(s.s, 1, 170, 10, dt); s.o.scale.setScalar(Math.max(0.01, s.s.x)); const u = s.o.userData; if (u.swing) u.swing.rotation.x = Math.sin(t * 2.1 + s.o.position.x) * 0.5; if (u.flag) { u.flag.rotation.y = 0.35 + Math.sin(t * 2.6) * 0.4; } if (u.kite) s.o.position.set(u.kite.x + Math.sin(t * 0.8) * 0.4, u.kite.y + Math.sin(t * 1.3) * 0.25, u.kite.z), s.o.rotation.z = Math.sin(t * 0.8) * 0.25; if (u.ducks) s.o.children.forEach((c, i) => { const a = t * 0.35 + i * 0.7; c.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62); c.rotation.y = -a; }); }
    for (const [k, s] of decor) if (!keys.has(k)) { s.o.removeFromParent(); decor.delete(k); }
    people(w, dt);
    // tufts lie down under low things
    const low = w.things.filter((o) => o.kind === 'garden' || o.kind === 'spring' || o.kind === 'house').map((o) => ({ x: o.x, z: o.z, r: o.kind === 'house' ? 0.8 : 0.72 + o.size * 0.22, head: o.head })), key = low.map((o) => `${o.x.toFixed(1)}${o.z.toFixed(1)}${o.r}`).join() + (Math.round(w.level * 8)); if (key !== wide) { wide = key; B.flat(low, w.level); }
  }
  const clear = () => { for (const v of live.values()) v.g.removeFromParent(); live.clear(); for (const s of decor.values()) s.o.removeFromParent(); decor.clear(); for (const f of folk.values()) f.g.removeFromParent(); folk.clear(); waves.length = 0; wide = '-'; };
  const calm = () => { for (const v of live.values()) { v.hop.x = v.hop.v = v.lean.x = v.lean.v = 0; v.sq.x = 1; v.sq.v = 0; for (const p of v.parts) { p.s.x = 1; p.s.v = 0; } if (v.topY) { v.topY.x = 0; v.topY.v = 0; } } for (const s of decor.values()) { s.s.x = 1; s.s.v = 0; } };
  return { draw, clear, kick, calm, live, folk, spotOf };
}
