// A play as its presses. The same seed and the same presses give the same play, so they are all there is to write down, and most steps
// are the same as the one before: a tape holds what changed and when, for each action by itself. A button costs 2 to 4 bytes for each time
// it goes down and up again; a stick or a mouse that never rests some 3 to 5 bytes a step.
//
// A thumb gives numbers with sixteen digits. Writing those down would cost ten times as much, and rounding only what is written down would give
// another play. So the rules get the rounded numbers themselves, from hear(): what was played is what is on the tape, by the same few lines.
// The grid is finer than the devices are: a pad's stick has 128 places each way, here it has 250.
//
// What isn't pressed isn't on it: a world changed from outside, by a setting or in dev mode, makes a ghost that goes astray. The marks find that.
//
// A tape is also a robot that nobody had to write: a play that was played by hand (tools/sit.mjs keep) lies in games/<id>/tapes/ and stands
// wherever a robot's name may, as 'tape:<word>'. Hands, below, plays it.

import { Intent, autosOf } from './input/seat.js';
import { Match, rivalsFor } from './match.js';

const FORM = 1, PULL = 250, TURN = 20000, GLASS = 8192, PLACE = 4096;       // parts of a whole: a trigger's or stick's way, a radian, the picture's width, a unit of the world
export const MARK = 300;                                        // steps between two marks: what had happened by then, in one byte
const MOST = 60 * 60 * 20;                                 // steps. Nobody races a ghost for longer
const DEVICES = ['keys', 'pad', 'touch'], R = Math.SQRT1_2, WAYS = [[0, 0], [1, 0], [R, R], [0, 1], [-R, R], [-1, 0], [-R, -R], [0, -1], [R, -R]];   // what keys can do with a stick, exactly: rules may tell a key by it

class Out {
  constructor(from = '') { this.done = from; this.b = []; }
  /** A whole number from 0, seven bits to a byte. */
  u(n) { while (n > 127) { this.b.push((n % 128) + 128); n = Math.floor(n / 128); } this.b.push(n); }
  /** One that may be below 0. */
  s(n) { this.u(n < 0 ? -2 * n - 1 : 2 * n); }
  word(t) { const b = new TextEncoder().encode(t); this.u(b.length); this.b.push(...b); }
  /** All of it, a letter for each byte. What is done stays done, so that asking again costs nothing: a play is written down every ten seconds. */
  get all() { for (let i = 0; i < this.b.length; i += 4096) this.done += String.fromCharCode(...this.b.slice(i, i + 4096)); this.b.length = 0; return this.done; }
}
class In {
  constructor(text) { this.all = atob(text.replace(/-/g, '+').replace(/_/g, '/')); this.b = Uint8Array.from(this.all, (c) => c.charCodeAt(0)); this.at = 0; }
  u() { let n = 0; for (let k = 1; k < 2 ** 50; k *= 128) { const x = this.b[this.at++]; if (x === undefined) break; n += (x % 128) * k; if (x < 128) return n; } throw new Error('This tape is torn.'); }
  s() { const n = this.u(); return n % 2 ? -(n + 1) / 2 : n / 2; }
  word() { const n = this.u(); this.at += n; return new TextDecoder().decode(this.b.slice(this.at - n, this.at)); }
}

// What a place in the world is made of: its numbers by name, and whatever else a show says of it ({ x, z, on: 'the shelf' }) as it stands, in front of a |.
const partsOf = (at) => {
  const all = Object.keys(at ?? {}), list = all.filter((k) => typeof at[k] === 'number'), rest = all.filter((k) => typeof at[k] !== 'number' && at[k] !== undefined); if (!rest.length) return [list.join(), list];
  let text = null; try { text = rest.some((k) => typeof at[k] === 'function') ? null : JSON.stringify(Object.fromEntries(rest.map((k) => [k, at[k]]))); } catch { /* it goes round in circles */ }
  if (!text || text.length > 500) throw new Error("seat.project gives more than can be written down: numbers, names and small plain things."); return [`${text}|${list}`, list];
};
const numbersIn = (names) => names.slice(names.lastIndexOf('|') + 1).split(',').filter(Boolean), restIn = (names) => (names[0] === '{' ? JSON.parse(names.slice(0, names.lastIndexOf('|'))) : {});
// How each kind of action is held in whole numbers, and written as what changed. `gap` is the steps since its last change, and shares a byte with what it changed to.
const whole = (v, part) => { const q = Math.round(v * part); if (!Number.isSafeInteger(q)) throw new Error('A number that is no number was pressed.'); return q || 0; };      // no -0: it isn't 0 to a hash
const KINDS = {
  /** [how far down, 1 when the press can't be told from that: down again without having come up] */
  button: { rest: [0, 0], put(o, gap, [q, odd]) { const c = odd ? 2 : q === PULL ? 1 : q ? 3 : 0; o.u(gap * 4 + c); if (c > 1) o.u(q); }, get(i) { const n = i.u(), c = n % 4; return [(n - c) / 4, [c > 1 ? i.u() : c * PULL, c === 2 ? 1 : 0]]; } },
  /** [one of WAYS, or 9 for in between, x, y] */
  stick: {
    rest: [0, 0, 0], from([x, y], was) { const c = WAYS.findIndex((w) => Math.abs(w[0] - x) < 1e-9 && Math.abs(w[1] - y) < 1e-9); return c < 0 ? [9, whole(x, PULL), whole(y, PULL)] : [c, was[1], was[2]]; }, to: ([c, x, y]) => (c < 9 ? WAYS[c] : [x / PULL, y / PULL]),
    put(o, gap, [c, x, y], was) { o.u(gap * 10 + c); if (c === 9) { o.s(x - was[1]); o.s(y - was[2]); } }, get(i, was) { const n = i.u(), c = n % 10; return [(n - c) / 10, c === 9 ? [9, was[1] + i.s(), was[2] + i.s()] : [c, was[1], was[2]]]; },
  },
  /** [x, y], for this one step */
  look: { rest: [0, 0], put(o, gap, [x, y]) { o.u(gap); o.s(x); o.s(y); }, get: (i) => [i.u(), [i.s(), i.s()]] },
  /** [0 not at all, 1 a direction, 2 toward a place, x, y] */
  aim: {
    rest: [0, 0, 0], from: (a) => (!a ? [0, 0, 0] : a.length === 4 ? [2, whole(a[2], PLACE), whole(a[3], PLACE)] : [1, whole(a[0], PULL), whole(a[1], PULL)]), to: ([c, x, y]) => (c === 2 ? [0, 0, x / PLACE, y / PLACE] : [x / PULL, y / PULL]),
    put(o, gap, [c, x, y], was) { const [a, b] = c === was[0] ? [was[1], was[2]] : [0, 0]; o.u(gap * 3 + c); if (c) { o.s(x - a); o.s(y - b); } }, get(i, was) { const n = i.u(), c = n % 3, [a, b] = c === was[0] ? [was[1], was[2]] : [0, 0]; return [(n - c) / 3, c ? [c, a + i.s(), b + i.s()] : [0, 0, 0]]; },
  },
  /** [what the place in the world is made of, x and y on the glass, that place] */
  point: {
    rest: ['', 0, 0], from([x, y, at]) { const [names, list] = partsOf(at); return [names, whole(x, GLASS), whole(y, GLASS), ...list.map((k) => whole(at[k], PLACE))]; },
    to: ([names, x, y, ...at]) => (names ? [x / GLASS, y / GLASS, { ...restIn(names), ...Object.fromEntries(numbersIn(names).map((k, i) => [k, at[i] / PLACE])) }] : [x / GLASS, y / GLASS]),
    put(o, gap, now, was) { const same = now[0] === was[0]; o.u(gap * 2 + (same ? 0 : 1)); if (!same) o.word(now[0]); for (let k = 1; k < now.length; k++) o.s(now[k] - (same || k < 3 ? was[k] : 0)); },
    get(i, was) { const n = i.u(), same = n % 2 === 0, names = same ? was[0] : i.word(), now = [names]; for (let k = 1; k < 3 + numbersIn(names).length; k++) now.push(i.s() + (same || k < 3 ? was[k] : 0)); return [(n - n % 2) / 2, now]; },
  },
  /** Which device, and whether touch help is on: a track of its own. */
  hands: { rest: [0], put(o, gap, [c]) { o.u(gap * 6 + c); }, get(i) { const n = i.u(); return [(n - n % 6) / 6, [n % 6]]; } },
};
/** What one hand does at step t, from its lists. */
const read = (h, t, dt) => { for (const l of h.lines) while (l.list[l.next]?.[0] === t) { l.now = l.list[l.next++][1]; l.known = true; } return h.intent(dt); };
const differ = (a, b) => a.length !== b.length || a.some((v, i) => v !== b[i]);

/** One seat as it is now, for whoever records and whoever plays back. */
class Hand {
  constructor(actions) {
    this.actions = actions; this.lines = [{ name: '', kind: 'hands', side: 'd' }, ...Object.values(actions).map(({ name, kind }) => ({ name, kind, side: { button: 'b', stick: 's', look: 'l', aim: 'a', point: 'p' }[kind] }))];
    for (const l of this.lines) Object.assign(l, KINDS[l.kind], { now: KINDS[l.kind].rest, list: null, o: new Out(), count: 0, last: 0, was: KINDS[l.kind].rest }); this.lift();       // o: what is written of it, up to its `last` change, the `count`th, from which it `was` so
  }
  /** A menu was open: what is still held down was pressed for nobody, and counts from now. */
  lift() { for (const l of this.lines) { l.down = false; l.held = 0; } }
  /** What the rules read this step. */
  intent(dt) {
    const it = new Intent(), D = it.data;
    for (const l of this.lines) {
      const { name, now } = l;
      if (l.kind === 'hands') { D.d = DEVICES[now[0] % 3]; D.h = now[0] > 2 ? 1 : 0; if (D.d === 'touch') { const o = autosOf(this.actions, D.h); if (o.length) D.o = o; } }
      else if (l.kind === 'button') {
        const [q, odd] = now, down = q * 2 >= PULL, press = down && l.down === !!odd, held = down ? (press ? 0 : l.held + dt) : 0;                  // odd turns round what one would think: down again, or down unpressed
        if (down || l.down || q) D.b[name] = [down ? 1 : 0, press ? 1 : 0, l.down && !down ? 1 : 0, q / PULL, held];
        l.down = down; l.held = held; if (odd) l.now = [q, 0];
      } else if (l.kind === 'look') { if (now[0] || now[1]) { D.l[name] = [now[0] / TURN, now[1] / TURN]; l.now = l.rest; } }
      else if (l.kind === 'point') { if (l.known) D.p[name] = l.to(now); }
      else if (now[0]) D[l.side][name] = l.to(now).slice();
    }
    return it;
  }
}

/** The same hand at the start of its tape. */
const fresh = (h, actions = h.actions) => { const n = new Hand(actions); n.lines.forEach((l, k) => { l.list = h.lines[k].list; l.next = 0; }); return n; };

export class Tape {
  /** @param {object} actions as readActions() gives them @param {number} people */
  constructor(actions, people = 1, dt = 1 / 60) { this.hands = Array.from({ length: people }, () => new Hand(actions)); this.dt = dt; this.steps = 0; this.lifts = []; this.marks = []; this.sum = 0; }

  // ---- while it is played ----
  /** Takes down what seat i wants this step, and gives back what the rules are to read instead. */
  hear(i, { data: D }) {
    const hand = this.hands[i]; if (this.long) throw new Error('it is too long.');
    for (const l of hand.lines) {
      const v = l.kind === 'hands' ? null : D[l.side][l.name]; let now = l.now;
      if (l.kind === 'hands') now = [Math.max(0, DEVICES.indexOf(D.d)) + (D.h ? 3 : 0)];
      else if (l.kind === 'button') { const q = v ? whole(v[3], PULL) : 0, down = !!v?.[0], n = down ? Math.max(q, PULL / 2) : Math.min(q, PULL / 2 - 1); now = [n, down && !!v[1] === l.down ? 1 : 0]; }
      else if (l.kind === 'look') now = v ? [whole(v[0], TURN), whole(v[1], TURN)] : l.rest;
      else if (l.kind === 'point') { if (v) { now = l.from(v); if (!l.known) l.now = []; l.known = true; } }
      else now = l.from(v ?? (l.kind === 'stick' ? WAYS[0] : null), l.now);
      if (differ(now, l.now)) { l.put(l.o, this.steps - l.last, now, l.was); l.last = this.steps; l.count++; l.now = l.was = now; }
    }
    return hand.intent(this.dt);
  }
  /** The step was taken, and this happened in it. */
  heard(events) { this.sum = tally(this.sum, events); if (++this.steps % MARK === 0) this.marks.push(this.sum % 256); }
  lift() { if (this.steps && this.lifts.at(-1) !== this.steps) this.lifts.push(this.steps); for (const h of this.hands) h.lift(); }
  get long() { return this.steps > MOST; }

  // ---- as letters that may stand in an address ----
  get text() {
    const o = new Out(); o.u(FORM); o.u(this.hands.length); o.u(this.steps);
    o.u(this.lifts.length); this.lifts.forEach((t, i) => o.u(t - (this.lifts[i - 1] ?? 0))); for (const m of this.marks) o.b.push(m);
    for (const h of this.hands) for (const l of h.lines) { o.u(l.count); o.done = o.all + l.o.all; }
    return btoa(o.all).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  /** Throws when it can't be read. The tape can be played, or gone on with. */
  static from(text, actions, dt) {
    const i = new In(text); if (i.u() !== FORM) throw new Error('A tape of another kind.');
    const people = i.u(); if (!(people > 0 && people < 9)) throw new Error('This tape is torn.');
    const t = new Tape(actions, people, dt); t.steps = i.u(); if (t.long) throw new Error('This tape is too long.');
    for (let n = i.u(), at = 0; n > 0; n--) t.lifts.push(at += i.u()); for (let n = Math.floor(t.steps / MARK); n > 0; n--) t.marks.push(i.b[i.at++]);
    for (const h of t.hands) for (const l of h.lines) { l.list = []; l.count = i.u(); const from = i.at; for (let n = l.count; n > 0; n--) { const [gap, now] = l.get(i, l.was); l.list.push([l.last += gap, now]); l.was = now; } l.o = new Out(i.all.slice(from, i.at)); }
    if (i.at !== i.b.length) throw new Error('This tape is torn.');
    return t;
  }
  /** To record on from here: everything as it was held when it stopped. `sum` isn't on the tape: whoever kept the play kept it. */
  goOn(sum) { this.sum = sum; for (const h of this.hands) for (const l of h.lines) { l.known = l.count > 0; l.now = l.kind === 'look' ? l.rest : l.kind === 'button' ? [l.was[0], 0] : l.was; } this.lift(); return this; }
}
/** What had happened by then, as one number. */
export const tally = (sum, events) => { for (const { name } of events) sum = (sum * 33 + name.length * 7 + name.charCodeAt(0) + name.charCodeAt(name.length - 1)) % 65521; return sum; };

/**
 * A tape, played beside the running play: the same rules in a world of its own. A second step of the rules a step, and nothing else.
 * `world` is at the same step as the running one, `events` is what happened in it just now, `done` is true when its play has ended.
 * When something doesn't happen as it did when it was recorded, it is `lost`, and the app lets go of it.
 */
export class Ghost {
  constructor(game, tape, { seed, options, numbers, own = true, actions }) {
    this.match = new Match(game, { seed, options, seats: tape.hands.length, numbers }); this.robots = rivalsFor(game, this.match, seed); this.tape = tape; this.own = own;
    this.hands = tape.hands.map((h) => fresh(h, actions)); this.lifts = 0; this.sum = 0; this.lost = false; this.events = [];
  }
  get world() { return this.match.world; }
  get tick() { return this.match.tick; }
  get result() { return this.match.result; }
  /** How long its play is, in seconds. */
  get seconds() { return this.tape.steps * this.match.ctx.dt; }
  get done() { return this.match.tick >= this.tape.steps; }
  /** Plays on to that step, but no more than `most` at once. True when it is there, or at its end. */
  follow(tick, most = 1200) {
    const { match: m, tape } = this, to = Math.min(tick, tape.steps); this.events = [];
    try { while (m.tick < to && most-- > 0 && !this.lost) this.step(); } catch { this.lost = true; }
    return m.tick >= to;
  }
  step() {
    const { match: m, tape } = this, t = m.tick; if (tape.lifts[this.lifts] === t) { this.lifts++; for (const h of this.hands) h.lift(); }
    const seats = this.robots.map((r, i) => (r ? r.intent(m) : read(this.hands[i], t, m.ctx.dt)));
    this.events = m.step(seats).slice(); this.sum = tally(this.sum, this.events);
    if (m.tick % MARK === 0 && tape.marks[m.tick / MARK - 1] !== this.sum % 256) this.lost = true;
    if (!this.open && !m.result !== (m.tick < tape.steps)) this.lost = true;   // it ended sooner than it did, or not at all
  }
}

/** The actions a kept play knew, by name and kind. A game that has another button since can still read it: what is new was never pressed. */
const known = (kept, now) => Object.fromEntries(Object.entries(kept.actions).map(([name, kind]) => [name, { name, kind, touch: now[name]?.touch }]));
/** The tape of a kept play, for whoever wants its marks and its length. */
export const tapeIn = (kept, actions, dt) => Tape.from(kept.tape, known(kept, actions), dt);
/**
 * One person's presses from a kept play, in a robot's place: whoever asks for step t gets what was pressed at step t, whatever the world looks like
 * by now. After the last of them everything is let go. A play that was taken up again asks from the middle: then it reads up to there first.
 */
export class Hands {
  constructor(kept, index, actions, dt) { this.tape = tapeIn(kept, actions, dt); this.index = index; this.dt = dt; this.rest(); }
  rest() { const h = this.tape.hands[this.index]; this.hand = h ? fresh(h) : null; this.at = this.lifts = 0; }
  intent({ tick }) { if (!this.hand) return new Intent(); if (tick < this.at) this.rest(); while (this.at < tick) this.next(); return this.next(); }
  next() {
    const { tape, hand } = this, t = this.at++; if (tape.lifts[this.lifts] === t) { this.lifts++; hand.lift(); }
    if (t >= tape.steps) for (const l of hand.lines) if (l.kind !== 'hands' && l.kind !== 'point') l.now = l.rest;
    return read(hand, t, this.dt);
  }
}
