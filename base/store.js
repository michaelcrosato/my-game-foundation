// Saves and settings. A save carries its version, old ones are brought up to date, and a browser that refuses to
// store anything costs the player their progress, never the game.

export class Store {
  constructor(env, id) {
    this.key = `game:${id}:`; this.memory = new Map();
    try { env.localStorage.setItem(this.key + '?', '1'); env.localStorage.removeItem(this.key + '?'); this.box = env.localStorage; } catch { this.box = null; }
  }
  get kept() { return !!this.box; }
  text(name) { return (this.box ? this.box.getItem(this.key + name) : this.memory.get(name)) ?? null; }
  put(name, text) { this.memory.set(name, text); try { this.box?.setItem(this.key + name, text); } catch { return false; } return true; }
  read(name) { try { return JSON.parse(this.text(name)); } catch { return null; } }
  write(name, value) { return this.put(name, JSON.stringify(value)); }
  erase(name) { this.memory.delete(name); try { this.box?.removeItem(this.key + name); } catch { /* nothing to do */ } }
  /** @param {number} version @param {Record<number,(old:any)=>any>} [steps] steps[2] turns a version 1 save into version 2 */
  load(name, version, steps = {}) {
    const got = this.read(name);
    if (!got || typeof got.v !== 'number' || got.v > version) return null;
    let { v, data } = got;
    while (v < version) { v++; if (!steps[v]) return null; data = steps[v](data); }
    return data;
  }
  save(name, version, data) { return this.write(name, { v: version, data }); }
}

// Settings every game has. A game adds its own rows after these. `show` hides a row where it would do nothing,
// and so does the game's own list: hides: ['music', 'flashes'].
export const SETTINGS = [
  { id: 'volume', say: 'Volume', min: 0, max: 1, step: 0.1, start: 0.8 },
  { id: 'music', say: 'Music', min: 0, max: 1, step: 0.1, start: 0.7 },
  { id: 'effects', say: 'Sound effects', min: 0, max: 1, step: 0.1, start: 1 },
  { id: 'symbols', say: 'Controller symbols', options: [{ value: 'ps', say: '✕ ○ □ △' }, { value: 'xbox', say: 'A B X Y' }], start: 'ps', show: (a, app) => app.padAbout },
  { id: 'rumble', say: 'Vibration', min: 0, max: 1, step: 0.25, start: 1, show: (a, app) => app.padAbout },
  { id: 'lookSpeed', say: 'Look speed', min: 0.3, max: 2.5, step: 0.1, start: 1, show: (a) => a.has('look') },
  { id: 'invertY', say: 'Look up and down', options: [{ value: false, say: 'Normal' }, { value: true, say: 'Reversed' }], start: false, show: (a) => a.has('look') },
  { id: 'assists', say: 'Touch help', options: [{ value: true, say: 'On' }, { value: false, say: 'Off' }], start: true, touch: true },
  { id: 'flipped', say: 'Touch hands', options: [{ value: false, say: 'Move left' }, { value: true, say: 'Move right' }], start: false, touch: true },
  { id: 'shake', say: 'Screen shake', min: 0, max: 1, step: 0.25, start: 1 },
  { id: 'flashes', say: 'Bright flashes', options: [{ value: true, say: 'On' }, { value: false, say: 'Off' }], start: true },
];
