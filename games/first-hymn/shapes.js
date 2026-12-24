// The shapes the organ is made of, each a unit piece that is set out many times.
export function makeShapes(THREE) {
  /** Foot and mouth of a flue pipe in units of its radius: the lip is a flat leaf pressed into the round metal, over a dark slot. */
  function mouth(round = 15) {
    const rows = [[0, 0.1], [0.1, 0.36], [0.3, 0.6], [0.6, 0.8], [0.8, 0.86], [0.82, 0.86], [1.4, 0.86], [1.42, 0.86], [1.9, 0.74], [2.3, 0.52], [2.65, 0.24], [2.85, 0.04], [3.2, 0]];
    const pos = [], shade = [], index = [];
    rows.forEach(([y, flat], k) => {
      const slot = k === 5 || k === 6;
      for (let i = 0; i <= round * 2; i++) {
        const a = -Math.PI + (Math.PI * i) / round; let x = Math.sin(a), z = Math.cos(a), d = 1;
        if (Math.abs(a) < flat) { const c = Math.cos(flat); x = Math.sin(a); z = c; if (Math.abs(a) < 0.8 && slot) { z = c - 0.5; d = 0.02; } else if (y > 1.4 && y < 1.5) z = c - 0.09; }
        pos.push(x, y, z); shade.push(d);
      }
    });
    const w = round * 2 + 1;
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < w - 1; i++) { const a = k * w + i; index.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shade', new THREE.Float32BufferAttribute(shade, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
  }
  const shaded = (g, v = 1) => { g.setAttribute('shade', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const tube = (top, low, high, seg = 22) => shaded(new THREE.CylinderGeometry(top, low, high, seg, 1, true).translate(0, high / 2, 0));
  return { mouth, shaded, body: tube(1, 1, 1), foot: tube(1, 0.24, 1), collar: tube(1, 1, 1), cap: shaded(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), 0.06), box: shaded(new THREE.BoxGeometry(1, 1, 1)) };
}
