# Making a game on the base

Everything an agent needs to write `games/<id>/`. About 5 minutes to read. Import only from `base/index.js` and, if you like, `shelf/`.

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
- `say('hit', { x, y, power })` tells the show and the sounds something happened. `end({ won, score, ... })` ends the play.
- `seats[i]` is what player i wants this step:

| | |
|---|---|
| `.pressed('jump')` `.down('jump')` `.released('jump')` | a button |
| `.held('jump')` | seconds down |
| `.value('gas')` | 0 to 1, a trigger's travel |
| `.stick('move')` | `{ x, y, len }`. x right, **y down**: forward is `-y` |
| `.look('look')` | `{ x, y }` radians to turn this step |
| `.aim('aim', px, py)` | `{ x, y, len }`: which way they aim from (px, py), or null |
| `.point('point')` | `{ x, y, at }`: 0 to 1 across the view, and the place in the world |
| `.assist` | true for a touch player who has touch help on |

For `aim` and `point`, the show sets `seat.project = (x, y) => ({ x, y })`: from a place on the view (0 to 1) to a place in the world.

## game.js

```js
export default {
  id, title, stage: 'flat' | 'three',
  seats: { most: 1, dropIn: false },        // most: 2 to 4 gives "play together" and a lobby
  lasts: 300, linger: 1.2,                  // longest play in seconds; pause before the end screen
  actions, numbers, settings: [],           // settings: extra rows, like { id: 'names', say: 'Name tags', options: [...], start: true }
  begin, step, bots, score: (result) => result.score,
  views, clips, heard: { hit: 'thud', tick: null }, screens,
  page: { ground: '#101418', ink: '#eee', first: 'Opening the lock gates', about: 'One sentence.' },   // the page before the game is there
  show: async (app, stage, tell) => (await import('./show.js')).make(app, stage, tell),
};
```

**Actions.** One list for every device; see `docs/CONTROLS.md` for which buttons.

```js
move:  { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Move' }       // dpad: true adds the d-pad
look:  { kind: 'look',  mouse: true, pad: 'right', touch: 'drag', say: 'Look' }               // holds the mouse in play
aim:   { kind: 'aim',   mouse: true, pad: 'right', touch: 'stick', say: 'Aim' }
point: { kind: 'point', mouse: true, pad: 'left',  touch: { tap: true }, say: 'Point' }       // a pointer the pad moves
throw: { keys: ['Mouse0', 'KeyJ'], pad: ['Pad2'], touch: { size: 'big' }, say: 'Throw' }      // big, mid, small
talk:  { keys: ['KeyE'], pad: ['Pad3'], touch: { offered: true }, say: 'Talk' }               // shows only when offered
gas:   { keys: ['KeyW'], pad: ['Pad7'], touch: { auto: 'it drives itself' }, say: 'Go' }      // the rules do it when seat.assist
pick:  { keys: ['Mouse0', 'Enter'], pad: ['Pad0'], touch: { tap: true }, say: 'Pick' }        // a tap; also { swipe: 'up' }
```

`keys2` is the right half when two share a keyboard. Pad0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1, 6 L2, 7 R2, 8 Create, 9 Options (pause, always), 10 L3, 11 R3, 12 to 15 d-pad, 17 touchpad.

**Numbers** worth tuning: `{ speed: { v: 4, min: 1, max: 12, say: 'Speed' } }`. Dev mode (from the pause screen: `app.go('dev', { from: 'pause' })`) makes a slider of each. `dev: [{ say: 'Skip to the boss', do: (app) => ... }]` adds buttons.

**Robots** press actions: `able: (world, me, { t, rng, n, memory }) => ({ move: [1, 0], throw: 1, look: [0.02, 0], aim: { x: 1, y: 0 }, point: [0.5, 0.5] })`. A button left out is let go; to press again, let go first. Write four: `able`, `clumsy` (late and imprecise, like a person), `without` (good, but ignores this game's own rule), `idle`.

**Views** are the moments you want to look at: `busy: { seed: 3, bot: 'able', seconds: 40, until: (w) => w.wave === 3, set: (w) => { ... }, screen: 'play' }`. `match: false` for a title with nothing behind it.
**Clips** are the demo loop on the title and what gets filmed: `{ chase: { seed: 2, bot: 'able', seconds: 9, set(w) {} } }`.

## The show

```js
export async function make(app, stage, tell) {
  await tell('Laying the rails', 0.3);                     // the loading screen; say what is really happening
  app.pane.font = '"Own Face", serif';                     // one typeface, on purpose
  app.sound.define('thud', (ac, out, t, { pitch }) => { ... });   // shelf/synth.js has pieces
  return {
    begin(world) {}, stepped(world, first) {},             // stepped: after each step, to keep places for smooth drawing
    on: { hit(e, app) { ... } },                           // events from say()
    draw(world, alpha, app, dt) {},                        // world is null on the title before any play
  };
}
```

- **flat:** `const c = stage.begin()` gives a 2D context in CSS pixels, `stage.w` by `stage.h`. You paint the ground.
- **three:** `stage.THREE`, `stage.TSL`, `stage.renderer`; `stage.draw(scene, camera)`; `stage.split([{ x, y, w, h, scene, camera }])` for several players; `await stage.ready(scene, camera)` builds shaders behind the loading screen. three.js r186.1 on WebGPU: node materials and TSL, no `ShaderMaterial`, no `EffectComposer`. No lights or tone mapping are set: choose them.
- **Smooth on fast screens:** `const b = new Blend(); b.keep('boat', [x, y])` in `stepped`, `b.at('boat', alpha)` in `draw`.
- `app.settings.shake` (0 to 1) and `app.settings.flashes` (true or false) are the player's: respect them. `app.devices.seats[0].rumble(0.6, 0.3, 120)`.

## Screens

`screens: { title, play, pause, settings, controls, over, lobby, loading }`, each `(ui, pane, app, dt) => { ... }`, drawn on `pane.ctx` over the game. `play` is the HUD. A screen you leave out is a grey stand-in; the check lists them.

```js
title(ui, pane, app) {
  const I = pane.inner, s = pane.size('big');              // inner: clear of notches and a TV's edge
  ui.begin('title', { first: 'play' });
  const it = ui.item('play', I.x, I.b - 80, 260, 64);      // you draw; the base does focus, hover, press, tap, repeat
  pane.text('Cast off', I.x, I.b - 40, { size: 'big', color: it.focus ? '#fff' : '#9ab', max: 260 });
  if (it.pick) app.play();
  if (app.sound.waiting) pane.text(...);                   // "press a key for sound": a pad can't start it
}
```

- `ui.item(id, x, y, w, h, { value, min, max, step })` is a slider, `{ value, options }` a list to turn; then `.changed` and `.value`. Also `ui.back`, `ui.tab`, `ui.swiped`.
- `pane.text(words, x, y, { size, weight, color, align, base, max, lines, edge })` fits, wraps and shrinks. `pane.size('small' | 'body' | 'big' | 'huge')`. `pane.place` is `far`, `phone-up` or `phone-side`: lay out for each.
- `app.settingRows()` with `app.set(id, value)`; `app.controlRows()` with `app.rebind(name)`; `app.play()`, `.again()`, `.resume()`, `.quit()`, `.lobby()`, `.go(name, { from })`, `.fullscreen()`; `app.data` is what `go` passed, and the result on `over`; `app.notice` is a line to show on the pause screen.
- Touch controls: set `drawsTouch: true` and draw `app.devices.touch.layout`: `sticks`, `buttons` `{ name, say, x, y, r, held }` and `pause`. Hits are already handled.
- Prompts: `app.devices.seats[0].prompt('throw').text`.

## The tools

| | |
|---|---|
| `node tools/draw.mjs` | random starting points |
| `node tools/new.mjs <id> --title "..." --stage three` | the folder |
| `node tools/alike.mjs <id> --idea` | the sheet against every game before it |
| `node tools/play.mjs <id> --bot able,clumsy --seeds 20` | robots, many plays, numbers |
| `node tools/shot.mjs <id> [view] [--big] [--film 2]` | pictures at TV, laptop, phone both ways, on one sheet in `out/<id>/` |
| `node tools/check.mjs <id>` | everything that can be found without taste |
| `node tools/alike.mjs` | pictures, screens, words and code against each other |
| `node tools/build.mjs <id> [--offline]` | one .html |
| `node tools/serve.mjs` | a real browser on this computer |

They need no browser and no graphics card. In a page, `window.__game` does the same by hand: `.view('busy')`, `.press('throw')`, `.robot('able')`, `.byHand()`, `.frame(60)`, `.world`, `.hash()`, `.errors`.
