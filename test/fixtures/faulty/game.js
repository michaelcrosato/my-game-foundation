// A game with one fault of each kind that tools/check.mjs finds by playing, by looking or by pressing, so that it can be asked whether it still does.
export default {
  id: 'faulty', title: 'Faulty', stage: 'flat', lasts: 10, options: { level: 0 }, tries: [{ level: 1 }, { level: 2 }],
  actions: { go: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Go' } },
  begin: ({ options }) => { const post = { n: 0 }; return { x: 0, level: options.level, post, posts: [post] }; },   // one post in two places: two posts, once it has been saved
  step(w, { seats, t, end }) { w.post.n++; w.x += seats[0].down('go') ? 1 : 0; if (w.level === 1) w.x = NaN; if (w.level === 3) throw new Error('a rule that breaks'); if (w.level !== 2 && t > 5) end({ won: w.x > 100, score: w.x }); },
  bots: { able: () => ({ go: 1 }), idle: () => ({}), clumsy: () => ({}), without: () => ({ go: 1 }) },
  views: { first: { seconds: 1, bot: 'able' }, second: { seconds: 2, bot: 'able' }, broken: { seconds: 3, bot: 'able' } },
  clips: { one: { seconds: 3, bot: 'able' } },
  heard: { go: 'go' },
  screens: { title(ui, pane, app) { ui.begin('title'); const it = ui.item('start', 40, 100, 300, 60); pane.text('Start', 50, 140); if (it.pick) app.play(); },
    play(ui, pane, app) { pane.text('Words that leave', pane.w - 30, 100); if (app.match?.ctx.t > 2.9) throw new Error('a picture that breaks'); } },
  async show(app, stage) { return { draw() { const c = stage.begin(); c.fillStyle = '#456'; c.fillRect(0, 0, stage.w, stage.h); } }; },
};
