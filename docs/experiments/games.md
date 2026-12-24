# Six games, six fresh agents

24 December 2026. Each agent was a new Opus 5.6 that had seen only this repository and one or two sentences of ask. It took 32 to 50 minutes and 405,000 to 490,000 tokens a game, all counted. No person has played them.

![One picture from each game](../pictures/six-games.jpg)

*Top: Slow Match, Lamps of Lhota, Pay the Bearer. Below: First Hymn at Six, Hot Lap, Do the Splits. Drawn by the tools here, not photographed from a real screen.*

| Game | Asked for | Its one rule | Able robot | Ignores the rule |
|---|---|---|---|---|
| **Slow Match** | a party game, 2 to 4 on one TV | at every crossing the fire changes threads | wins 13 of 30 against three equals | 2 of 30 |
| **Lamps of Lhota** | a 3D racer that looks like nothing else | the lamp you see by is also your weight | 29 of 40 | 0 |
| **Pay the Bearer** | a thinking game where nothing moves until I do | each turn of the key is one beat for everybody | 40 of 40 earn the easiest note | 0 |
| **First Hymn at Six** | 3D on foot, something real to do, no shooting | a warm pipe lies: tap it, leave it, come back | 91 of 100 | 0 |
| **Hot Lap** | loud and fast, one thumb or a controller | this lap's steam is next lap's road | 31 of 40 | 0 |
| **Do the Splits** | a 3D racer to play again and again | what you squeeze between your feet spits you forward | 30 of 30, 27 of 30 on its hardest | 0 |

The robots are the builders' own, and so are these counts. The check was run again on all six by someone else, with fewer plays, and passed.

## Are they alike?

**No code.** Not one run of five equal lines between any two, outside the base and the shelf.

**The first four looked unlike and weren't.** Side by side nobody would call them the same. Their sheets told another story:

| Habit | of the first four |
|---|---|
| parchment or cream in the colours | 4 |
| a red, orange or clay accent | 4 |
| letters with serifs | 4 |
| words on paper, card or labels | 4 |
| set in Europe | 4 |
| handmade stuff: cloth, wood, paper, print | 4 |
| before 1970 | 3 |

Part of it is the model. Part of it was us: the decks were full of old trades and paper. A deck can become a house style as surely as a menu can.

**So three things changed.** Every deck is now in groups that get an equal chance. Colours, letters and moods are dealt too. And the tools count habits across past games and say which to leave alone.

**Then six fresh agents** dealt from the new decks, on paper only. None had more than one of the old habits. They had a new one: all six chose a bright yellow. That is why colours are dealt now.

**Then the last two games,** Hot Lap and Do the Splits. Neither shares the old habits: pink and green, a finger on fogged glass, northern Manitoba; blown-up plastic, a street marker, a squall in the Philippines. The two 3D racers share their kind and nothing else in their facts.

Six is a small number. What to watch: labels and hand-lettering are still common, and every game so far has a wry little title.

## What the builders broke

Some 50 faults and gaps came back in two rounds, and most are fixed, with tests in `test/fixes.test.mjs`. The dearest were:

- no computer players in the base, so each game wrote its own;
- the picture tool said nothing when the graphics driver crashed;
- no tool ran a game's sound code, so a broken sound could ship;
- a one-thumb game couldn't be declared, and a second thumb on a held button was lost;
- a stick for the right thumb was silently dropped;
- the check cut long games short and called them endless.

Still open: nothing judges how a game sounds, and `shelf/platform.js` knows only squares, no slopes.

## Not checked

A real browser, a real controller, phone or TV, a graphics card, anyone's ears, anyone's hands.
