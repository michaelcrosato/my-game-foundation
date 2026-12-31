// The hill in knitted wool: the land, the snow that draws back, everything that stands on it and everybody who comes. It decides nothing.
import { Frame } from '../../shelf/frame.js';
import { Flock } from '../../shelf/flock.js';
import { face } from './type/delius-400.js';
import { wools, flatPicture } from './wool.js';
import { W as C, storey, thing, figure, prop, deck, big, farPine, cloud, yarnBall, threadOf, lit, whole, FIGURES, PROPS } from './models.js';
import { KINDS, MEET, MARKS } from './things.js';
import { STEP, STOREY, rise, groundAt } from './hill.js';
import { begin as newHill, grow, room, meets, warmth, needs, heatOf, held, hueOf, markAt, at } from './rules.js';
import { crowd, pose, baseOf, hash, COATS } from './folk.js';
import { makeRng } from '../../base/rng.js';
import { hits, layOf } from './screens.js';
import { makeSounds } from './sounds.js';

const { sin, cos, PI, max, min, abs, hypot, floor, round, exp, sqrt, atan2 } = Math, TAU = PI * 2;
const mixn = (a, b, k) => a + (b - a) * k, soft = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = (x, z) => sin(x * 1.7 + 0.3) * cos(z * 1.3 - 0.8) * 0.5 + sin(x * 0.61 - z * 0.83 + 2) * 0.5;

export async function make(app, stage, tell) {
  const { THREE, TSL, renderer } = stage, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(27, 1, 1, 220);
  await tell('Winding the wool', 0.15); await app.pane.useFace(face, 'cursive');
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const mats = wools(THREE, TSL), { wool, dyed, frost, ghost } = mats; makeSounds(app);

  // ---- light and air ----
  const sun = new THREE.DirectionalLight('#fff', 3), sky = new THREE.HemisphereLight('#fff', '#fff', 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3.2; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 }); scene.add(sun, sun.target, sky);
  const air = TSL.uniform(new THREE.Color('#f4e7d3')), high = TSL.uniform(new THREE.Color('#bcd8e6')), near = TSL.uniform(38), far = TSL.uniform(80); scene.fogNode = TSL.fog(air, TSL.rangeFogFactor(near, far)); scene.backgroundNode = TSL.mix(air, high, TSL.smoothstep(0.5, 0.0, TSL.screenUV.y));
  const DAY = { sun: new THREE.Color('#fff1da'), sky: new THREE.Color('#dbe8ff'), low: new THREE.Color('#eadfd6'), air: new THREE.Color('#eef1f1'), high: new THREE.Color('#a9d0e4') }, EVE = { sun: new THREE.Color('#ffc795'), sky: new THREE.Color('#dfd6ea'), low: new THREE.Color('#dcb3a4'), air: new THREE.Color('#f0d5c4'), high: new THREE.Color('#b9a5cb') };

  // ---- the land and the snow ----
  const lines = (a, b, from, to, fine) => { const l = []; for (let v = a; v < b + 1e-6; v += 1 / fine) l.push(v); let s = 1 / fine, v = l.at(-1); while (v < to) { s *= 1.32; v += s; l.push(v); } s = 1 / fine; v = l[0]; while (v > from) { s *= 1.32; v -= s; l.unshift(v); } return l; };
  const sheetOf = (nx, nz) => { const g = new THREE.BufferGeometry(), n = nx * nz, idx = [], attr = (k, w, fill) => { const a = new THREE.BufferAttribute(new Float32Array(n * w).fill(fill ?? 0), w); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const o = i + j * nx; idx.push(o, o + nx, o + 1, o + 1, o + nx, o + nx + 1); } g.setIndex(idx); return { g, n, pos: attr('position', 3), nor: attr('normal', 3), uv: attr('uv', 2), col: attr('color', 3), tone: attr('tone', 3), info: attr('info', 3) }; };
  const normals = (s, xs, zs, Y) => { const nx = xs.length, nz = zs.length, N = s.nor.array; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = max(0, i - 1), b = min(nx - 1, i + 1), c = max(0, j - 1), d = min(nz - 1, j + 1), dx = (Y[a + j * nx] - Y[b + j * nx]) / (xs[b] - xs[a]), dz = (Y[i + c * nx] - Y[i + d * nx]) / (zs[d] - zs[c]), l = 1 / hypot(dx, dz, 1), o = (i + j * nx) * 3; N[o] = dx * l; N[o + 1] = l; N[o + 2] = dz * l; } s.nor.needsUpdate = true; };
  const land = { group: new THREE.Group(), made: null }; scene.add(land.group);
  const MOSS = ['#a9ad62', '#b6b36c', '#9fae69', '#b3ab61', '#a4b173'].map((c) => new THREE.Color(c)), EDGE = new THREE.Color('#a98d57'), SNOW = new THREE.Color('#f8f5f1'), SNOW2 = new THREE.Color('#e5e9ee'), HOPE = new THREE.Color('#f7cf82'), STEEP = new THREE.Color('#c6d0de'), FAR = new THREE.Color('#a8bb74');
  const landAt = (w, x, z) => { const cx = (w.W - 1) / 2, cz = (w.D - 1) / 2, d = hypot((x - cx) / 1.1, z - cz), h = groundAt(w, x, z), back = max(0, -z - 2), fl = -1.5 + noise(x * 0.5, z * 0.5) * 0.55 + max(0, d - 15) * 0.05 + soft(9, 24, back) * (2.6 + 2.8 * noise(x * 0.2, 1)) + soft(12, 30, abs(x - cx)) * (1.6 + 1.6 * noise(3, z * 0.2)) - soft(0, 9, z - w.D) * 1.2, k = 0.5, m = min(1, max(0, 0.5 + (h - fl) / (2 * k))); return mixn(fl, h, m) + k * m * (1 - m); };
  function buildLand(w) {
    if (land.made?.W === w.W && land.made.lv.every((l, c) => l === w.lv[c])) { return; }
    for (const m of [...land.group.children]) { land.group.remove(m); if (m.geometry && !m.keep) m.geometry.dispose(); }
    const xs = lines(-1.5, w.W + 0.5, -34, w.W + 34, 6), zs = lines(-1.5, w.D + 0.5, -42, w.D + 22, 6), nx = xs.length, nz = zs.length, G = sheetOf(nx, nz), S = sheetOf(nx, nz), Yg = new Float32Array(nx * nz), Ys = new Float32Array(nx * nz), bump = new Float32Array(nx * nz), L0 = new Float32Array(nx * nz), c = new THREE.Color();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const o = i + j * nx, x = xs[i], z = zs[j], y = landAt(w, x, z); Yg[o] = y; bump[o] = noise(x * 1.9, z * 1.7) * 0.035 + noise(x * 0.8 + 4, z * 0.7) * 0.04; G.pos.setXYZ(o, x, y, z); const inn = x > -0.6 && x < w.W - 0.4 && z > -0.6 && z < w.D - 0.4, ci = round(x), cj = round(z), slope = abs(landAt(w, x, z + 0.12) - landAt(w, x, z - 0.12)) + abs(landAt(w, x + 0.12, z) - landAt(w, x - 0.12, z));
      c.copy(inn ? MOSS[floor(hash(ci, cj) * 5)] : FAR).lerp(EDGE, min(0.75, slope * 1.9)); G.col.setXYZ(o, c.r, c.g, c.b); G.tone.setXYZ(o, min(1, c.r * 1.16), min(1, c.g * 1.13), c.b * 1.1); G.info.setXYZ(o, slope > 0.1 ? 0 : 2, 0, 0); G.uv.setXY(o, x * 5, (y * 1.5 - z) * 5.4);
      S.uv.setXY(o, x * 4, (y * 1.3 - z) * 4.4); L0[o] = min(1, slope * 1.2); S.info.setXYZ(o, 5, 0, 0); S.col.setXYZ(o, SNOW.r, SNOW.g, SNOW.b); S.tone.setXYZ(o, SNOW2.r, SNOW2.g, SNOW2.b); S.pos.setXYZ(o, x, y, z);
    }
    normals(G, xs, zs, Yg); const gm = new THREE.Mesh(G.g, wool), sm = new THREE.Mesh(S.g, wool); gm.receiveShadow = sm.receiveShadow = true; gm.castShadow = true; gm.frustumCulled = sm.frustumCulled = false; gm.name = 'land'; sm.name = 'snow'; land.group.add(gm, sm);
    land.made = { W: w.W, lv: [...w.lv], xs, zs, nx, nz, S, Yg, Ys, bump, sm, L0 }; land.cold = new Float32Array(w.W * w.D); land.dirty = true;
    buildYarn(w);
    // pines round about
    pines.list = []; const cx = (w.W - 1) / 2; for (let k = 0; k < 420 && pines.list.length < 130; k++) { const a = hash(k, 1) * TAU, r = 1 + hash(k, 2) * 2.4, x = cx + cos(a) * r * (w.W * 0.62), z = w.D / 2 - 0.5 + sin(a) * r * (w.D * 0.7); if ((x > -1.6 && x < w.W + 0.6 && z > -1.7 && z < w.D + 2.2) || z > w.D + 7) continue; if (z > w.D && abs(x - cx) < w.W * 0.45) continue; if (yarn.children.some((m) => m.name !== 'thread' && hypot(m.position.x - x, m.position.z - z) < 1.9)) continue; pines.list.push([x, landAt(w, x, z), z, 0.8 + hash(k, 3) * 0.9, hash(k, 4) * TAU]); }
  }
  // what the hill is made of lies beside it still: balls of wool, two needles in one, and the thread that runs in
  const yarn = new THREE.Group(); scene.add(yarn);
  function buildYarn(w) {
    for (const m of [...yarn.children]) yarn.remove(m); const tall = w.D > w.W, spots = tall ? [[-2.6, w.D + 1.6, 1.15, 0], [w.W + 1.5, 5.4, 1.0, 1], [-2.7, 4.2, 0.95, 2]] : [[-4.6, 6.4, 1.75, 0], [-6.9, 8.0, 1.15, 1], [w.W + 3.7, 5.2, 1.45, 2], [w.W + 5.6, 7.4, 1.0, 3], [-5.7, 1.2, 0.95, 3]];
    for (const [x, z, r, k] of spots) { const m = new THREE.Mesh(geo(`yarn${k}`, () => yarnBall(THREE, k)), wool), y = landAt(w, x, z); m.position.set(x, y + r * 0.8, z); m.scale.setScalar(r); m.rotation.y = k * 1.3; m.castShadow = m.receiveShadow = true; m.name = 'yarn'; yarn.add(m); const tx = x < cxOf(w) ? -0.6 : w.W - 0.4, pts = []; for (let i = 0; i <= 14; i++) { const b = i / 14, px = mixn(x + r * 0.5 * Math.sign(tx - x), tx, b), pz = z + r * 0.5 + sin(b * 7 + k) * 0.55 * (1 - b * 0.4); pts.push([px, landAt(w, px, pz) + 0.24 - soft(0.85, 1, b) * 0.3, pz]); } const t = new THREE.Mesh(threadOf(THREE, pts, k), wool); t.castShadow = true; t.name = 'thread'; yarn.add(t); }
    const cot = tall ? [[-3.4, -4, 1, 0], [w.W + 2.6, -3, 1.1, 3]] : [[-7.4, -3.4, 1.25, 0], [-9.2, -2.2, 1.15, 3], [w.W + 4.6, 1.9, 1.25, 4], [w.W + 6.6, 2.6, 1.15, 1], [-10.5, 4.2, 1.2, 2]]; for (const [x, z, s, h] of cot) { const m = new THREE.Mesh(geo(`h${h}0${h}falsefalseroof`, () => storey(THREE, h, 0, false, false, 'roof')), wool); m.position.set(x, landAt(w, x, z) + 0.12, z); m.scale.setScalar(s); m.rotation.y = x < 0 ? 0.35 : -0.3; m.castShadow = m.receiveShadow = true; m.name = 'cottage'; yarn.add(m); }
  }
  const cxOf = (w) => (w.W - 1) / 2;
  const pines = { list: [], flock: null, green: null }, spring = { v: 0, to: 0 };
  /** How snowy it is at a place, 0 to 1: the squares' cold, blended. */
  function coldAt(w, x, z) {
    const i0 = round(x), j0 = round(z), fx = x - i0, fz = z - j0, wx = [0.5 * (0.5 - fx) ** 2, 0.75 - fx * fx, 0.5 * (0.5 + fx) ** 2], wz = [0.5 * (0.5 - fz) ** 2, 0.75 - fz * fz, 0.5 * (0.5 + fz) ** 2], out = 1 - spring.v; let v = 0;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const c = at(w, i0 + a, j0 + b); v += wx[a + 1] * wz[b + 1] * (c < 0 ? out : land.cold[c]); } return v;
  }
  function drawSnow(w, hope) {
    const L = land.made, { xs, zs, nx, nz, S, Yg, Ys, bump, L0 } = L, P = S.pos.array, K = S.col.array, cx = (w.W - 1) / 2, cz = 1;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const o = i + j * nx, x = xs[i], z = zs[j], inn = x > -1.6 && x < w.W + 0.6 && z > -1.6 && z < w.D + 0.6; let v = inn ? coldAt(w, x, z) : spring.v ? 1 - soft(0, 1, spring.v * 5 - hypot(x - cx, z - cz) * 0.1) : 1; v += bump[o] * 1.4 * (v > 0.02 && v < 0.98 ? 1 : 0);
      const th = soft(0.44, 0.78, v); Ys[o] = Yg[o] + th * (0.2 + bump[o]) - (1 - th) * 0.09; P[o * 3 + 1] = Ys[o]; let h = 0; if (hope && inn) { const c = at(w, round(x), round(z)); h = c >= 0 && hope[c] ? 1 : 0; } const q = L0[o]; K[o * 3] = mixn(mixn(SNOW.r, STEEP.r, q), HOPE.r, h); K[o * 3 + 1] = mixn(mixn(SNOW.g, STEEP.g, q), HOPE.g, h); K[o * 3 + 2] = mixn(mixn(SNOW.b, STEEP.b, q), HOPE.b, h);
    }
    S.pos.needsUpdate = S.col.needsUpdate = true; normals(S, xs, zs, Ys);
  }

  // ---- crowds of one shape ----
  await tell('Knitting the neighbours', 0.35);
  const flocks = {}, flock = (name, geo, most, shadow = true) => { const f = new Flock(THREE, geo, dyed, most, { tint: 4, shadow, catches: true }); f.mesh.name = name; scene.add(f.mesh); return (flocks[name] = f); }, white = [1, 1, 1];
  for (const f of FIGURES) flock(f, figure(THREE, f), { arm: 160, bee: 40, bird: 40 }[f] ?? 34);
  for (const p of PROPS) flock(p, prop(THREE, p), { puff: 160, petal: 260, stitch: 260, tuft: 420, bloom: 560, bulb: 90, flag: 90, flame: 80, note: 60, heart: 60, zed: 40, snowball: 220 }[p] ?? 24, !['petal', 'puff', 'zed', 'note', 'heart', 'snowball', 'tuft', 'bloom', 'stitch', 'bulb', 'flag', 'flame'].includes(p));
  pines.flock = flock('pine', farPine(THREE, true), 130); pines.green = flock('pine2', farPine(THREE, false), 130); flock('cloud', cloud(THREE), 8, false);
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S3 = new THREE.Vector3();
  const mat = (x, y, z, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx, m = M) => m.compose(V.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), S3.set(sx, sy, sz));
  const send = (name, m, c = white) => { const f = flocks[name]; if (f.n >= f.most) return; const i = f.n++; m.toArray(f.at.array, i * 16); const a = f.tint.array; a[i * 4] = c[0]; a[i * 4 + 1] = c[1]; a[i * 4 + 2] = c[2]; a[i * 4 + 3] = 1; f.dyed = true; };
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, coats = Object.fromEntries(COATS.map((c) => [c, rgb(c)])), TINT = { mustard: rgb(C.mustard), brick: rgb(C.brick), cream: rgb(C.white), rose: rgb(C.rose), teal: rgb(C.teal), sky: rgb(C.sky), plum: rgb(C.plum), grey: rgb('#b9b5ad'), moss: rgb('#93a04f'), moss2: rgb('#a7ab58'), honey: rgb(C.honey) }, PETALS = [TINT.rose, TINT.cream, TINT.mustard, TINT.brick, TINT.plum];

  // ---- what stands on the hill ----
  const geos = new Map(), geo = (key, f) => { let g = geos.get(key); if (!g) geos.set(key, (g = f())); return g; };
  const houseGeo = (w, p, top) => { const same = (d) => { const c = at(w, p.i + d, p.j); if (c < 0 || w.lv[c] !== w.lv[at(w, p.i, p.j)]) return false; const q = w.p[w.grid[c][p.y]]; return q?.kind === 'house'; }, l = same(-1), r = same(1); return geo(`h${p.hue}${min(1, p.y)}${(p.hue + p.y) % 5}${l}${r}${top}`, () => storey(THREE, p.hue, p.y, l, r, top)); };
  const topAt = (w, p) => { const s = w.grid[at(w, p.i, p.j)], n = w.p[s[p.y + 1]]; return !n ? 'roof' : n.kind === 'house' ? 'none' : 'deck'; };
  const pieceGeo = (w, p) => (p.kind === 'house' ? houseGeo(w, p, topAt(w, p)) : geo(`${p.kind}${['tree', 'bed'].includes(p.kind) ? p.hue : 0}`, () => thing(THREE, p.kind, p.hue)));
  const pieces = new Map(), pieceRoot = new THREE.Group(), marks = new Map(), markRoot = new THREE.Group(); scene.add(pieceRoot, markRoot);
  const DECKS = ['wreath', 'sill', 'lights', 'wool', 'blossom', 'fruit', 'kite', 'petals']; for (const d of DECKS) geo(`+${d}`, () => deck(THREE, d));
  function syncPieces(w) {
    for (const [id, o] of pieces) if (!w.p[id]) { pieceRoot.remove(o.mesh); pieces.delete(id); }
    for (const id in w.p) { const p = w.p[id]; let o = pieces.get(id); if (!o) { const mesh = new THREE.Mesh(pieceGeo(w, p), wool); mesh.castShadow = mesh.receiveShadow = true; mesh.name = p.kind; pieceRoot.add(mesh); o = { mesh, p, t: 9, wob: 0, x: p.i, y: baseOf(w, p), z: p.j, decks: new Map() }; pieces.set(id, o); } o.p = p; const g = pieceGeo(w, p); if (o.mesh.geometry !== g) o.mesh.geometry = g; o.want = new Set(); o.small = 1; }
    for (const m of w.met) { const d = MEET[m.key].deck; if (!d) continue; const id = [m.a, m.b].find((x) => w.p[x]?.kind === d.on), o = pieces.get(String(id)); if (!o) continue; if (d.what === 'shrunk') o.small = 0.62; else o.want.add(d.what); }
    for (const o of pieces.values()) { for (const [d, mesh] of o.decks) if (!o.want.has(d)) { o.mesh.remove(mesh); o.decks.delete(d); } for (const d of o.want) if (!o.decks.has(d) && geos.has(`+${d}`)) { const mesh = new THREE.Mesh(geos.get(`+${d}`), wool); mesh.castShadow = true; o.mesh.add(mesh); o.decks.set(d, mesh); } }
  }
  const markGeo = (id) => geo(`m${id}`, () => big(THREE, id)), moveGeo = (id) => geo(`m${id}*`, () => big(THREE, id + 'Move'));
  function syncMarks(w) {
    for (const m of w.marks) {
      let o = marks.get(m.id); if (!o) { const g = new THREE.Group(), base = new THREE.Mesh(markGeo(m.id), wool), mg = moveGeo(m.id), move = mg ? new THREE.Mesh(mg, wool) : null; for (const q of [base, move]) if (q) { q.castShadow = q.receiveShadow = true; g.add(q); } markRoot.add(g); marks.set(m.id, (o = { g, base, move, on: 0, wob: 0, spin: 0 })); }
      o.g.position.set(m.x, groundAt(w, m.x, m.z), m.z); o.m = m; if (m.awake !== o.was) { o.was = m.awake; o.base.material = m.awake ? wool : frost; if (o.move) o.move.material = m.awake ? wool : frost; o.on = m.awake ? (app.hurrying || stand.fresh ? 1 : o.on) : 0; }
    }
  }
  const man = { mesh: new THREE.Mesh(figure(THREE, 'man'), wool), x: 0, z: 0, fx: 0, fz: 0, k: 1, yaw: 0, hop: 0, last: -1 }; man.mesh.castShadow = true; man.mesh.name = 'snowman'; scene.add(man.mesh);
  const ghosts = new THREE.Mesh(geo('fire0', () => thing(THREE, 'fire')), ghost); ghosts.visible = false; ghosts.name = 'ghost'; scene.add(ghosts);

  // ---- little things that fly ----
  const bits = [], fly = (kind, x, y, z, o = {}) => { if (app.hurrying || bits.length > 420) return; bits.push({ kind, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, t: 0, life: 1, size: 1, spin: 0, c: white, wait: 0, ...o }); };
  const burst = (kind, x, y, z, n, o = {}) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(), s = (o.speed ?? 1) * (0.6 + Math.random() * 0.7); fly(kind, x + cos(a) * (o.r ?? 0.2), y, z + sin(a) * (o.r ?? 0.2), { vx: cos(a) * s, vz: sin(a) * s, vy: (o.up ?? 1) * (0.7 + Math.random() * 0.6), g: o.g ?? 4, life: (o.life ?? 0.8) * (0.8 + Math.random() * 0.4), size: (o.size ?? 1) * (0.7 + Math.random() * 0.6), c: o.colors ? o.colors[floor(Math.random() * o.colors.length)] : o.c ?? white, spin: (Math.random() - 0.5) * 8 }); } };

  // ---- the hill on the title: somebody's afternoon ----
  const stand = { w: null, now: null, crowd: [], met: -1, fresh: true, eve: 0, t: 0, hope: null, hopeKey: '', links: [], names: [], shaken: 0 };
  const numbers = Object.fromEntries(Object.entries(app.game.numbers).map(([k, v]) => [k, v.v]));
  function titleHill(tall) { const rng = makeRng(20), w = newHill({ rng, n: numbers, options: { tall } }); grow(w, { n: numbers, rng, until: (x) => x.awake >= 6 && !x.eve }); w.cur = null; w.man = 4; w.title = true; return w; }

  const frame = new Frame(), pics = new Map();
  /** A card's picture, made once. */
  const picture = (name, px = 150) => { const key = `${name}${px}`; let p = pics.get(key); if (!p) { const g = name === 'fire' ? geo('lit', () => lit(THREE)) : name === 'house' ? geo('card', () => storey(THREE, 0, 0, false, false, 'roof')) : KINDS[name] ? geo(`${name}${['tree', 'bed'].includes(name) ? 1 : 0}`, () => thing(THREE, name, 1)) : name === 'man' ? man.mesh.geometry : MARKS[name] ? geo(`whole${name}`, () => whole(THREE, name)) : name.startsWith('folk') ? figure(THREE, name) : flocks[name]?.mesh.geometry?.flat ? flocks[name].mesh.geometry : prop(THREE, name); pics.set(key, (p = flatPicture(app.env, g, px, { yaw: name === 'man' || name.startsWith('folk') ? -0.35 : -0.55, pitch: name === 'man' ? 0.12 : 0.42, tint: name === 'sheep' ? [0.95, 0.92, 0.86] : undefined }))); } return p; };

  function enter(w) {
    stand.now = w; stand.fresh = true; stand.boxKey = ''; stand.met = -1; stand.hopeKey = ''; stand.names.length = 0; bits.length = 0; spring.v = spring.to = w.free || w.eve?.last ? 1 : 0; for (const [id, o] of pieces) { pieceRoot.remove(o.mesh); pieces.delete(id); } buildLand(w); for (let c = 0; c < land.cold.length; c++) land.cold[c] = w.warm[c] ? 0 : 1; land.dirty = true; syncPieces(w); syncMarks(w); stand.eve = w.eve ? 1 : 0; for (const o of marks.values()) o.on = o.m.awake ? 1 : 0;
    const s = w.spots[w.man] ?? w.spots[0]; man.x = man.fx = s[0]; man.z = man.fz = s[1]; man.k = 1; man.last = w.man; man.away = w.free ? 1 : 0; frame.cut(); stand.fresh = false; drawSnow(w, null);
  }
  const plop = (id) => { const o = pieces.get(String(id)); if (o) { o.t = 0; } };
  const shiver = (w, i, j, k = 1) => { for (const o of pieces.values()) { const d = hypot(o.p.i - i, o.p.j - j); if (d < 2 && d > 0) o.wob = max(o.wob, k * (1 - d * 0.35)); } };
  const S = app.sound, note = (k) => 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][min(10, k)] / 12), pan = (i, w) => (i / (w.W - 1) - 0.5) * 0.8;
  const run = { chain: 0 };

  // ---- from the glass to a square ----
  const ray = { a: new THREE.Vector3(), b: new THREE.Vector3() };
  function project(u, v) {
    const w = stand.now, box = hits(app, u * app.w, v * app.h); if (!w) return { x: 0, z: 0, box }; ray.a.set(u * 2 - 1, 1 - v * 2, -1).unproject(camera); ray.b.set(u * 2 - 1, 1 - v * 2, 1).unproject(camera).sub(ray.a).normalize();
    // the first thing in the way; and where nothing more can go on that, the free square that it hides, since one builds far more often than one picks up
    const { a, b } = ray; let k = b.y < 0 ? max(0, (7 - a.y) / b.y) : 0, x = 0, z = 0, skip = -1, front = null; const kind = w.title ? null : held(w);
    for (let g = 0; g < 460; g++, k += 0.055) {
      x = a.x + b.x * k; z = a.z + b.z * k; const y = a.y + b.y * k, i = round(x), j = round(z), c = at(w, i, j); if (y < -3) break; let h = groundAt(w, x, z), on = false; if (c >= 0 && c !== skip && abs(x - i) < 0.4 && abs(z - j) < 0.36) { const s = w.grid[c]; if (s.length) { h = rise(w, i, j) + s.length * STOREY * 0.8; on = true; } }
      if (y > h) continue; if (on && kind && !front && !room(w, kind, i, j).ok) { front = [x, z]; skip = c; continue; } break;
    }
    if (front) { const i = round(x), j = round(z); if (!room(w, kind, i, j).ok || hypot(i - round(front[0]), j - round(front[1])) > 1.5) [x, z] = front; }
    return { x, z, fx: front ? front[0] : x, fz: front ? front[1] : z, box };
  }
  app.devices.seats[0].project = project;

  const o = {}; let clock = 0, slow = 0;
  function people(w, t, dt) {
    if (stand.met !== w.met.length + w.placed * 1000 + w.awake * 1e6) { stand.met = w.met.length + w.placed * 1000 + w.awake * 1e6; stand.crowd = crowd(w); stand.jumpers = !!w.found['house|sheep']; stand.houses = Object.values(w.p).filter((p) => p.kind === 'house' && p.y === 0); }
    const e = w.eve, party = e ? soft(0.2, 1.6, e.t) * (e.read ? 1 - soft(e.read + 0.1, e.read + 0.7, e.t) : 1) : 0, m = e ? w.marks.find((q) => q.id === e.mark) : null; let k = 0;
    for (const f of stand.crowd) {
      pose(f, w, t, o); const folk = f.who === 'folk', free = !f.on && f.pose !== 'nap' && f.pose !== 'buzz' && f.who !== 'pumpkin'; const piece = pieces.get(String(f.born)), late = piece ? min(1, max(0, (piece.t - 0.25 - f.seed * 0.3) / 0.9)) : 1; if (late <= 0) continue;
      if (party && free) { const a = (k++ / 14) * TAU + 0.4, R = (m.cells.length > 1 ? 1.5 : 1) + (k > 14 ? 0.55 : 0), x = m.x + cos(a) * R * 1.05, z = m.z + sin(a) * R * 0.9 + 0.1, y = groundAt(w, x, z), h = abs(sin(t * 6 + k)); o.y = mixn(o.y, y, party) + h * 0.12 * party + sin(party * PI) * 0.3; o.x = mixn(o.x, x, party); o.z = mixn(o.z, z, party); o.yaw = mixn(o.yaw, atan2(m.x - x, m.z - z) * 0.35 + sin(t * 3 + k) * 0.4, party); o.l = mixn(o.l, 2.2 + sin(t * 8 + k) * 0.6, party); o.r = mixn(o.r, 2.2 - sin(t * 8 + k) * 0.6, party); o.held = party > 0.5 ? null : o.held; o.pitch *= 1 - party; o.roll = 0.1 * sin(t * 6 + k) * party; }
      if (late < 1) { const h = stand.houses[floor(f.seed * 97) % max(1, stand.houses.length)], q = 1 - (1 - late) ** 2; if (h && free) { const hx = h.i - 0.13, hz = h.j + 0.5; o.x = mixn(hx, o.x, q); o.z = mixn(hz, o.z, q); o.y = mixn(groundAt(w, hx, hz), o.y, q) + abs(sin(late * PI * 3)) * 0.22; } else o.y += (1 - q) * 0.7; const g = soft(0, 0.3, late); o.sx *= g; o.sy *= g; }
      const c = folk ? coats[f.coat] : f.who === 'bird' ? PETALS[floor(f.seed * 5)] : white, big2 = f.who === 'kitten' ? 0.6 : f.who === 'bear' ? 1.06 : folk ? 0.9 : 1, name = folk ? `folk${f.v}` : f.who === 'kitten' ? 'cat' : f.who; if (o.aloft) { const b = marks.get('balloon'); o.y += b?.lift ?? 0; }
      mat(o.x, o.y, o.z, o.yaw, o.pitch, o.roll, o.sx * big2, o.sy * big2); send(name, M, c);
      if (folk) for (const s of [-1, 1]) { const up = s < 0 ? o.l : o.r; mat(s * 0.095, 0.225, 0.0, 0, -o.out * min(1, 0.4 + up * 0.4), s * min(2.75, up), 1, 1, 1, M2); M2.premultiply(M); send('arm', M2, c); }
      if (o.held && flocks[o.held]) { mat(o.hx, o.hy, o.hz, 0, 0, 0, 1, 1, 1, M2); M2.premultiply(M); send(o.held, M2); }
      if (o.lap) { mat(0, 0.12, 0.17, 0.3, 0, 0, 0.72, 0.55, 0.72, M2); M2.premultiply(M); send('cat', M2); }
      if (f.swing && f.on !== 'bell') { mat(f.x, f.y + 0.94, f.z, 0, 0, 0); const a = o.swing; mat(f.x, f.y + 0.94 - cos(a) * 0.72, f.z + sin(a) * 0.72, 0, -a, 0, 1, 1, 1, M2); send('seat', M2); }
      if (o.kite) { mat(o.x + 0.1, o.y + 1.0 + 0.1 * sin(t * 2), o.z - 0.2, 0.2, 0, 0.35 + 0.1 * sin(t * 2), 1.2, 1.2, 1.2, M2); send('kiteup', M2); }
      if (o.over && late >= 1) { const p = (t * 0.55 + f.seed * 5) % 1.6; if (p < 1) { const g = sin(p * PI); mat(o.x + 0.12 + sin(p * 7 + f.seed * 9) * 0.05, o.y + (f.who === 'bear' ? 0.85 : f.pose === 'nap' ? 0.42 : 0.68) * o.sy + p * 0.35, o.z + 0.05, 0.2, 0, sin(p * 5) * 0.3, g * (o.over === 'puff' ? 0.6 : 1.05), undefined, undefined, M2); send(o.over, M2); } }
    }
    // one neighbour for each cottage goes for a stroll: from door to door along the hill
    if (stand.houses?.length > 1) stand.houses.slice(0, 12).forEach((h, i) => { const n = stand.houses.length, leg = t * 0.12 + i * 0.37, k0 = floor(leg), q = leg - k0, g = stand.houses[(i + k0 * 3) % n], u = stand.houses[(i + (k0 + 1) * 3) % n]; if (g === u || q > 0.86) return; const s = q / 0.86, x = mixn(g.i, u.i, s) + 0.32 * sin(s * PI), z = mixn(g.j, u.j, s) + 0.5, c = at(w, round(x), round(z)); if (c < 0 || !w.warm[c]) return; const y = groundAt(w, x, z) + abs(sin(t * 7 + i)) * 0.05, gr = soft(0, 0.06, s) * (1 - soft(0.94, 1, s)); mat(x, y, z, atan2(u.i - g.i, u.j - g.j + 0.6), 0, 0.05 * sin(t * 7 + i), 0.95 * gr); send(`folk${i % 4}`, M, coats[COATS[(i * 3) % 10]]); for (const sd of [-1, 1]) { mat(sd * 0.095, 0.225, 0, 0, 0.6 * sin(t * 7 + i) * sd, sd * 0.2, 1, 1, 1, M2); M2.premultiply(M); send('arm', M2, coats[COATS[(i * 3) % 10]]); } });
  }

  const show = {
    picture, stand, get world() { return stand.now; },
    /** Where a square is on the glass, in CSS pixels, `up` above its ground. */
    glass(i, j, up = 0) { const w = stand.now; V.set(i, rise(w, i, j) + up, j).project(camera); return { x: (V.x * 0.5 + 0.5) * app.w, y: (0.5 - V.y * 0.5) * app.h }; },
    begin(w) { enter(w); },
    on: {
      put(e) { const w = stand.now; syncPieces(w); plop(e.id); stand.hopeKey = ''; if (app.hurrying) { const p = pieces.get(String(e.id)); if (p) p.t = 9; return; } shiver(w, e.i, e.j); run.chain = 0; const y = rise(w, e.i, e.j) + e.y * STOREY; burst('tuft', e.i, y + 0.05, e.j, 7, { r: 0.36, speed: 1.1, up: 1.7, g: 7, life: 0.6, c: TINT.moss }); burst('puff', e.i, y + 0.04, e.j, 6, { r: 0.4, speed: 0.8, up: 0.4, g: 0.6, life: 0.55, size: 0.6 }); S.play('put', { pan: pan(e.i, w), pitch: note(w.lv[at(w, e.i, e.j)] + e.y) }); app.devices.seats[0].rumble?.(0.25, 0.35, 70); },
      met(e) { const w = stand.now; syncPieces(w); if (app.hurrying) return; const k = run.chain++; if (e.first) { const y = rise(w, e.i, e.j) + 0.8; if (!k) for (const n of stand.names) n.t = max(n.t, 1.95); stand.names.push({ key: e.kind, i: e.i, j: e.j, t: -k * 0.22 }); burst('heart', e.i, y, e.j, 3, { r: 0.15, speed: 0.6, up: 1.5, g: 1.2, life: 1.1, size: 1.1 }); S.play('meet', { wait: 0.12 + k * 0.13, pitch: note(2 + k), pan: pan(e.i, w) }); } else S.play('again', { wait: 0.1 + k * 0.09, pitch: note(1 + k), pan: pan(e.i, w) }); },
      thaw(e) { const w = stand.now; stand.hopeKey = ''; if (app.hurrying) { for (const c of e.cells) land.cold[c] = 0; land.dirty = true; return; } for (const c of e.cells.slice(0, 40)) { const i = c % w.W, j = floor(c / w.W); burst('snowball', i, rise(w, i, j) + 0.15, j, 5, { r: 0.35, speed: 0.7, up: 1.6, g: 5, life: 0.8, size: 0.8 }); } S.play('thaw', { gain: min(1, 0.4 + e.much * 0.08), pan: pan(e.cells[0] % w.W, w) }); },
      wake(e, a) { const w = stand.now; syncMarks(w); if (e.last) spring.to = 1; if (app.hurrying) { spring.v = spring.to; marks.get(e.mark).on = 1; return; } const y = groundAt(w, e.x, e.z); burst('snowball', e.x, y + 0.5, e.z, 34, { r: 0.6, speed: 2.2, up: 4, g: 8, life: 1.3, size: 1.4 }); burst('petal', e.x, y + 1.2, e.z, 26, { r: 0.4, speed: 1.6, up: 3.4, g: 2.4, life: 2.6, size: 1.3, colors: PETALS }); S.play('wake'); S.play(`wake-${e.mark}`, { wait: 0.5 }); S.duck(0.5, 1.4); stand.shaken = a.settings.shake; a.devices.seats[0].rumble?.(0.6, 0.5, 260); },
      fold() { S.play('paper'); }, dawn(e) { const w = stand.now; if (!app.hurrying) S.play('dawn'); },
      granted(e) { const w = stand.now; if (app.hurrying) return; burst('heart', e.i, rise(w, e.i, e.j) + 0.7, e.j, 12, { r: 0.2, speed: 1.2, up: 2.6, g: 2.2, life: 1.5, size: 1.4 }); S.play('granted', { wait: 0.3 }); },
      lift(e) { const w = stand.now; syncPieces(w); stand.hopeKey = ''; if (app.hurrying) return; burst('puff', e.i, rise(w, e.i, e.j) + 0.2, e.j, 6, { r: 0.3, speed: 0.6, up: 1, g: 1, life: 0.5, size: 0.6 }); shiver(w, e.i, e.j, 0.6); S.play('lift', { pan: pan(e.i, w) }); },
      cold(e) { const w = stand.now; if (app.hurrying) return; const y = rise(w, e.i, e.j) + 0.3; if (!man.away) { const T = 0.55; fly('snowball', man.x, man.mesh.position.y + 0.6, man.z, { vx: (e.i - man.x) / T, vz: (e.j - man.z) / T, vy: (y - man.mesh.position.y - 0.6) / T + 4.5 * T, g: 9, life: T, size: 1.6, land: () => burst('snowball', e.i, y, e.j, 9, { speed: 1, up: 1.8, g: 7, life: 0.5, size: 0.8 }) }); man.hop = 1; S.play('throw'); S.play('cold', { wait: T }); } else S.play('cold'); },
      knock(e) { const m = marks.get(e.mark); if (m) m.wob = 1; if (!app.hurrying) S.play(m?.m.awake ? 'again' : 'cold'); }, nothing() { S.play('no'); }, nudge() { S.play('tick', { gain: 0.5 }); }, pick() { S.play('tick'); stand.hopeKey = ''; }, shuffle() { S.play('shuffle'); stand.hopeKey = ''; }, drawn() {}, closer() { S.play('tick'); },
    },
    hero() { const w = stand.now; if (!w || w.title || !w.cur || w.eve) return null; const [i, j] = w.cur; return { x: i, y: rise(w, i, j) + 0.4, z: j, r: 0.4 }; },
    draw(world, alpha, a, dt) {
      const pane = a.pane, tall = pane.h > pane.w; let w = world; if (!w) { if (!stand.w || stand.w.W !== (tall ? 9 : 13)) stand.w = titleHill(tall); w = stand.w; } if (stand.now !== w) enter(w);
      const pausing = a.screen === 'pause', step = pausing ? 0 : min(dt, 0.05); clock += step; const t = w.title ? clock : w.t, title = !!w.title;
      // evening comes with every letter
      const e = w.eve, dusk = title ? 0 : e && !e.read ? (e.last ? 0.06 : 1) : 0; stand.eve += (dusk - stand.eve) * (1 - exp(-step * (dusk ? 2.2 : 1.8))); const E1 = stand.eve, warm = w.awake / 8;
      sun.color.copy(DAY.sun).lerp(EVE.sun, E1); sun.intensity = mixn(3.3, 2.5, E1); sky.color.copy(DAY.sky).lerp(EVE.sky, E1); sky.groundColor.copy(DAY.low).lerp(EVE.low, E1); sky.intensity = mixn(1.9, 1.7, E1); air.value.copy(DAY.air).lerp(EVE.air, E1); high.value.copy(DAY.high).lerp(EVE.high, E1); mats.night.value = mixn(0.12, 1.0, E1);
      const cx = (w.W - 1) / 2, cz = (w.D - 1) / 2; sun.target.position.set(cx, 1, cz); sun.position.set(cx - mixn(9, 13, E1), mixn(14, 7.5, E1), cz + mixn(7, 6, E1));
      // the snow draws back
      let moved = false; for (let c = 0; c < land.cold.length; c++) { const to = w.warm[c] ? 0 : 1; if (land.cold[c] !== to) { const d = to - land.cold[c]; land.cold[c] = abs(d) < 0.01 ? to : land.cold[c] + d * (1 - exp(-step * 3.4)); moved = true; } } if (spring.v !== spring.to) { spring.v = min(spring.to, spring.v + step * 0.22); moved = true; }
      // what is held, where it would go and what it would do there
      const live = world && a.screen === 'play' && !e && w.cur && !(a.touching && !w.aim && !w.drag), k0 = held(w), key = live ? `${w.cur}|${k0}|${w.placed}|${w.awake}|${w.met.length}` : ''; if (key !== stand.hopeKey) { stand.hopeKey = key; stand.links = []; stand.can = null; let hope = null; if (live) { const [i, j] = w.cur, r = (stand.can = room(w, k0, i, j)); if (r.ok) { stand.links = meets(w, k0, i, j, r.y); const h = warmth(w, a.match.n ?? numbers, { i, j, heat: heatOf(k0, stand.links.length) + 0.42 * stand.links.length * 0.6 }), n = a.match.n ?? numbers; hope = h.map((v, c) => (!w.warm[c] && v >= needs(w, n, c) ? 1 : 0)); if (!hope.some(Boolean)) hope = null; const p = { kind: k0, i, j, y: r.y, hue: hueOf(w) }; ghosts.geometry = k0 === 'house' ? geo(`ghost${p.hue}${r.y > 0}`, () => storey(THREE, p.hue, min(1, r.y), false, false, 'roof')) : pieceGeo(w, p); } } if (hope || stand.hope) land.dirty = true; stand.hope = hope; }
      if ((moved && (++slow % 2 || a.hurrying)) || land.dirty) { drawSnow(w, stand.hope); land.dirty = moved; }
      for (const n in flocks) flocks[n].begin();
      // land
      pines.list.forEach(([x, y, z, s, yaw], i) => { const g = spring.v ? soft(0, 1, spring.v * 5 - hypot(x - cx, z - 1) * 0.1) : 0; mat(x, y - 0.05, z, yaw, 0, 0.02 * sin(clock + i), s); send(g > 0.5 ? 'pine2' : 'pine', M); });
      for (let i = 0; i < 6; i++) { const x = ((i * 9.7 + clock * 0.16) % 60) - 24, y = 9.5 + (i % 3) * 1.6; mat(x + cx - 6, y, -13 - (i % 2) * 7, 0.1, 0, 0, 1.6 + (i % 3) * 0.5); send('cloud', M); }
      for (let c = 0; c < w.warm.length; c++) { const v = land.cold[c]; if (v > 0.9 || !w.warm[c]) continue; const i = c % w.W, j = floor(c / w.W), full = w.grid[c].length || markAt(w, i, j), g = 1 - v; for (let k = 0; k < 4; k++) { const x = i + (hash(c * 4 + k, 1) - 0.5) * 0.9, z = j + (hash(c * 4 + k, 2) - 0.5) * 0.9; if (full && abs(x - i) < 0.42 && abs(z - j) < 0.42) continue; const pick = hash(c * 4 + k, 3), y = groundAt(w, x, z), s = g * (0.75 + pick * 0.6); mat(x, y - 0.01, z, pick * 9, 0.08 * sin(t * 1.4 + x * 2), 0.1 * sin(t * 1.7 + x + z), s); if (pick < 0.32 + warm * 0.3) send('bloom', M, PETALS[floor(pick * 97) % 5]); else send('tuft', M, k % 2 ? TINT.moss : TINT.moss2); } }
      if (spring.v > 0) for (let i = 0; i < 230; i++) { const x = cx + (hash(i, 21) - 0.5) * (w.W + 22), z = hash(i, 22) * (w.D + 13) - 7; if (x > -1 && x < w.W && z > -0.8 && z < w.D) continue; const g = soft(0, 1, spring.v * 5 - hypot(x - cx, z - 1) * 0.1); if (g > 0.02) { mat(x, landAt(w, x, z) - 0.01, z, i, 0.08 * sin(t * 1.4 + x), 0.1 * sin(t * 1.7 + z), g * (1.1 + hash(i, 23))); send('bloom', M, PETALS[i % 5]); } }
      // things
      for (const q of pieces.values()) {
        const { mesh, p } = q; q.t += step; q.wob *= exp(-step * 3.5); let y = q.y = baseOf(w, p), sq = 1; const fall = 0.17; if (q.t < fall) { y += (1 - (q.t / fall) ** 2) * 1.1; sq = 1.18; } else { const k = q.t - fall; sq = 1 - 0.34 * exp(-k * 7.5) * cos(k * 24); } sq += q.wob * 0.09 * sin(clock * 21 + p.i);
        let yaw = 0, roll = q.wob * 0.05 * sin(clock * 17 + p.j), z = p.j; if (p.kind === 'sheep' || p.kind === 'cat') { const s = p.id * 1.7; yaw = 0.7 * sin(t * 0.35 + s) + 0.25; if (p.kind === 'sheep') y += max(0, sin(t * 2.1 + s) - 0.9) * 1.2; } if (p.kind === 'tree') roll += 0.018 * sin(t * 1.1 + p.i); const wide = 1 / sqrt(max(0.4, sq)); const sm = q.small ?? 1; mesh.position.set(p.i, y, z); mesh.rotation.set(0, yaw, roll); mesh.scale.set(wide * sm, sq * sm, wide * sm);
        if (p.kind === 'house' && topAt(w, p) === 'roof') { for (let k = 0; k < 2; k++) { const b = (t * 0.28 + k / 2 + p.id * 0.31) % 1; mat(p.i + 0.2 + b * 0.35 + 0.04 * sin(b * 9), y + STOREY + 0.58 + b * 0.75, z - 0.13, b * 3, 0, 0, sin(b * PI) * (0.5 + b * 0.7)); send('puff', M); } }
        if (p.kind === 'fire' || p.kind === 'oven') { const n = p.kind === 'fire' ? 3 : 0; for (let k = 0; k < n; k++) { const s = 0.9 + 0.22 * sin(t * (9 + k * 2) + k * 2 + p.id); mat(p.i + cos(k * 2.1) * 0.07, y + 0.05, z + sin(k * 2.1) * 0.07, k + t, 0, 0.1 * sin(t * 7 + k), s * (k ? 0.75 : 1.1), s * (k ? 0.8 : 1.15)); send('flame', M); } if (p.kind === 'oven') { const b = (t * 0.33 + p.id * 0.4) % 1; mat(p.i + 0.12 + b * 0.25, y + 0.85 + b * 0.6, z - 0.12, 0, 0, 0, sin(b * PI) * 0.8); send('puff', M); } }
        if (p.kind === 'tub') for (let k = 0; k < 2; k++) { const b = (t * 0.4 + k / 2 + p.id * 0.23) % 1; mat(p.i + sin(k * 3 + p.id) * 0.18, y + 0.42 + b * 0.55, z - 0.08, 0, 0, 0, sin(b * PI) * 0.62); send('puff', M); }
        if (p.kind === 'kite') { const s = p.id; mat(p.i + 0.35 * sin(t * 0.9 + s), y + 1.45 + 0.16 * sin(t * 1.7 + s), z - 0.15, 0.2 * sin(t), 0, 0.3 * sin(t * 0.9 + s), 1.15); send('kiteup', M); for (let k = 1; k < 7; k++) { const b = k / 7; mat(p.i + 0.35 * sin(t * 0.9 + s) * b, y + 0.25 + (1.05 + 0.16 * sin(t * 1.7 + s)) * b, z - 0.15 * b, 0, 0, PI / 2, 0.45, 0.35); send('stitch', M, TINT.cream); } }
        if (p.kind === 'swing' && !stand.crowd.some((f) => f.swing && f.on === p.id)) { const s = 0.2 * sin(t * 2 + p.id); mat(p.i, y + 0.94 - cos(s) * 0.72, z + sin(s) * 0.72, 0, -s, 0); send('seat', M); }
        if (p.kind === 'bees') for (let k = 0; k < 2; k++) { mat(p.i + 0.36 * sin(t * 1.7 + k * 3 + p.id), y + 0.55 + 0.15 * sin(t * 2.9 + k), z + 0.3 * cos(t * 2.1 + k * 2), t * 1.7 + k, 0, 0, 1); send('bee', M); }
      }
      // strings from one to the other
      for (const m of w.met) { const l = MEET[m.key].link; if (!l) continue; const p = w.p[m.a], q = w.p[m.b]; if (!p || !q) continue; const o1 = pieces.get(String(m.a)); if (o1 && o1.t < 0.4) continue; const hy = (r) => baseOf(w, r) + (r.kind === 'lamp' ? 0.98 : r.kind === 'tub' ? 0.5 : 0.62), n = l === 'lights' ? 8 : 7; for (let k = 0; k <= n; k++) { const b = k / n, x = mixn(p.i, q.i, b), z = mixn(p.j, q.j, b) + 0.42, y = mixn(hy(p), hy(q), b) - 0.13 * sin(b * PI) + 0.01 * sin(t * 2 + k); if (l === 'lights') { mat(x, y, z - 0.42, 0, 0, 0, 1); send('bulb', M, PETALS[k % 4]); } else { mat(x, y, z, 0, 0.12 * sin(t * 2.4 + k), 0, 1); if (k % 2) send('flag', M, PETALS[(k + m.a) % 5]); else { mat(x, y, z, 0, 0, 0, 1.4, 0.35, 0.35); send('stitch', M, TINT.cream); } } } }
      // what slept
      for (const [id, q] of marks) {
        const m = q.m; if (!m.awake && !title) { const b = (clock * 0.3 + m.x * 0.37) % 2.4; if (b < 1) { mat(m.x + 0.35 + b * 0.25, q.g.position.y + (id === 'elder' ? 1.9 : id === 'mill' ? 1.6 : id === 'pond' || id === 'spring' || id === 'balloon' ? 0.5 : 1.2) + b * 0.5, m.z + 0.2, 0, 0, 0.25 * sin(b * 5), 1.9 * sin(b * PI)); send('zed', M); } } q.on = min(1, q.on + (m.awake ? step * 0.8 : 0)); q.wob *= exp(-step * 3); const on = q.on, pop = m.awake ? 1 + 0.25 * exp(-on * 6) * sin(on * 26) : 1, sh = q.wob * 0.05 * sin(clock * 30); q.g.rotation.z = sh; q.g.scale.set(1 / sqrt(pop), pop, 1 / sqrt(pop)); const y = q.g.position.y; if (!q.move) { if (id === 'spring' && m.awake) { const p = (t * 0.34) % 1, k = p < 0.6 ? sin((p / 0.6) * PI) ** 0.6 : 0; for (let i = 0; i < 9; i++) { const b = i / 8; mat(m.x + 0.03 * sin(t * 20 + i), y + 0.12 + b * k * 1.05, m.z, i, 0, 0, (0.7 + b * 0.5) * (k > 0.02 ? 1 : 0.3), undefined, undefined); send(i % 2 ? 'puff' : 'snowball', M); } for (let i = 0; i < 5; i++) { const b = (t * 0.5 + i / 5) % 1; mat(m.x + cos(i * 1.3) * b * 0.5, y + 0.3 + k * 0.9 * (1 - b * b) + 0.2, m.z + sin(i * 1.3) * b * 0.4, 0, 0, 0, sin(b * PI)); send('puff', M); } } if (id === 'pond' && m.awake) for (let i = 0; i < 3; i++) { const s = t * 0.35 + i * 2.1; mat(m.x + cos(s) * 0.5, y + 0.03 + 0.012 * sin(t * 3 + i), m.z + sin(s) * 0.42, -s, 0.05 * sin(t * 3 + i), 0, i ? (i === 2 ? 0.62 : 0.95) : 1); send('duck', M); } if (id === 'bear' && m.awake && !stand.crowd.some((f) => f.who === 'bear')) { mat(m.x + 0.08 * sin(t * 0.7), y, m.z + 0.52, 0.25 * sin(t * 0.7), 0, 0.05 * sin(t * 1.4), on); send('bear', M); } continue; }
        const v = q.move; if (id === 'bell') { v.position.set(0, 0.98, 0); v.rotation.x = 0; v.rotation.z = m.awake ? 0.5 * sin(t * 5.2) * (0.12 + exp(-((t * 0.12) % 1) * 5) + (1 - on)) : 0; } else if (id === 'round') { q.spin += step * (m.awake ? 0.8 : 0); v.rotation.y = q.spin; } else if (id === 'mill') { q.spin += step * (m.awake ? 1.1 : 0); v.position.set(0, 1.18, 0.42); v.rotation.z = q.spin + 0.4; }
        else if (id === 'balloon') { const gone = q.gone ?? 0, k = soft(0, 1, on); q.lift = m.awake ? 0.35 * k + 0.08 * sin(t * 0.9) : 0; v.scale.set(mixn(0.32, 1, k), mixn(0.2, 1.08, k), mixn(0.32, 1, k)); v.position.set(m.awake ? 0 : 0.1, mixn(0.2, 0.72, k), 0); if (m.awake) { q.g.position.y = groundAt(w, m.x, m.z) + q.lift + gone * 9; q.g.position.x = m.x + gone * 7; q.g.position.z = m.z - gone * 9; q.g.rotation.z = 0.03 * sin(t * 0.8); q.g.visible = gone < 1; } else { q.g.visible = true; q.gone = 0; } }
        else if (id === 'elder') { const k = m.awake ? soft(0, 1, on) : 0; v.visible = k > 0.01; v.scale.setScalar(max(0.01, mixn(0.3, 1, k) * (1 + 0.012 * sin(t * 1.2)))); v.position.y = mixn(0.7, 0, k); if (m.awake && !a.hurrying && (stand.pt = (stand.pt ?? 0) - step) < 0) { stand.pt = 0.12; fly('petal', m.x + (Math.random() - 0.5) * 2.4, y + 1.7 + Math.random(), m.z + Math.random() * 0.6, { vx: 0.5 + Math.random() * 0.5, vy: -0.25, vz: 0.5 + Math.random() * 0.5, g: 0.12, life: 6, size: 1.2, c: PETALS[floor(Math.random() * 2)], spin: 3 }); } }
      }
      people(w, t, step);
      // the one who writes
      const flying = (w.free || e?.last) && !title; if (man.last !== w.man && !flying) { man.last = w.man; const s = w.spots[w.man]; man.fx = man.x; man.fz = man.z; man.tx = s[0]; man.tz = s[1]; man.k = 0; if (!a.hurrying && !title) S.play('trudge'); }
      if (flying) { const b = w.marks.find((m) => m.id === 'balloon'), q = marks.get('balloon'), go = w.free ? 1 : soft(0, 1, (e.t - 3) / 9); q.gone = go; man.away = go >= 1 ? 1 : 0; const k = soft(0, 1, (e?.t ?? 9) / 2.4), hx = mixn(man.x, b.x, k), hz = mixn(man.z, b.z, k); if (k < 1) man.mesh.position.set(hx, groundAt(w, hx, hz) + abs(sin(k * PI * 4)) * 0.4 + k * 0.5, hz); else man.mesh.position.set(q.g.position.x, q.g.position.y + 0.1, q.g.position.z); man.mesh.rotation.set(0, 0.2, 0.06 * sin(clock * 2)); man.mesh.visible = go < 1; man.mesh.scale.setScalar(0.98); }
      else { if (man.k < 1) { man.k = min(1, man.k + step / 3); const k = man.k * man.k * (3 - 2 * man.k); man.x = mixn(man.fx, man.tx, k); man.z = mixn(man.fz, man.tz, k); } const c = at(w, round(man.x), round(man.z)), y = groundAt(w, man.x, man.z) + (c >= 0 ? soft(0.44, 0.78, land.cold[c]) * 0.2 : 0.2), hopy = man.k < 1 ? abs(sin(man.k * PI * 9)) * 0.16 : abs(sin(man.hop * PI)) * 0.2; man.hop = max(0, man.hop - step * 2.5); const lookx = w.cur ? w.cur[0] - man.x : 0, lookz = w.cur ? w.cur[1] - man.z : 1, yaw = man.k < 1 ? atan2(man.tx - man.fx, man.tz - man.fz) : max(-0.7, min(0.7, atan2(lookx, max(2, lookz)))); man.yaw += (yaw - man.yaw) * (1 - exp(-step * 5)); man.mesh.position.set(man.x, y + hopy, man.z); man.mesh.rotation.set(0, man.yaw, 0.05 * sin(clock * 1.6) + (man.k < 1 ? 0.12 * sin(man.k * PI * 9) : 0)); man.mesh.scale.setScalar(1.12); man.mesh.visible = true; man.away = 0; if (title || (w.warm[c] && w.awake < 8)) man.mesh.visible = true; }
      // the ring under the pointer, and threads to whoever would meet
      ghosts.visible = false; if (live && stand.can) { const [i, j] = w.cur, r = stand.can, s = w.grid[at(w, i, j)], y0 = rise(w, i, j) + (r.ok && r.y ? r.y * STOREY : 0) + (r.why === 'cold' ? 0.22 : 0.03), tint = r.ok ? TINT.brick : r.why === 'cold' ? TINT.sky : TINT.teal, beat = 0.02 * sin(clock * 5); for (let k = 0; k < 16; k++) { const side = floor(k / 4), b = (k % 4 + 0.5) / 4 - 0.5, R = 0.5 + beat, x = [b, R, -b, -R][side], z = [-R, b, R, -b][side]; mat(i + x * (side % 2 ? 1 : 1), y0 + 0.02, j + z, side % 2 ? PI / 2 : 0, 0, 0, 1.35); send('stitch', M, tint); }
        if (r.ok) { ghosts.visible = true; const y = rise(w, i, j) + r.y * STOREY; ghosts.position.set(i, y + 0.1 + 0.03 * sin(clock * 4), j); ghosts.rotation.y = 0; for (const l of stand.links) { const p = w.p[l.with], m = p ? null : w.marks.find((q) => q.id === l.with), tx = p ? p.i : m.x, tz = p ? p.j : m.z, ty = p ? baseOf(w, p) + 0.75 : groundAt(w, m.x, m.z) + 0.9, sy = y + 0.75, up = p && p.i === i && p.j === j; if (up) { if (l.first) { mat(i, y + 1.25 + 0.05 * sin(clock * 6), j + 0.1, 0, 0, 0, 1.5); send('heart', M); } continue; } const n = 7; for (let k = 0; k < n; k++) { const b = (k + (clock * 1.2) % 1) / n, x = mixn(i, tx, b), z = mixn(j, tz, b), yy = mixn(sy, ty, b) + 0.38 * sin(b * PI); mat(x, yy + 0.05, z + 0.12, -atan2(tz - j, tx - i), 0, (ty - sy + 0.38 * PI * cos(b * PI)) * 0.6, 1.15); send('stitch', M, l.first ? TINT.brick : TINT.cream); } if (l.first) { mat((i + tx) / 2, (sy + ty) / 2 + 0.62 + 0.04 * sin(clock * 6), (j + tz) / 2 + 0.15, 0, 0, 0, 1.35); send('heart', M); } } } }
      // bits
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; if ((b.wait -= step) > 0) continue; b.t += step; if (b.t >= b.life) { b.land?.(); bits.splice(i, 1); continue; } b.vy -= b.g * step; b.x += b.vx * step; b.y += b.vy * step; b.z += b.vz * step; const k = b.t / b.life, s = b.size * (b.kind === 'heart' ? min(1, k * 6) : 1) * (1 - soft(0.7, 1, k)); mat(b.x + (b.kind === 'petal' ? sin(b.t * 3 + b.size * 9) * 0.1 : 0), b.y, b.z, b.spin * b.t, b.kind === 'heart' ? 0 : b.spin * b.t * 0.6, b.kind === 'heart' ? 0.2 * sin(b.t * 8) : 0, s); send(b.kind, M, b.c); }
      // a little snow falls where it is still winter
      if (spring.v < 0.5) for (let i = 0; i < 46; i++) { const h = hash(i, 9), fall = (h * 9 + clock * (0.45 + h * 0.3)) % 8, x = hash(i, 5) * (w.W + 9) - 5 + 0.4 * sin(clock * 0.6 + i), z = hash(i, 6) * (w.D + 4) - 4; if (hash(i, 7) < warm * 0.85) continue; mat(x, 8 - fall, z, i, 0, 0, 0.42); send('snowball', M); }
      for (const n in flocks) flocks[n].end();
      // stand the camera
      const top = 5 * STEP, box = [[-0.9, 0, w.D - 0.1], [w.W - 0.1, 0, w.D - 0.1], [-0.7, 3 * STEP, 0], [w.W - 0.3, 3 * STEP, 0], [cx, top + 2.4, 0.4]]; let place = box, down = tall ? 0.86 : 0.74, half = 0.3; stand.lean = (stand.lean ?? 0) + ((w.close && !title ? 1 : 0) - (stand.lean ?? 0)) * (1 - exp(-step * 4));
      if (title) { down = tall ? 0.44 : 0.3; place = tall ? [[0.2, 0, w.D - 1], [w.W - 1.2, 0, w.D - 1], [cx, top + 2.6, 0]] : [[1.6, 0.3, w.D - 1], [w.W - 1.6, 0.3, w.D - 1], [cx - 1, top + 2.7, 0]]; }
      else if (e && !e.read && e.t > 0.15) { const m = w.marks.find((q) => q.id === e.mark), y = groundAt(w, m.x, m.z), R = e.last ? 3.4 : m.cells.length > 1 ? 2.7 : 2.2; place = [[m.x - R, y - 0.2, m.z + 1.6], [m.x + R, y - 0.2, m.z + 1.6], [m.x - R, y + (e.last ? 3.6 : 2.3), m.z - 0.8], [m.x + R, y + (e.last ? 3.6 : 2.3), m.z - 0.8]]; down = 0.58; half = 0.55; if (e.last && e.t > 3) { const q = marks.get('balloon').g.position; const k = soft(3, 5, e.t) * (1 - soft(9, 11, e.t)); if (k > 0) place = place.concat([[mixn(m.x, q.x + 1, k), mixn(y, q.y + 2, k), mixn(m.z, q.z, k)]]); } }
      else if (w.close && (w.cur || stand.closeAt)) { const [i, j] = (stand.closeAt = w.cur ?? stand.closeAt), y = rise(w, i, j), R = tall ? 2.1 : 3.2; place = [[i - R, y, j + 1.6], [i + R, y, j + 1.6], [i - R, y + 1.6, j - 1.4], [i + R, y + 1.6, j - 1.4]]; down = 0.62; half = 0.35; }
      else if (!title) {                                     // as much of the hill as is awake, and whoever sleeps nearest: it opens out as the village grows
        const key2 = `${w.placed}|${w.awake}|${w.W}`; if (stand.boxKey !== key2) { stand.boxKey = key2; let l = 99, r = -99, b = 99, f = -99; const wide = tall ? 5.8 : 9; for (let c = 0; c < w.warm.length; c++) if (w.warm[c]) { const i = c % w.W, j = floor(c / w.W); l = min(l, i); r = max(r, i); b = min(b, j); f = max(f, j); } const m = w.marks.filter((q) => !q.awake).sort((p, q) => hypot(p.x - (l + r) / 2, p.z - b) - hypot(q.x - (l + r) / 2, q.z - b))[0]; if (m) { l = min(l, m.x - 1); r = max(r, m.x + 1); b = min(b, m.z - 1); } l -= 0.9; r += 0.9; if (r - l < wide) { const q = (wide - r + l) / 2; l -= q; r += q; } if (l < -0.9) { r = min(w.W - 0.1, r - 0.9 - l); l = -0.9; } if (r > w.W - 0.1) { l = max(-0.9, l - (r - w.W + 0.1)); r = w.W - 0.1; } b = max(0, b - 1.2); const i0 = round((l + r) / 2), hb = rise(w, i0, round(b)), hf = rise(w, i0, w.D - 1); stand.box = [[l, hf, min(w.D - 0.1, f + 0.9)], [r, hf, min(w.D - 0.1, f + 0.9)], [l + 0.2, hb + 1, b], [r - 0.2, hb + 1, b]]; if (b < 1) stand.box.push([cx, top + 2.4, 0.4]); if (m && m.id !== 'elder') stand.box.push([m.x, rise(w, round(m.x), round(m.z)) + 1.5, m.z]); }
        place = stand.box; half = 0.45;
      }
      stand.down = title || a.hurrying || stand.down === undefined || stand.wasTitle !== title ? down : stand.down + (down - stand.down) * (1 - exp(-step * 3)); stand.wasTitle = title;
      const mine = world && a.screen === 'play' && !e && w.cur && !w.close ? { x: w.cur[0], y: rise(w, ...w.cur) + 0.5, z: w.cur[1], r: 0.6 } : null, view = frame.look(camera, pane, { place, hero: mine, down: stand.down, half, margin: 0.015, sit: title ? 0.95 : 0.5, dt: a.hurrying ? 9 : dt }); near.value = view.far + 9; far.value = view.far + 46;
      if (stand.shaken > 0.01) { stand.shaken *= exp(-step * 5); camera.position.x += sin(clock * 47) * 0.05 * stand.shaken; camera.position.y += cos(clock * 53) * 0.05 * stand.shaken; }
      for (const n of stand.names) n.t += step; while (stand.names[0]?.t > 2.3) stand.names.shift();
      S.music?.(a, { warm, eve: E1, title, t: clock, band: w.found['band|house'] || w.kinds?.includes('band') });
      stage.draw(scene, camera);
    },
    settle() { frame.cut(); },
  };
  await tell('Letting it snow', 0.6); show.draw(null, 1, Object.assign(Object.create(app), { hurrying: true }), 0.016);
  // everything that may turn up later is built now, behind the loading screen
  const rack = new THREE.Group(); for (const m of [frost, ghost]) rack.add(new THREE.Mesh(geos.get('+wreath'), m)); scene.add(rack); await stage.ready(scene, camera); scene.remove(rack);
  return show;
}
