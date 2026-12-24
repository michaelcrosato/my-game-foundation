// The sound. A pipe and the pipe it is heard against are two real tones a hair apart, so the shake is a true beat. The rest is
// brass on tin, boards underfoot, leather and wind, and a church filling up. At six the hymn is sung by the pipes as you left them.
import { tone, noise, struck } from '../../shelf/synth.js';
import { PIPES } from './place.js';
import { heard } from './rules.js';

// four lines of an own tune in F, one chord a beat: top, alto, tenor, bass (midi). 0 holds the last chord
const HYMN = [
  [65, 60, 57, 53], [69, 65, 60, 53], [72, 65, 60, 57], [70, 65, 62, 58], [69, 65, 60, 53], [67, 64, 60, 48], [65, 62, 57, 50], 0,
  [67, 64, 60, 48], [69, 65, 60, 53], [70, 67, 62, 55], [69, 65, 60, 53], [67, 62, 59, 55], [71, 62, 55, 55], [72, 64, 60, 48], 0,
  [72, 69, 65, 53], [74, 70, 65, 58], [72, 69, 65, 57], [70, 67, 64, 60], [69, 65, 62, 50], [67, 65, 58, 55], [69, 64, 60, 57], 0,
  [70, 65, 62, 46], [69, 65, 60, 48], [67, 65, 58, 50], [65, 62, 57, 50], [67, 64, 58, 48], [64, 60, 55, 48], [65, 60, 57, 41], 0, 0,
];

export function makeVoice(app) {
  const V = { ready: false, one: null, stuck: null, step: 0 };
  const S = app.sound, clampPan = (v) => Math.max(-0.85, Math.min(0.85, v));

  S.define('tap', (ac, out, t, { pitch, wood }) => {
    if (wood) { struck(ac, out, t, { pitch: 240 * pitch, rings: [1, 2.2, 3.9], long: 0.09, gain: 0.32 }); noise(ac, out, t, { from: 1400, long: 0.03, gain: 0.2 }); return; }
    struck(ac, out, t, { pitch: 1320 * pitch, rings: [1, 2.76, 5.4], long: 0.16, gain: 0.16 }); noise(ac, out, t, { from: 5200, q: 0.8, long: 0.02, gain: 0.22 }); tone(ac, out, t, { pitch: 320 * pitch, to: 210 * pitch, long: 0.05, gain: 0.12 });
  }, { gap: 0.05 });
  S.define('step', (ac, out, t, { pitch, on }) => {
    const hollow = on === 'loft' ? 0.72 : on === 'swell' ? 0.86 : 1;
    tone(ac, out, t, { pitch: 104 * pitch * hollow, to: 58 * hollow, long: 0.12, gain: 0.3 }); noise(ac, out, t, { kind: 'lowpass', from: 620 * pitch, to: 200, long: 0.07, gain: 0.26 });
    if (pitch > 1.02) noise(ac, out, t + 0.05, { from: 380 * pitch, to: 520 * pitch, q: 16, up: 0.05, long: 0.16, gain: 0.1 });     // one board in three creaks
  });
  S.define('tag', (ac, out, t) => { for (let i = 0; i < 3; i++) noise(ac, out, t + i * 0.055, { kind: 'highpass', from: 3600 + i * 700, up: 0.012, long: 0.045, gain: 0.09 }); });
  S.define('pencil', (ac, out, t) => { noise(ac, out, t, { from: 2900, to: 2300, q: 2.4, up: 0.02, long: 0.07, gain: 0.2 }); noise(ac, out, t + 0.12, { from: 2400, to: 4200, q: 2.4, up: 0.03, long: 0.15, gain: 0.24 }); });
  S.define('free', (ac, out, t) => { struck(ac, out, t, { pitch: 150, rings: [1, 1.9, 3.1], long: 0.16, gain: 0.42 }); noise(ac, out, t, { kind: 'lowpass', from: 2600, to: 260, long: 0.5, gain: 0.18 }); });
  S.define('bell', (ac, out, t, { at }) => { const strikes = at === 60 ? 5 : 1; for (let i = 0; i < strikes; i++) struck(ac, out, t + i * 1.7, { pitch: 233, rings: [0.5, 1, 1.19, 1.5, 2, 2.67], long: 3.2, gain: 0.07, bright: 0.76 }); });
  S.define('six', (ac, out, t) => { for (let i = 0; i < 2; i++) struck(ac, out, t + i * 1.5, { pitch: 233, rings: [0.5, 1, 1.19, 1.5, 2, 2.67], long: 3.4, gain: 0.08, bright: 0.76 }); });
  S.define('feet', (ac, out, t, { pitch }) => { for (let i = 0; i < 4; i++) tone(ac, out, t + i * 0.52, { pitch: 190 * pitch, to: 90, long: 0.05, gain: 0.05 * (1 - i * 0.2) }); }, { gap: 0.5 });
  S.define('pew', (ac, out, t, { pitch }) => { noise(ac, out, t, { from: 260 * pitch, to: 210 * pitch, q: 9, up: 0.09, long: 0.2, gain: 0.1 }); tone(ac, out, t + 0.24, { pitch: 130, to: 80, long: 0.08, gain: 0.08 }); }, { gap: 0.5 });
  S.define('cough', (ac, out, t, { pitch }) => { for (const d of [0, 0.21]) noise(ac, out, t + d, { from: 780 * pitch, to: 420 * pitch, q: 1.6, up: 0.012, long: 0.1, gain: 0.09 }); }, { gap: 1 });

  S.onReady = (ac, buses) => {
    V.ac = ac; V.dry = ac.createGain(); V.dry.connect(buses.effects); V.wet = ac.createGain(); V.wet.gain.value = 0.42;
    const len = Math.floor(ac.sampleRate * 2.8), ir = ac.createBuffer(2, len, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < len; i++) { const k = i / len; low += ((Math.random() * 2 - 1) - low) * (0.55 - 0.45 * k); d[i] = low * (1 - k) ** 3.2; } }
    const room = ac.createConvolver(); room.buffer = ir; V.wet.connect(room); room.connect(buses.effects);
    V.hall = ac.createGain(); V.hall.connect(buses.music); const h2 = ac.createConvolver(); h2.buffer = ir; const hw = ac.createGain(); hw.gain.value = 0.6; V.hall.connect(hw); hw.connect(h2); h2.connect(buses.music);
    // stopped flue pipe: strong first, soft odd and even above it
    const wave = (p) => ac.createPeriodicWave(new Float32Array(p.length + 1), new Float32Array([0, ...p])); V.metal = wave([1, 0.62, 0.36, 0.3, 0.13, 0.1, 0.05, 0.04]); V.wood = wave([1, 0.34, 0.24, 0.26, 0.05, 0.05]); V.pure = wave([1, 0.12, 0.03]);
    // wind in the trunk, and the leather
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < d.length; i++) { low += ((Math.random() * 2 - 1) - low) * 0.06; d[i] = low * 2.2; }
    const w = ac.createBufferSource(); w.buffer = b; w.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 0.5; V.wind = ac.createGain(); V.wind.gain.value = 0; V.windTone = f.frequency; w.connect(f); f.connect(V.wind); V.wind.connect(buses.effects); w.start();
    V.ready = true;
  };
  /** One speaking pipe: its own tone, and beside it the one it is compared with. */
  function speak(p, cents, { pan = 0, gain = 1, against = true, to = V.dry, wet = V.wet } = {}) {
    const ac = V.ac, t = ac.currentTime, g = ac.createGain(), size = Math.min(1, (260 / p.f) ** 0.45) * gain, n = {}; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15 * size, t + (p.f < 200 ? 0.11 : 0.045));
    n.a = ac.createOscillator(); n.a.setPeriodicWave(p.wood ? V.wood : V.metal); n.a.frequency.value = p.f; n.a.detune.value = cents; n.a.connect(g); n.a.start(t);
    if (against) { n.b = ac.createOscillator(); n.b.setPeriodicWave(p.harm === 1 ? V.metal : V.pure); n.b.frequency.value = p.f * p.harm; const k = ac.createGain(); k.gain.value = p.harm === 1 ? 0.95 : p.harm === 2 ? 0.62 : 0.34; n.b.connect(k); k.connect(g); n.b.start(t); }
    const s = ac.createStereoPanner ? ac.createStereoPanner() : null; if (s) { s.pan.value = clampPan(pan); g.connect(s); s.connect(to); s.connect(wet); n.pan = s.pan; } else { g.connect(to); g.connect(wet); }
    const chiff = ac.createGain(); chiff.gain.value = 0.5 * size; chiff.connect(g); noise(ac, chiff, t, { from: Math.min(7000, p.f * 5), q: 1.4, up: 0.008, long: 0.05, gain: 0.5 });
    n.g = g.gain; n.size = size; n.stop = (soon = 0.12) => { const e = ac.currentTime; g.gain.cancelScheduledValues(e); g.gain.setTargetAtTime(0.0001, e, soon / 3); for (const o of [n.a, n.b]) o?.stop(e + soon * 2.4); };
    return n;
  }
  const quiet = () => { V.one?.n.stop(); V.one = null; V.stuck?.n.stop(0.3); V.stuck = null; };
  return {
    begin() { if (V.ready) { quiet(); V.tune?.(); V.tune = null; } },
    frame(app2, w, dt, title, over) {
      if (!V.ready || V.ac.state !== 'running') return;
      const t = V.ac.currentTime, playing = app.screen === 'play' && !title, set = (p, v, k = 0.08) => p.setTargetAtTime(v, t, k), me = w.me;
      set(V.wind.gain, title ? 0.09 : over ? 0.05 : 0.13, 0.4); set(V.windTone, 300 + 60 * Math.sin(t * 0.8), 0.2);
      if (!playing || app.match?.result) { if (V.one || V.stuck) quiet(); if (!over && !playing) { V.tune?.(); V.tune = null; } return; }
      const at = (p) => clampPan(Math.sin(Math.atan2(p.x - me.x, -(p.z - me.z)) - me.yaw) * 0.8), f = w.focus;
      if (f >= 0 && w.since > 0.05) {
        if (V.one?.f !== f) { V.one?.n.stop(); V.one = { f, n: speak(PIPES[f], heard(w, f), { pan: at(PIPES[f]) }) }; }
        set(V.one.n.a.detune, heard(w, f), 0.025); if (V.one.n.pan) set(V.one.n.pan, at(PIPES[f])); set(V.one.n.g, 0.15 * V.one.n.size * (w.stuck ? 0.4 : 1), 0.1);
      } else if (V.one) { V.one.n.stop(); V.one = null; }
      if (w.stuck) {
        const p = PIPES[w.stuck.pipe], far = Math.hypot(p.x - me.x, p.z - me.z); if (V.stuck?.f !== w.stuck.pipe) { V.stuck?.n.stop(); V.stuck = { f: w.stuck.pipe, n: speak(p, 22, { against: false, pan: at(p) }) }; }
        if (V.stuck.n.pan) set(V.stuck.n.pan, at(p)); set(V.stuck.n.g, 0.34 * V.stuck.n.size / (1 + far * 0.22)); set(V.stuck.n.a.detune, 22 + Math.sin(t * 5.3) * 5, 0.03);
      } else if (V.stuck) { V.stuck.n.stop(0.2); V.stuck = null; }
      // they come in, more of them as it gets late
      const late = app.match.ctx.t / app.numbers.day; V.step -= dt; if (V.step <= 0) { V.step = 3 + Math.random() * 9 * (1.15 - late); if (late > 0.4) S.play(['feet', 'feet', 'pew', 'cough'][Math.floor(Math.random() * 4)], { pan: Math.random() * 1.2 - 0.6, gain: 0.35 + late * 0.75, pitch: 0.8 + Math.random() * 0.4 }); }
    },
    /** The first hymn: every note is played by the pipes that have it, as true or as sour as they were left. */
    hymn(world) {
      if (!V.ready || V.ac.state !== 'running') return;
      const ac = V.ac, beat = 0.78, start = ac.currentTime + 3.1, all = []; let k = 0;
      const blow = (m, t0, long, gain, pedal) => {
        const ranks = PIPES.map((p, i) => [p, i]).filter(([p]) => p.m === m && p.wood === pedal).slice(0, 3), list = ranks.length ? ranks : [[{ f: 440 * 2 ** ((m - 69) / 12), wood: pedal }, -1]];
        const make = (f, cents, share) => { const o = ac.createOscillator(), g = ac.createGain(), size = Math.min(1, (260 / f) ** 0.45) * gain * share; o.setPeriodicWave(pedal ? V.wood : V.metal); o.frequency.value = f; o.detune.value = cents; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(size, t0 + 0.06); g.gain.setValueAtTime(size, t0 + long - 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t0 + long + 0.05); o.connect(g); g.connect(V.hall); o.start(t0); o.stop(t0 + long + 0.1); all.push(o); };
        for (const [p, i] of list) make(p.f, i >= 0 ? world.pipes[i].off : 0, 0.7 / list.length + 0.3); make(440 * 2 ** ((m - 69) / 12), 0, 0.55);
      };
      HYMN.forEach((c, i) => { if (!c) return; let n = 1; while (HYMN[i + n] === 0) n++; const slow = i > 28 ? 1.25 : 1, long = beat * n * slow - 0.05, t0 = start + k * beat; c.forEach((m, v) => blow(m, t0, long, [0.075, 0.045, 0.045, 0.055][v], false)); blow(c[3] - 12 < 36 ? c[3] : c[3] - 12, t0, long, 0.075, true); k += n * slow; });
      if (world.stuck) { const p = PIPES[world.stuck.pipe], o = ac.createOscillator(), g = ac.createGain(); o.setPeriodicWave(V.metal); o.frequency.value = p.f; o.detune.value = 22; g.gain.value = 0.06; o.connect(g); g.connect(V.hall); o.start(); o.stop(start + k * beat + 1); all.push(o); }
      V.tune = () => { V.hall.gain.setTargetAtTime(0.0001, ac.currentTime, 0.12); setTimeout(() => { all.forEach((o) => { try { o.stop(); } catch { /* it had ended */ } }); V.hall.gain.setTargetAtTime(1, ac.currentTime, 0.05); }, 500); };
    },
  };
}
