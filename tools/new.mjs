// Starts a game: a folder with its sheet and the least code that runs.
//   node tools/new.mjs <id> --title "Name" [--stage flat|three]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
const args = readArgs(), id = args._[0];
if (!/^[a-z][a-z0-9-]{2,40}$/.test(id ?? '')) { console.log('node tools/new.mjs <id> --title "Name" [--stage flat|three]     the id is small letters, digits and hyphens'); process.exit(1); }
const dir = path.join(ROOT, 'games', id); if (fs.existsSync(dir)) { console.error(`games/${id} is already there.`); process.exit(1); }
const stage = args.stage === 'three' ? 'three' : 'flat', title = args.title && args.title !== true ? args.title : id;
const show = { flat: `export async function make(app, stage) {
  return {
    on: {},                                                 // { event(e, app) { ... } }: sparks, shakes, marks
    draw(world, alpha, app) {
      const c = stage.begin();
      c.fillStyle = '#6b6b6b'; c.fillRect(0, 0, stage.w, stage.h);
      if (!world) return;
      c.fillStyle = '#d8d8d8'; c.fillRect(stage.w / 2 + world.me.x * 40 - 12, stage.h / 2 + world.me.y * 40 - 12, 24, 24);
    },
    hero: () => { const m = app.match?.world.me; return m ? { x: stage.w / 2 + m.x * 40, y: stage.h / 2 + m.y * 40, r: 12 } : null; },      // where the player is on the screen: the check sees to it that they stay in the picture
  };
}`, three: `export async function make(app, stage, tell) {
  const { THREE } = stage, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  scene.background = new THREE.Color('#6b6b6b'); scene.add(new THREE.HemisphereLight('#ffffff', '#555555', 3));
  const me = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ color: '#d8d8d8' })); scene.add(me);
  camera.position.set(0, 9, 9); camera.lookAt(0, 0, 0);
  await tell('Building the shaders', 0.8); await stage.ready(scene, camera);
  return {
    on: {},                                                 // { event(e, app) { ... } }: sparks, shakes, marks
    draw(world) { if (world) me.position.set(world.me.x, 0, world.me.y); stage.draw(scene, camera); },
    hero: () => ({ x: me.position.x, y: me.position.y, z: me.position.z, r: 0.5 }),      // where the player is in the world: the check sees to it that they stay in the picture
  };
}` }[stage];
fs.mkdirSync(dir, { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'workflow/blank'))) fs.writeFileSync(path.join(dir, f), fs.readFileSync(path.join(ROOT, 'workflow/blank', f), 'utf8').replaceAll('{{id}}', id).replaceAll('{{title}}', title).replaceAll('{{stage}}', stage).replaceAll('{{date}}', new Date().toISOString().slice(0, 16)).replace('{{show}}', () => show));
console.log(`games/${id}/ is ready. Fill in GAME.md first, then: node tools/alike.mjs ${id} --idea`);
