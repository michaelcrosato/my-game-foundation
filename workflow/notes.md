# Notes from making games

One line each: the game, what the base made hard or what two games both had to write. Newest last. A line goes when it is fixed.

- Lamps of Lhota and First Hymn: an own light rig each, on purpose. Nothing to share.
- Hot Lap: `shelf/platform.js` is squares only. A second game with slopes would earn them a place.
- Slow Match, Do the Splits: how a sound should sound can't be judged here. Someone has to listen.
- Do the Splits: `shelf/vehicle.js` is for open ground. For a race along a road, start from `shelf/course.js`.
- Thirsty Work: a flock (many of one shape in one InstancedMesh, a tint each) and a pipe bent anew each frame (trunk, tail, water) were written here; a second 3D game with crowds would earn the flock a place on the shelf.
- Snoring Hill: a pointer on a pad has no picture of its own and can wander off the ground; the game pulls the ring to the nearest good spot and the pointer after it. A second pointer game would earn that a place. (Press-and-hold where the finger rests is `touch: { hold: 'still' }` now.)
- Going Up: letters pulled taller than wide are logged by `pane.text` with one scale for both ways, so the check says they overlap; the game logs its own boxes. (Mended: letters are logged as they lie, and `late` tries a missed press again.)
- Hold Out for Rain: `touch: { hold: true }` says a thumb is down but not how far it has dragged. (Mended: `touch: 'pull'`.)
- Down the Back of the Sofa: on glass, a drag that acts when the finger lifts (carry, let go) had to be written here: `touch` has a tap, a hold and a pull, but no release after leading the pointer. A town of many small things as one mesh each with an atlas and colours in the corners (`art/clay.js`), and a light map painted from a list of lamps, were written here; a second 3D game with many lamps would earn them a place.
- Any Objections?: the second game with crowds in 3D, so `flock.js` (one shape, many places, tints, and a flap baked into the vertices) has earned a look for the shelf. A play saved in the middle is called broken when the world only holds a key set to `undefined`.
- yours-coldly: a pointer over tiles with tall things on them has to find the free tile behind; and a robot's stick does nothing on glass, so `able` had to be told by the rules (`w.glass`) to point instead. A robot could be handed the device it plays on.
