// Draws the yards and answers what happens in them. Decides nothing.
import { Blend } from '../../base/index.js';
import { Frame } from '../../shelf/frame.js';
import { LEVELS } from './levels.js';
import { lineY } from './rules.js';
import { paint, LIGHTS, INK, mix } from './town.js';
import { garment, peg, sock, cat, dove, moth, cactus, pot, neighbour } from './folk.js';
import { sounds } from './sounds.js';
import { face } from './type/caprasimo-400.js';

const { sin, cos, PI, min, max, abs, hypot, floor, sign, random } = Math, clamp = (v, a, b) => min(b, max(a, v)), ease = (k) => k * k * (3 - 2 * k);

export async function make(app, stage, tell) {
  await tell('Pegging out the washing', 0.3); await app.pane.useFace(face, 'serif'); const band = sounds(app);
  const frame = new Frame(), b = new Blend(), doc = app.env.document, S = { t: 0, bits: [], whites: [], folk: [], tall: 1, v: 0, step: 0, up: 0, shake: 0, level: -1, zoom: 0, twin: 0, pegs: 0, title: { x: -4, row: 0, wash: [], gone: 0 }, learnt: {}, wild: 0 };
  let back = null, view = { k: 40, x: 0, y: 0, to: (x, y) => ({ x, y }) };
  // one soft puff, used for all the steam there is
  const soft = doc.createElement('canvas'); soft.width = soft.height = 64; { const q = soft.getContext('2d'), g = q.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }
  const bit = (o) => { if (!app.hurrying && S.bits.length < 260) S.bits.push({ t: 0, life: 0.6, vx: 0, vy: 0, g: 0, r: 0.12, a: random() * 6, spin: 0, drag: 0, ...o }); };
  const burst = (n, x, y, o) => { for (let i = 0; i < n; i++) { const a = random() * PI * 2, s = (o.speed ?? 4) * (0.4 + random() * 0.8); bit({ x, y, ...o, vx: cos(a) * s + (o.px ?? 0), vy: sin(a) * s + (o.py ?? 0), r: (o.r ?? 0.12) * (0.6 + random() * 0.8), life: (o.life ?? 0.6) * (0.7 + random() * 0.6) }); } };
  const jolt = (v) => { S.v += v; };

  function meet(w) {
    const L = LEVELS[w.level]; S.level = w.level; S.w = w; S.bits.length = 0; S.zoom = 0; S.wild = 0;
    S.whites = w.whites.map((o) => ({ lean: 0, v: 0, soak: o.pink ? 1 : 0, sx: o.w / 2, sy: 0.2 }));
    S.folk = (L.windows ?? []).map(([, , who], i) => ({ who, open: who && (i + w.level) % 2 === 0 ? 1 : 0, to: who && (i + w.level) % 2 === 0 ? 1 : 0, mood: who === 'sleeper' ? 'asleep' : 'calm', until: 0, pink: 0 })); S.pegs = w.twin.pegs; b.clear(); frame.cut();
  }
  function gasp(x, y, far = 11) {
    let best = null, d = far; LEVELS[S.level].windows?.forEach(([wx, wy, who], i) => { if (!who) return; const f = S.folk[i], q = hypot(wx - x, wy - y) + (f.until > S.t ? 6 : 0); if (q < d) { d = q; best = f; } });
    if (best) { best.to = 1; best.mood = 'shock'; best.until = S.t + 1.7; if (!app.hurrying) app.sound.play('gasp', { pitch: { gran: 1.25, man: 0.62, boy: 1.35, girl: 1.5, baker: 0.7, sleeper: 0.55, bride: 1.15 }[best.who], wait: 0.12, gain: 0.8 }); }
  }

  const on = {
    jump(e) { jolt(e.spring ? 7 : 4.6); S.learnt.jump = 1; if (e.spring) S.learnt.spring = 1; for (let i = 0; i < 4; i++) bit({ x: e.x, y: e.y, vx: (i - 1.5) * 1.4, vy: -0.4, r: 0.13, life: 0.35, kind: 'puff' }); },
    land(e) { jolt(-e.hard * 0.42); if (!e.line) for (let i = 0; i < 6; i++) bit({ x: e.x, y: e.y, vx: (i - 2.5) * e.hard * 0.09, vy: -0.6, r: 0.1 + e.hard * 0.006, life: 0.4, kind: 'puff' }); else shakeLine(e.id, e.hard); },
    boing(e) { jolt(9); if (e.high) S.learnt.high = 1; burst(5, e.x, e.y, { speed: 3, py: -2, kind: 'puff', life: 0.4 }); },
    dye(e) {
      const w = S.w, i = w?.whites.findIndex((o) => abs(o.x + o.w / 2 - e.x) < 0.02 && abs(o.y + o.h / 2 - e.y) < 0.02 && o.pink) ?? -1, s = S.whites[i], o = w?.whites[i]; S.learnt.pink = 1; if (!s) return;
      s.sx = clamp(w.me.x - o.x, 0, o.w); s.sy = clamp(w.me.y - 0.6 - o.y, 0, o.h); s.soak = app.hurrying ? 1 : 0.03; s.v += sign(w.me.vx || 1) * 5;
      burst(10, o.x + s.sx, o.y + s.sy, { speed: 5, g: 14, r: 0.1, life: 0.55, color: LIGHTS[LEVELS[w.level].light].pink });
      const T = w.twin; bit({ x: T.x, y: T.y - 1.5, vx: (random() - 0.5) * 7, vy: -7, g: 24, life: 1.1, spin: 9, kind: 'peg' }); if (!app.hurrying) app.devices.seats[0]?.rumble?.(0.2, 0.3, 60);
      gasp(e.x, e.y); if (e.all) { S.wild = S.t + 2.4; S.folk.forEach((f) => { if (f.who) { f.to = 1; f.mood = 'laugh'; f.until = S.t + 99; f.pink = 1; } }); burst(26, T.x, T.y - 0.8, { speed: 6, g: 8, r: 0.13, life: 1, color: '#ffd257' }); }
    },
    puff() { S.learnt.puff = 1; jolt(3); }, zip() { S.learnt.zip = 1; jolt(5); }, off() { jolt(3); }, blown() { S.learnt.blown = 1; },
    soaked(e) { S.learnt.soaked = 1; burst(22, e.x, e.y - 0.6, { speed: 6, g: 18, r: 0.12, color: '#c8f0ff', life: 0.6 }); },
    ouch(e) { S.shake = 0.35; if (e.by === 'water' || e.by === 'fall') burst(26, e.x, 15.2, { speed: 6, py: -6, g: 22, r: 0.16, color: e.by === 'water' ? '#d8f4ff' : '#ffffff', life: 0.8 }); else burst(16, e.x, e.y - 0.6, { speed: 6, r: 0.12, color: '#e3262e', kind: 'thread', life: 0.6, g: 8 }); if (e.by === 'cat') burst(5, e.x, e.y - 0.6, { speed: 3, kind: 'puff' }); app.devices.seats[0]?.rumble?.(0.6, 0.4, 140); },
    back(e) { jolt(-5); burst(6, e.x, e.y, { speed: 2, kind: 'puff' }); }, cat(e) { S.learnt.cat = 1; jolt(6); gasp(e.x, e.y, 7); }, moth(e) { S.learnt.moth = 1; jolt(6); burst(18, e.x, e.y, { speed: 3.4, r: 0.13, color: '#d9c08a', life: 0.8, drag: 3 }); }, dove(e) { jolt(6); burst(8, e.x, e.y, { speed: 3, kind: 'feather', g: 2, life: 1.2, drag: 3 }); },
    crash(e) { burst(12, e.x, e.y, { speed: 5, py: -3, g: 22, kind: 'shard', life: 0.8, spin: 8 }); gasp(e.x, e.y, 30); S.shake = max(S.shake, 0.12); }, knock() { jolt(1); },
    slip(e) { burst(12, e.x, e.y - 0.6, { speed: 4, kind: 'puff', life: 0.6 }); }, stuck() { S.twin = 1; },
    home(e) { if (!app.demo) keep(app, e); burst(18, e.x, e.y - 0.6, { speed: 5, kind: 'heart', life: 1, r: 0.2, py: -2 }); }, pair(e) { if (!app.demo) keep(app, e); S.zoom = 1; burst(34, e.x, e.y - 0.6, { speed: 7, kind: 'heart', life: 1.6, r: 0.24, py: -3, drag: 1.5 }); },
    hop(e) { burst(3, e.x, e.y - 1, { speed: 3, kind: 'heart', life: 1.2, r: 0.18, py: -3 }); if (S.w) S.whites.forEach((s) => { s.v += (random() - 0.5) * 4; }); }, yard() {},
    gust() { S.whites.forEach((s) => { s.v += 3 + random() * 3; }); },
  };
  function shakeLine(i, hard) { S.w?.whites.forEach((o, k) => { if (o.line === i) S.whites[k].v += (random() - 0.5) * hard * 0.5; }); }

  // ---- the picture ----
  function place(app, w, dt) {
    const pane = app.pane, up = pane.place === 'phone-up', side = pane.place === 'phone-side', p = w?.me, me = w ? b.at('me', S.alpha) : null; let area = { x: 0, y: 0, w: 28, h: 16 };
    if (w?.mode === 'fin' && w.clock < 2.9) { const T = LEVELS[w.level].chase.at(-1), Z = up ? [9, 13] : [15, 8.6]; area = { x: clamp(T[0] - Z[0] / 2, 0, 28), y: T[1] - Z[1] * 0.7, w: Z[0], h: Z[1] }; }
    const least = area.w < 28 ? 0 : up ? pane.free.h / 16 : side ? pane.w / 29 : 0, who = me && w.mode === 'play' ? { x: me[0], y: clamp(me[1] - 0.6, 1, 15), r: 1.2 } : null;
    view = frame.flat(pane, { place: area, least, margin: 0, dt, follow: who ? { ...who, x: clamp(who.x + p.vx * 0.3, 0, 28) } : (me ? { x: clamp(me[0], 0, 28), y: clamp(me[1], 0, 16) } : { x: 14, y: 8 }), hero: area.w < 28 ? null : who, half: 0.16 }); return view;
  }
  function backdrop(c, id) {
    const pane = app.pane, k = view.k, A = view.from(0, 0), B = view.from(pane.w, pane.h), F = pane.free;
    if (!back || back.id !== id || (S.zoom === 0 && abs(back.k0 / k - 1) > 0.01) || A.x < back.x - 0.01 || B.x > back.x + back.w + 0.01 || A.y < back.y - 0.01 || B.y > back.y + back.h + 0.01) {
      const x0 = max(-12, min(A.x, -F.x / k) - 0.4), x1 = min(40, max(B.x, 28 + (pane.w - F.r) / k) + 0.4), y0 = max(-12, min(A.y, -F.y / k) - 0.4), y1 = min(26, max(B.y, 16 + (pane.h - F.b) / k) + 0.4), box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; let q = k * min(2, stage.dpr); q = min(q, Math.sqrt(9e6 / (box.w * box.h)));
      back = { ...paint(doc, id, q, box), id, k0: k };
    }
    c.drawImage(back.canvas, back.x, back.y, back.w, back.h);
  }
  const wash = (c, L, w) => {
    const G = w.wind / 7.5;
    w.whites.forEach((o, i) => {
      const s = S.whites[i]; if (!s || o.kind === 'awning' || o.cat !== undefined || o.dove !== undefined) return; const l = o.line >= 0 ? w.lines[o.line] : null, y = o.boat !== undefined ? o.y : l ? lineAt(l, w, o.x + o.w / 2) : o.y;
      const last = w.whites.length - w.pink <= 2 && !o.pink, ox = o.boat !== undefined ? b.at(`b${o.boat}`, S.alpha)[0] + o.dx : o.x; c.save(); c.translate(ox, y);
      garment(c, o.kind, o.w, o.h, L, { t: S.t + i * 1.7, lean: s.lean * 0.12 + sin(S.t * 1.3 + i) * 0.025 + G * 0.42 * (0.8 + 0.2 * sin(S.t * 9 + i)), soak: s.soak, sx: s.sx, sy: s.sy, beg: last ? 1 : 0 }); c.restore();
      if (last && sin(S.t * 5) > 0.2) { c.save(); c.translate(ox + o.w / 2, y - 0.55 - abs(sin(S.t * 5)) * 0.15); spark(c, 0.26); c.restore(); }
    });
  };
  const spark = (c, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, q = i % 2 ? r * 0.36 : r; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = 0.05; c.strokeStyle = INK; c.stroke(); };
  /** Where the rope is, everywhere along it: it goes straight to whoever stands on it. */
  function lineAt(l, w, x) { const u = clamp((x - l.x) / l.w, 0, 1), hang = 0.16 * 4 * u * (1 - u); if (l.on) { const m = b.at('me', S.alpha), deep = m[1] - l.y; return l.y + (x < m[0] ? deep * (x - l.x) / max(0.01, m[0] - l.x) : deep * (l.x + l.w - x) / max(0.01, l.x + l.w - m[0])); } return l.y + hang + (l.sag) * 4 * u * (1 - u); }

  function drawWorld(c, w, dt) {
    const L0 = LEVELS[w.level], L = LIGHTS[L0.light], p = w.me, m = b.at('me', S.alpha), t = S.t; backdrop(c, L0.id);
    (L0.windows ?? []).forEach(([x, y], i) => { const f = S.folk[i]; if (f.until && f.until < t) { f.until = 0; f.mood = 'calm'; } if (w.pink === w.whites.length && f.who) { f.to = 1; f.mood = 'laugh'; f.pink = 1; } f.open += clamp(f.to - f.open, -dt * 5, dt * 7); c.save(); c.translate(x, y); const d = hypot(m[0] - x, m[1] - y) || 1; neighbour(c, f.who, { open: f.open, look: [(m[0] - x) / d, (m[1] - y) / d], mood: f.mood, t: t + i, L, pink: f.pink }); if (f.mood === 'asleep' && f.open > 0.9) for (let z = 0; z < 2; z++) { const q = (t * 0.5 + z * 0.5) % 1; c.globalAlpha = 1 - q; c.font = `${0.4 + q * 0.4}px ${app.pane.font}`; c.fillStyle = INK; c.fillText('z', 0.5 + q * 0.7, -0.6 - q * 1.1); c.globalAlpha = 1; } c.restore(); });
    // warm air and water that rises
    for (const [x, vw, top, bottom, kind] of L0.vents ?? []) {
      if (kind === 'steam') { for (let i = 0; i < 15; i++) { const q = (i / 15 + t * 0.32) % 1, y = bottom - q * (bottom - top + 1), r = 0.8 + q * 1.1; c.globalAlpha = (0.8 - q * 0.5) * min(1, q * 8); c.drawImage(soft, x + vw / 2 + sin(i * 4.1 + t * 1.1) * vw * 0.3 - r, y - r, r * 2, r * 2); } c.globalAlpha = 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = 0.07; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (i / 3 + t * 0.55) % 1, y = bottom - 1 - q * (bottom - top - 1), X = x + vw * (0.22 + 0.28 * i); c.globalAlpha = sin(q * PI) * 0.7; c.beginPath(); c.moveTo(X, y); c.quadraticCurveTo(X + 0.2, y - 0.5, X, y - 1); c.stroke(); } c.globalAlpha = 1; }
      else { const X = x + vw / 2, h = bottom - top - 0.7; c.fillStyle = 'rgba(210,244,255,.6)'; c.beginPath(); c.moveTo(X - 0.45, bottom); c.quadraticCurveTo(X - 0.3, bottom - h * 0.6, X - 0.6, bottom - h); c.quadraticCurveTo(X, bottom - h - 0.5 + sin(t * 20) * 0.08, X + 0.6, bottom - h); c.quadraticCurveTo(X + 0.3, bottom - h * 0.6, X + 0.45, bottom); c.fill(); c.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const q = (i / 26 + t * 1.2) % 1, up = i % 3 === 0; c.globalAlpha = 0.85 - q * 0.4; c.beginPath(); if (up) c.arc(X + sin(i * 7) * 0.32, bottom - q * h, 0.09, 0, 7); else c.arc(X + (i % 2 ? 1 : -1) * (0.4 + q * (1.6 + (i % 5) * 0.2)), bottom - h + q * q * h - sin(q * PI) * 0.7, 0.09 + (i % 3) * 0.03, 0, 7); c.fill(); } c.globalAlpha = 1; }
    }
    // wires with their wheels
    for (const [x1, y1, x2, y2] of L0.wires ?? []) { c.lineWidth = 0.13; c.strokeStyle = mix(L.under, INK, 0.75); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.lineWidth = 0.04; c.strokeStyle = '#fff2d2'; c.setLineDash([0.18, 0.3]); c.lineDashOffset = -t * 0.8 * (y2 > y1 ? 1 : -1); c.beginPath(); c.moveTo(x1, y1 - 0.02); c.lineTo(x2, y2 - 0.02); c.stroke(); c.setLineDash([]); for (const [x, y] of [[x1, y1], [x2, y2]]) { c.fillStyle = mix(L.under, INK, 0.7); c.beginPath(); c.arc(x, y, 0.28, 0, 7); c.fill(); c.fillStyle = '#e8b45a'; c.beginPath(); c.arc(x, y, 0.17, 0, 7); c.fill(); } }
    // boats under their sails
    w.boats.forEach((o, i) => { const x = b.at(`b${i}`, S.alpha)[0], y = o.y; c.strokeStyle = mix(L.under, INK, 0.55); c.lineWidth = 0.17; c.beginPath(); c.moveTo(x + o.w * 0.42, y + 0.2); c.lineTo(x + o.w * 0.42, y - 5); c.stroke(); });
    // lines
    for (const l of w.lines) { c.lineWidth = 0.075; c.strokeStyle = mix(L.under, INK, L.dark ? 0.1 : 0.62); c.beginPath(); for (let i = 0; i <= 24; i++) { const x = l.x + (l.w * i) / 24; c.lineTo(x, lineAt(l, w, x)); } if (l.on) { c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(m[0], m[1] + 0.02); c.lineTo(l.x + l.w, l.y); } c.stroke(); }
    wash(c, L, w);
    // awnings
    w.awnings.forEach((a, i) => { const o = w.whites.findIndex((q) => q.awning === i), s = S.whites[o]?.soak ?? 0, dip = a.hit < 0.5 ? cos(a.hit * 26) * Math.exp(-a.hit * 7) * 0.55 * a.hard : 0, y = a.y, n = Math.round(a.w / 0.5), at = (x) => y + dip * max(0, 1 - abs(x - a.at) / (a.w * 0.6)); c.fillStyle = 'rgba(34,20,74,.2)'; c.fillRect(a.x + 0.3, y + 0.7, a.w, 0.8); c.strokeStyle = mix(L.under, INK, 0.5); c.lineWidth = 0.08; c.beginPath(); c.moveTo(a.x + 0.08, y + 0.7); c.lineTo(a.x + 0.4, y + 1.5); c.moveTo(a.x + a.w - 0.08, y + 0.7); c.lineTo(a.x + a.w - 0.4, y + 1.5); c.stroke(); for (let q = 0; q < n; q++) { const x = a.x + q * (a.w / n), x2 = x + a.w / n, white = q % 2 === 0; c.fillStyle = white ? mix(L.cloth, L.pink, s) : mix(L.shutter, L.blush, s * 0.8); c.beginPath(); c.moveTo(x, at(x)); c.lineTo(x2, at(x2)); c.lineTo(x2, y + 0.66 + dip * 0.4); c.arc((x + x2) / 2, y + 0.66 + dip * 0.4, (x2 - x) / 2, 0, PI); c.closePath(); c.fill(); } c.lineWidth = 0.09; c.strokeStyle = mix(L.shutter, INK, 0.45); c.beginPath(); for (let q = 0; q <= 10; q++) { const x = a.x + (a.w * q) / 10; c.lineTo(x, at(x)); } c.stroke(); c.fillStyle = 'rgba(34,20,74,.12)'; c.fillRect(a.x, y + 0.45, a.w, 0.25); });
    w.boats.forEach((o, i) => { const x = b.at(`b${i}`, S.alpha)[0], y = o.y; c.fillStyle = mix('#3f7f86', L.under, 0.15); c.beginPath(); c.moveTo(x - 0.35, y + 0.1); c.lineTo(x + o.w + 0.5, y + 0.1); c.quadraticCurveTo(x + o.w - 0.1, y + 1.5, x + o.w - 0.9, y + 1.7); c.lineTo(x + 0.7, y + 1.7); c.quadraticCurveTo(x - 0.1, y + 1.3, x - 0.35, y + 0.1); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.06; c.stroke(); c.fillStyle = '#fff2cf'; c.fillRect(x - 0.35, y + 0.02, o.w + 0.85, 0.2); c.fillStyle = '#ffd257'; c.fillRect(x + 0.1, y + 0.62, o.w - 0.3, 0.12); });
    for (const [x, y] of L0.cacti ?? []) { c.save(); c.translate(x + 0.5, y); c.scale(1.12, 1.12); cactus(c, { t: t + x, L }); c.restore(); }
    for (const o of w.pots) if (o.state < 2) { c.save(); c.translate(o.x + 0.5, o.y - 0.3); c.rotate(o.turn); c.translate(0, 0.3); pot(c, { L }); c.restore(); }
    w.cats.forEach((o, i) => { const q = b.at(`c${i}`, S.alpha), hit = o.stun > 1.3 ? (o.stun - 1.3) * 1.4 : 0; c.save(); c.translate(q[0], q[1]); c.scale(1 + hit * 0.6, 1 - hit); cat(c, { ...o, t, L }); c.restore(); if (o.asleep) { const z = (t * 0.6) % 1; c.globalAlpha = 1 - z; c.font = `${0.4 + z * 0.4}px ${app.pane.font}`; c.fillStyle = INK; c.fillText('z', q[0] + 0.5 + z * 0.5, q[1] - 0.8 - z); c.globalAlpha = 1; } });
    w.doves.forEach((o, i) => { const q = b.at(`d${i}`, S.alpha); c.save(); c.translate(q[0], q[1]); dove(c, { ...o, t, L }); c.restore(); });
    // the other one
    twin(c, w, L, dt);
    // drops
    c.fillStyle = L.pink; for (const d of w.drops) { c.beginPath(); c.ellipse(d.x, d.y, 0.1, 0.17, 0, 0, 7); c.fill(); }
    hero(c, w, L, m, dt);
    w.moths.forEach((o, i) => { if (o.dead) return; const q = b.at(`m${i}`, S.alpha); c.save(); c.translate(q[0], q[1]); c.scale(1.15, 1.15); moth(c, { t, id: i, L }); c.restore(); });
    // at the end every dove in town comes by, pink
    if (w.mode === 'fin' && w.clock > 0.8) for (let i = 0; i < 16; i++) { const q = (w.clock - 0.8) * (4.4 + (i % 4) * 0.7) - (i % 7) * 1.7; if (q < 0 && w.clock < 2) continue; c.save(); c.translate(-4 + q * 1.5, 13 - (i * 2.3) % 12 - q * 0.22 + sin(t * 2 + i) * 0.4); c.scale(0.9, 0.9); dove(c, { dir: 1, t: t + i * 0.37, pink: 1, L }); c.restore(); }
    if (L0.water) water(c, L, t);
    // lamplight
    c.globalCompositeOperation = 'lighter'; for (const [x, y] of L0.lamps ?? []) { const r = 4.2 + sin(t * 7 + x) * 0.08, g = c.createRadialGradient(x, y + 0.3, 0.1, x, y + 0.3, r); g.addColorStop(0, 'rgba(255,214,120,.55)'); g.addColorStop(0.25, 'rgba(255,190,100,.2)'); g.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2.2); } c.globalCompositeOperation = 'source-over';
    if (w.wind || w.soon) { c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 0.07; for (let i = 0; i < (w.soon ? 5 : 15); i++) { const q = (i * 0.137 + t * (w.soon ? 0.5 : 1.1)) % 1, y = (i * 5.3) % 14 + 0.6, x = -6 + q * 40, l = w.soon ? 1.2 : 3.2; c.globalAlpha = sin(q * PI) * (w.soon ? 0.4 : 0.6); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + l * 0.4, y - 0.22, x + l * 0.7, y + 0.2, x + l, y); c.stroke(); } c.globalAlpha = 1; if (w.wind && random() < dt * 14) bit({ x: -2, y: 1 + random() * 12, vx: 13 + random() * 5, vy: random() * 2 - 1, life: 2.4, kind: 'leaf', spin: 5, r: 0.2, color: random() < 0.5 ? L.leaf : '#ffd257' }); }
  }
  function water(c, L, t) { const top = 14.7; c.fillStyle = mix(mix(L.sky, '#2b7f96', 0.55), INK, 0.08); c.globalAlpha = 0.86; c.beginPath(); c.moveTo(-12, 26); for (let x = -12; x <= 40; x += 0.5) c.lineTo(x, top + sin(x * 1.4 + t * 2) * 0.07 + sin(x * 0.6 - t * 1.3) * 0.06); c.lineTo(40, 26); c.fill(); c.globalAlpha = 0.55; c.strokeStyle = mix(L.low, '#ffffff', 0.5); c.lineWidth = 0.07; c.lineCap = 'round'; for (let i = 0; i < 34; i++) { const y = top + 0.25 + (i % 5) * 0.42, x = -12 + ((i * 7.31 + t * (0.3 + (i % 3) * 0.12)) % 52), l = 0.5 + (i % 4) * 0.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); } c.globalAlpha = 1; c.beginPath(); for (let x = -12; x <= 40; x += 0.5) c.lineTo(x, top + sin(x * 1.4 + t * 2) * 0.07 + sin(x * 0.6 - t * 1.3) * 0.06); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.7; c.lineWidth = 0.09; c.stroke(); c.globalAlpha = 1; }

  function hero(c, w, L, m, dt) {
    const p = w.me, t = S.t, air = !p.ground && p.wire < 0; S.v += (1 - S.tall) * 420 * dt; S.v *= Math.exp(-13 * dt); S.tall = clamp(S.tall + S.v * dt, 0.55, 1.5); S.step += p.ground ? abs(p.vx) * dt * 2.7 : 0; if (p.ground && abs(p.vx) < 0.4) S.step = 0; S.up += ((air ? clamp(-p.vy / 14, -0.9, 0.6) : 0) - S.up) * min(1, dt * 14);
    const run = p.ground ? min(1, abs(p.vx) / 6) : 0, hop = abs(sin(S.step * 0.5)) * 0.16 * run, goal = target(w), d = hypot(goal.x - m[0], goal.y - m[1]) || 1;
    if (S.trail && !app.hurrying && air && (abs(p.vx) > 5 || abs(p.vy) > 11) && random() < dt * 34) bit({ x: m[0] - p.vx * 0.03, y: m[1] - 0.5, r: 0.2, life: 0.32, color: '#ff6a5c', fade: 0.4 }); S.trail = true;
    if (p.wet > 0 && random() < dt * 20) bit({ x: m[0] + random() - 0.5, y: m[1] - random(), vy: 1, g: 20, r: 0.07, color: '#d8f4ff', life: 0.4 });
    // its shadow tells where it will come down
    if (w.mode === 'play' && !p.back) { const y = under(w, m[0], m[1]); if (y !== null) { c.fillStyle = 'rgba(34,20,74,.3)'; c.beginPath(); c.ellipse(m[0], y + 0.06, max(0.18, 0.55 - (y - m[1]) * 0.045), 0.1, 0, 0, 7); c.fill(); } }
    c.save(); c.translate(m[0], m[1] - hop); const stretch = air ? clamp(1 + abs(p.vy) * 0.009, 1, 1.18) : 1, tall = S.tall * stretch * (p.back ? 0.8 : 1);
    if (p.wire >= 0) { c.translate(0, -p.h - 0.1); c.rotate(-p.face * min(0.6, p.speed * 0.05) + sin(t * 9) * 0.06); c.translate(0, p.h + 0.1); }
    if (p.back) c.rotate(p.back.t * 14 * p.face); if (p.hot > 0 && floor(t * 14) % 2) c.globalAlpha = 0.55;
    sock(c, { face: p.face, tall: tall * (1 - p.float * 0.06), wide: 1 / Math.sqrt(tall), puff: p.float, lean: p.ground ? p.vx * p.face * 0.014 : clamp(p.vx * p.face * 0.02, -0.2, 0.2), step: S.step, run, eye: [(goal.x - m[0]) / d * p.face, (goal.y - m[1]) / d], blink: (t % 3.1) < 0.12 ? 1 : 0, mood: p.back ? 'ouch' : w.mode !== 'play' ? 'grin' : p.vy < -13 || p.wire >= 0 ? 'o' : w.pink === w.whites.length ? 'grin' : '', t, wet: p.wet > 0, up: S.up, hang: p.wire >= 0 ? 1 : 0 }); c.restore();
  }
  const target = (w) => { const p = w.me; let best = null, d = 99; for (const o of w.whites) if (!o.pink) { const q = hypot(o.x + o.w / 2 - p.x, o.y + o.h / 2 - p.y); if (q < d) { d = q; best = { x: o.x + o.w / 2, y: o.y + o.h / 2 }; } } return best ?? { x: w.twin.x, y: w.twin.y - 0.6 }; };
  function under(w, x, y) { let best = null; const L = LEVELS[w.level], put = (v) => { if (v >= y - 0.05 && (best === null || v < best)) best = v; }; for (const [a, by, bw] of L.blocks) if (x > a && x < a + bw) put(by); for (const [a, by, bw] of L.ledges) if (x > a && x < a + bw) put(by); for (const l of w.lines) if (x > l.x && x < l.x + l.w) put(lineY(l, x)); for (const a of w.awnings) if (x > a.x && x < a.x + a.w) put(a.y); return best; }
  /** The other one: pegged up, one peg for each white thing that is left. */
  function twin(c, w, L, dt) {
    const T = w.twin, q = b.at('twin', S.alpha), t = S.t, n = T.pegs, held = n > 0; S.twin = max(0, S.twin - dt * 1.4);
    if (w.mode === 'play' || w.mode === 'out') { const top = T.y - 1.62; if (held) { c.lineWidth = 0.08; c.strokeStyle = mix(L.under, INK, L.dark ? 0.1 : 0.62); c.beginPath(); c.moveTo(T.x - 1.5, top - 0.1); c.quadraticCurveTo(T.x, top + 0.16, T.x + 1.5, top - 0.1); c.stroke(); for (const s of [-1.5, 1.5]) { c.fillStyle = mix(L.under, INK, 0.6); c.beginPath(); c.arc(T.x + s, top - 0.1, 0.12, 0, 7); c.fill(); } } }
    const near = hypot(w.me.x - q[0], w.me.y - q[1]) < 5; c.save(); c.translate(q[0], q[1]);
    if (!held && !L.dark && w.mode === 'play') { const g = c.createRadialGradient(0, -0.7, 0.2, 0, -0.7, 2.2); g.addColorStop(0, 'rgba(255,240,170,.8)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(-2.4, -3, 4.8, 4.8); }
    const hop = !held && w.mode === 'play' && !T.fly ? abs(sin(t * 6)) * 0.55 : 0, look = sign(w.me.x - q[0]) || 1, sway = held ? sin(t * 2.2) * 0.07 + sin(t * 30) * 0.12 * S.twin + (w.wind ? 0.25 : 0) : T.fly ? sin(t * 14) * 0.5 : 0;
    if (held) { c.translate(0, -1.45); c.rotate(-sway); c.translate(0, 1.35); } else { c.translate(0, -hop); c.rotate(sway); }
    if (w.mode === 'out') c.rotate(w.clock * 5);
    sock(c, { face: w.mode === 'fin' ? -1 : look, tall: held ? 1.04 : 1 + (hop - 0.27) * 0.2, wide: 1, eye: [1, clamp((w.me.y - q[1]) * 0.1, -0.7, 0.7)], blink: ((t + 1.3) % 2.7) < 0.12 ? 1 : 0, mood: w.mode === 'fin' ? 'grin' : near || T.fly || w.mode === 'out' ? 'o' : '', t, hang: held ? 0.8 : 0, pegged: false, puff: T.fly || w.mode === 'out' ? 0.6 : 0 }); c.restore();
    if (held && w.mode === 'play') { const top = T.y - 1.62, g = min(0.24, 2.6 / n); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * g; peg(c, T.x + x, top + 0.12 - abs(x) * 0.09, 0.95, x * 0.1); } }
  }

  function bits(c, dt, L) {
    for (const o of S.bits) { o.t += dt; o.vy += o.g * dt; if (o.drag) { o.vx *= Math.exp(-o.drag * dt); o.vy *= Math.exp(-o.drag * dt); } o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.spin * dt; const q = o.t / o.life; if (q >= 1) continue; c.globalAlpha = (o.fade ?? 1) * min(1, (1 - q) * 2.4);
      if (o.kind === 'puff') { const r = o.r * (1.6 + q * 2.4); c.globalAlpha *= 0.75; c.drawImage(soft, o.x - r, o.y - r, r * 2, r * 2); } else if (o.kind === 'peg') peg(c, o.x, o.y, 1.1, o.a); else if (o.kind === 'heart') { c.save(); c.translate(o.x, o.y); const r = o.r * (0.7 + sin(min(1, q * 3) * PI / 2) * 0.5); c.scale(r, r); c.beginPath(); c.moveTo(0, 0.9); c.bezierCurveTo(-1.6, -0.2, -0.8, -1.2, 0, -0.4); c.bezierCurveTo(0.8, -1.2, 1.6, -0.2, 0, 0.9); c.fillStyle = '#ff5a6e'; c.fill(); c.lineWidth = 0.18; c.strokeStyle = '#fff4de'; c.stroke(); c.restore(); }
      else if (o.kind === 'leaf' || o.kind === 'feather') { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.fillStyle = o.color ?? '#fff'; c.beginPath(); c.ellipse(0, 0, o.r, o.r * 0.42, 0, 0, 7); c.fill(); c.restore(); } else if (o.kind === 'shard') { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.fillStyle = '#c8875c'; c.beginPath(); c.moveTo(-0.16, -0.1); c.lineTo(0.18, -0.05); c.lineTo(0, 0.17); c.fill(); c.restore(); } else if (o.kind === 'thread') { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.strokeStyle = o.color; c.lineWidth = 0.06; c.beginPath(); c.arc(0, 0, 0.18, 0, 4); c.stroke(); c.restore(); }
      else { c.fillStyle = o.color ?? '#fff'; c.beginPath(); c.arc(o.x, o.y, o.r * (1 - q * 0.6), 0, 7); c.fill(); } }
    S.bits = S.bits.filter((o) => o.t < o.life); c.globalAlpha = 1;
  }

  /** A sheet blows across between two yards, with the name of the next on it. */
  function sheet(c, w) {
    const W = stage.w, H = stage.h; let k = null, next = w.level; if (w.mode === 'out') { if (w.clock > 0.62) k = -1 + ease(min(1, (w.clock - 0.62) / 0.42)); next = w.level + 1; } else if (w.mode === 'play' && w.t < 0.5 && !app.demo) k = ease(min(1, w.t / 0.5)); if (k === null || next >= LEVELS.length || (w.only && w.mode === 'out')) return; if (k >= 1) return;
    const L = LIGHTS[LEVELS[next].light], x = k * W * 1.16, u = H / 16, t = S.t; c.save(); c.translate(x, 0); c.beginPath(); const e = (y, s) => sin(y / H * 9 + t * 11 + s) * u * 0.5; for (let i = 0; i <= 20; i++) c.lineTo(-W * 0.08 + e((i / 20) * H, 0), (i / 20) * H); for (let i = 20; i >= 0; i--) c.lineTo(W * 1.08 + e((i / 20) * H, 2), (i / 20) * H); c.closePath(); c.fillStyle = '#ff8796'; c.fill(); c.clip();
    for (let i = 0; i < 9; i++) { const X = (i / 8) * W * 1.1 - W * 0.05 + sin(t * 5 + i) * u * 0.4, g = c.createLinearGradient(X - W * 0.07, 0, X + W * 0.07, 0); g.addColorStop(0, 'rgba(190,48,84,0)'); g.addColorStop(0.55, 'rgba(190,48,84,.3)'); g.addColorStop(0.62, 'rgba(255,226,220,.34)'); g.addColorStop(1, 'rgba(255,226,220,0)'); c.fillStyle = g; c.fillRect(X - W * 0.07, 0, W * 0.14, H); } void L;
    const s = min(W / 13, H / 7), P = app.pane; c.fillStyle = '#fff4de'; c.textAlign = 'center'; c.font = P.face(s * 2.1); c.fillText(String(next + 1), W / 2, H * 0.44); let z = s; c.font = P.face(z); const wide = c.measureText(LEVELS[next].name).width; if (wide > W * 0.86) { z *= (W * 0.86) / wide; c.font = P.face(z); } c.fillText(LEVELS[next].name, W / 2, H * 0.62); c.restore();
  }

  // ---- the title: its name is hung out to dry ----
  function title(c, dt) {
    const pane = app.pane, up = pane.place === 'phone-up', side = pane.place === 'phone-side', T = S.title, W = stage.w, H = stage.h, rows = up ? ['The', 'Other', 'Sock'] : ['The Other', 'Sock'], L = LIGHTS.morning, I = pane.inner; frame.cut(); view = frame.flat(pane, { place: { x: 0, y: 0, w: 28, h: 16 }, least: max(W / 29, H / 16.6), margin: 0, follow: { x: up ? 17 : 14, y: 8 }, dt: 0 });
    c.save(); view.put(c); backdrop(c, 'title'); c.restore(); const s = up ? min(W / 3.6, H * 0.14) : side ? H * 0.25 : min(H * 0.235, W * 0.14), gap = s * 1.24, y0 = I.y + s * (up ? 0.75 : side ? 0.55 : 0.62);
    const lay = rows.map((r, i) => { let x = 0; const at = [...r].map((ch) => { const w = ch === ' ' ? s * 0.36 : pane.measure(ch, s, '') * 1.04; const o = { ch, x, w }; x += w; return o; }), wide = x, left = up ? (W - wide) / 2 - (i === 2 ? s * 0.34 : 0) : i ? W * 0.5 - wide * 0.32 : (W - wide) * 0.44; return { at, left, wide, y: y0 + i * gap }; });
    if (app.leaving) app.leaving.t += dt; const fast = app.leaving ? 3.4 : 1; T.x += dt * s * 1.9 * fast; const R = lay[T.row], end = R.left + R.wide + s * (T.row === rows.length - 1 ? 0.45 : 0.5);
    if (T.x > end) { if (T.row < rows.length - 1) { T.row++; T.x = lay[T.row].left - s * 0.6; T.fall = 0; } else { T.x = end; T.gone += dt; if (T.gone > 2.2 && !app.leaving) { T.gone = 0; T.row = 0; T.x = lay[0].left - s; T.wash = []; } } }
    const yOf = (row, x) => { const u = clamp(x / W, 0, 1), sag = s * 0.1; return lay[row].y + sag * 4 * u * (1 - u) + (row === T.row && T.x > 0 ? s * 0.09 * max(0, 1 - abs(x - T.x) / (W * 0.4)) : 0); };
    let n = 0; lay.forEach((r, row) => { c.lineWidth = max(2, s * 0.028); c.strokeStyle = INK; c.beginPath(); for (let i = 0; i <= 30; i++) c.lineTo((W * i) / 30, yOf(row, (W * i) / 30)); c.stroke(); for (const o of r.at) { const i = n++; if (o.ch === ' ') continue; const x = r.left + o.x, mid = x + o.w / 2; if (row === T.row && T.x > mid) T.wash[i] ??= { t: 0, v: 1 }; const k = T.wash[i]; if (k) k.t += dt; const soak = k ? min(1, k.t * 3) : 0, sway = sin(S.t * 1.6 + i) * 0.03 + (k ? Math.exp(-k.t * 2.2) * sin(k.t * 12) * 0.22 : 0), y = yOf(row, mid); c.save(); c.translate(mid, y); c.transform(1, 0, -sway, 1, 0, 0); c.font = pane.face(s); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const base = s * 0.79; c.lineJoin = 'round'; c.save(); c.translate(s * 0.05, s * 0.06); c.fillStyle = 'rgba(44,31,61,.22)'; c.lineWidth = s * 0.07; c.strokeStyle = 'rgba(44,31,61,.22)'; c.strokeText(o.ch, 0, base); c.restore(); c.lineWidth = s * 0.075; c.strokeStyle = INK; c.strokeText(o.ch, 0, base); const g = c.createLinearGradient(0, 0, 0, s * 0.9); g.addColorStop(0, mix('#ffffff', '#ff8494', soak)); g.addColorStop(1, mix('#d9def2', '#ee5f78', soak)); c.fillStyle = g; c.fillText(o.ch, 0, base); const pz = s * 0.3, high = 'hok'.includes(o.ch) ? 0 : 'er'.includes(o.ch) || o.ch === 'c' ? s * 0.2 : 0; for (const q of o.w > s * 0.5 ? [-0.27, 0.27] : [0]) { c.save(); c.translate(q * o.w * (high ? 0.7 : 0.9), 0); if (high) { c.strokeStyle = INK; c.lineWidth = s * 0.02; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, high * 1.2); c.stroke(); } c.scale(pz, pz); peg(c, 0, 0.02, 1); c.restore(); } c.restore(); } });
    if (pane.log) pane.log.push({ words: 'The Other Sock', full: 'The Other Sock', x: lay[0].left, y: lay[0].y, w: lay[0].wide, h: gap * rows.length, size: s, cut: false, straight: true, alpha: 1 });
    // the two of them
    const z = s * 0.5, last = lay.at(-1), tx = last.left + last.wide + s * (up ? 0.42 : 1.1), ty = yOf(rows.length - 1, tx), away = T.gone > 0.35 ? ease(min(1, (T.gone - 0.35) / 1.2)) : 0; c.save(); c.translate(tx + away * W * 0.7, ty + z * 1.45 - away * H * 0.5); c.rotate(sin(S.t * 2) * 0.07 + away * 6); c.scale(z, z); sock(c, { face: -1, eye: [1, -0.4], t: S.t, hang: 0.8, pegged: !away, mood: T.gone ? 'o' : '', blink: (S.t % 2.7) < 0.12 ? 1 : 0 }); c.restore();
    const hop = abs(sin(S.t * 9)), stop = T.gone > 0; c.save(); c.translate(T.x, yOf(T.row, T.x) - (stop ? (app.leaving ? hop * z * 0.8 : 0) : hop * z * 0.55)); c.scale(z, z); sock(c, { face: 1, tall: 0.94 + (stop ? 0.06 : hop * 0.12), step: S.t * 18, run: stop ? 0 : 1, eye: [1, stop ? -0.6 : 0.1], t: S.t, mood: T.gone > 0.4 ? 'ouch' : app.leaving ? 'grin' : '', up: stop ? 0 : hop * 0.6 }); c.restore();
    S.pose = { x: T.x, y: lay[T.row].y - z };
    if (app.leaving && app.leaving.t > 0.75) { const go = app.leaving.go; app.leaving = null; go(); }
  }

  await tell('Letting the cats out', 0.8);
  return {
    S, begin(w) { meet(w); this.stepped(w, true); }, on,
    stepped(w) { if (S.w !== w || S.level !== w.level) meet(w); b.keep('me', [w.me.x, w.me.y]); b.keep('twin', [w.twin.x, w.twin.y]); w.cats.forEach((o, i) => b.keep(`c${i}`, [o.x, o.y])); w.moths.forEach((o, i) => b.keep(`m${i}`, [o.x, o.y])); w.doves.forEach((o, i) => b.keep(`d${i}`, [o.x, o.y])); w.boats.forEach((o, i) => b.keep(`b${i}`, [o.x])); },
    draw(world, alpha, app, dt) {
      const c = stage.begin(); S.t += dt; S.alpha = alpha; const w = world; band(dt, w, app);
      if (!w || app.screen === 'title' || app.screen === 'yards') { S.w = null; if (['title', 'loading'].includes(app.screen)) title(c, dt); else { frame.cut(); view = frame.flat(app.pane, { place: { x: 0, y: 0, w: 28, h: 16 }, least: max(stage.w / 29, stage.h / 16.6), margin: 0, follow: { x: 14, y: 8 }, dt: 0 }); c.save(); view.put(c); backdrop(c, 'title'); c.fillStyle = 'rgba(255,246,226,.35)'; c.fillRect(-20, -20, 80, 60); c.restore(); } return; }
      if (S.w !== w || S.level !== w.level) { meet(w); this.stepped(w); }
      // the washing swings
      w.whites.forEach((o, i) => { const s = S.whites[i], p = w.me; if (o.pink && s.soak < 1) s.soak = min(1, s.soak + dt * 2.6); if (p.x + 0.45 > o.x && p.x - 0.45 < o.x + o.w && p.y > o.y && p.y - p.h < o.y + o.h && abs(p.vx) > 1) s.v += p.vx * dt * 5; s.v += -s.lean * 46 * dt; s.v *= Math.exp(-2.4 * dt); s.lean = clamp(s.lean + s.v * dt, -3, 3); if (S.wild > S.t) s.v += (random() - 0.5) * 60 * dt; });
      place(app, w, dt); S.shake = max(0, S.shake - dt); const q = S.shake * (app.settings.shake ?? 1) * view.k * 0.5; c.save(); if (q) c.translate(sin(S.t * 71) * q, cos(S.t * 63) * q); view.put(c); drawWorld(c, w, dt); bits(c, dt, LIGHTS[LEVELS[w.level].light]); c.restore(); sheet(c, w);
      if (w.wind > 0.5 && app.screen === 'play') app.sound.hold('wind', { gain: 0.35 * w.wind / 7.5, from: 700 + sin(S.t * 5) * 200 }); else app.sound.hold('wind', { gain: 0 });
      app.sound.hold('wire', { gain: w.me.wire >= 0 && app.screen === 'play' ? 0.22 : 0, v: w.me.speed }); app.sound.hold('hover', { gain: w.me.float > 0.5 && app.screen === 'play' ? 0.12 : 0, from: 420 - w.me.vy * 30 });
    },
    hero: () => { const w = app.match?.world; if (!w || app.screen !== 'play' || w.mode !== 'play' || w.me.back) return null; const m = b.at('me', S.alpha ?? 1), g = view.to(m[0], m[1] - 0.6); return { x: g.x, y: g.y, r: view.k * 0.7 }; },
    next: (w) => target(w), part: () => view.part,
    onGlass: (x, y) => view.to(x, y), scale: () => view.k,
  };
}

// ---- what is kept between visits: for each yard its best time, and whether nothing got you ----
export const records = (app) => (app.yards ??= app.store.load('yards', 1) ?? {});
function keep(app, e) { if (!app.real) return; const all = records(app), id = LEVELS[e.level].id, was = all[id] ?? {}; app.fresh = { level: e.level, was: was.time ?? null, time: e.time }; all[id] = { time: Math.min(was.time ?? 1e9, e.time), clean: was.clean || e.falls === 0 }; app.store.save('yards', 1, all); }
