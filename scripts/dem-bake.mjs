// Bakes the ground (terrain PR 11a): USGS 3DEP elevation GeoTIFFs in, one height-field file per quarter-mile tile out.
//
//   node scripts/dem-bake.mjs --in <file or folder>[,<file or folder>...] --out <dir>
//        [--tile-m 402.335] [--origin x,z] [--cell 2] [--step 0.02] [--datum auto|<metres>] [--bounds minX,minZ,maxX,maxZ]
//        [--max-hole 0.005] [--raw]
//
// Writes <out>/ground/0/<x>/<z>.hf (src/streaming/heightField.ts, deflated unless --raw) and <out>/ground/manifest.json. The same inputs and
// options always write the same bytes; the manifest's SHA-256 lines are how a folder is checked against a fresh bake. Nothing is fetched here:
// the inputs are files you already have, either 1 m project tiles from the USGS bucket (prd-tnm.s3.amazonaws.com, StagedProducts/Elevation/1m/
// Projects/NV_ClarkCounty_B22/TIFF/, public domain, LZW + float predictor) or windows cut from the 3DEP image service (exportImage, F32 tiff).
// Defaults: a quarter-mile tile whose (0, 0) corner is the Welcome sign, a 2 m (6.6 ft) lattice, 2 cm steps, the datum the DEM's height at the sign.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { bakeGround, DEFAULTS } from './dem/bake.mjs';

const BOOLEAN = new Set(['raw']);
const args = new Map();
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i];
  if (!k.startsWith('--')) throw new Error(`usage: node scripts/dem-bake.mjs --in <files> --out <dir> [options] (got "${k}")`);
  if (BOOLEAN.has(k.slice(2))) args.set(k.slice(2), true);
  else if (process.argv[i + 1] === undefined) throw new Error(`${k} needs a value`);
  else args.set(k.slice(2), process.argv[++i]);
}
const input = args.get('in');
const out = args.get('out');
if (!input || !out) throw new Error('--in <file or folder> and --out <dir> are needed');
const num = (name, dflt) => (args.has(name) ? Number(args.get(name)) : dflt);
const pair = (name, count) => {
  if (!args.has(name)) return null;
  const v = String(args.get(name)).split(',').map(Number);
  if (v.length !== count || !v.every(Number.isFinite)) throw new Error(`--${name} is ${count} numbers separated by commas`);
  return v;
};

const files = [];
for (const item of String(input).split(',')) {
  const stat = fs.statSync(item);
  if (stat.isDirectory()) {
    for (const f of fs.readdirSync(item).sort()) if (/\.tiff?$/i.test(f)) files.push(path.join(item, f));
  } else files.push(item);
}
if (!files.length) throw new Error(`no .tif files in ${input}`);
const sources = files.map((f) => ({ name: path.basename(f), bytes: fs.readFileSync(f) }));

const origin = pair('origin', 2);
const t0 = Date.now();
const ground = path.join(out, 'ground');
fs.rmSync(ground, { recursive: true, force: true });
let written = 0;
const { manifest } = bakeGround(sources, {
  tileM: num('tile-m', DEFAULTS.tileM),
  originX: origin ? origin[0] : DEFAULTS.originX,
  originZ: origin ? origin[1] : DEFAULTS.originZ,
  cell: num('cell', DEFAULTS.cell),
  step: num('step', DEFAULTS.step),
  datum: args.has('datum') && args.get('datum') !== 'auto' ? Number(args.get('datum')) : 'auto',
  bounds: pair('bounds', 4),
  maxHole: num('max-hole', DEFAULTS.maxHole),
  deflate: args.get('raw') ? null : (raw) => zlib.deflateRawSync(raw, { level: 9 }),
  inflate: (b) => zlib.inflateSync(b),
  onTile(tx, tz, bytes) {
    const dir = path.join(ground, '0', String(tx));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${tz}.hf`), bytes);
    written++;
  },
});
fs.writeFileSync(path.join(ground, 'manifest.json'), `${JSON.stringify(manifest, null, 1)}\n`);

const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ground, 'manifest.json'))).digest('hex');
const t = manifest.totals;
const rel = manifest.tiles.map((x) => x.max - x.min);
console.log(`${written} tiles of ${manifest.grid.tileM.toFixed(3)} m (${manifest.samplesPerSide} x ${manifest.samplesPerSide} samples, cell ${manifest.cell.toFixed(4)} m), ${t.skipped} outside the sources, ${t.holesFilled} edge samples filled`);
console.log(`datum ${manifest.datum.metres} m (${manifest.datum.note}); ${manifest.sources.length} source file(s)`);
console.log(`${(t.bytes / 1048576).toFixed(2)} MB in all, ${(t.bytes / Math.max(1, written) / 1024).toFixed(1)} KB a tile; relief inside a tile: median ${rel.sort((a, b) => a - b)[rel.length >> 1]?.toFixed(2)} m, most ${rel[rel.length - 1]?.toFixed(2)} m`);
console.log(`manifest.json sha256 ${sha}`);
console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`);
