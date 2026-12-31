// Words to talk with: a line that comes out letter by letter, words wrapped with some of them marked, room for a bubble beside whoever speaks, and
// answers to pick from in the middle of play. It draws nothing and has no look, no voice and no story: letters, paper and colours are the game's.
//
// In rules.js, on plain data that is kept and replayed like the rest of the world:
//   const l = typeOn(line, { dt, speed: 40, press });       line: { text, n, t }. l.full when all of it is out, l.press when that press is still to be used
//   const c = choose(list, answers.length, { dt, y, answer, press, tap });        list: {}. c.pick is the answer that was picked, or -1
// In screens.js and show.js:
//   const laid = lay(pane, text, { max: 400, size });       wrapped, and measured: laid.w, laid.h
//   for (const r of out(laid, line.n, { x, y })) pane.text(r.words, r.x, r.y, { size: laid.size, color: r.mark ? RED : INK });
//   const b = bubble({ w, h }, head, { inside: pane.inner });      where the paper goes, and its tail
//   seat.project = overAnswers(app, () => rows, project);          which of the answers drawn at `rows` the pointer or thumb is on, as `answer`
//
// Marked words are written {id|like this}: a name, something to pass on. The id is yours. plain(text) is the line without the marks, marked(text) the ids.
const MARK = /\{([\w-]+)\|([^}]*)\}/g, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const plain = (text) => text.replace(MARK, '$2');
export const marked = (text) => [...text.matchAll(MARK)].map((m) => m[1]);

// ---- for the rules ----
/**
 * Lets a line come out. `line` is any plain thing with a `text`: how many letters are out is kept in it as `n`, and for how many seconds it has been going as `t`,
 * so set both to 0 when the text changes. A press brings out the rest at once, and is used up by that; but not in the first moment, or the press that
 * asked for this line would finish it too. @returns {{ full:boolean, press:boolean }}
 */
export function typeOn(line, { dt, speed = 40, press = false, deaf = 0.12 }) {
  const all = plain(line.text).length; line.n ??= 0; line.t = (line.t ?? 0) + dt; if (line.n >= all) return { full: true, press };
  line.n = press && line.t > deaf ? all : Math.min(all, line.n + speed * dt); return { full: line.n >= all, press: false };
}
/**
 * A list of answers, worked in the middle of play by whatever the player holds. `list` is plain data and starts as {}; `list.at` is the one in focus.
 * y: a stick or keys, -1 to 1, which go on turning while they are held. answer: what the pointer is on, from overAnswers, or -1. It takes the focus only when
 * it comes to another one, so a mouse that lies there doesn't hold on to it. press picks what has the focus; tap, a click or a finger, what is under it.
 * @returns {{ turned:boolean, pick:number }}
 */
export function choose(list, count, { dt, y = 0, answer = -1, press = false, tap = false, wait = 0.32, every = 0.14 }) {
  const way = Math.abs(y) > 0.5 ? Math.sign(y) : 0, on = answer >= 0 && answer < count; let turned = false; list.at = clamp(list.at ?? 0, 0, Math.max(0, count - 1)); list.held = way ? (list.held ?? 0) + dt : 0;
  if (way && count && (list.was !== way || list.held > wait)) { list.at = (list.at + way + count) % count; list.held = list.was === way ? wait - every : 0; turned = true; } list.was = way;
  if (on && answer !== list.seen) list.at = answer; list.seen = answer; return { turned, pick: tap && on ? answer : press && count ? list.at : -1 };
}

// ---- for the show ----
/** Which of these boxes is at this place: the one it is in, or else the nearest within `near` px, since a thumb that nearly hit has hit. -1 when none is. */
export function answerAt(boxes, x, y, near = 30) {
  let best = -1, low = near; for (const [i, b] of boxes.entries()) { const off = Math.max(b.y - y, y - b.y - b.h, b.x - x, x - b.x - b.w); if (off <= 0) return i; if (off < low) { low = off; best = i; } } return best;
}
/**
 * For seat.project: the game's own project, or none, and beside what that says `answer`, so that the rules hear which one is pointed at. (Menus, `ui`, don't
 * listen while a play goes on, and what they hear is on no tape.) `boxes` gives the answers' boxes as they were last drawn, in CSS px: none when there are none.
 */
export const overAnswers = (view, boxes, project = null, near = 30) => (u, v) => { const answer = answerAt(boxes() ?? [], u * view.w, v * view.h, near), at = project?.(u, v); return at || answer >= 0 || !project ? { ...at, answer } : null; };

const kept = new WeakMap();                                // a line is laid out once, not sixty times a second
/**
 * Wraps a text and measures it. Laid out whole, so no word jumps to the next line while it is being typed. With `lines` it gets smaller, down to `min` of its size,
 * until it needs no more than that; `laid.over` says that it still does. @returns {{ rows:{ w:number, runs:object[] }[], w:number, h:number, size:number, gap:number, max:number, over:boolean }}
 */
export function lay(pane, text, { max, size = 'body', weight = '', gap = 1.28, lines = Infinity, min = 0.7 }) {
  const full = typeof size === 'number' ? size : pane.size(size), key = [text, max, full, weight, gap, lines, min, pane.font].join('|'); let book = kept.get(pane); if (!book) kept.set(pane, (book = new Map())); if (book.has(key)) return book.get(key);
  let px = full, rows = wrap(pane, text, px, weight, max); while (rows.length > lines && px > full * min) { px = Math.max(full * min, px * 0.95); rows = wrap(pane, text, px, weight, max); }
  const laid = { rows, size: px, gap, max, w: Math.max(...rows.map((r) => r.tight)), h: px * (1 + (rows.length - 1) * gap), over: rows.length > lines }; if (book.size > 60) book.clear(); book.set(key, laid); return laid;
}
function wrap(pane, text, px, weight, max) {
  const wide = (t) => pane.measure(t, px, weight), bits = []; let last = 0; for (const m of text.matchAll(MARK)) { bits.push([text.slice(last, m.index), null], [m[2], m[1]]); last = m.index + m[0].length; } bits.push([text.slice(last), null]);
  // words with the space behind them; what stands together without one, like a marked word and its full stop, stays together
  const glued = []; let open = false; for (const [t, mark] of bits) for (const p of t.split(/(?<= )|(?<=\n)/)) if (p) { if (open) glued.at(-1).push([p, mark]); else glued.push([[p, mark]]); open = !/[ \n]$/.test(p); }
  const rows = [[]]; let so = 0; for (const g of glued) { const all = g.reduce((s, [p]) => s + wide(p), 0), tight = g.reduce((s, [p], i) => s + wide(i === g.length - 1 ? p.trimEnd() : p), 0); if (so && so + tight > max) { rows.push([]); so = 0; } rows.at(-1).push(...g); so += all; if (g.at(-1)[0].endsWith('\n')) { rows.push([]); so = 0; } }
  let from = 0; return rows.map((row) => {
    const runs = []; for (const [p, mark] of row) { if (runs.length && runs.at(-1).mark === mark) runs.at(-1).words += p; else runs.push({ words: p, mark }); }
    let x = 0; for (const r of runs) { r.x = x; r.from = from; from += r.words.length; r.words = r.words.replace('\n', ''); x += wide(r.words); }
    const end = runs.at(-1); return { runs, w: row.reduce((s, [p]) => s + wide(p.replace('\n', '')), 0), tight: end ? end.x + wide(end.words.trimEnd()) : 0 };
  });
}
/** The runs of a text that are out so far, each with its place: { words, mark, x, y }, y at the foot of the letters. x, y is where the first line begins; align goes by `max`. */
export function* out(laid, n = Infinity, { x = 0, y = 0, align = 'left' } = {}) {
  for (const [i, row] of laid.rows.entries()) { const left = align === 'center' ? (laid.max - row.w) / 2 : align === 'right' ? laid.max - row.w : 0; for (const r of row.runs) { const words = r.words.slice(0, Math.max(0, Math.floor(n) - r.from)); if (!words) return; yield { words, mark: r.mark, x: x + left + r.x, y: y + i * laid.size * laid.gap }; } }
}

const lap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)), FACES = { up: 'down', down: 'up', left: 'right', right: 'left' };
/**
 * Where a bubble of this size goes: beside whoever speaks, never over them, over `clear` (other bubbles, a HUD) or past `inside`. `who` is { x, y, r }: the middle
 * of their head on the glass and how big it is; somebody out of sight speaks from the edge. The first of `sides` with room is taken, and `was`, the side it had
 * before, while there is room, or a bubble would hop about while they walk. @returns {{ x:number, y:number, w:number, h:number, side:string, fits:boolean, tail:{ edge:string, at:number, x:number, y:number } }}
 * tail: from `at` along that edge of the bubble (an x on the top or bottom, a y on a side) to the point x, y at their head.
 */
export function bubble({ w, h }, who, { inside, clear = [], gap = 14, corner = 12, sides = ['up', 'right', 'left', 'down'], was = null }) {
  const { r = 0 } = who, x1 = inside.x + inside.w, y1 = inside.y + inside.h, X = clamp(who.x, inside.x, x1), Y = clamp(who.y, inside.y, y1), near = Math.max(r, 6), head = { x: X - near, y: Y - near, w: 2 * near, h: 2 * near }, off = r + gap;
  const inX = (x) => clamp(x, inside.x, Math.max(inside.x, x1 - w)), inY = (y) => clamp(y, inside.y, Math.max(inside.y, y1 - h)); let best = null;
  for (const side of was && sides.includes(was) ? [was, ...sides] : sides) for (const slide of [0, -0.4, 0.4]) {
    const b = { x: inX(side === 'left' ? X - off - w : side === 'right' ? X + off : X - w * (0.5 - slide)), y: inY(side === 'up' ? Y - off - h : side === 'down' ? Y + off : Y - h * (0.5 - slide)), w, h, side }, bad = lap(b, head) * 9 + clear.reduce((s, c) => s + lap(b, c), 0);
    if (!best || bad < best.bad) best = { ...b, bad }; if (!bad) break;
  }
  const { bad, ...b } = best, flat = b.side === 'up' || b.side === 'down', at = flat ? clamp(X, b.x + corner, b.x + w - corner) : clamp(Y, b.y + corner, b.y + h - corner);
  return { ...b, fits: !bad, tail: { edge: FACES[b.side], at, x: flat ? X : b.side === 'left' ? X - r : X + r, y: flat ? (b.side === 'up' ? Y - r : Y + r) : Y } };
}
