// scripts/osm-upload.mjs: copies the raw OSM captures to the R2 bucket. Manual runs only: never CI, never a build.
// With osm-fetch.mjs it is one of the two scripts that touch the network (test D1 pins that).
//
//   node scripts/osm-upload.mjs plan   --cache <dir> [--manifest data/osm/manifest.json] [--date YYYY-MM-DD]
//        what would go where; checks every local file against the manifest and every key against the allowed layout. No network,
//        no credentials. This is the default thing to run first.
//   node scripts/osm-upload.mjs upload --cache <dir> [--manifest ...] [--date ...] [--credentials <file>]
//        HEAD each key; missing ones are PUT, equal ones skipped, DIFFERENT ones stop the run (raw captures are immutable).
//   node scripts/osm-upload.mjs verify --cache <dir> [--manifest ...] [--date ...] [--credentials <file>]
//        HEAD each key and compare size and md5 with the local file; changes nothing.
//
// What goes where: <cache>/osm/<date>/<area>/<file> (named by the manifest) to osm-raw/<date>/<area>/<file>, plus one manifest.json
// per capture date, osm-raw/<date>/manifest.json (that date's entries, same text as data/osm/manifest.json would give). Nothing
// else, and never a delete: this script has no code path that removes or overwrites an object.
// Bucket and prefixes are the one constant in scripts/osm/r2.mjs. Credentials: a JSON file outside the repo (CATSMOKE_R2_CREDENTIALS,
// --credentials, or ~/.catsmoke/r2-smoking-cat.json) with accountId, accessKeyId, secretAccessKey, or an env file with R2_ACCESS_KEY_ID,
// R2_SECRET_ACCESS_KEY, R2_ENDPOINT (what Cloudflare's token page gives). They are never printed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cmp, manifestText, readManifest, readVerified } from './osm/manifest.mjs';
import { CREDENTIALS_ENV, R2, dateManifestKey, defaultCredentialsPath, endpointFor, loadCredentials, objectRequest, rawKey } from './osm/r2.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'catsmoke-osm-tool/0.1 (hobby game, manual upload of its own raw captures)';
const TYPES = { '.xml': 'application/xml', '.osm': 'application/xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };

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

/** The objects to send: { key, bytes (Buffer), type }. Reads and verifies every local file; throws on the first bad one. */
export function planObjects(cache, manifestFile, onlyDate) {
  const manifest = readManifest(manifestFile);
  const entries = manifest.files.filter((e) => !onlyDate || e.date === onlyDate).sort((a, b) => cmp(a.file, b.file));
  if (!entries.length) throw new Error(`no manifest entries${onlyDate ? ` for ${onlyDate}` : ''} in ${manifestFile}`);
  const objects = [];
  for (const e of entries) objects.push({ key: rawKey(e.file), bytes: readVerified(cache, e), type: TYPES[path.extname(e.file)] ?? 'application/octet-stream' });
  for (const date of [...new Set(entries.map((e) => e.date))].sort(cmp)) {
    const text = manifestText({ files: entries.filter((e) => e.date === date) });
    objects.push({ key: dateManifestKey(date), bytes: Buffer.from(text), type: TYPES['.json'] });
  }
  const keys = new Set();
  for (const o of objects) {
    if (keys.has(o.key)) throw new Error(`two objects for ${o.key}`);
    keys.add(o.key);
  }
  return objects;
}

const md5 = (buf) => crypto.createHash('md5').update(buf).digest('hex');

async function send(creds, endpoint, method, key, body, type) {
  const { url, headers } = objectRequest({ creds, endpoint, method, key, body });
  // Cloudflare compresses XML for a client that allows it, and then HEAD shows the compressed size and a weak ETag: ask for the stored bytes.
  const h = { ...headers, 'user-agent': UA, 'accept-encoding': 'identity' };
  if (body) h['content-type'] = type;
  let last;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { method, headers: h, body });
      if (res.status >= 500 || res.status === 429) {
        last = new Error(`${method} ${key}: HTTP ${res.status}`);
      } else return res;
    } catch (e) {
      last = new Error(`${method} ${key}: ${e.cause?.code ?? e.message}`);
    }
    await new Promise((r) => setTimeout(r, attempt * 2000));
  }
  throw last;
}

/** 'missing', 'same' or 'different' for one object on the bucket. */
async function remoteState(creds, endpoint, o) {
  const res = await send(creds, endpoint, 'HEAD', o.key);
  if (res.status === 404) return 'missing';
  if (res.status !== 200) throw new Error(`HEAD ${o.key}: HTTP ${res.status}${res.status === 403 ? ' (the token cannot read this bucket, or the key is outside it)' : ''}`);
  const etag = (res.headers.get('etag') ?? '').replace(/"/g, '');
  const size = Number(res.headers.get('content-length'));
  return size === o.bytes.length && etag === md5(o.bytes) ? 'same' : 'different';
}

async function pool(items, n, fn) {
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < items.length) {
      const item = items[next++];
      try {
        await fn(item);
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
  await Promise.all(Array.from({ length: n }, worker));
}

async function run(cmd, o) {
  const cache = path.resolve(String(o.cache));
  const manifestFile = path.resolve(String(o.manifest === true || !o.manifest ? path.join(ROOT, 'data', 'osm', 'manifest.json') : o.manifest));
  const objects = planObjects(cache, manifestFile, typeof o.date === 'string' ? o.date : undefined);
  const total = objects.reduce((n, x) => n + x.bytes.length, 0);
  console.log(`${objects.length} objects, ${(total / 1e6).toFixed(1)} MB, all local files match the manifest; target: bucket ${R2.bucket}, keys ${objects[0].key} ... ${objects.at(-1).key}`);
  if (cmd === 'plan') {
    for (const x of objects.slice(0, 5)) console.log(`  ${x.key}  ${x.bytes.length} bytes`);
    if (objects.length > 5) console.log(`  ... ${objects.length - 5} more`);
    console.log('plan only: nothing was sent');
    return;
  }
  const creds = loadCredentials(typeof o.credentials === 'string' ? o.credentials : process.env[CREDENTIALS_ENV] ?? defaultCredentialsPath(), ROOT);
  const endpoint = endpointFor(creds);
  const tally = { missing: 0, same: 0, different: 0, sent: 0 };
  await pool(objects, 4, async (x) => {
    const state = await remoteState(creds, endpoint, x);
    tally[state]++;
    if (state === 'different') throw new Error(`${x.key} is on the bucket with other bytes than the local file: raw captures are immutable (a new capture is a new date folder). Nothing was overwritten.`);
    if (state === 'missing' && cmd === 'upload') {
      const res = await send(creds, endpoint, 'PUT', x.key, x.bytes, x.type);
      if (res.status !== 200) throw new Error(`PUT ${x.key}: HTTP ${res.status}`);
      tally.sent++;
      if (tally.sent % 25 === 0) console.log(`${tally.sent} sent`);
    }
  });
  if (cmd === 'verify' && tally.missing) throw new Error(`${tally.missing} objects are not on the bucket yet`);
  console.log(`${cmd}: ${tally.sent} sent, ${tally.same} already there, ${tally.missing - tally.sent} missing`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const o = args(process.argv.slice(2));
  const cmd = o._[0];
  if (!['plan', 'upload', 'verify'].includes(cmd) || !o.cache) {
    console.error('usage: osm-upload.mjs plan|upload|verify --cache DIR [--manifest FILE] [--date YYYY-MM-DD] [--credentials FILE]');
    process.exit(2);
  }
  try {
    await run(cmd, o);
  } catch (e) {
    console.error(`osm-upload: ${e.message}`);
    process.exit(1);
  }
}
