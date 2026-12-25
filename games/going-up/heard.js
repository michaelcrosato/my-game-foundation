// Which sound each event makes, how loud and from which side.
const side = (e) => Math.max(-0.7, Math.min(0.7, (e.x ?? 0) / 13));
let n = 0; const STEPS = [1, 1.08, 0.94, 1.13, 1.03, 0.9, 1.06], next = () => STEPS[n++ % 7];      // the same thing twice is never quite the same sound
const at = (as, gain = 1, pitch = 1) => (e) => ({ as, gain: gain * (0.9 + (n % 3) * 0.08), pan: side(e), pitch: pitch * next() });
export const heard = {
  fire: (e) => ({ as: e.bowl ? 'whump' : 'pock', gain: e.bowl ? 0.8 : 0.5 + (e.i % 3) * 0.06, pan: side(e) * 0.5, pitch: [1, 1.09, 0.95, 1.14, 1.03, 0.9, 1.06][e.i % 7] }),
  hit: (e) => ({ as: `hit-${e.mat}`, gain: e.mat === 'crock' ? 0.75 : 0.5, pan: side(e), pitch: next() }), ko: (e) => ({ as: 'ko', gain: 0.6, pan: side(e), mat: e.mat }), knock: at('knock', 0.55),
  off: (e) => ({ as: e.big ? 'bigoff' : 'off', gain: e.big ? 1 : 0.34, pan: side(e), pitch: (1.25 - Math.min(0.6, e.w * 0.08)) * [1, 1.12, 0.92, 1.2, 0.85][e.id % 5], mat: e.mat }), bigIn: 'bigin', bigDown: 'bigdown', express: 'express',
  chainUp: (e) => ({ as: 'chain', gain: 0.4, step: e.n }), chain: null, land: (e) => (e.w > 5 ? null : { as: 'land', gain: 0.24 + e.w * 0.07, pan: side(e), pitch: next() }), thud: at('thud', 0.9), pop: at('pop', 0.6), hop: null, swat: at('swat', 0.35), bowl: at('bowl', 0.7),
  boom: at('boom', 0.8), bang: at('bang', 0.6), bolt: at('bolt', 0.75), mark: at('mark', 0.3), dash: at('dash', 0.5), ram: at('ram', 0.75), hurt: 'hurt', brolly: 'brolly', lurch: { as: 'lurch', gain: 0.75 }, notyet: 'notyet', heavy: 'heavy', groan: 'groan', crates: 'crates', gift: 'gift', heal: 'heal', arrive: 'bell', roof: 'roof', dead: 'dead',
  perch: at('perch', 0.3), charge: (e) => ({ as: 'charge', gain: e.big ? 0.8 : 0.4, pan: side(e), pitch: e.big ? 0.6 : 1 }), windup: (e) => ({ as: 'windup', gain: e.big ? 1 : 0.75, pan: side(e), pitch: e.big ? 0.55 : next() }), spit: (e) => ({ as: e.k === 'tuba' || e.k === 'Piano' ? 'toot' : 'spit', gain: 0.45, pan: side(e) }), fizz: at('fizz', 0.35), jump: at('boing', 0.3), lit: at('ring', 0.4), thump: 'thump', upagain: null,
};
