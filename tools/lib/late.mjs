// What three.js still builds in the middle of play, where a real card stands still for a tenth of a second or two each time.
// The game is opened as a player opens it, with everything built behind the loading screen, and a robot plays. three builds when a thing is
// first rendered, drawn or not: so nothing is drawn at all, and a frame is rendered only when something is in sight that wasn't there before,
// and some times a second anyway, for whatever turns up by coming nearer. The show goes at twenty frames a second, as on a slow phone: what it
// puts there for less than that is gone before anybody sees it, and each frame costs as much here as a tenth of a second of the rules.
import { openGame } from './open.mjs';
import { startOf } from '../../base/match.js';

const FPS = 20;

/** @returns {Promise<{ built:number, title:object[], play:object[], seconds:number, errors:string[] }>} late: { t, what, pipeline } */
export async function lateBuilds(id, { seconds = 60, seed = 'check', bot = 'able', options = {}, warm = true } = {}) {
  const { env, app, door } = await openGame(id, { w: 320, h: 180, dpr: 1, device: 'keys' }, { warm }), { stage } = app;
  if (stage.kind !== 'three') return null;
  const { renderer } = stage, render = renderer.render, book = new Map(), turns = new WeakMap(); let inside = false;
  renderer.backend.draw = () => {};
  renderer.render = (scene, camera) => {
    if (inside) return render(scene, camera);
    const turn = (turns.get(scene) ?? 0) + 1; turns.set(scene, turn);
    if (stage.fresh(scene, { shown: true, book }).size || turn % (turn < 10 * FPS ? 2 : 4) === 1) { inside = true; try { render(scene, camera); } finally { inside = false; } }
    else { scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld(); }
  };
  const built = stage.built, breathe = () => new Promise((ok) => setTimeout(ok, 0));
  env.run(app, 60); const title = stage.late.splice(0);
  const start = startOf(app.game, { bot, seed, options }); app.play({ seed: start.seed, options: start.options, seats: start.seats }); door.robot(bot);
  let played = 0; for (; played < seconds * FPS && app.screen === 'play'; played++) { env.run(app, 1, 1 / FPS); if (played % 40 === 0) await breathe(); }
  await breathe();
  return { built, title, play: stage.late.filter((x) => x.screen === 'play'), seconds: played / FPS, errors: door.errors };
}
