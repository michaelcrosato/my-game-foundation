// The versions every tool and build uses, the same ones the owner's game matrix names (tech-v11, read 24 December 2026).
export const VERSIONS = { three: '0.186.1', rapier: '0.21.0' };
export const IMPORTS = {
  three: `https://cdn.jsdelivr.net/npm/three@${VERSIONS.three}/build/three.webgpu.js`,
  'three/webgpu': `https://cdn.jsdelivr.net/npm/three@${VERSIONS.three}/build/three.webgpu.js`,
  'three/tsl': `https://cdn.jsdelivr.net/npm/three@${VERSIONS.three}/build/three.tsl.js`,
  'three/addons/': `https://cdn.jsdelivr.net/npm/three@${VERSIONS.three}/examples/jsm/`,
  '@dimforge/rapier3d-compat': `https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@${VERSIONS.rapier}/dist/rapier.mjs`,
};
