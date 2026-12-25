// A game whose every sound has one fault, on purpose, so that tools/hear.mjs can be asked whether it finds them.
import { tone, struck, noise } from '../../../shelf/synth.js';
const EVENTS = ['good', 'mute', 'cut', 'late', 'thud', 'thump', 'over'], every = 0.35;
export default {
  id: 'noisy', title: 'Noisy', stage: 'flat', actions: { go: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Go' } },
  begin: () => ({ n: 0, next: 0.2 }),
  step(w, { t, say }) { if (t >= w.next) { say(EVENTS[w.n++ % EVENTS.length]); w.next += every; } },
  bots: { able: () => ({}) },
  async show(app, stage) {
    const S = app.sound, thud = (pitch) => (ac, out, t) => { struck(ac, out, t, { pitch, rings: [1, 1.6], long: 0.2, gain: 0.3 }); };
    S.define('good', (ac, out, t) => { struck(ac, out, t, { pitch: 900, long: 0.3, gain: 0.2 }); noise(ac, out, t, { from: 3000, long: 0.03, gain: 0.1 }); });
    S.define('mute', (ac, out, t) => { tone(ac, out, t, { pitch: 300, gain: 0 }); });
    S.define('cut', (ac, out, t) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 330; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.1507); });
    S.define('late', (ac, out, t) => { noise(ac, out, t + 0.2, { from: 1500, long: 0.1, gain: 0.3 }); });
    S.define('thud', thud(140)); S.define('thump', thud(144));
    S.define('over', (ac, out, t) => { for (const p of [200, 201, 202]) tone(ac, out, t, { pitch: p, long: 0.3, gain: 3 }); });
    S.ready((ac, buses) => { const b = ac.createBuffer(1, 48000, 48000), d = b.getChannelData(0), s = ac.createBufferSource(); for (let i = 0; i < d.length; i++) d[i] = 0.3 * Math.sin((2 * Math.PI * 220.25 * i) / 48000); s.buffer = b; s.loop = true; s.connect(buses.music); s.start(); });     // a loop that doesn't meet itself
    return { on: {}, draw() { stage.begin(); } };
  },
};
