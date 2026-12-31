// Rope, pegs, cloth and a mandolin. The tune fills up as the washing turns.
import { tone, noise, struck, air } from '../../shelf/synth.js';
import { LEVELS } from './levels.js';
const semi = [0, 2, 4, 5, 7, 9, 11], hz = (root, d) => root * 2 ** ((semi[((d - 1) % 7 + 7) % 7] + 12 * Math.floor((d - 1) / 7)) / 12);
/** A plucked pair of strings, a hair apart. */
const pluck = (ac, o, t, f, g = 0.2, long = 0.7) => { for (const k of [1, 1.004]) tone(ac, o, t, { wave: 'triangle', pitch: f * k, up: 0.002, long, gain: g * 0.55 }); tone(ac, o, t, { wave: 'sawtooth', pitch: f * 2, up: 0.001, long: long * 0.22, gain: g * 0.12 }); noise(ac, o, t, { from: f * 5, q: 2, long: 0.012, gain: g * 0.5 }); };
/** Somebody at a window: a breath with two vowels in it. */
const voice = (ac, o, t, notes, gain = 0.2, vowel = [700, 1150]) => { const s = ac.createOscillator(), g = ac.createGain(), end = notes.at(-1)[0] + 0.12; s.type = 'sawtooth'; notes.forEach(([at, f], i) => (i ? s.frequency.linearRampToValueAtTime(f, t + at) : s.frequency.setValueAtTime(f, t))); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.setValueAtTime(gain, t + end - 0.14); g.gain.linearRampToValueAtTime(0.0001, t + end); for (const [i, f] of vowel.entries()) { const b = ac.createBiquadFilter(), q = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 6; q.gain.value = i ? 0.8 : 1.6; s.connect(b); b.connect(q); q.connect(g); } g.connect(o); s.start(t); s.stop(t + end + 0.02); };

// sixteen bars and sixteen more, three beats each, as steps of the scale. 0 is a rest
const TUNE = [3, 4, 5, 8, 0, 5, 6, 0, 4, 5, 0, 0, 2, 3, 4, 7, 0, 5, 4, 0, 2, 3, 0, 0, 3, 4, 5, 10, 0, 8, 9, 8, 6, 8, 0, 0, 5, 6, 5, 4, 3, 2, 5, 0, 7, 8, 0, 0,
  6, 0, 3, 8, 7, 6, 4, 0, 6, 9, 0, 0, 7, 0, 5, 9, 8, 7, 8, 5, 3, 5, 0, 0, 6, 0, 3, 8, 7, 6, 6, 5, 4, 2, 0, 0, 5, 6, 7, 9, 0, 7, 8, 0, 5, 8, 0, 0];
const CHORDS = [1, 1, 4, 1, 5, 5, 5, 1, 1, 1, 4, 4, 1, 5, 5, 1, 6, 6, 2, 2, 5, 5, 1, 1, 6, 6, 2, 2, 5, 5, 1, 1];
const ROOT = { dawn: 220, morning: 246.9, day: 261.6, noon: 246.9, late: 233.1, gold: 220, sunset: 207.7, dusk: 196, night: 185, first: 220 }, PACE = { dusk: 0.42, night: 0.4, noon: 0.4, dawn: 0.37 };

export function sounds(app) {
  const S = app.sound, def = (n, f, o) => S.define(n, f, o), J = () => 1 + (Math.random() - 0.5) * 0.06; let root = 220, chord = 1;
  S.steady('wind', (ac, out, t) => { const u = air(ac, out, t, { from: 700, q: 0.9 }); return (v, n) => u({ from: v.from }, n); }, { fade: 0.2 });
  S.steady('hover', (ac, out, t) => { const u = air(ac, out, t, { from: 420, q: 1.6 }); return (v, n) => u({ from: v.from }, n); });
  S.steady('wire', (ac, out, t) => { const u = air(ac, out, t, { from: 1800, q: 5 }), g = ac.createGain(), s = ac.createOscillator(); s.type = 'triangle'; s.frequency.value = 300; g.gain.value = 0.25; s.connect(g); g.connect(out); s.start(t); return (v, n) => { u({ from: 1100 + v.v * 160 }, n); s.frequency.setTargetAtTime(220 + v.v * 42, n, 0.05); }; }, { fade: 0.04 });
  def('jump', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 260 * pitch * J(), to: 560 * pitch, long: 0.11, gain: 0.24 }); noise(ac, o, t, { from: 900, to: 2400, q: 1, long: 0.08, gain: 0.16 }); });
  def('twang', (ac, o, t, { pitch }) => { tone(ac, o, t, { wave: 'triangle', pitch: 130 * pitch, to: 175 * pitch, up: 0.002, long: 0.34, gain: 0.34, wobble: 0.05, rate: 17 }); tone(ac, o, t, { pitch: 330 * pitch, to: 780 * pitch, long: 0.16, gain: 0.2 }); noise(ac, o, t, { from: 1600, q: 2, long: 0.04, gain: 0.2 }); });
  def('land', (ac, o, t) => { tone(ac, o, t, { pitch: 150 * J(), to: 70, long: 0.08, gain: 0.34 }); noise(ac, o, t, { from: 520, q: 0.8, long: 0.06, gain: 0.3 }); });
  def('creak', (ac, o, t, { pitch }) => { tone(ac, o, t, { wave: 'triangle', pitch: 236 * pitch, to: 150 * pitch, up: 0.003, long: 0.26, gain: 0.42, wobble: 0.07, rate: 13 }); noise(ac, o, t, { from: 2200 * pitch, q: 7, up: 0.02, long: 0.08, gain: 0.14 }); });
  def('dye', (ac, o, t, { step, all }) => { const f = root * 2, d = [1, 3, 5, 8, 10, 12, 15][Math.min(6, step - 1)]; noise(ac, o, t, { from: 700, to: 2600, q: 0.7, up: 0.01, long: 0.18, gain: 0.32 }); pluck(ac, o, t + 0.01, hz(f, d), 0.42); pluck(ac, o, t + 0.09, hz(f, d + 2), 0.36); if (all) [1, 3, 5, 8, 10, 12].forEach((q, i) => pluck(ac, o, t + 0.25 + i * 0.075, hz(f, q), 0.42)); }, { gap: 0.05 });
  def('boing', (ac, o, t, { pitch }) => { tone(ac, o, t, { wave: 'triangle', pitch: 210 * pitch, to: 760 * pitch, up: 0.004, long: 0.34, gain: 0.34, wobble: 0.16, rate: 19 }); tone(ac, o, t, { pitch: 105 * pitch, to: 190 * pitch, long: 0.16, gain: 0.4 }); noise(ac, o, t, { from: 700, to: 1800, q: 0.7, long: 0.16, gain: 0.36 }); });
  def('puff', (ac, o, t) => { const v = 0.84 + Math.random() * 0.36, l = 0.7 + Math.random() * 0.4; noise(ac, o, t, { from: 420 * v, to: 1500 * v, q: 1.2, up: 0.02, long: 0.16, gain: 0.32 * l }); tone(ac, o, t, { pitch: 210 * v, to: 330 * v, up: 0.015, long: 0.12, gain: 0.14 * l }); }, { gap: 0.12 });
  def('zip', (ac, o, t) => { struck(ac, o, t, { pitch: 1250, rings: [1, 2.7, 4.2], long: 0.1, gain: 0.3 }); noise(ac, o, t, { from: 3000, long: 0.03, gain: 0.24 }); });
  def('peg', (ac, o, t) => { struck(ac, o, t, { pitch: 760 * J(), rings: [1, 2.3], long: 0.06, gain: 0.34 }); tone(ac, o, t + 0.05, { pitch: 420, to: 300, long: 0.08, gain: 0.16 }); });
  def('splash', (ac, o, t) => { noise(ac, o, t, { from: 900, to: 2600, q: 0.6, up: 0.01, long: 0.42, gain: 0.5 }); for (let i = 0; i < 5; i++) tone(ac, o, t + 0.05 + i * 0.05, { pitch: 380 + i * 110, to: 700 + i * 130, long: 0.05, gain: 0.13 }); }, { gap: 0.2 });
  def('whistle', (ac, o, t) => { tone(ac, o, t, { pitch: 900, to: 260, long: 0.34, gain: 0.18 }); noise(ac, o, t + 0.2, { from: 500, long: 0.12, gain: 0.3 }); });
  def('hiss', (ac, o, t) => { noise(ac, o, t, { from: 5200, to: 3400, q: 0.8, up: 0.02, long: 0.3, gain: 0.34 }); noise(ac, o, t + 0.03, { from: 1500, long: 0.05, gain: 0.4 }); voice(ac, o, t, [[0, 520], [0.1, 760], [0.26, 430]], 0.16, [900, 2300]); });
  def('bite', (ac, o, t) => { for (let i = 0; i < 3; i++) noise(ac, o, t + i * 0.05, { from: 2400 - i * 300, q: 3, long: 0.03, gain: 0.4 }); tone(ac, o, t, { pitch: 340, to: 130, long: 0.2, gain: 0.26 }); });
  def('prick', (ac, o, t) => { tone(ac, o, t, { pitch: 1400, to: 500, long: 0.1, gain: 0.2 }); tone(ac, o, t + 0.05, { wave: 'triangle', pitch: 480, to: 190, long: 0.2, gain: 0.26 }); });
  def('meow', (ac, o, t) => voice(ac, o, t, [[0, 520], [0.12, 820], [0.34, 560]], 0.26, [950, 2100]), { gap: 0.4 });
  def('coo', (ac, o, t) => { for (let i = 0; i < 3; i++) tone(ac, o, t + i * 0.09, { pitch: 480 + (i % 2) * 90, to: 430, up: 0.02, long: 0.07, gain: 0.18, wobble: 0.04, rate: 30 }); for (let i = 0; i < 4; i++) noise(ac, o, t + i * 0.05, { from: 1300, q: 1, long: 0.03, gain: 0.2 }); });
  def('poof', (ac, o, t) => { noise(ac, o, t, { from: 1700, to: 500, q: 0.7, up: 0.005, long: 0.24, gain: 0.44 }); tone(ac, o, t, { pitch: 620, to: 240, long: 0.12, gain: 0.2 }); });
  def('knock', (ac, o, t) => struck(ac, o, t, { pitch: 420, rings: [1, 1.9, 3.1], long: 0.08, gain: 0.34 }));
  def('crash', (ac, o, t) => { noise(ac, o, t, { from: 2600, q: 0.6, long: 0.16, gain: 0.5 }); for (let i = 0; i < 6; i++) struck(ac, o, t + i * 0.035 * J(), { pitch: 900 + Math.random() * 1700, rings: [1, 2.3], long: 0.07, gain: 0.16 }); });
  def('slip', (ac, o, t) => { noise(ac, o, t, { from: 500, to: 2400, q: 0.8, up: 0.12, long: 0.4, gain: 0.36 }); [5, 8, 10, 12].forEach((d, i) => pluck(ac, o, t + i * 0.06, hz(root * 2, d), 0.26)); });
  def('gust', (ac, o, t) => { noise(ac, o, t, { from: 500, to: 1300, q: 0.7, up: 0.04, long: 0.9, gain: 0.3 }); for (let i = 0; i < 4; i++) noise(ac, o, t + 0.05 + i * 0.09 * J(), { from: 900, q: 0.9, long: 0.04, gain: 0.26 }); });
  def('stuck', (ac, o, t) => { for (let i = 0; i < 4; i++) struck(ac, o, t + i * 0.055, { pitch: (640 + i * 40) * J(), rings: [1, 2.3], long: 0.05, gain: 0.3 }); });
  def('gasp', (ac, o, t, { pitch }) => voice(ac, o, t, [[0, 210 * pitch * J()], [0.07, 330 * pitch], [0.24, 250 * pitch]], 0.2, [520 * Math.sqrt(pitch), 1000 * Math.sqrt(pitch)]), { gap: 0.15 });
  def('hop', (ac, o, t) => { pluck(ac, o, t, hz(root * 2, [1, 3, 5, 8][Math.floor(Math.random() * 4)]), 0.3); tone(ac, o, t, { pitch: 300, to: 520, long: 0.08, gain: 0.14 }); });
  def('home', (ac, o, t) => { [1, 3, 5, 8, 10, 12, 15].forEach((d, i) => pluck(ac, o, t + i * 0.07, hz(root * 2, d), 0.42)); noise(ac, o, t + 0.35, { from: 400, to: 2400, q: 0.6, up: 0.3, long: 0.6, gain: 0.4 }); });
  def('pair', (ac, o, t) => { [[0, 1], [0, 3], [0, 5], [0.32, 4], [0.32, 6], [0.64, 5], [0.64, 7], [0.96, 8], [0.96, 10], [0.96, 12], [1.1, 15], [1.24, 17], [1.38, 22]].forEach(([w, d]) => pluck(ac, o, t + w, hz(root * 2, d), 0.42, 1)); });
  def('pick', (ac, o, t) => { struck(ac, o, t, { pitch: 720 * J(), rings: [1, 2.3], long: 0.05, gain: 0.3 }); pluck(ac, o, t, hz(440, 5), 0.2); });
  def('move', (ac, o, t) => struck(ac, o, t, { pitch: 620 * J(), rings: [1, 2.3], long: 0.035, gain: 0.16 }));

  let song = null; S.ready((ac, buses) => { const out = ac.createGain(), soft = ac.createBiquadFilter(); out.gain.value = 1.55; soft.type = 'lowpass'; soft.frequency.value = 5200; out.connect(soft); soft.connect(buses.music); song = { ac, out, at: ac.currentTime + 0.15, n: 0, full: 0 }; });
  return (dt, w) => {
    if (!song || song.ac.state !== 'running' || S.deaf) return; const { ac, out } = song, light = w && app.screen !== 'title' ? LEVELS[w.level].light : 'morning', beat = (PACE[light] ?? 0.35) * (w?.mode === 'fin' ? 0.86 : 1); if (song.at < ac.currentTime - 0.3) song.at = ac.currentTime + 0.05;
    const goal = !w || app.screen === 'title' ? 0.7 : app.screen === 'play' ? (w.mode === 'play' ? w.pink / w.whites.length : 1) : 0.3; song.full += (goal - song.full) * Math.min(1, dt * 1.5);
    while (song.at < ac.currentTime + 0.22) {
      const bar = Math.floor(song.n / 3) % 32, on = song.n % 3; if (on === 0) { root = ROOT[light]; chord = CHORDS[bar]; } const t = song.at, F = song.full, d = TUNE[song.n % TUNE.length], sw = () => t + Math.random() * 0.006;
      if (on === 0) { tone(ac, out, t, { wave: 'triangle', pitch: hz(root / 2, bar % 2 ? chord + 4 - (chord > 3 ? 7 : 0) : chord - (chord > 4 ? 7 : 0)), up: 0.006, long: beat * 1.5, gain: 0.2 }); noise(ac, out, t, { from: 180, q: 1, long: 0.05, gain: 0.08 }); }
      else for (const k of [0, 2, 4]) { tone(ac, out, sw(), { wave: 'triangle', pitch: hz(root, chord + k - (chord > 4 ? 7 : 0)), up: 0.004, long: beat * 0.42, gain: 0.05 + F * 0.02 }); }
      if (d) { const next = TUNE[(song.n + 1) % TUNE.length], long = next ? 0.5 : 0.95; pluck(ac, out, sw(), hz(root * 2, d), 0.17 + F * 0.05, long); if (F > 0.45) { pluck(ac, out, t + beat / 2, hz(root * 2, d), 0.07 + F * 0.04, 0.3); if (!next) pluck(ac, out, t + beat, hz(root * 2, d), 0.07, 0.3); } if (F > 0.8) tone(ac, out, sw(), { wave: 'triangle', pitch: hz(root * 2, d - 2), up: 0.03, long: long * 0.8, gain: 0.05 }); }
      if (F > 0.25) noise(ac, out, t, { from: 7600, q: 1.2, long: on ? 0.03 : 0.05, gain: (on ? 0.05 : 0.025) * F });
      song.n++; song.at += beat;
    }
  };
}
