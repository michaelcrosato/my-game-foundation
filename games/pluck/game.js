// Pluck: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { LEVELS } from './levels.js';
import { screens, keepGhost } from './screens.js';

const pan = (e) => Math.max(-0.65, Math.min(0.65, ((e.x ?? 13) - 13) / 18)), at = (as, more) => (e) => ({ as, pan: pan(e), ...(more?.(e) ?? {}) });

export default {
  id: 'pluck', title: 'Pluck',
  stage: 'flat',
  seats: { most: 1 },
  lasts: 150, linger: 3.1, goesOn: true, keeps: false, losing: false,
  options: { level: 0 }, tries: LEVELS.slice(1).map((_, i) => ({ level: i + 1 })),
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', dpad: true, touch: 'stick', say: 'Run, and down to drop' },
    jump: { keys: ['Space', 'KeyK'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Jump' },
  },
  numbers: {
    run: { v: 7.4, min: 3, max: 12, say: 'Running' },
    jump: { v: 14.6, min: 8, max: 20, say: 'Jump' },
    fall: { v: 40, min: 20, max: 70, say: 'Falling' },
    spring: { v: 17, min: 12, max: 24, say: 'String: throws at least' },
    more: { v: 3.6, min: 0, max: 8, say: 'String: more after a hard landing' },
    bubble: { v: 17, min: 10, max: 24, say: 'Bubble throws' },
    kick: { v: 8, min: 4, max: 14, say: 'Wall kick: away' },
    kickUp: { v: 13.4, min: 8, max: 18, say: 'Wall kick: up' },
    reach: { v: 1, min: 0.5, max: 2, say: 'Reach of the lamp cord' },
  },
  begin, step, bots, score: (r) => r.score,
  heard: {
    pluck: at('pluck', (e) => ({ note: e.note, gain: 0.35 + e.power * 0.65 })), harp: at('pluck', (e) => ({ note: e.note, gain: 0.9, long: 1 })), string: at('spin', (e) => ({ note: e.note })), snap: at('snap', (e) => ({ note: e.note })),
    jump: at('jump', (e) => ({ pitch: e.spring ? 1.25 + e.power * 0.3 : 1 })), kick: at('kick'), land: (e) => (e.key !== null && e.key !== undefined ? { as: 'key', note: e.key, pan: pan(e) } : e.on === 'str' ? null : { as: 'land', pan: pan(e), gain: Math.min(1, 0.2 + e.v / 22) }), key: at('key', (e) => ({ note: e.n, gain: 0.6 })), hold: at('hold'),
    ouch: at('ouch'), back: null, light: 'light', ready: 'ready', notyet: 'dry', fly: at('fly', (e) => ({ n: e.n })), wake: at('wake'), raise: at('raise'), swipe: at('swipe'), meow: at('meow'), pop: at('pop', (e) => ({ pitch: 1.3 - e.r * 0.5, gain: e.by ? 0.3 : 1 })), blow: null,
    drip: null, splash: at('splash', () => ({ gain: 0.5 })), hiss: at('hiss'), wet: at('splash'), snip: at('snip', (e) => ({ gain: e.hit ? 1 : 0.35 })), gust: at('gust'), tick: null,
  },
  views: {
    title: { screen: 'title', match: false }, rooms: { screen: 'rooms', match: false },
    start: { seconds: 1.2, bot: 'idle' },
    ...Object.fromEntries(LEVELS.map((L, i) => [L.id, { seconds: 7, bot: 'able', seed: 2, options: { level: i } }])),
    lit: { bot: 'able', seconds: 60, seed: 2, options: { level: 2 }, later: 1.6, until: (w) => w.done > 0 },
    over: { screen: 'over', seconds: 100, bot: 'able', seed: 2, options: { level: 0 } },
    home: { screen: 'over', seconds: 140, bot: 'able', seed: 2, options: { level: 9 }, after: (app) => { app.rooms = Object.fromEntries(LEVELS.map((L, i) => [L.id, { lit: true, few: i % 2 === 0, quick: i % 3 === 0, best: 12 }])); app.data.ends = true; app.data.counted = true; for (let i = 0; i < 90; i++) app.paint(0.1); } },
    half: { screen: 'title', match: false, after: (app) => { app.rooms = Object.fromEntries(LEVELS.slice(0, 6).map((L, i) => [L.id, { lit: true, few: i % 2 === 0, quick: i % 3 === 0, best: 12 }])); for (let i = 0; i < 60; i++) app.paint(0.1); } },
    litroof: { bot: 'able', seconds: 60, seed: 2, options: { level: 9 }, later: 1.7, until: (w) => w.done > 0 },
    last: { screen: 'over', seconds: 140, bot: 'able', seed: 2, options: { level: 9 } },
  },
  clips: { cellar: { seconds: 8, bot: 'able', seed: 2 }, parlour: { seconds: 8, bot: 'able', seed: 2, options: { level: 2 } }, playroom: { seconds: 8, bot: 'able', seed: 2, options: { level: 6 } } },
  takes: (pane) => ({ top: { top: pane.size('body') * (pane.place === 'phone-side' ? 0.2 : 1.7) } }),
  drawsTouch: true,
  screens,
  page: { ground: '#101b30', ink: '#f7e9cf', first: 'Spinning the first string', about: 'You are Pluck, a small spider in a dark house. Every jump leaves a string to stand on and bounce off. Catch fireflies on them, light ten lamps, and bring the boat home.' },
  show: async (app, stage, tell) => { keepGhost(app); return (await import('./show.js')).make(app, stage, tell); },
};
