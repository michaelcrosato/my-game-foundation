// Pay the Bearer: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens, RENTS } from './screens.js';

export default {
  id: 'pay-the-bearer', title: 'Pay the Bearer',
  stage: 'flat', seats: { most: 1 }, lasts: 900, linger: 1.6, drawsTouch: true,
  page: { ground: '#dfe3cf', ink: '#1d3b3a', first: 'Inking the plate', about: 'A thinking game about a clockwork pigeon and a wind that keeps a timetable. Nothing moves until you let go.' },
  actions: {
    turn: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', dpad: true, touch: { auto: 'touch the place to land' }, say: 'Point the bird' },
    more: { keys: ['KeyE', 'WheelUp'], pad: ['Pad5'], touch: { auto: 'touch the place to land' }, say: 'Wind' },
    less: { keys: ['KeyQ', 'WheelDown'], pad: ['Pad4'], touch: { auto: 'touch the place to land' }, say: 'Unwind' },
    crank: { kind: 'stick', keys: { left: ['Comma'], right: ['Period'] }, pad: 'right', touch: { auto: 'touch the place to land' }, say: 'Turn the key' },
    // The pad has its own way to choose, so its pointer is never read. `when` keeps the base from calling that a clash.
    spot: { kind: 'point', mouse: true, pad: 'left', touch: { tap: true }, when: 'pointing', say: 'Choose where to land' },
    go: { keys: ['Mouse0', 'Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Let go' },
    back: { keys: ['KeyR', 'Backspace'], pad: ['Pad1'], touch: { size: 'mid', offered: true }, say: 'Take back' },
  },
  numbers: {
    goal: { v: 40, min: 20, max: 250, step: 5, say: 'Coins to earn' },
    beat: { v: 0.3, min: 0.1, max: 0.8, say: 'Seconds a beat takes' },
    carry: { v: 0.16, min: 0.05, max: 0.5, say: 'Seconds a beat takes on the way home' },
  },
  settings: [
    { id: 'paper', say: 'Paper', options: [{ value: 'hour', say: 'By the hour' }, { value: 'dark', say: 'Always dark' }], start: 'hour' },
    { id: 'ahead', say: 'Look ahead', options: [{ value: true, say: 'On' }, { value: false, say: 'Off' }], start: true },
    { id: 'rent', say: 'The loft owes', options: RENTS, start: RENTS[0] },
  ],
  begin, step, bots, score: (r) => r.score ?? 0, keptAs: (world) => ({ act: world.act, coins: world.earned }),
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seed: 3, bot: 'able', seconds: 160 } }, start: { seed: 3, seconds: 0.2 },
    choice: { seed: 3, bot: 'able', seconds: 200, until: (w) => !w.fly && w.act === 0 && w.beat > 13 && w.letters.some((l) => l.held) && w.turns >= 4 },
    air: { seed: 5, bot: 'able', seconds: 300, until: (w) => w.act === 0 && w.beat > 9 && w.fly && w.fly.turns >= 3 && w.fly.i === 1 && w.fly.t > 0.45 },
    offer: { seed: 4, bot: 'able', seconds: 400, until: (w) => !!w.offer },
    dusk: { seed: 7, bot: 'able', seconds: 500, until: (w) => !w.fly && w.act === 1 && w.beat > 11 && w.turns >= 3 && w.letters.some((l) => l.held) },
    storm: { seed: 9, bot: 'able', seconds: 700, until: (w) => !w.fly && w.act === 2 && w.beat > 8 && w.turns >= 3 && w.letters.some((l) => l.held) },
    pause: { screen: 'pause', seed: 3, seconds: 0.2 },
    over: { screen: 'over', seed: 2, seconds: 900, bot: 'able' }, lost: { screen: 'over', seed: 2, seconds: 900, bot: 'clumsy' },
  },
  clips: { afternoon: { seed: 3, bot: 'quick', seconds: 14 }, storm: { seed: 9, bot: 'quick', seconds: 14, set: (w) => { w.act = 2; w.beat = 10; } } },
  heard: {}, screens,
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
