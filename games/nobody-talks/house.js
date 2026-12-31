// Number Nine, cut open: every room in its own colours as if by daylight. The show lays the dark and the candles over it.
import { ell, box, cut, ink, bend } from './people.js';
const { sin, cos, PI, max, min, floor } = Math;
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const form = (c, d, fill) => { c.beginPath(); d(c); c.fillStyle = fill; c.fill(); };
const mul = (c, a, f) => { c.save(); c.globalAlpha *= a; f(); c.restore(); };

export const WALLS = { lodge: '#4f8f78', bakery: '#ecd2a4', juno: '#4f62b4', rook: '#2f7a80', teo: '#dda244', room: '#b95f55', hettie: '#dd8792', ilya: '#8a9dba', attic: '#a87c5c' };
const FLOOR = { lodge: '#8a6446', bakery: '#b98a66', juno: '#7a6aa8', rook: '#7c5a42', teo: '#8e5a38', room: '#7c4636', hettie: '#a86a58', ilya: '#7d7f8f' };
const X0 = 54, X1 = 214;                                   // a room on the right, from its wall to the house's

/** The outline of the house, for clipping. */
export function outline(c) { c.beginPath(); c.moveTo(-226, 6); c.lineTo(-226, -396); c.lineTo(-234, -396); c.lineTo(-234, -404); c.lineTo(-222, -404); c.lineTo(-90, -500); c.lineTo(-90, -506); c.lineTo(90, -506); c.lineTo(90, -500); c.lineTo(222, -404); c.lineTo(234, -404); c.lineTo(234, -396); c.lineTo(226, -396); c.lineTo(226, 6); c.closePath(); }

const planks = (c, x, y, w, h, col, r) => { box(c, x, y, w, h, col); mul(c, 0.25, () => { for (let i = 0, a = x; a < x + w; i++) { a += 14 + r() * 20; if (a < x + w) box(c, a, y, 0.7, h, '#20101a'); } box(c, x, y, w, 1.1, '#ffffff'); }); };
const frame = (c, x, y, w, h, wood, inside) => { box(c, x - 1.6, y - 1.6, w + 3.2, h + 3.2, wood, 0.6); box(c, x, y, w, h, inside); };
const shelf = (c, x, y, w, col) => { box(c, x, y, w, 2, col); mul(c, 0.3, () => box(c, x, y + 2, w, 1.4, '#1c1020')); };
const books = (c, x, y, w, r, cols) => { let a = x; while (a < x + w - 3) { const bw = 1.8 + r() * 2, bh = 7 + r() * 5; box(c, a, y - bh, bw, bh, cols[floor(r() * cols.length)]); a += bw + 0.3; } };
const pot = (c, x, y, col, leaf, k = 1) => { for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.36; bend(c, x, y - 7 * k, x + cos(a) * 8 * k, y - 9 * k + sin(a) * 9 * k, x + cos(a) * 13 * k, y - 8 * k + sin(a) * 10 * k + 2, 2.4 * k, leaf); } cut(c, [[x - 5 * k, y - 8 * k], [x + 5 * k, y - 8 * k], [x + 3.6 * k, y], [x - 3.6 * k, y]], col); box(c, x - 5.8 * k, y - 9 * k, 11.6 * k, 2.4 * k, col); };
export const WINDOWS = [[-104, -62, 30, 36, 0], [150, -64, 0, 0, 0], [-104, -160, 34, 34, 1], [98, -164, 28, 32, 1], [-112, -262, 30, 40, 2], [118, -266, 40, 46, 2], [-122, -362, 34, 38, 3], [142, -364, 34, 40, 3]].filter((w) => w[2]);

function room(c, name, y, f, right) {
  // drawn as a room on the right; the left ones are turned over, so that both have their door by the stairs
  const r = seeded(name.length * 971 + name.charCodeAt(0) * 37), wall = WALLS[name], w = X1 - X0; c.save(); if (!right) c.scale(-1, 1); c.beginPath(); c.rect(X0 - 4, y - 90, w + 4, 96); c.clip();
  box(c, X0 - 4, y - 90, w + 4, 92, wall); mul(c, 0.16, () => { const g = c.createLinearGradient(0, y - 90, 0, y); g.addColorStop(0, '#1c1030'); g.addColorStop(0.4, 'rgba(28,16,48,0)'); c.fillStyle = g; c.fillRect(X0 - 4, y - 90, w + 4, 90); });
  const L = (x, yy, ww, h, col, rr) => box(c, x, y + yy, ww, h, col, rr), E = (x, yy, rx, ry, col, a) => ell(c, x, y + yy, rx, ry, col, a), I = (pts, ww, col) => ink(c, pts.map(([a, b]) => [a, y + b]), ww, col), B = (a, b, d, e, g, h, ww, col) => bend(c, a, y + b, d, y + e, g, y + h, ww, col), C = (pts, col) => cut(c, pts.map(([a, b]) => [a, y + b]), col);
  if (name === 'lodge') {
    mul(c, 0.5, () => { for (let i = 0; i < 9; i++) L(X0 + i * 19 - 4, -90, 9, 90, '#5fa08a'); }); L(X0 - 4, -30, w + 4, 30, '#33604f'); L(X0 - 4, -32, w + 4, 2.6, '#86b89f');
    L(118, -76, 62, 34, '#8a5a34', 1.5); L(120, -74, 58, 30, '#a9743f'); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const x = 124.4 + i * 6.2, yy = -70 + j * 9.6; E(x, yy, 0.9, 0.9, '#5a3820'); if (i !== 4 || j !== 1) { I([[x, yy + 1], [x, yy + 5.6]], 1, '#f0c55c'); E(x, yy + 6, 1.3, 1.3, '#f0c55c'); } }
    L(188, -84, 20, 26, '#f6eedb', 1); L(188, -84, 20, 7, '#c9493f', 1); for (let i = 0; i < 12; i++) L(190.4 + (i % 4) * 4.4, -74 + floor(i / 4) * 4.6, 2.4, 2, '#8d8390');
    L(168, -27, 44, 4, '#6e4527', 1); L(172, -23, 4, 23, '#5c3820'); L(204, -23, 4, 23, '#5c3820'); L(180, -31, 14, 4, '#c9493f', 0.8); L(181.4, -34, 12, 3, '#f6eedb', 0.6); L(199, -39, 6, 12, '#e9b44a', 2); E(202, -41, 5, 3, '#f6d98a'); 
    form(c, (q) => { q.moveTo(108, y); q.lineTo(108, y - 24); q.quadraticCurveTo(108, y - 42, 122, y - 42); q.quadraticCurveTo(136, y - 42, 136, y - 24); q.lineTo(136, y); }, '#a8473e'); L(104, -20, 7, 17, '#8e362f', 3); L(133, -20, 7, 17, '#8e362f', 3); L(110, -17, 24, 9, '#c45c4e', 3); L(107, -3, 3, 3, '#3a2218'); L(134, -3, 3, 3, '#3a2218');
    I([[66, 0], [69, -52]], 1.8, '#c79a5e'); C([[62, 0], [71, 0], [69, -9], [64, -9]], '#e8dcc0'); L(72, -12, 11, 12, '#8fa6b0', 1); E(77.4, -12, 5.6, 1.4, '#dfe9ec'); E(92, -1.4, 6, 1.6, '#f2ede0'); C([[88, -2.4], [96, -2.4], [98, -4.2], [96, -1.2]], '#9fb3c4');
  } else if (name === 'bakery') {
    mul(c, 0.5, () => { for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) box(c, X0 - 4 + i * 11 + (j % 2) * 5, y - 88 + j * 8, 10, 7, r() > 0.5 ? '#fff3d6' : '#e2bf8a', 0.6); }); L(X0 - 4, -30, w + 4, 30, '#c97f55');
    form(c, (q) => { q.moveTo(158, y); q.lineTo(158, y - 48); q.quadraticCurveTo(186, y - 78, 214, y - 48); q.lineTo(214, y); }, '#a4503c'); mul(c, 0.5, () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) L(159 + i * 10 + (j % 2) * 5, -50 + j * 5.6, 9, 4.4, r() > 0.5 ? '#c4644a' : '#8a3f33', 0.5); });
    form(c, (q) => { q.moveTo(172, y - 14); q.lineTo(172, y - 28); q.quadraticCurveTo(187, y - 46, 202, y - 28); q.lineTo(202, y - 14); }, '#3a1a18'); L(168, -14, 38, 3.4, '#6b3327'); L(180, -90, 14, 26, '#a4503c');
    shelf(c, 74, y - 60, 62, '#8a5530'); shelf(c, 74, y - 44, 62, '#8a5530'); for (let i = 0; i < 6; i++) { E(80 + i * 10, -63, 4.6, 3.2, i % 2 ? '#d99346' : '#c77d34'); I([[77.5 + i * 10, -65], [79.5 + i * 10, -62.5]], 0.6, '#f6cf8c'); } for (let i = 0; i < 4; i++) { L(77 + i * 15, -50, 9, 6, '#e9dcc4', 1); I([[78 + i * 15, -51], [85 + i * 15, -54]], 1.6, '#c77d34'); }
    L(72, -22, 74, 4, '#d9a86a', 1); L(77, -18, 4, 18, '#a87440'); L(137, -18, 4, 18, '#a87440'); for (let i = 0; i < 9; i++) E(78 + i * 7.6, -24.4, 3.4, 2.7, '#fbeccb'); for (let i = 0; i < 7; i++) E(83 + i * 7.6, -28, 3.2, 2.4, '#fff5dc');
    form(c, (q) => { q.ellipse(70, y - 8, 9, 10, 0, 0, 7); }, '#e8d8b6'); form(c, (q) => { q.ellipse(66, y - 17, 5, 4, 0, 0, 7); }, '#d8c49a'); L(148, -30, 11, 30, '#8fb0b4', 2); E(153, -31, 7, 3, '#b9d2d4'); L(151, -46, 3.4, 15, '#6f8d92'); L(146, -47, 14, 5, '#6f8d92', 1.4);
  } else if (name === 'juno') {
    for (let i = 0; i < 26; i++) { const x = X0 + r() * w, yy = -86 + r() * 60, s = 1 + r() * 1.7; star(c, x, y + yy, s, '#ffe58a'); } E(196, -72, 9, 9, '#ffcf5e'); E(199.6, -74, 8, 8, wall); I([[116, -90], [116, -72]], 0.5, '#dfe5ff'); E(116, -68, 5.6, 5.6, '#f0804a'); c.lineWidth = 1.3; c.strokeStyle = '#ffd7a0'; c.beginPath(); c.ellipse(116, y - 68, 9.4, 2.4, -0.3, 0, 7); c.stroke(); I([[142, -90], [142, -78]], 0.5, '#dfe5ff'); E(142, -75, 3.6, 3.6, '#58c4b0'); 
    // a bed that is a rocket
    L(152, -20, 52, 12, '#f4f0ea', 3); C([[204, -36], [214, -21], [204, -6]], '#e8463c'); L(150, -34, 6, 34, '#d9dfec', 2); C([[150, -8], [140, 0], [156, 0]], '#e8463c'); L(156, -25, 48, 9, '#3a8fd0', 3); for (let i = 0; i < 4; i++) star(c, 163 + i * 11, y - 20.6, 1.8, '#fff'); L(190, -31, 14, 8, '#fffaf0', 3); L(154, -8, 50, 4, '#b9c3d8'); L(158, -4, 3, 4, '#8791a8'); L(197, -4, 3, 4, '#8791a8');
    L(118, -20, 22, 20, '#c99a5e', 1); L(120, -18, 18, 1, '#a87c44'); E(124.6, -12, 3, 3, '#58c4b0'); E(133, -12, 2.4, 2.4, '#e8463c'); L(121, -7, 15, 3, '#8a6434'); L(126, -34, 3, 14, '#9fb0c8'); L(121, -37, 13, 5, '#7d8fae', 2);
    for (const [x, yy, cc] of [[62, -66, '#fff'], [68, -50, '#ffe9ba']]) { L(x, yy, 14, 11, cc); C([[x + 7, yy + 2], [x + 9, yy + 7], [x + 5, yy + 7]], '#e8463c'); } E(108, -2.4, 3.6, 2.4, '#ffcf5e'); L(98, -5, 6, 5, '#e8463c'); L(100.6, -9, 6, 5, '#58c4b0');
  } else if (name === 'rook') {
    for (let i = 0; i < 12; i++) L(X0 - 4 + i * 14, -90, 0.8, 90, '#1f5a60'); L(X0 - 4, -26, w + 4, 26, '#6b4a34'); L(X0 - 4, -28, w + 4, 2.6, '#a87a4e');
    frame(c, 62, y - 74, 24, 17, '#c99a4e', '#a9cdd2'); C([[64, -60], [84, -60], [84, -63], [64, -62]], '#2f6a8a'); C([[72, -62], [73, -73], [80, -63]], '#fff'); frame(c, 136, y - 78, 13, 17, '#c99a4e', '#e8d8c0'); E(142.6, -70, 3.4, 4, '#d99c7a'); form(c, (q) => q.ellipse(142.6, y - 72, 4.6, 4, 0, PI, 0), '#7a4a34'); C([[137, -61], [148, -61], [146, -66], [139, -66]], '#c94a5a');
    E(196, -70, 8, 8, '#c99a4e'); E(196, -70, 6.2, 6.2, '#fdf6e4'); I([[196, -70], [199.4, -74]], 0.8, '#c9493f'); shelf(c, 178, y - 50, 32, '#8a5a34'); books(c, 180, y - 50, 18, r, ['#c9493f', '#e9b44a', '#2a4a6a', '#f0e6d0']); L(200, -57, 8, 7, '#e8dcc0', 1);
    form(c, (q) => { q.moveTo(180, y); q.lineTo(180, y - 26); q.quadraticCurveTo(181, y - 40, 194, y - 40); q.quadraticCurveTo(207, y - 40, 208, y - 26); q.lineTo(208, y); }, '#3a4f80'); L(176, -18, 7, 16, '#2c3d66', 3); L(205, -18, 7, 16, '#2c3d66', 3); L(182, -16, 24, 8, '#4f68a4', 3); I([[60, 0], [63, -30]], 2, '#c99a5e'); B(66, -2, 74, -14, 66, -24, 2, '#d9c08a'); E(66, -3, 6, 3, '#d9c08a'); 
  } else if (name === 'teo') {
    mul(c, 0.5, () => { for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) { const x = X0 + i * 14 + (j % 2) * 7, yy = y - 82 + j * 13; ell(c, x, yy, 1.8, 2.6, '#f2c674'); ell(c, x, yy - 4, 1.1, 1.6, '#c98a30'); } }); L(X0 - 4, -20, w + 4, 20, '#a86a34'); L(X0 - 4, -22, w + 4, 2.4, '#f2d090');
    // the piano, and the board that hears for him
    L(176, -46, 32, 46, '#3b2430', 1.4); L(173, -48.6, 37, 3.4, '#573444', 1); L(166, -25, 14, 4, '#573444', 0.6); L(166, -27.4, 12, 2.6, '#fff8ea'); for (let i = 0; i < 6; i++) L(167 + i * 2, -27.4, 0.9, 1.4, '#20141c'); L(168, -21, 3, 21, '#3b2430'); L(182, -41, 20, 11, '#573444'); L(184, -42, 16, 10, '#fff8ea'); mul(c, 0.7, () => { for (let i = 0; i < 4; i++) I([[186, -40 + i * 2.2], [198, -40 + i * 2.2]], 0.4, '#5a4650'); }); L(180, -58, 5, 9.4, '#c9843a', 1); C([[178, -49], [187, -49], [184.6, -60], [180.4, -60]], '#a8642a'); I([[182.6, -51], [185, -59]], 0.6, '#f6e0a8'); E(202, -53, 3.8, 4.6, '#f4efe6'); C([[197, -48.6], [207, -48.6], [205, -52], [199, -52]], '#f4efe6'); L(150, -13, 14, 3.4, '#8a3f3a', 1.4); I([[153, -10], [152, 0]], 1.6, '#3b2430'); I([[161, -10], [162, 0]], 1.6, '#3b2430');
    shelf(c, 60, y - 48, 34, '#7a4a28'); books(c, 62, y - 48, 30, r, ['#c9493f', '#fff8ea', '#58a49a', '#8a3f63']); for (const [x, yy, a] of [[66, -78, -0.06], [84, -74, 0.08]]) { c.save(); c.translate(x, y + yy); c.rotate(a); box(c, 0, 0, 12, 16, '#fff8ea'); for (let i = 0; i < 4; i++) ink(c, [[1.6, 3 + i * 3.2], [10.4, 3 + i * 3.2]], 0.4, '#5a4650'); ell(c, 4, 6, 1, 0.8, '#26223a'); ell(c, 8, 9.4, 1, 0.8, '#26223a'); c.restore(); } for (let i = 0; i < 5; i++) L(70 + (i % 2), -3 - i * 2.4, 18, 2.2, i % 2 ? '#fff8ea' : '#e6d5bd'); mul(c, 0.8, () => { ell(c, 128, y + 0.5, 46, 3.4, '#8a3f63'); ell(c, 128, y + 0.3, 38, 2.4, '#c97a86'); });
  } else if (name === 'room') {
    mul(c, 0.45, () => { for (let i = 0; i < 10; i++) L(X0 + i * 18 - 6, -90, 9, 66, '#d98a72'); }); L(X0 - 4, -26, w + 4, 26, '#6e3a34'); for (let i = 0; i < 6; i++) L(X0 + 2 + i * 27, -22, 22, 17, '#83483e', 1); L(X0 - 4, -28, w + 4, 2.6, '#e0a878');
    frame(c, 62, y - 78, 44, 30, '#e0b45c', '#d8c3a0'); L(64, -58, 40, 8, '#a88f70'); for (let i = 0; i < 9; i++) { E(67.4 + i * 4.3, -60 - (i % 3), 1.8, 2.1, '#f4e2c6'); L(65.6 + i * 4.3, -58 - (i % 3), 3.6, 5, ['#6e5a50', '#8a7460', '#5a4a48'][i % 3], 1); } L(180, -52, 28, 52, '#8a4a34', 1); L(182, -50, 11, 24, '#6e3626'); L(195, -50, 11, 24, '#6e3626'); for (let i = 0; i < 3; i++) E(186 + i * 8, -55, 3.6, 3.6, ['#f4efe6', '#7ab0c0', '#f4efe6'][i]);
  } else if (name === 'hettie') {
    mul(c, 0.55, () => { for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) { const x = X0 + i * 14 + (j % 2) * 7, yy = y - 84 + j * 13; ell(c, x, yy, 2.4, 2.4, '#f4b4b4'); ell(c, x, yy, 0.9, 0.9, '#c9596a'); } }); L(X0 - 4, -18, w + 4, 18, '#c0626e'); L(X0 - 4, -20, w + 4, 2.4, '#f8d4c4');
    // the machine
    L(162, -25, 44, 3.4, '#8a5530', 0.8); c.strokeStyle = '#33303e'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(167, y - 22); c.lineTo(171, y); c.moveTo(201, y - 22); c.lineTo(197, y); c.moveTo(170, y - 5); c.lineTo(198, y - 5); c.stroke(); c.beginPath(); c.arc(190, y - 12, 7, 0, 7); c.stroke(); form(c, (q) => { q.moveTo(174, y - 25); q.lineTo(174, y - 41); q.quadraticCurveTo(174, y - 45, 179, y - 44); q.lineTo(196, y - 41); q.lineTo(196, y - 25); q.lineTo(190, y - 25); q.lineTo(189, y - 36); q.lineTo(180, y - 38); q.lineTo(179, y - 25); }, '#26223a'); I([[181, -41], [192, -39]], 0.9, '#e9b44a'); E(198.6, -34, 3.4, 4.4, '#e9b44a'); C([[160, -25], [174, -25], [170, -14], [158, -10]], '#f7d046');
    shelf(c, 164, y - 58, 44, '#8a5530'); for (let i = 0; i < 6; i++) { const cc = ['#e8463c', '#f7d046', '#58c4b0', '#5d86b0', '#8a3f63', '#ff8a4a'][i]; L(166 + i * 7, -64, 5, 6, cc, 0.6); L(165.4 + i * 7, -65, 6.2, 1.2, '#f0e0c4'); L(165.4 + i * 7, -59.2, 6.2, 1.2, '#f0e0c4'); } shelf(c, 164, y - 72, 44, '#8a5530'); for (let i = 0; i < 4; i++) E(172 + i * 10, -75, 5, 3, ['#d9a8c4', '#a4c8d8', '#f0d8a0', '#c48a5a'][i]); 
    // the dress that waits
    L(83, -9, 2, 9, '#8a5530'); C([[76, 0], [92, 0], [84, -4]], '#8a5530'); form(c, (q) => { q.moveTo(79, y - 52); q.quadraticCurveTo(84, y - 49, 89, y - 52); q.quadraticCurveTo(90, y - 42, 87.6, y - 36); q.quadraticCurveTo(99, y - 16, 102, y - 4); q.quadraticCurveTo(84, y + 1, 66, y - 4); q.quadraticCurveTo(69, y - 16, 80.4, y - 36); q.quadraticCurveTo(78, y - 42, 79, y - 52); }, '#fffaf4'); mul(c, 0.35, () => { for (let i = 0; i < 5; i++) B(82 + i * 1.2, -35, 76 + i * 4.4, -18, 71 + i * 6.6, -3, 0.8, '#a89ac0'); }); L(81.4, -58, 5, 7, '#c9a888', 1.6); I([[80, -36.4], [88, -36.4]], 1.2, '#f2a8b4');
  } else if (name === 'ilya') {
    mul(c, 0.4, () => { L(66, -70, 20, 26, '#a4b4cc'); L(116, -78, 14, 18, '#a4b4cc'); }); L(X0 - 4, -8, w + 4, 8, '#66789a');
    L(164, -11, 46, 8, '#e6e2dc', 3); L(166, -15, 42, 6, '#5a76a8', 2.4); L(196, -17, 13, 6, '#fffaf0', 2.4); L(66, -56, 40, 26, '#a97a4c', 1); for (let i = 0; i < 6; i++) { I([[71 + i * 6, -53], [71 + i * 6, -44 + (i % 3) * 2]], 1.8, ['#e8463c', '#e9b44a', '#33303e'][i % 3]); I([[71 + i * 6, -44 + (i % 3) * 2], [71 + i * 6, -36 + (i % 3) * 2]], 1.1, '#dfe6ee'); } L(146, -20, 14, 2.4, '#a97a4c'); I([[148, -18], [147, 0]], 1.8, '#a97a4c'); I([[158, -18], [159, 0]], 1.8, '#a97a4c'); L(159, -40, 2, 22, '#a97a4c'); L(146, -26, 9, 6, '#c9493f', 1); pot(c, 128, y, '#b8b4a8', '#4fa070', 0.7);
  }
  planks(c, X0 - 4, y - 0.4, w + 8, 6, FLOOR[name], r); c.restore();
}
export function star(c, x, y, s, col) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? s * 0.45 : s; c.lineTo(x + cos(a) * q, y + sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); }

/** All that never moves. */
export function drawHouse(c) {
  const r = seeded(77); c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); outline(c); c.clip(); box(c, -240, -520, 480, 540, '#6a5a72'); c.restore();
  // the roof
  cut(c, [[-234, -398], [-90, -506], [90, -506], [234, -398]], '#7a4a58'); mul(c, 0.55, () => { for (let j = 0; j < 9; j++) for (const s of [-1, 1]) { const y = -404 - j * 11, x = 226 - j * 15.6; for (let i = 0; i < 3; i++) box(c, s * (x - i * 8) - 4, y - 6, 7.4, 7, r() > 0.5 ? '#94606a' : '#5e3848', 1.4); } });
  cut(c, [[-206, -400], [-82, -494], [82, -494], [206, -400]], WALLS.attic); mul(c, 0.5, () => { for (let i = 0; i < 9; i++) ink(c, [[-190 + i * 47, -400], [-190 + i * 47, -494]], 1, '#7a5440'); });
  c.save(); c.beginPath(); c.moveTo(-206, -400); c.lineTo(-82, -494); c.lineTo(82, -494); c.lineTo(206, -400); c.clip();
  for (const x of [-124, 124]) { box(c, x - 4, -494, 8, 94, '#6e4630'); ink(c, [[x, -462], [x * 0.72, -494]], 6, '#6e4630'); } box(c, -206, -496, 412, 6, '#5e3a28');
  // the attic: you, your boxes, a mattress, and the kettle
  for (const [x, y, w, h, t] of [[-112, 0, 26, 19, 1], [-106, -19, 20, 15, 0], [-84, 0, 20, 14, 0], [78, 0, 26, 21, 1], [84, -21, 18, 13, 0]]) { box(c, x, -400 + y - h, w, h, '#c99a63', 0.8); box(c, x, -400 + y - h, w, 2, '#dcb380'); box(c, x + w / 2 - 2, -400 + y - h, 4, h, '#e6c79a'); if (t) { ink(c, [[x + 4, -400 + y - h * 0.4], [x + 9, -400 + y - h * 0.4]], 0.9, '#7a5230'); } }
  box(c, 108, -407, 62, 7, '#f0e8dc', 3); box(c, 110, -412, 50, 6, '#d96a5a', 3); box(c, 150, -414, 14, 7, '#fffaf0', 3); pot(c, 60, -400, '#d9694a', '#5fae74', 0.9); box(c, -80, -414, 19, 14, '#b98a56', 0.8); box(c, -80, -414, 19, 2, '#dcb380');
  form(c, (q) => { q.ellipse(-150, -432, 12, 12, 0, 0, 7); }, '#5e3a28'); c.restore();
  // the platform on the roof, and its railing
  box(c, -90, -506, 180, 7, '#8a5f5a', 1); box(c, -90, -506, 180, 1.6, '#c4918a'); for (let i = 0; i <= 12; i++) box(c, -88 + i * 14.5, -526, 1.4, 21, '#4a3a4e'); box(c, -90, -528, 180, 2, '#5e4a60', 1);
  for (const [x, y, h] of [[-160, -446, 40], [164, -442, 34]]) { box(c, x - 9, y - h, 18, h + 24, '#8a4f4a'); mul(c, 0.4, () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 2; i++) box(c, x - 8 + i * 8 + (j % 2) * 2, y - h + 4 + j * 6, 7, 4.6, r() > 0.5 ? '#b0695e' : '#6e3a3a', 0.4); }); box(c, x - 11, y - h - 3, 22, 4, '#6e3f40', 0.6); box(c, x - 6, y - h - 10, 5, 8, '#b0695e', 0.6); box(c, x + 1, y - h - 10, 5, 8, '#b0695e', 0.6); }
  // rooms
  for (const [n, f, right] of [['lodge', 0, 0], ['bakery', 0, 1], ['juno', 1, 0], ['rook', 1, 1], ['teo', 2, 0], ['room', 2, 1], ['hettie', 3, 0], ['ilya', 3, 1]]) room(c, n, -f * 100, f, right);
  // the stairwell
  for (let f = 0; f < 4; f++) { const y = -f * 100; box(c, -50, y - 94, 100, 94, '#b9a27c'); mul(c, 0.55, () => { const g = c.createLinearGradient(0, y - 94, 0, y); g.addColorStop(0, '#8a7a68'); g.addColorStop(1, 'rgba(138,122,104,0)'); c.fillStyle = g; c.fillRect(-50, y - 94, 100, 94); }); box(c, -50, y - 30, 100, 30, '#3f7a74'); mul(c, 0.4, () => { for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) box(c, -49.4 + i * 10, y - 29 + j * 9.8, 9, 9, r() > 0.5 ? '#5a9a90' : '#2f625e', 0.6); }); box(c, -50, y - 32, 100, 2.4, '#e6cf9e'); }
  // the shaft of the lift
  box(c, -21, -400, 42, 400, '#2c2636'); mul(c, 0.7, () => { ink(c, [[-14, -400], [-14, 0]], 0.8, '#7d7488'); ink(c, [[14, -400], [14, 0]], 0.8, '#7d7488'); });
  // the front door behind it all
  box(c, 26, -58, 20, 58, '#7a3f3a', 1); box(c, 28, -56, 16, 22, '#a4c4cc', 1); box(c, 28, -30, 16, 26, '#8f4e46', 1); ell(c, 42, -28, 1.3, 1.3, '#f0c55c');
  for (let f = 1; f < 5; f++) { box(c, -50, -f * 100, 100, 3.6, '#7a4c38'); box(c, -50, -f * 100, 100, 1, '#c98f68'); }
  // the walls between, the floors, the outside
  for (const s of [-1, 1]) { box(c, s > 0 ? 50 : -54, -400, 4, 400, '#54425e'); box(c, s > 0 ? 214 : -226, -400, 12, 406, '#8e5560'); mul(c, 0.55, () => { for (let j = 0; j < 58; j++) box(c, (s > 0 ? 214.4 : -225.6) + (j % 2 ? 0 : 5.6), -399 + j * 7, 5.4, 6, r() > 0.5 ? '#a8707a' : '#70414e', 0.5); }); }
  for (let f = 1; f < 5; f++) for (const x of [-214, 54]) { box(c, x, -f * 100 + 5.6, 160, 4.4, '#54425e'); } box(c, -234, -404, 468, 5, '#a8707a', 1); box(c, -234, -400, 468, 2, '#5e3848');
  mul(c, 0.10, () => { for (let i = 0; i < 900; i++) { const x = -226 + r() * 452, y = -500 + r() * 500; box(c, x, y, 0.8 + r() * 5, 0.5 + r() * 0.8, r() > 0.5 ? '#ffffff' : '#1a0c20'); } });
}
/** Every flight of stairs, in front of the shaft. */
export function drawStairs(c, front) {
  for (let f = 0; f < 5; f++) {
    const d = f % 2 ? -1 : 1, y0 = -f * 100, n = 12, px = (i) => d * (-42 + (84 * i) / n), py = (i) => y0 - (100 * i) / n;
    if (!front) { c.beginPath(); c.moveTo(px(0), py(0)); for (let i = 0; i < n; i++) { c.lineTo(px(i), py(i + 1)); c.lineTo(px(i + 1), py(i + 1)); } c.lineTo(px(n), py(n) + 6); c.lineTo(px(0) + d * 5, y0); c.closePath(); c.fillStyle = '#9a6446'; c.fill(); for (let i = 0; i < n; i++) box(c, min(px(i), px(i + 1)), py(i + 1), 7.2, 1.3, '#e0a274'); }
    else { ink(c, [[px(0) - d * 3, y0 - 25], [px(n), py(n) - 25]], 2.2, '#c98355'); ink(c, [[px(0) - d * 3, y0 - 25.6], [px(n), py(n) - 25.6]], 0.7, '#ffc690'); for (let i = 0; i < n; i++) ink(c, [[(px(i) + px(i + 1)) / 2, py(i + 1)], [(px(i) + px(i + 1)) / 2, py(i + 0.5) - 25]], 0.9, '#4a3a4e'); ell(c, px(0) - d * 3, y0 - 27, 2.6, 2.6, '#e9b44a'); }
  }
}
/** The lift, its floor at 0. */
export function drawLift(c, y, wire) {
  if (!wire) { box(c, -18, y - 66, 36, 66, '#8a5a3c', 1); box(c, -16, y - 62, 32, 58, '#b98654'); mul(c, 0.5, () => { for (let i = 0; i < 4; i++) box(c, -14.6 + i * 7.6, y - 60, 6, 54, '#a4703f', 0.6); }); box(c, -18, y - 68, 36, 4, '#e0b45c', 1); box(c, -18, y - 3, 36, 4, '#e0b45c', 0.6); ink(c, [[0, y - 68], [0, -400]], 1.4, '#a49ab0'); return; }
  c.strokeStyle = 'rgba(224,180,92,0.62)'; c.lineWidth = 0.55; c.beginPath(); for (let i = -2; i <= 5; i++) { c.moveTo(-17 + max(0, i) * 6.8, y - 30 + min(0, i) * 7); c.lineTo(min(17, -17 + (i + 4) * 6.8), y - 30 + min(4, 5 - i) * 7); } for (const x of [-17, 17]) { c.moveTo(x, y - 64); c.lineTo(x, y - 2); } c.stroke();
}
export const wireShaft = (c) => { c.strokeStyle = 'rgba(150,140,170,0.5)'; c.lineWidth = 0.7; c.beginPath(); for (const x of [-21, 21]) { c.moveTo(x, -400); c.lineTo(x, 0); } for (let y = 0; y > -400; y -= 25) { c.moveTo(-21, y); c.lineTo(21, y); } c.stroke(); };

/** The great lamp, its foot at 0,0. */
export function lens(c, x, y, k, turn, on, cover) {
  c.save(); c.translate(x, y); c.scale(k, k); box(c, -9, -13, 18, 13, '#8a6a3a', 1); box(c, -11, -15, 22, 3, '#e0b45c', 1); box(c, -8, -10, 16, 1.4, '#c9984a');
  if (cover) { form(c, (q) => { q.moveTo(-15, 0); q.quadraticCurveTo(-17, -40, -9, -50); q.quadraticCurveTo(0, -57, 9, -50); q.quadraticCurveTo(17, -40, 15, 0); q.quadraticCurveTo(10, -3, 5, 0); q.quadraticCurveTo(0, -3, -5, 0); q.quadraticCurveTo(-10, -3, -15, 0); }, '#7a5a8a'); for (const a of [-8, 0, 7]) bend(c, a * 0.6, -50, a, -28, a * 1.5, -3, 0.9, '#5c4270'); c.restore(); return; }
  form(c, (q) => { q.ellipse(0, -33, 13.4, 19, 0, 0, 7); }, on > 0 ? '#ffe9b0' : '#9fd0d8'); c.save(); c.beginPath(); c.ellipse(0, -33, 13.4, 19, 0, 0, 7); c.clip();
  for (let i = -5; i <= 5; i++) { const s = sin(turn + i * 0.62) * 13, g = cos(turn + i * 0.62); if (g > 0) box(c, s - 1, -52, 2 * g + 0.4, 38, on > 0 ? '#fffdf0' : '#d9f2f4'); } c.lineWidth = 0.9; c.strokeStyle = on > 0 ? '#e9a93a' : '#4f98a8'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(0, -51 + i * 4.5, 13.6, 2, 0, 0, PI); c.stroke(); } ell(c, sin(turn) * 5, -33, 5.4, 5.4, on > 0 ? '#ffffff' : '#c4ecf0'); c.restore();
  c.lineWidth = 1.3; c.strokeStyle = '#e0b45c'; c.beginPath(); c.ellipse(0, -33, 13.6, 19.2, 0, 0, 7); c.stroke(); box(c, -7, -55, 14, 3.4, '#e0b45c', 1); ell(c, 0, -57, 2.6, 2.6, '#e0b45c'); c.restore();
}

// ---- the city ----
export function makeTown(seed = 5) {
  const r = seeded(seed * 7919), rows = [];
  for (let k = 0; k < 3; k++) { const list = []; let x = -0.05; while (x < 1.05) { const w = 0.018 + r() * 0.035, h = (0.05 + r() * 0.07) * (1 - k * 0.12), kind = r(); list.push({ x, w, h, kind, chim: r() }); x += w * (0.92 + r() * 0.12); } rows.push(list); }
  const lights = []; rows.forEach((l, k) => l.forEach((b) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) if (r() < 0.42) lights.push({ k, x: b.x + b.w * (0.2 + i * 0.3), up: b.h * (0.16 + j * 0.22), at: r(), warm: r(), s: r() }); }));
  return { rows, lights };
}
const hill = (u) => 0.1 * Math.exp(-(((u - 0.87) / 0.13) ** 2)) + 0.025 * Math.exp(-(((u - 0.12) / 0.16) ** 2));
export const townY = (u, k) => 0.80 - (2 - k) * -0.055 - (k === 0 ? hill(u) + 0.055 : 0) - 0.055 * 0;
export { hill };
