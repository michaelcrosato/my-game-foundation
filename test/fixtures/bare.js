// The smallest thing the base will run: a dot that moves, jumps, fires and can be hurt. Used by the base's own tests.
export default {
  id: 'bare', title: 'Bare', stage: 'flat', seats: { most: 4 },
  actions: {
    move: { kind: 'stick', keys: 'WASD', keys2: 'Arrows', pad: 'left', touch: 'stick', say: 'Move' },
    look: { kind: 'look', mouse: true, pad: 'right', touch: 'drag', say: 'Look' },
    jump: { keys: ['Space'], keys2: ['ShiftRight'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Jump' },
    fire: { keys: ['Mouse0', 'KeyF'], pad: ['Pad7'], touch: { size: 'mid' }, say: 'Fire' },
    talk: { keys: ['KeyT'], pad: ['Pad3'], touch: { offered: true }, say: 'Talk' },
    duck: { keys: ['KeyC'], pad: ['Pad1'], touch: { swipe: 'down' }, say: 'Duck' },
  },
  numbers: { speed: { v: 2, min: 1, max: 5, say: 'Speed' }, lives: 3 },
  begin({ count, rng }) { return { who: Array.from({ length: count }, () => ({ x: rng.range(-1, 1), y: 0, jumps: 0, shots: 0, turn: 0, held: 0, ducks: 0 })), foe: 0 }; },
  step(w, { seats, n, dt, say, end, rng }) {
    seats.forEach((s, i) => {
      const p = w.who[i], m = s.stick('move');
      p.x += m.x * n.speed * dt; p.y += m.y * n.speed * dt; p.turn += s.look('look').x;
      if (s.pressed('jump')) { p.jumps++; say('jump', { seat: i }); }
      if (s.pressed('fire')) { p.shots++; say('fire'); }
      if (s.pressed('duck')) p.ducks++;
      p.held = s.held('jump');
    });
    w.foe += rng() * 0.01;
    if (w.who[0].shots >= 20) end({ won: true });
  },
  bots: { able: () => ({ move: [1, 0], fire: Math.floor(Math.random() * 0) }), idle: () => ({}) },
  views: { start: { seconds: 1, bot: 'able' } },
  clips: { one: { seconds: 2, bot: 'able' }, two: { seconds: 1, bot: 'idle' } },
  async show(app, stage) {
    return { on: {}, draw(w) { const c = stage.begin(); c.fillStyle = '#777'; c.fillRect(0, 0, stage.w, stage.h); if (w) w.who.forEach((p) => { c.fillStyle = '#fff'; c.fillRect(stage.w / 2 + p.x * 60, stage.h / 2 + p.y * 60, 12, 12); }); } };
  },
};
