# More of the guide

What only some games need. `docs/GUIDE.md` comes first, whole; open this one at the part it names.

## The heap

The heap is everything that can come into play and stay: foes, gifts, rules, weathers. Give each a name in one list, keep what's in play in the world as names or `{ kind }`, and let the rules ask for them. `add` puts one into a world that has just begun; the tools use it to try each alone (which change nothing?) and dozens of piles at once (what breaks beside what?): `node tools/play.mjs <id> --heap`. How often something new turns up is read from the kinds in your events and your world, so name them: `say('hit', { kind: 'toothbrush' })`, `{ type: 'ghost' }`.

## Stop and go on

A phone locks, a tab is thrown away, a laptop is shut: the base keeps the running play and the next visit can take it up again, two people's play for two, computer players with what they remember. It is written down when the page is hidden or left, on pause, on leaving for the title, and every ten seconds unless that costs a frame; it goes when the play ends or a new one starts.

- **You must:** offer it on your own title, first and with the focus on it: `app.kept` is null or `{ seconds, when, people, options, ...keptAs(world) }`, and `app.goOn()` takes it up, paused, so that they see where they were before anything moves (`goOn({ paused: false })` where nothing can go wrong meanwhile). The blank game shows how. Name a view for it, `kept: { screen: 'title', kept: { seconds: 60, bot: 'able' } }`. Or say `keeps: false`.
- **You must:** keep the world plain data, and one thing in one place: a foe that is also `w.target` comes back as two. Use its id. A key set to `undefined` is fine. The check plays on beside a saved play and fails when they part.
- **You must:** let `show.begin(world)` start in the middle: whatever the show counts or lays down from events (a score that rolls, ground that was burnt) it has to find in the world. `node tools/shot.mjs <id> <view> --again` puts both pictures side by side.
- **You needn't** think of old saves. The build stamps rules.js and all it imports, and a play from other rules is dropped, as is one that is broken, too big (a million letters), or throws in the half second it is tried in secret. A new picture or sound drops nothing.
- Something of your own that outlives a play, like a finished village, goes in `app.store`, with `app.keeper.stamp` beside it if it is a world.

## The same game again

A play is its seed, its options and its presses, and nothing else. So the base can give the same one to somebody else, to everybody today, or to you with your best run beside you. All of it is there for any game; you say it and draw it.

- **Bests.** `bests` in game.js names what counts, read from the result by its name or by a function; false, null or nothing doesn't count. Before the end screen opens the base has kept what is better, for each level by itself (the options that aren't the usual ones, or only those in `by`): `app.beat.time` is `{ was, now }` when it was just beaten, `app.best()` is `{ time, flies, wins, plays }`, `app.best({ level: 3 })` that of another level for a list of them. Without `bests` it keeps `score`. Robots, views, the demo and dev mode's other numbers beat nobody. An older save goes in with `app.ledger.take({ level: 3 }, { time: 73 })`. Unlocked places and settings are still yours to keep.
- **A link.** `app.link()` is the address of this very challenge, some 40 letters: `...#/483920/level=3`. `app.share({ text: 'Beat this:' })` hands it to the share sheet on glass and to the clipboard elsewhere, and answers `'sent'`, `'copied'`, `'left'` or `'no'`; on `'no'` (a press on a pad may not touch the clipboard) show `app.link()`. It is null for a file on somebody's disk; a page inside another page needs `page: { address: 'https://...' }`. **You must** offer what a link asks for first on your title: `app.asked` is null or `{ seed, options, ghost: { seconds, value, result } | null, played }`, and `app.play(app.asked)` starts it. Only options named in `options` or `tries` travel.
- **Today's.** `app.play(app.daily())` is the same play for everybody whose date it is; `app.daily()` also says `played`, `best`, `row` (days running) and `days`. `daily: (rng, day) => options` in game.js picks its level.
- **A ghost.** `ghost: 'time'` keeps the presses of the best play by that count, and `app.ghost` is that play as a world of its own at the same step: `{ world, events, done, result, seconds, own }`, or null. Draw it faintly from `app.ghost.world`, with its place kept in `stepped` like any other, in your own look and so that nobody takes it for something real. It runs in `app.again(true)`, today's, a link, and in every play of a level where the rules roll no dice. A link carries it with `app.link({ ghost: true })` while the whole stays under 2000 letters; whoever opens it races the sender until they beat them (`own` is false).
  - What it costs: one more step of the rules a step, 0.005 to 0.3 ms in these games. What it weighs: one button some 150 bytes a minute, so ten minutes fit into a link; thumbs and keys that hold and let go 1 to 2 KB, a minute or so; a stick or mouse that never rests 10 to 17 KB, five to eight seconds. The check says it for yours.
  - It is dropped when the rules, the numbers or the actions have changed since. The presses are rounded a little, for the rules too (a stick has 250 places each way), only in a game that asks for ghosts. A world that `onSetting` changes in the middle of a play has no ghost.
- Look at it: `chase: { seed: 1, bot: 'able', seconds: 12, ghost: 'late' }` runs one robot beside the other; `sent: { screen: 'title', asked: { seed: 9, ghost: { seconds: 61 } }, best: { time: 70 }, days: { '2026-12-23': {} } }` and `beat` on an `over` view show the rest. A view's day is 24 December 2026. `games/hot-lap` does all of it.

## Slower hands

**`late`** is your own `able` with a new player's hands: it sees a quarter of a second late, changes its mind four times a second at most, presses a little early or late and now and then not at all. You write nothing for it; it needs an `able` that decides from the `world` it is given, and keeps what it remembers in `memory`. The check says how it does beside `able`, start by start, and which level is the wall. `practised` is the same player after an evening (`--bot practised`): a level that stops `late` and not `practised` can be learnt, but isn't a first level. Both play as boldly as `able` does, where a person would slow down, so in a race they look worse than people are. The numbers are `HANDS` in `base/match.js`.

## Built ahead

The first time three.js draws a thing it builds shaders and a pipeline for it, and a real card stands still for a tenth of a second or two. So call `stage.ready` last in `make`, with everything in the scene: what is hidden, out of sight or in a flock of none is built too, and its shadow. Lights are the exception: one that is switched on or off by `visible` makes everything it shines on new, so turn its `intensity` to 0 instead. Then the robots play the title, the start, the clips and each of `tries` for about a second behind the loading screen, unseen and unheard, so that what you only make when it's needed has been made once; make its material once and keep it. To your show that is a demo: count nothing as the player's while `app.demo` is set. `rehearse: false` in game.js leaves it out. The check says what was still built in play, and when; `mesh.name = 'coal'` lets it say which. In a real browser: `__game.late`.

## The picture keeps the player

Five of six strangers said that ours lost them, hid what came at them, or lay under words. So `hero()` says where the player's own thing is: in 3D the middle of it in the world, `{ x, y, z }`; in a flat game its place on the screen in CSS pixels, `{ x, y }`; null while it isn't in play, as when it's dead. A game seen through the player's own eyes can't lose them: the check knows it by a camera that goes where they go, and `hero: 'eyes'` says so for sure. `r`, half its height in the same measure, may be left out. `threats: () => [{ id, name, x, y, z }]` does the same for what can hurt, if you like. Then `check.mjs` has robots play in the player's own seat, with the player's own pointer, on a laptop, an upright phone and the TV, and says how long the player was out of the picture or at its edge, which words, trays, buttons or thumbs lay over them or over the middle of the play, and how many foes came from outside with less than a second in sight. A name or a number that goes along with the player is meant, and isn't counted; only what is written or filled on `pane` is seen at all. What it found can be opened: `shot.mjs <id> --moment late/1/18` is the late robot, seed 1, 18 seconds in. `edges` is no robot but a pointer that goes round the edges of the picture, since people push it there.

## The whole place in one picture

Strangers keep the games that show all of the place, with words, trays and thumbs beside it. Two things do that: `pane.free` is the part of the picture that nothing lies on, and `shelf/frame.js` fits the place into it, never stretched.

```js
// game.js: what is taken, in CSS pixels, asked every frame. A tray that comes and goes pushes the place softly
takes: (pane, app) => ({ score: { top: pane.size('big') * 1.5 }, map: pane.place === 'far' ? { corner: 'top right', w: 260, h: 160 } : null, tray: app.match?.world.tray ? { bottom: 90 } : null }),
// show.js
import { Frame, onPlane, onGlass } from '../../shelf/frame.js';
const frame = new Frame(); app.devices.seats[0].project = (u, v) => onPlane(camera, u, v, { y: 0 });      // the pointer's place on the floor: { x, z }
// begin(w) { frame.cut(); }      in draw, before stage.draw(scene, camera):
const view = frame.look(camera, app.pane, { place: [[-12, 0, -7], [12, w.high, 7]], down: 0.9, hero: { x: w.me.x, y: 1, z: w.me.z, r: 1 }, dt });
// screens.js: the tray goes where you said it would, and slides with k, 0 to 1
const T = pane.strip('tray'); if (T) drawTray(T.x, T.y + (1 - T.k) * T.h, T.w, T.h);
// a flat game: the same as a scale and a place
const v = frame.flat(app.pane, { place: { x: 0, y: 0, w: 24, h: 14 }, dt }); c.save(); v.put(c); /* draw in the world's own units */ c.restore();      // seat.project = (a, b) => v.from(a * app.w, b * app.h)
```

- **Thumbs, buttons, notches and a TV's edge are counted already,** for each `pane.place`. Of the free boxes you get the one the place comes out largest in: between the thumbs or above them. `{ left: -99 }` lets the place go past a margin, `thumbs: false` lets it lie under the thumbs.
- **`place`** is two corners of a box, or points: the rim of a round thing needs no room for its corners. When it grows the camera eases out. `hero`, one or several, never leaves the free part, however fast.
- **Too small on a phone?** `least: 18` keeps a unit at 18 pixels or more: then a part shows and goes along with the hero, never past the end of the place. `view.seen` is how much of it is in, `view.more.left` how many units go on that way. `turn: 'auto'` stands a long place upright where that makes it larger; it's for pointers, since with a stick the rules have to know `view.yaw`.
- The lens (`camera.fov`), the direction, shakes (add them after `look`) and what stands round the place are yours. On an upright phone there is a lot of round: look at it. A camera that has been framed keeps its off-centre view: `camera.clearViewOffset()` where the title uses it another way.
- `test/fixtures/framed` shows it all in grey: `node tools/shot.mjs test/fixtures/framed`.
- Leave it for games about travelling somewhere.

## Words to talk with

`shelf/talk.js` types a line out, wraps words with some of them marked, finds room for a bubble and lets the player pick an answer with whatever they hold. It draws nothing: paper, letters, voices and the story are yours. A name, or something to pass on, is written `{id|like this}`.

```js
// game.js: point: { kind: 'point', mouse: true, pad: { by: 'move' }, touch: { tap: true } }, act: { keys: ['Space'], pad: ['Pad0'], touch: { auto: 'a tap does it' } }, tap: { keys: ['Mouse0'], pad: { by: 'act' }, touch: { tap: true } }
// rules.js: the talk is plain data in the world, { line: { text, n: 0, t: 0 }, list: {}, answers: [...] or null }
import { typeOn, choose } from '../../shelf/talk.js';
const T = w.talk, press = me.pressed('act'), tap = me.pressed('tap');
if (T.answers) { const c = choose(T.list, T.answers.length, { dt, y: me.stick('move').y, answer: me.point('point')?.at?.answer ?? -1, press, tap }); if (c.pick >= 0) reply(w, T.answers[c.pick]); }
else { const l = typeOn(T.line, { dt, speed: n.letters, press: press || tap }); if (l.press) goOn(w); }      // the first press brings out the rest, the next goes on
// screens.js, in play()
import { lay, out, bubble } from '../../shelf/talk.js';
const laid = lay(pane, T.line.text, { max: 420, lines: 4 }), pad = laid.size, b = bubble({ w: laid.w + pad * 2, h: laid.h + pad * 1.4 }, app.show.headOf(T.who), { inside: pane.inner, was: S.side }); S.side = b.side;
paper(b.x, b.y, b.w, b.h, b.tail);                                                        // yours. The tail goes from b.tail.at on the edge b.tail.edge to b.tail.x, b.tail.y
for (const r of out(laid, T.line.n, { x: b.x + pad, y: b.y + pad * 0.6 + laid.size })) pane.text(r.words, r.x, r.y, { size: laid.size, color: r.mark ? RED : INK });
app.show.rows = (T.answers ?? []).map((a, i) => row(a, i, T.list.at === i));               // draws each answer and gives its box, { x, y, w, h }; 48 high or more for a thumb
// show.js, in make
import { overAnswers } from '../../shelf/talk.js';
app.devices.seats[0].project = overAnswers(app, () => show.rows, project);                 // your own project, or none. It adds `answer`: the box under the pointer, or within 30 px of a thumb
```

- **Leave `T.list` new for each question** (`{}`), and `n` and `t` at 0 for each line. `list.at` is the one in focus: draw it so that it shows without a pointer. Don't let the press that ended the line pick as well: take answers from a fifth of a second on.
- **A robot** answers with the stick and a press, or by name: `{ point: { at: { answer: 2 } }, tap: 1 }`. That goes on tapes and into saved plays like any press.
- Where the mouse is held for looking round there is no pointer: the keys, the stick and a press pick. `laid.over` and `b.fits` say when there wasn't room.
- `games/nobody-talks` uses it for a whole house of people, with a layout of its own in place of `bubble`.

## Things that pile up

`shelf/piles.js` moves loose things in two dimensions, from the side or from above. Its state is a part of your world, so a play with a heap in it is kept, replayed and tested like any other. Ten lines are a hand that builds a tower, with a mouse, a pad and a finger:

```js
import * as Piles from '../../shelf/piles.js';
// actions: point: { kind: 'point', mouse: true, pad: 'left', touch: { tap: true } }, grip: { keys: ['Mouse0'], pad: ['Pad0'], touch: { hold: true } }
export function begin() {
  const pile = Piles.newPile(); Piles.add(pile, { line: [[0, 9], [16, 9]] });                                   // the ground, from left to right; y goes down
  for (let i = 0; i < 8; i++) Piles.add(pile, { x: 2 + i * 1.6, y: 8, w: 1.4, h: 0.8, kind: 'crate' });
  return { pile, hold: 0 };                                                                                     // ids, never the things themselves
}
export function step(w, { seats: [me], dt, say }) {
  const p = me.point('point'), { x, y } = p.at ?? { x: p.x * 16, y: p.y * 9 }, held = Piles.joint(w.pile, w.hold), under = Piles.at(w.pile, x, y, { near: 0.4 });       // seat.project says where that is in the world
  if (me.pressed('grip') && under) w.hold = Piles.grab(w.pile, under, under.x, under.y, { turn: 'level' }).id;
  else if (held && me.down('grip')) { held.x = x; held.y = y; } else if (held) { Piles.cut(w.pile, held); w.hold = 0; }          // let go, and it flies on
  for (const e of Piles.step(w.pile, dt, { gravity: 20 })) say(e.name, e);                                       // hit { a, b, speed, force }, landed, toppled, broke, rest
}
```

- Draw each `b` of `pile.bodies` at `b.x`, `b.y`, turned by `b.a`; for smooth drawing `blend.keep(b.id, [b.x, b.y, b.a])`. A joint's two ends: `Piles.ends(pile, joint)`.
- Things: `r`, `w` and `h`, `pts`, `parts`, `line`; `density`, `friction`, `bounce`, `fixed`, `belt`. Joints: `pin` (hinge, limits, motor), `rope`, `spring`, `wheel`, `grab`, `chain`; each may break: `{ breaks: 100 }`. Pushing: `push`, `blast`, `wind`, `moveTo` for lifts. Asking: `at`, `ray`, `within`, `touching`, `load`, `resting`.
- From above: `Piles.step(pile, dt, { gravity: 0, grip: 10 })`, and `Piles.floor` for ice and belts.
- 200 things awake take 0.8 ms a step on a server, so some 3 to 5 ms on a phone (worked out, not measured); sleeping ones nothing. `test/fixtures/piles-scenes.js` has a ragdoll, a car, a crane, a catapult and a rope bridge to copy; `node test/piles-film.mjs crane --frames 8` films one. `test/fixtures/stack` is the hand above as a whole toy.

## Somebody in it

`shelf/body.js` moves people, beasts, birds and bugs of any proportions. It has no look: you hang your own shapes on the joints it gives you. Ten lines for a crowd of grey capsules to start from:

```js
import { Body, BIPED } from '../../shelf/body.js';
import { limbs, Pegs } from '../../shelf/hang.js';
// in make: a build, a character and a seed for each
const people = Array.from({ length: 30 }, (_, i) => new Body({ ...BIPED, tall: 1.2 + (i % 5) * 0.15, head: 0.2 }, { seed: i, bounce: (i % 3) / 2, swagger: (i % 4) / 3 }));
const bones = people.map((b) => limbs(b)), pegs = new Pegs(stage.THREE, new stage.THREE.MeshStandardNodeMaterial(), 30 * 18); scene.add(pegs.mesh);
// in draw: where each one is, which way it faces, what it wants
pegs.begin();
world.people.forEach((p, i) => { people[i].step(dt, { x: p.x, y: p.y, z: p.z, face: p.face, ground: p.ground, look: p.sees, far: p.far }, floor); for (const l of bones[i]) pegs.put(l.a, l.b, l.ra); });
pegs.end();
```

- **Your own shapes:** every part has a place and a turn, `mesh.position.copy(b.head); mesh.quaternion.copy(b.head.q)`: `hips`, `belly`, `chest`, `neck`, `head`, `legs[i]` with `thigh`, `shin`, `foot`, `arms[i]` with `upper`, `fore`, `hand`, `wings[i]` with `inner`, `outer`. The front of each is its -z. Heads, clothes, faces and hands are where a character comes from: make those with care. `b.eyes` has `x`, `y` and `open` for eyes of your own.
- **On a canvas:** `view({ yaw: Math.PI / 2 })` from `hang.js` sees the same body from the side, and `taper` draws a limb's outline.
- **Wishes**, any of them in the second argument: `look`, `reach: [left, right]`, `carry: { wide, heavy }`, `sit: height`, `wave: 'right'`, `crouch`, `bend: { f, r, turn }`, `fall: { x, z }` until you leave it out and it gets up. A blow is `b.hit(x, z, power)`. `b.landed` lists the legs that came down in this frame, each with `hard`, 0 to 1, for dust and a thud.
- **Give it drawn places** (blended ones, on a fast screen) and call `step` once for every picture. It measures its speed from them, so a body that is pushed against a wall stands still. After a jump to another place, `b.place(x, y, z, face)`.
- **Characters:** `bounce`, `weight`, `swagger`, `timid` and `tired`, 0 to 1, and another `seed` for each.
- **Look at it:** `node tools/body.mjs walk run turn` films the plain body. Try your build there before you dress it.

## Crowds

Many of one shape in one drawing, each with its own place, turn, size and tint: `shelf/flock.js`. The shape, the paint and how they move are yours.

```js
import { Flock, beat } from '../../shelf/flock.js';
const birds = new Flock(THREE, shape, material, 300); scene.add(birds.mesh);                                           // in make. { front: 'x' } for shapes that look along x
birds.begin(); for (const b of world.birds) birds.put(b.x, b.y, b.z, -b.face, 1, 1, 1, b.dive, b.bank, 1, 0.8, 0.8); birds.end();      // in draw: place, yaw, size, pitch, roll, tint
material.positionNode = positionLocal.add(vec3(0, beat(TSL, time, 9).mul(attribute('wing', 'float')), 0));         // each beats in its own time
```

- `tint: 4` gives your material four numbers to read as it likes, `attribute('tint', 'vec4')`: how hot, how wet, a flash.
- What stands still is put once; `move(i, ...)` and `end()` for the few that change.

## The tools

| | |
|---|---|
| `node tools/draw.mjs` | random starting points |
| `node tools/new.mjs <id> --title "..." --stage three` | the folder |
| `node tools/alike.mjs <id> --idea` | the sheet against the model's worn roads (`workflow/worn.txt`) and, with a facts block, every game before it |
| `node tools/font.mjs <id> <name> [weight]` | a free typeface from fontsource.org, into the game |
| `node tools/sit.mjs open <id> [--at phone-up]`, `do <name> "tap Enter, hold KeyD 1.5" [--film 6]`, `keep <name> <word> [--back 1]`, `end <name>` | your own hands: keys, mouse, fingers and pads, and a picture after each go. Run it without a word for all that hands can do. `keep` writes the running play, from its start, to `games/<id>/tapes/<word>.json`, a few hundred letters to some KB; `view tape:<word> 30` goes back into it |
| `node tools/play.mjs <id> --bot able,clumsy --seeds 20` | robots, many plays, numbers. `--set speed=5`, `--with size=8`, `--with tries` for every level, `--seats 4 --bot able+clumsy`, `--device touch`, `--limit 60` to stop after a minute and hear what was left out. `late` plays unasked. `--news`: when each new thing turned up. `--heap`: what piles up, tried alone and in piles |
| `node tools/feel.mjs <id> [action] [--no-pictures] [--set speed=5]` | what a press does, measured: how soon the world, the screen and a sound answer, how it grows, overshoots and stops, what gets no answer. Curves in `out/<id>/feel.png`. In 3D it watches the camera too, and if show.js returns `hero: () => ({ x, y, z })`, whether it loses the player, as the check does on every screen |
| `node tools/shot.mjs <id> [view] [--big] [--film 2] [--squint]` | pictures at TV, laptop, phone both ways, on one sheet in `out/<id>/`; `--at laptop` for one place. A screen's own name works without a view. `--squint`: also in soft greys, and how much of the picture is one colour and how loud its ground is. `--moment late/1/18`: a robot, a seed and a second, without a view. `tape:first` is a view too: where that play ends. `--again`: each moment beside the same one saved and taken up again |
| `node tools/check.mjs <id> [--quick] [--at tv]` | everything that can be found without taste, each thing said as soon as it is known, on the screen and in `out/<id>/check.txt`. The robots have 55 seconds, or as long as the pictures take, and every robot and every start gets some of it: `LEFT OUT` lists what wasn't seen through and how far it got; `--time 120` gives them longer and `--all` as long as they need. Plays that were seen through are remembered from one check to the next, as long as game.js and all that it imports are the same; `--fresh` plays them again. `by hand:` is what became of the kept plays. `eyes:` is what the player sees meanwhile, `the ground:` how large and loud the main colour is. In 3D also `built:`, what three.js still had to build in the first minute of play |
| `node tools/hear.mjs <id> [--mix [clip or view or seconds]]` | the real sound with no speakers: each sound's shape and spectrogram, or all of it as a player hears it, .wav files, and what ears would complain about |
| `node tools/body.mjs [scene ...]` | a body from `shelf/body.js` as plain grey shapes, moment by moment, in `out/body/sheet.png` |
| `node tools/alike.mjs` | pictures, screens, words and code against each other |
| `node tools/build.mjs <id> [--offline]` | one .html |
| `node tools/serve.mjs` | a real browser on this computer |

They need no browser and no graphics card. In a page, `window.__game` does the same by hand: `.view('busy')`, `.press('throw')`, `.robot('able')`, `.byHand()`, `.frame(60)`, `.world`, `.hash()`, `.errors`, `.late`.
