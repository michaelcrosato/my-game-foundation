// Moving a 3D camera without making anyone ill: it eases the same at any frame rate, keeps out of walls, and shakes by
// the player's setting. yaw 0 looks along -z and grows to the right, like every `face` on the shelf. How far back it sits, how high, how it frames things is the game's look: there are no defaults.

/** Eases toward a target. `half` is the seconds to cover half of what is left. */
export const ease = (from, to, half, dt) => to + (from - to) * 2 ** (-dt / half);
export const easeAngle = (from, to, half, dt) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return to - d * 2 ** (-dt / half); };

/**
 * Follows a thing from behind and above. want: { x, y, z, yaw, back, up, side?, look? }
 * `free(from, to)` answers 0 to 1: how far along that line the camera may go before a wall.
 */
export class Follow {
  constructor() { this.at = null; }
  cut() { this.at = null; }                                  // the next frame jumps there: a new place, a new life
  frame(camera, want, dt, { half = 0.08, turnHalf = 0.12, free = null } = {}) {
    if (!this.at) this.at = { x: want.x, y: want.y, z: want.z, yaw: want.yaw, reach: 1 };
    const a = this.at;
    a.x = ease(a.x, want.x, half, dt); a.y = ease(a.y, want.y, half * 1.5, dt); a.z = ease(a.z, want.z, half, dt); a.yaw = easeAngle(a.yaw, want.yaw, turnHalf, dt);
    const s = Math.sin(a.yaw), c = Math.cos(a.yaw), side = want.side ?? 0, from = { x: a.x, y: a.y + (want.look ?? 1.2), z: a.z };
    const to = { x: a.x - s * want.back + c * side, y: a.y + want.up, z: a.z + c * want.back + s * side };
    const open = free ? free(from, to) : 1; a.reach = open < a.reach ? open : ease(a.reach, open, 0.25, dt);     // in at once, out gently
    camera.position.set(from.x + (to.x - from.x) * a.reach, from.y + (to.y - from.y) * a.reach, from.z + (to.z - from.z) * a.reach);
    camera.lookAt(from.x + s * 3, from.y, from.z - c * 3);
  }
}
/** A shake that fades. Add hit(), read at(). `amount` is the player's setting, 0 to 1. */
export class Shake {
  constructor() { this.left = 0; this.t = 0; }
  hit(size) { this.left = Math.min(1, Math.max(this.left, size)); }
  at(dt, amount = 1) { this.t += dt; this.left = Math.max(0, this.left - dt * 1.8); const k = this.left ** 2 * amount, w = (a) => Math.sin(this.t * a) * 0.6 + Math.sin(this.t * a * 1.73 + 1) * 0.4; return { x: w(47) * k, y: w(53) * k, turn: w(41) * k * 0.05 }; }
}
