---
name: make-game
description: Makes a browser game on this foundation, from a wish to a finished .html that doesn't look like the last one. Use it when someone asks for a new game, or for a big new part of one.
---

# Make a game

You decide how. These are the steps that earned their place, in order, and what each is for. Read `docs/GUIDE.md` once before code.

## 1. Find a game nobody else would make

1. Take what the person asked for as fixed. Run `node tools/draw.mjs`, with `--keep "place=..., family=..."` for what they already chose. It deals three random hands, and prints what past games have worn thin.
2. From each hand think out one game that fits the ask. Drop a card that fights the others, but not one because it is unlike you: that card is the point. Pick the one that would be best to **play**: its one rule should be something the hands feel in the first minute.
3. `node tools/new.mjs <id> --title "..." --stage flat|three`, then write `GAME.md`, all of it, one page. Under "The obvious one", write the game anyone would make from this ask. Everything in it goes under "Never".
4. `node tools/alike.mjs <id> --idea`. Three or more things shared with a past game, or most of the shelf's habits: change them. Fill in the facts honestly, or the tool can't help you.

Don't skip the draw and just "be original". In our test that gave the same game three times out of three; the draw gave eight different ones out of eight (`docs/experiments/ideas.md`). And don't trust "different" by eye: our first four games looked nothing alike, and all four had parchment colours, a red or orange accent, letters with serifs, paper labels, old Europe and handmade stuff (`docs/experiments/four-games.md`).

If a person is there, show them the three ideas in a line each and let them choose. If not, choose, and go on.

## 2. Grey first, whole

Write the rules and the four robots. Draw it in plain shapes. The whole play must be there from start to end, on every device, before anything is pretty.

- `node tools/play.mjs <id>`: does the able robot finish, does the clumsy one sometimes, does the one that ignores your rule do worse? If it doesn't do worse, the rule doesn't matter yet: fix the rule, not the robot.
- Play it yourself through the actions and read the numbers. Is there a dull stretch? Is there one thing that always wins?

This is the cheapest moment to change your mind. Use it.

## 3. The hardest picture, finished

Choose the one view that sells the game. Build that at final quality: light, material, movement, sound. Then look (`look-at-it`). When it holds, make the rest match it.

- The look comes from the material and place on the sheet, with their faults. Colours from what they really look like.
- Title, HUD, pause and end screens are made of the same stuff and sit where this game wants them. No game here may have "logo in the middle, big Play button, three small ones under it" because the last one had.
- One typeface, chosen for this game, of the kind on the card. `node tools/font.mjs <id> <package> [weight]` fetches a free one and puts it in the game.
- Every event has a sound made of things in the place.
- Movement matters as much as the picture: things start, overshoot, settle, and answer a press in the same frame.

## 4. Check, play, look, fix. Twice

1. `node tools/check.mjs <id>`: fix every FAIL, read every LOOK.
2. The `play-it` skill, then the `look-at-it` skill, each with a fresh agent that hasn't seen your code.
3. Fix the worst thing first. Look again. **Two rounds, three at most.** Keep the best round, not the last.

## 5. Hand it over

`node tools/alike.mjs`, `node tools/build.mjs <id>`, `npm test`. Then say, in this order: what the game is and its one rule; what you checked, with numbers; what you did not or could not check; what is still weak. Anything the base made hard, and anything two games have now both written, goes in `workflow/notes.md` as one line.
