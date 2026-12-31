// Opens a built .html file's own script in the stand-in page, lets it run on its own clock, and presses play.
//   node tools/lib/try-built.mjs <file.html>          prints {"screen":...,"errors":[...]}
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { standIn } from './stand-in.mjs';
import { needs3D } from './needs3d.mjs';
import { ROOT } from './open.mjs';
const html = fs.readFileSync(process.argv[2], 'utf8'), js = html.match(/<script type="module">\n([\s\S]*?)\n<\/script>\n<\/body>/)?.[1];
if (!js) { console.log(JSON.stringify({ errors: ['no script in it'] })); process.exit(1); }
const env = await standIn({ w: 640, h: 360, gpu: needs3D(html).gpu }), started = Date.now();
setInterval(() => { env.time += 16; }, 16);
for (const k of ['FontFace', 'AudioContext', 'matchMedia', 'focus', 'getComputedStyle']) if (!(k in globalThis)) Object.defineProperty(globalThis, k, { value: env[k], configurable: true, writable: true });
const file = path.join(ROOT, 'out', `.try-${process.pid}.mjs`); fs.writeFileSync(file, js.replaceAll('<\\/script', '</script').replaceAll('<\\!--', '<!--'));
const errors = []; process.on('unhandledRejection', (e) => errors.push(String(e?.stack ?? e)));
try { await import(pathToFileURL(file).href); } catch (e) { errors.push(String(e.stack ?? e)); } finally { fs.unlinkSync(file); }
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), door = () => globalThis.__game;
while (Date.now() - started < 40000 && !errors.length && !['title', 'cannot'].includes(door()?.screen)) await wait(50);
const title = door()?.screen; if (title === 'title') { door().app.play({ seed: 1 }); await wait(1500); }
console.log(JSON.stringify({ title, screen: door()?.screen, seconds: +(door()?.app.match?.ctx.t ?? 0).toFixed(1), errors: [...errors, ...(door()?.errors ?? [])] })); process.exit(0);
