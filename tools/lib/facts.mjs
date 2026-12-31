// The short facts every game writes down about itself, and how alike two of them are.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './open.mjs';
export const FACTS = ['family', 'hands', 'place', 'when', 'pressure', 'matter', 'light', 'mood', 'camera', 'hero', 'colours', 'typeface', 'letters', 'menu', 'screens', 'names', 'rule'];
/** Reads the "```facts" block of a GAME.md. */
export function factsOf(text) {
  const block = text.match(/```facts\n([\s\S]*?)```/)?.[1]; if (!block) return null;
  const out = {}; for (const line of block.split('\n')) { const m = line.match(/^\s*([\w ]+?)\s*:\s*(.+)$/); if (m) out[m[1].toLowerCase()] = m[2].trim(); }
  return out;
}
/** Every game made so far: those in games/, oldest first, and those listed in workflow/elsewhere.json. */
export function shelfOfGames(except = null) {
  const out = []; const other = path.join(ROOT, 'workflow/elsewhere.json');
  if (fs.existsSync(other)) out.push(...JSON.parse(fs.readFileSync(other, 'utf8')).games);
  const dir = path.join(ROOT, 'games'); if (!fs.existsSync(dir)) return out;
  const here = fs.readdirSync(dir).filter((d) => d !== except && fs.existsSync(path.join(dir, d, 'GAME.md'))).map((d) => { const text = fs.readFileSync(path.join(dir, d, 'GAME.md'), 'utf8'); return { id: d, title: text.match(/^# (.+)/m)?.[1], made: text.match(/^made: *(\S+)/m)?.[1] ?? '', ...factsOf(text) }; });
  return out.concat(here.sort((a, b) => a.made.localeCompare(b.made)));
}
/** The worn roads (workflow/worn.txt) that a sheet's words lie on: [{ road, seen }]. One word of each group, all within 24 words. */
export function wornRoads(text, list = fs.readFileSync(path.join(ROOT, 'workflow/worn.txt'), 'utf8')) {
  const t = String(text).replace(/<!--[\s\S]*?-->/g, '').toLowerCase().match(/[a-z]+/g) ?? [], near = 24;
  const roads = list.split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => { const [road, seen, words] = l.split('|').map((x) => x.trim()); return { road, seen, groups: words.split(';').map((g) => g.split(',').map((w) => w.trim())) }; });
  return roads.filter(({ groups }) => t.some((w, i) => groups[0].includes(w) && groups.every((g) => t.slice(Math.max(0, i - near), i + near + 1).some((v) => g.includes(v))))).map(({ road, seen }) => ({ road, seen }));
}
const DULL = new Set('a an the of in on at to and or with by for from its it is are be that this into out up down over under one two three all no not as your you'.split(' '));
export const wordsOf = (t) => String(t ?? '').toLowerCase().replace(/[^a-z0-9#' ]+/g, ' ').split(' ').filter((w) => w && !DULL.has(w)).map((w) => w.replace(/'s$|s$|ing$|ed$/, ''));
/** 0 to 1: how many of their telling words two lines share. */
export function closeness(a, b) { const A = new Set(wordsOf(a)), B = new Set(wordsOf(b)); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size) * (0.5 + 0.5 * Math.min(A.size, B.size) / Math.max(A.size, B.size)); }
const lab = (hex) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255), h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = h((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = h(0.2126 * r + 0.7152 * g + 0.0722 * b), z = h((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
export function colourCloseness(a, b) { const A = String(a).match(/#[0-9a-f]{6}/gi)?.map(lab), B = String(b).match(/#[0-9a-f]{6}/gi)?.map(lab); if (!A || !B) return 0; const near = (P, Q) => P.reduce((s, p) => s + Math.max(0, 1 - Math.min(...Q.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))) / 40), 0) / P.length; return (near(A, B) + near(B, A)) / 2; }
/** What two games share, worst first: [{ fact, how }] with how from 0 to 1. */
export function shared(a, b) {
  const out = [];
  for (const k of FACTS) { if (!a[k] || !b[k] || k === 'when' || k === 'mood') continue; /* those two only count as habits */ const how = k === 'colours' ? colourCloseness(a[k], b[k]) : closeness(a[k], b[k]); if (how >= (k === 'colours' ? 0.6 : k === 'family' ? 0.95 : 0.34)) out.push({ fact: k, how, a: a[k], b: b[k] }); }
  return out.sort((x, y) => y.how - x.how);
}

// ---- habits: what the games made so far have in common, which nobody sees while making just one ----
const COLOURS = (g) => (String(g.colours).match(/#[0-9a-f]{6}/gi) ?? []).map(lab);
const hue = ([, a, b]) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360, strong = ([, a, b]) => Math.hypot(a, b) > 30;
const HABITS = {
  'cream or parchment in the colours': (g) => COLOURS(g).some(([l, a, b]) => l > 82 && l < 97 && b > 4 && b < 26 && Math.abs(a) < 8),
  'a red, orange or clay accent': (g) => COLOURS(g).some((c) => strong(c) && hue(c) > 20 && hue(c) < 78),
  'blue or teal with orange': (g) => COLOURS(g).some((c) => Math.hypot(c[1], c[2]) > 12 && hue(c) > 185 && hue(c) < 285) && COLOURS(g).some((c) => strong(c) && hue(c) > 35 && hue(c) < 85),
  'mostly dark': (g) => COLOURS(g).length > 0 && COLOURS(g)[0][0] < 30,
  'a bright yellow accent': (g) => COLOURS(g).some((c) => Math.hypot(c[1], c[2]) > 55 && hue(c) > 80 && hue(c) < 115),
  'dark green or teal': (g) => COLOURS(g).some((c) => c[0] < 45 && Math.hypot(c[1], c[2]) > 6 && hue(c) > 140 && hue(c) < 230),
  'purple or violet': (g) => COLOURS(g).some((c) => strong(c) && hue(c) > 295 && hue(c) < 335),
  'a hot pink': (g) => COLOURS(g).some((c) => Math.hypot(c[1], c[2]) > 40 && (hue(c) > 335 || hue(c) < 20)),
  'fat round letters': (g) => /\b(fat|round(ed)?|chunky|bubbly?|balloon)\b/i.test(`${g.typeface} ${g.letters}`),
  'light words with a dark edge, laid on the picture': (g) => /outlin|dark (edge|rim)|straight on the (picture|scene)/i.test(`${g.letters} ${g.screens}`),
  'the choices as a stack of words': (g) => /stack|list|column|down the (left|right|side)|one under/i.test(g.menu ?? ''),
  'Start, Settings, Controls in that order': (g) => /start\W+(\w+\W+){0,4}settings\W+controls/i.test(g.menu ?? ''),
  'the menu made of things that lie in the world': (g) => /\b(sign|tag|label|panel|poster|board|plank|sticker|card)s?\b/i.test(g.menu ?? ''),
  'an animal for a hero': (g) => /animal|bird|swallow|frog|elephant|dog|cat|fox|fish|bear|mouse|rabbit|creature/i.test(g.hero ?? ''),
  'glossy toy shapes': (g) => /toy|gloss|plastic|clay|inflat/i.test(`${g.matter} ${g.hero}`),
  'sea or water everywhere': (g) => /\bsea\b|water|harbour|lake|pond|puddle|tide|island|beach/i.test(`${g.place} ${g.matter}`),
  'silly and cheerful': (g) => /silly|cheer|daft|bounc|funny|giddy|cheek/i.test(g.mood ?? ''),
  'letters with feet (serif, slab)': (g) => /serif|slab|didone|roman|antiqua/i.test(g.typeface) && !/sans/i.test(g.typeface),
  'letters without feet (sans, gothic)': (g) => /sans|grotesk|grotesque|gothic|geometric/i.test(g.typeface),
  'words on paper, card, labels or tags': (g) => /paper|\bcards?\b|label|\btags?\b|\btickets?\b(?! booth| window)|\bnotes?\b|banknote|parchment|\bpages?\b/i.test(g.screens ?? ''),
  'set before 1970': (g) => { const y = String(g.when).match(/\b1[0-9]{3}\b/)?.[0]; return y ? +y < 1970 : /victorian|medieval|ancient|old|last century|before/i.test(g.when ?? ''); },
  'set in Europe': (g) => /europe|england|english|scotland|dutch|holland|czech|german|french|france|italy|portugal|lisbon|spain|alps|norw|swed|danish|ireland|wales/i.test(`${g.when} ${g.place} ${g.names}`),
  'dusk, dawn or night': (g) => /dusk|dawn|night|evening|moon|before (sun|light)|sunset/i.test(`${g.light} ${g.when}`),
  'quiet, careful work': (g) => /quiet|tender|careful|businesslike|patient|gentle|calm|a job/i.test(g.mood ?? ''),
  'handmade stuff (cloth, wood, paper, print)': (g) => /linen|thread|wool|felt|wood|pine|paper|card|print|engrav|cut|quilt|stitch|clay/i.test(g.matter ?? ''),
};
/** Habits that half or more of the last games share: [{ habit, in, of }]. A game that skips two of them breaks the row. */
export function habits(games, last = 8) { const some = games.slice(-last); if (some.length < 3) return []; const words = [...new Set(some.flatMap((g) => sayings(g)))].map((w) => ({ habit: `the word "${w}"`, in: some.filter((g) => sayings(g).includes(w)).length, of: some.length })).filter((h) => h.in >= 3 && h.in * 3 >= h.of);
  return Object.entries(HABITS).map(([habit, f]) => ({ habit, in: some.filter((g) => { try { return f(g); } catch { return false; } }).length, of: some.length })).filter((h) => h.in * 2 >= h.of && h.in >= 2).concat(words).sort((a, b) => b.in - a.in); }
// a place or a name that keeps coming back, whatever it is
const sayings = (g) => [...new Set(wordsOf(`${g.place} ${g.when} ${g.names} ${g.title ?? ''}`).filter((w) => w.length > 3 && !COMMON.has(w)))];
const COMMON = new Set('their there where when until that this with from after before under over present today year hour minute morning afternoon evening night noon names name invented real last first inside outside small large three four five each every plain short word they them game player'.split(' '));
export const hasHabit = (g, habit) => { const w = habit.match(/^the word "(.+)"$/)?.[1]; if (w) return sayings(g).includes(w); try { return !!HABITS[habit](g); } catch { return false; } };

// ---- a colour to start from: dealt too, because a model left to choose picks the same one every time ----
const HUES = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'teal', 'cyan', 'blue', 'violet', 'purple', 'pink'], AT = [35, 58, 78, 100, 122, 142, 178, 218, 272, 302, 325, 2];
const nearest = (h) => HUES[AT.map((a, i) => [Math.abs(((a - h + 540) % 360) - 180), i]).sort((x, y) => x[0] - y[0])[0][1]];
export function dealColour(rng, past) {
  const recent = past.slice(-4), loudest = (g) => COLOURS(g).filter(strong).sort((a, b) => Math.hypot(b[1], b[2]) - Math.hypot(a[1], a[2]))[0], worn = new Set(recent.map(loudest).filter(Boolean).map((c) => nearest(hue(c)))), grounds = recent.map((g) => COLOURS(g)[0]).filter(Boolean).map((c) => (c[0] < 35 ? 'dark' : c[0] < 70 ? 'middling' : 'light'));
  const loud = rng.pick(HUES.filter((h) => !worn.has(h))), i = HUES.indexOf(loud), ground = rng.pick(HUES.filter((h, j) => Math.min(Math.abs(j - i), 12 - Math.abs(j - i)) >= 2)), tones = ['dark', 'middling', 'light'], fresh = tones.filter((t) => grounds.filter((g) => g === t).length < 2);
  return `the ground ${rng.pick(fresh.length ? fresh : tones)} and a little ${ground}; the loud one ${loud}`;
}
