// Light, air and materials. Each chapter has an hour of its own; between two of them everything slides.
export const HOURS = [
  { top: '#5f9fd8', low: '#e6f0f6', far: '#d3e3ef', sun: '#fff1da', power: 3.5, dir: [-0.62, 0.62, 0.52], up: '#bcd6f0', down: '#b9a596', fill: 1.45, snow: 1, shade: '#8fb0dc', glow: 0.55, flakes: 0, stars: 0, lights: 0, melt: 0, mist: 0.0, expo: 0.98 },          // clear noon
  { top: '#8f95b8', low: '#efdfe0', far: '#d9d3e0', sun: '#ffe6d8', power: 1.7, dir: [-0.4, 0.8, 0.5], up: '#d5d0e6', down: '#b3a0a4', fill: 2.3, snow: 1, shade: '#a5a0cc', glow: 0.95, flakes: 1, stars: 0, lights: 0, melt: 0, mist: 0.35, expo: 1.0 },          // snowfall
  { top: '#6d86b4', low: '#ffd09a', far: '#f0c4a0', sun: '#ffbe78', power: 4.3, dir: [0.62, 0.42, 0.72], up: '#c3c4e4', down: '#d09a78', fill: 2.1, snow: 0.95, shade: '#8f94cf', glow: 1.0, flakes: 0, stars: 0, lights: 0, melt: 0, mist: 0.1, expo: 0.98 },       // amber
  { top: '#0b1736', low: '#2c5670', far: '#25465f', sun: '#b4ceff', power: 1.7, dir: [-0.5, 0.7, 0.45], up: '#5f86b8', down: '#5a5560', fill: 1.6, snow: 0.95, shade: '#5c7fc0', glow: 2.3, flakes: 0.12, stars: 1, lights: 1, melt: 0, mist: 0.0, expo: 1.12 },         // northern lights
  { top: '#8fb8c6', low: '#f6ead2', far: '#dbe3d6', sun: '#fff0cc', power: 2.6, dir: [0.55, 0.6, 0.6], up: '#dfeceb', down: '#b8ab8c', fill: 2.15, snow: 0.45, shade: '#9dbccb', glow: 0.6, flakes: 0, stars: 0, lights: 0, melt: 0.42, mist: 0.6, expo: 1.0 },      // thaw
  { top: '#4f9ede', low: '#e9f4ea', far: '#c9e2d6', sun: '#fff3d2', power: 3.7, dir: [-0.5, 0.74, 0.5], up: '#c2def2', down: '#9fae6e', fill: 1.5, snow: 0, shade: '#8fb0dc', glow: 0.4, flakes: 0, stars: 0, lights: 0, melt: 1.15, mist: 0.0, expo: 0.98 },        // spring
];
export function look(stage) {
  const { THREE, TSL } = stage, { uniform, attribute, mix, smoothstep, positionWorld, normalWorld, vec3, float, sin, time, positionLocal, clamp, mx_noise_float, normalize, fract, floor, dot, texture, step, vec2 } = TSL;
  const U = { snow: uniform(1), glow: uniform(0.5), melt: uniform(0), top: uniform(new THREE.Color()), low: uniform(new THREE.Color()), shade: uniform(new THREE.Color()), stars: uniform(0), lights: uniform(0), scroll: uniform(0), clock: uniform(0), words: uniform(1), box: uniform(new THREE.Vector4(0, 13, 26, 6)), slant: uniform(0) };
  const trodden = new THREE.DataTexture(new Uint8Array(1024 * 512 * 4), 1024, 512, THREE.RGBAFormat); trodden.magFilter = trodden.minFilter = THREE.LinearFilter; trodden.needsUpdate = true;
  const tint = attribute('color', 'vec3'), white = vec3(0.93, 0.955, 1.0);
  const patchy = mx_noise_float(positionWorld.mul(3.1)).mul(0.2);
  const crisp = mx_noise_float(positionWorld.mul(5.5)).mul(0.13), cover = smoothstep(float(0.66), float(0.74), normalWorld.y.add(attribute('cap', 'float').sub(0.5).mul(0.62)).add(crisp)).mul(U.snow);
  const std = (o) => new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0, ...o });
  const built = (k) => { const m = std({}); m.colorNode = mix(tint, white, cover); m.emissiveNode = attribute('glow', 'float').mul(k ? U.glow : 0.0).mul(vec3(1.0, 0.56, 0.2)); return m; };
  const mats = {
    lit: built(true), dark: (() => { const m = std({}); m.colorNode = mix(mix(tint, vec3(0.16, 0.2, 0.27), attribute('glow', 'float').clamp(0, 1)), white, cover); return m; })(),
    plain: (() => { const m = std({}); m.colorNode = tint; m.emissiveNode = tint.mul(attribute('glow', 'float')).mul(U.glow); return m; })(),
    fur: std({ vertexColors: true, roughness: 0.95 }), skin: std({ vertexColors: true, roughness: 0.95 }),
    wood: (() => { const m = std({}); m.colorNode = mix(tint, white, smoothstep(float(0.18), float(0.5), normalWorld.y.add(patchy)).mul(U.snow)); return m; })(),
  };
  // the sky: two colours, stars and a slow green curtain
  const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 32, 20), new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }));
  { const d = normalize(positionLocal), h = clamp(d.y, 0, 1), base = mix(U.low, U.top, smoothstep(float(0.0), float(0.34), h)), cloud = smoothstep(float(0.02), float(0.42), mx_noise_float(vec3(d.x.mul(2.6).add(U.clock.mul(0.006)), h.mul(8.5), d.z.mul(2.6))).add(mx_noise_float(d.mul(vec3(9, 22, 9))).mul(0.3))).mul(smoothstep(float(0.02), float(0.12), h)).mul(U.lights.oneMinus()).mul(0.62);
    const p = d.mul(95), cell = floor(p), r = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))).mul(43758.54)), near = smoothstep(float(0.34), float(0.05), fract(p).sub(0.5).length()), star = smoothstep(float(0.986), float(0.999), r).mul(near).mul(U.stars).mul(smoothstep(float(0.03), float(0.3), h)).mul(sin(U.clock.mul(1.5).add(r.mul(900))).mul(0.3).add(0.8));
    const wave = d.x.mul(3.2).add(sin(d.x.mul(5).add(U.clock.mul(0.11))).mul(0.5)).add(mx_noise_float(vec3(d.x.mul(2.4), U.clock.mul(0.05), 1)).mul(0.9)), line = h.sub(0.21).sub(sin(wave.mul(2.1)).mul(0.07)), band = smoothstep(float(0.0), float(0.025), line).mul(smoothstep(float(0.34), float(0.02), line)), rays = mx_noise_float(vec3(d.x.mul(26), U.clock.mul(0.16), h.mul(0.8))).mul(0.45).add(0.68);
    sky.material.colorNode = mix(base, mix(U.low, vec3(1, 1, 1), 0.55), cloud).add(vec3(star)).add(mix(vec3(0.12, 0.95, 0.5), vec3(0.42, 0.25, 0.85), smoothstep(float(0.05), float(0.3), line)).mul(band).mul(rays).mul(U.lights).mul(0.62)); }
  // the ground: snow that sinks and lets the grass through
  const land = std({ roughness: 0.96 });
  { const q = vec3(positionWorld.x.add(U.scroll), 0, positionWorld.z), n = mx_noise_float(q.mul(0.16)).mul(0.5).add(mx_noise_float(q.mul(0.55)).mul(0.22)).add(0.5), bare = smoothstep(float(0.0), float(0.08), U.melt.sub(n));
    const sparkle = smoothstep(float(0.62), float(0.8), mx_noise_float(q.mul(6.5))).mul(0.08), grass = mix(vec3(0.21, 0.36, 0.11), vec3(0.46, 0.55, 0.2), mx_noise_float(q.mul(0.42)).mul(0.5).add(0.5)).mul(mx_noise_float(q.mul(3.0)).mul(0.2).add(0.95));
    const drift = mx_noise_float(vec3(q.x.mul(0.22), 3, q.z.mul(0.5))).mul(0.5).add(mx_noise_float(vec3(q.x.mul(0.9), 9, q.z.mul(1.7))).mul(0.18)).add(0.36), pit = attribute('dent', 'float'), snowy = mix(vec3(0.83, 0.87, 0.94).add(sparkle), U.shade, clamp(pit.add(clamp(drift, 0, 1).mul(0.26)), 0, 1)); const px = positionWorld.x.sub(U.box.x), pz = positionWorld.z.sub(U.box.y), cs = TSL.cos(U.slant), sn = sin(U.slant), uv = vec2(px.mul(cs).sub(pz.mul(sn)).div(U.box.z).add(0.5), px.mul(sn).add(pz.mul(cs)).div(U.box.w).add(0.5)), inside = step(0, uv.x).mul(step(uv.x, 1)).mul(step(0, uv.y)).mul(step(uv.y, 1)).mul(U.words), w = texture(trodden, uv);
    land.emissiveNode = vec3(0.05, 0.55, 0.3).mul(smoothstep(float(0.05), float(0.6), mx_noise_float(vec3(q.x.mul(0.07).add(U.clock.mul(0.05)), U.clock.mul(0.04), q.z.mul(0.04))).add(0.25))).mul(U.lights).mul(0.3);
    land.colorNode = mix(mix(snowy, vec3(0.24, 0.37, 0.62), clamp(w.x.mul(inside).mul(1.0), 0, 1)).add(w.y.mul(inside).mul(0.2)), grass, bare); }
  mats.land = land;
  const scene = new THREE.Scene(); scene.add(sky); scene.fog = new THREE.Fog('#fff', 52, 165);
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 24, bottom: -20, near: 5, far: 120 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(sun, sun.target, hemi);
  const A = new THREE.Color(), B = new THREE.Color(), cols = ['top', 'low', 'far', 'sun', 'up', 'down', 'shade'], nums = ['power', 'fill', 'snow', 'glow', 'flakes', 'stars', 'lights', 'melt', 'mist', 'expo'], now = { dir: [0, 1, 0] };
  /** Sets the light to `at`: 0 to 5, with everything between. */
  const hour = (at) => {
    const i = Math.min(4, Math.max(0, Math.floor(at))), f = Math.min(1, Math.max(0, at - i)), k = f * f * (3 - 2 * f), a = HOURS[i], b = HOURS[i + 1];
    for (const c of cols) now[c] = (now[c] ??= new THREE.Color()).copy(A.set(a[c]).lerp(B.set(b[c]), k)); for (const n of nums) now[n] = a[n] + (b[n] - a[n]) * k; now.dir = a.dir.map((v, j) => v + (b.dir[j] - v) * k);
    U.top.value.copy(now.top); U.low.value.copy(now.low); U.shade.value.copy(now.shade); U.snow.value = now.snow; U.glow.value = now.glow; U.stars.value = now.stars; U.lights.value = now.lights; U.melt.value = now.melt;
    sun.color.copy(now.sun); sun.intensity = now.power; const l = Math.hypot(...now.dir); sun.target.position.set(1, 3, 1); sun.position.set(1 + (now.dir[0] / l) * 60, 3 + (now.dir[1] / l) * 60, 1 + (now.dir[2] / l) * 60);
    hemi.color.copy(now.up); hemi.groundColor.copy(now.down); hemi.intensity = now.fill; scene.fog.color.copy(now.far); scene.fog.near = 62 - now.mist * 42; scene.fog.far = 175 - now.mist * 65; stage.renderer.toneMappingExposure = now.expo; return now;
  };
  return { U, mats, scene, sky, sun, hour, now, std, trodden };
}
