// Real Web Audio with no speakers. fake-sound.mjs checks that the calls are legal; this one makes the sound: the engine is
// node-web-audio-api, written in Rust to the same standard as a browser's, and it renders in step with the game's frames.
//
// Where it isn't a browser:
// - Its compressor gets the make-up gain wrong when the knee is soft (it adds half the knee to the threshold first), and turns
//   everything down by some dB. With knee 0, as in base/sound.js, it agrees with the standard. A game with a soft-kneed
//   compressor of its own sounds quieter here than it will.
// - A browser clamps what goes over 1 at the speaker. Here it is kept, so that it can be measured.
// - Two runs differ in the last bit of a sample: it adds its nodes up in no fixed order. No number here is that fine.
// - Time stands on the next 128 samples (2.7 ms) after each frame. A real page is less even than that, never more.
import { openGame, loadGame, PLACES } from './open.mjs';
import { Sound } from '../../base/sound.js';
import { makeRng } from '../../base/rng.js';

export const RATE = 48000, LEAD = 0.3;                     // a sound on its own starts after LEAD: by then the buses have settled
/** The engine, or one plain line about why it isn't there. */
export async function engine() {
  try { return { lib: await import('node-web-audio-api') }; }
  catch (e) { const m = String(e?.message ?? e).split('\n')[0]; return { why: /Cannot find (package|module) 'node-web-audio-api'/.test(m) ? 'node-web-audio-api is not installed: npm install.' : `node-web-audio-api can't start here (${m.slice(0, 160)}). On Linux it needs libasound2 and libpipewire-0.3.` }; }
}

/** An audio context that stops at every frame and lets the game move. tap() keeps a bus on a channel of its own, to measure it apart. */
function inStep(lib, { seconds, channels }) {
  const ac = new lib.OfflineAudioContext(channels, Math.ceil(seconds * RATE), RATE), own = lib.OfflineAudioContext.prototype;
  const merge = ac.createChannelMerger(channels); merge.connect(ac.destination);
  const pair = (node, channel) => { const g = ac.createGain(), split = ac.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; node?.connect(g); g.connect(split); split.connect(merge, 0, channel); split.connect(merge, 1, channel + 1); return g; }, out = pair(null, 0);      // explicit, or one channel would come out left only
  // the game must not notice: to it this is a context that plays, and whose speaker is `out`
  Object.defineProperties(ac, { state: { get: () => 'running' }, destination: { value: out }, resume: { value: async () => {} }, suspend: { value: async () => {} } });
  return {
    ac, pair, tap: (node, channel) => node.connect(merge, 0, channel),
    async render(frame = null) {
      let broke = null;
      if (frame) {
        for (let i = 1; i / 60 < seconds - 0.01; i++) own.suspend.call(ac, i / 60).then(async () => { try { if (!broke) await frame(i); } catch (e) { broke = e; } own.resume.call(ac); }, () => { broke ??= new Error('The sound engine started before it was told where to stop. Run it again.'); });
        await new Promise((ok) => setTimeout(ok, 150));    // the stops are booked on another thread, and all must be there before it starts
      }
      const b = await own.startRendering.call(ac); if (broke) throw broke;
      return Array.from({ length: channels }, (_, c) => b.getChannelData(c).slice());      // a copy: the engine takes its memory back when b is forgotten
    },
  };
}
/** One sound by itself, through the base's own buses and limiter. Channels: left, right, and what goes into the limiter. */
function alone(lib, settings, seconds, put) {
  const step = inStep(lib, { seconds, channels: 3 }), s = new Sound({ AudioContext: function () { return step.ac; }, addEventListener() {}, setTimeout() {}, clearTimeout() {} }, { ...settings });
  put(s); s.wake(); step.tap(s.master, 2); return { s, step };
}

/**
 * Plays a game with robots and keeps everything it sounds like.
 * @param {{ name:string, view?:any, seconds:number }[]} parts moments to play on from, one after the other. No view is a fresh play.
 * @returns what the player hears (left, right), the buses apart, every sound with some examples of it alone, and when it was played
 */
export async function listen(lib, id, parts, { examples = 14, bot = 'able' } = {}) {
  Math.random = makeRng('ears');                           // shows and sounds may roll dice; the same call must give the same picture
  const seconds = parts.reduce((s, p) => s + p.seconds, 0), step = inStep(lib, { seconds: seconds + 0.02, channels: 7 }), { ac } = step;
  const defined = new Map(), steady = new Map(), hits = [], starts = [], events = new Map(); let app = null, env = null, now = null, why = null, sources = 0;
  for (const k of ['createOscillator', 'createBufferSource', 'createConstantSource']) { const make = ac[k].bind(ac); Object.defineProperty(ac, k, { value: () => { sources++; return make(); } }); }

  const game = await loadGame(id), show = game.show;
  game.show = (a, stage, tell) => { app = a; unseen(stage); unseen({ ctx: a.pane.ctx }); follow(a.sound); return show.call(game, a, stage, tell); };
  ({ env } = await openGame(id, PLACES.laptop, { sound: () => ({ AudioContext: function () { return ac; }, OfflineAudioContext: lib.OfflineAudioContext }) }));
  game.show = show;
  const timers = new Map(); let ticket = 0;                // a page's timers, on the game's time: a real second here is ten in there
  env.setTimeout = (f, ms = 0) => { timers.set(++ticket, { f, at: env.time + ms }); return ticket; }; env.clearTimeout = (i) => timers.delete(i);

  function follow(sound) {
    const define = sound.define.bind(sound), play = sound.play.bind(sound), last = sound.steady.bind(sound), hold = sound.hold.bind(sound), hear = app.hear.bind(app);
    app.hear = (e) => { why = e.name; hear(e); why = null; };
    sound.play = (name, o = {}) => { if (app.hurrying) return null; now = o; return play(name, o); };
    sound.define = (name, make, how = {}) => {
      const d = { name, bus: how.bus ?? 'effects', solos: [], plays: 0 }; defined.set(name, d);
      d.solo = () => alone(lib, app.settings, 8, (s) => s.define(name, make, how));
      define(name, (a, out, t, o) => {
        const was = sources, made = make(a, out, t, o); if (sources === was) return made;      // too far away, or nothing to say
        d.plays++; if (d.bus !== 'music') out.connect(plain);
        const hit = { name, t, at: ac.currentTime, gain: now.gain ?? 1, why, solo: -1 }; hits.push(hit);
        if (why) events.set(why, (events.get(why) ?? new Set()).add(name));
        // it is built a second time here and now, for its own render, because it may read the world as it is at this moment
        if (d.solos.length < examples && (d.plays <= 6 || d.plays >= d.next)) { d.next = Math.ceil(d.plays * 1.5) + 1; const one = d.solo(); one.s.play(name, { ...now, wait: LEAD }); hit.solo = d.solos.length; d.solos.push({ step: one.step, o: now, hit }); }
        return made;
      }, how);
    };
    sound.steady = (name, make, how = {}) => { steady.set(name, { name, bus: how.bus ?? 'effects', make, how, held: [] }); last(name, make, how); };
    sound.hold = (name, o = {}) => { const s = steady.get(name); if (s && ac.currentTime > 0) s.held.push({ t: ac.currentTime, o: { ...o } }); hold(name, o); const live = sound.running.get(name)?.live; if (s && live && !s.live) { s.live = true; if (s.bus !== 'music') live.out.connect?.(plain); } };
  }
  const plain = ac.createGain(); step.tap(plain, 6);       // every defined and steady effect, to tell them from what a game wires to the buses itself

  const open = async (part) => {
    game.views = { ...game.views, 'the ears': part.view ?? { seed: 1, bot, seconds: 0 } };
    await app.openView('the ears', true); env.__game.robot([part.view?.bot ?? bot].flat()[0], 2); part.ended = 0;
  };
  await open(parts[0]); app.sound.wake();
  step.tap(app.sound.buses.music, 2); step.tap(app.sound.buses.effects, 3); step.tap(app.sound.buses.voice, 3);
  step.pair(app.sound.master, 4);
  let part = 0, ends = parts[0].seconds; starts.push({ t: 0, name: parts[0].name });
  const heard = await step.render(async () => {
    if (ac.currentTime >= ends && parts[part + 1]) { part++; starts.push({ t: ends, name: parts[part].name }); ends += parts[part].seconds; await open(parts[part]); }
    env.run(app, 1); for (const [i, t] of timers) if (t.at <= env.time) { timers.delete(i); t.f(); }
    if (app.screen === 'over' && !parts[part].view?.screen && (parts[part].ended += 1 / 60) > 3.5) { parts[part].ended = 0; app.again(); }   // another go, as a player would
  });
  if (app.errors.length) throw app.errors[0];

  // now each sound by itself
  for (const d of defined.values()) {
    if (!d.plays) { const one = d.solo(); try { one.s.play(d.name, { wait: LEAD }); d.solos.push({ step: one.step, o: {}, guess: true }); } catch { /* it needs what only a play gives it */ } }
    for (const s of d.solos) { const all = await s.step.render(); let end = all[0].length; while (end > RATE && Math.abs(all[0][end - 1]) < 2e-6 && Math.abs(all[1][end - 1]) < 2e-6) end--; s.sound = all.map((x) => x.slice(0, end + 4800)); s.step = null; }
  }
  for (const s of steady.values()) {
    const long = Math.min(240, s.held.length), sum = [0]; s.held.forEach((h, i) => sum.push(sum[i] + (h.o.gain ?? 1)));
    let at = 0; for (let i = 0; i + long < sum.length; i += 10) if (sum[i + long] - sum[i] > sum[at + long] - sum[at]) at = i;      // its loudest four seconds
    s.most = long ? (sum[at + long] - sum[at]) / long : 0; s.solos = []; if (!s.most) continue;
    const one = alone(lib, app.settings, long / 60 + 0.5, (x) => x.steady(s.name, s.make, s.how));
    s.solos.push({ o: s.held[at + (long >> 1)].o, sound: await one.step.render((i) => { const h = s.held[at + i - 12]; if (i >= 12 && i < 12 + long) one.s.hold(s.name, h.o); else if (i >= 12 + long) one.s.quiet(); }) });
  }
  const [left, right, music, effects, inLeft, inRight, ofDefined] = heard;
  return { game, seconds, left, right, music, effects, inLeft, inRight, ofDefined, defined: [...defined.values()], steady: [...steady.values()], hits, starts, events, missing: [...app.sound.missing], settings: app.settings };
}
/** The show has to draw, because games steer their sounds from draw(). Nobody looks, so nothing is painted: it is ten times as quick. */
function unseen(stage) {
  const off = () => {};
  if (stage.kind === 'three') { stage.draw = (scene, camera) => { stage.shape(camera); camera.updateMatrixWorld(); }; stage.split = (all) => all.forEach((p) => stage.shape(p.camera, p.w * stage.w, p.h * stage.h)); stage.ready = async () => {}; }
  if (stage.ctx) for (const k of ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'clip', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect']) stage.ctx[k] = off;
}
