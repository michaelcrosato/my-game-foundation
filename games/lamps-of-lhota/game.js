// Lamps of Lhota: what it is made of. The rules know nothing of the page. The show draws them and decides nothing.
import { begin, step, bots } from './rules.js';
import { COUNT } from './track.js';
import { numbers } from './numbers.js';
import { screens, glass, announce, clock } from './screens.js';

// a view hands the wheel back to nobody: this keeps the robot driving when it is filmed
const drives = (app) => { app.env.__game.robot('able'); };

export default {
  id: 'lamps-of-lhota', title: 'Lamps of Lhota',
  stage: 'three',
  seats: { most: 1 },
  lasts: 300, linger: 2.6, goesOn: true,
  actions: {
    steer: { kind: 'stick', keys: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'] }, pad: 'left', touch: 'stick', say: 'Steer' },
    hold: { keys: ['Space'], pad: ['Pad0', 'Pad5'], touch: { size: 'big' }, say: 'Hold the lamp' },
    gas: { keys: ['KeyW', 'ArrowUp'], pad: ['Pad7'], touch: { auto: 'the car drives itself' }, say: 'Go' },
    brake: { keys: ['KeyS', 'ArrowDown'], pad: ['Pad6'], touch: { size: 'mid' }, say: 'Brake' },
  },
  numbers,
  begin, step, bots,
  score: (r) => r.score, keptAs: ({ cars: [me] }) => ({ lap: Math.max(1, me.lap), place: me.place }),
  views: {
    title: { screen: 'title', match: false }, kept: { screen: 'title', kept: { seed: 2, bot: 'able', seconds: 90 } },
    start: { seed: 2, bot: 'able', seconds: 2.6, after: drives },
    street: { seed: 2, bot: 'able', seconds: 30, until: (w) => w.cars[0].i > 178 && w.cars[0].i < 200, after: drives },
    dam: { seed: 2, bot: 'able', seconds: 90, until: (w) => w.cars[0].lap === 1 && w.cars[0].i > 470 && w.cars[0].i < 500, after: drives },
    held: { seed: 3, bot: 'able', seconds: 160, until: (w) => w.cars[0].lap === 2 && w.cars[0].i > 600 && w.cars[0].lamp.wound > 0.5, after: drives },
    night: { seed: 3, bot: 'able', seconds: 200, until: (w) => w.cars[0].lap === 3 && w.cars[0].i > 250 && w.cars[0].i < 700 && Math.abs(w.cars[0].lamp.a) > 0.8, after: drives },
    first: { seed: 2, bot: 'able', seconds: 60, until: (w) => w.cars[0].i > 84 && w.cars[0].lamp.held, after: drives },
    pause: { seed: 2, bot: 'able', seconds: 40, screen: 'pause' },
    over: { screen: 'over', seconds: 300, bot: 'able', seed: 5, after: (app) => { app.overFor = 9; } },
    settings: { screen: 'settings', match: false }, controls: { screen: 'controls', match: false },
  },
  clips: { street: { seconds: 14, bot: 'able', seed: 2 }, night: { seconds: 12, bot: 'able', seed: 3 } },
  heard: {},
  screens: { ...screens, play(ui, pane, app, dt) { screens.play(ui, pane, app, dt); if (app.touching && !app.demo) glass(pane, app); } },
  drawsTouch: true,
  settings: [{ id: 'others', say: 'The others', options: [{ value: 0.92, say: 'Easy' }, { value: 1, say: 'Fair' }, { value: 1.05, say: 'Keen' }], start: 1 }, { id: 'shadows', say: 'Shadows', options: [{ value: true, say: 'On' }, { value: false, say: 'Off' }], start: true }],
  onSetting(id, value, app) { if (id === 'shadows') app.show?.shadows?.(value); },
  dev: [{ say: 'Jump to the last lap', do: (app) => { const w = app.match?.world; if (w) for (const c of w.cars) { while (c.lap < 3) { c.lap++; c.run += COUNT; c.laps.push(55); } } } }],
  page: { ground: '#17171a', ink: '#efe5cf', first: 'Unpacking the photographs', about: 'Race round a drowned village at dusk, steering with the lamp that swings over your car.' },
  onScreen(screen, app) {
    if (screen === 'play') { app.saidUntil = 0; }
    if (screen === 'over' && app.data) { const was = app.store.load('record', 1); app.overFor = 0; app.newRecord = !!app.data.time && (!was || app.data.time < was); if (app.newRecord) app.store.save('record', 1, app.data.time); app.record = app.newRecord ? app.data.time : was; }
  },
  announce, clock,
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
