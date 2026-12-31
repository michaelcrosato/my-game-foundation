// The Long Soak: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, EVENINGS } from './rules.js';
import { bots } from './bots.js';
import { screens, trayTall, topTall } from './screens.js';

export default {
  id: 'long-soak', title: 'The Long Soak',
  stage: 'three', seats: { most: 1 }, lasts: 2400, linger: 0.6, losing: false, goesOn: true, drawsTouch: true,
  page: { ground: '#1b2440', ink: '#ffd9a0', first: 'Heating the water', about: 'Dig pools down a snowy hill, let the hot water run, and find everyone who is cold a bath of their own colour.' },
  actions: {
    point: { kind: 'point', mouse: true, pad: { by: 'step' }, touch: { tap: true }, say: 'Choose a place' },
    step: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', dpad: true, touch: { by: 'point' }, say: 'Choose a place, step by step' },
    grip: { keys: ['Mouse0', 'Space', 'Enter'], pad: ['Pad0'], touch: { hold: true }, say: 'Build. Hold and draw for pools' },
    next: { keys: ['KeyE', 'WheelDown'], pad: ['Pad5'], touch: { by: 'grip' }, say: 'Next piece' },
    prev: { keys: ['KeyQ', 'WheelUp'], pad: ['Pad4'], touch: { by: 'grip' }, say: 'Piece before' },
    take: { keys: ['Mouse2', 'KeyX'], pad: ['Pad2'], touch: { by: 'grip' }, say: 'Take away' },
    undo: { keys: ['KeyZ'], pad: ['Pad1'], touch: { by: 'grip' }, say: 'Undo' },
  },
  numbers: { hop: { v: 0.27, min: 0.1, max: 1, say: 'Seconds a hop' }, bear: { v: 17, min: 5, max: 40, say: 'Seconds the ending lasts' } },
  begin, step, bots, score: (r) => r.score,
  keptAs: (w) => ({ night: w.night, guests: w.done, free: w.free }),
  options: { stay: null }, bests: { by: [], score: 'high' },
  takes: (pane, app) => { const up = pane.place === 'phone-up'; if (!app.match || app.screen === 'title') return up ? { sign: { top: pane.h * 0.16 }, menu: { bottom: 250 } } : { sign: { left: pane.w * 0.255 } }; if (app.screen === 'over' || app.match.world.wake > 0.5 && !app.match.world.free) return app.screen === 'over' ? up ? { top: { top: 165 }, menu: { bottom: 200 } } : { sign: { left: pane.w * 0.31 } } : { menu: { bottom: pane.size('body') * 3.4 } }; return { top: { top: topTall(pane) }, tray: { bottom: trayTall(pane, app) } }; },
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 60, bot: 'able', seed: 3 } },
    start: { seed: 3, seconds: 3 },
    first: { seed: 3, bot: 'able', seconds: 40 },
    fox: { seed: 3, bot: 'able', seconds: 400, until: (w) => w.night === 1 && w.met.fox >= 2 },
    rest: { seed: 3, bot: 'able', seconds: 600, until: (w) => w.night === 1 && w.rest > 1.6 },
    huts: { seed: 3, bot: 'able', seconds: 900, until: (w) => w.night === 3 && w.got >= 3 && !w.rest },
    busy: { seed: 3, bot: 'able', seconds: 1400, until: (w) => w.night === 6 && w.got >= 4 && !w.rest },
    lights: { seed: 3, bot: 'able', seconds: 1800, until: (w) => w.night === 7 && w.got >= 4 && !w.rest },
    bear: { seed: 3, bot: 'able', seconds: 2300, until: (w) => w.wake > 12 },
    pause: { seed: 3, bot: 'able', seconds: 40, screen: 'pause' }, settings: { screen: 'settings', match: false }, controls: { screen: 'controls', match: false },
    over: { seed: 3, bot: 'able', seconds: 2390, screen: 'over' },
  },
  clips: { play: { seed: 3, bot: 'able', from: 14, seconds: 14 } },
  heard: { hop: null, lost: null, build: null, settle: null, rest: null, spring: null, poke: null, choose: null, undo: null, take: 'take', gift: 'gift', wake: null, plunge: null, colour: null, step: 'tick', fill: 'fill', dye: 'dye', come: 'come', found: null, again: null, bump: 'quack', evening: null, thaw: null },
  screens,
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
export { EVENINGS };
