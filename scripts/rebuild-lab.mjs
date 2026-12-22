// The rebuild lab: a rebuilt district (src/districts/*.district.ts) seen from where the views say, with no UI in the way. It loads the check build with
// `?district=<flag>`, starts a game, freezes the loop, puts the camera at each view, makes sure the districts under it are built, and writes one jpg per view
// with the draw calls and triangles. The look check of a district (REBUILD-PLAN LOOK RULE) is done on these pictures next to the reference photos, by a
// session that did not build the district.
//
//   bun run build:check && node scripts/rebuild-lab.mjs --flag=s1 --views=checks/rebuild-lab/s1.json [--out=lab-out] [--only=id,id] [--shard=i/n] [--gpu]
//
// A view: { id, time: day | sunset | night, at: [x, y, z], look: [x, y, z], fov, maxCalls?, ground? }: world metres (x east, y up, z south), fov = vertical
// degrees. `ground: [low, high]` holds the middle (median) brightness (0 to 255) of the ground ahead, the middle of the lower part of the picture. A view file
// may name what else its page is opened with: { "search": "map=real", "views": [...] }.
// Not part of the Game check: its own page load, so the check's numbers never include it.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseShard, shardViews } from './check-report.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

/** Serve the check build, open `?district=<flag>`, start a new game and freeze the loop. Returns { page, view, errors, close }. */
export async function openRebuildLab({ flag, gpu = false, root = process.cwd(), width = 1280, height = 720, extra = '' } = {}) {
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
  const url = `http://127.0.0.1:${server.address().port}/?district=${encodeURIComponent(flag)}${extra ? `&${extra}` : ''}`;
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
  if (!(await page.evaluate(() => !!window.__game))) throw new Error('no dev hooks: build with `bun run build:check`');
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
  await page.evaluate(() => window.__game.freeze());
  // the district registers itself asynchronously (its data is a lazy chunk)
  await page.waitForFunction(() => window.__game.world.streaming.registry.size > 0, null, { timeout: 60000, polling: 250 });

  /** Put the camera where the view says, build what is under it, and return { jpg, calls, tris, loaded }. */
  const view = async (v, { quality = 0.9 } = {}) => {
    const r = await page.evaluate(
      async ({ v, quality }) => {
        const g = window.__game;
        const s = g.world.streaming;
        g.resetSim();
        if (v.time) g.world.setTimePreset(v.time);
        const [x, y, z] = v.at;
        g.tp(x, 0.3, z);
        // every district within reach of the camera: ask for the one under it and for the ones the look direction runs into
        let done = false;
        const want = [s.loader.ensureLoaded(x, z), s.loader.ensureLoaded(v.look[0], v.look[2])];
        Promise.all(want).then(() => (done = true));
        for (let i = 0; i < 2000 && !done; i++) {
          g.advance(0.05);
          await new Promise((r) => setTimeout(r, 0));
        }
        g.camFree([x, y, z], v.look, v.fov ?? 60);
        g.advance(0.6);
        const b = g.bench(2);
        const data = g.snap(quality);
        let ground;
        if (v.ground) {
          const img = new Image();
          img.src = data;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const x = c.getContext('2d');
          x.drawImage(img, 0, 0);
          const px = x.getImageData(img.width * 0.3, img.height * 0.65, img.width * 0.4, img.height * 0.3).data;
          const all = [];
          for (let i = 0; i < px.length; i += 4) all.push(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]);
          ground = Math.round(all.sort((a, b) => a - b)[all.length >> 1]);
        }
        // what each loaded district's people and cars drew on the last frame (world/districtLife.ts keeps it in the mount's userData)
        const life = {};
        for (const o of g.scene.children) if (o.name?.startsWith('district:') && o.userData.life) life[o.name.slice(9)] = { ...o.userData.life };
        return { data, ground, calls: b.calls, tris: b.tris, loaded: s.stats().loaded, life };
      },
      { v, quality },
    );
    return { jpg: Buffer.from(r.data.split(',')[1], 'base64'), calls: r.calls, tris: r.tris, loaded: r.loaded, life: r.life, ground: r.ground };
  };
  return {
    page,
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
  const flag = arg('flag');
  if (!flag) throw new Error('--flag=<district flag> is required (for example s1)');
  const out = path.resolve(arg('out') ?? 'lab-out');
  const viewsFile = path.resolve(arg('views') ?? `checks/rebuild-lab/${flag}.json`);
  const only = arg('only')?.split(',');
  const part = parseShard(arg('shard'));
  const set = JSON.parse(fs.readFileSync(viewsFile, 'utf8'));
  const views = shardViews(set.views.filter((v) => !only || only.includes(v.id)), part);
  fs.mkdirSync(out, { recursive: true });
  const life = arg('life'); // on (default) | off | stress: the people and cars of the district (world/districtLife.ts)
  const lab = await openRebuildLab({ flag, gpu: args.includes('--gpu'), extra: [set.search, life ? `life=${life}` : ''].filter(Boolean).join('&') });
  const failures = [];
  const rows = [];
  try {
    for (const v of views) {
      const t0 = Date.now();
      const r = await lab.view(v);
      fs.writeFileSync(path.join(out, `${v.id}.jpg`), r.jpg);
      const over = v.maxCalls && r.calls > v.maxCalls * 1.03;
      if (over) failures.push(`${v.id}: ${r.calls} draw calls, budget ${v.maxCalls} (+3 %)`);
      if (v.ground && !(r.ground >= v.ground[0] && r.ground <= v.ground[1])) failures.push(`${v.id}: the ground reads ${r.ground} of 255, wanted ${v.ground[0]} to ${v.ground[1]}`);
      if (v.ground) console.log(`    ground ${v.id}: ${r.ground} of 255`);
      rows.push({ id: v.id, ground: r.ground, calls: r.calls, tris: r.tris, loaded: r.loaded, ms: Date.now() - t0, life: r.life });
      console.log(`${v.id}: ${r.calls} calls, ${(r.tris / 1e6).toFixed(2)} M triangles, loaded ${r.loaded.join(' ')}${over ? '  OVER BUDGET' : ''}`);
      for (const [d, l] of Object.entries(r.life ?? {})) if (l.walkers + l.cars > 0) console.log(`    life ${d}: ${l.walkers} people + ${l.cars} cars drawn (of ${l.walkerSlots} + ${l.carSlots} slots): ${l.calls} calls, ${(l.tris / 1e3).toFixed(0)} k triangles, ${l.ms.toFixed(2)} ms`);
    }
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
  console.log('rebuild lab: ok');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
