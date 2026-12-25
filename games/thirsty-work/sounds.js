// Sounds made of water, wet leaves, hot iron and a kalimba.
import { tone, noise, struck, air } from '../../shelf/synth.js';

export function sounds(app) {
  const S = app.sound, def = (n, f, o) => S.define(n, f, o), J = () => 1 + (Math.random() - 0.5) * 0.06;
  S.steady('jet', (ac, out, t) => { const a = ac.createGain(), b = ac.createGain(); a.gain.value = 0.5; b.gain.value = 0.6; a.connect(out); b.connect(out); const u = air(ac, a, t, { from: 2600, q: 0.7 }), v = air(ac, b, t, { from: 620, q: 1.4 }); return (o, n) => { u({ from: 1900 + o.k * 1500 }, n); v({ from: 480 + o.k * 380 }, n); }; }, { fade: 0.03 });
  S.steady('belly', (ac, out, t) => { const u = air(ac, out, t, { from: 420, q: 0.6 }); return (o, n) => u({ from: 200 + o.v * 95 }, n); }, { fade: 0.04 });
  S.steady('rainfall', (ac, out, t) => { const a = air(ac, out, t, { from: 3400, q: 0.4 }); const g = ac.createGain(); g.gain.value = 0.7; g.connect(out); air(ac, g, t, { from: 500, q: 0.5 }); return () => a({}, 0); }, { fade: 0.6 });
  def('pat', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 980 * pitch, to: 1900 * pitch, up: 0.002, long: 0.05, gain: 0.2 }); noise(ac, o, t, { from: 3200 * pitch, q: 1.4, long: 0.035, gain: 0.2 }); }, { gap: 0.09 });
  def('flop', (ac, o, t) => { tone(ac, o, t, { pitch: 120, to: 48, long: 0.2, gain: 0.6 }); noise(ac, o, t, { from: 420, to: 180, q: 0.8, long: 0.2, gain: 0.4 }); });
  def('bowl', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 330 * pitch, rings: [1, 2.3, 3.9], long: 0.14, gain: 0.4, bright: 0.6 }); tone(ac, o, t, { pitch: 130, to: 60, long: 0.12, gain: 0.45 }); noise(ac, o, t, { from: 2400, long: 0.03, gain: 0.35 }); });
  def('clack', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 840 * pitch * J(), rings: [1, 2.7, 4.6], long: 0.08, gain: 0.34 }); noise(ac, o, t, { from: 3000, long: 0.02, gain: 0.2 }); }, { gap: 0.045 });
  def('strike', (ac, o, t) => [0, 4, 7, 12].forEach((n, i) => kal(ac, o, t + i * 0.06, 660 * 2 ** (n / 12), 0.26)));
  def('dive', (ac, o, t) => { tone(ac, o, t, { pitch: 190, to: 48, long: 0.32, gain: 0.55 }); noise(ac, o, t, { from: 500, to: 1900, q: 0.5, up: 0.02, long: 0.5, gain: 0.6 }); for (let i = 0; i < 6; i++) tone(ac, o, t + 0.2 + i * 0.055, { pitch: 500 + i * 130 * J(), to: 900 + i * 120, long: 0.05, gain: 0.1 }); });
  def('wade', (ac, o, t) => { noise(ac, o, t, { from: 700, to: 1300, q: 0.8, up: 0.008, long: 0.2, gain: 0.35 }); tone(ac, o, t + 0.03, { pitch: 300, to: 620, long: 0.08, gain: 0.14 }); });
  def('full', (ac, o, t) => { for (let i = 0; i < 4; i++) tone(ac, o, t + i * 0.05, { pitch: 260 + i * 90, to: 420 + i * 130, long: 0.055, gain: 0.2 }); });
  def('empty', (ac, o, t) => { for (let i = 0; i < 3; i++) { noise(ac, o, t + i * 0.09, { from: 900 - i * 180, q: 5, long: 0.05, gain: 0.3 }); tone(ac, o, t + i * 0.09, { pitch: 210 - i * 30, to: 130, long: 0.05, gain: 0.16 }); } }, { gap: 0.4 });
  def('ouch', (ac, o, t) => { noise(ac, o, t, { from: 5200, to: 2200, q: 0.8, long: 0.28, gain: 0.32 }); trumpet(ac, o, t + 0.01, [[0, 520], [0.07, 760], [0.2, 430]], 0.16); }, { gap: 0.3 });
  def('bonk', (ac, o, t) => { tone(ac, o, t, { pitch: 210, to: 90, long: 0.12, gain: 0.45 }); struck(ac, o, t, { pitch: 300, rings: [1, 1.6], long: 0.1, gain: 0.2 }); });
  def('grow', (ac, o, t, { pitch }) => { tone(ac, o, t, { wave: 'triangle', pitch: 220 * pitch, to: 560 * pitch, up: 0.01, long: 0.18, gain: 0.24 }); kal(ac, o, t + 0.12, 660 * pitch, 0.24); noise(ac, o, t, { from: 1100, to: 2600, q: 2, long: 0.16, gain: 0.12 }); }, { gap: 0.09 });
  def('wild', (ac, o, t) => { kal(ac, o, t, 990, 0.2); kal(ac, o, t + 0.07, 1320, 0.18); }, { gap: 0.6 });
  def('shrink', (ac, o, t) => tone(ac, o, t, { wave: 'triangle', pitch: 420, to: 170, long: 0.28, gain: 0.14 }), { gap: 0.2 });
  def('plant', (ac, o, t) => { noise(ac, o, t, { from: 380, q: 1, long: 0.09, gain: 0.5 }); tone(ac, o, t, { pitch: 170, to: 90, long: 0.09, gain: 0.35 }); kal(ac, o, t + 0.08, 440, 0.25); });
  def('dug', (ac, o, t) => { tone(ac, o, t, { pitch: 160, to: 640, long: 0.12, gain: 0.3 }); noise(ac, o, t, { from: 500, to: 1500, long: 0.12, gain: 0.3 }); });
  def('nope', (ac, o, t) => { tone(ac, o, t, { wave: 'triangle', pitch: 190, long: 0.07, gain: 0.3 }); tone(ac, o, t + 0.1, { wave: 'triangle', pitch: 150, long: 0.1, gain: 0.3 }); }, { gap: 0.2 });
  def('pick', (ac, o, t) => kal(ac, o, t, 587, 0.2));
  def('shoot-berry', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 760 * pitch, to: 360 * pitch, long: 0.045, gain: 0.13 }); noise(ac, o, t, { from: 1800, q: 2, long: 0.02, gain: 0.08 }); }, { gap: 0.045 });
  def('shoot-melon', (ac, o, t, { pitch }) => { tone(ac, o, t, { pitch: 120 * pitch, to: 300 * pitch, long: 0.12, gain: 0.34 }); noise(ac, o, t, { from: 600, to: 1500, q: 1.5, long: 0.12, gain: 0.16 }); });
  def('shoot-slap', (ac, o, t, { pitch }) => { noise(ac, o, t, { from: 500, to: 2600, q: 1, up: 0.03, long: 0.07, gain: 0.25 }); noise(ac, o, t + 0.08, { from: 1500 * pitch, q: 0.7, long: 0.06, gain: 0.5 }); tone(ac, o, t + 0.08, { pitch: 220 * pitch, to: 110, long: 0.08, gain: 0.35 }); });
  def('splat', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 250 * pitch, rings: [1, 1.9], long: 0.07, gain: 0.34 }); noise(ac, o, t, { from: 2600 * pitch, to: 900, q: 1, long: 0.2, gain: 0.34 }); for (let i = 0; i < 4; i++) tone(ac, o, t + 0.04 + i * 0.032 * J(), { pitch: (520 + i * 150) * J(), to: 300, long: 0.03, gain: 0.12 }); }, { gap: 0.05 });
  def('quench', (ac, o, t, { pitch }) => { noise(ac, o, t, { from: 6200 * pitch, to: 2400 * pitch, q: 0.7, long: 0.26, gain: 0.2 }); tone(ac, o, t, { pitch: 300 * pitch, to: 760 * pitch, long: 0.06, gain: 0.26 }); }, { gap: 0.04 });
  def('quench-big', (ac, o, t, { pitch }) => { noise(ac, o, t, { from: 4800, to: 900, q: 0.6, long: 0.8, gain: 0.4 }); tone(ac, o, t, { pitch: 150 * pitch, to: 40, long: 0.4, gain: 0.55 }); struck(ac, o, t, { pitch: 210 * pitch, rings: [1, 2.76, 5.4], long: 0.5, gain: 0.24 }); });
  def('leak', (ac, o, t) => { noise(ac, o, t, { from: 5200, to: 1200, q: 0.6, long: 0.6, gain: 0.36 }); for (let i = 0; i < 4; i++) tone(ac, o, t + i * 0.08, { pitch: 420 - i * 80, to: 240 - i * 40, long: 0.09, gain: 0.26 }); }, { gap: 0.12 });
  def('seed', (ac, o, t) => kal(ac, o, t, [784, 880, 1047, 1175][Math.floor(Math.random() * 4)], 0.13), { gap: 0.05 });
  def('sneak', (ac, o, t) => { tone(ac, o, t, { wave: 'sawtooth', pitch: 95, to: 150, long: 0.3, gain: 0.1, wobble: 0.08, rate: 18 }); });
  def('open', (ac, o, t) => { struck(ac, o, t, { pitch: 180, rings: [1, 2.4, 3.9, 5.7], long: 0.5, gain: 0.35 }); noise(ac, o, t + 0.06, { kind: 'lowpass', from: 260, to: 900, long: 0.7, gain: 0.7 }); });
  def('shut', (ac, o, t) => { struck(ac, o, t, { pitch: 130, rings: [1, 2.4, 4.1, 6.2], long: 0.7, gain: 0.45 }); tone(ac, o, t, { pitch: 90, to: 45, long: 0.2, gain: 0.5 }); });
  def('wave', (ac, o, t) => trumpet(ac, o, t, [[0, 330], [0.09, 494], [0.3, 494], [0.36, 660], [0.62, 640], [0.8, 420]], 0.26));
  def('clear', (ac, o, t) => [0, 4, 7, 9, 12].forEach((n, i) => kal(ac, o, t + i * 0.085, 440 * 2 ** (n / 12), 0.3)));
  def('dry', (ac, o, t) => { trumpet(ac, o, t, [[0, 400], [0.25, 360], [0.5, 300], [1.1, 170]], 0.24); noise(ac, o, t, { kind: 'lowpass', from: 500, to: 120, up: 0.1, long: 1.4, gain: 0.4 }); });
  def('rain', (ac, o, t) => { noise(ac, o, t, { kind: 'lowpass', from: 160, to: 60, up: 0.08, long: 2.2, gain: 0.95 }); tone(ac, o, t, { pitch: 58, to: 34, up: 0.05, long: 1.6, gain: 0.4 }); trumpet(ac, o, t + 0.7, [[0, 494], [0.1, 660], [0.32, 660], [0.4, 880], [0.8, 860], [1, 600]], 0.24); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => kal(ac, o, t + 1.2 + i * 0.1, 440 * 2 ** (n / 12), 0.28)); });

  let songs = null; S.ready((ac, buses) => { const loud = ac.createGain(); loud.gain.value = 1.5; loud.connect(buses.music); songs = { ac, out: loud, at: ac.currentTime + 0.1, n: 0, busy: 0 }; });
  /** Every frame: the water, the belly, the rain, and the tune a little ahead of time. */
  app.sing = (w, dt, posed) => {
    const me = w.who, jet = !posed && me.some((m) => m.spray > 0), belly = posed ? 0 : Math.max(0, ...me.map((m) => (m.slide ? Math.hypot(m.vx, m.vy) : 0))), play = app.screen === 'play';
    if (play) { S.hold('jet', { gain: jet ? 0.17 : 0, k: Math.max(0, ...me.map((m) => m.spray)) }); S.hold('belly', { gain: belly ? 0.24 : 0, v: belly }); S.hold('rainfall', { gain: w.rain ? Math.min(0.3, w.rain * 0.1) : 0 }); }
    if (!songs || S.asleep) return; const { ac } = songs, busy = posed ? 0.25 : w.over ? 0.3 : w.phase === 'calm' ? 0.4 : Math.min(1, 0.55 + w.hot.length / 40); songs.busy += (busy - songs.busy) * Math.min(1, dt * 0.8);
    if (songs.at < ac.currentTime - 0.5) songs.at = ac.currentTime + 0.05;
    while (songs.at < ac.currentTime + 0.18) { beat(songs, posed ? 0 : w.level); songs.at += (posed ? 0.168 : w.level === 2 ? 0.142 : 0.152) * (songs.n % 2 ? 0.94 : 1.06); songs.n++; }
  };
}

const kal = (ac, o, t, f, g) => { tone(ac, o, t, { pitch: f, up: 0.002, long: 0.5, gain: g }); tone(ac, o, t, { pitch: f * 2.98, up: 0.001, long: 0.09, gain: g * 0.32 }); tone(ac, o, t, { pitch: f * 5.4, up: 0.001, long: 0.04, gain: g * 0.18 }); };
function trumpet(ac, out, t, steps, gain) {
  const o = ac.createOscillator(), p = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), end = steps.at(-1)[0]; o.type = 'sawtooth'; p.type = 'square'; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1900, t + end * 0.5); f.frequency.linearRampToValueAtTime(800, t + end + 0.1);
  steps.forEach(([at, hz], i) => { for (const [q, k] of [[o, 1], [p, 1.006]]) i ? q.frequency.exponentialRampToValueAtTime(hz * k, t + at) : q.frequency.setValueAtTime(hz * k, t); }); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.03); g.gain.setValueAtTime(gain, t + end * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + end + 0.12);
  o.connect(f); const h = ac.createGain(); h.gain.value = 0.4; p.connect(h); h.connect(f); f.connect(g); g.connect(out); for (const q of [o, p]) { q.start(t); q.stop(t + end + 0.2); }
}

// the tune: a kalimba going round in twelves over a hopping bass, a shaker, and a second hand when it gets busy
const KEYS = [[0, 2, 4, 7, 9], [0, 2, 5, 7, 10], [0, 3, 5, 7, 10]], ROOT = [220, 246.9, 196], WALK = [[0, 5, -3, 7], [0, -2, 3, 5], [0, -4, -2, 3]];
const A = [4, null, 2, 3, null, 1, 4, null, 5, 3, 2, null], B = [null, 6, null, null, 7, null, null, 5, null, 6, null, 8], C = [2, null, 4, null, 5, 4, null, 2, null, 1, null, 3];
function beat(s, level) {
  const { ac, out, n, at: t, busy } = s, i = n % 12, bar = Math.floor(n / 12), step = WALK[level][Math.floor(bar / 2) % 4], key = KEYS[level], root = ROOT[level], hz = (d) => root * 2 ** ((key[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12), side = (n * 7) % 5;
  const line = Math.floor(bar / 4) % 2 ? C : A; if (line[i] !== null && !(busy < 0.35 && i % 3)) kal(ac, out, t, hz(line[i] + (bar % 4 === 3 ? 1 : 0)) * 2, 0.1 + (i % 6 === 0 ? 0.04 : 0));
  if (busy > 0.5 && B[i] !== null) kal(ac, out, t, hz(B[i]) * 2, 0.05 + busy * 0.03);
  if (i === 0 || i === 7 || (busy > 0.6 && i === 10)) tone(ac, out, t, { wave: 'triangle', pitch: (root / 4) * 2 ** ((step + (i === 10 ? 7 : 0)) / 12) * (root > 210 ? 1 : 1), up: 0.006, long: i ? 0.2 : 0.34, gain: 0.3 });
  if (busy > 0.36) noise(ac, out, t, { kind: 'highpass', from: 5200, up: 0.006, long: i % 3 === 0 ? 0.06 : 0.028, gain: (i % 3 === 0 ? 0.05 : 0.025) * (0.6 + busy * 0.6) });
  if (busy > 0.66 && (i === 0 || i === 4 || i === 6 || i === 9)) { tone(ac, out, t, { pitch: i % 6 ? 190 : 110, to: i % 6 ? 140 : 58, long: 0.11, gain: 0.2 * busy }); noise(ac, out, t, { from: 420 + side * 40, long: 0.03, gain: 0.07 }); }
}
