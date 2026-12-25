// Sounds made of straw, string and tin: stalks are plucked gut, ears are dry rustle, the machine is a big slow engine with a rattle.
import { tone, noise, struck, air } from '../../shelf/synth.js';
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], step = (n) => 2 ** (SCALE[Math.max(0, Math.min(SCALE.length - 1, n))] / 12);
const pluck = (ac, out, t, pitch, gain = 0.3, long = 0.5) => { tone(ac, out, t, { wave: 'triangle', pitch, up: 0.002, long, gain }); tone(ac, out, t, { wave: 'sawtooth', pitch: pitch * 2.01, up: 0.001, long: long * 0.3, gain: gain * 0.18 }); noise(ac, out, t, { from: pitch * 6, long: 0.03, gain: gain * 0.4 }); };
export function sounds(S) {
  S.define('fling', (ac, out, t, { power = 0.5, chain = 0 }) => { const p = 98 * step(chain) * (0.9 + power * 0.25); tone(ac, out, t, { wave: 'triangle', pitch: p * 1.9, to: p, up: 0.002, long: 0.3, gain: 0.34, wobble: 0.05, rate: 34 }); noise(ac, out, t, { from: 900, to: 3600, q: 0.8, up: 0.03, long: 0.22 + power * 0.2, gain: 0.12 + power * 0.14 }); });
  S.define('catch', (ac, out, t, { clean = true, chain = 0 }) => { noise(ac, out, t, { from: 4200, to: 2200, q: 0.6, long: 0.12, gain: 0.2 }); if (clean) pluck(ac, out, t, 293.7 * step(chain), 0.3, 0.55); else tone(ac, out, t, { wave: 'triangle', pitch: 146, to: 110, long: 0.14, gain: 0.24 }); if (chain > 2) pluck(ac, out, t + 0.06, 293.7 * step(chain + 2), 0.18, 0.5); });
  S.define('bug', (ac, out, t, { n = 1 }) => { const p = 587 * step(n % 8); struck(ac, out, t, { pitch: p, rings: [1, 2.76, 5.4], long: 0.35, gain: 0.16 }); struck(ac, out, t + 0.07, { pitch: p * 1.5, rings: [1, 2.76], long: 0.45, gain: 0.14 }); });
  S.define('tug', (ac, out, t) => noise(ac, out, t, { from: 3000, to: 1500, long: 0.12, gain: 0.16 }));
  S.define('up', (ac, out, t) => tone(ac, out, t, { wave: 'triangle', pitch: 220, to: 294, long: 0.08, gain: 0.14 }));
  S.define('climb', (ac, out, t) => { for (let i = 0; i < 4; i++) noise(ac, out, t + i * 0.07, { from: 2200 + i * 300, long: 0.03, gain: 0.1 }); });
  S.define('thud', (ac, out, t, { power = 6 }) => { tone(ac, out, t, { pitch: 120, to: 46, long: 0.18, gain: 0.4 }); noise(ac, out, t, { kind: 'lowpass', from: 700, long: 0.14, gain: 0.2 + power * 0.008 }); });
  S.define('petals', (ac, out, t) => { noise(ac, out, t, { from: 1800, to: 5200, q: 0.5, long: 0.3, gain: 0.13 }); tone(ac, out, t, { pitch: 520, to: 780, long: 0.1, gain: 0.1 }); });
  S.define('pluck', (ac, out, t) => { tone(ac, out, t, { pitch: 300, to: 900, long: 0.07, gain: 0.2 }); noise(ac, out, t, { from: 5200, q: 0.4, up: 0.02, long: 0.4, gain: 0.08 }); });
  S.define('open', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 500, to: 1500, up: 0.05, long: 0.25, gain: 0.3 }); tone(ac, out, t, { pitch: 392, to: 440, up: 0.05, long: 0.5, gain: 0.1 }); });
  S.define('sag', (ac, out, t) => tone(ac, out, t, { wave: 'triangle', pitch: 330, to: 130, up: 0.02, long: 0.7, gain: 0.16, wobble: 0.03, rate: 12 }));
  S.define('snap', (ac, out, t) => { noise(ac, out, t, { from: 1500, long: 0.05, gain: 0.4 }); tone(ac, out, t, { pitch: 200, to: 70, long: 0.12, gain: 0.2 }); });
  S.define('cut', (ac, out, t) => { noise(ac, out, t, { from: 1300, to: 500, q: 0.7, long: 0.16, gain: 0.16 }); struck(ac, out, t, { pitch: 260, rings: [1, 2.3, 4.1], long: 0.08, gain: 0.05 }); }, { gap: 0.08 });
  S.define('eaten', (ac, out, t) => { tone(ac, out, t, { wave: 'sawtooth', pitch: 160, to: 60, long: 0.35, gain: 0.2 }); for (let i = 0; i < 6; i++) struck(ac, out, t + 0.05 + i * 0.07, { pitch: 180 + (i % 3) * 70, rings: [1, 1.6, 2.7, 4.2], long: 0.12, gain: 0.12 }); tone(ac, out, t + 0.5, { pitch: 90, to: 420, long: 0.16, gain: 0.3 }); noise(ac, out, t + 0.5, { from: 800, to: 2600, long: 0.3, gain: 0.2 }); });
  S.define('choke', (ac, out, t) => { for (let i = 0; i < 4; i++) { tone(ac, out, t + 0.1 + i * 0.13, { wave: 'sawtooth', pitch: 95 - i * 9, to: 48, long: 0.09, gain: 0.2 }); noise(ac, out, t + 0.1 + i * 0.13, { kind: 'lowpass', from: 900, long: 0.07, gain: 0.22 }); } });
  S.define('home', (ac, out, t) => [0, 2, 4, 5, 7].forEach((n, i) => pluck(ac, out, t + i * 0.1, 293.7 * step(n), 0.26, 0.8)));
  S.define('rain', (ac, out, t) => { thunder(ac, out, t); [0, 4, 7, 9].forEach((n, i) => pluck(ac, out, t + 0.7 + i * 0.16, 293.7 * step(n), 0.24, 1.2)); });
  S.define('thunder', (ac, out, t) => thunder(ac, out, t));
  S.define('starts', (ac, out, t) => { for (let i = 0; i < 5; i++) tone(ac, out, t + i * 0.16 * (1 - i * 0.08), { wave: 'sawtooth', pitch: 46 + i * 5, long: 0.12, gain: 0.16 }); struck(ac, out, t + 0.1, { pitch: 466, rings: [1, 1.26], long: 0.5, gain: 0.08 }); });
  S.define('tea', (ac, out, t) => { tone(ac, out, t, { wave: 'sawtooth', pitch: 70, to: 32, long: 0.7, gain: 0.14 }); struck(ac, out, t + 0.8, { pitch: 1760, rings: [1, 2.32, 4.25], long: 0.4, gain: 0.08 }); });
  S.define('back', (ac, out, t) => tone(ac, out, t, { wave: 'sawtooth', pitch: 36, to: 72, up: 0.05, long: 0.4, gain: 0.14 }));
  S.steady('machine', (ac, out, t) => {
    const f = ac.createBiquadFilter(), o = ac.createOscillator(), o2 = ac.createOscillator(), beat = ac.createOscillator(), deep = ac.createGain(), body = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 340; o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 44; o2.frequency.value = 66.7; beat.type = 'triangle'; beat.frequency.value = 9; deep.gain.value = 0.22; body.gain.value = 0.3;
    o.connect(f); o2.connect(f); f.connect(body); body.connect(out); beat.connect(deep); deep.connect(body.gain); for (const q of [o, o2, beat]) q.start(t);
    const rattle = ac.createGain(); rattle.gain.value = 0.12; rattle.connect(out); const steer = air(ac, rattle, t, { from: 1900, q: 1.4 });
    return (v, now) => { o.frequency.setTargetAtTime(34 + v.speed * 12, now, 0.2); o2.frequency.setTargetAtTime(51 + v.speed * 18, now, 0.2); beat.frequency.setTargetAtTime(4 + v.speed * 6, now, 0.2); steer({ from: 1500 + v.speed * 500 }, now); };
  }, { fade: 0.2 });
  S.steady('air', (ac, out, t) => air(ac, out, t, { from: 600, q: 0.7 }));
  S.steady('rain', (ac, out, t) => air(ac, out, t, { kind: 'highpass', from: 2600, q: 0.3 }), { fade: 0.5 });
  S.steady('creak', (ac, out, t) => { const o = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 40; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 5; o.connect(f); f.connect(out); o.start(t); return (v, now) => { o.frequency.setTargetAtTime(24 + v.bend * 46, now, 0.03); f.frequency.setTargetAtTime(480 + v.bend * 900, now, 0.03); }; });
}
function thunder(ac, out, t) { noise(ac, out, t, { kind: 'lowpass', from: 1800, to: 90, q: 0.3, up: 0.01, long: 1.9, gain: 0.5 }); tone(ac, out, t, { pitch: 62, to: 30, up: 0.02, long: 1.4, gain: 0.3 }); }

/** A light tune on plucked gut, in six. It thickens as you string flings together, and stops for the driver's tea. */
const BASS = [0, 0, 5, 7, 0, -5, 5, 7], TUNE = [[0, 4, 2], [4, 5, 4], [3, 5, 7], [6, 4, 3], [2, 4, 5], [7, 5, 4], [3, 4, 5], [4, 2, 1]];
export function tune(app) {
  let at = 0, n = 0;
  return (level, quick) => {
    const S = app.sound, ac = S.ac; if (!ac || ac.state !== 'running' || S.deaf || !level) { at = 0; return; }
    const beat = 0.19; if (at < ac.currentTime) at = ac.currentTime + 0.05;
    while (at < ac.currentTime + 0.18) {
      const bar = Math.floor(n / 6) % 8, k = n % 6, out = ac.createGain(); out.gain.value = level; out.connect(S.buses.music);
      if (k === 0) pluck(ac, out, at, 73.4 * 2 ** (BASS[bar] / 12), 0.26, 0.7);
      if (k === 3) { pluck(ac, out, at, 146.8 * 2 ** (BASS[bar] / 12), 0.1, 0.3); }
      if (k % 2 === 0 && (quick > 0 || Math.floor(n / 48) % 2)) pluck(ac, out, at, 293.7 * step(TUNE[bar][k / 2]), 0.1, 0.4);
      if (quick > 1 && k % 2) pluck(ac, out, at, 587.3 * step(TUNE[bar][(k - 1) / 2]), 0.05, 0.2);
      if (quick > 2) noise(ac, out, at, { from: 6500, long: 0.03, gain: k % 3 ? 0.03 : 0.07 });
      at += beat; n++;
    }
  };
}
