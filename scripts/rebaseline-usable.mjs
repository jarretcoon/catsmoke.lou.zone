// Puts checks/usable.json at what a check run measured: for each kind, how many things look usable and are not (`dead`).
// The check fails when a kind has more than this, so it only ever goes down (src/world/usable.ts says what counts).
//
//   node scripts/rebaseline-usable.mjs check-out/metrics.json     (a merged run, or shard 1 of a sharded one)
//   add --dry to only print it
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const file = args.find((a) => !a.startsWith('--'));
const usable = file ? JSON.parse(fs.readFileSync(file, 'utf8')).usable : null;
if (!usable) {
  console.error('no usable report: pass the check-out/metrics.json of a run that included shard 1 (the report is in shard 1)');
  process.exit(1);
}
const kinds = {};
for (const [kind, k] of Object.entries(usable.kinds).sort(([a], [b]) => a.localeCompare(b))) kinds[kind] = { dead: k.dead, total: k.total };
const out = {
  note: 'Things the kits drew that look usable and are not, per kind (src/world/usable.ts). The check fails when a kind has more; lower these as things are made to work (node scripts/rebaseline-usable.mjs check-out/metrics.json).',
  kinds,
};
const text = JSON.stringify(out, null, 2) + '\n';
if (dry) console.log(text);
else {
  fs.writeFileSync(path.join(ROOT, 'checks', 'usable.json'), text);
  console.log(`checks/usable.json: ${Object.entries(kinds).map(([k, v]) => `${k} ${v.dead}/${v.total}`).join(', ')}`);
}
