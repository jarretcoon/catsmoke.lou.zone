// The canvas memory budget of a phone-shaped page (12-09: an iPhone 16 Pro Max killed the page again and again; at "Ready" the Strip held
// 1,073 canvases, 1,202 MB of pixels, none given back: three.js uploads a texture only when something using it is first drawn).
//
// scripts/check.mjs runs `runCanvasBudgetProbe(browser, url)` in shard 1; `node scripts/canvas-budget-probe.mjs [--url=http://host:port/] [--keep=off]`
// runs it alone (it serves dist-check itself unless --url points at a running server; --keep=off measures what a phone did before: it must FAIL).
//
// A 440 x 956 CSS-pixel page at device pixel ratio 3 with touch (an iPhone 16 Pro Max) loads `?keep=eager` (phones and tablets get this by
// default: src/world/textureKeep.ts setEagerKeep), and every 2D canvas the game makes is counted once, by its current width x height x 4:
//   - at the end of every loading step (the stage marks of src/fatal.ts markStage), the most pixels held at once, `peakMB`;
//   - 1.5 s after "Ready", `readyMB`, and what textureKeep itself still holds of the pictures it knows about, `keptLiveMB`.
// WebKit has no byte limit to read the budget from (its total-canvas cap was removed in 2023, webkit/webkit#14375: the page just gets killed when the
// device is out of memory), so the budget is ours: about twice what the measurement gives today (133 MB at the worst step, 114 MB at Ready) and a
// small fraction of the 1,202 MB it was. A change that makes the Strip paint a lot more at build time without giving it back fails here.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CANVAS_BUDGET_MB = { peak: 220, ready: 150, keptLive: 48 };

/** Runs in the page before the game: counts every 2D canvas once and records the most pixels held at once at each loading stage. */
function tracker() {
  const refs = [];
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, ...r) {
    if (t === '2d' && !this.__seen) {
      this.__seen = 1;
      refs.push(new WeakRef(this));
    }
    return gc.call(this, t, ...r);
  };
  const live = () => {
    let px = 0;
    let n = 0;
    for (const w of refs) {
      const c = w.deref();
      if (!c) continue;
      const p = c.width * c.height;
      if (p > 1) {
        px += p;
        n++;
      }
    }
    return { mb: (px * 4) / 1048576, n };
  };
  const T = (window.__cvBudget = { peakMB: 0, peakAt: '', stages: [], live });
  let wrapped;
  Object.defineProperty(window, '__catStage', {
    configurable: true,
    get: () => wrapped,
    set(fn) {
      wrapped = function (name) {
        try {
          const l = live();
          T.stages.push([name, +l.mb.toFixed(1)]);
          if (l.mb > T.peakMB) {
            T.peakMB = l.mb;
            T.peakAt = String(name);
          }
        } catch {
          /* counting must not break the load */
        }
        return fn.apply(this, arguments);
      };
    },
  });
}

/** `browser`: a Playwright browser. Returns { problems: string[], report }. */
export async function runCanvasBudgetProbe(browser, url, opts = {}) {
  const keep = opts.keep ?? 'eager';
  const budget = { ...CANVAS_BUDGET_MB, ...(opts.budget ?? {}) };
  const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const problems = [];
  try {
    const page = await ctx.newPage();
    await page.addInitScript(tracker);
    await page.goto(`${url}?keep=${keep}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 500 });
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const T = window.__cvBudget;
      const l = T.live();
      const k = window.__game?.textureStats?.() ?? null;
      return { peakMB: T.peakMB, peakAt: T.peakAt, stageMarks: T.stages.length, readyMB: l.mb, canvases: l.n, kept: k };
    });
    // The graphics context is lost and handed back (iOS does this under memory pressure): the pictures the view needs are drawn again as they are read,
    // not every picture at once. Canvas pixels are sampled every 50 ms from the loss to 5 s after the restore.
    const restore = await page.evaluate(async () => {
      const g = window.__game;
      const T = window.__cvBudget;
      if (!g?.loseContext) return null;
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      let max = 0;
      const iv = setInterval(() => {
        const l = T.live().mb;
        if (l > max) max = l;
      }, 50);
      g.loseContext();
      await sleep(500);
      g.restoreContext();
      await sleep(5000);
      clearInterval(iv);
      return { maxMB: max, afterMB: T.live().mb, lost: g.renderer.getContext().isContextLost() };
    });
    const report = {
      keep,
      canvases: m.canvases,
      peakMB: +m.peakMB.toFixed(1),
      peakAt: m.peakAt,
      readyMB: +m.readyMB.toFixed(1),
      keptLiveMB: m.kept ? m.kept.liveMB : null,
      keptGroups: m.kept ? m.kept.groups : null,
      keptReleased: m.kept ? m.kept.released : null,
      restore,
      budgetMB: budget,
    };
    if (m.stageMarks < 20) problems.push(`the loading stages were not seen (${m.stageMarks} marks): the peak below is not measured`);
    if (m.peakMB > budget.peak) problems.push(`the most canvas pixels held at once while loading is ${report.peakMB} MB at "${m.peakAt}" (budget ${budget.peak} MB)`);
    if (m.readyMB > budget.ready) problems.push(`canvas pixels held 1.5 s after Ready: ${report.readyMB} MB (budget ${budget.ready} MB)`);
    if (m.kept && m.kept.liveMB > budget.keptLive) problems.push(`pictures textureKeep still holds at Ready: ${m.kept.liveMB} MB of ${m.kept.groups} (budget ${budget.keptLive} MB)`);
    if (restore && restore.lost) problems.push('the graphics context did not come back after being lost and restored');
    if (restore && restore.maxMB > budget.peak) problems.push(`canvas pixels held after a lost and restored graphics context: ${restore.maxMB.toFixed(1)} MB at the most (budget ${budget.peak} MB)`);
    if (m.kept && m.kept.groups < 100) problems.push(`only ${m.kept.groups} pictures know textureKeep: the policy is not what was measured`);
    return { problems, report };
  } finally {
    await ctx.close();
  }
}

// ---------------------------------------------------------------- standalone
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { chromium } = await import('playwright');
  const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
  const keep = arg('keep') ?? 'eager';
  let url = arg('url');
  let server = null;
  if (!url) {
    const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist-check');
    if (!fs.existsSync(SITE)) throw new Error('dist-check/ is missing: run `bun run build:check` first (or pass --url=)');
    const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
    server = http.createServer((req, res) => {
      const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = path.join(SITE, p);
      if (!file.startsWith(SITE)) return void res.writeHead(403).end();
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    url = `http://127.0.0.1:${server.address().port}/`;
  }
  const useGpu = process.argv.includes('--gpu');
  const browser = await chromium.launch({
    channel: process.env.CI ? 'chromium' : 'chrome',
    args: [...(useGpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']), '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required'],
  });
  const r = await runCanvasBudgetProbe(browser, url, { keep });
  await browser.close();
  server?.close();
  console.log(JSON.stringify(r.report, null, 2));
  if (r.problems.length) {
    for (const p of r.problems) console.log('PROBLEM: ' + p);
    process.exit(1);
  }
  console.log('canvas budget: ok');
}
