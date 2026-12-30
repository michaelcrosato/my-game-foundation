// Get Out of the Bath: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens, onScreen, heard } from './screens.js';
import { AREAS, at, floorAt, ARENAS } from './place.js';
import { newTubb } from './tubb-rules.js';

const put = (s, u = 0) => (w) => { const q = at(s, u); Object.assign(w.me, { x: q.x, z: q.z, y: floorAt(q.x, q.z), hp: w.me.full }); w.far = Math.max(w.far, s); w.safe = s; ARENAS.forEach((a, i) => { if (a.s < s - 6) w.fights[i].st = 2; }); w.foes = w.foes.filter((f) => -f.z > s - 20); };

export default {
  id: 'get-out-of-the-bath', title: 'Get Out of the Bath',
  stage: 'three', seats: { most: 1 }, lasts: 900, linger: 6.5, goesOn: true,
  options: { from: 0, boiling: false }, keptAs: (world) => ({ area: world.area }),
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Run' },
    look: { kind: 'look', mouse: true, pad: 'right', touch: 'drag', say: 'Look' },
    jump: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Jump' },
    hit: { keys: ['Mouse0', 'KeyJ'], pad: ['Pad2', 'Pad7'], touch: { size: 'big' }, say: 'Hit' },
    dash: { keys: ['ShiftLeft', 'KeyK'], pad: ['Pad1', 'Pad5'], touch: { size: 'mid' }, say: 'Slide' },
  },
  numbers: { speed: { v: 9, min: 5, max: 14, say: 'Running speed' }, jump: { v: 11.4, min: 7, max: 16, say: 'Jump' }, gravity: { v: 28, min: 14, max: 45, say: 'Gravity' } },
  dev: AREAS.map((a, i) => ({ say: `Start at ${a.name}`, do: (app) => app.play({ options: { from: i } }) })),
  begin, step, bots, score: (r, play) => r.score ?? Math.round(play?.match?.world?.far ?? 0),
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 60, bot: 'able', seed: 2 } },
    start: { seconds: 1.2, seed: 3 },
    bowl: { seconds: 60, bot: 'able', seed: 3, until: (w) => w.fights[0].st === 1 && w.foes.some((f) => f.st === 'ball' && f.k === 'm'), set: put(40) },
    spring: { seconds: 60, bot: 'able', seed: 3, set: put(40), until: (w) => w.fights[0].st === 2 && w.fights[0].t > 0 && w.me.z < -62 },
    pails: { seconds: 60, bot: 'able', seed: 5, set: put(66), until: (w) => w.foes.some((f) => f.k === 'h' && f.st === 'run' && Math.hypot(f.x - w.me.x, f.z - w.me.z) < 7) },
    bubbles: { seconds: 60, bot: 'able', seed: 3, set: put(87), until: (w) => w.fights[1].st === 1 && w.foes.some((f) => f.k === 'f') && w.me.st === 'leap' },
    high: { seconds: 40, bot: 'able', seed: 4, set: put(124), until: (w) => w.me.y > 17 },
    steps: { seconds: 60, bot: 'able', seed: 4, set: put(156), until: (w) => w.fights[2].st === 1 && w.foes.filter((f) => f.st === 'run').length > 3 },
    rafts: { seconds: 20, bot: 'able', seed: 5, set: put(196), until: (w) => w.me.z < -203 },
    fire: { seconds: 20, bot: 'able', seed: 5, set: put(249), until: (w) => w.me.z < -251 },
    clods: { seconds: 60, bot: 'able', seed: 6, set: put(299), until: (w) => w.fights[4].st === 1 && w.foes.some((f) => f.k === 'c' && f.st === 'wind') },
    tubb: { seconds: 30, bot: 'able', seed: 6, set: (w) => { put(389)(w); w.boss = newTubb(); }, until: (w) => w.boss?.st === 'down' },
    flop: { seconds: 200, bot: 'able', seed: 6, set: (w) => { put(389)(w); w.boss = newTubb(); }, until: (w) => w.boss?.st === 'flop' && w.boss.t > 0.6 },
    over: { screen: 'over', seconds: 900, bot: 'able', seed: 2 },
  },
  clips: {
    bowl: { seed: 3, bot: 'able', seconds: 11, set: put(42) },
    up: { seed: 4, bot: 'able', seconds: 9, set: put(120) },
    tubb: { seed: 6, bot: 'able', seconds: 12, set: (w) => { put(389)(w); w.boss = newTubb(); w.boss.t = 2; } },
  },
  heard, screens, onScreen, drawsTouch: true,
  page: { ground: '#0c5f73', ink: '#f7fbff', first: 'Running the bath', about: 'A giant is having his bath in the volcano. Run up the mountain with a scrubbing brush and get him out.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
