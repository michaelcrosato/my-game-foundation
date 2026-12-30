// Builds everything three.js needs before the play begins, and counts what still came too late.
//
// The first time three draws a thing it writes the shaders for it and has the graphics card build a pipeline from them, and the picture stands
// still meanwhile: a tenth of a second or two on a real card. three's own compileAsync doesn't prevent that (r186.1). It leaves out what is hidden
// or out of sight, never gets to shadows or mirrors, waits for one pipeline before it asks for the next, and builds two-sided glass wrongly, since
// it reads the side after it was put back. So the real render() is run instead, with three things changed:
//   - the scene is laid open: nothing hidden, nothing culled. The lights stay as they are, because every shader is written for the lights there are;
//   - nothing is drawn, on a little canvas that nobody sees, so it costs the card nothing;
//   - pipelines are asked for all at once, without waiting for them. Chrome builds those side by side, off the main thread.
// It leans on five inner names of three's renderer (_nodes, _pipelines, nodeFrame, backend.draw, backend.createRenderPipeline). Look here when three moves on.

const drawn = (o) => (o.isMesh || o.isSprite || o.isLine || o.isPoints) && !!o.material && !!o.geometry;
const nothing = () => {};

export function ahead(stage, env) {
  const { renderer, THREE } = stage, { backend, _nodes: nodes, _pipelines: pipes } = renderer, render = renderer.render.bind(renderer);
  const ids = new WeakMap(); let last = 0; const idOf = (o) => { if (!o) return 0; if (!ids.has(o)) ids.set(o, ++last); return ids.get(o); };
  const seen = new Map(), open = new Set(); let waiting = [], spare = null, how = null;

  // ---- the count ----
  const named = (o) => { for (; o && !o.isScene; o = o.parent) if (o.name) return o.name; return ''; };
  /** A thing in words that its maker can find it by: the names given to it, or else its shape and what it is made of. */
  const wordsFor = ({ object, geometry, material, context, _sourceMaterial: from }) => {
    const m = from ?? material, size = geometry?.attributes?.position?.count, shape = (geometry?.type ?? '').replace(/^Buffer|Geometry$/g, ''), kind = m.name || m.type.replace(/^Mesh|NodeMaterial$|Material$/g, ''), hue = m.color && !m.colorNode && !m.map ? ` #${m.color.getHexString()}` : '';
    const what = `${named(object) || 'a thing without a name'} (${[object.isInstancedMesh && 'many of', shape, size && `${size} points`, kind + hue].filter(Boolean).join(', ')})`;
    return material.isShadowPassMaterial ? `the shadow of ${what}` : context?.renderTarget && !context.renderTarget.isPostProcessingRenderTarget ? `${what} in a mirror or a texture` : what;
  };
  let wrote = null;
  const note = (thing, pipeline) => {
    if (!stage.loaded) { if (pipeline) stage.built++; return; }
    const again = wrote?.thing === thing && pipeline && !wrote.it.pipeline;                       // its shaders were written a moment ago: one thing, not two
    if (again) { wrote.it.pipeline = true; return; }
    const it = { ...stage.moment?.(), what: thing?.material ? wordsFor(thing) : 'something computed', pipeline }; wrote = { thing, it }; if (stage.late.length < 500) stage.late.push(it);
  };
  Object.assign(stage, { built: 0, late: [], loaded: false, moment: null });
  for (const k of ['createRenderPipeline', 'createComputePipeline']) { const make = backend[k]; backend[k] = function (thing, ...a) { note(k === 'createRenderPipeline' ? thing : null, true); return make.call(this, thing, ...a); }; }
  const before = renderer.debug.onNodeBuilderCreated; renderer.debug.onNodeBuilderCreated = (b, thing) => { before?.(b, thing); note(thing.isRenderObject ? thing : null, false); };

  // ---- what is new ----
  const layouts = new WeakMap(), layoutOf = (g) => { const names = Object.keys(g.attributes); let l = layouts.get(g); if (l?.n !== names.length) layouts.set(g, (l = { n: names.length, key: `${names.sort().map((k) => k + g.attributes[k].itemSize + (g.attributes[k].normalized ? 'n' : '')).join()}${g.index ? 'i' : ''}${Object.keys(g.morphAttributes).length ? g.id : ''}` })); return l.key; };
  const stuffOf = (m) => `${m.id}.${m.version}.${m.side}${m.transparent ? 't' : ''}${m.blending}${m.depthWrite ? 'w' : ''}${m.depthTest ? 'd' : ''}${m.alphaTest ? 'a' : ''}`;
  /** All that three goes by when it asks itself whether it has built for a thing like this before. */
  const lookOf = (o) => `${[o.material].flat().map(stuffOf)}|${layoutOf(o.geometry)}|${o.isInstancedMesh || o.isBatchedMesh || o.count > 1 ? o.id : ''}|${o.skeleton?.bones.length ?? ''}|${o.receiveShadow ? 'r' : ''}${o.castShadow ? 'c' : ''}${o.matrixWorld.determinant() < 0 ? 'm' : ''}`;
  const placeOf = (scene) => { const t = renderer.getRenderTarget(), lights = []; scene.traverseVisible((o) => { if (o.isLight) lights.push(o.id + (o.castShadow ? 's' : '')); }); return `${idOf(scene)}|${t ? `${t.texture.format}.${t.texture.type}.${t.samples}` : ''}|${lights}|${idOf(scene.fog)}.${idOf(scene.fogNode)}.${idOf(scene.environment)}.${idOf(scene.environmentNode)}`; };
  /** The things in a scene that nothing like them has been seen of there yet, under these lights. With `shown`, only of those that are not hidden. */
  const fresh = (scene, { shown = false, book = seen } = {}) => {
    const place = placeOf(scene), known = book.get(place) ?? new Set(), some = new Set(); book.set(place, known);
    scene[shown ? 'traverseVisible' : 'traverse']((o) => { if (!drawn(o)) return; const look = lookOf(o); if (!known.has(look)) { known.add(look); some.add(o); } });
    return some;
  };

  // ---- building ----
  const takesShadow = (o) => drawn(o) && o.receiveShadow && [o.material].flat().some((m) => m.lights);
  /** Calls f with everything in the scene in sight, or only `some` of it, and puts it all back. */
  const layOpen = (scene, some, f) => {
    const back = [], put = (o, k, v) => { if (o[k] !== v) { back.push([o, k, o[k]]); o[k] = v; } }, lit = new Set(); let floor = null;
    scene.traverseVisible((o) => { if (o.isLight) lit.add(o); else if (!floor && takesShadow(o)) floor = o; });      // shadows are drawn when something takes them
    scene.traverse((o) => {
      if (o.isLight) { if (!lit.has(o)) put(o, 'visible', false); return; }
      put(o, 'visible', true); if (o.isLOD) put(o, 'autoUpdate', false);
      if (drawn(o)) { put(o, 'frustumCulled', false); if (some && !some.has(o) && o !== floor) put(o.layers, 'mask', 0); }
    });
    open.add(scene); try { return f(); } finally { open.delete(scene); for (const [o, k, v] of back.reverse()) o[k] = v; }
  };
  // three lets go of what no thing uses any more, as when a lamp goes on and all it shines on is built anew, and again when it goes off. What was built ahead stays
  const kept = new WeakSet(), keep = () => { for (const p of [...nodes.nodeBuilderCache.values(), ...pipes.caches.values()]) if (!kept.has(p)) { kept.add(p); for (const x of [p, p.vertexProgram, p.fragmentProgram]) if (x) x.usedTimes++; } };
  /** Calls f with a renderer that builds and does not draw. */
  const hold = (f) => {
    const canvas = renderer.getCanvasTarget();
    if (!spare) { const c = env.document.createElement('canvas'); c.width = 32; c.height = 18; spare = new THREE.CanvasTarget(c); }
    renderer.setCanvasTarget(spare); backend.draw = nothing; pipes.updateForRender = (o) => pipes.getForRender(o, waiting);
    try { return f(); } finally { delete backend.draw; delete pipes.updateForRender; renderer.setCanvasTarget(canvas); keep(); }
  };
  const tidy = (scene, camera) => { scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld(); };
  const build = (scene, camera, some) => layOpen(scene, some, () => { if (open.size === 1) nodes.nodeFrame.update(); render(scene, camera); });   // a frame of its own: shadows are drawn once in each

  renderer.render = (scene, camera) => {
    if (open.has(scene)) return render(scene, camera);                                             // its shadows, or a mirror in it
    if (how) {
      if (renderer.getRenderTarget() && !open.size) { const { draw } = backend, { updateForRender } = pipes; delete backend.draw; delete pipes.updateForRender; try { render(scene, camera); } finally { backend.draw = draw; pipes.updateForRender = updateForRender; } }   // drawn into a texture, it may be kept: this once for real
      const some = fresh(scene); if (how === 'new' && !some.size && !scene.isQuadMesh) return tidy(scene, camera);
      return build(scene, camera, how === 'new' && !scene.isQuadMesh ? some : null);
    }
    // Quiet, the show draws as ever and the screen is not rendered: for frames that nobody looks at, which cost seconds each where there
    // is no graphics card. Where things are is kept up, because a show may ask. What is drawn into a texture may be kept, so it still is.
    return stage.quiet && !renderer.getRenderTarget() ? tidy(scene, camera) : render(scene, camera);
  };

  return Object.assign(stage, {
    fresh,
    /** Builds a whole scene, hidden things too, a few at a time so that the page goes on. */
    async ready(scene, camera) {
      stage.shape(camera); if (stage.cold) return;
      const all = [], now = () => env.performance.now(); scene.traverse((o) => { if (drawn(o)) all.push(o); }); fresh(scene);
      const some = (things) => stage.building(() => build(scene, camera, things), true);
      for (let i = 0, n = 8; i < all.length; await new Promise((ok) => env.setTimeout(ok, 0))) { const from = now(); some(new Set(all.slice(i, i + n))); i += n; n = now() - from > 30 ? Math.max(1, n >> 1) : n * 2; }
      some(null); await stage.done();                                                             // once more all together: a mirror draws the whole scene for itself
    },
    /** What f draws is only built. all: everything in its scenes, and not just what is new. done() waits for it. */
    building(f, all = false) { how = all ? 'all' : 'new'; stage.isBuilding = true; try { hold(f); } finally { how = null; stage.isBuilding = false; } },
    async done() { while (waiting.length) await Promise.all(waiting.splice(0)); },
  });
}
