// Going Up: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, make } from './rules.js';
import { bots } from './robots.js';
import { DEPTS } from './goods.js';
import { screens } from './screens.js';
import { heard } from './heard.js';

/** The title's picture: everything already aboard, and the Wardrobe at the back. */
const aboard = (w) => { w.packT = 1; w.packN = 9; w.floor = 2.5; w.half = true; for (let i = 0; i < 15; i++) { const a = -2.9 + i * 0.41, r = 6.2 + (i % 3) * 1.35; make(w, i % 5 === 2 ? 'chair' : 'stool', Math.cos(a) * r, Math.sin(a) * r, { stun: 0.6 + (i % 4) * 0.5, face: a + Math.PI, t: i }); } };
export default {
  id: 'going-up', title: 'Going Up', stage: 'three',
  seats: { most: 1 }, lasts: 900, linger: 1.6, drawsTouch: true,
  options: { start: 0 }, keptAs: (world) => ({ floor: Math.floor(world.floor) + 1, dept: world.d }), tries: [{ start: 1 }, { start: 3 }, { start: 5 }, { start: 7 }],
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Move' },
    aim: { kind: 'aim', mouse: true, pad: 'right', touch: 'stick', say: 'Aim and fire' },
    fire: { keys: ['Mouse0', 'KeyJ'], pad: ['Pad7', 'Pad5'], touch: { auto: 'it fires at the nearest by itself, or where your right thumb points' }, say: 'Fire' },
    dash: { keys: ['Space', 'ShiftLeft'], pad: ['Pad4', 'Pad0'], touch: { size: 'mid' }, say: 'Dash' },
    lever: { keys: ['KeyE', 'Mouse2'], pad: ['Pad6', 'Pad3'], touch: { size: 'mid' }, say: 'Lever' },
  },
  numbers: {
    speed: { v: 8.6, min: 4, max: 14, say: 'Your speed' }, push: { v: 74, min: 20, max: 160, say: 'How hard you start' }, brake: { v: 46, min: 10, max: 120, say: 'How hard you stop' },
    dash: { v: 25, min: 10, max: 40, say: 'Dash speed' }, dashLong: { v: 0.19, min: 0.08, max: 0.4, say: 'Dash length, seconds' }, dashWait: { v: 0.75, min: 0.2, max: 2, say: 'Between dashes' },
    rate: { v: 7.5, min: 2, max: 16, say: 'Balls a second' }, ball: { v: 27, min: 12, max: 45, say: 'Ball speed' }, power: { v: 5.6, min: 1, max: 16, say: 'How hard a ball shoves' }, kick: { v: 0.75, min: 0, max: 3, say: 'The gun kicks' }, launch: { v: 15, min: 8, max: 26, say: 'Knocked out: how fast it goes' },
    hearts: { v: 5, min: 1, max: 12, step: 1, say: 'Hearts' }, limit: { v: 32, min: 10, max: 80, say: 'What the lift can carry' }, climb: { v: 0.165, min: 0.05, max: 0.8, say: 'Floors a second, empty' }, charge: { v: 22, min: 4, max: 60, say: 'Things off for one lever' },
  },
  dev: DEPTS.map((d, i) => ({ say: `Start at ${d.name}`, do: (app) => app.play({ options: { start: i } }) })).concat({ say: 'Start above the roof', do: (app) => app.play({ options: { start: 7 } }) }),
  begin, step, bots, score: (r) => r.score,
  behind: 'behind',
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 200, bot: 'able', seed: 2 } },
    first: { seconds: 3.2, bot: 'able' },
    furniture: { seconds: 18, bot: 'able', seed: 2 },
    wardrobe: { seconds: 90, bot: 'able', seed: 2, until: (w) => w.big?.st === 'up' && w.big.t > 1.6 },
    presents: { seconds: 140, bot: 'able', seed: 2, until: (w) => w.ph === 'express' && w.crates.length && w.crates[0].t > 0.4 },
    kitchen: { seconds: 16, bot: 'able', options: { start: 1 } },
    toys: { seconds: 16, bot: 'able', options: { start: 2 } },
    music: { seconds: 18, bot: 'able', options: { start: 3 } },
    fireworks: { seconds: 14, bot: 'able', options: { start: 4 }, seed: 4 },
    weather: { seconds: 16, bot: 'able', options: { start: 5 } },
    planets: { seconds: 14, bot: 'able', options: { start: 6 } },
    sky: { seconds: 15, bot: 'able', options: { start: 7 }, seed: 5 },
    roof: { seconds: 300, bot: 'able', options: { start: 6 }, seed: 2, until: (w) => w.d === 6 && w.ph === 'express' && w.phT > 0.75 },
    mad: { seconds: 400, bot: 'able', options: { start: 7 }, seed: 6, until: (w) => w.d >= 9 && w.goods.length > 70 },
    moon: { seconds: 200, bot: 'able', options: { start: 6 }, seed: 2, until: (w) => w.big?.st === 'up' && w.big.t > 4 },
    piano: { seconds: 200, bot: 'late', options: { start: 3 }, seed: 2, until: (w) => w.big?.st === 'up' && w.shots.length > 12 },
    over: { screen: 'over', seconds: 900, bot: 'clumsy' },
  },
  clips: { behind: { seed: 3, bot: 'clumsy', seconds: 26, set: aboard, numbers: { rate: 3.4, climb: 0.02, limit: 60 } }, music: { seed: 3, bot: 'able', seconds: 10, options: { start: 3 } }, toys: { seed: 1, bot: 'able', seconds: 10, options: { start: 2 } }, sky: { seed: 5, bot: 'able', seconds: 10, options: { start: 7 } } },
  // the plate is round, so what hangs in the corners takes nothing; upright, only what is written over it does, and it may go nearly to the edge of the glass
  takes: ({ h, place }, app) => (place === 'phone-up' ? { words: { top: h * (app.match?.world.ph === 'big' ? 0.17 : 0.15) }, sides: { left: -6, right: -6 } } : {}),
  heard, screens,
  page: { ground: '#17201d', ink: '#f1e3c6', first: 'Winding up the lift', about: 'A twin-stick shooter on an open lift in a department store that is far too tall. The lighter it is, the faster it goes up.' },
  onScreen(screen, app) { app.show?.screen?.(screen); if (app.root?.style) app.root.style.cursor = screen === 'play' ? 'crosshair' : 'default'; },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
