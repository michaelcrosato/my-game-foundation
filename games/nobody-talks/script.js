// Reads story.js into small programs, one a scene, and says what is true in the house. Pure: no page, no clock.
import { STORY, WORDS } from './story.js';

/** scenes['teo tell cat'] = { ops, id, who, kind, key, chip, cond } */
export const SCENES = {};
export const LISTS = {};                                   // LISTS.teo = [{ kind:'ask'|'tell', key, chip, cond }]

const strip = (t) => t.replace(/\{(\w+)\|([^}]*)\}/g, '$2');
export const wordsIn = (t) => [...t.matchAll(/\{(\w+)\|([^}]*)\}/g)].map((m) => m[1]);
export const plain = strip;

function compile(rows) {
  const ops = [];
  const depth = (r) => (r.length - r.trimStart().length) / 2;
  const block = (i, d) => {
    const ifs = [];
    while (i < rows.length) {
      const raw = rows[i], at = depth(raw), t = raw.trim();
      if (at < d) break;
      if (t.startsWith('>')) {
        const pick = { op: 'pick', of: [] }, ends = []; ops.push(pick);
        while (i < rows.length && depth(rows[i]) === d && rows[i].trim().startsWith('>')) {
          const m = rows[i].trim().match(/^>\s*(?:\(([^)]*)\)\s*)?(.*)$/);
          pick.of.push({ text: m[2], cond: m[1] ?? null, to: ops.length });
          i = block(i + 1, d + 1); ends.push(ops.length); ops.push({ op: 'jump', to: 0 });
        }
        for (const e of ends) ops[e].to = ops.length;
        continue;
      }
      const d1 = t.match(/^\[(\w+)\s*(.*?)\]$/);
      if (d1) {
        const [, name, rest] = d1;
        if (name === 'if') { ifs.push({ miss: ops.length, end: null }); ops.push({ op: 'unless', cond: rest, to: 0 }); }
        else if (name === 'else') { const f = ifs.at(-1); f.end = ops.length; ops.push({ op: 'jump', to: 0 }); ops[f.miss].to = ops.length; f.miss = null; }
        else if (name === 'end') { const f = ifs.pop(); if (f.miss !== null) ops[f.miss].to = ops.length; if (f.end !== null) ops[f.end].to = ops.length; }
        else ops.push({ op: 'do', name, arg: rest });
      } else {
        const m = t.match(/^(-|\w+)(?:~(\w+))?:\s*(.*)$/); if (!m) throw new Error(`Can't read: ${t}`);
        ops.push({ op: 'say', who: m[1] === '-' ? null : m[1], mood: m[2] ?? 'plain', text: m[3] });
      }
      i++;
    }
    return i;
  };
  block(0, 0); ops.push({ op: 'end' });
  return ops;
}

let head = null, rows = [];
const shut = () => {
  if (!head) return;
  const m = head.match(/^@(\w+) (\w+)(?: (\w+))?(?: "([^"]*)")?(?: if (.*))?$/); if (!m) throw new Error(`Can't read: ${head}`);
  const [, who, kind, key, chip, cond] = m, id = [who, kind, key].filter(Boolean).join(' ');
  SCENES[id] = { id, who, kind, key, chip, cond: cond ?? null, ops: compile(rows) };
  (LISTS[who] ??= []).push(SCENES[id]);
};
for (const line of STORY.split('\n')) { if (line.startsWith('@')) { shut(); head = line.trim(); rows = []; } else if (line.trim()) rows.push(line.trimEnd()); }
shut();

/** How many different things can be told to people, all in all: for the page at the end. */
export const TELLS = Object.values(SCENES).filter((s) => (s.kind === 'tell' && !(s.who === 'rook'))).length + Object.values(SCENES).filter((s) => s.who === 'rook' && s.kind === 'tell').length;

export const SIX = ['timur', 'juno', 'rook', 'teo', 'hettie', 'ilya'];
export const seated = (w) => SIX.filter((k) => w.folk[k].place === 'room').length;
const atom = (w, a) => {
  if (a.startsWith('w:')) return w.words.includes(a.slice(2));
  if (a.startsWith('t:')) return !!w.told[a.slice(2)];
  if (a.startsWith('s:')) return ['room', 'roof'].includes(w.folk[a.slice(2)].place);
  const m = a.match(/^(\w+)([=<>])(\d+)$/); if (m) { const v = m[1] === 'seated' ? seated(w) : w[m[1]], n = +m[3]; return m[2] === '=' ? v === n : m[2] === '<' ? v < n : v > n; }
  if (a === 'namecat') return Object.keys(w.flags).some((f) => f.startsWith('name.'));
  return !!w.flags[a];
};
export const holds = (w, cond) => !cond || cond.split('|').some((part) => part.split('&').every((x) => { const a = x.trim(); return a[0] === '!' ? !atom(w, a.slice(1)) : atom(w, a); }));
export { WORDS };
