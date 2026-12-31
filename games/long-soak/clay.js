// Shapes made by hand out of balls, sticks and boxes, pressed together into one: every corner has a colour, how much it glows and how much snow stays on it.
export function clay(THREE) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Matrix3(), C = new THREE.Color();
  /** One lump: a geometry, its colour, where it is, how it is turned and stretched. glow and snow from 0 to 1. */
  const lump = (g, color, [x, y, z] = [0, 0, 0], { turn = [0, 0, 0], size = 1, glow = 0, snow = 0, shade = 0, wob = 0 } = {}) => ({ g, color, x, y, z, turn, size: Array.isArray(size) ? size : [size, size, size], glow, snow, shade, wob });
  function press(lumps) {
    const P = [], NN = [], K = [], F = [];
    for (const l of lumps) {
      const g = l.g.index ? l.g.toNonIndexed() : l.g, p = g.attributes.position, n = g.attributes.normal; M.compose(V.set(l.x, l.y, l.z), Q.setFromEuler(E.set(...l.turn)), S.set(...l.size)); N.getNormalMatrix(M); C.set(l.color);
      let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(M); lo = Math.min(lo, V.y); hi = Math.max(hi, V.y); }
      for (let i = 0; i < p.count; i++) {
        V.fromBufferAttribute(p, i); if (l.wob) { const w = 1 + l.wob * (Math.sin(V.x * 9 + l.x * 7) + Math.sin(V.y * 8 + 1 + l.z * 5) + Math.sin(V.z * 9.5 + 2)) / 3; V.multiplyScalar(w); } V.applyMatrix4(M); P.push(V.x, V.y, V.z); const dark = 1 - l.shade * (1 - (V.y - lo) / Math.max(1e-6, hi - lo));
        V.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); NN.push(V.x, V.y, V.z); K.push(C.r * dark, C.g * dark, C.b * dark); F.push(l.glow, l.snow);
      }
    }
    const out = new THREE.BufferGeometry(), put = (name, a, n) => out.setAttribute(name, new THREE.Float32BufferAttribute(a, n)); put('position', P, 3); put('normal', NN, 3); put('color', K, 3); put('fx', F, 2); return out;
  }
  const kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
  const ball = (fine = 2) => once(`b${fine}`, () => { const g = new THREE.SphereGeometry(1, [8, 12, 18, 40][fine], [6, 9, 13, 28][fine]); return g; }), rock = () => once('r', () => new THREE.DodecahedronGeometry(1, 0));
  const stick = (a = 1, b = 1, n = 9) => once(`s${a},${b},${n}`, () => new THREE.CylinderGeometry(a, b, 1, n)), box = () => once('x', () => new THREE.BoxGeometry(1, 1, 1)), cone = (n = 9) => once(`c${n}`, () => new THREE.ConeGeometry(1, 1, n)), ring = (r = 0.3, arc = Math.PI * 2) => once(`t${r},${arc}`, () => new THREE.TorusGeometry(1, r, 7, 16, arc));
  const pill = (r = 1, h = 1) => once(`p${r},${h}`, () => new THREE.CapsuleGeometry(r, h, 5, 12));
  return { lump, press, ball, rock, stick, box, cone, ring, pill };
}
