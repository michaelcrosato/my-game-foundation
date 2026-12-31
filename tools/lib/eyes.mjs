// What a player sees while they play: whether the picture keeps them in it, what lies over them, and how long they had to see what came at them.
// A robot plays, and nothing is painted: only where things would be is written down. The show has to say where the player's own thing is:
//   hero: () => ({ x, y, z, r })       in 3D the middle of it in the world; in a flat game { x, y, r } on the screen in CSS pixels; null while it isn't
//                                      in play. r, half its height, may be left out. hero: 'eyes' says that the game is seen through the player's own eyes
//   threats: () => [{ id, name, x, y, z }]       if it likes, what can hurt them, in the same measure
import { Seat, Intent, spotOf } from '../../base/input/seat.js';
import { mindOf, copyOf, startOf } from '../../base/match.js';
import { Hands } from '../../base/tape.js';
import { makeRng } from '../../base/rng.js';
import { apart } from './feel.mjs';

// All of these are soft.
const BODY = 0.035;        // half of what a player takes up of the picture's shorter side, more or less: 25 px on a laptop, 14 on a phone
const EDGE = 0.05;         // nearer than this to the edge, half of it is cut off, and nothing can be seen coming from there
export const LOST = 1;            // seconds out of the picture at a stretch. A thing thrown up may be gone for a moment; after a second people look for it
export const SIGHT = 1;           // seconds. A quarter to see it, a quarter to choose, and half a one to get away
const FPS = 20;                   // frames a second. The rules take their 60 steps all the same, and the camera goes as on a slow phone

const none = () => {}, clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

/**
 * Puts a robot in the player's own seat, with the player's own pointer, so that the show and its camera do what they do for a person. (A robot
 * in a seat of its own is a demo to some shows, and they film a demo another way.) Takes the robot's name; give back what it answers to get up.
 */
export function sitDown(app, bot, seed = 1) {
  const seat = app.devices.seats[0], { game } = app, mind = mindOf(game, bot), memory = {}, rng = makeRng(`robot/${seed}/0`), point = pointerOf(app); let spot = null;
  Object.assign(seat.pointer, { x: 0.5, y: 0.5 });
  if (mind.kept) {                                          // a person's presses, kept: they are what they were, wherever this screen has its pointer
    const seats = Array.from({ length: app.match.people }, (_, i) => app.devices.seats[i] ?? app.spare(i));
    for (const [i, s] of seats.entries()) { const hands = new Hands(mind.kept, i, seat.actions, app.match.ctx.dt); s.sample = () => { const it = hands.intent(app.match), p = Object.values(it.data.p)[0]; if (p) { const at = p[2] && s.project ? spotOf(s.project, p[2], s.pointer) : null; [s.pointer.x, s.pointer.y] = at ? [at.x, at.y] : p; } s.stirs++; return it; }; }
    return () => { for (const s of seats) delete s.sample; };
  }
  seat.sample = (dt) => {
    const m = app.match, { pointer: p } = seat, want = { ...mind(m.world, 0, { rng, n: m.n, t: m.ctx.t, memory, ctx: m.ctx, actions: seat.actions, game }) };
    if (bot === 'edges') { const [x, y] = ROUND[Math.floor(m.ctx.t / 2) % ROUND.length]; want[point] = [p.x + clamp(x - p.x, -2 * dt, 2 * dt), p.y + clamp(y - p.y, -2 * dt, 2 * dt)]; }
    else if (seat.project && want[point]) {
      const at = typeof want[point].at === 'object' ? want[point].at : null, to = at ? Object.values(at) : Array.isArray(want[point]) ? want[point] : [want[point].x, want[point].y], under = seat.project(p.x, p.y), key = [...to, ...Object.values(under ?? {})].map((v) => (typeof v === 'number' ? v.toFixed(1) : v)).join();
      if (!spot || (key !== spot.key && m.tick >= spot.tick + 15)) spot = { ...(at ? spotOf(seat.project, at, p) ?? p : spotFor(m, seat, point, to)), key, tick: m.tick };
      const dx = spot.x - p.x, dy = spot.y - p.y, k = Math.min(1, (2 * dt) / (Math.hypot(dx, dy) || 1)); want[point] = [p.x + dx * k, p.y + dy * k];      // a hand takes half a second across the picture
    }
    if (Object.values(want).some(Boolean)) seat.stirs++;    // somebody is at the controls: some shows step back when nobody has been for a while
    seat.want(want); return Seat.prototype.sample.call(seat, dt);
  };
  return () => { delete seat.sample; seat.want({}); };
}
/** The one pointer of a game that has one. The whole picture is in its reach, so `edges` takes it round: robots never point where there is nothing to do, and people do. */
const pointerOf = (app) => Object.values(app.actions).find((a) => a.kind === 'point')?.name ?? null, ROUND = [[0.5, 0.04], [0.96, 0.04], [0.96, 0.5], [0.96, 0.96], [0.5, 0.96], [0.04, 0.96], [0.04, 0.5], [0.04, 0.04]];
/**
 * A robot points in the rules' own way, 0 to 1 over the whole place. A person puts the pointer where they see that place, and can't put it off the
 * picture. So spots of the picture are tried on copies of the world: the one that leaves it most like the robot's own point would is where it goes.
 */
function spotFor({ game, world, ctx }, seat, name, to) {
  const after = (p) => { const w = copyOf(world); game.step(w, { ...ctx, rng: makeRng('spot'), seats: Array.from({ length: ctx.count }, (_, i) => new Intent(i ? {} : { p: { [name]: p } })), say: none, offer: none, end: none }); return w; };
  const goal = after(to), best = { off: Infinity }, go = (u, v) => { const x = clamp(u, 0.04, 0.96), y = clamp(v, 0.04, 0.96), at = seat.project(x, y); let off = 0; for (const d of apart(after(at ? [x, y, at] : [x, y]), goal).values()) off += Math.abs(d); if (off < best.off) Object.assign(best, { x, y, off }); };
  go(seat.pointer.x, seat.pointer.y); for (let i = 0; i < 25; i++) go((i % 5) / 4, Math.floor(i / 5) / 4);
  for (let r = 0.125; r > 0.01; r /= 2) { const { x, y } = best; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) go(x + a * r, y + b * r); }
  return best;
}

/** Starts a play with a robot in the player's seat. The same bot, seed and options are the same play in every tool. */
export function playAs(app, o) { const { bot, seed, options = {}, seats, numbers, set } = startOf(app.game, o); if (numbers) Object.assign(app.numbers, numbers); app.play({ seed, options, seats }); if (set) { const { world, ctx } = app.match; set(world, ctx); app.show.begin?.(world, app); app.show.stepped?.(world, true); } return sitDown(app, bot, seed); }
/** Lets it run for so many seconds as the player sees them, or until it's over. `each` is asked after every frame. */
export function runFor(env, app, seconds, each = none) { const n = Math.round(seconds * FPS); let i = 0; for (; i < n && app.screen === 'play' && !app.match?.result && !app.errors.length; i++) { env.run(app, 1, 1 / FPS); each(1 / FPS); } return i / FPS; }

/** Where the player's own thing is, as the show has it: a function, or null in a game that is seen through their eyes or doesn't say. */
export const heroOf = (app) => (typeof app.show?.hero === 'function' ? () => app.show.hero(app) : null);

// ---- nothing is painted ----
const PATHS = ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'bezierCurveTo', 'quadraticCurveTo'];
const PAINT = ['fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'putImageData'];
const STATE = ['save', 'restore', 'translate', 'scale', 'rotate', 'transform', 'setTransform', 'resetTransform', 'setLineDash'];
const STYLE = { fillStyle: '#000000', strokeStyle: '#000000', globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0, shadowBlur: 0, shadowColor: 'rgba(0,0,0,0)', shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none', imageSmoothingEnabled: true, imageSmoothingQuality: 'low', font: '10px sans-serif', letterSpacing: '0px' };
const see = (style) => { if (typeof style !== 'string') return 0; const a = style.match(/^(?:rgba|hsla)\(.*[,/]\s*([\d.]+)\s*\)$/); return a ? +a[1] : style[0] === '#' && style.length === 9 ? parseInt(style.slice(7), 16) / 255 : 1; };      // how solid a colour is. Something shaded off is a shadow, not a tray

let muted = false;
/**
 * Every canvas forgets how to paint, for good: a game draws a thousand shapes a frame, and here nobody looks. That makes the plays several
 * times cheaper. Letters are still measured, and the pane's canvas still knows where it is. Answers the boxes that are filled there in a frame.
 */
function mute(app) {
  const { pane, stage } = app, c = pane.ctx, P = Object.getPrototypeOf(c), boxes = [], put = (o, k, value) => Object.defineProperty(o, k, { value, writable: true, configurable: true });
  if (!muted) {
    muted = true;
    // letters are measured for real, once each: a game writes the same words sixty times a second
    const { measureText } = P, spare = app.env.document.createElement('canvas').getContext('2d'), sets = ['font', 'letterSpacing'].map((k) => [k, Object.getOwnPropertyDescriptor(P, k).set]), wide = new Map();
    put(P, 'measureText', function (words) { const key = `${this.font}|${this.letterSpacing}|${words}`; let w = wide.get(key); if (!w) { for (const [k, set] of sets) set.call(spare, this[k]); wide.set(key, (w = measureText.call(spare, words))); } return w; });
    for (const k of [...PATHS, ...PAINT, ...STATE]) put(P, k, none);
    for (const k in STYLE) put(P, k, STYLE[k]);
    for (const k of ['createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern']) put(P, k, () => ({ addColorStop: none, setTransform: none }));
  }
  let m = [1, 0, 0, 1, 0, 0], path = null; const kept = [];
  const at = (x, y) => { const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; path = path ? [Math.min(path[0], X), Math.min(path[1], Y), Math.max(path[2], X), Math.max(path[3], Y)] : [X, Y, X, Y]; };
  const by = (a, b, d, e, x, y) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * d + m[2] * e, m[1] * d + m[3] * e, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; };
  const lay = (solid) => { if (path && c.globalAlpha * solid >= 0.35) boxes.push({ x: path[0] / pane.dpr, y: path[1] / pane.dpr, w: (path[2] - path[0]) / pane.dpr, h: (path[3] - path[1]) / pane.dpr }); };
  const slab = (x, y, w, h, solid) => { const was = path; path = null; at(x, y); at(x + w, y); at(x, y + h); at(x + w, y + h); lay(solid); path = was; }, round = (x, y, r, q = r) => { at(x - r, y - q); at(x + r, y + q); };
  const own = {
    save() { kept.push([m, c.globalAlpha, c.fillStyle]); }, restore() { if (kept.length) [m, c.globalAlpha, c.fillStyle] = kept.pop(); },
    translate: (x, y) => by(1, 0, 0, 1, x, y), scale: (x, y) => by(x, 0, 0, y, 0, 0), rotate: (a) => by(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0), transform: by,
    setTransform(a, ...r) { m = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, ...r]; }, resetTransform() { m = [1, 0, 0, 1, 0, 0]; }, getTransform: () => new DOMMatrix(m),
    beginPath() { path = null; }, moveTo: at, lineTo: at, rect(x, y, w, h) { at(x, y); at(x + w, y); at(x, y + h); at(x + w, y + h); }, roundRect(x, y, w, h) { own.rect(x, y, w, h); }, arc: (x, y, r) => round(x, y, r), ellipse: (x, y, r, q) => round(x, y, r, q),
    arcTo(a, b, x, y) { at(a, b); at(x, y); }, bezierCurveTo(a, b, d, e, x, y) { at(a, b); at(d, e); at(x, y); }, quadraticCurveTo(a, b, x, y) { at(a, b); at(x, y); },
    fill(p) { if (typeof p !== 'object') lay(see(c.fillStyle)); }, fillRect: (x, y, w, h) => slab(x, y, w, h, see(c.fillStyle)), clearRect() { boxes.length = 0; },
    drawImage(img, ...a) { const [x, y, w, h] = a.length > 4 ? a.slice(4) : a; slab(x, y, w ?? img.width, h ?? img.height, 1); },
  };
  for (const k in own) put(c, k, own[k]);
  if (stage?.kind === 'three') stage.renderer.render = none;
  return boxes;
}

// ---- watching ----
/**
 * Robots play, one after another, and every frame is asked where things are. Call it last: it takes the paint away.
 * @param {{ plays:{ bot:string, seed:any }[], seconds:number, options?:object }} o
 */
export function watch(env, app, { plays, seconds, options = {} }) {
  const { show, stage, pane } = app, boxes = mute(app), three = stage.kind === 'three', lost = [], places = new Map(), frames = [], spots = [], met = [], errors = []; let eye = null, of = 0, out = 0, edge = 0;
  app.keeper.tick = none; app.sound.deaf = true; pane.log = [];
  if (three) { const film = (scene, camera) => { eye = camera; stage.shape(camera); scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld(); }; stage.draw = film; stage.split = (parts) => film(parts[0].scene, parts[0].camera); }
  if (show.hero === 'eyes') return { hero: false, eyes: true }; if (!heroOf(app)) return { hero: false, ...likeHero(env, app, { ...plays[0], options }, () => eye) };
  const v = three && new stage.THREE.Vector3(), { w: W, h: H } = app, short = Math.min(W, H), usual = BODY * short;
  /** Where a thing is on the glass, and how big, in CSS pixels. */
  const onGlass = (o) => {
    if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.y) || (three && !eye)) return null; if (!three) return { x: o.x, y: o.y, r: o.r ?? usual, behind: false };
    const deep = -v.set(o.x, o.y, o.z).applyMatrix4(eye.matrixWorldInverse).z, r = o.r ? (o.r * eye.projectionMatrix.elements[5] * H) / 2 / (eye.isPerspectiveCamera ? Math.max(deep, 0.01) : 1) : usual, behind = deep <= 0 ? -1 : 1;
    v.applyMatrix4(eye.projectionMatrix); return { x: ((v.x * behind + 1) * W) / 2, y: ((1 - v.y * behind) * H) / 2, r, behind: deep <= 0 };
  };
  const inside = (q, by = 0) => q && !q.behind && q.x >= by && q.y >= by && q.x <= W - by && q.y <= H - by, wayOut = (p) => (p.behind ? 'behind the camera' : [['off the left', -p.x], ['off the right', p.x - W], ['off the top', -p.y], ['off the bottom', p.y - H]].sort((a, b) => b[1] - a[1])[0][0]);
  if (pointerOf(app)) plays = [...plays, { bot: 'edges', seed: plays[0].seed }];
  for (const { bot, seed } of plays) {
    const up = playAs(app, { bot, seed, options }), foes = new Map(); let gone = null; eye = null;
    runFor(env, app, bot === 'edges' ? ROUND.length * 2 : seconds, (dt) => {
      const t = app.match?.ctx.t ?? 0, p = onGlass(show.hero(app)); if (!p) { gone = null; return; }
      of += dt; if (!inside(p)) { out += dt; if (!gone) lost.push((gone = { bot, seed, t, long: 0, way: wayOut(p) })); gone.long += dt; } else { gone = null; if (!inside(p, EDGE * short)) edge += dt; }
      // what comes at them: how long each was in the picture before it first came within an arm's length
      for (const f of show.threats?.(app) ?? []) { const q = onGlass(f), id = f.id ?? f.name; if (!q) continue; let k = foes.get(id); if (!k) foes.set(id, (k = { name: f.name ?? 'something', from: !inside(q, EDGE * short), seen: 0 })); if (k.met) continue; if (inside(q)) k.seen += dt; if (Math.hypot(q.x - p.x, q.y - p.y) < 0.1 * short + p.r) { k.met = true; met.push({ ...k, bot, seed, t }); } }
      if (!inside(p)) return;
      // what is on the glass: words, trays, buttons and thumbs, each known by its place there
      const on = [], words = pane.log.filter((w) => w.alpha > 0.3 && w.full.trim()), quote = (w) => `"${w.full.length > 28 ? `${w.full.slice(0, 27)}…` : w.full}"`, disc = (o) => ({ x: o.x - o.r * 0.8, y: o.y - o.r * 0.8, w: o.r * 1.6, h: o.r * 1.6 });
      const lies = (kind, what, box, fixed = false) => {
        const id = `${kind} ${Math.round((box.x + box.w / 2) / 8)},${Math.round(box.y / 8)}`; let k = places.get(id); if (!k) places.set(id, (k = { fixed, time: 0, says: new Map(), box, x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity })); if (k.last === of) return;
        if (Math.round(k.time / dt) % 10 === 0) { const w = typeof what === 'function' ? what(box) : what; k.says.set(w, (k.says.get(w) ?? 0) + 1); }
        k.last = of; k.time += dt; k.x0 = Math.min(k.x0, p.x); k.x1 = Math.max(k.x1, p.x); k.y0 = Math.min(k.y0, p.y); k.y1 = Math.max(k.y1, p.y); on.push([k, shared(box, { x: p.x - p.r, y: p.y - p.r, w: 2 * p.r, h: 2 * p.r }) >= 0.25]);
      };
      const tray = (b) => { const its = words.find((w) => w.x + w.w / 2 > b.x && w.x + w.w / 2 < b.x + b.w && w.y + w.h / 2 > b.y && w.y + w.h / 2 < b.y + b.h); return its ? quote(its) : 'a tray or a picture'; };
      for (const w of words) lies('words', quote(w), w);
      for (const b of boxes) if (b.w * b.h < 0.45 * W * H && b.w * b.h > 9 * usual * usual) lies('tray', tray, b);
      if (app.touching) { const L = app.devices.touch.layout; for (const b of L.buttons) if (!b.lost) lies(b.name, `the ${b.say} button`, disc(b), true); for (const s of L.sticks) lies(s.side, `the ${s.side === 'L' ? 'left' : 'right'} thumb`, disc(s), true); }
      frames.push([on, dt]); spots.push(p);
    });
    up(); if (app.errors.length) { errors.push({ bot, seed, e: app.errors[0] }); app.errors.length = 0; }
  }
  if (three && !of && !errors.length && likeHero(env, app, { ...plays[0], options }, () => eye).eyes) return { hero: false, eyes: true };      // hero: () => null is another way to say so
  // A name over your head, a number that flies up: those are yours, and go where you go. What lies in the way stays where it is while you go somewhere
  // else. So a thing counts when its place on the glass had it while you were in unlike places, and had it for longer than a wink. If you never leave
  // the middle of the picture that can't be told, and then all that is there for longer than a wink counts.
  const far = (o) => Math.max(o.x1 - o.x0, o.y1 - o.y0) > 4 * usual, stays = (k) => k.time > 0.7, whole = spots.reduce((o, p) => ({ x0: Math.min(o.x0, p.x), x1: Math.max(o.x1, p.x), y0: Math.min(o.y0, p.y), y1: Math.max(o.y1, p.y) }), { x0: W, x1: 0, y0: H, y1: 0 }), still = !far(whole);
  const sum = (counts) => { const by = new Map(); let time = 0; for (const [on, dt] of frames) { const all = on.filter(([k, over]) => stays(k) && counts(k, over)); if (!all.length) continue; time += dt; for (const w of new Set(all.map(([k]) => (k.name ??= [...k.says].sort((a, b) => b[1] - a[1])[0][0])))) by.set(w, (by.get(w) ?? 0) + dt); } return { time, by: [...by].sort((a, b) => b[1] - a[1]) }; };
  // where the play is: where you were for all but the rarest tenth of the time, and a sixth of the picture round about
  const mid = (key, at) => { const l = spots.map((p) => p[key]).sort((a, b) => a - b); return l[Math.floor(at * (l.length - 1))] ?? 0; }, ground = { x: mid('x', 0.05) - short / 6, y: mid('y', 0.05) - short / 6, w: mid('x', 0.95) - mid('x', 0.05) + short / 3, h: mid('y', 0.95) - mid('y', 0.05) + short / 3 };
  lost.sort((a, b) => b.long - a.long);
  return { hero: true, plays: plays.length, of, out, edge, lost, met, errors, threats: typeof show.threats === 'function', over: sum((k, over) => over && (k.fixed || still || far(k))), amid: sum((k) => shared(k.box, ground) >= 0.05) };
}
/** How much of b lies under a, 0 to 1. */
const shared = (a, b) => (Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))) / (b.w * b.h || 1);

/**
 * A game that doesn't say who the player is, though its world has one thing that plainly is: called me, or the only one with a place and a speed, and
 * it moves: { like: its name }. Or { eyes: true }, when the camera goes where that goes, no further off than a head from its feet, and looks out from
 * there: then it is seen through the player's own eyes, and no picture can lose them. (A camera right overhead looks down on them.)
 */
function likeHero(env, app, o, camera) {
  const up = playAs(app, o), find = () => { const w = app.match?.world ?? {}, placed = (k) => w[k] && typeof w[k] === 'object' && Number.isFinite(w[k].x) && (Number.isFinite(w[k].y) || Number.isFinite(w[k].z)), some = Object.keys(w).filter((k) => placed(k) && Number.isFinite(w[k].vx)); return ['me', 'you', 'hero', 'player'].find(placed) ?? (some.length === 1 ? some[0] : null); }, name = find();
  let far = 0, frames = 0, within = 0; const HEAD = 3, LEAN = 1;      // units of the world, metres in nearly every game: how high eyes may be over the ground they stand on, and how far a bob or a lean takes them aside
  if (name) { const { x, y = 0, z = 0 } = app.match.world[name]; runFor(env, app, 6, () => { const m = app.match?.world?.[name]; if (!m) return; far = Math.max(far, Math.abs(m.x - x), Math.abs((m.y ?? 0) - y), Math.abs((m.z ?? 0) - z));
    const e = camera()?.matrixWorld?.elements; frames++; if (!e) return; const [mz, foot] = Number.isFinite(m.z) ? [m.z, m.y ?? 0] : [m.y, 0], high = e[13] - foot; if (Math.hypot(e[12] - m.x, e[14] - mz) < LEAN && high > -LEAN && high < HEAD && Math.abs(e[9]) < 0.95) within++; }); }
  up(); app.errors.length = 0; return far > LEAN && within > frames * 0.9 ? { eyes: true } : { like: far > 0 ? name : null };
}
