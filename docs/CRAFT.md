# Craft: what strangers held against games, and what cured it

The long version of the making guide, kept to look things up in while you polish. You don't need it to begin: `.claude/skills/make-game/SKILL.md` is the way, and this is the evidence behind it. Every line here comes from strangers who sat down with a game and its rival (`docs/experiments/with-and-without.md`).

## 2. The toy

Only the main move, in a grey room, until you'd fiddle with it for a minute without being asked.

- It answers in the same frame, and more push gives more: hold longer, fall further, turn tighter.
- It starts, overshoots and settles. The body leans, stretches, trails.
- A second move chains with the first, and chaining is better than either.
- It shows where it will go: an arc, a landing mark, a target that lights up.
- **Nothing in it makes the player stand and wait.** A clever rule that stops the hands is a bad rule. Bend it until it pushes them on.

Look at it: `node tools/sit.mjs open <id>`, press, `--film 8`. Then write down the numbers you'll keep.

**Measure it:** `node tools/feel.mjs <id> --no-pictures` after each change of a number, without the flag before you go on. Read the main move's lines aloud: does it answer at once, does a longer hold give more, does it overshoot and settle, does it stop when you'd expect? Change the numbers until the words say what you meant, then press it again yourself. Fix a LOOK or know why you meant it: it can tell late from early, not dull from fun.

## 3. The whole way through, still grey

- **Every goal is made of the main move.** In a flying game each goal is a turn; in a fighting game each door is a fight.
- **A heap, not a row.** Write a list of twenty things or more before building any: foes, pieces, gifts, rules, weathers, guests. Each is a few lines of rules and a picture of its own. What makes them worth having is that they **stay and meet each other**: ice under the bees, a candle beside the paper boat, the third gift on top of the first two. One twist for each level, put away again at its end, was called "the same with new scenery".
- **Name five meetings that nobody announces:** when this touches that, something happens that the player will tell a friend about. Hide more than one sitting can find.
- **The first of them comes in the first half minute, and then one every half minute.** Not one toy a level and a wait. The wildest thing you have may not sit behind ten minutes of the plainest.
- **Chapters, with a rest between.** Every two or three minutes something is over: a day, a floor, a page, a guest. The picture changes, the hands are still for a breath, there's a present to open and a first look at what's next. Both strangers kept the cosy rival for this, though ours had twice as much in it: one long climb is work, a row of short outings is a pleasure.
- **The strange ones come early.** Put your three wildest things in the first three minutes, not behind a row of plain ones. "I mostly fought sheep before the madness arrived" was said of a rival, "it escalates slowly" of ours, and each lost that stranger.
- **Never only no.** When something can't be done, the same moment shows where it can: the lit edge, the free place, the thing that's missing. "Too dark there" three times running ended a game that was winning.
- **Let the player choose what comes next** where the game can bear it, by doing the main move at it, not on a card in a menu. People forgive what they chose.
- **After losing, never the same first minute again.** Start where they got to, or start it differently.
- Put the things in `heap` in game.js and `node tools/play.mjs <id> --heap` tries each alone and dozens of piles of them: what changes nothing, what breaks beside what. `node tools/play.mjs <id> --news` lists when each new thing turned up, and the check says where the game goes quiet and how long all of it lasts. Hold that against the ask.
- **A mistake costs seconds.** A safe spot before each hard bit, back in play in under a second, no black screens, nothing done twice.
- **The first level is for slow hands.** Nothing in its first minute can kill you twice. A new move is learnt over safe ground, by itself; two of them in a row is for the second level. The special move comes in the first ten seconds, not later: it's why they'd stay.
- **A near miss is a hit.** Pull it in, or keep what they'd done so far. When something doesn't count, say why. A safe spot looks like one.
- **They always know why they're going on.** The big one, the moon, the last bell is in sight from the first second, and every win changes the place. One marker at a time, and it doesn't hop about.
- **Numbers for how much:** the rivals that won had 18 secret meetings and 63 pieces in one, 24 things that stack in the other. An able robot through the whole of a "half an hour" game in three minutes means you're a fifth of the way.
- **Reasons for another go:** three things to do in each part (get through, find them all, be quick), something that opens, a best to beat, and for the good ones something harder.
- **The first ten seconds:** they see where they are, who they are and what they want, often the big thing waiting at the end. A sign shows the right button at the spot where it's needed and goes once it's been used.
- The four robots, and `node tools/play.mjs <id>`: the able one finishes, the clumsy one mostly does, the one that ignores the main move doesn't. `late` comes free: your able robot with a new player's hands. On the first level it should take well under twice as long as `able`; on a later one, three times as long is a wall. Levels chosen by an option go in `tries` in game.js, or nothing but the first is ever checked: `--with tries` plays them all.

This is the cheapest moment to change your mind. Use it.

## 4. The look

- **Stage it: the whole place in one picture, standing in a world of its own.** A board on a table in a room, a stage with its wings, a pond in a garden. Before you choose a camera that follows, ask if the place can be made to fit: then nothing comes at you from nowhere, nothing is ever lost off the edge, there's no empty lawn between two things worth seeing, and the edges are free for a world that tells where we are. A camera that follows is for games about going somewhere. If yours does, you stay in the middle two thirds, you see further the way you're heading, and what comes from outside is announced at the edge it will come from.
- **Quiet ground, bright things.** The largest area of the picture is the least coloured and the least busy, a step darker or paler than all that matters; the strong colours belong to you, the danger and the goal. Whole screens of red cloth, lawn green or purple floor were in all three of round 5's games, and all three lost on looks. `shot.mjs --squint` says how much of the picture is one colour, and how loud it is.
- **Faces.** Whoever is in it is big enough, at least once in each chapter, for a phone to show what they feel. Eyes that look at what matters do more than any amount of detail.
- **Nothing lies over the play.** Trays, scores, wishes and hints get a strip or a margin of their own, which the camera knows about, so that the place is framed in what's left: `takes` in game.js and `shelf/frame.js` do the sum on all four screens. White numbers over white flowers are no numbers.
- **Somewhere people want to be.** Any style at all, but with the whole range: light and dark, warm and cool, near, middle and far, big and small. Not one tint over everything, and not one material for everything.
- **Squint.** You, the floor, the drop, the danger and the goal must come apart at once, by light and dark first and colour second. `node tools/shot.mjs <id> <view> --squint` does it for you. A green frog on green trees fails.
- **You are the best-looking thing in the game,** from the side they see all the time: if that's your back, your back has the colour, the movement and the trail.
- **Each area has its own colours, light and hour.** Progress can be seen: grey turns to colour, the sun moves, the place fills up.
- **Things answer.** What you hit folds, wobbles, flies off, and stays that way. Big hits get big pictures.
- **The title is the best picture in the game:** the place, you, and what you're after, with the name part of the scene. Its menu says Start.
- **The camera** never goes under the floor, into a wall or behind a pillar, and never loses you, also when you go back the way you came or are thrown: near things in the way fade or it moves. Give the show `hero()` (docs/GUIDE.md) and the check watches it for you.
- **Not the last game's sister.** Two strangers sorted eight games by their maker without one mistake. It wasn't the subjects that gave ours away: it was fat round white letters with a dark edge on everything, down to the smallest line; Start, Settings, Controls as a stack of words; a small line about sound in a corner; hot pink. So the letters and the shape of the title come off a card, each game leaves alone what `draw.mjs` says is worn, and pause, settings and the end follow from its title, not from the last game's. Say how to start in plain words all the same.
- One typeface chosen for this game: `node tools/font.mjs <id> <package> [weight]`. Every event has a sound.
- Words are plain. "Wake all eight islands before sunset", not a riddle. What a button does, said the way you'd say it aloud.

## 5. Check, play, look, fix. Two or three rounds

1. `node tools/check.mjs <id>`: fix every FAIL, read every LOOK. It says each thing as it finds it, and takes a minute or two for a big 3D game (what its robots had no time for it lists under LEFT OUT): `--quick --at laptop` while you work, all four places once at the end.
2. The `play-it` skill, then `look-at-it`, each with a fresh agent that hasn't seen your code, if you can start one.
3. Fix the worst thing first, not the easiest. Look again. Keep the best round, not the last. **A pass on two strangers' notes is worth more than the first hour's polish:** it took three games from level with a strong rival to kept by every stranger. Take the three or four biggest complaints whole, and leave the ten small ones.

