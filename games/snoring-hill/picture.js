// The village on the title before there is one of your own: a few streets, set out by hand, by the rules' own measures.
import { begin, slotsOf, decorOf } from './rules.js';
import { upAt, onHead } from './hill.js';
import { makeRng } from '../../base/index.js';
export function picture(coat = 0) {
  const w = begin({ rng: makeRng('title'), options: { coat } }); let guests = w.plan.flat(); const face = (x, z) => { const u = upAt(x, z, 1.2); return Math.atan2(u.x * 1.4, u.z * 1.4 + 0.34); };
  const put = (kind, x, z, size, look, yaw = face(x, z), join = []) => { const t = { id: ++w.ids, kind, x, z, yaw, size, join, head: onHead(x, z), up: false, look, born: 0 }; w.things.push(t); if (kind === 'house') { w.lives[t.id] = guests.shift(); w.moved++; } return t; };
  const row = (x, z, sizes, look) => { let t = put('house', x, z, sizes[0], look); sizes.slice(1).forEach((n, i) => { const s = slotsOf(w, t).sort((a, b) => b.x - a.x)[0]; if (s) t = put('house', s.x, s.z, n, look * 3 + i * 7 + 1, s.yaw, [t.id]); }); };
  row(-9.4, 1.6, [2, 3, 1], 12); row(-2.6, 3.1, [1, 2, 4, 2], 31); row(-4.2, -1.8, [5], 44); row(3.6, -1.2, [2, 6], 58); row(0.2, -1.6, [2], 63); row(11.0, 2.6, [1], 77);
  for (const [x, z, s] of [[-6.2, 4.6, 3], [-11.6, -1.2, 3], [-7.6, -2.2, 2], [5.9, 2.2, 3], [2.4, -4.6, 3], [-1.2, 5.3, 1], [-12.6, 2.4, 2], [7.2, -3.0, 2]]) put('tree', x, z, s, Math.round(x * 7 + z * 3 + 99));
  put('garden', -5.4, 1.4, 3, 6); put('spring', 1.6, 1.0, 2, 3);
  w.level = w.aim = 3.7; w.chapter = 0; w.decor = decorOf(w); w.stage = true; return w;
}
