# My game foundation

A small base for browser games, and a way of working that keeps them from looking alike. Made to be used by an agent: ask for a game, and it follows `.claude/skills/make-game`.

![Six games made on it](docs/pictures/six-games.jpg)

Six fresh agents made these six from a sentence or two each. They share the base and not one run of five lines beyond it.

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
| [base/](base) | what every game needs and nobody sees: steps, controls on every device, menus' behaviour, saves, sound, robots. About 1,900 lines |
| [shelf/](shelf) | optional parts: driving, walking, jumping, roads, paths, cameras, music in time |
| [workflow/](workflow) | the decks that start each game somewhere else, a blank game, prompts to paste |
| [tools/](tools) | play it with robots, take pictures, listen to it, check it, compare it, build it |
| [games/](games) | the six |

## Read

- [What the search found](docs/FINDINGS.md): who made what with Opus 5.6, with links, prompts and licences
- [Why it is built like this](docs/WHY.md): general or specific, and how it sits beside the other engines
- [The controls](docs/CONTROLS.md): the owner's rules, and what the base does about each
- [The guide](docs/GUIDE.md): everything an agent needs to write a game
- [Six games](docs/experiments/games.md) and [ideas on paper](docs/experiments/ideas.md): what was tested, and what wasn't

## Not known yet

Nobody has played these in a real browser, on a real controller, phone or TV, or heard them. No licence has been chosen, so for now this is for its owner only. Typefaces in `games/*/type` keep their own free licences.
