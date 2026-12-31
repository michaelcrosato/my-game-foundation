// Does this page open three.js, and does it want a graphics card? Told by what it imports. "Some time between two and three" is only words.
//   needs3D(html) is { three, gpu }
// A page can import by a bare name ('three/webgpu') only if its import map says where that is. A flat game's page has such an import too: it
// lies in the base, and is never opened. With three.js put inside (build.mjs --offline) nothing is imported, and only the card is left to see.
export const THREE_IMPORT = /\b(?:from|import)\s*\(?\s*(["'`])(three(?:\/[^"'`\n]*)?|https?:\/\/[^"'`\s]*\/three[@./][^"'`\s]*)\1/;
export function needs3D(html) {
  const asked = [...html.matchAll(new RegExp(THREE_IMPORT, 'g'))].map((m) => m[2]), far = asked.filter((x) => x.startsWith('http')), map = html.match(/<script[^>]*\bimportmap\b[^>]*>([\s\S]*?)<\/script>/i)?.[1] ?? '';
  const three = far.length > 0 || (asked.length > 0 && /["']three(\/[^"']*)?["']\s*:/.test(map)); return { three, gpu: three || (!asked.length && /webgpu/i.test(html)) };
}
