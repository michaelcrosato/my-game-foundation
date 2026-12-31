// Voices without words, wood, iron and candle; and a waltz that gains a player with every door that opens.
import { tone, noise, struck, hissOf } from '../../shelf/synth.js';
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// how each of them sounds: how high, how round, how rough
const VOICE = { me: [255, 1.1, 0], odile: [205, 0.95, 0.2], timur: [118, 0.8, 0.35], juno: [365, 1.35, 0], rook: [92, 0.74, 0.5], teo: [172, 0.9, 0.1], hettie: [292, 1.15, 0.15], ilya: [152, 0.95, 0], emil: [212, 1.05, 0], mara: [245, 1.05, 0] };
const VOWEL = { a: [800, 1200], e: [480, 1900], i: [320, 2300], o: [480, 850], u: [340, 720], y: [330, 2000] };

export function sounds(app) {
  const S = app.sound, D = (n, f, o) => S.define(n, f, o);
  D('voice', (ac, out, t, { who = 'me', ch = 'a', i = 0, mood = 'plain', loud = 1 }) => {
    const [p0, form, rough] = VOICE[who] ?? VOICE.me, [f1, f2] = VOWEL[ch] ?? VOWEL.e, up = { happy: 1.14, laugh: 1.2, sad: 0.88, stern: 0.94, shock: 1.3, shy: 1.04, afraid: 1.22, warm: 1.02, sly: 0.97, think: 0.95 }[mood] ?? 1, p = p0 * up * (1 + Math.sin(i * 1.9) * 0.09 + Math.sin(i * 0.7) * 0.06), long = 0.075 + (loud > 1 ? 0.03 : 0);
    const o = ac.createOscillator(), g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), ga = ac.createGain(), gb = ac.createGain(); o.type = rough > 0.3 ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(p * 1.04, t); o.frequency.linearRampToValueAtTime(p * 0.95, t + long);
    a.type = b.type = 'bandpass'; a.frequency.value = f1 * form; a.Q.value = 3.2; b.frequency.value = f2 * form; b.Q.value = 5; ga.gain.value = 1.15; gb.gain.value = 1.9; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.34 * Math.min(1.4, loud), t + 0.012); g.gain.setValueAtTime(0.3 * Math.min(1.4, loud), t + long * 0.5); g.gain.exponentialRampToValueAtTime(0.0006, t + long + 0.05); o.connect(a); o.connect(b); a.connect(ga); b.connect(gb); ga.connect(g); gb.connect(g); const dry = ac.createGain(); dry.gain.value = 0.12; o.connect(dry); dry.connect(g); g.connect(out); o.start(t); o.stop(t + long + 0.08);
  }, { bus: 'voice', gap: 0.045 });
  D('foot', (ac, out, t, { pitch }) => { noise(ac, out, t, { kind: 'lowpass', from: 420 * pitch, long: 0.05, gain: 0.16 }); tone(ac, out, t, { pitch: 120 * pitch, to: 80, long: 0.04, gain: 0.1 }); }, { gap: 0.07 });
  D('slide', (ac, out, t) => { noise(ac, out, t, { from: 900, to: 1700, q: 0.7, up: 0.04, long: 0.2, gain: 0.09 }); }, { gap: 0.12 });
  D('knock', (ac, out, t) => { for (const [d, k] of [[0, 1], [0.15, 0.85], [0.3, 1.1]]) { tone(ac, out, t + d, { pitch: 210 * k, to: 130, long: 0.07, gain: 0.34 }); noise(ac, out, t + d, { from: 800, long: 0.03, gain: 0.2 }); struck(ac, out, t + d, { pitch: 340 * k, rings: [1, 1.6, 2.3], long: 0.07, gain: 0.1 }); } });
  D('locked', (ac, out, t) => { for (const d of [0, 0.11]) { noise(ac, out, t + d, { from: 2400, long: 0.04, gain: 0.14 }); tone(ac, out, t + d, { pitch: 150, long: 0.06, gain: 0.2 }); } });
  D('click', (ac, out, t) => { noise(ac, out, t, { from: 3200, long: 0.02, gain: 0.3 }); tone(ac, out, t + 0.1, { pitch: 100, long: 1.1, up: 0.2, gain: 0.13, wave: 'sawtooth', wobble: 0.02, rate: 24 }); noise(ac, out, t + 0.1, { from: 1500, to: 3200, up: 0.5, long: 0.8, gain: 0.05 }); });
  D('pop', (ac, out, t) => { noise(ac, out, t, { from: 2600, long: 0.05, gain: 0.5 }); tone(ac, out, t, { pitch: 190, to: 34, long: 0.8, gain: 0.5 }); for (let i = 0; i < 6; i++) tone(ac, out, t + 0.12 + i * 0.12, { pitch: 120 - i * 9, to: 60, long: 0.16, gain: 0.12 / (1 + i * 0.4) }); });
  D('match', (ac, out, t) => { noise(ac, out, t, { from: 3800, to: 6200, long: 0.16, gain: 0.26 }); noise(ac, out, t + 0.14, { from: 900, to: 2600, up: 0.03, long: 0.6, gain: 0.2, q: 0.6 }); });
  D('say', (ac, out, t) => { noise(ac, out, t, { from: 1900, long: 0.03, gain: 0.12 }); tone(ac, out, t, { pitch: 520, to: 620, long: 0.06, gain: 0.1 }); });
  D('turn', (ac, out, t) => { noise(ac, out, t, { from: 3400, long: 0.03, gain: 0.34, q: 2 }); }, { gap: 0.05 });
  D('word', (ac, out, t) => { [79, 83, 86].forEach((m, i) => struck(ac, out, t + i * 0.07, { pitch: hz(m), rings: [1, 2.76, 5.4], long: 0.5, gain: 0.1 })); }, { gap: 0.1 });
  D('open', (ac, out, t) => { noise(ac, out, t, { from: 1800, long: 0.04, gain: 0.26 }); tone(ac, out, t + 0.05, { pitch: 240, to: 420, long: 0.4, up: 0.06, gain: 0.05, wave: 'sawtooth', wobble: 0.05, rate: 31 }); [55, 62, 67, 71, 74].forEach((m, i) => tone(ac, out, t + 0.12 + i * 0.05, { pitch: hz(m), long: 1.1, up: 0.05, gain: 0.07 })); });
  D('come', (ac, out, t) => { [67, 71, 74, 79].forEach((m, i) => struck(ac, out, t + i * 0.09, { pitch: hz(m), rings: [1, 2, 3], long: 0.6, gain: 0.1 })); });
  D('got', (ac, out, t) => { [1, 2.7, 4.1].forEach((r, i) => tone(ac, out, t + i * 0.02, { pitch: 196 * r, long: 0.9 / (1 + i), gain: 0.16 / (1 + i) })); noise(ac, out, t, { from: 2600, long: 0.05, gain: 0.2 }); });
  D('jar', (ac, out, t) => { tone(ac, out, t, { pitch: 74, long: 0.7, up: 0.1, gain: 0.24, wave: 'sawtooth', wobble: 0.2, rate: 17 }); for (let i = 0; i < 5; i++) tone(ac, out, t + 0.2 + i * 0.11, { pitch: 300 + i * 70, to: 460 + i * 80, long: 0.06, gain: 0.08 }); });
  D('purr', (ac, out, t) => { tone(ac, out, t, { pitch: 48, long: 1.3, up: 0.15, gain: 0.26, wave: 'sawtooth', wobble: 0.3, rate: 24 }); tone(ac, out, t, { pitch: 620, to: 800, up: 0.08, long: 0.22, gain: 0.05, wave: 'triangle' }); });
  D('crank', (ac, out, t, { pitch }) => { for (let i = 0; i < 4; i++) { noise(ac, out, t + i * 0.055, { from: 1700 * pitch, long: 0.02, gain: 0.24 }); struck(ac, out, t + i * 0.055, { pitch: 310 * pitch, rings: [1, 2.76], long: 0.07, gain: 0.09 }); } tone(ac, out, t, { pitch: 70 * pitch, to: 90 * pitch, long: 0.3, up: 0.05, gain: 0.16, wave: 'triangle' }); }, { gap: 0.06 });
  D('lampturn', (ac, out, t, { pitch }) => { tone(ac, out, t, { pitch: 82 * pitch, to: 104 * pitch, up: 0.08, long: 0.5, gain: 0.2, wave: 'triangle' }); struck(ac, out, t, { pitch: 523 * pitch, rings: [1, 2.32, 4.25], long: 0.6, gain: 0.07 }); noise(ac, out, t, { from: 2100, long: 0.03, gain: 0.14 }); }, { gap: 0.06 });
  D('out', (ac, out, t) => { tone(ac, out, t, { pitch: 90, to: 44, long: 0.4, gain: 0.4 }); struck(ac, out, t + 0.12, { pitch: 880, rings: [1, 2, 2.4, 3, 4.5], long: 1.4, gain: 0.14 }); [60, 64, 67, 72].forEach((m, i) => tone(ac, out, t + 0.4 + i * 0.09, { pitch: hz(m), long: 0.7, up: 0.02, gain: 0.09, wave: 'triangle' })); });
  D('bell', (ac, out, t) => { for (const d of [0, 1.25]) struck(ac, out, t + d, { pitch: 196, rings: [1, 2, 2.4, 3, 4.5], long: 2.4, gain: 0.15, bright: 0.6 }); });
  D('sign', (ac, out, t) => { for (let i = 0; i < 5; i++) noise(ac, out, t + i * 0.07, { from: 2600 + (i % 2) * 900, long: 0.05, gain: 0.12, q: 2 }); struck(ac, out, t + 0.36, { pitch: 660, rings: [1, 2.76], long: 0.3, gain: 0.06 }); });
  D('sweep', (ac, out, t) => { noise(ac, out, t, { from: 300, to: 900, up: 0.5, long: 0.9, gain: 0.1, q: 0.6 }); }, { gap: 0.4 });
  D('lit', (ac, out, t) => { [43, 50, 55, 59, 62, 67, 71, 74, 79].forEach((m, i) => tone(ac, out, t + i * 0.07, { pitch: hz(m), long: 3, up: 0.12, gain: 0.075, wave: i < 3 ? 'triangle' : 'sine' })); });
  D('finale', (ac, out, t) => { [[0, 67], [0.3, 71], [0.6, 74], [0.9, 79], [0.9, 74], [0.9, 71], [0.9, 55], [0.9, 43]].forEach(([d, m]) => { tone(ac, out, t + d, { pitch: hz(m), long: d === 0.9 ? 2.4 : 0.5, gain: 0.11, wave: 'triangle' }); struck(ac, out, t + d, { pitch: hz(m + 12), rings: [1, 2.76], long: 0.8, gain: 0.04 }); }); });
  D('babel', (ac, out, t) => { let i = 0; for (const who of ['odile', 'timur', 'juno', 'rook', 'teo', 'hettie', 'ilya', 'emil']) for (let k = 0; k < 17; k++) { const [p, f] = VOICE[who], at = t + 0.02 + k * 0.145 + (i++ * 0.037) % 0.12; const o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = p * (1.05 + Math.sin(i * 2.3) * 0.2); b.type = 'bandpass'; b.Q.value = 2; b.frequency.value = (500 + ((i * 331) % 900)) * f; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.09, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.12); o.connect(b); b.connect(g); g.connect(out); o.start(at); o.stop(at + 0.14); } }, { bus: 'voice' });

  // the waltz: bass on one, chords on two and three, a tune over it
  const CH = { G: [43, [59, 62, 67]], D7: [38, [60, 62, 66]], Em: [40, [59, 64, 67]], C: [36, [60, 64, 67]], Am: [45, [60, 64, 69]], B7: [35, [57, 63, 66]], Cm: [36, [60, 63, 67]] };
  const BARS = ['G', 'G', 'Em', 'Em', 'C', 'Cm', 'G', 'D7', 'G', 'B7', 'Em', 'C', 'Am', 'D7', 'G', 'G'];
  const TUNE = [[74, 0, 2], [71, 2, 1], [67, 3, 2], [71, 5, 1], [76, 6, 2], [74, 8, 1], [71, 9, 3], [72, 12, 1], [76, 13, 1], [79, 14, 1], [75, 15, 2], [72, 17, 1], [74, 18, 2], [71, 20, 1], [69, 21, 3], [74, 24, 2], [71, 26, 1], [78, 27, 2], [75, 29, 1], [79, 30, 2], [76, 32, 1], [72, 33, 3], [71, 36, 1], [72, 37, 1], [76, 38, 1], [74, 39, 1], [69, 40, 1], [66, 41, 1], [67, 42, 5]];
  let next = 0, beat = 0, wind = null, band = null;
  const M = (ac, out, t, f, o) => f(ac, out, t, o);
  app.music = (w, title) => {
    const ac = S.ac; if (!ac || ac.state !== 'running' || S.deaf || app.hurrying) return; const bus = (band ??= (() => { const g = ac.createGain(); g.gain.value = 3.4; g.connect(S.buses.music); return g; })()), now = ac.currentTime, len = 0.43;
    if (!wind) { wind = ac.createGain(); wind.gain.value = 0; const b = ac.createBufferSource(), f = ac.createBiquadFilter(), l = ac.createOscillator(), lg = ac.createGain(); b.buffer = hissOf(ac); b.loop = true; f.type = 'bandpass'; f.frequency.value = 330; f.Q.value = 0.7; l.frequency.value = 0.11; lg.gain.value = 130; l.connect(lg); lg.connect(f.frequency); b.connect(f); f.connect(wind); wind.connect(bus); b.start(); l.start(); }
    wind.gain.setTargetAtTime(w.phase === 'kettle' ? 0.0 : 0.035, now, 0.6); if (next < now - 1) { next = now + 0.1; beat = Math.ceil(beat / 48) * 48 % 48; }
    const f = w.flags, on = (k) => title || !!w.open[k], quiet = w.talk ? 0.5 : 1, end = ['beam', 'lit', 'dawn', 'door', 'end'].includes(w.phase);
    while (next < now + 0.22) {
      const bar = Math.floor(beat / 3) % 16, q = beat % 3, [bass, chord] = CH[BARS[bar]], t = next, k = quiet;
      if (w.phase === 'kettle' || w.phase === 'dark') { next += len; beat = 0; continue; }
      if (on('teo') || end) { if (q === 0) tone(ac, bus, t, { pitch: hz(bass), long: 0.9, gain: 0.15 * k, wave: 'triangle' }); else for (const m of chord) tone(ac, bus, t + (q === 2 ? 0.012 : 0), { pitch: hz(m), long: 0.32, gain: 0.04 * k, wave: 'triangle' }); }
      else if (q === 0) tone(ac, bus, t, { pitch: hz(bass + 12), long: 1.1, up: 0.12, gain: 0.03 * k });
      const n = TUNE.find(([, b]) => b === beat % 48); if (n) { const [m, , l] = n; if (on('teo') || end) { for (const [r, g] of [[1, 0.1], [2, 0.03], [3, 0.014]]) tone(ac, bus, t, { pitch: hz(m) * r, long: l * len * 0.95, gain: g * k, up: 0.004 }); if (f.pair || title || end) tone(ac, bus, t, { pitch: hz(m - 12), long: l * len, up: 0.05, gain: 0.035 * k, wave: 'triangle' }); } else tone(ac, bus, t, { pitch: hz(m - 12), long: l * len * 1.1, up: 0.03, gain: 0.05 * k }); if (on('juno')) struck(ac, bus, t, { pitch: hz(m + 12), rings: [1, 2.76], long: 0.5, gain: 0.035 * k }); if (on('ilya') && Math.floor(beat / 48) % 2) tone(ac, bus, t, { pitch: hz(m + 12), long: l * len * 0.8, up: 0.06, gain: 0.022 * k, wobble: 0.012, rate: 5.5 }); }
      if (on('hettie')) for (const d of [0, 0.5]) noise(ac, bus, t + d * len, { from: 5200, long: 0.018, gain: (q === 0 && !d ? 0.05 : 0.025) * k, q: 2 }); if (on('bakery') && q === 0) { tone(ac, bus, t, { pitch: 92, to: 50, long: 0.13, gain: 0.13 * k }); } if (on('rook')) { if (q === 0) for (const m of [chord[0] - 12, chord[2] - 12]) tone(ac, bus, t, { pitch: hz(m), long: len * 2.4, up: 0.22, gain: 0.03 * k, wave: 'sawtooth', wobble: 0.004, rate: 5 }); } if (on('lodge') && q === 2 && bar % 2) for (const m of [96, 100]) struck(ac, bus, t, { pitch: hz(m), rings: [1, 2.3], long: 0.14, gain: 0.011 * k }); void M;
      next += len; beat = (beat + 1) % 96;
    }
  };
}
