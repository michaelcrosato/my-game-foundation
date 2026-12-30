// The place: the back of a big old sofa, the boards it stands on, and the living room over the top.
import { W, H, FINDS } from '../things.js';
import * as pic from './prints.js';

export const SOFAS = [{ wool: '#37706f', fleck: '#8abdb2', pipe: '#b5532f' }, { wool: '#8f4a34', fleck: '#d99a6c', pipe: '#e0ba78' }, { wool: '#5a7049', fleck: '#a9bd86', pipe: '#d3ae66' }, { wool: '#46608a', fleck: '#93a8cf', pipe: '#cc8250' }];
const noise = () => { let s = 4242; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

/** Tweed: crossed threads with flecks. It tiles. */
function tweed(doc, a) {
  const n = 256, k = doc.createElement('canvas'); k.width = k.height = n; const c = k.getContext('2d'), r = noise(); c.fillStyle = a.wool; c.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) { const up = ((x >> 2) + (y >> 2)) % 4 < 2, l = r(); c.fillStyle = l < 0.05 ? a.fleck : l < 0.065 ? a.pipe : up ? `rgba(255,255,255,${0.03 + r() * 0.06})` : `rgba(0,0,0,${0.07 + r() * 0.12})`; c.globalAlpha = l < 0.065 ? 0.4 : 1; c.fillRect(x, y, up ? 4 : 3, up ? 3 : 4); c.globalAlpha = 1; }
  return k;
}
function boards(doc) {
  const k = doc.createElement('canvas'); k.width = 1024; k.height = 512; const c = k.getContext('2d'), r = noise();
  for (let i = 0; i < 4; i++) { const y = i * 128, t = 0.85 + r() * 0.3; c.fillStyle = `rgb(${Math.round(134 * t)},${Math.round(88 * t)},${Math.round(52 * t)})`; c.fillRect(0, y, 1024, 128); for (let j = 0; j < 46; j++) { const yy = y + r() * 128; c.strokeStyle = `rgba(${r() < 0.6 ? '60,34,16' : '205,150,96'},${0.08 + r() * 0.2})`; c.lineWidth = 0.6 + r() * 2; c.beginPath(); c.moveTo(0, yy); for (let x = 0; x <= 1024; x += 64) c.lineTo(x, yy + Math.sin(x * 0.0123 * (1 + (j % 3)) + j) * 3); c.stroke(); } c.fillStyle = 'rgba(25,12,5,.85)'; c.fillRect(0, y, 1024, 4); c.fillRect((i * 390 + 120) % 1024, y, 4, 128); }
  return k;
}

export function buildSet({ THREE, doc, Clay, mat, plainMat, look, atlas }) {
  const a = SOFAS[look % 4], g = new THREE.Group(), shade = (m) => { m.receiveShadow = true; return m; }, awake = {}, tex = (canvas, x, y) => { const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const wool = tex(tweed(doc, a), 1, 1), wood = tex(boards(doc), 1, 1);
  // the back: three cushions of cloth in a frame of piping, a little fatter in the middle
  const cloth = plainMat({ map: wool, rough: 1, scale: 0.21 }), n = 60, big = new THREE.PlaneGeometry(W + 10, H - 2, n, 48), p = big.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (W + 10) * 3, y = p.getY(i) / (H - 2) + 0.5, inX = Math.abs(((x + 1.5) % 1) - 0.5) * 2; const tuft = Math.min(...[0.3, 0.66].map((ty) => Math.hypot((((x + 1.5) % 1) - 0.5) * 18, (y - ty) * 44))); p.setZ(i, (1 - inX ** 6) * (1 - Math.abs(y * 2 - 1) ** 8) * 0.95 - 1.0 - Math.exp(-tuft * tuft * 0.2) * 0.8); } big.computeVertexNormals();
  const back = shade(new THREE.Mesh(big, cloth)); back.position.set(W / 2, H / 2 + 1.9, 0); g.add(back);
  const m = new Clay(), pipe = a.pipe;
  for (let k = 0; k < 3; k++) for (const t of [0.3, 0.66]) m.ball(0.62, pipe, { at: [W / 2 + (k - 1) * (W + 10) / 3, 3 + t * (H - 2), -0.75], scale: [1, 1, 0.5], rough: 0.9 });
  for (const k of [0, 1, 2, 3]) { const x = -5 + k * (W + 10) / 3; m.tube([[x, 2.8, -0.75], [x, H / 2, -0.75], [x, H + 0.8, -0.75]], 0.26, pipe, { steps: 20 }); }
  m.tube([[-5, 2.9, -0.7], [W / 2, 2.9, -0.7], [W + 5, 2.9, -0.7]], 0.28, pipe, { steps: 30 });
  m.box(W + 10, 1.5, 3, '#4a2e1c', { at: [W / 2, 2.1, -2.4], r: 0.2 }); for (let x = -3; x < W + 4; x += 1.9) m.box(0.55, 0.09, 0.1, '#b9b2a2', { at: [x, 2.45, -0.86], r: 0.03, metal: 1 });
  for (const x of [-3.2, W + 3.2]) m.lathe([[0.7, 0], [0.9, 0.3], [1.5, 1.6], [1.6, 2.2]], '#6b4126', { at: [x, 0, -2.6], rough: 0.4 });
  // what has collected in the corners
  const r = noise(); for (let i = 0; i < 60; i++) m.ball(0.12 + r() * 0.2, ['#8f8a8a', '#a39c98', '#7c7470'][i % 3], { at: [r() < 0.5 ? -4 + r() * 6 : W - 3 + r() * 7, 0.1, -3 + r() * 3.4], scale: [1.6, 0.6, 1], seg: 5, rough: 1 });
  for (const [x, z, c] of [[3.4, 4.4, '#c9a24a'], [40.5, 4.8, '#b9b2a2']]) { m.ring(0.42, 0.05, c, { at: [x, 0.06, z], rot: [1.57, 0, 0], scale: [1, 1.7, 1], metal: 1 }); }
  // a dressmaker's tape hangs from the top, and tells how high
  m.box(1.5, H + 1.6, 0.08, '#efe0b0', { at: [W + 1.6, (H + 1.6) / 2, 0.5], r: 0.02, pic: atlas.get('measure', 72, 1150, pic.measure) }); m.box(1.7, 0.7, 0.2, '#d9d4c8', { at: [W + 1.6, 0.4, 0.5], r: 0.05, metal: 1 });
  g.add(Object.assign(new THREE.Mesh(m.done(), mat), { castShadow: true, receiveShadow: true }));
  // the roll along the top, which is as far as anybody has ever been
  const rollG = new THREE.CylinderGeometry(2.6, 2.6, W + 12, 28, 40, true); rollG.rotateZ(Math.PI / 2); const roll = shade(new THREE.Mesh(rollG, plainMat({ map: wool, rough: 1, scale: 0.16 }))); roll.position.set(W / 2, H + 1.9, -2.8); roll.castShadow = true; g.add(roll);
  const floor = shade(new THREE.Mesh(new THREE.PlaneGeometry(300, 60), plainMat({ map: wood, rough: 0.6, scale: 0.055, flat: true }))); floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, 6); g.add(floor);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(W + 9, 5), new THREE.MeshBasicNodeMaterial({ color: '#07090a' })); under.position.set(W / 2, 1, -6); g.add(under);

  // ---- hidden things. Three of the big ones have a second shape for when the light has reached them
  function pocket(f, up) {                                  // a patch pocket with a dormouse in it
    f.box(8, 6, 0.7, a.pipe, { at: [0, -1.4, 0.35], r: 0.3, rough: 1 }); f.box(7.4, 5.4, 0.74, a.wool, { at: [0, -1.4, 0.4], r: 0.25, rough: 1 }); f.box(8.3, 0.9, 0.95, a.pipe, { at: [0, 1.55, 0.45], r: 0.3, rough: 1 }); for (let i = 0; i < 12; i++) f.box(0.36, 0.09, 0.06, '#f1e7cf', { at: [-3.4 + i * 0.62, 1.2, 0.95], r: 0.02 }); for (const s of [-1, 1]) f.disc(0.42, 0.16, '#e0b048', { at: [s * 3.3, 1.55, 0.95] });
    const fur = '#b57b4c', pale = '#ecd3ae', y = up ? 3.7 : 2.9; f.ball(2.1, fur, { at: [0, y, 0.35], scale: [1.12, 0.92, 0.5], rough: 1 }); f.ball(1.25, pale, { at: [0, y - 0.65, 1.0], scale: [1.2, 0.72, 0.45], rough: 1 }); for (const s of [-1, 1]) { f.ball(0.72, fur, { at: [s * 1.75, y + 1.4, 0.2], scale: [1, 1, 0.4], rough: 1 }); f.ball(0.45, '#e2a08c', { at: [s * 1.75, y + 1.4, 0.45], scale: [1, 1, 0.3] }); f.ball(0.5, pale, { at: [s * 1.5, 1.95, 0.95], scale: [1.2, 0.7, 0.7], rough: 1 }); if (up) { f.ball(0.32, '#241a16', { at: [s * 0.82, y + 0.18, 1.35], seg: 12, rough: 0.1 }); f.ball(0.1, '#fff', { at: [s * 0.82 + 0.1, y + 0.32, 1.62], seg: 6, glow: 1 }); } else f.tube([[s * 1.15, y + 0.12, 1.3], [s * 0.82, y - 0.08, 1.42], [s * 0.5, y + 0.12, 1.36]], 0.07, '#241a16'); } f.ball(0.24, '#b5524a', { at: [0, y - 0.35, 1.62], seg: 8 });
    if (up) f.ball(0.3, '#7a3b32', { at: [0, y - 0.95, 1.5], scale: [1, 0.8, 0.5], seg: 8 }); f.cyl(0.1, 1.5, 2.3, '#4f7fb0', { at: [0.5, y + 2.6, 0.3], rot: [0, 0, -0.35], scale: [1, 1, 0.5], rough: 1 }); f.ball(0.42, '#f6efe0', { at: [0.95, y + 3.75, 0.3], rough: 1 }); f.box(3.1, 0.55, 1.1, '#f6efe0', { at: [0.05, y + 1.55, 0.4], r: 0.25, rot: [0, 0, -0.2], rough: 1 });
  }
  function calendar(f, up) {                                // an advent calendar: a printed street, and all its windows
    f.box(7.4, 8.4, 0.16, '#24405c', { at: [0, 0, 0.12], r: 0.04 }); f.box(6.9, 7.9, 0.1, '#1d3247', { at: [0, 0, 0.2], r: 0.02 }); f.slab([[-3.2, 1.4], [0, 3.7], [3.2, 1.4]], 0.14, '#b8483a', { at: [0, 0, 0.3], bevel: 0.02 }); f.box(5.8, 5, 0.12, '#c98f5a', { at: [0, -1.2, 0.28], r: 0.02 }); for (let i = 0; i < 9; i++) f.ball(0.32, '#f6f2ea', { at: [-3 + i * 0.75, 1.42, 0.38], scale: [1.4, 0.7, 0.4], seg: 7 });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = -2.1 + i * 1.4, y = -3.1 + j * 1.22, on = up; f.box(0.9, 0.86, 0.1, on ? ['#ffd98a', '#ffc46a', '#ffe7b0'][(i + j) % 3] : '#3a2c26', { at: [x, y, 0.38], r: 0.02, glow: on ? 1.5 : 0 }); f.box(0.07, 0.86, 0.12, '#f1e7cf', { at: [x, y, 0.4], r: 0.01 }); f.box(0.9, 0.07, 0.12, '#f1e7cf', { at: [x, y, 0.4], r: 0.01 }); if (on) f.box(0.42, 0.86, 0.05, '#a05a38', { at: [x + (i % 2 ? 0.62 : -0.62), y, 0.55], r: 0.01, rot: [0, i % 2 ? -0.9 : 0.9, 0] }); }
    f.ball(0.55, up ? '#ffe7a8' : '#8a7a50', { at: [0, 2.45, 0.42], scale: [1, 1, 0.3], glow: up ? 1.8 : 0 }); f.box(1.4, 0.5, 0.08, '#d9cba0', { at: [0, 4.2, 0.25], r: 0.01, rot: [0, 0, 0.08] });
  }
  function chain(f, up) {                                   // paper lanterns on a string
    const at = (t) => [-8 + t * 16, -1.2 + 5 * (t - 0.5) ** 2 * 4 * 0.42, 0.5]; f.tube(Array.from({ length: 17 }, (_, i) => at(i / 16)), 0.07, '#e4c892', { steps: 50, seg: 5 }); for (let i = 0; i < 7; i++) { const [x, y] = at((i + 0.5) / 7), c = ['#e0604a', '#f0b84a', '#7fb060', '#5fa0c0', '#e58ab0'][i % 5]; f.ball(0.98, c, { at: [x, y - 1.35, 0.7], scale: [1, 0.92, 0.6], rough: 0.8, glow: up ? 1.25 : 0, seg: 16 }); for (const s of [-1, 1]) f.box(0.72, 0.18, 0.62, '#3a2a1c', { at: [x, y - 1.35 + s * 0.86, 0.7], r: 0.05 }); f.box(0.05, 0.6, 0.05, '#e4c892', { at: [x, y - 0.25, 0.6] }); f.box(0.1, 0.8, 0.1, c, { at: [x, y - 2.6, 0.7], r: 0.03 }); }
  }
  const finds = {}; for (const kind of Object.keys(FINDS)) {
    const f = new Clay(); ({
      label: () => { f.box(5.4, 3.3, 0.08, '#f1e7cf', { at: [0, 0, 0.1], r: 0.02, pic: atlas.get('care', 330, 200, pic.care) }); for (const x of [-2.6, 2.6]) for (const y of [-1.4, 0, 1.4]) f.box(0.3, 0.07, 0.06, '#24405c', { at: [x, y, 0.16], r: 0.02 }); },
      rip: () => { f.slab([[-2, 0.1], [-1, 0.75], [0.4, 0.5], [1.9, 0.9], [1.2, -0.2], [0.2, -0.7], [-1.3, -0.5]], 0.1, '#1b1512', { at: [0, 0, 0.02], bevel: 0.02 }); for (let i = 0; i < 7; i++) f.ball(0.42, '#e9dfca', { at: [-1.3 + i * 0.42, Math.sin(i) * 0.3 - 0.1, 0.1], scale: [1, 0.8, 0.5], rough: 1, seg: 8 }); f.tube(Array.from({ length: 34 }, (_, i) => [0.3 + Math.cos(i * 0.9) * 0.55, 0.1 + Math.sin(i * 0.9) * 0.55 + i * 0.012, 0.2 + i * 0.045]), 0.07, '#cfc9ba', { steps: 160, metal: 1, seg: 5 }); },
      star: () => f.plane(3, 3, atlas.get(`star${look % 4}`, 150, 150, (c, w, h) => { c.fillStyle = a.wool; c.fillRect(-2, -2, w + 4, h + 4); pic.star(c, w, h); }), { at: [0, 0, 0.12] }),
      drawing: () => { f.box(4.2, 4.2, 0.05, '#efe6d0', { at: [0, 0, 0.1], r: 0.01, rot: [0, 0, 0.08], pic: atlas.get('drawing', 220, 220, pic.drawing) }); f.box(1.2, 0.5, 0.06, '#d9cba0', { at: [-0.1, 2.05, 0.15], r: 0.01, rot: [0, 0, 0.2] }); },
      zip: () => { f.box(5.6, 1.1, 0.12, '#2a2420', { at: [0, 0, 0.05], r: 0.04 }); for (let x = -2.6; x < 2.6; x += 0.27) f.box(0.13, 0.42, 0.1, '#c9a24a', { at: [x, (x * 40 | 0) % 2 ? 0.05 : -0.05, 0.14], r: 0.02, metal: 1 }); f.box(0.5, 0.66, 0.24, '#d9d4c8', { at: [1.4, 0, 0.2], r: 0.06, metal: 1 }); f.box(0.26, 1.3, 0.1, '#d9d4c8', { at: [1.4, -0.9, 0.28], r: 0.05, metal: 1 }); },
      patch: () => f.box(3.8, 3.6, 0.12, '#b7593a', { at: [0, 0, 0.1], r: 0.05, rot: [0, 0, -0.1], pic: atlas.get('patch', 190, 180, pic.cloth) }),
      pin: () => { f.tube([[-2, 0.4, 0.2], [1.6, 0.45, 0.28], [2.1, 0.1, 0.25], [1.6, -0.25, 0.28], [-1.9, -0.3, 0.2]], 0.08, '#d9d4c8', { steps: 40, metal: 1 }); f.box(0.9, 1.05, 0.3, '#d9d4c8', { at: [-2.1, 0.05, 0.22], r: 0.14, metal: 1 }); },
      hole: () => { f.disc(0.95, 0.05, '#0d0f10', { at: [0, 0, 0.05] }); for (let i = 0; i < 20; i++) { const t = i * 0.314; f.tube([[Math.cos(t) * 1.02, Math.sin(t) * 1.02, 0.08], [Math.cos(t) * 0.7, Math.sin(t) * 0.7 - 0.1, 0.2 + (i % 3) * 0.06]], 0.04, i % 2 ? a.fleck : a.wool, { steps: 3, seg: 4 }); } },
      scarf: () => { const c = ['#d9b45a', '#b8483a']; for (let i = 0; i < 12; i++) f.box(2.6, 0.92, 0.5, c[i % 2], { at: [Math.sin(i * 0.5) * 0.35, 4.9 - i * 0.88, 0.25], r: 0.2, rough: 1, rot: [0, 0, Math.cos(i * 0.5) * 0.12] }); for (let i = 0; i < 6; i++) f.tube([[-1.3 + i * 0.5, -5.2, 0.3], [-1.35 + i * 0.52, -5.8, 0.4], [-1.25 + i * 0.5, -6.4, 0.35]], 0.1, c[i % 2], { steps: 5, seg: 5 }); f.tube([[0, 5.9, 0], [0, 5.7, 0.9], [0, 5.2, 0.9]], 0.16, '#d9d4c8', { metal: 1 }); },
      pocket: () => pocket(f, false),
      calendar: () => calendar(f, false),
      stocking: () => { f.slab((s) => { s.moveTo(-1.5, 3.4); s.lineTo(-1.4, -1.2); s.bezierCurveTo(-1.5, -4.4, 2.2, -4.6, 3.1, -3.4); s.bezierCurveTo(3.7, -2.2, 2, -1.8, 1.5, -0.9); s.lineTo(1.4, 3.4); }, 0.9, '#c8432e', { at: [0, 0, 0.3], bevel: 0.35, rough: 1 }); f.box(3.6, 1.4, 1.2, '#f6efe0', { at: [0, 3.7, 0.4], r: 0.45, rough: 1 }); f.box(2, 0.4, 0.2, '#f6efe0', { at: [0, 0.8, 0.8], r: 0.1 }); f.box(2, 0.3, 0.2, '#e0b048', { at: [0, 0, 0.8], r: 0.1 }); f.ball(0.8, '#f6efe0', { at: [2.5, -3.1, 0.55], scale: [1, 1, 0.5], rough: 1 }); f.ball(0.85, '#d98a2e', { at: [-0.5, 4.7, 0.4], scale: [1, 1, 0.6] }); f.tube([[0.7, 4.2, 0.4], [0.75, 5.6, 0.4], [1.2, 6, 0.4], [1.6, 5.5, 0.4]], 0.2, '#f6efe0'); for (let i = 0; i < 3; i++) f.ring(0.21, 0.07, '#c8432e', { at: [0.74, 4.6 + i * 0.45, 0.4], rot: [1.57, 0, 0], seg: 5, steps: 12 }); f.tube([[-1.4, 4.2, 0.3], [-1.6, 5.4, 0.2], [-1, 5.2, 0.2], [-1.1, 4.3, 0.3]], 0.1, '#e0b048'); },
      chain: () => chain(f, false),
    })[kind](); if (kind === 'pocket' || kind === 'calendar' || kind === 'chain') { const up = new Clay(); ({ pocket, calendar, chain })[kind](up, true); const k = new THREE.Mesh(up.done(), mat); k.receiveShadow = true; k.visible = false; awake[kind] = k; g.add(k); }
    const mesh = new THREE.Mesh(f.done(), mat); mesh.receiveShadow = true; finds[kind] = mesh; g.add(mesh);
  }
  return { group: g, finds, awake, look: a };
}

/** The living room, from the top of the sofa: the tree, the window with snow in it, the fire. Nobody sees it till the end. */
export function buildRoom({ THREE, Clay, mat, doc }) {
  const g = new THREE.Group(), m = new Clay(), r = noise(), lights = [];
  m.box(260, 150, 2, '#54313a', { at: [22, 62, -96], r: 0.1, rough: 1 }); for (let x = -100; x < 150; x += 7) m.box(1.1, 150, 0.4, '#613b43', { at: [x, 62, -94.8], r: 0.05, rough: 1 });
  m.box(260, 3, 90, '#4a2c1c', { at: [22, 1, -60], r: 0.1 });
  // the window: night outside, snow on the sill
  m.box(44, 54, 1.4, '#efe6d3', { at: [22, 66, -94], r: 0.3 }); m.box(39, 49, 0.5, '#16253f', { at: [22, 66, -93.2], r: 0.1, glow: 0.7 }); for (const x of [22]) m.box(1.4, 50, 1.2, '#efe6d3', { at: [x, 66, -92.8], r: 0.2 }); m.box(40, 1.4, 1.2, '#efe6d3', { at: [22, 70, -92.8], r: 0.2 }); m.box(48, 2, 6, '#efe6d3', { at: [22, 38.5, -92], r: 0.3 });
  m.ball(3.4, '#f6efd6', { at: [33, 81, -92.7], scale: [1, 1, 0.1], glow: 1.5 }); for (let i = 0; i < 14; i++) m.ball(2.2 + r() * 2.4, '#e8eef6', { at: [5 + i * 2.7, 42 + r() * 1.4, -92.4], scale: [1.4, 0.6, 0.2], glow: 0.45 });
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) m.cyl(2.1, 2.6, 62, '#8f3a2e', { at: [22 + s * (25.5 + k * 3), 63, -91 + (k % 2)], rough: 1, seg: 12 });
  // the tree
  const tx = -21, tz = -66; for (let k = 0; k < 8; k++) { const y = 28 + k * 7.6, R = 21 - k * 2.45; m.cyl(R * 0.16, R, 11.5, ['#2f5a3d', '#386646'][k % 2], { at: [tx, y, tz], seg: 18, rough: 1 }); for (let i = 0; i < 18 - k; i++) { const t = (i / (18 - k)) * 6.283 + k; m.cyl(0, 1.7, 5, '#2c5539', { at: [tx + Math.cos(t) * R * 0.94, y - 5, tz + Math.sin(t) * R * 0.94], rot: [Math.sin(t) * 1.9, 0, -Math.cos(t) * 1.9], seg: 6, rough: 1 }); } }
  m.cyl(2.2, 2.4, 14, '#5a3a22', { at: [tx, 18, tz] }); const col = ['#ff6a4a', '#ffd070', '#6fc0e8', '#8fe08a', '#f2a0c0'];
  for (let i = 0; i < 74; i++) { const y = 23 + (i / 74) * 62, R = 21.5 * (1 - (y - 23) / 68) * (0.86 + 0.12 * Math.sin(i * 3)), t = i * 2.4, x = tx + Math.cos(t) * R, z = tz + Math.abs(Math.sin(t)) * R; lights.push({ x, y, z, c: col[i % 5], i }); if (i % 4 === 0) m.ball(1.35, ['#c8432e', '#c9a24a', '#d9d4c8'][i % 3], { at: [x * 0.96 + tx * 0.04, y - 2, z], metal: 1, rough: 0.2, seg: 14 }); }
  const st = []; for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.283 + 1.571, q = i % 2 ? 1.9 : 4.4; st.push([Math.cos(t) * q, Math.sin(t) * q]); } m.slab(st, 1, '#ffd98a', { at: [tx, 90, tz], bevel: 0.2, glow: 1.6 });
  // the fire, and the end of an armchair with somebody's slippers
  m.box(38, 44, 9, '#d8c9ab', { at: [74, 36, -90], r: 0.6 }); m.box(24, 27, 2, '#140c0a', { at: [74, 29, -85.2], r: 0.3 }); m.box(44, 3, 12, '#e6dabf', { at: [74, 58.5, -89], r: 0.4 }); for (let i = 0; i < 9; i++) m.cyl(0, 2.6 + r() * 1.4, 9 + r() * 9, ['#ff8a3a', '#ffc060', '#ff6a2a'][i % 3], { at: [65.5 + i * 2.1, 21 + r() * 2, -83.6], seg: 8, glow: 2.4 }); for (const x of [60, 66, 86]) m.cyl(0.9, 0.9, 6, '#efe3c8', { at: [x, 63, -88], seg: 10 });
  for (const [x, c] of [[62, '#c8432e'], [72, '#3f7180'], [84, '#5f7f4a']]) { m.box(3.6, 8, 1.6, c, { at: [x, 52, -83.6], r: 0.6, rough: 1 }); m.box(5.4, 3.2, 1.6, c, { at: [x + 1, 47, -83.6], r: 0.8, rough: 1 }); m.box(4, 1.8, 1.9, '#f1e8d6', { at: [x, 56, -83.5], r: 0.5, rough: 1 }); }
  m.box(26, 40, 26, '#6f7f56', { at: [92, 14, -52], r: 5, rough: 1 }); m.box(26, 58, 8, '#6f7f56', { at: [94, 24, -62], r: 4, rough: 1 }); m.box(20, 3, 20, '#c98f35', { at: [91, 35, -50], r: 1.4, rough: 1, rot: [0.05, 0.1, 0.04] });
  const mesh = new THREE.Mesh(m.done(), mat); g.add(mesh); return { group: g, lights };
}
