// What's for sale, what each thing does, and the store's floors. Data only: rules.js and show.js both read it.

export const R = 10;                 // the plate's radius, in metres
export const FLOORS = 5;             // floors in a department

// hp, weight, radius, speed, and what it does. `big` things stall the lift.
export const GOODS = {
  stool:    { hp: 2,  w: 1,   r: 0.6,  speed: 3.0, does: 'walk',   mat: 'wood' },
  chair:    { hp: 4,  w: 2,   r: 0.8,  speed: 2.8, does: 'charge', mat: 'wood' },
  egg:      { hp: 1,  w: 0.5, r: 0.42, speed: 4.1, does: 'swarm',  mat: 'crock' },
  toaster:  { hp: 4,  w: 2,   r: 0.72, speed: 2.4, does: 'spit',   mat: 'tin', every: 2.6, shots: 1 },
  doll:     { hp: 5,  w: 2,   r: 0.95, speed: 2.5, does: 'walk',   mat: 'wood', into: ['dollet', 'dollet'] },
  dollet:   { hp: 2,  w: 1,   r: 0.55, speed: 4.4, does: 'swarm',  mat: 'wood' },
  jack:     { hp: 4,  w: 2,   r: 0.75, speed: 0,   does: 'hop',    mat: 'tin' },
  clock:    { hp: 2,  w: 1,   r: 0.6,  speed: 4.4, does: 'bomb',   mat: 'tin' },
  drum:     { hp: 4,  w: 2,   r: 0.8,  speed: 0,   does: 'hop',    mat: 'drum' },
  tuba:     { hp: 7,  w: 4,   r: 0.9,  speed: 1.8, does: 'spit',   mat: 'brass', every: 3.2, shots: 7, round: 1.6 },
  rocket:   { hp: 2,  w: 1,   r: 0.6,  speed: 3.6, does: 'charge', mat: 'tin', blows: true },
  wheel:    { hp: 8,  w: 3,   r: 0.95, speed: 2.2, does: 'spin',   mat: 'wood' },
  cloud:    { hp: 6,  w: 0.5, r: 1.05, speed: 2.6, does: 'fly',    mat: 'soft' },
  snowman:  { hp: 8,  w: 4,   r: 0.95, speed: 1.9, does: 'spit',   mat: 'soft', every: 2.2, shots: 3, round: 0.5 },
  star:     { hp: 1,  w: 0.5, r: 0.5,  speed: 6.0, does: 'swarm',  mat: 'crock' },
  planet:   { hp: 9,  w: 5,   r: 1.0,  speed: 2.0, does: 'walk',   mat: 'soft', moons: 3 },
  // the Big Ones
  Wardrobe: { hp: 38,  w: 24, r: 2.0,  speed: 1.7, does: 'big', mat: 'wood',  moves: ['charge', 'call', 'fan'], calls: 'stool', say: 'The Wardrobe' },
  Fridge:   { hp: 110,  w: 25, r: 1.95, speed: 2.0, does: 'big', mat: 'tin',   moves: ['charge', 'charge', 'fan', 'call'], calls: 'egg', say: 'The Fridge' },
  Matryona: { hp: 190,  w: 25, r: 2.1,  speed: 2.2, does: 'big', mat: 'wood',  moves: ['ring', 'call', 'charge'], calls: 'dollet', into: ['doll', 'doll', 'doll'], say: 'The Biggest Doll' },
  Piano:    { hp: 300,  w: 27, r: 2.35, speed: 1.6, does: 'big', mat: 'piano', moves: ['ring', 'spray', 'charge'], calls: 'drum', say: 'The Grand Piano' },
  Catherine:{ hp: 430, w: 26, r: 2.2,  speed: 2.4, does: 'big', mat: 'wood',  moves: ['spray', 'charge', 'spray', 'call'], calls: 'rocket', say: 'The Catherine Wheel' },
  Storm:    { hp: 580, w: 26, r: 2.4,  speed: 2.4, does: 'big', mat: 'soft',  moves: ['bolts', 'spray', 'bolts', 'call'], calls: 'cloud', say: 'The Storm' },
  Moon:     { hp: 800, w: 28, r: 2.5,  speed: 2.0, does: 'big', mat: 'soft',  moves: ['ring', 'charge', 'spray', 'call'], calls: 'star', say: 'The Moon' },
};

// twist: what's wrong with the lift there. packs: [what, how many], picked from in turn and then by chance.
export const DEPTS = [
  { name: 'Furniture', twist: null,    sign: 'Get them off my lift',     packs: [['stool', 6], ['chair', 2], ['stool', 7], ['chair', 3]], first: [['stool', 3], ['stool', 4], ['stool', 6], ['chair', 2], ['stool', 7]], big: 'Wardrobe', every: 2.9 },
  { name: 'Kitchen',   twist: 'butter', sign: 'Butter on the floor',      packs: [['egg', 6], ['toaster', 2], ['egg', 8], ['chair', 2]], first: [['egg', 6], ['toaster', 1]], big: 'Fridge', every: 3.2 },
  { name: 'Toys',      twist: 'turn',  sign: 'The floor goes round',     packs: [['doll', 2], ['jack', 2], ['clock', 2], ['dollet', 6]], first: [['doll', 2], ['clock', 2], ['jack', 2]], big: 'Matryona', every: 3.1 },
  { name: 'Music',     twist: 'thump', sign: 'Mind the beat',            packs: [['drum', 4], ['tuba', 1], ['clock', 4], ['tuba', 2], ['drum', 3]], first: [['drum', 3], ['tuba', 1]], big: 'Piano', every: 3.0 },
  { name: 'Fireworks', twist: 'bang',  sign: 'Everything goes off',      packs: [['rocket', 4], ['wheel', 1], ['egg', 12], ['wheel', 2], ['rocket', 5]], first: [['rocket', 4], ['stool', 7], ['wheel', 1]], big: 'Catherine', every: 2.6 },
  { name: 'Weather',   twist: 'wind',  sign: 'Hold on to your hat',      packs: [['cloud', 2], ['snowman', 2], ['stool', 7], ['cloud', 3], ['drum', 4]], first: [['cloud', 2], ['snowman', 1]], big: 'Storm', every: 2.6 },
  { name: 'Planets',   twist: 'float', sign: 'Nothing weighs what it did', packs: [['star', 12], ['planet', 2], ['rocket', 4], ['planet', 3], ['wheel', 2]], first: [['star', 12], ['planet', 1]], big: 'Moon', every: 2.4 },
];
export const ROOF = DEPTS.length * FLOORS;            // the last floor anyone built
export const TWISTS = ['butter', 'turn', 'thump', 'bang', 'wind', 'float'];

// Presents. `most` is how often you can have one.
export const GIFTS = {
  fan:      { say: 'Two more barrels', most: 3 },
  quick:    { say: 'Faster hands', most: 3 },
  hops:     { say: 'Balls that hop on', most: 3 },
  bowl:     { say: 'Bowling balls', most: 3 },
  pop:      { say: 'Balls that burst', most: 3 },
  back:     { say: 'Eyes in the back', most: 2 },
  yoyo:     { say: 'Yo-yos', most: 3 },
  helper:   { say: 'An apprentice', most: 2 },
  helium:   { say: 'Helium', most: 3 },
  dough:    { say: 'Balls that grow', most: 2 },
  umbrella: { say: 'An umbrella', most: 3 },
  heart:    { say: 'A stout heart', most: 3 },
};
