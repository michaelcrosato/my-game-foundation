---
name: make-game
description: Makes a browser game on this foundation, from a wish to a finished .html that people want another go at and that isn't the last game again. Use it when someone asks for a new game, or for a big new part of one.
---

# Make a game

What counts, in this order: fun in the first half minute; they want another go; they'd show a friend a picture of it; it's its own thing.

**The base does the engine: steps, menus' behaviour, every device, sound buses, saving, going on after a closed page. All the time that saves belongs to the game.** In blind tests against games made without it, the older, longer guides lost and this one is about level: kept 8 times out of 12, nearly always "barely", better finished and still the plainer to look at. So this page is short on purpose, and looks are where there's most to win. Write a lot of game, look at it often, play it with your own hands.

## 1. The ask is the game

- **Find the word in the ask that matters most and make it the rule of the game,** not its decoration. "Feels great to steer": every goal is a turn, and nothing else is asked of you. "Quick": a go is over in a minute and the next has already begun. "With my dad": it can't be played without him. Hold every minute of the game against that word. The kept games were the ask's own word; ours were about something else, very well furnished.
- **Known hands, new world.** The first presses do what the player's hands already know from the usual games of this kind, only better: hit, jump, fling, stack, shoot, swing, steer. Everything that's yours goes into where it is, who's there, what turns up and what that does to the rest. A move nobody has made before has to be learnt, and goes wrong in ways one can't foresee: of two games for the same ask, strangers kept the one with the better-known moves 23 times and the other 5 times. If you have such a move, give it as a present in the third chapter, on top of hands that already feel at home.
- **Busy with a pleasure from the first second.** If the player ever waits, chooses where to stand, or is told no, change the rule.
- **Somewhere people would like to be,** that one picture can show, and that isn't where the last games were.
- Take the idea that keeps those three and that a child would understand from one sentence. Not the cleverest. If you want a push, `node tools/draw.mjs` deals sparks; nobody has to use them. The first idea that comes is often everybody's: three makers who couldn't see each other all made a sock looking for its twin on washing lines. `node tools/alike.mjs <id> --idea` reads your sheet against those roads.

`node tools/new.mjs <id> --title "..." --stage flat|three`, then five lines in `GAME.md`: the ask, the word, what the hands do, where it is, what's new and when.

## 2. Make it whole, fast

Read `docs/GUIDE.md` once, whole; it says what `docs/GUIDE-MORE.md` has for when you need it. Then write the whole game in big files in one go: rules, show, screens, sounds. Rules in `rules.js` without a page, pictures in `show.js`. Somebody has to play it for the tools: a robot, `able`, where playing well is a line or two, or else your own hands, kept. Don't spend an hour teaching a robot what you can do yourself.

- **The whole place in one picture,** standing in a world of its own (`takes`, `pane.free` and `shelf/frame.js` do the sums for every screen). A camera that follows is for games about going somewhere, and then it never loses you.
- **Beautiful in the middle of play, not only on the title.** Looks is what games made here lose most, 10 times out of the last 16, and side by side the pictures say why. The better ones: a pale, warm ground in daylight, lit from one side, with soft shadows; **one stuff you could name and touch** (felt, painted china, crayon on paper) on every surface, from the hero to the words; big things everybody knows with **something made on them**: a pattern, a label, a seam, a little door. Ours: violet-blue dusk over half the picture, smooth shapes in one colour each like cheap plastic, dark bands for the words. So start in daylight, and let evening make the light warm, not the whole picture blue. Pick the stuff and give it its grain. Nothing bigger than a thumb stays plain. Then hold a picture from minute five beside the title: it should win.
- **Quiet ground, bright things.** The largest area is the least coloured and least busy. Warm light against cool, near, middle and far. Faces big enough to read. Words, trays and thumbs beside the play, not over it. An upright phone gets a picture of its own that fills the glass down to the thumbs: no dark half, few tags, big figures.
- **Things pile up and meet.** New things stay in play and change each other. The wildest three come in the first three minutes. Twenty things that meet beat two hundred that don't.
- **Chapters of two or three minutes,** each ending in a rest: the light changes, something is given, a glance at what's next. A mistake costs seconds.
- **The world answers, and stays changed.** Whatever I do, somebody or something I can see reacts to it: falls over, lights up, turns round, walks out, says so later. "I tell a fish and it falls" was kept over a far more beautiful game in which one could only admire. With two at the couch, they do it to each other.
- **Nearly every press gives something back,** not only the right one: a joke, a neighbour, more ground. This decided four picks out of four for the cosy game that beat a rival nothing here had beaten: 19 small happenings for its first 16 pieces, where the prettier rival made one solve a placement first and gave one. Never refuse without saying why, never let a repeat do nothing, and hold the view still while the player aims.
- **Every touch answers** in the same frame, with a move and a sound. Big moments get big pictures.
- **The title is the best picture in the game,** and its first press already does something nice.

What you'd otherwise write by hand is on the shelf: bodies that walk (`body.js`), things that stack and topple (`piles.js`), cameras, running and jumping, vehicles, paths, sound pieces. Take one only if the game needs it.

## 3. Look, play, mend. Most of your time goes here

`node tools/sit.mjs open <id>`, then press things as a player would, with `--film 8`, on an upright phone, a laptop and a TV with a controller. Open every picture. Ask what a stranger would: what do I do, where am I, what hit me, why should I go on, is this beautiful? Mend the worst thing, whole, and look again. A good play is worth keeping: `sit.mjs keep <name> first`, and `bot: 'tape:first'` is a robot that plays like you, for views, clips and the check (the guide, Hands or a robot). Six rounds are better than three. When you think it's done, play the first two minutes once more as someone who has never seen it.

Numbers when you want them, not before: `feel.mjs` says what a press does, `play.mjs --news` when something new turns up, `shot.mjs --squint` whether you can be seen. `docs/CRAFT.md` has every complaint strangers ever made and its cure.

## 4. Hand it over

`node tools/check.mjs <id>` once, all four places, a minute or so: mend each FAIL, read each LOOK. It says what it is at as it goes, also in `out/<id>/check.txt`; piped through `tail` you'd see none of that until it is done. `node tools/build.mjs <id>`. Then say what you do in it, what you checked and what you couldn't, and what is still weak. What the base made hard goes in `workflow/notes.md`, one line.
