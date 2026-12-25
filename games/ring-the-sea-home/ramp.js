// A soft step that may also run downhill: some graphics cards don't promise the built-in one can.
export const ramp = (TSL) => (a, b, x) => { const f = (v) => (typeof v === 'number' ? TSL.float(v) : v), t = f(x).sub(f(a)).div(f(b).sub(f(a))).clamp(0, 1); return t.mul(t).mul(TSL.float(3).sub(t.mul(2))); };
/** What is right in front of the lens thins out in a fine grain, so that nothing ever hides her. For material.maskNode. */
export const thin = (TSL, near = 1.6, far = 5.2) => { const d = TSL.length(TSL.positionWorld.sub(TSL.cameraPosition)), g = TSL.fract(TSL.sin(TSL.dot(TSL.floor(TSL.screenCoordinate.xy), TSL.vec2(12.9898, 78.233))).mul(43758.5453)); return ramp(TSL)(near, far, d).greaterThan(g.mul(0.98).add(0.01)); };
