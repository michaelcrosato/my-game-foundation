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
  keptAs: (world) => ({ done: world.done }),                // words of your own for app.kept: what a title says of a play that was left in the middle
  views: { title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seconds: 2, bot: 'able' } }, start: { seconds: 1 }, busy: { seconds: 20, bot: 'able' }, over: { screen: 'over', seconds: 180, bot: 'able' } },
  clips: { play: { seconds: 10, bot: 'able' } },
  heard: {},                                                // { event: 'sound name' } or { event: null } for silence
  screens: {},                                              // title, play (the HUD), pause, settings, controls, over: grey until you draw them
  // Your own title offers the play that was left first, and lets the focus begin there, or a press on Start loses it:
  //   title(ui, pane, app) {
  //     const k = app.kept, I = pane.inner; ui.begin('title', { first: k ? 'goon' : 'play' });
  //     const row = (id, words, y, go) => { const it = ui.item(id, I.x, y, 300, 60); pane.text(words, I.x, y + 40, { color: it.focus ? '...' : '...' }); if (it.pick) go(); };
  //     if (k) row('goon', `Back to it, ${k.done} of 10 done`, I.b - 200, () => app.goOn());      // say it in the game's own words
  //     row('play', k ? 'Start again' : 'Start', I.b - 130, () => app.play()); ...
  //   }
  // A play of a minute or two isn't worth it: keeps: false.
  // Before that comes what a link asks for, app.asked, when you hand out links: row('asked', 'The one you were sent', ..., () => app.play(app.asked)).
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
