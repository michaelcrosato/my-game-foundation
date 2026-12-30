// Everything that can object, everything that can be given, and the words for it. Plain data.

/** hp, speed, size and what it's worth. The way each one behaves is in foes.js. */
export const KINDS = {
  goose: { hp: 1.5, sp: 4.7, r: 0.5, pts: 10, many: 'THE GEESE', cost: 1 },
  wasp: { hp: 0.7, sp: 6.4, r: 0.34, pts: 8, many: 'THE WASPS', cost: 0.55, flies: true },
  ex: { hp: 3, sp: 2.6, r: 0.5, pts: 20, many: 'YOUR EXES', cost: 1.7 },
  goat: { hp: 4, sp: 2.8, r: 0.66, pts: 25, many: 'THE GOATS', cost: 2 },
  piper: { hp: 6, sp: 1.9, r: 0.55, pts: 30, many: 'THE BAND', cost: 2.6 },
  hedge: { hp: 13, sp: 1.8, r: 1.1, pts: 45, many: 'THE HEDGES', cost: 3.6, heavy: true },
  sprig: { hp: 1.5, sp: 3.9, r: 0.45, pts: 8, many: 'THE SMALL HEDGES', cost: 0.8 },
  cupid: { hp: 6, sp: 2.4, r: 0.55, pts: 35, many: 'THE CUPIDS', cost: 2.8, flies: true },
  raptor: { hp: 3.4, sp: 6.2, r: 0.62, pts: 30, many: 'THE DINOSAURS', cost: 2 },
  tier: { hp: 16, sp: 5.2, r: 0.95, pts: 60, many: 'THE REST OF THE CAKE', cost: 5, heavy: true },
  mower: { hp: 210, sp: 7, r: 1.45, pts: 500, many: 'THE GARDENER', boss: true, heavy: true },
  cake: { hp: 540, sp: 3, r: 1.9, pts: 900, many: 'THE CAKE', boss: true, heavy: true },
  ufo: { hp: 1250, sp: 4.4, r: 2.1, pts: 1400, many: 'THE NEIGHBOURS', boss: true, heavy: true, flies: true },
  you: { hp: 460, sp: 7, r: 0.6, pts: 900, many: 'YOU', boss: true },
  moon: { hp: 3700, sp: 0, r: 5.4, pts: 5000, many: 'THE MOON', boss: true, heavy: true, flies: true },
};

/** What can object. `rule` stays in force for the rest of the wedding, `spawn` joins the crowd for good. */
export const OBJECTIONS = {
  geese: { say: 'THE GEESE OBJECT', spawn: 'goose' },
  dinosaurs: { say: 'THE DINOSAURS OBJECT', spawn: 'raptor' },
  rocks: { say: 'THE MOON OBJECTS', then: 'FROM OVER THERE', rule: 'rocks', book: 'the moon, from over there' },
  wasps: { say: 'THE WASPS OBJECT', spawn: 'wasp' },
  exes: { say: 'YOUR EX OBJECTS', then: 'ALL OF THEM', spawn: 'ex' },
  goats: { say: 'THE GOATS OBJECT', spawn: 'goat' },
  lawn: { say: 'THE LAWN OBJECTS', rule: 'lawn' },
  gardener: { say: 'THE GARDENER OBJECTS', boss: 'mower' },
  weather: { say: 'THE WEATHER OBJECTS', rule: 'weather' },
  band: { say: 'THE BAND OBJECTS', spawn: 'piper' },
  hedges: { say: 'THE HEDGES OBJECT', spawn: 'hedge' },
  cake: { say: 'THE CAKE OBJECTS', boss: 'cake' },
  dj: { say: 'THE DJ OBJECTS', rule: 'dj' },
  fireworks: { say: 'THE FIREWORKS OBJECT', rule: 'fireworks' },
  ghosts: { say: 'EVERYONE YOU SHOT OBJECTS', ghosts: true },
  cupids: { say: 'THE CUPIDS OBJECT', spawn: 'cupid' },
  neighbours: { say: 'THE NEIGHBOURS OBJECT', boss: 'ufo' },
  gravity: { say: 'GRAVITY OBJECTS', rule: 'gravity' },
  you: { say: 'YOU OBJECT', boss: 'you' },
  moon: { say: 'THE MOON OBJECTS', then: 'IN PERSON', boss: 'moon', book: 'the moon, in person' },
};

/** What happens to things that object a second time. */
export const AGAIN = {
  fire: { say: 'ON FIRE', count: 0.8 },
  giant: { say: 'BUT GIANT', count: 0.42 },
  tiny: { say: 'TINY, AND MORE', count: 2.1 },
  drunk: { say: 'DRUNK', count: 1.2 },
  kids: { say: 'WITH THEIR CHILDREN', count: 0.7 },
  boom: { say: 'HOLDING FIREWORKS', count: 0.8 },
};

/** Two of these come straight after the first objection; the one that's left turns up in the storm. */
export const STRANGE = ['dinosaurs', 'rocks', 'hedges'];
/** The four parts of the day. first: always opens it. news: some of these, shuffled. last: always ends it. knows: who is about already, if you start later. */
export const ACTS = [
  { name: 'The garden', from: 'the garden', first: null, news: ['wasps', 'exes', 'goats', 'lawn'], take: 1, again: 0, last: 'gardener', knows: ['geese', 'dinosaurs', 'rocks', 'wasps', 'exes'] },
  { name: 'The storm', from: 'the storm', first: 'weather', news: ['band', 'hedges', 'dinosaurs', 'rocks'], take: 2, again: 1, last: 'cake', knows: ['band', 'hedges', 'goats'] },
  { name: 'The evening do', from: 'the evening do', first: 'dj', news: ['fireworks', 'ghosts', 'cupids'], take: 3, again: 0, last: 'neighbours', knows: ['fireworks', 'cupids'] },
  { name: 'Up', from: 'space', first: 'gravity', news: ['you'], take: 1, again: 2, last: 'moon', knows: [] },
];
export const COUNT = 20;

/** The gifts that change what comes out of the bottle. */
export const GUNS = ['forks', 'magnum', 'toaster', 'bowling', 'trampoline', 'poppers', 'lights', 'espresso'];
/** Wedding gifts. Each one stacks. */
export const GIFTS = {
  toaster: { say: 'A toaster', does: 'Hot toast that hunts' },
  forks: { say: 'Cutlery for twelve', does: 'Forks fan out beside every cork' },
  espresso: { say: 'An espresso machine', does: 'You fire and run a lot faster' },
  fondue: { say: 'A fondue set', does: 'What falls leaves hot cheese' },
  doves: { say: 'A pair of doves', does: 'They dive at whatever comes near' },
  trampoline: { say: 'A trampoline', does: 'Corks bounce on to the next' },
  disco: { say: 'A disco ball', does: 'A twirl throws light all round' },
  blender: { say: 'A blender', does: 'Your twirl is wider and grinds' },
  lights: { say: 'Fairy lights', does: 'Hits spark across to others' },
  magnum: { say: 'A magnum', does: 'Huge corks that go right through' },
  siphon: { say: 'A soda siphon', does: 'Longer fizz, and it fills faster' },
  bowling: { say: 'A bowling set', does: 'Every few corks, a bowling ball' },
  gnome: { say: 'A garden gnome', does: 'He has a slingshot' },
  casserole: { say: 'A casserole dish', does: 'Two more flowers' },
  vacuum: { say: 'A vacuum cleaner', does: 'Swallows what is thrown at you' },
  cuckoo: { say: 'A cuckoo clock', does: 'A long run stops the time' },
  poppers: { say: 'Party poppers', does: 'What you hit last goes bang' },
  goose: { say: 'A goose', does: 'This one likes you' },
};

/** What the vicar says before each one. */
export const ASKS = [
  'Dearly beloved. Any objections?', 'Moving on. Anybody else?', 'Any objections from people?', 'I do have to ask.', 'Last call. Any objections?',
  'Weather permitting: any objections?', 'I have lost my page. Objections?', 'Please, nobody say anything.', 'We are so nearly there. Anyone?', 'Not you, geese. Anybody else?',
  'Lovely evening. Any objections?', 'I can stay until ten. Objections?', 'Any objections from the living?', 'Speak now, or, please, never.', 'I am going to say it quickly.',
  'Is anyone left? Objections?', 'I never trained for this. Anyone?', 'Any objections, on any planet?', 'Nobody look up. Objections?', 'One last time. Any objections?',
];
