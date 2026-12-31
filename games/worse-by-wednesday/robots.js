// Players made of code: they press what a person presses.
const { hypot, cos, sin, atan2 } = Math;
export const bots = {
  /** Keeps off what is near, shoots the nearest, dashes out of a corner. */
  able: (w, me, { t, memory: m }) => {
    const p = w.me; let gx = -p.x * 0.05, gy = -p.y * 0.07, close = 99, aim = null, far = 99; const flee = (o, r, k) => { const dx = p.x - o.x, dy = p.y - o.y, d = hypot(dx, dy) || 0.1; if (d < r) { const f = (k * (r - d)) / r / d; gx += dx * f - dy * f * 0.35; gy += dy * f + dx * f * 0.35; } return d; };
    for (const f of w.foes) { if (f.fall > 0.3) { flee(f, 2.2, 1.2); continue; } const d = f.kind === 'cloud' || f.kind === 'saucer' ? hypot(f.x - p.x, f.y - p.y) : flee(f, f.kind === 'low' ? 6 : 3.6, 3); if (f.kind !== 'cloud' && f.kind !== 'saucer') close = Math.min(close, d - f.r); if (f.fall <= 0) { const k = d + (f.kind === 'low' ? 1.5 : 0); if (k < far) { far = k; aim = f; } } }
    for (const k of w.marks) flee(k, k.r + 1.4, 7); for (const b of w.bad) { const d = flee(b, 2.2, 3); close = Math.min(close, d + 0.2); } for (const c of w.cars) flee(c, 3, 4); for (const l of w.lanes) { const d = (l.along ? p.y : p.x) - l.at; if (Math.abs(d) < 2) { if (l.along) gy += (Math.sign(d) || 1) * 3; else gx += (Math.sign(d) || 1) * 3; } }
    for (const b of w.beams) if (!b.mine) { const q = -(p.x - b.x) * sin(b.a) + (p.y - b.y) * cos(b.a); if (Math.abs(q) < 3.4) { gx += -sin(b.a) * (Math.sign(q) || 1) * 4; gy += cos(b.a) * (Math.sign(q) || 1) * 4; } }
    for (const v of w.twisters) flee(v, 4, 3); for (const b of w.balls) flee(b, 3, 2); for (const s of w.steaks) { const d = hypot(s.x - p.x, s.y - p.y) || 1; gx += ((s.x - p.x) / d) * 0.8; gy += ((s.y - p.y) / d) * 0.8; }
    const edge = (v, h) => (Math.abs(v) > h - 1.8 ? -Math.sign(v) * (Math.abs(v) - h + 1.8) * 1.6 : 0); gx += edge(p.x, w.hw); gy += edge(p.y, w.hh);
    if (w.offer.length && !(w.lull > 0)) { m.pick ??= {}; const n = (m.pick[w.day] ??= w.phase === 'after' ? 0 : w.id % w.offer.length); aim = w.offer[n % w.offer.length]; }
    const l = Math.max(1, hypot(gx, gy)), a = aim ? atan2(aim.y - p.y + (aim.vy ?? 0) * 0.08, aim.x - p.x + (aim.vx ?? 0) * 0.08) : t; const jump = close < 0.75 && p.rest <= 0 && !m.was; m.was = jump;
    return { move: [gx / l, gy / l], aim: { x: cos(a), y: sin(a) }, fire: aim ? 1 : 0, dash: jump ? 1 : 0 };
  },
  idle: () => ({}),
};
