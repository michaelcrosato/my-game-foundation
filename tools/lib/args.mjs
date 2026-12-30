/** --name value, --flag, and everything else in `_`. The same name twice is both of them: --set a=1 --set b=2 is --set a=1,b=2 */
export function readArgs(list = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < list.length; i++) {
    if (!list[i].startsWith('--')) { out._.push(list[i]); continue; }
    const [k, v] = list[i].slice(2).split('=');
    const is = v ?? (list[i + 1] !== undefined && !list[i + 1].startsWith('--') ? list[++i] : true);
    out[k] = k in out && is !== true && out[k] !== true ? `${out[k]},${is}` : is;
  }
  return out;
}
