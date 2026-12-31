// The Other Sock: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens } from './screens.js';
import { LEVELS } from './levels.js';

const pan = (e) => Math.max(-0.6, Math.min(0.6, ((e.x ?? 14) - 14) / 20)), at = (as, more = {}) => (e) => ({ as, pan: pan(e), ...more });

export default {
  id: 'the-other-sock', title: 'The Other Sock',
  stage: 'flat',
  seats: { most: 1 },
  lasts: 420, linger: 0.4,
  options: { level: 0, only: 0 }, tries: LEVELS.map((_, level) => ({ level, only: 1 })),
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', dpad: true, touch: 'stick', say: 'Run' },
    jump: { keys: ['Space', 'KeyJ', 'Mouse0'], pad: ['Pad0', 'Pad1'], touch: { size: 'big' }, say: 'Jump, hold to puff up' },
  },
  numbers: {
    speed: { v: 7, min: 3, max: 12, say: 'Running' }, jump: { v: 14, min: 8, max: 22, say: 'Jump' }, fall: { v: 38, min: 15, max: 70, say: 'Falling' },
    float: { v: 2.3, min: 0.5, max: 8, say: 'Puffed up: sinks' }, lift: { v: 6.6, min: 2, max: 14, say: 'Warm air: lifts' }, spring: { v: 0.36, min: 0, max: 0.8, say: 'Lines throw' },
    awning: { v: 15.5, min: 8, max: 26, say: 'Awnings throw' }, wire: { v: 10.5, min: 4, max: 20, say: 'Wire: top speed' }, wet: { v: 5, min: 1, max: 15, say: 'Stays wet' }, cat: { v: 1.7, min: 0, max: 6, say: 'Cats walk' },
  },
  begin, step, bots, score: (r) => r.pink,
  bests: false,
  keptAs: (world) => ({ level: world.level }),
  heard: {
    jump: (e) => ({ as: e.line ? 'twang' : 'jump', pan: pan(e), pitch: e.spring ? 1.1 + e.spring * 0.04 : 1 }), land: (e) => (e.line ? { as: 'creak', pan: pan(e), pitch: 1.5 - Math.min(0.7, e.long / 18), gain: Math.min(1, e.hard / 14) } : { as: 'land', pan: pan(e), gain: Math.min(1, e.hard / 16) }),
    dye: (e) => ({ as: 'dye', pan: pan(e), step: e.row, all: e.all }), boing: (e) => ({ as: 'boing', pan: pan(e), pitch: e.high ? 1.2 : 1 }), puff: at('puff'), zip: at('zip'), off: at('jump'), soaked: at('splash'), blown: null,
    ouch: (e) => ({ as: { water: 'splash', cat: 'hiss', moth: 'bite', cactus: 'prick', fall: 'whistle' }[e.by], pan: pan(e) }), back: at('peg'), cat: at('meow'), moth: at('poof'), dove: at('coo'), knock: at('knock'), crash: at('crash'),
    stuck: 'stuck', slip: 'slip', home: 'home', pair: 'pair', hop: at('hop'), yard: null, gust: 'gust',
  },
  views: {
    title: { screen: 'title', match: false }, yards: { screen: 'yards', match: false }, kept: { screen: 'title', kept: { seconds: 60, bot: 'able' } }, start: { seconds: 0.8, bot: 'idle' },
    ...Object.fromEntries(LEVELS.map((L, level) => [L.id, { options: { level, only: 1 }, bot: 'able', seconds: 5 }])),
    out: { options: { level: 0, only: 1 }, bot: 'able', until: (w) => w.mode === 'out' && w.clock > 0.35 },
    pair: { options: { level: 9, only: 1 }, bot: 'able', until: (w) => w.mode === 'fin' && w.clock > 2.2 },
    over: { screen: 'over', options: { level: 9, only: 1 }, bot: 'able', seconds: 60 },
  },
  clips: { bounce: { options: { level: 1, only: 1 }, bot: 'able', seconds: 9 }, steam: { options: { level: 2, only: 1 }, bot: 'able', seconds: 8 } },
  takes: (pane) => ({ wash: { top: pane.size('body') * (pane.place === 'phone-up' ? 2.6 : 1.7) } }),
  drawsTouch: true,
  screens,
  page: { ground: '#f3dcc0', ink: '#2c1f3d', first: 'Pegging out the washing', about: 'A lost red sock hops over washing lines through ten short yards after its other half, and turns everybody\'s white washing pink.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
