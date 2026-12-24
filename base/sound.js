// Sound that starts when it is allowed to, on three buses the player can turn down. It makes no sound of its own.
//
//   sound.define('hit', (ac, out, t, o) => { ...build nodes, connect them to out, start them at t... });
//   sound.play('hit', { pan: -0.3, gain: 0.8, pitch: 1.1 });
//
// A browser keeps sound off until a key, click or tap. A controller's button does not count. So a player on a pad may
// hear nothing: `sound.waiting` is true then, and the title screen should ask for one key or tap.

export class Sound {
  constructor(env, settings) {
    this.env = env; this.settings = settings; this.made = new Map(); this.ac = null; this.heard = []; this.missing = new Set();
    this.Context = env.AudioContext ?? env.webkitAudioContext ?? null;
    this.last = new Map();
    const wake = () => this.wake();
    for (const type of ['keydown', 'mousedown', 'pointerup', 'touchend']) env.addEventListener(type, wake, { capture: true });
  }
  get waiting() { return !!this.Context && this.ac?.state !== 'running'; }
  wake() {
    if (!this.Context || this.asleep) return;
    try {
      if (!this.ac) {
        this.ac = new this.Context();
        this.master = this.ac.createGain();
        this.limit = this.ac.createDynamicsCompressor();
        this.limit.threshold.value = -6; this.limit.ratio.value = 12; this.limit.attack.value = 0.002; this.limit.release.value = 0.2;
        this.master.connect(this.limit); this.limit.connect(this.ac.destination);
        this.buses = {};
        for (const bus of ['music', 'effects', 'voice']) { this.buses[bus] = this.ac.createGain(); this.buses[bus].connect(this.master); }
        this.level();
        this.onReady?.(this.ac, this.buses);
      }
      if (this.ac.state !== 'running') this.ac.resume()?.catch?.(() => {});
    } catch { this.Context = null; }
  }
  level() {
    if (!this.ac) return;
    const s = this.settings, t = this.ac.currentTime, to = (p, v) => p.setTargetAtTime((v ?? 1) ** 2, t, 0.03);
    to(this.master.gain, s.volume); to(this.buses.music.gain, (s.music ?? 1) * (this.ducked ?? 1)); to(this.buses.effects.gain, s.effects); to(this.buses.voice.gain, s.effects);
  }
  /** Turns the music down under something that matters, then back. */
  duck(to = 0.4, seconds = 0.8) { this.ducked = to; this.level(); this.env.clearTimeout(this.unduck); this.unduck = this.env.setTimeout(() => { this.ducked = 1; this.level(); }, seconds * 1000); }
  define(name, make, { bus = 'effects', gap = 0.03 } = {}) { this.made.set(name, { make, bus, gap }); }
  /** Plays a defined sound. `wait` is seconds from now. A name nobody defined is noted for the checks, not an error. */
  play(name, { gain = 1, pan = 0, pitch = 1, wait = 0, ...rest } = {}) {
    this.heard.push(name); if (this.heard.length > 400) this.heard.splice(0, 200);
    const one = this.made.get(name);
    if (!one) { this.missing.add(name); return null; }
    if (!this.ac || this.ac.state !== 'running') return null;
    const now = this.ac.currentTime + wait;
    if (now - (this.last.get(name) ?? -1) < one.gap) return null;       // twenty hits in one frame are one sound
    this.last.set(name, now);
    const out = this.ac.createGain(); out.gain.value = gain;
    if (pan && this.ac.createStereoPanner) { const p = this.ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); out.connect(p); p.connect(this.buses[one.bus]); } else out.connect(this.buses[one.bus]);
    return one.make(this.ac, out, now, { pitch, ...rest });
  }
  sleep(yes) { this.asleep = yes; if (this.ac) (yes ? this.ac.suspend() : this.ac.resume())?.catch?.(() => {}); }
}
