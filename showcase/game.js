// The showcase: one page that opens the games made here. It is an app on the same base, so a controller, keys, a mouse and a
// finger all work it, and the tools can look at it. tools/showcase.mjs puts it and the games in one folder.
import { GAMES } from './games.js';
const go = (id) => { const to = `play/${id}.html`; if (globalThis.location?.assign && !globalThis.__standIn) globalThis.location.assign(to); else globalThis.__went = to; };
let pics = null, shown = null, was = null, mix = 1;

/** A picture that fills the box, cut and never stretched. */
function cover(c, im, x, y, w, h, up = 0.5) { const k = Math.max(w / im.width, h / im.height), W = w / k, H = h / k; c.drawImage(im, (im.width - W) / 2, (im.height - H) * up, W, H, x, y, w, h); }
const INK = '#ffffff', SOFT = '#c9ced6', GROUND = '#12151a', LIT = '#ffd84a';

function title(ui, pane, app, dt) {
  const c = pane.ctx, { w, h } = app, I = pane.inner, up = pane.place === 'phone-up'; if (!pics) return;
  c.fillStyle = GROUND; c.fillRect(0, 0, w, h);
  ui.begin('title', { first: GAMES[0].id, sideways: !up });
  const at = GAMES.find((g) => g.id === ui.focus) ?? GAMES[0]; if (shown !== at.id) { was = shown; shown = at.id; mix = was ? 0 : 1; } mix = Math.min(1, mix + dt * 5);
  if (up) {
    const head = pane.size('big') * 0.9; pane.text('my-game-foundation', I.x, I.y + head, { size: head, weight: '800', color: INK, max: I.w }); pane.text('Seven games on one small base', I.x, I.y + head * 2.05, { size: 'body', weight: '500', color: SOFT, max: I.w });
    const foot = pane.size('small') * 2.9, top = I.y + head * 2.7, tall = Math.min(150, Math.max(92, (I.b - foot - top) / GAMES.length - 8));
    ui.list(GAMES.map((g) => ({ id: g.id, do: () => go(g.id), g })), { x: I.x, y: top, w: I.w, h: I.b - foot - top, tall, gap: 8 }, ({ g }, it, b) => {
      const { x, y, w: W, h: H } = b, side = Math.min(W * 0.4, H * 1.5), im = pics.get(g.id), on = it.focus || it.down;
      c.fillStyle = on ? '#2b313b' : '#1c2128'; c.fillRect(x, y, W, H); cover(c, im, x, y, side, H); if (on) { c.fillStyle = LIT; c.fillRect(x, y, 4, H); }
      const tx = x + side + 12, tw = W - side - 22; pane.text(g.name, tx, y + H * 0.42, { size: 'body', weight: '800', color: INK, max: tw, lines: 2, min: 0.8, gap: 1.1, base: 'alphabetic' });
      pane.text(g.kind, tx, y + H - 14, { size: 'small', weight: '500', color: SOFT, max: tw });
    });
    pane.text(ROUGH, I.x, I.b - pane.size('small') * 1.25, { size: 'small', weight: '500', color: SOFT, max: I.w, lines: 2, min: 0.85 });
    return;
  }
  // a screen on its side: the game under the focus fills it, and all seven stand along the bottom
  if (was && mix < 1) cover(c, pics.get(was), 0, 0, w, h, 0.4); c.globalAlpha = mix; cover(c, pics.get(at.id), 0, 0, w, h, 0.4); c.globalAlpha = 1;
  const gap = Math.max(6, w * 0.008), tw = (I.w - gap * (GAMES.length - 1)) / GAMES.length, th = Math.min(tw * 0.5625, h * 0.2), ty = I.b - th, small = pane.size('small'), body = pane.size('body'), name = pane.size('huge') * 0.8;
  const words = name * 1.25 + body * 2.7 + small * 1.6 + 14, dark = c.createLinearGradient(0, ty - words - h * 0.16, 0, h); dark.addColorStop(0, 'rgba(12,14,18,0)'); dark.addColorStop(0.35, 'rgba(12,14,18,.82)'); dark.addColorStop(1, 'rgba(12,14,18,.96)'); c.fillStyle = dark; c.fillRect(0, ty - words - h * 0.16, w, h);
  const lid = c.createLinearGradient(0, 0, 0, I.y + body * 3); lid.addColorStop(0, 'rgba(12,14,18,.86)'); lid.addColorStop(1, 'rgba(12,14,18,0)'); c.fillStyle = lid; c.fillRect(0, 0, w, I.y + body * 3);
  pane.text('my-game-foundation', I.x, I.y + body * 0.9, { size: body * 1.15, weight: '800', color: INK, max: I.w * 0.45 }); pane.text('Seven games on one small base', I.r, I.y + body * 0.9, { size: 'body', weight: '500', color: INK, align: 'right', max: I.w * 0.5 });
  let y = ty - words + name * 0.75; pane.text(at.name, I.x, y, { size: name, weight: '800', color: INK, max: I.w * 0.7 }); y += body * 1.5; pane.text(at.line, I.x, y, { size: 'body', weight: '500', color: INK, max: I.w * 0.96 }); y += small * 1.75;
  pane.text(`${at.kind}${at.gpu ? '. Needs WebGPU' : ''}`, I.x, y, { size: 'small', weight: '500', color: SOFT, max: I.w * 0.4 }); pane.text(ROUGH, I.r, y, { size: 'small', weight: '500', color: SOFT, align: 'right', max: I.w * 0.56 });
  GAMES.forEach((g, i) => {
    const x = I.x + i * (tw + gap), it = ui.item(g.id, x, ty, tw, th), on = it.focus; cover(c, pics.get(g.id), x, ty, tw, th); if (!on) { c.fillStyle = 'rgba(12,14,18,.45)'; c.fillRect(x, ty, tw, th); }
    else { c.strokeStyle = LIT; c.lineWidth = Math.max(3, h * 0.005); c.strokeRect(x, ty, tw, th); }
    if (it.pick) go(g.id);
  });
}
const ROUGH = 'Early work: tried by robot players, not yet by people.';

export default {
  id: 'showcase', title: 'my-game-foundation', stage: 'flat', lasts: 5, losing: false, keeps: false,
  actions: { pick: { keys: ['Enter'], pad: ['Pad0'], touch: { tap: true }, say: 'Play' } }, numbers: {},
  begin: () => ({}), step: (w, { t, end }) => { if (t > 1) end({}); }, bots: { able: () => ({}) },
  views: { title: { screen: 'title', match: false } }, clips: null, screens: { title },
  page: { ground: GROUND, ink: INK, first: 'Seven games on one small base', about: 'Seven games made on one small base: a 3D adventure, a twin-stick shooter, a one-thumb game, a flight, a cosy builder, a platformer and a tower defence. Tried by robot players, not yet by people.' },
  show: async (app) => {
    await app.pane.useFace((await import('./type/archivo-500.js')).face, 'sans-serif'); await app.pane.useFace((await import('./type/archivo-800.js')).face, 'sans-serif');
    const { PICS } = await import('./pics.js'); pics = new Map(await Promise.all(GAMES.map(({ id }) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok([id, im]); im.onerror = () => no(new Error(`The picture of ${id} did not open.`)); im.src = PICS[id]; }))));
    return { on: {}, draw() {} };
  },
};
