// The race: six cars, each with a lamp that swings over it. Plain data in, plain data out.
import { COUNT, GAP, HEAD, LINE, LINEBEND, ROOM, WIDE, X, Z, heightAt, lineAt, place, turnOf, wrap } from './track.js';

export const LAPS = 3, LINE_AT = 34, GO = 3.2;               // the start line's sample; seconds of bells before the start
export const WHO = [                                         // you, then the others: name, the number of the house they left, how much of the grip they dare use, how good their car is, how often they swing the lamp
  { name: 'You', house: 17 }, { name: 'Vlasta', house: 4, good: 0.95, gas: 0.915, lamp: 1 }, { name: 'Otakar', house: 31, good: 0.92, gas: 0.885, lamp: 0.9 },
  { name: 'Zdena', house: 9, good: 0.88, gas: 0.86, lamp: 0.7 }, { name: 'Bohumil', house: 52, good: 0.8, gas: 0.8, lamp: 0.45 }, { name: 'Jarmila', house: 23, good: 0.74, gas: 0.75, lamp: 0.25 },
];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PULL = 16;

/** A thumb gets finer control round the middle; a key is all or nothing. */
const finely = (x, device) => (device === 'keys' ? x : Math.sign(x) * Math.abs(x) ** 1.4);

export function begin({ rng, options }) {
  const cars = WHO.map((who, k) => {
    const slot = k === 0 ? 5 : k - 1, i = wrap(LINE_AT - 5 - slot * 4), off = slot % 2 ? 2.6 : -2.6, c = Math.cos(HEAD[i]), s = Math.sin(HEAD[i]);
    return {
      x: X[i] + c * off, z: Z[i] + s * off, y: heightAt(i, 0), vx: 0, vz: 0, vy: 0, h: HEAD[i], spin: 0, steer: 0, speed: 0, side: 0, air: 0, rough: 0,
      i, off, run: -5 - slot * 4, lap: 0, laps: [], done: null, place: slot + 1, push: 0, bumped: 0, tune: 1, gas: 0, brake: 0,
      lamp: { a: rng.range(-0.2, 0.2), w: 0, held: false, for: 0, tired: false, wound: 0, inside: 0 },
      mem: { flick: 0, way: 0, lane: 0, late: 0 },
    };
  });
  return { cars, bells: 0, going: false, t: 0, first: null, over: false, good: 0, best: null, pace: options?.pace ?? 1 };
}

export function step(w, { seats, n, dt, t, say, end, options }) {
  w.t = t;
  const bells = Math.min(4, Math.floor((t - 0.4) / ((GO - 0.4) / 3)) + 1);
  if (bells > w.bells) { w.bells = bells; say('bell', { last: bells === 4, n: 4 - bells }); if (bells === 4) w.going = true; }
  const seat = seats[0], me = w.cars[0], auto = seat.device === 'touch';
  w.cars.forEach((c, k) => {
    let want;
    if (k === 0 && c.done === null) want = { steer: finely(seat.stick('steer').x, seat.device), gas: auto && !seat.down('brake') ? 1 : seat.value('gas'), brake: seat.value('brake'), hold: seat.down('hold') };
    else if (k === 0) want = mind(c, w, n, dt, k, 0.9, c.mem);
    else {                                                  // the others: a little keener when you're ahead, a little easier when you're behind
      const who = WHO[k], near = 1 + clamp((me.run - c.run) * GAP / 160, -1, 1) * 0.035;
      want = mind(c, w, n, dt, k, who.good * n.rivals * w.pace * near, c.mem, ((Math.floor(c.i / 40) * 7 + k * 3 + c.lap * 5) % 10) / 10 < who.lamp || c.lamp.held);
      c.tune = Math.min(1.02, who.gas * n.rivals * w.pace * near);
    }
    if (!w.going) { want = { steer: want.steer, gas: 0, brake: 0, hold: want.hold }; }
    if (c.done !== null) want.gas *= 0.55;
    drive(c, want, n, dt, k, say, w);
  });
  meet(w, n, say);
  // who is where
  const order = w.cars.map((c, k) => k).sort((a, b) => (w.cars[a].done ?? 1e9) - (w.cars[b].done ?? 1e9) || w.cars[b].run + w.cars[b].part - w.cars[a].run - w.cars[a].part);
  order.forEach((k, p) => { const c = w.cars[k]; if (c.place !== p + 1 && k === 0 && w.going && t > GO + 2 && c.done === null) say(p + 1 < c.place ? 'passed' : 'lost', { place: p + 1 }); c.place = p + 1; });
  w.cars.forEach((c, k) => {
    const lap = Math.floor(c.run / COUNT) + 1;
    if (lap > c.lap && c.done === null) {
      if (lap > 1) { const was = c.laps.reduce((s, v) => s + v, 0), took = t - GO - was; c.laps.push(took); }
      c.lap = lap;
      if (lap > LAPS) { c.done = t - GO; w.first ??= t; say('finish', { car: k, place: c.place, x: c.x, z: c.z }); }
      else if (k === 0 && lap > 1) say('lap', { lap, took: c.laps.at(-1), last: lap === LAPS });
    }
  });
  if (!w.over && (me.done !== null || (w.first !== null && t - w.first > 45))) {
    w.over = true;
    const time = me.done, place = me.place;
    end({ won: place === 1, place, time, best: me.laps.length ? Math.min(...me.laps) : null, holds: w.good, score: Math.round((7 - place) * 100 + Math.max(0, 260 - (time ?? 260)) * 2),
      order: order.map((k) => ({ who: k, time: w.cars[k].done, behind: w.cars[k].done === null ? Math.max(0, (LAPS * COUNT - w.cars[k].run) * GAP / 26) : 0 })) });
  }
}

/** One car for one step. want: { steer, gas, brake, hold } */
export function drive(c, want, n, dt, k, say, w) {
  const L = c.lamp, lean = Math.sin(L.a), ox = c.vx, oz = c.vz;
  let s = Math.sin(c.h), q = Math.cos(c.h), ahead = c.vx * s - c.vz * q;
  const flying = c.air > 0.07, edge = WIDE[c.i] / 2, over = Math.abs(c.off) - edge;
  c.rough += ((over > 0.2 ? Math.min(1, over / 1.5 + 0.35) : 0) - c.rough) * Math.min(1, 12 * dt);
  // the lamp's weight: on the inside of the bend it holds the car down, on the outside it drags it wide
  const way = Math.sign(c.spin), firm = Math.min(1, Math.abs(c.spin) * Math.abs(ahead) / 7), inside = lean * way * firm;
  L.inside = inside;
  const help = 1 + (inside > 0 ? n.inside : n.outside) * inside, grip = flying ? 0 : n.grip * help * (1 - c.rough * (1 - n.mud));
  const was = c.steer; c.steer += clamp(clamp(want.steer, -1, 1) - c.steer, -n.sure * dt, n.sure * dt);
  // a quick turn of the wheel flicks the lamp the other way; letting the wheel come back doesn't
  if (!L.held && Math.abs(c.steer) > Math.abs(was)) L.w -= (c.steer - was) * n.kick * Math.min(1, Math.abs(ahead) / 10);
  const speed = Math.abs(ahead), most = Math.min(2.1, n.turn / Math.max(1, speed)) * Math.min(1, speed / 4.5) * (1 + 0.5 * (help - 1)) * Math.sign(ahead || 1);
  const slip = c.side / Math.max(6, speed), target = c.steer * most + slip * 1.7 + lean * n.pull * Math.min(1, speed / 9);
  c.spin += flying ? -c.spin * Math.min(1, 5 * dt) : (target - c.spin) * Math.min(1, n.sure * dt);
  c.h = turnOf(0, c.h + c.spin * dt);
  // engine, brakes, mud, and the throw
  const gas = clamp(want.gas, 0, 1), brake = clamp(want.brake, 0, 1); c.gas = gas; c.brake = brake;
  const top = n.top * (0.4 + 0.6 * c.tune);
  let more = 0;
  if (!flying) {
    more += n.power * c.tune * gas * (1 - ahead / top);
    if (ahead > top) more -= (ahead - top) * 0.5;
    if (brake) more -= ahead > 0.5 ? n.brake * brake : ahead > -7 ? n.power * 0.6 * brake : 0;
    more -= Math.sign(ahead) * (gas ? 0.2 : 1.6) + ahead * c.rough * 0.5;
  }
  if (c.push > 0) { more += n.fling * c.tune * c.push; c.push = Math.max(0, c.push - dt * 1.5); }
  c.vx += s * more * dt; c.vz -= q * more * dt;
  // tyres can only undo so much sideways speed in a second: the rest is the slide
  s = Math.sin(c.h); q = Math.cos(c.h); ahead = c.vx * s - c.vz * q;
  let side = c.vx * q + c.vz * s; side -= clamp(side, -grip * dt, grip * dt);
  c.vx = s * ahead + q * side; c.vz = -q * ahead + s * side; c.side = side;
  if (!want.gas && Math.hypot(c.vx, c.vz) < 0.15) { c.vx = c.vz = 0; }
  c.x += c.vx * dt; c.z += c.vz * dt; c.speed = Math.hypot(c.vx, c.vz);
  // the lamp hangs from the car, so what the car does sideways, the lamp does the other way
  const sideways = clamp(((c.vx - ox) * q + (c.vz - oz) * s) / dt, -34, 34);
  if (want.hold && !L.held && !L.tired) { L.held = true; L.for = 0; L.wound = 0; L.w = 0; say('catch', { car: k, lean, x: c.x, z: c.z }); }
  if (!want.hold) L.tired = false;
  if (L.held) {
    L.for += dt;
    if (inside > 0.3) L.wound = Math.min(1, L.wound + dt * n.wind * inside * Math.min(1.3, Math.abs(sideways) / n.grip));
    if (!want.hold || L.for > n.arm) {
      if (want.hold) { L.tired = true; say('slip', { car: k }); }
      L.held = false;
      if (L.wound > 0.12) { c.push = Math.max(c.push, L.wound); if (k === 0 && L.wound > 0.3) w.good++; say('throw', { car: k, power: L.wound, x: c.x, z: c.z }); }
      L.wound = 0;
    }
  } else {
    const down = flying ? 0.25 : 1;                          // over the bridge it weighs nothing
    L.w += (-n.hang * down * Math.sin(L.a) - (sideways / n.chain) * Math.cos(L.a) - n.damp * L.w) * dt;
    L.a += L.w * dt;
    if (Math.abs(L.a) > 1.25) { L.a = Math.sign(L.a) * 1.25; if (Math.abs(L.w) > 1.5) say('rattle', { car: k }); L.w *= -0.25; }
  }
  // the road under it
  const at = place(c.x, c.z, c.i), moved = turnBack(at.i - c.i); c.run += moved; c.i = at.i; c.off = at.off; c.part = at.along / GAP;
  const lim = WIDE[c.i] / 2 + ROOM[c.i] - 1, h = HEAD[c.i];
  if (Math.abs(c.off) > lim) {
    const to = -Math.sign(c.off), nx = Math.cos(h) * to, nz = Math.sin(h) * to, deep = Math.abs(c.off) - lim, into = -(c.vx * nx + c.vz * nz);
    c.x += nx * deep; c.z += nz * deep; c.off = -to * lim;
    if (into > 0) { c.vx += nx * into * 1.35; c.vz += nz * into * 1.35; const keep = 1 - Math.min(0.35, into * 0.02); c.vx *= keep; c.vz *= keep; if (into > 1.5 && c.bumped <= 0) { c.bumped = 0.35; say('wall', { car: k, power: Math.min(1, into / 12), i: c.i, way: -to, x: c.x, z: c.z }); }
      c.h = turnOf(0, c.h + clamp(turnOf(c.h, Math.abs(turnOf(c.h, h)) < 1.7 ? h : h + Math.PI), -1, 1) * 0.12); }
  }
  c.bumped = Math.max(0, c.bumped - dt);
  const floor = heightAt(c.i, at.along) - c.rough * 0.12, fall = c.vy - PULL * dt;
  if (c.y + fall * dt > floor + (c.air ? 0 : 0.02) && w.going) { c.air += dt; c.vy = fall; c.y += fall * dt; }
  else { if (c.air > 0.16) { say('land', { car: k, power: Math.min(1, -c.vy / 7), x: c.x, z: c.z }); L.w += (L.a >= 0 ? 1 : -1) * -c.vy * 0.12; } c.vy = clamp((floor - c.y) / dt, -9, 9); c.y = floor; c.air = 0; }
}
const turnBack = (d) => (d > COUNT / 2 ? d - COUNT : d < -COUNT / 2 ? d + COUNT : d);

/** Cars touch, and lamps hit cars. */
function meet(w, n, say) {
  const C = w.cars;
  for (let a = 0; a < C.length; a++) for (let b = a + 1; b < C.length; b++) {
    const p = C[a], q = C[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
    if (d > 6 || Math.abs(p.y - q.y) > 2) continue;
    if (d < 2.35 && d > 1e-6) {
      const nx = dx / d, nz = dz / d, gap = (2.35 - d) / 2, into = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz;
      p.x -= nx * gap; p.z -= nz * gap; q.x += nx * gap; q.z += nz * gap;
      if (into > 0) { const j = into * 0.68; p.vx -= nx * j; p.vz -= nz * j; q.vx += nx * j; q.vz += nz * j; if (into > 1.2 && p.bumped <= 0) { p.bumped = 0.3; say('bump', { car: a, other: b, power: Math.min(1, into / 9), x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }); } }
    }
    for (const [u, v, k, o] of [[p, q, a, b], [q, p, b, a]]) {
      const L = u.lamp, out = Math.sin(L.a) * n.chain; if (Math.abs(L.a) < 0.62 || u.bumped > 0) continue;
      const bx = u.x + Math.cos(u.h) * out, bz = u.z + Math.sin(u.h) * out;
      if (Math.hypot(bx - v.x, bz - v.z) < 1.25) { const hit = Math.sign(L.a) * 3.6; v.vx += Math.cos(u.h) * hit; v.vz += Math.sin(u.h) * hit; L.w = -Math.sign(L.a) * 2.4; L.held = false; L.wound = 0; u.bumped = 0.6; say('clang', { car: k, other: o, x: bx, z: bz }); }
    }
  }
}

/** Drives along the quick line, swings the lamp in before a bend, holds it, lets go. `lamp: false` leaves the lamp alone. */
export function mind(c, w, n, dt, k, good = 1, mem, lamp = true) {
  const v = Math.max(4, c.speed), G = n.grip * good, at = c.i;
  // room for others: keep to the side of a slower car ahead
  let lane = 0;
  for (const o of w.cars) { if (o === c) continue; const gap = turnBack(o.i - at) * GAP; if (gap > 1 && gap < 7 + (v - o.speed) * 1.4 && Math.abs(o.off - c.off) < 2.6) lane = (c.off >= o.off ? 1 : -1) * 2.8; }
  // the next bend that asks for more than the tyres have
  const L = c.lamp, thr = 0.72 * G / (v * v); let way = 0, when = 9;
  for (let d = 0; d * GAP < v * 2; d++) { const b = LINEBEND[wrap(at + d)]; if (Math.abs(b) > thr) { way = Math.sign(b); when = d * GAP / v; break; } }
  const lean = L.a * way, set = lamp && lean > 0.5 && L.w * way > -1.5;
  if (lamp && way && !L.held && lean < 0.5 && when > 0.55 && lane === 0) lane = way * 2.4;     // come at it from the middle, to have room to swing away
  mem.lane += (lane - mem.lane) * Math.min(1, 3 * dt);
  const far = 6.5 + v * 0.4, j = wrap(at + Math.round(far / GAP)), [lx, lz] = lineAt(j), lim = WIDE[j] / 2 - 1.4, shift = clamp(LINE[j] + mem.lane, -lim, lim) - LINE[j];
  const tx = lx + Math.cos(HEAD[j]) * shift - c.x, tz = lz + Math.sin(HEAD[j]) * shift - c.z, err = turnOf(c.h, Math.atan2(tx, -tz)), bow = 2 * Math.sin(err) / Math.max(3, Math.hypot(tx, tz));
  let steer = clamp(bow * v * 1.12 / Math.min(2.1, n.turn / v), -1, 1);
  let allow = 99;
  const has = G * (c.rough > 0.3 ? 0.6 : 1) * (set ? 1 + n.inside * 0.72 : 1 - n.outside * 0.7);
  for (let d = 0; d < 48; d += 2) { const b = Math.abs(LINEBEND[wrap(at + d)]); allow = Math.min(allow, Math.sqrt(has / Math.max(b, 1e-4) + 2 * n.brake * 0.6 * d * GAP)); }
  let hold = false;
  if (lamp) {
    if (L.held) {
      const soon = LINEBEND[wrap(at + Math.round(v * 0.25 / GAP))] * Math.sign(L.a);
      hold = L.for < n.arm * 0.95 && (soon > thr * 0.5 || (way === Math.sign(L.a) && when < 0.5));
    } else if (way && when < 0.5 && lean > 0.62 && L.w * way < 1.2) hold = true;
    else if (way && when > 0.25 && when < 0.6 && lean < 0.3 && mem.flick <= 0 && c.rough < 0.1 && c.off * way > -(WIDE[at] / 2 - 2.6)) { mem.flick = 0.15; mem.way = -way; }
    if (mem.flick > 0) { mem.flick -= dt; steer = mem.way; }
    else if (way && !L.held && !hold && lean > 0.1 && L.w * way > 0.3 && when > 0.08) steer = clamp(steer * way, -1, 0.2) * way;     // wait for it to come across
  }
  const more = c.speed - allow;
  return { steer, gas: more > 0 ? 0 : 1, brake: more > 0.8 ? clamp(more / 5, 0.15, 1) : 0, hold };
}

// Players made of code, on the same four actions as a person.
const press = (m) => ({ steer: [m.steer, 0], gas: m.gas, brake: m.brake, hold: m.hold ? 1 : 0 });
const fresh = (memory) => (memory.m ??= { flick: 0, way: 0, lane: 0, late: 0 });
export const bots = {
  able: (w, me, { n, memory, ctx }) => press(mind(w.cars[me], w, n, ctx.dt, me, 0.985, fresh(memory))),
  /** A person new to it: a fifth of a second behind, a shaky hand, brakes too much, holds the lamp when they remember to. */
  clumsy: (w, me, { n, memory, ctx, rng }) => {
    const m = mind(w.cars[me], w, n, ctx.dt, me, 0.84, fresh(memory)), q = (memory.q ??= []);
    memory.shake = (memory.shake ?? 0) * 0.97 + rng.range(-1, 1) * 0.045;
    if (m.hold && !memory.was) memory.sees = rng.chance(0.6); memory.was = m.hold;
    q.push(press({ ...m, steer: clamp(m.steer * 1.15 + memory.shake, -1, 1), hold: m.hold && memory.sees }));
    return q.length > 11 ? q.shift() : { gas: 1 };
  },
  /** Drives as well as the able one and never touches the lamp. */
  without: (w, me, { n, memory, ctx }) => press(mind(w.cars[me], w, n, ctx.dt, me, 0.985, fresh(memory), false)),
  idle: () => ({}),
};
