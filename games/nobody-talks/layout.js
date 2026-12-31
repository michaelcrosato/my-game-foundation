// Where the picture and the words go, for each screen: the show frames by it and the screens write by it.
export function layout(pane, w) {
  const L = plan(pane, w); if (!w?.talk?.flip || L.roof || pane.place === 'phone-up') return L;           // somebody on the left talks from the left: the words change sides
  const W = pane.w, I = pane.inner, turn = (b) => ({ ...b, x: I.x + (I.r - (b.x + b.w)) }); return { ...L, flip: true, scene: { ...L.scene, x: W - L.scene.w }, bubble: { ...turn(L.bubble), x: I.x, w: L.picks.w }, picks: turn(L.picks), tail: 'right' };
}
function plan(pane, w) {
  const W = pane.w, H = pane.h, I = pane.inner, at = pane.place, T = w?.talk, roof = w && ['carry', 'beam', 'lit', 'dawn'].includes(w.phase) && w.me.f === 5 || w?.phase === 'end';
  if (roof) return at === 'phone-up' ? { roof, scene: { x: 0, y: H * 0.25, w: W, h: H * 0.75 }, bubble: { x: I.x, y: I.y + 34, w: I.w, h: H * 0.2 }, picks: { x: I.x, y: H * 0.62, w: I.w, h: H * 0.3 }, tail: 'down' } : { roof, scene: { x: 0, y: 0, w: W, h: H }, bubble: { x: W * 0.24, y: I.y + pane.size('small'), w: W * 0.52, h: H * 0.2 }, picks: { x: W * 0.24, y: H * 0.7, w: W * 0.52, h: H * 0.25 }, tail: 'down' };
  if (at === 'phone-up') return { scene: { x: 0, y: H * 0.235, w: W, h: H * 0.32 }, bubble: { x: I.x, y: I.y + 22, w: I.w, h: H * 0.19 }, picks: { x: I.x, y: H * 0.575, w: I.w, h: I.b - H * 0.575 }, tail: 'down' };
  if (at === 'phone-side') return { scene: { x: 0, y: 0, w: W * 0.47, h: H }, bubble: { x: W * 0.485, y: I.y + 14, w: I.r - W * 0.485 - (pane.touch ? 56 : 0), h: H * 0.3 }, picks: { x: W * 0.485, y: H * 0.40, w: I.r - W * 0.485, h: I.b - H * 0.40 }, tail: 'left' };
  return { scene: { x: 0, y: 0, w: W * 0.57, h: H }, bubble: { x: W * 0.565, y: H * 0.13, w: I.r - W * 0.565, h: H * 0.3 }, picks: { x: W * 0.565, y: H * 0.475, w: I.r - W * 0.565, h: I.b - H * 0.475 }, tail: 'left' };
}
