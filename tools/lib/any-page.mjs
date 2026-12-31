// Opens any .html file whose game draws on canvases, in the stand-in page, with time moved on by hand.
// It runs the page's own scripts. Words and boxes made of HTML don't show here: there is no layout.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, PLACES } from './open.mjs';
import { standIn, makeCanvas } from './stand-in.mjs';
import { needs3D } from './needs3d.mjs';

const real = { setTimeout: globalThis.setTimeout, setImmediate: globalThis.setImmediate, now: Date.now };
export const breathe = (ms = 0) => new Promise((ok) => (ms ? real.setTimeout(ok, ms) : real.setImmediate(ok)));

export async function openPage(file, { at = 'laptop', near = ROOT } = {}) {
  const place = PLACES[at], html = fs.readFileSync(file, 'utf8'), { three, gpu } = needs3D(html);
  const env = await standIn({ w: place.w, h: place.h, dpr: place.dpr, safe: place.safe, gpu });
  const errors = [], put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  process.on('unhandledRejection', (e) => errors.push(String(e?.stack ?? e))); process.on('uncaughtException', (e) => errors.push(String(e?.stack ?? e)));

  // the page's clock is ours: frames, timers and the time of day all move with run()
  let frames = new Map(), timers = new Map(), ticket = 0; const born = real.now();
  put('requestAnimationFrame', (f) => { frames.set(++ticket, f); return ticket; }); put('cancelAnimationFrame', (i) => frames.delete(i));
  put('setTimeout', (f, ms = 0, ...a) => { timers.set(++ticket, { f, a, at: env.time + (+ms || 0) }); return ticket; }); put('clearTimeout', (i) => timers.delete(i));
  put('setInterval', (f, ms = 0, ...a) => { timers.set(++ticket, { f, a, at: env.time + (+ms || 0), every: Math.max(1, +ms || 1) }); return ticket; }); put('clearInterval', (i) => timers.delete(i));
  Date.now = () => born + env.time;
  env.requestAnimationFrame = globalThis.requestAnimationFrame; env.cancelAnimationFrame = globalThis.cancelAnimationFrame; env.setTimeout = globalThis.setTimeout; env.clearTimeout = globalThis.clearTimeout;
  for (const k of ['AudioContext', 'OfflineAudioContext', 'matchMedia', 'focus', 'getComputedStyle', 'FontFace']) put(k, env[k]);
  put('webkitAudioContext', env.AudioContext); put('innerWidth', place.w); put('innerHeight', place.h); put('__cold', true);

  // canvases written into the page's own HTML
  const doc = globalThis.document, ids = new Map([['game', env.root]]), body = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  for (const m of body.matchAll(/<(\w+)[^>]*\sid=["']?([\w-]+)["']?[^>]*>/g)) if (!ids.has(m[2])) { const el = m[1] === 'canvas' ? makeCanvas(+(m[0].match(/width=["']?(\d+)/)?.[1] ?? 300), +(m[0].match(/height=["']?(\d+)/)?.[1] ?? 150)) : doc.createElement(m[1]); el.id = m[2]; ids.set(m[2], el); env.root.appendChild(el); }
  doc.getElementById = (id) => ids.get(id) ?? null; doc.querySelector = (s) => ids.get(s.replace(/^\w*#/, '')) ?? (s === 'canvas' ? env.root.children.find((c) => c.tagName === 'CANVAS') : null) ?? null;

  // pictures nobody will see aren't drawn: a second of play takes 60 frames, and software 3D is slow. Where things are is kept up all the same: a game may ask
  let skip = false;
  if (three) {
    const T = await import('three/webgpu');
    const quiet = (C, name) => { const was = C?.prototype?.[name]; if (was) C.prototype[name] = function (...a) { if (!skip) return was.apply(this, a); a[0]?.updateMatrixWorld?.(); a[1]?.updateMatrixWorld?.(); return undefined; }; };
    quiet(T.Renderer ?? Object.getPrototypeOf(T.WebGPURenderer), 'render'); quiet(T.RenderPipeline, 'render'); quiet(T.PostProcessing, 'render');
  }
  const js = [...html.matchAll(/<script(?![^>]*importmap)(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n;\n').replaceAll('<\\/script', '</script').replaceAll('<\\!--', '<!--');
  const temp = path.join(near, `.page-${process.pid}.mjs`); fs.writeFileSync(temp, js);
  const opening = import(pathToFileURL(temp).href).catch((e) => errors.push(String(e?.stack ?? e))).finally(() => fs.rmSync(temp, { force: true }));

  const frame = async (dt) => {
    env.time += dt * 1000;
    for (const [i, t] of [...timers]) if (t.at <= env.time) { if (t.every) t.at = env.time + t.every; else timers.delete(i); try { t.f(...t.a); } catch (e) { errors.push(String(e?.stack ?? e)); } }
    const now = frames; frames = new Map(); for (const f of now.values()) try { f(env.time); } catch (e) { if (errors.length < 50) errors.push(String(e?.stack ?? e)); }
    await breathe();
  };
  const go = async (seconds, draw) => { const n = Math.max(1, Math.round(seconds * 60)); for (let i = 0; i < n; i++) { skip = i < n - draw; await frame(1 / 60); } skip = false; };
  const page = {
    env, errors, at, place, opening,
    /** Lets the page's time go by. 3D isn't drawn meanwhile: picture() draws the frames it needs. */
    run: (seconds) => go(seconds, 0),
    async picture() { await go(2 / 60, 2); const c = env.root.children.filter((x) => x.tagName === 'CANVAS').sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0)); env.root.children = [...env.root.children.filter((x) => x.tagName !== 'CANVAS'), ...c]; return env.picture(); },
  };
  // loading: give it up to a minute and a half of real time
  let done = false; opening.then(() => { done = true; });
  const until = real.now() + 90000, door = () => globalThis.__game;
  while (real.now() < until && !errors.length) { await frame(1 / 60); await breathe(4); if (done && (door() ? !['loading'].includes(door().screen) : env.time > 4000)) break; }
  await go(0.5, 0);                                       // a title needs a few frames before it hears a press
  return page;
}

/** Hands: "hold KeyD 1.5, tap Space, stick L 0.7 0, wait 0.5, click 0.5 0.8, finger 1 0.2 0.8 0.35 0.8 1". Places are 0 to 1 across the screen. */
export async function act(page, words, each = async () => {}) {
  const { env } = page, W = () => env.innerWidth, H = () => env.innerHeight, pad = () => env.pad(who); let who = 0;
  const set = (k, on) => (/^Pad\d+$/.test(k) ? pad().set(+k.slice(3), on ? 1 : 0) : /^Mouse\d$/.test(k) ? env.mouse[on ? 'down' : 'up'](+k.slice(5)) : env.key(k, on, k === 'Space' ? { key: ' ' } : {}));
  for (const step of String(words).split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean)) {
    who = +(step.match(/^([1-4]):/)?.[1] ?? 1) - 1;           // "2:tap Pad0" is the second player's controller
    const [verb, ...a] = step.replace(/^[1-4]:\s*/, '').split(/\s+/), n = (i, or) => (a[i] === undefined ? or : +a[i]);
    if (verb === 'wait') await page.run(n(0, 0.5));
    else if (verb === 'tap') { set(a[0], true); await page.run(n(1, 0.05)); set(a[0], false); await page.run(0.05); }
    else if (verb === 'hold') { const keys = a.filter((k) => !/^[\d.]+$/.test(k)), s = +(a.find((k) => /^[\d.]+$/.test(k)) ?? 0.5); keys.forEach((k) => set(k, true)); await page.run(s); keys.forEach((k) => set(k, false)); await page.run(0.02); }
    else if (verb === 'down') set(a[0], true); else if (verb === 'up') set(a[0], false);
    else if (verb === 'stick') { pad().stick(a[0], n(1, 0), n(2, 0)); if (a[3]) { await page.run(+a[3]); pad().stick(a[0], 0, 0); } }
    else if (verb === 'mouse') { env.mouse.move(n(0, 0.5) * W(), n(1, 0.5) * H()); await page.run(0.03); }
    else if (verb === 'look') for (let i = 0; i < 10; i++) { env.mouse.by(n(0, 0) / 10, n(1, 0) / 10); await page.run(0.02); }
    else if (verb === 'click') { if (a.length > 1) { env.mouse.move(n(0) * W(), n(1) * H()); await page.run(0.03); } env.mouse.down(0); await page.run(0.05); env.mouse.up(0); await page.run(0.05); }
    else if (verb === 'finger') { const id = n(0, 1), x = n(1, 0.5) * W(), y = n(2, 0.5) * H(), s = +(a.at(-1)); env.finger.down(id, x, y); await page.run(0.03); if (a.length > 4) env.finger.move(id, n(3) * W(), n(4) * H()); await page.run(a.length === 4 || a.length > 5 ? s : 0.05); env.finger.up(id); await page.run(0.03); }
    else if (verb === 'press') { const id = n(0, 1); env.finger.down(id, n(1, 0.5) * W(), n(2, 0.5) * H()); await page.run(0.03); } else if (verb === 'drag') env.finger.move(n(0, 1), n(1, 0.5) * W(), n(2, 0.5) * H()); else if (verb === 'lift') env.finger.up(n(0, 1));
    else if (verb === 'view') { const d = globalThis.__game; if (!d) throw new Error('Only a game made on this base has named views.'); await d.view(a[0], a.includes('on'), a.slice(1).map(Number).find((x) => x >= 0) ?? null); await page.run(0.3); }
    else if (verb === 'robot') { const d = globalThis.__game; if (!d) throw new Error('Only a game made on this base has robots.');
      if (d.robots && !d.robots.includes(a[0]) && !/^tape:/.test(a[0])) throw new Error(`No robot called "${a[0]}". There are: ${d.robots.join(', ')}.`); if (d.screen !== 'play') throw new Error(`Nobody is playing: this is the ${d.screen} screen. Start a play before "${step}": tap Enter, or view ${d.views?.find((v) => /start/.test(v)) ?? 'play'}.`);
      d.robot(a[0]); await page.run(n(1, 3)); d.robot(null); }
    else throw new Error(`I don't know "${verb}". Use wait, tap, hold, down, up, stick, mouse, look, click, finger, press, drag, lift, view, robot.`);
    await each(step);
  }
}
