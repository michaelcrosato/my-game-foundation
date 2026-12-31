// Opens a game folder in the stand-in page.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { makeRng } from '../../base/rng.js';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const gameDir = (id) => { const d = [path.join(ROOT, 'games', id), path.resolve(id)].find((p) => fs.existsSync(path.join(p, 'game.js'))); if (!d) { console.error(`No game at games/${id}/game.js`); process.exit(2); } return d; };
export const allGames = () => fs.readdirSync(path.join(ROOT, 'games')).filter((d) => fs.existsSync(path.join(ROOT, 'games', d, 'game.js')));
/** The game as game.js has it, with the plays that were kept beside it (lib/tapes.mjs) in game.tapes. */
export const loadGame = async (id) => { const dir = gameDir(id), game = (await import(pathToFileURL(path.join(dir, 'game.js')).href)).default; game.tapes ??= tapesOf(dir); return game; };
/** { first: { seed, options, ... } } of a game's folder. One that can't be read says so and is left out. */
export function tapesOf(dir) {
  const from = path.join(dir, 'tapes'), out = {}; if (!fs.existsSync(from)) return out;
  for (const f of fs.readdirSync(from).filter((x) => x.endsWith('.json')).sort()) try { out[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(from, f), 'utf8')); } catch (e) { console.error(`tapes/${f} can't be read: ${e.message}`); }
  return out;
}

// The four places every game is looked at.
export const PLACES = {
  tv: { w: 1920, h: 1080, dpr: 1, device: 'pad' },
  laptop: { w: 1280, h: 720, dpr: 1, device: 'keys' },
  'phone-up': { w: 390, h: 844, dpr: 2, device: 'touch', safe: { l: 0, t: 47, r: 0, b: 34 } },
  'phone-side': { w: 844, h: 390, dpr: 2, device: 'touch', safe: { l: 47, t: 0, r: 47, b: 21 } },
};
export async function openGame(id, place = PLACES.laptop, more = {}) {
  const { standIn } = await import('./stand-in.mjs');
  Math.random = makeRng('stand-in');                       // shows and sounds may roll dice; the same call must give the same picture
  const game = await loadGame(id);
  const env = await standIn({ w: place.w, h: place.h, dpr: place.dpr, safe: place.safe, gpu: game.stage === 'three' && more.draw !== false, ...more });
  env.__cold = !more.warm;                                 // warm: everything is built behind the loading screen, as for a player. Slow here
  const { App } = await import('../../base/app.js');
  const app = new App(game, { env, root: env.root });
  app.byHand = true; app.quiet = !!more.quiet;             // quiet: opened without a picture of the loading or the title
  await app.open();
  if (app.errors.length) throw app.errors[0];
  return { game, env, app, door: env.__game };
}
/** Makes seat 0 a pad, keys or touch player, as a real one would: by using the device. */
export function takeUp(env, app, device) {
  if (device === 'pad') { env.pad(0).stick('L', 0, 1); env.run(app); env.pad(0).stick('L', 0, 0); }
  else if (device === 'touch') { env.finger.down(99, env.innerWidth - 3, 3); env.finger.cancel(99); }
  else { env.key('ShiftRight', true); env.key('ShiftRight', false); }
  env.run(app);
}
