// A 3D game that brings things out in the middle of play, each in a way that three.js can only build for then: a hidden thing, a flock of none,
// a thing behind the camera, one that takes a shadow no other casts, a lamp that is switched on, and one that isn't made until it's needed.
export default {
  id: 'late', title: 'Late', stage: 'three', lasts: 8, seats: { most: 1 },
  actions: { go: { keys: ['Space'], pad: ['Pad0'], touch: { size: 'big' }, say: 'Go' } },
  begin: () => ({ t: 0 }),
  step(w, { dt, say, end }) { const was = w.t; w.t += dt; if (was < 2.5 && w.t >= 2.5) say('bolt'); if (w.t > 6) end({ won: true, score: 1 }); },
  bots: { able: () => ({ go: 1 }), idle: () => ({}) }, views: { all: { seconds: 3, bot: 'able' } }, clips: { one: { seconds: 3, bot: 'able' } },
  async show(app, stage, tell) {
    stage.renderer.shadowMap.enabled = true; const { THREE, TSL } = stage, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 50), sun = new THREE.DirectionalLight('#fff', 3), lamp = new THREE.PointLight('#fa4', 30);
    camera.position.set(0, 3, 6); camera.lookAt(0, 0, 0); sun.position.set(2, 5, 3); sun.castShadow = true; sun.shadow.mapSize.set(64, 64); lamp.position.set(0, 2, 0); lamp.visible = false; lamp.name = 'lamp'; scene.add(sun, lamp, new THREE.HemisphereLight('#fff', '#444', 1));
    const mesh = (name, geometry, material, x = 0) => { const m = new THREE.Mesh(geometry, material); m.name = name; m.position.x = x; m.castShadow = true; return m; }, clay = (more) => new THREE.MeshStandardNodeMaterial(more);
    const floor = mesh('floor', new THREE.PlaneGeometry(9, 9).rotateX(-1.571), clay({ color: '#697' })); floor.receiveShadow = true; scene.add(floor);
    const pane = mesh('pane', new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0.5, side: THREE.DoubleSide }), -2); pane.visible = false; pane.castShadow = false;
    const waves = clay(); waves.positionNode = TSL.positionLocal.add(TSL.vec3(0, TSL.sin(TSL.time), 0)); const flock = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6), waves, 8); flock.name = 'flock'; flock.castShadow = true; flock.visible = false; flock.count = 0;
    const far = mesh('far', new THREE.TorusGeometry(0.4, 0.1, 6, 12), new THREE.MeshPhysicalNodeMaterial({ clearcoat: 1 })); far.position.set(0, 3, 14); scene.add(pane, flock, far);
    let bolt = null, spark = null; await tell('Hiding things', 0.5); await stage.ready(scene, camera);
    return {
      begin() { if (bolt) scene.remove(bolt); bolt = null; },
      on: { bolt() { if (!spark) { spark = new THREE.MeshBasicNodeMaterial(); spark.colorNode = TSL.vec3(TSL.sin(TSL.time.mul(9)), 0.5, 1); } scene.add((bolt = mesh('bolt', new THREE.BoxGeometry(0.2, 2, 0.2), spark, 1))); } },
      draw(w) { const t = w?.t ?? 0; pane.visible = t > 1; flock.visible = t > 1.5; flock.count = t > 1.5 ? 3 : 0; far.position.z = t > 2 ? 0 : 14; lamp.visible = t > 3; stage.draw(scene, camera); },
    };
  },
};
