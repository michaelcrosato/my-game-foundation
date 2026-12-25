// Sound made visible: the shape of each sound and its spectrogram on one sheet, a mix along its time, and .wav files.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import { RATE } from './real-sound.mjs';
import { spectrum, peak } from './ears.mjs';

const INK = '#191919', SOFT = '#666', LINE = '#ddd', MUSIC = '#257de0', EFFECTS = '#f47230', BAD = '#c62828', LOW = 50, HIGH = 16000;
const font = (px, bold = false) => `${bold ? 'bold ' : ''}${px}px sans-serif`;
export function saveWav(file, channels) {
  const n = channels[0].length, c = channels.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, channels[k][i])) * 32767), 44 + (i * c + k) * 2);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, b);
}
/** White for nothing, then deeper blue the louder: 60 dB from end to end. */
const SHADE = [[255, 255, 255], [214, 230, 250], [140, 184, 240], [56, 120, 210], [18, 58, 140], [6, 16, 60]];
const shade = (v) => { const p = Math.max(0, Math.min(1, v)) * (SHADE.length - 1), i = Math.min(SHADE.length - 2, Math.floor(p)), f = p - i; return SHADE[i].map((c, k) => c + (SHADE[i + 1][k] - c) * f); };
/** A spectrogram into a box: time across, pitch up in octaves, `top` dB the darkest. Without it the loudest spot is. */
function spectrogram(c, x, from, to, box, { size = 2048, top = null } = {}) {
  const { x: X, y: Y, w, h } = box, img = c.createImageData(w, h), cols = [], wide = RATE / size;
  for (let i = 0; i < w; i++) cols.push(spectrum(x, Math.round(from + ((i + 0.5) / w) * (to - from)) - size / 2, size).map((p, k) => 10 * Math.log10(p + 1e-18) + 3 * Math.log2(Math.max(1, k * wide) / 1000)));   // 3 dB an octave: sounds fall off upwards, and the eye should see the top too
  const most = top ?? cols.reduce((m, col) => col.reduce((n, v) => Math.max(n, v), m), -99);
  for (let j = 0; j < h; j++) { const hi = LOW * (HIGH / LOW) ** (1 - j / h) / wide, lo = LOW * (HIGH / LOW) ** (1 - (j + 1) / h) / wide; for (let i = 0; i < w; i++) { let v = -999; if (hi - lo < 1) { const k = Math.floor(hi), f = hi - k; v = cols[i][k] * (1 - f) + (cols[i][k + 1] ?? -999) * f; } else for (let k = Math.ceil(lo); k <= hi; k++) v = Math.max(v, cols[i][k] ?? -999); const s = shade((v - most + 60) / 60), p = (j * w + i) * 4; img.data[p] = s[0]; img.data[p + 1] = s[1]; img.data[p + 2] = s[2]; img.data[p + 3] = 255; } }
  c.putImageData(img, X, Y); c.strokeStyle = LINE; c.lineWidth = 1; c.strokeRect(X - 0.5, Y - 0.5, w + 1, h + 1);
}
const yOf = (f, box) => box.y + box.h * (1 - Math.log(f / LOW) / Math.log(HIGH / LOW));
function pitches(c, box, side = true) { c.font = font(11); c.textAlign = 'right'; c.textBaseline = 'middle'; for (const [f, say] of [[100, '100 Hz'], [1000, '1 kHz'], [10000, '10 kHz']]) { const y = Math.round(yOf(f, box)) + 0.5; c.strokeStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.moveTo(box.x, y); c.lineTo(box.x + box.w, y); c.stroke(); if (side) { c.fillStyle = SOFT; c.fillText(say, box.x - 5, y); } } c.textAlign = 'left'; }

const SPANS = [0.25, 1, 4];
/** @param {{ name, note, flags:string[], pale?:boolean, shots:{ x, on, long, say }[] }[]} list */
export function soundSheet(title, list, { wide = 1900 } = {}) {
  const gap = 18, W = 150, H = 128, wave = 44, head = 42, foot = 32, tall = head + wave + H + foot, cards = list.map((s) => ({ ...s, w: 48 + s.shots.length * (W + 8) })), rows = [[]];
  let at = gap; for (const s of cards) { if (at + s.w > wide && rows.at(-1).length) { rows.push([]); at = gap; } s.x = at; at += s.w + gap; rows.at(-1).push(s); }
  const out = createCanvas(wide, 58 + rows.length * (tall + gap)), c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height); c.textBaseline = 'middle';
  c.fillStyle = INK; c.font = font(20, true); c.fillText(title, gap, 22); c.font = font(13); c.fillStyle = SOFT; c.fillText('Each: the shape of the wave, then its spectrogram (darker is louder, 60 dB from white to darkest). The time across is written under it: ¼, 1 or 4 seconds. Loudness in LUFS: -14 a loud song, -30 quiet, -50 hardly there.', gap, 44);
  rows.forEach((row, r) => { for (const s of row) {
    const y = 58 + r * (tall + gap), X = s.x + 48; c.fillStyle = s.flags.length ? BAD : s.pale ? SOFT : INK; c.font = font(16, true); c.fillText(s.name, X, y + 10, s.w - 48); const w = c.measureText(s.name).width;
    c.font = font(12); if (s.flags.length) c.fillText(`▲ ${s.flags.join(', ')}`, X + w + 8, y + 10, Math.max(20, s.w - 56 - w)); c.fillStyle = SOFT; c.fillText(s.note, X, y + 28, s.w - 48);
    s.shots.forEach((p, i) => {
      const bx = X + i * (W + 8), span = SPANS.find((q) => p.long * 1.05 < q * 0.96) ?? 4, from = Math.round((p.on - span * 0.04) * RATE), to = from + span * RATE, my = y + head + wave / 2, top = peak(p.x, Math.max(0, from), Math.min(p.x.length, to)) || 1;
      c.fillStyle = s.pale ? '#999' : INK; for (let k = 0; k < W; k++) { const a = Math.max(0, Math.floor(from + (k / W) * (to - from))), b = Math.min(p.x.length, Math.ceil(from + ((k + 1) / W) * (to - from))); let lo = 0, hi = 0; for (let q = a; q < b; q++) { if (p.x[q] < lo) lo = p.x[q]; if (p.x[q] > hi) hi = p.x[q]; } const u = (hi / top) * (wave / 2 - 2), d = (-lo / top) * (wave / 2 - 2); c.fillRect(bx + k, my - u, 1, Math.max(1, u + d)); }
      const box = { x: bx, y: y + head + wave, w: W, h: H }; spectrogram(c, p.x, from, to, box, { size: span < 0.5 ? 1024 : 2048 }); pitches(c, box, i === 0);
      c.font = font(12); c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(p.say, bx, box.y + H + 9, W); c.fillStyle = SOFT; c.fillText(`${span === 0.25 ? '¼ second' : span === 1 ? '1 second' : '4 seconds'} across`, bx, box.y + H + 23, W);
    });
  } });
  return out;
}
/** The whole mix along its time. `lanes` are rows of marks: { name, bus, marks: [{ t, loud, lost }] }, `lines` are loudness every 10 ms. */
export function mixSheet(title, { x, seconds, whole, music, effects, down, lanes, starts, notes = [] }, { wide = 1900 } = {}) {
  const L = 120, R = 20, W = wide - L - R, H1 = 200, H2 = 300, lane = 19, top = 66, y2 = top + H1 + 52, y3 = y2 + H2 + 34, out = createCanvas(wide, y3 + lanes.length * lane + 34), c = out.getContext('2d'), X = (t) => L + (t / seconds) * W;
  c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height); c.textBaseline = 'middle'; c.fillStyle = INK; c.font = font(20, true); c.fillText(title, 18, 22);
  const Y = (v) => top + H1 * (1 - (Math.max(-60, Math.min(0, v)) + 60) / 60);
  c.font = font(13); let kx = L; for (const [say, col, w] of [['all you hear', '#8a8a8a', 6], ['music', MUSIC, 2], ['effects', EFFECTS, 2], ['pushed down by the limiter', BAD, 6]]) { c.fillStyle = col; c.fillRect(kx, 48 - w / 2, 22, w); c.fillStyle = INK; c.fillText(say, kx + 28, 48); kx += 48 + c.measureText(say).width; }
  c.fillStyle = SOFT; c.fillText('Below: each time a sound is played. Taller is louder; hollow and red is lost under the rest.', kx + 20, 48);
  c.fillStyle = SOFT; c.font = font(11); c.textAlign = 'right'; for (const v of [0, -14, -30, -45, -60]) { c.strokeStyle = LINE; c.beginPath(); c.moveTo(L, Math.round(Y(v)) + 0.5); c.lineTo(L + W, Math.round(Y(v)) + 0.5); c.stroke(); c.fillText(v === 0 ? '0 LUFS' : v === -14 ? '-14 loud song' : v === -60 ? '-60 nothing' : v, L - 6, Y(v)); } c.textAlign = 'left';
  c.fillStyle = '#d9d9d9'; c.beginPath(); c.moveTo(L, Y(-60)); whole.forEach((v, i) => c.lineTo(X(i / 100), Y(v))); c.lineTo(L + W, Y(-60)); c.fill();
  for (const [line, col] of [[music, MUSIC], [effects, EFFECTS]]) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); line.forEach((v, i) => { if (i % 3 === 0) c.lineTo(X(i / 100), Y(v)); }); c.stroke(); } c.lineWidth = 1;
  c.fillStyle = BAD; down.forEach((v, i) => { if (v > 0.5) c.fillRect(X(i * 0.02), top, Math.max(1, W * 0.02 / seconds), v * H1 / 60); });
  const box = { x: L, y: y2, w: W, h: H2 }; spectrogram(c, x, 0, seconds * RATE, box, { size: 4096 }); pitches(c, box);
  c.font = font(11); c.fillStyle = SOFT; c.textAlign = 'center'; for (let t = 0; t <= seconds; t += seconds > 60 ? 10 : 2) { for (const [a, b] of [[top, top + H1], [y3 - 8, y3 + lanes.length * lane]]) { c.strokeStyle = 'rgba(0,0,0,0.07)'; c.beginPath(); c.moveTo(X(t) + 0.5, a); c.lineTo(X(t) + 0.5, b); c.stroke(); } c.fillText(`${t} s`, X(t), top + H1 + 12); c.fillText(`${t} s`, X(t), y3 + lanes.length * lane + 14); } c.textAlign = 'left';
  c.font = font(12); for (const s of starts) if (s.t > 0) { c.fillStyle = INK; c.fillRect(X(s.t), top, 1, H1); c.fillText(s.name, X(s.t) + 4, top + H1 - 8); }
  for (const n of notes) { c.fillStyle = BAD; c.fillRect(X(n.from), y2 - 12, Math.max(3, X(n.to) - X(n.from)), 5); c.fillText(n.say, X(n.from), y2 - 21); }
  lanes.forEach((l, i) => { const y = y3 + i * lane; c.fillStyle = i % 2 ? '#fff' : '#f5f5f5'; c.fillRect(L, y, W, lane); c.fillStyle = INK; c.font = font(12); c.textAlign = 'right'; c.fillText(l.name, L - 6, y + lane / 2, L - 12); c.textAlign = 'left'; for (const m of l.marks) { if (m.to) { c.fillStyle = EFFECTS; const h = Math.max(1, m.high * (lane - 4)); c.fillRect(X(m.t), y + lane - 2 - h, Math.max(1, X(m.to) - X(m.t)), h); continue; } const h = 4 + (lane - 6) * Math.max(0, Math.min(1, (m.loud + 50) / 35)); c.fillStyle = l.bus === 'music' ? MUSIC : EFFECTS; if (m.lost) { c.strokeStyle = BAD; c.strokeRect(X(m.t) + 0.5, y + lane - 1.5 - h, 3, h); } else c.fillRect(X(m.t), y + lane - 1 - h, 3, h); } });
  return out;
}
