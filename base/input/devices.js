// Listens to the page's keyboard, mouse, fingers and controllers, and hands each to the seat that owns it.

import { learnKey, learnLayout } from './glyphs.js';
import { MENU_ACTIONS } from './actions.js';
import { Seat, kindOf } from './seat.js';
import { Touch } from './touch.js';

export class Devices {
  /**
   * @param {any} env a window, or the stand-in the tools use
   * @param {{ actions:any, settings:any, root:any, most:number, onAway:(why:string, seat?:Seat)=>void, onJoin?:(seat:Seat)=>void }} o
   */
  constructor(env, { actions, settings, root, most = 1, onAway, onJoin }) {
    Object.assign(this, { env, actions, settings, root, most, onAway, onJoin });
    this.seats = [new Seat(0, actions, settings)];
    this.owner = new Map();                                // device -> seat, once several share the game
    this.shared = false;                                   // false: one player, every device is theirs
    this.joining = false;
    this.touch = new Touch(actions);
    this.pads = new Map();
    this.wantsMouse = false;                               // true while a first or third person view should hold the mouse
    this.wheel = 0;                                       // turned since the menus last looked
    this.lastTouch = -1e9; this.moved = 0; this.hover = null; this.clicks = [];
    this.keys2 = new Set(Object.values(actions).flatMap((a) => (a.kind === 'button' ? a.keys2 : Object.values(a.dirs2).flat())));
    this.bound = new Set([...Object.values(MENU_ACTIONS).flat(), ...Object.values(actions).flatMap((a) => (a.kind === 'button' ? [...a.keys, ...a.keys2] : [a.dirs, a.dirs2].flatMap((d) => Object.values(d).flat())))]);
    this.listen();
    learnLayout(env.navigator);
  }
  seatOf(device) {
    if (!this.shared) return this.seats[0];
    return this.owner.get(device) ?? null;
  }
  /** Several players on one screen: from here on a device plays only for the seat that claimed it. */
  share(on, first = null) {
    this.shared = on; this.owner.clear(); this.seats.length = 1; this.joining = on;
    for (const s of this.seats) { s.letGo(); s.rumbler = this.rumbler; }
    if (on && first) this.owner.set(first, this.seats[0]);
  }
  /** A play for several is taken up again: all their places are there, and the next devices that are pressed take them. Nobody has to come. */
  shareAgain(count, first = null) { this.share(true, first); this.joining = false; while (this.seats.length < count) this.addSeat(); }
  addSeat() {
    const seat = new Seat(this.seats.length, this.actions, this.settings), [one] = this.seats;
    seat.rumbler = this.rumbler; seat.onDevice = one.onDevice; seat.shape = one.shape;
    this.seats.push(seat); return seat;
  }
  /** An unclaimed device's press takes a place that is empty, or a new one while joining is open. */
  claim(device) {
    if (this.owner.has(device)) return this.owner.get(device);
    const taken = new Set(this.owner.values());
    let seat = this.seats.find((s) => !taken.has(s));
    if (!seat) {
      if (!this.joining || this.seats.length >= this.most) return null;
      seat = this.addSeat();
    }
    this.owner.set(device, seat);
    seat.device = device; seat.joined = true;
    this.onJoin?.(seat);
    return seat;
  }
  /** A player goes. In a lobby the ones after move up; during play the place stays empty, so nobody changes colour. */
  leave(seat) {
    for (const [d, s] of this.owner) if (s === seat) this.owner.delete(d);
    seat.letGo(); seat.device = null;
    if (this.seats.length < 2 || !(this.joining || seat === this.seats.at(-1))) return;
    this.seats.splice(this.seats.indexOf(seat), 1);
    this.seats.forEach((s, i) => { s.index = i; });
  }

  listen() {
    const { env, root } = this, on = (t, type, fn, o) => t.addEventListener(type, fn, o);
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '');
    const now = () => env.performance.now();
    on(env, 'keydown', (e) => {
      if (typing(e) || e.ctrlKey || e.metaKey) return;
      learnKey(e.code, e.key);
      if (e.code === 'Backquote' && !this.bound.has('Backquote')) { this.knock = true; return; }
      if (this.bound.has(e.code)) e.preventDefault?.();
      if (e.repeat) return;
      this.press(this.deviceOfKey(e.code), e.code, 1);
    });
    on(env, 'keyup', (e) => this.press(this.deviceOfKey(e.code), e.code, 0));
    on(env, 'blur', () => this.away('blur'));
    on(env.document, 'visibilitychange', () => { if (env.document.hidden) this.away('hidden'); });
    on(env, 'pagehide', () => this.away('hidden'));

    const place = (e) => { const r = root.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e.clientX - r.left, e.clientY - r.top]; };
    const afterTouch = () => now() - this.lastTouch < 900;   // the mouse events a browser makes up after a touch
    on(root, 'mousedown', (e) => {
      if (afterTouch()) return;
      e.preventDefault?.();
      env.focus?.();
      const [x, y, px, py] = place(e);
      const seat = this.seatOf('keys') ?? this.claim('keys');
      if (!seat) return;
      if (this.wantsMouse && !this.locked && !this.noLock) { this.takeMouse(); seat.use('keys'); return; }  // the click that takes the mouse does nothing else
      if (!this.locked) { seat.pointer.x = x; seat.pointer.y = y; }
      this.hover = { x: px, y: py, on: true };
      this.clicks.push({ x: px, y: py, down: true, button: e.button, seat });
      seat.set(`Mouse${e.button}`, 1, 'keys', true);
      if (!e.button && Object.values(seat.actions).some((a) => a.pulls)) { const r = root.getBoundingClientRect(); seat.pullFrom(px, py, Math.min(220, Math.min(r.width, r.height) * 0.2)); }
    });
    on(env, 'mouseup', (e) => {
      if (afterTouch()) return;
      const [, , px, py] = place(e);
      this.clicks.push({ x: px, y: py, down: false, button: e.button, seat: this.seatOf('keys') });
      const seat = this.seatOf('keys'); seat?.set(`Mouse${e.button}`, 0, 'keys', true); if (!e.button) seat?.pullEnd();
    });
    on(env, 'mousemove', (e) => {
      if (afterTouch()) return;
      const seat = this.seatOf('keys');
      if (!seat) return;
      const [x, y, px, py] = place(e);
      seat.pullTo(px, py);
      if (this.locked || (this.wantsMouse && this.noLock)) { seat.turn.mouse[0] += e.movementX || 0; seat.turn.mouse[1] += e.movementY || 0; seat.use('keys'); return; }
      const t = now();
      if (t - (this.movedAt ?? 0) > 250) this.moved = 0;
      this.movedAt = t;
      this.moved += Math.hypot(px - (this.hover?.x ?? px), py - (this.hover?.y ?? py));
      this.hover = { x: px, y: py, on: true, fresh: true };
      if (this.moved > 8) { seat.pointer.x = Math.min(1, Math.max(0, x)); seat.pointer.y = Math.min(1, Math.max(0, y)); seat.use('keys'); }   // a bumped desk isn't a player
    });
    on(root, 'wheel', (e) => { e.preventDefault?.(); this.wheel += Math.sign(e.deltaY); this.seatOf('keys')?.tap(e.deltaY < 0 ? 'WheelUp' : 'WheelDown', 'keys'); }, { passive: false });
    on(root, 'contextmenu', (e) => e.preventDefault?.());
    on(env.document, 'pointerlockchange', () => {
      const had = this.locked;
      this.locked = env.document.pointerLockElement === root;
      if (had && !this.locked && this.wantsMouse) this.away('mouse');       // Esc let the mouse go: the browser sends no key for it
    });
    on(env.document, 'pointerlockerror', () => { this.noLock = true; });

    const finger = (e) => e.pointerType !== 'mouse';
    on(root, 'pointerdown', (e) => {
      if (!finger(e)) return;
      e.preventDefault?.(); this.lastTouch = now();
      try { root.setPointerCapture?.(e.pointerId); } catch { /* the finger already left */ }
      const seat = this.seatOf('touch') ?? this.claim('touch');
      if (seat) { const [, , px, py] = place(e); this.touch.down(e.pointerId, px, py, now(), seat); }
    });
    on(root, 'pointermove', (e) => { if (!finger(e)) return; this.lastTouch = now(); const s = this.seatOf('touch'); if (s) { const [, , px, py] = place(e); this.touch.move(e.pointerId, px, py, s); } });
    const lift = (lost) => (e) => { if (!finger(e)) return; this.lastTouch = now(); const s = this.seatOf('touch'); if (s) this.touch.up(e.pointerId, now(), s, lost); };
    on(root, 'pointerup', lift(false));
    on(root, 'pointercancel', lift(true));
    on(root, 'touchstart', (e) => e.preventDefault?.(), { passive: false });

    this.rumbler = (device, strong, weak, ms) => {
      const pad = this.read()[+device.slice(3)];
      const motor = pad?.vibrationActuator;
      motor?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch?.(() => {});
    };
    this.seats[0].rumbler = this.rumbler;
  }
  deviceOfKey(code) { return this.shared && this.keys2.has(code) ? 'keys2' : 'keys'; }
  press(device, id, v) {
    const seat = this.seatOf(device) ?? (v ? this.claim(device) : null);
    seat?.set(id, v, device, true);
  }
  takeMouse() {
    try { const p = this.root.requestPointerLock?.(); p?.catch?.(() => { this.noLock = true; }); if (!this.root.requestPointerLock) this.noLock = true; } catch { this.noLock = true; }
  }
  freeMouse() { if (this.locked) this.env.document.exitPointerLock?.(); }
  read() { try { return [...(this.env.navigator.getGamepads?.() ?? [])]; } catch { return []; } }

  /** Reads the controllers. Call it at the start of every frame. */
  poll() {
    this.touch.tick(this.env.performance?.now?.() ?? Date.now());
    const pads = this.read(), here = new Set();
    for (const pad of pads) {
      if (!pad || pad.connected === false) continue;
      const device = `pad${pad.index}`;
      here.add(device);
      if (!this.pads.has(device)) this.pads.set(device, { name: pad.id, standard: pad.mapping === 'standard' });
      const create = pad.buttons[8]?.pressed;
      const b = pad.buttons.map((q) => (typeof q === 'number' ? q : Math.max(q.value ?? 0, q.pressed ? 1 : 0)));
      if (create) b[9] = 0;                                // Create and Options together belong to the site round the game
      let seat = this.seatOf(device);
      if (!seat && b.some((v, i) => v >= 0.5 && i !== 16)) seat = this.claim(device);
      if (!seat) continue;
      if (b[10] >= 0.5 && b[11] >= 0.5) { if (!this.knocked) this.knock = true; this.knocked = true; } else this.knocked = false;
      b.forEach((v, i) => { if (i !== 16) seat.set(`Pad${i}`, v, device); });
      seat.setAxes(pad.axes, device);
    }
    for (const device of [...this.pads.keys()]) {
      if (here.has(device)) continue;
      this.pads.delete(device);
      const seat = this.seatOf(device);
      if (seat) { seat.letGo(device); if (this.shared || seat.device === device) this.onAway?.('controller', seat); }
    }
  }
  /** The page lost the player's attention: everything is let go, then the game decides (it pauses). */
  away(why) {
    for (const s of this.seats) { s.letGo(); }
    this.touch.clear(this.seatOf('touch') ?? this.seats[0]);
    this.onAway?.(why);
  }
}
export { kindOf };
