// Nobody Talks at Number Nine: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots, seated, HOUR } from './rules.js';
import { screens } from './screens.js';
import { onScreen } from './screens.js';

const pan = (x) => Math.max(-0.5, Math.min(0.5, (x ?? 0) / 420));

export default {
  id: 'nobody-talks', title: 'Nobody Talks at Number Nine',
  stage: 'flat',
  seats: { most: 1 },
  optionsFor: (app) => ({ pace: app.settings.pace }),
  lasts: 1500, linger: 1.4, losing: false,
  keptAs: (w) => ({ hour: HOUR(w), met: Object.keys(w.open).length }),
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', dpad: true, touch: { auto: 'a tap on a place goes there' }, say: 'Walk, climb, slide down' },
    act: { keys: ['Space', 'KeyE', 'Enter'], pad: ['Pad0'], touch: { auto: 'a tap does it' }, say: 'Knock, talk, go on' },
    bye: { keys: ['KeyQ', 'Backspace'], pad: ['Pad1'], touch: { auto: 'the last line in the list does it' }, say: 'Let them get on' },
    point: { kind: 'point', mouse: true, pad: { by: 'move' }, touch: { tap: true }, say: 'Point' },
    go: { keys: ['Mouse0'], pad: { by: 'act' }, touch: { tap: true }, say: 'Go there, say that' },
  },
  numbers: {
    run: { v: 128, min: 60, max: 260, say: 'Running' },
    up: { v: 0.72, min: 0.3, max: 2, say: 'Seconds for a flight of stairs' },
    chars: { v: 58, min: 20, max: 200, say: 'Letters said in a second' },
  },
  begin, step, bots, score: (r) => r.score,
  bests: { told: 'high', cats: 'high', names: 'high' },
  heard: {
    click: 'click', pop: 'pop', match: 'match', talk: null, line: null, ask: null, turn: 'turn', pick: 'say', word: 'word', told: null, open: 'open', off: null, come: 'come', go: null, named: null,
    knock: 'knock', locked: 'locked', foot: (e) => ({ as: 'foot', pitch: (e.stairs ? 1.15 : 0.95) + ((e.f * 7.1) % 1) * 0.1, gain: 0.5 }), slide: 'slide', to: 'turn', bye: null, purr: 'purr', got: 'got', jar: 'jar',
    crank: (e) => ({ as: 'crank', pitch: 0.9 + e.n * 0.03 }), out: 'out', chapter: 'bell', babel: 'babel', sign: 'sign', turnlamp: (e) => ({ as: 'lampturn', pitch: 0.8 + e.n * 0.5 }), sweep: 'sweep', lit: 'lit', end: 'finale',
  },
  settings: [{ id: 'pace', say: 'People talk', options: [{ value: 'calm', say: 'calmly' }, { value: 'quick', say: 'quickly' }], start: 'calm' }],
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 60, bot: 'able' } },
    start: { seconds: 0.6, bot: 'idle' }, dark: { seconds: 600, bot: 'able', until: (w) => w.phase === 'dark' && w.clock > 0.6 },
    lift: { seconds: 600, bot: 'able', until: (w) => w.talk?.who === 'emil' && w.talk.picks && w.talk.age > 0.7 },
    odile: { seconds: 600, bot: 'able', until: (w) => w.talk?.who === 'odile' && w.talk.picks?.length > 1 && w.talk.age > 0.7 },
    walk: { seconds: 600, bot: 'able', until: (w) => Object.keys(w.open).length >= 3 && !w.talk && w.me.s !== null && w.bark?.t > 0.5 },
    hub: { seconds: 600, bot: 'able', until: (w) => w.talk?.hub && w.words.length > 9 && w.talk.age > 0.7 },
    rook: { seconds: 600, bot: 'able', until: (w) => w.flags['open.rook'] && w.talk?.picks && w.talk.age > 0.7 },
    crank: { seconds: 600, bot: 'able', until: (w) => w.phase === 'crank' && w.lift.turns > 5 },
    file: { seconds: 600, bot: 'able', until: (w) => w.talk?.who === 'emil' && w.words.includes('file') && w.talk.picks && w.talk.age > 0.7 },
    table: { seconds: 600, bot: 'able', until: (w) => w.babel > 0 && w.babel < 1.6 },
    sign: { seconds: 600, bot: 'able', until: (w) => w.phase === 'sign' && w.names.length > 4 },
    teo: { seconds: 600, bot: 'able', until: (w) => w.talk?.who === 'teo' && w.words.includes('ears') && w.talk.n > 30 },
    gather: { seconds: 600, bot: 'able', until: (w) => w.chapter === 3 && !w.talk && Object.values(w.folk).some((p) => p.go && p.s !== null) },
    morning: { seconds: 900, bot: 'able', until: (w) => w.phase === 'end' && w.clock > 3 },
    beam: { seconds: 600, bot: 'able', until: (w) => w.phase === 'lit' || (w.flags.lit && w.clock > 1.6) },
    mara: { seconds: 600, bot: 'able', until: (w) => w.phase === 'door' && w.talk?.by === 'mara' && w.talk.n > 20 },
    over: { screen: 'over', seconds: 900, bot: 'able' },
  },
  clips: { stairs: { bot: 'able', from: 60, seconds: 9 }, lamp: { bot: 'able', from: 300, seconds: 9 } },
  page: { ground: '#0f1530', ink: '#ffd9a0', first: 'Climbing the stairs', about: 'The lights are out in your new house. Go from door to door with a candle: what one neighbour tells you, you can tell another.' },
  drawsTouch: true, screens, onScreen,
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
export { pan, seated };
