// Yours, Coldly: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots, grow } from './rules.js';
import { screens, takes } from './screens.js';
import { makeRng } from '../../base/rng.js';

const numbers = {
  cold: { v: 4.6, min: 0.5, max: 6, say: 'Warmth the lowest ground needs' }, climb: { v: 1.3, min: 0, max: 3, say: 'More for each terrace' }, reach: { v: 3.2, min: 1.5, max: 6, say: 'How far warmth reaches' },
  dusk: { v: 1.6, min: 0.5, max: 5, say: 'Seconds before a letter can be folded' }, last: { v: 7, min: 1, max: 7, say: 'How many wake before the oldest tree' },
};
const plain = Object.fromEntries(Object.entries(numbers).map(([k, v]) => [k, v.v]));
/** Grows the hill on to a moment, for a picture. */
const to = (until) => (w) => { grow(w, { n: plain, rng: makeRng(77), until }); };
export default {
  id: 'yours-coldly', title: 'Yours, Coldly', stage: 'three', seats: { most: 1 }, lasts: 1500, linger: 0.6, losing: false,
  optionsFor: (app) => ({ tall: app.h > app.w }), options: { tall: false }, tries: [{ tall: true }],
  actions: {
    point: { kind: 'point', mouse: true, pad: { by: 'move' }, touch: { tap: true }, say: 'Choose a spot' },
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', dpad: true, touch: { auto: 'your finger points' }, say: 'Step to a spot' },
    put: { keys: ['Mouse0', 'Space', 'Enter'], pad: ['Pad0'], touch: { hold: true }, say: 'Put it down' },
    next: { keys: ['KeyE', 'WheelDown'], pad: ['Pad5'], touch: { auto: 'tap a card' }, say: 'Next in the basket' }, prev: { keys: ['KeyQ', 'WheelUp'], pad: ['Pad4'], touch: { auto: 'tap a card' }, say: 'The one before' },
    take: { keys: ['KeyX', 'Mouse2'], pad: ['Pad2'], touch: { auto: 'rest a finger on it' }, say: 'Take back' }, other: { keys: ['KeyR'], pad: ['Pad3'], touch: { auto: 'tap Others' }, say: 'Four others' }, closer: { keys: ['KeyF'], pad: ['Pad7'], touch: { auto: 'tap Closer' }, say: 'Closer' },
  },
  numbers, begin, step, bots, score: (r) => r.found, bests: { found: 'high', by: [] }, keptAs: (w) => ({ awake: w.awake, placed: w.placed }), hides: ['flashes'], takes, screens, drawsTouch: true,
  heard: { put: null, met: null, thaw: null, wake: null, fold: null, dawn: null, granted: null, lift: null, cold: null, knock: null, nothing: null, nudge: null, pick: null, shuffle: null, drawn: null, closer: null },
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 60, bot: 'able' } }, start: { seed: 2, seconds: 1.5 }, first: { seed: 2, bot: 'able', seconds: 5 },
    early: { seed: 2, seconds: 2, set: to((w) => w.placed >= 9) }, mid: { seed: 5, seconds: 2, set: to((w) => w.awake >= 4 && !w.eve) }, late: { seed: 3, seconds: 2, set: to((w) => w.awake >= 7 && !w.eve) }, close: { seed: 5, seconds: 3, set: (w) => { to((x) => x.awake >= 4 && !x.eve)(w); w.close = true; } },
    letter: { seed: 4, seconds: 3.2, set: (w) => { to((x) => x.awake === 2 && x.eve)(w); } }, bye: { seed: 3, seconds: 5, set: (w) => { to((x) => x.eve?.last)(w); } }, free: { seed: 3, seconds: 3, set: to((w) => w.free) },
    pause: { seed: 5, seconds: 1, screen: 'pause', set: to((w) => w.awake >= 3 && !w.eve) }, book: { seed: 5, seconds: 1, screen: 'book', set: to((w) => w.awake >= 4 && !w.eve) }, settings: { screen: 'settings', match: false }, controls: { screen: 'controls', match: false }, over: { seed: 3, screen: 'over', bot: 'able', seconds: 60, set: (w) => { to((x) => x.eve?.last)(w); } },
  },
  clips: { begin: { seed: 2, bot: 'able', seconds: 14 }, village: { seed: 5, bot: 'able', seconds: 12, set: to((w) => w.awake >= 3 && !w.eve) } },
  page: { ground: '#f3e8d8', ink: '#2c3a50', first: 'Winding the wool', about: 'Build a knitted village up a snowy hill, one warm meeting at a time.' },
  dev: [{ say: 'Six more things', do: (app) => { const w = app.match?.world; if (w) { const k = w.placed + 6; grow(w, { n: plain, rng: makeRng(5), until: (x) => x.placed >= k }); app.show.begin(w); } } }],
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
