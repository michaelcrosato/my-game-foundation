// How menus behave, on every device, and nothing about how they look.
//
//   ui.begin('title');
//   if (ui.item('play', x, y, w, h).pick) app.play();      // the game draws whatever it likes at x, y, w, h
//   const v = ui.item('music', x2, y2, w2, h2, { value: s.music, min: 0, max: 1, step: 0.05 });
//   if (v.changed) s.music = v.value;
//   ui.end();
//
// The base does the rest: the stick, d-pad or arrows move the focus to the nearest item that way and repeat when held,
// the mouse's hover moves it too, ✕, Enter or a click picks, a finger picks on lifting, ○ or Esc or a swipe goes back,
// L1 R1 turn tabs, and each screen remembers where the focus was.

export class Menu {
  constructor(devices) {
    this.devices = devices;
    this.items = []; this.was = [];
    this.focus = null; this.memory = new Map(); this.screen = null;
    this.back = false; this.tab = 0; this.swiped = null; this.pressing = null;
    this.owner = null;                                     // the seat whose menu this is, or null for anyone's
  }
  /** Reads this frame's input. Once a frame, before the screens draw. */
  read(dt, listening) {
    const D = this.devices;
    const seats = this.owner && D.seats.includes(this.owner) ? [this.owner] : D.seats;
    const m = { up: false, down: false, left: false, right: false, ok: false, back: false, tabLeft: false, tabRight: false, pause: false };
    this.by = null;
    for (const s of D.seats) {
      if (s.joined) { s.joined = false; s.menusCaughtUp(); continue; }      // the press that joins picks nothing
      const one = s.menu(dt);
      if (one.pause && !this.pausedBy) this.pausedBy = s;
      if (!seats.includes(s)) continue;
      for (const k in one) if (one[k]) { m[k] = true; if (k !== 'pause') this.by = s; }
    }
    this.now = listening ? m : {};
    this.pause = m.pause;
    this.gestures = D.touch.take();
    this.clicks = D.clicks; D.clicks = [];
    this.move = listening ? (m.up ? 'up' : m.down ? 'down' : m.left ? 'left' : m.right ? 'right' : null) : null;
  }
  begin(screen, { first = null, sideways = false } = {}) {
    if (screen !== this.screen) {
      if (this.screen) this.memory.set(this.screen, this.focus);
      this.screen = screen; this.focus = this.memory.get(screen) ?? first; this.was = []; this.pressing = null; this.fresh = true;
      this.items = [];
    } else { this.was = this.items; this.items = []; }
    const n = this.now ?? {};
    this.sideways = sideways;
    this.tab = (n.tabRight ? 1 : 0) - (n.tabLeft ? 1 : 0);
    this.swiped = this.gestures?.find((g) => g.kind === 'swipe')?.way ?? null;
    this.back = !!n.back;
    this.ok = !!n.ok;
    if (this.fresh) { this.fresh = false; this.ok = false; this.back = false; this.move = null; }
    // the focus may only be on something that is there
    if (this.was.length && !this.was.some((i) => i.id === this.focus)) this.focus = (this.was.find((i) => i.id === first) ?? this.was.find((i) => !i.off))?.id ?? null;
    this.change = 0;
    if (this.move) {
      const at = this.was.find((i) => i.id === this.focus);
      if (at?.dial && (this.move === 'left' || this.move === 'right')) this.change = this.move === 'right' ? 1 : -1;
      else if (at) { const to = nearest(at, this.was.filter((i) => !i.off), this.move); if (to) this.focus = to.id; }
    }
    // the mouse: hover moves the focus, a click picks what it went down on
    const D = this.devices, h = D.hover;
    this.hover = h && this.at(h.x, h.y);
    if (h?.fresh) { if (this.hover && !this.hover.off) this.focus = this.hover.id; h.fresh = false; }
    this.picked = null; this.slide = null;
    for (const c of this.clicks ?? []) {
      if (c.button !== 0) continue;
      const on = this.at(c.x, c.y);
      if (c.down) this.pressing = on?.id ?? null;
      else { if (on && on.id === this.pressing && !on.off) { this.picked = on.id; this.pickX = c.x; this.focus = on.id; } this.pressing = null; }
    }
    if (this.pressing && h && this.was.find((i) => i.id === this.pressing)?.dial) this.slide = { id: this.pressing, x: h.x };
    // a finger: lifts to pick, drags a slider
    for (const f of D.touch.fingers.values()) {
      if (f.role !== 'menu') continue;
      const on = this.at(f.sx, f.sy);
      if (on) { this.pressing = on.id; this.focus = on.id; if (on.dial && f.far > 8) this.slide = { id: on.id, x: f.x }; }
    }
    for (const g of this.gestures ?? []) if (g.kind === 'tap') { const on = this.at(g.x, g.y); this.pressing = null; if (on && !on.off) { this.picked = on.id; this.pickX = g.x; this.focus = on.id; } }
    if (!D.touch.fingers.size && !D.seats.some((s) => s.buttons.get('Mouse0')?.v)) this.pressing = null;
  }
  at(x, y) { for (let i = this.was.length - 1; i >= 0; i--) { const r = this.was[i]; if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r; } return null; }
  /**
   * One thing to choose. x, y, w, h are where the game draws it, in CSS px.
   * With `options` it is a list to turn through; with `value`, `min`, `max`, `step` a slider.
   * @returns {{ focus:boolean, press:boolean, pick:boolean, changed:boolean, value:any }}
   */
  item(id, x, y, w, h, { off = false, value, options, min = 0, max = 1, step = 0.1 } = {}) {
    const dial = value !== undefined;
    this.items.push({ id, x, y, w, h, off, dial });
    if (this.focus === null && !off) this.focus = id;
    const focus = this.focus === id;
    let pick = !off && ((focus && this.ok) || this.picked === id), changed = false;
    if (dial && !off) {
      let by = focus ? this.change : 0;
      if (options) {
        if (pick) by = by || (this.picked === id && this.pickX < x + w * 0.35 ? -1 : 1);
        const at = options.findIndex((o) => (o?.value ?? o) === value);
        if (by) { const to = options[(at + by + options.length) % options.length]; value = to?.value ?? to; changed = true; }
      } else {
        const was = value;
        if (by) value += by * step;
        const slideX = this.slide?.id === id ? this.slide.x : this.picked === id ? this.pickX : null;
        if (slideX !== null) value = min + ((slideX - x) / w) * (max - min);
        value = Math.min(max, Math.max(min, Math.round(value / step) * step));
        changed = Math.abs(value - was) > 1e-9;
      }
      pick = false;
    }
    if (pick) this.didPick = id;
    return { focus, press: this.pressing === id, pick, changed, value };
  }
  end() {}
  /** The screen closed. Its focus is remembered for the next time. */
  leave() { if (this.screen) this.memory.set(this.screen, this.focus); this.screen = null; this.items = []; this.was = []; this.pressing = null;
    this.now = {}; this.move = null; this.pause = false; this.back = false; this.ok = false; this.tab = 0; this.swiped = null; this.gestures = []; this.clicks = []; }
}

/** The nearest item in a direction: straight ahead counts for more than near but off to the side. Wraps round. */
export function nearest(from, all, way) {
  const cx = from.x + from.w / 2, cy = from.y + from.h / 2, across = way === 'left' || way === 'right';
  const sign = way === 'right' || way === 'down' ? 1 : -1;
  let best = null, low = Infinity, far = null, end = Infinity;
  for (const i of all) {
    if (i === from) continue;
    const dx = i.x + i.w / 2 - cx, dy = i.y + i.h / 2 - cy;
    const ahead = (across ? dx : dy) * sign, aside = Math.abs(across ? dy : dx);
    const overlap = across ? Math.min(i.y + i.h, from.y + from.h) - Math.max(i.y, from.y) : Math.min(i.x + i.w, from.x + from.w) - Math.max(i.x, from.x);
    if (ahead > 1) { const cost = ahead + (overlap > 0 ? aside * 0.3 : aside * 2.2); if (cost < low) { low = cost; best = i; } }
    else if (ahead < -1 && overlap > 0) { const cost = ahead + aside * 0.3; if (cost < end) { end = cost; far = i; } }
  }
  return best ?? far;
}
