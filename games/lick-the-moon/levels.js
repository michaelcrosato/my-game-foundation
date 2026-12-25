// The ten levels, as plain data. Units are frogs (the frog is about one wide). x goes right, y goes down, 0 is the water.
// plats: [look, x, y, w, more]   hooks: [look, x, y, more]   Everything runs left to right, so a level's line is its floor.
//   kinds of floor:  solid (has sides), ledge (jump up through), bounce, puff (gives way), and anything with ax/ay/per moves
//   kinds of hook:   hold, sink (goes down while you hang), lift (goes up), zip (flings you past it), once (burns out), and ax/ay/per moves
const S = { solid: 1 };
export const LEVELS = [
  {
    id: 'pond', par: 15, name: 'The pond', what: 'a dandelion', taste: 'Tastes of sneezing.', gravity: 1, end: 108,
    start: [2, -1.2], goal: [101, -5.4, 2],
    // the first lick hangs over grass; every flower after it has a leaf under it, but for one
    plats: [
      ['bank', -8, -1.2, 29, S], ['pad', 23.4, -0.5, 5], ['bank', 30.4, -1.7, 6.4, S],
      ['pad', 38.2, -0.5, 5.6], ['pad', 45.4, -0.5, 5.6], ['pad', 52.6, -0.5, 5.6], ['bank', 60, -1.7, 6, S],
      ['bank', 75.6, -1.7, 5.4, S], ['pad', 85.4, -0.5, 6], ['bank', 95.6, -1.7, 24, S],
    ],
    hooks: [['bud', 16, -7], ['bud', 25.9, -7.4], ['bud', 41.4, -7.6], ['bud', 48.6, -7.8], ['bud', 55.8, -7.8], ['bud', 70.8, -7.6], ['bud', 85, -7.8], ['bud', 92, -7.8]],
    jury: [64.2, -1.7], flies: [[8.6, -4], [20.2, -5.4], [45, -6.4], [70.8, -3], [88.5, -6.4]],
    flowers: [[18.2, -1.2], [31.6, -1.7], [61.2, -1.7], [76.8, -1.7]],
    signs: [[3.4, -1.2, 'move'], [7.8, -1.2, 'jump'], [13.2, -1.2, 'lick']],
  },
  {
    id: 'reeds', par: 18, name: 'The reeds', what: 'an egg', taste: 'Tastes of heron.', gravity: 1, end: 120,
    start: [2, -1.2], goal: [112.6, -9.8, 1.9],
    plats: [
      ['bank', -8, -1.2, 15.5, S], ['lotus', 11.4, -0.5, 3.2, { bounce: 1 }], ['mat', 16.4, -5.4, 5],
      ['mat', 29, -3.6, 5], ['pad', 37, -0.5, 5], ['lotus', 45.8, -0.5, 3.2, { bounce: 1 }], ['lotus', 54, -0.5, 3.2, { bounce: 1 }], ['bank', 60.4, -1.5, 6.4, S],
      ['lotus', 75.6, -0.5, 4.4, { bounce: 1 }], ['mat', 90.4, -4, 6.4], ['lotus', 102, -0.5, 3.4, { bounce: 1 }], ['mat', 106.4, -6.2, 15],
    ],
    hooks: [['cattail', 25, -10], ['cattail', 71.4, -8.2], ['cattail', 79, -10.8], ['cattail', 86.4, -9.6]],
    jury: [65, -1.5], flies: [[13, -6.4], [25, -5], [50.8, -5.8], [79, -6.1], [104, -8.4]],
    flowers: [[30.4, -3.6], [61.2, -1.5], [91.2, -4]],
    birds: [[39.4, -0.5, 2.9, 0], [94, -4, 2.9, 1.2]],
    signs: [],
  },
  {
    id: 'village', par: 18, name: 'The village', what: "somebody's head", taste: 'Tastes of coconut oil.', gravity: 1, end: 102,
    start: [2, -1.5], goal: [96, -6.1, 1.5],
    plats: [
      ['dock', -8, -1.5, 14.5], ['boat', 8.6, -0.8, 3.8, { ax: 1.4, per: 5 }], ['dock', 15, -1.5, 3], ['house', 18, -5.4, 5, S], ['dock', 23, -1.5, 3.2], ['house', 26.2, -9.4, 5.4, S],
      ['house', 45, -7.4, 5, S], ['awning', 54.6, -2.6, 3.6, { bounce: 1 }], ['house', 60.6, -7.4, 4.6, S],
      ['boat', 70.4, -0.8, 3.8, { ax: 1.6, per: 6 }], ['house', 81, -6.4, 4.4, S], ['dock', 88, -3.4, 18],
    ],
    hooks: [['bell', 37.6, -14.4], ['bell', 69.6, -12.8], ['bell', 76.6, -12.2]],
    jury: [63.4, -7.4], flies: [[17, -3.6], [24.6, -7.2], [37.6, -9.4], [57, -8.4], [73, -9.4]],
    flowers: [[15.8, -1.5], [27.6, -9.4], [46.4, -7.4], [82, -6.4]],
    signs: [[14.4, -2.2, 'wall']],
  },
  {
    id: 'market', par: 18, name: 'The night market', what: 'a dumpling', taste: 'Tastes of dumpling. Not bad.', gravity: 1, end: 134,
    start: [2, -1.5], goal: [128, -15.6, 2.1],
    plats: [
      ['dock', -8, -1.5, 15.6], ['stall', 24, -4.4, 5], ['stall', 51, -4.8, 5.4], ['awning', 61.6, -1.8, 3.6, { bounce: 1 }], ['awning', 70, -1.8, 3.6, { bounce: 1 }],
      ['stall', 83, -4.4, 4.6], ['boat', 90.8, -3.4, 3.8, { ax: 1.4, per: 5 }], ['stall', 102, -6.4, 4.6], ['stall', 119.6, -11, 15.4],
    ],
    hooks: [['lantern', 13, -9.2, { sink: 2.4 }], ['lantern', 19.4, -9.6, { sink: 2.4 }], ['lantern', 34, -10.4, { sink: 2.6 }], ['lantern', 40.4, -10.8, { sink: 2.6 }], ['lantern', 46.6, -10.6, { sink: 2.6 }], ['lantern', 77.8, -11.6, { sink: 2.6 }], ['lantern', 97.8, -10, { sink: 2.6 }], ['lantern', 111.4, -13, { sink: 2.6 }], ['lantern', 116.4, -16.2, { sink: 2.6 }]],
    jury: [54.7, -4.8], flies: [[16.2, -6.2], [40.4, -5.8], [67.6, -7], [92.6, -6.4], [111.4, -8]],
    flowers: [[25.4, -4.4], [51.8, -4.8], [84.2, -4.4], [103.4, -6.4]],
    signs: [],
  },
  {
    id: 'bamboo', par: 16, name: 'The bamboo', what: 'a panda', taste: 'Tastes of panda. The panda minds.', gravity: 1, end: 108,
    start: [2, -1.4], goal: [102, -28.6, 2.3], extra: [[43.4, -9.6], [43.6, -18.4], [48, -18.4]],
    plats: [
      ['bank', -8, -1.4, 16, S], ['deck', 20, -6, 4.4], ['deck', 36, -10.4, 6, S], ['pole', 42.4, -19, 1.1, { solid: 1, h: 5.8 }], ['pole', 46.9, -18.4, 1.1, { solid: 1, h: 8.8 }], ['deck', 42, -9.6, 7, S],
      ['deck', 65, -21, 4.6], ['deck', 94.4, -25, 14],
    ],
    hooks: [['shoot', 14, -7, { zip: 1 }], ['shoot', 30, -11.6, { zip: 1 }], ['bud', 53, -24], ['shoot', 60, -23, { zip: 1 }], ['shoot', 74, -26, { zip: 1 }], ['shoot', 81.4, -24.6, { zip: 1 }], ['shoot', 88.6, -27.4, { zip: 1 }]],
    jury: [67.9, -21], flies: [[14, -5], [32.4, -13.6], [44.7, -14.6], [53, -19.6], [81.4, -26.6]],
    flowers: [[21.2, -6], [37.4, -10.4], [65.6, -21]],
    signs: [],
  },
  {
    id: 'mangroves', par: 19, name: 'The mangroves', what: "an owl's eye", taste: 'Tastes of regret.', gravity: 1, end: 115,
    start: [2, -1.4], goal: [108.8, -13.6, 2],
    plats: [
      ['root', -8, -1.4, 15.4, S], ['root', 22.2, -2.4, 6.2, S], ['root', 31, -1.4, 14, S], ['branch', 67, -4.4, 4.6], ['branch', 78.6, -8.4, 5.6], ['branch', 103, -9, 12],
    ],
    hooks: [['firefly', 15.6, -7, { ax: 2.8, per: 5 }], ['bud', 40, -8], ['firefly', 51, -8, { ax: 2.6, ay: 1.4, per: 5 }], ['firefly', 61, -8.8, { ax: 2.6, ay: -1.4, per: 5, ph: 0.5 }], ['firefly', 74.8, -10.4, { ay: 1.8, per: 5 }], ['firefly', 88.4, -14.2, { ax: 2.4, per: 5 }], ['firefly', 96.6, -15.4, { ax: 2, ay: 1.2, per: 4.4, ph: 0.4 }]],
    jury: [70, -4.4], flies: [[15.6, -3.4], [39.8, -3.4], [56, -5.6], [75, -5.4], [92.8, -12.6]],
    flowers: [[23.4, -2.4], [43.8, -1.4], [67.6, -4.4], [79.6, -8.4]],
    spikes: [[37.4, -1.4, 4.8]], pikes: [[56, 6.6, 3, 0], [94, 9, 3.4, 1]],
    signs: [],
  },
  {
    id: 'storm', par: 17, name: 'The storm', what: 'a lighthouse', taste: 'Tastes of hot.', gravity: 1, end: 110,
    start: [2, -2], goal: [104.6, -19.4, 2],
    plats: [
      ['rock', -8, -2, 16, S], ['rock', 32, -3, 6.4, S], ['rock', 45, -11, 5.4, S], ['rock', 77, -9, 5, S], ['rock', 98.4, -15.6, 14, S],
    ],
    hooks: [['kite', 15, -8.6, { ax: 1, ay: 0.7, per: 4 }], ['kite', 24, -9.4, { ax: 1, ay: -0.7, per: 4 }], ['kite', 56.4, -16.6, { ax: 1, ay: 0.7, per: 4 }], ['kite', 64, -17, { ax: 1, ay: -0.7, per: 4 }], ['kite', 71.6, -15.6, { ax: 1, ay: 0.7, per: 4 }], ['kite', 92.6, -20.4, { ax: 1, ay: 0.7, per: 4 }]],
    jury: [80.2, -9], flies: [[19.6, -5.2], [41.8, -10.6], [60.2, -11.4], [71.6, -10.6], [85, -17]],
    flowers: [[33, -3], [46.2, -11], [77.6, -9]],
    winds: [[9, -14, 21, 14, 7, 0], [40.4, -13, 3.4, 13, 0, -62], [84, -18, 3.6, 18, 0, -62]],
    bolts: [[36.2, -3, 3, 0], [60.2, 0, 3, 1.2], [80.6, -9, 3, 0.6]],
    signs: [],
  },
  {
    id: 'clouds', par: 22, name: 'The clouds', what: 'a weather balloon', taste: 'Tastes of rubber.', gravity: 1, end: 125,
    start: [2, -2], goal: [119, -33, 2.3],
    plats: [
      ['cloud', -8, -2, 15.6], ['puff', 11.4, -3.4, 3.8, { puff: 1 }], ['puff', 18.8, -5, 3.8, { puff: 1 }], ['cloud', 26.4, -6.6, 4.4], ['goose', 34.4, -7.6, 3.6, { ax: 1.8, per: 6 }],
      ['cloud', 48.2, -12.2, 5.8], ['puff', 57.4, -14, 4.6, { puff: 1 }], ['puff', 69.8, -18.4, 5, { puff: 1 }], ['goose', 78, -20.8, 3.6, { ay: 2, per: 5 }], ['cloud', 92, -25, 5],
      ['bouncy', 101.8, -23.6, 3.8, { bounce: 1 }], ['cloud', 109.4, -28.2, 16],
    ],
    hooks: [['balloon', 43.6, -12.6, { sink: -3 }], ['balloon', 65, -19.6, { sink: -3 }], ['balloon', 86.6, -26, { sink: -3 }]],
    jury: [95.3, -25], flies: [[17, -7.4], [36, -10.4], [43.6, -17.8], [72.4, -22.8], [104.4, -30]],
    flowers: [[27.6, -6.6], [49.2, -12.2], [92.6, -25]],
    signs: [],
  },
  {
    id: 'stars', par: 14, name: 'The stars', what: 'an astronaut', taste: 'Tastes of glass cleaner.', gravity: 0.72, end: 124,
    start: [2, -2], goal: [118.6, -19, 1.9],
    plats: [
      ['moonrock', -4, -2, 11, S], ['moonrock', 38, -6.4, 4.6, S], ['moonrock', 80.4, -11.6, 4.6, S], ['panel', 112, -15, 14],
    ],
    hooks: [['star', 11.6, -8, { once: 1 }], ['star', 18.4, -10, { once: 1 }], ['star', 25.4, -9.4, { once: 1 }], ['star', 32.4, -11.8, { once: 1 }], ['comet', 47.4, -11.6, { zip: 1 }], ['comet', 55, -10.6, { zip: 1 }], ['star', 62.6, -15, { once: 1 }], ['star', 69.4, -17.6, { once: 1 }], ['star', 76, -16.6, { once: 1 }], ['star', 89.6, -17.6, { once: 1 }], ['star', 96.4, -20.4, { once: 1 }], ['star', 103, -19, { once: 1 }], ['comet', 108.6, -18, { zip: 1 }]],
    jury: [83.3, -11.6], flies: [[18.4, -5], [32.4, -6.8], [51, -13], [69.4, -12.6], [96.4, -15.4]],
    flowers: [[39, -6.4], [81, -11.6]],
    signs: [],
  },
  {
    id: 'moon', par: 22, name: 'The moon', what: 'the moon', taste: 'Tastes a bit like dumpling.', gravity: 0.62, end: 148,
    start: [2, -2], goal: [134, -46, 11], extra: [[82.2, -21], [82.4, -30], [87, -30]],
    plats: [
      ['moonrock', -4, -2, 11, S], ['puffrock', 12.4, -4.2, 3.6, { puff: 1 }], ['puffrock', 21, -6.6, 3.6, { puff: 1 }], ['moonrock', 42.4, -14, 5, S], ['bouncy', 69, -17.4, 3.6, { bounce: 1 }], ['moonrock', 74.6, -22, 5.4, S],
      ['moonrock', 80, -21, 7.4, S], ['spire', 81, -30.4, 1.2, { solid: 1, h: 6.6 }], ['spire', 85.8, -30, 1.2, { solid: 1, h: 9 }], ['puffrock', 107.6, -36, 3.6, { puff: 1 }],
    ],
    hooks: [['star', 29, -12.4, { once: 1 }], ['comet', 36.4, -14.6, { zip: 1 }], ['firefly', 53, -20, { ax: 2, ay: 1.6, per: 5 }], ['star', 62, -21.6, { once: 1 }], ['star', 93, -35.6, { once: 1 }], ['star', 100.4, -37.4, { once: 1 }], ['comet', 115, -40.4, { zip: 1 }]],
    jury: [45.7, -14], flies: [[22.8, -9.6], [36.4, -12.4], [53, -15.4], [84, -28], [100.4, -32.6]],
    flowers: [[43, -14], [75.8, -22]],
    signs: [],
  },
];
/** The floor's line from left to right: how high a level is at any x. The camera, the drop that counts as a fall, and the robots read it. */
for (const l of LEVELS) {
  l.plats = l.plats.map(([look, x, y, w, o]) => ({ look, x, y, w, h: o?.h ?? (!o?.solid ? 0.6 : { moonrock: 2.4, deck: 1 }[look] ?? 8 - y), ...o, solid: !!o?.solid }));
  l.hooks = l.hooks.map(([look, x, y, o]) => ({ look, x, y, ...o }));
  const tops = l.plats.filter((p) => !['pole', 'spire'].includes(p.look));
  l.line = tops.flatMap((p) => [[p.x, p.y], [p.x + p.w, p.y]]).concat(l.extra ?? []).sort((a, b) => a[0] - b[0]);
}
export const lineAt = (l, x) => { const p = l.line; if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = [p[i - 1], p[i]], k = (x - a[0]) / Math.max(0.01, b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return p.at(-1)[1]; };
