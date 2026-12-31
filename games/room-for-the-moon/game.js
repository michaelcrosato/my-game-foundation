// Room for the Moon: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots } from './rules.js';
import { screens } from './screens.js';
import { heard } from './sounds.js';
import { FORT } from './fort.js';

// Later evenings to look at, without playing up to them: the fort of the title, in the evening or in the dark, and with the moon in it.
const late = (w, more = {}) => { if (w.tall) return; Object.assign(w, JSON.parse(JSON.stringify(FORT)), { held: null, queue: [], gifts: [], hover: null, stir: 0, moves: 90, thrown: 9, snugs: 9 }, more); };
const moonIn = (w, more) => { if (w.tall) return; late(w, { night: 13, ...more }); const gone = ['mattress', 'bear', 'mouse', 'giraffe', 'biscuits']; w.things = w.things.filter((t) => !(gone.includes(t.kind) && t.x > 6) && !(t.kind === 'lamp' && t.x < 12)); w.things.push({ id: 900, kind: 'moon', x: 8.6, y: 0, vy: 0, air: 0, born: 0, got: { roof: true }, roofed: true, full: true, gave: true, melt: 0 }); w.count = { all: 16, snug: 14, roofed: 16 }; };

export default {
  id: 'room-for-the-moon', title: 'Room for the Moon',
  stage: 'flat', seats: { most: 1 }, losing: false,
  lasts: 1500, linger: 0.4, goesOn: true,
  options: { tall: false, fort: null }, optionsFor: (app) => ({ tall: app.h > app.w }), tries: [{ tall: true }],
  actions: {
    point: { kind: 'point', keys: 'WASD+Arrows', mouse: true, pad: 'left', touch: { tap: true }, say: 'Move your hand' },
    grip: { keys: ['Mouse0', 'Space'], pad: ['Pad0'], touch: { hold: true }, say: 'Take, and let go' },
  },
  numbers: {},
  begin, step, bots, score: (r) => r.score,
  keptAs: (world) => ({ night: world.night, free: !!world.free }),
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 60, bot: 'able' } },
    start: { seconds: 0.6 }, first: { seconds: 6, bot: 'able' }, three: { seconds: 600, bot: 'able', until: (w) => w.night === 3 && w.count?.all > 3 },
    busy: { seconds: 1.5, bot: 'idle', set: (w) => late(w, { phase: 'evening', t: 20, night: 9 }) }, night: { seconds: 3, bot: 'idle', set: (w) => late(w, { t: 1 }) },
    cousins: { seconds: 1.2, bot: 'idle', set: (w) => { if (w.tall) return; late(w, { phase: 'evening', t: 20, night: 11 }); w.cloths = []; w.things = [['aunt1', 2], ['aunt2', 3.2], ['aunt3', 4.4], ['mouse', 5.6], ['dachs', 8], ['dachs2', 12], ['trunk', 15.5], ['piano', 8.5, -2.5], ['bunk', 3, -2.6]].map(([kind, x, y = 0], i) => ({ id: 800 + i, kind, x, y, vy: 0, air: 0, born: 0, got: {}, melt: 0 })); } },
    moon: { seconds: 3, bot: 'idle', set: (w) => moonIn(w, { t: 3 }) }, over: { screen: 'over', seconds: 20, bot: 'idle', set: (w) => moonIn(w, { t: 4 }) },
  },
  clips: { fort: { seconds: 24, bot: 'able' } },
  hides: ['shake', 'flashes'], drawsTouch: true, heard, screens,
  takes: (pane) => (pane.place === 'phone-up' ? { words: { top: pane.size('body') * 7.5 } } : null),
  page: { ground: '#2f2a55', ink: '#fdf1d8', first: 'Climbing up to the attic', about: 'A snowy night, an attic and a pile of blankets. Build a blanket fort snug enough for everyone who knocks, and big enough for the moon.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
