// Makes one .html file of a game.
//   node tools/build.mjs <game> [--offline] [--out file.html] [--min] [--artifact] [--no-try]
// --artifact adds the line claude.ai asks of a page that is published there.
// three.js and Rapier load from jsDelivr at the pinned versions, as the owner's game matrix asks. --offline puts them inside.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { ROOT, gameDir, loadGame } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { stampOf } from './lib/stamp.mjs';
import { tapeNews, wordsIn } from './lib/tapes.mjs';
import { keptOf } from '../base/match.js';
import { IMPORTS } from '../base/versions.js';
const args = readArgs(), id = args._[0];
if (!id) { console.log('node tools/build.mjs <game> [--offline] [--out file.html] [--min]'); process.exit(1); }
const dir = gameDir(id), game = await loadGame(id), outside = [...(args.offline && game.stage === 'three' ? [] : ['three', 'three/*']), ...(args.offline ? [] : ['@dimforge/rapier3d-compat'])];   // a flat game never opens three.js
// plays kept by hand that a clip asks for go along; those that only views ask for are for the tools, which read them from the folder
const words = wordsIn(Object.values(game.clips ?? {})), tapes = words.map((w, i) => { keptOf(game, `tape:${w}`); return `import t${i} from ${JSON.stringify(path.join(dir, 'tapes', `${w}.json`))};\n`; }).join('') + (words.length ? `game.tapes = { ${words.map((w, i) => `${JSON.stringify(w)}: t${i}`).join(', ')} };\n` : '');
for (const l of await tapeNews(game, dir, words)) console.log(l);
const code = await build({
  stdin: { contents: `import { start } from ${JSON.stringify(path.join(ROOT, 'base/index.js'))};\nimport game from ${JSON.stringify(path.join(dir, 'game.js'))};\n${tapes}start(game, { stamp: ${JSON.stringify(await stampOf(dir))} });`, resolveDir: ROOT },
  bundle: true, format: 'esm', target: 'es2022', write: false, external: outside, minify: !!args.min, legalComments: 'inline', nodePaths: [path.join(ROOT, 'node_modules')], logLevel: 'error',
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl', '.otf': 'dataurl', '.mp3': 'dataurl', '.ogg': 'dataurl', '.glb': 'binary', '.svg': 'text', '.txt': 'text' },
});
const js = code.outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'), uses = (n) => new RegExp(`(from|import)\\s*\\(?\\s*["']${n}`).test(js);
const map = Object.fromEntries(Object.entries(IMPORTS).filter(([k]) => !args.offline && (k.startsWith('three') ? game.stage === 'three' : uses(k))));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), page = game.page ?? {};
const html = `<!DOCTYPE html>
<html lang="${esc(page.lang ?? 'en')}">
<head>
<meta charset="utf-8">
<title>${esc(game.title)}</title>
${page.about ? `<meta name="description" content="${esc(page.about)}">\n` : ''}${args.artifact ? `<meta name="claude:search" content="${esc(`${game.title}, a browser game. ${page.about ?? ''} Plays on a controller, keyboard and mouse, or touch.`)}">\n` : ''}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<style>html,body{margin:0;height:100%;overflow:hidden;background:${esc(page.ground ?? '#3a3a3a')};color:${esc(page.ink ?? '#e4e4e4')};overscroll-behavior:none}#game{position:fixed;inset:0}#first{position:absolute;left:6vw;bottom:8vh;font:18px sans-serif}</style>
${Object.keys(map).length ? `<script type="importmap">${JSON.stringify({ imports: map })}</script>\n` : ''}</head>
<body>
<div id="game"><p id="first">${esc(page.first ?? `Opening ${game.title}`)}</p></div>
<noscript>This game needs JavaScript.</noscript>
<script type="module">
${js}
document.getElementById('first')?.remove();
</script>
</body>
</html>
`;
const file = path.resolve(args.out && args.out !== true ? args.out : path.join(ROOT, 'out', `${path.basename(dir)}.html`));
fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, html);
const left = [...html.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]).filter((u) => !/w3\.org|jsdelivr\.net\/npm\/(three|@dimforge)|github\.com|threejs\.org/.test(u));
console.log(`${path.relative(process.cwd(), file)}, ${(html.length / 1024).toFixed(0)} KB${Object.keys(map).length ? ', loads three.js from jsDelivr' : ', needs no network'}${left.length ? `\nOther addresses in it: ${[...new Set(left)].slice(0, 5).join(', ')}` : ''}`);
if (args['no-try']) process.exit(0);
// the file itself is opened and a play started, because a build can break what ran before it
const run = spawnSync(process.execPath, [path.join(ROOT, 'tools/lib/try-built.mjs'), file], { encoding: 'utf8', timeout: 90000 }), said = run.stdout?.trim().split('\n').at(-1); let got = null; try { got = JSON.parse(said); } catch { /* it said nothing useful */ }
if (got?.screen === 'play' && !got.errors.length) console.log('Opened it and started a play: no errors. That was the stand-in page, not a real browser.'); else { console.error(`THE BUILT FILE DOES NOT PLAY: ${got ? JSON.stringify(got).slice(0, 700) : run.stderr?.slice(-700) || run.signal}`); process.exitCode = 1; }
