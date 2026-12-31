// What it sounds like: wool, cushions, a cat, and a trio that plays on the television. Every note is made here.
import { tone, noise, struck, hissOf } from '../../shelf/synth.js';
const { sin, floor, min, max } = Math;

const off = (k = 0.09) => 1 + (Math.random() - 0.5) * 2 * k;
export const heard = {
  serve: 'serve', jump: () => ({ as: 'jump', pitch: off(0.12) }), land: (e) => ({ as: 'land', gain: (0.25 + e.power * 0.6) * off(0.2) }), swing: () => ({ as: 'swing', pitch: off(0.2), gain: off(0.25) }), bump: (e) => ({ as: 'bump', pitch: (1 + min(12, e.nth ?? 1) * 0.06) * off(0.07), gain: off(0.15) }), lob: () => ({ as: 'lob', pitch: off(0.07) }), smash: (e) => ({ as: 'smash', gain: 0.7 + e.power * 0.5 }),
  fur: (e) => ({ as: 'fur', gain: 0.4 + e.power * 0.6 }), wake: 'meow', swat: 'swat', wall: (e) => ({ as: e.y > 380 && e.y < 640 ? 'popcorn' : 'wood', gain: 0.4 + e.power * 0.5 }), boing: 'boing', squish: 'squish', bang: 'bang', wiggle: 'chirp', pounce: 'leap', thump: 'thump', squeak: 'squeak', thing: 'thing',
  channel: (e) => ({ as: e.k === 'home' ? 'click' : 'channel' }), point: (e) => ({ as: 'point', i: e.i }), round: 'round', dawn: null, match: 'match',
};

/** A cat's voice: a buzz through two mouths' worth of filters, that opens and closes. */
function mew(ac, out, t, { pitch = 1, long = 0.6, from = 480, top = 760, to = 420, gain = 0.5 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(from * pitch, t); o.frequency.linearRampToValueAtTime(top * pitch, t + long * 0.3); o.frequency.linearRampToValueAtTime(to * pitch, t + long); v.frequency.value = 7; vg.gain.value = 14; v.connect(vg); vg.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.07); g.gain.setValueAtTime(gain, t + long * 0.55); g.gain.linearRampToValueAtTime(0.0001, t + long);
  for (const [a, b, c, q, k] of [[700, 1500, 800, 5, 1], [2100, 2700, 1300, 7, 0.55]]) { const f = ac.createBiquadFilter(), m = ac.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + long * 0.35); f.frequency.linearRampToValueAtTime(c, t + long); m.gain.value = k; o.connect(f); f.connect(m); m.connect(g); }
  g.connect(out); o.start(t); v.start(t); o.stop(t + long + 0.05); v.stop(t + long + 0.05);
}
const vibe = (ac, out, t, hz, long = 0.9, gain = 0.2) => { tone(ac, out, t, { pitch: hz, up: 0.003, long, gain, wobble: 0.003, rate: 5 }); tone(ac, out, t, { pitch: hz * 4, up: 0.001, long: long * 0.25, gain: gain * 0.22 }); };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function sounds(app) {
  const S = app.sound, d = (n, f, o) => S.define(n, f, o);
  d('serve', (ac, out, t) => { tone(ac, out, t, { pitch: 190, to: 520, long: 0.16, gain: 0.28 }); noise(ac, out, t, { from: 500, to: 1800, q: 1.2, long: 0.14, gain: 0.2 }); });
  d('jump', (ac, out, t, { pitch }) => { tone(ac, out, t, { pitch: 340 * pitch, to: 700 * pitch, long: 0.1, gain: 0.14, wave: 'triangle' }); noise(ac, out, t, { kind: 'lowpass', from: 900, long: 0.07, gain: 0.16 }); });
  d('land', (ac, out, t) => { tone(ac, out, t, { pitch: 120, to: 62, long: 0.13, gain: 0.5 }); noise(ac, out, t, { kind: 'lowpass', from: 700, to: 200, long: 0.12, gain: 0.4 }); });
  d('swing', (ac, out, t, { pitch }) => noise(ac, out, t, { from: 700 * pitch, to: 2400 * pitch, q: 1.6, up: 0.02, long: 0.1, gain: 0.22 }));
  d('bump', (ac, out, t, { pitch }) => { tone(ac, out, t, { pitch: 300 * pitch, to: 200 * pitch, long: 0.12, gain: 0.42 }); noise(ac, out, t, { kind: 'lowpass', from: 1600, long: 0.06, gain: 0.3 }); });
  d('lob', (ac, out, t, { pitch }) => { tone(ac, out, t, { pitch: 260 * pitch, to: 620 * pitch, long: 0.17, gain: 0.36 }); struck(ac, out, t, { pitch: 340, rings: [1, 2.1], long: 0.12, gain: 0.3 }); noise(ac, out, t, { from: 1800, long: 0.05, gain: 0.3 }); });
  d('smash', (ac, out, t) => { noise(ac, out, t, { kind: 'highpass', from: 1500, long: 0.07, gain: 0.55 }); tone(ac, out, t, { pitch: 420, to: 70, long: 0.24, gain: 0.62 }); tone(ac, out, t, { pitch: 900, to: 260, long: 0.1, gain: 0.26, wave: 'square' }); noise(ac, out, t + 0.03, { from: 2600, to: 500, q: 0.8, long: 0.24, gain: 0.24 }); });
  d('fur', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 1100, to: 300, long: 0.16, gain: 0.5 }); tone(ac, out, t, { pitch: 150, to: 95, long: 0.15, gain: 0.35 }); mew(ac, out, t + 0.05, { long: 0.16, from: 330, top: 420, to: 340, gain: 0.16 }); }, { gap: 0.12 });
  d('meow', (ac, out, t) => mew(ac, out, t, { long: 0.75, gain: 0.7, from: 460, top: 820, to: 380 }), { gap: 0.5 });
  d('chirp', (ac, out, t) => { for (let i = 0; i < 4; i++) mew(ac, out, t + i * 0.1, { long: 0.09, from: 620, top: 760, to: 640, gain: 0.3 }); });
  d('swat', (ac, out, t) => { noise(ac, out, t, { from: 500, to: 3000, q: 1.2, up: 0.03, long: 0.12, gain: 0.5 }); tone(ac, out, t + 0.05, { pitch: 330, to: 130, long: 0.16, gain: 0.5 }); mew(ac, out, t + 0.02, { long: 0.22, from: 560, top: 700, to: 400, gain: 0.24 }); });
  d('leap', (ac, out, t) => { mew(ac, out, t, { long: 0.3, from: 500, top: 900, to: 560, gain: 0.34 }); noise(ac, out, t, { from: 400, to: 1600, q: 0.9, up: 0.06, long: 0.3, gain: 0.3 }); });
  d('wood', (ac, out, t) => { struck(ac, out, t, { pitch: 210, rings: [1, 2.4, 3.9], long: 0.1, gain: 0.42 }); });
  d('popcorn', (ac, out, t) => { struck(ac, out, t, { pitch: 520, rings: [1, 2.3], long: 0.16, gain: 0.2 }); for (let i = 0; i < 9; i++) noise(ac, out, t + i * 0.028 + (i % 3) * 0.011, { from: 2400 + (i * 733) % 2100, q: 3, long: 0.03, gain: 0.34 }); });
  d('boing', (ac, out, t) => { tone(ac, out, t, { pitch: 150, to: 480, long: 0.42, gain: 0.4, wobble: 0.16, rate: 22, wave: 'triangle' }); struck(ac, out, t, { pitch: 660, rings: [1, 2.8], long: 0.3, gain: 0.12 }); });
  d('squish', (ac, out, t) => { tone(ac, out, t, { pitch: 520, to: 860, long: 0.1, gain: 0.2, wave: 'triangle' }); tone(ac, out, t + 0.06, { pitch: 900, to: 640, long: 0.08, gain: 0.12, wave: 'sawtooth' }); });
  d('bang', (ac, out, t) => { noise(ac, out, t, { kind: 'lowpass', from: 7000, to: 300, up: 0.001, long: 0.3, gain: 1 }); tone(ac, out, t, { pitch: 260, to: 40, long: 0.3, gain: 0.8 }); mew(ac, out, t + 0.12, { long: 0.6, from: 800, top: 1250, to: 700, gain: 0.7 }); });
  d('thump', (ac, out, t) => { tone(ac, out, t, { pitch: 95, to: 38, long: 0.32, gain: 0.9 }); noise(ac, out, t, { kind: 'lowpass', from: 600, to: 120, long: 0.26, gain: 0.6 }); });
  d('squeak', (ac, out, t) => { tone(ac, out, t, { pitch: 1500, to: 2300, long: 0.07, gain: 0.2 }); tone(ac, out, t + 0.09, { pitch: 1900, to: 1400, long: 0.08, gain: 0.18 }); for (let i = 0; i < 6; i++) noise(ac, out, t + 0.18 + i * 0.04, { from: 3200, q: 6, long: 0.015, gain: 0.2 }); }, { gap: 0.25 });
  d('thing', (ac, out, t) => { tone(ac, out, t, { pitch: 160, to: 640, long: 0.2, gain: 0.3 }); [76, 81].forEach((n, i) => vibe(ac, out, t + 0.14 + i * 0.09, hz(n), 0.5, 0.18)); });
  d('click', (ac, out, t) => { noise(ac, out, t, { from: 3000, q: 1, long: 0.05, gain: 0.3 }); tone(ac, out, t, { pitch: 700, to: 120, long: 0.18, gain: 0.2 }); });
  d('channel', (ac, out, t) => { noise(ac, out, t, { kind: 'highpass', from: 1800, up: 0.004, long: 0.3, gain: 0.42 }); [60, 67, 72, 79].forEach((n, i) => tone(ac, out, t + 0.2 + i * 0.07, { pitch: hz(n), long: 0.2, gain: 0.16, wave: 'square' })); });
  d('point', (ac, out, t, { i }) => { tone(ac, out, t, { pitch: 110, to: 52, long: 0.24, gain: 0.7 }); noise(ac, out, t, { kind: 'lowpass', from: 900, to: 200, long: 0.2, gain: 0.4 }); (i ? [67, 71, 74] : [64, 69, 73]).forEach((n, k) => vibe(ac, out, t + 0.12 + k * 0.08, hz(n + 12), 0.8, 0.22)); });
  d('round', (ac, out, t) => { [60, 64, 67, 72, 76, 79].forEach((n, k) => vibe(ac, out, t + k * 0.09, hz(n + 12), 1.1, 0.22)); for (let i = 0; i < 20; i++) noise(ac, out, t + i * 0.035, { from: 2200 + (i * 911) % 2600, q: 3, long: 0.03, gain: 0.2 }); });
  d('match', (ac, out, t) => { [[60, 0], [64, 0.12], [67, 0.24], [72, 0.36], [71, 0.6], [72, 0.72], [76, 0.84], [79, 1.0], [84, 1.2]].forEach(([n, w]) => { vibe(ac, out, t + w, hz(n + 12), 1.2, 0.24); tone(ac, out, t + w, { pitch: hz(n), long: 0.3, gain: 0.12, wave: 'triangle' }); }); });
  d('tag', (ac, out, t) => { vibe(ac, out, t, hz(79), 0.18, 0.12); }); d('pick', (ac, out, t) => { vibe(ac, out, t, hz(72), 0.4, 0.2); vibe(ac, out, t + 0.06, hz(79), 0.5, 0.18); });
  d('mew', (ac, out, t) => mew(ac, out, t, { long: 0.42, from: 520, top: 780, to: 560, gain: 0.5 }), { gap: 0.4 });
  S.steady('purr', (ac, out, t) => { const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), m = ac.createGain(), s = ac.createOscillator(), sm = ac.createGain(); b.buffer = hissOf(ac); b.loop = true; f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 2; g.gain.value = 0.5; l.frequency.value = 25; m.gain.value = 0.45; s.frequency.value = 0.36; sm.gain.value = 0.2; l.connect(m); m.connect(g.gain); s.connect(sm); sm.connect(g.gain); b.connect(f); f.connect(g); g.connect(out); b.start(t); l.start(t); s.start(t); return null; });
  S.ready((ac, buses) => { const o = ac.createGain(); o.gain.value = 1.35; o.connect(buses.music); app.trio = { ac, out: o, at: ac.currentTime + 0.15, n: 0, hot: 0 }; });
}

// Four bars of an easy swing: Dm7 G7 Cmaj7 A7, then a bridge. Bass walks, vibes talk now and then, a brush keeps time, and it all leans in as the rally gets long.
const BARS = [[50, [65, 69, 72, 76]], [43, [65, 69, 71, 76]], [48, [64, 67, 71, 74]], [45, [61, 67, 70, 76]], [50, [65, 69, 72, 77]], [43, [65, 71, 74, 76]], [48, [64, 67, 71, 76]], [48, [64, 69, 72, 74]], [53, [64, 69, 72, 76]], [46, [62, 68, 70, 77]], [52, [62, 67, 71, 74]], [45, [61, 67, 71, 76]], [50, [65, 69, 72, 76]], [43, [65, 69, 71, 77]], [48, [64, 67, 71, 74]], [45, [61, 67, 70, 73]]];
const die = (n) => { const s = sin(n * 12.9898 + 4.1) * 43758.5453; return s - floor(s); };
export function tune(app, w, title) {
  const T = app.trio; if (!T || app.sound.deaf || T.ac.state !== 'running') return; const { ac, out } = T, now = ac.currentTime; if (T.at < now - 0.3) T.at = now + 0.05;
  const playing = app.screen === 'play', aim = title || !playing ? 0.12 : w.phase === 'rally' ? min(1, 0.25 + w.rally * 0.05) : 0.3; T.hot += (aim - T.hot) * 0.02; const space = w.channel?.k === 'space', film = w.channel?.k === 'film', beat = 60 / (104 + T.hot * 34);
  while (T.at < now + 0.2) {
    const q = T.n % 8, bar = floor(T.n / 8), [root, ch] = BARS[bar % BARS.length], swing = q % 2 ? beat * 0.34 : beat * 0.66, t = T.at, soft = space ? 0.5 : 1;
    if (q % 2 === 0) { const step = q / 2, note = [root, root + 7, root + [12, 10, 4][bar % 3], BARS[(bar + 1) % 16][0] + (die(T.n) > 0.5 ? 1 : -1)][step]; if (step % 2 === 0 || T.hot > 0.2) { tone(ac, out, t, { pitch: hz(note), long: beat * 0.8, gain: 0.3, up: 0.008 }); tone(ac, out, t, { pitch: hz(note) * 2, long: 0.12, gain: 0.08, wave: 'triangle' }); } }
    if (!film) { if (q === 2 || q === 6) noise(ac, out, t, { from: 3800, q: 0.7, up: 0.012, long: 0.1, gain: 0.09 + T.hot * 0.09 }); if (T.hot > 0.24 && (q % 2 === 0 || q === 3 || q === 7)) noise(ac, out, t, { kind: 'highpass', from: 7600, long: 0.035, gain: 0.05 + T.hot * 0.05 }); if (T.hot > 0.62 && (q === 0 || q === 5)) tone(ac, out, t, { pitch: 105, to: 48, long: 0.12, gain: 0.34 }); }
    if (q === [0, 3, 1, 5][bar % 4]) for (const n of ch.slice(0, 3)) vibe(ac, out, t, hz(n + (space ? 12 : 0)), 1.1, 0.055 * soft);
    if (die(T.n * 3 + bar) > (title ? 0.6 : 0.66 - T.hot * 0.2) && bar % 4 !== 3) vibe(ac, out, t, hz(ch[floor(die(T.n * 7) * 4)] + 12), 0.7, 0.085 + T.hot * 0.04);
    T.at += swing; T.n++;
  }
}
