// Down the Back of the Sofa: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { KINDS, FINDS, HOURS } from './things.js';
import { heard } from './heard.js';
import { screens, townEnded } from './screens.js';

const put = (w, kind, x, y, more = {}) => { const k = KINDS[kind], rot = more.rot ?? 0, [pw, ph] = rot ? [k.h, k.w] : [k.w, k.h]; w.pieces.push({ id: w.next++, kind, rot, x, y, w: pw, h: ph, fy: y, vy: 0, t: 0, down: false, hue: w.next % 4, who: null, lodger: false, born: 0, places: {}, ...more }); };
export default {
  id: 'sofa', title: 'Down the Back of the Sofa',
  stage: 'three',
  seats: { most: 1 },
  losing: false,
  lasts: 2400, linger: 0.4, goesOn: true,
  options: { town: null }, keptAs: (world) => (world.drops ? { town: world } : {}),
  hides: ['flashes', 'assists'],
  actions: {
    point: { kind: 'point', keys: 'WASD+Arrows', mouse: true, pad: 'left', speed: 1.15, touch: { tap: true }, say: 'Fly' },
    drop: { keys: ['Mouse0', 'Space'], pad: ['Pad0'], touch: { tap: true }, say: 'Let go' },
    turn: { keys: ['KeyR', 'Mouse2'], pad: ['Pad2'], touch: { size: 'mid', offered: true }, say: 'Turn it' },
    lift: { keys: ['KeyF', 'Mouse1'], pad: ['Pad3'], touch: { size: 'mid', offered: true }, say: 'Lift it again' },
    next: { keys: ['KeyE', 'WheelDown'], pad: ['Pad5'], touch: { by: 'drop' }, say: 'Next thing' },
    before: { keys: ['KeyQ', 'WheelUp'], pad: ['Pad4'], touch: { by: 'drop' }, say: 'Thing before' },
  },
  numbers: {
    fall: { v: 95, min: 20, max: 200, say: 'How hard things fall' },
    refill: { v: 0.45, min: 0.1, max: 2, say: 'Seconds till the next thing' },
    lodger: { v: 0.7, min: 0.2, max: 3, say: 'Seconds till the light goes on' },
  },
  begin, step, bots, finds: FINDS, hours: HOURS,
  heap: { things: Object.keys(KINDS), add: (w, thing) => put(w, thing, (w.pieces.length * 9) % 34, 0) },
  score: (r) => r.score,
  views: {
    title: { screen: 'title', match: false },
    kept: { screen: 'title', kept: { seconds: 150, bot: 'able', seed: 3 } },
    start: { seconds: 1.5 },
    first: { seconds: 60, bot: 'able', seed: 3, until: (w) => w.housed.length === 2, later: 1.4 },
    chapter: { seconds: 400, bot: 'able', seed: 3, until: (w) => w.gift, later: 3.4 },
    later: { seconds: 900, bot: 'able', seed: 5, until: (w) => w.gift && w.hour === 3, later: 3.4 },
    tea: { seconds: 400, bot: 'able', seed: 3, until: (w) => w.housed.length === 8, later: 2 },
    telly: { seconds: 700, bot: 'able', seed: 5, until: (w) => w.housed.length === 13, later: 2 },
    fire: { seconds: 900, bot: 'able', seed: 7, until: (w) => w.housed.length === 18, later: 2 },
    night: { seconds: 1200, bot: 'able', seed: 9, until: (w) => w.housed.length === 26 && !w.gift, later: 1.5 },
    finale: { seconds: 2300, bot: 'able', seed: 3, until: (w) => w.finale > 0, later: 12 },
    over: { screen: 'over', seconds: 2300, bot: 'able', seed: 3, until: (w) => w.finale > 0, later: 15.5 },
    book: { screen: 'book', seconds: 400, bot: 'able', seed: 3, until: (w) => w.housed.length === 8 },
  },
  clips: { build: { seconds: 24, bot: 'able', seed: 4 } },
  heard, screens, drawsTouch: true,
  page: { ground: '#1b2a30', ink: '#f0e2c4', first: 'Looking behind the sofa', about: 'Build a town out of everything that ever fell down the back of the sofa, and light it window by window.' },
  onScreen(screen, app) { if (screen === 'over' && app.real) townEnded(app, app.match.world); app.show?.onScreen?.(screen); },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
