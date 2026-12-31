// What wool, snow and a small village sound like: soft thuds, wooden notes, a music box that gets more players as the hill warms up.
import { tone, noise, struck } from '../../shelf/synth.js';
const { sin, floor, max, min } = Math, hash = (a) => { const v = sin(a * 127.1 + 3.7) * 43758.5453; return v - floor(v); };

export function makeSounds(app) {
  const LOUD = { thaw: 2.4, paper: 2.6, trudge: 5, 'wake-pond': 3, 'wake-round': 3, 'wake-mill': 1.4, tick: 1.6, meet: 0.72, granted: 0.62, wake: 0.72, put: 0.9 };
  const S = app.sound, def = (n, f, o) => S.define(n, LOUD[n] ? (ac, out, t, v) => { const g = ac.createGain(); g.gain.value = LOUD[n]; g.connect(out); return f(ac, g, t, v); } : f, o), wood = (ac, out, t, p, gain = 0.3, long = 0.5) => struck(ac, out, t, { pitch: p, rings: [1, 3.95, 9.2], long, gain, bright: 0.22 });
  def('put', (ac, out, t, { pitch }) => { tone(ac, out, t, { pitch: 150, to: 62, long: 0.16, gain: 0.5 }); noise(ac, out, t, { kind: 'lowpass', from: 900, to: 260, long: 0.12, gain: 0.35 }); wood(ac, out, t + 0.015, 262 * pitch, 0.3, 0.55); });
  def('meet', (ac, out, t, { pitch }) => { wood(ac, out, t, 392 * pitch, 0.34, 0.9); wood(ac, out, t + 0.075, 588 * pitch, 0.24, 1.1); tone(ac, out, t + 0.075, { pitch: 1176 * pitch, long: 0.7, gain: 0.05 }); }, { gap: 0.05 });
  def('again', (ac, out, t, { pitch }) => wood(ac, out, t, 392 * pitch, 0.13, 0.35), { gap: 0.05 });
  def('granted', (ac, out, t) => [0, 4, 7, 12, 16].forEach((s, i) => wood(ac, out, t + i * 0.085, 523 * 2 ** (s / 12), 0.26, 1.2)));
  def('thaw', (ac, out, t) => { noise(ac, out, t, { kind: 'bandpass', from: 2600, to: 700, q: 0.7, up: 0.06, long: 0.7, gain: 0.16 }); for (let i = 0; i < 7; i++) tone(ac, out, t + 0.08 + i * 0.07 + hash(i) * 0.04, { pitch: 900 + hash(i + 9) * 1100, to: 1500 + hash(i) * 900, long: 0.05, gain: 0.05 }); });
  def('lift', (ac, out, t) => { tone(ac, out, t, { pitch: 190, to: 420, long: 0.14, gain: 0.25 }); noise(ac, out, t, { from: 1400, to: 2600, long: 0.1, gain: 0.08 }); });
  def('tick', (ac, out, t) => wood(ac, out, t, 660, 0.09, 0.09)); def('no', (ac, out, t) => { wood(ac, out, t, 196, 0.16, 0.12); wood(ac, out, t + 0.09, 175, 0.14, 0.14); });
  def('shuffle', (ac, out, t) => { for (let i = 0; i < 6; i++) { noise(ac, out, t + i * 0.045, { from: 1100 + hash(i) * 1400, long: 0.05, gain: 0.12 }); wood(ac, out, t + i * 0.045, 330 + hash(i + 3) * 400, 0.06, 0.08); } });
  def('throw', (ac, out, t) => noise(ac, out, t, { from: 500, to: 1500, q: 2, up: 0.12, long: 0.3, gain: 0.12 })); def('cold', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 2200, to: 400, long: 0.16, gain: 0.3 }); noise(ac, out, t + 0.05, { kind: 'highpass', from: 4200, long: 0.09, gain: 0.05 }); });
  def('paper', (ac, out, t) => { for (let i = 0; i < 4; i++) noise(ac, out, t + i * 0.06, { from: 2400 + hash(i) * 2200, q: 1.4, long: 0.07, gain: 0.11 }); });
  def('trudge', (ac, out, t) => { for (let i = 0; i < 9; i++) noise(ac, out, t + i * 0.33, { kind: 'bandpass', from: 700 + (i % 2) * 260, to: 420, q: 1.2, up: 0.02, long: 0.12, gain: 0.12 * (1 - i * 0.07) }); });
  def('dawn', (ac, out, t) => [0, 7, 12, 14, 19].forEach((s, i) => { tone(ac, out, t + i * 0.13, { wave: 'triangle', pitch: 262 * 2 ** (s / 12), up: 0.05, long: 1.1, gain: 0.08 }); wood(ac, out, t + i * 0.13, 262 * 2 ** (s / 12), 0.12, 0.8); }));
  def('wake', (ac, out, t) => { tone(ac, out, t, { pitch: 96, to: 40, long: 0.7, gain: 0.5 }); noise(ac, out, t, { kind: 'lowpass', from: 1500, to: 200, long: 0.9, gain: 0.3 }); [0, 4, 7, 11, 14, 19, 24].forEach((s, i) => wood(ac, out, t + 0.22 + i * 0.09, 392 * 2 ** (s / 12), 0.24, 1.6)); [0, 4, 7].forEach((s) => tone(ac, out, t + 0.25, { wave: 'triangle', pitch: 196 * 2 ** (s / 12), up: 0.4, long: 2.4, gain: 0.07 })); });
  const bell = (ac, out, t, p, g) => struck(ac, out, t, { pitch: p, rings: [1, 2, 2.4, 3, 4.5], long: 2.6, gain: g, bright: 0.55 });
  def('wake-bell', (ac, out, t) => { bell(ac, out, t, 330, 0.24); bell(ac, out, t + 0.7, 330, 0.2); bell(ac, out, t + 1.4, 330, 0.15); });
  def('wake-pond', (ac, out, t) => { for (const w of [0, 0.22, 0.8, 0.98, 1.16]) { tone(ac, out, t + w, { wave: 'sawtooth', pitch: 330, to: 215, long: 0.11, gain: 0.07 }); noise(ac, out, t + w, { from: 1100, q: 5, long: 0.1, gain: 0.2 }); } });
  def('wake-round', (ac, out, t) => [0, 4, 7, 4, 9, 7, 4, 0, 2, 5, 9, 5, 12].forEach((s, i) => tone(ac, out, t + i * 0.15, { wave: 'square', pitch: 523 * 2 ** (s / 12), up: 0.01, long: 0.16, gain: 0.035 })));
  def('wake-bear', (ac, out, t) => { tone(ac, out, t, { wave: 'sawtooth', pitch: 98, to: 62, up: 0.12, long: 0.8, gain: 0.1, wobble: 0.05, rate: 19 }); noise(ac, out, t, { kind: 'lowpass', from: 480, to: 190, up: 0.1, long: 0.9, gain: 0.32 }); });
  def('wake-mill', (ac, out, t) => { for (let i = 0; i < 5; i++) { noise(ac, out, t + i * 0.4, { from: 260, to: 520, q: 1.4, up: 0.16, long: 0.24, gain: 0.24 }); wood(ac, out, t + i * 0.4, 147, 0.12, 0.12); } });
  def('wake-spring', (ac, out, t) => { noise(ac, out, t, { kind: 'bandpass', from: 500, to: 3200, q: 0.8, up: 0.5, long: 1.5, gain: 0.26 }); for (let i = 0; i < 10; i++) tone(ac, out, t + i * 0.09, { pitch: 240 + hash(i) * 300, to: 600 + hash(i) * 500, long: 0.06, gain: 0.07 }); });
  def('wake-balloon', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 380, to: 900, up: 0.4, long: 1.2, gain: 0.34 }); tone(ac, out, t + 0.2, { pitch: 196, to: 392, up: 0.5, long: 1.4, gain: 0.1 }); });
  def('wake-elder', (ac, out, t) => { [0, 7, 12, 16, 19, 23, 28].forEach((s, i) => { bell(ac, out, t + i * 0.24, 262 * 2 ** (s / 12), 0.09); tone(ac, out, t + i * 0.24, { wave: 'triangle', pitch: 131 * 2 ** (s / 12), up: 0.3, long: 3, gain: 0.05 }); }); });

  // ---- the music: an old music box; a bass, a brush and a reed join in as the hill warms up ----
  const CH = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17], [0, 4, 7, 14], [4, 7, 11, 14], [5, 9, 12, 19], [7, 12, 14, 17]], hz = (s, base = 262) => base * 2 ** (s / 12), M = { next: 0, i: 0 };
  let bus = null; S.ready((ac, buses) => { bus = ac.createGain(); bus.gain.value = 2.6; const low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 3400; const d = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); d.delayTime.value = 0.36; fb.gain.value = 0.32; wet.gain.value = 0.3; bus.connect(low); low.connect(buses.music); low.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(buses.music); });
  S.music = (a, { warm, eve, title, band }) => {
    const ac = S.ac; if (!bus || !ac || ac.state !== 'running' || S.deaf || a.hurrying) return; const beat = 60 / 88 / 2; if (M.next < ac.currentTime) M.next = ac.currentTime + 0.08; const lvl = title ? 0.6 : warm;
    while (M.next < ac.currentTime + 0.3) {
      const i = M.i++, bar = floor(i / 8), c = CH[bar % 8], s = i % 8, t = M.next, r = hash(i * 1.7 + floor(bar / 8)); M.next += beat; const rest = bar % 16 > 13 && eve < 0.5;
      if (s === 0) for (const n of c.slice(0, 3)) tone(ac, bus, t, { wave: 'triangle', pitch: hz(n, 131), up: 0.5, long: beat * 7, gain: 0.035 + eve * 0.03 });
      if (!rest && (s % 2 === 0 ? r < 0.82 : r < 0.3 + lvl * 0.25)) { const n = c[floor(hash(i * 3.1) * 4)] + (hash(i * 5.3) < 0.35 ? 12 : 0); tone(ac, bus, t, { pitch: hz(n, 523), long: 0.7, gain: 0.085 }); tone(ac, bus, t, { pitch: hz(n, 523) * 4, long: 0.12, gain: 0.016 }); }
      if (lvl > 0.1 && (s === 0 || s === 5)) tone(ac, bus, t, { wave: 'triangle', pitch: hz(c[0], 65.4) * (s === 5 ? 1.5 : 1), up: 0.01, long: 0.5, gain: 0.16 });
      if (lvl > 0.3 && s % 2 === 1) noise(ac, bus, t, { kind: 'highpass', from: 5200, up: 0.015, long: 0.05, gain: 0.022 });
      if ((lvl > 0.45 || (band && lvl > 0.3)) && bar % 4 > 1 && (s === 0 || s === 3 || s === 6)) { const n = c[(s / 3 + bar) % 4] + (s === 6 ? 2 : 0); tone(ac, bus, t, { wave: 'square', pitch: hz([0, 2, 4, 7, 9][((n % 12) + 12) % 5] + 12, 262), up: 0.05, long: beat * 2.2, gain: 0.018, wobble: 0.006, rate: 5.2 }); }
    }
  };
}
