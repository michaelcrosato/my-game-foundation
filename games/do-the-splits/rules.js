// The rules. Two feet, a wind behind, and one law: what you squeeze between your feet spits you forward.
import { build, lie } from './course.js';

export const NAMES = ['You', 'Tonton', 'Jingjing', 'Makmak', 'Lenlen', 'Kringkring'];
const SHUT = 0.8, FOOT = 0.3, G = 21;                       // metres between the feet when shut; half a board; gravity
const clip = (v, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));
export const wide = (b) => b.gap / 2 + FOOT;                 // from the middle of a racer to its outer edge

export function begin({ rng, n, options, count }) {
  const course = build(rng, n.course), lanes = rng.shuffle([0, 1, 2, 3, 4, 5].slice(0, count));
  const mine = lanes.indexOf(2); [lanes[0], lanes[mine]] = [lanes[mine], lanes[0]];     // you start by the middle
  return {
    course, go: n.wait, clock: 0, first: 0, over: false,
    boats: Array.from({ length: count }, (_, i) => ({
      s: 0, d: (lanes[i] - 2.5) * 3.1, v: 0, u: 0, gap: SHUT, gv: 0, y: 0, vy: 0, wob: 0, safe: 0, run: 0, best: 0, hits: 0, bonks: 0,
      on: -1, foe: -1, threat: -1, wasWide: 0, late: 0, place: i + 1, done: 0, push: 0, shove: 0, touch: 0,
    })),
  };
}

export function step(w, { seats, n, dt, t, options, people, say, end }) {
  const { course, boats } = w;
  if (w.go > 0) {
    const was = Math.ceil(w.go / n.beat); w.go -= dt; const now = Math.ceil(w.go / n.beat);
    if (w.go <= 0) say('go'); else if (now !== was && now <= 3) say('count', { left: now });
  } else w.clock += dt;
  for (const p of course.things) {
    if (p.sway) p.d = p.at + Math.sin(t * p.pace + p.late) * p.sway;
    if (p.flat > 0) p.flat = Math.max(0, p.flat - dt);
  }
  w.first = Math.max(...boats.map((b) => b.s));
  boats.forEach((b, i) => move(w, b, i, seats[i], { n, dt, t, options, people, say }));
  meet(w, { n, dt, say });
  for (const b of boats) if (b.s >= course.long && !b.done) { b.done = w.clock; b.place = boats.filter((o) => o.done && o !== b).length + 1; say('home', { i: boats.indexOf(b), place: b.place }); }
  const racing = boats.filter((b) => !b.done).sort((a, b) => b.s - a.s), home = boats.length - racing.length;
  racing.forEach((b, i) => { b.place = home + i + 1; });
  const me = boats[0];
  if ((me.done || w.clock > 235) && !w.over) {
    w.over = true;
    const order = boats.map((b, i) => i).sort((a, b) => boats[a].place - boats[b].place), folds = order.at(-1);
    end({ won: me.place === 1 && !!me.done, winner: order[0], place: me.place, time: me.done || w.clock, run: me.best, hits: me.hits, order, folds, score: Math.round((7 - me.place) * 100 + 200 - (me.done || w.clock)) });
  }
}

function move(w, b, i, seat, { n, dt, t, options, people, say }) {
  const here = lie(w.course, b.s);
  let l = seat?.stick('left').x ?? 0, r = seat?.stick('right').x ?? 0;
  // both feet on one hand: that stick steers, and the button does the splits
  const single = options.feet === 'one' && i < people; if (single) l = r = clip(l + r);
  if (seat?.down('splits')) { l = clip(l - 1); r = clip(r + 1); }
  if (b.done || w.go > 0) { if (b.done) l = r = 0; }
  const turn = clip((l + r) * 0.5 * 1.15), apart = single && seat?.down('splits') ? 1 : clip((r - l) / 2);
  b.wob = Math.max(0, b.wob - dt); b.safe = Math.max(0, b.safe - dt); b.shove = Math.max(0, b.shove - dt); b.touch = Math.max(0, b.touch - dt);

  // the feet: a spring, quick to shut, a little slower to open
  const want = b.wob > 0.35 ? SHUT : apart > 0 ? SHUT + (n.wide - SHUT) * apart : SHUT + apart * 0.3;
  const stiff = want < b.gap ? n.shut : n.open; b.gv += ((want - b.gap) * stiff - b.gv * 2 * Math.sqrt(stiff) * 0.72) * dt; b.gap = Math.max(0.42, b.gap + b.gv * dt);
  const open = clip((b.gap - 1.2) / (n.wide - 1.2), 0, 1);
  if (open > 0.6 && b.wasWide <= 0) say('wide', { i }); b.wasWide = open > 0.4 ? 0.3 : Math.max(0, b.wasWide - dt);

  // the wind: it carries everybody, and shoves whoever is far behind
  if (w.go > 0) return;
  b.push = b.done ? 0 : clip((w.first - b.s - 15) / 110, 0, 1) * n.squall;
  const cruise = b.done ? 0 : (n.cruise + b.push) * (1 - open * n.drag);
  if (b.v < cruise) b.v += Math.min(cruise - b.v, n.pull * dt * (b.wob > 0.3 ? 0.4 : 1)); else b.v -= (b.v - cruise) * n.ease * (1 + open * 0.8 - (apart < -0.4 ? 0.12 : 0)) * dt + (b.done ? 9 * dt : 0);
  b.v = Math.max(0, b.v);

  // across: quick on its feet when they are shut
  const swing = here.bend * b.v * b.v * n.swing, to = turn * n.step * (1 - open * 0.5) * (b.wob > 0.35 ? 0.3 : 1) * Math.min(1, b.v / 12) - swing;
  if (b.y <= 0) b.u += clip(to - b.u, -n.quick * dt, n.quick * dt); else b.u += clip(to - b.u, -n.quick * 0.3 * dt, n.quick * 0.3 * dt);
  b.d += b.u * dt; b.s += (b.v / clip(1 - here.bend * b.d, 0.6, 1.5)) * dt;

  // up ramps, through the air, down
  const ramp = w.course.ramps.find((q) => b.s > q.s && b.s < q.s + q.long && Math.abs(b.d - q.d) < q.w / 2 + 0.3), floor = ramp ? ramp.h * ((b.s - ramp.s) / ramp.long) ** 1.4 : 0;
  if (ramp && b.y <= floor + 0.05) { b.y = floor; b.vy = b.v * ramp.h / ramp.long * 0.95; b.late = 1; }
  else if (b.y > 0 || b.vy > 0) { if (b.late === 1) { b.late = 2; say('jump', { i }); } b.vy -= G * dt; b.y += b.vy * dt; if (b.y <= 0) { b.y = 0; if (b.vy < -3) say('land', { i, hard: -b.vy }); b.vy = 0; b.late = 0; } }

  // the sides of the course are soft
  const room = here.half - wide(b);
  if (Math.abs(b.d) > room && !b.done) { const side = Math.sign(b.d), into = Math.abs(b.u); b.d = side * room; b.u = -side * Math.max(4, into * 0.75); if (into > 3 && !b.touch) { b.v *= 0.93; b.wob = Math.max(b.wob, 0.25); b.touch = 0.25; say('side', { i, side, hard: into }); } }
  if (b.y < 1.6) for (const q of w.course.walls) {
    if (q.s - b.s > 3 || b.s > q.s + q.long + 1) continue;
    const dd = b.d - q.d, deep = q.w / 2 + wide(b) - Math.abs(dd); if (deep <= 0) continue;
    if (b.s < q.s + 0.6 && deep > 0.55) bonk(b, i, say, n, dd >= 0 ? 1 : -1, 'wall');
    else { const side = dd >= 0 ? 1 : -1; b.d += side * deep; if (b.u * side < 3) { if (!b.touch) { say('side', { i, side: -side, hard: 5 }); b.touch = 0.3; b.v *= 0.95; } b.u = side * 4; } }
    if (b.s < q.s + 0.6) b.d += (dd >= 0 ? 1 : -1) * Math.min(deep, 14 * dt);
  }

  posts(w, b, i, apart, open, { n, dt, say, kind: options.learn && i < people && b.hits < 5 ? 0.2 : 0 });
}

/** What a foot does to a thing in the water: goes round it, runs into it, or squeezes it. */
function posts(w, b, i, apart, open, { n, dt, say, kind }) {     // `kind`: seconds more to be late in, for somebody's first few
  const T = w.course.things, inner = b.gap / 2 - FOOT;
  if (b.y > 1.9) { b.on = -1; return; }
  for (let k = 0; k < T.length; k++) {
    const p = T[k], ahead = p.s - b.s; if (ahead > 8) break; if (ahead < -p.long - 9 || (p.flat > 0 && b.on !== k)) continue;
    const dd = p.d - b.d;
    // the post draws open feet round it a little, so that nearly right is right
    if (open > 0.5 && ahead > 0 && Math.abs(dd) < 2.4) b.d += clip(dd, -1, 1) * n.draw * dt;
    if (b.on === k) {
      const gone = b.s - (p.s + p.long);                     // metres past its end
      if (inner <= p.r + 0.12 && b.gv < 0) { squeeze(w, b, i, k, gone, apart, { n, say, kind }); continue; }
      if (gone > b.v * (n.grace + kind)) { b.on = -1; say('missed', { i }); }
      continue;
    }
    const near = ahead < p.r + 1.1 && ahead > -p.long - 0.6;
    if (!near || b.safe > 1.6) continue;
    if (inner + n.slack > Math.abs(dd) + p.r && open > 0.3) { b.on = k; say('over', { i, k }); }
    else if (Math.abs(dd) < p.r + wide(b) - 0.12) { p.flat = 0.7; p.by = i; if (Math.abs(dd) > p.r + wide(b) - 0.5) { b.u -= Math.sign(dd || 1) * 5; b.v *= 0.93; say('brush', { i, k }); } else bonk(b, i, say, n, dd > 0 ? -1 : 1, 'post', k); }
  }
}

function squeeze(w, b, i, k, gone, apart, { n, say, kind }) {
  const p = w.course.things[k], off = Math.abs(gone - 0.5 - b.v * 0.035) / Math.max(12, b.v);     // seconds from the best moment: just as its end leaves your middle
  const good = clip(1.18 - off / (n.moment + kind * 0.8), p.long ? 0.2 : 0.35, 1), clean = good > 0.93;
  b.run++; b.best = Math.max(b.best, b.run); b.hits++; b.on = -1; b.wob = Math.min(b.wob, 0.1);
  const kick = n.kick * (p.r > 0.8 ? 1.35 : p.long ? 1.45 : 1) * good * (1 + Math.min(b.run - 1, 8) * n.chain) * (apart < -0.3 ? 1.08 : 1);
  b.v = Math.min(n.most, b.v + kick); p.flat = 0.8; p.by = i;
  say('spit', { i, k, good, clean, early: gone < 0.5 + b.v * 0.035, run: b.run, fat: p.r > 0.8 || p.long > 0 });
}

function bonk(b, i, say, n, side, what, k = -1) {
  if (b.safe > 1.6) return;
  b.v = Math.min(b.v * 0.42, 15); b.u = side * 7; b.wob = 0.7; b.safe = 2.0; b.run = 0; b.bonks++; b.on = -1;
  say('bonk', { i, k, what });
}

/** Racers meeting: side by side they bounce, one astride the other can squeeze it, unless it does the splits first. */
function meet(w, { n, dt, say }) {
  const B = w.boats; for (const b of B) b.threat = -1;
  for (let i = 0; i < B.length; i++) for (let j = 0; j < B.length; j++) {
    if (i === j) continue; const a = B[i], o = B[j], ds = o.s - a.s, dd = o.d - a.d;
    if (a.done || o.done || Math.abs(a.y - o.y) > 1.5 || w.go > 0) { if (a.foe === j) a.foe = -1; continue; }
    const inner = a.gap / 2 - FOOT;
    if (a.foe === j) {
      if (Math.abs(ds) > 4.2) { a.foe = -1; continue; }
      if (wide(o) > n.wide / 2 - 0.35) { a.foe = -1; a.wob = 0.6; a.v *= 0.86; a.u = Math.sign(-dd || 1) * 5; o.v += 3; say('burst', { i, j }); continue; }     // it did the splits under you
      if (inner <= wide(o) + 0.1 && a.gv < 0) { a.foe = -1; a.v = Math.min(n.most, a.v + n.kick * 1.25); o.v = Math.max(9, o.v - n.kick * 0.9); o.wob = 0.75; o.safe = 2.6; o.run = 0; a.run++; a.best = Math.max(a.best, a.run); a.hits++; a.s = Math.max(a.s, o.s + 1); say('nip', { i, j, run: a.run }); continue; }
      o.threat = i; a.d += dd * Math.min(1, 5 * dt); continue;    // astride: they go along together
    }
    // feet apart close behind somebody: their wake draws you up over them, and they hear it coming
    if (ds > -1.6 && ds < 10 && a.gap > n.wide * 0.6 && Math.abs(dd) < 2 && o.safe <= 0 && a.y <= 0.1) { o.threat = i; if (ds > 0.4) { a.v += Math.max(0, o.v + n.lunge * Math.min(1, ds / 3) - a.v) * Math.min(1, 7 * dt); a.d += clip(dd) * 3.2 * dt; } }
    if (Math.abs(ds) < 2 && inner + n.slack > Math.abs(dd) + wide(o) && o.safe <= 0 && a.gap > n.wide * 0.6) { a.foe = j; say('astride', { i, j }); continue; }
    if (i < j && o.foe !== i && Math.abs(ds) < 1.9) {
      const deep = wide(a) + wide(o) - Math.abs(dd); if (deep <= 0) continue;
      const side = Math.sign(dd) || (i % 2 ? 1 : -1), hard = Math.abs(a.u - o.u); a.d -= side * deep / 2; o.d += side * deep / 2; a.u = Math.min(a.u * side, -2.5) * side; o.u = Math.max(o.u * side, 2.5) * side;
      if (!a.shove) { a.shove = o.shove = 0.35; say('rub', { i, j, hard }); }
    }
  }
}
