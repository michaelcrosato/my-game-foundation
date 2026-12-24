// Puts pictures on one labelled sheet that a person, or a model, can read whole: rows wrap, and pictures shrink to fit.
import { createCanvas } from '@napi-rs/canvas';
/** @param {{ name:string, picture:any }[][]} groups each group starts on a new row */
export function sheetOf(groups, { wide = 1900, gap = 10, label = 20 } = {}) {
  const many = groups.flat().length, lay = (tall) => {
    const rows = [];
    for (const g of groups) { let row = [], w = gap; for (const c of g) { const cw = Math.round((c.picture.width / c.picture.height) * tall); if (row.length && w + cw + gap > wide) { rows.push(row); row = []; w = gap; } row.push({ ...c, w: cw }); w += cw + gap; } rows.push(row); }
    return { rows, tall, h: rows.length * (tall + label + gap) + gap };
  };
  let L = lay(many <= 4 ? 440 : 340); while (L.h > wide * 1.05 && L.tall > 170) L = lay(L.tall - 10);
  const W = Math.min(wide, Math.max(...L.rows.map((r) => r.reduce((s, c) => s + c.w + gap, gap)))), out = createCanvas(W, L.h), x = out.getContext('2d');
  x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, W, L.h); x.font = '14px sans-serif'; x.textBaseline = 'middle'; x.imageSmoothingQuality = 'high';
  L.rows.forEach((row, i) => { let at = gap; const y = gap + i * (L.tall + label + gap); for (const c of row) { x.fillStyle = '#111'; x.fillText(c.name, at, y + label / 2, c.w); x.drawImage(c.picture, at, y + label, c.w, L.tall); at += c.w + gap; } });
  return out;
}
