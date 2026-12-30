// Hot Lap: a kettle runs laps of a frozen palm house, and this lap's steam is next lap's road.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens, forget } from './screens.js';

export default {
  id: 'hot-lap', title: 'Hot Lap',
  stage: 'flat',
  seats: { most: 1 },
  lasts: 300, linger: 2.6, goesOn: true,
  options: { cold: 0 }, keptAs: (world) => ({ open: world.opened, of: world.valves.length }),
  actions: {
    steam: { keys: ['Space', 'Mouse0', 'KeyW', 'ArrowUp'], pad: ['Pad0', 'Pad7', 'Pad5', 'Pad2'], touch: { hold: true }, say: 'Whistle' },
  },
  numbers: {
    speed: { v: 11, min: 6, max: 18, say: 'Running speed' }, quicken: { v: 0.55, min: 0, max: 1, say: 'Faster with each valve' },
    climb: { v: 4.8, min: 2, max: 10, say: 'Climb on steam' }, hop: { v: 6, min: 0, max: 12, say: 'Kick off the ground' },
    burn: { v: 1.7, min: 0.5, max: 3, say: 'Seconds of steam' }, puff: { v: 0.1, min: 0, max: 0.4, say: 'Steam lost to each press' }, fill: { v: 0.5, min: 0.1, max: 2, say: 'Seconds to fill' },
    fall: { v: 32, min: 10, max: 60, say: 'Gravity' }, drop: { v: 21, min: 8, max: 40, say: 'Fastest fall' },
    reach: { v: 2, min: 0.8, max: 3, say: 'Reach of a valve' }, gain: { v: 24, min: 0, max: 60, say: 'Heat from a valve' },
    keep: { v: 2.5, min: 1, max: 6, say: 'Laps that unused ice waits' }, chill: { v: 0.5, min: 0, max: 4, say: 'Cooling' }, deepen: { v: 0.004, min: 0, max: 0.03, say: 'Cooling grows' }, floor: { v: 0.4, min: 0, max: 5, say: 'Cold floor' }, bump: { v: 6, min: 0, max: 30, say: 'A knock costs' },
  },
  begin, step, bots, score: (r) => r.score ?? 0,
  bests: { time: ['low', (r) => r.won && r.seconds], score: 'high' }, ghost: 'score',      // by the score, so that a run that froze can be chased too
  daily: (rng) => ({ cold: rng.int(3) }),
  hides: ['lookSpeed', 'assists', 'flipped', 'flashes'],
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seed: 3, bot: 'able', seconds: 80 } },
    start: { seed: 1, bot: 'able', seconds: 1.4 },
    ride: { seed: 1, bot: 'able', seconds: 60, until: (w) => w.k.on === 2 && w.rode > 14 && w.k.y > 3 },
    thaw: { seed: 3, bot: 'able', seconds: 200, until: (w) => w.storey === 1 },
    busy: { seed: 3, bot: 'able', seconds: 200, until: (w) => w.storey === 1 && w.opened >= 5 && w.k.steam && w.k.p < 0.6 },
    high: { seed: 3, bot: 'able', seconds: 260, until: (w) => w.storey === 2 && w.opened >= 8 && w.k.on === 2 },
    cold: { seed: 2, bot: 'clumsy', seconds: 200, until: (w) => w.heat < 14 && w.k.y > 2 },
    over: { screen: 'over', seed: 3, seconds: 300, bot: 'able', ghost: 'clumsy', beat: { time: { was: 140, now: 105 } } },
    lost: { screen: 'over', seed: 2, seconds: 300, bot: 'rhythm', ghost: 'clumsy' },
    chase: { seed: 1, bot: 'able', seconds: 12.6, ghost: 'without' },
    sent: { screen: 'title', asked: { seed: 9, options: { cold: 1 }, ghost: { seconds: 141, result: { won: true, opened: 10, seconds: 141 } } }, days: { '2026-12-23': {}, '2026-12-22': {}, '2026-12-21': {} } },
  },
  clips: { climb: { seed: 3, seconds: 12, bot: 'able' }, warm: { seed: 1, seconds: 12, bot: 'able', set(w) { w.storey = 1; w.opened = 3; for (const v of w.valves) if (v.s === 0) v.open = 1; } } },
  heard: { lap: null },
  page: { ground: '#e8709f', ink: '#34102f', first: 'Looking for a match', about: 'A kettle runs laps of a frozen palm house. This lap’s steam is next lap’s road.' },
  drawsTouch: true, screens,
  onScreen(screen, app) { if (screen === 'play' || screen === 'demo' || screen === 'over') forget(); if (screen === 'over') app.ui.memory.delete('over'); if (screen !== 'play' && screen !== 'demo') app.sound.play('press'); },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
