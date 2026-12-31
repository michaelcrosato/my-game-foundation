// Everything anybody says in the house. A small language: see script.js for how it is read.
//   who~mood: words        {id|words} is a thing you can take away and tell somebody else
//   > what you say         with what follows it, two spaces in.  > (cond) ... only when it's true
//   [do something]         [if cond] ... [else] ... [end]
//   @who intro|ask id "chip" if cond|tell word|leak word|idle|come
export const WORDS = {
  lift: { say: 'Somebody is stuck in the lift', to: { odile: 'Somebody is stuck in your lift' }, tag: 'Somebody in the lift', from: 'emil' },
  stars: { say: 'Have you looked at the stars?', tag: 'All those stars', from: null },
  kettle: { say: 'It was my kettle that did it', tag: 'It was my kettle', from: null, secret: true },
  crank: { say: 'I’m looking for the lift crank', tag: 'The lift crank', from: 'odile' },
  cat: { say: 'About that cat', tag: 'The cat', from: null },
  banging: { say: 'About the banging at night', tag: 'The banging', from: null },
  waltz: { say: 'Hettie sews to Teo’s waltz', to: { teo: 'Hettie sews to your waltz' }, tag: 'She sews to his waltz', from: 'hettie', secret: true },
  ears: { say: 'Teo is losing his hearing', tag: 'Teo’s ears', from: 'teo', secret: true },
  rolls: { say: 'The baker needs hands', tag: 'Two hundred rolls', from: 'timur' },
  yeast: { say: 'Timur’s old dough has died', to: { hettie: 'Timur’s Grandfather has died' }, tag: 'Grandfather is dead', from: 'timur', secret: true },
  jar: { say: 'Hettie has a jar that growls', to: { hettie: 'How’s your jar?' }, tag: 'The jar that growls', from: 'hettie' },
  dark: { say: 'Juno is afraid of the dark', tag: 'Afraid of the dark', from: 'juno', secret: true },
  mum: { say: 'Juno is all alone tonight', tag: 'Juno’s mum works nights', from: 'juno' },
  ghost: { say: 'They say a ghost mends things', tag: 'The ghost who mends', from: null },
  mender: { say: 'It’s Ilya who mends things', tag: 'Who the ghost is', from: 'ilya', secret: true },
  suitcase: { say: 'Ilya has packed his suitcase', tag: 'Ilya’s suitcase', from: 'ilya' },
  lamp: { say: 'Mr Rook stole a lighthouse lamp', tag: 'The stolen lamp', from: 'rook', secret: true },
  room: { say: 'What’s behind the ninth door?', tag: 'The ninth door', from: null },
  letters: { say: 'There are eight letters coming', tag: 'Eight letters', from: 'emil', secret: true },
  sold: { say: 'The house has been sold', tag: 'The house is sold', from: 'odile', secret: true },
  file: { say: 'Page one says nobody talks here', tag: 'Page one of the file', from: 'emil' },
};

export const RUMOUR = {
  map: {
    hettie: 'You’re the one who picked us off a map. With a pin. With your eyes shut. The shaft carries, dear, I hear everything.',
    timur: 'You’re the one who threw a KNIFE at a map!',
    juno: 'Are you the knife thrower? Can you do it at me?',
    teo: 'The knife thrower from the circus. Forgive me, I expected somebody taller.',
    ilya: 'You’re the circus person. Is it true about the lion?',
    rook: 'Lion tamer, they say. Good. This house wants a lion.',
    odile: 'And no lions. It’s in the house rules. I wrote it in just now.',
    mara: 'You’re the lion tamer! The whole ward has heard.',
  },
  job: {
    hettie: 'You work at the aquarium. The shaft carries, dear, I hear everything.',
    timur: 'You’re the one who trains the SHARKS!',
    juno: 'Is it true a shark bit you? Which bit?',
    teo: 'Ah. The one with the shark. My sympathies about the leg.',
    ilya: 'Sorry, I don’t want to stare. Which one’s the wooden leg?',
    rook: 'Lost a leg to a shark, they say. My respects.',
    odile: 'And no sharks in the bath. It’s in the house rules. I wrote it in just now.',
    mara: 'You’re the one with the wooden leg! I’m a nurse, you know. That’s very good work.',
  },
  quiet: {
    hettie: 'You want to be where nobody knows you. The shaft carries, dear. Nobody says that unless they’re hiding.',
    timur: 'You’re the one on the RUN!',
    juno: 'Are you on the run? I’m in space, so I can’t tell anybody.',
    teo: 'The spy. Forgive me, one hears things. Fewer than one used to.',
    ilya: 'You’re the spy. I won’t say anything. I never do.',
    rook: 'A spy, they say. About time. What kept you?',
    odile: 'And spies wipe their feet. It’s in the house rules. I wrote it in just now.',
    mara: 'You’re the spy! Don’t worry. Only the hospital knows.',
  },
};

export const STORY = `
@me boot
-: The whole city went out like a match.
-: You did that. You and your kettle.
[word kettle]
emil~afraid: Hello? Is anybody out there? Hello?
-: A voice, from the stairs. Below you, and somehow in the wall.

@emil intro
emil~afraid: Oh, thank goodness. A candle! With a person on it!
emil: I’m in {lift|the lift}. Between two and three. I’ve counted.
> Are you hurt?
  emil~shy: Only in my dignity. I sat down on a cheese roll.
> How long have you been in there?
  emil: Since the lights went. So, four minutes. It’s been a very long four minutes.
> Who are you?
  emil~shy: Emil. I’m nobody. I was just going to be quick and quiet and gone.
emil: Do you live here? You do talk like somebody who lives here.
> I moved in today. The attic.
emil~happy: Today! And this is the first night. What made you come here, of all places?
> I shut my eyes and put a pin in a map.
  [set me=map]
  emil~laugh: A pin! And it could have been the sea.
> I’ve got a job at the aquarium.
  [set me=job]
  emil~happy: With the fish! They must be so restful. They never ask you anything.
> I wanted to be where nobody knows me.
  [set me=quiet]
  emil~sad: Then you’ve picked well. I’ve read about this house. Nobody here says a word to anybody.
emil~shy: What’s it like out there? I’ve only got a wall. It’s quite a plain wall.
> The whole city’s dark. You can see {stars|the stars}.
  emil~happy: All of them? Over the city? Oh. Would you tell people that? Somebody should be told that.
emil: There must be a way to work this thing by hand. Ask whoever has the keys.
emil~afraid: And you’ll come back? You don’t have to talk. Just walk past loudly.
[goal odile]

@emil ask who "Why were you being so quiet?" if chapter=1
emil~shy: I was told to. “In at nine, out by ten, don’t talk to anybody.” It’s my first week.
emil: It’s written down. Everything about my job is written down, except this.

@emil ask bag "What have you got in the bag?" if chapter>1 & !w:letters
emil~shy: Which bag?
> The one you’re sitting on.
  emil~sad: Ah. That bag.
> You’re hugging it.
  emil~sad: It’s been a long night. We’ve become close.
emil~sad: There are {letters|eight letters} in it. One for each door. The house has been bought. Everybody’s to be out by spring.
emil~afraid: I was to push them under and be gone. So that nobody would have to see a face.
> That’s cowardly.
  emil~sad: Yes. I’ve been sitting here for hours with nothing to do but notice that.
> That’s a rotten first week.
  emil~sad: They gave me a badge. I was so pleased about the badge.
emil: Please don’t tell them. Or do. I honestly don’t know which I’d rather.

@emil tell kettle
emil~shock: The whole city? With one kettle?
emil~laugh: Then you’ve stopped me doing my job. I think I like your kettle.
@emil tell cat
emil~afraid: So THAT’S what is on the roof of this lift. I’ve been apologising to it.
emil~shy: I called her Mother Superior. She breathes like one.
[set name.emil]
@emil tell banging
emil~happy: Oh, I can hear them both from here! It isn’t banging. Listen. It’s in three-four time.
@emil tell waltz
emil~happy: She stamps, he knocks, and neither knows? I’m sitting exactly between them. It’s the best seat in the house.
@emil tell ears
emil~sad: That’s why he plays with his shoes off. I can see his feet through the gap. Flat on the floorboards.
@emil tell rolls
emil~sad: Please don’t say rolls. I’m sitting on one.
@emil tell yeast
emil~sad: A hundred and four years old. And nobody sent flowers?
@emil tell jar
emil~afraid: It growls? Is it above me or below me? Don’t tell me.
@emil tell dark
emil~shy: Tell her there’s a grown man in a cupboard who’s been singing the alphabet since nine o’clock.
@emil tell mum
emil: She’s been dropping me things down the gap. A biscuit. A drawing of a rocket. She told me to hold on, Captain’s orders.
@emil tell ghost
emil~afraid: A GHOST? You could have told me about the ghost before you told me about anything else, or not at all!
@emil tell mender
emil~warm: He came past at ten, very softly. He put a cushion through the bars and said sorry. That was him.
@emil tell suitcase
emil~sad: It’s a funny thing. I came to make them all leave, and I don’t want even one of them to.
@emil tell lamp
emil~laugh: One bit a week? In a bread bag? I took a pencil from the office once and gave it back.
@emil tell room
emil: The ninth door? I’ve got eight letters and nine doors on my plan. The ninth just says “shut”.
@emil tell sold
emil~sad: So she knew. All month. And I thought I was the only one with a bag.
@emil idle
emil~shy: You came past loudly. Thank you.

@odile intro
odile~stern: Who is that on my stairs with a naked flame?
> I’m new. I moved in today, in the attic.
  odile~stern: Attic. You left a box on my landing for eleven minutes.
> The lights are out.
  odile~stern: I had noticed. I am the caretaker. I notice for a living.
[open odile]
odile: Odile Brack. Thirty-one years. Feet wiped, prams folded, no bicycles, and don’t feed {cat|that animal}, it has had its dinner.
odile~stern: $R
> You’ve heard about me already?
  odile~sly: It’s an old house. Nobody talks, but it does carry.

@odile tell lift
odile~shock: At this hour? In MY lift?
odile~think: No current, no lift. It wants {crank|the crank}. A big iron handle, so long. You turn it at the bottom and the thing comes down like a bucket.
> Where is it?
  odile~stern: Lent. In the spring of the big snow, to Mrs Wren on the third. One hem, she said. One evening.
> Can I have it?
  odile~stern: So could I, if anybody in this house ever gave anything back. I lent it to Mrs Wren on the third. For one evening. Nine years ago.
odile~stern: Knock. Loudly. Nobody opens in this house. But then nobody ever knocks.
[goal chain]

@odile ask crank "I’ve got the crank!" if has.crank & !up
odile~shock: Give me that. Nine years. It’s got flour on it. And jam. And a tune, somebody has scratched a tune on it.
odile~happy: Well? Don’t stand there. You turn, I’ll count.
[phase crank]

@odile ask know "You know something, don’t you?" if chapter>1 & !w:sold
odile~stern: I know a great many things. When the bins go. Who takes his shoes off and who doesn’t.
odile~sad: Shut the door.
odile~sad: The house is {sold|sold}. Tomorrow at eight. The letter came to me a month ago because I have the keys. I’ve carried it up those stairs every morning and down again every night.
> Why didn’t you tell them?
  odile~sad: Tell whom? I know their dustbins. I don’t know them. How do you begin?
> You began just now.
  odile~warm: Hm. So I did. It’s not as bad as it looks from outside.
odile: You’ll keep it to yourself. Or you won’t. I’m too tired to make a rule about it.

@odile tell stars
odile~stern: I have a hundred and twelve stairs to look at. They don’t sweep themselves by starlight.
odile~warm: Is the big one out? The one like a ladle? My mother used to hang the kitchen on it.
@odile tell kettle
odile~shock: The city. With a kettle.
odile~laugh: Thirty-one years I’ve told people, one plug, one appliance. I’d have it framed if I weren’t so angry.
@odile tell cat
odile~stern: It has no name. It is an animal. I call it That Animal, and it comes, and it gets a sardine. That’s all there is to it.
[set name.odile]
@odile tell banging
odile~stern: Nine years of it. He bangs up, she stamps down. I’ve had to replaster twice. I wrote them each a note. They each put it under the other’s door.
@odile tell waltz
odile~shock: She LIKES it?
odile~think: Then what have I been replastering for?
@odile tell ears
odile~sad: So that’s why he never answers when I tell him about the bins.
odile~warm: I’ll write it down for him. In big letters. I’ve nice handwriting, nobody’s ever asked.
@odile tell rolls
odile~stern: At four every morning I smell that bread and at five I pretend I didn’t. Two hundred? By himself?
@odile tell yeast
odile~sad: The Grandfather? His father brought it here in a hat, in the war. I held the hat.
@odile tell jar
odile~stern: Growling jars are not in the rules. An oversight.
@odile tell dark
odile~sad: That one? She told me she was guarding the landing.
odile~think: I could leave my door open a hand’s width. The lamp shines up the stairs. I needn’t say why.
@odile tell mum
odile~shock: Alone? How long has she… every night?
odile~stern: And nobody told the caretaker. What am I taking care of, then? The doormat?
@odile tell ghost
odile~sly: The banister, the hinge, the third-floor bulb. I thought I was getting forgetful. I put out a glass of milk. It was drunk.
odile~stern: By That Animal, probably.
[word ghost]
@odile tell mender
odile~shock: The thin boy? With the wrong name on his bell?
odile~warm: Eleven months he’s been doing half my work, and I’ve been leaving him notes about his shoes.
[set noticed]
@odile tell suitcase
odile~sad: They all go in the end. They leave the key in an envelope. I’ve a drawer of envelopes.
@odile tell lamp
odile~shock: The LIGHTHOUSE? In a BREAD BAG?
odile~laugh: I carried that bag up for him once. “Heavy loaf,” I said. He said, “It’s rye.”
@odile tell room
[if chapter<3]
odile~stern: Shut. That’s what’s behind it. Shut, and dust, and it’s none of the attic’s business.
odile~sad: It used to be everybody’s.
[else]
[goto odile open]
[end]
@odile tell letters
odile~sad: So that’s who is in my lift. I wondered which of them would have the face to come.
odile~think: None of them, it seems. They sent a boy.
[set ok.odile]
[word sold]
@odile leak sold
odile~stern: You told them.
> Yes. They live here.
  odile~sad: They do. I should have liked to be the one. No. That’s a lie. I should have liked to have been the one.
> I’m sorry.
  odile~warm: Don’t be. I slept for an hour just now. First time in a month.
@odile idle
odile~stern: Feet.

@odile ask key "We need a big table" if chapter=3 & !room.open
[goto odile open]
@odile open
odile~sad: The ninth door. I’ve kept that key round my neck for thirty years. It isn’t locked against burglars.
odile: Every Monday my mother laid the table in there for the whole house. Then somebody didn’t come. Then two. Then she was laying it for the two of us.
> Lay it once more.
  odile~warm: …The cloth will want airing.
> How many chairs?
  odile~warm: Nine. She always said nine doors, nine chairs. The ninth was for whoever knocked.
[open room]
[go odile room]
[go emil room]
[goal gather]

@hettie intro
hettie~sly: Don’t knock like the police, I’ve got pins in my mouth.
hettie: Hettie Wren. Alterations, repairs, and I’ll take in your trousers without being asked.
[open hettie]
hettie~sly: $R
> That’s not quite how it was.
  hettie~laugh: It never is, dear. It’s how it’ll be by Thursday.
> Who told you that?
  hettie~sly: The lift shaft. It’s better than the wireless.
hettie: You’ll hear my machine. And you’ll hear HIM underneath, with {banging|the banging}. Nine years. He’s never once come up to complain to my face.

@hettie tell crank
hettie~think: That great iron thing? I used it to hold the wedding dress up. Then the wedding was off, and I lent it to him downstairs. His piano had a leg gone.
> To Teo? I thought you two don’t speak.
  hettie~shy: I left it on his mat. In a sock. One doesn’t have to speak.
hettie~stern: Nine years, and never a thank-you. Second floor, left. Mind the metronome.
[set chain.teo]

@hettie ask night "You stop when he stops" if t:hettie:banging & !w:waltz
hettie~shy: I beg your pardon?
> The machine. When the piano stops, so do you.
  hettie~shock: That’s… a coincidence of the pedals.
hettie~shy: All right. {waltz|I sew to it.} The waltz, the one he plays when he thinks everybody’s asleep. My foot goes by itself. I’ve done nine years of hems in three-four time.
hettie~sad: Don’t you dare tell him. He’d stop.

@hettie ask dress "Whose is the wedding dress?" if chapter>1
hettie~sad: Nobody’s. They didn’t marry. She never fetched it, he never paid for it.
hettie~sly: So I let it out for this one, and take it in for that one, and it never fits anybody. I think it’s waiting to see who comes.

@hettie tell lift
hettie~sly: I know, dear. Polite young man. He’s got as far as Q.
@hettie tell stars
hettie~warm: I turned my machine to the window. You can thread a needle by them. I haven’t threaded a needle without swearing since I was fifty.
@hettie tell kettle
hettie~laugh: One kettle! Wait till I tell… 
hettie~think: Well. Who would I tell?
@hettie tell cat
hettie~warm: Bobbin? She sleeps in the button box. She’s mine, she only visits the others to be polite.
[set name.hettie]
@hettie tell banging
hettie~stern: Broom handle, on his ceiling, on my floor. Bang, bang-bang. So I give him my heel. Stamp, stamp-stamp.
hettie~think: It’s odd, though. He only ever does it when I’m good.
@hettie tell ears
hettie~shock: Teo is?
hettie~sad: Then he can’t hear the machine. He… oh. Oh, he’s got his shoes off. He’s feeling for it. Through the floor.
hettie~sad: He isn’t banging at me. He’s asking me to go on.
> Go and knock.
  hettie~shy: At his door? With what face?
  > That one’s fine.
    hettie~warm: Hold my pins.
> Stamp back.
  hettie~warm: I’ll do better than stamp. Hold my pins.
[set pair]
[go hettie teo]
[set ok.hettie]
[set ok.teo]
@hettie tell rolls
hettie~stern: And with what does he think he’s going to hold a roll, with those great hands? If I weren’t in the middle of a hem…
@hettie tell yeast
hettie~shock: Grandfather? Died?
hettie~sly: Nonsense. He’s behind the buttons.
hettie: Timur gave me a spoonful in a jar the winter I was ill. I’ve fed it every Sunday. It’s in {jar|that jar}. It growls. I call it Boris.
hettie~shock: It’s been dying down there and living up here, and nobody said a WORD?
[set have.jar]
@hettie tell dark
hettie~warm: Who isn’t? Give her this. No, wait, I’ll sew a bell on it. Then she’ll always know where she is.
@hettie tell mum
hettie~sad: I’ve been hearing her tell herself stories through the shaft. I thought it was the radio. I thought it was rather good.
@hettie tell ghost
hettie~warm: He mended my window in March. I left out a pair of socks. He took them! What sort of ghost takes a nine and a half?
[set noticed]
[word ghost]
@hettie tell mender
hettie~laugh: Nine and a half! I KNEW those were feet.
hettie~warm: Tell him to come up. I’ll do his cuffs. I’ve been wanting to do that boy’s cuffs for a year.
[set noticed]
@hettie tell suitcase
hettie~stern: In THOSE cuffs?
@hettie tell lamp
hettie~laugh: So that’s what hums. Every night at dusk, very low, like a man pretending he’s not singing.
@hettie tell room
hettie~sad: The long table. I did the cloth for it, when I was new. We were noisy, you know. You wouldn’t think it.
@hettie tell letters
hettie~shock: All of us? Out?
hettie~stern: Give me one hour, a needle, and the man who bought it.
@hettie tell sold
hettie~shock: And Odile KNEW? Carrying that about by herself, the silly woman. She could have knocked.
hettie~sad: …I could have knocked.
@hettie tell file
hettie~stern: Nobody TALKS? I haven’t stopped talking since I moved in!
hettie~sad: To myself. I see. Well. That’s going to change by breakfast.
@hettie tell jar
hettie~warm: Boris? He’s in excellent voice.
@hettie leak waltz
hettie~shock: You TOLD him.
> He played it louder afterwards.
  hettie~warm: He did. Didn’t he. I put a whole sleeve in back to front.
> I’m not good at secrets.
  hettie~laugh: Nor am I, dear. That’s why I like having somebody to not keep them with.
@hettie come
[if ok.hettie]
hettie~warm: The long table? I’ll bring the cloth. I’ve had it in the wash since 1994.
[come hettie]
[else]
hettie~stern: Is HE going?
hettie~think: Then I’m not. Not till somebody tells me what he’s got against me and my machine.
[end]
@hettie idle
hettie~sly: Go on, dear. Talk to people. I can hear it from here.

@teo intro
teo: Come in, come in, it’s open. It’s only stuck.
[open teo]
teo: Teodor Lind. Piano, solfège, patience. You must be the new… 
teo: $R
> The lights have gone out!
  teo~warm: A lot of trout? How kind. Not on the piano, please.
> What were you playing?
  teo~warm: I’m staying, yes. Forty years in this flat.
> Pleased to meet you.
  teo~think: Cheese? At this hour?
teo~shy: Forgive me. The room is… noisy tonight.
-: The room is as quiet as snow.

@teo tell crank
teo~think: The tank? Ah, the CRANK! It held up my piano for a winter. Somebody left it on my mat, in a sock. I never learned who.
teo~shy: I passed it on to the baker, for a loaf. It was all I had of value. Ground floor.
[set chain.timur]

@teo ask shoes "Why do you play with no shoes on?" if !w:ears
teo~shy: For the pedals. The feeling of the pedals.
> There’s something else, isn’t there?
> I said, you’re out of tune.
  teo~warm: Thank you! That’s very kind.
teo~sad: You’ve noticed. You’re the first. I teach eleven children. I watch their fingers and I say “bravo”.
teo~sad: {ears|I’m going deaf.} There isn’t much left up here. But the floor still tells me things.
teo~warm: At eleven at night something upstairs begins. Dum, da-da. Dum, da-da. I feel it in my feet, and I play along. When it stops I knock, so that it won’t.
teo~sad: Please don’t say so to anybody. A deaf piano teacher. It’s a joke with no second line.

@teo tell lift
teo~shock: A gift?
teo~think: Oh, in the LIFT. Poor soul. I’ll play something slow. He’ll feel it in the cable.
@teo tell stars
teo~warm: I turned the piano round for them. They’re the one thing tonight that everybody hears equally well.
@teo tell kettle
teo~warm: Your petal? How charming.
teo~laugh: No, no, I read your lips, my dear. The whole city! Bravo.
@teo tell cat
teo~warm: Adagio. She sits on the low strings when I play. I’m told she purrs. I like to think in G.
[set name.teo]
@teo tell banging
teo~shock: She calls it BANGING?
teo~sad: I see. Nine years. I thought we were… well. Never mind what I thought.
@teo tell waltz
teo~shock: To my… every night?
teo~happy: Then it’s HER. Dum, da-da. All this time I’ve been playing duets with a sewing machine!
teo~shy: Would you hold the candle? I’d like to play it properly. With the door open. So that it carries.
[set pair]
[set ok.teo]
[set ok.hettie]
[go hettie teo]
@teo tell rolls
teo~warm: Trolls? No? Rolls. I’ve strong fingers. But who’d want a pianist in their dough?
@teo tell yeast
teo~sad: The Grandfather! He used to lift the lid off the pot at night. I took it for the tenor on the first floor.
@teo tell jar
teo~think: In four flat, I’d say. I felt it through the ceiling. I thought it was indigestion. Mine.
@teo tell dark
teo~warm: I was too. I learned to play so as to have somebody in the room. Tell her she can come and hit the high ones.
@teo tell mum
teo~sad: I see her at the window at half past eight, waving. I always waved back. It wasn’t me she was waving to, was it?
@teo tell ghost
teo~warm: He tuned my A! It had been flat since the wedding upstairs. One doesn’t tune a stranger’s A.
[set noticed]
[word ghost]
@teo tell mender
teo~shock: The young man on the third? Who says “sorry” to the stairs?
teo~warm: He has perfect pitch, then. Somebody should tell him. It’s rare. Both things are.
[set noticed]
@teo tell suitcase
teo~sad: I felt it on the stairs. Bump, bump, bump. A suitcase is always in two-four.
@teo tell lamp
teo~happy: Stole it! Good for him. If they ever come for this piano I shall put it in a bread bag too.
@teo tell room
teo~warm: There’s a piano in there. A bad one. I was very happy on it.
@teo tell letters
teo~sad: Better tears? Letters. Ah.
teo~sad: I can’t move, you see. I know this floor. I’d have to learn to hear all over again.
@teo tell sold
teo~sad: Told? Sold. Sold. No, I heard you the first time.
@teo tell file
teo~think: Nobody walks? Nobody TALKS.
teo~sad: They might have put, nobody listens. That would have been fairer. That would have been me.
@teo leak ears
teo~shy: Somebody has written “GOOD MORNING” on a card and put it under my door. In very large letters.
> I told somebody. I’m sorry.
  teo~warm: I was going to be furious. Then there was a second card.
> People want to talk to you.
  teo~warm: They’re shouting, mostly. It’s marvellous.
@teo come
[if ok.teo]
teo~warm: To a table? With people? I’ll sit where I can see everybody’s mouth.
[come teo]
[else]
teo~sad: I’d only spoil it. She’ll be there, and after nine years of banging what could I say to her?
[end]
@teo idle
teo~warm: Bravo.

@timur intro
timur~happy: A HAND! Is that a hand? Is it free? Can it knead?
[open timur]
timur~happy: Timur! Baker, son of a baker, nephew of a terrible baker. $R
> Something like that.
  timur~laugh: HA! We’ll get on!
> I only moved in today.
  timur~laugh: Then you came on the right night! Everything’s broken!
timur~sad: The mixer’s dead. {rolls|Two hundred rolls} by six o’clock, and I have two arms. I counted them again just now.
timur: Mind the cat. Crumb! Off the scales! She weighs exactly as much as a wedding.
[word cat]
[set name.timur]

@timur ask sad "You’re loud, but you’re not happy" if !w:yeast
timur~laugh: ME? I’m the happiest man in the…
timur~sad: Shut the door.
timur~sad: {yeast|Grandfather is dead.}
> Oh, Timur. I’m so sorry.
  [set kind]
  timur~sad: A hundred and four. In his crock, in his sleep.
> …In a crock?
  timur~sad: Where else would he live? He’s a sourdough.
timur~sad: My great-grandfather’s own starter. All our bread came out of him. In July it was hot, I overslept, once, ONCE. Since July I’ve been using packets.
timur~sad: Packets! And everybody says “lovely bread, Timur”. Don’t tell a soul.

@timur tell crank
timur~think: The iron thing! I propped the oven door with it for years. Then I put it on the stairs with a note, “Whose is this?”
timur~shock: In the morning it was gone. And my shutter was MENDED. {ghost|There’s a ghost} in this house, my friend, and it’s good with its hands.
timur: Ask the little captain on the first floor. She keeps a log book. Of everything.
[set chain.juno]
@timur tell lift
timur~shock: Stuck? Hungry? I’ll send up a… no. No rolls yet. Tell him SOON!
@timur tell stars
timur~warm: I go to work at midnight and home at noon. I’ve had the stars to myself for thirty years. It’s nice to hear they’ve got company.
@timur tell kettle
timur~laugh: YOU! You killed my mixer! With a KETTLE!
timur~warm: Come here. Best night I’ve had since July. Don’t do it again.
@timur tell cat
timur~shock: Bobbin? Adagio? BOSUN? She’s been having seven DINNERS?
timur~warm: No wonder she broke the scales. Clever Crumb.
@timur tell banging
timur~laugh: I knead to it! Dum, da-da! Best crust on the street!
@timur tell waltz
timur~happy: And he doesn’t know, and she doesn’t say? This is better than the pictures!
@timur tell ears
timur~sad: So that’s why he never laughs at my jokes.
timur~happy: He just hasn’t HEARD them!
@timur tell jar
timur~shock: What jar?
timur~shock: What does it smell of? Apples? A bit like feet?
timur~sad: I gave her a spoonful. The winter she was ill. Fourteen, fifteen years ago. I never thought…
timur~happy: GRANDFATHER!
[set jar.home]
[set ok.timur]
[sfx jar]
-: He’s up two flights before you can shut the door, and down again, crying, with a jar that growls.
@timur tell dark
timur~warm: Me too. Why do you think I took a job with an oven?
@timur tell mum
timur~shock: Eight years old and no supper? The first six rolls are hers. The first TEN.
@timur tell mender
timur~shock: ILYA? Third floor? He’s been in here every night at five to buy ONE roll. He’s never said more than “one, sorry”.
timur~warm: From now on he gets two and he’s going to TALK to me while he eats them.
[set noticed]
@timur tell suitcase
timur~stern: Nobody leaves this house on an empty stomach. Nobody leaves this house!
@timur tell lamp
timur~laugh: In MY bread bags! I wondered! A hundred and four weeks he bought no bread and wanted the bag!
@timur tell room
timur~warm: My father baked for that table. Every Monday, a loaf as long as a dog.
@timur tell letters
timur~shock: OUT? Where would I put the oven?
timur~sad: You can’t pack an oven. It’s been warm for ninety years. It’s the only reason the house is standing.
@timur tell sold
timur~sad: Sold. To somebody who’s never smelled it.
@timur tell file
timur~shock: Nobody TALKS? ME?
@timur leak yeast
timur~stern: Three people have told me they’re sorry about my grandfather.
> They wanted to be kind.
  timur~sad: One of them brought a candle. I ate a packet roll in front of them and wept. It was the best thing that’s happened to me since July.
> Would you rather they didn’t know?
  timur~warm: …No. It was heavy. A crock’s heavier when it’s empty, did you know that?
@timur come
[if ok.timur]
timur~happy: A TABLE? I’ll bring the bread! Real bread! Stand back!
[come timur]
[else]
timur~sad: And leave two hundred rolls lying there with no hands on them? And packets in them? I couldn’t look anybody in the face.
[end]
@timur idle
timur~happy: Come back when you’re hungry! You’re hungry NOW, look at you!

@juno intro
juno~stern: Halt. Who goes there?
> The new person from the attic.
  juno~think: That’s what a spy would say.
> A friend.
  juno~stern: Everybody says that. What’s your planet?
> A knight with a candle.
  juno~stern: This is SPACE. There’s no candles in space.
juno: I’m not allowed to open to strangers. Are you a stranger?
> Yes. But I live upstairs.
  juno~think: That’s only half a stranger.
> Ask me anything.
  juno: What’s the best animal?
  > The cat on the stairs.
    juno~happy: CORRECT.
    [word cat]
  > A shark.
    juno~happy: That’s a fish but I’ll allow it.
[open juno]
juno~happy: Captain Juno. You can come aboard. $R

@juno tell crank
juno~think: Wait, I’ll look in the log. “Tuesday. Iron sword on stairs. Captured it.”
juno: “Wednesday. Bike wheel fell off. Sword gone. Bike MENDED.” That was the ghost.
juno~sly: I followed the ghost. He’s got squeaky shoes. He lives on the third, right, and there’s a wrong name on his bell.
[set chain.ilya]
[word ghost]

@juno ask mum "Where’s your mum?"
juno: At work. She’s a nurse. {mum|She works nights}, at the hospital on the hill. I put myself to bed. I’m very good at it.
juno~sad: You can see the window from here. At half past eight she stands in it and I flash my torch, and she flashes back. Then I know she’s there.
juno~sad: Only tonight there isn’t any light. In any of the windows.

@juno ask dark "Are you all right in the dark?" if !w:dark
juno~stern: I’m not scared of {dark|the dark}. My LAMP is.
> Of course. Poor lamp.
  juno~shy: It’s only little. It likes it if somebody’s there. Not talking. Just there.
> It’s all right to be scared.
  juno~shy: Don’t say it so LOUD. The crew will hear.
juno~shy: You mustn’t tell. Captains can’t be. It’s a rule.

@juno tell lift
juno~happy: I KNOW. I’m running the rescue. I sent him a biscuit down the gap on a string. He said it was the best biscuit of his life.
@juno tell stars
juno~shock: ALL of them? For REAL?
juno~happy: Then this is the right ship and we’re really flying.
@juno tell kettle
juno~shock: YOU turned off the WORLD?
juno~happy: Can you do it again on Thursday? I’ve got spelling.
@juno tell cat
juno~happy: Laika. She’s my first officer. She’s been to space and she didn’t like the food.
[set name.juno]
@juno tell banging
juno: That’s the engines.
@juno tell waltz
juno~think: So he plays because she sews and she sews because he plays. Who started?
@juno tell ears
juno~think: We can do him flags. I know all the flags. I know the flag for PANCAKES.
@juno tell rolls
juno~happy: I’ve got hands! They’re small but I’ve got two!
juno~sad: I’m not allowed out, though. Not unless there’s a grown-up. A whole one.
@juno tell yeast
juno~sad: Can you have a funeral for a dough?
juno~think: Do you eat him?
@juno tell jar
juno~shock: A MONSTER? In this HOUSE? That she FEEDS?
juno~happy: This is the best night of my life.
@juno tell mender
juno~happy: I knew it I knew it I KNEW it. He did my bike! I’m going to draw him a medal.
[set noticed]
@juno tell suitcase
juno~sad: But he hasn’t had his medal.
[set noticed]
@juno tell lamp
juno~shock: A REAL one? Under a BLANKET? Next DOOR?
juno~happy: That’s not a lamp, that’s a STAR. He’s got a star and he never SAID.
[if open.rook]
juno~happy: Permission to go next door!
[go juno rook]
[set ok.juno]
[end]
@juno tell room
juno: It’s the airlock. I’ve looked through the keyhole. There’s a giant asleep in there under a sheet.
@juno tell letters
juno~sad: But this is my ship.
@juno tell sold
juno~sad: You can’t sell a ship while people are in it.
@juno tell file
juno~stern: I talk ALL the time. Nobody writes it down, that’s all.
@juno leak dark
juno~stern: You told them about my LAMP.
> I told them the lamp was brave.
  juno~shy: …Did they laugh?
  > Nobody laughed. They’re all scared of it too.
    juno~shock: ALL of them? Even Mr Rook?
    juno~happy: Then I’d better go round and look after them.
> I’m sorry, Captain.
  juno~think: Everybody keeps leaving their doors open. A tiny bit. All the way up the stairs. Did you do that?
@juno come
[if ok.juno]
juno~happy: Crew meeting! I’ll bring the log!
[come juno]
[else]
juno~shy: Down there? Up there? Through all the dark bit?
> Take my candle. You go first, I’ll follow.
  juno~stern: That’s not for me. That’s for the lamp. The lamp says thank you.
  [come juno]
> I’ll come back for you.
  juno~shy: All right. I’ll hold the ship.
[end]
@juno idle
juno: Over and out.

@ilya intro
ilya~shy: Sorry! Sorry. Was I loud? I was only standing here.
> I’m your new neighbour.
  ilya~shy: Oh. I’m sorry.
> It says “Pavlik” on your bell.
  ilya~shy: That’s the man before me. I didn’t like to change it. I’m Ilya.
[open ilya]
ilya~shy: $R
ilya~shy: Sorry about the state of it. I’ve packed. {suitcase|I’m off} on the first tram. Eleven months I’ve lived here. Nobody will notice, it’s all right, it’s quite restful.

@ilya tell crank
ilya~shy: Oh no. Is it yours? I only borrowed it. It was on the stairs, and the captain’s wheel had come off, and then the shutter, and then Mr Rook asked me for it through his letterbox.
ilya~think: He said, “You, with the crank. Pass it in.” It’s the only thing anybody’s ever asked me for here. First floor, right.
[set chain.rook]
[goal rook]

@ilya ask mend "You mended Juno’s bike?" if t:ilya:crank | t:ilya:ghost
ilya~shy: Only the wheel. And the shutter. And the banister, and the bulbs, and Mr Lind’s A.
ilya~shy: I can’t sleep, so {mender|I mend things}. When it’s dark, so that nobody has to say thank you. Please don’t tell them. They’d feel they had to.
[word mender]

@ilya tell lift
ilya~shy: I tried the hatch. It’s rusted. I pushed a cushion through. I said sorry. He said sorry. It went on for a while.
@ilya tell stars
ilya~warm: I’ve been out on the roof. You can see the river, because it’s the only place with stars underneath as well.
@ilya tell kettle
ilya~think: It can’t have been. One kettle would only blow the house. For the city you’d need… I don’t know. Something at the substation.
ilya~shy: Sorry. You sounded quite proud of it.
@ilya tell cat
ilya~warm: She sits on the stairs and I say “excuse me”. So I call her Excuse Me.
[set name.ilya]
@ilya tell banging
ilya~shy: I put felt under his piano once. I thought it would help. They both stopped for a week. It was awful. I took the felt out again.
@ilya tell waltz
ilya~warm: I know. You can see both windows from the yard. They nod at the same time.
@ilya tell ears
ilya~think: You could screw a board to the piano and run it up the wall. Then he’d have it in his back as well. I’ve… got a board.
@ilya tell rolls
ilya~shy: I’ve got hands. I mean, I’m only packing. I could go down. If he wouldn’t mind.
> He’d cry with joy.
  ilya~warm: Would he? Then I’ll go now, before I think about it.
> He’d never stop talking to you.
  ilya~shy: …All right. That might be nice, for once.
[set noticed]
[set ok.ilya]
[set ok.timur]
[go ilya timur]
@ilya tell yeast
ilya~sad: I did wonder. It tasted lonely, since the summer.
@ilya tell jar
ilya~think: So that’s what’s been getting stronger. I had to fix her shelf twice.
@ilya tell dark
ilya~sad: I put a bulb outside her door in October. I didn’t know if anybody’d noticed what it was for.
@ilya tell mum
ilya~shy: I know. I sit on the stairs till she’s asleep. Not in a strange way. I’ve got a book. Just so there’s somebody on the stairs.
@ilya tell ghost
ilya~shock: They’ve NOTICED?
ilya~shy: Milk? For the ghost? And the socks, those were for… I thought somebody had dropped them. I’ve been wearing them. They’re the best socks I’ve got.
ilya~warm: Somebody made those for me.
[set ok.ilya]
[word mender]
-: He looks at the suitcase as if somebody else had packed it.
@ilya tell lamp
ilya~happy: So THAT’S what the crank is for! It must turn on a mercury bath. It must weigh a ton and turn with one finger. Do you think he’d let me look?
@ilya tell room
ilya~shy: I oiled the lock. It’s a beautiful lock. I didn’t open it. It didn’t seem to be mine to open.
@ilya tell letters
ilya~sad: Everybody? I thought it was just me who was going.
ilya~think: That’s different. That’s not right at all.
@ilya tell sold
ilya~sad: But the banister’s only just got good.
@ilya tell file
ilya~shy: That’s true, though. Isn’t it? I’ve lived here eleven months and tonight’s the most I’ve said.
@ilya leak mender
ilya~shock: Somebody said THANK YOU to me. On the stairs. Out loud.
> And what did you say?
  ilya~laugh: I said “you’re welcome”! I’ve never said that before! I had to think how it goes!
> Was it awful?
  ilya~warm: It was awful. I’d like some more.
[set ok.ilya]
@ilya come
[if ok.ilya]
ilya~warm: Me? They asked for me? I’ll bring the screwdriver. There’s always a chair that wobbles.
[come ilya]
[else]
ilya~shy: That’s kind. But you don’t need me for it. My tram’s at ten past five. Nobody will notice there’s a chair free.
[end]
@ilya idle
ilya~shy: Thanks for knocking. People mostly don’t.

@rook early
-: A letterbox opens. Two eyes look out of it.
rook~stern: No.
-: It shuts.

@cat pet1
-: She looks at you as if you were late with dinner.
[word cat]
@cat pet2
-: She lets you scratch her behind one ear. The other ear is for somebody else.
[word cat]
@cat pet3
-: She smells of sardines, bread, and somebody’s button box.
[word cat]
@cat pet4
-: She yawns. There’s a great deal of cat behind it.
[word cat]

@rook intro
-: A letterbox opens. Two eyes look out of it.
rook~stern: No.
> I haven’t said anything yet.
  rook~stern: And it’s been very pleasant.
> I only want to borrow the crank.
  rook~stern: It’s in use.
rook~stern: $R
rook~stern: But this door stays shut. In thirty years at the light I got up at night for one thing only, and that was somebody out there without one.
rook~stern: Is there somebody out there without one? No. Good night.
[set asked.rook]
[chapter 2]

@rook shut dark
rook: Who is?
> Juno. Next door. She’s eight.
rook~sad: Afraid of the dark. Next door. And me sitting here with…
[goto rook opens]
@rook shut stars
rook~think: Say that again.
> You can see the stars. The whole city’s dark.
rook~think: The whole city. Then there’s not one light, from the hill down to the river. Not one. And people out in it.
[goto rook opens]
@rook shut mum
rook~stern: How old?
> Eight.
rook: And who’s with her?
> Nobody.
rook~sad: Through one wall. I’ve heard her count to herself. I thought it was sums.
[goto rook opens]
@rook shut lift
rook~stern: Then he’s dry, and he’s not on fire. Tell him to wait for the morning. I’m doing the same.
@rook shut kettle
rook~sly: Hm. That’s the first good reason for anything I’ve heard all year. The door’s still shut.
@rook shut cat
rook~stern: Bosun’s in here. She’s on watch. She’s not to be disturbed and nor am I.
[set name.rook]
@rook shut banging
rook~stern: It’s all right. It keeps time.
@rook shut rolls
rook~stern: I don’t eat bread.
@rook shut room
rook~stern: I sat there once. The food was good. There was too much talking.
@rook shut suitcase
rook~stern: Lucky boy. He’s got somewhere to go.
@rook shut ghost
rook~sly: It’s the lad on the third. I’ve got a letterbox, haven’t I? I see everybody’s shoes.
[set noticed]
@rook shut letters
rook~stern: I don’t open letters either.
@rook shut waltz
rook~stern: Then for pity’s sake let them get on with it.
@rook shut ears
rook~sad: Hm. I lost the talking first. It’s the other way round, but you end up in the same place.
@rook shut yeast
rook~stern: Things die if you leave them alone. That’s what alone is for.
@rook shut mender
rook~sly: I know. I’ve got a letterbox.
@rook shut jar
rook~sly: Hm. Let me know if it gets out.
@rook shut idle
rook~stern: Is somebody out there without a light? No? Good night, then.

@rook opens
-: Three bolts. A chain. Another bolt.
[open rook]
rook: Albin Rook. Mind the lens.
rook~shy: You’re the first person I’ve spoken to since April. In April I said “two stamps, please”.
> What IS that?
  rook~warm: Third-order Fresnel. Four hundred prisms. She could be seen for eighteen miles.
> Why do you live in the dark, with that?
  rook~sad: Because they’d take her back.
rook~sad: They shut the light. They were going to break her up for scrap. {lamp|So I carried her home.} One prism a week, in a bread bag. Two years. That’s theft, that is.
rook: And here’s your crank. It turns her round. I light her for one minute, under the blanket, every night. So she’ll know she’s not forgotten.
[set has.crank]
[sfx got]
rook~shy: Bring it back. And… you can knock. If you like. Not every day.
[goal crank]

@rook ask wife "Who’s in the photograph?" if open.rook
rook~sad: Edda. She did the talking for the both of us. Then there was all this quiet, and I thought, well, that’s how it is now.
rook~warm: She’d have had the whole house in here by the second day. She’d have liked you. You knock like the tide.

@rook tell lift
rook: Then what are you doing here with that crank? Go and turn it, sailor.
@rook tell stars
rook~warm: I know. I’ve had the shutter open. That’s how it looked from the light, every night. I’d forgotten it was free.
@rook tell kettle
rook~laugh: Ha!
rook~shy: Beg pardon. I didn’t know that still worked.
@rook tell cat
rook~warm: Bosun. She keeps the middle watch. She’s got other ships, I know that. I don’t ask.
[set name.rook]
@rook tell banging
rook~warm: Dum, da-da. I set the lamp by it. She turns in three-four, did you know? She always has.
@rook tell waltz
rook~warm: Edda and I had a wall between us once. I tapped on it for a year before she tapped back. Tell him to hurry up.
@rook tell ears
rook~think: Then he wants signalling. I’ve a set of flags and a very bright lamp.
@rook tell rolls
rook: I’ve hauled boats. I can haul dough.
rook~shy: Would he… do they talk much, in a bakery?
@rook tell yeast
rook~sad: You keep a thing alive for so long and then one night you sleep. I know how that is. Tell him I know how that is.
@rook tell jar
rook~laugh: Boris! In a jar! I’ve been sharing a wall with this lot for eleven years and I’ve missed ALL of it?
@rook tell dark
rook~warm: Tell the captain there’s a harbour next door. With a light in it.
[if open.juno]
[go juno rook]
[set ok.juno]
[end]
@rook tell mum
rook~stern: Then she’s not alone any more. I’m up all night anyway. Send her round. Tell her to bring her log book.
[if open.juno]
[go juno rook]
[set ok.juno]
[end]
@rook tell ghost
rook~sly: Shoes, size nine and a half, squeaky, stops on the first floor at half past eight and sits there with a book. Best watchman I ever saw. I never told him.
[set noticed]
@rook tell mender
rook~warm: I’ve known since November. I ought to have opened the door. It sticks. He’d have fixed it.
[set noticed]
@rook tell suitcase
rook~stern: Leaving? Without being thanked? That’s not how you leave a ship.
@rook tell room
rook~think: Edda dragged me there on Mondays. I never said a word. I never missed one, either.
@rook tell letters
rook~sad: Another light they want to put out, then.
rook~stern: I was too quiet the first time. I put it in bags and said nothing. Not twice.
@rook tell sold
rook~stern: They can have my flat when they can carry it out one prism at a time.
@rook tell file
rook~sad: That’ll be me they mean.
rook~stern: Get me my coat.
@rook leak lamp
rook~stern: The baker called through my door, “HOW’S THE RYE?”
> I told somebody. I’m sorry.
  rook~sly: He wants to know when she’ll be lit. They all do. Nobody’s mentioned the police.
> Are you angry?
  rook~shy: I’ve been waiting to be arrested for eleven years. It’s a load off, frankly.
@rook come
rook~think: A table. With all of them at it.
> You don’t have to say a word.
  rook~warm: That’s what Edda used to say. She lied as well.
  [come rook]
> There’s a chair that needs a quiet person.
  rook~warm: Hm. I’ll get my coat.
  [come rook]
@rook idle
rook~warm: Fair wind.

@emil out
emil~shock: I’m OUT. Oh, floor! Hello, floor!
emil~happy: And you’re taller than you sounded. Everybody’s taller than a gap.
[if w:letters]
emil~sad: Well. Here’s the bag. Eight letters, eight doors. It would take me three minutes.
[else]
emil~sad: You’ve been so good to me, and I’ve got to tell you something horrible. There are {letters|eight letters} in this bag. The house has been bought. You’ve all got to be out by spring.
[end]
> Then don’t do it.
  emil~sad: It’s signed at eight o’clock whether I do it or not. Not doing it only means they’d find out from a van.
> Why this house?
  emil~sad: I can tell you exactly why. It’s written down.
emil~sad: It’s on {file|page one of the file}. “Number Nine. Suitable. No objections expected. Nobody talks at Number Nine.”
-: You both look down the stairwell. Eight doors. Under each of them there’s a line of candlelight that wasn’t there at nine o’clock.
emil~think: Wait. Wait, there’s something at the back. In the very small print. I had hours, I read all of it.
emil~happy: If more than half the house puts its names on one page before eight, the house may keep itself. It says so. It’s never happened. You’d need all of them round one table.
> There’s a room on this floor nobody opens.
  emil~happy: The ninth door! Then who’s got the key?
  [word room]
> Then let’s go and knock.
  emil~happy: At all of them? In the middle of the night?
  > They’re all awake.
    emil~warm: They are, aren’t they. Who’s got a big enough table?
    [word room]
[set letters.free]
[chapter 3]
[goal key]

@emil ask start "Everybody’s here. Read it out" if seated>5
[phase table]
@emil ask start2 "Let’s begin with who we’ve got" if seated>3 & seated<6
emil~think: There’s an empty chair. You’re sure?
> Yes. Begin.
  [phase table]
> I’ll go and knock once more.
  emil~warm: Knock loudly.
@emil tell file
emil~shy: I know. I’ve read it so often I can hear it.

@table read
emil~shy: Good evening. Good morning. My name’s Emil and I’m the one from the lift.
emil: I’d like to read you what it says about you. Page one.
emil~sad: “Nobody talks at Number Nine.”
[babel]
-: Everybody talks. All of them. At once.
odile~stern: ONE at a time! Hands UP! Feet DOWN!
[if s:timur]
timur~laugh: Nobody TALKS? Pass the bread. I’ve got a hundred and four years of talking to catch up on!
[end]
[if s:teo & s:hettie]
teo~warm: Madam. I believe we have been playing together for nine years.
hettie~warm: You rushed the second part. Every night. I had to sew like the devil.
[end]
[if s:rook & s:juno]
juno~happy: Mr Rook says I can be lighthouse keeper on Saturdays!
rook~warm: I said Saturdays and holidays.
[end]
[if s:ilya & noticed]
odile~warm: You. With the shoes. Thank you for my banister.
ilya~shy: You’re… you’re welcome.
[end]
[if !told.kettle.all]
-: It’s your turn, it seems. They’re all looking at you.
> It was my kettle. The whole city. It was me.
  [babel]
  odile~laugh: THIS is the attic. I’m keeping it.
  [set confessed]
> Pass the page.
  [set silent]
  odile~think: That one’s hiding something. Good. Now we’ve something to talk about on Monday.
[end]
emil: One page. Whoever wants to stay, sign.
[phase sign]

@table signed
[if s:juno]
juno~sad: I can’t sign. I’m eight. Mum has to.
juno~sad: And she’s on the hill, and there’s no telephone, and she doesn’t know.
[else]
emil~think: There’s one flat with nobody at the table. The nurse on the first floor. She’s on the hill, and there’s no telephone.
[end]
[if s:rook]
rook~think: How far is it to the hospital?
[if s:ilya]
ilya~think: Two miles. In a straight line.
[else]
emil: Two miles. In a straight line.
[end]
rook~warm: She was good for eighteen.
[else]
odile~think: The old boy next door to her has a light that was good for eighteen miles. I’ve carried bits of it. He won’t come to a table. But he’d never say no to that.
[end]
-: Nobody says anything. For once it’s because they’re all thinking the same thing.
[chapter 4]
[phase carry]

@roof ready
rook~shy: She’s not been lit in the open for eleven years. She might be shy.
[if s:juno | ok.juno]
juno~happy: She’s NOT shy. She’s been waiting.
[end]
rook: You turn. You’ve the hands for it. Turn her till she goes by herself.
[phase beam]

@roof lit
-: It goes out over the roofs, and over the river, and up the hill. And it comes round again.
[if s:timur]
timur~sad: I’m not crying. It’s flour.
[end]
[if s:juno]
juno~shock: LOOK. The hill. Third floor. That’s a TORCH.
juno~happy: That’s MUM.
[else]
odile~warm: There. On the hill. Somebody’s flashing back.
[end]
[phase dawn]

@door mara
mara~shock: I ran the whole way! There’s a LIGHTHOUSE on my HOUSE!
mara: $R
[if s:juno]
juno~happy: Mum, this is everybody. Everybody, this is Mum.
[end]
mara~think: Where do I sign?
[sign mara]
[if confessed]
mara~laugh: Your kettle? No! It was a swan! It flew into the substation at nine o’clock. It’s fine, it’s on my ward, it’s furious.
-: Eight people turn and look at you. You’ve never been so relieved to be so ordinary.
[else]
mara: They found out what it was, by the way. A swan. It flew into the substation, at nine exactly.
-: You think of your kettle. You’ll tell them on Monday. Perhaps.
[end]
[if namecat]
odile~stern: And that animal has walked across the ink. Now it’s signed as well.
[end]
[if !s:ilya]
-: On the third floor a door stands open, and there’s no suitcase beside it. On the mat there’s a pair of socks, washed and folded.
[end]
emil~happy: That’s more than half. That’s MUCH more than half. It’s ten to eight. I’ve got to run.
emil~shy: I’ve still got one letter left over. Would it be all right if I brought it back? On Monday?
> There’s a ninth chair.
  emil~warm: For whoever knocks.
> Only if you knock loudly.
  emil~laugh: I’ll walk past loudly!
[phase end]
`;
