// Puts one free typeface into a game, as a .js file that works in the build, in the tools and in a real page alike.
//   node tools/font.mjs <game> barlow-condensed [700] [--set latin] [--name "Barlow Condensed"]
//   node tools/font.mjs <game> path/to/own.woff2 --name "Own Face"
// The name is the one on fontsource.org. It fetches the package without running anything in it, and keeps the licence.
// In show.js:   import { face } from './type/barlow-condensed-700.js';   await app.pane.useFace(face);
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { gameDir } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
const args = readArgs(), [id, what, weight = '400'] = args._;
if (!id || !what) { console.log('node tools/font.mjs <game> <fontsource name | file.woff2> [weight] [--set latin] [--name "Shown Name"]'); process.exit(1); }
const dir = path.join(gameDir(id), 'type'), stop = (t) => { console.error(t); process.exit(1); };
let file, name = args.name, licence = null, slug = path.basename(what).replace(/\.\w+$/, '');
if (/\.(woff2?|ttf|otf)$/.test(what)) { file = path.resolve(what); if (!fs.existsSync(file)) stop(`No file at ${what}`); if (!name) stop('Give --name, what the typeface is called.'); const l = fs.readdirSync(path.dirname(file)).find((f) => /licen[cs]e|ofl/i.test(f)); licence = l ? path.join(path.dirname(file), l) : null; }
else {
  slug = what.replace(/^@fontsource\//, '').toLowerCase().replace(/\s+/g, '-'); if (!/^[a-z0-9-]+$/.test(slug)) stop(`"${what}" isn't a typeface's name.`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'face-'));
  let got; try { got = execFileSync('npm', ['pack', `@fontsource/${slug}`, '--silent', '--ignore-scripts', '--pack-destination', tmp], { encoding: 'utf8', cwd: tmp }).trim().split('\n').at(-1); } catch { stop(`npm has no @fontsource/${slug}. Look the name up on fontsource.org.`); }
  execFileSync('tar', ['-xzf', path.join(tmp, path.basename(got)), '-C', tmp]);
  const files = path.join(tmp, 'package/files'), set = args.set ?? 'latin', all = fs.readdirSync(files).filter((f) => f.endsWith('.woff2') && f.includes(`-${set}-`));
  const one = `${slug}-${set}-${weight}-normal.woff2`; if (!all.includes(one)) stop(`No ${weight} in ${set}. There are: ${all.map((f) => f.replace(`${slug}-${set}-`, '').replace('.woff2', '')).join(', ')}`);
  file = path.join(files, one); licence = path.join(tmp, 'package/LICENSE');
  // some packages have no metadata.json. Their style sheets name the face too, and the name asked for is close enough at last
  const within = (f) => { try { return fs.readFileSync(path.join(tmp, 'package', f), 'utf8'); } catch { return ''; } }, facts = within('metadata.json');
  name ??= (facts && JSON.parse(facts).family) || [`${weight}.css`, `${set}-${weight}.css`, 'index.css'].map((f) => within(f).match(/font-family:\s*['"]([^'"]+)['"]/)?.[1]).find(Boolean) || slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
}
const bytes = fs.readFileSync(file), to = path.join(dir, `${slug}-${weight}.js`), kind = path.extname(file).slice(1);
fs.mkdirSync(dir, { recursive: true });
if (licence && fs.existsSync(licence)) fs.copyFileSync(licence, path.join(dir, `${slug}-LICENCE.txt`)); else console.log("No licence file came with it. Find out whether you may put it in a game.");
fs.writeFileSync(to, `// ${name} ${weight}. See ${slug}-LICENCE.txt.\nexport const face = { name: ${JSON.stringify(name)}, weight: ${JSON.stringify(String(weight))}, data: 'data:font/${kind};base64,${bytes.toString('base64')}' };\n`);
console.log(`${path.relative(process.cwd(), to)}, ${(bytes.length / 1024).toFixed(0)} KB, ${name} ${weight}\n\nIn show.js:\n  import { face } from './type/${slug}-${weight}.js';\n  await app.pane.useFace(face);          // it is pane.font from here; add a fallback with useFace(face, 'serif')`);
