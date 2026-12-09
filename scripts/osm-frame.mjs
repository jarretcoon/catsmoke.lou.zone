// scripts/osm-frame.mjs: OpenStreetMap raw captures (a sha256-checked local cache) to committed JSON chunks in the one world frame.
//
//   node scripts/osm-frame.mjs build  --area south --cache <dir> [--manifest data/osm/manifest.json] [--out data/osm/chunks]
//   node scripts/osm-frame.mjs check  --area south --cache <dir> [--manifest ...] [--out ...]   regenerate into a temp folder, compare bytes
//   node scripts/osm-frame.mjs verify --cache <dir> [--manifest ...]                          sha256 + size of every raw file
//
// <dir> is the raw archive root (interim catsmoke-notes\osm-raw, later a bucket download, same names, same check). This script
// never touches the network (test D1): only scripts/osm-fetch.mjs does, by hand.
// The frame comes from ONE module (prod's realScale, streaming PR 7). Until it lands the throwaway stub next to this file stands in.
// Nothing here owns a projection or a constant of the frame: every coordinate is project(lon, lat), then the module's own
// origin and mile, then rounded to 1 cm (QUANTUM) so a chunk is short text. Chunks are the Derived Database (ODbL): the
// licence line and the raw files they came from are the first two keys of every chunk.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LICENSE, cmp, readManifest, readVerified, sha256 } from './osm/manifest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const FRAME_FILE = path.join(ROOT, 'src', 'world', 'realScale.ts');
const FRAME_STUB = path.join(HERE, 'osm', 'realScale.stub.mjs');

export const QUANTUM = 0.01;
export const CELL_MILES = 1;
export const FORMAT = 1;
export const DEFAULT_MANIFEST_LABEL = 'data/osm/manifest.json';

/** The frame module: the real one when it exists, else the stub. Every chunk records which numbers it used. */
export async function loadFrame(file) {
  const f = file ?? (fs.existsSync(FRAME_FILE) ? FRAME_FILE : FRAME_STUB);
  const R = await import(pathToFileURL(f).href);
  for (const k of ['WELCOME_X', 'WELCOME_Z', 'MILE_M', 'project']) if (!(k in R)) throw new Error(`${f} does not export ${k}`);
  return R;
}

// ---------------------------------------------------------------- parsing (OSM XML 0.6 and Overpass JSON with ways and nodes)

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unesc = (s) => (s.includes('&') ? s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e])) : s);
const TAG_RE = /<(\/?)([a-zA-Z]+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g;
const ATTR_RE = /([\w:.-]+)="([^"]*)"/g;

function attrsOf(s) {
  const o = {};
  ATTR_RE.lastIndex = 0;
  let m;
  while ((m = ATTR_RE.exec(s))) o[m[1]] = unesc(m[2]);
  return o;
}

/** -> { nodes: Map id -> {lat, lon, version, tags}, ways: Map id -> {id, version, nodes: [ids], tags}, relations: Map id -> {id, version, tags, members: [{type, ref, role}]} } */
export function parseOsm(text) {
  const nodes = new Map();
  const ways = new Map();
  const relations = new Map();
  if (text.trimStart().startsWith('{')) {
    for (const el of JSON.parse(text).elements ?? []) {
      if (el.type === 'node') nodes.set(el.id, { lat: el.lat, lon: el.lon, version: el.version ?? 0, tags: el.tags ?? null });
      else if (el.type === 'way' && el.nodes) ways.set(el.id, { id: el.id, version: el.version ?? 0, nodes: el.nodes, tags: el.tags ?? {} });
      else if (el.type === 'relation' && el.members) relations.set(el.id, { id: el.id, version: el.version ?? 0, tags: el.tags ?? {}, members: el.members.map((m) => ({ type: m.type, ref: m.ref, role: m.role ?? '' })) });
    }
    return { nodes, ways, relations };
  }
  let cur = null;
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(text))) {
    const [, close, name, rest, selfClose] = m;
    if (close) {
      if (name === 'node' || name === 'way' || name === 'relation') cur = null;
      continue;
    }
    if (name === 'node') {
      const a = attrsOf(rest);
      const n = { lat: Number(a.lat), lon: Number(a.lon), version: Number(a.version ?? 0), tags: null };
      nodes.set(Number(a.id), n);
      cur = selfClose ? null : { kind: 'node', n };
    } else if (name === 'way') {
      const a = attrsOf(rest);
      const w = { id: Number(a.id), version: Number(a.version ?? 0), nodes: [], tags: {} };
      ways.set(w.id, w);
      cur = selfClose ? null : { kind: 'way', w };
    } else if (name === 'relation') {
      const a = attrsOf(rest);
      const r = { id: Number(a.id), version: Number(a.version ?? 0), tags: {}, members: [] };
      relations.set(r.id, r);
      cur = selfClose ? null : { kind: 'relation', r };
    } else if (name === 'member' && cur?.kind === 'relation') {
      const a = attrsOf(rest);
      cur.r.members.push({ type: a.type, ref: Number(a.ref), role: a.role ?? '' });
    } else if (name === 'nd' && cur?.kind === 'way') cur.w.nodes.push(Number(attrsOf(rest).ref));
    else if (name === 'tag' && cur) {
      const a = attrsOf(rest);
      if (cur.kind === 'way') cur.w.tags[a.k] = a.v;
      else if (cur.kind === 'relation') cur.r.tags[a.k] = a.v;
      else (cur.n.tags ??= {})[a.k] = a.v;
    }
  }
  return { nodes, ways, relations };
}

// ---------------------------------------------------------------- what S0 keeps

export const ROAD_CLASSES = ['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'road'];
const ROAD_SET = new Set(ROAD_CLASSES);
const WAY_TAGS = ['access', 'barrier', 'bridge', 'covered', 'cutting', 'destination', 'destination:ref', 'divider', 'electrified', 'embankment', 'exit_to', 'gauge', 'hov', 'int_ref', 'junction', 'lanes', 'lanes:backward', 'lanes:both_ways', 'lanes:forward', 'layer', 'lit', 'maxspeed', 'name', 'oneway', 'ref', 'service', 'sidewalk', 'sidewalk:left', 'sidewalk:right', 'surface', 'tracks', 'tunnel', 'turn:lanes', 'usage', 'width'];
const NODE_TAGS = ['crossing', 'crossing:barrier', 'crossing:signals', 'direction', 'exit_to', 'highway', 'name', 'ref', 'railway', 'traffic_signals'];
const NODE_HIGHWAY = new Set(['traffic_signals', 'stop', 'give_way', 'crossing', 'motorway_junction', 'street_lamp', 'mini_roundabout', 'turning_circle']);
const NODE_RAILWAY = new Set(['level_crossing', 'crossing', 'signal']);

/** 'road' | 'rail' | null, and the class string (the highway or railway value). */
export function classify(tags) {
  const hw = tags.highway;
  if (hw && ROAD_SET.has(hw) && tags.service !== 'parking_aisle' && tags.area !== 'yes') return { k: 'road', cls: hw };
  if (tags.railway === 'rail' && tags.area !== 'yes') return { k: 'rail', cls: 'rail' };
  return null;
}

const pick = (tags, keys) => {
  const o = {};
  for (const k of keys) if (tags[k] !== undefined) o[k] = tags[k];
  return o;
};

/** Everything S0 keeps from one parsed file: ways (with their own coordinates) and tagged nodes on those ways. */
export function extract(parsed, file) {
  const ways = [];
  const feats = [];
  const onWay = new Set();
  for (const w of parsed.ways.values()) {
    const c = classify(w.tags);
    if (!c) continue;
    const pts = [];
    let ok = true;
    for (const id of w.nodes) {
      const n = parsed.nodes.get(id);
      if (!n) {
        ok = false;
        break;
      }
      pts.push([n.lon, n.lat]);
    }
    if (!ok || pts.length < 2) {
      ways.push({ id: w.id, incomplete: true, file, version: w.version });
      continue;
    }
    for (const id of w.nodes) onWay.add(id);
    ways.push({ id: w.id, version: w.version, file, k: c.k, cls: c.cls, tags: pick({ ...w.tags, [c.k === 'rail' ? 'railway' : 'highway']: undefined }, WAY_TAGS), nodes: w.nodes, ll: pts });
  }
  for (const id of onWay) {
    const n = parsed.nodes.get(id);
    if (!n?.tags) continue;
    const hw = n.tags.highway;
    const rw = n.tags.railway;
    if ((hw && NODE_HIGHWAY.has(hw)) || (rw && NODE_RAILWAY.has(rw))) feats.push({ id, version: n.version, file, tags: pick(n.tags, NODE_TAGS), ll: [n.lon, n.lat] });
  }
  return { ways, feats };
}

// ---------------------------------------------------------------- chunks

const pad2 = (n) => (n < 0 ? '-' : '+') + String(Math.abs(n)).padStart(2, '0');
export const cellName = (e, n) => `e${pad2(e)}_n${pad2(n)}`;

/** lon/lat to the world frame: the module's own project, origin and mile, nothing else. Exact (not rounded); chunks round to QUANTUM. */
export function toWorld(frame, lon, lat) {
  const [E, N] = frame.project(lon, lat);
  return { x: frame.WELCOME_X + E * frame.MILE_M, z: frame.WELCOME_Z - N * frame.MILE_M, E, N };
}
export const quantise = (v) => {
  const r = Math.round(v / QUANTUM) * QUANTUM;
  const s = Number(r.toFixed(2));
  return Object.is(s, -0) ? 0 : s;
};

/** Merge the extracts of all files: one way per id (higher version wins, then the smaller file name), then cut into cells. */
export function buildChunks(extracts, frame, manifestFiles, manifestLabel = DEFAULT_MANIFEST_LABEL) {
  const wayBest = new Map();
  const featBest = new Map();
  let incomplete = 0;
  const better = (a, b) => !b || a.version > b.version || (a.version === b.version && cmp(a.file, b.file) < 0);
  for (const ex of extracts) {
    for (const w of ex.ways) {
      if (w.incomplete) continue;
      if (better(w, wayBest.get(w.id))) wayBest.set(w.id, w);
    }
    for (const f of ex.feats) if (better(f, featBest.get(f.id))) featBest.set(f.id, f);
  }
  for (const ex of extracts) for (const w of ex.ways) if (w.incomplete && !wayBest.has(w.id)) incomplete++;
  const shaOf = new Map(manifestFiles.map((f) => [f.file, f.sha256]));
  const toXZ = (lon, lat) => {
    const w = toWorld(frame, lon, lat);
    return { x: quantise(w.x), z: quantise(w.z), E: w.E, N: w.N };
  };
  const cells = new Map();
  const cellOf = (E, N) => {
    const e = Math.floor(E / CELL_MILES);
    const n = Math.floor(N / CELL_MILES);
    const name = cellName(e, n);
    if (!cells.has(name)) cells.set(name, { name, e, n, ways: [], nodes: [], files: new Set() });
    return cells.get(name);
  };
  for (const id of [...wayBest.keys()].sort((a, b) => a - b)) {
    const w = wayBest.get(id);
    const pts = w.ll.map(([lon, lat]) => toXZ(lon, lat));
    const cell = cellOf(pts[0].E, pts[0].N);
    cell.files.add(w.file);
    cell.ways.push({ id: w.id, k: w.k, cls: w.cls, tags: w.tags, nodes: w.nodes, pts: pts.map((p) => [p.x, p.z]) });
  }
  for (const id of [...featBest.keys()].sort((a, b) => a - b)) {
    const f = featBest.get(id);
    const p = toXZ(f.ll[0], f.ll[1]);
    const cell = cellOf(p.E, p.N);
    cell.files.add(f.file);
    cell.nodes.push({ id: f.id, x: p.x, z: p.z, tags: f.tags });
  }
  const out = new Map();
  const index = [];
  const totals = { ways: 0, nodes: 0, by_class: {} };
  for (const name of [...cells.keys()].sort(cmp)) {
    const c = cells.get(name);
    let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity;
    for (const w of c.ways) for (const [x, z] of w.pts) { minx = Math.min(minx, x); minz = Math.min(minz, z); maxx = Math.max(maxx, x); maxz = Math.max(maxz, z); }
    for (const n of c.nodes) { minx = Math.min(minx, n.x); minz = Math.min(minz, n.z); maxx = Math.max(maxx, n.x); maxz = Math.max(maxz, n.z); }
    const byClass = {};
    for (const w of c.ways) byClass[w.cls] = (byClass[w.cls] ?? 0) + 1;
    const chunk = {
      _license: LICENSE,
      _source: { manifest: manifestLabel, files: [...c.files].sort(cmp).map((file) => ({ file, sha256: shaOf.get(file) })) },
      format: FORMAT,
      cell: { e: c.e, n: c.n, miles: CELL_MILES },
      frame: { x0: frame.WELCOME_X, z0: frame.WELCOME_Z, mile_m: frame.MILE_M, quantum: QUANTUM },
      bounds: [minx, minz, maxx, maxz],
      ways: c.ways,
      nodes: c.nodes,
    };
    const text = chunkText(chunk);
    out.set(`${name}.json`, { chunk, text });
    index.push({ file: `${name}.json`, e: c.e, n: c.n, bounds: chunk.bounds, ways: c.ways.length, nodes: c.nodes.length, by_class: byClass, bytes: Buffer.byteLength(text), sha256: sha256(text) });
    totals.ways += c.ways.length;
    totals.nodes += c.nodes.length;
    for (const [k, v] of Object.entries(byClass)) totals.by_class[k] = (totals.by_class[k] ?? 0) + v;
  }
  totals.by_class = Object.fromEntries(Object.entries(totals.by_class).sort((a, b) => cmp(a[0], b[0])));
  return { chunks: out, index, totals, incomplete };
}

/** One chunk as text: fixed key order, header keys on their own lines, one way per line, LF, no trailing whitespace. */
export function chunkText(c) {
  const J = JSON.stringify;
  const lines = [
    `"_license": ${J(c._license)}`,
    `"_source": ${J(c._source)}`,
    `"format": ${c.format}`,
    `"cell": ${J(c.cell)}`,
    `"frame": ${J(c.frame)}`,
    `"bounds": ${J(c.bounds)}`,
    `"ways": [\n${c.ways.map((w) => '    ' + J({ id: w.id, k: w.k, cls: w.cls, tags: w.tags, nodes: w.nodes, pts: w.pts })).join(',\n')}\n  ]`,
    `"nodes": [\n${c.nodes.map((n) => '    ' + J({ id: n.id, x: n.x, z: n.z, tags: n.tags })).join(',\n')}\n  ]`,
  ];
  return `{\n  ${lines.join(',\n  ')}\n}\n`;
}

export function indexText(area, index, totals, manifestFiles, frame, incomplete, manifestLabel = DEFAULT_MANIFEST_LABEL) {
  const J = JSON.stringify;
  const digest = sha256(manifestFiles.map((f) => `${f.file} ${f.sha256}\n`).join(''));
  const head = [
    `"_license": ${J(LICENSE)}`,
    `"_source": ${J({ manifest: manifestLabel, files: manifestFiles.length, digest })}`,
    `"format": ${FORMAT}`,
    `"area": ${J(area)}`,
    `"cell_miles": ${CELL_MILES}`,
    `"frame": ${J({ x0: frame.WELCOME_X, z0: frame.WELCOME_Z, mile_m: frame.MILE_M, quantum: QUANTUM })}`,
    `"totals": ${J({ ...totals, incomplete_ways_dropped: incomplete })}`,
    `"cells": [\n${index.map((c) => '    ' + J(c)).join(',\n')}\n  ]`,
  ];
  return `{\n  ${head.join(',\n  ')}\n}\n`;
}

// ---------------------------------------------------------------- driver

export async function build({ area, cache, manifestPath, frame, manifestLabel = DEFAULT_MANIFEST_LABEL }) {
  const manifest = readManifest(manifestPath);
  const files = manifest.files.filter((f) => f.area === area).sort((a, b) => cmp(a.file, b.file));
  if (!files.length) throw new Error(`no raw files for area "${area}" in ${manifestPath}`);
  const extracts = [];
  for (const entry of files) {
    const buf = readVerified(cache, entry);
    extracts.push(extract(parseOsm(buf.toString('utf8')), entry.file));
  }
  const built = buildChunks(extracts, frame, files, manifestLabel);
  const indexTxt = indexText(area, built.index, built.totals, files, frame, built.incomplete, manifestLabel);
  return { ...built, indexText: indexTxt, files };
}

export function writeAll(outDir, area, built) {
  const dir = path.join(outDir, area);
  fs.mkdirSync(dir, { recursive: true });
  for (const old of fs.readdirSync(dir)) if (old.endsWith('.json')) fs.unlinkSync(path.join(dir, old));
  for (const [name, { text }] of built.chunks) fs.writeFileSync(path.join(dir, name), text);
  fs.writeFileSync(path.join(dir, 'index.json'), built.indexText);
}

/** The differences between freshly built chunks and the folder on disk ([] = identical, byte for byte). */
export function diffAll(outDir, area, built) {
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
  const cmd = o._[0] ?? (o.check ? 'check' : null);
  const manifestPath = path.resolve(o.manifest ?? path.join(ROOT, 'data', 'osm', 'manifest.json'));
  const outDir = path.resolve(o.out ?? path.join(ROOT, 'data', 'osm', 'chunks'));
  if (!cmd || !['build', 'check', 'verify'].includes(cmd) || !o.cache) {
    console.error('usage: osm-frame.mjs build|check|verify --cache DIR [--area A] [--manifest FILE] [--out DIR] [--frame FILE] [--label NAME]');
    process.exit(2);
  }
  const cache = path.resolve(o.cache);
  if (cmd === 'verify') {
    const m = readManifest(manifestPath);
    for (const f of m.files) readVerified(cache, f);
    console.log(`verify: ${m.files.length} raw files match ${manifestPath}`);
    return;
  }
  const frame = await loadFrame(o.frame ? path.resolve(o.frame) : undefined);
  const area = o.area ?? 'south';
  const t0 = Date.now();
  const built = await build({ area, cache, manifestPath, frame, manifestLabel: typeof o.label === 'string' ? o.label : undefined });
  console.log(`${area}: ${built.files.length} raw files, ${built.chunks.size} chunks, ${built.totals.ways} ways, ${built.totals.nodes} nodes, ${built.incomplete} incomplete ways dropped, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (cmd === 'build') {
    writeAll(outDir, area, built);
    console.log(`wrote ${path.join(outDir, area)}`);
  } else {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'osm-frame-'));
    writeAll(tmp, area, built);
    const diffs = diffAll(outDir, area, built);
    fs.rmSync(tmp, { recursive: true, force: true });
    if (diffs.length) {
      console.error(`check FAILED: ${diffs.length} differences\n${diffs.slice(0, 20).join('\n')}`);
      process.exit(1);
    }
    console.log('check: the committed chunks are what this tool builds from the raw cache');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
