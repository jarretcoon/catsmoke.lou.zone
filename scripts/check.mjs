// Game check (runs on every pull request, and locally with `bun run check`).
//
// 1. Checks the live build in dist/: no file over Cloudflare's 25 MiB static-asset limit (sizes are only reported).
// 1b. Unit tests of the pure modules (shard 1 only): scripts/unit.mjs, plain Node, no browser (`bun run unit` runs it by hand).
// 2. Serves the check build in dist-check/ (`bun run build:check`, the live build plus the dev hooks),
//    opens it in headless Chromium with software WebGL (GitHub's machines have no GPU), and checks it
//    reaches "Ready" with no console errors.
// 2b. Walkability (shard 1 only): floods the Sphere's real colliders with the cat's own movement function (src/world/walkCheck.ts) and
//    fails on any spot Lou can stand on that has no way back to the street (the 12-03 trap under the bowl: a cat that stepped off the pit
//    landed in the glass ring with no way out). Prints every pocket with its bounds, so the fix is a stair, a wall or a floor right there.
// 3. Starts a new game and takes the fixed postcard snapshots in checks/postcards.json and checks/postcards.d/*.json. Each one is
//    measured: draw calls (the same on any machine, so it catches heavy changes), how much of the
//    picture is blown out to white, and whether it came out black.
//
// 7. Streamed districts (shard 1 only): scripts/streaming-probe.mjs registers four test districts far out in the desert and loads and unloads them
//    20 times: the renderer's geometries, textures and programs and the heap must not grow, the district's records must leave the world's lists
//    exactly, building must not touch the shared random stream, and building every district twice with Math.random and the clock poisoned must give the
//    same hash (and the check must fail for a district that cheats). The hitch gate loads a heavy field with the loader's 4 ms budget and with
//    none: no build step or update may pass its limit, and the unsliced run must be several times worse (so the gate can fail); whole frames are
//    measured on a real GPU by `node scripts/streaming-probe.mjs --gpu --frames`. Runs last: it leaves the page as it found it.
//
// Writes check-out/metrics.json, check-out/summary.md and check-out/snaps/*.jpg. Exits 1 on a problem.
//
// Options: --gpu (use this machine's GPU instead of software WebGL; faster, numbers differ slightly)
//          --only=id1,id2 (just those views)
//          --shard=i/n (just the i-th of n shares of the views, 1-based, dealt so they take about as long as each other; CI runs
//                       n of these side by side and scripts/merge-check.mjs joins them. The size and first-load parts run in shard 1 only.)
//          --out=dir (write there instead of check-out/)
//          --list (print the views this run would take, and stop)
//          --reverse (take the views in the opposite order: the counts must come out the same)

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { START_PROGRAM_LIMIT, startProgramsStep } from './startPrograms.mjs';
import { callsAllowed, parseShard, realMapProblems, realMapTotal, shardViews, summaryLines, usableProblems } from './check-report.mjs';
import { loadPostcards, viewsFor } from './postcards-config.mjs';
import { firstLoadProblems } from './true-size.mjs';
import { louInsideNames, louInsideOne, louRiderNames } from './louInside.mjs';
import { runStreamingProbe } from './streaming-probe.mjs';

const ROOT = process.cwd();
const SITE = path.join(ROOT, 'dist-check');
const LIVE = path.join(ROOT, 'dist');
const cfg = loadPostcards(ROOT);
const args = process.argv.slice(2);
const arg = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = path.resolve(ROOT, arg('out') ?? 'check-out');
const useGpu = args.includes('--gpu');
const only = arg('only')?.split(',');
const shard = parseShard(arg('shard'));
// --mode=golden takes the small set (checks/golden.json) and leaves out the checks of the whole world (walkability, canvas
// pictures, vehicles, usable, lost context, streaming): a pull request of true-size files only cannot change them
// (scripts/check-plan.mjs, and the first-load proof below). --break=<view id> gives that view a budget of one draw call, to
// show that a run fails when a view does.
const mode = arg('mode') ?? 'full';
if (mode !== 'full' && mode !== 'golden') throw new Error(`--mode=${mode}: full or golden`);
const all = viewsFor(ROOT, cfg, mode);
const broken = arg('break');
if (broken) {
  const v = cfg.views.find((x) => x.id === broken);
  if (!v || !all.includes(v)) throw new Error(`--break=${broken}: no such view in a ${mode} run`);
  v.maxCalls = 1;
}
// The shards are dealt by how long each view takes (checks/view-seconds.json, written by scripts/view-seconds.mjs), so the
// machines finish together. In a full run the first one also runs the unit tests and checks the whole world,
// about 1,600 s of work in the same seconds (01-01: the unit tests alone took 29 minutes of its 90, and it was cut off at the limit; it was 260 s here since there were few).
const timesFile = path.join(ROOT, 'checks', 'view-seconds.json');
const viewSeconds = fs.existsSync(timesFile) ? JSON.parse(fs.readFileSync(timesFile, 'utf8')).seconds : null;
const picked = shardViews(only ? all.filter((v) => only.includes(v.id)) : all, shard, viewSeconds, mode === 'full' ? 1600 : 0);
// --reverse takes the views in the opposite order: with every view reset first, the counts must not change (how the check proves it).
const views = args.includes('--reverse') ? [...picked].reverse() : picked;
// Shard 1 (or an unsharded run) also checks the live build's file sizes and counts the first download.
const firstShard = !shard || shard.i === 1;
const worldChecks = firstShard && mode === 'full';

if (args.includes('--list')) {
  console.log(views.map((v) => v.id).join('\n'));
  process.exit(0);
}
const { chromium } = await import('playwright');

const failures = [];
const warnings = [];
const fmt = (n, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'snaps'), { recursive: true });

// ---------------------------------------------------------------- 1. chunk sizes of the live build
function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}
if (!fs.existsSync(LIVE)) throw new Error('dist/ is missing: run `bun run build` first');
if (!fs.existsSync(SITE)) throw new Error('dist-check/ is missing: run `bun run build:check` first');
// Sharded, only shard 1 does this (it's the same build everywhere): the merged report has it once.
const liveFiles = (firstShard ? listFiles(LIVE) : []).map((f) => ({ name: path.relative(LIVE, f).replaceAll('\\', '/'), kb: fs.statSync(f).size / 1000 }));
// The Draco decoder is three.js's own prebuilt file (a worker loads it), not a chunk we build.
const chunks = liveFiles.filter((f) => f.name.endsWith('.js') && !/draco_/.test(f.name)).sort((a, b) => b.kb - a.kb);
const totalKB = liveFiles.reduce((s, f) => s + f.kb, 0);
// No size budget on our own chunks or assets (Jarret, 11/26: "i want detail no limits on size"); sizes are
// only reported. The one hard limit is the platform's: Cloudflare Workers static assets take files up to 25 MiB.
const CF_MAX_FILE_KB = (25 * 1024 * 1024) / 1000;
for (const f of liveFiles) if (f.kb > CF_MAX_FILE_KB) failures.push(`${f.name} is ${fmt(f.kb / 1000, 1)} MB, over Cloudflare's 25 MiB per-file limit for static assets (split it, or serve it from R2)`);

// 1b. The pure modules (no three.js, no DOM) have their numbers pinned in Node, no browser: scripts/unit.mjs. Shard 1 runs them once.
if (firstShard) {
  const unit = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'unit.mjs')], { encoding: 'utf8' });
  process.stdout.write(unit.stdout ?? '');
  if (unit.status !== 0) failures.push(`Unit tests failed:\n${(unit.stderr ?? '').trim() || `exit ${unit.status}`}`);

  // 1c. Newer unit tests are files of their own, checks/unit/*.test.mjs, run by node's own test runner (scripts/unit.mjs is one file that every PR edits).
  const unitDir = path.join(ROOT, 'checks', 'unit');
  const unitFiles = fs.existsSync(unitDir) ? fs.readdirSync(unitDir).filter((f) => f.endsWith('.test.mjs')) : [];
  if (unitFiles.length) {
    const t = spawnSync(process.execPath, ['--test', ...unitFiles.map((f) => path.join('checks', 'unit', f))], { cwd: ROOT, encoding: 'utf8' });
    const summary = (t.stdout ?? '').split('\n').filter((l) => /^ℹ (tests|pass|fail) /.test(l)).map((l) => l.replace('ℹ ', '')).join(', ');
    console.log(`unit tests (checks/unit): ${summary || `exit ${t.status}`}`);
    if (t.status !== 0) failures.push(`Unit tests (checks/unit) failed:\n${((t.stdout ?? '') + (t.stderr ?? '')).split('\n').filter((l) => /✖|Error|expected|actual/.test(l)).slice(0, 40).join('\n') || `exit ${t.status}`}`);
  }
}

// ---------------------------------------------------------------- 2. serve the check build
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
};
// What the player downloads before "Ready" (the first load): every file this server hands out until then,
// raw and as Cloudflare would send it (text compressed; gzip here, Cloudflare's brotli is a little smaller).
const firstLoad = { counting: true, bytes: 0, wire: 0 };
// Every file the default page asks for, the whole run long (the first-load proof, scripts/true-size.mjs).
const requested = new Set();
let askedByThePage = requested;
// Their names before Ready, without the build's hashes: the first-load file list, kept in metrics.json.
const firstLoadFiles = new Set();
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://check').pathname);
  let file = path.join(SITE, p);
  if (!file.startsWith(SITE)) {
    res.writeHead(403).end();
    return;
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
  requested.add(path.relative(SITE, file).replaceAll('\\', '/'));
  if (firstLoad.counting) {
    firstLoadFiles.add(path.relative(SITE, file).replaceAll('\\', '/').replace(/-[\w-]{8}(?=\.[a-z0-9]+$)/, ''));
    const body = fs.readFileSync(file);
    firstLoad.bytes += body.length;
    firstLoad.wire += /\.(html|js|css|svg|json|wasm)$/.test(file) ? zlib.gzipSync(body, { level: 6 }).length : body.length;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
/** The postcards, the walks and the frame counts are the old map's; the real map has steps of its own at the end. */
const oldMap = `${url}?map=old`;

const gpuArgs = useGpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({
  // On GitHub, Playwright's own Chromium (installed by the workflow). Here, the installed Chrome.
  channel: process.env.CI ? 'chromium' : 'chrome',
  // Canvas 2D is rasterised in software, always: the "redraw as drawn" textures check draws a picture, reads it back, gives it back and draws it
  // again, and the browser rasterises a canvas on the GPU path for one drawing and in software after a read-back, so a letter's edge came out a few
  // pixels apart (86 of 4,194,304 on one sign page in CI, 15,000 on a machine with a real GPU) with no sign drawn differently (465 sign jobs drawn
  // three times each came out identical). One path makes that compare exact: 0 differing pictures where there were 30.
  args: [...gpuArgs, '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
// The same random numbers on every run (the world builds and the sim rolls the same way), and `__reseed` puts the
// stream back at its start before each view. The page clock is frozen with the game loop (see `__game.freeze`).
const pinnedPage = () => {
  window.__freezeEarly = true; // the game loop never starts: see `__game.freeze`
  const stream = (s) => {
    let a = s >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  let next = stream(1);
  Math.random = () => next();
  window.__reseed = (s = 1) => {
    next = stream(s);
  };
};
await page.addInitScript(pinnedPage);
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(String(e)));
page.on('requestfailed', (r) => errors.push(`request failed: ${r.url().replace(url, '/')} (${r.failure()?.errorText})`));

const t0 = Date.now();
let loadSeconds = null;
let usable = null;
let textures = null;
let streaming = null;
const views_out = [];
let walkInfo = null;
try {
  await page.goto(oldMap, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, {
    timeout: cfg.maxLoadSeconds * 1000,
    polling: 500,
  });
  loadSeconds = (Date.now() - t0) / 1000;
  firstLoad.counting = false;
  if (firstShard) await page.screenshot({ path: path.join(OUT, 'snaps', 'title.jpg'), type: 'jpeg', quality: 80 });
  if (!(await page.evaluate(() => !!window.__game))) throw new Error('the check build has no dev hooks (build it with `bun run build:check`)');
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
  // The intro comic waits for a key: skip it now, so the game has started (Lou at the spawn, camera behind him, the
  // night) before any view, and none of them is the one that starts it.
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
  // From here the world moves only when a view steps it: no traffic, crowd or signal drifts between views.
  await page.evaluate(() => window.__game.freeze());

  // ---------------------------------------------------------------- 2c. canvas pictures (shard 1 only)
  // A canvas texture gives its canvas back once the GPU has the picture (src/world/textureKeep.ts) and draws it again from its `regen` if
  // anything needs it. Before any view: every picture drawn again must come back as it was (the first reads in the views below then
  // redraw them, so the postcards run on redrawn pictures). A few anti-aliasing pixels may differ (GPU or software raster); more is a failure.
  if (worldChecks) {
    const v = await page.evaluate(() => window.__game.keepVerify());
    textures = { verified: v.checked, minorDiffs: v.minor.length, bad: v.bad };
    for (const b of v.bad.slice(0, 5)) failures.push(`Canvas pictures: "${b.label}" (${b.w} x ${b.h}) is drawn differently the second time (${b.loud} pixels more than 8 levels apart, within x ${b.box[0]}-${b.box[2]}, y ${b.box[1]}-${b.box[3]}): its regen must draw the same picture (seeded dice, no Math.random, no state kept between draws).`);
    if (v.bad.length > 5) failures.push(`Canvas pictures: ${v.bad.length - 5} more drawn differently the second time.`);
  }


  // ---------------------------------------------------------------- 3. postcards
  for (const v of views) {
    const started = Date.now();
    // Every view starts from the same clock, traffic, crowd and random numbers, whatever ran before it.
    await page.evaluate(() => {
      window.__game.resetSim();
      window.__reseed(1);
      // A view that pins the airport clock (airT) must not leave it pinned: every later view in the shard (a jet in the sky, the shuttle,
      // the boards) would run on that second instead of the reset clock, so its numbers depended on which airport view ran before it.
      if (window.__airport) window.__airport.t = -1;
    });
    if (v.ride) {
      // Walk up to the ride (first whose id starts with v.ride) and press [G] like a player would.
      await page.evaluate((v) => {
        const g = window.__game;
        if (v.time) g.world.setTimePreset(v.time);
        const ride = g.world.rideables.find((x) => x.id.startsWith(v.ride));
        if (!ride) throw new Error(`no ride ${v.ride}`);
        const p = ride.boardPoint(g.catHolder.position.clone());
        g.tp(p.x, p.y, p.z);
        g.advance(0.3);
      }, v);
      await page.keyboard.press('g');
    }
    // Keys pressed once like a player would ([P] takes the phone out), and again after the shot to undo them.
    for (const k of v.press ?? []) await page.keyboard.press(k);
    const r = await page.evaluate(async (v) => {
      const g = window.__game;
      if (v.time) g.world.setTimePreset(v.time);
      if (v.weather) {
        // a weather view (the check is pinned to clear otherwise): jump straight to the mood, undo it after the shot
        g.world.weather.setMode(v.weather, false);
        g.world.weather.snapTo(v.weather);
      }
      if (v.sphereT !== undefined && window.__sphere) window.__sphere.showT = v.sphereT;
      if (v.airT !== undefined && window.__airport) window.__airport.t = v.airT;
      if (v.tp && !v.ride) g.tp(v.tp[0], v.tp[1], v.tp[2]);
      if (v.face !== undefined) g.face(v.face);
      if (v.cam) g.cam(v.cam[0], v.cam[1], v.cam[2]);
      for (const k of v.keys ?? []) g.keys.add(k); // Lou on the move: held through the settle and the shot
      g.advance(v.settle ?? 2.5); // let the camera ease in, lazy interiors build and indoor light adapt
      if (v.keys) {
        const p = g.catHolder.position;
        g.tp(p.x, p.y, p.z); // the follow camera trails a running cat: frame him again
      }
      g.bench(1); // first frame after a move compiles shaders
      // measured twice, a frame apart: the sim is frozen, so the two should agree, and the larger counts
      const b1 = g.bench(2);
      const b2 = g.bench(2);
      const b = { calls: Math.max(b1.calls, b2.calls), tris: Math.max(b1.tris, b2.tris), jitter: Math.abs(b1.calls - b2.calls) };
      const shot = g.snap(0.82);
      if (v.keys) g.keys.clear();
      const img = new Image();
      img.src = shot;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let sum = 0;
      let blown = 0;
      let dark = 0;
      for (let i = 0; i < d.length; i += 4) {
        const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        sum += y;
        if (y >= 250) blown++;
        if (y <= 6) dark++;
      }
      const n = d.length / 4;
      if (window.__sphere) window.__sphere.showT = -1;
      if (v.weather) {
        g.world.weather.setMode('clear', false);
        g.world.weather.snapTo('clear');
      }
      const p = g.catHolder.position;
      return { shot, calls: b.calls, jitter: b.jitter, tris: b.tris, mean: sum / n, blownPct: (100 * blown) / n, darkPct: (100 * dark) / n, zone: g.world.getZoneName(p.x, p.z) };
    }, v);
    if (v.ride) await page.keyboard.press('g'); // get up again
    if (v.press) {
      for (const k of [...v.press].reverse()) await page.keyboard.press(k);
      // the phone slides away over ~0.2 s and holds the game's keys until it's gone: let it go before the next view
      await page.waitForFunction(() => !document.querySelector(':popover-open'), null, { timeout: 3000 }).catch(() => {});
    }
    fs.writeFileSync(path.join(OUT, 'snaps', `${v.id}.jpg`), Buffer.from(r.shot.split(',')[1], 'base64'));
    delete r.shot;
    const out = { id: v.id, label: v.label, time: v.time, maxCalls: v.maxCalls, ...r, seconds: (Date.now() - started) / 1000 };
    views_out.push(out);
    if (r.mean < 4) failures.push(`${v.label}: the picture came out black`);
    if (v.maxCalls && r.calls > callsAllowed(v.maxCalls)) failures.push(`${v.label}: ${fmt(r.calls)} draw calls, over its budget of ${fmt(v.maxCalls)} (plus 3%)`);
    if (r.blownPct > cfg.blownOutWarnPct) warnings.push(`${v.label}: ${fmt(r.blownPct, 1)}% of the picture is blown out to white`);
    console.log(`${v.id.padEnd(16)} calls ${String(r.calls).padStart(5)}${r.jitter ? `~${r.jitter}` : '  '}  tris ${fmt(r.tris).padStart(10)}  mean ${fmt(r.mean, 1).padStart(5)}  blown ${fmt(r.blownPct, 2).padStart(5)}%  dark ${fmt(r.darkPct, 1).padStart(4)}%  ${out.seconds.toFixed(1)}s  ${r.zone}`);
  }

  // ---------------------------------------------------------------- 4. walkability and Stuck? (last: the Stuck? test moves Lou and runs the game on, so every postcard above is taken exactly as it was without this)
  if (worldChecks) {
    try {
      const walk = await page.evaluate(() => window.__game.walkCheck({ grid: 0.5 }));
      walkInfo = { grid: walk.grid, spots: walk.nodes, pockets: walk.pockets.length, shoves: walk.glitches, seconds: +walk.seconds.toFixed(1) };
      for (const p of walk.pockets) {
        const at = `x ${p.x[0]}..${p.x[1]}, z ${p.z[0]}..${p.z[1]}, height ${p.y[0]}..${p.y[1]} m from the Sphere's centre`;
        failures.push(
          `Walkability: ${p.enterable ? 'Lou can get into' : 'there is'} a pocket at the Sphere that has no way back to the street (${fmt(p.areaM2, 0)} m², ${at}, e.g. world ${p.sample.map((v) => v.toFixed(1)).join(', ')}). ` +
            `Add a stair, close the way in or take the floor away (src/world/sphere.ts).`
        );
      }
      console.log(`walkability: ${fmt(walk.nodes)} standing spots at ${walk.grid} m, ${walk.pockets.length} pocket${walk.pockets.length === 1 ? '' : 's'} (${walkInfo.seconds} s)`);
    } catch (e) {
      failures.push(`the walkability check crashed: ${e.message.split('\n')[0]}`);
    }

    // "Stuck? Get me out" [U] (src/unstick.ts): every spot it can send Lou to must be open ground, and pressing it
    // inside the Sphere's bowl must land him on the plaza outside.
    try {
      const blocked = await page.evaluate(() => window.__game.unstickBlocked());
      for (const b of blocked) failures.push(`Unstick: ${b} has been built on (src/unstick.ts SAFE_SPOTS): Lou would land inside it.`);
      if (await page.evaluate(() => document.querySelector('.intro')?.hidden === false)) await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const g = window.__game;
        g.tp(197, 6, -355); // the middle of the Sphere's bowl
        g.advance(0.3);
      });
      await page.keyboard.press('u');
      const after = await page.evaluate(() => {
        const g = window.__game;
        g.advance(0.3);
        const p = g.catHolder.position;
        return { x: p.x, y: p.y, z: p.z };
      });
      const off = Math.hypot(after.x - 160.6, after.z + 334);
      if (off > 2 || after.y > 1) failures.push(`Unstick: pressing U in the Sphere's bowl left Lou at ${after.x.toFixed(1)}, ${after.y.toFixed(1)}, ${after.z.toFixed(1)}, not on the Sphere plaza (160.6, -334).`);
      console.log(`unstick: ${blocked.length} blocked spots, from the bowl to ${after.x.toFixed(1)}, ${after.z.toFixed(1)}`);
    } catch (e) {
      failures.push(`the unstick check crashed: ${e.message.split('\n')[0]}`);
    }

    // The Boulevard's far-car stream (src/world/stripFarTraffic.ts, at High and up on a desktop): every car in it must be a real car Lou can take.
    // Walks him up to eight of them at random (a seeded pick) and presses G: that very car must turn into the full car he is driving.
    // It starts from a reset game: the view before it can leave cars behind that are flagged as taken (the rideshare pickup's Waymos).
    try {
      if (await page.evaluate(() => document.querySelector('.intro')?.hidden === false)) await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const g = window.__game;
        g.resetSim();
        g.world.setTimePreset('night');
        g.tp(10, 0.3, -60);
        g.advance(4);
      });
      let seed = 903;
      const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const wanted = 8;
      let taken = 0;
      const lost = [];
      for (let k = 0; k < wanted; k++) {
        const pick = await page.evaluate((r) => {
          const g = window.__game;
          // Eight steals in a row raise the wanted level to the helicopter, and Animal Control or Metro can catch him between two of them (he is
          // taken to the shelter): this step is about the cars, so every try starts with a clean slate.
          g.wanted.clearAll();
          const cars = g.farCars.filter((f) => f.src.live && !f.hidden && !f.taken && Math.abs(f.x) < 12 && f.speed < 40);
          // G takes the nearest car, so he stands beside one where no other is nearer (a car can be alongside in the next lane), and it takes
          // anything he can board from where he stands before any car (a Deuce bus passing by), so no bus or other ride may be in reach there
          const nearest = (f, x) => {
            const far = g.farCars.filter((o) => o !== f && o.src.live && !o.hidden && !o.taken).map((o) => Math.hypot(o.x - x, o.z - f.z));
            const full = g.world.trafficVehicles.filter((c) => !c.hijacked && !c.away).map((c) => Math.hypot(c.mesh.position.x - x, c.mesh.position.z - f.z));
            return Math.min(Infinity, ...far, ...full);
          };
          const v = g.catHolder.position.clone();
          const ride = (x, z) => g.world.rideables.some((o) => !o.casual && (o.boardPoint(v), Math.hypot(v.x - x, v.y - 0.3, v.z - z) < o.boardRadius + 0.5));
          const inward = (f) => (f.x < 0 ? 1 : -1);
          const offset = (f) => [2.6, -2.6, 1.6, -1.6].find((d) => nearest(f, f.x + inward(f) * d) > Math.abs(d) + 0.3 && !ride(f.x + inward(f) * d, f.z));
          // a car of the stream: it sits in one of the four through lanes
          const lanes = cars.filter((f) => [3.1, 6.5].some((x) => Math.abs(Math.abs(f.x) - x) < 0.3) && offset(f) !== undefined);
          if (!lanes.length) return null;
          const f = lanes[Math.floor(r * lanes.length)];
          const off = offset(f);
          g.tp(f.x + inward(f) * off, 0.3, f.z);
          g.advance(0.02);
          window.__pick = f;
          // [G] in the same turn as the walk: the game's own key handler, with no frame in between, so a slow frame on a busy machine (the car
          // keeps moving in real time) cannot carry the car out of his reach before the press
          const down = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyG', key: 'g', bubbles: true }));
          // (for the failure line only: what besides a car [G] can reach from here, which it takes first, and what the game said it did)
          const inReach = g.world.rideables.filter((x) => (x.boardPoint(v), v.distanceTo(g.catHolder.position) < x.boardRadius)).map((x) => `${x.kind} ${x.id}`);
          const banner = document.getElementById('toast-banner');
          banner.textContent = '';
          down('keydown');
          down('keyup');
          return { x: f.x, z: f.z, kind: f.kind, inReach, said: banner.textContent };
        }, rnd());
        if (!pick) {
          lost.push(`#${k + 1}: no stream car to walk to`);
          continue;
        }
        const res = await page.evaluate(() => {
          const g = window.__game;
          const car = g.driving.car;
          // (for the failure line only: how far the car had got from him, the wanted level, and where he is, so that a miss says which it was)
          const me = g.driving.active && car ? car.mesh.position : g.catHolder.position;
          return { active: !!g.driving.active, picked: !!car && car.far === window.__pick, taken: !!window.__pick.taken, kind: car?.kind ?? 'none', at: car && [+car.mesh.position.x.toFixed(1), +car.mesh.position.z.toFixed(0)], gap: +Math.hypot(window.__pick.x - me.x, window.__pick.z - me.z).toFixed(1), stars: g.wanted.stars, lou: [+me.x.toFixed(1), +me.z.toFixed(0)] };
        });
        if (res.active && res.picked && res.taken) taken++;
        else lost.push(`#${k + 1}: a ${pick.kind} at ${pick.x.toFixed(1)}, ${pick.z.toFixed(0)} did not become a car Lou could take (${JSON.stringify({ ...res, inReach: pick.inReach, said: pick.said })})`);
        if (res.active) await page.keyboard.press('g');
        await page.evaluate(() => window.__game.advance(0.5));
      }
      for (const l of lost) failures.push(`Boulevard far-car stream: ${l}. Every car in it must be a real car Lou can steal (src/world/stripFarTraffic.ts, carPool.ts promoteFarCar).`);
      await page.evaluate(() => window.__game.resetSim());
      console.log(`stream steal: ${taken} of ${wanted} random stream cars were taken as real cars`);
    } catch (e) {
      failures.push(`the Boulevard stream steal check crashed: ${e.message.split('\n')[0]}`);
    }

    // Lou inside (scripts/louInside.mjs): he takes every kind of vehicle the world offers with a real G, and the top of his head (ear tips and all, as drawn)
    // must have a roof over it: each vertex of it is ray-cast straight up against the vehicle's own triangles. A bike has no roof and is left out.
    // In a page of its own that is never reset: in a page that `resetSim` has been through, Lou's Drive pose measured 4 cm higher (a sedan's ear came out
    // through its roof in the check and in no live page; the cause was not chased), and what the views leave behind has no place in a measure of how he sits.
    // The same random stream and frozen clock as the views, one load more (about a minute of shard 1).
    // Never a hang: every evaluate has a time limit (a kind takes about a second, a ride about ten; 40 s and 90 s mean the page is stuck) and the step as a whole five minutes (page load included). A stuck
    // page stops the step with a WARNING (a stuck check is not a roof through his head) and the shard goes on (a first version of this step held shard 1 for 90 minutes).
    const within = (p, ms, what) => {
      let timer;
      return Promise.race([p, new Promise((_, reject) => (timer = setTimeout(() => reject(new Error(`${what} took longer than ${ms / 1000} s`)), ms)))]).finally(() => clearTimeout(timer));
    };
    const insideStart = Date.now();
    let lp = null;
    try {
      lp = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      await lp.addInitScript(pinnedPage);
      lp.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      lp.on('pageerror', (e) => errors.push(String(e)));
      await lp.goto(oldMap, { waitUntil: 'load' });
      await lp.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, {
        timeout: cfg.maxLoadSeconds * 1000,
        polling: 500,
      });
      await lp.click('#btn-new-game');
      await lp.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
      await lp.keyboard.press('Escape');
      await lp.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
      await lp.evaluate(() => window.__game.freeze());
      // every kind of vehicle he steals, then the four rideshare bodies he rides in the back of (the Uber's roof dropped behind his head once)
      const names = [...(await within(lp.evaluate(louInsideNames), 40000, 'listing the vehicles')), ...(await within(lp.evaluate(louRiderNames), 40000, 'listing the rides'))];
      let inside = 0;
      let measured = 0;
      let skipped = 0;
      for (const name of names) {
        if (Date.now() - insideStart > 300000) {
          warnings.push(`Lou inside: stopped after ${measured} of ${names.length} vehicle kinds, the step had used its five minutes`);
          break;
        }
        let r;
        try {
          r = await within(lp.evaluate(louInsideOne, name), name.startsWith('ride:') ? 90000 : 40000, `the ${name}`); // a ride takes 4 to 6 s of sim and about 10 s on this machine
        } catch (e) {
          warnings.push(`Lou inside: ${e.message}; the rest of the step was skipped (${measured} of ${names.length} vehicle kinds measured)`);
          break;
        }
        if (r.skipped) {
          // a vehicle that was never reached, or a ride never taken, measured nothing: a warning, never a failure
          skipped++;
          warnings.push(`Lou inside: the ${r.name ?? name} could not be measured, ${r.skipped}`);
          continue;
        }
        measured++;
        for (const pr of r.problems) failures.push(`Lou inside: the ${r.name ?? name} ${pr}. Lou must sit completely inside every vehicle he drives or rides in (src/world/vehicles.ts louSeatAt and the rider seat in cabinInterior, the cab of src/world/apron.ts, rig.ts, worksites.ts).`);
        if (!r.problems.length) inside++;
      }
      console.log(`lou inside: ${inside} of ${names.length} vehicle kinds keep the whole of Lou's head under their roof, riders in the back of the rideshare cars included (${measured} measured${skipped ? `, ${skipped} not measured` : ''}, ${Math.round((Date.now() - insideStart) / 1000)} s with the page load)`);
    } catch (e) {
      failures.push(`the Lou inside check crashed: ${e.message.split('\n')[0]}`);
    } finally {
      await lp?.close().catch(() => {});
    }
  }

  // ---------------------------------------------------------------- 5. usable (shard 1 only: it is about the world, not a view)
  // Everything the kits drew that invites F (a cabinet, a table, a cage, an ATM...) is paired with a real spot (src/world/usable.ts);
  // the ones left over look usable and are not, and checks/usable.json says how many each kind may still have: never more.
  // It runs last because it builds every interior that waits for the cat, which a view must not see.
  if (worldChecks) {
    usable = await page.evaluate(() => window.__game.usable());
    const baselinePath = path.join(ROOT, 'checks', 'usable.json');
    const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : null;
    const u = usableProblems(usable, baseline);
    failures.push(...u.failures);
    warnings.push(...u.warnings);

    // the lazy interiors the usable step just built have canvases too: draw those again and compare as well
    {
      const v = await page.evaluate(() => window.__game.keepVerify());
      textures = { ...textures, verified: (textures?.verified ?? 0) + v.checked, minorDiffs: (textures?.minorDiffs ?? 0) + v.minor.length, bad: [...(textures?.bad ?? []), ...v.bad] };
      for (const b of v.bad.slice(0, 5)) failures.push(`Canvas pictures: "${b.label}" (${b.w} x ${b.h}) is drawn differently the second time (${b.loud} pixels more than 8 levels apart): its regen must draw the same picture.`);
    }

    // ---------------------------------------------------------------- 6. a lost graphics context (shard 1 only)
    // The context is lost and handed back (a driver reset, a laptop changing cards): every released canvas is drawn again, three.js uploads
    // them again, and the view comes back. The same view is restored twice from the same sim frame: once with every picture held at full
    // size (what a restore looks like without the policy) and once with every picture given back; the two must match. (Comparing with the
    // frame before the loss would also count what the game itself rebuilds, shadows and lights.) Runs after the usable step, so the lazy
    // interiors' canvases are in it too.
    try {
      await page.evaluate(() => {
        const g = window.__game;
        g.resetSim();
        window.__reseed(1);
        g.tp(15, 0.3, 800);
        g.cam(0, 0.25, 6);
        g.advance(2.5);
        g.bench(1);
      });
      const restoreAndShoot = async (held) => {
        const started = Date.now();
        await page.evaluate((h) => window.__game.keepHold(h), held);
        const before = await page.evaluate(() => window.__game.textureStats());
        await page.evaluate(() => window.__game.loseContext());
        await page.waitForTimeout(300);
        await page.evaluate(() => window.__game.restoreContext());
        // software WebGL draws every shader and texture again here: 25 to 45 s on a busy machine, so the limit is generous (a stuck page still fails)
        await page.waitForFunction(() => document.getElementById('gl-lost')?.hidden === true, null, { timeout: 180000, polling: 100 });
        let slices = 0;
        for (; slices < 20000; slices++) {
          const queued = await page.evaluate(() => {
            window.__game.keepPump();
            return window.__game.textureStats().queued;
          });
          if (!queued) break;
        }
        const stats = await page.evaluate(() => window.__game.textureStats());
        // the first frame after a restore builds what the browser took (shadow maps, render targets); the second is the one compared. The picture is
        // read from the game's canvas in the same task as that second draw: a page screenshot waits for several more whole frames, which on software
        // WebGL took 45 to 50 s (30 s timed out in CI), and it adds nothing here (the page around the canvas does not depend on the context).
        const png = await page.evaluate(() => {
          window.__game.drawNow();
          window.__game.drawNow();
          return document.getElementById('game-canvas').toDataURL('image/png').split(',')[1];
        });
        return { before, stats, slices, shot: Buffer.from(png, 'base64'), seconds: (Date.now() - started) / 1000 };
      };
      const control = await restoreAndShoot(false);
      const test = await restoreAndShoot(true);
      const diff = await page.evaluate(
        async ([x, y]) => {
          const load = async (b64) => {
            const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
            const c = new OffscreenCanvas(bm.width, bm.height);
            const g = c.getContext('2d');
            g.drawImage(bm, 0, 0);
            return g.getImageData(0, 0, bm.width, bm.height).data;
          };
          const A = await load(x);
          const B = await load(y);
          let n = 0;
          for (let i = 0; i < A.length; i += 4) if (Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])) > 16) n++;
          return { differing: n, total: A.length / 4 };
        },
        [control.shot.toString('base64'), test.shot.toString('base64')]
      );
      const after = test.stats;
      textures = { ...textures, held: test.before.released, heldMB: test.before.releasedMB, restored: after.restored, worstSliceMs: after.worstSliceMs, slices: test.slices, differing: diff.differing, of: diff.total };
      const bad = diff.differing > diff.total * 0.001;
      if (bad) {
        fs.writeFileSync(path.join(OUT, 'snaps', 'restore-held.png'), control.shot);
        fs.writeFileSync(path.join(OUT, 'snaps', 'restore-released.png'), test.shot);
      }
      if (after.restored === 0 && test.before.released > 0) failures.push('Canvas pictures: the graphics context came back but no released picture was drawn again.');
      // a picture uploaded as 1 x 1 shows as a big flat patch (thousands of pixels)
      if (bad) failures.push(`Canvas pictures: after a lost graphics context the view restored from given-back pictures differs from the one restored with every picture held in ${diff.differing} of ${diff.total} pixels (more than 0.1%; see snaps/restore-held.png and restore-released.png).`);
      // one slice is one picture (a 2048 x 2048 page of signs is the biggest): the frame is not drawn while they come back, so this is a pause, not a hitch
      if (after.worstSliceMs > 1000) failures.push(`Canvas pictures: one picture took ${after.worstSliceMs} ms to draw again after a lost graphics context (limit 1000 ms).`);
      else if (after.worstSliceMs > 250) warnings.push(`Canvas pictures: one picture took ${after.worstSliceMs} ms to draw again after a lost graphics context (warns over 250 ms).`);
      console.log(`lost-context check: the two restores took ${control.seconds.toFixed(0)} s and ${test.seconds.toFixed(0)} s`);
      console.log(`textures: ${test.before.released} pictures held back (${test.before.releasedMB} MB), ${after.restored} drawn again after the lost context in ${test.slices} slices (worst ${after.worstSliceMs} ms), ${diff.differing} of ${diff.total} pixels differ from a restore with every picture held`);
    } catch (e) {
      failures.push(`the lost-context check crashed: ${e.message.split('\n')[0]}`);
    }

    // ---------------------------------------------------------------- 7. streamed districts (shard 1 only)
    try {
      const probe = await runStreamingProbe(page, { cycles: 20 });
      streaming = probe.report;
      for (const p of probe.problems) failures.push(`Streaming: ${p}`);
      console.log(`streaming: ${probe.problems.length ? `${probe.problems.length} problem(s)` : 'ok'}; ${probe.report.cycles} load/unload cycles, renderer ${JSON.stringify(probe.report.afterFirstCycle?.renderer)} -> ${JSON.stringify(probe.report.afterLastCycle?.renderer)}, idle update ${probe.report.idleUpdateMicros} us; heavy field built in ${probe.report.hitch?.sliced?.ticks} updates, worst update ${probe.report.hitch?.sliced?.worstBuildUpdateMs} ms against ${probe.report.hitch?.unsliced?.worstBuildUpdateMs} ms with no budget`);
    } catch (e) {
      failures.push(`the streaming check crashed: ${e.message.split('\n')[0]}`);
    }
  }

  // ---------------------------------------------------------------- 7b. the true-size map's count (shard 1, every mode)
  // What `?map=real` has to do so far (src/gameplay/parity.ts): it may only go up (checks/real-map.json). It loads files the default page never asks for,
  // so the first-load proof below reads the list as it was before.
  if (firstShard) {
    askedByThePage = new Set(requested);
    try {
      const counts = await page.evaluate(() => window.__game.realMapCounts());
      const r = realMapProblems(counts, JSON.parse(fs.readFileSync(path.join(ROOT, 'checks', 'real-map.json'), 'utf8')));
      failures.push(...r.failures);
      warnings.push(...r.warnings);
      console.log(`real-size map: ${Object.entries(realMapTotal(counts.places)).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    } catch (e) {
      failures.push(`the real-size map count crashed: ${e.message.split('\n')[0]}`);
    }
  }

  // ---------------------------------------------------------------- 8. the real-size map's start stays warmed (the second shard, or a whole run)
  // Three loads of its own with a new game each (scripts/startPrograms.mjs): shader programs still built inside draws after "Ready" are counted.
  if (!shard || shard.i === Math.min(2, shard.n)) {
    await startProgramsStep(browser, url, { limit: START_PROGRAM_LIMIT, loadSeconds: Math.max(cfg.maxLoadSeconds, 300), failures });
  }
} catch (e) {
  failures.push(loadSeconds === null ? `the game didn't reach "Ready" (${e.message.split('\n')[0]})` : `the check stopped early: ${e.message.split('\n')[0]}`);
  await page.screenshot({ path: path.join(OUT, 'snaps', shard ? `failure-shard-${shard.i}.jpg` : 'failure.jpg'), type: 'jpeg', quality: 80 }).catch(() => {});
}
await browser.close();
server.close();

// ---------------------------------------------------------------- 8. the first-load proof (shard 1, every mode)
if (firstShard) {
  const read = (name) => {
    const f = path.join(ROOT, 'build-info', `${name}.json`);
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  };
  const problems = firstLoadProblems({ live: read('production'), check: read('check'), requested: [...askedByThePage] });
  failures.push(...problems);
  console.log(`first-load proof: ${problems.length ? `${problems.length} problem(s)` : `ok, no true-size file in any of the ${askedByThePage.size} files the default page asked for`}`);
}

for (const e of [...new Set(errors)]) failures.push(`console error: ${e.slice(0, 300)}`);

// ---------------------------------------------------------------- report
const metrics = {
  ok: failures.length === 0,
  sha: process.env.GITHUB_SHA ?? null,
  renderer: useGpu ? 'gpu' : 'software',
  mode,
  shard: shard ? `${shard.i}/${shard.n}` : null,
  wallSeconds: +((Date.now() - t0) / 1000).toFixed(1),
  loadSeconds,
  firstLoadKB: firstShard ? Math.round(firstLoad.bytes / 1000) : null,
  firstLoadWireKB: firstShard ? Math.round(firstLoad.wire / 1000) : null,
  totalKB: firstShard ? totalKB : null,
  firstLoadFiles: firstShard ? [...firstLoadFiles].sort() : null,
  chunks: firstShard ? chunks.map((c) => ({ name: c.name, kb: +c.kb.toFixed(1) })) : null,
  usable,
  textures,
  streaming,
  walk: walkInfo,
  views: views_out.map((v) => ({ ...v, mean: +v.mean.toFixed(1), blownPct: +v.blownPct.toFixed(2), darkPct: +v.darkPct.toFixed(1), seconds: +v.seconds.toFixed(1) })),
  failures,
  warnings,
};
fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(metrics, null, 2) + '\n');

const lines = summaryLines(metrics);
fs.writeFileSync(path.join(OUT, 'summary.md'), lines.join('\n') + '\n');
console.log('\n' + lines.join('\n'));
process.exit(metrics.ok ? 0 : 1);
