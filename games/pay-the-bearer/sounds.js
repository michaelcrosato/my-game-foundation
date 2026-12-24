// Everything you hear is in the loft: a key's ratchet, a spring, stiff cloth, slate, a rubber stamp, coins, wind on a chimney.
import { tone, noise, struck } from '../../shelf/synth.js';

export function sounds(sound) {
  const click = (ac, out, t, pitch, gain) => { struck(ac, out, t, { pitch, rings: [1, 2.31, 4.1], long: 0.05, gain }); noise(ac, out, t, { from: 5200, q: 2, long: 0.018, gain: gain * 0.8 }); };
  sound.define('wind', (ac, out, t, { k = 3 }) => { click(ac, out, t, 760 + k * 90, 0.2); click(ac, out, t + 0.045, 540 + k * 60, 0.12); });
  sound.define('unwind', (ac, out, t, { k = 3 }) => { click(ac, out, t, 420 + k * 60, 0.13); });
  sound.define('point', (ac, out, t) => { noise(ac, out, t, { from: 2600, q: 3, long: 0.03, gain: 0.07 }); });
  sound.define('stop', (ac, out, t) => { struck(ac, out, t, { pitch: 190, rings: [1, 1.7], long: 0.07, gain: 0.22 }); });
  sound.define('leave', (ac, out, t, { turns = 3 }) => {   // the spring lets go: a whirr of teeth that slows as it runs down
    let at = 0, gap = 0.024; const long = turns * 0.3; while (at < long) { struck(ac, out, t + at, { pitch: 1500 - 500 * (at / long), rings: [1], long: 0.012, gain: 0.06 }); at += gap; gap *= 1.014; }
    noise(ac, out, t, { from: 900, to: 300, q: 0.7, long: 0.16, gain: 0.3 });
  });
  sound.define('flap', (ac, out, t, { i = 1 }) => { noise(ac, out, t, { from: 520 + (i % 2) * 120, to: 180, q: 0.9, up: 0.012, long: 0.11, gain: 0.34 }); });
  sound.define('beat', (ac, out, t, { wx = 0, wy = 0 }) => { const f = Math.max(Math.abs(wx), Math.abs(wy)); if (!f) return; noise(ac, out, t, { from: 300 + f * 130, to: 520 + f * 260, q: 3.5, up: 0.09, long: 0.26 + f * 0.1, gain: 0.13 * f }); tone(ac, out, t, { pitch: 196 * (f > 1 ? 1.5 : 1), to: 185, up: 0.08, long: 0.24, gain: 0.025 * f, wobble: 0.01 }); }, { gap: 0 });
  sound.define('land', (ac, out, t) => { struck(ac, out, t, { pitch: 230, rings: [1, 2.9, 5.1], long: 0.06, gain: 0.26 }); struck(ac, out, t + 0.05, { pitch: 260, rings: [1, 2.9], long: 0.04, gain: 0.14 }); noise(ac, out, t, { from: 1900, long: 0.04, gain: 0.12 }); });
  sound.define('taken', (ac, out, t) => { noise(ac, out, t, { from: 3400, to: 5200, q: 1.4, up: 0.02, long: 0.09, gain: 0.2 }); noise(ac, out, t + 0.1, { from: 2400, q: 1.2, long: 0.03, gain: 0.2 }); });
  sound.define('paid', (ac, out, t, { worth = 8 }) => {   // the stamp, then the coins, one for every four
    struck(ac, out, t, { pitch: 88, rings: [1, 1.6, 2.2], long: 0.13, gain: 0.55 }); noise(ac, out, t, { from: 700, q: 0.6, long: 0.05, gain: 0.4 });
    for (let i = 0; i < Math.ceil(worth / 4); i++) struck(ac, out, t + 0.2 + i * 0.075, { pitch: 1980 + (i * 317) % 640, rings: [1, 2.32, 4.25, 6.6], long: 0.24, gain: 0.09 });
  });
  sound.define('goal', (ac, out, t) => { for (const [i, p] of [392, 523, 659].entries()) struck(ac, out, t + 0.55 + i * 0.13, { pitch: p, rings: [1, 2, 2.4, 3, 4.5], long: 1.3, gain: 0.14 }); });
  sound.define('full', (ac, out, t) => { noise(ac, out, t, { from: 1300, q: 2, long: 0.05, gain: 0.2 }); noise(ac, out, t + 0.09, { from: 1000, q: 2, long: 0.05, gain: 0.2 }); });
  sound.define('down', (ac, out, t) => { for (let i = 0; i < 6; i++) struck(ac, out, t + i * 0.07 + (i % 2) * 0.02, { pitch: 620 - i * 61, rings: [1, 1.83, 3.4], long: 0.11, gain: 0.24 * 0.84 ** i }); noise(ac, out, t, { from: 1500, to: 260, long: 0.35, gain: 0.25 }); });
  sound.define('home', (ac, out, t) => { struck(ac, out, t, { pitch: 150, rings: [1, 1.6], long: 0.09, gain: 0.3 }); struck(ac, out, t + 0.12, { pitch: 150, rings: [1, 1.6], long: 0.09, gain: 0.24 }); });
  sound.define('undone', (ac, out, t) => { for (let i = 0; i < 4; i++) click(ac, out, t + i * 0.04, 520 + i * 90, 0.09); });
  sound.define('part', (ac, out, t) => { for (const [i, p] of [330, 247].entries()) struck(ac, out, t + 0.25 + i * 0.5, { pitch: p, rings: [1, 2, 2.4, 3, 4.5], long: 1.8, gain: 0.2 }); });
  sound.define('fitted', (ac, out, t) => { for (let i = 0; i < 3; i++) click(ac, out, t + i * 0.11, 380 + i * 60, 0.2); struck(ac, out, t + 0.36, { pitch: 300, rings: [1, 2.76], long: 0.2, gain: 0.2 }); });
  sound.define('finish', (ac, out, t, { won }) => { if (!won) { struck(ac, out, t + 0.2, { pitch: 82, rings: [1, 1.6, 2.2], long: 0.2, gain: 0.5 }); return; } for (const [i, p] of [262, 392, 523, 784].entries()) struck(ac, out, t + 0.2 + i * 0.16, { pitch: p, rings: [1, 2, 2.4, 3, 4.5], long: 2, gain: 0.15 }); });
}
