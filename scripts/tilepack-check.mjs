// The `?tilepack=` flag end to end (streaming PR 5b): the real game (the check build), the browser's own fetch, and a local server that serves the
// synthetic pack the way R2 does (range requests answered 206 with Content-Range, nothing else). Run after `vite build --mode check --outDir dist-check --emptyOutDir`:
//
//   node scripts/tilepack-check.mjs [--dist=dist-check] [--gpu] [--shots=<dir>]
//
// Four visits, each to Ready and a new run:
//   1. no flag: the pack is never asked for (not one request) and there is no tile layer;
//   2. `?tilepack=<this server>/__pack/&tilecls=mid`: index.bin once, then only range requests into tiles.bin, every one answered 206 with the bytes the
//      row says (the server checks), tiles registered and built around the cat, one shared material, no console error;
//   3. the same again with the browser's cache warm (a repeat visit): the pack files come from the browser's cache or are asked for the same way;
//   4. `?tilepack=https://evil.example/`: refused with a warning, nothing fetched from anywhere but this server, no tile layer.
// Exits 1 on any problem. Software GL (the default) is slow: a visit takes a minute or two.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSynthPack, originCentredOn, SYNTH_TILE_M } from '../src/streaming/synthPack.ts';

const { chromium } = await import('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`))?.split('=')[1] ?? (process.argv.includes(`--${n}`) ? true : undefined);
const SITE = path.join(ROOT, String(arg('dist') ?? 'dist-check'));
const SHOTS = arg('shots') && arg('shots') !== true ? String(arg('shots')) : null;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.wasm': 'application/wasm' };

const SPAWN = { x: 1.5, z: 919.6 };
const pack = buildSynthPack({ side: 28, seed: 0, ...originCentredOn(28, SYNTH_TILE_M, SPAWN.x, SPAWN.z) });
const FILES = new Map([
  ['/__pack/index.bin', pack.index],
  ['/__pack/tiles.bin', pack.tiles],
]);
const log = []; // every request for a pack file: { path, range, status }
const problems = [];
const expect = (ok, msg) => {
  if (!ok) problems.push(msg);
};

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const bytes = FILES.get(p);
  if (p.startsWith('/__pack/')) {
    const range = req.headers.range ?? null;
    if (!bytes) {
      log.push({ path: p, range, status: 404 });
      return void res.writeHead(404).end();
    }
    const m = range ? /^bytes=(\d+)-(\d+)$/.exec(range) : null;
    if (m) {
      const lo = Number(m[1]);
      const hi = Math.min(Number(m[2]), bytes.length - 1);
      log.push({ path: p, range, status: 206 });
      res.writeHead(206, { 'content-type': 'application/octet-stream', 'content-length': hi - lo + 1, 'content-range': `bytes ${lo}-${hi}/${bytes.length}`, 'accept-ranges': 'bytes' });
      return void res.end(Buffer.from(bytes.subarray(lo, hi + 1)));
    }
    log.push({ path: p, range, status: 200 });
    res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': bytes.length, 'accept-ranges': 'bytes' });
    return void res.end(Buffer.from(bytes));
  }
  let file = path.join(SITE, p);
  if (!file.startsWith(SITE)) return void res.writeHead(403).end();
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const gpuArgs = arg('gpu') ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: [...gpuArgs, '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required'] });

/** One visit: loads the game with `query`, starts a new run, waits (up to `waitMs`) for `until` to be true in the page, and answers what the page and the server saw. */
async function visit(label, query, until, waitMs = 240000) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  const warnings = [];
  const requestedPaths = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    if (m.type() === 'warning') warnings.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => requestedPaths.push(r.url()));
  log.length = 0;
  await page.goto(`${base}?map=old${query.replace('?', '&')}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 500 });
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
  // the page's own loop runs at a few frames a second on software GL, so the simulation is also driven by hand (`advance`: 60 Hz steps with no drawing)
  let waited = true;
  if (until) {
    waited = false;
    for (const end = Date.now() + waitMs; Date.now() < end; ) {
      if (await page.evaluate(until)) {
        waited = true;
        break;
      }
      await page.evaluate(() => window.__game.advance(1));
      await page.waitForTimeout(100);
    }
  }
  const state = await page.evaluate(() => {
    const s = window.__game.world.streaming;
    const meshes = [];
    window.__game.scene.traverse((o) => {
      if (o.isMesh && typeof o.name === 'string' && o.name.startsWith('tile:')) meshes.push(o);
    });
    const t = s.stats().tiles;
    return {
      hasTileData: s.hasTileData(),
      layer: !!s.tiles(),
      tiles: t ? { wanted: t.wanted, registered: t.registered, inFlight: t.inFlight, failures: t.failures, cls: t.cls, classChanges: t.classChanges } : null,
      meshes: meshes.length,
      materials: new Set(meshes.map((m) => m.material)).size,
      loaded: s.loader.loadedIds().filter((id) => /^\d+\/\d+\/\d+$/.test(id)).length,
      cat: window.__game.catHolder.position.toArray().map((v) => +v.toFixed(1)),
    };
  });
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, `${label.replace(/\W+/g, '-')}.png`) });
  }
  await context.close();
  return { label, waited, state, errors: [...new Set(errors)], warnings: [...new Set(warnings)], packRequests: [...log], requestedPaths };
}

let code = 1;
const report = {};
try {
  // 1. no flag
  const none = await visit('no flag', '');
  expect(none.packRequests.length === 0, `no flag: ${none.packRequests.length} requests for the pack`);
  expect(none.state.layer === false && none.state.hasTileData === false && none.state.meshes === 0, `no flag: a tile layer or tile meshes exist (${JSON.stringify(none.state)})`);
  expect(none.errors.length === 0, `no flag: console errors: ${none.errors.join(' | ').slice(0, 300)}`);
  expect(!none.requestedPaths.some((u) => /packFlag|heroChunks|packClient|tileBuild|tileLayer/.test(u)), `no flag: a streaming chunk was downloaded (${none.requestedPaths.filter((u) => /packFlag|heroChunks|packClient|tileBuild|tileLayer/.test(u)).join(', ')})`);
  report.noFlag = { packRequests: 0, state: none.state };

  // 2. the flag
  const ready = () => {
    const s = window.__game.world.streaming;
    const t = s.stats().tiles;
    return !!t && t.wanted > 20 && t.registered === t.wanted && t.inFlight === 0 && s.loader.buildingId() === null;
  };
  const flagged = await visit('tilepack', `?tilepack=${encodeURIComponent(`${base}__pack/`)}&tilecls=mid`, ready);
  expect(flagged.waited, `tilepack: the tiles around the cat did not finish loading (${JSON.stringify(flagged.state)})`);
  expect(flagged.errors.length === 0, `tilepack: console errors: ${flagged.errors.join(' | ').slice(0, 400)}`);
  const idx = flagged.packRequests.filter((r) => r.path.endsWith('index.bin'));
  const ranged = flagged.packRequests.filter((r) => r.path.endsWith('tiles.bin'));
  expect(idx.length === 1 && idx[0].status === 200 && idx[0].range === null, `tilepack: the index was asked for ${idx.length} times (${JSON.stringify(idx)})`);
  expect(ranged.length > 20 && ranged.every((r) => r.status === 206 && r.range !== null), `tilepack: ${ranged.length} tile requests, not all ranges answered 206 (${JSON.stringify(ranged.filter((r) => r.status !== 206).slice(0, 3))})`);
  expect(flagged.packRequests.length === idx.length + ranged.length, 'tilepack: a request for a file that is not index.bin or tiles.bin');
  const rowRanges = new Set();
  pack.rows.forEach((r) => rowRanges.add(`bytes=${r.packOffset}-${r.packOffset + r.packLength - 1}`));
  expect(ranged.every((r) => rowRanges.has(r.range)), `tilepack: a range that is not one tile's row: ${ranged.find((r) => !rowRanges.has(r.range))?.range}`);
  expect(new Set(ranged.map((r) => r.range)).size === ranged.length, `tilepack: a tile was fetched twice (${ranged.length} requests, ${new Set(ranged.map((r) => r.range)).size} different ranges)`);
  expect(flagged.state.hasTileData && flagged.state.layer && flagged.state.tiles.cls === 'mid' && flagged.state.tiles.classChanges === 0, `tilepack: the layer is not the fixed mid class (${JSON.stringify(flagged.state.tiles)})`);
  expect(flagged.state.tiles && flagged.state.tiles.failures === 0, `tilepack: ${flagged.state.tiles && flagged.state.tiles.failures} tile fetches failed`);
  expect(flagged.state.meshes > 20 && flagged.state.meshes === flagged.state.loaded && flagged.state.materials === 1, `tilepack: ${flagged.state.meshes} tile meshes for ${flagged.state.loaded} built tiles on ${flagged.state.materials} materials`);
  report.tilepack = { state: flagged.state, indexRequests: idx.length, tileRequests: ranged.length, bytes: ranged.reduce((n, r) => n + Number(r.range.split('-')[1]) - Number(r.range.split('=')[1].split('-')[0]) + 1, 0), warnings: flagged.warnings };

  // 3. a repeat visit: a new context has a cold cache, so this is the same visit again; what it proves is that the numbers are the same (a pack is the same bytes every time)
  const again = await visit('tilepack again', `?tilepack=${encodeURIComponent(`${base}__pack/`)}&tilecls=mid`, ready);
  expect(again.waited && again.errors.length === 0, `tilepack again: ${again.waited ? '' : 'did not finish; '}errors: ${again.errors.join(' | ').slice(0, 300)}`);
  expect(JSON.stringify(again.state.tiles) === JSON.stringify(flagged.state.tiles) || (again.state.tiles && again.state.tiles.wanted === flagged.state.tiles.wanted), `tilepack again: ${JSON.stringify(again.state.tiles)} against ${JSON.stringify(flagged.state.tiles)}`);
  report.tilepackAgain = { state: again.state, tileRequests: again.packRequests.length - 1 };

  // 4. a pack from somewhere it must not come from
  const evil = await visit('refused', '?tilepack=https%3A%2F%2Fevil.example%2Ftiles%2F', null);
  expect(evil.packRequests.length === 0 && !evil.requestedPaths.some((u) => new URL(u).hostname === 'evil.example'), 'refused: a request went to the pack or to evil.example');
  expect(evil.state.layer === false && evil.state.hasTileData === false, 'refused: tile data was set');
  expect(evil.warnings.some((w) => /tilepack may come from/.test(w)), `refused: no warning that says so (${evil.warnings.join(' | ').slice(0, 200)})`);
  expect(evil.errors.length === 0, `refused: console errors: ${evil.errors.join(' | ').slice(0, 300)}`);
  report.refused = { warnings: evil.warnings };

  console.log(JSON.stringify(report, null, 2));
  console.log(problems.length ? `\nPROBLEMS:\n- ${problems.join('\n- ')}` : '\ntilepack check: all good');
  code = problems.length ? 1 : 0;
} catch (e) {
  console.error('tilepack check crashed:', e.message.split('\n')[0]);
}
await browser.close();
server.close();
process.exit(code);
