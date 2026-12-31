// Over the Cat: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots, addThing, THINGS } from './rules.js';
import { screens } from './screens.js';
import { heard } from './sounds.js';

const LEVELS = ['sleepy', 'steady', 'sharp'];
export default {
  id: 'over-the-cat', title: 'Over the Cat',
  stage: 'flat',
  seats: { most: 2, dropIn: true, fill: 2, rivals: (i, o) => LEVELS[o.foe ?? 0] },
  lasts: 700, linger: 3.4, goesOn: true, keeps: false,
  options: { foe: 0 }, tries: [{ foe: 1 }, { foe: 2 }, { tall: true }],
  optionsFor: (app) => ({ tall: app.h > app.w * 1.05 }),
  actions: {
    move: { kind: 'stick', keys: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], down: ['KeyS', 'ArrowDown'], up: [] }, keys2: { left: ['ArrowLeft'], right: ['ArrowRight'], down: ['ArrowDown'], up: [] }, pad: 'left', dpad: true, touch: 'stick', say: 'Move, and aim' },
    jump: { keys: ['KeyW', 'Space', 'ArrowUp'], keys2: ['ArrowUp'], pad: ['Pad0', 'Pad5'], touch: { size: 'big' }, say: 'Jump' },
    hit: { keys: ['KeyF', 'KeyJ', 'Mouse0'], keys2: ['Enter', 'Slash', 'ShiftRight', 'Numpad0'], pad: ['Pad2', 'Pad7', 'Pad1'], touch: { size: 'big' }, say: 'Hit' },
  },
  numbers: {
    walk: { v: 520, min: 200, max: 1000, say: 'Walk' }, push: { v: 5600, min: 1000, max: 12000, say: 'Push' }, jump: { v: 1010, min: 500, max: 1600, say: 'Jump' },
    rise: { v: 2250, min: 1000, max: 5000, say: 'Gravity, rising' }, fall: { v: 3100, min: 1000, max: 6000, say: 'Gravity, falling' }, reach: { v: 128, min: 0, max: 300, say: 'Reach of the head' },
    smash: { v: 1950, min: 600, max: 2600, say: 'Smash' }, quicker: { v: 0.062, min: 0, max: 0.1, say: 'Quicker with each touch' }, quickest: { v: 2.6, min: 1, max: 3, say: 'Quickest' },
  },
  begin, step, bots, screens, heard,
  heap: { things: THINGS, add: (w, thing, ctx) => addThing(w, thing, ctx.rng) },
  hides: [],
  dev: [{ say: 'Next round', do: (app) => { const w = app.match?.world; if (w) { w.score = [4, 0]; } } }],
  onJoin(seat, app) { if (app.screen === 'play' && app.rivals?.[seat.index]) { app.rivals[seat.index] = null; app.joined = 3; app.match.people = 2; } },
  drawsTouch: true,
  takes: (pane) => (pane.place === 'far' ? { round: { left: -400, right: -400, top: -400, bottom: -400 } } : { round: { left: -20, right: -20, top: -20 } }),
  page: { ground: '#22313a', ink: '#f6ead2', first: 'Looking for the ball', about: 'Volleyball for two on a couch, with the cat for a net.' },
  views: {
    title: { screen: 'title', match: false }, start: { seed: 2, seats: 2, bot: ['able', 'steady'], seconds: 2.4 },
    first: { seed: 2, seats: 2, bot: ['able', 'steady'], seconds: 14 },
    smash: { seed: 2, seats: 2, bot: ['able', 'steady'], seconds: 90, until: (w) => w.hard > 0.6 && w.points > 1 },
    cross: { seed: 1, seats: 2, bot: ['steady', 'steady'], seconds: 60, until: (w) => w.cat.cross > 8 && w.phase === 'rally', set: (w) => { w.cat.grump = 2; } },
    midnight: { seed: 8, seats: 2, bot: ['able', 'steady'], seconds: 160, until: (w) => w.round === 2 && w.points > 5 && w.rally > 5 && w.hard > 0.3, set: (w) => { w.score = [4, 1]; w.points = 4; } },
    morning: { seed: 6, seats: 2, bot: ['able', 'sharp'], seconds: 100, until: (w) => w.round === 3 && w.rally > 6 && !w.channel, set: (w, c) => { w.round = 3; w.rounds = [1, 1]; w.score = [2, 3]; for (const t of THINGS) addThing(w, t, c.rng); w.order = []; } },
    space: { seed: 7, seats: 2, bot: ['able', 'sharp'], seconds: 30, until: (w) => w.rally > 4, set: (w) => { w.channel = { k: 'space', left: 40, of: 40 }; } },
    film: { seed: 8, seats: 2, bot: ['able', 'sharp'], seconds: 30, until: (w) => w.rally > 4, set: (w) => { w.channel = { k: 'film', left: 40, of: 40 }; } },
    rest: { seed: 5, seats: 2, bot: ['steady', 'sleepy'], seconds: 100, until: (w) => w.phase === 'rest' && w.left < 2.2, set: (w) => { w.score = [4, 4]; } },
    over: { screen: 'over', seed: 9, seats: 2, bot: ['able', 'steady'], seconds: 200, later: 3.2, set: (w) => { w.round = 3; w.rounds = [1, 1]; w.score = [4, 3]; } },
    lobby: { screen: 'lobby', match: false },
    twins: { seed: 3, seats: 2, bot: ['able', 'sharp'], seconds: 30, until: (w) => w.balls.length > 1 && w.rally > 5, set: (w) => { w.reel = ['twins', 'film', 'space', 'storm']; w.points = 1; w.things.push({ k: 'remote', x: 295, i: 0, up: 1 }); w.order = []; } },
    pounce: { seed: 2, seats: 2, bot: ['able', 'sharp'], seconds: 90, until: (w) => w.cat.pounce > 0, set: (w, c) => { w.round = 2; addThing(w, 'mouse', c.rng); w.order = ['balloon']; } },
    bang: { seed: 12, seats: 2, bot: ['able', 'sharp'], seconds: 120, until: (w) => w.things.some((t) => t.k === 'balloon' && t.gone > 10.7), set: (w, c) => { addThing(w, 'balloon', c.rng); w.order = []; } },
  },
  clips: { rally: { seed: 4, seats: 2, bot: ['able', 'sharp'], from: 3, seconds: 16 }, late: { seed: 6, seats: 2, bot: ['able', 'sharp'], from: 2, seconds: 14, set: (w, c) => { w.round = 3; w.rounds = [1, 1]; for (const t of THINGS) addThing(w, t, c.rng); w.order = []; } } },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
