// scripts/airfield-data.mjs: the airfield's flat shapes by the Welcome sign (aprons, taxiways, runways, helipads), from the same local raw
// OpenStreetMap cache as scripts/osm-frame.mjs, in the same world frame. The area chunks don't carry `aeroway`.
//
//   node scripts/airfield-data.mjs --cache <dir> [--out data/osm/airfield.json]
//
// No network: every raw file is checked against the manifest's sha256 before it is read.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_MANIFEST_LABEL, loadFrame, parseOsm, quantise, toWorld } from './osm-frame.mjs';
import { LICENSE, cmp, readManifest, readVerified, sha256 } from './osm/manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** The ground the airfield district draws, in world metres: west of this box's east side, between the ramp's north end and Sunset Road. */
const BOX = { minX: -20, maxX: 1150, minZ: 2900, maxZ: 4820 };
const LINES = new Set(['taxiway', 'taxilane', 'runway', 'stopway']);

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : process.argv[i + 1];
};
const cache = arg('--cache');
if (!cache) throw new Error('airfield-data: --cache <dir> (the raw archive root, as for osm-frame.mjs)');
const out = arg('--out', path.join(ROOT, 'data', 'osm', 'airfield.json'));
const manifest = readManifest(path.join(ROOT, DEFAULT_MANIFEST_LABEL));
const files = manifest.files.filter((f) => f.area === 'south' && f.kind === 'api-map');

const nodes = new Map();
const ways = new Map();
for (const entry of [...files].sort((a, b) => cmp(a.file, b.file))) {
  const x = parseOsm(readVerified(cache, entry).toString('utf8'));
  for (const [id, n] of x.nodes) if (!nodes.has(id) || n.version > nodes.get(id).version) nodes.set(id, n);
  for (const [id, w] of x.ways) if (w.tags.aeroway && (!ways.has(id) || w.version > ways.get(id).version)) ways.set(id, w);
}

const frame = await loadFrame();
const shapes = [];
for (const w of [...ways.values()].sort((a, b) => a.id - b.id)) {
  const k = w.tags.aeroway;
  if (k !== 'apron' && k !== 'helipad' && !LINES.has(k)) continue;
  const pts = w.nodes.flatMap((id) => {
    const n = nodes.get(id);
    if (!n) return [];
    const p = toWorld(frame, n.lon, n.lat);
    return [[quantise(p.x), quantise(p.z)]];
  });
  if (pts.length < 2 || pts.every(([x]) => x < BOX.minX) || pts.every(([x]) => x > BOX.maxX) || pts.every(([, z]) => z < BOX.minZ) || pts.every(([, z]) => z > BOX.maxZ)) continue;
  const width = Number.parseFloat(w.tags.width);
  shapes.push({ id: w.id, k, ref: w.tags.ref ?? '', ...(width > 0 ? { width } : {}), pts });
}

const data = { _license: LICENSE, _source: { manifest: DEFAULT_MANIFEST_LABEL, sha256: sha256(fs.readFileSync(path.join(ROOT, DEFAULT_MANIFEST_LABEL))) }, shapes };
fs.writeFileSync(out, `${JSON.stringify(data)}\n`);
console.log(out, shapes.length, 'shapes', (fs.statSync(out).size / 1024).toFixed(0), 'KB');
