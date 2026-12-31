// The hill as one skin: terraces with rounded edges, pools sunk into it with a rim, snow that sinks away. Rebuilt whenever a place changes, a few milliseconds each.
import { lattice, STEP, DEEP } from './hill.js';
const NX = 174, NZ = 158, W = 20, D = 18.2, X0 = -10, Z0 = -8.4;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Ground {
  constructor(THREE, hill) {
    const count = NX * NZ, around = lattice(11, -9.5, 11).filter((c) => !c.on); this.cells = hill.length; this.n = hill.length + around.length; this.hill = hill;
    const cx = [...hill.map((c) => c.x), ...around.map((c) => c.x)], cz = [...hill.map((c) => c.z), ...around.map((c) => c.z)];
    this.level = new Float32Array(this.n); this.rise = new Float32Array(this.n); this.dig = new Float32Array(this.n); this.shut = new Float32Array(this.n).fill(1); this.warm = new Float32Array(this.n); this.lit = new Float32Array(this.n * 3);
    for (let i = 0; i < this.n; i++) this.level[i] = i < hill.length ? hill[i].level * STEP : 0.02 - 0.22 * Math.max(0, Math.hypot(cx[i], cz[i] * 1.05) - 7.6);
    // who is near each corner: a hash by rows would be quicker, but this is done once
    const g = (this.geo = new THREE.BufferGeometry()), pos = (this.pos = new Float32Array(count * 3)); this.nor = new Float32Array(count * 3); this.aux = new Float32Array(count * 4); this.glow = new Float32Array(count * 3);
    this.id = new Uint16Array(count * 7); this.w1 = new Float32Array(count * 7); this.w2 = new Float32Array(count * 7); this.fine = new Float32Array(count);
    const rows = new Map(); for (let i = 0; i < this.n; i++) { const k = Math.round(cz[i] / 0.87); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(i); }
    for (let z = 0, v = 0; z < NZ; z++) for (let x = 0; x < NX; x++, v++) {
      const px = X0 + (x / (NX - 1)) * W, pz = Z0 + (z / (NZ - 1)) * D, qx = px + 0.07 * Math.sin(pz * 5.1 + px * 1.3) + 0.03 * Math.sin(pz * 11), qz = pz + 0.07 * Math.sin(px * 4.7 - pz * 1.7) + 0.03 * Math.cos(px * 12);
      pos[v * 3] = px; pos[v * 3 + 2] = pz; this.fine[v] = 0.016 * Math.sin(px * 6.1 + pz * 3.3) + 0.013 * Math.sin(px * 3.7 - pz * 7.9) + 0.009 * Math.sin(px * 13 + pz * 11);
      const near = [], r = Math.round(qz / 0.87); for (let k = r - 2; k <= r + 2; k++) for (const i of rows.get(k) ?? []) { const d = (cx[i] - qx) ** 2 + (cz[i] - qz) ** 2; if (d < 5) near.push([d, i]); }
      near.sort((a, b) => a[0] - b[0]); const base = near[0]?.[0] ?? 0; let s1 = 0, s2 = 0;
      for (let k = 0; k < 7; k++) { const [d, i] = near[k] ?? [99, 0]; this.id[v * 7 + k] = i; s1 += this.w1[v * 7 + k] = Math.exp(-(d - base) * 10.5); s2 += this.w2[v * 7 + k] = Math.exp(-d * 3.1); }
      for (let k = 0; k < 7; k++) { this.w1[v * 7 + k] /= s1; this.w2[v * 7 + k] /= s2; }
    }
    const index = new Uint32Array((NX - 1) * (NZ - 1) * 6); let o = 0; for (let z = 0; z < NZ - 1; z++) for (let x = 0; x < NX - 1; x++) { const a = z * NX + x, b = a + NX; index[o++] = a; index[o++] = b; index[o++] = a + 1; index[o++] = a + 1; index[o++] = b; index[o++] = b + 1; }
    g.setIndex(new THREE.BufferAttribute(index, 1)); for (const [k, a, n] of [['position', pos, 3], ['normal', this.nor, 3], ['aux', this.aux, 4], ['glow', this.glow, 3]]) { const at = new THREE.BufferAttribute(a, n); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); }
  }
  /** Other terraces under the same corners: another winter. */
  use(hill) { this.hill = hill; for (let i = 0; i < hill.length; i++) this.level[i] = hill[i].level * STEP; }
  build() {
    const { pos, nor, aux, glow, id, w1, w2, level, dig, shut, warm, lit, fine } = this, count = NX * NZ;
    for (let v = 0, o = 0; v < count; v++, o += 7) {
      let h = 0, hs = 0, P = 0, L = 0, S = 0, wa = 0, r = 0, g = 0, b = 0;
      for (let k = 0; k < 7; k++) { const i = id[o + k], a = w1[o + k], c = w2[o + k]; if (a > 0.0004) { h += a * (level[i] + DEEP * shut[i] - dig[i] * 0.34); if (dig[i] > 0) { P += a * dig[i]; L += a * dig[i] * level[i]; } S += a * shut[i]; } wa += c * warm[i]; hs += c * (level[i] + DEEP * shut[i] - dig[i] * 0.34); r += c * lit[i * 3]; g += c * lit[i * 3 + 1]; b += c * lit[i * 3 + 2]; }
      if (S > 0) h += (hs - h) * S * 0.92;      // deep snow rounds everything off
      if (P > 0.01) { const rim = smooth(0.1, 0.4, P) * (1 - smooth(0.58, 0.9, P)), want = L / P + 0.075; if (want > h) h += (want - h) * rim; }
      pos[v * 3 + 1] = h + fine[v] * (1.1 - S); aux[v * 4] = wa; aux[v * 4 + 1] = S; aux[v * 4 + 2] = P; glow[v * 3] = r; glow[v * 3 + 1] = g; glow[v * 3 + 2] = b;
    }
    const sx = W / (NX - 1), sz = D / (NZ - 1);
    for (let z = 0, v = 0; z < NZ; z++) for (let x = 0; x < NX; x++, v++) { const l = pos[(x ? v - 1 : v) * 3 + 1], r = pos[(x < NX - 1 ? v + 1 : v) * 3 + 1], u = pos[(z ? v - NX : v) * 3 + 1], d = pos[(z < NZ - 1 ? v + NX : v) * 3 + 1], nx = (l - r) / (2 * sx), nz = (u - d) / (2 * sz), q = 1 / Math.hypot(nx, 1, nz); nor[v * 3] = nx * q; nor[v * 3 + 1] = q; nor[v * 3 + 2] = nz * q; }
    for (const k of ['position', 'normal', 'aux', 'glow']) this.geo.attributes[k].needsUpdate = true;
  }
}
