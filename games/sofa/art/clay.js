// Making things out of simple solids. Everything opaque is one mesh with one material: colours, shine and pictures ride along
// in the corners of the mesh, so that a town of a hundred things is a few hundred draws and not thousands.

/** One big picture that every label, sign and dial is painted into. */
export class Atlas {
  constructor(doc, size = 2048) {
    this.size = size; this.canvas = doc.createElement('canvas'); this.canvas.width = this.canvas.height = size; this.c = this.canvas.getContext('2d');
    this.c.fillStyle = '#fff'; this.c.fillRect(0, 0, size, size); this.x = 0; this.y = 12; this.rows = []; this.kept = new Map(); this.white = [4 / size, 1 - 4 / size, 0, 0];
  }
  /** A picture w by h px, painted once by draw(c, w, h). @returns [u, v, width, height] */
  get(key, w, h, draw) {
    let r = this.kept.get(key); if (r) return r;
    if (h > 1000) { const { c } = this, x = this.size - w - 2; c.save(); c.translate(x, 2); draw(c, w, h); c.restore(); r = [x / this.size, 1 - (2 + h) / this.size, w / this.size, h / this.size]; this.kept.set(key, r); return r; }   // the dressmaker's tape has a strip of its own
    let row = this.rows.filter((o) => o.h >= h + 4 && o.x + w + 4 <= this.size - 80).sort((p, q) => p.h - q.h)[0]; if (!row || row.h > (h + 4) * 1.5) { const fresh = { x: 0, y: this.y, h: h + 4 }; if (this.y + h + 4 <= this.size) { this.y += h + 4; this.rows.push(fresh); row = fresh; } else if (!row) throw new Error(`The picture sheet is full at ${key}`); }
    this.x = row.x; const top = row.y; row.x += w + 4;
    const { c } = this; c.save(); c.translate(this.x + 2, top + 2); c.beginPath(); c.rect(-2, -2, w + 4, h + 4); c.clip(); draw(c, w, h); c.restore();
    r = [(this.x + 2.5) / this.size, 1 - (top + 1.5 + h) / this.size, (w - 1) / this.size, (h - 1) / this.size];
    this.kept.set(key, r); this.dirty = true; return r;
  }
}

export const clayFor = (THREE, atlas) => {
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), col = new THREE.Color();
  class Clay {
    constructor() { this.parts = []; this.panes = []; this.step = null; this.T = THREE; }
    add(geo, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, pic = null, rough = 0.8, metal = 0, glow = 0, only = null } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      P.set(...at); E.set(...rot); Q.setFromEuler(E); typeof scale === 'number' ? S.set(scale, scale, scale) : S.set(...scale); g.applyMatrix4(M.compose(P, Q, S));
      const n = g.attributes.position.count, c = new Float32Array(n * 3), s = new Float32Array(n * 3), uv = g.attributes.uv?.array ?? new Float32Array(n * 2), out = new Float32Array(n * 2), W = atlas.white; col.set(color);
      for (let i = 0; i < n; i++) {
        const on = pic && (!only || only[i]);
        if (on) { c.set([1, 1, 1], i * 3); out[i * 2] = pic[0] + uv[i * 2] * pic[2]; out[i * 2 + 1] = pic[1] + uv[i * 2 + 1] * pic[3]; } else { c.set([col.r, col.g, col.b], i * 3); out[i * 2] = W[0]; out[i * 2 + 1] = W[1]; }
        s.set([rough, metal, glow], i * 3);
      }
      this.parts.push({ p: g.attributes.position.array, n: g.attributes.normal.array, c, s, uv: out }); return this;
    }
    /** A block with soft edges. pic goes on its front, top on its top. */
    box(w, h, d, color, o = {}) {
      const r = Math.min(o.r ?? 0.12, w / 2.01, h / 2.01, d / 2.01), half = [w / 2, h / 2, d / 2], pos = [], nor = [], uv = [], front = [], tops = [];
      for (let axis = 0; axis < 3; axis++) for (const sign of [1, -1]) {
        const u = (axis + 1) % 3, v = (axis + 2) % 3, tu = [-half[u], -half[u] + r, half[u] - r, half[u]], tv = [-half[v], -half[v] + r, half[v] - r, half[v]];
        const at = (i, j) => { const p = [0, 0, 0]; p[axis] = half[axis] * sign; p[u] = tu[i]; p[v] = tv[j]; const k = p.map((x, a) => Math.max(-half[a] + r, Math.min(half[a] - r, x))), q = p.map((x, a) => x - k[a]), l = Math.hypot(...q) || 1; return [k.map((x, a) => x + (q[a] / l) * r), q.map((x) => x / l), axis === 1 ? [p[0] / w + 0.5, 0.5 - p[2] / d] : [p[0] / w + 0.5, p[1] / h + 0.5]]; };
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
          const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), e = at(i, j + 1);
          for (const k of sign > 0 ? [a, b, c, a, c, e] : [a, c, b, a, e, c]) { pos.push(...k[0]); nor.push(...k[1]); uv.push(...k[2]); front.push(axis === 2 && sign > 0); tops.push(axis === 1 && sign > 0); }
        }
      }
      const make = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); return g; };
      return this.add(make(), color, { ...o, only: o.top ? tops : front, pic: o.pic ?? o.top ?? null });
    }
    cyl(a, b, h, color, o = {}) { return this.add(new THREE.CylinderGeometry(a, b, h, o.seg ?? 20, 1, !!o.open), color, o); }
    /** A coin or a dial seen from the front, with a picture on its face. */
    disc(r, d, color, o = {}) { this.add(new THREE.CylinderGeometry(r, r, d, o.seg ?? 28), color, { ...o, pic: null, rot: [Math.PI / 2, 0, 0] }); if (o.pic) this.add(new THREE.CircleGeometry(r * (o.face ?? 0.92), 28), '#fff', { ...o, at: [o.at[0], o.at[1], o.at[2] + d / 2 + 0.02] }); return this; }
    ball(r, color, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 18, Math.round((o.seg ?? 18) * 0.7)), color, o); }
    lathe(pts, color, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), o.seg ?? 28), color, o); }
    tube(pts, r, color, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed), o.steps ?? pts.length * 6, r, o.seg ?? 8, !!o.closed), color, o); }
    ring(r, t, color, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.seg ?? 8, o.steps ?? 28, o.arc ?? Math.PI * 2), color, o); }
    /** A flat shape with a thickness, cut out along a line of points: [[x, y], ...], or a function that draws the line. */
    slab(line, d, color, o = {}) {
      const s = new THREE.Shape(); if (typeof line === 'function') line(s); else line.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
      const b = o.bevel ?? 0.12, g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: o.curve ?? 10 });
      g.translate(0, 0, b - d / 2); return this.add(g, color, o);
    }
    plane(w, h, pic, o = {}) { return this.add(new THREE.PlaneGeometry(w, h), o.color ?? '#fff', { ...o, pic }); }
    pane(x, y, w, h, look = 'win', z = 3.12) { this.panes.push({ x, y, w, h, look, z }); return this; }
    done() {
      const n = this.parts.reduce((s, p) => s + p.p.length / 3, 0), a = { position: 3, normal: 3, color: 3, surf: 3, uv: 2 }, keys = { position: 'p', normal: 'n', color: 'c', surf: 's', uv: 'uv' }, g = new THREE.BufferGeometry();
      for (const [name, size] of Object.entries(a)) { const all = new Float32Array(n * size); let i = 0; for (const p of this.parts) { all.set(p[keys[name]], i); i += p[keys[name]].length; } g.setAttribute(name, new THREE.BufferAttribute(all, size)); }
      g.computeBoundingSphere(); return g;
    }
  }
  return Clay;
};
