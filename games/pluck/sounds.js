// Sounds made of gut strings, wood and brass. The web is the instrument: a string's length is its note, in the room's own scale.
import { tone, noise, struck, air } from '../../shelf/synth.js';
import { Band } from '../../shelf/band.js';

const SCALES = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 2, 3, 7, 8], [0, 2, 4, 7, 11], [0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 4, 5, 7, 11], [0, 2, 5, 7, 9], [0, 2, 3, 7, 10], [0, 2, 4, 7, 9]], ROOTS = [130.8, 146.8, 138.6, 164.8, 123.5, 146.8, 155.6, 130.8, 116.5, 146.8];
export function sounds(app) {
  const S = app.sound, def = (n, f, o) => S.define(n, f, o), level = () => app.match?.world.level ?? 0;
  const hz = (note, l = level()) => { const s = SCALES[l]; return ROOTS[l] * 2 ** ((s[((note % 5) + 5) % 5] + 12 * Math.floor(note / 5)) / 12); };
  const gut = (ac, o, t, f, g, long = 1) => { tone(ac, o, t, { wave: 'triangle', pitch: f, up: 0.003, long: 0.9 * long, gain: g }); tone(ac, o, t, { pitch: f * 2.003, up: 0.002, long: 0.5 * long, gain: g * 0.42 }); tone(ac, o, t, { pitch: f * 3.01, up: 0.002, long: 0.26 * long, gain: g * 0.24 }); tone(ac, o, t, { pitch: f * 5.02, up: 0.001, long: 0.08, gain: g * 0.12 }); noise(ac, o, t, { from: min(5200, f * 7), q: 1.4, long: 0.018, gain: g * 0.5 }); }, { min } = Math;
  def('pluck', (ac, o, t, { note = 6, long = 0 }) => gut(ac, o, t, hz(note), 0.3, long ? 1.8 : 1), { gap: 0.04 });
  def('spin', (ac, o, t, { note = 6 }) => { noise(ac, o, t, { from: 900, to: 4200, q: 2.4, up: 0.01, long: 0.1, gain: 0.16 }); gut(ac, o, t + 0.05, hz(note), 0.26, 1.2); gut(ac, o, t + 0.11, hz(note + 2), 0.12, 1); });
  def('snap', (ac, o, t, { note = 6 }) => { tone(ac, o, t, { wave: 'triangle', pitch: hz(note) * 2, to: hz(note) * 0.5, long: 0.2, gain: 0.26 }); noise(ac, o, t, { from: 3200, to: 700, q: 1, long: 0.12, gain: 0.32 }); });
  def('jump', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 260 * pitch, to: 560 * pitch, up: 0.004, long: 0.1, gain: 0.13 }); noise(ac, o, t, { from: 1400, to: 2600, q: 0.9, long: 0.05, gain: 0.1 }); });
  def('kick', (ac, o, t) => { struck(ac, o, t, { pitch: 230, rings: [1, 2.4, 4.1], long: 0.09, gain: 0.3 }); tone(ac, o, t, { pitch: 300, to: 620, long: 0.1, gain: 0.12 }); });
  def('land', (ac, o, t) => { struck(ac, o, t, { pitch: 145, rings: [1, 2.2, 3.7], long: 0.09, gain: 0.38 }); noise(ac, o, t, { kind: 'lowpass', from: 700, to: 200, long: 0.06, gain: 0.3 }); });
  def('hold', (ac, o, t) => { noise(ac, o, t, { from: 1900, q: 1.5, long: 0.04, gain: 0.2 }); struck(ac, o, t, { pitch: 320, rings: [1, 2.6], long: 0.05, gain: 0.14 }); }, { gap: 0.1 });
  def('key', (ac, o, t, { note = 0 }) => { const f = 261.6 * 2 ** ([0, 2, 4, 5, 7, 9, 11][note % 7] / 12 + Math.floor(note / 7)); tone(ac, o, t, { wave: 'triangle', pitch: f, long: 0.9, gain: 0.26 }); tone(ac, o, t, { pitch: f * 2, long: 0.5, gain: 0.13 }); tone(ac, o, t, { pitch: f * 4, long: 0.16, gain: 0.05 }); noise(ac, o, t, { from: 1800, long: 0.012, gain: 0.12 }); });
  def('ouch', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 720, to: 240, long: 0.16, gain: 0.28 }); tone(ac, o, t + 0.13, { pitch: 190, to: 900, up: 0.02, long: 0.26, gain: 0.2, wobble: 0.05, rate: 26 }); noise(ac, o, t + 0.12, { from: 700, to: 3000, q: 1.6, up: 0.08, long: 0.2, gain: 0.16 }); }, { gap: 0.2 });
  def('fly', (ac, o, t, { n = 1 }) => [0, 4, 7, 12].slice(0, 2 + n).forEach((q, i) => { struck(ac, o, t + i * 0.055, { pitch: 1046 * 2 ** ((q + (n - 1) * 2) / 12), rings: [1, 2.76, 5.4], long: 0.55, gain: 0.13, bright: 0.35 }); }));
  def('light', (ac, o, t) => { struck(ac, o, t, { pitch: 900, rings: [1, 2.3], long: 0.05, gain: 0.4 }); noise(ac, o, t, { from: 2600, long: 0.02, gain: 0.3 }); const l = level(); [0, 2, 4, 5, 7].forEach((q, i) => { tone(ac, o, t + 0.05 + i * 0.02, { wave: 'triangle', pitch: hz(q, l), up: 0.12, long: 2.4, gain: 0.11 }); tone(ac, o, t + 0.05, { pitch: hz(q + 5, l), up: 0.3, long: 1.8, gain: 0.05 }); }); tone(ac, o, t + 0.02, { pitch: 82, to: 60, long: 0.5, gain: 0.35 }); });
  def('ready', (ac, o, t) => [0, 7, 12, 16, 19, 24].forEach((q, i) => struck(ac, o, t + 0.25 + i * 0.07, { pitch: 659 * 2 ** (q / 12), rings: [1, 2.76], long: 0.9, gain: 0.12, bright: 0.3 })));
  def('dry', (ac, o, t) => { struck(ac, o, t, { pitch: 620, rings: [1, 2.3], long: 0.06, gain: 0.3 }); struck(ac, o, t + 0.12, { pitch: 520, rings: [1, 2.3], long: 0.06, gain: 0.26 }); }, { gap: 0.4 });
  def('wake', (ac, o, t) => { tone(ac, o, t, { wave: 'sawtooth', pitch: 170, to: 240, up: 0.05, long: 0.3, gain: 0.08, wobble: 0.1, rate: 24 }); tone(ac, o, t + 0.05, { pitch: 340, to: 520, up: 0.06, long: 0.26, gain: 0.16 }); });
  def('raise', (ac, o, t) => { noise(ac, o, t, { from: 300, to: 900, q: 1.2, up: 0.3, long: 0.3, gain: 0.2 }); [0, 0.2, 0.4].forEach((q) => tone(ac, o, t + q, { pitch: 620, long: 0.05, gain: 0.1 })); });
  def('swipe', (ac, o, t) => { noise(ac, o, t, { from: 900, to: 3600, q: 0.8, up: 0.02, long: 0.14, gain: 0.5 }); tone(ac, o, t + 0.06, { pitch: 160, to: 70, long: 0.12, gain: 0.35 }); });
  def('meow', (ac, o, t) => { for (const [w, g] of [['sawtooth', 0.07], ['triangle', 0.2]]) tone(ac, o, t, { wave: w, pitch: 480, to: 760, up: 0.08, long: 0.16, gain: g, wobble: 0.03, rate: 18 }); tone(ac, o, t + 0.2, { wave: 'triangle', pitch: 780, to: 380, up: 0.02, long: 0.4, gain: 0.22, wobble: 0.04, rate: 14 }); noise(ac, o, t + 0.5, { from: 2400, q: 0.8, long: 0.3, gain: 0.16 }); });
  def('pop', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 420 * pitch, to: 1300 * pitch, up: 0.002, long: 0.05, gain: 0.3 }); noise(ac, o, t + 0.02, { from: 4200, long: 0.03, gain: 0.16 }); });
  def('splash', (ac, o, t) => { tone(ac, o, t, { pitch: 900, to: 1700, long: 0.045, gain: 0.14 }); noise(ac, o, t, { from: 2600, to: 1200, long: 0.07, gain: 0.12 }); }, { gap: 0.08 });
  def('hiss', (ac, o, t) => noise(ac, o, t, { from: 5600, to: 1500, q: 0.6, long: 0.8, gain: 0.4 }));
  def('snip', (ac, o, t) => { struck(ac, o, t, { pitch: 1900, rings: [1, 1.5, 2.7], long: 0.1, gain: 0.2 }); noise(ac, o, t, { from: 5200, q: 2, long: 0.03, gain: 0.3 }); });
  def('gust', (ac, o, t) => { noise(ac, o, t, { from: 320, to: 900, q: 1.1, up: 0.35, long: 1.3, gain: 0.5 }); });
  def('menu', (ac, o, t, { note = 5 }) => gut(ac, o, t, hz(note, 1), 0.2));
  S.steady('train', (ac, out, t) => air(ac, out, t, { from: 420, q: 1.2 })); S.steady('sea', (ac, out, t) => air(ac, out, t, { kind: 'lowpass', from: 420, q: 0.4 }), { bus: 'music', fade: 0.5 });

  // The music is only the room breathing: a slow chord, a clock, and a note now and then. The tune is the player's web.
  let gain = 0, lit = 0; const band = new Band({ bpm: 92, per: 2, play(step, t, ac, out) {
    const l = app.match && app.screen !== 'title' && app.screen !== 'rooms' ? level() : 3, bar = Math.floor(step / 16), chord = [0, 3, 1, 4][bar % 4]; if (step % 16 === 0) for (const q of [chord, chord + 2, chord + 5]) { tone(ac, out, t, { wave: 'triangle', pitch: hz(q, l) / 2, up: 1.1, long: 4.4, gain: 0.075 }); tone(ac, out, t, { pitch: hz(q, l) / 2 * 1.004, up: 1.4, long: 4, gain: 0.07 }); }
    if (step % 4 === 0) struck(ac, out, t, { pitch: step % 8 ? 1250 : 1480, rings: [1, 2.7], long: 0.03, gain: 0.03 }); const r = (n) => { const v = Math.sin(n * 91.7 + l * 17) * 9973; return v - Math.floor(v); };
    if (r(step) < 0.24 + gain * 0.14 + lit * 0.3) { const n = 5 + chord + Math.floor(r(step + 40) * 5); struck(ac, out, t, { pitch: hz(n, l) * 2, rings: [1, 2.01, 3.9], long: 0.9, gain: 0.05 + gain * 0.01, bright: 0.3 }); } if (step % 8 === 0) tone(ac, out, t, { pitch: hz(chord, l) / 2, up: 0.02, long: 0.8, gain: 0.11 }); } });
  S.ready((ac, buses) => { const g = ac.createGain(); g.gain.value = 1.2; g.connect(buses.music); band.start(ac, g); });
  app.sing = (w, dt, still) => { band.tick(); gain = w ? w.flies.filter((f) => f.at !== null).length : 0; lit = w?.done ? 1 : 0; S.hold('sea', { gain: 0.05 }); if (w && !still) { const i = w.movers.length && w.level === 6 ? w.movers[0] : null; if (i) S.hold('train', { gain: Math.min(0.05, Math.abs(i.vx) * 0.012), from: 260 + Math.abs(i.vx) * 60 }); } };
}
