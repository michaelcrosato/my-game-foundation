// The worn roads: a sheet that lies on one is told so, one that doesn't isn't, and nothing is forbidden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { wornRoads } from '../tools/lib/facts.mjs';
import { ROOT } from '../tools/lib/open.mjs';

test('a sheet on a worn road is told which', () => {
  assert.match(wornRoads('I am a red sock. My twin hangs on a washing line across the yard.')[0].road, /sock/);
  assert.match(wornRoads('Tell the teacher an excuse, and whatever you shoot next comes true.')[0].road, /story/);
});
test('the same words far apart, or in a comment, are no road', () => {
  assert.deepEqual(wornRoads(`A sock drawer salesman. ${'He walks on. '.repeat(30)} The finish line.`), []);
  assert.deepEqual(wornRoads('A tram depot. <!-- a sock on a washing line -->'), []);
});
test('every road in the list is whole, and is found by its own words', () => {
  const lines = fs.readFileSync(path.join(ROOT, 'workflow/worn.txt'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
  assert.ok(lines.length > 3);
  for (const l of lines) { const [road, seen, words] = l.split('|').map((x) => x.trim()); assert.ok(road && seen && words, l); assert.ok(wornRoads(words.split(';').map((g) => g.split(',')[0]).join(' ')).some((r) => r.road === road), road); }
});
test('alike --idea says it and does not fail for it', () => {
  const out = execFileSync(process.execPath, ['tools/alike.mjs', 'the-other-sock', '--idea'], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /Worn roads/);
});
