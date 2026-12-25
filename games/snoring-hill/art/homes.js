// What stands on him: each made in code as one piece, by kind, storey and a number that decides its looks.
const WALLS = ['#f2e6d0', '#e9d3b4', '#dfe3d6', '#f0dcd0', '#d3dfe2', '#ecdfa8', '#e6c8b0'], ROOFS = ['#2f6f73', '#a8402f', '#49607f', '#c08a2c', '#6f4a63', '#4e7352'], WOOD = '#4d3527', PALE = '#8a6646', STONE = '#9a948c';
const pick = (list, look, k = 0) => list[Math.abs(Math.floor(look / (1 + k * 7)) + k * 3) % list.length], r01 = (look, k) => { const v = Math.sin(look * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const TALL = 0.98, roofColor = (look) => pick(ROOFS, look, 1);
const DARKPANE = '#ffd9a0';

function pane(g, x, y, z, w, h, turn, shutter, look) {     // a window with its frame, and shutters some of the time
  const c = Math.cos(turn), s = Math.sin(turn), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  let [a, b] = at(0, 0.0); g.add('box', WOOD, [a, y - 0.03, b, w + 0.09, h + 0.09, 0.05, 0, turn, 0]);
  [a, b] = at(0, 0.022); g.add('box', DARKPANE, [a, y + 0.015, b, w, h, 0.03, 0, turn, 0], { glow: 1 });
  [a, b] = at(0, 0.036); g.add('box', WOOD, [a, y + 0.015, b, 0.03, h, 0.03, 0, turn, 0]); g.add('box', WOOD, [a, y + h * 0.5, b, w, 0.03, 0.03, 0, turn, 0]);
  if (shutter) for (const k of [-1, 1]) { [a, b] = at(k * (w * 0.5 + 0.11), 0.02); g.add('box', shutter, [a, y - 0.01, b, 0.15, h + 0.04, 0.045, 0, turn + k * -0.18, 0]); }
}
export function floorOf(K, kind, k, look) {
  const g = K.piece();
  if (kind === 'house') {
    const w = 1.42 + Math.min(k, 3) * 0.05, d = 1.3 + Math.min(k, 3) * 0.05, wall = pick(WALLS, look + (r01(look, 9) < 0.35 ? k : 0), 0), roof = roofColor(look), hz = d / 2;
    if (k === 0) g.add('box', STONE, [0, -0.75, 0, w + 0.06, 0.85, d + 0.06]);
    g.add('box', wall, [0, 0, 0, w, TALL, d], { dark: 0.2 });
    g.add('box', WOOD, [0, -0.04, 0, w + 0.07, 0.1, d + 0.07]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add('box', WOOD, [x * (w / 2 - 0.03), 0, z * (hz - 0.03), 0.1, TALL, 0.1]);
    if (k === 0) {
      const side = r01(look, 2) < 0.5 ? -1 : 1, dx = side * 0.33;
      g.add('box', WOOD, [dx, 0, hz, 0.44, 0.7, 0.05]); g.add('box', roof, [dx, 0.02, hz + 0.02, 0.35, 0.62, 0.05]); g.add('bead', '#e8c060', [dx + 0.11, 0.3, hz + 0.06, 0.025]);
      g.add('box', STONE, [dx, -0.12, hz + 0.14, 0.52, 0.13, 0.26]); g.add('prism', roof, [dx, 0.72, hz + 0.1, 0.6, 0.17, 0.42]);
      pane(g, -side * 0.34, 0.3, hz, 0.32, 0.36, 0, null, look);
      if (r01(look, 5) < 0.5) { g.add('tub', '#8c5a3a', [-side * 0.34, 0.12, hz + 0.09, 0.09, 0.12, 0.09]); g.add('bead', '#5f8a4a', [-side * 0.34, 0.27, hz + 0.09, 0.11, 0.09, 0.1]); }
    } else {
      const two = r01(look, 10 + k) < 0.62, sh = r01(look, 20 + k) < 0.7 ? roof : null;
      if (two) for (const x of [-0.35, 0.35]) pane(g, x, 0.3, hz, 0.27, 0.38, 0, r01(look, 3) < 0.4 ? sh : null, look); else pane(g, 0, 0.27, hz, 0.42, 0.44, 0, sh, look);
      if (r01(look, 30 + k) < 0.34) { g.add('box', PALE, [0, 0.1, hz + 0.13, 0.86, 0.05, 0.28]); for (let i = -3; i <= 3; i++) g.add('box', PALE, [i * 0.135, 0.13, hz + 0.25, 0.03, 0.2, 0.03]); g.add('box', PALE, [0, 0.32, hz + 0.25, 0.86, 0.035, 0.05]); }
      else if (r01(look, 40 + k) < 0.5) { const x = two ? 0.35 : 0; g.add('box', '#8c5a3a', [x, 0.16, hz + 0.09, 0.36, 0.09, 0.12]); for (let i = -1; i <= 1; i++) g.add('bead', i ? '#c8553d' : '#e9b949', [x + i * 0.1, 0.29, hz + 0.1, 0.06]); }
      if (!two && r01(look, 50 + k) < 0.5) for (const x of [-1, 1]) g.add('box', WOOD, [x * 0.5, 0.05, hz, 0.06, 0.86, 0.04, 0, 0, x * 0.32]);
    }
    pane(g, w / 2, 0.3, 0.05, 0.3, 0.36, Math.PI / 2, null, look); pane(g, -w / 2, 0.3, -0.05, 0.3, 0.36, -Math.PI / 2, null, look); pane(g, 0.1, 0.3, -hz, 0.34, 0.36, Math.PI, null, look);
  } else if (kind === 'mill') {
    const a = 0.92 - k * 0.11, b = 0.92 - (k + 1) * 0.11, col = pick(['#f3ead9', '#e8dcc6'], look, 0);
    if (k === 0) g.add('pole', STONE, [0, -0.7, 0, 0.98, 0.85, 0.98]);
    g.add('pole', col, [0, 0, 0, 1, 1.05, 1], { dark: 0.18 }); const from = g.pos.length - 0; void from;
    g.bend((v) => { if (v.y >= -0.02) { const r = a + (b - a) * Math.min(1, Math.max(0, v.y / 1.05)); v.x *= r; v.z *= r; } });
    g.add('ring', WOOD, [0, 0.02, 0, a + 0.0, 0.5, a + 0.0]);
    if (k === 0) { g.add('box', WOOD, [0, 0, a - 0.05, 0.46, 0.72, 0.1]); g.add('box', roofColor(look), [0, 0.02, a - 0.02, 0.37, 0.64, 0.1]); } else pane(g, 0, 0.35, (a + b) / 2 - 0.02, 0.28, 0.36, 0, null, look);
    pane(g, (a + b) / 2 - 0.03, 0.35, 0, 0.26, 0.34, Math.PI / 2, null, look); pane(g, -(a + b) / 2 + 0.03, 0.35, 0, 0.26, 0.34, -Math.PI / 2, null, look);
  } else if (kind === 'bell') {
    const w = 1.36 - k * 0.07, n = 1.36 - (k + 1) * 0.07;
    if (k === 0) { g.add('box', STONE, [0, -0.7, 0, 1.5, 0.9, 1.5]); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add('box', '#6a4a34', [x * (w + n) / 4, 0, z * (w + n) / 4, 0.15, 1.0, 0.15, z * -0.035, 0, x * 0.035]);
    for (const [x, z, t] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) for (const s of [-1, 1]) g.add('box', PALE, [x * w / 2 + (t ? 0 : -s * w * 0.42), 0.04, z * w / 2 + (t ? -s * w * 0.42 : 0), 0.07, 1.28, 0.07, t ? s * 0.86 : 0, 0, t ? 0 : -s * 0.86]);
    g.add('box', '#6a4a34', [0, 0.94, 0, n + 0.16, 0.1, n + 0.16]);
  }
  return g.done();
}
export function topOf(K, kind, size, look) {
  const g = K.piece(), roof = roofColor(look);
  if (kind === 'house') {
    const w = 1.42 + Math.min(size - 1, 3) * 0.05, d = 1.3 + Math.min(size - 1, 3) * 0.05, wall = pick(WALLS, look, 0), dark = roof;
    if (size >= 5) {                                        // the tall ones wear a pointed hat
      g.add('box', WOOD, [0, -0.02, 0, w + 0.22, 0.1, d + 0.22]);
      g.add('spire', dark, [0, 0.08, 0, (w + 0.3) * 0.707, 0.75, (d + 0.3) * 0.707], { cap: 0.62 }); g.add('spire', dark, [0, 0.42, 0, (w - 0.2) * 0.707 * 0.8, 1.5, (d - 0.2) * 0.707 * 0.8]); g.add('bead', '#e8c060', [0, 1.93, 0, 0.07]);
      g.add('box', wall, [0, 0.22, 0.42, 0.4, 0.4, 0.36]); g.add('prism', dark, [0, 0.62, 0.42, 0.5, 0.24, 0.5, 0, Math.PI / 2, 0]); pane(g, 0, 0.3, 0.6, 0.2, 0.24, 0, null, look);
    } else {
      const h = 0.92 + r01(look, 7) * 0.22, a = Math.atan2(h, d / 2 + 0.14), L = Math.hypot(h, d / 2 + 0.14);
      g.add('prism', wall, [0, -0.02, 0, w, h, d], {});
      for (const z of [-1, 1]) for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, y = h * u + 0.02 - 0.0, zz = (1 - u) * (d / 2 + 0.14); g.add('box', dark, [0, y - 0.02 + (3 - i) * -0.012, z * zz, w + 0.2, 0.085, L / 4 + 0.07, z * a * 0.93, 0, 0], { cap: [0.18, 0.46, 0.8, 1][i] }); }
      g.add('box', WOOD, [0, h - 0.0, 0, w + 0.24, 0.09, 0.14]);
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.add('box', WOOD, [x * (w / 2 + 0.075), h / 2 - 0.02, z * (d / 4 + 0.05), 0.05, 0.1, L * 0.98, z * a, 0, 0]);
      if (r01(look, 11) < 0.45) { g.add('box', wall, [0.0, 0.18, d * 0.3, 0.42, 0.42, 0.42]); g.add('prism', dark, [0, 0.58, d * 0.3, 0.56, 0.26, 0.54, 0, Math.PI / 2, 0], { cap: 0.75 }); pane(g, 0, 0.26, d * 0.3 + 0.2, 0.22, 0.26, 0, null, look); }
    }
    const cx = (r01(look, 13) < 0.5 ? -1 : 1) * (size >= 5 ? 0.42 : 0.45); g.add('box', '#b0785c', [cx, 0.2, -0.22, 0.24, 1.0, 0.24], { dark: 0.1 }); g.add('box', STONE, [cx, 1.18, -0.22, 0.31, 0.08, 0.31]); g.add('pole', '#a8583c', [cx, 1.24, -0.22, 0.075, 0.16, 0.075]);
  } else if (kind === 'mill') { const r = 0.92 - size * 0.11; g.add('ring', WOOD, [0, 0, 0, r + 0.1, 0.8, r + 0.1]); g.add('cone', roof, [0, 0.0, 0, r + 0.16, 0.95, r + 0.16]); g.add('bead', '#e8c060', [0, 0.98, 0, 0.07]); g.add('pole', WOOD, [0, 0.34, 0.1, 0.07, r + 0.42, 0.07, Math.PI / 2, 0, 0]); }
  else if (kind === 'bell') { const w = 1.36 - size * 0.07; for (const x of [-1, 1]) for (const z of [-1, 1]) g.add('box', '#6a4a34', [x * w * 0.46, 0, z * w * 0.46, 0.12, 1.1, 0.12]); g.add('box', '#6a4a34', [0, 1.06, 0, w + 0.14, 0.1, w + 0.14]); g.add('spire', '#2f6f73', [0, 1.14, 0, (w + 0.36) * 0.707, 0.6, (w + 0.36) * 0.707]); g.add('spire', '#2f6f73', [0, 1.4, 0, w * 0.5, 1.1, w * 0.5]); g.add('bead', '#e8c060', [0, 2.55, 0, 0.09]); }
  return g.done();
}
export const chimneyOf = (t) => [(r01(t.look, 13) < 0.5 ? -1 : 1) * (t.size >= 5 ? 0.42 : 0.45), t.size * TALL + 1.42, -0.22];
export function sailsOf(K, size) { const g = K.piece(), L = 1.0 + size * 0.36; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); g.add('box', WOOD, [0, 0, 0, 0.07, L, 0.06, 0, 0, a]); g.add('box', '#f4ead6', [-s * L * 0.2 + c * 0.17, c * L * 0.2 + s * 0.17, 0.02, 0.32, L * 0.78, 0.025, 0, 0, a]); for (let k = 0; k < 5; k++) { const u = L * (0.24 + k * 0.18); g.add('box', WOOD, [-s * u + c * 0.17, c * u + s * 0.17, 0.045, 0.36, 0.03, 0.03, 0, 0, a]); } } g.add('bead', '#e8c060', [0, 0, 0.06, 0.12]); return g.done(); }
export function bellOf(K) { const g = K.piece(), c = '#d9a441'; g.add('dome', c, [0, -0.36, 0, 0.26, 0.34, 0.26]); g.add('tub', c, [0, -0.62, 0, 0.3, 0.28, 0.3, Math.PI, 0, 0]).add('pole', c, [0, -0.66, 0, 0.35, 0.34, 0.35]); g.add('bead', WOOD, [0, -0.7, 0, 0.09]); return g.done(); }
export function treeOf(K, size, look) {
  const g = K.piece(), h = [1.0, 2.0, 3.5][size - 1], r = [0.52, 0.72, 1.0][size - 1], tiers = [3, 4, 6][size - 1], green = pick(['#2f5b45', '#38664a', '#2b5450'], look, 0);
  g.add('pole', '#5a4030', [0, -0.5, 0, 0.09 * size ** 0.6 + 0.03, 0.9, 0.09 * size ** 0.6 + 0.03]);
  for (let i = 0; i < tiers; i++) { const u = i / tiers, w = r * (1 - u * 0.78); g.add('skirt', green, [Math.sin(look + i) * 0.03 * size, 0.18 + h * u * 0.86, Math.cos(look + i * 2) * 0.03 * size, w, h * 0.42 / (1 + tiers * 0.08), w, Math.sin(look + i * 3) * 0.05, look + i * 0.9, 0], { dark: 0.35 }); }
  return g.done();
}
export function gardenOf(K, size, look) {
  const g = K.piece(), n = size === 1 ? [[0, 0]] : size === 2 ? [[-0.42, 0.1], [0.45, -0.1]] : [[-0.52, 0.42], [0.52, 0.36], [0.0, -0.5]];
  n.forEach(([x, z], b) => {
    const w = 0.86, d = size === 1 ? 0.86 : 0.7, t = b * 0.12 - 0.1, c = Math.cos(t), s = Math.sin(t), kind = (look + b) % 4; g.add('box', '#7a553a', [x, -0.55, z, w + 0.12, 0.84, d + 0.12, 0, t, 0], { cap: 0 }); g.add('box', '#3f2c22', [x, 0.2, z, w - 0.02, 0.12, d - 0.02, 0, t, 0], { cap: 0 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const u = (i - 1) * 0.27, v = (j - 0.5) * 0.32, px = x + u * c + v * s, pz = z - u * s + v * c, y = 0.34;
      if (kind === 0) { g.add('ball', '#7fa65a', [px, y + 0.05, pz, 0.12, 0.1, 0.12], { cap: 0 }); g.add('bead', '#a9c878', [px, y + 0.11, pz, 0.07], { cap: 0 }); }
      else if (kind === 1) { g.add('bead', '#d9772b', [px, y + 0.05, pz, 0.13, 0.1, 0.13], { cap: 0 }); g.add('pole', '#5f7a3a', [px, y + 0.12, pz, 0.018, 0.08, 0.018], { cap: 0 }); }
      else if (kind === 2) { g.add('pole', '#5f8a4a', [px, y, pz, 0.015, 0.22, 0.015], { cap: 0 }); g.add('bead', ['#c8553d', '#e9b949', '#efe6dc'][(i + j) % 3], [px, y + 0.25, pz, 0.075, 0.06, 0.075], { cap: 0 }); }
      else { g.add('cone', '#5f8a4a', [px, y, pz, 0.09, 0.24, 0.09], { cap: 0 }); g.add('bead', '#6f8fc0', [px, y + 0.22, pz, 0.045, 0.09, 0.045], { cap: 0 }); } }
  });
  for (let i = 0; i < g.pos.length; i++) g.pos[i] *= i % 3 === 1 ? 1.1 : 1.22;
  return g.done();
}
export function springOf(K, size, look) { const g = K.piece(), r = [0.72, 0.98, 1.26][size - 1], n = 9 + size * 3; g.add('disc', '#6b5648', [0, -0.6, 0, r, 0.76, r]); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + look, k = 0.17 + 0.07 * r01(look, i), c = ['#9a948c', '#87827c', '#aaa39a'][i % 3]; g.add('ball', c, [Math.cos(a) * r, 0.12, Math.sin(a) * r, k * 1.15, k * 0.95, k, 0, a, 0]); } return g.done(); }
export const poolWide = (size) => [0.72, 0.98, 1.26][size - 1];

/** Small things the village makes by itself, each standing at 0, 0, 0. */
export const SMALL = {
  lamps(K) { const g = K.piece(); g.add('pole', '#3a3230', [0.62, -0.4, 1.02, 0.03, 1.45, 0.03]); g.add('box', '#3a3230', [0.62, 1.03, 1.02, 0.17, 0.03, 0.17]); g.add('box', '#ffd890', [0.62, 1.05, 1.02, 0.12, 0.17, 0.12], { glow: 2.2 }); g.add('spire', '#3a3230', [0.62, 1.22, 1.02, 0.13, 0.12, 0.13]); return g.done(); },
  snowman(K) { const g = K.piece(), w = '#f4f7fb'; g.add('ball', w, [0, 0.26, 0, 0.36, 0.32, 0.36]); g.add('ball', w, [0, 0.72, 0, 0.26, 0.25, 0.26]); g.add('ball', w, [0, 1.08, 0, 0.19]); g.add('cone', '#d9772b', [0, 1.07, 0.17, 0.04, 0.2, 0.04, Math.PI / 2, 0, 0]); for (const x of [-0.07, 0.07]) g.add('bead', '#2b2320', [x, 1.13, 0.165, 0.025]); g.add('ring', '#a8402f', [0, 0.93, 0, 0.17, 0.4, 0.17]); g.add('pole', '#2f3a48', [0, 1.22, 0, 0.21, 0.03, 0.21]); g.add('pole', '#2f3a48', [0, 1.24, 0, 0.14, 0.2, 0.14]); for (const s of [-1, 1]) g.add('pole', '#5a4030', [s * 0.2, 0.78, 0, 0.018, 0.4, 0.018, 0, 0, -s * 1.1]); return g.done(); },
  scarecrow(K) { const g = K.piece(); g.add('pole', '#6a4a34', [0, 0, 0, 0.035, 1.3, 0.035]); g.add('box', '#6a4a34', [0, 0.86, 0, 0.9, 0.05, 0.05]); g.add('tub', '#49607f', [0, 0.52, 0, 0.18, 0.42, 0.12]); g.add('ball', '#e2c48c', [0, 1.12, 0, 0.14]); g.add('cone', '#c08a2c', [0, 1.2, 0, 0.25, 0.22, 0.25]); g.add('disc', '#c08a2c', [0, 1.19, 0, 0.29, 0.02, 0.29]); return g.done(); },
  hives(K) { const g = K.piece(); for (const x of [-0.24, 0.24]) { for (const s of [-0.1, 0.1]) g.add('box', '#6a4a34', [x + s, -0.4, 0, 0.04, 0.62, 0.04]); g.add('ball', '#d8a850', [x, 0.32, 0, 0.19, 0.15, 0.19]); g.add('ball', '#c99640', [x, 0.46, 0, 0.16, 0.12, 0.16]); g.add('ball', '#d8a850', [x, 0.58, 0, 0.11, 0.09, 0.11]); g.add('bead', '#3a2a20', [x, 0.32, 0.17, 0.045]); } return g.done(); },
  bathers(K) { const g = K.piece(); g.add('tub', '#8a5f40', [0, -0.3, 0, 0.44, 0.7, 0.44]); g.add('disc', '#a7dfe0', [0, 0.33, 0, 0.39, 0.03, 0.39]); g.add('ring', '#4d3527', [0, 0.1, 0, 0.42, 0.3, 0.42]); g.add('ball', '#a58c72', [0.08, 0.44, 0.02, 0.15, 0.15, 0.14]); g.add('box', '#f4f2ea', [0.08, 0.57, 0.02, 0.2, 0.045, 0.12]); for (const s of [-1, 1]) g.add('bead', '#2b2320', [0.08 + s * 0.05, 0.47, 0.145, 0.018]); return g.done(); },
  duck(K) { const g = K.piece(); g.add('ball', '#f5f1e6', [0, 0.03, 0, 0.11, 0.08, 0.15]); g.add('ball', '#f5f1e6', [0, 0.14, 0.09, 0.065]); g.add('cone', '#e09030', [0, 0.13, 0.14, 0.03, 0.07, 0.03, Math.PI / 2, 0, 0]); return g.done(); },
  owl(K) { const g = K.piece(); g.add('ball', '#8a7460', [0, 0.17, 0, 0.15, 0.2, 0.14]); g.add('ball', '#d8c8a8', [0, 0.14, 0.05, 0.11, 0.15, 0.11]); for (const s of [-1, 1]) { g.add('bead', '#f2d060', [s * 0.06, 0.27, 0.11, 0.045]); g.add('bead', '#2b2320', [s * 0.06, 0.27, 0.145, 0.022]); g.add('cone', '#8a7460', [s * 0.09, 0.32, 0.02, 0.04, 0.11, 0.04]); } return g.done(); },
  bakery(K) { const g = K.piece(); g.add('box', '#4d3527', [0, 0, 0.18, 0.04, 0.04, 0.4]); g.add('ring', '#c98a40', [0, -0.2, 0.3, 0.13, 0.5, 0.13, 0, 0, Math.PI / 2]); g.add('ring', '#c98a40', [0, -0.2, 0.3, 0.07, 0.4, 0.07, 0, 0, Math.PI / 2]); return g.done(); },
  kite(K) { const g = K.piece(); g.add('spire', '#a8402f', [0, 0, 0, 0.34, 0.5, 0.03]); g.add('spire', '#d9b04a', [0, 0, 0, 0.34, 0.75, 0.03, Math.PI, 0, 0]); return g.done(); },
  flag(K) { const g = K.piece(); g.add('pole', '#4d3527', [0, 0, 0, 0.025, 0.9, 0.025]); return g.done(); },
};
