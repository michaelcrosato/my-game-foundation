// Every sound is made here: matchboxes, tins and teacups being put down, lights going on, and a small waltz that the town
// joins in with. A mouth organ on the pile is a mouth organ in the tune.
import { tone, noise, struck, hissOf } from '../../shelf/synth.js';

const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], F4 = 349.23, up = (n) => F4 * 2 ** (n / 12);
/** A felt hammer on a short string: soft in front, warm behind. */
export const felt = (ac, out, t, hz, gain, long = 1.3) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(Math.min(5200, hz * 5), t); f.frequency.exponentialRampToValueAtTime(Math.max(200, hz * 1.4), t + long * 0.6); f.connect(out); tone(ac, f, t, { wave: 'triangle', pitch: hz, up: 0.006, long, gain }); tone(ac, f, t, { pitch: hz * 2.003, up: 0.004, long: long * 0.45, gain: gain * 0.28 }); noise(ac, f, t, { from: 900, q: 0.6, long: 0.03, gain: gain * 0.35 }); };
const glock = (ac, out, t, hz, gain) => struck(ac, out, t, { pitch: hz, rings: [1, 2.76, 5.4], long: 1.1, gain, bright: 0.3 });

export function sounds(S) {
  const D = (n, f, o) => S.define(n, f, o), low = (ac, out, t, p, g) => tone(ac, out, t, { pitch: p, to: p * 0.6, up: 0.002, long: 0.12, gain: g });
  D('paper', (ac, o, t, { pitch }) => { noise(ac, o, t, { from: 1500 * pitch, to: 500, q: 0.7, long: 0.07, gain: 0.5 }); struck(ac, o, t, { pitch: 210 * pitch, rings: [1, 1.8, 2.7], long: 0.1, gain: 0.4 }); low(ac, o, t, 105, 0.3); });
  D('tin', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 480 * pitch, rings: [1, 1.52, 2.41, 3.9], long: 0.5, gain: 0.2, bright: 0.72 }); noise(ac, o, t, { from: 3200, q: 2, long: 0.05, gain: 0.25 }); low(ac, o, t, 140, 0.32); });
  D('china', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 1150 * pitch, rings: [1, 2.32, 3.9], long: 0.42, gain: 0.22, bright: 0.45 }); noise(ac, o, t, { from: 4200, q: 1.5, long: 0.02, gain: 0.3 }); low(ac, o, t, 170, 0.25); });
  D('glass', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 1700 * pitch, rings: [1, 2.32, 4.25], long: 0.7, gain: 0.17, bright: 0.4 }); noise(ac, o, t, { from: 5200, q: 2, long: 0.02, gain: 0.22 }); low(ac, o, t, 190, 0.22); });
  D('metal', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 760 * pitch, rings: [1, 2.02, 3.1, 5.3], long: 0.55, gain: 0.18, bright: 0.6 }); low(ac, o, t, 120, 0.4); });
  D('wood', (ac, o, t, { pitch }) => { struck(ac, o, t, { pitch: 330 * pitch, rings: [1, 2.6, 4.9], long: 0.13, gain: 0.45, bright: 0.45 }); noise(ac, o, t, { from: 2100, q: 1, long: 0.025, gain: 0.3 }); low(ac, o, t, 120, 0.25); });
  D('wool', (ac, o, t, { pitch }) => { noise(ac, o, t, { kind: 'lowpass', from: 620 * pitch, to: 150, q: 0.5, up: 0.006, long: 0.16, gain: 0.8 }); low(ac, o, t, 95, 0.45); });
  D('let', (ac, o, t) => { noise(ac, o, t, { from: 700, to: 1900, q: 1.2, up: 0.03, long: 0.09, gain: 0.22 }); });
  D('thump', (ac, o, t, { pitch }) => { noise(ac, o, t, { kind: 'lowpass', from: 420, to: 120, long: 0.12, gain: 0.6 }); tone(ac, o, t, { pitch: 130 * pitch, to: 80, long: 0.11, gain: 0.32 }); });
  D('light', (ac, o, t, { step }) => { noise(ac, o, t, { from: 2600, long: 0.012, gain: 0.25 }); felt(ac, o, t + 0.01, up(PENTA[(step ?? 0) % 6] + 12), 0.2, 0.8); });
  D('home', (ac, o, t, { step }) => { const a = [[0, 4, 7, 12], [-3, 0, 4, 9], [5, 9, 12, 16], [7, 11, 14, 19]][(step ?? 0) % 4]; a.forEach((n, i) => felt(ac, o, t + i * 0.085, up(n + (i ? 12 : 0)), 0.24, 1.2)); glock(ac, o, t + 0.36, up(a[3] + 12), 0.07); });
  D('meet', (ac, o, t, { step }) => { [0, 4, 7, 11, 14].forEach((n, i) => glock(ac, o, t + i * 0.07, up(n + 12 + ((step ?? 0) % 3) * 2), 0.12 - i * 0.012)); noise(ac, o, t, { from: 5200, to: 8200, q: 3, up: 0.05, long: 0.4, gain: 0.05 }); });
  D('found', (ac, o, t) => { [7, 12, 16, 19].forEach((n, i) => felt(ac, o, t + i * 0.12, up(n + 12), 0.2, 1)); }); D('knock', (ac, o, t) => { for (const d of [0, 0.13, 0.3]) struck(ac, o, t + d, { pitch: 420, rings: [1, 2.4], long: 0.07, gain: 0.26 }); });
  D('hour', (ac, o, t) => { [0, -5, 4, -3].forEach((n, i) => { struck(ac, o, t + i * 0.42, { pitch: up(n), rings: [1, 2, 2.4, 3], long: 1.6, gain: 0.13, bright: 0.5 }); }); });
  D('sit', (ac, o, t) => { noise(ac, o, t, { kind: 'lowpass', from: 220, to: 60, up: 0.02, long: 0.5, gain: 0.95 }); tone(ac, o, t, { pitch: 82, to: 44, up: 0.01, long: 0.4, gain: 0.6 }); for (let i = 0; i < 4; i++) tone(ac, o, t + 0.1 + i * 0.09, { wave: 'triangle', pitch: 300 + i * 90, to: 520 + i * 60, long: 0.1, gain: 0.06, wobble: 0.05, rate: 22 }); });
  D('purr', (ac, o, t) => { const g = ac.createGain(), l = ac.createOscillator(), m = ac.createGain(), b = ac.createBufferSource(), f = ac.createBiquadFilter(); b.buffer = hissOf(ac); b.loop = true; f.type = 'lowpass'; f.frequency.value = 260; l.frequency.value = 24; m.gain.value = 0.32; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.8); g.gain.setValueAtTime(0.4, t + 4.6); g.gain.linearRampToValueAtTime(0.0001, t + 6); l.connect(m); m.connect(g.gain); b.connect(f); f.connect(g); g.connect(o); b.start(t); l.start(t); b.stop(t + 6.1); l.stop(t + 6.1); tone(ac, o, t + 0.6, { wave: 'sawtooth', pitch: 520, to: 380, up: 0.12, long: 0.35, gain: 0.05, wobble: 0.03 }); });
  D('dull', (ac, o, t) => { noise(ac, o, t, { kind: 'lowpass', from: 300, long: 0.09, gain: 0.45 }); tone(ac, o, t, { pitch: 150, to: 115, long: 0.1, gain: 0.2 }); }); D('flip', (ac, o, t) => { noise(ac, o, t, { from: 900, to: 2400, q: 1.4, up: 0.02, long: 0.07, gain: 0.26 }); struck(ac, o, t + 0.07, { pitch: 520, rings: [1, 2.5], long: 0.05, gain: 0.18 }); });
  D('tick', (ac, o, t, { pitch }) => struck(ac, o, t, { pitch: 640 * pitch, rings: [1, 2.7], long: 0.05, gain: 0.2 })); D('sweep', (ac, o, t) => { noise(ac, o, t, { from: 1600, to: 400, q: 0.8, up: 0.05, long: 0.25, gain: 0.35 }); }); D('lift', (ac, o, t) => { tone(ac, o, t, { pitch: 260, to: 430, up: 0.01, long: 0.12, gain: 0.2 }); noise(ac, o, t, { from: 800, to: 1700, up: 0.03, long: 0.1, gain: 0.2 }); });
  D('wonder', (ac, o, t) => { [0, 4, 7, 11, 14, 16, 19, 23, 26].forEach((n, i) => felt(ac, o, t + i * 0.3, up(n), 0.2, 2.6)); [-12, -5].forEach((n) => tone(ac, o, t, { wave: 'triangle', pitch: up(n), up: 1, long: 5, gain: 0.08 })); });
}

const CHORDS = [[-12, 0, 4, 9], [-15, -3, 0, 7], [-19, -7, -3, 2], [-17, -5, -2, 5], [-12, 0, 4, 7], [-20, -8, -4, 0], [-19, -7, -2, 2], [-17, -5, 0, 5]];
/** A waltz that never quite repeats. What makes music in the town has a part of its own. */
export class Tune {
  constructor(app) { this.app = app; this.at = 0; this.n = 0; this.last = 4; this.seed = 7; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  step() {}
  tick(app, w, show) {
    const S = app.sound, ac = S.ac; if (!ac || ac.state !== 'running' || S.deaf || app.byHand && !S.buses) return; const out = (this.out ??= (() => { const g = ac.createGain(); g.gain.value = 1.15; g.connect(S.buses.music); return g; })()), beat = 60 / 92, now = ac.currentTime; if (this.at < now - 0.5) this.at = now + 0.1;
    while (this.at < now + 0.35) { this.play(ac, out, this.at, this.n++, w, !!show.finale); this.at += beat; }
    if (w && w.hour === 3 && this.rnd() < 0.05) noise(ac, out, now + 0.02, { from: 1400 + this.rnd() * 2600, q: 2, long: 0.02, gain: 0.05 + this.rnd() * 0.07 });
  }
  play(ac, out, t, n, w, grand) {
    const bar = Math.floor(n / 3), b = n % 3, phrase = Math.floor(bar / 8), c = CHORDS[bar % 8], folk = w?.housed?.length ?? 8, has = (k) => w?.pieces?.some((p) => p.kind === k), quiet = phrase % 4 === 3 && !grand, r = () => this.rnd();
    if (b === 0) felt(ac, out, t, up(c[0]), 0.3, 1.7); else if (!quiet || b === 1) for (const x of c.slice(1, 3 + (r() < 0.4 ? 1 : 0))) felt(ac, out, t + r() * 0.012, up(x), 0.1 + r() * 0.03, 0.9);
    if (!quiet && (b === 0 ? r() < 0.8 : r() < 0.42)) { const near = PENTA.map((p, i) => [p, i]).filter(([p, i]) => Math.abs(i - this.last) <= 2 && (b || c.some((x) => ((x - p) % 12 + 12) % 12 === 0 || r() < 0.12))), [p, i] = near.length ? near[Math.floor(r() * near.length)] : [PENTA[this.last], this.last]; this.last = Math.max(1, Math.min(8, i)); felt(ac, out, t, up(p + 12), 0.2, 1.5); if (has('bell') || grand) glock(ac, out, t, up(p + 24), 0.045); if (has('harmonica') && phrase % 2) for (const d of [0, 7]) tone(ac, out, t, { wave: 'sawtooth', pitch: up(p + d) * (d ? 1.003 : 1), up: 0.09, long: 0.5, gain: 0.022, wobble: 0.006, rate: 5.4 }); if (r() < 0.25 && folk > 4) felt(ac, out, t + 0.326, up(PENTA[Math.max(0, i - 1)] + 12), 0.12, 0.9); }
    if (has('tape')) { if (b === 0) tone(ac, out, t, { pitch: 92, to: 48, up: 0.003, long: 0.16, gain: 0.3 }); else noise(ac, out, t, { from: 6500, q: 0.8, long: 0.045, gain: 0.07 }); }
    if (has('clock')) struck(ac, out, t, { pitch: b ? 1500 : 1900, rings: [1], long: 0.025, gain: 0.05 }); if (w?.met?.band && b === 0 && bar % 2) for (const x of c.slice(1)) tone(ac, out, t, { wave: 'triangle', pitch: up(x), up: 0.25, long: 1.6, gain: 0.035 });
    if (w?.met?.knitting && b === 2) noise(ac, out, t + 0.33, { from: 3800, q: 5, long: 0.02, gain: 0.08 });
  }
}
