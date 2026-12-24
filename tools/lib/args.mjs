/** --name value, --flag, and everything else in `_`. */
export function readArgs(list = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < list.length; i++) {
    if (!list[i].startsWith('--')) { out._.push(list[i]); continue; }
    const [k, v] = list[i].slice(2).split('=');
    out[k] = v ?? (list[i + 1] !== undefined && !list[i + 1].startsWith('--') ? list[++i] : true);
  }
  return out;
}
