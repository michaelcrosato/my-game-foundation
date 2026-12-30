// Which sound each event makes. Things sound like what they're made of.
import { KINDS } from './things.js';
const size = (k) => { const { w, h } = KINDS[k]; return Math.sqrt(12 / (w * h)); };
let nth = 0;
export const heard = {
  drop: (e) => ({ as: 'let', gain: 0.5 }), land: (e) => ({ as: e.mat, pitch: size(e.kind) * (0.96 + (e.id % 5) * 0.02), gain: 0.95 + e.power * 0.85, pan: (e.x - 22) / 40 }),
  lit: (e) => ({ as: 'light', step: e.count, pan: (e.x - 22) / 34 }), met: (e) => ({ as: 'meet', step: e.x | 0, gain: e.first ? 1 : 0.55, wait: 0.12 }), moved: (e) => ({ as: 'home', step: e.count, gain: 0.72, wait: 0.05 }),
  knock: 'knock', fell: (e, app) => ({ as: 'thump', pitch: size(e.kind), gain: e.fresh ? 0.6 : 0.3, wait: 0.12 }), found: 'found', hour: 'hour', present: 'home', visit: (e) => ({ as: e.kind === 'cat' ? 'purr' : 'sit' }), dark: 'dull', stiff: 'dull', turn: 'flip', pick: (e) => ({ as: 'tick', pitch: 0.9 + ((e.slot * 5 + (nth = (nth + 1) % 7)) % 7) * 0.045, gain: 0.8 + (nth % 3) * 0.12 }), swap: 'sweep', lift: 'lift', blocked: 'dull', finale: 'wonder',
};
