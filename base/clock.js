// Fixed steps for the rules, free frames for the drawing.
// The rules always advance by exactly 1/hz seconds. A slow frame runs several steps, a fast one none.

export class Clock {
  /** @param {{hz?:number, most?:number, step:(dt:number)=>void}} o `most` = steps allowed in one frame before time is dropped */
  constructor({ hz = 60, most = 6, step }) {
    this.hz = hz; this.dt = 1 / hz; this.most = most; this.step = step;
    this.left = 0; this.steps = 0; this.scale = 1; this.dropped = 0;
  }
  /** @param {number} seconds real time since the last frame @returns {number} steps run */
  advance(seconds) {
    this.left += Math.min(Math.max(seconds, 0), 0.25) * this.scale;
    let ran = 0;
    // the small number keeps 1/60 + 1/60 ... from losing a step to rounding
    while (this.left >= this.dt - 1e-9) {
      if (ran === this.most) { this.dropped += this.left; this.left = 0; break; }
      this.left = Math.max(0, this.left - this.dt);
      this.steps++; ran++;
      this.step(this.dt);
    }
    return ran;
  }
  /** How far the drawing is between the last step and the next, 0 to 1. */
  get alpha() { return Math.min(1, this.left / this.dt); }
  /** Forget time that passed while nothing should have moved (a pause, a load). */
  rest() { this.left = 0; }
}

/** Smooth drawing between steps: keep(id, values) after each step, at(id, alpha) while drawing. */
export class Blend {
  constructor() { this.was = new Map(); this.now = new Map(); }
  keep(id, values, jump = false) {
    this.was.set(id, jump ? values : this.now.get(id) ?? values);
    this.now.set(id, values);
  }
  at(id, alpha) {
    const a = this.was.get(id), b = this.now.get(id);
    return b && b.map((v, i) => a[i] + (v - a[i]) * alpha);
  }
  forget(id) { this.was.delete(id); this.now.delete(id); }
  clear() { this.was.clear(); this.now.clear(); }
}
/** Shortest way between two angles, for turning things that Blend holds. */
export const turnTo = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
