// The map itself: linen, the square with its setts and pump, and the town round it, all in one faded thread.
// Worked once for a screen size, then only shown.
import { LINEN, SLATE, SLATE_DARK, SLATE_LIGHT, INK } from './dye.js';
import { canvasOf, weave, satin, running, mix } from './stitch.js';
import { makeRng } from '../../base/index.js';

export const BLEED = 24;                                   // the cloth is a little bigger than the screen, so it can jerk

export function town(L, w, h, dpr, face) {
  const rng = makeRng(`town/${L.W}`), out = canvasOf((w + BLEED * 2) * dpr, (h + BLEED * 2) * dpr), c = out.getContext('2d'), { u, ox, oy, W, H } = L;
  weave(c, out.width, out.height, dpr * Math.max(0.8, Math.min(1.5, h / 900)), rng, LINEN);
  c.setTransform(dpr, 0, 0, dpr, BLEED * dpr, BLEED * dpr);
  const k = Math.max(0.55, u / 80), X = (x) => ox + x * u, Y = (y) => oy + y * u, far = (x, y, m) => X(x) < -BLEED - m * u || X(x) > w + BLEED + m * u || Y(y) < -BLEED - m * u || Y(y) > h + BLEED + m * u;
  // years on a wall: a hoop's ring, folds, a spilt cup
  c.strokeStyle = 'rgba(120,92,52,.10)'; c.lineWidth = u * 0.32; c.beginPath(); c.arc(X(W * 0.36), Y(H * 0.56), u * 3.5, 0, 7); c.stroke(); c.lineWidth = u * 0.05; c.strokeStyle = 'rgba(255,250,230,.2)'; c.beginPath(); c.arc(X(W * 0.36), Y(H * 0.56), u * 3.66, 0, 7); c.stroke();
  for (const at of [0.25, 0.5, 0.75]) { for (const [d, s] of [[-1.5, 'rgba(255,252,236,.22)'], [1.5, 'rgba(96,70,38,.16)']]) { c.fillStyle = s; c.fillRect(w * at + d, -BLEED, 2.4, h + BLEED * 2); if (at === 0.5) c.fillRect(-BLEED, h * at + d, w + BLEED * 2, 2.4); } }
  // the setts, laid in fans
  c.save(); c.globalAlpha = 0.34; c.strokeStyle = SLATE; c.lineWidth = 1.3 * k; c.lineCap = 'round'; c.beginPath();
  for (let gy = 0; gy <= H / 0.8 + 1; gy++) for (let gx = -1; gx <= W / 1.6 + 1; gx++) { const cx = (gx + (gy % 2) * 0.5) * 1.6, cy = gy * 0.8 + 0.4;
    for (const r of [0.28, 0.52, 0.76]) for (let a = Math.PI * 1.08; a < Math.PI * 1.94; a += 0.13 / r) { if (rng() < 0.12) continue; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, x2 = cx + Math.cos(a + 0.075 / r) * r, y2 = cy + Math.sin(a + 0.075 / r) * r; if (Math.min(x, x2) < 0.12 || Math.max(x, x2) > W - 0.12 || Math.min(y, y2) < 0.12 || Math.max(y, y2) > H - 0.12) continue; c.moveTo(X(x), Y(y)); c.lineTo(X(x2), Y(y2)); } }
  c.stroke(); c.restore();
  // houses in rings round the square, with streets let in between
  const gaps = { top: [[W * 0.3, 0.95]], bottom: [[W * 0.66, 1.05]], left: [[H * 0.42, 0.9]], right: [[H * 0.6, 0.9]] };
  const pale = [mix(SLATE, LINEN, 0.3), mix(SLATE_DARK, LINEN, 0.3), mix(SLATE_LIGHT, LINEN, 0.35)];
  const house = (x, y, a, b) => {                            // middle, half sizes, in field units
    if (far(x, y, 1.5)) return;
    const l = X(x - a), r = X(x + a), t = Y(y - b), m = Y(y + b), long = a >= b, tone = rng.range(0, 0.35), body = mix('#7d8a91', LINEN, 0.12 + tone);
    c.save(); c.globalAlpha = 0.92;
    const dk = mix(SLATE_DARK, LINEN, 0.1 + tone * 0.7), lt = mix('#93a0a6', LINEN, 0.16 + tone);
    if (rng() < 0.62) {                                      // a hipped roof: four slopes, each sewn its own way, lit from the top left
      const q = Math.min(r - l, m - t) * 0.5, cy = (t + m) / 2, cx = (l + r) / 2, A = long ? [l + q, cy] : [cx, t + q], B = long ? [r - q, cy] : [cx, m - q];
      const slopes = long ? [[[l, m], [r, m], B, A], [[r, t], [r, m], B], [[l, t], [l, m], A], [[l, t], [r, t], B, A]] : [[[l, m], [r, m], B], [[r, t], [r, m], B, A], [[l, t], [l, m], B, A], [[l, t], [r, t], A]];
      slopes.forEach((f, i) => satin(c, f, i === 0 || i === 3 ? Math.PI / 2 : 0, [dk, mix(SLATE_DARK, LINEN, 0.02 + tone * 0.5), body, lt][i], pale[1], pale[2], k, rng, { lift: i < 2 ? 3 : 0 }));
    } else if (long) { const mid = (t + m) / 2; satin(c, [[l, t], [r, t], [r, mid], [l, mid]], Math.PI / 2, body, pale[1], pale[2], k, rng); satin(c, [[l, mid], [r, mid], [r, m], [l, m]], Math.PI / 2, mix(SLATE_DARK, LINEN, 0.16 + tone), pale[1], pale[0], k, rng, { lift: 3 }); }
    else { const mid = (l + r) / 2; satin(c, [[l, t], [mid, t], [mid, m], [l, m]], 0, body, pale[1], pale[2], k, rng); satin(c, [[mid, t], [r, t], [r, m], [mid, m]], 0, mix(SLATE_DARK, LINEN, 0.16 + tone), pale[1], pale[0], k, rng, { lift: 3 }); }
    if (rng() < 0.7) { const cx = long ? rng.range(l + 6, r - 10) : (l + r) / 2 - 3 * k, cy = long ? (t + m) / 2 - 3 * k : rng.range(t + 6, m - 10); c.fillStyle = SLATE_DARK; c.fillRect(cx, cy, 6 * k, 6 * k); c.fillStyle = 'rgba(240,232,210,.8)'; c.fillRect(cx + 1.6 * k, cy + 1.6 * k, 2.8 * k, 2.8 * k); }
    c.restore();
  };
  const tree = (x, y, r) => { if (far(x, y, 1)) return; c.save(); c.strokeStyle = 'rgba(50,34,20,.22)'; c.lineWidth = 2 * k; c.beginPath(); c.arc(X(x) + 1.5 * k, Y(y) + 2.5 * k, r * u, 0, 7); c.stroke(); c.strokeStyle = rng() < 0.5 ? pale[0] : pale[1]; c.lineWidth = 2 * k; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + r * 9; c.moveTo(X(x) + Math.cos(a) * r * u * 0.18, Y(y) + Math.sin(a) * r * u * 0.18); c.lineTo(X(x) + Math.cos(a) * r * u * rng.range(0.85, 1.1), Y(y) + Math.sin(a) * r * u * rng.range(0.85, 1.1)); } c.stroke(); c.restore(); };
  for (const [ring, off] of [[0, 0.42], [1, 2.5], [2, 4.6], [3, 6.7]]) for (const side of ['top', 'bottom', 'left', 'right']) {
    const flat = side === 'top' || side === 'bottom', long = flat ? W : H, from = -off - (flat ? 1.4 : 0), to = long + off + (flat ? 1.4 : 0);
    for (let at = from; at < to;) {
      const wide = rng.range(0.85, 1.9), deep = rng.range(0.85, 1.45), mid = at + wide / 2, open = gaps[side].some(([g, r]) => Math.abs(g - mid) < r / 2 + wide / 2);
      const d = off + deep / 2 + rng.range(0, 0.12), x = flat ? mid : side === 'left' ? -d : W + d, y = flat ? (side === 'top' ? -d : H + d) : mid;
      if (open) { at += 0.2; continue; }
      if (ring && rng() < 0.42) { tree(x, y, rng.range(0.22, 0.4)); if (rng() < 0.5) tree(x + 0.5, y + 0.4, rng.range(0.18, 0.3)); } else house(x, y, flat ? wide / 2 : deep / 2, flat ? deep / 2 : wide / 2);
      at += wide + rng.range(0.05, 0.16);
    }
  }
  // streets: two running lines and a name
  c.font = `${u * 0.3}px ${face}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const street = (x, y, dx, dy, wide, name) => { for (const s of [-1, 1]) running(c, [[X(x + dy * s * wide), Y(y + dx * s * wide)], [X(x + dy * s * wide + dx * 9), Y(y + dx * s * wide + dy * 9)]], SLATE, k, { dash: 8, gap: 5, wide: 2 }); c.save(); c.translate(X(x + dx * 1.15), Y(y + dy * 1.15)); if (dx) c.rotate(0); else c.rotate(-Math.PI / 2); c.fillStyle = SLATE_DARK; c.globalAlpha = 0.85; if (dx || !L.small) c.fillText(name, 0, 0); c.restore(); };
  street(W * 0.3, 0, 0, -1, 0.38, 'Cheap St'); street(W * 0.66, H, 0, 1, 0.42, 'Tallow Ln'); street(0, H * 0.42, -1, 0, 0.36, 'Fish Row'); street(W, H * 0.6, 1, 0, 0.36, 'Bell Lane');
  // the kerb
  const edge = (d) => [[X(-d), Y(-d)], [X(W + d), Y(-d)], [X(W + d), Y(H + d)], [X(-d), Y(H + d)], [X(-d), Y(-d)]];
  running(c, edge(0.04), SLATE_DARK, k, { dash: 13, gap: 3, wide: 3 }); running(c, edge(0.17), SLATE, k, { dash: 6, gap: 6, wide: 1.8 });
  // the pump and its basin
  const px = X(W / 2), py = Y(H / 2), oct = (r) => Array.from({ length: 8 }, (_, i) => [px + Math.cos(i * Math.PI / 4 + 0.39) * r * u, py + Math.sin(i * Math.PI / 4 + 0.39) * r * u]);
  satin(c, oct(0.56), 0.3, mix(SLATE_DARK, LINEN, 0.05), '#36424a', SLATE_LIGHT, k, rng, { lift: 4 }); satin(c, oct(0.4), 1.2, '#a9b7ba', SLATE, '#d5dfdf', k, rng, { lift: -1.5 }); satin(c, oct(0.15), 0, SLATE_DARK, INK, SLATE_LIGHT, k, rng);
  return out;
}
