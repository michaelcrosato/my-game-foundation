// What a prompt shows for a button. PlayStation symbols by default, Xbox letters as a player's setting, and the real
// key names for a keyboard. A game never writes a key or button name into a line itself: it asks seat.prompt('jump').

const PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'Touchpad'];
const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox', 'View'];
const SPOKEN = { PadL: ['Left stick', 'LS'], PadR: ['Right stick', 'RS'], PadD: ['D-pad', 'D-pad'] };
const KEYS = {
  Space: 'Space', Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Esc', Backspace: 'Backspace', Tab: 'Tab',
  ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', WheelUp: 'Wheel up', WheelDown: 'Wheel down', MouseMove: 'Mouse',
  Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backslash: '\\', Backquote: '`',
};

// What this keyboard really prints on each key: learned from the layout where the browser tells, else from what is typed.
const learned = new Map();
export function learnKey(code, key) {
  if (/^Key[A-Z]$/.test(code) && key && key.length === 1 && key !== ' ') learned.set(code, key.toUpperCase());
}
export async function learnLayout(navigator) {
  try {
    const map = await navigator.keyboard?.getLayoutMap?.();
    for (const [code, key] of map ?? []) learnKey(code, key);
  } catch { /* the browser won't say: typing teaches it */ }
}
export const forgetLayout = () => learned.clear();

/** @param {string} id 'Pad0', 'KeyE', 'Mouse0' ... @param {'ps'|'xbox'} symbols */
export function nameOf(id, symbols = 'ps') {
  if (SPOKEN[id]) return SPOKEN[id][symbols === 'xbox' ? 1 : 0];
  if (/^Pad\d+$/.test(id)) return (symbols === 'xbox' ? XBOX : PS)[+id.slice(3)] ?? id;
  if (KEYS[id]) return KEYS[id];
  if (learned.has(id)) return learned.get(id);
  return id.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}

/** Strokes the four PlayStation shapes and the arrows as paths, because many typefaces lack them. True when it drew one. */
export function strokeSymbol(ctx, text, x, y, size) {
  const r = size * 0.36;
  ctx.beginPath();
  if (text === '✕') { ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); }
  else if (text === '○') ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
  else if (text === '□') ctx.rect(x - r, y - r, r * 2, r * 2);
  else if (text === '△') { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.2, y + r * 0.85); ctx.lineTo(x - r * 1.2, y + r * 0.85); ctx.closePath(); }
  else if ('←→↑↓'.includes(text) && text.length === 1) { const [dx, dy] = { '←': [-1, 0], '→': [1, 0], '↑': [0, -1], '↓': [0, 1] }[text], q = r * 0.7; ctx.moveTo(x - dx * r, y - dy * r); ctx.lineTo(x + dx * r, y + dy * r); ctx.moveTo(x + dx * r - (dx + dy) * q, y + dy * r - (dy + dx) * q); ctx.lineTo(x + dx * r, y + dy * r); ctx.lineTo(x + dx * r - (dx - dy) * q, y + dy * r - (dy - dx) * q); }
  else return false;
  ctx.stroke();
  return true;
}
