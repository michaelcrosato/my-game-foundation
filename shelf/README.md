# The shelf

Small finished parts for things that are hard to get right twice. A game imports one, copies one and changes it, or ignores them all. The base never imports from here.

| Part | What it does | Use it when | Leave it when |
|---|---|---|---|
| `platform.js` | A body that runs and jumps on squares, and rides rafts, lifts and doors | There is a floor, seen from the side | You swim, fly, climb freely, or look from above |
| `walker.js` | A body on foot in 3D: ground height, steps, posts, boxes, belts and lifts that carry it; turning a stick by the camera | First or third person on foot | Loose piles, ragdolls: `piles.js` in two dimensions, Rapier in three |
| `vehicle.js` | Anything that goes where its nose points and can slide | Karts, trucks, boats, sleds | You need suspension, rolling over, trains, bikes that balance |
| `piles.js` | Loose things with weight in two dimensions: piles, towers, chains, bridges, ragdolls, springs, motors, a hand that holds, and what hit what how hard | Things are stacked, toppled, hung, thrown or pushed about, seen from the side or from above | Piles in 3D (Rapier), jelly, cloth, water; somebody who runs and jumps (`platform.js`) |
| `body.js` | People, beasts, birds and bugs of any proportions in motion: you say where it is and what it wants (look, reach, carry, sit, wave, fall), it says where every joint is. Feet stay where they stand, steps follow the speed, and a few numbers make a character. No meshes, no colours | Somebody walks, in 3D or seen from the side on a canvas, and has no clips of its own | Heaps of ragdolls, hands that carry the weight (climbing, swinging), two bodies holding each other, a rigged model with its own clips |
| `hang.js` | Hanging your shapes on such a body: a limb's outline on a canvas, a mesh between two joints, capsules for a crowd in one draw call | You use `body.js` and want to start in ten lines | You place your own meshes one by one |
| `flock.js` | Many of one shape in one drawing, each with a place, a turn, a size and a tint, and a wave in the shader that each one keeps its own time by. No shapes, no paint | Birds, grass, shots, guests, rain, in 3D | A dozen things or fewer; limbs (`Pegs` in `hang.js`); tens of thousands that the graphics card could move by itself |
| `camera.js` | Easing at any frame rate, following without going through walls, shaking | Any moving 3D camera | A fixed view |
| `frame.js` | Fits a whole place, in 3D or flat, into the part of the picture that words, trays and thumbs leave (`pane.free`): never stretched, eased when it grows, the hero always in it, or a part of it that follows them. And from the glass to the world and back | The place has a size and you want to see all of it: a garden, a table, a tower, a board | Games about travelling somewhere; a player who turns and zooms the picture as the game |
| `talk.js` | A line typed out letter by letter with a press that finishes it, wrapped words with some of them marked, room for a bubble beside whoever speaks and off the edges, and a list of answers that is worked in the middle of play by pad, keys, mouse and thumb | People talk, call out or ask, and the game goes on round it | Everything that is said fits on a menu screen: `ui.list`. Where the words stand still, `pane.text` wraps by itself |
| `paths.js` | The cheapest way across squares, everything in reach, crowd flow | Boards, dungeons, towers | Open ground |
| `beat.js` | Which beat it is and how far off a press was | Rhythm | Music that only plays along |
| `synth.js` | A tone, a noise, a struck thing | You make sounds in code | You have recordings |

## What may come in

1. **Two unlike games have used it.** One game's part stays in that game. (`platform`, `vehicle`, `paths`, `beat` and `piles` were put here before any game had used them, from what many builders were found writing again and again. The first games that need them decide whether they stay.)
1. **Two unlike games have used it.** One game's part stays in that game. (`platform`, `vehicle`, `paths` and `beat` were put here before any game had used them, from what many builders were found writing again and again. `body` came in with one game on it, because half of all games have somebody in them and each had written a stiff doll. `talk` has one as well, `nobody-talks`, and nobody has used its `bubble` yet: three games had each written that by hand. The next games that need them decide whether they stay.)
2. **It is a mechanism, never a signature.** Waves, a path, a jump: yes. A train that crosses the map, a sandstorm that moves the road, a cat that sits on towers: no. When the owner's Geco engine gained a ready-made train and sandstorm, both games built afterwards had a train on the first map and a sandstorm on the second. None of the four before did.
3. **It has no look, sound, name or story**, and its numbers are arguments.
4. **It says when to leave it.**
5. **It has a test**, and it runs without a page.
