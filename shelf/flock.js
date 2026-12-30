// Many of one shape in one drawing, each with a place, a turn, a size and a tint of its own. Four games had written this by hand.
// You bring the shape and the material, and with them the look; this fills in the numbers, without making anything new in a frame.
//   const birds = new Flock(THREE, shape, material, 300); scene.add(birds.mesh);
//   birds.begin(); for (const b of world.birds) birds.put(b.x, b.y, b.z, -b.face, 1, 1, 1, b.dive, b.bank, 1, 0.8, 0.8); birds.end();     // each frame
// Things that stand still are put once, and only those that change are moved: move(i, ...), then end().
// Leave it for a dozen things or fewer, where a mesh each is simpler; for what bends in a way of its own (body.js); and for thousands that the
// graphics card could move by itself. It draws all of them wherever the camera looks, since most are in sight or cheap.

const { sin, cos } = Math;

export class Flock {
  /**
   * @param {number} most how many there can be. The rest isn't drawn
   * @param {{ tint?:0|3|4, front?:'z'|'x', shadow?:boolean, catches?:boolean }} o
   *   tint: 3 numbers colour each one, times the material's own colour. 4 are for a material of yours to read: attribute('tint', 'vec4'). 0 for none.
   *   front: which way the shape looks in its own file, along -z as everything on this shelf, or along x. Pitch and roll go by it.
   */
  constructor(THREE, shape, material, most, { tint = 3, front = 'z', shadow = true, catches = false } = {}) {
    if (tint === 4) { const own = new THREE.BufferGeometry(); Object.assign(own, { index: shape.index, groups: shape.groups }); for (const k in shape.attributes) own.setAttribute(k, shape.attributes[k]); shape = own; }        // two flocks of one shape have a tint each, and share the rest
    const m = (this.mesh = new THREE.InstancedMesh(shape, material, most)), numbers = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * n).fill(1), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = catches; m.count = 0; m.visible = false;
    this.tint = tint ? numbers(tint) : null; if (tint === 3) m.instanceColor = this.tint; else if (tint) shape.setAttribute('tint', this.tint);
    this.at = m.instanceMatrix; this.most = most; this.n = 0; this.wide = tint; this.sideways = front === 'x'; this.dyed = false;
  }
  begin() { this.n = 0; }
  /**
   * One more: its place, which way it is turned about y, how large, nose up, over to the side, and its tint. Answers its number, or -1 when there is no room.
   * Facing 0 on this shelf looks along -z and grows to the right: yaw is -face. Nose up is pitch above 0.
   */
  put(x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx, pitch = 0, roll = 0, r = 1, g = 1, b = 1, a = 0) {
    if (this.n >= this.most) return -1; const i = this.n++; this.move(i, x, y, z, yaw, sx, sy, sz, pitch, roll);
    if (this.wide) { const t = this.tint.array, o = i * this.wide; t[o] = r; t[o + 1] = g; t[o + 2] = b; if (this.wide > 3) t[o + 3] = a; this.dyed = true; } return i;
  }
  /** Puts number i somewhere else, and leaves its tint. */
  move(i, x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx, pitch = 0, roll = 0) {
    const M = this.at.array, o = i * 16, cy = cos(yaw), sn = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
    if (this.sideways) {                                     // yaw about y, then pitch about z, then roll about x
      M[o] = cy * cp * sx; M[o + 1] = sp * sx; M[o + 2] = -sn * cp * sx; M[o + 4] = (sn * sr - cy * sp * cr) * sy; M[o + 5] = cp * cr * sy; M[o + 6] = (sn * sp * cr + cy * sr) * sy; M[o + 8] = (cy * sp * sr + sn * cr) * sz; M[o + 9] = -cp * sr * sz; M[o + 10] = (cy * cr - sn * sp * sr) * sz;
    } else {                                               // yaw about y, then pitch about x, then roll about z
      M[o] = (cy * cr + sn * sp * sr) * sx; M[o + 1] = cp * sr * sx; M[o + 2] = (cy * sp * sr - sn * cr) * sx; M[o + 4] = (sn * sp * cr - cy * sr) * sy; M[o + 5] = cp * cr * sy; M[o + 6] = (sn * sr + cy * sp * cr) * sy; M[o + 8] = sn * cp * sz; M[o + 9] = -sp * sz; M[o + 10] = cy * cp * sz;
    }
    M[o + 3] = M[o + 7] = M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
  }
  /** Hands over what is there, and no more than that. A flock of none isn't drawn. */
  end() {
    const m = this.mesh, send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * n); a.needsUpdate = true; }; m.count = this.n; m.visible = this.n > 0; if (!this.n) return;
    send(this.at, 16); if (this.dyed) send(this.tint, this.wide); this.dyed = false;
  }
}

/**
 * A wave for the shader in which each one keeps its own time, or a hundred wings beat as one: -1 to 1. Flapping is
 *   material.positionNode = positionLocal.add(vec3(0, beat(TSL, time, 9).mul(attribute('wing', 'float')), 0));      swaying the same with positionLocal.y
 * They are told apart by their number in the flock. When one leaves, those after it move up and would skip a beat; for things that come and go
 * give each a number that stays: `own`, say the fourth of the tint, attribute('tint', 'vec4').w.
 */
export const beat = (TSL, time, speed = 1, own = TSL.instanceIndex.toFloat()) => TSL.sin(time.mul(speed).add(own.mul(1.7)));
