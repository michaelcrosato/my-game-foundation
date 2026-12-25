// The rules: plain data in, plain data out. No page, no pictures, no clock.
import { newWalker, walk, byCamera, WALK } from '../../shelf/walker.js';
import { ground, floorAt, SOLIDS, GATES, GAPS, VENTS, JETS, jetOn, ARENAS, BOSS, SAFE, LOOSE, BUCKETS, DUCKS, at, cx, heading, pathH, pathW, areaAt, setRafts, AREAS, SEA } from './place.js';
import { stepTubb, newTubb, tubbTargets, hurtTubb, TUBB } from './tubb-rules.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
// m a lump that leaps, h one with a bucket on its head that charges, f one that floats in a bubble, s a spitter, c a Clod, b a bucket
export const KIND = { m: { r: 0.62, hp: 1 }, h: { r: 0.7, hp: 1 }, f: { r: 0.85, hp: 1 }, s: { r: 0.8, hp: 1 }, c: { r: 1.55, hp: 4 }, b: { r: 0.5, hp: 1 } };
export const HOVER = 2.75, SMALL = 'mshcf';
export const FACE = (x, z) => Math.atan2(x, -z);           // 0 looks along -z

export function begin({ rng, options }) {
  const from = AREAS[options.from ?? 0] ?? AREAS[0], s = from.s, p = at(s, 0), full = options.boiling ? 3 : 5;
  setRafts(0);
  const w = {
    t: 0, clock: 0, stop: 0, slow: 0, boiling: !!options.boiling, from: options.from ?? 0, nextId: 1,
    me: { ...newWalker(p.x, p.z, floorAt(p.x, p.z)), hp: full, full, inv: 0, st: 'free', stT: 0, swing: 0, swingT: 0, combo: 0, level: 0, bounce: 0, peak: 0, wantHit: 0, wantJump: 0, wantDash: 0, dashCool: 0, airDash: true, stun: 0, clamber: 0, run: 0, act: 0 },
    cam: { yaw: heading(s), pitch: 0.12, still: 9 },
    foes: [], shots: [], rings: [], ducks: DUCKS.map(() => false),
    fights: ARENAS.map((a) => ({ st: a.s < s ? 2 : 0, wave: 0, wait: 0, t: 0 })), groups: LOOSE.map((l) => l.s < s), boss: null,
    safe: s, far: s, area: options.from ?? 0, dunks: 0, pops: 0, chain: 0, chainT: 0, best: 0, bowl: {}, rollT: 1, hints: { hit: 0, bounce: 0, dash: 0, big: 0, burst: 0, pail: 0 }, won: 0,
  };
  for (const b of BUCKETS) { if (b.s < s) continue; const q = at(b.s, b.u); w.foes.push(foe(w, 'b', q.x, q.z, rng)); }
  return w;
}
function foe(w, k, x, z, rng, more = {}) { return { id: w.nextId++, k, x, z, y: floorAt(x, z, ground(x, z) + 1, 0) + (k === 'f' ? 0.4 : 0), vx: 0, vy: 0, vz: 0, face: rng() * TAU, st: k === 'b' ? 'still' : 'rise', t: 0, hp: KIND[k].hp, arena: -1, pace: 0.85 + rng() * 0.35, hit: 0, act: 0, ...more }; }

export function step(w, ctx) {
  const { seats, n, dt, rng, say, end } = ctx, seat = seats[0], me = w.me;
  // a press is kept for a moment, so that one a little early still counts
  me.wantHit = seat.pressed('hit') ? 0.2 : Math.max(0, me.wantHit - dt);
  me.wantJump = seat.pressed('jump') ? 0.16 : Math.max(0, me.wantJump - dt);
  me.wantDash = seat.pressed('dash') ? 0.16 : Math.max(0, me.wantDash - dt);
  look(w, seat, dt);
  if (w.stop > 0) { w.stop -= dt; return; }                // the held breath of a good hit
  w.t += dt; if (!w.won) w.clock += dt;
  setRafts(w.t);
  const solids = [...SOLIDS, ...GATES.map((g) => (w.fights[g.arena].st === 2 ? { ...g, x: 9999 } : g))];
  player(w, seat, solids, ctx);
  progress(w, ctx);
  foes(w, ctx);
  shots(w, ctx);
  if (w.boss) stepTubb(w, ctx, { foe: (k, x, z, more) => { const f = foe(w, k, x, z, rng, more); w.foes.push(f); return f; }, hurt: (p, by) => hurt(w, p, by, ctx) });
  for (const r of w.rings) { r.r += r.v * dt; if (!me.inv && !r.hit && Math.abs(Math.hypot(me.x - r.x, me.z - r.z) - r.r) < 0.6 && me.y < r.y + 0.75) { r.hit = true; hurt(w, r, 'ring', ctx); } }
  w.rings = w.rings.filter((r) => r.r < r.most);
  if (w.chain && (w.chainT -= dt) <= 0) { w.chain = 0; say('chainEnd'); }
  if (w.won) { w.won += dt; if (w.won > 0.4 && !w.told) { w.told = true; const ducks = w.ducks.filter(Boolean).length; end({ won: true, clock: w.clock, ducks, dunks: w.dunks, best: w.best, from: w.from, boiling: w.boiling, score: 1000 + ducks * 50 + Math.max(0, 600 - Math.round(w.clock)) - w.dunks * 20 }); } }
}

// ---- looking ----
function look(w, seat, dt) {
  const c = w.cam, l = seat.look('look'), me = w.me, st = seat.stick('move');
  if (l.x || l.y) { c.yaw += l.x; c.pitch = clamp(c.pitch - l.y, -0.5, 1.05); c.still = 0; return; }
  c.still += dt;
  if (c.still < (seat.device === 'keys' ? 1.6 : 0.9)) return;
  // left alone, it turns to the way ahead: faster the more you run, not at all when you run back
  let to = heading(clamp(-me.z, 0, 384)), rate = st.len > 0.1 ? (st.y < 0.35 ? 1.5 : 0.15) : 0.25;
  if (w.boss) { to = FACE(TUBB.x - me.x, -444 - me.z); rate = 1.3; }
  c.yaw += clamp(turn(c.yaw, to) * 2.2, -rate, rate) * dt;
  c.pitch += (0.12 - c.pitch) * Math.min(1, dt * 0.8);
}

// ---- you ----
/** The ground as feet feel it: the stone edges of a stream are flat, though the bank under them falls away. */
const underfoot = (x, z) => { const s = -z, h = ground(x, z), g = GAPS.find((q) => (s >= q.b && s < q.b + 1.7) || (s <= q.a && s > q.a - 1.7)); return g && Math.abs(x - cx(s)) < pathW(s) + 2 ? Math.max(h, s >= g.b ? pathH(g.b + 1) : pathH(g.a - 1)) : h; };
function player(w, seat, solids, ctx) {
  const { n, dt, say } = ctx, me = w.me, st = seat.stick('move'), dir = byCamera(st, w.cam.yaw);
  me.inv = Math.max(0, me.inv - dt); me.stun = Math.max(0, me.stun - dt); me.dashCool = Math.max(0, me.dashCool - dt); me.clamber = Math.max(0, me.clamber - dt); me.stT += dt; me.run = st.len;
  if (me.st === 'gone') { if (me.stT > 0.5) comeBack(w, ctx); return; }
  const s = -me.z, was = { ground: me.ground, vy: me.vy };
  let want = { x: dir.x, z: dir.z, jump: false }, num = { ...WALK, speed: n.speed, go: 70, stop: 62, air: 0.62, jump: n.jump, fall: me.vy > 0 ? n.gravity : n.gravity * 1.25, late: 0.12, early: 0.05, r: 0.42, tall: 1.8, step: 0.5, steep: 1.5 };
  // hold the hit and the brush keeps bouncing by itself, higher each time
  if (!seat.down('hit')) me.pogo = false;
  if (me.pogo && me.st === 'free' && !me.ground && !me.stun && me.vy < 1.5 && me.y - floorAt(me.x, me.z, me.y) > 0.9) me.wantHit = 0.1;
  if (me.st === 'free' && !me.stun) {
    if (me.wantDash && !me.dashCool && (me.ground || me.airDash)) {
      const d = st.len > 0.15 ? FACE(dir.x, dir.z) : me.face;
      me.st = 'dash'; me.stT = 0; me.face = d; me.wantDash = 0; me.airDash = me.ground; me.inv = Math.max(me.inv, 0.26); me.swing = 0; if (!me.ground) me.vy = Math.max(me.vy, 2.5); w.hints.dash++; say('dash', { x: me.x, y: me.y, z: me.z });
    } else if (me.wantHit && !me.pogo && leapAt(w, dir, st.len, ctx)) {
      // up at a bubble
    } else if (me.wantHit && !me.ground && me.y - floorAt(me.x, me.z, me.y) > 0.7) {
      me.st = 'slam'; me.stT = 0; me.wantHit = 0; me.swing = 0; me.vy = 3.2; me.peak = me.y; aimSlam(w, dir, st.len); say('dive', { x: me.x, y: me.y, z: me.z });
    } else if (me.wantHit && (!me.swing || me.swingT > (me.swing === 3 ? 0.36 : 0.2))) startSwing(w, dir, st.len, seat, ctx);
    if (me.wantJump && me.bounce > 0) bounce(w, ctx);
    else if (me.wantJump && me.st === 'free') { want.jump = true; }
    // the first stream is jumped for you if you run at it: nobody loses a bubble in the first ten seconds
    if (me.ground && !want.jump && st.len > 0.5) for (const g of seat.assist ? GAPS.slice(0, 2) : GAPS.slice(0, 1)) if ((s > g.a - 0.35 && s < g.a && dir.z < -0.5) || (s < g.b + 0.35 && s > g.b && dir.z > 0.5)) { want.jump = true; me.auto = true; }
    if (!seat.down('jump') && me.vy > 4 && !me.ground && me.cut) { me.vy *= 0.7; me.cut = false; }    // let go early: a smaller hop
  }
  if (me.st === 'dash') { const f = 1 - me.stT / 0.24; want = { x: 0, z: 0 }; me.vx = Math.sin(me.face) * (9 + 13 * f); me.vz = -Math.cos(me.face) * (9 + 13 * f); if (me.wantJump && was.ground) { want.jump = true; me.st = 'free'; } if (me.wantHit && me.stT > 0.08) { me.st = 'free'; } if (me.stT > 0.24) { me.st = 'free'; me.dashCool = 0.32; } num.stop = 0; num.go = 0; }
  if (me.st === 'slam') { want = { x: 0, z: 0 }; num.stop = 0; num.go = 0; if (me.stT > 0.07) { me.vy = Math.min(me.vy, -34); } if (me.wantJump) me.again = true; }
  if (me.st === 'leap') { want = { x: 0, z: 0 }; num.stop = 0; num.go = 0; leaping(w, ctx); }
  if (me.stun) { want = { x: 0, z: 0 }; num.stop = 12; }
  if (me.swing) { me.swingT += dt; const long = me.swing === 3 ? 0.46 : 0.3; if (me.swingT < 0.16) num.speed *= 0.75; swingHits(w, ctx); if (me.swingT > long) { me.swing = 0; me.comboT = 0.35; } } else if ((me.comboT = (me.comboT ?? 0) - dt) < 0) me.combo = 0;
  if (me.st !== 'slam' && me.ground) me.peak = me.y; else if (me.st !== 'slam') me.peak = Math.max(me.peak, me.y);
  const face = me.face, r = walk(me, want, underfoot, solids, dt, num);
  if (me.swing || me.st !== 'free') me.face = face; else if (st.len > 0.1) me.face = face + clamp(turn(face, FACE(dir.x, dir.z)), -14 * dt, 14 * dt);
  if (r.jumped) { me.cut = !me.auto; me.auto = false; me.wantJump = 0; me.level = 0; me.bounce = 0; say('jump', { x: me.x, y: me.y, z: me.z, level: 0 }); }
  if (!me.ground) me.late = Math.max(0, me.late);
  // hop up onto an edge you nearly reached
  if (!me.ground && me.st === 'free' && me.vy < 4 && !me.clamber && st.len > 0.3) {
    const px = me.x + dir.x * 0.75, pz = me.z + dir.z * 0.75, top = floorAt(px, pz, me.y + 0.9, 0);
    if (top - me.y > 0.35 && top - me.y < 1.3 && SOLIDS.some((o) => o.top === top)) { me.vy = Math.sqrt(2 * n.gravity * (top - me.y + 0.35)); me.clamber = 0.4; say('clamber', { x: me.x, y: me.y, z: me.z }); }
  }
  if (r.landed && me.st !== 'slam') { me.airDash = true; if (me.bounce <= 0) me.level = 0; say('land', { x: me.x, y: me.y, z: me.z, v: r.landed }); }
  if (me.ground) me.airDash = true;
  if (me.st === 'slam' && me.ground) landSlam(w, ctx, seat);
  if (me.bounce > 0) { me.bounce -= dt; if (me.again || seat.down('hit')) { me.wantJump = 0.1; me.again = false; if (seat.down('hit')) me.pogo = true; } if (me.wantJump && me.st === 'free') bounce(w, ctx); else if (me.hop && me.st === 'free') bounce(w, ctx, true); else if (me.bounce <= 0) { me.level = 0; } }
  // keep to the way: the banks are steep, and the bath is a ring
  if (w.boss) { const dx = me.x - BOSS.x, dz = me.z - BOSS.z, d = Math.hypot(dx, dz); if (d > BOSS.r) { me.x = BOSS.x + (dx / d) * BOSS.r; me.z = BOSS.z + (dz / d) * BOSS.r; } }
  else { const u = me.x - cx(-me.z), most = pathW(-me.z) + 1.2; if (u > most) { me.x = cx(-me.z) + most; if (me.vx > 0) me.vx = 0; } const wall = s > 250 && s < 345; if (wall && u < -most) { me.x = cx(-me.z) - most; if (me.vx < 0) me.vx = 0; } if (me.z > 11) me.z = 11; }
  // steam that throws you up
  if (me.ground && me.st !== 'gone') for (const v of VENTS) { const q = at(v.s, v.u); if (Math.hypot(me.x - q.x, me.z - q.z) < 1.5) { me.vy = v.v; me.ground = false; me.y += 0.05; me.late = 0; me.level = 2; me.airDash = true; me.st = 'free'; me.cut = false; say('vent', { x: q.x, y: me.y, z: q.z }); } }
  // blue fire
  if (!me.inv && s > 248 && s < 268) for (const j of JETS) if (jetOn(j, w.t) === 1) { const q = at(j.s, j.u); if (Math.hypot(me.x - q.x, me.z - q.z) < 1.25 && me.y < pathH(j.s) + 4.5) hurt(w, q, 'fire', ctx); }
  // into the water, or off the side
  const gap = GAPS.find((g) => s > g.a && s < g.b);
  // the brush skips off the water, once: the next time you go in
  if (me.ground) me.wet = false;
  if (me.st === 'slam' && !me.wet && !w.boss && me.y < (gap ? gap.y : SEA) + 0.5 && floorAt(me.x, me.z, me.y) < (gap ? gap.y : SEA) - 0.3) { me.wet = true; me.y = (gap ? gap.y : SEA) + 0.5; me.st = 'free'; me.stT = 0; me.pogo = false; say('skip', { x: me.x, y: me.y, z: me.z }); bounce(w, ctx); }
  if (me.y < SEA - 0.5 || (gap && me.y < gap.y - 0.4) || (!w.boss && me.y < pathH(clamp(s, -10, 500)) - 7)) { say('splash', { x: me.x, y: me.y, z: me.z }); me.hp--; dunk(w, ctx, me.hp <= 0); }
  DUCKS.forEach((d, i) => { if (!w.ducks[i] && Math.hypot(me.x - d.x, me.z - d.z) < 1.5 && Math.abs(me.y - d.y) < 1.6) { w.ducks[i] = true; say('duck', { x: d.x, y: d.y, z: d.z, n: w.ducks.filter(Boolean).length, i }); } });
}
function bounce(w, { n, say }, small = false) {
  const me = w.me; me.hop = false; if (!small) me.level = Math.min(3, me.level + 1); else me.level = Math.max(0, Math.min(2, me.level)); me.vy = n.jump * (small ? 1.05 : [1, 1.36, 1.68, 2][me.level]); me.ground = false; me.y += 0.02; me.late = 0; me.early = 0; me.bounce = 0; me.wantJump = 0; me.again = false; me.cut = false; me.peak = me.y; if (!small) w.hints.bounce++; if (me.level > 1) w.hints.big++; me.airDash = true;
  say('bounce', { x: me.x, y: me.y, z: me.z, level: small ? 0 : me.level });
}
/** Hit near a floating bubble: you leap up and burst it, and it throws you on. From the ground too, if nothing nearer is there to hit. */
function leapAt(w, dir, len, { say }) {
  const me = w.me, face = len > 0.2 ? FACE(dir.x, dir.z) : me.face; let b = null, sc = 1e9;
  for (const f of w.foes) {
    if (f.dead || f.st === 'ball') continue; const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz);
    if (f.k !== 'f') { if (me.ground && f.k !== 'b' && d < 3.6 && Math.abs(f.y - me.y) < 2) return false; continue; }
    const off = Math.abs(turn(face, FACE(dx, dz))), up = f.y + 0.6 - me.y; if (d > 6 || up > 6 || up < -3 || (off > 1.5 && d > 1.8)) continue; const v = d + off * 3; if (v < sc) { sc = v; b = f; }
  }
  if (!b) return false;
  me.st = 'leap'; me.stT = 0; me.prey = b.id; me.wantHit = 0; me.swing = 0; me.ground = false; me.y += 0.05; me.late = 0; me.inv = Math.max(me.inv, 0.4); me.face = FACE(b.x - me.x, b.z - me.z);
  say('leap', { x: me.x, y: me.y, z: me.z }); return true;
}
function leaping(w, ctx) {
  const me = w.me, f = w.foes.find((q) => q.id === me.prey && !q.dead && q.k === 'f' && q.st !== 'ball'), stop = () => { me.st = 'free'; me.stT = 0; };
  if (!f) { stop(); me.vy = Math.max(me.vy, 4); return; }
  const dx = f.x - me.x, dy = f.y - 0.5 - me.y, dz = f.z - me.z, d = Math.hypot(dx, dy, dz), v = Math.min(26, 13 + me.stT * 60);
  if (d > 1.15 && me.stT < 0.5) { me.vx = (dx / d) * v; me.vy = (dy / d) * v; me.vz = (dz / d) * v; return; }
  me.act = w.nextId++; f.act = me.act; w.hints.burst++; const a = me.face;
  ctx.say('burst', { x: f.x, y: f.y + 0.6, z: f.z }); launch(w, f, a, 26, ctx); f.vy = Math.min(f.vy, 3);
  stop(); me.vx *= 0.35; me.vz *= 0.35; me.vy = ctx.n.jump * 1.12; me.level = Math.max(1, me.level); me.cut = false; me.airDash = true; me.peak = me.y; w.stop = 0.07;
}
/** The best thing to hit in a direction: near, and near the middle of where you mean. */
function best(w, x, z, face, far, wide, skip = null, kinds = 'mshc') {
  let b = null, sc = 1e9;
  for (const f of w.foes) { if (f === skip || f.st === 'ball' || !kinds.includes(f.k)) continue; const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz), off = Math.abs(turn(face, FACE(dx, dz))); if (d > far || (off > wide && d > 1.2)) continue; const v = d + off * 5; if (v < sc) { sc = v; b = f; } }
  if (w.boss) for (const q of tubbTargets(w)) { const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) - q.r, off = Math.abs(turn(face, FACE(dx, dz))); if (d > far || off > wide) continue; const v = d + off * 5; if (v < sc) { sc = v; b = q; } }
  return b;
}
function startSwing(w, dir, len, seat, { say }) {
  const me = w.me; me.wantHit = 0; me.combo = (me.combo % 3) + 1; me.swing = me.combo; me.swingT = 0; me.act = w.nextId++; w.hints.hit++;
  let f = len > 0.2 ? FACE(dir.x, dir.z) : me.face;
  const t = best(w, me.x, me.z, f, seat.assist ? 7 : 5, 1.35, null, 'mshcb');
  if (t) { f = FACE(t.x - me.x, t.z - me.z); const d = Math.hypot(t.x - me.x, t.z - me.z) - (t.r ?? KIND[t.k].r); if (d > 1.2) { const v = Math.min(15, 6 + d * 2.2); me.vx = Math.sin(f) * v; me.vz = -Math.cos(f) * v; } }
  me.face = f; say('swing', { x: me.x, y: me.y, z: me.z, k: me.swing });
}
function swingHits(w, ctx) {
  const me = w.me, big = me.swing === 3, { say } = ctx;
  if (me.swingT < 0.045 || me.swingT > (big ? 0.3 : 0.18)) return;
  let hits = 0;
  for (const f of w.foes) {
    if (f.act === me.act || f.st === 'ball' || Math.abs(f.y - me.y) > 2.4) continue;
    const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz), r = KIND[f.k].r;
    if (d > (big ? 3.3 : 2.75) + r || (!big && d > 1 && Math.abs(turn(me.face, FACE(dx, dz))) > 1.6)) continue;
    f.act = me.act; hits++;
    if (f.k === 'c') { crack(w, f, big ? 0.7 : 0.34, me, ctx); continue; }
    if (f.k === 'h') { unpail(w, f, me.face, ctx); continue; }
    const near = Math.abs(turn(me.face, FACE(dx, dz))) < 1.2;
    launch(w, f, near ? me.face : FACE(dx, dz), big ? 27 : 23, ctx);
  }
  for (const p of w.shots) if (!p.mine && Math.hypot(p.x - me.x, p.z - me.z) < 3.6 && Math.abs(p.y - me.y - 1) < 2.8) { bat(w, p, ctx); hits++; }
  if (w.boss && me.hitBoss !== me.act) for (const q of tubbTargets(w)) if (q.near && Math.hypot(q.x - me.x, q.z - me.z) < 2.9 + q.r && me.y < q.y + 3) { me.hitBoss = me.act; hits++; hurtTubb(w, big ? 1.4 : 0.8, q, ctx); break; }
  if (hits) { w.stop = Math.max(w.stop, (big ? 0.085 : 0.055) + Math.min(3, hits - 1) * 0.012); }
}
/** The bucket goes flying, through whoever is in the way. The one under it stands there with its eyes going round. */
function unpail(w, f, face, ctx) {
  const b = foe(w, 'b', f.x, f.z, ctx.rng, { arena: f.arena, act: f.act }); b.y = f.y + 0.9; launch(w, b, face, 30, ctx); w.foes.push(b);
  f.k = 'm'; f.st = 'daze'; f.t = -0.35; f.hit = 0.25; f.vx = f.vz = 0; w.hints.pail++; ctx.say('clang', { x: f.x, y: f.y + 1, z: f.z });
}
/** Off it goes: rolled up, along `face`, bent a little toward the best thing in the way. */
function launch(w, f, face, speed, ctx, up = 0) {
  const g = 26, t = best(w, f.x, f.z, face, 26, 0.55, f, SMALL); if (f.k === 'f') f.k = 'm';
  let T = 0.5, ty = f.y;
  if (t) { const dx = t.x - f.x, dz = t.z - f.z, d = Math.hypot(dx, dz); face = FACE(dx, dz); T = Math.max(0.12, d / speed); ty = t.face ? t.y : t.y + 0.1; }
  f.vx = Math.sin(face) * speed; f.vz = -Math.cos(face) * speed; f.vy = up || (t ? (ty - f.y) / T + 0.5 * g * T : 6.5); f.vy = clamp(f.vy, 1.5, 26); f.y += 0.15;
  f.st = 'ball'; f.t = 0; f.hops = 0; f.act = f.act || w.me.act; f.aim = t?.id ?? 0;
  ctx.say('whack', { x: f.x, y: f.y, z: f.z, k: f.k, power: speed / 25 });
}
function pop(w, f, ctx, quiet = false) {
  f.dead = true;
  ctx.say('pop', { x: f.x, y: f.y, z: f.z, k: f.k, vx: f.vx, vz: f.vz });
  if (f.k === 'b' || quiet) return;
  w.pops++; w.chain++; w.chainT = 2.6; w.best = Math.max(w.best, w.chain);
  const c = (w.bowl[f.act] = (w.bowl[f.act] ?? 0) + 1);
  if (c >= 3) { ctx.say('strike', { x: f.x, y: f.y, z: f.z, n: c }); if (c === 3 && w.me.hp < w.me.full) { w.me.hp++; ctx.say('heal', { n: w.me.hp }); } }
}
/** A Clod: hard to dent. What falls from high up, or rolls into it fast, does. */
function crack(w, f, much, from, ctx) {
  if (f.st === 'rise') much *= 0.5;
  f.hp -= much; f.hit = 0.25; const a = FACE(f.x - from.x, f.z - from.z);
  f.vx = Math.sin(a) * (much > 0.9 ? 6 : 2); f.vz = -Math.cos(a) * (much > 0.9 ? 6 : 2);
  ctx.say('crack', { x: f.x, y: f.y, z: f.z, much, left: f.hp });
  if (f.hp <= 0) { f.act = w.me.act; launch(w, f, a, 22, ctx, 7); w.stop = Math.max(w.stop, 0.12); return; }
  if (much > 0.9) { f.st = 'daze'; f.t = 0; }
}
function aimSlam(w, dir, len) {
  const me = w.me, face = len > 0.2 ? FACE(dir.x, dir.z) : me.face, t = best(w, me.x, me.z, face, 6.5, 1.5), h = Math.max(0.5, me.y - floorAt(me.x, me.z, me.y)), T = 0.07 + h / 34;
  if (t) { const dx = t.x - me.x, dz = t.z - me.z, d = Math.hypot(dx, dz), k = Math.min(1, (T * 26) / Math.max(d, 0.1)); me.vx = (dx * k) / T; me.vz = (dz * k) / T; if (d > 0.3) me.face = FACE(dx, dz); } else { me.vx *= 0.45; me.vz *= 0.45; }
}
export const slamSize = (fall) => clamp(2.6 + 0.45 * fall, 2.6, 7.4);
function landSlam(w, ctx, seat) {
  const me = w.me, { say } = ctx, fall = Math.max(0, me.peak - me.y), R = slamSize(fall); me.act = w.nextId++;
  me.st = 'free'; me.stT = 0; me.bounce = 0.3; me.vx *= 0.3; me.vz *= 0.3; let hits = 0;
  say('slam', { x: me.x, y: me.y, z: me.z, r: R, fall, level: me.level });
  for (const f of w.foes) {
    if (f.st === 'ball' || Math.abs(f.y - me.y) > 3 || (f.k === 'f' && fall < 4)) continue;
    const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz); if (d > R + KIND[f.k].r) continue;
    hits++; f.act = me.act; if (f.k !== 'b' && d < KIND[f.k].r + 0.9) me.hop = true;      // what you land on throws you up again
    if (f.k === 'c') { crack(w, f, fall < 3 ? 1 : fall < 5.5 ? 2 : 3.2, me, ctx); continue; }
    if (d < 1.3) { pop(w, f, ctx); continue; }
    const a = FACE(dx, dz); launch(w, f, a, 13 + (R - d) * 1.6, ctx, 7 + (R - d) * 0.6);
  }
  for (const p of w.shots) if (!p.mine && Math.hypot(p.x - me.x, p.z - me.z) < R) { bat(w, p, ctx); hits++; }
  if (w.boss) for (const q of tubbTargets(w)) if (q.near && Math.hypot(q.x - me.x, q.z - me.z) < R * 0.7 + q.r) { hits++; me.hop = true; hurtTubb(w, fall < 3 ? 2 : fall < 5.5 ? 3 : 4.5, q, ctx); break; }
  w.stop = hits ? 0.065 + Math.min(0.06, fall * 0.008) : 0.02; void seat;
}
export function hurt(w, p, by, ctx) {
  const me = w.me; if (me.inv > 0 || me.st === 'gone' || w.won || (me.st === 'slam' && 'mhc'.includes(by))) return;      // coming down on the brush you win
  const a = FACE(me.x - p.x, me.z - p.z); me.hp--; me.inv = 1.4; me.stun = 0.28; me.st = 'free'; me.swing = 0; me.vx = Math.sin(a) * 9; me.vz = -Math.cos(a) * 9; me.vy = 6; me.ground = false; me.late = 0; me.level = 0; me.bounce = 0; me.pogo = false; me.hop = false; w.stop = 0.07; w.chain = 0;
  ctx.say('hurt', { x: me.x, y: me.y, z: me.z, by, hp: me.hp });
  if (me.hp <= 0) dunk(w, ctx, true);
}
function dunk(w, { say }, all) { const me = w.me; me.st = 'gone'; me.stT = 0; me.swing = 0; if (all) { me.hp = me.full; w.dunks++; me.fresh = true; } say('gone', { x: me.x, y: me.y, z: me.z, all }); }
function comeBack(w, { say }) {
  const me = w.me, q = w.boss ? { x: 0, z: BOSS.z + 13 } : at(w.safe, 0); Object.assign(me, { x: q.x, z: q.z, y: floorAt(q.x, q.z), vx: 0, vy: 0, vz: 0, ground: true, on: -1, st: 'free', stT: 0, inv: 1.6, stun: 0, level: 0, bounce: 0, pogo: false, hop: false, wet: false, face: w.boss ? 0 : heading(w.safe) });
  w.cam.yaw = me.face; w.cam.pitch = 0.12; w.cam.still = 9; w.shots = w.shots.filter((p) => p.mine); w.rings = [];
  if (w.boss && me.fresh) w.boss.hp = Math.min(TUBB.hp, w.boss.hp + 3);
  me.fresh = false;
  for (const f of w.foes) if (f.k !== 'b' && Math.hypot(f.x - me.x, f.z - me.z) < 5 && f.st !== 'ball') { f.st = 'daze'; f.t = 0; }
  say('back', { x: me.x, y: me.y, z: me.z });
}

// ---- the way up ----
function progress(w, ctx) {
  const { rng, say } = ctx, me = w.me, s = -me.z; if (me.st === 'gone') return;
  w.far = Math.max(w.far, s);
  if (me.ground) for (const q of SAFE) if (s >= q && s < q + 14 && q > w.safe) w.safe = q;
  const a = areaAt(s); if (a > w.area) { w.area = a; say('area', { n: a, title: AREAS[a].name }); }
  LOOSE.forEach((l, i) => { if (!w.groups[i] && s > l.s - 15 && ARENAS.every((a, j) => a.gate > l.s || w.fights[j].st === 2) && me.y > pathH(l.s) - 3) { w.groups[i] = true; [...l.k].forEach((k, j) => { const q = at(l.s + (j % 2) * 1.6, (j - (l.k.length - 1) / 2) * 2.4); w.foes.push(foe(w, k, q.x, q.z, rng, { home: l.s })); say('rise', { x: q.x, z: q.z, y: floorAt(q.x, q.z), k }); }); } });
  ARENAS.forEach((ar, i) => {
    const f = w.fights[i], c = at(ar.s, 0);
    if (f.st === 0 && Math.hypot(me.x - c.x, me.z - c.z) < ar.r * 0.92) { f.st = 1; f.wave = -1; f.wait = 0.15; w.safe = Math.max(w.safe, ar.s - ar.r * 0.8); say('fight', { i }); }
    if (f.st !== 1) return;
    f.t += ctx.dt;
    if (w.foes.some((e) => e.arena === i && e.k !== 'b')) return;
    if ((f.wait -= ctx.dt) > 0) return;
    f.wave++;
    if (f.wave >= ar.waves.length) { f.st = 2; me.hp = me.full; const q = at(ar.spring.s, ar.spring.u); say('spring', { i, x: q.x, z: q.z, y: floorAt(q.x, q.z) }); return; }
    f.wait = 0.5;
    const list = [...ar.waves[f.wave], ...(w.boiling ? 'mm' : '')], spin = rng() * TAU;
    list.forEach((k, j) => { let x, z, tries = 0; do { const g = spin + (j / list.length) * TAU + tries * 0.7, d = ar.r * (k === 's' ? 0.85 : 0.5 + rng() * 0.3); x = c.x + Math.sin(g) * d; z = c.z - Math.cos(g) * d; tries++; } while (tries < 9 && Math.hypot(x - me.x, z - me.z) < 5); w.foes.push(foe(w, k, x, z, rng, { arena: i })); say('rise', { x, z, y: floorAt(x, z), k }); });
  });
  if (!w.boss && s > 384) { w.boss = newTubb(w); me.hp = me.full; w.safe = 388; w.foes = w.foes.filter((f) => f.k === 'b'); say('boss'); }
  // lumps that roll down the last slope
  if (s > 336 && s < 378 && !w.boss) { w.rollT -= ctx.dt; if (w.rollT <= 0) { w.rollT = w.boiling ? 1.1 : 1.6; const u = clamp(me.x - cx(s), -4, 4) + rng.range(-2.5, 2.5), q = at(376, clamp(u, -4.5, 4.5)); w.shots.push({ id: w.nextId++, k: 'roll', x: q.x, z: q.z, y: floorAt(q.x, q.z) + 1.1, u: clamp(u, -4.5, 4.5), vx: 0, vy: 0, vz: 0, t: 0, mine: false }); say('roll', { x: q.x, z: q.z }); } }
}

// ---- the muck ----
function foes(w, ctx) {
  const { dt, rng, say } = ctx, me = w.me, fast = w.boiling ? 1.3 : 1; let busy = 0;
  for (const f of w.foes) if ((f.st === 'wind' && f.k !== 'f') || f.st === 'leap' || f.st === 'charge') busy++;
  for (const f of w.foes) {
    if (f.dead) continue;
    f.t += dt; f.hit = Math.max(0, f.hit - dt);
    const r = KIND[f.k].r, dx = me.x - f.x, dz = me.z - f.z, d = Math.hypot(dx, dz);
    if (f.st === 'ball') { roll(w, f, r, ctx); continue; }
    if (f.k === 'b') continue;
    const away = me.st === 'gone' || d > 34 || me.y < f.y - 3.5, to = FACE(dx, dz); let sp = 0, way = to;
    if (f.st === 'rise') { if (f.t > 0.55) { f.st = 'run'; f.t = rng() * 0.5; } }
    else if (f.st === 'daze') { if (f.t > (f.k === 'c' ? 1.1 : 0.8)) { f.st = 'run'; f.t = 0; } }
    else if (f.k === 'm') {
      if (f.st === 'run') { sp = away ? 0 : 5.4 * f.pace * fast; if (d < 3.1 && busy < 2 && f.t > 0.4 && me.y < f.y + 2.5 && !away) { f.st = 'wind'; f.t = 0; busy++; say('wind', { x: f.x, y: f.y, z: f.z, k: 'm' }); } else if (d < 2.6) { sp = 2.4; way = to + (f.id % 2 ? 1.9 : -1.9); } }
      else if (f.st === 'wind') { f.face = to; if (f.t > 0.5 / fast) { f.st = 'leap'; f.t = 0; f.vx = Math.sin(to) * 10; f.vz = -Math.cos(to) * 10; f.vy = 5.2; f.y += 0.05; f.bit = false; } }
      else if (f.st === 'leap') { f.x += f.vx * dt; f.z += f.vz * dt; f.vy -= 26 * dt; f.y += f.vy * dt; if (!f.bit && d < 1.15 && Math.abs(me.y - f.y) < 1.5) { f.bit = true; hurt(w, f, 'm', ctx); } if (f.t > 0.4) { f.st = 'rest'; f.t = 0; } }
      else if (f.st === 'rest') { if (f.t > 0.75) { f.st = 'run'; f.t = 0; } }
    } else if (f.k === 'h') {                              // head down, straight at you, and dizzy if it misses
      if (f.st === 'run') { sp = away ? 0 : d > 6.5 ? 4.6 * fast : d < 4 ? 2.2 : 0.6; if (d < 4) way = to + Math.PI; else f.face += clamp(turn(f.face, to), -6 * dt, 6 * dt); if (d < 9 && busy < 2 && f.t > 0.9 && !away && me.y < f.y + 3) { f.st = 'wind'; f.t = 0; busy++; say('wind', { x: f.x, y: f.y, z: f.z, k: 'h' }); } }
      else if (f.st === 'wind') { if (f.t < 0.45) f.face += clamp(turn(f.face, to), -9 * dt, 9 * dt); if (f.t > 0.7 / fast) { f.st = 'charge'; f.t = 0; f.bit = false; f.ox = f.x; f.oz = f.z; say('charge', { x: f.x, y: f.y, z: f.z }); } }
      else if (f.st === 'charge') { const v = 15 * dt, X = f.x + Math.sin(f.face) * v, Z = f.z - Math.cos(f.face) * v; f.x = X; f.z = Z; if (!f.bit && d < 1.35 && Math.abs(me.y - f.y) < 1.5) { f.bit = true; hurt(w, f, 'h', ctx); } keep(w, f); if (f.t > 0.75 || Math.hypot(f.x - X, f.z - Z) > 0.05) { f.st = 'daze'; f.t = f.t > 0.75 ? 0.1 : -0.5; if (f.t < 0) say('clang', { x: f.x, y: f.y + 1, z: f.z, soft: true }); } }
    } else if (f.k === 'f') {                              // over your head, and drops a lump when it's there
      f.face += clamp(turn(f.face, to), -4 * dt, 4 * dt); const up = floorAt(f.x, f.z, 1e9, 0) + HOVER + Math.sin(f.t * 2 + f.id) * 0.25; f.y += clamp(up - f.y, -6 * dt, 6 * dt);
      if (f.st === 'run') { f.idle = (f.idle ?? 0) + dt; sp = away || d < 1.2 ? 0 : 3.1 * fast; if (d < 2.6 && f.idle > 2.2 && !away) { f.st = 'wind'; f.t = 0; f.idle = 0; say('wind', { x: f.x, y: f.y, z: f.z, k: 'f' }); } }
      else if (f.st === 'wind' && f.t > 0.5) { f.st = 'run'; f.t = 0; const Y = floorAt(f.x, f.z, me.y + 1), T = Math.sqrt((2 * Math.max(0.5, f.y - Y)) / 12); w.shots.push({ id: w.nextId++, k: 'mud', from: f.id, x: f.x, y: f.y - 0.2, z: f.z, vx: 0, vz: 0, vy: 0, g: 12, t: 0, T, tx: f.x, ty: Y, tz: f.z, mine: false }); say('spit', { x: f.x, y: f.y - 0.8, z: f.z }); }
    } else if (f.k === 's') {
      f.face += clamp(turn(f.face, to), -4 * dt, 4 * dt);
      if (f.st === 'run') { if (d < 5) { sp = 2.6; way = to + Math.PI; } if (f.t > 1.5 / fast && !away && d < 26) { f.st = 'wind'; f.t = 0; say('wind', { x: f.x, y: f.y, z: f.z, k: 's' }); } }
      else if (f.st === 'wind' && f.t > 0.55) { f.st = 'run'; f.t = 0; const T = 1.05, X = me.x + me.vx * 0.45, Z = me.z + me.vz * 0.45, Y = floorAt(X, Z, me.y + 1); w.shots.push({ id: w.nextId++, k: 'mud', from: f.id, x: f.x, y: f.y + 1.2, z: f.z, vx: (X - f.x) / T, vz: (Z - f.z) / T, vy: (Y - f.y - 1.2) / T + 0.5 * 20 * T, g: 20, t: 0, T, tx: X, ty: Y, tz: Z, mine: false }); say('spit', { x: f.x, y: f.y, z: f.z }); }
    } else if (f.k === 'c') {
      if (f.st === 'run') { f.face += clamp(turn(f.face, to), -3 * dt, 3 * dt); sp = away || d < 2.6 ? 0 : 2.7 * fast; if (d < 4.6 && f.t > 1.1 && !away) { f.st = 'wind'; f.t = 0; say('wind', { x: f.x, y: f.y, z: f.z, k: 'c' }); } }
      else if (f.st === 'wind' && f.t > 0.8 / fast) { f.st = 'rest'; f.t = 0; w.rings.push({ x: f.x, y: f.y, z: f.z, r: 1.2, v: 9.5, most: 8.5 }); say('stomp', { x: f.x, y: f.y, z: f.z }); if (d < 2.6 && me.y < f.y + 1.4) hurt(w, f, 'c', ctx); }
      else if (f.st === 'rest' && f.t > 0.9) { f.st = 'run'; f.t = 0; }
      f.vx *= Math.exp(-6 * dt); f.vz *= Math.exp(-6 * dt); f.x += f.vx * dt; f.z += f.vz * dt;
    }
    if (sp) { f.x += Math.sin(way) * sp * dt; f.z -= Math.cos(way) * sp * dt; if (f.k === 'm') f.face += clamp(turn(f.face, way), -10 * dt, 10 * dt); }
    for (const o of w.foes) if (o !== f && !o.dead && o.st !== 'ball' && o.k !== 'b' && (o.k === 'f') === (f.k === 'f')) { const ax = f.x - o.x, az = f.z - o.z, a = Math.hypot(ax, az), m = r + KIND[o.k].r; if (a < m && a > 1e-4) { f.x += (ax / a) * (m - a) * 0.3; f.z += (az / a) * (m - a) * 0.3; } }
    keep(w, f);
    if (f.k === 'f') { /* it floats */ } else if (f.st !== 'leap') { const y = floorAt(f.x, f.z, f.y + 0.6, 0); f.y = Math.abs(y - f.y) < 0.8 ? y : f.y + clamp(y - f.y, -20 * dt, 20 * dt); } else f.y = Math.max(f.y, floorAt(f.x, f.z, f.y + 0.6, 0));
    if (f.home !== undefined && -me.z > f.home + 45) f.dead = true;             // left far behind
  }
  w.foes = w.foes.filter((f) => !f.dead);
}
const PERCH = SOLIDS.filter((o) => o.kind === 'perch');
function keep(w, f) {                                      // nobody walks out of a fight, or into the water, or through a post
  if (!w.boss) for (const o of PERCH) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || 0.01, m = o.r + KIND[f.k].r; if (d < m) { f.x = o.x + (dx / d) * m; f.z = o.z + (dz / d) * m; } }
  if (f.arena === 9) { const d = Math.hypot(f.x - BOSS.x, f.z - BOSS.z), m = BOSS.r - 1; if (d > m) { f.x = BOSS.x + ((f.x - BOSS.x) / d) * m; f.z = BOSS.z + ((f.z - BOSS.z) / d) * m; } return false; }
  if (f.arena >= 0) { const c = at(ARENAS[f.arena].s, 0), dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz), m = ARENAS[f.arena].r; if (d > m) { f.x = c.x + (dx / d) * m; f.z = c.z + (dz / d) * m; } }
  else if (f.home !== undefined) { const s = clamp(-f.z, f.home - 7, f.home + 6), g = GAPS.find((k) => s > k.a - 1.6 && s < k.b + 1.6), l = 0; f.z = -(g ? (f.home < g.a ? g.a - 1.6 : g.b + 1.6) : s) + l; }
  const s = -f.z, m = pathW(s) - 0.4; f.x = clamp(f.x, cx(s) - m, cx(s) + m); return false;
}
function roll(w, f, r, ctx) {
  const { dt, say } = ctx;
  f.vy -= 26 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
  for (const o of w.foes) {
    if (o === f || o.dead || o.st === 'ball' || Math.hypot(o.x - f.x, o.z - f.z) > r + KIND[o.k].r + 0.35 || Math.abs(o.y - f.y) > 1.9) continue;
    if (o.act === f.act && o.k === 'c') continue;
    o.act = f.act; const a = FACE(f.vx, f.vz) + clamp(turn(FACE(f.vx, f.vz), FACE(o.x - f.x, o.z - f.z)), -0.7, 0.7);
    if (o.k === 'h' && f.k !== 'b') w.hints.pail++;
    if (o.k === 'c') { crack(w, o, f.k === 'c' ? 3 : f.k === 'b' ? 0.6 : 1.6, f, ctx); pop(w, f, ctx); return; }
    launch(w, o, a, Math.max(15, Math.hypot(f.vx, f.vz) * 0.86), ctx, 5); f.vx *= 0.82; f.vz *= 0.82; w.stop = Math.max(w.stop, 0.03);
  }
  if (w.boss && f.k !== 'b') for (const q of tubbTargets(w)) if (Math.hypot(q.x - f.x, q.y - f.y, q.z - f.z) < q.r + r) { hurtTubb(w, q.face ? 2.4 : 1.2, q, ctx); pop(w, f, ctx); return; }
  const c = f.arena >= 0 && f.arena < 9 ? at(ARENAS[f.arena].s, 0) : null, y = floorAt(f.x, f.z, f.y + 0.6, 0);
  if ((c && Math.hypot(f.x - c.x, f.z - c.z) > ARENAS[f.arena].r + 9) || f.t > (f.aim < 0 ? 3 : 1.7)) { pop(w, f, ctx); return; }
  if (f.y < y) { f.y = y; if (y < pathH(-f.z) - 3 && f.y < 60 && !w.boss) { if (f.t > 0.4) { say('plop', { x: f.x, y, z: f.z }); pop(w, f, ctx); } return; } if (++f.hops > 2) { pop(w, f, ctx); return; } f.vy = Math.abs(f.vy) * 0.42 + 2; f.vx *= 0.8; f.vz *= 0.8; say('knock', { x: f.x, y: f.y, z: f.z }); }
}

// ---- things in the air ----
function bat(w, p, ctx) {                                  // back where it came from
  const me = w.me, from = w.foes.find((f) => f.id === p.from && f.st !== 'ball') ?? best(w, me.x, me.z, me.face, 30, 0.9);
  p.mine = true; p.t = 0; p.act = me.act; const T = 0.45, f = from ?? { x: me.x + Math.sin(me.face) * 16, z: me.z - Math.cos(me.face) * 16, y: me.y };
  p.g = 20; p.vx = (f.x - p.x) / T; p.vz = (f.z - p.z) / T; p.vy = (f.y + 0.6 - p.y) / T + 0.5 * 20 * T; p.T = T; p.k = p.k === 'roll' ? 'mud' : p.k; p.home = from?.id ?? 0;
  ctx.say('whack', { x: p.x, y: p.y, z: p.z, k: 'mud', power: 1 });
}
function shots(w, ctx) {
  const { dt, say } = ctx, me = w.me;
  for (const p of w.shots) {
    p.t += dt;
    if (p.k === 'roll') { const s = -p.z - 9.5 * dt; p.z = -s; p.x = cx(s) + p.u; p.y = pathH(s) + 1.05; if (Math.hypot(p.x - me.x, p.z - me.z) < 1.5 && me.y < p.y + 0.9) { hurt(w, { x: p.x, z: p.z - 1 }, 'roll', ctx); if (me.inv > 1.3) p.dead = true; } if (s < 338) p.dead = true; if (p.dead) say('splat', { x: p.x, y: p.y - 0.8, z: p.z }); continue; }
    p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.mine) {
      for (const f of w.foes) if (f.st !== 'ball' && f.k !== 'b' && Math.hypot(f.x - p.x, f.z - p.z) < KIND[f.k].r + 1 && Math.abs(f.y + 0.6 - p.y) < 2) { f.act = p.act; if (f.k === 'c') crack(w, f, 1.6, p, ctx); else launch(w, f, FACE(p.vx, p.vz), 18, ctx, 6); p.dead = true; break; }
      if (w.boss && !p.dead) for (const q of tubbTargets(w)) if (Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < q.r + 0.8) { hurtTubb(w, 2, q, ctx); p.dead = true; break; }
      if (p.t > 1.6) p.dead = true;
    } else if (p.y < floorAt(p.x, p.z, p.y + 1, 0) + 0.1 || p.t > 3) {
      p.dead = true; if (Math.hypot(p.x - me.x, p.z - me.z) < 1.6 && Math.abs(p.y - me.y) < 1.6) hurt(w, p, 'mud', ctx);
      if (p.brings && w.foes.filter((f) => f.arena === 9 && f.k !== 'b').length < 6) w.foes.push({ ...foe(w, 'm', p.x, p.z, ctx.rng), arena: 9 });
    }
    if (p.dead) say('splat', { x: p.x, y: p.y, z: p.z });
  }
  w.shots = w.shots.filter((p) => !p.dead);
}
