// S0 PR 1, group U: the R2 upload tool. Jarret's rule (12-08): the bucket and the two key prefixes are ONE constant and the uploader refuses
// any other key (the Ambi app downloads live in another bucket). No real bucket and no real credentials are touched here: the end-to-end
// tests run the script against a server on 127.0.0.1 inside this process, with made-up keys.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { manifestText, readManifest } from '../../scripts/osm/manifest.mjs';
import { CREDENTIALS_ENV, R2, checkKey, dateManifestKey, defaultCredentialsPath, encodeSegment, endpointFor, hex, loadCredentials, rawKey, sigv4 } from '../../scripts/osm/r2.mjs';
import { FIXTURE, ROOT } from './lib/roadgen-lib.mjs';

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('NODE_TEST')));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'roadgen-upload-'));
const FIXTURE_MANIFEST = path.join(FIXTURE, 'manifest.json');
const FAKE = { accountId: 'a'.repeat(32), accessKeyId: 'testAccessKeyIdLocalOnly', secretAccessKey: 'fakeSecret/ForTheLocalTestServerOnly+1234567890' };

const run = (args, env = {}) =>
  new Promise((resolve) => {
    execFile(process.execPath, ['scripts/osm-upload.mjs', ...args], { cwd: ROOT, env: { ...cleanEnv(), ...env }, encoding: 'utf8' }, (error, stdout, stderr) => resolve({ status: error ? (error.code ?? 1) : 0, stdout, stderr }));
  });

/** A bucket on 127.0.0.1 that checks every signature like R2 does and keeps what it is given. */
async function bucket(seed = new Map()) {
  const objects = seed;
  const log = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const h = req.headers;
      const m = /^AWS4-HMAC-SHA256 Credential=([^/]+)\/(\d{8})\/auto\/s3\/aws4_request, SignedHeaders=([^,]+), Signature=([0-9a-f]{64})$/.exec(h.authorization ?? '');
      const expected = m && sigv4({ method: req.method, canonicalUri: req.url, headers: Object.fromEntries(m[3].split(';').map((n) => [n, h[n]])), payloadHash: h['x-amz-content-sha256'], accessKeyId: FAKE.accessKeyId, secretAccessKey: FAKE.secretAccessKey, region: 'auto', service: 's3', amzDate: h['x-amz-date'] });
      const entry = { method: req.method, url: req.url, signed: Boolean(m) && m[3] === 'host;x-amz-content-sha256;x-amz-date', valid: Boolean(m) && expected.endsWith(m[4]) && m[1] === FAKE.accessKeyId, bodyOk: req.method !== 'PUT' || hex(body) === h['x-amz-content-sha256'], identity: h['accept-encoding'] === 'identity' };
      log.push(entry);
      if (!entry.valid) {
        res.writeHead(403).end();
        return;
      }
      const key = decodeURIComponent(req.url.replace(/^\/smoking-cat\//, ''));
      if (!req.url.startsWith('/smoking-cat/')) {
        res.writeHead(404).end();
      } else if (req.method === 'PUT') {
        objects.set(key, body);
        res.writeHead(200, { etag: `"${crypto.createHash('md5').update(body).digest('hex')}"` }).end();
      } else if (req.method === 'HEAD' && objects.has(key)) {
        const b = objects.get(key);
        res.writeHead(200, { etag: `"${crypto.createHash('md5').update(b).digest('hex')}"`, 'content-length': String(b.length) }).end();
      } else res.writeHead(404).end();
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { objects, log, endpoint: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}

function credentialsFile(extra = {}) {
  const dir = tmp();
  const file = path.join(dir, 'r2.json');
  fs.writeFileSync(file, JSON.stringify({ ...FAKE, ...extra }));
  return { file, dir };
}

// ---------------------------------------------------------------- U1 the key rule

test('U1 only keys under osm-raw/<date>/ and tiles/ pass; every other key, bucket name or trick is refused', () => {
  assert.equal(R2.bucket, 'smoking-cat');
  assert.deepEqual([...R2.prefixes], ['osm-raw/', 'tiles/']);
  assert.ok(Object.isFrozen(R2) && Object.isFrozen(R2.prefixes));
  assert.throws(() => R2.prefixes.push('ambi-apps/'), TypeError);
  assert.throws(() => {
    R2.bucket = 'ambi-apps';
  }, TypeError);
  for (const ok of ['osm-raw/2026-12-08/manifest.json', 'osm-raw/2026-12-08/south/t_36.0000_-115.1510.xml', 'tiles/south/e+00_n-03.bin', 'tiles/manifest.json']) assert.equal(checkKey(ok), ok);
  const bad = [
    '', 'osm-raw', 'osm-raw/', 'osm-raw/2026-12-08', 'osm-raw/2026-12-08/', 'osm-raw/2026-12-8/a.xml', 'osm-raw/latest/a.xml', 'tiles', 'tiles/',
    'smoking-cat/osm-raw/2026-12-08/a.xml', 'ambi-apps/osm-raw/2026-12-08/a.xml', 'android/ambi-3.5.2.apk', 'windows/Ambi.msix', 'updates/latest.json', 'a.xml',
    '/osm-raw/2026-12-08/a.xml', 'osm-raw//2026-12-08/a.xml', 'osm-raw/2026-12-08//a.xml', 'osm-raw/2026-12-08/a.xml/', 'OSM-RAW/2026-12-08/a.xml', ' osm-raw/2026-12-08/a.xml',
    'osm-raw/../android/a.apk', 'osm-raw/2026-12-08/../../android/a.apk', 'osm-raw/2026-12-08/./a.xml', 'tiles/../android/a.apk', 'tiles/..', 'tiles/.hidden',
    'osm-raw/2026-12-08/%2e%2e/a.xml', 'osm-raw/2026-12-08/a%2Fb.xml', 'osm-raw/2026-12-08/a\\b.xml', 'osm-raw/2026-12-08/a b.xml', 'osm-raw/2026-12-08/a\u0000.xml',
    'osm-raw/2026-12-08/é.xml', 'osm-raw/2026-12-08/a?x=1', 'osm-raw/2026-12-08/a#b', 'tiles/a:b', `osm-raw/2026-12-08/${'a'.repeat(300)}`,
    null, undefined, 7, ['osm-raw/2026-12-08/a.xml'], { toString: () => 'osm-raw/2026-12-08/a.xml' },
  ];
  for (const k of bad) assert.throws(() => checkKey(k), /R2 key refused/, `accepted ${JSON.stringify(k)}`);
  // The manifest names become keys through one function, and a manifest line cannot smuggle a path out.
  assert.equal(rawKey('osm/2026-12-08/south/t_1.xml'), 'osm-raw/2026-12-08/south/t_1.xml');
  assert.equal(dateManifestKey('2026-12-08'), 'osm-raw/2026-12-08/manifest.json');
  for (const f of ['osm/../android/a.apk', 'android/a.apk', 'osm/latest/south/a.xml', 'osm/2026-12-08/../../x', '2026-12-08/south/a.xml']) assert.throws(() => (rawKey(f)), /manifest file|R2 key refused/);
  assert.throws(() => dateManifestKey('latest'), /R2 key refused/);
  assert.equal(encodeSegment('e+00_n-03.bin'), 'e%2B00_n-03.bin');
  // One constant: the bucket name and the prefixes are written in scripts/osm/r2.mjs and nowhere else in code, and no function takes a bucket.
  const scripts = fs.readdirSync(path.join(ROOT, 'scripts')).filter((f) => f.endsWith('.mjs')).map((f) => `scripts/${f}`).concat(fs.readdirSync(path.join(ROOT, 'scripts', 'osm')).filter((f) => f.endsWith('.mjs')).map((f) => `scripts/osm/${f}`));
  for (const f of scripts) {
    const c = code(f);
    const names = /smoking-cat|ambi-apps|osm-raw\/|tiles\//.test(c);
    assert.equal(names, f === 'scripts/osm/r2.mjs', `${f}: ${f === 'scripts/osm/r2.mjs' ? 'must hold the constant' : 'must not name the bucket or a prefix'}`);
  }
  assert.ok(!/[{(,]\s*bucket\s*[,)}=:]|\bbucket\s*[:=]\s*[^=]/.test(code('scripts/osm-upload.mjs').replace(/R2\.bucket/g, '')), 'osm-upload.mjs must not take a bucket of its own');
  assert.ok(!/\bDELETE\b|DeleteObject|\bdelete\s*=|method:\s*'(DELETE|POST|GET)'/.test(code('scripts/osm-upload.mjs')) && !/DELETE/.test(code('scripts/osm/r2.mjs')), 'the uploader has no delete (or any other write but PUT)');
});

// ---------------------------------------------------------------- U2 the signature

test('U2 the SigV4 signer reproduces the published AWS test vectors, and a signed request is exactly what it signed', () => {
  const a = sigv4({ method: 'GET', canonicalUri: '/', headers: { Host: 'example.amazonaws.com', 'X-Amz-Date': '20150830T123600Z' }, payloadHash: hex(''), accessKeyId: 'AKIDEXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY', region: 'us-east-1', service: 'service', amzDate: '20150830T123600Z' });
  assert.equal(a, 'AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/service/aws4_request, SignedHeaders=host;x-amz-date, Signature=5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31');
  const b = sigv4({ method: 'GET', canonicalUri: '/test.txt', headers: { host: 'examplebucket.s3.amazonaws.com', range: 'bytes=0-9', 'x-amz-content-sha256': hex(''), 'x-amz-date': '20130524T000000Z' }, payloadHash: hex(''), accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', region: 'us-east-1', service: 's3', amzDate: '20130524T000000Z' });
  assert.ok(b.endsWith('SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41'));
});

// ---------------------------------------------------------------- U3 plan: nothing is sent

test('U3 plan names the objects and sends nothing: no credentials, no network, and a damaged local file stops it', async () => {
  const noNet = pathToFileURL(path.join(ROOT, 'checks', 'unit', 'lib', 'no-network.mjs')).href;
  const r = await run(['plan', '--cache', FIXTURE, '--manifest', FIXTURE_MANIFEST], { NODE_OPTIONS: `--import ${noNet}`, [CREDENTIALS_ENV]: path.join(os.tmpdir(), 'does-not-exist.json') });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /2 objects/);
  assert.match(r.stdout, /bucket smoking-cat/);
  assert.match(r.stdout, /osm-raw\/2026-12-08\/mini\/mini\.osm/);
  assert.match(r.stdout, /osm-raw\/2026-12-08\/manifest\.json/);
  assert.match(r.stdout, /nothing was sent/);
  // The real manifest plans too (its raw files are not in the repo: without the archive it must say which one is missing, not crash).
  const real = await run(['plan', '--cache', path.join(os.tmpdir(), 'no-such-archive'), '--manifest', path.join(ROOT, 'data', 'osm', 'manifest.json')]);
  assert.notEqual(real.status, 0);
  assert.match(real.stderr, /raw file missing from the cache: osm\/2026-12-0\d\/(south|landmarks|downtown)\//);
  // A flipped byte in the local file stops it, naming the file.
  const dir = tmp();
  fs.cpSync(path.join(FIXTURE, 'osm'), path.join(dir, 'osm'), { recursive: true });
  const f = path.join(dir, 'osm', '2026-12-08', 'mini', 'mini.osm');
  const bytes = fs.readFileSync(f);
  bytes[200] ^= 1;
  fs.writeFileSync(f, bytes);
  const bad = await run(['plan', '--cache', dir, '--manifest', FIXTURE_MANIFEST]);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /mini\.osm.*sha256/);
});

// ---------------------------------------------------------------- U4 end to end against a local bucket

test('U4 upload: HEAD then PUT only what is missing, every request signed and inside the layout; a second run sends nothing; a different object stops the run unwritten', async () => {
  const b = await bucket();
  const c = credentialsFile();
  const env = { [CREDENTIALS_ENV]: c.file, CATSMOKE_R2_TEST_ENDPOINT: b.endpoint };
  const common = ['--cache', FIXTURE, '--manifest', FIXTURE_MANIFEST];
  try {
    const first = await run(['upload', ...common], env);
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.match(first.stdout, /2 sent, 0 already there/);
    assert.deepEqual([...b.objects.keys()].sort(), ['osm-raw/2026-12-08/manifest.json', 'osm-raw/2026-12-08/mini/mini.osm']);
    assert.ok(b.objects.get('osm-raw/2026-12-08/mini/mini.osm').equals(fs.readFileSync(path.join(FIXTURE, 'osm', '2026-12-08', 'mini', 'mini.osm'))));
    assert.equal(b.objects.get('osm-raw/2026-12-08/manifest.json').toString(), manifestText({ files: readManifest(FIXTURE_MANIFEST).files.filter((e) => e.date === '2026-12-08') }));
    for (const r of b.log) {
      assert.ok(['HEAD', 'PUT'].includes(r.method), `method ${r.method}`);
      assert.ok(r.signed && r.valid && r.bodyOk, `${r.method} ${r.url}: signed ${r.signed}, valid ${r.valid}, body ${r.bodyOk}`);
      assert.ok(r.identity, `${r.method} ${r.url}: must ask for the stored bytes (accept-encoding: identity): R2 compresses XML otherwise and HEAD then shows another size and a weak ETag`);
      assert.match(r.url, /^\/smoking-cat\/osm-raw\/2026-12-08\//);
    }
    assert.deepEqual(b.log.map((r) => r.method).sort(), ['HEAD', 'HEAD', 'PUT', 'PUT']);
    // Secrets are never printed.
    for (const s of [FAKE.secretAccessKey, FAKE.accessKeyId, FAKE.accountId]) assert.ok(!(first.stdout + first.stderr).includes(s));

    b.log.length = 0;
    const second = await run(['upload', ...common], env);
    assert.equal(second.status, 0, second.stdout + second.stderr);
    assert.match(second.stdout, /0 sent, 2 already there/);
    assert.deepEqual(b.log.map((r) => r.method), ['HEAD', 'HEAD']);
    b.log.length = 0;
    const verify = await run(['verify', ...common], env);
    assert.equal(verify.status, 0, verify.stdout + verify.stderr);
    assert.ok(b.log.every((r) => r.method === 'HEAD'));
  } finally {
    await b.close();
    fs.rmSync(c.dir, { recursive: true, force: true });
  }
  // The same key with other bytes: refused, nothing written, exit 1.
  const old = new Map([['osm-raw/2026-12-08/mini/mini.osm', Buffer.from('somebody else wrote this')]]);
  const b2 = await bucket(old);
  const c2 = credentialsFile();
  try {
    const r = await run(['upload', ...common], { [CREDENTIALS_ENV]: c2.file, CATSMOKE_R2_TEST_ENDPOINT: b2.endpoint });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /immutable/);
    assert.equal(old.get('osm-raw/2026-12-08/mini/mini.osm').toString(), 'somebody else wrote this');
    assert.ok(!b2.log.some((x) => x.method === 'PUT' && /mini\.osm$/.test(x.url)), 'the different object was overwritten');
  } finally {
    await b2.close();
    fs.rmSync(c2.dir, { recursive: true, force: true });
  }
  // verify on an empty bucket fails and writes nothing.
  const b3 = await bucket();
  const c3 = credentialsFile();
  try {
    const r = await run(['verify', ...common], { [CREDENTIALS_ENV]: c3.file, CATSMOKE_R2_TEST_ENDPOINT: b3.endpoint });
    assert.notEqual(r.status, 0);
    assert.equal(b3.objects.size, 0);
  } finally {
    await b3.close();
    fs.rmSync(c3.dir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------- U5 credentials and endpoint

test('U5 credentials: a file inside the repo, one for another bucket, or an odd endpoint is refused; the default place is outside the repo', async () => {
  assert.throws(() => loadCredentials(path.join(ROOT, 'r2.json'), ROOT), /outside the repo/);
  assert.throws(() => loadCredentials(path.join(ROOT, 'scripts', '..', 'checks', 'r2.json'), ROOT), /outside the repo/);
  const bad = credentialsFile({ bucket: 'ambi-apps' });
  assert.throws(() => loadCredentials(bad.file, ROOT), /another bucket/);
  fs.writeFileSync(bad.file, JSON.stringify({ ...FAKE, accountId: 'not-hex' }));
  assert.throws(() => loadCredentials(bad.file, ROOT), /accountId/);
  fs.writeFileSync(bad.file, JSON.stringify({ accountId: FAKE.accountId, accessKeyId: 'x' }));
  assert.throws(() => loadCredentials(bad.file, ROOT), /secretAccessKey/);
  fs.writeFileSync(bad.file, '{ not json');
  assert.throws(() => loadCredentials(bad.file, ROOT), (e) => /not JSON/.test(e.message) && !e.message.includes('not json'));
  fs.rmSync(bad.dir, { recursive: true, force: true });
  assert.throws(() => loadCredentials(path.join(os.tmpdir(), 'no-such-credentials.json'), ROOT), /not found/);
  const ok = credentialsFile({ bucket: 'smoking-cat' });
  assert.deepEqual(loadCredentials(ok.file, ROOT), FAKE);
  fs.rmSync(ok.dir, { recursive: true, force: true });
  const rel = path.relative(ROOT, defaultCredentialsPath());
  assert.ok(rel.startsWith('..') || path.isAbsolute(rel), 'default credentials path must be outside the repo');
  assert.equal(endpointFor(FAKE, {}), `https://${FAKE.accountId}.r2.cloudflarestorage.com`);
  assert.equal(endpointFor(FAKE, { CATSMOKE_R2_TEST_ENDPOINT: 'http://127.0.0.1:8123' }), 'http://127.0.0.1:8123');
  for (const e of ['http://example.com:80', 'https://127.0.0.1:8123', 'http://127.0.0.1.evil.test:80', 'http://localhost:8123', 'http://127.0.0.1:8123/x']) assert.throws(() => endpointFor(FAKE, { CATSMOKE_R2_TEST_ENDPOINT: e }), /may only name/);
  // The env-file format of Cloudflare's token page gives the same credentials, and no error ever carries a value.
  const envDir = tmp();
  const envFile = path.join(envDir, 'r2.env');
  const body = (extra = '') => `# comment\nexport R2_ACCESS_KEY_ID="${FAKE.accessKeyId}"\r\nR2_SECRET_ACCESS_KEY=${FAKE.secretAccessKey}\nR2_ENDPOINT='https://${FAKE.accountId}.r2.cloudflarestorage.com'\n${extra}`;
  fs.writeFileSync(envFile, body());
  assert.deepEqual(loadCredentials(envFile, ROOT), FAKE);
  fs.writeFileSync(envFile, body('R2_BUCKET=smoking-cat\n'));
  assert.deepEqual(loadCredentials(envFile, ROOT), FAKE);
  fs.writeFileSync(envFile, body('R2_BUCKET=ambi-apps\n'));
  assert.throws(() => loadCredentials(envFile, ROOT), /another bucket/);
  const noLeak = (e) => !e.message.includes(FAKE.secretAccessKey) && !e.message.includes(FAKE.accessKeyId) && !e.message.includes(FAKE.accountId);
  for (const [text, re] of [
    [`R2_ACCESS_KEY_ID=${FAKE.accessKeyId}\nR2_SECRET_ACCESS_KEY=${FAKE.secretAccessKey}\nR2_ENDPOINT=https://${FAKE.accountId}.example.com\n`, /R2_ENDPOINT is not/],
    [`R2_ACCESS_KEY_ID=${FAKE.accessKeyId}\nR2_SECRET_ACCESS_KEY=${FAKE.secretAccessKey}\nR2_ENDPOINT=not a url ${FAKE.secretAccessKey}\n`, /R2_ENDPOINT is not/],
    [`R2_ACCESS_KEY_ID=${FAKE.accessKeyId}\nR2_ENDPOINT=https://${FAKE.accountId}.r2.cloudflarestorage.com\n`, /secretAccessKey/],
    [`R2_ACCESS_KEY_ID=${FAKE.accessKeyId}\nR2_SECRET_ACCESS_KEY=${FAKE.secretAccessKey}\n`, /accountId/],
    ['null', /not a JSON object/],
  ]) {
    fs.writeFileSync(envFile, text);
    assert.throws(() => loadCredentials(envFile, ROOT), (e) => re.test(e.message) && noLeak(e), text.slice(0, 40));
  }
  fs.rmSync(envDir, { recursive: true, force: true });
  // End to end: a credentials file inside the repo stops the script before any request.
  const inRepo = path.join(ROOT, 'checks', 'unit', 'lib', 'r2-credentials.tmp.json');
  fs.writeFileSync(inRepo, JSON.stringify(FAKE));
  try {
    const r = await run(['upload', '--cache', FIXTURE, '--manifest', FIXTURE_MANIFEST, '--credentials', inRepo]);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /outside the repo/);
  } finally {
    fs.rmSync(inRepo, { force: true });
  }
});
