// The layer that text, menus and the HUD are drawn on: a 2D canvas over the game, sized in CSS pixels.
// It knows how big words must be for where the player sits. It has no typeface, colours or frames of its own:
// the game sets those, and until it does everything shows in plain grey so nobody mistakes it for finished.

/** Nothing drawn after this shows, and it costs little: every call is still made and checked. Setting a canvas's width undoes it. */
export const cover = (ctx) => { ctx.beginPath(); ctx.rect(0, 0, 0, 0); ctx.clip(); };

export class Pane {
  constructor(env, canvas) {
    this.env = env; this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.w = 1; this.h = 1; this.dpr = 1; this.safe = { l: 0, t: 0, r: 0, b: 0 };
    this.font = null;                                      // set by the game: pane.font = '"Your Face", serif'
    this.log = null;                                       // the checks set this to a list to see what was written where
    this.touch = false; this.hush = false;
  }
  fit(w, h, dpr, safe, touch) {
    this.w = w; this.h = h; this.dpr = dpr; this.safe = safe; this.touch = touch;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; if (this.hush) cover(this.ctx); }
  }
  /** While it is quiet, words are measured and logged but not painted. */
  get quiet() { return this.hush; }
  set quiet(on) { if (on === this.hush) return; this.hush = on; if (on) cover(this.ctx); else this.canvas.width = this.canvas.width; }
  clear() { this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); if (this.log) this.log.length = 0; }
  /** 'phone-up', 'phone-side' or 'far': a TV across the room, which a laptop also gets, smaller. */
  get place() { const small = Math.min(this.w, this.h) < 520; return small ? (this.h > this.w ? 'phone-up' : 'phone-side') : 'far'; }
  /**
   * How tall words should be here, in CSS px. small, body, big and huge are roles, not a look.
   * Ten feet from a 1080p TV, body is 32 px; on a laptop about 21; on a phone 16 or more.
   */
  size(role = 'body') {
    const phone = this.place !== 'far', body = phone ? Math.max(16, Math.min(this.w, this.h) * 0.042) : Math.max(17, Math.min(this.h, this.w * 0.75) * 0.0296);
    return { small: Math.max(phone ? 13 : 14, body * 0.78), body, big: body * 1.6, huge: body * (phone ? 2.4 : 3.2) }[role] ?? body;
  }
  /** The part of the screen that nothing hides: inside notches, and a TV's cut-off edge. */
  get inner() {
    const edge = this.place === 'far' ? Math.min(this.w, this.h) * 0.045 : 12, s = this.safe;
    const l = Math.max(edge, s.l + 8), t = Math.max(edge, s.t + 8), r = Math.max(edge, s.r + 8), b = Math.max(edge, s.b + 8);
    return { x: l, y: t, w: this.w - l - r, h: this.h - t - b, r: this.w - r, b: this.h - b };
  }
  /** Loads a typeface made by tools/font.mjs and writes with it. More weights of one face: call it for each. */
  async useFace({ name, data, weight = '400' }, after = 'sans-serif') {
    const { env } = this, f = new env.FontFace(name, `url(${data})`, { weight: String(weight) });
    env.document.fonts?.add?.(await f.load());
    this.font = `"${name}", ${after}`;
  }
  face(size, weight = '') { return `${weight ? weight + ' ' : ''}${size}px ${this.font ?? 'sans-serif'}`; }
  measure(text, size, weight) { this.ctx.font = this.face(size, weight); return this.ctx.measureText(text).width; }
  /**
   * Writes words that fit. `max` is the widest they may be: they wrap when `lines` > 1, then shrink to `min`, then lose their end.
   * @returns {{ w:number, h:number, size:number, lines:string[] }}
   */
  text(words, x, y, { size = 'body', weight = '', color = '#888', align = 'left', base = 'alphabetic', max = Infinity, lines = 1, min = 0.7, gap = 1.25, edge = null, track = 0 } = {}) {
    const { ctx } = this;
    let px = typeof size === 'number' ? size : this.size(size);
    const least = px * min;
    if (track && 'letterSpacing' in ctx) ctx.letterSpacing = `${px * track}px`;
    let rows = this.rows(String(words), px, weight, max);
    while ((rows.length > lines || rows.some((r) => this.measure(r, px, weight) > max + 0.5)) && px > least) { px = Math.max(least, px * 0.95); rows = this.rows(String(words), px, weight, max); }
    let cut = false;
    if (rows.length > lines) { rows = rows.slice(0, lines); rows[lines - 1] += '…'; cut = true; }
    ctx.font = this.face(px, weight); ctx.textAlign = align; ctx.textBaseline = base;
    let wide = 0;
    rows.forEach((row, i) => {
      while (max < Infinity && row.length > 2 && ctx.measureText(row).width > max + 0.5) { row = row.replace(/…$/, '').slice(0, -1) + '…'; cut = true; }
      rows[i] = row;
      const yy = y + i * px * gap;
      if (edge) { ctx.strokeStyle = edge.color ?? '#000'; ctx.lineWidth = edge.width ?? px * 0.16; ctx.lineJoin = 'round'; ctx.strokeText(row, x, yy); }
      ctx.fillStyle = color; ctx.fillText(row, x, yy);
      wide = Math.max(wide, ctx.measureText(row).width);
    });
    if (track && 'letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (this.log) {
      const m = ctx.getTransform?.(), left = align === 'center' ? x - wide / 2 : align === 'right' || align === 'end' ? x - wide : x;
      const top = base === 'top' ? y : base === 'middle' ? y - px / 2 : y - px * 0.78, k = (m?.a ?? this.dpr) / this.dpr, j = (m?.d ?? this.dpr) / this.dpr;
      const straight = !m || (Math.abs(m.b) < 1e-6 && Math.abs(m.c) < 1e-6);
      this.log.push({ words: rows.join(' '), full: String(words), x: ((m?.e ?? 0) / this.dpr) + left * k, y: ((m?.f ?? 0) / this.dpr) + top * j, w: wide * k, h: (px + (rows.length - 1) * px * gap) * j, size: px * Math.min(k, j), cut, straight, alpha: ctx.globalAlpha });
    }
    return { w: wide, h: px + (rows.length - 1) * px * gap, size: px, lines: rows };
  }
  rows(text, px, weight, max) {
    const out = [];
    for (const para of text.split('\n')) {
      if (max === Infinity) { out.push(para); continue; }
      let row = '';
      for (const word of para.split(' ')) {
        const next = row ? row + ' ' + word : word;
        if (row && this.measure(next, px, weight) > max) { out.push(row); row = word; } else row = next;
      }
      out.push(row);
    }
    return out;
  }
}
