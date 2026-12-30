// Slow Match: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots } from './rules.js';
import { held } from './held.js';
import { screens, LEVELS } from './screens.js';

export default {
  id: 'slow-match', title: 'Slow Match',
  stage: 'flat',
  seats: { most: 4, dropIn: false },
  lasts: 440, linger: 1.6,
  actions: {
    move: { kind: 'stick', keys: 'WASD', keys2: 'Arrows', pad: 'left', dpad: true, touch: 'stick', say: 'Point the needle' },
    under: { keys: ['Space', 'Mouse0'], keys2: ['Slash', 'ShiftRight'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Under' },
  },
  numbers: {
    pace: { v: 2.6, min: 1.5, max: 6, say: 'Needle speed' },
    turn: { v: 4.6, min: 2, max: 10, say: 'How sharply it turns' },
    fright: { v: 1.18, min: 1, max: 1.6, say: 'Faster when on fire' },
    fire: { v: 3.2, min: 3, max: 9, say: 'Fire speed at first' },
    heat: { v: 1.06, min: 1, max: 1.3, say: 'Fire faster each crossing' },
    fastest: { v: 7, min: 5, max: 14, say: 'Fire speed at most' },
    spool: { v: 9, min: 8, max: 50, say: 'Longest live thread' },
    strike: { v: 2.8, min: 0.5, max: 6, say: 'Seconds before the match is struck' },
    hold: { v: 1, min: 0.2, max: 2, say: 'Longest time under' },
    rest: { v: 2.1, min: 0.5, max: 6, say: 'Seconds to get it back' },
    least: { v: 0.35, min: 0, max: 1, say: 'Slack needed to go under' },
    ready: { v: 1.8, min: 0.3, max: 4, say: 'Pause before a round' },
    after: { v: 3.2, min: 1, max: 6, say: 'Pause after a burn' },
  },
  get options() { return { rivals: 3, skill: 1, tall: held.tall }; },      // read when a match begins: an upright phone gets an upright square
  begin, step, bots, keptAs: (world) => ({ round: world.round }),
  score: (r) => r.score ?? 0,
  drawsTouch: true,
  settings: [{ id: 'skill', say: 'Computer players', options: LEVELS, start: 1 }],
  heard: { line: 'line' },
  views: {
    title: { screen: 'title', match: false, seconds: 0 }, kept: { screen: 'title', kept: { seed: 4, seconds: 90, bot: 'able' } },
    first: { seed: 4, seconds: 1.1, bot: 'able' },                                        // who is who
    lit: { seed: 4, seconds: 60, bot: 'able', until: (w) => w.fires[0]?.passes >= 1 && w.fires[0].p === 0 && w.phase === 'sew' },   // it is on yours
    duck: { seed: 6, seconds: 60, bot: 'able', until: (w) => w.phase === 'sew' && w.fires.length && w.players.some((p) => p.under && p.air < 0.7) },
    burnt: { seed: 4, seconds: 60, bot: 'able', until: (w) => w.phase === 'burnt' && w.clock > 0.12 },
    won: { seed: 4, seconds: 200, bot: 'able', until: (w) => w.round >= 4 && w.phase === 'burnt' && w.clock > 2.2 },
    busy: { seed: 11, seconds: 400, bot: 'able', until: (w) => w.last && w.fires.length === 2 && w.phase === 'sew' },
    four: { seed: 7, seats: 4, seconds: 90, bot: ['able', 'clumsy', 'able', 'clumsy'], until: (w) => w.round === 3 && w.fires[0]?.passes === 2 },
    lobby: { screen: 'lobby', match: false },
    pause: { seed: 7, seconds: 40, bot: 'able', screen: 'pause' },
    settings: { screen: 'settings', match: false }, controls: { screen: 'controls', match: false },
    over: { seed: 11, screen: 'over', seconds: 440, bot: 'able' },
  },
  clips: { night: { seed: 4, seconds: 14, bot: 'able' }, square: { seed: 21, seconds: 14, bot: 'able', set: (w) => [0, 2, 5, 7, 9, 12].forEach((i, k) => { w.slots[i].owner = k % 4; w.players[k % 4].pitches++; }) } },
  screens,
  page: { ground: '#6f675c', ink: '#efe8d8', first: 'Hanging the map', about: 'Four needles, one fire, and at every crossing the fire changes threads. A party game for one to four.' },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
