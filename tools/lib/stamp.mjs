// A short stamp of a game's rules, for the build to put into the page: a play kept under another stamp is dropped (base/keep.js).
// It is worked out from rules.js and everything that imports, as it comes out of the bundler with names and spacing squeezed, so nobody
// has to raise a number. A new picture, sound or comment doesn't cost a player their play; a new rule, level or price does.
import path from 'node:path';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const HOW = { bundle: true, format: 'esm', legalComments: 'none', write: false, metafile: true, outdir: 'nowhere', logLevel: 'silent', external: ['three', 'three/*', '@dimforge/*'], loader: { '.png': 'empty', '.jpg': 'empty', '.webp': 'empty', '.woff2': 'empty', '.ttf': 'empty', '.otf': 'empty', '.mp3': 'empty', '.ogg': 'empty', '.glb': 'empty', '.svg': 'text', '.txt': 'text' } };
export async function stampOf(dir) {
  const squeeze = async (file) => { const r = await build({ ...HOW, entryPoints: [path.join(dir, file)], minify: true }); return { text: r.outputFiles[0].text, gives: Object.values(r.metafile.outputs)[0].exports }; };
  const rules = fs.existsSync(path.join(dir, 'rules.js')) ? await squeeze('rules.js') : null;
  const all = rules && ['begin', 'step'].every((k) => rules.gives.includes(k)) ? rules : await squeeze('game.js');   // rules kept somewhere else: then everything counts, which is safe and forgets more often
  return createHash('sha256').update(all.text).digest('hex').slice(0, 12);
}
/**
 * A stamp of everything a robot's play comes from: game.js and whatever it imports, the kept plays, the base and the tools that play. Only what
 * the `show` line opens is left out. Two plays under one stamp, asked for in the same words, are the same play, so nobody has to play it twice.
 */
export async function playStamp(dir, game) {
  const players = fileURLToPath(new URL('./plays.mjs', import.meta.url)), root = path.join(path.dirname(players), '../..'), entry = path.join(dir, 'game.js'), { metafile: { inputs } } = await build({ ...HOW, packages: 'external', platform: 'node', absWorkingDir: root, entryPoints: [entry, players] });
  const seen = new Set(), show = String(game.show ?? ''), go = (file) => { if (seen.has(file) || !inputs[file]) return; seen.add(file); for (const i of inputs[file].imports) if (!i.external && !(i.kind === 'dynamic-import' && path.resolve(root, file) === entry && show.includes(i.original))) go(i.path); };
  for (const f of [entry, players]) go(path.relative(root, f)); const h = createHash('sha256').update(process.version + JSON.stringify(game.tapes ?? {}));
  for (const f of [...seen].sort()) h.update(f).update(fs.readFileSync(path.resolve(root, f))); return h.digest('hex').slice(0, 16);
}
