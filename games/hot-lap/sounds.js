// Everything is a kettle, a pipe, a boot or a sheet of ice. The music is somebody hitting the heating with a spanner.
import { tone, noise, struck } from '../../shelf/synth.js';
const PIPE = [1, 2.76, 5.4], TIN = [1, 1.52, 2.31, 3.9], ICE = [1, 2.32, 4.25, 6.63], HAMMER = [1, 1.59, 2.14];

export function makeSounds(sound) {
  const def = (n, f, o) => sound.define(n, f, o);
  def('whistle', (ac, out, t) => { noise(ac, out, t, { kind: 'highpass', from: 1800, to: 5200, long: 0.14, gain: 0.32 }); struck(ac, out, t, { pitch: 620, rings: TIN, long: 0.09, gain: 0.12 }); });
  def('hush', (ac, out, t) => noise(ac, out, t, { from: 3200, to: 700, q: 0.7, long: 0.16, gain: 0.16 }));
  def('choke', (ac, out, t) => { tone(ac, out, t, { wave: 'triangle', pitch: 1500, to: 420, long: 0.24, gain: 0.16, wobble: 0.05, rate: 34 }); noise(ac, out, t, { from: 1400, to: 300, long: 0.22, gain: 0.14 }); });
  def('dry', (ac, out, t) => { for (let i = 0; i < 2; i++) struck(ac, out, t + i * 0.05, { pitch: 760, rings: TIN, long: 0.03, gain: 0.12 }); });
  def('crack', (ac, out, t, { a = 0 }) => { const p = 1100 + (Math.abs(a * 977) % 900); struck(ac, out, t, { pitch: p, rings: ICE, long: 0.09, gain: 0.07 }); noise(ac, out, t, { kind: 'highpass', from: 4200, long: 0.05, gain: 0.14 }); }, { gap: 0.035 });
  def('ring', (ac, out, t, { power = 0.5 }) => { struck(ac, out, t, { pitch: 392, rings: ICE, long: 0.32, gain: 0.16 + 0.12 * power }); noise(ac, out, t, { from: 2600, long: 0.07, gain: 0.24 }); });
  def('gutter', (ac, out, t, { power = 0.5 }) => { struck(ac, out, t, { pitch: 165, rings: TIN, long: 0.24, gain: 0.2 + 0.14 * power }); });
  def('stamp', (ac, out, t, { power = 0.5 }) => { tone(ac, out, t, { pitch: 130, to: 48, long: 0.12, gain: 0.3 + 0.3 * power }); noise(ac, out, t, { kind: 'lowpass', from: 900, long: 0.07, gain: 0.3 }); });
  def('boot', (ac, out, t, { on = 1 }) => { if (on === 1) noise(ac, out, t, { kind: 'lowpass', from: 700, long: 0.035, gain: 0.16 }); else struck(ac, out, t, { pitch: on === 2 ? 900 : 240, rings: on === 2 ? ICE : TIN, long: 0.04, gain: 0.05 }); });
  def('smash', (ac, out, t, { what }) => { noise(ac, out, t, { kind: 'highpass', from: 1500, to: 6000, long: 0.3, gain: 0.42 }); tone(ac, out, t, { pitch: 190, to: 50, long: 0.14, gain: 0.4 }); if (what !== 'heap') for (let i = 0; i < 6; i++) struck(ac, out, t + 0.01 + i * 0.034, { pitch: 1300 + ((i * 577) % 1500), rings: ICE, long: 0.16, gain: 0.07 }); });
  def('bump', (ac, out, t) => { struck(ac, out, t, { pitch: 210, rings: TIN, long: 0.3, gain: 0.4 }); for (let i = 0; i < 4; i++) struck(ac, out, t + 0.09 + i * 0.055, { pitch: 720, rings: TIN, long: 0.04, gain: 0.13 / (1 + i * 0.4) }); });
  def('valve', (ac, out, t, { nth = 1 }) => { const p = 82.4 * 2 ** ([0, 3, 7, 10, 12, 15, 19, 22, 24, 27][(nth - 1) % 10] / 12); struck(ac, out, t, { pitch: p * 2, rings: PIPE, long: 1, gain: 0.42 }); tone(ac, out, t, { pitch: 160, to: 38, long: 0.25, gain: 0.6 }); noise(ac, out, t, { from: 800, to: 5200, q: 0.5, up: 0.02, long: 0.65, gain: 0.42 }); tone(ac, out, t + 0.05, { wave: 'triangle', pitch: p * 8, to: p * 8.4, up: 0.05, long: 0.4, gain: 0.12, wobble: 0.012, rate: 21 }); });
  def('storey', (ac, out, t) => { noise(ac, out, t, { from: 260, to: 4200, q: 0.4, up: 0.35, long: 1.5, gain: 0.5 }); [1, 1.189, 1.498, 2].forEach((r, i) => tone(ac, out, t + 0.12 + i * 0.07, { wave: 'triangle', pitch: 659 * r, up: 0.08, long: 1.2, gain: 0.11, wobble: 0.01, rate: 17 + i })); for (let i = 0; i < 8; i++) struck(ac, out, t + i * 0.096, { pitch: 165 * (i % 3 ? 1 : 1.5), rings: PIPE, long: 0.2, gain: 0.22 }); });
  def('roar', (ac, out, t) => { noise(ac, out, t, { from: 200, to: 3000, q: 0.3, up: 0.3, long: 3, gain: 0.55 }); [1, 1.26, 1.5, 2, 2.52, 3].forEach((r, i) => tone(ac, out, t + i * 0.09, { wave: i % 2 ? 'triangle' : 'sawtooth', pitch: 330 * r, up: 0.15, long: 2.6, gain: i % 2 ? 0.12 : 0.045, wobble: 0.012, rate: 15 + i * 1.7 })); });
  def('frozen', (ac, out, t) => { tone(ac, out, t, { wave: 'triangle', pitch: 1200, to: 180, long: 1.1, gain: 0.2, wobble: 0.03, rate: 11 }); for (let i = 0; i < 12; i++) struck(ac, out, t + 0.25 + i * 0.08 + (i % 3) * 0.02, { pitch: 900 + ((i * 431) % 1400), rings: ICE, long: 0.12, gain: 0.06 }); });
  def('press', (ac, out, t) => noise(ac, out, t, { from: 900, to: 1700, q: 6, long: 0.09, gain: 0.4 }), { gap: 0.02 });       // a finger squeaking on wet glass
  def('nudge', (ac, out, t) => noise(ac, out, t, { from: 1500, to: 1100, q: 9, long: 0.05, gain: 0.22 }));
  // a whistle is two notes that don't quite agree, and breath
  sound.steady('song', (ac, out, t) => {
    const g = [1, 1.006, 2.01].map((r, i) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = i === 1 ? 'triangle' : 'sine'; o.frequency.value = 1000 * r; v.gain.value = [0.5, 0.4, 0.12][i]; o.connect(v); v.connect(out); o.start(t); return [o, r]; });
    return (v, now) => { for (const [o, r] of g) o.frequency.setTargetAtTime(v.pitch * r, now, 0.025); };
  }, { fade: 0.02 });
  sound.steady('steam', (ac, out, t) => { const n = noise(ac, out, t, { kind: 'highpass', from: 2600, long: 1, gain: 0.0001 }); n.stop(t + 0.01); const b = ac.createBufferSource(), f = ac.createBiquadFilter(); b.buffer = n.buffer; b.loop = true; f.type = 'highpass'; f.frequency.value = 2400; b.connect(f); f.connect(out); b.start(t); }, { fade: 0.03 });
  sound.steady('wind', (ac, out, t) => { const n = noise(ac, out, t, { long: 0.01, gain: 0.0001 }), b = ac.createBufferSource(), f = ac.createBiquadFilter(); b.buffer = n.buffer; b.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.value = 420; b.connect(f); f.connect(out); b.start(t); return (v, now) => f.frequency.setTargetAtTime(v.pitch, now, 0.4); }, { fade: 0.4 });
}

// ---- the pipe band ----
const BPM = 156, STEP = 60 / BPM / 4, E = 41.2;
const BASS = [0, -1, 0, 0, -1, 0, 3, -1, 0, -1, 0, 0, -1, 5, 3, -1], TURN = [0, 0, 3, -2];
const CLANK = 'x..x..x...x..x..', TAPS = '..x...x...x...xx', RIFF = [12, -1, -1, 15, -1, 12, -1, -1, 19, -1, 17, -1, 15, -1, 10, -1], STAB = 'x.....x.....x...';
export function band(sound) {
  let at = 0, n = 0, muffle = null, level = null;
  const start = (ac, buses) => { muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 500; level = ac.createGain(); level.gain.value = 0.8; muffle.connect(level); level.connect(buses.music); at = ac.currentTime + 0.1; };
  sound.ready(start);
  /** Called every frame: writes the next moment of music. layers 0 to 4; `open` is false when the window is fogged. */
  return (layers, open, cold) => {
    const ac = sound.ac; if (!ac || !muffle || ac.state !== 'running') return;
    const now = ac.currentTime; if (at < now - 0.2) at = now + 0.05;
    muffle.frequency.setTargetAtTime(open ? 14000 - cold * 11500 : 420, now, open ? 0.12 : 0.05); level.gain.setTargetAtTime(open ? 0.85 : 0.6, now, 0.1);
    for (; at < now + 0.18; at += STEP, n++) {
      const s = n % 16, bar = Math.floor(n / 16), root = E * 2 ** (TURN[Math.floor(bar / 2) % 4] / 12), out = muffle;
      if (s % 4 === 0) { tone(ac, out, at, { pitch: 170, to: 44, long: 0.16, gain: 0.62 }); struck(ac, out, at, { pitch: 118, rings: HAMMER, long: 0.07, gain: 0.2 }); }
      if (s % 8 === 4) { noise(ac, out, at, { from: 1900, q: 0.8, long: 0.1, gain: 0.2 }); struck(ac, out, at, { pitch: 233, rings: PIPE, long: 0.1, gain: 0.12 }); }
      const b = BASS[s]; if (b >= 0) tone(ac, out, at, { wave: 'sawtooth', pitch: root * 2 * 2 ** (b / 12), long: 0.085, gain: 0.17 });
      if (CLANK[s] === 'x') struck(ac, out, at, { pitch: s % 5 ? 349 : 466, rings: PIPE, long: 0.09, gain: 0.075 });
      if (layers >= 1 && TAPS[s] === 'x') noise(ac, out, at, { kind: 'highpass', from: 6500, long: 0.035, gain: 0.13 });
      if (layers >= 1 && RIFF[s] >= 0) struck(ac, out, at, { pitch: root * 8 * 2 ** ((RIFF[s] - 12) / 12), rings: PIPE, long: 0.2, gain: 0.1 });
      if (layers >= 2 && STAB[s] === 'x') [0, 7, 12, 15].forEach((k) => tone(ac, out, at, { wave: 'square', pitch: root * 4 * 2 ** (k / 12), long: 0.12, gain: 0.032 }));
      if (layers >= 3 && s % 2 === 0) { const k = [0, 3, 7, 12, 15, 12, 7, 3][(s / 2 + bar) % 8]; tone(ac, out, at, { wave: 'triangle', pitch: root * 16 * 2 ** (k / 12), long: 0.1, gain: 0.05, wobble: 0.012, rate: 19 }); }
    }
  };
}
