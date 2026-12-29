// scripts/osm-areas.mjs: the OpenStreetMap raw captures (a sha256-checked local cache) to committed area chunks: building footprints and the ground
// surfaces around them (parking, golf, water, pools, grass, scrub, sand, bare dirt, pitches) in the one world frame. The sibling of osm-frame.mjs, which
// does the roads; same frame module, same rounding, same licence line, same rules (the only network tools are osm-fetch and osm-upload).
//
//   node scripts/osm-areas.mjs build --cells e-01_n-02,e+00_n-02 --cache <dir> [--area south] [--manifest data/osm/manifest.json] [--out data/osm/areas]
//   node scripts/osm-areas.mjs check --cells ... --cache <dir> ...      regenerate into a temp folder, compare bytes with what is committed
//
// An area is a closed way, or a multipolygon relation whose outer and inner rings can be assembled from the ways in the cache. It is stored whole in
// the one cell that holds its first outer vertex (so one area has one owner, like a road). Rings are [x, z] in world metres, rounded to 1 cm, without the
// repeated closing point, outer rings counter-clockwise on the map (x east, z south: positive signed area), holes clockwise. Buildings keep the few tags a
// renderer reads (height, levels, roof, colour, what the place is); zoning polygons (landuse retail, industrial, residential) are NOT surfaces and are dropped.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CELL_MILES, DEFAULT_MANIFEST_LABEL, FORMAT, QUANTUM, cellName, loadFrame, parseOsm, quantise, toWorld } from './osm-frame.mjs';
import { LICENSE, cmp, readManifest, readVerified, sha256 } from './osm/manifest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

export const AREA_TAGS = [
  'name', 'building', 'building:part', 'building:levels', 'building:min_level', 'building:colour', 'building:material', 'height', 'min_height', 'roof:shape',
  'roof:levels', 'roof:height', 'roof:colour', 'roof:material', 'shop', 'amenity', 'tourism', 'leisure', 'landuse', 'natural', 'golf', 'surface', 'parking',
  'layer', 'level', 'access', 'sport', 'brand', 'operator', 'addr:housenumber', 'addr:street',
];

const GROUND_LANDUSE = { grass: 'grass', meadow: 'grass', recreation_ground: 'grass', village_green: 'grass', construction: 'dirt', brownfield: 'dirt', greenfield: 'dirt', quarry: 'dirt', cemetery: 'grass' };
const GROUND_NATURAL = { scrub: 'scrub', sand: 'sand', bare_rock: 'sand', scree: 'sand', grassland: 'grass', heath: 'scrub', water: 'water', wetland: 'water' };
const GROUND_LEISURE = { park: 'grass', garden: 'grass', playground: 'grass', golf_course: 'golf', swimming_pool: 'water', hot_tub: 'water', pitch: 'pitch', miniature_golf: 'pitch', track: 'pitch', stadium: 'pitch' };

/** { k, cls } for a tag set, or null when it is not something S1 and its neighbours draw (zoning polygons, boundaries, names only). */
export function classifyArea(tags) {
  if (tags.area === 'no') return null;
  const b = tags.building;
  if (b && b !== 'no') return { k: 'building', cls: b };
  const part = tags['building:part'];
  if (part && part !== 'no') return { k: 'part', cls: part };
  if (tags.amenity === 'parking' || tags.amenity === 'parking_space') return { k: 'parking', cls: tags.parking ?? 'surface' };
  if (tags.golf) return { k: 'golf', cls: tags.golf };
  const leisure = tags.leisure && GROUND_LEISURE[tags.leisure];
  if (leisure) return { k: leisure, cls: tags.leisure };
  // (a flood basin or a wash holds water a few days a year: the rest of it, it is dirt)
  if (tags.natural === 'water' && (tags.intermittent === 'yes' || tags.basin === 'detention')) return { k: 'dirt', cls: 'basin' };
  const natural = tags.natural && GROUND_NATURAL[tags.natural];
  if (natural) return { k: natural, cls: tags.natural };
  const landuse = tags.landuse && GROUND_LANDUSE[tags.landuse];
  if (landuse) return { k: landuse, cls: tags.landuse };
  return null;
}

const pick = (tags, keys) => {
  const o = {};
  for (const k of keys) if (tags[k] !== undefined) o[k] = tags[k];
  return o;
};

const signed = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

const inRing = (pt, ring) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a[1] > pt[1] !== b[1] > pt[1] && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};

/** Joins ways (arrays of node ids) end to end into closed rings; null when something does not close. Deterministic in the order given. */
export function assembleRings(lists) {
  const open = lists.map((a) => a.slice());
  const rings = [];
  while (open.length) {
    let cur = open.shift();
    while (cur[0] !== cur[cur.length - 1]) {
      const end = cur[cur.length - 1];
      const i = open.findIndex((w) => w[0] === end || w[w.length - 1] === end);
      if (i < 0) return null;
      let w = open.splice(i, 1)[0];
      if (w[0] !== end) w = w.reverse();
      cur = cur.concat(w.slice(1));
    }
    rings.push(cur);
  }
  return rings;
}

/**
 * Everything the area chunks keep from the merged OSM data: { areas: [{ id: 'way/1' | 'relation/2', version, file, k, cls, tags, polys: [{ o: ll[], h: ll[][] }] }], incomplete }.
 * `ll` rings are [lon, lat] without the closing point. Ways that are the outer ring of a tagged multipolygon relation are not emitted twice.
 */
/** A tree node's kind: 1 a palm (by taxon, species, genus or leaf type: taxon:family=Arecaceae is the palm family), else 0 (a broadleaf tree); and its height in metres when the mapper wrote one, else 0. */
export function treeOf(tags) {
  const text = Object.entries(tags).filter(([k]) => /^(taxon|species|genus|leaf_type)/.test(k)).map(([, v]) => v).join(' ');
  const h = Number.parseFloat(String(tags.height ?? '').replace(',', '.'));
  return { kind: /palm|phoenix|washingtonia|arecaceae|chamaerops|syagrus|butia|livistona/i.test(text) ? 1 : 0, h: Number.isFinite(h) && h > 1 && h < 40 ? Math.round(h * 10) / 10 : 0 };
}

/** A bus stop's furniture as bits: 1 shelter, 2 bench, 4 bin, 8 lit (what the mapper wrote as `yes`). */
export function stopFlags(tags) {
  const yes = (k) => (tags[k] === 'yes' ? 1 : 0);
  return yes('shelter') | (yes('bench') << 1) | (yes('bin') << 2) | (yes('lit') << 3);
}

export function extractAreas(nodes, ways, relations, fileOf) {
  const areas = [];
  const trees = [];
  const stops = [];
  const pins = [];
  for (const [id, n] of [...nodes].sort((a, b) => a[0] - b[0])) {
    if (!n.tags) continue;
    if (n.tags.natural === 'tree') trees.push({ id, lon: n.lon, lat: n.lat, ...treeOf(n.tags) });
    else if (n.tags.highway === 'bus_stop') stops.push({ id, lon: n.lon, lat: n.lat, flags: stopFlags(n.tags) });
    else if (n.tags.golf === 'pin') pins.push({ id, lon: n.lon, lat: n.lat });
  }
  let incomplete = 0;
  const ringLL = (ids) => {
    const out = [];
    for (const id of ids.slice(0, ids[0] === ids[ids.length - 1] ? -1 : undefined)) {
      const n = nodes.get(id);
      if (!n) return null;
      out.push([n.lon, n.lat]);
    }
    return out.length >= 3 ? out : null;
  };
  const consumed = new Set();
  for (const r of [...relations.values()].sort((a, b) => a.id - b.id)) {
    if (r.tags.type !== 'multipolygon') continue;
    const c = classifyArea(r.tags);
    if (!c) continue;
    const mem = (role) => r.members.filter((m) => m.type === 'way' && (role === 'outer' ? m.role === 'outer' || m.role === '' : m.role === 'inner'));
    const outerWays = mem('outer').map((m) => ways.get(m.ref));
    const innerWays = mem('inner').map((m) => ways.get(m.ref));
    if (!outerWays.length || [...outerWays, ...innerWays].some((w) => !w)) {
      incomplete++;
      continue;
    }
    const outers = assembleRings(outerWays.map((w) => w.nodes));
    const inners = assembleRings(innerWays.map((w) => w.nodes));
    const oLL = outers?.map(ringLL);
    const iLL = inners?.map(ringLL);
    if (!outers || !inners || oLL.some((x) => !x) || iLL.some((x) => !x)) {
      incomplete++;
      continue;
    }
    const polys = oLL.map((o) => ({ o, h: [] }));
    for (const h of iLL) {
      const host = polys.find((p) => inRing(h[0], p.o)) ?? polys[0];
      host.h.push(h);
    }
    for (const w of outerWays) consumed.add(w.id);
    areas.push({ id: `relation/${r.id}`, version: r.version, file: fileOf(`relation/${r.id}`), k: c.k, cls: c.cls, tags: pick({ ...r.tags }, AREA_TAGS), polys });
  }
  for (const w of [...ways.values()].sort((a, b) => a.id - b.id)) {
    if (consumed.has(w.id)) continue;
    const c = classifyArea(w.tags);
    if (!c || w.nodes.length < 4 || w.nodes[0] !== w.nodes[w.nodes.length - 1]) continue;
    const o = ringLL(w.nodes);
    if (!o) {
      incomplete++;
      continue;
    }
    areas.push({ id: `way/${w.id}`, version: w.version, file: fileOf(`way/${w.id}`), k: c.k, cls: c.cls, tags: pick(w.tags, AREA_TAGS), polys: [{ o, h: [] }] });
  }
  return { areas, trees, stops, pins, incomplete };
}

/** The merged parse of several files: one node, way and relation per id (higher version wins, then the smaller file name); remembers which file each came from. */
export function mergeParsed(parsedFiles) {
  const nodes = new Map();
  const ways = new Map();
  const relations = new Map();
  const from = new Map();
  const take = (map, key, value, file, prefix) => {
    const k = `${prefix}${key}`;
    const prev = map.get(key);
    const better = !prev || value.version > prev.version || (value.version === prev.version && cmp(file, from.get(k)) < 0);
    if (better) {
      map.set(key, value);
      from.set(k, file);
    }
  };
  for (const { file, parsed } of parsedFiles) {
    for (const [id, n] of parsed.nodes) take(nodes, id, n, file, 'node/');
    for (const [id, w] of parsed.ways) take(ways, id, w, file, 'way/');
    for (const [id, r] of parsed.relations ?? []) take(relations, id, r, file, 'relation/');
  }
  return { nodes, ways, relations, fileOf: (key) => from.get(key) };
}

// ---------------------------------------------------------------- chunks

const ringXZ = (frame, ll) => ll.map(([lon, lat]) => {
  const w = toWorld(frame, lon, lat);
  return { x: quantise(w.x), z: quantise(w.z), E: w.E, N: w.N };
});

function orient(ring, wantPositive) {
  const a = signed(ring);
  return a > 0 === wantPositive ? ring : ring.slice().reverse();
}

/** Areas to cells: each area whole in the cell of its first outer vertex; only the cells in `wanted` (a Set of cell names) are kept. */
export function buildAreaChunks(extracted, frame, manifestFiles, wanted, manifestLabel = DEFAULT_MANIFEST_LABEL) {
  const shaOf = new Map(manifestFiles.map((f) => [f.file, f.sha256]));
  const cells = new Map();
  for (const a of extracted.areas) {
    const polys = a.polys.map((p) => {
      const o = ringXZ(frame, p.o);
      return { first: o[0], o: orient(o.map((q) => [q.x, q.z]), true), h: p.h.map((h) => orient(ringXZ(frame, h).map((q) => [q.x, q.z]), false)) };
    });
    const { E, N } = polys[0].first;
    const e = Math.floor(E / CELL_MILES);
    const n = Math.floor(N / CELL_MILES);
    const name = cellName(e, n);
    if (!wanted.has(name)) continue;
    if (!cells.has(name)) cells.set(name, { name, e, n, areas: [], trees: [], stops: [], pins: [], files: new Set() });
    const c = cells.get(name);
    if (a.file) c.files.add(a.file);
    c.areas.push({ id: a.id, k: a.k, cls: a.cls, tags: a.tags, polys: polys.map((p) => ({ o: p.o, h: p.h })) });
  }
  // points: one each, in the cell that holds it, in id order. trees [x, z, kind (1 palm, 0 other), height m or 0]; stops [x, z, flags]; pins [x, z] (a golf flag)
  const layers = [
    ['trees', extracted.trees ?? [], (p) => [p.kind, p.h]],
    ['stops', extracted.stops ?? [], (p) => [p.flags]],
    ['pins', extracted.pins ?? [], () => []],
  ];
  for (const [layer, list, vals] of layers) {
    for (const p of list) {
      const w = toWorld(frame, p.lon, p.lat);
      const e = Math.floor(w.E / CELL_MILES);
      const n = Math.floor(w.N / CELL_MILES);
      const name = cellName(e, n);
      if (!wanted.has(name)) continue;
      if (!cells.has(name)) cells.set(name, { name, e, n, areas: [], trees: [], stops: [], pins: [], files: new Set() });
      cells.get(name)[layer].push([quantise(w.x), quantise(w.z), ...vals(p)]);
    }
  }
  const out = new Map();
  const index = [];
  const totals = { areas: 0, trees: 0, stops: 0, pins: 0, by_kind: {} };
  for (const name of [...cells.keys()].sort(cmp)) {
    const c = cells.get(name);
    c.areas.sort((x, y) => cmp(x.id, y.id));
    let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity;
    for (const a of c.areas) for (const p of a.polys) for (const [x, z] of p.o) { minx = Math.min(minx, x); minz = Math.min(minz, z); maxx = Math.max(maxx, x); maxz = Math.max(maxz, z); }
    const byKind = {};
    for (const a of c.areas) byKind[a.k] = (byKind[a.k] ?? 0) + 1;
    const chunk = {
      _license: LICENSE,
      _source: { manifest: manifestLabel, files: [...c.files].sort(cmp).map((file) => ({ file, sha256: shaOf.get(file) })) },
      format: FORMAT,
      kind: 'areas',
      cell: { e: c.e, n: c.n, miles: CELL_MILES },
      frame: { x0: frame.WELCOME_X, z0: frame.WELCOME_Z, mile_m: frame.MILE_M, quantum: QUANTUM },
      bounds: [minx, minz, maxx, maxz],
      areas: c.areas,
      trees: c.trees,
      stops: c.stops,
      pins: c.pins,
    };
    const text = areaChunkText(chunk);
    out.set(`${name}.json`, { chunk, text });
    index.push({ file: `${name}.json`, e: c.e, n: c.n, bounds: chunk.bounds, areas: c.areas.length, trees: c.trees.length, stops: c.stops.length, pins: c.pins.length, by_kind: Object.fromEntries(Object.entries(byKind).sort((a, b) => cmp(a[0], b[0]))), bytes: Buffer.byteLength(text), sha256: sha256(text) });
    totals.areas += c.areas.length;
    totals.trees += c.trees.length;
    totals.stops += c.stops.length;
    totals.pins += c.pins.length;
    for (const [k, v] of Object.entries(byKind)) totals.by_kind[k] = (totals.by_kind[k] ?? 0) + v;
  }
  totals.by_kind = Object.fromEntries(Object.entries(totals.by_kind).sort((a, b) => cmp(a[0], b[0])));
  return { chunks: out, index, totals, incomplete: extracted.incomplete };
}

/** One chunk as text: fixed key order, header keys on their own lines, one area per line, LF, no trailing whitespace. */
export function areaChunkText(c) {
  const J = JSON.stringify;
  const lines = [
    `"_license": ${J(c._license)}`,
    `"_source": ${J(c._source)}`,
    `"format": ${c.format}`,
    `"kind": ${J(c.kind)}`,
    `"cell": ${J(c.cell)}`,
    `"frame": ${J(c.frame)}`,
    `"bounds": ${J(c.bounds)}`,
    `"areas": [\n${c.areas.map((a) => '    ' + J({ id: a.id, k: a.k, cls: a.cls, tags: a.tags, polys: a.polys })).join(',\n')}\n  ]`,
    ...['trees', 'stops', 'pins'].map((k) => `"${k}": [${c[k].length ? `\n${c[k].map((p) => '    ' + J(p)).join(',\n')}\n  ` : ''}]`),
  ];
  return `{\n  ${lines.join(',\n  ')}\n}\n`;
}

export function areaIndexText(area, index, totals, manifestFiles, frame, incomplete, manifestLabel = DEFAULT_MANIFEST_LABEL) {
  const J = JSON.stringify;
  const digest = sha256(manifestFiles.map((f) => `${f.file} ${f.sha256}\n`).join(''));
  const head = [
    `"_license": ${J(LICENSE)}`,
    `"_source": ${J({ manifest: manifestLabel, files: manifestFiles.length, digest })}`,
    `"format": ${FORMAT}`,
    `"kind": "areas"`,
    `"area": ${J(area)}`,
    `"cell_miles": ${CELL_MILES}`,
    `"frame": ${J({ x0: frame.WELCOME_X, z0: frame.WELCOME_Z, mile_m: frame.MILE_M, quantum: QUANTUM })}`,
    `"totals": ${J({ ...totals, unassembled_relations_dropped: incomplete })}`,
    `"cells": [\n${index.map((c) => '    ' + J(c)).join(',\n')}\n  ]`,
  ];
  return `{\n  ${head.join(',\n  ')}\n}\n`;
}

// ---------------------------------------------------------------- driver

const parseCell = (name) => {
  const m = /^e([+-]\d\d)_n([+-]\d\d)$/.exec(name);
  if (!m) throw new Error(`--cells: "${name}" is not a cell name like e+00_n-01`);
  return { e: Number(m[1]), n: Number(m[2]) };
};

/** The raw files whose box (projected) comes within `margin` metres of any wanted cell: a way that starts in the cell may lie in the next file over. */
export function filesFor(manifestFiles, frame, cellNames, margin = 300) {
  const rects = cellNames.map((c) => {
    const { e, n } = parseCell(c);
    return { x0: frame.WELCOME_X + e * frame.MILE_M - margin, x1: frame.WELCOME_X + (e + 1) * frame.MILE_M + margin, z0: frame.WELCOME_Z - (n + 1) * frame.MILE_M - margin, z1: frame.WELCOME_Z - n * frame.MILE_M + margin };
  });
  return manifestFiles.filter((f) => {
    if (!f.bbox) return true;
    const [s, w, n, e] = f.bbox; // south, west, north, east (degrees)
    const pts = [[w, s], [e, s], [w, n], [e, n]].map(([lon, lat]) => toWorld(frame, lon, lat));
    const x0 = Math.min(...pts.map((p) => p.x));
    const x1 = Math.max(...pts.map((p) => p.x));
    const z0 = Math.min(...pts.map((p) => p.z));
    const z1 = Math.max(...pts.map((p) => p.z));
    return rects.some((r) => x1 >= r.x0 && x0 <= r.x1 && z1 >= r.z0 && z0 <= r.z1);
  });
}

export async function buildAreas({ area, cells, cache, manifestPath, frame, manifestLabel = DEFAULT_MANIFEST_LABEL }) {
  const manifest = readManifest(manifestPath);
  const all = manifest.files.filter((f) => f.area === area).sort((a, b) => cmp(a.file, b.file));
  if (!all.length) throw new Error(`no raw files for area "${area}" in ${manifestPath}`);
  const files = filesFor(all, frame, cells);
  if (!files.length) throw new Error(`no raw file of area "${area}" lies near ${cells.join(', ')}`);
  const parsedFiles = files.map((entry) => ({ file: entry.file, parsed: parseOsm(readVerified(cache, entry).toString('utf8')) }));
  const merged = mergeParsed(parsedFiles);
  const extracted = extractAreas(merged.nodes, merged.ways, merged.relations, merged.fileOf);
  const built = buildAreaChunks(extracted, frame, files, new Set(cells), manifestLabel);
  return { ...built, indexText: areaIndexText(area, built.index, built.totals, files, frame, built.incomplete, manifestLabel), files };
}

export function writeAreas(outDir, area, built) {
  const dir = path.join(outDir, area);
  fs.mkdirSync(dir, { recursive: true });
  for (const old of fs.readdirSync(dir)) if (old.endsWith('.json')) fs.unlinkSync(path.join(dir, old));
  for (const [name, { text }] of built.chunks) fs.writeFileSync(path.join(dir, name), text);
  fs.writeFileSync(path.join(dir, 'index.json'), built.indexText);
}

export function diffAreas(outDir, area, built) {
  const dir = path.join(outDir, area);
  const diffs = [];
  const want = new Map([...built.chunks].map(([k, v]) => [k, v.text]));
  want.set('index.json', built.indexText);
  const have = new Set(fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')) : []);
  for (const [name, text] of want) {
    if (!have.has(name)) diffs.push(`missing ${name}`);
    else if (fs.readFileSync(path.join(dir, name), 'utf8') !== text) diffs.push(`differs ${name}`);
  }
  for (const name of have) if (!want.has(name)) diffs.push(`extra ${name}`);
  return diffs;
}

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      o[k] = argv[i + 1] === undefined || argv[i + 1].startsWith('--') ? true : argv[++i];
    } else o._.push(argv[i]);
  }
  return o;
}

async function main() {
  const o = args(process.argv.slice(2));
  const cmd = o._[0];
  const manifestPath = path.resolve(o.manifest ?? path.join(ROOT, 'data', 'osm', 'manifest.json'));
  const outDir = path.resolve(o.out ?? path.join(ROOT, 'data', 'osm', 'areas'));
  if (!['build', 'check'].includes(cmd) || !o.cache || typeof o.cells !== 'string') {
    console.error('usage: osm-areas.mjs build|check --cells e-01_n-02,e+00_n-02 --cache DIR [--area A] [--manifest FILE] [--out DIR] [--frame FILE] [--label NAME]');
    process.exit(2);
  }
  const cells = o.cells.split(',').map((s) => s.trim()).filter(Boolean).sort(cmp);
  for (const c of cells) parseCell(c);
  const frame = await loadFrame(o.frame ? path.resolve(o.frame) : undefined);
  const area = o.area ?? 'south';
  const t0 = Date.now();
  const built = await buildAreas({ area, cells, cache: path.resolve(o.cache), manifestPath, frame, manifestLabel: typeof o.label === 'string' ? o.label : undefined });
  console.log(`${area}: ${built.files.length} raw files, ${built.chunks.size} cells, ${built.totals.areas} areas ${JSON.stringify(built.totals.by_kind)}, ${built.incomplete} unassembled relations dropped, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (cmd === 'build') {
    writeAreas(outDir, area, built);
    console.log(`wrote ${path.join(outDir, area)}`);
  } else {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'osm-areas-'));
    writeAreas(tmp, area, built);
    const diffs = diffAreas(outDir, area, built);
    fs.rmSync(tmp, { recursive: true, force: true });
    if (diffs.length) {
      console.error(`check FAILED: ${diffs.length} differences\n${diffs.slice(0, 20).join('\n')}`);
      process.exit(1);
    }
    console.log('check: the committed area chunks are what this tool builds from the raw cache');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
