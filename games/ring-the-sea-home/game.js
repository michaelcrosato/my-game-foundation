// Ring the Sea Home: what it is made of.
import { begin, step, bots } from './rules.js';
import { screens, record } from './screens.js';

export default {
  id: 'ring-the-sea-home', title: 'Ring the Sea Home',
  stage: 'three',
  seats: { most: 1 },
  lasts: 250, linger: 4.6, goesOn: true,
  options: { place: 0 }, keeps: false,                      // a flight is a minute or so, run in one breath
  optionsFor: (app) => ({ flip: app.settings.upside === true }),
  hides: ['lookSpeed', 'invertY'],
  settings: [
    { id: 'upside', say: 'Pushing up', options: [{ value: false, say: 'Climbs' }, { value: true, say: 'Dives' }], start: false },
    { id: 'mouse', say: 'Mouse speed', min: 0.3, max: 2.5, step: 0.1, start: 1, show: (a, app) => app.touching !== true },
    { id: 'ghost', say: 'Your best run', options: [{ value: true, say: 'Flies along' }, { value: false, say: 'Hidden' }], start: true },
    { id: 'mirror', say: 'Mirrors', options: [{ value: 'sharp', say: 'Sharp' }, { value: 'soft', say: 'Soft, quicker' }], start: 'sharp' },
  ],
  onSetting(id, value, app) { if (id === 'mouse') app.settings.lookSpeed = value; if (id === 'upside' && app.match) app.match.world.flip = value; app.show?.setting?.(id, value); },
  actions: {
    steer: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Steer' },
    mouse: { kind: 'look', mouse: true, pad: { by: 'steer' }, touch: { by: 'steer' }, say: 'Steer with the mouse' },
    fold: { keys: ['Space', 'Mouse0'], pad: ['Pad0', 'Pad7'], touch: { size: 'big' }, say: 'Dive' },
  },
  numbers: {
    turn: { v: 1.95, min: 0.8, max: 4, say: 'Turn' }, lean: { v: 1.12, min: 0.5, max: 1.5, say: 'Lean' }, snap: { v: 135, min: 20, max: 300, say: 'How fast she leans' },
    cruise: { v: 27, min: 15, max: 45, say: 'Easy speed' }, skim: { v: 45, min: 20, max: 60, say: 'Speed along the sand' }, fall: { v: 33, min: 10, max: 60, say: 'Fall' }, peal: { v: 7.5, min: 3, max: 15, say: 'Seconds to keep a peal' },
  },
  begin, step, bots, score: (r) => r.score ?? 0,
  tries: [{ place: 1 }, { place: 2 }, { place: 3 }],
  views: {
    title: { screen: 'title', match: false }, places: { screen: 'places', match: false },
    start: { seconds: 0.8, bot: 'able' },
    swoop: { seconds: 8, bot: 'able', until: (w) => w.count === 2 },
    stacks: { seconds: 20, bot: 'able', options: { place: 1 } },
    ships: { seconds: 2.4, bot: 'able', options: { place: 2 } },
    harbour: { seconds: 16, bot: 'able', options: { place: 3 } },
    wave: { seconds: 1.2, bot: 'idle', options: { place: 3 }, set: (w) => { w.sea.z = -200; Object.assign(w.b, { x: -20, y: 16, z: -60, yaw: 0.25 }); } },
    home: { seconds: 230, bot: 'able', until: (w) => w.count === 9 },
    burst: { seconds: 1.55, bot: 'able', set: (w) => { Object.assign(w.b, { x: 1, y: 6, z: 182, tow: 1, v: 38 }); } }, burstNight: { seconds: 1.6, bot: 'able', options: { place: 3 }, set: (w) => { Object.assign(w.b, { x: 1, y: 6, z: -240, tow: 1, v: 38 }); } },
    over: { screen: 'over', seconds: 230, bot: 'able' },
  },
  clips: {
    flats: { seconds: 11, bot: 'able', seed: 4 }, stacks: { seconds: 13, bot: 'able', options: { place: 1 }, seed: 2 },
    ships: { seconds: 12, bot: 'able', options: { place: 2 }, seed: 2 }, harbour: { seconds: 13, bot: 'able', options: { place: 3 }, seed: 2 },
  },
  heard: { fold: 'fold', open: 'open', bell: 'bell', skip: 'skip', near: 'near', bump: 'bump', scrape: 'scrape', lift: 'lift', float: 'float', home: 'home', lost: 'lost', trick: 'trick', full: 'full' },
  onScreen(screen, app) { if (screen === 'over' && app.data && !app.demo) record(app); },
  screens, drawsTouch: true,
  page: { ground: '#8fc7e6', ink: '#14305c', first: 'Letting the sea out', about: 'Fly a swallow round an empty harbour and ring its bells, and the sea comes home.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
