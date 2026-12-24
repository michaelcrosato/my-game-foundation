// A road, river or track through a few points: how far along it you are and how far to the side, and back again.
// Rules that think in along and across stay simple however it bends. Two racing games had written this before it came here.
//   const road = makeCourse([[0, 0], [80, -20], [120, 60]], { closed: true });        // [x, z, wide?, height?], metres
//   road.at(s) -> { x, z, y, face, bend, wide }      face 0 looks along -z and grows to the right; bend is + for a right-hander
//   road.place(s, d) -> { x, z, y, face }             d metres right of the middle
//   road.find(x, z, near) -> { s, d }                 near: where it was last step. Give it whenever you can: roads cross

const turnOf = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export function makeCourse(points, { closed = true, step = 2, wide = 10 } = {}) {
  const n = points.length, P = points.map((p) => [p[0], p[1], p[2] ?? wide, p[3] ?? 0]), fine = [], pick = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = pick(i - 1), b = pick(i), c = pick(i + 1), d = pick(i + 2); for (let k = 0; k < 40; k++) { const t = k / 40, t2 = t * t, t3 = t2 * t; fine.push([0, 1, 2, 3].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } }
  if (!closed) fine.push(P[n - 1]);
  const m = fine.length, run = [0]; for (let i = 0; i < (closed ? m : m - 1); i++) { const p = fine[i], q = fine[(i + 1) % m]; run.push(run[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const long = run[run.length - 1], N = Math.max(4, Math.round(long / step)), gap = long / N, S = [];
  for (let i = 0, k = 0; i < (closed ? N : N + 1); i++) { const s = Math.min(i * gap, long - 1e-9); while (run[k + 1] < s) k++; const p = fine[k % m], q = fine[(k + 1) % m], t = (s - run[k]) / Math.max(1e-9, run[k + 1] - run[k]); S.push(p.map((v, j) => v + (q[j] - v) * t)); }
  const M = S.length, ix = (i) => (closed ? ((i % M) + M) % M : Math.max(0, Math.min(M - 1, i))), face = S.map((_, i) => { const a = S[ix(i - 1)], b = S[ix(i + 1)]; return Math.atan2(b[0] - a[0], -(b[1] - a[1])); }), bend = face.map((_, i) => turnOf(face[ix(i - 1)], face[ix(i + 1)]) / (2 * gap));
  const fit = (s) => (closed ? ((s % long) + long) % long : Math.max(0, Math.min(long, s)));
  const at = (s) => { const u = fit(s) / gap, i = Math.floor(u), t = u - i, a = ix(i), b = ix(i + 1), mix = (j) => S[a][j] + (S[b][j] - S[a][j]) * t; return { x: mix(0), z: mix(1), wide: mix(2), y: mix(3), face: face[a] + turnOf(face[a], face[b]) * t, bend: bend[a] + (bend[b] - bend[a]) * t }; };
  return {
    long, gap, closed, samples: S, at,
    place(s, d) { const p = at(s); return { ...p, x: p.x + Math.cos(p.face) * d, z: p.z + Math.sin(p.face) * d }; },
    /** How far from one place on it to another, the short way: + is ahead. */
    ahead(from, to) { const d = fit(to) - fit(from); return closed ? ((d + long * 1.5) % long) - long / 2 : d; },
    find(x, z, near = null, reach = 30) {
      let best = 0, low = Infinity; const c = near === null ? 0 : Math.round(fit(near) / gap), r = near === null ? M : Math.ceil(reach / gap);
      for (let k = near === null ? 0 : -r; k <= (near === null ? M - 1 : r); k++) { const i = ix(c + k), q = (S[i][0] - x) ** 2 + (S[i][1] - z) ** 2; if (q < low) { low = q; best = i; } }
      let s = best * gap; for (let k = 0; k < 3; k++) { const p = at(s); s = fit(s + (x - p.x) * Math.sin(p.face) - (z - p.z) * Math.cos(p.face)); }
      const p = at(s); return { s, d: (x - p.x) * Math.cos(p.face) + (z - p.z) * Math.sin(p.face) };
    },
  };
}
