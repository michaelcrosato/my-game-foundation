// A player who walks to the right and is thrown off the picture at set times, with one thing in the way and others that are meant, so that the
// tools that look can be asked what they saw. Off the bottom from 4 to 6 s, off the left for a third of a second at 7 s. The words in the middle
// stay where they are; a name goes along overhead; a number flies up; a tray lies in a corner. Every second a foe rushes in from outside.
const START = 300, PACE = 60;
export default {
  id: 'strays', title: 'Strays', stage: 'flat', lasts: 12, keeps: false,
  actions: { go: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Go' } },
  begin: () => ({ me: { x: START, y: 360, vx: PACE }, foes: [], next: 1 }),
  step(w, { t, dt, end, seats }) {
    const thrown = t >= 4 && t < 6, back = t >= 7 && t < 7.33, me = w.me;
    me.x = back ? -40 : START + PACE * t; me.y = thrown ? 900 : 360;
    if (t >= w.next) w.foes.push({ id: w.next++, x: 1400, y: 360 });
    for (const f of w.foes) f.x -= 2400 * dt;
    w.foes = w.foes.filter((f) => f.x > -100);
    if (t > 11) end({ won: seats.length > 0 });
  },
  bots: { able: () => ({ go: 1 }), clumsy: () => ({}), idle: () => ({}) },
  views: { start: { seconds: 1, bot: 'able' } },
  screens: { play(ui, pane, app) {
    const { me } = app.match.world, t = app.match.ctx.t, up = (t * 90) % 90, c = pane.ctx;
    pane.text('In the way', 640, 360, { size: 40, align: 'center', base: 'middle' });
    pane.text('Nan', me.x, me.y, { size: 20, align: 'center', base: 'middle' });
    pane.text('+5', me.x, me.y + 40 - up, { size: 20, align: 'center', base: 'middle' });
    c.save(); c.translate(20, 600); c.fillStyle = '#234'; c.fillRect(0, 0, 200, 100); c.restore(); pane.text('12 points', 40, 640, { size: 20 });
  } },
  async show(app, stage) {
    const it = () => app.match?.world.me;
    return { draw() { const c = stage.begin(); c.fillStyle = '#c83c28'; c.fillRect(0, 0, stage.w, stage.h); if (it()) { c.fillStyle = '#fff'; c.fillRect(it().x - 15, it().y - 25, 30, 50); } }, hero: () => (it() ? { x: it().x, y: it().y, r: 25 } : null), threats: () => (app.match?.world.foes ?? []).map((f) => ({ ...f, name: 'dart' })) };
  },
};
