// Long-task run: the loader gate's check (d) (ready-definition.md section 4). Loads the check build cold, waits for "Ready", starts a new game and counts the main
// thread's long tasks (over 50 ms) in the first 30 s after Ready, then does the one case the gate gets from the cars lane (core-first-design-check.md section 6): the
// first [G] at a car that stands about 0.25 mile from where Lou is, with the page settled, counting the frames over 100 ms in the 3 s after the press.
//
//   bun run build:check && node scripts/long-tasks-run.mjs [--seconds=30] [--query=&loader=core] [--swiftshader] [--max-over100=N] [--out=long-tasks.json]
//
// Pass: no long task over 100 ms and at most 3 over 50 ms in the window (the 50 ms count is a warning on a software renderer), and the far-car press frame under
// 100 ms. Today's monolith fails the far-car case (0.4 to 1.1 s measured live by the cars lane); the number is the baseline row. The game runs in real time (no frozen
// clock): a long task is a real one. Check build only: it needs `window.__game`. Not run by the PR check yet (a change to the check job waits for a yes).

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const arg = (name, d) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? d;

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
  const seconds = Number(arg('seconds', '30'));
  const query = arg('query', '');
  const maxOver100 = arg('max-over100', null);
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const site = path.resolve(root, arg('dist', 'dist-check'));
  if (!fs.existsSync(path.join(site, 'index.html'))) throw new Error(`${site} has no build: run \`bun run build:check\` first`);
  const { chromium } = await import('playwright');
  const { server, url } = await serve(site);
  const gl = process.argv.includes('--swiftshader') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: [...gl, '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const result = {};
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
    await page.addInitScript(() => {
      window.__lt = [];
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]);
      }).observe({ type: 'longtask', buffered: true });
    });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.goto(`${url}?map=old&stats=0${query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
    const readyAt = await page.evaluate(() => performance.getEntriesByName('game-ready')[0]?.startTime ?? performance.now());
    await page.click('#btn-new-game');
    await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
    // the intro comic waits for a key (and, in real time, plays a while): Escape until it is gone
    for (let i = 0; i < 40 && !(await page.evaluate(() => !document.querySelector('.intro') || document.querySelector('.intro').hidden === true)); i++) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }
    // the window: from Ready, `seconds` of real time (Lou walks north holding W for the second half, as a player would)
    const waited = await page.evaluate(() => performance.now());
    await page.waitForTimeout(Math.max(0, (seconds / 2) * 1000 - (waited - readyAt)));
    await page.keyboard.down('KeyW');
    await page.waitForTimeout((seconds / 2) * 1000);
    await page.keyboard.up('KeyW');
    const window30 = await page.evaluate((r) => {
      const lt = window.__lt.filter((t) => t[0] >= r).map((t) => Math.round(t[1]));
      return { count: lt.length, over50: lt.filter((x) => x > 50).length, over100: lt.filter((x) => x > 100).length, longest: lt.length ? Math.max(...lt) : 0, all: lt.sort((a, b) => b - a).slice(0, 8) };
    }, readyAt);
    result.window = window30;

    // the far car: park one about 0.25 mile (400 m) from where Lou stands, walk him up to it, let the page settle, then press G for real
    const far = await page.evaluate(async () => {
      const g = window.__game;
      g.camFree?.(null);
      g.world.setTimePreset('day');
      g.wanted?.clearAll?.();
      const from = g.catHolder.position.clone();
      let best = null;
      for (const c of g.world.trafficVehicles) {
        if (c.hijacked || !c.kind) continue;
        const d = Math.hypot(c.mesh.position.x - from.x, c.mesh.position.z - from.z);
        if (best === null || Math.abs(d - 400) < Math.abs(best.d - 400)) best = { c, d };
      }
      if (!best) return { error: 'no street car to use' };
      const tc = best.c;
      tc.parked = true;
      tc.speed = 0;
      const p = tc.mesh.position;
      const h = tc.mesh.rotation.y;
      const side = (tc.halfWidth ?? 1) + 1.1;
      g.tp(p.x + Math.cos(h) * side, 0.3, p.z - Math.sin(h) * side);
      await new Promise((r) => setTimeout(r, 12000)); // settled: the warm-up window after a teleport has passed
      const near = g.driving.nearestCar(g.world.trafficVehicles, g.catHolder.position);
      if (near !== tc) return { error: `could not stand beside the car (nearest was ${near ? (near.label ?? near.kind) : 'none'})` };
      const frames = [];
      let last = performance.now();
      let go = true;
      const tick = (t) => {
        frames.push(t - last);
        last = t;
        if (go) requestAnimationFrame(tick);
      };
      const lt0 = window.__lt.length;
      requestAnimationFrame(tick);
      await new Promise((r) => setTimeout(r, 300));
      frames.length = 0;
      const pressAt = performance.now();
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', key: 'g', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyG', key: 'g', bubbles: true }));
      await new Promise((r) => setTimeout(r, 3000));
      go = false;
      const lts = window.__lt.slice(lt0).map((t) => Math.round(t[1]));
      return {
        distanceM: Math.round(best.d),
        entered: !!g.driving.car,
        worstFrameMs: Math.round(Math.max(...frames)),
        framesOver100: frames.filter((f) => f > 100).length,
        longTasks: lts.length,
        longestTaskMs: lts.length ? Math.max(...lts) : 0,
        programs: g.renderer.info.programs.length,
        sincePressMs: Math.round(performance.now() - pressAt),
      };
    });
    result.farCar = far;
    result.errors = errors;
  } finally {
    await browser.close();
    server.close();
  }
  const w = result.window;
  const lines = [`Long tasks in the first ${seconds} s after Ready${query ? ` (query "${query}")` : ''}: ${w.count} (over 50 ms: ${w.over50}, over 100 ms: ${w.over100}), longest ${w.longest} ms; worst eight: ${w.all.join(', ')} ms`];
  const f = result.farCar;
  lines.push(f.error ? `First [G] at a far car: ${f.error}` : `First [G] at a car ${f.distanceM} m away: ${f.entered ? 'entered' : 'NOT entered'}, worst frame ${f.worstFrameMs} ms, ${f.framesOver100} frames over 100 ms, ${f.longTasks} long tasks (longest ${f.longestTaskMs} ms) in the 3 s after the press, ${f.programs} programs`);
  if (result.errors.length) lines.push(`${result.errors.length} console errors, first: ${result.errors[0]}`);
  console.log(lines.join('\n'));
  const out = arg('out', null);
  if (out) fs.writeFileSync(out, JSON.stringify(result, null, 1));
  const fail = w.over100 > 0 || w.over50 > 3 || (f && !f.error && f.worstFrameMs >= 100);
  if (maxOver100 !== null) process.exit(w.over100 > Number(maxOver100) ? 1 : 0);
  if (fail) console.log('Result: over the gate (see the numbers above).');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
