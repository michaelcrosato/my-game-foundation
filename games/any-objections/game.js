// Any Objections?: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './bots.js';
import { OBJECTIONS, GIFTS, AGAIN } from './heap.js';
import { spawn, beginBoss } from './foes.js';
import { open } from './rules.js';
import { screens } from './screens.js';
import { heard } from './sounds.js';

const things = [...Object.keys(OBJECTIONS).filter((k) => k !== 'ghosts').map((k) => `o:${k}`), ...Object.keys(GIFTS).map((k) => `g:${k}`), ...Object.keys(AGAIN).map((k) => `a:${k}`)];
function add(w, thing, c) {
  const [what, k] = thing.split(':'), o = OBJECTIONS[k];
  if (what === 'g') open(w, { ...c, say: () => {} }, { kind: k, x: 0, y: 0 });
  else if (what === 'a') for (let i = 0; i < 4; i++) spawn(w, c, 'goose', -14 + i * 8, -9, k);
  else if (o.rule) { w.rules[o.rule] = 1; if (o.rule === 'dj') w.act = Math.max(2, w.act); }
  else if (o.boss) beginBoss(w, c, o.boss);
  else { w.pool.push(o.spawn); for (let i = 0; i < 4; i++) spawn(w, c, o.spawn, 14 - i * 8, 9); }
}
const midway = (act, have) => ({ act, have });

export default {
  id: 'any-objections', title: 'Any Objections?',
  stage: 'three',
  stageOptions: { antialias: true },
  seats: { most: 1 },
  lasts: 1100, linger: 1.6, goesOn: false,
  options: { act: 0, have: [], first: false, tall: false },
  tries: [{ tall: true }, midway(1, ['forks', 'toaster', 'blender', 'lights']), midway(2, ['forks', 'toaster', 'blender', 'lights', 'espresso', 'doves', 'magnum', 'casserole']), midway(3, ['forks', 'toaster', 'blender', 'lights', 'espresso', 'doves', 'magnum', 'casserole', 'trampoline', 'siphon', 'poppers', 'bowling'])],
  keptAs: (world) => ({ act: world.act, heard: world.i }),
  optionsFor: (app) => ({ first: !app.store.load('book', 1)?.plays, tall: app.h > app.w }),
  heap: { things, add },
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Run' },
    aim: { kind: 'aim', mouse: true, pad: 'right', touch: 'stick', say: 'Aim, and fire' },
    fire: { keys: ['Mouse0', 'KeyJ'], pad: ['Pad5'], touch: { auto: 'your right thumb fires' }, say: 'Fire' },
    twirl: { keys: ['Space', 'ShiftLeft'], pad: ['Pad6', 'Pad4', 'Pad0'], touch: { size: 'mid' }, say: 'Twirl' },
    fizz: { keys: ['Mouse2', 'KeyF'], pad: ['Pad7', 'Pad2'], touch: { size: 'mid' }, say: 'Fizz' },
  },
  numbers: {
    speed: { v: 7.8, min: 4, max: 14, say: 'Running' }, grip: { v: 13, min: 3, max: 30, say: 'How fast she starts' }, stop: { v: 7.5, min: 2, max: 30, say: 'How fast she stops' },
    every: { v: 0.115, min: 0.05, max: 0.4, say: 'Seconds between corks' }, cork: { v: 24, min: 10, max: 40, say: 'Cork speed' },
    twirlSpeed: { v: 19, min: 8, max: 30, say: 'Twirl speed' }, twirlTime: { v: 0.36, min: 0.15, max: 0.7, say: 'Twirl length' }, twirlCool: { v: 1.1, min: 0.2, max: 2, say: 'Twirl wait' }, train: { v: 2.15, min: 1, max: 4, say: 'Reach of the train' },
    pour: { v: 1.9, min: 0.5, max: 5, say: 'Seconds a bottle of fizz lasts' }, kick: { v: 20, min: 0, max: 90, say: 'Fizz push' },
  },
  begin, step, bots,
  score: (r) => r.score,
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 200, bot: 'able' } },
    start: { seconds: 1.2 },
    words: { seconds: 4.2, bot: 'able', options: { first: true } },
    geese: { seconds: 9, bot: 'able', options: { first: true } },
    magnum: { seconds: 20, bot: 'able', options: { have: ['magnum'] }, until: (w) => w.pt > 3 && w.phase === 'fight' && w.shots.length > 5 },
    forks: { seconds: 20, bot: 'able', options: { have: ['forks'] }, until: (w) => w.pt > 3 && w.phase === 'fight' && w.shots.length > 12 },
    fizz: { seconds: 90, bot: 'able', options: { first: true }, until: (w) => w.me.gush > 0 && w.me.gush < 1.45 && w.foes.length > 3 },
    moonrise: { seconds: 90, bot: 'able', options: { first: true }, until: (w) => w.now?.id === 'rocks' && w.pt > 3.4 },
    dinos: { seconds: 90, bot: 'able', options: { first: true }, until: (w) => w.now?.id === 'dinosaurs' && w.pt > 4 },
    gifts: { seconds: 60, bot: 'able', until: (w) => w.phase === 'gift' && w.pt > 0.52 },
    mower: { seconds: 200, bot: 'able', until: (w) => w.boss && w.pt > 7 },
    storm: { seconds: 30, bot: 'able', options: midway(1, ['forks', 'toaster', 'blender']), until: (w) => w.pt > 8 && w.phase === 'fight' },
    cake: { seconds: 240, bot: 'able', options: midway(1, ['forks', 'toaster', 'blender', 'lights']), until: (w) => w.boss && w.pt > 6 },
    evening: { seconds: 60, bot: 'able', options: midway(2, ['forks', 'toaster', 'doves', 'lights', 'espresso']), until: (w) => w.pt > 7 && w.phase === 'fight' },
    neighbours: { seconds: 260, bot: 'able', options: midway(2, ['forks', 'toaster', 'doves', 'lights', 'espresso', 'magnum']), until: (w) => w.boss && w.pt > 8 },
    space: { seconds: 60, bot: 'able', options: midway(3, ['forks', 'toaster', 'doves', 'lights', 'espresso', 'magnum', 'bowling', 'disco']), until: (w) => w.pt > 7 && w.phase === 'fight' },
    moon: { seconds: 300, bot: 'able', options: midway(3, ['forks', 'forks', 'toaster', 'doves', 'lights', 'espresso', 'espresso', 'magnum', 'magnum', 'bowling', 'disco', 'casserole', 'casserole']), until: (w) => w.boss && w.foes.some((f) => f.k === 'moon') && w.pt > 9 },
    book: { screen: 'book', match: false }, parts: { screen: 'parts', match: false },
    leaving: { seconds: 420, bot: 'able', options: midway(2, ['forks', 'toaster', 'doves', 'lights', 'espresso', 'magnum', 'casserole']), until: (w) => w.act === 3 && w.pt > 2.4 },
    pause: { screen: 'pause', seconds: 40, bot: 'able' },
    over: { screen: 'over', seconds: 300, bot: 'idle' },
    married: { screen: 'over', seconds: 400, bot: 'able', options: midway(3, ['forks', 'forks', 'toaster', 'doves', 'lights', 'espresso', 'espresso', 'magnum', 'magnum', 'bowling', 'disco', 'casserole', 'casserole']) },
  },
  clips: {
    garden: { seconds: 9, seed: 3, bot: 'able', options: { have: ['forks'] } },
    evening: { seconds: 9, seed: 5, bot: 'able', options: midway(2, ['forks', 'toaster', 'doves', 'lights', 'espresso', 'disco']) },
    up: { seconds: 9, seed: 4, bot: 'able', options: midway(3, ['forks', 'toaster', 'lights', 'espresso', 'magnum', 'bowling', 'disco', 'blender']) },
  },
  heard, screens, drawsTouch: true,
  dev: [1, 2, 3, 4].map((a) => ({ say: `Go to part ${a + 1}`, do: (app) => app.play({ options: midway(a, ['forks', 'toaster', 'lights', 'espresso']) }) })),
  page: { ground: '#5f9440', ink: '#fffaf0', first: 'Putting out the chairs', about: 'A twin-stick shooter at a wedding. Every time the vicar asks, something worse objects.' },
  onScreen(screen, app) { app.show?.screen?.(screen); },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
