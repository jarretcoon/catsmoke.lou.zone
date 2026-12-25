// Pop-in run: the loader gate's check (c), first half (loader-design.md section 4). Walks Lou along the Strip for a minute of game time in the check build
// and counts every object that appears inside the view within 200 m (src/popin.ts), grouped by where it comes from.
//
//   bun run build:check && node scripts/popin-run.mjs [--seconds=60] [--sprint] [--gpu] [--max=N] [--out=file.json] [--dist=dist-check]
//
// The game runs frozen on the check's fixed clock and random stream (as in scripts/check.mjs), the cat walks north from the spawn holding W (and Shift with --sprint),
// and the counter is sampled after every 1/60 s step. Prints a table; `--max=N` makes it exit 1 when more than N arrivals count (the CI job will give it 0 once the
// loader is core-first; today's monolith has arrivals of its own and the number is the baseline row). Check build only: it needs `window.__game.popin`.
// Not run by the PR check yet (a change to the check job waits for a yes).

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.wasm': 'application/wasm' };
const METRES_PER_MILE = 1609.344;

export function parseArgs(argv) {
  const get = (name) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const seconds = Number(get('seconds') ?? 60);
  const max = get('max');
  return {
    seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : 60,
    sprint: argv.includes('--sprint'),
    gpu: argv.includes('--gpu'),
    max: max === undefined ? null : Number(max),
    out: get('out') ?? null,
    dist: get('dist') ?? 'dist-check',
  };
}

/** The table the run prints: the totals, then the arrivals by source, then the first arrivals with their distances. */
export function renderReport(r, meta) {
  const miles = (meta.movedM / METRES_PER_MILE).toFixed(2);
  const lines = [];
  lines.push(`Pop-in run: ${meta.seconds} s of game time on foot${meta.sprint ? ' (sprinting)' : ''}, ${miles} mi walked, ${r.samples} samples, ${meta.renderer} renderer`);
  lines.push(`Arrivals inside the view within ${meta.radiusM} m: ${r.total}` + (Object.keys(r.excused).length ? ` (excused: ${Object.entries(r.excused).map(([k, v]) => `${v} ${k}`).join(', ')})` : ''));
  if (r.bySource.length) {
    lines.push('', '| source | arrivals |', '|---|---|');
    for (const s of r.bySource.slice(0, 20)) lines.push(`| ${s.source} | ${s.count} |`);
    if (r.bySource.length > 20) lines.push(`| ...${r.bySource.length - 20} more | ${r.bySource.slice(20).reduce((a, s) => a + s.count, 0)} |`);
  }
  if (r.byInfo?.length) {
    lines.push('', '| made of | arrivals |', '|---|---|');
    for (const s of r.byInfo) lines.push(`| ${s.info} | ${s.count} |`);
  }
  if (r.byDistance?.length) lines.push('', `By distance (nearest point): ${r.byDistance.map((b) => `${(b.upToM / METRES_PER_MILE).toFixed(3)} mi ${b.count}`).join(', ')}`);
  if (r.first.length) {
    lines.push('', 'First arrivals (sample, source, type, distance to the nearest point):');
    for (const e of r.first.slice(0, 10)) lines.push(`- ${e.sample}: ${e.source} (${e.type}: ${e.info}), ${(e.distance / METRES_PER_MILE).toFixed(3)} mi`);
  }
  return lines.join('\n');
}

function serve(site) {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(site, p);
    if (!file.startsWith(site)) return res.writeHead(403).end();
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(site, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const site = path.resolve(root, o.dist);
  if (!fs.existsSync(path.join(site, 'index.html'))) throw new Error(`${site} has no build: run \`bun run build:check\` first`);
  const { chromium } = await import('playwright');
  const { server, url } = await serve(site);
  const gpuArgs = o.gpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: [...gpuArgs, '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    // the check's fixed random stream and a frozen game loop (scripts/check.mjs), so a run repeats
    await page.addInitScript(() => {
      window.__freezeEarly = true;
      let a = 1;
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      window.__reseed = () => {};
    });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${url}?map=old&stats=0`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 500 });
    if (!(await page.evaluate(() => !!window.__game?.popin))) throw new Error('this build has no window.__game.popin: build it with `bun run build:check`');
    await page.click('#btn-new-game');
    await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
    await page.keyboard.press('Escape'); // the intro comic waits for a key
    await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
    await page.evaluate(() => window.__game.freeze());
    await page.evaluate(() => window.__game.resetSim());
    const result = await page.evaluate(
      async ({ seconds, sprint }) => {
        const g = window.__game;
        g.cam(0, 0.18, 6); // looking north (-z), down the Strip, from behind Lou
        g.advance(0.5); // settle: the world's own periodic jobs have run once, so the baseline is the street as it stands
        await g.popin.start();
        g.popin.sample();
        const p0 = g.catHolder.position.clone();
        // Lou spawns beside a pole of the Welcome sign's island: a short step to the left first, then north.
        g.keys.add('KeyA');
        for (let i = 0; i < 42; i++) {
          g.advance(1 / 60);
          g.popin.sample();
        }
        g.keys.delete('KeyA');
        g.keys.add('KeyW');
        if (sprint) g.keys.add('ShiftLeft');
        // A walker with no map: every half second, if he has moved less than a body length, turn the camera (and so the heading) to the next of a fixed list of angles; turn back once he is moving again.
        // Deterministic (fixed angles, the frozen clock), so a run repeats; it follows the Strip for the minute because the Strip runs north.
        const k = sprint ? 2 : 1;
        const angles = [0.6, -0.6, 1.3, -1.3, 0.3, -0.3];
        let turns = 0;
        let yaw = 0;
        let last = g.catHolder.position.clone();
        const steps = Math.round(seconds * 60);
        for (let i = 0; i < steps; i++) {
          g.advance(1 / 60);
          g.popin.sample();
          if (i % 30 === 29) {
            const pos = g.catHolder.position;
            const moved = Math.hypot(pos.x - last.x, pos.z - last.z);
            last = pos.clone();
            if (moved < 0.5 * k) {
              yaw = angles[turns++ % angles.length];
              g.cam(yaw, 0.18, 6);
            } else if (moved > 1.5 * k && yaw !== 0) {
              yaw = 0;
              g.cam(0, 0.18, 6);
            }
          }
        }
        g.keys.delete('KeyW');
        g.keys.delete('ShiftLeft');
        const p1 = g.catHolder.position;
        const gl = g.renderer.getContext();
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        return { report: g.popin.report(), movedM: Math.hypot(p1.x - p0.x, p1.z - p0.z), renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown' };
      },
      { seconds: o.seconds, sprint: o.sprint },
    );
    const meta = { seconds: o.seconds, sprint: o.sprint, movedM: result.movedM, radiusM: 200, renderer: o.gpu ? result.renderer : 'software' };
    console.log(renderReport(result.report, meta));
    if (errors.length) console.log(`\nConsole errors during the run: ${errors.length}\n${errors.slice(0, 5).join('\n')}`);
    if (o.out) fs.writeFileSync(o.out, JSON.stringify({ meta, ...result.report, errors }, null, 2));
    if (o.max !== null && result.report.total > o.max) {
      console.error(`\nFAIL: ${result.report.total} arrivals inside the view (limit ${o.max}).`);
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
