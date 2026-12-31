# Making a game on the base

What you need to write `games/<id>/`, to read once, whole. What only some games need is in `docs/GUIDE-MORE.md`: the list at the end says what's there. Import only from `base/index.js` and, if you like, `shelf/`.

## The shape

```
games/<id>/
  GAME.md     the one-page sheet, written first
  game.js     what the game is made of: actions, numbers, views, robots, screens
  rules.js    begin() and step(): plain data in, plain data out. No page, no pictures
  show.js     draws the world and answers its events. Decides nothing
  (more files as it grows: screens.js, sounds.js, robots.js, art/...)
```

Rules and show are apart for one reason: rules without a page can be played a thousand times a minute by robots, saved, replayed and shared.

## The rules

```js
export function begin({ rng, n, options, count }) { return { boat: { x: 0, y: 0 } }; }      // the world: plain data
export function step(world, { seats, n, dt, t, tick, rng, options, say, end }) { ... }       // 60 times a second
```

- `n` holds your `numbers`, live. `rng()` is 0 to 1; also `rng.int(6)`, `.range(a, b)`, `.chance(p)`, `.pick(list)`, `.shuffle(list)`, `.weighted([[thing, 3]])`. Never `Math.random()`.
- `say('hit', { x, y, power })` tells the show and the sounds something happened; the event's `name` is always its own, so call a thing's name something else in there. `end({ won, score, winner, ... })` ends the play; `winner` is a seat, from 0.
- `offer(i, 'talk', 'Knock')` shows player i that touch button while it does something; `offer(i, 'talk', null)` takes it away.
- After `end()` nothing steps. With `goesOn: true` in game.js the world runs on until the end screen: a car rolls out, a crowd leaves.
- `seats[i]` is what player i wants this step:

| | |
|---|---|
| `.pressed('jump')` `.down('jump')` `.released('jump')` | a button |
| `.held('jump')` | seconds down |
| `.value('gas')` | 0 to 1, a trigger's travel |
| `.stick('move')` | `{ x, y, len }`. x right, **y down**: forward is `-y` |
| `.look('look')` | `{ x, y }` radians to turn this step |
| `.aim('aim', px, py)` | `{ x, y, len }`: which way they aim from (px, py), or null |
| `.point('point')` | `{ x, y, at }`: 0 to 1 across the view, and the place in the world. `at` is null for a robot that hammers everything: `p.at ?? { x: p.x * 16, y: p.y * 9 }` |
| `.auto('gas')` | true when the game must do this itself: a touch player, an action with `touch: { auto }` |
| `.assist` | true for a touch player who has touch help on |

For `aim` and `point`, the show sets `seat.project = (x, y) => ({ x, y })`: from a place on the view (0 to 1) to a place in the world.

## game.js

```js
export default {
  id, title, stage: 'flat' | 'three',
  seats: { most: 1, dropIn: false },        // most: 2 to 4 gives "play together" and a lobby
  //  together: true                           they play with each other, not against: nobody asks for a winner
  //  fill: 4, rivals: 'able'                  computer players take the empty seats: a robot's name, a list, or (i, options) => name.
  //                                           The rules see 4 seats like any others; ctx.people says how many are real
  lasts: 300, linger: 1.2,                  // longest play in seconds, for the tools; pause before the end screen
  options: { size: 6 },                     // what a play may be started with: app.play({ options: { size: 8 } })
  tries: [{ size: 4 }, { size: 8 }],        // every other way to start that has to work: see Levels
  optionsFor: (app) => ({ tall: app.h > app.w }),   // what the screen or the settings decide, read once when a play begins
  losing: false,                            // a cosy game where nothing can be lost: a robot that hammers everything may get to the end
  keptAs: (world) => ({ day: world.day }),  // your words for a play that was left in the middle; keeps: false when a play is a minute or two: see Stop and go on
  bests: { by: ['level'], time: ['low', (r) => r.won && r.seconds], flies: 'high', dry: 'any', wins: ['sum', (r) => r.won] }, ghost: 'time', daily: (rng) => ({ level: rng.int(4) }),   // see The same game again
  heap: { things: ['ice', 'bees'], add: (world, thing, ctx) => { ... } },   // what piles up in a play: see The heap
  hides: ['music', 'flashes'],              // settings of the base that would do nothing here
  actions, numbers, settings: [],           // settings: extra rows, like { id: 'names', say: 'Name tags', options: [...], start: true }
  begin, step, bots, score: (result) => result.score,
  views, clips, heard: { hit: 'thud', tick: null }, screens,
  takes: (pane, app) => ({ score: { top: 60 }, tray: app.match?.world.tray ? { bottom: 90 } : null }),   // what your words and trays take of the picture: see The whole place in one picture
  page: { ground: '#101418', ink: '#eee', first: 'Opening the lock gates', about: 'One sentence.' },   // the page before the game is there
  onScreen(screen, app) {}, onSetting(id, value, app) {}, onJoin(seat, app) {},
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
```

**Levels** that are chosen by an option, `options: { level: 0 }`, need two more lines, or the tools only ever play the first. `tries: [{ level: 1 }, { level: 2 }]` names the others: the check has the able robot finish each, and `node tools/play.mjs <id> --with tries` plays them all with every robot (`--with level=0..5` for a run of them). And a view for each, `cave: { seconds: 20, bot: 'able', options: { level: 2 } }`: words and pictures are only checked where a view goes.

**Things that pile up in a play,** foes, gifts, rules, weathers: name them all in one list, `heap`, and the tools try each alone and dozens at once. *More: The heap.*

**Stop and go on.** The base keeps a play that is left in the middle, and the next visit can take it up again. For that the world is plain data and holds each thing in one place (a foe that is also `w.target` comes back as two: keep its id), `show.begin(world)` can start in the middle, and your own title offers it first: `if (app.kept)`, a choice that calls `app.goOn()`. The blank game shows how. Or say `keeps: false` where a play is a minute or two. *More: Stop and go on.*

**The same game again.** A play is its seed, its options and its presses. So the base keeps bests for each level (`bests`, `app.beat`, `app.best()`), sends a challenge as a link (`app.share()`, `app.asked`), has one a day for everybody (`app.daily()`) and runs your best play beside you (`ghost`, `app.ghost`). *More: The same game again.*

**Actions.** One list for every device; see `docs/CONTROLS.md` for which buttons.

```js
move:  { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Move' }       // dpad: true adds the d-pad
look:  { kind: 'look',  mouse: true, pad: 'right', touch: 'drag', say: 'Look' }               // holds the mouse in play
aim:   { kind: 'aim',   mouse: true, pad: 'right', touch: 'stick', say: 'Aim' }
point: { kind: 'point', mouse: true, pad: 'left',  touch: { tap: true }, say: 'Point' }       // a pointer the pad moves: slowly at first, at full speed after half a second
throw: { keys: ['Mouse0', 'KeyJ'], pad: ['Pad2'], touch: { size: 'big' }, say: 'Throw' }      // big, mid, small
talk:  { keys: ['KeyE'], pad: ['Pad3'], touch: { offered: true }, say: 'Talk' }               // shows only when offered
gas:   { keys: ['KeyW'], pad: ['Pad7'], touch: { auto: 'it drives itself', size: 'mid' }, say: 'Go' }   // the rules do it when seat.auto('gas'); the size is its button with touch help off
spot:  { kind: 'point', mouse: true, pad: { by: 'step' }, touch: { tap: true }, say: 'Choose a square' }   // on a pad the action `step` does this job
pick:  { keys: ['Mouse0', 'Enter'], pad: ['Pad0'], touch: { tap: true }, say: 'Pick' }        // a tap; also { swipe: 'up' }
grip:  { keys: ['Mouse0'], pad: ['Pad7'], touch: { hold: true }, say: 'Hold' }                // a thumb anywhere on the glass; with a `point` action it takes the pointer along, so things can be dragged. { hold: 'still' }: once it has rested there, so that a drag can turn the view
pull:  { kind: 'stick', keys: 'Arrows', pad: 'left', mouse: 'pull', touch: 'pull', say: 'Pull' }   // how far that thumb, or the held mouse, has come from where it went down. The step that sees it let go still has it
```

Keys for sticks: `'WASD'`, `'Arrows'`, `'IJKL'`, `'Sides'` (A D and ← →, when W and S are pedals), joined by +, or `{ up, left, down, right }`. `keys2` is the right half when two share a keyboard. Pad0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1, 6 L2, 7 R2, 8 Create, 9 Options (pause, always), 10 L3, 11 R3, 12 to 15 d-pad, 17 touchpad.

**Numbers** worth tuning: `{ speed: { v: 4, min: 1, max: 12, say: 'Speed' } }`. Dev mode makes a slider of each: press ` , or both sticks in, or three fingers, while the game is paused. It is yours, not the player's: no menu of a finished game names it. `dev: [{ say: 'Skip to the boss', do: (app) => ... }]` adds buttons.

## Hands or a robot

Somebody has to play the game for its pictures, its clips and the check. You play it yourself anyway, with `node tools/sit.mjs`, so keep that play: `node tools/sit.mjs keep <name> first` writes its presses from the start of the play to `games/<id>/tapes/first.json`, and `bot: 'tape:first'` plays it wherever a robot's name may stand.

- **Keep your hands** for free building, precise jumps, anything where a robot would have to be clever; and for the best ten seconds of a clip.
- **Write `able`** where playing well is a line or two (go to the nearest, press when it is near), and where the seed makes each play another one: only a robot plays a hundred of them, and only with one do the tools know how slower hands (`late`) and every level of `tries` do.
- **Both** is fine: a robot for the numbers, hands for the pictures. The check wants one of the two to reach an end.

```js
views: { stack: { bot: 'tape:first', seconds: 34 }, crash: { bot: 'tape:first', until: (w) => w.fell > 3 }, end: { bot: 'tape:first', screen: 'over' } },     // without seconds or until: where the tape ends
clips: { tower: { bot: 'tape:first', from: 22, seconds: 9 } },
```

A tape brings its own seed, options, players and the `set` of the view it began in; a view's own aren't read. The same rules make it the very same play to the last number, on every screen, though what `optionsFor` decided is what it was where you played. When the rules have changed since, it is played all the same, and each tool says in a line for how long it is the same play and whether it no longer gets as far. `view tape:first 30` in `sit.mjs do` puts you thirty seconds into it: play on, and keep a longer one. Where a new go begins by itself, `keep <name> first --back 1` takes the one before.

**Robots** press actions: `able: (world, me, { t, rng, n, memory }) => ({ move: [1, 0], throw: 1, look: [0.02, 0], aim: { x: 1, y: 0 }, point: { at: { x: 3, z: -2 } } })`. A robot names a place **in the world** to point at, in whatever `seat.project` gives, and that is right on every screen; `point: [0.5, 0.5]` is a place on the glass, and has no `.at` where there is no picture. A button left out is let go; to press again, let go first. `idle` does nothing. A third, `without`, plays well but ignores this game's own rule: worth having when you doubt that the rule matters. More come with the base and fit any game: `masher` hammers everything, `leaner` holds everything; if one does well the check fails. The mind also gets `actions`, `ctx` and `game`.
**`late`** is your own `able` with a new player's hands: it sees late, changes its mind four times a second at most, and presses a little early, late or not at all. You write nothing for it, but `able` has to decide from the `world` it is given and keep what it remembers in `memory`. The check says how it does beside `able`, start by start. `practised` is the same player after an evening. *More: Slower hands.*

**Views** are the moments you want to look at, and the check and every picture go by them: `busy: { seed: 3, bot: 'able', seconds: 40, until: (w) => w.wave === 3, set: (w) => { ... }, screen: 'play', after: (app) => { ... } }`. `match: false` for a title with nothing behind it. A list of robots, `bot: ['able', 'late']`, is a play for as many; with an `until` and no `seconds` it has as long as `lasts`. `later: 2` goes on for two seconds after `until` came true or the play ended, to see the crowd leave or the rain start (after an end, only with `goesOn`). A player sees `linger` seconds of that before the end screen. A view is played twice, once to find its moment and once with the show: so `until` only asks, and what the view needs in its world goes into `set`.
**Clips** are the demo loop on the title and what gets filmed: `{ chase: { seed: 2, bot: 'able', seconds: 9, set(w) {} } }`. `from: 20` begins one twenty seconds in.

## The show

```js
export async function make(app, stage, tell) {
  await tell('Laying the rails', 0.3);                     // the loading screen; say what is really happening
  await app.pane.useFace(face, 'serif');                   // one typeface, on purpose: node tools/font.mjs <id> <name> [weight]
  app.sound.define('thud', (ac, out, t, { pitch }) => { ... });   // shelf/synth.js has pieces
  return {
    begin(world) {}, stepped(world, first) {},             // begin: a new play, or one that has gone on for ten minutes. stepped: after each step, to keep places for smooth drawing
    on: { hit(e, app) { ... } },                           // events from say()
    draw(world, alpha, app, dt) {},                        // world is null on the title before any play
    hero: () => ({ x, y, z, r }),                          // where the player's own thing is, for the tools: see The picture keeps the player
    settle(app) {},                                        // for pictures, seldom needed: see below
  };
}
```

- **flat:** `const c = stage.begin()` gives a 2D context in CSS pixels, `stage.w` by `stage.h`. You paint the ground.
- **three:** `stage.THREE`, `stage.TSL`, `stage.renderer`; `stage.draw(scene, camera)`; `stage.split([{ x, y, w, h, scene, camera }])` for several players; `await stage.ready(scene, camera)` builds everything in the scene behind the loading screen: see the next point. three.js r186.1 on WebGPU: node materials and TSL, no `ShaderMaterial`, no `EffectComposer`. No lights or tone mapping are set: choose them.
- **Nothing new in the middle of play (3D).** What three.js draws for the first time it builds, and the picture stands still for a tenth of a second or two. So call `stage.ready` last in `make`, with everything in the scene, hidden or not; make each material once and keep it; turn a light's `intensity` to 0 and never its `visible` off. The check says what still came late. *More: Built ahead.*
- **The picture keeps the player.** Five of six strangers said that ours lost them, hid what came at them, or lay under words. `hero()` says where the player's own thing is, in 3D in the world, `{ x, y, z }`, in a flat game on the screen in CSS pixels, `{ x, y }`, and null while it isn't in play; or say `hero: 'eyes'` where the game is seen through their own eyes. Then the check has it played on three screens and says when the picture lost them and what lay over them. `threats: () => [{ id, name, x, y, z }]` does the same for what can hurt. *More: The picture keeps the player.*
- **Smooth on fast screens:** `const b = new Blend(); b.keep('boat', [x, y])` in `stepped`, `b.at('boat', alpha)` in `draw`.
- **Pictures of a moment:** on the way to a view's moment every event reaches `on` at once while `app.hurrying` is true: skip puffs, shakes and sounds then. The last second and a half goes frame by frame, as in play. `settle(app)` comes last, for what takes longer to come right.
- **Sounds that last:** `app.sound.steady('engine', (ac, out, t) => { ...; return (v, t) => osc.frequency.setTargetAtTime(v.speed * 4, t, 0.05); })`, then `app.sound.hold('engine', { gain: 0.3, speed })` every frame. They fade by themselves when play stops. `app.sound.ready((ac, buses) => ...)` runs when the browser first allows sound: start music there, on `buses.music`.
- **3D that catches people out:** `PCFSoftShadowMap` is gone from r186 (use `PCFShadowMap` or `VSMShadowMap`); shadows leak at joints unless `material.shadowSide = THREE.DoubleSide`; three's `mx_worley_noise` crashes the software driver these tools draw with, though not a real card. In an instanced mesh `positionLocal` already has the instance's place, turn and size in it when `positionNode` runs: the bare shape is `positionGeometry`. On the shelf and in three.js, facing 0 looks along -z: `mesh.rotation.y = -face`.
- On a slow card the base draws the 3D softer, down to half, and sharper again when there is room; the words stay sharp. `keepSharp: false` in game.js leaves the sharpness alone.
- `app.settings.shake` (0 to 1) and `app.settings.flashes` (true or false) are the player's: respect them. `app.devices.seats[0].rumble(0.6, 0.3, 120)`.

## The whole place in one picture

Strangers keep the games that show all of the place, with words, trays and thumbs beside it. Say in `takes` what your words and trays take of the picture (thumbs, buttons, notches and a TV's edge are counted already); `pane.free` is then the part that nothing lies on, and `shelf/frame.js` fits the place into it on every screen, never stretched. *More: The whole place in one picture*, with the ten lines for a 3D and a flat game. Leave it for games about travelling somewhere.

## Screens

`screens: { title, play, pause, settings, controls, over, lobby, loading }`, each `(ui, pane, app, dt) => { ... }`, drawn on `pane.ctx` over the game. `play` is the HUD. A screen you leave out is a grey stand-in; the check lists them.

```js
title(ui, pane, app) {
  const I = pane.inner, s = pane.size('big');              // inner: clear of notches and a TV's edge
  ui.begin('title', { first: 'play' });
  const it = ui.item('play', I.x, I.b - 80, 260, 64);      // you draw; the base does focus, hover, press, tap, repeat
  pane.text('Cast off', I.x, I.b - 40, { size: 'big', color: it.focus ? '#fff' : '#9ab', max: 260 });
  if (it.pick) app.play();
  if (app.wantsKey) pane.text(...);                        // "press any key once for sound": only a player on a pad needs it
}
```

- `ui.item(id, x, y, w, h, { value, min, max, step })` is a slider, `{ value, options }` a list to turn; then `.changed` and `.value`. Also `ui.back`, `ui.tab`, `ui.swiped`.
- `ui.list(rows, { x, y, w, h, tall, gap }, (row, it, at) => { ...draw one... })` for rows that may not all fit: it scrolls by focus, finger and wheel. Rows are `{ id, do(value), value, options, ... }`; it returns `{ from, to, count }`.
- `pane.text(words, x, y, { size, weight, color, align, base, max, lines, edge })` fits, wraps and shrinks. `pane.size('small' | 'body' | 'big' | 'huge')`. `pane.place` is `far`, `phone-up` or `phone-side`: lay out for each. `pane.free` is what is left for the place.
- Menus are deaf while a play goes on: `ui.item` works on every screen but `play`. What is picked in the middle of play, like an answer, is the rules' to know. *More: Words to talk with.*
- `app.settingRows()` with `app.set(id, value)`; `app.controlRows()` with `app.rebind(name)`; `app.play()`, `.again()`, `.goOn()`, `.resume()`, `.quit()`, `.lobby()`, `.go(name, { from })`, `.fullscreen()`; `app.data` is what `go` passed, and the result on `over`; `app.notice` is a line to show on the pause screen.
- Touch controls: set `drawsTouch: true` and draw `app.devices.touch.layout`: `sticks`, `buttons` `{ name, say, x, y, r, held }` and `pause`. Hits are already handled.
- Prompts: `app.devices.seats[0].prompt('throw').text`.

## The tools

They need no browser and no graphics card. Each says how to use it when it is run without a word after it.

| | |
|---|---|
| `node tools/sit.mjs open <id> --at phone-up`, then `do <name> "..."`, `keep`, `end` | your hands on it: press, look, press again; `--film 8` to see movement |
| `node tools/shot.mjs <id> [view] [--film 2]` | pictures of views, screens and tapes at TV, laptop, phone both ways, on one sheet |
| `node tools/check.mjs <id> [--quick]` | all that can be found without taste, a minute or so on a computer with nothing else to do. The robots share that minute, every robot and start some of it: `LEFT OUT` says what there was no time for, and `--all` plays it all. It says when each part begins and that it is still at it, and writes it all to `out/<id>/check.txt` as it goes. What the robots found is remembered until the rules, the robots or anything that game.js imports change |
| `node tools/play.mjs <id>` | robots, many plays, numbers. Every level: `--with tries` |
| `node tools/feel.mjs <id>` | what a press does, measured |
| `node tools/hear.mjs <id> [--mix]` | the real sound with no speakers |
| `node tools/font.mjs <id> <name> [weight]` | a free typeface from fontsource.org, into the game |
| `node tools/build.mjs <id>` | one .html |

*More: The tools*, with every switch.

## What else there is

`docs/GUIDE-MORE.md`, to open when you need it: `grep -n '^## ' docs/GUIDE-MORE.md`, then read that part.

| When | Read there |
|---|---|
| foes, gifts or rules pile up in one play | The heap |
| the title offers a play that was left; something is lost when it is taken up again | Stop and go on |
| bests, a link to send, one a day, a ghost to race | The same game again |
| `late` says that a level is a wall | Slower hands |
| 3D: `built:` in the check names things that came late | Built ahead |
| the check says the picture loses the player, or words lie over them | The picture keeps the player |
| the place has to fit beside words, trays and thumbs | The whole place in one picture |
| somebody talks: a line typed out, a bubble by whoever speaks, answers to pick in the middle of play | Words to talk with |
| things are stacked, thrown, hung, toppled; ragdolls, cranes, ropes | Things that pile up |
| people, beasts or birds walk about | Somebody in it |
| hundreds of one shape | Crowds |
| a tool's switches; the door `window.__game` | The tools |
