// What a pair of ears would notice, as numbers: how loud (as the ear weighs it), how long, when it starts, which pitch, how
// alike two sounds are, clicks, and what is lost under the rest. Plain sums on plain arrays: no page, no engine.
import { RATE } from './real-sound.mjs';

export const dB = (power) => 10 * Math.log10(power + 1e-12);
export const middle = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

// ---- pitch and colour ----
const sizes = new Map();
function wheel(n) {
  if (!sizes.has(n)) { const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), win = new Float64Array(n), turn = new Uint32Array(n), bits = Math.log2(n); for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); } for (let i = 0; i < n; i++) { win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); turn[i] = r; } sizes.set(n, { cos, sin, win, turn }); }
  return sizes.get(n);
}
/** The power at each frequency in n samples of x from `at`: n/2 numbers, RATE/n apart. */
export function spectrum(x, at, n = 2048) {
  const { cos, sin, win, turn } = wheel(n), re = new Float64Array(n), im = new Float64Array(n), out = new Float64Array(n / 2);
  for (let i = 0; i < n; i++) re[turn[i]] = (x[at + i] ?? 0) * win[i];
  for (let half = 1; half < n; half *= 2) { const jump = n / (half * 2); for (let i = 0; i < n; i += half * 2) for (let k = 0; k < half; k++) { const a = i + k, b = a + half, c = cos[k * jump], s = sin[k * jump], r = re[b] * c + im[b] * s, m = im[b] * c - re[b] * s; re[b] = re[a] - r; im[b] = im[a] - m; re[a] += r; im[a] += m; } }
  for (let i = 0; i < n / 2; i++) out[i] = (re[i] ** 2 + im[i] ** 2) * (16 / 3) / n ** 2;      // so that a full sine reads as its own power, about a half
  return out;
}
/** Bands a sixth of an octave wide, two semitones, from 50 Hz up: about as fine as the ear tells one colour from another. */
export const BANDS = Array.from({ length: 50 }, (_, i) => 50 * 2 ** (i / 6));
const shares = new Map();
export function bands(x, at, n = 2048) {
  if (!shares.has(n)) { const wide = RATE / n; shares.set(n, BANDS.map((f) => { const lo = f * 2 ** (-1 / 12) / wide, hi = f * 2 ** (1 / 12) / wide, list = []; for (let k = Math.max(1, Math.floor(lo + 0.5)); k - 0.5 < hi && k < n / 2; k++) { const part = Math.min(hi, k + 0.5) - Math.max(lo, k - 0.5); if (part > 0) list.push(k, part); } return list; })); }
  const s = spectrum(x, at, n); return shares.get(n).map((list) => { let p = 0; for (let i = 0; i < list.length; i += 2) p += s[list[i]] * list[i + 1]; return p; });
}
/** How much louder or softer the ear takes each band to be, in dB, as in BS.1770: less below 100 Hz, more above 2 kHz. */
export const LEAN = BANDS.map((f) => -10 * Math.log10(1 + (60 / f) ** 4) + 4 / (1 + (1500 / f) ** 2.4));

// ---- loudness ----
/** The sound as the ear weighs it (BS.1770's two filters, written for 48000 samples a second). */
export function weigh(x) {
  const y = new Float32Array(x.length); let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], u = 1.53512485958697 * v - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - 0.73248077421585 * b2;
    a2 = a1; a1 = v; const w = u - 2 * b1 + b2 + 1.99004745483398 * c1 - 0.99007225036621 * c2; b2 = b1; b1 = u; c2 = c1; c1 = w; y[i] = w;
  }
  return y;
}
/** Loudness every 10 ms, each over the 200 ms (`span`) round it: about how long the ear takes to make up its mind. In LUFS, or near enough. */
export function loudness(channels, span = 0.2) {
  const hop = RATE / 100, n = Math.ceil(channels[0].length / hop), p = new Float64Array(n);
  for (const x of channels) { const w = weigh(x); for (let i = 0; i < w.length; i++) p[(i / hop) | 0] += w[i] * w[i] / hop; }
  const half = Math.max(0, Math.round(span * 50)), sum = [0]; for (const v of p) sum.push(sum.at(-1) + v);
  return Array.from(p, (_, i) => { const a = Math.max(0, i - half), b = Math.min(n, i + half); return b > a ? dB((sum[b] - sum[a]) / (2 * half || 1)) - 0.7 : -120; });
}
export const mono = (l, r) => { const m = new Float32Array(l.length); for (let i = 0; i < m.length; i++) m[i] = (l[i] + r[i]) / 2; return m; };
export const peak = (x, from = 0, to = x.length) => { let m = 0; for (let i = from; i < to; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } return m; };

// ---- one sound ----
/** Everything worth knowing about a sound that was played by itself at `lead` seconds. */
export function measure([left, right, into], lead) {
  const x = mono(left, right), from = Math.round(lead * RATE), loud = loudness([left, right]), top = peak(x), step = RATE / 500;       // 2 ms
  const env = Array.from({ length: Math.floor((x.length - from) / step) }, (_, i) => peak(x, from + i * step, from + (i + 1) * step));
  const m = { x, from, top, over: Math.max(peak(left), peak(right)), loud: Math.max(...loud), silent: top < 0.0003 };
  if (m.silent) return { ...m, starts: 0, long: 0, cells: null, pitch: 0, jumps: [], squash: 0 };
  const first = env.findIndex((v) => v > top * 0.08 || v > 0.05), last = env.findLastIndex((v) => v > top * 0.01);
  m.starts = Math.max(0, first * 0.002 - 0.008); m.long = (last - first + 1) * 0.002; m.on = lead + first * 0.002;       // the limiter's own 8 ms are not the sound's
  // cut: how loud it still was, against its loudest, when it went to nothing within a hundredth of a second. -99 when nobody could hear that
  const end = env.findLastIndex((v) => v > 0.00002), tail = Math.max(...env.slice(Math.max(0, end - 5), end + 1)); m.cut = end < env.length - 3 && tail > 0.001 ? 20 * Math.log10(tail / top) : -99; m.end = lead + end * 0.002;
  m.jumps = jumps(x, from, x.length); m.cells = cells(x, Math.round(m.on * RATE)); m.pitch = pitchOf(x, Math.round(m.on * RATE), m.long);
  m.squash = squash(into, x, from).most;
  return m;
}
/** Where its strongest line stands, in Hz. A noise has one too, but it wanders. */
function pitchOf(x, on, long) {
  const n = long > 0.25 ? 8192 : 4096, s = spectrum(x, on + Math.min(960, Math.round(long * RATE / 8)), n); let k = 3;
  for (let i = 3; i < s.length - 1; i++) if (dB(s[i]) - 6 * Math.log2((i * RATE / n) / 200 < 1 ? 200 / (i * RATE / n) : 1) > dB(s[k])) k = i;
  const a = dB(s[k - 1]), b = dB(s[k]), c = dB(s[k + 1]); return (k + (a - c) / (2 * (a - 2 * b + c) || 1)) * RATE / n;
}
/** The sound as a small table: seven stretches of time, each longer than the last, by fifty bands. In dB under its loudest cell. */
const EDGES = [0, 0.03, 0.07, 0.14, 0.28, 0.56, 1.1, 2.2];
function cells(x, on) {
  const rows = EDGES.slice(1).map((to, i) => { const a = EDGES[i], n = Math.max(1, Math.min(12, Math.round((to - a) / 0.02))), sum = new Float64Array(BANDS.length); for (let k = 0; k < n; k++) bands(x, Math.round(on + (a + (to - a) * (k + 0.5) / n) * RATE) - 1024).forEach((p, b) => { sum[b] += p / n; }); return Array.from(sum, (p, b) => dB(p) + LEAN[b]); });
  const top = Math.max(...rows.flat()); return rows.map((r) => r.map((v) => Math.max(-36, v - top)));
}
/** How unlike two sounds are, in dB: the difference between their tables, counted most where either is loud. Loudness itself is left out. */
export function unlike(a, b) {
  let sum = 0, all = 0; a.forEach((row, t) => row.forEach((v, f) => { const u = b[t][f], w = 10 ** (Math.max(v, u) / 20); sum += w * Math.abs(v - u); all += w; })); return sum / all;
}
/**
 * Places where the wave leaps: one step between two samples that is a fifth of the wave's whole height there, and `times` bigger than
 * any other within 30 ms. The ear hears it as a click. A knock with an attack of a millisecond climbs in many steps and is no click.
 */
export function jumps(x, from = 0, to = x.length, least = 0.01, times = 8) {
  const block = 48, near = 30, out = [], n = Math.ceil((to - from) / block) + 1, leap = new Float32Array(n), high = new Float32Array(n);
  for (let i = from + 1; i < to; i++) { const d = Math.abs(x[i] - x[i - 1]), a = Math.abs(x[i]), k = ((i - from) / block) | 0; if (d > leap[k]) leap[k] = d; if (a > high[k]) high[k] = a; }
  for (let k = 0; k < n; k++) {
    if (leap[k] < least || (out.length && (k * block + from) / RATE - out.at(-1).t < 0.05)) continue;
    let other = 0, tall = 0; for (let j = Math.max(0, k - near); j <= Math.min(n - 1, k + near); j++) { if (Math.abs(j - k) > 1 && leap[j] > other) other = leap[j]; if (high[j] > tall) tall = high[j]; }
    if (leap[k] > other * times && leap[k] > tall * 0.2) out.push({ t: (from + k * block) / RATE, by: leap[k], other });
  }
  return out;
}
/** How far the limiter pushes down, in dB, every 20 ms: what came out against what went in. The base's lets a soft sound out as it came. */
export function squash(into, out, from = 0) {
  const hop = 960, late = 384, list = [];                   // late: a limiter looks ahead, so what comes out is 8 ms old
  for (let i = from; i + hop + late < into.length; i += hop) { let a = 0, b = 0; for (let k = 0; k < hop; k += 2) { a += into[i + k] ** 2; b += out[i + k + late] ** 2; } list.push(a / hop > 1e-6 ? Math.max(0, dB(a) - dB(b)) : 0); }
  return { list, most: Math.max(0, ...list) };
}

// ---- under the rest ----
/**
 * How far a sound stands out of everything else at the moment it is loudest: its best band against what else is in that band, in dB.
 * Below about -4 the ear can't pick it out. `whole` is the mix with the sound in it, `alone` the sound by itself, both before the limiter. `times` when
 * this one was played louder or softer than the example.
 */
export function standsOut(alone, m, whole, at, rest = [], times = 1) {
  const n = 4096; let best = -1, most = 0; for (let i = m.from; i < alone.length - n && i < m.from + 1.5 * RATE; i += 960) { let p = 0; for (let k = 0; k < n; k += 4) p += alone[i + k] ** 2; if (p > most) { most = p; best = i; } }
  const there = Math.round(at * RATE) + best - m.from; if (best < 0 || there + n > whole.length) return null;
  const s = bands(alone, best, n).map((p) => p * times ** 2), w = bands(whole, there, n), own = s.map((p, b) => dB(p) + LEAN[b]), top = Math.max(...own); let out = -99, band = 0;
  s.forEach((p, b) => { if (own[b] < top - 12) return; const r = dB(p) - dB(Math.max(w[b] - p, p * 0.003, 1e-10)); if (r > out) { out = r; band = b; } });
  return { by: out, band, under: rest.map((x) => dB(bands(x, there, n)[band])) };
}
