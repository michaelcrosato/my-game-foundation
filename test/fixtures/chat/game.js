// Two who talk, in grey: the example in docs/GUIDE-MORE.md, Words to talk with, as a whole toy. One walks up and down and asks; you walk too, and answer.
//   node tools/shot.mjs test/fixtures/chat
import { typeOn, choose, lay, out, bubble, overAnswers, plain } from '../../../shelf/talk.js';

const LINES = ['Good evening. I am looking for {odile|Odile Brack}, who has {keys|all the keys}. Have you seen her?', 'Then {night|the night} is saved.'], ANSWERS = ['Third floor, on the left.', 'Who wants to know?', 'Never heard of her.'];
const talk = (text, answers = null) => ({ line: { text, n: 0, t: 0 }, answers, list: {}, since: 0 }), INK = '#222', MARK = '#a33';

export default {
  id: 'chat', title: 'Chat', stage: 'flat', lasts: 40, seats: { most: 1 }, keeps: false,
  actions: {
    move: { kind: 'stick', keys: 'WASD+Arrows', pad: 'left', touch: 'stick', say: 'Walk' }, point: { kind: 'point', mouse: true, pad: { by: 'move' }, touch: { tap: true }, say: 'Point' },
    act: { keys: ['Space'], pad: ['Pad0'], touch: { auto: 'a tap does it' }, say: 'Go on, say that' }, tap: { keys: ['Mouse0'], pad: { by: 'act' }, touch: { tap: true }, say: 'Say that' },
  },
  numbers: { letters: { v: 45, min: 10, max: 200, say: 'Letters in a second' } },
  begin: () => ({ me: { x: -4 }, them: { x: 0, face: 1 }, talk: talk(LINES[0]), said: null }),
  step(w, { seats: [me], n, dt, t, say, end }) {
    w.them.x = Math.sin(t * 0.7) * 6; const T = w.talk, press = me.pressed('act'), tap = me.pressed('tap'); T.since += dt;
    if (T.answers) { const c = choose(T.list, T.answers.length, { dt, y: me.stick('move').y, answer: me.point('point')?.at?.answer ?? -1, press: press && T.since > 0.2, tap: tap && T.since > 0.2 }); if (c.turned) say('turn'); if (c.pick >= 0) { w.said = c.pick; w.talk = talk(LINES[1]); say('pick', { n: c.pick }); } }
    else { const l = typeOn(T.line, { dt, speed: n.letters, press: press || tap }); if (l.full && w.said === null) { T.answers = ANSWERS; T.since = 0; } else if (l.press) end({ won: w.said === 0 }); }
    w.me.x = Math.max(-7, Math.min(7, w.me.x + me.stick('move').x * dt * 4));
  },
  bots: { able: (w, me, { t }) => (w.talk.answers ? (w.talk.list.at ? { move: [0, t % 0.4 < 0.1 ? -1 : 0] } : { act: Math.floor(t * 4) % 2 }) : { act: Math.floor(t * 4) % 2 }), hand: (w, me, { t }) => ({ point: { at: { answer: 1 } }, tap: w.talk.answers ? Math.floor(t * 3) % 2 : 0 }), idle: () => ({}) },
  views: { typed: { seconds: 1.2 }, answers: { seconds: 9 }, edge: { seconds: 2.3, set: (w) => { w.talk.line.t = 1; } }, said: { seconds: 40, bot: 'able', until: (w) => w.said !== null && w.talk.line.n > 12 } },
  screens: {
    play(ui, pane, app) {
      const w = app.match?.world, S = app.show; S.rows = []; if (!w) return; const c = pane.ctx, T = w.talk, I = pane.inner, phone = pane.place !== 'far', laid = lay(pane, T.line.text, { max: Math.min(I.w - 40, pane.size('body') * 19), lines: 5 }), pad = laid.size * 0.8, b = bubble({ w: laid.w + pad * 2, h: laid.h + pad * 1.6 }, S.headOf(w.them), { inside: I, was: S.side }); S.side = b.side;
      c.fillStyle = '#ddd'; c.fillRect(b.x, b.y, b.w, b.h); const flat = b.tail.edge === 'up' || b.tail.edge === 'down', far = b.tail.edge === 'down' || b.tail.edge === 'right' ? 1 : 0, foot = (d) => (flat ? [b.tail.at + d, b.y + b.h * far] : [b.x + b.w * far, b.tail.at + d]); c.beginPath(); c.moveTo(...foot(-9)); c.lineTo(b.tail.x, b.tail.y); c.lineTo(...foot(9)); c.fill();
      for (const r of out(laid, T.line.n, { x: b.x + pad, y: b.y + pad * 0.8 + laid.size * 0.85 })) pane.text(r.words, r.x, r.y, { size: laid.size, color: r.mark ? MARK : INK });
      const tall = phone ? 48 : pane.size('body') * 2, wide = Math.min(I.w, pane.size('body') * 17); S.rows = (T.answers ?? []).map((a, i, all) => { const r = { x: I.r - wide, y: I.b - (all.length - i) * (tall + 6), w: wide, h: tall }, on = (T.list.at ?? 0) === i; c.fillStyle = on ? '#eee' : '#777'; c.fillRect(r.x, r.y, r.w, r.h); pane.text(plain(a), r.x + tall * 0.4, r.y + tall / 2, { base: 'middle', color: on ? '#111' : '#eee', max: wide - tall * 0.8 }); return r; });
    },
  },
  async show(app, stage) {
    const at = (p) => ({ x: stage.w * (0.5 + p.x / 16), y: stage.h * 0.52, r: Math.min(stage.w, stage.h) * 0.05 });
    const show = { rows: [], side: null, headOf: at, begin() { show.side = null; }, hero: () => (app.match ? at(app.match.world.me) : null), draw(w) { const c = stage.begin(); c.fillStyle = '#4a4a4a'; c.fillRect(0, 0, stage.w, stage.h); if (w) for (const [p, col] of [[w.me, '#bbb'], [w.them, '#888']]) { const h = at(p); c.fillStyle = col; c.beginPath(); c.arc(h.x, h.y, h.r, 0, 7); c.fill(); c.fillRect(h.x - h.r * 0.6, h.y + h.r, h.r * 1.2, h.r * 3); } } };
    app.devices.seats[0].project = overAnswers(app, () => show.rows, (u) => ({ x: (u - 0.5) * 16 })); return show;
  },
};
