// Reads a game's one-page sheet, GAME.md: "## Heading" followed by the answer.
import fs from 'node:fs';
import path from 'node:path';
export const PARTS = {
  'The ask': 'what the person wished for, in their own words',
  'Its word': 'the word in the ask that matters most, and the rule that makes it true every minute',
  'The hands': "what they do from the first second, and why that's a pleasure",
  'The place': "where it is, who I am and what I'm after",
  "What's new, and when": 'the things that stay and meet each other, and the chapters',
};
/** The long sheet of rounds 2 to 7. */
const LONG = {
  'The game': 'what I do and what I want, in one plain sentence',
  'The toy': 'the main move, why it is fun with no goal, and what it chains with',
  'The first ten seconds': 'what they see, want and do first',
  'What the ask promises': 'its own words, one a line, and what a player would see that keeps each',
  'The heap': 'twenty things or more that stay and meet each other, a line each, and when each first turns up',
  'The look': 'a place people want to be, its style, how you, the floor, the danger and the goal come apart, the camera',
  'What a mistake costs, what a good go earns': 'where you come back and how fast; what there is to find, beat and open',
  'The controls': 'what each device does, and what touch does by itself',
  'What it sounds like': 'the sources of its sounds',
  'Finished means': 'things that can be counted or seen, not "polished"',
};
/** Games made before the heap named what was new, level by level, in its place. */
const BEFORE = "What's new, and when";
/** The sheet as it was for the first six games. */
const OLD = {
  'The idea': 'what the player does, in one sentence with a verb, and the one rule only this game has',
  'The place': 'a particular place, time and weather, and why this happens there',
  'The look': 'the real material, craft or place it is drawn from; light; at most five colours with their jobs',
  'Never': 'the clichés of this kind of game that are not allowed here',
  'The controls': 'what each device does, and what touch does by itself',
  'What it sounds like': 'the sources of its sounds',
  'Finished means': 'things that can be counted or seen, not "polished"',
};
export function readSheet(dir) {
  const file = path.join(dir, 'GAME.md');
  if (!fs.existsSync(file)) return null;
  const text = fs.readFileSync(file, 'utf8'), out = { title: text.match(/^# (.+)/m)?.[1]?.trim() ?? '' };
  for (const part of text.split(/^## /m).slice(1)) { const [head, ...rest] = part.split('\n'); out[head.trim()] = rest.join('\n').replace(/<!--[\s\S]*?-->/g, '').trim(); }
  return out;
}
export function sheetFaults(sheet) {
  if (!sheet) return [{ kind: 'FAIL', text: 'There is no GAME.md. Start a game with tools/new.mjs: the sheet comes before the code.' }];
  const out = [];
  for (const [p, what] of Object.entries(sheet['The idea'] ? OLD : sheet['The game'] ? LONG : PARTS)) if (!(sheet[BEFORE] && /^(The heap|What the ask promises)$/.test(p)) && (!sheet[p] || sheet[p].length < 20)) out.push({ kind: 'FAIL', text: `GAME.md: "${p}" is empty. It should say ${what}.` });
  return out;
}
