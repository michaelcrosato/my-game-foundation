# Why it is built like this

The question was: one general engine that grows outwards, or a row of specific ones?

**Neither alone. A small base that holds only what no player would call a style, some optional parts, and a specific game on top each time.** The base makes games cheaper and sturdier. It can't make them different: that takes a way of working, and a memory of what was made before.

## What points that way

| Seen | Says |
|---|---|
| Nobody we found has a row of strong, varied games from one big engine. The varied shelves share very little: under 2% of the code in one, the test tools alone in another, an identical kit of plumbing in a third | share plumbing, not looks |
| The big shared bases we found are strong in one family: city driving, phone sports, car combat | a big base narrows |
| VibeGame, a published test: taking the engine away cost 10 points of 53, and lessons from one kind of game could hurt another | keep a base, keep kinds apart |
| OpenGame, a published test: a core with five starters sorted by how things move beat the core alone by 7 to 9 points | optional parts help |
| Your own Geco test: the engine cut cost by 43% and output by 62%, and won 20 of 37 blind votes, which is about even. Looks and motion decided nearly every one | an engine buys speed, not quality |
| Geco again: a ready-made train and sandstorm turned up in both games made after them | no signature moments in shared code |
| my-3d2dge: 30 of its 33 example kits were deleted because games copied them badly | no whole games as templates |

These are other models, other sizes and small numbers. So it was tested here, in five rounds: `docs/experiments/with-and-without.md`. Against no foundation at all, with equal work, blind AI strangers kept its games 4 times of 6, then 1 of 6, and twice of 2 in tower defence. What it reliably gives is feel, order and checking. What decides a pick is how much game there is and whether it keeps its promise, and that comes from the way of working, not the base.

## What is in the base, and the test for it

A thing belongs in the base when every game needs it, it is hard to get right twice, and **a player couldn't tell from it which base a game was made on**: steps and seeds, controls on every device, how menus behave, words that fit a TV and a phone, sound switching on, saves, bests, the same play again by link, by date or as a ghost, robots, pictures. Everything that shows is a grey stand-in, ugly on purpose, and the check lists each one still in use.

Not in it: lights, colours, typefaces, camera distances, characters, menu layouts, sounds, effects, waves, what is scored and how a ghost looks.

The shelf holds mechanisms that two unlike games needed, or will. A one-look engine is welcome on top: that is a specific thing, and it says so.

## What keeps games apart

1. **The first idea comes out of the words of the ask,** two more from dealt sparks: a place, something for the hands, something that pushes back, letters, a shape for the title.
2. **Habits are counted.** Strangers sorted eight games by their maker without a mistake, by the letters and the menu. Those are dealt now and what's worn is named; in the next six games one sorter still got all right and the other didn't.
3. **A sheet of facts a game.** `alike` compares them and names the habits the shelf is falling into.
4. **Pictures compared** for colour, layout and words once the game is built.

## How it sits beside your other engines

Nothing in them was changed, and no code was copied from them.

| | What it is for | Together with this |
|---|---|---|
| **Geco** | the most ready-made content; cheapest when its kits fit | use it when you want that content and don't mind its face. Its tools shaped these |
| **my-3d2dge** | the controls standard, 2D characters | its quoted rules are the law in `docs/CONTROLS.md` here |
| **my-gecam** | one look, done deeply: old camera footage | the good kind of one-trick engine. It could sit on this base's controls |
| **my-3danimations** | walking, fighting, moving people | wants three.js r182; this uses r186. Not joined up yet |
| **my-game-audio** | finished music and sounds | one file, works offline. The first thing worth adding |
| **spawnforge** | creatures from a seed | through .glb files. No licence is stated yet |

## What isn't here

- The 52in1 hub's sessions, challenges, online play and languages.
- The DualSense's extras: triggers, gyro, light, speaker.
- Playing online, VR, and a WebGL fallback: 3D needs WebGPU, as your matrix asks.
- Characters. `shelf/body.js` moves a body and hangs nothing on it. Faces, hands with fingers, cloth and talking up close are still yours to make, and that is where generated games look worst.
- Ears. The tools find a sound that is lost, too loud or repeated, not one that is ugly.
