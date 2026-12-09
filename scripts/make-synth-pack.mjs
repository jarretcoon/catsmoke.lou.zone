// Writes the synthetic tile pack (streaming PR 5b; src/streaming/synthPack.ts) to a folder: `index.bin` and `tiles.bin`, the two files the pack client reads.
//
//   node scripts/make-synth-pack.mjs --out <dir> [--side 28] [--seed 0] [--at x,z]
//
// `--at` is the world point the block is centred on (default the cat's spawn on the Strip, so a visit with `?tilepack=` has tiles around it at once).
// The same arguments always write the same bytes: the SHA-256 lines it prints are how an uploaded folder is checked against a fresh build.
// No network, no credentials: putting the folder in the bucket is a separate manual step (a version folder under tiles/, never overwritten).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildSynthPack, originCentredOn, SYNTH_TILE_M } from '../src/streaming/synthPack.ts';

const SPAWN = { x: 1.5, z: 919.6 };

const args = new Map();
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i];
  if (!k.startsWith('--') || process.argv[i + 1] === undefined) throw new Error(`usage: node scripts/make-synth-pack.mjs --out <dir> [--side 28] [--seed 0] [--at x,z] (got "${k}")`);
  args.set(k.slice(2), process.argv[i + 1]);
}
const out = args.get('out');
if (!out) throw new Error('--out <dir> is needed');
const side = Number(args.get('side') ?? 28);
const seed = Number(args.get('seed') ?? 0);
const at = (args.get('at') ?? `${SPAWN.x},${SPAWN.z}`).split(',').map(Number);
if (at.length !== 2 || !at.every(Number.isFinite)) throw new Error('--at is x,z in metres (for example 1.5,919.6)');

const { originX, originZ } = originCentredOn(side, SYNTH_TILE_M, at[0], at[1]);
const pack = buildSynthPack({ side, seed, originX, originZ });
fs.mkdirSync(out, { recursive: true });
const files = { 'index.bin': pack.index, 'tiles.bin': pack.tiles };
for (const [name, bytes] of Object.entries(files)) fs.writeFileSync(path.join(out, name), bytes);

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const total = pack.index.length + pack.tiles.length;
const buildings = pack.rows.reduce((n, r) => n + r.buildings, 0);
const roads = pack.rows.reduce((n, r) => n + r.roads, 0);
console.log(`${pack.rows.length} tiles (${side} x ${side}, ${SYNTH_TILE_M.toFixed(3)} m each), seed ${seed}, origin ${originX.toFixed(3)}, ${originZ.toFixed(3)}`);
console.log(`${buildings} buildings, ${roads} roads`);
for (const [name, bytes] of Object.entries(files)) console.log(`${name}  ${bytes.length} bytes  sha256 ${sha(bytes)}`);
console.log(`total ${total} bytes (${(total / 1048576).toFixed(2)} MB)`);
