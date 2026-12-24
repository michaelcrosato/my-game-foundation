// The graver: everything in the picture is a line that swells and thins. No fills but paper and solid ink.

/** Lines at an angle through a box, each as wide as shade(x, y) says (0 to 1 of the pitch; null lifts the tool). lift(x, y) bends them. */
export function engrave(c, [x0, y0, x1, y1], { angle = 0, pitch = 5, step = 4, shade, lift = null, most = 0.92, least = 0.05 }) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2, ux = Math.cos(angle), uy = Math.sin(angle), vx = -uy, vy = ux;
  c.beginPath();
  for (let v = -Math.floor(R / pitch) * pitch; v <= R; v += pitch) {
    let up = [], down = [];
    const cut = () => { if (up.length > 1) { c.moveTo(up[0][0], up[0][1]); for (const p of up) c.lineTo(p[0], p[1]); for (let i = down.length - 1; i >= 0; i--) c.lineTo(down[i][0], down[i][1]); c.closePath(); } up = []; down = []; };
    for (let u = -R; u <= R + step; u += step) {
      const x = cx + ux * u + vx * v, y = cy + uy * u + vy * v;
      const s = x < x0 || x > x1 || y < y0 || y > y1 ? null : shade(x, y);
      if (s === null || s < least) { cut(); continue; }
      const t = Math.min(most, s) * pitch / 2, l = lift ? lift(x, y) : 0, px = x + vx * l, py = y + vy * l;
      up.push([px - vx * t, py - vy * t]); down.push([px + vx * t, py + vy * t]);
    }
    cut();
  }
  c.fill();
}
/** Plain ruling inside a polygon: the line's width may change from line to line. */
export function rule(c, poly, angle, pitch, width) {
  const ux = Math.cos(angle), uy = Math.sin(angle), vx = -uy, vy = ux, at = poly.map(([x, y]) => x * vx + y * vy), lo = Math.min(...at), hi = Math.max(...at);
  c.beginPath();
  for (let v = Math.ceil(lo / pitch) * pitch; v < hi; v += pitch) {
    const hits = [];
    for (let i = 0; i < poly.length; i++) { const a = at[i], b = at[(i + 1) % poly.length]; if ((a <= v) !== (b <= v)) { const k = (v - a) / (b - a), p = poly[i], q = poly[(i + 1) % poly.length]; hits.push((p[0] + (q[0] - p[0]) * k) * ux + (p[1] + (q[1] - p[1]) * k) * uy); } }
    hits.sort((a, b) => a - b);
    const t = (typeof width === 'function' ? width((v - lo) / (hi - lo)) : width) / 2;
    for (let i = 0; i + 1 < hits.length; i += 2) {
      const [a, b] = [hits[i], hits[i + 1]], q = (u, d) => [ux * u + vx * (v + d), uy * u + vy * (v + d)];
      const p = [q(a, -t), q(b, -t), q(b, t), q(a, t)]; c.moveTo(...p[0]); for (const z of p.slice(1)) c.lineTo(...z); c.closePath();
    }
  }
  c.fill();
}
/** Lathe work: one wave turned round a centre again and again, a little further each time. */
export function rosette(c, x, y, r, { petals = 12, turns = 8, inner = 0.45, depth = 0.5, width = 0.8, twist = 1, rings = 1 } = {}) {
  c.lineWidth = width;
  for (let ring = 0; ring < rings; ring++) {
    const mid = r * (inner + (1 - inner) * (ring + 0.5) / rings), amp = r * (1 - inner) / rings * depth;
    for (let k = 0; k < turns; k++) {
      c.beginPath();
      const n = Math.max(60, petals * 14);
      for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, q = mid + amp * Math.cos(petals * a + (k / turns) * Math.PI * 2 * twist + ring) * (0.8 + 0.2 * Math.cos((k / turns) * 6.28)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.stroke();
    }
  }
}
/** A border of crossing waves from (x0, y0) to (x1, y1). */
export function braid(c, x0, y0, x1, y1, tall, { waves = 6, strands = 6, width = 0.8, beat = 3 } = {}) {
  const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, n = Math.max(24, Math.round(len / 4));
  c.lineWidth = width;
  for (let k = 0; k < strands; k++) {
    c.beginPath();
    for (let i = 0; i <= n; i++) { const u = i / n, a = Math.sin(u * waves * Math.PI * 2 + (k / strands) * Math.PI * 2) * (0.62 + 0.38 * Math.cos(u * waves * Math.PI * 2 / beat + k)), d = a * tall / 2; c[i ? 'lineTo' : 'moveTo'](x0 + ux * len * u - uy * d, y0 + uy * len * u + ux * d); }
    c.stroke();
  }
}

// ---- the portrait ----
const LUMPS = [                                             // x, y, half width, half height, turn, how near
  [0.80, 0.60, 0.34, 0.075, 0.50, -0.2], [0.10, 0.36, 0.62, 0.40, 0.32, 0], [-0.26, 0.20, 0.37, 0.42, -0.2, 0.05],
  [-0.33, -0.14, 0.205, 0.36, 0.16, 0.02], [-0.36, -0.47, 0.205, 0.17, 0, 0.1], [-0.60, -0.42, 0.13, 0.042, -0.16, 0.05],
  [0.30, 0.36, 0.56, 0.235, 0.36, 0.32],
].map(([x, y, a, b, r, z]) => ({ x, y, a, b, z, c: Math.cos(r), s: Math.sin(r) }));
function body(x, y) {
  let top = null;
  for (const e of LUMPS) {
    const dx = x - e.x, dy = y - e.y, u = (dx * e.c + dy * e.s) / e.a, v = (-dx * e.s + dy * e.c) / e.b, d = 1 - u * u - v * v;
    if (d <= 0) continue;
    const rise = Math.sqrt(d), z = e.z + rise * Math.min(e.a, e.b);
    if (!top || z > top.z) { const nu = u / e.a, nv = v / e.b, nx = nu * e.c - nv * e.s, ny = nu * e.s + nv * e.c, nz = rise / Math.min(e.a, e.b), l = Math.hypot(nx, ny, nz); top = { z, e, u, v, nx: nx / l, ny: ny / l, nz: nz / l }; }
  }
  return top;
}
/** The clockwork pigeon in its oval, drawn round (0, 0) with the oval `r` high. The key is apart, because it turns. */
export function portrait(c, r, ink, paper, { pitch = 5, ground = true, plate = false } = {}) {
  // on the plate the cuts are the bright part, so light and dark change places
  const tone = (v) => (v === null ? null : plate ? Math.max(0.06, 0.92 - v * 1.05) : v);
  const k = r * 0.86, ox = 0.08, oy = -0.02, look = (x, y) => body(x / k + ox, y / k + oy);
  const wide = r * 0.84, inOval = (x, y) => (x / wide) ** 2 + (y / r) ** 2 < 0.93;
  c.save();
  if (ground) { c.fillStyle = paper; c.beginPath(); c.ellipse(0, 0, wide, r, 0, 0, 7); c.fill(); }
  c.fillStyle = ink;
  const lift = (x, y) => { const b = look(x, y); return b ? -Math.max(0, b.z) * k * 0.12 : 0; };
  const light = (b) => Math.max(0, (b.nx * -0.5 + b.ny * -0.62 + b.nz * 0.6));
  engrave(c, [-wide, -r, wide, r], { pitch, step: Math.max(2, pitch * 0.5), lift, shade: (x, y) => {
    const b = look(x, y);
    if (b) { let s = 0.86 - light(b) * 0.86; if (b.e === LUMPS[6]) s += 0.10 * (Math.sin(b.u * 13 + b.v * 5) > 0.55 ? 1 : 0) + (b.v > 0.55 ? 0.15 : 0); if (b.e === LUMPS[3]) s += 0.12 * Math.sin(b.v * 16); return tone(Math.max(0.07, s)); }
    return ground && inOval(x, y) ? tone(0.30 + 0.22 * (x / wide) + 0.16 * (y / r)) * (plate ? 0.55 : 1) : null;
  } });
  // the second cut, only where it is dark
  engrave(c, [-wide, -r, wide, r], { angle: 0.95, pitch: pitch * 1.05, step: Math.max(2, pitch * 0.5), least: 0.012, shade: (x, y) => { const b = look(x, y); if (!b) return ground && !plate && inOval(x, y) && x > -wide * 0.2 ? 0.34 * ((x / wide + 0.2) / 1.2) ** 1.4 : null; const s = plate ? light(b) * 1.1 - 0.52 : 0.55 - light(b) * 1.15; return s > 0 ? s : null; } });
  // seams, rivets, the eye
  const P = (x, y) => [(x - ox) * k, (y - oy) * k]; c.strokeStyle = ink; c.lineJoin = 'round'; c.lineCap = 'round';
  const line = (pts, w) => { c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(...p))); c.stroke(); };
  const e = LUMPS[6], ring = (t, q = 1) => { const u = Math.cos(t) * e.a * q, v = Math.sin(t) * e.b * q; return [e.x + u * e.c - v * e.s, e.y + u * e.s + v * e.c]; };
  line(Array.from({ length: 49 }, (_, i) => ring((i / 48) * Math.PI * 2)), pitch * 0.34);
  for (let i = 0; i < 17; i++) { const [x, y] = P(...ring((i / 17) * Math.PI * 2 + 0.1, 0.86)); c.fillStyle = paper; c.beginPath(); c.arc(x, y, k * 0.014, 0, 7); c.fill(); c.lineWidth = pitch * 0.18; c.stroke(); }
  for (const q of [0.2, 0.42, 0.64]) line(Array.from({ length: 12 }, (_, i) => { const u = (0.98 - i * 0.07) * e.a, v = (q - 0.05 * i * 0.2) * e.b * 1.1 * (1 - i * 0.03); return [e.x + u * e.c * 0.98 - v * e.s, e.y + u * e.s * 0.98 + v * e.c]; }), pitch * 0.3);
  const [ex, ey] = P(-0.41, -0.50); c.fillStyle = paper; c.beginPath(); c.arc(ex, ey, k * 0.052, 0, 7); c.fill(); c.lineWidth = pitch * 0.3; c.stroke(); c.fillStyle = ink; c.beginPath(); c.arc(ex, ey, k * 0.027, 0, 7); c.fill();
  c.fillStyle = paper; c.beginPath(); c.arc(ex - k * 0.009, ey - k * 0.01, k * 0.008, 0, 7); c.fill();
  c.restore();
}
/** Where the key goes into the portrait's back, and how big it is, for a portrait `r` high. */
export const keyhole = (r) => ({ x: (0.30 - 0.08) * r * 0.86, y: (0.0 + 0.02) * r * 0.86, size: r * 0.34 });
/** The key, seen from the side: turning it only narrows and widens the bow, as a real one does. */
export function key(c, x, y, size, turn, ink, paper, tilt = 0.32) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.lineJoin = 'round';
  const w = Math.cos(turn), l = size * 0.55, bow = size * 0.46;
  c.fillStyle = paper; c.strokeStyle = ink; c.lineWidth = Math.max(1.2, size * 0.035);
  c.beginPath(); c.rect(-size * 0.055, -l, size * 0.11, l * 1.25); c.fill(); c.stroke();
  for (const s of [-1, 1]) {
    const a = bow * w * s, thick = size * 0.05 * Math.abs(Math.sin(turn)) + size * 0.02;
    c.beginPath(); c.ellipse(a * 0.62, -l - size * 0.20, Math.max(thick, Math.abs(a) * 0.62), size * 0.25, 0, 0, 7); c.fill(); c.stroke();
    if (Math.abs(w) > 0.25) { c.beginPath(); c.ellipse(a * 0.66, -l - size * 0.20, Math.abs(a) * 0.27, size * 0.11, 0, 0, 7); c.stroke(); }
    c.fillStyle = ink; const dark = s * w > 0; if (dark) rule(c, [[a * 0.95, -l - size * 0.36], [a * 1.2, -l - size * 0.2], [a * 0.95, -l - size * 0.03], [a * 0.98, -l - size * 0.2]], 0.3, size * 0.045, size * 0.022); c.fillStyle = paper;
  }
  c.beginPath(); c.arc(0, -l - size * 0.02, size * 0.085, 0, 7); c.fill(); c.stroke();
  c.fillStyle = ink; rule(c, [[0, -l + size * 0.05], [size * 0.055, -l + size * 0.05], [size * 0.055, l * 0.22], [0, l * 0.22]], 0, size * 0.045, size * 0.022);
  c.restore();
}
