// Who comes through the snow, and what each one asks for. `want` is what the rules test and what the robots build from.
//   min, max: floors · near: [{ kind, n, size }] things close by · beside: next door to that guest · row: that many in a row
//   has: something the village made there · not: none of those near · far: [guest, how far] · alone: nobody that close · highest: no home with more floors · where: a part of the bear

const G = (id, kind, coat, say, want) => ({ id, kind, coat, say, want });
export const CHAPTERS = [
  { name: 'Midwinter', gives: 'house', first: ['pim', 'bodkin'], pick: 5, from: [
    G('pim', 'mouse', '#8d8276', 'Just a roof, please.', { min: 1 }),
    G('bodkin', 'hedgehog', '#6b4a34', 'Three floors. I collect hats.', { min: 3, max: 3 }),
    G('tansy', 'mouse', '#c7a27a', 'Next door to Pim. Wall to wall.', { min: 1, beside: 'pim' }),
    G('hob', 'toad', '#7f8a4c', 'One floor only. My knees.', { min: 1, max: 1 }),
    G('wren', 'bird', '#a8643c', 'Nobody taller than me.', { min: 4, highest: true }),
    G('sorrel', 'squirrel', '#b5552f', 'In a row of three.', { min: 1, row: 3 }),
    G('bram', 'hare', '#a58c72', 'On my own. Nobody near.', { min: 1, alone: 3.6 }),
  ] },
  { name: 'Snowfall', gives: 'tree', first: ['fennel'], pick: 7, from: [
    G('fennel', 'squirrel', '#a4472a', 'Beside a giant fir.', { min: 1, near: [{ kind: 'tree', n: 1, size: 3 }] }),
    G('moth', 'mole', '#54505c', 'Three trees round me. Shade.', { min: 1, near: [{ kind: 'tree', n: 3, size: 1 }] }),
    G('juniper', 'hare', '#c9b79c', 'Four floors, and a tree.', { min: 4, near: [{ kind: 'tree', n: 1, size: 1 }] }),
    G('nettle', 'hedgehog', '#7c5a3e', 'In a row of four.', { min: 1, row: 4 }),
    G('cob', 'mole', '#6c6470', 'One floor between two trees.', { min: 1, max: 1, near: [{ kind: 'tree', n: 2, size: 1 }] }),
    G('ivy', 'mouse', '#b59b86', 'Two floors, next door to anyone.', { min: 2, max: 2, row: 2 }),
    G('robin', 'bird', '#c0502f', 'Nobody taller than me.', { min: 3, highest: true }),
    G('aster', 'toad', '#94a060', 'No trees near. I sneeze.', { min: 1, not: 'tree' }),
    G('mallow', 'mouse', '#d6c0a2', 'Next door to Fennel.', { min: 1, beside: 'fennel' }),
  ] },
  { name: 'Amber', gives: 'garden', first: ['clover'], pick: 7, from: [
    G('clover', 'hare', '#d8c4a4', 'By a garden. For the lettuce.', { min: 1, near: [{ kind: 'garden', n: 1, size: 1 }] }),
    G('umber', 'mole', '#4d4350', 'By a garden, a big one.', { min: 1, near: [{ kind: 'garden', n: 1, size: 3 }] }),
    G('thimble', 'mouse', '#9c8b7c', 'Two floors, a garden, a tree.', { min: 2, max: 2, near: [{ kind: 'garden', n: 1, size: 1 }, { kind: 'tree', n: 1, size: 1 }] }),
    G('russet', 'squirrel', '#c06a34', 'Down at the tail end.', { min: 1, where: 'tail' }),
    G('pippin', 'hedgehog', '#84603f', 'Three in a row, by a garden.', { min: 1, row: 3, near: [{ kind: 'garden', n: 1, size: 1 }] }),
    G('hazel', 'mouse', '#a87f57', 'Five floors by a garden.', { min: 5, near: [{ kind: 'garden', n: 1, size: 1 }] }),
    G('burr', 'hedgehog', '#5f4632', 'A little room all round me.', { min: 1, alone: 2.5 }),
    G('sloe', 'bird', '#5a5a78', 'Right at the edge of the snow.', { min: 1, where: 'snow' }),
    G('woodruff', 'mole', '#746a72', 'Far from Pim. He whistles.', { min: 1, far: ['pim', 8] }),
  ] },
  { name: 'Northern lights', gives: 'spring', first: ['marl'], pick: 7, from: [
    G('marl', 'toad', '#8c9a50', 'Next to a hot spring.', { min: 1, near: [{ kind: 'spring', n: 1, size: 1 }] }),
    G('sedge', 'toad', '#6f7f5a', 'By a wide hot spring.', { min: 1, near: [{ kind: 'spring', n: 1, size: 2 }] }),
    G('linnet', 'bird', '#8c5a6a', 'Nobody taller than me.', { min: 3, highest: true }),
    G('burdock', 'mole', '#5c5560', 'A hot spring and two trees.', { min: 1, near: [{ kind: 'spring', n: 1, size: 1 }, { kind: 'tree', n: 2, size: 1 }] }),
    G('teasel', 'hare', '#b49a80', 'In a row of four. Company.', { min: 1, row: 4 }),
    G('vetch', 'mouse', '#c2a98c', 'A garden and a hot spring.', { min: 1, near: [{ kind: 'spring', n: 1, size: 1 }, { kind: 'garden', n: 1, size: 1 }] }),
    G('dunnock', 'bird', '#7d6a58', 'Six floors. For the lights.', { min: 6 }),
    G('gorse', 'hedgehog', '#8a6a3c', 'Three floors by a hot spring.', { min: 3, max: 3, near: [{ kind: 'spring', n: 1, size: 1 }] }),
    G('perry', 'squirrel', '#a85a3a', 'Three floors, three trees.', { min: 3, max: 3, near: [{ kind: 'tree', n: 3, size: 1 }] }),
  ] },
  { name: 'Thaw', gives: 'mill', first: ['quill'], pick: 6, from: [
    G('quill', 'hedgehog', '#745238', 'On his head. Is that allowed?', { min: 1, where: 'head' }),
    G('barley', 'mouse', '#d2b88e', 'By a windmill.', { min: 1, near: [{ kind: 'mill', n: 1, size: 1 }] }),
    G('damson', 'squirrel', '#7e4a4a', 'By a windmill and a garden.', { min: 1, near: [{ kind: 'mill', n: 1, size: 1 }, { kind: 'garden', n: 1, size: 1 }] }),
    G('finch', 'bird', '#c98a3a', 'On his head, three floors.', { min: 3, max: 3, where: 'head' }),
    G('comfrey', 'hare', '#cbb59a', 'In a row of five.', { min: 1, row: 5 }),
    G('hyssop', 'mole', '#6a5f70', 'No mill near. It creaks.', { min: 2, not: 'mill' }),
    G('melick', 'mouse', '#b8a088', 'On his head. Two floors will do.', { min: 2, max: 2, where: 'head' }),
    G('tuck', 'toad', '#7a8a62', 'A mill, a tree, a hot spring.', { min: 1, near: [{ kind: 'mill', n: 1, size: 1 }, { kind: 'tree', n: 1, size: 1 }, { kind: 'spring', n: 1, size: 1 }] }),
  ] },
];
/** They come when he is up and walking, and ask for what the village makes by itself. has: that thing at their own home. */
export const LATE = [
  G('bryony', 'mouse', '#caa88a', 'At one end of a rope bridge.', { min: 4, has: 'bridge' }),
  G('catkin', 'squirrel', '#b8683c', 'With a swing by my door.', { min: 1, has: 'swing' }),
  G('dill', 'toad', '#86955a', 'With a bathing hut.', { min: 1, has: 'bathers' }),
  G('elder', 'mole', '#5d5666', 'With a washing line.', { min: 2, has: 'washing' }),
  G('bramley', 'hedgehog', '#7a5838', 'Where it smells of bread.', { min: 1, has: 'bakery' }),
  G('lark', 'bird', '#8a7a58', 'Six floors, up on his head.', { min: 6, where: 'head' }),
  G('sage', 'hare', '#bfae96', 'In a row of six.', { min: 1, row: 6 }),
];
export const GUESTS = Object.fromEntries([...CHAPTERS.flatMap((c) => c.from), ...LATE].map((g) => [g.id, { ...g, name: g.id === 'hob' ? 'Old Hob' : g.id[0].toUpperCase() + g.id.slice(1) }]));
export const TOOLS = {
  house: { say: 'Home', most: 6, grows: 'floors' }, tree: { say: 'Tree', most: 3 }, garden: { say: 'Garden', most: 3 },
  spring: { say: 'Hot spring', most: 3 }, mill: { say: 'Windmill', most: 4 }, bell: { say: 'Bell', most: 6 },
};
export const ORDER = ['house', 'tree', 'garden', 'spring', 'mill', 'bell'];
/** What the village makes by itself. how: said on the pause screen once a first one of its things stands. */
export const FINDS = {
  lamps: { say: 'Street lamps', how: 'three homes in a row' },
  washing: { say: 'A washing line', how: 'two floors facing two floors' },
  bridge: { say: 'A rope bridge', how: 'two tall homes, a gap between' },
  flag: { say: 'A flag', how: 'a home as high as it goes' },
  snowman: { say: 'A snowman', how: 'somebody at the edge of the snow' },
  swing: { say: 'A swing', how: 'a giant fir beside a home' },
  owl: { say: 'An owl', how: 'a giant fir on its own' },
  lights: { say: 'Lights in the trees', how: 'three trees close together' },
  scarecrow: { say: 'A scarecrow', how: 'the biggest garden' },
  hives: { say: 'Beehives', how: 'a garden near a tree' },
  bathers: { say: 'A bathing hut', how: 'a hot spring beside a home' },
  ducks: { say: 'Ducks', how: 'the widest hot spring' },
  bakery: { say: 'A bakery', how: 'a windmill beside a home' },
  kite: { say: 'A kite', how: 'a home on his head' },
};
