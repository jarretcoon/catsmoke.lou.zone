// scripts/osm-fetch.mjs: the ONLY thing in S0 that touches the network. Manual runs only: never CI, never a build.
//
//   node scripts/osm-fetch.mjs fetch --area south --date 2026-12-08 --cache <dir> --query south-api-map \
//        --bbox 36.0000,-115.2150,36.1120,-115.0710 [--skip-existing] [--delay 1500]
//   node scripts/osm-fetch.mjs index --area south --date 2026-12-04 --cache <dir> --query south-api-map
//        (files already in <cache>/osm/<date>/<area>/ get manifest entries; used for captures made before this tool)
//
// <dir> is the raw archive root: the interim catsmoke-notes\osm-raw folder now, a bucket download later. Files are written to
// <dir>/osm/<date>/<area>/ and never overwritten (a new capture is a new date folder). <dir>/manifest.json is updated; copy it
// to data/osm/manifest.json when the capture is final. Kind "api-map" = the OSM API map call (OSM XML 0.6), tiles of 0.008 degrees.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LICENSE, cmp, manifestText, sha256 } from './osm/manifest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENDPOINT = 'https://api.openstreetmap.org/api/0.6/map';
const UA = 'catsmoke-osm-tool/0.1 (hobby game, manual low-volume capture, 1 request per 1.5 s)';
const GRID = { lat0: 36.0, lon0: -115.215, step: 0.008 };
const names = (la, lo, step) => `t_${la.toFixed(4)}_${lo.toFixed(4)}${step === 0.008 ? '' : `_${step}`}.xml`;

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

function loadManifest(cache) {
  const p = path.join(cache, 'manifest.json');
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : { files: [] };
}

function entryFor(cache, rel, o, queryText) {
  const buf = fs.readFileSync(path.join(cache, ...rel.split('/')));
  const head = buf.subarray(0, 4000).toString('utf8');
  const b = /<bounds minlat="([-\d.]+)" minlon="([-\d.]+)" maxlat="([-\d.]+)" maxlon="([-\d.]+)"/.exec(head);
  return {
    file: rel,
    sha256: sha256(buf),
    size: buf.length,
    bbox: b ? [Number(b[1]), Number(b[2]), Number(b[3]), Number(b[4])] : null,
    kind: 'api-map',
    area: o.area,
    query: { name: o.query, sha256: queryText },
    date: o.date,
    endpoint: ENDPOINT,
    osm_base: null,
  };
}

function save(cache, m) {
  fs.writeFileSync(path.join(cache, 'manifest.json'), manifestText(m));
}

function queryHash(name) {
  return sha256(fs.readFileSync(path.join(HERE, 'osm', 'queries', `${name}.txt`)));
}

async function fetchTiles(o) {
  const cache = path.resolve(o.cache);
  const [minLat, minLon, maxLat, maxLon] = String(o.bbox).split(',').map(Number);
  const delay = Number(o.delay ?? 1500);
  const step = Number(o.step ?? GRID.step);
  const dir = path.join(cache, 'osm', o.date, o.area);
  fs.mkdirSync(dir, { recursive: true });
  const qh = queryHash(o.query);
  const m = loadManifest(cache);
  const have = new Set(m.files.map((f) => f.file));
  const jobs = [];
  for (let la = GRID.lat0 + Math.floor((minLat - GRID.lat0) / step + 1e-9) * step; la < maxLat - 1e-9; la += step)
    for (let lo = GRID.lon0 + Math.floor((minLon - GRID.lon0) / step + 1e-9) * step; lo < maxLon - 1e-9; lo += step) jobs.push([la, lo]);
  let done = 0;
  let skipped = 0;
  for (const [la, lo] of jobs) {
    const name = names(la, lo, step);
    const rel = `osm/${o.date}/${o.area}/${name}`;
    const dest = path.join(cache, ...rel.split('/'));
    if (o.except && fs.existsSync(path.join(cache, 'osm', String(o.except), o.area, name))) {
      skipped++;
      continue;
    }
    if (fs.existsSync(dest)) {
      if (!o['skip-existing']) throw new Error(`${rel} exists: raw files are immutable (use --skip-existing to resume)`);
      if (!have.has(rel)) m.files.push(entryFor(cache, rel, o, qh));
      skipped++;
      continue;
    }
    const url = `${ENDPOINT}?bbox=${lo.toFixed(4)},${la.toFixed(4)},${(lo + step).toFixed(4)},${(la + step).toFixed(4)}`;
    let res;
    for (let attempt = 1; attempt <= 4; attempt++) {
      res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (res.status === 200) break;
      if (res.status === 429 || res.status >= 500) {
        console.warn(`${name}: HTTP ${res.status}, retry ${attempt} in ${attempt * 20}s`);
        await new Promise((r) => setTimeout(r, attempt * 20000));
      } else throw new Error(`${name}: HTTP ${res.status}`);
    }
    if (res.status !== 200) throw new Error(`${name}: HTTP ${res.status} after retries`);
    const text = await res.text();
    if (!text.startsWith('<?xml') || !text.includes('<osm ') || !text.includes('</osm>')) throw new Error(`${name}: not an OSM XML document`);
    fs.writeFileSync(dest, text);
    m.files.push(entryFor(cache, rel, o, qh));
    save(cache, m);
    done++;
    if (done % 10 === 0) console.log(`${done} fetched, ${skipped} skipped of ${jobs.length}`);
    await new Promise((r) => setTimeout(r, delay));
  }
  save(cache, m);
  console.log(`done: ${done} fetched, ${skipped} skipped, ${jobs.length} tiles in ${dir}`);
}

function indexFiles(o) {
  const cache = path.resolve(o.cache);
  const dir = path.join(cache, 'osm', o.date, o.area);
  const qh = queryHash(o.query);
  const m = loadManifest(cache);
  const have = new Set(m.files.map((f) => f.file));
  let n = 0;
  for (const name of fs.readdirSync(dir).sort(cmp)) {
    const rel = `osm/${o.date}/${o.area}/${name}`;
    if (have.has(rel)) continue;
    m.files.push(entryFor(cache, rel, o, qh));
    n++;
  }
  save(cache, m);
  console.log(`indexed ${n} new files, ${m.files.length} in the manifest`);
}

const o = args(process.argv.slice(2));
const cmd = o._[0];
if (!o.cache || !o.area || !o.date || !o.query) {
  console.error('usage: osm-fetch.mjs fetch|index --area A --date YYYY-MM-DD --cache DIR --query NAME [--bbox minlat,minlon,maxlat,maxlon]');
  process.exit(2);
}
void LICENSE;
if (cmd === 'fetch') await fetchTiles(o);
else if (cmd === 'index') indexFiles(o);
else {
  console.error('first argument must be fetch or index');
  process.exit(2);
}
