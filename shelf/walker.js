// A body that walks in 3D over a ground height and round solid shapes: upright boxes and posts, and steps it can climb.
// Use it for first and third person on foot. For piles of loose things use Rapier, or piles.js if two dimensions will do. For vehicles use shelf/vehicle.js.
//   ground(x, z) -> height; solids: [{ x, z, r, top? }] posts and [{ x, z, hx, hz, turn?, top?, base? }] boxes, top = how high it reaches
//   A solid that moves gives its speed, { vx, vy, vz }, and one whose top runs, like a belt, gives { belt: { x, z } }: both carry whoever stands on them.

export const WALK = { speed: 4.5, sprint: 1.6, go: 40, stop: 50, air: 0.35, jump: 5.2, fall: 14, step: 0.45, steep: 1.1, r: 0.35, tall: 1.7, late: 0.1, early: 0.12 };
export const newWalker = (x, z, y = 0) => ({ x, y, z, vx: 0, vy: 0, vz: 0, face: 0, ground: true, late: 0, early: 0, on: -1 });

/** `want` is { x, z, jump, sprint } in world directions: turn the stick by the camera first, with byCamera(). */
export function walk(b, want, ground, solids, dt, n = WALK) {
  const len = Math.min(1, Math.hypot(want.x, want.z)), sp = n.speed * (want.sprint ? n.sprint : 1), k = b.ground ? 1 : n.air;
  const rate = (len > 0.05 ? n.go : n.stop) * k * dt, tx = len ? (want.x / Math.hypot(want.x, want.z)) * len * sp : 0, tz = len ? (want.z / Math.hypot(want.x, want.z)) * len * sp : 0;
  const dx = tx - b.vx, dz = tz - b.vz, d = Math.hypot(dx, dz), f = d > rate ? rate / d : 1;
  b.vx += dx * f; b.vz += dz * f;
  if (len > 0.05) b.face = Math.atan2(want.x, -want.z);                // 0 looks along -z and grows to the right, as the camera's yaw does
  b.late = b.ground ? n.late : Math.max(0, b.late - dt); b.early = want.jump ? n.early : Math.max(0, b.early - dt);
  let jumped = false, landed = 0;
  if (b.early > 0 && b.late > 0) { b.vy = n.jump; b.late = b.early = 0; b.ground = false; jumped = true; }
  const ride = b.on >= 0 && (b.ground || jumped) ? solids[b.on] : null;
  if (ride) {
    const cx = (ride.vx ?? 0) + (ride.belt?.x ?? 0), cz = (ride.vz ?? 0) + (ride.belt?.z ?? 0);
    if (jumped) { b.vx += cx; b.vz += cz; b.vy += Math.max(0, ride.vy ?? 0); } else { b.x += cx * dt; b.z += cz * dt; if (ride.top !== undefined && Math.abs(ride.top - b.y) < 1) b.y = ride.top; }
  }
  const parts = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vz) * dt) / (n.r * 0.6))), t = dt / parts;
  for (let i = 0; i < parts; i++) {
    const ox = b.x, oz = b.z;
    b.x += b.vx * t; b.z += b.vz * t;
    const high = (x, z) => ground(x, z) - b.y > n.steep * Math.hypot(x - ox, z - oz) + n.step || (b.ground && slope(ground, ox, oz, x, z) > n.steep);
    if (high(b.x, b.z)) {                                  // too steep to walk up, or a rise that it flew into. In the air it slides along it, as along a wall
      const { x, z } = b, alongX = !b.ground && !high(x, oz), alongZ = !b.ground && !high(ox, z);
      if (!alongX) { b.x = ox; b.vx = 0; } if (alongX || !alongZ) { b.z = oz; b.vz = 0; }
    }
    for (const s of solids) push(b, s, n);
  }
  let floor = ground(b.x, b.z), on = -1;
  solids.forEach((s, i) => { if (s.top !== undefined && over(b, s, n.r * 0.6) && s.top <= b.y + n.step + 1e-6 && s.top >= floor) { floor = s.top; on = i; } });
  if (b.ground && !jumped && b.y - floor <= n.step && b.vy <= 0) { b.y = floor; b.vy = 0; }     // keep the feet on steps and slopes, going down too
  else { b.vy -= n.fall * dt; b.y += b.vy * dt; if (b.y <= floor) { landed = b.ground ? 0 : -b.vy; b.y = floor; b.vy = 0; b.ground = true; } else b.ground = false; }
  b.on = b.ground ? on : -1;
  return { jumped, landed };
}
/** How steep the ground rises that way, here and a little further on: a slope is steep at both, a step only at its edge. */
function slope(ground, ox, oz, x, z) { const d = Math.hypot(x - ox, z - oz); if (d < 1e-6) return 0; const ux = (x - ox) / d, uz = (z - oz) / d, at = (k) => (ground(ox + ux * (k + 0.1), oz + uz * (k + 0.1)) - ground(ox + ux * (k - 0.1), oz + uz * (k - 0.1))) / 0.2; return Math.min(at(0.1), at(0.35)); }
const local = (b, s) => { const a = s.turn ?? 0, c = Math.cos(a), q = Math.sin(a), dx = b.x - s.x, dz = b.z - s.z; return [dx * c - dz * q, dx * q + dz * c, c, q]; };
function over(b, s, r) { if (s.r !== undefined) return Math.hypot(b.x - s.x, b.z - s.z) < s.r + r * 0.5; const [lx, lz] = local(b, s); return Math.abs(lx) < s.hx + r * 0.5 && Math.abs(lz) < s.hz + r * 0.5; }
function push(b, s, n) {
  if (s.top !== undefined && b.y >= s.top - n.step) return;                                 // on it, or about to step up
  if (s.base !== undefined && b.y + n.tall <= s.base) return;                              // under it
  if (s.r !== undefined) { const dx = b.x - s.x, dz = b.z - s.z, d = Math.hypot(dx, dz), gap = s.r + n.r - d; if (gap <= 0) return; const ux = d ? dx / d : 1, uz = d ? dz / d : 0; slide(b, ux, uz, gap); return; }
  const [lx, lz, c, q] = local(b, s), px = Math.max(-s.hx, Math.min(s.hx, lx)), pz = Math.max(-s.hz, Math.min(s.hz, lz));
  let nx = lx - px, nz = lz - pz, d = Math.hypot(nx, nz), gap;
  if (d > 1e-9) { gap = n.r - d; if (gap <= 0) return; nx /= d; nz /= d; } else { const ex = s.hx - Math.abs(lx), ez = s.hz - Math.abs(lz); if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; gap = ex + n.r; } else { nx = 0; nz = Math.sign(lz) || 1; gap = ez + n.r; } }
  slide(b, nx * c + nz * q, -nx * q + nz * c, gap);
}
function slide(b, ux, uz, gap) { b.x += ux * gap; b.z += uz * gap; const into = b.vx * ux + b.vz * uz; if (into < 0) { b.vx -= into * ux; b.vz -= into * uz; } }

/** Turns a stick (x right, y down) into a world direction for a camera looking along `yaw` (0 looks down -z, turning right is plus). */
export function byCamera(stick, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), f = -stick.y; return { x: stick.x * c + f * s, z: stick.x * s - f * c }; }
