// The harvest mouse, the machine that is after it, and the ladybirds. Everything is measured in units and drawn in px.
const RUST = '#d0702f', LIT = '#f0a052', DARK = '#8c4220', CREAM = '#fff4dc', PINK = '#f0a39a', INK = '#1f141a', EDGE = '#fff7e2';
const TAU = Math.PI * 2;

/**
 * Hands at (x, y) in px. `ang` points from the hands to the hips (screen angle). `look` is where the nose points.
 * pose: 'cling' | 'fly' | 'hang' | 'run' | 'joy'. tail: a list of points in px, hips first.
 */
export function mouse(c, x, y, U, { ang, look, long = 1, pose = 'cling', tail, face = 1, t = 0, fear = 0, blink = false, leaf = 0 }) {
  const a = [Math.cos(ang), Math.sin(ang)], n = [a[1] * face, -a[0] * face];                 // n points to the belly
  const at = (along, side = 0) => [x + (a[0] * along + n[0] * side) * U, y + (a[1] * along + n[1] * side) * U];
  const chest = at(0.42 * long, -0.18), hips = at(1.02 * long, -0.24), rc = 0.31 * U, rh = 0.41 * U / Math.sqrt(long);
  const hd = at(0.06, -0.3), hr = 0.35 * U, L = [Math.cos(look), Math.sin(look)], up = [L[1] * face, -L[0] * face];
  const head = [hd[0] + L[0] * 0.06 * U, hd[1] + L[1] * 0.06 * U - 0.06 * U];
  const on = (p, l, u) => [p[0] + (L[0] * l + up[0] * u) * U, p[1] + (L[1] * l + up[1] * u) * U];
  const run = t * 22;
  const feet = pose === 'run' ? [at(1.05 + Math.sin(run) * 0.3, 0.34), at(0.75 - Math.sin(run) * 0.3, 0.34)] : pose === 'fly' ? [at(1.5 * long, 0.02 + Math.sin(t * 9) * 0.06), at(1.42 * long, 0.24)] : pose === 'hang' ? [at(1.55, 0.1 + Math.sin(t * 5) * 0.12), at(1.5, 0.3 - Math.sin(t * 5) * 0.12)] : pose === 'joy' ? [at(1.2, 0.18), at(1.2, -0.12)] : [at(0.92, 0.12), at(1.12, 0.1)];
  const hands = pose === 'run' ? [at(0.28 - Math.sin(run) * 0.24, 0.34), at(0.12 + Math.sin(run) * 0.24, 0.34)] : pose === 'fly' ? [at(-0.42, 0.12), at(-0.34, 0.3)] : pose === 'joy' ? [at(-0.35, 0.34 + Math.sin(t * 9) * 0.1), at(-0.35, -0.5)] : [at(0, 0), at(0.16, 0.03)];
  const capsule = () => { const s = ang + Math.PI / 2; c.beginPath(); c.arc(hips[0], hips[1], rh, s - Math.PI, s); c.arc(chest[0], chest[1], rc, s, s + Math.PI); c.closePath(); };
  const limb = (p, q, w) => { c.lineWidth = w * U; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); };
  const rope = (w) => { if (!tail) return; c.lineWidth = w * U; c.beginPath(); c.moveTo(tail[0][0], tail[0][1]); for (let i = 1; i < tail.length - 1; i++) c.quadraticCurveTo(tail[i][0], tail[i][1], (tail[i][0] + tail[i + 1][0]) / 2, (tail[i][1] + tail[i + 1][1]) / 2); c.lineTo(tail.at(-1)[0], tail.at(-1)[1]); c.stroke(); };
  const earAt = on(head, -0.2 - fear * 0.08, 0.3 - fear * 0.07), ear2 = on(head, 0.1 - fear * 0.08, 0.33 - fear * 0.08), er = 0.235 * U;
  const snout = () => { c.beginPath(); const p = on(head, 0.06, 0.3), q = on(head, 0.56, -0.07), s = on(head, 0.0, -0.33); c.moveTo(p[0], p[1]); c.quadraticCurveTo(...on(head, 0.4, 0.2), q[0], q[1]); c.quadraticCurveTo(...on(head, 0.4, -0.27), s[0], s[1]); c.closePath(); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  // the pale edge that lifts it off any ground
  c.strokeStyle = EDGE; c.fillStyle = EDGE; const e = 0.13;
  rope(0.085 + e); for (const f of feet) limb(hips, f, 0.13 + e); for (const h of hands) limb(chest, h, 0.13 + e);
  c.lineWidth = e * U; capsule(); c.stroke(); c.fill(); c.beginPath(); c.arc(head[0], head[1], hr, 0, TAU); c.stroke(); c.fill(); for (const p of [earAt, ear2]) { c.beginPath(); c.arc(p[0], p[1], er, 0, TAU); c.stroke(); c.fill(); } snout(); c.stroke();
  // far side
  c.strokeStyle = '#c98a7c'; rope(0.085); c.strokeStyle = DARK; limb(hips, feet[1], 0.13); limb(chest, hands[1], 0.12);
  c.fillStyle = DARK; c.beginPath(); c.arc(ear2[0], ear2[1], er * 0.95, 0, TAU); c.fill();
  // body: dark under, rust over, cream belly
  c.fillStyle = RUST; capsule(); c.fill();
  c.save(); capsule(); c.clip();
  c.fillStyle = CREAM; const b1 = at(1.05 * long, 0.16), b2 = at(0.4 * long, 0.12); c.lineWidth = 0.42 * U; c.strokeStyle = CREAM; c.beginPath(); c.moveTo(b1[0], b1[1]); c.lineTo(b2[0], b2[1]); c.stroke();
  c.strokeStyle = LIT; c.lineWidth = 0.2 * U; const l1 = at(1.1 * long, -0.62), l2 = at(0.4 * long, -0.47); c.beginPath(); c.moveTo(l1[0], l1[1]); c.lineTo(l2[0], l2[1]); c.stroke(); c.restore();
  // head
  c.fillStyle = RUST; c.beginPath(); c.arc(head[0], head[1], hr, 0, TAU); c.fill(); snout(); c.fill();
  c.fillStyle = CREAM; c.beginPath(); c.moveTo(...on(head, 0.55, -0.08)); c.quadraticCurveTo(...on(head, 0.3, 0.0), ...on(head, -0.02, -0.1)); c.quadraticCurveTo(...on(head, -0.12, -0.3), ...on(head, 0.06, -0.33)); c.quadraticCurveTo(...on(head, 0.4, -0.27), ...on(head, 0.55, -0.08)); c.fill();
  c.fillStyle = LIT; c.beginPath(); c.ellipse(...on(head, 0.02, 0.22), hr * 0.5, hr * 0.22, look, 0, TAU); c.fill();
  c.fillStyle = RUST; c.beginPath(); c.arc(earAt[0], earAt[1], er, 0, TAU); c.fill(); c.fillStyle = PINK; c.beginPath(); c.arc(earAt[0] + L[0] * er * 0.12, earAt[1] + L[1] * er * 0.12, er * 0.66, 0, TAU); c.fill(); c.fillStyle = '#d97f78'; c.beginPath(); c.arc(earAt[0] + L[0] * er * 0.3, earAt[1] + L[1] * er * 0.3 + er * 0.12, er * 0.36, 0, TAU); c.fill();
  const eye = on(head, 0.17, 0.06), er2 = (0.082 + fear * 0.03) * U;
  if (blink) { c.strokeStyle = INK; c.lineWidth = 0.04 * U; c.beginPath(); c.moveTo(...on(head, 0.09, 0.05)); c.lineTo(...on(head, 0.25, 0.05)); c.stroke(); }
  else { if (fear > 0.3) { c.fillStyle = '#fff'; c.beginPath(); c.arc(eye[0], eye[1], er2 * 1.45, 0, TAU); c.fill(); } c.fillStyle = INK; c.beginPath(); c.arc(eye[0], eye[1], er2, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(eye[0] - er2 * 0.3, eye[1] - er2 * 0.35, er2 * 0.36, 0, TAU); c.fill(); }
  c.fillStyle = '#e2716c'; c.beginPath(); c.arc(...on(head, 0.56, -0.05), 0.06 * U, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(60,30,24,.7)'; c.lineWidth = Math.max(0.7, 0.018 * U); for (const d of [-0.1, 0.02, 0.13]) { c.beginPath(); c.moveTo(...on(head, 0.42, -0.1)); c.lineTo(...on(head, 0.26 + d, -0.46 + Math.abs(d) * 0.5)); c.stroke(); }
  // near limbs
  c.strokeStyle = RUST; limb(hips, feet[0], 0.15); limb(chest, hands[0], 0.14); c.strokeStyle = PINK; for (const p of [feet[0], hands[0], feet[1], hands[1]]) { c.lineWidth = 0.13 * U; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + 0.1, p[1]); c.stroke(); }
  if (leaf) { const h = hands[1]; c.save(); c.translate(h[0], h[1]); c.scale(leaf, leaf); c.strokeStyle = '#3c6e35'; c.lineWidth = 0.07 * U; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.8 * U); c.stroke(); c.fillStyle = '#2f6b36'; c.beginPath(); c.moveTo(-1.3 * U, -0.6 * U); c.quadraticCurveTo(0, -2 * U, 1.3 * U, -0.6 * U); c.quadraticCurveTo(0, -0.95 * U, -1.3 * U, -0.6 * U); c.fill(); c.fillStyle = '#7fbf57'; c.beginPath(); c.moveTo(-1.1 * U, -0.74 * U); c.quadraticCurveTo(-0.1 * U, -1.85 * U, 0.4 * U, -1.1 * U); c.quadraticCurveTo(-0.2 * U, -1.1 * U, -1.1 * U, -0.74 * U); c.fill(); c.restore(); }
  return { hips };
}

export function ladybird(c, x, y, U, t, ang = 0, scale = 1) {
  const r = 0.27 * U * scale, buzz = Math.sin(t * 40) * 0.25; c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = 'rgba(255,255,255,.62)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(-r * 0.7, -r * 0.7 * s * 0.4 - r * 0.7, r * 0.95, r * 0.36, s * (0.5 + buzz), 0, TAU); c.fill(); }
  c.fillStyle = EDGE; c.beginPath(); c.arc(0, 0, r * 1.22, 0, TAU); c.arc(r * 0.85, 0, r * 0.68, 0, TAU); c.fill();
  c.fillStyle = INK; c.beginPath(); c.arc(r * 0.85, 0, r * 0.5, 0, TAU); c.fill(); c.fillStyle = '#d7261e'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#ff6a4b'; c.beginPath(); c.ellipse(-r * 0.2, -r * 0.45, r * 0.5, r * 0.22, -0.2, 0, TAU); c.fill();
  c.fillStyle = INK; for (const [a, b, q] of [[-0.35, 0.05, 0.22], [0.25, -0.35, 0.19], [0.2, 0.42, 0.2], [-0.5, 0.55, 0.13]]) { c.beginPath(); c.arc(a * r, b * r, q * r, 0, TAU); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(r * 1.0, -r * 0.18, r * 0.13, 0, TAU); c.fill(); c.restore();
}

/** The machine. Its cutting edge is at X. Side on, all of it, though you mostly see its mouth. */
export function reaper(c, X0, Y, U, t, { turn, run = 0, tea = 0, wet = 0 }) {
  let X = X0 + 2.5 * U;                                    // the body sits close behind its mouth
  const u = (v) => v * U, j = run * Math.sin(t * 43) * 0.05, by = Y - u(j);
  const box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(X + u(x), by - u(y + h), u(w), u(h), u(r)); c.fill(); };
  const RED = '#c4291f', DEEP = '#7d1518', HOT = '#ec5a3a', IVORY = '#f6e3b8', IRON = '#2c2a33', STEEL = '#8b909c';
  // shadow and back wheel
  c.fillStyle = 'rgba(20,12,14,.35)'; c.beginPath(); c.ellipse(X - u(9), Y + u(0.15), u(10), u(0.5), 0, 0, TAU); c.fill();
  const wheel = (x, r) => { const cx = X + u(x), cy = Y - u(r); c.fillStyle = IRON; c.beginPath(); c.arc(cx, cy, u(r), 0, TAU); c.fill(); c.strokeStyle = '#4b4854'; c.lineWidth = u(0.22); for (let i = 0; i < 14; i++) { const a = i * 0.4488 + turn * 0.9 / r; c.beginPath(); c.moveTo(cx + Math.cos(a) * u(r * 0.82), cy + Math.sin(a) * u(r * 0.82)); c.lineTo(cx + Math.cos(a) * u(r), cy + Math.sin(a) * u(r)); c.stroke(); } c.fillStyle = IVORY; c.beginPath(); c.arc(cx, cy, u(r * 0.55), 0, TAU); c.fill(); c.fillStyle = RED; c.beginPath(); c.arc(cx, cy, u(r * 0.38), 0, TAU); c.fill(); c.strokeStyle = DEEP; c.lineWidth = u(0.12); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + turn * 0.9 / r; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * u(r * 0.36), cy + Math.sin(a) * u(r * 0.36)); c.stroke(); } };
  wheel(-17.5, 1.5);
  // chimney, body
  box(-13.6, 8.4, 0.7, 2.2, 0.15, IRON); box(-13.8, 10.4, 1.1, 0.4, 0.1, STEEL);
  box(-19.5, 2.4, 12.6, 6.4, 0.7, DEEP); box(-19.5, 2.9, 12.5, 6, 0.7, RED); box(-19.2, 8, 12, 0.6, 0.3, HOT); box(-19.5, 4.2, 12.5, 0.75, 0, IVORY);
  c.fillStyle = DEEP; for (let i = 0; i < 6; i++) c.fillRect(X - u(18.4) + u(i * 0.62), by - u(7.6), u(0.3), u(1.9));
  // cab with its driver
  box(-9.4, 6.6, 3.6, 4.6, 0.4, DEEP); box(-9.2, 7.2, 3.2, 3.6, 0.3, tea > 0 ? '#ffe9a8' : '#9fd0d4'); box(-9.8, 11, 4.3, 0.55, 0.2, IVORY);
  c.save(); c.beginPath(); c.rect(X - u(9.2), by - u(10.8), u(3.2), u(3.6)); c.clip(); const dx = X - u(7.9), dy = by - u(8.3);
  c.fillStyle = '#3d5a78'; c.beginPath(); c.ellipse(dx, dy + u(1.1), u(0.9), u(1.2), 0, 0, TAU); c.fill(); c.fillStyle = '#e2a57e'; c.beginPath(); c.arc(dx + u(0.1), dy - u(0.35), u(0.52), 0, TAU); c.fill(); c.fillStyle = '#e9c46a'; c.beginPath(); c.ellipse(dx + u(0.1), dy - u(0.72), u(0.95), u(0.17), 0.05, 0, TAU); c.fill(); c.beginPath(); c.arc(dx + u(0.05), dy - u(0.8), u(0.46), Math.PI, TAU); c.fill(); c.fillStyle = '#7a4b2a'; c.beginPath(); c.ellipse(dx + u(0.42), dy - u(0.15), u(0.26), u(0.12), 0, 0, TAU); c.fill();
  if (tea > 0) { const s = Math.sin(t * 1.5) * 0.12; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(dx + u(0.62), dy - u(0.1 + s), u(0.5), u(0.5), u(0.1)); c.fill(); } c.restore();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(X - u(6.6), by - u(10.7)); c.lineTo(X - u(6.1), by - u(10.7)); c.lineTo(X - u(7.4), by - u(7.3)); c.lineTo(X - u(8), by - u(7.3)); c.fill();
  // lamps that look at you
  for (const [x, y, r] of [[-6.5, 7.5, 0.62], [-6.4, 6.0, 0.5]]) { c.fillStyle = IRON; c.beginPath(); c.arc(X + u(x), by - u(y), u(r * 1.2), 0, TAU); c.fill(); c.fillStyle = wet > 0.5 ? '#7c7a6a' : '#ffe37a'; c.beginPath(); c.arc(X + u(x + 0.06), by - u(y), u(r), 0, TAU); c.fill(); c.fillStyle = wet > 0.5 ? '#9a9886' : '#fffbe0'; c.beginPath(); c.arc(X + u(x + 0.16), by - u(y + 0.12), u(r * 0.55), 0, TAU); c.fill(); }
  wheel(-11, 2.6);
  // the throat and the mouth
  X = X0;
  c.fillStyle = '#9a1d1c'; c.beginPath(); c.moveTo(X - u(5.4), by - u(5)); c.lineTo(X - u(3.6), by - u(2.4)); c.lineTo(X - u(3.6), by - u(0.4)); c.lineTo(X - u(6.4), by - u(2.4)); c.fill();
  c.fillStyle = DEEP; c.beginPath(); c.moveTo(X - u(4.8), by - u(3.7)); c.quadraticCurveTo(X - u(4.9), by - u(0.3), X + u(0.3), by - u(0.15)); c.lineTo(X + u(0.3), by - u(0.55)); c.quadraticCurveTo(X - u(3.4), by - u(0.7), X - u(3.9), by - u(3.7)); c.fill();
  c.fillStyle = STEEL; for (let i = 0; i < 6; i++) { const x = X - u(2.6 - i * 0.56); c.beginPath(); c.moveTo(x, by - u(0.75)); c.lineTo(x + u(0.62), by - u(0.32)); c.lineTo(x, by - u(0.2)); c.fill(); }
  const cx = X - u(1.7), cy = by - u(3.1), R = u(2.35);
  c.strokeStyle = STEEL; c.lineWidth = u(0.14);
  for (let i = 0; i < 6; i++) { const a = turn * 0.55 + i * 1.0472, bx = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; c.strokeStyle = IRON; c.lineWidth = u(0.13); c.beginPath(); c.moveTo(cx, cy); c.lineTo(bx, y); c.stroke(); c.fillStyle = i % 2 ? HOT : '#ffcf5a'; c.beginPath(); c.roundRect(bx - u(0.42), y - u(0.15), u(0.84), u(0.3), u(0.08)); c.fill(); c.strokeStyle = STEEL; c.lineWidth = u(0.07); for (const d of [-0.28, 0, 0.28]) { c.beginPath(); c.moveTo(bx + u(d), y + u(0.12)); c.lineTo(bx + u(d - 0.06), y + u(0.62)); c.stroke(); } }
  c.strokeStyle = IVORY; c.lineWidth = u(0.1); c.beginPath(); c.arc(cx, cy, R * 0.98, 0, TAU); c.stroke(); c.fillStyle = IVORY; c.beginPath(); c.arc(cx, cy, u(0.36), 0, TAU); c.fill(); c.fillStyle = RED; c.beginPath(); c.arc(cx, cy, u(0.2), 0, TAU); c.fill();
  c.strokeStyle = RED; c.lineWidth = u(0.32); c.lineCap = 'round'; c.beginPath(); c.moveTo(X - u(4.7), by - u(5.6)); c.lineTo(cx, cy); c.stroke();
}
export const tuft = (c, x, y, U, t) => { c.save(); c.translate(x, y); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, 0.05 * U); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -1.5 * U); c.stroke(); c.translate(0, -1.5 * U); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-1.5 * U, -0.5 * U); c.quadraticCurveTo(0, -1.7 * U, 1.5 * U, -0.5 * U); c.quadraticCurveTo(0, 0.1 * U, -1.5 * U, -0.5 * U); c.fill(); c.lineWidth = Math.max(1, 0.045 * U); for (let i = -6; i <= 6; i++) { const a = -Math.PI / 2 + i * 0.2 + Math.sin(t * 6 + i) * 0.02, r = 1.45 * U * (1 - Math.abs(i) * 0.012); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); for (const d of [-0.35, 0, 0.35]) { c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * r + Math.cos(a + d) * 0.2 * U, Math.sin(a) * r + Math.sin(a + d) * 0.2 * U); c.stroke(); } } c.restore(); };
