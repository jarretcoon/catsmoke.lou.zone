// scripts/airport-bake.mjs: what the area and road chunks do not carry of Harry Reid International Airport, from the same OpenStreetMap raw
// captures (a sha256-checked local cache), in the one world frame: the airfield boundary (where the fence stands), runways, taxiways, aprons,
// stopways, helipads, jet bridges, parking positions and the two mouths of the Airport Connector's tunnel. Buildings, car parks and roads stay in data/osm/areas and data/osm/chunks.
//
//   node scripts/airport-bake.mjs build --cache <dir>     writes data/osm/airport.json
//   node scripts/airport-bake.mjs check --cache <dir>     the committed file is what this tool builds from the raw cache
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFrame, parseOsm, quantise, toWorld } from './osm-frame.mjs';
import { mergeParsed, assembleRings } from './osm-areas.mjs';
import { LICENSE, cmp, readManifest, readVerified, sha256 } from './osm/manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'osm', 'airport.json');
/** South, west, north, east: the airport and a little past it. */
const BOX = [36.04, -115.19, 36.11, -115.11];
const TAXI_W = { taxiway: 23, taxilane: 12 };
const RUNWAY_W = 46; // 150 ft, what the mapped ones say

export function extractAirport(nodes, ways, relations, frame) {
  const xz = (id) => {
    const n = nodes.get(id);
    if (!n) return null;
    const p = toWorld(frame, n.lon, n.lat);
    return [quantise(p.x), quantise(p.z)];
  };
  const line = (w) => w.nodes.map(xz).filter(Boolean);
  const sorted = [...ways.values()].sort((a, b) => a.id - b.id);
  const of = (kind) => sorted.filter((w) => w.tags.aeroway === kind);
  const ring = (pts) => (pts.length > 1 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1] ? pts.slice(0, -1) : pts);

  // the field's edge: the aerodrome outline
  let boundary = null;
  for (const w of of('aerodrome')) if (/Harry Reid/i.test(w.tags.name ?? '')) boundary = ring(line(w));
  if (!boundary) {
    for (const r of relations.values()) {
      if (r.tags.aeroway !== 'aerodrome' || !/Harry Reid/i.test(r.tags.name ?? '')) continue;
      const rings = assembleRings(r.members.filter((m) => m.type === 'way' && m.role !== 'inner').map((m) => ways.get(m.ref)?.nodes).filter(Boolean));
      boundary = rings ? ring(rings[0].map(xz).filter(Boolean)) : null;
    }
  }

  // runways: the pieces of one ref are one runway, its ends the two points farthest along it; end `a` is named first (08 west, 01 south)
  const pieces = new Map();
  for (const w of of('runway')) {
    const ref = w.tags.ref;
    if (!ref) continue;
    const have = pieces.get(ref) ?? { pts: [], width: 0 };
    have.pts.push(...line(w));
    have.width = Math.max(have.width, Number.parseFloat(w.tags.width) || 0);
    pieces.set(ref, have);
  }
  const runways = [...pieces.keys()].sort(cmp).map((ref) => {
    const { pts, width } = pieces.get(ref);
    let best = [pts[0], pts[0], 0];
    for (const p of pts) for (const q of pts) {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d > best[2]) best = [p, q, d];
    }
    const ends = ref.split('/').map((s) => s.trim());
    const low = [...ends].sort((p, q) => Number.parseInt(p, 10) - Number.parseInt(q, 10));
    const first = low[0]; // 01 or 08: you land on it heading north or east, so it is painted at the south or the west end
    const eastward = Number.parseInt(first, 10) >= 5 && Number.parseInt(first, 10) <= 13;
    let [a, b] = best;
    if (eastward ? a[0] > b[0] : a[1] < b[1]) [a, b] = [b, a];
    return { ends: low, a, b, width: width || RUNWAY_W };
  });

  const taxiways = sorted
    .filter((w) => w.tags.aeroway === 'taxiway' || w.tags.aeroway === 'taxilane')
    .map((w) => ({ w: Number.parseFloat(w.tags.width) || TAXI_W[w.tags.aeroway], lane: w.tags.aeroway === 'taxilane' ? 1 : 0, pts: line(w) }))
    .filter((t) => t.pts.length > 1);
  const aprons = of('apron').map((w) => ring(line(w))).filter((r) => r.length >= 3);
  const stopways = of('stopway').map((w) => ({ w: Number.parseFloat(w.tags.width) || RUNWAY_W, pts: line(w) })).filter((s) => s.pts.length > 1);
  const helipads = of('helipad').map((w) => {
    const r = ring(line(w));
    return [quantise(r.reduce((s, p) => s + p[0], 0) / r.length), quantise(r.reduce((s, p) => s + p[1], 0) / r.length)];
  });

  // the Connector's tunnel under the runways: where its carriageways meet the open road (each mouth: where it is, and the way back out)
  const tunnel = sorted.filter((w) => w.tags.tunnel === 'yes' && w.tags.highway === 'motorway' && w.tags.name === 'Airport Connector');
  const inTunnel = new Set(tunnel.map((w) => w.id));
  const portals = [];
  for (const w of tunnel) {
    for (const end of [w.nodes[0], w.nodes.at(-1)]) {
      if (tunnel.some((o) => o !== w && (o.nodes[0] === end || o.nodes.at(-1) === end))) continue;
      const open = sorted.find((o) => !inTunnel.has(o.id) && o.tags.highway && (o.nodes[0] === end || o.nodes.at(-1) === end));
      if (!open) continue;
      const pts = line(open);
      if (open.nodes[0] !== end) pts.reverse();
      portals.push({ at: pts[0], out: pts[1], lanes: Number.parseInt(open.tags.lanes, 10) || 2 });
    }
  }
  portals.sort((p, q) => p.at[1] - q.at[1] || p.at[0] - q.at[0]);

  // the gates' jet bridges and the lines the airliners stop on (each ends where the nose wheel stands)
  const jetBridges = of('jet_bridge').map(line).filter((p) => p.length > 1);
  const stands = of('parking_position').map((w) => ({ ref: w.tags.ref ?? '', pts: line(w) })).filter((s) => s.pts.length > 1);
  return { boundary: boundary ?? [], runways, taxiways, aprons, stopways, helipads, portals, jetBridges, stands };
}

export function airportText(data, files) {
  const J = JSON.stringify;
  const list = (k) => `"${k}": [\n${data[k].map((x) => '    ' + J(x)).join(',\n')}\n  ]`;
  const digest = sha256(files.map((f) => `${f.file} ${f.sha256}\n`).join(''));
  const lines = [`"_license": ${J(LICENSE)}`, `"_source": ${J({ manifest: 'data/osm/manifest.json', files: files.length, digest })}`, `"format": 1`, ...Object.keys(data).map(list)];
  return `{\n  ${lines.join(',\n  ')}\n}\n`;
}

export async function buildAirport(cache, manifestPath = path.join(ROOT, 'data', 'osm', 'manifest.json')) {
  const files = readManifest(manifestPath)
    .files.filter((f) => f.area === 'south' && f.bbox && f.bbox[2] > BOX[0] && f.bbox[0] < BOX[2] && f.bbox[3] > BOX[1] && f.bbox[1] < BOX[3])
    .sort((a, b) => cmp(a.file, b.file));
  const merged = mergeParsed(files.map((entry) => ({ file: entry.file, parsed: parseOsm(readVerified(cache, entry).toString('utf8')) })));
  return airportText(extractAirport(merged.nodes, merged.ways, merged.relations, await loadFrame()), files);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, flag, dir] = process.argv.slice(2);
  if (!['build', 'check'].includes(cmd) || flag !== '--cache' || !dir) {
    console.error('usage: airport-bake.mjs build|check --cache DIR');
    process.exit(2);
  }
  const text = await buildAirport(path.resolve(dir));
  if (cmd === 'build') {
    fs.writeFileSync(OUT, text);
    console.log(`wrote ${OUT}, ${Math.round(text.length / 1024)} KB`);
  } else if (fs.readFileSync(OUT, 'utf8') !== text) {
    console.error('check FAILED: data/osm/airport.json is not what this tool builds from the raw cache');
    process.exit(1);
  } else console.log('check: data/osm/airport.json is what this tool builds from the raw cache');
}
