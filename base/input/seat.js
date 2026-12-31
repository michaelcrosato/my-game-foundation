// A seat is one player's place: their devices, their buttons, their prompts, their rumble. Nothing is shared between
// seats, so one player's press can't reach another's game.
//
// Physical buttons come in at any time. The rules read a snapshot, an Intent, taken once a step:
//   - a tap shorter than a step still counts as one press, and a press is never counted twice;
//   - taking up another device lets go of the first, so nothing stays held behind;
//   - losing focus lets go of everything;
//   - a button that closed a menu does nothing in the game until it is let go;
//   - a stick or button held since play does nothing in a menu until it is let go.

import { MENU_ACTIONS } from './actions.js';
import { nameOf } from './glyphs.js';

const DEAD = 0.18, FULL = 0.95;
const GATHER = 0.5, CREEP = 0.15;                        // a pointer moved by a stick: seconds until it is at full speed, and how fast it sets out, as a part of that
export const kindOf = (device) => (device ? device.replace(/\d+$/, '') : null);   // 'pad3' -> 'pad', 'keys2' -> 'keys'

function round(x, y) {                                    // a stick's dead middle and worn rim, taken out evenly all round
  const len = Math.hypot(x, y);
  if (len < DEAD) return [0, 0];
  const out = Math.min(1, (len - DEAD) / (FULL - DEAD));
  return [(x / len) * out, (y / len) * out];
}

/** The actions that the game does by itself for a touch player: all with touch: { auto }, less those that have a button while touch help is off. */
export const autosOf = (actions, helped) => Object.values(actions).filter((a) => a.touch?.auto && !(a.touch.size && !helped)).map((a) => a.name);

/** The place on the view, 0 to 1, where the show has that place in the world, or the nearest to it that a hand can point at. Null when the view shows no place at all. */
export function spotOf(project, at, from = { x: 0.5, y: 0.5 }) {
  const keys = Object.keys(at).filter((k) => typeof at[k] === 'number'), best = { x: from.x, y: from.y, off: Infinity };
  const go = (u, v) => { const x = Math.min(1, Math.max(0, u)), y = Math.min(1, Math.max(0, v)), p = project(x, y); let off = p ? 0 : Infinity; if (p) for (const k of keys) off += (p[k] - at[k]) ** 2; if (off < best.off) Object.assign(best, { x, y, off }); };
  go(from.x, from.y); if (best.off < 1e-9) return best; for (let i = 0; i < 49; i++) go((i % 7) / 6, Math.floor(i / 7) / 6);
  for (let r = 1 / 12, n = 0; r > 1 / 8192 && n < 80; n++) { const { x, y, off } = best; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) go(x + a * r, y + b * r); if (best.off === off) r /= 2; }
  return best.off < Infinity ? best : null;
}

/** What one player wants during one step. Plain data inside, so it can be recorded, sent and played back: tape.js. */
export class Intent {
  constructor(data = {}) { this.data = { b: {}, s: {}, l: {}, a: {}, p: {}, d: 'keys', h: 0, ...data }; }
  /** 'pad', 'keys' or 'touch' */
  get device() { return this.data.d; }
  /** True while touch assists should help. Always false for a pad, keys and mouse: they play the game as designed. */
  get assist() { return !!this.data.h; }
  /** True when the game should do this one by itself: a touch player, an action with touch: { auto }. */
  auto(name) { return !!this.data.o?.includes(name); }
  down(name) { return !!this.data.b[name]?.[0]; }
  pressed(name) { return !!this.data.b[name]?.[1]; }
  released(name) { return !!this.data.b[name]?.[2]; }
  /** 0 to 1: how far a trigger is pulled. A key is 0 or 1. */
  value(name) { return this.data.b[name]?.[3] ?? 0; }
  /** Seconds a button has been down. */
  held(name) { return this.data.b[name]?.[4] ?? 0; }
  /** x right, y down, as on a screen. Forward is -y. */
  stick(name) { const [x, y] = this.data.s[name] ?? [0, 0]; return { x, y, len: Math.hypot(x, y) }; }
  /** How far to turn this step, in radians: x right, y down. Mouse, stick and finger already even out. */
  look(name = 'look') { const [x, y] = this.data.l[name] ?? [0, 0]; return { x, y }; }
  /** A direction to aim in: from the stick, or from (x, y) toward the mouse's place in the world. Null when not aiming. */
  aim(name, x = 0, y = 0) {
    const a = this.data.a[name];
    if (!a) return null;
    let [dx, dy] = a;
    if (a.length === 4) { dx = a[2] - x; dy = a[3] - y; }
    const len = Math.hypot(dx, dy);
    return len < 1e-6 ? null : { x: dx / len, y: dy / len, len: a.length === 4 ? 1 : Math.min(1, len) };
  }
  /** Where a 'point' action is: x, y from 0 to 1 across the view, and `at`, the same place in the world. */
  point(name = 'point') { const p = this.data.p[name]; return p ? { x: p[0], y: p[1], at: p[2] ?? null } : null; }
}

export class Seat {
  constructor(index, actions, settings) {
    this.index = index; this.actions = actions; this.settings = settings;
    this.buttons = new Map();
    this.device = null;
    this.stirs = 0;                                       // goes up whenever the player really does something
    this.watch = null;                                    // set while the Controls screen waits for a new button
    this.reset();
    /** Set by the show: turns a place on the view (0 to 1) into a place in the world, for the mouse's aim. */
    this.project = null;
    this.glass = null;                                    // for a robot that sits in for a player: () => that player's project, by which it finds the places it names
    this.offers = new Map();                              // touch buttons that only show while there is something to do
    this.onDevice = null;
    this.rumbler = null;
  }
  reset() {
    this.axes = { pad: [0, 0, 0, 0], touchL: [0, 0], touchR: [0, 0], pull: [0, 0], doL: null, doR: null }; this.pulling = null;
    this.axesMuted = false;
    this.turn = { mouse: [0, 0], drag: [0, 0], made: [0, 0] };
    this.pointer = { x: 0.5, y: 0.5 }; this.pushed = new Map();
    this.steps = new Map(); this.menus = new Map(); this.wants = {}; this.placed = null;
  }

  // ---- what the devices report ----
  /** @param {boolean} [fresh] the device says "now it went down", as a key does; a polled pad can't */
  set(id, v, device, fresh = false) {
    let b = this.buttons.get(id);
    if (!b) this.buttons.set(id, (b = { v: 0, n: 0, muted: false, device }));
    if (b.muted && !fresh) { if (v < 0.5) b.muted = false; return; }
    b.muted = false;
    if (v >= 0.5 && b.v < 0.5) {
      this.use(device);
      if (this.watch && device) { b.v = 0; b.muted = kindOf(device) === 'pad'; this.watch(id, device); return; }
      b.n++;
    }
    b.v = v;
  }
  tap(id, device) { this.set(id, 1, device, true); this.set(id, 0, device, true); }
  setAxes(axes, device) {
    const out = [...round(axes[0] ?? 0, axes[1] ?? 0), ...round(axes[2] ?? 0, axes[3] ?? 0)];
    const far = Math.max(Math.hypot(out[0], out[1]), Math.hypot(out[2], out[3]));
    if (this.axesMuted) { if (far === 0) this.axesMuted = false; else return; }
    if (far > 0.5) this.use(device);
    if (this.device === device) this.axes.pad = out;
  }
  /** A slingshot, a thumb anywhere: a finger or a held mouse came down at (x, y), in CSS px. `reach` px is a full pull; past that the start comes along. */
  pullFrom(x, y, reach) { this.pulling = { x, y, reach }; this.axes.pull = [0, 0]; }
  pullTo(x, y) {
    const p = this.pulling; if (!p) return;
    let dx = (x - p.x) / p.reach, dy = (y - p.y) / p.reach; const len = Math.hypot(dx, dy);
    if (len > 1) { p.x = x - (dx / len) * p.reach; p.y = y - (dy / len) * p.reach; dx /= len; dy /= len; }
    this.axes.pull = [dx, dy];
  }
  /** Let go. The step that sees the button come up still sees the pull, so the rules can shoot with it. */
  pullEnd() { this.pulling = null; }
  /** Taking up a device lets go of the one before. */
  use(device) {
    if (device) this.stirs++;
    if (!device || device === this.device) return;
    const before = this.device;
    this.device = device;
    if (before && !(kindOf(before) === 'keys' && kindOf(device) === 'keys')) this.letGo(before);
    this.onDevice?.(this, before);
  }
  /** Let go of everything a device holds. A pad's button that is still down stays quiet until it comes up. */
  letGo(device = null) {
    for (const b of this.buttons.values()) {
      if (device && b.device !== device) continue;
      if (kindOf(b.device) === 'pad' && b.v >= 0.5) b.muted = true;
      b.v = 0;
    }
    const kind = kindOf(device);
    if (!device || kind === 'pad') { this.axesMuted = this.axes.pad.some((v) => v !== 0); this.axes.pad = [0, 0, 0, 0]; }
    if (!device || kind === 'touch') { this.axes.touchL = [0, 0]; this.axes.touchR = [0, 0]; this.turn.drag = [0, 0]; }
    if (!device || kind === 'keys') this.turn.mouse = [0, 0];
    this.pulling = null; this.axes.pull = [0, 0];
  }
  /** After a menu closes: what is down now started in the menu, or before it, so it presses nothing in the game. */
  swallow() {
    for (const [id, b] of this.buttons) {
      if (b.v < 0.5) continue;
      if (Object.values(MENU_ACTIONS).some((ids) => ids.includes(id)) && !/^(Key[WASD]|Arrow|Pad1[2-5])/.test(id)) {
        if (kindOf(b.device) === 'pad') b.muted = true;
        b.v = 0;
      }
    }
    for (const act of Object.values(this.actions)) if (act.kind === 'button') this.steps.set(act.name, { n: this.count(act), down: false, held: 0 });
    this.turn.mouse = [0, 0]; this.turn.drag = [0, 0]; this.turn.made = [0, 0];
  }

  // ---- what the rules read ----
  ids(act) { return act.ids ??= [...act.keys, ...act.keys2, ...act.pad, `touch:${act.name}`, `do:${act.name}`]; }
  count(act) { let n = 0; for (const id of this.ids(act)) n += this.buttons.get(id)?.n ?? 0; return n; }
  strength(ids) { let v = 0; for (const id of ids) v = Math.max(v, this.buttons.get(id)?.v ?? 0); return v; }
  stickOf(act) {
    const d = act.dirs, e = act.dirs2, dp = act.dpad;
    const way = (k) => this.strength([...d[k], ...e[k], ...(dp ? [dp[k]] : [])]);
    let x = way('right') - way('left'), y = way('down') - way('up');
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    let best = [x, y];
    const also = [];
    if (act.pad) also.push(act.pad === 'left' ? this.axes.pad.slice(0, 2) : this.axes.pad.slice(2, 4));
    if (act.touch === 'stick') also.push(act.kind === 'aim' || act.touchSide === 'right' ? this.axes.touchR : this.axes.touchL);
    if (act.touch === 'pull' || act.pulls) also.push(this.axes.pull);
    if (this.wants[act.name]) also.push(this.wants[act.name]);
    for (const s of also) if (Math.hypot(...s) > Math.hypot(...best)) best = s;
    return best;
  }
  /** One step's Intent. Call it once a step, and only for steps. */
  sample(dt) {
    const it = new Intent(), D = it.data;
    D.d = kindOf(this.device) ?? 'keys';
    D.h = D.d === 'touch' && this.settings.assists !== false ? 1 : 0;
    if (D.d === 'touch') { const o = autosOf(this.actions, D.h); if (o.length) D.o = o; }
    for (const act of Object.values(this.actions)) {
      const name = act.name;
      if (act.kind === 'button') {
        const last = this.steps.get(name) ?? { n: 0, down: false, held: 0 };
        const n = this.count(act), v = this.strength(this.ids(act));
        const pressed = n > last.n, down = v >= 0.5 || pressed;
        const held = down ? (pressed ? 0 : last.held + dt) : 0;
        if (down || last.down || v > 0) D.b[name] = [down ? 1 : 0, pressed ? 1 : 0, last.down && !down ? 1 : 0, down ? Math.max(v, pressed && v < 0.5 ? 1 : v) : v, held];
        this.steps.set(name, { n, down, held });
      } else if (act.kind === 'stick') {
        const s = this.stickOf(act);
        if (s[0] || s[1]) D.s[name] = [s[0], s[1]];
      } else if (act.kind === 'look') {
        const turn = (this.settings.lookSpeed ?? 1) * act.speed, flip = this.settings.invertY ? -1 : 1;
        const [sx, sy] = this.stickOf(act), bend = Math.hypot(sx, sy) ** 0.7;   // fine near the middle, quick at the rim
        const x = (this.turn.mouse[0] * 0.0022 + this.turn.drag[0] * 0.0052 + sx * bend * 3.2 * dt) * turn + this.turn.made[0];
        const y = (this.turn.mouse[1] * 0.0022 + this.turn.drag[1] * 0.0052 + sy * bend * 2.2 * dt) * turn * flip + this.turn.made[1];
        if (x || y) D.l[name] = [x, y];
      } else if (act.kind === 'aim') {
        const s = this.stickOf(act);
        if (Math.hypot(...s) > 0.25) D.a[name] = [s[0], s[1]];
        else if (act.mouse && D.d === 'keys' && !this.wants[name]) {
          const p = this.project ? this.project(this.pointer.x, this.pointer.y) : this.pointer;
          if (p) D.a[name] = [0, 0, p.x, p.y ?? p.z];
        }
      } else if (act.kind === 'point') {
        if (D.d !== 'touch') {                              // a pad, or keys, moves the pointer itself
          // At full speed a stick crosses the picture in 1.3 s, and from the middle a push of half a second was at the edge before the hand could
          // stop it. So it sets out slowly and is up to speed after GATHER seconds; letting go, or turning back, starts again.
          const [sx, sy] = this.stickOf(act), len = Math.hypot(sx, sy), was = this.pushed.get(name), on = was && len && sx * was.x + sy * was.y > 0 ? was.t : 0;
          if (len) this.pushed.set(name, { x: sx, y: sy, t: Math.min(GATHER, on + dt) }); else this.pushed.delete(name);
          const go = len * 0.75 * act.speed * dt * (CREEP + (1 - CREEP) * (on / GATHER) ** 2);
          this.pointer.x = Math.min(1, Math.max(0, this.pointer.x + sx * go));
          this.pointer.y = Math.min(1, Math.max(0, this.pointer.y + sy * go * (this.shape ?? 1.6)));
        }
        // a robot may name a place in the world. Where there is a picture, the pointer goes to where that is on it, as a person's would, on any screen
        const project = this.project ?? (this.placed ? this.glass?.() : null), spot = this.placed && project ? spotOf(project, this.placed, this.pointer) : null;
        if (spot) { this.pointer.x = spot.x; this.pointer.y = spot.y; }
        const at = this.placed && !spot ? { ...this.placed } : project ? project(this.pointer.x, this.pointer.y) : null;
        D.p[name] = at ? [this.pointer.x, this.pointer.y, at] : [this.pointer.x, this.pointer.y];
      }
    }
    this.turn.mouse = [0, 0]; this.turn.drag = [0, 0]; this.turn.made = [0, 0];
    if (!this.pulling) this.axes.pull = [0, 0];
    return it;
  }

  // ---- what the menus read, once a frame ----
  menu(dt) {
    const out = {};
    const st = this.axes.pad; if (Math.hypot(st[0], st[1]) < 0.3) this.stickWaits = false;
    const go = !this.stickWaits, tilt = { left: go && st[0] < -0.6, right: go && st[0] > 0.6, up: go && st[1] < -0.6, down: go && st[1] > 0.6 };
    for (const [name, ids] of Object.entries(MENU_ACTIONS)) {
      const last = this.menus.get(name) ?? { n: 0, t: 0, tilt: false };
      let n = 0;
      for (const id of [...ids, `do:menu.${name}`]) n += this.buttons.get(id)?.n ?? 0;
      const down = this.strength(ids) >= 0.5, waits = !!last.waits && down;
      let hit = n > last.n, t = 0;
      if (name in tilt) {                                  // directions repeat while held
        if (tilt[name] && !last.tilt) hit = true;
        if (tilt[name] || (down && !waits)) {
          t = last.t + dt;
          if (t > 0.42) { hit = true; t -= 0.11; }
        }
      }
      this.menus.set(name, { n, t, tilt: tilt[name] ?? false, waits });
      out[name] = hit;
    }
    return out;
  }
  /** A menu opens: what is held now was held in the game. It does nothing here until it is let go, a stick until it is back in the middle. */
  menusCaughtUp() {
    this.stickWaits = Math.hypot(this.axes.pad[0], this.axes.pad[1]) >= 0.3;
    for (const [name, ids] of Object.entries(MENU_ACTIONS)) {
      let n = 0;
      for (const id of [...ids, `do:menu.${name}`]) n += this.buttons.get(id)?.n ?? 0;
      this.menus.set(name, { n, t: 0, tilt: false, waits: this.strength(ids) >= 0.5 });
    }
  }

  // ---- what the screen shows ----
  /** What to show for an action on the device in use: { text, kind }. Never write a key or button name yourself. */
  prompt(name) {
    const act = this.actions[name], kind = kindOf(this.device) ?? 'keys';
    if (!act) return { text: name, kind };
    if (act.by?.[kind]) return this.prompt(act.by[kind]);
    if (kind === 'touch') return { text: act.say, kind };
    const symbols = this.settings.symbols ?? 'ps';
    if (act.kind === 'button') {
      const ids = kind === 'pad' ? act.pad : this.device === 'keys2' && act.keys2.length ? act.keys2 : act.keys;
      return { text: nameOf(ids[0] ?? '?', symbols), kind, id: ids[0] };
    }
    if (kind === 'pad') { const id = act.pad === 'right' ? 'PadR' : act.pad === 'left' ? 'PadL' : 'PadD'; return { text: nameOf(id, symbols), kind, id }; }
    const d = this.device === 'keys2' ? act.dirs2 : act.dirs;
    if (act.mouse && !Object.values(d).flat().length) return { text: nameOf('MouseMove'), kind, id: 'MouseMove' };
    return { text: ['up', 'left', 'down', 'right'].map((k) => d[k][0] && nameOf(d[k][0])).filter(Boolean).join(' '), kind };
  }
  /** Shows a touch button only while it has something to do, with a word that says what: offer('use', 'Talk'), offer('use', null). */
  offer(name, words) { if (words == null) this.offers.delete(name); else this.offers.set(name, words); }
  /** @param {number} strong 0 to 1 @param {number} weak 0 to 1 */
  rumble(strong, weak = strong, ms = 120) {
    if (kindOf(this.device) !== 'pad' || this.settings.rumble === 0) return;
    const k = this.settings.rumble ?? 1;
    this.rumbler?.(this.device, strong * k, weak * k, ms);
  }

  // ---- bots, tests and the outside door: they press the same actions a player does ----
  /** { move: [x, y], fire: 1, look: [dx, dy], aim: { x, y }, point: [0.5, 0.5] or { at: { x, z } } } for the next step. A missing button is let go. */
  want(wants = {}) {
    for (const act of Object.values(this.actions)) {
      const w = wants[act.name];
      if (act.kind === 'button') this.set(`do:${act.name}`, w ? (w === true ? 1 : w) : 0, null, true);
      else if (act.kind === 'look') { if (w) { this.turn.made[0] += w[0]; this.turn.made[1] += w[1]; } }
      else if (act.kind === 'point') { if (w) { this.placed = typeof w.at === 'object' ? w.at : null; if (!this.placed) { this.pointer.x = w[0] ?? w.x; this.pointer.y = w[1] ?? w.y; } } }
      else this.wants[act.name] = w ? (Array.isArray(w) ? w : [w.x, w.y]) : null;
    }
  }
}
