// Nobody Told the Fish: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots, THINGS } from './rules.js';
import { screens } from './screens.js';

export default {
  id: 'nobody-told-the-fish', title: 'Nobody Told the Fish',
  stage: 'three', seats: { most: 1 },
  lasts: 400, linger: 1.5, goesOn: true, losing: false,
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Walk' },
    look: { kind: 'look', mouse: true, pad: 'right', touch: 'drag', say: 'Look' },
    swim: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Hold your breath' },
    tell: { keys: ['Mouse0', 'KeyE'], pad: ['Pad7', 'Pad2'], touch: { size: 'big' }, say: 'Tell' },
    run: { keys: ['ShiftLeft'], pad: ['Pad10'], touch: { auto: 'at the rim' }, say: 'Run' },
  },
  numbers: {},
  begin, step, bots, score: (r) => r.found,
  bests: { found: 'high', sorts: 'high', time: ['low', (r) => r.won && r.seconds] },
  keptAs: (w) => ({ found: w.found, goal: w.goal }),
  heard: { step: null, plop: null, oh: null, forget: null, jump: null, land: null, gasp: null, burp: null, leap: null, voice: null, all: null, bang: null, boing: null, boatoh: null, boatland: null, shipoh: null, shipland: null, whaleoh: null, whaleland: null, whaleup: null, plugin: null, plugmiss: null, flood: null, breach: null, found: 'found', bubbles: 'bubbles', nobody: null, kick: null, tell: null, dive: 'dive', breathe: 'breathe' },
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 20, bot: 'able' } },
    start: { seconds: 1.2 },
    told: { seconds: 14, bot: 'able', until: (w) => w.fish[0].st === 3 && w.fish[0].t > 0.5 },
    under: { bot: 'able', seconds: 200, until: (w) => w.me.wet && w.goal === 0 && w.me.z < 40 && w.me.y > 10 },
    ship: { bot: 'able', seconds: 200, until: (w) => w.ship.st === 2 && w.ship.t > 1.6 },
    whale: { bot: 'able', seconds: 300, until: (w) => w.whale.st === 2 && w.whale.t > 0.5 },
    flood: { bot: 'able', seconds: 300, until: (w) => w.sea > 12 },
    breach: { bot: 'able', seconds: 300, until: (w) => w.breach && w.top > 3 },
    deep: { seconds: 2, set: (w) => { w.goal = 2; w.voice = 2; Object.assign(w.me, { x: -8, z: -30, y: 3, yaw: 0.12, pitch: 0.02 }); w.whale.a = -0.9; } },
    drop: { seconds: 1, set: (w) => { w.goal = 1; w.voice = 1; w.tells = 3; w.swam = 3; Object.assign(w.me, { x: 34, z: -26, y: 4, yaw: 1.2, pitch: 0.42 }); } },
    horn: { seconds: 1, set: (w) => { w.goal = 2; w.voice = 2; w.tells = 3; w.swam = 3; w.whale.a = 0.18; Object.assign(w.me, { x: -14, z: -44, y: 3, yaw: 0.35, pitch: 0.2 }); } },
    lost: { seconds: 0.5, set: (w) => { w.tells = 3; w.swam = 3; w.fish = w.fish.filter((f) => f.kind === 'turtle').map((f, i) => ({ ...f, id: i })); w.things.forEach((q, i) => { q.at = { x: (i % 5 - 2) * 3.3, y: 15.2 + Math.floor(i / 5) * 0.2, z: 89.5 - Math.floor(i / 5) * 3.6 }; }); Object.assign(w.me, { x: 0, z: 97, pitch: 0 }); } },
    village: { seconds: 2, set: (w) => { Object.assign(w.me, { x: -20, z: 40, y: 6, yaw: -0.75, pitch: 0.02 }); } },
    piano: { seconds: 3, set: (w) => { Object.assign(w.me, { x: 30, z: 20, y: 6, yaw: 0.55, pitch: -0.05 }); } },
    over: { screen: 'over', seconds: 400, bot: 'able' },
  },
  clips: { walk: { seconds: 9, bot: 'able', from: 6 } },
  hides: ['flashes'], drawsTouch: true, screens,
  page: { ground: '#f3dfbd', ink: '#14324a', first: 'Letting the water out', about: `The sea has gone and nobody told the fish. Walk the bottom, hold your breath to swim, tell a whale, and find ${THINGS.length} lost things.` },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
