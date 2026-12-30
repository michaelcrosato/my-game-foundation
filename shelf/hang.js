// Hanging shapes on a body from shelf/body.js: the plumbing between joints and pictures, on a flat canvas or in three.js. It draws nothing
// by itself and picks no colour: it says where a limb's outline runs, or puts your own mesh between two joints.
//   const L = limbs(b), look = view({ yaw: Math.PI / 2, scale: 80, x: 200, y: 300 });                      // once
//   for (const l of L.sort((p, q) => look.deep(p) - look.deep(q))) { c.beginPath(); taper(c, l, look); c.fill(); }     // each frame, far ones first
// Leave it when you hang your own meshes one by one: mesh.position.copy(part) and mesh.quaternion.copy(part.q) is all there is to it.

const { sin, cos, sqrt, atan2, acos, PI } = Math;

/** The bones of a body, as live pairs of joints with a thickness at each end, in metres. `fat` makes all of them thicker. Change any `ra` and `rb` as you like. */
export function limbs(b, fat = 1) {
  const s = b.size, L = [], leg = s.bug ? s.T * 0.09 : s.four ? s.l * 0.085 : s.wing ? s.l * 0.1 : s.l * 0.082, add = (name, side, a, b2, ra, rb) => L.push({ name, side, a, b: b2, ra: ra * fat, rb: rb * fat });
  if (s.four || s.rise < 1) add('trunk', 0, b.hips, b.chest, s.girth, s.girth); else { add('hips', 0, b.hips, b.belly, s.girth * 1.05, s.girth * 0.92); add('seat', 0, b.legs[0].hip, b.legs[1].hip, s.girth * 0.75, s.girth * 0.75); add('chest', 0, b.belly, b.chest, s.girth * 0.92, s.girth); if (b.arms.length) add('shoulders', 0, b.arms[0].shoulder, b.arms[1].shoulder, s.arm * 0.105, s.arm * 0.105); }
  add('neck', 0, b.neck, b.head, s.four ? s.girth * 0.55 : s.head * 0.2, s.head * 0.2); add('head', 0, b.head, b.head, s.head * 0.5, s.head * 0.5);
  for (const q of b.legs) { const k = s.four && !q.row ? 1.35 : 1; add('thigh', q.side, q.hip, q.knee, leg * 1.25 * k, leg * 0.85); add('shin', q.side, q.knee, q.ankle, leg * 0.85, leg * 0.6); add('foot', q.side, q.ankle, q.toe, leg * 0.62, leg * 0.55); }
  for (const a of b.arms) { const r = s.arm * 0.085; add('upper', a.side, a.shoulder, a.elbow, r * 1.15, r * 0.9); add('fore', a.side, a.elbow, a.hand, r * 0.88, r * 0.7); add('hand', a.side, a.hand, a.hand, r * 1.15, r * 1.15); }
  for (const w of b.wings) { add('wing', w.side, w.root, w.wrist, s.girth * 0.35, s.girth * 0.25); add('wingtip', w.side, w.wrist, w.tip, s.girth * 0.25, s.girth * 0.08); }
  b.tail.forEach((t, i) => add('tail', 0, i ? b.tail[i - 1] : b.hips, t, s.girth * 0.3 * (1 - i / 7), s.girth * 0.3 * (1 - (i + 1) / 7))); return L;
}

/** Looks at the world from one side, without perspective: view({ yaw, scale, x, y, down }). yaw 0 looks along -z, from behind somebody who faces 0; PI / 2 along +x, down tilts it. x, y is where (at.x, at.y, at.z) lands. */
export function view({ yaw = 0, down = 0, scale = 100, x = 0, y = 0, at = { x: 0, y: 0, z: 0 } } = {}) {
  const c = cos(yaw), s = sin(yaw), cd = cos(down), sd = sin(down), v = { yaw, scale, x, y, at };
  v.px = (p) => v.x + ((p.x - v.at.x) * c + (p.z - v.at.z) * s) * v.scale;
  v.py = (p) => v.y - ((p.y - v.at.y) * cd + ((p.x - v.at.x) * s - (p.z - v.at.z) * c) * sd) * v.scale;
  /** How near it is: larger is nearer. For sorting; takes a joint, or a limb. */
  v.deep = (p) => (p.a ? (v.deep(p.a) + v.deep(p.b)) / 2 : -((p.x - v.at.x) * s - (p.z - v.at.z) * c) * cd + (p.y - v.at.y) * sd);
  return v;
}

/** Adds a limb's outline to a canvas path: round at both ends, straight between, thicker at one end if you like. */
export function taper(c, limb, look) { return outline(c, look.px(limb.a), look.py(limb.a), limb.ra * look.scale, look.px(limb.b), look.py(limb.b), limb.rb * look.scale); }
/** The same between two points on the canvas. */
export function outline(c, ax, ay, ra, bx, by, rb) {
  const d = sqrt((bx - ax) ** 2 + (by - ay) ** 2); if (d <= Math.abs(ra - rb) + 1e-3) { const big = ra > rb; c.moveTo((big ? ax : bx) + Math.max(ra, rb), big ? ay : by); c.arc(big ? ax : bx, big ? ay : by, Math.max(ra, rb), 0, PI * 2); return; }
  const t = atan2(by - ay, bx - ax), k = acos((ra - rb) / d); c.moveTo(ax + cos(t + k) * ra, ay + sin(t + k) * ra); c.arc(ax, ay, ra, t + k, t - k + PI * 2); c.arc(bx, by, rb, t - k, t + k); c.closePath();
}

/** Puts an object between two joints. Its shape should run along +y from 0 to 1; with `keep` it isn't stretched. part is a thigh, a shin, an upper arm: a place and a turn, and `long` their distance. */
export function span(object, part, a, b, keep = false) { object.position.set(part.x, part.y, part.z); object.quaternion.copy(part.q); if (!keep) object.scale.y = sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2 + (b.z - a.z) ** 2); return object; }

/** Many limbs in one draw call, for crowds: an InstancedMesh of one capsule, laid from joint to joint. You bring the material. */
export class Pegs {
  constructor(THREE, material, most, { sides = 8, geometry = null } = {}) { this.mesh = new THREE.InstancedMesh(geometry ?? new THREE.CapsuleGeometry(1, 1, 4, sides), material, most); this.mesh.frustumCulled = false; this.most = most; this.n = 0; this.m = this.mesh.instanceMatrix.array; this.mesh.count = 0; }
  begin() { this.n = 0; }
  /** From joint a to joint b, this thick. Returns its number, for a colour of its own. */
  put(a, b, r) {
    if (this.n >= this.most) return -1; const m = this.m, o = this.n * 16; let x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; const d = sqrt(x * x + y * y + z * z); if (d > 1e-6) { x /= d; y /= d; z /= d; } else { x = 0; y = 1; z = 0; }
    const u = Math.abs(y) < 0.99 ? [z, 0, -x] : [0, -z, y], n = 1 / (sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]) || 1), ux = u[0] * n, uy = u[1] * n, uz = u[2] * n, vx = y * uz - z * uy, vy = z * ux - x * uz, vz = x * uy - y * ux, h = (d + 2 * r) / 3;
    m[o] = vx * r; m[o + 1] = vy * r; m[o + 2] = vz * r; m[o + 3] = 0; m[o + 4] = x * h; m[o + 5] = y * h; m[o + 6] = z * h; m[o + 7] = 0; m[o + 8] = ux * r; m[o + 9] = uy * r; m[o + 10] = uz * r; m[o + 11] = 0; m[o + 12] = (a.x + b.x) / 2; m[o + 13] = (a.y + b.y) / 2; m[o + 14] = (a.z + b.z) / 2; m[o + 15] = 1; return this.n++;
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; }
}
