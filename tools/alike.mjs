// How alike are the games? Before building (--idea) it compares the sheets; after, also the pictures, screens, words and code.
//   node tools/alike.mjs                 every pair
//   node tools/alike.mjs <game> [--idea] one game against all before it
// 0 is nothing in common, 100 the same. A high number is a question to answer, not a verdict.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT, allGames, openGame, PLACES, takeUp } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { factsOf, wornRoads, shelfOfGames, shared, wordsOf, FACTS, habits, hasHabit } from './lib/facts.mjs';
const args = readArgs(), one = args._[0];
if (args.child) { const s = await sign(args.child); fs.writeSync(1, `\n@@${JSON.stringify(s)}\n`); process.exit(0); }

if (one) {
  const file = path.join(ROOT, 'games', one, 'GAME.md'), sheet = fs.readFileSync(file, 'utf8'), me = factsOf(sheet), roads = wornRoads(sheet);
  if (roads.length) console.log(`Worn roads this sheet may be on (workflow/worn.txt; words only, so look for yourself):\n${roads.map((r) => `  ${r.road} (${r.seen})`).join('\n')}\nKeep it if it's what you want, and not only what came first.\n`);
  if (!me && args.idea) { if (!roads.length) console.log('On none of the worn roads. No ```facts block, so nothing else to compare.'); process.exit(0); }
  if (!me) { console.error('GAME.md has no ```facts block.'); process.exit(2); }
  const empty = FACTS.filter((f) => !me[f]); if (empty.length) console.log(`Not filled in: ${empty.join(', ')}`);
  let worst = 0;
  for (const g of shelfOfGames(one)) {
    const s = shared(me, g).filter((x) => x.fact !== 'family'), kind = shared(me, g).some((x) => x.fact === 'family'); if (!s.length) continue;
    worst = Math.max(worst, s.length + (kind ? 1 : 0));
    console.log(`\nLike ${g.title ?? g.id}${kind ? ' (the same kind of game)' : ''}:`); for (const x of s) console.log(`  ${x.fact}: "${x.a}" and "${x.b}"`);
  }
  const worn = habits(shelfOfGames(one)), mine = worn.filter((h) => hasHabit(me, h.habit));
  if (mine.length) console.log(`\nHabits it shares with the games before it:\n${mine.map((h) => `  ${h.habit} (${h.in} of the last ${h.of})`).join('\n')}`);
  const rut = worn.length >= 3 && mine.length > worn.length / 2; if (rut) { console.log(`That is ${mine.length} of the ${worn.length} habits of this shelf. Drop some until it is half or fewer.`); process.exitCode = 1; }
  if (worst >= 3) { console.log('\nToo close. Change what they share, or say in GAME.md why it must be so.'); process.exitCode = 1; } else if (!rut) console.log(worst ? '\nFar enough apart. Look at what they share all the same.' : '\nUnlike every game before it.');
  if (args.idea) process.exit(process.exitCode ?? 0);
}

const ids = allGames(); if (ids.length < 2) { console.log('One game or none: nothing to compare.'); process.exit(0); }
const signs = {};
await Promise.all(ids.map((id) => new Promise((ok) => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--child', id], { stdio: ['ignore', 'pipe', 'pipe'] }); let o = '', e = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { e += d; }); p.on('exit', () => { const m = o.match(/\n@@(.*)\n/); if (m) signs[id] = JSON.parse(m[1]); else console.error(`${id} did not open: ${e.split('\n').find((l) => /Error/.test(l))}`); ok(); }); })));
const part = {
  facts: (a, b) => { const s = shared(a.facts ?? {}, b.facts ?? {}); return Math.min(1, s.reduce((n, x) => n + x.how, 0) / 4); },
  colour: (a, b) => a.hist.reduce((n, v, i) => n + Math.min(v, b.hist[i]), 0),
  title: (a, b) => overlap(a.title, b.title), hud: (a, b) => overlap(a.hud, b.hud),
  words: (a, b) => { const A = new Set(a.words), B = new Set(b.words); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.min(A.size, B.size)); },
  code: (a, b) => { const A = new Set(a.code), B = new Set(b.code); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.min(A.size, B.size)); },
};
function overlap(a, b) { let both = 0, any = 0; for (let i = 0; i < a.length; i++) { if (a[i] && b[i]) both++; if (a[i] || b[i]) any++; } return any ? both / any : 0; }
const rows = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = signs[ids[i]], b = signs[ids[j]]; if (!a || !b || (one && ids[i] !== one && ids[j] !== one)) continue; const r = Object.fromEntries(Object.entries(part).map(([k, f]) => [k, Math.round(f(a, b) * 100)])); rows.push({ pair: `${ids[i]} / ${ids[j]}`, ...r }); }
const wide = Math.max(...rows.map((r) => r.pair.length)); console.log(`\n${''.padEnd(wide)}  ${Object.keys(part).map((k) => k.padStart(7)).join('')}`);
for (const r of rows) console.log(`${r.pair.padEnd(wide)}  ${Object.keys(part).map((k) => String(r[k]).padStart(7)).join('')}`);
console.log(`\nfacts: what the sheets say. colour: the pictures' colours. title, hud: where things sit on the screen.\nwords: words on the screens. code: runs of five lines that are the same, outside the base and the shelf.`);
if (args.json) fs.writeFileSync(path.resolve(String(args.json)), JSON.stringify({ rows, signs: Object.fromEntries(Object.entries(signs).map(([k, v]) => [k, { ...v, code: v.code.length }])) }, null, 1));

/** What can be measured of one game: its colours, where its title and HUD put things, its words, its code. */
async function sign(id) {
  const { env, app, game } = await openGame(id, PLACES.laptop), pane = app.pane; pane.log = []; takeUp(env, app, 'keys');
  const hist = new Array(8 * 12).fill(0), words = new Set(), G = 24, H = 14; let title = null, hud = null, n = 0;
  const mask = () => { const m = new Array(G * H).fill(0), put = (x, y, w, h) => { for (let gy = Math.max(0, Math.floor((y / app.h) * H)); gy < Math.min(H, Math.ceil(((y + h) / app.h) * H)); gy++) for (let gx = Math.max(0, Math.floor((x / app.w) * G)); gx < Math.min(G, Math.ceil(((x + w) / app.w) * G)); gx++) m[gy * G + gx] = 1; }; for (const t of pane.log) put(t.x, t.y, t.w, t.h); if (app.screen !== 'play') for (const i of app.ui.items) put(i.x, i.y, i.w, i.h); return m; };
  const take = async () => { const c = await env.picture(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4 * 37) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0; let h = 0; if (hi > lo) h = hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4; const light = Math.min(3, Math.floor(hi * 4)); hist[s < 0.16 ? light * 2 : 8 + Math.floor(h * 2) % 12 * 7 % 84 + (hi < 0.45 ? 0 : s > 0.6 ? 1 : 2)]++; n++; } for (const t of pane.log) for (const w of wordsOf(t.full)) if (w.length > 2 && !/^\d+$/.test(w)) words.add(w); };
  app.quit(); env.run(app, 3); title = mask(); await take();
  for (const v of Object.keys(game.views ?? {})) { await app.openView(v); app.held = true; env.run(app, 2); if (app.screen === 'play' && !hud) hud = mask(); await take(); app.held = false; }
  const dir = path.join(ROOT, 'games', id), code = new Set(), lines = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').map((l) => l.replace(/\/\/.*/, '').replace(/\s+/g, ' ').trim()).filter((l) => l.length > 3 && !l.startsWith('import ')));
  for (const l of lines) for (let i = 0; i + 5 <= l.length; i++) code.add(l.slice(i, i + 5).join('\n'));
  let hash = [...code].map((s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; });
  return { facts: factsOf(fs.readFileSync(path.join(dir, 'GAME.md'), 'utf8')), hist: hist.map((v) => v / n), title, hud: hud ?? title, words: [...words], code: hash };
}
