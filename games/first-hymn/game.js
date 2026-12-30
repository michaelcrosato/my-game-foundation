// First Hymn at Six: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens } from './screens.js';

export default {
  id: 'first-hymn', title: 'First Hymn at Six',
  stage: 'three', seats: { most: 1 }, lasts: 481, linger: 2.2,
  page: { ground: '#1c1a17', ink: '#c79a62', first: 'Lifting the crate lids', about: 'Tune a church organ from the inside before the first hymn.' },
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Walk' },
    look: { kind: 'look', mouse: true, pad: 'right', touch: 'drag', say: 'Look' },
    sharp: { keys: ['Mouse0', 'KeyR'], pad: ['Pad7'], touch: { size: 'big', offered: true, at: 1 }, say: 'Sharper' },
    flat: { keys: ['Mouse2', 'KeyF'], pad: ['Pad6'], touch: { size: 'big', offered: true, at: 1.2 }, say: 'Flatter' },
    use: { keys: ['KeyE'], pad: ['Pad3'], touch: { size: 'mid', offered: true }, say: 'Do what the place offers' },
  },
  numbers: {
    day: { v: 480, min: 240, max: 900, say: 'Seconds from four to six' },
    speed: { v: 2.5, min: 1, max: 5, say: 'Walking speed' },
    tap: { v: 2, min: 0.5, max: 5, say: 'Cents a tap' },
    warm: { v: 0.6, min: 0, max: 3, say: 'Warmth a tap' },
    breath: { v: 0.07, min: 0, max: 0.5, say: 'Warmth of your breath' },
    sun: { v: 11, min: 0, max: 30, say: 'Warmth of the sun' },
    hint: { v: 50, min: 10, max: 300, say: 'Seconds before a hint' },
    box: { v: 7, min: 0, max: 20, say: 'Warmth of the closed box' },
  },
  begin, step, bots, score: (r) => r.score ?? 0, keptAs: (world) => ({ true: world.pipes.filter((q) => q.proved).length }),
  drawsTouch: true,
  screens,
  heard: { found: 'tag', true: 'pencil', freed: 'free', speak: null, line: null, air: null, stuck: null },     // a pipe that speaks is a held tone: voice.js follows the world
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seed: 4, bot: 'able', seconds: 290 } },
    start: { seed: 4, seconds: 2.6 },                                                   // the first thing you see, and the first thing said
    tuning: { seed: 4, bot: 'able', seconds: 60, until: (w) => w.pipes.some((q) => q.found && q.taps > 4) },
    swell: { seed: 4, bot: 'able', seconds: 200, until: (w) => w.me.x > 2.2 && w.me.z < -1.5 && w.focus >= 0 && w.pipes[w.focus].taps > 2 },
    loft: { seed: 4, seconds: 0.5, set: (w) => { Object.assign(w.me, { x: -4.3, z: -2.1, y: 2, yaw: 2.55, pitch: -0.16 }); } },
    stuck: { seed: 5, bot: 'able', seconds: 300, until: (w) => w.stuck && w.offer === 'free' },
    late: { seed: 4, bot: 'clumsy', seconds: 425 },
    pause: { seed: 4, seconds: 30, bot: 'able', screen: 'pause' },
    settings: { screen: 'settings', match: false }, controls: { screen: 'controls', match: false },
    over: { seed: 4, screen: 'over', bot: 'clumsy', seconds: 481 },
  },
  clips: { work: { seed: 4, bot: 'able', seconds: 14 } },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
