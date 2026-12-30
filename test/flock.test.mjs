// The flock: the numbers it writes are the ones three.js would, and nothing is sent that nobody sees.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Flock } from '../shelf/flock.js';
import { makeRng } from '../base/rng.js';

const box = new THREE.BoxGeometry(), mat = new THREE.MeshBasicMaterial(), got = (f, i) => { const m = new THREE.Matrix4(); f.mesh.getMatrixAt(i, m); return m.elements; };
test('place, turn, size, pitch and roll come out as three.js has them, whichever way the shape looks', () => {
  const rng = makeRng(1), o = new THREE.Object3D(), R = (a) => rng.range(-a, a);
  for (const [front, order, turn] of [['z', 'YXZ', (y, p, r) => [p, y, r]], ['x', 'YZX', (y, p, r) => [r, y, p]]]) {
    const f = new Flock(THREE, box, mat, 50, { front }); f.begin(); for (let i = 0; i < 50; i++) { const at = [R(9), R(9), R(9)], [yaw, pitch, roll] = [R(7), R(3), R(3)], s = [rng() + 0.1, rng() + 0.1, rng() + 0.1]; assert.equal(f.put(...at, yaw, ...s, pitch, roll), i); o.position.set(...at); o.rotation.set(...turn(yaw, pitch, roll), order); o.scale.set(...s); o.updateMatrix(); got(f, i).forEach((v, k) => assert.ok(Math.abs(v - o.matrix.elements[k]) < 1e-5, `${front} ${i} ${k}`)); }
  }
});
test('with one number for its size it is as large every way, and nose up is up', () => {
  const f = new Flock(THREE, box, mat, 3); f.begin(); f.put(0, 0, 0, 0, 2); const m = got(f, 0); assert.deepEqual([m[0], m[5], m[10]], [2, 2, 2]); f.put(0, 0, 0, 0, 1, 1, 1, 0.5); assert.ok(new THREE.Vector3(0, 0, -1).applyMatrix4(new THREE.Matrix4().fromArray(got(f, 1))).y > 0.4);
  const g = new Flock(THREE, box, mat, 3, { front: 'x' }); g.begin(); g.put(0, 0, 0, 0, 1, 1, 1, 0.5); assert.ok(new THREE.Vector3(1, 0, 0).applyMatrix4(new THREE.Matrix4().fromArray(got(g, 0))).y > 0.4);
});
test('only as many as there are are drawn and sent; too many are left out; none is hidden', () => {
  const f = new Flock(THREE, box, mat, 3); assert.equal(f.mesh.visible, false); f.begin(); for (let i = 0; i < 5; i++) assert.equal(f.put(i, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0), i < 3 ? i : -1); f.end(); assert.equal(f.mesh.count, 3); assert.equal(f.mesh.visible, true); assert.deepEqual([...f.mesh.instanceColor.array], [1, 0, 0, 1, 0, 0, 1, 0, 0]);
  f.begin(); f.put(0, 0, 0); f.end(); assert.equal(f.mesh.count, 1); assert.deepEqual(f.at.updateRanges, [{ start: 0, count: 16 }]); f.begin(); f.end(); assert.equal(f.mesh.visible, false);
});
test('what is only moved keeps its tint, which isn\'t sent again', () => {
  const f = new Flock(THREE, box, mat, 4); f.begin(); f.put(1, 0, 0, 0, 1, 1, 1, 0, 0, 0.5, 0.25, 1); f.put(2, 0, 0); f.end(); const v = f.tint.version, w = f.at.version; f.move(1, 7, 0, 0); f.end(); assert.equal(f.tint.version, v); assert.equal(f.at.version, w + 1); assert.equal(got(f, 1)[12], 7); assert.equal(got(f, 0)[12], 1); assert.deepEqual([...f.tint.array.slice(0, 3)], [0.5, 0.25, 1]);
});
test('two flocks of one shape have a tint of four each, and share the shape', () => {
  const a = new Flock(THREE, box, mat, 2, { tint: 4 }), b = new Flock(THREE, box, mat, 2, { tint: 4 }), none = new Flock(THREE, box, mat, 2, { tint: 0 }); a.begin(); a.put(0, 0, 0, 0, 1, 1, 1, 0, 0, 0.1, 0.2, 0.3, 0.4); b.begin(); b.put(0, 0, 0); assert.equal(box.attributes.tint, undefined); assert.notEqual(a.mesh.geometry.attributes.tint, b.mesh.geometry.attributes.tint); assert.equal(a.mesh.geometry.attributes.position, box.attributes.position); assert.equal(a.mesh.geometry.index, box.index); assert.ok(Math.abs(a.tint.array[3] - 0.4) < 1e-6); assert.equal(b.tint.array[3], 0); none.begin(); none.put(0, 0, 0); none.end(); assert.equal(none.mesh.instanceColor, null);
});
