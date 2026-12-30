// What is left of the picture for the game's place once notches, a TV's edge, thumbs, words and trays have had theirs. Only numbers in and
// numbers out, all in CSS pixels: pane.js asks, and eases what comes back, so that a tray that slides in moves the place and doesn't make it jump.

/**
 * Puts the game's own words for what it takes on the glass. `takes` is by name, so that a screen can ask pane.strip(name) where its tray goes:
 *   { score: { top: 60 } }                            a strip right across. Two on one side lie one after the other, in the order they're named
 *   { sides: { left: 40, right: 40 } }                several at once
 *   { map: { corner: 'top right', w: 200, h: 140 } }  a corner of what the strips leave
 *   { sign: { x: 300, y: 200, w: 90, h: 40 } }        any box on the glass
 *   { floor: { left: -99, right: -99 } }              less than nothing: here the place may go past a margin, to the edge of the glass at most
 *   { tray: null }                                    not there now
 * @returns {{ within: object, boxes: object[], named: Map<string, object> }}
 */
export function layTakes(takes, inner, glass) {
  const e = { l: inner.x, t: inner.y, r: inner.r, b: inner.b }, boxes = [], named = new Map(), all = Object.entries(takes ?? {}).filter(([, t]) => t && typeof t === 'object');
  const put = (name, x, y, w, h) => { const box = { x, y, w, h, r: x + w, b: y + h }; boxes.push(box); if (!named.has(name)) named.set(name, box); };
  for (const [, t] of all) { if (t.left < 0) e.l = Math.max(0, e.l + t.left); if (t.top < 0) e.t = Math.max(0, e.t + t.top); if (t.right < 0) e.r = Math.min(glass.w, e.r - t.right); if (t.bottom < 0) e.b = Math.min(glass.h, e.b - t.bottom); }
  const within = { x: e.l, y: e.t, w: e.r - e.l, h: e.b - e.t, r: e.r, b: e.b };
  for (const [name, t] of all) {
    if (t.top > 0) { put(name, e.l, e.t, e.r - e.l, t.top); e.t += t.top; }
    if (t.bottom > 0) { e.b -= t.bottom; put(name, e.l, e.b, e.r - e.l, t.bottom); }
    if (t.left > 0) { put(name, e.l, e.t, t.left, e.b - e.t); e.l += t.left; }
    if (t.right > 0) { e.r -= t.right; put(name, e.r, e.t, t.right, e.b - e.t); }
  }
  for (const [name, t] of all) { if (t.corner) put(name, /left/.test(t.corner) ? e.l : e.r - t.w, /top/.test(t.corner) ? e.t : e.b - t.h, t.w, t.h); else if ('x' in t) put(name, t.x, t.y, t.w, t.h); }
  return { within, boxes, named };
}

/**
 * The largest useful part of `within` that no box lies on. Useful for what: a thing `shape` times as wide as it is high should come out as big as it
 * can, so between two thumbs on a phone held sideways a square place gets the middle, and a long one the strip above them. With no shape said,
 * the most room, where a sliver more than 2.2 times as long as it's wide counts only up to there. A place pushed to one side looks lost, so one that
 * is off the middle has to be clearly larger to be taken.
 */
export function largest(within, boxes, shape = null) {
  const X = [within.x], R = [within.r], Y = [within.y], B = [within.b], whole = within.w * within.h || 1; let best = null, most = 0;
  for (const b of boxes) { X.push(b.x + b.w); R.push(b.x); Y.push(b.y + b.h); B.push(b.y); }
  const near = (list, lo, hi) => [...new Set(list)].filter((v) => v >= lo && v <= hi), xs = near(X, within.x, within.r), rs = near(R, within.x, within.r), ys = near(Y, within.y, within.b), bs = near(B, within.y, within.b);
  for (const x of xs) for (const r of rs) if (r > x) for (const y of ys) for (const b of bs) {
    const w = r - x, h = b - y; if (h <= 0) continue;
    const worth = (shape ? Math.min(w / shape, h) : Math.sqrt(Math.min(w, h * 2.2) * Math.min(h, w * 2.2))) * (1 + (0.04 * w * h) / whole - Math.abs((x + r - within.x - within.r) / within.w) / 4);      // of two that hold it as large, the roomier
    if (worth > most + 1e-9 && !boxes.some((o) => o.x < r - 1e-6 && o.x + o.w > x + 1e-6 && o.y < b - 1e-6 && o.y + o.h > y + 1e-6)) { most = worth; best = { x, y, w, h, r, b }; }
  }
  return best ?? { ...within };                            // all of it taken: then the place lies under something, which is better than nowhere
}
