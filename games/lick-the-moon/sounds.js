// Wet and round things, and a small tune on wooden bars. Every sound is made here.
import { tone, noise, struck, air } from '../../shelf/synth.js';
export function sounds(s) {
  const croak = (ac, out, t, a, b, long, gain) => { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), l = ac.createOscillator(), m = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + long); f.type = 'bandpass'; f.frequency.setValueAtTime(a * 3, t); f.frequency.exponentialRampToValueAtTime(b * 4, t + long); f.Q.value = 3; l.frequency.value = 38; m.gain.value = gain * 0.5; l.connect(m); m.connect(g.gain); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(f); f.connect(g); g.connect(out); o.start(t); l.start(t); o.stop(t + long + 0.05); l.stop(t + long + 0.05); };
  s.steady('rush', (ac, out, t) => air(ac, out, t, { from: 600, q: 0.7 }));
  s.define('jump', (ac, out, t) => { const k = 0.94 + Math.random() * 0.12; tone(ac, out, t, { wave: 'sine', pitch: 210 * k, to: 520 * k, long: 0.13, gain: 0.2 }); croak(ac, out, t, 150 * k, 230 * k, 0.1, 0.12); });
  s.define('kick', (ac, out, t) => { tone(ac, out, t, { pitch: 260, to: 640, long: 0.12, gain: 0.2 }); noise(ac, out, t, { from: 900, long: 0.05, gain: 0.2 }); });
  s.define('lick', (ac, out, t, { chain = 1 }) => { const p = [0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(8, chain - 1)], k = 2 ** (p / 12); noise(ac, out, t, { from: 600, to: 3800, q: 2, up: 0.03, long: 0.05, gain: 0.22 }); noise(ac, out, t + 0.05, { kind: 'lowpass', from: 1500, to: 300, long: 0.06, gain: 0.5 }); tone(ac, out, t + 0.05, { pitch: 330 * k, to: 300 * k, long: 0.16, gain: 0.16 }); });
  s.define('let', (ac, out, t, { v = 8 }) => { tone(ac, out, t, { pitch: 300 + v * 14, to: 700 + v * 30, up: 0.003, long: 0.06, gain: 0.17 }); noise(ac, out, t, { from: 700, to: 1800, q: 0.7, up: 0.03, long: 0.22, gain: 0.05 + v * 0.006 }); });
  s.define('land', (ac, out, t, { v = 8 }) => { tone(ac, out, t, { pitch: 150, to: 70, long: 0.08, gain: Math.min(0.3, 0.05 + v * 0.014) }); noise(ac, out, t, { kind: 'lowpass', from: 700, long: 0.05, gain: 0.16 }); });
  s.define('bounce', (ac, out, t) => { tone(ac, out, t, { pitch: 140, to: 620, long: 0.28, gain: 0.26, wobble: 0.08, rate: 22 }); tone(ac, out, t, { wave: 'triangle', pitch: 280, to: 1240, long: 0.22, gain: 0.08 }); });
  s.define('bump', (ac, out, t) => { tone(ac, out, t, { pitch: 120, to: 60, long: 0.1, gain: 0.25 }); });
  s.define('fling', (ac, out, t) => { noise(ac, out, t, { from: 400, to: 4200, q: 1.4, up: 0.04, long: 0.3, gain: 0.3 }); tone(ac, out, t, { wave: 'triangle', pitch: 240, to: 960, long: 0.2, gain: 0.18 }); });
  s.define('eat', (ac, out, t, { count = 1 }) => { const k = 2 ** ([0, 2, 4, 7, 12][count - 1] / 12); noise(ac, out, t, { from: 2400, to: 900, long: 0.04, gain: 0.25 }); tone(ac, out, t + 0.03, { pitch: 420 * k, to: 180 * k, long: 0.09, gain: 0.25 }); struck(ac, out, t + 0.08, { pitch: 1046 * k, rings: [1, 2.76], long: 0.35, gain: 0.12 }); });
  s.define('flower', (ac, out, t) => { [0, 4, 7, 12].forEach((n, i) => struck(ac, out, t + i * 0.055, { pitch: 523 * 2 ** (n / 12), rings: [1, 3.9], long: 0.5, gain: 0.12 })); });
  s.define('dead', (ac, out, t, { why }) => { croak(ac, out, t, 320, 90, 0.34, 0.3); if (why === 'water') { noise(ac, out, t, { kind: 'lowpass', from: 2600, to: 260, long: 0.45, gain: 0.5 }); for (let i = 0; i < 4; i++) tone(ac, out, t + 0.14 + i * 0.07, { pitch: 300 + i * 130, to: 520 + i * 170, long: 0.05, gain: 0.1 }); } else noise(ac, out, t, { from: 1800, to: 300, long: 0.2, gain: 0.4 }); });
  s.define('spit', (ac, out, t) => { noise(ac, out, t + 0.2, { from: 500, to: 2600, q: 1.6, up: 0.02, long: 0.16, gain: 0.4 }); tone(ac, out, t + 0.2, { pitch: 120, to: 420, long: 0.16, gain: 0.26, wobble: 0.2, rate: 40 }); tone(ac, out, t + 0.3, { wave: 'triangle', pitch: 900, to: 1500, long: 0.42, gain: 0.05, wobble: 0.08, rate: 9 }); });
  s.define('cards', (ac, out, t, { pitch = 1 }) => { for (let i = 0; i < 3; i++) { noise(ac, out, t + i * 0.13, { from: 1200, long: 0.03, gain: 0.3 }); croak(ac, out, t + i * 0.13, [150, 118, 176][i] * pitch, [170, 104, 190][i] * pitch, 0.14, 0.26); } tone(ac, out, t + 0.3, { pitch: 90, to: 60, long: 0.3, gain: 0.06 }); });
  s.define('cheer', (ac, out, t) => { for (let i = 0; i < 9; i++) croak(ac, out, t + i * 0.055 + Math.random() * 0.03, 130 + (i * 53 % 130), 190 + (i * 71 % 150), 0.16, 0.1); [0, 4, 7, 12].forEach((n, i) => struck(ac, out, t + 0.1 + i * 0.06, { pitch: 784 * 2 ** (n / 12), rings: [1, 2.76], long: 0.5, gain: 0.1 })); });
  // each thing has its own sound under the slap
  s.define('t-bud', (ac, out, t) => { for (let i = 0; i < 4; i++) noise(ac, out, t + 0.05 + i * 0.028, { from: 2600 + i * 500, q: 2, long: 0.05, gain: 0.24 }); struck(ac, out, t + 0.05, { pitch: 1568, rings: [1, 2], long: 0.12, gain: 0.05 }); });
  s.define('t-cattail', (ac, out, t) => { noise(ac, out, t + 0.05, { kind: 'lowpass', from: 2200, to: 500, up: 0.02, long: 0.24, gain: 0.2 }); });
  s.define('t-bell', (ac, out, t) => { struck(ac, out, t + 0.05, { pitch: 1174, rings: [1, 2.4, 3.9, 5.2], long: 1.1, gain: 0.14 }); });
  s.define('t-lantern', (ac, out, t) => { noise(ac, out, t + 0.06, { kind: 'highpass', from: 4200, up: 0.02, long: 0.34, gain: 0.09 }); });
  s.define('t-shoot', (ac, out, t) => { struck(ac, out, t + 0.05, { pitch: 392, rings: [1, 2.7], long: 0.16, gain: 0.2 }); });
  s.define('t-firefly', (ac, out, t) => { tone(ac, out, t + 0.05, { wave: 'square', pitch: 178, to: 260, long: 0.18, gain: 0.05, wobble: 0.3, rate: 60 }); });
  s.define('t-kite', (ac, out, t) => { tone(ac, out, t + 0.05, { wave: 'triangle', pitch: 196, to: 192, long: 0.36, gain: 0.14 }); noise(ac, out, t + 0.05, { from: 1400, long: 0.12, gain: 0.1 }); });
  s.define('t-balloon', (ac, out, t) => { tone(ac, out, t + 0.05, { wave: 'sawtooth', pitch: 620, to: 940, up: 0.03, long: 0.14, gain: 0.045, wobble: 0.1, rate: 34 }); });
  s.define('t-star', (ac, out, t) => { for (let i = 0; i < 6; i++) struck(ac, out, t + 0.05 + i * 0.045, { pitch: 1900 + (i * 700 % 1500), rings: [1], long: 0.08, gain: 0.07 }); });
  s.define('t-comet', (ac, out, t) => { struck(ac, out, t + 0.05, { pitch: 2093, rings: [1, 1.5, 2.8], long: 0.6, gain: 0.08 }); });
  s.define('back', (ac, out, t) => { tone(ac, out, t, { pitch: 260, to: 780, long: 0.12, gain: 0.18 }); });
  s.define('puff', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 1800, to: 300, up: 0.03, long: 0.3, gain: 0.25 }); });
  s.define('burst', (ac, out, t) => { [1568, 1318, 1046].forEach((p, i) => struck(ac, out, t + i * 0.04, { pitch: p, rings: [1, 2.3], long: 0.25, gain: 0.08 })); });
  s.define('goal', (ac, out, t) => { noise(ac, out, t, { from: 900, to: 3800, q: 2, up: 0.01, long: 0.07, gain: 0.3 }); noise(ac, out, t, { from: 500, to: 2600, q: 1.6, up: 0.14, long: 0.08, gain: 0.25 }); noise(ac, out, t + 0.42, { kind: 'bandpass', from: 380, to: 1500, q: 2.4, up: 0.24, long: 0.34, gain: 0.5 }); tone(ac, out, t + 0.42, { pitch: 180, to: 420, up: 0.2, long: 0.3, gain: 0.2, wobble: 0.1, rate: 14 }); [0, 4, 7, 12, 16].forEach((n, i) => struck(ac, out, t + 0.95 + i * 0.07, { pitch: 523 * 2 ** (n / 12), rings: [1, 2.76, 5.4], long: 0.8, gain: 0.14 })); });
  s.define('mark', (ac, out, t, { pitch = 1 }) => { struck(ac, out, t, { pitch: 784 * pitch, rings: [1, 2.76, 5.4], long: 0.6, gain: 0.18 }); });
  s.define('move', (ac, out, t) => { tone(ac, out, t, { pitch: 420, to: 520, long: 0.05, gain: 0.1 }); });
  s.define('pick', (ac, out, t) => { noise(ac, out, t, { from: 600, to: 3000, q: 2, up: 0.02, long: 0.05, gain: 0.16 }); tone(ac, out, t + 0.04, { pitch: 392, to: 784, long: 0.12, gain: 0.18 }); });
  s.define('thunder', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 3000, to: 90, long: 0.9, gain: 0.5 }); });
}
/** The tune: eight bars that go round, four chords, a melody from the level's own seed. Notes are set a little ahead of time. */
const PLACES = [[0, 116, 'bar'], [3, 104, 'bar'], [-2, 96, 'glass'], [-4, 120, 'bar'], [2, 126, 'wood'], [-5, 92, 'glass'], [-3, 132, 'wood'], [5, 108, 'bell'], [1, 100, 'bell'], [0, 88, 'bell'], [0, 90, 'glass']];
const CHORDS = [[0, 7, 9, 5], [9, 5, 0, 7], [0, 4, 5, 7], [9, 7, 5, 7], [0, 5, 9, 7], [9, 4, 5, 0], [9, 5, 7, 4], [0, 7, 5, 7], [5, 0, 9, 7], [0, 9, 5, 7], [0, 9, 5, 7]];
const MINOR = new Set([9, 4, 2]);
export class Tune {
  constructor(app) { this.app = app; this.k = 10; this.at = 0; this.i = 0; }
  level(k) { if (k !== this.k) { this.k = k; this.i = 0; } }
  play(screen) {
    const { ac, buses } = this.app.sound; if (screen === 'title' || screen === 'levels') this.level(10); if (!ac || ac.state !== 'running') return;
    const [root, bpm, kind] = PLACES[this.k], step = 60 / bpm / 2, now = ac.currentTime; if (this.at < now) this.at = now + 0.05;
    const quiet = screen === 'pause' || screen === 'settings' ? 0.45 : 1;
    while (this.at < now + 0.2) { this.note(ac, buses.music, this.at, this.i++, root, kind, quiet); this.at += step * (this.i % 2 ? 1.12 : 0.88); }
  }
  note(ac, out, t, i, root, kind, q) {
    const bar = Math.floor(i / 8) % 8, s = i % 8, ch = CHORDS[this.k][bar % 4], third = MINOR.has(ch) ? 3 : 4, f = (n) => 261.63 * 2 ** ((n + root) / 12), rnd = (n) => { const v = Math.sin((n + 1) * 91.7 + this.k * 37.3) * 43758.5; return v - Math.floor(v); };
    if (s === 0 || s === 5) tone(ac, out, t, { wave: 'triangle', pitch: f(ch - 24 + (s === 5 ? 7 : 0)), long: 0.42, gain: 0.2 * q });
    if (s === 2 || s === 6) for (const n of [0, third, 7]) tone(ac, out, t, { pitch: f(ch - 12 + n), up: 0.01, long: 0.24, gain: 0.035 * q });
    if (s % 2 === 1) noise(ac, out, t, { kind: 'highpass', from: 6500, long: 0.03, gain: 0.018 * q });
    // a chain in the air wakes the rest of the band, one player a lick
    const hot = this.hot ?? 0; if (hot > 1.5 && s % 4 === 0) tone(ac, out, t, { pitch: 130, to: 48, long: 0.12, gain: 0.26 * q }); if (hot > 2.5) noise(ac, out, t, { kind: 'highpass', from: 5000, long: s % 4 === 2 ? 0.09 : 0.03, gain: (s % 4 === 2 ? 0.07 : 0.03) * q }); if (hot > 3.5) struck(ac, out, t, { pitch: f(ch + [12, 12 + third, 19, 24][s % 4]), rings: [1, 3.93], long: 0.18, gain: 0.07 * q, bright: 0.4 });
    const phrase = bar % 4 === 3 ? 20 + bar : bar % 2, on = rnd(phrase * 8 + s) < [0.95, 0.35, 0.7, 0.45, 0.85, 0.4, 0.6, 0.3][s]; if (!on) return;
    const steps = [0, 2, 4, 7, 9, 12, 14, 16], n = s % 4 === 0 ? ch % 12 + [0, third, 7][Math.floor(rnd(phrase * 5 + s) * 3)] : steps[Math.floor(rnd(phrase * 13 + s * 3) * steps.length)], p = f(n + 12 - (n > 14 ? 12 : 0));
    struck(ac, out, t, { pitch: p, rings: { bar: [1, 3.93], wood: [1, 2.76, 6.1], glass: [1, 2.32, 4.25], bell: [1, 2, 3, 4.2] }[kind], long: { bar: 0.4, wood: 0.22, glass: 0.8, bell: 1.1 }[kind], gain: 0.13 * q, bright: 0.3 });
  }
}
