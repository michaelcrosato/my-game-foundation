// The shop's sounds: tin, glass, card, cabbage, a wheel that squeaks, and the till's beep, a step higher for each thing
// in the same roll. Behind them, the lazy bossa that every supermarket plays, which wakes up as the roll gets long.
import { tone, noise, struck, air } from '../../shelf/synth.js';
import { Band } from '../../shelf/band.js';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], note = (n) => 2 ** (n / 12);
export const heard = {
  hit: (e) => ({ as: ({ tin: 'tin', basket: 'tin', cart: 'cart', jar: 'glass', ice: 'glass', box: 'card', pack: 'card', loaf: 'soft', cake: 'soft', sack: 'soft', cabbage: 'veg', orange: 'veg', melon: 'veg', fish: 'wet', crab: 'wet', block: 'wood', ball: 'ball', drum: 'drum', pot: 'pot', gnome: 'pot', letter: 'wood', shopper: 'oof' })[e.k] ?? 'soft', gain: Math.min(0.9, 0.3 + e.v * 0.035), pitch: 0.9 + ((e.n * 37) % 10) * 0.022, n: e.n }),
  notch: (e) => ({ as: 'notch', pitch: 0.8 + e.n * 0.07 }), drum: null, knock: (e) => ({ as: 'tap', gain: Math.min(0.9, e.v * 0.05), pitch: 0.8 + (e.v % 1) * 0.5 }), gift: 'gift', lucky: 'gift', bump: (e) => ({ as: e.soft ? 'boing' : 'bump', gain: Math.min(0.9, 0.2 + e.v * 0.045) }), push: (e) => ({ as: 'push', gain: 0.4 + e.p * 0.5, pitch: 0.8 + e.p * 0.4 }),
  got: 'got', open: 'doors', take: 'take', meet: 'meet', cola: 'cola', fizz: (e) => ({ as: 'fizz', pitch: 0.8 + e.n * 0.22, gain: 0.7 + e.n * 0.2 }), puff: (e) => ({ as: e.hot ? 'boom' : 'flour' }), pop: 'pop', rocket: 'whizz', bang: 'bang', bomb: 'splat', land: 'thump', beat: 'thud', steam: null, peas: 'peas', cat: 'miaow', peck: 'peck', hatch: 'hatch', fling: 'pop', again: 'push', up: 'whoosh', room: 'bell', settled: (e) => (e.chain >= 5 ? { as: 'bank', gain: 0.7 } : null), won: 'won', shut: 'shut',
};
export function sounds(app) {
  const s = app.sound, d = (n, f, o) => s.define(n, f, o);
  const beep = (ac, out, t, n) => { const p = 660 * note(SCALE[Math.min(10, Math.floor((n - 1) / 2) % 11)] + Math.min(1, Math.floor(n / 22)) * 5); tone(ac, out, t + 0.012, { wave: 'square', pitch: p, long: 0.055, gain: 0.045 }); tone(ac, out, t + 0.012, { pitch: p, long: 0.09, gain: 0.13 }); };
  d('tin', (ac, o, t, e) => { struck(ac, o, t, { pitch: 620 * e.pitch, rings: [1, 1.51, 2.32, 3.7], long: 0.22, gain: 0.2, bright: 0.62 }); noise(ac, o, t, { from: 5200, q: 0.8, long: 0.03, gain: 0.22 }); beep(ac, o, t, e.n); });
  d('glass', (ac, o, t, e) => { struck(ac, o, t, { pitch: 1500 * e.pitch, rings: [1, 2.32, 4.25], long: 0.28, gain: 0.15 }); noise(ac, o, t, { from: 7000, long: 0.05, gain: 0.16 }); beep(ac, o, t, e.n); });
  d('card', (ac, o, t, e) => { noise(ac, o, t, { from: 900 * e.pitch, to: 420, q: 0.9, long: 0.07, gain: 0.55 }); tone(ac, o, t, { wave: 'triangle', pitch: 210 * e.pitch, to: 120, long: 0.06, gain: 0.24 }); beep(ac, o, t, e.n); });
  d('soft', (ac, o, t, e) => { noise(ac, o, t, { from: 420 * e.pitch, to: 200, q: 0.7, long: 0.11, gain: 0.6 }); tone(ac, o, t, { pitch: 130 * e.pitch, to: 70, long: 0.1, gain: 0.35 }); beep(ac, o, t, e.n); });
  d('veg', (ac, o, t, e) => { tone(ac, o, t, { pitch: 260 * e.pitch, to: 120, long: 0.1, gain: 0.4 }); noise(ac, o, t, { from: 1800, to: 700, long: 0.05, gain: 0.32 }); beep(ac, o, t, e.n); });
  d('wet', (ac, o, t, e) => { tone(ac, o, t, { pitch: 300 * e.pitch, to: 640, long: 0.07, gain: 0.24 }); noise(ac, o, t, { from: 1500, to: 500, q: 2, long: 0.1, gain: 0.45 }); beep(ac, o, t, e.n); });
  d('wood', (ac, o, t, e) => { struck(ac, o, t, { pitch: 380 * e.pitch, rings: [1, 2.76, 5.4], long: 0.13, gain: 0.32 }); noise(ac, o, t, { from: 2400, long: 0.02, gain: 0.25 }); beep(ac, o, t, e.n); });
  d('ball', (ac, o, t, e) => { tone(ac, o, t, { pitch: 190 * e.pitch, to: 420, long: 0.12, gain: 0.35 }); beep(ac, o, t, e.n); });
  d('drum', (ac, o, t, e) => { struck(ac, o, t, { pitch: 118, rings: [1, 1.59, 2.14, 2.3], long: 0.4, gain: 0.55, bright: 0.6 }); noise(ac, o, t, { from: 1800, long: 0.05, gain: 0.25 }); beep(ac, o, t, e.n ?? 1); });
  d('pot', (ac, o, t, e) => { struck(ac, o, t, { pitch: 440 * e.pitch, rings: [1, 1.83, 3.1], long: 0.12, gain: 0.3 }); noise(ac, o, t, { from: 2600, to: 1100, long: 0.11, gain: 0.35 }); beep(ac, o, t, e.n); });
  d('cart', (ac, o, t, e) => { for (let i = 0; i < 4; i++) struck(ac, o, t + i * 0.023, { pitch: (900 + i * 310) * e.pitch, rings: [1, 1.7, 2.9], long: 0.16, gain: 0.13 }); noise(ac, o, t, { from: 3300, long: 0.12, gain: 0.25 }); beep(ac, o, t, e.n); });
  d('oof', (ac, o, t, e) => { tone(ac, o, t, { wave: 'sawtooth', pitch: 330 * e.pitch, to: 210, long: 0.14, gain: 0.07 }); tone(ac, o, t, { pitch: 340 * e.pitch, to: 205, long: 0.16, gain: 0.28, wobble: 0.04, rate: 22 }); beep(ac, o, t, e.n); });
  d('notch', (ac, o, t, e) => { struck(ac, o, t, { pitch: 900 * e.pitch, rings: [1, 2.1], long: 0.04, gain: 0.36 }); noise(ac, o, t, { from: 2600, long: 0.014, gain: 0.34 }); }, { gap: 0.02 });
  d('tap', (ac, o, t, e) => { noise(ac, o, t, { from: 1700 * e.pitch, long: 0.03, gain: 0.7 }); tone(ac, o, t, { pitch: 330 * e.pitch, to: 200, long: 0.03, gain: 0.35 }); });
  d('push', (ac, o, t, e) => { noise(ac, o, t, { from: 500 * e.pitch, to: 2400, q: 0.8, up: 0.01, long: 0.22, gain: 0.34 }); tone(ac, o, t, { pitch: 90 * e.pitch, to: 180, long: 0.14, gain: 0.4 }); for (let i = 0; i < 3; i++) struck(ac, o, t + i * 0.03, { pitch: 1300 + i * 270, rings: [1, 1.7], long: 0.07, gain: 0.06 }); });
  d('bump', (ac, o, t) => { tone(ac, o, t, { pitch: 150, to: 58, long: 0.15, gain: 0.6 }); noise(ac, o, t, { from: 700, to: 250, long: 0.08, gain: 0.45 }); struck(ac, o, t + 0.01, { pitch: 780, rings: [1, 1.51, 2.6], long: 0.14, gain: 0.08 }); });
  d('boing', (ac, o, t) => tone(ac, o, t, { pitch: 120, to: 320, long: 0.24, gain: 0.5, wobble: 0.1, rate: 26 }));
  d('sure', (ac, o, t) => [0, 7].forEach((n, i) => struck(ac, o, t + i * 0.05, { pitch: 1174 * note(n), rings: [1, 2, 3.01], long: 0.16, gain: 0.12 })), { gap: 0.12 });
  d('gift', (ac, o, t) => [0, 7, 12].forEach((n, i) => struck(ac, o, t + i * 0.06, { pitch: 880 * note(n), rings: [1, 2, 3.01], long: 0.35, gain: 0.17 })));
  d('got', (ac, o, t) => [0, 4, 7, 12, 16].forEach((n, i) => { struck(ac, o, t + i * 0.055, { pitch: 523 * note(n), rings: [1, 2, 4.1], long: 0.5, gain: 0.17 }); }));
  d('doors', (ac, o, t) => { noise(ac, o, t + 0.15, { from: 700, to: 1800, up: 0.09, long: 0.35, gain: 0.16 }); [12, 7].forEach((n, i) => tone(ac, o, t + 0.28 + i * 0.16, { pitch: 523 * note(n), long: 0.3, gain: 0.12 })); });
  d('take', (ac, o, t) => { [0, 5, 9].forEach((n, i) => tone(ac, o, t + i * 0.045, { wave: 'triangle', pitch: 587 * note(n), long: 0.14, gain: 0.2 })); struck(ac, o, t, { pitch: 1250, rings: [1, 1.7, 2.9], long: 0.18, gain: 0.1 }); });
  d('meet', (ac, o, t) => [0, 3, 6, 9, 12, 15].forEach((n, i) => tone(ac, o, t + i * 0.05, { wave: 'triangle', pitch: 440 * note(n), long: 0.25, gain: 0.15, wobble: 0.01 })));
  d('cola', (ac, o, t) => { noise(ac, o, t, { from: 900, to: 4200, q: 0.6, long: 0.7, gain: 0.6 }); tone(ac, o, t, { pitch: 90, to: 46, long: 0.3, gain: 0.6 }); });
  d('fizz', (ac, o, t, e) => noise(ac, o, t, { from: 5200 * e.pitch, to: 7000 * e.pitch, q: 1.4, up: 0.03, long: 0.28, gain: 0.14 }));
  d('flour', (ac, o, t) => { noise(ac, o, t, { kind: 'lowpass', from: 1500, to: 280, long: 0.35, gain: 0.6 }); tone(ac, o, t, { pitch: 95, to: 50, long: 0.16, gain: 0.4 }); });
  d('boom', (ac, o, t) => { tone(ac, o, t, { pitch: 110, to: 32, long: 0.6, gain: 0.9 }); noise(ac, o, t, { kind: 'lowpass', from: 3600, to: 180, long: 0.75, gain: 0.85 }); });
  d('pop', (ac, o, t) => { for (let i = 0; i < 4; i++) tone(ac, o, t + i * 0.022 + (i % 2) * 0.008, { pitch: 420 + i * 160, to: 1100 + i * 90, long: 0.04, gain: 0.24 }); });
  d('whizz', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 600, to: 2300, long: 0.42, gain: 0.1, wobble: 0.03, rate: 30 }); noise(ac, o, t, { from: 1800, to: 5200, long: 0.42, gain: 0.16 }); });
  d('bang', (ac, o, t) => { noise(ac, o, t, { kind: 'lowpass', from: 5200, to: 500, long: 0.35, gain: 0.6 }); tone(ac, o, t, { pitch: 170, to: 52, long: 0.22, gain: 0.6 }); for (let i = 0; i < 5; i++) noise(ac, o, t + 0.12 + i * 0.05, { from: 6200, long: 0.03, gain: 0.12 }); });
  d('splat', (ac, o, t) => { noise(ac, o, t, { from: 2600, to: 420, q: 1.8, long: 0.24, gain: 0.8 }); tone(ac, o, t + 0.01, { pitch: 210, to: 520, long: 0.09, gain: 0.3 }); });
  d('thump', (ac, o, t) => { tone(ac, o, t, { pitch: 130, to: 42, long: 0.24, gain: 0.8 }); noise(ac, o, t, { kind: 'lowpass', from: 1200, to: 200, long: 0.2, gain: 0.45 }); });
  d('thud', (ac, o, t) => { tone(ac, o, t, { pitch: 140, to: 48, long: 0.14, gain: 0.55 }); noise(ac, o, t + 0.23, { from: 7500, long: 0.03, gain: 0.1 }); });
  d('peas', (ac, o, t) => { for (let i = 0; i < 9; i++) tone(ac, o, t + i * 0.024, { pitch: 900 + ((i * 7) % 5) * 130, to: 600, long: 0.03, gain: 0.12 }); });
  d('miaow', (ac, o, t) => { tone(ac, o, t, { wave: 'sawtooth', pitch: 560, to: 940, up: 0.05, long: 0.12, gain: 0.06 }); tone(ac, o, t + 0.13, { wave: 'sawtooth', pitch: 940, to: 480, up: 0.02, long: 0.22, gain: 0.06, wobble: 0.02 }); });
  d('peck', (ac, o, t) => struck(ac, o, t, { pitch: 1250, rings: [1, 2.6], long: 0.04, gain: 0.2 }));
  d('hatch', (ac, o, t) => { noise(ac, o, t, { from: 3400, long: 0.08, gain: 0.3 }); [0, 1, 2].forEach((i) => tone(ac, o, t + 0.14 + i * 0.12, { wave: 'triangle', pitch: 760, to: 1180, long: 0.07, gain: 0.18 })); });
  d('whoosh', (ac, o, t) => noise(ac, o, t, { from: 400, to: 1700, up: 0.12, long: 0.45, gain: 0.26 }));
  d('bell', (ac, o, t) => [9, 5].forEach((n, i) => struck(ac, o, t + i * 0.22, { pitch: 659 * note(n), rings: [1, 2, 3.02, 4.1], long: 0.7, gain: 0.14 })));
  d('bank', (ac, o, t) => { noise(ac, o, t, { from: 3800, long: 0.05, gain: 0.22 }); struck(ac, o, t + 0.06, { pitch: 1568, rings: [1, 2.01, 3.02], long: 0.5, gain: 0.16 }); struck(ac, o, t + 0.12, { pitch: 2093, rings: [1, 2.01], long: 0.5, gain: 0.12 }); });
  d('till', (ac, o, t, e) => { tone(ac, o, t, { wave: 'square', pitch: 1180 * e.pitch, long: 0.05, gain: 0.05 }); noise(ac, o, t, { from: 2600, long: 0.05, gain: 0.12 }); });
  d('click', (ac, o, t) => { tone(ac, o, t, { pitch: 520, to: 760, long: 0.05, gain: 0.2 }); noise(ac, o, t, { from: 2800, long: 0.02, gain: 0.2 }); });
  d('won', (ac, o, t) => [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, i) => { struck(ac, o, t + i * 0.1, { pitch: 523 * note(n), rings: [1, 2, 3], long: 0.6, gain: 0.18 }); }));
  d('shut', (ac, o, t) => { [7, 4, 0].forEach((n, i) => struck(ac, o, t + i * 0.28, { pitch: 392 * note(n), rings: [1, 2, 3.02], long: 0.9, gain: 0.16 })); tone(ac, o, t + 0.9, { pitch: 90, to: 60, long: 0.3, gain: 0.35 }); });
  s.steady('roll', (ac, out, t) => air(ac, out, t, { from: 300, q: 0.7 }));
  s.steady('wheel', (ac, out, t) => {                        // the bad wheel: a squeak each time round
    const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), m = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = 1500; l.type = 'sawtooth'; l.frequency.value = 4; m.gain.value = 260; g.gain.value = 0.0; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 3;
    const am = ac.createGain(); am.gain.value = 0.5; l.connect(m); m.connect(o.frequency); l.connect(am); am.connect(g.gain); o.connect(g); g.connect(f); f.connect(out); o.start(t); l.start(t);
    return (v, now) => { l.frequency.setTargetAtTime(1.5 + v.v * 0.8, now, 0.05); o.frequency.setTargetAtTime(1250 + v.v * 34, now, 0.05); };
  });

  // ---- the music: eight bars of nothing much, on a small organ ----
  const CH = [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17], [0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], TUNE = [16, null, null, 14, null, 11, null, null, 12, null, 14, null, 16, null, null, null, 14, null, null, 12, null, 9, null, null, 11, null, null, 12, 14, null, null, null, 16, null, null, 19, null, 16, null, null, 17, null, 16, null, 14, null, 12, null, 14, null, null, 17, null, 14, null, 12, 11, null, 9, null, 11, null, null, null];
  let wake = 0;
  const organ = (ac, out, t, n, long, gain) => { tone(ac, out, t, { pitch: 261.6 * note(n), up: 0.012, long, gain }); tone(ac, out, t, { pitch: 523.2 * note(n), up: 0.012, long, gain: gain * 0.35 }); tone(ac, out, t, { pitch: 784.9 * note(n), up: 0.012, long, gain: gain * 0.12 }); };
  const band = new Band({ bpm: 122, per: 2, play(step, t, ac, out) {
    const bar = Math.floor(step / 8) % 8, at = step % 8, ch = CH[bar];
    if (at === 0 || at === 3 || at === 4 || at === 7) tone(ac, out, t, { wave: 'triangle', pitch: 65.4 * note(at === 4 || at === 7 ? ch[2] % 12 : ch[0] % 12), long: 0.26, gain: 0.38 });
    if (at === 1 || at === 4 || at === 6) for (const n of ch.slice(1)) organ(ac, out, t, n - 12, 0.13, 0.07);
    noise(ac, out, t, { from: 7800, q: 1.2, long: at % 2 ? 0.03 : 0.05, gain: at % 2 ? 0.035 : 0.055 }); if (at === 3 || at === 6) struck(ac, out, t, { pitch: 1700, rings: [1, 2.7], long: 0.04, gain: 0.05 });
    const n = TUNE[step % 64]; if (n !== null && (Math.floor(step / 64) % 2 === 0 || wake > 0.3)) organ(ac, out, t, n, 0.24, 0.115 + wake * 0.035);
    if (wake > 0.25) { if (at % 4 === 2) noise(ac, out, t, { from: 1900, q: 0.8, long: 0.09, gain: 0.13 * wake + 0.05 }); if (at % 4 === 0) tone(ac, out, t, { pitch: 120, to: 48, long: 0.12, gain: 0.3 * wake }); if (n === null && at % 2) organ(ac, out, t, ch[(step >> 1) % 4] + 12, 0.08, 0.05 * wake); }
  } });
  s.ready((ac, buses) => band.start(ac, buses.music));
  app.music = (w, dt) => { wake += ((w.still ? 0 : Math.min(1, w.chain / 26)) - wake) * Math.min(1, dt * 2); band.bpm = 122 + wake * 22; band.tick(); };
}
