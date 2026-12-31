// Serves the games to a real browser on this computer, unbuilt: change a file, reload the page.
//   node tools/serve.mjs [--port 0]      then open the address it prints
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, allGames, loadGame, gameDir, tapesOf } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
const args = readArgs(), TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.css': 'text/css', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const M = '/node_modules/', local = { three: `${M}three/build/three.webgpu.js`, 'three/webgpu': `${M}three/build/three.webgpu.js`, 'three/tsl': `${M}three/build/three.tsl.js`, 'three/addons/': `${M}three/examples/jsm/`, '@dimforge/rapier3d-compat': `${M}@dimforge/rapier3d-compat/dist/rapier.mjs` };
const page = (id, title, tapes) => `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><style>html,body{margin:0;height:100%;overflow:hidden;background:#3a3a3a}#game{position:fixed;inset:0}</style><script type="importmap">${JSON.stringify({ imports: local })}</script></head><body><div id="game"></div><script type="module">import { start } from '/base/index.js'; import game from '/games/${id}/game.js'; game.tapes = ${JSON.stringify(tapes)}; start(game);</script></body></html>`;
const server = http.createServer(async (q, r) => {
  const url = new URL(q.url, 'http://x'), at = decodeURIComponent(url.pathname), send = (code, type, body) => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); r.end(body); };
  try {
    if (at === '/') return send(200, 'text/html', `<meta charset="utf-8"><title>Games</title>${allGames().map((g) => `<p><a href="/play/${g}">${g}</a></p>`).join('')}`);
    const m = at.match(/^\/play\/([\w-]+)$/); if (m && allGames().includes(m[1])) return send(200, 'text/html', page(m[1], (await loadGame(m[1])).title, tapesOf(gameDir(m[1]))));
    const file = path.join(ROOT, path.normalize(at)); if (!file.startsWith(ROOT + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return send(404, 'text/plain', 'Not here');
    send(200, TYPES[path.extname(file)] ?? 'application/octet-stream', fs.readFileSync(file));
  } catch (e) { send(500, 'text/plain', String(e.message)); }
});
server.listen(+(args.port ?? 0), '127.0.0.1', () => console.log(`http://127.0.0.1:${server.address().port}/`));
