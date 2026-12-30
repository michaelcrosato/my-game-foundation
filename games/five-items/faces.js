// Faces. Everybody in the shop has one, big enough to read on a phone, and Nan has the best of them.
// r is half a head, in pixels; 0,0 is the middle of the head. look: where the eyes go, -1 to 1 each way.
// turn: which way the head is turned, [x, y] with y 1 for towards us and -1 for the back of it.
const TAU = Math.PI * 2;
const ell = (c, x, y, rx, ry, fill, rot = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); c.fill(); };
const arc = (c, x, y, r, a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
const bar = (c, x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
const NIGHT = '#17242e';

/** What a mood does to the brows (up, tilt), the lids and the mouth. */
const MOODS = {
  calm: { up: 0, tilt: 0, lid: 0, mouth: 'smile' }, glad: { up: 0.1, tilt: 0, lid: 0, mouth: 'grin' }, whee: { up: 0.2, tilt: 0, lid: 0, mouth: 'whee' }, sly: { up: 0.02, tilt: 0.22, lid: 0.4, mouth: 'smirk' },
  oh: { up: 0.24, tilt: -0.1, lid: 0, mouth: 'oh' }, grit: { up: -0.08, tilt: 0.26, lid: 0.12, mouth: 'grit' }, worry: { up: 0.12, tilt: -0.3, lid: 0, mouth: 'wobble' }, sad: { up: 0.04, tilt: -0.34, lid: 0.3, mouth: 'sad' },
  cross: { up: -0.06, tilt: 0.34, lid: 0.2, mouth: 'sad' }, sleep: { up: 0.02, tilt: 0, lid: 1, mouth: 'small' }, dizzy: { up: 0.1, tilt: -0.2, lid: 0, mouth: 'wobble', swirl: true },
};
function mouth(c, kind, x, y, r, lip) {
  if (kind === 'whee' || kind === 'grin') {
    const w = (kind === 'whee' ? 0.36 : 0.32) * r, h = (kind === 'whee' ? 0.46 : 0.3) * r; c.save(); c.beginPath(); c.moveTo(x - w, y - 0.1 * r); c.quadraticCurveTo(x, y - 0.02 * r, x + w, y - 0.1 * r); c.bezierCurveTo(x + w, y + h, x - w, y + h, x - w, y - 0.1 * r); c.closePath(); c.fillStyle = '#7a1426'; c.fill(); c.clip(); c.fillStyle = '#ffffff'; c.fillRect(x - w, y - 0.2 * r, w * 2, 0.19 * r); ell(c, x, y + h * 0.78, w * 0.66, 0.15 * r, '#f0788a'); c.restore();
    c.strokeStyle = lip; c.lineWidth = 0.06 * r; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - w, y - 0.1 * r); c.quadraticCurveTo(x, y - 0.02 * r, x + w, y - 0.1 * r); c.bezierCurveTo(x + w, y + h, x - w, y + h, x - w, y - 0.1 * r); c.stroke();
  } else if (kind === 'oh') { ell(c, x, y + 0.06 * r, 0.17 * r, 0.21 * r, lip); ell(c, x, y + 0.07 * r, 0.11 * r, 0.15 * r, '#7a1426'); }
  else if (kind === 'grit') { c.fillStyle = lip; c.beginPath(); c.roundRect(x - 0.32 * r, y - 0.1 * r, 0.64 * r, 0.27 * r, 0.1 * r); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(x - 0.27 * r, y - 0.05 * r, 0.54 * r, 0.17 * r, 0.05 * r); c.fill(); for (const q of [-0.13, 0, 0.13]) bar(c, x + q * r, y - 0.05 * r, x + q * r, y + 0.11 * r, 0.03 * r, '#b9c2d6'); }
  else if (kind === 'sad') arc(c, x, y + 0.24 * r, 0.24 * r, Math.PI * 1.2, Math.PI * 1.8, 0.09 * r, lip);
  else if (kind === 'wobble') { c.strokeStyle = lip; c.lineWidth = 0.09 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 0.24 * r, y + 0.06 * r); c.quadraticCurveTo(x - 0.12 * r, y - 0.08 * r, x, y + 0.04 * r); c.quadraticCurveTo(x + 0.12 * r, y + 0.14 * r, x + 0.24 * r, y + 0.02 * r); c.stroke(); }
  else if (kind === 'smirk') { c.strokeStyle = lip; c.lineWidth = 0.1 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 0.2 * r, y + 0.05 * r); c.quadraticCurveTo(x + 0.08 * r, y + 0.16 * r, x + 0.3 * r, y - 0.1 * r); c.stroke(); }
  else if (kind === 'small') ell(c, x, y + 0.03 * r, 0.1 * r, 0.08 * r, lip);
  else arc(c, x, y - 0.16 * r, 0.28 * r, Math.PI * 0.18, Math.PI * 0.82, 0.1 * r, lip);
}

/** Any head at all. style: curls (Nan's), bob, short, bald, long. hat and glasses are colours. */
export function head(c, r, { skin = '#f7cfae', hair = '#5a3a22', style = 'short', hat = null, glasses = null, flower = null, mood = 'calm', look = [0, 0], blink = false, turn = [0, 1], t = 0, lip = '#b5323f', cheeks = true } = {}) {
  const M = MOODS[mood] ?? MOODS.calm, [tx, ty] = turn, back = ty < -0.2, dx = tx * 0.42 * r, curls = style === 'curls', dark = '#cfd6e6', puff = (x, y, q) => { ell(c, x + 0.05 * r, y + 0.06 * r, q, q, curls ? dark : hair); ell(c, x, y, q, q, hair); };
  // the hair behind
  if (curls) { ell(c, -tx * 0.6 * r, (back ? -0.62 : -0.98) * r, 0.42 * r, 0.42 * r, dark); ell(c, -tx * 0.6 * r - 0.04 * r, (back ? -0.66 : -1.02) * r, 0.37 * r, 0.37 * r, hair); for (let i = 0; i < 9; i++) { const a = Math.PI * 0.86 + (i / 8) * Math.PI * 1.28; puff(Math.cos(a) * 0.86 * r, Math.sin(a) * 0.8 * r + 0.06 * r, 0.33 * r); } for (const s of [-1, 1]) puff(s * 0.88 * r, 0.3 * r, 0.27 * r); }
  else if (style === 'long') { ell(c, -tx * 0.1 * r, 0.2 * r, 1.02 * r, 1.1 * r, hair); } else if (style === 'bob') ell(c, -tx * 0.1 * r, 0.02 * r, 1.03 * r, 0.98 * r, hair);
  if (back) {
    ell(c, 0, 0, 0.92 * r, 0.92 * r, style === 'bald' ? skin : hair);
    if (curls) for (const [x, y, q] of [[-0.45, 0.4, 0.34], [0.1, 0.55, 0.36], [0.5, 0.3, 0.33], [-0.15, 0.1, 0.36], [0.35, -0.1, 0.32]]) puff(x * r, y * r, q * r);
    if (curls) { ell(c, 0.04 * r, 0.02 * r, 0.42 * r, 0.42 * r, dark); ell(c, 0, -0.03 * r, 0.38 * r, 0.38 * r, hair); arc(c, 0, -0.03 * r, 0.2 * r, 0.4, 4.4, 0.05 * r, dark); }
  } else {
    // the face, with its shadow side on the right
    ell(c, 0, 0.06 * r, 0.9 * r, 0.88 * r, '#00000022'); ell(c, 0, 0.04 * r, 0.88 * r, 0.86 * r, skin);
    c.save(); c.beginPath(); c.ellipse(0, 0.04 * r, 0.88 * r, 0.86 * r, 0, 0, TAU); c.clip(); c.globalAlpha *= 0.16; c.fillStyle = '#8a2c14'; c.beginPath(); c.arc(0, 0.04 * r, 1.2 * r, 0, TAU); c.arc(-0.26 * r, -0.12 * r, 0.98 * r, 0, TAU, true); c.fill('evenodd'); c.restore();
    if (!curls && style !== 'bald') { c.save(); c.beginPath(); c.ellipse(0, 0.04 * r, 0.93 * r, 0.9 * r, 0, 0, TAU); c.clip(); ell(c, -dx * 0.3 - 0.2 * r, -0.86 * r, 1.1 * r, 0.52 * r, hair, -0.14); c.restore(); }
    if (cheeks) for (const s of [-1, 1]) ell(c, dx * 0.8 + s * 0.55 * r, 0.32 * r, 0.17 * r, 0.13 * r, '#ee7f68aa');
    const lens = (glasses ? 0.31 : 0.24) * r, gap = 0.35 * r, ey = -0.04 * r + Math.max(0, -ty) * -0.1 * r;
    for (const s of [-1, 1]) {
      const x = dx + s * gap; if (glasses) ell(c, x, ey, lens + 0.075 * r, lens + 0.075 * r, glasses);
      ell(c, x, ey, lens, lens, '#ffffff');
      if (M.swirl) { c.strokeStyle = NIGHT; c.lineWidth = 0.06 * r; c.beginPath(); for (let q = 0; q < 14; q++) { const a = q * 0.75 + t * 6 * s, d = (q / 14) * lens * 0.86; c[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, ey + Math.sin(a) * d); } c.stroke(); }
      else if (blink || M.lid >= 1) { ell(c, x, ey, lens * 0.99, lens * 0.99, skin); arc(c, x, ey - 0.06 * r, lens * 0.66, Math.PI * 0.15, Math.PI * 0.85, 0.075 * r, NIGHT); }
      else {
        const px = x + look[0] * lens * 0.46, py = ey + look[1] * lens * 0.46; ell(c, px, py, lens * 0.52, lens * 0.56, NIGHT); ell(c, px - lens * 0.17, py - lens * 0.2, lens * 0.17, lens * 0.17, '#ffffff');
        if (M.lid) { c.save(); c.beginPath(); c.arc(x, ey, lens * 1.01, 0, TAU); c.clip(); c.fillStyle = skin; c.fillRect(x - lens, ey - lens, lens * 2, lens * 2 * M.lid * 0.9); bar(c, x - lens, ey - lens + lens * 1.8 * M.lid, x + lens, ey - lens + lens * 1.8 * M.lid, 0.05 * r, NIGHT); c.restore(); }
      }
      const by = ey - lens - (0.13 + M.up) * r; bar(c, x - 0.19 * r, by - s * M.tilt * -0.3 * r * -1, x + 0.19 * r, by + s * M.tilt * -0.3 * r * -1 * -1, 0.095 * r, curls ? '#aab4cc' : hair === '#f0e2c0' ? '#c9a45c' : hair);
    }
    if (glasses) bar(c, dx - gap + lens, ey, dx + gap - lens, ey, 0.07 * r, glasses);
    ell(c, dx * 1.25, 0.25 * r, 0.13 * r, 0.1 * r, '#e08d6e'); mouth(c, M.mouth, dx * 1.05, 0.52 * r, r, lip);
    if (curls) for (const s of [-1, 1]) puff(s * 0.8 * r - dx * 0.2, -0.44 * r, 0.25 * r);
  }
  if (hat) { const y = -0.62 * r, hx = -tx * 0.08 * r; ell(c, hx, y + 0.05 * r, 0.98 * r, 0.27 * r, '#0b1526'); ell(c, hx, y, 0.96 * r, 0.24 * r, hat); c.fillStyle = hat; c.beginPath(); c.ellipse(hx, y - 0.02 * r, 0.7 * r, 0.62 * r, 0, Math.PI, TAU); c.fill(); c.fillStyle = flower ? '#e8371c' : '#ffffff55'; c.fillRect(hx - 0.7 * r, y - 0.17 * r, 1.4 * r, 0.14 * r); }
  if (flower) { const x = (0.5 - tx * 0.1) * r, y = -0.78 * r; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ell(c, x + Math.cos(a) * 0.15 * r, y + Math.sin(a) * 0.15 * r, 0.11 * r, 0.11 * r, flower); } ell(c, x, y, 0.1 * r, 0.1 * r, '#ffffff'); }
}
export const NAN = { skin: '#fbd3b4', hair: '#ffffff', style: 'curls', hat: '#22314e', glasses: '#e9a51a', flower: '#ffcf1a', lip: '#c4213a' };
export const nanHead = (c, r, more = {}) => head(c, r, { ...NAN, ...more });

/** Nan as a picture: head and shoulders, looking out of a round window. */
export function portrait(c, x, y, R, { ground = '#ffcf1a', rim = '#ffffff', scarf = ['#1d3fbf', '#ffffff'], ...how } = {}) {
  const bob = how.mood === 'whee' ? Math.sin((how.t ?? 0) * 22) * R * 0.03 : how.mood === 'sleep' ? Math.sin((how.t ?? 0) * 1.6) * R * 0.03 : Math.sin((how.t ?? 0) * 2.2) * R * 0.012;
  c.save(); c.translate(x, y); ell(c, 0, 0, R, R, rim); ell(c, 0, 0, R * 0.93, R * 0.93, ground);
  c.save(); c.beginPath(); c.rect(-R * 1.4, -R * 2, R * 2.8, R * 2); c.arc(0, 0, R * 0.93, 0, Math.PI); c.closePath(); c.clip();
  ell(c, 0, R * 1.08, R * 0.82, R * 0.62, '#ae2410'); ell(c, -R * 0.06, R * 1.08, R * 0.76, R * 0.6, '#e8371c');
  for (let i = 0; i < 5; i++) { c.fillStyle = scarf[i % scarf.length]; c.save(); c.translate((i - 2) * R * 0.2, R * (0.6 + bob * 0 - Math.abs(i - 2) * 0.035)); c.rotate((i - 2) * -0.16); c.fillRect(-R * 0.11, -R * 0.13, R * 0.22, R * 0.27); c.restore(); }
  c.translate(0, R * 0.02 + bob); c.rotate(how.tip ?? 0); nanHead(c, R * 0.63, how); c.restore(); c.restore();
}
/** Two eyes and a mouth for a thing: what has a face is what you came for. */
export function peep(c, s, { look = [0, 0], glad = false, blink = false, y = 0, wide = 0.15 } = {}) {
  for (const q of [-1, 1]) { const x = q * wide * s; ell(c, x, y * s, 0.1 * s, 0.115 * s, '#ffffff'); if (blink) { ell(c, x, y * s, 0.1 * s, 0.115 * s, '#17242e33'); bar(c, x - 0.06 * s, y * s, x + 0.06 * s, y * s, 0.03 * s, NIGHT); } else ell(c, x + look[0] * 0.04 * s, y * s + look[1] * 0.045 * s, 0.055 * s, 0.062 * s, NIGHT); }
  if (glad) { c.fillStyle = '#7a1426'; c.beginPath(); c.arc(0, (y + 0.13) * s, 0.085 * s, 0, Math.PI); c.fill(); } else arc(c, 0, (y + 0.11) * s, 0.055 * s, 0.3, Math.PI - 0.3, 0.032 * s, NIGHT);
}
