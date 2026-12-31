// The shape of the hill: terraces, one square a step apart. Asked by the rules, the pointer and the pictures alike.
const { floor, max, min, abs } = Math;
export const STEP = 0.56;                                  // how high a terrace is
const soft = (t) => { const s = min(1, max(0, (t - 0.38) / 0.24)); return s * s * (3 - 2 * s); };
/** How high square (i, j) lies, also past the edges, where the hill rolls off. */
export function rise(w, i, j) {
  const ci = min(w.W - 1, max(0, i)), cj = min(w.D - 1, max(0, j)), out = max(abs(i - ci), 0), front = max(0, j - cj), back = max(0, cj - j);
  return w.lv[ci + cj * w.W] * STEP - out * 0.42 - front * 0.24 - back * 0.5;
}
export function groundAt(w, x, z) {
  const i = floor(x), j = floor(z), a = x < 0 || x > w.W - 1 ? x - i : soft(x - i), b = z > w.D - 1 || z < 0 ? z - j : soft(z - j), p = rise(w, i, j), q = rise(w, i + 1, j), r = rise(w, i, j + 1), s = rise(w, i + 1, j + 1);
  return (p + (q - p) * a) * (1 - b) + (r + (s - r) * a) * b;
}
export const STOREY = 0.62;
