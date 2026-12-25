// A game with one fault of each kind that tools/check.mjs finds by playing, by looking or by pressing, so that it can be asked whether it still does.
export default {
  id: 'faulty', title: 'Faulty', stage: 'flat', lasts: 10, options: { level: 0 }, tries: [{ level: 1 }, { level: 2 }],
  actions: { go: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Go' } },
  begin: ({ options }) => ({ x: 0, level: options.level }),
  step(w, { seats, t, end }) { w.x += seats[0].down('go') ? 1 : 0; if (w.level === 1) w.x = NaN; if (w.level === 3) throw new Error('a rule that breaks'); if (w.level !== 2 && t > 5) end({ won: w.x > 100, score: w.x }); },
  bots: { able: () => ({ go: 1 }), idle: () => ({}), clumsy: () => ({}), without: () => ({ go: 1 }) },
  views: { first: { seconds: 1, bot: 'able' }, second: { seconds: 2, bot: 'able' }, broken: { seconds: 3, bot: 'able' } },
  clips: { one: { seconds: 3, bot: 'able' } },
  heard: { go: 'go' },
  screens: { play(ui, pane, app) { pane.text('Words that leave', pane.w - 30, 100); if (app.match?.ctx.t > 2.9) throw new Error('a picture that breaks'); } },
  async show(app, stage) { return { draw() { const c = stage.begin(); c.fillStyle = '#456'; c.fillRect(0, 0, stage.w, stage.h); } }; },
};
