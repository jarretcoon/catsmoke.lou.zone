// Where Smoking Cat data may live in Cloudflare R2, and how a request to it is signed (AWS Signature Version 4, which R2 speaks).
// No network here: scripts/osm-upload.mjs makes the calls, and test D1 keeps everything under scripts/osm/ off the network.
//
// THE rule (Jarret 12-08): the bucket and the key prefixes are this one constant. Nothing else in the repo names the bucket, and no
// function below takes a bucket as an argument, so a request can only ever go to `smoking-cat`, to a key under osm-raw/ or tiles/.
// The Ambi app downloads live in another bucket (ambi-apps); the token Jarret makes is scoped to this bucket only.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const R2 = Object.freeze({
  bucket: 'smoking-cat',
  prefixes: Object.freeze(['osm-raw/', 'tiles/']),
  region: 'auto',
  service: 's3',
});

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._+-]*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_KEY = 300;

/** Returns the key when it is inside the allowed layout, throws otherwise. Every request goes through this. */
export function checkKey(key) {
  if (typeof key !== 'string' || key.length === 0 || key.length > MAX_KEY) throw new Error(`R2 key refused: not a string of 1 to ${MAX_KEY} characters`);
  const prefix = R2.prefixes.find((p) => key.startsWith(p));
  if (!prefix) throw new Error(`R2 key refused: "${key}" is not under ${R2.prefixes.join(' or ')}`);
  const parts = key.split('/');
  for (const s of parts) if (!SEGMENT.test(s)) throw new Error(`R2 key refused: "${key}" has a bad segment "${s}" (letters, digits and . _ + - only, no empty or dot-dot segments)`);
  if (prefix === 'osm-raw/' && (parts.length < 3 || !DATE.test(parts[1]))) throw new Error(`R2 key refused: "${key}" must be osm-raw/<YYYY-MM-DD>/<file>`);
  if (prefix === 'tiles/' && parts.length < 2) throw new Error(`R2 key refused: "${key}" must be tiles/<file>`);
  return key;
}

/** The key of a raw capture file named by a manifest entry (osm/<date>/<area>/<name> becomes osm-raw/<date>/<area>/<name>). */
export function rawKey(manifestFile) {
  if (!/^osm\//.test(manifestFile)) throw new Error(`manifest file "${manifestFile}" does not start with osm/`);
  return checkKey(`osm-raw/${manifestFile.slice(4)}`);
}

/** The key of the manifest copy that sits beside one capture date. */
export const dateManifestKey = (date) => checkKey(`osm-raw/${date}/manifest.json`);

// ---------------------------------------------------------------- credentials: a local file outside every repo, never printed

export const CREDENTIALS_ENV = 'CATSMOKE_R2_CREDENTIALS';
export const TEST_ENDPOINT_ENV = 'CATSMOKE_R2_TEST_ENDPOINT';
export const defaultCredentialsPath = () => path.join(os.homedir(), '.catsmoke', 'r2-smoking-cat.json');

const inside = (child, parent) => {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};

/** KEY=value lines (an optional `export `, optional quotes, `#` comments). No error here ever carries a value. */
export function parseEnvText(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(raw);
    if (!m || raw.trim().startsWith('#')) continue;
    out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return out;
}

/** The credentials as JSON ({ accountId, accessKeyId, secretAccessKey }) or as the env file Cloudflare's token page gives (R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT = https://<accountId>.r2.cloudflarestorage.com). */
function readCredentialFields(text, p) {
  try {
    return JSON.parse(text);
  } catch {
    const e = parseEnvText(text);
    if (!('R2_ACCESS_KEY_ID' in e) && !('R2_SECRET_ACCESS_KEY' in e)) throw new Error(`credentials file ${p} is not JSON and not an env file with R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_ENDPOINT`);
    let accountId = e.R2_ACCOUNT_ID;
    if (!accountId && e.R2_ENDPOINT) {
      try {
        accountId = /^([0-9a-f]{32})\.r2\.cloudflarestorage\.com$/.exec(new URL(e.R2_ENDPOINT).hostname)?.[1];
      } catch {
        accountId = undefined;
      }
      if (!accountId) throw new Error(`credentials file ${p}: R2_ENDPOINT is not https://<32-character account id>.r2.cloudflarestorage.com`);
    }
    return { accountId, accessKeyId: e.R2_ACCESS_KEY_ID, secretAccessKey: e.R2_SECRET_ACCESS_KEY, ...(e.R2_BUCKET ? { bucket: e.R2_BUCKET } : {}) };
  }
}

/** Reads { accountId, accessKeyId, secretAccessKey } from a JSON or env file. Refuses a file inside the repo and a file that names another bucket. */
export function loadCredentials(file, repoRoot) {
  const p = path.resolve(file);
  if (inside(p, repoRoot)) throw new Error('the credentials file must live outside the repo (it would be one `git add` from a commit)');
  if (!fs.existsSync(p)) throw new Error(`credentials file not found: ${p} (set ${CREDENTIALS_ENV} or pass --credentials)`);
  const j = readCredentialFields(fs.readFileSync(p, 'utf8'), p);
  if (!j || typeof j !== 'object') throw new Error(`credentials file ${p} is not a JSON object`);
  for (const k of ['accountId', 'accessKeyId', 'secretAccessKey']) if (typeof j[k] !== 'string' || !j[k]) throw new Error(`credentials file ${p} lacks "${k}"`);
  if ('bucket' in j && j.bucket !== R2.bucket) throw new Error(`credentials file ${p} is for another bucket than ${R2.bucket}`);
  if (!/^[0-9a-f]{32}$/.test(j.accountId)) throw new Error(`credentials file ${p}: accountId is not a 32-character hex id`);
  return { accountId: j.accountId, accessKeyId: j.accessKeyId, secretAccessKey: j.secretAccessKey };
}

/** https://<account>.r2.cloudflarestorage.com, or (tests only) a loopback server named in CATSMOKE_R2_TEST_ENDPOINT. */
export function endpointFor(creds, env = process.env) {
  const t = env[TEST_ENDPOINT_ENV];
  if (t) {
    if (!/^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(t)) throw new Error(`${TEST_ENDPOINT_ENV} may only name http://127.0.0.1:<port>`);
    return t;
  }
  return `https://${creds.accountId}.r2.cloudflarestorage.com`;
}

// ---------------------------------------------------------------- AWS Signature Version 4

export const hex = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();

/** Percent-encodes one path segment the way SigV4 wants (RFC 3986 unreserved characters stay). */
export const encodeSegment = (s) => encodeURIComponent(s).replace(/[!*'()]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * Returns the Authorization header value. `headers` are the headers to sign (host and x-amz-date at least); names are lower-cased here.
 * `canonicalUri` is the path exactly as it is sent (already percent-encoded); S3 does not encode it a second time.
 */
export function sigv4({ method, canonicalUri, canonicalQuery = '', headers, payloadHash, accessKeyId, secretAccessKey, region, service, amzDate }) {
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim().replace(/\s+/g, ' ')]));
  const names = Object.keys(h).sort();
  const canonicalHeaders = names.map((n) => `${n}:${h[n]}\n`).join('');
  const signedHeaders = names.join(';');
  const canonicalRequest = [method, canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const day = amzDate.slice(0, 8);
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, hex(canonicalRequest)].join('\n');
  const key = hmac(hmac(hmac(hmac(`AWS4${secretAccessKey}`, day), region), service), 'aws4_request');
  const signature = crypto.createHmac('sha256', key).update(toSign).digest('hex');
  return `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
}

export const amzDateNow = () => new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');

/** Everything a request to one object needs: the URL, and the headers to send (signed). `endpoint` has no trailing slash. */
export function objectRequest({ creds, endpoint, method, key, body, amzDate = amzDateNow() }) {
  checkKey(key);
  const urlPath = `/${R2.bucket}/${key.split('/').map(encodeSegment).join('/')}`;
  const url = new URL(`${endpoint}${urlPath}`);
  const payloadHash = hex(body ?? '');
  const signed = { host: url.host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
  const authorization = sigv4({ method, canonicalUri: url.pathname, headers: signed, payloadHash, accessKeyId: creds.accessKeyId, secretAccessKey: creds.secretAccessKey, region: R2.region, service: R2.service, amzDate });
  return { url: url.href, headers: { 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate, authorization } };
}
