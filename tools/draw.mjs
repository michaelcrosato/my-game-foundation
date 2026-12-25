// Deals sparks: starting points from outside the model's own habits. Real randomness, and never a card a past game has used.
//   node tools/draw.mjs [--hands 3] [--kind] [--more] [--keep "place=the bakery"] [--seed text] [--json]
// Left alone, a model starts from the same few places every time. A spark is a push, not a rule: hands dealt in full, with colours
// and materials, gave original games that nobody wanted to keep. --kind deals the kind of game too, when nobody asked for one.
// Letters and the shape of the title are always dealt: they are what gives a maker away, and changing them costs a game nothing.
// --more deals material, light, colours, mood and a pair of eyes, for when you're stuck on a look.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { ROOT } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { makeRng } from '../base/rng.js';
import { shelfOfGames, closeness, habits, dealColour } from './lib/facts.mjs';
const args = readArgs(), rng = makeRng(args.seed ?? randomBytes(8).toString('hex')), past = shelfOfGames();
const keep = Object.fromEntries(String(args.keep ?? '').split(/,(?=\w+=)/).filter((s) => s.includes('=')).map((s) => [s.slice(0, s.indexOf('=')).trim(), s.slice(s.indexOf('=') + 1).trim()]));
const ALL = { family: 'The kind of game', place: 'Where', hands: 'For the hands', pressure: 'What pushes back', matter: 'What it is made of', light: 'The light', colours: 'The colours', mood: 'How it feels', letters: 'The letters', front: 'Title and menus', maker: 'Think like' };
const DECKS = Object.fromEntries(Object.entries(ALL).filter(([k]) => ['place', 'hands', 'pressure', 'letters', 'front'].includes(k) || keep[k] || (k === 'family' ? args.kind || args.more : args.more)));
const file = { place: 'places' };
// a deck is groups of cards under "## name" lines; every group gets the same chance, however long it is
const groups = (k) => { const out = []; for (const l of fs.readFileSync(path.join(ROOT, 'workflow/decks', `${file[k] ?? k}.txt`), 'utf8').split('\n').map((x) => x.trim())) { if (l.startsWith('## ')) out.push([]); else if (l && !l.startsWith('#')) { if (!out.length) out.push([]); out.at(-1).push(l); } } return out; };
const deal = (k, ok) => { const g = groups(k).map((c) => rng.shuffle(c.filter(ok))).filter((c) => c.length), out = []; while (g.some((c) => c.length)) for (const c of rng.shuffle(g.filter((x) => x.length))) out.push(c.pop()); return out; };
const FACT = { front: 'menu' }, used = (k, card) => past.some((g) => g[FACT[k] ?? k] && closeness(g[FACT[k] ?? k], card) > (k === 'family' ? 0.95 : 0.5));
const last = past.slice(-2).map((g) => g.family).filter(Boolean);      // the last two games' kinds rest, even though kinds come round again
const piles = Object.fromEntries(Object.keys(DECKS).map((k) => { if (k === 'colours') return [k, Array.from({ length: 12 }, () => dealColour(rng, past))]; const cards = deal(k, (c) => (k === 'family' ? !last.some((f) => closeness(f, c) > 0.95) : ['maker', 'mood'].includes(k) || !used(k, c))); return [k, cards.length >= 6 ? cards : deal(k, () => true)]; }));
const hands = Array.from({ length: +(args.hands ?? 3) }, (_, i) => Object.fromEntries(Object.keys(DECKS).map((k) => [k, keep[k] ?? piles[k][i % piles[k].length]])));
if (args.json) console.log(JSON.stringify(hands, null, 1));
else {
  hands.forEach((h, i) => { console.log(`Spark ${i + 1}`); for (const k in h) console.log(`  ${DECKS[k].padEnd(18)} ${h[k]}${keep[k] ? '   (asked for)' : ''}`); console.log(''); });
  if (past.length) console.log(`Already on the shelf. Make something else:\n${past.slice(-10).map((g) => `  ${g.title ?? g.id}: ${g.place ?? ''}${g.hands ? `. ${g.hands}` : ''}`).join('\n')}\n`);
  const worn = habits(past); if (worn.length) console.log(`Its habits. When you have the choice, choose otherwise, but not at the price of a good look:\n${worn.map((h) => `  ${h.in} of ${h.of}  ${h.habit}`).join('\n')}\n`);
  console.log('A spark is a push away from the first thought, not a rule. What the person asked for wins, then what is fun to hold.');
}
