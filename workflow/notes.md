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
