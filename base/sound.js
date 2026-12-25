// Sound that starts when it is allowed to, on three buses the player can turn down. It makes no sound of its own.
//
//   sound.define('hit', (ac, out, t, o) => { ...build nodes, connect them to out, start them at t... });
//   sound.play('hit', { pan: -0.3, gain: 0.8, pitch: 1.1 });
//   sound.steady('engine', (ac, out, t) => { ...nodes that run on...; return (v, t) => osc.frequency.setTargetAtTime(v.speed * 4, t, 0.05); });
//   sound.hold('engine', { gain: 0.4, speed: 30 });         // every frame, in draw(); gain 0 lets it fade. Leaving play fades them all
//
// A browser keeps sound off until a key, click or tap. A controller's button does not count. So a player on a pad may
// hear nothing: `sound.waiting` is true then, and the title screen should ask for one key or tap.

export class Sound {
  constructor(env, settings) {
    this.env = env; this.settings = settings; this.made = new Map(); this.ac = null; this.heard = []; this.missing = new Set(); this.running = new Map(); this.waitingFor = []; this.failed = null;
    this.deaf = false;                                      // set while a view is played to its moment: nobody hears that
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
        // knee 0, or it is no limiter: a compressor starts softly unless told not to, and what comes in at 2 goes out at about 1.7 and
        // crackles. It also lifts everything to make up for what it takes, so `back` takes that off again: a soft sound leaves as it came.
        this.limit.threshold.value = -6; this.limit.knee.value = 0; this.limit.ratio.value = 12; this.limit.attack.value = 0.002; this.limit.release.value = 0.2;
        const back = this.ac.createGain(); back.gain.value = 10 ** (-0.6 * 5.5 / 20);
        this.master.connect(this.limit); this.limit.connect(back); back.connect(this.ac.destination);
        this.buses = {};
        for (const bus of ['music', 'effects', 'voice']) { this.buses[bus] = this.ac.createGain(); this.buses[bus].connect(this.master); }
        this.level();
        this.onReady?.(this.ac, this.buses); for (const f of this.waitingFor.splice(0)) f(this.ac, this.buses);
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
    if (!this.ac || this.ac.state !== 'running' || this.deaf) return null;
    const now = this.ac.currentTime + wait;
    if (now - (this.last.get(name) ?? -1) < one.gap) return null;       // twenty hits in one frame are one sound
    this.last.set(name, now);
    const out = this.ac.createGain(); out.gain.value = gain;
    (pan ? this.aside(out, pan) : out).connect(this.buses[one.bus]);
    try { return one.make(this.ac, out, now, { pitch, ...rest }); } catch (e) { this.broke(name, e); return null; }
  }
  /**
   * Moves a sound to one side, as loud as in the middle. The browser's own panner takes 3 dB off a sound of one channel and nothing off
   * one of two, so a sound that left the middle by a hair dropped. Here each side has its own gain: 1 and 1 in the middle, 1.41 and 0 at the edge.
   */
  aside(out, pan) {
    const { ac } = this, sides = ac.createChannelSplitter(2), both = ac.createChannelMerger(2), turn = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4;
    out.channelCount = 2; out.channelCountMode = 'explicit'; out.connect(sides);      // one channel goes to both sides first
    [Math.cos(turn), Math.sin(turn)].forEach((v, i) => { const g = ac.createGain(); g.gain.value = v * Math.SQRT2; sides.connect(g, i); g.connect(both, 0, i); });
    return both;
  }
  /** A sound that breaks is noted once and left out. It never stops the game. */
  broke(name, e) { this.made.delete(name); this.missing.delete(name); this.failed?.(Object.assign(e, { message: `Sound "${name}": ${e.message}` })); }
  /** Calls f(ac, buses) as soon as the browser allows sound: for music, or anything of your own. */
  ready(f) { if (this.ac) f(this.ac, this.buses); else this.waitingFor.push(f); }
  /** A sound that lasts: an engine, wind, a held note. `make` builds it once and may return (values, t) => to steer it. */
  steady(name, make, { bus = 'effects', fade = 0.06 } = {}) { this.running.set(name, { make, bus, fade, live: null }); }
  hold(name, { gain = 1, ...values } = {}) {
    const s = this.running.get(name);
    if (!s) { this.missing.add(name); return; }
    if (!this.ac || this.ac.state !== 'running' || this.deaf || (!s.live && !gain)) return;
    const t = this.ac.currentTime;
    try {
      if (!s.live) { const out = this.ac.createGain(); out.gain.value = 0; out.connect(this.buses[s.bus]); s.live = { out, steer: s.make(this.ac, out, t) }; }
      s.live.out.gain.setTargetAtTime(gain, t, s.fade); s.live.steer?.(values, t);
    } catch (e) { this.running.set(name, { ...s, make: () => null, live: { out: { gain: { setTargetAtTime() {} } } } }); this.broke(name, e); }
  }
  /** Fades every steady sound. The app does it when play stops; hold() brings one back. */
  quiet() { if (this.ac) for (const s of this.running.values()) s.live?.out.gain.setTargetAtTime(0, this.ac.currentTime, s.fade); }
  sleep(yes) { this.asleep = yes; if (this.ac) (yes ? this.ac.suspend() : this.ac.resume())?.catch?.(() => {}); }
}
