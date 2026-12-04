// The Sphere lab runner: loads the check build with `?sphere=lab` (the true-size Sphere on its own: src/world/sphere/lab.ts), takes the
// views in checks/sphere-lab.json and reports draw calls, triangles and any console error. Also the base of tools/sphere-likeness.mjs.
//
//   bun run build:check && node scripts/sphere-lab.mjs [--views=checks/sphere-lab.json] [--out=lab-out] [--only=id,id] [--gpu]
//
// A view: { id, time: day | sunset | night, at: [x, y, z], look: [x, y, z], fov, show?, maxCalls? } where at/look are FEET from the dome's centre on the
// plaza (x east, y up, z south), and fov is the vertical field of view in degrees. The lab is not a postcard of the main Game check: it
// has its own page load, so the main check's numbers never include it.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FT = 0.3048;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.wasm': 'application/wasm' };

/** Serve dist-check, open the lab, start a new game and freeze the loop. Returns { page, browser, close, errors, view }. */
export async function openLab({ gpu = false, root = process.cwd(), width = 1280, height = 720 } = {}) {
  const SITE = path.join(root, 'dist-check');
  if (!fs.existsSync(SITE)) throw new Error('dist-check/ is missing: run `bun run build:check` first');
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://lab').pathname);
    let file = path.join(SITE, p);
    if (!file.startsWith(SITE)) return res.writeHead(403).end();
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/?sphere=lab`;
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({
    channel: process.env.CI ? 'chromium' : 'chrome',
    args: [...(gpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.addInitScript(() => {
    window.__freezeEarly = true;
  });
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 240000, polling: 500 });
  if (!(await page.evaluate(() => !!window.__game && !!window.__sphereLab))) throw new Error('no lab: the build has no dev hooks, or the lab flag did not take');
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
  await page.evaluate(() => window.__game.freeze());

  /** Put the camera where the view says (feet from the dome centre) and return { jpg, calls, tris }. */
  const view = async (v, { quality = 0.9 } = {}) => {
    const r = await page.evaluate(
      async ({ v, quality }) => {
        const g = window.__game;
        const [cx, cz] = window.__sphereLab.centre;
        const F = 0.3048;
        g.resetSim();
        window.__sphereLab.debug.show = v.show ?? -1; // pin one of the skin's exterior shows (0 eye, 1 Earth, 2 Oz, 3 Moon, 4 ball, 5 cat, 6 Orbi, 7 fireworks)
        if (v.time) g.world.setTimePreset(v.time);
        // Lou goes where the camera stands, so nothing near him is hidden and the distance culling follows the camera
        g.tp(cx + v.at[0] * F, 0.3, cz + v.at[2] * F);
        g.camFree([cx + v.at[0] * F, v.at[1] * F, cz + v.at[2] * F], [cx + v.look[0] * F, v.look[1] * F, cz + v.look[2] * F], v.fov ?? 56);
        if (v.t !== undefined) g.advance(v.t);
        g.advance(0.6);
        const b = g.bench(2);
        const data = g.snap(quality);
        return { data, calls: b.calls, tris: b.tris };
      },
      { v, quality },
    );
    return { jpg: Buffer.from(r.data.split(',')[1], 'base64'), calls: r.calls, tris: r.tris };
  };
  return {
    page,
    browser,
    errors,
    view,
    close: async () => {
      await browser.close();
      server.close();
    },
  };
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const out = path.resolve(arg('out') ?? 'lab-out');
  const viewsFile = path.resolve(arg('views') ?? 'checks/sphere-lab.json');
  const only = arg('only')?.split(',');
  const views = JSON.parse(fs.readFileSync(viewsFile, 'utf8')).views.filter((v) => !only || only.includes(v.id));
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const lab = await openLab({ gpu: args.includes('--gpu') });
  const failures = [];
  const rows = [];
  try {
    for (const v of views) {
      const t0 = Date.now();
      const r = await lab.view(v);
      fs.writeFileSync(path.join(out, `${v.id}.jpg`), r.jpg);
      const over = v.maxCalls && r.calls > v.maxCalls * 1.03;
      if (over) failures.push(`${v.id}: ${r.calls} draw calls, budget ${v.maxCalls} (+3 %)`);
      rows.push({ id: v.id, calls: r.calls, tris: r.tris, ms: Date.now() - t0 });
      console.log(`${v.id}: ${r.calls} calls, ${(r.tris / 1e6).toFixed(2)} M triangles${over ? '  OVER BUDGET' : ''}`);
    }
    const spec = await lab.page.evaluate(() => (window.__game.unstickBlocked ? window.__game.unstickBlocked() : []));
    if (spec.length) failures.push(`unstick spots blocked: ${spec.join(', ')}`);
    // the reachability test over every module the rebuild has registered (src/world/sphere/reach.ts): no pocket may stand
    const reach = await lab.page.evaluate(() => window.__game.sphereReach());
    for (const mod of reach.modules) console.log(`reach ${mod.id} (${mod.stage}): ${mod.spots} spots, ${mod.pockets} pockets, ${mod.sealed} sealed voids, ${mod.ms} ms`);
    if (!reach.modules.length) console.log('reach: no modules registered yet');
    for (const f of reach.failures) failures.push(`reach: ${f}`);
    for (const p of reach.planned) console.log(`reach planned: ${p}`);
  } finally {
    const errs = [...new Set(lab.errors)];
    if (errs.length) failures.push(`console errors: ${errs.slice(0, 5).join(' | ')}`);
    fs.writeFileSync(path.join(out, 'metrics.json'), JSON.stringify({ views: rows, errors: errs }, null, 2));
    await lab.close();
  }
  if (failures.length) {
    for (const f of failures) console.error(`FAIL ${f}`);
    process.exit(1);
  }
  console.log('sphere lab: ok');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
