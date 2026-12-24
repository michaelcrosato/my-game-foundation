// Puts pictures on one labelled sheet.
import { createCanvas } from '@napi-rs/canvas';
/** @param {{ name:string, picture:any }[][]} rows */
export function sheetOf(rows, { tall = 300, gap = 10, label = 22 } = {}) {
  const sized = rows.map((row) => row.map((c) => ({ ...c, w: Math.round((c.picture.width / c.picture.height) * tall) })));
  const W = Math.max(...sized.map((r) => r.reduce((s, c) => s + c.w + gap, gap))), H = sized.length * (tall + label + gap) + gap, out = createCanvas(W, H), x = out.getContext('2d');
  x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, W, H); x.font = '14px sans-serif'; x.textBaseline = 'middle'; x.imageSmoothingQuality = 'high';
  sized.forEach((row, i) => { let at = gap; const y = gap + i * (tall + label + gap); for (const c of row) { x.fillStyle = '#111'; x.fillText(c.name, at, y + label / 2, c.w); x.drawImage(c.picture, at, y + label, c.w, tall); at += c.w + gap; } });
  return out;
}
