// Puts every view's draw-call budget (`maxCalls`) at what a check run measured, so the check fails when a pull request adds more than
// 3% (see `callsAllowed`). The count is the same on every run (the check freezes the sim), so the budget is the measured number.
//
//   node scripts/rebaseline-calls.mjs check-out/metrics.json [more metrics.json ...]   (a sharded run has one per shard)
//   add --dry to only list what would change
//
// A view's line is edited in place, so the files keep their layout and a diff shows only the numbers.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const measured = new Map();
for (const f of args.filter((a) => !a.startsWith('--'))) {
  for (const v of JSON.parse(fs.readFileSync(f, 'utf8')).views ?? []) measured.set(v.id, v.calls);
}
if (!measured.size) {
  console.error('no metrics given: pass the check-out/metrics.json of a full run');
  process.exit(1);
}

const dir = path.join(ROOT, 'checks');
const files = [path.join(dir, 'postcards.json'), ...fs.readdirSync(path.join(dir, 'postcards.d')).filter((n) => n.endsWith('.json')).sort().map((n) => path.join(dir, 'postcards.d', n))];
let changed = 0;
let same = 0;
const missing = new Set(measured.keys());
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  let touched = false;
  // a view is on one line, or spread over several: its maxCalls is the first one after its id
  const out = text.replace(/("id":\s*"([^"]+)"(?:(?!"id":)[\s\S])*?"maxCalls":\s*)(\d+)/g, (all, head, id, old) => {
    if (!measured.has(id)) return all;
    missing.delete(id);
    const now = measured.get(id);
    if (+old === now) {
      same++;
      return all;
    }
    changed++;
    touched = true;
    console.log(`${id.padEnd(34)} ${String(old).padStart(5)} -> ${String(now).padStart(5)}`);
    return head + now;
  });
  if (touched && !dry) fs.writeFileSync(file, out);
}
console.log(`${changed} budgets ${dry ? 'would change' : 'changed'}, ${same} already right${missing.size ? `, ${missing.size} measured views have no maxCalls line (${[...missing].slice(0, 8).join(', ')}${missing.size > 8 ? ', ...' : ''})` : ''}`);
