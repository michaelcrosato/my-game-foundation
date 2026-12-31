// Letters knitted stitch by stitch. A piece is knitted once for its size and kept.
const F = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 01010 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 01010 00100 00100 00100 01010 10001', Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111', 0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100', '-': '000 000 000 111 000 000 000', ' ': '00 00 00 00 00 00 00', '!': '1 1 1 1 1 0 1' };
const G = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, v.split(' ')]));
export const wideOf = (text) => [...text.toUpperCase()].reduce((n, q) => n + (G[q] ?? G[' '])[0].length + 1, -1);
const dark = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(Math.min(255, Math.max(0, v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const kept = new Map();
/**
 * A knitted piece. rows: lines of words; ground, ink: colours; pad: stitches round it; trim: a row of teeth above and below in this colour; s: a stitch's width in real pixels.
 * Answers { canvas, cols, lines }.
 */
export function knit(doc, rows, { ground, ink, pad = 2, trim = null, s = 8, cols = 0, ragged = false }) {
  s = Math.max(2, Math.round(s)); const key = [rows.join('|'), ground, ink, pad, trim, s, cols, ragged].join('/'); let it = kept.get(key); if (it) return it; if (kept.size > 60) kept.clear();
  const band = trim ? 3 : 0, wide = Math.max(cols, ...rows.map(wideOf)) + pad * 2, lines = rows.length * 9 - 2 + pad * 2 + band * 2, h = s * 0.86, canvas = doc.createElement('canvas'); canvas.width = Math.ceil(wide * s + 4); canvas.height = Math.ceil((lines + 0.5) * h + 6);
  const c = canvas.getContext('2d'), on = new Map(); c.lineCap = 'round'; c.translate(2, 2);
  rows.forEach((r, j) => { let x = Math.floor((wide - wideOf(r)) / 2); for (const q of r.toUpperCase()) { const g = G[q] ?? G[' ']; g.forEach((bits, y) => { for (let i = 0; i < bits.length; i++) if (bits[i] === '1') on.set(`${x + i},${band + pad + j * 9 + y}`, ink); }); x += g[0].length + 1; } });
  if (trim) for (let x = 0; x < wide; x++) { const u = x % 4; on.set(`${x},0`, trim); on.set(`${x},${lines - 1}`, trim); if (u !== 1) { on.set(`${x},1`, u === 3 ? trim : ground); on.set(`${x},${lines - 2}`, u === 3 ? trim : ground); } }
  c.fillStyle = dark(ground, 0.55); c.fillRect(0, h * 0.2, wide * s, lines * h);
  for (const pass of [0, 1]) for (let y = 0; y < lines; y++) for (let x = 0; x < wide; x++) {
    const q = on.get(`${x},${y}`) ?? ground, n = Math.sin(x * 12.9 + y * 78.2) * 0.05; c.strokeStyle = dark(q, pass ? 1.03 + n : 0.68); c.lineWidth = s * (pass ? 0.36 : 0.5); const X = x * s, Y = y * h;
    c.beginPath(); c.moveTo(X + s * 0.2, Y + h * 0.16); c.lineTo(X + s * 0.46, Y + h * 1.02); c.moveTo(X + s * 0.8, Y + h * 0.16); c.lineTo(X + s * 0.54, Y + h * 1.02); c.stroke();
  }
  it = { canvas, cols: wide, lines, w: canvas.width, h: canvas.height }; kept.set(key, it); return it;
}
