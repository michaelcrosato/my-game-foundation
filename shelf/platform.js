// A body that runs and jumps on squares, seen from the side. The hard small things are done: a jump pressed a moment
// too early or too late still counts, a short press is a short jump, corners are forgiven, nothing falls through.
// Use it for side views with a floor. Not for swimming, flying or views from above.
//   solid(tx, ty) -> 0 open, 1 solid, 2 a ledge you can jump up through

export const RUN = { speed: 7, go: 60, stop: 70, air: 0.65, jump: 13.5, fall: 38, drop: 20, cut: 0.45, late: 0.1, early: 0.12, nudge: 0.3 };
export const newBody = (x, y, w = 0.8, h = 1.4) => ({ x, y, w, h, vx: 0, vy: 0, ground: false, late: 0, early: 0, wall: 0, rising: false });

/**
 * x, y is the middle of the feet, in squares; y goes down. @returns {{ jumped:boolean, landed:number }} landed is the speed it hit the floor at
 * @param {{ x:number, jump:boolean, held:boolean, down?:boolean }} want
 */
export function moveBody(b, want, solid, dt, n = RUN) {
  const target = want.x * n.speed, rate = (Math.abs(want.x) > 0.05 ? n.go : n.stop) * (b.ground ? 1 : n.air);
  b.vx += Math.max(-rate * dt, Math.min(rate * dt, target - b.vx));
  b.late = b.ground ? n.late : Math.max(0, b.late - dt);
  b.early = want.jump ? n.early : Math.max(0, b.early - dt);
  let jumped = false, landed = 0;
  if (b.early > 0 && b.late > 0 && !want.down) { b.vy = -n.jump; b.late = b.early = 0; b.ground = false; b.rising = true; jumped = true; }
  if (b.rising && !want.held && b.vy < 0) { b.vy *= n.cut; b.rising = false; }
  if (b.vy >= 0) b.rising = false;
  b.vy = Math.min(n.drop, b.vy + n.fall * dt);
  // sideways first, then up and down, in moves shorter than a square
  const parts = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 0.4)), t = dt / parts, wall = b.wall, wasGround = b.ground;
  b.wall = 0; b.ground = false;
  for (let i = 0; i < parts; i++) {
    b.x += b.vx * t;
    if (b.vx) {
      const side = Math.sign(b.vx), tx = Math.floor(b.x + (side * b.w) / 2);
      for (let ty = Math.floor(b.y - b.h + 1e-6); ty <= Math.floor(b.y - 1e-6); ty++) if (solid(tx, ty) === 1) { b.x = side > 0 ? tx - b.w / 2 - 1e-6 : tx + 1 + b.w / 2 + 1e-6; b.vx = 0; b.wall = side; break; }
    }
    const before = b.y; b.y += b.vy * t;
    const l = Math.floor(b.x - b.w / 2 + 1e-6), r = Math.floor(b.x + b.w / 2 - 1e-6);
    if (b.vy >= 0) {
      const ty = Math.floor(b.y);
      for (let tx = l; tx <= r; tx++) { const s = solid(tx, ty); if (s === 1 || (s === 2 && before <= ty + 1e-6 && !want.down)) { landed = wasGround ? 0 : b.vy; b.y = ty; b.vy = 0; b.ground = true; break; } }
    } else {
      const ty = Math.floor(b.y - b.h), hit = []; for (let tx = l; tx <= r; tx++) if (solid(tx, ty) === 1) hit.push(tx);
      if (hit.length) {                                    // a head that only just clips a corner slides round it
        const right = hit.includes(r) && !hit.includes(l) ? r - (b.x + b.w / 2) : null, left = hit.includes(l) && !hit.includes(r) ? l + 1 - (b.x - b.w / 2) : null, by = right ?? left;
        if (by !== null && Math.abs(by) < n.nudge) b.x += by + Math.sign(by) * 1e-6; else { b.y = ty + 1 + b.h; b.vy = 0; }
      }
    }
  }
  void wall;
  return { jumped, landed };
}
