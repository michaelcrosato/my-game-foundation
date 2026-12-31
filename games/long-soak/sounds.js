// Water, wood and small throats, and a music that is put together as you go: a slow bass, plucked strings, and one more voice for every few guests in the warm.
import { tone, noise, struck, air, hissOf } from '../../shelf/synth.js';

const THROAT = { hare: 760, chick: 1050, pig: 420, fox: 520, penguin: 460, frog: 250, hippo: 150, stag: 560, cat: 620, owl: 340, otter: 600, badger: 260, panda: 220 };
const SCALE = [0, 2, 4, 7, 9], BASE = 146.83;      // D and its five notes
const pitchOf = (step) => BASE * 2 ** ((SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);

/** A small voice: a buzz through two hollow places, gliding. */
function voice(ac, out, t, { pitch, to = pitch * 0.7, long = 0.6, gain = 0.2, open = 760, close = 520 }) {
  const o = ac.createOscillator(), w = ac.createOscillator(), wg = ac.createGain(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * 0.9, t); o.frequency.linearRampToValueAtTime(pitch * 1.06, t + long * 0.18); o.frequency.exponentialRampToValueAtTime(to, t + long); w.frequency.value = 5.5; wg.gain.value = pitch * 0.018; w.connect(wg); wg.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.09, long * 0.3)); g.gain.setTargetAtTime(0.0001, t + long * 0.45, long * 0.17);
  for (const [f, f2, k] of [[open, close, 1], [open * 2.1, close * 2.3, 0.35]]) { const b = ac.createBiquadFilter(), q = ac.createGain(); b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f2, t + long); q.gain.value = k; o.connect(b); b.connect(q); q.connect(g); }
  g.connect(out); o.start(t); w.start(t); o.stop(t + long + 0.4); w.stop(t + long + 0.4);
}
const pluck = (ac, out, t, pitch, gain = 0.12, long = 1.5) => { tone(ac, out, t, { wave: 'triangle', pitch, long, gain, up: 0.003 }); tone(ac, out, t, { pitch: pitch * 2.003, long: long * 0.45, gain: gain * 0.32, up: 0.002 }); tone(ac, out, t, { pitch: pitch * 4.02, long: long * 0.14, gain: gain * 0.18, up: 0.001 }); };

export function sounds(app) {
  const s = app.sound, def = (n, f, o) => s.define(n, f, o);
  def('dig', (ac, out, t, { pitch }) => { noise(ac, out, t, { kind: 'lowpass', from: 900, to: 260, long: 0.11, gain: 0.5 }); tone(ac, out, t + 0.03, { pitch: 294 * pitch, to: 420 * pitch, long: 0.16, gain: 0.22 }); noise(ac, out, t + 0.05, { from: 2400, to: 900, long: 0.13, gain: 0.12 }); });
  def('fill', (ac, out, t, { pitch }) => { pluck(ac, out, t, 587.3 * pitch, 0.075, 0.9); noise(ac, out, t, { from: 700, to: 1700, up: 0.05, long: 0.3, gain: 0.07, q: 1.4 }); }, { gap: 0.045 });
  def('dye', (ac, out, t, { pitch }) => pluck(ac, out, t, 880 * pitch, 0.05, 0.6), { gap: 0.05 });
  def('plop', (ac, out, t, { pitch }) => { tone(ac, out, t, { pitch: 190 * pitch, to: 520 * pitch, long: 0.13, gain: 0.34 }); noise(ac, out, t + 0.01, { from: 1500, to: 500, long: 0.3, gain: 0.2 }); noise(ac, out, t + 0.12, { from: 3200, to: 1800, long: 0.22, gain: 0.07 }); });
  def('plant', (ac, out, t, { pitch }) => { noise(ac, out, t, { from: 3800, to: 1900, long: 0.16, gain: 0.13, q: 0.6 }); tone(ac, out, t, { pitch: 130, to: 84, long: 0.12, gain: 0.35 }); pluck(ac, out, t + 0.04, 440 * pitch, 0.13, 1.1); pluck(ac, out, t + 0.12, 660 * pitch, 0.08, 1.0); });
  def('wood', (ac, out, t, { pitch }) => { struck(ac, out, t, { pitch: 210 * pitch, rings: [1, 2.6, 4.9], long: 0.14, gain: 0.42 }); struck(ac, out, t + 0.1, { pitch: 290 * pitch, rings: [1, 2.6, 4.9], long: 0.12, gain: 0.3 }); noise(ac, out, t, { kind: 'lowpass', from: 700, long: 0.07, gain: 0.3 }); });
  def('lamp', (ac, out, t, { pitch }) => { struck(ac, out, t, { pitch: 330 * pitch, rings: [1, 1.5, 3.2], long: 0.2, gain: 0.25 }); noise(ac, out, t + 0.06, { from: 1200, to: 3000, up: 0.05, long: 0.25, gain: 0.08 }); pluck(ac, out, t + 0.12, 880 * pitch, 0.09, 1.4); });
  def('take', (ac, out, t, { pitch }) => { noise(ac, out, t, { kind: 'lowpass', from: 500, to: 1700, up: 0.04, long: 0.13, gain: 0.32 }); tone(ac, out, t, { pitch: 330 * pitch, to: 190 * pitch, long: 0.14, gain: 0.14 }); });
  def('tag', (ac, out, t, { pitch }) => struck(ac, out, t, { pitch: 1050 * pitch, rings: [1, 2.7, 5.1], long: 0.08, gain: 0.3 }));
  def('tick', (ac, out, t) => struck(ac, out, t, { pitch: 900, rings: [1, 2.7], long: 0.03, gain: 0.06 }));
  def('hop', (ac, out, t, { pitch }) => { noise(ac, out, t, { kind: 'lowpass', from: 1300 * pitch, to: 420 * pitch, long: 0.075, gain: 0.2 }); tone(ac, out, t, { pitch: 230 * pitch, to: 150 * pitch, long: 0.05, gain: 0.07 }); }, { gap: 0.09 });
  def('snow', (ac, out, t) => noise(ac, out, t, { from: 2100, to: 900, long: 0.13, gain: 0.22, q: 0.7 }));
  def('ice', (ac, out, t) => { [1900, 2500, 3300].forEach((p, i) => tone(ac, out, t + i * 0.035, { pitch: p, long: 0.16, gain: 0.05 })); });
  def('quack', (ac, out, t) => { voice(ac, out, t, { pitch: 640, to: 760, long: 0.1, gain: 0.35, open: 1500, close: 1900 }); voice(ac, out, t + 0.13, { pitch: 700, to: 520, long: 0.13, gain: 0.35, open: 1800, close: 1200 }); }, { gap: 0.5 });
  def('come', (ac, out, t, { kind }) => { const p = THROAT[kind] ?? 500; voice(ac, out, t, { pitch: p, to: p * 1.25, long: 0.14, gain: 0.22, open: 900, close: 1200 }); voice(ac, out, t + 0.2, { pitch: p * 1.1, to: p * 1.4, long: 0.16, gain: 0.2, open: 900, close: 1300 }); });
  def('voice', (ac, out, t, { kind }) => { const p = THROAT[kind] ?? 500; voice(ac, out, t, { pitch: p * 1.1, to: p * 1.6, long: 0.13, gain: 0.34, open: 900, close: 1500 }); });
  def('oh', (ac, out, t, { kind }) => { const p = THROAT[kind] ?? 500; voice(ac, out, t, { pitch: p * 1.15, to: p * 0.75, long: 0.28, gain: 0.22, open: 620, close: 420 }); });
  def('aah', (ac, out, t, { kind }) => { const p = THROAT[kind] ?? 500; voice(ac, out, t, { pitch: p * 0.92, to: p * 0.56, long: 0.95, gain: 0.32, open: 940, close: 560 }); noise(ac, out, t + 0.15, { from: 1300, to: 600, up: 0.2, long: 0.6, gain: 0.05 }); }, { gap: 0.12 });
  def('geyser', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 300, to: 2600, up: 0.18, long: 0.9, gain: 0.5 }); tone(ac, out, t, { pitch: 70, to: 180, up: 0.1, long: 0.5, gain: 0.4 }); noise(ac, out, t + 0.5, { from: 4200, to: 2200, up: 0.1, long: 0.9, gain: 0.1 }); }, { gap: 0.4 });
  def('colour', (ac, out, t, { code = 1 }) => { [0, 2, 4, 7].forEach((k, i) => pluck(ac, out, t + i * 0.075, pitchOf(10 + (code % 5) + k), 0.1, 1.6)); });
  def('gift', (ac, out, t) => { [0, 1, 2, 4, 5, 7].forEach((k, i) => pluck(ac, out, t + i * 0.07, pitchOf(10 + k), 0.11, 1.5)); struck(ac, out, t, { pitch: 500, rings: [1, 2.7, 5], long: 0.1, gain: 0.25 }); });
  def('snore', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 130, to: 420, up: 1.0, long: 1.9, gain: 0.55, q: 3 }); tone(ac, out, t, { wave: 'triangle', pitch: 52, to: 41, up: 0.9, long: 2.0, gain: 0.4, wobble: 0.05, rate: 17 }); noise(ac, out, t + 1.2, { from: 700, to: 300, up: 0.5, long: 1.8, gain: 0.12 }); });
  def('evening', (ac, out, t) => { [[0, 5], [2, 7], [4, 10], [5, 12]].forEach(([a, b], i) => { pluck(ac, out, t + i * 0.42, pitchOf(a), 0.17, 2.6); pluck(ac, out, t + i * 0.42 + 0.02, pitchOf(b), 0.11, 2.4); }); });
  def('thaw', (ac, out, t) => { noise(ac, out, t, { from: 500, to: 2600, up: 0.6, long: 1.6, gain: 0.16, q: 0.6 }); for (let i = 0; i < 9; i++) tone(ac, out, t + 0.3 + i * 0.13, { pitch: 1200 + ((i * 377) % 900), to: 1700, long: 0.07, gain: 0.05 }); });
  def('wake', (ac, out, t) => { for (let i = 0; i < 14; i++) { pluck(ac, out, t + i * 0.24, pitchOf(5 + [0, 2, 4, 5, 7, 5, 7, 9, 10, 9, 10, 12, 14, 15][i]), 0.13, 2.6); if (i % 4 === 0) pluck(ac, out, t + i * 0.24, pitchOf(-5 + i / 4), 0.24, 3); } });
  s.steady('brook', (ac, out, t) => air(ac, out, t, { from: 900, q: 0.6 }));
  s.steady('wind', (ac, out, t) => air(ac, out, t, { from: 380, q: 1.2 }));

  // the music: eight notes a bar, four bars a round, laid a little ahead of the clock from the frames that go by
  const M = { next: 0, at: 0, wet: null }, ROOTS = [0, 3, 1, 4, 0, 2, 3, 1];
  s.ready((ac, buses) => {
    const out = ac.createGain(), wet = ac.createDelay(1.5), back = ac.createGain(), low = ac.createBiquadFilter(); out.gain.value = 1.25; wet.delayTime.value = 0.42; back.gain.value = 0.34; low.type = 'lowpass'; low.frequency.value = 1900; out.connect(buses.music); out.connect(wet); wet.connect(low); low.connect(back); back.connect(wet); low.connect(buses.music); M.out = out; hissOf(ac);
  });
  const dice = (n) => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5; return v - Math.floor(v); };
  function bar8(ac, t, k, many, hour) {
    const eight = k % 8, bar = Math.floor(k / 8), root = ROOTS[bar % 8], round = Math.floor(bar / 8), out = M.out, day = hour === 3 || hour === 4 || hour === 9;
    if (eight === 0) { pluck(ac, out, t, pitchOf(root - 5), 0.17, 3); if (many > 6) for (const [i, d] of [0, 2, 4].entries()) tone(ac, out, t + i * 0.05, { pitch: pitchOf(root + d), up: 0.7, long: 2.6, gain: 0.03, wobble: 0.003, rate: 4 }); }
    if (eight === 5 && many > 3) pluck(ac, out, t, pitchOf(root - 3), 0.1, 1.8);
    const thick = 0.26 + Math.min(0.42, many * 0.014), say = dice(k * 1.7 + (round % 2) * 31); if (say < thick) { const step = root + [0, 2, 4, 5, 7, 4][Math.floor(dice(k * 3.1 + (round % 2) * 17) * 6)] + (day ? 5 : 3); pluck(ac, out, t + dice(k) * 0.012, pitchOf(step), 0.085 + (eight % 4 === 0 ? 0.03 : 0), 1.5); }
    if (many > 14 && (eight === 2 || eight === 6)) struck(ac, out, t, { pitch: 330, rings: [1, 2.7, 5], long: 0.05, gain: 0.05 }); if (many > 22 && eight % 2 === 1 && dice(k + 5) < 0.5) noise(ac, out, t, { from: 5200, long: 0.04, gain: 0.018 });
    if (many > 28 && eight % 4 === 2) pluck(ac, out, t, pitchOf(root + 12 + (bar % 3)), 0.04, 1.1);
  }
  s.world = (w, title, dt) => {
    const ac = s.ac; if (!ac || ac.state !== 'running' || s.deaf || !M.out) return; const gap = title ? 0.36 : 0.33, many = w.guests.filter((g) => g.state === 'in').length; if (M.next < ac.currentTime) M.next = ac.currentTime + 0.06;
    while (M.next < ac.currentTime + 0.3) { bar8(ac, M.next, M.at++, many, title ? 7 : w.night); M.next += gap; }
    let falls = 0; for (let i = 0; i < w.hill.length; i++) if (w.code[i] >= 0) falls++; s.hold('brook', { gain: Math.min(0.045, 0.012 + falls * 0.0011) }); s.hold('wind', { gain: w.night === 2 || w.night === 8 ? 0.05 : 0.022, from: 330 + 90 * Math.sin(ac.currentTime * 0.3) }); void dt;
  };
}
