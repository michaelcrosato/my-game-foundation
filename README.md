# My game foundation

A small base for browser games, and a way of working that keeps them from looking alike. Made to be used by an agent: ask for a game, and it follows `.claude/skills/make-game`.

![Games made on it](docs/pictures/seven-games.jpg)

Twenty-six games stand on it so far, each made by a fresh agent from a sentence or two.

**Does it help?** Measured, not hoped: strangers (AI players, not people) got a game made with it and one made without it for the same ask, didn't know which was which, and kept one. With its older guides it was kept 3 times out of 14 when both games were built anew; with this one 8 times out of 12, nearly always "barely". So it's about level, better finished and plainer to look at. The newest game, built on what the losses had in common, was kept 4 of 4. [The whole record](docs/experiments/with-and-without.md), losses included.

## Start

```
npm install
node tools/build.mjs hot-lap        one .html in out/, to open in a browser
node tools/serve.mjs                all of them, unbuilt, on this computer
```

Then, in Claude Code: *"Make me a game where ..."*

3D games need a browser with WebGPU: a current Chrome, Edge or Safari. The picture tools need no browser and no graphics card, but on Linux they want `mesa-vulkan-drivers`.

## What's in it

| | |
|---|---|
| [base/](base) | what every game needs and nobody sees: steps, controls on every device, menus' behaviour, saves, sound, robots. About 2,900 lines |
| [shelf/](shelf) | optional parts: driving, walking, jumping, bodies, piles, crowds, talk, roads, paths, cameras, music in time |
| [workflow/](workflow) | the decks that start each game somewhere else, a blank game, prompts to paste |
| [tools/](tools) | play it with robots, take pictures, listen to it, check it, compare it, build it |
| [games/](games) | twenty-six games |
| [showcase/](showcase) | one page that opens seven of them: `node tools/showcase.mjs` |

## Read

- [What the search found](docs/FINDINGS.md): who made what with Opus 5.6, with links, prompts and licences
- [Why it is built like this](docs/WHY.md): general or specific, and how it sits beside the other engines
- [The controls](docs/CONTROLS.md): the owner's rules, and what the base does about each
- [The guide](docs/GUIDE.md): everything an agent needs to write a game, and [more of it](docs/GUIDE-MORE.md), by topic
- [With it and without it](docs/experiments/with-and-without.md): twelve rounds of blind picks
- [The plan](docs/PLAN.md): what the rounds showed and what's next, ranked
- [The first six games](docs/experiments/games.md) and [ideas on paper](docs/experiments/ideas.md)

## Not known yet

Five older 3D games were played by their robots in a real Chrome on a real card: 57 to 60 pictures a second, no errors. No person has played or picked, and no real controller, phone, TV or ears have been near them. No licence has been chosen, so for now this is for its owner only. Typefaces in `games/*/type` keep their own free licences.
