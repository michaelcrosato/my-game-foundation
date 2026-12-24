// Needlework: satin fills, running lines, the four players' threads, cotton tape, lettering. Everything seen is made of these.
import { DYES, TAPE, SCORCH } from './dye.js';
import { makeRng } from '../../base/index.js';

export const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
export const mix = (a, b, t) => { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

/** Woven linen, drawn a thread at a time, with slubs and thin places. Fills w by h device pixels. */
export function weave(c, w, h, k, rng, base) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const pitch = Math.max(2, 2.6 * k);
  for (const across of [true, false]) for (let at = 0; at < (across ? h : w); at += pitch) {
    const dark = rng() < 0.55; c.fillStyle = dark ? `rgba(90,66,36,${rng.range(0.03, 0.13)})` : `rgba(255,250,230,${rng.range(0.04, 0.2)})`;
    if (across) c.fillRect(0, at, w, pitch * rng.range(0.4, 0.75)); else c.fillRect(at, 0, pitch * rng.range(0.4, 0.75), h);
  }
  for (let i = (w * h) / (k * k * 5200); i > 0; i--) {           // slubs: a thread that was spun too thick
    const long = rng.range(14, 90) * k, x = rng() * w, y = rng() * h, up = rng() < 0.5; c.fillStyle = rng() < 0.5 ? 'rgba(255,250,228,.24)' : 'rgba(96,70,38,.14)';
    c.beginPath(); c.ellipse(x, y, up ? 1.1 * k : long / 2, up ? long / 2 : 1.1 * k, 0, 0, 7); c.fill();
  }
}

/** Fills a shape with satin stitch: threads laid side by side at one angle, each a little different. */
export function satin(c, points, angle, body, dark, light, k, rng, { gap = 2.4, lift = 2 } = {}) {
  const path = () => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  c.save(); c.translate(lift * k * 0.6, lift * k); path(); c.fillStyle = 'rgba(50,34,20,.34)'; c.fill(); c.restore();
  let cx = 0, cy = 0, r = 0; for (const [x, y] of points) { cx += x / points.length; cy += y / points.length; } for (const [x, y] of points) r = Math.max(r, Math.hypot(x - cx, y - cy));
  c.save(); path(); c.fillStyle = body; c.fill(); c.clip(); c.translate(cx, cy); c.rotate(angle); c.lineCap = 'butt';
  for (const [col, share, wide] of [[dark, 0.34, 0.5], [light, 0.3, 0.42]]) {
    c.strokeStyle = col; c.globalAlpha = 0.72; c.lineWidth = gap * k * wide; c.beginPath();
    for (let y = -r; y < r; y += gap * k) { if (rng() > share + 0.35) continue; const j = rng.range(-0.3, 0.3) * gap * k; c.moveTo(-r, y + j); c.lineTo(r, y + j + rng.range(-0.4, 0.4) * k); }
    c.stroke();
  }
  c.restore();
  c.save(); path(); c.strokeStyle = dark; c.globalAlpha = 0.5; c.lineWidth = 0.9 * k; c.stroke(); c.restore();
}

/** A line of separate stitches along points. */
export function running(c, points, color, k, { dash = 9, gap = 5, wide = 2.2, shadow = true, rng = null } = {}) {
  const lay = (dx, dy, style, w) => { c.strokeStyle = style; c.lineWidth = w * k; c.lineCap = 'round'; c.beginPath(); let left = 0, on = true;
    for (let i = 1; i < points.length; i++) { const [ax, ay] = points[i - 1], [bx, by] = points[i], len = Math.hypot(bx - ax, by - ay); let at = 0;
      while (at < len) { if (left <= 0) { on = !on; left = (on ? dash : gap) * k; } const go = Math.min(left, len - at); if (on) { c.moveTo(ax + ((bx - ax) * at) / len + dx, ay + ((by - ay) * at) / len + dy); c.lineTo(ax + ((bx - ax) * (at + go)) / len + dx, ay + ((by - ay) * (at + go)) / len + dy); } at += go; left -= go; } }
    c.stroke(); };
  if (shadow) lay(0.7 * k, 1.1 * k, 'rgba(50,34,20,.3)', wide); lay(0, 0, color, wide);
}

/**
 * One player's thread from point a to point b. Each dyer has a stitch of their own, so nobody needs the colour to tell.
 * `pts` gives screen positions. Batched: a few strokes a thread, however long.
 */
export function thread(c, who, pts, under, a, b, u, { faded = false } = {}) {
  if (b - a < 1) return;
  const D = DYES[who], line = (w, style, dx = 0, dy = 0, pick = 0) => { c.strokeStyle = style; c.lineWidth = w * u; c.beginPath(); let pen = false; for (let i = a; i <= b; i++) { const ok = i > a && under[i] === pick; if (ok) { if (!pen) c.moveTo(pts[i - 1][0] + dx, pts[i - 1][1] + dy); c.lineTo(pts[i][0] + dx, pts[i][1] + dy); } pen = ok; } c.stroke(); };
  c.save(); c.lineJoin = 'round';
  if (faded) { c.lineCap = 'butt'; c.globalAlpha *= who === 3 ? 0.2 : 0.3; line(0.075, D.body); c.globalAlpha *= 0.6; c.setLineDash([u * 0.06, u * 0.06]); line(0.03, D.dark); c.restore(); return; }     // cut thread: it lies flat and loses its colour
  c.lineCap = 'round'; line(0.1, 'rgba(40,26,14,.42)', u * 0.025, u * 0.05);
  // thread laid under the cloth shows only as a ridge
  c.save(); c.setLineDash([u * 0.05, u * 0.11]); line(0.05, D.body, 0, 0, 1); c.restore();
  c.save(); c.globalAlpha *= 0.35; line(0.13, 'rgba(255,250,232,.8)', -u * 0.02, -u * 0.03, 1); c.restore();
  const each = (n, fn) => { c.beginPath(); for (let i = Math.ceil(a / n) * n; i + n <= b; i += n) { if (under[i + 1] || under[i + n]) continue; const p = pts[i], q = pts[i + n], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1; fn(p, q, dx / d, dy / d, d); } c.stroke(); };
  if (who === 0) {                                          // chain stitch: a row of loops
    line(0.075, D.dark);
    c.strokeStyle = D.body; c.lineWidth = u * 0.05; each(2, (p, q, x, y, d) => { const s = u * 0.085; c.moveTo(p[0], p[1]); c.bezierCurveTo(p[0] + x * d * 0.35 - y * s, p[1] + y * d * 0.35 + x * s, q[0] - y * s, q[1] + x * s, q[0], q[1]); c.bezierCurveTo(q[0] + y * s, q[1] - x * s, p[0] + x * d * 0.35 + y * s, p[1] + y * d * 0.35 - x * s, p[0], p[1]); });
    c.strokeStyle = D.light; c.lineWidth = u * 0.016; each(2, (p, q, x, y, d) => { const s = u * 0.075; c.moveTo(p[0] + x * d * 0.25 + y * s, p[1] + y * d * 0.25 - x * s); c.lineTo(q[0] - x * d * 0.1 + y * s, q[1] - y * d * 0.1 - x * s); });
  } else if (who === 1) {                                   // running stitch: long, a short gap, long
    line(0.035, D.dark);
    c.strokeStyle = D.body; c.lineWidth = u * 0.12; each(4, (p, q, x, y) => { c.moveTo(p[0] + x * u * 0.09, p[1] + y * u * 0.09); c.lineTo(q[0] - x * u * 0.09, q[1] - y * u * 0.09); });
    c.strokeStyle = D.light; c.lineWidth = u * 0.025; each(4, (p, q, x, y) => { c.moveTo(p[0] + x * u * 0.1 - u * 0.012, p[1] + y * u * 0.1 - u * 0.03); c.lineTo(q[0] - x * u * 0.1 - u * 0.012, q[1] - y * u * 0.1 - u * 0.03); });
  } else if (who === 2) {                                   // cross stitch
    line(0.04, D.dark);
    for (const [col, w, off] of [[D.dark, 0.085, 0.012], [D.body, 0.06, 0]]) { c.strokeStyle = col; c.lineWidth = u * w; each(2, (p, q, x, y) => { const mx = (p[0] + q[0]) / 2 + off * u, my = (p[1] + q[1]) / 2 + off * u, s = u * 0.085; c.moveTo(mx - (x + y) * s, my - (y - x) * s); c.lineTo(mx + (x + y) * s, my + (y - x) * s); c.moveTo(mx - (x - y) * s, my - (y + x) * s); c.lineTo(mx + (x - y) * s, my + (y + x) * s); }); }
  } else {                                                  // rope stitch: laid cord with a slant
    line(0.125, D.dark); line(0.095, D.body);
    c.strokeStyle = D.light; c.lineWidth = u * 0.022; each(1, (p, q, x, y) => { const s = u * 0.045; c.moveTo(p[0] - y * s, p[1] + x * s); c.lineTo(q[0] + y * s, q[1] - x * s); });
  }
  c.restore();
}

/** What the fire has passed: a scorched track in the cloth. */
export function scorch(c, pts, a, b, u, rng) {
  c.strokeStyle = 'rgba(104,60,28,.5)'; c.lineCap = 'butt'; c.lineWidth = u * 0.055; c.beginPath(); for (let i = Math.max(1, Math.floor(a)); i <= Math.min(pts.length - 1, Math.ceil(b)); i++) if (pts[i - 1]) { c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); } c.stroke();
  for (let i = Math.max(0, Math.floor(a)); i <= Math.min(pts.length - 1, Math.ceil(b)); i++) {
    const [x, y] = pts[i]; c.fillStyle = 'rgba(134,82,34,.085)'; c.beginPath(); c.arc(x + rng.range(-0.05, 0.05) * u, y + rng.range(-0.06, 0.04) * u, rng.range(0.07, 0.16) * u, 0, 7); c.fill();
    c.fillStyle = `rgba(70,38,18,${rng.range(0.25, 0.65)})`; c.beginPath(); c.arc(x + rng.range(-0.025, 0.025) * u, y + rng.range(-0.025, 0.025) * u, rng.range(0.014, 0.036) * u, 0, 7); c.fill();
  }
}

/** A cotton name tape, sewn down at both ends. `on` is the one you are pointing at: dyed, and lifted off the cloth. */
export function tape(c, x, y, w, h, { on = false, press = false, off = false, tilt = 0, ends = true } = {}) {
  const k = h / 46, up = press ? 0.5 : on ? 2.4 : 1;
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(tilt); c.translate(-w / 2, -h / 2);
  c.fillStyle = 'rgba(30,18,10,.36)'; c.beginPath(); c.roundRect(2 * k * up * 0.6, 3 * k * up, w, h, 2 * k); c.fill();
  c.fillStyle = on ? '#a52e25' : off ? '#cfc5b0' : TAPE; c.beginPath(); c.roundRect(0, 0, w, h, 1.5 * k); c.fill();
  c.save(); c.clip(); c.fillStyle = on ? 'rgba(255,180,160,.10)' : 'rgba(120,96,60,.10)'; for (let i = 0; i < h; i += 3 * k) c.fillRect(0, i, w, 1.2 * k); c.fillStyle = on ? 'rgba(60,0,0,.12)' : 'rgba(120,96,60,.07)'; for (let i = 0; i < w; i += 4 * k) c.fillRect(i, 0, 1.2 * k, h);
  c.fillStyle = on ? 'rgba(60,8,4,.35)' : 'rgba(120,96,60,.28)'; c.fillRect(0, 2.5 * k, w, 1.4 * k); c.fillRect(0, h - 4 * k, w, 1.4 * k); c.restore();
  if (ends) { c.strokeStyle = on ? '#f3d9a4' : '#9b3128'; c.lineWidth = 2 * k; c.lineCap = 'round'; c.beginPath(); for (const ex of [7 * k, w - 7 * k]) for (let i = 0; i < 3; i++) { const cy = h * (0.24 + i * 0.26), s = 3.2 * k; c.moveTo(ex - s, cy - s); c.lineTo(ex + s, cy + s); c.moveTo(ex + s, cy - s); c.lineTo(ex - s, cy + s); } c.stroke(); }
  c.restore();
}

/** Words worked in satin stitch: the letters' shape, filled with slanted threads. Returns a canvas and where it sits. */
export function letters(words, face, px, dye, seed = 'letters') {
  const rng = makeRng(seed), lean = -0.5, probe = canvasOf(4, 4).getContext('2d'); probe.font = `${px}px ${face}`;
  const w = Math.ceil(probe.measureText(words).width), pad = Math.ceil(px * 0.16), W = w + pad * 2, H = Math.ceil(px * 1.25) + pad * 2, R = Math.ceil(Math.hypot(W, H));
  const mask = canvasOf(R, R), m = mask.getContext('2d'); m.translate(R / 2, R / 2); m.rotate(-lean); m.translate(-W / 2, -H / 2); m.font = `${px}px ${face}`; m.fillStyle = '#fff'; m.textBaseline = 'alphabetic'; m.fillText(words, pad, pad + px * 0.95);
  const data = m.getImageData(0, 0, R, R).data, out = canvasOf(W, H), c = out.getContext('2d'), gap = Math.max(1.6, px * 0.0135);
  c.font = `${px}px ${face}`; c.fillStyle = 'rgba(40,24,12,.4)'; c.fillText(words, pad + px * 0.018, pad + px * 0.985); c.lineWidth = px * 0.022; c.strokeStyle = dye.dark; c.lineJoin = 'round'; c.strokeText(words, pad, pad + px * 0.95); c.fillStyle = dye.dark; c.fillText(words, pad, pad + px * 0.95);
  c.translate(W / 2, H / 2); c.rotate(lean); c.translate(-R / 2, -R / 2); c.lineCap = 'round';
  const runs = []; for (let y = 0; y < R; y += gap) { const row = Math.floor(y) * R; let from = -1; for (let x = 0; x <= R; x++) { const in_ = x < R && data[(row + x) * 4 + 3] > 128; if (in_ && from < 0) from = x; else if (!in_ && from >= 0) { runs.push([from, x, y]); from = -1; } } }
  const most = px * 0.24;
  for (const [a, b, y] of runs) for (let x = a - rng() * most * 0.5; x < b; x += most) {
    const s = Math.max(a - px * 0.006, x), e = Math.min(b + px * 0.006, x + most * 0.97); if (e - s < 1) continue; const j = rng.range(-0.3, 0.3) * gap, t = rng();
    c.strokeStyle = t < 0.25 ? mix(dye.body, dye.dark, 0.4) : dye.body; c.lineWidth = gap * 0.95; c.beginPath(); c.moveTo(s, y + j); c.lineTo(e, y + j); c.stroke();
    if (t > 0.4) { c.strokeStyle = dye.light; c.globalAlpha = 0.5; c.lineWidth = gap * 0.34; c.beginPath(); c.moveTo(s + (e - s) * 0.3, y + j - gap * 0.2); c.lineTo(s + (e - s) * 0.68, y + j - gap * 0.2); c.stroke(); c.globalAlpha = 1; }
  }
  return { canvas: out, w: W, h: H, pad, base: pad + px * 0.95 };
}

/** A steel needle, eye at the back, pointing along x. */
export function needle(c, x, y, a, long, dye, { dim = 1 } = {}) {
  c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= dim;
  const w = long * 0.062, body = () => { c.beginPath(); c.moveTo(long * 0.62, 0); c.quadraticCurveTo(long * 0.2, -w, -long * 0.3, -w); c.quadraticCurveTo(-long * 0.44, 0, -long * 0.3, w); c.quadraticCurveTo(long * 0.2, w, long * 0.62, 0); c.closePath(); };
  c.save(); const s = Math.sin(a), co = Math.cos(a), sx = long * 0.05, sy = long * 0.1; c.translate(sx * co + sy * s, -sx * s + sy * co); c.fillStyle = 'rgba(30,18,10,.4)'; body(); c.fill(); c.restore();
  c.fillStyle = '#8b9096'; body(); c.fill(); c.strokeStyle = '#3c4146'; c.lineWidth = long * 0.012; c.stroke();
  c.strokeStyle = '#f4f7f8'; c.lineWidth = w * 0.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-long * 0.2, -w * 0.3); c.lineTo(long * 0.42, -w * 0.12); c.stroke();
  if (dye) { c.fillStyle = dye.dark; c.beginPath(); c.arc(-long * 0.27, 0, long * 0.165, 0, 7); c.fill(); c.fillStyle = dye.body; c.beginPath(); c.arc(-long * 0.275, -long * 0.008, long * 0.14, 0, 7); c.fill(); c.fillStyle = dye.light; c.beginPath(); c.arc(-long * 0.275 + Math.cos(-a - 2.2) * long * 0.06, Math.sin(-a - 2.2) * long * 0.06, long * 0.045, 0, 7); c.fill(); }
  c.restore();
}
export { SCORCH };
