// What Lhota sounds like, made here: small two-strokes, a chain on an iron cleat, a tin shade, mud, card, one church bell,
// and a hammered dulcimer that plays a little busier each lap.
import { noise, struck, tone } from '../../shelf/synth.js';

export function makeSounds(app) {
  const S = app.sound; let engine = null, other = null, tyres = null, wind = null, next = 0, bar = 0, wasA = [], wasW = [];
  const out = (n) => { const c = app.match?.world.cars; if (!c) return {}; const a = c[n ?? 0], m = c[0], dx = a.x - m.x, dz = a.z - m.z, d = Math.hypot(dx, dz); return { gain: n ? Math.max(0, 1 - d / 55) ** 1.5 : 1, pan: n ? (dx * Math.cos(m.h) + dz * Math.sin(m.h)) / (d + 6) : 0 }; };
  const by = (name, make, o) => S.define(name, (ac, to, t, e) => { const p = out(e.car); if (p.gain < 0.03) return null; const g = ac.createGain(); g.gain.value = p.gain; if (ac.createStereoPanner) { const s = ac.createStereoPanner(); s.pan.value = Math.max(-1, Math.min(1, p.pan)); g.connect(s); s.connect(to); } else g.connect(to); return make(ac, g, t, e); }, o);
  // the bell: rung three times, then answered a fourth higher
  S.define('bell', (ac, to, t, { last }) => { struck(ac, to, t, { pitch: last ? 392 : 294, rings: [0.5, 1, 1.19, 1.5, 2, 2.52, 3.01], long: last ? 4.2 : 2.2, gain: 0.34, bright: 0.66 }); noise(ac, to, t, { from: 2600, long: 0.03, gain: 0.2 }); });
  S.define('lap', (ac, to, t, { last }) => { for (const k of last ? [0, 0.42] : [0]) struck(ac, to, t + k, { pitch: last ? 349 : 294, rings: [0.5, 1, 1.19, 1.5, 2, 2.52], long: 2.6, gain: 0.26, bright: 0.62 }); });
  S.define('finish', (ac, to, t, { car }) => { if (car) return; [0, 0.3, 0.6, 0.9, 1.35].forEach((k, i) => struck(ac, to, t + k, { pitch: [294, 370, 440, 587, 587][i], rings: [0.5, 1, 1.19, 1.5, 2, 2.52], long: 3, gain: 0.24, bright: 0.6 })); });
  // the chain bites; the farther out it is held the higher it rings
  by('catch', (ac, to, t, { lean = 0 }) => { for (let i = 0; i < 4; i++) struck(ac, to, t + i * 0.022, { pitch: 900 + i * 260 + Math.abs(lean) * 500, rings: [1, 2.31, 3.9], long: 0.07, gain: 0.12 }); struck(ac, to, t + 0.09, { pitch: 210, rings: [1, 2.76, 5.4], long: 0.22, gain: 0.3 }); });
  by('throw', (ac, to, t, { power = 0.5 }) => { for (let i = 0; i < 9; i++) struck(ac, to, t + i * 0.02, { pitch: 1700 - i * 110, rings: [1, 2.31], long: 0.04, gain: 0.05 + power * 0.05 }); noise(ac, to, t, { from: 300, to: 2400 + power * 1600, q: 0.8, up: 0.1, long: 0.3 + power * 0.35, gain: 0.14 + power * 0.3 }); tone(ac, to, t + 0.03, { wave: 'triangle', pitch: 90, to: 60 + power * 130, up: 0.05, long: 0.4, gain: 0.26 * power }); });
  by('slip', (ac, to, t) => { noise(ac, to, t, { from: 3200, to: 900, q: 6, long: 0.25, gain: 0.2 }); struck(ac, to, t + 0.05, { pitch: 640, rings: [1, 2.31, 3.9], long: 0.12, gain: 0.16 }); });
  by('rattle', (ac, to, t) => { struck(ac, to, t, { pitch: 1250, rings: [1, 1.7, 2.9], long: 0.09, gain: 0.09 }); }, { gap: 0.15 });
  by('creak', (ac, to, t, { pitch = 1 }) => { tone(ac, to, t, { wave: 'sawtooth', pitch: 330 * pitch, to: 390 * pitch, up: 0.05, long: 0.12, gain: 0.018, wobble: 0.05, rate: 38 }); }, { gap: 0.3 });
  // paper houses, tin cars
  by('wall', (ac, to, t, { power = 0.5 }) => { noise(ac, to, t, { kind: 'lowpass', from: 900, to: 160, long: 0.24, gain: 0.35 + power * 0.4 }); for (let i = 0; i < 4; i++) noise(ac, to, t + 0.05 + i * 0.05, { from: 3000 - i * 350, q: 0.7, long: 0.05, gain: 0.13 }); });
  by('bump', (ac, to, t, { power = 0.5 }) => { struck(ac, to, t, { pitch: 150, rings: [1, 1.59, 2.14, 3.3], long: 0.2, gain: 0.25 + power * 0.25 }); noise(ac, to, t, { from: 1400, long: 0.07, gain: 0.2 }); });
  by('clang', (ac, to, t) => { struck(ac, to, t, { pitch: 520, rings: [1, 1.47, 2.09, 2.9, 4.1], long: 0.9, gain: 0.3, bright: 0.7 }); });
  by('land', (ac, to, t, { power = 0.4 }) => { noise(ac, to, t, { kind: 'lowpass', from: 420, to: 90, long: 0.2, gain: 0.3 + power * 0.4 }); struck(ac, to, t + 0.03, { pitch: 980, rings: [1, 2.31], long: 0.06, gain: 0.08 }); });
  S.define('passed', (ac, to, t) => { [0, 0.09].forEach((k, i) => struck(ac, to, t + k, { pitch: [587, 880][i], rings: [1, 2, 3.01], long: 0.5, gain: 0.13 })); });
  S.define('lost', (ac, to, t) => { [0, 0.11].forEach((k, i) => struck(ac, to, t + k, { pitch: [440, 330][i], rings: [1, 2, 3.01], long: 0.45, gain: 0.1 })); });
  S.define('dulcimer', (ac, to, t, { pitch }) => { struck(ac, to, t, { pitch, rings: [1, 2.003, 3.01, 4.02], long: 1.1, gain: 0.13, bright: 0.52 }); struck(ac, to, t, { pitch: pitch * 1.004, rings: [1, 2], long: 0.9, gain: 0.06 }); noise(ac, to, t, { from: 4200, long: 0.012, gain: 0.05 }); }, { bus: 'music', gap: 0 });
  S.define('reed', (ac, to, t, { pitch, long = 1.8 }) => { tone(ac, to, t, { wave: 'sawtooth', pitch, up: 0.25, long, gain: 0.018 }); tone(ac, to, t, { wave: 'triangle', pitch: pitch * 1.5, up: 0.3, long, gain: 0.03 }); }, { bus: 'music', gap: 0 });

  S.onReady = (ac, buses) => {
    const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buffer.getChannelData(0); let q = 77; for (let i = 0; i < d.length; i++) { q = (Math.imul(q, 1103515245) + 12345) & 0x7fffffff; d[i] = q / 0x3fffffff - 1; }
    const motor = (gain) => { const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(), pipe = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner?.(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 2; pipe.type = 'peaking'; pipe.frequency.value = 240; pipe.gain.value = 9; pipe.Q.value = 2; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(pipe); pipe.connect(g); if (p) { g.connect(p); p.connect(buses.effects); } else g.connect(buses.effects); a.start(); b.start(); return { a, b, f, g, p, loud: gain, set(hz, open, level, pan = 0) { const t = ac.currentTime; a.frequency.setTargetAtTime(hz, t, 0.03); b.frequency.setTargetAtTime(hz * 0.5, t, 0.03); f.frequency.setTargetAtTime(open, t, 0.05); g.gain.setTargetAtTime(level * gain, t, 0.05); p?.pan.setTargetAtTime(pan, t, 0.08); } }; };
    const hiss = (type, hz, Q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buffer; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = Q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(buses.effects); s.start(); return { set(level, freq = hz) { const t = ac.currentTime; g.gain.setTargetAtTime(level, t, 0.06); f.frequency.setTargetAtTime(freq, t, 0.06); } }; };
    engine = motor(0.085); other = motor(0.07); tyres = hiss('bandpass', 900, 0.8); wind = hiss('lowpass', 380, 0.4);
  };
  const revs = (v, gas) => { const tops = [9, 16, 24, 45]; let g = tops.findIndex((x) => v < x); if (g < 0) g = 3; const from = g ? tops[g - 1] * 0.72 : 0; return 52 + 118 * Math.min(1.1, Math.max(0, (v - from) / (tops[g] - from))) * (0.75 + gas * 0.25) + gas * 10; };

  // a slow round of four chords in a minor key with a raised sixth, as village bands near there like it
  const ROUND = [[0, 3, 7, 12], [-2, 3, 7, 10], [5, 9, 12, 17], [-5, 2, 7, 11]], TUNE = [12, 15, 14, 12, 10, 12, 7, null, 9, 12, 17, 14, 11, 14, 7, null], hz = (n) => 293.66 * 2 ** (n / 12);
  return {
    frame(world, app, dt) {
      if (world && dt > 0) world.cars.forEach((c, k) => { const L = c.lamp; if ((wasW[k] ?? 0) * L.w < 0 && Math.abs(L.a) > 0.45 && !L.held) S.play('creak', { car: k, pitch: 1 + (k % 3) * 0.08 }); wasW[k] = L.w; wasA[k] = L.a; });
      if (!S.ac || S.ac.state !== 'running' || !engine) return;
      const playing = app.screen === 'play' && world, me = world?.cars[0];
      if (playing) {
        const v = me.speed, rough = me.air ? 0.2 : 1; engine.set(revs(v, me.gas) * (me.air ? 1.12 : 1) + me.push * 26, 420 + me.gas * 900 + me.push * 900, 0.55 + me.gas * 0.45);
        let near = null, low = 60; world.cars.forEach((c, k) => { if (!k) return; const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < low) { low = d; near = c; } }); if (near) { const o = out(world.cars.indexOf(near)), away = ((near.x - me.x) * (near.vx - me.vx) + (near.z - me.z) * (near.vz - me.vz)) / (low + 1); other.set(revs(near.speed, near.gas) * 1.07 * (1 - away / 340), 900, o.gain, o.pan); } else other.set(60, 300, 0);
        tyres.set(Math.min(0.22, (Math.abs(me.side) * 0.026 + me.rough * v * 0.006 + v * 0.0009) * rough), 500 + v * 22 + Math.abs(me.side) * 60); wind.set(Math.min(0.1, v * v * 0.00008), 300 + v * 16);
      } else { engine.set(52, 300, 0); other.set(52, 300, 0); tyres.set(0); wind.set(app.screen === 'title' ? 0.03 : 0.01, 260); }
      // the dulcimer keeps its own time, a quarter of a second ahead
      const lap = playing ? Math.max(1, Math.min(3, me.lap)) : 0, beat = 60 / [76, 104, 112, 126][lap] / 2, now = S.ac.currentTime; if (next < now) next = now + 0.06;
      while (next < now + 0.25) {
        const step = bar % 32, ch = ROUND[Math.floor(step / 8)], w = next - now, k = step % 8, quiet = app.screen === 'pause' ? 0.4 : 1;
        if (k === 0) S.play('reed', { pitch: hz(ch[0] - 12), wait: w, long: beat * 7, gain: quiet }); if (lap === 0 ? k % 2 === 0 : lap === 3 || k !== 5) S.play('dulcimer', { pitch: hz(ch[[0, 2, 1, 3, 2, 1, 3, 2][k]] - (k === 0 ? 12 : 0)), wait: w, gain: (k ? 0.55 : 0.9) * quiet });
        const n = TUNE[Math.floor(step / 2)]; if (step % 2 === 0 && n !== null && lap !== 1 && Math.floor(bar / 32) % 2 === 1) S.play('dulcimer', { pitch: hz(n), wait: w, gain: 1.05 * quiet }); if (lap === 3 && k % 2) S.play('dulcimer', { pitch: hz(ch[3] + 12), wait: w + beat / 2, gain: 0.3 });
        next += beat; bar++;
      }
    },
  };
}
