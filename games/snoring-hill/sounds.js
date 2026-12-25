// Everything is wood, breath and one small brass bell. The music is a slow music box in the same five notes as the building.
import { tone, noise, struck, air } from '../../shelf/synth.js';
import { Band } from '../../shelf/band.js';
const FIVE = [0, 2, 4, 7, 9], D = 146.83, note = (i, base = D) => base * 2 ** ((FIVE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);
const wood = (ac, out, t, hz, long = 0.34, gain = 0.3) => { struck(ac, out, t, { pitch: hz, rings: [1, 3.93, 9.2], long, gain, bright: 0.34 }); noise(ac, out, t, { from: 2600, long: 0.018, gain: gain * 0.5, q: 0.8 }); };
const box = (ac, out, t, hz, gain = 0.1, long = 1.5) => { tone(ac, out, t, { pitch: hz, up: 0.002, long, gain }); tone(ac, out, t, { pitch: hz * 2.005, up: 0.002, long: long * 0.5, gain: gain * 0.35 }); tone(ac, out, t, { pitch: hz * 5.4, up: 0.001, long: 0.12, gain: gain * 0.16 }); };
export function sounds(app) {
  const S = app.sound;
  S.define('floor', (ac, out, t, { size = 1, run = 0, kind = 'house', pitch = 1 }) => {
    const step = size - 1 + Math.min(run, 7);
    if (kind === 'tree') { noise(ac, out, t, { from: 900 + size * 300, to: 2400, q: 0.7, up: 0.02, long: 0.16, gain: 0.16 }); wood(ac, out, t, note(step + 2) * pitch, 0.22, 0.2); }
    else if (kind === 'spring') { for (let i = 0; i < 3; i++) tone(ac, out, t + i * 0.05, { pitch: note(step + 4 + i), to: note(step + 6 + i), long: 0.1, gain: 0.14 }); noise(ac, out, t, { from: 700, to: 1500, long: 0.2, gain: 0.08 }); }
    else if (kind === 'garden') { noise(ac, out, t, { from: 420, long: 0.09, gain: 0.26, q: 0.7 }); wood(ac, out, t + 0.03, note(step + 3), 0.2, 0.18); }
    else wood(ac, out, t, note(step + 5) * pitch, 0.4, 0.34);
  });
  S.define('roof', (ac, out, t, { size = 1, run = 0, kind = 'house', joined = 0 }) => {
    if (kind === 'tree' || kind === 'garden' || kind === 'spring') { box(ac, out, t + 0.02, note(size + 7 + Math.min(run, 5)), 0.13, 0.7); return; }
    const at = t + 0.17; noise(ac, out, t, { from: 900, to: 400, up: 0.01, long: 0.14, gain: 0.09 }); noise(ac, out, at, { kind: 'lowpass', from: 420, long: 0.09, gain: 0.5 }); wood(ac, out, at, 92 + size * 6, 0.16, 0.42); wood(ac, out, at + 0.055, 176, 0.08, 0.16);
    if (joined) for (let i = 0; i < 1 + joined; i++) box(ac, out, at + 0.07 + i * 0.07, note(size + 5 + run + i * 2, D), 0.12, 0.8);
  });
  S.define('movein', (ac, out, t, { guest = '' }) => { const k = guest.length % 4, at = t + 1.5; struck(ac, out, at, { pitch: note(10 + k), rings: [1, 2, 2.76, 4.1], long: 1.5, gain: 0.17, bright: 0.5 }); struck(ac, out, at + 0.16, { pitch: note(12 + k), rings: [1, 2, 2.76, 4.1], long: 1.8, gain: 0.17, bright: 0.5 }); wood(ac, out, at - 0.06, 210, 0.09, 0.14); });
  S.define('arrive', (ac, out, t, { at = 0 }) => { for (let i = 0; i < 3; i++) noise(ac, out, t + i * 0.19, { from: 1500 - i * 150, long: 0.07, gain: 0.11, q: 0.6 }); wood(ac, out, t + 0.7, note(4 + at), 0.14, 0.13); wood(ac, out, t + 0.84, note(6 + at), 0.14, 0.13); });
  S.define('found', (ac, out, t) => [5, 7, 9, 10, 12].forEach((n, i) => box(ac, out, t + 0.25 + i * 0.09, note(n + 3), 0.15, 1.2)));
  S.define('more', (ac, out, t) => box(ac, out, t + 0.25, note(12), 0.07, 0.5));
  S.define('no', (ac, out, t) => { wood(ac, out, t, 118, 0.1, 0.2); wood(ac, out, t + 0.09, 104, 0.12, 0.2); });
  S.define('tool', (ac, out, t) => { noise(ac, out, t, { from: 3200, to: 1800, long: 0.05, gain: 0.1, q: 0.8 }); wood(ac, out, t, 520, 0.06, 0.09); });
  S.define('newtool', (ac, out, t) => [0, 2, 4, 5, 7].forEach((n, i) => wood(ac, out, t + i * 0.1, note(n + 8), 0.5, 0.22)));
  S.define('takedown', (ac, out, t, { size = 1 }) => { for (let i = 0; i < Math.min(5, size + 1); i++) wood(ac, out, t + i * 0.05, note(7 - i), 0.12, 0.2); noise(ac, out, t + 0.05, { from: 700, to: 300, long: 0.2, gain: 0.16 }); });
  const growl = (ac, out, t, long, hz, gain) => { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), a = ac.createGain(), l = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, t); o.frequency.linearRampToValueAtTime(hz * 1.5, t + long * 0.45); o.frequency.linearRampToValueAtTime(hz * 0.8, t + long); f.type = 'lowpass'; f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(620, t + long * 0.45); f.frequency.linearRampToValueAtTime(160, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + long * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + long); a.gain.value = 0.7; l.frequency.value = 19; const d = ac.createGain(); d.gain.value = 0.3; l.connect(d); d.connect(a.gain); o.connect(f); f.connect(a); a.connect(g); g.connect(out); o.start(t); l.start(t); o.stop(t + long + 0.1); l.stop(t + long + 0.1); };
  S.define('stretch', (ac, out, t) => { growl(ac, out, t + 0.3, 3.4, 58, 0.5); noise(ac, out, t + 1.2, { kind: 'lowpass', from: 500, to: 180, up: 0.5, long: 2.6, gain: 0.3 }); });
  S.define('wake', (ac, out, t) => { for (let i = 0; i < 6; i++) struck(ac, out, t + 0.2 + i * 0.62, { pitch: i % 2 ? 392 : 440, rings: [1, 2, 2.4, 3, 4.5], long: 2.4, gain: 0.26, bright: 0.6 }); growl(ac, out, t + 3.4, 3.2, 52, 0.55); });
  S.define('step', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 160, to: 60, up: 0.02, long: 0.35, gain: 0.8 }); tone(ac, out, t, { pitch: 62, to: 38, long: 0.3, gain: 0.35 }); }, { gap: 0.2 });
  S.steady('breath', (ac, out, t) => air(ac, out, t, { from: 420, q: 0.7 }), { fade: 0.15 });
  S.steady('snore', (ac, out, t) => { const o = ac.createOscillator(), f = ac.createBiquadFilter(), a = ac.createGain(), l = ac.createOscillator(), d = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 49; f.type = 'lowpass'; f.frequency.value = 230; a.gain.value = 0.5; l.frequency.value = 21; d.gain.value = 0.5; l.connect(d); d.connect(a.gain); o.connect(f); f.connect(a); a.connect(out); o.start(t); l.start(t); return (v, now) => { if (v.hz) o.frequency.setTargetAtTime(v.hz, now, 0.2); }; }, { fade: 0.2 });
  // the music box: four chords, a tune that changes its mind, rests in between
  const CH = [[0, 5, 7, 9], [-2, 4, 7, 8], [-1, 3, 5, 8], [1, 4, 6, 8]], band = new Band({ bpm: 63, per: 2, play(step, t, ac, out) {
    const bar = Math.floor(step / 8), c = CH[bar % 4], s = step % 8, r = Math.abs(Math.sin(step * 12.9898 + Math.floor(bar / 8) * 7.7) * 43758.5) % 1, hour = band.hour ?? 0, full = Math.floor(bar / 4) % 3;
    if (s === 0) { tone(ac, out, t, { wave: 'triangle', pitch: note(c[0], D / 2), up: 0.08, long: 3.2, gain: 0.1 }); if (hour > 1) tone(ac, out, t, { pitch: note(c[0] + 2, D), up: 0.7, long: 3.0, gain: 0.03 }); }
    if (s === 4 && full) tone(ac, out, t, { wave: 'triangle', pitch: note(c[1], D / 2), up: 0.05, long: 1.6, gain: 0.06 });
    if (full === 0 ? s % 4 === 0 : r < [0.9, 0.35, 0.65, 0.3, 0.8, 0.35, 0.6, 0.35][s]) box(ac, out, t + r * 0.012, note(c[Math.floor(r * 37) % 4] + 5, D), 0.085 - (s % 2) * 0.02, 1.7);
    if (hour >= 3 && full === 2 && s === 6) box(ac, out, t, note(c[2] + 10, D), 0.035, 2.2);
    if (hour >= 5 && s % 2 === 0) wood(ac, out, t, note(c[(s / 2) % 4] + 5, D / 2), 0.18, 0.05);
  } });
  S.ready((ac, buses) => band.start(ac, buses.music));
  return { band };
}
