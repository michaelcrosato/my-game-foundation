// A coin every second. The show counts them from events and forgets, when a play is taken up again, that there were some: the check has to
// see it. Its title offers the play that was left, but lets the focus begin on Start, where a press loses it.
let coins = 0;
export default {
  id: 'tally', title: 'Tally', stage: 'flat', lasts: 40,
  actions: { go: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Go' } },
  begin: () => ({ coins: 0 }),
  step(w, { tick, seats, say, end }) { if (tick % 60 === 59 && seats[0].down('go')) { w.coins++; say('coin'); } if (tick > 1800) end({ won: w.coins > 20, score: w.coins }); },
  bots: { able: () => ({ go: 1 }), idle: () => ({}), clumsy: () => ({}), without: () => ({}) },
  views: { play: { seconds: 12, bot: 'able' }, kept: { screen: 'title', kept: { seconds: 12, bot: 'able' } } },
  heard: { coin: null },
  screens: {
    title(ui, pane, app) { ui.begin('title', { first: 'play' }); if (app.kept && ui.item('goon', 40, 100, 300, 60).pick) app.goOn(); if (ui.item('play', 40, 200, 300, 60).pick) app.play(); },
    play(ui, pane) { pane.text(`${coins} coins`, 40, 100); },
  },
  async show(app, stage) { return { begin() { coins = 0; }, on: { coin() { coins++; } }, draw() { stage.begin(); } }; },
};
