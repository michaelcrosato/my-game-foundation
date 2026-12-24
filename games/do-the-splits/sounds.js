// Rubber, air, water and a marker pen; and under them a street dance in the manner of budots, 140 beats a minute.
import { tone, noise, struck } from '../../shelf/synth.js';

const STEP = 60 / 140 / 4, NOTE = (n) => 440 * 2 ** (n / 12), SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
export function sounds(app) {
  const S = app.sound;
  // a wet pip out of a fist, one step higher for every one in a row
  S.define('spit', (ac, out, t, { run = 1, good = 1, fat = false }) => { const p = NOTE(SCALE[Math.min(SCALE.length - 1, run - 1)] - 9) * (fat ? 0.5 : 1); tone(ac, out, t, { wave: 'sine', pitch: p * 0.45, to: p * 1.9, up: 0.012, long: 0.11, gain: 0.5 * (0.5 + good / 2) }); tone(ac, out, t + 0.05, { wave: 'triangle', pitch: p * 2, to: p * 2.02, long: 0.22 * good + 0.04, gain: 0.2 * good }); noise(ac, out, t, { from: 500, to: 3800, q: 0.9, long: 0.16, gain: 0.34 }); noise(ac, out, t + 0.07, { kind: 'highpass', from: 3500, long: 0.24, gain: 0.09 }); }, { gap: 0.02 });
  S.define('bonk', (ac, out, t) => { tone(ac, out, t, { pitch: 190, to: 52, long: 0.26, gain: 0.7 }); for (let i = 0; i < 4; i++) tone(ac, out, t + 0.06 + i * 0.075, { wave: 'sawtooth', pitch: 330 - i * 45, to: 250 - i * 40, up: 0.02, long: 0.05, gain: 0.07 }); noise(ac, out, t, { from: 260, q: 0.6, long: 0.2, gain: 0.5 }); });
  S.define('wide', (ac, out, t, { pitch }) => { const o = tone(ac, out, t, { wave: 'sawtooth', pitch: 310 * pitch, to: 720 * pitch, up: 0.05, long: 0.07, gain: 0.035, wobble: 0.08, rate: 48 }); return o; });
  S.define('side', (ac, out, t, { hard = 5 }) => { tone(ac, out, t, { pitch: 150, to: 74, long: 0.17, gain: Math.min(0.5, 0.15 + hard * 0.03) }); noise(ac, out, t, { from: 700, to: 300, long: 0.12, gain: 0.2 }); });
  S.define('brush', (ac, out, t) => { tone(ac, out, t, { wave: 'sawtooth', pitch: 520, to: 410, up: 0.02, long: 0.1, gain: 0.06, wobble: 0.12, rate: 60 }); });
  S.define('rub', (ac, out, t, { pitch }) => { tone(ac, out, t, { wave: 'square', pitch: 260 * pitch, to: 390 * pitch, up: 0.03, long: 0.08, gain: 0.035, wobble: 0.1, rate: 70 }); tone(ac, out, t, { pitch: 120, to: 80, long: 0.1, gain: 0.2 }); });
  S.define('land', (ac, out, t, { hard = 6 }) => { noise(ac, out, t, { kind: 'lowpass', from: 2400, to: 300, long: 0.42, gain: Math.min(0.7, hard * 0.06) }); tone(ac, out, t, { pitch: 90, to: 45, long: 0.2, gain: 0.45 }); });
  S.define('jump', (ac, out, t) => { tone(ac, out, t, { pitch: 180, to: 620, up: 0.05, long: 0.3, gain: 0.16 }); });
  S.define('astride', (ac, out, t) => { tone(ac, out, t, { wave: 'sawtooth', pitch: 480, to: 940, up: 0.06, long: 0.12, gain: 0.09, wobble: 0.1, rate: 40 }); });
  S.define('nip', (ac, out, t, { mine = true }) => { const p = mine ? 330 : 220; tone(ac, out, t, { pitch: p * 0.5, to: p * (mine ? 3.2 : 0.4), up: 0.02, long: 0.24, gain: 0.6 }); noise(ac, out, t, { from: 400, to: mine ? 5200 : 180, q: 0.8, long: 0.32, gain: 0.5 }); for (let i = 0; i < 3; i++) tone(ac, out, t + 0.1 + i * 0.06, { wave: 'triangle', pitch: p * (mine ? 2 + i * 0.5 : 1.6 - i * 0.3), long: 0.1, gain: 0.16 }); });
  S.define('burst', (ac, out, t) => { tone(ac, out, t, { pitch: 300, to: 130, long: 0.12, gain: 0.5 }); struck(ac, out, t, { pitch: 620, rings: [1, 1.6], long: 0.15, gain: 0.16 }); });
  S.define('count', (ac, out, t, { left = 1 }) => { struck(ac, out, t, { pitch: 780, rings: [1, 2.1, 3.3], long: 0.1, gain: 0.4 }); });
  S.define('go', (ac, out, t) => { tone(ac, out, t, { wave: 'sawtooth', pitch: 380, to: 420, up: 0.03, long: 0.5, gain: 0.12, wobble: 0.02, rate: 30 }); tone(ac, out, t, { wave: 'sawtooth', pitch: 476, to: 520, up: 0.03, long: 0.5, gain: 0.1 }); noise(ac, out, t, { from: 600, to: 2600, q: 0.5, up: 0.1, long: 0.7, gain: 0.35 }); });
  S.define('home', (ac, out, t, { place = 1 }) => { [0, 4, 7, 12].slice(0, place === 1 ? 4 : place < 4 ? 3 : 2).forEach((n, i) => { tone(ac, out, t + i * STEP * 2, { wave: 'square', pitch: NOTE(n), long: 0.16, gain: 0.1 }); tone(ac, out, t + i * STEP * 2, { wave: 'triangle', pitch: NOTE(n - 12), long: 0.24, gain: 0.25 }); }); noise(ac, out, t, { kind: 'lowpass', from: 1400, to: 200, up: 0.05, long: 1.1, gain: 0.4 }); });
  // the window
  S.define('pen', (ac, out, t, { pitch }) => { tone(ac, out, t, { wave: 'triangle', pitch: 2500 * pitch, to: 3100, up: 0.015, long: 0.05, gain: 0.03, wobble: 0.05, rate: 90 }); noise(ac, out, t, { from: 4200, q: 2, long: 0.09, gain: 0.05 }); }, { gap: 0.05 });
  S.define('tap', (ac, out, t) => { struck(ac, out, t, { pitch: 420, rings: [1, 1.5, 2.3], long: 0.08, gain: 0.25 }); });
  S.define('wipe', (ac, out, t) => { tone(ac, out, t, { wave: 'sawtooth', pitch: 900, to: 1500, up: 0.2, long: 0.28, gain: 0.05, wobble: 0.06, rate: 55 }); noise(ac, out, t, { from: 900, to: 3200, q: 0.7, up: 0.15, long: 0.4, gain: 0.3 }); });

  const hiss = (ac) => { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let s = 77; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; } const n = ac.createBufferSource(); n.buffer = b; n.loop = true; n.start(); return n; };
  // the fan that keeps you full of air: a drone of blades with breath in it
  S.steady('blower', (ac, out) => { const a = ac.createOscillator(), b = ac.createOscillator(), n = hiss(ac), f = ac.createBiquadFilter(), g = ac.createGain(), h = ac.createGain(); a.type = 'sawtooth'; b.type = 'triangle'; f.type = 'bandpass'; f.Q.value = 1.2; g.gain.value = 0.16; h.gain.value = 0.7; a.connect(g); b.connect(g); g.connect(out); n.connect(f); f.connect(h); h.connect(out); a.start(); b.start(); return (v, t) => { const p = 78 + v.speed * 3.1 - v.open * 26; a.frequency.setTargetAtTime(p, t, 0.05); b.frequency.setTargetAtTime(p * 2.01, t, 0.05); f.frequency.setTargetAtTime(420 + v.speed * 34, t, 0.06); }; });
  S.steady('wind', (ac, out) => { const n = hiss(ac), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7; n.connect(f); f.connect(out); return (v, t) => f.frequency.setTargetAtTime(300 + v.speed * 22 + v.push * 60, t, 0.2); }, { fade: 0.2 });
  S.steady('chop', (ac, out) => { const n = hiss(ac), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), m = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 900; l.type = 'sine'; m.gain.value = 0.5; g.gain.value = 0.5; l.connect(m); m.connect(g.gain); n.connect(f); f.connect(g); g.connect(out); l.start(); return (v, t) => l.frequency.setTargetAtTime(2 + v.speed * 0.22, t, 0.1); });
  S.steady('creak', (ac, out) => { const a = ac.createOscillator(), l = ac.createOscillator(), m = ac.createGain(), g = ac.createGain(); a.type = 'sawtooth'; a.frequency.value = 640; l.frequency.value = 17; m.gain.value = 180; g.gain.value = 0.4; l.connect(m); m.connect(a.frequency); a.connect(g); g.connect(out); a.start(); l.start(); return null; });
}

/** Written a little ahead of time, a sixteenth at a time, from the draw loop: it stops when the page does. */
export function playMusic(app) {
  let ac = null, bus = null, at = 0, n = 0; app.sound.ready((a, b) => { ac = a; bus = b.music; at = a.currentTime + 0.1; });
  const RIFFS = [[7, null, 7, 10, null, 7, null, 5, 7, null, 10, 12, null, 10, 7, null], [0, null, null, 0, 3, null, 5, null, 7, null, null, 5, 3, null, 0, null], [12, 12, null, 10, null, 12, null, 7, null, 10, 10, null, 7, null, 5, 3]], ROOT = [0, 0, -4, -2];
  return ({ world, screen, held }) => {
    if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (at < now - 0.2) at = now + 0.05;
    const me = world?.boats[0], race = screen === 'play' && me, run = race ? me.run : 0, late = race && world.course.long - me.s < 700, quiet = screen === 'pause' || screen === 'settings' || screen === 'controls', waiting = race && world.go > 0;
    while (at < now + 0.16) {
      const s = n % 16, bar = Math.floor(n / 16), g = ac.createGain(); g.gain.value = 1; g.connect(bus); const root = ROOT[Math.floor(bar / 2) % 4], t = at;
      if (s % 4 === 0 && !quiet) { tone(ac, g, t, { pitch: 150, to: 43, long: 0.15, gain: waiting ? 0.35 : 0.62 }); noise(ac, g, t, { from: 2500, long: 0.012, gain: 0.12 }); }
      if (s % 4 === 2 && !waiting) tone(ac, g, t, { wave: 'sawtooth', pitch: NOTE(root - 36), to: NOTE(root - 36) * 0.98, up: 0.008, long: quiet ? 0.08 : 0.12, gain: quiet ? 0.05 : 0.17 });
      if ([3, 6, 11, 14].includes(s)) struck(ac, g, t, { pitch: s === 11 ? 940 : 1180, rings: [1, 2.4], long: 0.05, gain: quiet ? 0.05 : 0.13 });
      if ((s === 4 || s === 12) && !quiet && (race || bar % 2)) noise(ac, g, t, { from: 1700, q: 0.8, long: 0.09, gain: 0.2 });
      if (race && !waiting && s % 2 && (run > 3 || late)) noise(ac, g, t, { kind: 'highpass', from: 7500, long: 0.025, gain: 0.07 });
      // tiw tiw: thin, high and cheeky; the longer your run, the more of it
      const riff = RIFFS[Math.floor(bar / 4) % 3], k = riff[s], on = race ? run > 2 || late || bar % 4 === 3 : screen === 'title' ? bar % 4 > 1 : screen === 'over'; if (k !== null && on && !quiet && !waiting) { const p = NOTE(k + root + 12); tone(ac, g, t, { wave: 'square', pitch: p * 1.5, to: p, up: 0.004, long: 0.075, gain: run > 7 ? 0.075 : 0.05 }); if (run > 7 || late) tone(ac, g, t + STEP / 2, { wave: 'square', pitch: p * 3, to: p * 2, up: 0.004, long: 0.04, gain: 0.035 }); }
      app.env.setTimeout(() => g.disconnect?.(), 1500); at += STEP; n++;
    }
  };
}
