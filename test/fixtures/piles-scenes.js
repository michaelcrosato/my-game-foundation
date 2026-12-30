// Plain scenes for shelf/piles.js: the tests measure them and test/piles-film.mjs films them, so that what is promised is what was looked at.
// Each: () => ({ pile, seconds, view: [x0, y0, x1, y1], numbers?, each?(tick, t) }). They are also recipes: a ragdoll, a car, a catapult.
import * as P from '../../shelf/piles.js';
import { makeRng } from '../../base/rng.js';

const box = (p, x, y, w = 1, h = w, more = {}) => P.add(p, { x, y, w, h, ...more }), dt = 1 / 60;
const land = (p, x0 = -20, x1 = 20, y = 0) => P.add(p, { line: [[x0, y], [x1, y]] });

/** Six limbs round a trunk, on hinges that turn as far as a body does and are a little stiff. */
export function doll(p, x, y, { s = 1, pass = 1 } = {}) {
  const m = { density: 1, pass, friction: 0.5, part: 'doll' }, trunk = box(p, x, y, 0.5 * s, 1 * s, m), head = P.add(p, { x, y: y - 0.75 * s, r: 0.24 * s, ...m }), stiff = (b) => ({ speed: 0, power: 0.6 * s * s * s, ...b });
  P.pin(p, trunk, head, x, y - 0.5 * s, stiff({ lo: -0.6, hi: 0.6 }));
  for (const side of [-1, 1]) {
    const ax = x + side * 0.2 * s, arm = box(p, ax, y - 0.12 * s, 0.18 * s, 0.6 * s, m), hand = box(p, ax, y + 0.4 * s, 0.15 * s, 0.55 * s, m), lx = x + side * 0.13 * s, thigh = box(p, lx, y + 0.8 * s, 0.22 * s, 0.65 * s, m), shin = box(p, lx, y + 1.4 * s, 0.18 * s, 0.65 * s, m);
    P.pin(p, trunk, arm, ax, y - 0.38 * s, stiff({ lo: -2.6, hi: 2.6 })); P.pin(p, arm, hand, ax, y + 0.15 * s, stiff({ lo: -2.3, hi: 0.05 }));
    P.pin(p, trunk, thigh, lx, y + 0.5 * s, stiff({ lo: -1.8, hi: 0.5 })); P.pin(p, thigh, shin, lx, y + 1.1 * s, stiff({ lo: -0.05, hi: 2.2 }));
  }
  return trunk.id;
}
/** A body on two wheels with springs. The motor is in both. */
export function car(p, x, y, speed = 0, power = 14) {
  const body = P.add(p, { x, y, pts: [[-1.6, 0.35], [1.6, 0.35], [1.6, -0.1], [0.7, -0.25], [0.25, -0.75], [-0.9, -0.75], [-1.6, -0.2]], density: 1, part: 'car' }), motor = { speed, power, hz: 3.2, damp: 0.6 };
  const wheels = [-1, 1].map((s) => { const w = P.add(p, { x: x + s, y: y + 0.55, r: 0.42, density: 1, friction: 1, part: 'wheel' }); return P.wheel(p, body, w, motor).id; });
  return { body: body.id, wheels };
}

export const SCENES = {
  tower() { const p = P.newPile(); land(p); for (let i = 0; i < 10; i++) box(p, 0, -0.5 - i); return { pile: p, seconds: 60, view: [-6, -11, 6, 1] }; },
  pyramid() { const p = P.newPile(); land(p); for (let r = 0; r < 10; r++) for (let i = 0; i < 10 - r; i++) box(p, (i - (9 - r) / 2) * 1.05, -0.5 - r); return { pile: p, seconds: 20, view: [-7, -11, 7, 1] }; },
  leaning() { const p = P.newPile(); land(p); for (let i = 0; i < 8; i++) box(p, i * 0.24, -0.5 - i); return { pile: p, seconds: 3, view: [-4, -9, 10, 1] }; },
  tall() { const p = P.newPile(); land(p); for (let i = 0; i < 7; i++) box(p, 0, -0.4 - i * 0.8, 1.6, 0.8); return { pile: p, seconds: 4, view: [-6, -7, 8, 1], each(t) { if (t === 60) P.push(p, p.bodies[5].id, 26, 0); } }; },
  dominoes() { const p = P.newPile(); land(p, -20, 40); for (let i = 0; i < 18; i++) box(p, i * 0.8, -1, 0.22, 2, { part: 'domino' }); return { pile: p, seconds: 4, view: [-3, -7, 17, 1], each(t) { if (t === 20) P.push(p, p.bodies[1].id, 1.2, 0, 0, -2); } }; },
  slope() {
    const p = P.newPile(); P.add(p, { line: [[-12, -6], [0, 0], [60, 0]], friction: 0.5 });        // a slope of tan 0.5
    for (const [i, f] of [0.1, 0.3, 0.45, 0.55, 0.8].entries()) { const x = -10.5 + i * 2; box(p, x + 0.5 * 0.447, x / 2 - 0.5 * 0.894, 1, 1, { a: P.angle(2, 1), friction: (f * f) / 0.5, pass: 1 }); }
    return { pile: p, seconds: 5, view: [-13, -9, 13, 3] };
  },
  chain() { const p = P.newPile(); const c = P.chain(p, 0, null, { from: [0, -10], to: [7, -10], links: 14, h: 0.18, density: 2 }), load = box(p, 7.6, -10, 1.4, 1.4, { density: 1 }); P.pin(p, c.links.at(-1), load, 7, -10); return { pile: p, seconds: 8, view: [-9, -11, 9, 0] }; },
  bridge() {
    const p = P.newPile(); const [l, r] = [-1, 1].map((s) => box(p, s * 9, 2, 6, 4, { fixed: true })); P.chain(p, l, r, { from: [-6, 0.1], to: [6, 0.1], links: 16, h: 0.2, slack: 0.06, density: 2 });
    return { pile: p, seconds: 9, view: [-10, -5, 10, 5], each(t) { if (t === 60) P.add(p, { x: -4, y: -3, w: 1.2, h: 1.2 }); if (t === 120) P.add(p, { x: 0, y: -3, r: 0.8 }); if (t === 180) P.add(p, { x: 3, y: -3, w: 1.4, h: 1 }); } };
  },
  stairs() { const p = P.newPile(), line = [[-6, -8], [-3, -8]]; for (let i = 0; i < 8; i++) { const x = -3 + i * 1.1; line.push([x, -7 + i], [x + 1.1, -7 + i]); } line.push([16, 0]); P.add(p, { line }); const id = doll(p, -5, -10.2); return { pile: p, seconds: 5, view: [-7, -13, 13, 1], doll: id, each(t) { if (t === 5) for (const b of p.bodies) if (b.part) { b.vx += 6; b.vy -= 3; } } }; },
  wrecker() {
    const p = P.newPile(); land(p, -20, 60); for (let r = 0; r < 9; r++) for (let i = 0; i < 4; i++) box(p, 3 + i * 1.02 + (r % 2 ? 0.2 : -0.2), -0.3 - r * 0.6, 1, 0.6, { density: 0.6 });
    const c = P.chain(p, 0, null, { from: [0, -12], to: [-8, -9], links: 12, h: 0.2, density: 3 }), ball = P.add(p, { x: -8.7, y: -8.75, r: 0.9, density: 6, part: 'ball' }); P.pin(p, c.links.at(-1), ball, -8, -9); P.rope(p, 0, ball, { from: [0, -12] });
    return { pile: p, seconds: 4, view: [-11, -13, 13, 1] };
  },
  car() { const p = P.newPile(), line = [[-6, 0]]; for (let x = -2; x <= 60; x += 0.5) line.push([x, -0.45 * (1 - P.cos(x * 0.9)) * Math.min(1, Math.max(0, x / 6)) * (x < 40 ? 1 : 0)]); line.push([120, 0]); P.add(p, { line, friction: 0.9 }); const c = car(p, -4, -1.1, 14); return { pile: p, seconds: 6, follow: c.body, view: [-6, -5, 8, 2] }; },
  above() {
    const p = P.newPile(), rng = makeRng('above'); P.add(p, { line: [[-8, -6], [-8, 6], [8, 6], [8, -6], [-8, -6]] });
    for (let i = 0; i < 60; i++) { const x = -6.4 + (i % 10) * 1.42 + rng.range(-0.15, 0.15), y = -5 + Math.floor(i / 10) * 1.4 + rng.range(-0.15, 0.15), k = i % 3; if (k === 0) P.add(p, { x, y, r: rng.range(0.25, 0.5) }); else box(p, x, y, rng.range(0.4, 1.1), rng.range(0.4, 0.9), { a: rng.range(0, 3) }); }
    const me = box(p, -6.5, 4.8, 1.6, 0.6, { fixed: true, part: 'pusher' });
    return { pile: p, seconds: 6, numbers: { gravity: 0, grip: 10 }, view: [-8.5, -6.5, 8.5, 6.5], each(t) { const s = t * dt, x = -6.5 + s * 2.4, y = 4.8 * P.cos(s * 1.9); if (t < 330) P.moveTo(p, me, x, y, dt); } };
  },
  pour() {
    const p = P.newPile(), rng = makeRng('pour'); P.add(p, { line: [[-6, -14], [-6, 0], [6, 0], [6, -14]] });
    return { pile: p, seconds: 14, view: [-7, -14, 7, 1], each(t) { if (t % 2 === 0 && t < 400) { const x = rng.range(-1, 1) + (t % 6 - 2) * 1.6, y = -15, vy = 10, k = rng.int(4), a = rng.range(0, 3); if (k === 0) P.add(p, { x, y, vy, r: rng.range(0.2, 0.45) }); else if (k === 1) P.add(p, { x, y, vy, a, pts: [[0, -0.45], [0.45, 0.35], [-0.45, 0.35]] }); else box(p, x, y, rng.range(0.4, 1), rng.range(0.4, 0.8), { a, vy }); } } };
  },
  catapult() {
    const p = P.newPile(); land(p, -12, 40); P.add(p, { x: 0, y: -0.75, pts: [[0, -0.75], [0.8, 0.75], [-0.8, 0.75]], fixed: true });
    const arm = P.add(p, { x: 0, y: -1.6, density: 0.5, parts: [{ x: 0, y: 0, w: 8, h: 0.24 }, { x: -3.9, y: -0.25, w: 0.2, h: 0.5 }, { x: -2.9, y: -0.25, w: 0.2, h: 0.5 }] }); P.pin(p, 0, arm, 0, -1.6); const stone = P.add(p, { x: -3.4, y: -2.1, r: 0.32, density: 2, part: 'stone' });
    return { pile: p, seconds: 5, view: [-6, -12, 20, 1], stone: stone.id, each(t) { if (t === 90) P.add(p, { x: 3.2, y: -7, w: 1.8, h: 1.8, density: 4, part: 'weight' }); } };
  },
  bullets() {
    const p = P.newPile(); land(p); box(p, 4, -3, 0.08, 6, { fixed: true }); for (let i = 0; i < 6; i++) P.add(p, { x: -8, y: -0.7 - i * 0.9, ...(i % 2 ? { w: 0.12, h: 0.12 } : { r: 0.06 }), vx: 95, vy: i - 3, density: 8 }); for (let i = 0; i < 5; i++) box(p, 1, -0.5 - i, 0.1, 1);
    return { pile: p, seconds: 2, view: [-9, -7, 9, 1] };
  },
  /** A trolley on a rail with a chain and a hook that holds: down on a crate, up, along, and let go over the others. */
  crane() {
    const p = P.newPile(); land(p); for (const x of [-5, 3, 4.4]) box(p, x, -0.6, 1.2, 1.2, { density: 1.5 }); const trolley = box(p, -5, -9, 1.2, 0.4, { fixed: true }), c = P.chain(p, trolley, null, { from: [-5, -9], to: [-5, -4.6], links: 10, h: 0.12, density: 4 }), hook = box(p, -5, -4.5, 0.8, 0.2, { density: 8 }); P.pin(p, c.links.at(-1), hook, -5, -4.6);
    let held = null; const go = (t, a, b, v) => (t > a && t < b ? v : 0);
    return { pile: p, seconds: 8.5, view: [-8, -10, 8, 1], each(t) {
      const s = t / 60; trolley.vy = go(s, 0.3, 1.3, 3.1) + go(s, 1.8, 3, -2.8); trolley.vx = go(s, 3, 6, 2.9);
      if (t === 100) { const under = P.at(p, hook.x, hook.y + 0.4, { near: 0.5 }); if (under && under !== hook) held = P.pin(p, hook, under, hook.x, hook.y + 0.1); } if (t === 440 && held) P.cut(p, held);
    } };
  },
  drum() { const ring = Array.from({ length: 33 }, (_, i) => [4 * P.cos(-i * 6.283185307179586 / 32), 4 * P.sin(-i * 6.283185307179586 / 32)]); ring[32] = [...ring[0]]; const p = P.newPile(), rng = makeRng(3); P.add(p, { line: ring, va: 0.9 }); for (let i = 0; i < 50; i++) { const x = rng.range(-2.4, 2.4), y = rng.range(-2.4, 2.4); if (i % 3) box(p, x, y, rng.range(0.3, 0.8), rng.range(0.3, 0.6)); else P.add(p, { x, y, r: rng.range(0.15, 0.35) }); } return { pile: p, seconds: 8, view: [-5, -4.5, 5, 4.5] }; },
  /** A hand with a soft grip builds a tower and then pulls out a box low down. */
  hand() {
    const p = P.newPile(); land(p); for (let i = 0; i < 6; i++) box(p, -7 + (i % 3) * 1.5, -0.5 - Math.floor(i / 3) * 1, 1, 1); let j = null, n = 0; const ids = p.bodies.slice(1).map((b) => b.id).reverse();
    return { pile: p, seconds: 12, view: [-9, -9, 6, 1], each(t) { const k = t % 90, b = P.get(p, ids[n]); if (n < 6) { if (k === 0) j = P.grab(p, b, b.x + 0.2, b.y - 0.3, { turn: 0 }); if (k > 0 && k < 25) j.y -= 0.3; if (k >= 25 && k < 60) j.x += (1.2 - j.x) * 0.15; if (k >= 45 && k < 75) j.y += (-0.85 - n * 1.02 - j.y) * 0.2; if (k === 80) { P.cut(p, j); n++; } } if (t === 620) { const q = P.at(p, 1, -1.5); j = P.grab(p, q, q.x - 0.4, q.y); } if (t > 620) j.x -= 0.02; } };
  },
  /** From above: two belts and a strip of ice carry what lies on them. */
  belts() { const p = P.newPile(); P.floor(p, -8, -3, 6, -1, { vx: 3 }); P.floor(p, 6, -3, 8, 1, { vy: 3 }); P.floor(p, -6, 1, 8, 3, { vx: -3 }); P.floor(p, -8, -1, -6, 3, { vy: -3 }); for (let i = 0; i < 12; i++) box(p, -5 + (i % 6) * 1.6, i < 6 ? -2 : 2, 0.9, 0.6, { a: i * 0.4 }); for (let i = 0; i < 4; i++) P.add(p, { x: -1 + i, y: 0, r: 0.4 }); return { pile: p, seconds: 9, numbers: { gravity: 0, grip: 14 }, view: [-9, -4, 9, 4] }; },
  /** A bang in the middle of a stack of crates, and planks that hold until it comes. */
  blast() {
    const p = P.newPile(); land(p, -40, 40); for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) box(p, -3 + c * 1.1, -0.5 - r, 1, 1, { density: 0.7 }); box(p, -0.2, -5.15, 7.4, 0.3);
    return { pile: p, seconds: 5, view: [-12, -12, 12, 1], each(t) { if (t === 50) P.blast(p, -0.8, -0.4, 6, 13); } };
  },
  /** Things on springs of four kinds, a stiff rod, and a washing line in the wind. */
  springs() {
    const p = P.newPile(); land(p, -20, 30); [[1, 0], [2, 0.1], [4, 0.3], [2, 1]].forEach(([hz, damp], i) => { const b = box(p, -8 + i * 1.8, -5, 1, 1); P.spring(p, 0, b, { from: [-8 + i * 1.8, -9], to: [-8 + i * 1.8, -5.5], long: 3, hz, damp }); });
    const a = P.add(p, { x: 1, y: -4, r: 0.4 }), b = P.add(p, { x: 3, y: -4, r: 0.4 }); P.rope(p, a, b, { rod: true }); const l = P.chain(p, 0, 0, { from: [2, -9], to: [11, -9], links: 18, h: 0.08, slack: 0.08, density: 1 }); for (const k of [4, 8, 12]) { const at = P.get(p, l.links[k]), c = box(p, at.x, at.y + 0.9, 1.1, 1.5, { density: 0.25 }); P.pin(p, at, c, at.x, at.y + 0.15); }
    return { pile: p, seconds: 7, view: [-10, -10, 13, 1], each(t) { if (t > 150 && t < 300) P.wind(p, 9, 0, dt); } };
  },
};
