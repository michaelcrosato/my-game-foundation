// One list of actions per game. Every device's bindings, the prompts, the touch buttons, the Controls screen, the
// bots and the checks are all made from it, so nothing can be playable on one device and missing on another.
//
//   actions: {
//     move:  { kind: 'stick',  keys: 'WASD+Arrows', pad: 'left',  touch: 'stick', say: 'Move' },
//     look:  { kind: 'look',   mouse: true,         pad: 'right', touch: 'drag',  say: 'Look' },
//     aim:   { kind: 'aim',    mouse: true,         pad: 'right', touch: 'stick', say: 'Aim' },
//     fire:  { kind: 'button', keys: ['Mouse0'],    pad: ['Pad7'], touch: { size: 'big' }, say: 'Fire' },
//     gas:   { kind: 'button', keys: ['KeyW'],      pad: ['Pad7'], touch: { auto: 'the car drives itself' }, say: 'Go' },
//     talk:  { kind: 'button', keys: ['KeyE'],      pad: ['Pad3'], touch: { offered: true }, say: 'Talk' },
//     spot:  { kind: 'point',  mouse: true,         pad: { by: 'step' }, touch: { tap: true }, say: 'Choose a square' },
//   }
//
// { by: 'step' } says that on this device another action does the job: a mouse points at a square, a pad steps to it.
//
// Pad buttons use the browser's standard mapping: Pad0 ✕, Pad1 ○, Pad2 □, Pad3 △, Pad4 L1, Pad5 R1, Pad6 L2, Pad7 R2,
// Pad8 Create, Pad9 Options, Pad10 L3, Pad11 R3, Pad12 to Pad15 up down left right, Pad17 the touchpad's click.
// Pad16 (PS) belongs to the console or the site around the game. It is never delivered.

export const KEY_SETS = {
  WASD: { up: ['KeyW'], left: ['KeyA'], down: ['KeyS'], right: ['KeyD'] },
  Arrows: { up: ['ArrowUp'], left: ['ArrowLeft'], down: ['ArrowDown'], right: ['ArrowRight'] },
  IJKL: { up: ['KeyI'], left: ['KeyJ'], down: ['KeyK'], right: ['KeyL'] },
  Sides: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'] },     // steering, where W and S are the pedals
};
const DPAD = { up: 'Pad12', down: 'Pad13', left: 'Pad14', right: 'Pad15' };
const DIRS = ['up', 'left', 'down', 'right'];

// The menus' own actions. A game doesn't list these. In play only `pause` is heard.
export const MENU_ACTIONS = {
  up: ['ArrowUp', 'KeyW', 'Pad12'], down: ['ArrowDown', 'KeyS', 'Pad13'],
  left: ['ArrowLeft', 'KeyA', 'Pad14'], right: ['ArrowRight', 'KeyD', 'Pad15'],
  ok: ['Enter', 'NumpadEnter', 'Space', 'Pad0'], back: ['Escape', 'Backspace', 'Pad1'],
  tabLeft: ['KeyQ', 'Pad4'], tabRight: ['KeyE', 'Pad5'], pause: ['Escape', 'KeyP', 'Pad9', 'touch:pause'],
};

function ways(name, keys) {
  const out = { up: [], left: [], down: [], right: [] };
  for (const set of typeof keys === 'string' ? keys.split('+').map((s) => KEY_SETS[s.trim()]) : keys ? [keys] : []) {
    if (!set) throw new Error(`actions.${name}: keys must be 'WASD', 'Arrows', 'IJKL' or 'Sides', joined by +, or { up, left, down, right }`);
    for (const d of DIRS) out[d].push(...[set[d] ?? []].flat());
  }
  return out;
}

/** Makes the full, checked list from what a game wrote. `changed` is what the player rebound: { fire: { keys, pad } }. */
export function readActions(given, changed = {}) {
  const out = {};
  for (let [name, a] of Object.entries(given)) {
    const own = changed[name] ?? {}, by = {};
    a = { ...a };
    for (const d of ['keys', 'pad', 'touch']) if (a[d]?.by) { by[d] = a[d].by; if (d !== 'touch') delete a[d]; }
    const act = { name, kind: a.kind ?? 'button', say: a.say ?? name, touch: a.touch ?? null, touchSide: a.touchSide ?? null, when: a.when ?? 'play', seat: a.seat, by };
    if (act.kind === 'button') {
      act.keys = [own.keys ?? a.keys ?? []].flat();
      act.keys2 = [own.keys2 ?? a.keys2 ?? []].flat();   // the right half, when two share one keyboard
      act.pad = [own.pad ?? a.pad ?? []].flat();
    } else {
      act.dirs = ways(name, own.dirs ?? a.keys);
      act.dirs2 = ways(name, own.dirs2 ?? a.keys2);
      act.pad = a.pad ?? null;                          // 'left' | 'right'
      act.dpad = a.dpad ? DPAD : null;
      act.mouse = !!a.mouse; act.pulls = a.mouse === 'pull';   // the mouse is held and pulled back, like a slingshot
      act.speed = a.speed ?? 1;
    }
    out[name] = act;
  }
  return out;
}

const TAKES_THE_TAB = /^(Control|Meta|OS)/;             // Ctrl+W closes the tab before the page hears it
const HARD_TO_HAVE = /^(F\d+|Tab|AltLeft|AltRight|ContextMenu)$/;

/** Everything wrong with a game's controls, as sentences. Empty means every action is reachable on every device. */
export function faultsInActions(actions) {
  const faults = [];
  const list = Object.values(actions);
  const uses = { keys: new Map(), pad: new Map() };
  const note = (kind, id, act) => {
    for (const other of uses[kind].get(id) ?? []) {
      if (other !== act && (other.when === act.when || other.when === 'always' || act.when === 'always') && other.seat === act.seat) {
        faults.push(`${id} does both "${other.name}" and "${act.name}". One button, one action.`);
      }
    }
    uses[kind].set(id, [...(uses[kind].get(id) ?? []), act]);
  };
  for (const act of list) {
    const keys = act.kind === 'button' ? [...act.keys, ...act.keys2] : [act.dirs, act.dirs2].flatMap((d) => Object.values(d).flat());
    for (const k of keys) {
      note('keys', k, act);
      if (TAKES_THE_TAB.test(k)) faults.push(`"${act.name}" uses ${k}. With WASD it closes the browser tab. Use another key (crouch is C).`);
      if (HARD_TO_HAVE.test(k)) faults.push(`"${act.name}" uses ${k}, which the browser or system keeps for itself.`);
      if (k === 'Escape') faults.push(`"${act.name}" uses Escape, which always pauses.`);
    }
    if (act.kind === 'button') {
      for (const p of act.pad) {
        note('pad', p, act);
        if (p === 'Pad16') faults.push(`"${act.name}" uses the PS button, which never reaches a game.`);
        if (p === 'Pad9') faults.push(`"${act.name}" uses Options, which always pauses.`);
        if (p === 'Pad17' && act.pad.length < 2) faults.push(`"${act.name}" is only on the touchpad's click. Other pads have none: add a second button.`);
      }
      if (!act.keys.length && !act.by.keys) faults.push(`"${act.name}" has no key or mouse button.`);
      if (!act.pad.length && !act.by.pad) faults.push(`"${act.name}" has no controller button.`);
    } else {
      if (act.pad) note('pad', act.pad, act);
      if (act.dpad) for (const p of Object.values(act.dpad)) note('pad', p, act);
      if (!keys.length && !act.mouse && !act.by.keys) faults.push(`"${act.name}" can't be done with keys or mouse.`);
      if (!act.pad && !act.dpad && !act.by.pad) faults.push(`"${act.name}" can't be done with a controller.`);
    }
    if (act.touch === null) faults.push(`"${act.name}" says nothing about touch. Give it touch: 'stick', 'drag', 'pull', { size }, { hold: true }, { tap: true }, { offered: true }, or { auto: 'how the game does it' }.`);
    for (const [d, other] of Object.entries(act.by)) {
      const o = actions[other], there = o && (d === 'touch' ? o.touch && !o.by.touch : d === 'pad' ? (o.kind === 'button' ? o.pad.length : o.pad || o.dpad) : o.kind === 'button' ? o.keys.length : o.mouse || Object.values(o.dirs).flat().length);
      if (!there) faults.push(`"${act.name}" leaves ${{ keys: 'keys and mouse', pad: 'the controller', touch: 'touch' }[d]} to "${other}", which ${o ? "isn't there on it either" : "doesn't exist"}.`);
    }
  }
  return [...new Set(faults)];
}

/** Every physical button that sets off an action, for the Controls screen. */
export function buttonsOf(act, device) {
  if (act.by?.[device]) return [];
  if (act.kind === 'button') return device === 'pad' ? act.pad : act.keys;
  if (device === 'pad') return [act.pad === 'left' ? 'PadL' : act.pad === 'right' ? 'PadR' : null, act.dpad ? 'PadD' : null].filter(Boolean);
  const keys = ['up', 'left', 'down', 'right'].map((d) => act.dirs[d][0]).filter(Boolean);
  return act.mouse ? [...keys, 'MouseMove'] : keys;
}
