// Grey boxes on a plane, to look at pane.free and shelf/frame.js on all four places: the line is the free part, what is dark is taken, the red box is the
// hero. Not a game.
//   node tools/shot.mjs test/fixtures/framed                      each view at a TV, a laptop and a phone both ways
import { Frame, onPlane, onGlass } from '../../../shelf/frame.js';

const PLACES = {
  garden: { x: 24, z: 14, high: 2.5, down: 0.95 },           // seen from above at a slant
  tower: { x: 10, z: 5, high: 24, down: 0.12, sit: 1 },      // seen from the side, and it stands at the bottom
  street: { x: 60, z: 9, high: 2, down: 1, least: 14 },      // long: on a small screen only a part of it
  board: { x: 34, z: 14, high: 0.6, down: 1.25, turn: 'auto', flat: true },
};
export default {
  id: 'framed', title: 'Framed', stage: 'three', lasts: 60, keeps: false, seats: { most: 1 },
  options: { place: 'garden', tray: false, flat: false }, tries: Object.keys(PLACES).slice(1).map((place) => ({ place })),
  actions: { move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Move' }, dig: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Dig' }, talk: { keys: ['KeyE'], pad: ['Pad3'], touch: { offered: true }, say: 'Talk' } },
  begin: ({ options }) => ({ ...options, me: { x: 0, z: 0 }, high: 1 }),
  step(w, { seats: [me], dt, t, end }) { const p = PLACES[w.place], s = me.stick('move'); w.me.x = Math.max(-p.x / 2 + 0.7, Math.min(p.x / 2 - 0.7, w.me.x + s.x * 9 * dt)); w.me.z = Math.max(-p.z / 2 + 0.7, Math.min(p.z / 2 - 0.7, w.me.z + s.y * 9 * dt)); if (w.place === 'tower') w.high = Math.min(p.high, 4 + Math.floor(t * 2) * 2); if (t > 50) end({ won: true }); },
  bots: { able: () => ({ move: [1, 0.35] }), idle: () => ({}) },
  views: { garden: { seconds: 1 }, corner: { seconds: 3, bot: 'able' }, tray: { seconds: 1, options: { tray: true } }, tower: { seconds: 14, options: { place: 'tower' } }, street: { seconds: 2.3, bot: 'able', options: { place: 'street' } }, end: { seconds: 6, bot: 'able', options: { place: 'street' } }, board: { seconds: 1, options: { place: 'board' } }, canvas: { seconds: 1, options: { place: 'board', flat: true } } },
  takes: (pane, app) => ({ score: { top: pane.size('big') * 1.4 }, map: pane.place === 'far' ? { corner: 'top right', w: pane.w * 0.16, h: pane.w * 0.12 } : null, tray: app.match?.world.tray ? { bottom: pane.place === 'far' ? pane.h * 0.16 : 64 } : null }),
  screens: { play(ui, pane, app) {
    const c = pane.ctx, f = pane.free, v = app.show.view, w = app.match.world, s = pane.size('small'), box = (b, k = 1) => { if (!b) return; c.fillStyle = `rgba(30,30,30,${0.75 * k})`; c.fillRect(b.x, b.y, b.w, b.h); };
    if (w.flat) app.show.onCanvas(c, w);
    for (const n of ['score', 'map', 'tray']) { const b = pane.strip(n); box(b, b?.k); if (b) pane.text(n, b.x + 8, b.y + b.h / 2, { size: s, color: '#fff', base: 'middle' }); }
    c.lineWidth = 2; c.strokeStyle = '#e02'; c.strokeRect(f.x, f.y, f.w, f.h);
    const q = w.flat ? app.show.view.to(w.me.x, w.me.z) : onGlass(app.show.camera, pane, { x: w.me.x, y: 1.6, z: w.me.z }); pane.text('Nan', q.x, q.y - 8, { size: s, align: 'center', color: '#fff', edge: { color: '#000', width: 3 } });
    pane.text(`${Math.round(v.seen * 100)}% of it, ${v.k.toFixed(1)} px a unit${v.turned ? ', turned' : ''}${v.part ? `, ${v.more.left.toFixed(0)} more left, ${v.more.right.toFixed(0)} right` : ''}`, f.x + 6, f.y + s + 2, { size: s, color: '#fff', max: f.w - 12 });
  } },
  async show(app, stage) {
    const { THREE } = stage, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 1, 900), frame = new Frame(), grey = (color) => new THREE.MeshStandardNodeMaterial({ color, roughness: 1 }); scene.background = new THREE.Color('#5a6068');
    scene.add(new THREE.HemisphereLight('#fff', '#666', 2)); const sun = new THREE.DirectionalLight('#fff', 2); sun.position.set(-4, 9, 5); scene.add(sun);
    const unit = new THREE.BoxGeometry(1, 1, 1), box = (mat) => { const m = new THREE.Mesh(unit, mat); scene.add(m); return m; }, plane = box(grey('#70767e')); plane.scale.set(900, 1, 900); plane.position.y = -1.02;
    const floor = box(grey('#b8b8b0')), me = box(grey('#d02818')), blocks = Array.from({ length: 24 }, () => box(grey('#8d9299'))), put = (m, x, y, z, w, h, d) => { m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); };
    const lay = (w) => { const p = PLACES[w.place], up = w.place === 'tower'; put(floor, 0, -0.5, 0, p.x, 0.5, p.z); put(me, w.me.x, 0, w.me.z, 0.9, 1.5, 0.9); blocks.forEach((b, i) => { b.visible = !up || Math.floor(i / 3) * 3 < w.high; if (up) put(b, ((i * 7) % 3 - 1) * 2.6, Math.floor(i / 3) * 3, 0, 2.2, 2.8, 2.2); else put(b, ((i % 12) / 11 - 0.5) * (p.x - 1.2), 0, (i < 12 ? -0.5 : 0.5) * (p.z - 1.2), 1, i % 11 ? p.high * 0.4 : p.high, 1); }); };
    const show = {
      view: frame.view, camera,
      begin(w) { frame.cut(); lay(w); app.devices.seats[0].project = (u, v) => onPlane(camera, u, v); },
      draw(w, alpha, a, dt) {
        w ??= { place: 'garden', me: { x: 0, z: 0 } }; lay(w); const p = PLACES[w.place], hero = { x: w.me.x, y: 0.8, z: w.me.z, r: 1 };
        if (!w.flat) frame.look(camera, a.pane, { place: [[-p.x / 2, -0.5, -p.z / 2], [p.x / 2, w.place === 'tower' ? w.high : p.high, p.z / 2]], down: p.down, sit: p.sit, least: p.least, turn: p.turn, hero, dt });
        stage.draw(scene, camera);
      },
      onCanvas(c, w) { const p = PLACES[w.place]; frame.flat(app.pane, { place: { x: -p.x / 2, y: -p.z / 2, w: p.x, h: p.z }, turn: 'auto', hero: { x: w.me.x, y: w.me.z, r: 1 }, dt: 1 / 60 }); c.fillStyle = '#5a6068'; c.fillRect(0, 0, app.w, app.h); c.save(); frame.view.put(c); c.fillStyle = '#b8b8b0'; c.fillRect(-p.x / 2, -p.z / 2, p.x, p.z); c.fillStyle = '#8d9299'; for (let i = 0; i < 12; i++) c.fillRect((i / 11 - 0.5) * (p.x - 1.2) - 0.5, -p.z / 2 + 0.2, 1, i % 11 ? 1 : 3); c.fillStyle = '#d02818'; c.fillRect(w.me.x - 0.5, w.me.z - 0.5, 1, 1); c.restore(); },
      hero: () => { const w = app.match?.world; return w ? { x: w.me.x, y: 0.8, z: w.me.z, r: 0.8 } : null; },
    };
    lay({ place: 'garden', me: { x: 0, z: 0 } }); await stage.ready(scene, camera); return show;
  },
};
