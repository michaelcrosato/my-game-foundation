# What the search found

24 December 2026. Opus 5.6 came out on 21 December, so everything here is three days old at most, and stars and views say little.

**How to read it.** *Read* means the files were opened and read. *Says* means the maker says so. Nobody's code was run and nobody's game was played for this. A repository can't prove which model wrote it: "made with 5.6" is the maker's word, or a commit's. The full list, 397 works with links, is [sources.tsv](sources.tsv): 105 have a repository, 307 have a real prompt, 36 have both.

## The strongest finds

### Repository and prompts both there

| Work | Links | Licence | Why it matters |
|---|---|---|---|
| **Mountain King** and **Wave Ride**, Prasenjit (@prasenx) | [mountain-king](https://github.com/StarKnightt/mountain-king), [wave-ride](https://github.com/StarKnightt/wave-ride), [post](https://x.com/prasenx/status/2135753672202260743) | MIT | `PROMPT.md` in each, unedited. Hardest part first at final quality, then stop for a yes. A critic who didn't build it, four rounds at most, one that only plays. His two games share tools and a small nature kit, not a look |
| **world-taste**, the same maker | [world-taste](https://github.com/StarKnightt/world-taste) | MIT | Declare the world, hour, hero shot and art direction before code. A list of what gives a scene away as generated |
| **Bike Lisbon**, @drcollect | [bike-lisbon](https://github.com/drcollect/bike-lisbon) | MIT, map data ODbL | Four full prompts with a "go on when" after each, and a table of the dearest mistakes. A robot cyclist must finish 95 of 100 routes. A river went brown while every test passed: nobody had looked |
| **Standing Rain**, **Hollowmere**, Rez (@RezAIT00) | [agent-demos](https://github.com/RezAIT00/agent-demos) | none given: ideas only | How four agents work in one folder: one contract, one owner a file, stand-ins for what isn't built. Every run labelled with its model |
| **Twenty small games** and **eleven physics toys**, EmilyDuet | [opus-games](https://github.com/emilyduet/opus-games), [rapier-hoops](https://github.com/emilyduet/rapier-hoops) and ten like it | CC BY-NC: no copying | Twenty prompts of 180 to 330 letters gave twenty different games: each names one verb and one feel. The eleven toys share one byte-identical kit that holds plumbing only |
| **Graybox Factory**, rwxce | [graybox-factory](https://github.com/rwxce/graybox-factory) | MIT | A method in 12 skills, a starter of about 660 lines, nine finished games. Best touch and mouse rules found. A robot that ignores the main idea must do worse |
| **Heat Check**, Matt Johnston | [heat-check](https://github.com/mrchevyceleb/heat-check), [prompt](https://github.com/mrchevyceleb/model-proving-ground), [video](https://youtu.be/GW72NqGWEQE) | MIT | One paragraph, 663 turns, five and a half hours. A very good reader of odd controllers |
| **Slop Survivors** and **Slop Smashers**, CreativLLC | [survivors](https://github.com/CreativLLC/slop-survivors), [smashers](https://github.com/CreativLLC/slop-smashers) | MIT | The same maker and model twice. Eleven words of prompt gave the textbook game. Ideas, playing and complaining gave one of its own |
| **SUPRA**, petruhonk | [supra](https://github.com/petruhonk/supra) | MIT | "Decide only you": a shooter in which you feed guests dumplings |
| **browser-game-kit** and **Kilometer 9**, 0xInsiderhq | [kit](https://github.com/0xInsiderhq/browser-game-kit), [game](https://github.com/0xInsiderhq/kilometer-9) | MIT | Eighteen short prompts with blanks. "When the bot gets stuck, fix the game, not the bot" |

### Repository, rules or tools, but not the prompts

| Work | Links | Licence | Why it matters |
|---|---|---|---|
| **web-engine**, BrandeisPatrick | [web-engine](https://github.com/BrandeisPatrick/web-engine) | MIT | The strongest engine base seen, mostly by 5.5. Best input code seen. It measures sameness of its houses. Every game so far is city driving |
| **Ennui**, Nitjsefnie | [ennui](https://github.com/Nitjsefnie-Games/ennui) | MIT | Five robots measure boredom, and a boring build isn't released. "A larger number is never a first" |
| **Pitborn**, kylek-dev | [arena-prototype](https://github.com/kylek-dev/arena-prototype) | MIT code | A `taste.md` a craft: what the person said, what it was, what cured it. Old against new, blind, and the new one stays only if it wins |
| **Offshore**, Tony Simons | [offshore-surf](https://github.com/tony-simons-aiowa/offshore-surf), [video](https://www.youtube.com/watch?v=dPuFGoOWGK4) | MIT | A clumsy robot that follows only what the screen says |
| **Tire Money**, DanteboIz420 | [tire-money](https://github.com/DanteboIz420/tire-money) | MIT | The clearest small input layer: every device writes the same four things |
| **webgl-game-skills**, sanghuynhxuan | [webgl-game-skills](https://github.com/sanghuynhxuan/webgl-game-skills) | MIT | One list of actions for keys, pad and touch, made into buttons, hints and help |
| **Claude's Games**, richardtape (before 5.6) | [claudes-games](https://github.com/richardtape/claudes-games) | none given: ideas only | Eleven kinds of game, under 2% shared code. A script refuses a kind another game has had |
| **Sportle**, jsetza | [Sportle](https://github.com/jsetza/Sportle) | none given: ideas only | Sixteen sports on one base. Its prompts ask for the same renderer, people and menus, and the one game that had to look different needed 28 KB to get away |
| **avoid-ai-design**, funboy322 | [what 5.6 falls back on](https://github.com/funboy322/avoid-ai-design/blob/main/docs/model-defaults.md) | MIT | 40 pages, no style asked for. 5.5 gave cream and clay; 5.6 gives bright colour blocks. Banning one habit makes the next |

### Guidance from Anthropic
[Alex Albert's few lines](https://x.com/alexalbert__/status/2135109365401309225): rough and whole first, then look, fix the worst thing, look again, and say what is still weak. [Getting the most out of Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/): the whole job and a way to score it, the steps left open. [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/): most standing rules cost money and change nothing. One outside test with 5.6 agrees: [one 52-letter sentence did more than a page of rules](https://github.com/hector-enriquez/harnessrot).

## What the good ones share

1. **One idea with a verb,** in a named place at an hour. Not a kind of game.
2. **Rules apart from drawing,** in fixed steps, from a seed. Nearly every strong repository.
3. **Robots that press what a player presses.** The best add bad players: slow, clumsy, one that ignores the main idea.
4. **Named moments, pictures of them, and a judge who didn't build it.** Two or three rounds. Better or worse than last time says more than a score.
5. **A judge of pictures is not a player.** Pretty games had bosses you could lock for ever and doors that were painted on.
6. **Rough and whole first,** or the hardest view finished first. Both work. Polishing half a game doesn't.
7. **An honest end:** what was checked, what wasn't, what is weak.

## What makes them samey

- **Naming a kind of game and nothing else.** About 48 of 102 listed 5.6 games ride, race, fly or surf. One maker's six trucking games were called Northline, Nordline, North Relay, Nordspur, Nordspur and Kammweg.
- **"Be original."** Told only that, three of our three racing agents invented the same game, with the same title ([experiments/ideas.md](experiments/ideas.md)).
- **A base with a look:** menus, people, lights, a palette.
- **Ready-made moments.** When one engine gained a train and a sandstorm for tower defence, both games made after it had both.
- **Lists of banned looks.** They age with the model.
- **Our own cards.** Four games that looked nothing alike shared six habits, because our decks leaned that way ([experiments/games.md](experiments/games.md)).

## Controls

Of 36 shared game prompts, one names controller, keyboard and touch. No repository read had all of: controller, touch, mouse, switching between them in play, letting go of held keys when the page loses attention, and changing the buttons. That gap is what `base/input/` is for.

## Weak or wrong claims

- **The live city made "in one shot by Opus 5.6"** (25 November): [its own repository](https://github.com/RezAIT00/the-city-stands-up) says Opus 5.5, and several long passes.
- **The "AAA game" posts with millions of views:** X's readers' note says it is a rendered film with a game's screen laid over it.
- **The biggest prompt collection** (2,313 posts): 2,140 of its prompts were guessed from the video by a model. About 173 are real.
- **"One prompt"** often means hours of turns with tools. **"No assets"** often means scans and motion capture in the credits.
- **[flow-pk](https://github.com/TKY-27/flow-pk)** has a licence that shuts out Claude's maker. Nothing here comes from it.

## Not read

- **Reddit:** none of it. The sites that quote Reddit gave leads only.
- **YouTube:** titles, descriptions and linked repositories, not what is said or shown in the videos.
- **X:** public posts and the few replies shown to someone who isn't signed in. Prompts deeper in the replies are missing.
