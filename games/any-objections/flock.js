// Many of one shape in one drawing, each with its own place, turn, size and tint.
export class Flock {
  constructor(THREE, scene, geo, mat, most, { shadow = true, get = false } = {}) {
    const m = (this.mesh = new THREE.InstancedMesh(geo, mat, most)); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = get; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); this.most = most; this.n = 0; m.count = 1; scene.add(m);
    this.M = m.instanceMatrix.array; this.C = m.instanceColor.array; this.put(0, -900, 0);
  }
  begin() { this.n = 0; }
  /** yaw turns it on the ground (0 looks along +x), then lean tips it forward and roll to the side. */
  put(x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx, lean = 0, roll = 0, r = 1, g = 1, b = 1) {
    if (this.n >= this.most) return; const i = this.n++ * 16, M = this.M, cy = Math.cos(yaw), sn = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean), cr = Math.cos(roll), sr = Math.sin(roll);
    // yaw (about y) * lean (about z) * roll (about x)
    M[i] = cy * cl * sx; M[i + 1] = sl * sx; M[i + 2] = -sn * cl * sx; M[i + 3] = 0;
    M[i + 4] = (-cy * sl * cr + sn * sr) * sy; M[i + 5] = cl * cr * sy; M[i + 6] = (sn * sl * cr + cy * sr) * sy; M[i + 7] = 0;
    M[i + 8] = (cy * sl * sr + sn * cr) * sz; M[i + 9] = -cl * sr * sz; M[i + 10] = (-sn * sl * sr + cy * cr) * sz; M[i + 11] = 0;
    M[i + 12] = x; M[i + 13] = y; M[i + 14] = z; M[i + 15] = 1; const c = (this.n - 1) * 3; this.C[c] = r; this.C[c + 1] = g; this.C[c + 2] = b;
  }
  end() { const m = this.mesh; m.visible = this.n > 0; if (!this.n) return; m.count = this.n; for (const [a, k] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); } m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}
