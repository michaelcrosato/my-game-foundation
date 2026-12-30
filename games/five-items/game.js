// Five Items or Fewer: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, take } from './rules.js';
import { bots } from './robots.js';
import { ITEMS } from './goods.js';
import { screens } from './screens.js';
import { heard } from './sounds.js';

export default {
  id: 'five-items', title: 'Five Items or Fewer',
  stage: 'flat',
  seats: { most: 1 },
  lasts: 420, linger: 1.7,
  options: { cart: 'wonky', pool: Object.keys(ITEMS) },
  optionsFor: (app) => ({ wide: app.w > app.h * 1.1, ...(app.card?.options ?? {}) }),              // what the loyalty card has opened
  keptAs: (world) => ({ trip: world }),                      // the title says which department, and shows Nan standing in it
  settings: [{ id: 'buzz', say: 'Buzz', options: [{ value: true, say: 'On' }, { value: false, say: 'Off' }], start: true, touch: true }],
  drawsTouch: true,
  page: { ground: '#f1ede2', ink: '#17304a', first: 'Opening the shop', about: 'A one-thumb game for the queue: Nan, a trolley with a bad wheel, and a shop to go through.' },
  tries: [{ cart: 'other' }, { cart: 'small' }, { cart: 'big' }, { rush: true }],
  heap: { things: Object.keys(ITEMS), add: (world, id) => take(world, id) },
  hides: ['assists', 'flipped', 'flashes'],
  actions: {
    grip: { keys: ['Mouse0'], pad: ['Pad0'], touch: { hold: true }, say: 'Hold, and let go' },
    pull: { kind: 'stick', keys: 'WASD+Arrows', mouse: 'pull', pad: 'left', touch: 'pull', say: 'Pull back' },
    kick: { keys: ['Space'], pad: { by: 'grip' }, touch: { by: 'grip' }, say: 'Hold, turn, let go' },
  },
  numbers: {
    push: { v: 21, min: 8, max: 32, say: 'Full push' }, drag: { v: 0.95, min: 0.2, max: 2, say: 'Slowing with speed' }, grip: { v: 1.7, min: 0, max: 6, say: 'Slowing' },
    curl: { v: 0.95, min: 0, max: 3, say: 'Bad wheel' }, breath: { v: 0.07, min: 0.01, max: 0.5, say: 'Time while aiming' },
    start: { v: 6, min: 2, max: 9, step: 1, say: 'Pushes at the start' }, gift: { v: 2, min: 0, max: 6, step: 1, say: 'Pushes for the list' }, rooms: { v: 5, min: 1, max: 7, step: 1, say: 'Departments' },
  },
  begin, step, bots, score: (r) => r.score,
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seed: 6, seconds: 9, bot: 'without' } }, start: { seconds: 0.2 },
    letters: { seed: 2, seconds: 3, bot: 'straight', until: (w) => w.chain >= 3 },
    fruit: { seed: 4, seconds: 20, bot: 'without', options: { first: 'fruit' }, until: (w) => w.room === 1 && w.me.y < -21 && w.chain > 13 },
    bakery: { seed: 5, seconds: 20, bot: 'without', options: { first: 'bakery' }, until: (w) => w.room === 1 && w.me.y < -21 && w.chain > 13 },
    tins: { seed: 12, seconds: 25, bot: 'without', options: { first: 'tins' }, until: (w) => w.room === 1 && w.me.y < -21 && w.chain > 13 },
    frozen: { seed: 7, seconds: 20, bot: 'without', options: { first: 'frozen' }, until: (w) => w.room === 1 && w.me.y < -21 && w.chain > 13 },
    fish: { seed: 8, seconds: 20, bot: 'without', options: { first: 'fish' }, until: (w) => w.room === 1 && w.me.y < -21 && w.chain > 13 },
    toys: { seed: 9, seconds: 20, bot: 'without', options: { first: 'toys' }, until: (w) => w.room === 1 && w.me.y < -21 && w.chain > 13 },
    garden: { seed: 10, seconds: 20, bot: 'without', options: { first: 'garden' }, until: (w) => w.room === 1 && w.me.y < -21 && w.chain > 13 },
    choose: { seed: 4, seconds: 20, bot: 'without', until: (w) => w.room === 1 && w.still },
    aim: { seed: 11, seconds: 45, bot: 'without', until: (w) => w.room === 2 && w.aim && w.still && Math.hypot(w.aim.x, w.aim.y) > 0.9 },
    boom: { seed: 21, seconds: 20, bot: 'able', set: (w) => ['cola', 'mints', 'melon', 'chilli', 'popcorn'].forEach((i) => take(w, i)), until: (w) => w.room === 1 && w.chain > 22 },
    fly: { seed: 6, seconds: 20, bot: 'without', set: (w) => ['balloon', 'melon', 'egg', 'cat', 'baguette'].forEach((i) => { take(w, i); w.items.forEach((q) => { if (q.id === 'egg') q.hen = true; }); }), until: (w) => w.room >= 1 && w.me.z > 0.9 },
    suds: { seed: 14, seconds: 20, bot: 'able', set: (w) => ['soap', 'cola', 'honey', 'magnet', 'fireworks'].forEach((i) => take(w, i)), until: (w) => w.room >= 1 && w.stuck.length > 4 && w.chain > 12 },
    tills: { seed: 3, seconds: 40, bot: 'able', options: { plan: ['door', 'tills'] }, until: (w) => w.room === 1 && w.chain > 14 },
    won: { screen: 'over', seed: 3, seconds: 60, bot: 'able', options: { plan: ['door', 'fruit', 'tills'] } },
    pause: { screen: 'pause', seed: 6, seconds: 14, bot: 'without' }, card: { screen: 'card', match: false, data: { from: 'title' }, after: (app) => { for (const k of ['roll', 'third', 'react', 'domino']) app.card.p.stamps[k] = 1; app.card.p.met = { colamints: 1, dust: 1 }; } },
    settings: { screen: 'settings', match: false }, controls: { screen: 'controls', match: false },
    over: { screen: 'over', seed: 5, seconds: 420, bot: 'clumsy' },
  },
  clips: { play: { seconds: 12, bot: 'able', seed: 3 }, more: { seconds: 14, bot: 'without', seed: 8 } },
  heard, screens,
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
