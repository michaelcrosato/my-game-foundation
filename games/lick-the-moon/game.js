// Lick the Moon: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens } from './screens.js';

import { LEVELS } from './levels.js';
const SHOW = [44, 69, 66, 38, 50, 48, 58, 62, 60, 50];

export default {
  id: 'lick-the-moon', title: 'Lick the Moon', stage: 'flat',
  seats: { most: 1 }, lasts: 150, linger: 0.75, goesOn: true,
  options: { level: 0 }, keeps: false,                      // a level is half a minute, and which ones are done is kept already
  tries: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((level) => ({ level })),
  actions: {
    move: { kind: 'stick', keys: 'Sides', pad: 'left', dpad: true, touch: 'stick', say: 'Run' },
    jump: { keys: ['Space', 'KeyW', 'ArrowUp', 'Mouse0'], pad: ['Pad0', 'Pad1', 'Pad7'], touch: { size: 'big' }, say: 'Jump, lick' },
  },
  numbers: {
    run: { v: 8.2, min: 4, max: 14, say: 'Run' }, go: { v: 78, min: 20, max: 160, say: 'Gets going' }, stop: { v: 66, min: 10, max: 160, say: 'Stops' },
    jump: { v: 14.2, min: 8, max: 22, say: 'Jump' }, fall: { v: 36, min: 15, max: 60, say: 'Gravity' }, drop: { v: 21, min: 10, max: 40, say: 'Fastest fall' }, cling: { v: 2.2, min: 0, max: 10, say: 'Slides down walls at' },
    late: { v: 0.1, min: 0, max: 0.3, step: 0.01, say: 'Late jump' }, early: { v: 0.12, min: 0, max: 0.3, step: 0.01, say: 'Early jump' },
    reach: { v: 6.9, min: 3, max: 12, say: 'Tongue reach' }, rope: { v: 4.3, min: 2, max: 7, say: 'Tongue pulls in to' }, reel: { v: 9, min: 0, max: 20, say: 'Pulls in at' }, pump: { v: 17, min: 0, max: 40, say: 'Swing push' }, pop: { v: 3.4, min: 0, max: 10, say: 'Hop on letting go' }, zip: { v: 21, min: 10, max: 40, say: 'Shoot speed' },
    eat: { v: 1.45, min: 0.5, max: 3, say: 'Eats flies within' },
  },
  begin, step, bots, score: (r) => r.score ?? 0,
  hides: [], drawsTouch: true, screens,
  page: { ground: '#0d1c5a', ink: '#fffaf0', first: 'Finding a frog', about: 'A small frog wants to lick the moon. Ten short levels of jumping, licking and swinging.' },
  views: {
    title: { screen: 'title', match: false },
    ...Object.fromEntries(LEVELS.map((l, i) => [l.id, { options: { level: i }, seed: 2, bot: 'able', seconds: 60, until: (w) => w.b.rope >= 0 && w.b.x > SHOW[i] }])),
    levels: { screen: 'levels', match: false },
    over: { screen: 'over', options: { level: 0 }, seed: 2, bot: 'able', seconds: 60 },
    over10: { screen: 'over', options: { level: 9 }, seed: 2, bot: 'able', seconds: 60 },
  },
  clips: { swing: { options: { level: 3 }, seed: 3, seconds: 9, bot: 'able' }, bamboo: { options: { level: 4 }, seed: 3, seconds: 10, bot: 'able' }, stars: { options: { level: 8 }, seed: 3, seconds: 8, bot: 'able' } },
  heard: { bolt: null },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
