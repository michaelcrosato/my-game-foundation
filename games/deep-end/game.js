// Off the Deep End: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots, HEAP, addToNew, depthAt } from './rules.js';
import { screens } from './screens.js';

const pan = (e) => Math.max(-0.7, Math.min(0.7, (e.x ?? 0) / 15)), at = (as, more = {}) => (e) => ({ as, pan: pan(e), pitch: 0.92 + (((e.id ?? 0) * 7.3 + (e.x ?? 0) * 3.1) % 1 + 1) % 1 * 0.16, ...more });
const put = (list, more) => (w, { rng }) => { for (const k of list) addToNew(w, k, { rng }); Object.assign(w, more); };

export default {
  id: 'deep-end', title: 'Off the Deep End',
  stage: 'three', seats: { most: 1 }, lasts: 620, linger: 0.4,
  options: { from: 0 }, tries: [{ from: 3 }, { from: 6 }, { from: 9 }],
  optionsFor: (app) => ({ tall: app.h > app.w }),
  page: { ground: '#8fdbe0', ink: '#0d3b66', first: 'Filling the pool', about: 'A twin-stick shooter in a hotel swimming pool. Every round you choose what else goes in, and nothing ever comes out.' },
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Float' },
    aim: { kind: 'aim', mouse: true, pad: 'right', touch: 'stick', say: 'Aim and shoot' },
    fire: { keys: ['Mouse0', 'KeyJ'], pad: ['Pad7'], touch: { auto: 'shoots by itself at what is near' }, say: 'Shoot' },
    dive: { keys: ['Space', 'Mouse2', 'ShiftLeft'], pad: ['Pad0', 'Pad5', 'Pad6'], touch: { size: 'mid' }, say: 'Duck under' },
  },
  numbers: {
    speed: { v: 7.4, min: 3, max: 14, say: 'Floating' },
    dive: { v: 13.5, min: 6, max: 24, say: 'Ducking under' },
    rate: { v: 6.2, min: 2, max: 14, say: 'Shots a second' },
  },
  begin, step, bots, score: (r) => r.score,
  keptAs: (w) => ({ depth: depthAt(w.round), things: w.order.length }),
  bests: { score: 'high', depth: 'high', combo: 'high', by: [] },
  heap: { things: HEAP, add: addToNew },
  drawsTouch: true, screens, behind: 'title',
  takes: (pane, app) => (app.screen === 'title' ? (pane.place === 'phone-up' ? { menu: { bottom: 190 } } : { menu: { bottom: pane.size('body') * 3.4 } }) : { score: { top: pane.place === 'far' ? pane.size('big') * 1.75 : pane.place === 'phone-up' ? 78 : 40 }, thumbs: pane.place === 'phone-side' ? false : undefined }),
  heard: {
    arrive: null, plop: at('plop'), hit: at('squeak'), pop: (e) => ({ as: e.boss ? 'bigpop' : 'pop', pan: pan(e), pitch: Math.min(2.2, 0.8 + e.combo * 0.045) * (e.r > 0.9 ? 0.8 : 1), gain: 0.8 }), skin: null, bang: at('bang'), zap: at('zap'), quack: at('quack'), clunk: at('clunk'), tink: at('tink'), burst: at('burst'), caught: at('caught'), boing: null,
    shot: (e) => (e.who ? null : { as: 'shot', pan: pan(e), pitch: 0.95 + Math.random() * 0.1 }), dive: at('dive'), up: at('up'), bump: at('bump'), ouch: at('ouch'), sunk: at('sunk'), won: 'bigpop', spat: at('spat'), gulp: at('gulp'), uncle: at('fall'), flop: at('flop'), wave: at('wave'), arm: at('arm'), slap: at('slap'), bite: at('bite'), thud: at('thud'), star: at('star'), ready: at('ready'), lay: at('quack', { pitch: 0.5 }), spikes: at('spikes'),
    gift: at('gift'), lick: at('lick'), whistle: 'whistle', choose: null, chosen: 'chosen', round: null, boss: 'bossin', bossdown: null, beat: null, drop: null, row: null, stuck: null,
  },
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 60, bot: 'able', seed: 3 } },
    start: { seed: 1, seconds: 2.4, bot: 'able' },
    choose: { seed: 1, bot: 'able', seconds: 60, until: (w) => w.phase === 'choose' && w.signs[0].t > 0.6 },
    first: { seed: 1, bot: 'able', seconds: 80, until: (w) => w.round === 1 && w.phase === 'play' && w.left < 9 },
    boss: { seed: 2, bot: 'able', seconds: 200, until: (w) => w.round === 2 && w.foes.some((f) => f.boss && f.in <= 0 && f.t > 5) },
    gold: { seed: 5, options: { from: 4 }, bot: 'able', seconds: 9 }, night: { seed: 6, options: { from: 7 }, bot: 'able', seconds: 10 }, space: { seed: 7, options: { from: 10 }, bot: 'able', seconds: 11 },
    all: { seed: 9, options: { from: 14 }, bot: 'able', seconds: 6 },
    jelly: { seed: 11, bot: 'able', seconds: 8, set: put(['jelly', 'ducks', 'uncle']) }, plug: { seed: 12, bot: 'able', seconds: 8, set: put(['plug', 'shark', 'ice']) }, bubbles: { seed: 13, bot: 'able', seconds: 9, set: put(['bubbles', 'toaster', 'thing']) }, wave: { seed: 14, bot: 'able', seconds: 60, set: put(['wave', 'sister', 'fireworks']), until: (w) => w.wave.d && Math.abs(w.wave.p) < 2 && w.t > 5 }, disco: { seed: 15, bot: 'able', seconds: 8, set: put(['disco', 'pump']) },
    pause: { seed: 4, seconds: 12, bot: 'able', screen: 'pause' }, settings: { screen: 'settings', match: false }, controls: { screen: 'controls', match: false },
    over: { seed: 4, options: { from: 6 }, screen: 'over', bot: 'leaner', seconds: 200 }, won: { seed: 3, options: { from: 17 }, screen: 'over', bot: 'able', seconds: 200 },
  },
  clips: { title: { seed: 21, bot: 'able', seconds: 30, set: (w) => Object.assign(w.me, w.tall ? { x: 0, y: 7.4 } : { x: 9.8, y: -3.4, a: Math.PI }) }, wild: { seed: 6, options: { from: 5 }, bot: 'able', from: 5, seconds: 14 }, night: { seed: 6, options: { from: 7 }, bot: 'able', from: 4, seconds: 14 } },
  dev: [{ say: 'One more thing in the pool', do: (app) => { const w = app.match?.world; if (w) { w.left = 0; } } }],
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
