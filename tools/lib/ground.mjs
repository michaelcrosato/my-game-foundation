// How large and how loud the ground of a picture is, measured the same way for every game: the picture made 160 dots wide, its colours in Oklab,
// where equal steps look equal, and sorted into coarse bins.
import { createCanvas } from '@napi-rs/canvas';

// From all the pictures that strangers took of 20 games in thirteen pairs (docs/experiments/with-and-without.md), menus among them, the mean of each
// game. Loud: the three largest colours of the rivals' seven had 0.039 to 0.082, six of them 0.061 or less; those of our thirteen 0.024 to 0.115.
// Large: the largest colour covered 0.18 to 0.45 of a picture. A ground that was both, 0.25 and 0.065, was in five of our thirteen and in none of
// theirs. That's a leaning, in games that people liked less to look at, not a law: a red carpet may be just what a game is about.
export const LARGE = 0.25, LOUD = 0.065, QUIET = 0.045;

const line = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, LINE = Float64Array.from({ length: 256 }, (_, v) => line(v));
const lab = (r, g, b) => { r = LINE[r]; g = LINE[g]; b = LINE[b]; const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const HUES = [[12, 'pink'], [42, 'red'], [75, 'orange'], [113, 'yellow'], [134, 'yellow-green'], [165, 'green'], [215, 'blue-green'], [275, 'blue'], [310, 'violet'], [345, 'purple'], [361, 'pink']];
const called = (l, a, b) => `${l > 0.8 ? 'pale ' : l < 0.4 ? 'dark ' : ''}${Math.hypot(a, b) < 0.025 ? 'grey' : HUES.find(([to]) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 < to)[1]}`;

/** @returns {{ one:number, loud:number, flat:number, name:string }} the share that is one colour; how strongly coloured the three largest are, 0 for grey and 0.2 for a traffic light; the share where nothing at all is to be seen; what one would call the largest */
export function groundOf(picture) {
  const W = 160, H = Math.max(8, Math.round((W * picture.height) / picture.width)), x = createCanvas(W, H).getContext('2d'), bins = new Map(), light = new Float64Array(W * H); x.drawImage(picture, 0, 0, W, H);
  const px = x.getImageData(0, 0, W, H).data, n = W * H;
  for (let i = 0; i < n; i++) { const [l, a, b] = lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]), key = `${Math.round(l * 8)},${Math.round(a * 14)},${Math.round(b * 14)}`; let e = bins.get(key); if (!e) bins.set(key, (e = { n: 0, l: 0, a: 0, b: 0 })); e.n++; e.l += l; e.a += a; e.b += b; light[i] = l; }
  const top = [...bins.values()].sort((p, q) => q.n - p.n).slice(0, 3), [t] = top;
  let flat = 0, tiles = 0; for (let v = 0; v + 8 <= H; v += 8) for (let u = 0; u + 8 <= W; u += 8) { let s = 0, q = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const l = light[(v + j) * W + u + i]; s += l; q += l * l; } tiles++; if (Math.sqrt(Math.max(0, q / 64 - (s / 64) ** 2)) < 0.02) flat++; }
  return { one: t.n / n, loud: top.reduce((s, e) => s + Math.hypot(e.a, e.b), 0) / top.reduce((s, e) => s + e.n, 0), flat: flat / tiles, name: called(t.l / t.n, t.a / t.n, t.b / t.n) };
}
const pct = (v) => `${Math.round(v * 100)}%`;
export const groundLine = (g) => `${pct(g.one)} of the picture is one colour, a ${g.name}. The three largest are coloured ${g.loud.toFixed(3)}: ${g.loud >= LOUD ? 'loud' : g.loud <= QUIET ? 'quiet' : 'neither quiet nor loud'} (quiet is ${QUIET} or less, loud ${LOUD} or more). ${pct(g.flat)} is plain flat surface.`;
/** Of several pictures of one game: the mean of each, and the name that comes up most. */
export function meanGround(list) { const m = (k) => list.reduce((s, g) => s + g[k], 0) / list.length, by = {}; for (const g of list) by[g.name] = (by[g.name] ?? 0) + g.one; return { one: m('one'), loud: m('loud'), flat: m('flat'), name: Object.keys(by).sort((a, b) => by[b] - by[a])[0] }; }
