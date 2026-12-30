// A 3D stage: three.js on WebGPU, sized for the screen. It has no lights, sky, fog, tone mapping, shadows or colours:
// each of those is a look, and a look belongs to one game. Versions are pinned in base/versions.js.
//
//   const stage = await threeStage({ canvas, env });        // stage.THREE, stage.TSL, stage.renderer
//   stage.draw(scene, camera);                              // one view
//   stage.split([{ x, y, w, h, scene, camera }, ...]);      // several players, each part 0 to 1 of the screen
//   await stage.ready(scene, camera);                       // builds for everything in the scene, hidden or not: ahead.js
import { ahead } from './ahead.js';

/**
 * Gives a camera the shape of the picture, so that nothing is stretched. One that has a view of its own (setViewOffset: a place framed beside a tray, as
 * shelf/frame.js does it) already knows the shape it was made for, and is left alone.
 */
export const shape = (camera, w, h) => { if (camera.isPerspectiveCamera && !camera.view?.enabled && Math.abs(camera.aspect - w / h) > 1e-4) { camera.aspect = w / h; camera.updateProjectionMatrix(); } };

const none = () => Object.assign(new Error('No WebGPU here.'), { kind: 'no-webgpu' });

export async function threeStage({ canvas, env = globalThis, antialias = true, ...more }) {
  if (!env.navigator?.gpu) throw none();
  const [THREE, TSL] = await Promise.all([import('three/webgpu'), import('three/tsl')]);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias, ...more });
  // Some browsers have WebGPU and no graphics card to use it on. three then falls back to WebGL, and where that's missing too it breaks on
  // the way: the player should read what the game needs, not the fault that followed.
  try { await renderer.init(); } catch (e) { const card = await env.navigator.gpu.requestAdapter?.({ featureLevel: 'compatibility' })?.catch?.(() => null); throw card ? e : none(); }
  if (!renderer.backend.isWebGPUBackend) throw none();
  // a shader that won't build draws nothing and says so only here: the app takes it as an error of the game
  const told = renderer.onError.bind(renderer); renderer.onError = (info) => { told(info); stage.broke?.(new Error(`The graphics card refused something: ${String(info?.message ?? info).split('\n').slice(0, 2).join(' ').slice(0, 400)}`)); };
  // quiet: the show draws and the screen is not rendered. cold: nothing is built ahead, for tools that look at one moment
  const stage = {
    kind: 'three', canvas, THREE, TSL, renderer, w: 1, h: 1, dpr: 1, quiet: false, cold: false, broke: null,
    size(w, h, dpr) { if (w === this.w && h === this.h && dpr === this.dpr) return; this.w = w; this.h = h; this.dpr = dpr; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); },
    shape(camera, w = this.w, h = this.h) { shape(camera, w, h); },
    draw(scene, camera) { this.shape(camera); renderer.render(scene, camera); },
    split(parts) {
      if (this.isBuilding) { for (const p of parts) { this.shape(p.camera, p.w * this.w, p.h * this.h); renderer.render(p.scene, p.camera); } return; }
      const auto = renderer.autoClear;
      renderer.setScissorTest(true);
      parts.forEach((p, i) => {
        const x = Math.round(p.x * this.w), y = Math.round(p.y * this.h), w = Math.round(p.w * this.w), h = Math.round(p.h * this.h);
        renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
        this.shape(p.camera, w, h);
        renderer.autoClear = i === 0;                      // a second clear would wipe the first player's part
        if (i > 0) renderer.clearDepth();
        renderer.render(p.scene, p.camera);
      });
      renderer.autoClear = auto;
      renderer.setScissorTest(false); renderer.setViewport(0, 0, this.w, this.h); renderer.setScissor(0, 0, this.w, this.h);
    },
    dispose() { renderer.dispose(); },
  };
  return ahead(stage, env);
}
