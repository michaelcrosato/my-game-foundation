// Posts come at you along a rope and each has to be hopped in time. On level 0 there is time to spare; on level 1 there is
// hardly any, and a miss costs three seconds. The able robot never misses either: only a person's hands can tell the levels apart.
export default {
  id: 'posts', title: 'Posts', stage: 'flat', lasts: 60, options: { level: 0 }, tries: [{ level: 1 }], seats: { most: 2, together: true }, goesOn: true, linger: 1,
  actions: { hop: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Hop' } },
  begin: ({ options, rng }) => ({ x: 0, down: 0, falls: 0, rain: 0, room: options.level ? 0.05 : 0.5, posts: Array.from({ length: 8 }, (_, i) => i * 1.5 + 2 + rng() * 0.5) }),
  step(w, { seats, dt, end }) {
    if (!w.posts.length) { w.rain += dt; end({ won: true, falls: w.falls }); return; }
    if (w.down > 0) { w.down -= dt; return; }
    w.x += dt;
    const near = Math.abs(w.posts[0] - w.x) < w.room;
    if (near && seats.some((s) => s.pressed('hop'))) w.posts.shift(); else if (w.x > w.posts[0] + w.room) { w.falls++; w.down = 2; w.x = w.posts[0] - 1; }
  },
  bots: { able: (w) => ({ hop: w.posts[0] - w.x < 0.02 && w.down <= 0 ? 1 : 0 }), idle: () => ({}) },
  views: { rain: { seconds: 60, bot: 'able', later: 3 }, end: { seconds: 60, bot: 'able' } },
  async show(app, stage) { return { draw() { stage.begin(); } }; },
};
