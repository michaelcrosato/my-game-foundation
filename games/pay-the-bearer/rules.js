// The rules: plain data in, plain data out. Time passes only while a flight is in the air, one beat for each turn.
import { S, LOOP, PART, PARTS, fewest, WAYS, SEALS, FITTINGS, at, has, longest, straps, windAt, flight, flights, makeCity, makeWinds, reach } from './city.js';
import { makeRng } from '../../base/index.js';

const LEAST = 4;                                           // a letter never pays less than this
const ROOFS = [32, 37];                                    // squares of roof in a city

export function begin({ rng, n, options }) {
  for (let tries = 0; ; tries++) {
    const city = makeCity(rng, ROOFS[1]), loft = city.blocks[0];
    const w = {
      ...city, winds: [0, 1, 2].map((a) => makeWinds(rng, a)), act: 0, beat: 0, home: { x: loft.x, y: loft.y }, bird: { x: loft.x, y: loft.y },
      way: 2, turns: 3, letters: [], earned: 0, delivered: 0, falls: 0, flown: 0, best: 0, kestrel: null, fittings: [], fly: null, offer: null, lean: 0, asked: 0, back: null,
      goal: options.rent ?? n.goal, seen: { px: -1, py: -1, crank: null, turned: 0, slow: 0 }, dice: rng.int(1e9), number: 0,
    };
    const roofs = city.cells.filter((c) => c > 0).length;
    // every roof has to be within reach in every part of the evening, whatever the wind
    const whole = roofs >= ROOFS[0] && [0, 1, 2].every((act) => { const r = reach({ ...w, act, kestrel: null }, w.home, 0, 14); return r.size === roofs; });
    if (!whole && tries < 60) continue;
    fill(w);
    aimAtSomething(w);
    return w;
  }
}

/** Dice that live in the world, so that taking a flight back takes the dice back too. */
function dice(w) { const r = makeRng(w.dice); w.dice = r.int(1e9); return r; }

/** New letters, until there are enough about. */
function fill(w) {
  const r = dice(w), enough = (w.act === 2 ? 4 : 3) + (has(w, 'strap') ? 1 : 0), roofs = w.cells.map((c, i) => (c > 0 ? i : -1)).filter((i) => i >= 0);
  while (w.letters.length < enough) {
    const used = new Set([at(w.bird.x, w.bird.y), ...w.letters.flatMap((l) => [at(l.from.x, l.from.y), at(l.to.x, l.to.y)])]);
    const seal = r.pick(SEALS.filter((s) => !w.letters.some((l) => l.seal === s)));
    let from, to, far = 0;
    for (let i = 0; i < 30; i++) {
      from = r.pick(roofs); to = r.pick(roofs); far = Math.max(Math.abs((from % S) - (to % S)), Math.abs(Math.floor(from / S) - Math.floor(to / S)));
      if (from !== to && !used.has(from) && !used.has(to) && w.cells[from] !== w.cells[to] && far >= 3) break;
    }
    const place = (c) => ({ x: c % S, y: Math.floor(c / S) }), near = [0, 3, 7].map((b) => reach({ ...w, kestrel: null }, place(from), b, 12).get(to)?.beats ?? 12);
    const beats = near.reduce((a, b) => a + b, 0) / 3;
    w.letters.push({ id: ++w.number, seal, from: place(from), to: place(to), worth: Math.round(7 + beats * 1.9) + (has(w, 'stamp') ? 3 : 0), held: false });
  }
}
/** The kestrel starts where a whole timetable of drifting keeps it over the city. */
function sendKestrel(w) {
  const r = dice(w); let x = 0, y = 0, lx = 0, hx = 0, ly = 0, hy = 0;
  for (let i = 0; i < LOOP; i++) { const [a, b] = windAt(w, i); x += a; y += b; lx = Math.min(lx, x); hx = Math.max(hx, x); ly = Math.min(ly, y); hy = Math.max(hy, y); }
  let spot = null;
  for (let i = 0; i < 40; i++) { spot = { x: -lx + r.int(S - (hx - lx)), y: -ly + r.int(S - (hy - ly)) }; if (Math.max(Math.abs(spot.x - w.bird.x), Math.abs(spot.y - w.bird.y)) > 2) break; }
  w.kestrel = spot;
}
/** A fresh board points the bird somewhere it could really land. */
function aimAtSomething(w) {
  const now = flight(w, w.way, Math.min(w.turns, longest(w)));
  if (now.ok) { w.turns = now.turns; return; }
  const f = flights(w).filter((g) => g.ok).sort((a, b) => Math.abs(a.turns - 3) - Math.abs(b.turns - 3))[0];
  if (f) { w.way = f.way; w.turns = f.turns; } else w.turns = Math.max(fewest(w), Math.min(w.turns, longest(w)));
}

export function step(w, { seats, n, dt, say, end }) {
  const me = seats[0];
  if (w.fly) { air(w, me, n, dt, say, end); return; }
  if (w.offer) { w.asked += dt; choose(w, me, say); return; }
  const was = `${w.way}/${w.turns}`;

  // point: a stick or keys give one of eight ways. A diagonal let go one key at a time stays a diagonal
  const s = me.stick('turn');
  if (s.len > 0.55) {
    const way = (Math.round(Math.atan2(s.x, -s.y) / (Math.PI / 4)) + 8) % 8;
    if (way === w.way) w.seen.slow = 0;
    else if (w.seen.slow >= 0.1 || way % 2 === 1 || w.way % 2 === 0 || w.seen.free) { w.way = way; w.seen.slow = 0; }
    else w.seen.slow += dt;
    w.seen.free = false;
  } else { w.seen.slow = 0; w.seen.free = s.len < 0.2; }
  // or a mouse or finger: the flight that comes down nearest to it, by the fewest turns
  const p = me.device === 'pad' ? null : me.point('spot');
  if (p?.at && p.at.on && (Math.abs(p.x - w.seen.px) > 1e-4 || Math.abs(p.y - w.seen.py) > 1e-4)) {
    if (w.seen.px >= 0) {
      let best = null, low = Infinity;
      for (const f of flights(w)) { const d = Math.hypot(f.x - p.at.x, f.y - p.at.y) + (f.ok ? 0 : 0.75) + f.turns * 0.01; if (d < low) { low = d; best = f; } }
      if (best) { w.way = best.way; w.turns = best.turns; }
    }
  }
  if (p) { w.seen.px = p.x; w.seen.py = p.y; }
  // wind: a click each way, or the key turned round and round
  let click = (me.pressed('more') ? 1 : 0) - (me.pressed('less') ? 1 : 0);
  for (const [name, by] of [['more', 1], ['less', -1]]) if (me.held(name) > 0.4 && Math.floor(me.held(name) / 0.14) !== Math.floor((me.held(name) - dt) / 0.14)) click += by;
  const c = me.stick('crank');
  if (c.len > 0.6) {
    const a = Math.atan2(c.y, c.x);
    if (w.seen.crank !== null) { let d = a - w.seen.crank; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; w.seen.turned += d; }
    w.seen.crank = a;
    if (Math.abs(w.seen.turned) > 1.4) { click += Math.sign(w.seen.turned); w.seen.turned = 0; }
  } else { w.seen.crank = null; w.seen.turned = 0; }
  if (click) { const to = Math.max(fewest(w), Math.min(longest(w), w.turns + Math.sign(click))); if (to === w.turns) say('stop', { up: click > 0 }); w.turns = to; }
  w.turns = Math.max(fewest(w), Math.min(longest(w), w.turns));
  if (`${w.way}/${w.turns}` !== was) { const [a, b] = was.split('/'); if (+b !== w.turns) say(w.turns > +b ? 'wind' : 'unwind', { k: w.turns }); else if (+a !== w.way) say('point', { way: w.way }); }

  if (me.pressed('back')) {
    if (w.back) { const old = w.back, seen = w.seen; for (const k of Object.keys(w)) delete w[k]; Object.assign(w, old, { seen, back: null }); say('undone'); } else say('stop', { up: false });
    return;
  }
  if (me.pressed('go')) {
    const { back, seen, ...rest } = w;
    w.back = JSON.parse(JSON.stringify(rest));
    const f = flight(w, w.way, w.turns);
    w.fly = { ...f, i: 0, t: 0, home: 0, tally: 0 }; w.flown++;
    say('leave', { x: w.bird.x, y: w.bird.y, way: w.way, turns: w.turns });
  }
}

/** One beat for everybody. */
function pass(w, say) {
  const [a, b] = windAt(w, w.beat);
  if (w.kestrel) { w.kestrel.x += a; w.kestrel.y += b; }
  w.beat++;
  if (!has(w, 'wax') || a || b) for (const l of w.letters) if (l.held) l.worth = Math.max(LEAST, l.worth - 1);
  say('beat', { wx: a, wy: b, beat: w.beat });
}
function visit(w, x, y, landed, say) {
  for (const l of w.letters.slice()) {
    if (l.held && l.to.x === x && l.to.y === y && (landed || has(w, 'hook'))) {
      w.earned += l.worth; w.delivered++; w.best = Math.max(w.best, l.worth); w.letters.splice(w.letters.indexOf(l), 1);
      say('paid', { x, y, worth: l.worth, seal: l.seal, earned: w.earned });
      if (w.earned >= w.goal && w.earned - l.worth < w.goal) say('goal', { x, y });
    }
  }
  for (const l of w.letters) if (!l.held && l.from.x === x && l.from.y === y && (landed || has(w, 'hook'))) {
    if (w.letters.filter((m) => m.held).length < straps(w)) { l.held = true; say('taken', { x, y, seal: l.seal, to: l.to }); } else if (landed) say('full', { x, y });
  }
}
function air(w, me, n, dt, say, end) {
  const f = w.fly, quick = me.down('go') && f.t + f.i > 0.6 ? 2.2 : 1;
  f.t += (dt / (f.home ? n.carry : n.beat)) * quick;
  if (f.t < 1) return;
  f.t -= 1;
  if (!f.home) {
    f.i++; pass(w, say);
    const p = f.path[f.i], last = f.i === f.beats;
    w.bird.x = p.x; w.bird.y = p.y;
    if (!last) { say('flap', { x: p.x, y: p.y, i: f.i }); visit(w, p.x, p.y, false, say); return; }
    if (f.ok) { say('land', { x: p.x, y: p.y, beats: f.beats }); visit(w, p.x, p.y, true, say); settle(w, say, end); return; }
    w.falls++; f.home = has(w, 'collar') ? 1 : 6; f.t = 0; f.drop = { x: p.x, y: p.y }; f.homes = f.home;
    say('down', { x: p.x, y: p.y, why: f.why });
    return;
  }
  if (w.beat < PART) pass(w, say);
  if (--f.home <= 0 || w.beat >= PART) { w.bird.x = w.home.x; w.bird.y = w.home.y; say('home', { x: w.home.x, y: w.home.y }); visit(w, w.bird.x, w.bird.y, true, say); settle(w, say, end); }
}
/** The bird is on a roof again and everything stops. */
function settle(w, say, end) {
  w.fly = null;
  // the part is over when no flight fits in what is left of it
  if (w.beat > PART - fewest(w) || (w.beat > PART - 5 && !flights(w).some((f) => f.ok))) {
    if (w.act === PARTS - 1) { end({ won: w.earned >= w.goal, score: w.earned, delivered: w.delivered, flown: w.flown, falls: w.falls, best: w.best, goal: w.goal }); say('finish', { won: w.earned >= w.goal }); return; }
    const r = dice(w), open = r.shuffle(Object.keys(FITTINGS).filter((k) => !has(w, k)));
    w.offer = open.slice(0, 2); w.lean = 0; w.asked = 0; w.back = null; w.seen.edge = true;
    say('part', { act: w.act }); return;
  }
  fill(w); aimAtSomething(w);
}
/** Between two parts of the evening the keeper fits one of two things. */
function choose(w, me, say) {
  const s = me.stick('turn'), lean = Math.abs(s.x) > 0.5 ? (s.x > 0 ? 1 : 0) : Math.abs(s.y) > 0.5 ? (s.y > 0 ? 1 : 0) : null, was = w.lean;
  if (lean !== null) w.lean = lean;
  if (me.pressed('more')) w.lean = 1; if (me.pressed('less')) w.lean = 0;
  const p = me.device === 'pad' ? null : me.point('spot');
  if (p?.at && (Math.abs(p.x - w.seen.px) > 1e-4 || Math.abs(p.y - w.seen.py) > 1e-4) && p.at.card !== undefined) { w.lean = p.at.card; }
  if (p) { w.seen.px = p.x; w.seen.py = p.y; }
  if (was !== w.lean) say('point', { way: 0 });
  if (me.pressed('go') && w.asked > 0.5) {               // a press meant for the flight before chooses nothing
    w.fittings.push(w.offer[w.lean]); w.offer = null; w.act++; w.beat = 0;
    sendKestrel(w); fill(w); aimAtSomething(w);
    say('fitted', { act: w.act });
  }
}
export { S, WAYS, LOOP, PART };
