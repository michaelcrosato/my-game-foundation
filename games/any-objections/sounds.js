// Corks, geese, satin, and a church organ that loses its mind. All made here.
import { tone, noise, struck, air, hissOf } from '../../shelf/synth.js';
import { Band } from '../../shelf/band.js';

let roll = 0; const vary = () => { roll = (roll * 13 + 7) % 31; return roll / 31; };
const at = (as, gain = 1, o = {}) => (e) => ({ as, gain: gain * (0.8 + vary() * 0.35), pitch: 0.88 + vary() * 0.26, pan: Math.max(-0.7, Math.min(0.7, (e.x ?? 0) / 20)), ...o });
/** What each thing that happens sounds like. null: it is quiet on purpose. */
export const heard = {
  shot: (e) => ({ as: 'cork', gain: 0.34, pitch: 0.94 + (e.n % 5) * 0.03, pan: Math.cos(e.a) * 0.25 }), hit: at('tick', 1), die: (e) => ({ as: { goose: 'honk', wasp: 'squish', ex: 'oof', goat: 'baa', piper: 'wheeze', hedge: 'leaves', sprig: 'leaves', cupid: 'stone', raptor: 'squawk', tier: 'splat', you: 'oof' }[e.kind] ?? 'thump', gain: e.ghost ? 0.3 : 0.5, pan: e.x / 24, pitch: (e.s < 1 ? 1.5 : e.s > 1 ? 0.6 : 1) * (0.94 + (e.combo % 6) * 0.03) }),
  hurt: 'rip', spare: 'fanfare', off: 'collapse', twirl: (e) => ({ as: 'satin', gain: 0.8, pitch: 1 + Math.min(5, e.n ?? 0) * 0.07 }), strike: (e) => ({ as: 'strike', gain: 0.8, pitch: 1 + Math.min(6, e.chain) * 0.08 }), bowl: at('knock', 0.5), table: (e) => ({ as: 'crockery', gain: Math.min(0.8, 0.25 + e.v * 0.5), pan: e.x / 24 }), wall: at('leaves', 0.5), back: at('ping', 0.4), pop: at('bubble', 0.16), suck: at('slurp', 0.4), fizz: 'pop', rustle: at('leaves', 0.4), flower: 'bells', spent: at('bubble', 0.4), wet: null, hiss: at('hiss', 0.4), zap: at('zap', 0.75), charged: 'fanfare',
  boom: (e) => ({ as: e.kind === 'lightning' ? 'thunder' : 'bang', gain: (e.kind === 'popper' ? 0.35 : 0.8) * (0.8 + vary() * 0.3), pitch: 0.8 + vary() * 0.45, pan: e.x / 24 }), launch: at('whistle', 0.3), ask: 'cough', objection: 'gasp', overruled: 'gavel', cheer: 'crowd', gift: 'gift', gone: null, rap: (e) => ({ as: 'knock', gain: 0.45, pitch: 1 + e.n * 0.08, pan: e.x / 24 }), gifts: 'bells', eaten: at('munch', 0.8), love: at('harp', 0.5), happy: at('harp', 0.6), cuckoo: 'cuckoo', ball: at('knock', 0.5), sling: at('ping', 0.2),
  honk: (e) => ({ as: 'honk', gain: e.pet ? 0.4 : 0.22, pitch: e.pet ? 1.15 : 0.9, pan: e.x / 24 }), throw: at('swish', 0.4), pipes: at('pipes', 0.42), bow: at('twang', 0.4), bleat: at('baa', 0.5), screech: at('squawk', 0.4), rev: at('rev', 0.7), crash: at('crash', 0.8), mown: at('munch', 0.5), hop: at('boing', 0.5), splat: at('splat', 0.9), tier: at('splat', 1), dropped: at('warble', 0.6), spit: at('tick', 0.16), rock: at('stone', 0.6), tide: 'suckin', eclipse: 'thunder', bossdown: 'crash', overboard: at('fall', 0.4), lanes: 'beeps', drop: at('drop', 0.5), act: 'fanfare', ido: 'fanfare', peck: at('tick', 0.3),
};

export function sounds(app) {
  const d = (n, f, o) => app.sound.define(n, f, o), T = tone, N = noise;
  d('cork', (a, o, t, { pitch: p }) => { T(a, o, t, { pitch: 620 * p, to: 170, long: 0.05, gain: 0.5 }); N(a, o, t, { from: 2600, long: 0.035, gain: 0.3 }); }, { gap: 0.05 });
  d('tick', (a, o, t, { pitch: p }) => { T(a, o, t, { wave: 'triangle', pitch: 2300 * p, to: 900 * p, long: 0.03, gain: 0.32 }); N(a, o, t, { from: 4200 * p, long: 0.02, gain: 0.2 }); }, { gap: 0.04 });
  d('honk', (a, o, t, { pitch: p }) => { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 * p; f.Q.value = 1.6; f.connect(o); T(a, f, t, { wave: 'sawtooth', pitch: 330 * p, to: 390 * p, up: 0.012, long: 0.09, gain: 0.7 }); T(a, f, t + 0.1, { wave: 'sawtooth', pitch: 300 * p, to: 215 * p, up: 0.012, long: 0.13, gain: 0.7 }); }, { gap: 0.07 });
  d('squish', (a, o, t, { pitch: p }) => { T(a, o, t, { wave: 'square', pitch: 240 * p, to: 900, long: 0.05, gain: 0.12 }); N(a, o, t, { from: 1800, to: 500, long: 0.07, gain: 0.3 }); }, { gap: 0.05 });
  d('oof', (a, o, t, { pitch: p }) => { T(a, o, t, { wave: 'sawtooth', pitch: 190 * p, to: 105, up: 0.02, long: 0.16, gain: 0.22 }); N(a, o, t, { from: 600, long: 0.12, gain: 0.2 }); }, { gap: 0.08 });
  d('baa', (a, o, t, { pitch: p }) => { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1; f.connect(o); T(a, f, t, { wave: 'sawtooth', pitch: 290 * p, to: 250 * p, up: 0.03, long: 0.34, gain: 0.6, wobble: 0.12, rate: 17 }); }, { gap: 0.12 });
  d('wheeze', (a, o, t, { pitch: p }) => { T(a, o, t, { wave: 'sawtooth', pitch: 466 * p, to: 180, up: 0.02, long: 0.5, gain: 0.14 }); T(a, o, t, { wave: 'sawtooth', pitch: 233 * p, to: 90, up: 0.02, long: 0.5, gain: 0.14 }); }, { gap: 0.1 });
  d('pipes', (a, o, t) => { for (const p of [116.5, 233, 466, 587]) T(a, o, t, { wave: 'sawtooth', pitch: p, up: 0.05, long: 0.34, gain: 0.08, wobble: 0.004, rate: 6 }); }, { gap: 0.15 });
  d('leaves', (a, o, t, { pitch: p }) => { for (let i = 0; i < 3; i++) N(a, o, t + i * 0.035, { from: (3200 - i * 700) * p, q: 0.7, long: 0.08, gain: 0.32 }); }, { gap: 0.05 });
  d('stone', (a, o, t) => { struck(a, o, t, { pitch: 310, rings: [1, 2.3, 3.9], long: 0.16, gain: 0.3 }); N(a, o, t, { from: 900, long: 0.12, gain: 0.35 }); }, { gap: 0.08 });
  d('squawk', (a, o, t, { pitch: p }) => { T(a, o, t, { wave: 'sawtooth', pitch: 620 * p, to: 1500 * p, up: 0.02, long: 0.09, gain: 0.13 }); T(a, o, t + 0.09, { wave: 'sawtooth', pitch: 1400 * p, to: 380, up: 0.01, long: 0.16, gain: 0.13 }); }, { gap: 0.09 });
  d('thump', (a, o, t) => { T(a, o, t, { pitch: 150, to: 50, long: 0.2, gain: 0.6 }); N(a, o, t, { from: 500, long: 0.1, gain: 0.3 }); });
  d('rip', (a, o, t) => { for (let i = 0; i < 7; i++) N(a, o, t + i * 0.022, { from: 1600 + i * 420, q: 2, long: 0.03, gain: 0.5 }); T(a, o, t, { pitch: 220, to: 60, long: 0.3, gain: 0.6 }); });
  d('satin', (a, o, t, { pitch: p }) => { N(a, o, t, { from: 500 * p, to: 3400 * p, q: 0.9, up: 0.09, long: 0.2, gain: 0.55 }); N(a, o, t + 0.13, { from: 2600 * p, to: 420, q: 0.8, up: 0.03, long: 0.2, gain: 0.35 }); T(a, o, t, { pitch: 240 * p, to: 520 * p, up: 0.05, long: 0.16, gain: 0.1 }); });
  d('strike', (a, o, t, { pitch: p }) => { for (let i = 0; i < 5; i++) struck(a, o, t + i * 0.018, { pitch: (420 + i * 170) * p, rings: [1, 1.6, 2.7], long: 0.13, gain: 0.26 }); T(a, o, t, { pitch: 170, to: 55, long: 0.26, gain: 0.7 }); });
  d('knock', (a, o, t, { pitch: p }) => { struck(a, o, t, { pitch: 360 * p + (t * 977 % 1) * 160, rings: [1, 1.59, 2.4], long: 0.1, gain: 0.4 }); T(a, o, t, { pitch: 140, to: 70, long: 0.09, gain: 0.4 }); }, { gap: 0.04 });
  d('crockery', (a, o, t) => { for (let i = 0; i < 4; i++) struck(a, o, t + i * 0.028 + (t * 331 % 1) * 0.01, { pitch: 1900 + ((t * 7919 + i * 613) % 1400), rings: [1, 2.32, 4.25], long: 0.13, gain: 0.12 }); T(a, o, t, { pitch: 190, to: 90, long: 0.1, gain: 0.35 }); }, { gap: 0.09 });
  d('ping', (a, o, t, { pitch: p }) => struck(a, o, t, { pitch: 1250 * p, rings: [1, 2.76], long: 0.1, gain: 0.22 }), { gap: 0.05 });
  d('bubble', (a, o, t) => T(a, o, t, { pitch: 500, to: 1300, long: 0.04, gain: 0.4 }), { gap: 0.04 });
  d('slurp', (a, o, t) => N(a, o, t, { from: 400, to: 2600, q: 5, long: 0.12, gain: 0.5 }), { gap: 0.06 });
  d('gush', (a, o, t) => { T(a, o, t, { pitch: 300, to: 90, long: 0.12, gain: 0.7 }); N(a, o, t, { from: 1400, to: 5200, up: 0.02, long: 0.35, gain: 0.45 }); });
  d('pop', (a, o, t) => { T(a, o, t, { pitch: 900, to: 90, long: 0.09, gain: 0.9 }); T(a, o, t, { pitch: 130, to: 34, long: 0.5, gain: 0.9 }); N(a, o, t, { from: 1800, long: 0.12, gain: 0.8 }); N(a, o, t + 0.05, { kind: 'highpass', from: 2400, up: 0.05, long: 1.3, gain: 0.42 }); for (let i = 0; i < 7; i++) T(a, o, t + 0.14 + i * 0.055, { pitch: 700 + i * 130, to: 1100 + i * 140, long: 0.05, gain: 0.14 }); });
  d('hiss', (a, o, t) => N(a, o, t, { kind: 'highpass', from: 4000, up: 0.02, long: 0.4, gain: 0.25 }), { gap: 0.1 });
  d('zap', (a, o, t, { pitch: p }) => { T(a, o, t, { wave: 'square', pitch: 1800 * p, to: 300 * p, long: 0.07, gain: 0.12 }); N(a, o, t, { from: 5000, long: 0.05, gain: 0.3 }); }, { gap: 0.06 });
  d('bang', (a, o, t, { pitch: p }) => { T(a, o, t, { pitch: 190 * p, to: 38 * p, long: 0.36, gain: 0.8 }); N(a, o, t, { kind: 'lowpass', from: 3000, to: 200, long: 0.34, gain: 0.7 }); for (let i = 0; i < 4; i++) N(a, o, t + 0.12 + i * 0.05, { from: 5200, long: 0.02, gain: 0.16 }); }, { gap: 0.07 });
  d('thunder', (a, o, t) => { N(a, o, t, { kind: 'highpass', from: 1800, long: 0.09, gain: 0.7 }); N(a, o, t + 0.02, { kind: 'lowpass', from: 900, to: 60, long: 1.3, gain: 0.8 }); T(a, o, t, { pitch: 90, to: 30, long: 0.8, gain: 0.6 }); }, { gap: 0.2 });
  d('whistle', (a, o, t) => T(a, o, t, { pitch: 700, to: 2300, up: 0.05, long: 0.75, gain: 0.12 }), { gap: 0.2 });
  d('cough', (a, o, t) => { for (const w of [0.05, 0.27]) { N(a, o, t + w, { from: 700, to: 420, q: 1.6, up: 0.01, long: 0.09, gain: 0.5 }); T(a, o, t + w, { wave: 'sawtooth', pitch: 150, to: 100, long: 0.07, gain: 0.14 }); } });
  d('gasp', (a, o, t) => { N(a, o, t, { from: 500, to: 1900, q: 1.2, up: 0.22, long: 0.12, gain: 0.35 }); for (const p of [98, 116.5, 138.6]) T(a, o, t + 0.05, { wave: 'sawtooth', pitch: p, up: 0.02, long: 0.6, gain: 0.13 }); T(a, o, t + 0.05, { pitch: 130, to: 42, long: 0.5, gain: 0.7 }); });
  d('gavel', (a, o, t) => { for (const w of [0, 0.15]) { struck(a, o, t + w, { pitch: 230, rings: [1, 1.9, 3.1], long: 0.1, gain: 0.55 }); N(a, o, t + w, { from: 1500, long: 0.04, gain: 0.4 }); } });
  d('crowd', (a, o, t) => { N(a, o, t, { from: 900, to: 1300, q: 0.6, up: 0.16, long: 0.9, gain: 0.4 }); for (let i = 0; i < 16; i++) N(a, o, t + 0.1 + ((i * 0.618) % 1) * 0.8, { from: 1500 + (i % 5) * 300, long: 0.015, gain: 0.22 }); });
  d('bells', (a, o, t) => { [784, 988, 1175].forEach((p, i) => struck(a, o, t + i * 0.09, { pitch: p, rings: [1, 2, 2.4, 3], long: 0.6, gain: 0.13 })); });
  d('gift', (a, o, t) => { N(a, o, t, { from: 4000, to: 1500, long: 0.14, gain: 0.4 }); [523, 659, 784, 1047, 1319].forEach((p, i) => struck(a, o, t + 0.05 + i * 0.05, { pitch: p, rings: [1, 2, 3], long: 0.4, gain: 0.17 })); });
  d('harp', (a, o, t) => [659, 831, 988, 1319].forEach((p, i) => T(a, o, t + i * 0.045, { wave: 'triangle', pitch: p, long: 0.4, gain: 0.14 })), { gap: 0.1 });
  d('fanfare', (a, o, t) => { [[0, 523], [0.12, 523], [0.24, 523], [0.36, 698], [0.36, 880], [0.36, 1047]].forEach(([w, p]) => T(a, o, t + w, { wave: 'sawtooth', pitch: p, up: 0.015, long: w > 0.3 ? 0.7 : 0.09, gain: 0.12 })); });
  d('collapse', (a, o, t) => { [392, 370, 349, 330].forEach((p, i) => T(a, o, t + i * 0.24, { wave: 'sawtooth', pitch: p, to: i === 3 ? 150 : p, up: 0.02, long: i === 3 ? 1.1 : 0.18, gain: 0.15, wobble: i === 3 ? 0.02 : 0 })); N(a, o, t, { kind: 'lowpass', from: 1200, to: 100, long: 0.5, gain: 0.5 }); });
  d('cuckoo', (a, o, t) => { for (const w of [0, 0.55]) { T(a, o, t + w, { pitch: 784, up: 0.02, long: 0.16, gain: 0.32 }); T(a, o, t + w + 0.22, { pitch: 622, up: 0.02, long: 0.24, gain: 0.32 }); } });
  d('munch', (a, o, t) => { for (let i = 0; i < 4; i++) N(a, o, t + i * 0.07, { from: 1100 + i * 90, long: 0.035, gain: 0.5 }); }, { gap: 0.15 });
  d('swish', (a, o, t) => N(a, o, t, { from: 900, to: 2800, up: 0.03, long: 0.1, gain: 0.35 }), { gap: 0.08 });
  d('twang', (a, o, t) => T(a, o, t, { wave: 'triangle', pitch: 330, to: 250, long: 0.28, gain: 0.35, wobble: 0.05, rate: 26 }), { gap: 0.08 });
  d('rev', (a, o, t) => { T(a, o, t, { wave: 'sawtooth', pitch: 55, to: 210, up: 0.35, long: 0.6, gain: 0.3, wobble: 0.08, rate: 40 }); N(a, o, t, { from: 300, to: 900, up: 0.3, long: 0.6, gain: 0.3 }); });
  d('crash', (a, o, t) => { N(a, o, t, { kind: 'lowpass', from: 5000, to: 160, long: 0.7, gain: 0.7 }); T(a, o, t, { pitch: 120, to: 34, long: 0.6, gain: 0.8 }); for (let i = 0; i < 6; i++) struck(a, o, t + 0.05 + i * 0.05, { pitch: 700 + (i * 377) % 900, rings: [1, 2.7, 4.3], long: 0.18, gain: 0.12 }); }, { gap: 0.2 });
  d('boing', (a, o, t) => T(a, o, t, { pitch: 140, to: 420, long: 0.24, gain: 0.35, wobble: 0.08, rate: 22 }));
  d('splat', (a, o, t) => { N(a, o, t, { kind: 'lowpass', from: 1500, to: 180, long: 0.24, gain: 0.8 }); T(a, o, t, { pitch: 110, to: 44, long: 0.28, gain: 0.8 }); N(a, o, t + 0.06, { from: 700, to: 2300, q: 4, long: 0.09, gain: 0.25 }); }, { gap: 0.1 });
  d('warble', (a, o, t) => T(a, o, t, { pitch: 900, to: 260, long: 0.5, gain: 0.25, wobble: 0.2, rate: 13 }));
  d('suckin', (a, o, t) => { N(a, o, t, { from: 200, to: 1600, q: 1.4, up: 1.3, long: 0.35, gain: 0.55 }); N(a, o, t + 1.9, { from: 1800, to: 200, q: 1, up: 0.05, long: 0.9, gain: 0.55 }); });
  d('fall', (a, o, t) => T(a, o, t, { pitch: 1300, to: 180, up: 0.02, long: 0.65, gain: 0.2 }), { gap: 0.12 });
  d('beeps', (a, o, t) => { for (let i = 0; i < 3; i++) T(a, o, t + i * 0.38, { wave: 'square', pitch: 440, long: 0.05, gain: 0.07 }); });
  d('drop', (a, o, t) => { T(a, o, t, { pitch: 160, to: 40, long: 0.28, gain: 0.8 }); T(a, o, t, { wave: 'sawtooth', pitch: 880, to: 110, long: 0.2, gain: 0.09 }); });
  d('move', (a, o, t) => struck(a, o, t, { pitch: 1047, rings: [1, 2.4], long: 0.12, gain: 0.14 })); d('pick', (a, o, t) => [784, 1175].forEach((p, i) => struck(a, o, t + i * 0.06, { pitch: p, rings: [1, 2, 3], long: 0.35, gain: 0.18 })));
  app.sound.steady('spray', (a, o, t) => air(a, o, t, { from: 3200, q: 0.5 })); app.sound.steady('rain', (a, o, t) => air(a, o, t, { from: 5200, q: 0.4 })); app.sound.steady('wind', (a, o, t) => air(a, o, t, { from: 420, q: 1.6 }));
  app.sound.steady('engine', (a, o, t) => { const s = a.createOscillator(), f = a.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.value = 60; f.type = 'lowpass'; f.frequency.value = 480; s.connect(f); f.connect(o); s.start(t); return (v, n) => s.frequency.setTargetAtTime(v.pitch ?? 60, n, 0.08); });
  app.sound.steady('hum', (a, o, t) => { const s = a.createOscillator(), l = a.createOscillator(), m = a.createGain(); s.frequency.value = 220; l.frequency.value = 5.5; m.gain.value = 26; l.connect(m); m.connect(s.frequency); s.connect(o); s.start(t); l.start(t); return null; });
}

// "Here comes the bride", Wagner 1850, in F: [semitones above F, sixteenths]
const TUNE = [[-5, 4], [0, 3], [0, 1], [0, 8], [-5, 4], [2, 3], [-1, 1], [0, 8], [-5, 4], [0, 3], [5, 1], [5, 4], [4, 3], [2, 1], [0, 4], [-1, 3], [0, 1], [2, 8], [-5, 4], [0, 3], [0, 1], [0, 8], [-5, 4], [2, 3], [-1, 1], [0, 8], [-5, 4], [0, 3], [4, 1], [7, 4], [4, 3], [0, 1], [-3, 4], [2, 3], [4, 1], [0, 8]];
const AT = []; { let s = 0; for (const [n, l] of TUNE) { AT[s] = [n, l]; s += l; } }
const CHORDS = [[0, 4, 7], [0, 4, 7], [-5, -1, 2], [0, 4, 7], [0, 4, 7], [-7, -3, 0], [0, 4, 7], [-5, -1, 2], [0, 4, 7], [0, 4, 7], [-5, -1, 2], [0, 4, 7], [0, 4, 7], [0, 4, 7], [2, 5, 9], [0, 4, 7]];   // two a bar

/** The organist. The further the wedding gets, the faster and the stranger they play. */
export class Organ {
  constructor(app) { this.app = app; this.mode = 'title'; this.heat = 0; this.band = new Band({ bpm: 88, per: 4, play: (s, t, a, o) => this.note(s, t, a, o) }); app.sound.ready((ac, buses) => { this.pipe = ac.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.55, 0.32, 0.4, 0.08, 0.16, 0.04, 0.14])); this.band.start(ac, buses.music); }); }
  screen(name) { this.where = name; }
  tick(app, w, S) {
    const playing = app.screen === 'play', act = w ? Math.min(3, w.act) : 0; this.act = act; this.boss = !!w?.boss; this.hush = !!w && playing && (w.phase === 'ask' || w.over); this.bpm = w ? 104 + Math.min(24, w.i) * 3.9 + (this.boss ? 8 : 0) : 84; this.band.bpm += (this.bpm - this.band.bpm) * 0.04; this.title = !w || !playing; this.band.tick();
    if (!playing || !w) return; const h = (n, o) => app.sound.hold(n, o); h('spray', { gain: w.me.spray ? 0.6 : 0 }); h('rain', { gain: S.day > 0.4 && S.day < 1.6 ? 0.07 : 0 }); h('wind', { gain: Math.min(0.32, Math.hypot(w.wind.x, w.wind.y) * 0.03), from: 300 + Math.hypot(w.wind.x, w.wind.y) * 45 }); const mo = w.foes.find((f) => f.k === 'mower'); h('engine', { gain: mo ? 0.16 : 0, pitch: mo ? 48 + Math.hypot(mo.vx, mo.vy) * 6 : 50 }); h('hum', { gain: w.foes.some((f) => f.k === 'ufo') ? 0.09 : 0 });
  }
  org(a, o, t, st, long, gain, oct = 1) { const s = a.createOscillator(), g = a.createGain(); s.setPeriodicWave(this.pipe); s.frequency.value = 349.23 * oct * 2 ** (st / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.setValueAtTime(gain, t + long * 0.8); g.gain.linearRampToValueAtTime(0, t + long); s.connect(g); g.connect(o); s.start(t); s.stop(t + long + 0.02); }
  note(step, t, a, o) {
    if (this.hush) { if (step % 32 === 0) this.org(a, o, t, 0, 1.6, 0.03, 0.5); return; }
    const s = step % 128, act = this.act ?? 0, six = this.band.long, minor = (n) => (act === 1 || (this.boss && act !== 2) ? ({ 4: 3, '-3': -4, '-1': -1, 9: 8 }[n] ?? n) : n), lift = act === 3 ? (Math.floor(step / 128) % 3) * 2 : 0, calm = this.title;
    const hit = AT[s]; if (hit) { const n = minor(hit[0]) + lift, long = hit[1] * six * 0.92; this.org(a, o, t, n, long, calm ? 0.075 : 0.085); if (act >= 1 && !calm) this.org(a, o, t, n, long, 0.035, 2); if (act === 2) tone(a, o, t, { wave: 'square', pitch: 349.23 * 2 ** ((n + 12) / 12), long: Math.min(0.12, long), gain: 0.03 }); if (act === 3) tone(a, o, t, { wave: 'sawtooth', pitch: 349.23 * 2 ** ((n + 12.12) / 12), long: Math.min(0.2, long), gain: 0.028 }); }
    const ch = CHORDS[Math.floor(s / 8)].map((n) => minor(n) + lift); if (s % 8 === 0) { if (calm || act === 0) for (const n of ch) this.org(a, o, t, n, six * 7.4, 0.026, 0.5); this.org(a, o, t, ch[0] - (ch[0] > 0 ? 12 : 0), six * (calm ? 7 : 3), 0.075, 0.25); }
    if (calm) return;
    const bass = (n, l, g = 0.2) => tone(a, o, t, { wave: 'triangle', pitch: 87.3 * 2 ** (n / 12), long: l, gain: g }), kick = (g = 0.55) => tone(a, o, t, { pitch: 150, to: 42, long: 0.14, gain: g }), snare = (g = 0.2) => { noise(a, o, t, { from: 1900, q: 0.6, long: 0.09, gain: g }); tone(a, o, t, { pitch: 210, to: 140, long: 0.06, gain: g * 0.7 }); }, hat = (g = 0.05, l = 0.02) => noise(a, o, t, { kind: 'highpass', from: 7500, long: l, gain: g });
    if (act === 0) { if (s % 8 === 4) for (const n of ch) this.org(a, o, t, n, six * 1.6, 0.03, 1); if (s % 4 === 0) bass(ch[0] + (s % 8 ? -5 : 0), 0.14); if ((this.band.bpm > 112 || this.boss) && s % 8 === 0) kick(0.4); if ((this.band.bpm > 116 || this.boss) && s % 4 === 2) hat(); if ((this.band.bpm > 119 || this.boss) && s % 8 === 4) snare(0.11); }
    if (act === 1) { if (s % 8 === 0 || s % 16 === 6 || s % 16 === 10) kick(0.5); if (s % 8 === 4) snare(0.2); if (s % 2 === 0) hat(0.04); if (s % 2 === 0) bass(ch[0] + (s % 4 ? 0 : -12) + 12, 0.09, 0.18); if (s % 8 === 6) for (const n of ch) this.org(a, o, t, n + 12, six * 1.2, 0.028); }
    if (act === 2) { if (s % 4 === 0) kick(0.62); if (s % 8 === 4) { snare(0.16); noise(a, o, t, { from: 1200, q: 1.2, long: 0.06, gain: 0.16 }); } if (s % 4 === 2) hat(0.09, 0.05); else hat(0.025); bass(ch[0] + (s % 2 ? 12 : 0), 0.07, s % 4 === 0 ? 0.1 : 0.2); if ([3, 6, 11, 14].includes(s % 16)) for (const n of ch) tone(a, o, t, { wave: 'sawtooth', pitch: 349.23 * 2 ** (n / 12), long: 0.06, gain: 0.035 }); }
    if (act === 3) { const b = s % 32; if ([0, 6, 10, 16, 19, 22, 26].includes(b)) kick(0.6); if ([4, 12, 20, 28, 15, 31].includes(b)) snare(0.24); hat(s % 2 ? 0.03 : 0.06); bass(ch[s % 3] + (s % 4 === 3 ? 12 : 0), 0.06, 0.2); const n = ch[s % 3] + 12 * (Math.floor(s / 3) % 3); tone(a, o, t, { wave: 'square', pitch: 349.23 * 2 ** (n / 12), long: 0.05, gain: 0.026 }); }
  }
}
