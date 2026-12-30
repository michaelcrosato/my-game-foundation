// Touch: a floating stick under the left thumb, buttons in arcs round the right thumb, taps, swipes and pinches.
// It decides where the buttons are and which finger holds what. It draws nothing: the game draws from `layout`.

const SIZES = { big: 40, mid: 32, small: 26 };             // radius in CSS px. The smallest is 52 px across.

export class Touch {
  constructor(actions) {
    this.actions = actions;
    this.fingers = new Map();
    this.layout = { buttons: [], sticks: [], safe: { l: 0, t: 0, r: 0, b: 0 }, w: 0, h: 0 };
    this.gestures = [];                                    // { kind: 'tap' | 'swipe' | 'pinch', ... } since the last take()
    this.on = false;                                       // true while the game, not a menu, has the fingers
  }
  /** Places everything. Works upright and sideways. A button under a thumb never moves. */
  arrange(w, h, safe, offers = new Map(), flipped = false, helped = true) {
    const L = { buttons: [], sticks: [], safe, w, h, upright: h > w };
    const heldNames = new Set([...this.fingers.values()].filter((f) => f.role === 'button').map((f) => f.name));
    const was = new Map(this.layout.buttons.map((b) => [b.name, b]));
    const side = (x) => (flipped ? w - x : x);
    const floor = h - safe.b - (L.upright ? Math.min(90, h * 0.1) : 18), wall = w - safe.r - 16;
    const acts = Object.values(this.actions);
    const list = acts.filter((a) => a.kind === 'button' && isButton(a.touch, helped))
      .filter((a) => !a.touch.offered || offers.has(a.name) || heldNames.has(a.name));
    list.sort((a, b) => rank(a) - rank(b));
    const sticks = acts.filter((a) => a.kind !== 'button' && a.touch === 'stick');
    const rightStick = sticks.some((a) => a.kind === 'aim' || a.touchSide === 'right');
    const reach = Math.min(64, w * 0.14);
    if (sticks.some((a) => a.kind !== 'aim' && a.touchSide !== 'right')) L.sticks.push({ side: 'L', x: side(safe.l + 34 + reach), y: floor - 24 - reach * 0.6, r: reach });
    if (rightStick) L.sticks.push({ side: 'R', x: side(wall - 18 - reach), y: floor - 24 - reach * 0.6, r: reach });
    const placed = L.sticks.map((s) => ({ x: side(s.x), y: s.y, r: s.r }));   // buttons keep clear of the sticks too
    const clear = (x, y, r) => x - r >= w * (L.upright ? 0.36 : 0.5) && x + r <= wall + 4 && y + r <= floor + 4 && y - r >= safe.t + h * 0.12
      && placed.every((p) => Math.hypot(p.x - x, p.y - y) >= p.r + r + 8);
    for (const act of list) {
      const keep = heldNames.has(act.name) && was.get(act.name);
      let r = SIZES[act.touch.size ?? 'mid'] ?? SIZES.mid, spot = null;
      if (keep) { placed.push({ x: side(keep.x), y: keep.y, r: keep.r }); L.buttons.push({ ...keep, say: offers.get(act.name) ?? act.say }); continue; }
      for (let tries = 0; !spot && tries < 4; tries++, r = Math.max(24, r - 4)) {
        for (let ring = 0; !spot && ring < 7; ring++) {
          const out = ring * 40;
          for (let k = 0; !spot && k <= ring * 2; k++) {
            const turn = ring ? (Math.PI / 2) * (k / (ring * 2)) : 0;     // from straight left, up to straight above
            const x = wall - r - Math.cos(turn) * out, y = floor - r - Math.sin(turn) * out;
            if (clear(x, y, r)) spot = { x, y, r };
          }
        }
      }
      if (!spot) { L.buttons.push({ name: act.name, say: act.say, x: -99, y: -99, r: 0, lost: true }); continue; }
      placed.push(spot);
      L.buttons.push({ name: act.name, say: offers.get(act.name) ?? act.say, x: side(spot.x), y: spot.y, r: spot.r });
    }
    // a way to pause that every touch game has: the corner away from the thumbs
    L.pause = { x: side(w - safe.r - 32), y: safe.t + 32, r: 24 };
    for (const b of L.buttons) b.held = heldNames.has(b.name);
    for (const s of L.sticks) {
      const f = [...this.fingers.values()].find((g) => g.role === 'stick' && g.side === s.side);
      s.held = !!f; if (f) { s.x = f.ox; s.y = f.oy; s.dx = f.dx; s.dy = f.dy; } else { s.dx = 0; s.dy = 0; }
    }
    this.flipped = flipped;
    return (this.layout = L);
  }

  down(id, x, y, t, seat) {
    const f = { x, y, sx: x, sy: y, t, role: 'free', far: 0 };
    this.fingers.set(id, f);
    seat.use('touch');
    if (!this.on) { f.role = 'menu'; return; }
    const { w, h } = this.layout;
    const p = this.layout.pause;
    if (p && Math.hypot(p.x - x, p.y - y) < p.r + 8) { f.role = 'pause'; return; }
    let best = null, gap = 12;                             // a thumb lands near a button more often than on it
    for (const b of this.layout.buttons) {
      if (b.lost) continue;
      const d = Math.hypot(b.x - x, b.y - y) - b.r;
      if (d < gap) { gap = d; best = b; }
    }
    if (best) { best.held = true; this.hold(f, best.name, seat); return; }
    const leftHalf = (this.flipped ? w - x : x) < w * (this.layout.upright ? 0.5 : 0.45);
    for (const s of this.layout.sticks) {
      if ((s.side === 'L') !== leftHalf || y < h * (this.layout.upright ? 0.45 : 0.25)) continue;
      if ([...this.fingers.values()].some((g) => g !== f && g.role === 'stick' && g.side === s.side)) continue;
      Object.assign(f, { role: 'stick', side: s.side, ox: x, oy: y, dx: 0, dy: 0, reach: s.r });
      return;
    }
    if (!this.puller && Object.values(this.actions).some((a) => a.touch === 'pull')) { this.puller = f; seat.pullFrom(x, y, Math.min(96, Math.min(w, h) * 0.24)); }
    const whole = Object.values(this.actions).find((a) => a.touch?.hold);
    if (whole?.touch.hold === 'still') { f.rests = whole.name; f.seat = seat; }                   // it holds once the finger has rested there: until then it may be a drag
    else if (whole) { this.lead(f, seat); f.glass = true; this.hold(f, whole.name, seat); return; }   // one thumb, anywhere on the glass
    if (Object.values(this.actions).some((a) => a.touch === 'drag')) f.role = 'drag';
    this.lead(f, seat);
  }
  /** Once a frame: a finger that has lain still long enough is holding what is under it. */
  tick(t) { for (const f of this.fingers.values()) if (f.rests && t - f.t >= 170) { const { rests, seat } = f; f.rests = null; this.lead(f, seat); f.glass = true; this.hold(f, rests, seat); } }
  /** A finger takes a button. A second one on the same button is a new press, and the button stays down till the last lifts. */
  hold(f, name, seat) { f.role = 'button'; f.name = name; seat.set(`touch:${name}`, 0, 'touch', true); seat.set(`touch:${name}`, 1, 'touch', true); }
  /** Where a game has a pointer, a finger on open glass moves it, also while it holds something: that is how a thing is dragged. */
  lead(f, seat) { if ((this.points ??= Object.values(this.actions).some((a) => a.kind === 'point')) && f.role !== 'stick' && (f.role !== 'button' || f.glass)) { seat.pointer.x = f.x / this.layout.w; seat.pointer.y = f.y / this.layout.h; } }
  move(id, x, y, seat) {
    const f = this.fingers.get(id);
    if (!f) return;
    const mx = x - f.x, my = y - f.y;
    f.x = x; f.y = y;
    f.far = Math.max(f.far, Math.hypot(x - f.sx, y - f.sy));
    if (f.far > 12) f.rests = null;
    if (f === this.puller) seat.pullTo(x, y);
    if (f.role === 'stick') {
      let dx = (x - f.ox) / f.reach, dy = (y - f.oy) / f.reach;
      const len = Math.hypot(dx, dy);
      if (len > 1) {                                       // the stick follows a thumb that wanders off it
        f.ox += (x - f.ox) * (1 - 1 / len); f.oy += (y - f.oy) * (1 - 1 / len);
        dx /= len; dy /= len;
      }
      f.dx = dx; f.dy = dy;
      seat.axes[f.side === 'L' ? 'touchL' : 'touchR'] = Math.hypot(dx, dy) < 0.12 ? [0, 0] : [dx, dy];
    } else if (f.role === 'drag') { seat.turn.drag[0] += mx; seat.turn.drag[1] += my; }
    if (this.on) this.lead(f, seat);
    const loose = [...this.fingers.values()].filter((g) => g.role === 'free' || g.role === 'drag' || g.role === 'menu');
    if (loose.length === 2) {
      const apart = Math.hypot(loose[0].x - loose[1].x, loose[0].y - loose[1].y);
      if (this.apart) this.gestures.push({ kind: 'pinch', by: apart / this.apart });
      this.apart = apart;
    }
  }
  /** `lost` when the system took the finger away: let go, but no tap and no swipe. */
  up(id, t, seat, lost = false) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.fingers.delete(id); this.apart = 0;
    if (f === this.puller) { this.puller = null; seat.pullEnd(); if (lost) seat.axes.pull = [0, 0]; }
    if (f.rests && !lost && f.far < 12) { this.lead(f, seat); seat.tap(`touch:${f.rests}`, 'touch'); }
    if (f.role === 'button' && ![...this.fingers.values()].some((g) => g.role === 'button' && g.name === f.name)) seat.set(`touch:${f.name}`, 0, 'touch', true);
    if (f.role === 'stick') seat.axes[f.side === 'L' ? 'touchL' : 'touchR'] = [0, 0];
    if (lost || f.role === 'button') return;
    if (f.role === 'pause') { if (f.far < 24) seat.tap('touch:pause', 'touch'); return; }
    const dx = f.x - f.sx, dy = f.y - f.sy, took = t - f.t;
    if (f.far < 12 && took < 350) {
      this.gestures.push({ kind: 'tap', x: f.x, y: f.y, on: f.on });
      if (f.role !== 'menu') this.press((a) => a.touch?.tap, seat, f);
    } else if (Math.hypot(dx, dy) > 44 && took < 380) {
      const way = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      this.gestures.push({ kind: 'swipe', way, x: f.sx, y: f.sy });
      if (f.role !== 'menu' && !(f.role === 'stick')) this.press((a) => a.touch?.swipe === way || a.touch?.swipe === 'any', seat, f);
    }
  }
  press(which, seat, f) {
    seat.pointer.x = f.x / this.layout.w; seat.pointer.y = f.y / this.layout.h;
    for (const a of Object.values(this.actions)) if (a.kind === 'button' && a.touch && typeof a.touch === 'object' && which(a)) seat.tap(`touch:${a.name}`, 'touch');
  }
  /** Lets every finger go, as when the page loses focus. */
  clear(seat) { for (const id of [...this.fingers.keys()]) this.up(id, 0, seat, true); this.gestures = []; }
  take() { const g = this.gestures; this.gestures = []; return g; }
}
/** True when an action's touch entry asks for a button on the glass. { auto, size } is one only while touch help is off. */
export const isButton = (t, helped = true) => !!t && typeof t === 'object' && !t.by && (t.auto ? !!t.size && !helped : t.size !== undefined || !(t.tap || t.swipe || t.hold));
const rank = (a) => (a.touch.at ?? ({ big: 1, mid: 2, small: 3 }[a.touch.size ?? 'mid'] + (a.touch.offered ? 0.5 : 0)));
/**
 * What the thumbs and buttons take of the glass when nobody touches it, as boxes with a little air: for pane.free. Buttons that only show when they are
 * offered count too, or the whole place would move whenever there is somebody to talk to.
 */
export function restOf(actions, w, h, safe, flipped = false, helped = true) {
  const all = new Map(Object.values(actions).filter((a) => a.touch?.offered).map((a) => [a.name, a.say])), L = new Touch(actions).arrange(w, h, safe, all, flipped, helped), AIR = 6;
  return [...L.sticks, ...L.buttons.filter((b) => !b.lost), L.pause].map(({ x, y, r }) => ({ x: x - r - AIR, y: y - r - AIR, w: 2 * (r + AIR), h: 2 * (r + AIR) }));
}
