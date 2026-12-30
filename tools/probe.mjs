// A folder of pages that measure the games in a real browser, where the stand-in page can't look: loading time, freezes, sharpness, what
// three.js still had to build in play, and errors. Robots play; nobody has to touch anything, and there is no sound without a press.
//   node tools/probe.mjs <game> [<game> ...] [--out folder] [--seconds 40] [--upright]
// Put the folder on any private web address, or open it with a local server, and open index.html in the browser you want to know about. It goes
// through the games one after the other and writes the numbers on the screen, so that a picture of the screen is the result.
// --upright: every game also in the shape of a phone held upright.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, loadGame } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
const args = readArgs(), ids = args._, out = path.resolve(args.out && args.out !== true ? args.out : path.join(ROOT, 'out/probe')), seconds = +(args.seconds ?? 40);
if (!ids.length) { console.log('node tools/probe.mjs <game> [<game> ...] [--out folder] [--seconds 40] [--upright]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const list = [];
for (const id of ids) {
  const file = path.join(out, `${path.basename(id)}.html`), r = spawnSync(process.execPath, [path.join(ROOT, 'tools/build.mjs'), id, '--out', file, '--no-try'], { encoding: 'utf8' });
  if (r.status) { console.error(r.stdout + r.stderr); process.exit(1); }
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/<\/body>(?![\s\S]*<\/body>)/, () => '<script src="probe.js"></script>\n</body>'));
  const game = await loadGame(id); list.push({ id: path.basename(id), title: game.title, robot: game.bots?.able ? 'able' : Object.keys(game.bots ?? {})[0] });
}
fs.copyFileSync(path.join(ROOT, 'tools/lib/probe-page.js'), path.join(out, 'probe.js'));
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(ROOT, 'tools/lib/probe.html'), 'utf8').replace('/*LIST*/', () => JSON.stringify({ games: list, seconds, upright: !!args.upright })));
console.log(`${path.relative(process.cwd(), out)}: ${list.length} games, ${seconds} s each${args.upright ? ', twice' : ''}. Open index.html in a real browser.`);
