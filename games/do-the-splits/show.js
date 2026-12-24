// The show: bends the measured race into the bay, moves the camera, and answers what happens. It decides nothing.
import { Blend, makeRng } from '../../base/index.js';
import { ease, Follow, Shake } from '../../shelf/camera.js';
import { build, lie } from './course.js';
import { makeBay, layOut, swell } from './bay.js';
import { makePark, makeShore, sandAt } from './park.js';
import { makeDancers } from './dancers.js';
import { makeSpray } from './spray.js';
import { wide } from './rules.js';
import { hud } from './screens.js';
import { sounds, playMusic } from './sounds.js';
import { face } from './type/sedgwick-ave-display-400.js';

export async function make(app, stage, tell) {
  // the base forgets touchSide when it reads the actions, and the right thumb's stick with it: put it back
  app.actions.right.touchSide = 'right';
  await app.pane.useFace(face, 'cursive');
  await tell('Hoisting Signal No. 1', 0.05);
  const { THREE } = stage, r = stage.renderer; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
  const bay = makeBay(stage), { scene, camera } = bay;
  await tell('Blowing up the park', 0.3);
  const park = makePark(stage, bay), shore = makeShore(stage, bay), dancers = makeDancers(stage, bay), spray = makeSpray(stage, bay);
  const blend = new Blend(), follow = new Follow(), shake = new Shake();
  let place = null, laid = null, t = 0, fov = 62, punch = 0, spun = 0, wet = 1, orbit = 0;
  const lay = (course) => { const key = `${course.long}/${course.things.length}/${course.things[9]?.d}`; if (laid === key) return; laid = key; place = layOut(course); park.build(course, place); shore.lay(course, place); };
  const poster = build(makeRng('poster'), 900); lay(poster);
  sounds(app); const music = playMusic(app);

  const list = Array(6).fill(null), noses = Array(6).fill(0);
  /** Where a racer is in the bay, between two steps. */
  function stand(b, i, alpha) {
    const [s, d, gap, y, v, u] = blend.at(i, alpha) ?? [b.s, b.d, b.gap, b.y, b.v, b.u], p = place(s, d), k = lie.last, past = s - long(), dry = past > -10;
    return { x: p.x, z: p.z, yaw: p.turn + Math.atan2(u, Math.max(14, v)) * 0.8 + (b.wob > 0.4 ? Math.sin(b.wob * 14) * 0.5 : 0), gap, open: Math.max(0, Math.min(1, (gap - 1.1) / 2.6)), v, u, wob: b.wob, y: dry ? Math.max(swell(p.x, p.z, t), sandAt(past, d)) : y, dry, s, d };
  }
  let ends = 900; const long = () => ends;

  function racing(world, alpha, dt) {
    ends = world.course.long; lay(world.course);
    world.boats.forEach((b, i) => { const o = list[i] = stand(b, i, alpha); noses[i] = ease(noses[i], o.y > 0.1 && !o.dry ? -0.12 : 0.05 + Math.min(0.2, Math.max(0, o.v - 24) * 0.011), 0.08, dt); o.nose = noses[i]; });
    const me = list[0], feet = [];
    list.forEach((o, i) => { for (const w of [-1, 1]) { const x = w * o.gap / 2, wx = o.x + Math.cos(o.yaw) * x, wz = o.z + Math.sin(o.yaw) * x; feet.push({ x: wx - Math.sin(o.yaw) * 1.0, z: wz + Math.cos(o.yaw) * 1.0, on: o.y > 0.15 || o.dry ? 0 : Math.min(1, o.v / 14) });
      if (dt > 0 && !o.dry && o.y < 0.15 && o.v > 8 && Math.abs(o.s - me.s) < 70 && ((app.frames + i) % 2 === 0)) { const k = 0.5 + o.open * 0.8, j = (app.frames * 7 + i * 13 + w * 5) % 17 / 17; spray.throwOne(wx - Math.sin(o.yaw) * 0.6, swell(wx, wz, t) + 0.1, wz + Math.cos(o.yaw) * 0.6, Math.sin(o.yaw) * o.v * 0.35 + Math.cos(o.yaw) * w * (1.5 + j * 2) * k, 1.6 + j * 2.4 * k, -Math.cos(o.yaw) * o.v * 0.35 + Math.sin(o.yaw) * w * (1.5 + j * 2) * k, 0.05 + j * 0.06, 0.32); } } });
    spray.trail(feet, t, dt);
    const tall = app.h > app.w, fast = Math.max(0, me.v - 24), b = world.boats[0], done = b.done > 0;
    const ahead = place(me.s + 9, me.d * 0.72), head = place(me.s, 0).turn, look = Math.atan2(ahead.x - me.x, -(ahead.z - me.z));
    const yaw = head + Math.atan2(Math.sin(look - head), Math.cos(look - head)) * 0.55;
    orbit = done ? Math.min(1, orbit + dt * 0.45) : 0; const k = orbit * orbit * (3 - 2 * orbit);
    follow.frame(camera, { x: me.x, z: me.z, y: Math.max(0, me.y) * 0.75, yaw: yaw + k * 2.75, back: (tall ? 9.2 : 7.0) - k * 1.9, side: k * (tall ? 0 : 1.7), up: (tall ? 4.9 : 3.75) - k * 1.5, look: (tall ? 2.0 : 1.9) + k * 0.1 }, dt, { half: 0.028, turnHalf: 0.1 });
    if (camera.position.y < 1) camera.position.y = 1;
    if (done) camera.position.y = Math.max(camera.position.y, sandAt(0, 0) + 2.6);
    punch = Math.max(0, punch - dt * 2.4); fov = ease(fov, (tall ? 70 : 60) + Math.min(24, fast * 0.95) + punch * 9, 0.09, dt); camera.fov = fov; camera.updateProjectionMatrix();
    const j = shake.at(dt, app.settings.shake); camera.position.x += j.x * 0.22; camera.position.y += j.y * 0.22; camera.rotation.z += j.turn;
    wet = ease(wet, Math.max(0.15, 1 - me.s / ends * 0.9), 0.5, dt);
    // nobody stands in front of the camera, unless it is to squeeze you
    dancers.draw(list.map((o, i) => (i && b.threat !== i && Math.hypot(o.x - camera.position.x, o.z - camera.position.z) < 3.6 ? null : o)), t, dt); park.draw(t, me.s, dt, world); spray.draw(t, dt, camera, wet, me.v);
  }
  const under = () => { const out = []; for (const o of list) if (o) for (const w of [-1, 1]) { const x = w * o.gap / 2, wx = o.x + Math.cos(o.yaw) * x, wz = o.z + Math.sin(o.yaw) * x; out.push({ x: wx, z: wz, yaw: o.yaw, y: o.dry ? o.y + 0.03 : swell(wx, wz, t) + 0.05 }); } spray.shades(out); };
  /** Behind the title: they dance at the gate, waiting for the wind. */
  function waiting(dt) {
    ends = 900; lay(poster); const tall = app.h > app.w;
    for (let i = 0; i < 6; i++) { const beat = t * 2.333 + i * 0.5, o = Math.max(0, Math.sin(beat * Math.PI / 2)) ** 3, p = place([10.5, 8, 5, 7.2, 4.6, 6.4][i], [-4.9, -1.9, 1.0, 3.8, 6.4, -7.6][i]); list[i] = { x: p.x, z: p.z, yaw: Math.PI + Math.sin(t * 0.7 + i) * 0.25, gap: 0.8 + o * 1.7, open: o * 0.6, v: 3, u: Math.sin(beat * Math.PI) * 4, wob: 0, y: 0, nose: 0, s: 0, d: 0 }; }
    const q = place(tall ? 22 : 19.5, tall ? 0.5 : -4.6), k = place(5, tall ? 0 : -3.1); camera.fov = tall ? 66 : 52; camera.updateProjectionMatrix(); camera.position.set(q.x + Math.sin(t * 0.21) * 0.35, 2.7 + swell(q.x, q.z, t) * 0.5, q.z); camera.lookAt(k.x, tall ? 3.6 : 2.5, k.z);
    dancers.draw(list, t, dt); park.draw(t, 0, dt, null); spray.trail([], t, dt); spray.draw(t, dt, camera, 1, 0); follow.cut();
  }
  /** After it: everybody on the sand with the light behind them, dancing; the last one has let its air out. */
  function ashore(world, result, dt) {
    ends = world.course.long; lay(world.course); const tall = app.h > app.w, order = result.order ?? [0, 1, 2, 3, 4, 5], others = order.filter((i) => i !== 0 && i !== order.at(-1));
    order.forEach((i, k) => { const last = i === order.at(-1), q = others.indexOf(i), [s, d] = last ? [19.5, tall ? 2.6 : 2.2] : i === 0 ? [21, tall ? -0.6 : -2.2] : [26 + (q % 2) * 2.2, (tall ? -3.6 : -7.6) + q * (tall ? 2.3 : 3.5)], p = place(ends + s, d), beat = t * 2.333 + i * 0.5, o = last ? 0 : Math.max(0, Math.sin(beat * Math.PI / 2)) ** 3; list[i] = { x: p.x, z: p.z, yaw: p.turn + Math.PI + (last ? 0.5 : Math.sin(t * 0.7 + i) * 0.3), gap: last ? 1.3 : 0.8 + o * 1.6, open: last ? 0 : o * 0.55, v: last ? 0 : 3, u: last ? 6 : Math.sin(beat * Math.PI) * 5, wob: last ? 1 : 0, y: sandAt(s, d) + 0.04, dry: true, nose: 0.05, s, d }; });
    const q = place(ends + (tall ? 7.5 : 11.5), tall ? 0.4 : 0.6), k = place(ends + 22, tall ? 0.3 : 0.5); camera.fov = tall ? 62 : 50; camera.updateProjectionMatrix(); camera.position.set(q.x + Math.sin(t * 0.2) * 0.3, tall ? 2.5 : 1.75, q.z); camera.lookAt(k.x, tall ? 3.9 : 2.75, k.z);
    dancers.draw(list, t, dt); park.draw(t, ends, dt, world); spray.trail([], t, dt); spray.draw(t, dt, camera, 0.15, 0); follow.cut();
  }
  const where = (i) => list[i] ?? { x: 0, z: 0, yaw: 0, v: 0, y: 0 };
  const near = (i) => app.match ? Math.max(0, 1 - Math.abs(app.match.world.boats[i].s - app.match.world.boats[0].s) / 60) : 0;
  const pan = (i) => app.match ? Math.max(-0.8, Math.min(0.8, (app.match.world.boats[i].d - app.match.world.boats[0].d) / 9)) : 0;

  await tell('Painting on the faces', 0.6);
  waiting(0); bay.frame(0); await tell('Letting the wind in', 0.8); await stage.ready(scene, camera);
  const pad = () => app.devices.seats[0];
  /** Plays a sound for somebody: yours at your ear, the others' as near as they are. */
  const hear = (name, i, more = {}, own = 1) => { if (app.hurrying) return; const g = i === 0 ? own : near(i) ** 2 * 0.5; if (g > 0.02) app.sound.play(name, { gain: g, pan: i ? pan(i) : 0, pitch: i ? 0.8 + i * 0.09 : 1, ...more }); };
  return {
    list, camera, get t() { return t; }, place: () => place,
    begin(world) { blend.clear(); follow.cut(); spray.clear(); orbit = 0; punch = 0; fov = 62; hud.reset(); lay(world.course); ends = world.course.long; },
    stepped(world, first) { world.boats.forEach((b, i) => blend.keep(i, [b.s, b.d, b.gap, b.y, b.v, b.u], first)); if (!app.hurrying) t += 1 / 60; },
    near, pan,
    on: {
      count(e) { hud.count(e.left); hear('count', 0, e); }, go() { hud.count(0); punch = 0.4; hear('go', 0); },
      wide(e) { hear('wide', e.i, {}, 0.9); }, jump(e) { hear('jump', e.i); }, astride(e) { if (!e.i || !e.j) hear('astride', 0); }, rub(e) { if (!e.i || !e.j) { hear('rub', 0); if (!app.hurrying) pad()?.rumble(0.2, 0.3, 60); } },
      spit(e) { if (app.hurrying) return; hear('spit', e.i, { run: e.run, good: e.good, fat: e.fat });  const o = where(e.i); dancers.kick(e.i, -5 - e.good * 6); if (near(e.i) > 0.1) { spray.burst(o.x, 0.3, o.z, e.i ? 12 : 26, { up: 5, out: 4 + e.good * 3, vx: Math.sin(o.yaw) * o.v * 0.3, vz: -Math.cos(o.yaw) * o.v * 0.3, size: 0.13 }); } if (e.i) return; punch = 0.5 + e.good * 0.6; hud.spit(e); pad()?.rumble(0.25 + e.good * 0.5, 0.6, 90 + e.good * 60); },
      bonk(e) { if (app.hurrying) return; hear('bonk', e.i); const o = where(e.i); dancers.kick(e.i, 9); if (near(e.i) > 0.1) spray.burst(o.x, 0.4, o.z, 22, { up: 7, out: 5, size: 0.16 }); if (e.i) return; shake.hit(0.75); hud.bonk(e); pad()?.rumble(0.9, 0.4, 220); },
      brush(e) { if (e.i || app.hurrying) return; hear('brush', 0); shake.hit(0.3); pad()?.rumble(0.3, 0.3, 80); },
      side(e) { if (app.hurrying) return; hear('side', e.i, { hard: e.hard }); const o = where(e.i); if (near(e.i) > 0.2) spray.burst(o.x, 0.3, o.z, 8, { up: 4, out: 3 }); if (e.i) return; shake.hit(0.25); pad()?.rumble(0.35, 0.2, 90); },
      nip(e) { if (app.hurrying) return; hear('nip', e.i && e.j ? e.i : 0, { mine: e.j !== 0 }); dancers.kick(e.i, -10); dancers.kick(e.j, 12); const o = where(e.j); if (near(e.i) > 0.1) spray.burst(o.x, 0.4, o.z, 30, { up: 7, out: 6, size: 0.16 }); if (e.i === 0) { punch = 1.1; hud.nip(e, true); pad()?.rumble(0.9, 0.9, 180); } if (e.j === 0) { shake.hit(0.8); hud.nip(e, false); pad()?.rumble(1, 0.3, 300); } },
      burst(e) { if (app.hurrying) return; hear('burst', e.i && e.j ? e.i : 0); dancers.kick(e.i, 8); if (e.i === 0 || e.j === 0) hud.burst(e); },
      land(e) { if (app.hurrying) return; hear('land', e.i, { hard: e.hard }); const o = where(e.i); if (near(e.i) > 0.1) spray.burst(o.x, 0.2, o.z, 24, { up: 5, out: 6, vx: Math.sin(o.yaw) * o.v * 0.5, vz: -Math.cos(o.yaw) * o.v * 0.5, size: 0.14 }); if (!e.i) { shake.hit(0.3); pad()?.rumble(0.5, 0.5, 120); } },
      home(e) { if (!e.i) { hud.home(e); hear('home', 0, { place: e.place }); } },
    },
    draw(world, alpha, app, dt) {
      if (!world || app.screen === 'title') { if (!world) t += dt; }
      else if (app.match?.result && app.screen !== 'play') t += dt;
      if (world && app.screen === 'over') ashore(world, app.data ?? {}, dt); else if (world) racing(world, app.held ? 1 : alpha, app.screen === 'play' ? dt : 0); else waiting(dt);
      under(); shore.see(!world ? 0 : app.screen === 'over' ? ends : list[0].s, ends); bay.frame(t);
      const me = world?.boats[0], play = app.screen === 'play' && me;
      if (play) { app.sound.hold('blower', { gain: 0.16 + Math.min(0.12, me.v * 0.003), speed: me.v, open: list[0].open }); app.sound.hold('wind', { gain: 0.1 + me.push * 0.05 + me.v * 0.002, speed: me.v, push: me.push }); app.sound.hold('chop', { gain: me.y > 0.1 || me.done ? 0 : Math.min(0.28, me.v * 0.008), speed: me.v }); const f = me.threat >= 0 ? 0.14 : 0; app.sound.hold('creak', { gain: f, on: f }); }
      music({ world, screen: app.screen }); stage.draw(scene, camera);
    },
    settle(app) { const w = app.match?.world; hud.settle(); if (!w) { t = Math.max(t, 3.1); waiting(0); dancers.settle(list, t); waiting(1 / 60); return; } park.settle(); spray.settle(); follow.cut(); if (app.screen === 'over') { ashore(w, app.data ?? {}, 0); dancers.settle(list, t); ashore(w, app.data ?? {}, 1 / 60); return; } orbit = w.boats[0].done ? 1 : 0; t = Math.max(t, 20); racing(w, 1, 0); fov = (app.h > app.w ? 70 : 60) + Math.min(24, Math.max(0, w.boats[0].v - 24) * 0.95); dancers.settle(list, t); racing(w, 1, 1 / 60); },
  };
}
