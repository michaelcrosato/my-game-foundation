// Keeping time with music: which beat it is, how far off a press was. The rules count beats in steps, so a robot and a
// replay hear the same beat; the show lines the sound up with that. Use it for rhythm. Not for background music.
export class Beat {
  constructor(bpm, { offset = 0 } = {}) { this.bpm = bpm; this.offset = offset; }
  /** Beats since the start, with a fraction. */
  at(t) { return ((t - this.offset) * this.bpm) / 60; }
  time(beat) { return this.offset + (beat * 60) / this.bpm; }
  /** How a press at time t fits the nearest `part` of a beat: off is in seconds, early below 0. */
  judge(t, part = 1, windows = { perfect: 0.045, good: 0.095, ok: 0.15 }) {
    const b = this.at(t), near = Math.round(b / part) * part, off = t - this.time(near), a = Math.abs(off);
    return { beat: near, off, how: Object.entries(windows).find(([, w]) => a <= w)?.[0] ?? null };
  }
}
