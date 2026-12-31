// Puts a game on a page: loading, screens, pausing, saves, the demo loop, dev mode, and the door the tools use.

import { Clock } from './clock.js';
import { readActions, faultsInActions, buttonsOf } from './input/actions.js';
import { Devices, kindOf } from './input/devices.js';
import { nameOf } from './input/glyphs.js';
import { Seat } from './input/seat.js';
import { restOf } from './input/touch.js';
import { Match, Robot, plainNumbers, mindOf, rivalsFor, startOf, keptOf, playerOf, longestOf, ANY_BOTS } from './match.js';
import { Menu } from './menu.js';
import { Pane } from './pane.js';
import { Sharp } from './sharp.js';
import { Sound } from './sound.js';
import { Store, SETTINGS } from './store.js';
import { Keeper } from './keep.js';
import { Again } from './again.js';
import { plain, devScreen } from './plain.js';
import { makeRng } from './rng.js';
import { Tape } from './tape.js';
import { rehearse } from './rehearse.js';

const MEDDLES = (name) => `View "${name}": its until() changes the world. It is only asked whether the moment has come, and the picture is of a second run, in which nobody asks. What the view needs in its world goes into set().`;
const LEAD = 90;                                           // the last frames before a view's moment that are played as a player would see them

export class App {
  constructor(game, { env = globalThis, root = null, stamp = null } = {}) {
    this.game = game; this.env = env;
    const doc = env.document;
    this.root = root ?? doc.getElementById('game') ?? doc.body;
    this.store = new Store(env, game.id);
    this.rows = [...SETTINGS, ...(game.settings ?? [])];
    this.settings = { ...Object.fromEntries(this.rows.map((r) => [r.id, r.start])), ...(this.store.load('settings', 1) ?? {}) };
    this.changed = this.store.load('buttons', 1) ?? {};
    this.numbers = plainNumbers(game.numbers);
    this.search = new URLSearchParams(env.location?.search ?? '');
    this.noui = this.search.has('noui');
    this.errors = []; this.plain = new Set(); this.notice = null;
    this.screen = 'loading'; this.loading = { say: 'Starting', part: 0 };
    this.match = null; this.demo = null; this.data = null; this.still = 0; this.frames = 0; this.meter = false; this.pace = [];
    this.sharp = 1; this.eyes = new Sharp(); this.hush = false; this.keeper = new Keeper(this, stamp); this.tape = this.ghost = null; this.ledger = new Again(this);
    // three more that only tools set: `coarse`, the way to a view's moment in frames of a twentieth of a second; `taping`, plays are being taken down; `runs`, who remembers views' first runs
    this.coarse = this.taping = false; this.runs = null;
    this.cold = !!env.__cold;                                // the tools that look at one moment build nothing ahead: they have no graphics card, and time to wait
  }

  async open() {
    const { env, game } = this, doc = env.document;
    const layer = (z) => { const c = doc.createElement('canvas'); Object.assign(c.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', zIndex: z, display: 'block' }); this.root.appendChild(c); return c; };
    Object.assign(this.root.style, { touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', overflow: 'hidden' });
    const under = layer(0), over = layer(1);
    this.pane = new Pane(env, over); this.pane.quiet = this.hush; this.pane.ask = () => this.taken();
    this.actions = readActions(game.actions, this.changed);
    const faults = faultsInActions(this.actions);
    if (faults.length) env.console?.warn?.(`${game.title}: controls\n- ${faults.join('\n- ')}`);
    this.controlFaults = faults;
    this.devices = new Devices(env, { actions: this.actions, settings: this.settings, root: this.root, most: game.seats?.most ?? 1, onAway: (why, seat) => this.away(why, seat), onJoin: (seat) => game.onJoin?.(seat, this) });
    if (env.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches) this.devices.seats[0].use('touch');   // a phone is laid out as one from its first picture
    this.ui = new Menu(this.devices);
    this.sound = new Sound(env, this.settings); this.sound.failed = (e) => this.fail(e);
    this.clock = new Clock({ hz: game.step_hz ?? 60, step: () => this.step() });
    this.fit();
    env.addEventListener('resize', () => this.fit());
    this.door();
    this.last = env.performance.now();
    if (!this.byHand) this.loop();
    try {
      await this.tell('Starting', 0.02);
      const make = game.stage === 'three' ? (await import('./stage/three.js')).threeStage : (await import('./stage/flat.js')).flatStage;
      await this.tell(game.stage === 'three' ? 'Starting the 3D engine' : 'Starting', 0.1);
      this.stage = await make({ canvas: under, env, ...(game.stageOptions ?? {}) }); this.stage.quiet = this.hush;
      this.stage.cold = this.cold; this.stage.moment = () => ({ t: this.match?.ctx.t ?? null, screen: this.screen });
      this.stage.broke = (e) => { if (this.errors.length < 50 && !this.errors.some((x) => x.message === e.message)) this.fail(e); };
      this.fit();
      const show = await game.show(this, this.stage, (say, part) => this.tell(say, 0.15 + 0.85 * part));
      await rehearse(this, show); this.show = show;
      await this.tell('Ready', 1); this.stage.loaded = true; this.ledger.open();
      this.eyes.rest(2000); this.go('title');
    } catch (e) { this.fail(e); }
    return this;
  }
  /** The loading screen says what is happening, and gets a frame to show it. */
  tell(say, part) {
    this.loading = { say, part };
    if (this.byHand) { this.paint(0); return Promise.resolve(); }
    return new Promise((ok) => this.env.requestAnimationFrame(() => this.env.setTimeout(ok, 0)));
  }
  fail(e) {
    const known = this.errors.some((x) => x.message === e.message && x.stack === e.stack);   // a fault in draw comes back every frame
    this.errors.push(e);
    if (!known) this.env.console?.error?.(e);
    if (e.kind === 'no-webgpu') { this.data = { why: 'This game needs WebGPU, and this browser can’t use it on this device. A current Chrome, Edge or Safari on a newer device can.' }; this.screen = 'cannot'; }
    else if (this.screen === 'loading') { this.data = { why: `It could not start: ${e.message}` }; this.screen = 'cannot'; }
  }

  // ---- size ----
  fit() {
    const { env, root } = this, w = root.clientWidth || env.innerWidth, h = root.clientHeight || env.innerHeight, real = env.devicePixelRatio || 1;
    const dpr = Math.min(real, 2);
    this.w = w; this.h = h;
    this.pane.fit(w, h, dpr, this.safeArea(), kindOf(this.devices?.seats[0].device) === 'touch');
    this.stage?.size(w, h, Math.max(0.5, dpr * this.sharp));
    for (const s of this.devices?.seats ?? []) s.shape = w / h;
  }
  safeArea() {
    if (this.env.safeArea) return this.env.safeArea;
    if (!this.probe) { this.probe = this.env.document.createElement('div'); this.probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; this.root.appendChild(this.probe); }
    const s = this.env.getComputedStyle?.(this.probe), n = (v) => parseFloat(v) || 0;
    return s ? { t: n(s.paddingTop), r: n(s.paddingRight), b: n(s.paddingBottom), l: n(s.paddingLeft) } : { l: 0, t: 0, r: 0, b: 0 };
  }

  // ---- screens ----
  go(screen, data = null) {
    if (screen !== 'play') this.sound.quiet();
    this.ui.leave(); this.screen = screen; this.data = data; this.still = 0;
    this.behind = screen === 'title' && !!this.game.behind && !!this.show;
    if (this.behind) this.playBehind();
    if (screen === 'title') { this.pane.cut(); if (!this.behind) this.tape = this.ghost = null; this.keeper.look(); this.ledger.look(); }
    if (screen !== 'play') { this.devices.freeMouse(); for (const s of this.devices.seats) s.menusCaughtUp(); }
    this.game.onScreen?.(screen, this);
  }
  /** game.behind names a clip that robots play, without a sound, behind the title. The show draws it like any play. */
  playBehind() { const clip = this.game.clips?.[this.game.behind]; if (!clip) { this.behind = false; return; } this.begin(...this.clipPlay(clip)); }
  /** Starts a new play. */
  play({ seed, options = {}, seats = null } = {}) {
    const chosen = seed !== undefined, day = chosen ? this.ledger.isDaily(seed, options) : undefined; if (!chosen) seed = this.newSeed();      // chosen: it may be played again, so a ghost of it is worth keeping
    this.demo = null; this.notice = null; this.keeper.drop();
    this.devices.joining = this.devices.shared && !!this.game.seats?.dropIn;   // nobody joins half way unless the game says so
    const count = seats ?? (this.devices.shared ? this.devices.seats.length : 1);
    this.begun = { seed, options, seats: count, chosen, day }; this.stand = null;
    this.begin(new Match(this.game, { seed, options: { ...this.game.optionsFor?.(this), ...options }, seats: count, numbers: this.numbers }));
    this.go('play'); this.enter();
  }
  // ---- the same game again: base/again.js ----
  /** The challenge that the page's address asks for, for a title to offer first: { seed, options, ghost: { seconds, value, result } | null, played }, or null. app.play(app.asked) starts it. */
  get asked() { return this.ledger.shown ? this.ledger.shown.asked : this.ledger.asked; }
  /** What the play that just ended was better at than any before: { time: { was, now } }. Empty when nothing. */
  get beat() { return this.ledger.beat; }
  best(options) { return this.ledger.best(options); }
  daily() { return this.ledger.daily(); }
  link(what) { return this.ledger.link(what); }
  share(what) { return this.ledger.share(what); }
  /** What was kept of a play that stopped in the middle: { seconds, when, people, options, ...game.keptAs(world) }, or null. base/keep.js says when. */
  get kept() { return (this.keeper.shown ?? this.keeper).about; }
  /**
   * Takes the kept play up again, where it was. It opens paused, on the game's own pause screen: someone who comes back after a minute or
   * a week has to see where they were before anything moves, for as long as that takes them, and the buttons they forgot are on that screen.
   * A count to three would be a look the base may not have, and too short for one of the two. A game in which nothing can go wrong
   * meanwhile may say goOn({ paused: false }). False when there was nothing that could go on: then the title stays, without it.
   */
  goOn({ paused = true } = {}) {
    const got = this.keeper.ready(), { devices } = this;
    if (!got) { this.keeper.drop(); return false; }
    const { match, robots, begun, offers } = got;
    this.demo = this.stand = this.notice = null; this.begun = begun;
    if (match.people > 1) devices.shareAgain(match.people, devices.seats[0].device); else if (devices.shared) devices.share(false);
    this.begin(match, robots, { got }); this.real = true;
    offers.forEach((list, i) => { for (const [action, words] of list) devices.seats[i]?.offer(action, words); });
    if (paused) { devices.wantsMouse = false; this.ui.owner = null; this.go('pause'); } else this.resume();
    return true;
  }
  /** Several players on one screen: opens the lobby, where a press on any free device joins. */
  lobby() { this.devices.share(true, this.devices.seats[0].device); this.go('lobby'); }
  newSeed() { return this.search.get('seed') ?? String(Math.floor(this.env.performance.now() * 1000) % 1e9 + (this.plays = (this.plays ?? 0) + 1)); }
  /** `got`: it was kept, and goes on. `ghost`: runs beside a view. */
  begin(match, robots = null, { got = null, ghost = null } = {}) { this.pane.cut(); this.match = match; this.real = !robots; this.over = 0; this.eyes.rest(); this.rivals = robots ?? rivalsFor(this.game, match, match.seed); this.tape = null; this.ghost = ghost; if (got || !robots) this.ledger.begin(match, got); for (const s of this.devices.seats) s.offers.clear(); this.clock.rest(); this.clock.scale = 1; this.show?.begin?.(match.world, this); this.show?.stepped?.(match.world, true); }
  /** Another play with the same people and options. again(true) is the very same one: the same seed. */
  again(same = false) { this.play({ ...(same ? { seed: this.begun?.seed } : {}), options: this.begun?.options, seats: this.begun?.seats }); }
  /** Back into play: what closed the menu does nothing in the game, and the clock forgets the wait. */
  enter() {
    for (const s of this.devices.seats) s.swallow(); this.tape?.lift();
    this.clock.rest(); this.ui.owner = null; this.notice = null;
    const mouse = Object.values(this.actions).some((a) => a.kind === 'look' && a.mouse) && kindOf(this.devices.seats[0].device) !== 'touch';
    this.devices.wantsMouse = mouse;
    if (mouse && kindOf(this.devices.seats[0].device) === 'keys') this.devices.takeMouse();
  }
  resume() { this.go('play'); this.enter(); }
  pause(seat = null) { if (this.screen !== 'play' || this.demo) return; this.ui.owner = this.devices.shared ? seat : null; this.devices.wantsMouse = false; this.keeper.keep(); this.go('pause'); }
  quit() { this.keeper.keep(); this.match = null; this.demo = null; this.devices.wantsMouse = false; this.ui.owner = null; if (this.devices.shared) this.devices.share(false); this.go('title'); }
  away(why, seat) {
    if (why === 'hidden') { this.sound.sleep(true); if (this.screen !== 'play') this.keeper.keep(); }     // out of play, pausing does it
    if (this.demo) return;
    if (this.screen === 'play') {
      this.notice = why === 'controller' ? 'The controller was switched off or lost. Press a button on it to go on.' : null;
      this.pause(seat ?? null);
    }
  }

  // ---- settings and buttons ----
  settingRows() {
    const kinds = new Set(Object.values(this.actions).map((a) => a.kind)), touch = kindOf(this.devices.seats[0].device) === 'touch';
    return this.rows.filter((r) => (!r.show || r.show(kinds, this)) && (!r.touch || touch) && !this.game.hides?.includes(r.id)).map((r) => ({ ...r, value: this.settings[r.id] }));
  }
  /** True when sound is still off and only a key, click or tap can start it: the player holds a controller. Anyone else starts it by choosing Start, and needn't be told. */
  get wantsKey() { return this.sound.waiting && kindOf(this.devices.seats[0].device) === 'pad'; }
  /** Is there a controller, or could there be? A phone without one needn't hear about it. */
  get padAbout() { return this.devices.pads.size > 0 || kindOf(this.devices.seats[0].device) !== 'touch'; }
  set(id, value) {
    this.settings[id] = value; this.store.save('settings', 1, this.settings); this.sound.level(); if (!this.game.onSetting) return;
    const was = this.tape && this.match.hash(); this.game.onSetting(id, value, this); if (was && this.match.hash() !== was) this.tape = null;      // the game changed the world: no press says so
  }
  /** The Controls screen's rows: what each action is on the keyboard and mouse, and on a controller. */
  controlRows() {
    const names = (a, d) => (a.by[d] ? names(this.actions[a.by[d]], d) : buttonsOf(a, d).map((id) => nameOf(id, this.settings.symbols)));
    return Object.values(this.actions).map((a) => ({ name: a.name, say: a.say, keys: names(a, 'keys'), pad: names(a, 'pad'), touch: a.touch?.auto ?? null, canChange: a.kind === 'button' }));
  }
  /** Waits for the next key or button and gives it to an action. If another action had it, they swap. */
  rebind(name, done = () => {}) {
    const seat = this.devices.seats[0];
    this.waiting = name;
    seat.watch = (id, device) => {
      const side = kindOf(device) === 'pad' ? 'pad' : kindOf(device) === 'keys' ? 'keys' : null;
      if (!side) return;
      seat.watch = null; this.waiting = null;
      if (id === 'Escape' || id === 'Pad9' || id === 'Pad16') { done(false); return; }
      const mine = this.actions[name][side], other = Object.values(this.actions).find((a) => a.name !== name && a.kind === 'button' && a[side].includes(id));
      this.changed[name] = { ...this.changed[name], [side]: [id] };
      if (other) this.changed[other.name] = { ...this.changed[other.name], [side]: [mine[0], ...other[side].filter((k) => k !== id)].filter(Boolean) };
      this.applyButtons(); done(true);
    };
  }
  resetButtons() { this.changed = {}; this.applyButtons(); }
  applyButtons() {
    const fresh = readActions(this.game.actions, this.changed);
    for (const k in fresh) { Object.assign(this.actions[k], fresh[k]); delete this.actions[k].ids; }
    for (const id of Object.values(fresh).flatMap((a) => a.keys ?? [])) this.devices.bound.add(id);
    this.store.save('buttons', 1, this.changed);
  }
  setNumber(name, value) { this.numbers[name] = value; this.ledger.off(); }
  resetNumbers() { this.ledger.off(); Object.assign(this.numbers, plainNumbers(this.game.numbers)); }

  // ---- time ----
  loop() {
    const turn = (now) => { this.env.requestAnimationFrame(turn); if (!this.byHand) this.frame((now - this.last) / 1000), (this.last = now); };
    this.env.requestAnimationFrame(turn);
  }
  frame(seconds) {
    const dt = Math.min(Math.max(seconds, 0), 0.25);
    this.frames++;
    this.pace.push(seconds * 1000); if (this.pace.length > 120) this.pace.shift();
    this.devices.poll();
    const seat = this.devices.seats[0], playing = this.screen === 'play', touch = this.devices.touch;
    this.keeper.tick(playing ? dt : 0);
    if (this.sound.asleep && !this.env.document.hidden) this.sound.sleep(false);
    const stirs = this.devices.seats.reduce((n, s) => n + s.stirs, 0);
    if (stirs !== this.stirs) { this.stirs = stirs; this.still = 0; if (this.demo && !this.demo.asked) this.endDemo(); } else this.still += dt;
    touch.on = playing && !this.demo;
    if (this.touching !== (kindOf(seat.device) === 'touch')) { this.touching = !this.touching; this.fit(); }
    if (touch.on) touch.arrange(this.w, this.h, this.pane.safe, seat.offers, this.settings.flipped, this.settings.assists !== false);
    // dev mode is for whoever makes the game: ` or both sticks pressed in, or three fingers, while paused. Players don't see it.
    if (this.screen === 'pause' && (this.devices.knock || touch.fingers.size >= 3)) { touch.clear(seat); this.go('dev', { from: 'pause' }); }
    this.devices.knock = false;
    this.ui.pausedBy = null;
    this.ui.read(dt, !playing);
    if (playing && !this.demo && this.ui.pause) this.pause(this.ui.pausedBy);
    if ((this.screen === 'play' || (this.behind && this.screen === 'title')) && this.match && !this.held) this.clock.advance(dt);
    if (this.screen === 'title' && this.game.clips && this.still > 10) this.startDemo();
    if (this.ghost && this.ghost.tick < this.match?.tick) this.ledger.run(this.match.tick);      // a play was taken up again, and its ghost has to catch up
    this.keepSharp(seconds * 1000);
    this.paint(dt);
  }
  step() {
    const m = this.match;
    if (!m) return;
    if (this.stand) this.tape = null;
    const seats = Array.from({ length: m.count }, (_, i) => { const robot = this.rivals?.[i] ?? this.stand?.[i]; if (robot) return robot.intent(m); const it = (this.devices.seats[i] ?? this.spare(i)).sample(m.ctx.dt); return this.tape ? this.ledger.hear(i, it) : it; });
    const events = m.step(seats); this.tape?.heard(events); if (this.ghost) this.ledger.run(m.tick); if (m.result) this.ledger.end(m);
    for (const [i, action, words] of m.offers) this.devices.seats[i]?.offer(action, words);
    for (const e of events) { this.show?.on?.[e.name]?.(e, this); this.hear(e); }
    this.show?.stepped?.(m.world, false);
    if (this.behind) { const { from = 0, seconds = 8 } = this.game.clips[this.game.behind]; if (m.result || from + seconds < m.ctx.t) this.playBehind(); return; }
    if (this.demo && (this.demo.left -= m.ctx.dt) <= 0) { this.nextClip(); return; }
    if (m.result && !this.over) this.over = this.env.performance.now();
    if (m.result && !this.demo && !this.arriving) { this.lingered = (this.lingered ?? 0) + m.ctx.dt; if (this.lingered > (this.game.linger ?? 1.2)) { this.lingered = 0; this.devices.wantsMouse = false; this.go('over', m.result); this.ui.deaf = 0.5; } }
    else this.lingered = 0;
    if (m.result && this.demo) this.demo.left = Math.min(this.demo.left, 1);
  }
  /**
   * Turns an event into a sound. heard is a table, { hit: 'thud', tick: null, crash: (e, app) => ({ as: 'thud', gain, pan }) },
   * or one function for them all, so that what happens far away can be quiet or left out.
   */
  hear(e) {
    if (this.behind) return;
    const h = this.game.heard; let how = typeof h === 'function' ? h(e, this) : h?.[e.name];
    if (typeof how === 'function') how = how(e, this);
    if (how === null || (how === undefined && typeof h === 'function')) return;
    if (how && typeof how === 'object') this.sound.play(how.as ?? e.name, { ...e, ...how }); else this.sound.play(how ?? e.name, e);
  }
  spare(i) { return ((this.spares ??= [])[i] ??= new Seat(i, this.actions, this.settings)); }
  /** Keeps a slow machine playable by drawing the 3D a little softer, and sharpens it again when there is room: sharp.js. */
  keepSharp(ms) {
    if (this.stage?.kind !== 'three' || this.game.keepSharp === false || this.byHand) return;
    const doc = this.env.document;
    if (this.eyes.frame(ms, { seen: !doc.hidden && doc.hasFocus?.() !== false, play: this.screen === 'play' })) { this.sharp = this.eyes.at; this.fit(); }
  }

  // ---- the picture ----
  /**
   * What lies over the picture, for pane.free: what game.takes says, and in play on glass the thumbs and buttons. They count from the start of a play
   * until the title, on the pause screen too, or the place would grow and shrink behind it. `thumbs: false` in there leaves them out.
   */
  taken() {
    if (this.demo || ['title', 'lobby', 'loading'].includes(this.screen)) this.thumbs = false; else if (this.screen === 'play') this.thumbs = true;
    const takes = (this.show && this.game.takes?.(this.pane, this)) || {}, { w, h } = this, { safe } = this.pane, { flipped, assists } = this.settings;
    if (!this.thumbs || !this.pane.touch || takes.thumbs === false) return { takes };
    const key = JSON.stringify([w, h, safe, flipped, assists]); if (key !== this.restFor) { this.restFor = key; this.rest = restOf(this.actions, w, h, safe, flipped, assists !== false); }
    return { takes, thumbs: this.rest };
  }
  paint(dt) {
    const { pane, ui, game } = this;
    try {
      pane.settle(dt);
      if (this.show && this.stage && !this.blind) this.show.draw(this.match?.world ?? null, this.screen === 'play' || this.behind ? this.clock.alpha : 1, this, dt);
      pane.clear();
      if (this.noui && this.screen === 'play') return;
      const own = game.screens?.[this.screen];
      if (own) own(ui, pane, this, dt);
      else if (this.screen === 'dev') devScreen(ui, pane, this);
      else { this.plain.add(this.screen); (plain[this.screen] ?? plain.other)(ui, pane, this); }
      if (this.screen === 'play' && !this.demo && this.touching && !game.drawsTouch) { this.plain.add('touch buttons'); plain.touch(pane, this); }
      if (this.meter) plain.meter(pane, this);
    } catch (e) { if (this.errors.length < 50) this.fail(e); }
  }

  // ---- the demo loop, and filming ----
  allRobots(match, bots, seed = 1) { const names = [bots].flat(); return rivalsFor(this.game, match, seed).map((r, i) => r ?? new Robot(this.game, mindOf(this.game, names[i % names.length]), i, seed)); }
  clipSetup(clip) { const c = startOf(this.game, clip); return { seed: c.seed ?? 1, options: { ...this.game.optionsFor?.(this), ...c.options }, seats: c.seats ?? 1, numbers: { ...this.numbers, ...c.numbers } }; }
  /** A clip's world and who plays it. `from: 20` begins it twenty seconds in, stepped at once: somebody's own play is seldom at its best in its first seconds. */
  clipPlay(clip) {
    const m = new Match(this.game, this.clipSetup(clip)); startOf(this.game, clip).set?.(m.world, m.ctx); const robots = this.allRobots(m, clip.bot ?? 'able', m.seed);
    for (let left = Math.round((clip.from ?? 0) / m.ctx.dt); left > 0 && !m.result; left--) m.step(robots.map((r) => r.intent(m)));
    return [m, robots];
  }
  startDemo(name = null, asked = null) {
    const names = Object.keys(this.game.clips ?? {});
    if (!names.length) return;
    this.demo = { names, at: name ? names.indexOf(name) : 0, asked };
    this.runClip();
  }
  runClip() {
    const d = this.demo, name = d.names[d.at], clip = this.game.clips[name];
    d.name = name; d.left = clip.seconds ?? 8;
    this.begin(...this.clipPlay(clip)); this.screen = 'play'; this.ui.leave();
    this.game.onScreen?.('demo', this);
  }
  nextClip() { const d = this.demo; if (d.asked) { const done = d.asked; this.demo = null; this.match = null; this.go('title'); done(); return; } d.at = (d.at + 1) % d.names.length; this.runClip(); }
  endDemo() { this.demo = null; this.match = null; this.go('title'); }

  // ---- the door: how tools, tests and agents play and look ----
  door() {
    const app = this, { env, game } = this;
    env.attract = { clips: Object.keys(game.clips ?? {}), play: (name) => new Promise((ok) => app.startDemo(name, ok)) };
    env.__game = {
      app, id: game.id, title: game.title, views: Object.keys(game.views ?? {}), robots: Object.keys({ ...game.bots, ...ANY_BOTS }),
      get screen() { return app.screen; }, get world() { return app.match?.world ?? null; }, get result() { return app.match?.result ?? null; }, get errors() { return app.errors.map(String); },
      /** What three.js still had to build after loading, each a moment when a real card stands still: { t, screen, what, pipeline }. Without a pipeline only the shaders were written, which is quicker. */
      get late() { return app.stage?.late ?? []; },
      hash: () => app.match?.hash() ?? null,
      /** Takes time into your own hands: from here only frame() and step() move it. */
      byHand(on = true) { app.byHand = on; app.last = env.performance.now(); },
      frame(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) app.frame(dt); },
      step(n = 1) { for (let i = 0; i < n; i++) app.step(); app.paint(0); },
      /** Presses an action the way a player would: press('jump'), press('fire', 0.5) */
      press(name, seconds = 0.05) { const s = app.devices.seats[0], id = s.actions[name] ? `do:${name}` : `do:menu.${name}`; s.set(id, 1, null, true); this.frame(Math.max(1, Math.round(seconds * 60))); s.set(id, 0, null, true); this.frame(1); },
      /** Lets a robot from game.bots hold the seats, or gives them back with null. */
      robot(name, seed = 1) { app.stand = name ? app.devices.seats.map((s, i) => { const r = new Robot(game, mindOf(game, name), i, seed, s.device); r.seat.glass = () => s.project; return r; }) : null; },
      /** Opens a named view: the same seed, the same robot, the same moment, every time. Or another moment of it, so many seconds in. */
      async view(name, goOn = false, seconds = null) { await app.openView(name, goOn, seconds); },
    };
  }
  /**
   * Opens a named view. The play is stepped to a second and a half before its moment without drawing: `hurrying` is true
   * meanwhile. From there it goes frame by frame, as in play, with a quiet stage, so that what the show keeps in draw()
   * (trails, puffs, springs, the camera) is where a player would see it. show.settle(app), if there is one, comes last.
   * `goOn` leaves the robots at the controls, to film what comes next. A screen's own name works without a view, and so does 'tape:<word>', a play
   * that was kept: it opens where that ends.
   */
  async openView(name, goOn = false, seconds = null) {
    if (name === 'loading' && !this.game.views?.loading) { this.match = null; this.demo = null; this.loading = { say: this.loading.say === 'Ready' ? 'Loading' : this.loading.say, part: 0.6 }; this.go('loading'); return; }
    const bare = ['title', 'settings', 'controls', 'lobby', 'play', 'pause', 'over', 'dev'].includes(name) || this.game.screens?.[name] ? { screen: name, match: ['play', 'pause', 'over', 'dev'].includes(name) } : null;
    const v = this.game.views?.[name] ?? (keptOf(this.game, name) ? { bot: name } : bare && (bare.match ? { ...bare, match: true, bot: playerOf(this.game), seconds: name === 'over' ? this.game.lasts ?? 180 : 3 } : bare));
    if (!v) throw new Error(`No view called "${name}". There are: ${Object.keys({ ...this.game.views, ...this.game.screens }).join(', ')}`);
    this.demo = null; this.stand = null; this.errors.length = 0; this.keeper.show(v.kept); this.ledger.show(v);
    const screen = v.screen ?? 'play', data = v.data ?? null;
    if (v.match === false || (['title', 'settings', 'controls', 'loading'].includes(screen) && !v.bot)) { this.match = null; this.go(screen, data); }
    else {
      const dice = Math.random; Math.random = makeRng('view');   // a show may roll dice: the same view must be the same picture
      try { this.playTo(name, seconds === null ? v : { ...v, seconds, until: null, later: 0 }, data, goOn); } finally { Math.random = dice; }
      if (this.screen !== screen) this.go(screen, screen === 'over' ? this.match?.result ?? data ?? {} : data);
    }
    await v.after?.(this);
    if (this.show?.settle) await this.show.settle(this);
  }
  /** Plays a view up to its moment: once by itself, to learn when that is and what the robots did, then again with the show. */
  playTo(name, v, data, goOn) {
    const setup = this.clipSetup(v), { set } = startOf(this.game, v), fresh = () => { const m = new Match(this.game, setup); set?.(m.world, m.ctx); return [m, this.allRobots(m, v.bot ?? 'idle', m.seed)]; };
    // the check opens every view in four places, and this first run is the same in each: `runs` keeps it for all of them. A game whose own `options` go by the screen has another in each
    const { did, end } = this.runs ? this.runs(JSON.stringify([name, v.bot, v.seconds, v.later, setup, this.game.options]), () => this.learn(name, v, fresh)) : this.learn(name, v, fresh), [match, robots] = fresh(), runs = (m) => !m.result || (v.later && this.game.goesOn);
    const left = Array.isArray(v.bot) ? v.bot.slice(match.people) : []; if (left.length) this.env.console?.warn?.(`View "${name}": it names ${v.bot.length} robots and is a play for ${match.people}, so nobody sees ${left.join(' and ')}. ${(this.game.seats?.most ?? 1) < v.bot.length ? `The game seats ${this.game.seats?.most ?? 1} at most (seats.most).` : `Say seats: ${v.bot.length} in it, or leave seats out.`}`);
    this.begun = setup; this.frames = 0;                       // a show may count frames, so they start from nothing too
    // to play on, the robots have to think for themselves about this world. If they don't, what they did in the first is enough
    this.begin(match, goOn ? robots : robots.map((r, i) => ({ intent: () => did[match.tick][i] })), { ghost: v.ghost ? this.ledger.shade(setup, v.ghost, v) : null });
    this.hurrying = this.arriving = true;                      // arriving: the end screen waits, however long after the end the moment is
    while (match.tick < did.length - LEAD && runs(match)) { for (const e of match.step(this.rivals.map((r) => r.intent(match)))) this.show?.on?.[e.name]?.(e, this); this.ghost?.follow(match.tick); this.show?.stepped?.(match.world, false); }
    this.hurrying = false;
    this.go('play', data);
    const { held, quiet } = this; this.held = false; this.quiet = this.sound.deaf = true;
    try {
      // a show may slow the clock for a blow, so there can be more frames than steps. If it stops the clock, the rest is only stepped
      for (let i = 0; match.tick < did.length && runs(match); i++) { this.clock.most = Math.min(6, did.length - match.tick); if (i < LEAD * 4) this.frame(this.coarse ? 1 / 20 : 1 / 60); else this.step(); }
    } finally { this.arriving = false; this.clock.most = 6; this.held = held; this.quiet = quiet; this.sound.deaf = false; }
    if (end && match.tick === did.length && match.hash() !== end) {
      const [m] = fresh(); for (const d of did) m.step(d); if (m.hash() !== end) throw new Error(MEDDLES(name));
      this.parted = [m.world, match.world];                      // for a tool that wants to say where
      this.env.console?.warn?.(`View "${name}": show.js changes the world while it draws, and a player's play would go another way than a robot's. Only the rules may.`);
    }
    this.rivals = goOn ? robots : robots.map((r, i) => (i < match.people ? null : r)); this.over = this.lingered = 0;
  }
  /** The first run: { did: what everybody pressed at each step, end: the world after the last of them }. */
  learn(name, v, fresh) {
    const [first, minds] = fresh(), steps = Math.round(longestOf(this.game, v) / first.ctx.dt), did = []; let there = !v.until;
    const taped = this.taping ? new Tape(this.actions, first.people, first.ctx.dt) : null;       // a play that is being taken down reads its presses off the tape, so both runs have to
    const one = () => { did.push(minds.map((r, i) => (taped && i < first.people ? taped.hear(i, r.intent(first)) : r.intent(first)))); taped?.heard([]); first.step(did.at(-1)); };
    // it only asks. One that changes the world changes it in this run and not in the next, and the picture would be of another play: so now and then it is looked at
    const asks = () => { const was = did.length % 60 === 1 ? first.hash() : null, yes = v.until(first.world); if (was && first.hash() !== was) throw new Error(MEDDLES(name)); return yes; };
    while (did.length < steps && !first.result) { one(); if (v.until && asks()) { there = true; break; } }
    if (!there) this.env.console?.warn?.(`View "${name}": its "until" never came true in ${(did.length * first.ctx.dt).toFixed(0)} s${first.result ? ', and the play ended first' : ''}. It shows the last moment instead.`);
    for (let left = Math.round((v.later ?? 0) / first.ctx.dt); left > 0 && (!first.result || (v.later && this.game.goesOn)); left--) one();     // the crowd leaves, it starts to rain
    return { did, end: v.until ? first.hash() : null };
  }
  /** Quiet, frames go by and the show draws them, but nobody will look: the canvases and the graphics card are asked for next to nothing. */
  get quiet() { return this.hush; }
  set quiet(on) { this.hush = on; if (this.pane) this.pane.quiet = on; if (this.stage) this.stage.quiet = on; }
  fullscreen() { const d = this.env.document; try { (d.fullscreenElement ? d.exitFullscreen() : this.root.requestFullscreen({ navigationUI: 'hide' }))?.catch?.(() => {}); } catch { /* the browser said no */ } }
}

/** Opens a game on the page. `stamp` is the build's own, for the play it keeps. @returns {Promise<App>} */
export const start = (game, where) => new App(game, where).open();
