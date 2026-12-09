// scripts/osm-fixture.mjs: cuts the committed test fixture checks/unit/fixtures/osm-mini/ out of the raw archive (cache only, no network).
// Run by hand when the fixture must be remade; CI never needs the archive because the fixture is committed.
//
//   node scripts/osm-fixture.mjs --cache <dir> [--out checks/unit/fixtures/osm-mini] [--report]
//
// The fixture is a real extract: roads and rail from seven windows of the south capture (a diamond interchange with ramps and a
// flyover, the Airport Connector trench with its portal, a Union Pacific level crossing, two one-way couplets, the Boulevard,
// a bend of 27 degrees, the I-215 diagonal) plus the OSM node nearest each of ten landmarks. It carries its own manifest.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, classify, loadFrame, parseOsm, writeAll } from './osm-frame.mjs';
import { LICENSE, cmp, readManifest, readVerified, sha256 } from './osm/manifest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const DATE = '2026-12-08';

const WINDOWS = [
  { name: 'diamond', rect: [-1100, 2950, -350, 3500], cls: ['motorway', 'motorway_link', 'trunk', 'primary', 'primary_link', 'secondary'] },
  { name: 'connector', rect: [1100, 4650, 2650, 5350], cls: ['motorway', 'motorway_link', 'trunk', 'primary', 'secondary', 'tertiary', 'rail'], tunnel: true },
  { name: 'paradise-couplet', rect: [2250, 2100, 2600, 2800], cls: ['primary', 'secondary', 'tertiary', 'primary_link'] },
  { name: 'hidden-well', rect: [0, 5500, 1250, 5900], cls: ['motorway', 'motorway_link', 'primary', 'primary_link', 'secondary', 'tertiary'] },
  { name: 'boulevard', rect: [-250, 2200, 250, 3600], cls: ['primary', 'secondary', 'tertiary'] },
  { name: 'diagonal', rect: [2650, 5400, 6800, 7300], cls: ['motorway'] },
];
const EXTRA_WAYS = new Set([1042635188, 601503804, 1034720053]); // West Russell Road bends of 27, 34 and 20 degrees

// Landmarks: OSM node (or first node of the way) whose name matches; searched in the south capture and the landmarks area.
const LANDMARKS = [
  { id: 'welcome-sign', node: 1485974042 },
  { id: 'mandalay-bay', re: /Mandalay Bay/i, near: [-115.1763, 36.0905] },
  { id: 'luxor', re: /Luxor/i, near: [-115.1761, 36.0955] },
  { id: 'terminal-1', re: /^Terminal 1$/i, near: [-115.1516, 36.0845] },
  { id: 'allegiant-stadium', re: /^Allegiant Stadium$/i, near: [-115.1833, 36.0909] },
  { id: 'bellagio-fountains', re: /Fountains of Bellagio/i, near: [-115.1768, 36.1127] },
  { id: 'caesars-palace', re: /^Caesars Palace Hotel and Casino$/i, near: [-115.1748, 36.1162] },
  { id: 'venetian', re: /^Venetian Tower$|^The Venetian( Resort)?$/i, near: [-115.1697, 36.1212] },
  { id: 'wynn', re: /^Wynn Las Vegas( Casino)?$/i, near: [-115.1663, 36.1264] },
  { id: 'strat', re: /STRAT|Stratosphere/i, near: [-115.1565, 36.1473] },
];

const BAD_NAME = /(Road|Drive|Tram|Garage|Parking|Gate|Station|Entrance|Boulevard|Avenue|Way|Lane|Plaza|Express|Self)/i;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function main() {
  const argv = process.argv.slice(2);
  const get = (k) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : undefined);
  const cache = path.resolve(get('cache') ?? '');
  const outDir = path.resolve(get('out') ?? path.join(ROOT, 'checks', 'unit', 'fixtures', 'osm-mini'));
  const manifest = readManifest(path.join(cache, 'manifest.json'));
  const frame = await loadFrame();
  const toXZ = (lon, lat) => {
    const [E, N] = frame.project(lon, lat);
    return [frame.WELCOME_X + E * frame.MILE_M, frame.WELCOME_Z - N * frame.MILE_M];
  };
  const inRect = (p, r) => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3];

  const wayPick = new Map(); // id -> way
  const nodePick = new Map(); // id -> node
  const landmarks = [];
  const wantNodes = LANDMARKS.filter((l) => l.node).map((l) => l.node);
  const cands = new Map(LANDMARKS.filter((l) => l.re).map((l) => [l.id, []]));
  for (const entry of manifest.files.filter((f) => f.area === 'south' || f.area === 'landmarks').sort((a, b) => cmp(a.file, b.file))) {
    const parsed = parseOsm(readVerified(cache, entry).toString('utf8'));
    for (const w of parsed.ways.values()) {
      const c = classify(w.tags);
      const nodes = w.nodes.map((id) => parsed.nodes.get(id));
      if (nodes.some((n) => !n)) continue;
      if (c) {
        const pts = nodes.map((n) => toXZ(n.lon, n.lat));
        const hit = EXTRA_WAYS.has(w.id) || WINDOWS.some((win) => (win.cls.includes(c.cls) || (win.tunnel && w.tags.tunnel === 'yes')) && pts.some((p) => inRect(p, win.rect)));
        if (hit && !wayPick.has(w.id)) {
          wayPick.set(w.id, { w, nodes: w.nodes.map((id, i) => [id, nodes[i]]) });
        }
      }
      if (w.tags.name && !BAD_NAME.test(w.tags.name)) for (const l of LANDMARKS) if (l.re?.test(w.tags.name) && (w.tags.building || w.tags.tourism || w.tags.leisure || w.tags.aeroway)) cands.get(l.id).push({ kind: 'way', id: w.id, name: w.tags.name, node: w.nodes[0], n: nodes[0] });
    }
    for (const [id, n] of parsed.nodes) {
      if (wantNodes.includes(id)) nodePick.set(id, n);
      if (n.tags?.name && !BAD_NAME.test(n.tags.name)) for (const l of LANDMARKS) if (l.re?.test(n.tags.name)) cands.get(l.id).push({ kind: 'node', id, name: n.tags.name, node: id, n });
    }
  }
  // Node of each landmark: a named node if one exists, else the first node of the named building way; closest to `near`.
  for (const l of LANDMARKS) {
    if (l.node) {
      const n = nodePick.get(l.node);
      landmarks.push({ id: l.id, osm: `node/${l.node}`, name: n.tags?.name ?? 'Welcome to Fabulous Las Vegas sign', lon: n.lon, lat: n.lat });
      continue;
    }
    const list = cands.get(l.id).sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'node' ? -1 : 1) || Math.hypot(a.n.lon - l.near[0], a.n.lat - l.near[1]) - Math.hypot(b.n.lon - l.near[0], b.n.lat - l.near[1]));
    if (!list.length) throw new Error(`landmark ${l.id}: no OSM node or way named like ${l.re}`);
    const c = list[0];
    nodePick.set(c.node, c.n);
    landmarks.push({ id: l.id, osm: `${c.kind === 'node' ? 'node' : 'way'}/${c.id}${c.kind === 'way' ? ` (first node ${c.node})` : ''}`, name: c.name, node: c.node, lon: c.n.lon, lat: c.n.lat });
  }
  if (get('report') !== undefined || argv.includes('--report')) {
    console.log(`${wayPick.size} ways`);
    for (const l of landmarks) console.log(JSON.stringify(l));
    return;
  }
  // The extract file.
  const lines = [];
  const needed = new Map();
  for (const { nodes } of wayPick.values()) for (const [id, n] of nodes) needed.set(id, n);
  for (const l of landmarks) if (l.node) needed.set(l.node, nodePick.get(l.node));
  for (const l of LANDMARKS) if (l.node) needed.set(l.node, nodePick.get(l.node));
  const tagLines = (tags) => Object.keys(tags ?? {}).sort(cmp).map((k) => `  <tag k="${esc(k)}" v="${esc(tags[k])}"/>`);
  for (const id of [...needed.keys()].sort((a, b) => a - b)) {
    const n = needed.get(id);
    const t = tagLines(n.tags);
    lines.push(t.length ? ` <node id="${id}" version="${n.version}" lat="${n.lat.toFixed(7)}" lon="${n.lon.toFixed(7)}">\n${t.join('\n')}\n </node>` : ` <node id="${id}" version="${n.version}" lat="${n.lat.toFixed(7)}" lon="${n.lon.toFixed(7)}"/>`);
  }
  for (const id of [...wayPick.keys()].sort((a, b) => a - b)) {
    const { w } = wayPick.get(id);
    lines.push(` <way id="${id}" version="${w.version}">\n${w.nodes.map((n) => `  <nd ref="${n}"/>`).join('\n')}\n${tagLines(w.tags).join('\n')}\n </way>`);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<osm version="0.6" generator="catsmoke scripts/osm-fixture.mjs (an extract of the south and landmarks API map captures, 2026-12-04 and 2026-12-08)" copyright="OpenStreetMap and contributors" license="http://opendatacommons.org/licenses/odbl/1-0/">\n${lines.join('\n')}\n</osm>\n`;
  const rel = `osm/${DATE}/mini/mini.osm`;
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, path.dirname(rel)), { recursive: true });
  fs.writeFileSync(path.join(outDir, rel), xml);
  const lat = [...needed.values()].map((n) => n.lat);
  const lon = [...needed.values()].map((n) => n.lon);
  const win = WINDOWS.map((w) => `${w.name} [${w.rect.join(',')}] ${w.cls.join('/')}${w.tunnel ? ' + every tunnel=yes way' : ''}`).join('; ');
  const queryText = `# osm-fixture: the recipe of this extract (scripts/osm-fixture.mjs). Capture date ${DATE}: cut from the raw captures of 2026-12-04 and 2026-12-08.\n# Windows (world metres x0,z0,x1,z1; classes): ${win}.\n# Extra ways: ${[...EXTRA_WAYS].join(', ')}.\n# Landmarks: ${LANDMARKS.map((l) => l.id).join(', ')} (the OSM node, or the first node of the named building way, nearest the point).\n`;
  fs.mkdirSync(path.join(outDir, 'queries'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'queries', 'osm-fixture.txt'), queryText);
  const entry = { file: rel, sha256: sha256(xml), size: Buffer.byteLength(xml), bbox: [Math.min(...lat), Math.min(...lon), Math.max(...lat), Math.max(...lon)], kind: 'extract', area: 'mini', query: { name: 'osm-fixture', sha256: sha256(queryText) }, date: DATE, endpoint: 'extract of the south and landmarks captures (scripts/osm-fixture.mjs)', osm_base: null };
  const J = JSON.stringify;
  fs.writeFileSync(path.join(outDir, 'manifest.json'), `{\n  "_license": ${J(LICENSE)},\n  "version": 1,\n  "files": [\n    ${J(entry)}\n  ]\n}\n`);
  fs.writeFileSync(path.join(outDir, 'landmarks.json'), `${J({ _license: LICENSE, landmarks }, null, 1)}\n`);
  const built = await build({ area: 'mini', cache: outDir, manifestPath: path.join(outDir, 'manifest.json'), frame, manifestLabel: 'manifest.json' });
  writeAll(path.join(outDir, 'chunks'), 'mini', built);
  console.log(`fixture: ${wayPick.size} ways, ${needed.size} nodes, ${entry.size} bytes, ${built.chunks.size} chunks, ${built.totals.ways} ways in chunks`);
}

await main();
