// Films the scenes of shelf/piles.js in plain grey, so that somebody can look at them: node test/piles-film.mjs [scene ...] [--frames 6] [--out out/piles.png] [--at 1,2,2.5] [--strobe] [--near 3]
// --strobe lays the twenty steps after each time over each other, and lets nothing sleep: what stands still gives one clean line, what shakes a thick one.
// --near 3 goes close to the car or the doll.
// Under each picture: the fastest thing, the deepest overlap and the widest gap in a joint, all in units. Dots are where things press on each other.
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import * as P from '../shelf/piles.js';
import { SCENES } from './fixtures/piles-scenes.js';
import { deepest, sunk, widest } from './fixtures/piles-measure.js';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i < 0 ? d : argv.splice(i, 2)[1]; }, frames = +opt('frames', 6), out = opt('out', 'out/piles/film.png'), ats = opt('at', null), near = +opt('near', 0), strobe = argv.includes('--strobe') && argv.splice(argv.indexOf('--strobe'), 1), names = argv.length ? argv : Object.keys(SCENES);
const W = 1880, cell = Math.floor(W / frames) - 6, rows = [];
export function draw(c, p, [x0, y0, x1], w, h, bare = false) {
  const k = w / (x1 - x0); c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); if (!bare) { c.fillStyle = '#e9e9e9'; c.fillRect(0, 0, w, h); } else c.globalAlpha = 0.2; c.scale(k, k); c.translate(-x0, -y0); c.lineWidth = 1 / k; c.lineJoin = 'round';
  const form = (s) => { c.beginPath(); if (s.r) { c.arc(0, 0, s.r, 0, 7); c.moveTo(0, 0); c.lineTo(s.r, 0); } else if (s.pts) { s.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } else c.rect(-s.w / 2, -s.h / 2, s.w, s.h); if (!bare) c.fill(); c.stroke(); };
  for (const b of p.bodies) {
    c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.m === 0 ? '#777' : b.sleep ? '#b9c4b9' : '#c9c9c9'; c.strokeStyle = '#333';
    if (b.line) { c.strokeStyle = '#555'; c.lineWidth = 2 / k; c.beginPath(); b.line.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } else for (const s of b.parts ?? [b]) { c.save(); if (b.parts) { c.translate(s.x, s.y); c.rotate(s.a); } form(s); c.restore(); }
    c.restore();
  }
  c.strokeStyle = '#a00'; for (const j of p.joints) { const [a, b] = P.ends(p, j); c.beginPath(); c.arc(a[0], a[1], 2 / k, 0, 7); c.stroke(); if (j.kind !== 'pin') { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } }
  c.restore();
}
for (const name of names) {
  const s = SCENES[name](), p = s.pile, last = Math.round(s.seconds * 60), at = ats ? ats.split(',').map((t) => Math.round(t * 60)) : Array.from({ length: frames }, (_, i) => Math.round((last * i) / (frames - 1))), row = []; let deep = 0, wide = 0;
  for (let t = 0; t <= last; t++) {
    if (at.includes(t)) {
      const who = P.get(p, s.follow ?? s.doll), v = near && who ? [who.x - near, who.y - near, who.x + near, who.y + near] : s.follow ? [who.x + s.view[0], s.view[1], who.x + s.view[2], s.view[3]] : s.view, h = Math.round((cell * (v[3] - v[1])) / (v[2] - v[0])), pic = createCanvas(cell, h + 16), c = pic.getContext('2d'); draw(c, p, v, cell, h); if (strobe) { const q = JSON.parse(JSON.stringify(p)); for (let i = 0; i < 20; i++) { P.step(q, 1 / 60, { ...s.numbers, doze: Infinity }); draw(c, q, v, cell, h, true); } }
      c.fillStyle = '#111'; c.font = '11px sans-serif'; const fast = Math.max(0, ...p.bodies.map((b) => Math.sqrt(b.vx ** 2 + b.vy ** 2))); c.fillText(`${name} ${(t / 60).toFixed(2)}s  fast ${fast.toFixed(2)}  deep ${deep.toFixed(3)}  gap ${wide.toFixed(3)}  asleep ${p.bodies.filter((b) => b.sleep).length}/${p.bodies.filter((b) => b.m > 0).length}`, 2, h + 12); row.push(pic); deep = wide = 0;
    }
    s.each?.(t, t / 60); P.step(p, 1 / 60, strobe ? { ...s.numbers, doze: Infinity } : s.numbers); deep = Math.max(deep, deepest(p), sunk(p)); wide = Math.max(wide, widest(p));
  }
  rows.push(row);
}
const H = rows.reduce((a, r) => a + Math.max(...r.map((c) => c.height)) + 6, 0), sheet = createCanvas(W, H), x = sheet.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); let y = 0;
for (const r of rows) { r.forEach((c, i) => x.drawImage(c, i * (cell + 6), y)); y += Math.max(...r.map((c) => c.height)) + 6; }
fs.mkdirSync(out.replace(/\/[^/]*$/, ''), { recursive: true }); fs.writeFileSync(out, sheet.toBuffer('image/png')); console.log(`${out} ${W}x${H}`);
