// The sounds of an attic in a snowstorm, and a music box that is only awake as long as you are.
import { tone, noise, struck, air } from '../../shelf/synth.js';
import { THINGS, GUESTS } from './stuff.js';
const TUNE = [[3, 5, 8], [7, 0, 5], [6, 0, 4], [5, 0, 0], [4, 6, 8], [5, 0, 3], [2, 4, 3], [2, 0, 0], [3, 5, 8], [9, 0, 7], [8, 0, 6], [5, 0, 0], [6, 4, 2], [5, 3, 1], [2, 0, 7], [1, 0, 0]], CHORD = [1, 5, 4, 1, 4, 1, 2, 5, 1, 5, 6, 1, 4, 1, 5, 1], STEPS = [0, 2, 4, 5, 7, 9, 11];
const note = (d) => 293.66 * 2 ** ((STEPS[(d - 1) % 7] + 12 * Math.floor((d - 1) / 7)) / 12);
/** What a thing says when it's picked up or lands: wood, cloth, glass, brass. */
const bodyOf = (kind) => (kind.startsWith?.('fold') || THINGS[kind]?.parts?.[0]?.[4] === 's' ? 'soft' : /jar|fish|mirror|lamp|stars|cocoa/.test(kind) ? 'glass' : /balloons/.test(kind) ? 'rubber' : /gramo/.test(kind) ? 'brass' : /books|biscuits|plant|boat/.test(kind) ? 'small' : /piano/.test(kind) ? 'piano' : GUESTS[kind] ? 'guest' : 'wood');
export function sounds(app) {
  const S = app.sound, d = (...a) => S.define(...a);
  d('flump', (ac, o, t, { size = 1 }) => { noise(ac, o, t, { kind: 'lowpass', from: 420, to: 90, up: 0.03, long: 0.34, gain: 0.6, q: 0.5 }); noise(ac, o, t, { from: 1500, to: 500, up: 0.02, long: 0.22, gain: 0.1, q: 0.6 }); tone(ac, o, t, { pitch: 92 / size, to: 48, up: 0.01, long: 0.2, gain: 0.3 }); });
  d('fling', (ac, o, t) => { noise(ac, o, t, { from: 380, to: 1500, up: 0.12, long: 0.42, gain: 0.2, q: 0.8 }); noise(ac, o, t + 0.05, { kind: 'highpass', from: 3000, up: 0.05, long: 0.15, gain: 0.03 }); });
  d('rustle', (ac, o, t) => { for (let i = 0; i < 3; i++) noise(ac, o, t + i * 0.055, { from: 1700 + i * 500, to: 900, up: 0.01, long: 0.07, gain: 0.13, q: 0.9 }); });
  d('wood', (ac, o, t, { pitch, hard = 1 }) => { struck(ac, o, t, { pitch: 150 * pitch, rings: [1, 2.3, 3.9], long: 0.13, gain: 0.34 * hard, bright: 0.45 }); noise(ac, o, t, { kind: 'lowpass', from: 700, to: 200, long: 0.07, gain: 0.3 * hard }); });
  d('soft', (ac, o, t, { hard = 1 }) => { noise(ac, o, t, { kind: 'lowpass', from: 600, to: 130, up: 0.015, long: 0.2, gain: 0.42 * hard, q: 0.5 }); });
  d('glass', (ac, o, t, { pitch, hard = 1 }) => { struck(ac, o, t, { pitch: 1250 * pitch, rings: [1, 2.32, 4.25], long: 0.35, gain: 0.09 * hard, bright: 0.5 }); noise(ac, o, t, { kind: 'lowpass', from: 500, long: 0.05, gain: 0.2 * hard }); });
  d('rubber', (ac, o, t, { pitch }) => { tone(ac, o, t, { wave: 'triangle', pitch: 520 * pitch, to: 760, up: 0.02, long: 0.1, gain: 0.09 }); tone(ac, o, t + 0.09, { wave: 'triangle', pitch: 700, to: 460, up: 0.01, long: 0.09, gain: 0.07 }); });
  d('brass', (ac, o, t, { hard = 1 }) => { struck(ac, o, t, { pitch: 330, rings: [1, 1.51, 2.4, 3.1], long: 0.3, gain: 0.1 * hard }); noise(ac, o, t, { kind: 'lowpass', from: 600, long: 0.06, gain: 0.3 * hard }); });
  d('small', (ac, o, t, { pitch, hard = 1 }) => { noise(ac, o, t, { from: 900 * pitch, to: 300, long: 0.06, gain: 0.3 * hard }); });
  d('piano', (ac, o, t, { hard = 1 }) => { [1, 5, 8, 10].forEach((n, i) => struck(ac, o, t + i * 0.012, { pitch: note(n) / 2, rings: [1, 2, 3, 4.1], long: 0.9, gain: 0.08 * hard, bright: 0.5 })); noise(ac, o, t, { kind: 'lowpass', from: 300, long: 0.12, gain: 0.35 * hard }); });
  // a voice: a throat, and a mouth that opens
  d('voice', (ac, o, t, { pitch, say = 'hm' }) => { const P = 260 * pitch, cry = { hm: [[0, 1, 1.25, 0.12], [0.13, 1.25, 1.12, 0.16]], hello: [[0, 1, 1.35, 0.09], [0.11, 1.35, 1.5, 0.08], [0.21, 1.5, 1.2, 0.18]], eek: [[0, 1.4, 2, 0.1], [0.1, 2, 1.3, 0.14]], ahh: [[0, 1.5, 1.1, 0.42]], brr: [[0, 1.1, 1.05, 0.07], [0.08, 1.1, 1.05, 0.07], [0.16, 1.1, 1, 0.12]] }[say]; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(500 + 400 * pitch, t); f.frequency.linearRampToValueAtTime(900 + 700 * pitch, t + 0.12); f.connect(o); for (const [w, a, b, l] of cry) { tone(ac, f, t + w, { wave: 'triangle', pitch: P * a, to: P * b, up: 0.02, long: l, gain: 0.5 / Math.max(0.8, pitch ** 0.5), wobble: 0.015, rate: 9 }); tone(ac, f, t + w, { wave: 'sawtooth', pitch: P * a, to: P * b, up: 0.03, long: l, gain: 0.09 }); } }, { bus: 'voice', gap: 0.06 });
  d('knock', (ac, o, t) => { for (let i = 0; i < 3; i++) { struck(ac, o, t + i * 0.17, { pitch: 340, rings: [1, 2.1, 3.7], long: 0.07, gain: 0.28 }); noise(ac, o, t + i * 0.17, { from: 1200, long: 0.03, gain: 0.2 }); } });
  d('gust', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 430, to: 620, up: 0.08, long: 0.16, gain: 0.03, wobble: 0.05, rate: 22 }); noise(ac, o, t + 0.05, { from: 420, to: 900, up: 0.25, long: 0.9, gain: 0.26, q: 1.6 }); noise(ac, o, t + 1.1, { kind: 'lowpass', from: 500, long: 0.08, gain: 0.35 }); });
  const chime = (ac, o, t, n, g = 0.11, l = 0.9) => struck(ac, o, t, { pitch: note(n) * 2, rings: [1, 2.76, 5.4], long: l, gain: g, bright: 0.28 });
  d('tick', (ac, o, t, { nth = 1 }) => chime(ac, o, t, [1, 3, 5, 8][nth] ?? 5, 0.09, 0.5));
  d('snug', (ac, o, t) => { [1, 3, 5, 8].forEach((n, i) => chime(ac, o, t + i * 0.085, n, 0.12, 1.1)); });
  d('ready', (ac, o, t) => { chime(ac, o, t, 5, 0.1, 1.2); chime(ac, o, t + 0.22, 8, 0.1, 1.6); });
  d('click', (ac, o, t) => { noise(ac, o, t, { from: 2600, long: 0.018, gain: 0.5 }); struck(ac, o, t + 0.01, { pitch: 900, rings: [1, 2.7], long: 0.03, gain: 0.14 }); });
  d('notyet', (ac, o, t) => { noise(ac, o, t, { from: 2600, long: 0.018, gain: 0.4 }); tone(ac, o, t + 0.12, { wave: 'triangle', pitch: 330, to: 300, up: 0.02, long: 0.14, gain: 0.12 }); tone(ac, o, t + 0.3, { wave: 'triangle', pitch: 262, to: 240, up: 0.02, long: 0.22, gain: 0.12 }); });
  d('morning', (ac, o, t) => { [5, 8, 10, 12, 15].forEach((n, i) => chime(ac, o, t + i * 0.16, n, 0.06, 1.6)); for (let i = 0; i < 4; i++) tone(ac, o, t + 0.9 + i * 0.13, { pitch: 2300 + (i % 2) * 500, to: 2900, up: 0.01, long: 0.06, gain: 0.03 }); });
  d('creak', (ac, o, t) => { tone(ac, o, t, { wave: 'sawtooth', pitch: 95, to: 140, up: 0.05, long: 0.2, gain: 0.03, wobble: 0.12, rate: 30 }); });
  d('pop', (ac, o, t) => { noise(ac, o, t, { from: 1800, to: 500, long: 0.07, gain: 0.7 }); tone(ac, o, t + 0.05, { wave: 'triangle', pitch: 900, to: 180, up: 0.02, long: 0.5, gain: 0.08, wobble: 0.1, rate: 18 }); });
  d('blown', (ac, o, t) => { for (let i = 0; i < 4; i++) noise(ac, o, t + i * 0.12, { from: 700 + i * 160, up: 0.05, long: 0.06, gain: 0.12 }); });
  d('drip', (ac, o, t) => { for (let i = 0; i < 3; i++) tone(ac, o, t + i * 0.24, { pitch: 900 - i * 90, to: 1500, up: 0.005, long: 0.06, gain: 0.12 }); });
  d('pat', (ac, o, t) => noise(ac, o, t, { kind: 'lowpass', from: 400, long: 0.05, gain: 0.16 }));
  d('menu', (ac, o, t) => struck(ac, o, t, { pitch: 620, rings: [1, 2.4], long: 0.06, gain: 0.12 }));
  d('box', (ac, o, t, { n = 1, long = 1.5 }) => struck(ac, o, t, { pitch: note(n) * 2, rings: [1, 2.76, 5.4], long, gain: 0.12, bright: 0.2 }), { bus: 'music', gap: 0 });
  d('low', (ac, o, t, { n = 1, long = 1.8 }) => { tone(ac, o, t, { wave: 'triangle', pitch: note(n) / 2, up: 0.05, long, gain: 0.09 }); tone(ac, o, t, { pitch: note(n + 4) / 2, up: 0.09, long, gain: 0.035 }); }, { bus: 'music', gap: 0 });
  d('hum', (ac, o, t, { pitch }) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(o); tone(ac, f, t, { wave: 'triangle', pitch, up: 0.35, long: 1.5, gain: 0.05, wobble: 0.006, rate: 4.5 }); }, { bus: 'music', gap: 0 });
  S.steady('storm', (ac, out, t) => air(ac, out, t, { from: 380, q: 1.4 }));
}
const pan = (e) => Math.max(-0.6, Math.min(0.6, ((e.x ?? 9) - 9) / 14)), say = (e, what) => ({ as: 'voice', pitch: GUESTS[e.kind]?.voice ?? 1, say: what, pan: pan(e) });
const big = (e) => 1.25 - 0.5 * (THINGS[e.kind]?.heavy ?? 0.3);
const HEARD = {
  land: (e) => ({ as: GUESTS[e.kind] ? 'soft' : e.soft ? 'soft' : bodyOf(e.kind), pitch: big(e), hard: Math.min(1, 0.25 + e.v * 0.06), pan: pan(e) }), pick: (e) => (GUESTS[e.kind] ? say(e, 'hm') : { as: bodyOf(e.kind), pitch: big(e) * 1.25, hard: 0.45, pan: pan(e) }), drop: null,
  flump: (e) => ({ as: 'flump', size: Math.min(1.6, e.long / 7), pan: pan(e) }), fling: (e) => ({ as: 'fling', pan: pan(e) }), lift: 'rustle', unfold: 'rustle', lain: null, knock: 'knock', enter: 'gust', hello: (e) => say(e, 'hello'), found: 'creak',
  wish: (e) => (e.nth < e.of ? { as: 'tick', nth: e.nth } : null), snug: 'snug', ready: 'ready', out: 'click', notyet: 'notyet', morning: 'morning', night: null, pop: 'pop', blown: 'blown', melt: 'drip', pat: 'pat',
};
export const heard = Object.fromEntries(Object.entries(HEARD).map(([k, v]) => [k, v === null ? null : (e) => { const o = typeof v === 'function' ? v(e) : v, q = typeof o === 'string' ? { as: o } : o; return q && { ...q, gain: (q.gain ?? 1) * 1.75 }; }]));
let beat = -1, next = 0;
/** Called once a picture: the wind, and the tune. When the light is out, everybody hums along. */
export function play(app, w, clock, dark) {
  const S = app.sound; S.hold('storm', { gain: 0.05 + 0.03 * Math.sin(clock * 0.31) * Math.sin(clock * 0.17) + (dark > 0.5 ? 0.015 : 0.03), from: 360 + 160 * Math.sin(clock * 0.23) });
  if (clock < next && next - clock < 2) return; const out = !w || w.phase !== 'evening', gap = out ? 0.5 : 0.62; next = clock + gap; beat = (beat + 1) % 48; const bar = beat / 3 | 0, k = beat % 3, n = TUNE[bar][k], some = ((beat * 7919 + ((clock / 30) | 0) * 104729) % 100) / 100;
  if (n && (out || k === 0 || some < 0.42)) S.play('box', { n, gain: out ? 1.7 : 1.15 }); if (k === 0 && (out || bar % 2 === 0)) S.play('low', { n: CHORD[bar], gain: out ? 1.6 : 1.0 });
  if (out && w && k === 0) { const who = w.things.filter((t) => GUESTS[t.kind]); who.slice(0, 8).forEach((g, i) => { const c = [0, 2, 4][(i + bar) % 3], v = GUESTS[g.kind].voice; let p = note(CHORD[bar] + c); while (p > 330 * v) p /= 2; while (p < 150 * v) p *= 2; S.play('hum', { pitch: p, gain: 0.9, pan: pan(g), wait: i * 0.04 }); }); }
}
