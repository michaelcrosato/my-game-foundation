// Players made of code. They press what a person presses.
import { VENTS, GAPS, LEDGES, RAFTS, SOLIDS, ARENAS, BOSS, at, cx, pathH, floorAt } from './place.js';
import { FACE, KIND } from './rules.js';
import { tubbTargets } from './tubb-rules.js';

const stick = (x, z, yaw) => { const l = Math.hypot(x, z) || 1, c = Math.cos(yaw), s = Math.sin(yaw); x /= l; z /= l; return [x * c + z * s, -(x * s - z * c)]; };
/** The next spot to stand on, and how to get off this one. */
function way(w) {
  const s = -w.me.z;
  const list = [];
  for (const l of LEDGES) { const v = VENTS.find((q) => l.s - q.s > 0 && l.s - q.s < 7); if (v) list.push({ s: v.s, u: v.u, do: 'walk', end: l.s + 2.5 }); else list.push({ s: l.s - 2.4, u: 0, do: l.up > 4 ? 'bounce2' : 'bounce1', end: l.s + 1.2 }); }
  list.push({ s: 29.3, u: 0, do: 'jump', to: { s: 36.5, u: 0 }, end: 35.4 }, { s: 145.2, u: 0, do: 'jump', to: { s: 149.5, u: 0 }, end: 148 }, { s: 150.4, u: 0, do: 'jump', to: { s: 154.5, u: 0 }, end: 153.4 });
  list.push({ s: 199.2, u: 0, do: 'raft', raft: 0, end: 202.4 }, { s: 205.2, do: 'raft', raft: 1, end: 208.4 }, { s: 211.2, do: 'jump', to: { s: 215.5, u: 0 }, end: 214.4 });
  list.push({ s: 279.3, u: -2, do: 'jump', to: { s: 283.6, u: -2.2 }, end: 282.2 }, { s: 284.6, u: -1.6, do: 'jump', to: { s: 288, u: 1.8 }, end: 286.6 }, { s: 288.9, u: 1.2, do: 'jump', to: { s: 292.4, u: -1.2 }, end: 291 }, { s: 293.4, u: -1.2, do: 'jump', to: { s: 298, u: 0 }, end: 296.4 });
  return list.filter((q) => s < q.end).sort((a, b) => a.s - b.s)[0] ?? null;
}
function mind(skill) {
  return (w, i, { t, rng, memory: m }) => {
    const me = w.me, yaw = w.cam.yaw, out = { move: [0, 0] }, go = (x, z) => { out.move = stick(x - me.x, z - me.z, yaw); }, late = skill.late;
    const press = (name) => { if (!m[`was_${name}`]) { out[name] = 1; } }, keep = () => { for (const k of ['jump', 'hit', 'dash']) m[`was_${k}`] = !!out[k]; return out; };
    if (me.st === 'gone') { m.plan = null; return keep(); }
    if (late && rng.chance(0.02)) m.dull = t + rng.range(0.1, late);
    if (m.dull > t) { out.move = m.move ?? [0, 0]; return keep(); }
    const high = me.y - floorAt(me.x, me.z, me.y);
    // in the middle of something
    if (m.plan === 'pound' && (m.long = (m.long ?? 0) + 1) > 420) { m.plan = null; m.air = false; }
    if (m.plan !== 'pound') m.long = 0;
    if (m.plan === 'pound') { if (!me.ground && me.vy > 0 && me.st === 'free') out.jump = 1; if (m.aim) go(m.aim.x, m.aim.z); if (me.ground && !me.bounce) { if (m.air) { m.plan = null; m.air = false; } else { out.jump = 0; press('jump'); } return keep(); } m.air = true; if (me.st === 'free' && me.vy < 1.5 && high > 1) { press('hit'); m.count--; } if (me.bounce > 0) { if (m.count > 0) press('jump'); else { m.plan = null; m.air = false; } } return keep(); }
    if (m.plan === 'leap') { go(m.to.x, m.to.z); if (m.raft !== undefined) { const r = RAFTS[m.raft]; go(r.x, r.z); } if (Math.hypot(me.x - m.to.x, me.z - m.to.z) < 0.5 && !me.ground) out.move = [0, 0]; if (me.ground && m.air) { m.plan = null; m.air = false; } else if (!me.ground) { m.air = true; out.jump = me.vy > 0 ? 1 : 0; } else { press('jump'); if ((m.wait = (m.wait ?? 0) + 1) > 60) { m.plan = null; m.wait = 0; } } return keep(); }
    if (m.plan === 'up') { // over a wall: bounce till high enough, then forward
      const l = m.wall; if (!me.ground && me.vy > 0 && me.st === 'free') out.jump = 1; if (-me.z > l.s + 1.2 && me.ground) { m.plan = null; return keep(); }
      const need = l.up + 0.4 + pathH(l.s - 1); if (!me.ground && me.vy > 0 && me.y + (me.vy * me.vy) / 56 > need) m.fly = true; if (me.ground && me.bounce <= 0) { if (m.fly) { m.plan = null; m.fly = false; return keep(); } press('jump'); return keep(); }
      if (m.fly) { const q = at(l.s + 3, 0); if (me.y > l.top - 1.1) go(q.x, q.z); return keep(); }
      if (me.bounce > 0) press('jump'); else if (me.vy < 1.5 && me.st === 'free' && high > 0.9) press('hit'); return keep();
    }
    // Tubb
    if (w.boss) {
      const b = w.boss, tg = tubbTargets(w).find((q) => q.near), foe = w.foes.filter((f) => f.k === 'm' && f.st !== 'ball' && f.st !== 'rise').sort((a, c) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(c.x - me.x, c.z - me.z))[0];
      const ring = w.rings.find((r) => { const d = Math.hypot(me.x - r.x, me.z - r.z) - r.r; return d > 0 && d < r.v * 0.2; });
      if (ring && me.ground && rng.chance(skill.dodge)) { press('jump'); return keep(); }
      if (b.st === 'sweep' && me.ground && Math.abs(me.x - b.X) < 9 && Math.sign(me.x - b.X) === b.dir) { if (rng.chance(skill.dodge)) press('jump'); return keep(); }
      if (b.st === 'aim' || b.st === 'fall') { const a = Math.atan2(me.x, me.z - BOSS.z) + 0.6; go(BOSS.x + Math.sin(a) * 10, BOSS.z + Math.cos(a) * 10); if (b.t > 0.75 && me.ground) press('dash'); return keep(); }
      if (tg) { const d = Math.hypot(tg.x - me.x, tg.z - me.z); go(tg.x, tg.z); if (d < tg.r + 2.4) { if (skill.pound && me.ground && b.st !== 'aim') { m.plan = 'pound'; m.count = 3; m.aim = tg; press('jump'); } else press('hit'); } return keep(); }
      if (foe) { const d = Math.hypot(foe.x - me.x, foe.z - me.z); const bx = foe.x - me.x, bz = foe.z - me.z; go(foe.x, foe.z); if (d < 3) { out.move = stick(0 - me.x, -450 - me.z, yaw); if (bz > 0.4) out.move = stick(bx, bz, yaw); press('hit'); } return keep(); }
      go(BOSS.x + Math.sin(t * 0.7) * 6, BOSS.z - 2); return keep();
    }
    // a fight
    const shot = w.shots.find((p) => !p.mine && Math.hypot(p.x - me.x, p.z - me.z) < 3.4 && Math.abs(p.y - me.y - 1) < 2.4);
    if (shot && rng.chance(skill.dodge)) { press('hit'); return keep(); }
    const ring = w.rings.find((r) => { const d = Math.hypot(me.x - r.x, me.z - r.z) - r.r; return d > 0 && d < 2; });
    if (ring && me.ground && rng.chance(skill.dodge)) { press('jump'); return keep(); }
    const all = w.foes.filter((f) => f.k !== 'b' && f.st !== 'ball' && Math.abs(f.y - me.y) < 3 && !GAPS.some((g) => (-me.z < g.b && -f.z > g.a) || (-me.z > g.a && -f.z < g.b))).map((f) => ({ f, d: Math.hypot(f.x - me.x, f.z - me.z) })).filter((q) => q.d < (q.f.arena >= 0 ? 40 : 9)).sort((a, b) => a.d - b.d);
    const one = all.find((q) => q.f.k !== 'c') ?? all[0];
    if (one) {
      const { f, d } = one, r = KIND[f.k].r; go(f.x, f.z);
      const crowd = all.filter((q) => q.d < 4.5).length;
      if (d < 3.2 + r && f.st !== 'rise') { if (skill.pound && me.ground && (f.k === 'c' || crowd >= 3)) { m.plan = 'pound'; m.count = f.k === 'c' ? 3 : 1; m.aim = f; press('jump'); } else if (rng.chance(skill.hit)) press('hit'); }
      return keep();
    }
    // the way up
    const s = -me.z, n = way(w), roll = w.shots.find((p) => p.k === 'roll' && Math.hypot(p.x - me.x, p.z - me.z) < 5 && p.z < me.z);
    if (roll && rng.chance(skill.dodge)) press(Math.hypot(roll.x - me.x, roll.z - me.z) < 3.6 ? 'hit' : 'x');
    const q = n && s > n.s - 9 ? at(n.s, n.u ?? me.x - cx(n.s)) : at(s + 7, 0);
    if (n && s > n.s - 9) {
      const d = Math.hypot(q.x - me.x, q.z - me.z);
      if (n.do === 'walk') { if (me.ground) go(q.x, d < 1.2 ? q.z - 6 : q.z); else { const e = at(n.end + 1.5, 0); go(e.x, e.z); } }
      else if (d > 0.7 + late) go(q.x, q.z);
      else if (n.do === 'jump') { m.plan = 'leap'; m.raft = undefined; m.wait = 0; m.to = at(n.to.s, n.to.u + rng.range(-late, late)); press('jump'); go(m.to.x, m.to.z); }
      else if (n.do === 'raft') { const r = RAFTS[n.raft]; if (Math.abs(r.x + r.vx * 0.6 - me.x) < 2.2) { m.plan = 'leap'; m.raft = n.raft; m.wait = 0; m.to = { x: r.x, z: r.z }; press('jump'); go(r.x, r.z); } }
      else if (skill.pound) { m.plan = 'up'; m.fly = false; m.wall = LEDGES.find((l) => Math.abs(l.s - n.end) < 2); press('jump'); }
      else { press('jump'); go(q.x, q.z - 4); }
    } else go(q.x, q.z);
    m.move = out.move; return keep();
  };
}
export const bots = {
  able: mind({ late: 0, dodge: 0.9, hit: 1, pound: true }),
  /** A person new to it: slow to see, not quite where they meant. */
  clumsy: mind({ late: 0.35, dodge: 0.06, hit: 0.12, pound: true }),
  /** Good hands that never fall on the brush: no way over the first wall. */
  without: mind({ late: 0, dodge: 0.9, hit: 1, pound: false }),
  idle: () => ({}),
};
