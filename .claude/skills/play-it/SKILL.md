---
name: play-it
description: Plays a game on this foundation as a stranger would and says where it confuses, bores or breaks. Use it when a game can be played from start to end.
---

# Play it

Robots find what is broken and where nothing happens. They can't find boring. Do both.

1. **Robots:** `node tools/play.mjs <id> --seeds 40`. Look for: a robot that never ends (fine for `idle` in a game that waits for you), a spread that is all luck or none, an event that never happens (a feature nobody meets), one that happens all the time.
2. **Break it:** a fresh agent that reads `GAME.md` and `rules.js` and writes three nasty robots in a scratch file (not in the game): one that repeats the safest thing, one that mashes, one that stands where it shouldn't. If one of them wins, that is the first fault.
3. **A stranger:** a fresh agent that gets only the pictures of the title and the first minute (`tools/shot.mjs` on the first views, `--film 6`), and says what it thinks it should do, on a pad, on keys and on a phone. If that isn't what the game wants, the game has to show it, not tell it in a wall of text.
4. Write what you fix as a test or a robot, so that it stays fixed.
5. Say plainly: no person has played it, unless one has.
