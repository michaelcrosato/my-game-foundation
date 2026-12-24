// {{title}}: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots } from './rules.js';

export default {
  id: '{{id}}', title: '{{title}}',
  stage: '{{stage}}',                                        // 'flat' is a 2D canvas, 'three' is three.js on WebGPU
  seats: { most: 1 },
  lasts: 180,                                               // seconds: the longest a play may take
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Move' },
    act: { keys: ['Space', 'Mouse0'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Act' },
  },
  numbers: { speed: { v: 4, min: 1, max: 12, say: 'Speed' } },       // everything worth tuning; Dev mode makes a slider of each
  begin, step, bots,
  views: { title: { screen: 'title', match: false }, start: { seconds: 1 }, busy: { seconds: 20, bot: 'able' }, over: { screen: 'over', seconds: 180, bot: 'able' } },
  clips: { play: { seconds: 10, bot: 'able' } },
  heard: {},                                                // { event: 'sound name' } or { event: null } for silence
  screens: {},                                              // title, play (the HUD), pause, settings, controls, over: grey until you draw them
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
