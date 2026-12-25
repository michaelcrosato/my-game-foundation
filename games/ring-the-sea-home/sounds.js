// Air, feathers, bells and a plucked tune. All of it made here.
import { tone, noise, struck, air } from '../../shelf/synth.js';

// a sunny scale, low to high: the peal climbs it, and the tune is made of it
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28], ROOT = 293.66, note = (k) => ROOT * 2 ** (STEPS[Math.min(STEPS.length - 1, Math.max(0, k))] / 12);
export function makeSounds(app) {
  const S = app.sound;
  S.define('bell', (ac, out, t, { peal = 1, close = 0.5, left = 1, power = 0, wave = 0 }) => { if (!wave) { noise(ac, out, t, { kind: 'lowpass', from: 420, to: 1500 + 1500 * power, q: 0.3, up: 0.05 + 0.1 * power, long: 0.7 + 1.5 * power, gain: 0.16 + 0.42 * power }); tone(ac, out, t, { pitch: 82, to: 38, long: 0.3 + 0.35 * power, gain: 0.16 + 0.3 * power }); } const p = note(Math.min(12, peal - 1)); struck(ac, out, t, { pitch: p / 2, rings: [1, 2, 2.4, 3, 4.5, 5.33], long: 3.4, gain: 0.2 + 0.08 * close, bright: 0.72 }); struck(ac, out, t + 0.004, { pitch: p, rings: [1, 2.76, 5.4], long: 0.5, gain: 0.09, bright: 0.6 }); noise(ac, out, t, { from: 5200, to: 2600, long: 0.03, gain: 0.12 }); if (!left) for (let i = 0; i < 7; i++) struck(ac, out, t + 0.35 + i * 0.13, { pitch: note(12 - i) / (i % 2 ? 2 : 1), rings: [1, 2, 2.4, 3], long: 2.6, gain: 0.09, bright: 0.6 }); }, { gap: 0.05 });
  S.define('fold', (ac, out, t) => { noise(ac, out, t, { from: 1500, to: 500, q: 0.8, up: 0.02, long: 0.14, gain: 0.16 }); tone(ac, out, t, { pitch: 210, to: 120, long: 0.09, gain: 0.05 }); });
  S.define('open', (ac, out, t, { power = 0.5 }) => { noise(ac, out, t, { from: 380, to: 1500 + 900 * power, q: 0.7, up: 0.03, long: 0.24 + 0.3 * power, gain: 0.14 + 0.32 * power }); tone(ac, out, t, { pitch: 92, to: 52, long: 0.16, gain: 0.1 + 0.28 * power }); });
  S.define('skip', (ac, out, t, { power = 0.5, wet }) => { noise(ac, out, t, { from: wet ? 1300 : 700, to: wet ? 3600 : 400, q: 0.6, up: 0.004, long: 0.16 + 0.24 * power, gain: 0.16 + 0.2 * power }); tone(ac, out, t, { pitch: 190 + 160 * power, to: 80, long: 0.09, gain: 0.14 }); }, { gap: 0.09 });
  S.define('near', (ac, out, t, { gap = 2 }) => noise(ac, out, t, { from: 900, to: 260, q: 1.4, up: 0.035, long: 0.17, gain: 0.62 * (1 - gap / 4.4) + 0.1 }), { gap: 0.05 });
  // her tricks climb a little scale of glass as the water gathers; the last note says it is all there
  S.define('trick', (ac, out, t, { tow = 0.3, kind }) => { const k = 4 + Math.round(tow * 7); [0, 2].concat(kind === 'low' || kind === 'whip' ? [4] : []).forEach((q, i) => struck(ac, out, t + i * 0.055, { pitch: note(Math.min(12, k + q)), rings: [1, 2.01, 3.9], long: 0.3, gain: 0.075, bright: 0.5 })); noise(ac, out, t, { from: 1200, to: 3400, q: 1.6, up: 0.03, long: 0.16, gain: 0.07 }); }, { gap: 0.12 });
  S.define('full', (ac, out, t) => { [5, 7, 9, 12].forEach((k, i) => struck(ac, out, t + i * 0.06, { pitch: note(k), rings: [1, 2, 3.01], long: 1.1, gain: 0.085, bright: 0.6 })); noise(ac, out, t, { from: 900, to: 5000, q: 0.8, up: 0.18, long: 0.5, gain: 0.12 }); }, { gap: 0.5 });
  S.define('bump', (ac, out, t) => { struck(ac, out, t, { pitch: 128, rings: [1, 1.59, 2.3], long: 0.3, gain: 0.4 }); noise(ac, out, t, { from: 700, to: 200, long: 0.2, gain: 0.26 }); for (let i = 0; i < 4; i++) noise(ac, out, t + 0.07 + i * 0.07, { from: 1900, long: 0.04, gain: 0.08 }); });
  S.define('scrape', (ac, out, t) => noise(ac, out, t, { from: 2400, to: 1300, q: 2, long: 0.12, gain: 0.13 }), { gap: 0.12 });
  S.define('lift', (ac, out, t) => { noise(ac, out, t, { from: 300, to: 1100, q: 1.2, up: 0.3, long: 0.6, gain: 0.16 }); tone(ac, out, t, { pitch: note(3) / 2, to: note(5) / 2, up: 0.25, long: 0.6, gain: 0.05 }); }, { gap: 1 });
  S.define('float', (ac, out, t) => { [0, 4, 7, 11].forEach((k, i) => struck(ac, out, t + i * 0.07, { pitch: note(5) * 2 ** (k / 12), rings: [1, 2.32, 4.25, 6.63], long: 0.8, gain: 0.1 })); });
  S.define('home', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 160, to: 1400, q: 0.3, up: 1.9, long: 3.6, gain: 0.6 }); for (let i = 0; i < 9; i++) struck(ac, out, t + 0.2 + i * 0.31, { pitch: note([5, 3, 4, 1, 0, 3, 5, 7, 10][i]) / 2, rings: [1, 2, 2.4, 3, 4.5], long: 3, gain: 0.13, bright: 0.65 }); });
  S.define('lost', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 200, to: 700, q: 0.3, up: 1, long: 2.4, gain: 0.5 }); [4, 2, 1, 0].forEach((k, i) => struck(ac, out, t + 0.2 + i * 0.4, { pitch: note(k) / 2, rings: [1, 2, 2.4, 3], long: 2.4, gain: 0.12 })); });
  S.define('move', (ac, out, t) => struck(ac, out, t, { pitch: note(5), rings: [1, 2.76], long: 0.12, gain: 0.06 }));
  S.define('pick', (ac, out, t) => struck(ac, out, t, { pitch: note(3), rings: [1, 2, 2.4, 3], long: 0.9, gain: 0.14 }));
  S.steady('wind', (ac, out, t) => air(ac, out, t, { from: 500, q: 0.7 })); S.steady('skim', (ac, out, t) => air(ac, out, t, { from: 2600, q: 0.9 })); S.steady('tow', (ac, out, t) => air(ac, out, t, { from: 900, q: 3.5 })); S.steady('sea', (ac, out, t) => air(ac, out, t, { kind: 'lowpass', from: 300, q: 0.2 }));
  // the tune: plucks on a grid, written a little ahead of time
  const M = { bar: 0, at: 0, step: 0, level: 0, calm: 1 };
  const CHORDS = [[0, 2, 3], [4, 6, 7], [3, 5, 6], [1, 3, 4]], RUN = [0, 3, 5, 3, 6, 5, 3, 2, 0, 3, 5, 7, 6, 5, 2, 3];
  const pluck = (ac, out, t, p, g, long = 0.5) => { tone(ac, out, t, { wave: 'triangle', pitch: p, long, gain: g, up: 0.003 }); tone(ac, out, t, { pitch: p * 2, long: long * 0.4, gain: g * 0.4, up: 0.002 }); };
  return {
    /** Every frame: how far the bells have got (0 to 1), and whether anyone is flying. */
    tune(part, flying, night) {
      const ac = S.ac; if (!ac || ac.state !== 'running') return; const out = S.buses.music, beat = 60 / (flying ? 126 : 84) / 2; if (M.at < ac.currentTime) M.at = ac.currentTime + 0.05;
      while (M.at < ac.currentTime + 0.14) {
        const s = M.step % 16, c = CHORDS[Math.floor(M.step / 16) % 4], t = M.at, sw = s % 2 ? beat * 0.12 : 0, low = night ? 0.5 : 1;
        if (s % 8 === 0) tone(ac, out, t, { pitch: note(c[0]) / 4, long: beat * 6, gain: 0.13, up: 0.012 });
        if (!flying ? s % 4 === 0 : s % 2 === 0 || part > 0.25) pluck(ac, out, t + sw, note(c[RUN[s] % 3] + (RUN[s] > 4 ? 3 : 0)) * low, flying ? 0.052 : 0.04, 0.45);
        if (flying && part > 0.12 && (s === 0 || s === 6 || s === 10)) tone(ac, out, t, { pitch: 120, to: 46, long: 0.11, gain: 0.19 });
        if (flying && part > 0.36 && s % 4 === 2) noise(ac, out, t, { kind: 'highpass', from: 7000, long: 0.035, gain: 0.035 });
        if (flying && part > 0.55 && (s === 4 || s === 12)) noise(ac, out, t, { from: 1900, q: 0.8, long: 0.09, gain: 0.07 });
        if (part > 0.7 && s % 4 === 1) pluck(ac, out, t + sw, note(c[(s >> 2) % 3] + 5) * low, 0.03, 0.7);
        M.step++; M.at += beat;
      }
    },
  };
}
