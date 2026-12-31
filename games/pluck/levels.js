// Ten rooms. A square is one unit, y goes down, and the floor lies at y = h.
//   things: [what, x, y, w, h, 1 solid or 2 a top you can jump up through, more for the picture]
//   flies: [middle x, y, how far each way, how fast]    lamp: the bead on its cord    par: seconds to be quick    few: strings to be thrifty
const S = (k, x, y, w, h, more = {}) => ({ k, x, y, w, h, t: 1, ...more }), T = (k, x, y, w, h = 0.5, more = {}) => ({ k, x, y, w, h, t: 2, ...more });

export const LEVELS = [
  { id: 'cellar', name: 'The Cellar', w: 26, h: 14, start: [2, 14, 1], lamp: [10.6, 1.9], par: 20, few: 10, wall: 'brick', window: [21.5, 2.2, 2.6, 2.2],
    things: [S('crate', 5, 12, 3, 2), S('barrel', 13, 12, 3, 2), T('shelf', 9, 9, 3, 0.5, { on: 'jars' }), T('shelf', 17, 9, 4, 0.5, { on: 'bottles' }), T('shelf', 13, 6, 3, 0.5, { on: 'jars' }), T('shelf', 5, 5, 4, 0.5, { on: 'bottles' })],
    flies: [[10.5, 11.3, 1.1, 0.5, 1.1], [3.8, 3.2, 0.7, 0.4, 0.9], [21.8, 7, 0.9, 0.4, 1]] },
  { id: 'kitchen', name: 'The Kitchen', w: 26, h: 14, start: [6, 14, -1], lamp: [23.4, 3.2], par: 20, few: 9, wall: 'tile', window: [1.4, 2.4, 3.4, 3.4],
    things: [T('stool', 1, 12, 2, 2), T('table', 4, 10, 4, 4, { on: 'bowl' }), S('stove', 11, 11, 6, 3), S('hood', 12, 4, 4, 3), S('sink', 19, 12, 5, 2), T('shelf', 22, 9, 3, 0.5, { on: 'cups' }), T('shelf', 18, 6, 3, 0.5, { on: 'pots' })],
    flames: [{ x: 13.1, y: 11 }, { x: 15.4, y: 11 }], spouts: [{ x: 9.7, y: 0.9, every: 2.3, first: 1.2 }],
    flies: [[14.3, 9, 0.8, 0.3, 1.2], [8.4, 6, 1.6, 0.6, 0.9], [3, 7, 1.4, 0.8, 0.8]] },
  { id: 'parlour', name: 'The Parlour', w: 26, h: 14, start: [19.4, 14, -1], lamp: [12.5, 2.6], par: 16, few: 7, wall: 'damask', window: [21.4, 1.8, 3, 4.4],
    things: [T('stool', 5, 12, 2, 2, { cloth: 1 }), S('hearth', 0, 10, 4, 4), S('sofa', 9, 12, 8, 2), T('frame', 7, 8, 3, 0.5), T('frame', 15, 8, 3, 0.5), S('books', 21, 9, 5, 5)],
    cat: { x: 13, y: 11.1, reach: 4.7 }, spouts: [{ x: 6.2, y: 0.2, every: 2.6, first: 2 }],
    flies: [[12.5, 5.4, 1.6, 0.4, 1], [19.4, 11, 0.8, 1, 0.9], [2, 6.4, 1.2, 0.6, 0.8]] },
  { id: 'bathroom', name: 'The Bathroom', w: 26, h: 14, start: [1.5, 12, 1], lamp: [17.4, 2.2], par: 22, few: 5, wall: 'mint', window: [4.8, 1.6, 2.8, 2.8],
    things: [S('step', 0, 12, 4, 2), S('tub', 6, 11, 8, 3), T('cabinet', 1, 6, 3, 1.8, { on: 'soaps' }), T('rail', 21, 6, 4, 0.4)],
    bubbles: { from: [[8.4, 10.8], [16.4, 12.8], [12.2, 10.8], [19, 12.8], [10.2, 10.8], [17.4, 12.8]], every: 0.95, rise: 1.7, top: 1.2 }, hurts: [{ kind: 'water', x: 4, y: 13.1, w: 2, h: 1 }, { kind: 'water', x: 14, y: 13.1, w: 12, h: 1 }],
    movers: [{ kind: 'path', art: 'duck', x1: 15, y1: 12.3, x2: 23.4, y2: 12.3, w: 1.7, h: 0.6, period: 9 }],
    flies: [[10.4, 4.4, 2, 0.5, 0.9], [2.4, 3.6, 1.2, 0.6, 0.9], [23.4, 9.6, 1.4, 0.5, 1]] },
  { id: 'stairs', name: 'The Stairs', w: 16, h: 19, start: [1.6, 19, 1], lamp: [2, 2.6], par: 20, few: 9, climb: true, wall: 'stripe', window: [12.4, 9.4, 2.4, 3.6],
    things: [T('shelf', 0, 17, 2, 0.5, { on: 'busts' }), S('clock', 5, 12, 2, 7), S('post', 10, 10, 2, 9), T('landing', 0, 6.0, 4, 0.6), T('landing', 13, 6, 3, 0.6)],
    movers: [{ kind: 'swing', art: 'pendulum', px: 8.2, py: 1, long: 7, w: 2.6, amp: 0.62, period: 3.6 }],
    flies: [[8.5, 14.6, 0.7, 1.4, 0.8], [2.5, 12, 1, 1.4, 0.8], [13.8, 3.6, 1.2, 0.5, 0.9]] },
  { id: 'music', name: 'The Music Room', w: 26, h: 14, start: [1, 14, 1], lamp: [18.4, 2.6], par: 18, few: 6, wall: 'rose', window: [22.6, 1.8, 2.6, 4],
    things: [S('piano', 10, 11, 7, 3), T('lid', 11, 7, 5, 4), T('shelf', 3, 9, 4, 0.5, { on: 'busts' }), S('plinth', 20, 12, 3, 2), T('shelf', 7, 4, 3, 0.5, { on: 'busts' })],
    keys: { x: 10, y: 11, w: 7 }, lines: [[2, 12.2, 8.2, 12.2]], cello: true,
    movers: [{ kind: 'tick', art: 'metronome', px: 21.5, py: 12, long: 4.6, w: 1.9, amp: 0.5, period: 2.7 }],
    flies: [[13.5, 5, 2.2, 0.4, 1], [4.6, 5.4, 1.4, 0.5, 0.9], [24.6, 9.2, 0.7, 1.4, 0.8]] },
  { id: 'playroom', name: 'The Playroom', w: 26, h: 14, start: [2, 14, 1], lamp: [23.8, 2.2], par: 22, few: 9, wall: 'stars', window: [2.6, 2, 3, 3],
    things: [S('blocks', 5, 12, 2, 2), T('track', 1, 10, 24, 0.4), T('shelf', 8, 5, 4, 0.5, { on: 'toys' })],
    hurts: [{ kind: 'bricks', x: 8, y: 13.3, w: 18, h: 0.8 }],
    movers: [{ kind: 'path', art: 'train', x1: 1.2, y1: 9, x2: 19.4, y2: 9, w: 5, h: 0.5, period: 11 }, { kind: 'swing', art: 'moon', px: 17, py: 0, long: 6.9, w: 2.5, amp: 0.66, period: 3.8, ph: 1 }],
    flies: [[4.5, 7, 1.6, 0.8, 0.9], [14, 3.4, 1.7, 0.6, 0.9], [23.4, 6.8, 1, 0.7, 0.8]] },
  { id: 'sewing', name: 'The Sewing Room', w: 26, h: 14, start: [1.4, 11, 1], lamp: [4.4, 2.4], par: 15, few: 6, wall: 'gingham', window: [20.4, 1.6, 3, 3.6],
    things: [S('drawers', 0, 11, 4, 3), S('spool', 8, 11, 2, 3), S('machine', 13, 10, 4, 4), S('drawers', 21, 8, 5, 6, { tall: 1 }), T('shelf', 15, 6, 3, 0.5, { on: 'spools' }), T('shelf', 8, 5, 3, 0.5, { on: 'spools' })],
    hurts: [{ kind: 'pins', x: 4, y: 13.2, w: 4, h: 1 }, { kind: 'pins', x: 10, y: 13.2, w: 3, h: 1 }, { kind: 'pins', x: 17, y: 13.2, w: 4, h: 1 }],
    snips: [{ kind: 'path', x1: 5.4, y1: 8.4, x2: 19, y2: 8.4, period: 9, beat: 1.7 }],
    flies: [[11.4, 8.8, 0.7, 0.6, 1.1], [3.4, 7.2, 1.2, 0.5, 0.9], [23.6, 6, 1.3, 0.4, 0.9]] },
  { id: 'attic', name: 'The Attic', w: 26, h: 14, start: [1.4, 11, 1], lamp: [5.4, 3], par: 22, few: 9, wall: 'planks', window: [14.6, 1.8, 3, 3],
    things: [S('trunk', 0, 11, 5, 3), S('trunk', 11, 11, 3, 3, { old: 1 }), T('beam', 17, 9, 4, 0.7), S('boxes', 22, 11, 4, 3), T('beam', 10, 6, 4, 0.7)],
    hurts: [{ kind: 'gap', x: 5, y: 13.2, w: 6, h: 1 }, { kind: 'gap', x: 14, y: 13.2, w: 8, h: 1 }], wind: { period: 2.6, long: 1.9, push: 1, turns: true },
    flies: [[8, 9.4, 1.2, 0.6, 0.9], [23.8, 7, 1.2, 0.9, 0.9], [19, 4.6, 2, 0.5, 1]] },
  { id: 'roof', name: 'The Roof', w: 26, h: 14, start: [1.4, 11, 1], lamp: [24, 2.6], par: 22, few: 8, wall: 'sky', window: null, outside: true,
    things: [S('tiles', 0, 11, 5, 3), S('chimney', 9, 10, 2, 4), S('chimney', 16, 9, 2, 5, { pots: 1 }), S('tower', 21, 6, 5, 8)],
    lines: [[11, 10, 16, 9]], hurts: [{ kind: 'drop', x: 5, y: 13.4, w: 4, h: 1 }, { kind: 'drop', x: 11, y: 13.4, w: 5, h: 1 }, { kind: 'drop', x: 18, y: 13.4, w: 3, h: 1 }],
    movers: [{ kind: 'path', art: 'vane', x1: 11.6, y1: 5.6, x2: 15.6, y2: 5.6, w: 2.4, h: 0.4, period: 5 }],
    spouts: [{ x: 13.4, y: 0, every: 1.7, first: 0.4 }, { x: 7, y: 0, every: 2.2, first: 1 }], wind: { period: 3, long: 1.8, push: 0.8, turns: true, off: 1 },
    flies: [[7, 7.2, 1.6, 0.6, 1], [14, 3, 2.4, 0.5, 1], [19.5, 9, 0.8, 0.8, 0.9]] },
];

const GRIDS = LEVELS.map((L) => {
  const g = new Map(); for (const a of L.things) for (let x = a.x; x < a.x + a.w; x++) for (let y = a.y; y < (a.t === 1 ? a.y + a.h : a.y + 1); y++) if (g.get(`${x},${y}`) !== 1) g.set(`${x},${y}`, a.t);
  const flat = new Uint8Array(L.w * (L.h + 4)); for (const [k, t] of g) { const [x, y] = k.split(',').map(Number); if (x >= 0 && x < L.w && y >= 0 && y < L.h) flat[y * L.w + x] = t; } return flat;
});
/** 0 open, 1 solid, 2 a top. Walls, floor and ceiling are solid; the roof has no ceiling for a while. */
export function tileOf(level, tx, ty) { const L = LEVELS[level]; if (tx < 0 || tx >= L.w || ty >= L.h) return 1; if (ty < 0) return L.outside && ty > -4 ? 0 : 1; return GRIDS[level][ty * L.w + tx]; }
