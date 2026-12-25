// What it sounds like: rubber on wood and tin, a bell, a motor, and lift music that loses its manners on the way up.
import { tone, noise, struck, air } from '../../shelf/synth.js';
import { Band } from '../../shelf/band.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export function sounds(app) {
  const S = app.sound, def = (n, f, o) => S.define(n, f, o);
  def('pock', (ac, o, t, { pitch: p }) => { tone(ac, o, t, { wave: 'triangle', pitch: 430 * p, to: 150 * p, up: 0.002, long: 0.07, gain: 0.5 }); noise(ac, o, t, { from: 1500, to: 500, q: 0.8, long: 0.035, gain: 0.3 }); }, { gap: 0.05 });
  def('whump', (ac, o, t) => { tone(ac, o, t, { pitch: 190, to: 48, long: 0.24, gain: 0.8 }); noise(ac, o, t, { from: 500, to: 120, long: 0.13, gain: 0.4 }); });
  def('hit-wood', (ac, o, t, { pitch: p }) => { struck(ac, o, t, { pitch: 290 * p, rings: [1, 2.4, 4.1], long: 0.08, gain: 0.5, bright: 0.45 }); noise(ac, o, t, { from: 1800, long: 0.02, gain: 0.22 }); }, { gap: 0.035 });
  def('hit-tin', (ac, o, t, { pitch: p }) => { struck(ac, o, t, { pitch: 620 * p, rings: [1, 1.58, 2.61, 4.2], long: 0.17, gain: 0.28, bright: 0.65 }); }, { gap: 0.045 });
  def('hit-crock', (ac, o, t, { pitch: p }) => { struck(ac, o, t, { pitch: 1150 * p, rings: [1, 2.32, 4.25], long: 0.07, gain: 0.3 }); noise(ac, o, t, { from: 4200, long: 0.04, gain: 0.22 }); }, { gap: 0.035 });
  def('hit-drum', (ac, o, t, { pitch: p }) => { struck(ac, o, t, { pitch: 150 * p, rings: [1, 1.59, 2.14], long: 0.22, gain: 0.55, bright: 0.5 }); noise(ac, o, t, { from: 2600, q: 0.5, long: 0.07, gain: 0.18 }); }, { gap: 0.05 });
  def('hit-brass', (ac, o, t, { pitch: p }) => { struck(ac, o, t, { pitch: 233 * p, rings: [1, 2, 3.01, 4.7], long: 0.3, gain: 0.3, bright: 0.65 }); }, { gap: 0.05 });
  def('hit-soft', (ac, o, t, { pitch: p }) => { tone(ac, o, t, { pitch: 210 * p, to: 95, long: 0.08, gain: 0.5 }); noise(ac, o, t, { from: 700, q: 0.6, long: 0.06, gain: 0.3 }); }, { gap: 0.04 });
  def('hit-piano', (ac, o, t, { pitch: p }) => { for (const m of [40, 46, 53]) struck(ac, o, t, { pitch: hz(m) * p, rings: [1, 2, 3.02], long: 0.35, gain: 0.2 }); }, { gap: 0.06 });
  def('ko', (ac, o, t, { mat }) => { noise(ac, o, t, { from: 900, to: 2800, q: 0.7, long: 0.13, gain: 0.35 }); tone(ac, o, t, { wave: 'triangle', pitch: 170, to: 460, long: 0.15, gain: 0.35 }); if (mat === 'crock') for (let i = 0; i < 4; i++) tone(ac, o, t + i * 0.022, { pitch: 2300 + i * 540, long: 0.06, gain: 0.1 }); }, { gap: 0.05 });
  def('knock', (ac, o, t, { pitch: p }) => { struck(ac, o, t, { pitch: 380 * p, rings: [1, 1.9, 3.3], long: 0.1, gain: 0.5 }); noise(ac, o, t, { from: 2400, long: 0.03, gain: 0.3 }); }, { gap: 0.05 });
  def('off', (ac, o, t, { pitch: p, mat }) => { tone(ac, o, t, { pitch: 1300 * p, to: 230 * p, up: 0.03, long: 0.85, gain: 0.17, wobble: 0.012, rate: 7 }); const c = t + 0.92; noise(ac, o, c, { from: mat === 'crock' || mat === 'tin' ? 2600 : 700, to: 240, q: 0.5, long: 0.3, gain: 0.17 }); struck(ac, o, c, { pitch: mat === 'tin' ? 420 : mat === 'piano' ? 82 : 140, rings: [1, 1.7, 2.9], long: 0.24, gain: 0.13 }); }, { gap: 0.13 });
  def('bigoff', (ac, o, t, { mat }) => { tone(ac, o, t, { pitch: 720, to: 70, up: 0.05, long: 1.3, gain: 0.32, wobble: 0.02, rate: 5 }); noise(ac, o, t, { from: 300, to: 90, q: 0.5, long: 0.5, gain: 0.5 }); const c = t + 1.35; noise(ac, o, c, { from: 1500, to: 120, q: 0.4, long: 1.1, gain: 0.8 }); tone(ac, o, c, { pitch: 90, to: 32, long: 0.8, gain: 0.8 }); for (let i = 0; i < 7; i++) struck(ac, o, c + 0.05 + i * 0.07, { pitch: mat === 'piano' ? hz([36, 43, 49, 54, 61, 66, 75][i]) : 180 + ((i * 97) % 300), rings: [1, 2.1, 3.4], long: 0.4, gain: 0.16 }); });
  def('chain', (ac, o, t, { step }) => { const m = [0, 2, 4, 7, 9][step % 5] + 12 * Math.min(3, Math.floor(step / 5)); struck(ac, o, t, { pitch: hz(65 + m), rings: [1, 4], long: 0.32, gain: 0.34, bright: 0.3 }); }, { gap: 0.045 });
  def('land', (ac, o, t, { pitch: p }) => { tone(ac, o, t, { pitch: 150 * p, to: 65 * p, long: 0.07, gain: 0.6 }); noise(ac, o, t, { from: 420, long: 0.05, gain: 0.35 }); }, { gap: 0.07 });
  def('thud', (ac, o, t) => { tone(ac, o, t, { pitch: 105, to: 30, long: 0.45, gain: 0.95 }); noise(ac, o, t, { from: 320, to: 90, q: 0.5, long: 0.3, gain: 0.6 }); }, { gap: 0.1 });
  def('pop', (ac, o, t, { pitch: p }) => { tone(ac, o, t, { pitch: 640 * p, to: 200, long: 0.06, gain: 0.45 }); noise(ac, o, t, { from: 2200, long: 0.04, gain: 0.3 }); }, { gap: 0.06 });
  def('swat', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 900, to: 1500, long: 0.05, gain: 0.3 }); }, { gap: 0.05 });
  def('bowl', (ac, o, t) => { struck(ac, o, t, { pitch: 230, rings: [1, 2.2, 3.7, 5.1], long: 0.16, gain: 0.55, bright: 0.6 }); noise(ac, o, t, { from: 1400, to: 500, long: 0.12, gain: 0.4 }); }, { gap: 0.06 });
  def('boom', (ac, o, t) => { noise(ac, o, t, { from: 1000, to: 110, q: 0.4, long: 0.5, gain: 0.85 }); tone(ac, o, t, { pitch: 150, to: 36, long: 0.38, gain: 0.75 }); }, { gap: 0.08 });
  def('bang', (ac, o, t, { pitch: p }) => { noise(ac, o, t, { from: 2600 * p, to: 500, q: 0.5, long: 0.22, gain: 0.5 }); tone(ac, o, t, { pitch: 230 * p, to: 60, long: 0.16, gain: 0.5 }); for (let i = 0; i < 5; i++) noise(ac, o, t + 0.12 + i * 0.05, { from: 5200, long: 0.02, gain: 0.16 }); }, { gap: 0.09 });
  def('bolt', (ac, o, t) => { noise(ac, o, t, { from: 6000, to: 350, q: 0.4, long: 0.4, gain: 0.75 }); tone(ac, o, t, { wave: 'sawtooth', pitch: 1500, to: 60, long: 0.13, gain: 0.25 }); }, { gap: 0.08 });
  def('mark', (ac, o, t) => { tone(ac, o, t, { pitch: 980, to: 1400, up: 0.05, long: 0.5, gain: 0.16, wobble: 0.02, rate: 18 }); }, { gap: 0.2 });
  def('dash', (ac, o, t) => { noise(ac, o, t, { from: 500, to: 2600, q: 0.9, up: 0.03, long: 0.17, gain: 0.6 }); });
  def('ram', (ac, o, t) => { tone(ac, o, t, { pitch: 220, to: 60, long: 0.17, gain: 0.7 }); struck(ac, o, t, { pitch: 340, rings: [1, 1.8, 3], long: 0.1, gain: 0.4 }); });
  def('hurt', (ac, o, t) => { tone(ac, o, t, { wave: 'square', pitch: 300, to: 110, long: 0.26, gain: 0.26 }); noise(ac, o, t, { from: 900, to: 200, long: 0.2, gain: 0.55 }); tone(ac, o, t + 0.03, { pitch: 90, to: 45, long: 0.3, gain: 0.7 }); });
  def('brolly', (ac, o, t) => { noise(ac, o, t, { from: 700, to: 2300, q: 0.6, long: 0.2, gain: 0.5 }); struck(ac, o, t, { pitch: 780, rings: [1, 2.7], long: 0.4, gain: 0.3 }); });
  def('lurch', (ac, o, t) => { struck(ac, o, t, { pitch: 96, rings: [1, 2.3, 3.9, 6.1], long: 0.7, gain: 0.7, bright: 0.62 }); noise(ac, o, t, { from: 2600, to: 300, q: 0.6, long: 0.3, gain: 0.5 }); tone(ac, o, t + 0.06, { pitch: 60, to: 420, up: 0.25, long: 0.55, gain: 0.34 }); tone(ac, o, t + 0.35, { wave: 'triangle', pitch: 1200, to: 1900, up: 0.1, long: 0.6, gain: 0.1, wobble: 0.03, rate: 11 }); });
  def('notyet', (ac, o, t) => { struck(ac, o, t, { pitch: 170, rings: [1, 2.8], long: 0.08, gain: 0.4 }); }, { gap: 0.2 });
  def('heavy', (ac, o, t) => { for (let i = 0; i < 3; i++) struck(ac, o, t + i * 0.16, { pitch: 740, rings: [1, 2.76], long: 0.2, gain: 0.3 }); });
  def('groan', (ac, o, t) => { tone(ac, o, t, { wave: 'sawtooth', pitch: 62, to: 48, up: 0.1, long: 0.5, gain: 0.18, wobble: 0.05, rate: 9 }); struck(ac, o, t, { pitch: 740, rings: [1, 2.76], long: 0.16, gain: 0.16 }); });
  def('bigin', (ac, o, t) => { for (const [i, m] of [[0, 36], [1, 42], [2, 35]]) tone(ac, o, t + i * 0.22, { wave: 'sawtooth', pitch: hz(m + 12), long: 0.3 + (i === 2 ? 0.5 : 0), gain: 0.22, wobble: 0.01 }); });
  def('bigdown', (ac, o, t) => { struck(ac, o, t, { pitch: 130, rings: [1, 1.7, 2.9, 4.6], long: 1.0, gain: 0.7, bright: 0.6 }); noise(ac, o, t, { from: 1800, to: 160, q: 0.4, long: 0.7, gain: 0.7 }); });
  def('express', (ac, o, t) => { noise(ac, o, t, { from: 250, to: 3200, q: 0.8, up: 0.8, long: 1.9, gain: 0.35 }); tone(ac, o, t, { pitch: 90, to: 520, up: 0.6, long: 1.9, gain: 0.2 }); [60, 64, 67, 72, 76, 79].forEach((m, i) => struck(ac, o, t + 0.1 + i * 0.09, { pitch: hz(m), rings: [1, 2, 4], long: 0.6, gain: 0.2 })); });
  def('crates', (ac, o, t) => { [79, 83, 86].forEach((m, i) => struck(ac, o, t + i * 0.07, { pitch: hz(m), rings: [1, 4], long: 0.3, gain: 0.16 })); });
  def('gift', (ac, o, t) => { [67, 71, 74, 79, 83].forEach((m, i) => { struck(ac, o, t + i * 0.06, { pitch: hz(m), rings: [1, 2, 4], long: 0.55, gain: 0.25 }); }); noise(ac, o, t, { from: 5000, q: 0.5, long: 0.35, gain: 0.12 }); });
  def('heal', (ac, o, t) => { [72, 79].forEach((m, i) => tone(ac, o, t + 0.5 + i * 0.12, { pitch: hz(m), long: 0.4, gain: 0.2 })); });
  def('bell', (ac, o, t) => { [[0, 84], [0.28, 79]].forEach(([w, m]) => struck(ac, o, t + w, { pitch: hz(m), rings: [1, 2, 2.76, 5.4], long: 1.5, gain: 0.3, bright: 0.45 })); });
  def('roof', (ac, o, t) => { for (let i = 0; i < 26; i++) struck(ac, o, t + (i * i) * 0.0022, { pitch: 1500 + ((i * 677) % 2900), rings: [1, 2.32], long: 0.25, gain: 0.1 }); noise(ac, o, t, { from: 5000, to: 900, q: 0.4, long: 0.8, gain: 0.5 }); [60, 64, 67, 72, 76, 84].forEach((m, i) => tone(ac, o, t + 0.35 + i * 0.1, { wave: 'sawtooth', pitch: hz(m), long: 1.0, gain: 0.1 })); });
  def('dead', (ac, o, t) => { [64, 60, 57, 51].forEach((m, i) => tone(ac, o, t + i * 0.17, { wave: 'triangle', pitch: hz(m), to: hz(m - 1), long: 0.34 + (i === 3 ? 0.6 : 0), gain: 0.4, wobble: 0.01 })); noise(ac, o, t, { from: 800, to: 120, q: 0.4, long: 0.5, gain: 0.5 }); });
  def('perch', (ac, o, t, { pitch: p }) => { for (let i = 0; i < 3; i++) struck(ac, o, t + i * 0.07, { pitch: (520 + i * 90) * p, rings: [1, 2.4], long: 0.05, gain: 0.35 }); }, { gap: 0.2 });
  def('charge', (ac, o, t, { pitch: p }) => { noise(ac, o, t, { from: 380 * p, to: 1500 * p, q: 1.4, long: 0.4, gain: 0.6 }); tone(ac, o, t, { wave: 'sawtooth', pitch: 110 * p, to: 210 * p, long: 0.3, gain: 0.16 }); }, { gap: 0.08 });
  def('windup', (ac, o, t, { pitch: p }) => { for (let i = 0; i < 5; i++) noise(ac, o, t + i * 0.075, { from: (1100 + i * 260) * p, q: 5, long: 0.03, gain: 0.7 }); }, { gap: 0.1 });
  def('spit', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 250, to: 620, long: 0.09, gain: 0.45 }); struck(ac, o, t, { pitch: 900, rings: [1, 1.6], long: 0.09, gain: 0.2 }); }, { gap: 0.07 });
  def('toot', (ac, o, t) => { for (const m of [34, 41]) tone(ac, o, t, { wave: 'sawtooth', pitch: hz(m + 7), up: 0.03, long: 0.34, gain: 0.16, wobble: 0.008 }); }, { gap: 0.1 });
  def('fizz', (ac, o, t) => { noise(ac, o, t, { from: 5200, to: 3000, q: 1.2, long: 0.11, gain: 0.5 }); }, { gap: 0.07 });
  def('boing', (ac, o, t, { pitch: p }) => { tone(ac, o, t, { wave: 'triangle', pitch: 170 * p, to: 430 * p, long: 0.2, gain: 0.45, wobble: 0.09, rate: 26 }); }, { gap: 0.09 });
  def('ring', (ac, o, t) => { for (let i = 0; i < 11; i++) struck(ac, o, t + i * 0.062, { pitch: i % 2 ? 1980 : 2230, rings: [1, 2.7], long: 0.07, gain: 0.26 }); }, { gap: 0.2 });
  def('thump', (ac, o, t) => { struck(ac, o, t, { pitch: 62, rings: [1, 1.59], long: 0.32, gain: 0.85 }); });
  S.steady('motor', (ac, out, t) => { const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(); a.type = 'sawtooth'; b.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 240; a.connect(f); b.connect(f); f.connect(out); a.start(t); b.start(t); return (v, n) => { a.frequency.setTargetAtTime(v.pitch, n, 0.12); b.frequency.setTargetAtTime(v.pitch * 1.505, n, 0.12); f.frequency.setTargetAtTime(200 + v.pitch * 2, n, 0.1); }; });
  S.steady('gale', (ac, out, t) => air(ac, out, t, { from: 600, q: 1.2 }));

  // ---- lift music: bossa for a small lift, then everybody at once ----
  const CH = [[50, 53, 57, 60, 64], [43, 53, 59, 64, 69], [48, 52, 55, 59, 62], [45, 49, 55, 58, 64]], ON = [[50, 53, 57, 60, 64], [46, 53, 57, 62, 65], [43, 50, 58, 62, 65], [45, 49, 55, 58, 64]];
  const TUNE = [76, 0, 0, 74, 0, 0, 72, 0, 69, 0, 72, 0, 0, 74, 0, 0, 71, 0, 0, 69, 0, 0, 67, 0, 0, 0, 0, 0, 64, 0, 67, 0, 71, 0, 0, 72, 0, 0, 74, 0, 76, 0, 79, 0, 0, 76, 0, 0, 73, 0, 0, 70, 0, 0, 67, 0, 0, 0, 0, 0, 69, 0, 72, 0], st = { d: 0, ph: 'title', on: true, up: 0 };
  const vib = (ac, o, t, m, g = 0.12, long = 0.8) => { tone(ac, o, t, { pitch: hz(m), long, gain: g, up: 0.003 }); tone(ac, o, t, { pitch: hz(m) * 4, long: 0.12, gain: g * 0.35, up: 0.001 }); };
  const kick = (ac, o, t, g) => tone(ac, o, t, { pitch: 130, to: 42, long: 0.17, gain: g }), hat = (ac, o, t, g, long = 0.03) => noise(ac, o, t, { kind: 'highpass', from: 7500, long, gain: g }), snare = (ac, o, t, g) => { noise(ac, o, t, { from: 2100, q: 0.5, long: 0.11, gain: g }); tone(ac, o, t, { pitch: 210, to: 150, long: 0.07, gain: g * 0.7 }); }, rim = (ac, o, t, g) => struck(ac, o, t, { pitch: 820, rings: [1, 2.6], long: 0.035, gain: g });
  const brass = (ac, o, t, ch, g, long = 0.13) => { for (const m of ch.slice(1)) tone(ac, o, t, { wave: 'sawtooth', pitch: hz(m + 12 + st.up), up: 0.012, long, gain: g }); };
  const band = new Band({ bpm: 116, per: 4, play(i, t, ac, out) {
    const d = st.d, s = i % 16, bar = (i >> 4) % 8, ch = (((i >> 7) % 2) ? ON : CH)[bar >> 1], up = st.up, wild = Math.max(0, d - 2), heat = st.ph === 'big' ? 1 : 0;
    if ([0, 6, 8, 14].includes(s) || (wild && s % 4 === 2)) { const m = ch[0] + (s === 6 || s === 14 ? 7 : 0) + (wild && s % 4 === 2 ? 12 : 0) - 12 + up; tone(ac, out, t, { wave: d > 3 ? 'sawtooth' : 'triangle', pitch: hz(m < 34 ? m + 12 : m), long: 0.2, gain: d > 3 ? 0.13 : 0.3 }); }
    if (d < 3 ? [0, 3, 6, 10, 12].includes(s) : false) rim(ac, out, t, 0.13); hat(ac, out, t, (s % 4 === 2 ? 0.06 : 0.026) * (1 + d * 0.12), s % 8 === 6 && d > 1 ? 0.12 : 0.025);
    if (d >= 1 && (d >= 3 ? s % 4 === 0 : s === 0 || s === 10)) kick(ac, out, t, 0.42); if (d >= 2 && (s === 4 || s === 12 || (d > 4 && s === 15))) snare(ac, out, t, 0.18);
    if (d < 4 ? [3, 6, 11].includes(s) : [0, 3, 6, 10, 13].includes(s)) for (const m of ch.slice(1, 4)) tone(ac, out, t, { wave: 'triangle', pitch: hz(m + 12 + up), long: 0.13, gain: 0.05 });
    const n = TUNE[(i + (d >= 5 ? 0 : 0)) % 64]; if (n) { vib(ac, out, t, n + up, 0.12); if (d >= 4) tone(ac, out, t, { wave: 'square', pitch: hz(n + up), long: 0.16, gain: 0.035 }); if (d >= 6) tone(ac, out, t, { wave: 'sawtooth', pitch: hz(n + 12 + up), long: 0.1, gain: 0.035 }); }
    if (d >= 2 && (bar % 2 ? [2, 4, 7].includes(s) : [10, 14].includes(s))) brass(ac, out, t, ch, 0.03 + Math.min(4, d) * 0.004); if (d >= 3 && s % 2 === 0) vib(ac, out, t, ch[1 + ((i >> 1) % 4)] + 24 + up, 0.035 + wild * 0.005, 0.18);
    if (d >= 5) vib(ac, out, t, ch[1 + (i * 3) % 4] + (i % 2 ? 36 : 24) + up, 0.026, 0.1); if (heat && s % 4 === 0) tone(ac, out, t, { wave: 'sawtooth', pitch: hz(ch[0] - 12 + (s === 12 ? 1 : 0) + up), long: 0.16, gain: 0.12 }); if (st.ph === 'express') snare(ac, out, t, 0.05 + (s / 16) * 0.12);
  } });
  S.ready((ac, buses) => { const g = ac.createGain(); g.gain.value = 2.1; g.connect(buses.music); band.start(ac, g); });
  return {
    begin() {},
    frame(w, app) {
      const playing = app.screen === 'play' && w && !w.over; st.d = app.screen === 'title' || !w ? 0 : w.d; st.ph = playing ? w.ph : 'title'; st.up = st.d < 4 ? 0 : Math.min(5, st.d - 3); band.bpm = 112 + Math.min(9, st.d) * 8 + (st.ph === 'big' ? 8 : st.ph === 'express' ? 14 : 0) + (w?.heavy ? -26 : 0); if (app.sound.asleep) return; band.tick();
      if (playing && !app.demo) { const v = Math.abs(w.speed); S.hold('motor', { gain: 0.05 + Math.min(0.09, v * 0.02), pitch: 38 + Math.min(150, v * 26) }); if (w.twists.includes('wind')) S.hold('gale', { gain: 0.14 + Math.sin(w.t * 1.7) * 0.06, from: 500 + Math.sin(w.t * 1.7) * 220 }); else S.hold('gale', { gain: 0 }); }
    },
  };
}
