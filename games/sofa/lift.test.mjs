// node games/sofa/lift.test.mjs
// a nasty pair of hands: lifts all the time. Nobody who moved in may ever be lost, and nothing may hang in the air or overlap
import { playOut } from '../../base/index.js';
import { W, H, isHome } from './things.js';
const g = (await import('./game.js')).default; let bad = 0;
for (let seed = 1; seed <= 6; seed++) { let next = 0, want = {};
  g.bots.nasty = (w, me, { t, rng }) => { if (t > next) { next = t + 0.12; want = { point: [rng(), 0.3 + rng() * 0.7], drop: rng() < 0.6 ? 1 : 0, lift: rng() < 0.25 ? 1 : 0, turn: rng() < 0.2 ? 1 : 0, next: rng() < 0.2 ? 1 : 0 }; } else want = { point: want.point }; return want; };
  const r = playOut(g, { seed, bot: 'nasty', seconds: 400, watch: (m, i) => { if (i % 30) return; const w = m.world, at = [...w.pieces.map((p) => p.who), ...w.tray.map((x) => x?.who)].filter(Boolean), gone = w.housed.filter((n) => !at.includes(n)); if (gone.length) { bad++; console.log('lost', gone, 'at', m.ctx.t); }
    const seen = new Set(); for (const p of w.pieces) { if (p.x < 0 || p.x + p.w > W || p.y < 0) { bad++; console.log('outside', p); } for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) { const k = `${x},${y}`; if (seen.has(k)) { bad++; } seen.add(k); } } for (const p of w.pieces) if (p.y > 0 && ![...Array(p.w)].some((_, i) => seen.has(`${p.x + i},${p.y - 1}`))) { bad++; console.log('floats', p.kind); } } });
  console.log(seed, 'things', r.match.world.pieces.length, 'housed', r.match.world.housed.length, 'lifts', r.heard.lift, 'bad number', r.bad); }
console.log('faults', bad); process.exit(bad ? 1 : 0);
