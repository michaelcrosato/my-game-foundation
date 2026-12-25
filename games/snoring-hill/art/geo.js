// A small kit for one-piece meshes: shapes are added with a place, a colour and how much they glow, and come out as one geometry.
export function kit(THREE) {
  const M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), C = new THREE.Color(), cache = new Map();
  const shape = (key, make) => { let g = cache.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); } return g; };
  const prism = () => { const g = new THREE.BufferGeometry(), a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0.5, 0, -0.5], d = [-0.5, 0, -0.5], t = [-0.5, 1, 0], u = [0.5, 1, 0]; g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, u, a, u, t, c, d, t, c, t, u, d, a, t, b, c, u, a, d, c, a, c, b].flat(), 3)); g.computeVertexNormals(); return g; };
  const shapes = {
    box: () => shape('box', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), prism: () => shape('prism', prism),
    ball: () => shape('ball', () => new THREE.SphereGeometry(1, 14, 10)), bead: () => shape('bead', () => new THREE.SphereGeometry(1, 8, 6)), dome: () => shape('dome', () => new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
    pole: () => shape('pole', () => new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0)), cone: () => shape('cone', () => new THREE.ConeGeometry(1, 1, 12).translate(0, 0.5, 0)), spire: () => shape('spire', () => new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).toNonIndexed().translate(0, 0.5, 0)),
    ring: () => shape('ring', () => new THREE.TorusGeometry(1, 0.16, 7, 18).rotateX(Math.PI / 2)), disc: () => shape('disc', () => new THREE.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0)), tub: () => shape('tub', () => new THREE.CylinderGeometry(1, 0.86, 1, 14).translate(0, 0.5, 0)),
    skirt: () => shape('skirt', () => { const g = new THREE.ConeGeometry(1, 1, 18, 2).translate(0, 0.5, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), r = Math.hypot(a.getX(i), a.getZ(i)); if (y < 0.02 && r > 0.5) { const w = Math.round(Math.atan2(a.getZ(i), a.getX(i)) / (Math.PI / 9)), k = w % 2 ? 0.78 : 1.05; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); a.setY(i, w % 2 ? 0.1 : -0.05); } else if (y > 0.3 && y < 0.7) { a.setX(i, a.getX(i) * 0.86); a.setZ(i, a.getZ(i) * 0.86); } } g.computeVertexNormals(); return g; }),
  };
  class Piece {
    constructor() { this.pos = []; this.nor = []; this.col = []; this.glow = []; this.cap = []; this.base = new THREE.Matrix4(); }
    /** at: x, y, z, then size x, y, z, then turns x, y, z. o: glow 0..1, dark: how much darker at its foot */
    add(kind, color, [x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0], { glow = 0, dark = 0, cap = 0.5 } = {}) {
      const g = shapes[kind](), a = g.attributes.position, n = g.attributes.normal;
      M.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz)).premultiply(this.base); N.getNormalMatrix(M); C.set(color);
      for (let i = 0; i < a.count; i++) { const ly = a.getY(i); v.fromBufferAttribute(a, i).applyMatrix4(M); this.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(v.x, v.y, v.z); const k = 1 - dark * Math.max(0, 1 - ly * 1.6); this.col.push(C.r * k, C.g * k, C.b * k); this.glow.push(glow); this.cap.push(cap); }
      return this;
    }
    /** Bends every corner a little: f(v) moves a Vector3. */
    bend(f) { for (let i = 0; i < this.pos.length; i += 3) { v.set(this.pos[i], this.pos[i + 1], this.pos[i + 2]); f(v); this.pos[i] = v.x; this.pos[i + 1] = v.y; this.pos[i + 2] = v.z; } return this; }
    done() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['glow', this.glow, 1], ['cap', this.cap, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return g; }
  }
  return { Piece, piece: () => new Piece(), shapes };
}
/** A smooth skin round a shape given as a distance: naive surface nets. f(x, y, z) < 0 is inside. */
export function skinOf(THREE, f, [x0, y0, z0], [x1, y1, z1], c) {
  const nx = Math.ceil((x1 - x0) / c) + 1, ny = Math.ceil((y1 - y0) / c) + 1, nz = Math.ceil((z1 - z0) / c) + 1, d = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[at(i, j, k)] = f(x0 + i * c, y0 + j * c, z0 + k * c);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let b = 0; b < 8; b++) { v[b] = d[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]; if (v[b] < 0) m |= 1 << b; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of E) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); sz += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(x0 + (i + sx / n) * c, y0 + (j + sy / n) * c, z0 + (k + sz / n) * c);
  }
  const quad = (a, b, e, g, flip) => { if (a < 0 || b < 0 || e < 0 || g < 0) return; if (flip) idx.push(a, e, b, a, g, e); else idx.push(a, b, e, a, e, g); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = d[at(i, j, k)] < 0;
    if (o !== d[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
    if (o !== d[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
    if (o !== d[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const nor = new Float32Array(pos.length), h = 0.06; for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), e = f(x, y, z + h) - f(x, y, z - h), l = Math.hypot(a, b, e) || 1; nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = e / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
