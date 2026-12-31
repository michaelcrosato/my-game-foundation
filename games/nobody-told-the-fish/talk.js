// What everybody says, and what the show tells the screens.
export const shared = { talk: [], tag: null, fresh: null, marker: null, told: 0, lift: 0, flash: 0 };

const IDLE = {
  plum: ['Lovely and wet today.', 'Mind the current.', 'I could swim for ever.', 'Water\'s nice. Isn\'t it?', 'You\'re not from round here.', 'Do you get this dry skin too?', 'It\'s very bright for a Tuesday.', 'I\'ve been round here four times.', 'Have we met? I forget.', 'Quiet tide this morning.'],
  queue: ['Number 9 should be along.', 'There\'s a queue, you know.', 'I was before the yellow one.', 'Twelve years I\'ve been waiting.', 'He pushed in.', 'Is this the queue for the bus?'],
  puffer: ['I am perfectly calm.', 'Nobody startle me, please.', 'I\'m thin, really.', 'Don\'t make me do it.'], sprat: ['Left! Left! Right! Left!', 'Who are we following?', 'Not me. I follow him.'], sword: ['Careful. Pointy.', 'En garde. Sorry. Habit.', 'I open the post for everyone.'], turtle: ['No rush.', 'I\'ll be there by spring.'], ray: ['Hop on. Shoes off.', 'I\'m a blanket with plans.'],
  angler: ['Is it on? Is my light on?', 'Come closer. No reason.', 'It\'s usually darker.'], crab: ['We knew.', 'Saw it go. About six.', 'Nobody asks a crab.', 'We walk. We\'ve always walked.'], octopus: ['Any requests? Anything in C?', 'I play all four hands.'], jelly: ['Bloop.'],
};
const TOLD = {
  plum: ['What water? Where?', 'Oh. Oh no.', 'You might have said.', 'Then what have I been...', 'Since when?', 'Well, that\'s Tuesday ruined.', 'I felt fine till you spoke.'], queue: ['And the bus?', 'I\'ve lost my place now.', 'Typical.'], puffer: ['I SAID CALM.', 'Hff!'], sprat: ['Aaaah!', 'Follow him! No, down!', 'All of us?'], sword: ['Timber!', 'Point taken.'], turtle: ['Bit sudden.', 'Upside down again.'], ray: ['Down we go, then.', 'I\'ll just lie here.'], angler: ['Who turned the sea off?'],
  crab: ['Yes. We know.', 'Told you. We told everyone.', 'Old news.'], octopus: ['Wrong key!', 'Mid-song? Really?'], jelly: ['Blop.'], boat: ['Thought it was quiet.'], whale: ['OH.'],
};
const FORGOT = ['What was I saying?', 'Lovely water.', 'Where was I? Swimming.', 'Ah. That\'s better.'];
const turn = new Map(), next = (list, key) => { const i = turn.get(key) ?? 0; turn.set(key, i + 1); return list[(i + key.length) % list.length]; };
export const idleLine = (k) => next(IDLE[k] ?? IDLE.plum, `i${k}`), toldLine = (k) => next(TOLD[k] ?? TOLD.plum, `t${k}`), forgotLine = () => next(FORGOT, 'f');

export const TAGS = {
  boot: ['A left boot', 'The right one is in Portugal.'], teapot: ['A teapot', 'Still warm. Best not to ask.'], teeth: ['Somebody\'s teeth', 'They were smiling when I found them.'], gnome: ['A garden gnome', 'Been fishing here since 1974. Nothing yet.'], piano: ['A piano', 'Not lost, says the octopus. Borrowed.'],
  bottle: ['A message in a bottle', '"Please send more bottles."'], phone: ['A telephone', 'Eleven missed calls. All from the sea.'], clock: ['A grandfather clock', 'It stopped when the tide did.'], bath: ['A bath', 'With its own plug. Smaller.'], umbrella: ['An umbrella', 'Dry for the first time.'],
  car: ['A small yellow car', 'Parked. There\'s a ticket on it.'], duck: ['A rubber duck', 'The only one here who isn\'t surprised.'], door: ['A front door', 'Locked. Fair enough.'], ring: ['A wedding ring', 'She said yes. Then she sneezed.'],
};
export const GOALS = ['Find something louder. There\'s a bell in the church tower.', 'Louder still. Ring at that ship, then get its foghorn.', 'Blow the horn at the whale when the plug\'s shadow is on the plughole.', ''];
