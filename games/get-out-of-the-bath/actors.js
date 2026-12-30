// Those who move: you with the brush, the muck, and Tubb. They only copy what the rules say, and lean, squash and trail.
import { mold, ball, pill, slab, cut, hex } from './clay.js';
import { TOP, LAKE, BOSS, floorAt, noise } from './place.js';
import { TUBB } from './tubb-rules.js';
import { Body, BIPED } from '../../shelf/body.js';

const footing = (x, z, y) => floorAt(x, z, y + 0.35);     // the floor under one foot: steps and rafts too, but not a roof overhead
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, near = (a, b, half, dt) => b + (a - b) * 2 ** (-dt / half);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, out = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
export function merge(THREE, list) { // one mesh out of several, each with its own colour
  const P = [], N = [], C = []; for (const { g: g0, c, m } of list) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, k = g.attributes.color, h = c && hex(c); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (h) C.push(...h); else C.push(k.getX(i), k.getY(i), k.getZ(i)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}

// ================================================================ you
// How you move comes from shelf/body.js; how you look, the brush and the towel are here. Short legs, a big head: 1.84 m with the turban's knot left out.
const BUILD = { ...BIPED, tall: 1.84, leg: 0.337, hips: 0.152, foot: 0.144, ankle: 0.049, stance: 1.05, arm: 0.359, shoulders: 0.283, girth: 0.152, head: 0.326, neck: 0, quick: 3.4 }, WAIST = 0.58, NECK = 1.2;
export function makeHero({ THREE, TSL }, scene, paint) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), skin = '#ffc7a0', white = '#fbfeff', pink = '#ff2f86', dark = '#241433', teal = '#12b5b5';
  const mat = paint.plain('#ffffff', { vertex: true, rough: 0.55, grit: 0.05, muck: false }); mat.emissiveNode = TSL.vertexColor().mul(0.1).add(paint.U.sky ?? TSL.vec3(0.8, 0.95, 1).mul(paint.rim(3)).mul(0.28));
  const root = new THREE.Group(); scene.add(root); const b = new Body(BUILD, { seed: 7, bounce: 1, weight: 0.35, swagger: 0.25 });
  const mesh = (g, parent = root, m = mat) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  // the robe is two pieces, so that the hips can go one way and the shoulders the other; the belt hides the join
  const skirt = mesh(mold(THREE, [ball(white, 0, 0.6, 0, 0.37, 0.12, 1, 0.55, 0.95), pill(white, 0, 0.72, 0, 0, 0.92, 0, 0.29, 0.27, 0.1), ball(pink, 0, 0.87, 0, 0.335, 0.03, 1, 0.24, 1), ball(pink, 0, 0.84, 0.32, 0.12, 0.04, 1.2, 0.8, 0.6)], 0.042).translate(0, -WAIST, 0));
  const chest = mesh(mold(THREE, [pill(white, 0, 0.74, 0, 0, 1.18, 0, 0.285, 0.22, 0.1), pill(teal, -0.12, 1.24, -0.16, 0.0, 0.98, -0.27, 0.035, 0.035, 0.02), pill(teal, 0.12, 1.24, -0.16, 0.0, 0.98, -0.27, 0.035, 0.035, 0.02)], 0.042).translate(0, -NECK, 0));
  const head = new THREE.Group(); root.add(head);
  mesh(mold(THREE, [ball(skin, 0, 0, 0, 0.3, 0.08, 1.05, 0.95, 1), ball(skin, 0.3, -0.02, 0.02, 0.08, 0.04), ball(skin, -0.3, -0.02, 0.02, 0.08, 0.04), ball('#ff9d86', 0, -0.05, -0.31, 0.06, 0.04), ball('#ffa58d', 0.17, -0.1, -0.23, 0.07, 0.05), ball('#ffa58d', -0.17, -0.1, -0.23, 0.07, 0.05), ball(pink, 0, 0.22, 0.03, 0.355, 0.03, 1.02, 0.72, 1.02), pill(pink, -0.24, 0.16, -0.2, 0.26, 0.36, -0.16, 0.1, 0.12, 0.06), pill('#ff5fa2', 0.26, 0.14, -0.18, -0.2, 0.4, -0.12, 0.09, 0.11, 0.05), ball(pink, 0, 0.47, 0.08, 0.18, 0.12), ball('#ff5fa2', 0.02, 0.34, 0.34, 0.12, 0.05)], 0.038), head);
  const eye = new THREE.SphereGeometry(0.055, 12, 10), black = paint.plain(dark, { rough: 0.2, muck: false }), eyes = [-0.12, 0.12].map((x) => { const e = mesh(eye, head, black); e.position.set(x, 0.0, -0.28); e.scale.set(1, 1.5, 0.6); return e; });
  const limb = (c, r1, r2) => { const g = mold(THREE, [pill(c, 0, 0, 0, 0, 1, 0, r1, r2, 0.02)], 0.05); return mesh(g); };
  const arms = [0, 1].map(() => ({ a: limb(white, 0.115, 0.1), b: limb(skin, 0.075, 0.07), h: mesh(new THREE.SphereGeometry(0.1, 12, 10), root, paint.plain(skin, { muck: false, rough: 0.6 })) }));
  const legs = [0, 1].map(() => ({ a: mesh(mold(THREE, [pill(white, 0, 0, 0, 0, 0.4, 0, 0.125, 0.125, 0.02), pill(skin, 0, 0.3, 0, 0, 1, 0, 0.1, 0.09, 0.02)], 0.05)), b: limb(skin, 0.085, 0.07), f: mesh(mold(THREE, [slab(teal, 0, -0.03, -0.05, 0.05, 0.005, 0.12, 0.05, 0.03), pill(skin, 0, 0.05, 0.02, 0, 0.03, -0.13, 0.065, 0.06, 0.03), pill(pink, -0.08, 0.04, -0.07, 0.08, 0.04, -0.07, 0.035, 0.035, 0.02)], 0.03)) }));
  const brush = new THREE.Group(); root.add(brush);
  mesh(mold(THREE, [pill('#f0c987', 0, 0.62, 0, 0, -1.02, 0, 0.055, 0.06, 0.02), ball(pink, 0, 0.66, 0, 0.09, 0.03), pill(teal, 0, -0.92, 0, 0, -1.08, 0, 0.1, 0.13, 0.05), slab(teal, 0, -1.16, 0, 0.42, 0.05, 0.13, 0.07, 0.04)], 0.045), brush);
  const bristle = mesh(mold(THREE, Array.from({ length: 12 }, (_, i) => { const x = ((i % 6) - 2.5) * 0.155, z = i < 6 ? 0.09 : -0.09; return pill(i % 2 ? '#ffffff' : '#ffe98a', x, 0, z, x * 1.14, -0.32, z * 1.35, 0.075, 0.07, 0.03); }), 0.045), brush); bristle.position.y = -1.22;
  // the end of the towel, which trails
  const N = 9, cloth = new THREE.BufferGeometry(), cp = new Float32Array(N * 2 * 3), cc = [], ci = []; for (let i = 0; i < N; i++) { const c = hex(i >= N - 2 ? '#8ff7ef' : i % 2 ? pink : '#ff4a95'); cc.push(...c, ...c); if (i) ci.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  cloth.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cloth.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); cloth.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); cloth.setIndex(ci);
  const tail = mesh(cloth, scene, paint.plain('#ffffff', { vertex: true, rough: 0.8, muck: false, side: THREE.DoubleSide, glow: 0.12 })); tail.frustumCulled = false; const chain = Array.from({ length: N }, () => V(0, 0, 0)), old = chain.map((p) => p.clone());
  const t1 = V(0, 0, 0), t2 = V(0, 0, 0), q1 = new THREE.Quaternion(), M = new THREE.Matrix4(), UP = V(0, 1, 0);
  const S = { grip: V(0.3, 1, -0.1), tip: V(0.2, 0.7, 0.6), wide: V(1, 0, 0), sq: 1, sqv: 0, face: 0, br: 1, brv: 0, seen: false, twist: 0, follow: 1, along: [0.3, -0.12], stun: false, rest: 0 };
  const G = V(0, 0, 0), T = V(0, 0, 0), W = V(0, 0, 0), grip = V(0, 0, 0), tip = V(0, 0, 0), wide = V(0, 0, 0), yy = V(0, 0, 0), zz = V(0, 0, 0), X = V(0, 0, 0);
  const on = (o, p) => { o.position.set(p.x - X.x, p.y - X.y, p.z - X.z); if (p.q) o.quaternion.copy(p.q); }, bone = (o, p, c, d) => { on(o, p); o.scale.y = Math.hypot(d.x - c.x, d.y - c.y, d.z - c.z); };
  // the brush hangs on the shoulders, and the hands hang on the brush: this is worked out in the middle of the body's own frame, once the shoulders are there
  const place = () => { q1.setFromAxisAngle(UP, -S.face).slerp(t3.copy(b.chest.q), S.follow); grip.copy(S.grip).applyQuaternion(q1); grip.x += b.chest.x; grip.y += b.chest.y; grip.z += b.chest.z; tip.copy(S.tip).applyQuaternion(q1); wide.copy(S.wide).applyQuaternion(q1); }, t3 = new THREE.Quaternion();
  const onHip = { x: 0, y: 0, z: 0, hold() { V1.set(-0.37, 0.2, -0.02).applyQuaternion(b.hips.q); this.x = b.hips.x + V1.x; this.y = b.hips.y + V1.y; this.z = b.hips.z + V1.z; } }, V1 = V(0, 0, 0);     // standing about, the free hand goes to the hip
  const hands = [0, 1].map((i) => ({ x: 0, y: 0, z: 0, hold() { place(); this.x = grip.x - tip.x * S.along[i]; this.y = grip.y - tip.y * S.along[i]; this.z = grip.z - tip.z * S.along[i]; } })), want = { x: 0, y: 0, z: 0, face: 0, ground: true, reach: [null, null], bend: { f: 0, r: 0, turn: 0 } };
  const h = {
    root, S, body: b, kick(v) { S.sqv += v; }, bristles(v) { S.brv += v; }, settle() { S.sq = 1; S.sqv = 0; S.br = 1; S.brv = 0; S.seen = false; },
    /** `see` is what your eyes go to, `ride` how fast the raft under you goes. */
    draw(me, x, y, z, t, dt, see, won, ride) {
      root.visible = tail.visible = me.st !== 'gone' && !(me.inv > 0 && me.stun <= 0 && me.st !== 'dash' && me.inv < 1.3 && Math.sin(t * 38) > 0.55); b.landed.length = 0; if (me.st === 'gone') { S.seen = false; return; }
      const sp = Math.hypot(me.vx, me.vz), f = Math.min(1, sp / 9), quick = !S.seen, ds = Math.min(dt, 0.033);
      S.sqv += ((1 - S.sq) * 420 - S.sqv * 22) * ds; S.sq = clamp(S.sq + S.sqv * ds, 0.7, 1.35); S.brv += ((1 - S.br) * 700 - S.brv * 20) * ds; S.br = clamp(S.br + S.brv * ds, 0.3, 1.7);
      if (quick) S.face = me.face; S.face += Math.atan2(Math.sin(me.face - S.face), Math.cos(me.face - S.face)) * (1 - 2 ** (-dt / 0.035));
      // where the brush is, from the shoulders
      let snap = 0.045, turn = 0, follow = 0.6, two = true, lean = 0, crouch = 0, twist = 0;
      if (me.swing) {
        const k = me.swing, p = clamp(me.swingT / (k === 3 ? 0.4 : 0.24), 0, 1), e = out(p * 1.15); let a = k === 1 ? lerp(2.3, -1.9, e) : k === 2 ? lerp(-2.3, 1.9, e) : lerp(1.2, 1.2 - 12.56, smooth(p * 1.05)); if (k === 3) turn = a; const low = -0.18 - 0.25 * Math.sin(p * Math.PI);
        G.set(Math.sin(a) * 0.42, -0.24, -Math.cos(a) * 0.42 - 0.05); T.set(Math.sin(a), low, -Math.cos(a)); W.set(0, 1, 0.12); snap = 0.004; follow = 0; twist = clamp(a * 0.6, -1.1, 1.1); lean = 0.22; crouch = 0.45;
        if (k === 3) { G.set(0, -0.2, -0.45); T.set(0, -0.12, -1); twist = 0; lean = -0.12; crouch = 0.6; }
      } else if (me.st === 'leap') { G.set(0.05, 0.3, -0.35); T.set(0, 0.75, -0.65); W.set(1, 0, 0); snap = 0.012; follow = 0.3; lean = 0.25; }
      else if (me.st === 'slam') { G.set(0, 0.22, -0.16); T.set(0, -1, 0); W.set(1, 0, 0); snap = 0.012; follow = 0; lean = 0.15; }
      else if (me.st === 'dash') { G.set(0.05, -0.36, -0.42); T.set(0, -0.42, -0.9); W.set(1, 0, 0); snap = 0.02; follow = 0; lean = 0.72; crouch = 0.35; }
      else if (me.stun > 0) { G.set(0.35, 0, 0.1); T.set(0.7, 0.8, 0.5); W.set(0, 0, 1); }
      else if (won) { const j = Math.abs(Math.sin(t * 6)); G.set(0.1, 0.55 + j * 0.1, -0.1); T.set(Math.sin(t * 6) * 0.3, 1, 0); W.set(1, 0, 0); follow = 0.4; lean = -0.1; crouch = 0.35 * (1 - j); }
      else if (!me.ground) { if (me.level > 0 && me.vy > 6) { G.set(0, 0.05, -0.2); T.set(0, -1, 0.15); W.set(1, 0, 0); } else { G.set(0.34, 0.15, -0.12); T.set(0.45, 0.75, 0.7); W.set(1, 0, 0.3); } }
      else { G.set(0.3, -0.18, -0.16); T.set(0.2, 0.72, 0.72); W.set(1, 0, 0); two = false; }
      if (quick) { S.grip.copy(G); S.tip.copy(T); S.wide.copy(W); S.follow = follow; } const m = 1 - 2 ** (-dt / snap); S.grip.lerp(G, m); S.tip.lerp(T, m).normalize(); S.wide.lerp(W, m).normalize(); S.follow = lerp(S.follow, follow, m); S.twist = near(S.twist, twist, me.swing ? 0.012 : 0.07, dt);
      S.along[0] = near(S.along[0], me.st === 'slam' || !me.ground ? 0.32 : 0.3, 0.05, dt); S.along[1] = near(S.along[1], me.st === 'slam' || !me.ground ? 0.05 : -0.12, 0.05, dt);
      // the body
      if (quick) b.place(x, y, z, S.face, footing); S.seen = true; if (me.stun > 0 && !S.stun) b.hit(me.vx, me.vz, 1.4); S.stun = me.stun > 0;
      Object.assign(want, { x, y, z, face: S.face, ground: !!me.ground, vy: me.vy, look: see, ride, crouch, stance: me.swing ? 1.9 : 1, tuck: me.st === 'slam' ? 1 : 0, glide: me.st === 'dash' ? -0.75 : null }); S.rest = me.ground && sp < 0.4 ? S.rest + dt : 0; want.reach[0] = two ? hands[0] : S.rest > 0.35 ? onHip : null; want.reach[1] = hands[1]; want.bend.f = lean; want.bend.turn = S.twist;
      b.step(dt, want, footing); X.set(x, y, z); if (!(dt > 0) || quick) place();
      root.position.copy(X); root.rotation.set(0, -(me.swing === 3 ? turn : 0), 0); const sq = 1 + (S.sq - 1) * 0.75, wd = 1 / Math.sqrt(sq); root.scale.set(wd, sq, wd);
      on(skirt, b.hips); on(chest, b.chest); on(head, b.head); if (b.eyes) eyes.forEach((e, i) => { e.position.x = (i ? 0.12 : -0.12) + b.eyes.x * 0.035; e.position.y = b.eyes.y * 0.05; e.scale.y = 1.5 * Math.max(0.12, b.eyes.open); });
      wide.addScaledVector(tip, -wide.dot(tip)).normalize(); yy.copy(tip).negate(); zz.crossVectors(wide, yy); M.makeBasis(wide, yy, zz); brush.quaternion.setFromRotationMatrix(M); on(brush, grip); bristle.scale.set(1 + (1 - S.br) * 0.5, S.br, 1 + (1 - S.br) * 0.7);
      arms.forEach((a, i) => { const p = b.arms[i]; bone(a.a, p.upper, p.shoulder, p.elbow); bone(a.b, p.fore, p.elbow, p.hand); on(a.h, p.hand); }); legs.forEach((l, i) => { const p = b.legs[i]; bone(l.a, p.thigh, p.hip, p.knee); bone(l.b, p.shin, p.knee, p.ankle); on(l.f, p.foot); });
      // the towel
      head.updateWorldMatrix(true, false); t1.set(0.02, 0.33, 0.4).applyMatrix4(head.matrixWorld); if (quick) chain.forEach((p, i) => { p.copy(t1); p.y -= i * 0.1; p.z += Math.cos(S.face) * i * 0.05; old[i].copy(p); });
      for (let i = 1; i < N; i++) { const p = chain[i], o = old[i]; t2.subVectors(p, o).multiplyScalar(0.9); o.copy(p); p.add(t2); p.y -= 5.5 * ds * ds * 2; p.x += Math.sin(t * 7 + i * 0.9) * 0.0022 * (1 + f * 2) * i * 0.4; } chain[0].copy(t1);
      for (let r = 0; r < 4; r++) for (let i = 1; i < N; i++) { t2.subVectors(chain[i], chain[i - 1]); const l = t2.length() || 1; chain[i].copy(chain[i - 1]).addScaledVector(t2, 0.165 / l); }
      const c = Math.cos(S.face), s = Math.sin(S.face), nn = cloth.attributes.normal.array; chain.forEach((p, i) => { const w = 0.06 + Math.min(1, i / 3) * 0.13, o = i * 6; cp[o] = p.x - c * w; cp[o + 1] = p.y; cp[o + 2] = p.z - s * w; cp[o + 3] = p.x + c * w; cp[o + 4] = p.y; cp[o + 5] = p.z + s * w; for (let k = 0; k < 2; k++) { nn[o + k * 3] = -s * 0.7; nn[o + k * 3 + 1] = 0.7; nn[o + k * 3 + 2] = c * 0.7; } }); cloth.attributes.position.needsUpdate = true; cloth.attributes.normal.needsUpdate = true;
    },
    /** The end of the brush, for a trail. */
    end(v) { brush.updateWorldMatrix(true, false); return v.set(0, -1.35, 0).applyMatrix4(brush.matrixWorld); },
  };
  return h;
}

// ================================================================ the muck
export function makeFoes({ THREE, TSL }, scene, paint) {
  const at = (x, y, z, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)), round = new THREE.SphereGeometry(1, 14, 11);
  const eyes = (x, y, z, r, tilt = 0) => [-1, 1].flatMap((s) => [{ g: round, c: '#ffffff', m: at(s * x, y, z, r, r * 1.2, r * 0.6) }, { g: round, c: '#120818', m: at(s * (x - r * 0.18), y - r * 0.1 + tilt, z - r * 0.42, r * 0.48, r * 0.66, r * 0.4) }]);
  const D = '#2b1a38', D2 = '#3b2550', L = '#57386f';
  const pail = (m) => [{ g: new THREE.LatheGeometry([[0, 0.05], [0.33, 0.05], [0.36, 0], [0.47, 0.72], [0.5, 0.76], [0.44, 0.74], [0.32, 0.12], [0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 20), c: '#f7fbff', m }, { g: new THREE.TorusGeometry(0.42, 0.045, 8, 22).rotateX(Math.PI / 2).translate(0, 0.3, 0), c: '#ff3f8e', m }, { g: new THREE.TorusGeometry(0.47, 0.045, 8, 22).rotateX(Math.PI / 2).translate(0, 0.6, 0), c: '#ff3f8e', m }];
  const geo = {
    m: merge(THREE, [{ g: mold(THREE, [ball(D, 0, 0.55, 0, 0.56, 0.2, 1.05, 0.95, 1), ball(D2, 0, 1.02, 0.08, 0.24, 0.25), pill(D2, 0, 1.1, 0.1, 0.1, 1.46, 0.3, 0.12, 0.04, 0.1), ball(L, 0.42, 0.32, 0.1, 0.2, 0.15), ball(L, -0.46, 0.4, 0.05, 0.17, 0.15), pill(D, 0.24, 0.3, 0, 0.27, 0.06, -0.1, 0.16, 0.15, 0.08), pill(D, -0.24, 0.3, 0, -0.27, 0.06, -0.1, 0.16, 0.15, 0.08), cut({ ...ball('#ff5a78', 0, 0.42, -0.62, 0.2, 0.05, 1.5, 0.7, 1), paint: true })], 0.075) }, ...eyes(0.2, 0.78, -0.46, 0.19)]),
    s: merge(THREE, [{ g: mold(THREE, [ball(D2, 0, 0.62, 0.05, 0.72, 0.25, 1.05, 0.9, 1.05), pill(D2, 0, 1, -0.05, 0, 1.62, -0.42, 0.34, 0.27, 0.2), ball(L, 0, 1.68, -0.46, 0.36, 0.08, 1, 0.8, 1), cut({ ...ball('#d9f03a', 0, 1.86, -0.6, 0.24, 0.05), paint: true }), ball('#a5c21f', 0.5, 0.75, 0.3, 0.14, 0.06), ball('#a5c21f', -0.42, 0.95, 0.38, 0.12, 0.06), ball('#a5c21f', 0.15, 0.5, 0.72, 0.15, 0.06), pill(D, 0.4, 0.3, 0, 0.55, 0.05, -0.1, 0.2, 0.18, 0.1), pill(D, -0.4, 0.3, 0, -0.55, 0.05, -0.1, 0.2, 0.18, 0.1)], 0.085) }, ...eyes(0.24, 1.05, -0.62, 0.19)]),
    c: merge(THREE, [{ g: mold(THREE, [ball(D, 0, 1.55, 0.1, 1.35, 0.4, 1.12, 1, 1), ball(D2, 0, 2.5, -0.25, 0.72, 0.4), pill(D2, 1.35, 1.9, -0.1, 1.85, 0.75, -0.55, 0.5, 0.42, 0.3), pill(D2, -1.35, 1.9, -0.1, -1.85, 0.75, -0.55, 0.5, 0.42, 0.3), ball(L, 1.9, 0.55, -0.65, 0.56, 0.2), ball(L, -1.9, 0.55, -0.65, 0.56, 0.2), pill(D, 0.6, 0.7, 0, 0.68, 0.2, -0.1, 0.48, 0.44, 0.2), pill(D, -0.6, 0.7, 0, -0.68, 0.2, -0.1, 0.48, 0.44, 0.2), slab('#8fa3ad', 0, 2.05, 1.05, 0.7, 0.55, 0.12, 0.12, 0.05), slab('#a9bcc4', 0.85, 2.55, 0.55, 0.4, 0.3, 0.12, 0.12, 0.05), slab('#7d919c', -0.85, 2.6, 0.5, 0.38, 0.34, 0.12, 0.12, 0.05), slab('#a9bcc4', 0, 3.05, 0, 0.42, 0.12, 0.35, 0.12, 0.05), cut({ ...ball('#ff5a78', 0, 2.08, -1.14, 0.3, 0.05, 1.7, 0.6, 1), paint: true })], 0.13) }, ...eyes(0.3, 2.62, -0.88, 0.2)]),
    h: merge(THREE, [{ g: mold(THREE, [ball(D, 0, 0.55, 0, 0.58, 0.2, 1.05, 0.92, 1), ball(L, 0.44, 0.32, 0.1, 0.2, 0.15), ball(L, -0.47, 0.36, 0.05, 0.18, 0.15), pill(D, 0.26, 0.3, 0, 0.3, 0.06, -0.1, 0.18, 0.17, 0.08), pill(D, -0.26, 0.3, 0, -0.3, 0.06, -0.1, 0.18, 0.17, 0.08), cut({ ...ball('#ff5a78', 0, 0.28, -0.62, 0.15, 0.05, 1.7, 0.5, 1), paint: true })], 0.075) }, ...eyes(0.21, 0.56, -0.52, 0.19), ...pail(at(0, 1.66, 0.04, 1.34, 1.3, 1.34).multiply(new THREE.Matrix4().makeRotationX(Math.PI)))]),
    f: merge(THREE, [{ g: mold(THREE, [ball(D, 0, 0.6, 0, 0.5, 0.2, 1.08, 0.95, 1), pill(D2, 0, 1, 0.06, 0.06, 1.26, 0.2, 0.1, 0.04, 0.1), pill(L, 0.42, 0.62, 0, 0.72, 0.78, 0.05, 0.14, 0.05, 0.1), pill(L, -0.42, 0.62, 0, -0.72, 0.78, 0.05, 0.14, 0.05, 0.1), pill(D2, 0.18, 0.18, 0, 0.22, 0.0, 0.08, 0.11, 0.08, 0.08), pill(D2, -0.18, 0.18, 0, -0.22, 0.0, 0.08, 0.11, 0.08, 0.08), cut({ ...ball('#ff5a78', 0, 0.42, -0.52, 0.12, 0.04, 1, 1, 1), paint: true })], 0.07) }, ...eyes(0.2, 0.74, -0.42, 0.2)]),
    b: merge(THREE, [{ g: new THREE.LatheGeometry([[0, 0.05], [0.33, 0.05], [0.36, 0], [0.47, 0.72], [0.5, 0.76], [0.44, 0.74], [0.32, 0.12], [0, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 20), c: '#f7fbff' }, { g: new THREE.TorusGeometry(0.42, 0.045, 8, 22).rotateX(Math.PI / 2).translate(0, 0.3, 0), c: '#ff3f8e' }, { g: new THREE.TorusGeometry(0.47, 0.045, 8, 22).rotateX(Math.PI / 2).translate(0, 0.6, 0), c: '#ff3f8e' }]),
  };
  const gloss = paint.plain('#ffffff', { vertex: true, rough: 0.24, grit: 0.12, muck: false }); gloss.emissiveNode = TSL.vertexColor().mul(0.12).add(TSL.vec3(0.62, 0.45, 0.95).mul(paint.rim(2.4)).mul(0.6)); gloss.side = THREE.DoubleSide;
  const most = 48, inst = Object.fromEntries(Object.entries(geo).map(([k, g]) => { const m = new THREE.InstancedMesh(g, gloss, most); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); return [k, m]; })); paint.seeThrough(gloss, 0.42);
  const film = new THREE.MeshStandardNodeMaterial({ roughness: 0.05, transparent: true, depthWrite: false }), sheen = paint.rim(1.9); film.colorNode = TSL.mix(TSL.vec3(1, 0.55, 0.85), TSL.vec3(0.4, 1, 0.95), TSL.sin(TSL.positionLocal.y.mul(4).add(paint.U.t.mul(1.5))).mul(0.5).add(0.5)); film.emissiveNode = film.colorNode.mul(sheen).mul(0.8).add(TSL.smoothstep(0.93, 0.97, TSL.dot(TSL.normalLocal, TSL.vec3(-0.5, 0.72, 0.48))).mul(1.2)); film.opacityNode = sheen.mul(0.8).add(0.16).add(TSL.smoothstep(0.93, 0.97, TSL.dot(TSL.normalLocal, TSL.vec3(-0.5, 0.72, 0.48))).mul(0.7)).min(1);
  const skins = new THREE.InstancedMesh(new THREE.SphereGeometry(1.08, 24, 18), film, 16); skins.frustumCulled = false; skins.count = 0; skins.renderOrder = 6; scene.add(skins); const plainC = new THREE.Color(1, 1, 1), flashC = new THREE.Color(30, 34, 30), softC = new THREE.Color(5, 6, 5);
  const lump = merge(THREE, [{ g: mold(THREE, [ball(D, 0, 0, 0, 0.42, 0.2), ball(L, 0.2, 0.2, 0.1, 0.2, 0.15), ball(D2, -0.22, -0.1, -0.2, 0.22, 0.15), ball('#a5c21f', 0.05, -0.2, 0.3, 0.14, 0.06)], 0.085) }]), lumps = new THREE.InstancedMesh(lump, gloss, 40); lumps.frustumCulled = false; lumps.castShadow = true; scene.add(lumps);
  const o = new THREE.Object3D(), memo = new Map();
  return {
    inst, clear() { memo.clear(); },
    draw(w, get, t, dt) {
      const n = { m: 0, h: 0, f: 0, s: 0, c: 0, b: 0 }; let bubbles = 0;
      for (const f of w.foes) {
        const i = n[f.k]++; if (i >= most) continue; const p = get(f), e = memo.get(f.id) ?? memo.set(f.id, { sq: 1, v: 0, ph: f.id * 1.7, st: '' }).get(f.id); if (e.st !== f.st) { if (f.st === 'wind') e.v = -3; if (f.st === 'leap') e.v = 7; if (f.st === 'rest' || f.st === 'daze') e.v = -7; if (f.st === 'charge') e.v = 5; if (f.st === 'ball') { e.fl = 0.09; e.sq = 0.62; e.v = 0; } e.st = f.st; } if (f.hit > 0.22) e.fl = 0.07; e.fl = Math.max(0, (e.fl ?? 0) - dt); if (f.hit > 0.2) e.v = -5;
        e.v += ((1 - e.sq) * 260 - e.v * 14) * Math.min(dt, 0.033); e.sq = clamp(e.sq + e.v * Math.min(dt, 0.033), 0.5, 1.6); const run = f.st === 'run' && f.k !== 'b'; if (run) e.ph += dt * (f.k === 'c' ? 7 : 15);
        let y = p[1], sq = e.sq, tx = 0, tz = 0; if (run) { y += Math.abs(Math.sin(e.ph)) * (f.k === 'c' ? 0.12 : 0.2); tz = Math.sin(e.ph) * 0.13; } if (f.st === 'rise') sq *= clamp(f.t / 0.4, 0.05, 1) * (1 + 0.25 * Math.sin(Math.min(1, f.t / 0.5) * Math.PI)); if (f.st === 'wind') { sq *= 1 - 0.22 * smooth(f.t * 3); tx = 0.18; tz = Math.sin(t * 40) * 0.05; } if (f.k === 'h' && (f.st === 'wind' || f.st === 'charge')) { tx = f.st === 'wind' ? -0.3 * smooth(f.t * 3) : 0.5; if (f.st === 'charge') y += Math.abs(Math.sin(t * 30)) * 0.12; } if (f.k === 'f') { tz = Math.sin(t * 2.2 + e.ph) * 0.16; if (f.st === 'wind') y += Math.sin(t * 46) * 0.05; } if (f.st === 'daze') { tz = Math.sin(t * 9) * 0.22; tx = Math.cos(t * 9) * 0.12; }
        o.rotation.order = 'YXZ'; o.rotation.set(-tx, -f.face, tz); o.position.set(p[0], y, p[2]); const wd = 1 / Math.sqrt(Math.max(0.3, sq)); o.scale.set(wd, sq, wd);
        if (f.st === 'ball') { const sp = Math.hypot(f.vx, f.vz), a = Math.atan2(f.vx, -f.vz), mid = f.k === 'c' ? 1.5 : f.k === 'h' ? 0.8 : f.k === 'b' ? 0.4 : 0.6; o.rotation.set(-f.t * (f.k === 'c' ? 12 : 22), -a, 0); const held = w.stop > 0, c = 0.9; if (held) { p[0] += Math.sin(t * 95) * 0.09; p[2] += Math.cos(t * 87) * 0.09; } o.scale.set(c * (held ? 1.25 : 1), c * (held ? 1.25 : 1), c * (held ? 0.6 : 1 + sp * 0.012)); o.updateMatrix(); const off = new THREE.Vector3(0, -mid, 0).applyQuaternion(o.quaternion); o.position.set(p[0] + off.x, y + mid + off.y, p[2] + off.z); }
        o.updateMatrix(); inst[f.k].setMatrixAt(i, o.matrix); inst[f.k].setColorAt(i, e.fl > 0 && this.flash !== false ? (f.k === 'c' ? softC : flashC) : plainC);
        if (f.k === 'f' && f.st !== 'ball' && bubbles < 16) { const g = 1 + Math.sin(t * 3 + e.ph) * 0.035; o.rotation.set(0, 0, 0); o.position.set(p[0], y + 0.62, p[2]); o.scale.set(g, 2 - g, g); if (f.st === 'rise') o.scale.multiplyScalar(clamp(f.t / 0.4, 0.05, 1)); o.updateMatrix(); skins.setMatrixAt(bubbles++, o.matrix); }
      }
      for (const k in inst) { inst[k].count = Math.min(most, n[k]); inst[k].instanceMatrix.needsUpdate = true; inst[k].instanceColor.needsUpdate = true; }
      skins.count = bubbles; skins.instanceMatrix.needsUpdate = true;
      let i = 0; for (const p of w.shots) { if (i >= 40) break; const q = get(p); o.position.set(q[0], q[1], q[2]); const big = p.k === 'roll' ? 2.6 : p.big ? 1.9 : 1.1; o.rotation.set(-(p.t ?? 0) * 9, 0, p.k === 'roll' ? 0 : t * 7); o.scale.setScalar(big); o.updateMatrix(); lumps.setMatrixAt(i++, o.matrix); } lumps.count = i; lumps.instanceMatrix.needsUpdate = true;
      if (memo.size > 200) { const live = new Set(w.foes.map((f) => f.id)); for (const k of memo.keys()) if (!live.has(k)) memo.delete(k); }
    },
  };
}

// ================================================================ Tubb
export function makeTubb({ THREE, TSL }, scene, paint) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), skin = '#ff8f7c', hot = '#ff5668', pale = '#ffb39b', foamC = '#ffffff';
  const mat = paint.plain('#ffffff', { vertex: true, rough: 0.42, grit: 0.08, muck: false }); mat.emissiveNode = TSL.vertexColor().mul(TSL.mix(TSL.float(0.02), TSL.float(0.16), paint.U.night)).add(TSL.vec3(0.35, 0.95, 1).mul(paint.rim(3.2)).mul(TSL.mix(TSL.float(0.1), TSL.float(0.4), paint.U.night)));
  const root = new THREE.Group(); scene.add(root); const mesh = (g, parent = root, m = mat) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o; };
  const chest = new THREE.Group(); root.add(chest);
  mesh(mold(THREE, [ball(skin, 0, 3, -3, 13, 5, 1.05, 1, 0.9), ball(skin, 12, 7.5, -3, 6.6, 5), ball(skin, -12, 7.5, -3, 6.6, 5), ball(pale, 0, -3, 4, 12.5, 4), ball(pale, 5.6, 7, 6, 5.6, 2.5), ball(pale, -5.6, 7, 6, 5.6, 2.5), ball(hot, 6.6, 5.6, 11.2, 1.0, 0.8), ball(hot, -6.6, 5.6, 11.2, 1.0, 0.8), pill(skin, 0, 10, -2, 0, 17, 0, 6, 5.5, 4)], 1.15), chest);
  const head = new THREE.Group(); root.add(head);
  mesh(mold(THREE, [ball(skin, 0, 0.5, 0, 8, 2, 1.04, 1.12, 1), ball(pale, 4.6, -3.2, 3.6, 3.9, 2.4), ball(pale, -4.6, -3.2, 3.6, 3.9, 2.4), ball(pale, 0, -6.2, 2.8, 4.8, 2.4), ball(hot, 0, -0.9, 8.6, 2.7, 1.1, 1.12, 0.95, 1), ball(hot, 1.9, -1.6, 8, 1.35, 0.6), ball(hot, -1.9, -1.6, 8, 1.35, 0.6), ball(hot, 5.8, -1.9, 5.4, 1.9, 1.6), ball(hot, -5.8, -1.9, 5.4, 1.9, 1.6), ball(hot, 8.7, 0, -0.6, 2.3, 0.9, 0.6, 1.1, 0.9), ball(hot, -8.7, 0, -0.6, 2.3, 0.9, 0.6, 1.1, 0.9), pill(skin, -4.8, 4.1, 6.2, 4.8, 4.1, 6.2, 1.3, 1.3, 1.4), cut({ ...ball('#5a0f2c', 0, -4.9, 8.4, 2.1, 0.6, 1.6, 0.42, 1), paint: true }), pill('#ffffff', 7.6, 3, -2.6, 8.3, 0.4, -3.6, 1.2, 1.0, 0.6), pill('#ffffff', -7.6, 3, -2.6, -8.3, 0.4, -3.6, 1.2, 1.0, 0.6)], 0.62), head);
  mesh(mold(THREE, [slab('#ffffff', 0, 9.4, -0.6, 5, 0.5, 3.6, 0.8, 0.4), slab('#18c9c4', 0, 10.5, -0.6, 5, 0.35, 3.6, 0.6, 0.3), slab('#ffffff', 0, 11.7, -0.6, 4.9, 0.4, 3.5, 0.7, 0.3), pill('#ffffff', 5.4, 9.6, 1, 6.6, 6.8, 2, 0.9, 0.7, 0.5)], 0.5), head);
  const foamMat = paint.plain('#ffffff', { rough: 0.7, grit: 0.1, muck: false }); foamMat.emissiveNode = TSL.mix(TSL.vec3(0.05, 0.08, 0.1), TSL.vec3(0.16, 0.42, 0.46), paint.U.night);
  mesh(mold(THREE, [[0, -9.6, 4.6, 3], [3, -8.4, 5.4, 2.5], [-3, -8.4, 5.4, 2.5], [5.6, -6.4, 4.9, 2.2], [-5.6, -6.4, 4.9, 2.2], [0, -11.8, 4.4, 2.2], [1.6, -7.6, 7, 1.7], [-1.8, -7.6, 7, 1.7], [7.3, -4.2, 3.2, 1.7], [-7.3, -4.2, 3.2, 1.7], [2, -12.6, 5, 1.3]].map(([x, y, z, r]) => ball('#ffffff', x, y, z, r, 0.5)), 0.5), head, foamMat);
  const eyeW = paint.plain('#ffffff', { rough: 0.12, grit: 0, muck: false }); eyeW.emissiveNode = TSL.vec3(0.35, 0.4, 0.42); const ink = paint.plain('#1a0d2c', { rough: 0.1, muck: false }), lidM = paint.plain('#ff7d70', { rough: 0.45, muck: false }), brow = paint.plain('#ffffff', { rough: 0.8, muck: false });
  const face = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 3.2, 1.9, 6.6); head.add(g); const w = mesh(new THREE.SphereGeometry(1.75, 24, 18), g, eyeW), p = mesh(new THREE.SphereGeometry(0.85, 18, 14), g, ink), lid = mesh(new THREE.SphereGeometry(1.9, 24, 12, 0, 6.283, 0, Math.PI / 2), g, lidM), b = mesh(mold(THREE, [pill('#ffffff', -1.9, 0, 0, 1.9, 0, 0, 0.55, 0.75, 0.2)], 0.28), g, brow); b.position.set(0, 2.7, 1); return { g, w, p, lid, b, s }; });
  const mouth = mesh(new THREE.SphereGeometry(1, 24, 16), head, paint.plain('#5a0f2c', { rough: 0.3, muck: false })), tongue = mesh(new THREE.SphereGeometry(1, 18, 12), head, paint.plain('#ff4f7c', { rough: 0.3, muck: false })); const tooth = [-0.8, 0.8].map((x) => { const o = mesh(new THREE.SphereGeometry(0.62, 12, 10), head, eyeW); o.position.x = x; return o; });
  const stars = Array.from({ length: 5 }, () => mesh(new THREE.OctahedronGeometry(0.9), root, paint.plain('#ffd91a', { glow: 0.8, muck: false })));
  const arm = (r1, r2) => mold(THREE, [pill(skin, 0, 0, 0, 0, 1, 0, r1, r2, 0.1)], 0.6), limb = (r1, r2) => { const g = new THREE.CylinderGeometry(r2, r1, 1, 26, 6).translate(0, 0.5, 0), c = []; const h = hex(skin); for (let i = 0; i < g.attributes.position.count; i++) c.push(...h); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }; void arm;
  const joint = new THREE.SphereGeometry(1, 26, 18); { const c = [], h = hex(skin); for (let i = 0; i < joint.attributes.position.count; i++) c.push(...h); joint.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  const handG = mold(THREE, [slab(skin, 0, 0.35, 0.2, 1.75, 0.35, 1.7, 0.75, 0.6), ...[-1.75, -0.6, 0.6, 1.75].flatMap((x, i) => { const l = [2.5, 3.1, 3, 2.3][i]; return [pill(skin, x, 0.35, 1.7, x * 1.22, 0.2, 1.9 + l, 0.72, 0.62, 0.35), ball(hot, x * 1.05, 0.85, 1.95, 0.66, 0.5), ball('#ffd2c4', x * 1.23, 0.62, 2.1 + l, 0.42, 0.12, 1, 0.45, 1.2)]; }), pill(skin, 1.7, 0.2, -0.6, 3.6, 0.1, 1.2, 0.85, 0.7, 0.5), pill(skin, 0, 0.5, -1.4, 0, 0.9, -3.2, 1.9, 1.9, 0.8)], 0.36);
  const hands = [-1, 1].map((s) => { const h = mesh(handG); return { s, h, a: mesh(limb(4.3, 3.2)), b: mesh(limb(2.0, 3.0)), e: mesh(joint), sh: mesh(joint), at: V(s * 24, 2, 8), up: 0 }; });
  const knees = [-1, 1].map((s) => { const k = mesh(mold(THREE, [ball(skin, 0, 0, 0, 5, 2, 1, 1.15, 1), ball(hot, 0, 2.6, 1.6, 2.6, 1.5)], 0.75)); k.position.set(s * 10.5, -1.5, 13); return k; });
  // foam all round him
  const fl = Array.from({ length: 110 }, (_, i) => { const a = i * 2.399, r = 15 + (i % 9) * 1.5 + Math.sin(i * 7) * 2; return { x: Math.sin(a) * r * 1.15, z: Math.cos(a) * r * 0.95 + 1, r: 1 + ((i * 37) % 10) * 0.16, p: i }; }), foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), foamMat, fl.length); foam.frustumCulled = false; foam.receiveShadow = true; root.add(foam);
  // seen from far off, the top of the mountain comes with him: a bowl of rock with his bath running over its edge
  const peakG = new THREE.LatheGeometry([[17, -9], [25, -2], [29, 1.5], [33, -1], [40, -9], [52, -19], [70, -30], [96, -42]].map(([r, y]) => new THREE.Vector2(r, y)), 72); { const p = peakG.attributes.position, c = [], A = hex('#6f6a8e'), B = hex('#b9a3c4'), G = hex('#59a868'), Y = hex('#eac83f'), W2 = hex('#bff6f2'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), r = Math.hypot(x, z), n = noise(a * 5 + 3, r * 0.09) * 0.6 + noise(a * 13, r * 0.2) * 0.4, front = Math.max(0, 1 - Math.abs(a) / 0.9), k = r > 20 ? 1 : 0; p.setXYZ(i, x * (1 + n * 0.09 * k), y + n * 7 * k * (1 - front * 0.8) - front * 2.5 * k, z * (1 + n * 0.09 * k)); const fall = [-0.32, 0.12, 0.5].some((q) => Math.abs(a - q) < 0.055) && r > 24; const t2 = Math.max(0, Math.min(1, (r - 45) / 30)), q = fall ? W2 : [0, 1, 2].map((j) => { const rock = A[j] + (B[j] - A[j]) * (n * 0.5 + 0.5), low = (n > 0 ? G[j] : Y[j]); return rock + (low - rock) * t2; }); c.push(...q); } peakG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); peakG.computeVertexNormals(); }
  const peak = mesh(peakG, root, paint.plain('#ffffff', { vertex: true, rough: 0.85, grit: 0.3, muck: false, side: THREE.DoubleSide })); peak.castShadow = false;
  // what he puts on when he gets out
  const wrap = mesh(new THREE.LatheGeometry([[14.6, 2.4], [15.6, 1.8], [15.4, -2], [16, -9], [17, -17], [16.6, -19]].map(([r, y]) => new THREE.Vector2(r, y)), 56), root, (() => { const m = paint.plain('#ffffff', { rough: 0.9, grit: 0.12, muck: false, side: THREE.DoubleSide }), y = TSL.positionGeometry.y, band = (a, b) => TSL.smoothstep(a, a + 0.15, y).mul(TSL.smoothstep(b, b - 0.15, y)); m.colorNode = TSL.mix(TSL.mix(TSL.vec3(0.95, 0.98, 1), TSL.color('#18c9c4'), band(-9, -6.4)), TSL.color('#ff3f8e'), band(-12.6, -10.6)); return m; })()); wrap.position.z = 2.5; wrap.scale.z = 0.95; { const p = wrap.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + Math.sin(a * 11) * 0.018 * Math.max(0, (2 - p.getY(i)) / 10); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } wrap.geometry.computeVertexNormals(); }
  const lamp = new THREE.PointLight('#5ffff0', 0, 90, 1.4); lamp.position.set(0, 3, 26); root.add(lamp);
  const o = new THREE.Object3D(), up = V(0, 1, 0), a1 = V(0, 0, 0), a2 = V(0, 0, 0), a3 = V(0, 0, 0), a4 = V(0, 0, 0), bone = (m, a, b) => { a4.subVectors(b, a); const l = a4.length(); m.position.copy(a); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(up, a4.multiplyScalar(1 / l)); };
  const S = { hx: 0, hy: 22.5, hz: 1, pitch: 0, roll: 0, lean: 0, open: 0.3, ow: 0, blink: 0, eyes: 0, rise: 0, x: 0, z: 0, scale: 1 };
  return {
    root, S, ow(v = 1) { S.ow = Math.max(S.ow, v); }, settle() { S.fast = true; },
    /** w: the world or null; where you are; how he sings when you're far off */
    draw(w, x, y, z, t, dt, dist, sing) {
      const b = w?.boss, st = b?.st, k = S.fast ? 1 : dt; S.fast = false;
      // far off he looks bigger than he is, or nobody would see him
      const big = 1 + 1.9 * smooth((dist - 95) / 300); S.scale = big; const won = st === 'out' ? smooth(b.t / 3.4) : 0;
      root.scale.setScalar(big); root.position.set(0, LAKE.y + (big - 1) * 13 + won * 15, TUBB.z - (big - 1) * 14 + 0); S.ow = Math.max(0, S.ow - dt * 2.2);
      const flop = st === 'flop' ? smooth(b.t / 0.35) : 0, diz = st === 'dizzy' ? 1 : 0, attack = ['aim', 'fall', 'down', 'warn', 'sweep', 'spent', 'throw'].includes(st) ? 1 : 0, roar = st === 'roar' || st === 'wake' ? 1 : 0;
      S.lean = near(S.lean, attack * 0.75 + flop * 1, 0.14, k);
      const bob = Math.sin(t * 1.3) * 0.5, px = b ? clamp(x * 0.35, -6, 6) : 0; S.x = near(S.x, px * (1 - flop), 0.3, k);
      const want = flop ? [0, TOP + 3.3 - LAKE.y, BOSS.z - 14.2 - 8.6 - TUBB.z] : [S.x + (diz ? Math.sin(t * 5) * 3 : 0), 21.5 + bob - S.lean * 2.5 + roar * 2 - S.ow * 1.5, 2 + S.lean * 9 - S.ow * 3]; const hf = flop ? 0.05 : 0.09;
      S.hx = near(S.hx, want[0], hf, k); S.hy = near(S.hy, want[1], hf, k); S.hz = near(S.hz, want[2], hf, k); S.pitch = near(S.pitch, flop ? -0.05 : roar ? -0.28 : b ? 0.18 + S.lean * 0.12 - S.ow * 0.35 : -0.06, 0.09, k); S.roll = near(S.roll, (diz ? Math.sin(t * 5 + 1) * 0.35 : 0) + (sing ? Math.sin(t * 1.55) * 0.13 : 0) + (S.ow ? Math.sin(t * 34) * 0.12 * S.ow : 0), 0.08, k);
      head.position.set(S.hx, S.hy, S.hz); head.rotation.set(S.pitch, b && !flop ? clamp(x / 60, -0.3, 0.3) : sing ? Math.sin(t * 0.5) * 0.2 : 0, S.roll); chest.position.set(S.hx * 0.5, bob * 0.5 - flop * 6, S.lean * 5 + flop * 8); chest.rotation.x = S.lean * 0.16 + flop * 0.3; chest.scale.setScalar(1 + Math.sin(t * 1.3) * 0.012);
      // face
      const open = flop ? 0.35 + 0.15 * Math.sin(t * 6) : roar ? 1.35 : st === 'throw' ? 0.9 : S.ow > 0.1 ? 1.1 : sing ? 0.35 + 0.45 * Math.max(0, Math.sin(t * 3.1)) : st === 'out' ? 0.3 : attack ? 0.55 : 0.22; S.open = near(S.open, open, 0.05, k); mouth.position.set(0, -4.9 - S.open * 0.5, 7.5); mouth.scale.set(2.5 - S.open * 0.3, 0.5 + S.open * 1.35, 1.6); tongue.position.set(0, -5.3 - S.open * 1.2, 7.9); tongue.scale.set(1.6, 0.35 + S.open * 0.45, 1.3); tooth.forEach((q) => { q.position.set(q.position.x, -4.4 + S.open * 0.35, 8.7); q.scale.setScalar(S.open > 0.3 ? 1 : 0.01); });
      S.blink = ((t + 2) % 3.7) < 0.14 ? 1 : 0; for (const e of face) { const cross = flop || diz, lx = cross ? Math.cos(t * 9 + e.s) * 0.7 : clamp((x - (root.position.x + S.hx * big)) / 26, -0.8, 0.8), ly = cross ? Math.sin(t * 9 + e.s) * 0.7 : b ? -0.55 : sing ? 0.1 : -0.3; e.p.position.set(lx, ly, 1.15); const shut = sing && !b ? 0.7 : S.blink || (S.ow > 0.4 && !flop) ? 1 : flop ? -0.4 : b ? 0.3 : 0.4; e.lid.rotation.x = lerp(-0.95, 0.75, shut); e.b.position.y = 2.7 + (roar || S.ow ? 0.9 : 0) + (diz || flop ? 0.7 : 0); e.b.rotation.z = e.s * (b && !flop && !diz && !S.ow ? -0.42 : 0.2); }
      stars.forEach((q, i) => { q.visible = !!(flop || diz); const a = t * 3.2 + (i / 5) * 6.283; q.position.set(S.hx + Math.sin(a) * 9, S.hy + 12.5 + Math.sin(a * 2) * 0.8, S.hz + Math.cos(a) * 7); q.rotation.y = t * 5; });
      // arms: the one at work goes where the rules say
      const L = (wx, wy, wz) => a1.set(wx / 1, wy - root.position.y, wz - root.position.z);
      for (const h of hands) {
        let hf2 = 0.1, turn = 0, flat = 0; const mine = b && (st === 'sweep' || st === 'warn' || st === 'spent' ? b.side === h.s : b.side === h.s);
        if (flop) { L(h.s * 13, TOP + 0.4, BOSS.z - 14); hf2 = 0.07; }
        else if (mine && st === 'aim') { L(b.hx, TOP + 13 + Math.sin(t * 3), b.hz - 2); hf2 = 0.09; }
        else if (mine && st === 'fall') { L(b.hx, TOP + 0.4, b.hz); hf2 = 0.02; }
        else if (mine && st === 'down') { L(b.hx, TOP + 0.4 - S.ow * 0.3, b.hz); hf2 = 0.01; }
        else if (mine && st === 'warn') { L(b.X * 1.05, TOP + 5 + Math.sin(t * 20) * 0.3, b.hz + 6); hf2 = 0.12; flat = 1; }
        else if (mine && st === 'sweep') { L(b.X, TOP + 0.5, b.hz + 7); hf2 = 0.012; flat = 1; }
        else if (mine && st === 'spent') { L(b.hx, TOP + 0.4, b.hz); hf2 = 0.05; }
        else if (st === 'throw' || roar) { a1.set(h.s * 20, 26 + Math.sin(t * 9 + h.s) * 2, 10); if (st === 'throw' && b.t > 0.45) a1.set(h.s * 11, 20, 24); hf2 = 0.07; }
        else if (st === 'out') { a1.set(h.s * 17, 14 + Math.sin(t * 7) * 1.5, 14); }
        else a1.set(h.s * (25 + Math.sin(t * 0.8 + h.s)), sing ? 4 + Math.max(0, Math.sin(t * 1.55 + h.s)) * 5 : 3.5, 9);
        void turn; h.at.lerp(a1, 1 - 2 ** (-k / hf2)); h.h.position.copy(h.at); a2.set(chest.position.x + h.s * 14.5, chest.position.y + 8.5, chest.position.z - 1.5); h.sh.position.copy(a2); h.sh.scale.setScalar(4.7);
        a3.lerpVectors(a2, h.at, 0.5); const d = a2.distanceTo(h.at); a3.y += Math.max(2.2, (36 - d) * 0.42) * (flat ? 0.45 : 1); a3.x += h.s * Math.max(1, (36 - d) * 0.3); if (flat) { a3.set(h.at.x * 0.96, h.at.y + 1.6, h.at.z - 30); } h.e.position.copy(a3); h.e.scale.setScalar(3.15); bone(h.a, a2, a3); const wrist = a4.set(0, 0, 0); void wrist; const wr = V(h.at.x, h.at.y + 0.9, h.at.z).addScaledVector(V(a3.x - h.at.x, (a3.y - h.at.y) * 0.4, a3.z - h.at.z).normalize(), 2.6); bone(h.b, wr, a3); h.b.scale.x = h.b.scale.z = 1;
        const yaw = Math.atan2(h.at.x - a3.x, h.at.z - a3.z); h.h.rotation.set(st === 'aim' && mine ? -0.3 : 0, clamp(yaw, -1.2, 1.2), 0); h.h.scale.set(h.s, 1, 1).multiplyScalar(1.12);
      }
      wrap.visible = won > 0.02; wrap.position.y = (1 - won) * -8 + bob * 0.5; foam.position.y = -won * 15; for (const q of knees) q.visible = won < 0.3;
      knees.forEach((q, i) => { q.position.y = -1.6 + Math.sin(t * 1.1 + i * 2) * 0.6 - flop * 3; q.position.z = 13 + (b ? -2 : 0); });
      fl.forEach((f, i) => { o.position.set(f.x + S.hx * 0.2, 0.15 + Math.sin(t * 1.4 + f.p) * 0.25, f.z + S.lean * 2); o.scale.setScalar(f.r * (1.15 + 0.1 * Math.sin(t * 0.9 + f.p * 2))); o.updateMatrix(); foam.setMatrixAt(i, o.matrix); }); foam.instanceMatrix.needsUpdate = true;
      lamp.intensity = dist < 140 ? 260 * paint.U.night.value : 0; peak.visible = big > 1.02;
    },
  };
}
