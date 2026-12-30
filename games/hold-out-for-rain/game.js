// Hold Out for Rain: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots } from './rules.js';
import { screens } from './screens.js';
import { onScreen } from './progress.js';

const field = (k, seconds, more = {}) => ({ seconds, bot: 'able', options: { field: k }, ...more });

export default {
  id: 'hold-out-for-rain', title: 'Hold Out for Rain',
  stage: 'flat', seats: { most: 1 },
  lasts: 150, linger: 1.8, goesOn: true,
  options: { field: 0 }, keeps: false,                      // a field is under a minute, and which ones are crossed is kept already
  tries: [{ field: 1 }, { field: 2 }, { field: 3 }, { field: 4 }, { field: 5 }],
  actions: {
    hold: { keys: ['Mouse0', 'Space'], pad: ['Pad0'], touch: { hold: true }, say: 'Hold, then let go' },
    pull: { kind: 'stick', keys: { by: 'nudge' }, pad: 'left', touch: { auto: 'the same thumb: drag back' }, say: 'Pull back' },
    nudge: { kind: 'stick', keys: 'WASD+Arrows', pad: { by: 'pull' }, touch: { by: 'hold' }, say: 'Pull with keys' },
  },
  numbers: {
    soft: { v: 5, min: 2, max: 10, say: 'Smallest throw' },
    hard: { v: 15.6, min: 10, max: 24, say: 'Biggest throw' },
    gravity: { v: 24, min: 10, max: 40, say: 'Gravity' },
    window: { v: 0.75, min: 0.2, max: 2, say: 'Time for a quick one' },
    whip: { v: 0.055, min: 0, max: 0.2, say: 'What each quick one adds' },
    least: { v: 0.16, min: 0.05, max: 0.4, say: 'Smallest pull that counts' },
    climb: { v: 9, min: 2, max: 20, say: 'Climbing' },
    run: { v: 3.2, min: 1, max: 9, say: 'Running on the soil' },
    near: { v: 1.25, min: 0.6, max: 3, say: 'Reach for ladybirds' },
    tea: { v: 4, min: 1, max: 20, say: 'Seconds until the driver rests' },
  },
  settings: [{ id: 'way', say: 'Thumb', options: [{ value: 'back', say: 'Pull back' }, { value: 'ahead', say: 'Point ahead' }], start: 'back' }],
  hides: ['lookSpeed', 'flipped'],
  begin, step, bots, score: (r) => r.score,
  views: {
    title: { screen: 'title', match: false },
    first: { seconds: 0.4 },
    pulling: field(0, 60, { until: (w) => w.far > 40 && w.m.mode === 'on' && w.m.py > 0.5 }),
    poppies: field(1, 60, { until: (w) => w.far > 26 && w.m.open && w.m.air > 0.7 }),
    suns: field(2, 60, { until: (w) => w.far > 48 && w.m.mode === 'fly' && w.m.vy < 3 }),
    barley: field(3, 60, { until: (w) => w.far > 50 && w.m.mode === 'fly' && w.m.vy < 6 }),
    storm: field(4, 60, { until: (w) => w.far > 74 && w.m.mode === 'fly' && w.m.vy < 3 }),
    long: field(5, 60, { until: (w) => w.far > 120 && w.m.mode === 'fly' && w.m.vy < 3 }),
    shower: field(5, 60, { until: (w) => w.shower > 0 && w.shower < 3 }),
    near: { seconds: 60, bot: 'clumsy', options: { field: 3 }, until: (w) => w.far > 14 && w.m.x - w.reaper.x < 4.5 },
    rain: field(4, 90, { until: (w) => w.over === 'home', later: 2.2 }),
    home: field(0, 90, { screen: 'over', later: 2.3 }),
    caught: { seconds: 90, bot: 'clumsy', options: { field: 4 }, screen: 'over', later: 2.3 },
    lost: { seconds: 150, bot: 'without', options: { field: 5 }, screen: 'over', later: 2.3 },
    fields: { screen: 'fields', match: false },
    pause: field(1, 9, { screen: 'pause' }),
  },
  clips: { play: { seconds: 11, bot: 'able', options: { field: 0 } }, storm: { seconds: 12, bot: 'able', options: { field: 4 } } },
  heard: { shower: 'open', home: (e, app) => (app.match?.world.rain ? null : 'home') }, screens, onScreen, drawsTouch: true,
  page: { ground: '#33475a', ink: '#f3e2b3', first: 'Letting the wheat grow', about: 'A mouse, a wheat field, a machine that eats both, and a storm on its way. One thumb.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
