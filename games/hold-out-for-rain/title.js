// The title: the last field, the machine behind the letters, the mouse on its stalk, and the rain nearly here.
import { HOURS } from './art/land.js';
const LINES = { up: ['HOLD', 'OUT FOR', 'RAIN'], side: ['HOLD OUT', 'FOR RAIN'] };
export function picture(c, app, S, stage, t, dt) {
  const { w: W, h: H } = stage, up = app.pane.place === 'phone-up', it = S.place('storm'), U = S.unit(), Y = S.foot(), P = HOURS.storm;
  const w = null, layer = S.ground(c, it, U, t * 0.0, 0, t, w, null), quiet = app.screen !== 'title';
  // far rain, drifting
  const flash = Math.max(0, Math.sin(t * 0.7 + 1.2) - 0.992) * 120;
  if (flash && app.settings.flashes) { c.fillStyle = `rgba(225,235,255,${flash * 0.3})`; c.fillRect(0, 0, W, Y); }
  if (!quiet) {
    const lines = up ? LINES.up : LINES.side, top = up ? Math.max(app.pane.safe.t + H * 0.075, 60) : H * 0.06, room = Y - top - U * (up ? 5.6 : 2.6), wide = up ? W * 0.9 : W * 0.6, x0 = up ? W / 2 : W * 0.36;
    // the machine looms behind the letters
    const big = up ? 0.6 : 0.5; S.paint.reaper(c, (up ? 0.63 : 0.64) * W + Math.sin(t * 0.4) * 4, Y - U * (up ? 2.5 : 2.8), U * big, t, { turn: t * 2.4, run: 1 });
    let y = top; const sizes = lines.map((s) => { c.font = '900 100px "Londrina Solid"'; return (wide / c.measureText(s).width) * 100; }), tall = sizes.reduce((n, v) => n + v * 0.82, 0), fit = Math.min(1, room / tall); sizes.forEach((v, i) => { sizes[i] = v * fit; });
    lines.forEach((s, i) => {
      const px = sizes[i]; y += px * (i ? 0.8 : 0.74); c.font = `900 ${px}px "Londrina Solid"`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      const all = c.measureText(s).width; let x = x0 - all / 2; const wet = s.includes('RAIN');
      [...s].forEach((ch, k) => {
        const cw = c.measureText(ch).width, blue = wet && k >= s.length - 4, sway = Math.sin(t * 1.2 + k * 0.7 + i) * 0.012 + (((k * 7 + i * 3) % 5) - 2) * 0.012;
        c.save(); c.translate(x + cw / 2, y); c.rotate(sway); c.textAlign = 'center';
        c.fillStyle = blue ? '#35637f' : '#8e4f1c'; for (let d = 5; d > 0; d--) c.fillText(ch, d * px * 0.008, d * px * 0.009);
        const G = c.createLinearGradient(0, -px * 0.75, 0, 0); if (blue) { G.addColorStop(0, '#f4fbff'); G.addColorStop(1, '#8cc9e6'); } else { G.addColorStop(0, '#fff3c4'); G.addColorStop(1, '#f3b73f'); } c.fillStyle = G; c.fillText(ch, 0, 0);
        if (blue) { const f = (t * 0.55 + k * 0.37) % 1.3; if (f < 1) { const dy = f < 0.45 ? 0 : (f - 0.45) ** 2 * px * 1.6, q = px * 0.035 * Math.min(1, f * 3); c.fillStyle = '#bfe4f5'; c.beginPath(); c.arc((k % 2 ? 0.14 : -0.16) * px, px * 0.05 + dy, q, 0, 7); c.moveTo((k % 2 ? 0.14 : -0.16) * px - q * 0.8, px * 0.04 + dy); c.lineTo((k % 2 ? 0.14 : -0.16) * px, px * 0.05 + dy - q * 2.4); c.lineTo((k % 2 ? 0.14 : -0.16) * px + q * 0.8, px * 0.04 + dy); c.fill(); } }
        c.restore(); x += cw;
      });
    });
  }
  layer.strip(it.mid, 4.1, 1, -0.5, null);
  // you, on a stalk that sways
  if (!quiet) {
    const u = U * (up ? 1.75 : 1.7), px = up ? W * 0.6 : W * 0.74, bend = Math.sin(t * 1.5) * 0.35, hx = (up ? 1.2 : 1.9) * u + bend * u, hy = (up ? 3.7 : 4.6) * u + Math.cos(t * 1.5) * 0.08 * u, x = px + hx, y = Y - hy;
    S.paint.plant(c, it.heads, P, { k: 'wheat', h: up ? 4.4 : 5.4, id: 1 }, px, Y + u * 0.4, u, hx, hy + u * 0.4, { t });
    const r = 0.2 * u, sx = x - 0.5 * u, sy = y + 1.75 * u, hip = [x - 0.55 * u, y + 1.15 * u];
    S.paint.mouse(c, x, y + 0.1 * u, u, { ang: Math.PI / 2 + 0.45 - bend * 0.3, look: -0.25 + Math.sin(t * 0.6) * 0.2, pose: 'cling', t, blink: t % 3.4 > 3.28, tail: [hip, [hip[0] - 0.4 * u, y + 1.7 * u], [sx - r, sy + r], [sx + r * 1.3, sy], [sx - r, sy - r], [sx + r * 1.6, sy - r * 1.4], [sx + r * 3.2, sy - r * 2.2], [sx + r * 4, sy - r * 1.2]] });
    for (let i = 0; i < 3; i++) S.paint.ladybird(c, x + Math.cos(t * 0.9 + i * 2.1) * u * 1.9, y - u * 0.7 + Math.sin(t * 1.3 + i * 2.1) * u * 0.9, u, t + i, 0, 0.8);
  }
  S.under(c, it, U, 0, Y, layer.strip, null);
  S.paint.weather(c, w, t, dt, 0.16);
}
