# The plan to improve and extend it

Second plan, started 30 December 2026. The first ran five rounds from 24 to 25 December; its record is at the end and in `docs/experiments/with-and-without.md`. The aim hasn't moved: **the next game made on this should be stronger, and shouldn't look like the last one.** New this time: it should also be able to carry games it can't carry yet.

## Where it stands on 31 December, after round 12

- **About level, where it used to lose.** Both sides built anew: kept 3 of 14 with the old guides, 8 of 12 with "known hands, new world" (rounds 9 and 10), nearly every time "barely". Twelve narrow picks don't prove an edge. Then one more game, built on what the losses had in common, was kept 4 of 4 on the ask lost most often. One game, so a hope and not a proof.
- **Better finished** (9 of 12) and a little better to steer. **Plainer to look at:** 4 of 12, then 2 of 4 with the new paragraph on looks in the guide. The oldest loss.
- **A pass on strangers' notes helps both sides equally** (round 7). It makes a game better, and is no edge.
- **Things that didn't pay:** a shorter guide by itself (round 8), judging ideas on paper (it can't tell), more things in a game (counts went up, the picks went to 3 of 6).
- **It runs on a real graphics card.** On 30 December five older 3D games were played by their robots in a real Chrome on an RTX 3060 Ti: no errors, 57 to 60 pictures a second. The freezes and the lasting blur seen there are mended and tested here, and **not seen again on a real card yet**.
- **No person has picked, or played with a controller, a phone or ears.** Every verdict above is an AI stranger's.

## How things are judged

- **Improve:** the same ask, built once with the foundation and once without by fresh agents with equal work. Then strangers who don't know which is which play both files and keep one. Two strangers a pair, order swapped. What doesn't win is undone or written down as a loss.
- **Extend:** a new kind of game counts as carried when a fresh agent builds one with nothing written by hand that the base or shelf should have had, its check passes, and strangers keep it at least as often as its rival.
- **Mend:** a fault is mended when a test fails without the mend and passes with it, and, for what only a real card shows, when it's gone on a real card.

## What's next, ranked by what the evidence says

| | What | Why it's here | Judged by |
|---|---|---|---|
| 1 | **A person picks.** Seven pairs, blind, by the owner, on the private page made for it | ten rounds rest on AI strangers with slow, scripted hands | his picks against the strangers' |
| 2 | **Does round 12 hold?** "Nearly every press gives something back" and daylight, one stuff, things made on things: on two asks that aren't about building, both sides fresh | one game says so, 4 of 4; its looks were even, and depth and light are still the rivals' | keep and looks, 6 or more picks |
| 3 | **The game answers for itself.** What a press will change shows before it's pressed; a miss costs a second | said against round 10's games. Sitting still and winning is mended: the check lets the able robot go in the middle and holds what still comes in against playing on. Off the Deep End was at 82%, as a stranger had said, and is at 39% | the clear line of the picks |
| 4 | **Phones:** thumbs over the corners, words over the hero, upright titles cut off | 1 of 6, then 3 of 6 | the phone line; a real phone |
| 5 | **The newest builds on a real card** | freezes and blur are mended only in the stand-in page | no freeze over 50 ms, sharpness back at 100% |
| 6 | **Worn roads:** does naming them make fresh games differ? | both sides made the same sock | three agents, one ask, with and without the list |
| 7 | **Cheaper builds** | ours cost about a quarter more than the rival's | tokens a game |

**Small faults the last builders met, not mended:** `sit.mjs "robot able 200"` draws every picture and is slow; with a tape or a list of presses, `late` means nothing and the check calls every level a wall; `end({ seconds })` is quietly replaced by the base's own count; an event's own `name` is overwritten; the check's robots never see the end of a seven-minute play; numbers that pop up count as overlapping words; a tool that searches for a jump that just works would save hours in platform games.

## The first list, and what became of it

| | What | Now |
|---|---|---|
| I1 | pick round 5 blind | done: 3 of 6 |
| I2 | freezes when something is first drawn in play | mended (`stage/ahead.js`): 6, 2, 11, 44 and 5 programs built in play became 0; to be seen on a real card |
| I3 | sharpness that never came back | mended (`sharp.js`), with a test; to be seen on a real card |
| I4 | upright screens | `frame.js`, and an upright picture of its own in the guide; still open, see 4 |
| I5 | the same pass for both sides | done: 2 of 6, each pair kept its winner |
| I6 | looks | open, see 2 |
| I7 | cheaper builds | the check is under 90 seconds, two robots are enough; still a quarter dearer |
| E1 | stop and go on | done (`keep.js`), in every game |
| E2 | bodies | done (`shelf/body.js`); used in one fresh game |
| E3 | things that fall, stack and topple | done (`shelf/piles.js`); no fresh game made of it yet |
| E4 | crowds | done (`shelf/flock.js`) |
| E5 | kinds never tried | first person, talk, and a duel: made, kept 5 of 6. Cards and words are still untried |
| E6 | the same challenge for everyone | done (`again.js`, ghosts in `tape.js`) |
| E7 | a look at a real card from any session | `probe.mjs` makes the page; a person has to open it |

## Rounds

| Round | What was done | What the test showed |
|---|---|---|
| 1 | three asks, with and without | kept 0 of 6. The most original every time, and not fun: the workflow put the idea first |
| 2 | the workflow rewritten: fun first, a toy before a game, somewhere people want to be | kept 4 of 6, three of them narrowly |
| 3 | an extra pass on strangers' notes for three games; tower defence built once by each side | kept 8 of 8, 6 of them with that extra work |
| 4 | letters and menus dealt; three new asks, equal work | kept 1 of 6: they run dry. The house look is weaker |
| 5 | the ask's words as promises, a heap of things that meet, a clock for what's new | kept 3 of 6, looks 0 of 6 |
| 6 | the real card's faults mended, going on after a closed page, round 5's games picked | the picks above |
| 7 | the same extra pass for both sides; bodies, piles, crowds, ghosts, tapes | kept 2 of 6, the same winner in each pair |
| 8 | ideas judged on paper; a guide a third as long | paper can't tell; kept 1 of 6 |
| 9 | "known hands, new world"; three kinds of game never made here | kept 5 of 6, all "barely" |
| 10 | the same guide on the three asks it had lost, both sides fresh | kept 3 of 6, all "barely" |
| 11 | a small one: games that play themselves are found and one mended; the model's worn roads listed | tests; no picks |
| 12 | what the better-looking games share, in the guide; one fresh cosy game against two old rivals | kept 4 of 4, looks 2 of 4 |

**Tried, and it didn't help:** dealing a random idea and banning the obvious one (round 1); choosing between ideas on paper (round 8); dealing letters and menus did less than hoped, since the look moved to other habits (round 4).

## Out of reach from here

People playing with their own hands, a real controller, a real phone, and ears. What people say on Reddit: closed to every tool here.
