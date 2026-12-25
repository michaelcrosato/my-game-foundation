// A 2D stage: a canvas and its context, sized for the screen. Nothing else.
import { cover } from '../pane.js';
export async function flatStage({ canvas }) {
  const ctx = canvas.getContext('2d'); let hush = false;
  return {
    kind: 'flat', canvas, ctx, w: 1, h: 1, dpr: 1,
    size(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; if (hush) cover(ctx); } },
    /** Quiet, the show draws as ever and nothing is painted: for frames that nobody looks at. */
    get quiet() { return hush; }, set quiet(on) { if (on === hush) return; hush = on; if (on) cover(ctx); else canvas.width = canvas.width; },
    /** Call it first in draw(): puts the context back to CSS pixels. It paints nothing, so the game fills its own ground. */
    begin() { ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.shadowBlur = 0; return ctx; },
    dispose() {},
  };
}
