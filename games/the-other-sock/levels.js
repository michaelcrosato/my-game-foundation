// Ten yards of one town, from first light on a Monday to first light on a Tuesday. 28 squares wide, 16 high, y goes down.
// blocks [x, y, w, h, kind]   solid.     ledges [x, y, w, kind]   you jump up through them
// lines [x1, y, x2, 'what hangs there']   washing lines: they give under you, and throw you if you jump at once
// awnings [x, y, w]   vents [x, w, top, bottom, kind]   wires [x1, y1, x2, y2]   cacti [x, y]   cats [x1, x2, y, asleep]
// moths [x1, y1, x2, y2, seconds]   doves [cx, cy, rx, ry, seconds]   boats [x1, x2, y, w, seconds, sail]   gust { every, long, power }
export const W = 28, H = 16;
export const WASH = { sheet: [2.7, 2.05], towel: [1.2, 1.6], shirt: [1.7, 1.45], pants: [1.25, 1.7], dress: [1.6, 1.9], pillow: [1.35, 1], vest: [1.15, 1.25], apron: [1.25, 1.5], drawers: [1.35, 1.1], nappy: [0.95, 0.75], bride: [3, 3.3], cloth: [3.4, 1.5], gown: [1.5, 2] };

export const LEVELS = [
  {
    id: 'six', name: 'Monday, six o\'clock', light: 'dawn', start: [2, 14], twin: [25.6, 4],
    blocks: [[0, 14, 28, 2, 'street'], [18, 13, 6, 1, 'crate'], [19, 12, 4, 1, 'crate'], [20, 11, 2, 1, 'crate']],
    ledges: [[13, 9, 5, 'balcony'], [0, 7, 4, 'balcony'], [17, 6, 3, 'sill'], [22, 4, 6, 'balcony']],
    lines: [[4.6, 11.7, 11.6, 'sheet sheet'], [4.4, 9, 13, 'shirt pants drawers'], [4, 7, 15.4, 'pillow sheet vest']],
    say: [{ x: 8, y: 15.3, act: 'move', words: 'Run into the washing', till: 'pink' }, { x: 18, y: 15.3, act: 'jump', words: 'Jump', till: 'jump' }, { x: 9.4, y: 2.9, act: 'jump', words: 'Jump as you land: higher', till: 'spring' }],
    windows: [[14.6, 7, 'gran'], [7.4, 4.6, null], [24, 9.2, 'boy'], [19, 8.6, null], [10.4, 4.6, null], [1, 10.2, 'man']],
  },
  {
    id: 'bread', name: 'Fresh bread', light: 'morning', start: [1.6, 14], twin: [2.2, 3],
    blocks: [[0, 14, 28, 2, 'street'], [23, 13, 2, 1, 'crate']],
    ledges: [[10, 8, 4, 'balcony'], [19, 5, 5, 'balcony'], [0, 3, 6, 'balcony']],
    awnings: [[5, 12, 4], [15, 9, 4]],
    lines: [[17, 11.7, 22.6, 'apron cloth'], [7.5, 5, 19, 'apron shirt towel'], [24, 8, 27.8, 'nappy nappy']],
    doves: [[12.5, 2.6, 3.4, 0.7, 6]],
    say: [{ x: 7, y: 15.3, act: 'jump', words: 'Hold it for a high bounce', till: 'high' }],
    windows: [[11, 6, 'baker'], [21, 3, 'gran'], [2, 6.6, 'girl'], [24.6, 5, null], [2, 10, null], [7, 8, null]],
  },
  {
    id: 'steam', name: 'The wash house', light: 'day', start: [1.8, 9], twin: [25.6, 4], water: true,
    blocks: [[0, 9, 5, 7, 'house'], [23, 11, 5, 5, 'house'], [8, 14, 3, 2, 'chimney'], [17, 14, 3, 2, 'chimney']],
    ledges: [[12, 6, 4, 'balcony'], [22, 4, 6, 'balcony']],
    vents: [[8, 3, 4.5, 14, 'steam'], [17, 3, 2, 14, 'steam']],
    lines: [[11.6, 10, 16.4, 'towel towel'], [5, 9, 7.6, 'vest'], [20.2, 11, 23, 'drawers'], [16, 3, 22, 'nappy pillow nappy']],
    more: [[24, 8.9, 'towel'], [26, 8.9, 'towel'], [13.1, 7.3, 'sheet']],
    say: [{ x: 2.6, y: 11.4, act: 'jump', words: 'Hold it in the air: puff up', till: 'puff' }],
    windows: [[13.5, 3.6, 'gran'], [24.4, 6.4, 'man'], [1.4, 5.4, null], [5.4, 4.2, null], [20.6, 7, null]],
  },
  {
    id: 'siesta', name: 'Siesta', light: 'noon', start: [1.4, 4], twin: [26, 9],
    blocks: [[0, 14, 28, 2, 'street'], [24, 9, 4, 7, 'house'], [20, 13, 3, 1, 'crate']],
    ledges: [[0, 4, 4, 'balcony'], [15, 9, 6, 'balcony']],
    wires: [[3.4, 1.8, 15, 6.6], [21, 6, 6, 11.2]],
    cacti: [[9, 14], [13, 14]],
    cats: [[20.4, 22.6, 13, true]],
    lines: [[7, 7, 14.6, 'shirt pants'], [14.4, 11.7, 19.8, 'sheet towel'], [2.4, 11.7, 7.4, 'apron vest']],
    more: [[25.4, 6.2, 'gown']],
    pots: [[1, 14], [17.4, 9], [19.8, 9]],
    say: [{ x: 2.4, y: 6, act: 'jump', words: 'Your peg grabs the wire', till: 'zip' }],
    windows: [[8.6, 2.2, 'sleeper'], [18, 6.8, null], [2.2, 9.6, 'sleeper'], [25.4, 4.6, null], [12, 2.2, null], [21.6, 2.8, 'girl']],
  },
  {
    id: 'fountain', name: 'The fountain', light: 'late', start: [1.8, 14], twin: [25.4, 5],
    blocks: [[0, 14, 28, 2, 'street'], [11, 13, 6, 1, 'basin']],
    ledges: [[2, 8, 4, 'balcony'], [22, 5, 6, 'balcony']],
    vents: [[13, 2, 6.2, 13, 'jet']],
    lines: [[3.4, 11.7, 10.4, 'shirt sheet'], [17.6, 11.7, 26.6, 'sheet dress sheet'], [6, 8, 12, 'towel pants'], [16, 8, 21.4, 'vest pillow'], [4.4, 3.4, 12.6, 'nappy drawers nappy']],
    cacti: [[20, 14], [24, 14]],
    pots: [[3, 8]],
    say: [{ x: 14, y: 15.3, act: 'jump', words: 'Get soaked. Your colour runs', till: 'soaked' }],
    windows: [[3, 5.4, 'gran'], [24, 7.6, 'girl'], [9, 5.8, null], [18.4, 4.2, 'man']],
  },
  {
    id: 'harbour', name: 'Harbour wind', light: 'gold', start: [1.6, 11], twin: [2, 4], water: true,
    blocks: [[0, 11, 4, 5, 'pier'], [24, 11, 4, 5, 'pier'], [13, 11, 2, 5, 'post']],
    ledges: [[17, 9, 3, 'sill'], [22, 7, 6, 'balcony'], [0, 4, 4, 'balcony']],
    boats: [[4.4, 8, 13, 4.4, 7, true], [15.4, 19, 13, 4.6, 8, true]],
    lines: [[9.4, 6, 17, 'shirt sheet shirt'], [4, 4, 7.6, 'pillow'], [24.2, 9.2, 27.8, 'pillow']],
    more: [[25, 4.4, 'gown']],
    doves: [[16, 3.4, 3.6, 0.8, 6]],
    gust: { every: 5, long: 2, power: 7.5 },
    say: [{ x: 2.8, y: 13.2, act: 'jump', words: 'Puff up in the wind', till: 'blown' }],
    windows: [[1.4, 7.6, 'man'], [23.2, 4.4, 'girl'], [1.4, 1.4, null]],
  },
  {
    id: 'roofs', name: 'Cats of the seven roofs', light: 'sunset', start: [1.4, 11], twin: [2.4, 4], water: false,
    blocks: [[0, 11, 5, 5, 'roof'], [7, 9, 7, 7, 'roof'], [16, 11, 5, 5, 'roof'], [23, 8, 5, 8, 'roof']],
    ledges: [[0, 4, 5, 'balcony'], [18, 7, 3, 'sill']],
    cats: [[8.4, 13, 9, false], [17, 20.4, 11, false], [24, 27.2, 8, false]],
    lines: [[7, 4.6, 17.4, 'shirt gown sheet'], [14, 9, 16, 'nappy']],
    more: [[17.3, 8.2, 'vest'], [19.2, 8.2, 'vest']],
    say: [{ x: 10.5, y: 12.4, act: 'jump', words: 'A cat is a cushion, from above', till: 'cat' }],
    windows: [[2, 7, 'gran']],
  },
  {
    id: 'lamps', name: 'Lamps lit', light: 'dusk', start: [1.4, 14], twin: [14, 2],
    blocks: [[0, 14, 9, 2, 'street'], [19, 14, 9, 2, 'street'], [9, 15, 10, 1, 'street'], [12, 12, 4, 4, 'crate']],
    ledges: [[1, 9, 4, 'balcony'], [22, 8, 5, 'balcony'], [11, 2, 6, 'balcony'], [4, 5, 3, 'sill']],
    awnings: [[6, 11.99, 3], [18, 11.99, 3]],
    moths: [[6, 9, 11, 7, 4], [17, 9.5, 21, 7, 4.4], [8, 4.4, 12, 5.8, 3.6], [16, 4.6, 21, 3.4, 5]],
    lines: [[8.4, 9, 11.8, 'towel'], [16.2, 9, 21.4, 'shirt pants'], [7.4, 5, 21, 'pillow sheet dress sheet pillow']],
    cacti: [[10, 15], [17, 15]],
    lamps: [[8.6, 7.4], [19, 7.8], [10, 4], [18.4, 3.2]],
    say: [{ x: 4.4, y: 15.3, act: 'jump', words: 'Moths bite. Land on them', till: 'moth' }],
    windows: [[2, 6.4, 'gran'], [23.6, 5.4, 'boy'], [23.6, 11, 'man'], [13.2, 9, null]],
  },
  {
    id: 'bride', name: 'The night before the wedding', light: 'night', start: [26.4, 14], twin: [2.2, 3],
    blocks: [[0, 14, 28, 2, 'street'], [0, 10, 3, 6, 'house'], [14, 13, 4, 1, 'basin']],
    ledges: [[22, 11, 4, 'balcony'], [24, 8, 4, 'balcony'], [0, 3, 6, 'balcony'], [4, 7, 4, 'sill']],
    awnings: [[19, 12, 3], [8, 9.99, 3]],
    vents: [[15, 2, 8.4, 13, 'jet']],
    wires: [[23.8, 4.8, 12, 7.8]],
    cats: [[4, 12.4, 14, false]],
    moths: [[17, 8.6, 21, 6.4, 4], [5, 5.6, 8.4, 4.4, 4]],
    lines: [[8.4, 5.4, 20, 'gown bride gown'], [6.8, 11.7, 13.2, 'cloth towel']],
    more: [[25.2, 9, 'shirt'], [0.8, 7.9, 'vest']],
    lamps: [[19, 6.6], [6.6, 4.2]],
    cacti: [[19, 14]],
    say: [],
    windows: [[13.4, 2, 'bride'], [26, 5.4, 'gran'], [1.4, 5.5, 'man'], [21.9, 8.9, 'boy'], [4.6, 9.4, null]],
  },
  {
    id: 'wind', name: 'The wind lets go', light: 'first', start: [1.6, 14], twin: [6.4, 9],
    chase: [[6.4, 9], [24.6, 11], [14, 6], [25.4, 4], [3, 4], [14, 2]],
    blocks: [[0, 14, 7, 2, 'roof'], [10, 13, 8, 3, 'roof'], [21, 14, 7, 2, 'roof']],
    ledges: [[4, 9, 4, 'balcony'], [22, 11, 5, 'balcony'], [12, 6, 4, 'balcony'], [23, 4, 5, 'balcony'], [0, 4, 5, 'balcony'], [12, 2, 4, 'sill']],
    awnings: [[18, 12, 3]],
    vents: [[7, 3, 5, 15, 'steam'], [18, 3, 2.4, 11, 'steam']],
    lines: [[8.4, 9, 18, 'sheet dress sheet'], [16, 6, 22.6, 'shirt pants'], [5, 4, 11.8, 'towel shirt']],
    doves: [[14, 11, 3, 0.6, 5]],
    gust: { every: 6, long: 1.6, power: 5 },
    say: [],
    windows: [[1.9, 6.7, 'gran'], [26, 6.8, 'boy'], [14, 4.1, 'baker'], [24.4, 8.9, 'girl'], [3, 11.8, 'man']],
  },
];

const made = new Map();
/** What a level is for the rules: which squares are solid, and where all the washing hangs. */
export function yard(i) {
  if (made.has(i)) return made.get(i);
  const L = LEVELS[i], grid = new Uint8Array(W * H);
  for (const [x, y, w] of L.ledges ?? []) for (let a = 0; a < w; a++) grid[y * W + x + a] = 2;
  for (const [x, y, w, h] of L.blocks) for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (y + b < H) grid[(y + b) * W + x + a] = 1;
  const solid = (tx, ty) => (tx < 0 || tx >= W ? (ty < H ? 1 : 0) : ty < 0 || ty >= H ? 0 : grid[ty * W + tx]);
  const whites = [], put = (kind, x, y, more) => whites.push({ kind, x, y, w: WASH[kind][0], h: WASH[kind][1], pink: 0, ...more });
  (L.lines ?? []).forEach(([a, y, b, what], line) => { const items = what.split(' '), full = items.reduce((s, k) => s + WASH[k][0], 0), gap = (b - a - full) / (items.length + 1); let x = a + gap; for (const k of items) { put(k, x, y, { line }); x += WASH[k][0] + gap; } });
  for (const [x, y, kind] of L.more ?? []) put(kind, x, y, { line: -1 });
  (L.awnings ?? []).forEach(([x, y, w], awning) => whites.push({ kind: 'awning', x, y, w, h: 0.5, pink: 0, awning }));
  (L.boats ?? []).forEach(([x, , y, w], boat) => whites.push({ kind: 'sail', x: x + w * 0.42, y: y - 4.6, w: 1.7, h: 3.7, dx: w * 0.42, pink: 0, boat }));
  (L.cats ?? []).forEach(([x, , y], cat) => whites.push({ kind: 'cat', x, y: y - 0.9, w: 1, h: 0.9, pink: 0, cat }));
  (L.doves ?? []).forEach((d, dove) => whites.push({ kind: 'dove', x: d[0], y: d[1], w: 0.9, h: 0.6, pink: 0, dove }));
  const out = { L, solid, whites }; made.set(i, out); return out;
}
export const TOTAL = LEVELS.reduce((s, _, i) => s + yard(i).whites.length, 0);
