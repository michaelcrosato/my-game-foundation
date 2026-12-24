// Reads a game's one-page sheet, GAME.md: "## Heading" followed by the answer.
import fs from 'node:fs';
import path from 'node:path';
export const PARTS = {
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
  for (const [p, what] of Object.entries(PARTS)) if (!sheet[p] || sheet[p].length < 20) out.push({ kind: 'FAIL', text: `GAME.md: "${p}" is empty. It should say ${what}.` });
  return out;
}
