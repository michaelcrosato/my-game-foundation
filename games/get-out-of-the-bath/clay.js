// Soft bodies pressed out of simple shapes: a list of balls and pills that melt into each other, turned into one skin.
export const hex = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
export const ball = (c, x, y, z, r, k = 0.3, sx = 1, sy = 1, sz = 1) => { const m = Math.min(sx, sy, sz); return { c: hex(c), k, lo: [x - r * sx, y - r * sy, z - r * sz], hi: [x + r * sx, y + r * sy, z + r * sz], d: (X, Y, Z) => { const a = (X - x) / sx, b = (Y - y) / sy, e = (Z - z) / sz; return (Math.sqrt(a * a + b * b + e * e) - r) * m; } }; };
export const pill = (c, ax, ay, az, bx, by, bz, ra, rb = ra, k = 0.3) => { const ex = bx - ax, ey = by - ay, ez = bz - az, l = ex * ex + ey * ey + ez * ez || 1, m = Math.max(ra, rb); return { c: hex(c), k, lo: [Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.min(az, bz) - m], hi: [Math.max(ax, bx) + m, Math.max(ay, by) + m, Math.max(az, bz) + m], d: (X, Y, Z) => { const t = Math.max(0, Math.min(1, ((X - ax) * ex + (Y - ay) * ey + (Z - az) * ez) / l)), a = X - ax - ex * t, b = Y - ay - ey * t, c2 = Z - az - ez * t; return Math.sqrt(a * a + b * b + c2 * c2) - (ra + (rb - ra) * t); } }; };
export const slab = (c, x, y, z, hx, hy, hz, r, k = 0.2) => ({ c: hex(c), k, lo: [x - hx - r, y - hy - r, z - hz - r], hi: [x + hx + r, y + hy + r, z + hz + r], d: (X, Y, Z) => { const a = Math.abs(X - x) - hx, b = Math.abs(Y - y) - hy, e = Math.abs(Z - z) - hz, m = Math.max(a, b, e); return (m > 0 ? Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) : m) - r; } });
/** Cuts away instead of adding. */
export const cut = (p) => ({ ...p, cut: true });

export function mold(THREE, parts, cell) {
  const field = (x, y, z) => { let d = 1e9; for (const p of parts) { const e = p.d(x, y, z), k = p.k; if (p.cut) { const h = Math.max(0, Math.min(1, 0.5 - (0.5 * (d + e)) / k)); d = d + (-e - d) * h + k * h * (1 - h); } else { const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (e - d)) / k)); d = e + (d - e) * h - k * h * (1 - h); } } return d; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of parts) if (!p.cut) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.lo[i] - cell * 2); hi[i] = Math.max(hi[i], p.hi[i] + cell * 2); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const at = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], C = [], I = [], e = cell * 0.4;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, x = 0, y = 0, z = 0;
    const v = (a, b, c) => V[id(i + a, j + b, k + c)], cross = (a, b, c, d, f, g) => { const p = v(a, b, c), q = v(d, f, g); if (p < 0 !== q < 0) { const t = p / (p - q); x += a + (d - a) * t; y += b + (f - b) * t; z += c + (g - c) * t; m++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { cross(0, a, b, 1, a, b); cross(a, 0, b, a, 1, b); cross(a, b, 0, a, b, 1); }
    if (!m) continue;
    const X = lo[0] + (i + x / m) * cell, Y = lo[1] + (j + y / m) * cell, Z = lo[2] + (k + z / m) * cell;
    at[id(i, j, k)] = P.length / 3; P.push(X, Y, Z);
    let a = field(X + e, Y, Z) - field(X - e, Y, Z), b = field(X, Y + e, Z) - field(X, Y - e, Z), c = field(X, Y, Z + e) - field(X, Y, Z - e); const l = Math.hypot(a, b, c) || 1; N.push(a / l, b / l, c / l);
    let r = 0, g = 0, h = 0, w = 0; for (const p of parts) { if (p.cut && !p.paint) continue; const q = Math.exp((-Math.abs(p.d(X, Y, Z)) / Math.max(p.k * 0.35, cell * 0.5)) * 2); r += p.c[0] * q; g += p.c[1] * q; h += p.c[2] * q; w += q; } C.push(r / w, g / w, h / w);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s !== V[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s);
    if (s !== V[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s);
    if (s !== V[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
