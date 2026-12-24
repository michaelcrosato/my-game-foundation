// Where the square, the thread cards and the caption go, for every way of holding the screen.
import { square } from './rules.js';
import { held } from './held.js';

export function layout(pane, world) {
  const { w, h, safe } = pane, place = pane.place, I = pane.inner, shape = world ?? square(held.tall), { W, H } = shape, upright = H > W;
  if (place === 'phone-up') {
    const card = 50, top = I.y, u = Math.min((w - 16) / W, (h - top - card - 10 - safe.b - 190) / H), ox = (w - W * u) / 2, oy = top + card + 10, cw = (w - 12 - 66) / 4;
    return { place, u, ox, oy, W, H, small: true, cards: [0, 1, 2, 3].map((i) => ({ x: 10 + i * cw, y: top, w: cw - 6, h: card })), caption: { x: w / 2, y: h - safe.b - 48, w: w - 28, h: 40 }, shape };
  }
  if (place === 'phone-side') {
    const u = Math.min((w - safe.l - safe.r - 148) / W, (h - 10 - Math.max(10, safe.b - 8)) / H), ox = (w - W * u) / 2, oy = 10 + (h - 10 - Math.max(10, safe.b - 8) - H * u) / 2, cw = Math.min(64, ox - safe.l - 12), ch = 62, L = safe.l + 4, R = w - safe.r - 4 - cw;
    return { place, u, ox, oy, W, H, small: true, cards: [[L, 12], [R, 70 + ch + 8], [R, 70], [L, 12 + ch + 8]].map(([x, y]) => ({ x, y, w: cw, h: ch })), caption: { x: w / 2, y: oy + 6, w: Math.min(W * u - 20, 520), h: 30 }, shape };
  }
  const u = Math.min((w * (upright ? 0.5 : 0.8)) / W, (h * 0.82) / H), ox = (w - W * u) / 2, oy = (h - H * u) / 2 - h * 0.012, cw = Math.min(w * 0.075, ox - I.x - w * 0.008), ch = cw * 1.62;
  return { place, u, ox, oy, W, H, small: false, cards: [[I.x, oy], [I.r - cw, oy + H * u - ch], [I.r - cw, oy], [I.x, oy + H * u - ch]].map(([x, y]) => ({ x, y, w: cw, h: ch })), caption: { x: w / 2, y: oy + H * u + h * 0.022, w: w * 0.62, h: h * 0.05 }, shape };
}
