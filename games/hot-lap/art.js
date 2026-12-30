// What things look like. Every function draws in metres with y going up, on a context the show has already placed.
// Flat colour, no light: pink lamps shine from every side. The only shade anywhere is the blue under snow.
export const LEAF = '#0ea246', FAR = '#cb4d85';
const NIGHT = '#7a2459', DEW = '#fde3ec';
export const PINK = '#e8709f', SNOW = '#f6faff', BLUE = '#7da2f5', GREEN = '#12d14a', IRON = '#34102f';
const PANES = ['#e8709f', '#e8709f', '#ec7fa9', '#e56799', '#ee8ab0'], BAR = '#d85a8e', PALE = '#f6b9cf', RIB = '#0a7f38';
export const some = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

const shape = (c, pts, close = true) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); };
const fillOf = (c, col, pts) => { c.fillStyle = col; shape(c, pts); c.fill(); };
export const dot = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const line = (c, col, w, ...pts) => { c.strokeStyle = col; c.lineWidth = w; shape(c, pts, false); c.stroke(); };

// ---- the glass wall ----
export function glass(c, x0, x1, y0, y1) {
  const W = 3.4, H = 4.6, ferns = [];
  for (let i = Math.floor(x0 / W); i * W < x1; i++) for (let j = Math.floor(y0 / H); j * H < y1; j++) {
    const x = i * W, y = j * H, a = some(i, j), b = some(j, i + 9);
    c.fillStyle = PANES[Math.floor(a * 5)]; c.fillRect(x, y, W, H);
    if (b > 0.972) { c.fillStyle = NIGHT; const cx = x + W * 0.5, cy = y + H * 0.52, p = []; for (let k = 0; k < 11; k++) { const r = (k % 2 ? 0.8 : 1.2) * (0.7 + some(k, i) * 0.55), t = (k / 11) * TAU; line(c, BAR, 0.05, cx, cy, cx + Math.cos(t) * 1.9, cy + Math.sin(t) * 2.4); p.push(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 1.2); } shape(c, p); c.fill(); }   // a broken pane: the night, and where the snow gets in
    if (a > 0.35) { const r = 0.5 + b * 1.5; ferns.push(() => { c.moveTo(x, y); c.lineTo(x + r * 1.3, y); c.quadraticCurveTo(x + r * 0.5, y + r * 0.35, x + r * 0.32, y + r); c.quadraticCurveTo(x + r * 0.12, y + r * 1.3, x, y + r * 1.9); }); }
    if (b < 0.4) { const r = 0.4 + a * 0.9; ferns.push(() => { c.moveTo(x + W, y); c.lineTo(x + W - r * 1.6, y); c.quadraticCurveTo(x + W - r * 0.3, y + r * 0.3, x + W, y + r); }); }
  }
  c.fillStyle = PALE; c.beginPath(); for (const f of ferns) f(); c.fill();
  c.fillStyle = BAR;
  for (let i = Math.floor(x0 / W); i * W < x1; i++) c.fillRect(i * W - 0.05, y0, 0.1, y1 - y0);
  for (let j = Math.floor(y0 / H); j * H < y1; j++) c.fillRect(x0, j * H - 0.05, x1 - x0, 0.1);
}
/** Cast-iron columns and the arches between them, seen through the pink air. */
export function ironwork(c, x0, x1, y0, y1, storeyTall) {
  const W = 11;
  c.strokeStyle = FAR; c.fillStyle = FAR; c.lineCap = 'butt';
  for (let i = Math.floor(x0 / W) - 1; i * W < x1 + W; i++) {
    const x = i * W; c.fillRect(x - 0.24, y0, 0.48, y1 - y0);
    for (let s = Math.floor(y0 / storeyTall) - 1; s * storeyTall < y1; s++) {
      const y = (s + 1) * storeyTall; c.fillRect(x - 0.42, y - 1.7, 0.84, 0.22);
      c.lineWidth = 0.2; c.beginPath(); c.moveTo(x, y - 2.6); c.quadraticCurveTo(x + 0.6, y - 0.3, x + W / 2, y - 0.2); c.quadraticCurveTo(x + W - 0.6, y - 0.3, x + W, y - 2.6); c.stroke();
      c.lineWidth = 0.1; c.beginPath(); for (let q = 0; q < 4; q++) for (const cx of [x + 1.2 + q * 0.5, x + W - 1.2 - q * 0.5]) { c.moveTo(cx + 0.2, y - 0.55); c.arc(cx, y - 0.55, 0.2, 0, TAU); } c.stroke();
    }
  }
  for (let s = Math.floor(y0 / storeyTall); s * storeyTall < y1; s++) c.fillRect(x0, s * storeyTall - 0.12, x1 - x0, 0.24);
}

// ---- leaves: white with frost until their storey is warm ----
function blade(c, x, y, turn, long, wide, col, rib, snow) {
  const cs = Math.cos(turn), sn = Math.sin(turn), droop = -long * 0.35 * Math.abs(cs), tx = x + cs * long, ty = y + sn * long + droop, mx = x + cs * long * 0.55, my = y + sn * long * 0.62, nx = -sn * wide, ny = cs * wide;
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx + nx, my + ny, tx, ty); c.quadraticCurveTo(mx - nx, my - ny, x, y); c.fill();
  c.strokeStyle = rib; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, tx, ty); c.stroke();
  if (snow) { c.strokeStyle = DEW; c.lineWidth = 0.17; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + (mx - x) * 0.55 + nx * 0.4, y + (my - y) * 0.6 + ny * 0.4); c.quadraticCurveTo(mx + nx * 0.5, my + ny * 0.5, mx + (tx - mx) * 0.6 + nx * 0.2, my + (ty - my) * 0.5 + ny * 0.2); c.stroke(); c.lineCap = 'butt'; }
}
/** thaw: 0 frozen, 1 green. Between, the leaves spring up: the frost was holding them down. */
export function plant(c, i, x, y, thaw, sway) {
  const kind = Math.floor(some(i, 3) * 3), k = 0.8 + some(i, 5) * 0.5, up = thaw * (1.12 - 0.12 * Math.min(1, thaw)), col = thaw > 0.5 ? LEAF : PALE, rib = thaw > 0.5 ? RIB : BAR, snow = thaw < 0.5, bend = sway * (0.25 + up * 0.75);
  c.fillStyle = thaw > 0.5 ? RIB : FAR;
  if (kind === 0) {                                        // a palm
    const tall = (2.2 + some(i, 7) * 1.2) * k; c.fillRect(x - 0.13, y, 0.26, tall);
    for (let q = 0; q < 9; q++) { const t = 0.1 + (q / 8) * (Math.PI - 0.2); blade(c, x, y + tall, t + bend * 0.06 - (1 - up) * 0.35 * Math.sign(Math.cos(t)), 2 * k, 0.3, col, rib, snow && q % 2); }
  } else if (kind === 1) {                                 // a banana
    c.fillRect(x - 0.16, y, 0.32, 1.1 * k);
    for (let q = 0; q < 6; q++) blade(c, x, y + (0.5 + q * 0.14) * k, 0.45 + q * 0.42 + bend * 0.05, (2.6 + (q % 3) * 0.5) * k * (0.85 + 0.15 * up), 0.62, col, rib, snow);
  } else {                                                 // something low with paddles
    for (let q = 0; q < 8; q++) { const t = 0.25 + some(i, q + 20) * 2.6, l = (1.1 + some(i, q + 40) * 1.3) * k, px = x + Math.cos(t) * l, py = y + Math.sin(t) * l; line(c, thaw > 0.5 ? RIB : FAR, 0.08, x, y, px, py); blade(c, px, py, t - 0.5 + bend * 0.08, 0.95 * k, 0.55, col, rib, snow && q % 2); }
  }
}
/** The trough the crop hangs in, once its storey is warm. `grown` runs 0 to 1 as it comes to life. */
export function gutter(c, x, y, w, grown, sway) {
  const long = w * Math.min(1, grown); if (long <= 0) return;
  c.fillStyle = IRON; for (let q = 1; q < w; q += 5) if (q < long) c.fillRect(x + q - 0.04, y - 0.3, 0.08, 5.4);
  shape(c, [x, y, x + long, y, x + long - 0.25, y - 0.42, x + 0.25, y - 0.42]); c.fill();
  c.fillStyle = GREEN; c.fillRect(x, y - 0.13, long, 0.13);
  const vines = []; for (let q = 0; q < long - 0.4; q += 0.55) vines.push([x + q + 0.3, 0.5 + some(Math.floor(q * 2), x) * 1.5]);
  const lean = sway * 0.1; c.strokeStyle = RIB; c.lineWidth = 0.05; c.beginPath(); for (const [vx, l] of vines) { c.moveTo(vx, y - 0.4); c.lineTo(vx + lean * l, y - 0.4 - l); } c.stroke();
  c.fillStyle = LEAF; c.beginPath(); for (const [vx, l] of vines) for (let z = 0.3, i = 0; z < l; z += 0.34, i++) { const s = i % 2 ? 1 : -1, px = vx + lean * z, py = y - 0.4 - z; c.moveTo(px, py); c.quadraticCurveTo(px + s * 0.26, py + 0.2, px + s * 0.44, py - 0.06); c.quadraticCurveTo(px + s * 0.18, py - 0.13, px, py); } c.fill();
}

// ---- cold things ----
/** One plate of the road: white on top, blue below, needles off the bottom. `set` runs 0 to 1 as steam turns to ice. */
export function plate(c, x, col, a, b, n, set, first, last) {
  const da = first ? 0.05 : 0.34 + some(n, 1) * 0.22, db = last ? 0.05 : 0.34 + some(n + 1, 1) * 0.22;
  c.globalAlpha = set; c.fillStyle = BLUE; shape(c, [x, a, x + col + 0.01, b, x + col + 0.01, b - db, x, a - da]); c.fill();
  if (some(n, 4) > 0.45) { const l = 0.35 + some(n, 5) * 1.05, mx = x + col * 0.5, my = (a + b) / 2 - 0.3; fillOf(c, BLUE, [mx - 0.13, my, mx + 0.13, my, mx + 0.02, my - l]); }
  if (some(n, 6) > 0.6) line(c, SNOW, 0.05, x + 0.08, a - 0.26, x + col - 0.05, b - 0.16);
  c.fillStyle = SNOW; shape(c, [x, a + 0.04, x + col + 0.01, b + 0.04, x + col + 0.01, b - 0.15, x, a - 0.15]); c.fill(); c.globalAlpha = 1;
}
export function heap(c, q, x) {
  c.fillStyle = BLUE; c.beginPath(); c.ellipse(x, 0, q.w * 0.62, q.h, 0, 0, Math.PI); c.fill();
  c.fillStyle = SNOW; c.beginPath(); c.moveTo(x - q.w * 0.62, 0.1); c.quadraticCurveTo(x - q.w * 0.55, q.h * 0.95, x - q.w * 0.1, q.h); c.quadraticCurveTo(x + q.w * 0.5, q.h * 0.95, x + q.w * 0.62, 0.1);
  c.quadraticCurveTo(x + q.w * 0.32, q.h * 0.62, x + q.w * 0.12, q.h * 0.42); c.quadraticCurveTo(x - q.w * 0.12, q.h * 0.62, x - q.w * 0.62, 0.1); c.fill();
}
export function needles(c, q, x, shiver = 0) {
  c.fillStyle = IRON; c.fillRect(x - 1.7, q.top - 0.02, 3.4, 0.2); c.fillRect(x - 1.5, q.top, 0.07, 4); c.fillRect(x + 1.43, q.top, 0.07, 4);
  for (let i = 0; i < 6; i++) { const px = x - 1.25 + i * 0.5 + shiver * Math.sin(i * 9), l = q.len * (0.55 + 0.45 * some(i + q.top * 7, 2)), w = 0.24; fillOf(c, BLUE, [px - w, q.top, px + w, q.top, px + 0.03, q.top - l]); fillOf(c, SNOW, [px - w, q.top, px - w * 0.1, q.top, px + 0.03, q.top - l]); }
  c.fillStyle = SNOW; c.beginPath(); c.moveTo(x - 1.75, q.top + 0.14); for (let i = 0; i <= 7; i++) c.lineTo(x - 1.75 + i * 0.5, q.top + 0.22 + 0.14 * some(i, q.s)); c.lineTo(x + 1.75, q.top + 0.1); c.fill();
}
/** Bare rail, where needles were. */
export function rail(c, q, x) { c.fillStyle = IRON; c.fillRect(x - 1.7, q.top - 0.02, 3.4, 0.2); c.fillRect(x - 1.5, q.top, 0.07, 4); c.fillRect(x + 1.43, q.top, 0.07, 4); for (let i = 0; i < 6; i++) fillOf(c, BLUE, [x - 1.4 + i * 0.5, q.top, x - 1.1 + i * 0.5, q.top, x - 1.25 + i * 0.5, q.top - 0.16 - 0.12 * some(i, 3)]); }

// ---- the heating ----
export function pipe(c, x0, x1, y, hot) {
  // it stays back in the pink: only things you can stand on are white or dark along the top
  c.fillStyle = FAR; c.fillRect(x0, y - 0.2, x1 - x0, 0.4); if (hot) { c.fillStyle = LEAF; c.fillRect(x0, y - 0.09, x1 - x0, 0.18); }
  c.fillStyle = FAR; for (let i = Math.floor(x0 / 4.5); i * 4.5 < x1; i++) { c.fillRect(i * 4.5 - 0.17, y - 0.34, 0.34, 0.68); if (!hot) for (let q = 0; q < 4; q++) fillOf(c, PALE, [i * 4.5 + 0.5 + q * 0.9, y - 0.2, i * 4.5 + 0.8 + q * 0.9, y - 0.2, i * 4.5 + 0.65 + q * 0.9, y - 0.45 - some(i, q) * 0.5]); }
}
/** A valve's wheel. state: 'open', 'next' (this storey, still shut), 'shut' (the same, without its halo) or 'later'. */
export function wheel(c, x, y, r, state, turn, beat = 0, small = false) {
  const col = state === 'open' ? (small ? GREEN : LEAF) : state === 'later' ? FAR : IRON;
  if (state === 'next') { c.strokeStyle = SNOW; c.lineWidth = r * 0.13; c.beginPath(); c.arc(x, y, r * (1.32 + beat * 0.14), 0, TAU); c.stroke(); dot(c, SNOW, x, y, r * 1.06); }
  if (state === 'open') dot(c, IRON, x, y, r * 1.13);
  c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = r * 0.28; c.beginPath(); c.arc(x, y, r * 0.84, 0, TAU); c.stroke();
  c.lineWidth = r * 0.2; c.beginPath(); for (let i = 0; i < 5; i++) { const t = turn + (i / 5) * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(t) * r * 0.8, y + Math.sin(t) * r * 0.8); } c.stroke(); dot(c, col, x, y, r * 0.27); c.lineCap = 'butt';
  if (state === 'next') { c.fillStyle = SNOW; c.beginPath(); c.arc(x, y + r * 0.15, r * 0.98, 0.5, Math.PI - 0.5); c.quadraticCurveTo(x, y + r * 0.72, x + Math.cos(0.5) * r * 0.98, y + r * 0.15 + Math.sin(0.5) * r * 0.98); c.fill(); }
}

// ---- the kettle ----
const WARM = { line: IRON, hot: GREEN, skin: SNOW, cold: '#c9d9ff' };
/** The kettle that ran here before: no colour but the pink of what is behind the ice, so nobody takes it for something to stand on or bump into. */
export const GONE = { line: FAR, hot: PALE, skin: DEW, cold: DEW };
/**
 * Feet at 0, 0. o: { p steam left 0..1, lean, squash, lid, step (radians of the run), air, steam, cold }
 * Green up to its steam, bare white enamel above: it is its own gauge.
 */
export function kettle(c, o, { line: IRON, hot: GREEN, skin: SNOW, cold: ICY } = WARM) {
  const legs = (back) => {
    const t = o.step + (back ? Math.PI : 0), hx = back ? -0.2 : 0.22, hy = 0.62; let fx, fy, tip;
    if (o.steam) { fx = hx + 0.55 + Math.sin(o.step * 1.7 + (back ? 2 : 0)) * 0.12; fy = 0.2 + (back ? 0.05 : 0.22); tip = 0.7; }
    else if (o.air) { fx = hx + Math.sin(t) * 0.5; fy = 0.1 + Math.cos(t) * 0.14; tip = Math.sin(t) * 0.5; }
    else { fx = hx + Math.sin(t) * 0.62; fy = Math.max(0, Math.cos(t)) * 0.42; tip = Math.cos(t) > 0 ? -0.5 * Math.sin(t) - 0.35 : 0; }
    const kx = (hx + fx) / 2 + 0.2, ky = (hy + fy) / 2 + 0.06;
    c.strokeStyle = IRON; c.lineWidth = 0.15; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(kx, ky); c.lineTo(fx, fy + 0.24); c.stroke();
    c.save(); c.translate(fx, fy); c.rotate(tip); c.fillStyle = IRON; c.beginPath(); c.roundRect(-0.2, -0.05, 0.62, 0.32, 0.12); c.rect(-0.2, 0.1, 0.34, 0.42); c.fill(); c.fillStyle = SNOW; c.beginPath(); c.roundRect(-0.13, 0.04, 0.47, 0.17, 0.08); c.rect(-0.13, 0.12, 0.2, 0.33); c.fill(); c.restore();
  };
  legs(true);
  c.save(); c.translate(0, 0.58); c.rotate(o.lean); c.scale(1 + o.squash * 0.5, 1 - o.squash);
  // the spout is its tail: tipped back, it is a rocket
  c.lineJoin = 'round'; c.fillStyle = o.cold || o.pale ? SNOW : GREEN; c.strokeStyle = IRON; c.lineWidth = 0.1;
  c.beginPath(); c.moveTo(-0.5, 0.2); c.quadraticCurveTo(-1, 0.22, -1.12, 0.72); c.lineTo(-1.34, 0.76); c.lineTo(-1.22, 1); c.lineTo(-0.86, 0.9); c.quadraticCurveTo(-0.82, 0.66, -0.5, 0.72); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = IRON; c.lineWidth = 0.14; c.beginPath(); c.moveTo(-0.52, 0.86); c.bezierCurveTo(-0.62, 1.95, 0.62, 1.95, 0.52, 0.86); c.stroke();   // the bail
  const body = () => { c.beginPath(); c.moveTo(-0.62, 0); c.bezierCurveTo(-0.98, 0.32, -0.76, 1.02, -0.38, 1.04); c.lineTo(0.38, 1.04); c.bezierCurveTo(0.76, 1.02, 0.98, 0.32, 0.62, 0); c.closePath(); };
  body(); c.fillStyle = o.cold ? ICY : SNOW; c.fill();
  if (!o.cold && !o.pale) { c.save(); body(); c.clip(); c.fillStyle = GREEN; c.fillRect(-1, 0, 2, 0.02 + o.p * 1.06); c.restore(); }
  c.fillStyle = IRON; c.beginPath(); c.ellipse(-0.58, 0.16, 0.07, 0.1, 0.5, 0, TAU); c.ellipse(0.44, 0.13, 0.12, 0.05, -0.3, 0, TAU); c.fill();         // chips
  c.strokeStyle = SNOW; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.63, 0.42); c.quadraticCurveTo(0.65, 0.72, 0.45, 0.86); c.stroke();
  c.strokeStyle = IRON; c.lineWidth = 0.1; body(); c.stroke();
  c.save(); c.translate(0, 1.05 + o.lid * 0.4); c.rotate(o.lid * 0.5 * Math.sin(o.step * 2.3));
  c.fillStyle = o.cold || o.pale ? SNOW : GREEN; c.beginPath(); c.moveTo(-0.42, 0); c.quadraticCurveTo(0, 0.36, 0.42, 0); c.closePath(); c.fill(); c.stroke(); dot(c, IRON, 0, 0.27, 0.11); c.restore();
  c.restore();
  legs(false);
  if (o.cold) { c.fillStyle = SNOW; c.beginPath(); c.ellipse(0, 0.02, 1.2, 0.22, 0, 0, Math.PI); c.fill(); for (let i = 0; i < 5; i++) fillOf(c, BLUE, [-0.7 + i * 0.3, 0.62, -0.5 + i * 0.3, 0.62, -0.6 + i * 0.3, 0.2 - some(i, 2) * 0.12]); }
}
