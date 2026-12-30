// Everything that can turn up behind the sofa: what falls down, who moves in, what happens when two things touch,
// what is hidden in the dark, and the hours of the evening. Plain lists. The rules ask them, the show draws them.

export const W = 44, H = 54;                               // the back of the sofa, in finger-widths

// ---- what falls down the back: name, width, height, tags. home: someone can live in it. turn: can be stood on its end
const K = (name, w, h, tags, more = {}) => ({ name, w, h, tags: tags.split(' '), mat: 'paper', odds: 3, ...more });
export const KINDS = {
  matchbox: K('Matchbox', 4, 2, 'home paper', { turn: 1, odds: 9 }),
  tin: K('Sardine tin', 5, 2, 'home tin metal', { turn: 1, mat: 'tin', odds: 5 }),
  cup: K('Teacup', 4, 3, 'home china', { mat: 'china', odds: 5 }),
  book: K('Paperback', 7, 2, 'home paper book', { turn: 1, odds: 5 }),
  cocoa: K('Cocoa tin', 4, 5, 'home tin metal', { mat: 'tin', odds: 4 }),
  die: K('Die', 2, 2, 'home game', { mat: 'wood', odds: 3 }),
  thimble: K('Thimble', 2, 2, 'home metal', { mat: 'metal', odds: 3 }),
  mitten: K('Mitten', 5, 6, 'home wool', { mat: 'wool', odds: 3 }),
  jar: K('Jam jar', 4, 5, 'home jar', { mat: 'glass', odds: 4 }),
  shoe: K('Baby shoe', 7, 5, 'home shoe', { mat: 'wool', odds: 3 }),
  clock: K('Alarm clock', 5, 5, 'home clock metal', { mat: 'metal', odds: 2 }),
  tape: K('Cassette', 6, 4, 'home tape music', { mat: 'wood', odds: 3 }),
  candle: K('Candle end', 2, 2, 'fire', { mat: 'wool', odds: 4 }),
  lolly: K('Lolly stick', 7, 1, 'plank', { mat: 'wood', odds: 3 }),
  ruler: K('Ruler', 11, 1, 'plank', { mat: 'wood', odds: 3 }),
  teabag: K('Teabag', 3, 3, 'tea', { mat: 'wool', odds: 3 }),
  biscuit: K('Custard cream', 4, 2, 'sweet biscuit', { mat: 'wood', odds: 2 }),
  humbug: K('Humbug', 2, 2, 'sweet', { mat: 'china', odds: 2 }),
  stamp: K('Stamp', 3, 3, 'stamp', { odds: 2 }),
  domino: K('Domino', 2, 4, 'game', { turn: 1, mat: 'wood', odds: 2 }),
  card: K('Two cards', 4, 4, 'game card', { odds: 2 }),
  reel: K('Cotton reel', 3, 3, 'reel', { mat: 'wood', odds: 2 }),
  bulb: K('Fairy light', 2, 3, 'bulb', { mat: 'glass', odds: 3 }),
  battery: K('Battery', 2, 5, 'power metal', { turn: 1, mat: 'metal', odds: 3 }),
  yarn: K('Ball of wool', 4, 4, 'yarn', { mat: 'wool', odds: 2 }),
  buttons: K('Buttons', 3, 2, 'button', { mat: 'wood', odds: 2 }),
  bean: K('Bean', 2, 2, 'bean', { mat: 'wood', odds: 2 }),
  marble: K('Marble', 2, 2, 'lens', { mat: 'glass', odds: 2 }),
  pennies: K('Pennies', 3, 2, 'metal', { mat: 'metal', odds: 2 }),
  specs: K('Spectacles', 8, 3, 'specs', { mat: 'glass', odds: 2 }),
  key: K('Key', 5, 2, 'key metal', { turn: 1, mat: 'metal', odds: 2 }),
  magnet: K('Magnet', 5, 4, 'magnet', { mat: 'metal', odds: 2 }),
  feather: K('Feather', 2, 6, 'feather', { mat: 'wool', odds: 2 }),
  crayon: K('Crayon', 7, 1, 'crayon', { mat: 'wood', odds: 2 }),
  harmonica: K('Mouth organ', 6, 2, 'music metal', { mat: 'metal', odds: 2 }),
  bell: K("Cat's bell", 3, 3, 'music bell metal', { mat: 'metal', odds: 2 }),
  car: K('Toy car', 6, 3, 'car', { mat: 'metal', odds: 2 }),
  duck: K('Rubber duck', 5, 5, 'duck', { mat: 'wool', odds: 1 }),
  globe: K('Snow globe', 5, 5, 'globe lens', { mat: 'glass', odds: 1 }),
  // the big ones: one comes down from upstairs at the end of each chapter. lamp: they bring their own light, so they may stand in the dark
  teapot: K('The Teapot', 8, 6, 'home china gift', { mat: 'china', odds: 0, lamp: 11 }),
  torch: K('The Torch', 3, 8, 'home gift', { mat: 'metal', odds: 0, lamp: 15 }),
  ginger: K('The Gingerbread', 7, 7, 'home sweet gift', { mat: 'wood', odds: 0, lamp: 11 }),
  lantern: K('The Lantern', 5, 7, 'home gift', { mat: 'metal', odds: 0, lamp: 15 }),
  musicbox: K('The Music Box', 7, 6, 'home music gift', { mat: 'wood', odds: 0, lamp: 12 }),
  boot: K('The Welly', 7, 8, 'home gift', { mat: 'wool', odds: 0, lamp: 12 }),
  cuckoo: K('The Cuckoo Clock', 6, 8, 'home clock gift', { mat: 'wood', odds: 0, lamp: 13 }),
  hat: K('The Top Hat', 8, 6, 'home wool gift', { mat: 'wool', odds: 0, lamp: 13 }),
  rocket: K('The Rocket', 5, 11, 'home gift', { mat: 'metal', odds: 0, lamp: 14 }),
  castle: K('The Castle', 10, 8, 'home game gift', { mat: 'wood', odds: 0, lamp: 14 }),
};
export const has = (p, tag) => KINDS[p.kind].tags.includes(tag);
export const isHome = (p) => has(p, 'home');
export const sizeOf = (kind, rot) => (rot && KINDS[kind].turn ? [KINDS[kind].h, KINDS[kind].w] : [KINDS[kind].w, KINDS[kind].h]);

// ---- when two things meet. host: whose place it becomes. with: what has to touch it. test(p, q): anything cleverer.
// q.near(p) all that touches p; q.above(p) all that stands over it; q.under(p) what it rests on; q.free(x, y) nothing there
const near = (tag) => (p, q) => q.near(p).find((o) => has(o, tag));
const place = (name) => (p, q) => q.near(p).find((o) => o.places[name] !== undefined);
export const MEETINGS = {
  bakery: { say: 'Bakery', hint: 'A tin and a fire', host: 'tin', test: near('fire'), fx: 'smoke', r: 7 },
  bath: { say: 'Hot bath', hint: 'A teacup and a fire', host: 'china', test: near('fire'), fx: 'bubble', r: 7 },
  tearoom: { say: 'Tea room', hint: 'A teacup and a teabag', host: 'china', test: near('tea'), fx: 'steam', r: 7 },
  bridge: { say: 'Bridge', hint: 'A stick across a gap', host: 'plank', test: (p, q) => { const u = q.under(p); if (new Set(u).size < 2 || p.y < 1) return null; for (let x = p.x; x < p.x + p.w; x++) if (q.free(x, p.y - 1)) return u[0]; return null; }, fx: null, r: 5 },
  washing: { say: 'Washing line', hint: 'Two houses, a gap between', host: 'home', test: (p, q) => q.across(p), fx: null, r: 6 },
  elevenses: { say: 'Elevenses', hint: 'A biscuit and a tea room', host: 'sweet', test: place('tearoom'), fx: 'crumb', r: 5 },
  library: { say: 'Library', hint: 'A paperback and spectacles', host: 'book', test: near('specs'), fx: 'letter', r: 7 },
  post: { say: 'Post office', hint: 'A stamp by a paper house', host: 'paper', test: near('stamp'), fx: 'letter', r: 7 },
  lamp: { say: 'Electric light', hint: 'A battery and a fairy light', host: 'bulb', test: near('power'), fx: null, r: 11 },
  lens: { say: 'Lighthouse', hint: 'Round glass beside a light', host: 'lens', test: (p, q) => q.near(p).find((o) => has(o, 'fire') || o.places.lamp !== undefined), fx: 'spark', r: 13 },
  beanstalk: { say: 'Beanstalk', hint: 'A bean and a wet teabag', host: 'bean', test: near('tea'), fx: 'leaf', r: 8 },
  band: { say: 'Band', hint: 'Two things that make music', host: 'music', test: near('music'), fx: 'note', r: 7 },
  disco: { say: 'Disco', hint: 'A cassette and a battery', host: 'tape', test: near('power'), fx: 'note', r: 9 },
  shadows: { say: 'Shadow show', hint: 'Playing cards and a fire', host: 'card', test: near('fire'), fx: 'spark', r: 8 },
  games: { say: 'Games night', hint: 'Two games side by side', host: 'game', test: near('game'), fx: 'star', r: 6 },
  knitting: { say: 'Knitting circle', hint: 'A ball of wool and buttons', host: 'yarn', test: near('button'), fx: 'heart', r: 7 },
  sweets: { say: 'Sweet shop', hint: 'A sweet and a jam jar', host: 'jar', test: near('sweet'), fx: 'heart', r: 8 },
  taxi: { say: 'Taxi', hint: 'A toy car and a key', host: 'car', test: near('key'), fx: 'puff', r: 7 },
  lift: { say: 'Lift', hint: 'A cotton reel, high up', host: 'reel', test: (p, q) => (p.y >= 7 ? q.under(p)[0] : null), fx: null, r: 7 },
  chimes: { say: 'Clock tower', hint: 'An alarm clock and a bell', host: 'clock', test: near('bell'), fx: 'note', r: 9 },
  pull: { say: 'Pin museum', hint: 'A magnet by any metal', host: 'magnet', test: near('metal'), fx: 'spark', r: 7 },
  pond: { say: 'Duck pond', hint: 'A rubber duck and a teacup', host: 'duck', test: near('china'), fx: 'bubble', r: 8 },
  snow: { say: 'Snow day', hint: 'A snow globe, up past 12', host: 'globe', test: (p, q) => (p.y >= 12 ? q.under(p)[0] : null), fx: 'snow', r: 9 },
  paint: { say: 'Paint shop', hint: 'A crayon by a paper house', host: 'paper', test: near('crayon'), fx: 'star', r: 6 },
  bed: { say: 'Feather bed', hint: 'A feather by a paper house', host: 'paper', test: near('feather'), fx: 'zzz', r: 6 },
};

// ---- who comes. test(home, q): would I live there. needs: what has to be about. gives: what falls down when they've moved in
const at = (name) => (h, q) => h.places[name] !== undefined;
const by = (name) => (h, q) => h.places[name] !== undefined || q.near(h).some((o) => o.places[name] !== undefined);
export const FOLK = {
  pip: { name: 'Pip', kind: 'mouse', fur: '#b98d62', wear: 'scarf', tint: '#d2553d', wish: 'Any roof will do. Not a tin, they ring.', since: 1, test: (h) => !has(h, 'tin'), needs: ['matchbox'], gives: ['cup'] },
  crumb: { name: 'Mrs Crumb', kind: 'mouse', fur: '#e8ddca', wear: 'chef', tint: '#f3efe6', wish: 'A tin with a fire beside it. I bake.', test: at('bakery'), needs: ['tin', 'candle'], gives: ['book', 'biscuit'] },
  thrum: { name: 'Old Thrum', kind: 'mouse', fur: '#8f8a86', wear: 'cap', tint: '#4f6b57', wish: 'On the floor, with a house on top of me.', test: (h, q) => h.y === 0 && q.above(h).some(isHome), needs: ['matchbox', 'tin'], gives: ['teabag', 'stamp'] },
  flo: { name: 'Flo', kind: 'mouse', fur: '#d9a066', wear: 'bow', tint: '#5f8fb0', wish: 'A new house above the bakery. For the smell.', since: 1, test: (h, q) => q.below(h).some((o) => o.places.bakery !== undefined), needs: ['tin', 'candle', 'matchbox'], gives: ['die', 'domino'] },
  dot: { name: 'Dot', kind: 'mouse', fur: '#f0e6d6', wear: 'goggles', tint: '#d98b2b', wish: 'A new house, higher than all the others!', since: 1, test: (h, q) => h.y >= 6 && h.y + h.h >= q.top, needs: ['matchbox', 'cocoa'], gives: ['reel', 'cocoa'] },
  pewter: { name: 'Lady Pewter', kind: 'mouse', fur: '#a7a9b4', wear: 'crown', tint: '#c9a24a', wish: 'China. One was brought up in china.', test: (h) => has(h, 'china'), needs: ['cup'], gives: ['thimble', 'bean'] },
  bashful: { name: 'Bashful', kind: 'fluff', fur: '#9b98a5', wish: 'A new house, touching no other. No offence.', since: 1, test: (h, q) => !q.near(h).some(isHome), needs: ['matchbox', 'thimble'], gives: ['yarn', 'buttons'] },
  slope: { name: 'Mr Slope', kind: 'snail', fur: '#c9a37a', tint: '#8a5a3c', wish: 'A tea room. I can be there by Thursday.', test: at('tearoom'), needs: ['cup', 'teabag'], gives: ['jar', 'humbug'] },
  webster: { name: 'Webster', kind: 'spider', fur: '#4b4453', tint: '#d2553d', wish: 'A house, a gap, another house. I bring the string.', test: at('washing'), needs: ['matchbox', 'cup'], gives: ['bulb', 'battery'] },
  sprout: { name: 'Sprout', kind: 'ladybird', fur: '#c8432e', wish: 'Next door to a beanstalk.', test: by('beanstalk'), needs: ['bean', 'teabag'], gives: ['feather', 'crayon'] },
  soak: { name: 'Mr Soak', kind: 'beetle', fur: '#2f5d5a', wish: 'A hot bath, with me living in it.', test: at('bath'), needs: ['cup', 'candle'], gives: ['duck', 'mitten'] },
  nines: { name: 'The Nines', kind: 'mouse', fur: '#c99a6b', wear: 'scarf', tint: '#5d8a4e', many: 4, wish: 'We are nine. A mitten? A finger each?', test: (h) => h.kind === 'mitten', needs: ['mitten'], gives: ['shoe', 'yarn'] },
  perf: { name: 'Miss Perf', kind: 'mouse', fur: '#7c5a45', wear: 'postcap', tint: '#2f4e7a', wish: 'A post office. I have the letters already.', test: at('post'), needs: ['stamp', 'matchbox', 'book'], gives: ['harmonica', 'pennies'] },
  hark: { name: 'Hark', kind: 'cricket', fur: '#6f8f3e', wish: 'Beside a band. I play the leg.', test: by('band'), needs: ['harmonica', 'bell', 'tape'], gives: ['tape', 'bell'] },
  lumen: { name: 'Lumen', kind: 'firefly', fur: '#5a4a3a', wish: 'Next to an electric light. For company.', test: by('lamp'), needs: ['bulb', 'battery'], gives: ['marble', 'card'] },
  inch: { name: 'Inch', kind: 'worm', fur: '#a9c06a', wish: 'A library. I have eaten all of mine.', test: at('library'), needs: ['book', 'specs'], gives: ['clock', 'key'] },
  drop: { name: 'Captain Drop', kind: 'mouse', fur: '#efe9df', wear: 'captain', tint: '#24324f', wish: 'A new house on a stick, over nothing at all.', since: 1, test: (h, q) => q.under(h).some((o) => has(o, 'plank') && [...Array(h.w)].some((_, i) => q.free(h.x + i, o.y - 1))), needs: ['lolly', 'ruler', 'matchbox'], gives: ['ruler', 'specs'] },
  tick: { name: 'Tick', kind: 'beetle', fur: '#8a4b2f', wish: 'Inside a clock. I hate to be late.', test: (h) => has(h, 'clock'), needs: ['clock'], gives: ['magnet', 'globe'] },
  colonel: { name: 'The Colonel', kind: 'woodlouse', fur: '#6d7380', wish: 'Under everything. Five things on top, at least.', test: (h, q) => q.above(h).length >= 5, needs: ['matchbox', 'tin'], gives: ['pennies', 'car'] },
  stitch: { name: 'Stitch', kind: 'mouse', fur: '#d8c0a0', wear: 'specs', tint: '#8a4f7a', wish: 'Beside a knitting circle. I drop stitches.', test: by('knitting'), needs: ['yarn', 'buttons'], gives: ['mitten', 'crayon'] },
  flicker: { name: 'Madame Flicker', kind: 'mouse', fur: '#5b4a4a', wear: 'turban', tint: '#7a3f8a', wish: 'Next to a shadow show. I do the rabbits.', test: by('shadows'), needs: ['card', 'candle'], gives: ['globe', 'marble'] },
  ruby: { name: 'Ruby', kind: 'mouse', fur: '#c4552d', wear: 'bow', tint: '#f0e2c0', wish: 'A jar. I have nothing to hide.', test: (h) => has(h, 'jar'), needs: ['jar'], gives: ['humbug', 'marble'] },
  wheels: { name: 'Wheels', kind: 'mouse', fur: '#a58a70', wear: 'flatcap', tint: '#3f3f46', wish: 'By a taxi. Somebody has to drive it.', test: by('taxi'), needs: ['car', 'key'], gives: ['ruler', 'duck'] },
  toll: { name: 'Mr Toll', kind: 'mouse', fur: '#94785c', wear: 'cap', tint: '#7a3b32', wish: 'At a bridge. I want to say: who goes there?', test: by('bridge'), needs: ['lolly', 'ruler', 'matchbox'], gives: ['lolly', 'pennies'] },
  dozy: { name: 'Dozy', kind: 'mouse', fur: '#d6b48c', wear: 'nightcap', tint: '#5f7fb0', wish: 'A feather bed. I will be no trouble. Zzz.', test: at('bed'), needs: ['feather', 'matchbox', 'book'], gives: ['clock', 'yarn'] },
  bop: { name: 'Bop', kind: 'cricket', fur: '#b5532f', wish: 'Under a disco. Their floor is my ceiling.', test: (h, q) => q.above(h).some((o) => o.places.disco !== undefined), needs: ['tape', 'battery'], gives: ['bulb', 'harmonica'] },
  beam: { name: 'Old Beam', kind: 'mouse', fur: '#b8b2a7', wear: 'captain', tint: '#8c2f2a', wish: 'Next to a lighthouse. I will mind the glass.', test: by('lens'), needs: ['marble', 'candle'], gives: ['specs', 'globe'] },
  treacle: { name: 'Miss Treacle', kind: 'mouse', fur: '#8a5a3c', wear: 'bow', tint: '#e8b64a', wish: 'A sweet shop. I will hardly touch a thing.', test: at('sweets'), needs: ['jar', 'humbug', 'biscuit'], gives: ['humbug', 'buttons'] },
  upson: { name: 'Mr Upson', kind: 'snail', fur: '#a7a58c', tint: '#4a6a78', wish: 'By a lift. You will see why.', test: by('lift'), needs: ['reel'], gives: ['magnet', 'cocoa'] },
  flake: { name: 'Flake', kind: 'worm', fur: '#c9d3dc', wish: 'Wherever it is snowing.', test: by('snow'), needs: ['globe'], gives: ['mitten', 'feather'] },
  dong: { name: 'Dong', kind: 'beetle', fur: '#5c4a6d', wish: 'By a clock tower. Loud is lovely.', test: by('chimes'), needs: ['clock', 'bell'], gives: ['bell', 'domino'] },
  bubbles: { name: 'Bubbles', kind: 'fluff', fur: '#b9c4c9', wish: 'Beside a duck pond. I only want to look.', test: by('pond'), needs: ['duck', 'cup'], gives: ['teabag', 'jar'] },
  magnus: { name: 'Magnus', kind: 'woodlouse', fur: '#8d6b52', wish: 'By the pin museum. I collect.', test: by('pull'), needs: ['magnet', 'pennies'], gives: ['key', 'thimble'] },
  moon: { name: 'Granny Moon', kind: 'mouse', fur: '#d9d9e2', wear: 'shawl', tint: '#6f7fae', wish: 'A new house up past the thirty on the tape.', since: 1, test: (h) => h.y >= 30, needs: ['matchbox', 'cocoa', 'book'], gives: ['feather', 'globe'] },
};
export const FIRST = ['pip', 'crumb', 'thrum'];            // the first three on the step, always
export const THEN = [['flo', 'dot', 'pewter', 'webster'], ['bashful', 'slope', 'soak', 'perf', 'toll'], ['sprout', 'nines', 'lumen', 'drop', 'dozy'], ['hark', 'ruby', 'inch', 'colonel', 'beam', 'treacle'], ['stitch', 'flicker', 'tick', 'wheels', 'bop', 'upson'], ['flake', 'dong', 'bubbles', 'magnus', 'moon']];

// ---- what is hidden on the back of the sofa until light falls on it. gives: what comes loose
export const FINDS = {
  label: { say: 'The washing label. It says: do not wash.', gives: ['stamp'] },
  rip: { say: 'A rip, and a spring looking out of it. Boing.', gives: ['reel'] },
  star: { say: 'A gold star. Somebody was very good once.', gives: ['bulb'] },
  drawing: { say: 'A drawing in felt pen. That is you!', gives: ['crayon'] },
  zip: { say: 'A zip. Three things fall out of it.', gives: ['pennies', 'key', 'humbug'] },
  patch: { say: 'A patch, sewn on with love and no skill.', gives: ['buttons'] },
  pin: { say: 'A safety pin, doing its best.', gives: ['thimble'] },
  hole: { say: 'A moth hole. It wasn’t you.', gives: ['yarn'] },
  // the ones higher up are big and have a place of their own: something to climb to. They can be made out in the dark
  scarf: { say: 'A scarf. Somebody has been cold since 1987.', gives: ['yarn', 'buttons'], at: [14, 33] },
  pocket: { say: 'You woke the dormouse in the pocket. He gives you his candle.', gives: ['candle', 'mitten'], at: [30, 34] },
  calendar: { say: 'An advent calendar. Every window in it lights up!', gives: ['bulb', 'battery'], at: [8, 44] },
  stocking: { say: 'A Christmas stocking. Not empty at all.', gives: ['marble', 'humbug', 'candle'], at: [36, 45] },
  chain: { say: 'Paper lanterns. They still work.', gives: ['globe', 'candle'], at: [22, 49] },
};

// ---- the evening upstairs. from: how many neighbours have moved in by then
export const HOURS = [
  { id: 'grey', name: 'A winter afternoon', say: 'Nobody down here has ever seen over the top.', from: 0 },
  { id: 'tea', name: 'Tea time', say: 'Upstairs, somebody sat down.', from: 4, visit: 'sit', gifts: ['teapot', 'torch'] },
  { id: 'tree', name: 'They light the tree', say: 'Some of the lights fell down here.', from: 9, visit: 'sit', gifts: ['ginger', 'lantern'] },
  { id: 'telly', name: 'The telly goes on', say: 'So is the cat.', from: 15, visit: 'cat', gifts: ['musicbox', 'boot'] },
  { id: 'fire', name: 'They light the fire', say: 'It gets warm along the top.', from: 21, visit: 'sit', gifts: ['cuckoo', 'hat'] },
  { id: 'bed', name: 'Bedtime up there', say: 'The way to the top is clear. Go and look!', from: 27, visit: 'stand', gifts: ['rocket', 'castle'] },
];
export const LAST = HOURS.length - 1;
export const START = ['matchbox', 'tin', 'candle', 'lolly'];
