// What the shop is made of: goods, the things that can go in the trolley, the departments and how they are laid out.
// Plain tables. The rules read them, the show paints them.

export const W = 9, H = 15, IN = 0.3;                      // a room is 9 by 15; the side walls stand 0.3 in

/** r radius, m weight, d and g how it slows (with speed, and steadily), e how it bounces, h how tall. metal: a magnet pulls it. */
export const K = {
  tin:     { r: 0.21, m: 0.45, d: 0.9, g: 0.8, e: 0.6, h: 0.42, metal: true },
  jar:     { r: 0.18, m: 0.4, d: 1.4, g: 2.4, e: 0.4, h: 0.45 },
  orange:  { r: 0.2, m: 0.3, d: 0.7, g: 0.4, e: 0.6, h: 0.4 },
  cabbage: { r: 0.29, m: 0.6, d: 1.0, g: 1.2, e: 0.4, h: 0.5 },
  melon:   { r: 0.4, m: 1.8, d: 0.35, g: 0.5, e: 0.5, h: 0.7 },
  loaf:    { r: 0.25, m: 0.35, d: 1.6, g: 3, e: 0.3, h: 0.32 },
  cake:    { r: 0.32, m: 0.7, d: 2.2, g: 4, e: 0.1, h: 0.4 },
  sack:    { r: 0.42, m: 1.8, d: 3, g: 5, e: 0.1, h: 0.75 },
  pack:    { r: 0.24, m: 0.45, d: 1.3, g: 2, e: 0.4, h: 0.4 },
  ice:     { r: 0.36, m: 1.0, d: 0.15, g: 0.15, e: 0.8, h: 0.5 },
  fish:    { r: 0.23, m: 0.35, d: 0.7, g: 0.5, e: 0.4, h: 0.16 },
  crab:    { r: 0.3, m: 0.6, d: 1.0, g: 1, e: 0.6, h: 0.28 },
  block:   { r: 0.26, m: 0.35, d: 1.3, g: 2, e: 0.5, h: 0.44 },
  ball:    { r: 0.33, m: 0.2, d: 0.3, g: 0.2, e: 0.95, h: 0.64 },
  drum:    { r: 0.62, m: 99, fixed: true, e: 1.12, h: 0.5 },
  pot:     { r: 0.25, m: 0.6, d: 1.5, g: 3, e: 0.3, h: 0.36 },
  gnome:   { r: 0.26, m: 0.8, d: 1.2, g: 2, e: 0.5, h: 0.75 },
  basket:  { r: 0.33, m: 0.5, d: 0.9, g: 1.2, e: 0.5, h: 0.35, metal: true },
  box:     { r: 0.2, m: 0.3, d: 4, g: 5, e: 0.1, h: 0.85 },
  letter:  { r: 0.5, m: 0.9, d: 1.1, g: 1.6, e: 0.5, h: 2 },
  shopper: { r: 0.4, m: 2.2, d: 1.6, g: 2.4, e: 0.5, h: 1.15 },
  cart:    { r: 0.5, m: 1.3, d: 0.4, g: 0.3, e: 0.75, h: 0.7, metal: true },
  // thrown about by what is in the trolley. They knock things over and are gone
  pea:     { r: 0.1, m: 0.12, d: 0.7, g: 0.4, e: 0.8, h: 0.2, life: 1.6 },
  pop:     { r: 0.15, m: 0.15, d: 1.5, g: 0.5, e: 0.5, h: 0.3, life: 0.55 },
  shot:    { r: 0.42, m: 2.6, d: 0.25, g: 0.4, e: 0.5, h: 0.75, life: 3 },
};

/** What the trolley can hold. say: what it does, in the words on its stand. `later` ones come off the loyalty card. */
export const ITEMS = {
  cola:      { name: 'Cola', say: 'Three good bumps and it goes off' },
  mints:     { name: 'Mints', say: 'First push in every department is free' },
  magnet:    { name: 'Magnet', say: 'Anything tin comes to you' },
  melon:     { name: 'Melon', say: 'Rolls out ahead of you at every push' },
  baguette:  { name: 'Baguette', say: 'Sticks out and hits what you pass' },
  cat:       { name: 'Cat', say: 'Bump a wall and it knocks three things down' },
  kipper:    { name: 'Kipper', say: 'People run from the smell' },
  balloon:   { name: 'Balloon', say: 'Take off, fly over the shelves, land hard' },
  chilli:    { name: 'Chilli', say: 'Leaves fire behind you' },
  popcorn:   { name: 'Popcorn', say: 'Every eighth thing you hit goes pop' },
  soap:      { name: 'Soap', say: 'Leaves foam. Foam is slippery' },
  mattress:  { name: 'Mattress', say: 'Walls throw you back harder' },
  egg:       { name: 'Egg', say: 'Two departments from now it hatches' },
  radio:     { name: 'Radio', say: 'Thumps. Things near it fall over' },
  peas:      { name: 'Peas', say: 'Burst at every wall and roll everywhere' },
  dryer:     { name: 'Hairdryer', say: 'Blows away what is ahead of you', later: true },
  honey:     { name: 'Honey', say: 'What you hit sticks, and you get wider', later: true },
  board:     { name: 'Skateboard', say: 'Rolls half as far again', later: true },
  voucher:   { name: 'Voucher', say: 'Free push at seven in a roll, not ten', later: true },
  batteries: { name: 'Batteries', say: 'One more little push when you stop', later: true },
  fireworks: { name: 'Fireworks', say: 'A rocket at every ten in a roll', later: true },
};
export const FIRST = Object.keys(ITEMS).filter((k) => !ITEMS[k].later);

/** What two of them do together. Nobody is told beforehand. */
export const MEETS = {
  colamints: 'Cola and mints', chillipop: 'Hot popcorn', catfish: 'Cat smells kipper', hatch: 'A warm egg', bombs: 'Melon bombs',
  boing: 'Bouncy landing', foam: 'Soap in the cola', flamer: 'Hairdryer and chilli', honeymag: 'Sticky magnet', louder: 'Fresh batteries',
  toast: 'Toast', atonce: 'All at once', henrun: 'Cat after hen', toffee: 'Toffee popcorn', dust: 'Flour and a flame', fizzle: 'Foam puts it out', train: 'Everybody\'s trolleys',
};

export const MEET_SAYS = {
  colamints: 'Every push goes off like a rocket', chillipop: 'It pops twice as often', catfish: 'Seven things at a time', hatch: 'It hatched on the spot', bombs: 'They drop while you fly',
  boing: 'Three landings for one', foam: 'A bath for the whole department', flamer: 'It blows fire', honeymag: 'Even more sticks', louder: 'The radio thumps much wider',
  toast: 'It sets light to what it hits', atonce: 'Three rockets, not one', henrun: 'She pecks twice as fast', toffee: 'It flies twice as far', dust: 'Never strike a match near flour', fizzle: 'No fire, a lot of steam', train: 'The magnet pulls trolleys too',
};

/** Who goes with whom: the shop has a way of putting the other half on the next stand. */
export const PAIRS = [['cola', 'mints'], ['chilli', 'popcorn'], ['cat', 'kipper'], ['egg', 'chilli'], ['melon', 'balloon'], ['mattress', 'balloon'], ['soap', 'cola'], ['dryer', 'chilli'], ['honey', 'magnet'], ['batteries', 'radio'], ['baguette', 'chilli'], ['fireworks', 'chilli'], ['cat', 'egg'], ['honey', 'popcorn'], ['soap', 'chilli']];

/** goods: a the common one, b the second, B the big single one, x the odd one. want: what's on the list here. */
export const DEPTS = {
  door:   { name: 'The way in' },
  fruit:  { name: 'Fruit', want: 'pineapple', wants: 'a pineapple', a: 'orange', b: 'cabbage', B: 'melon', x: 'basket', zone: null },
  bakery: { name: 'Bakery', want: 'gateau', wants: 'the birthday cake', a: 'loaf', b: 'cake', B: 'sack', x: 'sack', zone: 'belt' },
  tins:   { name: 'Tins', want: 'pears', wants: 'the last tin of pears', a: 'tin', b: 'jar', B: 'cart', x: 'basket', zone: null },
  frozen: { name: 'Frozen', want: 'cone', wants: 'ice cream', a: 'pack', b: 'ice', B: 'ice', x: 'ice', zone: null, floor: 'ice' },
  fish:   { name: 'Fish', want: 'lobster', wants: 'a lobster', a: 'fish', b: 'jar', B: 'crab', x: 'crab', zone: 'wet' },
  toys:   { name: 'Toys', want: 'robot', wants: 'a robot', a: 'block', b: 'ball', B: 'ball', x: 'drum', zone: null },
  garden: { name: 'Garden', want: 'flower', wants: 'a sunflower', a: 'pot', b: 'gnome', B: 'gnome', x: 'basket', zone: 'wet' },
  tills:  { name: 'The tills', want: 'till', wants: 'the express till' },
};
export const SHOP = ['fruit', 'bakery', 'tins', 'frozen', 'fish', 'toys', 'garden'];

// # shelf · a A piles of the common thing · b B x others · d boxes that fall like dominoes · s shopper · t loose trolley
// ~ belt or puddle · L what's on the list · S a thing to take. Thirteen rows; D is the column of the way out.
export const LAYOUTS = [
  { D: 6, easy: true, rows: [
    '....L....', '.a.....a.', '...A.A...', '#.......#', '#..ddd..#', '..a...a..', '....b....', '##.....##', '....A....', '.x.....x.', '.S.....S.', '.........', '.........'] },
  { D: 2, easy: true, rows: [
    '......A..', '.a....L..', '...##....', 'A..##..a.', '...##..b.', 'dddd.....', '......A..', '.a..t....', '....##.a.', '.b..##...', '.S....S..', '.........', '.........'] },
  { D: 4, easy: true, rows: [
    '.........', '.A.....A.', '....L....', '..#####..', '.........', 'a.ddddd.a', '...s.....', '#...A...#', '#.......#', '...a.a...', 'S...b...S', '.........', '.........'] },
  { D: 7, rows: [
    '.a...A...', '.........', '.L.#..b..', '...#.....', '..##..a..', '......a..', '.t..###..', '....a....', '.A.....x.', '...ddddd.', '.S......S', '.........', '.........'] },
  { D: 1, rows: [
    '......a.a', '.........', '.b..#..L.', '....#....', 'a...####.', 'a........', '..d....A.', '..d.s....', '..d..##..', '..d....x.', '.S....S..', '.........', '.........'] },
  { D: 4, rows: [
    'a.......a', '..A...A..', '.........', '.x..L..x.', '.........', '..#...#..', 'd.#.b.#.d', 'd.......d', 'd...A...d', 'd.......d', 'S..a.a..S', '.........', '.........'] },
  { D: 6, rows: [
    '.a.......', '...t...a.', '#####....', '....#.A..', '.L..#....', '....#....', '.A....s..', '.........', '.b.ddddd.', '.....a...', 'S..a...S.', '.........', '.........'] },
  { D: 2, rows: [
    '.....a...', '..A...a..', '.........', '...~~~~~~', '...~~~~~~', '.a.....L.', '#..x..###', '.......a.', '..s..A...', '.b....d..', 'S.....d.S', '.........', '.........'] },
  { D: 6, rows: [
    '.a....b..', '....#....', '.L..#..A.', '....#....', '.d..#..t.', '.d.....s.', '.d..x....', '.d.......', '...a.a.##', '.A.......', '.S....S..', '.........', '.........'] },
  { D: 4, rows: [
    '.A.....A.', '....a....', '.dd...dd.', '...x.x...', '#...L...#', '...x.x...', '.dd...dd.', '....a....', '.B.....B.', '...A.A...', 'S.......S', '.........', '.........'] },
  { D: 7, rows: [
    '..a.a....', '#........', '#.A..##..', '#......a.', '....L..a.', '..#....##', '..#..b...', '..#......', '.....A...', '.t.s...x.', '.S....S..', '.........', '.........'] },
  { D: 1, rows: [
    '......A..', '..##.....', '..##..aa.', 'a.....L..', 'a..dddd..', '.........', '~~~~~~...', '~~~~~~...', '....a..#.', '.x..A..#.', '.S....S..', '.........', '.........'] },
  { D: 4, rows: [
    '..b...b..', '.........', '.##...##.', '.#..L..#.', '.#.....#.', '...a.a...', '.........', '.A..x..A.', '...sss...', 'ddd...ddd', 'S.......S', '.........', '.........'] },
  { D: 5, rows: [
    'aa.....aa', '....B....', '.........', '#..###..#', '..a...a..', '.A..L..A.', '..a...a..', '##.....##', '.........', '...ddd...', '.S.t.t.S.', '.........', '.........'] },
];
/** The tills: the whole queue stands between you and the lamp that says five items or fewer. */
export const TILLS = { D: 4, rows: [
  '.........', '....L....', '#.#...#.#', '#.#...#.#', '#.#...#.#', '..s.s.s..', '.a.s.s.a.', '..s.s.s..', 'dd..t..dd', '...s.s...', '.A.....A.', '.........', '.........'] };
/** The way in: the name of the game, standing up. */
export const NAME = [['FIVE', 5.1, 2.9, 1.8], ['ITEMS', 8.0, 2.1, 1.5], ['OR FEWER', 10.6, 1.6, 1.04]];   // letters, row, how tall, how far apart
/** The same on a wide screen, where the shop runs from left to right: letters, how far down the picture their feet stand, where they begin, how tall, how far apart. */
export const NAME_ACROSS = [['FIVE', 2.5, 4.6, 2.4, 1.62], ['ITEMS', 4.95, 4.6, 2.1, 1.5], ['OR FEWER', 7.6, 4.6, 2.1, 1.22]];
export const WIDE = { I: 0.62, W: 1.34, M: 1.26, ' ': 0.5, E: 0.94, F: 0.92, O: 1.04 };                   // letters that aren't as wide as the rest

/** Trolleys. curl: which way the bad wheel pulls, and how hard. */
export const CARTS = {
  wonky:  { name: 'The wonky one', say: 'Pulls to the left', curl: -1, r: 0.55, m: 3.2, speed: 1, more: 0 },
  other:  { name: 'The other wonky one', say: 'Pulls to the right', curl: 1, r: 0.55, m: 3.2, speed: 1, more: 0 },
  small:  { name: 'The little one', say: 'Quick and narrow. One more push', curl: -0.6, r: 0.42, m: 2, speed: 1.12, more: 1 },
  big:    { name: 'The builders\' one', say: 'Wide, heavy and hard to stop', curl: 0.35, r: 0.74, m: 7, speed: 0.95, more: 0 },
};
