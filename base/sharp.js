// How sharp the 3D is drawn: softer where the card can't keep up, and sharp again when it can. The words stay sharp.
// It only ever learns how long each frame took, and a slow frame isn't always the card's fault: a browser holds back a page that is hidden or
// lies behind another, a load or a new play takes its time, a battery saver shows 30 a second whatever is drawn. None of that may blur a game.

const STEPS = [1, 0.85, 0.72, 0.61, 0.52, 0.5];
const SLOW = 24, ROOM = 21, GAP = 250;                     // ms: a third of the frames over it is too slow; nearly all under it is room; over it is no frame but a pause
const TRY = 8000, SOON = 20000, LONG = 300000;             // ms: of room before it climbs; until a level may be tried again, the first time and after

export class Sharp {
  constructor() { this.step = 0; this.time = 0; this.gaps = 0; this.easy = 0; this.frames = []; this.idle = 0; this.fell = null; this.left = 0; this.barred = STEPS.map(() => 0); this.failed = STEPS.map(() => 0); }
  /** 1 is as sharp as the screen, 0.5 the softest. */
  get at() { return STEPS[this.step]; }
  /** What comes now is known to be slow and says nothing about the card. */
  rest(ms = 1000) { this.frames.length = 0; this.idle = Math.max(this.idle, ms); }
  /**
   * One frame took `ms`. seen: the page is visible and has the focus. play: not a menu, which may be lighter than the game.
   * True when `at` has changed.
   */
  frame(ms, { seen = true, play = true } = {}) {
    this.time += ms;
    if (!seen) { this.rest(); return false; }
    // one long gap is a hiccup, and a row of them an even second apart is a browser holding back. Any other row is a very slow machine
    if (ms > GAP) { const beat = Math.abs(ms / 1000 - Math.round(ms / 1000)) < 0.06; if (beat || ++this.gaps < 8) { this.rest(500); return false; } } else this.gaps = 0;
    if (this.idle > 0) { this.idle -= ms; return false; }
    const F = this.frames; F.push(ms); const long = F.reduce((s, x) => s + x, 0);
    if (F.length < 120 && !(F.length >= 40 && long > 4000)) return false;
    const by = F.slice().sort((a, b) => a - b), at = (k) => by[Math.floor(by.length * k)], mid = at(0.5); F.length = 0;
    if (at(0.67) > SLOW) {
      this.easy = 0; if (this.time < this.left) return false;
      this.fell ??= { step: this.step, mid };
      // three steps softer and hardly quicker: it isn't the drawing that is slow. Sharp again, and left so
      if (this.step - this.fell.step >= 3 && mid > this.fell.mid * 0.9) { this.left = this.time + 2 * LONG; return this.go(this.fell.step); }
      if (this.step === STEPS.length - 1) return false;
      this.barred[this.step] = this.time + (this.failed[this.step] ? LONG * 2 ** (this.failed[this.step] - 1) : SOON); this.failed[this.step]++;
      return this.go(this.step + 1);
    }
    if (at(0.9) > ROOM || !play) return false;
    this.fell = null; this.easy += long;
    // nobody can see how much room there is, only that it was enough: so it tries, and remembers what was too much
    if (!this.step || this.easy < TRY || this.time < this.barred[this.step - 1]) return false;
    return this.go(this.step - 1);
  }
  go(step) { if (step <= (this.fell?.step ?? -1)) this.fell = null; this.step = step; this.easy = 0; this.rest(300); return true; }
}
