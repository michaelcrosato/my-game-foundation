// Measures a pile from outside, with sums of its own: a part that marks its own homework would find it right.
const corners = (b) => { const c = Math.cos(b.a), s = Math.sin(b.a); return (b.parts ?? [b]).map((q) => { const o = b.parts ? q : { x: 0, y: 0, a: 0 }, pc = Math.cos(b.a + o.a), ps = Math.sin(b.a + o.a), x = b.x + o.x * c - o.y * s, y = b.y + o.x * s + o.y * c; if (q.r) return { x, y, r: q.r }; const P = q.pts ?? [[-q.w / 2, -q.h / 2], [q.w / 2, -q.h / 2], [q.w / 2, q.h / 2], [-q.w / 2, q.h / 2]]; return { x, y, r: 0, P: P.map(([u, v]) => [x + u * pc - v * ps, y + u * ps + v * pc]) }; }); };
/** How deep two shapes are in each other: the least that parts them. 0 or less when they don't touch. */
function deep(a, b) {
  const axes = []; for (const s of [a, b]) if (s.P) s.P.forEach(([x, y], i) => { const [u, v] = s.P[(i + 1) % s.P.length], l = Math.hypot(u - x, v - y); axes.push([(v - y) / l, (x - u) / l]); });
  for (const [s, o] of [[a, b], [b, a]]) if (s.r) for (const [x, y] of o.P ?? [[o.x, o.y]]) { const l = Math.hypot(x - s.x, y - s.y); if (l > 1e-9) axes.push([(x - s.x) / l, (y - s.y) / l]); }
  const span = (s, [x, y]) => { if (s.r) { const m = s.x * x + s.y * y; return [m - s.r, m + s.r]; } const d = s.P.map(([u, v]) => u * x + v * y); return [Math.min(...d), Math.max(...d)]; };
  let best = Infinity; for (const ax of axes) { const [l, h] = span(a, ax), [m, k] = span(b, ax); best = Math.min(best, h - m, k - l); } return best;
}
/** The deepest overlap of any two things that may not overlap. */
export function deepest(p) {
  const S = p.bodies.map((b) => (b.line || b.ghost ? null : corners(b))), far = p.bodies.map((b) => (b.line ? 0 : Math.max(...(b.parts ?? [b]).map((q) => Math.hypot(q.x && b.parts ? q.x : 0, q.y && b.parts ? q.y : 0) + (q.r ?? (q.pts ? Math.max(...q.pts.map(([x, y]) => Math.hypot(x, y))) : Math.hypot(q.w, q.h) / 2)))))); let most = 0;
  const tied = new Set(p.joints.map((j) => `${j.a} ${j.b}`));
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = p.bodies[i], b = p.bodies[j]; if (!S[i] || !S[j] || (!a.m && !b.m) || (a.pass && a.pass === b.pass) || Math.abs(a.x - b.x) > far[i] + far[j] || Math.abs(a.y - b.y) > far[i] + far[j] || tied.has(`${a.id} ${b.id}`) || tied.has(`${b.id} ${a.id}`)) continue; for (const s of S[i]) for (const o of S[j]) most = Math.max(most, deep(s, o)); }
  return most;
}
/** How far anything has sunk into a line of ground, where its middle is still in front of it. */
export function sunk(p) {
  let most = 0; for (const g of p.bodies) if (g.line) { const c = Math.cos(g.a), s = Math.sin(g.a), L = g.line.map(([x, y]) => [g.x + x * c - y * s, g.y + x * s + y * c]); for (const b of p.bodies) if (b.m) for (const q of corners(b)) for (let i = 0; i + 1 < L.length; i++) {
    const [x, y] = L[i], ex = L[i + 1][0] - x, ey = L[i + 1][1] - y, l = Math.hypot(ex, ey), front = (u, v) => ((u - x) * ey - (v - y) * ex) / l, along = (u, v) => ((u - x) * ex + (v - y) * ey) / l; if (front(q.x, q.y) <= 0 || along(q.x, q.y) < 0 || along(q.x, q.y) > l) continue;
    if (q.r) most = Math.max(most, q.r - front(q.x, q.y)); else for (const [u, v] of q.P) if (along(u, v) > 0 && along(u, v) < l) most = Math.max(most, -front(u, v));
  } } return most;
}
/** The widest gap in any pin, and how much too long any rope is. */
export function widest(p) {
  const by = new Map(p.bodies.map((b) => [b.id, b])), at = (id, x, y) => { const b = by.get(id); if (!b) return [x, y]; const c = Math.cos(b.a), s = Math.sin(b.a); return [b.x + x * c - y * s, b.y + x * s + y * c]; }; let most = 0;
  for (const j of p.joints) { if (j.kind !== 'pin' && j.kind !== 'rope') continue; const [x, y] = at(j.a, j.ax, j.ay), [u, v] = at(j.b, j.bx, j.by), d = Math.hypot(u - x, v - y); most = Math.max(most, j.kind === 'pin' ? d : d - j.long); }
  return most;
}
