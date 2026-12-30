// Do the Splits: what it is made of. rules.js knows nothing of the page; show.js draws it and decides nothing.
import { begin, step } from './rules.js';
import { bots } from './robots.js';
import { screens, tally, keep, hud } from './screens.js';
const SIDE = (left, right) => ({ left: [left], right: [right] });

export default {
  id: 'do-the-splits', title: 'Do the Splits',
  stage: 'three',
  seats: { most: 1, fill: 6, rivals: 'rival' },
  lasts: 240, linger: 2.6, goesOn: true,
  options: { level: 0, feet: 'two', learn: false }, keeps: false,     // a race is two minutes, and nobody wants the middle of one tomorrow
  optionsFor: (app) => ({ feet: app.touching ? 'two' : app.settings.feet, learn: tally.squeezes < 12 }),
  actions: {
    left: { kind: 'stick', keys: SIDE('KeyA', 'KeyD'), pad: 'left', touch: 'stick', say: 'Left foot' },
    right: { kind: 'stick', keys: SIDE('ArrowLeft', 'ArrowRight'), pad: 'right', touch: 'stick', touchSide: 'right', say: 'Right foot' },
    splits: { keys: ['Space'], pad: ['Pad0'], touch: { by: 'right' }, say: 'Splits with one hand' },
  },
  numbers: {
    course: { v: 3500, min: 1000, max: 6000, step: 100, say: 'Length of the park' },
    wait: 3.0, beat: 0.857,                                 // the count is two beats of the music each
    cruise: { v: 24.5, min: 12, max: 45, say: 'Wind speed' },
    pull: { v: 13, min: 4, max: 40, say: 'Pull of the wind' },
    squall: { v: 6.5, min: 0, max: 15, say: 'Shove for the last' },
    ease: { v: 0.5, min: 0.1, max: 2, say: 'How soon a spit fades' },
    drag: { v: 0.2, min: 0, max: 0.6, say: 'Drag of the splits' },
    kick: { v: 8, min: 2, max: 20, say: 'Strength of a spit' },
    chain: { v: 0.055, min: 0, max: 0.2, say: 'More for each in a row' },
    lunge: { v: 8, min: 0, max: 25, say: 'Lunge at a racer' },
    most: { v: 54, min: 30, max: 90, say: 'Top speed' },
    wide: { v: 3.7, min: 2, max: 6, say: 'Width of the splits' },
    open: { v: 330, min: 60, max: 900, say: 'Feet open' }, shut: { v: 620, min: 60, max: 1500, say: 'Feet shut' },
    step: { v: 13, min: 5, max: 30, say: 'Sideways' }, quick: { v: 85, min: 20, max: 200, say: 'Sideways bite' },
    swing: { v: 0.3, min: 0, max: 1, say: 'Swing out in a bend' },
    draw: { v: 2.6, min: 0, max: 8, say: 'Pull toward a post' }, slack: { v: 0.28, min: 0, max: 1, say: 'Forgiveness, width' },
    moment: { v: 0.15, min: 0.04, max: 0.4, say: 'Forgiveness, time' }, grace: { v: 0.17, min: 0.05, max: 0.4, say: 'How late still counts' },
  },
  begin, step, bots, score: (r) => r.score ?? 0,
  views: {
    title: { screen: 'title', match: false },
    start: { seed: 7, bot: 'able', seconds: 4.4 },
    splits: { seed: 7, bot: 'able', seconds: 70, until: (w) => w.clock > 9 && w.boats[0].on >= 0 && w.boats[0].gap > 3.3 },
    busy: { seed: 21, bot: 'able', seconds: 46, options: { level: 3 } },
    island: { seed: 7, bot: 'able', seconds: 200, until: (w) => { const p = w.course.parts.find((q) => q.name === 'island'); return p && w.boats[0].s > p.s + 18; } },
    slots: { seed: 21, bot: 'able', seconds: 200, until: (w) => { const p = w.course.parts.find((q) => q.name === 'slots'); return p && w.boats[0].s > p.s - 6; } },
    hop: { seed: 21, bot: 'able', seconds: 200, until: (w) => { const p = w.course.parts.find((q) => q.name === 'hop'); return p && w.boats[0].s > p.s + 58; } },
    orchard: { seed: 21, bot: 'able', seconds: 200, until: (w) => { const p = w.course.parts.find((q) => q.name === 'orchard'); return p && w.boats[0].s > p.s + 6; } },
    threat: { seed: 7, bot: 'clumsy', seconds: 150, options: { level: 9 }, until: (w) => w.clock > 6 && w.boats[0].threat >= 0 && w.boats[w.boats[0].threat].foe === 0 },
    beach: { seed: 7, bot: 'able', seconds: 200, until: (w) => w.boats[0].s > w.course.long - 60 },
    over: { screen: 'over', seed: 7, seconds: 240, bot: 'able' },
  },
  clips: { pack: { seed: 11, bot: 'able', seconds: 11 }, posts: { seed: 7, bot: 'able', seconds: 10, options: { level: 6 }, set(w) { w.go = 0.5; w.boats.forEach((b, i) => { b.s = 900 - i * 7; b.v = 28; }); } } },
  // the show plays these itself: how loud depends on who it happened to and how near they are
  heard: Object.fromEntries('count go wide over missed spit brush bonk side jump land astride nip burst rub home'.split(' ').map((k) => [k, null])),
  settings: [{ id: 'feet', say: 'Feet', options: [{ value: 'two', say: 'One for each hand' }, { value: 'one', say: 'Both on the left' }], start: 'two', show: (kinds, app) => !app.touching }],
  page: { ground: '#4c6f84', ink: '#f4f8f8', first: 'Blowing up the park', about: 'A race for tube dancers across a bay in a squall. Whatever you squeeze between your feet spits you forward.' },
  hides: ['flashes', 'flipped', 'assists'],                 // nothing flashes; a left foot can't change sides; no touch help is needed
  dev: [{ say: 'Skip to the beach', do: (app) => { for (const b of app.match?.world.boats ?? []) b.s += Math.max(0, app.match.world.course.long - 260 - app.match.world.boats[0].s); app.resume(); } }],
  drawsTouch: true, screens,
  onScreen(screen, app) {
    hud.shown = 0; hud.quiet = false; if (screen === 'title' && !tally.read) { Object.assign(tally, app.store.load('tally', 1) ?? {}); tally.read = true; }
    if (screen === 'over') keep(app, app.data);
  },
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
