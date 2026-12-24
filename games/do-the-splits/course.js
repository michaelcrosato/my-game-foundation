// The park, clipped together from parts in a new order for every number. Plain data: where the course bends, how wide
// it is, and what stands in it. Everything is measured along the course (s, metres from the start) and across it
// (d, metres right of the middle), so the rules never need to know where it lies in the bay. show.js bends it.

const SMALL = 0.55, FAT = 1.02;
export const HALF = 9;

/** A part puts things down from its own start: post(s, d, r), log(s, d, long), wall(s, long, d, wide), ramp(s, long, d, wide, high). */
const PARTS = {
  // a string of posts that wanders: the plain beat, out, in, out, in
  string({ rng, post, hard }) { const g = 31 - hard * 5; let d = rng.range(-3, 3); const n = 6; for (let i = 0; i < n; i++) { post(14 + i * g, d); d = clip(d + rng.range(-3.4, 3.4), 5.5); } return { long: 14 + n * g, bend: rng.range(-0.5, 0.5) }; },
  // left, right, left, right
  zigzag({ rng, post, hard }) { const g = 33 - hard * 5, w = 3.4 + hard * 1.4, side = rng.chance(0.5) ? 1 : -1; for (let i = 0; i < 6; i++) post(14 + i * g, side * (i % 2 ? w : -w)); return { long: 14 + 6 * g, bend: 0 }; },
  // two lines to choose from: thin ones close together, or fat ones that pay more
  lines({ rng, post, wall }) { const s = rng.chance(0.5) ? 1 : -1; for (let i = 0; i < 6; i++) post(24 + i * 24, s * 4.7, SMALL); for (let i = 0; i < 4; i++) post(30 + i * 36, -s * 4.5, FAT); wall(20, 26, 0, 1.6); wall(92, 26, 0, 1.6); return { long: 182, bend: rng.range(-0.6, 0.6), half: 9.5 }; },
  // long ones you have to stay astride to the very end
  logs({ rng, log, post }) { let d = rng.range(-3.5, 3.5); for (let i = 0; i < 4; i++) { log(26 + i * 46, d, 13); if (i < 3) post(43 + i * 46, clip(-d * 0.4, 5)); d = clip(-Math.sign(d || 1) * rng.range(1.5, 5), 5); } return { long: 200, bend: rng.range(-0.3, 0.3) }; },
  // walls with a slot no wider than your feet when they are shut, and a post straight after
  slots({ rng, post, wall, hard }) { const g = 46 - hard * 6; let d = rng.range(-2, 2); for (let i = 0; i < 4; i++) { const s = 16 + i * g, slot = 2.3; wall(s, 5, (-HALF - 1 + d - slot) / 2, HALF + 1 + d - slot); wall(s, 5, (HALF + 1 + d + slot) / 2, HALF + 1 - d - slot); post(s + 17, d); d = clip(d + rng.range(-4, 4), 5); } return { long: 16 + 4 * g, bend: 0 }; },
  // a long soft island: the short way is thin posts, the outside is one fat one after the other
  island({ rng, post, wall }) { const s = rng.chance(0.5) ? 1 : -1; wall(30, 110, s * 1.2, 5); for (let i = 0; i < 5; i++) post(36 + i * 24, s * 6.9, SMALL); for (let i = 0; i < 4; i++) post(40 + i * 31, -s * 5.2, FAT); return { long: 176, bend: s * rng.range(0.6, 1), half: 10.5 }; },
  // up, off, and down among more posts
  hop({ rng, post, ramp }) { const d = rng.range(-2.5, 2.5); post(16, d); ramp(38, 13, d, 7, 2.6); post(86, d, FAT); post(114, clip(d + rng.range(-3, 3), 5)); ramp(134, 13, clip(-d, 3), 7, 2.6); post(182, clip(-d, 3), FAT); return { long: 204, bend: rng.range(-0.25, 0.25) }; },
  // posts on slack ropes, swinging across
  slack({ rng, post, hard }) { for (let i = 0; i < 6; i++) post(18 + i * 31, 0, i % 3 === 2 ? FAT : SMALL, { sway: 2.6 + hard * 2.2, pace: 0.9 + hard * 0.5, late: i * 0.8 + rng() }); return { long: 200, bend: rng.range(-0.4, 0.4) }; },
  // a hard bend with a string on the inside of it
  elbow({ rng, post }) { const s = rng.chance(0.5) ? 1 : -1; for (let i = 0; i < 6; i++) post(22 + i * 27, s * (2 + Math.sin((i / 5) * Math.PI) * 3.6), i % 2 ? FAT : SMALL); return { long: 184, bend: s * 1.7 }; },
  // wide water full of posts: find your own way
  orchard({ rng, post, hard }) { for (let i = 0; i < 7; i++) { const k = 3 + (i % 2); for (let j = 0; j < k; j++) post(20 + i * 25, (j - (k - 1) / 2) * 6.2 + rng.range(-1, 1), rng.chance(0.35) ? FAT : SMALL); } return { long: 196, bend: rng.range(-0.3, 0.3), half: 13 }; },
};
export const PART_NAMES = Object.keys(PARTS);
const clip = (v, m) => Math.max(-m, Math.min(m, v));

export function build(rng, long = 3500) {
  const parts = [], things = [], walls = [], ramps = [];
  const lay = (name, at, hard, given) => {
    const put = {
      rng, hard,
      post: (s, d, r = SMALL, more = {}) => things.push({ s: at + s, d, at: d, r, long: 0, sway: 0, pace: 0, late: 0, flat: 0, by: -1, ...more }),
      log: (s, d, l) => things.push({ s: at + s, d, at: d, r: 0.62, long: l, sway: 0, pace: 0, late: 0, flat: 0, by: -1 }),
      wall: (s, l, d, w) => { if (w > 0.6) walls.push({ s: at + s, long: l, d, w }); },
      ramp: (s, l, d, w, h) => ramps.push({ s: at + s, long: l, d, w, h }),
    };
    const p = given ? given(put) : PARTS[name](put); parts.push({ name, s: at, long: p.long, bend: p.bend ?? 0, half: p.half ?? HALF }); return at + p.long;
  };
  // the first part is the same every day: a post dead ahead of everybody, then a string
  let s = lay('gate', 0, 0, ({ post }) => { for (let i = 0; i < 6; i++) post(58, (i - 2.5) * 3.1); for (let i = 0; i < 3; i++) for (const d of [-4.6, 0, 4.6]) post(96 + i * 32, d + (i % 2 ? 2.3 : 0) * (d > 3 ? -1 : 1)); return { long: 190, bend: 0, half: 10.5 }; });
  let deck = [], last = '', turn = 0;
  while (s < long - 210) {
    if (!deck.length) deck = rng.shuffle(PART_NAMES.slice());
    let i = deck.findIndex((n) => n !== last); if (i < 0) i = 0; const [name] = deck.splice(i, 1); last = name;
    s = lay(name, s, Math.min(1, s / long * 1.15));
    // the course must not cross itself: it keeps its nose within about 70 degrees of the beach
    const p = parts.at(-1); const by = p.bend * 0.62; if (Math.abs(turn + by) > 1.15) { p.bend *= -1; for (const t of things) if (t.s >= p.s) { t.d *= -1; t.at *= -1; } for (const w of walls) if (w.s >= p.s) w.d *= -1; for (const r of ramps) if (r.s >= p.s) r.d *= -1; } turn += p.bend * 0.62;
  }
  s = lay('sand', s, 1, ({ post }) => { for (let i = 0; i < 3; i++) for (const d of [-5, 0, 5]) post(24 + i * 34, d, i === 1 ? FAT : SMALL); return { long: 190, bend: 0, half: 11 }; });
  things.sort((a, b) => a.s - b.s);
  return { long: s, parts, things, walls, ramps };
}

/** How the course lies at s: how fast it turns (right is +) and half its width. Both ease from one part to the next. */
export function lie(course, s) {
  const P = course.parts; let i = 0; while (i < P.length - 1 && s >= P[i].s + P[i].long) i++;
  const p = P[i], x = Math.max(0, Math.min(1, (s - p.s) / p.long)), before = P[i - 1]?.half ?? p.half, k = Math.min(1, x * p.long / 22);
  return { bend: p.bend * 0.62 * (1 - Math.cos(x * 2 * Math.PI)) / p.long, half: before + (p.half - before) * k * k * (3 - 2 * k), part: i };
}
