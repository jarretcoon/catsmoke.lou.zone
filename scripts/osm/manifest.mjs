// Raw-capture manifest helpers, shared by scripts/osm-frame.mjs (reads) and scripts/osm-fetch.mjs (writes).
// No network here: scripts/osm-frame.mjs imports this file and must stay offline (test D1).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const LICENSE = '© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright';
export const MANIFEST_KEYS = ['file', 'sha256', 'size', 'bbox', 'kind', 'area', 'query', 'date', 'endpoint', 'osm_base'];

export const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

/** Code-unit string compare (never localeCompare: the same order on every machine). */
export const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Text of a manifest: fixed key order, one file per line, LF, no trailing whitespace. */
export function manifestText(m) {
  const files = [...m.files].sort((a, b) => cmp(a.file, b.file));
  const lines = files.map((f) => '    ' + JSON.stringify(Object.fromEntries(MANIFEST_KEYS.map((k) => [k, f[k] ?? null]))));
  return `{\n  "_license": ${JSON.stringify(LICENSE)},\n  "version": 1,\n  "files": [\n${lines.join(',\n')}\n  ]\n}\n`;
}

export function readManifest(p) {
  const m = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (m._license !== LICENSE) throw new Error(`${p}: _license is not the ODbL line`);
  if (!Array.isArray(m.files)) throw new Error(`${p}: no files list`);
  for (const f of m.files) {
    for (const k of MANIFEST_KEYS) if (!(k in f)) throw new Error(`${p}: ${f.file ?? '?'} lacks field ${k}`);
    const dateFolder = /^osm\/(\d{4}-\d{2}-\d{2})\//.exec(f.file)?.[1];
    if (dateFolder !== f.date) throw new Error(`${p}: ${f.file}: folder date ${dateFolder} is not the manifest date ${f.date}`);
  }
  return m;
}

/** Reads one raw file from the cache and checks it against its manifest entry. Throws, naming the file, on any mismatch. */
export function readVerified(cacheDir, entry) {
  const p = path.join(cacheDir, ...entry.file.split('/'));
  if (!fs.existsSync(p)) throw new Error(`raw file missing from the cache: ${entry.file} (cache ${cacheDir})`);
  const buf = fs.readFileSync(p);
  if (buf.length !== entry.size) throw new Error(`raw file ${entry.file}: size ${buf.length} is not the manifest's ${entry.size}`);
  const sum = sha256(buf);
  if (sum !== entry.sha256) throw new Error(`raw file ${entry.file}: sha256 ${sum} is not the manifest's ${entry.sha256}`);
  return buf;
}
