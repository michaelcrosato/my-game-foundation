// Deals starting points from outside the model's own habits. Real randomness, and never a card a past game has used.
//   node tools/draw.mjs [--hands 3] [--keep "place=the bakery,family=one vehicle ..."] [--seed text] [--json]
// Left alone, a model starts from the same few places every time. Three unlike hands give it somewhere else to start.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { ROOT } from './lib/open.mjs';
import { readArgs } from './lib/args.mjs';
import { makeRng } from '../base/rng.js';
import { shelfOfGames, closeness } from './lib/facts.mjs';
const args = readArgs(), rng = makeRng(args.seed ?? randomBytes(8).toString('hex')), past = shelfOfGames();
const keep = Object.fromEntries(String(args.keep ?? '').split(/,(?=\w+=)/).filter((s) => s.includes('=')).map((s) => [s.slice(0, s.indexOf('=')).trim(), s.slice(s.indexOf('=') + 1).trim()]));
const DECKS = { family: 'How it moves', hands: 'What the hands do', place: 'Where and when', pressure: 'What pushes back', matter: 'What it is made of', light: 'The light', maker: 'Think like' };
const file = { place: 'places' };
const deck = (k) => fs.readFileSync(path.join(ROOT, 'workflow/decks', `${file[k] ?? k}.txt`), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const used = (k, card) => past.some((g) => g[k] && closeness(g[k], card) > (k === 'family' ? 0.95 : 0.5));
const last = past.slice(-2).map((g) => g.family).filter(Boolean);      // the last two games' kinds rest, even though kinds come round again
const piles = Object.fromEntries(Object.keys(DECKS).map((k) => { let cards = deck(k).filter((c) => (k === 'family' ? !last.some((f) => closeness(f, c) > 0.95) : k === 'maker' || !used(k, c))); if (cards.length < 6) cards = deck(k); return [k, rng.shuffle(cards)]; }));
const hands = Array.from({ length: +(args.hands ?? 3) }, (_, i) => Object.fromEntries(Object.keys(DECKS).map((k) => [k, keep[k] ?? piles[k][i % piles[k].length]])));
if (args.json) console.log(JSON.stringify(hands, null, 1));
else {
  hands.forEach((h, i) => { console.log(`Hand ${i + 1}`); for (const k in h) console.log(`  ${DECKS[k].padEnd(18)} ${h[k]}${keep[k] ? '   (asked for)' : ''}`); console.log(''); });
  console.log('A hand is a place to start, not a rule. Drop a card that fights the others. What the person asked for always wins.');
}
