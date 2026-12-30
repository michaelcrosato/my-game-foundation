// The whole place in one picture. A game's ground has a size in the world, a garden 24 by 14 or a tower as high as they have built it so far; the
// screen has a shape; and words, trays and thumbs lie on some of it. This stands a camera, or a flat picture, so that the place fits what is left
// (pane.free, base/pane.js) from the side the game chose, and never stretches it. It has no look: the direction, the lens, the light and what stands
// round the place are the game's.
//   const frame = new Frame();                                                                            // once
//   const view = frame.look(camera, app.pane, { place: [[-12, 0, -7], [12, 3, 7]], down: 0.9, dt });      // each frame, before stage.draw
//   const view = frame.flat(app.pane, { place: { x: 0, y: 0, w: 24, h: 14 }, dt }); view.put(ctx);        // the same on a canvas
//   seat.project = (u, v) => onPlane(camera, u, v, { y: 0 });      seat.project = (u, v) => view.from(u * app.w, v * app.h);
// Leave it for games about travelling somewhere: a road, a cave, a sea. There the place is where you are, and camera.js follows. Leave it too when the
// player turns and zooms the picture as the game.

const { sin, cos, tan, abs, hypot, PI } = Math, { min, max } = Math, HIDE = 1e-9;
const copy = (list) => list.map((p) => [...p]), same = (a, b) => a.length === b.length && a.every((p, i) => p.every((v, k) => v === b[i][k]));
/** Two opposite corners are a box and become all eight; more are the points themselves, like the rim of something round. */
const cornersOf = (place) => { if (place.length !== 2) return copy(place); const [a, b] = place, out = []; for (let i = 0; i < 8; i++) out.push([i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]); return out; };
const heroes = (who) => (!who ? [] : Array.isArray(who) ? who : [who]).filter(Boolean).map((p) => [p.x, p.y ?? 0, p.z ?? 0, p.r ?? 0]);

// The sum behind all of it. A point is [across, up, deep, r] seen from the camera, and a camera stands at c = [across, up, back]. A point is inside the
// free part when |across - c0| + r <= a * (back + deep), and the same for up with b: straight lines, whether for a lens, or, with every depth nothing
// and `back` the units in a pixel, for a flat picture. So the nearest place to stand is a sum and not a search, and between two places that hold
// something every place on the way holds it too. That is why it can ease and never lose anybody.
const span = (l, i, k, back) => { let A = -Infinity, B = Infinity; for (const p of l) { const d = k * (back + p[2]); A = max(A, p[i] + p[3] - d); B = min(B, p[i] - p[3] + d); } return [A, B]; };      // c may be from A to B. A > B: it doesn't fit
const need = (l, i, k) => { const [A, B] = span(l, i, k, 0); return (A - B) / (2 * k); };
const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : min(hi, max(lo, v)));
/** In the middle as it is seen: as many pixels free on one side as on the other. */
function middle(l, i, k, back) {
  const [A, B] = span(l, i, k, back); let c = (A + B) / 2; if (A >= B - HIDE) return c;
  for (let n = 0; n < 4; n++) { let hi = -Infinity, lo = Infinity, p, q; for (const o of l) { const d = back + o[2], up = (o[i] + o[3] - c) / d, dn = (o[i] - o[3] - c) / d; if (up > hi) { hi = up; p = o; } if (dn < lo) { lo = dn; q = o; } } const dp = back + p[2], dq = back + q[2]; c = ((p[i] + p[3]) * dq + (q[i] - q[3]) * dp) / (dp + dq); }
  return clamp(c, A, B);
}
/** Where to stand. su, sf: how much of a step along the place goes up the picture, and how much into it. */
function stand({ P, K, F, a, b, most, su, sf, sit }) {
  const all = K.length ? [...P, ...K] : P, whole = max(need(all, 0, a), need(all, 1, b)), part = whole > most + HIDE, l = part ? P : all, more = { left: 0, right: 0, up: 0, down: 0 };
  let back = part ? (K.length ? max(most, need(K, 0, a), need(K, 1, b)) : most) : whole, up = middle(l, 1, b, back); const [A, B] = span(l, 1, b, back);
  if (part && A > B) {                                     // higher than the picture: it slides along the place, and not past its end
    const lo = (B - up) / (su + b * sf), hi = su - b * sf > 0.05 ? (A - up) / (su - b * sf) : Infinity, step = clamp(F ? (F[1] - up) / su : 0, lo, hi);
    more.down = step - lo; more.up = hi === Infinity ? 0 : hi - step; up += step * su; back -= step * sf;
  } else up = sit < 0.5 ? A + (up - A) * 2 * sit : up + (B - up) * (2 * sit - 1);
  if (part && K.length) up = clamp(up, ...span(K, 1, b, back));
  let across = middle(l, 0, a, back); const [C, D] = span(l, 0, a, back);
  if (part && C > D) { across = clamp(F ? F[0] : across, D, C); more.left = across - D; more.right = C - across; }
  if (part && K.length) across = clamp(across, ...span(K, 0, a, back));
  return { c: [across, up, back], whole, part, more };
}

export class Frame {
  constructor() { this.cut(); this.view = { k: 1, far: 0, seen: 1, part: false, more: null, yaw: 0, turned: false, x: 0, y: 0 }; }
  /** The next picture is there at once: a new play, another place. */
  cut() { this.last = null; this.off = [0, 0, 0]; }

  /**
   * Stands the camera so that the place fits the free part of the picture. Call it each frame before stage.draw, with camera.fov as you like it.
   * `pane` is app.pane, or { w, h, free: { x, y, w, h } } for one part of a split screen.
   * @param {object} o
   * place   two opposite corners of a box, or three points or more, as [x, y, z], or [x, y, z, r] for something round
   * yaw, down   which way it looks, in radians. yaw as in camera.js; down: 0 is level, PI / 2 straight down. What you turn yourself you ease yourself
   * hero    { x, y, z, r } or a list of them: never out of the free part, whatever else is going on
   * least   the fewest pixels one unit of the world may have in the middle of the place. When all of it would be smaller than that, the picture shows a
   *         part, and goes along with `follow` (or the hero) as far as the place goes
   * turn    true: a quarter turn, so that the place's length stands up. 'auto': only where it comes out a fifth larger, settled in a new play and on a
   *         turned phone, not in between. Good with a pointer; with a stick the rules have to know (view.yaw)
   * margin  part of the free part's shorter side to keep empty. sit: where it stands when there's height to spare, 0 top, 1 bottom. half: seconds to go half the way
   * @returns { k: pixels in a unit, far: how far away the middle is (for fog), seen: how much of the place is in the free part, 0 to 1, part,
   *         more: { left, right, up, down }: how many units it still goes on that way, yaw, turned }
   */
  look(camera, pane, { place, yaw = 0, down = 0.8, hero = null, follow = null, least = 0, turn = false, margin = 0.04, sit = 0.5, half = 0.22, dt = 0, back = null }) {
    const lens = camera.isPerspectiveCamera, f = lens ? (pane.h / 2) / tan((camera.fov * PI) / 360) * (camera.zoom || 1) : 1, points = cornersOf(place);
    const s = this.settle(pane, f, lens, { points, yaw, down, hero, follow, least, turn, margin, sit, half, dt }), { r, u, n } = s, [across, up, away] = s.c, free = pane.free, cx = free.x + free.w / 2, cy = free.y + free.h / 2;
    let deep = -away;                                      // how far in along the look the camera stands, from the world's own middle
    if (!lens) { let near = Infinity, far = -Infinity; for (const p of points) { const t = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; near = min(near, t); far = max(far, t); } deep = near - (back ?? camera.near + max(far - near, 1)); this.view.far = s.mid - deep; }
    camera.position.set(r[0] * across + u[0] * up + n[0] * deep, r[1] * across + u[1] * up + n[1] * deep, r[2] * across + u[2] * up + n[2] * deep);
    const y = -this.view.yaw / 2, x = -down / 2; camera.quaternion.set(cos(y) * sin(x), sin(y) * cos(x), -sin(y) * sin(x), cos(y) * cos(x));
    if (lens) camera.setViewOffset(pane.w, pane.h, pane.w / 2 - cx, pane.h / 2 - cy, pane.w, pane.h);      // the lens looks along the middle of the free part, not of the glass
    else { camera.zoom = 1; camera.left = -cx * away; camera.right = (pane.w - cx) * away; camera.top = cy * away; camera.bottom = -(pane.h - cy) * away; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld?.(); return this.view;
  }

  /**
   * The same for a flat game, y down: place is { x, y, w, h } in the world, hero and follow are { x, y, r }, the rest as in look().
   * The answer has a scale `k` and `x`, `y`, so that a place in the world is at x + k * wx, y + k * wy on the glass (as long as it isn't turned), to(wx, wy)
   * and from(x, y) for either way with the turn in it, and put(ctx), which goes on from the context that stage.begin() gave.
   */
  flat(pane, { place: { x, y, w, h }, hero = null, follow = null, ...more }) {
    const lay = (p) => ({ x: p.x, y: 0, z: p.y, r: p.r }), each = (who) => (!who ? null : Array.isArray(who) ? who.map(lay) : lay(who)), { view } = this;
    const { r, u, c: [across, up, unit] } = this.settle(pane, 1, false, { yaw: 0, least: 0, turn: false, margin: 0.04, sit: 0.5, half: 0.22, dt: 0, ...more, hero: each(hero), follow: each(follow), down: PI / 2, points: cornersOf([[x, 0, y], [x + w, 0, y + h]]) });
    const { free } = pane, k = 1 / unit, m = [r[0] * k, -u[0] * k, r[2] * k, -u[2] * k, free.x + free.w / 2 - across * k, free.y + free.h / 2 + up * k].map((v) => (abs(v) < 1e-12 ? 0 : v));
    view.x = m[4]; view.y = m[5]; view.put = (ctx) => ctx.transform(...m); view.to = (wx, wy) => ({ x: m[0] * wx + m[2] * wy + m[4], y: m[1] * wx + m[3] * wy + m[5] });
    view.from = (px, py) => { const X = (px - m[4]) * unit * unit, Y = (py - m[5]) * unit * unit; return { x: m[0] * X + m[1] * Y, y: m[2] * X + m[3] * Y }; };
    return view;
  }

  /** What look and flat share. `f` is the lens, in pixels; without one every depth is nothing. */
  settle(pane, f, lens, o) {
    const { view } = this, size = `${pane.w} ${pane.h}`, last = this.last, fresh = !last || last.size !== size, hero = heroes(o.hero), follow = heroes(o.follow)[0] ?? hero[0] ?? null;
    if (fresh) { this.off = [0, 0, 0]; view.turned = o.turn === true || (o.turn === 'auto' && this.sizeOf(pane, f, lens, o, true) > 1.2 * this.sizeOf(pane, f, lens, o, false)); } else if (o.turn !== 'auto') view.turned = !!o.turn;
    const { axes, seen, mid } = this.from(o, lens, view.turned), P = o.points.map(seen), free = this.freeFor(pane, P), edge = o.margin * min(free.w, free.h), a = free.w / 2 / f, b = free.h / 2 / f;
    const slide = !lens || sin(o.down) < 0.5 ? [1, 0] : [sin(o.down), cos(o.down)];      // a view from above slides over the ground, one from the side up the wall
    const at = (points, who, whom) => stand({ P: points.map(seen), K: who.map(seen), F: whom && seen(whom), a: a - edge / f, b: b - edge / f, most: o.least ? f / o.least - mid(points) : Infinity, su: slide[0], sf: slide[1], sit: o.sit });
    const to = at(o.points, hero, follow), K = hero.map(seen);
    // Where it stands is where it should, and what is left of the last surprises. When the town gets a storey, or the hero steps, that becomes a surprise of its
    // own and is made up for softly. What moves by itself already (the free part, the direction) isn't: the place stays in the free part while a tray slides in.
    if (!fresh && !(same(last.points, o.points) && same(last.hero, hero) && (last.follow === follow || (last.follow && follow && same([last.follow], [follow]))))) { const was = at(last.points, last.hero, last.follow); for (let i = 0; i < 3; i++) this.off[i] += was.c[i] - to.c[i]; }
    const left = 2 ** (-o.dt / o.half); for (let i = 0; i < 3; i++) this.off[i] = abs(this.off[i]) < 1e-7 ? 0 : this.off[i] * left;
    // whoever may never be lost: it hurries just as much as that takes
    let k = 1; const past = (p, c, i, side, wide) => side * (p[i] - c[i]) + p[3] - wide * (c[2] + p[2]), now = to.c.map((v, i) => v + this.off[i]);
    for (const p of K) for (const [i, wide] of [[0, a], [1, b]]) for (const side of [-1, 1]) { const over = past(p, now, i, side, wide); if (over > 0) { const there = past(p, to.c, i, side, wide); k = min(k, there < 0 ? there / (there - over) : 0); } }
    if (k < 1) for (let i = 0; i < 3; i++) this.off[i] *= k;
    const c = to.c.map((v, i) => v + this.off[i]), deep = mid(o.points); this.last = { size, points: copy(o.points), hero: copy(hero), follow: follow && [...follow] };
    view.k = f / (c[2] + deep); view.far = c[2] + deep; view.part = to.part; view.more = to.more; view.yaw = axes.yaw; view.seen = to.part || this.off.some(Boolean) ? shareOf(o.points, seen, c, a, b) : 1;
    return { c, r: axes.r, u: axes.u, n: axes.n, mid: this.depth(o.points, axes.n) };
  }
  /** The camera's own directions (right, up, in), and how it sees a point of the world. */
  from({ yaw, down }, lens, turned) {
    const w = yaw + (turned ? PI / 2 : 0), s = sin(w), c = cos(w), sd = sin(down), cd = cos(down), r = [c, 0, s], u = [s * sd, cd, -c * sd], n = [s * cd, -sd, -c * cd], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    return { axes: { r, u, n, yaw: w }, seen: (p) => [dot(p, r), dot(p, u), lens ? dot(p, n) : 0, p[3] ?? 0], mid: (points) => (lens ? this.depth(points, n) : 0) };
  }
  depth(points, n) { let lo = Infinity, hi = -Infinity; for (const p of points) { const t = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; lo = min(lo, t); hi = max(hi, t); } return (lo + hi) / 2; }
  /** Tells the pane what shape has to go in, which decides between the room above the thumbs and the room between them. A little more or less changes nothing. */
  freeFor(pane, P) { if (pane.room) { const shape = shapeOf(P); if (!pane.wants || abs(Math.log(shape / pane.wants)) > 0.12) pane.wants = shape; } return pane.free; }
  sizeOf(pane, f, lens, o, turned) { const { seen, mid } = this.from(o, lens, turned), P = o.points.map(seen), { w, h } = pane.room?.(shapeOf(P)) ?? pane.free, a = w / 2 / f, b = h / 2 / f; return f / (max(need(P, 0, a), need(P, 1, b)) + mid(o.points)); }
}
const reach = (P, i) => { let lo = Infinity, hi = -Infinity; for (const p of P) { lo = min(lo, p[i]); hi = max(hi, p[i]); } return hi - lo; }, shapeOf = (P) => max(reach(P, 0), 1e-6) / max(reach(P, 1), 1e-6);
/** How much of the place lies in the free part: spots spread over its two longer sides are asked. */
function shareOf(points, seen, c, a, b) {
  const lo = [0, 1, 2].map((k) => min(...points.map((p) => p[k]))), hi = [0, 1, 2].map((k) => max(...points.map((p) => p[k]))), [i, j, k] = [0, 1, 2].sort((p, q) => hi[q] - lo[q] - (hi[p] - lo[p])), N = 16; let n = 0;
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) { const p = []; p[i] = lo[i] + ((x + 0.5) / N) * (hi[i] - lo[i]); p[j] = lo[j] + ((y + 0.5) / N) * (hi[j] - lo[j]); p[k] = (lo[k] + hi[k]) / 2; const q = seen(p), d = c[2] + q[2]; if (d > 0 && abs(q[0] - c[0]) <= a * d * 1.0001 && abs(q[1] - c[1]) <= b * d * 1.0001) n++; }
  return n / (N * N);
}

// ---- from the glass to the world and back, for any camera of three.js, framed here or not ----
const times = (m, x, y, z) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w, w]; };
/**
 * What a pointer is over: from a place on the view, 0 to 1 each way, to the place on a plane of the world. The plane is { y: 0.9 } for a floor at that height, { z: 3 } or
 * { x: 3 } for a wall, and the answer has the other two: { x, z } on a floor, { x, y } on a wall. A pointer over the sky gets a place far out in that direction.
 */
export function onPlane(camera, u, v, plane = { y: 0 }) {
  camera.updateMatrixWorld(); const m = camera.matrixWorld.elements, p = times(camera.projectionMatrixInverse.elements, u * 2 - 1, 1 - v * 2, 0.5), q = times(m, p[0], p[1], p[2]), lens = camera.isPerspectiveCamera, o = lens ? [m[12], m[13], m[14]] : q, d = lens ? [q[0] - o[0], q[1] - o[1], q[2] - o[2]] : [-m[8], -m[9], -m[10]];
  const [name] = Object.keys(plane), i = 'xyz'.indexOf(name), [j, k] = [0, 1, 2].filter((n) => n !== i), gap = plane[name] - o[i], flat = hypot(d[j], d[k]) || 1e-9, far = (1e3 * (abs(gap) || 1)) / flat; let t = gap / d[i];
  if (!Number.isFinite(t) || (lens && t < 0) || abs(t) > far) t = far;
  return { ['xyz'[j]]: o[j] + d[j] * t, ['xyz'[k]]: o[k] + d[k] * t };
}
/** The other way, for a name over somebody's head: where a place in the world is on the glass, in CSS px. `behind` when it's at the camera's back. */
export function onGlass(camera, pane, { x, y = 0, z = 0 }) {
  camera.updateMatrixWorld(); const e = times(camera.matrixWorldInverse.elements, x, y, z), [px, py] = times(camera.projectionMatrix.elements, e[0], e[1], e[2]);
  return { x: ((px + 1) / 2) * pane.w, y: ((1 - py) / 2) * pane.h, behind: e[2] >= 0 && !!camera.isPerspectiveCamera };
}
