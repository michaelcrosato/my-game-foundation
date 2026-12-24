// Music in time: calls you a little before each step is due, so that a slow frame never makes a note late. It has no
// notes, no instruments and no tempo of its own. Two games had written this before it came here.
//   const band = new Band({ bpm: 132, per: 4, play(step, t, ac, out) { if (step % 8 === 0) drum(ac, out, t); } });
//   app.sound.ready((ac, buses) => band.start(ac, buses.music));      then, every frame:  band.tick();
// Change band.bpm at any time. band.beat is where the music is now, for things that should move with it.

export class Band {
  constructor({ bpm = 100, per = 4, ahead = 0.18, play }) { this.bpm = bpm; this.per = per; this.ahead = ahead; this.play = play; this.step = 0; this.next = 0; this.on = false; this.ac = null; }
  start(ac, out) { this.ac = ac; this.out = out; this.on = true; this.next = ac.currentTime + 0.06; }
  stop() { this.on = false; } go() { if (this.ac) { this.on = true; this.next = Math.max(this.next, this.ac.currentTime + 0.06); } }
  get long() { return 60 / this.bpm / this.per; }
  tick() {
    if (!this.on || this.ac.state !== 'running') return;
    const now = this.ac.currentTime;
    if (this.next < now - 0.25) { const missed = Math.ceil((now + 0.05 - this.next) / this.long); this.step += missed; this.next += missed * this.long; }   // the tab slept: skip, don't rattle through it
    while (this.next < now + this.ahead) { this.play(this.step, Math.max(this.next, now), this.ac, this.out); this.step++; this.next += this.long; }
  }
  /** The beat that is sounding now, with its fraction. */
  get beat() { return this.ac ? (this.step - (this.next - this.ac.currentTime) / this.long) / this.per : 0; }
}
