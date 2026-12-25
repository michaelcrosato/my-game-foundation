// A page that isn't there: enough of a browser, in Node, to open a real game, press real keys, pads and fingers on it,
// and take real pictures of it. 2D is drawn by Skia (@napi-rs/canvas), 3D by Dawn, the WebGPU that Chrome itself uses.
//
// What it can't tell you: how a real browser lays out DOM and CSS (there is none here), how fast a real graphics card
// is, how it feels. For those, open the built file in a browser and play it. For how it sounds: tools/hear.mjs.

import { createCanvas, GlobalFonts, Image, loadImage, Path2D, DOMMatrix, ImageData } from '@napi-rs/canvas';
import fs from 'node:fs';
import { fakeSound } from './fake-sound.mjs';

class Box extends EventTarget {
  constructor(tag = 'div') { super(); this.tagName = tag.toUpperCase(); this.style = {}; this.children = []; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  append(...c) { c.forEach((x) => this.appendChild(x)); }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); }
  remove() { this.parentNode?.removeChild(this); }
  setAttribute() {} getAttribute() { return null; } focus() {} setPointerCapture() {} releasePointerCapture() {}
  querySelector() { return null; } querySelectorAll() { return []; }
}

/** What WebGPU draws into when there is no window. */
class GpuContext {
  constructor(canvas) { this.canvas = canvas; }
  configure(o) { this.o = o; this.texture = null; }
  unconfigure() {}
  getConfiguration() { return this.o; }
  getCurrentTexture() {
    const { width, height } = this.canvas;
    if (!this.texture || this.texture.width !== width || this.texture.height !== height) {
      this.texture?.destroy();
      this.texture = this.o.device.createTexture({ size: [width, height], format: this.o.format, usage: 0x01 | 0x02 | 0x04 | 0x10 });
    }
    return this.texture;
  }
}
export function makeCanvas(w = 300, h = 150) {
  const c = createCanvas(Math.max(1, w), Math.max(1, h)), own = c.getContext.bind(c), ears = new EventTarget();
  let gpu = null;
  c.style = {}; c.tagName = 'CANVAS';
  c.getContext = (kind, ...more) => (kind === 'webgpu' ? (gpu ??= new GpuContext(c)) : kind === '2d' ? own('2d', ...more) : null);
  Object.defineProperty(c, 'gpu', { get: () => gpu });
  c.addEventListener = ears.addEventListener.bind(ears); c.removeEventListener = ears.removeEventListener.bind(ears); c.dispatchEvent = ears.dispatchEvent.bind(ears);
  c.getBoundingClientRect = () => ({ left: 0, top: 0, width: c.width, height: c.height });
  c.setAttribute = () => {}; c.remove = () => {}; c.getRootNode = () => c;
  return c;
}

const send = (target, type, more = {}) => { const e = new Event(type, { cancelable: true, bubbles: true }); for (const k in more) Object.defineProperty(e, k, { value: more[k], configurable: true }); target.dispatchEvent(e); return e; };

/**
 * Puts the stand-in where a browser's globals would be. One per process.
 * @param {{ w?:number, h?:number, dpr?:number, gpu?:boolean, safe?:{l:number,t:number,r:number,b:number}, search?:string, sound?:(env:any)=>object }} o
 */
export async function standIn({ w = 1280, h = 720, dpr = 1, gpu = false, safe = { l: 0, t: 0, r: 0, b: 0 }, search = '', sound = fakeSound } = {}) {
  const env = new EventTarget();
  const doc = new Box('document'), root = new Box('div');
  Object.assign(env, { innerWidth: w, innerHeight: h, devicePixelRatio: dpr, safeArea: safe, time: 1000, document: doc, root, console });
  Object.defineProperties(root, { clientWidth: { get: () => env.innerWidth }, clientHeight: { get: () => env.innerHeight } });
  root.getBoundingClientRect = () => ({ left: 0, top: 0, width: env.innerWidth, height: env.innerHeight });
  doc.body = root; doc.head = new Box('head'); doc.documentElement = new Box('html'); doc.hidden = false; doc.visibilityState = 'visible';
  doc.createElement = (t) => (t === 'canvas' ? makeCanvas() : t === 'img' ? new Image() : new Box(t));
  doc.createElementNS = (ns, t) => doc.createElement(t);
  doc.getElementById = (id) => (id === 'game' ? root : null);
  doc.exitPointerLock = () => { doc.pointerLockElement = null; send(doc, 'pointerlockchange'); };
  root.requestPointerLock = () => { doc.pointerLockElement = root; send(doc, 'pointerlockchange'); };
  doc.fonts = { ready: Promise.resolve(), add: (f) => f.use?.(), load: async () => [], check: () => true };
  env.FontFace = class { constructor(name, source) { this.family = name; this.source = source; }
    use() { const s = this.source, data = typeof s === 'string' ? s.match(/base64,([^)"']+)/)?.[1] : null; const bytes = data ? Buffer.from(data, 'base64') : typeof s !== 'string' ? Buffer.from(s.buffer ?? s) : null; if (bytes) GlobalFonts.register(bytes, this.family); }
    async load() { this.use(); return this; } };
  env.performance = { now: () => env.time };
  env.setTimeout = setTimeout; env.clearTimeout = clearTimeout;
  // three.js counts its own frames in here, and only draws shadows once for each. run() moves them on with the game's.
  let waiting = new Map(), ticket = 0;
  const animate = () => { const now = waiting; waiting = new Map(); for (const f of now.values()) f(env.time); };
  env.requestAnimationFrame = (f) => { const id = ++ticket; waiting.set(id, f); setTimeout(() => { const g = waiting.get(id); if (g) { waiting.delete(id); g(env.time); } }, 0); return id; };
  env.cancelAnimationFrame = (id) => waiting.delete(id);
  Object.assign(env, sound(env));                        // tools/hear.mjs puts a real sound engine here
  env.location = { search, href: 'http://stand-in/', hash: '' };
  const kept = new Map();
  env.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  env.getComputedStyle = () => ({});
  env.focus = () => {}; env.matchMedia = () => ({ matches: false, addEventListener() {} });

  const pads = [null, null, null, null];
  env.navigator = { getGamepads: () => pads, userAgent: 'stand-in', language: 'en', maxTouchPoints: 5 };
  if (gpu) {
    const { create, globals } = await import('webgpu');
    Object.assign(globalThis, globals);
    env.navigator.gpu = create(['enable-dawn-features=allow_unsafe_apis']);
    patchCopies();
  }

  // ---- hands ----
  env.key = (code, down = true, more = {}) => send(env, down ? 'keydown' : 'keyup', { code, key: more.key ?? (/^Key/.test(code) ? code[3].toLowerCase() : code), repeat: false, ctrlKey: false, metaKey: false, ...more });
  const mouse = { x: w / 2, y: h / 2 }, fingers = new Map();
  /** As in a page: first the canvas on top, then the box round it, the document and the window. */
  const up = (type, more) => { const top = root.children.filter((c) => c.tagName === 'CANVAS').at(-1); for (const t of [top, root, doc, env]) if (t) send(t, type, more); };
  const touch = (pointer, type, id, x, y) => {
    const f = fingers.get(id) ?? { identifier: id, x0: x, y0: y }; Object.assign(f, { clientX: x, clientY: y, pageX: x, pageY: y }); fingers.set(id, f);
    up(pointer, { pointerType: 'touch', pointerId: id, isPrimary: id === 1, button: 0, clientX: x, clientY: y });
    if (/end|cancel/.test(type)) fingers.delete(id);
    const all = [...fingers.values()]; up(type, { changedTouches: [f], touches: all, targetTouches: all });
  };
  env.mouse = {
    move(x, y) { const dx = x - mouse.x, dy = y - mouse.y; mouse.x = x; mouse.y = y; const at = { clientX: x, clientY: y, movementX: dx, movementY: dy }; up('pointermove', { ...at, pointerType: 'mouse', pointerId: 1000 }); up('mousemove', at); },
    /** Moves it by so much, as a held pointer does: it has no edges. */
    by(dx, dy) { up('mousemove', { clientX: mouse.x, clientY: mouse.y, movementX: dx, movementY: dy }); },
    down(button = 0) { const at = { button, buttons: 1 << button, clientX: mouse.x, clientY: mouse.y }; up('pointerdown', { ...at, pointerType: 'mouse', pointerId: 1000 }); up('mousedown', at); },
    up(button = 0) { const at = { button, buttons: 0, clientX: mouse.x, clientY: mouse.y }; up('pointerup', { ...at, pointerType: 'mouse', pointerId: 1000 }); up('mouseup', at); if (button === 0) up('click', at); },
    wheel(deltaY) { up('wheel', { deltaY, clientX: mouse.x, clientY: mouse.y }); },
  };
  env.finger = {
    down(id, x, y) { touch('pointerdown', 'touchstart', id, x, y); }, move(id, x, y) { touch('pointermove', 'touchmove', id, x, y); },
    up(id) { const t = fingers.get(id); touch('pointerup', 'touchend', id, t?.clientX ?? 0, t?.clientY ?? 0); if (t && Math.hypot(t.clientX - t.x0, t.clientY - t.y0) < 10) up('click', { button: 0, clientX: t.clientX, clientY: t.clientY }); },
    cancel(id) { touch('pointercancel', 'touchcancel', id, 0, 0); },
  };
  env.pad = (i = 0) => {
    const p = (pads[i] ??= { index: i, id: 'DualSense Wireless Controller (stand-in)', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ value: 0, pressed: false })), rumbles: [], vibrationActuator: { playEffect: (k, o) => { p.rumbles.push(o); return Promise.resolve(); } } });
    return { raw: p, set(n, v = 1) { p.buttons[n] = { value: v, pressed: v >= 0.5 }; return this; }, stick(side, x, y) { const at = side === 'L' ? 0 : 2; p.axes[at] = x; p.axes[at + 1] = y; return this; }, off() { pads[i] = null; } };
  };
  env.blur = () => send(env, 'blur');
  env.hide = (yes) => { doc.hidden = yes; send(doc, 'visibilitychange'); };
  env.resize = (nw, nh, ndpr = env.devicePixelRatio, nsafe = env.safeArea) => { Object.assign(env, { innerWidth: nw, innerHeight: nh, devicePixelRatio: ndpr, safeArea: nsafe }); send(env, 'resize'); };

  // some libraries and games reach for the globals themselves
  const put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  put('window', globalThis); put('self', globalThis); put('document', doc); put('navigator', env.navigator); put('localStorage', env.localStorage); put('location', env.location);
  put('requestAnimationFrame', env.requestAnimationFrame); put('cancelAnimationFrame', env.cancelAnimationFrame); put('devicePixelRatio', dpr); put('innerWidth', w); put('innerHeight', h);
  put('Image', Image); put('Path2D', Path2D); put('DOMMatrix', DOMMatrix); put('ImageData', ImageData); put('FontFace', env.FontFace);
  put('HTMLCanvasElement', createCanvas(1, 1).constructor); put('OffscreenCanvas', class { constructor(a, b) { return makeCanvas(a, b); } });
  put('createImageBitmap', async (src) => { const img = src instanceof Blob ? await loadImage(Buffer.from(await src.arrayBuffer())) : src; const c = makeCanvas(img.width, img.height); c.getContext('2d').drawImage(img, 0, 0); c.close = () => {}; return c; });
  if (!globalThis.addEventListener) { put('addEventListener', env.addEventListener.bind(env)); put('removeEventListener', env.removeEventListener.bind(env)); }
  performance.now = () => env.time;

  /** Moves time on by whole frames. */
  env.run = (app, frames = 1, dt = 1 / 60) => { for (let i = 0; i < frames; i++) { env.time += dt * 1000; animate(); app.frame(dt); } };
  /** The whole screen as a canvas: the game with its words over it. */
  env.picture = async () => {
    const layers = root.children.filter((c) => c.tagName === 'CANVAS'), W = layers[0].width, H = layers[0].height;
    const out = createCanvas(W, H), ctx = out.getContext('2d');
    for (const c of layers) { if (c.gpu) ctx.drawImage(await readBack(c.gpu), 0, 0, W, H); else ctx.drawImage(c, 0, 0, W, H); }
    return out;
  };
  return env;
}

async function readBack(gpu) {
  const { device } = gpu.o, tex = gpu.texture, { width, height } = tex, row = Math.ceil((width * 4) / 256) * 256;
  const buffer = device.createBuffer({ size: row * height, usage: 0x1 | 0x8 }), enc = device.createCommandEncoder();
  enc.copyTextureToBuffer({ texture: tex }, { buffer, bytesPerRow: row }, [width, height]);
  device.queue.submit([enc.finish()]);
  await buffer.mapAsync(1);
  const from = new Uint8Array(buffer.getMappedRange()), c = createCanvas(width, height), ctx = c.getContext('2d'), img = ctx.createImageData(width, height), to = img.data, swap = tex.format.startsWith('bgra');
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const p = y * row + x * 4, q = (y * width + x) * 4;
    to[q] = from[p + (swap ? 2 : 0)]; to[q + 1] = from[p + 1]; to[q + 2] = from[p + (swap ? 0 : 2)]; to[q + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); buffer.unmap(); buffer.destroy();
  return c;
}

/** Dawn in Node has no copyExternalImageToTexture, which three.js uses for every picture and canvas texture. */
function patchCopies() {
  const Q = globalThis.GPUQueue?.prototype;
  if (!Q) return;
  Q.copyExternalImageToTexture = function (from, to, size) {
    const s = from.source, w = size.width ?? size[0], h = size.height ?? size[1] ?? 1;
    let c = s;
    if (!s.getContext) { c = createCanvas(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); }
    const px = c.getContext('2d').getImageData(from.origin?.x ?? 0, from.origin?.y ?? 0, w, h).data, bgra = to.texture.format.startsWith('bgra'), out = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = ((from.flipY ? h - 1 - y : y) * w + x) * 4, q = (y * w + x) * 4, a = to.premultipliedAlpha ? px[p + 3] / 255 : 1;
      out[q] = px[p + (bgra ? 2 : 0)] * a; out[q + 1] = px[p + 1] * a; out[q + 2] = px[p + (bgra ? 0 : 2)] * a; out[q + 3] = px[p + 3];
    }
    this.writeTexture({ texture: to.texture, mipLevel: to.mipLevel ?? 0, origin: to.origin ?? [0, 0, 0], aspect: to.aspect }, out, { bytesPerRow: w * 4, rowsPerImage: h }, [w, h, 1]);
  };
}

export async function savePng(canvas, file) { fs.mkdirSync(file.replace(/\/[^/]*$/, '') || '.', { recursive: true }); fs.writeFileSync(file, canvas.toBuffer('image/png')); }
