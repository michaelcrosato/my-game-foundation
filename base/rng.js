// Seeded random numbers. Same seed, same game. Rules never call Math.random().

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** @param {string|number|number[]} seed text, a number, or a state from rng.save() */
export function makeRng(seed = 1) {
  let a, b, c, d;
  const next = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  const load = (s) => { [a, b, c, d] = s; };
  if (Array.isArray(seed)) load(seed);
  else {
    const text = String(seed);
    load([hash(text), hash(text + '/b'), hash(text + '/c'), 1]);
    for (let i = 0; i < 12; i++) next();
  }
  const rng = () => next();
  rng.int = (n) => Math.floor(next() * n);                       // 0 .. n-1
  rng.range = (lo, hi) => lo + next() * (hi - lo);
  rng.chance = (p) => next() < p;
  rng.pick = (list) => list[Math.floor(next() * list.length)];
  rng.shuffle = (list) => {                                      // a shuffled copy
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  rng.weighted = (pairs) => {                                    // [[thing, weight], ...]
    let left = next() * pairs.reduce((s, p) => s + p[1], 0);
    for (const [thing, weight] of pairs) if ((left -= weight) <= 0) return thing;
    return pairs[pairs.length - 1][0];
  };
  rng.fork = (name) => makeRng(`${rng.save().join('.')}/${name}`); // a stream of its own; doesn't advance this one
  rng.save = () => [a, b, c, d];
  rng.load = load;
  return rng;
}
