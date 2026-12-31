// Everything that can stand on the hill, what it does when it stands beside something else, and the letters. Plain words and numbers.

/** say: its name. a: in a sentence. heat: how warm it is alone. */
export const KINDS = {
  house: { say: 'Cottage', a: 'a cottage', heat: 1.1 }, tree: { say: 'Pine', a: 'a pine', heat: 0.8 }, bench: { say: 'Bench', a: 'a bench', heat: 0.8 }, fire: { say: 'Fire', a: 'a fire', heat: 1.7 },
  oven: { say: 'Bread oven', a: 'a bread oven', heat: 1.6 }, tub: { say: 'Hot tub', a: 'a hot tub', heat: 1.5 }, sheep: { say: 'Sheep', a: 'a sheep', heat: 1 }, cat: { say: 'Cat', a: 'a cat', heat: 0.9 },
  lamp: { say: 'Lamp', a: 'a lamp', heat: 1 }, bed: { say: 'Flower bed', a: 'a flower bed', heat: 0.8 }, band: { say: 'Bandstand', a: 'a bandstand', heat: 1.2 }, tea: { say: 'Tea stall', a: 'a tea stall', heat: 1.4 },
  bees: { say: 'Beehive', a: 'a beehive', heat: 0.9 }, swing: { say: 'Swing', a: 'a swing', heat: 0.8 }, books: { say: 'Book cart', a: 'a book cart', heat: 1 }, kite: { say: 'Kite', a: 'a kite', heat: 0.7 },
  scope: { say: 'Telescope', a: 'a telescope', heat: 0.8 }, stage: { say: 'Puppet stage', a: 'a puppet stage', heat: 1.2 },
};
/** What the snowman sends, by how many things have woken. */
export const GIFTS = [['house', 'tree', 'bench', 'fire'], ['oven', 'tub'], ['sheep', 'cat'], ['lamp', 'bed'], ['band', 'tea'], ['bees', 'swing'], ['books', 'kite'], ['scope', 'stage']];

/** What sleeps under the snow. u, v: where on the hill, across and up. w, d: how many squares it takes. */
export const MARKS = {
  bell: { say: 'the old bell', u: 0.24, v: 0.24, w: 1, d: 1 }, pond: { say: 'the duck pond', u: 0.76, v: 0.3, w: 2, d: 2 }, round: { say: 'the roundabout', u: 0.22, v: 0.52, w: 2, d: 2 }, bear: { say: "the bear's den", u: 0.86, v: 0.6, w: 1, d: 1 },
  mill: { say: 'the windmill', u: 0.06, v: 0.78, w: 1, d: 1 }, spring: { say: 'the hot spring', u: 0.62, v: 0.68, w: 1, d: 1 }, balloon: { say: 'the balloon', u: 0.86, v: 0.92, w: 1, d: 1 }, elder: { say: 'the oldest tree', u: 0.42, v: 1, w: 3, d: 2 },
};

// ---- when this stands beside that ----
// name, then who comes and what they do there: who:pose:where:with. Where: gap (between the two), a or b (on it, in it), by a, by b (in front of it).
// Then what stays: +wreath@house hangs a wreath on the house, ~line strings something from one to the other.
const LIST = `
house house | Good neighbours | folk:wave:gap ~line
house tree | A wreath for the door | bird:hop:by b +wreath@house
house bench | Somebody to wave at | folk:wave:b
house fire | Toast | folk:stand:gap:toast
tree tree | A squirrel moves in | squirrel:run:gap
tree bench | Forty winks | folk:nap:b
tree fire | Roast chestnuts | folk:stand:gap:nut squirrel:beg:by a
bench fire | Warm feet | folk:sit:a:mug
bench bench | A game of draughts | folk:sit:a folk:sit:b:board
fire fire | A song and a half | folk:sing:gap folk:dance:by a
house oven | Fresh bread | folk:carry:gap:bread
oven tree | Pine-cone biscuits | squirrel:beg:by a:bun
oven bench | Crumbs | bird:hop:by b bird:hop:gap bird:hop:by a
oven fire | Something is burning | folk:panic:gap
oven tub | A bun in the bath | folk:soak:b:bun
oven oven | Twice as many buns | folk:carry:gap:bun
house tub | Towels on the line | folk:soak:b ~line
tree tub | Pine-needle bath | folk:soak:b squirrel:beg:by b
fire tub | Hotter, please | folk:soak:b:steam folk:soak:b
tub tub | The big splash | folk:splash:a folk:splash:b
bench tub | Next, please | folk:sit:a:towel folk:soak:b
house sheep | Jumpers for everybody | folk:dance:gap
sheep sheep | Counting sheep | sheep:leap:gap folk:nap:by a
sheep tub | Shrunk in the wash | folk:shrug:gap +shrunk@sheep
bed sheep | Who ate the flowers? | folk:shrug:gap +petals@sheep
bench sheep | A knitting lesson | folk:sit:a:yarn
sheep tree | Wool on every branch | bird:hop:by b +wool@tree
cat sheep | The cat rides the sheep | cat:ride:b
fire sheep | A very warm sheep | sheep:sleep:gap
cat house | Lord of the doormat | cat:sleep:by b
cat fire | The best place in the world | cat:sleep:gap
cat oven | Stop, thief! | cat:run:by b:bun folk:chase:by b
cat tub | The cat disapproves | cat:stare:gap folk:soak:b
cat cat | Kittens | kitten:run:gap kitten:hop:by a kitten:hop:by b
cat tree | Up, but not down | cat:perch:b folk:wave:by b
bench cat | A lap | folk:sit:a:cat
lamp tree | Lights in the branches | folk:wave:by b +lights@tree
house lamp | One more page | folk:sit:gap:book
bench lamp | Waiting for somebody | folk:sit:a:heart folk:sit:a
lamp lamp | A string of lights | folk:dance:gap ~lights
lamp tub | A midnight dip | folk:soak:b folk:soak:b
bed house | Flowers on the sill | folk:stand:by b:can +sill@house
bed tree | Blossom | bird:hop:by b +blossom@tree
bed bench | Just looking | folk:sit:b:heart
bed bed | The prize pumpkin | folk:dance:by a pumpkin:sit:gap
bed cat | Somebody has been digging | cat:dig:gap
bed oven | Pumpkin pie | folk:carry:gap:pie
bed bear | The bear smells the roses | bear:sniff:gap
band house | Everyone knows this one | folk:sing:gap folk:sing:by b
band bench | A full house | folk:clap:b folk:clap:b
band sheep | The baa-ritone | sheep:sing:gap
band tub | Singing in the bath | folk:sing:b
band fire | Campfire songs | folk:dance:gap folk:sing:by b
band tree | The dawn chorus | bird:sing:by b bird:sing:gap bird:sing:by a
band cat | The other violin | cat:sing:gap
band band | A proper orchestra | folk:play:gap:horn folk:play:by a:horn
bench tea | Tea for two | folk:sit:a:mug folk:sit:a:mug
house tea | Just popping in | folk:carry:gap:mug
oven tea | Cake | folk:stand:gap:pie folk:stand:by b:mug
cat tea | Who had the cream? | cat:sleep:by b
band tea | A tea dance | folk:dance:gap:heart folk:dance:by a
fire tea | The kettle is on | folk:stand:gap:mug
tea tub | Tea in the bath | folk:soak:b:mug
sheep tea | One lump or two | sheep:beg:gap
bed bees | Honey | bee:buzz:gap bee:buzz:by a bee:buzz:by b
bees tree | Apples | folk:stand:by b:apple +fruit@tree
bees tea | Honey in it | folk:stand:gap:mug bee:buzz:by b
bees oven | Honey cake | folk:carry:gap:pie bee:buzz:by a
bees cat | A lesson learned | cat:run:by b bee:chase:by b
bees sheep | A fluffy mistake | bee:buzz:b bee:buzz:by b
swing tree | Higher! | folk:swing:a
swing house | Home before dark | folk:swing:a folk:wave:by b
sheep swing | The sheep's turn | sheep:swing:b
cat swing | Hold on tight | cat:swing:b
bench swing | Push me again | folk:swing:b folk:clap:a
bed swing | Over the tulips | folk:swing:b
bench books | One more chapter | folk:sit:a:book
books fire | Ghost stories | folk:sit:gap:book ghost:float:by b
books tree | Shade and a story | folk:nap:by b:book
books cat | Sitting on the page | cat:sleep:by a
books house | Overdue since spring | folk:carry:gap:book
books sheep | Goodnight, sheep | sheep:sleep:gap folk:sit:by a:book
books tub | Page forty is wet | folk:soak:b:book
kite tree | Stuck again | folk:shrug:by b +kite@tree
kite sheep | The sheep takes off | sheep:fly:b
house kite | Wind from the west | folk:stand:gap
bench kite | A sky to look at | folk:sit:a
cat kite | The chase | cat:run:by a
kite kite | In a tangle | folk:shrug:gap
bench scope | The first star | folk:sit:a:heart
house scope | Up past bedtime | folk:stand:by a
cat scope | The wrong end | cat:stare:gap
lamp scope | Turn that off! | folk:panic:gap
scope sheep | Counting them properly | sheep:stare:gap
bench stage | Encore! | folk:clap:a folk:clap:a
sheep stage | A star is born | sheep:dance:gap
house stage | Opening night | folk:clap:gap folk:clap:by a
cat stage | The lead walks off | cat:run:by b
band stage | A musical | folk:dance:gap folk:sing:by a
stage tree | A play in the woods | squirrel:beg:gap squirrel:beg:by b
bell house | Dinner time | folk:chase:by a
bell cat | The cat rings the bell | cat:swing:a
bell tree | Bats? No, birds | bird:hop:gap bird:hop:by a
bench pond | Gone fishing | folk:sit:a:rod
house pond | Bread for the ducks | folk:stand:gap:bread duck:beg:by a
pond tub | Ducks in the bath | duck:soak:b duck:soak:b
cat pond | Very, very still | cat:stare:gap
oven pond | A queue of ducks | duck:beg:gap duck:beg:by a duck:beg:by b
pond tree | A duck house | duck:sleep:gap
pond sheep | The sheep learns to swim | sheep:float:a
round sheep | The real one | sheep:leap:gap
house round | One more go | folk:chase:by a
band round | The fair is here | folk:dance:gap folk:dance:by b
bench round | Too dizzy | folk:nap:a
bear oven | The bear joins the queue | bear:beg:gap folk:stand:by b
bear tub | The bear has a bath | bear:soak:b
bear band | The bear plays the tuba | bear:play:gap:horn
bear bees | The bear finds the honey | bear:dance:gap bee:buzz:gap
bear house | Somebody's at the door | bear:beg:gap
bear bench | Room for one more | bear:sit:b
bear tea | A very small cup | bear:beg:gap:mug
bear tree | A good scratch | bear:dance:gap
bear fire | Bear hugs | bear:sleep:gap folk:nap:gap
mill oven | Flour | folk:carry:gap:bag
house mill | The miller's holiday | folk:nap:gap
kite mill | A good wind | folk:dance:gap
cat mill | Mice? | cat:stare:gap
spring tub | Straight from the ground | folk:soak:b:steam folk:soak:b
house spring | Hot water at last | folk:dance:gap
sheep spring | Sheep on top | sheep:geyser:b
bench spring | Do not sit here | folk:geyser:b
cat balloon | A stowaway | cat:fly:b
balloon house | Postcards | folk:wave:gap
balloon sheep | A sheep with a view | sheep:fly:b
bench elder | Petals in the tea | folk:sit:a:mug
elder house | The best address on the hill | folk:wave:gap
cat elder | A thousand branches | cat:sleep:gap
band elder | A concert for a tree | folk:sing:gap folk:sing:by a
up tree | A treehouse, more or less | folk:wave:by b
up bench | The best seat on the hill | folk:sit:b
up fire | A beacon | folk:dance:by b
up tub | A bath with a view | folk:soak:b folk:soak:b
up sheep | How did it get up there? | folk:shrug:by b
up cat | The cat on the roof | cat:sleep:by b
up lamp | A lighthouse, nearly | folk:wave:by b
up bed | A roof garden | bee:buzz:b
up band | A rooftop concert | folk:sing:b folk:clap:by b
up tea | Tea upstairs | folk:stand:by b:mug
up bees | Honey from above | bee:buzz:b bee:buzz:b
up swing | Is that safe? | folk:swing:b
up books | The top shelf | folk:sit:by b:book
up kite | More wind up here | folk:wave:by b
up scope | Stargazing | folk:stand:by b
up stage | The gods | folk:clap:by b
up oven | Buns by basket | folk:stand:by b:bun
`;
export const keyOf = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
/** key: { name, a, b, acts: [{ who, pose, where, prop }], deck: { what, on } or null, link } */
export const MEET = {};
for (const line of LIST.trim().split('\n')) {
  const [pair, name, rest] = line.split('|').map((s) => s.trim()), [a, b] = pair.split(' '), acts = []; let deck = null, link = null;
  for (const m of rest.matchAll(/([+~])(\w+)(?:@(\w+))?|(\w+):(\w+):(by [ab]|gap|[ab])(?::(\w+))?/g)) { if (m[1] === '+') deck = { what: m[2], on: m[3] }; else if (m[1] === '~') link = m[2]; else acts.push({ who: m[4], pose: m[5], where: m[6], prop: m[7] ?? null }); }
  MEET[a === 'up' ? `up|${b}` : keyOf(a, b)] = { name, a, b, acts, deck, link };
}
export const TOTAL = Object.keys(MEET).length;

export const NAMES = ['Nell', 'Otto', 'Wim', 'Ada', 'Bram', 'Tilly', 'Joost', 'Inge', 'Moss', 'Pip', 'Hanna', 'Floor', 'Gus', 'Edda', 'Sam', 'Roos', 'Ivo', 'Marlo'];

// ---- the letters ----
export const HELLO = ['Dear neighbour,', 'The hill is yours to build on. It is a little cold. I like that, but I am told it isn\'t for everyone.'];
/** What woke. */
export const WOKE = {
  bell: 'I heard the bell. I had forgotten it could do that.', pond: 'The ducks are back, and they are talking about me.', round: 'Someone is on the roundabout. I went round once. My head came off.',
  bear: 'You have woken the bear. I sat beside him all winter, and I believe we were friends.', mill: 'The mill is turning. It makes a draught, thank you.', spring: 'There is hot water coming out of the ground. I have moved my chair.',
  balloon: 'I found the balloon under my hat stand. I wonder how far it goes.',
};
/** What he sends with it, by how many have woken. */
export const SENT = [null,
  'Here are an oven and a bathtub. I got into the tub once, and lost a foot.', 'These two followed me up the hill. The sheep thinks we are related.', 'A lamp, and some flowers. They keep looking at me and wilting.',
  'A bandstand, and a stall for tea. I can\'t hold a cup for long, but I like the noise.', 'Bees, and a swing. I am the wrong shape for both.', 'My books. The ending of the blue one is very hot. And a kite.', 'My telescope. I only ever used it to look at your windows. And my puppets: be nice to them.', 'I have nothing left to send. The suitcase is nearly packed.'];
export const BYE = ['Dear neighbour,', 'So that is what the old tree looks like. In all my winters I never stayed long enough to see it.', 'The balloon is ready. I hear it is winter somewhere. Leave a light on, and one cold corner, and I will come and see what you have done with the place.'];
export const SIGN = 'Yours, coldly';
