// What a needle, a fuse, a market and a cold morning sound like. Built from the shelf's three pieces.
import { noise, struck, tone } from '../../shelf/synth.js';

export function sounds(sound) {
  const S = (name, make, o) => sound.define(name, make, o);
  S('down', (ac, out, t) => { struck(ac, out, t, { pitch: 190, rings: [1, 1.59, 2.3], long: 0.09, gain: 0.16 }); noise(ac, out, t + 0.02, { from: 900, to: 380, q: 1.2, long: 0.16, gain: 0.09 }); });
  S('up', (ac, out, t) => { struck(ac, out, t, { pitch: 330, rings: [1, 1.59, 2.3], long: 0.06, gain: 0.14 }); noise(ac, out, t, { from: 1100, to: 2600, q: 1.5, long: 0.1, gain: 0.07 }); });
  S('knot', (ac, out, t, { pitch }) => { struck(ac, out, t, { pitch: 1250 * pitch, rings: [1, 1.7], long: 0.03, gain: 0.05 }); }, { gap: 0.09 });
  S('go', (ac, out, t) => { noise(ac, out, t, { from: 500, to: 2400, q: 0.9, up: 0.03, long: 0.32, gain: 0.16 }); struck(ac, out, t, { pitch: 160, rings: [1, 1.6, 2.2], long: 0.14, gain: 0.25 }); });
  S('strike', (ac, out, t) => { noise(ac, out, t, { kind: 'highpass', from: 2600, long: 0.13, gain: 0.32 }); noise(ac, out, t + 0.12, { from: 700, to: 2600, q: 0.6, up: 0.05, long: 0.65, gain: 0.34 }); });
  S('pass', (ac, out, t, { pitch }) => { for (const d of [0, 0.055]) noise(ac, out, t + d, { from: 4200, to: 2400, q: 3, long: 0.035, gain: 0.3 }); struck(ac, out, t + 0.05, { pitch: 392 * pitch, rings: [1, 2, 3.01, 4.02], long: 0.34, gain: 0.2 }); noise(ac, out, t + 0.05, { from: 900, to: 2800, q: 0.7, long: 0.22, gain: 0.16 }); });
  S('loop', (ac, out, t) => { struck(ac, out, t, { pitch: 233, rings: [1, 2, 3.01], long: 0.18, gain: 0.18 }); noise(ac, out, t, { from: 1800, to: 900, long: 0.12, gain: 0.14 }); });
  S('burnt', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 3400, to: 160, up: 0.01, long: 0.8, gain: 0.6 }); tone(ac, out, t, { pitch: 120, to: 46, long: 0.4, gain: 0.5 }); struck(ac, out, t + 0.62, { pitch: 1900, rings: [1, 2.76, 5.4], long: 0.4, gain: 0.12 }); struck(ac, out, t + 0.78, { pitch: 2050, rings: [1, 2.76], long: 0.2, gain: 0.06 }); });
  S('stall', (ac, out, t) => { struck(ac, out, t, { pitch: 105, rings: [1, 1.6, 2.4], long: 0.16, gain: 0.5 }); for (const d of [0.05, 0.13, 0.2]) noise(ac, out, t + d, { kind: 'lowpass', from: 1500, to: 340, long: 0.13, gain: 0.3 }); [392, 494, 587].forEach((p, i) => struck(ac, out, t + 0.18 + i * 0.09, { pitch: p, rings: [1, 2, 3.01], long: 0.5, gain: 0.12 })); });
  S('line', (ac, out, t) => { noise(ac, out, t, { from: 420, to: 900, q: 0.8, up: 0.08, long: 0.3, gain: 0.12 }); });
  S('thud', (ac, out, t) => { tone(ac, out, t, { pitch: 74, to: 48, long: 0.15, gain: 0.4 }); });
  S('pick', (ac, out, t) => { struck(ac, out, t, { pitch: 620, rings: [1, 1.7, 2.9], long: 0.05, gain: 0.14 }); noise(ac, out, t + 0.03, { from: 1500, to: 600, long: 0.1, gain: 0.08 }); });
  S('pluck', (ac, out, t, { pitch }) => { struck(ac, out, t, { pitch: 196 * pitch, rings: [1, 2, 3.01, 4.03], long: 0.42, gain: 0.16, bright: 0.55 }); noise(ac, out, t, { from: 2400, long: 0.012, gain: 0.08 }); }, { bus: 'music' });
  S('bell', (ac, out, t) => { struck(ac, out, t, { pitch: 311, rings: [0.5, 1, 1.19, 1.5, 2, 2.7], long: 3.4, gain: 0.05, bright: 0.8 }); }, { bus: 'music' });
  S('bird', (ac, out, t, { pitch }) => { for (let i = 0; i < 3; i++) tone(ac, out, t + i * 0.13, { pitch: 2900 * pitch * (1 + i * 0.06), to: 3500 * pitch, up: 0.02, long: 0.07, gain: 0.03 }); }, { bus: 'music' });
  // the fuse itself: one hiss that is always there, and is opened as the fire gets near a needle
  const fizz = { to() {} };
  const before = sound.onReady;
  sound.onReady = (ac, buses) => {
    before?.(ac, buses);
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); let s = 77; const r = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
    let pop = 0; for (let i = 0; i < d.length; i++) { if (r() < 0.0011) pop = 1; pop *= 0.988; d[i] = (r() * 2 - 1) * (0.22 + pop * 0.8); }
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = b; src.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 2600; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(buses.effects); src.start();
    fizz.to = (loud, near) => { const t = ac.currentTime; g.gain.setTargetAtTime(loud, t, 0.06); f.frequency.setTargetAtTime(1900 + near * 3600, t, 0.08); };
  };
  return fizz;
}
