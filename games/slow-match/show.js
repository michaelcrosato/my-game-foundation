// The show: hangs the map on the wall, sews the threads, burns them. It never changes the rules.
import { DYES, TAPE, INK, SLATE } from './dye.js';
import { PODKOVA } from './face.js';
import { held } from './held.js';
import { layout } from './layout.js';
import { BLEED, town } from './town.js';
import { sounds } from './sounds.js';
import { STALL, STEP, lastOf, hotOf, fuseOf } from './rules.js';
import { canvasOf, letters, needle, running, satin, scorch, thread } from './stitch.js';
import { makeRng } from '../../base/index.js';

const FACE = '"Podkova"', turnTo = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => 1 - (1 - clamp(t)) ** 3, spring = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * 7.5) * Math.exp(-t * 5));

export async function make(app, stage, tell) {
  await tell('Threading four needles', 0.2);
  const face = new app.env.FontFace('Podkova', `url(${PODKOVA})`); await face.load(); app.env.document.fonts.add(face);
  app.pane.font = FACE;
  const fizz = sounds(app.sound), rng = makeRng('show');
  const S = app.show_ = { time: 0, tod: 0, caption: null, L: null, taught: {} };                     // what the screens may read
  let ground = null, marks = null, low = null, stalls = [], key = '', titles = null, was = [], now = [], bits = [], embers = [], laid = [], burnt = [], jerk = { x: 0, y: 0, vx: 0, vy: 0 }, beat = 0, note = 0, outside = 4, thump = 0, hung = false;
  held.tall = stage.h > stage.w * 1.15;

  const fit = (world) => {
    held.tall = stage.h > stage.w * 1.15;
    const L = S.L = layout(app.pane, world), k = `${stage.w}/${stage.h}/${stage.dpr}/${L.u.toFixed(2)}/${L.W}`;
    if (k === key) return L;
    key = k; ground = town(L, stage.w, stage.h, stage.dpr, FACE);
    marks = canvasOf(L.W * L.u * stage.dpr + 40, L.H * L.u * stage.dpr + 40); laid = []; burnt = [];
    low = canvasOf(stage.w / 14, stage.h / 14); stalls = DYES.map((d, i) => awning(i, L.u * stage.dpr)); titles = null;
    return L;
  };
  const markCtx = (L) => { const c = marks.getContext('2d'); c.setTransform(stage.dpr, 0, 0, stage.dpr, 20, 20); return c; };
  const inMarks = (L, p, a, b) => { const pts = []; for (let i = Math.max(0, a); i <= Math.min(p.px.length - 1, b); i++) pts[i] = [p.px[i] * L.u, p.py[i] * L.u]; return pts; };

  /** A stall's awning from the front of the map: each dyer cuts theirs differently. */
  function awning(who, u) {
    const r = STALL * u, s = canvasOf(r * 2.5, r * 2.5), c = s.getContext('2d'), D = DYES[who], q = makeRng(`awning${who}`), k = u / 80, W = { body: TAPE, dark: '#b9ab8c', light: '#fffaf0' };
    c.translate(r * 1.25, r * 1.25);
    c.fillStyle = 'rgba(34,20,10,.42)'; c.beginPath(); c.arc(r * 0.09, r * 0.17, r * 1.02, 0, 7); c.fill();
    const n = [12, 8, 16, 20][who], rim = (a) => r * (0.95 + 0.06 * Math.abs(Math.sin(a * n / 2))), wedge = (a, b, i0, i1) => { const p = []; for (let i = 0; i <= 6; i++) { const t = a + ((b - a) * i) / 6; p.push([Math.cos(t) * (i1 === 1 ? rim(t) : r * i1), Math.sin(t) * (i1 === 1 ? rim(t) : r * i1)]); } if (i0) for (let i = 6; i >= 0; i--) { const t = a + ((b - a) * i) / 6; p.push([Math.cos(t) * r * i0, Math.sin(t) * r * i0]); } else p.push([0, 0]); return p; };
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2, rings = who === 2 ? [[0, 0.36], [0.36, 0.7], [0.7, 1]] : who === 3 ? [[0, 0.62], [0.62, 1]] : [[0, 1]]; rings.forEach(([i0, i1], j) => { const mine = who === 2 ? j % 2 === 0 : who === 1 ? Math.floor(i / 2) % 2 === 0 : who === 3 ? (i + j) % 2 === 0 : i % 2 === 0, T = mine ? D : W; satin(c, wedge(a, b, i0, i1), m, T.body, T.dark, T.light, k, q, { lift: 0 }); }); }
    const g = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0, 'rgba(255,250,232,.34)'); g.addColorStop(0.55, 'rgba(255,250,232,0)'); g.addColorStop(1, 'rgba(24,10,4,.4)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.fillStyle = D.dark; c.beginPath(); c.arc(0, 0, r * 0.12, 0, 7); c.fill(); c.fillStyle = D.light; c.beginPath(); c.arc(-r * 0.03, -r * 0.04, r * 0.05, 0, 7); c.fill();
    return s;
  }
  const throwBits = (n, x, y, o) => { for (let i = 0; i < n; i++) { const a = rng.range(0, 6.28), v = rng.range(0.3, 1) * o.v; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 0), g: o.g ?? 0, t: 0, life: rng.range(0.5, 1) * o.life, r: rng.range(0.5, 1) * o.r, kind: o.kind, col: o.col }); } if (bits.length > 500) bits.splice(0, bits.length - 500); };
  const kick = (x, y) => { const s = app.settings.shake ?? 1; jerk.vx += x * s; jerk.vy += y * s; };
  const say = (text, seconds = 3.2, who = null) => { if (!app.demo) S.caption = { text, until: S.time + seconds, from: S.time, who }; };
  const dayOf = (w) => clamp(Math.max(...w.players.map((p) => p.pitches)) / w.target);                 // it gets light as somebody nears the last pitch
  /** This round's cut and burnt threads, laid on the map again: for a play that is taken up in the middle, and after the window changed its size. */
  const relay = (w, L) => {
    const c = markCtx(L), over = w.phase === 'burnt'; laid = []; burnt = [];
    w.players.forEach((p, i) => {
      let at = 0; const lie = (to) => { if (to > at) { thread(c, i, inMarks(L, p, at, to), p.pu, at, to, L.u, { faded: true }); at = to; } };
      for (const [, a, b] of w.burns.filter((q) => q[0] === i).sort((x, y) => x[1] - y[1])) { lie(Math.floor(a)); for (let k = 0; k < 3; k++) scorch(c, inMarks(L, p, Math.floor(a), Math.ceil(b)), a, b, L.u, rng); at = Math.ceil(b); }   // a fire passes each point about three times
      burnt[i] = at; lie(over ? p.px.length - 1 : Math.floor(p.tail / 4) * 4); laid[i] = over ? 1e6 : at;
    });
  };
  const name = (i) => DYES[i].name, alone = (w) => w.players.filter((p) => p.human).length === 1;

  const tick = (dt) => {                                      // everything that only looks: bits, embers, the cloth's swing
    S.time += dt;
    for (const b of bits) { b.t += dt; b.vy += b.g * dt; b.vx *= 1 - dt * 1.6; b.vy *= 1 - dt * (b.g ? 0.3 : 1.2); b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter((b) => b.t < b.life);
    for (const e of embers) e.t += dt; embers = embers.filter((e) => e.t < 1.5);
    jerk.vx += (-jerk.x * 420 - jerk.vx * 13) * dt; jerk.vy += (-jerk.y * 420 - jerk.vy * 13) * dt; jerk.x += jerk.vx * dt; jerk.y += jerk.vy * dt;
  };

  await tell('Hanging the map', 0.5);
  fit(null);
  return {
    begin(w) { const L = fit(w); marks.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); marks.getContext('2d').clearRect(0, 0, marks.width, marks.height); relay(w, L); bits = []; embers = []; was = []; now = []; S.caption = null; S.tod = dayOf(w); S.taught = {}; S.L = L; if (alone(w)) say('You sew in red. Nobody can stop.', 4); else say('Everybody sews. Nobody can stop.', 4); },
    stepped(w, first) {
      const L = fit(w), c = markCtx(L); if (laid.length !== w.players.length) relay(w, L);
      was = first ? null : now; now = w.players.map((p) => [p.x, p.y, p.a, p.under ? 1 : 0]); if (!was || w.phase === 'ready') was = now;
      if (!first) tick(1 / 60);
      if (w.phase === 'ready' && w.clock <= 1 / 59) { laid = w.players.map(() => 0); burnt = w.players.map(() => 0); }
      for (const f of w.fires) for (const [who, a, b] of w.phase === 'sew' || w.clock === 0 ? f.did : []) { const p = w.players[who]; scorch(c, inMarks(L, p, Math.floor(a), Math.ceil(b)), a, b, L.u, rng); burnt[who] = Math.max(burnt[who], b); const i = Math.min(p.px.length - 1, Math.round(b)); embers.push({ x: p.px[i], y: p.py[i], t: 0 }); if (rng() < 0.4) throwBits(1, p.px[i], p.py[i], { v: 1.2, up: 0.8, g: 2, life: 0.5, r: 0.035, kind: 'spark' }); if (rng() < 0.22) throwBits(1, p.px[i], p.py[i], { v: 0.25, up: 0.9, life: 1.6, r: 0.24, kind: 'smoke' }); }
      w.players.forEach((p, i) => { if (laid[i] < burnt[i]) laid[i] = Math.ceil(burnt[i] / 4) * 4; const to = Math.floor(p.tail / 4) * 4; if (to - laid[i] >= 4) { thread(c, i, inMarks(L, p, laid[i], to), p.pu, laid[i], to, L.u, { faded: true }); laid[i] = to; } });
      S.tod += (dayOf(w) - S.tod) * 0.01;
    },
    on: {
      line() { const c = marks.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(0, 0, marks.width, marks.height); c.restore(); S.caption = null; if (app.match?.world.last) say('Two fires this time. This pitch can end it.', 4); else if (app.match?.world.round === 2 && !S.taught.under) say('@under', 5); },
      go() {},
      strike(e, app) { const w = app.match?.world; e.pan = pan(e); throwBits(16, e.x, e.y, { v: 2.6, up: 1, g: 3, life: 0.6, r: 0.045, kind: 'spark' }); kick(0, 12); if (w && w.round <= 2) say(alone(w) && e.who === 0 ? 'The fire is on your thread. Sew across somebody else\'s.' : `A fire on ${name(e.who)}'s thread. It runs to the needle.`, 4.5, e.who); app.devices?.seats[e.who]?.rumble(0.3, 0.5, 200); },
      pass(e, app) { const w = app.match?.world; e.pan = pan(e); e.pitch = 2 ** ([0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19][Math.min(11, e.passes - 1)] / 12); throwBits(12, e.x, e.y, { v: 2.8, up: 0.6, g: 3, life: 0.5, r: 0.045, kind: 'spark' }); S.flash = { who: e.to, t: S.time }; kick(rng.range(-20, 20), -26); if (!w) return;
        if (e.to < w.players.filter((p) => p.human).length) app.devices?.seats[e.to]?.rumble(0.7, 0.5, 180);
        if (S.caption?.hot && e.from === 0) S.caption = null;                // it isn't on yours any more
        if (w.round <= 3 && alone(w)) { if (e.to === 0 && (S.taught.hot = (S.taught.hot ?? 0) + 1) <= 2) { say('It turned at the crossing and it\'s on yours! Sew across somebody.', 3.6, 0); if (S.caption) S.caption.hot = true; } else if (e.from === 0 && (S.taught.gave = (S.taught.gave ?? 0) + 1) <= 2) say(`You passed it to ${name(e.to)}. If they burn, you take the pitch.`, 3.6, e.to); }
        else if (w.round <= 2 && !S.taught.turn) { S.taught.turn = 1; say('At every crossing the fire changes threads.', 4, e.to); } },
      knot(e) { e.pan = pan(e); e.pitch = [1, 0.9, 1.15, 0.75][e.who]; },
      down(e) { e.pan = pan(e); if (e.who === 0) S.taught.under = 1; throwBits(3, e.x, e.y, { v: 0.5, life: 0.35, r: 0.05, kind: 'lint' }); },
      up(e) { e.pan = pan(e); throwBits(5, e.x, e.y, { v: 0.8, life: 0.4, r: 0.05, kind: 'lint' }); },
      burnt(e, app) {
        const L = S.L, c = markCtx(L), x = e.x * L.u, y = e.y * L.u, g = c.createRadialGradient(x, y, 0, x, y, L.u * 0.85); e.pan = pan(e);
        g.addColorStop(0, 'rgba(14,8,5,1)'); g.addColorStop(0.28, 'rgba(20,11,7,1)'); g.addColorStop(0.36, 'rgba(58,32,16,.85)'); g.addColorStop(1, 'rgba(110,66,26,0)'); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, r = L.u * rng.range(0.62, 0.86); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill();
        throwBits(46, e.x, e.y, { v: 4.6, up: 1.4, g: 4, life: 0.95, r: 0.06, kind: 'spark' }); throwBits(12, e.x, e.y, { v: 0.8, up: 1, life: 2.2, r: 0.42, kind: 'smoke' }); kick(rng.range(-60, 60), 130);
        S.burst = { x: e.x, y: e.y, t: S.time }; app.sound.duck?.(0.3, 1);
        const w = app.match?.world, me = w && alone(w); app.devices?.seats[e.who]?.rumble(1, 1, 380);
        const you = me && e.who === 0, yours = me && e.by === 0, lost = you ? 'You burn' : `${name(e.who)} burns`;
        say(e.alone ? `${lost} and never passed it on. ${yours ? 'You were' : `${name(e.by)} was`} furthest behind, so the pitch is ${yours ? 'yours' : 'theirs'}.` : yours ? `${lost}, and the pitch is yours.` : `${lost}. ${name(e.by)} passed it on and takes the pitch.`, 3.6, e.by);
        w?.players.forEach((p, i) => { const from = Math.max(laid[i], Math.ceil(burnt[i] / 4) * 4), to = p.px.length - 1; if (to > from) thread(c, i, inMarks(L, p, from, to), p.pu, from, to, L.u, { faded: true }); laid[i] = 1e6; });
      },
      stall(e) { e.pan = pan(e); throwBits(14, e.x, e.y, { v: 1.9, life: 0.7, r: 0.08, kind: 'lint' }); kick(0, 34); },
    },
    draw(w, alpha, app, dt) {
      const L = fit(w), c = stage.begin(), { u, ox, oy } = L, X = (x) => ox + x * u, Y = (y) => oy + y * u;
      if (app.screen !== 'play' || !w) tick(dt);
      const t = S.time, had = hung; hung = !!w;
      c.save(); c.translate(Math.max(-BLEED, Math.min(BLEED, jerk.x)), Math.max(-BLEED, Math.min(BLEED, jerk.y)));
      c.drawImage(ground, -BLEED, -BLEED, stage.w + BLEED * 2, stage.h + BLEED * 2);
      const fires = [];
      if (w) {
        c.drawImage(marks, ox - 20 / stage.dpr, oy - 20 / stage.dpr, marks.width / stage.dpr, marks.height / stage.dpr);
        const bid = w.burnt?.slot ?? w.order.find((i) => w.slots[i].owner < 0);
        w.slots.forEach((s, i) => { if (s.owner >= 0) return; const r = STALL * 0.72 * u, on = i === bid; c.save(); c.globalAlpha = on ? 1 : 0.42; running(c, Array.from({ length: 25 }, (_, j) => [X(s.x) + Math.cos(j * Math.PI / 12) * r, Y(s.y) + Math.sin(j * Math.PI / 12) * r]), on ? '#fbf6e8' : TAPE, u / 80, { dash: on ? 11 : 8, gap: 7, wide: on ? 4 : 2.6 }); if (on) { c.translate(X(s.x), Y(s.y)); c.rotate(-0.06); c.fillStyle = 'rgba(40,24,12,.35)'; c.fillRect(-u * 0.27 + 2, -u * 0.2 + 3, u * 0.54, u * 0.4); c.fillStyle = TAPE; c.fillRect(-u * 0.27, -u * 0.2, u * 0.54, u * 0.4); c.fillStyle = INK; c.font = `${u * 0.34}px ${FACE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 0, u * 0.02); } c.restore(); });
        const place = w.players.map((p, i) => { const a = was?.[i] ?? [p.x, p.y, p.a], b = now[i] ?? a; return [X(a[0] + (b[0] - a[0]) * alpha), Y(a[1] + (b[1] - a[1]) * alpha), turnTo(a[2], b[2], alpha)]; });
        const pts = w.players.map((p, i) => { const o = []; for (let j = Math.floor(p.tail); j < p.px.length; j++) o[j] = [X(p.px[j]), Y(p.py[j])]; o[p.px.length] = [place[i][0], place[i][1]]; return o; });
        if (w.phase !== 'burnt') w.players.forEach((p, i) => { const un = p.under ? [...p.pu, 1] : p.pu; thread(c, i, pts[i], p.under ? un : Object.assign([...p.pu], { [p.px.length]: 0 }), Math.floor(p.tail), p.px.length, u); });
        if (w.phase === 'sew') for (const k of w.knots) { const hot = hotOf(w, k.a) || hotOf(w, k.b); c.fillStyle = 'rgba(30,18,10,.5)'; c.beginPath(); c.arc(X(k.x) + 1, Y(k.y) + 2, u * 0.075, 0, 7); c.fill(); c.fillStyle = hot ? '#fff0c8' : '#e9dfc6'; c.beginPath(); c.arc(X(k.x), Y(k.y), u * (hot ? 0.075 : 0.06), 0, 7); c.fill(); }
        w.slots.forEach((s, i) => { if (s.owner < 0) return; const g = w.burnt?.slot === i && w.phase === 'burnt' ? spring((w.clock - 1) / 0.8) : 1, sp = stalls[s.owner], d = (sp.width / stage.dpr) * Math.max(0.05, g); c.save(); c.translate(X(s.x), Y(s.y)); c.rotate((1 - g) * 1.4 + i * 0.4); c.drawImage(sp, -d / 2, -d / 2, d, d); c.restore(); });
        w.players.forEach((p, i) => {
          const [x, y, a] = place[i], gone = w.burnt?.who === i;
          if (gone) { const f = w.clock; if (f < 1.6) needle(c, x + f * 30, y + f * f * stage.h * 0.9, a + f * 5, u * 0.95, DYES[i]); return; }   // it lets go of the wall
          if (p.under) { c.save(); c.globalAlpha = 0.5; c.strokeStyle = '#fff8e4'; c.lineWidth = u * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - Math.cos(a) * u * 0.25 - 1, y - Math.sin(a) * u * 0.25 - 2); c.lineTo(x + Math.cos(a) * u * 0.5 - 1, y + Math.sin(a) * u * 0.5 - 2); c.stroke(); c.globalAlpha = 0.75; c.strokeStyle = DYES[i].body; c.lineWidth = u * 0.05; c.setLineDash([u * 0.08, u * 0.1]); c.beginPath(); c.arc(x, y, u * 0.34, 0, 7); c.stroke(); c.restore(); return; }
          const bob = w.phase === 'sew' ? Math.sin(p.px.length * 0.8 + p.part * 8) * 0.03 : Math.sin(t * 5 + i) * 0.02;
          needle(c, x + Math.cos(a) * u * 0.2, y + Math.sin(a) * u * 0.2, a + bob, u * (p.human ? 1.06 : 0.92), DYES[i]);
        });
        if (w.phase === 'sew') for (const f of w.fires) { const p = w.players[f.p], i = Math.floor(f.at), k = f.at - i, a = pts[f.p][i] ?? pts[f.p][p.px.length], b = pts[f.p][i + 1] ?? pts[f.p][p.px.length]; if (a && b) fires.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, clamp(1 - fuseOf(w, f, app.match?.n ?? app.numbers) / 4), f]); }
        // the burning stretch between fire and needle, so that everyone can read how long is left
        for (const [, , near, f] of fires) { const p = w.players[f.p]; c.save(); c.globalAlpha = 0.5 + 0.35 * Math.sin(t * (8 + near * 14)); c.strokeStyle = '#ffcf7a'; c.lineWidth = u * 0.03; c.lineJoin = 'round'; c.beginPath(); for (let j = Math.ceil(f.at); j <= p.px.length; j++) { const q = pts[f.p][j]; if (q) c.lineTo(q[0], q[1]); } c.stroke(); c.restore(); }
      } else {
        if (had) { embers = []; bits = []; } titles ??= writeTitle(L); if (app.screen === 'title') titles.draw(c, t, fires);
      }
      if (app.screen === 'play' || app.screen === 'pause' || app.screen === 'over') if (w) cards(c, L, w, t);
      c.restore();
      light(c, w, L, fires, t);
      c.save(); c.translate(jerk.x, jerk.y);
      c.globalCompositeOperation = 'lighter';
      for (const e of embers) { const f = 1 - e.t / 1.5; c.fillStyle = `rgba(255,${Math.round(70 + 130 * f)},${Math.round(20 + 60 * f)},${f * f * 0.5})`; c.beginPath(); c.arc(X(e.x), Y(e.y), u * 0.055 * (0.5 + f), 0, 7); c.fill(); }
      c.globalCompositeOperation = 'source-over';
      for (const b of bits) { const f = 1 - b.t / b.life; if (b.kind === 'smoke') { c.fillStyle = `rgba(86,78,76,${0.17 * f})`; c.beginPath(); c.arc(X(b.x), Y(b.y), u * b.r * (1.5 - f * 0.9), 0, 7); c.fill(); } else if (b.kind === 'lint') { c.fillStyle = `rgba(250,244,226,${0.7 * f})`; c.fillRect(X(b.x), Y(b.y), u * b.r, u * b.r * 0.45); } else { c.strokeStyle = `rgba(255,${Math.round(150 + 90 * f)},${Math.round(60 + 90 * f)},${f})`; c.lineWidth = u * b.r; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(b.x), Y(b.y)); c.lineTo(X(b.x - b.vx * 0.035), Y(b.y - b.vy * 0.035)); c.stroke(); } }
      for (const [x, y, near] of fires) flame(c, x, y, u * (0.62 + near * 0.34), t);
      if (S.burst && t - S.burst.t < 0.7) { const f = (t - S.burst.t) / 0.7; if (app.settings.flashes !== false && f < 0.3) { c.fillStyle = `rgba(255,214,140,${0.5 * (1 - f / 0.3)})`; c.beginPath(); c.arc(X(S.burst.x), Y(S.burst.y), u * (0.6 + f * 5), 0, 7); c.fill(); } flame(c, X(S.burst.x), Y(S.burst.y) + u * 0.1, u * 1.9 * (1 - f) + 1, t); }
      // slack for going under, only while it isn't full, and only for people
      if (w?.phase === 'sew') w.players.forEach((p, i) => { if (!p.human || p.air > 0.985) return; const [x, y] = [X(p.x), Y(p.y)]; c.lineCap = 'round'; c.strokeStyle = 'rgba(30,18,10,.55)'; c.lineWidth = u * 0.085; c.beginPath(); c.arc(x, y, u * 0.5, -1.57, 4.71); c.stroke(); c.strokeStyle = p.air > app.numbers.least ? '#fff6dc' : '#d98a6c'; c.lineWidth = u * 0.05; c.beginPath(); c.arc(x, y, u * 0.5, -1.57, -1.57 + 6.283 * p.air); c.stroke(); });
      c.restore();
      listen(w, fires, dt);
    },
  };

  function pan(e) { return clamp((e.x / (S.L?.W ?? 16)) * 2 - 1, -1, 1) * 0.7; }
  /** A small lazy fire: four tongues, always leaning up the wall. */
  function flame(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, -s * 0.2, 0, 0, -s * 0.2, s * 1.5); g.addColorStop(0, 'rgba(255,170,70,.55)'); g.addColorStop(0.4, 'rgba(255,110,30,.2)'); g.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -s * 0.2, s * 1.5, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
    for (const [col, k, ph] of [['rgba(214,62,16,.88)', 1, 0], ['rgba(255,126,28,.95)', 0.78, 1.7], ['rgba(255,196,74,.97)', 0.52, 3.1], ['rgba(255,248,222,1)', 0.28, 4.4]]) {
      c.fillStyle = col; c.beginPath(); const wide = s * 0.33 * k, tall = s * (1.05 + 0.2 * Math.sin(t * 13 + ph) + 0.12 * Math.sin(t * 29 + ph * 2)) * k, lean = s * 0.16 * Math.sin(t * 7 + ph) * k;
      c.moveTo(-wide, 0); c.bezierCurveTo(-wide * 1.25, -tall * 0.38, lean - wide * 0.35, -tall * 0.55, lean, -tall); c.bezierCurveTo(lean + wide * 0.25, -tall * 0.6, wide * 1.35, -tall * 0.42, wide, 0); c.quadraticCurveTo(0, wide * 1.05, -wide, 0); c.fill();
    }
    c.restore();
  }
  /** Night, then dawn: the whole cloth is multiplied by what light there is. */
  function light(c, w, L, fires, t) {
    const l = low.getContext('2d'), W = low.width, H = low.height, k = W / stage.w, day = app.screen === 'over' ? 1 : w ? S.tod : 0.1;
    const at = [[0, 150, 156, 192], [0.4, 172, 168, 188], [0.75, 224, 202, 186], [1, 250, 243, 228]], j = Math.max(0, at.findIndex(([d]) => d >= day) - 1), [d0, ...a] = at[j], [d1, ...b] = at[j + 1], f = (day - d0) / (d1 - d0), amb = a.map((v, i) => Math.round(v + (b[i] - v) * f));
    l.globalCompositeOperation = 'source-over'; l.fillStyle = `rgb(${amb.join(',')})`; l.fillRect(0, 0, W, H);
    const v = l.createRadialGradient(W * 0.5, H * 0.46, H * 0.3, W * 0.5, H * 0.5, Math.max(W, H) * 0.68); v.addColorStop(0, 'rgba(20,14,30,0)'); v.addColorStop(1, `rgba(20,14,30,${0.46 - day * 0.2})`); l.fillStyle = v; l.fillRect(0, 0, W, H);
    if (day < 0.4) { const s = H * 0.42; l.save(); l.transform(1, 0.08, -0.3, 1, W * (w ? 0.36 - day * 0.4 : 0.3), -H * 0.02); l.fillStyle = `rgba(214,226,255,${w ? 0.42 * (1 - day / 0.4) : 0.62})`; for (let i = 0; i < 2; i++) for (let q = 0; q < 2; q++) l.fillRect(i * s * 1.12, q * s * 1.08, s * 1.04, s); l.restore(); }
    if (day > 0.3) { const g = clamp((day - 0.3) / 0.7), x = W * (0.72 - g * 0.34), s = H * 0.3; l.save(); l.transform(1, 0.1, -0.42, 1, x, H * 0.1); l.fillStyle = `rgba(255,248,226,${0.62 * g})`; for (let i = 0; i < 2; i++) for (let q = 0; q < 3; q++) l.fillRect(i * s * 1.12, q * s * 0.86, s, s * 0.76); l.restore(); }
    for (const [x, y, near] of fires) { const r = L.u * k * (4.1 + near * 1.2 + 0.25 * Math.sin(t * 17) + 0.16 * Math.sin(t * 31)), g = l.createRadialGradient(x * k, y * k, 0, x * k, y * k, r); g.addColorStop(0, 'rgba(255,232,190,.98)'); g.addColorStop(0.28, 'rgba(255,206,150,.72)'); g.addColorStop(0.62, 'rgba(255,170,112,.3)'); g.addColorStop(1, 'rgba(255,150,90,0)'); l.fillStyle = g; l.fillRect(0, 0, W, H); }
    if (w && app.screen !== 'over') { l.fillStyle = `rgba(255,244,224,${0.62 * (1 - day)})`; for (const q of L.cards.slice(0, w.players.length)) l.fillRect((q.x - 4) * k, (q.y - 4) * k, (q.w + 8) * k, (q.h + 8) * k); }
    c.save(); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(low, 0, 0, stage.w, stage.h); c.restore();
  }
  /** The thread cards: whose corner it is, and how many stalls they have. The words go on top, in the HUD. */
  function cards(c, L, w, t) {
    w.players.forEach((p, i) => {
      const q = L.cards[i], D = DYES[i], hot = w.phase === 'sew' && hotOf(w, i), k = q.w / 120, n = 0.07 * q.h; c.save(); c.translate(q.x + q.w / 2, q.y + q.h / 2); c.rotate([-0.02, 0.018, 0.024, -0.015][i] + (hot ? Math.sin(t * 34) * 0.018 : 0)); c.translate(-q.w / 2, -q.h / 2);
      const shape = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(q.w, 0); c.lineTo(q.w, q.h * 0.36); c.lineTo(q.w - n * 0.7, q.h * 0.4); c.lineTo(q.w - n * 0.7, q.h * 0.66); c.lineTo(q.w, q.h * 0.7); c.lineTo(q.w, q.h); c.lineTo(0, q.h); c.lineTo(0, q.h * 0.7); c.lineTo(n * 0.7, q.h * 0.66); c.lineTo(n * 0.7, q.h * 0.4); c.lineTo(0, q.h * 0.36); c.closePath(); };
      c.save(); c.translate(3 * k, 5 * k); c.fillStyle = 'rgba(30,18,10,.4)'; shape(); c.fill(); c.restore(); c.fillStyle = hot ? '#ffe2b0' : '#e8dcc0'; shape(); c.fill(); c.strokeStyle = 'rgba(110,84,48,.5)'; c.lineWidth = 1; c.stroke();
      const a = q.h * 0.41, b = q.h * 0.65; c.fillStyle = D.dark; c.fillRect(n * 0.45, a, q.w - n * 0.9, b - a); c.strokeStyle = D.body; c.lineWidth = Math.max(1.4, q.h * 0.017); c.beginPath(); for (let y = a + 1; y < b; y += q.h * 0.021) { c.moveTo(n * 0.35, y + 1); c.lineTo(q.w - n * 0.35, y - 1); } c.stroke(); c.strokeStyle = D.light; c.globalAlpha = 0.35; c.lineWidth = 1; c.beginPath(); for (let y = a + 2; y < b; y += q.h * 0.042) { c.moveTo(q.w * 0.2, y); c.lineTo(q.w * 0.6, y - 1); } c.stroke(); c.globalAlpha = 1;
      const m = w.target, s = Math.min((q.w - 10 * k) / m, q.h * 0.13), x0 = q.w / 2 - (s * (m - 1)) / 2, y0 = q.h * (L.small ? 0.84 : 0.8);
      for (let j = 0; j < m; j++) { c.beginPath(); c.arc(x0 + j * s, y0, s * 0.36, 0, 7); if (j < p.pitches) { c.fillStyle = D.body; c.fill(); c.strokeStyle = D.dark; c.lineWidth = 1.2; c.stroke(); } else { c.strokeStyle = 'rgba(70,52,30,.7)'; c.lineWidth = 1.2; c.setLineDash([s * 0.16, s * 0.14]); c.stroke(); c.setLineDash([]); } }
      c.restore();
    });
  }
  /** The title: its own words in satin stitch, a thread running off the end of them, and a fire coming along it. */
  function writeTitle(L) {
    const up = L.place === 'phone-up', side = L.place === 'phone-side', px = up ? stage.w * 0.27 : side ? stage.h * 0.35 : stage.h * 0.335, d = stage.dpr, a = letters('Slow', FACE, px * d, DYES[0], 'slow'), b = letters('Match', FACE, px * d, DYES[0], 'match');
    const x = up ? stage.w * 0.05 : stage.w * 0.24, y = up ? stage.h * 0.13 : side ? stage.h * 0.02 : stage.h * 0.08, x2 = up ? stage.w * 0.13 : stage.w * 0.3, y2 = y + px * 0.92, ex = x2 + (b.w - b.pad) / d, ey = y2 + b.base / d - px * 0.02;
    const W = stage.w, H = stage.h, way = up ? [[ex - px * 0.05, ey], [W * 0.99, ey + H * 0.06], [W * 0.6, ey + H * 0.14], [W * 0.1, ey + H * 0.07], [W * 0.16, ey + H * 0.2], [W * 0.5, ey + H * 0.19]] : [[ex - px * 0.05, ey], [W * 0.93, ey - H * 0.06], [W * 0.95, H * 0.3], [W * 0.86, H * 0.13], [W * 0.79, H * 0.32], [W * 0.9, H * 0.7], [W * 0.68, H * 0.815], [W * 0.36, H * 0.79], [W * 0.13, H * 0.8], [W * 0.05, H * 0.46], [W * 0.1, H * 0.17], [W * 0.19, H * 0.22], [W * 0.17, H * 0.5], [W * 0.225, H * 0.66]];
    const pts = [], at = (i) => way[Math.max(0, Math.min(way.length - 1, i))], gap = L.u * STEP;                 // a smooth line through them, in even stitches
    let last = null; for (let i = 0; i < way.length - 1; i++) for (let q = 0; q < 1; q += 0.004) { const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * q + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * q * q + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * q * q * q), v = [f(0), f(1)]; if (!last || Math.hypot(v[0] - last[0], v[1] - last[1]) >= gap) { pts.push(v); last = v; } }
    const char = canvasOf(stage.w * d, stage.h * d), cc = char.getContext('2d'); cc.setTransform(d, 0, 0, d, 0, 0); let done = pts.length - 1, began = null;
    return { draw(c, t, fires) {
      began ??= t; const n = pts.length - 1, gone = ((t - began) * 15 + n * 0.2) % (n + 40), now_ = Math.max(0, n - gone); if (now_ > done) { cc.save(); cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, char.width, char.height); cc.restore(); done = n; } if (done > now_) { scorch(cc, pts, now_, done, L.u, rng); done = now_; }
      c.drawImage(char, 0, 0, stage.w, stage.h); thread(c, 0, pts, pts.map(() => 0), 0, Math.floor(now_), L.u);
      c.drawImage(a.canvas, x - a.pad / d, y, a.w / d, a.h / d); c.drawImage(b.canvas, x2 - b.pad / d, y2, b.w / d, b.h / d);
      const p = pts[Math.max(0, Math.floor(now_))]; if (now_ > 0) { fires.push([p[0], p[1], 0.35]); if (rng() < 0.3) throwBits(1, (p[0] - L.ox) / L.u, (p[1] - L.oy) / L.u, { v: 1.1, up: 0.8, g: 2, life: 0.5, r: 0.04, kind: 'spark' }); if (rng() < 0.12) throwBits(1, (p[0] - L.ox) / L.u, (p[1] - L.oy) / L.u, { v: 0.25, up: 0.9, life: 1.6, r: 0.24, kind: 'smoke' }); }
    } };
  }
  /** The fizz follows the fuse; plucked thread keeps time with it; the morning gets louder as it gets light. */
  function listen(w, fires, dt) {
    const live = app.screen === 'play' && w, near = Math.max(0, ...fires.map((f) => f[2]));
    fizz.to(fires.length ? (live ? 0.16 + near * 0.3 : app.screen === 'title' ? 0.07 : 0) : 0, near);
    if ((outside -= dt) <= 0) { const d = w ? S.tod : 0; if (d < 0.35) { app.sound.play('bell', { gain: 0.8 }); outside = 11; } else { app.sound.play('bird', { pitch: rng.range(0.8, 1.3), pan: rng.range(-0.8, 0.8), gain: 0.5 + d * 0.6 }); outside = rng.range(1.2, 4); } }
    if (!live || w.phase === 'burnt') { beat = 0.2; return; }
    if ((beat -= dt) <= 0) { const hot = fires.length > 0; beat += hot ? 0.34 - 0.2 * near : 0.5; const tune = [0, 3, 7, 10, 7, 12, 10, 3, 0, 5, 9, 12, 9, 5, 3, 7], shift = [0, 0, 5, -2][w.round % 4]; app.sound.play('pluck', { pitch: 2 ** ((tune[note++ % 16] + shift - (hot ? 0 : 12)) / 12), gain: hot ? 0.8 : 0.55 }); }
    const mine = fires.find((f) => w.players[f[3]?.p]?.human && f[2] > 0.55); if (mine && (thump -= dt) <= 0) { thump = 0.42 - mine[2] * 0.2; app.sound.play('thud', { gain: 0.5 + mine[2] * 0.5 }); }
  }
}
