// The old roads of Lhota as plain numbers: a closed line of samples two metres apart, with height, width and what stands beside it.
// North is -z. Heading 0 looks north, turning right is plus: ahead is (sin h, -cos h), right is (cos h, sin h).

// x, z, height, width, room beyond the edge before something solid, name of the stretch
const POINTS = [
  [-66, 178, 0.0, 14, 9, 'square'], [10, 178, 0.0, 14, 9, 'square'], [88, 178, 0.2, 13, 7, 'square'],
  [154, 164, 0.8, 11.5, 4, 'street'], [178, 116, 2.2, 10.5, 2.2, 'street'], [138, 78, 3.6, 10.5, 2.2, 'street'], [146, 26, 4.6, 10.5, 2.2, 'street'], [204, 0, 5.0, 10.5, 2.6, 'street'],
  [226, -58, 3.8, 11.5, 7, 'mill'], [190, -106, 1.2, 11, 5, 'mill'], [128, -106, 1.2, 9.5, 0.5, 'bridge'], [104, -102, 0.9, 9.5, 0.5, 'bridge'],
  [56, -66, -1.6, 12.5, 8, 'pool'], [6, -84, -2.2, 12.5, 9, 'pool'], [-30, -148, -1.8, 13, 9, 'dam'], [-100, -186, -1.4, 14, 9, 'dam'], [-178, -176, -0.6, 14, 9, 'dam'], [-222, -118, 1.2, 13, 8, 'dam'],
  [-200, -62, 3.4, 11, 7, 'orchard'], [-146, -34, 5.0, 11, 7, 'orchard'], [-152, 24, 5.8, 11, 7, 'orchard'], [-216, 44, 5.6, 11, 7, 'orchard'],
  [-240, 100, 4.0, 11.5, 7, 'lane'], [-196, 138, 2.4, 11.5, 7, 'lane'], [-138, 142, 1.0, 11.5, 7, 'lane'],
];
const STEP = 2;

function spline(P) {                                        // centripetal-ish Catmull-Rom, sampled finely, then evened out
  const n = P.length, fine = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      fine.push([f(0), f(1), f(2), b[3] + (c[3] - b[3]) * t, b[4] + (c[4] - b[4]) * t, b[5]]);
    }
  }
  let long = 0; const at = [0];
  for (let i = 0; i < fine.length; i++) { const p = fine[i], q = fine[(i + 1) % fine.length]; long += Math.hypot(q[0] - p[0], q[1] - p[1]); at.push(long); }
  const N = Math.round(long / STEP), gap = long / N, out = [];
  for (let i = 0, k = 0; i < N; i++) {
    const s = i * gap; while (at[k + 1] < s) k++;
    const p = fine[k % fine.length], q = fine[(k + 1) % fine.length], t = (s - at[k]) / (at[k + 1] - at[k]);
    out.push([...[0, 1, 2, 3, 4].map((j) => p[j] + (q[j] - p[j]) * t), p[5]]);
  }
  return { out, gap, long };
}
const made = spline(POINTS), S = made.out, N = S.length;
export const COUNT = N, GAP = made.gap, LONG = made.long;
const wrap = (i) => ((i % N) + N) % N;
const turnOf = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const soft = (list, r) => list.map((_, i) => { let s = 0; for (let k = -r; k <= r; k++) s += list[wrap(i + k)]; return s / (2 * r + 1); });

export const X = S.map((p) => p[0]), Z = S.map((p) => p[1]), WIDE = S.map((p) => p[3]), ROOM = S.map((p) => p[4]), NAME = S.map((p) => p[5]);
// the mill bridge is a hump: up quickly, down more quickly
const HUMP = S.findIndex((p) => p[5] === 'bridge') + 9;
export const Y = soft(S.map((p) => p[2]), 4).map((y, i) => { const d = (i - HUMP) * GAP; return y + 2.1 * Math.exp(-(d * d) / (d < 0 ? 170 : 110)); });
export const HEAD = S.map((_, i) => Math.atan2(X[wrap(i + 1)] - X[wrap(i - 1)], -(Z[wrap(i + 1)] - Z[wrap(i - 1)])));
export const BEND = soft(HEAD.map((h, i) => turnOf(HEAD[wrap(i - 1)], HEAD[wrap(i + 1)]) / (2 * GAP)), 2);   // plus is a right-hander

/** The quick way round: a springy strip laid between the edges, so that it bends as little as it can. */
export const LINE = (() => {
  const o = new Array(N).fill(0), at = (k) => [X[k] + Math.cos(HEAD[k]) * o[k], Z[k] + Math.sin(HEAD[k]) * o[k]];
  for (const hop of [16, 8, 4]) for (let turn = 0; turn < 260; turn++) for (let i = 0; i < N; i++) {
    const a = at(wrap(i - hop)), b = at(wrap(i + hop)), a2 = at(wrap(i - 2 * hop)), b2 = at(wrap(i + 2 * hop)), c = Math.cos(HEAD[i]), s = Math.sin(HEAD[i]);
    const mx = (4 * (a[0] + b[0]) - a2[0] - b2[0]) / 6 - X[i], mz = (4 * (a[1] + b[1]) - a2[1] - b2[1]) / 6 - Z[i], lim = WIDE[i] / 2 - 1.9;
    o[i] += (Math.max(-lim, Math.min(lim, mx * c + mz * s)) - o[i]) * 0.6;
  }
  return soft(o, 3);
})();
export const lineAt = (i) => { const k = wrap(i); return [X[k] + Math.cos(HEAD[k]) * LINE[k], Z[k] + Math.sin(HEAD[k]) * LINE[k]]; };
export const LINEBEND = (() => {                             // how hard that line bends
  const h = X.map((_, i) => { const a = lineAt(i - 2), b = lineAt(i + 2); return Math.atan2(b[0] - a[0], -(b[1] - a[1])); });
  return soft(h.map((_, i) => turnOf(h[wrap(i - 2)], h[wrap(i + 2)]) / (4 * GAP)), 3);
})();
/** The bends worth a name: [{ from, to, way: 1 right or -1 left, sharp }] */
export const BENDS = (() => {
  const out = []; let at = null;
  for (let i = 0; i < N; i++) {
    const k = LINEBEND[i], way = Math.abs(k) > 0.0125 ? Math.sign(k) : 0;
    if (at && at.way !== way) { if (at.to - at.from > 5) out.push(at); at = null; }
    if (way) { at ??= { from: i, to: i, way, sharp: 0 }; at.to = i; at.sharp = Math.max(at.sharp, Math.abs(k)); }
  }
  if (at) out.push(at);
  return out;
})();

export { wrap, turnOf };
/** Where (x, z) is on the road, searching from the last place `near`. i is the sample, part goes to the next, off is metres right of the middle. */
export function place(x, z, near, reach = 8) {
  let best = near, low = Infinity;
  for (let k = -reach; k <= reach; k++) { const i = wrap(near + k), d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < low) { low = d; best = i; } }
  const h = HEAD[best], dx = x - X[best], dz = z - Z[best], along = dx * Math.sin(h) - dz * Math.cos(h);
  return { i: best, along, off: dx * Math.cos(h) + dz * Math.sin(h) };
}
export function heightAt(i, along) { const j = wrap(i + (along >= 0 ? 1 : -1)), t = Math.min(1, Math.abs(along) / GAP); return Y[i] + (Y[j] - Y[i]) * t; }
