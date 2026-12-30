// A short stamp of a game's rules, for the build to put into the page: a play kept under another stamp is dropped (base/keep.js).
// It is worked out from rules.js and everything that imports, as it comes out of the bundler with names and spacing squeezed, so nobody
// has to raise a number. A new picture, sound or comment doesn't cost a player their play; a new rule, level or price does.
import path from 'node:path';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';

export async function stampOf(dir) {
  const squeeze = async (file) => { const r = await build({ entryPoints: [path.join(dir, file)], bundle: true, format: 'esm', minify: true, legalComments: 'none', write: false, metafile: true, outdir: 'nowhere', logLevel: 'silent', external: ['three', 'three/*', '@dimforge/*'], loader: { '.png': 'empty', '.jpg': 'empty', '.webp': 'empty', '.woff2': 'empty', '.ttf': 'empty', '.otf': 'empty', '.mp3': 'empty', '.ogg': 'empty', '.glb': 'empty', '.svg': 'text', '.txt': 'text' } }); return { text: r.outputFiles[0].text, gives: Object.values(r.metafile.outputs)[0].exports }; };
  const rules = fs.existsSync(path.join(dir, 'rules.js')) ? await squeeze('rules.js') : null;
  const all = rules && ['begin', 'step'].every((k) => rules.gives.includes(k)) ? rules : await squeeze('game.js');   // rules kept somewhere else: then everything counts, which is safe and forgets more often
  return createHash('sha256').update(all.text).digest('hex').slice(0, 12);
}
