// Pieces for making sounds in code: a tone, a scrape of noise, a struck thing. They are only pieces. Each game builds
// its sounds from what its world is made of (tin, rope, wet stone), so that no two games beep alike.
//   sound.define('drop', (ac, out, t, o) => { struck(ac, out, t, { pitch: 340 * o.pitch, rings: [1, 2.76, 5.4], long: 0.5 }); noise(ac, out, t, { from: 3000, long: 0.03 }); });

const shape = (p, t, up, peak, long) => { p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + up); p.exponentialRampToValueAtTime(0.0001, t + up + long); };
export function tone(ac, out, t, { wave = 'sine', pitch = 440, to = pitch, up = 0.004, long = 0.2, gain = 0.3, wobble = 0, rate = 6 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = wave; o.frequency.setValueAtTime(pitch, t); if (to !== pitch) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + up + long);
  if (wobble) { const l = ac.createOscillator(), m = ac.createGain(); l.frequency.value = rate; m.gain.value = pitch * wobble; l.connect(m); m.connect(o.frequency); l.start(t); l.stop(t + up + long + 0.05); }
  shape(g.gain, t, up, gain, long); o.connect(g); g.connect(out); o.start(t); o.stop(t + up + long + 0.05); return o;
}
let hiss = null;
/** Two seconds of plain hiss to loop, for anything that blows, pours or scrapes. */
export function hissOf(ac) {
  if (!hiss || hiss.sampleRate !== ac.sampleRate) { hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); let s = 1234567; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; d[i] = (s / 0x3fffffff) - 1; } }
  return hiss;
}
/** Wind, steam, water, tyres: hiss that runs on. For sound.steady('wind', (ac, out, t) => air(ac, out, t, { from: 500 })), then sound.hold('wind', { gain, from, q }). */
export function air(ac, out, t, { kind = 'bandpass', from = 800, q = 0.8 } = {}) {
  const b = ac.createBufferSource(), f = ac.createBiquadFilter(); b.buffer = hissOf(ac); b.loop = true; f.type = kind; f.frequency.value = from; f.Q.value = q; b.connect(f); f.connect(out); b.start(t, (t * 7.3) % 1.5);
  return (v, now) => { if (v.from) f.frequency.setTargetAtTime(v.from, now, 0.06); if (v.q) f.Q.setTargetAtTime(v.q, now, 0.06); };
}
export function noise(ac, out, t, { kind = 'bandpass', from = 1200, to = from, q = 1, up = 0.002, long = 0.15, gain = 0.3 } = {}) {
  const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = hissOf(ac); b.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(from, t); if (to !== from) f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + up + long);
  shape(g.gain, t, up, gain, long); b.connect(f); f.connect(g); g.connect(out); b.start(t, (t * 7.3) % 1.5); b.stop(t + up + long + 0.05); return b;
}
/** Something hit: `rings` are its overtones as multiples of the pitch. Bell 1 2 2.4 3 4.5, bar 1 2.76 5.4 8.9, drum 1 1.59 2.14 2.3, glass 1 2.32 4.25 6.63. */
export function struck(ac, out, t, { pitch = 440, rings = [1, 2.76, 5.4], long = 0.6, gain = 0.3, bright = 0.5 } = {}) { rings.forEach((r, i) => tone(ac, out, t, { pitch: pitch * r, up: 0.001, long: long / (1 + i * 0.7), gain: gain * bright ** i })); }
