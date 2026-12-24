// A paint marker on wet perspex: words that are written, crossed out and scribbled over, drops of rain, and a squeegee.
import { INK } from './bay.js';
export const WHITE = '#f4f8f8', DARK = '#12202c', LOUD = INK.loud, EDGE = 'rgba(16,34,48,.62)';
const jig = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
export const soon = (t, from, long) => Math.max(0, Math.min(1, (t - from) / long));

/** Words by hand: `show` 0 to 1 writes them from the left, `turn` tips the line. */
export function write(pane, words, x, y, { show = 1, turn = 0, color = WHITE, edge = true, alpha = 1, size = 'body', ...more } = {}) {
  if (show <= 0 || alpha <= 0) return { w: 0, h: 0 }; const { ctx } = pane, px = typeof size === 'number' ? size : pane.size(size); ctx.save(); ctx.translate(x, y); if (turn) ctx.rotate(turn); ctx.globalAlpha = alpha;
  if (show < 1) { const w = Math.min(more.max ?? Infinity, pane.measure(words, px)) + px, l = more.align === 'center' ? -w / 2 : more.align === 'right' ? -w + px * 0.5 : -px * 0.2; ctx.beginPath(); ctx.rect(l, -px * 2, w * show, px * 5); ctx.clip(); }
  const r = pane.text(words, 0, 0, { size: px, color, edge: edge ? { color: EDGE, width: Math.max(2, px * 0.13) } : null, ...more }); ctx.restore(); return r;
}
/** One stroke through points, wobbling as a hurried hand does. */
export function stroke(ctx, pts, wide, { color = WHITE, show = 1, edge = true, alpha = 1 } = {}) {
  if (show <= 0 || alpha <= 0) return; let long = 0; const l = pts.map((p, i) => (long += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)), stop = long * show; ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) { if (l[i] <= stop) ctx.lineTo(...pts[i]); else { const f = (stop - l[i - 1]) / (l[i] - l[i - 1] || 1); if (f > 0) ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f); break; } }
  if (edge) { ctx.strokeStyle = EDGE; ctx.lineWidth = wide * 1.55; ctx.stroke(); } ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.stroke(); ctx.restore();
}
/** Filled in with a fat marker, back and forth. */
export function scribble(ctx, x, y, w, h, show, seed = 1, color = LOUD) {
  const n = Math.max(9, Math.round(w / (h * 0.2))), pts = []; for (let i = 0; i <= n; i++) pts.push([x + (i / n) * w + jig(i, seed) * h * 0.16, i % 2 ? y + h * (0.16 + jig(i, seed + 3) * 0.2) : y + h * (0.84 + jig(i, seed + 5) * 0.2)]);
  stroke(ctx, pts, h * 0.34, { color, show, edge: false });
}
export function arrow(ctx, x, y, way, long, wide, color = WHITE, show = 1) { const e = x + way * long, k = long * 0.38; stroke(ctx, [[x, y], [e, y + jig(long) * 3]], wide, { color, show: Math.min(1, show * 1.6) }); if (show > 0.6) stroke(ctx, [[e - way * k, y - k * 0.8], [e, y], [e - way * k, y + k * 0.8]], wide, { color }); }

/** The booth's window: rain on the outside, the ring of holes to talk through, screws in the corners. */
export function glass(pane, t, much = 1, clip = null) {
  const { ctx, w, h } = pane; ctx.save(); if (clip !== null) { ctx.beginPath(); ctx.rect(clip, 0, w - clip, h); ctx.clip(); }
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, `rgba(214,232,238,${0.2 * much})`); g.addColorStop(0.45, `rgba(214,232,238,${0.03 * much})`); g.addColorStop(0.7, `rgba(214,232,238,${0.11 * much})`); g.addColorStop(1, `rgba(20,44,60,${0.22 * much})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const n = Math.round(Math.min(150, w * h / 7000)), s = Math.min(w, h) / 720;
  for (let i = 0; i < n; i++) { const slow = i % 5 === 0, fall = slow ? ((t * (14 + jig(i, 9) * 14) * (1 + Math.sin(t * 1.3 + i) * 0.4)) % (h * 1.3)) : 0, x = (jig(i) + 0.5) * w + (slow ? Math.sin(fall * 0.03 + i) * 5 : 0), y = ((jig(i, 2) + 0.5) * h * 1.1 + fall) % (h * 1.12), r = (2 + (jig(i, 3) + 0.5) ** 3 * 11) * Math.max(0.8, s) * (slow ? 0.9 : 1);
    if (slow) { ctx.fillStyle = `rgba(226,240,244,${0.1 * much})`; ctx.fillRect(x - r * 0.45, y - r * 9, r * 0.9, r * 9); }
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.86, r * (slow ? 1.35 : 1), 0, 0, 7); ctx.fillStyle = `rgba(32,58,76,${0.26 * much})`; ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y + r * 0.34, r * 0.62, r * 0.5, 0, 0, 7); ctx.fillStyle = `rgba(236,246,247,${0.42 * much})`; ctx.fill(); ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.4, r * 0.17, 0, 7); ctx.fillStyle = `rgba(255,255,255,${0.8 * much})`; ctx.fill(); }
  ctx.restore();
}
export function holes(pane, x, y, r) { const { ctx } = pane, put = (a, b, k) => { ctx.beginPath(); ctx.arc(a, b, k, 0, 7); ctx.fillStyle = 'rgba(18,36,50,.42)'; ctx.fill(); ctx.lineWidth = k * 0.35; ctx.strokeStyle = 'rgba(240,250,250,.55)'; ctx.beginPath(); ctx.arc(a, b, k, 0.4, 2.6); ctx.stroke(); }; put(x, y, r * 0.11); for (const [n, k] of [[6, 0.42], [12, 0.82]]) for (let i = 0; i < n; i++) put(x + Math.cos(i / n * 6.283) * r * k, y + Math.sin(i / n * 6.283) * r * k, r * 0.11); }
/** The squeegee at x: a rubber blade in a metal bar, on a long handle. */
export function squeegee(pane, x) { const { ctx, h } = pane, s = Math.min(pane.w, h) / 720; ctx.save(); ctx.translate(x, 0); ctx.rotate(0.05); ctx.fillStyle = 'rgba(225,242,246,.5)'; ctx.fillRect(4 * s, -40, 26 * s, h + 80); ctx.fillStyle = '#1c2a35'; ctx.fillRect(-6 * s, -40, 12 * s, h * 0.86 + 40); ctx.fillStyle = '#aebfc6'; ctx.fillRect(-24 * s, -40, 19 * s, h * 0.86 + 40); ctx.fillStyle = '#dbe6ea'; ctx.fillRect(-21 * s, -40, 5 * s, h * 0.86 + 40); ctx.translate(-20 * s, h * 0.45); ctx.rotate(0.5); ctx.fillStyle = INK.blue; ctx.fillRect(-520 * s, -13 * s, 500 * s, 26 * s); ctx.fillStyle = '#7d8f98'; ctx.fillRect(-60 * s, -17 * s, 60 * s, 34 * s); ctx.restore(); }
