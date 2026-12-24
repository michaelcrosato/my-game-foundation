// A thing with wheels, a hull or runners, on flat or rolling ground: it goes where its nose points, and slides when it
// can't hold on. One set of numbers makes a kart, a truck, a boat or a sled. It is a feel, not a simulation: for
// suspension and rolling over use Rapier.
//   drive(car, { gas, brake, steer, hold, push }, dt, numbers, grip)   grip: 1 dry, 0.3 ice; hold: the handbrake
// Directions, the same all over the shelf: x right, z toward you, and face or yaw 0 looks along -z and grows to the right.

export const CAR = { power: 14, top: 30, back: 8, brake: 32, roll: 1.2, air: 0.002, turn: 2.6, sure: 9, grip: 22, slide: 9, settle: 5 };
export const newCar = (x, z, face = 0) => ({ x, z, face, vx: 0, vz: 0, spin: 0, steer: 0, slide: 0, speed: 0 });
/** `want.push` is anything else that pulls at it, in metres a second a second: { x, z }. A slope, wind, a swinging load. */
export function drive(c, want, dt, n = CAR, grip = 1) {
  const s = Math.sin(c.face), k = Math.cos(c.face);           // the nose points along (s, -k), its right side along (k, s)
  if (want.push) { c.vx += want.push.x * dt; c.vz += want.push.z * dt; }
  let ahead = c.vx * s - c.vz * k, side = c.vx * k + c.vz * s;
  const gas = Math.max(0, Math.min(1, want.gas ?? 0)), brake = Math.max(0, Math.min(1, want.brake ?? 0));
  if (gas) ahead += n.power * gas * Math.max(0, 1 - Math.max(0, ahead) / n.top) * Math.min(1, grip * 1.5) * dt;
  if (brake) { if (ahead > 0.4) ahead = Math.max(0, ahead - n.brake * brake * grip * dt); else ahead = Math.max(-n.back, ahead - n.power * 0.6 * brake * dt); }
  ahead -= Math.sign(ahead) * Math.min(Math.abs(ahead), (n.roll + n.air * ahead * ahead) * dt);
  c.steer += (Math.max(-1, Math.min(1, want.steer ?? 0)) - c.steer) * Math.min(1, n.sure * dt);
  const bite = Math.min(1, Math.abs(ahead) / 6) / (1 + Math.max(0, Math.abs(ahead) - 8) * 0.035);
  const turn = c.steer * n.turn * bite * Math.sign(ahead || 1) * (want.hold ? 1.35 : 1);
  c.spin += (turn - c.spin) * Math.min(1, n.settle * (0.4 + 0.6 * grip) * dt);
  c.face += c.spin * dt;
  const hold = (want.hold ? n.slide : n.grip) * grip * dt;    // tyres can only undo so much sideways speed a second
  c.slide = Math.max(0, Math.abs(side) - hold);
  side -= Math.sign(side) * Math.min(Math.abs(side), hold);
  c.vx = ahead * s + side * k; c.vz = side * s - ahead * k;    // speed keeps its way while the nose turns: that is the slide
  const s2 = Math.sin(c.face), k2 = Math.cos(c.face), f = c.vx * s2 - c.vz * k2, d = c.vx * k2 + c.vz * s2, turnIn = Math.min(1, 6 * grip * (want.hold ? 0.25 : 1) * dt);
  const f2 = f + Math.sign(f || 1) * Math.abs(d) * turnIn * 0.5, d2 = d * (1 - turnIn);
  c.vx = f2 * s2 + d2 * k2; c.vz = d2 * s2 - f2 * k2;
  c.x += c.vx * dt; c.z += c.vz * dt; c.speed = Math.hypot(c.vx, c.vz);
  return c;
}
/** Bounces a round thing off a wall that faces (nx, nz), losing some speed. @returns {number} how hard it hit */
export function bump(c, nx, nz, deep, keep = 0.35) { c.x += nx * deep; c.z += nz * deep; const into = c.vx * nx + c.vz * nz; if (into >= 0) return 0; c.vx -= into * (1 + keep) * nx; c.vz -= into * (1 + keep) * nz; return -into; }
