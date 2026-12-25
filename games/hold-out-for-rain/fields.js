// The fields: what stands where. Each of the five is always the same; the Long Field is sown afresh as you go.
const dice = (seed) => { let s = seed * 7919 + 13; return () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }; };

/** Sows plants from left to right. `gap` is how far from the last one. */
class Sower {
  constructor(w, roll) { this.w = w; this.roll = roll; }
  get x() { return this.w.end; }
  one(k, gap, h) { const w = this.w; w.end += gap; w.plants.push({ id: w.next++, k, x: w.end, h, cut: false, limp: false, used: false }); return this; }
  some(k, count, gap, h, vary = 0.8) { for (let i = 0; i < count; i++) this.one(k, gap * (0.88 + this.roll() * 0.24), h + (this.roll() * 2 - 1) * vary); return this; }
  /** Ladybirds over the way you've just been given: `up` above the line between the last two plants. */
  bug(up = 1.6, at = 0.55, back = 1) { const P = this.w.plants, b = P.at(-back), a = P.at(-back - 1), gap = b.x - a.x, y = up - (gap > 14 ? 1 : gap > 7.5 ? 0.9 : 0.3);   // the wider the gap, the lower a fling goes over the middle of it
    this.w.bugs.push({ x: a.x + gap * at, y: a.h + (b.h - a.h) * at + y, got: false }); return this; }
  row(count, up = 2) { for (let i = 0; i < count; i++) this.bug(up - Math.abs(i - (count - 1) / 2) * 0.5, (i + 1) / (count + 1)); return this; }
}

export const FIELDS = [
  { name: 'Top Field', hour: 'noon', speed: 2.0, par: 28, plan(s) {
    s.one('wheat', 0, 5.6).one('wheat', 4.6, 5.8).one('wheat', 4.6, 5.6).bug().one('wheat', 4.8, 6.4).one('wheat', 4.4, 5.8).bug().one('wheat', 4.6, 6);
    s.one('wheat', 6.6, 6).bug(2).one('wheat', 4.6, 5.4).one('wheat', 6.4, 7).bug(1.8).one('wheat', 4.6, 6).one('wheat', 4.6, 5.6);
    s.one('wheat', 8.2, 5.6).bug(2.5, 0.5).one('wheat', 4.8, 6.4).one('wheat', 6.8, 5.6).bug(2).one('wheat', 4.6, 6.6);
    s.one('wheat', 8.4, 6).bug(2.6, 0.5).one('wheat', 5, 7.2).one('wheat', 5, 5.8).bug(2.2).one('wheat', 7, 6.4).one('wheat', 4.6, 5.8);
    s.one('wheat', 8.6, 6.2).bug(2.6, 0.5).one('wheat', 5.4, 7).one('wheat', 7.4, 5.6).bug(2.4).one('wheat', 5, 6.4);
  } },
  { name: 'Poppy Bank', hour: 'two', speed: 2.7, par: 33, plan(s) {
    s.one('wheat', 0, 5.6).one('poppy', 4.6, 4.8).one('wheat', 5, 5.6).bug().one('poppy', 5.2, 4.6).one('poppy', 5, 5);
    s.one('clock', 5, 5.6).one('wheat', 14, 4.6).row(2, 1.5).one('poppy', 5, 5.2).one('poppy', 7, 4.6).bug(2.2).one('poppy', 5, 5.2);
    s.one('clock', 5, 6).one('poppy', 16, 4.6).row(2, 1.5).one('wheat', 5, 6).one('poppy', 8, 5).bug(2.6, 0.5).one('poppy', 5, 4.6);
    s.one('poppy', 6.6, 5).bug(2).one('wheat', 5, 6.2).one('clock', 5.4, 6.4).one('wheat', 17, 5).row(2, 1.5).one('poppy', 5, 5);
    s.one('wheat', 8.4, 6).bug(2.8, 0.5).one('poppy', 5, 5);
  } },
  { name: 'Sunflowers', hour: 'four', speed: 3.3, par: 32, plan(s) {
    s.one('wheat', 0, 5.6).one('wheat', 4.6, 6).one('sun', 5.4, 8).one('wheat', 11, 6).bug(3.4, 0.45).one('wheat', 5, 6.4);
    s.one('sun', 5.6, 8.6).one('sun', 11.5, 10.4).bug(2.6, 0.5).one('sun', 12, 9).bug(2.4, 0.45).one('wheat', 8, 6).one('wheat', 6.6, 6).bug(2);
    s.one('sun', 5.6, 9).one('clock', 8.6, 7).bug(3.2, 0.4).one('sun', 16, 9).row(2, 0).one('wheat', 10, 6.4).bug(3.2, 0.4).one('wheat', 5, 6);
    s.one('sun', 5.6, 9.4).one('sun', 13, 11).one('sun', 13, 9).bug(3, 0.5).one('wheat', 11, 6.4).one('poppy', 5, 5).one('sun', 6, 9.6).one('sun', 13.5, 11).bug(3, 0.5).one('wheat', 12, 6);
  } },
  { name: 'Windy Barley', hour: 'six', speed: 3.7, par: 33, wind: 1, plan(s) {
    s.one('barley', 0, 5.8).one('barley', 5, 6).one('barley', 6.4, 5.6).bug(2).one('barley', 8.4, 6).bug(2.6, 0.5).one('barley', 5.2, 7).one('barley', 7.4, 5.8);
    s.one('clock', 5.2, 6.6).one('barley', 19, 5).row(3, 1.7).one('barley', 5.6, 6.6).one('barley', 8.8, 6).bug(2.6, 0.5).one('barley', 5.4, 7);
    s.one('poppy', 7, 5.4).one('barley', 5.4, 7).one('clock', 5.6, 6.8).one('sun', 18, 8).row(2, 0.2).one('barley', 11.5, 6).bug(3, 0.45);
    s.one('barley', 6.4, 7).one('barley', 9, 6).bug(2.6, 0.5).one('clock', 5.4, 6.8).one('barley', 20, 5.6).row(2, 1.4).one('barley', 9, 6);
  } },
  { name: 'Last Field', hour: 'storm', speed: 4.1, par: 38, wind: 0.7, rain: true, plan(s) {
    s.one('wheat', 0, 5.8).one('wheat', 5, 6).one('wheat', 7, 5.6).bug(2).one('sun', 5.8, 8.6).one('clock', 9.6, 6.6).one('wheat', 18, 5.4).row(2, 1.4);
    s.one('poppy', 5, 5.2).one('poppy', 7.6, 4.8).bug(2.2).one('sun', 5.6, 9).one('sun', 13, 11).bug(2.6, 0.5).one('wheat', 11, 6.4).one('wheat', 8.8, 6).bug(2.6, 0.5);
    s.one('wheat', 5, 6.8).one('clock', 5.4, 6.4).one('poppy', 18, 5).row(2, 1.4).one('sun', 5.6, 9.6).one('wheat', 12, 6.6).one('poppy', 8, 5).bug(2.6, 0.5);
    s.one('wheat', 5.4, 6.6).one('sun', 6, 10).one('sun', 14, 10).bug(3, 0.5).one('clock', 9.6, 6.6).one('wheat', 20, 5.6).row(2, 1.2).one('wheat', 9, 6);
  } },
  { name: 'The Long Field', hour: 'long', speed: 2.7, quicken: 0.0058, wind: 0.6, long: true },
];

export function sow(w, rng) {
  const F = FIELDS[w.field];
  if (F.long) { new Sower(w, rng).one('wheat', 0, 5.6).some('wheat', 4, 4.6, 5.8); while (w.end < 60) more(w, rng); return; }
  const s = new Sower(w, dice(w.field + 1)); F.plan(s); s.one('oak', 6.4, 8.4); w.len = w.end;
}
/** Another stretch of the Long Field, harder the further you are. */
export function more(w, rng) {
  const s = new Sower(w, rng), hard = Math.min(1, w.end / 500), wide = 4.5 + hard * 1.1;
  const pick = rng.weighted([['wheat', 3], ['lane', 2], ['poppies', w.end > 60 ? 2 : 0], ['float', w.end > 40 ? 2 : 0], ['suns', w.end > 90 ? 2 : 0]]);
  if (pick === 'wheat') { s.some('wheat', 2, wide, 6, 0.6 + hard).one('wheat', 6.2 + rng() * 1.4 + hard, 6).bug(2.1); }
  if (pick === 'lane') { s.one('wheat', 7.4 + hard * 1.4, 5.8).bug(2.5, 0.5).some('wheat', 1, wide, 6); }
  if (pick === 'poppies') { s.some('poppy', 2, wide, 5, 0.6).one('poppy', 6.4 + rng() + hard, 5).bug(2.1); if (rng.chance(0.5)) s.one('wheat', wide, 6); }
  if (pick === 'float') { s.one('clock', wide, 6.2).one(rng.chance(0.3) ? 'sun' : 'wheat', 14 + hard * 4, 5.6 + rng() * 2).row(2, 1.3); }
  if (pick === 'suns') { s.one('sun', 5.2, 8.6 + rng()); if (rng.chance(0.5)) s.one('sun', 11 + hard * 1.5, 9 + rng() * 2).bug(2.6, 0.5); s.one('wheat', 9 + hard, 6.2).bug(3, 0.45); }
}
