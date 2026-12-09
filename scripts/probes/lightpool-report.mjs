// The table for a light pool probe run (scripts/probes/lightpool-compare.mjs): every shard's views in one place.
//
//   node scripts/probes/lightpool-report.mjs lp-20                  how far the pool pictures are from the all-lights pictures
//   node scripts/probes/lightpool-report.mjs lp-20 --calls=lp-off   and whether the draw calls and triangles match a --size=0 run
//
// <dir> holds the views' .json files directly (a run without --shard) or in s1, s2, ... sub-folders (one --out=<dir>/sN per shard).
// Draw calls only compare between runs that used the same --shard layout: a view's numbers depend a little on the view run before it.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--'));
const callsDir = args.find((a) => a.startsWith('--calls='))?.slice(8);
if (!dir) throw new Error('usage: lightpool-report.mjs <dir> [--calls=<dir of a --size=0 run>]');

function load(root) {
  const rows = new Map();
  const read = (d) => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) read(p);
      else if (f.endsWith('.json') && !f.startsWith('summary')) {
        const r = JSON.parse(fs.readFileSync(p, 'utf8'));
        rows.set(r.id, r);
      }
    }
  };
  read(root);
  return [...rows.values()];
}

const rows = load(dir);
const rel = rows.map((r) => r.pool?.relevant ?? 0);
console.log(`${rows.length} views, pool of ${rows.find((r) => r.pool)?.pool.size ?? '-'} lights`);
console.log(`lights touching a view: most ${Math.max(0, ...rel)}, mean ${(rel.reduce((a, b) => a + b, 0) / Math.max(1, rel.length)).toFixed(1)}; views that dropped a light: ${rows.filter((r) => r.pool?.dropped > 0).length}`);
const cmp = rows.filter((r) => r.vsAll);
if (cmp.length) {
  console.log(`\npool picture against the all-lights picture of the same frame (pixels whose largest channel differs by more than N of 255):`);
  for (const k of [0, 1, 2, 4, 8, 16]) {
    const v = cmp.filter((r) => r.vsAll.over[k] > 0);
    console.log(`  over ${String(k).padStart(2)}: ${String(v.length).padStart(3)} views, at most ${Math.max(0, ...cmp.map((r) => r.vsAll.over[k]))} pixels in one view`);
  }
  console.log(`  largest difference anywhere: ${Math.max(0, ...cmp.map((r) => r.vsAll.max))} of 255`);
  console.log(`  views whose pool picture differs from itself drawn again: ${cmp.filter((r) => r.again.over[0] > 0).length}`);
  const worst = cmp.filter((r) => r.vsAll.over[1] > 0).sort((a, b) => b.vsAll.over[2] - a.vsAll.over[2] || b.vsAll.max - a.vsAll.max).slice(0, 12);
  if (worst.length) console.log('\nthe views that differ most:');
  for (const r of worst) console.log(`  ${r.id.padEnd(40)} lights ${String(r.pool.relevant).padStart(2)}  >0: ${String(r.vsAll.over[0]).padStart(5)}  >2: ${String(r.vsAll.over[2]).padStart(5)}  >8: ${String(r.vsAll.over[8]).padStart(5)}  largest ${String(r.vsAll.max).padStart(3)}  box ${JSON.stringify(r.vsAll.box)}`);
}
if (callsDir) {
  const base = new Map(load(callsDir).map((r) => [r.id, r]));
  const missing = rows.filter((r) => !base.has(r.id));
  const calls = rows.filter((r) => base.has(r.id) && base.get(r.id).calls !== r.calls);
  const tris = rows.filter((r) => base.has(r.id) && base.get(r.id).tris !== r.tris);
  console.log(`\nagainst ${callsDir}: ${rows.length - missing.length} views compared, draw calls differ in ${calls.length}, triangles in ${tris.length}${missing.length ? `, ${missing.length} missing there` : ''}`);
  for (const r of calls.slice(0, 10)) console.log(`  ${r.id}: ${base.get(r.id).calls} -> ${r.calls}`);
}
