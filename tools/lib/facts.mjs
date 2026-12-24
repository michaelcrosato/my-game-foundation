// The short facts every game writes down about itself, and how alike two of them are.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './open.mjs';
export const FACTS = ['family', 'hands', 'place', 'pressure', 'matter', 'light', 'camera', 'colours', 'typeface', 'names', 'rule'];
/** Reads the "```facts" block of a GAME.md. */
export function factsOf(text) {
  const block = text.match(/```facts\n([\s\S]*?)```/)?.[1]; if (!block) return null;
  const out = {}; for (const line of block.split('\n')) { const m = line.match(/^\s*([\w ]+?)\s*:\s*(.+)$/); if (m) out[m[1].toLowerCase()] = m[2].trim(); }
  return out;
}
/** Every game made so far: those in games/, oldest first, and those listed in workflow/elsewhere.json. */
export function shelfOfGames(except = null) {
  const out = []; const other = path.join(ROOT, 'workflow/elsewhere.json');
  if (fs.existsSync(other)) out.push(...JSON.parse(fs.readFileSync(other, 'utf8')).games);
  const dir = path.join(ROOT, 'games'); if (!fs.existsSync(dir)) return out;
  const here = fs.readdirSync(dir).filter((d) => d !== except && fs.existsSync(path.join(dir, d, 'GAME.md'))).map((d) => { const text = fs.readFileSync(path.join(dir, d, 'GAME.md'), 'utf8'); return { id: d, title: text.match(/^# (.+)/m)?.[1], made: text.match(/^made: *(\S+)/m)?.[1] ?? '', ...factsOf(text) }; });
  return out.concat(here.sort((a, b) => a.made.localeCompare(b.made)));
}
const DULL = new Set('a an the of in on at to and or with by for from its it is are be that this into out up down over under one two three all no not as your you'.split(' '));
export const wordsOf = (t) => String(t ?? '').toLowerCase().replace(/[^a-z0-9#' ]+/g, ' ').split(' ').filter((w) => w && !DULL.has(w)).map((w) => w.replace(/'s$|s$|ing$|ed$/, ''));
/** 0 to 1: how many of their telling words two lines share. */
export function closeness(a, b) { const A = new Set(wordsOf(a)), B = new Set(wordsOf(b)); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size) * (0.5 + 0.5 * Math.min(A.size, B.size) / Math.max(A.size, B.size)); }
const lab = (hex) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255), h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = h((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = h(0.2126 * r + 0.7152 * g + 0.0722 * b), z = h((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
export function colourCloseness(a, b) { const A = String(a).match(/#[0-9a-f]{6}/gi)?.map(lab), B = String(b).match(/#[0-9a-f]{6}/gi)?.map(lab); if (!A || !B) return 0; const near = (P, Q) => P.reduce((s, p) => s + Math.max(0, 1 - Math.min(...Q.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))) / 40), 0) / P.length; return (near(A, B) + near(B, A)) / 2; }
/** What two games share, worst first: [{ fact, how }] with how from 0 to 1. */
export function shared(a, b) {
  const out = [];
  for (const k of FACTS) { if (!a[k] || !b[k]) continue; const how = k === 'colours' ? colourCloseness(a[k], b[k]) : closeness(a[k], b[k]); if (how >= (k === 'colours' ? 0.6 : k === 'family' ? 0.95 : 0.34)) out.push({ fact: k, how, a: a[k], b: b[k] }); }
  return out.sort((x, y) => y.how - x.how);
}
