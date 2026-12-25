// A body that runs and jumps on squares, seen from the side. The hard small things are done: a jump pressed a moment
// too early or too late still counts, a short press is a short jump, corners are forgiven, nothing falls through.
// Use it for side views with a floor. Not for swimming, flying or views from above.
//   solid(tx, ty) -> 0 open, 1 solid, 2 a ledge you can jump up through
//   movers: rafts, lifts, doors, falling blocks: [{ x, y, w, h, vx, vy, ledge? }], x y the top left corner, already moved this step.
//   They carry whoever stands on them, push whoever stands in the way, and a jump off one keeps its speed. b.on is its place in the list, or -1.

export const RUN = { speed: 7, go: 60, stop: 70, air: 0.65, jump: 13.5, fall: 38, drop: 20, cut: 0.45, late: 0.1, early: 0.12, nudge: 0.3 };
export const newBody = (x, y, w = 0.8, h = 1.4) => ({ x, y, w, h, vx: 0, vy: 0, ground: false, late: 0, early: 0, wall: 0, rising: false, on: -1 });

/**
 * x, y is the middle of the feet, in squares; y goes down. @returns {{ jumped:boolean, landed:number }} landed is the speed it hit the floor at
 * @param {{ x:number, jump:boolean, held:boolean, down?:boolean }} want
 */
export function moveBody(b, want, solid, dt, n = RUN, movers = []) {
  const ride = b.ground ? movers[b.on] : null; let carry = 0;
  if (ride) { carry = ride.vx ?? 0; b.y = ride.y; }
  const target = want.x * n.speed, rate = (Math.abs(want.x) > 0.05 ? n.go : n.stop) * (b.ground ? 1 : n.air);
  b.vx += Math.max(-rate * dt, Math.min(rate * dt, target - b.vx));
  b.late = b.ground ? n.late : Math.max(0, b.late - dt);
  b.early = want.jump ? n.early : Math.max(0, b.early - dt);
  let jumped = false, landed = 0;
  if (b.early > 0 && b.late > 0 && !want.down) { b.vy = -n.jump + Math.min(0, ride?.vy ?? 0); b.vx += carry; carry = 0; b.late = b.early = 0; b.ground = false; b.rising = true; jumped = true; }
  if (b.rising && !want.held && b.vy < 0) { b.vy *= n.cut; b.rising = false; }
  if (b.vy >= 0) b.rising = false;
  b.vy = Math.min(n.drop, b.vy + n.fall * dt);
  // sideways first, then up and down, in moves shorter than a square
  const parts = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 0.4)), t = dt / parts, wall = b.wall, wasGround = b.ground;
  b.wall = 0; b.ground = false; b.on = -1;
  for (let i = 0; i < parts; i++) {
    const vx = b.vx + carry; b.x += vx * t;
    if (vx) {
      const side = Math.sign(vx), tx = Math.floor(b.x + (side * b.w) / 2);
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
  movers.forEach((m, i) => {
    const l = b.x - b.w / 2, r = b.x + b.w / 2; if (r <= m.x + 1e-6 || l >= m.x + m.w - 1e-6) return;
    const feet = b.y - (b.vy - (m.vy ?? 0)) * dt;             // where the feet were, as seen from the mover
    if (!jumped && b.vy >= (m.vy ?? 0) - 1e-6 && feet <= m.y + 0.05 && b.y >= m.y - (ride === m ? 0.3 : 1e-6) && !(m.ledge && want.down)) { if (!b.ground || m.y < b.y) { landed = wasGround ? 0 : b.vy - (m.vy ?? 0); b.y = m.y; b.vy = 0; b.ground = true; b.on = i; } return; }
    if (m.ledge || b.y <= m.y + 1e-6 || b.y - b.h >= m.y + m.h) return;
    const left = r - m.x, right = m.x + m.w - l, under = m.y + m.h - (b.y - b.h);
    if (under < Math.min(left, right)) { b.y += under; b.vy = Math.max(b.vy, m.vy ?? 0); } else if (left < right) { b.x -= left; b.vx = Math.min(b.vx, m.vx ?? 0); b.wall = 1; } else { b.x += right; b.vx = Math.max(b.vx, m.vx ?? 0); b.wall = -1; }
  });
  void wall;
  return { jumped, landed };
}
