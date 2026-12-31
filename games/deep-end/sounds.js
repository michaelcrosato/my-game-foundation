// Sounds made of wet rubber, water and air; and a hotel band that gets one player more for each thing that goes in the pool.
import { tone, noise, struck, air } from '../../shelf/synth.js';
const J = (k = 0.08) => 1 + (Math.random() - 0.5) * k, { min, max, floor } = Math;

export function sounds(app) {
  const S = app.sound, def = (n, f, o) => S.define(n, f, o);
  /** Air leaving a balloon: a buzz that slides down, with a wobble. */
  const raspberry = (ac, o, t, p, long, gain) => { const a = ac.createOscillator(), l = ac.createOscillator(), m = ac.createGain(), g = ac.createGain(), f = ac.createBiquadFilter(); a.type = 'sawtooth'; a.frequency.setValueAtTime(p, t); a.frequency.exponentialRampToValueAtTime(p * 1.7, t + long * 0.2); a.frequency.exponentialRampToValueAtTime(p * 0.4, t + long); l.frequency.setValueAtTime(34, t); l.frequency.linearRampToValueAtTime(17, t + long); m.gain.value = p * 0.2; l.connect(m); m.connect(a.frequency); f.type = 'bandpass'; f.frequency.value = p * 3; f.Q.value = 1.1; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long); a.connect(f); f.connect(g); g.connect(o); for (const x of [a, l]) { x.start(t); x.stop(t + long + 0.02); } };
  const water = (ac, o, t, size = 1, gain = 0.4) => { noise(ac, o, t, { from: 900 / size, to: 2600 / size, q: 0.6, up: 0.012, long: 0.22 * size, gain }); tone(ac, o, t, { pitch: 190 / size, to: 60 / size, long: 0.14 * size, gain: gain * 0.9 }); for (let i = 0; i < 3 * size; i++) tone(ac, o, t + 0.09 + i * 0.05 * J(0.5), { pitch: 420 + i * 120 * J(0.6), to: 880 + i * 100, long: 0.04, gain: gain * 0.2 }); };
  def('shot', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 620 * pitch, to: 190 * pitch, long: 0.07, gain: 0.32 }); noise(ac, o, t, { from: 2600 * pitch, q: 1.2, long: 0.035, gain: 0.26 }); }, { gap: 0.04 });
  def('squeak', (ac, o, t, { pitch }) => { tone(ac, o, t, { wave: 'triangle', pitch: 900 * pitch, to: 1500 * pitch, up: 0.006, long: 0.055, gain: 0.3 }); }, { gap: 0.045 });
  def('pop', (ac, o, t, { pitch }) => { noise(ac, o, t, { kind: 'highpass', from: 900, long: 0.05, gain: 0.42 }); tone(ac, o, t, { pitch: 420 * pitch, to: 90, long: 0.07, gain: 0.45 }); raspberry(ac, o, t + 0.02, 250 * pitch * J(0.2), 0.42 * J(0.4), 0.17); }, { gap: 0.045 });
  def('bigpop', (ac, o, t) => { noise(ac, o, t, { from: 500, to: 120, q: 0.4, long: 0.7, gain: 0.8 }); tone(ac, o, t, { pitch: 160, to: 30, long: 0.5, gain: 0.7 }); raspberry(ac, o, t + 0.05, 130, 2.3, 0.4); [0, 4, 7, 12, 16, 19].forEach((n, i) => struck(ac, o, t + 0.1 + i * 0.08, { pitch: 392 * 2 ** (n / 12), rings: [1, 4], long: 0.7, gain: 0.16 })); });
  def('plop', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 260 * pitch, to: 620 * pitch, up: 0.004, long: 0.07, gain: 0.26 }); noise(ac, o, t, { from: 1400, q: 0.8, long: 0.08, gain: 0.1 }); }, { gap: 0.07 });
  def('bang', (ac, o, t, { pitch }) => { noise(ac, o, t, { from: 2200 * pitch, to: 500, q: 0.6, long: 0.16, gain: 0.24 }); for (let i = 0; i < 4; i++) noise(ac, o, t + 0.07 + i * 0.045 * J(0.8), { kind: 'highpass', from: 4200, long: 0.018, gain: 0.13 }); }, { gap: 0.09 });
  def('zap', (ac, o, t, { pitch }) => { tone(ac, o, t, { wave: 'square', pitch: 1500 * pitch, to: 180, long: 0.11, gain: 0.13, wobble: 0.5, rate: 70 }); noise(ac, o, t, { kind: 'highpass', from: 3500, long: 0.06, gain: 0.13 }); }, { gap: 0.05 });
  def('quack', (ac, o, t, { pitch }) => { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 1150 * pitch; f.Q.value = 2.4; g.gain.value = 3.2; f.connect(g); g.connect(o); tone(ac, f, t, { wave: 'sawtooth', pitch: 330 * pitch, to: 235 * pitch, up: 0.008, long: 0.085, gain: 0.22 }); }, { gap: 0.1 });
  def('clunk', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 300 * pitch, rings: [1, 2.7, 5.1], long: 0.13, gain: 0.3 }); noise(ac, o, t, { from: 1800, long: 0.03, gain: 0.2 }); }, { gap: 0.06 });
  def('tink', (ac, o, t, { pitch }) => struck(ac, o, t, { pitch: 1900 * pitch, rings: [1, 2.32, 4.25], long: 0.09, gain: 0.1 }), { gap: 0.05 });
  def('burst', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 700 * pitch, to: 2300 * pitch, long: 0.06, gain: 0.42 }); noise(ac, o, t, { kind: 'highpass', from: 5000, long: 0.05, gain: 0.16 }); }, { gap: 0.05 });
  def('caught', (ac, o, t, { pitch }) => tone(ac, o, t, { pitch: 300 * pitch, to: 760 * pitch, up: 0.02, long: 0.14, gain: 0.16 }), { gap: 0.08 });
  def('dive', (ac, o, t) => { water(ac, o, t, 1, 0.42); noise(ac, o, t + 0.05, { kind: 'lowpass', from: 900, to: 260, long: 0.4, gain: 0.3 }); });
  def('up', (ac, o, t) => { tone(ac, o, t, { pitch: 170, to: 900, up: 0.004, long: 0.12, gain: 0.4 }); water(ac, o, t + 0.03, 1.3, 0.42); });
  def('bump', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 160, to: 260, long: 0.12, gain: 0.25 }); }, { gap: 0.15 });
  def('ouch', (ac, o, t) => { noise(ac, o, t, { kind: 'highpass', from: 700, long: 0.07, gain: 0.6 }); tone(ac, o, t, { pitch: 340, to: 70, long: 0.16, gain: 0.6 }); raspberry(ac, o, t + 0.03, 340, 1.1, 0.34); }, { gap: 0.3 });
  def('sunk', (ac, o, t) => { water(ac, o, t, 1.6, 0.5); for (let i = 0; i < 12; i++) tone(ac, o, t + 0.25 + i * 0.1 * J(0.4), { pitch: 420 - i * 24, to: 640 - i * 26, long: 0.08, gain: 0.24 }); });
  def('spat', (ac, o, t) => { noise(ac, o, t, { from: 300, to: 2600, up: 0.05, long: 0.25, gain: 0.4 }); tone(ac, o, t, { pitch: 120, to: 700, long: 0.2, gain: 0.35 }); }, { gap: 0.3 });
  def('gulp', (ac, o, t) => tone(ac, o, t, { pitch: 340, to: 110, long: 0.16, gain: 0.3 }), { gap: 0.12 });
  def('fall', (ac, o, t) => tone(ac, o, t, { pitch: 1500, to: 380, up: 0.1, long: 1.5, gain: 0.1, wobble: 0.015, rate: 9 }), { gap: 0.3 });
  def('flop', (ac, o, t) => { noise(ac, o, t, { from: 420, to: 130, q: 0.4, long: 0.6, gain: 0.8 }); tone(ac, o, t, { pitch: 120, to: 34, long: 0.35, gain: 0.8 }); noise(ac, o, t, { from: 2400, long: 0.05, gain: 0.5 }); water(ac, o, t + 0.1, 2, 0.4); }, { gap: 0.2 });
  def('wave', (ac, o, t) => noise(ac, o, t, { from: 300, to: 1300, q: 0.5, up: 0.7, long: 1.5, gain: 0.4 }), { gap: 0.5 });
  def('arm', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 70, to: 190, up: 0.2, long: 0.6, gain: 0.35, wobble: 0.08, rate: 11 }); }, { gap: 0.2 });
  def('slap', (ac, o, t) => { noise(ac, o, t, { from: 1500, to: 300, q: 0.5, long: 0.2, gain: 0.75 }); tone(ac, o, t, { pitch: 200, to: 50, long: 0.16, gain: 0.5 }); }, { gap: 0.1 });
  def('bite', (ac, o, t) => { for (const d of [0, 0.06]) struck(ac, o, t + d, { pitch: 620 + d * 1500, rings: [1, 1.7, 3.1], long: 0.05, gain: 0.32 }); noise(ac, o, t, { from: 800, long: 0.09, gain: 0.3 }); }, { gap: 0.15 });
  def('thud', (ac, o, t) => tone(ac, o, t, { pitch: 150, to: 80, long: 0.07, gain: 0.25 }), { gap: 0.06 });
  def('star', (ac, o, t, { pitch }) => { for (let i = 0; i < 3; i++) struck(ac, o, t + i * 0.04, { pitch: (1050 + i * 260) * pitch, rings: [1, 2.8], long: 0.14, gain: 0.12 }); }, { gap: 0.1 });
  def('ready', (ac, o, t) => { tone(ac, o, t, { wave: 'square', pitch: 300, to: 620, up: 0.02, long: 0.3, gain: 0.06, wobble: 0.1, rate: 24 }); }, { gap: 0.2 });
  def('spikes', (ac, o, t) => { for (let i = 0; i < 4; i++) noise(ac, o, t + i * 0.012, { from: 3200 + i * 500, q: 3, long: 0.05, gain: 0.2 }); }, { gap: 0.08 });
  def('gift', (ac, o, t) => [0, 7].forEach((n, i) => struck(ac, o, t + i * 0.08, { pitch: 1046 * 2 ** (n / 12), rings: [1, 3], long: 0.35, gain: 0.16 })), { gap: 0.1 });
  def('lick', (ac, o, t) => { [0, 4, 7, 12].forEach((n, i) => struck(ac, o, t + i * 0.055, { pitch: 784 * 2 ** (n / 12), rings: [1, 3, 5], long: 0.4, gain: 0.2 })); noise(ac, o, t, { from: 900, to: 2200, q: 3, long: 0.12, gain: 0.2 }); });
  def('whistle', (ac, o, t) => { for (const [a, l] of [[0, 0.1], [0.16, 0.65]]) { tone(ac, o, t + a, { pitch: 2250, long: l, up: 0.012, gain: 0.16, wobble: 0.035, rate: 38 }); tone(ac, o, t + a, { pitch: 2330, long: l, up: 0.012, gain: 0.1, wobble: 0.03, rate: 31 }); } });
  def('chosen', (ac, o, t) => { water(ac, o, t, 1.8, 0.5); [0, 3, 6, 9, 12].forEach((n, i) => struck(ac, o, t + i * 0.07, { pitch: 330 * 2 ** (n / 12), rings: [1, 2, 3.01], long: 0.6, gain: 0.2 })); });
  def('bossin', (ac, o, t) => { [0, 0.28, 0.56].forEach((d, i) => { tone(ac, o, t + d, { wave: 'sawtooth', pitch: [147, 139, 98][i], up: 0.02, long: i === 2 ? 0.9 : 0.2, gain: 0.16, wobble: i === 2 ? 0.02 : 0 }); tone(ac, o, t + d, { wave: 'square', pitch: [294, 277, 196][i], up: 0.02, long: i === 2 ? 0.9 : 0.2, gain: 0.06 }); }); });
  def('pick', (ac, o, t) => { struck(ac, o, t, { pitch: 880, rings: [1, 3], long: 0.15, gain: 0.16 }); tone(ac, o, t, { pitch: 260, to: 520, long: 0.06, gain: 0.2 }); }, { gap: 0.02 });
  S.steady('pool', (ac, out, t) => air(ac, out, t, { from: 520, q: 0.4 }));
}

// Two, five, one, six: every hotel bar in the world.
const CHORDS = [[2, 5, 9, 12], [7, 11, 14, 17], [0, 4, 7, 11], [9, 13, 16, 19]], ROOT = [2, 7, 0, 9], hz = (n) => 261.63 * 2 ** (n / 12);
const TUNES = ['9...7.5.4.2.....|7...5.4.2..-1....|4...7.11.7.4.....|9..8.7.4.1......', '2.5.9.12.9.5....|11.7.5.2.-1.....|0.4.7.11.12.11.7...|13.9.7.4.1.....', '14..12..9...12.|11..7...5...2...|7.7.9.7.4.0.....|1..4..9..13.....'].map((s) => s.split('|').map((b) => { const out = []; for (const x of b.match(/-?\d+|\./g) ?? []) out.push(x === '.' ? null : +x); return out; }));
/** Call it in every frame. It writes the next eighth of a second. */
export function band(app) {
  let at = 0, n = 0, loud = null;
  return (w, on) => {
    const { sound } = app, ac = sound.ac; if (!ac || ac.state !== 'running' || sound.deaf || !on) { at = 0; return; } if (loud?.context !== ac) { loud = ac.createGain(); loud.gain.value = 1.55; loud.connect(sound.buses.music); } const out = loud, now = ac.currentTime, k = w?.order.length ?? 0, r = w?.round ?? 0;
    if (at < now - 0.2 || at > now + 1) { at = now + 0.05; if (!w) n = 0; }
    const step = 60 / min(188, 112 + r * 4.5 + (w?.foes.some((f) => f.boss) ? 14 : 0)) / 4, up = floor(r / 3) % 12, calm = w && (w.phase === 'choose' || w.phase === 'whistle'), wet = w?.me.sunk ? -5 : 0;
    while (at < now + 0.13) {
      const s = n % 16, bar = floor(n / 16) % 4, turn = floor(n / 64), C = CHORDS[bar], key = up + wet, v = (x) => x * (calm ? 0.65 : 1), t = at + (s % 2 ? step * 0.22 : 0);
      if (s % 4 === 0 || (s === 14 && k > 3)) tone(ac, out, t, { wave: 'triangle', pitch: hz((s === 0 ? ROOT[bar] : s === 8 ? ROOT[bar] + 7 : C[(s / 4) % 4 | 0] - (s === 14 ? 1 : 0)) + key - 24 + (ROOT[bar] > 6 ? -12 : 0) + 12), up: 0.008, long: step * 3, gain: v(0.3) });
      if (s % 2 === 0) noise(ac, out, t, { kind: 'highpass', from: 6500, long: s % 4 ? 0.05 : 0.02, gain: v(0.05) });
      const tune = TUNES[(turn + r) % 3][bar][s]; if (tune != null && !calm) { struck(ac, out, t, { pitch: hz(tune + key + 12), rings: [1, 4, 9.2], long: 0.55, gain: v(0.13), bright: 0.32 }); if (k > 6) tone(ac, out, t, { pitch: hz(tune + key + 12), up: 0.05, long: step * 3.4, gain: 0.05, wobble: 0.018, rate: 6 }); }
      if (k > 0 && [0, 3, 6, 10, 12, 14].includes(s)) tone(ac, out, t, { pitch: s % 4 ? 330 : 230, to: s % 4 ? 210 : 140, long: 0.08, gain: v(0.13) });
      if (k > 1 && (s === 4 || s === 12)) { for (const c of C.slice(1)) struck(ac, out, t + c * 0.0012, { pitch: hz(c + key), rings: [1, 2, 3], long: 0.12, gain: v(0.05) }); }
      if (k > 2 && s % 2 === 0) struck(ac, out, t, { pitch: hz(C[(s / 2 + turn) % 4] + key + (s % 8 > 3 ? 12 : 0)), rings: [1, 3.9], long: 0.13, gain: v(0.07) });
      if (k > 3 && (s === 4 || s === 12)) noise(ac, out, t, { from: 1900, q: 0.6, long: 0.1, gain: v(0.13) });
      if (k > 4 && [2, 5, 13].includes(s) && turn % 2) for (const c of C.slice(1)) tone(ac, out, t, { wave: 'sawtooth', pitch: hz(c + key), up: 0.012, long: 0.09, gain: v(0.026) });
      if (k > 5 && s % 4 === 2) struck(ac, out, t, { pitch: 820, rings: [1, 1.48], long: 0.05, gain: v(0.05) });
      if (k > 8) noise(ac, out, at, { kind: 'highpass', from: 8000, long: 0.015, gain: v(0.035) }); if (w?.heap.disco && s % 4 === 0) tone(ac, out, at, { pitch: 150, to: 42, long: 0.15, gain: v(0.4) });
      if (k > 10 && s === 0) struck(ac, out, t, { pitch: hz(C[3] + key + 12), rings: [1, 2.76, 5.4, 8.9], long: 0.8, gain: v(0.07) });
      at += step; n++;
    }
  };
}
