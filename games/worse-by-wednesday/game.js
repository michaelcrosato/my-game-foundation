// Worse by Wednesday: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots } from './rules.js';
import { KINDS } from './words.js';
import { screens } from './screens.js';
import { heard } from './sounds.js';

const week = (day, heap, more = {}) => ({ from: { day, heap, viewers: 9000 * (heap.length + 1) ** 2, ...more } });
export default {
  id: 'worse-by-wednesday', title: 'Worse by Wednesday', stage: 'three',
  seats: { most: 1 }, lasts: 900, linger: 0.4, goesOn: true,
  optionsFor: (app) => ({ tall: app.h > app.w * 1.05, again: (app.store.load('weeks', 1) ?? 0) > 0 && !app.demo }),
  keptAs: (w) => ({ day: w.day }),
  heap: { things: KINDS, add: (w, k) => { w.heap.push(k); w.deck = w.deck.filter((q) => q !== k); w.fresh.push(k); } },
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Run' },
    aim: { kind: 'aim', mouse: true, pad: 'right', touch: 'stick', say: 'Aim' },
    fire: { keys: ['Mouse0', 'KeyJ'], pad: ['Pad7'], touch: { auto: 'fires at what is near', size: 'mid' }, say: 'Fire' },
    dash: { keys: ['Space', 'ShiftLeft', 'Mouse2'], pad: ['Pad0', 'Pad5', 'Pad6'], touch: { size: 'mid' }, say: 'Dash' },
  },
  numbers: {
    speed: { v: 7.4, min: 3, max: 14, say: 'Running' }, fire: { v: 8.5, min: 2, max: 20, say: 'Shots a second' },
    dash: { v: 23, min: 8, max: 40, say: 'Dash speed' }, rest: { v: 0.85, min: 0, max: 3, say: 'Rest after a dash' },
  },
  begin, step, bots, score: (r) => r.score, heard, screens, drawsTouch: true,
  takes: (pane, app) => screens.takes(pane, app),
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 45, bot: 'able', seed: 4 } },
    start: { seconds: 5, bot: 'able' }, evening: { seed: 3, bot: 'idle', seconds: 60, set: (w) => { w.me.hp = 99; }, until: (w) => w.phase === 'eve' && w.clock < 12.4 },
    wednesday: { seed: 5, bot: 'able', seconds: 12, options: week(2, ['frogs', 'cows', 'thunder']), set: (w) => { w.me.hp = 50; } },
    friday: { seed: 2, bot: 'able', seconds: 13, options: week(4, ['snow', 'traffic', 'twister', 'cows', 'rainbow']), set: (w) => { w.me.hp = 50; } },
    saturday: { seed: 6, bot: 'able', seconds: 16, options: week(5, ['sharks', 'rival', 'saucers', 'sport', 'wind', 'frogs']), set: (w) => { w.me.hp = 50; } },
    sunday: { seed: 4, bot: 'able', seconds: 14, options: week(6, ['frogs', 'cows', 'thunder', 'snow', 'rainbow', 'traffic']), set: (w) => { w.me.hp = 50; } },
    dawn: { seed: 5, bot: 'able', seconds: 60, options: week(1, ['frogs']), set: (w) => { w.me.hp = 50; }, until: (w) => w.day === 2 && w.clock < 1.6 }, after: { seed: 4, bot: 'able', seconds: 200, options: week(6, ['frogs', 'cows', 'thunder', 'snow', 'wind', 'traffic']), set: (w) => { w.me.hp = 99; }, until: (w) => w.phase === 'after' && w.clock < 13.1 }, busy: { seed: 3, bot: 'able', seconds: 100 },
    over: { screen: 'over', seconds: 200, bot: 'idle', options: week(3, ['frogs', 'cows', 'snow', 'wind']) }, won: { screen: 'over', seconds: 200, bot: 'able', options: week(6, ['frogs', 'cows', 'thunder', 'snow', 'wind', 'traffic']), set: (w) => { w.me.hp = 99; } },
  },
  clips: { wednesday: { seed: 5, bot: 'able', seconds: 12, options: week(2, ['frogs', 'cows', 'thunder']) }, friday: { seed: 8, bot: 'able', seconds: 12, options: week(4, ['traffic', 'twister', 'cows', 'rainbow', 'wind']) } },
  page: { ground: '#241420', ink: '#f4e6c6', first: 'Warming up the lamps', about: 'A twin-stick shooter on a television weather map. Each day’s weather is sillier, stays all week, and comes out of your umbrella.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
