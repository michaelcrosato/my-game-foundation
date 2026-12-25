// Puts the showcase in one folder that any web server can hold: index.html, which opens the games, and each game under play/.
//   node tools/showcase.mjs [--out folder] [--head extra.html]      --head: lines for the first page's <head>, such as a site's own tags
// Which games stand in it is in showcase/games.js, their pictures in showcase/pics/<id>.webp (1280 x 720).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { GAMES } from '../showcase/games.js';
const args = readArgs(), here = path.join(ROOT, 'showcase'), out = path.resolve(args.out ?? path.join(ROOT, 'out/my-game-foundation')), build = (id, file) => { const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/build.mjs'), id, '--out', file, '--no-try'], { encoding: 'utf8' }); if (r.status) { console.error(r.stdout + r.stderr); process.exit(1); } };
export const picsFile = () => fs.writeFileSync(path.join(here, 'pics.js'), `// Made by tools/showcase.mjs from pics/\nexport const PICS = ${JSON.stringify(Object.fromEntries(GAMES.map(({ id }) => [id, `data:image/webp;base64,${fs.readFileSync(path.join(here, 'pics', `${id}.webp`)).toString('base64')}`])), null, 1)};\n`);
picsFile(); if (args.pics) process.exit(0);
fs.mkdirSync(path.join(out, 'play'), { recursive: true });
build(here, path.join(out, 'index.html'));
if (args.head) { const f = path.join(out, 'index.html'), more = fs.readFileSync(args.head, 'utf8').trim(), s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, (/<title>/.test(more) ? s.replace(/<title>.*?<\/title>\n/, '') : s).replace('<meta charset="utf-8">\n', () => `<meta charset="utf-8">\n${more}\n`)); }
// The way back: shown on a game's title, and where a game can't start, so it is never in the way of a play. Circle does the same there.
const back = `<style>#all{position:fixed;right:calc(12px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));z-index:9;padding:13px 18px;font:600 16px system-ui,sans-serif;color:#fff;background:rgba(12,14,18,.82);text-decoration:none;border-radius:4px}#all:focus-visible{outline:3px solid #ffd84a}#all[hidden]{display:none}</style>
<a id="all" href="../index.html" hidden>All seven games</a>
<script>(() => { const a = document.getElementById('all'); let ready = 0; setInterval(() => { const g = window.__game?.app ?? window.__game, on = g?.screen === 'title' || g?.screen === 'cannot'; a.hidden = !on; const down = on && [...(navigator.getGamepads?.() ?? [])].some((p) => p?.buttons[1]?.pressed); if (!on || down) { if (down && ready > 3) location.assign(a.href); ready = 0; } else ready++; }, 100); })();</script>
</body>`;
for (const { id } of GAMES) { const f = path.join(out, 'play', `${id}.html`); build(id, f); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/<\/body>(?![\s\S]*<\/body>)/, () => back)); }
// every typeface keeps its licence beside it
const faces = [here, ...GAMES.map(({ id }) => path.join(ROOT, 'games', id))].flatMap((d) => (fs.existsSync(path.join(d, 'type')) ? fs.readdirSync(path.join(d, 'type')).filter((f) => /LICENCE/.test(f)).map((f) => [f, path.join(d, 'type', f)]) : []));
const texts = new Map(faces); fs.writeFileSync(path.join(out, 'LICENCES.txt'), ['Typefaces and libraries in these pages, with their licences.', 'three.js, MIT licence, Copyright 2010-2026 three.js authors, https://threejs.org', ...[...texts].map(([f, p]) => `\n==== ${f.replace(/-LICENCE\.txt$/, '')} ====\n\n${fs.readFileSync(p, 'utf8').trim()}`)].join('\n') + '\n');
const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`${path.relative(process.cwd(), out)}: ${GAMES.length} games, ${(size(out) / 1048576).toFixed(1)} MB`);
