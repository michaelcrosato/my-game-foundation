// The guests: the same few balls and cones, put together differently for each kind.
const SCARF = ['#a8402f', '#2f6f73', '#c08a2c', '#49607f', '#6f4a63', '#4e7352'];
export const scarfOf = (id) => SCARF[[...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % SCARF.length >>> 0] ?? SCARF[0];
export function folkOf(K, { id, kind, coat }) {
  const g = K.piece(), pale = '#f0e2cc', ink = '#2a201c', scarf = scarfOf(id);
  if (kind === 'bird') { g.add('ball', coat, [0, 0.2, 0, 0.17, 0.18, 0.2]); g.add('ball', pale, [0, 0.17, 0.07, 0.13, 0.13, 0.14]); g.add('ball', coat, [0, 0.42, 0.03, 0.13]); g.add('cone', '#d99a3a', [0, 0.41, 0.14, 0.035, 0.1, 0.035, Math.PI / 2, 0, 0]); g.add('box', coat, [0, 0.16, -0.22, 0.12, 0.03, 0.2, 0.5, 0, 0]); for (const s of [-1, 1]) g.add('ball', coat, [s * 0.16, 0.22, -0.02, 0.05, 0.12, 0.13]); }
  else if (kind === 'toad') { g.add('ball', coat, [0, 0.17, 0, 0.23, 0.17, 0.22]); g.add('ball', '#dfe0b0', [0, 0.13, 0.06, 0.18, 0.12, 0.18]); g.add('ball', coat, [0, 0.36, 0.05, 0.2, 0.13, 0.18]); for (const s of [-1, 1]) { g.add('bead', coat, [s * 0.11, 0.48, 0.05, 0.075]); g.add('ball', coat, [s * 0.2, 0.07, 0.09, 0.08, 0.06, 0.13]); } }
  else {
    const hare = kind === 'hare', mole = kind === 'mole'; g.add('ball', coat, [0, 0.21, 0, 0.18, 0.21, 0.17]); g.add('ball', pale, [0, 0.19, 0.06, 0.12, 0.16, 0.13]); g.add('ball', coat, [0, 0.48, 0.02, 0.165, 0.15, 0.16]); g.add('ball', kind === 'mole' ? '#d8a8a0' : pale, [0, 0.44, 0.15, mole ? 0.06 : 0.08, 0.06, mole ? 0.12 : 0.08]); g.add('bead', ink, [0, 0.46, mole ? 0.27 : 0.225, 0.028]);
    if (kind === 'mouse') for (const s of [-1, 1]) { g.add('ball', coat, [s * 0.14, 0.62, -0.01, 0.1, 0.1, 0.035]); g.add('ball', '#e0a8a0', [s * 0.14, 0.62, 0.02, 0.065, 0.065, 0.02]); }
    if (hare) for (const s of [-1, 1]) { g.add('ball', coat, [s * 0.075, 0.76, -0.02, 0.05, 0.2, 0.035, 0, 0, -s * 0.15]); g.add('ball', '#e0b8a8', [s * 0.078, 0.76, 0.008, 0.028, 0.15, 0.02, 0, 0, -s * 0.15]); }
    if (kind === 'squirrel') { for (const s of [-1, 1]) g.add('cone', coat, [s * 0.1, 0.58, 0, 0.045, 0.15, 0.04]); g.add('ball', coat, [0, 0.26, -0.24, 0.1, 0.22, 0.1]); g.add('ball', coat, [0, 0.5, -0.31, 0.12, 0.16, 0.11]); }
    if (kind === 'hedgehog') for (let i = 0; i < 26; i++) { const a = -2.6 + (i % 7) * 0.87, b = 0.15 + Math.floor(i / 7) * 0.36; const x = Math.sin(a) * Math.cos(b), z = -Math.abs(Math.cos(a) * Math.cos(b)) - 0.05, y = Math.sin(b); g.add('cone', i % 2 ? coat : '#caa988', [x * 0.15, 0.3 + y * 0.28, z * 0.13, 0.035, 0.17, 0.035, -1.1 * Math.cos(b), 0, -x * 1.2]); }
  }
  const ey = kind === 'toad' ? 0.49 : kind === 'bird' ? 0.45 : 0.51, ez = kind === 'toad' ? 0.11 : kind === 'bird' ? 0.13 : 0.155, ex = kind === 'toad' ? 0.11 : 0.07;
  for (const s of [-1, 1]) { g.add('bead', ink, [s * ex, ey, ez, 0.026]); g.add('bead', '#ffffff', [s * ex + 0.008, ey + 0.012, ez + 0.02, 0.009]); }
  if (kind !== 'toad') g.add('ring', scarf, [0, kind === 'bird' ? 0.31 : 0.345, 0.01, 0.125, 0.32, 0.125]); else g.add('ring', scarf, [0, 0.265, 0.02, 0.17, 0.3, 0.16]);
  g.add('box', scarf, [0.07, kind === 'toad' ? 0.1 : 0.17, 0.17, 0.06, 0.16, 0.025, -0.15, 0, 0.1]);
  return g.done();
}
export function luggageOf(K, id) { const g = K.piece(), c = scarfOf(id + 'x'); g.add('box', c, [0.32, 0, 0.02, 0.3, 0.22, 0.13]); for (const s of [-0.08, 0.08]) g.add('box', '#4d3527', [0.32 + s, 0, 0.02, 0.03, 0.225, 0.14]); g.add('box', '#4d3527', [0.32, 0.22, 0.02, 0.1, 0.03, 0.03]); g.add('box', '#ecd6a8', [0.4, 0.06, 0.095, 0.09, 0.12, 0.012, 0, 0, 0.2]); return g.done(); }
