// Finding a way across squares: shortest path, everywhere within reach, and a flow field for crowds.
// Use it for boards, dungeons, towers. Not for open ground, where steering toward the goal looks better.
//   cost(x, y) -> how dear a square is to enter: 1 is plain, Infinity is a wall.

const FOUR = [[1, 0], [0, 1], [-1, 0], [0, -1]], EIGHT = [...FOUR, [1, 1], [-1, 1], [-1, -1], [1, -1]];

/** Cheapest way from any start to every square. @returns {{ dist:Float64Array, from:Int32Array, at:(x:number,y:number)=>number }} */
export function spread(w, h, starts, cost, { diagonal = false, most = Infinity } = {}) {
  const dist = new Float64Array(w * h).fill(Infinity), from = new Int32Array(w * h).fill(-1), heap = [];
  const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] < heap[k][0] || (heap[p][0] === heap[k][0] && heap[p][1] <= heap[k][1])) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let k = 0; for (;;) { let s = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && (heap[c][0] < heap[s][0] || (heap[c][0] === heap[s][0] && heap[c][1] < heap[s][1]))) s = c; if (s === k) break; [heap[s], heap[k]] = [heap[k], heap[s]]; k = s; } } return top; };
  for (const [x, y] of starts) { dist[y * w + x] = 0; push(0, y * w + x); }
  while (heap.length) {
    const [d, i] = pop();
    if (d > dist[i]) continue;
    const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of diagonal ? EIGHT : FOUR) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (dx && dy && (cost(x + dx, y) === Infinity || cost(x, y + dy) === Infinity)) continue;   // no squeezing past corners
      const c = cost(nx, ny); if (c === Infinity) continue;
      const nd = d + c * (dx && dy ? Math.SQRT2 : 1), n = ny * w + nx;
      if (nd < dist[n] - 1e-9 && nd <= most) { dist[n] = nd; from[n] = i; push(nd, n); }
    }
  }
  return { dist, from, at: (x, y) => dist[y * w + x] };
}
/** The squares from a to b, both included, or null when there is no way. */
export function path(w, h, a, b, cost, o) {
  const s = spread(w, h, [a], cost, o); let i = b[1] * w + b[0];
  if (s.dist[i] === Infinity) return null;
  const out = []; while (i !== -1) { out.push([i % w, (i / w) | 0]); i = s.from[i]; }
  return out.reverse();
}
