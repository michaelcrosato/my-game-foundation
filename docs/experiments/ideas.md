# Test: what makes an agent's ideas differ?

24 December 2026. 22 fresh Claude Opus 5.6 agents, none seeing another's work, each designed one game on paper from one of two briefs: "a really good, original browser game, surprise me" (open) and "a really good, original 3D racing game for the browser" (race). They only differed in what they were told about how to choose.

- **A, nothing:** just the brief.
- **B, dealt hands:** list the obvious game and don't use it, then start from three random hands (`tools/draw.mjs`: how it moves, what the hands do, a place, what pushes back, a material, a light, whose eye to borrow), one game from each, pick the best to play.
- **C, "be different":** list the obvious game and don't use it, then think of three games as unlike it and each other as possible, pick the best to play.

| | Open | Race |
|---|---|---|
| **A** | A yawn passed from face to face at the opera · a runaway bedsheet in Trieste · a ripple under a hotel carpet · a house sliding down a hill, steered by calling relatives from room to room | Shrimp tractors on a drained seabed; the last one throws the next gate · snowploughs that cut the road they race on · skiffs on the yearly flood of a town's canals · ride-on mowers in head-high grass |
| **B** | A dog that winds up clockwork cows by running round them · hot bread thrown neighbour to neighbour down a steep lane · an ice block that is its own lens · a fish cart and a rumour that travels faster | Cars on a frozen reservoir that bends into swells · market trucks round a square that fills with stalls where no wheel went · dodgems on a ferry that tips toward the brightest headlamp · shrimp carts on the lowest tide, sprung to match the ripples |
| **C** | A log driver on rolling logs, Maine 1911 · a log driver on rolling logs, Quebec 1934 · furniture lowered on a rope in Valparaíso | "Monte Abaixo": wicker sledges in Madeira, two boots as the brakes · **the same game, same title** · **the same game, same title** |

## What it shows

1. **Telling a model to be different made it the least different.** Three of three racing agents in C produced the same game: same street in Funchal, same rule, same title, one driver's name in two of the three. Two of three open ones chose the same trade, tool and rule. The escape from the obvious is itself a habit, and every copy of the model has it. avoid-ai-design found the same with web pages: a banned default was replaced by "the tasteful escape that became the new median".
2. **Dealt hands gave eight different games out of eight.** Different places, rules, controls and materials.
3. **Opus 5.6 alone is better at this than expected:** A also gave eight different games. But they share habits you'd notice on a shelf: three of the four open ones are a soft thing that moves by bending (a yawn, a sheet, a carpet), and in all four races the racers change the ground they race on.
4. **One place turned up in both A and B:** shrimp carts on a drained harbour. B was dealt "a harbour at the lowest tide". So a card can still lead to a common spot, which is why `tools/alike.mjs --idea` compares each new sheet with the games before it.

## Limits

Three or four agents a cell, one model, one afternoon, ideas on paper and not finished games. I sorted "same" and "different" by reading them, and the cases above aren't close calls. C had 6 agents, A and B 8 each. B changed two things at once against A (hands, and the list of the obvious), so it can't say how much the list adds by itself; C says the list and a wish are not enough without the hands.

## What the workflow does with it

- An idea starts from `tools/draw.mjs`, not from "surprise me" or "be original".
- The obvious version is still written down, as a list of what to leave out, never as the way to find the idea.
- The sheet is compared with every game before it, before any code.
