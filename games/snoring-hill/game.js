// Snoring Hill: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens } from './screens.js';

// The base keeps a winter that is still going on. When it has ended the base lets go of it, but the village is the player's: it is kept
// here, with the stamp of the rules that made it, and dropped when they have changed.
const KEEP = 2, live = (app) => app.kept?.village;
const ended = (app) => { if (app.ended === undefined) { const k = app.store.load('village', KEEP); app.ended = k?.stamp === app.keeper.stamp ? k.w : null; } return app.ended; };
/** The village on the title: the one that is being built, or else the one that was finished. */
export const saved = (app) => live(app) ?? ended(app);
export const goBack = (app) => (live(app) ? app.goOn({ paused: false }) : app.play({ options: { from: ended(app) } }));     // nothing here waits for a quick hand, so it needn't open paused
export const letGo = (app) => { app.ended = null; app.store.erase('village'); };

export default {
  id: 'snoring-hill', title: 'Snoring Hill', stage: 'three',
  seats: { most: 1 },
  lasts: 1500, linger: 0.5,
  options: { coat: 0, from: null }, keptAs: (world) => (world.things.length ? { village: world } : {}),
  optionsFor: (app) => ({ tall: app.w / app.h < 1 }),
  hides: ['flashes'],
  actions: {
    point: { kind: 'point', mouse: true, keys: 'Arrows', pad: 'left', touch: { tap: true }, speed: 0.62, say: 'Choose a spot' },
    build: { keys: ['Mouse0', 'Space'], pad: ['Pad0'], touch: { tap: true }, say: 'Build: hold to go on' },
    take: { keys: ['Mouse2', 'KeyX'], pad: ['Pad1'], touch: { size: 'small', offered: true }, say: 'Take a floor off' },
    next: { keys: ['KeyE'], pad: ['Pad5'], touch: { auto: 'tap a label' }, say: 'Next thing to build' },
    prev: { keys: ['KeyQ'], pad: ['Pad4'], touch: { auto: 'tap a label' }, say: 'The one before' },
    view: { kind: 'look', keys: 'WASD', pad: 'right', touch: 'drag', speed: 0.8, say: 'Turn the hill' },
    in: { keys: ['WheelUp', 'KeyR'], pad: ['Pad7'], touch: { auto: 'two fingers' }, say: 'Nearer' },
    out: { keys: ['WheelDown', 'KeyF'], pad: ['Pad6'], touch: { auto: 'two fingers' }, say: 'Further off' },
  },
  numbers: {
    floorTime: { v: 0.4, min: 0.15, max: 0.8, say: 'Seconds a floor' },
    lessTime: { v: 0.15, min: 0.05, max: 0.5, say: 'Seconds a floor, going down' },
    patience: { v: 300, min: 60, max: 900, say: 'Seconds before a guest takes anything' },
    stretch: { v: 5.5, min: 2, max: 10, say: 'How long he stretches' },
    finale: { v: 17, min: 8, max: 30, say: 'The last scene' },
  },
  begin, step, bots,
  score: (r) => r.score ?? 0,
  hash: (w) => ({ ...w, view: null }),
  views: {
    title: { screen: 'title', match: false },
    kept: { screen: 'title', kept: { seconds: 60, bot: 'able', seed: 3 } },
    start: { seconds: 4 },
    first: { seconds: 26, bot: 'able', seed: 3 },
    snowfall: { seconds: 400, bot: 'able', seed: 3, until: (w) => w.chapter === 1 && w.waiting.length && w.moved >= 8 },
    amber: { seconds: 600, bot: 'able', seed: 3, until: (w) => w.chapter === 2 && w.moved >= 13 },
    night: { seconds: 800, bot: 'able', seed: 3, until: (w) => w.chapter === 3 && w.moved >= 18 },
    thaw: { seconds: 900, bot: 'able', seed: 3, until: (w) => w.chapter === 4 && w.moved >= 23 },
    spring: { seconds: 1200, bot: 'able', seed: 3, until: (w) => w.chapter === 5 && w.level < -1 + 2.8 },
    walk: { seconds: 1500, bot: 'able', seed: 3, until: (w) => w.wake && w.clock - w.wake > 13 },
    pause: { screen: 'pause', seconds: 120, bot: 'able', seed: 3 },
    over: { screen: 'over', seconds: 1500, bot: 'able', seed: 3 },
  },
  clips: { village: { seed: 5, seconds: 14, bot: 'able' } },
  heard: { floor: 'floor', roof: 'roof', movein: 'movein', arrive: 'arrive', found: 'found', more: 'more', no: 'no', tool: 'tool', newtool: 'newtool', stretch: 'stretch', takedown: 'takedown', wake: 'wake', walk: null },
  drawsTouch: true,
  screens,
  onScreen(screen, app) { if (screen === 'over' && app.real) { app.ended = app.match.world; app.store.save('village', KEEP, { stamp: app.keeper.stamp, w: app.ended }); } },
  page: { ground: '#dfe8f0', ink: '#4a2f22', first: 'Letting it snow', about: 'Build a village on a sleeping bear and keep him warm until spring.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
